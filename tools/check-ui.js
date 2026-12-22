const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");
const net = require("net");
const zlib = require("zlib");

const root = path.resolve(__dirname, "..");
const htmlPath = path.join(root, "index.html");
const html = fs.readFileSync(htmlPath, "utf8");
const css = fs.readFileSync(path.join(root, "style.css"), "utf8");
const appScripts = [
  "scripts/00-compat.js",
  "scripts/10-storage-native.js",
  "scripts/20-scoring.js",
  "scripts/30-target-svg.js",
  "scripts/40-analysis-physics.js",
  "scripts/44-form-analyze.js",
  "scripts/44-form-record.js",
  "scripts/44-form-v3-core.js",
  "scripts/45-analysis-core.js",
  "scripts/45-super-analytics.js",
  "scripts/46-form-core.js",
  "scripts/47-form-v2-view.js",
  "scripts/47-form-view.js",
  "scripts/48-gamification.js",
  "scripts/49-todays-result.js",
  "scripts/50-record-view.js",
  "scripts/55-super-ui.js",
  "scripts/56-super-analysis-ui.js",
  "scripts/57-super-form-v3-ui.js",
  "scripts/60-history-sight-view.js",
  "scripts/70-gear-settings.js",
  "scripts/90-init.js",
];
const appJs = appScripts.map((file) => fs.readFileSync(path.join(root, file), "utf8")).join("\n");
const surface = `${html}\n${css}\n${appJs}`;
const recordSurface = `${html}\n${css}\n${fs.readFileSync(path.join(root, "scripts", "50-record-view.js"), "utf8")}`;
const appUrl = `file:///${htmlPath.replace(/\\/g, "/")}`;
const outDir = path.join(root, "artifacts", "ui-smoke");

function assert(ok, msg) {
  if (!ok) throw new Error(msg);
}

function browserCandidates() {
  return [
    process.env.CHROME_PATH,
    process.env.EDGE_PATH,
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/snap/bin/chromium",
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  ].filter(Boolean);
}

function findBrowser() {
  const found = browserCandidates().find((p) => fs.existsSync(p));
  assert(found, "Chrome/Edge was not found. Set CHROME_PATH or EDGE_PATH.");
  return found;
}

function ensureInsideRoot(p) {
  const full = path.resolve(p);
  assert(
    full === root || full.startsWith(root + path.sep),
    `Refusing path outside workspace: ${full}`,
  );
  return full;
}

function cleanDir(dir) {
  const full = ensureInsideRoot(dir);
  if (fs.existsSync(full)) fs.rmSync(full, { recursive: true, force: true });
  fs.mkdirSync(full, { recursive: true });
}

function pngSize(file) {
  const b = fs.readFileSync(file);
  assert(b.length > 24 && b.toString("ascii", 1, 4) === "PNG", `Not a PNG: ${file}`);
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20), bytes: b.length };
}

/* Chrome が書き出す PNG（8bit・RGB または RGBA・インターレースなし）を画素に戻す。
   白紙の検出で、背景だけの画像と画素ごとに比べるために使う（依存を増やさない） */
function decodePng(buf) {
  assert(buf.toString("ascii", 1, 4) === "PNG", "Not a PNG buffer");
  let off = 8;
  let width = 0,
    height = 0,
    depth = 0,
    colorType = 0,
    interlace = 0;
  const idat = [];
  while (off < buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.toString("ascii", off + 4, off + 8);
    const data = buf.subarray(off + 8, off + 8 + len);
    if (type === "IHDR") {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      depth = data[8];
      colorType = data[9];
      interlace = data[12];
    } else if (type === "IDAT") idat.push(data);
    else if (type === "IEND") break;
    off += 12 + len;
  }
  const ch = colorType === 6 ? 4 : colorType === 2 ? 3 : 0;
  assert(
    depth === 8 && ch && !interlace,
    `Unsupported PNG (depth ${depth}, color ${colorType}, interlace ${interlace})`,
  );
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = width * ch;
  const out = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const f = raw[y * (stride + 1)];
    const src = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) {
      const a = x >= ch ? out[y * stride + x - ch] : 0;
      const b = y ? out[(y - 1) * stride + x] : 0;
      const c = x >= ch && y ? out[(y - 1) * stride + x - ch] : 0;
      let v = src[x];
      if (f === 1) v += a;
      else if (f === 2) v += b;
      else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) {
        const p = a + b - c,
          pa = Math.abs(p - a),
          pb = Math.abs(p - b),
          pc = Math.abs(p - c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      out[y * stride + x] = v & 255;
    }
  }
  return { width, height, ch, data: out };
}
/* 2枚の同じ大きさの画像で、色が目に見えて違う画素の割合 */
function differingPixelRatio(a, b) {
  assert(a.width === b.width && a.height === b.height, "image sizes differ");
  let diff = 0;
  const n = a.width * a.height;
  for (let i = 0; i < n; i++) {
    let d = 0;
    for (let k = 0; k < 3; k++)
      d = Math.max(d, Math.abs(a.data[i * a.ch + k] - b.data[i * b.ch + k]));
    if (d > 24) diff++;
  }
  return diff / n;
}

