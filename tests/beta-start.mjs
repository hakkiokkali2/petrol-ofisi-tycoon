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
  const root = server.resolvedUrls.local[0];
  const openMode = async mode => {
    await p.goto(root + "?view=" + mode);
    await p.click(".btn-start");
  };
  const name = () => p.evaluate(() => window.__POT_DEBUG__.getState().stationName);
  const mark = async label => {
    await p.evaluate(v => { window.__POT_DEBUG__.getState().stationName = v; }, label);
    await p.click('[data-tab="settings"]');
    await p.click('[data-action="manual-save"]');
    await p.keyboard.press("Escape");
  };
  const keys = prefix => p.evaluate(k => ["", "_bak", "_tmp"].map(end => localStorage.getItem(k + end)), prefix);
  await mark("Beta Test");
  await p.evaluate(() => {
    for (const suffix of ["", "_bak", "_tmp"]) localStorage.setItem("petrol_ofisi_tycoon_save_v6"+suffix, "untouched");
  });
  await openMode("classic");
  assert.equal(await name(), "Beta Test");
  assert.equal(await p.locator(".view-switch").count(), 0);
  await openMode("3d");
  assert.equal(await name(), "Beta Test");
  const classic = await keys("petrol_ofisi_tycoon_save_v6");
  assert.ok(classic[0] && classic[1]);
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
  await p.click('[data-tab="facilities"]');
  assert.equal(await p.locator('#tab-content [data-max-level]').count(), 14);
  const locked = p.locator('[data-card-id="hospitality-motel"]');
  assert.match(await locked.innerText(), /Konaklama Plazası gerekli/);
  assert.ok(await locked.locator('[data-action="buy-hospitality"]').isDisabled());
  await locked.scrollIntoViewIfNeeded();
  await locked.locator('img.compare-trigger').click();
  const compare = p.locator('dialog.level-compare');
  await compare.locator('footer button:last-child').click();
  assert.match(await compare.innerText(), /Seviye 3/);
  assert.equal(await p.evaluate(() => window.__POT_DEBUG__.getState().hospitality.motel), 0);
  await p.keyboard.press('Escape');
  assert.ok(await locked.isVisible());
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
  assert.deepEqual(await keys("petrol_ofisi_tycoon_save_v6"), classic);
  await p.click(".btn-start");
  await mark("Beta Again");
  assert.deepEqual(reset.moves, fresh.moves);
  assert.equal(reset.south, false);
  await p.goto(server.resolvedUrls.local[0] + "?view=classic");
  await p.click(".btn-start");
  await p.click('[data-tab="settings"]');
  assert.equal(await name(), "Beta Again");
  const beta = await keys("3d:petrol_ofisi_tycoon_save_v6");
  assert.ok(beta[0] && beta[1]);
  await p.click(".release-archive > summary");
  const notes = await p.locator(".release-archive").innerText();
  assert.match(notes, /Beta v1\.4/);
  assert.doesNotMatch(notes, /v23.0|Paket 9/);
  await openMode("3d");
  assert.equal(await name(), "Beta Again");
  assert.deepEqual(errors, []);
  const blocked = await b.newPage();
  await blocked.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  await blocked.goto(root + "?view=classic&keep=1#yard");
  await blocked.getByRole("button", {name:"Tekrar dene"}).waitFor();
  assert.equal(blocked.url(), root + "?keep=1#yard");
  assert.equal(await blocked.evaluate(() => localStorage.length), 0);
  console.log("PASS beta-start");
} finally {
  await b?.close();
  await server.close();
}
