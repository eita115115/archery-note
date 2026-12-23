"use strict";
/* global db, SuperAnalysisUI, formV2OpenRecord */
const { test, expect } = require("@playwright/test");
const { gotoSubTab, openAnalysis, richAnalysisDb, stored } = require("./analysis-helpers");
const {
  auditFormV2Screen,
  formV2Records,
  formV2Stream,
  installFormV2Stub,
} = require("./fixtures/form-v2-stream.js");

/* v2 Round 2（Track 2）: 正直さの条件。値の出どころ・無風・点数だけの記録・カメラで見分けられる下限 */
test.use({ serviceWorkers: "block" });

const lab = (page) => page.getByTestId("wind-lab");
const prov = (page, id) => page.getByTestId(`wind-read-${id}`).locator(".windBadge");

test("wind lab keeps a recorded calm, separates trial wind and restores the record", async ({
  page,
}) => {
  const d = richAnalysisDb();
  Object.assign(d.sessions[6], { windDir: "", windSpeed: "0" });
  const errors = await openAnalysis(page, d);
  await gotoSubTab(page, "impact");
  await expect(page.getByTestId("wind-card")).toContainText("無風（0 m/s）");
  await page.getByTestId("wind-open").click();
  await expect(page.getByTestId("wind-speed-value")).toHaveText("0 m/s");
  await expect(prov(page, "wind")).toHaveText("実測");
  await expect(page.getByTestId("wind-reset")).toBeDisabled();
  await page.getByTestId("wind-speed-up").click();
  for (const id of ["wind", "drift", "sight"]) await expect(prov(page, id)).toHaveText("試算中");
  await expect(page.getByTestId("wind-read-wind")).toContainText("記録は 無風（0 m/s） です");
  await page.getByTestId("wind-reset").click();
  await expect(page.getByTestId("wind-speed-value")).toHaveText("0 m/s");
  await expect(prov(page, "wind")).toHaveText("実測");
  await page.getByTestId("wind-close").click();
  expect((await stored(page)).sessions).toEqual(d.sessions);
  expect(errors).toEqual([]);
});

test("wind lab: partial, swirling and strong records are never rewritten; no record is a trial", async ({
  page,
}) => {
  const errors = await openAnalysis(page, richAnalysisDb());
  const open = (o) =>
    page.evaluate((x) => {
      const s = x.wind ? { ...db.sessions[6], ...x.wind } : undefined;
      SuperAnalysisUI.openWindLab(s ? { sess: s } : x.opts);
    }, o);
  await open({ wind: { windDir: "右から", windSpeed: "10" } });
  await expect(page.getByTestId("wind-speed-value")).toHaveText("10 m/s");
  await expect(prov(page, "wind")).toHaveText("実測");
  await page.keyboard.press("Escape");
  for (const wind of [
    { windDir: "左から", windSpeed: "" },
    { windDir: "巻き風", windSpeed: "2" },
    { windDir: "", windSpeed: "4" },
  ]) {
    await open({ wind });
    await expect(prov(page, "wind")).toHaveText("試算中");
    await page.keyboard.press("Escape");
  }
  await open({ opts: { setupId: "s1", dist: 30 } });
  await expect(prov(page, "wind")).toHaveText("試算中");
  await expect(page.getByTestId("wind-reset")).toHaveCount(0);
  await expect(page.getByTestId("wind-context")).toContainText("30m");
  await page.keyboard.press("Escape");
  await expect(lab(page)).toHaveCount(0);
  /* 外側の輪だけが風を回す。的の上は動かさない */
  await open({ opts: {} });
  const box = await page.getByTestId("wind-dial").boundingBox();
  expect(box.width).toBeGreaterThanOrEqual(240);
  const tap = (x, y) => page.getByTestId("wind-dial").click({ position: { x, y } });
  await tap(box.width / 2 + 25, box.height / 2 + 25);
  await expect(page.getByTestId("wind-dial")).toHaveAttribute("aria-valuenow", "3");
  await tap(box.width / 2, 12);
  await expect(page.getByTestId("wind-dial")).toHaveAttribute("aria-valuenow", "12");
  await page.keyboard.press("Escape");
  expect(errors).toEqual([]);
});