function staticUiChecks() {
  const appScriptTags = [
    ...html.matchAll(/<script\b([^>]*)\bsrc="scripts\/[^"]+"([^>]*)><\/script>/g),
  ];
  assert(appScriptTags.length === 22, `expected 22 app scripts, found ${appScriptTags.length}`);
  assert(
    appScriptTags.every((match) => /\bdefer\b/.test(`${match[1]} ${match[2]}`)),
    "App scripts must use defer so first-load downloads can run in parallel while preserving order",
  );
  const gearList = (name) => {
    const match = new RegExp(`\\n\\s*${name}:\\s*\\[([\\s\\S]*?)\\n\\s*\\],`).exec(appJs);
    assert(match, `${name} gear list missing`);
    return match[1];
  };
  assert(
    !/<meta name="viewport"[^>]*user-scalable\s*=\s*no/i.test(html),
    "Viewport must not disable user scaling",
  );
  assert(
    !/<meta name="viewport"[^>]*maximum-scale\s*=\s*1/i.test(html),
    "Viewport must not lock maximum scale to 1",
  );
  assert(
    /id="updBar" hidden[^>]*aria-live="polite"/.test(html),
    "Update banner live region missing",
  );
  assert(
    /id="toast" role="status" aria-live="polite" aria-atomic="true"/.test(html),
    "Toast status live region missing",
  );
  assert(
    html.includes('<link rel="stylesheet" href="style.min.css">') && css.includes(".startBand"),
    "Minified production stylesheet link missing",
  );
  assert(
    appScripts.every((file) =>
      new RegExp(
        `<script\\b[^>]*\\bdefer\\b[^>]*\\bsrc=["']${file.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["'][^>]*><\\/script>`,
      ).test(html),
    ) && !/<script>([\s\S]*?)<\/script>/.test(html),
    "External app scripts missing",
  );
  assert(
    !fs.existsSync(path.join(root, "app.js")),
    "Legacy app.js should not remain after script split",
  );
  assert(
    html.includes('name="description"') && html.includes('property="og:description"'),
    "Share/SEO metadata missing",
  );
  assert(/<nav class="tabs" id="tabs"[^>]*>/.test(html), "Tab bar missing");
  const tabMatches = [...html.matchAll(/<button data-v="([^"]+)"[^>]*>[\s\S]*?<\/button>/g)].map(
    (m) => m[1],
  );
  // v5: 下端に付く平らな4タブ（記録 / ノート / 分析 / 弓具）。サイトは弓具の中の下線タブ
  assert(
    tabMatches.join(",") === "record,history,analysis,gear",
    `Unexpected tabs: ${tabMatches.join(",")}`,
  );
  const tabLabels = [
    ...html.matchAll(
      /<button data-v="[^"]+" aria-label="([^"]+)"[^>]*>[\s\S]*?<\/span>([^<]+)<\/button>/g,
    ),
  ].map((m) => `${m[1]}=${m[2]}`);
  assert(
    tabLabels.join(",") === "記録=記録,ノート=ノート,分析=分析,弓具=弓具",
    `Unexpected tab labels: ${tabLabels.join(",")}`,
  );
  assert(
    !/<header\b/.test(html) && !html.includes("appIdentity") && !html.includes("appLogo"),
    "v5 has no app-name header band",
  );
  assert(
    /<div class="viewTop" id="viewTop">[\s\S]*<h1 id="viewTitle">[\s\S]*id="btnSettings"[\s\S]*<\/div>\s*<!--[\s\S]*?-->\s*<nav class="utabs" id="gearSubTabs"/.test(
      html,
    ),
    "screen title row (title + settings entry) must sit above the gear sub-tabs",
  );
  const subTabs = [
    ...html.matchAll(
      /<button type="button" data-sub="([^"]+)" data-testid="([^"]+)">([^<]+)<\/button>/g,
    ),
  ].map((m) => `${m[1]}:${m[2]}:${m[3]}`);
  assert(
    subTabs.join(",") === "gear:gear-subtab-setup:セッティング,sight:gear-subtab-sight:サイト",
    `Sight must be an underline sub-tab inside 弓具: ${subTabs.join(",")}`,
  );
  assert(
    appJs.includes('sight: "弓具"') &&
      appJs.includes('view === "sight" ? "gear" : view') &&
      appJs.includes('settings.hidden = view !== "record"'),
    "sight view must stay reachable under the 弓具 tab and settings only on the record tab",
  );
  assert(/@media \(max-width:360px\)/.test(surface), "Small-screen media query missing");
  assert(/\.row\{flex-direction:column;\}/.test(surface), "Small-screen row stacking missing");
  assert(
    surface.includes("content-visibility:auto") && surface.includes("contain-intrinsic-size"),
    "offscreen rendering guard missing",
  );
  assert(
    css.includes("touch-action:manipulation") &&
      css.includes("--chrome-bg") &&
      css.includes("min-height:48px"),
    "native-feel touch/chrome styling missing",
  );
  assert(
    /\.mt10\{margin-top:var\(--space-4\);\}/.test(css),
    ".mt10 must preserve 10px spacing via --space-4",
  );
  assert(
    /\.subNote\{font-size:var\(--font-size-sm\);/.test(css),
    ".subNote must preserve 12px text size",
  );
  assert(
    /\.subNoteSm\{font-size:var\(--font-size-xs\);/.test(css),
    ".subNoteSm must preserve 11px text size",
  );
  assert(
    /\.histScoreLabel\{[^}]*font-size:var\(--font-size-sm\);/.test(css),
    ".histScoreLabel must preserve 12px text size",
  );
  assert(
    /\.histScoreCount\{[^}]*font-size:var\(--font-size-xs\);/.test(css),
    ".histScoreCount must preserve 11px text size",
  );
  /* v5 段 9: どの画面も使わなくなった旧クラスの規則は style.css から消した */
  const cssRules = css.replace(/\/\*[\s\S]*?\*\//g, "");
  for (const old of [
    ".histTrendRow",
    ".launchPanel",
    ".homeActions",
    ".streakHero",
    ".goalRing",
    ".pageHero",
    ".nativeStack",
    ".settingsGroup",
    ".statbar",
    "header.app",
    ".decisionCard",
    ".sightMiniDial",
  ])
    assert(
      !cssRules.includes(old + "{") &&
        !cssRules.includes(old + " ") &&
        !cssRules.includes(old + ","),
      `retired class ${old} is still in style.css`,
    );
  /* .histSightVal was removed during v2 design-language migration; check retired */
  assert(
    !surface.includes("@keyframes appRise") &&
      !surface.includes("primaryPulse") &&
      surface.includes("scorePop") &&
      surface.includes("markPop") &&
      surface.includes("impactFlash") &&
      surface.includes("shotNew") &&
      surface.includes("freshArrow") &&
      surface.includes("prefers-reduced-motion") &&
      surface.includes("ic-record") &&
      surface.includes("ic-analysis") &&
      html.includes("ic-gear"),
    "minimal recording feedback, tab icons, and reduced-motion guard missing",
  );
  // アイコンの刻印規律（v2 5節）: タブは 24px グリッドのインライン SVG＋butt cap、icon() セットも 24 グリッドで round cap 禁止
  assert(
    html.includes('class="ic ic-record"') &&
      html.includes('viewBox="0 0 24 24"') &&
      html.includes('stroke-linecap="butt"') &&
      !css.includes(".ic-record::before"),
    "tab icons must be inline 24px-grid SVGs with butt caps (no CSS pseudo icons)",
  );
  assert(
    appJs.includes('class="icoInline" viewBox="0 0 24 24"') &&
      !/class="icoInline"[^>]*stroke-linecap="round"/.test(appJs),
    "icon() set must use the 24px grid with butt caps",
  );
  // v5: 選択中のタブは上辺の線で示す（動く下線・浮いた角丸ピル・ガラスは使わない）
  const v5Css = css.slice(css.indexOf("UI v5 foundation"));
  assert(
    css.includes("UI v5 foundation") &&
      /nav\.tabs\{[^}]*bottom:0;[^}]*grid-template-columns:repeat\(4,minmax\(0,1fr\)\);[^}]*border-radius:0;[^}]*backdrop-filter:none;/.test(
        v5Css,
      ) &&
      /nav\.tabs button\.on,nav\.tabs button\[aria-current=page\]\{[^}]*border-top-color:var\(--accent\);/.test(
        v5Css,
      ) &&
      !appJs.includes('setProperty("--active-tab"'),
    "flat bottom-edge tab bar (selected = top rule) missing",
  );
  assert(
    !surface.includes("targetImpact") &&
      !surface.includes("screenIn") &&
      !surface.includes("triggerReleaseMotion") &&
      !surface.includes("arrowFlight"),
    "overdone transition/target animation should not return",
  );
  assert(
    appJs.includes("この条件で記録を始める") &&
      appJs.includes("条件を選ぶ") &&
      appJs.includes("日付・天気・風・メモ"),
    "record launch UI missing",
  );
  assert(
    surface.includes("読み込みに時間がかかっています") &&
      surface.includes("bootFallback") &&
      surface.includes("bootFallbackDelay") &&
      html.includes('id="updBar" hidden'),
    "startup/update fallback should be calm and initially hidden",
  );
  assert(
    !recordSurface.includes("校正用") && !recordSurface.includes("状態確認"),
    "record mode labels should stay user-facing",
  );
  assert(
    surface.includes("FIELD_FACE_SIZES") &&
      surface.includes("cm フィールド") &&
      surface.includes("フィールド 24標的/72射"),
    "field target setup UI missing",
  );
  assert(
    surface.includes("perfectScoreLabel") &&
      surface.includes("secondaryScoreLabel") &&
      surface.includes("5点以上"),
    "field-aware score labels missing",
  );
  assert(
    surface.includes("はじめての使い方") &&
      surface.includes("次から出さない") &&
      surface.includes("activeGuideSeen"),
    "first-run active guide missing",
  );
  assert(
    surface.includes("この条件で記録を始める") &&
      surface.includes("前回と同じ条件") &&
      surface.includes("homeStartBandHtml") &&
      surface.includes("renderRecordConditions") &&
      surface.includes("quickStart") &&
      surface.includes("quickStartMeta") &&
      !surface.includes("今の条件で開始") &&
      surface.includes("function sessionSightFoldHtml") &&
      !surface.includes("summaryDecisionHtml") &&
      surface.includes("setupLens") &&
      surface.includes("insightStrip"),
    "lightweight record flow composition missing",
  );
  assert(
    surface.includes("recScreen") &&
      !appJs.includes("compactHud") &&
      !surface.includes("まず今日の記録を始める。詳しい材料") &&
      !surface.includes("距離・的サイズはこの画面で変更できます") &&
      !surface.includes("タップ＆ドラッグで確定"),
    "record screen should stay compact and low-noise",
  );
  assert(
    /* v5 段 8: 弓具とサイトの冒頭の枠（pageHero）は廃止。仕様表・目盛りの図・調整の目安が入口になる */
    !surface.includes("pageHeroHtml") &&
      !surface.includes("history-hero") &&
      surface.includes("noteMonth") &&
      surface.includes("openMemoDetail") &&
      !surface.includes("いつものセッティングを残す") &&
      surface.includes('data-testid="gear-spec-sheet"') &&
      surface.includes("線の判定に使います") &&
      surface.includes("function sightScaleSvg") &&
      surface.includes("function sightAdviceHtml") &&
      surface.includes("renderActive"),
    "reborn workspace surfaces missing",
  );
  assert(
    surface.includes('data-testid="settings-app-info"') &&
      surface.includes("触感") &&
      surface.includes("共有") &&
      surface.includes("freshReload") &&
      !html.includes("statusPill"),
    "native-feel UI should not crowd the header",
  );
  assert(
    surface.includes("SHOT_REASON_TAGS") &&
      surface.includes("外れた理由") &&
      surface.includes("矢番号") &&
      surface.includes("arrowMetaSummaryHtml"),
    "shot reason and arrow-number note UI missing",
  );
  assert(
    /* v5 段 9: 「次のアクション」「個人データ準備度」「物理校正」の枠は全画面から外した */
    !surface.includes("次のアクション") &&
      !surface.includes("個人データ準備度") &&
      !surface.includes("物理校正:") &&
      surface.includes("スパインの初期候補") &&
      surface.includes("RK4-3D"),
    "old analysis cards left, or spine / trajectory labels missing",
  );
  // 「信頼度」の語の分離（監査 High/Medium 対応）: 射型側は「検出の鮮明さ」、グルーピング側は算出根拠の注記を持つ
  assert(
    surface.includes("検出の鮮明さ") && !appJs.includes("・ 信頼度"),
    "form-tracking must say 検出の鮮明さ, not bare 信頼度, in the capture HUD",
  );
  assert(
    surface.includes("カメラの角度による測定誤差は反映されません") &&
      surface.includes("毎回同じ位置・角度で撮ると比較の精度が上がります"),
    "form-tracking measurement-error and camera-position hints missing",
  );
  assert(
    /* v5 段 9: 「演算信頼度」「判断信頼度」の行と注記は画面から外した（値は CSV の confidence 列に残る） */
    !surface.includes("<span>演算信頼度</span>") &&
      !surface.includes("<span>判断信頼度</span>") &&
      !surface.includes("演算信頼度は 1−1/√(使用本数)"),
    "confidence label rows should be gone from every screen",
  );
  assert(
    surface.includes("アプリ情報・保存状態") && surface.includes("ブラウザ保存"),
    "native readiness UI missing",
  );
  assert(
    surface.includes("端末の中の控え") && !surface.includes("自動バックアップ") &&
      surface.includes("いま控えを残す") &&
      surface.includes("控えの内容に戻しました") &&
      /* データを置き換える操作の注意書きは、その操作の行にある（AGENTS.md） */
      surface.includes('data-testid="settings-data-warning"') &&
      surface.includes("いまのデータは、読み込んだ内容にすべて置き換わります") &&
      surface.includes("いまのデータは控えの内容に置き換わります") &&
      surface.includes("元に戻せません") &&
      !surface.includes("\u81ea\u52d5\u9000\u907f") &&
      !surface.includes("\u9000\u907f\u30c7\u30fc\u30bf"),
    "backup settings copy should be user-facing",
  );
  assert(
    surface.includes("シャフト銘柄") &&
      surface.includes("スパイン（番）") && !surface.includes("番手/スパイン") &&
      surface.includes("ハンドル/弓本体") &&
      surface.includes("HOYT Grand Prix XCEED 2 H25") &&
      surface.includes("HOYT Formula RCRV PODIUM Limbs"),
    "separated gear fields missing",
  );
  assert(
    surface.includes("EASTON X10 ProTour") &&
      surface.includes("SHIBUYA ULTIMA RC IV 520 Carbon") &&
      surface.includes("RAMRODS VEKTOR") &&
      surface.includes("GAS Bowstrings Ghost XV"),
    "expanded gear knowledge missing",
  );
  assert(
    surface.includes("choicePick") &&
      surface.includes("候補にないので手入力") &&
      surface.includes("確認したチューニング"),
    "gear dropdown/tuning UI missing",
  );
  const bowList = gearList("bow");
  const limbList = gearList("limbs");
  assert(!/Formula SR|Formula XD/.test(limbList), "handle names leaked into limb dropdown");
  assert(
    !/MK KOREA ZEST Limbs|MK XD Limbs/.test(bowList),
    "limb names leaked into handle dropdown",
  );

  const gearSettingsSource = fs.readFileSync(
    path.join(root, "scripts", "70-gear-settings.js"),
    "utf8",
  );
  const formViewSource = fs.readFileSync(path.join(root, "scripts", "47-form-view.js"), "utf8");

  assert(
    /function\s+formTrackingEnabled\(\)\s*\{\s*return\s+!!\(db\.settings&&db\.settings\.formTrackingEnabled===true\);?\s*\}/.test(
      formViewSource,
    ),
    "form tracking runtime gate must accept only the literal boolean true",
  );

  function sourceBetween(source, startMarker, endMarker) {
    const start = source.indexOf(startMarker);
    const end = source.indexOf(endMarker, start + startMarker.length);
    assert(start >= 0, `missing source marker: ${startMarker}`);
    assert(end > start, `missing source end marker: ${endMarker}`);
    return source.slice(start, end);
  }

  /* 検証用の診断は v2 の記録から書き出す（AN-101）。以前の「18射の診断」の画面は無い */
  const formV2ViewSource = fs.readFileSync(
    path.join(root, "scripts", "47-form-v2-view.js"),
    "utf8",
  );
  const settingsHelpers = sourceBetween(
    gearSettingsSource,
    "/* FORM_DIAGNOSTIC_SETTINGS_START */",
    "/* FORM_DIAGNOSTIC_SETTINGS_END */",
  );
  for (const copy of ["検証用の書き出し", "診断を書き出す", "体の点の列も含める"]) {
    assert(settingsHelpers.includes(copy), `form diagnostic copy missing: ${copy}`);
  }
  for (const gone of [
    "18射の診断",
    "startFormDiagnosticMatrixFromSettings",
    "fdMatrixStart",
    "以前の撮影画面",
  ]) {
    assert(!gearSettingsSource.includes(gone), `retired diagnostic matrix UI remains: ${gone}`);
  }
  assert(
    settingsHelpers.includes('data-testid="form-diagnostic-section"') &&
      settingsHelpers.includes("data-form-diagnostic-section") &&
      settingsHelpers.includes("hidden") &&
      settingsHelpers.includes("disabled"),
    "diagnostic section has hidden and disabled defaults",
  );
  assert(
    settingsHelpers.includes("db.settings.formDebug===true") &&
      settingsHelpers.includes("db.settings.formDebug!==true") &&
      settingsHelpers.includes("db.settings.formDebugLandmarks===true"),
    "diagnostic settings use exact boolean gates",
  );
  assert(
    /db\.settings\.formTrackingEnabled===true/.test(gearSettingsSource) &&
      !/db\.settings\.formTrackingEnabled\s*\?/.test(gearSettingsSource) &&
      !/!!\s*db\.settings\.formTrackingEnabled/.test(gearSettingsSource),
    "form tracking chips use exact boolean gates",
  );
  const exportHandler = sourceBetween(
    formV2ViewSource,
    "async function formV2ExportDiagnostics",
    "\n}\n",
  );
  assert(
    exportHandler.indexOf("db.settings.formDebug !== true") <
      exportHandler.indexOf("await appConfirm") &&
      exportHandler.lastIndexOf("db.settings.formDebug !== true") >
        exportHandler.indexOf("await appConfirm"),
    "diagnostic export checks the exact setting before and after the confirmation",
  );
  assert(
    exportHandler.includes("db.settings.formDebugLandmarks === true") &&
      exportHandler.includes("FormV2.diagnostics(") &&
      exportHandler.includes("shareFormDiagnosticsJson(json)"),
    "diagnostic export builds from FormV2.diagnostics and uses the shared transport",
  );
  for (const forbidden of [
    "shareOrDownloadText",
    "lastBackupAt",
    "writeSafetySnapshot",
    "scheduleSafetySnapshot",
    "JSON.stringify(db",
    "save(",
    "fetch(",
  ]) {
    assert(!exportHandler.includes(forbidden), `diagnostic export excludes ${forbidden}`);
  }
  /* 以前の撮影画面へは、どの画面からも行けない（関数の定義と、その中の呼び出しだけが残る） */
  const appSources = fs
    .readdirSync(path.join(root, "scripts"))
    .filter((f) => f.endsWith(".js"))
    .map((f) => [f, fs.readFileSync(path.join(root, "scripts", f), "utf8")]);
  for (const [file, source] of appSources) {
    const body =
      file === "47-form-view.js"
        ? source.slice(0, source.indexOf("function openFormCapture(){"))
        : source;
    assert(
      !/openFormCapture|openFormReplay|startFormReplay\(/.test(
        body.replace(/\/\*[\s\S]*?\*\//g, ""),
      ),
      `${file} must not reach the earlier capture screen`,
    );
  }
  assert(
    !formViewSource.includes("form-diagnostic-section") &&
      !html.includes("form-diagnostic-section"),
    "diagnostic controls stay out of the primary capture surface",
  );
}

function freePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const port = server.address().port;
      server.close(() => resolve(port));
    });
  });
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function stopProcess(proc) {
  if (proc.exitCode !== null) return;
  const closed = new Promise((resolve) => proc.once("close", resolve));
  proc.kill();
  await Promise.race([closed, sleep(1500)]);
}

