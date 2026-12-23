# Target Photo / Camera Scan Auto-Scoring Contract

Binding interface and ownership contract for **Track A (`gpt-6.3-astra`)**, **Track B (`claude-opus-5-6`)**, and **Parent Integration** on branch `feat/super-rebuild-v2`.

## 1. Sacred Invariants

1. **Scoring Source of Truth (`scripts/20-scoring.js`):** MUST NOT BE MODIFIED. Every detected, added, or adjusted arrow maps into global target-face cm coordinates `(gx, gy)` (`+x` right, `+y` up) and is scored exclusively via `hitFromGlobal(gx, gy, faceD, faceType, arrowR)` and `isLineCuttingFromGlobal(gx, gy, faceD, faceType, arrowR)` with `arrowR = sessionScoringRadius(s, setupById(s.setupId))`.
2. **100% On-Device Offline & CSP-Compliant:** Vanilla JS `<script defer>` files only (no bundler, no ESM `import`/`export`, no external CDN/API calls). Must satisfy the `index.html` Content-Security-Policy:
   `default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; media-src 'self' blob:; worker-src 'self' blob:`
3. **Zero Photo Storage Bloat:** Photo pixels, `ImageData`, object URLs, and `MediaStream` tracks live strictly in memory during scanning and are released immediately on close, commit, or retake. Never write image data or data URLs to `localStorage`. `SCHEMA_VER` remains `5`.
4. **Voice Compliance (`tools/check-voice.js`):** Zero violations across all Japanese copy in `scripts/*.js` and `index.html`. Do not use banned terms (`着弾`, `キャンセル`, `破棄`, `セッション`, `この回`, `ずれ`/`ズレ` as noun, `寄り` as noun, `判定できない`, `！`/`!`, `公式`/`公認`, `不確かさ`, `しましょう`, or statistical terms such as `中央値`, `標準偏差`, `RMS`, `σ`, `信頼区間` outside folds). Use `やめる`, `矢の位置`, `矢を調整`, `的枠を合わせる`, `この枠で再検出`, `この N 射を記入する`, `線かみ`, `撮り直す`.
5. **Icon & File Hygiene:** Inline SVGs use `viewBox="0 0 24 24"` and `stroke-linecap="butt"` (never `round`). All repository files use LF (`\n`) line endings and have no trailing whitespace.
6. **PowerShell 5.1:** On this Windows host, avoid `&&`/`||`; chain with `; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }` and use `npm.cmd` / `npx.cmd`.

## 2. Strict File Ownership (`isolation: "shared"`)

Delegates MUST NOT run `git add`, `git commit`, `git push`, `git checkout`, `git reset`, or `git stash`.

- **Track A (`gpt-6.3-astra`):**
  - `scripts/43-target-scan-core.js` (new)
  - `tools/check-target-scan.js` (new)
- **Track B (`claude-opus-5-6`):**
  - `scripts/58-target-scan-ui.js` (new)
  - `index.html` (insert `<script defer src="scripts/43-target-scan-core.js"></script>` immediately after `scripts/40-analysis-physics.js`, and `<script defer src="scripts/58-target-scan-ui.js"></script>` immediately after `scripts/57-super-form-v3-ui.js`)
  - `style.css` and rebuilt `style.min.css` (via `npm.cmd run build:web-assets`)
  - `scripts/55-super-ui.js` (add `#sxScan` entry button with `data-testid="super-scan"` inside `.recRail` in `mountActive`)
  - `scripts/50-record-view.js` (add `applyScannedArrows`, `pendingScannedBatch`, and batch undo support in `refreshActive()`, `#recRestore`, and `#recDismiss`)
- **Parent Integration (after both delegates finish):**
  - `sw.js`, `tools/build-native-web.js`, `tools/check-app.js`, `tools/check-ui.js`, `tools/check-distribution.js`, `tools/check-globals.js`, `package.json`, `tests/e2e/target-scan.spec.js`