test("a score-only practice shows its own condition, never another practice's wind", async ({
  page,
}) => {
  const d = richAnalysisDb();
  Object.assign(d.sessions[6], { windDir: "右から", windSpeed: "7" });
  const p5 = d.sessions.find((s) => s.id === "p5");
  p5.windDir = "";
  p5.windSpeed = "";
  p5.setupId = null;
  await openAnalysis(page, d);
  await gotoSubTab(page, "impact");
  await page.locator("#anImpact").selectOption("p5");
  const card = page.getByTestId("wind-card");
  await expect(card).toContainText("位置データなし");
  await expect(card).toContainText("この練習にはありません");
  await expect(card).toContainText("セッティングなし");
  await expect(card).not.toContainText("7 m/s");
  await expect(page.getByTestId("analysis-sight-curve")).toContainText("つながっていない");
});

test("end selector drives all three plates and captions follow the plate", async ({ page }) => {
  await openAnalysis(page, richAnalysisDb());
  await gotoSubTab(page, "impact");
  const plot = page.getByTestId("analysis-plot"),
    read = page.getByTestId("plate-end-read"),
    note = page.getByTestId("analysis-impact-target");
  await expect(note).toContainText("破線の円");
  await page.getByTestId("plate-ends").locator('[data-end="2"]').click();
  await expect(plot.locator("circle.arrowFoot")).toHaveCount(6);
  await expect(read).toContainText("第3エンド");
  for (const mode of ["heat", "trend"]) {
    await page.locator(`[data-plate="${mode}"]`).click();
    await expect(note).not.toContainText("破線の円");
    await expect(read).toContainText("第3エンド");
  }
  await page.locator('[data-plate="plot"]').click();
  await page.getByTestId("plate-ends").locator('[data-end="-1"]').click();
  await expect(plot.locator("circle.arrowFoot")).toHaveCount(72);
  await expect(read).toBeEmpty();
  await expect(note).toContainText("破線の円");
});

for (const height of [null, 170]) {
  test(`two-shot comparison keeps sub-floor joints out of the ranking (height ${height})`, async ({
    page,
  }) => {
    const d = richAnalysisDb();
    d.settings.formHeightCm = height;
    d.formAnalyses = formV2Records();
    const errors = await openAnalysis(page, d);
    await page.evaluate(() => formV2OpenRecord(db.formAnalyses[0]));
    await expect(page.getByTestId("form-v2-save")).toHaveClass(/\bsec\b/);
    let sawOver = 0,
      sawNone = 0;
    for (let b = 1; b < 6; b++) {
      await page.getByTestId("form-v3-b").locator(`[data-shot="${b}"]`).click();
      const lead = await page.getByTestId("form-v3-compare-lead").innerText();
      const vals = await page.getByTestId("form-v3-over").locator("b").allInnerTexts();
      vals.forEach((v) => expect(+v).toBeGreaterThanOrEqual(height ? 2.5 : 5));
      await expect(page.locator(".abFig .vec")).toHaveCount(vals.length);
      if (vals.length) sawOver++;
      else {
        sawNone++;
        expect(lead).toBe("この2射に明確な姿勢差は確認できません");
      }
      await expect(page.getByTestId("form-v3-detail")).not.toHaveAttribute("open", "");
    }
    expect(sawOver + sawNone).toBe(5);
    expect(sawOver).toBeGreaterThan(0);
    await page.getByTestId("form-v3-b").locator('[data-shot="3"]').click(); // 4射目は肘と手首が大きく違う見本
    await page.locator(".fv3Joint").first().press("Enter");
    await expect(page.getByTestId("form-v3-joint-tip")).toContainText("B は A より");
    await page.getByTestId("form-v3-tab-compare").press("ArrowLeft");
    await expect(page.getByTestId("form-v3-tab-time")).toHaveAttribute("aria-selected", "true");
    expect(errors).toEqual([]);
  });
}

test("gear shows only filled specs and its sight pills open that distance", async ({ page }) => {
  const errors = await openAnalysis(page, richAnalysisDb());
  await page.locator('#tabs [data-v="gear"]').click();
  await expect(page.getByTestId("gear-spec-sheet")).not.toContainText("—");
  await page.getByTestId("gear-sight-pill").first().click();
  await expect(page.getByTestId("sight-dist-records")).toContainText("70m の記録");
  await page.getByTestId("gear-subtab-setup").click();
  await page.getByTestId("gear-wind").click();
  await expect(lab(page)).toBeVisible();
  await page.getByTestId("wind-to-sight").click();
  await expect(page.getByTestId("sight-ledger-section")).toBeVisible();
  expect(errors).toEqual([]);
});

/* 追加の図は失敗しても画面を止めず、警告だけを残す。検査ではその警告も失敗にする */
const watchExtras = (page) => {
  const bad = [];
  page.on("console", (m) => /extra failed/.test(m.text()) && bad.push(m.text()));
  return bad;
};