function makeStderrTail(maxLines) {
  let buf = "";
  const lines = [];
  return {
    feed(chunk) {
      buf += chunk.toString("utf8");
      let idx;
      while ((idx = buf.indexOf("\n")) !== -1) {
        lines.push(buf.slice(0, idx));
        if (lines.length > maxLines) lines.shift();
        buf = buf.slice(idx + 1);
      }
    },
    tail() {
      const rest = lines.slice();
      if (buf) rest.push(buf);
      return rest.slice(-maxLines).join("\n");
    },
  };
}

async function rmDirWithRetry(dir) {
  for (let attempt = 0; attempt < 8; attempt++) {
    try {
      if (fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
      return;
    } catch (err) {
      if (attempt === 7) throw err;
      await sleep(160);
    }
  }
}

async function fetchJson(url, timeoutMs = 5000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    assert(res.ok, `HTTP ${res.status} from ${url}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function waitForPageTarget(port, isProcAlive) {
  const deadline = Date.now() + 30000;
  let lastError = "";
  while (Date.now() < deadline) {
    if (isProcAlive && !isProcAlive()) {
      throw new Error(
        `Chrome process exited before DevTools became reachable${lastError ? `: ${lastError}` : ""}`,
      );
    }
    try {
      const targets = await fetchJson(`http://127.0.0.1:${port}/json/list`, 1000);
      const page = targets.find((t) => t.type === "page" && t.webSocketDebuggerUrl);
      if (page) return page.webSocketDebuggerUrl;
    } catch (err) {
      lastError = err.message;
    }
    await sleep(120);
  }
  throw new Error(
    `Timed out waiting for Chrome DevTools page target${lastError ? `: ${lastError}` : ""}`,
  );
}

