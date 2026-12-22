# Archery Note v2 Next-Dimension Rebuild Blueprint (Round 2: P0–P4)

- **Branch**: `feat/super-rebuild-v2` (from `origin/main` `0e69bec`, v135; follows `609a116`)
- **Basis**: Astra 6.3 (`gpt-6.3-astra` `ultra`) design & UX critique of `609a116` (5.5 / 10 -> targeting 9+ / 10)
- **Sacred Invariants**: `scripts/20-scoring.js` untouched, `SCHEMA_VER = 5` non-destructive storage, fast & thumb-friendly iPhone shooting flow (`320px–480px`), strict CSP, Vanilla JS global `<script>` order, LF line endings.

## 1. Strictly Non-Overlapping File Ownership

| Track       | Model                                          | Exclusively Owned Files                                                                                                                                                             |
| ----------- | ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Track 1** | `gpt-6.3-astra` (`ultra` + `priority`)         | `index.html`, `style.css`, `style.min.css`, `scripts/50-record-view.js`, `scripts/55-super-ui.js`, `scripts/90-init.js`                                                             |
| **Track 2** | `claude-opus-5-6` (`ultrathink` + `ultracode`) | `scripts/56-super-analysis-ui.js`, `scripts/57-super-form-v3-ui.js`, `scripts/47-form-v2-view.js`, `scripts/60-history-sight-view.js`, `scripts/70-gear-settings.js`                |
| **Frozen**  | Neither touches                                | `scripts/20-scoring.js`, `scripts/10-storage-native.js`, `scripts/30-target-svg.js`, `scripts/40-analysis-physics.js`, `scripts/44-*`, `scripts/45-*`, `sw.js`, `tools/*`, `docs/*` |

Shared-checkout rule: **no delegate may run `git add`, `git commit`, `git checkout`, `git reset`, or `git stash`**.

## 2. Cross-Module JS Contract

- `SuperAnalysisUI.openWindLab(opts)` (`opts`: `{ sess?, setupId?, dist?, faceD?, faceType? }`)
  - Opens the standalone 240–280px interactive Wind / Ballistics / Sight Instrument sheet.
  - Preserves calm wind `0 m/s` (never defaults `0` to `3 m/s`).
  - Separates recorded wind from trial wind (`試算中`) and provides `記録した条件に戻す`.
  - Clearly labels provenance: `実測` / `履歴推定` / `仮設定` / `試算中`.
- `SuperRangeUI.openMatchEntry()`
  - Opens WA Match Play / Ghost Duel (available even on first run via target-average opponent).
- `SuperRangeUI.openFormEntry()`
  - Navigates cleanly to Analysis > Form (`view = "analysis"; ui.anTab = "form"; render();`).

Always guard cross-track calls with `typeof ... !== "undefined"`.

## 3. Unified Design System Tokens (Track 1 CSS)

Consolidate v5 / Quiet Native / Optical overrides into **one clean system** in `style.css` (and rebuild `style.min.css` via `npm run build:web-assets`). Remove decorative ruler ticks under `.viewTop`; keep ticks **only** on real measurement gauges (progress, wind dial, sight vernier, time axis).

| Token Role                                              | Dark      | Light     | Field AAA               |
| ------------------------------------------------------- | --------- | --------- | ----------------------- |
| Background (`--bg`)                                     | `#101316` | `#F5F2EA` | `#FFFFFF`               |
| Surface (`--surface`)                                   | `#191D21` | `#FFFEFA` | `#FFFFFF`               |
| Surface 2 (`--surface-2`)                               | `#20262C` | `#ECE7DA` | `#F2F2F2`               |
| Primary Ink (`--ink`)                                   | `#F5F7F8` | `#191B1D` | `#000000`               |
| Secondary Ink (`--sub`)                                 | `#AFB8BF` | `#555C61` | `#222222`               |
| Signal / Active / Primary CTA (`--signal` / `--accent`) | `#FFB23E` | `#AC350D` | Solid `#000000` + shape |
| Compare A (`--optic`)                                   | `#65D8EA` | `#006680` | Solid blue `#004D99`    |
| Compare B (`--amber-line`)                              | `#FFB23E` | `#A44800` | Dashed `#000000`        |

- Spacing scale strictly: `4 / 8 / 12 / 16 / 24 / 32px`.
- Consistent border radii (cards, controls, floating nav unified).
- Orange/signal reserved strictly for the **currently active item** and the **single primary action**.
- Outdoor Field AAA never relies on color alone — use border, fill, stroke style, and icon/shape.
- Typography: system Japanese sans + DIN/tabular-nums (`font-variant-numeric: tabular-nums`) for scores, distances, offsets, angles, and timers. Minimum readable size `13px`, mobile tap targets `>=44px` (including 6-arrow slots at `320px`).

