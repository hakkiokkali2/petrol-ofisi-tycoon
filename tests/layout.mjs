import { createServer } from "vite";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const server = await createServer({
  server: { host: "127.0.0.1", port: 0, open: false },
  logLevel: "error",
});
let b;
try {
  await server.listen();
  b = await chromium.launch({
    channel: "msedge",
    args: ["--enable-unsafe-swiftshader", "--mute-audio"],
  });
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    serviceWorkers: "block",
  });
  p.on("pageerror", (e) => {
    console.log(e.stack?.slice(0, 350));
  });
  p.setDefaultTimeout(15000);
  await p.goto(server.resolvedUrls.local[0] + "?view=3d");
  await p.tap(".btn-start");
  await p.evaluate(() => {
    const s = window.__POT_DEBUG__.getState();
    s.cash = 1200000;
    s.settings.reduceMotion = true;
  });
  await p.tap('[data-tab="settings"]');
  await p.tap(".release-archive > summary");
  const latest = p.locator(".release-row").first();
  assert.match(await latest.innerText(), /Beta v1\.2\.1/);
  assert.equal(await latest.locator("h4").isVisible(), false);
  await latest.locator("summary").tap();
  assert.equal(await latest.locator("h4").isVisible(), true);
  await p.keyboard.press("Escape");
  await p.tap('[data-tab="facilities"]');
  const back = p.locator('[data-action="buy-west-south"]');
  assert.ok(await back.isDisabled());
  assert.match(await back.innerText(), /90[., ]?000/);
  const front = p.locator('[data-action="buy-west-north"]');
  assert.match(await front.innerText(), /30[., ]?000/);
  await front.tap();
  await p.tap('[data-tab="facilities"]');
  await back.tap();
  assert.equal(await p.evaluate(() => window.__POT_DEBUG__.getState().westSouthUnlocked), true);
  const projection = () => p.evaluate(() => window.__POT_DEBUG__.getSceneSnapshot().groundProjection);
  const canvas = p.locator("canvas:visible").first();
  const original = await canvas.elementHandle();
  const before = await projection();
  await p.tap(".plan-open");
  const bar = p.locator(".build-strip:not(.build-place-strip)");
  await bar.waitFor();
  assert.equal(await p.locator("dialog[open]").count(), 0);
  assert.ok(await canvas.evaluate((el,old) => el === old, original));
  assert.deepEqual(await projection(), before);
  const tap = key => bar.locator("[data-action=" + key + "]").tap();
  const pos = async (x,z) => {
    const [o,u,v] = await projection();
    const box = await canvas.boundingBox();
    const screen = o.map((c,i) => c + x*(u[i]-c) + z*(v[i]-c));
    await p.touchscreen.tap(box.x + screen[0]*box.width, box.y + screen[1]*box.height);
  };
  for (const [width, height] of [
    [360, 800],
    [844, 390],
    [1280, 800],
    [390, 844],
  ]) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(180);
    const box = await canvas.boundingBox();
    assert.ok(box.width > 180 && box.height > 120);
  }
  await pos(0, 0);
  assert.ok(await p.locator(".build-strip [data-action=apply]").isDisabled());
  await tap("undo");
  await pos(-29, 19);
  await tap("turn");
  await tap("more");
  await p.tap("[data-brush=brick]");
  await pos(-23, 11);
  await tap("save");
  await tap("apply");
  await p.waitForFunction(
    () => window.__POT_DEBUG__.getState().layout3d?.templates.length === 1,
    {},
    { timeout: 45000 },
  );
  const read = () => p.evaluate(() => window.__POT_DEBUG__.getState().layout3d);
  const result = await read();
  console.log(result.current);
  assert.equal(result.templates.length, 1);
  assert.ok(result.current.moves.pump0[0] < 0);
  assert.equal(result.current.moves.pump0[2], 1);
  await p.tap(".plan-open");
  await tap("more");
  await tap("reset");
  await tap("cancel");
  assert.deepEqual(await read(), result);
  await p.reload();
  await p.waitForFunction(
    () => window.__POT_DEBUG__?.getState().hasExistingSave,
  );
  assert.deepEqual(await read(), result);
  console.log("PASS layout");
} finally {
  await b?.close();
  await server.close();
}
