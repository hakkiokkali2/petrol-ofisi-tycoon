// Run with node tests/station3d.mjs. Uses a temporary browser profile and a loopback-only Vite server.
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { createServer } from "vite";

const server = await createServer({
  server: { host: "127.0.0.1", port: 0, open: false },
  logLevel: "error",
});
let browser;
try {
  await server.listen();
  const root = server.resolvedUrls.local[0];
  browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "msedge",
    args: ["--enable-unsafe-swiftshader"],
  });
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  const errors = [];
  page.on("pageerror", (e) => {
    if (errors.length < 5) errors.push(e.message);
  });
  page.setDefaultTimeout(35000);
  await page.goto(root + "?view=3d");
  await page.waitForFunction(
    () => window.__POT_DEBUG__?.getSceneSnapshot().drawCalls > 0,
  );
  const supported = await page.evaluate(() => {
    const canvas = document.querySelector("#game-container canvas");
    const extension = canvas
      .getContext("webgl2")
      .getExtension("WEBGL_lose_context");
    if (!extension) return false;
    canvas.addEventListener(
      "webglcontextlost",
      () => setTimeout(() => extension.restoreContext(), 250),
      { once: true },
    );
    extension.loseContext();
    return true;
  });
  if (supported) {
    await page.waitForFunction(
      () => window.__POT_DEBUG__.getSceneSnapshot().contextLost,
    );
    await page.waitForFunction(() => {
      const v = window.__POT_DEBUG__.getSceneSnapshot();
      return !v.contextLost && v.drawCalls > 0;
    });
  }
  await page.tap(".btn-start");
  await page.waitForFunction(
    () => window.__POT_DEBUG__?.getSceneSnapshot().visiblePumps === 1,
  );
  await page.evaluate(() => {
    const s = window.__POT_DEBUG__.getState();
    s.cash = 500000;
    s.fuels.dizel = 10;
    s.settings.quality = "battery";
    s.settings.autoQuality = false;
    s.settings.timeLock = "night";
    s.settings.weatherMode = "rain";
  });
  await page.tap("[data-action=call-tanker]");
  await page.waitForFunction(
    () => window.__POT_DEBUG__.getSceneSnapshot().trucks[0],
  );
  await page.waitForFunction(
    () => window.__POT_DEBUG__.getState().tankerStage === "refilling",
  );
  await page.waitForFunction(
    () => window.__POT_DEBUG__.getState().tankerStage === "leaving",
  );
  assert.ok(
    await page.evaluate(
      () => window.__POT_DEBUG__.getState().stats.tankersCalled === 1,
    ),
  );
  await page.waitForFunction(
    () => !window.__POT_DEBUG__.getSceneSnapshot().trucks[0],
  );
  assert.ok(
    await page.evaluate(
      () => window.__POT_DEBUG__.getSceneSnapshot().pixelRatio <= 1,
    ),
  );
  await page.evaluate(() => {
    const s = window.__POT_DEBUG__.getState();
    s.settings.quality = "high";
    s.settings.timeLock = "day";
    s.settings.weatherMode = "sunny";
    s.settings.gameSpeed = 1.5;
    s.stationExpansion = 4;
    s.officeLevel = 5;
    s.staff.attendant = 6;
    s.upgrades.pumps = 6;
    s.investments.dualSideFueling = 1;
    s.investments.heavyTruckBay = 1;
    s.investments.megaReserve = 1;
    s.fuels.dizel = 850;
    for (const id in s.facilities) s.facilities[id] = 1;
  });
  await page.waitForFunction(() => {
    const v = window.__POT_DEBUG__.getSceneSnapshot();
    return (
      v.visiblePumps === 6 &&
      v.activeLanes === 13 &&
      v.visibleShops.length === 5 &&
      v.freight &&
      !v.night
    );
  });
  for (const [width, height] of [
    [390, 844],
    [844, 390],
    [768, 1024],
    [1280, 800],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForFunction(
      () =>
        document.querySelectorAll(".pump-controls button:not([hidden])")
          .length === 8,
    );
    await page.waitForFunction(() =>
      [...document.querySelectorAll(".pump-controls button")].every((el) => {
        const r = el.getBoundingClientRect();
        return (
          r.left >= 0 &&
          r.right <= innerWidth &&
          r.bottom <= innerHeight &&
          document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) ===
            el
        );
      }),
    );
    console.log(
      width,
      await page.evaluate(
        () => window.__POT_DEBUG__.getSceneSnapshot().drawCalls,
      ),
      "draw calls",
      await page.evaluate(() => window.__POT_DEBUG__.getSceneSnapshot().triangles), "triangles",
    );
  }
  await page.waitForFunction(
    () => window.__POT_DEBUG__.getSceneSnapshot().bays[12].phase === "fill",
    null,
    { timeout: 90000 },
  );
  await page.tap(".pump-controls button:nth-child(7)");
  await page.waitForFunction(
    () => window.__POT_DEBUG__.getSceneSnapshot().bays[12].boosted,
  );
  await page.waitForFunction(() =>
    Object.values(window.__POT_DEBUG__.getState().facilityStats).every(
      (r) => r.customers >= 1,
    ),
  );
  await page.waitForFunction(
    () => window.__POT_DEBUG__.getSceneSnapshot().bays[12].phase === "exit",
  );
  await page.getByText("Tüm alan", { exact: true }).tap();
  await page.getByText("Yakın", { exact: true }).tap();
  await page.waitForFunction(
    () => window.__POT_DEBUG__.getSceneSnapshot().zoom > 1.4,
  );
  await page.getByText("Tüm alan", { exact: true }).tap();
  await page.waitForFunction(
    () => window.__POT_DEBUG__.getSceneSnapshot().zoom === 1,
  );
  const served = await page.evaluate(
    () => window.__POT_DEBUG__.getState().stats.carsServed,
  );
  assert.ok(served > 0);
  // Repricing must not briefly remove thumbnails or pull the list down.
  await page.evaluate(() => document.querySelector("[data-tab=facilities]").click());
  await page.waitForSelector("#tab-content img.model-thumbnail");
  const drift = await page.evaluate(async () => {
    const state = window.__POT_DEBUG__.getState();
    const panel = document.querySelector("#tab-content");
    const original = state.cash;
    panel.scrollTop = 700;
    const start = panel.scrollTop;
    let max = 0, refreshes = 0, blank = false;
    const observer = new MutationObserver(() => {
      refreshes++;
      if (!panel.querySelector(".model-thumbnail")) blank = true;
    });
    observer.observe(panel, { childList: true });
    try {
      for (const cash of [20, 500000, 20, 500000]) {
        state.cash = cash;
        await new Promise(resolve => setTimeout(resolve, 400));
        max = Math.max(max, Math.abs(panel.scrollTop - start));
      }
      return { max, refreshes, blank, start };
    } finally {
      observer.disconnect();
      state.cash = original;
      document.querySelector("[data-action=close-modal]").click();
    }
  });
  assert.ok(drift.start > 0 && drift.refreshes > 0, JSON.stringify(drift));
  assert.ok(drift.max <= 1 && !drift.blank, JSON.stringify(drift));
  await page.evaluate(() => {
    window.__POT_DEBUG__.getState().stationName = "Yerel Deneme";
    document.querySelector("[data-action=open-menu]").click();
  });
  await page.click(".view-switch");
  await page.waitForFunction(
    () =>
      location.search.includes("classic") &&
      window.__POT_DEBUG__?.isGameRunning(),
  );
  assert.ok(
    (await page.evaluate(
      () => window.__POT_DEBUG__.getState().stats.carsServed,
    )) >= served,
  );
  assert.equal(
    await page.evaluate(() => window.__POT_DEBUG__.getState().stationName),
    "Yerel Deneme",
  );
  assert.deepEqual(errors, []);
  console.log("3D station playtest passed");
} finally {
  await browser?.close();
  await server.close();
}
