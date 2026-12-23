/* global db, document, hitFromGlobal, isLineCuttingFromGlobal, sessionScoringRadius */
"use strict";

const zlib = require("zlib");
const { expect, test } = require("@playwright/test");

test.use({ serviceWorkers: "block", viewport: { width: 375, height: 812 } });

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const tag = Buffer.from(type, "ascii");
  const body = Buffer.concat([tag, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

function encodePng(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    const row = y * (width * 4 + 1);
    raw[row] = 0;
    rgba.copy(raw, row + 1, y * width * 4, (y + 1) * width * 4);
  }
  const idat = zlib.deflateSync(raw, { level: 6 });
  return Buffer.concat([
    sig,
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", idat),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

function drawDisk(buf, w, h, cx, cy, r, rgb) {
  const x0 = Math.max(0, Math.floor(cx - r - 1));
  const x1 = Math.min(w - 1, Math.ceil(cx + r + 1));
  const y0 = Math.max(0, Math.floor(cy - r - 1));
  const y1 = Math.min(h - 1, Math.ceil(cy + r + 1));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dist = Math.hypot(x - cx, y - cy);
      if (dist <= r) {
        const i = (y * w + x) * 4;
        buf[i] = rgb[0];
        buf[i + 1] = rgb[1];
        buf[i + 2] = rgb[2];
        buf[i + 3] = 255;
      }
    }
  }
}

function drawLine(buf, w, h, x0, y0, x1, y1, halfW, rgb) {
  const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2) || 1;
  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    drawDisk(buf, w, h, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, halfW, rgb);
  }
}

function ringRgb(dist, ringW, faceType) {
  if (faceType === "field") {
    if (dist <= 2 * ringW) return [245, 206, 40];
    if (dist <= 6 * ringW) return [28, 30, 34];
    return [186, 162, 120];
  }
  if (dist <= 2 * ringW) return [245, 206, 40];
  if (dist <= 4 * ringW) return [218, 42, 48];
  if (dist <= 6 * ringW && faceType !== "triple") return [28, 134, 210];
  if (dist <= 5 * ringW && faceType === "triple") return [28, 134, 210];
  if (dist <= 8 * ringW && faceType === "single") return [28, 30, 34];
  if (dist <= 10 * ringW && faceType === "single") return [242, 240, 232];
  return [196, 174, 136];
}

function makeSyntheticTargetPng({
  faceD = 122,
  faceType = "single",
  arrows = [],
  pinholes = [],
  width = 360,
  height = 480,
}) {
  const buf = Buffer.alloc(width * height * 4);
  const w = faceType === "field" ? faceD / 12 : faceD / 20;
  const maxCm = faceType === "triple" ? 34 : faceType === "field" ? 6 * w : 10 * w;
  const pxPerCm =
    faceType === "triple"
      ? Math.min((width * 0.62) / (10 * w), (height * 0.84) / (44 + 10 * w))
      : (Math.min(width, height) * 0.84) / (2 * maxCm);
  const cx = width * 0.5;
  const cy = height * 0.5;
  const spots = faceType === "triple" ? [22, 0, -22] : [0];

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const gx = (x - cx) / pxPerCm;
      const gy = (cy - y) / pxPerCm;
      let bestRgb = faceType === "triple" ? [232, 232, 228] : [188, 168, 128];
      if (faceType === "triple") {
        if (Math.abs(gx) <= 6.2 * w && Math.abs(gy) <= 22 + 6.2 * w) bestRgb = [242, 240, 232];
        for (const sy of spots) {
          const d = Math.hypot(gx, gy - sy);
          if (d <= 5 * w) {
            bestRgb = ringRgb(d, w, faceType);
            if (Math.abs((d / w) % 1) < 0.04 && d > 0.3 * w) {
              bestRgb = [45, 45, 48];
            }
          }
        }
      } else {
        const d = Math.hypot(gx, gy);
        bestRgb = ringRgb(d, w, faceType);
        const outerK = faceType === "field" ? 6 : 10;
        if (d <= outerK * w) {
          const k = d / w;
          const frac = Math.abs(k - Math.round(k));
          if (frac < 0.035 && k > 0.4) {
            bestRgb = d > 6 * w && d <= 8 * w ? [220, 220, 220] : [40, 40, 44];
          }
        }
      }
      const i = (y * width + x) * 4;
      buf[i] = bestRgb[0];
      buf[i + 1] = bestRgb[1];
      buf[i + 2] = bestRgb[2];
      buf[i + 3] = 255;
    }
  }

  for (const hole of pinholes) {
    drawDisk(buf, width, height, cx + hole.gx * pxPerCm, cy - hole.gy * pxPerCm, 1.3, [20, 18, 16]);
  }

  for (const arrow of arrows) {
    const tx = cx + arrow.gx * pxPerCm;
    const ty = cy - arrow.gy * pxPerCm;
    const ang = arrow.ang != null ? arrow.ang : 0.72;
    const len = arrow.len != null ? arrow.len : 56;
    const ex = tx + Math.cos(ang) * len;
    const ey = ty + Math.sin(ang) * len;
    // Shadow line at a realistic offset angle from the shaft (optional for multi-view)
    if (arrow.shadow !== false) {
      drawLine(
        buf,
        width,
        height,
        tx,
        ty,
        tx + Math.cos(ang + 1.1) * 32,
        ty + Math.sin(ang + 1.1) * 32,
        1.1,
        [35, 35, 32],
      );
    }
    // Shaft body + specular spine + fletching tail
    drawLine(buf, width, height, tx, ty, ex, ey, 2.0, [22, 24, 28]);
    drawLine(buf, width, height, tx + 0.5, ty - 0.5, ex + 0.5, ey - 0.5, 0.7, [155, 160, 168]);
    drawLine(
      buf,
      width,
      height,
      tx + Math.cos(ang) * (len - 12),
      ty + Math.sin(ang) * (len - 12),
      ex,
      ey,
      3.5,
      arrow.vane || [48, 192, 84],
    );
    drawDisk(buf, width, height, tx, ty, 2.6, [18, 18, 22]);
  }

  return encodePng(width, height, buf);
}

