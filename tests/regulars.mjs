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
  await page.goto(server.resolvedUrls.local[0]);
  await page.tap(".btn-start");
  await page.waitForFunction(() => window.__POT_DEBUG__.getState().regulars3d?.length > 0, null, {timeout:60000});
  for (const [width,height] of [[390,844],[844,390]]) {
    await page.setViewportSize({width,height});
    await page.tap('[data-tab="stats"]');
    const first = page.locator(".regular-pill").first();
    const summary = first.locator("summary");
    await summary.scrollIntoViewIfNeeded();
    if (width === 390) await summary.press("Enter");
    else await summary.tap();
    await page.waitForSelector(".regular-pill[open]");
    await page.waitForTimeout(1200);
    assert.match(await first.innerText(), /yakıt harcaması/);
    assert.ok(await first.evaluate(el => el.open && el.scrollWidth <= el.clientWidth + 1));
    await summary.press("Enter");
    await page.keyboard.press("Escape");
  }
  assert.deepEqual(errors, []);
  console.log("Müdavim kartları geçti");
} finally {
  await browser?.close();
  await server.close();
}
