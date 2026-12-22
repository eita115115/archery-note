"use strict";
/* Archery Note v2: 射型の結果のスタジオ（動画・動き・時間・2射比較のタブ）と、動画の確認・撮影の画面に足す図。
   計算は FormV3（44-form-v3-core.js）と FormV2（44-form-record.js）が行う。
   動きの線は、撮った直後のメモリの中の点の列（S.buffer）から測れた射だけを出す。保存した記録には点の列が無いので、
   値から補った線は出さず、出せない理由を書く。ここで作ったものは保存しない */
const SuperFormV3UI = (() => {
  const engine = () => (typeof FormV3 !== "undefined" && FormV3 ? FormV3 : null);
  const f1 = (v) => (Number.isFinite(v) ? +v.toFixed(2) : 0);
  const sec1 = (ms) => (Number.isFinite(ms) ? `${(ms / 1000).toFixed(1)}秒` : "—");
  const GAP_MAX = 3; // 続けて欠けてよい点の数。ここまではエンジンが前後の実測からつなぎ、超えると見本の形で埋める
  const NEED = ["bWr", "dWr", "dEl", "bSh", "dSh", "bHip", "dHip"];
  /* 2 射の姿の違いを「違い」と呼ぶ下限。カメラで見分けられるのは 2〜3cm まで（docs/design/form-tracking-accuracy.md）。
     身長が分からないときは胴の長さの 5%（身長 170cm で約 2.4cm）で分ける。表・線・点の説明は、すべてこの 1 つの判定を使う */
  const FLOOR_CM = 2.5, FLOOR_TORSO = 0.05, FLOOR_TIME_MS = 200; // 時間は、始まりと終わりの時刻が ±0.1 秒ずつぶれるぶん
  const clearDiff = (d, height) => (height ? d.estCm >= FLOOR_CM : d.distTorso >= FLOOR_TORSO);
  const states = new WeakMap(); // 記録 → 開いているタブ、選んでいる 2 射、組み立てた線
  function stateFor(S) {
    const rec = S.record;
    let st = states.get(rec);
    if (!st) states.set(rec, (st = { tab: "", a: 0, b: 1, t: 0, key: "drawLen", env: undefined, pack: undefined }));
    return st;
  }
  function tracePack(S, st) {
    if (st.pack === undefined) st.pack = S.buffer && !S.stored && S.buffer.n > 30 ? { ...S.buffer.pack(S.hand), handedness: S.hand, frame: S.buffer.frame } : null;
    return st.pack;
  }

  /* ---------- 結果のスタジオ ---------- */
  const TAB_NAMES = { video: "動画", motion: "動き", time: "時間", compare: "2射比較" };
  /* role=tablist のボタン。左右の矢印キーでも切り替わる */
  function tabsHtml(ids, cur) {
    return `<div class="fv3Tabs seg" role="tablist" aria-label="射の見方">${ids.map((id) => `<button type="button" role="tab" id="fv3Tab-${id}" data-tab="${id}" data-testid="form-v3-tab-${id}" aria-controls="fv3Pane" aria-selected="${id === cur}" tabindex="${id === cur ? 0 : -1}">${TAB_NAMES[id]}</button>`).join("")}</div>`;
  }
  function bindTabs(root, pick) {
    const tabs = [...root.querySelectorAll('.fv3Tabs [role="tab"]')];
    tabs.forEach((b, i) => {
      b.onclick = () => pick(b.dataset.tab);
      b.onkeydown = (e) => {
        const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
        if (to === undefined) return;
        e.preventDefault();
        const next = tabs[(to + tabs.length) % tabs.length];
        next.focus();
        pick(next.dataset.tab);
      };
    });
  }
  /* 射を選ぶ帯。6 射までは番号のボタンを並べ、それより多い撮影（最大 36 射）は前後のボタンと一覧にして 1 段に収める */
  const STRIP_MAX = 6;
  function shotStripHtml(rows, cur, name, label) {
    const long = rows.length > STRIP_MAX, n = rows.length;
    const inner = long
      ? `<button type="button" class="quickChip" data-shot="${(cur + n - 1) % n}" data-go="prev" aria-label="前の射">‹</button><select class="inp" aria-label="${label}">${rows.map((e, i) => `<option value="${i}"${i === cur ? " selected" : ""}>${e.n}射目</option>`).join("")}</select><button type="button" class="quickChip" data-shot="${(cur + 1) % n}" data-go="next" aria-label="次の射">›</button>`
      : rows.map((e, i) => `<button type="button" class="quickChip" data-shot="${i}" data-go="${i}" aria-pressed="${i === cur}">${e.n}射</button>`).join("");
    return `<div class="fv3ShotStrip${long ? " is-long" : ""}" role="group" aria-label="${label}" data-strip="${name}" data-testid="form-v3-${name}" style="display:grid;gap:4px;grid-template-columns:${long ? "48px minmax(0,1fr) 48px" : "repeat(auto-fit,minmax(44px,1fr))"}">${inner}</div>`;
  }
  function bindStrip(body, name, pick) {
    const find = () => body.querySelector(`[data-strip="${name}"]`), strip = find();
    if (!strip) return;
    /* 描き直しでボタンごと入れ替わるので、押した部品へフォーカスを戻す */
    const go = (i, sel) => {
      nativePulse("light");
      pick(i);
      const again = find() && find().querySelector(sel);
      if (again) again.focus({ preventScroll: true });
    };
    strip.querySelectorAll("button").forEach((b) => (b.onclick = () => go(+b.dataset.shot, `[data-go="${b.dataset.go}"]`)));
    const list = strip.querySelector("select");
    if (list) list.onchange = () => go(+list.value, "select");
  }
  /* いま見ている射は、タブを替えても同じ（2射比較の B）。A と同じ射を選んだら、A を入れ替える */
  function pickShot(st, k, i) {
    const other = k === "a" ? "b" : "a";
    if (st[other] === i) st[other] = st[k];
    st[k] = i;
  }
  function mountResult(S) {
    const model = FormV2.read(S.record), rows = model.compared;
    if (!rows.length || !engine()) return;
    const st = stateFor(S);
    if (st.a >= rows.length) st.a = 0;
    if (st.b >= rows.length || (st.b === st.a && rows.length > 1)) st.b = st.a === rows.length - 1 ? 0 : rows.length - 1;
    const after = S.root.querySelector('[data-testid="form-v2-diff"]');
    if (!after) return;
    const ids = [formV2CanReview(S) ? "video" : "", "motion", "time", rows.length > 1 ? "compare" : ""].filter(Boolean);
    /* はじめに開くのは、中身のあるタブ。動きの線は撮った直後にしか無い */
    if (!ids.includes(st.tab)) st.tab = tracePack(S, st) ? "motion" : ids.includes("compare") ? "compare" : "time";
    const el = document.createElement("section");
    el.className = "vsec sxSec fv3Studio";
    el.dataset.testid = "form-v3-studio";
    el.innerHTML = `<div class="vsecH"><h2>射をくわしく見る</h2><span class="aside">${rows.length}射</span></div>${tabsHtml(ids, st.tab)}<div class="fv3Pane" id="fv3Pane" role="tabpanel"></div>`;
    after.after(el);
    const pane = el.querySelector(".fv3Pane"), draw = { video: videoPane, motion: motionPane, time: timePane, compare: comparePane };
    const show = () => {
      el.querySelectorAll('[role="tab"]').forEach((b) => {
        const on = b.dataset.tab === st.tab;
        b.setAttribute("aria-selected", String(on));
        b.tabIndex = on ? 0 : -1;
      });
      pane.setAttribute("aria-labelledby", `fv3Tab-${st.tab}`);
      pane.dataset.tab = st.tab;
      try { draw[st.tab](pane, S, st, model); } catch (e) {
        console.warn("form extra failed", e);
        pane.innerHTML = `<p class="basis">この図は出せませんでした。ほかの結果はそのまま見られます。</p>`;
      }
    };
    bindTabs(el, (id) => { if (id !== st.tab) { st.tab = id; nativePulse("light"); show(); } });
    /* 広い画面で 2 段に並べるための入れ物。狭い画面では display:contents で、並びも見た目も変わらない */
    const secs = [...S.root.children].filter((x) => x.classList.contains("vsec"));
    if (secs.length > 1 && !secs.some((x, i) => i && x.previousElementSibling !== secs[i - 1])) {
      const cols = document.createElement("div");
      cols.className = "fv2Cols";
      secs[0].before(cols);
      cols.append(...secs);
    }
    show();
  }

  /* ---- 動画 ---- 再生の画面（47 の formV2PaintReview）を、選んだ射の頭出しで開く */
  function videoPane(body, S, st, model) {
    const rows = model.compared;
    body.innerHTML = `${shotStripHtml(rows, st.b, "video-shot", "見る射")}<p class="fact">${rows[st.b].n}射目を、読み取った骨格を重ねて再生します。</p>
      <div class="btnRow"><button type="button" class="btn" data-testid="form-v3-video-open">${rows[st.b].n}射目の動画を見る</button></div>`;
    bindStrip(body, "video-shot", (i) => { pickShot(st, "b", i); videoPane(body, S, st, model); });
    body.querySelector('[data-testid="form-v3-video-open"]').onclick = () => {
      const n = rows[st.b].n;
      formV2PaintReview(S);
      const i = S.review ? S.review.shots.findIndex((x) => x.kind === "shot" && x.n === n) : -1;
      const chip = S.root.querySelector(`.fv2Chip[data-shot="${i}"]`);
      if (chip && !chip.disabled) chip.click();
    };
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
  function motionPane(body, S, st, model) {
    const env = measuredEnvelope(S, st), rows = model.compared;
    if (!env) {
      body.innerHTML = `<p class="basis" data-testid="form-v3-scope-empty">${S.stored ? "動きの線は、撮った直後の結果の画面だけで見られます。保存する記録に残るのは、時間と姿勢の数値だけです。" : "リリースの前 2.5 秒から後 0.8 秒までを通して読み取れた射がないので、動きの線は出せません。"}</p>`;
      return;
    }
    const own = () => env.shots.find((p) => p.index === st.b) || null;
    body.innerHTML = `${shotStripHtml(rows, st.b, "motion-shot", "目立たせる射")}<div class="fv2SegRow">${formV2SegHtml("trace", st.key, TRACES)}</div><div class="scope" data-testid="form-v3-scope-chart"></div>
      <label class="sxRange"><span>時刻</span><b class="scopeT"></b><input type="range" min="-2500" max="800" step="50" value="${st.t}" data-testid="form-v3-scrub" aria-label="リリースからの時刻"></label>
      <div class="scopeRead" aria-live="off"></div>
      <div class="sxLegend"><span><i class="lA"></i>${rows[st.b].n}射目</span><span><i class="lMed"></i>まん中の値</span><span><i class="lBand"></i>半分の射が入る幅</span><span><i class="lRel"></i>リリース</span></div>
      <p class="basis">${own() ? "" : `${rows[st.b].n}射目は、通して読み取れなかったので線がありません。`}肩のまん中からの高さと、両手の間隔です（胴の長さに対する割合）。${env.shots.length < env.total ? `通して読み取れた ${env.shots.length}射（${env.total}射中）だけを重ねています。` : ""}${env.shots.some((p) => p.summary.measuredSamples < env.t.length) ? "ごく短い抜けは、前後の動きからつないでいます。" : ""}良し悪しではなく、毎回同じ線になるかを見る図です。</p>`;
    bindStrip(body, "motion-shot", (i) => { pickShot(st, "b", i); motionPane(body, S, st, model); });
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
        <polyline class="med" points="${pts(mid).join(" ")}"/>${own() ? `<polyline class="shot is-on" style="stroke:var(--optic);stroke-width:3;opacity:1" points="${pts(own().series[key]).join(" ")}"/>` : ""}
        <line class="rel" x1="${f1(X(0))}" x2="${f1(X(0))}" y1="0" y2="${h - B + 6}"/>
        <line class="cur" x1="${f1(X(st.t))}" x2="${f1(X(st.t))}" y1="${T}" y2="${h - B}"/><circle class="now" cx="${f1(X(st.t))}" cy="${f1(Y(mid[i]))}" r="5"/></svg>`;
      const hold = FormV2.median(model.compared.map((e) => e.vals.holdMs));
      const where = st.t > 0 ? "リリースのあと" : st.t === 0 ? "リリース" : Number.isFinite(hold) && -st.t > hold ? "引き" : "フルドロー";
      body.querySelector(".scopeT").textContent = `${st.t > 0 ? "+" : st.t < 0 ? "−" : ""}${(Math.abs(st.t) / 1000).toFixed(2)}秒`;
      body.querySelector(".scopeRead").innerHTML = `<span>${where}</span>${own() ? `<span>${rows[st.b].n}射目 <b>${(own().series[key][i] * 100).toFixed(1)}%</b></span>` : ""}<span>まん中 <b>${(mid[i] * 100).toFixed(1)}%</b></span><span>幅 <b>${((hi[i] - lo[i]) * 100).toFixed(1)}%</b></span>`;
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
  }

  /* ---- 1 射ごとの時間の内訳 ---- */
  function timePane(body, S, st, model) {
    const rows = model.compared, cmp = FormV2.compare(model, FormAnalyze);
    const get = (e, k) => (Number.isFinite(e.vals[k]) ? Math.max(0, e.vals[k]) : 0);
    const before = Math.max(1000, ...rows.map((e) => get(e, "drawMs") + get(e, "holdMs"))), after = Math.max(300, ...rows.map((e) => get(e, "followMs")));
    const pct = (ms) => f1((ms / (before + after)) * 100);
    const flagged = (i, k) => cmp.flags.some((f) => f.row === i && f.key === k);
    body.innerHTML = `${shotStripHtml(rows, st.b, "time-shot", "見る射")}<div class="phaseKey"><span><i class="draw"></i>引き</span><span><i class="hold"></i>フルドロー</span><span><i class="follow"></i>フォロースルー</span></div>
      <div class="phaseRows">${rows.map((e, i) => {
        const d = get(e, "drawMs"), h = get(e, "holdMs"), f = get(e, "followMs");
        const odd = ["drawMs", "holdMs", "followMs"].filter((k) => flagged(i, k));
        return `<div class="phaseRow${i === st.b ? " is-on" : ""}" data-row="${i}"${i === st.b ? ' aria-current="true" style="background:var(--surface-2)"' : ""}><span class="no">${e.n}</span><div><div class="phaseBar" style="--rel:${pct(before)}%"><i class="draw" style="left:${pct(before - h - d)}%;width:${pct(d)}%"></i><i class="hold" style="left:${pct(before - h)}%;width:${pct(h)}%"></i><i class="follow" style="left:${pct(before)}%;width:${pct(f)}%"></i></div>
          <div class="phaseVals"><span${odd.includes("drawMs") ? ' class="odd"' : ""}>${sec1(e.vals.drawMs)}</span><span${odd.includes("holdMs") ? ' class="odd"' : ""}>${sec1(e.vals.holdMs)}</span><span${odd.includes("followMs") ? ' class="odd"' : ""}>${sec1(e.vals.followMs)}</span>${odd.length ? `<em>ほかと違った時間</em>` : ""}</div></div></div>`;
      }).join("")}</div><p class="basis">リリースの時刻でそろえた帯です。引きとフルドローの境目がアンカー、フルドローの終わりがリリースです。「—」は測れなかった時間です。</p>`;
    bindStrip(body, "time-shot", (i) => { pickShot(st, "b", i); timePane(body, S, st, model); });
  }

  /* ---- 2 射の重ね合わせ ---- */
  const JOINT_AT = { nose: 0, bSh: 1, dSh: 2, bEl: 3, dEl: 4, bWr: 5, dWr: 6, bHip: 7, dHip: 8 };
  const hasJoint = (e, joint) => { const p = Array.isArray(e.ps) ? e.ps : [], i = JOINT_AT[joint] * 2; return Number.isFinite(p[i]) && Number.isFinite(p[i + 1]); };
  /* 点を押したときの説明。どこを見る点かだけを書き、良し悪しは書かない */
  const JOINT_NOTE = {
    nose: "頭の位置です。アンカーの高さも、この点から測っています。", bSh: "押し手の腕の付け根です。", dSh: "引き手の腕の付け根です。",
    bEl: "押し手の腕のまん中です。", dEl: "横からの映像では、高さだけが分かります。", bWr: "弓を持つ手の位置です。引き尺の片方の端です。",
    dWr: "弦を引く手の位置です。引き尺のもう片方の端です。", bHip: "体の傾きを見る点です。", dHip: "体の傾きを見る点です。",
  };
  const dirText = (d) => [Math.abs(d.dx) >= 0.005 ? (d.dx > 0 ? "弓の側" : "引き手の側") : "", Math.abs(d.dy) >= 0.005 ? (d.dy > 0 ? "上" : "下") : ""].filter(Boolean).join("・") || "同じ";
  function comparePane(body, S, st, model) {
    const rows = model.compared, height = formV2Height(), a = rows[st.a], b = rows[st.b];
    const c = engine().compareTwoShots({ ...S.record, heightCm: height || undefined }, st.a, st.b);
    /* 両方の射で読み取れている点だけを使う（エンジンが見本の形で補った点は出さない） */
    const deltas = c.jointDeltas.filter((d) => hasJoint(a, d.joint) && hasJoint(b, d.joint)).sort((x, y) => y.distTorso - x.distTorso);
    const missing = c.jointDeltas.length - deltas.length;
    const over = deltas.filter((d) => clearDiff(d, height)), within = deltas.filter((d) => !clearDiff(d, height));
    const size = (d) => (height ? `約 ${d.estCm.toFixed(1)}cm` : `胴の ${(d.distTorso * 100).toFixed(1)}%`);
    /* 時間は 0.2 秒から違いとして並べ、それより小さい差と、姿勢の項目の細かい差は、たたんだ中だけに置く */
    const cmp = FormV2.compare(model, FormAnalyze), times = [], fine = [];
    FormV2.keysFor(S.record).forEach((k) => {
      const ref = cmp.feat[k] ? cmp.feat[k].median : NaN, d = FormV2.shown(k, b.vals[k], ref) - FormV2.shown(k, a.vals[k], ref);
      if (!Number.isFinite(a.vals[k]) || !Number.isFinite(b.vals[k])) return;
      const row = [FormV2.META[k].name, FormV2.fmt(k, d, { sign: true })];
      if (FormV2.META[k].unit === "s" && Math.abs(b.vals[k] - a.vals[k]) >= FLOOR_TIME_MS) times.push(row); else fine.push(row);
    });
    const list = (items) => items.map(([k, v]) => `<div class="lrow"><span class="lk">${esc(k)}</span><span class="lv">${v}</span></div>`).join("");
    const lead = !deltas.length ? "この 2射は、姿の点が読み取れていないので重ねられません。"
      : over.length ? `${over.slice(0, 2).map((d) => esc(d.label)).join("と")}の位置が違います。` : "この2射に明確な姿勢差は確認できません";
    body.innerHTML = `<div class="abPick" style="display:block"><div class="a"><span>A</span>${shotStripHtml(rows, st.a, "a", "A の射")}</div><div class="b"><span>B</span>${shotStripHtml(rows, st.b, "b", "B の射")}</div></div>
      <p class="fact" data-testid="form-v3-compare-lead">${lead}</p>
      ${deltas.length ? `<div class="abFig" data-testid="form-v3-figure"></div>
      <div class="sxLegend"><span><i class="lA"></i>A ${a.n}射目</span><span><i class="lB"></i>B ${b.n}射目</span></div>
      <p class="fv3JointTip" data-testid="form-v3-joint-tip" role="status">点を押すと、その場所の説明が出ます。</p>
      ${over.length ? `<div class="abTbl" role="table" aria-label="点ごとの違い" data-testid="form-v3-over"><div class="h" role="row"><span role="columnheader">違いの大きい所</span><span role="columnheader">B の向き</span><span role="columnheader">${height ? "約 cm" : "胴の %"}</span></div>${over.map((d) => `<div role="row"><span role="cell"><i class="far"></i>${esc(d.label)}</span><span role="cell">${dirText(d)}</span><b role="cell">${height ? d.estCm.toFixed(1) : (d.distTorso * 100).toFixed(1)}</b></div>`).join("")}</div>` : ""}
      ${within.length ? `<div class="fv3WithinTol" data-testid="form-v3-within"><b>判別範囲内（カメラ誤差 2〜3cm 以内）</b><p class="basis">${within.map((d) => esc(d.label)).join("・")}</p></div>` : ""}` : ""}
      ${times.length ? `<div data-testid="form-v3-times"><h3>時間の違い（B − A）</h3>${list(times)}</div>` : ""}
      ${within.length || fine.length ? `<details class="fv3DetailFold gearMore" data-testid="form-v3-detail"><summary>細かい数値</summary><p class="basis">カメラで見分けられる大きさより小さい差も入っています。同じ姿勢で 2回撮っても、このくらいは変わります。</p>${list(within.map((d) => [d.label, size(d)]))}${list(fine)}</details>` : ""}
      ${deltas.length ? `<p class="basis">フルドローの姿を、両肩のまん中で合わせています。${height ? "" : "身長が未設定なので、胴の長さの 5% を見分けられる境目にしています。"}${missing ? `読み取れなかった ${missing}点は入れていません。` : ""}</p>` : ""}`;
    ["a", "b"].forEach((k) => bindStrip(body, k, (i) => { pickShot(st, k, i); comparePane(body, S, st, model); }));
    const fig = body.querySelector(".abFig");
    if (fig) drawFigure(fig, body.querySelector(".fv3JointTip"), c, a, b, deltas, height, size);
  }
  function drawFigure(fig, tip, c, a, b, deltas, height, size) {
    const w = formV2W(), h = Math.round(w * 0.78), pad = 16, HEAD = 0.15;
    const pts = [];
    for (const [pose, e] of [[c.poseA, a], [c.poseB, b]]) {
      for (const j of Object.keys(pose.joints || {})) {
        const pt = pose.joints[j];
        if (!hasJoint(e, j) || !Number.isFinite(pt.x) || !Number.isFinite(pt.y)) continue;
        const r = j === "nose" ? HEAD + 0.01 : 0.04;
        pts.push([pt.x - r, pt.y - r], [pt.x + r, pt.y + r]);
      }
    }
    const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    const s = Math.min((w - pad * 2) / Math.max(0.4, maxX - minX), (h - pad * 2) / Math.max(0.4, maxY - minY));
    const P = (p) => [f1(w / 2 + (p.x - (minX + maxX) / 2) * s), f1(h / 2 - (p.y - (minY + maxY) / 2) * s)];
    const seg = (u, v, cls) => `<line class="${cls}" x1="${u[0]}" y1="${u[1]}" x2="${v[0]}" y2="${v[1]}"/>`;
    const body = (pose, e, cls) => {
      let g = pose.segments.filter(([p, q]) => p !== "nose" && hasJoint(e, p) && hasJoint(e, q)).map(([p, q]) => seg(P(pose.joints[p]), P(pose.joints[q]), cls)).join("");
      if (!hasJoint(e, "nose")) return g;
      const n = pose.joints.nose, p = P(n), L = Math.hypot(n.x, n.y);
      /* 首: 両肩のまん中（原点）から、頭の円のふちまで。頭だけが浮いて見えないようにする */
      if (hasJoint(e, "bSh") && hasJoint(e, "dSh") && L > HEAD) g += seg(P({ x: 0, y: 0 }), P({ x: n.x * (1 - HEAD / L), y: n.y * (1 - HEAD / L) }), `${cls} neck`);
      return `${g}<circle class="${cls}" cx="${p[0]}" cy="${p[1]}" r="${f1(HEAD * s)}"/>`;
    };
    const joints = deltas.map((d) => ({ d, far: clearDiff(d, height), at: P(c.poseB.joints[d.joint]), from: P(c.poseA.joints[d.joint]) }));
    const vec = joints.filter((j) => j.far).map((j) => seg(j.from, j.at, "vec far")).join("");
    const dots = joints.map((j, i) => `<g class="fv3Joint" role="button" tabindex="0" data-i="${i}" aria-label="${esc(j.d.label)}"><circle cx="${j.at[0]}" cy="${j.at[1]}" r="14" fill="transparent"/><circle class="jt ${j.far ? "far" : "near"}" cx="${j.at[0]}" cy="${j.at[1]}" r="${j.far ? 6 : 4}"/></g>`).join("");
    fig.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="group" aria-label="${a.n}射目と ${b.n}射目の姿の重ね図">${body(c.poseA, a, "boneA")}${body(c.poseB, b, "boneB")}${vec}${dots}</svg>`;
    const svg = fig.querySelector("svg"), els = [...svg.querySelectorAll(".fv3Joint")];
    const tell = (i) => {
      const { d, far } = joints[i];
      els.forEach((g, k) => {
        g.classList.toggle("is-on", k === i);
        g.querySelector(".jt").setAttribute("r", String((joints[k].far ? 6 : 4) + (k === i ? 3 : 0)));
      });
      tip.innerHTML = `<b>${esc(d.label)}</b> ${JOINT_NOTE[d.joint]}${far ? `B は A より ${dirText(d)}へ ${size(d)} 動いています。` : "2射の違いは、カメラでは見分けられない大きさです。"}`;
    };
    /* 近い点どうし（あごと引き手など）は押し分けにくいので、押した所にいちばん近い点を選ぶ */
    svg.onclick = (e) => {
      const r = svg.getBoundingClientRect(), k = w / (r.width || w), x = (e.clientX - r.left) * k, y = (e.clientY - r.top) * k;
      const near = joints.map((j, i) => ({ i, l: Math.hypot(j.at[0] - x, j.at[1] - y) })).sort((p, q) => p.l - q.l)[0];
      if (near && near.l <= 28) tell(near.i);
    };
    els.forEach((g, i) => {
      g.onfocus = () => { if (g.matches(":focus-visible")) tell(i); };
      g.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tell(i); } };
    });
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
    /* 再生の画面からも、同じタブで結果のスタジオへ行き来できる */
    const model = FormV2.read(S.record);
    if (engine() && model.compared.length) {
      const nav = document.createElement("div");
      nav.innerHTML = tabsHtml(["video", "motion", "time", model.compared.length > 1 ? "compare" : ""].filter(Boolean), "video");
      nav.firstElementChild.querySelectorAll("[aria-controls]").forEach((x) => x.removeAttribute("aria-controls"));
      S.root.querySelector(".subTop").after(nav.firstElementChild);
      bindTabs(S.root, (id) => {
        if (id === "video") return;
        stateFor(S).tab = id;
        S.root.querySelector("#fv2Back").click();
        const tab = S.root.querySelector(`#fv3Tab-${id}`);
        if (tab) { tab.closest(".fv3Studio").scrollIntoView({ block: "start", behavior: "instant" }); tab.focus({ preventScroll: true }); }
      });
    }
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
