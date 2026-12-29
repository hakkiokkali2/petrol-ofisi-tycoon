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
  browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "msedge",
    args: ["--enable-unsafe-swiftshader"],
  });
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.setDefaultTimeout(12000);
  await page.goto(server.resolvedUrls.local[0] + "?view=classic");
  await page.click(".btn-start");
  await page.waitForFunction(() => window.__POT_DEBUG__?.isGameRunning());
  await page.evaluate(() => {
    const s = window.__POT_DEBUG__.getState();
    s.cash = 500000;
    s.officeLevel = 5;
    s.fuels.dizel = 10;
    s.facilities.market = 1;
    s.supplies.marketStock = 10;
  });
  await page.click("[data-action=call-tanker]");
  await page.click("[data-tab=facilities]");
  await page.click("[data-action=order-supply][data-id=marketStock]");
  await page.click("[data-tab=station]");
  await page.click("[data-subtab=growth]");
  await page.click("[data-action=expand-station]");
  const snapshot = () => page.evaluate(() => {
    const s = window.__POT_DEBUG__.getState();
    return { fuel:s.fuels.dizel, stock:s.supplies.marketStock,
      liters:s.prepaidFuel?.dizel, goods:s.prepaidSupplies?.marketStock,
      count:s.stats.tankersCalled, tier:s.stationExpansion,
      active:s.tankerActive || s.supplyTruckActive };
  });
  const before = await snapshot();
  assert.ok(before.liters > 0 && before.goods > 0, JSON.stringify(before));
  await page.click("#confirm-dialog-ok");
  await page.waitForFunction(() => window.__POT_DEBUG__.getState().stationExpansion === 2);
  const after = await snapshot();
  assert.equal(after.fuel, before.fuel + before.liters);
  assert.equal(after.stock, before.stock + before.goods);
  assert.equal(after.count, before.count + 1);
  assert.equal(after.liters, undefined);
  assert.equal(after.goods, undefined);
  assert.equal(after.active, false);
  // Start a second order and remove 10 L from inventory during unloading.
  // Adding the entire order again would incorrectly fill the tank to capacity.
  await page.click(".mgmt-modal-close");
  await page.evaluate(() => {
    const s = window.__POT_DEBUG__.getState();
    s.cash = 1000000;
    s.fuels.dizel = 10;
    s.settings.gameSpeed = 1.5;
  });
  await page.click("[data-action=call-tanker]");
  const order = await snapshot();
  await page.click("[data-tab=station]");
  await page.click("[data-subtab=growth]");
  await page.waitForFunction(() => {
    const s = window.__POT_DEBUG__.getState();
    return s.tankerStage === "refilling" && s.fuels.dizel > 40 && s.prepaidFuel?.dizel > 0;
  }, null, { timeout: 35000 });
  const expected = await page.evaluate(() => {
    const s = window.__POT_DEBUG__.getState();
    s.fuels.dizel -= 10;
    s.settings.gameSpeed = 1;
    return s.fuels.dizel + s.prepaidFuel.dizel;
  });
  await page.click("[data-action=expand-station]");
  assert.ok((await snapshot()).liters > 0);
  await page.click("#confirm-dialog-ok");
  await page.waitForFunction(() => window.__POT_DEBUG__.getState().stationExpansion === 3);
  const partial = await snapshot();
  assert.ok(Math.abs(partial.fuel - expected) < 0.001, JSON.stringify({partial,expected}));
  assert.equal(partial.count, order.count + 1);
  assert.equal(partial.liters, undefined);
  assert.equal(partial.active, false);
  assert.deepEqual(errors, []);
  console.log("PASS classic paid deliveries on expansion", before, after, partial);
} finally {
  await browser?.close();
  await server.close();
}
