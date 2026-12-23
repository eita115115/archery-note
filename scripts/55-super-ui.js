"use strict";
/* Archery Note v2: 記録画面の計器（ペース・広がりの重ね図・中心からの mm・風・屋外表示）とマッチ練習。
   点数の決め方には触れない。矢の位置と点数は 20-scoring.js の関数を読むだけ。
   この部品が無くても 50/60/70 の画面は動く（呼ぶ側が typeof で確かめる） */
const SuperRangeUI = (() => {
  const analytics = () => (typeof SuperAnalytics !== "undefined" && SuperAnalytics ? SuperAnalytics : null);
  /* 符号つきの数。負号は幅のそろう − を使い、-0 は出さない */
  const signed = (v, dp) => {
    const t = Math.abs(v).toFixed(dp || 0);
    return Number(t) === 0 ? t : (v > 0 ? "+" : "−") + t;
  };
  const f2 = (v) => (Number.isFinite(v) ? +v.toFixed(3) : 0);

  /* ---------- 広がり（50%・90% の楕円） ---------- */
  /* 解析エンジンが無いときも同じ定義（標本共分散の楕円）で出す */
  function spreadModel(arrows, faceD, faceType) {
    const pts = arrows.filter(arrowHasPos).map((a) => ({ x: +a.x, y: +a.y }));
    if (pts.length < 3) return null;
    const A = analytics();
    if (A && A.computeImpactHeatmap) return A.computeImpactHeatmap(pts, faceD, faceType, { gridSize: 3 });
    const st = groupStats(pts), k = pts.length / (pts.length - 1);
    const ax = ellipseOfCov(st.sx ** 2 * k, st.cov * k, st.sy ** 2 * k);
    const el = (z) => ({ cx: st.mx, cy: st.my, rx: ax.major * z, ry: ax.minor * z, angleDeg: ax.angleDeg });
    return { n: pts.length, mean: { x: st.mx, y: st.my }, ellipse50: el(1.17741), ellipse90: el(2.14597) };
  }
  /* 楕円と十字。どの色の帯の上でも見えるよう、明るい線の上に暗い線を重ねる */
  function spreadSvg(model, armCm, offsetY) {
    const oy = offsetY || 0;
    const el = (e, cls) =>
      `<ellipse class="${cls}" cx="${f2(e.cx)}" cy="${f2(-(e.cy + oy))}" rx="${f2(e.rx)}" ry="${f2(e.ry)}" transform="rotate(${f2(-e.angleDeg)} ${f2(e.cx)} ${f2(-(e.cy + oy))})"/>`;
    const x = f2(model.mean.x), y = f2(-(model.mean.y + oy)), r = f2(armCm);
    const cross = `M${f2(x - r)} ${y}H${f2(x + r)}M${x} ${f2(y - r)}V${f2(y + r)}`;
    return `${el(model.ellipse90, "gBack")}${el(model.ellipse50, "gBack")}<path class="gBack" d="${cross}"/>${el(model.ellipse90, "g90")}${el(model.ellipse50, "g50")}<path class="gMean" d="${cross}"/>`;
  }

  /* ---------- 記録中の計器の帯 ---------- */
  const windIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 8h10a3 3 0 1 0-3-3M2 12h17a3 3 0 1 0-3-3M4 16h10a3 3 0 1 1-3 3"/></svg>';
  const WIND_ARROW = { 向かい風: "↓", 追い風: "↑", 左から: "→", 右から: "←", 巻き風: "↻" };
  function windChipText(s) {
    const v = String(s.windSpeed == null ? "" : s.windSpeed).trim();
    if (v && Number(v) === 0) return "無風";
    if (!v) return WIND_ARROW[s.windDir] ? `${WIND_ARROW[s.windDir]}${s.windDir}` : "風を記録";
    return `${WIND_ARROW[s.windDir] || ""}${v} m/s`;
  }
  function mountActive(s) {
    const screen = $("#recScreen");
    if (!screen) return;
    const target = sessionInputMode(s) !== "score";
    const pace = document.createElement("div");
    pace.className = "sxPace";
    pace.id = "sxPace";
    pace.dataset.testid = "super-pace";
    screen.querySelector(".tot").before(pace);
    const strip = document.createElement("div");
    strip.className = "recRail";
    strip.id = "sxStrip";
    strip.dataset.testid = "super-strip";
    strip.innerHTML = `<button type="button" class="sxTool" id="sxWind" data-testid="super-wind" aria-haspopup="dialog">${windIcon}<span></span></button>
      ${target ? `<button type="button" class="sxTool" id="sxGhost" data-testid="super-ghost" aria-label="グルーピングの広がりを的に重ねる" aria-pressed="${db.settings.ghostOverlay === true}">
        <svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="12" rx="10" ry="7" stroke-dasharray="4 2" transform="rotate(-32 12 12)"/><circle cx="12" cy="12" r="2"/></svg>広がり</button>` : ""}
      <button type="button" class="sxTool" id="sxField" data-testid="super-field" aria-label="屋外で見やすい表示" aria-pressed="${db.settings.fieldMode === true}">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4M4 4l3 3m10 10 3 3M4 20l3-3M17 7l3-3"/></svg>屋外</button>
      <button type="button" class="sxTool" id="sxScan" data-testid="super-scan" aria-haspopup="dialog" aria-label="写真から点数を読み取る">
        <svg viewBox="0 0 24 24" stroke-linecap="butt" aria-hidden="true"><path d="M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5"/><circle cx="12" cy="12" r="4.5"/><path d="M12 5.5v4M12 14.5v4M5.5 12h4M14.5 12h4"/></svg><span>写真</span></button>
      <div class="sxHud" id="sxHud" data-testid="super-hud" hidden></div>`;
    $("#recDeskPanel").before(strip);
    if (target) {
      const marks = $("#tgmarks");
      if (marks) {
        // 拡大窓も同じ輪を参照する。過去の矢と広がりは複製しない。
        $("#tgmain > g").id = "recFace";
        const layer = document.createElementNS("http://www.w3.org/2000/svg", "g");
        layer.setAttribute("class", "superGhostLayer");
        layer.setAttribute("id", "sxGhostLayer");
        layer.setAttribute("pointer-events", "none");
        marks.before(layer);
      }
      $("#sxGhost").onclick = () => {
        const on = db.settings.ghostOverlay !== true;
        db.settings.ghostOverlay = on;
        $("#sxGhost").setAttribute("aria-pressed", String(on));
        nativePulse("light");
        /* 設定は全体の保存で残す（saveActiveFast が書くのは記録中の矢だけ） */
        scheduleSave("ghost-overlay");
        drawGhost(s);
        if (on && !spreadModel(sessionArrows(s), s.faceD, s.faceType)) toast("位置のある矢が 3射になると、広がりが出ます");
      };
    }
    $("#sxField").onclick = () => {
      const on = db.settings.fieldMode !== true;
      db.settings.fieldMode = on;
      applyFieldMode();
      $("#sxField").setAttribute("aria-pressed", String(on));
      nativePulse("light");
      scheduleSave("field-mode");
    };
    $("#sxWind").onclick = () => openWindSheet(s);
    $("#sxScan").onclick = (event) => openScan(s, event.currentTarget);
  }
  /* 起動時に通信が途切れた場合だけ、足りないファイルを取り直す。
     待ち画面を閉じてすぐ開き直しても、同じ const を二度宣言しない。 */
  const scanLoads = new Map();
  function loadScanScript(name) {
    if (scanLoads.has(name)) return scanLoads.get(name);
    const script = document.createElement("script");
    const pending = new Promise((resolve, reject) => {
      script.onload = resolve;
      script.onerror = reject;
      script.src = `scripts/${name}.js?v=${APP_VER}&retry=${Date.now()}`;
      document.head.appendChild(script);
    }).finally(() => {
      script.remove();
      scanLoads.delete(name);
    });
    scanLoads.set(name, pending);
    return pending;
  }
  function openScan(s, button) {
    if (document.querySelector(".scanSheet, .scanStart")) return;
    const hasUI = () => typeof TargetScanUI !== "undefined" && typeof TargetScanUI.open === "function";
    const hasCore = () => typeof TargetScan !== "undefined" && typeof TargetScan.analyzeImage === "function";
    if (hasUI() && hasCore()) {
      TargetScanUI.open();
      return;
    }
    const ovl = document.createElement("div");
    ovl.className = "ovl";
    ovl.innerHTML = `<div class="sheet confirmSheet scanStart">
      <h3>写真から点数を読み取る</h3>
      <p class="confirmMsg" role="status"></p>
      <div class="btnRow">
        <button type="button" class="btn ghost" id="scanBack">記録に戻る</button>
        <button type="button" class="btn" id="scanRetry">もう一度試す</button>
      </div>
    </div>`;
    const status = ovl.querySelector('[role="status"]'), retry = ovl.querySelector("#scanRetry");
    const prepare = async () => {
      retry.disabled = true;
      status.textContent = "写真の読み取りを準備しています。";
      try {
        await Promise.all([
          hasUI() || loadScanScript("58-target-scan-ui"),
          hasCore() || loadScanScript("43-target-scan-core"),
        ]);
      } catch (_) { /* 取得できなかったファイルだけ、次のタップで再試行する */ }
      if (!ovl.isConnected) return;
      if (!button.isConnected || db.active !== s) {
        closeModal(ovl);
        return;
      }
      if (!hasUI() || !hasCore()) {
        status.textContent = "写真の読み取りを準備できませんでした。記録はそのままです。通信を確かめて、もう一度試してください。";
        retry.disabled = false;
        return;
      }
      closeModal(ovl);
      TargetScanUI.open();
    };
    ovl.querySelector("#scanBack").onclick = () => closeModal(ovl);
    retry.onclick = prepare;
    openModal(ovl, { escapeTarget: "#scanBack" });
    prepare();
  }
  function drawGhost(s) {
    const layer = $("#sxGhostLayer");
    if (!layer) return;
    const m = db.settings.ghostOverlay === true ? spreadModel(sessionArrows(s), s.faceD, s.faceType) : null;
    const arm = ringW(s.faceD, s.faceType) * 0.7;
    layer.innerHTML = !m ? "" : s.faceType === "triple" ? SPOT_Y.map((y) => spreadSvg(m, arm, y)).join("") : spreadSvg(m, arm, 0);
  }
  /* いまの平均のまま続けたときの合計。規定の射数が無い自由練習は、72射（インドアの的は 60射）で換算する */
  function paceModel(s, st) {
    const arrows = sessionArrows(s), n = arrows.length;
    const top = perfectScoreValue(s);
    const quota = st.plan.quota || (s.faceType === "triple" || isIndoorShortFace(s) ? 60 : 72);
    return { n, quota, free: !st.plan.quota, max: quota * top, avg: n ? sumScores(arrows) / n : null, value: n ? Math.round((sumScores(arrows) / n) * quota) : null };
  }
  function refreshActive(s, st) {
    const pace = $("#sxPace");
    if (!pace) return;
    const p = paceModel(s, st);
    pace.innerHTML = `<span class="k">${p.free ? `${p.quota}射なら` : "ペース"}</span><span class="v"><b>${p.value == null ? "—" : p.value}</b><small> / ${p.max}</small></span>`;
    pace.title = p.avg == null ? "" : `平均 ${p.avg.toFixed(2)}点`;
    const wind = $("#sxWind");
    const label = windChipText(s);
    wind.querySelector("span").textContent = label;
    wind.setAttribute("aria-label", label === "風を記録" ? "風を記録する" : `風 ${label} を直す`);
    renderTelemetry(s, p);
    drawGhost(s);
    aimEnd();
  }
  /* 指の移動中は座標だけを更新し、全射の集計は記録が変わったときに行う。 */
  function renderTelemetry(s, p) {
    const panel = $("#recDeskPanel");
    if (!window.matchMedia("(min-width: 900px)").matches) {
      if (panel.firstChild) panel.replaceChildren();
      return;
    }
    const placed = sessionArrows(s).filter(arrowHasPos);
    const stats = placed.length ? groupStats(placed) : null;
    const end = s.ends[s.ends.length - 1], prev = s.ends[s.ends.length - 2];
    const delta = end && prev && end.length === prev.length ? signed(sumScores(end) - sumScores(prev)) : "";
    const last = end ? `${sumScores(end)}点${delta ? `（前のエンド比 ${delta}）` : ""}` : "確定前";
    panel.innerHTML = `<div><span>${sessionInputMode(s) === "score" ? "1射平均" : `矢の中心・${placed.length}射`}</span>
      <b>${sessionInputMode(s) === "score" ? (p.avg == null ? "—" : `${p.avg.toFixed(2)}点`) : stats ? anOffsetDirText(stats.mx, stats.my) : "位置の記録なし"}</b></div>
      <div><span>${end ? `第${s.ends.length}エンド` : "前のエンド"}</span><b>${last}</b></div>
      <div><span>記録した風</span><b>${s.windDir || String(s.windSpeed ?? "").trim() ? esc(windChipText(s)) : "未記録"}</b></div>
      <div class="deskAim" id="deskAim"></div>`;
  }
  function deskAim(s, point, label) {
    const box = $("#deskAim");
    if (!box) return;
    const coords = arrowHasPos(point);
    const cut = coords && isLineCutting(point.x, point.y, s.faceD, s.faceType, activeArrowR(s));
    let detail = "";
    if (coords && $("#recFace") && (ui.selArrow >= 0 || $("#sxHud").classList.contains("is-live"))) {
      const r = activeArrowR(s);
      const half = Math.max(1.5, r * 6);
      const y = point.y + (s.faceType === "triple" ? SPOT_Y[point.spot || 0] : 0);
      detail = `<svg class="deskMagnifier" aria-hidden="true" viewBox="${point.x - half} ${-y - half} ${half * 2} ${half * 2}">
        <use href="#recFace"/>${markCircle({ x: point.x, y }, s.faceD, "#15191C", "", "", r)}</svg>`;
    }
    box.innerHTML = `${detail}<span>${label}</span><b>${coords ? `X ${signed(point.x * 10)} · Y ${signed(point.y * 10)} mm · ${cut ? "線かみ" : "線なし"}`
      : point ? `${esc(scoreLabel(point))}・位置なし` : "入力待ち"}</b>`;
  }
  /* 矢の中心の位置。gx, gy は的全体の座標（cm）。三つ目的は近いスポットの中心から測る */
  function hudHtml(s, gx, gy) {
    const r = activeArrowR(s);
    const hit = hitFromGlobal(gx, gy, s.faceD, s.faceType, r);
    const cut = isLineCuttingFromGlobal(gx, gy, s.faceD, s.faceType, r);
    return `<span class="d"><span class="k">中心距離</span><b>${Math.round(Math.hypot(hit.x, hit.y) * 10)}</b><small>mm</small></span>
      <span class="xy"><span>X ${signed(hit.x * 10)}</span><span>Y ${signed(hit.y * 10)}</span></span>
      <span class="cut${cut ? " on" : ""}">${cut ? "線かみ" : "線なし"}</span>`;
  }
  function aim(s, p, opts) {
    const hud = $("#sxHud");
    if (!hud) return;
    if (opts && opts.out) { aimEnd(); return; }
    hud.classList.add("is-live");
    if ($("#deskAim")) deskAim(s, hitFromGlobal(+p.x.toFixed(2), +p.y.toFixed(2), s.faceD, s.faceType, activeArrowR(s)), "入力中");
    hud.innerHTML = hudHtml(s, +p.x.toFixed(2), +p.y.toFixed(2));
    hud.hidden = false;
  }
  /* 指を離したあと。矢を選んでいるあいだは、その矢の位置を出したままにする */
  function aimEnd() {
    const hud = $("#sxHud"), s = db.active;
    if (!hud || !s) return;
    const arr = activeEditArr(s);
    const a = ui.selArrow >= 0 ? arr[ui.selArrow] : null;
    const last = arr.length ? arr : s.ends[s.ends.length - 1] || [];
    hud.classList.remove("is-live");
    deskAim(s, a || last[last.length - 1], a ? `${ui.selArrow + 1}射目を修正中` : "直近の矢");
    hud.hidden = !arrowHasPos(a);
    if (!hud.hidden) hud.innerHTML = hudHtml(s, +a.x, +(+a.y + (s.faceType === "triple" ? SPOT_Y[a.spot || 0] : 0)).toFixed(2));
  }
  function openWindSheet(s) {
    const q = db.settings.quickWind;
    const has = s.windDir || String(s.windSpeed ?? "").trim();
    /* dir: "" = 無風、null = 風速だけ記録されていて風向は未選択。speed: null = 風速が未記録。触っていない欄は元のまま残す */
    const v0 = parseFloat(s.windSpeed);
    let dir = has ? s.windDir || (v0 > 0 ? null : "") : (q && WIND_ARROW[q.dir] && q.dir) || "";
    let speed = has ? (Number.isFinite(v0) ? v0 : null) : q && Number.isFinite(+q.speed) ? +q.speed : 2;
    let moved = !has;
    const ovl = document.createElement("div");
    ovl.className = "ovl";
    ovl.innerHTML = `<div class="sheet" data-testid="super-wind-sheet"><h3>いまの風</h3>
      <div class="sxWindDirs" role="group" aria-label="風向">${["", ...Object.keys(WIND_ARROW)]
        .map((d) => `<button type="button" class="quickChip" data-dir="${d}" aria-pressed="${d === dir}">${d ? `<i aria-hidden="true">${WIND_ARROW[d]}</i>${d}` : "無風"}</button>`)
        .join("")}</div>
      <label class="sxRange"><span>風速</span><b id="sxWindV"></b><input type="range" id="sxWindR" min="0" max="8" step="0.5" value="${speed == null ? 2 : speed}" data-testid="super-wind-speed"></label>
      <p class="basis">この練習の風として残ります。途中で変わったら、もう一度押して直せます。</p>
      <div class="btnRow"><button type="button" class="btn ghost" id="sxWindNo">やめる</button><button type="button" class="btn" id="sxWindOk" data-testid="super-wind-save">記録する</button></div></div>`;
    openModal(ovl, { escapeTarget: "#sxWindNo" });
    const range = ovl.querySelector("#sxWindR"), out = ovl.querySelector("#sxWindV");
    const paint = () => {
      range.disabled = dir === "";
      out.textContent = dir === "" ? "0 m/s" : speed == null ? "未記録" : `${speed.toFixed(1)} m/s`;
      ovl.querySelectorAll("[data-dir]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.dir === dir)));
    };
    range.oninput = () => { speed = +range.value; moved = true; paint(); };
    ovl.querySelectorAll("[data-dir]").forEach((b) => (b.onclick = () => { if (dir === "" && !speed && b.dataset.dir) { speed = 2; range.value = "2"; moved = true; } dir = b.dataset.dir; paint(); }));
    ovl.querySelector("#sxWindNo").onclick = () => closeModal(ovl);
    ovl.querySelector("#sxWindOk").onclick = () => {
      /* シートを開いているあいだに別の画面の保存を読み込むと、記録の実体が入れ替わる。いまの記録に書く */
      const cur = db.active;
      if (!cur || cur.id !== s.id) { closeModal(ovl); toast("記録が切り替わったので、風は残していません"); return; }
      cur.windDir = dir || "";
      if (dir === "") cur.windSpeed = "0";
      else if (moved) cur.windSpeed = String(speed);
      if (dir != null) db.settings.quickWind = { dir, speed: dir ? speed || 0 : 0, ts: Date.now() };
      save("quick-wind");
      closeModal(ovl);
      nativePulse("light");
      if (typeof window.refreshActive === "function") window.refreshActive();
    };
    paint();
  }

  /* ---------- ノートと弓具の小さな部品 ---------- */
  /* 点数の内訳の輪。的の色の割合だけを表す（飾りではなく、金の多さがひと目で分かる） */
  function scoreRingHtml(s) {
    const all = sessionArrows(s);
    if (!all.length) return "";
    const zones = ["zg", "zr", "zb", "zk", "zw", "zm"], R = 11, C = 2 * Math.PI * R;
    let at = 0;
    const arcs = zones.map((z) => {
      const len = (all.filter((a) => scoreZoneClass(a, s.faceType) === z).length / all.length) * C;
      const g = len ? `<circle class="${z}" cx="15" cy="15" r="${R}" stroke-dasharray="${f2(len)} ${f2(C - len)}" stroke-dashoffset="${f2(-at)}"/>` : "";
      at += len;
      return g;
    }).join("");
    return `<svg class="scoreRing" viewBox="0 0 30 30" width="30" height="30" aria-hidden="true"><circle class="bed" cx="15" cy="15" r="${R}"/>${arcs}</svg>`;
  }
  function gearPlateHtml(s) {
    const marks = (db.sightMarks || []).filter((m) => m && m.setupId === s.id && sightMarkHasDist(m));
    const dists = new Set(marks.map((m) => String(m.dist))).size;
    const last = marks.map((m) => m.date || "").sort().pop();
    const dia = arrowRadiusFromDiaMm(s.arrowDia) * 20;
    const cell = (k, v, unit, d) => `<div><span class="k">${k}</span><b>${v}${unit ? `<small>${unit}</small>` : ""}</b><span class="d">${d}</span></div>`;
    /* 数だけの入力には単位を添える。「38lbs」のような自由な書き方は、そのまま出す */
    const val = (k, unit) => {
      const raw = String(s[k] == null ? "" : s[k]).trim();
      return raw ? [esc(raw), /^\d+(\.\d+)?$/.test(raw) ? unit : ""] : ["—", ""];
    };
    return `<div class="gearPlate" data-testid="gear-plate">
      ${cell("矢の外径", +dia.toFixed(2), "mm", String(s.arrowDia || "").trim() ? "線の判定" : "標準の値")}
      ${cell("引き重量", ...val("poundage", "ポンド"), "実測")}
      ${cell("スパイン", ...val("shaftSpine", "番"), "矢の硬さ")}
      ${cell("サイト", dists || "—", dists ? "距離" : "", last ? `${esc(fmtMD(last))} 記録` : "記録なし")}
    </div>`;
  }

  /* 対戦中の控えはこのタブだけ。ノートへ保存、または消すときに外す。 */
  const matchKey = "archeryNote.match.v1";
  let live = null, blockingUpdate = false, storageWarned = false;
  function syncMatch() {
    const pending = !!live && !live.savedId;
    if (pending !== blockingUpdate) {
      blockingUpdate = pending;
      if (pending) beginActiveWorkflow();
      else endActiveWorkflow();
    }
    try {
      if (pending) sessionStorage.setItem(matchKey, JSON.stringify(live));
      else sessionStorage.removeItem(matchKey);
    } catch (_) {
      if (!storageWarned) toast("対戦の控えを更新できません。読み込み直す前に結果を残してください");
      storageWarned = true;
    }
  }
  function restoreMatch() {
    if (!matchApi()) return;
    try {
      const saved = JSON.parse(sessionStorage.getItem(matchKey));
      if (!saved || saved.savedId) return;
      const st = saved.state;
      const arrow = (a) => a && Number.isInteger(a.s) && a.s >= 0 && a.s <= 10;
      const group = (g) => Array.isArray(g) && g.length <= 3 && g.every(arrow);
      if (!st || !Object.prototype.hasOwnProperty.call(FORMATS, st.format) || st.arrowsPerEnd !== 3 ||
          !["playing", "shootoff", "finished"].includes(st.status) ||
          !Number.isFinite(saved.face.faceD) || saved.face.faceD <= 0 || !Number.isFinite(saved.arrowR) ||
          !group(saved.cur) || (saved.shot && !arrow(saved.shot)) || !st.ghostEnds.every(group) ||
          !st.sets.every((x) => group(x.userArrows) && group(x.opponentArrows)) ||
          !st.shootoffs.every((x) => arrow(x.userArrow) && arrow(x.opponentArrow))) return;
      // 合計やセット点は控えの値を表示せず、確定した射から同じ手順で再計算する。
      const api = matchApi();
      let state = api.createMatch({ format: st.format, arrowsPerEnd: 3, opponentMode: st.opponentMode,
        targetAvg: st.targetAvg, ghostSession: { ends: st.ghostEnds } });
      for (const set of st.sets) state = api.scoreSet(state, set.userArrows, set.opponentArrows);
      for (const shot of st.shootoffs) state = api.resolveShootoff(state, shot.userArrow, shot.opponentArrow);
      if (state.status !== st.status) return;
      live = { ...saved, state };
      syncMatch();
    } catch (_) { /* 壊れた控えやタブ内保存が使えない場合も、通常の記録は開ける。 */ }
  }
  const FORMATS = { recurve_set: "リカーブ（セット）", compound_15: "コンパウンド（15射）" };
  const matchApi = () => { const A = analytics(); return A && A.match ? A.match : null; };
  const ghostList = () => sessionsByDateDesc().filter((s) => !isFieldFace(s.faceType) && sessionArrows(s).length >= 3).slice(0, 40);
  const arrowText = (a) => (a ? scoreLabel(a) : "");
  function cellsHtml(arrows, n) {
    return Array.from({ length: n }, (_, i) => {
      const a = arrows[i];
      return `<span class="mCell ${a ? scoreZoneClass(a, "single") : "is-empty"}">${esc(arrowText(a))}</span>`;
    }).join("");
  }
  function mountHome(m, sess) {
    const launch = m.querySelector(".homeLaunch");
    if (!launch) return;
    const resume = live && !live.savedId;
    if (resume) {
      const label = live.state.status === "finished" ? "対戦の結果を見る" : "対戦を再開する";
      launch.insertAdjacentHTML("afterbegin", `<button type="button" class="homeResume" id="matchResume" data-testid="match-resume">
        <span>${label}<small>${esc(live.oppName)} と対戦</small></span><b>${scoreText(live.state)}</b>${icon("chevron")}</button>`);
      $("#matchResume").onclick = openMatchEntry;
    }
    launch.querySelector(".homeHero").insertAdjacentHTML("afterend", `<div class="homeActions" role="group" aria-label="今日の練習" data-testid="match-card">
      <button type="button" id="matchOpen" data-testid="match-open"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 21 20 4m-6 0h6v6M4 4l6 6m4 4 7 7M4 10V4h6"/></svg>対戦する</button>
      <button type="button" id="homeForm" data-testid="home-form">${icon("camera")}射型を撮る</button>
      <button type="button" id="homeWind" data-testid="home-wind">${windIcon}風を試す</button></div>`);
    $("#matchOpen").onclick = openMatchEntry;
    $("#homeForm").onclick = openFormEntry;
    $("#homeWind").onclick = () => {
      if (typeof SuperAnalysisUI !== "undefined" && SuperAnalysisUI.openWindLab) {
        const c = sess || startConditionFrom(null);
        SuperAnalysisUI.openWindLab({ sess, setupId: c.setupId, dist: c.dist, faceD: c.faceD, faceType: c.faceType });
      } else showAnalysisTab("impact");
    };
  }
  function openMatchEntry() {
    if (!matchApi()) { toast("対戦を読み込めませんでした"); return; }
    if (live) openMatch();
    else openMatchSetup();
  }
  function openFormEntry() {
    showAnalysisTab("form");
    window.scrollTo(0, 0);
  }
  function scoreText(st) {
    return st.format === "compound_15" ? `${st.userTotal} - ${st.opponentTotal}` : `${st.userPoints} - ${st.opponentPoints}`;
  }
  function openMatchSetup() {
    const list = ghostList();
    const last = list[0];
    const c = { format: "recurve_set", mode: list.length ? "ghost" : "target", ghostId: last ? last.id : "", avg: 9 };
    if (last) c.avg = clamp(Math.round((sumScores(sessionArrows(last)) / sessionArrows(last).length) * 10) / 10, 5, 10);
    const ovl = document.createElement("div");
    ovl.className = "ovl";
    ovl.innerHTML = `<div class="sheet matchSetup" data-testid="match-setup"><h3>マッチ戦</h3>
      <div class="seg" role="group" aria-label="形式" data-k="format">${Object.entries(FORMATS).map(([k, l]) => `<button type="button" data-val="${k}">${l}</button>`).join("")}</div>
      <p class="basis" id="msRule"></p>
      <div class="seg" role="group" aria-label="相手" data-k="mode"><button type="button" data-val="ghost"${list.length ? "" : " disabled"}>過去の自分</button><button type="button" data-val="target">目標の平均</button></div>
      <div id="msGhost"><label class="f" for="msSess">相手にする練習</label><select class="inp" id="msSess" data-testid="match-ghost">${anSessOptionsHtml(list, c.ghostId)}</select>
        <p class="basis">その日に打った順の点数が、相手の矢になります。射数が足りないときは、はじめのエンドから繰り返します。</p></div>
      <div id="msTarget"><label class="sxRange"><span>1射の平均</span><b id="msAvgV"></b><input type="range" id="msAvg" min="5" max="10" step="0.1" value="${c.avg}" data-testid="match-avg"></label></div>
      <div class="btnRow"><button type="button" class="btn ghost" id="msNo">やめる</button><button type="button" class="btn pri" id="msGo" data-testid="match-start">対戦を始める</button></div></div>`;
    openModal(ovl, { escapeTarget: "#msNo" });
    const paint = () => {
      ovl.querySelectorAll("[data-k] button").forEach((b) => b.setAttribute("aria-pressed", String(c[b.parentElement.dataset.k] === b.dataset.val)));
      ovl.querySelector("#msRule").textContent = c.format === "recurve_set"
        ? "3射ずつ打ち、合計の高いほうが 2点、同じなら 1点ずつ。先に 6点で勝ち、5対5 なら 1射で決めます。"
        : "3射を 5エンド、15射の合計で決めます。同点なら 1射で決めます。";
      ovl.querySelector("#msGhost").hidden = c.mode !== "ghost";
      ovl.querySelector("#msTarget").hidden = c.mode !== "target";
      ovl.querySelector("#msAvgV").textContent = c.avg.toFixed(1);
    };
    ovl.querySelectorAll("[data-k] button").forEach((b) => (b.onclick = () => { c[b.parentElement.dataset.k] = b.dataset.val; paint(); }));
    ovl.querySelector("#msSess").onchange = (e) => (c.ghostId = e.target.value);
    ovl.querySelector("#msAvg").oninput = (e) => { c.avg = +e.target.value; paint(); };
    ovl.querySelector("#msNo").onclick = () => closeModal(ovl);
    ovl.querySelector("#msGo").onclick = () => {
      const ghost = c.mode === "ghost" ? list.find((s) => s.id === c.ghostId) || null : null;
      const ref = ghost || last || null;
      /* 相手と同じ的で比べる。相手がいないときは、形式の標準の的 */
      const face = ghost ? { faceD: +ghost.faceD || 122, dist: ghost.dist } : c.format === "compound_15" ? { faceD: 80, dist: 50 } : { faceD: 122, dist: 70 };
      const setup = ref && db.setups.find((x) => x.id === ref.setupId);
      live = {
        state: matchApi().createMatch({ format: c.format, arrowsPerEnd: 3, targetPoints: 6, opponentMode: c.mode, ghostSession: ghost, targetAvg: c.avg }),
        cur: [], shot: null, face, setupId: setup ? setup.id : null, arrowR: sessionArrowR(null, setup),
        oppName: ghost ? `${anDateLabel(ghost.date)} の自分` : `平均 ${c.avg.toFixed(1)}`, savedId: null,
      };
      closeModal(ovl);
      nativePulse("success");
      openMatch();
    };
    paint();
  }
  /* 1射で決めるときの相手の矢。過去の練習なら、まだ使っていない位置のある矢を順に使う。
     目標の平均なら、その点の帯のまん中に当たったことにする */
  function shootoffOpponent() {
    const st = live.state, i = st.arrowCount + st.shootoffs.length;
    const flat = st.opponentMode === "ghost" ? st.ghostEnds.flat() : [];
    if (flat.length) {
      const placed = flat.filter(arrowHasPos), pool = placed.length ? placed : flat;
      return pool[i % pool.length];
    }
    const s = clamp(Math.round(st.targetAvg), 1, 10);
    return { s, X: false, x: (10.5 - s) * ringW(live.face.faceD, "single"), y: 0 };
  }
  function openMatch() {
    const ovl = document.createElement("div");
    ovl.className = "ovl resultOvl";
    ovl.innerHTML = `<div class="sheet resultScreen matchScreen" data-testid="match-screen"></div>`;
    const root = ovl.firstElementChild;
    const close = () => { closeModal(ovl); if (view === "record" && !document.documentElement.classList.contains("recording")) render(); };
    ovl.setAttribute("aria-label", "マッチ戦");
    /* 描き直すとボタンごと入れ替わるので、次に使う部品へフォーカスを戻す（キーボードと読み上げのため） */
    const paint = () => {
      syncMatch();
      const had = root.contains(document.activeElement);
      const sets = root.querySelector(".mSets");
      const scroll = sets && sets.scrollTop;
      root.innerHTML = matchHtml();
      if (scroll) root.querySelector(".mSets").scrollTop = scroll;
      bind();
      if (!had) return;
      const next = root.querySelector(live.shot ? "#mSoEnd" : "[data-key]:not(:disabled), #mEnd:not(:disabled), #mTarget, #mSave, #mAgain");
      if (next) next.focus({ preventScroll: true });
    };
    const drop = async () => {
      if (live.state.arrowCount + live.cur.length && !live.savedId && !(await appConfirm("この対戦をやめて消しますか？練習には残りません。", { danger: true, okLabel: "やめて消す", cancelLabel: "続ける" }))) return;
      live = null;
      syncMatch();
      close();
    };
    const bind = () => {
      const on = (id, fn) => { const b = root.querySelector(id); if (b) b.onclick = fn; };
      on("#mBack", () => { if (live.savedId) live = null; close(); });
      on("#mDrop", drop);
      root.querySelectorAll("[data-key]").forEach((b) => (b.onclick = () => {
        if (live.cur.length >= live.state.arrowsPerEnd) return;
        const d = scoreKeyDefs("single").find((k) => k.id === b.dataset.key);
        live.cur.push({ s: d.s, X: d.X, src: "key" });
        nativePulse("light");
        paint();
        const again = root.querySelector(live.cur.length < 3 ? `[data-key="${b.dataset.key}"]` : "#mEnd");
        if (again) again.focus({ preventScroll: true });
      }));
      on("#mUndo", () => { live.cur.pop(); paint(); });
      on("#mEnd", () => {
        if (live.cur.length < live.state.arrowsPerEnd) return;
        live.state = matchApi().scoreSet(live.state, live.cur);
        live.cur = [];
        nativePulse("success");
        paint();
        root.scrollTop = root.querySelector(".mSets").scrollTop = 0;
      });
      on("#mAgain", async () => {
        if (!live.savedId && !(await appConfirm("この結果を残さずに、次の対戦を始めますか？今の結果は消えます。",
          { danger: true, okLabel: "残さずに進む", cancelLabel: "結果に戻る" }))) return;
        live = null;
        syncMatch();
        close();
        openMatchSetup();
      });
      on("#mSave", () => { saveMatch(); paint(); });
      bindShootoff(root, paint);
    };
    openModal(ovl, { escapeTarget: "#mBack", swipe: false });
    paint();
  }
  function setRowHtml(set, i, compound) {
    return `<div class="mSet"><span class="no">${i + 1}</span><span class="mArr">${cellsHtml(set.userArrows, set.userArrows.length)}</span><b class="${set.userScore > set.opponentScore ? "win" : ""}">${set.userScore}</b>
      <span class="pt">${compound ? signed(set.userScore - set.opponentScore) : `${set.userPoints}-${set.opponentPoints}`}</span>
      <b class="${set.opponentScore > set.userScore ? "win" : ""}">${set.opponentScore}</b><span class="mArr opp">${cellsHtml(set.opponentArrows, set.opponentArrows.length)}</span></div>`;
  }
  function matchHtml() {
    const st = live.state, compound = st.format === "compound_15", done = st.status === "finished";
    const a = compound ? st.userTotal : st.userPoints, b = compound ? st.opponentTotal : st.opponentPoints;
    const n = st.sets.length + 1;
    const status = done ? (st.winner === "user" ? "あなたの勝ち" : "相手の勝ち")
      : st.status === "shootoff" ? "同点・1射で決める"
      : compound ? `第${n}エンド / 5` : `第${n}セット・先に 6点`;
    const full = live.cur.length >= st.arrowsPerEnd;
    const keys = scoreKeyDefs("single").map((k) => `<button type="button" class="key ${scoreZoneClass(k, "single")}${k.id === "M" ? " is-miss" : ""}" data-key="${k.id}" aria-label="${k.name}"${full ? " disabled" : ""}>${k.label}</button>`).join("");
    const curTotal = sumScores(live.cur);
    const play = `<div class="mPlay"><div class="mNow"><span>今回</span><div class="mArr big" data-testid="match-current">${cellsHtml(live.cur, st.arrowsPerEnd)}</div><b class="mNowSum">${live.cur.length ? curTotal : "—"}</b></div>
      <div class="keys mKeys" role="group" aria-label="得点キー">${keys}</div>
      <div class="dockRow t2"><button type="button" class="btn ghost" id="mUndo"${live.cur.length ? "" : " disabled"}>取消</button><button type="button" class="btn" id="mEnd" data-testid="match-end"${full ? "" : " disabled"}>${full ? "確定して相手の矢を見る" : `あと${st.arrowsPerEnd - live.cur.length}射`}</button></div></div>`;
    const finish = `<div class="mFinish">${live.savedId ? `<p class="fact" role="status">点数だけの練習として、ノートに残しました。</p>` : `<button type="button" class="btn pri" id="mSave" data-testid="match-save">練習としてノートに残す</button>`}
      <button type="button" class="btn sec" id="mAgain">もう一度対戦する</button>${live.savedId ? "" : `<button type="button" class="btn ghost" id="mDrop">残さずに閉じる</button>`}</div>`;
    return `<div class="subTop"><button type="button" class="backBtn" id="mBack">${REC_CHEVRON}記録</button>${done ? "" : `<button type="button" class="txtBtn" id="mDrop">対戦をやめる</button>`}</div>
      <div class="mWrap${!done && st.status === "playing" ? " is-playing" : ""}">
      <header class="mBoard" data-testid="match-board" data-status="${st.status}"><h3>${status} · ${compound ? "合計点" : "セット点"}</h3>
        <div class="mScore${a === b ? " is-tied" : ""}" aria-live="polite" aria-label="あなた ${a}、相手 ${b}"><b class="${a > b ? "lead" : ""}">${a}</b><i>-</i><b class="${b > a ? "lead" : ""}">${b}</b></div>
        <div class="mNames"><span>あなた</span><span>${esc(live.oppName)}</span></div></header>
      ${done ? finish : st.status === "shootoff" ? shootoffHtml() : ""}
      <section class="mSets" data-testid="match-sets"><div class="mSetsH"><span>あなた</span><span>${compound ? "差" : "セット点"}</span><span>相手</span></div>
        ${st.shootoffs.slice().reverse().map((x) => `<div class="mSet so"><span class="no">1射</span><span class="mArr">${cellsHtml([x.userArrow], 1)}</span><b>${soDist(x.userArrow)}</b><span class="pt">${x.winner ? "" : "同じ"}</span><b>${soDist(x.opponentArrow)}</b><span class="mArr opp">${cellsHtml([x.opponentArrow], 1)}</span></div>`).join("")}
        ${st.sets.length ? st.sets.map((x, i) => setRowHtml(x, i, compound)).reverse().join("") : `<p class="basis">3射を入れて確定すると、相手の矢と並びます。</p>`}
      </section>
      ${st.status === "playing" ? play : ""}</div>`;
  }
  const soDist = (a) => (arrowHasPos(a) ? `${Math.round(Math.hypot(a.x, a.y) * 10)}mm` : "—");
  function shootoffHtml() {
    const a = live.shot;
    return `<div class="mShoot"><p class="fact">当たった所を的に入れてください。点の高いほう、同じ点なら中心に近いほうが勝ちです。</p>
      <div class="mTarget" id="mTarget" role="group" tabindex="0" aria-label="的。矢印キーでも動かせます" data-testid="match-shootoff">${targetMarkup(live.face.faceD, "so", "single")}</div>
      <div class="mShotInfo" aria-live="polite">${a ? `<b>${esc(scoreLabel(a))}</b><span>中心から ${soDist(a)}</span>` : `<span>まだ入っていません</span>`}</div>
      <div class="dockRow t2"><button type="button" class="btn ghost" id="mSoMiss">M<small>的の外</small></button><button type="button" class="btn" id="mSoEnd" data-testid="match-shootoff-end"${a ? "" : " disabled"}>この1射で決める</button></div></div>`;
  }
  function bindShootoff(root, paint) {
    const box = root.querySelector("#mTarget");
    if (!box) return;
    const svg = box.querySelector("svg"), { faceD } = live.face;
    if (live.shot && arrowHasPos(live.shot)) box.querySelector("#somarks").innerHTML = markCircle(live.shot, faceD, "#111", "", "", live.arrowR);
    const place = (x, y) => {
      const lim = (faceD / 2) * 1.18;
      const hit = hitFromGlobal(+clamp(x, -lim, lim).toFixed(2), +clamp(y, -lim, lim).toFixed(2), faceD, "single", live.arrowR);
      live.shot = { s: hit.s, X: hit.X, x: hit.x, y: hit.y };
      nativePulse("light");
      paint();
      root.querySelector("#mTarget").focus({ preventScroll: true });
    };
    svg.addEventListener("click", (e) => {
      const m = svg.getScreenCTM();
      if (!m) return;
      const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
      place(p.x, -p.y);
    });
    box.onkeydown = (e) => {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
      if (!d) return;
      e.preventDefault();
      const a = live.shot && arrowHasPos(live.shot) ? live.shot : { x: 0, y: 0 };
      place(a.x + d[0] * 0.5, a.y + d[1] * 0.5);
    };
    root.querySelector("#mSoMiss").onclick = () => { live.shot = { s: 0, X: false }; paint(); };
    root.querySelector("#mSoEnd").onclick = () => {
      if (!live.shot) return;
      live.state = matchApi().resolveShootoff(live.state, live.shot, shootoffOpponent());
      live.shot = null;
      nativePulse("success");
      paint();
      root.scrollTop = 0;
    };
  }
  function saveMatch() {
    if (!live || live.savedId) return;
    const st = live.state, id = uid();
    db.sessions.push({
      id, date: today(), setupId: live.setupId, dist: live.face.dist, faceD: live.face.faceD, faceType: "single", perEnd: 3,
      arrowR: +live.arrowR.toFixed(4), sightV: "", sightH: "", wx: "", windDir: "", windSpeed: "", round: "free", purpose: "practice", inputMode: "score",
      note: `マッチ戦 ${scoreText(st)} ${st.winner === "user" ? "勝ち" : "負け"}（相手: ${live.oppName}${st.shootoffs.length ? "、同点のあと 1射で決着" : ""}）`,
      ends: st.sets.map((x) => x.userArrows.map((a) => ({ s: a.s, X: a.X, src: "key" }))),
    });
    /* 書き込めなかったときは残したことにしない。ボタンを残し、空きを作ってからやり直せる */
    if (save("match-save") === false) {
      db.sessions = db.sessions.filter((s) => s.id !== id);
      return;
    }
    live.savedId = id;
    nativePulse("success");
  }

  return Object.freeze({ mountHome, mountActive, refreshActive, aim, aimEnd, scoreRingHtml, gearPlateHtml, openMatchSetup, openMatchEntry, openFormEntry, restoreMatch, spreadModel, spreadSvg, signed });
})();