## 3. Global `TargetScan` API (`scripts/43-target-scan-core.js`)

Loaded immediately after `scripts/40-analysis-physics.js`. Pure JS, zero DOM, deterministic. Uses `hitFromGlobal`, `isLineCuttingFromGlobal`, `ringW`, `isFieldFace`, `SPOT_Y`, `DEFAULT_ARROW_R` from `scripts/20-scoring.js`.

Prefer TypedArrays already in `tools/check-globals.js` (`Uint8Array`, `Int32Array`, `Float32Array`, `Float64Array`); if any additional browser global is referenced (e.g., `Uint8ClampedArray`), report it explicitly in the completion summary.

Exported frozen object:

```js
Object.freeze({
  defaultAnchorTargets,
  calibrateFromAnchors,
  projectTargetToImage,
  projectImageToTarget,
  projectRingPoints,
  reprojectPoint,
  analyzeImage,
  rescanWithCalibration,
});
```

### Coordinates

- **Image normalized coordinates:** `(imgX, imgY) ∈ [0, 1] × [0, 1]` (`+x` right, `+y` down).
- **Target global coordinates:** `(gx, gy)` in cm (`+x` right, `+y` up, matching `scripts/20-scoring.js` where `SPOT_Y = [22, 0, -22]`).

### Methods

1. **`defaultAnchorTargets(faceD, faceType)`** → `[{ x, y, label } × 4]` (`上`, `右`, `下`, `左`) in target cm:
   - `single`: `R = 8 * ringW(faceD, "single")` (outer Black ring) → `[{x:0,y:R}, {x:R,y:0}, {x:0,y:-R}, {x:-R,y:0}]`
   - `field`: `R = 6 * ringW(faceD, "field")` (outer Black ring) → `[{x:0,y:R}, {x:R,y:0}, {x:0,y:-R}, {x:-R,y:0}]`
   - `triple`: `R = 5 * ringW(faceD, "triple")` (outer Blue ring of each spot, `SPOT_Y = [22, 0, -22]`) → `[{x:0,y:22+R}, {x:R,y:0}, {x:0,y:-22-R}, {x:-R,y:0}]`
2. **`calibrateFromAnchors(anchors, { faceD, faceType, anchorTargets? })`**:
   - Solves exact 8-DOF 4-point DLT projective homography `H` (target cm → image norm) and `invHomography` (image norm → target cm) via conditioned Gaussian elimination with partial pivoting.
   - Returns `{ ok, faceD, faceType, anchors, anchorTargets, homography, invHomography, obliqueDeg, confidence }`. Returns `ok: false` safely on degenerate or collinear inputs.
3. **`projectTargetToImage(gx, gy, calibration)`** → `{ imgX, imgY }` | `null`.
4. **`projectImageToTarget(imgX, imgY, calibration)`** → `{ gx, gy }` | `null`.
5. **`projectRingPoints(calibration, radiusCm, { cx = 0, cy = 0, steps = 48 } = {})`** → `[{ imgX, imgY }, ...]` for smooth ring wireframe overlays.
6. **`reprojectPoint(imgX, imgY, calibration, { faceD, faceType, arrowR })`**:
   - Maps `(imgX, imgY)` → `(gx, gy)`, scores via `hitFromGlobal` and `isLineCuttingFromGlobal`.
   - Returns `{ imgX, imgY, gx, gy, x, y, spot, s, X, lineCut }` (or `null` if unprojectable).