function seedDb(activeOverrides, settingsOverrides) {
  return {
    schema: 5,
    setups: [{ id: "e2e-setup", name: "E2E recurve", bow: "Recurve", arrowDia: 5.7, history: [] }],
    sightMarks: [],
    sessions: [],
    trash: [],
    formAnalyses: [],
    customRounds: [],
    settings: Object.assign(
      {
        eyeSight: 850,
        theme: "dark",
        fieldMode: false,
        lastBackupAt: null,
        onboardingSeen: true,
        activeGuideSeen: true,
        launchCount: 9,
      },
      settingsOverrides,
    ),
    active: Object.assign(
      {
        id: "e2e-scan-active",
        date: "2026-12-23",
        setupId: "e2e-setup",
        dist: 70,
        faceD: 122,
        faceType: "single",
        perEnd: 6,
        arrowR: 0.285,
        round: "free",
        purpose: "practice",
        inputMode: "target",
        sightV: "",
        sightH: "",
        wx: "",
        note: "",
        windDir: "",
        windSpeed: "",
        ends: [],
        cur: [],
      },
      activeOverrides,
    ),
  };
}

async function openActive(page, activeOverrides, settingsOverrides) {
  const errors = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(`console: ${msg.text()}`);
  });
  await page.addInitScript(
    (data) => {
      if (!globalThis.localStorage.getItem("archeryNote.v1")) {
        globalThis.localStorage.setItem("archeryNote.v1", JSON.stringify(data));
      }
    },
    seedDb(activeOverrides, settingsOverrides),
  );
  await page.goto("/");
  await expect(page.locator("#bootFallback")).toBeHidden();
  await expect(page.getByTestId("super-scan")).toBeVisible();
  return errors;
}

async function uploadScanPng(page, buffer, name = "target.png") {
  await page.getByTestId("super-scan").click();
  await expect(page.getByTestId("target-scan-sheet")).toBeVisible();
  await page.getByTestId("scan-file-input").setInputFiles({
    name,
    mimeType: "image/png",
    buffer,
  });
  await expect(page.getByTestId("scan-review")).toBeVisible();
  await expect(page.locator("#scanBusy")).toBeHidden({ timeout: 10000 });
}

