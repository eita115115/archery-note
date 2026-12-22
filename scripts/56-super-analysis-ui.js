"use strict";
/* Archery Note v2: 分析の追加の図（的の表示の切り替え・終盤の点・風の羅針盤・距離とサイト）。
   計算は SuperAnalytics（45-super-analytics.js）が行い、ここは図と操作だけを受け持つ。
   解析エンジンが無いときは何も足さず、これまでの分析の画面のままにする */
const SuperAnalysisUI = (() => {
  const engine = () => (typeof SuperAnalytics !== "undefined" && SuperAnalytics ? SuperAnalytics : null);
  const kit = () => (typeof SuperRangeUI !== "undefined" ? SuperRangeUI : null);
  const f1 = (v) => (Number.isFinite(v) ? +v.toFixed(2) : 0);
  /* 選んだ表示・風・距離は、使っているあいだだけ覚える */
  const mem = { plate: "plot", hour: null, speed: null, windFor: "", dist: null, distFor: "" };
  /* 図の幅は置き場所の実寸に合わせ（文字が縮まない）、画面の幅が変わったら描き直す */
  let repaint = [];
  window.addEventListener("resize", () => {
    repaint = repaint.filter((r) => r.host.isConnected);
    repaint.forEach((r) => r.paint());
  });
  const live = (host, paint) => { repaint.push({ host, paint }); paint(); };
  function section(testid, title, aside, body) {
    const el = document.createElement("section");
    el.className = "vsec sxSec";
    el.dataset.testid = testid;
    el.innerHTML = `<div class="vsecH"><h2>${title}</h2><span class="aside">${aside}</span></div>${body}`;
    return el;
  }

  /* ---------- 的の表示の切り替え ---------- */
  const PLATES = [["plot", "矢プロット"], ["heat", "密度"], ["trend", "エンド推移"]];
  function mountPlate(root, sess) {
    const plot = root.querySelector("#anPlot");
    if (!plot || !kit()) return;
    const bar = document.createElement("div");
    bar.className = "seg sxPlateSeg";
    bar.setAttribute("role", "group");
    bar.setAttribute("aria-label", "的の表示");
    bar.dataset.testid = "plate-mode";
    bar.innerHTML = PLATES.map(([k, l]) => `<button type="button" data-plate="${k}">${l}</button>`).join("");
    const panel = document.createElement("div");
    panel.className = "sxPlate";
    panel.dataset.testid = "plate-panel";
    plot.before(bar);
    plot.after(panel);
    const show = () => {
      bar.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.plate === mem.plate)));
      plot.hidden = mem.plate !== "plot";
      panel.hidden = mem.plate === "plot";
      panel.innerHTML = "";
      if (mem.plate === "heat") paintHeat(panel, sess);
      if (mem.plate === "trend") paintTrend(panel, sess);
    };
    bar.querySelectorAll("button").forEach((b) => (b.onclick = () => { mem.plate = b.dataset.plate; nativePulse("light"); show(); }));
    live(panel, show);
  }
  const faceOf = (sess) => (sess.faceType === "triple" ? "spot" : sess.faceType);
  /* 矢のある範囲まで寄る（点の帯 3 本ぶんより狭くはしない）。的全体より広くもしない */
  function plateHalf(sess, pts, full) {
    const reach = Math.max(...pts.map((p) => Math.max(Math.abs(p.x), Math.abs(p.y))));
    return Math.min(full, Math.max(reach * 1.3, ringW(sess.faceD, sess.faceType) * 3.2));
  }
  function plateBase(panel, sess, note, pts) {
    panel.innerHTML = `<div class="sxPlateFace">${targetMarkup(sess.faceD, "sxp", faceOf(sess))}<canvas aria-hidden="true"></canvas></div><div class="sxPlateNote">${note}</div>`;
    const svg = panel.querySelector("svg"), vb = svg.viewBox.baseVal;
    const full = vb.width / 2, half = plateHalf(sess, pts, full);
    svg.setAttribute("viewBox", `${f1(-half)} ${f1(-half)} ${f1(2 * half)} ${f1(2 * half)}`);
    svg.setAttribute("role", "img");
    return { svg, half, zoomNote: half < full * 0.95 ? `的の中心から ${Math.round(half)}cm までを拡大しています。` : "", pxPerCm: (svg.getBoundingClientRect().width || 300) / (2 * half), canvas: panel.querySelector("canvas") };
  }
  function overlay(svg, half, html) {
    const top = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    top.setAttribute("viewBox", `${-half} ${-half} ${2 * half} ${2 * half}`);
    top.setAttribute("class", "sxPlateTop");
    top.setAttribute("aria-hidden", "true");
    top.innerHTML = html;
    svg.parentElement.append(top);
  }
  function paintHeat(panel, sess) {
    const arrows = anArrows(sess).filter(arrowHasPos);
    if (arrows.length < 3) {
      panel.innerHTML = `<div class="noImpact"><b>密度は、位置のある矢が 3射になると出ます</b></div>`;
      return;
    }
    const e = (kit().spreadModel(arrows, sess.faceD, faceOf(sess)) || {}).ellipse90;
    const box = [];
    if (e) {
      const t = (e.angleDeg * Math.PI) / 180, bx = Math.hypot(e.rx * Math.cos(t), e.ry * Math.sin(t)), by = Math.hypot(e.rx * Math.sin(t), e.ry * Math.cos(t));
      /* 図の余白は plateHalf が 1.3 倍で足すので、楕円は端に触れない分だけを渡す */
      box.push({ x: (Math.abs(e.cx) + bx) / 1.22, y: (Math.abs(e.cy) + by) / 1.22 });
    }
    const b = plateBase(panel, sess, "", arrows.concat(box));
    const m = engine().computeImpactHeatmap(arrows, sess.faceD, faceOf(sess), { gridSize: 71, halfSpanCm: b.half });
    b.svg.setAttribute("aria-label", "矢の集まり方の図");
    b.canvas.width = b.canvas.height = m.gridSize;
    const ctx = b.canvas.getContext("2d"), img = ctx.createImageData(m.gridSize, m.gridSize);
    const probe = getComputedStyle(b.canvas).color.match(/[\d.]+/g).map(Number);
    m.cells.forEach((d, i) => {
      const t = m.maxDensity ? d / m.maxDensity : 0;
      img.data.set([probe[0], probe[1], probe[2], 240 * Math.pow(t, 0.75)], i * 4);
    });
    ctx.putImageData(img, 0, 0);
    const r = 5 / b.pxPerCm;
    overlay(b.svg, b.half, `<g class="superGhostLayer">${kit().spreadSvg(m, 9 / b.pxPerCm, 0)}<circle class="gBack" cx="${f1(m.peak.x)}" cy="${f1(-m.peak.y)}" r="${f1(r)}"/></g><circle class="sxPeak" cx="${f1(m.peak.x)}" cy="${f1(-m.peak.y)}" r="${f1(r)}"/>`);
    panel.querySelector(".sxPlateNote").innerHTML = `<div class="sxLegend"><span><i class="s50"></i>矢の半分が入る広さ</span><span><i class="s90"></i>矢の 9割</span><span><i class="sPeak"></i>いちばん集まった所</span></div>
      <div class="figs two"><div class="fig"><div class="l">半分が入る半径</div><div class="n">${m.cep50Cm.toFixed(1)}<small>cm</small></div></div><div class="fig"><div class="l">9割が入る半径</div><div class="n">${m.cep90Cm.toFixed(1)}<small>cm</small></div></div></div>
      <p class="basis">${b.zoomNote}濃い所ほど、矢が多く集まっています（${m.n}射）。十字は矢の中心です。線の形は、矢の散り方をなめらかな山とみなして引いています。</p>`;
  }
  function paintTrend(panel, sess) {
    const ends = (sess.ends || []).map((e, i) => {
      const pts = (Array.isArray(e) ? e : []).filter(arrowHasPos);
      return pts.length < 2 ? null : { n: i + 1, x: pts.reduce((t, a) => t + a.x, 0) / pts.length, y: pts.reduce((t, a) => t + a.y, 0) / pts.length };
    }).filter(Boolean);
    if (ends.length < 2) {
      panel.innerHTML = `<div class="noImpact"><b>エンド推移は、位置のある矢が 2射以上のエンドが 2つになると出ます</b></div>`;
      return;
    }
    const b = plateBase(panel, sess, "", ends);
    b.svg.setAttribute("aria-label", "エンドごとの矢の中心の動き");
    const px = 1 / b.pxPerCm, r = 11 * px, first = ends[0], last = ends[ends.length - 1];
    const dots = ends.map((e, i) => {
      const end = i === 0 || i === ends.length - 1;
      return `<g class="${i === ends.length - 1 ? "is-last" : ""}"><circle cx="${f1(e.x)}" cy="${f1(-e.y)}" r="${f1(end ? r : 4 * px)}"/>${end ? `<text x="${f1(e.x)}" y="${f1(-e.y)}" font-size="${f1(13 * px)}">${e.n}</text>` : ""}</g>`;
    }).join("");
    overlay(b.svg, b.half, `<g class="sxTrend"><polyline class="back" points="${ends.map((e) => `${f1(e.x)},${f1(-e.y)}`).join(" ")}"/><polyline points="${ends.map((e) => `${f1(e.x)},${f1(-e.y)}`).join(" ")}"/>${dots}</g>`);
    const dx = last.x - first.x, dy = last.y - first.y;
    const dir = [Math.abs(dx) >= 0.05 ? `${dx > 0 ? "右" : "左"}へ ${Math.abs(dx).toFixed(1)}cm` : "", Math.abs(dy) >= 0.05 ? `${dy > 0 ? "上" : "下"}へ ${Math.abs(dy).toFixed(1)}cm` : ""].filter(Boolean).join("、");
    panel.querySelector(".sxPlateNote").innerHTML = `<p class="fact">第${first.n}エンドから第${last.n}エンドまでに、矢の中心は${dir ? `${dir}動きました` : "ほとんど動いていません"}。</p>
      <p class="basis">${b.zoomNote}点は、エンドごとの矢の中心です。1エンドの射数は少ないので、数cm の行き来は打つたびに起こります。</p>`;
  }

  /* ---------- 終盤の点・何射目の点 ---------- */
  function mountFatigue(root, o) {
    const anchor = root.querySelector('[data-testid="analysis-halves"]') || root.querySelector('[data-testid="analysis-conditions"]');
    const rows = filterAnalysisRows(o.rows || [], { setupId: o.filter.setupId, period: o.filter.period, today: today() });
    const list = rows.filter((r) => r.n && anCondKey(r.s) === o.filter.cond).map((r) => r.s);
    if (!anchor || !list.length) return;
    const m = engine().analyzeEndFatigue(list);
    if (m.byEnd.length < 2) return;
    const sec = section("analysis-fatigue", "終盤と打つ順番", `${m.sessionCount}回の平均`, `<p class="fact">${esc(m.summary.headline)}。</p><div class="sxChart" data-c="end"></div><div class="sxChart" data-c="order"></div><p class="basis">${esc(m.summary.detail)}棒は、全体の平均からの差です。${m.sessionCount < 5 ? `まだ ${m.sessionCount}回ぶんなので、偶然の差も大きく出ます。` : ""}</p>`);
    anchor.after(sec);
    const total = m.byEnd.reduce((t, e) => t + e.arrowCount, 0);
    const mean = m.byEnd.reduce((t, e) => t + e.avgScore * e.arrowCount, 0) / total;
    live(sec, () => {
      const [a, b] = sec.querySelectorAll(".sxChart"), w = Math.max(220, a.clientWidth);
      a.innerHTML = `<h3>エンドごと</h3>${deltaBars(m.byEnd.map((e) => ({ label: String(e.endIndex + 1), v: e.avgScore, r: e.rmsCm })), mean, w, "エンドごとの 1射の平均")}`;
      b.innerHTML = m.byArrowOrder.length > 1 ? `<h3>何射目か</h3>${deltaBars(m.byArrowOrder.map((e) => ({ label: `${e.orderIndex + 1}`, v: e.avgScore, r: e.rmsCm })), mean, w, "打つ順番ごとの 1射の平均")}` : "";
    });
  }
  function deltaBars(items, mean, w, name) {
    const hasR = items.some((x) => x.r != null), h = hasR ? 178 : 128, mid = 54, amp = 30, step = w / items.length;
    const top = Math.max(0.1, ...items.map((x) => Math.abs(x.v - mean)));
    const every = step < 31 ? 2 : 1;
    const maxR = Math.max(1e-6, ...items.map((x) => x.r || 0));
    const low = items.reduce((p, x, i) => (x.v < items[p].v ? i : p), 0);
    let g = `<line class="base" x1="0" x2="${w}" y1="${mid}" y2="${mid}"/>`;
    items.forEach((x, i) => {
      const cx = step * (i + 0.5), d = ((x.v - mean) / top) * amp, bw = Math.min(26, step * 0.62);
      g += `<rect class="${i === low ? "low" : ""}" x="${f1(cx - bw / 2)}" y="${f1(d > 0 ? mid - d : mid)}" width="${f1(bw)}" height="${f1(Math.max(1.5, Math.abs(d)))}"/>`;
      if (i % every === 0 || i === low) {
        if (!(every > 1 && i !== low && Math.abs(i - low) === 1)) g += `<text class="v" x="${f1(cx)}" y="${f1(d > 0 ? mid - d - 5 : mid - d + 15)}">${x.v.toFixed(1)}</text>`;
      }
      if (i % every === 0) g += `<text x="${f1(cx)}" y="119">${x.label}</text>`;
      if (hasR && x.r != null) g += `<circle cx="${f1(cx)}" cy="148" r="${f1(1.5 + (x.r / maxR) * Math.min(9, step * 0.4))}"/>`;
    });
    if (hasR) g += `<text class="cap" x="0" y="174">円の大きさ = グルーピングの大きさ（最大 ${maxR.toFixed(1)}cm）</text>`;
    return `<svg class="sxBars" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${name}。${items.map((x) => `${x.label}: ${x.v.toFixed(2)}点`).join("、")}">${g}</svg>`;
  }

  /* ---------- 風の羅針盤 ---------- */
  const DIR_HOUR = { 向かい風: 12, 右から: 3, 追い風: 6, 左から: 9 };
  const hourText = (h) => ({ 12: "正面からの向かい風", 3: "右からの横風", 6: "うしろからの追い風", 9: "左からの横風" })[h] || `${h}時の方向から`;
  function setupFor(sess) {
    const id = (sess && sess.setupId) || recordingSetupId();
    return db.setups.find((s) => s.id === id) || db.setups[0] || null;
  }
  function mountWind(root, sess) {
    const setup = setupFor(sess), dist = +(sess && sess.dist) || 70, face = sess || { faceD: 122, faceType: "single" };
    if (!setup) return;
    if (mem.windFor !== (sess && sess.id)) {
      mem.windFor = sess && sess.id;
      mem.hour = DIR_HOUR[sess && sess.windDir] || 3;
      const v = sess ? sessionWindSpeed(sess) : 0;
      mem.speed = v > 0 ? Math.min(8, v) : 3;
    }
    const sec = section("analysis-wind", "風で流される量", `${esc(distanceLabel(dist))}・${esc(setup.name)}`, `<div class="windGrid">
      <div class="windDial" id="windDial" role="slider" tabindex="0" aria-label="風の来る方向（時計の文字盤。12時が的の方向）" aria-valuemin="1" aria-valuemax="12" data-testid="wind-dial"></div>
      <div class="windOut" data-testid="wind-out" aria-live="polite"></div></div>
      <label class="sxRange"><span>風速</span><b id="windV"></b><input type="range" id="windR" min="0" max="8" step="0.5" value="${mem.speed}" data-testid="wind-speed"></label>
      <p class="basis">12時が的の方向です。数字を押すか、なぞって風の来る方向を選びます。無風で中心に当たるサイトのまま打った場合の計算です。実際の風は、的までのあいだで変わります。</p>`);
    root.append(sec);
    const dial = sec.querySelector("#windDial"), out = sec.querySelector(".windOut"), range = sec.querySelector("#windR");
    const raw = personalPhysicsCalibration(setup.id);
    /* 個人の風の係数は、サイトの目安と同じ条件（ほかの練習が足りるとき）だけ使う */
    const pcal = raw && raw.wind ? { ...raw, wind: { ...raw.wind, factor: personalWindFactor(sess, raw) } } : raw;
    const R = 100, P = (deg, r) => [r * Math.sin((deg * Math.PI) / 180), -r * Math.cos((deg * Math.PI) / 180)];
    const half = Math.max(face.faceD / 2, 1);
    dial.innerHTML = `<svg viewBox="-132 -132 264 264" aria-hidden="true"><circle class="rim" r="${R + 26}"/><circle class="rim2" r="70"/>
      ${Array.from({ length: 60 }, (_, i) => { const a = P(i * 6, R + 26), b = P(i * 6, R + (i % 5 ? 22 : 17)); return `<line class="tick" x1="${f1(a[0])}" y1="${f1(a[1])}" x2="${f1(b[0])}" y2="${f1(b[1])}"/>`; }).join("")}
      ${Array.from({ length: 12 }, (_, i) => { const p = P((i + 1) * 30, 95); return `<text data-h="${i + 1}" x="${f1(p[0])}" y="${f1(p[1])}">${i + 1}</text>`; }).join("")}
      <g class="faceMini"><circle r="62"/><circle r="37"/><circle r="12"/><path d="M-62 0H62M0 -62V62"/></g>
      <g class="needle"><path d="M0 -124L8 -108H-8Z"/><path d="M0 -84V-66M-5 -72L0 -65L5 -72"/></g>
      <line class="driftLine" x1="0" y1="0" x2="0" y2="0"/><circle class="driftDot" r="7"/></svg>`;
    const needle = dial.querySelector(".needle"), dot = dial.querySelector(".driftDot"), line = dial.querySelector(".driftLine");
    let turn = mem.hour * 30, raf = 0;
    const paint = () => {
      raf = 0;
      const w = engine().computeWindBallistics(setup, dist, { speedMs: mem.speed, angleDeg: (mem.hour % 12) * 30, eyeMm: +db.settings.eyeSight || 850, pcal, faceD: face.faceD, faceType: face.faceType });
      /* 短い向きへ回す（12時をまたいでも 1周しない） */
      turn += ((((mem.hour * 30 - turn) % 360) + 540) % 360) - 180;
      needle.style.transform = `rotate(${turn}deg)`;
      const k = 62 / half, len = Math.hypot(w.driftXCm, w.driftYCm) * k, cut = len > 62 ? 62 / len : 1;
      const x = w.driftXCm * k * cut, y = -w.driftYCm * k * cut;
      dot.style.transform = `translate(${f1(x)}px,${f1(y)}px)`;
      line.setAttribute("x2", f1(x));
      line.setAttribute("y2", f1(y));
      dial.querySelectorAll("[data-h]").forEach((t) => t.classList.toggle("on", +t.dataset.h === mem.hour));
      dial.setAttribute("aria-valuenow", String(mem.hour));
      dial.setAttribute("aria-valuetext", hourText(mem.hour));
      sec.querySelector("#windV").textContent = `${mem.speed.toFixed(1)} m/s`;
      const mv = (v, a, b) => (Math.abs(v) < 0.05 ? "—" : `${v > 0 ? a : b} ${Math.abs(v).toFixed(1)}<small>cm</small>`);
      out.innerHTML = `<b class="from">${hourText(mem.hour)}</b>
        <div class="lrow"><span class="lk">左右</span><span class="lv">${mv(w.driftXCm, "右", "左")}</span></div>
        <div class="lrow"><span class="lk">上下</span><span class="lv">${mv(w.driftYCm, "上", "下")}</span></div>
        <div class="lrow adj"><span class="lk">サイト</span><span class="lv">${esc(Math.abs(w.driftXCm) < 0.05 ? "左右 そのまま" : w.clickTextX)}<br>${esc(Math.abs(w.driftYCm) < 0.05 ? "上下 そのまま" : w.clickTextY)}</span></div>
        <p class="basis">矢が届くまで ${w.flightTimeSec.toFixed(2)} 秒・点の帯 ${w.ringEquivalent.toFixed(1)} 本ぶん</p>`;
    };
    const queue = () => { if (!raf) raf = requestAnimationFrame(paint); };
    const pick = (e) => {
      const r = dial.getBoundingClientRect(), dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2;
      if (Math.hypot(dx, dy) < 12) return;
      const h = ((Math.round((Math.atan2(dx, -dy) * 6) / Math.PI) + 12) % 12) || 12;
      if (h !== mem.hour) { mem.hour = h; nativePulse("light"); queue(); }
    };
    dial.onpointerdown = (e) => { dial.setPointerCapture(e.pointerId); pick(e); };
    dial.onpointermove = (e) => { if (dial.hasPointerCapture(e.pointerId)) pick(e); };
    dial.onkeydown = (e) => {
      const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
      if (!d) return;
      e.preventDefault();
      mem.hour = ((mem.hour + d + 11) % 12) + 1;
      queue();
    };
    range.oninput = () => { mem.speed = +range.value; queue(); };
    paint();
  }

  /* ---------- 距離とサイト ---------- */
  function mountSight(root, sess) {
    const setup = setupFor(sess);
    if (!setup) return;
    const dists = [...new Set(db.sightMarks.filter((m) => m && m.setupId === setup.id && sightMarkHasDist(m)).map((m) => m.dist))];
    /* 距離ごとに、いちばん新しい記録だけを使う（以前の値と混ぜない） */
    const marks = dists.map((d) => latestMark(setup.id, d)).filter((m) => m && Number.isFinite(parseSightNumber(m.v)));
    if (marks.length < 2) {
      root.append(section("analysis-sight-curve", "距離とサイト", esc(setup.name), `<p class="basis">上下を数値で記録した距離が 2つになると、あいだの距離のサイトを読めます（いま ${marks.length}つ）。</p>`));
      return;
    }
    const curve = engine().computeSightCurve(setup, marks);
    if (mem.distFor !== setup.id) { mem.distFor = setup.id; mem.dist = Math.round(+(sess && sess.dist) || 50); }
    const D0 = Math.floor(Math.min(10, curve.minDistM)), D1 = Math.ceil(Math.max(90, curve.maxDistM));
    mem.dist = clamp(mem.dist, D0, D1);
    const sec = section("analysis-sight-curve", "距離とサイト", esc(setup.name), `<div class="vernier"><div class="vOut" aria-live="polite" data-testid="sight-curve-out"></div><div class="sxChart" id="vChart"></div>
      <label class="sxRange"><span>距離</span><b id="vD"></b><input type="range" id="vR" min="${D0}" max="${D1}" step="1" value="${mem.dist}" data-testid="sight-curve-range"></label></div>
      <p class="basis">丸は記録した距離です。記録した値をなめらかにつないで読んでいます。記録の外側の距離は粗い目安なので、打って確かめてください。</p>`);
    root.append(sec);
    const range = sec.querySelector("#vR"), chart = sec.querySelector("#vChart");
    const ms = marks.map((m) => +m.dist), near = Math.min(...ms), far = Math.max(...ms);
    const paint = () => {
      const d = mem.dist, r = curve.interpolate(d), w = Math.max(220, chart.clientWidth), h = 190, L = 40, B = 26, T = 12;
      const inside = d >= near && d <= far, exact = ms.includes(d);
      const samples = Array.from({ length: D1 - D0 + 1 }, (_, i) => ({ d: D0 + i, v: curve.interpolate(D0 + i).mark }));
      const vs = samples.map((p) => p.v), lo = Math.min(...vs), hi = Math.max(...vs), span = hi - lo || 1;
      const X = (v) => L + ((w - L - 12) * (v - D0)) / (D1 - D0), Y = (v) => T + (h - T - B) * (1 - (v - lo) / span);
      const path = (list) => list.map((p, i) => `${i ? "L" : "M"}${f1(X(p.d))} ${f1(Y(p.v))}`).join("");
      const dp = span < 1 ? 2 : 1;
      const ticks = Array.from({ length: D1 - D0 + 1 }, (_, i) => { const v = D0 + i, big = v % 10 === 0; return `<line class="tick" x1="${f1(X(v))}" x2="${f1(X(v))}" y1="${h - B}" y2="${h - B + (big ? 8 : v % 5 ? 3 : 5)}"/>${v % 20 === 10 ? `<text x="${f1(X(v))}" y="${h - 3}">${v}</text>` : ""}`; }).join("");
      chart.innerHTML = `<svg class="vCurve" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="距離ごとのサイトの上下の値">
        ${[lo, (lo + hi) / 2, hi].map((v) => `<line class="grid" x1="${L}" x2="${w - 12}" y1="${f1(Y(v))}" y2="${f1(Y(v))}"/><text class="y" x="${L - 6}" y="${f1(Y(v) + 4)}">${v.toFixed(dp)}</text>`).join("")}${ticks}
        <path class="out" d="${path(samples)}"/><path class="in" d="${path(samples.filter((p) => p.d >= near && p.d <= far))}"/>
        <line class="cur" x1="${f1(X(d))}" x2="${f1(X(d))}" y1="${T - 6}" y2="${h - B + 8}"/>
        ${marks.map((m) => `<circle class="mk" cx="${f1(X(+m.dist))}" cy="${f1(Y(parseSightNumber(m.v)))}" r="4.5"/>`).join("")}<circle class="now" cx="${f1(X(d))}" cy="${f1(Y(r.mark))}" r="6"/></svg>`;
      sec.querySelector("#vD").textContent = `${d} m`;
      sec.querySelector(".vOut").innerHTML = `<div><span class="k">上下</span><b>${r.mark.toFixed(2)}</b></div><div><span class="k">1m あたり</span><b>${kit() ? kit().signed(r.slopePerMeter, 3) : r.slopePerMeter.toFixed(3)}</b></div>
        <div><span class="k">確かさ</span><b class="${exact ? "ok" : inside ? "" : "warn"}">${exact ? "実測" : inside ? "記録の間" : "粗い目安"}</b></div>`;
    };
    range.oninput = () => { mem.dist = +range.value; paint(); };
    live(chart, paint);
  }

  function mount(root, o) {
    if (!root || !engine()) return;
    repaint = [];
    /* 追加の図のどれかで問題が起きても、これまでの分析の表示は止めない */
    const safe = (fn) => { try { fn(); } catch (e) { console.warn("analysis extra failed", e); } };
    if (o.tab === "score") safe(() => mountFatigue(root, o));
    if (o.tab === "impact") {
      if (o.sess) safe(() => mountPlate(root, o.sess));
      const sess = o.sess || analysisSessionList()[0] || null;
      if (sess) {
        safe(() => mountWind(root, sess));
        safe(() => mountSight(root, sess));
      }
    }
  }
  return Object.freeze({ mount });
})();