7. **`analyzeImage(imageData, { faceD, faceType, arrowR, expectedArrows?, maxArrows? })`**:
   - `imageData = { width, height, data }` (RGBA byte array).
   - Internally downscales longest side to `<= 480px` so total latency stays `< 200ms`.
   - **Stage 1 (Auto Calibration):**
     - HSV / chromaticity ring segmentation (Gold, Red, Blue, Black, White).
     - `single`: locates Gold core + verifies concentric Red/Blue annuli, casts 72 radial rays for sub-pixel `Gold→Red (2w)`, `Red→Blue (4w)`, `Blue→Black (6w)`, `Black→White (8w)` transitions, fits robust IRLS/RANSAC homography rejecting shaft-occluded rays, outputs 4 cardinal `anchors` at `8w`.
     - `triple`: detects 1–3 vertical Gold/Red/Blue spots along the strip axis, solves unified projective homography across spots, outputs 4 `anchors` spanning top-of-spot-0, right-of-spot-1, bottom-of-spot-2, left-of-spot-1.
     - `field`: locates Gold (`2w`) core inside dark Black (`6w`) disc against background, casts 72 radial rays for `2w` and `6w` transitions, fits homography and outputs 4 `anchors` at `6w`.
     - On failure: returns `ok: false`, centered fallback `calibration` (so user can immediately adjust 4 handles), `arrows: []`, `warnings: ["target_not_found"]`.
   - **Stage 2 (Canonical Warp & Multi-Cue Arrow Detection — also exposed as `rescanWithCalibration`):**
     - Inverse-homography warps photo into canonical top-down RGBA buffer (`400×400` for `single`/`field`, `220×520` for `triple`).
     - Computes adaptive per-ring trimmed-median `(R,G,B)` and MAD directly from the warped photo.
     - Scores color/luminance anomaly per pixel while masking thin ring-line bands (`±1.5px` around nominal `k*w` circles).
     - Separates real stuck arrows from old empty pinholes via directional shaft-line edge/contrast support extending outward from the tip plus local dark-core / nock-halo geometry.
     - Applies NMS (`minSep = max(1.6 * arrowR, 0.7 cm)`) and optional cap (`maxArrows || Math.min((expectedArrows || 6) + 3, 12)`).
     - Back-projects surviving tips to `(imgX, imgY)` and scores via `hitFromGlobal` + `isLineCuttingFromGlobal`.
   - Returns:
     `{ ok, calibration, arrows: [{ id, imgX, imgY, gx, gy, x, y, spot, s, X, lineCut, confidence }], warnings, stats: { ms, width, height, workWidth, workHeight } }`.
   - Allowed warning codes: `"target_not_found"`, `"oblique_angle"`, `"low_contrast"`, `"crowded_group"`.
8. **`rescanWithCalibration(imageData, calibration, { faceD, faceType, arrowR, expectedArrows?, maxArrows? })`**:
   - Re-runs Stage 2 using a user-adjusted `calibration` and returns the same result shape as `analyzeImage`.

### Track A Verification Targets (`tools/check-target-scan.js`)

- Standalone Node VM suite loading `scripts/20-scoring.js` and `scripts/43-target-scan-core.js`.
- Synthetic photographed targets with anti-aliased rings, projective tilt (`0°`, `15°`, `25°`), warm sun & cool shade illumination shifts, `8–12` old empty pinholes, and angled carbon shafts + colored fletching across:
  1. WA 122cm `single` (6 arrows including X, line-cutter, gold/red/blue/black/white)
  2. WA 40cm `single` indoor (3 arrows)
  3. WA 40cm `triple` vertical 3-spot (3 arrows, 1 per spot)
  4. `field` 60cm black/gold (4 arrows)
  5. Blank / non-target photo (`ok: false`, `"target_not_found"`, zero throws)
  6. `calibrateFromAnchors` + `reprojectPoint` + `rescanWithCalibration` roundtrip accuracy & 100% score parity with `hitFromGlobal` / `isLineCuttingFromGlobal`
- Thresholds: homography tip error `< 1.2 cm` on 122cm / `< 0.5 cm` on 40cm, recall `>= 0.90`, precision `>= 0.90`, runtime `< 250 ms` per image, 100% score parity with `20-scoring.js`.

## 4. Global `TargetScanUI` API (`scripts/58-target-scan-ui.js`)

