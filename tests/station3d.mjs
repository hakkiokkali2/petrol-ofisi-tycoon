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
  await page.goto(root + "?view=3d&perf=1");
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
  const metrics = page.getByText(/FPS · p95/);
  await metrics.waitFor();
  console.log(await metrics.innerText());
  assert.ok((await metrics.boundingBox()).width < 390);

  await page.tap('[data-tab="station"]');
  await page.tap('[data-subtab="growth"]');
  const office = page.locator('[data-card-id="office-hq"]');
  assert.equal(await office.locator('[data-action="expand-station"]').count(), 1);
  assert.equal(await page.locator('[data-action="expand-station"]').count(), 1);
  await office.locator("#expansion-section > summary").press("Enter");
  assert.ok(await office.locator('[data-action="expand-station"]').isVisible());
  await page.keyboard.press("Escape");
  await page.tap('[data-tab="settings"]');
  for (const id of ["gift-mode", "season-info", "daily-report", "festival-theme"])
    assert.equal(await page.locator('[data-card-id="settings-' + id + '"]').count(), 0);
  const appearance = page.locator('[data-settings-group="appearance"]');
  await appearance.locator("summary").tap();
  for (const id of ["brand-color", "flag-style"]) {
    const selector = '[data-card-id="settings-' + id + '"]';
    assert.equal(await page.locator(selector).count(), 1);
    assert.ok(await appearance.locator(selector).isVisible());
  }
  await appearance.locator('[data-action="set-flag-style"][data-val="wave"]').tap();
  await appearance.locator('[data-action="cancel-appearance"]').tap();
  assert.ok(await appearance.locator('[data-val="classic"][aria-pressed="true"]').count());
  await page.keyboard.press("Escape");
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
    // The rear depot exit takes ~38 s at normal speed before traffic delays.
    () => !window.__POT_DEBUG__.getSceneSnapshot().trucks[0],
    null, { timeout: 65000 },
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
    s.westSouthUnlocked = true;
    s.rearLandUnlocked = true;
    s.layout3d = undefined;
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
          .length === 1,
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
  await page.waitForFunction(
    () => window.__POT_DEBUG__.getSceneSnapshot().bays[12].phase === "exit",
  );
  // The 135 m walk from the far sidewalk alone takes about 75 simulation seconds.
  await page.waitForFunction(() =>
    Object.values(window.__POT_DEBUG__.getState().facilityStats).every(
      (r) => r.customers >= 1,
    ), null, { timeout: 130000 },
  ).catch(async error => {
    console.log(await page.evaluate(() => Object.entries(window.__POT_DEBUG__.getState().facilityStats)
      .filter(([, value]) => !value.customers).map(([id]) => id)));
    throw error;
  });
  await page.evaluate(() => { window.__POT_DEBUG__.getState().settings.gameSpeed = 1; });
  await page.getByText("Tüm alan", { exact: true }).tap();
  await page.getByText("Yakın", { exact: true }).tap();
  await page.waitForFunction(
    () => window.__POT_DEBUG__.getSceneSnapshot().zoom > 1.4,
  );
  assert.equal(await page.locator(".scene-bubbles-layer, .scene-bubble").count(), 0);
  await page.getByText("Tüm alan", { exact: true }).tap();
  await page.waitForFunction(
    () => window.__POT_DEBUG__.getSceneSnapshot().zoom === 1,
  );
  assert.equal(await page.locator(".scene-bubbles-layer, .scene-bubble").count(), 0);
  // Paket 9E.7-B: Real browser tap on moving tanker + tanker -> staff -> customer -> tanker
  // triple-card mutual exclusion verification (strictly 1 card open at every step).
  await page.evaluate(() => {
    const s = window.__POT_DEBUG__.getState();
    s.fuels.benzin = 10;
    s.cash = 500000;
    s.upgrades.parkingLot = 2;
    s.staff.warehouseClerk = 1;
    s.staff.security = 1;
    s.staff.manager = 1;
    s.staffOps.restingSec = 0;
    s.staffRoster = [
      { id: "staff_warehouseClerk_1", role: "warehouseClerk", name: "Deniz", level: 2, xp: 15, energy: 92, status: "working", shift: "day" },
      { id: "staff_security_1", role: "security", name: "Kaan", level: 2, xp: 20, energy: 95, status: "working", shift: "day" },
      { id: "staff_manager_1", role: "manager", name: "Selin", level: 3, xp: 30, energy: 90, status: "working", shift: "day" },
    ];
  });
  await page.tap("[data-action=call-tanker]");
  await page.waitForFunction(() => {
    const snap = window.__POT_DEBUG__.getSceneSnapshot();
    return (
      snap.trucks[0] &&
      snap.logistics?.fuel?.phase === "arrival" &&
      snap.screenPoints?.tanker &&
      snap.screenPoints.tanker[0] > 0.08 &&
      snap.screenPoints.tanker[0] < 0.92 &&
      snap.screenPoints.tanker[1] > 0.08 &&
      snap.screenPoints.tanker[1] < 0.85 &&
      (snap.screenPoints.staff?.length ?? 0) > 0
    );
  });
  const canvasBox = await page.locator("#game-container canvas").boundingBox();
  assert.ok(canvasBox);
  const tapPoint = async (normPt) => {
    await page.touchscreen.tap(
      canvasBox.x + normPt[0] * canvasBox.width,
      canvasBox.y + normPt[1] * canvasBox.height,
    );
  };
  const cardCounts = () =>
    page.evaluate(() => ({
      openCardCount: document.querySelectorAll(".customer-card:not([hidden])").length,
      deliveryOpen: Boolean(document.querySelector(".delivery-card:not([hidden])")),
      customerOpen: Boolean(document.querySelector(".customer-card:not(.delivery-card):not([hidden])")),
      selectedDelivery: window.__POT_DEBUG__.getSceneSnapshot().selectedDelivery,
      selectedCustomer: window.__POT_DEBUG__.getSceneSnapshot().selectedCustomer,
    }));

  // 1) Tap MOVING tanker -> delivery card opens, customer/staff card closed
  const movingTankerPt = await page.evaluate(
    () => window.__POT_DEBUG__.getSceneSnapshot().screenPoints.tanker,
  );
  await tapPoint(movingTankerPt);
  await page.waitForFunction(() =>
    Boolean(document.querySelector(".delivery-card:not([hidden])")),
  );
  let cc = await cardCounts();
  assert.equal(cc.openCardCount, 1, "strictly one card must be open on moving tanker tap");
  assert.equal(cc.deliveryOpen, true, "moving tanker tap must open delivery card");
  assert.equal(cc.customerOpen, false, "customer/staff card must stay closed when tanker selected");
  assert.equal(cc.selectedDelivery?.kind, "fuel");
  assert.equal(cc.selectedCustomer, null);

  // 2) Tap visible staff member -> staff card opens, delivery card closes
  const staffPts = await page.evaluate(
    () => window.__POT_DEBUG__.getSceneSnapshot().screenPoints.staff,
  );
  let pickedStaff = false;
  for (const st of staffPts) {
    if (st.screen[0] <= 0.08 || st.screen[0] >= 0.92 || st.screen[1] <= 0.1 || st.screen[1] >= 0.82) continue;
    await tapPoint(st.screen);
    await page.waitForTimeout(80);
    cc = await cardCounts();
    if (cc.customerOpen && cc.selectedCustomer?.profileId === "staff") {
      pickedStaff = true;
      break;
    }
  }
  assert.equal(pickedStaff, true, "tapping visible staff member must open staff card");
  assert.equal(cc.openCardCount, 1, "strictly one card must be open on staff tap");
  assert.equal(cc.deliveryOpen, false, "delivery card must close when staff selected");
  assert.equal(cc.selectedDelivery, null);

  // 3) Tap visible customer -> customer card switches cleanly, delivery card stays closed
  await page.waitForFunction(
    () => (window.__POT_DEBUG__.getSceneSnapshot().screenPoints?.customers?.length ?? 0) > 0,
    null,
    { timeout: 25000 },
  );
  let pickedCustomer = false;
  for (let attempt = 0; attempt < 6 && !pickedCustomer; attempt++) {
    const custPts = await page.evaluate(
      () => window.__POT_DEBUG__.getSceneSnapshot().screenPoints.customers,
    );
    for (const cu of custPts) {
      if (cu.screen[0] <= 0.08 || cu.screen[0] >= 0.92 || cu.screen[1] <= 0.1 || cu.screen[1] >= 0.82) continue;
      await tapPoint(cu.screen);
      await page.waitForTimeout(80);
      cc = await cardCounts();
      if (cc.customerOpen && cc.selectedCustomer?.profileId !== "staff") {
        pickedCustomer = true;
        break;
      }
    }
    if (!pickedCustomer) await page.waitForTimeout(400);
  }
  assert.equal(pickedCustomer, true, "tapping visible customer must open customer card");
  assert.equal(cc.openCardCount, 1, "strictly one card must be open on customer tap");
  assert.equal(cc.deliveryOpen, false, "delivery card must remain closed when customer selected");
  assert.equal(cc.selectedDelivery, null);

  // 4) Tap tanker again (ensure active if first finished) -> delivery card opens, customer card closes
  const tankerStillVisible = await page.evaluate(
    () => Boolean(window.__POT_DEBUG__.getSceneSnapshot().screenPoints?.tanker),
  );
  if (!tankerStillVisible) {
    await page.evaluate(() => {
      window.__POT_DEBUG__.getState().fuels.benzin = 10;
    });
    await page.tap("[data-action=call-tanker]");
    await page.waitForFunction(
      () => Boolean(window.__POT_DEBUG__.getSceneSnapshot().screenPoints?.tanker),
    );
  }
  const tankerPt2 = await page.evaluate(
    () => window.__POT_DEBUG__.getSceneSnapshot().screenPoints.tanker,
  );
  await tapPoint(tankerPt2);
  await page.waitForFunction(() =>
    Boolean(document.querySelector(".delivery-card:not([hidden])")),
  );
  cc = await cardCounts();
  assert.equal(cc.openCardCount, 1, "strictly one card must be open on second tanker tap");
  assert.equal(cc.deliveryOpen, true, "second tanker tap must reopen delivery card");
  assert.equal(cc.customerOpen, false, "customer card must close when tanker re-selected");
  assert.equal(cc.selectedCustomer, null);
  await page.keyboard.press("Escape");
  await page.waitForFunction(
    () => !document.querySelector(".delivery-card:not([hidden])"),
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
  assert.equal(await page.locator(".view-switch").count(), 0);
  await page.goto(root + "?view=3d");
  await page.waitForFunction(() => window.__POT_DEBUG__?.isGameRunning());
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