## 4. Shared CSS Class Contract

### 4.1 Record Home, Active Cockpit & Match (Track 1 HTML + Track 1 CSS)

- `.homeHero`: Distance & round condition hero (`70m / 122cm / 72射`) replacing generic oversized "記録" title emphasis.
- `.homeActions`: First-view 3-action launcher strip (`対戦する` / `射型を撮る` / `風を試す`).
- `.homeDelta`: Mean-baseline end deviation bar chart + same-condition delta badge.
- `.recRail`: Thumb-reachable instrument rail below the target (wind with units e.g. `→3 m/s`, ghost overlay, outdoor mode with distinct shape/icon).
- `.recLastEnd`: Compact 1-row expandable previous-end summary (`第4エンド 58 累計232 ›`) with tap-to-expand full scorecard (keep `[data-testid="active-scorecard"]` & `.scard` intact for E2E).
- `.recDeskPanel`: Desktop (`>=900px`) right telemetry inspector filling the former empty black space (selected arrow magnified view / center offset / last-end delta / wind status).
- `.recUndoBar`: Post-delete undo strip/toast offering 1-tap `元に戻す`.
- Editing state (`.recScreen.is-editing`): clears `.is-next` completely when `ui.selArrow >= 0`, dims past arrows & `#sxGhostLayer`, separates `削除` from `完了`.

### 4.2 Linked Analysis Studio & Standalone Wind Lab (Track 2 HTML + Track 1 CSS)

- `.anDeskGrid`, `.anDeskMain`, `.anDeskSide`: Desktop (`>=900px`) structured 2-column grid with `340–380px` right inspector.
- `.anEndStrip`, `.anEndBtn` (`.is-on`): Linked end-selector chips with mini height bars (`全射`, `1`..`12`).
- `.windLaunchCard`: Compact Wind / Ballistics launcher inside Analysis (replaces cramped 145px inline dial).
- `.windSheet`, `.windHero`, `.windHeroDial`: Full-size `240–280px` interactive clock dial sheet with scaled bullseye and predicted drift dot.
- `.windSpeedRow`: Bottom wind-speed slider with `−0.5` / `+0.5` stepper buttons.
- `.windReadoutGrid`: 3 separated readout blocks (風向・風速 / 予測着弾 / サイト調整目安) + `.windBadge` provenance pill (`実測` / `履歴推定` / `仮設定` / `試算中`).
- `.windResetBtn`: 1-tap `記録した条件に戻す` action.

### 4.3 Form v3 Tabbed Studio (Track 2 HTML + Track 1 CSS)

- `.fv3Studio`: Integrated tabbed studio shell replacing vertical debug stack.
- `.fv3Tabs`: Segmented tab bar (`動画` [when available] · `動き` · `時間` · `2射比較`) with `aria-selected`.
- `.fv3Pane`: Active tab panel content.
- `.fv3ShotStrip`: Horizontal shot-selector strip (`1射`..`6射`).
- `.fv3WithinTol`: Honest calm banner for sub-threshold differences (`判別範囲内（カメラ誤差 2〜3cm 以内）`).
- `.fv3DetailFold`: Collapsible `<details>` holding raw mm/cm metrics below tolerance.
- `.fv3JointTip`: Contextual explanation bar shown when tapping/focusing a skeleton joint.

### 4.4 Streamlined Notes & Non-Duplicated Gear Ledger (Track 2 HTML + Track 1 CSS)

- `.noteTopBar`: Single-row combined search input + filter drawer button (bringing first record above `200px` from top).
- `.noteChipRail`: Single-line horizontally scrollable quick-filter chips (no duplicate distance selector).
- `.noteMonthGoal`: Monthly goal tucked cleanly inside the month header.
- `.noteImpactThumb`: Real mini impact-cluster SVG thumbnail for positioned sessions (omitted when coordless).
- `.gearHero`, `.gearKeySpecs`: Active setup card displaying **only populated key specs** (zero duplicates, zero giant `—`).
- `.gearSightRail`, `.gearSightPill`: Clickable distance mark strip (`18m` / `30m` / `50m` / `70m → 4.62`) jumping to Sight/Wind Lab.
- `.gearMoreSpecs`: Collapsible `全スペックを見る ›` section.

## 5. Voice & E2E Guardrails

- Follow `docs/design/voice.md` strictly (`npm run check:voice` must stay green).
- Preserve core anchors (`#main`, `#tabs`, `#viewTop`, `#analysisSubTabs`, `#gearSubTabs`, `data-v`, and existing `data-testid` attributes wherever applicable) so core workflows and regression tests keep working.
