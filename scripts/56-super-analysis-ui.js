"use strict";
/* Archery Note v2: 分析の追加の図（的の表示・エンドの切り替え・終盤の点・距離とサイト）と、風とサイトを試すシート。
   計算は SuperAnalytics（45-super-analytics.js）が行い、ここは図と操作だけを受け持つ。
   解析エンジンが無いときは何も足さず、これまでの分析の画面のままにする。
   openWindLab(opts) は、記録タブと弓具からも呼ばれる（opts: { sess?, setupId?, dist?, faceD?, faceType? }） */
const SuperAnalysisUI = (() => {
  const engine = () => (typeof SuperAnalytics !== "undefined" && SuperAnalytics ? SuperAnalytics : null);
  const kit = () => (typeof SuperRangeUI !== "undefined" ? SuperRangeUI : null);
  const f1 = (v) => (Number.isFinite(v) ? +v.toFixed(2) : 0);
  /* 選んだ表示・エンド・距離は、使っているあいだだけ覚える。end は -1 が全射 */
  const mem = { plate: "plot", end: -1, endFor: "", dist: null, distFor: "" };
  /* 図の幅は置き場所の実寸に合わせ（文字が縮まない）、画面の幅が変わったら描き直す */
  let repaint = [];
  const repaintAll = () => {
    repaint = repaint.filter((r) => r.host.isConnected);
    repaint.forEach((r) => r.paint());
  };
  window.addEventListener("resize", repaintAll);
  const live = (host, paint) => { repaint.push({ host, paint }); paint(); };
  function section(testid, title, aside, body) {
    const el = document.createElement("section");
    el.className = "vsec sxSec";
    el.dataset.testid = testid;
    el.innerHTML = `<div class="vsecH"><h2>${title}</h2><span class="aside">${aside}</span></div>${body}`;
    return el;
  }
  /* 広い画面の 2 段組。50 が作った部品はそのまま移すだけで、中身は作り直さない。
     sideFrom より後ろ（狭い画面では下に続く所）を右の段へ入れるので、狭い画面の並びは変わらない */
  function deskGrid(root, sideFrom) {
    if (root.querySelector('[data-testid="analysis-empty"]')) return null;
    const grid = document.createElement("div"), main = document.createElement("div"), side = document.createElement("div");
    grid.className = "anDeskGrid";
    main.className = "anDeskMain";
    side.className = "anDeskSide";
    const kids = [...root.children].filter((el) => !el.classList.contains("srOnly"));
    const first = sideFrom.map((sel) => root.querySelector(sel)).find((el) => el && el.parentElement === root);
    const at = first ? kids.indexOf(first) : kids.length;
    main.append(...kids.slice(0, at));
    side.append(...kids.slice(at));
    grid.append(main, side);
    root.append(grid);
    return { grid, main, side };
  }

  /* ---------- 的の表示とエンドの切り替え ---------- */
  const PLATES = [["plot", "矢プロット"], ["heat", "密度"], ["trend", "エンド推移"]];
  const endOf = (sess, i) => (Array.isArray(sess.ends && sess.ends[i]) ? sess.ends[i] : []);
  /* 1 エンドだけの記録の写し。ほかのエンドは空にして並びを残す（矢の色がエンドの番号で決まるため） */
  const endView = (sess, i) => (i < 0 ? sess : { ...sess, id: `${sess.id}#${i}`, ends: sess.ends.map((_, j) => (j === i ? endOf(sess, i) : [])) });
  const centreOf = (arrows) => {
    const p = arrows.filter(arrowHasPos);
    return p.length ? { n: p.length, x: p.reduce((t, a) => t + +a.x, 0) / p.length, y: p.reduce((t, a) => t + +a.y, 0) / p.length } : null;
  };
  /* 「右へ 1.2cm、上へ 0.4cm」。0.05cm に満たない向きは書かない */
  const moveText = (dx, dy) => [Math.abs(dx) >= 0.05 ? `${dx > 0 ? "右" : "左"}へ ${Math.abs(dx).toFixed(1)}cm` : "", Math.abs(dy) >= 0.05 ? `${dy > 0 ? "上" : "下"}へ ${Math.abs(dy).toFixed(1)}cm` : ""].filter(Boolean).join("、");
  function endStripEl(sess) {
    const totals = sess.ends.map((_, i) => sumScores(endOf(sess, i)));
    const lo = Math.min(...totals), hi = Math.max(...totals);
    const bar = (v) => Math.round(4 + ((v - lo) / (hi - lo || 1)) * 12);
    const strip = document.createElement("div");
    strip.className = "anEndStrip";
    strip.dataset.testid = "plate-ends";
    strip.setAttribute("role", "group");
    strip.setAttribute("aria-label", "図に出すエンド");
    /* 13 個以上並ぶことがあるので、横へ流さず折り返す */
    strip.style.cssText = "display:grid;grid-template-columns:repeat(auto-fit,minmax(44px,1fr));gap:4px";
    strip.innerHTML = `<button type="button" class="anEndBtn is-all" style="min-height:44px" data-end="-1" aria-label="全射を出す"><b>全射</b></button>${totals.map((v, i) => `<button type="button" class="anEndBtn" style="min-height:44px" data-end="${i}" aria-label="第${i + 1}エンド ${v}点"><i style="height:${bar(v)}px" aria-hidden="true"></i><b>${i + 1}</b></button>`).join("")}`;
    return strip;
  }
  function mountPlate(root, sess) {
    const plot = root.querySelector("#anPlot");
    if (!plot || !kit()) return;
    if (mem.endFor !== sess.id) { mem.endFor = sess.id; mem.end = -1; }
    if (mem.end >= sess.ends.length) mem.end = -1;
    const bar = document.createElement("div");
    bar.className = "seg sxPlateSeg";
    bar.setAttribute("role", "group");
    bar.setAttribute("aria-label", "的の表示");
    bar.dataset.testid = "plate-mode";
    bar.innerHTML = PLATES.map(([k, l]) => `<button type="button" data-plate="${k}">${l}</button>`).join("");
    const strip = sess.ends.length > 1 ? endStripEl(sess) : null;
    const panel = document.createElement("div");
    panel.className = "sxPlate";
    panel.dataset.testid = "plate-panel";
    const read = document.createElement("div");
    read.className = "anEndRead sxSec";
    read.dataset.testid = "plate-end-read";
    read.setAttribute("aria-live", "polite");
    plot.before(...[bar, strip].filter(Boolean));
    plot.after(panel, read);
    /* 50 が書いた説明は、矢プロットの全射のためのもの。ほかの表示では図に無い印の説明を外す */
    const legend = root.querySelector('[data-testid="analysis-impact-target"]');
    const foot = legend && legend.nextElementSibling;
    const legendHtml = legend ? legend.innerHTML : "";
    const figures = root.querySelector('[data-testid="analysis-impact"]');
    const scope = document.createElement("p");
    scope.className = "basis anScopeNote";
    scope.textContent = "ここから下の数字は、この練習の全射のものです。";
    if (figures) figures.prepend(scope);
    let drawn = -1; // plot にいま描いてあるエンド。はじめは 50 が全射を描いている
    const show = () => {
      const plotOn = mem.plate === "plot", part = endView(sess, mem.end);
      bar.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.plate === mem.plate)));
      if (strip) strip.querySelectorAll("button").forEach((b) => {
        const on = +b.dataset.end === mem.end;
        b.classList.toggle("is-on", on);
        b.setAttribute("aria-pressed", String(on));
      });
      plot.hidden = !plotOn;
      panel.hidden = plotOn;
      panel.innerHTML = "";
      if (plotOn && drawn !== mem.end) { paintPlot(plot, sess, part); drawn = mem.end; }
      if (mem.plate === "heat") paintHeat(panel, sess, part);
      if (mem.plate === "trend") paintTrend(panel, sess);
      if (legend) legend.innerHTML = plotOn && mem.end < 0 ? legendHtml : legendHtml.replace(/十字が[^。]*。/, "");
      if (foot && foot.classList.contains("basis")) foot.hidden = !plotOn;
      scope.hidden = mem.end < 0;
      read.innerHTML = mem.end < 0 ? "" : endReadHtml(sess, plotOn);
    };
    bar.querySelectorAll("button").forEach((b) => (b.onclick = () => { mem.plate = b.dataset.plate; nativePulse("light"); show(); }));
    if (strip) strip.querySelectorAll("button").forEach((b) => (b.onclick = () => { mem.end = +b.dataset.end; nativePulse("light"); show(); }));
    live(panel, show);
  }
  /* 矢プロット。エンドを選んだときは、そのエンドの矢だけを描き、練習ぜんたいの矢の中心を菱形で添える */
  function paintPlot(plot, sess, part) {
    if (mem.end >= 0 && !sessionHasPos(part)) {
      plot.innerHTML = `<div class="noImpact"><b>位置データなし</b><span>第${mem.end + 1}エンドは、点数だけの記録です。</span></div>`;
      return;
    }
    plotSession(part, plot, { idPrefix: "an", plain: true });
    if (mem.end < 0) return;
    const all = centreOf(anArrows(sess)), own = centreOf(endOf(sess, mem.end)), marks = plot.querySelector("#anmarks");
    if (!all || !own || !marks) return;
    const w = ringW(sess.faceD, faceOf(sess)), r = w * 0.55, x = f1(all.x), y = f1(-all.y);
    const d = `M${x} ${f1(y - r)}L${f1(x + r)} ${y}L${x} ${f1(y + r)}L${f1(x - r)} ${y}Z`;
    marks.insertAdjacentHTML("beforeend", `<g class="anDrift" fill="none"><path d="M${x} ${y}L${f1(own.x)} ${f1(-own.y)}" stroke="#fff" stroke-width="${f1(w * 0.3)}"/><path d="M${x} ${y}L${f1(own.x)} ${f1(-own.y)}" stroke="#111" stroke-width="${f1(w * 0.12)}"/><path d="${d}" fill="#fff" stroke="#111" stroke-width="${f1(w * 0.12)}"/></g>`);
  }
  function endReadHtml(sess, plotOn) {
    const i = mem.end, arrows = endOf(sess, i), total = sumScores(arrows), own = centreOf(arrows), all = centreOf(anArrows(sess));
    const played = sess.ends.filter((e) => Array.isArray(e) && e.length === arrows.length);
    const mean = played.reduce((t, e) => t + sumScores(e), 0) / played.length, diff = +(total - mean).toFixed(1);
    const rms = analysisEndRms(sess)[i];
    const fig = (k, l, n, d) => `<div class="fig" data-fig="${k}"><div class="l">${l}</div><div class="n">${n}</div><div class="d">${d}</div></div>`;
    const move = own && all ? moveText(own.x - all.x, own.y - all.y) : "";
    return `<h3>第${i + 1}エンド</h3><div class="figs">
      ${fig("end-score", "計", `${total}<small>点</small>`, played.length > 1 ? (diff ? `平均より ${Math.abs(diff).toFixed(1)}点 ${diff > 0 ? "高い" : "低い"}` : "平均と同じ") : `${arrows.length}射`)}
      ${own ? fig("end-offset", "的の中心から", `${Math.hypot(own.x, own.y).toFixed(1)}<small>cm</small>`, anOffsetDirText(own.x, own.y)) : ""}
      ${rms != null ? fig("end-size", "グルーピング", `${rms.toFixed(1)}<small>cm</small>`, `半径・${own.n}射`) : ""}</div>
      ${own ? `<p class="basis">${move ? `このエンドの矢は、練習ぜんたいの矢の中心より ${move}の所に集まっています。` : "このエンドの矢の中心は、練習ぜんたいとほぼ同じ所です。"}${own.n}射だけの値なので、数cm は打つたびに動きます。${plotOn ? `十字がこのエンド、白い菱形が練習ぜんたいの矢の中心です。${rms != null ? "破線の円は、このエンドのグルーピングの大きさです。" : ""}` : ""}</p>` : `<p class="basis">位置データなし。このエンドは点数だけの記録です。</p>`}`;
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
  function paintHeat(panel, sess, part) {
    const arrows = anArrows(part).filter(arrowHasPos), what = mem.end < 0 ? "全射" : `第${mem.end + 1}エンド`;
    if (arrows.length < 3) {
      panel.innerHTML = `<div class="noImpact"><b>密度は、位置のある矢が 3射になると出ます</b><span>${what}で位置のある矢は ${arrows.length}射です。</span></div>`;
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
    const im = analysisImpactModel(sess);
    /* 線は散り方から引いた楕円、数字は実際の矢を数えた円の半径。下の「グルーピングの大きさ」とも別の数え方なので、書き分ける */
    panel.querySelector(".sxPlateNote").innerHTML = `<div class="sxLegend"><span><i class="s50"></i>半分の矢が入りそうな広さ</span><span><i class="s90"></i>9割の矢が入りそうな広さ</span><span><i class="sPeak"></i>いちばん集まった所</span></div>
      <div class="figs two"><div class="fig" data-fig="r50"><div class="l">半分の矢が入った円</div><div class="n">${m.cep50Cm.toFixed(1)}<small>cm</small></div><div class="d">半径・${what} ${m.n}射</div></div><div class="fig" data-fig="r90"><div class="l">9割の矢が入った円</div><div class="n">${m.cep90Cm.toFixed(1)}<small>cm</small></div><div class="d">半径・${what} ${m.n}射</div></div></div>
      <p class="basis">${b.zoomNote}濃い所ほど、矢が多く集まっています。十字は矢の中心です。図の 2本の線は、矢の散り方から引いた楕円です。数字は、矢の中心から測って実際の矢が入った円の半径です。${im.ok ? `どちらも、全射の「グルーピングの大きさ」（半径 ${im.rms.toFixed(1)}cm）とは数え方が違います。` : ""}${m.n < 12 ? "射数が少ないので、形は大きく変わります。" : ""}</p>`;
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
    const at = ends.findIndex((e) => e.n === mem.end + 1);
    /* 選んだエンドは最後に描いて、ほかの点に隠れないようにする */
    const order = ends.map((_, i) => i).sort((p, q) => (p === at) - (q === at));
    const dots = order.map((i) => {
      const e = ends[i], end = i === at || (at < 0 && (i === 0 || i === ends.length - 1));
      return `<g class="${(at < 0 ? i === ends.length - 1 : i === at) ? "is-last" : ""}"><circle cx="${f1(e.x)}" cy="${f1(-e.y)}" r="${f1(end ? r : 4 * px)}"/>${end ? `<text x="${f1(e.x)}" y="${f1(-e.y)}" font-size="${f1(13 * px)}">${e.n}</text>` : ""}</g>`;
    }).join("");
    overlay(b.svg, b.half, `<g class="sxTrend"><polyline class="back" points="${ends.map((e) => `${f1(e.x)},${f1(-e.y)}`).join(" ")}"/><polyline points="${ends.map((e) => `${f1(e.x)},${f1(-e.y)}`).join(" ")}"/>${dots}</g>`);
    const from = at > 0 ? ends[at - 1] : first, to = at >= 0 ? ends[at] : last, dir = moveText(to.x - from.x, to.y - from.y);
    const fact = at === 0 ? `第${to.n}エンドが、いちばん初めの点です。`
      : `第${from.n}エンドから第${to.n}エンドまでに、矢の中心は${dir ? `${dir}動きました` : "ほとんど動いていません"}。`;
    panel.querySelector(".sxPlateNote").innerHTML = `<p class="fact">${mem.end >= 0 && at < 0 ? `第${mem.end + 1}エンドは、位置のある矢が 2射に足りないので、点がありません。` : fact}</p>
      <p class="basis">${b.zoomNote}点は、エンドごとの矢の中心です。番号はエンドの番号です。1エンドの射数は少ないので、数cm の行き来は打つたびに起こります。</p>`;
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
    const hasR = items.some((x) => x.r != null), h = hasR ? 160 : 128, mid = 54, amp = 30, step = w / items.length;
    const top = Math.max(0.1, ...items.map((x) => Math.abs(x.v - mean)));
    const every = step < 31 ? 2 : 1;
    const maxR = Math.max(1e-6, ...items.map((x) => x.r || 0));
    const low = items.reduce((p, x, i) => (x.v < items[p].v ? i : p), 0);
    let g = `<line class="base" x1="0" x2="${w}" y1="${mid}" y2="${mid}"/>`;
    items.forEach((x, i) => {
      const cx = step * (i + 0.5), d = ((x.v - mean) / top) * amp, bw = Math.min(26, step * 0.62);
      g += `<rect class="${i === low ? "low" : ""}" x="${f1(cx - bw / 2)}" y="${f1(d > 0 ? mid - d : mid)}" width="${f1(bw)}" height="${f1(Math.max(1.5, Math.abs(d)))}"/>`;
      if (i % every === 0 || i === low) {
        const labelX = Math.max(19, Math.min(w - 19, cx));
        if (!(every > 1 && i !== low && Math.abs(i - low) === 1)) g += `<text class="v" x="${f1(labelX)}" y="${f1(d > 0 ? mid - d - 5 : mid - d + 15)}">${x.v.toFixed(1)}</text>`;
      }
      if (i % every === 0) g += `<text x="${f1(cx)}" y="119">${x.label}</text>`;
      if (hasR && x.r != null) g += `<circle cx="${f1(cx)}" cy="148" r="${f1(1.5 + (x.r / maxR) * Math.min(9, step * 0.4))}"/>`;
    });
    const caption = hasR ? `<p class="basis">円はグルーピングの大きさ<span>（最大 ${maxR.toFixed(1)}cm）</span></p>` : "";
    return `<svg class="sxBars" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${name}。${items.map((x) => `${x.label}: ${x.v.toFixed(2)}点`).join("、")}">${g}</svg>${caption}`;
  }

  /* ---------- 風: 記録の読み取り ---------- */
  const DIR_HOUR = { 向かい風: 12, 右から: 3, 追い風: 6, 左から: 9 };
  const hourText = (h) => ({ 12: "正面からの向かい風", 3: "右からの横風", 6: "うしろからの追い風", 9: "左からの横風" })[h] || `${h}時の方向からの風`;
  const speedText = (v) => `${+v.toFixed(1)} m/s`;
  /* 記録に書いてある値だけを読む。sessionWindSpeed は天気や風向から風速を補うので、ここでは使わない。
     風向と風速は別々に残せる。0 は「無風」の記録で、未記録（null）とは違う。巻き風は向きを 1 つに決められない */
  function recordedWind(sess) {
    const raw = sess ? num(sess.windSpeed) : null, dir = String((sess && sess.windDir) || "");
    const speed = raw == null ? null : clamp(raw, 0, 18), hour = DIR_HOUR[dir] || null;
    const text = speed === 0 ? "無風（0 m/s）"
      : speed != null ? `${dir || "風向きの記録なし"}・${speedText(speed)}` : dir ? `${dir}・風速の記録なし` : "";
    return { speed, hour, dir, text, any: speed != null || !!dir, full: speed === 0 || (speed != null && hour != null) };
  }
  const badge = (kind, extra) => `<span class="windBadge pill" data-prov="${kind}"${extra || ""}>${{ rec: "実測", hist: "履歴推定", assumed: "仮設定", trial: "試算中" }[kind]}</span>`;
  const setupById = (id) => (id && db.setups.find((s) => s && s.id === id)) || null;
  /* 練習が決まっているときは、その練習のセッティングだけを使う。無ければ「無い」とし、ほかの練習のものを借りない */
  const setupOf = (sess) => setupById(sess && sess.setupId);
  function faceAt(dist, setupId) {
    const list = sessionsByDateDesc().filter((s) => +s.dist === dist && +s.faceD > 0);
    const s = list.find((x) => x.setupId === setupId) || list[0];
    return s ? { faceD: +s.faceD, faceType: s.faceType || "single" } : { faceD: dist <= 25 ? 40 : dist <= 30 ? 80 : 122, faceType: "single" };
  }
  /* 個人の風の係数は、サイトの目安と同じ条件（ほかの日の練習が 3 回以上あるとき）だけ使う */
  function windCalibration(setup, sess) {
    const raw = setup ? personalPhysicsCalibration(setup.id) : null;
    if (!raw || !raw.wind) return { pcal: raw, winds: 0 };
    const winds = (raw.wind.items || []).filter((r) => !sess || (r.id !== sess.id && r.date !== sess.date)).length;
    return { pcal: { ...raw, wind: { ...raw.wind, factor: personalWindFactor(sess, raw) } }, winds: winds >= 3 ? winds : 0 };
  }
  const drift = (c, dist, face, hour, speed) =>
    engine().computeWindBallistics(c.setup || {}, dist, { speedMs: speed, angleDeg: (hour % 12) * 30, eyeMm: +db.settings.eyeSight || 850, pcal: c.pcal, faceD: face.faceD, faceType: face.faceType });
  const sideCm = (v, a, b) => (Math.abs(v) < 0.05 ? "そのまま" : `${v > 0 ? a : b}へ ${Math.abs(v).toFixed(1)}<small>cm</small>`);
  const plain = (html) => html.replace(/<[^>]*>/g, "");
  const lrow = (k, v, cls) => `<div class="lrow${cls ? " " + cls : ""}"><span class="lk">${k}</span><span class="lv">${v}</span></div>`;

  /* ---------- 距離とサイトの記録 ---------- */
  /* 距離ごとに、いちばん新しい記録だけを使う（以前の値と混ぜない） */
  function marksOf(setup) {
    if (!setup) return [];
    const dists = [...new Set(db.sightMarks.filter((m) => m && m.setupId === setup.id && sightMarkHasDist(m)).map((m) => m.dist))];
    return dists.map((d) => latestMark(setup.id, d)).filter((m) => m && Number.isFinite(parseSightNumber(m.v)));
  }
  /* その距離のサイトの上下。記録があればその値、無ければ記録した距離のあいだから読む */
  function sightAt(setup, marks, dist) {
    const own = marks.find((m) => +m.dist === dist);
    if (own) return { v: sightValueText(own.v), note: `${fmtMD(own.date) ? `${fmtMD(own.date)} の` : ""}記録` };
    if (marks.length < 2) return null;
    const ds = marks.map((m) => +m.dist), inside = dist > Math.min(...ds) && dist < Math.max(...ds);
    return { v: engine().computeSightCurve(setup, marks).interpolate(dist).mark.toFixed(2), note: inside ? "記録した距離のあいだから読んだ値" : "記録の外側なので粗い目安" };
  }

  /* ---------- 風とサイトを試すシート ---------- */
  function openWindLab(opts) {
    const o = opts || {}, sess = o.sess || null;
    if (!engine()) { toast("計算の部品を読み込めませんでした。開き直してください"); return null; }
    const setup = o.setupId ? setupById(o.setupId) : sess ? setupOf(sess) : setupById(recordingSetupId()) || db.setups[0] || null;
    const c = { setup, ...windCalibration(setup, sess) }, marks = marksOf(setup), rec = recordedWind(sess);
    const dist0 = +o.dist || +(sess && sess.dist) || +startConditionFrom(sessionsByDateDesc()[0]).dist || 70;
    const face0 = +o.faceD > 0 ? { faceD: +o.faceD, faceType: o.faceType || "single" } : sess && +sess.dist === dist0 && +sess.faceD > 0 ? { faceD: +sess.faceD, faceType: sess.faceType || "single" } : faceAt(dist0, setup && setup.id);
    /* 記録に無いぶんだけ仮の値（右から 3 m/s）で補う。補ったときは「試算中」と出す */
    const start = { hour: rec.hour || 3, speed: rec.speed == null ? 3 : rec.speed, dist: dist0 }, st = { ...start };
    const maxV = Math.max(8, Math.ceil(start.speed));
    const dists = [...new Set([18, 30, 50, 70, dist0, ...marks.map((m) => +m.dist)])].sort((a, b) => a - b);
    const day = sess && fmtMD(sess.date) ? `${fmtMD(sess.date)} の練習` : "練習";
    const R = 100, P = (deg, r) => [r * Math.sin((deg * Math.PI) / 180), -r * Math.cos((deg * Math.PI) / 180)], FACE_R = 64;
    const ovl = document.createElement("div");
    ovl.className = "ovl";
    ovl.innerHTML = `<div class="sheet windSheet sxSec" data-testid="wind-lab"><h3>風とサイトを試す</h3>
      <p class="basis" data-testid="wind-context"></p>
      <div class="windHero"><div class="windHeroDial windDial" role="slider" tabindex="0" aria-label="風の来る方向（時計の文字盤。12時が的の方向）" aria-valuemin="1" aria-valuemax="12" data-testid="wind-dial" style="touch-action:none;width:100%;max-width:280px;margin:0 auto"><svg viewBox="-132 -132 264 264" aria-hidden="true"><defs><clipPath id="wlClip"><circle r="${FACE_R}"/></clipPath></defs><circle class="rim" r="${R + 26}"/><circle class="rim2" r="70"/>
        ${Array.from({ length: 60 }, (_, i) => { const a = P(i * 6, R + 26), b = P(i * 6, R + (i % 5 ? 22 : 17)); return `<line class="tick" x1="${f1(a[0])}" y1="${f1(a[1])}" x2="${f1(b[0])}" y2="${f1(b[1])}"/>`; }).join("")}
        ${Array.from({ length: 12 }, (_, i) => { const p = P((i + 1) * 30, 92); return `<text data-h="${i + 1}" x="${f1(p[0])}" y="${f1(p[1])}">${i + 1}</text>`; }).join("")}
        <g class="windFace" opacity=".8" clip-path="url(#wlClip)"></g><g class="needle"><path d="M0 -126L8 -110H-8Z"/><path d="M0 -84V-68M-5 -74L0 -67L5 -74"/></g>
        <line class="driftLine" x1="0" y1="0" x2="0" y2="0"/><circle class="driftDot" r="7"/></svg></div></div>
      <div class="windSpeedRow"><button type="button" class="btn sec" data-step="-0.5" aria-label="風速を 0.5 m/s 下げる" data-testid="wind-speed-down">−0.5</button><label class="sxRange"><span>風速</span><b data-testid="wind-speed-value"></b><input type="range" min="0" max="${maxV}" step="0.5" data-testid="wind-speed" aria-label="風速"></label><button type="button" class="btn sec" data-step="0.5" aria-label="風速を 0.5 m/s 上げる" data-testid="wind-speed-up">+0.5</button></div>
      <div class="quickRow windDists" role="group" aria-label="距離">${dists.map((d) => `<button type="button" class="quickChip" data-dist="${d}">${esc(distanceLabel(d))}</button>`).join("")}</div>
      ${rec.any ? `<button type="button" class="btn ghost windResetBtn" data-testid="wind-reset">記録した条件に戻す</button>` : ""}
      <div class="windReadoutGrid" data-testid="wind-out"></div><p class="srOnly" role="status"></p>
      <p class="basis">無風で中心に当たるサイトのまま打ったときの計算です。実際の風は、的までのあいだで変わります。</p>
      <div class="btnRow">${setup && !document.documentElement.classList.contains("recording") ? `<button type="button" class="btn sec" id="wlSight" data-testid="wind-to-sight">サイトの記録を見る</button>` : ""}<button type="button" class="btn ghost" id="wlClose" data-testid="wind-close">閉じる</button></div></div>`;
    openModal(ovl, { escapeTarget: "#wlClose" });
    const q = (sel) => ovl.querySelector(sel);
    const dial = q(".windHeroDial"), range = q(".windSpeedRow input"), out = q(".windReadoutGrid"), reset = q(".windResetBtn");
    const needle = q(".needle"), dot = q(".driftDot"), line = q(".driftLine"), faceG = q(".windFace");
    let turn = st.hour * 30, raf = 0, said = 0;
    const paint = () => {
      raf = 0;
      const face = st.dist === dist0 ? face0 : faceAt(st.dist, setup && setup.id), w = drift(c, st.dist, face, st.hour, st.speed), calm = st.speed === 0;
      const asRecorded = rec.full && st.speed === start.speed && (calm || st.hour === start.hour);
      const moved = st.speed !== start.speed || st.hour !== start.hour || st.dist !== start.dist;
      /* 的は、この風速でどの向きから吹いても矢が入る広さまで寄る。向きを変えているあいだは縮尺が変わらない */
      const ring = ringW(face.faceD, face.faceType), rings = isFieldFace(face.faceType) ? 6 : face.faceType === "triple" ? 5 : 10, full = ring * rings;
      const reach = Math.max(...w.compass12.map((p) => Math.hypot(p.driftXCm, p.driftYCm))), half = clamp(reach * 1.25, Math.min(full, ring * 3), full), k = FACE_R / half;
      faceG.innerHTML = Array.from({ length: rings }, (_, i) => rings - i).map((n) => `<circle r="${f1(n * ring * k)}" style="fill:${zoneStyle((isFieldFace(face.faceType) ? 7 : 11) - n, false, face.faceType).bg};stroke:var(--rule-strong);stroke-width:1"/>`).join("");
      /* 短い向きへ回す（12時をまたいでも 1周しない） */
      turn += ((((st.hour * 30 - turn) % 360) + 540) % 360) - 180;
      needle.style.transform = `rotate(${turn}deg)`;
      needle.style.opacity = calm ? ".3" : "1";
      const len = Math.hypot(w.driftXCm, w.driftYCm) * k, cut = len > FACE_R ? FACE_R / len : 1, x = f1(w.driftXCm * k * cut), y = f1(-w.driftYCm * k * cut);
      dot.style.transform = `translate(${x}px,${y}px)`;
      line.setAttribute("x2", x);
      line.setAttribute("y2", y);
      dial.querySelectorAll("[data-h]").forEach((t) => t.classList.toggle("on", !calm && +t.dataset.h === st.hour));
      dial.setAttribute("aria-valuenow", String(st.hour));
      dial.setAttribute("aria-valuetext", calm ? "無風" : hourText(st.hour));
      range.value = String(st.speed);
      q('[data-testid="wind-speed-value"]').textContent = speedText(st.speed);
      q('[data-step="-0.5"]').disabled = st.speed <= 0;
      q('[data-step="0.5"]').disabled = st.speed >= maxV;
      ovl.querySelectorAll("[data-dist]").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.dist === st.dist)));
      if (reset) reset.disabled = !moved;
      q('[data-testid="wind-context"]').textContent = `${distanceLabel(st.dist)}・${faceLabel(face)}・${setup ? setup.name : "セッティングなし"}。${rec.any ? `${day}の風: ${rec.text}。` : sess ? `${day}には風の記録がないので、仮の風から始めています。` : "仮の風から始めています。"}`;
      /* 出どころ: 風を動かしたら予測もサイトも「試算中」。記録の風のままなら、履歴で合わせたか、入力値だけの計算かを出す */
      const trial = !asRecorded || st.dist !== dist0;
      const estClick = [w.clickTextX, w.clickTextY].some((t) => t.includes("履歴推定"));
      const measuredClick = !!setup && !!(num(setup.calibV70) && num(setup.calibH70));
      /* サイトは 0.1mm・0.1 クリックより細かくは動かせないので、それより小さい量は「そのまま」 */
      const click = (v, t) => {
        const m = /^(.)へ([\d.]+)(.*)$/.exec(t) || [], n = +(m[2] || 0);
        return Math.abs(v) < 0.05 || n < 0.05 ? "そのまま" : esc(`${m[1]}へ ${n.toFixed(1)}${m[3].replace("（履歴推定）", "")}`);
      };
      const mark = setup ? sightAt(setup, marks, st.dist) : null;
      const block = (id, title, kind, body) => `<section class="windReadout" data-testid="wind-read-${id}"><div class="windReadoutH"><h4>${title}</h4>${badge(kind)}</div>${body}</section>`;
      out.innerHTML = block("wind", "風向・風速", asRecorded ? "rec" : "trial", `<p class="windBig"><b>${calm ? "無風" : hourText(st.hour)}</b><span>${speedText(st.speed)}</span></p>${rec.any && !asRecorded ? `<p class="basis">記録は ${esc(rec.text)} です。</p>` : ""}`)
        + block("drift", "当たる所の予測", trial ? "trial" : c.winds ? "hist" : "assumed", `${lrow("左右", sideCm(w.driftXCm, "右", "左"))}${lrow("上下", sideCm(w.driftYCm, "上", "下"))}<p class="basis">矢が届くまで ${w.flightTimeSec.toFixed(1)}秒。${cut < 1 ? "的の外まで流れる計算なので、図では端に止めています。" : ""}${c.winds ? `このセッティングで風のあった練習 ${c.winds}回の流れ方に合わせています。` : setup ? "弓と矢の入力値から計算しています。" : "よくある矢の値で計算しています。"}</p>`)
        + block("sight", "サイト調整目安", trial ? "trial" : c.winds || estClick ? "hist" : "assumed", `${lrow("左右", click(w.driftXCm, w.clickTextX), "adj")}${lrow("上下", click(w.driftYCm, w.clickTextY), "adj")}<p class="basis">${estClick ? "1目盛りで動く量は、これまでの練習から出しています。" : measuredClick ? "1クリックで動く量は、登録した値を使っています。" : "1クリックで動く量を登録すると、クリック数で出ます。"}${mark ? `${esc(distanceLabel(st.dist))} のサイトは 上下 ${esc(mark.v)}（${mark.note}）。` : ""}</p>`);
      clearTimeout(said);
      said = setTimeout(() => { const el = q('[role="status"]'); if (el) el.textContent = `${calm ? "無風" : `${hourText(st.hour)} ${speedText(st.speed)}`}。矢は 左右 ${plain(sideCm(w.driftXCm, "右", "左"))}、上下 ${plain(sideCm(w.driftYCm, "上", "下"))}`; }, 500);
    };
    const queue = () => { if (!raf) raf = requestAnimationFrame(paint); };
    const setHour = (h) => { if (h !== st.hour) { st.hour = h; nativePulse("light"); queue(); } };
    const setSpeed = (v) => { st.speed = clamp(Math.round(v * 10) / 10, 0, maxV); queue(); };
    const point = (e) => { const r = dial.getBoundingClientRect(); return { x: e.clientX - r.left - r.width / 2, y: e.clientY - r.top - r.height / 2, half: r.width / 2 }; };
    const pick = (p) => { if (Math.hypot(p.x, p.y) >= 12) setHour(((Math.round((Math.atan2(p.x, -p.y) * 6) / Math.PI) + 12) % 12) || 12); };
    /* 外側の数字の輪をつかんだときだけ回す。的の図に触れても風は変わらない */
    dial.onpointerdown = (e) => {
      const p = point(e);
      if (Math.hypot(p.x, p.y) < p.half * 0.5) return;
      dial.setPointerCapture(e.pointerId);
      pick(p);
    };
    dial.onpointermove = (e) => { if (dial.hasPointerCapture(e.pointerId)) pick(point(e)); };
    dial.onkeydown = (e) => {
      const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
      if (!d) return;
      e.preventDefault();
      setHour(((st.hour + d + 11) % 12) + 1);
    };
    range.oninput = () => setSpeed(+range.value);
    ovl.querySelectorAll("[data-step]").forEach((b) => (b.onclick = () => { nativePulse("light"); setSpeed(st.speed + +b.dataset.step); }));
    ovl.querySelectorAll("[data-dist]").forEach((b) => (b.onclick = () => { st.dist = +b.dataset.dist; nativePulse("light"); queue(); }));
    if (reset) reset.onclick = () => { Object.assign(st, start); nativePulse("light"); paint(); dial.focus({ preventScroll: true }); };
    const close = () => {
      cancelAnimationFrame(raf);
      clearTimeout(said);
      closeModal(ovl);
      /* 分析の「距離とサイト」が出ていれば、試した距離に合わせる */
      if (setup && mem.distFor === setup.id && Number.isInteger(st.dist)) { mem.dist = st.dist; repaintAll(); }
    };
    q("#wlClose").onclick = close;
    if (q("#wlSight")) q("#wlSight").onclick = () => { close(); ui.sightSel = { setupId: setup.id, dist: st.dist }; showView("sight"); };
    paint();
    return ovl;
  }

  /* ---------- 分析の中の入口 ---------- */
  function mountWind(side, sess) {
    const setup = setupOf(sess), dist = +sess.dist > 0 ? +sess.dist : 0, rec = recordedWind(sess), posed = sessionHasPos(sess);
    const face = { faceD: +sess.faceD || 122, faceType: sess.faceType || "single" };
    const sec = section("analysis-wind", "風とサイト", `${esc(distanceLabel(sess.dist))}・${esc(setup ? setup.name : "セッティングなし")}`, `<div class="windLaunchCard" data-testid="wind-card"></div>`);
    side.append(sec);
    let rows = "";
    if (rec.full && dist) {
      const c = { setup, ...windCalibration(setup, sess) }, w = drift(c, dist, face, rec.hour || 3, rec.speed);
      rows = lrow("当たる所の予測", `${[Math.abs(w.driftXCm) >= 0.05 ? plain(sideCm(w.driftXCm, "右", "左")) : "", Math.abs(w.driftYCm) >= 0.05 ? plain(sideCm(w.driftYCm, "上", "下")) : ""].filter(Boolean).join("・") || "流されません"} ${badge(c.winds ? "hist" : "assumed")}`);
    }
    sec.querySelector(".windLaunchCard").innerHTML = `${posed ? "" : `<p class="basis" data-testid="wind-coordless"><span class="pill">位置データなし</span> 点数だけの記録なので、矢の位置はありません。風とサイトは、この練習の条件で見られます。</p>`}
      ${lrow("風の記録", rec.any ? `${esc(rec.text)} ${badge("rec")}` : "この練習にはありません")}${rows}
      <p class="basis">この練習の条件を使用: ${esc(distanceLabel(sess.dist))}・${esc(faceLabel(sess))}・${esc(setup ? setup.name : "セッティングなし")}。</p>
      <button type="button" class="btn sec" data-testid="wind-open" aria-haspopup="dialog">風を試す</button>`;
    sec.querySelector('[data-testid="wind-open"]').onclick = () => openWindLab({ sess });
  }
  function mountSight(side, sess) {
    const setup = setupOf(sess);
    if (!setup) {
      side.append(section("analysis-sight-curve", "距離とサイト", "セッティングなし", `<p class="basis">この練習はセッティングとつながっていないので、サイトの記録は出せません。</p>`));
      return;
    }
    const marks = marksOf(setup);
    if (marks.length < 2) {
      side.append(section("analysis-sight-curve", "距離とサイト", esc(setup.name), `<p class="basis">上下を数値で記録した距離が 2つになると、あいだの距離のサイトを読めます（いま ${marks.length}つ）。</p>`));
      return;
    }
    const curve = engine().computeSightCurve(setup, marks);
    if (mem.distFor !== setup.id) { mem.distFor = setup.id; mem.dist = Math.round(+sess.dist || 50); }
    const D0 = Math.floor(Math.min(10, curve.minDistM)), D1 = Math.ceil(Math.max(90, curve.maxDistM));
    const sec = section("analysis-sight-curve", "距離とサイト", esc(setup.name), `<div class="vernier"><div class="vOut" aria-live="polite" data-testid="sight-curve-out"></div><div class="sxChart" id="vChart" style="touch-action:pan-y"></div>
      <label class="sxRange"><span>距離</span><b id="vD"></b><input type="range" id="vR" min="${D0}" max="${D1}" step="1" data-testid="sight-curve-range"></label></div>
      <button type="button" class="btn sec" data-testid="sight-curve-wind" aria-haspopup="dialog"></button>
      <p class="basis">丸は記録した距離です。記録した値をなめらかにつないで読んでいます。記録の外側の距離は粗い目安なので、打って確かめてください。</p>`);
    side.append(sec);
    const range = sec.querySelector("#vR"), chart = sec.querySelector("#vChart"), windBtn = sec.querySelector('[data-testid="sight-curve-wind"]');
    const ms = marks.map((m) => +m.dist), near = Math.min(...ms), far = Math.max(...ms), L = 40;
    const paint = () => {
      mem.dist = clamp(mem.dist, D0, D1);
      const d = mem.dist, r = curve.interpolate(d), w = Math.max(220, chart.clientWidth), h = 190, B = 26, T = 12;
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
      range.value = String(d);
      windBtn.textContent = `${d}m で風を試す`;
      sec.querySelector("#vD").textContent = `${d} m`;
      sec.querySelector(".vOut").innerHTML = `<div><span class="k">上下</span><b>${r.mark.toFixed(2)}</b></div><div><span class="k">1m あたり</span><b>${kit() ? kit().signed(r.slopePerMeter, 3) : r.slopePerMeter.toFixed(3)}</b></div>
        <div><span class="k">確かさ</span><b class="${exact ? "ok" : inside ? "" : "warn"}">${exact ? "実測" : inside ? "記録の間" : "粗い目安"}</b></div>`;
    };
    range.oninput = () => { mem.dist = +range.value; paint(); };
    /* 曲線の上をなぞっても距離を選べる */
    const drag = (e) => {
      const r = chart.getBoundingClientRect();
      mem.dist = Math.round(D0 + ((e.clientX - r.left - L) / (r.width - L - 12)) * (D1 - D0));
      paint();
    };
    chart.onpointerdown = (e) => { chart.setPointerCapture(e.pointerId); drag(e); };
    chart.onpointermove = (e) => { if (chart.hasPointerCapture(e.pointerId)) drag(e); };
    windBtn.onclick = () => openWindLab({ sess, dist: mem.dist });
    live(chart, paint);
  }

  /* グルーピングのタブ。いま選んでいる練習は選ぶ欄から読む。点数だけの記録のとき、50 は練習を渡してこない。
     そこで最新の練習を代わりに使うと、別の練習の風とサイトがその練習のもののように見えてしまう */
  function mountImpact(root, o, safe) {
    const pick = root.querySelector("#anImpact"), sess = o.sess || (pick && db.sessions.find((s) => s && s.id === pick.value)) || null;
    if (!sess) return;
    const desk = deskGrid(root, []);
    if (!desk) return;
    if (o.sess) safe(() => mountPlate(root, sess));
    const link = root.querySelector("#anToSight"), linkSec = link && link.closest("section");
    safe(() => mountWind(desk.side, sess));
    safe(() => mountSight(desk.side, sess));
    if (linkSec) desk.side.append(linkSec);
    /* 数字の欄は、広い画面では右の段の先頭（的の図のとなり）、狭い画面では的の図のすぐ下 */
    const figures = root.querySelector('[data-testid="analysis-impact"]');
    if (!figures) return;
    const mark = document.createComment("");
    figures.before(mark);
    const wide = window.matchMedia("(min-width:900px)");
    let inSide = false;
    live(figures, () => {
      if (wide.matches === inSide) return;
      inSide = wide.matches;
      if (inSide) desk.side.prepend(figures); else mark.after(figures);
    });
  }
  const SIDE_FROM = {
    score: ["analysis-score-dist", "analysis-wind-split", "analysis-conditions", "analysis-monthly"],
    form: ["analysis-reasons"],
  };
  function mount(root, o) {
    if (!root || !engine()) return;
    repaint = [];
    /* 追加の図のどれかで問題が起きても、これまでの分析の表示は止めない */
    const safe = (fn) => { try { fn(); } catch (e) { console.warn("analysis extra failed", e); } };
    if (o.tab === "impact") { safe(() => mountImpact(root, o, safe)); return; }
    if (SIDE_FROM[o.tab]) safe(() => deskGrid(root, SIDE_FROM[o.tab].map((id) => `[data-testid="${id}"]`)));
    if (o.tab === "score") safe(() => mountFatigue(root, o));
  }
  return Object.freeze({ mount, openWindLab });
})();