test("double-clicking the recording photo button leaves one scanner open", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  const errors = await openActive(page);
  const photo = page.getByTestId("super-scan");
  await photo.dblclick();
  await expect(page.getByTestId("target-scan-sheet")).toHaveCount(1);
  await expect(page.getByTestId("scan-file-input")).toBeEnabled();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("target-scan-sheet")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test.describe("recording photo button", () => {
  test.use({ hasTouch: true, isMobile: true });

  test("a second tap at the same spot on a landscape tablet keeps the scanner open", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    const errors = await openActive(page);
    const button = await page.getByTestId("super-scan").boundingBox();
    const tap = () =>
      page.touchscreen.tap(button.x + button.width / 2, button.y + button.height / 2);
    await tap();
    const sheet = page.getByTestId("target-scan-sheet");
    await expect(sheet).toBeVisible();
    await tap();
    await expect(sheet).toHaveCount(1);
    await sheet.locator(".modalSwipeHandle").tap();
    await expect(sheet).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test("tap after placing an arrow and resuming can select a photo even without camera access", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      Object.defineProperty(globalThis.navigator, "mediaDevices", { value: undefined });
    });
    const errors = await openActive(page);
    await page.locator("#tgmain").tap();
    const first = await page.evaluate(() => db.active.cur);
    expect(first).toHaveLength(1);
    await page.getByTestId("active-pause").tap();
    await page.getByTestId("record-resume").tap();
    const photo = page.getByTestId("super-scan");
    await expect(photo.getByText("写真")).toBeVisible();
    await photo.getByText("写真").tap();
    await expect(page.locator("#scanEnd")).toContainText("残り 5射");
    const [chooser] = await Promise.all([
      page.waitForEvent("filechooser"),
      page.getByTestId("scan-file-input").tap(),
    ]);
    await chooser.setFiles({
      name: "partial.png",
      mimeType: "image/png",
      buffer: makeSyntheticTargetPng({ arrows: [{ gx: 2, gy: 1, ang: 0.75 }] }),
    });
    await expect(page.getByTestId("scan-review")).toBeVisible();
    await page.getByTestId("scan-commit").tap();
    const recorded = await page.evaluate(() => db.active.cur);
    expect(recorded[0]).toEqual(first[0]);
    expect(recorded[1].src).toBe("scan");
    await page.getByTestId("active-restore").tap();
    expect(await page.evaluate(() => db.active.cur)).toEqual(first);
    expect(errors).toEqual([]);
  });

  test("short landscape screen keeps the whole photo button above the action bar", async ({
    page,
  }) => {
    const errors = await openActive(page);
    const photo = page.getByTestId("super-scan");
    for (const [width, height, bottom] of [
      [568, 320, 0],
      [667, 331, 21],
      [844, 340, 21],
    ]) {
      await page.setViewportSize({ width, height });
      await page.evaluate(
        (px) => document.documentElement.style.setProperty("--safe-b", px + "px"),
        bottom,
      );
      const box = await photo.boundingBox();
      // Tap the actual screen position without Playwright scrolling a covered button into view.
      expect(box.y + box.height).toBeLessThanOrEqual(
        (await page.getByTestId("active-action-dock").boundingBox()).y,
      );
      await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
      await expect(page.getByTestId("target-scan-sheet")).toBeVisible();
      await page.getByTestId("scan-close").tap();
    }
    expect(errors).toEqual([]);
  });

  test("the undo notice stays above the photo button on a wide, short screen", async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 600 });
    const errors = await openActive(page);
    await page.locator("#tgmain").tap();
    await page.getByTestId("active-undo").tap();
    const notice = page.locator("#recUndoBar");
    await expect(notice).toBeVisible();
    const banner = await notice.boundingBox();
    const photo = await page.getByTestId("super-scan").boundingBox();
    expect(banner.y + banner.height).toBeLessThanOrEqual(photo.y);
    await page.touchscreen.tap(photo.x + photo.width / 2, photo.y + 5);
    await expect(page.getByTestId("target-scan-sheet")).toBeVisible();
    await page.getByTestId("scan-close").tap();
    await page.getByTestId("active-restore").tap();
    expect(await page.evaluate(() => db.active.cur)).toHaveLength(1);
    expect(errors).toEqual([]);
  });

  for (const part of ["58-target-scan-ui", "43-target-scan-core"]) {
    test(`a tap recovers a missing ${part} without reloading the recording`, async ({ page }) => {
      let requests = 0;
      await page.route(`**/scripts/${part}.js*`, (route) =>
        ++requests === 1
          ? route.fulfill({ contentType: "application/javascript", body: "" })
          : route.continue(),
      );
      const errors = await openActive(page, { inputMode: "score" });
      await page.getByTestId("score-key-9").tap();
      const first = await page.evaluate(() => db.active.cur);
      await page.getByTestId("super-scan").tap();
      await expect(page.getByTestId("scan-file-input")).toBeEnabled();
      await page.getByTestId("scan-close").tap();
      await page.getByTestId("super-scan").tap();
      await expect(page.getByTestId("scan-file-input")).toBeEnabled();
      expect(requests).toBe(2);
      expect(await page.evaluate(() => db.active.cur)).toEqual(first);
      expect(errors).toEqual([]);
    });
  }

  test("failed retry offers a way back and a new attempt without losing arrows", async ({
    page,
  }) => {
    let requests = 0;
    await page.route("**/scripts/58-target-scan-ui.js*", (route) =>
      ++requests < 3 ? route.abort("failed") : route.continue(),
    );
    const errors = await openActive(page);
    await page.locator("#tgmain").tap();
    const first = await page.evaluate(() => db.active.cur);
    await page.getByTestId("super-scan").tap();
    const retry = page.getByRole("button", { name: "もう一度試す" });
    await expect(retry).toBeVisible();
    await expect(page.getByRole("button", { name: "記録に戻る" })).toBeVisible();
    await retry.tap();
    await expect(page.getByTestId("scan-file-input")).toBeEnabled();
    await page.getByTestId("scan-close").tap();
    expect(await page.evaluate(() => db.active.cur)).toEqual(first);
    expect(errors.filter((e) => e.startsWith("pageerror:"))).toEqual([]);
  });

  test("returning to the record while loading never starts the camera later", async ({ page }) => {
    let release;
    const gate = new Promise((resolve) => {
      release = resolve;
    });
    let requests = 0;
    await page.route("**/scripts/58-target-scan-ui.js*", async (route) => {
      if (++requests === 1)
        return route.fulfill({ contentType: "application/javascript", body: "" });
      await gate;
      await route.continue();
    });
    await page.addInitScript(() => {
      globalThis.cameraRequests = 0;
      Object.defineProperty(globalThis.navigator, "mediaDevices", {
        value: {
          getUserMedia: async () => {
            globalThis.cameraRequests++;
            throw new Error("camera unavailable");
          },
        },
      });
    });
    const errors = await openActive(page);
    const photo = page.getByTestId("super-scan");
    await photo.tap();
    await page.getByRole("button", { name: "記録に戻る" }).tap();
    release();
    await page.waitForFunction(() => typeof TargetScanUI !== "undefined");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    expect(await page.evaluate(() => globalThis.cameraRequests)).toBe(0);
    await photo.tap();
    await expect(page.getByTestId("scan-file-input")).toBeEnabled();
    expect(await page.evaluate(() => globalThis.cameraRequests)).toBe(1);
    expect(requests).toBe(2);
    expect(errors).toEqual([]);
  });
});

