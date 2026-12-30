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

  const p = await b.newPage({ serviceWorkers: "block" });
  p.setDefaultTimeout(12000);
  const errors = [];
  p.on("pageerror", e => errors.push(e.message));
  const state = () => p.evaluate(() => {
    const s = window.__POT_DEBUG__.getState();
    return { market: s.facilities.market, moves: s.layout3d?.current.moves, south: s.westSouthUnlocked, north: s.rearLandUnlocked, cash: s.cash };
  });
  await p.goto(server.resolvedUrls.local[0]);
  await p.click(".btn-start");
  const fresh = await state();
  assert.equal(fresh.market, 0);
  await p.waitForFunction(() => window.__POT_DEBUG__.getSceneSnapshot().visiblePumps === 1);
  const shops = () => p.evaluate(() => window.__POT_DEBUG__.getSceneSnapshot().visibleShops);
  assert.ok(!(await shops()).includes("market"));
  assert.equal(fresh.north, false);
  assert.equal(fresh.south, false);
  assert.deepEqual(Object.keys(fresh.moves).sort(), ["board","depot","office","pump0"]);
  await p.evaluate(() => { window.__POT_DEBUG__.getState().cash = 2000000; });
  const buy = async () => {
    if (!await p.isVisible('[data-action="buy-facility"][data-id="market"]'))
      await p.click('[data-tab="facilities"]');
    await p.click('[data-action="buy-facility"][data-id="market"]');
    await p.waitForSelector(".build-place-strip:visible");
  };
  await buy();
  const before = await state();
  await p.click('.build-place-strip [data-action="cancel"]');
  const cancelled = await state();
  assert.equal(cancelled.market, 0);
  assert.equal(cancelled.cash, before.cash);
  assert.deepEqual(cancelled.moves, fresh.moves);
  await buy();
  await p.click('.build-place-strip [data-action="confirm"]');
  const built = await state();
  assert.equal(built.market, 1);
  await p.waitForFunction(() => window.__POT_DEBUG__.getSceneSnapshot().visibleShops.includes("market"));
  assert.ok(built.moves.market[0] > 0);
  assert.ok(built.cash < before.cash);
  await p.click('[data-tab="facilities"]');
  await p.click('[data-action="buy-west-north"]');
  await p.waitForFunction(() => {
    const land = window.__POT_DEBUG__.getSceneSnapshot().effects.landParcels;
    return !land.rearLocked && land.southLocked;
  });
  await p.click('[data-tab="settings"]');
  await p.click('[data-action="reset-save"]');
  await p.click('#confirm-dialog-ok');
  await p.waitForFunction(() => {
    const debug = window.__POT_DEBUG__;
    const scene = debug.getSceneSnapshot();
    return debug.getState().facilities.market === 0 &&
      !scene.visibleShops.includes("market") && scene.effects.landParcels.rearLocked;
  });
  const reset = await state();
  assert.deepEqual(reset.moves, fresh.moves);
  assert.equal(reset.south, false);
  await p.goto(server.resolvedUrls.local[0] + "?view=classic");
  await p.click(".btn-start");
  await p.click('[data-tab="settings"]');
  await p.click(".release-archive > summary");
  const notes = await p.locator(".release-archive").innerText();
  assert.match(notes, /v23.0/);
  assert.doesNotMatch(notes, /3D Beta|Paket 9/);
  assert.deepEqual(errors, []);
  console.log("PASS beta-start");
} finally {
  await b?.close();
  await server.close();
}
