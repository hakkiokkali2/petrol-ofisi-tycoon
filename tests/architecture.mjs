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
    { width: 844, height: 390 },
    { width: 768, height: 1024 },
    { width: 1366, height: 768 },
  ]) {
    const touch = viewport.width < 1000;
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
          s.cash,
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
    await page.evaluate(() => {
      window.__POT_DEBUG__.getState().settings.reduceMotion = true;
    });
    const before = await read();
    assert.equal(before[0], "classic");
    assert.equal(await page.locator(".appearance option").count(), 3);
    for (const id of ["pump0", "market", "board"]) {
      await page.selectOption(".appearance select", id);
      await click("[data-style=classic]");
      const snapshot = () =>
        page.evaluate(() => {
          const { groundProjection, triangles } =
            window.__POT_DEBUG__.getSceneSnapshot();
          return { groundProjection, triangles };
        });
      await page.waitForTimeout(175);
      const classic = await snapshot();
      await click("[data-style=aegean]");
      await page.waitForTimeout(175);
      const ege = await snapshot();
      assert.deepEqual(ege.groundProjection, classic.groundProjection);
      assert.ok(ege.triangles > classic.triangles, id + " geometry");
      const bounds = await page.evaluate(() => {
        const rect = (q) => document.querySelector(q).getBoundingClientRect();
        const canvas = rect("#game-container canvas");
        return [
          canvas.width / canvas.height,
          (rect(".appearance").bottom - canvas.top) / canvas.height,
          (rect(".dir-strip").top - canvas.top) / canvas.height,
        ];
      });
      // Orthographic axes are perpendicular. Recover vertical scale from the ground projection.
      const [aspect, top, bottom] = bounds;
      const [[x, y], [xx, xy], [zx, zy]] = ege.groundProjection;
      const scale = aspect * Math.hypot(xx - x, zx - x);
      const up = Math.sqrt(scale ** 2 - (xy - y) ** 2 - (zy - y) ** 2);
      const [a, b, h] = {
        pump0: [10, 1, 2.6],
        market: [30, -12, 3.7],
        board: [6, -12, 7.2],
      }[id];
      const base = y + a * (xy - y) + b * (zy - y);
      assert.ok(
        base < bottom && base - h * up > top,
        JSON.stringify({ id, base, up, bounds }),
      );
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