Loaded immediately after `scripts/57-super-form-v3-ui.js`. Guard all cross-file references with `typeof`.

Exported frozen object:

```js
Object.freeze({ open });
```

- Entry button `#sxScan` (`data-testid="super-scan"`) added to `.recRail` in `scripts/55-super-ui.js` (`mountActive`), 24×24 butt-cap viewfinder icon, available in both target and score-only modes.
- `TargetScanUI.open(opts)` opens `.scanSheet` modal (`data-testid="target-scan-sheet"`):
  - **Source picker (`data-testid="scan-source"`):** live `getUserMedia({ video: { facingMode: "environment" } })` preview with concentric optical reticle matching `faceType` + shutter (`data-testid="scan-shutter"`), gracefully hiding/falling back when camera permission/hardware is unavailable; PLUS `<input type="file" accept="image/*" capture="environment" data-testid="scan-camera-input">` and `<input type="file" accept="image/*" data-testid="scan-file-input">`.
  - **Verification canvas (`data-testid="scan-review"`, `data-testid="scan-stage"`):** captured photo + homography-projected WA/Field ring wireframes (`TargetScan.projectRingPoints`) + numbered WA-zone-colored arrow pins (dashed ring for `confidence < 0.6`, subtle line-cut badge when `lineCut`).
  - **Mode segmented switch (`data-testid="scan-mode"`):**
    - `矢を調整` (`data-mode="arrows"`): tap photo to add pin (`TargetScan.reprojectPoint`), drag pin with 2.5× optical zoom loupe (`data-testid="scan-loupe"`, positioned away from pointer) showing crosshair + live score (`X` / `10` / `9 線かみ`), tap chip remove / delete control to remove pin.
    - `的枠を合わせる` (`data-mode="align"`): drag 4 cardinal anchors (`data-testid="scan-anchor-0"`..`"scan-anchor-3"`, `>= 44px` hit areas) with live ring wireframe warp + instant pin rescoring + `この枠で再検出` button (`data-testid="scan-rescan"`).
  - **Feedback & Footer:** honest warning banner (`data-testid="scan-warning"`), tappable score chips + total strip (`data-testid="scan-chips"`), remaining-slot warning, footer buttons (`撮り直す` `data-testid="scan-retake"`, `やめる` `data-testid="scan-close"`, primary `この N 射を記入する` `data-testid="scan-commit"`).
  - **Themes & Layout:** Light, Dark, and Outdoor Field (`html.field-mode`) across `320px–1440px`, `>= 44px` tap targets, `13px+` text, zero horizontal overflow.
  - **Resource Cleanup:** stop `MediaStream` tracks, revoke object URLs, zero out canvas backing stores, and drop `ImageData` references on close, commit, and retake.

## 5. Record-View Batch Commit Helper (`scripts/50-record-view.js`)

Top-level functions:

- **`pendingScannedBatch(s)`:** returns the active `ui.scannedBatch` if `s === b.s`, `sessionArrows(s).length === b.n`, and `b.arr === (b.end < 0 ? s.cur : s.ends[b.end])`; otherwise `null`.
- **`applyScannedArrows(arrows)`:**
  - Validates `s = db.active`, `arr = activeEditArr(s)`, `st = activeStatus(s)`, `cap = activeEndCapacity(s, st.plan, activeEditEnd(s))`.
  - Computes `remaining = Math.max(0, cap - arr.length)` and inserts `arrows.slice(0, remaining)`.
  - In `score` input mode (`sessionInputMode(s) === "score"`): stores `{ s, X, src: "scan" }` with no `x`/`y`.
  - In `target` mode: recomputes exact score via `hitFromGlobal(a.gx, a.gy, s.faceD, s.faceType, sessionScoringRadius(s, setupById(s.setupId)))` and stores `{ x: hit.x, y: hit.y, ...(hit.spot != null ? { spot: hit.spot } : {}), s: hit.s, X: !!hit.X, src: "scan" }`.
  - Stores `ui.scannedBatch = { s, arr, end: activeEditEnd(s), startIndex, count, sum, n: sessionArrows(s).length }` (clearing `ui.deletedArrow`) so `#recUndoBar` shows `"写真から ${count}射を記入（計 ${sum}点）"` and clicking `#recRestore` (`元に戻す`) removes all `count` arrows in one tap. `#recDismiss` clears both `ui.deletedArrow` and `ui.scannedBatch`.
  - Persists via `typeof saveActiveFast === "function" ? saveArrowChange("scan-batch") : scheduleSave("scan-batch")`, calls `nativePulse("success")`, `refreshActive()`, and announces count + total via `#arrowAnnounce`.
  - Returns `{ added, skipped, total }`.

