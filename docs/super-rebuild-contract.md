# Archery Note v2 Super-Rebuild Architecture Contract

- **Branch**: `feat/super-rebuild-v2` (experimental full rebuild branched from `origin/main` `0e69bec`, v135)
- **Status**: Phase 1 parallel execution contract (Domain A: Core Engines & Runtime / Domain B: Optical Range Instrument UI & Interactive Studios)

## 1. Sacred Invariants (Never Break)

1. **Scoring parity**: `scripts/20-scoring.js` stays untouched. Visible arrow circle (`arrowMarkRadius` / `markCircle`) and WA line-cutter scoring (`lineCutRadius`, `scoreAt`, `hitFromGlobal`) stay 100% identical.
2. **Existing data preservation**: `archeryNote.v1` (`SCHEMA_VER = 5`) is never wiped or destructively migrated. All new fields are strictly additive and optional. Existing data loads, saves, imports, and exports cleanly.
3. **Mobile-first range usability**: Primary iPhone shooting flow (`320px–480px`) stays fast, thumb-zone friendly, `13px+` text, `44px+` touch targets, outdoor readable, plus adaptive desktop split-cockpit workspace at `>=900px`.
4. **Architecture & CSP**: Vanilla JS global `<script>` concatenation order (no ESM `import`/`export`, no bundler, no external CDN assets). Respect the strict CSP in `index.html`. Use LF line endings.

## 2. File Ownership (Strictly Non-Overlapping)

| Owner                            | Files                                                                                                                                                                                                                                                                                                                                |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Domain A (`gpt-6.3-astra`)**   | `sw.js`, `scripts/10-storage-native.js`, `scripts/44-form-v3-core.js`, `scripts/45-super-analytics.js`, `tools/check-super-engines.js`                                                                                                                                                                                               |
| **Domain B (`claude-opus-5-6`)** | `index.html`, `style.css`, `style.min.css`, `scripts/55-super-ui.js`, `scripts/56-super-analysis-ui.js`, `scripts/57-super-form-v3-ui.js`, and integration hooks in `scripts/50-record-view.js`, `scripts/47-form-v2-view.js`, `scripts/60-history-sight-view.js`, `scripts/70-gear-settings.js`, `scripts/90-init.js`               |
| **Integration (Parent)**         | Adding the 5 new script paths into `sw.js` (`APP_SCRIPTS`), `tools/build-native-web.js`, and `tools/check-distribution.js` (`check:pwa` / `check:distribution` alignment), merging both worktrees, running full verification                                                                                                         |
| **Frozen (Neither touches)**     | `scripts/20-scoring.js`, `scripts/30-target-svg.js`, `scripts/40-analysis-physics.js`, `scripts/44-form-analyze.js`, `scripts/44-form-record.js`, `scripts/45-analysis-core.js`, `scripts/46-form-core.js`, `scripts/47-form-view.js`, `scripts/48-gamification.js`, `scripts/49-todays-result.js`, `docs/super-rebuild-contract.md` |

## 3. Script Load Order (`index.html`)

Insert the 5 new scripts in this exact order (keeping all existing scripts in their current relative order):

1. `scripts/44-form-v3-core.js` (immediately after `scripts/44-form-record.js`) -> defines frozen global `FormV3`
2. `scripts/45-super-analytics.js` (immediately after `scripts/45-analysis-core.js`) -> defines frozen global `SuperAnalytics`
3. `scripts/55-super-ui.js` (immediately after `scripts/50-record-view.js`) -> defines global `SuperRangeUI`
4. `scripts/56-super-analysis-ui.js` (immediately after `scripts/55-super-ui.js`) -> defines global `SuperAnalysisUI`
5. `scripts/57-super-form-v3-ui.js` (immediately after `scripts/56-super-analysis-ui.js`) -> defines global `SuperFormV3UI`

## 4. Domain A Contract (Core Engines, Storage & Offline Runtime)

### 4.1 `sw.js`

- Network-first with a **2,500ms timeout** (`Promise.race` / `AbortController`) falling back to `caches.match`, silently refreshing `CACHE` if the network resolves after the fallback.
- Keep `POSE_CACHE` cache-first behavior unchanged.
- Keep `const CACHE_PREFIX = "archery-note-v";` and the cleanup filter `key.startsWith(CACHE_PREFIX) && key !== CACHE` intact so `npm run check:pwa` passes.
- **Leave `APP_SCRIPTS` unchanged in Worktree A** so `check:pwa` stays green in isolation (the parent integration commit updates `APP_SCRIPTS`, `tools/build-native-web.js`, and `tools/check-distribution.js` together).

### 4.2 `scripts/10-storage-native.js`