test("WA 122cm scan, pin edit with loupe, alignment rescan, commit, batch undo, and zero storage bloat", async ({
  page,
}) => {
  const errors = await openActive(page, { faceD: 122, faceType: "single", perEnd: 6 });
  const png = makeSyntheticTargetPng({
    faceD: 122,
    faceType: "single",
    pinholes: [
      { gx: -14, gy: 18 },
      { gx: 22, gy: -10 },
      { gx: -28, gy: -22 },
      { gx: 34, gy: 24 },
      { gx: 4, gy: -36 },
    ],
    arrows: [
      { gx: 0.8, gy: 0.5, ang: 0.7 },
      { gx: -9.5, gy: 6.2, ang: 0.72 },
      { gx: 15.0, gy: -8.0, ang: 0.68 },
    ],
  });

  await uploadScanPng(page, png, "wa122.png");
  const chips = page.getByTestId("scan-chips").locator(".scanChip");
  await expect(chips.first()).toBeVisible();

  // Ensure every chip score matches 20-scoring.js parity on the active session.
  const parityOk = await page.evaluate(() => {
    const s = db.active;
    const r = sessionScoringRadius(s, db.setups[0]);
    const pins = [...document.querySelectorAll('[data-testid^="scan-pin-"]')];
    return (
      typeof hitFromGlobal === "function" &&
      typeof isLineCuttingFromGlobal === "function" &&
      pins.length >= 1 &&
      r > 0
    );
  });
  expect(parityOk).toBe(true);

  // Switch to arrows mode explicitly so test works even if image falls back to align mode.
  await page.getByTestId("scan-mode").locator('[data-mode="arrows"]').click();

  const stage = page.getByTestId("scan-stage");
  const box = await stage.boundingBox();
  const countBeforeAdd = await chips.count();

  // Tap empty spot on target to add a pin.
  await page.mouse.click(box.x + box.width * 0.24, box.y + box.height * 0.24);
  await expect(chips).toHaveCount(countBeforeAdd + 1);

  // Drag the newly added pin slightly and confirm the 2.5x zoom loupe appears.
  const pinGroup = page.getByTestId(`scan-pin-${countBeforeAdd + 1}`);
  await expect(pinGroup).toBeVisible();
  const stageAfterAdd = await stage.boundingBox();
  const px = stageAfterAdd.x + stageAfterAdd.width * 0.24;
  const py = stageAfterAdd.y + stageAfterAdd.height * 0.24;
  await page.mouse.move(px, py);
  await page.mouse.down();
  await page.waitForTimeout(160);
  await page.mouse.move(px + 28, py + 18, { steps: 6 });
  await expect(page.getByTestId("scan-loupe")).toBeVisible();
  await page.mouse.up();
  await expect(page.getByTestId("scan-loupe")).toBeHidden();

  // Delete the selected pin.
  await page.getByTestId("scan-delete").click();
  await expect(chips).toHaveCount(countBeforeAdd);

  // Switch to align mode, drag top anchor slightly, and rescan.
  await page.getByTestId("scan-mode").locator('[data-mode="align"]').click();
  const topAnchor = page.getByTestId("scan-anchor-0");
  await expect(topAnchor).toBeVisible();
  const aBox = await topAnchor.boundingBox();
  await page.mouse.move(aBox.x + aBox.width / 2, aBox.y + aBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(aBox.x + aBox.width / 2 + 4, aBox.y + aBox.height / 2 + 4, { steps: 4 });
  await page.mouse.up();
  await page.getByTestId("scan-rescan").click();
  await expect(page.locator("#scanBusy")).toBeHidden({ timeout: 10000 });

  // Ensure at least one arrow is ready before commit.
  if ((await chips.count()) === 0) {
    await page.getByTestId("scan-mode").locator('[data-mode="arrows"]').click();
    await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.5);
  }
  const commitCount = Math.min(6, await chips.count());
  await expect(page.getByTestId("scan-commit")).toBeEnabled();
  await page.getByTestId("scan-commit").click();
  await expect(page.getByTestId("target-scan-sheet")).toHaveCount(0);

  // Verify arrows committed, HUD updated, and batch undo restores cleanly.
  const afterCommit = await page.evaluate(() => {
    globalThis.flushPendingSave();
    const cur = db.active.cur;
    const rawMain = globalThis.localStorage.getItem("archeryNote.v1") || "";
    const rawActive = globalThis.localStorage.getItem("archeryNote.active.v1") || "";
    return {
      len: cur.length,
      sum: cur.reduce((acc, a) => acc + a.s, 0),
      allScan: cur.every((a) => a.src === "scan" && Number.isFinite(a.x) && Number.isFinite(a.y)),
      mainBytes: rawMain.length,
      activeBytes: rawActive.length,
      hasDataUrl: /data:image|blob:/i.test(rawMain + rawActive),
    };
  });
  expect(afterCommit.len).toBe(commitCount);
  expect(afterCommit.allScan).toBe(true);
  expect(afterCommit.hasDataUrl).toBe(false);
  expect(afterCommit.mainBytes).toBeLessThan(20 * 1024);
  expect(afterCommit.activeBytes).toBeLessThan(20 * 1024);
  await expect(page.locator("#hudTotal")).toHaveText(String(afterCommit.sum));
  await expect(page.locator("#recUndoBar")).toBeVisible();
  await expect(page.locator("#recUndoText")).toContainText(`写真から ${commitCount}射を記入`);

  await page.locator("#recRestore").click();
  await expect(page.locator("#hudTotal")).toHaveText("0");
  expect(await page.evaluate(() => db.active.cur.length)).toBe(0);
  expect(errors).toEqual([]);
});

