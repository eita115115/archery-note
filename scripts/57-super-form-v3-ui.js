"use strict";
/* Archery Note v2: 射型の結果・動画の確認・撮影の画面に足す図。
   計算は FormV3（44-form-v3-core.js）と FormV2（44-form-record.js）が行う。
   動きの線は、撮った直後のメモリの中の点の列（S.buffer）から測れた射だけを出す。保存した記録には点の列が無いので、
   値から補った線は出さず、出せない理由を書く。ここで作ったものは保存しない */
const SuperFormV3UI = (() => {
  const engine = () => (typeof FormV3 !== "undefined" && FormV3 ? FormV3 : null);
  const f1 = (v) => (Number.isFinite(v) ? +v.toFixed(2) : 0);
  const sec1 = (ms) => (Number.isFinite(ms) ? `${(ms / 1000).toFixed(1)}秒` : "—");
  const GAP_MAX = 3; // 続けて欠けてよい点の数。ここまではエンジンが前後の実測からつなぎ、超えると見本の形で埋める
  const NEED = ["bWr", "dWr", "dEl", "bSh", "dSh", "bHip", "dHip"];
  const states = new WeakMap(); // 記録 → 選んでいる 2 射と、組み立てた線
  function stateFor(S) {
    const rec = S.record;
    let st = states.get(rec);
    if (!st) states.set(rec, (st = { a: 0, b: 1, phase: "ps", t: 0, key: "drawLen", env: undefined, pack: undefined }));
    return st;
  }
  function tracePack(S, st) {
    if (st.pack === undefined) st.pack = S.buffer && !S.stored && S.buffer.n > 30 ? { ...S.buffer.pack(S.hand), handedness: S.hand, frame: S.buffer.frame } : null;
    return st.pack;
  }
  function sectionEl(testid, title, aside) {
    const el = document.createElement("section");
    el.className = "vsec sxSec";
    el.dataset.testid = testid;
    el.innerHTML = `<div class="vsecH"><h2>${title}</h2><span class="aside">${aside}</span></div><div class="body"></div>`;
    return el;
  }

  /* ---------- 結果: 3 つの図 ---------- */
  function mountResult(S) {
    const model = FormV2.read(S.record), rows = model.compared;
    if (!rows.length || !engine()) return;
    const st = stateFor(S);
    if (st.b >= rows.length) st.b = rows.length - 1;
    const after = S.root.querySelector('[data-testid="form-v2-overlay"]') || S.root.querySelector('[data-testid="form-v2-diff"]');
    if (!after) return;
    const safe = (fn) => { try { return fn(); } catch (e) { console.warn("form extra failed", e); return null; } };
    const parts = [safe(() => scopeSection(S, st, model)), safe(() => phaseSection(S, model)), rows.length > 1 ? safe(() => compareSection(S, st, model)) : null].filter(Boolean);
    after.after(...parts);
    /* 広い画面で 2 段に並べるための入れ物。狭い画面では display:contents で、並びも見た目も変わらない */
    const secs = [...S.root.children].filter((el) => el.classList.contains("vsec"));
    if (secs.length > 1 && !secs.some((el, i) => i && el.previousElementSibling !== secs[i - 1])) {
      const cols = document.createElement("div");
      cols.className = "fv2Cols";
      secs[0].before(cols);
      cols.append(...secs);
    }
  }

  /* ---- リリースに合わせた動きの線 ---- */
  const TRACES = [["drawLen", "引き尺"], ["bowArmY", "押し手の高さ"], ["drawElbowY", "引き手の肘"]];
  /* 線の両端が実測で、途中の抜けがどれも短い射だけ true。測れたかどうかの条件は 44 の capture().at と同じ */
  function tracedShot(pack, tRelMs, p) {
    const { t, pts, n } = pack;
    const seen = (i) => NEED.every((r) => Number.isFinite(pts[r].x[i]) && Number.isFinite(pts[r].y[i]) && !(pts[r].v[i] < 0.3));
    let i = 0, count = 0, gap = GAP_MAX; // 最初の点が欠けていたら、その場で上限を超える
    for (const rel of tRelMs) {
      const at = p.tReleaseMs + rel;
      while (i < n - 1 && t[i + 1] <= at) i++;
      const ok = at >= t[0] && at <= t[n - 1] && seen(i) && (t[i] === at || (t[i + 1] - t[i] <= 200 && seen(i + 1)));
      if (ok) { gap = 0; count++; } else if (++gap > GAP_MAX) return false;
    }
    return gap === 0 && count === p.summary.measuredSamples;
  }
  function measuredEnvelope(S, st) {
    if (st.env !== undefined) return st.env;
    const pack = tracePack(S, st);
    if (!pack) return (st.env = null);
    const all = engine().buildSessionEnvelope(S.record, pack);
    const shots = all.shots.filter((p) => p.summary && tracedShot(pack, all.tRelMs, p));
    /* まん中の線と帯は、映像から測れた射だけで出し直す */
    const band = (key, q) => all.tRelMs.map((_, i) => FormV2.quantile(shots.map((p) => p.series[key][i]), q));
    return (st.env = shots.length ? { t: all.tRelMs, shots, band, total: all.shots.length } : null);
  }
  function scopeSection(S, st, model) {
    const env = measuredEnvelope(S, st);
    const el = sectionEl("form-v3-scope", "リリース前後の動き", env ? `${env.shots.length}射を重ねた線` : "");
    const body = el.querySelector(".body");
    if (!env) {
      body.innerHTML = `<p class="basis" data-testid="form-v3-scope-empty">${S.stored ? "動きの線は、撮った直後の結果の画面だけで見られます。保存する記録には、時間と姿勢の数値だけが残ります。" : "リリースの前 2.5 秒から後 0.8 秒までを通して読み取れた射がないので、動きの線は出せません。"}</p>`;
      return el;
    }
    body.innerHTML = `<div class="fv2SegRow">${formV2SegHtml("trace", st.key, TRACES)}</div><div class="scope" data-testid="form-v3-scope-chart"></div>
      <label class="sxRange"><span>時刻</span><b class="scopeT"></b><input type="range" min="-2500" max="800" step="50" value="${st.t}" data-testid="form-v3-scrub" aria-label="リリースからの時刻"></label>
      <div class="scopeRead" aria-live="off"></div>
      <div class="sxLegend"><span><i class="lMed"></i>まん中の値</span><span><i class="lBand"></i>半分の射が入る幅</span><span><i class="lRel"></i>リリース</span></div>
      <p class="basis">肩のまん中からの高さと、両手の間隔です（胴の長さに対する割合）。${env.shots.length < env.total ? `通して読み取れた ${env.shots.length}射（${env.total}射中）だけを重ねています。` : ""}${env.shots.some((p) => p.summary.measuredSamples < env.t.length) ? "ごく短い抜けは、前後の動きからつないでいます。" : ""}良し悪しではなく、毎回同じ線になるかを見る図です。</p>`;
    const range = body.querySelector("input"), chart = body.querySelector(".scope");
    const paint = () => {
      const w = formV2W(), h = 196, T = 12, B = 26, key = st.key;
      const X = (t) => ((t + 2500) / 3300) * w;
      const mid = env.band(key, 0.5), lo = env.band(key, 0.25), hi = env.band(key, 0.75);
      const flat = env.shots.flatMap((p) => p.series[key]).filter(Number.isFinite);
      const min = Math.min(...flat), max = Math.max(...flat), pad = (max - min) * 0.06 || 0.05;
      const Y = (v) => T + (h - T - B) * (1 - (v - min + pad) / (max - min + 2 * pad));
      const pts = (a) => a.map((v, i) => `${f1(X(env.t[i]))},${f1(Y(v))}`);
      const i = Math.round((st.t + 2500) / 50);
      chart.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${TRACES.find((x) => x[0] === key)[1]}の動き。横軸はリリースからの秒">
        ${[-2, -1.5, -1, -0.5, 0, 0.5].map((s) => `<line class="grid" x1="${f1(X(s * 1000))}" x2="${f1(X(s * 1000))}" y1="${T}" y2="${h - B}"/>${s % 1 === 0 || s === 0.5 ? `<text x="${f1(X(s * 1000))}" y="${h - 7}">${s > 0 ? "+" : s < 0 ? "−" : ""}${Math.abs(s)}${s ? "" : "秒"}</text>` : ""}`).join("")}
        <polygon class="band" points="${pts(hi).concat(pts(lo).reverse()).join(" ")}"/>
        ${env.shots.map((p) => `<polyline class="shot" points="${pts(p.series[key]).join(" ")}"/>`).join("")}
        <polyline class="med" points="${pts(mid).join(" ")}"/>
        <line class="rel" x1="${f1(X(0))}" x2="${f1(X(0))}" y1="0" y2="${h - B + 6}"/>
        <line class="cur" x1="${f1(X(st.t))}" x2="${f1(X(st.t))}" y1="${T}" y2="${h - B}"/><circle class="now" cx="${f1(X(st.t))}" cy="${f1(Y(mid[i]))}" r="5"/></svg>`;
      const hold = FormV2.median(model.compared.map((e) => e.vals.holdMs));
      const where = st.t > 0 ? "リリースのあと" : st.t === 0 ? "リリース" : Number.isFinite(hold) && -st.t > hold ? "引き" : "フルドロー";
      body.querySelector(".scopeT").textContent = `${st.t > 0 ? "+" : st.t < 0 ? "−" : ""}${(Math.abs(st.t) / 1000).toFixed(2)}秒`;
      body.querySelector(".scopeRead").innerHTML = `<span>${where}</span><span>まん中 <b>${(mid[i] * 100).toFixed(1)}%</b></span><span>幅 <b>${((hi[i] - lo[i]) * 100).toFixed(1)}%</b></span>`;
    };
    const drag = (e) => {
      const r = chart.getBoundingClientRect();
      st.t = clamp(Math.round((((e.clientX - r.left) / r.width) * 3300 - 2500) / 50) * 50, -2500, 800);
      range.value = String(st.t);
      paint();
    };
    chart.onpointerdown = (e) => { chart.setPointerCapture(e.pointerId); drag(e); };
    chart.onpointermove = (e) => { if (chart.hasPointerCapture(e.pointerId)) drag(e); };
    range.oninput = () => { st.t = +range.value; paint(); };
    body.querySelectorAll('[data-seg="trace"] button').forEach((b) => (b.onclick = () => {
      st.key = b.dataset.val;
      body.querySelectorAll('[data-seg="trace"] button').forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      paint();
    }));
    paint();
    return el;
  }

  /* ---- 1 射ごとの時間の内訳 ---- */
  function phaseSection(S, model) {
    const rows = model.compared, cmp = FormV2.compare(model, FormAnalyze);
    const el = sectionEl("form-v3-phases", "時間の内訳", "リリースでそろえた帯");
    const get = (e, k) => (Number.isFinite(e.vals[k]) ? Math.max(0, e.vals[k]) : 0);
    const before = Math.max(1000, ...rows.map((e) => get(e, "drawMs") + get(e, "holdMs"))), after = Math.max(300, ...rows.map((e) => get(e, "followMs")));
    const pct = (ms) => f1((ms / (before + after)) * 100);
    const flagged = (i, k) => cmp.flags.some((f) => f.row === i && f.key === k);
    el.querySelector(".body").innerHTML = `<div class="phaseKey"><span><i class="draw"></i>引き</span><span><i class="hold"></i>フルドロー</span><span><i class="follow"></i>フォロースルー</span></div>
      <div class="phaseRows">${rows.map((e, i) => {
        const d = get(e, "drawMs"), h = get(e, "holdMs"), f = get(e, "followMs");
        const odd = ["drawMs", "holdMs", "followMs"].filter((k) => flagged(i, k));
        return `<div class="phaseRow"><span class="no">${e.n}</span><div><div class="phaseBar" style="--rel:${pct(before)}%"><i class="draw" style="left:${pct(before - h - d)}%;width:${pct(d)}%"></i><i class="hold" style="left:${pct(before - h)}%;width:${pct(h)}%"></i><i class="follow" style="left:${pct(before)}%;width:${pct(f)}%"></i></div>
          <div class="phaseVals"><span${odd.includes("drawMs") ? ' class="odd"' : ""}>${sec1(e.vals.drawMs)}</span><span${odd.includes("holdMs") ? ' class="odd"' : ""}>${sec1(e.vals.holdMs)}</span><span${odd.includes("followMs") ? ' class="odd"' : ""}>${sec1(e.vals.followMs)}</span>${odd.length ? `<em>ほかと違った時間</em>` : ""}</div></div></div>`;
      }).join("")}</div><p class="basis">引きとフルドローの境目がアンカー、フルドローの終わりがリリースです。「—」は測れなかった時間です。</p>`;
    return el;
  }

  /* ---- 2 射の重ね合わせ ---- */
  const JOINT_AT = { nose: 0, bSh: 1, dSh: 2, bEl: 3, dEl: 4, bWr: 5, dWr: 6, bHip: 7, dHip: 8 };
  const hasJoint = (e, joint) => { const p = Array.isArray(e.ps) ? e.ps : [], i = JOINT_AT[joint] * 2; return Number.isFinite(p[i]) && Number.isFinite(p[i + 1]); };
  function compareSection(S, st, model) {
    const rows = model.compared, el = sectionEl("form-v3-compare", "2射を重ねる", "フルドローの姿");
    const body = el.querySelector(".body"), height = formV2Height();
    const opts = (cur) => rows.map((e, i) => `<option value="${i}"${i === cur ? " selected" : ""}>${e.n}射目</option>`).join("");
    const paint = () => {
      const a = rows[st.a], b = rows[st.b];
      const c = engine().compareTwoShots({ ...S.record, heightCm: height || undefined }, st.a, st.b);
      /* 点が両方の射で読み取れている所だけを使う（エンジンが補った点は出さない） */
      const ok = (j) => hasJoint(a, j) && hasJoint(b, j);
      const deltas = c.jointDeltas.filter((d) => ok(d.joint)).sort((x, y) => y.distTorso - x.distTorso);
      const w = formV2W(), h = Math.round(w * 0.78), pad = 16;
      const pts = [];
      for (const [pose, e] of [[c.poseA, a], [c.poseB, b]]) {
        for (const j of Object.keys(pose.joints || {})) {
          if (!hasJoint(e, j)) continue;
          const pt = pose.joints[j];
          if (!pt || !Number.isFinite(pt.x) || !Number.isFinite(pt.y)) continue;
          const r = j === "nose" ? 0.16 : 0.04;
          pts.push([pt.x - r, pt.y - r], [pt.x + r, pt.y + r]);
        }
      }
      let minX = -1, maxX = 1.6, minY = -1.1, maxY = 0.7;
      if (pts.length) {
        minX = Math.min(...pts.map((q) => q[0]));
        maxX = Math.max(...pts.map((q) => q[0]));
        minY = Math.min(...pts.map((q) => q[1]));
        maxY = Math.max(...pts.map((q) => q[1]));
      }
      const spanX = Math.max(0.4, maxX - minX), spanY = Math.max(0.4, maxY - minY);
      const s = Math.min((w - pad * 2) / spanX, (h - pad * 2) / spanY);
      const ox = w / 2 - ((minX + maxX) / 2) * s;
      const oy = h / 2 + ((minY + maxY) / 2) * s;
      const P = (p) => [f1(ox + p.x * s), f1(oy - p.y * s)];
      const bones = (pose, e, cls) => pose.segments.filter(([p, q]) => p !== "nose" && hasJoint(e, p) && hasJoint(e, q)).map(([p, q]) => { const u = P(pose.joints[p]), v = P(pose.joints[q]); return `<line class="${cls}" x1="${u[0]}" y1="${u[1]}" x2="${v[0]}" y2="${v[1]}"/>`; }).join("");
      const head = (pose, e, cls) => { if (!hasJoint(e, "nose")) return ""; const p = P(pose.joints.nose); return `<circle class="${cls}" cx="${p[0]}" cy="${p[1]}" r="${f1(0.15 * s)}"/>`; };
      const level = (d) => (d.distTorso >= 0.1 ? "far" : d.distTorso >= 0.05 ? "mid" : "near");
      const vec = deltas.map((d) => { const u = P(c.poseA.joints[d.joint]), v = P(c.poseB.joints[d.joint]); return `<line class="vec ${level(d)}" x1="${u[0]}" y1="${u[1]}" x2="${v[0]}" y2="${v[1]}"/><circle class="jt ${level(d)}" cx="${v[0]}" cy="${v[1]}" r="4"/>`; }).join("");
      const keys = FormV2.keysFor(S.record);
      const cmp = FormV2.compare(model, FormAnalyze);
      const pills = keys.map((k) => {
        const ref = cmp.feat[k] ? cmp.feat[k].median : NaN, d = FormV2.shown(k, b.vals[k], ref) - FormV2.shown(k, a.vals[k], ref);
        return Number.isFinite(d) ? `<div><span>${esc(FormV2.META[k].name)}</span><b>${FormV2.fmt(k, d, { sign: true })}</b></div>` : "";
      }).join("");
      const dirText = (d) => [Math.abs(d.dx) >= 0.005 ? (d.dx > 0 ? "弓の側" : "引き手の側") : "", Math.abs(d.dy) >= 0.005 ? (d.dy > 0 ? "上" : "下") : ""].filter(Boolean).join("・") || "同じ";
      body.innerHTML = `<div class="abPick"><label class="a"><span>A</span><select class="pick" data-k="a" data-testid="form-v3-a" aria-label="A の射">${opts(st.a)}</select></label><label class="b"><span>B</span><select class="pick" data-k="b" data-testid="form-v3-b" aria-label="B の射">${opts(st.b)}</select></label></div>
        ${st.a === st.b ? `<p class="basis">A と B に別の射を選ぶと、違いが出ます。</p>` : deltas.length ? `<div class="abFig"><svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${a.n}射目と ${b.n}射目の姿の重ね図">${bones(c.poseA, a, "boneA")}${head(c.poseA, a, "boneA")}${bones(c.poseB, b, "boneB")}${head(c.poseB, b, "boneB")}${vec}</svg></div>
        <div class="sxLegend"><span><i class="lA"></i>A ${a.n}射目</span><span><i class="lB"></i>B ${b.n}射目</span></div>
        <div class="abTbl" role="table" aria-label="点ごとの違い"><div class="h" role="row"><span role="columnheader">違いの大きい所</span><span role="columnheader">B の向き</span><span role="columnheader">${height ? "約 cm" : "胴の %"}</span></div>${deltas.slice(0, 6).map((d) => `<div role="row"><span role="cell"><i class="${level(d)}"></i>${esc(d.label)}</span><span role="cell">${dirText(d)}</span><b role="cell">${height ? d.estCm.toFixed(1) : (d.distTorso * 100).toFixed(1)}</b></div>`).join("")}</div>` : `<p class="basis">この 2射は、姿の点が読み取れていないので重ねられません。</p>`}
        ${st.a !== st.b && pills ? `<div class="abPills" aria-label="B と A の差">${pills}</div><p class="basis">数字は B から A を引いた差です。両肩のまん中を合わせて重ねています。2〜3cm より細かい違いは、カメラでは見分けられません。</p>` : ""}`;
      body.querySelectorAll("select").forEach((sel) => (sel.onchange = () => {
        st[sel.dataset.k] = +sel.value;
        paint();
        body.querySelector(`select[data-k="${sel.dataset.k}"]`).focus({ preventScroll: true });
      }));
    };
    paint();
    return el;
  }

  /* ---------- 撮影の画面 ---------- */
  function mountCapture(S) {
    const box = S.root.querySelector("#fv2Thumb");
    if (!box) return;
    const hud = document.createElement("div");
    hud.className = "camHud";
    hud.innerHTML = `<i class="c tl"></i><i class="c tr"></i><i class="c bl"></i><i class="c br"></i><div class="lvl"><i></i></div><div class="tele"><span class="fps"></span><span class="deg"></span></div>`;
    box.append(hud);
  }
  /* 肩の線の傾き（画面の水平から）。両肩が見えているときだけ出す */
  function captureTick(S, rel, lms) {
    const hud = S.root.querySelector(".camHud");
    if (!hud) return;
    const v = S.video, a = lms && lms[11], b = lms && lms[12];
    let deg = NaN;
    if (a && b && v.videoWidth) {
      const dx = (a.x - b.x) * v.videoWidth, dy = (a.y - b.y) * v.videoHeight;
      if (Math.hypot(dx, dy) > v.videoWidth * 0.03) deg = (Math.atan2(-dy, dx) * 180) / Math.PI;
      if (deg > 90) deg -= 180;
      if (deg < -90) deg += 180;
    }
    const has = Number.isFinite(deg);
    hud.classList.toggle("is-level", has && Math.abs(deg) <= 3);
    hud.classList.toggle("no-pose", !has);
    hud.querySelector(".lvl i").style.transform = `rotate(${has ? f1(-clamp(deg, -45, 45)) : 0}deg)`;
    hud.querySelector(".fps").textContent = S.fps ? `毎秒${Math.round(S.fps)}コマ` : "";
    hud.querySelector(".deg").textContent = has ? (Math.abs(deg) <= 3 ? "肩 水平" : "肩 傾き") : "肩 —";
  }

  /* ---------- 動画で確かめる画面 ---------- */
  const review = new WeakMap();
  function mountReview(S, api) {
    const scrub = S.root.querySelector(".fv2Scrub");
    if (!scrub || !S.review) return;
    const el = document.createElement("div");
    el.className = "revPhase";
    el.dataset.testid = "form-v3-review-phase";
    el.innerHTML = `<div class="revRead"><b class="t"></b><span class="w"></span></div><div class="phaseBar"><i class="draw"></i><i class="hold"></i><i class="follow"></i><i class="rel"></i><i class="head"></i></div>`;
    scrub.after(el);
    const events = S.records.flatMap((r) => FormV2.read(r).events).filter((e) => e.kind === "shot");
    review.set(S, { el, events, cur: null });
    const bar = el.querySelector(".phaseBar");
    const jump = (e) => {
      const st = review.get(S);
      if (!st || !st.cur) return;
      const r = bar.getBoundingClientRect();
      S.review.video.pause();
      api.seek(st.cur.fromMs + clamp((e.clientX - r.left) / r.width, 0, 1) * (st.cur.toMs - st.cur.fromMs));
    };
    bar.onpointerdown = (e) => { bar.setPointerCapture(e.pointerId); jump(e); };
    bar.onpointermove = (e) => { if (bar.hasPointerCapture(e.pointerId)) jump(e); };
  }
  function reviewTick(S) {
    const st = review.get(S), R = S.review;
    if (!st || !R || !st.el.isConnected) return;
    const shot = R.shots.find((x) => x.kind === "shot" && R.pos >= x.fromMs && R.pos <= x.toMs) || null;
    st.cur = shot;
    st.el.classList.toggle("is-off", !shot);
    const t = st.el.querySelector(".t"), w = st.el.querySelector(".w");
    if (!shot) { t.textContent = "—"; w.textContent = "射の番号を押すと、時間の内訳が出ます"; return; }
    const ev = st.events.find((e) => Math.abs(e.tS * 1000 - shot.tMs) < 1), hold = ((ev && ev.holdS) || 0) * 1000;
    const len = shot.toMs - shot.fromMs, pc = (ms) => `${f1(((ms - shot.fromMs) / len) * 100)}%`, bar = st.el.querySelector(".phaseBar");
    const put = (cls, a, b) => { const n = bar.querySelector("." + cls); n.style.left = pc(a); n.style.width = `${f1(((b - a) / len) * 100)}%`; };
    put("draw", shot.fromMs, shot.tMs - hold);
    put("hold", shot.tMs - hold, shot.tMs);
    put("follow", shot.tMs, shot.toMs);
    bar.querySelector(".rel").style.left = pc(shot.tMs);
    bar.querySelector(".head").style.left = pc(R.pos);
    const d = Math.round(R.pos - shot.tMs);
    t.textContent = `${d > 0 ? "+" : d < 0 ? "−" : ""}${(Math.abs(d) / 1000).toFixed(2)}秒`;
    w.textContent = d > 0 ? "リリースのあと" : d < -hold ? "引き" : "フルドロー";
  }

  return Object.freeze({ mountResult, mountCapture, captureTick, mountReview, reviewTick });
})();