## 6. Multi-View Parallax Moving Scan

Extends the single-photo contract (Sections 1–5 remain fully backward-compatible) with **moving sweep capture (`動かしてスキャン`)**, **multi-photo fusion**, and **short video import**. All sacred invariants in Section 1 apply unchanged (`scripts/20-scoring.js` untouched, 100% offline/CSP-compliant, zero photo/video persistence in `localStorage`, zero `check-voice.js` violations, LF endings).

### 6.1 Strict File Ownership (`isolation: "shared"`)

Delegates MUST NOT run `git add`, `git commit`, `git push`, `git checkout`, `git reset`, or `git stash`.

- **Track A (`gpt-6.3-astra`):**
  - `scripts/43-target-scan-core.js` (extend existing frozen `TargetScan`)
  - `scripts/43-target-scan-worker.js` (new dedicated offline Worker)
  - `tools/check-target-scan.js` (expand with 3D multi-view parallax/occlusion + Worker protocol tests)
- **Track B (`claude-opus-5-6`):**
  - `scripts/58-target-scan-ui.js`
  - `style.css` and rebuilt `style.min.css` (via `npm.cmd run build:web-assets`)
- **Parent Integration (after both delegates finish):**
  - `sw.js` (`ASSETS` array — NOT `APP_SCRIPTS`, keeping the 24-script `index.html` manifest aligned)
  - `tools/build-native-web.js` (`files` array)
  - `tools/check-distribution.js` (static asset parity list)
  - `tools/check-globals.js` (only if `check:globals` reports any new browser global)
  - `tests/e2e/target-scan.spec.js`

### 6.2 Additional Frozen Exports on `TargetScan` (`scripts/43-target-scan-core.js`)

Preserve all 8 existing exports (`defaultAnchorTargets`, `calibrateFromAnchors`, `projectTargetToImage`, `projectImageToTarget`, `projectRingPoints`, `reprojectPoint`, `analyzeImage`, `rescanWithCalibration`) and add:

1. **`measureSharpness(imageData)`** → `{ score, blurry }`
   - Fast (`< 3 ms`) downscaled Laplacian/gradient sharpness metric to reject motion-blurred sweep frames before full analysis.