function createCdpClient(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    let nextId = 1;
    const pending = new Map();
    const eventWaiters = [];
    const openTimer = setTimeout(
      () => reject(new Error("Timed out opening DevTools websocket")),
      8000,
    );

    ws.addEventListener("open", () => {
      clearTimeout(openTimer);
      resolve({
        send(method, params = {}) {
          const id = nextId++;
          ws.send(JSON.stringify({ id, method, params }));
          return new Promise((res, rej) => pending.set(id, { res, rej, method }));
        },
        waitEvent(method, timeoutMs = 5000) {
          return new Promise((res, rej) => {
            const timer = setTimeout(() => {
              const idx = eventWaiters.findIndex((w) => w.res === res);
              if (idx >= 0) eventWaiters.splice(idx, 1);
              rej(new Error(`Timed out waiting for ${method}`));
            }, timeoutMs);
            eventWaiters.push({ method, res, rej, timer });
          });
        },
        close() {
          ws.close();
        },
      });
    });

    ws.addEventListener("message", (ev) => {
      const raw = typeof ev.data === "string" ? ev.data : Buffer.from(ev.data).toString("utf8");
      const msg = JSON.parse(raw);
      if (msg.id && pending.has(msg.id)) {
        const task = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) task.rej(new Error(`${task.method}: ${msg.error.message}`));
        else task.res(msg.result || {});
        return;
      }
      if (msg.method) {
        for (let i = eventWaiters.length - 1; i >= 0; i--) {
          const waiter = eventWaiters[i];
          if (waiter.method === msg.method) {
            eventWaiters.splice(i, 1);
            clearTimeout(waiter.timer);
            waiter.res(msg.params || {});
          }
        }
      }
    });

    ws.addEventListener("error", (err) =>
      reject(new Error(`DevTools websocket error: ${err.message || err.type || err}`)),
    );
  });
}