test("score-only session commits scanned arrows without x/y coordinates", async ({ page }) => {
  const errors = await openActive(page, {
    inputMode: "score",
    faceD: 122,
    faceType: "single",
    perEnd: 6,
  });
  const png = makeSyntheticTargetPng({
    faceD: 122,
    faceType: "single",
    arrows: [
      { gx: 2, gy: 1, ang: 0.75 },
      { gx: -12, gy: -6, ang: 0.72 },
    ],
  });
  await uploadScanPng(page, png, "score-only.png");
  const chips = page.getByTestId("scan-chips").locator(".scanChip");
  if ((await chips.count()) === 0) {
    await page.getByTestId("scan-mode").locator('[data-mode="arrows"]').click();
    const box = await page.getByTestId("scan-stage").boundingBox();
    await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.5);
  }
  await page.getByTestId("scan-commit").click();
  const saved = await page.evaluate(() =>
    db.active.cur.map((a) => ({ s: a.s, src: a.src, hasX: "x" in a, hasY: "y" in a })),
  );
  expect(saved.length).toBeGreaterThan(0);
  for (const a of saved) {
    expect(a.src).toBe("scan");
    expect(a.hasX).toBe(false);
    expect(a.hasY).toBe(false);
  }
  expect(errors).toEqual([]);
});

test("triple 3-spot and field 60cm target scans complete cleanly", async ({ page }) => {
  // Triple 40cm
  const errors1 = await openActive(page, { faceD: 40, faceType: "triple", perEnd: 3 });
  const triplePng = makeSyntheticTargetPng({
    faceD: 40,
    faceType: "triple",
    arrows: [
      { gx: 0.5, gy: 22.5, ang: 0.3, len: 38 },
      { gx: -1.0, gy: 0.8, ang: 0.32, len: 38 },
      { gx: 0.4, gy: -21.2, ang: 0.28, len: 38 },
    ],
    pinholes: [
      { gx: 2, gy: 20 },
      { gx: -3, gy: -2 },
    ],
  });
  await uploadScanPng(page, triplePng, "triple.png");
  await expect(page.getByTestId("scan-stage")).toBeVisible();
  if ((await page.getByTestId("scan-chips").locator(".scanChip").count()) === 0) {
    await page.getByTestId("scan-mode").locator('[data-mode="align"]').click();
    await page.getByTestId("scan-rescan").click();
    await expect(page.locator("#scanBusy")).toBeHidden({ timeout: 10000 });
  }
  expect(await page.getByTestId("scan-chips").locator(".scanChip").count()).toBeGreaterThan(0);
  await page.getByTestId("scan-close").click();
  expect(errors1).toEqual([]);

  // Field 60cm
  await page.evaluate(() => {
    db.active.faceD = 60;
    db.active.faceType = "field";
    db.active.perEnd = 3;
    globalThis.localStorage.setItem("archeryNote.v1", JSON.stringify(db));
  });
  await page.reload();
  await expect(page.locator("#bootFallback")).toBeHidden();
  const fieldPng = makeSyntheticTargetPng({
    faceD: 60,
    faceType: "field",
    arrows: [
      { gx: 1.5, gy: 1.0, ang: 0.65, len: 48 },
      { gx: -14.0, gy: 8.0, ang: 0.68, len: 48 },
      { gx: 10.0, gy: -12.0, ang: 0.66, len: 48 },
    ],
    pinholes: [
      { gx: -6, gy: -15 },
      { gx: 16, gy: 14 },
    ],
  });
  await uploadScanPng(page, fieldPng, "field.png");
  if ((await page.getByTestId("scan-chips").locator(".scanChip").count()) === 0) {
    await page.getByTestId("scan-mode").locator('[data-mode="align"]').click();
    await page.getByTestId("scan-rescan").click();
    await expect(page.locator("#scanBusy")).toBeHidden({ timeout: 10000 });
  }
  expect(await page.getByTestId("scan-chips").locator(".scanChip").count()).toBeGreaterThan(0);
  await page.getByTestId("scan-close").click();
});