2. **`createMultiViewSession(opts)`**
   - `opts = { faceD, faceType, arrowR, expectedArrows?, maxArrows?, maxFrames?: 18, minSweepDeg?: 14 }`.
   - Pure stateful session holding NO raw pixel buffers between frames (only lightweight geometric summaries: calibration, target-plane shaft rays, per-frame detections, sharpness, and viewpoint descriptor).
   - **`addFrame(imageData, meta = {})`**:
     1. Calls `measureSharpness(imageData)`; rejects severely blurred frames with `{ accepted: false, reason: "blurry", ... }`.
     2. Runs single-frame calibration + shaft-line detection, extracting canonical target-plane shaft rays `{ gx, gy, ux, uy, lengthCm, widthCm, confidence }` and viewpoint descriptors (`obliqueDeg`, dominant shaft azimuth `azimuthRad`, homography tilt vector).
     3. Rejects frames where `!res.ok` or `calibration.confidence < 0.35` with `{ accepted: false, reason: "no_target", ... }`.
     4. Tracks `bestFrameIndex` (maximizing sharpness × calibration confidence × low oblique distortion) and viewpoint coverage:
        - `sweepDeg`: angular coverage across accepted viewpoints (shaft azimuth span + perspective tilt span).
        - `ratio`: `0..1` normalized readiness (`1.0` when `accepted >= 5 && sweepDeg >= minSweepDeg`, or `accepted >= 2 && sweepDeg >= 8` for multi-photo).
        - `ready`: boolean (`accepted >= 2 && (sweepDeg >= 10 || accepted >= 4)`).
     5. Returns `{ accepted, reason, frameIndex, isBest, sharpness, calibration, frameArrows, fusedArrows, progress: { framesTotal, framesAccepted, framesBlurry, sweepDeg, ratio, ready, bestFrameIndex, occludedRecovered } }`.
   - **`snapshot()`** → runs lightweight multi-view fusion over accepted frames so far and returns `{ ok, calibration, arrows, warnings, multiView }`.
   - **`finalize()`** → runs full **Multi-View Parallax Fusion & Occlusion Recovery**:
     1. **Fixed Target-Plane Clustering:** Groups per-frame tips `(gx, gy)` across accepted frames within `matchR = max(2.2 * arrowR, 1.3 cm)`. Moving foreground vanes and mid-shaft artifacts slide across `(gx, gy)` and fail to form stationary clusters.
     2. **3D Shaft-Ray Pivot Triangulation:** For clusters observed across `>= 2` viewpoints with shaft-ray azimuth spread `>= 6°`, computes weighted Huber/IRLS ray intersection `(gx_pivot, gy_pivot)` in target cm. Converging rotating 3D shafts receive `parallaxConfirmed: true` and sub-millimeter tip refinement; non-rotating flat shadows / stationary marks are suppressed when camera sweep `>= 10°`.
     3. **Occlusion-Corridor Un-Occlusion Recovery:** Models each accepted frame's shaft/vane corridors in target-plane `(gx, gy)` space. When an arrow tip `(gx, gy)` is absent in frame `t` because another arrow's shaft/vane corridor passes over `(gx, gy)` in frame `t`, that frame counts as occluded rather than a negative miss, recovering arrows visible only from one side of the sweep with `unoccluded: true`.
     4. **Reference Projection & Exact Scoring:** Projects every fused `(gx, gy)` onto `bestFrame`'s `calibration` via `projectTargetToImage`, scores exclusively via `hitFromGlobal` and `isLineCuttingFromGlobal` (`scripts/20-scoring.js`), applies NMS (`max(1.6 * arrowR, 0.7 cm)`), and returns:
        `{ ok, calibration, arrows: [{ id, imgX, imgY, gx, gy, x, y, spot, s, X, lineCut, confidence, views, angleSpanDeg, parallaxConfirmed, unoccluded }], warnings, stats, multiView: { framesTotal, framesAccepted, framesBlurry, sweepDeg, bestFrameIndex, occludedRecovered } }`.
   - **`reset()`** → clears all accumulated frame summaries.
3. **`fuseMultiViewFrames(frames, opts)`**
   - Convenience wrapper creating a session, calling `addFrame` on each `imageData`, and returning `finalize()`.

### 6.3 Dedicated Offline Web Worker (`scripts/43-target-scan-worker.js`)

