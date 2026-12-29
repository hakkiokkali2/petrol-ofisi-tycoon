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
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(10000);
  await page.goto(server.resolvedUrls.local[0] + "?view=3d");
  await page.click(".btn-start");
  const click = (q) => page.locator(q).first().click();
  const act = (x) => click("[data-do=" + x + "]");
  const clock = () =>
    page.evaluate(() => window.__POT_DEBUG__.getState().stats.playTimeSec);
  for (const mode of ["cinema", "site", "road", "free", "photo"]) {
    await act("open");
    await act(mode);
    await page.waitForTimeout(300);
    if (mode === "photo") {
      await act("pause");
      const before = await clock();
      await act("right");
      await act("light");
      await page.waitForTimeout(500);
      assert.equal(await clock(), before);
      const download = page.waitForEvent("download");
      await act("save");
      assert.equal((await download).suggestedFilename(), "istasyon.png");
    }
    await act("stop");
  }
  await act("open");
  await click("[data-tab9=data]");
  assert.match(await page.locator("#dir-report").innerText(), /Pompa/);
  await act("heat");
  await act("stop");
  await act("open");
  await click("[data-tab9=rules]");
  await page.fill("[name=reserve]", "3000");
  await click(".director [type=submit]");
  assert.equal(
    await page.locator(".director output").innerText(),
    "Kaydedildi",
  );
  await click("[data-tab9=cam]");
  await act("close");
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.getByText("Tüm alan", { exact: true }).click();
  await page.waitForTimeout(600);
  await act("open");
  await act("pick");
  const box = await page.locator("#game-container canvas").boundingBox();
  for (let attempt = 0; attempt < 50; attempt++) {
    const cars = await page.evaluate(
      () => window.__POT_DEBUG__.getSceneSnapshot().screenPoints.vehicles,
    );
    const car = cars.find(
      ({ screen: [x, y] }) => x > 0.05 && x < 0.95 && y > 0.05 && y < 0.87,
    );
    if (car)
      await page.touchscreen.tap(
        box.x + box.width * car.screen[0],
        box.y + box.height * car.screen[1],
      );
    if (await page.locator(".dir-car").isVisible()) break;
    await page.waitForTimeout(150);
  }
  await act("follow");
  await act("stop");
  assert.deepEqual(errors, []);
  console.log("PASS 9F controls, pause, PNG, map, rules, vehicle tracking");
} finally {
  await browser.close();
  await server.close();
}
