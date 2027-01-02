import assert from "node:assert/strict";
import { createServer } from "vite";
import { chromium } from "playwright-core";
const server = await createServer({
  server: { host: "127.0.0.1", port: 0, open: false },
  logLevel: "error",
});
let browser;
try {
  await server.listen();
  browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "msedge",
    args: ["--enable-unsafe-swiftshader", "--mute-audio"],
  });
  const page = await browser.newPage({
    viewport: { width: 1366, height: 768 },
    serviceWorkers: "block",
    hasTouch: true,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(15000);
  const key = (id) => page.locator('.service-center [data-key="' + id + '"]');
  const tap = (id) => key(id).tap();
  const state = () =>
    page.evaluate(() => window.__POT_DEBUG__.getState().serviceCenter);
  const open = async () => {
    await page.tap('[data-tab="facilities"]');
    await page.locator('[data-action="service-center"]').first().tap();
    await page.waitForSelector(".service-center[open]");
  };
  await page.goto(server.resolvedUrls.local[0]);
  await page.tap(".btn-start");
  await open();
  await tap("go-mechanic");
  assert.ok(await key("buy").isDisabled());
  assert.match(await page.locator(".sbody").innerText(), /Mekanik ustası/);
  await tap("x");
  await page.keyboard.press("Escape");
  // Provide an established station. All service investments use the player interface.
  await page.evaluate(() => {
    const s = window.__POT_DEBUG__.getState();
    s.cash = 20000000;
    s.officeLevel = 5;
    s.facilities.tireService = 2;
    s.settings.gameSpeed = 1.5;
    s.settings.quality = "battery";
  });
  await open();
  await tap("go-mechanic");
  const buy = async () => {
    await tap("buy");
    await tap("approve");
  };
  await tap("buy");
  await tap("back");
  assert.equal((await state()).levels.mechanic, 0);
  for (let i = 0; i < 3; i++) await buy();
  await tap("shop-tow");
  await buy();
  await tap("tab-0");
  await tap("accept");
  const tow = (await state()).jobs.find((j) => j.pickup);
  assert.ok(tow);
  await tap("tab-3");
  await tap("manual-7");
  assert.deepEqual((await state()).manualParts, [7]);
  await tap("part-7");
  assert.ok((await state()).shipments[7] > 0);
  for (const id of ["body", "heavy", "depot", "parking"]) {
    await tap("tab-1");
    if (id === "parking") {
      await page.evaluate(() => {
        const c = window.__POT_DEBUG__.getState().serviceCenter;
        c.demandDays = Array.from({length:6}, () => ({ ...c.yesterday, noRoom: 2, missed: [...c.missed] }));
      });
      await tap("tab-5");
      await page.getByText(/Güven yüksek/).first().waitFor();
      await tap("rec-go-parking");
    } else await tap("shop-" + id);
    await buy();
    assert.equal((await state()).levels[id], 1);
  }
  assert.equal((await state()).investment.shop, "parking");
  await tap("slot-0");
  assert.equal((await state()).moving.shop, "parking");
  await tap("abort");
  assert.equal((await state()).moving, undefined);
  await tap("tab-4");
  await tap("hire-mechanic");
  await tap("tab-1");
  await tap("shop-mechanic");
  await tap("appearance");
  for (let i = 0; i < 4; i++) await tap("style-" + i);
  await tap("level-5");
  assert.equal((await state()).levels.mechanic, 3);
  for (const [width, height] of [
    [1366, 768],
    [1024, 768],
    [844, 390],
    [390, 844],
    [360, 740],
    [320, 640],
  ]) {
    await page.setViewportSize({ width, height });
    await tap("tab-0");
    await page.waitForTimeout(240);
    assert.ok(
      await page.evaluate(() => {
        const dialog = document.querySelector(".service-center");
        const canvas = dialog.querySelector("canvas");
        return (
          canvas.width > 100 &&
          canvas.height > 50 &&
          dialog.scrollWidth <= dialog.clientWidth + 1 &&
          [...dialog.querySelectorAll("nav button,.stabs button")].every(
            (b) => b.scrollWidth <= b.clientWidth + 1,
          )
        );
      }),
      width + "px",
    );
  }
  await tap("tab-2");
  await tap("policy-2");
  await tap("x");
  await page.reload();
  await page.tap(".btn-start");
  const loaded = await state();
  assert.equal(loaded.investment.shop, "parking");
  assert.equal(loaded.policy, 2);
  assert.equal(loaded.crew.mechanic, 1);
  assert.ok(loaded.jobs.concat(loaded.history).some((j) => j.id === tow.id));
  // Imported stations without a tire shop pose ask the player to place it first.
  await page.tap('.build-place-strip [data-action="confirm"]');
  if (await page.isVisible("#confirm-dialog-ok"))
    await page.tap("#confirm-dialog-ok");
  await open();
  await page.waitForFunction(
    (id) =>
      window.__POT_DEBUG__
        .getState()
        .serviceCenter.history.some((h) => h.id === id),
    tow.id,
    { timeout: 100000 },
  );
  const after = await state();
  assert.equal(after.history.filter((h) => h.id === tow.id).length, 1);
  assert.equal(after.history.find((h) => h.id === tow.id).price, 7284);
  assert.equal(after.inventory[7], 3);
  await tap("tab-5");
  await tap("history-" + tow.id);
  assert.match(await page.locator(".sbody").innerText(), /Servis geçmişi/);
  await page.keyboard.press("Escape");
  await page.waitForSelector("dialog.service-center", { state: "detached" });
  assert.deepEqual(errors, []);
  console.log("PASS service center, 6 screens, delivery, tow, save and reload");
} finally {
  await browser?.close();
  await server.close();
}