- Add `ACTIVE_KEY = "archeryNote.active.v1"` fast-path persistence:
  - Expose `saveActiveFast(reason)` which writes ONLY `db.active` plus lightweight metadata (`{ rev, ts, active }`) so every arrow tap during active recording writes ~2 KB instead of full `db` (~1–2 MB for 1,000 sessions).
  - `load()` transparently restores the fresher `active` state from `ACTIVE_KEY` if its metadata is newer than the main `KEY` payload (without deleting or corrupting existing data).
  - Full `save()` / session end / clear / import / export syncs and clears `ACTIVE_KEY` atomically so `db` and `ACTIVE_KEY` never drift.
- Store safety snapshots in separate indexed keys (`archeryNote.snap.0` .. `archeryNote.snap.2`) with quota-aware fallback and backward-compatible read of legacy `SNAP_KEY` (`archeryNote.snapshots.v1`) so existing snapshots are never lost and `npm run check:storage` passes 100%.
- Add optional additive settings defaults in `blankDb().settings` (merged safely in `normalizeDb`):
  - `ghostOverlay: false`
  - `quickWind: null`

### 4.3 `scripts/45-super-analytics.js` (Pure, zero DOM, frozen global `SuperAnalytics`)

- Must not touch DOM, storage, or mutate inputs. Must ignore coordless arrows (`!coordIsNumber(a.x) || !coordIsNumber(a.y)`) in spatial calculations.
- `computeImpactHeatmap(arrows, faceD, faceType, options?)`
  - Real Gaussian KDE density grid + exact 2x2 covariance eigen-decomposition for 50% / 90% CEP ellipses.
  - Returns: `{ n, gridSize, halfSpanCm, maxDensity, cells, peak: { x, y, density }, mean: { x, y }, cep50Cm, cep90Cm, ellipse50: { cx, cy, rx, ry, angleDeg }, ellipse90: { cx, cy, rx, ry, angleDeg }, spreadX, spreadY, biasXCm, biasYCm }`
- `analyzeEndFatigue(sessions, options?)`
  - Returns: `{ sessionCount, byEnd: [{ endIndex, label, arrowCount, avgScore, tenRate, rmsCm, deltaFromStart }], byArrowOrder: [{ orderIndex, label, arrowCount, avgScore, rmsCm, deltaFromFirst }], summary: { endSlope, firstHalfAvg, secondHalfAvg, lateEndDrop, weakestSlotIndex, headline, detail } }`
- `computeWindBallistics(setup, distM, options?)`
  - Uses real RK4-3D ballistic helpers from `scripts/40-analysis-physics.js` (`physicsProfile`, `simulateArrow`, `solveZeroAngle`, `personalPhysicsCalibration`, `sightClickText`).
  - Options: `{ speedMs = 3, angleDeg = 90, eyeMm = 850, pcal = null }`
  - Returns: `{ distM, speedMs, angleDeg, driftXCm, driftYCm, flightTimeSec, impactSpeedMps, sightAdjCmX, sightAdjCmY, clickTextX, clickTextY, ringEquivalent, compass12: [{ clockHour, angleDeg, driftXCm, driftYCm }] }`
- `computeSightCurve(setup, sightMarks, options?)`
  - Returns: `{ points: [{ distM, mark, measured }], minDistM, maxDistM, interpolate(distM) -> { mark, slopePerMeter, confidence } }`
- `match`:
  - `createMatch({ format, arrowsPerEnd, targetPoints, opponentMode, ghostSession, targetAvg })` (`format`: `"recurve_set"` | `"compound_15"`)
  - `ghostEndsFromSession(session, arrowsPerEnd)` -> array of opponent ends (each array of `{ s, X, x?, y? }`)
  - `scoreSet(state, userArrows, opponentArrows?)` -> WA Recurve Set System (2 pts win / 1 pt tie / 0 loss, first to `targetPoints = 6`, 5-5 triggers `status: "shootoff"`) and Compound cumulative 15-arrow scoring
  - `resolveShootoff(state, userArrow, oppArrow)` -> highest score wins; on equal score, smallest radial distance `Math.hypot(x, y)` wins

### 4.4 `scripts/44-form-v3-core.js` (Pure, zero DOM, frozen global `FormV3`)

- Works seamlessly on BOTH raw packed capture frames AND stored `formAnalyses` v2 records/shot summaries. Must not touch DOM, storage, or mutate inputs.
- `extractShotProfile(shot, traceOrFrames, options?)`
  - Returns: `{ index, kind, tReleaseMs, phases: [{ id, label, startMs, endMs, durationMs }], series: { tRelMs, drawLen, bowArmY, drawElbowY, anchorDrift }, tags: [{ code, label, severity }], consistencyScore, summary }`
