"use strict";

/* Scores and positions already belong to their individual spot, including on a triple face.
   x is right, y is up, both in cm. Never score a stored arrow again here. */
const SuperAnalytics = (() => {
  const number = (v, fallback) => coordIsNumber(v) ? Number(v) : fallback;
  const list = v => Array.isArray(v) ? v : [];
  const positive = (v, fallback) => number(v, 0) > 0 ? Number(v) : fallback;
  const positioned = a => a && coordIsNumber(a.x) && coordIsNumber(a.y);

  function computeImpactHeatmap(arrows, faceD, faceType, options = {}) {
    const points = list(arrows).filter(positioned).map(a => ({ x: +a.x, y: +a.y }));
    const n = points.length, diameter = positive(faceD, 122);
    const halfSpanCm = positive(options.halfSpanCm, diameter / (faceType === "triple" || faceType === "spot" ? 4 : 2));
    const gridSize = clamp(Math.round(number(options.gridSize, 51)), 3, 151);
    const step = 2 * halfSpanCm / (gridSize - 1);
    const st = groupStats(points);
    const mean = st ? { x: st.mx, y: st.my } : { x: 0, y: 0 };
    // Use the sample covariance for inference. ellipseOfCov solves the symmetric 2x2
    // eigensystem exactly (including singular groups), independent of KDE smoothing.
    const correction = n > 1 ? n / (n - 1) : 1;
    const spreadX = st ? st.sx * Math.sqrt(correction) : 0;
    const spreadY = st ? st.sy * Math.sqrt(correction) : 0;
    const axes = ellipseOfCov(spreadX ** 2, st ? st.cov * correction : 0, spreadY ** 2);
    // For two degrees of freedom P(R<=r) = 1 - exp(-r²/2).
    // The 50% and 90% radii in standard coordinates are sqrt(2 ln 2) and sqrt(2 ln 10).
    const ellipse = scale => ({
      cx: mean.x, cy: mean.y, rx: axes.major * scale, ry: axes.minor * scale, angleDeg: axes.angleDeg,
    });
    // CEP is a circular empirical quantile about the group mean, not the major axis.
    const radii = points.map(p => Math.hypot(p.x - mean.x, p.y - mean.y)).sort((a, b) => a - b);
    function cep(q) {
      if (!n) return 0;
      const i = (n - 1) * q, k = Math.floor(i);
      return radii[k] + (i - k) * (radii[Math.ceil(i)] - radii[k]);
    }

    // Isotropic 2D Scott bandwidth. A sub-pixel kernel would make a tight group vanish
    // between samples. Evaluate the separable Gaussian exactly, in probability / cm².
    const width = ringW(diameter, faceType);
    const scott = Math.hypot(spreadX, spreadY) / Math.SQRT2 * Math.max(n, 1) ** (-1 / 6);
    const h = Math.max(step * 0.65, clamp(positive(options.bandwidthCm, scott), width / 10, halfSpanCm / 3));
    const cells = Array(gridSize * gridSize).fill(0);
    const kernel = delta => Math.exp(-0.5 * (delta / h) ** 2);
    // Rows are in screen order (+y first), columns left to right.
    for (const p of points) {
      const xs = Array.from({ length: gridSize }, (_, i) => kernel(i * step - halfSpanCm - p.x));
      for (let j = 0; j < gridSize; j++) {
        const y = kernel(halfSpanCm - j * step - p.y) / (n * 2 * Math.PI * h * h);
        for (let i = 0; i < gridSize; i++) cells[j * gridSize + i] += xs[i] * y;
      }
    }
    const peak = { x: 0, y: 0, density: 0 };
    cells.forEach((density, i) => {
      if (density <= peak.density) return;
      peak.x = i % gridSize * step - halfSpanCm;
      peak.y = halfSpanCm - Math.floor(i / gridSize) * step;
      peak.density = density;
    });
    return {
      n, gridSize, halfSpanCm, maxDensity: peak.density, cells, peak, mean,
      cep50Cm: cep(0.5), cep90Cm: cep(0.9),
      ellipse50: ellipse(Math.sqrt(2 * Math.log(2))), ellipse90: ellipse(Math.sqrt(2 * Math.log(10))),
      spreadX, spreadY, biasXCm: mean.x, biasYCm: mean.y,
    };
  }

  // Streaming second moments avoid retaining thousands of old arrows for each slot.
  function bucket() {
    return { count: 0, score: 0, tens: 0, n: 0, mx: 0, my: 0, m2: 0 };
  }
  function addArrow(b, a, top) {
    b.score += +a.s;
    b.count++;
    if (+a.s === top) b.tens++;
    if (!positioned(a)) return;
    const dx = a.x - b.mx, dy = a.y - b.my;
    b.n++;
    b.mx += dx / b.n;
    b.my += dy / b.n;
    b.m2 += dx * (a.x - b.mx) + dy * (a.y - b.my);
  }
  const avg = b => b.count ? b.score / b.count : 0;
  const rms = b => b.n ? Math.sqrt(Math.max(0, b.m2 / b.n)) : null;

  function analyzeEndFatigue(sessions) {
    const ends = [], slots = [], first = bucket(), last = bucket();
    let sessionCount = 0;
    for (const session of list(sessions)) {
      const valid = a => a && coordIsNumber(a.s);
      const groups = list(session && session.ends).filter(e => list(e).some(valid));
      if (!groups.length) continue;
      sessionCount++;
      const top = isFieldFace(session.faceType) ? 6 : 10;
      const half = Math.floor(groups.length / 2);
      groups.forEach((group, i) => {
        if (!ends[i]) ends[i] = bucket();
        group.forEach((a, j) => {
          if (!valid(a)) return;
          if (!slots[j]) slots[j] = bucket();
          addArrow(ends[i], a, top);
          addArrow(slots[j], a, top);
          // Compare equal numbers of ends within each practice. Skip an odd middle end.
          if (i < half) addArrow(first, a, top);
          if (i >= groups.length - half) addArrow(last, a, top);
        });
      });
    }
    const byEnd = ends.map((b, endIndex) => ({
      endIndex, label: (endIndex + 1) + "エンド", arrowCount: b.count, avgScore: avg(b),
      tenRate: b.tens / b.count, rmsCm: rms(b), deltaFromStart: avg(b) - avg(ends[0]),
    }));
    const start = slots.find(Boolean);
    const byArrowOrder = slots.map((b, orderIndex) => ({
      orderIndex, label: (orderIndex + 1) + "本目", arrowCount: b.count, avgScore: avg(b),
      rmsCm: rms(b), deltaFromFirst: avg(b) - avg(start),
    })).filter(Boolean);
    const weakest = byArrowOrder.reduce((low, s) => !low || s.avgScore < low.avgScore ? s : low, null);
    const mid = (byEnd.length - 1) / 2;
    let xy = 0, xx = 0;
    for (const b of byEnd) {
      xy += (b.endIndex - mid) * b.avgScore;
      xx += (b.endIndex - mid) ** 2;
    }
    const firstHalfAvg = first.count ? avg(first) : ends.length ? avg(ends[0]) : 0;
    const secondHalfAvg = last.count ? avg(last) : firstHalfAvg;
    const lateEndDrop = firstHalfAvg - secondHalfAvg;
    const headline = !first.count ? "前半と後半の比較には2エンド必要です"
      : Math.abs(lateEndDrop) < 0.05 ? "前半と後半の平均はほぼ同じです"
      : "後半は1本あたり" + Math.abs(lateEndDrop).toFixed(1) + "点" + (lateEndDrop > 0 ? "下がりました" : "上がりました");
    const detail = weakest ? weakest.label + "の平均は" + weakest.avgScore.toFixed(2) + "点（" + weakest.arrowCount + "本）。"
      : "点数を記録すると、何本目に点が変わるかを見られます。";
    return {
      sessionCount, byEnd, byArrowOrder,
      summary: { endSlope: xx ? xy / xx : 0, firstHalfAvg, secondHalfAvg, lateEndDrop,
        weakestSlotIndex: weakest ? weakest.orderIndex : -1, headline, detail },
    };
  }

  function computeWindBallistics(setup, distM, options = {}) {
    distM = positive(distM, 70);
    const speedMs = clamp(number(options.speedMs, 3), 0, 18);
    const angleDeg = (number(options.angleDeg, 90) % 360 + 360) % 360;
    const eyeCm = positive(options.eyeMm, 850) / 10;
    const phys = physicsProfile(setup || {});
    // Supply the result of personalPhysicsCalibration(setup.id) via options.pcal.
    // The calibration reader itself depends on global history and cannot run in this pure function.
    const pcal = options.pcal || null;
    const windFactor = positive(pcal && pcal.wind && pcal.wind.factor, 1);
    const y0 = -EYE_ABOVE_ARROW_M, yT = -EYE_ABOVE_TARGET_M;
    const angle = solveZeroAngle(distM, phys, null, y0, yT);
    const calm = simulateArrow(distM, angle, phys, null, y0);
    const clean = n => Math.abs(n) < 1e-10 ? 0 : n;
    // Clock bearing denotes where wind comes FROM (12 headwind, 3 from the right).
    function impact(bearing) {
      const rad = bearing * Math.PI / 180;
      const wind = { down: clean(-speedMs * Math.cos(rad)), side: clean(-speedMs * Math.sin(rad)) };
      const hit = speedMs ? simulateArrow(distM, angle, phys, wind, y0) : calm;
      return { wind, hit, driftXCm: clean(100 * hit.z * windFactor), driftYCm: clean(100 * (hit.y - calm.y)) };
    }
    const { wind, hit, driftXCm, driftYCm } = impact(angleDeg);
    const compass12 = Array.from({ length: 12 }, (_, i) => {
      const angleDeg = i * 30;
      const { driftXCm, driftYCm } = impact(angleDeg);
      return { clockHour: i || 12, angleDeg, driftXCm, driftYCm };
    });
    // Move the pin in the same direction as the displacement. Pin travel is in cm,
    // whereas sightClickText consumes displacement on the target, also in cm.
    const sightAdjCmX = eyeCm * driftXCm / (distM * 100);
    const corrected = speedMs ? solveZeroAngle(distM, phys, wind, y0, yT) : angle;
    const sightAdjCmY = clean(eyeCm * Math.tan(angle - corrected));
    function clickText(axis, drift, travel) {
      if (!drift) return "調整なし";
      const dir = axis === "h" ? drift > 0 ? "右" : "左" : drift > 0 ? "上" : "下";
      const click = sightClickText(Math.abs(drift), distM, setup, pcal, axis);
      return dir + "へ" + (click && Number.isFinite(click.clicks)
        ? Math.abs(click.clicks).toFixed(1) + click.label : (Math.abs(travel) * 10).toFixed(2) + "mm");
    }
    const ring = ringW(positive(options.faceD, positive(setup && setup.faceD, 122)), options.faceType || (setup && setup.faceType));
    return {
      distM, speedMs, angleDeg, driftXCm, driftYCm, flightTimeSec: hit.t, impactSpeedMps: hit.speed,
      sightAdjCmX, sightAdjCmY, clickTextX: clickText("h", driftXCm, sightAdjCmX),
      clickTextY: clickText("v", driftYCm, sightAdjCmY), ringEquivalent: Math.hypot(driftXCm, driftYCm) / ring, compass12,
    };
  }

  function computeSightCurve(setup, sightMarks, options = {}) {
    const groups = new Map();
    for (const m of list(sightMarks)) {
      if (!m || (setup && setup.id && m.setupId && m.setupId !== setup.id)) continue;
      const dist = positive(m.distM ?? m.dist, 0), mark = parseSightNumber(m.mark ?? m.v);
      if (!dist || !Number.isFinite(mark)) continue;
      if (!groups.has(dist)) groups.set(dist, []);
      groups.get(dist).push(mark);
    }
    const measured = Array.from(groups, ([distM, values]) => ({ distM, mark: median(values), measured: true }))
      .sort((a, b) => a.distM - b.distM);
    const minDistM = Math.min(positive(options.minDistM, 10), measured.length ? measured[0].distM : Infinity);
    const maxDistM = Math.max(minDistM + 1, positive(options.maxDistM, 90), measured.length ? measured[measured.length - 1].distM : 0);
    const knots = measured.slice();
    // A sparse ledger does not identify a cubic curve. Sample the app's sight-angle
    // model once at coarse knots, then keep all slider queries free of RK4 work.
    if (measured.length < 3) {
      const phys = physicsProfile(setup || {});
      const f = d => sightAngleFeature(d, phys);
      const [a, b] = measured;
      const origin = a ? f(a.distM) : 0;
      const span = b ? f(b.distM) - origin : 0;
      const scale = b && Math.abs(span) > 1e-8 ? (b.mark - a.mark) / span : positive(options.eyeMm, 850);
      const step = Math.max(10, (maxDistM - minDistM) / 16);
      for (let i = 0; i <= Math.ceil((maxDistM - minDistM) / step); i++) {
        const distM = Math.min(minDistM + i * step, maxDistM);
        if (groups.has(distM)) continue;
        let mark = (a ? a.mark : 0) + scale * (f(distM) - origin);
        if (b) {
          // At very short distances the sight-angle function can turn around.
          // Limit its contribution so that the observed direction is respected.
          const t = (distM - a.distM) / (b.distM - a.distM);
          const line = a.mark + t * (b.mark - a.mark);
          const margin = Math.min(1, Math.abs(t), Math.abs(t - 1)) * Math.abs(b.mark - a.mark) / 4;
          mark = clamp(mark, line - margin, line + margin);
        }
        knots.push({ distM, mark, measured: false });
      }
      knots.sort((a, b) => a.distM - b.distM);
      if (b) {
        const direction = Math.sign(b.mark - a.mark);
        for (let i = 1; i < knots.length; i++) {
          if (!knots[i].measured && direction * (knots[i].mark - knots[i - 1].mark) < 0) knots[i].mark = knots[i - 1].mark;
        }
      }
    }
    // Shape-preserving cubic Hermite interpolation with harmonic-mean tangents.
    const slopes = knots.slice(1).map((p, i) => (p.mark - knots[i].mark) / (p.distM - knots[i].distM));
    const tangent = knots.map((_, i) => {
      if (i === 0) return slopes[0];
      if (i === knots.length - 1) return slopes[i - 1];
      const l = slopes[i - 1], r = slopes[i];
      return l * r <= 0 ? 0 : 2 * l * r / (l + r);
    });
    function interpolate(distance) {
      const d = positive(distance, minDistM);
      let low = 0, high = knots.length - 1;
      while (high - low > 1) {
        const i = (low + high) >> 1;
        if (knots[i].distM < d) low = i;
        else high = i;
      }
      const a = knots[low], b = knots[high], h = b.distM - a.distM;
      const t = clamp((d - a.distM) / h, 0, 1);
      const left = tangent[low], right = tangent[high], secant = slopes[low];
      const c = 3 * secant - 2 * left - right, e = left + right - 2 * secant;
      const slopePerMeter = left + t * (2 * c + 3 * e * t);
      const mark = a.mark + h * t * (left + t * (c + t * e)) + (d - clamp(d, a.distM, b.distM)) * slopePerMeter;
      // Confidence is proximity to evidence (0..1), not a statistical probability.
      const inside = measured.length && d >= measured[0].distM && d <= measured[measured.length - 1].distM;
      const gap = measured.reduce((m, p) => Math.min(m, Math.abs(p.distM - d)), Infinity);
      const confidence = groups.has(d) ? 1 : (inside ? 0.95 : 0.55) / (1 + gap / 30);
      return { mark: groups.has(d) ? median(groups.get(d)) : mark, slopePerMeter, confidence };
    }
    const distances = new Set([minDistM, maxDistM, ...measured.map(p => p.distM)]);
    for (let d = 10; d <= 90; d += 5) if (d >= minDistM && d <= maxDistM) distances.add(d);
    const points = [...distances].sort((a, b) => a - b).map(distM => ({
      distM, mark: interpolate(distM).mark, measured: groups.has(distM),
    }));
    return { points, minDistM, maxDistM, interpolate };
  }

  function copyArrow(a) {
    const s = clamp(Math.round(number(a && typeof a === "object" ? a.s : a, 0)), 0, 10);
    const arrow = { s, X: !!(a && a.X) };
    if (positioned(a)) Object.assign(arrow, { x: +a.x, y: +a.y });
    return arrow;
  }
  const perEnd = n => clamp(Math.round(positive(n, 3)), 1, 15);
  function ghostEndsFromSession(session, arrowsPerEnd = 3) {
    const size = perEnd(arrowsPerEnd), ends = [];
    let end = [];
    for (const group of list(session && session.ends)) {
      for (const arrow of list(group)) {
        if (arrow == null) continue;
        end.push(copyArrow(arrow));
        if (end.length === size) { ends.push(end); end = []; }
      }
    }
    if (end.length) ends.push(end);
    return ends;
  }
  function createMatch(options = {}) {
    const format = options.format === "compound_15" ? "compound_15" : "recurve_set";
    const arrowsPerEnd = perEnd(options.arrowsPerEnd);
    return {
      format, arrowsPerEnd, targetPoints: Math.max(2, Math.round(positive(options.targetPoints, 6))),
      opponentMode: options.opponentMode || (options.ghostSession ? "ghost" : "target"),
      targetAvg: clamp(number(options.targetAvg, 9), 0, 10),
      ghostEnds: ghostEndsFromSession(options.ghostSession, arrowsPerEnd),
      status: "playing", winner: null, sets: [], userPoints: 0, opponentPoints: 0,
      userTotal: 0, opponentTotal: 0, arrowCount: 0, shootoffs: [],
    };
  }
  function opponentEnd(state, count) {
    const ghost = state.opponentMode === "ghost" ? state.ghostEnds.flat() : [];
    return Array.from({ length: count }, (_, i) => {
      if (ghost.length) return copyArrow(ghost[(state.arrowCount + i) % ghost.length]);
      // Error diffusion keeps the cumulative target within half a point even for fractional goals.
      const j = state.arrowCount + i;
      return copyArrow(Math.round((j + 1) * state.targetAvg) - Math.round(j * state.targetAvg));
    });
  }
  const sum = arrows => arrows.reduce((total, a) => total + a.s, 0);
  function scoreSet(state, userArrows, opponentArrows) {
    if (state.status !== "playing") return state;
    const compound = state.format === "compound_15";
    const count = Math.min(state.arrowsPerEnd, compound ? 15 - state.arrowCount : Infinity);
    if (list(userArrows).length < count || (opponentArrows != null && list(opponentArrows).length < count)) return state;
    const user = userArrows.slice(0, count).map(copyArrow);
    const opponent = opponentArrows == null ? opponentEnd(state, count) : opponentArrows.slice(0, count).map(copyArrow);
    const userScore = sum(user), opponentScore = sum(opponent);
    const result = Math.sign(userScore - opponentScore);
    const set = { userArrows: user, opponentArrows: opponent, userScore, opponentScore,
      userPoints: compound ? 0 : 1 + result, opponentPoints: compound ? 0 : 1 - result };
    const next = { ...state, sets: [...state.sets, set], arrowCount: state.arrowCount + count,
      userTotal: state.userTotal + userScore, opponentTotal: state.opponentTotal + opponentScore,
      userPoints: state.userPoints + set.userPoints, opponentPoints: state.opponentPoints + set.opponentPoints };
    const a = compound ? next.userTotal : next.userPoints;
    const b = compound ? next.opponentTotal : next.opponentPoints;
    if (compound ? next.arrowCount === 15 : Math.max(a, b) >= state.targetPoints || a === b && a === state.targetPoints - 1) {
      next.status = a === b ? "shootoff" : "finished";
      next.winner = a === b ? null : a > b ? "user" : "opponent";
    }
    return next;
  }
  function resolveShootoff(state, userArrow, oppArrow) {
    if (state.status !== "shootoff" || userArrow == null || oppArrow == null) return state;
    const a = copyArrow(userArrow), b = copyArrow(oppArrow);
    let result = Math.sign(a.s - b.s);
    if (!result && positioned(a) && positioned(b)) {
      const diff = Math.hypot(b.x, b.y) - Math.hypot(a.x, a.y);
      if (Math.abs(diff) > 1e-9) result = Math.sign(diff);
    }
    const winner = result > 0 ? "user" : result < 0 ? "opponent" : null;
    const setPoint = state.format === "recurve_set" && winner ? 1 : 0;
    return { ...state, status: winner ? "finished" : "shootoff", winner,
      userPoints: state.userPoints + (result > 0 ? setPoint : 0),
      opponentPoints: state.opponentPoints + (result < 0 ? setPoint : 0),
      shootoffs: [...state.shootoffs, { userArrow: a, opponentArrow: b, winner }] };
  }
  const match = Object.freeze({ createMatch, ghostEndsFromSession, scoreSet, resolveShootoff });
  return Object.freeze({ computeImpactHeatmap, analyzeEndFatigue, computeWindBallistics, computeSightCurve, match });
})();