const LAUNCH_ATTEMPTS = 3;

async function launchBrowserOnce(browser, profile) {
  await rmDirWithRetry(profile);
  fs.mkdirSync(profile, { recursive: true });
  const port = await freePort();
  const args = [
    "--headless=new",
    "--no-sandbox",
    "--disable-gpu",
    "--disable-gpu-compositing",
    "--disable-software-rasterizer",
    "--disable-accelerated-2d-canvas",
    "--disable-dev-shm-usage",
    "--force-device-scale-factor=1",
    "--hide-scrollbars",
    "--disable-background-networking",
    "--allow-file-access-from-files",
    "--no-first-run",
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profile}`,
    "about:blank",
  ];
  const proc = spawn(browser, args, { stdio: ["ignore", "ignore", "pipe"] });
  const stderrTail = makeStderrTail(20);
  proc.stderr.on("data", (chunk) => stderrTail.feed(chunk));

  let exited = false;
  let spawnError = null;
  proc.on("error", (err) => {
    exited = true;
    spawnError = err;
  });
  proc.on("exit", () => {
    exited = true;
  });
  const isProcAlive = () => !exited;

  try {
    if (spawnError) throw spawnError;
    const wsUrl = await waitForPageTarget(port, isProcAlive);
    const client = await createCdpClient(wsUrl);
    return { proc, client, stderrTail };
  } catch (err) {
    const tail = stderrTail.tail();
    const detail = tail ? `\n--- chrome stderr (tail) ---\n${tail}` : "";
    await stopProcess(proc);
    await rmDirWithRetry(profile);
    throw new Error(`${err.message}${detail}`, { cause: err });
  }
}

async function launchBrowserWithRetry(browser, profile) {
  let lastErr;
  for (let attempt = 1; attempt <= LAUNCH_ATTEMPTS; attempt++) {
    try {
      return await launchBrowserOnce(browser, profile);
    } catch (err) {
      lastErr = err;
      if (attempt < LAUNCH_ATTEMPTS) {
        await sleep(250);
      }
    }
  }
  throw new Error(`Chrome launch failed after ${LAUNCH_ATTEMPTS} attempts: ${lastErr.message}`);
}

async function screenshot(browser, view) {
  const profile = path.join(outDir, `.profile-${view.name}`);
  const shot = path.join(outDir, `${view.name}.png`);
  const { proc, client } = await launchBrowserWithRetry(browser, profile);
  try {
    await client.send("Page.enable");
    await client.send("Runtime.enable");
    await client.send("Emulation.setDeviceMetricsOverride", {
      width: view.width,
      height: view.height,
      deviceScaleFactor: 1,
      mobile: view.width <= 520,
    });
    await client.send("Emulation.setTouchEmulationEnabled", { enabled: view.width <= 520 });
    const load = client.waitEvent("Page.loadEventFired", 10000).catch(() => null);
    await client.send("Page.navigate", { url: `${appUrl}?uiSmoke=${Date.now()}-${view.name}` });
    await load;
    await client.send("Runtime.evaluate", {
      expression:
        "new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))",
      awaitPromise: true,
    });
    const metrics = await client.send("Runtime.evaluate", {
      expression: `(() => {
        const vw = window.innerWidth;
        const overflow = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - vw;
        const gear = document.querySelector("#btnSettings")?.getBoundingClientRect();
        const tabs = [...document.querySelectorAll("nav.tabs button")].map(b => b.getBoundingClientRect());
        return {
          vw,
          overflow,
          gear: gear && { left: gear.left, right: gear.right, width: gear.width },
          tabs: tabs.map(t => ({ left: t.left, right: t.right, width: t.width })),
          navBottom: document.querySelector("nav.tabs").getBoundingClientRect().bottom,
          vh: window.innerHeight,
          header: document.querySelectorAll("header.app").length,
          title: document.querySelector("#viewTitle")?.textContent,
        };
      })()`,
      returnByValue: true,
    });
    const value = metrics.result.value;
    assert(value.overflow <= 1, `${view.name} has horizontal overflow: ${JSON.stringify(value)}`);
    assert(
      value.gear &&
        value.gear.width >= 44 &&
        value.gear.left >= 0 &&
        value.gear.right <= value.vw + 1,
      `${view.name} settings button is clipped: ${JSON.stringify(value.gear)}`,
    );
    assert(
      value.tabs.length === 4 &&
        value.tabs.every((t) => t.left >= -1 && t.right <= value.vw + 1 && t.width > 44),
      `${view.name} tab bar is clipped: ${JSON.stringify(value.tabs)}`,
    );
    assert(
      Math.abs(value.navBottom - value.vh) <= 1,
      `${view.name} tab bar must sit on the bottom edge: ${value.navBottom} / ${value.vh}`,
    );
    assert(
      value.header === 0 && value.title === "記録",
      `${view.name} must show the screen title row without a header band: ${JSON.stringify(value)}`,
    );
    const capture = await client.send("Page.captureScreenshot", {
      format: "png",
      fromSurface: true,
      captureBeyondViewport: false,
    });
    fs.writeFileSync(shot, Buffer.from(capture.data, "base64"));
    assert(fs.existsSync(shot), `Screenshot was not created: ${shot}`);
    const size = pngSize(shot);
    assert(
      size.width === view.width && size.height === view.height,
      `Unexpected screenshot size for ${view.name}: ${size.width}x${size.height}`,
    );
    /* 白紙（何も描けていない）検出。以前は 12000 bytes の固定値だったが、PNG の大きさは
       描かれる文字のフォントに左右される（CI の ubuntu には日本語フォントが無く、文字が豆腐になる。
       v5 の暗く平らな記録タブは、それで 1万 bytes を切る）。同じ画面の中身を隠して撮った
       「背景だけ」の画像と画素ごとに比べ、色の違う画素が 1% を超えることを確かめる（白紙なら 0%。広い画面では中身が中央の列だけなので約3%）（大きさの比はフォントで変わるので使わない） */
    await client.send("Runtime.evaluate", {
      expression: `(() => {
        const s = document.createElement("style");
        s.textContent = "html *{visibility:hidden!important}";
        document.head.appendChild(s);
        return new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      })()`,
      awaitPromise: true,
    });
    const blankCapture = await client.send("Page.captureScreenshot", {
      format: "png",
      fromSurface: true,
      captureBeyondViewport: false,
    });
    const drawn = differingPixelRatio(
      decodePng(fs.readFileSync(shot)),
      decodePng(Buffer.from(blankCapture.data, "base64")),
    );
    assert(
      drawn > 0.01,
      `Screenshot looks blank for ${view.name}: only ${(drawn * 100).toFixed(1)}% of pixels differ from the background`,
    );
    return { file: shot, ...size, drawn };
  } finally {
    if (client) client.close();
    await stopProcess(proc);
    const full = ensureInsideRoot(profile);
    await rmDirWithRetry(full);
  }
}

async function main() {
  cleanDir(outDir);
  staticUiChecks();
  const browser = findBrowser();
  const views = [
    { name: "iphone-390", width: 390, height: 844 },
    { name: "small-360", width: 360, height: 780 },
    { name: "desktop-1280", width: 1280, height: 800 },
  ];
  const shots = [];
  for (const view of views) {
    shots.push(await screenshot(browser, view));
  }
  console.log(`UI smoke checks OK (${path.basename(browser)})`);
  shots.forEach((s) =>
    console.log(
      `${path.relative(root, s.file)} ${s.width}x${s.height} ${s.bytes} bytes (${(s.drawn * 100).toFixed(1)}% of pixels differ from the background)`,
    ),
  );
}

main().catch((err) => {
  console.error(err.stack || err.message);
  process.exit(1);
});
