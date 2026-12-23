"use strict";
/* Archery Note v2: 的の写真から点数を読み取る画面（docs/target-scan-contract.md 4節）。
   写真・映像・画素は、この画面を開いている間だけメモリに置く。保存も送信もしない。
   位置の計算は 43-target-scan-core.js、点数は 20-scoring.js、記入は 50-record-view.js の applyScannedArrows が受け持つ。
   座標は写真の幅と高さを 1 とした (imgX, imgY)。画面に描くときだけ px に直す */
const TargetScanUI = (() => {
  const PHOTO_MAX = 1600; /* 手元に置く写真の長い辺（px）。拡大鏡で見ても粗くならない大きさ */
  const DETECT_MAX = 960; /* 読み取りに渡す画像の長い辺（px） */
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
      sel: null, mode: "arrows", codes: [], note: "", busy: false, touched: false, drag: null, raf: 0, loupeTimer: 0, fileMsg: "", warnHtml: "",
    };
    const ovl = (S.ovl = document.createElement("div"));
    ovl.className = "ovl scanOvl";
    ovl.innerHTML = `<div class="sheet scanSheet" data-testid="target-scan-sheet" data-stage="source" data-face="${esc(s.faceType)}">
      <div class="scanHead"><h3>写真から点数を読み取る</h3><span id="scanEnd"></span></div>
      <section class="scanSource" data-testid="scan-source" aria-label="写真を撮る・選ぶ">
        <div class="scanCam" id="scanCam" data-state="wait">
          <video id="scanVideo" playsinline muted aria-label="カメラの映像"></video>
          ${reticleSvg(s.faceType)}
          <button type="button" class="scanShutter" id="scanShutter" data-testid="scan-shutter" aria-label="この映像を撮る" hidden><i></i></button>
        </div>
        <p class="scanMsg" id="scanMsg" role="status"></p>
        <div class="scanPicks">
          <label class="btn sec scanPick"><span>カメラで撮る</span><input type="file" accept="image/*" capture="environment" data-testid="scan-camera-input" aria-label="端末のカメラで的を撮る"></label>
          <label class="btn sec scanPick"><span>写真を選ぶ</span><input type="file" accept="image/*" data-testid="scan-file-input" aria-label="保存してある写真を選ぶ"></label>
        </div>
        <p class="basis scanBasis">的の正面から、輪の全体が入るように撮ると読み取りやすくなります。写真はこの端末の中だけで読み取り、保存しません。</p>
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
    openModal(ovl, { escapeTarget: "#scanClose" });
    q("#scanClose").onclick = () => shut(S);
    q("#scanRetake").onclick = () => retake(S);
    q("#scanCommit").onclick = () => commit(S);
    q("#scanShutter").onclick = () => shoot(S);
    ovl.querySelectorAll('input[type="file"]').forEach((input) => {
      input.disabled = !ready;
      input.onchange = () => {
        const file = input.files && input.files[0];
        if (file) readFile(S, file);
        input.value = "";
      };
    });
    ovl.querySelectorAll("[data-mode]").forEach((b) => (b.onclick = () => setMode(S, b.dataset.mode)));
    bindStage(S);
    bindChips(S);
    /* 背景のタップで閉じる。手で直した後は、押し間違いで消えないよう「やめる」だけで閉じる */
    let onBack = false;
    ovl.addEventListener("pointerdown", (e) => (onBack = e.target === ovl));
    ovl.addEventListener("click", (e) => {
      if (onBack && e.target === ovl && !S.touched) shut(S);
    });
    /* 裏へ回ったらカメラを止める。戻ったら、使えていたときだけ始め直す（断られたあとに許可を聞き直さない） */
    let resume = false;
    S.onHide = () => {
      if (document.visibilityState === "hidden") {
        resume = S.stage === "source" && q("#scanCam").dataset.state !== "off";
        if (resume) stopCamera(S);
      } else if (resume && S.stage === "source" && !S.stream && !S.urls.size) startCamera(S);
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
      sel: null, drag: null, raf: 0, note: "", busy: false, touched: false,
    });
    S.q("#scanLoupe").hidden = true;
    S.q("#scanOverlay").replaceChildren();
  }
  function teardown(S) {
    if (S.closed) return;
    S.closed = true;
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
    S.q(".scanSource").hidden = review;
    S.q(".scanReview").hidden = !review;
    S.q("#scanRetake").hidden = !review;
    S.q("#scanCommit").hidden = !review;
    S.sheet.scrollTop = 0;
    S.sheet.focus({ preventScroll: true });
  }

  /* ---------- 写真を用意する ---------- */
  function camState(S, state, text) {
    S.q("#scanCam").dataset.state = state;
    S.q("#scanShutter").hidden = state !== "live";
    /* 写真を開けなかった案内は、遅れて届くカメラの案内で消さない */
    if (!S.fileMsg) S.q("#scanMsg").textContent = text;
  }
  async function startCamera(S) {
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
      camState(S, "live", S.face.faceType === "triple" ? "3つの的を、画面の輪に重ねて撮ってください。" : "的の輪を、画面の輪に重ねて撮ってください。");
    } catch (e) {
      if (stream) stream.getTracks().forEach((t) => t.stop());
      if (stale()) return;
      stopCamera(S);
      const denied = e && (e.name === "NotAllowedError" || e.name === "SecurityError");
      camState(S, "off", denied ? "カメラの使用が許可されていません。下のボタンから撮るか、写真を選んでください。" : "カメラの映像を出せませんでした。下のボタンから撮るか、写真を選んでください。");
    }
  }
  /* 画面に見えている範囲だけを切り出す（映像は枠いっぱいに広げて出しているため） */
  function shoot(S) {
    const v = S.q("#scanVideo"), vw = v.videoWidth, vh = v.videoHeight;
    if (!S.stream || !vw || !vh) return;
    const box = v.getBoundingClientRect(), k = Math.min(vw / box.width, vh / box.height);
    const w = box.width * k, h = box.height * k;
    nativePulse("light");
    takePhoto(S, v, (vw - w) / 2, (vh - h) / 2, w, h);
  }
  function readFile(S, file) {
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
  function takePhoto(S, source, sx, sy, sw, sh) {
    const fit = (max) => {
      const k = Math.min(1, max / Math.max(sw, sh));
      return [Math.max(1, Math.round(sw * k)), Math.max(1, Math.round(sh * k))];
    };
    const photo = S.q("#scanPhoto");
    const small = document.createElement("canvas");
    try {
      [photo.width, photo.height] = fit(PHOTO_MAX);
      photo.getContext("2d").drawImage(source, sx, sy, sw, sh, 0, 0, photo.width, photo.height);
      [small.width, small.height] = fit(DETECT_MAX);
      const ctx = small.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(photo, 0, 0, small.width, small.height);
      S.image = ctx.getImageData(0, 0, small.width, small.height);
    } catch (_) {
      dropPhoto(S);
      S.q("#scanMsg").textContent = S.fileMsg = "この写真は読み取れませんでした。別の写真を選んでください。";
      return;
    } finally {
      small.width = small.height = 0;
    }
    stopCamera(S);
    S.fileMsg = "";
    S.q("#scanStage").style.setProperty("--ar", String(photo.width / photo.height));
    showStage(S, "review");
    detect(S, false);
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
    /* 再検出では、手で足した矢と動かした矢を残し、その近くに見つかった矢は重ねない */
    const kept = again ? S.arrows.filter((a) => a.manual) : [];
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
    const out = S.codes.map((c) => CODE_TEXT[c]);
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
        S.touched = true;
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
    S.touched = true;
    rescore(S, a);
  }
  function moveAnchor(S, i, x, y) {
    S.anchors[i] = { imgX: lim(x, -0.5, 1.5), imgY: lim(y, -0.5, 1.5) };
    const cal = calibrate(S, S.anchors);
    if (S.drag) S.drag.bad = !cal;
    S.touched = true;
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
      S.touched = true;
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