test("just after a capture: motion trace, video pane and the tabs on the review screen", async ({
  page,
}) => {
  const extras = watchExtras(page);
  const d = richAnalysisDb();
  d.formAnalyses = [];
  await openAnalysis(page, d);
  await gotoSubTab(page, "form");
  await installFormV2Stub(page, formV2Stream(), { pauseAt: 300 });
  await page.locator("#formStart").click();
  await page.locator('[data-seg="video"] [data-val="on"]').click();
  await page.getByTestId("form-v2-begin").click();
  await page.waitForTimeout(1300);
  await page.evaluate(() => (globalThis.__fv2.pauseAt = null));
  await page.waitForFunction(() => globalThis.__fv2.done);
  await page.getByTestId("form-v2-finish").click();
  await page.getByTestId("form-v2-show").click();
  await expect(page.getByTestId("form-v3-tab-motion")).toHaveAttribute("aria-selected", "true");
  await page.getByTestId("form-v3-motion-shot").locator('[data-shot="3"]').click();
  await expect(page.locator(".scope .shot.is-on")).toHaveCount(1);
  await page.getByTestId("form-v3-scrub").fill("-1000");
  await expect(page.locator(".scopeRead")).toContainText("4射目");
  await page.getByTestId("form-v3-tab-video").click();
  await page.getByTestId("form-v3-video-open").click();
  await expect(page.getByTestId("form-v2-review-tag")).toContainText("4 射目");
  await expect(page.getByTestId("form-v3-tab-video")).toHaveAttribute("aria-selected", "true");
  expect(await auditFormV2Screen(page)).toEqual([]);
  await page.getByTestId("form-v3-tab-time").click();
  await expect(page.locator(".fv2Screen")).toHaveAttribute("data-stage", "result");
  await expect(page.getByTestId("form-v3-tab-time")).toBeFocused();
  await expect(page.locator(".phaseRow.is-on .no")).toHaveText("4");
  expect(extras).toEqual([]);
});

test("sight curve, its wind button and the history-based label", async ({ page }) => {
  const extras = watchExtras(page);
  const d = richAnalysisDb();
  [18, 30, 50].forEach((dist, i) =>
    d.sightMarks.push({
      id: `k${i}`,
      setupId: "s1",
      dist,
      v: String(2 + i),
      h: "0",
      date: "2026-10-01",
      ts: i + 1,
    }),
  );
  d.sessions
    .filter((s) => s.dist === 70 && s.id !== "p5")
    .forEach((s) => {
      s.windDir = "左から";
      s.windSpeed = "2";
      s.ends.flat().forEach((a) => (a.x += 14));
    });
  await openAnalysis(page, d);
  await gotoSubTab(page, "impact");
  const chart = page.locator("#vChart");
  await chart.scrollIntoViewIfNeeded();
  const box = await chart.boundingBox();
  await chart.click({ position: { x: box.width * 0.45, y: 60 } });
  const dist = +(await page.locator("#vD").innerText()).replace(/\D/g, "");
  expect(dist).toBeGreaterThan(20);
  expect(dist).toBeLessThan(60);
  await page.getByTestId("sight-curve-range").fill("40");
  await expect(page.getByTestId("sight-curve-out")).toContainText("記録の間");
  await page.getByTestId("sight-curve-wind").click();
  await expect(page.getByTestId("wind-context")).toContainText("40m");
  await expect(page.getByTestId("wind-read-sight")).toContainText("あいだから読んだ値");
  await page.locator('.windSheet [data-dist="70"]').click();
  await expect(page.getByTestId("wind-read-drift")).toContainText("流れ方に合わせています");
  await page.getByTestId("wind-close").click();
  await expect(page.locator("#vD")).toHaveText("70 m");
  await page.getByTestId("wind-open").click();
  await expect(prov(page, "wind")).toHaveText("実測");
  await expect(prov(page, "drift")).toHaveText("履歴推定");
  await expect(prov(page, "sight")).toHaveText("履歴推定");
  expect(extras).toEqual([]);
});

for (const width of [320, 390])
  test(`the first note starts within 200px (${width})`, async ({ page }) => {
    await openAnalysis(page, richAnalysisDb(), { width, height: 800 });
    await page.locator('#tabs [data-v="history"]').click();
    const box = await page.locator("#histList .noteEntry").first().boundingBox();
    expect(box.y).toBeLessThan(200);
  });
