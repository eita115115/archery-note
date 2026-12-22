"use strict";

/* Exercise the actual global-script build without a browser, device storage or network. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const fixture = require("./form-analyze-fixture.js");

const read = file => fs.readFileSync(path.resolve(__dirname, "..", file), "utf8");
const plain = value => JSON.parse(JSON.stringify(value));
function freeze(value) {
  if (value && typeof value === "object") {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
}
function finite(value) {
  if (typeof value === "number") assert(Number.isFinite(value), "non-finite engine output");
  else if (value && typeof value === "object") Object.values(value).forEach(finite);
}
function near(a, b, tol = 1e-8) {
  assert(Math.abs(a - b) <= tol, `${a} ≠ ${b} (±${tol})`);
}
function loadEngines() {
  const context = vm.createContext({});
  const execute = (source, filename) => vm.runInContext(source, context, { filename });
  execute('Date.now = Math.random = () => { throw Error("nondeterminism"); };', "purity");
  const gear = read("scripts/70-gear-settings.js");
  execute(gear.slice(gear.indexOf("function normGearText("), gear.indexOf("function aluminumDiaMm(")), "normGearText");
  for (const basename of ["20-scoring", "40-analysis-physics", "44-form-analyze", "44-form-record", "44-form-v3-core", "45-super-analytics"]) {
    const file = "scripts/" + basename + ".js";
    execute(read(file), file);
  }
  return execute("({SuperAnalytics, FormV3, FormV2, FormAnalyze, hitFromGlobal, simulateArrow, physicsProfile, solveZeroAngle})", "exports");
}
const { SuperAnalytics: api, FormV3, FormV2, FormAnalyze, hitFromGlobal, simulateArrow, physicsProfile, solveZeroAngle } = loadEngines();

function checkHeatmap() {
  assert(Object.isFrozen(api));
  const blank = api.computeImpactHeatmap([null, {}, { x: null, y: 0 }, { x: "", y: 0 }, { x: 0, y: NaN }], 122, "single");
  assert.equal(blank.n, 0);
  assert.equal(blank.maxDensity, 0);
  assert(blank.cells.every(d => d === 0));
  finite(blank);
  const one = api.computeImpactHeatmap(freeze([{ x: "2", y: 4 }, { s: 8 }]), 40, "single", { gridSize: 41, bandwidthCm: 2 });
  assert.equal(one.n, 1);
  assert.equal(one.ellipse90.rx, 0);
  near(one.peak.x, 2);
  near(one.peak.y, 4);
  near(one.maxDensity, 1 / (8 * Math.PI));
  near(one.cells[16 * 41 + 24] / one.maxDensity, Math.exp(-0.5));
  near(one.cells.reduce((a, b) => a + b, 0), 1, 1e-6);
  const pair = api.computeImpactHeatmap([{ x: -1, y: -1 }, { x: 1, y: 1 }], 40, "single");
  near(pair.ellipse50.rx, 2 * Math.sqrt(2 * Math.log(2)));
  near(pair.ellipse90.rx, 2 * Math.sqrt(2 * Math.log(10)));
  near(pair.ellipse90.ry, 0, 1e-7);
  near(pair.ellipse90.angleDeg, 45);
  near(pair.cep50Cm, Math.SQRT2);
  const triple = api.computeImpactHeatmap([22, 0, -22].map(y => hitFromGlobal(-1, y + 1, 40, "triple")), 40, "triple");
  assert.equal(triple.halfSpanCm, 10);
  assert.equal(triple.n, 3);
  near(triple.biasXCm, -1);
  near(triple.biasYCm, 1);
  const field = api.computeImpactHeatmap([{ x: 1, y: 2 }, { x: 1, y: -2 }, { x: -2, y: 0 }], 80, "field");
  assert.equal(field.halfSpanCm, 40);
  assert.equal(field.cells.length, field.gridSize ** 2);
  assert(field.ellipse50.ry > 0 && field.ellipse90.rx > field.ellipse50.rx);
  finite([one, pair, triple, field]);
}
function checkFatigue() {
  const input = freeze([{ ends: [
    [{ s: 10, x: 3, y: 0 }, { s: 8, x: -3, y: 0 }],
    [{ s: 9 }, { s: 7 }],
    [{ s: 8, x: 0, y: 2 }, { s: 6, x: null, y: 0 }],
    [{ s: 7 }, { s: 5 }],
  ] }, null, { ends: [] }]);
  const result = api.analyzeEndFatigue(input);
  const { byEnd, byArrowOrder, summary } = result;
  assert.equal(result.sessionCount, 1);
  assert.deepEqual(plain(byEnd.map(e => e.avgScore)), [9, 8, 7, 6]);
  near(byEnd[0].rmsCm, 3);
  near(byEnd[0].tenRate, 0.5);
  assert.equal(byEnd[1].rmsCm, null);
  near(byEnd[2].rmsCm, 0);
  near(byEnd[3].deltaFromStart, -3);
  near(byArrowOrder[1].deltaFromFirst, -2);
  assert.equal(byArrowOrder[1].arrowCount, 4);
  near(summary.endSlope, -1);
  near(summary.firstHalfAvg, 8.5);
  near(summary.secondHalfAvg, 6.5);
  near(summary.lateEndDrop, 2);
  assert.equal(summary.weakestSlotIndex, 1);
  assert.match(summary.headline, /下がり/);
  assert.match(summary.detail, /2本目/);
  assert.equal(api.analyzeEndFatigue([{ ends: [[{ s: 6 }]], faceType: "field" }]).byEnd[0].tenRate, 1);
  finite([result, api.analyzeEndFatigue([])]);
}
const setup = freeze({ id: "setup", arrowSpeed: 65, arrowWeight: 340, arrowDia: 5.7, calibH70: 1.3 });
function checkWind() {
  const wind = options => api.computeWindBallistics(setup, 70, freeze(options));
  const calm = wind({ speedMs: 0 });
  assert(calm.compass12.every(p => p.driftXCm === 0 && p.driftYCm === 0));
  near(calm.sightAdjCmY, 0);
  assert.equal(calm.clickTextX, "調整なし");
  const right = wind({}), left = wind({ angleDeg: -90 });
  assert(right.driftXCm < 0 && left.driftXCm > 0);
  near(right.driftXCm, -left.driftXCm);
  near(right.driftYCm, left.driftYCm);
  assert.equal(new Set(right.compass12.map(p => p.clockHour)).size, 12);
  near(right.compass12.find(p => p.clockHour === 3).driftXCm, right.driftXCm);
  const head = right.compass12.find(p => p.clockHour === 12);
  assert(head.driftXCm === 0 && head.driftYCm < 0);
  assert(right.compass12.find(p => p.clockHour === 6).driftYCm > 0);
  const phys = physicsProfile(setup);
  const theta = solveZeroAngle(70, phys, null, -0.1, -0.3);
  const ref = simulateArrow(70, theta, phys, { down: 0, side: -3 }, -0.1);
  near(right.flightTimeSec, ref.t);
  near(right.impactSpeedMps, ref.speed);
  near(right.driftXCm, 100 * ref.z);
  near(right.driftYCm, 100 * (ref.y - simulateArrow(70, theta, phys, null, -0.1).y));
  near(right.sightAdjCmX, right.driftXCm * 85 / 7000);
  near(right.ringEquivalent, Math.hypot(right.driftXCm, right.driftYCm) / 6.1);
  assert.match(right.clickTextX, /左.*クリック/);
  near(wind({ pcal: { wind: { factor: 1.25 } } }).driftXCm, right.driftXCm * 1.25);
  assert.match(wind({ angleDeg: 0, pcal: { click: { v70: 1 } } }).clickTextY, /下.*履歴推定/);
  finite([calm, left, right]);
}
function checkSight() {
  const curve = api.computeSightCurve(setup, freeze([
    { dist: "30", v: "３０.０" }, { dist: 30, v: 300 }, { distM: 30, mark: 30 },
    { dist: 50, v: 47 }, { dist: 70, v: 52 }, { dist: 50, v: "x" }, { dist: 60, v: 500, setupId: "other" },
  ]));
  assert.equal(curve.points.filter(p => p.measured).length, 3);
  assert.equal(curve.interpolate(30).mark, 30);
  near(curve.interpolate(50).confidence, 1);
  assert(curve.interpolate(40).confidence > curve.interpolate(85).confidence);
  for (let d = 30; d < 70; d++) {
    const a = curve.interpolate(d);
    assert(a.mark < curve.interpolate(d + 1).mark);
    near((curve.interpolate(d + 0.001).mark - curve.interpolate(d - 0.001).mark) / 0.002, a.slopePerMeter, 1e-4);
  }
  const sparse = api.computeSightCurve(setup, [{ dist: 20, v: 70 }, { dist: 80, v: 10 }]);
  for (let d = 20; d < 80; d++) assert(sparse.interpolate(d).mark > sparse.interpolate(d + 1).mark);
  const single = api.computeSightCurve(setup, [{ dist: 50, v: 0 }]);
  near(single.interpolate(50).mark, 0);
  assert(single.interpolate(70).mark > single.interpolate(50).mark);
  const empty = api.computeSightCurve({}, []);
  assert.equal(empty.interpolate(35).confidence, 0);
  finite([empty, sparse, single, curve]);
}

function checkMatches() {
  const m = api.match;
  assert(Object.isFrozen(m));
  const end = score => freeze(Array.from({ length: 3 }, () => ({ s: score })));
  let s = m.createMatch({});
  const start = freeze(s);
  for (const score of [10, 8, 9, 10, 8]) s = m.scoreSet(freeze(s), end(score), end(9));
  assert.equal(start.sets.length, 0);
  assert.equal(s.userPoints, 5);
  assert.equal(s.opponentPoints, 5);
  assert.equal(s.status, "shootoff");
  const tie = m.resolveShootoff(s, { s: 10 }, { s: 10 });
  assert.equal(tie.status, "shootoff");
  assert.equal(m.resolveShootoff(tie, { s: 9, x: 0, y: 1 }, { s: 9, x: 1, y: 0 }).status, "shootoff");
  const won = m.resolveShootoff(tie, { s: 10, x: 0.1, y: 0.1 }, { s: 10, x: 0, y: 1 });
  assert.equal(won.status, "finished");
  assert.equal(won.winner, "user");
  assert.equal(won.userPoints, 6);
  assert.equal(m.resolveShootoff(s, { s: 8 }, { s: 9 }).winner, "opponent");
  assert.equal(m.scoreSet(won, end(8), end(10)), won);
  const ghostSession = freeze({ ends: [[...end(8), ...end(9)]] });
  assert.equal(m.ghostEndsFromSession(ghostSession, 3).length, 2);
  const ghost = m.createMatch({ ghostSession, opponentMode: "ghost" });
  assert.equal(m.scoreSet(m.scoreSet(ghost, end(10)), end(10)).opponentTotal, 51);
  const short = m.createMatch({ ghostSession: { ends: [[{ s: 7 }, { s: 8 }]] } });
  assert.equal(m.scoreSet(short, end(10)).opponentTotal, 22);
  let target = m.createMatch({ opponentMode: "target", targetAvg: 8.5 });
  for (let i = 0; i < 3; i++) target = m.scoreSet(target, end(10));
  assert.equal(target.opponentTotal, 77);
  assert.equal(target.winner, "user");
  let compound = m.createMatch({ format: "compound_15" });
  assert.equal(m.scoreSet(compound, [{ s: 10 }], end(9)), compound);
  for (let i = 0; i < 4; i++) compound = m.scoreSet(compound, end(10), end(10));
  assert.equal(compound.status, "playing");
  assert.equal(m.scoreSet(compound, end(9), end(9)).status, "shootoff");
  compound = m.scoreSet(compound, end(9), end(8));
  assert.equal(compound.userTotal, 147);
  assert.equal(compound.opponentTotal, 144);
  assert.equal(compound.winner, "user");
  assert.equal(compound.arrowCount, 15);
}

function checkForm() {
  assert(Object.isFrozen(FormV3));
  const group = fixture.makeCapture({ seed: 7, fps: 30, torsoPx: 200, cx: 300, cy: 420,
    events: [{ kind: "shot", holdMs: 3400 }, { kind: "shot", holdMs: 2900, anchorDy: -0.07 }] });
  const frames = freeze(fixture.toFrames(group.poses));
  assert.equal(frames.find(f => f.landmarks).landmarks.length, 33);
  const buffer = FormV2.makeBuffer();
  for (const f of frames) buffer.push(f.tMs, f.landmarks, 1280, 720);
  const packed = buffer.pack("right"), before = JSON.stringify(packed);
  const shots = freeze(FormAnalyze.analyzePacked(packed, { fps: 30 }).shots);
  assert.equal(shots.length, 2);
  const raw = FormV3.extractShotProfile(shots[0], frames);
  assert.equal(raw.summary.source, "frames");
  assert.equal(raw.summary.poseSource, "frames");
  near(raw.tReleaseMs, shots[0].releaseMs);
  near(raw.phases[1].durationMs, shots[0].holdMs);
  const env = FormV3.buildSessionEnvelope(shots, packed);
  near(FormV3.extractShotProfile(shots[0], buffer).summary.ext, raw.summary.ext, 1e-5);
  assert.equal(env.shotCount, 2);
  assert.equal(env.tRelMs.length, 67);
  assert.equal(env.tRelMs[0], -2500);
  assert.equal(env.tRelMs[50], 0);
  assert.equal(env.tRelMs[66], 800);
  for (let i = 0; i < env.tRelMs.length; i++) {
    near(env.shots[0].series.drawLen[i], raw.series.drawLen[i], 1e-5);
    for (const key of ["drawLen", "bowArmY"]) {
      assert(env.p25[key][i] <= env.median[key][i] && env.median[key][i] <= env.p75[key][i]);
      near(env.median[key][i], (env.shots[0].series[key][i] + env.shots[1].series[key][i]) / 2);
    }
  }
  const cmp = FormV3.compareTwoShots(shots, 0, 1, packed);
  assert.equal(cmp.jointDeltas.length, 9);
  assert(cmp.poseA.segments.every(([a, b]) => cmp.poseA.joints[a] && cmp.poseA.joints[b]));
  for (const d of cmp.jointDeltas) {
    near(d.dx, cmp.poseB.joints[d.joint].x - cmp.poseA.joints[d.joint].x);
    near(d.distTorso, Math.hypot(d.dx, d.dy));
    near(d.estCm, d.distTorso * 170 * 0.288);
  }
  assert.equal(JSON.stringify(packed), before);
  const mirrored = fixture.toFrames(group.poses, { mirror: true, handedness: "left" });
  const other = FormV3.extractShotProfile(shots[0], mirrored, { handedness: "left" });
  near(raw.summary.ext, other.summary.ext);
  const prepared = FormAnalyze.prepare(packed, { fps: 30 });
  assert.equal(FormV3.extractShotProfile(shots[0], prepared).summary.source, "frames");

  const v2 = freeze(JSON.parse(read("tests/fixtures/storage/archery-note-v1-form-analyses-v2.json")).formAnalyses.find(r => r.v2));
  const saved = FormV3.buildSessionEnvelope(v2);
  assert.equal(saved.shotCount, FormV2.read(v2).compared.length);
  assert.equal(saved.shots[0].tReleaseMs, 7690);
  near(saved.shots[0].summary.holdMs, 3570);
  assert.equal(saved.shots[0].summary.source, "summary");
  near(saved.shots[0].series.drawLen[50], FormV2.read(v2).compared[0].vals.ext);
  const savedCompare = FormV3.compareTwoShots(v2, 0, 1);
  assert.equal(savedCompare.profileA.summary.poseSource, "stored");
  near(savedCompare.poseA.joints.nose.x, v2.v2.ps[0][0] / 100);
  const summaries = freeze({ v2: { shots: [1000, 1100, 1050, 5000].map((holdMs, i) => ({
    releaseMs: i * 8000 + 3000, holdMs, drawMs: 1200, followMs: 670, ext: 1.3 + 0.01 * i, ancY: -0.25 + 0.02 * i,
  })) } });
  const derived = FormV3.buildSessionEnvelope(summaries);
  assert(derived.shots.every(p => p.summary.poseSource === "illustration" && p.tags.some(t => t.code === "summary")));
  assert(derived.diagnostics.some(d => d.code === "holdMs" && d.count === 1));
  assert.deepEqual(plain(derived.outlierIndices), [3]);
  assert(derived.sessionConsistencyScore < 100 && derived.bestShotIndex !== 3);
  const compared = FormV3.compareTwoShots(summaries, 0, 3);
  assert.deepEqual(compared.profileB, derived.shots[3]);
  near(compared.metricDiffs.find(m => m.key === "holdMs").delta, 4000);
  assert(compared.jointDeltas.some(d => d.distTorso > 0));
  const broken = FormV3.buildSessionEnvelope([{ holdMs: NaN, drawMs: null }], [{ tMs: 5, landmarks: [] }]);
  assert.equal(FormV3.buildSessionEnvelope([]).bestShotIndex, -1);
  assert.equal(FormV3.compareTwoShots([], 0, 1).jointDeltas.length, 0);
  finite([env, cmp, saved, savedCompare, derived, compared, broken]);
  assert.deepEqual(FormV3.buildSessionEnvelope(summaries), derived);
}

function memoryStore() {
  const values = new Map(), writes = [];
  const storage = {
    values, writes, quota: Infinity,
    getItem: key => values.get(key) ?? null,
    setItem(key, value) {
      const total = [...values].reduce((n, [k, v]) => n + (k === key ? 0 : v.length), value.length);
      if (total > storage.quota) throw new Error("QuotaExceededError");
      writes.push(key);
      values.set(key, value);
    },
    removeItem(key) { values.delete(key); },
  };
  return storage;
}
function boot(storage) {
  // Hold the clock fixed to exercise multiple edits and saves in the same millisecond.
  const context = vm.createContext({ localStorage: storage, setTimeout: () => 1, clearTimeout() {},
    console: { warn() {}, error() {} } });
  vm.runInContext("Date.now = () => 1800000000000;", context);
  vm.runInContext(read("scripts/10-storage-native.js"), context, { filename: "10-storage-native.js" });
  return vm.runInContext(`({ KEY, SNAP_KEY, ACTIVE_KEY, db, save, saveActiveFast, flushPendingSave, readSnapshots, writeSafetySnapshot,
    getRev: () => DB_REV, replace: data => {db = normalizeDb(data);}, normalizeDb, blankDb, storageUsage })`, context);
}
function checkStorage() {
  const storage = memoryStore(), first = boot(storage);
  const { KEY, ACTIVE_KEY, SNAP_KEY } = first;
  assert.equal(ACTIVE_KEY, "archeryNote.active.v1");
  assert.equal(first.blankDb().settings.ghostOverlay, false);
  assert.equal(first.normalizeDb({ settings: {} }).settings.quickWind, null);
  first.db.sessions = Array.from({ length: 1001 }, (_, i) => ({ id: "session" + i, ends: [[{ s: 9 }]] }));
  first.db.active = { id: "round", cur: [], ends: [] };
  first.db.settings.quickWind = { speedMs: 3, angleDeg: 90 };
  assert(first.save("begin"));
  const main = storage.getItem(KEY), rev = first.getRev();
  storage.writes.length = 0;
  first.db.sessions[0].toJSON = () => { throw new Error("history serialized on fast path"); };
  first.db.active.cur.push({ s: "10", x: "1", y: "0" });
  assert(first.saveActiveFast("arrow-add"));
  assert.deepEqual(storage.writes, [ACTIVE_KEY]);
  assert.equal(storage.getItem(KEY), main);
  assert.equal(first.getRev(), rev + 1);
  const fast = JSON.parse(storage.getItem(ACTIVE_KEY));
  assert.deepEqual(Object.keys(fast).sort(), ["active", "rev", "ts"]);
  assert(storage.getItem(ACTIVE_KEY).length < main.length / 100);
  const recovered = boot(storage);
  assert.equal(recovered.db.sessions.length, 1001);
  assert.equal(recovered.db.active.cur[0].x, 1);
  assert.equal(recovered.db.settings.quickWind.speedMs, 3);
  assert.equal(recovered.getRev(), fast.rev);
  assert.equal(recovered.db.schema, 5);
  for (const bad of ["{", JSON.stringify({ ...fast, ts: fast.ts - 1 }), JSON.stringify({ ...fast, active: { id: "bad" } })]) {
    storage.setItem(ACTIVE_KEY, bad);
    assert.equal(boot(storage).db.active.cur.length, 0);
    assert.equal(storage.getItem(KEY), main);
  }
  storage.setItem(ACTIVE_KEY, JSON.stringify({ ...fast, ts: fast.ts + 1, rev: 0 }));
  assert.equal(boot(storage).db.active.cur.length, 1);
  storage.setItem(ACTIVE_KEY, JSON.stringify(fast));
  storage.quota = 0;
  recovered.db.active.cur.push({ s: 9 });
  assert.equal(recovered.saveActiveFast("full"), false);
  assert.equal(recovered.save("failed-full"), false);
  assert.equal(storage.getItem(KEY), main);
  assert.deepEqual(JSON.parse(storage.getItem(ACTIVE_KEY)), fast);
  storage.quota = Infinity;
  recovered.db.active = null;
  assert(recovered.save("finish"));
  assert.equal(storage.getItem(ACTIVE_KEY), null);
  storage.setItem(ACTIVE_KEY, JSON.stringify(fast)); // interrupted post-commit cleanup
  assert.equal(boot(storage).db.active, null);
  for (const reason of ["import", "restore", "json-export", "restore-trash", "reset"]) {
    const current = boot(storage);
    current.db.active = { id: reason, cur: [{ s: 10 }], ends: [] };
    assert(current.saveActiveFast(reason));
    if (reason !== "json-export") current.replace({ sessions: [{ id: reason }], active: null });
    assert(current.save({ reason, forceSnapshot: true }));
    assert.equal(storage.getItem(ACTIVE_KEY), null);
    assert.equal(boot(storage).db.active?.id ?? null, reason === "json-export" ? reason : null);
  }
  const flushCase = boot(storage);
  flushCase.db.active = { id: "flush-sync", cur: [{ s: 10 }], ends: [] };
  assert(flushCase.saveActiveFast("arrow-add"));
  assert.notEqual(storage.getItem(ACTIVE_KEY), null);
  flushCase.flushPendingSave();
  assert.equal(storage.getItem(ACTIVE_KEY), null);
  assert.equal(JSON.parse(storage.getItem(KEY)).active.id, "flush-sync");

  const snapshots = memoryStore(), legacy = { ts: 1700000000000, reason: "legacy", hash: "stored", data: { sessions: [{ id: "old" }] } };
  snapshots.setItem(SNAP_KEY, JSON.stringify([legacy]));
  const app = boot(snapshots);
  assert.equal(app.readSnapshots()[0].data.sessions[0].id, "old");
  assert.equal(snapshots.writes.length, 1);
  for (let i = 1; i <= 2; i++) {
    app.db.settings.eyeSight = 800 + i;
    assert(app.writeSafetySnapshot("snapshot" + i, true));
  }
  const keys = [0, 1, 2].map(i => "archeryNote.snap." + i);
  assert(keys.every(k => JSON.parse(snapshots.getItem(k)).data));
  assert.equal(app.readSnapshots().length, 3);
  assert.equal(app.readSnapshots()[2].reason, "legacy");
  assert.equal(app.storageUsage().bytes, [...snapshots.values.values()].reduce((sum, s) => sum + s.length * 2, 0));
  const before = new Map(snapshots.values);
  snapshots.quota = app.storageUsage().bytes / 2;
  app.db.sessions = [{ id: "enormous", note: "z".repeat(6000) }];
  assert.equal(app.save("oversized"), false);
  assert.deepEqual(snapshots.values, before);
  app.db.sessions = [{ id: "new" }];
  assert(app.save("quota"));
  assert(app.readSnapshots().length > 0 && app.readSnapshots().length < 3);
  assert.equal(boot(snapshots).db.sessions[0].id, "new");
  snapshots.quota = Infinity;
  assert(app.writeSafetySnapshot("import-before", true));
  snapshots.quota = app.storageUsage().bytes / 2;
  app.db.sessions.push({ id: "change", note: "q".repeat(200) });
  app.writeSafetySnapshot("after", true);
  assert(app.readSnapshots().some(s => s.reason === "import-before"));
  snapshots.values.delete(SNAP_KEY);
  assert(boot(snapshots).readSnapshots().some(s => s.reason === "import-before"));

  const bounded = memoryStore(), rolling = boot(bounded);
  for (let i = 0; i < 3; i++) {
    rolling.db.settings.eyeSight = 810 + i;
    assert(rolling.writeSafetySnapshot("saved" + i, true));
  }
  bounded.quota = rolling.storageUsage().bytes / 2;
  rolling.db.sessions.push({ id: "latest", note: "x".repeat(200) });
  assert(rolling.writeSafetySnapshot("latest", true));
  const surviving = boot(bounded).readSnapshots();
  assert.equal(surviving.length, 2);
  assert.equal(surviving[0].data.sessions[0].id, "latest");
  assert.equal(surviving[1].reason, "saved2");

  // Migration need not temporarily fit both formats on a nearly full device.
  const tight = memoryStore();
  const rows = [1, 2, 3].map(i => ({ ...legacy, hash: "h" + i, ts: legacy.ts - i,
    data: { sessions: [{ id: "history" + i, note: "z".repeat(1500) }] } }));
  tight.setItem(SNAP_KEY, JSON.stringify(rows));
  const old = boot(tight);
  tight.quota = old.storageUsage().bytes / 2 + 5;
  assert(old.writeSafetySnapshot("manual", true));
  assert.equal(old.readSnapshots().length, 3);
  assert.equal(old.readSnapshots()[0].reason, "manual");
  tight.quota = Infinity;
  old.db.settings.eyeSight = 910;
  assert(old.writeSafetySnapshot("next", true));
  assert(keys.every(k => tight.getItem(k)));
  assert(old.readSnapshots().some(s => s.reason === "manual"));
  const saved = new Map(tight.values);
  tight.quota = old.storageUsage().bytes / 2;
  old.db.active = { id: "enormous", ends: [], cur: [{ s: 8, note: "z".repeat(10000) }] };
  assert.equal(old.saveActiveFast("no space"), false);
  assert.deepEqual(tight.values, saved);
  old.db.active.cur = [{ s: 10 }];
  assert(old.saveActiveFast("quota recovery"));
  assert.equal(boot(tight).db.active.cur[0].s, 10);
}

async function checkWorker() {
  const handlers = {}, puts = [], timers = new Map(), matches = [];
  let cached = { name: "cached" }, fetches = 0, resolveFetch, rejectFetch;
  const context = vm.createContext({
    URL,
    self: { location: { origin: "https://range.test" }, addEventListener: (kind, fn) => { handlers[kind] = fn; } },
    setTimeout(fn, ms) { assert.equal(ms, 2500); timers.set(fn, ms); return fn; },
    clearTimeout(fn) { timers.delete(fn); },
    fetch() {
      fetches++;
      return new Promise((resolve, reject) => { resolveFetch = resolve; rejectFetch = reject; });
    },
    caches: {
      match: async (req, opts) => { matches.push([req, opts]); return cached; },
      open: async key => ({
        match: async () => { assert.match(key, /^archery-note-pose-/); return cached; },
        put: async (req, res) => { puts.push([key, req, res]); },
      }),
    },
  });
  vm.runInContext(read("sw.js"), context, { filename: "sw.js" });
  const request = (path, mode, method = "GET") => {
    const result = { background: [] };
    handlers.fetch({
      request: { url: "https://range.test/" + path, method, mode },
      respondWith: p => { result.response = p; }, waitUntil: p => { result.background.push(p); },
    });
    return result;
  };
  function timeout() {
    assert.equal(timers.size, 1);
    for (const fn of timers.keys()) fn();
  }
  const fresh = { status: 200, ok: true, clone: () => "fresh-copy" };
  const slow = request("app/", "navigate");
  timeout();
  assert.equal(await slow.response, cached);
  assert.equal(matches[0][0], "./index.html");
  assert.equal(puts.length, 0);
  resolveFetch(fresh);
  await Promise.all(slow.background);
  assert.match(puts[0][0], /^archery-note-v\d+$/);
  assert.equal(puts[0][2], "fresh-copy");
  const fast = request("style.min.css");
  resolveFetch(fresh);
  assert.equal(await fast.response, fresh);
  await Promise.all(fast.background);
  assert.equal(timers.size, 0);
  const offline = request("script.js?v=2");
  rejectFetch(new Error("offline"));
  assert.equal(await offline.response, cached);
  assert(matches[1][1].ignoreSearch);
  const count = fetches;
  assert.equal(await request("assets/pose/model.task").response, cached);
  assert.equal(request("api", "cors", "POST").response, undefined);
  assert.equal(fetches, count);
  cached = undefined;
  const uncached = request("first.js");
  timeout();
  await new Promise(resolve => setImmediate(resolve));
  resolveFetch(fresh);
  assert.equal(await uncached.response, fresh);
  await Promise.all(uncached.background);
  const missed = request("missing");
  rejectFetch(new Error("offline"));
  await assert.rejects(missed.response, /offline/);
  await Promise.all(missed.background);
  const query = request("version.json?ts=1");
  resolveFetch(fresh);
  assert.equal(await query.response, fresh);
  assert.equal(puts.length, 3);
  assert.equal(timers.size, 0);
}

async function main() {
  for (const test of [checkHeatmap, checkFatigue, checkWind, checkSight, checkMatches, checkForm, checkStorage, checkWorker]) {
    await test();
    console.log("  ok  " + test.name);
  }
  console.log("Super engine checks OK");
}
const watchdog = setTimeout(() => { throw new Error("Super engine checks stalled"); }, 30000);
main().catch(err => {
  console.error(err);
  process.exitCode = 1;
}).finally(() => clearTimeout(watchdog));