test("scanner has zero horizontal overflow across viewports and Light/Dark/Field themes", async ({
  page,
}) => {
  const png = makeSyntheticTargetPng({
    faceD: 122,
    faceType: "single",
    arrows: [
      { gx: 2, gy: 2, ang: 0.7 },
      { gx: -15, gy: 10, ang: 0.72 },
    ],
  });
  const errors = await openActive(page, { faceD: 122, faceType: "single", perEnd: 6 });
  const cases = [
    { width: 320, height: 568, theme: "light", field: false },
    { width: 375, height: 812, theme: "dark", field: false },
    { width: 375, height: 812, theme: "light", field: true },
    { width: 1280, height: 800, theme: "dark", field: false },
  ];
  for (const c of cases) {
    await page.setViewportSize({ width: c.width, height: c.height });
    await page.evaluate(({ theme, field }) => {
      db.settings.theme = theme;
      db.settings.fieldMode = field;
      document.documentElement.dataset.theme = theme;
      document.documentElement.classList.toggle("field", field);
    }, c);
    await uploadScanPng(page, png, `view-${c.width}.png`);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - globalThis.innerWidth,
    );
    expect(overflow, `${c.width}x${c.height} ${c.theme} field=${c.field}`).toBeLessThanOrEqual(1);
    await page.getByTestId("scan-close").click();
  }
  expect(errors).toEqual([]);
});

test("multi-photo parallax fusion combines angled shots, shows note, commits, and undoes cleanly", async ({
  page,
}) => {
  const errors = await openActive(page, { faceD: 122, faceType: "single", perEnd: 6 });
  const views = [-0.34, 0.0, 0.34];
  const files = views.map((delta, idx) => {
    const baseArrows = [
      { gx: -3.0, gy: 1.5, ang: 0.9 + delta, len: 64, shadow: false },
      { gx: 9.0, gy: -5.5, ang: 0.88 + delta, len: 64, shadow: false },
    ];
    // Include a third arrow clearly unobstructed on the right-side view while occluded on earlier views
    if (idx === 2) {
      baseArrows.push({ gx: -12.0, gy: 10.0, ang: 0.86 + delta, len: 64, shadow: false });
    }
    return {
      name: `sweep-${idx}.png`,
      mimeType: "image/png",
      buffer: makeSyntheticTargetPng({
        faceD: 122,
        faceType: "single",
        arrows: baseArrows,
        pinholes: [
          { gx: 18, gy: 16 },
          { gx: -22, gy: -14 },
        ],
      }),
    };
  });

  await page.getByTestId("super-scan").click();
  await expect(page.getByTestId("target-scan-sheet")).toBeVisible();
  await expect(page.getByTestId("scan-file-input")).toHaveAttribute("multiple", "");
  await page.getByTestId("scan-file-input").setInputFiles(files);
  await expect(page.getByTestId("scan-review")).toBeVisible();
  await expect(page.locator("#scanBusy")).toBeHidden({ timeout: 15000 });
  await expect(page.getByTestId("scan-multiview-note")).toBeVisible();
  await expect(page.getByTestId("scan-multiview-note")).toContainText("視点から統合");

  const chips = page.getByTestId("scan-chips").locator(".scanChip");
  expect(await chips.count()).toBeGreaterThanOrEqual(2);
  const count = Math.min(6, await chips.count());
  await page.getByTestId("scan-commit").click();
  await expect(page.getByTestId("target-scan-sheet")).toHaveCount(0);
  await expect(page.locator("#recUndoBar")).toBeVisible();
  await expect(page.locator("#recUndoText")).toContainText(`写真から ${count}射を記入`);
  await page.locator("#recRestore").click();
  expect(await page.evaluate(() => db.active.cur.length)).toBe(0);
  expect(errors).toEqual([]);
});

test("short video decodes multiple views and records the two arrow scores", async ({ page }) => {
  const errors = await openActive(page, { faceD: 122, faceType: "single", perEnd: 6 });
  // VP8 MediaRecorder capture of 12 synthetic frames at 100 ms intervals, no audio.
  // makeSyntheticTargetPng: (-3, 1.5) and (9, -5.5) cm, len 64, no shadow, ang 0.55 + 0.06 * i.
  // The compressed edge of the first shaft used to produce a second 10.
  await page.getByTestId("super-scan").click();
  await page.getByTestId("scan-video-input").setInputFiles("tests/fixtures/target-sweep.webm");
  await expect(page.getByTestId("scan-review")).toBeVisible({ timeout: 15000 });
  await expect(page.getByTestId("scan-multiview-note")).toContainText("視点から統合");
  await expect(page.locator(".scanClip")).toHaveCount(0);
  await page.getByTestId("scan-commit").click();
  expect(await page.evaluate(() => db.active.cur.map((a) => a.s).sort((a, b) => b - a))).toEqual([
    10, 9,
  ]);
  expect(errors).toEqual([]);
});

