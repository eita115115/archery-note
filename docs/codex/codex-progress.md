# Codex Integration Progress (history ledger)

> **2026-09-02: this file is now the long-form HISTORY LEDGER, not the current state.**
> Current state lives in [`progress.md`](../../progress.md) at the repo root — read that
> first. The "Current Status" section below was last accurate on 2026-07-03 and is kept
> for provenance. Append new history here; write the current state in `progress.md`.

This file records what the Archery Note integration work has done, step by step.
Keep entries honest. Append after every Codex step.

Primary brief: [integration-plan.md](integration-plan.md)

## Current Status

- 2026-07-15 Build Week branch `feat/build-week-growth-coach`: growth dashboard, 7/30/90-day filters, explainable next-practice suggestions, isolated fictional demo data and regression tests implemented in `b95bfaa1`. Full checks and 41 E2E tests pass. Submission docs are under `docs/build-week/`; human video/publication work remains.

- Status: UI inline-style extraction series landed on `main` (PRs #63–#67:
  design tokens, history/sight, record, gear-settings). A token-drift fix and
  a `check:ui` regression guard for utility/history CSS values are on `main`
  as `18f3d532`. The Phase Ledger below still needs full reconciliation.
- Last updated: 2026-07-03
- Current main baseline:
  `18f3d532` (`test(ui): guard utility/history CSS token values against drift`)
- Latest release: `v1.0.0`
- Package/app version: `0.64.0` / `APP_VER 64` (`APP_VER` lives in
  `scripts/10-storage-native.js`; bump all markers via `npm run version:bump`)
- Current storage contract: `archeryNote.v1`, `schema: 3` (verified 2026-07-02)
- Working-branch note: short-lived `wip/ui-*-inline-styles` branches are the
  active pattern; verify `git branch --show-current` and in-flight changes
  with `git status --short` at the start of every run instead of trusting
  this ledger. Branches created before `18f3d532` do not contain the
  `check:ui` token guard until merged/rebased onto current `main`.
- Guidance docs (`AGENTS.md`, `CLAUDE.md`, this ledger,
  `docs/codex/integration-plan.md`, `docs/codex/codex-continue-prompt.md`) are committed
  on `main` as of 2026-07-03.
- Next task: reconcile the Phase Ledger rows and Next Task Detail against the
  current repository (releases through `v1.0.0`, UI extraction series).
  Docs-only run; do not change app behavior.

## Run Rules

- Do one small task per Codex run or checkpoint.
- Start every run with `git status --short`.
- Read `AGENTS.md`, this file, and `docs/codex/integration-plan.md` before editing.
- Prefer web/PWA work first. Do Android/Capacitor work only when the task needs
  it.
- Preserve existing local user data. Storage migrations must be idempotent and
  must not delete legacy data on failure.
- Keep OCR, pose, AI, and third-party model assets default-off until provenance
  and redistribution terms are documented.
- Do not direct-merge `archery-master`; treat it as a technical reference only.
- After each task, update this file with changed files, validation, risk notes,
  and the next task.

## Phase Ledger

Use these states: `not-started`, `in-progress`, `blocked`, `needs-review`,
`done`.

| Phase                                                | State        | Notes                                                                                  |
| ---------------------------------------------------- | ------------ | -------------------------------------------------------------------------------------- |
| 0. Plan import and runbook setup                     | needs-review | Planning files exist locally and remain untracked until reviewed.                      |
| 1. Repository inventory and phase reconciliation     | done         | Current repo compared with the integration brief on 2026-06-29.                        |
| 2. OSS health docs and community files               | done         | Public OSS health baseline released in `v0.1.0-oss-readiness`.                         |
| 3. Brand cleanup                                     | done         | Public app branding is Archery Note; remaining old-name hits are planning references.  |
| 4. CI and quality gates                              | done         | CI runs app, UI, lint, format, and E2E; `check:all` runs app/UI/storage/version.       |
| 5. Accessibility and shell polish                    | done         | Viewport zoom lock is guarded by checks; current shell uses five bottom tabs.          |
| 6. Service Worker and update strategy                | in-progress  | Strategy doc exists; runtime still uses immediate `skipWaiting()` / `clients.claim()`. |
| 7. Storage migration and rollback                    | in-progress  | Safety fixtures/checkers exist; schema migration implementation has not started.       |
| 8. Analysis and stats integration                    | in-progress  | Analysis details moved from History to Analysis locally; review before version bump.   |
| 9. Third-party asset and experimental feature review | in-progress  | Current release has no OCR/pose/AI/model files; future assets require review first.    |
| 10. Final acceptance and report                      | in-progress  | Releases exist through `v0.5.0`; final integration acceptance is not complete.         |

## Next Task Detail

Task: reconcile this ledger with the current repository state.

Goal:

- The Phase Ledger, status lines, and next task must describe the repository
  as it is (releases through `v1.0.0`, `APP_VER 64`), not as it was on
  2026-06-29.
- Docs-only run: no app behavior, storage, scoring, Service Worker, or
  version-marker changes.

Steps:

1. `git status --short`, `git log --oneline -20`,
   `git tag --sort=-creatordate`.
2. Read `CHANGELOG.md` and compare it against the Phase Ledger rows.
3. Rewrite stale rows, the Current Status block, and this Next Task Detail
   with the real next implementation task.

Expected validation:

```powershell
git status --short
git diff --check
npx prettier --check docs/codex/codex-progress.md
npm run format:check
```

## Completed Steps

### 2026-06-29 - Setup durable integration loop

- Added `docs/codex/integration-plan.md` from the source PDF.
- Added this progress ledger.
- Added `docs/codex/codex-continue-prompt.md` for copy/paste or `codex exec` use.
- Added AGENTS guidance so future Codex runs know how to continue.

Validation:

- `npx prettier docs/codex/integration-plan.md docs/codex/codex-progress.md docs/codex/codex-continue-prompt.md AGENTS.md --check`
  passed after formatting.
- `npm run format:check` passed.
- `git status --short` reviewed; setup files remained untracked.

### 2026-06-29 - Reconcile progress ledger with v0.5.0 baseline

- Read `docs/codex/integration-plan.md`, current repository scripts/workflows, PWA
  markers, storage checks, and analysis view structure.
- Updated this ledger to reflect releases through
  `v0.5.0-analysis-view-baseline`.
- Set the next small task to move remaining detailed analysis summaries from
  History to Analysis.

Validation:

- `git status --short`: reviewed.
- `git diff --check`: pass.
- `npx prettier --check docs/codex/codex-progress.md`: pass.
- `npm run format:check`: pass.

Risk notes:

- No app code changed in this reconciliation step.
- No storage schema, backup/import/export format, Service Worker strategy,
  dependency, tag, Release, or Pages change.
- `AGENTS.md` and `CLAUDE.md` remain untracked and must not be staged unless
  explicitly requested.

### 2026-06-29 - Move analysis details from History to Analysis

- Moved `距離別サマリー`, `サイトサマリー`, and
  `グルーピングサマリー` out of History and into Analysis.
- Kept History focused on the hero, lightweight summary tiles, filters,
  practice history list, and short Analysis-tab hint.
- Reused existing read-only calculations; no score trend or new statistics were
  added.
- Kept storage keys, schema, backup/import/export formats, Service Worker
  strategy, package metadata, and version markers unchanged.

Validation:

- `git status --short`: reviewed.
- `git diff --check`: pass.
- `npm run check:app`: pass.
- `npm run check:ui`: pass.
- `npm run check:storage`: pass.
- `npm run check:version`: pass.
- `npm run check:all`: pass.
- `npm run format:check`: pass.
- `npm run lint`: pass.
- `npm run test:e2e`: pass.
- `npm audit --omit=dev`: 0 vulnerabilities.
- Local DOM smoke check confirmed History has no analysis detail summaries and
  Analysis has the three moved summaries.

Risk notes:

- This is a user-visible UI organization change. If it is published, version
  markers should be bumped to `58` / `0.58.0` in a separate task.
- No storage schema, backup/import/export format, Service Worker strategy,
  dependency, tag, Release, or Pages change.

### 2026-07-02 - Harden loop for low-cost model / Codex-only continuation

- Added `references/recipes.md` to the `$archery-note` skill: literal
  scoring/UI/release/storage recipes with invariants, validation ladder, and
  stop conditions.
- Made the skill `SKILL.md` a short router and added a fallback-mode section.
- Updated skill `references/release.md` and `AGENTS.md` command lists to the
  current `package.json` scripts (`check:pwa`, `check:storage`,
  `check:version`, `check:all`, etc.).
- Added a low-cost-model bullet to the integration-plan working summary and a
  "Fable unavailable" start prompt to `docs/codex/codex-continue-prompt.md`.
- No app code, storage, Service Worker, version marker, or release change.

Validation:

- `git status --short`: reviewed; only guidance docs changed.
- `git diff --check`: pass.
- `npx prettier --check` on changed docs and skill files: pass.
- `npm run format:check`: pass.

Risk notes:

- Docs/guidance only; no runtime behavior changed.
- Guidance files remain untracked and must not be staged unless requested.

### 2026-07-02 - Fix stale version-marker guidance and commit durable guidance

- Corrected `APP_VER` location guidance: it moved from `index.html` to
  `scripts/10-storage-native.js`. Fixed `AGENTS.md` and the release guidance
  in both skill copies; documented `npm run version:bump` as the single way to
  bump all markers together.
- Synced the Claude-side skill copy with the Codex one: added
  `references/recipes.md`, the recipes routing entry, and the fallback-mode
  section.
- Reconciled the Current Status block of this ledger with the real repository
  (branch, `v1.0.0`, `APP_VER 64`, `style.css` dirty state) and set the next
  task to a full ledger reconciliation.
- Committed the durable guidance files (`AGENTS.md`,
  `docs/codex/integration-plan.md`, `docs/codex/codex-progress.md`,
  `docs/codex/codex-continue-prompt.md`). `CLAUDE.md` and the unrelated `style.css`
  change stay uncommitted on purpose.
- No app code, storage, scoring, Service Worker, or version-marker change.

Validation:

- `git status --short`: reviewed; unrelated `style.css` change preserved.
- `git diff --check`: pass.
- Skill frontmatter and reference-existence check (both copies): pass.
- `npx prettier --check` on changed skill and doc files: pass.
- `npm run format:check`: pass.

Risk notes:

- Guidance/docs only; no runtime behavior changed.
- The Phase Ledger rows are still stale. The next run must reconcile them
  before implementing any new behavior.

### 2026-07-03 - Token-drift fix, check:ui guard, and guidance commit to main

- PR #64's inline-style extraction had silently changed visual values by
  mapping px to mismatched design tokens (`.mt10` → 12px, history font sizes
  12→14px etc.). Fixed to value-preserving tokens; PR #65 (record) and #67
  (gear-settings) were audited and had no drift.
- Added static regression assertions for the utility/history CSS values to
  `tools/check-ui.js` (`18f3d532` on `main`); red/green verified.
- Committed the five guidance docs to `main` without switching the active
  working branch (in-flight analysis/physics extraction work preserved).

Validation: `npm run check:ui` pass, `npm run check:all` pass (2026-07-02,
at `18f3d532`); prettier checks on guidance docs pass (2026-07-03).

Risk notes: wip branches created before `18f3d532` lack the token guard
until rebased/merged; the Phase Ledger rows above are still stale.

### 2026-07-15 - Adaptive release detection design and Fable 5 review

- Analyzed a private diagnostic backup locally without committing it. Three
  APP_VER 83 field records showed zero cancellations and two complementary
  non-fire modes: velocity without fixed close evidence, and close evidence
  without the fixed velocity threshold.
- Wrote the recall-first, session-local calibration design in
  `docs/superpowers/specs/2026-07-15-adaptive-release-detection-design.md`.
- Fable 5 reviewed the draft as `DONE_WITH_CONCERNS`. The revision now refreshes
  evidence through long holds, limits adaptive cancellation to the existing
  400 ms window with the fire-time boundary, caps adaptive release speed at 8,
  connects adaptive holds to phase/summary/NB2 state, defines geometry reset
  behavior, and replaces vague direction/expiry rules with numeric conditions.
- Independent verification verdict: **Accepted**. Commits `934431ec` and
  `86aa8bb0` exist, contain only the design file, all required Fable corrections
  are present, `git diff --check main..HEAD` passes, and the design file passes
  Prettier.
- No runtime code, storage schema, Service Worker, dependency, version marker,
  release, or private practice record changed.

### 2026-07-15 - Approved adaptive release implementation plan

- The user explicitly approved the Fable-reviewed adaptive-release design.
- Converted the approved specification into the six-task TDD plan at
  `docs/superpowers/plans/2026-07-15-adaptive-release-detection.md`.
- The plan fixes the RED fixtures and delivery boundaries for adaptive math,
  long-lived anchor evidence, A/B/C field profiles, a complete six-shot end,
  adaptive cancellation, capture/replay geometry parity, repository gates,
  and the final 18-shot phone acceptance matrix.
- Each implementation task has exact files, assertions, expected RED/GREEN
  results, validation commands, and a narrow commit boundary.
- No runtime code, private practice record, storage schema, dependency, Service
  Worker, version marker, deployment, or release asset changed.

## Last Run Report

- Changed files:
  - `docs/superpowers/plans/2026-07-15-adaptive-release-detection.md`
  - `docs/codex/codex-progress.md`
- Validation:
  - `git status --short --branch`
  - writing-plans unfinished-marker scan
  - specification-to-plan coverage spot-check
  - `git diff --check`
  - `npx prettier --check docs/superpowers/plans/2026-07-15-adaptive-release-detection.md docs/codex/codex-progress.md`
- Next task:
  - Choose Subagent-Driven execution (recommended) or Inline Execution, then
    execute Task 1 with its failing tests before changing detector behavior.

### 2026-07-25 - Adaptive release detector primitives (Task 1)

- Added behavior-neutral, detector-local adaptive threshold primitives in
  `scripts/46-form-core.js`: finite-only, linear-interpolated p10 anchor and
  p90 velocity calibration with cold starts and bounded outputs.
- Added the complete fresh `adaptive` state object to each form phase detector.
  This task intentionally does not call the new helpers from `stepFormPhase` or
  alter `summarizeFormShot`; later tasks add evidence and release-candidate use.
- Added regression coverage for the six approved threshold fixtures, finite
  filtering/counting, lower/upper clamps, an unclamped p90 result, non-mutating
  unsorted inputs, and detector-local adaptive arrays.

Validation:

- RED: `npm run check:form` exited 1 with the intended loader failure:
  `ReferenceError: adaptiveAnchorThreshold is not defined`.
- GREEN: `npm run check:form` exited 0 and ended with `Form core checks OK`.
- `npm run lint -- --quiet`: pass.
- `npx prettier --check scripts/46-form-core.js tools/check-form-core.js
docs/codex/codex-progress.md`: pass after formatting the two edited JavaScript
  files.

Risk notes:

- The exact thresholds are field-derived but have not received external phone
  acceptance; they remain inert and gated by the later session-evidence and
  phone-acceptance tasks.
- No storage, persisted state, Service Worker, version marker, release, or
  primary-phone-flow behavior changed.

Next task:

- Task 2: form and refresh session-local anchor evidence.

### 2026-07-25 - Task 1 review remediation: finite calibration gate

- Added explicit regression coverage for both adaptive threshold cold starts
  with exactly five finite samples plus `NaN`/`Infinity`. This proves non-finite
  entries cannot satisfy the six-usable-sample calibration gate.
- This is review-added coverage of existing correct behavior, not a new RED or
  production behavior change.

Validation:

- `npm run check:form`: pass (`Form core checks OK`).
- `npm run lint -- --quiet`: pass.
- `npx prettier --check tools/check-form-core.js docs/codex/codex-progress.md`:
  pass.

Risk notes:

- Test-only remediation; adaptive production logic and later phone-acceptance
  gate remain unchanged.

### 2026-07-25 - Session-local adaptive anchor evidence (Task 2)

- Added the exact four-argument `updateAdaptiveAnchorEvidence` helper and wired
  it before the null-frame return. It learns only from usable non-pending
  frames, derives a contiguous stable history suffix without duplicating the
  current frame, refreshes complete evidence snapshots through long holds, and
  ages or invalidates evidence without fabricating samples.
- Generalized `ANCHORING` / `FULL_DRAW` classification to qualified adaptive
  holds and backfilled `anchorStartTs` to the continuous hold's first sample.
  NB2 now uses valid snapshotted `evidence.anchorEnter` for its pre-gap check,
  while the legacy `CLOSE_IN` boundary remains the fallback.
- Centralized all nine `stepFormPhase` result paths so top-level `anchorEnter`
  and the five adaptive debug fields are always present. Unknown floor, age,
  and strength values remain `null`; cold `anchorEnter=0.35` and
  `releaseSpeed=6` remain numeric.
- Added regression coverage for five/six-sample calibration, exact 150 ms
  oblique holds, three-second refresh, inclusive 1500 ms evidence/sample
  retention, 1501 ms expiry, far 1.2/299/300 ms boundaries, null and
  confidence-unusable gaps, 125/1.3 eligibility boundaries, inclusive/exclusive
  0.12 range, finite velocity backfill, capped strength, pending far exemption,
  quick draws, learned-boundary NB2, and all nine decorated return paths.

Validation:

- RED: `npm run check:form` exited 1 with the intended behavioral failure:
  `five usable frames retain cold anchor threshold: expected 0.35, got
undefined`.
- GREEN: `npm run check:form` exited 0 and ended with
  `Form core checks OK`.
- `npm run check:globals`: pass
  (`check-globals OK (14 files, 990 unresolved refs all accounted for)`).
- `npm run lint -- --quiet`: the first run found two
  `no-useless-assignment` errors in new fixtures; after removing those
  assignments, the final run passed with no output.
- `npx prettier --check scripts/46-form-core.js tools/check-form-core.js
docs/codex/codex-progress.md`: an intermediate run identified the test-file
  formatting change after lint cleanup; after formatting, the final run passed
  with `All matched files use Prettier code style!`.
- Boundary evidence: five samples returned `anchorEnter=0.35`; the sixth
  calibrated and backfilled the hold; exact 150 ms and range 0.12 qualified;
  draw-arm 125, anchor 1.3, range above 0.12, and interrupted sub-150 ms holds
  did not qualify; evidence was retained at age 1500 and cleared at 1501; far
  evidence survived 299 ms and cleared at 300 ms, while equality 1.2 reset the
  timer and pending confirmation accumulated no far duration.

Risk notes:

- This task forms and exposes adaptive evidence but intentionally does not add
  the Task 3 relative-departure fire path. Existing legacy/NB/NB2 firing remains
  active.
- The learned thresholds still require the planned synthetic field-profile and
  phone acceptance gates. No storage, UI/view, Service Worker, dependency,
  version marker, release, or persisted user-data behavior changed.

Next task:

- Task 3: count relative adaptive departures and the six-shot field profiles.

### 2026-07-26 - Task 2 review remediation: pending-history learning barrier

- Added nullable detector-local `holdBreakTs` state. Every null, confidence
  unusable, ineligible, or pending-suppressed adaptive input records an explicit
  learning barrier without mutating browser history.
- Stable-suffix backfill now stops at or before the latest barrier and treats a
  duplicate or non-increasing timestamp as another hard barrier. Only strictly
  increasing distinct observations can satisfy the three-sample gate.
- Added RED regressions for both anchor-return cancellation and ordinary
  confirmation timeout. In both paths, pending frames use high synthetic
  velocities and the post-pending frames must form a new three-observation hold
  spanning 150 ms before evidence refreshes.
- Added dynamic adaptive result-shape assertions for all nine return kinds:
  null, normal, RELEASE lock, FOLLOW, fire, anchor-return cancel, NB2 drift
  cancel, NB2 unobserved cancel, and no-depart cancel. This coverage was added
  to already-correct behavior and was not misrepresented as a failing RED.
- Restored a separate dynamic regression for the legacy sticky `DRAWING` path:
  an adaptive-ineligible brief excursion keeps the original `anchorStartTs`.

Validation:

- RED: `npm run check:form` exited 1 with the blocking reviewer reproduction:
  `first post-cancel frame cannot backfill pending history into evidence:
expected null, got
{"ts":375,"normAtHold":0.22,"anchorEnter":0.35,"releaseSpeed":8,"strength":12}`.
- Focused GREEN: `npm run check:form` exited 0 and ended with
  `Form core checks OK`.
- `npm run check:globals`: pass
  (`check-globals OK (14 files, 990 unresolved refs all accounted for)`).
- `npm run lint -- --quiet`: an intermediate run found one unused
  coverage-fixture binding; after removing it, the final run passed with no
  output.
- `npx prettier --check scripts/46-form-core.js tools/check-form-core.js
docs/codex/codex-progress.md`: pass
  (`All matched files use Prettier code style!`).
- `git diff --check`: pass.
- `npm run check:all`: pass, including app, globals, analysis, form,
  gamification, today's-result, security (38 checks), UI smoke, PWA, storage,
  and version alignment.
- Boundary evidence: neither pending path added anchor samples; the learning
  barrier equaled the final pending timestamp; the first two fresh observations
  left evidence null; the third distinct observation at exactly 150 ms formed
  strength-three evidence; pending velocity 8 never raised `releaseSpeed`
  above the cold floor 6.

Risk notes:

- The review's `now=0` sentinel concern remains intentionally unresolved for
  legacy phase timestamps and `farSince`. This narrow remediation uses nullable
  `holdBreakTs` and does not broaden Task 2 into legacy `anchorStartTs`
  semantics or alter the Task 1 adaptive state contract beyond the new barrier.
- Task 3 adaptive departure firing and the phone acceptance matrix remain
  pending. No storage, UI/view, dependency, Service Worker, version, release,
  deployment, or persisted user-data behavior changed.

Next task:

- Task 3: count relative adaptive departures and the six-shot field profiles.

### 2026-07-26 - Relative adaptive release receipts (Task 3 + review remediation)

- Added the pure four-argument `adaptiveReleaseCandidate` helper with
  structurally validated evidence, inclusive 1500 ms age / 250 ms velocity
  windows, finite nonnegative confidence-gated velocities, and a chronological
  previous-three direction suffix that excludes the current timestamp.
- Converged adaptive, close, NB, and NB2 matches into one fire block. Adaptive
  evidence has diagnostic precedence without disabling fallbacks; initial
  detector state can fire before 1000 ms, while a real prior fire retains the
  strict refractory comparison and existing FOLLOW lock.
- Added fire-time pending snapshots for evidence type, anchor threshold, and
  adaptive release speed. Committed fires clear only the short-lived evidence
  after the returned diagnostics are built; calibration arrays and learning
  barriers remain intact.
- Added anonymous field profiles and focused boundary coverage. Profile receipts
  are A/B/C = `1/1/1`, each labeled `adaptive`; the synthetic six-shot end is
  `6`, with six adaptive labels. Profile B retains `releaseSpeed=6` despite the
  hold outlier and fires with `maxV=8.5`.
- Recorded the approved recall tradeoff explicitly: the 100 ms linear let-down
  produces one removable adaptive receipt at both listed frame intervals.
  Every listed 150-2000 ms linear let-down remains at zero.
- Review remediation keeps valid evidence through transient far input but
  prevents a current `anchorNorm > 1.2` frame from matching. Exact `1.2`
  remains inclusive, and the restored 1100 ms hold / 220 ms null-gap / far
  arrival fixture remains at zero receipts.
- Replaced the shared comparison epsilon with independent departure, direction,
  and speed epsilons derived only from each comparison's operands. Non-finite
  subtraction diagnostics become unknown and cannot match.
- Added a standalone insufficient-departure regression (`0.17` with direction
  and speed satisfied), plus huge-value cross-gate and overflow probes.

Validation:

- Task 3 RED: `npm run check:form` exited 1 with the exact intended aggregate:
  `Error: adaptive field receipts A/B/C=0/0/0, six-shot=0`.
- Task 3 GREEN: `npm run check:form` exited 0 and ended with
  `Form core checks OK`.
- Review remediation RED, before production changes:
  `current frame above the far boundary cannot be an adaptive candidate:
expected false, got true`.
- Review remediation GREEN: `npm run check:form` exited 0 and ended with
  `Form core checks OK`.
- `npm run check:globals`: pass
  (`check-globals OK (14 files, 1019 unresolved refs all accounted for)`).
- `npm run lint -- --quiet`: pass with no lint findings.
- `npx prettier --check scripts/46-form-core.js tools/check-form-core.js
docs/codex/codex-progress.md`: pass
  (`All matched files use Prettier code style!`).
- `git diff --check 02a747d9`: pass.
- `npm run check:all`: pass, including app, globals, analysis, form,
  gamification, today's-result, security (38 checks), UI smoke, PWA, storage,
  and version alignment.

Risk notes:

- The relative detector is intentionally recall-first. A 100 ms linear let-down
  can now appear as a user-removable receipt; slower listed let-downs and the
  restored long-hold far-arrival safety case remain suppressed.
- Task 3 deliberately retains the existing `departCheck` confirmation and gross
  receipt semantics. Adaptive-specific cancellation timing is not changed here.
- No raw landmarks, video, private diagnostic path, storage/schema, UI,
  dependency, Service Worker, version marker, release, or deployment changed.

Next task:

- Task 4: apply the approved adaptive cancellation semantics while preserving
  the Task 3 relative receipt and pending snapshot contracts.

### 2026-07-26 - Adaptive-only post-fire cancellation (Task 4)

- Split pending confirmation by exact `fireEvidence === "adaptive"`.
  Adaptive pending now snapshots its finite fire-time `anchorEnter` and
  `releaseSpeed`, disables departure confirmation, and owns `returnSince` /
  `returnCount`; missing or other evidence labels continue through the legacy
  depart, NB2, and global cancellation state.
- Added separate adaptive return constants of 150 ms and four usable frames
  without changing legacy `CANCEL_DIP_MS=100` or `CANCEL_DIP_FRAMES=3`.
  Adaptive cancellation requires both conditions and remains inclusive through
  fire +400 ms.
- Adaptive return compares `anchorNorm <= pendingRelease.anchorEnter`. The
  stored `.59` fire boundary remains authoritative after the live learned
  threshold is recomputed to `.35`; a non-finite stored boundary fails safe
  without automatic cancellation.
- Null and confidence-unusable frames preserve the existing early return and
  neither add nor reset return evidence. A usable outside frame resets both
  pending-local fields. All-null input through +400 ms defers cleanup until the
  first usable +401 ms frame and keeps the shown shot.
- Reused the existing `anchor-return` cancellation receipt, sticky
  `anchorStartTs`, debug-before-cooldown calculation, and 250 ms cooldown
  mutation. The nine decorated `stepFormPhase` result paths remain intact.
- Reconciled intended legacy fixtures with adaptive-ineligible
  `drawArm=125` pre-fire holds and explicit `close` / `nb2` evidence. Their
  100 ms/three-frame anchor-return, NB2 drift/unobserved, no-depart, all-null,
  cooldown, and sticky-anchor expectations remain unchanged.

Validation:

- RED: test-only `npm run check:form` exited 1 with
  `adaptive pending skips departure confirmation: expected false, got true`.
- Focused GREEN: `npm run check:form` exited 0 and ended with
  `Form core checks OK`.
- Exact adaptive boundary evidence: a real adaptive fire occurs at `t=860`
  with stored `anchorEnter=.59`; usable return frames at +50/+100/+150/+200
  cancel exactly once on the fourth frame (first-to-fourth span 150 ms), while
  three frames spanning 150 ms and four frames spanning 149 ms both survive.
- Confirmation-window evidence: all-null frames through +400 ms keep pending
  return state at zero and the first usable +401 ms frame clears pending
  without `no-depart`; a four-frame return beginning at +401 ms also survives.
- Stored-boundary/reset evidence: return `.47` cancels against stored `.59`
  after live `.35` recalibration; equality `.59` is inside; usable `.62`
  resets both fields; null changes neither; a non-finite stored boundary does
  not cancel.
- Legacy evidence: explicit `close` fixtures continue to cancel after the
  original 100 ms/three-frame conjunction, and explicit `nb2` fixtures retain
  drift and unobserved cancellation. Adaptive `.62` frames below legacy
  `DEPART_MIN=.65` run through timeout with net one and no `no-depart`.
- `npm run check:globals`: pass
  (`check-globals OK (14 files, 1023 unresolved refs all accounted for)`).
- `npm run lint -- --quiet`: pass with no lint findings.
- `npx prettier --check scripts/46-form-core.js tools/check-form-core.js
docs/codex/codex-progress.md`: pass
  (`All matched files use Prettier code style!`).
- `git diff --check 3ae6700f5e71e30b8951e59ef8c3005a88421a76`: pass.
- `npm run check:all`: pass, including app, globals, analysis, form,
  gamification, today's-result, security, UI smoke, PWA, storage, and version
  alignment.

Risk notes:

- This is synthetic core validation only. Task 5 active-geometry integration
  and the later Task 6 phone/field acceptance remain pending; neither is
  claimed complete. Monotonic timestamps remain an existing runtime
  precondition.
- The adaptive detector remains recall-first as recorded in Task 3. This task
  changes only post-fire confirmation and does not alter view/UI, immediate
  insertion, storage/schema, dependencies, Service Worker, version markers,
  release, deployment, or persisted user data.

Next task:

- Task 5: wire active geometry through `summarizeFormShot`, live capture and
  replay, geometry reset, and diagnostics.

### 2026-07-26 - Task 4 review remediation: exact window and legacy classification

- Closed the reviewer's Important coverage gap without changing approved
  production. A real adaptive fire now has a focused return sequence at
  +250/+300/+350/+400 ms; the first three observations survive and the fourth
  cancels exactly at fire +400 ms with one `anchor-return`, net zero, and
  cleared pending state.
- Added hand-built timeout fixtures with `fireEvidence` omitted and with
  `fireEvidence="other"`. Both retain compatibility through the legacy
  `no-depart` path at +401 ms, proving only exact `"adaptive"` selects adaptive
  confirmation.
- This is coverage of already-correct behavior, so no artificial RED was
  claimed and `scripts/46-form-core.js` was not changed.

Validation:

- Post-assertion `npm run check:form`: pass (`Form core checks OK`).
- Read-only in-memory `< CONFIRM_MS` mutant: exited 1 at
  `adaptive return can cancel at exact fire+400: expected true, got undefined`.
- Read-only in-memory missing/other-as-adaptive mutant: exited 1 at
  `missing fireEvidence remains legacy-compatible: expected true, got undefined`.
  Neither mutant changed a worktree file.
- `npm run check:globals`: pass
  (`check-globals OK (14 files, 1023 unresolved refs all accounted for)`).
- `npm run lint -- --quiet`: pass with no lint findings.
- `npx prettier --check tools/check-form-core.js
docs/codex/codex-progress.md`: pass
  (`All matched files use Prettier code style!`).
- `git diff --check 3ae6700f5e71e30b8951e59ef8c3005a88421a76`: pass.
- `npm run check:all`: pass, including app, globals, analysis, form,
  gamification, today's-result, security, UI smoke, PWA, storage, and version
  alignment.

Risk notes:

- Review remediation is synthetic test coverage only. Task 5 active-geometry
  integration and the later Task 6 phone/field acceptance remain pending.
  Production behavior, timestamp preconditions, storage/schema, UI/view,
  dependencies, Service Worker, versions, release, deployment, and persisted
  user data remain unchanged.

Next task:

- Task 5: wire active geometry through `summarizeFormShot`, live capture and
  replay, geometry reset, and diagnostics.

### 2026-07-26 - Task 5: active capture/replay geometry integration

- Generalized `summarizeFormShot` with an optional active anchor-entry
  threshold. Four-argument adaptive calls now keep valid holds below the
  active threshold in the primary window, while legacy three-argument calls
  retain the existing `0.45` boundary and fallback order.
- Threaded the detector result's top-level `r.anchorEnter` through live capture
  and saved-video replay shot summaries. Debug-off behavior and the persisted
  form-analysis shape remain unchanged.
- Added the capture-only geometry reset for camera, handedness, and crop
  changes. It finalizes a pending arrow annotation, then clears only detector,
  EMA, history, velocity, presence, pending-annotation, and recent live
  geometry state; counted shots, rendered rows, session diagnostics, timing,
  performance samples, and recording state are preserved.
- Guarded camera swaps so no frame is processed while the stream is being
  replaced. The guard is released after either success or failure so the
  control remains retryable. Replay keeps its independent local handedness
  reset and never calls the capture helper.
- Added bounded source-section contracts for capture and
  `startFormReplay(videoUrl)`, including all reset callers, approved reset
  order, camera-swap ordering/guarding, top-level handedness parity, and the
  replay-local reset. Added adaptive summary-window and genuine adaptive-fire
  diagnostic-shape regressions.

Validation:

- RED: test-only `npm run check:form` exited 1 with
  `active anchor threshold keeps the primary summary window: expected false, got true`.
- Focused GREEN: `npm run check:form` exited 0 and ended with
  `Form core checks OK`.
- `npm run check:app`: pass (`Archery Note checks OK (v84)`).
- `npm run check:globals`: pass
  (`check-globals OK (14 files, 1025 unresolved refs all accounted for)`).
- `npm run lint -- --quiet`: pass with no lint findings.
- The first implementation commit ran `npx prettier --write` on all four Task
  5 files. Scope remediation then restored `scripts/47-form-view.js` to its
  compact baseline style and reapplied only the Task 5 semantic changes.
- Final cumulative formatting state: `npx prettier --check
scripts/46-form-core.js tools/check-form-core.js
docs/codex/codex-progress.md` passes; the explicit
  `npx prettier --check scripts/47-form-view.js` emits its existing baseline
  warning and the view is intentionally not whole-file reformatted.
- `git diff --check --cached`: pass after staging only the four Task 5 files.

Risk notes:

- Validation is synthetic/static and does not replace Task 6 mobile/field
  acceptance. The camera replacement guard preserves the existing stream and
  recorder flow but has not been exercised against physical iPhone cameras in
  this task.
- This slice does not alter detector fire semantics, shot cancellation,
  diagnostic opt-in, privacy copy, storage/schema, dependencies, Service
  Worker behavior, version markers, release/deployment, or persisted user
  data.

Next task:

- Task 6: perform mobile-sized and field acceptance of adaptive live capture
  and replay behavior.

### 2026-07-26 - Task 5 re-review: stop in-flight camera streams

- Added capture-owned in-flight camera state so close can detach and stop a
  candidate while `video.play()` is pending. Acquisition and play
  continuations now revalidate `running` and candidate ownership before
  promotion; initial and swap callers stop before success-only work on abort.
- `stop()` clears and detaches both pending and promoted streams, without
  stopping the same stream twice. Prior failure cleanup, facing retry,
  live-track gating, swap locking, recorder behavior, and Task 5 geometry
  contracts remain intact.
- RED: test-only `npm run check:form` exited 1 with
  `capture exposes an in-flight camera stream so close can stop it`.
- GREEN: `npm run check:form`, `npm run check:app`,
  `npm run check:globals`, and `npm run lint -- --quiet` pass. Managed-file
  Prettier passes; the compact view retains its documented baseline warning.

Next task:

- Task 6: perform mobile-sized and field acceptance of adaptive live capture
  and replay behavior.

### 2026-07-26 - Task 5 re-review: gate early camera swaps

- The swap button now starts disabled and a separate readiness guard blocks
  programmatic calls until initial camera startup succeeds. Successful startup
  marks readiness and enables swap before wake-lock/loop; later swap failures
  preserve readiness for retry.
- Initial model continuation and `startCamera()` both return on closed capture
  before acquisition or success-only work. In-flight cleanup, facing retry,
  live-track gating, swap locking, recorder behavior, and Task 5 geometry
  contracts remain intact.
- RED: `npm run check:form` exited 1 with
  `camera swap stays disabled and unready until initial startup succeeds`.
- GREEN: form, app, globals, and lint pass. Managed-file Prettier passes; the
  compact view retains its documented baseline warning.

Next task:

- Task 6: perform mobile-sized and field acceptance of adaptive live capture
  and replay behavior.

### 2026-07-26 - Task 6 local-beta gate checkpoint (incomplete)

- Runtime-equivalent adaptive detector checkpoint: `1973b4c75ff61dc0632e0b7f9158a286ecf861fc`.
  Pre-Task6 documentation baseline: `608c43c02bb8902ab87e5fbcd1b69a14cf0a1375`
  on `feat/adaptive-release-detection`. The initial Task6 progress-entry commit
  is `55d9745e59b09f70c0bac132a89a1cce6bbfc305`; it adds ledger documentation
  only. The intervening privacy redaction changes only
  `docs/superpowers/plans/2026-07-15-adaptive-release-detection.md`.
- At the runtime-equivalent checkpoint, `npm run check:form` exited 0 with
  `Form core checks OK`. Its unconditional synthetic receipts were A/B/C =
  `1/1/1`, each labeled `adaptive` with finite genuine-fire adaptive
  diagnostics, and the synthetic six-shot end was `6` (six adaptive labels).
  The deliberate recall tradeoff remains: a 100 ms linear let-down can produce
  one removable adaptive receipt at both listed frame intervals; every listed
  150--2000 ms linear let-down remains at zero.
- Recorded repository gate results at `1973b4c7`: `npm run check:app` exited 0
  (`Archery Note checks OK (v84)`); `npm run check:globals` exited 0 (14 files,
  1025 accounted references); `npm run lint` exited 0 with no findings;
  `npm run format:check` exited 0; and `npm run check:all` exited 0, covering
  app, globals, analysis, form, gamification, today's result, security (38
  checks), UI smoke, PWA, storage, and version gates.
- `npm run test:e2e` exited 0: 41 passed, 0 failed, 0 skipped in 34.3 seconds
  with five workers. Its configured scope is headless Chromium at 390 x 844
  with retries 0 (no WebKit/iPhone emulation); it covers the general mobile
  shell and form-tracking settings chip only, not `getUserMedia`, capture,
  replay, or the required 18-shot matrix. Fresh 390 px and 360 px smoke images
  were inspected without onboarding clipping or overlap.
- `npm run golden:replay` returned exit 0 after all five public-stock videos,
  but this is not acceptance: the runner treats `ok` and `ok-no-shots` as
  success without enforcing baseline-count equivalence. Exact results were
  `pixabay-43254-archery-woman: status=ok shots=2 wall=124.7s errors=8c/0p`,
  `pixabay-40769-archer: status=ok shots=1 wall=47.0s errors=4c/0p`,
  `mixkit-34710-female-archer: status=ok-no-shots shots=0 wall=45.0s errors=4c/0p`,
  `mixkit-48725-closeup-firing: status=ok shots=1 wall=28.4s errors=4c/0p`, and
  `pixabay-150869-arrows-target: status=ok-no-shots shots=0 wall=96.3s errors=4c/0p`;
  `COMMAND_EXIT=0`. Expected /
  committed baseline / current counts are respectively: 43254 `1/1/2`, 40769
  `0/0/1`, 34710 `0/0/0`, 48725 `0/2/1`, and 150869 `0/0/0`. Thus three
  expected-count mismatches remain; 43254 has one documented real release but
  counted two, and the committed 48725 baseline conflicts with `sources.md`.
- Cumulative branch verification at the runtime-equivalent checkpoint found
  `git diff --check main..HEAD` clean. At the pre-Task6 baseline
  `608c43c0`, `git diff --stat main..HEAD` was exactly 7 files changed,
  3512 insertions(+), 142 deletions(-); the following Task6 documentation
  commit adds only this ledger entry. The 19-commit Tasks 1--5 release-candidate
  history is cumulative from local `main` / merge-base
  `3b4f3b22b562899ffef28bb6d64d7821eced4dde`, not Task-6-only. No package or
  lockfile, dependency, APP_VER storage file, `version.json`, `sw.js`, manifest,
  release/CHANGELOG, deployment, Android/Capacitor, binary, video, raw landmark
  stream, private backup content, or secret is in scope. The identifying
  private-backup pathname is absent from the current tree but remains in
  reachable pre-redaction commit `4a0ff1ec`. This branch must not be pushed;
  final publication requires a new sanitized branch/tree from `main` or a
  separately approved history rewrite.

Field handoff gaps:

- `tools/serve-iphone.ps1` is LAN HTTP, so an iPhone using the PC LAN address
  cannot use live `getUserMedia()` as a secure context.
- The existing full backup download serializes the full database; it is not a
  privacy-minimized diagnostics-only export.
- Persisted diagnostics cannot associate every kept shot with a complete
  adaptive-fire snapshot: core fire-time debug has the values, but persisted
  features omit the full snapshot, `releaseFires.framesBefore` excludes the
  current fire frame, kept/manual-deleted identities are not mapped, and replay
  does not populate `shot.diag`.

Required human 18-shot matrix (not run):

- true side view: 6/6 real shots;
- slightly oblique view: 6/6 real shots;
- normal range placement chosen without detector optimization: 6/6 real shots;
- no more than one removable false positive per end;
- no shown true shot is automatically removed; and
- every counted shot has complete adaptive-fire diagnostics: `anchorFloor`,
  `anchorEnter`, `releaseSpeed`, `evidenceAgeMs`, `evidenceStrength`,
  `departDelta`, and `fireEvidence`.

Risk notes:

- Task 6 is incomplete. Automated repository and configured Chromium gates do
  not establish phone acceptance, field acceptance, or production readiness.
- The current branch must not be pushed. Do not make version, Service Worker,
  dependency, storage, release, or deployment changes in this checkpoint.

Next task:

- Diagnose the golden corpus, reconcile authoritative expected counts, and add
  an enforcing count-regression gate so `npm run golden:replay` fails on an
  unreviewed mismatch before changing field thresholds or preparing the
  diagnostics export.

### 2026-07-26 - Task 6 golden semantic regression gate

- Added `tools/golden-replay/expectations.json` as the reviewed machine-readable
  source of truth for the five public-stock videos. It pins the runtime profile,
  source-video SHA-256, expected status and shot count, and the sole positive
  case's retained-release window. The reviewed `43254` event must be the only
  retained shot and occur within `4300--4600 ms`; count-only agreement no longer
  passes.
- Added a pure Python expectation validator and a 20-case standard-library test
  suite. The validator fails closed on malformed manifests, profile or hash
  mismatches, runtime failures, count mismatches, missing diagnostics, invalid
  or duplicate fire identities, orphan cancellations, negative timestamps,
  retained-count disagreement, and events outside their reviewed windows.
- The runner now verifies by default. Runtime or semantic failure returns exit
  `1`; configuration, profile, manifest, missing-video, or hash preflight failure
  returns `2`. Explicit `--record-only` prints `verification=SKIPPED`, still
  validates the runtime profile, and still returns `1` for runtime failure.
- Added deterministic runner-side glob expansion so the documented
  `tools/golden-replay/videos/*.mp4` form works in PowerShell as well as shells
  that expand globs. An unmatched pattern is preserved for the existing clear
  missing-video error.
- Reclassified committed baselines as observational diagnostics rather than
  truth. The source and harness documentation now distinguish reviewed
  expectations from scheduler-sensitive snapshots and document the fast
  no-video test and PowerShell-safe commands.

Validation:

- TDD RED: the initial test run exited `1` because
  `golden_expectations` did not exist. Review remediation also captured a RED
  for the missing `expand_video_arguments` contract.
- `python -B tools/golden-replay/test_golden_expectations.py`: pass,
  `20 tests`, `OK`.
- Targeted Prettier check for the harness README, source ledger, and expectation
  manifest: pass.
- Python syntax compilation with its cache redirected outside the repository:
  pass. No `tools/golden-replay/__pycache__` or `.pyc` remains.
- Runner `--help`: pass. Literal `*.mp4` plus a deliberately wrong handedness
  reached profile validation and returned `2`, proving Windows-side expansion.
  `--record-only --playback-rate NaN` returned `2`.
- All five local source-video SHA-256 values match the reviewed manifest.
- Applying the validator to committed observational baselines correctly fails
  exactly two cases: `43254` retains the wrong `6748.548 ms` event outside the
  reviewed window, and `48725` reports two shots instead of zero.
- Applying it to the latest completed five-video run correctly fails exactly
  three cases: `43254` reports two shots, `40769` reports one instead of zero,
  and `48725` reports one instead of zero. The previously silent mismatch is
  therefore now an enforcing RED.
- `git diff --check`: pass. Independent Reviewer and fresh Verifier both
  returned `ACCEPT`; the six harness files were the only implementation scope.

Risk notes:

- This task fixes the acceptance gate, not detector quality. A full video replay
  was not repeated after the harness-only change; the latest complete results
  remain the current detector evidence and are expected to exit `1`.
- The replay still samples `video.currentTime` through
  `requestAnimationFrame` while synchronous MediaPipe inference runs. Call
  counts and frame spacing vary with load, so committed baselines cannot serve
  as deterministic detector fixtures.
- The three failures have different observed causes: `43254` retains a legacy
  mid-draw false positive in addition to the real event, `40769` retains an
  adaptive arrow-retrieval event at about `8.16 s`, and `48725` retains a
  close-up legacy event near end-of-stream. Thresholds must not be changed from
  count totals alone.
- Storage/schema, dependencies, Service Worker behavior, app versions, deployed
  UI, and user data remain unchanged. The current branch still contains the
  previously documented identifying pathname in reachable history and must not
  be pushed.

Next task:

- Capture privacy-safe derived form metrics from the public `43254`, `40769`,
  and `48725` videos and add a deterministic Node replay fixture seam. Use those
  fixed inputs to reproduce the true `43254` release and the three false-event
  classes before changing legacy continuity, adaptive temporal coincidence, or
  end-of-stream pending semantics.

### 2026-07-29 - Task 6 deterministic form-metric replay fixtures

- Added a bounded, deterministic Node replay seam for the exact production
  detector order: velocity calculation, current-frame history push, 200-frame
  cap, then `stepFormPhase`. Each fixture gets fresh detector, velocity,
  history, and retained-release state; cancellation is applied before release.
  No synthetic EOF frame or shot summarization is added.
- Added two reviewed, tracked sample schedules derived from license-compatible
  public Pixabay videos: `oblique-single-release` (`43254`) and
  `scene-cut-arrow-retrieval` (`40769`). The JSON contains scalar detector
  inputs only, including one draw-wrist normalized x/y/visibility time series;
  it contains no video, pixels, full 33-point landmark set, URL, path, device,
  user identifier, or private-practice data.
- The loader caps source size at 256 KiB and frames at 5,000, requires exact
  keys/profile/columns and finite monotonic data, and rejects duplicate or
  unknown raw JSON keys before parsing. Runtime/parity failures return `1`;
  schema/config/dependency failures return `2`.
- Extended the real-video harness with an explicitly gated
  `--record-only --capture-derived-fixtures` path. It allowlists the two source
  video hashes, records core/model/runtime hashes plus Playwright/Chromium
  versions, and writes a content-addressed immutable candidate only after
  browser-to-Node event parity and actual visible-shot-count parity pass.
- Corrected the current Mixkit 34710/48725 license record to Restricted License
  / Personal Use only. They are excluded from tracked/public metric fixtures,
  capture allowlists, and default downloads. Local personal diagnostics require
  the explicit `fetch-videos.py --include-restricted-personal` opt-in.
- Added 13 stable Node infrastructure checks and eight Python tests for capture
  gating, allowlists, immutable writes, the Python-to-Node bridge, parity,
  error taxonomy, and default fetch selection. The stable Node suite now runs
  through `check:form`; semantic acceptance remains separate while known
  detector defects are RED.

Validation:

- TDD RED: the first Node run exited `1` because the fixture module did not
  exist; the first Python run exited `1` because capture helpers did not exist.
  The default-fetch boundary test also exited `1` before public and restricted
  source maps were separated.
- `npm run test:form-fixtures`: pass, 13 checks.
- `python -B tools/golden-replay/test_golden_expectations.py`: pass, 28 tests.
- `npm run check:form`: pass.
- `npm run check:all`: pass, including app, globals, analysis, form,
  gamification, today's result, security, UI, PWA, storage, and version gates.
  An earlier run hit a transient `EPERM` on the UI smoke-only browser profile;
  `check:ui` and a clean full rerun both passed.
- `npm run lint`, `npm run format:check`, Node syntax checks, Python AST parsing,
  and `git diff --check`: pass.
- `npm run golden:form-fixtures`: expected acceptance RED, exit `1`, with
  exactly two known failures. `oblique-single-release` misses the reviewed
  `4300--4600 ms` true window and retains a late `6742.088 ms / close` event;
  `scene-cut-arrow-retrieval` retains an unwanted
  `9157.544 ms / adaptive` event instead of zero shots.
- Independent strict review and a separate verifier both returned PASS with no
  blocker, major, or minor findings. No network download or real-video
  recapture was required for the final review.

Risk notes:

- This task makes detector failures reproducible; it does not fix their
  semantics. Product and iPhone field acceptance remain incomplete.
- The captured MediaPipe sample schedule is scheduler-sensitive. Runtime asset
  hashes and versions are recorded, but exact MediaPipe recapture is not
  claimed; deterministic replay begins at the tracked scalar frames.
- Mixkit `48725` can no longer supply a public EOS-pending fixture without
  evidence of a compatible historical grant. EOS lifecycle behavior still
  needs a license-compatible public sample or a separate synthetic lifecycle
  contract.
- The fixture JSON uses capture-generated numeric-array formatting and is not
  part of the repository's Prettier glob; schema, privacy, replay, and JSON
  parsing gates pass.
- Storage/schema, dependencies, Service Worker behavior, version markers,
  release/deployment, and persisted user data remain unchanged.
- The current branch still has the previously documented identifying pathname
  in reachable history and must not be pushed. Final publication requires a
  sanitized branch/tree from `main` or a separately approved history rewrite.

Next task:

- Use `oblique-single-release` as a fixed diagnostic to identify and correct the
  legacy continuity/evidence defect that misses the `4300--4600 ms` true release
  and retains `6742.088 ms`. Keep `scene-cut-arrow-retrieval` and all synthetic
  form checks as non-regression gates; defer a separate adaptive scene-cut
  change unless the evidence proves the same root cause.

### 2026-07-29 - Task 6 legacy release continuity

- Reproduced the oblique failure deterministically and traced two consequences
  of the same legacy evidence defect. The old path combined a stale
  `maxV=32.161` with later close/position evidence at `4061.929 ms`, then let
  that provisional candidate occupy confirmation/refractory through the real
  release. A separate low-quality pose jump at `6742.088 ms` reused the same
  non-coherent window aggregation and was retained through a long null run.
- Added `legacyReleaseContinuity` to require the current history tail, timestamp,
  velocity, minimum departure, and draw-arm continuity to describe the same
  frame. The calibrated fallback additionally requires motion away from the
  immediately preceding usable frame and the session-local release speed. The
  fixed high-speed path keeps its legacy speed threshold. NB/NB2/null-bridge,
  pending cancellation, refractory, confidence, and dW-visibility policies are
  unchanged.
- Added synthetic regression coverage for stale velocity, a discontinuous pose
  jump, calibrated sub-threshold departure, the 15 fps accuracy boundary, exact
  floating-point boundaries, non-finite draw-arm input, stale history identity,
  and a preceding null frame.
- Promoted `oblique-single-release` into the stable form check. It must match the
  reviewed count/window and retain the `close` legacy label. Production replay
  now retains exactly `4457.414 ms / close`; the `6742.088 ms` event is absent.
- Kept the separate scene-cut defect isolated. Its retained result remains
  exactly `9157.544 ms / adaptive`; the first already-canceled legacy candidate
  moves from `1241.174` to `1220.075 ms`, with the same
  `1641.490 ms / no-depart` cancellation and no downstream state change.

Validation:

- TDD RED before production changes:
  - `npm run test:form-fixtures` failed because the retained
    `6742.088 ms / close` event was outside `[4300, 4600]`.
  - `node tools/check-form-core.js` failed because stale velocity plus later
    anchor evidence produced one release instead of zero.
- `npm run check:form`: pass.
- `npm run check:all`: pass, including app, globals, analysis, form,
  gamification, today's result, security, UI, PWA, storage, and version gates.
- `npm run test:e2e`: pass, 41 tests.
- `npm run lint`: pass.
- `npm run format:check`: pass.
- Targeted Prettier check for the three changed JS files: pass.
- `python -B tools/golden-replay/test_golden_expectations.py`: pass, 28 tests.
- `git diff --check`: pass.
- `npm run golden:form-fixtures`: expected exit `1` with exactly the remaining
  scene-cut semantic mismatch. The oblique case passes at
  `4457.414 ms / close`.
- Initial strict review found a missing legacy-label assertion and targeted
  formatting drift; both were fixed. Adversarial review rejected an initial
  fixed-four-frame implementation for FPS dependence and an arm-continuity
  bypass. The implementation was redesigned, and the final adversarial review
  and a separate fresh verifier both returned ready-to-commit with no blocker
  or major finding.

Risk notes:

- The deterministic public fixture proves this sample schedule, not the
  required iPhone 18-shot field matrix. The `45°` continuity bound and
  calibrated path still need multiple real camera angles, handedness settings,
  and range placements.
- At 10 fps, one low-speed departure frame followed by a calibrated-speed frame
  can still lose the two-close-frame evidence to the existing 250 ms window.
  The UI already treats less than 15 fps as below the accuracy boundary; normal
  10 fps ease-out profiles remained detected in the adversarial probe.
- `scene-cut-arrow-retrieval` remains an enforcing RED and is the next detector
  task. Do not hide it by weakening expectations.
- Storage/schema, dependencies, Service Worker behavior, version markers,
  release/deployment files, persisted user data, and fixture JSON are
  unchanged.
- The current branch still contains the previously documented identifying
  pathname in reachable history and must not be pushed. Final publication
  requires a sanitized branch/tree from `main` or an explicitly approved
  history rewrite.

Next task:

- Use `scene-cut-arrow-retrieval` to diagnose and correct the independent
  adaptive temporal-coincidence false positive at `9157.544 ms`. Add a RED
  no-shot semantic regression first, preserve the now-green oblique fixture and
  all adaptive/legacy/NB/NB2 synthetic checks, and do not loosen the reviewed
  zero-shot expectation.

### 2026-07-29 - Task 6 adaptive departure temporal coherence

- Reproduced the remaining scene-cut false positive deterministically at
  `9157.544 ms / adaptive`. The scene cut itself was not the cause: new hold
  evidence formed after the cut at `7894.855 ms`, the wrist then remained
  beyond the relative departure boundary for about `1129.586 ms`, and the old
  candidate combined that stale departed pose with a later inward
  `maxV=6.530` sample and a separate direction jitter.
- Added a fresh departure-origin contract to `adaptiveReleaseCandidate`.
  Normal candidates must contain the most recent below-departure span inside
  the existing 250 ms rise window, and qualifying velocity is limited to that
  span's origin or later. A speed spike before a newer origin can no longer be
  combined with a slow later departure.
- Preserved null-only occlusion recall. When the current frame is the first
  usable observation after pose loss, the latest prior usable frame may bridge
  the rise window only when it is at or after active evidence and still below
  the departure boundary. The existing 1.5-second evidence expiry remains the
  outer limit.
- Made adaptive candidates fail closed unless the complete history has finite,
  strictly increasing, non-future timestamps and the unique tail frame matches
  the current raw-metric object. This prevents duplicate, out-of-order, future,
  or non-finite prefix entries from preserving an origin or contributing
  velocity.
- Added synthetic regression coverage for stale already-departed poses, exact
  250 ms and departure boundaries, speed before/at/after origin, duplicate
  current timestamps, evidence-time boundaries, 500 ms null-only recovery, and
  malformed timestamp prefixes. Existing direction, speed, floating-point,
  malformed-input, FPS, let-down, NB/NB2, cancellation, and refractory
  contracts remain green.
- Promoted `scene-cut-arrow-retrieval` into the stable semantic form check. It
  must match the reviewed zero-shot expectation and emit no gross adaptive
  release, so a later cancellation cannot hide a false candidate. The
  `oblique-single-release` result remains exactly one retained
  `4457.414 ms / close` event.
- Synchronized the adaptive design specification with the fresh-origin,
  origin-bound velocity, null-only recovery, and timestamp fail-closed
  contracts. Fixture JSON and reviewed expectations were not changed.

Validation:

- Initial TDD RED:
  - `node tools/check-form-core.js` failed with
    `adaptive candidate requires a fresh departure origin: expected false, got true`.
  - `npm run test:form-fixtures` failed because scene-cut expected zero retained
    shots but replay retained `9157.544 ms / adaptive`.
- Review-remediation RED:
  - speed-before-origin initially matched because `maxV` was collected
    independently of the new origin;
  - a short-window-only implementation lost the existing 260/500 ms null-only
    release recovery;
  - malformed future/duplicate/non-monotonic/non-finite history prefixes
    initially left a previously found origin eligible.
- `npm run check:all`: pass, including app, globals, analysis, form,
  gamification, today's result, security, UI, PWA, storage, and version gates.
- `npm run test:e2e`: pass, 41 tests.
- `npm run lint`: pass.
- `npm run format:check`: pass.
- `python -B tools/golden-replay/test_golden_expectations.py`: pass, 28 tests.
- `npm run golden:form-fixtures`: pass:
  - oblique: retained `4457.414 ms / close`;
  - scene-cut: retained `0`, adaptive gross events `0`.
- `git diff --check`: pass.
- Independent trace research and mutation probing confirmed the root cause and
  preserved 15/30/60 fps adaptive detection, A/B/C profiles, six-shot counting,
  the approved 100 ms fast-let-down tradeoff, 200/230/260/500 ms null-only
  recovery, and exact fixture event contracts. Final strict and adversarial
  reviews returned ready-to-commit with zero blocker, major, or minor findings.

Risk notes:

- These deterministic public fixtures and synthetic boundaries do not replace
  the required iPhone 18-shot field matrix. Real MediaPipe behavior still needs
  side-view, oblique, and normal-range validation, including handedness and
  camera-placement variation.
- Motion and speed occurring within one continuous below-departure span remain
  eligible by design. Crossing the boundary and forming a newer origin excludes
  the older speed. The remaining within-span tradeoff requires field evidence,
  not another blind threshold change.
- A malformed old timestamp now disables the adaptive candidate until that
  entry leaves the 200-frame history. Known production and replay callers
  generate monotonic timestamps; this is an intentional fail-closed fallback.
- Storage/schema, dependencies, Service Worker behavior, version markers,
  release/deployment files, persisted user data, and fixture JSON remain
  unchanged.
- The current branch still contains the previously documented identifying
  pathname in reachable history and must not be pushed. Final publication
  requires a sanitized branch/tree from `main` or an explicitly approved
  history rewrite.

Next task:

- Audit the existing form-diagnostic save/export path against the 18-shot field
  acceptance matrix and implement only the smallest missing privacy-safe
  handoff needed for an iPhone field run. Keep video and full landmarks
  ephemeral, avoid storage-schema changes without approval, and make every
  retained shot's threshold/evidence path reviewable before any release task.

### 2026-07-29 - Task 6 diagnostic handoff audit checkpoint

- Completed four independent read-only audits of the detector-to-storage path,
  iPhone field workflow, 18-shot acceptance contract, and privacy boundary.
  This checkpoint changes documentation only; implementation remains behind
  design approval.
- Confirmed that the core already returns all seven required adaptive-fire
  values: `anchorFloor`, `anchorEnter`, `releaseSpeed`, `evidenceAgeMs`,
  `evidenceStrength`, `departDelta`, and `fireEvidence`. Live capture keeps the
  complete object only transiently. Persisted `features[].diag` retains just
  `maxV`, `rise`, `nullFrames`, and `conf`; replay does not attach per-shot
  debug data; and `releaseFires.framesBefore` excludes the fire frame.
- Confirmed an acceptance-critical identity defect. Automatic cancellation
  removes the current `shots` array tail rather than the shot created by that
  pending detector receipt. If the newest receipt is manually removed during
  the confirmation window, a later cancellation can remove the preceding true
  shot. Manual removal also leaves no diagnostic outcome event.
- Confirmed that additive nested diagnostic fields are preserved by the current
  schema-5 normalization path, so the missing evidence can be added without a
  storage migration, key change, dependency, or Service Worker change.
- Confirmed that the only transferable diagnostic-bearing artifact is the full
  JSON database backup. It also contains unrelated sessions, equipment,
  settings, notes, active state, and trash, so it is unsuitable for
  privacy-minimized field evidence.
- Confirmed that `tools/serve-iphone.ps1` is not a live-camera field path. It
  serves a LAN IP over HTTP, which is not a secure context for
  `getUserMedia()`, and its MIME table omits the `.mjs` and `.wasm` types needed
  by the local pose model. A trusted HTTPS preview with correct MIME types, or
  a separately approved sanitized HTTPS deployment, is required for the human
  iPhone matrix.
- Reconciled the remaining acceptance gap: synthetic and licensed scalar
  fixtures are strong regression evidence, but they do not prove three real
  six-shot ends, at most one removable false positive per end, no automatic
  removal of a shown true shot, or complete evidence for every retained shot.
- Confirmed documentation drift in `tools/golden-replay/README.md`: it still
  describes the two tracked scalar fixtures as failing even though the current
  enforcing checks and progress evidence show them passing. It must be updated
  before GitHub preparation can be considered complete.

Validation:

- Four independent read-only audit reports completed at
  `c31ca937a8392feffe60aca20e8fdb21f6a47c12`.
- Repository and worktree were clean before this documentation update.
- No runtime, storage, UI, dependency, Service Worker, version, release, or
  deployment files changed in this checkpoint.

Risk notes:

- A field run on the current build cannot satisfy the evidence contract and can
  trigger the manual-remove/auto-cancel race. Do not treat it as acceptance.
- Diagnostics-only export must construct a fresh bounded allowlist object. It
  must exclude database records, persisted/user IDs, dates, paths, URLs, video,
  pixels, raw landmarks, free-form strings, and unbounded traces. Only
  export-local receipt ordinals may correlate a fire with its outcome.
- The current branch still contains the previously documented identifying
  pathname in reachable history and must not be pushed. Final publication
  requires a sanitized branch/tree from `main` or an explicitly approved
  history rewrite.

Next task:

- Obtain design approval for the smallest three-part handoff: exact pending
  shot identity and outcome tracking; complete live/replay fire snapshots; and
  a bounded diagnostics-only exporter in the default-off debug surface. After
  approval, write the design and implementation plan, then implement one small
  TDD task per run starting with the cancellation identity defect.

### 2026-07-29 - Task 6 golden replay documentation reconciliation

- Reconciled `tools/golden-replay/README.md` with the current deterministic
  fixture behavior. The two tracked scalar schedules are now documented as
  passing: `oblique-single-release` retains exactly
  `4457.414 ms / close`, while `scene-cut-arrow-retrieval` retains zero shots
  and emits zero gross adaptive releases.
- Moved the old `6742.088 ms / close` and
  `9157.544 ms / adaptive` results into explicit historical-regression context
  instead of presenting them as current output. The README now states that a
  passing scalar replay is not proof of current full-video or iPhone behavior.
- Corrected the fast Node test count from 13 to 15 and clarified the validation
  boundary: the standalone acceptance CLI is not a direct `check:all`
  dependency, but the Node fixture suite included by `check:form` enforces both
  tracked semantic contracts. The corresponding test label now names the
  standalone CLI boundary instead of claiming that all semantic acceptance is
  excluded.
- Clarified that real-video baselines are observational snapshots rather than
  truth, broadened the documented configuration/preflight exit-2 cases, and
  limited the local-server no-write claim to source videos, app source, and
  fixtures. The runner's documented gitignored `out/` artifacts remain
  unchanged.

Validation:

- `python -B tools/golden-replay/test_golden_expectations.py`: pass, 28 tests.
- `npm run test:form-fixtures`: pass, 15 tests, including the assertion that
  the scene-cut fixture emits zero adaptive release events.
- `npm run golden:form-fixtures`: pass, exit `0`:
  - oblique: retained `4457.414 ms / close`;
  - scene-cut: retained `0`.
- `npm run check:form`: pass, including the detector core and all 15 fixture
  checks.
- After the final evidence-attribution wording change, the first targeted and
  repository-wide Prettier checks reported only
  `docs/codex/codex-progress.md`; formatting that file resolved the drift.
- Targeted Prettier check for all three changed files: pass.
- `npm run format:check`: pass.
- `npm run lint`: pass.
- `git diff --check`: pass.
- Two independent read-only audits agreed on the current output, command
  taxonomy, test counts, provenance boundary, and exact README corrections.

Risk notes:

- The full-video runner and physical iPhone matrix were not run in this
  documentation task. Scheduler-sensitive video replay and real camera
  acceptance remain unproven.
- No runtime behavior, fixture, expectation, source-license record, storage,
  dependency, Service Worker, version, release, deployment, or user data
  changed. The only JavaScript change is a test-description string.
- The current branch still contains the previously documented identifying
  pathname in reachable history and must not be pushed. Final publication
  requires a sanitized branch/tree from `main` or an explicitly approved
  history rewrite.

Next task:

- Obtain design approval for the smallest three-part diagnostic handoff, then
  write the design and implementation plan. Start implementation with a TDD
  regression proving manual removal followed by detector cancellation cannot
  remove the preceding retained shot.

### 2026-07-29 - Local preview model-asset MIME and LAN safety

- Extended the existing cross-platform PWA asset gate to enforce the local
  preview-server contracts needed by form tracking. Both PowerShell helpers
  must serve `.mjs` as `text/javascript; charset=utf-8` and `.wasm` as
  `application/wasm`.
- Added separator-bound, case-insensitive repository-root containment to both
  helpers. A sibling path that merely shares the `archery-note` prefix can no
  longer pass the static-file boundary check.
- Made the LAN helper describe its real scope at startup: HTTP supports app
  preview and saved-video replay only, while iPhone live-camera capture
  requires a trusted HTTPS origin. It also warns that the repository root is
  exposed on all interfaces and must be used only on trusted private Wi-Fi.
- Corrected the stale feasibility-plan instruction that said the LAN HTTP
  helper could be reused for iPhone camera validation. The successful
  prototype used trusted LAN HTTPS; the current helper is not that field path.

Validation:

- Baseline `npm run check:pwa`: pass before adding the new contract.
- MIME TDD RED: `npm run check:pwa` exited `1` because `tools/serve.ps1` had no
  `.mjs` mapping.
- MIME and warning GREEN: `npm run check:pwa` passed after the two helper
  updates.
- Review-remediation RED: the strengthened gate exited `1` because
  `tools/serve.ps1` still used the prefix-only root check.
- Final focused GREEN: `npm run check:pwa` passed with MIME, warning, URL-label,
  and separator-bound containment contracts enforced.
- Windows runtime GET checks passed for both `tools/serve.ps1` on port 8741
  and `tools/serve-iphone.ps1` on port 8742. Both returned the exact expected
  Content-Type headers for the tracked MediaPipe `.mjs` and `.wasm` assets.
  The temporary server processes were stopped by exact PID, and both ports
  were confirmed free afterward.
- A read-only PowerShell boundary probe accepted an actual repository child
  and rejected a synthetic same-prefix sibling path.
- `npm run check:all`: pass, including app, globals, analysis, form, fixture,
  gamification, today's result, security, UI, PWA, storage, and version gates.
- `npm run lint`: pass.
- The first targeted and repository-wide Prettier checks after the final
  ledger addition reported only this progress file; it was reformatted before
  the final validation rerun.
- Final targeted Prettier check and `npm run format:check`: pass.
- `git diff --check`: pass. Both PowerShell helpers remain ASCII-only.
- Independent strict review found one major recovery gap: an invalid MIME
  response already stored in persistent `archery-note-pose-v1` could survive
  the server fix. A test-first remediation now requires the localhost helper
  to name that one-cache recovery and warn against clearing all site data.
  Automatic cache repair remains behind the Service Worker approval gate.
- Recovery TDD RED: `npm run check:pwa` exited `1` because
  `tools/serve.ps1` did not explain how to remove only the stale pose cache.
- Recovery GREEN: `npm run check:pwa` passed after adding the bounded recovery
  and data-loss warnings.
- Post-remediation strict re-review and a separate verifier both returned
  ACCEPT with zero blocker, major, or minor findings. They confirmed the
  Service Worker is unchanged and the remaining one-time manual recovery is
  accurately approval-gated.

Risk notes:

- This task does not create or claim a trusted HTTPS iPhone live-camera path.
  The physical 18-shot acceptance matrix remains unrun.
- Existing localhost users with an old invalid pose response must remove only
  `archery-note-pose-v1` once. The app does not yet self-heal that cache because
  changing Service Worker cache behavior requires explicit user approval.
- The LAN helper intentionally serves the repository root for local
  development. Path escape is blocked, but trusted-network use is still
  required because development files under that root are reachable.
- No detector behavior, daily phone UI, storage/schema, persisted data,
  dependency, Service Worker behavior, version marker, release, deployment,
  or model asset changed.
- The current branch still contains the previously documented identifying
  pathname in reachable history and must not be pushed. Final publication
  requires a sanitized branch/tree from `main` or an explicitly approved
  history rewrite.

Next task:

- Obtain design approval for the smallest three-part diagnostic handoff, then
  write the design and implementation plan. Start implementation with a TDD
  regression proving manual removal followed by detector cancellation cannot
  remove the preceding retained shot.

### 2026-07-29 - Live form-capture secure-context preflight

- Reproduced the current LAN-HTTP failure in a real Chromium origin with
  `isSecureContext === false`: tapping live analysis opened the full capture
  sheet, requested the pose module, and then showed generic camera/iOS advice.
  The browser had no `navigator.mediaDevices`, so the advice did not identify
  the actual HTTPS prerequisite.
- Added a fail-closed guard at the first line of `openFormCapture()`, before
  capture DOM creation, active-workflow state, the approximately 15 MB pose
  load, or `getUserMedia()`. It uses the existing accessible `appConfirm`
  dialog to explain the trusted-HTTPS requirement and offers only `閉じる` or
  `保存動画を選ぶ`.
- Kept saved-video replay independent of the secure-context guard. Choosing
  the fallback opens the existing `video/*` file picker without touching the
  pose loader or camera until a file is actually selected.
- Kept trusted loopback HTTP eligible for live capture by checking
  `window.isSecureContext`, not the URL protocol. The native HTTPS scheme and
  future trusted HTTPS previews therefore remain on the normal live path.
- Added a black-box Playwright regression for both insecure LAN-style HTTP and
  trusted loopback HTTP, plus a fast source-order contract in `check:form`.
  No detector threshold, count semantics, storage/schema, persisted data,
  dependency, Service Worker, version marker, or release behavior changed.

Validation:

- E2E TDD RED: the new insecure-origin test timed out looking for the HTTPS
  dialog because the unguarded implementation opened `.formCapture`.
- Source-contract TDD RED: `npm run check:form` failed because no guard existed
  before capture DOM creation.
- Copy-fit TDD RED: after mobile visual review shortened the CTA, both the E2E
  selector and source contract failed against the old longer label before the
  product copy was updated.
- Focused GREEN: the targeted Playwright run passed 2/2. The insecure case
  proves zero pose loads, zero camera calls, no capture sheet, an accessible
  explanatory dialog, and a working `video/*` fallback. After a synthetic file
  selection, the replay sheet and pose seam start while the camera seam stays
  untouched. The loopback case proves live startup remains eligible and
  reaches both pose and camera seams.
- `npm run check:form`: pass, including both tracked deterministic form
  fixtures.
- A 390 x 844 Chromium screenshot after the dialog animation confirmed that
  the title, message, and both actions fit without clipping; shortening the
  CTA keeps it on one line.
- `npm run test:e2e`: pass, 43/43.
- `npm run lint`: pass.
- `npm run format:check`: pass.
- `git diff --check`: pass.
- The first parallel `npm run check:all` attempt reached `check:ui` and failed
  with `EPERM` while cleaning its temporary Chrome profile. A standalone
  `npm run check:ui` then passed, and a fresh sequential `npm run check:all`
  passed every app, globals, analysis, form, gamification, today's-result,
  security, UI, PWA, storage, and version gate.
- Independent strict review returned zero blocker, major, or minor findings.
  Its additional Playwright WebKit 2311 probe confirmed that transient user
  activation remains active through the confirmation promise and opens the
  single-select `video/*` picker.
- An independent verifier initially found that the tracked E2E stopped at the
  file chooser. After adding synthetic file selection and direct replay
  assertions, its re-review returned zero findings and approved the
  checkpoint.

Risk notes:

- Chromium proves the web-platform boundary and file-picker handoff, but the
  dialog-to-picker user-activation path still needs confirmation in physical
  iPhone Safari. This is not a substitute for the trusted-HTTPS 18-shot field
  matrix.
- The change gives an actionable refusal on insecure HTTP; it does not create
  or claim a trusted HTTPS field endpoint.
- The current branch still contains the previously documented identifying
  pathname in reachable history and must not be pushed. Final publication
  requires a sanitized branch/tree from `main` or an explicitly approved
  history rewrite.

Next task:

- Obtain design approval for the smallest three-part diagnostic handoff, then
  write the design and implementation plan. Start implementation with a TDD
  regression proving manual removal followed by detector cancellation cannot
  remove the preceding retained shot.

### 2026-07-29 - Valid-to-valid pose-gap boundaries

- Corrected the tier-1 null-bridge duration from the first unusable sample to
  the last unusable sample to the actual interval between the last usable pose
  and the next usable pose. The previous calculation omitted both endpoint
  frame intervals and could also clip the start of a gap at the 250 ms rise
  window, making slow departures look like releases, especially at low frame
  rates.
- Kept the shipped limits unchanged: tier-1 remains inclusive through 150 ms,
  tier-2 remains greater than 150 ms and inclusive through 350 ms, and 151 ms
  gaps remain outside tier-1.
- Made a gap count whenever its interval intersects the rise window, including
  when all unusable samples have just moved outside the window but the recovery
  pose remains inside. Multiple gaps retain the longest intersecting interval.
  A missing preceding usable pose is treated as an unbounded gap and therefore
  fails closed.
- Added a one-nanosecond timestamp tolerance to only the tier-1/tier-2 gap
  boundaries. This absorbs accumulated fractional-frame rounding at 60 fps:
  mathematically exact 150 ms and 350 ms remain inclusive, while two
  nanoseconds above either boundary is classified on the correct outer side.
- Required the legacy release paths to receive the production history
  contract: finite, strictly increasing timestamps, no future frame, and the
  identical current raw metrics object at the `now`-timestamped tail.
  Future, duplicate, non-monotonic, stale-tail, or cloned-tail histories now
  suppress release detection instead of contributing corrupted gap or velocity
  evidence.
- Re-derived the older D-prime fixtures in valid-to-valid units: seven 20 ms
  null samples plus the 10 ms recovery interval are 150 ms; eleven such samples
  plus recovery are 230 ms and remain recoverable through NB2.
- Added direct regression coverage for integer and 60 fps 150 ms, 151 ms,
  rise-window-left-edge multiple gaps, unknown gap starts, 60 fps NB2 lower
  and 350 ms upper boundaries, two-nanosecond exclusions, and every chronology
  contract clause.

Validation:

- Initial TDD RED: a 151 ms valid-to-valid gap produced one release instead of
  zero. The exact 150 ms companion already produced one release.
- Independent review RED: after the first correction, a 151 ms gap whose only
  null sample had left the rise window was forgotten in favor of a later
  100 ms gap and still produced one `close/nb` release.
- Chronology RED: a future null history entry produced one release instead of
  failing closed.
- Fractional-frame RED:
  - mathematically exact 150 ms at 60 fps evaluated as
    `150.00000000000068 ms` and was rejected;
  - mathematically exact 350 ms at 60 fps evaluated just above 350 ms and was
    rejected.
- Counterfactual mutation checks proved that every new seam is observable.
  Reverting full-history interval scanning, the closure overlap condition,
  chronology gating, current-tail timestamp, raw identity, the 1 ns tolerance,
  or either NB2 tolerance bound makes its dedicated regression fail.
- `npm run check:form`: pass, including the detector suite and all 15 metric
  fixture infrastructure checks.
- `npm run golden:form-fixtures`: pass:
  - oblique retained one `4457.414 ms / close` release;
  - scene-cut retrieval retained zero releases.
- `python -B tools/golden-replay/test_golden_expectations.py`: pass, 28 tests.
- `npm run check:all`: pass, including app, globals, analysis, form,
  gamification, today's result, security, UI, PWA, storage, and version gates.
- `npm run lint`: pass.
- `npm run format:check`: pass.
- `git diff --check`: pass.
- The first parallel `check:all` attempt encountered `EPERM` because UI smoke
  and the full E2E run concurrently opened the same temporary Chromium profile.
  No artifact was deleted; a fresh sequential `check:all` passed.
- Final fresh `npm run test:e2e`: pass, 43/43, after the detector refinements
  and ledger formatting.
- The full scheduler-sensitive real-video runner completed all five local
  sources on the final detector:
  - the reviewed positive retained one release at `4315.630 ms` and passed its
    `4300-4600 ms` truth window;
  - three zero-shot sources retained zero releases and passed;
  - the close-up negative retained one false release at `6204.595 ms` after
    four earlier candidates were canceled, so the overall runner exited `1`.
    This remains a real product-accuracy gap and was not reclassified as truth.
- Independent boundary probe, independent verifier, and strict reviewer all
  returned ACCEPT on the final diff. Strict review reported zero blocker,
  major, or minor findings for this checkpoint.

Risk notes:

- The real-video runner is scheduler-sensitive. This run proves that the
  reviewed positive can still be detected after the gap correction and exposes
  one remaining negative false positive; it is not a substitute for the
  physical iPhone 18-shot acceptance matrix.
- A separate read-only Chromium probe reproduced a live-view identity defect
  three times out of three: if the user manually removes a pending candidate,
  its later automatic cancellation removes the preceding retained real shot.
  Fixing it requires the still-unapproved stable shot-identity handoff.
- Current diagnostics cannot prove every retained shot's fire-time evidence,
  and the only shareable JSON path exports the full practice database. The
  privacy-minimized diagnostic handoff remains approval-gated.
- A production-velocity adaptive positive characterization and the physical
  iPhone matrix remain missing. Existing scalar golden positive evidence uses
  the `close` path.
- No UI, persisted data, storage schema, dependency, Service Worker, version
  marker, release, deployment, or user data changed in this checkpoint.
- The current branch still contains the previously documented identifying
  pathname in reachable history and must not be pushed. Final publication
  requires a sanitized branch/tree from `main` or an explicitly approved
  history rewrite.

Next task:

- Add the production-velocity adaptive positive characterization as the next
  safe detector checkpoint. In parallel, obtain explicit approval for the
  three-part diagnostic handoff: stable shot identity and outcome mapping,
  complete live/replay fire snapshots, and a default-off bounded
  diagnostics-only export.

### 2026-07-29 - Production-velocity adaptive positive characterization

- Added a detector characterization that accepts only normalized form metrics
  and derives every velocity through the shipped
  `makeFormVelocitySource().step(history, raw, now)` path. It does not inject
  precomputed velocity into the detector.
- Reproduced the capture/replay processing order in one end-to-end scenario:
  compute velocity, push the identical current raw object, cap history at 200,
  run `stepFormPhase`, and summarize the release immediately from that same
  history using the returned `anchorStartTs` and top-level `anchorEnter`.
- Used a 60 fps sequence with 12 setup/draw frames, 180 oblique hold frames
  cycling through anchor norms `0.47/0.475/0.48`, and 25 follow-through frames.
  Nine one-frame wrist displacements and their returns produce exactly 18 of
  180 hold velocities at approximately 7 torso-lengths per second. The release
  wrist displacement produces approximately 8.5 torso-lengths per second.
- Proved the full positive outcome: the detector visits DRAWING, ANCHORING,
  FULL_DRAW, RELEASE, and FOLLOW; emits exactly one adaptive release; emits no
  cancellation; learns `anchorFloor=0.47`, `anchorEnter=0.59`, and the capped
  noise-adapted `releaseSpeed=8`; and keeps no legacy velocity label.
- Proved that the fire-time history is bounded and ends with the current
  timestamp and identical raw object. The resulting summary is non-null,
  non-degraded, uses 173 primary hold frames, reports a 3000 ms hold and
  `anchorNorm=0.475`, and preserves the supplied angle and confidence medians.
- Extended the capture/replay source contract through the complete production
  handoff. Both loops must keep velocity, current push, cap, detection,
  `released`, and a direct synchronous `onShot` call in that order, and each
  `onShot` must begin by directly summarizing the same history.
- Confirmed the adaptive candidate remains pending at the inclusive 400 ms
  boundary, clears on the next 60 fps frame without cancellation, and leaves
  history capped at 200.
- This checkpoint changes tests only. Detector thresholds, runtime behavior,
  UI, storage/schema, persisted data, Service Worker, dependencies, version
  markers, model assets, and user data are unchanged.

Validation:

- Baseline disposable probe observed one adaptive release, zero cancellations,
  18/180 computed hold outliers near 7, computed release velocity
  `8.500000000000075`, `anchorEnter=0.59`, `releaseSpeed` approximately 8,
  `holdMs=2999.999999999993`, and a non-degraded 173-frame summary.
- Counterfactual probes proved the new seams are observable:
  - zeroing the shipped velocity source produces zero releases;
  - running detection before the current history push produces zero releases;
  - omitting the adaptive summary boundary changes the summary to
    `degraded=true` with 29 fallback frames;
  - forcing long-hold calibration to retain the default speed 6 fails the new
    exact learned-speed assertion;
  - delaying the capture `onShot` call fails the synchronous production-order
    contract.
- `npm run check:all`: pass, including app, globals, analysis, form,
  gamification, today's result, security, UI, PWA, storage, and version gates.
- `npm run golden:form-fixtures`: pass:
  - oblique retained one `4457.414 ms / close` release;
  - scene-cut retrieval retained zero releases.
- `python -B tools/golden-replay/test_golden_expectations.py`: pass, 28 tests.
- `npm run test:e2e`: pass, 43/43.
- `npm run lint`: pass.
- `npm run format:check`: pass.
- `git diff --check`: pass.
- The initial independent specification and strict reviews both returned the
  diff for stronger evidence: one required exact learned-speed coverage and
  direct history-tail assertions; the other demonstrated that a delayed live
  summary mutation still passed. After remediation, both reviewers returned
  ACCEPT with zero blocker, major, or minor findings. A third independent
  verifier also returned ACCEPT after reproducing all numeric outcomes and the
  zero-velocity and missing-summary-boundary mutations.

Risk notes:

- This begins at normalized form metrics. It does not exercise MediaPipe
  landmark extraction, real video scheduling, camera permissions, or physical
  iPhone motion, and it does not replace the 3-condition/18-shot field matrix.
- The full five-video runner was not repeated because no product detector code
  changed. Its last final-detector run remains four of five truth cases: the
  reviewed positive passed, while the close-up negative retained one false
  release at `6204.595 ms`.
- The live manual-delete then delayed-cancel identity defect remains
  reproducible and unfixed. Stable shot identity, complete fire snapshots, and
  a privacy-minimized diagnostics-only export remain one approval-gated design
  handoff and were not changed here.
- The current branch still contains the previously documented identifying
  pathname in reachable history and must not be pushed. Final publication
  requires a sanitized branch/tree from `main` or an explicitly approved
  history rewrite.

Next task:

- Diagnose the remaining full-video close-up false release at `6204.595 ms`
  frame by frame, read-only first. Compare its hold evidence, departure origin,
  velocity timing, and confirmation lifecycle with the reviewed positive and
  this production-velocity positive before proposing any detector change.

### 2026-07-29 - Close-up false-fire causal diagnosis

- Kept the product detector, view, tests, storage, and release surface
  unchanged while tracing the remaining reviewed close-up false fire from its
  hold evidence through the end of the video.
- Earlier `close/vel` candidates in the target observation were self-repaired
  by the existing confirmation lifecycle. The final candidate was the only
  retained result.
- Reconstructed the final decision from transient unrounded diagnostics before
  the local output was overwritten. A short fixed-close hold was followed by
  an outward landmark jump, then a fast inward rebound. The rebound still met
  the legacy rise, current-speed, and draw-arm predicates. Its immediate
  direction was inward, so the direction predicate failed, but the legacy fast
  route does not require positive departure direction and emitted `close/vel`.
  No reusable restricted-video scalar schedule is copied into this tracked
  ledger.
- Confirmed a second necessary condition for retaining this false candidate.
  After the fire, the trace did not sustain the required departure evidence
  and then moved back below its boundary. Video end arrived well inside the
  400 ms confirmation window, before the pending candidate could be resolved.
- Confirmed that saved-video replay handles end-of-stream by stopping the loop
  and reporting completion. It neither resolves `detector.pendingRelease` nor
  removes the provisional item from `shots`, so the unresolved candidate
  remains enabled for saving as a detected shot.
- Compared the retained reviewed positive at `4315.630 ms`. It used the same
  `close/vel` route, had the same qualifying close-frame count, no null gap,
  and similar velocity and rise. Its discriminating observations were a
  positive immediate direction and sustained post-fire departure; its pending
  state cleared before video end.
- The production-velocity synthetic positive remains a separate adaptive
  route. It clears its pending state on the first frame after the inclusive
  400 ms boundary, so neither the target direction predicate nor a correctly
  modeled end-of-stream review state should alter that positive.
- Falsified the simple alternatives:
  - changing only the required close-frame count cannot distinguish this pair
    because both decisions had the same qualifying count;
  - changing the learned anchor boundary does not explain the target fire,
    because it had no adaptive evidence and used the fixed `close` route;
  - a simple global `CONF_GATE=.72` gate was unsafe for the current fixtures:
    an independent probe removed the target false fire but caused the
    scene-cut negative to retain a shot;
  - resetting detector and adaptive state before the final scene did not
    remove the false fire, so leaked prior cancellation state is not causal.

Validation:

- Several fresh serialized real-video observations completed successfully but
  produced different retained counts and event schedules. This confirms that
  the Python/MediaPipe runner is an observation tool, not a deterministic
  regression fixture. Multiple runs again ended with a candidate still inside
  its 400 ms confirmation window.
- `node tools/golden-replay/replay-form-fixtures.js`: pass:
  - the oblique scalar fixture retained one `4457.414 ms / close` release with
    `pendingAtEnd=false`;
  - the scene-cut fixture retained zero releases.
- Applied the existing `+.04` direction predicate to the legacy fast route
  only in memory, without editing a file. `node tools/check-form-core.js`
  remained fully green, including the production adaptive characterization.
  Both scalar fixtures preserved their exact release/cancel event sequences.
  The predicate rejects the target inward decision and accepts the reviewed
  positive outward decision.
- An independent counterfactual verifier advanced the captured pending state
  beyond 400 ms with continued low-anchor observations and reproduced the
  expected `no-depart` cancellation. It also showed why an unconditional
  end-of-stream cancellation is unsafe: truncating a real final shot before
  enough follow-through evidence creates the same unresolved state.
- Four read-only agents independently audited the target lifecycle,
  positive/negative separation, fixture and runner limitations, and ranked
  counterfactuals. They agreed that directionless fast matching and the
  unresolved end-of-stream state explain this run. They also agreed that
  direction alone is not a complete close-up-video fix because a different
  MediaPipe sampling schedule can observe the same false scene with a positive
  direction.

Risk notes:

- This is a diagnosis-only checkpoint. No detector behavior, user-facing UI,
  persisted data, storage/schema, dependency, Service Worker, version marker,
  model asset, or user data changed.
- The restricted local close-up video and any scalar schedule derived from it
  remain untracked and must not be published as fixtures or documentation.
  The original target JSON was overwritten by a concurrent local replay after
  its decision and post-fire lifecycle were captured transiently, so this
  observation is not a durable release artifact.
- A legacy-fast-only direction requirement is promising for the target event
  and passed the targeted deterministic checks above, but its recall impact
  still needs a synthetic RED regression and the physical iPhone matrix. A
  separate sampling of the negative scene produced a positive direction, so it
  cannot close the whole acceptance gap by itself.
- End-of-stream must not silently leave an unresolved candidate saveable as a
  detected shot, but discarding every pending candidate would silently lose a
  genuine shot near the end of capture. A safe UI resolution also depends on
  targeting the exact provisional shot rather than the current fragile
  last-array-item behavior.
- The exact pending-shot identity and outcome mapping, complete live/replay
  fire snapshots, and default-off bounded diagnostics-only export remain the
  same three-part approval-gated handoff. None was implemented here.
- The current branch still contains the previously documented identifying
  pathname in reachable history and must not be pushed. Final publication
  requires a sanitized branch/tree from `main` or an explicitly approved
  history rewrite.

Next task:

- Add an anonymous synthetic regression for an inward legacy-fast rebound and
  its outward true-positive companion, without copying restricted-video
  scalars. Confirm that the new regression is RED, implement only the minimum
  direction-coherence correction, then require the complete deterministic
  suite to return GREEN. Keep end-of-stream shot mutation unchanged until
  stable pending-shot identity and outcome mapping are explicitly approved.

### 2026-07-29 - Legacy-fast direction coherence

- Added an anonymous, physically coherent synthetic pair that keeps anchor
  evidence, total rise, current speed, arm continuity, and frame timing
  equivalent while reversing only the final movement direction.
- The outward companion remains one detected legacy release. The inward
  rebound is now zero releases.
- Added direct helper boundaries proving that the existing `+0.04` direction
  threshold is inclusive for `fastMatched` and that a value immediately below
  it is excluded.
- Confirmed the intended RED before editing production code:
  `legacy detection rejects an inward rebound` expected zero releases and
  observed one.
- Moved no threshold and added no new detector state. The production change
  reuses the existing direction predicate in the fixed-speed `fastMatched`
  branch.
- A final strict review then reproduced a recall regression: production
  velocity skips a transient null pose and measures from the latest non-null
  wrist, while the first direction change inspected only the immediately
  previous array element. A short outward shot after one missing pose therefore
  had fast velocity but unknown direction and fell to zero releases.
- Added a second anonymous production-path pair that derives velocity through
  `computeFormVelocity`. It fixes three outcomes together: a bounded null gap
  preserves one outward fast shot, the same computed speed with an inward
  direction remains zero, and a gap beyond the tier-1 cap remains zero.
- Confirmed this companion RED before remediation, then aligned only the fast
  direction origin with the velocity origin: it may scan across actual null
  frames to the latest non-null pose within the existing 150 ms tier-1 cap.
  It does not skip a non-null low-confidence or low-visibility pose. The
  calibrated path still requires the immediately adjacent usable frame.
- The adaptive, NB, and NB2 implementations are unchanged. Updated both legacy
  continuity comments to document the bounded fast origin and adjacent
  calibrated origin.
- End-of-stream handling, pending-shot mutation, UI, persisted data,
  storage/schema, Service Worker, dependencies, version markers, model assets,
  and user data were not changed.

Validation:

- `node tools/check-form-core.js`: expected RED for the inward rebound before
  the first production edit; expected RED for the bounded-gap outward companion
  after strict review; pass after the bounded origin correction.
- `npm run check:form`: pass, including the bounded fixture contract and both
  public scalar fixtures.
- `npm run check:all`: pass, including app, globals, analysis, form,
  gamification, today's result, security, UI, PWA, storage, and version gates.
  An earlier parallel run collided with the simultaneous E2E Chromium profile
  and failed UI cleanup with `EPERM`; the required serialized rerun passed.
- `npm run lint`: pass.
- `npm run test:e2e`: pass, 43/43.
- `python -B tools/golden-replay/test_golden_expectations.py`: pass, 28/28.
- `npm run format:check`: the first run identified wrapping in this appended
  ledger section; after formatting this document only, pass.
- An additional whole-file `npx prettier` check on the changed core and test
  files reported pre-existing formatting differences in unchanged sections.
  The changed hunks match Prettier output, so no unrelated bulk rewrite was
  performed.
- `git diff --check`: pass.
- Direct public fixture replay remained event-equivalent:
  - the oblique positive retained its single reviewed `close` release and
    ended with no pending candidate;
  - scene-cut retrieval retained zero releases and ended with no pending
    candidate.
- A full serialized five-video CPU/0.25x observation produced the expected zero
  retained releases for all four negative cases, including the close-up target.
  Its public positive retained one release but outside the reviewed timing
  window, so that run was correctly recorded as four of five rather than a
  pass.
- Re-running the public positive alone retained one release inside its reviewed
  window and passed. Landmark-frame counts differed materially between the two
  runs, confirming that the real-video harness remains a scheduler-sensitive
  observation rather than a deterministic gate.
- Two additional serialized close-up observations each retained one false
  release. Across the three new observations, only one passed. One failed run
  retained its last provisional fire, while the other retained an earlier fire
  and later canceled the final one. Direction coherence therefore removes the
  diagnosed inward sample but does not solve the negative scene across
  MediaPipe sampling schedules.
- Three independent read-only reviews returned qualified ACCEPT for this
  checkpoint. They confirmed the synthetic pair, exact boundary, public
  fixtures, and legacy route isolation. They also agreed that this correction
  is an in-scope bug fix, not a complete close-up or field-acceptance solution.
- The first final verifier returned ACCEPT, but the first final strict review
  returned the transient-null recall regression above. That RETURN was treated
  as blocking and remediated before commit.
- After remediation, the same strict reviewer and an independent verifier both
  returned ACCEPT with zero blocker, major, or minor findings. Their fresh
  probes covered low-confidence and low-visibility origins, the inclusive
  150 ms gap boundary, the over-limit boundary, and in-memory reversions of
  both the direction predicate and bounded origin.
- After remediation, a second five-video observation passed three of five:
  all three Mixkit/target negatives, including the close-up target, retained
  zero; the public positive missed its reviewed shot and the public 40769
  negative retained one. Their fire-time diagnostics showed no null gap, so
  neither failure used the new bounded-gap fast route.
- Re-running those two public videos retained one positive approximately one
  frame before its strict review window and again retained one 40769 false
  shot. A fresh privacy-bounded 40769 metric capture then retained zero, and
  deterministic replay under current versus an in-memory direction-only core
  produced identical release/cancel events. This isolates runner sampling from
  the bounded-gap semantic change.
- Two additional close-up repeats retained two and one false shots. The
  retained candidates used ordinary no-gap velocity or the existing NB route,
  never the new bounded-gap fast route. Real-video instability and the broader
  false-fire gap therefore remain, but the recall remediation did not create
  the observed retained candidates.

Risk notes:

- The fixed-speed branch can now bridge actual null poses only when its latest
  non-null direction origin is within the existing 150 ms tier-1 cap. The
  calibrated route still fails closed across any missing adjacent pose, and
  gaps over the cap remain owned by NB2. The physical matrix must still include
  15 fps and transient pose-loss shots before release.
- In valid detector state, the learned legacy speed is bounded below the fixed
  fast threshold. On contiguous observations, fast is normally a diagnostic
  subset of calibrated; across a bounded null gap, fast remains the stricter
  high-speed recall path while calibrated requires adjacency.
- The real-video repeats prove that immediate direction alone cannot close the
  target false-fire gap. No additional confidence, visibility, or movement
  threshold should be activated from this evidence alone.
- The restricted close-up source and its derived frame schedule remain local
  and untracked. This ledger records only aggregate outcomes and lifecycle
  shape.
- The physical iPhone 3-condition/18-shot matrix remains incomplete, so the app
  is not yet ready for a product-complete or publish-ready claim.
- Stable pending-shot identity/outcome mapping, complete live/replay fire
  snapshots, and a default-off bounded diagnostics-only export remain the
  explicitly approval-gated diagnostic handoff. End-of-stream shot mutation
  remains unsafe until the exact provisional shot can be targeted and a real
  final shot can be distinguished from an unresolved false candidate.
- The current branch still contains the previously documented identifying
  pathname in reachable history and must not be pushed. Final publication
  requires a sanitized branch/tree from `main` or an explicitly approved
  history rewrite.

Next task:

- Obtain explicit approval for the three-part diagnostic handoff. After
  approval, implement stable provisional-shot identity and outcome mapping as
  the first isolated TDD checkpoint. Keep complete snapshots, bounded export,
  and end-of-stream resolution as later one-task checkpoints so storage and
  privacy behavior remain reviewable.

### 2026-08-03 - Approved form diagnostic handoff design

- The user selected the view-owned receipt approach (option A) and explicitly
  approved all three previously gated handoff slices: stable provisional-shot
  identity/outcome mapping, complete live/replay fire snapshots, and a
  default-off bounded diagnostics-only JSON export.
- Added the written design at
  `docs/superpowers/specs/2026-08-03-form-diagnostic-handoff-design.md`.
- The design allocates an opaque receipt ID before shot summarization, uses the
  same ID as `shot.id` when a visible shot exists, keeps manual and detector
  outcomes on separate axes, and forbids every array-tail cancellation
  fallback.
- The design keeps `stepFormPhase()` independent of UI identity, preserves
  unresolved EOS shots without adding an EOS keep/delete policy, and defines
  exact fail-closed behavior for missing or mismatched identities. One active
  operational receipt remains outside the 32-entry diagnostic archive, so
  exact-ID cancellation still works after overflow. The unreachable-in-normal-
  use receipt-sequence ceiling also fails closed: it clears deletion ownership,
  latches desynchronization, creates no shot, and freezes that workflow instead
  of risking a stale cancellation target.
- The complete fire snapshot contains exactly the seven acceptance fields.
  A diagnostics-only matrix coordinator selects three exact current-version
  live records by ID and fixed condition slot; replay, array reordering,
  duplicate IDs, restored substitutions, stale versions, overflow, invalid
  outcomes, and incomplete evidence fail closed.
- The export projects fresh allowlisted objects, remaps runtime IDs to local
  ordinals, caps each run at 32 receipts and the pretty-printed UTF-8 artifact
  at 65,536 bytes, and excludes practice records, dates, IDs, arbitrary
  strings, media, raw landmarks, frame traces, settings, and device claims.
  Share cancellation has no transport fallback, and native diagnostic cache
  files have explicit stale-file and final cleanup contracts.
- Current schema-5 nested-field preservation makes the diagnostic additions
  additive. The design does not authorize or require a storage migration,
  storage-key change, dependency, Service Worker change, version bump,
  release, deployment, public push, PR, or history rewrite.
- Matrix record/coordinator commits are specified as one synchronous save with
  exact in-memory rollback and a frozen retry-or-close state on storage failure;
  no failed write may advance the operator to the next condition.
- No runtime, test, storage, UI, Service Worker, dependency, version, release,
  deployment, or user-data behavior changed in this design checkpoint.

Validation:

- Self-review found and removed stale alternatives, undefined invariant
  diagnostics, array-order source selection, ambiguous share fallback, save
  rollback gaps, and the sequence-exhaustion stale-owner edge. Placeholder and
  contradiction scans are clean.
- Final design SHA-256
  `3A549661C2E4129D4D836A0FD2D5081BF51971F7950FF2961FE2C72197688814`
  received independent `ACCEPT` results for exact-ID lifecycle, privacy/source
  selection, schema-5/storage rollback compatibility, and holistic consistency.
- `npx prettier --check docs/superpowers/specs/2026-08-03-form-diagnostic-handoff-design.md docs/codex/codex-progress.md` - PASS.
- `npm run format:check` - PASS.
- `git diff --check` - PASS.
- Runtime/app tests were not run because this checkpoint changes design and
  progress documentation only; no production or test code changed.

Risk notes:

- The written design still requires the user's review before an implementation
  plan or production code is written.
- End-of-stream resolution and the physical iPhone 3-condition/18-shot matrix
  remain separate later checkpoints.
- The current branch still contains the previously documented identifying
  pathname in reachable history and must not be pushed. Final publication
  requires a sanitized branch/tree from `main` or an explicitly approved
  history rewrite.

Next task:

- Obtain user review of the committed written design. After approval, invoke
  the writing-plans workflow and create the detailed TDD implementation plan;
  do not implement runtime behavior in that planning checkpoint.

### 2026-08-09 - Executable form diagnostic implementation plan and safe WIP checkpoint

- Continued from the approved design and expanded
  `docs/superpowers/plans/2026-08-03-form-diagnostic-handoff.md` into an
  executable ten-task TDD plan. The plan now has concrete file paths,
  interfaces, conditional loaders, synthetic fixtures, exact RED/GREEN
  commands, implementation code for the receipt tracker, live/replay identity
  wiring, seven-field snapshots, matrix validation, bounded allowlist export,
  transactional save/delete, frozen retry/discard, no-fallback transport, and
  exact-boolean settings UI/E2E.
- Corrected the plan's diagnostics-OFF wording to preserve record shape while
  explicitly allowing the required preallocated `form-receipt-N` shot ID.
  Clarified that the user-authorized planning WIP is a full sanitized current
  tree snapshot on `origin/main`, not a release candidate or physical result.
- Removed workstation-specific paths from `AGENTS.md` and three planning
  documents in commit `32a0dc29` so the current tree has no workstation
  absolute paths, user-name, or session-path hits before a GitHub snapshot is
  considered.

Plan evidence:

- Plan SHA-256:
  `C28D837FAB6E0FB6B32685C5FA96DD06C092CD43678CECE4ED2A278BFD5BC7E2`
- Plan structure scan: 10 tasks, 10 interface blocks, 110 checkbox steps,
  zero malformed step headings, zero empty function stubs, and zero
  placeholder terms.
- `npx prettier --check docs/superpowers/plans/2026-08-03-form-diagnostic-handoff.md` - PASS.
- `git diff --check` - PASS.
- Runtime/app tests were not run; this checkpoint changes documentation and
  path-redaction docs only. No production behavior, schema, dependency,
  Service Worker, version marker, release, or deployment changed.

Risk notes:

- The plan is not implementation evidence. The physical iPhone 3-condition /
  18-shot matrix, trusted HTTPS preview, and all Task-1-to-Task-10 runtime
  validation remain outstanding.
- The source branch `feat/adaptive-release-detection` contains sensitive
  ancestor `4a0ff1ec` and must never be pushed. A fresh `git fetch origin main`
  was unavailable because the execution environment reached its usage limit;
  the safe checkpoint must therefore use the already recorded local
  `origin/main` ref and a non-force new branch. If the remote branch name is
  already occupied, stop rather than overwrite it.
- The next GitHub action is only the user-authorized WIP snapshot
  `codex/form-diagnostic-handoff-plan-wip`; no PR, Pages update, release,
  version bump, or final RC push is authorized by this checkpoint.

Next task:

- Commit this plan and ledger, prove the candidate tree equals the committed
  current WIP tree, prove `4a0ff1ec` is not an ancestor, and push only the
  sanitized WIP branch. Then resume implementation with the recommended
  subagent-driven workflow, one task and review gate at a time.

## 2026-08-03 — Form diagnostic handoff Task 1

- Changed: added the pure release-receipt tracker with deterministic workflow-local IDs, independent user/detector outcomes, bounded diagnostic retention, and fixed saturated invariant counters.
- RED: `node tools/check-form-core.js` first failed at `release receipt tracker factory is exported`; the injected ceiling test then failed by allocating `form-receipt-3`.
- GREEN: `node tools/check-form-core.js`, `npm run check:form`, and `npm run lint -- --quiet` passed.
- Risk: overflow intentionally makes a diagnostic run ineligible but does not block receipt 33+ identity, manual clicked-ID deletion, or exact cancellation.
- Review: independent Task 1 review APPROVED; exact action/snapshot shapes, copy isolation, bounded overflow, counter saturation, sequence fail-closed behavior, and scope all passed. Reviewer also reran the focused checks and `git diff --check`.
- Next: Task 2 wires exact receipt ownership into live capture and replay.

## 2026-08-03 — Form diagnostic handoff Task 2

- Changed: live capture and replay now preallocate workflow-local receipt IDs and remove only a receipt action’s exact deletion target.
- RED: `node tools/check-form-core.js` reproduced `capture cancellation never owns array tail` before any source-order edit.
- GREEN: retained A survives B fire -> manual remove B -> cancel B; receipt 33/34 remains exact with diagnostics OFF and ON.
- Risk: replay EOS remains unresolved by design; this task adds no keep/delete policy.
- Review: independent Task 2 review APPROVED; live/replay parity, exact-ID ownership, frame priority, active-only abandon, fatal freeze, and diagnostics OFF/ON cap behavior all passed. Reviewer reran focused app/form/globals/lint/syntax/diff checks.
- Next: Task 3 copies and persists the exact seven fire fields additively.

## 2026-08-03 — Form diagnostic handoff Task 3

- Changed: live and replay now copy the exact seven fire fields from the current release result and persist copied receipt diagnostics only when `formDebug === true`.
- RED: the conditional fire copier export and exact diagnostic feature projection assertions failed before production edits.
- GREEN: form checks plus normalize-twice, save/load, JSON import, safety restore, and trash restore preservation passed for both synthetic fixtures.
- Compatibility: false, absent, truthy-string, numeric, and object diagnostic settings persist neither existing `features[].diag` nor new receipt fields; the legacy fixture remains valid.
- Risk: missing or invalid fire snapshots make a run exporter-ineligible instead of inventing evidence.
- Review: independent Task 3 review APPROVED; exact seven-key validation, exact-true gating, diagnostics-off shape, deep-copy isolation, schema-5 normalize/import/save-load/safety/trash preservation, and synthetic fixtures all passed. Browser/iPhone exercise remains a later validation gate.
- Next: Task 4 adds pure matrix coordination and record eligibility.

## 2026-08-09 — Form diagnostic handoff Task 4

- Changed: added DOM-free matrix diagnostics, a three-slot (`side`, `oblique`,
  `normal_range`) coordinator, Web-Crypto-only UUID allocation, fail-closed
  record eligibility validation, immutable slot planning, and copy-only
  coordinator invalidation.
- RED: `node tools/check-form-diagnostics.js` first failed with `diagnostic
matrix coordinator API is exported`; the valid first-slot case then failed
  with `eligible live record advances the matrix: expected true, got false`.
- GREEN: `node tools/check-form-diagnostics.js`, `npm run check:form`,
  `npm run check:storage`, `npm run check:app`, and `npm run lint -- --quiet`
  passed.
- Test correction: the supplied numeric-only UUID fixture could not exercise
  uppercase rejection, so the harness uses a separate canonical UUID containing
  a letter for that case. The planner immutability assertion now verifies the
  source coordinator after mutating the returned result rather than expecting a
  mutated result array to retain its pre-mutation length.
- Review remediation: planner output now deep-copies JSON-shaped own data before
  adding the matrix marker. A focused RED proved that the former descriptor-only
  copy shared the feature array; mutating returned nested features, diagnostics,
  receipt arrays, and fire snapshots now leaves the source record unchanged.
  Accessor, callable, proxy-failing, and non-plain nested values fail closed as
  `record-invalid` instead of leaking a shared mutable reference.
- Coverage: the diagnostics harness now locks the frozen slot constant and the
  exact `side` → `oblique` → `normal_range` progression through a completed
  three-record coordinator.
- Remediation GREEN: `node tools/check-form-diagnostics.js`, `npm run
check:form`, `npm run check:storage`, `npm run check:app`, `npm run
check:globals`, `npm run lint -- --quiet`, syntax, and Prettier checks passed.
- Risk: this task is pure validation/projection only; save, delete, export,
  transport, settings, and physical-device workflow integration remain in later
  tasks.
- Review: initial Task 4 review found an Important shallow-copy defect; fix `d2592580` added cycle-safe deep record isolation plus exact frozen-slot/progression checks. Re-review APPROVED with one non-blocking test-hardening Minor (direct marker/individual-receipt mutation coverage).
- Next: Task 5 projects only the validated matrix diagnostics for review.

## 2026-08-09 — Form diagnostic handoff Task 5

- Changed: added a pure, fail-closed 3×6 diagnostic export projection. It resolves
  only the coordinator's exact three record IDs, fixes the output order to
  `side` → `oblique` → `normal_range`, emits fresh allowlisted literals, and
  excludes runtime IDs, notes, landmarks, and all other source fields.
- RED: `node tools/check-form-diagnostics.js` failed at the first new exporter
  call because `buildFormDiagnosticExport` was absent.
- GREEN: synthetic shuffled fixtures, missing/duplicate/slot-substitution
  refusals, accessor poison protection, fire-range validation, source
  immutability, exact UTF-8 65,536/65,537-byte boundaries, and unavailable
  encoder handling pass.
- Validation: `node tools/check-form-diagnostics.js`, `npm run check:form`,
  `npm run check:storage`, `npm run check:app`, and `npm run lint -- --quiet`
  passed.
- Risk: projection deliberately refuses any source object carrying an own
  accessor rather than reading it. Export transport, persistence, settings UI,
  and sharing remain later tasks.
- Review: initial Task 5 review found an Important export-boundary leak of internal `invalid-app-version`; fix `280fa55a` normalizes unsupported coordinator errors to `coordinator-invalid`. Re-review APPROVED; existing `adaptive|close|nb2` fire evidence remains the authoritative persisted contract.
- Next: Task 6 integrates export settings and save/delete workflow boundaries.

## 2026-08-09 — Form diagnostic handoff Task 6

- Changed: form-record deletion now re-resolves its selected record after confirmation, plans detached record/trash/coordinator candidates, and makes one exact synchronous save transaction. A false or thrown primary save restores the original array references, coordinator own-property state/value, and the pre-transaction `updatedAt`; it never renders a deletion on failure.
- RED: `node tools/check-form-diagnostics.js` first failed at `transaction helper is exported`, then at `deletion candidate planner is exported`. The bounded deletion-source contract also failed before the handler was changed because it neither re-resolved nor guarded persistence. The first browser fixture run exposed startup persistence contaminating the injected primary-write probe (`attempts: 2` and a startup-updated timestamp), so the synthetic fixture now waits for startup quiescence and captures its baseline immediately before the user action.
- GREEN: false and thrown writes roll back, true writes commit exactly once, invalid candidates do not write, duplicate/missing selected records fail closed, trash remains capped, and only a selected matrix record receives the detached invalidated coordinator. The browser test observes one failed primary attempt with the selected row/coordinator/timestamp unchanged, followed by a successful retry that deletes once and invalidates the coordinator.
- Validation: `node tools/check-form-diagnostics.js`, `node tools/check-form-core.js`, `npm run check:form`, `npm run check:storage`, `npm run check:app`, `npm run lint -- --quiet`, `npx prettier --check tools/check-form-diagnostics.js tools/check-form-core.js tests/e2e/form-diagnostics.spec.js docs/codex/codex-progress.md`, and the Playwright rollback test passed. The browser command uses a manually prestarted matching-port server because Playwright's CI-managed `webServer` teardown hangs in this shared process environment; the test itself completed `1 passed (3.2s)` and the exact server PID was stopped afterward.
- Scope boundary: rollback cannot undo `DB_REV`, an already absorbed debounce, schema writes, or arbitrary injected-save side effects; backup/share paths and generic trash behavior remain untouched.
- Review: independent Task 6 review APPROVED; own-field allowlist, exactly-one synchronous save, false/throw rollback, selected-only invalidation, detached trash cap, generic-path preservation, and synthetic E2E behavior all passed. The CI-managed webServer teardown hang is documented as an environment constraint; the matching-port prestarted-server test passed 1/1.
- Next: Task 7 makes live/replay diagnostic saves frozen, retryable, and matrix-aware.

## 2026-08-09 — Form diagnostic handoff Task 7

- Changed: live and replay diagnostic saves now freeze the capture exactly once,
  resolve the active receipt as `workflow-save`, copy one diagnostic record, and
  create one detached candidate before the first write. A failed write keeps that
  candidate by identity; retry invokes only the attempt path and never allocates,
  snapshots, or plans again. Closing a failed candidate requires an explicit
  discard confirmation.
- RED: `node tools/check-form-diagnostics.js` failed with `frozen diagnostic
save creator is exported`. The new form-core source contract then failed with
  `replay pose continuation cannot restart after freeze or close` before the
  missing async guard was added.
- GREEN: live six-shot planning occurs once, while zero-shot, replay, and
  five-shot records do not plan or mutate a coordinator. False and thrown writes
  restore the exact records/coordinator/`updatedAt`, retry reuses candidate
  identity and bytes, and debug/coordinator changes block persistence before a
  write.
- Browser evidence: all four workers passed—deletion rollback plus live retry,
  discard cancel/confirm, and replay retry. The shared Playwright parent process
  did not terminate within the 60-second command cap after reporting the four
  successful workers, matching the pre-existing shared-environment teardown
  issue; each focused worker also reported `ok` independently.
- Risk: diagnostics-off records remain on the legacy direct push/save path with
  no retry UI. This task does not add native transport, settings, export, schema,
  version, or Service Worker changes.
- Review: APPROVED after remediation. The follow-up preserved the replay
  diagnostics-off receipt resolution, kept fatal receipt failures outside the
  retry/discard flow, exposed matrix-success/ineligible notices, and stabilized
  the browser write probe after startup. Minor remaining coverage: explicit
  source assertions for every legacy branch and a browser six-shot matrix case;
  no production change is needed for either.
- Next: Task 8 owns the diagnostics-specific native/Web transport boundary.

## 2026-08-09 — Form diagnostic handoff Task 8

- Changed: added a diagnostics-only `shareFormDiagnosticsJson` transport seam
  after the unchanged generic share helper. It validates string input, builds
  one JSON `File`, chooses Web Share → Capacitor native share → direct download
  exactly once, and never falls back after a transport is selected.
- Native transport writes only the fixed cache path and UTF-8 MIME/payload,
  removes stale and final files with not-found tolerance, classifies only the
  exact cancellation signals, and reports `{status, cleanupFailed}` with no
  extra keys. Direct download owns its anchor/object URL cleanup independently.
  Supplied environments are used as complete adapters without filling missing
  fields from browser globals or plugins.
- RED: the task brief's conditional loader is designed to fail at
  `shareFormDiagnosticsJson is a function` before the production marker exists;
  this run proceeded with the implementation marker in place before executing
  the harness. No parser or unawaited-rejection failure was observed.
- GREEN: transport fixtures cover Web priority and cancellation, native
  cancellation/write/URI/cleanup failures, stale-file tolerance, exact
  filename/MIME/path/encoding/payload, direct-download cleanup failures,
  partial-native fallback, supplied-environment isolation, non-string refusal,
  and forbidden side effects. `node tools/check-form-diagnostics.js` passes.
- Validation: `npm run check:form`, `npm run check:storage`, `npm run check:app`,
  `npm run check:globals`, `npm run lint -- --quiet`,
  `npx prettier --check tools/check-form-diagnostics.js docs/codex/codex-progress.md`,
  and `git diff --check` pass.
- Risk: this is a pure transport boundary; no existing generic share/download,
  storage, schema, settings, Service Worker, or version behavior is changed.
- Review: independent Task 8 review APPROVED with no Critical/Important findings.
  Focused transport matrix, cumulative `check:all`, lint, format, and diff checks
  all passed. Minor TDD evidence note: the missing-function RED was reconstructed
  against the pre-marker `HEAD` source after implementation rather than observed
  in a clean first run.
- Next: Task 9 adds exact-boolean diagnostics settings and mobile E2E coverage.

## 2026-08-09 — Form diagnostic handoff Task 9

- Changed: added one secondary settings section for the 18-shot diagnostic matrix,
  hidden and action-disabled unless `db.settings.formDebug === true`; the existing
  toggle now persists only exact booleans and updates the section immediately.
  Start/export actions consume Task-4 validators and slots, lock the workflow before
  confirmation, re-check debug/workflow/coordinator tokens after confirmation, and
  commit a fresh coordinator through the transactional candidate seam without
  touching practice records or backup timestamps. Export uses only the Task-8
  diagnostics transport and fixed result/copy tables.
- RED: `npm run check:ui` first failed at the bounded missing copy contract before
  the settings marker existed. The first browser run exposed that hidden sections
  make Playwright role descendants inaccessible; the E2E assertions now locate the
  disabled buttons directly while retaining the production `hidden`/`aria-hidden`
  boundary. A Task-7 regression from the shared global coordinator-token symbol was
  caught in browser evidence and fixed by preserving both the `(database, token)`
  save seam and the `(token)` settings check.
- GREEN: exact absent/false/string-`"true"` `formDebug` values stay hidden and
  disabled; toggles are immediate without reopening settings; double-clicks create
  one confirmation; allocation/save failures preserve coordinator and `updatedAt`;
  post-confirm debug/workflow/token changes fail closed; fixed refusal codes and
  privacy allowlist prevent transport; Web Share/native/download MIME, filename,
  cleanup, and backup/database invariance pass; 360x780, 390x844, and 1280x800
  viewport probes report no overflow, clipping, or overlap.
- Validation: `npm run check:ui`, `npm run check:form`, `npm run check:storage`,
  `npm run check:app`, `npm run check:globals`, `npm run lint -- --quiet`, three
  `node --check` targets, and `git diff --check` pass. Prettier reports the same
  pre-existing whole-file style drift in the touched legacy scripts/tests and the
  progress ledger; no bulk reformat was applied. Prestarted-server Playwright run
  (PORT 4182, Chromium) passed 29/29 Task-9 tests; the four Task-7 regression
  workers also passed 4/4. The CI-managed Playwright parent teardown remains a
  shared-environment hang, so worker results are recorded from the bounded
  prestarted server.
- Risk: settings are intentionally secondary and exact-debug gated; no storage
  migration, Service Worker, dependency, version, or primary capture UI changes
  were made. Legacy formDebug-off save paths remain unchanged.
- Review: independent Task 9 review APPROVED on latest implementation/style
  HEAD (`d827a2db` + `8d591eca`). Three-shard Playwright evidence passed 29/29;
  cumulative `check:all`, lint, format, and diff checks passed. The reviewer
  confirmed exact-boolean gating, secondary-only UI placement, lock/token
  rechecks, fixed result-copy tables, transport/privacy invariance, and the
  dual-signature coordinator-token compatibility with Task 7.
- Next: Task 10 performs cumulative verification and prepares the sanitized
  GitHub handoff.

## 2026-08-09 — Form diagnostic handoff Task 10

- Checkpoint: the implementation under review is `feat/adaptive-release-detection`
  at commit `d3e09e2f17ca5d0eae794aad65f70ad26986c11b`, tree
  `8d591ecabea6f077e62fccec4fc5dacc0801049d`. The sensitive ancestor check
  `git merge-base --is-ancestor 4a0ff1ec HEAD` exited `0`; this branch is local
  verification only and must not be pushed. The initial status contained only
  the three pre-existing metadata documents (`docs/codex/integration-plan.md`,
  `docs/features/form-tracking-feasibility.md`, and
  `docs/features/tracking-analysis-plan.md`); none is staged by Task 10.
- Added: `docs/form-diagnostic-field-acceptance.md`, an English physical
  iPhone checklist retaining the required Japanese UI labels and explicit
  trusted-HTTPS, privacy, and non-deployment boundaries. No physical device,
  trusted HTTPS preview, version bump, deployment, PR, or push occurred.
- Focused contracts: `node tools/check-form-core.js` and
  `node tools/check-form-diagnostics.js` both exited `0`, ending with
  `Form core checks OK` and `Form diagnostic checks OK`. These suites cover
  schema/storage compatibility, matrix eligibility, privacy projection,
  UTF-8 65,536/65,537-byte boundaries, transport no-fallback behavior, and
  exact-boolean settings/source contracts.
- Cumulative gates: `npm run check:storage`, `npm run check:app`,
  `npm run check:ui`, and `npm run check:all` all exited `0`. The app and
  aligned markers report v84 (`APP_VER=84`, package `0.84.0`, `version.json`
  `v=84`, and Service Worker cache `archery-note-v84`). `npm run lint` exited
  `0`. The first format check reported only the existing mixed line-ending
  state of the progress ledger; after normalizing that ledger with Prettier,
  `npm run format:check` and the focused field/progress check both exited `0`.
- Browser and deterministic evidence: a manually prestarted matching-port
  Chromium run completed `76 passed (1.1m)`, including all Task 7 save retry/
  discard/replay cases and all 29 Task 9 settings/transport cases. The
  CI-managed Playwright parent teardown still hangs in this shared process
  environment after workers finish, so the bounded prestarted-server result is
  recorded. `python -B tools/golden-replay/test_golden_expectations.py` ran 28
  tests and ended `OK`; `npm run golden:form-fixtures` retained one oblique
  `close` release and zero scene-cut releases without semantic mismatch.
- Native mirror: `npm run build:native-web` exited `0`, generated the ignored
  `dist/native` mirror at v84, `git check-ignore -q
dist/native/native-readiness.json` exited `0`, and the scoped `dist` status
  was empty. Chromium's transient root `debug.log` (one ffmpeg warning) was
  removed before the handoff commit; it is not a product artifact.
- Independent reviews: Reviewer A found and corrected the stale Task 6 next-
  task sentence so it now points to Task 7 frozen/retryable saves; after that
  correction the review is APPROVED with no Critical/Important findings.
  Reviewer B independently reran the cumulative evidence and approved with no
  Critical/Important findings. Both reviewers confirmed the physical iPhone /
  trusted-HTTPS matrix remains unexecuted and that the sensitive branch stays
  non-push.
- Remaining gap and next action: run the three-condition 6/6 physical matrix
  only on a trusted HTTPS preview pinned to the exact implementation commit and
  tree, retain the privacy-safe artifact hash, and construct a fresh sanitized
  release branch only after those physical criteria pass. Do not push this
  sensitive source branch or treat this field handoff as physical acceptance.

## 2026-08-09 — Task 11 exact form-tracking boolean boundary

- Changed: `formTrackingEnabled()` and the settings tracking chips now accept
  only the literal boolean `true`. Missing, `false`, `0`, `1`, `"true"`, and
  `"false"` all render the tracking card hidden and the settings chips as OFF;
  clicking either chip still persists an actual boolean and keeps `aria-pressed`,
  class state, and the toast aligned. Existing `formDebug===true` gates,
  diagnostic transport, and persisted diagnostic record fields are untouched.
- RED: `npm run check:ui` failed at the new exact-gate source assertion. A
  prestarted Chromium run of the seven new cases failed exactly for `1`,
  `"true"`, and `"false"` because the truthy runtime rendered the card; the
  missing/false/0 and literal-true cases passed before the fix.
- GREEN: `node tools/check-form-core.js`, `node tools/check-form-diagnostics.js`,
  `npm run check:all`, `npm run lint`, `npm run format:check`, four
  `node --check` targets, and `git diff --check` passed. The focused form
  diagnostics suite passed 40/40 (Task 7/9 plus the seven new cases) on a
  manually prestarted matching-port server; the existing app-smoke settings
  regression passed 1/1. The CI-managed Playwright teardown constraint remains
  unchanged and is avoided only by the documented prestarted-server run.
- Risk: this is a fail-closed flag/UI boundary only. It does not normalize or
  delete legacy setting values, change storage schema, migrate data, alter the
  Service Worker, add dependencies, or change native transport behavior.
- Next: independent review of this small diff, then fold it into the sanitized
  GitHub handoff only after the physical trusted-HTTPS 3-condition/18-shot
  acceptance remains addressed.

## 2026-08-09 — Form diagnostic E2E startup-quiescence follow-up

- Changed: the allocation-failure/save-false E2E fixture now waits 750 ms after
  reload and removes the startup `updatedAt` before installing the failing save
  seam. This isolates the assertion from the normal launch-count debounce and
  does not change production code or persisted-data behavior.
- Evidence: the focused regression passed 1/1, and the complete prestarted
  Chromium suite passed 83/83. The prior full-suite-only failure (`updatedAt`
  being recreated by startup save) did not recur.
- Scope: only `tests/e2e/form-diagnostics.spec.js` and this ledger are intended
  for the follow-up commit; the three pre-existing metadata documents remain
  unstaged. The generated root `debug.log` contained one Chromium ffmpeg
  warning and was removed.
- Next: independently review this fixture-only change, regenerate the sanitized
  release candidate from the verified tree, and stop at the GitHub `gh`
  installation/authentication boundary plus the still-unexecuted physical
  trusted-HTTPS 3-condition/18-shot acceptance.

## 2026-08-09 — Sanitized handoff candidate checkpoint (initial)

- Initial implementation checkpoint: `feat/adaptive-release-detection` at
  `9a733f240b9d7ec254d813e6ba8f51c89edeec45`, tree
  `3a876a14d51ba2c76cc0849e6a6e19f08fe43349`. The fixture-only follow-up and
  exact-boolean tracking gate are included; the complete prestarted Chromium
  suite is 83/83 and all cumulative gates remain green.
- Initial sanitized local handoff: `codex/form-diagnostic-handoff-release` was
  based directly on `origin/main`
  (`3b4f3b22b562899ffef28bb6d64d7821eced4dde`) and carried the same tree at
  that checkpoint. The sensitive ancestor check
  `git merge-base --is-ancestor 4a0ff1ec
codex/form-diagnostic-handoff-release` exits `1`; the sensitive working
  branch remains local-only.
- Scope hygiene: the three pre-existing metadata documents are still the only
  worktree entries and remain unstaged. No raw diagnostic artifact, video,
  screenshot, generated `debug.log`, or user-specific path is part of the
  candidate tree.
- Publish boundary: `gh --version` is unavailable in this environment, so no
  push or PR was attempted. Install/authenticate GitHub CLI before publishing.
  Physical iPhone Safari acceptance also remains open; execute the trusted
  HTTPS three-condition/18-shot checklist before calling field acceptance
  complete.
- The candidate ref is regenerated after each committed handoff-ledger update;
  its final SHA and tree are reported from the authoritative verification
  command rather than embedded self-referentially in this ledger.

## 2026-08-09 — Public HTTPS parity check

- Read-only check of `https://eita115115.github.io/archery-note/` reports
  `version.json` v84, but the served `scripts/47-form-view.js` is not the
  verified handoff tree: its SHA-256 is
  `3233EA697098105D1041AD0B4D232D8DCCD9FCD223E05AA76AC4F5FE3124EA1E` and it
  contains neither the exact tracking-gate marker nor the frozen-save marker.
- Decision: the public site is not an acceptable physical-test target for this
  handoff. Do not record iPhone results against it; first publish or otherwise
  provide a trusted HTTPS preview pinned to the candidate commit/tree, then
  run the three-condition/18-shot checklist.

## 2026-08-09 — Development dependency security remediation

- GitHub CLI is now installed and authenticated as `eita115115` (v2.97.0).
  The sanitized candidate branch was pushed only after confirming it is based
  on `origin/main` and excludes the sensitive ancestor and the three unrelated
  worktree documents.
- GitHub Dependabot and `npm audit` identified three vulnerable development
  transitive packages: `tar`, `ip-address`, and `brace-expansion`. Production
  dependencies had zero findings. `npm audit fix --package-lock-only
--ignore-scripts` updated only those lockfile entries to `7.5.22`, `10.4.0`,
  and `5.0.9`; no dependency was added and no runtime code changed.
- After `npm ci --ignore-scripts`, full dependency audit, `npm run check:all`,
  lint, format, and the complete prestarted Chromium suite all passed. The
  browser suite completed 83/83; the generated transient `debug.log` was
  removed. The dependency-remediation commit must be reflected in the pushed
  candidate before opening the draft PR.

## 2026-09-28 — Quality improvement inventory checkpoint

- Started from local main `66eb29bf` (v85) in managed worktree `app-quality`,
  branch `codex/app-quality`. Original v84 checkout, its three modified
  documents, `debug.log` and stale index lock were preserved.
- Reconciled historical phases in `docs/codex/app-quality-baseline.md`.
  Updated `progress.md` and added inventory/follow-up tasks in `tasks.json`.
- Original v84 `npm run check:all` passed. Fresh v85 checkout passed app,
  globals and analysis, then failed form: `Error: replay pose continuation
cannot restart after freeze or close`. Source assertion matches literal LF
  while fresh Windows source has CRLF. Fix remains to be validated.
- Captured original initial screen at 375px and inspected local resource sizes.
  Form scripts transfer about 197KB combined; this is a candidate, not a speed
  improvement claim. See baseline report for artifact paths and limitations.
- Initial format check identified only the new baseline report; formatted the
  touched documents before rerunning the required check.
- Risk: documentation only. No runtime, storage, dependency, publication,
  payment or personal-data change. Next task: reproduce and fix newline-sensitive
  validation, then measure performance and refine mobile visual hierarchy.

## 2026-09-28 — Windows source-contract newline fix (AN-006)

- Changed `tools/check-form-core.js` to normalize CRLF to LF when reading the
  form view source. The actual assertion and runtime code remain unchanged.
- Reproduced before changing: `rawMatches:false`, `normalizedMatches:true`,
  1173 CRLF sequences. `npm run check:form` failed with
  `Error: replay pose continuation cannot restart after freeze or close`.
- After: `npm run check:form` and `npm run check:all` exit 0; final output includes
  `Form metric fixture checks OK`, `Form diagnostic checks OK`,
  `Storage round-trip checks OK`, and `Version alignment checks OK`.
- `npm run lint` exit 0. A temporary child-process read interceptor tested the
  entire core checker against LF and CRLF sources, then inverted the replay's
  stop guard in memory. Output: `LF: valid source passed`,
  `LF: inverted stop guard rejected`, `CRLF: valid source passed`,
  `CRLF: inverted stop guard rejected`.
- The first mutation experiment hit the live guard and was rejected by another
  existing assertion. Scoped the experiment to replay, then obtained the exact
  intended rejection in both newline modes. No on-disk app source was mutated.
- Logs and the reproducible local experiment are under
  `artifacts/improvement-baseline/` (`form-before.txt`, `form-after.txt`,
  `check-all-after.txt`, `lint.txt`, `check-newlines.cjs`, `newline-matrix.txt`).
- Risk: tooling only; no scoring, storage, UI, personal-data or release change.
  Updated `progress.md` and `tasks.json`. Next: AN-007 performance measurement
  and a concrete runtime improvement, followed by narrow mobile visual polish.

## 2026-09-28 — Long-history statistics performance (AN-007)

- Reproduced 800-entry cache thrashing with 1,000 synthetic 36-arrow sessions.
  Warm history/analysis switches performed 1,000/2,000 robust calculations.
- Changed `scripts/40-analysis-physics.js` to a session-keyed WeakMap holding
  the latest signature/result. Kept all signature/DB_REV invalidation and math.
- Added regression cases in `tools/check-analysis-core.js` (1,001 sessions,
  score edit, colliding replacement object). The long-history test failed before
  the fix and passed afterward. Existing nudge invalidation tests also passed.
- Added `tools/measure-view-performance.js` and the durable evidence report
  `docs/codex/session-cache-performance.md`. Updated progress and tasks.
- CPU4×/375px Chromium warm median: history 434.2→48.6ms, analysis 998.3→207.7ms.
  Repeat: 46.6/206.9ms. Robust recomputations after warmup: zero. These are local
  synchronous render/layout measurements, not physical-device latency claims.
- Validation: check:all exit 0, lint exit 0, E2E `83 passed (1.1m)`.
  Independent read-only review found no actionable defects.
- Risk/tradeoff: metrics for every reachable session remain cached, with only
  the latest result per session; removed objects can be collected. No scoring,
  storage format, visible layout, payment or personal-data change. Not released.
- Next: AN-008 mobile visual/interaction refinement, using before/after evidence.

## 2026-09-29 — History mobile hierarchy (AN-008)

- Audited record/history/analysis at 375px; refined history first. Summary is
  now three unfilled columns, with a quieter trend sentence. Existing totals,
  average and best-score context remain. Filters use a native disclosure,
  active condition count and restored keyboard focus after changes/reset.
- Runtime changes: `scripts/50-record-view.js`, `scripts/60-history-sight-view.js`,
  `style.css`, regenerated `style.min.css`. Added `tests/e2e/history-layout.spec.js`.
- Durable design/evidence: `docs/codex/history-mobile-polish.md`, three before/after
  light/dark screenshots in `docs/screenshots/history-quality/`. Additional
  360px/1280px captures in `artifacts/mobile-polish/`.
- Validation: build:web-assets succeeded; check:ui `UI smoke checks OK`;
  check:app `Archery Note checks OK (v85)`; lint exit 0; full E2E
  `85 passed (1.0m)`. Two added tests verify actual filtering from three records
  to one, clearing, focus, keyboard access, overflow and opening record details.
- Independent review: no blocking findings. Updated progress and tasks.
- Risk: opening filters adds a step from unfiltered history, while keeping the record
  list immediately visible. No scoring/storage changes. No paid or personal
  information use; screenshots contain only fictional demo data. Not released.
- Next: AN-009 record-start visual hierarchy and repeated condition text.

## 2026-09-29 — Record-start clarity (AN-009)

- Fixed misleading repeat-start label: editing current distance/face no longer
  changes the previous-session label. Removed duplicate conditions and the
  history button's inaccurate analysis caption. Actual start handlers unchanged.
- Repeat is now an unfilled secondary button; primary start stays inverted.
  Removed decorative step numbering and quieted the heading, including dark mode.
- Changed `scripts/50-record-view.js`, `style.css`, generated `style.min.css`.
  Added `tests/e2e/record-start.spec.js` (four light/dark repeat/current cases).
- The new tests failed before the fix, then passed: label stays 18m/40cm after
  selecting 70m/80cm; each action starts its stated conditions.
- Validation: check:all and lint exit 0; E2E `89 passed (1.0m)`.
  Independent review: no actionable findings. Visuals inspected at 360/375/1280px
  in light/dark. Evidence and screenshots: `docs/codex/record-start-polish.md`,
  `docs/screenshots/record-quality/`, `artifacts/record-polish/`.
- No data format, scoring, paid service or personal-data use. Not released.
  Updated progress/tasks. Next: AN-010 release candidate and update/offline gates.

## 2026-09-29 — v86 candidate (AN-010)

- Prepared v86 markers with version:bump; package lock agrees. Built minified CSS
  and isolated web bundle. Remote main still 66eb29bf at preparation time.
- Added tests/e2e/pwa-release.spec.js: real cached offline practice/reload retains
  demo data; simulated newer-version banner reload also preserves demo history.
- check:all, lint, format passed; focused PWA tests 2 passed (4.8s); full E2E 91 passed (1.0m).
- Evidence and limitations: docs/codex/release-v86.md, artifacts/release-v86/.
- No worker activation policy or storage schema changes. No personal data/cost.
- Not published. Actual deployed worker transition and physical iPhone remain
  unverified. Next: publication approval, remote recheck and deployed verification.

## 2026-09-29 — Real local worker transition (AN-011)

- Served immutable v85 (66eb29bf) and v86 (0c32d5a) Git trees on the same local
  origin in sequence, with real Chromium Service Workers enabled.
- PASS: banner, APP_VER 86, v86 cache creation/v85 cache removal, exact retention
  of three fictional sessions, offline reload into v86 with sessions unchanged.
- Evidence: docs/codex/release-v86.md and artifacts/release-v86/real-transition.txt,
  verify-transition.cjs, real-update-banner.png. No app source changes.
- Updated progress/tasks. Publication approval remains pending; no push performed.
  Deployed-site and physical iPhone verification remain outstanding.

## 2026-09-29 — Cold history profile (AN-012, in progress)

- Fresh Chromium contexts, 375px, 4x CPU throttling, synthetic records only.
  Uninstrumented 1000-session first history: 743.6ms / 1000 robustStats calls.
  Instrumented: 801.8ms total, 549ms inside robustStats, 1000 calls.
- Stack: renderHistory -> buildAnalysisRows -> sessionMetrics -> robustStats.
  History list only displays 50 records, but summary preparation computes all
  session spatial statistics. Warm cache optimization cannot eliminate this cost.
- Evidence: artifacts/release-v86/views-current.json and profile-cold.json;
  instrumented harness profile-cold.cjs. Profiling overhead affects timings.
- Next: inspect every history summary consumer before separating score-only
  aggregation from spatial metrics; preserve displayed trends and all records.
- No app changes in this checkpoint, no new release validation claim. Updated
  progress/tasks. Publication remains pending approval; no push or personal data.

## 2026-09-29 — Reuse unchanged medians (AN-012 completed)

- History conclusion requires all-session grouping; preserved this meaning.
  Changed scripts/20-scoring.js to reuse identical median inputs when no points
  are excluded. Added median-count regression in tools/check-analysis-core.js.
- Regression failed before / passes after. 2,000 deterministic datasets match old
  outputs exactly. Independent review: no actionable issues.
- check:all and lint passed; E2E 91 passed (1.0m). Details and timing limitations:
  docs/codex/cold-history-performance.md. No storage, score assignment or UI change.
- Updated progress/tasks. v86 remains unpublished; release bundle predates this
  final optimization and must be rebuilt before publication. Approval still pending.

## 2026-09-29 — Final candidate alignment

- Repeated actual v85-to-v86 local worker transition against 4d53abd8, including
  median reuse. PASS: cache turnover, fictional session retention, offline reload.
- Verified all 21 bundled assets byte-for-byte against source. format:check passed.
- Updated release-v86.md, progress.md and AN-010 evidence in tasks.json.
- Candidate is ready for publication approval. No push/deployment performed.
  Next requires that approval; deployed-site and real iPhone acceptance are not
  implied by local Chromium success. No further feature expansion in this candidate.

## 2026-09-29 — Publication approval blocker

- Reconfirmed clean candidate at 7f316081 and explicit AGENTS.md push/deploy
  approval rule. No user approval has arrived across repeated continuations.
- Local release work and verification are complete; publication and deployed
  validation cannot proceed without approval. Added AN-013 as needs-user.
- Goal is not achieved: adoption, real practice and physical iPhone evidence are
  still absent. No further speculative features added to this release candidate.

## 2026-09-29 — Approved v86 publication (AN-013)

- User explicitly approved. Remote main unchanged at 66eb29bf; fast-forwarded to
  15aa7fb5. Pages build/deployment run 36524673727 succeeded.
- Live version 86, six changed runtime assets match source. Fresh deployed-site
  Chromium demo test passed history/start/offline reload/data retention; no page errors.
- Updated progress/tasks/release notes. Physical iPhone and real practice remain.
- GitHub push reported existing dependency alerts (10 high, 2 moderate); no
  dependency changes or paid services introduced by this release.

## 2026-09-29 — Dependency alert intake (AN-014)

- Retrieved 14 open Dependabot alerts read-only; preserved one normalized item per
  alert in artifacts/dependency-triage/intake.json, without deduplication/verdicts.
- Lockfile routes: xmldom via Capacitor CLI/plist; extract-zip and ip-address via
  Lighthouse browser tooling. All source items mark development scope.
- docs/codex/dependency-alert-intake.md records evidence and proof gaps. No claim
  of confirmed exploitability or absence of risk. No dependency changes or tests.
- Updated progress/tasks. Next: policy resolution and static caller/input tracing.

## 2026-09-29 — Dependency static first pass (AN-014)

- Completed one initial static result per imported alert, all needs_review with
  explicit input-boundary/reachability gaps; no claim of confirmed exploitability.
- Individual results retained via Codex Security artifact tool at
  artifacts/triage/dependabot-v86.json in the target-bound managed collection.
  Digest: ec7ec016a041c3c4bf74b1fbcde1e4e00e5028a02f50c0adde95f9911d528cd6.
- Recorded callers, counterevidence and unique review queue ranks. No tests,
  dependency modifications, alert dismissal, publication or external reporting.
- Updated progress/tasks. Next maintenance should assess compatible dependency
  updates separately; real-world safety remains unproven by this first pass.

## 2026-09-30 — Mobile secondary touch controls (AN-015)

- User prioritized UX. Expanded settings, equipment, record/live disclosures and
  advanced summary targets; preserved existing hint-close pseudo-element hit area.
- Changed style.css and generated style.min.css; added touch-controls.spec.js.
- check:ui and lint passed; focused E2E 10 passed (4.1s), 360/375px light/dark
  edge clicks and no horizontal overflow. Inspected 375px screenshots.
- Evidence: docs/codex/mobile-touch-controls.md, docs/screenshots/touch-quality/.
- No data/scoring changes. Local only; v86 remains the published version.
  Updated progress/tasks. Next: active practice information density and flow.

## 2026-09-30 — Active HUD mobile layout (AN-016)

- Generic responsive grid rules overrode the explicit three-value HUD layout.
  Increased selector specificity only; all three metrics stay in one row.
- Updated style.css/min.css and touch-controls.spec.js; new assertion failed in
  four theme/width cases before fix. Focused E2E 12 passed (13.1s), UI/lint passed.
- Inspected 375px before/after light/dark images; target moves upward about 71px.
  Evidence: docs/codex/live-hud-layout.md and screenshots/live-hud-quality/.
- No storage/scoring changes, no publication. Updated progress/tasks. Next:
  consolidate the two UX fixes into a tested release candidate.

## 2026-09-30 — v87 candidate (AN-017)

- Bumped markers using version:bump and rebuilt assets. Candidate ca09791.
- check:all/lint/format passed, full E2E 95 passed (1.0m). Actual local v86→87
  worker transition retains all demo sessions and supports offline v87 reload.
- Independent review: no actionable regressions; physical iPhone still untested.
- Evidence: docs/codex/release-v87.md, artifacts/release-v87/. Updated progress/tasks.
- Current published version remains v86. Next: v87 publication approval and live
  verification. No money/personal data use, no dependency modifications.

## 2026-09-30 — v87 fixed-dock coverage follow-up

- Added actual screen-coordinate target clicks 12px above fixed dock at
  360/375×640, verifies target hit receiver, exactly one stored arrow and undo.
- Touch suite 6 passed (6.7s); lint passed. No runtime code changes needed.
- Updated release notes, progress and AN-017 evidence. This closes the specific
  review coverage note; physical iPhone remains unverified. v87 approval pending.

## 2026-09-30 — v87 publication approval blocker

- Reconfirmed clean candidate 6ba0bff5, remote main still 1fe998b6 (v86).
- Same publication approval blocker remains across three consecutive goal turns.
  Local implementation and targeted follow-up verification are complete.
- Added AN-018 needs-user and updated progress. No push/deployment performed.
  Goal remains unachieved: publication and real-user/physical-device evidence remain.

## 2026-09-30 — Approved v87 publication (AN-018)

- User approved. Rechecked remote main 1fe998b6 and fast-forwarded to 40524d63.
- Public version 87 and six runtime files match source. Fresh Chromium validates
  settings 44px, HUD one-row, demo start/history, offline data retention, no page errors.
- Updated progress/tasks/release notes. No personal data or additional paid service.
- Physical iPhone and actual practice acceptance remain outstanding.

## 2026-09-30 — v88 corrective publication verified

- v87 CI exposed platform-font-dependent shortcut width (40px). Added explicit
  min-width, rebuilt and version-bumped to v88 for already-updated clients.
- b7783989 published. Pages 36674413781 and Linux CI 36674414490 succeeded;
  E2E 97 passed (1.1m). Local all/lint/format and v87→88 worker transition passed.
- Public dimensions, same-row HUD, asset equality, demo start/history/offline data
  retention verified. Live probe now waits for finite entrance animations.
- Updated progress and AN-018 evidence. Physical iPhone acceptance remains open.

## 2026-09-30 — User-requested swipe dismissal (AN-019)

- Added sticky 44px handle to ordinary sheets, preserving formCapture. Pointer
  capture/downward threshold, cancel/reset, topmost guard and drag-click suppression.
  Calls existing Escape target for save/cancel semantics; no data migration.
- Source: scripts/10-storage-native.js, style.css/min.css. Tests and screenshots:
  tests/e2e/modal-swipe.spec.js and docs/screenshots/modal-swipe/.
- New tests failed before. Final Chromium 100 passed (1.0m); check:all/lint/format
  passed. WebKit swipe 2 passed/1 CDP-only skip. Chromium actual touch/cancel passed.
- Earlier WebKit baseline: 18 passed, 2 pre-existing mouse-open focus restoration
  failures; kept evidence. Does not establish physical iPhone acceptance.
- Candidate v89 cb7e091. Local real v88→89 worker transition/data/offline passed.
  Independent review found no actionable issues. User data/money not used.
- Updated progress/tasks. Next: v89 publication approval and deployed checks.

## 2026-09-30 — v89 approved publication

- User explicitly approved; pushed ca31b8e3 to main.
- Pages36707080253 and CI36707081098 succeeded; `100 passed (55.6s)`.
- Public v89 / seven asset matches / native CDP touch dismissal / synthetic sessions and active-practice retention / offline reload / zero page errors passed. Evidence: artifacts/release-v89/deployed-check.txt.
- Updated progress.md, tasks.json AN-019 and docs/codex/modal-swipe.md. No app changes in this record update.
- Risk/next: physical iPhone gesture feel and actual-practice acceptance remain unverified; no money or personal data used.

## 2026-09-30 — WebKit keyboard focus verification (AN-020)

- Observed click-time focus: Chromium BUTTON#btnSettings, WebKit BODY; keyboard activation focuses and restores the opener in both. Existing failures came from a pointer-focus assumption.
- Changed only tests/e2e/app-smoke.spec.js to focus and press Enter before keyboard restoration checks. Pointer cancel/confirm checks remain.
- WebKit UX: `22 passed (16.7s)`, one CDP-only skip. Chromium smoke: `8 passed (11.9s)`. Lint passed. Initial Prettier check failed on line endings, then formatting and recheck passed.
- Updated progress.md and tasks.json. No runtime, storage or deployed version changes; local commit only.
- Next: inspect 375px record/history/analysis navigation and scroll restoration. Physical iPhone validation still outstanding.

## 2026-09-30 — Tab scroll investigation (AN-021)

- Both engines reproduce history1400 → first analysis1400 → history0 at 375px with synthetic records.
- Immediate restore, delayed restore, and temporary direct-card visibility experiments all failed. Runtime changes reverted; no claimed fix or release.
- Recorded exact scope and failures in docs/codex/tab-scroll-investigation.md; progress/tasks updated. Evidence and failing regression retained in artifacts/tab-scroll/.
- Next: isolate document height clamp before choosing another implementation. No storage or personal-data changes.

## 2026-09-30 — Tab scroll restoration fixed locally (AN-021)

- Isolated content-visibility placeholders (272px vs actual3678px). Keep restored view direct cards laid out until rerender; per-view offsets in ui memory and synchronous restoration.
- Changed scripts/50-record-view.js; tests/e2e/tab-scroll.spec.js covers normal/reduced motion and unchanged sessions.
- Chromium2 passed (3.3s), WebKit2 passed (3.9s). UI/app/lint/format passed; initial test readiness and lint failures corrected and documented.
- Before/after screenshots and synthetic 1000-session measurement retained; warm return adds roughly 2ms locally. No mobile performance claim.
- Updated progress/tasks and investigation. No storage/scoring/dependency changes. Next: release-wide checks, bump and update transition before publication approval.

## 2026-09-30 — v90 release candidate (AN-022)

- Bumped markers/lock to90, built native bundle, committed21a8d73.
- check:all/lint/format passed; Chromium102 passed (1.0m).
- Real v89→90 update/offline/history retention passed after correcting a harness source-hash substitution error.
- Independent review found no actionable issues; isolated-port targeted test2 passed (3.5s).
- Updated release-v90.md, progress/tasks. No new app behavior beyond AN-021.
- Next: publication approval then main push, Pages/CI/live checks. Physical iPhone remains unverified.

## 2026-09-30 — v90 release notes prepared

- Added user-facing Unreleased notes to CHANGELOG.md: per-tab position, memory-only lifetime, validation and physical-device limitation.
- Updated progress/tasks; runtime candidate unchanged and publication approval still pending.
- Validation: targeted Prettier check passed after formatting. Next: approved publication and live checks.

## 2026-09-30 — Diagnostic fixture version decision (AN-004)

- Confirmed84 is internally consistent synthetic current version and83 tests stale coordinator rejection. E2E reads actual version.json through TASK9_APP_VER.
- Documented fixed-version intent in tools/check-form-diagnostics.js; no logic changes. Updated tasks/progress.
- node tools/check-form-diagnostics.js and targeted eslint passed.
- v90 runtime remains unchanged and publication awaits approval.

## 2026-10-01 — Roadmap reconciliation (AN-002)

- Classified existing backlog in docs/roadmap.md with source evidence; kept July decisions as historical context.
- Distinguished implemented CSV round column from unimplemented grouped-history collapse, current multi-path form detector from outdated D-4, and published v89 from local v90.
- Updated progress/tasks. Docs only, format:check passed. No new feature decision, release or real-data use.
- Next: v90 publication approval and physical practice acceptance; deferred items retain their existing prerequisites.

## 2026-10-01 — v90 approved publication

- User approved. Pushed012e6ac1 to main; Pages36790778468 and CI36790779831 succeeded. Linux102 passed (1.0m).
- Live v90 and seven assets match. History1400/analysis600 restored; touch dismiss/start/offline/synthetic data retention passed without page errors.
- Updated release-v90, CHANGELOG, progress and AN-022 evidence. App source unchanged.
- Next: physical iPhone UX and real-practice acceptance remain unverified. No personal data or money used.

## 2026-10-01 — Field acceptance version prerequisite

- Found obsolete v84 requirement in physical checklist; replaced with actual verified served version plus commit/tree identity. Linked v90 publication evidence; no acceptance thresholds weakened.
- Asked user for v90 gesture/navigation feel without personal data. Awaiting response; physical shooting remains unverified.
- Updated field checklist, progress and AN-001 evidence only. Documentation format check passed; runtime unchanged.

## 2026-10-01 — User feedback: end action and zoom (AN-023)

- Reproduced main animation transform trapping fixed dock below viewport; removed main translation. Added root pan-x/pan-y gesture policy.
- Updated CSS/minCSS, focused regression, 375px screenshots and v91 version markers.
- Full104 passed (1.0m); check:all/lint/format, two-engine focused checks, native Chromium pinch and v90→91 update retention passed. Independent review found no actionable issues.
- Candidatef5650aa unpushed. Updated progress/tasks/release-v91. Next publication approval; physical Safari gesture confirmation outstanding.

## 2026-10-01 — v91 approved publication

- User approved; pusheddbcb99f0. Pages36793723110 succeeded. Public v91/seven assets match; live two-engine4 passed (5.7s), pinch scale1, settings swipe/offline retention/pageerror0 passed.
- Initial Linux CI36793723675:103 pass/1 fail due test scrolling before initial lazy layout. Added card-height readiness in test-only9071e564; local Chromium6/WebKit2 passed. Replacement CI36794033791:104 passed (1.1m); Pages36794033346 success.
- Initial live test URL root mistake corrected; no app regression inferred from the harness failure.
- Updated CHANGELOG, release-v91, progress/tasks. Runtime unchanged after initial publish.
- Next: physical iPhone feel and AN-001 real-practice acceptance. No money or personal data used.

## 2026-10-01 — Consecutive ends on short screens (AN-024)

- Discovered open initial guide between target/chips caused reveal helper to scroll the target out after one arrow on Chromium320×568.
- Moved guide below chips/nudge. Changed only markup order; guide default and persisted preference preserved. Added two-size six-arrow/two-end screen-coordinate regression.
- Chromium2 passed (17.2s), WebKit2 passed (16.9s), UI/app/lint passed. 375px before/after screenshots inspected.
- Updated progress/tasks/end-sequence.md. Publicv91 unchanged. Next release checks/update before publication request; user v91 feedback still pending.

## 2026-10-01 — v92 release candidate (AN-025)

- Version bump/native bundle3394f67 prepared. Full106 passed (1.1m), check:all/lint/format success.
- v91→92 real worker/cache transition retained synthetic sessions and offline reload passed.
- Independent review found no actionable issues; isolated4 passed (17.5s).
- Updated release-v92, progress/tasks. Public app stillv91. Next publication approval and deployed checks. User physical-device feedback pending.

## 2026-10-01 — v92 approved publication

- User approved; pushed ae97bf617da289998ab395946476cb5f671cde92 to main. Pages36796667134 and CI36796668313 succeeded. Linux `106 passed (1.1m)`; check:all/lint/format passed.
- Live version92/seven assets match. Settings touch swipe, synthetic history/start/offline retention and zero page errors confirmed.
- Live Chromium/WebKit at320x568 and375x812: `4 passed (20.5s)`, six arrows/two ends with the initial guide open and no scrolling. Evidence in artifacts/release-v92/.
- Updated release-v92, CHANGELOG, progress and AN-025 evidence. App source unchanged after candidate publication. No money or personal data used.
- Next: physical iPhone feel and AN-001 real-practice acceptance remain unverified.

## 2026-10-01 — Finish and history audit (AN-026)

- Previous goal turn made progress by publishing and verifying v92; no running job required waiting.
- Fresh local Chromium/WebKit320x568/375x812, two ends plus a partial end: all four saved [3,3,1], active cleared, result dismissed, history/reload retained seven arrows, prior synthetic sessions unchanged, zero page errors.
- Initial screenshots were mid-animation; corrected harness to wait for completion and repeated the four cases. Inspected settled375px result; no dock overlap. No runtime defect found in this scope.
- Added finish-flow-audit.md, progress/tasks evidence. Documentation only, local commit; no new publication, money or personal-data use.
- Asked user whether v92 resolves the end action. Next concrete improvement depends on remaining real-device friction; AN-001 still requires actual shooting.

## 2026-10-01 — Score distribution aggregation (AN-027)

- Previous goal turn made progress through finish-flow evidence. Safe independent next action: investigate remaining large-history analysis latency while awaiting device feedback.
- Profiled1,000 synthetic sessions. scoreDistCard repeated searches for absent score buckets; new one-pass count/first-face aggregation in585ea8d reduces score reads360002→72000.
- Before regression intentionally failed on the reading budget; after check:all/lint/format passed. Exact HTML/input equality across1,000 seeded datasets, two-engine smoke `16 passed (16.4s)`.
- Alternating20-pair Chromium CPU4x card median25.8→8.0ms; whole-view samples207.7→191.7ms are noisy, not a device speed claim. First server absence and generated harness syntax error corrected before evidence collection.
- Independent review found no actionable issues. Fixed comparison helper's baseline tocd02425 after commit so future reproduction does not silently compare HEAD with itself.
- Updated progress/tasks/score-distribution-performance.md. Publicv92 unchanged; no money, personal data, storage/scoring changes. Next release-wide verification and version/update checks before publication approval.

## 2026-10-01 — v93 release candidate (AN-028)

- Previous goal turn made progress through585ea8d performance implementation and260c2d5 evidence. Prepared version93/native bundle42ff185; no additional application behavior.
- check:all/lint/format passed; full Chromium `106 passed (1.0m)`. All21 copied bundle assets byte-match source.
- Real worker v92→93 update banner/cache switch retained three demo sessions and offline93 reload. Harness pins both old/new revisions.
- Independent candidate review found no actionable issues and independently passed check:version/check:pwa. Initial staging named nonexistentwww and failed; corrected to actual five marker files before commit.
- Updated release-v93, CHANGELOG, progress/tasks. Publicv92 unchanged. No money/personal data used. Next publication approval then remote recheck, main push, CI/Pages/live verification; physical feedback pending.

## 2026-10-01 — v93 publication verifier rehearsal

- Previous goal turn progressed by preparing/verifying candidate42ff185. Publication approval first requested there remains unanswered; remote main1c1c2af0/public92 confirmed unchanged here.
- Prepared live verifier with fixed candidate asset comparison and added score-distribution interaction. Loopback serves immutable candidate under the actual Pages subdirectory/archery-note/.
- `node artifacts/release-v93/rehearse.cjs` exit0: seven candidate assets match, demo history/analysis/start, settings native touch swipe, offline/data retention and zero page errors. Output explicitly says local rehearsal; no live93 claim.
- Updated release-v93, progress/tasks. Added AN-029 needs-user for publication. Runtime unchanged; no money/personal data use. Independent preparation is complete; next action requires publication approval.

## 2026-10-01 — Publication blocker audit

- Previous goal turn progressed through publication-verifier rehearsal. Current worktree clean at7ec294cf; remote main remains1c1c2af0/public version92. Latest three Actions runs are completed/success, so no release process requires a live wait.
- Publication approval is absent in three consecutive goal turns: candidate preparation/request, rehearsal, and this state audit. AN-029 stays needs-user/passesfalse. The only other open task is user-owned actual-shooting acceptanceAN-001; no result has been supplied.
- Candidate verification and independent release preparation are complete. Further live publication requires the AGENTS.md explicit approval gate; field/user-preference evidence cannot be manufactured from synthetic browser tests.
- Recorded the stop condition in progress.md and keep the full aspiration uncompleted. Mark goal blocked pending approval or actionable real-device feedback; resume from the verified candidate when the user replies. No push, runtime change, money or personal-data use.

## 2026-10-01 — v93 approved publication (AN-029)

- User approved and resumed the goal. Worktree clean/runtime identical to42ff185; remote unchanged1c1c2af0. Pushed5c6ecea9; Pages36821315831 and CI36821316579 succeeded, `106 passed (59.0s)`.
- Live93/seven immutable candidate assets match. Chromium analysis/history/start, native touch dismissal, offline retention and zero page errors passed. Live WebKit320/375 score distribution all/filter/reset and session retention passed online.
- Optional WebKit offline reload failed with internal error, exact rerun reproduced. Same error against immutablev92 at both widths with controller/cache present. Root cause unproven; recorded failures and AN-030 for minimal reproduction. No app fix guessed, no WebKit/iPhone offline claim.
- Updated release-v93/performance doc/CHANGELOG/progress/tasks. Publication approval blocker cleared. Runtime unchanged after publish; no money/personal data used.
- Next: AN-030 offline diagnosis and actual-device feedback/AN-001. Goal remains active and broader product aspiration is not claimed complete.

## 2026-10-01 — WebKit offline emulation isolated (AN-030)

- Previous goal turn progressed through approvedv93 publication and identified a repeatable WebKit probe failure. Read current worker and release evidence before diagnosing.
- Minimal12-case matrix on installed Playwright1.61.1: Chromium worker positives pass in both modes; WebKit literal/network-fallback workers fail only setOffline emulation and pass after real server stop. All four no-worker controls fail as expected. Diagnostic exits0 with raw failures preserved.
- Immutable actualv93 server stopped, API ECONNREFUSED confirmed: Chromium/WebKit320/375px all four reloads from SW retain three demo sessions and active arrow, target visible, pageerror0.
- Local result matches Playwright official repository issue42775; no dependency update or application/SW rewrite needed. Exact internal implementation cause and physical iPhone behavior are not claimed verified.
- Updated diagnosis/release93/CHANGELOG/progress/tasks. Documentation format passed; runtime/publication unchanged and no personal data/money used. Next actual-device UX/AN-001 acceptance; use stopped-origin checks for future WebKit offline coverage.

## 2026-10-01 — History round collapse (AN-031)

- Previous turn resolved WebKit emulation diagnosis. Audited remaining roadmap and selected IMP-09 history collapse as one safe UX improvement under the broad user delegation, while physical-device feedback remains pending.
- Added display-only grouping by existing gid before pagination, native details with total/arrows/stage count/distances, stage-order detail rows and memory-only expansion retention. Filtered totals explicitly say visible subtotal. No storage/scoring/SW/dependency changes.
- Changed scripts/60-history-sight-view.js, CSS/minCSS, new history-round-collapse E2E and existing multi-stage smoke's expansion step. Saved and inspected375px before/after/dark and expanded images.
- Initial two tests failed as intended before implementation. First broader test run28 pass/4 fail: old test clicked collapsed rows and new fixture replacement was not reflected. Corrected fixture initialization and user expansion step, then32 passed (31.5s). Final focused8 passed (11.2s) also verifies desktop width; UI/app/globals/lint/format success. Initial document lint error corrected, raw failure logs retained.
- Independent static review found no actionable issues. Updated progress/tasks/roadmap and history-round-collapse.md. Local only; public93 unchanged, no personal data/money use.
- Next: version/update/full-release validation for this change before requesting publication approval. Physical iPhone feedback/AN-001 remain open; goal aspiration is not claimed complete.

## 2026-10-01 — v94 release candidate (AN-032)

- Previous turn made progress through1e95918 history-collapse implementation and related tests. Confirmed clean worktree and remote main8d4bafb/public93 before preparing one release task.
- Bumped five markers with version:bump, built local bundle, committed candidate5abc0ba. check:all/lint/format success; full Chromium110 passed (1.3m),21 copied assets byte-identical.
- Immutable93→94 real-worker update under/archery-note/ passes Chromium/WebKit320/375px: banner/cache switch/old cache cleanup,5 synthetic records and setup/sight/custom-round data unchanged, new round subtotal19. Origin shutdown proves offline reload preserves records and an active arrow, target/history visible, zero page errors.
- Independent review found no actionable issues and independently passed version/PWA checks. Prepared and rehearsed the live verifier against fixedcandidate: seven assets match, round disclosure/analysis/start,44px controls/HUD, real touch sheet dismissal and offline data retention pass.
- Updated release-v94, history evidence, CHANGELOG, roadmap, progress/tasks. No validation failures in this preparation; implementation's earlier test failures remain recorded. No push, new dependencies, money or personal-data use.
- Next: request explicit approval forv94 publication, then recheck remote and push, wait CI/Pages and live-verify. Public93 unchanged. Physical iPhone feel/AN-001 remain unverified; goal remains active.

## 2026-10-01 — v94 approved publication (AN-033)

- Previous turn progressed through verifiedcandidate5abc0ba and c2df3c0 evidence. Started a fresh approval-state audit, confirmed remote8d4bafb/public93 and completed previous jobs. User then explicitly approvedv94 during the turn, resolving the publication gate; no blocked status was set.
- Confirmed clean runtime identical to candidate; recorded approval in e4ec1abe and pushed to main. Pages36825162385 and CI36825163421 succeeded; Linux110 passed (1.2m), check:all/lint/format success.
- Live94/seven candidate assets match. Chromium disclosure/analysis/start/HUD/44px, actual touch sheet dismissal, offline retention/pageerror0 succeeded. Public Chromium/WebKit320/375px four cases verify total34, stage order/detail, filter subtotal17, expansion retention/collapse, no overflow and seven synthetic records plus active-arrow reload retention.
- Inspected public screenshot and preserved exact logs. Initial deploy-pages.yml read failed because no such tracked workflow exists; inspected actual ci.yml inventory and source-specific Pages run. Documentation patch whitespace mismatch rejected without writes, inspected and corrected. No application/verification failure or post-candidate runtime change.
- Updated release94/history evidence/CHANGELOG/roadmap/progress/tasks. No personal data, money, new dependency, scoring or storage changes. Original worktree changes preserved.
- Next: actual-device UX feedback and AN-001 real-shooting acceptance remain open. Publication approval blocker is resolved; the goal remains active and the full community aspiration is not claimed complete.

## 2026-10-01 — Dependency alert exposure check (AN-034)

- Previous turn completed approvedv94 publication and its evidence. Selected one safe read-only follow-up to the16 dependency warnings; targetd734ea210acc6f2f30761da6e1a5c36954630e25.
- Current GitHub API returns16 open rows (10 high/6 medium), all transitive development dependencies. Installed/lock versions agree; production-only npm audit returns0. All alerts retained; no dismissal, external report, exploit or native execution.
- Inspected14 owned PWA scripts, worker/assets,21-file native-web copy and JSON backup path. No normal PWA record/import/history execution route to the four packages found; this is a bounded inference, not a full audit or tooling safety proof.
- Traced Capacitor/plist parser, plist's separate xmlbuilder serializer, SOCKS address conversion, Puppeteer ZIP installer and ESLint glob inputs. One scoped disposition per alert; compatible xmldom0.9.12/ip-address10.7.1/brace-expansion5.0.12 candidates cover14 listed advisories. Serializer opt-in caveat retained; extract-zip2.0.1's two alerts have no reported patch.
- Verification: exposure helper PASS, npm audit --omit=dev exit0, Security regression: all38 checks passed. Independent evidence/caller review found no actionable issue. Existing security check does not test these upstream tool bugs. Final documentation format result is recorded in dependency-alert-exposure.md.
- Changed dependency-alert-exposure.md, intake follow-up, progress/tasks and this ledger. Runtime/publicv94 unchanged; no dependency update, money or personal-data use. Local documentation commit only, no new publication.
- Next: prepare only compatible existing lockfile updates and verify isolated installation. This worktree's node_modules is a junction to the original checkout; never mutate that shared directory with install/update/ci. Check no new package names/unrelated updates first; additions/publication retain approval gates. Physical-device feedback/AN-001 remain open and goal remains active.

## 2026-10-01 — Compatible dependency update prepared (AN-035)

- Previous turn made progress through exposure review/41155afe. Executed one scoped update in an isolated sandbox: npm update --package-lock-only/--ignore-scripts, then npm ci --ignore-scripts. Original shared node_modules versions and hidden-lock hash unchanged.
- Exactly3 lock entries' version/resolved/integrity change: xmldom0.9.10→0.9.12, brace-expansion5.0.9→5.0.12, ip-address10.4.0→10.7.2. No added/removed279 entries or direct/parent/override changes. Resolver-selected10.7.2's upstream note inspected; registry metadata/installed parity and consumer ranges verified.
- Ordinary actual-consumer comparison passes2 plist datasets,6 SOCKS address conversions,3850 fixed-glob/file comparisons and6 brace cases. Saved16 advisory ranges:14 no longer match, ZIP alerts13/27 still match. No exploit/native execution or universal sanitizer claim.
- Isolated check:all/lint passed, full Chromium110 passed (1.1m), native-web21 assets byte-identical. Independent review found no actionable issue, including lifecycle/isolation scope. Final format evidence is recorded in dependency-update.md.
- Full npm audit remains exit1/high4 affected packages: two extract-zip advisories plus parent chain. It proposes a major Lighthouse13.5.0 parent upgrade; that separate change is unverified/not applied, and no forced fix or dismissal was performed. Existing app security regression38 checks does not test upstream defects.
- Changed package-lock.json, dependency-update.md/exposure follow-up, CHANGELOG, progress/tasks and this ledger. Local only, application/runtime/publicv94 unchanged. No new dependency, fee or personal-data use; original checkout preserved.
- Next: AN-036 needs-user for a new main push under AGENTS.md approval rule; after approval recheck remote, CI/Pages, unchanged public assets and fresh alert state. Remaining ZIP/tool-parent review and physical iPhone/AN-001 evidence remain open; goal remains active.

## 2026-10-01 — Lighthouse parent upgrade feasibility (AN-037)

- Previous goal turn made progress through verified3-package candidate4f81bb0c. AN-036 main-push approval remains unanswered, but a separate safe action exists: inspect npm's proposed major parent remedy for the remaining ZIP alerts. This is progress, not a blocker-only turn.
- Read npm registry manifests/official13.5.0 tagged CLI and reporting source. Resolved only a temporary manifest/lock with --package-lock-only/--ignore-scripts: graph279→261,43 added paths/61 removed/21 changed(root+20 package entries),28 new package names. Puppeteer25.12.0/browser3.2.3 graph has no extract-zip; hypothetical fullaudit0/exit0.
- No packages installed or executed in that resolution directory. Root package*.json match actualcandidate4f81bb0c; original shared hidden lock hash unchanged. ZIP itself still has no reported patched release; graph removal is a separate strategy, not upstream archive-safety proof or remote alert closure.
- Recorded Node>=22.19 requirement and source-level CLI/report compatibility. Future actual helper validation must explicitly disable error reporting, use synthetic local data and check minimum Node/Chrome/cleanup/output/app checks. No saved user preference or practice record read.
- Added lighthouse-upgrade-review.md, candidate-doc follow-up, progress/tasks and this ledger. Documentation-only local work, publicv94/runtime unchanged, no telemetry/fee/personal-information use. Final format/diff/review evidence is recorded in the review document.
- Next: existing3-package main push still requires AN-036 approval. Major upgrade/new28 names is separately AN-038 needs-user under the dependency-addition rule; no install/application without that specific approval. Physical iPhone/AN-001 evidence remains open and goal remains active.

## 2026-10-01 — Analysis filter interaction audit (AN-039)

- Previous turn progressed through major-parent feasibility evidence0e3ea942. Approval for AN-036/038 is still absent, but independent authorized UX work remains. Rechecked roadmap/design language/current code and audited existing daily comparison controls rather than treating publication approval as a whole-goal impasse.
- Four fresh Chromium/WebKit320×568light/375×812dark contexts with synthetic demo data: analysis setup/distance labels have no association, named combobox counts0, and focused selection re-render moves focus to BODY. History labels/distance focus and analysis period focus provide positive controls.
- Selected distance70 and period7d apply; session/setup/sight/active data identical, pageoverflow/pageerrors0. Inspected375px overview and320px filters; screenshots document layout, role/DOM/JSON evidence proves the issue. No physical iPhone/VoiceOver claim.
- Initial rg wildcard paths failed on Windows; corrected to directory/-g queries. Browser probe completed and specifically confirms defective behavior; it is not a regression pass accepting it. Runtime unchanged.
- Added analysis-filter-audit.md, two screenshots, progress/tasks and ledger. Final format/diff/review evidence recorded in the audit document. Local only, no dependencies/publication/fee/personal records used.
- Requested independent review ended with an account usage-limit error and no review result. No purchase or independent-pass claim; primary self-checked saved results against current source. Format check passed, preview stopped. Subsequent correction still needs patch review before merge when available.
- Next: AN-040 focused labels and conditional focus restoration using existing history pattern, with meaningful regression/data invariance/UI/lint verification in a separate suitable worktree. Keep pending AN-036 dependency publication independently reviewable; AN-038 additions need separate approval. Goal remains active; actual-device/AN-001 evidence still open.

## 2026-10-01 — Analysis filter correction (AN-040)

- Implemented268b7967 on codex/analysis-filter-focus, reusing existing isolated checkout. Protected codex/app-quality remains1d9c9ad1 for dependency-only publication. No new worktree; narrowed isolation choice preserves both candidates.
- Existing labels now associate with selectors; synchronous render restores focus only if the changed selector previously held it. No layout, calculation, storage, scoring, dependency or worker changes.
- Regression red4failed; Chromium/WebKit related20 passed (15.0s), record/end/settings/touch32 passed (42.9s). App/UI/lint/storage passed in owned dependency sandbox; source/test bytes agree. Initial runner/cwd/lint setup failures are retained and explained in analysis-filter-focus.md.
- Independent static review found no actionable issue. Saved/inspected375px before/after synthetic screenshots; original shared installed/hidden lock unchanged. Actual iPhone remains unverified.
- Changed scripts/50-record-view.js, focused regression, analysis-filter-focus.md, screenshot, CHANGELOG/progress/tasks/ledger. Local fix only, publicv94 unchanged, no money or private records.
- Next: AN-041 version/full release verification before asking to publish the UI fix. A new human approval arrived for AN-036 existing three dependencies; complete that separate publication without including this UI fix or AN-038 additions. Goal remains active.

## 2026-10-01 — Approved dependency publication started (AN-036)

- New human approval authorizes the previously asked existing-three-package main push. Rechecked remote d734ea210acc6f2f30761da6e1a5c36954630e25, which is an ancestor of protected codex/app-quality1d9c9ad1. Runtime diff is empty; no version bump for a development-only change.
- Analysis fix268b7967 and evidence15e2292 are preserved on codex/analysis-filter-focus and excluded from publication. AN-040 completion is recorded there; this branch still carries its older open task. No Lighthouse major/new28 packages approved or installed.
- Resynchronized tracked sandbox source to dependency-only branch and removed only the known extra fix test. No root install. Consumer recheck passes3 compatible entries,14 nonmatching saved advisories,2 plist/6 SOCKS/3920 glob/6 brace cases; changed glob count reflects additional tracked docs.
- Next within this publication: required checks, immutable candidate commit/push, source-specific CI/Pages, unchanged public assets and fresh alert state. No fees or personal data used.

## 2026-10-01 — Dependency publication verified (AN-036)

- Approved candidate de1e3a95 pushed to main. Pages36856785707 and CI36856786262 both succeeded for that source: Linux clean npm ci/check:all/lint/format and110 passed (1.2m). Local110 passed (1.3m) recorded separately.
- All21 livev94 assets byte-identical; browser history round/distribution/start/44px/settings touch swipe/offline synthetic history retention/pageerror0 passed. Live history screenshot inspected. Shared hidden lock hash unchanged. No new application version or UI behavior deployed.
- Fresh open/fixed GitHub API confirms14 former open IDs fixed, only development extract-zip high13/27 remain open. No dismissal, forced fix, new dependency, telemetry, payment or private records. Existing high4-package npm audit is not misreported as zero.
- Publication doc/progress/tasks/CHANGELOG updated. Initial asset helper read a nonexistent manifest; corrected to actual21-file native inventory, setup error retained separately. Workflow inventory read error also documented; no application failure inferred.
- Next: reconcile publication records onto preserved codex/analysis-filter-focus (268b7967 implementation,15e2292 evidence), then AN-041 full/version/update verification before requesting UI publication. Major28-package approval remains separate. Actual-device/AN-001 open; goal active.

## 2026-10-01 — Analysis filter v95 candidate validated (AN-041)

- Previous turn completed approved dependency publication (progress). Record-only e1ec1fe6 CI36857259186/Pages36857258334 also succeeded. Merged published records into analysis-filter-focus; resolved only CHANGELOG/progress/ledger conflicts preserving both tails, AN-036/040 evidence and existing task acceptance.
- Version bump d4c3cec4 aligns APP_VER/json/cache/package/lock95, dependency tree unchanged and worker activation untouched. Initial114 tests/transition green were insufficient for control visibility: screenshot prompted old/new bounds probe. Added meaningful regression,3failed/1passed; measurements varied with content-visibility replacement and fixed-nav overlap.
- Final7039fcea stabilizes only cards through the analysis filters and reveals a previously focused selector/period chip above navigation/below visible header synchronously. No delayed callback or outside-focus stealing. Focused16 passed (10.6s), strengthened two-frame final16 passed (15.9s).
- Final owned-sandbox check:all/lint/format success,116 passed (1.4m),21 copied assets byte-identical/readiness95, source/test/version/dependency bytes agree and original shared hidden lock unchanged. Initiald4c3 evidence retained separately, not reused for final success claims.
- Four immutable Chromium/WebKit320light/375dark actual-worker94→95 transitions verify banner/cache switch/history5 unchanged/named focused controls visible, then stop server and confirm connection refusal/SW reload/active1 and history retention. Active1 evidence is after-update offline, not before-update active preservation.
- Local publication-verifier rehearsal also passes7assets/labels/visible focus/history/distribution/start/44px/settings touch/offline data/pageerror0. Normal-motion4cases pass setup/distance/period bounds after their own animations finish. First normal probe waited on offscreen animations; live PID identified, stopped, helper narrowed, no app change.
- Static review7039fcea found no actionable issue; no rerun/physical-device guarantee. Added release-v95.md, final375control image, focus-doc follow-up, CHANGELOG/progress/tasks/ledger. Actual iPhone/VoiceOver/AN-001 remain open, no fee/private records/new packages.
- Next AN-042 needs-user for newv95 main push under AGENTS.md. AN-043 read-only synthetic large-history response measurement can progress while approval is absent. AN-038 major/new28-package approval remains separate; goal stays active.

## 2026-10-01 — Analysis performance audit recorded (AN-043)

- Completed read-only immutablev94/e1ec1fe6 versusv95/7039fcea measurement:14 contexts,420 samples, identical input hashes, expected filtered counts, candidate focused controls within visible bounds, unchanged memory/persisted demo and overflow/pageerrors0.
- Candidate all-distance median at5000 sessions: Chromium172.8ms/WebKit295ms; Chromium1000 CPU4×204.7ms. No claim of speedup, real iPhone/INP or5000-session storage round trip. Synthetic data is in-memory, reduced-motion, near-centre single-face geometry.
- Corrected initial seed shortcut (analysis view already selected) and reran entire matrix. Console caption ordering error corrected only in reproduction helper; named JSON fields are authoritative. Initial artifacts preserved. Independent read-only review recomputed all medians and found no actionable issue.
- Added analysis-filter-performance.md and AN-044: restrict scoreTrendCard aggregation to the first eight nonempty records, preserving HTML/coercion/immutability. Effect and largest bottleneck remain unproven; implementation is a separate task.
- New human approval now authorizes AN-042/v95 publication previously requested. Remote main remains e1ec1fe6, candidate runtime unchanged. AN-038 additions remain unapproved. No installs, private records or costs.

## 2026-10-01 — Approved v95 publication started (AN-042)

- Human approval received for the specifically requestedv95 release. Remote main=e1ec1fe6747e03bac11b41baeba55c1668ad51d5 is an ancestor of the candidate; tested runtime7039fcea is unchanged. Existing dependency tree only; no AN-038 additions.
- Before push, owned-sandbox check:all/lint exit0; root documentation format:check reports All matched files use Prettier code style! Source/test/dependency99 files match owned sandbox, shared hidden lock hash unchanged, original task acceptance retained and completed rows have evidence.
- Full116-test release acceptance and actual-worker94→95 update evidence remain the same immutable runtime recorded in release-v95.md. No redundant full rerun after documentation-only audit records. Next: push reviewed candidate, source-specific CI/Pages, all21 public assets and live synthetic interaction/offline checks.

## 2026-10-01 — Approved v95 publication verified (AN-042)

- New human approval authorizes the specifically requestedv95 release. Pushed0618b37b, runtime unchanged7039fcea. Source-specific CI36863682859 and Pages36863680921 succeeded; Linux/Node22 clean npm ci/check:all/lint/format,116 passed (1.1m).
- All21 live95 assets match approved source bytes. Fresh375px Chromium verifies named focused equipment/distance and7d period within visible bounds, history round19/distribution/start44px/settings actual touch swipe, actual-worker offline reload with five synthetic histories and active retained, pageerror0. Live analysis screenshot inspected.
- Existing two development ZIP warnings reported by GitHub on push, not treated as fixed. No new package, fee, telemetry or personal record. Original shared hidden lock unchanged;99 source/test/dependency files match owned sandbox and task acceptance retained.
- Updated release-v95/progress/tasks/CHANGELOG/ledger; AN-042done with evidence. Performance audit completed earlier and recorded alongside publication without runtime changes. Initial nonexistent pages.yml/verify-assets.cjs read paths were corrected to actual inventory; no app/test failure.
- Next AN-044 on a separate branch: first eight nonempty score-trend records, exact HTML/coercion/nonmutation and bounded arrow reads before representative measurement. Actual iPhone/VoiceOver/AN-001 and AN-038 additions remain open, goal active.

## 2026-10-01 — Bounded score trend aggregation (AN-044)

- Previous goal turn completed approvedv95 publication (progress); final record-only CI36864216210/Pages36864214685 also succeeded. Clean checkout inspected, created codex/score-trend-performance branch in existing isolated worktree, preservingv95 candidate branch. User authorized local performance improvements; no new publication/dependency approval inferred.
- Planned bounded scan reusing existing historySessionRows rather than altering shared helper or adding a cache. Runtimebd36e8cb stops after eight nonempty records, formatter/scoring/order/storage unchanged. Meaningful red36000!==288/exit1; green288reads and unreadable tail untouched.1000 seeded and malformed/sparse/coercion/overflow cases preserve exact HTML and frozen inputs.
- Owned-sandbox app/analysis/UI/globals/lint pass; both-engine focus/history-layout/tab20 passed (8.8s). Source/hidden-lock/task-acceptance verification and format results are recorded in the performance document. No root install, private practice or fee.
- Immutable14-context/420-filter-sample comparison plus seven20-call card batches:5000 card median Chromium4.475→0.030ms/WebKit4.350→0.050ms; all-distance whole analysis172.9→168.5ms/291→289ms, with worse1000WebKit and CPU4dist70 cases. No universal whole-app/INP/physical-iPhone claim. Sparse/all-empty timing and real5000-storage behavior unverified.
- Exact paired card HTML/digest/serialized size, independent filtered counts, focused visible controls, unchanged memory/persisted demo, overflow/pageerror0; before/after375 PNG bytes identical and images inspected. Independent code review ran dedicated regression; evidence review independently recalculated JSON/hash/counts and found no issue, no timing rerun.
- Changed one runtime function, focused tool regression/check:app hookup, performance doc/two images/CHANGELOG/progress/tasks/ledger. Initial guessed test file paths were corrected from actual inventory; no test setup failure. Timed work finished before related E2E to avoid competing loads; helper servers/browsers close in finally.
- AN-044done; next AN-045 full release/version/update acceptance before requesting a new main push. Publicv95 remains unchanged, AN-038/actual-device/AN-001 evidence open, broad goal active.

## 2026-10-01 — v96 preparation and additional offline-route investigation (AN-045)

- Previous turn completed local AN-044 optimization and evidence (progress). Checked clean checkout/current markers/source/acceptance, version:bump95→96 in isolated marker commita877c433. No dependency/SW strategy/scoring/storage change, no push/install/fee/private record.
- Owned sandbox synchronized; check:all/lint/format success,116 passed (1.1m),21 nativeasset bytes/readiness96 and dependency/shared hidden lock unchanged. Normal Chromium/WebKit320light/375dark4 actual-worker95→96 clickable-banner updates, saved5/HTML/control focus bounds/round19, then post-update active1+stopped-origin/offline all pass; immutable preview publication-helper rehearsal passes.
- Additional pre-update active scenario initially waited on intentionally hidden banner; independent review identified P2 helper error, confirmed30s timeout. Revised separate scenario proves freshReload guard then explicit registered-worker update/browser reload preserving active1/HTML. Later active2/server-stop/offline root reload times out15s on Chromium320 before remaining cases. Do not claim all paths or release-ready.
- Bounded diagnostics: loaded96/controller-active activated/equal, both95/96 caches/index present, both cached storage scripts96. Provenance server servedSW95then96 and both worker globals observed. Baseline-only95 same-URL/active2/offline control succeeds. Activation wait and separately served baseline fetch-write-disabled experiment do not resolve; app defect/data loss/root cause unproven.
- Corrected inherited baseline labels/count/screenshot path and retained initial invalid metadata; corrected final control is one95→95 case. Initial failed-navigation diagnostic awaited page.evaluate indefinitely; exact live owned PID13968 identified/stopped, no direct child observed. Later bounded diagnostic syntax/Request.url API errors corrected and logs retained; no app code fix inferred. All latest handles completed.
- Added release-v96/progress/tasks/ledger, AN-045 remainsin-progress/passesfalse; AN-046open for minimal reproducer, lifecycle/fetch/cache/engine comparison and evidence-based cause before returning to candidate acceptance. Actual iPhone/AN-001/AN-038 remain open, goalactive. New publication permission is not asked while additional material risk is unresolved.

## AN-046 — Correct asynchronous worker-readiness verification

- Previous goal work made progress: aligned localv96/full acceptance and discovered a failed extra route. Continued the same diagnosis after automatic goal messages; no new publication or dependency approval inferred. Checked current worktree/status, retained all old probes and publicv95.
- Ranked worker-fetch/URL/unload/verifier hypotheses. Tiny-page real-worker six routes completed navigation, but two Chromium updates returned95 and failed version assertions. Reduced real HTML/idle/active runs completed; their old async readiness gate was still invalid, so not acceptance evidence. Traced original navigation fetch pending and controller-generation MessageChannel response95 immediately after the purported wait, then96 later.
- Installed Playwright1.61.1 uses synchronous predicate truthiness; waitForFunction(async predicate) adopts the Promise result, completing withfalse without repoll. Deterministic seam reproduces false1call; expect.poll evaluates the boolean untiltrue across3corrected calls (cumulative4). Old activation-wait conclusion is superseded, not treated as an application defect.
- Corrected original immutable97945→a877 active route passes Chrome/WK320/375 four cases. Added tools/diagnostics/verify-v96-worker-update.cjs, independently completes the same four fresh contexts plus seam: active guard/heldURL/active1/data5/HTML, focus bounds/round19, secondarrow, server-stop/ECONNREFUSED/realSW offline/data/error0. No app/SW/version/dependency install or private records/fee.
- Kept exploratory instrumentation under clearly marked ignored artifacts. First reduced helper CSP inline-registration failure corrected to external script; erroneous full-storage updatedAt/launchCount comparison and single-occurrence replacement corrected to practice data scope/flush. Exact owned unbounded-ready helper PID20572 stopped; subsequent helpers bound readiness and clean finally. Failed helper logs are retained, not app failures.
- Read-only review message verified source/seam/controller and corrected4/regression4, no P1/P2; final agent turn hit usage limit, final document review unfinished. Primary record audit/format/syntax/PWA checks verify final state. No broader full-suite rerun because candidate source remains unchanged.
- Changed diagnostic tool, diagnosis/release docs, progress/tasks/history. AN-046done with evidence; AN-045in-progress until normal clickable-banner cache gate is corrected and four cases rechecked. Real-device/update-timing stress, AN-001/AN-038 remain open, goalactive.

## AN-045 — Complete corrected v96 candidate acceptance

- Previous goal turn made progress with committed AN-046 diagnosis/regressionf8e40d08; current clean checkout and authoritative progress/tasks/acceptance/release recipe/brief/history inspected. Same isolated branch/worktree, original checkout/dependencies preserved. User goal continuation is not new publication approval.
- Copied normal helper to a distinct corrected artifact, replaced async waitForFunction with explicit evaluated-boolean expect.poll and a separate exact cache96-only/active-activated/controller equality assertion. Kept original banner/data/HTML/focus bounds/round19/active1/origin-stop-refusal/fromSW/offline/error assertions and bounded initial readiness. All four Chromium/WebKit320light/375dark cases pass; old logs/images remain, corrected JSON records readiness fields. Current375dark analysis image inspected with visible focused controls.
- Read raw fullcheck/lint/116E2E/rehearsal evidence and verified the same candidate runtime/test/dependency bytes. No source edit, version bump, install or full-suite repetition. Current101source/sandbox and native21/readiness96/tree/shared hidden lock checks pass. Rechecked remote main97945e17 read-only; no push/deploy/private practice/fee.
- Updated release-v96/CHANGELOG/progress/tasks; AN-045done with nonempty evidence, existing acceptance unchanged and AN-047needs-user for v96 publication. Final audit independently checks normal4 readiness, active4 data/offline scopes, evidence presence and immutable source. Final independent read-only review completed, no P1/P2 findings; it distinguishes prior interrupted AN-046 document review from this completed record review.
- Initial guessed Pages/native-helper read paths were missing; corrected from rg inventory to actual ci.yml/verify-native.cjs. No app/test failure inferred. Final formatting/version/PWA and diff checks retained below/at release record; owned normal helper completed and cleaned up.
- Next: request v96 publication approval under AGENTS.md L3, then source-specific CI/Pages/all21 live assets/375px major flows and offline data retention. Actual iPhone/VoiceOver/large persistence/INP and ZIP warnings remain open; no major dependency scope added. Goalactive.

## AN-048 — Six-arrow phone flow survey

- Previous goal turn finalized immutablev96 candidate85a52fc; publication question remained pending during the survey. New human approval, including “すべて承認します”, arrived after survey completion and authorizes AN-047 publication. Release branch remains frozen; audit branch is separate.
- Four immutable candidate Chrome/WK320/375 normal-motion headless touch cases record70m122cm/6 arrows, undo/nudge/two ends/finish/reload. Three original synthetic sessions unchanged; saved ends6,6 and reload retained, errors0. Programmatic manual-scroll recoveries are explicit; not four scroll-free flows or physical iPhone testing.
- All four have unnamed face/count comboboxes and visible toast/end-label overlap with pointer-events:none. WK375 after correction and first-end confirmation has next end0 arrows and target y-309/height292.3125/visible0. Immutablepublic95 WK375 control reproduces exact geometry; no candidate optimization regression inferred. Cause unproven, queued AN-049 ahead of separate AN-050/051.
- Retained offscreen nudge failure, fixed-nav reveal assumption failure and true next-target assertion failure. Final helper records observation then recovery, all contexts/server close in finally. Four current-run images inspected; three published evidence PNGs exact copies. Independent read-only review verified first-end wording, scoped data retention and headless-touch limits.
- Changed audit doc/three PNGs/tasks/progress/ledger only, app/version/dependencies unchanged. Audit verifies prior task rows and acceptance intact, completed evidence nonempty, frozen release85, source unchanged,4+1 scopes and image bytes. No full116 repetition for this read-only task. Initial guessed deploy-pages.yml path absent; actual workflow inventory is ci.yml, Pages is managed workflow.
- Next: finish records, publish already-approved85 with source-specific CI/Pages/assets/live checks. Then AN-049 correction return fix on the separate branch. Broad goal remains active; no private records or fees.

## AN-047 — Approved v96 publication verified

- Human approval including “すべて承認します” authorizes publication; remote main97945 ancestor confirmed. Published only frozen85a52fc, preserving audit branch54dad74. No force, app modification, new package, fee or personal practice.
- Local owned check:all/lint and root documentation format pass; same101 source/sandbox and shared hidden lock. One source helper was called from wrong sandbox cwd and failed MODULE_NOT_FOUND, corrected root invocation passes. Prior116 candidate evidence valid for same bytes.
- Exact-source CI36943369425/Pages36943368347 succeed: Linux/Node22 clean npm ci/check:all/lint/format, 116 passed (1.3m). All21 live96 assets byte-identical. Fresh375 Chromium named analysis controls/period focused and visible, history19/distribution/start44px/settings CDP touch swipe, real-worker offline five synthetic histories+active retained/error0. Current live image inspected.
- Bounded boolean worker-registration poll in publication helper; no unbounded async readiness assumption. Early CI log retrieval was unavailable until completion, final logs retained. Existing two development ZIP alerts remain; broad approval allows AN-038 to proceed later, not falsely marked tested.
- Updated release doc/CHANGELOG/progress/tasks/history. AN-047done with evidence; AN-038open/false (approved, unimplemented). Next AN-049 target-return diagnosis/regression/fix, separate toast/label tasks after. Real iPhone/VoiceOver/INP/large storage/AN-001 still open; goalactive.

## AN-049 — Return to target after correction

- Previous goal turn completedv96 publication/audit records (progress). Clean current worktree inspected, created codex/correction-return from40d435f0; public85 frozen. Broad human approval persists, no repeat permission question. App/UI/debug/TDD/design/plan/review skills used; no fee/private records.
- Trace immutablev96 WK375: manual correction scroll14→422→727, deselect clamps623 with targettop-313, confirm619/-309. No application return scroll; chips helper only solves bottom overlap. Browser internals not asserted. Chosen minimal current-target reveal at correction-close and successful confirm; focus, metadata, ordinary/tab refresh/scoring/storage unaffected.
- Red6failed/2passed (1.2m), initialgreen8passed (1.3m). New helper/scoped triggers, same runtime throughout later expanded tests. First expanded8failed/20relatedpassed: final persisted snapshot raced last placement. Corrected4failed/4passed: second snapshot also raced another new placement. Central recordArrow count polling covers every placement; final 8 passed (1.7m). All old logs retained.
- Final8 Chrome/WK320/375 normal/reduce validates deselect/chip/delete/selected confirm, ongoing nudge/reason immediate position, active-tab120 restoration, corrected arrows/old3sessions/reload/errors0. Related20 remain valid for unchanged runtime. App/UI/globals/lint/format pass, current375 before/after copied/viewed.
- Wrong-cwd sandbox copy failed; live handle13918 interrupted, correct source copied and port absent before actualgreen. Failed Prettier-context patch made no edit. Independent static review no runtime findings; later P2 missing second-placement poll addressed centrally. Final evidence review pending when this draft was written.
- Changed one runtime view, focused regression, improvement doc/two images, CHANGELOG/progress/tasks/history. AN-049done with evidence only after final8, AN-052open approved next release acceptance/publication. No markers/worker/dependency changes or push this task. Real-phone/keyboard/VoiceOver/large storage/INP/AN-001 and separatetoast/label tasks remain open; goalactive.
- Final independent read-only review completed: no additional issue, P2 central gate resolved and all8/related20 scopes confirmed. Record audit/source102/shared hidden lock, task acceptance and unchanged scorer/storage/version/dependencies pass. Final375 output refreshed/copied/viewed, loopback8753 absent and owned handles terminal. Final formatting/staged diff checks pass; local commit follows without publication.

## AN-052 — v97 preflight and bounded animation-wait diagnosis

- Previous goal turn completed AN-049local fix/regression/review (progress). Current clean source/status/acceptance/brief/history/recipes inspected, approved publication scope retained. Version-only58c411e aligns97 all5markers; only cache number changes, no strategy/scoring/storage/dependency installation.
- Owned tracked sandbox sync, fullcheck/lint/format success,120passed(1.2m), native21/readiness97/tree/shared hidden lock/source102 match. Four actual-worker96→97 active routes under reduce motion pass guard/preactive1/history5/trend/cache/offlineactive2/fromSW/focus/errors0. Mobile375 publication helper rehearsal passes actual6-arrow correction/deselect/end1/newarrow full-target bounds plus settings swipe/offline synthetic data. Not live evidence.
- Prior helper “normal” described banner route, source used reduced motion. New4-case banner route explicitly mobile/hasTouch and normal motion, includes correction driver. Unbounded all-document finite-animation gate remained pending. Owned PID11956 confirmed/interrupted via live12543, terminalexit1 and no direct child. Single bounded Chromium320 diagnostic passes, cause not yet proven; fullmatrix bounded trace handle72597 live. No app fix inferred or candidate change.
- Missing guessed rehearsal path corrected from rg; native assertion97 had inherited caption96, corrected/rerun. Old interrupted output preserved, helpers bound/clean finally. release-v97/progress/tasks recorded; AN-052in-progress/false, public96 unchanged and normal route unresolved. Goalactive, no repeat permission/fee/private data.

- Wait diagnosis completed: bounded global waits failedWK320, visible-only wait failedWK375; all logs retained. Concurrent pending probe failed strict cache15s with no state capture, serial probe passed cache then captured Promise-pending/current-finished mismatch. No browser-internal cause asserted. New verifier polls all current finite states after layout reads with2s failure/twoframes; all4 normal-motion/mobile/banner/correction/cache/offline cases pass (transition-observed.json). Independent review noP1/P2, geometry-promoted layout/performance limits recorded. Runtime58 unchanged, remote85 rechecked. Publication helper uses same bounded observed wait, rehearsal to rerun; AN-052false until live acceptance.

- AN-052 publication completed: approved ordinary push85→dd3cda12; runtime58 unchanged. Exact-sourceCI36947646285/Pages36947645601 success, 120 passed (1.5m), allchecks/lint/format. All21 live97bytes identical; fresh375 six-arrow correction/deselect/end1/nextarrow/fullbounds, named analysis/history19/settingsCDPswipe/offline5+active/error0 pass. Live image inspected, toast overlap remainsAN-050. Shared source102/lock preserved. Formatting-only ledger warning retained/corrected, finalformat green. No new dependency/fee/private data. AN-052done/evidence, records localcommit next, nextAN-050/051; physical-phone/performance/ZIP/AN-038 limits remain, goalactive.

## AN-050 — Readable recording feedback without action overlap

- Previous goal turn publishedv97/AN-052 (progress). Current clean56ad7d1/source/status/acceptance/brief/ledger/recipes inspected; codex/record-toast branch. Existing all-approval covers scoped UX, no repeat gate/fee/private records.
- Red12 dock overlap. Actual measured dock-top+16px toast variable, CSS active/nonmodal scope; visibility-gated resize and dock recreation remeasurement. Existing lifetime/role/content/layout preserved. Generatedmin updated. Screenshot uncovered obsolete dark background override with inverse ink text, contrastred2 at1.107:1; paired theme tokens restored.
- Initialplacement12(2.2m), intermediatecolor12(2.6m)/related24(2.2m) pass but final review P2 exposed notification without re-emission on history→record. New regression red2, shown-toast active DOM recalculation fixes it. Final12 passed (2.5m) and 10 passed (1.9m), all UI/app/globals/lint/format/storage success. Final375before/after and320capacity image viewed; no scoring/storage/version/worker/dependency change.
- App validation initially evaluated resize registration in utility slice withoutwindow; startup handler moved90init. Test lint browser globals qualifiedglobalThis. Errors retained and corrected, no acceptance hidden. Independent static review P2 resolved/noadditionalP1/P2, final actual output proves completion after review.
- AN-050done/evidence locally, public97 unchanged. Records/screenshots/task acceptance preserved; new AN-053 release task depends050/051, next051 label connection then approved full-release checks/publication. Real-device/VoiceOver/keyboard/INP/large storage/AN001/ZIP/AN038 remain open, goalactive.

## AN-051 — Native labels for record starting conditions

- Previous goal turn completed AN-050 locally dfa4636 (progress). Current clean source/status/acceptance/brief/history/recipes inspected, codex/record-labels branch. Existing all-approval retains scoped implementation/release authorization; no fee/private data.
- Existing visible labels lacked association; chosen native for=fFace/fArrows only, no duplicateARIA or layout/handler changes. Red6 exact named-role count0; final14 passed (13.4s), new6 in both engines320/375/900 with field/triple/single and4/3/12 arrows, names/Tab/ShiftTab/Enter/visible-choice/stored-condition/prior3sessions/active reload/error0. Related8 repeat/current-start light/dark pass.
- App/UI/lint/format succeed,375before/after exactbytes and image inspection unchanged. Read-only independent review noP1/P2, final14 output inspected. Absent guessed testfile located correctly by rg --files, no app failure inferred.
- Source diff is2for attributes, no CSS/scoring/storage/schema/version/worker/dependency changes. Docs/images/CHANGELOG/progress/tasks/history updated, AN-051done with evidence, AN-053approvedready for both050/051 fullrelease checks then publication. Public97 unchanged, localcommit next; physical-device/VoiceOver/nativepicker/INP/storage/practice/ZIP/AN038 limits remain, goalactive.

## AN-053 — v98 feedback/labels release acceptance

- Previous goal turn completed AN-051local35cc6b38 (progress). Clean source/status/acceptance/brief/ledger/recipes inspected; codex/record-feedback-release. Broad human approval continues, no repeat permission/fee/private records.
- Marker-only181ad544 aligns98 all5files; AN-050/051 runtime unchanged. Owned sandbox source104/tree/shared lock and native21/readiness98 pass. Fullcheck/lint/format success,129 passed (1.7m). Initial native caption97 despite correct98 assertion corrected/rerun; no application failure.
- Four actualSW active routes plus four clickable normal-motion/mobile banner routes v97→98 pass Chrome/WK320/375, strict readiness/cache98, history5/trend/active, stopped-origin offline/fromSW/error0. Banner routes include6-arrow correction/deselect/end1/nextarrow and genuine notification bounds16px/contrast15.128.375 publication rehearsal/settingsCDPswipe/offline succeeds, image inspected; output retained as rehearsal.
- Bounded current-state animation gate preserved; geometry-promoted layout is not performance evidence. Physical iPhone/VoiceOver/nativepicker/keyboard/INP/large storage/AN001 and ZIP/AN038 remain open. AN-053in-progress/false pending independent review, approved push/sourceCI/Pages/all21bytes/fresh375live. Goalactive.

- AN-053completed: immutable diff/evidence read-only review noP1/P2; remote dd3 ancestor, approved ordinary push to0db834550a49352e21f420af7037d4c832e4b4e6 (runtime181). Exact-sourceCI36995025215/Pages36995023628success,129 passed (2.7m). All21 deployed98bytes match; fresh375 namedselectors/6arrowcorrection/deselect/end1/next/fulltarget/genuinefeedback16px+contrast15.128/settingsCDPswipe/offlinehistory5+active/error0 success, liveimage inspected. Rehearsal preserved separately; fullacceptance/docsformat/source/native/shared lock preserved. AN-053done/evidence only now, records localcommit next. Next approvedAN-038 isolation; device/VoiceOver/INP/storage/AN001/ZIP remain open, goalactive.

## AN-038 — Applied Lighthouse13 isolated validation

- Previous goal turn completed AN-053/v98 release (progress). Clean77e404a8/source/status/acceptance/brief/ledger/recipes inspected; branchcodex/lighthouse-upgrade-validation. Human all-approval covers prior reviewed28 newnames/major scope, no repeat permission/fee/private records.
- Exact reviewed13.5.0 graph rebased root0.98 only, sourcegraph equals reviewbaseline. Fresh owned sandbox install259 ignore-scripts;43add/61remove/21change inclroot/28newnames, extract-zip absent/audit0. Sharedjunction/hiddenlock unchanged, no root/original/prior-sandbox install. Helper explicitly reportingfalse and printsLHRversion; docs minNode22.19.
- OfficialSHA checked isolatedNode22.19 executable, allinstalled engine ranges match. Actualminimum runtime fullcheck/lint/format/native and129 passed (1.8m). Existinghelper baseline success13.5.0, mobile/simulated/localblank, perf81/LCP5.1648s/observed132.121ms, runtimeError/warnings absent, browser report requestsloopback. No performance improvement/realINP claimed.
- Rawgit comparison failed because WindowsCRLF vsGitLF; index62CRLF/normalizedequal/noappdiff. Missing follow-up summary resulted. Verifier text-toGit normalized only, exactbinaries/nativebytes preserved, correctedpass. Failedlogs retained; no app or benchmark change.21v98 content/native/readiness98 pass, reportimage inspected.
- Read-only immutable review noP1/P2, finishedlogs inspected. Source2218a1b local; AN-038done with evidence/publicationstate explicit after acceptance. Publicmain0db83455/v98 unchanged; alerts13/27 remainpublic. New AN-054approvedpublish/LinuxCI/bytes/alerts then AN-055repeated cold-load diagnosis. Device/VoiceOver/keyboard/large storage/AN001 open; goalactive.

## AN-054 — Approved Lighthouse tooling publication

- Previous goal turn completed AN-038 isolation/local2218+records29979 (progress). Cleanstatus/currentbrief/ledger/acceptance/recipes inspected. Branchcodex/lighthouse-upgrade-publication; approval persists, no fee/private records.
- Prior allchecks/lint/full129/minNode22.19/baseline/audit0/review evidence reused after71 actualsource/test/dependency/config sandbox-byte comparison,21 candidate-vs-public Gitappbytes exact, shared hidden lock and ancestry verified. No root install/worker/version/runtime change. Freshdocsformat pass.
- Remote0db confirmed then approvedordinarypush to29979e261e93ffdfcdce224293283764e5641b7b. Initialactionslist empty immediately afterpush; not a failure. SourceCI/Pages/actualLinuxNode/live21bytes/alerts processing acceptance pending. AN-054in-progress/false, broadgoalactive.

- AN-054complete: sourceCI36997200642/Pages36997199129 success at29979, actualUbuntuLinuxNode22.23.3/cleaninstall0/fullchecks/lint/format/129 passed (2.8m). All21live98assets and3changedtoolfiles byte-equal. Fresh GitHubopen0 and ZIP13/27fixed_at10:45:08Z/null dismissal; no dismiss mutation. Current appbytes/scoring/storage/cache unchanged, no version bump/fee/private records/root install. Fullrecords/tasks done with evidence, existingacceptance preserved. LinuxCI did notrunLHbenchmark, Windowsminimum proof separate. NextAN-055same-tool repeatedcoldload/criticalpath; real-device/INP/storage/AN001 remain open, goalactive.

## AN-055 — Repeated cold-start diagnosis

- Previous goal turn completed AN-054 publication (progress). Clean691f1cd7/current source/status/acceptance/brief/ledger/recipes inspected; codex/cold-start-diagnosis. Existing all-approval persists, no repeat permission/fee/private data. Archery Note/diagnose/debug/review/verification skills used. One diagnostic task; app implementation stays for AN-056.
- Owned Lighthouse13.5/officialisolatedNode22.19/Chrome149, fresh blank mobile onboarding, reportingfalse, loopback HTTP1/no-store. Originalhelper3 same-source/settings repeats score81/modeledLCP5167.908–5178.131ms/median5173.879, unthrottledobserved116–118/median117ms. Ranked transport/payload/CPU hypotheses before probes. No simultaneous benchmark/test load.
- Controlledraw/gzip/compact3each allCLI0: gzipJStransfer199339→148452; scriptbodygzip195931→145044, saving50887bytes/25.97%; prototype strips comments/whitespace with token/linebreak/name preservation and14ASTequal, globals/scriptcount/order retained. Source21/textGitCRLFnormalized/binaryexact/sharedhiddenlock unchanged. Public3sample headersalreadygzip; raw→gzip cannot be called a new public improvement.
- Modelgzip→compact median2585.338→2136.669ms (448.669ms prediction); unthrottled107→108ms no demonstratedgain. ActualDevToolsblocked6 median3046.423→2954.351 (92.072ms); read-onlyreview raised fixedorder/hash limits, noP1/P2. Followupinterleaved6 terminal0, exact21variant hashes: pairs109.508/102.269/98.489ms; medians3048.942→2950.453. Gzipalwaysfirst/n3/host effects remain, no realphone/public/INP guarantee. TBTmixed, no CPU responsiveness claim.
- 14defer scripts lead to90init render/onboardingparagraph; network-tree insight excluding them is not complete dependency proof. AggregateCPUcategory totals not firstLCPisolated; no CPUdominance inference. All24reports/LHversion/settings/host/scriptrequests/errorswarnings/prototype AST/size/hash verified; rawlogs/reportcopies/helpers kept ignored inartifacts/cold-start. Diagnostics doc includes exact terminaloutputs and officialthrottling reference.
- Tracked changes diagnosticdoc/progress/tasks/ledger only, no source/cache/dependency install/version/push. NextAN-056 maintainable deterministiccompactdistributionJS with editableoriginals/name/order preservation, generated-integrity and actualdistribution app/update/offline/mobile syntheticregression before adoption; no prototype shipment assumed. PhysicaliPhone/VoiceOver/INP/large storage/AN001 remain open, broadgoalactive. Finalformat/review/recordaudit and taskdone evidence follow after inspection.

- Final independent read-only review: no concreteP1/P2, interleaved/hash followup supports nextcandidate; fixedpairorder/n3/public/AST limits correctly retained. Diagnostic verifier success for24reports/21hashes/14ASTs/sharedlock; docs format output `All matched files use Prettier code style!`. AN-055done with nonempty evidence; AN-056open, all55existing IDs/acceptance preserved. Final record audit/format/diff and localcommit follow, no push this diagnostic run.

- Finalrecordaudit success: only4 diagnostic records changed,21app input hashes/sharedlock unchanged, all55old taskcontracts/content retained except055status/evidence. Tasks-only formatter had condensed old dependency arrays; restored original formatting outside055/056 beforecommit. Loopback8772/8773 have no listener, all4matrix handles terminal0. No application regression rerun for docs-only change; final formatting/diff checks pass, local diagnostic commit follows.

## AN-056 — Actual compact distribution implementation

- Previous goal turn AN-055 diagnosis was progress. Clean322743c4/source/status/acceptance/brief/ledger/recipes inspected; codex/compact-distribution-js. Human allapproval continues, no repeat permission/fee/private data. App/brainstorming/plan/TDD/review/verification applied. Guessed absent readpaths corrected via inventory; no app failure inferred.
- Ownednewcompact-js sandbox only268install8s, Terser5.51.2devpin/9newlockpaths/nooldentrychangeexceptroot/audit0. Sharedjunction/hiddenlock preserved; isolatedNode22.19, noOS/PATH install. compressfalse/manglefalse/classic/ecma2020/licensecomments; same14paths/globals/order, editableoriginals/no scoring/schema/worker/version change. Distributionserver explicitmode/forcedCI no reusedsource server, CItestsactualoutput.
- RedcopyJSfails; initialstructuralgreens exposeprintershorthand/templateescaping/sole-returnarrows. Inspectedprinter, ecma2020 retains shorthand, explicitcanonical normalization ignoresliteralspelling/untaggedraw only andsole-returnarrow syntax, keeps taggedraw/name structure; VMfixtures exerciseASI/sharedlexical/regex/template/returns. Final14/regen/source/name/order, gzip195931→138825 (57106bytes/29.15%). Earlierlintquoteescape corrected, failedcontextpatch no edit; logs retained. sourcecommitd63904dd93dc1e671c42f2cffe05f644d7973331.
- Wholecheck/lint/format andactualdist129(1.8m) success. Four normalmobileChrome/WK320/375 realworker test-only98→99 markerfixture confirmsbanner/cache/history5/trend/subtotal19/6矢correction/end/next/focus/stoppedoriginofflineactive1/errors0. Interrupted7881latermissing, complete4output/resultrows/noNodeprocess inspected, no restart/no falseexitclaim.
- First review unavailable dueusagelimit/no purchase; retryread-onlysuccess noP1P2 inprinter/integration, but identified olddistposeasset omission forpublicpipeline. Missingassetred retained. Added4existingassetsunchangedcopy/bytechecks/HTTP200/MIME/SHA/blankstartupnoPoseRequests. Finalwholecheck/lint/format andactualdist130 passed (1.8m), terminal34298exit0. Followupreview noadditionalP1P2, camera/GPU/inference notproven. sourcefix912ac284.21corebytes identical to priorupdate/perf,25assets nowpresent (metadata separate).
- Exactinputhash6actualTerserDevToolsinterleaved coldCLI0 (149Chrome/LH13.5/Node22.19), no concurrenttests. OriginalLCP3049.344/3066.327/3072.658 vs2920.949/2921.299/2922.710ms min/median/max; groupdiff145.028/pairs128.045/151.709/143.617. BothCLS0/TBTvariable; n3/originalfirst/HTTP1/hostlimits, no realphone/public/INP/fixedmagnitude guarantee ornewmodelprediction. Verifier6reports/4updates/21capturebytes/25assets/lock/source-sandboxmatch;375analysisPNGbyteidentical/viewed.
- ReadonlyPagesAPI legacy/mainroot: AN-057 mustpublishgeneratedartifactwithcheckedworkflow/config andall25liveasset verification, notsimplypushbuildcode. No versionbump/push/externalsettingwrite inthissmalltask. AN-056done/evidence,56existingtaskacceptance preserved/new057open; records/CHANGELOG/progress/tasks/history plusignoredartifacts updated. Finalformat/audit/localcommit follows. Device/INP/camera/largehistory/AN001 open, goalactive.

## AN-057 — Compact distribution Pages publication

- Previous goal turn AN-056 implemented/validated compact distribution (progress). One release task; current source6ea08744/source status/brief/acceptance/recipes inspected. Standing human all-approval covers scoped publication/configuration; no fee/private data.
- Version:bump aligned99 in five files, SW cache number only. Existing CI now uploads checked dist/native25appassets+readiness and deploys with needs:validate/main-only/OIDC/environment/serialization. Review noP1P2. Full local check/lint/format/currentactual130 passed (1.7m), actualworker98→99 Chrome/WK320/375 four touch/normalmotion cases pass correction/end/next/5synthetic sessions/active1/stopped-origin offline/errors0. Candidate25 hashes/sharedhiddenlock unchanged.
- Remote29979 ancestry verified, Pageslegacy→workflow HTTPS/domain unchanged, approvedordinarypush6ea main. ExactsourceCI37131360394 running; heldpublic98freshprofile ready for actual99 update. Publicacceptance pending; taskin-progress/false, progress current, no repeated approval. Next inspect Linuxuploadedartifact/all25livebytes/heldupdate/fresh375 settingsswipe/offline; realiPhone/INP not claimed.

- Publication succeeded at6ea/CI37131360394 validate+deploy, actualUbuntuNode22.23.3/cleaninstall0/checks/lint/format/130 passed (2.7m). DownloadedactualLinuxartifact11276573236,26regularfiles safepath; all25livebytes exact. Linuxgzip195178→138825(28.87%) separatefromWindows29.15%. Freshpublic375 settingsCDPtouchswipe/pinchscale unchanged/group19/filterfocus/6correction/end/next/5synthetic histories/active1/networkofflinefromSW/errors0 passed/screenshotsinspected.
- Requiredheldpublic98→99 failed afterbanner/appv atAPP99 timeout30s. Originalcontextfinallyclosed beforestatecapture, not recovered; preservefailure, no data-loss evidence but postupdatechecksnotreached. Read-onlyfollowupreview says overallacceptancehold, not infer cache cause fromuncapturedoriginalprofile. Separate sameURL maxage600 repro showedAPP98/activatedworker99/controller/cache99code98; changingonlyHTTPcacheDisabled reached99. Diagnostic successnotnormalacceptance; no-storelocal4cases lackedwarmHTTPcache. HelperdiagnosticSyntaxError corrected beforeconfirmedprobe, no appchange.
- AN057 staysin-progress/false, newboundedAN058 normalcache regression/assetfreshness correction/nextalignedversion release acceptance. No additionalruntime/dependency/workeractivation edit or push after6ea; finalrecords/format/sourcecontracts/sharedlock audit/localcommit only. Originalpublicfailure remainsfailed; realdevice/INP unverified, broadgoalactive/no repeatpermission.

## AN-058 — Warm HTTP cache update correction

- Previousgoalturn AN057 publication/failed update diagnosis was progress. Clean d201/currentbrief/acceptance/skills/source inspected; one corrective task; standing humanallapproval/no repeatpermission/fee/private data. Plan docs/codex/warm-cache-update.md; TDD realHTTP600 fixture red expected99/got98 then green100.
- Source5d6e16b generatedHTML14script+CSS releasequery andcanonicalworker precache Requestreload; originalsource/global/order andactivationflags/pose/scoring/schema/deptree preserved, markers100 aligned via version:bump. Checkall/lint/format/actualdist131 passed (1.8m); testglobals lint fixed onlydeclarations. Actual98→1004 strict warm600 cases14cachebytes/5syntheticrecords/6correction/end/next/active1/stoppedorigin offline/errors0 pass.
- Actual99Linuxartifact→1004 functional cases confirm first-document15loadedbody/cachedURL+14canonical bytes, ordinaryrecording/saving, first-document15offlineassetafteroriginstop andthen firstoffline reloadAPP100/data/finalactivated/controlleridentity. OldstrictWK15/60 initialstate fails retained; no browserbug/initialstrict success claimed. Read-onlyreview noP1P2 supports scopedpublication withcaveat. Owned helper closure/observerUTF8 failures preserved thenresolved; publicContentTypeUTF8 confirmed, finalbodyobserveravailable15allcases.
- Initialheldpublic99profile expired45min waitingunpublished100/neverclickedupdate, terminalnotactualupdatefailure. New separatelyidentified normalcache warmedpublic99 profile startedbeforepublication15oldassethashes exact; elapsed/headers saved, failureskeepcontext/state. Remote6ea ancestry/source25bytes/sharedlock verified; approvedordinarypush5d6 main, exactsourceCI37157320925running. Publicupdate/actualLinuxartifact25parity/fresh375 pending, AN057/058false untilproof.

- Published100 exact5d6/CI37157320925 success UbuntuNode22.23.3/cleaninstall0/allchecks/lint/format/131 passed (2.6m); actualLinuxartifact11285924613 all25publicbytes exact,14prebuiltcandidateJS alsoLinuxbyteequal. Freshpublic375 swipe/pinch/filterfocus/6correction/end/next/5syntheticrecords+active1/browserofflinefromSW/errors0 pass/screenshots kept.
- Heldwarmedpublic99 realbanner firstclick APP100/activated100worker-controller/cache100 succeeded, then verifier waited30s fornot-yet-downloadedlocalLinuxartifact andfinallyclosedcontext. Canonical/postupdatepractice/correction/offline not reached; fulltransition NOT passed, no APPupdatefailure/data-loss assertion. Rawfailure retained. Repairedownedfuturehelper removeslatefiledependency, comparesprebuilthashes andpersistsimmediatepractice/cacheproof; onlysyntax/current14Linuxmatch verified, no fakeprofile recovery/livepass.
- OverallAN057/058 stillfalse, newAN059 bounded realheldpublic100→nextalignedrelease/completeimmediatecode+practice/canonicalhash+UI/offline thenLinux25parity; all failurestages mustkeeporiginalcontext/state. Past98→99 failure andinitialWKstrict uncertainty retained. After5d6 onlydocs/progress/tasks/CHANGELOG changed, no furtherpush/fee/private data/runtimechange. Finalformat/contracts/sharedlockaudit/localrecordscommit; goalactive.

## AN-059 — 実公開保持profileの更新受入

- Previous AN058 corrective publication/evidence was progress. Clean0a9/source/status/brief/acceptance/recipes inspected, standing allapproval/no fee/private data. One bounded verification/release task; sourcef8c9d503 all5 markers101 only, no app logic/schema/activation/dependency change.
- Owned driver stages all candidate25/14hash/dependencies beforepush, allstage outercatch captures URL/worker/cache/bodyhash/practice andholds original context until explicitabort. Reviewer P2 eventPromiseunhandled risk fixed immediatecatch/resultthrow; warm/body injections retained live100/101 profiles andsnapshots thenexplicitabort, terminal1 notsuccess. Firstreadiness predicate acceptedOLD100controller thenkeys100+101 failure, correctedgeneration predicate; freshShellquote/modulepath failures preserved/fixed withoutappchanges.
- checkall first/retry EBUSY oldownedUItemporary locks, absoluteownedpathsverified/dirretired; cleancheckall/lint/format0, actualdist131 passed (1.9m). Git/source/sandbox323/25frozenhash/version-onlylock/sharedhiddenlockmatch. ActualLinux100→101 normal600 scopedrehearsal fullfirstdoc15/canonical14/practice5/correction/end/next/settingsswipe/historypinch/offlineactive1/error0 succeeds. Finalread-onlyreview noadditionalP1P2, scopedpublication allowed.
- Known P2 TARGET two-finger probe zoomunchanged butextraarrow afterdebouncedsave/offlinereload cur2/expected1. Failure/contextheld+inspection/abort preserved; down secondpointer replacesdrag. Noappfixthisrun, AN060next; historypinchsuccess nottargetguardproof.
- Remote5d6 ancestor/PagesworkflowHTTPS checked; heldfreshrealpublic100 warm15hash/maxage600Age<=2, prebuiltcandidate ready; ordinaryapprovedpushf8c9. SourceCI37159445088 validate/deploy success UbuntuNode22.23.3/clean npmci0/allchecks/lint/format/131 passed (2.7m). Actualheld100→101 firstbanner update264728ms, actualnative15body+canonical14cache101only/activatedidentity/practice5exact immediatepersistence then6correction/end/next/filterfocus/group19/settingsCDPtouchswipe/historyscale/networkoffline+fromSWreload histories5/completed6/active1/allpracticeunchanged/pageerror0, terminal0.
- ActualLinuxartifact11287052421 safe26regularfiles; all25publicbytes andsaved15firstdoc/14cachehashes exact, terminal0. Freshpublic375 sameprimaryoperations/swipe/historyscale/offline/error0, terminal0 andactivePNGviewed. Sources app unchanged afterf8c9; records only. AN057/058 combinedcorrectiveacceptance+AN059 done; originaloldfailedprofilesunrecovered/initialWKstrict retained, notretroactivelysuccess. NextAN060multitouchinputguard; device/INP/pose/largehistory/AN001 open, goalactive.

## AN-060 — Target multitouch input protection

- Previous run AN059 accepted public101 update (progress). One scoped task under standing all-approval; no fees/private data. Plan59dabb4, sourced668965470070262c239e58752ed461fbd5e6d44, local red expected0/got1 then native focused8passed, generated139passed, checkall/lint/format pass. Target-input closure only: second finger cancels gesture/timer/rAF/lens, temporary touch guards block until all released; single tap/drag/fine/cancel/recovery and score circle contract retained. No schema/dependency/activation/UI rewrite. Markers102 aligned.
- source d668965470070262c239e58752ed461fbd5e6d44; CI37161897520 validate/deploy success, actual Linux github-pages artifact11288286391, all25 public bytes/held first-document15/canonical14 match. Owned local check:all/lint/format success, focused native regression red expected0/got1 then 8 passed (27.7s), generated139 passed (1.7m). Actual held public101→102 realbanner within 424855ms normal HTTPcache600, first-document102/cache102only/practice5 exact, native target multitouch partial/all-end no arrow, single tap recovery/undo, 6-arrow correction/end/next/settings CDPswipe/history scale unchanged/browser offline SWreload/history5/active1/errors0. Fresh public375 same guard/record/offline success. Chrome native and WebKit synthetic multitouch+native single tap at320/375; WebKit actual-origin-stop offline succeeds, setOffline internal error on both101/102 retained. Scoring/schema/dependency graph/activation flags unchanged. docs/codex/multitouch-input.md; artifacts/release-v102. Physical iPhone multitouch/VoiceOver/INP not verified.
- Exact Linux CI outputs retained. Old harness/setup failures and WK offline/constructor limitations remain raw; original failed public98/99 profiles not recovered. Source/candidate/sharedlock unchanged after tests; notes-only finish. Task060 done with evidence, all existing acceptance text retained. Next bounded public phone-flow UX audit; physical-device/VoiceOver/INP limits remain, broad goal active.

## AN-061 — Current public record-flow UX audit

- Previous AN060 public102 fix accepted (progress). Clean1c4/current brief/status/acceptance/design language inspected. One audit task under standing all-approval. Product-design audit/preflight missing saved context, IAB fresh owned tab (initial onboarding) with synthetic demo only; no private data/fees.
- Actual public102 d668/source/version verified. Same-run10 accepted JPEGs:375 entry/start/record/select/nudge/3-arrow end/finish/history4-21;320 select nudge geometric proof upper arrow623.45 vs dock601.33, all pad buttons below dock top. Current refreshActive source explains no entry reveal; former139pass not used as proof for this problem. Copies/hash retained in artifacts/ux-flow-v102/evidence.json and tracked docs/screenshots/ux-flow-v102.
- Audit report includes every step health/strength/risk/limits, next bounded AN062 selection-only pad visibility; permanent relocation/metadata collapse considered but less suitable. No app/runtime/scoring/schema/dependency/version/release edit. Browser tab closed, viewport reset. Native phone/dark/VoiceOver/offline/INP not verified here; earlier failure histories retained. Notes-only formatter/task/source verification follows; task061 done with concrete evidence, all old acceptances retained. Goal active.

## AN-062 — Reveal correction pad at arrow selection

- Previous run AN061 public UX audit identified dock-hidden pad (progress). One scoped task under standing all-approval; no fees/private data. Plancee6006, first source244c263 retained with toast occlusion, final sourcee3f1e2e4ac5e1e80a1a8a137f1010b74074c6a20 adds visible-toast clearance without changing feedback. Chip handler alone reveals measured pad; normal nudge/tag/number scroll remains stable. Deselect/end target return retained; no scoring/schema/dependency/activation rewrite. Markers103 aligned.
- source e3f1e2e4ac5e1e80a1a8a137f1010b74074c6a20; CI37164343275 validate/deploy success, actual Linux github-pages artifact11288562755, all25 public bytes/held first-document15/canonical14 match. Owned check:all/lint/format success; second-selection regression red and visible-toast overlap red retained, final focused8 passed (1.2m), generated 147 passed (2.0m); Linux 147 passed (3.3m). Chrome/WebKit native single-touch320/375 correction pad five buttons visible above dock/toast with no manual scroll, 3 nudges preserve scroll and score circle, deselect restores target, normal debounced save completes; correction/end/next/offline retains3 histories/end6/active1/errors0. Actual held public102→103 realbanner within 292782ms normalHTTPcache600, initialAPP103/cache103only/practice5exact, native multitouch protection, correction entry/end/next/settings touch-swipe/browser offline SWreload/history5/end6/active1/errors0. Fresh public375 same entry/record/offline success. Matched375 before/after images retained. Scoring/storage schema/dependency graph/SW activation unchanged. docs/codex/correction-entry.md; artifacts/release-v103. WebKit multitouch synthetic; real iPhone/keyboard/VoiceOver/INP and all animation frames unverified.
- Actual 375 matched before/after/public images tracked in docs/screenshots/correction-entry-v103. All raw reds/setup/probe failures retained and explained in docs/codex/correction-entry.md. Final mobile/rehearsal/full suite terminal0; exact Linux CI and public update proofs separate. Tasks/progress/ledger updated only after public acceptance; existing62 acceptance strings preserved. Next narrow correction-button AX naming check; physical phone and performance limits remain, broad goal active.

## AN-063 — Name correction controls

- Previous AN062 public103 correction-pad reveal accepted (progress). One scoped improvement from AN061 current AX risk under standing all-approval; no fees/private data. Plan1382689, source88b33445cfdcd99f54db6fd390ef32b8ee75ffd9. Five symbolic/unnamed controls become a named native group and buttons; visuals/handlers/scoring/scroll/storage/activation unchanged. Old runtime AX/red2 failed preserved, focused2 passed5.9s, final generated/Linux149 and whole release checked.
- source 88b33445cfdcd99f54db6fd390ef32b8ee75ffd9; CI37186782681 validate/deploy success, actual Linux artifact11297261198, all25 public assets and saved held first-document15/canonical14 match. Owned check:all/lint/format success; raw AX old symbolic directions/unnamed delete and named group red2 failed retained, focused2 passed (5.9s), final generated 149 passed (2.0m), Linux 149 passed (3.2m). Named group/five controls in native Chrome/WebKit320/375 AX; keyboard Enter/Space checks direction vectors/score/other-arrow retention/selected deletion/save/reload on320/375. Pad geometry/native touch/scroll retained; six-arrow correction/end/next/offline/history3/active1/errors0. Actual held public103→104 normalcache600 realbanner in 287551ms, firstAPP104/cache104only/practice5 exact, settings touch swipe/target native pinch guard/offline/history5/end6/active1/errors0; fresh public375 same operation success. Markup only names/group/type; scoring/schema/dependency graph/SW activation/visual arrangement unchanged. docs/codex/correction-control-names.md; artifacts/release-v104. Real iPhone/VoiceOver/Tab order/intermediate keyboard-save/performance unverified; WK multitouch synthetic and offline via actual origin stop.
- 375 before/after/public images and actual AX retained in docs/screenshots/correction-names-v104 and docs/codex/correction-control-names.md. Direct keyboard focus is not Tab/VoiceOver proof; roundtrip coordinates do not prove every intermediate keyboard save. Native3nudge actual save/offline covers changed storage. All old failure histories retained. Records written only after actual public acceptance, all63 acceptance strings and prior62 tasks retained. Next narrow result-sheet information-order audit; broad goal active.

## AN-064 — Public result-sheet information-order audit

- Previous AN063 public104 named controls accepted (progress). One audit task under standing all-approval; no fees/private data. Owned IAB tab with prior owned synthetic practice only, observed all14 DOMscript tags104. Added2 arrows to owned1, confirmed3/30, finished, history5/24, reopened same latest result.
- Six accepted same-run JPEGs375/320 saved/viewed and copied byte-identically to docs/screenshots/result-flow-v104. Finish decision182.78–335.07 before stats345.07/comparison419.07; history stats208.29/comparison282.29. At320 comparison499.79–662.19 vs viewport568, zero sheet scroll. Existing openSummary/histDetailSheet order agrees. CSS logical dimensions differ from IAB365x790/310x550 saved pixels; disclosed.
- docs/codex/result-sheet-ux-audit.md records every step strengths/risks/limits. Selected AN065 result/comparison before retained site judgement, alternatives/4gates stated. No runtime/version/scoring/schema/dependency/release change. Product Design preflight missing saved context; used current target/source. Tab closed/viewport reset; synthetic data retained, no reset/delete. Native phone/dark/VoiceOver/keyboard/offline/INP/physics not audited. Notes-only format/source/task checks follow; old63 tasks/acceptances preserved, goal active.

## AN-065 — Results before sight judgement

- AN064 accepted actual public104 audit selected one approved task; plan2242cb6, source052d1358cf1a8cb3e8ff2e469353d585aa76fbbf. Existing summaryDecisionHtml call moved after statbar/today/gam/roundGroup before plot, no other behavioral calculation/conditions/storage/handler/CSS changes. Old7 red ordering failures retained, new7 green and final156. Read-only review no P1/P2.
- source 052d1358cf1a8cb3e8ff2e469353d585aa76fbbf; CI37189600851 validate/deploy success, actual Linux artifact11297768814, all25 public assets and actual held first-document15/canonical14 match. Owned check:all/lint/format success, ordering red7 failed then green7 passed (8.0s); final generated 156 passed (2.0m), Linux 156 passed (3.2m). 320/375 light/dark order/stat visibility, first/gam-round/edit branches, plot/close/store/reload retained. Native Chrome/WebKit320/375 correction/end/next/offline checkpoint3histories/end6/cur1 then native finish7 arrows, results before decision, close/swipe, SWreload4histories/active null, other records exact/errors0. Actual held public104→105 normalcache600 banner in 301607ms, firstAPP105/cache105only/practice5 exact, recording/settings swipe/offline checkpoint5histories/end6/cur1, then native7-arrow finish/result/summary swipe/SWreload6histories/active null/old5 exact/errors0; fresh public375 same success. Held/fresh probes explicitly use native Escape before native navigation; held starts focused anDist in analysis, fresh starts record with no focused control; four original local rehearsal touch/no-click failures retained and explicitly aborted after snapshot/liveness review, NOT recovered. Fresh minimal4 select/focus controls all click; complex-path suppression cause unresolved, no source fix claimed. Template call position only; conditions/calculations/scoring/storage schema/dependency graph/SW activation unchanged. docs/codex/summary-order.md; artifacts/release-v105. WK multitouch synthetic/origin-stop offline; physical iPhone/VoiceOver/INP/all motion frames unverified.
- Nine matched320/375 light/dark and realpublic375 screenshots retained in docs/screenshots/summary-order-v105. Offline checkpoints3/5 history+active7 are distinct from subsequent finished4/6 history+active null. Actual104→105 update first5practice exact before further UI.
- Four original local rehearsal missing-click contexts preserved then explicitly aborted after snapshot/liveness, not recovered. Escape-completed native nav/finish rehearsal and actualpublic path accepted, minimalfresh4 select/focus all pass so cause unresolved. Staging UTF8 and absent70m setup errors retained separately. Notes only after public success, prior64 tasks/all65 acceptances preserved. Next narrow complex touch-input diagnosis; broad goal active.

## AN-066 — Native touch harness fling diagnosis

- AN065 was accepted progress. Standing all-approval/no fees/private data, one diagnostic task. Plan83d7f836; fixed actual104/105 assets and owned synthetic profiles. Reproduced original full update/filters/history pinch/correction/settings swipe/offline reload/focus/select/record-tab/finish path without Escape. Correct enabled finish receives unprevented pointer/touch but no click, storage unchanged; preserved original context. Shift plus second tap later finishes same new original context: old5 exact/new7/6histories/active null, then explicit abort. Second-tap-alone bare control also succeeds, so Shift is not uniquely causal. Prior AN065 four aborted profiles remain distinct/unrecovered.
- One-variable controls: raw settings swipe alone fails on104/105; mouse close succeeds; omitting settings swipe from full path succeeds; omitting last select or target pinch still fails. Exact current handler in small HTML reproduces; no-detach still fails/empty attach-detach succeeds; paced40ms moves/dwell200ms succeed. Original Chromium149 trace shows GestureFlingStart/Cancel/FilterTapSuppression, paced none. Timing down→up original117.9ms/paced248.8/dwell309.5; not a1ms gesture. raf/capture/dismiss prototypes discarded, no runtime changes. Source33d83fbb mechanism supports classification; trace proves149 observation.
- source06e27752a79ec28841dc5a4f03f0672b3dfb34a6 changes only tests/e2e/native-touch.js and modal-swipe-followup.spec.js. CDP native touch synthesizeScrollGesture110px/800pxs/preventFling true actually closes sheet, does not invoke app handler.320/375 tests require exactly first next touchscreen finish without key/mouse/retry; fixture7 coordinates/scores/old3 exact/active null/native close/reload4/errors0. Red2 then green5(4.9s). Full original104→105 local path with only settings input changed passes with no Escape: first15body/canonical14/practice5exact/native recording6+1/targetguard/offline/focus-select/mouse record-tab/native firstfinish7/resultfirst/summaryswipe/SWreload6histories/active null/old5exact/errors0. Public:false, not a new public held-update proof or old-context recovery.
- Ownedcheckall/lint/format succeed. First whole E2E1failed/157passed(2.0m), existing diagnostic formStart absent/empty analysis; check:distribution had rebuilt same dist concurrently. Preserved raw failure/error-context, sequential E2E158passed(2.0m). Concurrent build cause not independently proven. Read-only reviewer noP1/P2. CI37192326992 validate/deploy success, Linux158passed(3.4m); actual artifact11299646439 safely extracted26regularfiles; currentLinux/public/previous accepted105 all25appbytes exact. Local25 LF-normalized match,14 compactJS exact; initial byte mismatch is CRLF/LF only. App/scoring/schema/SW activation/dependencies/markers105/shared hiddenlock unchanged.
- docs/codex/touch-click-diagnosis.md explains source/experiments/failures/limits; two viewed375 images copied byte-identically to docs/screenshots/touch-click-v105, show harness change only. Notes/task completion after actual CI/public parity. All66 acceptance strings/prior65 rows retained. New tests Chromium/reduced-motion only; physical iPhone fastswipe/VoiceOver/Tab/INP, old public98→99/99→100 failures/WK offline-lifecycle remain unverified/unresolved. Next narrow public initial-record-guide audit320/375; broad goal active.

## AN-067 — Public first-record-guide flow audit

- Previous AN066 completed source/CI/public proof was progress. Cleanfc300675 inspected with acceptance/brief/ledger/recipes/current source; one audit under standing all-approval/no fees/private data. Product Design preflight no saved context; current product and code ground audit. Old docs/ui-design-language.md reference absent; inventory found/read docs/design/ui-design-language.md. No runtime change inferred from missing document.
- Owned IAB existing synthetic profile with first guide still shown, not fresh welcome onboarding. Public DOM14scripts?v105.22 same-run JPEGs saved, read back/displayed/visually inspected and byte-identical copy to docs/screenshots/first-guide-v105. Logical375x812/320x568, encoded365x790/310x550, disclosed.375 start/guide/input10+X+X/correction-right/selection-release/confirm3/30/finish;320 normal condition-start/guide/manual-scroll/input10/correction-up/selection-release/partialconfirm1/10/finish. Reload history7/28 display list exact, not DB-all-field or offline proof. Errorlog fetch empty, not complete runtime compliance. No delete/reset/guide-dismiss; tabclosed/viewportreset, synthetic records retained.
- Primary finding: normal320 condition-start retainedscroll416.67, targetSVGtop-91.33,height204.48, upper half offscreen. Manual scroll restores input, NOT an app fix. Frame05 Home0 and frame04 resize-preservedscroll are separate diagnostic states; actualstartframe15 is selected evidence. fStart saves/renders but no explicit start target positioning; existing revealActiveTarget measures target/dock and serves confirm/selection-release. Next narrow task observes start scroll boundaries/red controls before choosing helper at new-start entries, preserves resume/view/meta scroll.375 screenshot full target visible; not all viewport/motion guarantee.
- Secondary findings: guide says session finish vs visible終了, omits selection-release/partial confirmation;320 adjustedframe19 lower pad overlap (motion/focus/scroll not isolated); one-arrow summary marks RMS0.8→0.0 as improvement (display trust issue, not incorrect math claim). NativeAXchipcheckbox vs actualDOMbutton caused one no-match; fresh DOM confirmed unchanged state and realbutton worked, not app regression. Full report docs/codex/first-record-guide-audit.md contains all22 numbered captures/health/UX-accessibility risks/limits and4product gates. Current source/scoring/storage/version/dependencies/SW activation unchanged; all67 acceptance/prior66 rows retained. Owned format:check All matched files use Prettier code style, verify-audit.py passes67acceptance/prior66rows/22JPEG-copy-embeds/geometry/history/cleanup/runtime/sharedlock proof; no new app suite or deployment. Realphone/VoiceOver/longpress/INP/old WK-public failures unresolved, goal active.

## AN-068 — New-record target positioning

- Cleanf5cb0a5f inspected, standing all-approval/no fees/private data, one small runtime task. Native320 current-start capture/bubble scroll417 and final target-92 proves inherited scroll at start boundary. Initial fixture-read null2 retained; corrected red2failed/10passed(33.2s). Existing helper alone intermediate1failed/19passed(1.5m): card itemReveal8px shifts measured8→final0. New-start-only viewEnter removal before render and revealActiveTarget after render in fStart/onboarding-start (repeat delegates fStart), exactly4runtime lines. No scoring/schema/dependency graph/SW activation changes. Final12passed(33.4s), all three entries320/375 normal/reduce native first arrow/no recovery scroll/old sessions/reload active exact. Existing tab/meta/correction/end/round checks retained.
- Source/main74f1a22d641d91a76ca3c22eb955f12df581637b/v106. Ownedcheckall/lint/format green, generated170passed(2.1m), generated WebKit12passed(32.6s), CI37220268127 validate/deploy success/Linux170passed(3.4m), artifact11309998454. ActualLinux/public25 bytes exact, original held first-document15/canonical14 also match. Read-only review noP1P2; frame/physical-phone limitations explicit. Six saved/original-size-displayed/viewed images byte-identical docs/screenshots/record-start-v106 copies;375 baseline/fix preview before bump and both fullyvisible, public320 input-before/offline-after.
- Actualpublic105 native1/old3, activeupdate block/nativefinish4; warm15normal600/Age3, click325784ms<fresh597000ms. Original unguarded predicate reads APP_VER during new document load: ReferenceError and one error retained, original process/state held. Owned Node inspector recovers existing Page plus original response/error references, same appv URL/IDs/context; no reset/recreate.106/cacheonly/old4exact/first15/canonical14 validated. Same context320 current-start targetfull/only one native center tap; immediate persisted0 assertion before debounce fails, subsequent memory1/stored1 read then continuation (no retry tap) offlineSWreload old4+active1 exact, no additional pageerrors. Original errors remains one, not error-free claim. Closed original browser/context after proof; original exit1 retained. Two earlier local harness mistakes (active blocks banner/nonexistent summaryPlot though actual native finish saved4) retained and explicitly aborted; corrected local update successful. One shell freshness regex escaping mistake replaced by fixture script, freshness proved.
- docs/codex/record-start-viewport.md, artifacts/record-start-v106 contains all red/intermediate/green/check/CI/actual update/parity/freshness/recovery/error/abort proof. Prior67 task objects/all68acceptance unchanged; sharedhiddenlock16F9BA6219DA31278CED98C0C742013B4A5AAEA63059E4702E86756702A23309. Completion task/evidence updated only after public acceptance. Next narrow guide labels/selection-release/partial-end copy; AN067 correction-bottom/RMS display candidates separate. PhysicaliPhone/VoiceOver/INP/WKoffline/oldpublic failed profiles unverified/unrecovered; broad goal active.

## AN-069 — First guide matches actual controls

- PreviousAN068 is verified progress. Clean5daf588a/currentmain74f1a22d inspected with current source, acceptance, durablebrief/ledger/roadmap/conventions, standingall-approval/no fees/private data. brainstorming + writing-plans short design4c51f02 considers3approaches/4product gates; existingdetails guide selected. Runtimeonly4guide span texts: score below target for selection, deselect return, partialend allowed, visiblefinish label終了. Removed false held-npad claim (onclick only); actual precision400ms/0.25/loupe retained. No new literal test or contrived red for prose; handlers/style/scoring/schema/deps unchanged.
- Before8/after8 ownedgenerated106320/375 light/dark3/6 nativeflows: full initialtarget/guide no overflow/arrow/score select/right nudge/deselect/partial1confirm/dismiss/reload/finish/nextstart/reload, old3 and correctedcoordinates exact/errors0.32 actualtop/bottom frames saved;8 representative guideimages viewedoriginal/copies exact, not full32 visualinspection.375guide292.5156unchanged,320309.9063→327.2969. Two actualpublic320 input-before/offline-after images viewed/copyexact, total10; publicguide belowfold not fullguide display claim.
- Source/main4eeecf634e9fae977f112685d6bb7f803783518a/v107. Ownedcheckall/lint/format green, generated170passed(2.1m), CI37222538203 validate/deploy success/Linux170passed(3.2m), actualartifact11310289226. Public/actualLinux25 byteexact; heldfirst15/canonical14 match. Readonlyreview noP1P2.
- Real original public106→107 context: native1/old3/update blocked/nativefinish4 exact, normal600warm15/CDNfreshness assertion/publication288314ms/updatecheckpoint292527ms. Guarded verification APP_VER predicate/pollstorage; no application update/storage/activation changes.107/cacheonly/practice4 exact/15firstbody/14canonical, 320start fulltarget/first nativecenter tap once/offlineSWreload old4+active1 exact/errors0. Correct localrehearsal same passes. No failure/recreatedcontext/retrytap this run; completedbrowser/context closed. AN068 failure/context recovery kept distinct.
- docs/codex/first-guide-copy.md, artifacts/first-guide-v107 full commands/DOM/geometry/real images/update/parity. Existing68 task objects/all69acceptance preserved; matching AN069 completion/evidence afteractualpublicproof. Sharedhiddenlock16F9BA6219DA31278CED98C0C742013B4A5AAEA63059E4702E86756702A23309; source exact four text bodies + alignedmarker107 only. Next narrow few-arrow RMS improvement diagnosis (count/condition/confidence), not math/scoring change assumed. Prior correction-bottom candidate/physicalphone/VoiceOver/INP/WKoffline/oldfailedpublic profiles remain unverified; broadgoalactive.

## AN-070 — Few-coordinate result evidence

- 前回AN069は公開まで進捗。plan4978960、source95c2141c19518384c1fa3a8004a9a71a17aa2d3e、公開108。1本RMS0は数学的には正しいが結果trendが有限値だけで比較するため改善の誤読を生む。既存groupingSessionRow3本資格を49内部helperへ揃えcurrent/peers/dailyに適用、最終日の不十分な安定性をavailablefalse、rendererは本数/理由の保留行。採点/数学RMS/得点/PB/保存schema/style/依存graph/SW activation/通常handler不変、3本を有意性と扱わない。
- 実robustStats純関数red1coords expectedfalse gottrue、生成red8failed/4passed59.1s→focused12passed12.1s、final184passed2.2m。0/1/2/3・座標欠損/少数peer・baseline/sparkline・最終日不足/同日混在・得点維持/非破壊、320/375light/dark native終了/history/reload旧3/矢exact/errors0。checkall/lint/format成功、readonly review blocking/actionableなし。40前後画像保存、代表8目視copy。追加2初回caseはfinalsuite。検証補助manifestENOENT/cp932errorを訂正して再確認、appfailureとはしない。
- CI37224600130 validate/deploy成功/Linux184passed3.4m、実artifact11310714054、実Linux/public25・元保持first15/canonical14byte一致。元public107→108 old3/native1/update block/nativefinish4exact/旧15warm normal600/freshness内publication470578ms-update475032ms/cache108only/旧4/320最初のnative中心1/offline旧4+active1exact/finish5旧4と新矢exact/pendingsummary+historyDOM/reload/errors0。成功後browser閉鎖、local予行も成功。
- 実画像が320history初期のfooter重なりを示す。追加fresh bounds/opacity/toBeVisibleは偽にfullyvisible扱い、pixel/centerhitでpending376.8594〜431.5469をsticky4buttonfooterが隠すと確認。native touch scrollの追加probeはpredicate timeout5000ms/exit1/finally閉鎖、未回復。別controlled reading scrollは行全体/旧5exact/errors0、初期visibility/nativegesture回復とはしない。公開4画像も原寸表示、12copy一致。次はこの320historyfooterとscrollの診断・修正を優先し、他dashboardRMS/PBprojectionも残る。
- docs/codex/grouping-comparison-evidence.md、docs/screenshots/grouping-evidence-v108、tasks/progressを更新。既存69task/acceptanceと共有lock不変。所有fixtureのみ、費用/個人情報不使用、大目標active。PhysicaliPhone/VoiceOver/実射/有意性/旧失敗profilesは未解決。

## AN-071 — Compact history action footer

- 前回AN070公開108は進捗。全承認/無料既存Pages/所有架空fixtureで一小タスク。planf57449a、sourceea175f16fe01a216641a886ea15ed04909955985、公開109。320の汎用columnが履歴4段footer243を作りpendingを覆うと実旧108pixel/rect/hitで再現。<=360内履歴row1宣言のみで既存2組/48px保持、footer129/y439、pendingbottom431.546875全5hitsclear。375明暗前後pixelbyte同じ。全JS(APP_VER除く)/handlers/scoring/math/schema/deps/SWactivation不変。
- 実旧108の独立samecontext元/upper/reverse synth0、bareも0、rawbare125。同じ旧108raw125/pendingcenterclear、trace/screenshotsを保持して成功閉鎖。AN070finally閉鎖profileは未回復。初回red14failedはfooter+的上input、neutralstatbarred5failed9passed37.3s。CSS試行5failed9passed37.4/36.9は再生成不足で旧minCSSを読んだ失敗を保持、cascade/minifier障害とはしない。再生成後focused14passed39.2s、finalv109198passed2.4m/checkall/lint/format成功、readonly reviewer noactionableblocking。
- 14ケース320/375/1024明暗/通常抑制＋長文6本。全4button48以上/文字overflowなし/native scrollでRMS+比較最終行/deletecancel/close/edit/reload旧5exact/errors0。before-after8/long4/public3を原寸目視、15copy一致。画像exportは寸法/hitのみ、全エンド表底までは主張しない。
- CI37227457676 validate/deploy成功/Linux198passed3.7m、実artifact11313315036/26regularfiles安全抽出。実Linux/public25byte・元保持firstdocument15/canonical14一致。元public108→109 old3/native1/warm15normal600/publication316712ms-update321676ms/freshness内/activeupdateblock/nativefinish4旧3exact/banner/cache109only/旧4exact/320初期的最初native1/offlineSWreload旧4+active1exact/nativefinish5旧4+矢exact/pendingDOMsummary-history/reload/errors0。実公開320pixelと5hit/footerclear、成功後browser閉鎖、reset/再作成/retrytapなし。local予行は別public:false。
- docs/codex/history-detail-actions.md/画像/tasks/progress/ledger、rawartifacts/history-actions-v109。公開検証後だけAN071pass/evidenceを更新、旧70objects/全acceptance/共有lock保持。CIは依存actionのNode移行/ubuntu更新annotationがあるが全job成功、workflow変更は本scope外。費用/個人情報不使用、大目標active。次はAN067残り320微調整後dock候補。PhysicaliPhone/VoiceOver/Tab/allmotion/INP/GPU/5000保存/imageexport/WKoffline/古い閉鎖失敗profilesは未確認。

## AN-072 — Correction follow-up diagnosis and coverage

- AN071公開109は進捗。plan533402e、sourcef8ce47f6f7fffecf97a24e7baceb9596f3a2e911、全承認/所有架空fixture/無料Pagesで一小診断。旧IAB105frame19は原寸表示、閉鎖profile/rootcause未確定を保つ。実Linux105/current109各32case（Chrome/WebKit320375明暗/通常抑制18/40/3+70/122/6）でnative矢2/chip/3up/locator fourth、5hit/rect/scroll/score/errorsを対照。両版native/locator clear・scroll変化0・score一致/errors0、old-current矢exact。各112samples/bad0reported、matrixはcount/bad+3states、latestだけ最終casefull112、全7168raw保存/全gestureframe捕捉とはしない。
- 32nudge3PNGpair28exact、4diffはnavbounds内、原因未断定。old/current320375明暗reduce18m8代表を原寸目視/copy一致、4pairbyte同じ。entry/nudge3/locator5stage×64=320raw画像保存、全て目視はしない。元failureの再現/回復を新成功に置き換えずapp修正なし。
- tests/e2e/correction-entryのみ:40cm18m3本8case＋旧122cm70m6本8case、fivepoint初期/各3/第二選択、3後PNG/JSON。旧unit(mathfaceD200)/scroll/meta/deselect/end/next/save/reload旧3を維持。既にgreenなのでredを作らず、focused16passed2.4m/final206passed3.7m/checkall/lint/format成功、readonly immutable reviewer noblocking。TransientCreateProcess Windows5は同live28372の再poll/readretryで復旧、testrestartなし。
- CI37244716809 validate/deploy成功/Linux206passed4.0m、実artifact11318871625/26regularfiles安全抽出。実Linux/public/先行accepted109の25appbytes exact。全app/採点/数学/handlers/UI/schema/deps/markers109/SWactivation不変、versionbump/新updatebannerなし。CI/public後のみAN072passとevidence更新、旧71objects/全72acceptance/sharedhiddenlock保持。docs/codex/correction-followup-diagnosis.md、8画像、progress/tasks/ledger、rawartifacts/correction-followup-v109。
- 別fresh109exit-read2（Chrome/light/reduce/18m、native3後）:選択解除320y549.46875..597.46875 vsdock386..480、375y766.3125..814.3125 vsdock653..724、両centerhitfalse/成功後閉鎖。meta後の戻りbuttonが見えず既存testもmanualrevealが必要。次は名前付き解除をパッド直下/meta前へ置きselectionreveal対象にする案、native解除/次矢/保存/scrollで証明する。今回その新UXは未修正。Physicalphone/VoiceOver/fullmotion/WKoffline/旧閉鎖失敗profiles未確認、大目標active/費用個人情報不使用。

## AN-073 — Correction exit without extra scrolling

- AN072は診断までの進捗。plan89d7b38、source/mainf967d12e96bdb113c8e1747236dcd3394d53f42d/公開110。実旧109のbaseline生成25assetsを実Linux109と全byte一致、exit19初期解除五点hitfalse/画像をred保存。meta後の既存解除をnpad直下へ移し、selection revealをpad+解除union、既存境界/余白/calls/handler保持。3回後旧native解除hiddenはAN072別2観測であり、新red19が反復後まで進んだとは扱わない。
- 最初full8failed/217passed2.8m、metadata→解除→第二矢の320全8でchipがdockへ覆われた。診断の的174〜378.46875/chip388.46875〜428.46875/dock386、nativehit取消。target revealも同じcall/境界でtarget+chip/hintunionに広げるとchip338.46875〜378.46875本人hit。通常nudge/metaへscrollを増やさず、entry16の旧assertを残し診断PNG/JSON追加、exit19 rawtap/五点hit/dims/overflow/反復scroll/座標score/次矢/確定/旧3/reload。candidate focused35passed2.4m/WK35passed2.5m/final225passed2.8m/checkall/lint/format成功。初lint所有root一時WKconfigの4no-undefは.cjsへ移し回復。readonly同immutablehead review Critical/Importantなし、minor空hintもchildElementCountに含む、大範囲は従来topalign限界。
- 元local109→110 update旧4exact後、harnessがdebounce前storageでassert失敗。元process/browser保持、所有inspectorでmemory/storex0.6、centerhitsclear。初resume module相対path失敗はUI操作前、訂正後同context/no-reset/no-correction-retapでnative解除→次矢2→offline→finish5旧4exact→pending結果/history/reload/errors0まで回復。元exit1保持、recovery-complete別保存。公開harnessは保存xpollを追加、appdebounce/schema不変。
- CI37247118554 validate/deploy成功/Linux225 passed (5.3m)、実artifact11319403251/26regular安全抽出。元public109→110 old3/native1/15warmnormal600/publication422058ms<fresh597000ms/activeupdateblock/nativefinish4旧3exact/banner/cache110only/旧4exact。320初期native1→3nudge/scroll0/解除78x48・y266.46875〜314.46875/dock386/5hitclear→native次矢cur2exact/offlineSWreload/nativefinish5旧4+矢exact/pending結果history/reload/errors0。元contextreset/recreate/retrytapなし、成功閉鎖。actualLinux/public25bytes/firstdocument15/canonical14一致。
- docs/codex/correction-exit.md、before-after12/public4原寸目視copy一致、最終focused新8PNGも同byte。初画像parityはWindowsseparator漏れで旧green同士だったため候補証拠とせず、正しいcandidatepathで訂正。source/scoring/math/schema/handlers/deps/SWactivation/共有lock/旧72task・全acceptance保持、markers110だけ一括。公開後AN073pass/evidence、progress/ledger更新、大目標active/費用個人情報不使用。Next少数dashboard/RMS/PBの解釈監査。実phone/VoiceOver/fullmotion/INP/GPU/5000/oldclosedprofiles/WKstrictOfflineは未確認。

## AN-074 — Analysis evidence audit (runtime unchanged)

- plan08b855a、基点notes9c6fc088c652a94e11759667bf966ecc21c08af9、公開sourcef967d12e96bdb113c8e1747236dcd3394d53f42d/110不変。全承認/所有架空fixture/費用個人情報不使用、一小監査。実Linux110 artifact11319403251をpreview、公開25資産再照合全byte一致。前回同sourceのCI37247118554/225passed5.3m再利用、今回fullE2E/checkall/lint再実行ではない。
- corrected実UI40case Chrome/WK320375明暗×0/1/2/3/6本、全score/Xagree/旧3+座標保存reloadexact/errors0。旧circle4.5cmはlinecutで全9点/54点。最新1/2RMS0/result-history資格falseなのに分析dashboard改善4.2/4.3、結論安定右寄り、KPI0.0、period/condition平均低下、方向±0.0対±0.0。n0は旧3、n3/6資格trueでも丸めゼロの水平提案。旧RMSChrome4.203173404306163/WK4.267097959972327は観測、根本原因未断定。
- PB12関数/rendererprobe:旧54/6→1本換算9、below7注記あり/tie9・above10注記なしで並び/更新。exact6の42/54/60は実合計比較。座標4probeは3得点/2finiteで得点27維持/資格false/分析誤解釈、数値文字列3は資格true。probeをUI保存経路の証明と混同しない。
- 初auditは40表示後native375記録→結果→分析→reload assert失敗/exit1。検証器unconditional initializerが旧3を上書き、初40reloadflagsも無効保存証拠。元process/context保持、inspectorの2helper wrongbreakpointを診断終了（観測timeoutrestartなし）、公開Disposable.disposeで元initializer除去。同元contextの別nativeidmuuj825f70w73/reload旧3+矢exact/errors0、消えたid muuixfr8mjdnzは未復元。訂正KEYabsentguardの独立40+nativeidmuuj90m5zfuczはexit0/全保存exact/errors0。元exit1/JSON/PNGは保持、新成功に置換しない。
- corrected元WK375dark2KPIblankも保存、別fresh同条件opacity1/visible/rect286..395.34375/scroll577/animations0/2rAFのKPI可読を原寸表示。元閉鎖case回復/rootcauseとはしない。代表PNG11原寸目視/20JSON-PNGcopyexact、全120画像目視はしない。preserve初baselineをplan末尾AN073へ誤参照したassert失敗も保持、AN074元acceptance固定へ訂正、旧73object/全acceptance/sharedhiddenlockexact。
- docs/codex/analysis-evidence-audit.md、docs/codex/evidence/analysis-evidence-v110、docs/screenshots/analysis-evidence-v110、progress/tasks。app/score/math/style/handlers/schema/deps/SWactivation/markers110/tests不変。immutable9033252 readonly review Critical/Importantなし、minor履歴conditionInsights515/531〜533が比較保留でも1/2本良好・3/6微小方向助言を出すと追加対照/文書化。20copySHA/全40cells一致、formatcheck/invariants成功、初preservefailureは残しfinalsuccess別保存。AN074done/pass/evidence、今回localnotesのみで新deployなし。未修正のUXを成功扱いしない。NextAN075分析と履歴助言のconsumer座標資格/丸めゼロの方向根拠を揃える、PB達成換算表示は別修正。大目標active、実phone/fullmotion/INP/GPU/実射/巨大実履歴/WKstrictOffline/oldclosedprofilesは未証明。

## AN-075 — Shared grouping evidence in analysis and history

- 前回AN074監査は進捗。基点2aeda7c0、plan dad599d、実装7884b34、marker111 5c20432、unitstats契約訂正3e859b5、短文copy d00b3b1/settledbounds8fe5c64、testJSON保存97e89934。全承認/費用個人情報不使用、一小修正。40のpure資格total/n>=3+finiteRMSを45/49/50へ共通化、各既存方向ratio1.3/1.35とstrict/inclusiveを保ち0.1cm可読差を確認。latest/previous/KPI/結論/提案/period/condition/履歴助言を揃える。score上向き下向き/全score母集団、rawstats/数学/cache/採点/座標/storage/schema/style/layout/handlers/deps/SWactivation/PB計算は保持。
- immutable実公開110へ最終回帰19fail/43→候補43green、既存characterization/todaysresultgreen。0/1/2/3/6・3score2finite・stringcoords/invalid/少数current-peer/score-onlytrend/qualified3+/実direction/roundedzero/tinytilt/strict境界。初windText duplicate SyntaxError、wrapperowned22 npm不在、誤ID selector9fail/12passはsetup/fixture訂正、元出力保持。初checkall EBUSYは所有profile内を確認し実filelock解除後再実行成功、他profile回復へ一般化しない。
- 320原寸長文paragraph426..502.5/nav488..560重なりを別readonlyprobeで再現、短文へ変更しsettledfonts/animation/2rAF後bounds追加。長文full246passed6.4mが終了するまでdistを保持、最終短文full246passed3.8m。最後testJSON保存差分だけの97e899はruntime/fixture/assertion同じ、focusedChrome21passed24.4s/WK21passed29.2sを再実行し40セル実DOM/数値＋2native保存JSONをdurable保存。初attach-body-only出力をdurable証拠とせず、新ファイル保存を用いる。checkall/lint/format成功。
- 独立readonly review実装5c204 vs2aeda Critical/Importantなし、minorunitstats6/12/18修正3e859再reviewで残る指摘なし。8fe5短文/bounds、97e899JSON保存差分もblockingなし。source/main97e89934953e4ed6224664c40d49eddaddd99645/v111、CI37253017560 validate/deploy成功/Linux246passed5.1m。実artifact11321214071/26regular安全抽出、実Linux/public25bytes/元保持firstdocument15/canonical14一致。
- 実public110元context旧3デモ/native1/15warmmaxage600、publication424772ms<fresh597000ms。記録中updateblocked/practiceexact/nativefinish4/banner→111/cache111only/旧4exact、updatecheckpoint433942ms。320native新開始1→right3nudge保存poll/解除→native次矢cur2/offlineSWreload旧4+cur2exact/nativefinish5旧4＋cur2exact。結果履歴2座標pending、分析dashboard/KPI比較待ち＋collectcoordinates、score上向き結論保持。履歴pendingbottom376.859375/footer439/fivehitclear、reloadexact/errors0。元contextreset/recreate/retrytapなし、成功後閉鎖。local予行successをpublicと数えない。
- docs/codex/analysis-grouping-evidence.md、evidence/matrix-native-validation-invariants-release-publicJSON、前後代表14後画像原寸表示bytecopyexact（全120画像目視ではない）、progress/tasks/ledger。旧74taskobjects/全acceptance/sharedhiddenlockexact、公開確認後だけAN075done/pass/evidence。Next別PB換算達成注記、実iPhone/VoiceOver/fullmotion/INP/GPU/実射/巨大履歴/WKstrictOffline/旧閉鎖profile回復未証明、大目標active。

## AN-076 — Personal best projection copy at every relation

- 前回AN075公開111は進捗。plan728cf60、実装6a4209e、marker112 4373653、unit2本minor解消6dabcff6ab73996e71693da348a271c9e1659cff。全承認/所有架空fixture/費用個人情報不使用、一小renderer修正。換算未達/並ぶ/超えるを換算値として明示、detail推定・今回本数を常時表示。同本数HTML/全PB計算/数学/cache/採点/座標/保存/schema/handlers/style/layout/依存/SWactivation保持。
- actual111pure red、UI初24dbsetupfail/native2copyfail→storage訂正20fail6pass（320exact6 nearest/footer harnessfail含む）→center14failed12passed12.4s。候補Chrome26passed10.7s/最終112WK26passed16.8s、全272passed3.7m/checkall/lint/format/18computedunitgreen。artifact不存在file/repair quoting失敗も保持、harnessのみ訂正。独立4373653 review noCriticalImportant/minorprojected1onlyをcomputed2本6caseで解消、6dabcff re-review残る指摘なし。48セル＋4native/旧3/score/座標/reloadexact/errors0をdurable保存。
- source/main6dabcff/公開112、CI38158744620 validate/deploy success/Linux272passed5.7m、実artifact11709683442/26safe。実Linux-public25byte/元firstdocument15/canonical14一致。元111context publication456098ms<fresh597000ms/update459063ms、activeupdateblock→nativefinish4/banner/cache112only/旧4exact、320native1→nudge3保存poll→解除→native次矢cur2/offlineSWreload/finish5。summary/history推定2本換算で並ぶ、更新とは表示しない。
- 分析即時DOM比較待ちassert失敗/元exit1/browser保持。failurepixelはdashboard比較待ち、同元contextinspectorはinsightStrip比較待ち/opacity1/animation0/保存5件exact/errors0。resume初strict2要素failureをfirstへ訂正、font/2rAF+DOM待機→分析資格/履歴pendingfivehit-footerclear/PB2本/reload旧4+cur2exactまで回復。reset/記録retapなし/rootcause未断定/元failure保持、元offlinecheckpoint rawを捏造しない。成功browser閉鎖。local予行exit0はpublicと数えない。
- docs/codex/personal-best-projection.md/evidence/personal-best-v112/代表15原寸PNGbytecopyexact/progress/tasks/ledger。旧75taskobjects/全acceptance/sharedhiddenlock保持、公開証拠後AN076pass/evidence。notesはlocalcommitのみ。Next別runで公開112記録フローの性能・操作性測定、INP改善は未主張。大目標active、physicalphone/VoiceOver/fullmotion/INP/GPU/実射/巨大実履歴/WKstrictOffline/旧閉鎖profiles未証明。

## AN-077 — Record flow measurement (runtime unchanged)

- 前回AN076公開112は進捗。基点4135db461f318bb56be7dcb2eca8f540868dbff5、plan e9d33c9、branch codex/record-flow-audit、所有worktree/Node22/sandbox。全承認継続、費用/個人情報不使用、一小監査。実CI38158744620/Linux112/public25byte一致、アプリsource6dabcff6ab73996e71693da348a271c9e1659cff不変。新release/banner/versionbumpなし、同sourceAN076 checkall/lint/全272passed3.7m/CI272passed5.7mは再利用。
- 訂正Chrome/WebKit320375通常抑制motion×架空3/5000×2の32経路＋Chrome375CPU4の4＋実公開2＝38 native経路/418操作、geometry-fivehit/横overflow/scoreX/観測座標+nudge+x0.6/旧全件+新3本/reloadexact/errors0。Chrome149.0.7827.55/WebKit26.5、lightのみ。375抑制motion終了3件47.6ms→5000件227.0ms、CPU4で239.5→998.5ms、WebKit50.0→348.0ms、各2回。trusted capture→第2rAF callback内performance.nowの実験値、入力待ち/実paint/fieldINPではない。対応EventTiming処理部分Chrome45→223.8ms、5000CPU1 longtask223〜226ms、WebKitはEventTimingあり/longtask未対応（0としない）。
- 元run38もnative/保存成功だが、supplied rAF timestamp差のCPU4非primary click arrow1=-8.8/arrow3=-0.7msを検出、正値もelapsed解釈撤回。元raw/画像保持、訂正全38を別directoryへ再測定、timeout restartではない。readonly reviewer重要指摘の不存在pushSafetySnapshotを実writeSafetySnapshotへ訂正、全required関数assert/idle完了/call≠実書込、原+訂正38gate。read-only inline peek SyntaxErrorとpatch duplicate-target失敗も準備失敗として保存、app影響なし。
- matrix完走後の別finish-only8profile（CPU1/4×3/5000×2）はwrappers復帰/旧全件+新3本exact/errors0/context閉鎖。CPU1/5000の当日結果195.7ms（inclusive）、metrics114.2/署名29.7ms・各15018calls、robustStats63.9ms/5001calls、save36.4ms、summary39.1ms。親子inclusiveを合算せず、後idle snapshot35.6msもfinishへ合算しない。wrapper負担/seeded状態なのでmatrix絶対時間やspeedupへ混ぜない。履歴計算増加を支持、保存/少数時DOMの負担も別に残る。
- 訂正12代表＋元320の2枚を原寸表示/copySHAexact、5000で容量警告が320のPB/助言文、375の的へ重なる。公開3件では重なりなし。警告目的を撤去せず位置修正は別タスク。docs/codex/record-flow-performance-audit.md/evidence/record-flow-v112/screenshots/progress/tasks/ledger、原38＋訂正38/418＋8profile・fixturehash/最新harnesssource/コマンド出力をdurable保存。formatcheck/invariants/archive成功、旧76taskobjects/全acceptance/sharedhiddenlock/runtime数学採点保存schema依存SWmarkers112保持。AN077pass/evidenceは成功証拠後だけ。
- Next終了の一回の同期計算内で当日結果/growthBeforeが参照するmetricsを一時共有し、重複署名検査を減らす最小修正を別runへ。global DB_REV/cache削除/履歴切捨てをせず、同日/過去日/編集/成長/少数資格の結果同一を回帰。5001統計計算/保存/DOMまで消えるとはしない。localnotesのみ、大目標active、physicalphone/VoiceOver/実paint/fieldINP/GPU/実射/実巨大履歴/WKstrictOffline/旧閉鎖profiles回復は未証明。
- 最終readonly reviewで訂正38/418・8profile・主要数値/callcountを照合、Critical/Importantなし。次候補はobject identity/初回既存metrics/同期scope終了で破棄、scope内不変とDB_REV署名cache保持が条件。reviewerはtest/browser/network/build/editなし、final-review.jsonへ保存。

## AN-078 — Finish metrics shared within one synchronous result calculation

- AN078完了、公開v113/source3259d88cb78e2fe6756f21089b894b4b7bc6f0f8、branch codex/finish-metrics-sharing。非編集finishの同じ同期計算内だけmetricsをobject identityで共有し、5000件の参照15018→5017、統計5001回は保持。計測24/264・別8profile・Chrome26/WK26・local全298（identity test強化前）・finalLinux全298/checkall/lint/format/独立review成功。通常CPU5000はChrome230.4→224.3ms/WK346.5→338.5ms、CPU4は1032.3→1043.4ms/n2で速度改善は限定的・fieldINP未証明。CI38165314023 validate/deploy成功、artifact11712575196/26safe、実Linux/public25byte/frozen19byte+6LF・first15/canonical14一致。元112context publication436454ms/active更新保留/finish4/banner113/旧4exact→320native/nudge3/解除/次矢2/offlineSWreload/finish5/metrics各1回/少数pending-PB注記/analysis-history/reload/errors0。docs/codex/finish-metrics-sharing.md/evidence/finish-metrics-v113、代表15原寸PNGcopySHAexact、旧77tasks/全acceptance/sharedlock保持。費用個人情報不使用・大目標active。今回変更は50の同期block・回帰test・一括markers113、保存/数学/採点/全他runtime保持。公開後notesはlocal commitのみ。
- 設計71b6f24、実装3ded730、markers edd82b8、identity強化3259d88。初red22/4を保持、immutable reviewerの同ID同metrics検出漏れをfixture本数差で訂正。archive比較生成物欠落/閲覧flag/CIgate指摘も訂正し最終指摘なし。準備read/patch失敗はplanへ区別して記録。通常CPUの小さな短縮を全端末の高速化としない。
- Native既存依存critical2件のpush通知をAPI確認、依存変更・native使用・到達性評価は今回なし。次は容量警告の重なりを別runへ。physicalphone/VoiceOver/paint/fieldINP/WKstrictOffline/旧閉鎖profile回復は未証明。
- AN078終了整理中の大目標追記でUI一新が明示されたため、次runは現行UIの比較・刷新案・mobile previewを優先する。UI刷新済みとは呼ばない。容量警告重なりを含め、採点/旧練習データ/単純な主要操作を保持し、費用個人情報不使用を継続する。

## AN-079 — Practice Note visual foundation and recording screen

- AN079完了、共通視覚基盤と記録画面を白/深緑のv3へ刷新、公開v114/source95b9bcc734b07c749523434986f05e0f318f9d13（app実装91ce18eから不変、最終commitはtest待機修正）、branch codex/ui-refresh。light/dark/auto/field・共通header/nav/buttons/input/cards/sheets/HUDを整合、50は開始heading一行のみ。採点/半径/数学/保存schema/handlers/依存/SWactivation不変、markers一括114。初20nav角失敗で停止→12px、次全298は294pass4gear角fail8.1m→円の塗りと矩形hitを分離、3px/4pxのhit基準不変。初公開CI297pass1resize-racefail/deployskip、60resizeで即時29fail/2rAF後0failを診断しtest待機だけ修正、CI再実行。最終local全298passed3.8m/checkall/lint/format、設定edge6passed7.9s、ChromeWK8/104native・旧3+新/座標得点/nudge0.6/undo/reload/errors0、4実画面context/8contrast条件・独立review指摘なし。CI38198360485 validate/deploy success/Linux298passed5.2m、実artifact11724167833/26safe/実Linux-public25byte/frozen19byte+6LF/first15-canonical14一致。初113contextはCI失敗で600s timeout、同じpage/context/browser・旧3/active1確認後再warmして再開、元113context publication386131ms、記録中更新保留→finish4/banner114/旧4exact→320native/nudge3/解除/次矢2/offlineSWreload/finish5/result-analysis-history/reload/errors0。docs/codex/evidence/ui-refresh-v114/代表18原寸PNGcopySHAexact、旧78tasks/全acceptance/sharedlock保持。費用個人情報不使用・大目標active。全画面情報設計/物理phone/INP/WKstrictOffline/旧容量toast重なりの解消は未完。
- plan f14743c、UI99c1f38、markers9d7a11d、button corners5017965、settings hit91ce18e、resize待機test95b9bcc。初helper CRLF/Node error formatter、staleCSS build、storage debounce harness、nav/gearの角hit失敗をrawとplanへ保存し、成功へすり替えない。3px/4pxの既存テストを弱めず原因を修正した。初CI297pass1fail/deployskip、60resize観測29即時fail/settled0で待機raceを再現しproduction不変で2rAF待機を追加。初public context600s timeoutは同じNode所有page/context/browser参照をinspector経由で再利用、reset/新seed/矢retap/代替contextなし。再warm開始の直後にpush、baseline完成時も実113の旧15body一致。
- 最終sourceのreadonlyreviewはCritical/Important/Minorなし。最終native8/104とscreens4context、8theme contrast/navを保存し、旧候補の証拠と区別。公開前に同じ113contextのwarm開始/old3/active1保持を確認して承認済push、再warm完了後も公開は113、同contextの更新とofflineを確認してからpass/evidenceを記入した。
- Next: 小画面の操作ラベル/容量警告重なりを別一タスクで整える。続いて履歴/分析の情報設計へ。実phone/VoiceOver/paint/fieldINP/GPU/実射/WKstrictOffline/旧閉鎖profiles回復と既存native依存critical2件は未証明/別確認。UI制約なし・全承認を継続、費用個人情報は使わない。

## AN-080 — Persistent storage notice in the result sheet

- AN080完了、公開v115/source20f19429609d1c6a0445ee5d6b63d2ec9a095e0c、branch codex/result-storage-notice。結果に重なる容量toastをstatbar直後の持続案内へ移し、「バックアップ設定を開く」で既存設定のbackup操作を表示、閉じて結果へ戻る。自動exportなし、閾値0.8/容量計測/保存失敗toast/保存schema/採点半径/数学/全他runtime/依存/SWactivation保持、CSS4rulesとmarkers一括115。境界3red→3green24.6s、最終local全301passed3.8m/checkall/lint/format成功、ChromeWK320375明暗×通常3/実高容量5000のnative8は旧全件+新矢座標得点/reloadexact/errors0/非重複/設定往復/no download。初WK5000は実ratio.784で案内なしが正しくharness誤判定、元pageを保持して旧5000+新1/reloadexact回復、元fullerrorcollectorは取得不可を明記。別synthetic padding fixtureの訂正8は実ratio>=.8をassert。独立readonlyreview指摘なし（review時点full/native/public未確認）。CI38200540609 validate/deploy success/Linux301passed5.9m、実artifact11726175058/26safe、実Linux-public25byte/frozen19byte+6LF/first15-canonical14一致。元public114context publication462061ms、記録中更新保留→finish4/banner115/旧4exact→320native1/nudge3/解除/次矢2/offlineSWreload/finish5/result-analysis-history/reload/errors0。docs/codex/evidence/result-storage-notice-v115/代表13原寸PNGcopySHAexact、旧79tasks/全acceptance/sharedlock保持。費用個人情報不使用・大目標active。小画面dockラベル/履歴分析の情報設計/物理phone/VoiceOver/fieldINP/WKstrictOfflineは未完。
- planfc989a0、実装be8cda7、markersc3863ed、testglobals20f1942。10のnotice helper、50の旧toast呼出撤去/通常flow挿入/backup CTAの3点、CSS4rules、回帰testだけ。result計算/metrics/score/math/storage writes/threshold/SWactivation/depsはexact保持。
- 初lintはbrowser callbackの未修飾global4件で失敗、globalThisのみ訂正した最終20f1942が成功。初nativeはChrome4/WK通常1の5case成功後、WK3205000を件数だけで高容量と仮定し失敗。元所有process/pageを保持し、inspector経由で実usage3.92MB/ratio.784/snapshotなし/旧5000+新1保存を確認。NodeREPL接続timeoutでkernelがresetしたがbrowser/processはresetなし。初internal module不存在/cache経路の調査失敗を経て元livepageを取得、記録のretap/seed/resetなしでscore/旧全件/reloadexactへ回復。inspectorの観測timeout後も処理継続しdurable recovery JSONを確認、reloadErrors0だけを主張し元fullerrorcollector取得不可を保持、元exit1は訂正成功へ置換しない。所有browser/serverを閉鎖後、架空noteだけを追加した別fixtureで実ratio>=.8をassertする訂正8caseが成功。初invariants helperは一般のnativePulse/save地点へ旧blockを戻す誤needleで文字列比較失敗、finish固有の次commentまで限定して成功、app変更なし。
- 旧版red3fail/初green3fail背面statbar参照/次green3fail容量stubのmb欠落→同sheet幾何とfull測定契約で3passed24.6s。初baselineSVG-MIME欠落はhelper訂正、原画像/失敗を保持。formatter無関係50差分は撤回しtargeted9linesのみ。失敗の基準を弱めず、各原因と訂正をplan/rawへ残した。
- 最終staticreviewはCritical/Important/Minorなし、focused3と保存画像だけがreview時点の動的確認。full301/native8/publicはprimaryの後続成功証拠、reviewer実行と混同しない。公開更新は元114context旧3/active1と15warm保持から同context、reset/reseed/記録retapなし、成功後所有browser閉鎖。高容量noticeは別native8とactualLinux/public一致で証明。
- 代表before2/after8/public3の13原寸を目視しcopySHAexact、archive raw CRLFはdirectory-local binary attrs。公開後notesはlocalcommitのみ、費用個人情報不使用、大目標active。次は小画面dock操作ラベル、その後履歴/分析の情報設計。実phone/VoiceOver/paint/fieldINP/GPU/実射/WKstrictOffline/旧閉鎖profile回復は未証明。

## AN-081 — Readable action labels during recording

- AN081完了、公開v116/source3688a3b3d4b8b4b64db5109a183645dc657f284e、branch codex/readable-record-actions。320で取消2行になる実115をChromeWKで再現、左右内容幅/中央残り幅とpadding/gapで全操作名を一行へ。文言/15px/順序を保ち、所有20px文字probeも320でcontainment。CSS2規則+生成CSSだけ、通常layout/非押下実寸48px、既存押下scale(.982)中も実44px以上/fivehit/非重複。全runtime/handlers/target/scoring/math/storage/schema/依存/SWactivationはversion以外exact。最終checkall/lint/format/全301passed3.7m、ChromeWK320375900+320文字20pxのfinal116 native8/104は旧3+新3本/nudge0.6/undo/score/reloadexact/errors0。初native後エンド寸法failの元page保持、初回回復は元確定エンドを期待へ含めずfail→同pageで旧3/元2本+新追加3本/score/reloadexact、元errorcollector不可/初fail矩形未保存を明記。別訂正8で押下47.136/layout48/pressedtrueを記録、元fail原因未断定。独立readonlyreview指摘なし（review時点full/final116/public未確認）。CI38202404737 validate/deploy success/Linux301passed5.9m、実artifact11725609858/26safe、実Linux-public25byte/frozen19byte+6LF/first15-canonical14一致。元public115context publication444724ms、記録中更新保留→finish4/banner116/旧4exact→320新dock一行/15px/48px/fivehit/containment→native1/nudge3/解除/次矢2/offlineSWreload/finish5/result-analysis-history/reload/errors0。docs/codex/evidence/readable-record-actions-v116/代表11原寸PNGcopySHAexact、旧80tasks/全acceptance/sharedlock保持。費用個人情報不使用・大目標active。全画面情報設計/物理phone/VoiceOver/fieldINP/WKstrictOfflineは未完。
- planaafcca3、CSS0cd8f57、markers070d4ad、diagnosticdocs3688a3b。現行Linux115の6contextで320だけ取消2行/幅84.140625・padding16を確認。owned override8→CSS2規則のみ、採点/保存/handlers/文字は保持。
- 初nativeは最初のエンド2本を確定後の寸法assertで停止、初矩形未保存。元process/pageを保持しinspector再計測48、原cur0だけから初期と誤認した回復で次エンド2+最後1を追加後、期待へ元確定エンドを入れずassert失敗、-0のJSON差も保持。再入力せず元failure.liveと実storedを照合し、旧3/元2本そのまま/新追加3本/score/reloadexact/reloadErrors0で閉鎖。元fullerrorcollector不可、別profile成功を元失敗の成功へ置換しない。訂正native8でpressedscale.982/47.136/layout48を実測、元fail原因未断定。通常layout/非押下実寸48と押下時既存44px/fivehitを区別、文字/保存の基準保持。
- 最終local301passed3.7m/checkall/lint/format、final116native8/104と原寸6をprimaryが確認。reviewerは固定差分/保存candidate115native8/画像だけ、review時点full/final/public未確認。元115publiccontextの15warm/old3+active1確認直後に既存承認でpush、同context更新とactual320dock/offlineまで成功後だけpass/evidence。公開成功browser閉鎖、reset/reseed/元記録retapなし。
- docs/codex/readable-record-actions.md/evidence/readable-record-actions-v116、11原寸copySHAexact、旧80tasks/全acceptance/sharedhiddenlock保持。失敗と回復source/rawは保存、公開後notesはlocalcommitのみ、費用個人情報不使用・大目標active。次は履歴/分析の成長を読む流れを監査し情報設計刷新へ。実phone/VoiceOver/physicalDynamicType/paint/fieldINP/WKstrictOffline/旧閉鎖profiles回復は未証明。

## AN082 — 履歴一覧の情報階層

AN082完了、公開v117/source3a1e6d0598c10dd022353ee15cf5f2b284cd51b7、branch codex/history-refresh。履歴の通常行は重複日付を除きaria-labelへ残す、距離/的/本数/用具/天気と合計点/平均の上下を整理。stage個別日付は保持、0本平均NaNを—へ。60のrow markupと履歴CSS/生成CSSのみ、全他runtimeはversion以外exact、group/filter/detail/paging/採点/半径/数学/保存schema/依存/SWactivation保持。平均境界red1→focused7passed11.6s、初全299pass3fail3.8mはstage日付ゼロ埋めexpect2件と旧smoke連続文字expect1件、テストだけ訂正。最終local302passed3.8m/checkall/lint/format、ChromeWK320375明暗900の前後/最終117/長文32履歴contextは旧7+detail/filter/round/reloadexact/errors0/rowoverflowなし、最終117 native8/104は旧3+新3/nudge0.6/undo/score/reloadexact/errors0。独立readonlyreview指摘なし、レビュー時点full/native/publicは未確認、test訂正追加reviewも指摘なし。CI38237202858 validate/deploy成功/Linux302 passed (5.9m)、実Linux/public25byte・frozen19byte+6LF・first15/canonical14一致。元public116context publication463183ms、active更新保留→finish4/banner117/旧4exact→320新native/nudge3/解除/次矢2/offlineSWreload/finish5/結果分析履歴/reload/errors0。別の所有public-history8contextも保存/詳細/filter/round/errors0。docs/codex/evidence/history-refresh-v117へrawと原寸表示PNGをSHA一致copy。旧81tasks/全acceptance/sharedlock保持、費用個人情報不使用、大目標active。物理phone/VoiceOver/fieldINP/WKstrictOfflineは未証明。

変更: scripts/60-history-sight-view.js、style.css/style.min.css、tests/e2e/history-layout.spec.js・history-round-collapse.spec.js・app-smoke.spec.js、版markers、plan/progress/tasks/本台帳/証拠。次: 分析画面の情報階層。公開後notesはlocal commitのみ。

証拠保存の訂正: 初native8/104は成功出力と最後のgeometryを保存したが、release/results.jsonを後の履歴captureが同名保存先で上書きしたため初native全rawJSONは取得不可。archiveのschemaassertで検出し、後続addはpath不存在、verifyはmanifest不存在で失敗。アプリ/実記録には影響なし。別native-final保存先で最終117の8context/104操作を新規に再検証し全成功、これを最終raw証拠とする。元の成功JSONの復元とは扱わず、失敗説明と元出力/残存geometryも保持。

## AN083 — 分析の入口を整える

AN083完了、公開v118/sourcebcaf493223c5545d93ed3f7878709bf5e4436af1、branch codex/analysis-refresh。分析入口を比較条件→練習の傾向→次回試すこと→6数値へ整理、期間group/keyboard/focus/handlers保持。0.0cmへ丸める変化は横ばい、null比較待ち、元delta/数学/保存/採点は不変。空画面の既存記録CTAを初期viewportへ移し二重idなし。50の5rendererと分析専用CSS/生成CSSのみ、他94top-levelnodes/全runtime/version以外/SWactivationexact、CSSappend-only。境界red3/51→51checks、emptyの訂正red1→focused32passed23.8s、local全305passed3.8m/checkall/lint/format、lint1件document未修飾をtestだけglobalThisへ訂正後9passed8.0s。ChromeWK320375明暗900のbefore/after/final118/public計32analysiscontextはfilter/period/no-match/旧全件reload/errors0、raw計算+KPI全一致、別contrast8の全対象>=4.5。empty訂正before/after/final各4はCTA1/route/旧全件reload/errors0、finalはnav上へcontain。final118native8/104は旧3+新3/nudge0.6/undo/score/reloadexact/errors0。独立readonlyreview指摘なし（初review時点full/final118/public未確認、後続test1行静的reviewのみ）。CI38240705693 validate/deploy成功/Linux305 passed (5.8m)、実Linux/public25byte・frozen19byte+6LF・first15/canonical14一致。元public117context publication470208ms、active更新保留→finish4/banner118/旧4exact→320新native/nudge3/解除/次矢2/offlineSWreload/finish5/結果分析履歴/reload/errors0。docs/codex/evidence/analysis-refresh-v118へraw失敗/訂正/最終/原寸PNGをSHA一致copy。旧82tasks/全acceptance/sharedlock保持、費用個人情報不使用、大目標active。物理phone/VoiceOver/fieldINP/WKstrictOfflineは未証明。

検証の訂正: 初empty helperは既存CTAなしと誤って期待しactual1でfail、訂正before4で既存CTA位置と往復を保存。初empty E2Eはdemo後localStorageだけ変更してpending saveに上書きされたfixture不備、fresh所有context/guard付き初期化で訂正し実際のviewport不可をred確認。保存・snapshotの障害とは扱わない。初lintは追加testのdocument未修飾1件、globalThis修飾のみでassert/app資産不変、全305は修飾前同一appに対する証拠、修飾後focused9と公開Linux全305で確認。各失敗の元出力を保持。capture出力のold7fieldsはラベル誤記で、実際の比較はsessions全件/setups/sightMarks/activeの4top-levelfields。公開更新proofはcustomRoundsを含む5fields、nativeはsessions全件と新座標得点を比較。

変更: 50renderer5個/分析CSS/生成CSS/境界とUI回帰/markers/plan/progress/tasks/本台帳/証拠。次: グラフ以下の読みやすさと期間/条件の説明。公開後notesはlocalcommitのみ。

## AN084 — 分析サイト欄の比較条件

AN084完了、公開v119/source554892bccf962c30596d53b100940c069e69893f、branch codex/analysis-sight-filter。分析のサイト台帳を用具/距離/期間の共通filterへ揃え、他用具・他距離・期間外が混ざる実118を修正。日付/tsの既存fallback・期間内の初日・日付不明は全期間だけ・未指定・該当なし・全解除を確認。表示wrapperで絞って元markidentityを返し、dbは不変。履歴側2rendererの省略時defaultは全台帳を保持。50の新helper+既存3rendererの配列受け渡しだけ、他96nodes/全runtime/math/handlers/scoring/storage/CSS/依存/SWactivationはversion以外exact。新6red→focused36passed24.0s、初local全311passed3.9m、最終待機修正後local311 passed (3.9m)、checkall/lint/format。ChromeWK320375明暗900の実118before/final119after/visible-disclosure/public各8contextでraw計算+KPI/全解除サイト全文一致、旧sessions/setups/sightMarks/active/customRounds/reloadexact/errors0。visible-disclosure8は実hit位置のnative tapでopen、所要msとgeometryを保存。final119native8/104は旧3+新3/nudge0.6/undo/score/reloadexact/errors0。独立readonlyreview指摘なし（初appreview時点full完了/public/追加disclosure未確認、最終deltaはtest診断だけを静的review）。CI38247204147 validate/deploy成功/Linux311 passed (6.1m)、実Linux/public25byte・frozen19byte+6LF・first15/canonical14一致。初CI失敗後も保持した同じpublic118page/context/browserを再warm、publication384325ms、active更新保留→finish4/banner119/旧4exact→320新native/nudge3/解除/次矢2/offlineSWreload/finish5/結果分析履歴/reload/errors0。docs/codex/evidence/analysis-sight-filter-v119へ元失敗・診断・最終・原寸画像をSHA一致copy。旧83tasks/全acceptance/sharedlock保持、費用個人情報不使用、大目標active。物理phone/VoiceOver/fieldINP/WKstrictOffline未証明。

初CI38243603273は310passed5.6m/既存tab-scroll reduce1fail（期待600/実244）、deployskip。元logを保持。通常20/CPU8倍20の診断は全てsaved/restored600、元assert保持の監視付き20passed20.4s、この時点は原因未確定。tests/e2e/tab-scroll.spec.jsへ操作前後の位置/高さの添付とlogだけを追加して再CI、runtimeと600/1400/0/保存一致assertは不変。追加evaluate/scrollHeightはタイミングへ影響し得るため、診断追加だけで解消とはしない。診断付きCI38245615235も310passed5.6m/同1fail、beforehistory時点244で復元も244、元600checkpoint後に位置が動いたと判明。所有same-appの高速entry診断20/20は初600→2rAF後209→save/restore209、高さの観測値はCIと異なり244そのものの再現ではない。scroll位置の設定をcard描画後に行うtest setupだけへ訂正、2rAF→再設定→2rAF、600/1400/0/保存exactassert保持。focused20passed22.6sとfast-settled20/20のfinal600を確認。app/runtime/CSS不変。元public helperは600s timeout、同一所有process内の元page/context/browser/旧3+active1/errors0を確認しseed/reset/矢retapなしで再warm再開、初失敗と新measurementを区別。再開1のwaitingはCIブラウザ準備の遅延中に所有helperのpollを意図的に中断し、page/context/browserを保った同じold118の15bodyを再warm。再開1/2はどちらもwaitingで意図的中断、再CIのE2E開始後に同じ元118pageを再warmした最終再開3のfreshmeasurementを別保存。push runのAPI反映待ちで重複workflow_dispatchを起動したがpush run発見後すぐ重複38245659172をcancel、第2CIはpush38245615235、最終公開CIはci.jsonへ保存。 検証限界と訂正: 初beforeprobeは320成功後375の全解除record空でfail、次操作前のsettleとdisclosure開閉に依存しないtextContentへ訂正した別before-corrected8が成功。元のtap hit先は不明で原因未断定。初after8のWebKit画像はsummary閉状態で、hidden textContentを開いた表示の証拠と扱わない。別disclosureはChrome4成功後WK320 open待ち3sでfail、計測を加えた別WK320診断1は185msでopen/旧5fields/reload/errors0、元失敗の回復とは扱わない。別visible-disclosure8は先にscroll+settleし実hit位置/native tap/openをassert、アプリ変更なし。click traceはreloadで消えJSON未保存、存在しないtraceを要求した初prepublishguardがTypeError、保存済みhit/open/旧全件のみを検証するguardへ訂正。元guard/出力を保存しclicktrace保存成功を主張しない。skillの旧デザインパス不存在はrgで現docs/design/ui-design-language.mdへ解決。

変更: 50の表示filter/plumbing、新UI回帰6件・既存scroll回帰の診断添付、markers119、plan/tasks/progress/本台帳/証拠。次: 分析詳細の単位・長文と射形トラッキングのscope確認。公開後notesはlocalcommitのみ。

## AN085開始 — 分析の詳細を選んで読む

前goal turnはAN084公開119までの進捗。基点1c8d06e、所有branch codex/analysis-detail-layout。before/訂正beforeの各8でデータ/条件/reload/errors0、訂正375画像で月別/距離の表示を確認。初placeholder captureのずれは元PNG/JSON保持。設計/順序/受入はanalysis-detail-layout.md、UI自由/全承認継続。task85はin-progress/passfalse/evidence空、旧84/acceptance保持。

## AN085完了 — 分析の詳細を選んで読む

AN085完了、公開v120/sourceafe4f1b91d4bbc8a46bc3fdd475b25acfb493dda、branch codex/analysis-detail-layout。分析下部の既存7cardを「条件と理由」「練習の内訳」「自己ベストと用具」の3native detailsへ整理。初期閉/空group省略/64px以上summary/tap-Enter-Space-focusを保持し、内側をflatにした。月別は平均点+点/本、距離は最新値+点/本・最新を一行へ。比較条件/結論/次回/6数値/推移/サイト/射形の全件scopeは保持。50のwrapper+純表示helper、60の2markup、scopedCSSと一括markers120だけ。その他99nodes/全計算/採点半径/保存/handlers/依存/SWactivationはversion以外exact、ChromeWK8x3statesのrawdashboard/conclusion/next/KPI/7card HTML+SVGは2単位markup以外exact。所有12記録の全cardlayout高さ375で4768→3767px（実paint/fieldINPではない）。旧119red1→新6を含むfocused23passed10.0s、最終local317 passed (3.9m)、checkall/lint/format、final120native8/104旧3+新3/nudge0.6/undo/score/reloadexact/errors0。ChromeWK320375明暗900のbefore/after/final/public各8で旧sessions/setups/sightMarks/active/customRounds/formAnalyses/reloadexact/errors0。独立readonlyreview指摘なし（review時点serial全317/publicは未確認）。CI38318744208 validate/deploy成功/Linux317 passed (5.4m)、実Linux/public25byte・frozen19byte+6LF・first15/canonical14一致。CI E2E開始後にwarmした同じ元public119page/contextでpublication329376ms、active更新保留→finish4/banner120/旧全件exact→320新native/nudge3/解除/次矢2/offlineSWreload/finish5/結果分析履歴/reload/errors0。docs/codex/evidence/analysis-detail-layout-v120へ元失敗/訂正/最終raw・原寸PNGをSHA一致copy。追加ChromeWK明暗4contextの3groups Enter/Space/focus-visible/旧6/errors0も成功。旧84tasks/全acceptance/sharedlock保持、費用/個人情報不使用、大目標active。物理phone/VoiceOver/fieldINP/WKstrictOfflineは未証明。

初local全317は315passed4.1m/起動待ち2timeout、両snapshotは記録UI前のloadingfallback。同じ配信distをcheckall/checkdistributionが同時再生成していたため、元errorcontext/出力を保持し、生成終了後にapp/全assert不変で単独全再実行。network traceがなく同時生成との因果は断定しない。初card invariant helperはr.sessionを誤参照しdate undefined、正本r.sと同じsortへ訂正した別before-invariants-corrected8で成功。初captureのplaceholderずれも元/訂正PNG保持。capture比較用だけ日付2026-10-12固定、host日付変化後の期間境界を一定にしユーザー時計は変更なし。初review agentはusage limitで終了、費用不使用のままhost日付進行後同reviewerを再実行し成功。

次: 既存native依存open critical #36/#37を別タスクで評価、射形トラッキングの比較scopeと分析の長文/説明。公開後notesはlocalcommitのみ。

公開後notesの初formatは文書2件とraw error-context.md2件でfail。文書だけPrettier整形、raw2件は元bytesを変えず.md.txtへrenameしmanifestを更新。次formatはsyncが残した旧.mdコピー2件でfail、所有sandbox内/元bytes一致/正本不存在を確認してその2コピーだけ除去、最終format成功。原失敗出力も保持、runtime/public資産不変。

## AN086開始 — native proxy依存の修正

前goal turnはAN085公開v120/317CIpassまでの進捗。基点a6ff8b71acd405106c72f31371fc852e33abe221、所有codex/native-proxy-patch。公式GHSA-rvm3-566m-v7fvと8.4.3releaseを確認、installedandroid/ios8.4.0は該当。repo依存2件更新、全PWA資産不変を受入、nativebinary再配布は未証明として分ける。plan native-proxy-patch.md/task86 in-progress/passfalse/evidence空、旧85保持。

## AN086完了 — native proxy依存の修正

AN086完了、sourcebc51abc8cac4975edeb6c42a4eb9ee4b4a27187d、branch codex/native-proxy-patch。@capacitor/android・iosだけ8.4.0→8.4.3、範囲~8.4.3。全270locknodes中対象2件+root2rangesだけ変更、core/CLI/plugins/全app/CSS/数学/採点半径/保存/SW/版120はexact。所有非junction新sandboxでnpm ci --ignore-scripts（268packages）、npm ls --all clean、公式registry integrity/peer ^8.4.0互換/10advisory範囲非該当、実配布native source5件のguardを静的確認。更新depsでcheckall/lint/format、local317 passed (3.8m)。独立readonlyreview指摘なし（review時点全317/CI/public/alerts/native実機は未確認）。CI38320896231 clean install/checks/lint/format/validate/deploy成功、Linux317 passed (5.6m)。実Linux/旧公開120Linux/現在public25資産byte一致、候補19byte+6allowlistedLFだけ。PWA画面/操作は変わらずversion bump不要、AN085の同一runtime記録/更新/offline証拠を今回の新実行と混同しない。GitHub#36/#37は自動fixed、dismissed_at null。docs/codex/evidence/native-proxy-patch-v120へraw出力/metadata/alert前後/source/hashをbyte保持archive。旧85tasks/acceptance/共有hiddenlock保持、費用/個人情報不使用、大目標active。native APK/IPA再build・sync・再配布・実機exploit/remediationは今回未実施/未証明。

次: 射形トラッキングの期間/比較条件scopeと分析の長文を実画面で確認。公開後notesはlocalcommitのみ。

## AN087開始 — 分析の射形を同じ条件で読む

前goal turnはAN086依存更新/GitHub自動fixed/CI全317で進捗。基点0347bd10、所有branch codex/analysis-form-context。設計3案から共通filter+一覧可読性を選択、既存全承認/UI自由を継続。plan/task87 in-progress/passfalse/evidence空、旧86保持。

## AN087完了 — 射形を同じ比較条件で読む

AN087完了、公開v121/sourcee57893001888fa4ab5c4b97087c1084a34d4c034、branch codex/analysis-form-context。分析の射形一覧・推移・自己比較・得点関係を共通条件へ揃えた。期間は撮影date/ts fallback（日付不明は全期間）、用具/距離/roundはlinked練習、孤立記録は保存用具だけfallback、距離を推測しない。射形のみ/該当なしもfilterを保持。日付/射数→弓手/引き手→自己比較→保持/アンカーの縦階層、件数/最新5件、比較の見方details、44px削除actionで320/375/900を可読にした。独立reviewのImportant（最後の距離練習削除で条件が解除不能）は実履歴削除red→修正16passed12.1s、選択距離を候補へ残し再review指摘なし。50の表示adapter/filterbar/wrapperと47の3renderer/scopedCSS/一括121だけ。その他123nodes/全数学・採点半径・保存/handlers/依存/SWactivationは版以外exact、ChromeWK8x4statesの他分析raw/KPIと全解除の射形series/link/SVG保持。checkall/lint/format/checkform/golden成功、local324 passed (3.9m)、CI38324233767 clean checks/validate/deploy/Linux324 passed (5.5m)。final121 native8/104、旧3+新記録/nudge0.6/undo/score/reloadexact/errors0。ChromeWK320375明暗900のbefore/before-card/after/corrected/final/public各8で旧6fields/reload/errors0、final/publicの重なり/横overflow/44px操作を確認。実Linux/public25byte、frozen19byte+6allowlistedLF、held first15/canonical14一致。同じ旧public120page/contextで記録中更新保留→finish4/banner121/旧全件保持→320新native/nudge3/解除/次矢2/offlineSWreload/finish5/結果分析履歴/reload/errors0。docs/codex/evidence/analysis-form-context-v121へ原失敗/訂正/最終出力・PNG・metadata/hashをbyte保持archive。旧86tasks/acceptance/sharedhiddenlock保持、費用/個人情報不使用、大目標active。物理phone/VoiceOver/fieldINP/実射/WKstrictOfflineは未証明。

初greenはSVG selectorがactionアイコンまで数え1failed、role=imgへ訂正しassertionを維持。初after撮影は追跡されたstyle.min.cssが旧CSSのままで重なりが残ったため元を保持し、公式build:web-assetsで生成CSSを揃え幾何assertionを追加。corrected/final/publicは成功。最初の全323成功はreview修正前fb388afで、最終全324とは区別。before/afterの一部WebKit viewportはlazy layoutで行が写らず、追加whole-card finalを確認（whole-cardにはfixed bottom navが途中に写る撮影制約）。元失敗/原寸PNGを改変せず保存。helper更新の最初のnode -eはPowerShell quotingでSyntaxError、同helperだけPowerShellのliteral置換に訂正、app実行/データに影響なし。

## AN088開始 — サイト台帳をスマホで読む

前turnはAN087公開v121・全324・CI成功の進捗。実v121の長メモ行がChrome320pxで615px、375px270px。3案から日付/値/メモの縦一覧を選択、既存全承認/UI自由を適用。所有branch codex/sight-ledger-layout、plan/task88 in-progress/passfalse、旧87保持。

## AN088完了 — サイト台帳の数値とメモを読む

AN088完了、公開v122/source2ce72647d10f2b1088ab7ea957e190b7a0139871、branch codex/sight-ledger-layout。サイト台帳を日付/最新→上下・左右のラベル値→必要時に全文を開くnativeメモdetailsの縦一覧へ。0/空欄を区別、空メモ操作なし、escape/keyboard/focus/44pxを保持。実v121の長い通常メモはChrome320で一行615px、375で270px、final/publicの閉じた各行は220px未満。全体高さが全幅で減ったとの主張ではない。60の純表示helper+台帳markup、12scopedCSS/生成CSSと一括122のみ。他21nodes/全他scripts・数学・採点半径・保存/handlers/依存/SWactivationは版以外exact。ChromeWK8x5statesで用具/距離/該当なし/復帰と他HTML/advice/regression/interpolation/calibration/選択ID一致。旧121でlist回帰1failed→新6 passed (14.1s)、final checkall/lint/format成功、local330 passed (3.9m)、CI38326751775 clean checks/validate/deploy/Linux330 passed (6.3m)。final122 native8/104は旧3+新記録/nudge0.6/undo/score/reloadexact/errors0。ChromeWK320375明暗900のbefore/after/final/public各8、メモ全文/tap/Enter/Space/削除cancel/追加校正cancel/旧6fields/reload/errors0、削除confirm・ごみ箱復元は新回帰で保持。独立readonlyreview Critical/Important/Minor0。実Linux/public25byte、frozen19byte+6allowlistedLF、held first15/canonical14一致。同じ元public121page/contextで記録中更新保留→finish4/banner122/旧全件→320新native/nudge3/解除/次矢2/offlineSWreload/finish5/結果分析履歴/reload/errors0。docs/codex/evidence/sight-ledger-layout-v122へ原失敗/訂正/最終raw・原寸PNG・metadata/hashをbyte保持archive。旧87tasks/acceptance/sharedhiddenlock保持、費用/個人情報不使用、大目標active。物理phone/VoiceOver/fieldINP/実射/WKstrictOfflineは未証明。

初start helperは旧全tasksのpassを誤要求し既存AN001実射openで停止、直前依存AN087だけへ訂正し旧87は変更なし。初capture helperは存在しないsimpleAdviceを呼びbefore失敗、正本adviceForへ訂正したbefore8で比較成功。初lintはtest内document/innerWidth未修飾3件、globalThis修飾のみでassert/app不変、final lint/全330成功。旧tableに新listのIDを要求したred1を保存、実UXのbeforeは615px行で別に示す。after/greenはbump前v121、final/native/publicは122として区別。whole-card画像の一部にfixed bottom navが途中へ写る撮影制約があるためviewport/幾何/native操作を併用。sortは既存date降順+ts降順を保持。日時とも同じ/欠落の旧記録tieと補間の後勝ちの意味は既存の別task候補、今回の計算変更なし。

## AN089開始 — サイト記録の日時整合監査

前turnはAN088公開と全330/CI成功で進捗。基点258fa0bf90d1d3b922bdf1632279ace613f41c8d、公開122/source2ce72647d10f2b1088ab7ea957e190b7a0139871。合成fixtureのsource/runtime監査だけ、task89in-progress/passfalse。旧88/費用個人情報保護、全承認継続。

## AN089完了 — サイト記録の最新と補間入力の監査

AN089監査完了、branch codex/sight-order-audit、基点258fa0bf90d1d3b922bdf1632279ace613f41c8d、公開v122/source2ce72647d10f2b1088ab7ea957e190b7a0139871不変。実Linux/public25byte再一致。台帳/latestMarkはdate↓ts↓先頭、補間はdate↑ts↑の最後のfinite上下、分析summaryは同日台帳の後勝ちでtsを無視。同日別tsの逆配列で台帳/prefill/補間90に対し分析最新80を実表示で再現。同日時/日時なしでは台帳80対補間90、native削除復元でmarks内容multisetを保持したまま配列順と選択が反転。numeric0は実input/台帳/補間0だが校正空・開始snapshot—、文字0は保持。上下空欄/非数値の最新rowと古いfinite測定点の違いは別仕様と区別。通常4書込入口はdate/ts保存、restoreは末尾push、normaladd95はlatest/補間一致・旧5fields+旧marks/reload保持。ChromeWK14cases各28matrix、UI48、別可視24、restore-add2、visiblezero2でerrors0。通常UI48/可視24は旧6/reloadexact、復元はmarks順exactとは称さずmultiset+他5exact。独立readonlyreview Critical/Important/Minor0、app/CSS/数学/採点半径/保存/schema/deps/SW/版122/testsは基点exact、旧88tasks/acceptance/sharedhiddenlock保持。formatcheck成功。同sourceAN088の全330/CI38326751775/更新offlineは明示再利用、今回新実行としない。docs/codex/evidence/sight-order-audit-v122へ原失敗/補強raw/原寸PNG/viewed8/source/hashをbyte保持archive。費用/個人情報不使用、大目標active、local監査notesのみ。物理phone/VoiceOver/fieldINP/実射は未証明、発見不具合は未修正。

原renderedはChrome12+WK2成功後numeric-zero analysis visibility fail、元context閉鎖済/原因未断定、raw保持。別可視24は事前scroll/settle・実hit/open待ち・厳密80/90/0assertで成功、app変更なし。原matrixの同参照比較はin-place変化を見逃すと独立review指摘、原28を保持し別補強28は代入前JSON文字列/入力/一時db/元dbの不変を確認。prefill原viewportはfieldが下に隠れ、別2はscrollしinput0とsnapshot—を可視確認。source探索で存在しない旧physics/checkファイル名を一度参照したが現正本へ解決しapp変更なし。

## AN090開始 — 分析のサイト最新値

前turnはAN089監査で進捗、基点661bee90ed6e824d27e8b846e7c2e25b869566e8。analysis summaryの明確な同日台帳tsだけを比較、曖昧日時/finite補間/numeric0校正は別範囲。task90 in-progress/passfalse、旧89保持、全承認継続。

## AN090完了 — 分析のサイト最新値

AN090完了、公開v123/source4b07d14eaa9a48bc21546722561021904f5365ab、branch codex/sight-summary-recency。分析のサイト最新値で、同日の明示date・両ts finite正数を持つ台帳同士なら時刻の新しい候補を選ぶ。逆配列/古い記録のnative削除復元後も台帳/prefill/補間90へ分析最新80→90を一致。date優先・同ts後勝ち・欠落/不正/ts-only fallback・台帳対練習・空上下/0/用具距離/periodは既存仕様を保持。50の表示選択17行と一括123のみ。14scripts/全CSS・数学・採点半径・保存/handlers/依存/SWactivationは版/選択block以外exact。ChromeWK320375明暗900x3条件のbefore/before-complete/after/final/public各24で他分析HTML/latest/interp/regression/calibration不変、明確tsの80→90のみ、旧6fields/reload/errors0/実hit/open待機/値可視を確認。新6旧122red→6passed16.7s、checkall/lint/公式format成功、local336 passed (3.9m)、CI38418711075 clean checks/validate/deploy/Linux336 passed (6.4m)。final123native8/104は旧3+新記録/nudge0.6/undo/score/reloadexact/errors0。独立readonlyreview Critical/Important/Minor0、各engineで確定日時4records全24並び順/fallback22/空0文字0null4/練習混在2/配列保存不変を独立確認。実Linux/public25byte、frozen19byte+6allowlistedLF、held first15/canonical14一致。同じ元public122page/contextで記録中更新保留→finish4/banner123/旧全件→320新native/nudge3/解除/次矢2/offlineSWreload/finish5/結果分析履歴/reload/errors0。docs/codex/evidence/sight-summary-recency-v123へ原red/lint/任意format失敗・最終raw/原寸PNG/source/hashをbyte保持archive。旧89tasks/acceptance/sharedhiddenlock保持、費用/個人情報不使用、大目標active。物理phone/VoiceOver/fieldINP/実射/WKstrictOfflineは未証明。

最初のlintはtest内sightSummaryHtml未修飾2件、globalThis修飾だけでassert/app不変、final全336成功。赤testには未到達のdata-days selector誤記があり、現在DOMのdata-period=7dへ訂正してgreen/全336。任意focused formatでscripts50とledgerがwarn、source50は基点もprettierfalseと確認し広範49/39行整形を適用せず診断原文を保存、docsのみ整形し公式format成功。after/greenはbump前122、final/native/publicは123。未知日時の混在群全体の絶対最新、同日時/欠落の先頭末尾問題、finite補間の測定点の由来、numeric0の校正/snapshot空欄は未変更の別課題。

## AN091開始 — サイト値0を保持

前turnはAN090公開と全336/CI成功で進捗。基点b63bc68b6708badbf0ac82703fdbf463656ffbde、snapshot2式/校正prefill2式だけ、save/schema/math不変。task91in-progress/passfalse、旧90保持、全承認継続。

## AN091完了 — サイト値0を保持

AN091完了、公開v124/source17760d5370021124d4383941fd4033bc41ada5ed、branch codex/sight-zero-values。数値0のサイト値を練習開始snapshotと校正prefillで保持し、上下/左右とも—/空欄→0。50/60の4式だけnumeric0を明示し、文字0/null/empty/欠落/false/負数/文字/escapeは従来通り。校正保存は旧全marks prefix/他5fieldsを保持して新string0を追加、reload/練習snapshot0。practice start0→native1本finish→新session両軸string0/score/旧全件/reload保持。保存handler/schema/日時選択/補間は不変、全markers124一括。14scripts/全CSS・数学・採点半径・保存/handlers/依存/SWactivationは4式/版以外exact。ChromeWK320375明暗900のbefore/after/final/public各8で他record/sight/analysisHTML/latest/interp/regression/calibrationexact、snapshot/prefillの0だけ変化、旧6fields/reload/errors0/overflowなし/校正button44以上/実input可視を確認。corrected旧123red6→green6 passed (21.4s)、checkall/lint/公式format成功、local342 passed (3.9m)、CI38422877986 clean checks/validate/deploy/Linux342 passed (6.0m)。final124native8/104は旧3+新記録/nudge0.6/undo/score/reloadexact/errors0。独立readonlyreview Critical/Important0、各engine上下異なる型12組（±0/文字0/null/undefined/false/NaN/負数/text/HTML/Infinity/空白）で基点比較とcancel配列/保存不変。Minor文書方向表記は受入notesで訂正。実Linux/public25byte、frozen19byte+6allowlistedLF、held first15/canonical14一致。同じ元public123page/contextで記録中更新保留→finish4/banner124/旧全件→320新native/nudge3/解除/次矢2/offlineSWreload/finish5/結果分析履歴/reload/errors0。docs/codex/evidence/sight-zero-values-v124へ原helper/red失敗/訂正/最終raw/原寸PNG/source/hashをbyte保持archive。旧90tasks/acceptance/sharedhiddenlock保持、費用/個人情報不使用、大目標active。物理phone/VoiceOver/fieldINP/実射/WKstrictOfflineは未証明。

初plan helperはMarkdown backtickをJS template内でescapeせずSyntaxError、後続gitaddはpath不存在/commitはnothing、app編集前に停止。元start-initial-output保持、文字引用を訂正して設計commit後に実装。初red6のmatrixはglobalThis.dbがglobal lexical let dbへ届かずTypeErrorでも失敗、原log/context/testを保持。dbを明示globalcommentで参照しcorrected red6が本来の0差で失敗、green6/全342成功。追加欠落caseでは実property削除も検証。after/greenはbump前123、final/native/publicは124。計画書0→空欄は方向逆というMinorを—/空欄→0へnotes訂正。日時曖昧な最新/finite補間の値の由来、他legacy数値の意味は未変更の別課題。

## AN092開始 — 予測の採用実測と記録日

前turnはAN091公開/全342/CI成功で進捗、基点8ab3de6375bb1d33c6a6fa159b2a186317274f25。縦予測+source details/日時曖昧badge、core metadataだけ追加してmath/store保持。task92in-progress/passfalse、旧91保持、全承認継続。

## AN095開始 — UI v4 第1段階（見た目と記録画面）

2026-11-12、Claude（branch claude/sharp-faraday-bu8pii、版126据え置き）。オーナーの UI/UX 検討メモを参考資料として受け取り、設計 docs/design/ui-redesign-plan.md を作成。第1段階で変えたもの: style.css の色トークン（グラファイト＋セージ、ライト/ダーク/射場モードを1か所に統合）と文字の最小13px、scripts/20-scoring.js の zoneStyle を `--z-*` 変数へ、scripts/50-record-view.js のルーペ固定（body 直下の .lensLayer、150ms/6px 表示・400ms 精密）と矢番号の吹き出し・チップ番号・読み上げ（#arrowAnnounce）、scripts/30-target-svg.js の layoutArrowLabels/arrowLabelSvg と座標なしの矢を描かないガード、scripts/10-storage-native.js の lensSide と新規インストールの既定テーマ dark（テーマ未保存の既存データは auto）、scripts/70-gear-settings.js のルーペ位置設定と theme-color 同期。tests: fixed-lens.spec.js 新規、record-toast.spec.js をトースト廃止に合わせて意図的に変更、check-app に吹き出し配置の回帰、check-storage-contract に既定テーマの回帰。座標なしの M は分析経路の対応が要るため第2段階へ。1本目の記録でチップ行が伸びて画面が20pxずれたため、行の高さを最初から確保して解消。吹き出しの乱択検査（6000配置）で吹き出し同士の重なり0、矢の上に乗るのは矢の間隔が吹き出しと同程度（約24px）の11件（0.18%）。

全e2e（1回目）は 345 passed / 7 failed。fixed-lens 2件はテストが `globalThis.db` を参照していた誤り（db はグローバルの let で window のプロパティではない）で、既存テストと同じ `/* global db */` 指定へ訂正。history-actions（320px）5件は第1段階の文字拡大で履歴の行が画面下の固定タブの裏に入り、scrollIntoViewIfNeeded が「見えている」と判断してスクロールしなかったもの（db80f28 では5件成功、8ebaba8 で再現）。html に scroll-padding-bottom（固定タブ分）を加え、スクロールとキーボードのフォーカス移動でタブの裏に隠れないようにして解消。

## AN096開始 — UI v5（骨格から作り直す試作）

2026-11-12、オーナーが第1段階（PR #139）を「前の UI を引きずりすぎ」と評価。メモ末尾の「既存に合う最小限の改善から」に寄せすぎていたため、Fable に骨格から作り直す試作を依頼し、docs/design/v5/（prototype.html・design.md・shots・shoot.js）を作成。本番コード（scripts/・style・index.html・sw.js・tests/）は変更なし。途中でオーナーが5項目を承認し、スコア表は公認大会の採点用紙を参考にと指示。規則書（JAF 2024〜2025年版、WA Book 3 2026-01-27）を取得して該当条文を design.md 4.3 と ui-redesign-plan.md 8章に記載。撮影時の自動検査（横はみ出し・13px 未満・44px 未満）は最終 0 件、コントラストはダーク 7.04〜16.58・ライト 5.06〜17.19（Fable の報告）。主要10枚を目視確認しオーナーへ送付。

## AN096 段2 — 記録中の没入画面とスコア表

2026-11-12、段2 を実装（commit e2edd4d、branch claude/sharp-faraday-bu8pii、版126据え置き・未push）。変更: scripts/50-record-view.js（renderActive〜nudgeArrow を作り直し。scorecardHtml・curRowHtml・scorecardPlan・activeEditArr・openActiveMenu・openSessionMetaSheet・openShotMetaSheet・renderPausedRecord を追加、的の入力に「選択中は置き直し」「的の外で離すと取消」を追加）、10-storage-native.js（通知の位置を修正バーにも合わせる）、60-history-sight-view.js（編集開始の文言）、style.css・style.min.css（html.recording と段2の部品）、tools/check-app.js・check-ui.js、tests/e2e（25本を更新、3ファイル追加）、docs/design/v5/design.md、CONVENTIONS.md。検証: check:all 全OK、lint・format:check 成功、Playwright 372 passed (6.4m)。リスク: 記録中の画面は1画面に収める固定レイアウトで、端末の文字拡大や極端に低い画面（高さ 480px 未満）ではスコア表の領域が無くなる。矢印の移動量を 1mm に変えたので、旧来の「1目盛 = 的の直径/200」に慣れた利用者には小さく感じる可能性がある（大きな移動は的のタップで置き直す）。拡大鏡の大きさは段1のまま。次: 段3（点数入力・M 位置なし・点数だけ直す・座標のない矢の除外）。

## AN096 段3 — 点数だけの入力と座標のない矢

2026-11-12、段3 を実装（branch claude/sharp-faraday-bu8pii、版126据え置き・未push）。変更: scripts/50-record-view.js（sessionInputMode・scoreKeyDefs・applyScoreKey・clearManualScore・appendKeyArrow・pressScoreKey・openScoreOverrideSheet・impactNoDataHtml を追加、renderActive・renderActiveDock・refreshActive・openActiveMenu・curRowHtml・scorecardHtml・arrowMetaSummaryHtml・記録開始フォームを変更）、20-scoring.js（arrowHasPos・sessionHasPos を追加、sessionRescore が null 座標と手修正の矢を採点し直さない）、40-analysis-physics.js（sessionMetrics の入力から位置のない矢を除く、個人校正は位置のある記録だけ、画像保存に * の印）、45-analysis-core.js（理由別のずれの平均は位置のある矢だけ）、30-target-svg.js（plotSession の「着弾データなし」と注記）、60-history-sight-view.js（ノート詳細・サイトの最新記録の選び方）、10-storage-native.js（lastInputMode、auto の数値化）、style.css。採点の式・統計の式・保存済みの点数は変更なし。

位置のある矢の結果が変わらないことの確認: tools/check-coordless.js を、コードを変える前（commit 8de7271）に実行して、見本データ（70m 9回・18m 2回・50m 1回・フィールド 1回、旧判定の2回を含む）の sessionMetrics・sessionQuality・adviceFor・personalModel・sessionRescore・sessionsCsv・growthDashboard・personalBests・todayConclusion・conditionSplit・reasonBreakdown・computeTodaysResult・regressionAdvice・computePersonalPhysicsCalibration・sightInterp の出力を SHA-256（e62c17de…22c0）にした。変更後も同じ値。変更前のコードでは同じ検査の 22 項目が失敗（null 座標が的の中心として統計と再採点に入る、理由別のずれが位置のない矢で薄まる、など）し、変更後は 84 項目すべて成功。

検証: npm run check:all 全OK、lint・format:check 成功、Playwright 384 passed (6.6m)。既存 spec の変更は2本（record-labels: 本数 → 入力方法 → 開始 の Tab 順、record-immersive: メニューに入力方法がある）。画面写真は scratchpad/v5-stage3/ に 56枚。リスク: 実機未確認。y だけ null の壊れた旧データは位置なしとして統計から外れる（これまでは 0）。次は段4。

## AN096 段4・段5 — 記録タブの待機画面、記録の条件、今日の結果

2026-11-12、段4・段5 を実装（branch claude/sharp-faraday-bu8pii、版126据え置き・未push）。変更: scripts/50-record-view.js（renderRecord を 待機画面 renderRecordHome / 記録の条件 renderRecordConditions / 記録中 に分け、開始の出口を beginRecording に一本化。recordFastActionsHtml・renderPausedRecord・renderOnboarding・onboardWelcomeHtml・onboardSetupHtml・finishOnboarding を削除。todaysResultHtml と各行、summaryGamificationHtml、openSummary を作り直し）、scripts/49-todays-result.js（computeConditionComparison を追加。既存の関数は不変）、scripts/60-history-sight-view.js（詳細の比較の行へ comparison を渡す）、scripts/10-storage-native.js（openModal の swipe:false）、style.css（段4・段5 の層を末尾に追加、旧 .onboard* を削除）と style.min.css、tools/check-app.js・check-ui.js（旧い画面の文字列の検査を新しい画面へ）、tools/check-personal-best-copy.js（文言の検査へ作り直し）、tests/e2e。

挙動の変更（オーナー確認用）: 「前回」は日付の最も新しい記録（従来は保存順の最後）。距離の決まったラウンド（70m 72射 など）を選ぶと距離・的・1エンドの本数をそのラウンドに合わせる。記録の条件の初期値は前回のラウンドを含む（従来はラウンドだけ常に自由練習）。初回の専用2画面と「スキップ」を廃止し、帯の「条件を選ぶ」→ 記録の条件 に一本化（初回だけ 18m は 3射エンド）。結果の画面から 伸びの継続日数・「おつかれさまでした！」・連続記録の演出 を削除。

検証: npm run check:all 全OK、lint・format:check 成功、Playwright 401 passed (6.5m)。途中の全実行は 76 failed（結果の markup と文言・記録の条件への移動による既存 spec の不一致）で、27 本を新しい経路へ移した。app 側の修正が要った失敗は1件（記録の条件の「弓具を開く」が高さ 32px だった → 44px）。画面写真は scratchpad/v5-stage45/ に 64枚（375×812・320×640、ライト/ダーク: 待機画面 上/中/下・目標の行・初回・記録なし・記録の途中、記録の条件 上/下、結果 上/中/下、点数だけの結果）。

## AN096 段6 — ノート（履歴＋メモ）とノートの詳細

2026-11-12、段6 を実装（branch claude/sharp-faraday-bu8pii、版126据え置き・未push）。変更: scripts/60-history-sight-view.js（renderHistory をノートの一覧に、openHistDetail を全画面のノートの詳細に作り直し。noteItems・noteDayChanges・historyRowHtml・memoRowHtml・noteListHtml・notesGoalLineHtml・openTrashSheet・noteTagsHtml・noteConditionsHtml・openMemoDetail を追加、gamGoalRingHtml・gamificationHeroHtml・historyGroupedListHtml を削除）、scripts/10-storage-native.js（blankDb と normalizeDb に notes、sanitizeNoteList・sanitizeTagList・textOrJson、restoreTrash と trashTypeLabel に note、dataCounts に notes）、scripts/50-record-view.js（pageHeroHtml の history 分岐を削除、ui.histFilter に kind、画面名の行の「メモを書く」の出し分け）、scripts/70-gear-settings.js（読み込みの確認にメモの件数、データ欄の説明）、scripts/90-init.js（#btnNewMemo）、index.html（#btnNewMemo）、style.css（段 6 の層を追加、.historyHero と旧 .histDetailActions の規則を削除）・style.min.css、tools/check-app.js・check-ui.js（history-hero-trend の要求を外し、ノートの部品と hero が無いことを確認）、tools/check-security.js（メモの型の強制と、一覧・タグの HTML が利用者の文字列をエスケープすること）、tools/check-storage-contract.js・check-storage-roundtrip.js と tests/fixtures/storage/archery-note-v1-notes.json（notes・sess.tags・ゴミ箱のメモの互換、壊れた項目、ゴミ箱の往復、書き出し→読み込み・保存→再読み込み・自動バックアップ）、tests/e2e/notes.spec.js（新規）、既存 spec 10 本、CONVENTIONS.md、docs/design/v5/design.md 4.6。

データ: 追加のみ。db.notes は `{id, date, ts, text, tags?}`、sess.tags は文字列の配列（タグを付けた記録にだけキーができる）。SCHEMA_VER は 5 のまま。normalizeDb は notes が無い・配列でないとき空配列にし、文字列だけの項目はノートに包み、id の無い・重なった項目に id を付け、本文と日付を文字列に寄せ、本文を持てない項目（null・数値・配列）だけを落とす。`{"toString":1}` のような値で String() が例外になるため、オブジェクトは JSON にして残す。保存された点数・矢・既存のセッションの項目は書き換えない（メモとタグだけが詳細から書き込まれる）。

文言（前 → 後）: 履歴の冒頭「平均点が上向き、この調子を続けましょう。」ほか todayConclusion の言い換えと 練習・平均・最高合計 の枠 → 削除。「継続」「N日連続」「ベスト N日」・リング（今日/今週/今月）・「練習曜日を設定するとストリークが始まります」→ 「今週 1回 / 目標 3回・今月 264射 / 目標 300射・連続 2日」の1行。「練習履歴 N/N回」→ 月の見出し「2026年11月　練習 4回」。「絞り込み」→「弓具・ラウンドで絞り込む」、「用具」→「弓具」、「絞り込み解除」→「絞り込みを解除」。「N本」「平均 x.xx」→「70m・72射」と合計。「この絞り込みに合う記録がありません。フィルタを広げてください。」→「該当する記録はありません／絞り込みの条件を変えると表示されます。」。「まだ記録がありません。最初の1回を記録すると、ここに合計点とグルーピングの推移が並びます。」→「ノートはまだ空です／練習を記録して終了すると、日付の順にここへ並びます。練習のない日は「メモを書く」で書き残せます。」。詳細の「合計 (N本)」「平均/本」「10点」「X」の枠 → 「合計の内訳」（前半 / 後半 または エンド、10+X、X）。「編集」→「点数や位置を直す」、「画像保存」→「スコア表を画像で保存」、「削除」→「ゴミ箱へ移す」、「この練習記録を削除しますか？」→「この練習の記録をゴミ箱へ移しますか？ ノートの一番下のゴミ箱から元に戻せます。」、「削除しました。設定から復元できます」→「ゴミ箱へ移しました。ノートの一番下から元に戻せます」、「記録中のセッションがあります。先に終了してください」→「記録の途中のものがあります。先に終了してください」。

検証: npm run check:all 全OK（exit 0）、lint・format:check 成功、Playwright 416 passed (6.8m)。途中の全実行は 58 failed（一覧と詳細の markup・文言の入れ替えによる既存 spec の不一致）。app 側の修正が要ったもの: 戻るボタンが長い詳細の上へ流れて届かない → 上端に留めた。詳しい数値の欄に個人モデル（後の記録で変わる）を混ぜると score-input の「位置のある記録の数値は変わらない」の比較が崩れる → 数値だけを `history-detail-numbers` に分けた。タグは押した時点で保存する。既存 spec の変更: history-actions（下端の固定の帯が無いこと・上端の戻る・操作が 48px 以上で届くこと に作り直し）、history-layout（距離は切り替え、弓具はたたんだ欄、0射の記録）、history-round-collapse（距離の選び方と文言）、app-smoke（月の見出し・確認の文・ゴミ箱の件数）、gamification（ノートは1行だけ、練習曜日は設定で選ぶ）、legacy-rescore・record-home・score-input（合計は note-total、エンドの表はスコア表）、todays-result（一覧の目印）。画面写真は scratchpad/v5-stage6/ に 80枚（375×812・320×640、ライト/ダーク: 一覧 上/下（ゴミ箱）・目標の行・空・絞り込み3種、詳細 上/スコア表/着弾/条件/操作、点数だけの詳細 上/着弾データなし/操作、18m の詳細、メモ、新しいメモ 空/入力後、ゴミ箱）。リスク: 実機未確認。練習は ts を持たないため同じ日のメモとの前後は id から読んだ開始時刻による。次は段7。

## AN096 段7 — 分析の4分割（スコア / 着弾 / 比較 / 射型）

2026-11-12、段7 を実装（branch claude/sharp-faraday-bu8pii、版126据え置き・未push）。変更: scripts/50-record-view.js（renderAnalysis を作り直し。showAnalysisTab・openAnalysisFor・analysisScoreModel・analysisImpactModel・analysisEndRms・anComparable・anDiff1・valueStripHtml・analysisScoreHtml・analysisImpactHtml・analysisRefMetricsHtml・analysisGroupingTrendHtml・analysisCompareHtml・analysisCompareNotesHtml・analysisReasonHtml・analysisFormHtml・focusAnalysisControl を追加。focusAnalysisFilterControl・analysisFilterBarHtml・growthDashboardHtml・nextPracticeCardHtml・analysisKpiHtml・analysisTrendChartHtml・personalBestCard・conditionSplitCard・reasonBreakdownCard・todayConclusionCardHtml・analysisDetailsGroupHtml・historySummaryDetailsHtml・scoreTrendCard・setupPerformanceCard・analysisSightMarks・distanceSummaryHtml・impactNoDataHtml・groupingSummaryHtml を削除）、60-history-sight-view.js（groupingTrendCard・groupingTrendItem・distTrendCard を削除、scoreDistCard・monthlyCard を罫線の見出しの作りへ、sightRecordsOverviewHtml を追加して renderSight の下端に置く、「分析で見る」は openAnalysisFor）、47-form-view.js（formTrackingCard の見出しと文、formScoreLinkHtml の文）、30-target-svg.js（plotSession に opts.idPrefix と opts.plain。既定の呼び出しは従来どおり）、70-gear-settings.js（設定の「ゲーミフィケーション」にバッジ一覧）、index.html（#analysisSubTabs）、style.css。

統計: 20-・40-・45-・46- の計算は変えていない。分析の数値は sessionMetrics（robustStats）の全射の値（A）をそのまま読む。追加したのは表示用の集計（同じ条件の合計の平均・不偏標準偏差・直近3回とそれより前の平均、前半/後半の平均、エンド別の平均、エンドごとの sampleStats の RMS）だけ。保存された点数は読むだけで、検査は画面を通ったあとの localStorage が見本と同じであることを確かめる。

文言（前 → 後）: 「練習の傾向 / 平均点が上向き、この調子を続けましょう。」「平均点がやや下がり気味、本数を安定させましょう。」「グルーピングは安定、この調子を保ちましょう。」→ 削除（5回以上のときだけ「直近3回の平均は A 点、それより前のN回の平均は B 点で、差は ±D 点です。」）。「練習のまとめ / 数値で振り返る / 信頼度 高・中・低・参考」「前回から +0.20点」「グルーピング 改善 0.3cm」「フォーム 記録待ち」→ 削除。「次回試すこと」と各提案 → 削除。「比較する条件 / 用具・距離・期間」→ 条件・弓具・期間。「平均点 / 移動平均 ↑ +0.05」「矢の集まり具合（グルーピング） 比較待ち」→ 平均・直近・最高と「対象: …」。「風の有無で比べる … 風待ちやエイムオフの効果を検討できます。」→「風の強い日と弱い日」＋平均・回数・差・「差が風によるものとは限りません。」。「外れた理由の傾向 … 次の練習の重点候補になります。」→「外れた理由の印」＋「印の数は原因を示すものではありません。」。「最新の中心 …（センター付近 / 軽い偏り / 偏り強め）」→ 削除（中心のずれは距離と向きの数値だけ）。「射形トラッキング」「まだ射形記録がありません。カメラを横に置いて数射解析してみましょう。」→「射型の記録」「射型の記録はまだありません。カメラを横に置いて数射を撮ると、ここに並びます。」。「リリースが安定していた日の方が平均 X 点/本 高い傾向です。」→「差（リリース安定の日 − ドリフト多めの日）は ±X 点/射です。…射型が原因とは限りません。」。単位の「本」は分析の中で「射」にそろえた。

検査: tools/check-analysis-view.js（新規。4つのタブの HTML を見本データから組み立て、使わない語 19・壊れた値・対象の行・5回の境目・B/C が details の中だけ・条件の違う2回に差が無いこと・集計の値を確認）。tools/check-score-trend.js は対象の「直近の得点」カードを廃止したため削除。check-app.js・check-grouping-interpretation.js・check-analysis-core.js・check-coordless.js は切り出す位置と、廃止した表示関数の検査を新しい関数へ付け替えた。e2e: analysis-tabs.spec.js（下線タブの切り替えと aria-current、キーボード、射型、使わない語、記録なし、320×640 のライト/ダーク）と analysis-figures.spec.js（スコアの数値と対象の行、傾向の文の境目、着弾の統計を sessionMetrics の値と照合、B/C は開いたときだけ、点数だけの記録、既定の選択、比較の表と差、条件が違う2回、分析で見る）を追加。analysis-details・analysis-filter-focus・analysis-form-context・analysis-grouping-evidence・analysis-sight-filter・build-week-growth・sight-summary-recency・gamification・form-diagnostics・form-secure-context・score-input を新しいタブと移動先へ移した。

検証: npm run check:all 全OK（exit 0）、lint・format:check 成功、Playwright **E2E**。途中の全実行は 10 failed（射形の記録が 射型 のタブへ、バッジ一覧が設定へ、「着弾データなし」が 着弾 のタブへ移ったことによる既存 spec の不一致）で、app 側の修正が要った失敗は無い。画面写真は scratchpad/v5-stage7/ に 88枚（375×812・320×640、ライト/ダーク: 各タブの上と下、比較用の指標を開いた状態、着弾データなし、比較の同条件・条件違い・点数だけ、射型、移動後のサイト値の記録）。リスク: 実機未確認。分析の絞り込みでサイト値の記録を見ることはできなくなった（弓具 > サイト で弓具を選ぶ）。次は段8。

## AN096 段8 — 弓具（セッティング / サイト）と設定

2026-11-13、段8 を実装（branch claude/sharp-faraday-bu8pii、版126据え置き・未push）。変更: scripts/70-gear-settings.js（renderGear を仕様表・変更の履歴・ほかのセッティングに作り直し。recordingSetupId・gearViewSetup・gearSpecRows・gearSpecOtherRows・gearHistoryEntries・gearHistoryHtml を追加、gearPrecisionHtml・spineGuidanceHtml を事実の文に、openGearForm・openSetupWizard を全画面の入力に、openSettings を全画面の4組に作り直し。settingsSegHtml・settingsRowHtml・settingsLinkHtml・reopenSettings・openSettingsTrash・lastBackupText を追加。gearHeroHtml・setupComparisonHtml・openGearDetail を削除）、scripts/60-history-sight-view.js（renderSight を作り直し。sightDistRows・sightScaleTicks・sightScaleSvg・sightDistRowHtml・sightHorizontalNoteHtml・sightAdviceModel・sightAdviceHtml・sightCentreRows・sightCentreDriftHtml・sightBasisRowsHtml を追加、sightPredictionHtml・sightLedgerHtml の見出しと文、校正と記録のシートの文、ゴミ箱の「元に戻す」に beginActiveWorkflow/endActiveWorkflow）、scripts/50-record-view.js（pageHeroHtml・heroMetricHtml を削除、ui.gearSel、サイト値の記録の見出し、案内の文）、scripts/10-storage-native.js（nativeReadinessHtml を行の一覧に、容量の文）、scripts/40-analysis-physics.js・47-form-view.js（語だけ: 射形→射型、用具→弓具）、index.html（説明文の語）、style.css（段 8 の層）・style.min.css。

計算: 20-・40-・45-・46- の式は変えていない。調整の目安は adviceFor・sightDecision・judgementFor の結果を読むだけで、方向と量は計算し直さない。tools/check-coordless.js の 84 checks（位置のある矢の統計・サイト判断・CSV のハッシュ）は一致のまま。保存形式も変えていない（足した設定は無い。ui.gearSel は保存しない）。矢の外径は、表示が線の判定に使う直径と一致することと、編集しても保存済みの記録の arrowR と点数が変わらず、次に始める記録だけが新しい半径になることを e2e で確かめた。

文言（前 → 後）: 「用具 / いつものセッティングを残す」と 登録・入力材料・直近使用 の枠 → 削除。「機材台帳」 → 仕様表と「ほかのセッティング」。「演算入力の充実度: 高（83%）」「次に測ると効く項目」 → 「サイトの予測と換算に使う 12項目のうち N項目が入力済みです」「未入力: …」。「スパイン初期候補 … 柔らかめ寄り — …確認してください」 → 候補の番手・計算に使った値・いまの番手との差。「用具比較 …判断が安定します」 → 削除（分析 > 比較）。「サイト調整 / いまの提案 / 調整不要・判断保留 / 信頼度 高」 → 「調整の目安」の 左右・上下（動かさない / 右へ 1.2クリック / 保留 / 判定できない）と数値の文。「調整アドバイスの全体像」「判断の根拠」（判断信頼度・個人モデル・次のアクション）「モデル診断・校正状況」（個人補正データ 高（%）・個人データ準備度・物理校正） → 「計算の内訳」（初速・矢の重さ・過去の中心・回帰・履歴からの換算。数値と件数だけ）。「サイトマーク予測（上下）/ 一致度 98%」 → 「記録していない距離の予測」と出どころ・決定係数。「校正モード …個人補正が強くなります」 → 「校正する」「前の記録は残ります」。「初回セットアップ …大丈夫です。…精度が上がります」 → 「最初のセッティング」「名前だけで登録できます」。設定: 「危険域」「バックアップ推奨 …安心です」「月1回の保存ペースは良好です」「月1回のバックアップ習慣がおすすめです」 → 削除し、注意書きを操作の行へ。「バックアップ保存 / 読み込み / CSV出力 / 今すぐバックアップ / 選択したバックアップを復元」 → 「バックアップを書き出す / バックアップから読み込む / 表計算用に書き出す（CSV）/ いま控えを残す / 選んだ控えに戻す」。「ゲーミフィケーション / ストリーク・バッジ・目標を表示」 → 「練習の目標と連続記録」。「射形トラッキング（ベータ）」 → 「射型の記録（試験中）」。OFF/ON → 切/入。「削除しました。設定から復元できます」 → 「ゴミ箱へ移しました。設定 > データ のゴミ箱から元に戻せます」。

検査: tools/check-gear-sight-view.js（新規。仕様表・履歴・目盛りの図・調整の目安・予測の HTML を見本データから組み立て、使わない語 26・壊れた値・値の一致・「動かす」が sightDecision の判定と一致することを確認。設定はソースの文言と注意書きの位置）。check-app.js・check-ui.js は、消した枠（pageHero・nativeStack の利用）と変えた語に合わせて更新。check-pwa-update-flow.js のゴミ箱の検査は、一覧を持つ 60- を読むようにした。e2e: 新規 gear-sight-settings.spec.js 11本（仕様表が保存値と一致、表示の切り替えと「記録に使用中」、矢の外径の編集は新しい記録だけ、ゴミ箱へ移して設定から戻す、目盛りの図が台帳の値、調整の目安の文、設定の2つの入口、注意書きの位置、テーマ・射場モード・拡大鏡の位置、320×640 のライト/ダーク）。移した既存 spec: app-smoke（仕様表・切/入の選択肢）、modal-swipe（設定は全画面になったので、下へ引く操作はノートのゴミ箱のシートで確かめる。全画面の設定に取っ手が無いことを追加）、modal-swipe-followup（天気・風・メモのシート）、record-toast・gamification・build-week-growth・form-diagnostics（選択肢の class、控えを書き切ってから前の状態を取る）、sight-ledger-layout・sight-summary-recency（設定のゴミ箱から戻す）、sight-prediction-provenance（予測は折りたたみの外）、analysis-sight-filter（サイト値の記録は枠ではなく行）、analysis-tabs・form-secure-context・analysis-form-context（語）。

検証: npm run build:web-assets・check:all（exit 0）・lint・format:check 成功、Playwright **E2E**。途中の全実行は 28 failed（設定の全画面化と markup・文言の入れ替えによる既存 spec の不一致。app 側の修正が要ったもの: check-pwa-update-flow が見ていたゴミ箱の復元の保護を、共通の一覧へ移した）。画面写真は scratchpad/v5-stage8/（89枚、変更前 12枚は before/）。全画面の文字 13px 以上・押せるもの 44px 以上・横のはみ出し無し・NaN/undefined 無しを撮影時に確認。

## AN096 段9 — 整理とそろえ直し

2026-11-13、段9 を実装（branch claude/sharp-faraday-bu8pii、版126据え置き・この段のコミットは未push。sw.js・版・保存形式は変えていない）。変更: scripts/40-analysis-physics.js（画面から呼ばれない表示の関数と、そこからしか使われない補助を削除。groupSummaryHtml から「演算信頼度」の行を外し、「公式の値」を「正式な値」に）、45-analysis-core.js（growthDashboard・nextPracticeSuggestions・todayConclusion・validGrowthRows を削除）、48-gamification.js（goalRingOffset を削除）、49-todays-result.js（注記だけ）、50-record-view.js（openSummary の折りたたみを sessionSightFoldHtml に。growthBefore の受け渡しと trGrowthBeforeFor・setupSystemSummary・actionFaceLabel・groupingMetricText を削除）、60-history-sight-view.js（sessionSightFoldHtml を追加。openHistDetail の折りたたみを同じ関数に。driftText を削除）、70-gear-settings.js（変更の履歴の行を 項目名 / 変化 に分ける parts、控えの選択肢を日時だけに）、10-storage-native.js（snapshotWhenText・snapshotCountsText。NATIVE_CHANNEL を削除）、style.css / style.min.css、CONVENTIONS.md、docs/design/v5/design.md（4.8）。

計算: 20-・46- は触っていない。40- と 45- は、どの画面からも呼ばれない関数を消しただけで、残した関数の式は変えていない。tools/check-coordless.js の見本の値（位置のある矢の統計・サイト判断・CSV のハッシュ）は、消した関数の出力（次の一手・散り方の文・条件メモ・成長の要約・今日の結論）と「演算信頼度」の行を見本から外したため置き換えた。置き換える前に、段8 の終わり（0ff6629）のコードで同じ項目を集め、表から同じ行を取り除いた値が、いまのコードの値と一致することを確かめた（ffb9c6d7…）。84 checks は成功のまま。

文言（前 → 後）: 今日の結果とノートの詳細の折りたたみ「動かすべきか / サイトを触る前の判断」「サイト調整の提案」「判断: 動かす — …」「判断信頼度: 高（%）」「演算信頼度」「個人モデル: 過去と一致 — …」「次のアクション 1. …」「次の重点: …」「精度向上: …」「縦長のグルーピングです…原因になりやすいです」 → 弓具 > サイト と同じ「左右 動かさない / 上下 右へ 1.2クリック」「着弾中心は 左 0.4cm・上 1.2cm です（位置のある 72射）。95%区間は …、中心が的の中心にあるとしたときにこれだけずれる確率は 55% です。」「同時の検定で 5% 未満になり…のときだけ「動かす」としています。」と、「着弾の数値」の行。位置のある矢がない記録は「着弾データなし。位置のある矢がない記録のため、着弾中心からの目安は出せません。」。「外れ値候補は…公式の値には使いません」 → 「…正式な値には使いません」。設定 > データ の控え「11/12/2026, 9:00:00 AM（練習9 / 弓具2 / サイト4）」 → 選択肢「2026/11/12 9:00」＋「この控えの中身: 練習9・セッティング2・サイト4」。変更の履歴「プランジャー硬さ/位置 ばね 弱 → ばね 中」（右寄せ1文） → 「プランジャー硬さ/位置」/「ばね 弱 → ばね 中」（左寄せ2段。読み上げと検査の文は同じ）。

CSS: scripts と index.html のどこにも出てこないクラス（176 個）を含むセレクタ 552・規則 475、使われていない @keyframes 8、行き先のなくなった注記を削除（style.css 164KB → 113KB、style.min.css 125KB → 86KB）。消す前後で 266 枚の画面写真（記録・記録の条件・ノート・ノートの詳細・今日の結果・分析4タブ・弓具・セッティングの入力・サイト・設定・過去の記録を直す画面、375×812 と 320×640、ライト / ダーク）をバイト単位で比べ、違いは設定の「ブラウザ全体の割当」の数値（実行ごとに変わる）の3枚だけ。そのあと: 折りたたみの印を右端の ＋ / − に統一、変更の履歴・折りたたみの中の数値・記録中の主ボタン（320px）・スコア表の直す行の高さ・条件の欄（340px 以下は1列）・修正バーの説明（見出しの下の行に全文）を直した。

検査: tools/check-gear-sight-view.js に、今日の結果とノートの詳細の折りたたみの検査を追加（位置あり / 点数だけ / 位置 2射 / セッティングなし。使わない語 26 と旧い枠の語 14、目安の HTML が サイトの画面と同じであること、点数だけの記録に数値が出ないこと。160 → 293 checks）。消した関数の検査を tools/check-analysis-core.js・check-grouping-interpretation.js・check-coordless.js・check-gamification.js・check-app.js・check-ui.js から外し、残した関数（aggregateByPeriod・conditionSplit・analysisImpactModel・trHasGroupingEvidence など）の検査は残した。e2e: finish-metrics-sharing（growthBefore の受け渡しを外した）、analysis-grouping-evidence（消した3関数の呼び出しを、グルーピングに入る記録の数の確認に替えた）、summary-order（`.decisionCard` の確認を、折りたたみの中の調整の目安 1つ に替えた）、sight-prediction-provenance（折りたたみの印を 山形の回転 から ＋ / − の確認に替えた）、gear-sight-settings（結果とノートの詳細の折りたたみが サイトの画面と同じ文になること・旧い語が無いこと・点数だけの記録に数値が出ないことを 375 と 320 で確認する2本を追加）。

検証: build:web-assets（style.min.css 86.8KB）・check:all（exit 0）・lint・format:check 成功、Playwright 449 passed (6.7m)。途中の全実行は 10 failed（上の summary-order 7・sight-prediction-provenance 3）と、修正バーを短い画面で詰めた案での 17 failed（correction-entry・correction-exit の「下端から 7px」「完了は 48px」の決まりに触れた。詰めるのをやめ、矢印と完了の大きさ・下端の余白は元のままにした）。画面写真は scratchpad/v5-stage9/（before 240枚・after・CSS を消す前後の mid / mid2 各 266枚）。

## AN096 段9の検証・独立レビュー・版上げ準備

2026-11-13、親（Claude）が段9を検証（check:all・lint・format:check 成功、Playwright 449 passed）し push。全エンド確定後に空の「入力中のエンド」行が残る問題を直した（10e7b5f、scorecard・score-input の e2e に確認を追加）。

独立レビュー2件（結論を渡さず差分だけを渡した）。記録・採点・保存の範囲: 矢円と採点の半径は初回の配置・置き直し・1mm 移動・拡大鏡・描画で同じ（`activeArrowR` → `sessionScoringRadius`）、旧データの編集でも arrowR を書き足さず点数を書き換えない、座標のない矢は図・統計・再採点から外れている、を確認。指摘: (1) 過去記録の編集を中断している間にノートの詳細からメモ・タグを書く、またはゴミ箱へ移すと、編集を終えたときに写しで置き換わり消える・戻る（高）、(2) 記録画面の距離と自作ラウンドの値が esc されていない（低。CSP でスクリプトは止まる）、(3) 「点数だけ直す」の矢は的の図に印が無い（文書化された例外。オーナー判断）、(4) 拡大鏡の層が終了後も DOM に残る・PointerEvent の無いブラウザでの重複リスナー・ui.zoom の持ち越し（低。未修正）、(5) 見本データの保存点数が座標と合わない（main から既存）。ノート・サイト・弓具・設定の範囲: 削除した関数の呼び出し残りなし（tools/diagnostics/verify-v96-worker-update.cjs だけ。npm から呼ばれない）、利用者の文字の esc は確認した全画面で問題なし、`sightAdviceModel` は `adviceFor`・`sightDecision`・`judgementFor` を読むだけ。指摘: (6) 同じ日の後の回がノートの詳細で前の回として中心の移り変わり・比較に入る（中）、(7) 弓具の変更履歴の壊れた1件でノート一覧が空になる、(8) サイト値のカンマ小数を台帳と予測で別々に読む（予測側は main から既存。未修正）、(9) CSV 書き出しがバックアップの「最後の書き出し」を更新する、(10) 書き出し後に「選んだ控えに戻す」が別の控えを戻す（main から既存）。

修正: (1) 編集の途中はノートの詳細のメモ・タグを読み取りだけにし、直す・ゴミ箱へ移すを出さない（aa538c9）。(2) esc（aa538c9）。(6) `sessionsAsOf`（日付が前、または同じ日付で先に保存した記録）を 50- に置き、ノートの詳細の母集団と `sightCentreRows` で使う。(7) 変更の配列からオブジェクト以外を除く。(9) CSV は `lastBackupAt` を書かない。(10) 控えの選択肢を作った時刻で指す（571e22b）。各修正に e2e を追加（notes.spec.js 4本・gear-sight-settings.spec.js 1本）、修正を外すと失敗することを確認。

版上げ: `npm run version:bump` で 127（APP_VER・version.json・sw.js `archery-note-v127`・package.json / package-lock.json）、check:version 成功。CHANGELOG に v127。検証: build:web-assets・check:all（exit 0）・lint・format:check 成功、Playwright 454 passed (6.7m)。

次: オーナーの承認後に PR #139 をマージし、Pages の version.json が 127 になることを確かめる。リスク: 画面の全面的な作り直しで、実物の iPhone（Safari）での確認は未実施（Playwright の Chromium・モバイル寸法のみ）。

## AN096 公開前の追加（オーナー判断）と CI の修正

2026-11-13、オーナー判断で3点を追加。(1) 手で直した点数（manual:true）の矢に的の図で * を付ける（`manualMarkSvg`、記録中・結果・ノート・分析）。(2) 見本データの点数を位置から `scoreAt` で決める（入れ済みの見本は書き換えない）。(3) サイト値を `parseSightNumber`（NFKC・小数のカンマ・先頭の数）で読む読み方に統一（台帳・目盛り・予測・調整の目安・校正・表示）。

CI: PR #139 の validate は段4・5の push から失敗していた（check:ui「Screenshot too small for iphone-390: 9865 bytes」）。親が各段で PR の CI を確認していなかった。原因は CI に日本語フォントが無く、v5 の暗く平らな記録タブの PNG が 12000 bytes を切ること（日本語フォントを外した fontconfig で再現: 7088 bytes）。判定を「中身を隠した背景だけの画像と比べ、色の違う画素が 1% を超える」に変更（node:zlib で PNG を読む。依存なし）。白紙で 0.0% と失敗することを確認。

検証: check:all（exit 0）・lint・format:check 成功、Playwright 456 passed (6.9m)、配布版 e2e 454 passed（追加前）。

## 公開 v127（AN-096 UI v5）

2026-11-13、オーナー承認（「いいよ」）後、PR #139 の CI validate 成功（7dac094）を確かめて main へマージ（fea13c8）。main の CI と Pages の配信のあと、`version.json` が `{ "v": 127 }`、`sw.js` が `archery-note-v127`、公開ページを Chromium（390×844・モバイル）で開いて APP_VER 127・見出し「記録」・タブ 記録/ノート/分析/弓具・コンソールのエラー 0 件を確認。AN-096 を passes:true にした。

次: 実物の iPhone（Safari）での一巡と、v126 からの更新で旧データがそのまま読めることの確認。

## v127 のオーナー確認

2026-11-13、オーナーが公開版 v127 を確認（「確認しました。いい感じです」）。UI v5（AN-096）の作業はここで区切り。低い優先度の残りは progress.md に記録。

## AN-097 v127 後の小さな後片付け（版128）

2026-11-13、独立レビューで残した低い指摘を片付けた。記録画面を出していないときに拡大鏡の固定レイヤーと（PointerEvent の無いブラウザの）window のマウスの受け口を外す `teardownTargetInput`、描き直しで受け口を付け替える `detachTargetWindowMouse`、中心の拡大を記録ごとにする `ui.zoomFor`、@container の無いブラウザで高さを測って欠けたスコア表を隠す `watchCrampedScorecard`。tools/diagnostics/verify-v96-worker-update.cjs の `scoreTrendCard` は、固定した過去のコミットを配って動かす履歴の検査なので変えていない。tools/check-app.js の静的検査は `classList.toggle` の書き方の変更に合わせた。

検証: check:all（exit 0）・lint・format:check 成功、Playwright 460 passed (6.9m)。tests/e2e/record-teardown.spec.js の4本は、修正を外すと4本とも失敗することを確認。版128（npm run version:bump、check:version 成功）。

## 公開 v128（AN-097）

2026-11-13、オーナー承認後、PR #141 の CI 成功（19ded1a）を確かめて main へマージ（57728a4）。Pages の `version.json` が `{ "v": 128 }`、`sw.js` が `archery-note-v128`、公開ページを Chromium で開いて APP_VER 128・タブ4つ・コンソールのエラー 0 件。AN-097 を passes:true にした。

## AN-098 射型の記録 段A（正確さ。版128据え置き・未公開）

2026-11-14、射型の記録の測定を、画面の形（縦長・横長・中央固定）によらないものにした。変更: scripts/46-form-core.js（`formRefScaleX`、`computeFormMetrics` の frame 引数と正方形の画素の角度、`formShotArmAngle`、`formPreReleaseWindow` の端点、`judgeArrowCheck` の発射前の証拠、`formCaptureConditions`・`formMergeCaptureConditions`・`formRecordGeometry`・`formComparableRecords`、`formScoreLink`・`formRecordInsights`・`formTrendSeries` の版）、scripts/47-form-view.js（画面の大きさを core へ渡す、撮影条件を記録に添える、保存する値の丸め、同じ版だけの比較、撮影条件の行）、scripts/49-todays-result.js（アンカーの副軸を同じ版だけで）、tools/check-form-core.js（合成の画素座標の時系列ほか）、tools/check-storage-contract.js、tests/e2e/form-geometry.spec.js、docs/design/form-tracking-accuracy.md、AGENTS.md（正本の表に1行）。

修正前後の数値（合成、実射なし）: 同じ画素の姿勢の anchorNorm は 横長 0.176 → 0.176、縦長 0.524 → 0.176。3射の時系列は 横長 3射 → 3射（リリース 3333/8033/12733ms で同じ）、縦長 0射 → 3射（同じ時刻）。中央固定は切り出しの座標を画面全体へ戻しているので修正前から横長と同じ。

検証: check:all（exit 0）・lint・format:check 成功、golden:form-fixtures は oblique-single-release retained=1（4457.414ms/close）・scene-cut-arrow-retrieval retained=0 で変化なし、Playwright 462 passed (6.2m)（460 + 新しい2本）。fixture の `coreSha256` は取得時点の core の控えで、現在の core とは照合していない（README のとおり）ので更新していない。

リスク: 実射では未確認（AN-001）。新しい記録の肘の角度は旧記録と測り方が違う（版で分けて比べない）。既存の検査1件（発射前のサンプルなしで「発射と一致」）の期待値を替えた。次: 親の検証、公開はオーナーの承認後。段B（結果の読みやすさ）。

## AN-099 射型の記録 v2 段1〜2（解析器。版128据え置き・未公開）

2026-11-14、v2 の設計（docs/design/form-v2/design.md）の段 1〜2 を実装した。オーナーの決定: v2 の設計で進める、離れがはっきりしない射は数えず候補で返す、保持の姿を保存する、cm は任意の身長で画面が直す、合図の音は既定で切、旧記録は別の一覧、既定の 6 項目は設計どおり。

変更: `scripts/44-form-analyze.js`（新規。グローバルは `FormAnalyze` だけ。DOM・db・時計・乱数を使わない純関数。撮影の画面からはまだ呼ばない）、`tools/form-analyze-loader.js`（Node から読む入口）、`tools/form-analyze-fixture.js`・`tools/check-form-analyze.js`（検査 14 件、約 5 秒）、`tools/form-bench/adapters/v2-analyzer.js`（独立したベンチマークへの橋渡し。このフォルダで触ったのはこの 1 本だけ）、`index.html`・`sw.js`・`tools/check-app.js`・`tools/check-ui.js`・`tools/build-native-web.js`・`tools/check-distribution.js`・`CONVENTIONS.md`（スクリプトの登録。15 本）、`package.json`（`check:form-analyze` を足し、check:all に入れた）、`docs/design/form-v2/algorithm.md`・`design.md`、`tasks.json`、`progress.md`。`scripts/46-form-core.js`・`47-form-view.js`・保存形式・版・sw.js のキャッシュ名は変えていない。

下書き（sketch/analyze-sketch.js）との違い: 離れの位置を「いちばん大きく動いた瞬間」ではなく、保持の位置から動いたまま戻らない「変わり目」（引き手の手首と肘の累積和）で決める。弓手の下がりを手首と肘で見る（しきい値 0.15 → 0.45 胴）。手首の隠れを `visibility` の落ち込みで外し、肘から補完する。左右の入れ替わりを戻す。人の入れ替わりで区間を切る。構えの門に「引き手が顔の所にある」（G3）を足す。弓を下ろしながらの引き戻しを見分ける。アンカーは引きの形（最小躍度）の当てはめで決める。離れの動き始めは「力がかかって動き出す」形の当てはめ。その回の型と比べて候補に `likely` を付ける（数には入れない）。頭や胴が同時に動いたら離れにしない。重ね図用の姿を返す。`weak: true`（数には入れるが時刻は粗い射）は無くした。

数値（独立したベンチマーク、種 1〜5、ベンチマークは commit 1bf83bd。実射なし）: core 390 射 → 下書き 当たり 253（適合率 0.68・再現率 0.65）、v2 382 射と数えて当たり 381・外れ 1・候補 8（適合率 1.00・再現率 0.98）、いまの仕組み 29 射と数えて当たり 1。引き戻し 66 回を射に数えたもの 0。射のない場面 25 回とも 0 射。全部の群 1,170 射 → 1,115 射と数えて当たり 1,113・外れ 2・候補 55。離れの時刻（core）偏り +28ms・95% で 79ms。保持の長さ（core、「手が止まった」の正解と比べる）中央値 0.11 秒・95% で 0.47 秒。素材映像 3 本（Pixabay）: 2 本は 0 射で期待どおり、1 本（斜め後ろの高い位置）は 1 射を数えられず。

届いていない基準（algorithm.md 7.5。基準は変えていない）: 名目のゆれで射数がぴったりの回 89%（97%）、離れの 95% 79ms（40ms）、アンカー・保持の 95% 0.45・0.47 秒（0.20・0.22 秒）、難しい場面の再現率（weak-release 0.33・rapid-fire 0.40・drop-arm 0.87・occluded-draw-hand 0.87）、数えた射の外れ 2 件。検査用の合成（ゆれ 胴の 1.2%）では、再現率・適合率 1.00、離れの 95% 15〜23ms、保持の 95% 35〜57ms、不変性（縦横・左右・時刻・大きさ）1e-6、10.4 分・30fps を 0.27 秒。

検証: check:all（exit 0）・lint・format:check 成功、`npm run check:form-analyze` 14 件成功、`npm run bench:form -- --adapter tools/form-bench/adapters/v2-analyzer.js --with-real` と `--adapter current --with-real`（どちらも種 1〜5、全部の群）。Playwright e2e は回していない（画面とアプリの動きを変えていない。足したスクリプトはグローバルを 1 つ定義するだけ）。

リスク: 実射では未確認。合成のゆれが現実より大きいか小さいかで、未達の重さが変わる。離れの動きの形と、肘が離れで大きく動くことは仮定。`"bodyMoved"` の決まりは素材映像 1 本を見て入れた。速射（保持 0.4 秒未満）はほとんど候補になる。index.html に 1 本足したので、次の公開は版上げと一緒に。次: 親の検証、オーナーに algorithm.md 9.1 の 4 点を決めてもらう、段 3（記録 v2）。

## AN-100 射型の記録 v2 段3〜6（アプリへの組み込み。版128据え置き・未公開）

2026-11-14、v2 の設計（docs/design/form-v2/design.md）の段 3〜6 を実装した。撮影はランドマークをメモリのバッファにためるだけになり、終わってから `FormAnalyze.analyzePacked` にまとめて渡す。実時間の検出器（`stepFormPhase` など）は、利用者の撮影では使わない（コードと検査は残した）。

変更: `scripts/44-form-record.js`（新規。`FormV2`: バッファ、射数の目安、置き方の確認、記録 v2 の組み立て・読み分け・射数の直し、比較、比べてよい回、文字）、`scripts/47-form-v2-view.js`（新規。画面）、`scripts/47-form-view.js`（カードを v2 へ。以前の記録は `formLegacyRecordsHtml` として別の区切りに。入口は `formDebug` が入のときだけ以前の撮影画面）、`scripts/44-form-analyze.js`（`FLOORS` に時間と離れのあとの床を足し、既定の項目を `COMPARE_KEYS` に分けた。これまでの結果は不変）、`scripts/10-storage-native.js`（`formHeightCm`・`formCountSound` をキー単位で補う）、`scripts/50-record-view.js`（切の案内、ヒントから射型のタブを直接開く）、`scripts/70-gear-settings.js`（身長の欄、検証用の設定の説明）、`style.css`・`style.min.css`、`index.html`・`sw.js`（`APP_SCRIPTS` に 2 行。キャッシュ名と版は変えていない）、`tools/check-app.js`・`check-ui.js`・`build-native-web.js`・`check-distribution.js`（17 本）、`tools/check-globals.js`（`Float32Array`・`WebAssembly`）、`tools/check-analysis-view.js`、`tools/check-form-record.js`・`tools/form-record-loader.js`（新規）、`tools/check-storage-contract.js`・`check-storage-roundtrip.js`、`tests/fixtures/storage/archery-note-v1-form-analyses-v2.json`（新規）、`tests/e2e/form-v2.spec.js`・`tests/e2e/fixtures/form-v2-stream.js`（新規）、`package.json`（`check:form-analyze` に記録の検査を足した。依存は変えていない）、`CONVENTIONS.md`、`docs/design/form-v2/design.md`（11 章）、`tasks.json`、`progress.md`。

書き換えた e2e: `tests/e2e/form-secure-context.spec.js` の 2 本（https でない開き方は、確認ダイアログと以前の撮影画面ではなく v2 の「困ったとき」になった。姿勢推定もカメラも呼ばないこと、保存した動画へ進めること、ループバックでは置き方の画面まで進むことは同じように確かめる）、`tests/e2e/analysis-tabs.spec.js` の 1 本（切のときの文が「設定で入にする」から、その場の「入にする」に変わった）、`tests/e2e/analysis-form-context.spec.js` の 1 か所（説明の段落を、以前の記録の区切りの中で探す）。`form-diagnostics.spec.js`・`form-geometry.spec.js` は変えていない。

検証: `npm run build:web-assets`、`npm run check:all`（exit 0）、`npm run lint`、`npm run format:check`、`npm run check:form-analyze`（14 件 + 13 件）、Playwright 481 passed。画面の写真 124 枚と検査 0 件。

リスク: 実射・実機では未確認。合成の射手は腕の形が単純で、置き方の印（`rho`）は「やや斜め」と出る。時間と離れのあとの項目のゆれは仮の値。検証用の設定が入のあいだは以前の撮影画面が開く。次: 親の検証、オーナーの確認（progress.md の「決めてほしいこと」）、実地の確認（design.md 6.3）、段 7〜8 の残り。

## AN-101 射型の記録 v2 段7〜8 と 2 つの決定（版128据え置き・未公開）

2026-11-14、オーナーの決定（検証用の診断を v2 の上に作り直す／36 射を超えた撮影は分ける）と、v2 の設計の段 7（推移と一覧、以前の記録の見せ方）・段 8（動画で確かめる）を実装した。解析器（`scripts/44-form-analyze.js`）は変えていない。

変更: `scripts/44-form-record.js`（`buildRecords` = 36 射以下に等分・`cid`/`part`/`span`、`diagBlock`・`diagnostics`・`landmarkDump` = 検証用の書き出し、`trend` の作り直し = 理由ごとの数・分けた記録をまとめる・弓具の印・中央値の不確かさ、バッファの `at`・`frameAt`、`read` の通し番号）、`scripts/47-form-v2-view.js`（推移の項目選び、記録を全部表示、分けた記録の行き来と一括保存、動画で確かめる画面、診断の書き出し、射の詳細の見出し、値を途中で折り返さない、時間の帯の番号の間引き）、`scripts/47-form-view.js`（撮影の入口はいつも v2、以前の記録の一覧・詳細・得点との関係から評価の語と助言を外す）、`scripts/70-gear-settings.js`（検証用の書き出しと「体の点の列も含める」。18 射の診断の設定画面と関数を削除）、`style.css`・`style.min.css`、`tools/check-form-record.js`（17 件）、`tools/check-ui.js`（診断の静的検査を v2 へ。以前の撮影画面を呼ぶスクリプトが無いこと）、`tests/e2e/form-v2.spec.js`、`tests/e2e/form-diagnostics.spec.js`、`tests/e2e/fixtures/form-v2-stream.js`、`CONVENTIONS.md`、`docs/design/form-v2/design.md`（6.3 の手順、11.7）、`tasks.json`、`progress.md`。

e2e: 足した 15 本（form-v2.spec.js 12 本 = 以前の撮影画面への道が無い ×2、結果からの診断の書き出し、設定が切なら書き出しも `dg` も無い、36 射を超えた撮影、推移 ×2、以前の記録、射の詳細の見出しと折り返し、動画で確かめる、推移・分けた記録・以前の記録・設定の 320×640 ×2。form-diagnostics.spec.js 3 本 = 設定からの書き出しの共有・取り消しとダウンロード・設定が変わったら止める）。書き換えた 15 本（以前の撮影画面の保存の失敗とやり直しの 3 本は `openFormCapture`・`startFormReplay` を直接呼ぶ。設定の入・切で欄が隠れる・現れる 4 本と、欄が収まる 3 本（360 幅を 320 幅に替えた）は新しい欄へ。保存した動画の 1 本に確かめる画面を足し、これまでの 320×640 の 2 本に確かめる画面を足した。主な流れの 2 本は以前の記録の文を直した）。外した 22 本（18 射の診断の設定画面: 開始・やり直し・状態の文・書き出しの確認と転送。画面ごと無くしたため。純関数の検査 `tools/check-form-diagnostics.js` は残る）と、form-v2.spec.js の「検証用の設定が入のあいだは以前の撮影画面」の 1 本。

検証: `npm run build:web-assets`、`npm run check:all`（exit 0）、`npm run lint`、`npm run format:check`、`npm run check:form-analyze`（14 件 + 17 件）、`npm run bench:form -- --adapter tools/form-bench/adapters/v2-analyzer.js --with-real`（AN-099 の結果と同一）、Playwright 473 passed。画面の写真 132 枚と検査 0 件。

リスク: 実射・実機では未確認。動画の時刻（MediaRecorder）とコマの時刻は別の時計で、骨格が 1 コマほどずれることがある。iPhone の mp4 の頭出しは見ていない。推移の「区別できません」の境は仮の値。体の点の列の書き出しは、既定で切の 2 つめの設定のときだけ。次: 親の検証、オーナーの確認、実地の確認（design.md 6.3）。

## AN-101 見直しの直し（15 点。版128据え置き・未公開）

2026-11-14、AN-101 の実装（HEAD de5bda6）に対する 2 つの独立した見直し（解析と保存／画面・カメラ・動画）の 15 点を直した。版・依存・モデル・資産・Service Worker の決まりは変えていない。保存は追加だけ（`SCHEMA_VER`・保存キーは不変。射型の記録の件数の扱いは、消さない側へ変えた）。

変更: `scripts/44-form-analyze.js`（`templateMatch` の番号ずれ、`analyzePacked` を `analyzeCore` で包んで `internalError`、`closeGaps`・`restore`・`MAX_SAMPLES` = 時刻の飛び）、`scripts/44-form-record.js`（`makeLiveCounter` の数え方と `LIMITS.LIVE_*`、`renumber`、`read` の `part`・`tpx`・`cov`・`dur`）、`scripts/10-storage-native.js`（`normalizeDb` が `formAnalyses` を件数で切らない、読み込みの注意から外す）、`scripts/70-gear-settings.js`（診断を切にしたら体の点の列も切）、`scripts/47-form-v2-view.js`（コマの時刻の覚えを捨てる、解析の失敗の画面、保存後は射数と撮影日を出さない、`formV2BeginReplay`・`formV2ReadStopped`、`formV2ConfirmLeave`、撮影日で `ts` を移す、録画のかたまり、1,000 件の確認、値の `esc`）、`scripts/47-form-view.js`（以前の記録の詳細の見出しと「秒」）、`tools/check-form-analyze.js`（+3）、`tools/check-form-record.js`（+4、撮影中の数え方をベンチマークの全部の場面 × 種 1〜3 で流す）、`tools/check-storage-contract.js`（+1）、`tests/e2e/form-v2-review-fixes.spec.js`（16 本）、`tests/e2e/fixtures/form-v2-stream.js`（映像の始め直しで時刻が戻る代役、姿勢推定の回数、部品の読み込みの失敗を途中で直せる）、`docs/design/form-v2/design.md`（11.8 と、2.4・4 章・11.4 の「2 秒おき」）、`docs/design/form-v2/algorithm.md`（2 か所）。

撮影中の射数: 直す前は 105 回（全部の場面 × 種 1〜3）のうち 17 回で、全体の解析より多かった（撮影中 694 射・全体 674 射）。いまは 105 回で 0（同じ 89・少ない 16、650 射・674 射）、種 1〜5 の 175 回で 0（同じ 155・少ない 20、1,084 射・1,115 射）。数え方の 4 つの数（続けて 4 回・±0.15 秒・保持 0.6 秒以上・離れから 8 秒以内）は、2 秒おきと 1 秒おきの解析の結果を書き出して選んだ（1 秒おき・4 回で、多い回 0 のまま遅れの中央値 4.3 秒。2 秒おき・3 回では 5.4 秒）。8 秒を 7〜9 秒、0.6 秒を 0.5〜0.8 秒、0.15 秒を 0.1〜0.25 秒に変えても 0 のまま、10 秒にすると 1 回超える。

検証: `npm run build:web-assets`、`npm run check:all`（exit 0、3 分 37 秒）、`npm run lint`、`npm run format:check`、`npm run check:form-analyze`（17 件 + 21 件）、`npm run bench:form -- --adapter tools/form-bench/adapters/v2-analyzer.js --with-real`（直す前の出力と 1 文字も変わらない）、Playwright 489 passed。新しい検査を、直す前のスクリプト（de5bda6 の作業ツリー）で流し、Node の 8 件と e2e の 15 本が落ちることを確かめた。

リスク: 撮影中の数え方は合成の場面で決めた値で、実射で超えないとは言えない。数が増えるのが離れの 4〜5 秒あとになった。撮影中の計算は 2 倍。`check:all` は約 2 分長い。射型の記録の 1,000 件は目安（超えても保存できる）。実射・実機では未確認のまま。次: 親の検証、オーナーの確認、実地の確認（design.md 6.3）。

## 公開 v129（射型の記録 v2、AN-098〜AN-101）

2026-11-14、オーナー承認後に PR #143 を main へマージ（c43353e）。マージ前の CI は 320×640 の監査で「（約 16cm）」が幅 320 を越えて失敗した（ランナーのフォントで折り返し位置が変わり、white-space:nowrap の塊が押し出された）。値と cm の塊を max-width 100% の inline-block にし、間に折り返しの機会を入れて直した（251fafe。値を 3 倍に広げても画面内に収まることを確認）。Pages の version.json が 129、sw.js が archery-note-v129、公開ページで APP_VER 129・エラー 0 件。AN-098〜AN-101 を passes:true にした。次は実射での確認（AN-001）。

## AN-102 画面の言葉づかいの書き換え（版129据え置き・未公開）

2026-11-15、オーナーが `docs/design/voice.md` の提案を承認（「柔らかくなっていい感じ」）し、追加で決めた: 射手の状況を名詞にしない（寄り・上下・ずれ・不確かさ・当てはまり・まとまり方）、リリース／押し手／フルドロー／引き戻し、線かみ はそのまま、分析のタブ名は 着弾 → グルーピング。ほかの用語（サイトの記録・サイト合わせ・○距離目・スパイン ○番・「立」を使わない）は提案どおり。版・依存・保存の形・Service Worker の決まりは変えていない。

変更（まとまりごとのコミット）: G 射型 v2 = `scripts/47-form-v2-view.js`・`44-form-record.js`（156a49a）／A+B 記録・結果 = `50-record-view.js`・`10-storage-native.js`・`30-target-svg.js`・`index.html`（97d461b）／D 分析 = `50-record-view.js`（55e10f1）／E サイト = `60-history-sight-view.js`・`40-analysis-physics.js`（画面に出る表だけ）・`50-record-view.js` のサイトの一覧（2d83b61）／F 弓具・設定・バッジ = `70-gear-settings.js`・`48-gamification.js`・`10-storage-native.js`（555d5ee）／C ノート = `60-history-sight-view.js` 前半（3aeb18e）／H 以前の射型の記録 = `47-form-view.js` 前半（f930b25）／検査・文書・記録 = `tools/check-voice.js`（新規）、`package.json`（`check:voice`）、`docs/design/voice.md`（決定版）、`docs/design/v5/design.md`・`ui-redesign-plan.md`・`AGENTS.md`（参照）、`style.css`・`style.min.css`（分析のタブの幅）。

言い方: 符号つきの数は言葉に（「0.3 点高い」）。ばらつきは「ふだん ±○ 点ほど上下します」を 1回。統計の言葉と数字は消さずに、たたんだ中（`voice:fold-begin`〜`voice:fold-end` の印、または `<details>`）へ。サイトの目安は `sightAdviceModel` の状態を読むだけの文（`sightAdviceWhyText`）を足し、判断・向き・量は変えていない。

保存してある値: 外れた理由の印・天気と風・ラウンドと的の名前はそのまま。弓具の選択肢（Loose・Tight・右寄り・縦散り・距離別サイト校正 など）は保存する値を変えず、`gearOptionLabel` で表示だけ言い換える。新しく作る記録の既定の文（サイト合わせのメモ、結果から残すサイトのメモ、ゴミ箱の名前）だけ、いまの言い方にした。

検査とテスト: 文をそのまま確かめている検査 9 本（check-app・check-ui・check-analysis-view・check-gear-sight-view・check-personal-best-copy・check-form-record・check-form-core・check-coordless・check-voice）と e2e 36 ファイルを、文言と同じコミットで直した（見落としで後のコミットに入ったものが 3 か所: `やめる` の既定ボタン名 2 本は E のコミット、`対象:` の書き出し 1 本は F のコミット、分析の「いま ○回」「0回」「3射以上」の 6 本は最後のコミット）。意味のある確認は残した: 結果の行は期間・条件・ふだんの幅を言うこと、たまたまの差と言うのは幅の中のときだけ、分析とサイトは本文に統計の言葉が無く「詳しく」の中に数字が残っていること、「そのままで大丈夫です」は状態 none の軸にだけ出ること。`check-coordless` の照合の値は、書き換えの前後で見本の値を項目ごとに比べ、数値・真偽・構造の違いが 0 件であることを確かめてから置き換えた。

検証: `npm run build:web-assets`、`npm run check:all`（exit 0。`check:voice` を含む）、`npm run lint`、`npm run format:check`、`npm run check:form-analyze`（17 件 + 21 件）、Playwright e2e 全件 489 passed（7.9 分）。画面は 375×812 と 320×640、ライトとダークで前後を撮り、監査（13px 未満・44px 未満・はみ出し・NaN/undefined）の指摘は前後とも同じ 12 件（スコア表の行ボタンの幅。以前からのもの）。

リスク: 文言は実機（iPhone の Safari）では見ていない（Chromium の 375×812・320×640 で確認）。オーナーの射場での言い方と合うかは、画面を見てもらって確かめる。親切にしたぶん長くなった文がある（サイトの「まだ動かさない」の理由は 2文）。以前の撮影画面と `46-form-core.js` の助言文は、どの画面にも出ないので以前の言葉のまま。

次: 親の検証 → オーナーの確認 → 承認後に版上げと公開。

## 公開 v130（画面の言葉づかい、AN-102）

2026-11-15、オーナー承認（「いいよ」）後に版130（`npm run version:bump`、`check:version` 成功）と CHANGELOG を入れ、PR #145 を main へマージ（ade6537）。マージ前の CI は 2 回落ちた。1 回め: 全件実行のときだけ `tests/e2e/pwa-release.spec.js` が、更新の帯で読み直す途中に捨てられた `version.json` の応答で「Response has been disposed」になった → 経路の処理で応答が取れないときは書き換えずに通す（8004f1e、`--repeat-each` で 15/15）。2 回め: 320×640 の分析タブ（グルーピング）で、「詳しく」の中の長い項目名がランナーの書体で幅 320 を越えた（手元の書体では収まる）→ `style.css` の `.anRefBody .lrow` だけ折り返しを許し（項目名 `flex:1 1 11em`、値は右寄せで入りきらなければ次の行の右へ）、`style.min.css` を作り直した（e4657d2）。字間を 0.06em・0.12em まで広げてもはみ出し 0、分析の e2e 68 passed（DejaVu だけの書体設定でも合格）、`check:all`・`lint`・`format:check` 成功、CI `validate` 成功。Pages の version.json が 130、sw.js が archery-note-v130、公開ページで APP_VER 130・コンソールのエラー 0 件。AN-102 を passes:true にした。

次: オーナーに画面の言葉を見てもらう（AN-102 の確認事項 (a)〜(f)）。実射での確認（AN-001）。

## AN-103 UI/UX 磨き込みと v131 公開準備

2026-11-17、v130 の全画面を 375×812・320×640（ライト／ダーク）で実測監査し、3つの不変条件と `docs/design/v5/design.md`・`docs/design/voice.md` を守ったまま UI/UX を磨き込み、オーナー承認を受けて v131 への公開準備（`npm run version:bump`・CHANGELOG 追加）を行った。

変更: `scripts/10-storage-native.js`（`APP_VER=131`、`appConfirm` の危険確認でキャンセル側初期フォーカス、`formStateSnapshot`・`bindUnsavedFormGuard`）、`scripts/30-target-svg.js`（三つ目的注記の `.hintCenter` 化。`markCircle` の半径・白縁は不変）、`scripts/50-record-view.js`（`ui.histFilter.q`、`activeNotice` の `#recMsg` 部分更新、過去エンド矢の視認色 `rgba(110,122,134,.58)`、確定済みスコア表のスクロール位置をエンド数変化時以外は保持）、`scripts/60-history-sight-view.js`（ノート一覧の日本語 IME・NFKC・複数語対応リアルタイム文字検索 `#histQuery` とクリアボタン、「合う記録がありません」の「すべての記録を表示」ボタン、`ui._histLimit` 維持、ノートの詳細の「操作へ」ボタン `#hJumpOps`、弓具 > サイトの `<details>` 開閉と `#sgCalV`/`#sgCalH` の Tab フォーカス維持、サイト記録・サイト合わせの `label[for]` と未保存確認）、`scripts/70-gear-settings.js`（セッティング編集・ウィザードの未保存確認、ウィザード `label[for]`、手入力欄 `aria-label`）、`style.css`・`style.min.css`（初回帯 320px 縦積み、`hintBannerClose` 44×44px 化、`html.subscreen .subTop` sticky 化、`.noteSearch`、`.histDetailSheet .subTop`）、`tests/e2e/ux-polish.spec.js`（新規 6 本）、`version.json`・`sw.js`・`package.json`・`package-lock.json`・`CHANGELOG.md`（v131）、`tasks.json`・`progress.md`。

検証: `npm run build:web-assets`、`npm run check:all`（exit 0、Voice checks OK 1701 strings、Version alignment OK v131）、`npm run lint`、`npm run format:check`、配布版 `npm run test:e2e:dist` 495 passed。320×640（字間 0.12em を含む）で横はみ出し 0 件。

リスク: 実機 iPhone Safari でのキーボード表示中の検索操作感と屋外での過去エンド矢の見え方は未確認。ノート一覧に検索欄が増えたぶん最初の項目が 1 行下がる。次: PR の CI `validate` 確認 → オーナーによる main マージ → Pages の v131 配信確認後に `AN-103` を `passes: true` にする。

## 公開 v131（UI/UX 磨き込み、AN-103）

2026-11-17、PR #147 の CI `validate` が 1 回で成功（0b578d6）したことを確かめ、オーナー承認（「勧めて」）後に main へマージ（c8e58b6）。main の CI `validate`・`deploy` 成功（run 44054392591）後、Pages の `version.json` が 131、`sw.js` が `archery-note-v131`、公開ページで `APP_VER` 131・4タブ表示・ノート検索欄表示・コンソールのエラー 0 件を確認し、`AN-103` を `status: done`・`passes: true` にした。

次: 実機 iPhone での触感確認、AN-102 の確認事項 (a)〜(f)、実射での確認（AN-001）。

## AN-104 仮見た目 v132 と AN-105 撤回（v133）

2026-11-17、オーナー「もっと見た目の改善してほしかったな」→「仮で反映してみて」を受け、配色・カード・グラフ面塗りなどを仮載せして v132（PR #149、eb0389b）として Pages に出した。

2026-11-18、オーナー「戻して」を受け、PR #149 を revert し見た目を v131 相当へ戻した。すでに v132 を受け取った端末の Service Worker を更新するため版を 133 に上げた（`archery-note-v133`）。v131 の操作改善（ノート検索・スクロール保持・未保存確認など）は残す。採点・矢円・保存形式は不変。main へ push（f53612f・c69f8db）後、CI `validate`・`deploy` 成功（run 44299984246）。Pages の `version.json` が 133、`sw.js` が `archery-note-v133` を確認し、`AN-105` を `passes: true` にした。

## 公開 v134（UI/UX 刷新と射型の記録画面の改良、AN-106）

2026-11-24、AI 的な装飾（影・カラーグラデーション・装飾帯・ピル乱立）を排した Quiet Native Instrument UI と、射型の記録 v2 画面群（起動デッキ・3連テレメトリ帯・等倍 SVG 図表・精密骨格重ね図・カメラ枠ガイド・1射詳細ゲージ・320px SVG 縮小不具合の解消）を実装し、`npm run version:bump` で版を 134 に更新した。採点半径・ラインカッター判定・保存契約（`SCHEMA_VER` 5）は不変。PR #150 は初回 CI で 375×667 画面の修正バー展開時スコア表詰まり判定（`record-teardown.spec.js:153`）の 1 件のみ失敗し、余白と `watchCrampedScorecard` を修正（0bf0001）して再実行の CI `validate`（run 45340722470）が全件通過。`main` へマージ（044f341）後、`main` の CI `validate`・`deploy` 成功（run 45342984970）、Pages の `version.json` が 134、`sw.js` が `archery-note-v134`、公開ページで `APP_VER` 134・4タブ表示・横はみ出し 0・コンソールエラー 0 件を確認し、`AN-106` を `status: done`・`passes: true` にした。

## AN-107 コードの最適化とバグ修正（版134据え置き・未push・未公開）

2026-11-26〜27、オーナーの依頼（「コードの最適化とバグ修正して」）。まず 1,000 回 × 72 射の見本で、起動・タブ・記録・保存の重さを CPU 4 倍遅延で測った。いちばん重かったのは、保存のたびに過去の全部の記録のグルーピング統計（MCD）を計算し直していたことで、画面が使うのは合計と全射の半径だけだった。統計の重い部分を読まれたときだけ計算し、矢の位置が変わらない記録は前の統計を使い、個人の校正も結果を変えるものが同じなら使い回すようにした（commit 5a28d08 と、ノート・設定・射型のコミット）。分析タブを最初に開く 1.8 秒が 0.37 秒、記録の終了 3.5 秒が 1.7 秒、1 射 約 0.45 秒が約 0.22 秒になった。値は変えていない（先に全部計算する参照実装と 585 組の点で一致）。

次に、5 つの領域を下読みしてもらい（保存と起動／採点と統計／記録画面／ノート・サイト・弓具・設定／射型 v2）、報告を 1 件ずつ再現してから直した。直したものの一覧は progress.md の AN-107。どの直しにも、直す前のスクリプトで落ちる検査を付けた（e2e 21 本と Node の検査の追加分）。採点の全数の照合（的 9 種・矢の外径 3〜10mm・境界の上の点まで 7,300 万点）は不一致 0 件で、三つ目的の 1mm の移動だけが不変条件 1 を破っていた（直した）。

途中で直した検査: form-diagnostics の 1 本は、本体が書けないときに控えを外して書き直す回数を数えるようにした。check-coordless の見本の値は、以前の記録の「前の練習」の数え方を直したぶんだけ変わったので、項目ごとに比べてから置き換えた。check-pwa-update-flow の静的な検査に合わせて、書き出しの .finally の書き方をそろえた。check-app の校正の切り出しに sessionMetrics を渡した。

残したもの（オーナーの判断が要る、または小さいもの）: push の許可、Service Worker が先にネットを待つこと、控えの持ち方、1 射ごとの保存の大きさ、フィールドの的の寸法の確認、最初の結果の画面の重さ、CSV の書き出しの重さ、バッジの半径の割り方。詳しくは progress.md。

最終確認（66c0d6c）: `check:all` exit 0・`lint`・`format:check` 成功、Playwright e2e 510 passed（7.9 分）。

次: オーナーに push を許可してもらい、下書きの PR を作る。公開は別に承認をもらう。実射での確認（AN-001）は未了のまま。

## 2026-12-23 AN-108 v136 公開準備

記録、分析、対戦、射型、ノート、弓具の画面を更新。的の単写真、複数写真、ライブ映像、短い動画の読み取りと一括記入を追加した。設計と制約は [的スキャンの仕様](../target-scan-contract.md)、画面は [375px 幅の確認画像](../screenshots/target-scan-v136/) に記録した。Android のカメラは任意。採点規則は v135 と同じ。

合成動画で 2 本を 3 本と数えていたため、低解像度で同じ矢の縁が重複して見えるときの判定を修正した。8 視点を使って 10 点と 9 点を記入し、オフラインでの再読み込み後も 19 点を確認した。映像の試料は自作の合成データのみ。控えについては、旧形式の件数表示を維持しつつ、容量を圧迫しないよう同じ件数を復元できる場合は省略する。

Node 22 で `check:all` 成功。単写真 31 件、複数視点の採点一致 164 件、保存の往復と容量の検査を通過。Windows の Chromium Headless Shell で動画の録画時にクラッシュしたため、ローカルの E2E は Chrome で Web Share を無効にしてダウンロード経路を検証した。配布版 534 件成功。控えの最終修正後に配布版の関連 12 件も再確認した。

初回 CI の 4 件の表示崩れを ae2021c で修正し、[PR #153](https://github.com/eita115115/archery-note/pull/153) の CI 成功後に main にマージ（3d55143）。[公開ジョブ](https://github.com/eita115115/archery-note/actions/runs/51272365214) が成功し、2026-12-23 に GitHub Pages の v136 と配布ファイル 29 件の一致を確認した。公開版でも合成動画から 19 点をオフラインで記入し、再読み込み後の点数が一致した。

公開中の v135 から更新通知を押すと、練習 3 件は変わらず v136 になった。新しいキャッシュの準備中に通信を切った直後は v135 で起動した。ローカルで両版の配布内容を使って更新を再現し、通常時と Worker の応答を 2 秒遅らせた場合の両方で、キャッシュ切り替え完了後にオフラインで v136 が起動し、練習 3 件が一致した。iPhone と Android 実機、同一エンドを複数の角度から撮った実写での精度は未確認。

## 2026-12-23 AN-109 記録中の写真ボタン

v136 で読み取り画面のファイル取得を止めると「屋外」の右の「写真」を押しても反応がなく、解析側の取得を止めると写真選択が無効になった。別に、568×320 の画面で操作欄が写真ボタンの下 40px を覆い、1024×600 の画面で取り消しの通知が上部の約 12px を覆っていた。報告端末でどの条件が起きたかは未確認。

`scripts/55-super-ui.js` で読み込めなかったファイルだけを再取得する。再取得中に記録へ戻ったときや記録が入れ替わったときは、後からカメラを起動しない。`style.css` と `style.min.css` で写真ボタンの表示と操作欄の重なりを修正した。[画面の比較](../screenshots/record-photo-v137/) は WebKit の 375×812、568×320、1024×600。採点と保存の処理、Service Worker の切り替え方は変更していない。

`tests/e2e/target-scan.spec.js` にタッチ操作の検査を 7 件追加。修正前に実行した 5 件と、後で加えた通知の重なり検査で失敗を確認。修正後は待ち画面を閉じる検査も含め Chromium と WebKit で 7 件ずつ成功した。配布版で 2 ファイルとも取得に失敗させ、再取得中に閉じて開き直しても各ファイルの再取得が 1 回で済み、元の 1 射が残った。v136 で記録を中断して再読み込みすると v137 で同じ記録が再開した。キャッシュの準備後は通信を切っても写真を選択できた。

修正 71f9ee2、版上げ 8e28fbc。Node 22 で `check:all`、`lint`、`format:check` 成功。Windows の Chrome で Web Share を無効にし、ソース版 `541 passed (4.0m)`、配布版 `541 passed (3.9m)`。配布版の WebKit で動画とライブ映像を除く写真関連 12 件も成功した。初回の 2 ファイルを空にした場合でも、有効なキャッシュから通信なしで復旧し、手入力の 1 射に合成動画から 2 射を追加できた。次は CI 通過後にマージし、Pages の v137 で確認する。

PR #154 の追加修正。幅の広い画面で「写真」を 2 度押すと、2 度目が背景に届いて開いた画面を閉じていた。`scripts/58-target-scan-ui.js` から背景を押して閉じる処理を取り除き、共通のつまみと Esc、「やめる」を残した。Chromium と WebKit で 1280×720 のダブルクリック、1024×768 の同じ位置のタップ（120、480、1200ms 間隔）を確認した。どちらも v136 では 4 条件とも閉じ、修正後は 4 条件とも 1 枚だけ開いたままになった。下の安全域 21px を入れた 667×331、844×340 も確認した。写真ボタンの検査は 2 件増え、両エンジンで各 9 件が成功した。

[PR #154](https://github.com/eita115115/archery-note/pull/154) の最終版 eddbf47 は Node 22 の `check:all`、`lint`、`format:check` 成功。Chrome でソース版 `543 passed (3.9m)`、配布版 `543 passed (3.8m)`。配布版の WebKit で動画とライブ映像を除く写真関連 14 件も成功した。[PR の検証](https://github.com/eita115115/archery-note/actions/runs/51281490347) 通過後に main にマージ（5bd332e）。[公開ジョブ](https://github.com/eita115115/archery-note/actions/runs/51285331357) の validate と deploy が成功し、GitHub Pages の v137 と配布ファイル 29 件が一致した。

公開 URL で写真ボタンの検査は Chromium と WebKit で計 `18 passed (13.2s)`。v136 を開いた状態で 1 射を入力し、公開後に「中断」して再読み込みすると、v137 でも入力中の 1 射とデモ練習 3 件は変わらず、オンラインとオフラインの両方で読み取り画面が開いた。別のテスト記録で合成動画の 8 視点から 10 点と 9 点をオフラインで記入し、再読み込み後も一致した。実機カメラは未確認。

## 2026-12-23 AN-110 保存した動画の選択

v137 の記録で、画面が非表示の間に動画を選び、復帰時にカメラを拒否させると、「動画を開いています。」のまま選択画面に残った。動画を選んだ直後に非表示になる順序では読み取りが取り消された。射型では、画面に接続されていないファイル欄に `input` だけを届けると読み取り画面に移らなかった。自動再生を拒否させると、開ける動画でも形式のエラーになった。報告端末での通知の順序は不明。

`scripts/10-storage-native.js` に動画選択の共通処理を追加。選択時の通知と、画面に戻ったときのファイル一覧から 1 回だけ受け取る。`scripts/58-target-scan-ui.js` では、動画を選ぶとカメラを止めて進み具合を表示。裏では計算を止め、戻ったら開いている画面の中だけに残した動画から読み直す。`scripts/47-form-v2-view.js` は一覧を描き直してもファイル欄が残るようにした。再生が始まってから体の点を読み取り、自動再生が止められた場合には同じ動画で開始ボタンを出す。読み取り途中の中断は従来どおり、読み取った分を残す。採点と姿勢推定の計算、保存形式、Service Worker の切り替え方は変更していない。

`tests/e2e/target-scan.spec.js` と `tests/e2e/form-v2.spec.js` の最初の 7 件は修正前に失敗。修正後は追加した 3 件と既存の動画の採点を含め各 2 回、Chromium で `22 passed (11.0s)`。初回の射型関連テストは `2 failed, 5 passed`。録画直後の動画で Chrome が `DEMUXER_ERROR_COULD_NOT_OPEN` を返す例を確認。同じ 7 件を順に実行して `7 passed (16.1s)`。新しい検査には録画済みの合成動画を使った。[375px の比較](../screenshots/video-import-v138/) は両画面とも合成の的を使用。射型の画面は動画を開いて再生できるかの検査で、人物や実射の映像は含まない。

Chrome で MP4、回転情報付き MOV、HEVC の MOV を確認。7.1 秒の縦 4K MP4 は記録で 12 視点、射型で動画の終わりから解析へ進んだ。長さの情報がない WebM は記録で 8 視点。配布版の射型で実際の姿勢推定モデルを読み込み、オフラインでも MOV から解析へ進めた。射手が写っていないので結果は 0 射。Windows 版 WebKit の選択・閉じる操作・形式エラー・写真関連は `13 passed (19.2s)`。この WebKit は試した動画を再生できず、実機の Safari は未確認。

修正 ef9b4f2。Node 22.22.2 で `check:all`、`lint`、`format:check` が成功。`check-globals OK (24 files, 2970 unresolved refs all accounted for)`、`UI smoke checks OK (chrome.exe)`、`Version alignment checks OK`。Windows の Chrome で Web Share を無効にした E2E はソース版 `553 passed (4.0m)`、配布版 `553 passed (3.9m)`。v137 のデモ練習 3 件と記録中の 1 射は、更新してオフラインで再度開いた後も一致。取得に失敗した読み取り用ファイルをキャッシュから補った場合も、元の 1 射に動画から 2 射を加えられた。次は CI、マージ、Pages での確認。