- Separate non-DOM Worker script (`"use strict";`, LF endings, zero Japanese strings, NOT loaded via `<script defer>` in `index.html`).
- Loads `importScripts("./20-scoring.js", "./43-target-scan-core.js")`.
- Message protocol:
  - `{ id, cmd: "init", opts }` → creates `TargetScan.createMultiViewSession(opts)` → replies `{ id, ok: true }`.
  - `{ id, cmd: "frame", width, height, buffer, meta }` (Transferable `ArrayBuffer`) → wraps `new Uint8Array(buffer)`, calls `session.addFrame(...)`, replies `{ id, ok: true, result }` (never echoes raw pixels back).
  - `{ id, cmd: "finalize" }` → calls `session.finalize()` → replies `{ id, ok: true, result }`.
  - `{ id, cmd: "reset" }` → calls `session.reset()` → replies `{ id, ok: true }`.
  - `{ id, cmd: "analyze", width, height, buffer, opts }` → calls `TargetScan.analyzeImage(...)` → replies `{ id, ok: true, result }`.
- Errors caught cleanly and returned as `{ id, ok: false, error: String(err) }`.

### 6.4 UI Contract Extensions (`scripts/58-target-scan-ui.js` & `style.css`)

Preserve ALL existing single-photo, review, commit, and undo behavior and ALL existing `data-testid`s (`target-scan-sheet`, `scan-source`, `scan-shutter`, `scan-camera-input`, `scan-file-input`, `scan-review`, `scan-stage`, `scan-mode`, `scan-loupe`, `scan-warning`, `scan-chips`, `scan-rescan`, `scan-delete`, `scan-anchor-0..3`, `scan-pin-1..N`, `scan-retake`, `scan-close`, `scan-commit`). Add:

- **Capture mode switcher (`data-testid="scan-capture-mode"`):**
  - `動かしてスキャン` (`data-capture="sweep"`, default when live camera is active) vs `1枚で撮る` (`data-capture="still"`).
- **Live Sweep HUD (on `#scanCam` when `capture === "sweep"`):**
  - Live overlay SVG (`data-testid="scan-live-overlay"`) rendering homography-locked rings and live accumulated pins over `<video>`.
  - Calm parallax sweep meter (`data-testid="scan-sweep-meter"`): progress bar/arc (`sweepDeg` / `ratio`), live accepted frame & confirmed pin count, calm voice-compliant guidance (`的を写したまま、ゆっくり左右に動かしてください` / `少しゆっくり動かしてください` when blurry / `十分な角度がそろいました`).
  - Sweep action button (`data-testid="scan-sweep-btn"`): starts sampling camera at `~4–5 fps` via `scripts/43-target-scan-worker.js` (automatic main-thread fallback if `window.Worker` is unavailable or fails, keeping ONLY the single best-sharpness full-res frame canvas in memory), auto-finalizes when ready+stable or max ~6s / 18 frames, and can be tapped again to finish immediately once `>= 2` frames are accepted.
- **Multi-Photo & Short Video File Inputs (always reachable in `scan-source`, even without camera permission):**
  - `scan-file-input`: add `multiple` (`<input type="file" accept="image/*" multiple data-testid="scan-file-input">`). 1 file uses the existing single-photo path; `2–8` files run automatic multi-view parallax fusion using the sharpest accepted photo as the review backdrop.
  - `動画から読み取る` (`<input type="file" accept="video/*" data-testid="scan-video-input">`): decodes `8–12` evenly spaced frames offline via hidden `<video muted playsinline>` + `<canvas>`, runs multi-view parallax fusion, and revokes the object URL / clears video immediately.
  - Selecting a video shows `scan-video-progress`. While the app is hidden, stop decoding and release the worker and object URL. Keep the selected file only in the open sheet so returning resumes the read from the start without reopening the camera. Release the file on review, failure or close. A failed read keeps the file buttons available for another attempt.
- **Review Multi-View Summary (`data-testid="scan-multiview-note"`):**
  - Displayed calmly on the review panel when multi-view fusion ran (e.g., `6視点から統合` or `6視点から統合・隠れていた 1本を補完`), strictly `tools/check-voice.js` compliant.
- **Strict Resource Cleanup:** terminate Worker, stop `MediaStream` tracks, cancel sweep timer/RAF, revoke all photo/video object URLs, zero out all canvases, and drop buffers on close, commit, and retake.