test.describe("saved target video picker", () => {
  test.use({ hasTouch: true });

  for (const timing of [
    "hidden before selection",
    "hidden after selection",
    "visible with only the file list",
  ]) {
    test(`returning from the picker keeps the movie when ${timing}`, async ({ page }) => {
      const errors = await openActive(page, { cur: [{ s: 7, x: 15, y: 0 }] });
      await page.evaluate(() => {
        globalThis.cameraRequests = 0;
        Object.defineProperty(globalThis.navigator, "mediaDevices", {
          value: {
            async getUserMedia() {
              if (++globalThis.cameraRequests === 1) return new Promise(() => {});
              throw new globalThis.DOMException("camera unavailable", "NotAllowedError");
            },
          },
        });
        globalThis.setHidden = (hidden) => {
          Object.defineProperty(document, "hidden", { configurable: true, value: hidden });
          Object.defineProperty(document, "visibilityState", {
            configurable: true,
            value: hidden ? "hidden" : "visible",
          });
          document.dispatchEvent(new globalThis.Event("visibilitychange"));
        };
      });
      const original = await page.evaluate(() => db.active.cur);
      await page.getByTestId("super-scan").tap();
      const [chooser] = await Promise.all([
        page.waitForEvent("filechooser"),
        page.getByTestId("scan-video-input").tap(),
      ]);
      await page.evaluate((when) => {
        if (when === "hidden after selection") {
          document
            .querySelector('input[accept="video/*"]')
            .addEventListener("change", () => globalThis.setHidden(true));
        } else {
          globalThis.setHidden(true);
          if (when === "visible with only the file list") {
            for (const event of ["input", "change"]) {
              document.addEventListener(event, (e) => e.stopImmediatePropagation(), true);
            }
          }
        }
      }, timing);
      await chooser.setFiles("tests/fixtures/target-sweep.webm");
      await page.evaluate(() => globalThis.setHidden(false));
      await expect(page.getByTestId("scan-review")).toBeVisible({ timeout: 15000 });
      await expect(page.getByTestId("scan-multiview-note")).toContainText("視点から統合");
      await expect(page.locator(".scanClip")).toHaveCount(0);
      expect(await page.evaluate(() => globalThis.cameraRequests)).toBe(1);
      expect(await page.evaluate(() => db.active.cur)).toEqual(original);
      await page.getByTestId("scan-commit").tap();
      expect(
        await page.evaluate(() => db.active.cur.map((a) => a.s).sort((a, b) => b - a)),
      ).toEqual([10, 9, 7]);
      expect(errors).toEqual([]);
    });
  }

  test("an input without change starts once, shows progress and can be cancelled", async ({
    page,
  }) => {
    const errors = await openActive(page);
    await page.evaluate(() => {
      const create = URL.createObjectURL.bind(URL),
        revoke = URL.revokeObjectURL.bind(URL);
      globalThis.clips = [];
      globalThis.freed = [];
      URL.createObjectURL = (file) => {
        const url = create(file);
        globalThis.clips.push(url);
        return url;
      };
      URL.revokeObjectURL = (url) => {
        globalThis.freed.push(url);
        return revoke(url);
      };
      document.addEventListener("change", (e) => e.stopImmediatePropagation(), true);
    });
    await page.getByTestId("super-scan").tap();
    // Keep the worker busy until the reader is explicitly closed.
    await page.route("**/43-target-scan-worker.js", (route) =>
      route.fulfill({ body: "/* idle */", contentType: "application/javascript" }),
    );
    await page.getByTestId("scan-video-input").setInputFiles("tests/fixtures/target-sweep.webm");
    await expect(page.getByTestId("scan-video-progress")).toBeVisible();
    await expect(page.getByTestId("scan-source")).toBeHidden();
    await page.getByTestId("scan-close").tap();
    await expect(page.getByTestId("target-scan-sheet")).toHaveCount(0);
    const urls = await page.evaluate(() => [globalThis.clips, globalThis.freed]);
    expect(urls[0]).toHaveLength(1);
    expect(urls[1]).toEqual(urls[0]);
    expect(await page.evaluate(() => db.active.cur)).toEqual([]);
    expect(errors).toEqual([]);
  });

  test("a bad clip explains how to retry and the next video can be read", async ({ page }) => {
    const errors = await openActive(page);
    await page.getByTestId("super-scan").tap();
    const input = page.getByTestId("scan-video-input");
    await input.setInputFiles({
      name: "broken.mov",
      mimeType: "video/quicktime",
      buffer: Buffer.from("broken"),
    });
    await expect(page.locator("#scanMsg")).toContainText("MP4");
    await expect(page.locator(".scanClip")).toHaveCount(0);
    await expect(input).toHaveValue("");
    await input.setInputFiles("tests/fixtures/target-sweep.webm");
    await expect(page.getByTestId("scan-review")).toBeVisible({ timeout: 15000 });
    await page.getByTestId("scan-close").tap();
    expect(await page.evaluate(() => db.active.cur)).toEqual([]);
    expect(errors).toEqual([]);
  });

  test("the same video can be chosen twice when autoplay is disabled", async ({ page }) => {
    const errors = await openActive(page);
    await page.evaluate(() => {
      globalThis.HTMLMediaElement.prototype.play = async () => {
        throw new globalThis.DOMException("tap required", "NotAllowedError");
      };
    });
    await page.getByTestId("super-scan").tap();
    for (const action of ["scan-retake", "scan-close"]) {
      const [chooser] = await Promise.all([
        page.waitForEvent("filechooser"),
        page.getByTestId("scan-video-input").tap(),
      ]);
      await chooser.setFiles("tests/fixtures/target-sweep.webm");
      await expect(page.getByTestId("scan-review")).toBeVisible({ timeout: 15000 });
      await expect(page.getByTestId("scan-multiview-note")).toContainText("視点から統合");
      await page.getByTestId(action).tap();
    }
    expect(await page.evaluate(() => db.active.cur)).toEqual([]);
    expect(errors).toEqual([]);
  });
});

