"use strict";
/* Archery Note v2: 的の写真から点数を読み取る画面（docs/target-scan-contract.md 4節・6節）。
   写真・動画・映像・画素は、この画面を開いている間だけメモリに置く。保存も送信もしない。
   位置の計算は 43-target-scan-core.js（何枚も合わせるときは 43-target-scan-worker.js の中）、点数は 20-scoring.js、記入は 50-record-view.js の applyScannedArrows が受け持つ。
   座標は写真の幅と高さを 1 とした (imgX, imgY)。画面に描くときだけ px に直す */
const TargetScanUI = (() => {
  const PHOTO_MAX = 1600; /* 手元に置く写真の長い辺（px）。拡大鏡で見ても粗くならない大きさ */
  const DETECT_MAX = 960; /* 読み取りに渡す画像の長い辺（px） */
  const PHOTOS_MAX = 8; /* 一度に合わせる写真の枚数 */
  const SWEEP_MS = 6000, SWEEP_FRAMES = 18, SWEEP_GAP = 220; /* 動かしてスキャンする長さ・枚数・間隔（ms） */
  const LOUPE = 132, ZOOM = 2.5;
  const HIT = 22; /* ピンをつかめる半径（px）。直径 44px */
  const UNSURE = 0.6;
  const MARK = ["上", "右", "下", "左"];
  const CODE_TEXT = {
    target_not_found: "的を見つけられませんでした。4つの点を的に合わせてから「この枠で再検出」を押すと、矢を探せます。",
    oblique_angle: "斜めから撮った写真です。白い線と的の輪が重なっているか見てください。",
    low_contrast: "暗いか、色が薄く写っています。矢の数と位置を確かめてください。",
    crowded_group: "矢が近くに集まっています。矢の数が合っているか見てください。",
  };
  const f1 = (v) => (Number.isFinite(v) ? +v.toFixed(1) : 0);
  const lim = (v, a, b) => Math.max(a, Math.min(b, v));
  const fitTo = (w, h, max) => {
    const k = Math.min(1, max / Math.max(w, h));
    return [Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))];
  };
  const core = (name) =>
    typeof TargetScan !== "undefined" && TargetScan && typeof TargetScan[name] === "function" ? TargetScan[name] : null;

  /* ---------- 的の種類ごとの輪 ---------- */
  /* k は輪の幅の何倍か。main は色の境目、key は 4つの点を合わせる輪 */
  function ringPlan(faceType) {
    if (isFieldFace(faceType)) return { ks: [1, 2, 3, 4, 5, 6], main: [2, 6], key: 6, centers: [0], hint: "黒い輪の外側のふち" };
    if (faceType === "triple") return { ks: [0.5, 1, 2, 3, 4, 5], main: [2, 4, 5], key: 5, centers: SPOT_Y, hint: "青い輪の外側のふち（上と下は両端の的、左右は中の的）" };
    return { ks: [0.5, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], main: [2, 4, 6, 8, 10], key: 8, centers: [0], hint: "黒い輪の外側のふち" };
  }
  /* 撮るときの目安。的の種類と同じ形の輪を映像に重ねる */
  function reticleSvg(faceType) {
    const plan = ringPlan(faceType), top = plan.ks[plan.ks.length - 1];
    const tri = faceType === "triple", R = tri ? 14.5 : 44;
    const rings = plan.centers
      .map((_, i) => {
        const cy = tri ? 50 + (i - 1) * 31.5 : 50;
        return plan.main.concat(plan.main.includes(top) ? [] : top).map((k) => `<circle cx="50" cy="${cy}" r="${f1((k / top) * R)}"/>`).join("") + `<path d="M46 ${cy}h8M50 ${cy - 4}v8"/>`;
      })
      .join("");
    const g = `${rings}<path d="M2 12V2h10M88 2h10v10M98 88v10H88M12 98H2V88"/>`;
    return `<svg class="scanReticle" viewBox="0 0 100 100" aria-hidden="true" stroke-linecap="butt"><g class="halo">${g}</g><g>${g}</g></svg>`;
  }

  /* ---------- 記録の側の値 ---------- */
  const arrowRadius = (s) =>
    typeof activeArrowR === "function" ? activeArrowR(s) : sessionScoringRadius(s, db.setups.find((x) => x.id === s.setupId));
  /* いま開いているエンドに、あと何射入るか（applyScannedArrows と同じ決まり） */
  function room(s) {
    const st = activeStatus(s);
    return activeCanAppend(s, st) ? Math.max(0, activeEndCapacity(s, st.plan, activeEditEnd(s)) - activeEditArr(s).length) : 0;
  }
  function endLabel(s) {
    const e = activeEditEnd(s), left = room(s);
    if (e < 0 && activeStatus(s).allDone) return "全エンド確定";
    return `第${e >= 0 ? e + 1 : activeStatus(s).endNo}エンド・${left ? `残り ${left}射` : "残りの枠なし"}`;
  }

  /* ---------- 開く ---------- */
  function open() {
    const s = db.active;
    if (!s || document.querySelector(".scanSheet")) return;
    const ready = !!(core("analyzeImage") && core("calibrateFromAnchors") && core("reprojectPoint"));
    const S = {
      s, ready, arr: activeEditArr(s), face: { faceD: s.faceD, faceType: s.faceType, arrowR: arrowRadius(s) },
      stage: "source", token: {}, stream: null, urls: new Set(), closed: false,
      image: null, cal: null, anchors: [], good: null, rings: [], arrows: [], labels: [], seq: 0,
      sel: null, mode: "arrows", codes: [], note: "", busy: false, drag: null, raf: 0, loupeTimer: 0, fileMsg: "", warnHtml: "",
      capture: core("createMultiViewSession") ? "sweep" : "still", sweep: null, job: null, videoFile: null, multi: null, extra: [],
    };
    const ovl = (S.ovl = document.createElement("div"));
    ovl.className = "ovl scanOvl";
    ovl.innerHTML = `<div class="sheet scanSheet" data-testid="target-scan-sheet" data-stage="source" data-face="${esc(s.faceType)}">
      <div class="scanHead"><h3>写真から点数を読み取る</h3><span id="scanEnd"></span></div>
      <section class="scanSource" data-testid="scan-source" aria-label="写真を撮る・選ぶ">
        <div class="seg scanCaptureMode" id="scanCapture" role="group" aria-label="撮り方" data-testid="scan-capture-mode" hidden>
          <button type="button" data-capture="sweep">動かしてスキャン</button>
          <button type="button" data-capture="still">1枚で撮る</button>
        </div>
        <div class="scanCam" id="scanCam" data-state="wait">
          <video id="scanVideo" playsinline muted aria-label="カメラの映像"></video>
          ${reticleSvg(s.faceType)}
          <svg class="scanLive" id="scanLive" data-testid="scan-live-overlay" aria-hidden="true" stroke-linecap="butt"></svg>
          <button type="button" class="scanShutter" id="scanShutter" data-testid="scan-shutter" aria-label="この映像を撮る" hidden><i></i></button>
          <div class="scanHud" id="scanHud" hidden>
            <div class="scanMeter" data-testid="scan-sweep-meter">
              <p id="scanGuide" role="status"></p>
              <div class="scanBar" id="scanBar" role="progressbar" aria-label="集めた角度" aria-valuemin="0" aria-valuemax="100"><i></i></div>
              <span id="scanCount"></span>
            </div>
            <button type="button" class="scanSweep" id="scanSweep" data-testid="scan-sweep-btn"></button>
          </div>
        </div>
        <p class="scanMsg" id="scanMsg" role="status"></p>
        <div class="scanPicks">
          <label class="btn sec scanPick"><span>カメラで撮る</span><input type="file" accept="image/*" capture="environment" data-testid="scan-camera-input" aria-label="端末のカメラで的を撮る"></label>
          <label class="btn sec scanPick"><span>写真を選ぶ</span><input type="file" accept="image/*" multiple data-testid="scan-file-input" aria-label="保存してある写真を選ぶ。8枚まで"></label>
          <label class="btn sec scanPick"><span>動画から読み取る</span><input type="file" accept="video/*" data-testid="scan-video-input" aria-label="保存してある短い動画を選ぶ"></label>
        </div>
        <p class="basis scanBasis">的の正面から、輪の全体が入るように撮ると読み取りやすくなります。角度を変えた写真を 8枚まで選ぶか、的の前を左右に動きながら撮った短い動画を選ぶと、重なった矢も探せます。写真と動画はこの端末の中だけで読み取り、保存しません。</p>
      </section>
      <section class="scanImport" data-testid="scan-video-progress" aria-label="動画の読み取り" hidden>
        <p id="scanImportMsg" role="status"></p>
        <progress aria-label="動画の読み取りの進み具合"></progress>
        <p class="basis">読み取った矢は、次の画面で確かめてから記入できます。</p>
      </section>
      <section class="scanReview" data-testid="scan-review" aria-label="読み取った矢の確認" hidden>
        <div class="scanStageBox" id="scanBox">
          <div class="scanStage" id="scanStage" data-testid="scan-stage">
            <canvas id="scanPhoto" width="0" height="0"></canvas>
            <svg id="scanOverlay" aria-hidden="true"></svg>
            ${MARK.map((m, i) => `<button type="button" class="scanAnchor" data-anchor="${i}" data-testid="scan-anchor-${i}" aria-label="${m}の点。矢印キーでも動かせます"><i></i><b>${m}</b></button>`).join("")}
          </div>
          <div class="scanBusy" id="scanBusy" hidden>読み取っています</div>
          <div class="scanLoupe" id="scanLoupe" data-testid="scan-loupe" aria-hidden="true" hidden><canvas width="0" height="0"></canvas><b></b></div>
        </div>
        <div class="scanPanel">
          <div class="seg scanMode" role="group" aria-label="写真の上でする操作" data-testid="scan-mode">
            <button type="button" data-mode="arrows">矢を調整</button>
            <button type="button" data-mode="align">的枠を合わせる</button>
          </div>
          <p class="scanMulti" id="scanMulti" data-testid="scan-multiview-note" hidden></p>
          <div class="scanWarn" id="scanWarn" role="status" data-testid="scan-warning" hidden></div>
          <div class="scanTool" id="scanTool"></div>
          <div class="scanChips" id="scanChips" data-testid="scan-chips" role="group" aria-label="読み取った矢"></div>
        </div>
      </section>
      <div class="scanFoot">
        <button type="button" class="btn ghost" id="scanClose" data-testid="scan-close">やめる</button>
        <button type="button" class="btn sec" id="scanRetake" data-testid="scan-retake" hidden>撮り直す</button>
        <button type="button" class="btn" id="scanCommit" data-testid="scan-commit" hidden disabled></button>
      </div>
    </div>`;
    const q = (S.q = (sel) => ovl.querySelector(sel));
    S.sheet = q(".scanSheet");
    q("#scanEnd").textContent = endLabel(s);
    /* 広い画面では「写真」の2度押しが背景に届く。閉じる操作は「やめる」と共通のつまみ・Esc に限る。 */
    openModal(ovl, { escapeTarget: "#scanClose" });
    q("#scanClose").onclick = () => shut(S);
    q("#scanRetake").onclick = () => retake(S);
    q("#scanCommit").onclick = () => commit(S);
    q("#scanShutter").onclick = () => shoot(S);
    q("#scanSweep").onclick = () => tapSweep(S);
    ovl.querySelectorAll("[data-capture]").forEach((b) => (b.onclick = () => setCapture(S, b.dataset.capture)));
    const videoInput = q('.scanPick input[accept="video/*"]');
    S.stopPicking = bindVideoInput(videoInput, (file) => {
      if (!S.closed && S.stage === "source") readVideo(S, file);
    });
    ovl.querySelectorAll('input[type="file"]').forEach((input) => {
      input.disabled = !ready;
      if (input === videoInput) return;
      input.onchange = () => {
        const files = [...(input.files || [])];
        input.value = "";
        if (!files.length) return;
        if (files.length > 1) readFiles(S, files);
        else readFile(S, files[0]);
      };
    });
    ovl.querySelectorAll("[data-mode]").forEach((b) => (b.onclick = () => setMode(S, b.dataset.mode)));
    bindStage(S);
    bindChips(S);
    /* 裏へ回ったらカメラを止める。戻ったら、使えていたときだけ始め直す（断られたあとに許可を聞き直さない） */
    let resume = false;
    S.onHide = () => {
      /* 端末の選択画面が閉じる前後に裏へ回っても、選んだ動画はこの画面の中で引き継ぐ。
         裏では動画・計算を止め、戻ったらカメラを開かずに動画から読み直す。 */
      if (S.stage === "video") {
        resume = false;
        if (document.hidden) stopJob(S);
        else if (!S.job && S.videoFile) readVideo(S, S.videoFile);
        return;
      }
      if (document.visibilityState === "hidden") {
        resume = S.stage === "source" && q("#scanCam").dataset.state !== "off";
        /* 何枚かの写真を読み取っている途中なら、それも止める（確かめている途中の写真は残す） */
        const cut = !!S.job;
        if (resume || cut) stopCamera(S);
        if (cut) q("#scanMsg").textContent = S.fileMsg = "画面を離れたので、読み取りを止めました。もう一度選んでください。";
      } else if (resume && S.stage === "source" && !S.stream && !S.urls.size && !S.job && !videoInput.files.length) startCamera(S);
    };
    document.addEventListener("visibilitychange", S.onHide);
    /* 画面がほかの処理で外されたときも、カメラと写真を残さない */
    S.gone = new MutationObserver(() => {
      if (!ovl.isConnected) teardown(S);
    });
    S.gone.observe(document.body, { childList: true });
    if (typeof window.ResizeObserver === "function") {
      S.size = new window.ResizeObserver(() => paintLater(S));
      S.size.observe(q("#scanStage"));
    }
    startCamera(S);
  }

  /* ---------- 片づけ ---------- */
  function stopCamera(S) {
    stopSweep(S);
    stopJob(S);
    S.token = {};
    const stream = S.stream;
    S.stream = null;
    if (stream) stream.getTracks().forEach((t) => t.stop());
    const v = S.q("#scanVideo");
    if (v) {
      v.pause();
      v.srcObject = null;
    }
  }
  function dropPhoto(S) {
    S.urls.forEach((u) => URL.revokeObjectURL(u));
    S.urls.clear();
    S.ovl.querySelectorAll("canvas").forEach((c) => (c.width = c.height = 0));
    cancelAnimationFrame(S.raf);
    clearTimeout(S.loupeTimer);
    Object.assign(S, {
      image: null, cal: null, good: null, anchors: [], rings: [], arrows: [], labels: [], codes: [],
      sel: null, drag: null, raf: 0, note: "", busy: false,
      multi: null, extra: [],
    });
    S.q("#scanLoupe").hidden = true;
    S.q("#scanOverlay").replaceChildren();
  }
  function teardown(S) {
    if (S.closed) return;
    S.closed = true;
    S.stopPicking();
    S.videoFile = null;
    stopCamera(S);
    dropPhoto(S);
    document.removeEventListener("visibilitychange", S.onHide);
    S.gone.disconnect();
    if (S.size) S.size.disconnect();
  }
  function shut(S) {
    teardown(S);
    if (S.ovl.isConnected) closeModal(S.ovl);
  }
  function retake(S) {
    stopCamera(S);
    dropPhoto(S);
    showStage(S, "source");
    startCamera(S);
  }
  function showStage(S, stage) {
    S.stage = stage;
    S.sheet.dataset.stage = stage;
    const review = stage === "review";
    if (stage !== "video") S.videoFile = null;
    S.q(".scanSource").hidden = stage !== "source";
    S.q(".scanImport").hidden = stage !== "video";
    S.q(".scanReview").hidden = !review;
    S.q("#scanRetake").hidden = !review;
    S.q("#scanCommit").hidden = !review;
    S.sheet.scrollTop = 0;
    S.sheet.focus({ preventScroll: true });
  }

  /* ---------- 写真を用意する ---------- */
  function camState(S, state, text) {
    S.q("#scanCam").dataset.state = state;
    paintCapture(S);
    /* 写真を開けなかった案内は、遅れて届くカメラの案内で消さない */
    if (!S.fileMsg) S.q("#scanMsg").textContent = text;
  }
  async function startCamera(S) {
    if (S.closed || S.stage !== "source" || S.job) return;
    if (!S.ready) {
      camState(S, "off", "読み取りの部品を読み込めませんでした。記録はそのまま残っています。アプリを開き直すと使えることがあります。");
      return;
    }
    const media = navigator.mediaDevices;
    if (window.isSecureContext !== true || !media || typeof media.getUserMedia !== "function") {
      camState(S, "off", "この画面にはカメラの映像を出せません。下のボタンから撮るか、写真を選んでください。");
      return;
    }
    const token = (S.token = {});
    const stale = () => S.closed || S.token !== token;
    camState(S, "wait", "カメラを始めています。写真を選んで進めることもできます。");
    let stream = null;
    try {
      stream = await media.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1920 }, height: { ideal: 1440 } }, audio: false });
      if (stale()) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      S.stream = stream;
      const track = stream.getVideoTracks()[0];
      if (track)
        track.addEventListener("ended", () => {
          if (S.stream !== stream) return;
          stopCamera(S);
          camState(S, "off", "カメラが止まりました。下のボタンから撮るか、写真を選んでください。");
        });
      const v = S.q("#scanVideo");
      v.srcObject = stream;
      await v.play();
      if (stale()) return;
      camState(S, "live", liveText(S));
    } catch (e) {
      if (stream) stream.getTracks().forEach((t) => t.stop());
      if (stale()) return;
      stopCamera(S);
      const denied = e && (e.name === "NotAllowedError" || e.name === "SecurityError");
      camState(S, "off", denied ? "カメラの使用が許可されていません。下のボタンから撮るか、写真を選んでください。" : "カメラの映像を出せませんでした。下のボタンから撮るか、写真を選んでください。");
    }
  }
  /* 画面に見えている範囲だけを切り出す（映像は枠いっぱいに広げて出しているため） */
  function cropOf(S) {
    const v = S.q("#scanVideo"), vw = v.videoWidth, vh = v.videoHeight, box = v.getBoundingClientRect();
    if (!S.stream || !vw || !vh || !box.width || !box.height) return null;
    const k = Math.min(vw / box.width, vh / box.height), w = box.width * k, h = box.height * k;
    return [v, (vw - w) / 2, (vh - h) / 2, w, h];
  }
  function shoot(S) {
    const crop = cropOf(S);
    if (!crop) return;
    nativePulse("light");
    takePhoto(S, ...crop);
  }
  function readFile(S, file) {
    stopSweep(S);
    if (S.job) {
      stopJob(S);
      if (S.q("#scanCam").dataset.state !== "off") startCamera(S);
    }
    const token = (S.fileToken = {});
    const url = URL.createObjectURL(file);
    S.urls.add(url);
    const say = (text) => (S.q("#scanMsg").textContent = S.fileMsg = text);
    say("写真を開いています。");
    const img = new Image();
    const done = (ok) => {
      img.onload = img.onerror = null;
      const live = !S.closed && S.fileToken === token && S.stage === "source";
      if (live && ok && img.naturalWidth) takePhoto(S, img, 0, 0, img.naturalWidth, img.naturalHeight);
      else if (live) say("この写真は開けませんでした。別の写真を選んでください。");
      URL.revokeObjectURL(url);
      S.urls.delete(url);
      img.src = "";
    };
    img.onload = () => done(true);
    img.onerror = () => done(false);
    img.src = url;
  }
  /* fused は何枚かを合わせた結果。無ければ、この 1枚から読み取る */
  function takePhoto(S, source, sx, sy, sw, sh, fused, extra) {
    const photo = S.q("#scanPhoto");
    const small = document.createElement("canvas");
    try {
      [photo.width, photo.height] = fitTo(sw, sh, PHOTO_MAX);
      photo.getContext("2d").drawImage(source, sx, sy, sw, sh, 0, 0, photo.width, photo.height);
      [small.width, small.height] = fitTo(sw, sh, DETECT_MAX);
      const ctx = small.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(photo, 0, 0, small.width, small.height);
      S.image = ctx.getImageData(0, 0, small.width, small.height);
    } catch (_) {
      dropPhoto(S);
      S.q("#scanMsg").textContent = S.fileMsg = "この写真は読み取れませんでした。別の写真を選んでください。";
      return false;
    } finally {
      small.width = small.height = 0;
    }
    stopCamera(S);
    S.fileMsg = "";
    S.q("#scanStage").style.setProperty("--ar", String(photo.width / photo.height));
    showStage(S, "review");
    S.extra = extra || [];
    if (fused) {
      S.multi = fused.multiView || null;
      S.q("#scanBusy").hidden = true;
      adopt(S, fused, false);
    } else detect(S, false);
    return true;
  }

  /* ---------- 何枚かの写真を合わせる（docs/target-scan-contract.md 6節） ---------- */
  /* 動かしてスキャン・何枚かの写真・動画は、どれも 1枚ずつ同じ所へ渡す。前の 1枚の答えが返るまで次を渡さない。
     手元に残す大きな写真は、いちばんはっきり写った 1枚と、いま調べている 1枚だけ */
  const newFrames = () => ({ engine: null, pend: null, best: null, small: null, cal: null, index: -1, seen: 0, accepted: 0, progress: {}, dead: false, release: null });
  function dropFrames(F) {
    F.dead = true;
    if (F.cancelWait) F.cancelWait();
    if (F.engine) F.engine.close();
    if (F.release) F.release();
    [F.pend, F.best, F.small].forEach((c) => c && (c.width = c.height = 0));
    F.engine = F.pend = F.best = F.small = F.cal = null;
  }
  /* 途中で計算の場所を移したときは、集めた角度を数え直す */
  const recount = (F) => Object.assign(F, { cal: null, index: -1, seen: 0, accepted: 0, progress: {} });
  function snapFrame(F, source, sx, sy, sw, sh) {
    const pend = (F.pend = F.pend || document.createElement("canvas")), small = (F.small = F.small || document.createElement("canvas"));
    [pend.width, pend.height] = fitTo(sw, sh, PHOTO_MAX);
    pend.getContext("2d").drawImage(source, sx, sy, sw, sh, 0, 0, pend.width, pend.height);
    [small.width, small.height] = fitTo(sw, sh, DETECT_MAX);
    const ctx = small.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(pend, 0, 0, small.width, small.height);
    return ctx.getImageData(0, 0, small.width, small.height);
  }
  /* 確かめる画面に出す 1枚。的が写っていない間は、最初の 1枚を仮に置く */
  function keepFrame(F, r) {
    F.seen++;
    if (r.accepted) F.accepted++;
    if (r.progress) F.progress = r.progress;
    if (F.best && !(r.accepted && (r.isBest || F.index < 0))) return;
    [F.best, F.pend] = [F.pend, F.best];
    if (r.accepted) {
      F.cal = r.calibration || null;
      F.index = Number.isFinite(r.frameIndex) ? r.frameIndex : F.seen - 1;
    }
  }
  /* 矢の位置は、必ず画面に出す写真の上の位置にする */
  function fusedResult(F, r) {
    if (F.accepted < 2 || !r || !r.ok) return null;
    const multi = r.multiView || {}, f = core("projectTargetToImage");
    if (F.cal && f && Number.isFinite(multi.bestFrameIndex) && multi.bestFrameIndex !== F.index) {
      const arrows = (r.arrows || []).map((a) => ({ ...a, ...f(a.gx, a.gy, F.cal) }));
      return { ...r, calibration: F.cal, arrows };
    }
    return r;
  }

  const later = (fn) =>
    new Promise((resolve, reject) => {
      setTimeout(() => {
        try {
          resolve(fn());
        } catch (e) {
          reject(e);
        }
      }, 0);
    });
  /* 合わせる部品が無いとき。1枚ずつ読み取り、いちばん確かな 1枚を使う */
  function soloSession(opts) {
    let best = null, n = 0;
    return {
      addFrame(image) {
        const r = core("analyzeImage")(image, opts), sure = r.ok ? (r.calibration && r.calibration.confidence) || 0 : -1;
        const isBest = r.ok && (!best || sure > best.sure);
        if (isBest) best = { sure, r };
        return { accepted: !!r.ok, isBest, frameIndex: n++, calibration: r.calibration };
      },
      finalize: () => (best ? best.r : null),
      reset: () => (best = null),
    };
  }
  function localEngine(opts) {
    const make = core("createMultiViewSession"), session = make ? make(opts) : soloSession(opts);
    return {
      local: true,
      add: (image, meta) => later(() => session.addFrame(image, meta)),
      finalize: () => later(() => session.finalize()),
      close: () => session.reset(),
    };
  }
  /* 画面を止めないよう、計算は別の場所（Worker）に任せる。画素は渡しきりで、戻ってこない */
  function workerEngine(opts) {
    const worker = new window.Worker("scripts/43-target-scan-worker.js"), waits = new Map();
    let id = 0, dead = null;
    const stop = (why) => {
      if (dead) return;
      dead = new Error(why);
      worker.terminate();
      waits.forEach((w) => {
        clearTimeout(w.timer);
        w.reject(dead);
      });
      waits.clear();
    };
    worker.onerror = (e) => {
      if (e && e.preventDefault) e.preventDefault();
      stop("worker failed");
    };
    worker.onmessageerror = () => stop("worker message failed");
    worker.onmessage = ({ data }) => {
      const w = data && waits.get(data.id);
      if (!w) return;
      if (!data.ok) return stop(data.error || "worker failed");
      waits.delete(data.id);
      clearTimeout(w.timer);
      w.resolve(data.result);
    };
    const ask = (cmd, ms, data, transfer) =>
      new Promise((resolve, reject) => {
        if (dead) return reject(dead);
        const key = ++id;
        waits.set(key, { resolve, reject, timer: setTimeout(() => stop("worker timeout"), ms) });
        worker.postMessage({ id: key, cmd, ...data }, transfer || []);
      });
    return {
      local: false,
      ready: () => ask("init", 3000, { opts }),
      add: (image, meta) => ask("frame", 5000, { width: image.width, height: image.height, buffer: image.data.buffer, meta }, [image.data.buffer]),
      finalize: () => ask("finalize", 8000),
      close: () => stop("closed"),
    };
  }
  async function openEngine(F, opts, local) {
    if (!local && core("createMultiViewSession") && typeof window.Worker === "function") {
      try {
        const engine = (F.engine = workerEngine(opts));
        await engine.ready();
        return;
      } catch (_) {
        if (F.engine) F.engine.close();
      }
    }
    if (!F.dead) F.engine = localEngine(opts);
  }
  const fuseOptions = (S, maxFrames) => ({ ...S.face, expectedArrows: Math.max(1, +S.s.perEnd || 6), maxFrames });

  /* ---------- 動かしてスキャン ---------- */
  const camLive = (S) => S.q("#scanCam").dataset.state === "live";
  const liveText = (S) => (S.capture === "sweep" ? "" : S.face.faceType === "triple" ? "3つの的を、画面の輪に重ねて撮ってください。" : "的の輪を、画面の輪に重ねて撮ってください。");
  function setCapture(S, capture) {
    if (S.capture === capture) return;
    stopSweep(S);
    S.capture = capture;
    paintCapture(S);
    S.fileMsg = "";
    if (camLive(S)) S.q("#scanMsg").textContent = liveText(S);
  }
  function paintCapture(S) {
    const cam = S.q("#scanCam"), sweep = S.capture === "sweep", live = camLive(S);
    cam.dataset.hud = S.capture;
    S.q("#scanShutter").hidden = !live || sweep;
    S.q("#scanHud").hidden = !live || !sweep;
    S.q("#scanCapture").hidden = cam.dataset.state === "off" || !core("createMultiViewSession");
    S.ovl.querySelectorAll("[data-capture]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.capture === S.capture)));
    paintHud(S);
  }
  function paintHud(S) {
    const F = S.sweep, p = F ? F.progress : {}, say = S.q("#scanGuide"), bar = S.q("#scanBar"), btn = S.q("#scanSweep");
    const slow = F && F.blurAt && performance.now() - F.blurAt < 1200;
    const text = F && F.enough ? "十分な角度がそろいました" : slow ? "少しゆっくり動かしてください" : "的を写したまま、ゆっくり左右に動かしてください";
    if (say.textContent !== text) say.textContent = text; /* 同じ文を読み上げ直さない */
    const pct = F ? Math.round(F.ratio * 100) : 0;
    bar.style.setProperty("--k", String(pct / 100));
    bar.setAttribute("aria-valuenow", String(pct));
    bar.setAttribute("aria-valuetext", `${Math.round(p.sweepDeg || 0)}度`);
    S.q("#scanHud").dataset.state = !F ? "idle" : F.enough ? "ready" : "sweep";
    S.q("#scanCount").textContent = `${F ? F.accepted : 0}枚・矢 ${F ? F.sure : 0}本`;
    btn.textContent = !F ? "スキャンを始める" : F.closing ? "読み取っています" : F.accepted >= 2 ? "ここで読み取る" : "スキャンをやめる";
    btn.disabled = !!(F && F.closing);
  }
  function stopSweep(S) {
    const F = S.sweep;
    S.sweep = null;
    if (F) {
      clearTimeout(F.timer);
      cancelAnimationFrame(F.raf);
      dropFrames(F);
    }
    S.q("#scanLive").replaceChildren();
    delete S.q("#scanCam").dataset.lock;
    paintHud(S);
  }
  function tapSweep(S) {
    const F = S.sweep;
    if (!F) return startSweep(S);
    if (F.closing) return;
    nativePulse("light");
    if (F.accepted < 2) return stopSweep(S);
    F.done = true;
    if (F.wake) F.wake();
  }
  async function startSweep(S) {
    if (!S.stream || !camLive(S)) return;
    const F = (S.sweep = Object.assign(newFrames(), { timer: 0, raf: 0, wake: null, done: false, closing: false, enough: false, blurAt: 0, ratio: 0, sure: 0, still: 0, count: -1, shape: null, lockAt: 0 }));
    const alive = () => S.sweep === F && !S.closed, opts = fuseOptions(S, SWEEP_FRAMES);
    S.q("#scanMsg").textContent = S.fileMsg = "";
    nativePulse("light");
    paintHud(S);
    try {
      await openEngine(F, opts, false);
      let from = performance.now();
      while (alive() && !F.done) {
        const t = performance.now();
        if (t - from >= SWEEP_MS || F.seen >= SWEEP_FRAMES) break;
        const crop = cropOf(S), image = crop && snapFrame(F, ...crop);
        if (image) {
          let r = null;
          try {
            r = await F.engine.add(image, { index: F.seen, t: Math.round(t - from) });
          } catch (e) {
            if (!alive()) return;
            if (!F.engine.local) {
              /* 別の場所の計算が止まったら、この画面の中で最初から集め直す */
              F.engine.close();
              F.engine = localEngine(opts);
              Object.assign(recount(F), { enough: false, ratio: 0, sure: 0, still: 0, count: -1 });
              from = performance.now();
              paintHud(S);
              continue;
            }
            console.warn("[target-scan]", e);
          }
          if (!alive()) return;
          takeFrame(S, F, r || { accepted: false });
        }
        if (F.done) break;
        const wait = Math.max(F.engine.local ? 60 : 0, SWEEP_GAP - (performance.now() - t));
        await new Promise((resolve) => {
          F.wake = resolve;
          F.timer = setTimeout(resolve, wait);
        });
      }
      if (!alive()) return;
      F.closing = true;
      paintHud(S);
      if (F.accepted < 2) {
        stopSweep(S);
        S.q("#scanMsg").textContent = "的の輪を続けて読み取れませんでした。的の全体が写る所から、もう一度始めてください。";
        return;
      }
    } catch (e) {
      if (!alive()) return;
      console.warn("[target-scan]", e);
      stopSweep(S);
      S.q("#scanMsg").textContent = "動かしながらの読み取りを始められませんでした。「1枚で撮る」か、写真を選んでください。";
      return;
    }
    let r = null;
    try {
      r = await F.engine.finalize();
    } catch (e) {
      if (alive()) console.warn("[target-scan]", e);
    }
    if (!alive()) return;
    const fused = fusedResult(F, r), extra = [];
    if (!fused) extra.push("角度を変えた映像を合わせられなかったので、1枚の写真から読み取りました。");
    else if (!F.enough) extra.push("カメラの動きが小さかったので、重なった矢は読み取れていないことがあります。");
    nativePulse("light");
    if (!takePhoto(S, F.best, 0, 0, F.best.width, F.best.height, fused, extra)) stopSweep(S);
  }
  function takeFrame(S, F, r) {
    const p = r.progress || {}, arrows = Array.isArray(r.fusedArrows) ? r.fusedArrows : [];
    keepFrame(F, r);
    if (r.reason === "blurry") F.blurAt = performance.now();
    F.ratio = Math.max(F.ratio, lim(+p.ratio || 0, 0, 1));
    /* 動かさずに枚数だけがそろったときは、角度がそろったとは言わない */
    if (!F.enough && p.ready && (p.sweepDeg >= 10 || p.ratio >= 1)) {
      F.enough = true;
      nativePulse("light");
    }
    if (r.accepted) {
      F.sure = arrows.filter(confirmed).length;
      F.still = F.sure === F.count ? F.still + 1 : 0;
      F.count = F.sure;
      if (F.enough && F.ratio >= 1 && F.still >= 2) F.done = true;
    }
    paintHud(S);
    lockLive(S, F, r.accepted ? r.calibration : null, arrows);
  }
  const confirmed = (a) => !!a.parallaxConfirmed || a.views >= 2;

  /* いまの映像に、的の輪と見つけた矢を重ねる。位置はいま届いた 1枚の的の傾きから求める */
  function lockLive(S, F, cal, arrows) {
    const now = performance.now(), cam = S.q("#scanCam"), ring = core("projectRingPoints"), dot = core("projectTargetToImage");
    if (!cal || !cal.homography || !ring || !dot) {
      if (F.shape && now - F.lockAt > 900) {
        cancelAnimationFrame(F.raf);
        F.shape = null;
        S.q("#scanLive").replaceChildren();
        delete cam.dataset.lock;
      }
      return;
    }
    const plan = ringPlan(S.face.faceType), w = ringW(S.face.faceD, S.face.faceType), next = { rings: [], pins: [] };
    plan.centers.forEach((cy) => plan.main.forEach((k) => next.rings.push(ring(cal, k * w, { cx: 0, cy, steps: 48 }) || [])));
    arrows.forEach((a) => {
      const at = dot(a.gx, a.gy, cal);
      if (at) next.pins.push({ ...at, a });
    });
    const from = F.shape, still = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    F.lockAt = now;
    cam.dataset.lock = "on";
    cancelAnimationFrame(F.raf);
    /* 1秒に 4〜5回の結果のあいだを短くつなぐ。遠く離れた点どうしはつながない */
    const mix = (a, b, k) => (a && Math.hypot(a.imgX - b.imgX, a.imgY - b.imgY) < 0.15 ? { ...b, imgX: a.imgX + (b.imgX - a.imgX) * k, imgY: a.imgY + (b.imgY - a.imgY) * k } : b);
    const step = () => {
      if (S.sweep !== F) return;
      const k = from && !still ? Math.min(1, (performance.now() - now) / 160) : 1;
      F.shape =
        k < 1
          ? {
              rings: next.rings.map((pts, i) => (from.rings[i] && from.rings[i].length === pts.length ? pts.map((p, j) => mix(from.rings[i][j], p, k)) : pts)),
              pins: next.pins.map((p) => mix(from.pins.find((q) => Math.hypot(q.a.gx - p.a.gx, q.a.gy - p.a.gy) < 1.3), p, k)),
            }
          : next;
      drawLive(S, F.shape);
      if (k < 1) F.raf = requestAnimationFrame(step);
    };
    step();
  }
  function drawLive(S, shape) {
    const cam = S.q("#scanCam"), svg = S.q("#scanLive"), w = cam.clientWidth, h = cam.clientHeight;
    if (!w || !h) return;
    const d = shape.rings.map((pts) => pathOf(pts, w, h)).join("");
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    svg.innerHTML = `<path class="halo" d="${d}"/><path class="main" d="${d}"/>${shape.pins
      .map(({ imgX, imgY, a }) => {
        const at = `cx="${f1(imgX * w)}" cy="${f1(imgY * h)}" r="7"`, z = zoneStyle(typeof a.s === "number" ? a.s : 0, a.X, S.face.faceType);
        return `<g class="livePin${confirmed(a) ? "" : " is-unsure"}"><circle class="back" ${at}/><circle ${at}${confirmed(a) ? ` style="fill:${z.bg}"` : ""}/></g>`;
      })
      .join("")}`;
  }

  /* ---------- 何枚かの写真・動画 ---------- */
  function stopJob(S) {
    const F = S.job;
    S.job = null;
    if (F) dropFrames(F);
  }
  /* el の出来事を待つ。開けなかったときと、待っても来ないときは false */
  function until(F, el, name, ms) {
    return new Promise((resolve) => {
      const end = (ok) => {
        clearTimeout(timer);
        el.removeEventListener(name, yes);
        el.removeEventListener("error", no);
        F.cancelWait = null;
        resolve(ok);
      };
      const yes = () => end(true), no = () => end(false), timer = setTimeout(no, ms);
      F.cancelWait = no;
      el.addEventListener(name, yes);
      el.addEventListener("error", no);
    });
  }
  const rest = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  function readFiles(S, files) {
    const used = files.slice(0, PHOTOS_MAX), left = files.length - used.length;
    return runJob(S, {
      open: async () => used.length,
      grab: async (F, i) => {
        const img = new Image(), url = URL.createObjectURL(used[i]);
        F.release = () => {
          F.release = null;
          img.src = "";
          URL.revokeObjectURL(url);
        };
        const loaded = until(F, img, "load", 15000);
        img.src = url;
        const ok = await loaded;
        return ok && img.naturalWidth ? { el: img, w: img.naturalWidth, h: img.naturalHeight, close: F.release } : null;
      },
      start: "写真を開いています。",
      say: (i, n) => `写真を読み取っています（${i}/${n}枚）。`,
      fail: "写真を開けませんでした。別の写真を選んでください。",
      extra: left > 0 ? [`写真は ${PHOTOS_MAX}枚まで使います。残りの ${left}枚は読み取っていません。`] : [],
      few: "角度を変えた写真を合わせられなかったので、1枚の写真から読み取りました。",
      part: (k, n) => `${n}枚のうち、的の輪を読み取れた ${k}枚を使いました。`,
    });
  }
  function readVideo(S, file) {
    let v = null, length = 0, frameId = null;
    const cancelFrame = () => {
      if (frameId != null && v.cancelVideoFrameCallback) v.cancelVideoFrameCallback(frameId);
      frameId = null;
    };
    return runJob(S, {
      video: file,
      open: async (F) => {
        const url = URL.createObjectURL(file);
        v = document.createElement("video");
        F.release = () => {
          F.release = null;
          cancelFrame();
          v.pause();
          v.removeAttribute("src");
          v.load();
          v.remove();
          URL.revokeObjectURL(url);
        };
        v.className = "scanClip";
        v.defaultMuted = v.muted = v.playsInline = true;
        v.preload = "auto";
        v.tabIndex = -1;
        v.setAttribute("aria-hidden", "true");
        S.q(".scanImport").append(v);
        const metadata = until(F, v, "loadedmetadata", 12000);
        v.src = url;
        v.load();
        if (!(await metadata) || F.dead) return 0;
        /* 止めた場面を描くため、消音で再生を試す。自動再生を断られても時刻を指定して読み取れる。 */
        await Promise.race([Promise.resolve(v.play()).catch(() => {}), rest(1500)]);
        if (F.dead) return 0;
        v.pause();
        length = v.duration;
        if (!Number.isFinite(length) || length <= 0) {
          /* 長さの書かれていない動画は、終わりまで進めて長さを知る */
          const ended = until(F, v, "seeked", 5000);
          v.currentTime = 1e7;
          await ended;
          if (F.dead) return 0;
          length = Number.isFinite(v.duration) && v.duration > 0 ? v.duration : v.currentTime;
        }
        return length > 0 && length < 1e7 ? lim(Math.round(length * 2), 8, 12) : 0;
      },
      grab: async (F, i, n) => {
        const seeked = until(F, v, "seeked", 5000);
        const drawn = typeof v.requestVideoFrameCallback === "function" ? new Promise((resolve) => { frameId = v.requestVideoFrameCallback(resolve); }) : null;
        v.currentTime = (length * (i + 0.5)) / n;
        const ok = await seeked;
        if (ok && drawn) await Promise.race([drawn, rest(120)]);
        cancelFrame();
        return ok && v.videoWidth && v.videoHeight && v.readyState >= 2 ? { el: v, w: v.videoWidth, h: v.videoHeight } : null;
      },
      start: "動画を開いています。",
      say: (i, n) => `動画を読み取っています（${i}/${n}）。`,
      fail: "この動画は読み取れませんでした。MP4（H.264）で保存し直した動画か、写真を選んでください。",
      extra: [],
      few: "動画の角度を合わせられなかったので、1枚の場面から読み取りました。",
      part: null,
    });
  }
  async function runJob(S, work) {
    const cam = S.q("#scanCam").dataset.state;
    stopCamera(S);
    S.fileToken = {};
    const meter = work.video && S.q(".scanImport progress");
    if (work.video) {
      S.videoFile = work.video;
      showStage(S, "video");
      S.q("#scanImportMsg").textContent = work.start;
      meter.removeAttribute("value");
      if (document.hidden) return;
    }
    const F = (S.job = newFrames()), alive = () => S.job === F && !S.closed;
    const say = (text) => {
      if (S.stage === "video") S.q("#scanImportMsg").textContent = text;
      else S.q("#scanMsg").textContent = S.fileMsg = text;
    };
    if (cam !== "off") camState(S, "wait", "");
    say(work.start);
    let r = null, total = 0;
    const feed = async (local) => {
      await openEngine(F, fuseOptions(S, total), local);
      let missed = 0;
      for (let i = 0; i < total && alive(); i++) {
        say(work.say(i + 1, total));
        if (meter) { meter.max = total; meter.value = i; }
        const shot = await work.grab(F, i, total);
        if (!alive()) return;
        if (!shot) {
          if (work.video) {
            /* 開けない動画で全場面の待ち時間を重ねない。読めた場面があればその分を使う。 */
            if (++missed >= 2) break;
            continue;
          }
          if (F.release) F.release();
          continue;
        }
        missed = 0;
        let image = null;
        try {
          image = snapFrame(F, shot.el, 0, 0, shot.w, shot.h);
        } catch (_) {}
        if (shot.close) shot.close();
        if (!image) continue;
        let got = null;
        try {
          got = await F.engine.add(image, { index: i });
        } catch (e) {
          if (!alive() || !F.engine.local) throw e;
          console.warn("[target-scan]", e);
        }
        if (!alive()) return;
        keepFrame(F, got || { accepted: false });
      }
      if (alive()) {
        if (meter) meter.value = total;
        r = await F.engine.finalize();
      }
    };
    try {
      total = await work.open(F);
      if (!alive()) return;
      if (total) {
        try {
          await feed(false);
        } catch (e) {
          if (!alive()) return;
          if (!F.engine || F.engine.local) throw e;
          /* 別の場所の計算が止まったら、この画面の中で最初からやり直す */
          F.engine.close();
          recount(F);
          await feed(true);
        }
      }
    } catch (e) {
      if (alive()) console.warn("[target-scan]", e);
    }
    if (!alive()) return;
    if (F.best) {
      const fused = fusedResult(F, r), extra = work.extra.slice();
      if (F.accepted && !fused) extra.push(work.few);
      else if (fused && work.part && F.accepted < total) extra.push(work.part(F.accepted, total));
      if (takePhoto(S, F.best, 0, 0, F.best.width, F.best.height, fused, extra)) return;
    }
    stopJob(S);
    if (work.video) {
      showStage(S, "source");
      camState(S, "off", "");
    }
    say(work.fail);
    if (!work.video && cam !== "off") startCamera(S);
  }

  /* ---------- 読み取り ---------- */
  function detect(S, again) {
    if (S.busy || !S.image) return;
    S.busy = true;
    S.note = "";
    S.sel = null;
    S.q("#scanBusy").hidden = false;
    paint(S);
    const image = S.image;
    /* 「読み取っています」を先に描いてから計算する */
    setTimeout(() => {
      if (S.closed || S.image !== image) return;
      /* 先に手で入れた矢も的に刺さっているので、残りの射数ではなく 1エンドの本数を伝える */
      const opts = { ...S.face, expectedArrows: Math.max(1, +S.s.perEnd || 6) };
      let r = null;
      try {
        const rescan = core("rescanWithCalibration"), analyze = core("analyzeImage");
        r = again ? rescan && rescan(image, S.cal, opts) : analyze && analyze(image, opts);
      } catch (e) {
        console.warn("[target-scan]", e);
      }
      S.busy = false;
      S.q("#scanBusy").hidden = true;
      adopt(S, r, again);
    }, 40);
  }
  function adopt(S, r, again) {
    const found = !!(r && r.ok);
    /* 再検出は手元の 1枚だけで行うので、合わせた枚数はもう言わない */
    if (again) Object.assign(S, { multi: null, extra: [] });
    S.codes = r && Array.isArray(r.warnings) ? r.warnings.filter((c) => CODE_TEXT[c]) : [];
    if (!found && !S.codes.length) S.codes = ["target_not_found"];
    if (!again) {
      const cal = r && r.calibration;
      const anchors = cal && Array.isArray(cal.anchors) && cal.anchors.length === 4 ? cal.anchors : middleAnchors(S);
      S.anchors = anchors.map((a) => ({ imgX: a.imgX, imgY: a.imgY }));
      /* 読み取りが返した変換をそのまま使う。無いときだけ 4点から作る */
      S.cal = cal && cal.homography && cal.invHomography ? cal : calibrate(S, S.anchors);
      S.good = S.anchors.map((a) => ({ ...a }));
    }
    ringLines(S);
    /* 再検出では、手で足した矢と動かした矢、この 1枚では隠れている矢を残し、その近くに見つかった矢は重ねない */
    const kept = again ? S.arrows.filter((a) => a.manual || a.unoccluded) : [];
    const near = Math.max(1.6 * S.face.arrowR, 0.7);
    const fresh = (found && Array.isArray(r.arrows) ? r.arrows : [])
      .filter((a) => Number.isFinite(a.gx) && Number.isFinite(a.gy) && !kept.some((k) => Math.hypot(k.gx - a.gx, k.gy - a.gy) < near))
      .map((a) => ({ ...a, id: ++S.seq, manual: false }));
    S.arrows = kept.concat(fresh);
    setMode(S, found && (S.arrows.length || !again) ? "arrows" : "align");
  }
  /* 的が見つからないときの始まりの位置（写真の中央） */
  function middleAnchors(S) {
    const t = core("defaultAnchorTargets") ? core("defaultAnchorTargets")(S.face.faceD, S.face.faceType) : null;
    if (!t) return [[0.5, 0.2], [0.8, 0.5], [0.5, 0.8], [0.2, 0.5]].map(([imgX, imgY]) => ({ imgX, imgY }));
    const { width: w, height: h } = S.image;
    const k = 0.38 * Math.min(w / Math.abs(t[1].x), h / Math.abs(t[0].y));
    return t.map((p) => ({ imgX: 0.5 + (p.x * k) / w, imgY: 0.5 - (p.y * k) / h }));
  }
  /* 4点が 上→右→下→左 の順に時計回りの、へこみのない四角でなければ使わない（裏返しの的で採点しないため） */
  function calibrate(S, anchors) {
    for (let i = 0; i < 4; i++) {
      const a = anchors[i], b = anchors[(i + 1) % 4], c = anchors[(i + 2) % 4];
      if (!((b.imgX - a.imgX) * (c.imgY - b.imgY) - (b.imgY - a.imgY) * (c.imgX - b.imgX) > 1e-4)) return null;
    }
    try {
      const cal = core("calibrateFromAnchors")(anchors.map((a) => ({ ...a })), { faceD: S.face.faceD, faceType: S.face.faceType });
      return cal && cal.ok ? cal : null;
    } catch (_) {
      return null;
    }
  }
  function hitAt(S, imgX, imgY) {
    if (!S.cal) return null;
    try {
      return core("reprojectPoint")(imgX, imgY, S.cal, S.face);
    } catch (_) {
      return null;
    }
  }
  /* 位置から決まる値だけを入れ替える。枠の外れで位置が決まらない矢は、点数なしで残す */
  function rescore(S, a) {
    Object.assign(a, hitAt(S, a.imgX, a.imgY) || { gx: NaN, gy: NaN, s: null, X: false, lineCut: false });
  }
  function ringLines(S) {
    const f = core("projectRingPoints"), plan = ringPlan(S.face.faceType), w = ringW(S.face.faceD, S.face.faceType);
    S.rings = [];
    if (!f || !S.cal) return;
    plan.centers.forEach((cy) =>
      plan.ks.forEach((k) => S.rings.push({ cls: k === plan.key ? "key" : plan.main.includes(k) ? "main" : "thin", pts: f(S.cal, k * w, { cx: 0, cy, steps: 72 }) })),
    );
  }

  /* ---------- 表示 ---------- */
  const usable = (S) => S.arrows.filter((a) => typeof a.s === "number" && Number.isFinite(a.gx) && Number.isFinite(a.gy));
  const scoreText = (a) => (typeof a.s !== "number" ? "—" : `${scoreLabel(a)}${a.lineCut ? " 線かみ" : ""}`);
  const scoreName = (a) => (typeof a.s !== "number" ? "位置を読めません" : `${a.s === 0 ? "ミス" : a.X ? "X" : `${a.s}点`}${a.lineCut ? "、線かみ" : ""}`);
  const selected = (S) => S.arrows.find((a) => a.id === S.sel) || null;
  function setMode(S, mode) {
    S.mode = mode === "align" ? "align" : "arrows";
    S.note = "";
    paint(S);
  }
  function paintLater(S) {
    if (S.raf || S.closed) return;
    S.raf = requestAnimationFrame(() => {
      S.raf = 0;
      paint(S);
    });
  }
  function paint(S) {
    if (S.closed || S.stage !== "review") return;
    S.sheet.dataset.view = S.mode;
    S.ovl.querySelectorAll("[data-mode]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === S.mode)));
    paintStage(S);
    paintPanel(S);
    if (S.drag && S.drag.loupe) paintLoupe(S);
  }
  const pathOf = (pts, w, h) => (pts.length ? `M${pts.map((p) => `${f1(p.imgX * w)} ${f1(p.imgY * h)}`).join("L")}Z` : "");
  function paintStage(S) {
    const box = S.q("#scanStage"), w = box.clientWidth, h = box.clientHeight;
    if (!w || !h) return;
    const svg = S.q("#scanOverlay");
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    const d = { thin: "", main: "", key: "" };
    S.rings.forEach((r) => (d[r.cls] += pathOf(r.pts, w, h)));
    let html = `<path class="halo" d="${d.thin}${d.main}${d.key}"/><path class="thin" d="${d.thin}"/><path class="main" d="${d.main}"/><path class="key" d="${d.key}"/>`;
    const ghost = S.drag && S.drag.kind === "new" && S.drag.loupe ? S.drag.pin : null;
    const pins = ghost ? S.arrows.concat(ghost) : S.arrows;
    /* 番号は矢の先に重ねず、記録画面と同じ並べ方で横へ引き出す */
    const pts = pins.map((a) => ({ x: a.imgX * w, y: -a.imgY * h }));
    const lay = layoutArrowLabels(pts, 1, { x: 0, y: 0, width: w, height: h });
    S.labels = lay.labels.map((l) => ({ x: l.x, y: -l.y }));
    const foot = core("projectRingPoints");
    pins.forEach((a, i) => {
      const x = f1(pts[i].x), y = f1(-pts[i].y), lx = f1(S.labels[i].x), ly = f1(S.labels[i].y);
      const z = zoneStyle(typeof a.s === "number" ? a.s : 0, a.X, S.face.faceType);
      const on = a === ghost || a.id === S.sel;
      /* 判定に使う矢の円を、写真の傾きに合わせてそのままの大きさで描く */
      const real = foot && S.cal && Number.isFinite(a.gx) ? pathOf(foot(S.cal, S.face.arrowR, { cx: a.gx, cy: a.gy, steps: 16 }), w, h) : "";
      const cross = on ? `M${x - 17} ${y}h9M${x + 8} ${y}h9M${x} ${y - 17}v9M${x} ${y + 8}v9` : "";
      html += `<g class="scanPin${on ? " is-on" : ""}${a.confidence < UNSURE ? " is-unsure" : ""}${a.lineCut ? " is-cut" : ""}" data-testid="scan-pin-${i + 1}">
        <path class="lead back" d="M${x} ${y}L${lx} ${ly}"/><path class="lead" d="M${x} ${y}L${lx} ${ly}"/>
        <circle class="loc back" cx="${x}" cy="${y}" r="8"/><circle class="loc" cx="${x}" cy="${y}" r="8"/>
        <path class="foot" d="${real}"/><path class="cross back" d="${cross}"/><path class="cross" d="${cross}"/>
        ${a.lineCut ? `<circle class="cut back" cx="${lx}" cy="${ly}" r="13.5"/><circle class="cut" cx="${lx}" cy="${ly}" r="13.5"/>` : ""}
        <circle class="tag" cx="${lx}" cy="${ly}" r="11" style="fill:${z.bg}"/><text x="${lx}" y="${ly}" style="fill:${z.fg}">${i + 1}</text></g>`;
    });
    svg.innerHTML = html;
    S.ovl.querySelectorAll(".scanAnchor").forEach((b, i) => {
      const a = S.anchors[i];
      b.hidden = S.mode !== "align" || !a || S.busy;
      if (!a) return;
      b.style.left = `${f1(lim(a.imgX, 0, 1) * w)}px`;
      b.style.top = `${f1(lim(a.imgY, 0, 1) * h)}px`;
    });
  }
  function warningLines(S, count, left) {
    const out = S.extra.concat(S.codes.map((c) => CODE_TEXT[c]));
    if (!S.codes.includes("target_not_found")) {
      if (!S.arrows.length) out.push("矢を見つけられませんでした。「矢を調整」で写真をタップすると、矢を足せます。");
      else if (S.arrows.some((a) => a.confidence < UNSURE)) out.push("点線の輪の矢は、はっきり写っていません。位置を確かめてください。");
    }
    if (S.arrows.length > count) out.push("位置を読めない矢（—）は記入しません。");
    if (!left) out.push(activeStatus(S.s).allDone && activeEditEnd(S.s) < 0 ? "規定の射数を記録し終えているので、写真の矢は記入できません。" : "このエンドは射数がそろっています。やめて「エンド確定」を押すと、次のエンドに記入できます。");
    else if (count > left) out.push(`矢が ${count}本ありますが、このエンドの残りは ${left}射です。このまま記入すると、${left + 1}番からあとは入りません。`);
    return out;
  }
  function paintPanel(S) {
    const ok = usable(S), left = room(S.s), going = ok.slice(0, left), n = going.length;
    /* 動かしている間は注意を入れ替えない。高さが変わると、指の下の写真が動いてしまう */
    if (!S.drag) {
      const warn = S.q("#scanWarn"), lines = S.busy ? [] : warningLines(S, ok.length, left);
      const warnHtml = lines.map((t) => `<p>${t}</p>`).join("");
      if (S.warnHtml !== warnHtml) warn.innerHTML = S.warnHtml = warnHtml; /* 同じ文を読み上げ直さない */
      warn.hidden = !lines.length;
    }

    const note = S.q("#scanMulti"), hid = S.multi ? S.multi.occludedRecovered || 0 : 0;
    note.hidden = !S.multi;
    note.textContent = S.multi ? `${S.multi.framesAccepted}視点から統合${hid ? `・隠れていた ${hid}本を補完` : ""}` : "";

    const focused = document.activeElement, keep = focused && S.ovl.contains(focused) ? focused.dataset : {};
    const tool = S.q("#scanTool"), a = selected(S);
    if (S.mode === "align") {
      const hint = S.drag && S.drag.bad ? "この位置では枠がつぶれます。点を広げてください。" : S.note || `4つの点を、${ringPlan(S.face.faceType).hint}に合わせてください。`;
      tool.innerHTML = `<p>${hint}</p><button type="button" class="btn sec" id="scanRescan" data-testid="scan-rescan" data-act="rescan"${S.busy || !S.cal ? " disabled" : ""}>この枠で再検出</button>`;
    } else if (a) {
      const no = S.arrows.indexOf(a) + 1;
      tool.innerHTML = `<p><b>${no}番 ${scoreName(a)}</b><br>指か矢印キーで動かせます。</p><button type="button" class="btn danger" data-testid="scan-delete" data-act="delete">この矢を外す</button>`;
    } else tool.innerHTML = `<p>写真をタップすると矢を足せます。ピンは指で動かせます。</p>`;

    const sum = sumScores(left ? going : ok);
    S.q("#scanChips").innerHTML = `<div class="scanTotal"><span>${S.arrows.length}本</span><b>計 ${sum}点</b></div><div class="scanChipGrid" style="--rows:${lim(Math.ceil((+S.s.perEnd || 6) / 3), 1, 2)}">${S.arrows
      .map((p, i) => {
        const z = zoneStyle(typeof p.s === "number" ? p.s : 0, p.X, S.face.faceType), out = !going.includes(p);
        return `<div class="scanChip${p.id === S.sel ? " is-on" : ""}${out ? " is-out" : ""}"><button type="button" class="pick" data-act="pick" data-id="${p.id}" aria-pressed="${p.id === S.sel}" aria-label="${i + 1}番 ${scoreName(p)}${out ? "（記入しません）" : ""}"><i>${i + 1}</i><b style="background:${z.bg};color:${z.fg}">${typeof p.s === "number" ? scoreLabel(p) : "—"}</b>${p.lineCut ? "<small>線かみ</small>" : ""}</button><button type="button" class="del" data-act="remove" data-id="${p.id}" aria-label="${i + 1}番の矢を外す">×</button></div>`;
      })
      .join("")}</div>`;
    if (keep.act) {
      const back = [...S.ovl.querySelectorAll(`[data-act="${keep.act}"]`)].find((b) => b.dataset.id === keep.id);
      if (back) back.focus({ preventScroll: true });
    }
    S.q("#scanEnd").textContent = endLabel(S.s);
    const go = S.q("#scanCommit");
    go.textContent = `この ${n} 射を記入する`;
    go.disabled = S.busy || !n;
  }

  /* ---------- 2.5 倍の拡大鏡 ---------- */
  function paintLoupe(S) {
    const D = S.drag, el = S.q("#scanLoupe"), cv = el.querySelector("canvas"), photo = S.q("#scanPhoto");
    const box = S.q("#scanStage"), w = box.clientWidth, h = box.clientHeight;
    if (!D || !photo.width || !w) return;
    const at = D.kind === "anchor" ? S.anchors[D.index] : D.pin;
    const dpr = Math.min(3, window.devicePixelRatio || 1), size = Math.round(LOUPE * dpr);
    if (cv.width !== size) cv.width = cv.height = size;
    const g = cv.getContext("2d"), c = LOUPE / 2, k = (w * ZOOM) / photo.width;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = "#101316";
    g.fillRect(0, 0, LOUPE, LOUPE);
    g.save();
    g.translate(c, c);
    g.scale(k, k);
    g.drawImage(photo, -at.imgX * photo.width, -at.imgY * photo.height);
    g.restore();
    const line = (pts, width, color) => {
      g.beginPath();
      pts.forEach((p, i) => g[i ? "lineTo" : "moveTo"](c + (p.imgX - at.imgX) * w * ZOOM, c + (p.imgY - at.imgY) * h * ZOOM));
      g.closePath();
      g.lineWidth = width;
      g.strokeStyle = color;
      g.stroke();
    };
    S.rings.forEach((r) => {
      line(r.pts, 3, "rgba(0,0,0,.55)");
      line(r.pts, 1.2, r.cls === "key" ? "#65D8EA" : "#fff");
    });
    const foot = core("projectRingPoints");
    if (D.kind !== "anchor" && foot && S.cal && Number.isFinite(at.gx)) {
      const pts = foot(S.cal, S.face.arrowR, { cx: at.gx, cy: at.gy, steps: 24 });
      line(pts, 3.5, "#101316");
      line(pts, 1.5, "#fff");
    }
    [[4, "#101316"], [1.6, "#FFB23E"]].forEach(([width, color]) => {
      g.beginPath();
      [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([x, y]) => {
        g.moveTo(c + x * 12, c + y * 12);
        g.lineTo(c + x * 34, c + y * 34);
      });
      g.lineWidth = width;
      g.strokeStyle = color;
      g.stroke();
    });
    el.querySelector("b").textContent = D.kind === "anchor" ? MARK[D.index] : scoreText(at);
    /* 指と反対側の上の角に出す。写真が小さくて指に近いときは、いちばん遠い角へ移す */
    el.hidden = false;
    const wrap = S.q("#scanBox"), W = wrap.clientWidth, H = wrap.clientHeight, eh = el.offsetHeight;
    const px = D.px == null ? box.offsetLeft + at.imgX * w : D.px, py = D.py == null ? box.offsetTop + at.imgY * h : D.py;
    const corners = [[W - LOUPE - 4, 4], [4, 4], [W - LOUPE - 4, H - eh - 4], [4, H - eh - 4]].map(([x, y]) => ({ x, y, d: Math.hypot(x + c - px, y + c - py) }));
    const first = corners[px < W / 2 ? 0 : 1];
    const best = first.d > c + 36 ? first : corners.reduce((m, p) => (p.d > m.d ? p : m));
    el.style.transform = `translate(${f1(best.x)}px,${f1(best.y)}px)`;
  }
  function endDrag(S) {
    clearTimeout(S.loupeTimer);
    S.drag = null;
    S.q("#scanLoupe").hidden = true;
  }

  /* ---------- 写真の上の操作 ---------- */
  function bindStage(S) {
    const box = S.q("#scanStage");
    const where = (e) => {
      const r = box.getBoundingClientRect(), b = S.q("#scanBox").getBoundingClientRect();
      return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height, w: r.width, h: r.height, px: e.clientX - b.left, py: e.clientY - b.top };
    };
    box.addEventListener("pointerdown", (e) => {
      if (S.busy || S.drag || !e.isPrimary || e.button !== 0) return;
      const p = where(e), base = { id: e.pointerId, x0: e.clientX, y0: e.clientY, px: p.px, py: p.py, moved: false, loupe: false };
      const knob = e.target.closest(".scanAnchor");
      if (S.mode === "align") {
        if (!knob) return;
        const index = +knob.dataset.anchor, a = S.anchors[index];
        S.drag = { ...base, kind: "anchor", index, dx: a.imgX - p.x, dy: a.imgY - p.y };
      } else {
        const pin = pinNear(S, p);
        if (pin) {
          S.sel = pin.id;
          S.drag = { ...base, kind: "pin", pin, from: { ...pin }, dx: pin.imgX - p.x, dy: pin.imgY - p.y };
        } else {
          if (!S.cal) return;
          S.sel = null;
          S.drag = { ...base, kind: "new", pin: { id: 0, imgX: p.x, imgY: p.y, confidence: 1, manual: true }, dx: 0, dy: 0 };
          rescore(S, S.drag.pin);
        }
      }
      try {
        box.setPointerCapture(e.pointerId);
      } catch (_) {}
      const D = S.drag;
      S.loupeTimer = setTimeout(() => {
        if (S.drag !== D) return;
        D.loupe = true;
        paint(S);
      }, 120);
      paint(S);
    });
    box.addEventListener("pointermove", (e) => {
      const D = S.drag;
      if (!D || e.pointerId !== D.id) return;
      if (!D.moved && Math.hypot(e.clientX - D.x0, e.clientY - D.y0) < 4) return;
      const p = where(e);
      D.moved = D.loupe = true;
      D.px = p.px;
      D.py = p.py;
      if (D.kind === "anchor") moveAnchor(S, D.index, p.x + D.dx, p.y + D.dy);
      else {
        D.out = p.x < 0 || p.x > 1 || p.y < 0 || p.y > 1;
        movePin(S, D.pin, p.x + D.dx, p.y + D.dy);
      }
      paintLater(S);
    });
    box.addEventListener("pointerup", (e) => {
      const D = S.drag;
      if (!D || e.pointerId !== D.id) return;
      if (D.kind === "new" && !D.out && typeof D.pin.s === "number") {
        S.arrows.push({ ...D.pin, id: ++S.seq });
        S.sel = S.seq;
        nativePulse("light");
      } else if (D.kind === "anchor") settleAnchors(S);
      endDrag(S);
      paint(S);
    });
    const cancel = (e) => {
      const D = S.drag;
      if (!D || e.pointerId !== D.id) return;
      /* 途中で指が取り上げられたら、動かす前に戻す */
      if (D.kind === "pin" && D.moved) Object.assign(D.pin, D.from);
      else if (D.kind === "anchor") settleAnchors(S);
      endDrag(S);
      paint(S);
    };
    box.addEventListener("pointercancel", cancel);
    box.addEventListener("lostpointercapture", cancel);
    box.addEventListener("contextmenu", (e) => e.preventDefault());
    const STEP = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    box.addEventListener("keydown", (e) => {
      const knob = e.target.closest(".scanAnchor"), d = STEP[e.key];
      if (!knob || !d || S.drag || S.busy) return;
      e.preventDefault();
      const i = +knob.dataset.anchor, k = e.shiftKey ? 8 : 1, a = S.anchors[i];
      moveAnchor(S, i, a.imgX + (d[0] * k) / box.clientWidth, a.imgY + (d[1] * k) / box.clientHeight);
      settleAnchors(S);
      flashLoupe(S, { kind: "anchor", index: i });
    });
    S.stepPin = (pin, key) => {
      const d = STEP[key], f = core("projectTargetToImage");
      if (!d || !f || !Number.isFinite(pin.gx)) return false;
      const q = f(pin.gx + d[0] * 0.1, pin.gy - d[1] * 0.1, S.cal);
      if (q) movePin(S, pin, q.imgX, q.imgY);
      flashLoupe(S, { kind: "pin", pin });
      return true;
    };
  }
  /* キーで動かしたときも、少しの間だけ拡大鏡を出す */
  function flashLoupe(S, D) {
    clearTimeout(S.loupeTimer);
    paint(S);
    const real = S.drag;
    S.drag = D;
    paintLoupe(S);
    S.drag = real;
    S.loupeTimer = setTimeout(() => {
      if (!S.drag) S.q("#scanLoupe").hidden = true;
    }, 900);
  }
  /* 近くの矢のうち、いちばん近いもの。番号の丸をつかんでもよい */
  function pinNear(S, p) {
    let best = null, dist = Infinity;
    S.arrows.forEach((a, i) => {
      const l = S.labels[i], tip = Math.hypot((a.imgX - p.x) * p.w, (a.imgY - p.y) * p.h);
      const tag = l ? Math.hypot(l.x - p.x * p.w, l.y - p.y * p.h) : Infinity;
      const d = Math.min(tip <= HIT ? tip : Infinity, tag <= 13 ? tag : Infinity);
      if (d < dist) {
        dist = d;
        best = a;
      }
    });
    return best;
  }
  function movePin(S, a, x, y) {
    a.imgX = lim(x, 0, 1);
    a.imgY = lim(y, 0, 1);
    a.confidence = 1; /* 人が置いた位置 */
    a.manual = true;
    rescore(S, a);
  }
  function moveAnchor(S, i, x, y) {
    S.anchors[i] = { imgX: lim(x, -0.5, 1.5), imgY: lim(y, -0.5, 1.5) };
    const cal = calibrate(S, S.anchors);
    if (S.drag) S.drag.bad = !cal;
    S.note = "";
    if (!cal) return;
    S.cal = cal;
    S.good = S.anchors.map((a) => ({ ...a }));
    ringLines(S);
    S.arrows.forEach((a) => rescore(S, a));
  }
  /* 指を離した所で枠が作れなければ、最後に使えた 4点へ戻す（見えている枠と点数を食い違わせない） */
  function settleAnchors(S) {
    if (calibrate(S, S.anchors) || !S.good) return;
    S.anchors = S.good.map((a) => ({ ...a }));
    S.note = "枠がつぶれる位置だったので、点を戻しました。";
  }
  function bindChips(S) {
    const drop = (id) => {
      const i = S.arrows.findIndex((a) => a.id === id);
      if (i < 0) return;
      S.arrows.splice(i, 1);
      if (S.sel === id) S.sel = null;
      nativePulse("light");
      paint(S);
      const next = S.arrows[Math.min(i, S.arrows.length - 1)];
      const el = next && S.q(`.del[data-id="${next.id}"]`);
      (el || S.sheet).focus({ preventScroll: true });
    };
    const panel = S.q(".scanPanel");
    panel.addEventListener("click", (e) => {
      const b = e.target.closest("[data-act]");
      if (!b || S.busy) return;
      const id = +b.dataset.id;
      if (b.dataset.act === "rescan") detect(S, true);
      else if (b.dataset.act === "remove") drop(id);
      else if (b.dataset.act === "delete") drop(S.sel);
      else {
        S.sel = S.sel === id ? null : id;
        if (S.mode === "align") S.mode = "arrows";
        paint(S);
      }
    });
    panel.addEventListener("keydown", (e) => {
      const b = e.target.closest(".pick"), a = b && S.arrows.find((x) => x.id === +b.dataset.id);
      if (!a || S.busy || S.drag) return;
      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        drop(a.id);
      } else if (/^Arrow/.test(e.key)) {
        e.preventDefault();
        S.sel = a.id;
        S.stepPin(a, e.key);
      }
    });
  }

  /* ---------- 記入 ---------- */
  function commit(S) {
    if (S.closed || S.busy) return;
    /* 開いている間に別の画面で記録が入れ替わったら、違うエンドへ入れない */
    if (db.active !== S.s || activeEditArr(S.s) !== S.arr) {
      shut(S);
      toast("記録が切り替わったので、写真の矢は入れていません", 3200);
      return;
    }
    const list = usable(S).map((a) => ({ gx: a.gx, gy: a.gy, s: a.s, X: !!a.X }));
    if (!list.length) return;
    const r = typeof applyScannedArrows === "function" ? applyScannedArrows(list) : null;
    if (!r || !r.added) {
      toast("記入できませんでした。エンドの残りの射数を確かめてください", 3200);
      return;
    }
    shut(S);
    if (r.skipped) toast(`残りの枠に入らない ${r.skipped}本は記入していません`, 3200);
  }

  return Object.freeze({ open });
})();