- `buildSessionEnvelope(recordOrShots, traceOrFrames)`
  - Release-aligned (`tRelMs` from `-2500` to `+800` ms on a 50ms grid).
  - Returns: `{ shotCount, tRelMs, median: { drawLen, bowArmY, drawElbowY }, p25: { drawLen, bowArmY }, p75: { drawLen, bowArmY }, shots, bestShotIndex, outlierIndices, sessionConsistencyScore, diagnostics: [{ code, label, count, advice }] }`
- `compareTwoShots(recordOrShots, idxA, idxB, traceOrFrames)`
  - Normalized torso-frame dual pose + joint delta vectors + metric diffs.
  - Returns: `{ idxA, idxB, profileA, profileB, poseA: { joints, segments }, poseB: { joints, segments }, jointDeltas: [{ joint, label, dx, dy, distTorso, estCm }], metricDiffs: [{ key, label, valA, valB, delta, unit, better }] }`

### 4.5 `tools/check-super-engines.js`

- Comprehensive Node test suite covering every exported API and edge cases: 0/1/2 arrows, coordless arrows, triple/field faces, 5-5 shoot-off + closest-to-center tie-break, RK4 wind drift symmetry, sight curve interpolation, `FormV3` on both raw frames and stored v2 records, `ACTIVE_KEY` split-storage roundtrip, and quota-full indexed snapshot fallback. Exits `0` only when all assertions pass.

## 5. Domain B Contract (Optical Range Instrument UI & Interactive Studios)

- **Aesthetic**: **Optical Range Instrument** — Leica / Swiss chronograph / Apple Watch Ultra instrument craft. Zero AI-slop (no generic purple gradients, no muddy glassmorphism). Three themes: Light ("Paper Range Card"), Dark ("Carbon Night"), and 1-tap Outdoor Field AAA high-contrast. `tabular-nums` for telemetry/scores.
- **Responsive Shell**: Mobile-first (`320px–480px`) floating pill/rail navigation & thumb-zone dock; adaptive split-cockpit workspace on desktop (`>=900px`, e.g. side-by-side target + live telemetry/scorecard). Preserve existing `#main`, `#tabs`, `data-v`, and `data-testid` anchors where practical.
- **Modules**:
  - `scripts/55-super-ui.js` (`SuperRangeUI`): Live pace projection pill (`ペース XXX / 720`), 1-tap Ghost Group CEP Overlay on SVG target below arrow marks (`pointer-events: none`), precision mm-offset & Line-Cutter HUD badge during aiming/nudge, 1-tap Outdoor Field Mode toggle + Wind Quick-Log chip, and full interactive WA Match Play / Ghost Duel Mode (past session ghost or target score, live set points, arrow-by-arrow comparison, sudden-death shoot-off).
  - `scripts/56-super-analysis-ui.js` (`SuperAnalysisUI`): Mounted in Analysis view — interactive Target Plate Mode Switcher (`矢プロット` / `2D 密度ヒートマップ` / `エンド推移`) with smooth Gaussian density map & 50%/90% CEP ellipse overlay, interactive 12-direction Wind-Drift Compass (`0–8 m/s` slider -> drift vector + RK4 sight click recommendation), End-Fatigue & Arrow-Order Diagnostic Card, and Distance-Sight Vernier Curve (`10m–90m` slider interpolation).
  - `scripts/57-super-form-v3-ui.js` (`SuperFormV3UI`): Mounted in Form Tracking v2 screens — Dual-Shot Normalized Skeleton Overlay Comparator (Shot A vs B with color-coded joint deviation vectors & cm/torso deltas), Time-Aligned Release Oscilloscope (`-2.5s -> +0.8s`) with p25–p75 consistency ribbon + interactive scrubber, Phase Timing Breakdown Bar + outlier diagnostic badges, and Pro Camera Viewfinder HUD (corner optical reticles, alignment indicator, `0.25x / 0.5x / 1x` + `-1f / +1f` slow-motion transport).
  - Notes & Equipment Garage upgrades via hooks in `scripts/60-history-sight-view.js` and `scripts/70-gear-settings.js`: score-ring spark badges in grouped monthly journal, instant distance/tag/gear filter chips, clean equipment spec cards showing arrow diameter & sight calibration status.
- **Graceful Guarding**: Guard every reference to `SuperAnalytics`, `FormV3`, and `saveActiveFast` with `typeof ... !== "undefined"` so Worktree B runs cleanly before Domain A is merged, and activates full computed telemetry automatically once integrated.
- **Assets**: Rebuild `style.min.css` via `npm run build:web-assets`.
