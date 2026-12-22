"use strict";

/* v3 overlays use FormAnalyze's coordinates: one torso unit, shoulder midpoint at
   the origin, positive x toward the bow and positive y up. No recording is altered. */
const FormV3 = (() => {
  const roles = ["nose", "bSh", "dSh", "bEl", "dEl", "bWr", "dWr", "bHip", "dHip"];
  const labels = ["鼻", "押し手の肩", "引き手の肩", "押し手の肘", "引き手の肘", "押し手の手首", "引き手の手首", "押し手側の腰", "引き手側の腰"];
  const links = [["nose", "dSh"], ["bSh", "dSh"], ["bSh", "bEl"], ["bEl", "bWr"], ["dSh", "dEl"],
    ["dEl", "dWr"], ["bSh", "bHip"], ["dSh", "dHip"], ["bHip", "dHip"]];
  const grid = () => Array.from({ length: 67 }, (_, i) => -2500 + i * 50);
  const fin = Number.isFinite;
  const first = (...items) => items.find(fin);
  const seconds = n => fin(n) ? n * 1000 : null;
  const bound = (v, min, max) => Math.max(min, Math.min(max, v));
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const point = (x, y) => ({ x, y });
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = v => {
    const t = bound(v, 0, 1);
    return t * t * (3 - 2 * t);
  };
  const medianOf = (values, fallback) => first(FormV2.median(values), fallback);

  function shotsOf(record) {
    if (!record) return [];
    if (Array.isArray(record.v2?.ev) && record.v2.ev.length) return FormV2.read(record).compared;
    const rows = Array.isArray(record) ? record : record.v2?.shots ?? record.compared ?? record.shots;
    return Array.isArray(rows) ? rows.filter(s => s && s.counted !== false && s.kind !== "letdown" && s.kind !== "cand") : [];
  }

  // Adapt raw frames, FormV2.makeBuffer().pack(), and prepared FormAnalyze signals.
  // Only visit the samples required by the release window, even for long captures.
  function capture(input, opts) {
    if (!input) return null;
    const frames = Array.isArray(input) ? input : input.frames;
    const pk = Array.isArray(frames) ? FormAnalyze.packFrames(frames, opts)
      : typeof input.pack === "function" ? input.pack(opts.handedness) : input;
    const normalized = !!pk.C, coords = pk.C || pk.pts;
    if (!coords || !(pk.n > 0) || !(pk.t || fin(pk.dt))) return null;
    function time(i) {
      if (pk.t) return pk.t[i];
      const t = pk.t0 + pk.dt * i;
      let add = 0;
      for (const g of pk.gaps || []) if (g.at <= t) add = g.add;
      return t + add;
    }
    function frame(i) {
      const joints = {};
      for (const r of roles) {
        const p = coords[r], x = p?.x?.[i], y = p?.y?.[i];
        if (fin(x) && fin(y) && !(p.v && p.v[i] < 0.3)) joints[r] = point(x, y);
      }
      if (!joints.bWr || !joints.dWr || !joints.dEl) return null;
      if (normalized) return joints;
      const { bSh, dSh, bHip, dHip } = joints;
      if (!bSh || !dSh || !bHip || !dHip) return null;
      const cx = (bSh.x + dSh.x) / 2, cy = (bSh.y + dSh.y) / 2;
      const torso = Math.hypot((bHip.x + dHip.x) / 2 - cx, (bHip.y + dHip.y) / 2 - cy);
      if (!(torso > 1e-6)) return null;
      const sign = joints.bWr.x >= dSh.x ? 1 : -1;
      for (const p of Object.values(joints)) {
        p.x = sign * (p.x - cx) / torso;
        p.y = (cy - p.y) / torso;
      }
      return joints;
    }
    function at(t) {
      let lo = 0, hi = pk.n - 1;
      if (t < time(lo) || t > time(hi)) return null;
      while (hi - lo > 1) {
        const m = (lo + hi) >> 1;
        if (time(m) <= t) lo = m;
        else hi = m;
      }
      if (time(lo) === t) return frame(lo);
      if (time(hi) === t) return frame(hi);
      if (!(time(hi) - time(lo) <= 200)) return null;
      const a = frame(lo), b = frame(hi);
      if (!a || !b) return null;
      const u = (t - time(lo)) / (time(hi) - time(lo));
      const out = {};
      for (const r of roles) {
        if (a[r] && b[r]) out[r] = point(mix(a[r].x, b[r].x, u), mix(a[r].y, b[r].y, u));
      }
      return out;
    }
    return { at, start: time(0), end: time(pk.n - 1) };
  }

  function recordOptions(record, input) {
    return {
      handedness: record?.cap?.hand || input?.handedness || "right",
      frame: input?.frame || { w: record?.cap?.fw, h: record?.cap?.fh },
    };
  }
  // v2 ps/pr and poseHold/poseRel use pairs of hundredths of a torso.
  function unpackPose(row) {
    const joints = {};
    if (!Array.isArray(row)) return joints;
    roles.forEach((r, i) => {
      if (fin(row[2 * i]) && fin(row[2 * i + 1])) joints[r] = point(row[2 * i] / 100, row[2 * i + 1] / 100);
    });
    return joints;
  }

  // Use measured joints whenever available. The remaining geometry is an illustration
  // constrained by the measured extension, anchor, shoulder inclination and lean.
  function referencePose(f) {
    const rad = Math.PI / 180;
    const tilt = bound(first(f.shTilt, 0), -35, 35) * rad;
    const lean = bound(first(f.lean, 0), -40, 40) * rad;
    const sh = point(0.34 * Math.cos(tilt), 0.34 * Math.sin(tilt));
    const nose = point(first(f.headX, 0.17), first(f.headY, 0.38));
    const dWr = point(nose.x + first(f.ancX, -0.09), nose.y + first(f.ancY, -0.2));
    const elev = bound(first(f.bowElev, 6), -35, 35) * rad;
    const bWr = point(dWr.x + f.ext * Math.cos(elev), first(f.bowArmY, dWr.y + f.ext * Math.sin(elev)));
    const elbow = bound(first(f.elbAng, 10), -65, 65) * rad - elev;
    return {
      nose, bSh: sh, dSh: point(-sh.x, -sh.y),
      bEl: point(mix(sh.x, bWr.x, 0.5), mix(sh.y, bWr.y, 0.5) - 0.025),
      dEl: point(dWr.x - 0.58 * Math.cos(elbow), first(f.drawElbowY, dWr.y + 0.58 * Math.sin(elbow))),
      bWr, dWr, bHip: point(0.24 - Math.sin(lean), -Math.cos(lean)), dHip: point(-0.24 - Math.sin(lean), -Math.cos(lean)),
    };
  }

  function profileFor(shot, index, trace) {
    const f = { ...shot.summary, ...shot.features, ...shot.vals };
    for (const key of [...FormV2.COLS, "ancX", "bowElev", "drawLen", "bowArmY", "drawElbowY"]) if (fin(shot[key])) f[key] = shot[key];
    const tReleaseMs = first(shot.tReleaseMs, shot.releaseMs, seconds(shot.tS), shot.tMs,
      trace && Math.max(trace.start, trace.end - 800), 0);
    const holdMs = Math.max(0, first(f.holdMs, seconds(shot.holdS), fin(shot.anchorStartMs) ? tReleaseMs - shot.anchorStartMs : null, 1000));
    const drawMs = Math.max(0, first(f.drawMs, seconds(shot.drawS), fin(shot.drawStartMs) ? tReleaseMs - holdMs - shot.drawStartMs : null, 1200));
    const followMs = Math.max(0, first(f.followMs, seconds(shot.followS), 550));
    const phase = (id, label, startMs, endMs) => ({ id, label, startMs, endMs, durationMs: endMs - startMs });
    const phases = [
      phase("draw", "引き", tReleaseMs - holdMs - drawMs, tReleaseMs - holdMs),
      phase("hold", "フルドロー", tReleaseMs - holdMs, tReleaseMs),
      phase("follow", "フォロースルー", tReleaseMs, tReleaseMs + followMs),
    ];
    const tRelMs = grid(), frames = tRelMs.map(t => trace && trace.at(tReleaseMs + t));
    const captured = frames.filter(Boolean).length;
    const hold = frames.filter((p, i) => p && tRelMs[i] >= -Math.min(400, holdMs) && tRelMs[i] <= -50);
    if (!hold.length && frames[50]) hold.push(frames[50]);
    const stored = { ...unpackPose(shot.poseRel || shot.pr), ...unpackPose(shot.poseHold || shot.ps) };
    const measured = {};
    for (const role of roles) {
      const pts = hold.map(p => p[role]).filter(Boolean);
      if (pts.length) measured[role] = point(FormV2.median(pts.map(p => p.x)), FormV2.median(pts.map(p => p.y)));
    }
    const observed = { ...stored, ...measured };
    // Packed poses are rounded to 0.01 torso. The saved features retain 0.001.
    const ext = first(measured.bWr && measured.dWr && distance(measured.bWr, measured.dWr), f.ext, f.drawLen,
      stored.bWr && stored.dWr && distance(stored.bWr, stored.dWr), 1.48);
    const joints = { ...referencePose({ ...f, ext }), ...observed };
    const anchor = point(joints.dWr.x - joints.nose.x, joints.dWr.y - joints.nose.y);
    const bowArmY = joints.bWr.y, drawElbowY = joints.dEl.y;
    const after = frames.filter((p, i) => p && tRelMs[i] >= 250 && tRelMs[i] <= 450);
    const bowDy = medianOf(after.map(p => p.bWr.y - bowArmY), first(f.bowDy, 0));
    const relBack = medianOf(after.map(p => joints.dWr.x - p.dWr.x), first(f.relBack, 0));
    const creep = first(f.creep, 0);
    const series = { tRelMs, drawLen: [], bowArmY: [], drawElbowY: [], anchorDrift: [] };
    tRelMs.forEach((t, i) => {
      const p = frames[i];
      if (p) {
        series.drawLen.push(distance(p.bWr, p.dWr));
        series.bowArmY.push(p.bWr.y);
        series.drawElbowY.push(p.dEl.y);
        series.anchorDrift.push(p.nose ? Math.hypot(p.dWr.x - p.nose.x - anchor.x, p.dWr.y - p.nose.y - anchor.y)
          : distance(p.dWr, joints.dWr));
        return;
      }
      // A summary does not encode a time series. Smooth phase transitions reproduce
      // its timing and the recorded hold / follow values, without inventing tremor.
      const pull = smooth((t + holdMs + drawMs) / Math.max(1, drawMs));
      const settle = smooth((t + holdMs) / Math.max(1, holdMs));
      const release = smooth(t / 250), drop = smooth(t / 350);
      const relax = smooth((t - followMs) / 450);
      series.drawLen.push(Math.max(0, mix(ext * 0.35, ext - creep * (1 - settle), pull) + relBack * release - 0.2 * relax));
      series.bowArmY.push(bowArmY - 0.5 * (1 - pull) + bowDy * drop - 0.25 * relax);
      series.drawElbowY.push(drawElbowY - 0.4 * (1 - pull) + 0.1 * relBack * release - 0.12 * relax);
      series.anchorDrift.push((1 - pull) * 0.5 + Math.abs(creep) * (1 - settle) + Math.abs(relBack) * release);
    });
    // Interpolate short tracking gaps from their actual neighbors instead of drawing
    // a phase template through a measured trace. Keep them out of measuredSamples.
    let previous = -1;
    frames.forEach((p, i) => {
      if (!p) return;
      if (previous >= 0 && i - previous <= 4) {
        for (let j = previous + 1; j < i; j++) {
          for (const k of ["drawLen", "bowArmY", "drawElbowY", "anchorDrift"]) {
            series[k][j] = mix(series[k][previous], series[k][i], (j - previous) / (i - previous));
          }
        }
      }
      previous = i;
    });
    const source = !captured ? "summary" : captured === tRelMs.length ? "frames" : "mixed";
    const poseSource = Object.keys(measured).length ? "frames" : Object.keys(stored).length ? "stored" : "illustration";
    const label = !captured ? "記録した値から描いた参考曲線" : source === "mixed" ? "撮影した動き（一部は参考曲線）" : "撮影した動き";
    const tags = [];
    if (source !== "frames") tags.push({ code: source, label, severity: "info" });
    if (Object.keys(observed).length < roles.length) tags.push({ code: "poseEstimate", label: "姿勢に推定を含みます", severity: "info" });
    if (shot.typicality >= 1 || (shot.flags & 8)) tags.push({ code: "atypical", label: "ほかの射と動きが違います", severity: "notice" });
    const summary = {
      source, label, poseSource, measuredSamples: captured, drawMs, holdMs, followMs, ext, bowArmY, drawElbowY,
      ancY: measured.nose && measured.dWr ? anchor.y : first(f.ancY, anchor.y), bowDy, relBack, creep,
    };
    const profile = { index, kind: shot.kind || "shot", tReleaseMs, phases, series, tags,
      consistencyScore: tags.some(t => t.code === "atypical") ? 70 : 100, summary };
    return { profile, joints };
  }

  function extractShotProfile(shot, traceOrFrames, options = {}) {
    return profileFor(shot || {}, first(options.index, shot?.index, 0), capture(traceOrFrames, options)).profile;
  }

  // Compare a shot to the rest of the practice, never to an "ideal" form. Floors
  // keep rounded summary values and a zero MAD from magnifying tiny changes.
  const measures = [
    ["drawMs", "引きの時間", 150, "引き始めからアンカーまでの時間を比べてください。"],
    ["holdMs", "フルドローの時間", 200, "アンカーからリリースまでの間を見比べてください。"],
    ["followMs", "押し手を残した時間", 150, "リリース後に押し手が動く時点を見比べてください。"],
    ["ext", "引き尺の目安", 0.04, "リリース直前の両手の間隔を見比べてください。"],
    ["bowArmY", "押し手の高さ", 0.04, "押し手と肩の高さを見比べてください。"],
    ["drawElbowY", "引き手の肘の高さ", 0.04, "フルドローのときの肘の高さを見比べてください。"],
    ["ancY", "アンカーの高さ", 0.025, "引き手の手首と鼻の位置を見比べてください。"],
    ["bowDy", "押し手の上下動", 0.04, "リリース後の押し手の高さを見比べてください。"],
    ["relBack", "引き手の後ろへの動き", 0.04, "リリースの前後で引き手の動きを比べてください。"],
    ["creep", "引き尺の変化", 0.025, "フルドローの終わりに両手の間隔を比べてください。"],
  ];
  function assess(shots) {
    const diagnostics = [], outliers = new Set(), penalties = shots.map(() => 0);
    for (const [key, label, floor, advice] of measures) {
      const values = shots.map(s => s.summary[key]);
      const center = medianOf(values, 0);
      const dev = values.map(v => Math.abs(v - center));
      const scale = Math.max(floor, 1.4826 * medianOf(dev, 0));
      let count = 0;
      dev.forEach((delta, i) => {
        // The score reflects absolute repeatability, the tags reflect relative outliers.
        penalties[i] += Math.min(6, delta / floor) ** 2;
        if (delta <= 3 * scale || shots.length < 3) return;
        shots[i].tags.push({ code: key, label: label + "に差があります", severity: "notice" });
        outliers.add(i);
        count++;
      });
      if (count) diagnostics.push({ code: key, label, count, advice });
    }
    shots.forEach((s, i) => {
      if (s.tags.some(t => t.code === "atypical")) outliers.add(i);
      s.consistencyScore = Math.round(s.consistencyScore / (1 + 0.3 * Math.sqrt(penalties[i] / measures.length)));
    });
    const estimates = shots.filter(s => s.summary.source !== "frames").length;
    if (estimates) diagnostics.push({ code: "summary", label: "参考曲線を含む射", count: estimates,
      advice: "保存した時間と姿勢から補った部分は、撮影した動きと異なることがあります。" });
    if (shots.length < 3) diagnostics.push({ code: "fewShots", label: "比較できる射が少ないです", count: shots.length,
      advice: "3射以上で、ほかの射と差がある動きを確認できます。" });
    const best = shots.reduce((a, b) => !a || b.consistencyScore > a.consistencyScore ? b : a, null);
    return {
      bestShotIndex: best ? best.index : -1, outlierIndices: [...outliers].sort((a, b) => a - b),
      sessionConsistencyScore: shots.length ? Math.round(shots.reduce((sum, s) => sum + s.consistencyScore, 0) / shots.length) : 0,
      diagnostics,
    };
  }

  function sessionProfiles(recordOrShots, traceOrFrames) {
    const trace = capture(traceOrFrames, recordOptions(recordOrShots, traceOrFrames));
    const entries = shotsOf(recordOrShots).map((s, i) => profileFor(s, i, trace));
    const shots = entries.map(e => e.profile);
    return { entries, shots, assessment: assess(shots) };
  }

  function buildSessionEnvelope(recordOrShots, traceOrFrames) {
    const { shots, assessment } = sessionProfiles(recordOrShots, traceOrFrames);
    const tRelMs = grid(), median = {}, p25 = {}, p75 = {};
    for (const key of ["drawLen", "bowArmY", "drawElbowY"]) {
      const ribbon = q => tRelMs.map((_, i) => first(FormV2.quantile(shots.map(s => s.series[key][i]), q), 0));
      median[key] = ribbon(0.5);
      if (key !== "drawElbowY") {
        p25[key] = ribbon(0.25);
        p75[key] = ribbon(0.75);
      }
    }
    return { shotCount: shots.length, tRelMs, median, p25, p75, shots, ...assessment };
  }

  function compareTwoShots(recordOrShots, idxA, idxB, traceOrFrames) {
    const { entries } = sessionProfiles(recordOrShots, traceOrFrames);
    const pose = joints => ({ joints, segments: links.filter(([u, v]) => joints[u] && joints[v]).map(pair => pair.slice()) });
    const a = entries[idxA], b = entries[idxB];
    if (!a?.profile || !b?.profile) {
      return { idxA, idxB, profileA: null, profileB: null, poseA: pose({}), poseB: pose({}), jointDeltas: [], metricDiffs: [] };
    }
    const height = first(recordOrShots.heightCm, recordOrShots.formHeightCm, recordOrShots.cap?.heightCm, traceOrFrames?.heightCm, 170);
    const torso = bound(height, 100, 230) * FormV2.TORSO_PER_HEIGHT;
    const jointDeltas = roles.map((joint, i) => {
      const pa = a.joints[joint], pb = b.joints[joint];
      const dx = pb.x - pa.x, dy = pb.y - pa.y, distTorso = Math.hypot(dx, dy);
      return { joint, label: labels[i], dx, dy, distTorso, estCm: distTorso * torso };
    });
    const metricDiffs = measures.map(([key, label]) => {
      const valA = a.profile.summary[key], valB = b.profile.summary[key];
      // Differences have a direction, but a longer hold or a higher elbow is not intrinsically better.
      return { key, label, valA, valB, delta: valB - valA, unit: key.endsWith("Ms") ? "ms" : "胴", better: null };
    });
    return { idxA, idxB, profileA: a.profile, profileB: b.profile, poseA: pose(a.joints), poseB: pose(b.joints), jointDeltas, metricDiffs };
  }

  return Object.freeze({ extractShotProfile, buildSessionEnvelope, compareTwoShots });
})();
