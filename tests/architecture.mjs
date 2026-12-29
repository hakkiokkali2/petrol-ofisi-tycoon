import assert from "node:assert/strict";
import { createServer } from "vite";
import { chromium } from "playwright-core";

const server = await createServer({
  server: { host: "127.0.0.1", port: 0 },
  logLevel: "error",
});
await server.listen();
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "msedge",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 1366, height: 768 },
  ]) {
    const touch = viewport.width < 500;
    const page = await browser.newPage({ viewport, hasTouch: touch });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("dialog", (d) => d.accept());
    page.setDefaultTimeout(15000);
    const click = (q) => (touch ? page.tap(q) : page.click(q));
    const read = () =>
      page.evaluate(() => {
        const s = window.__POT_DEBUG__.getState();
        return [
          s.architecture.style,
          s.stats.playTimeSec,
          s.money,
          s.layout3d,
          s.facilities,
        ];
      });
    const open = async () => {
      await click(".plan-open");
      await click("[data-action=appearance]");
      await page.waitForSelector(".appearance");
    };
    await page.goto(server.resolvedUrls.local[0] + "?view=3d");
    await click(".btn-start");
    await open();
    const before = await read();
    assert.equal(before[0], "classic");
    assert.equal(await page.locator(".appearance option").count(), 3);
    for (const id of ["pump0", "market", "board"]) {
      await page.selectOption(".appearance select", id);
      await click("[data-style=classic]");
      await click("[data-style=aegean]");
      await click("[data-do=light]");
      assert.equal(
        await page.getAttribute("[data-style=aegean]", "aria-pressed"),
        "true",
      );
    }
    assert.deepEqual(await read(), before);
    await click("[data-do=stop]");
    await page.waitForSelector(".plan-open");
    assert.equal((await read())[0], "classic");
    await open();
    await click("[data-style=aegean]");
    await page.evaluate(() => {
      window.restoreWrite = Storage.prototype.setItem;
      Storage.prototype.setItem = () => {
        throw new Error("quota");
      };
    });
    await click("[data-do=apply-style]");
    assert.match(await page.innerText(".appearance small"), /Kaydedilemedi/);
    assert.equal((await read())[0], "classic");
    await page.evaluate(() => {
      Storage.prototype.setItem = window.restoreWrite;
    });
    await click("[data-do=apply-style]");
    await page.waitForSelector(".plan-open");
    await page.reload();
    await page.waitForFunction(
      () => window.__POT_DEBUG__?.getState().hasExistingSave,
    );
    assert.equal((await read())[0], "aegean");
    assert.deepEqual(errors, []);
    await page.close();
    console.log("PASS appearance", viewport);
  }
} finally {
  await browser.close();
  await server.close();
}