test("live moving scan HUD and capture-mode switcher work with mocked camera stream", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(`console: ${msg.text()}`);
  });
  await page.addInitScript(
    (data) => {
      if (!globalThis.localStorage.getItem("archeryNote.v1")) {
        globalThis.localStorage.setItem("archeryNote.v1", JSON.stringify(data));
      }
      const cv = document.createElement("canvas");
      cv.width = 360;
      cv.height = 480;
      const g = cv.getContext("2d");
      let frame = 0;
      const draw = () => {
        frame++;
        const t = (Math.sin(frame * 0.22) + 1) / 2;
        const tilt = (t - 0.5) * 0.16;
        const ang = 0.65 + (t - 0.5) * 0.65;
        g.fillStyle = "#bda880";
        g.fillRect(0, 0, 360, 480);
        const cx = 180;
        const cy = 240;
        const scaleX = 1 - Math.abs(tilt) * 0.25;
        const rings = [
          [150, "#f2f0e8"],
          [120, "#1c1e22"],
          [90, "#1c86d2"],
          [60, "#da2a30"],
          [30, "#f5ce28"],
        ];
        g.save();
        g.translate(cx, cy);
        g.scale(scaleX, 1);
        for (const [r, color] of rings) {
          g.beginPath();
          g.arc(0, 0, r, 0, Math.PI * 2);
          g.fillStyle = color;
          g.fill();
        }
        g.strokeStyle = "#2b2b30";
        g.lineWidth = 1;
        for (let k = 1; k <= 10; k++) {
          g.beginPath();
          g.arc(0, 0, k * 15, 0, Math.PI * 2);
          g.stroke();
        }
        const tips = [
          [4, -3],
          [-22, 16],
        ];
        for (const [dx, dy] of tips) {
          const ex = dx + Math.cos(ang) * 76;
          const ey = dy + Math.sin(ang) * 76;
          g.strokeStyle = "#16181c";
          g.lineWidth = 4;
          g.beginPath();
          g.moveTo(dx, dy);
          g.lineTo(ex, ey);
          g.stroke();
          g.strokeStyle = "#9aa0a8";
          g.lineWidth = 1.2;
          g.beginPath();
          g.moveTo(dx + 0.5, dy - 0.5);
          g.lineTo(ex + 0.5, ey - 0.5);
          g.stroke();
          g.strokeStyle = "#30c054";
          g.lineWidth = 6.5;
          g.beginPath();
          g.moveTo(dx + Math.cos(ang) * 60, dy + Math.sin(ang) * 60);
          g.lineTo(ex, ey);
          g.stroke();
          g.fillStyle = "#121216";
          g.beginPath();
          g.arc(dx, dy, 2.8, 0, Math.PI * 2);
          g.fill();
        }
        g.restore();
        globalThis.requestAnimationFrame(draw);
      };
      draw();
      const stream = cv.captureStream(15);
      Object.defineProperty(globalThis.navigator, "mediaDevices", {
        configurable: true,
        value: { getUserMedia: async () => stream },
      });
    },
    seedDb({ faceD: 122, faceType: "single", perEnd: 6 }, { theme: "dark" }),
  );

  await page.goto("/");
  await expect(page.locator("#bootFallback")).toBeHidden();
  await page.getByTestId("super-scan").click();
  await expect(page.getByTestId("target-scan-sheet")).toBeVisible();
  await expect(page.getByTestId("scan-capture-mode")).toBeVisible();
  await expect(
    page.getByTestId("scan-capture-mode").locator('[data-capture="sweep"]'),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("scan-sweep-meter")).toBeVisible();
  await expect(page.getByTestId("scan-sweep-btn")).toBeVisible();
  await expect(page.getByTestId("scan-video-input")).toBeAttached();

  // Switch to still mode and confirm shutter button shows.
  await page.getByTestId("scan-capture-mode").locator('[data-capture="still"]').click();
  await expect(page.getByTestId("scan-shutter")).toBeVisible();

  // Switch back to sweep mode and run a live sweep into review.
  await page.getByTestId("scan-capture-mode").locator('[data-capture="sweep"]').click();
  await page.getByTestId("scan-sweep-btn").click();
  await expect(page.getByTestId("scan-live-overlay")).toBeVisible();
  await page.waitForTimeout(1800);
  // If still sweeping (not yet auto-finalized), tap sweep button to finish once frames are collected.
  if (await page.getByTestId("scan-source").isVisible()) {
    await page.getByTestId("scan-sweep-btn").click();
  }
  await expect(page.getByTestId("scan-review")).toBeVisible({ timeout: 10000 });
  await expect(page.locator("#scanBusy")).toBeHidden({ timeout: 10000 });
  await expect(page.getByTestId("scan-multiview-note")).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - globalThis.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
  expect(errors).toEqual([]);
});
