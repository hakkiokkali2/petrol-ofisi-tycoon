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
    args: ["--enable-unsafe-swiftshader", "--mute-audio"],
  });
  const p = await browser.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
    serviceWorkers: "block",
  });
  const errors = [];
  p.on("pageerror", (e) => {
    if (errors.length < 3) {
      errors.push(e.message);
      console.log(e.message);
    }
  });
  const ready = () =>
    p.waitForFunction(() => window.__POT_DEBUG__?.isGameRunning());
  const start = async () => {
    await p.locator(".btn-start").first().click();
    await p.waitForFunction(() => window.__POT_DEBUG__.getState().started);
  };
  const swap = async () => {
    await p.evaluate(() =>
      document.querySelector("[data-action=open-menu]").click(),
    );
    await p.click(".view-switch");
    await ready();
  };
  await p.goto(server.resolvedUrls.local[0] + "?view=classic");
  await ready();
  await start();
  await p.evaluate(() => {
    const s = window.__POT_DEBUG__.getState();
    s.stationName = "Test Avlu";
    s.settings.ftueCompleted = true;
    s.settings.showDailyReport = false;
    s.settings.autoQuality = false;
    s.settings.quality = "battery";
    s.settings.soundEnabled = false;
    s.cash = 2000000;
    s.fuels.dizel = 10;
    s.officeLevel = 5;
    s.stationExpansion = 4;
    Object.assign(s.upgrades, { pumps: 6, parkingLot: 5, airWater: 2 });
    for (const rec of [
      s.staff,
      s.investments,
      s.facilities,
      s.facilitySubUpgrades,
      s.rearFacilities,
      s.hospitality,
    ])
      for (const id in rec) rec[id] = 1;
    s.rearLandUnlocked = s.eastWingUnlocked = true;
    s.motelGuestsCheckedIn = 1;
    s.decorations.forecourt_sw_1 = "flower_bed";
    s.ownedDecorations = ["flower_bed"];
  });
  await p.waitForFunction(
    () => window.__POT_DEBUG__.getSceneSnapshot().unlockedPumps > 0,
  );
  await p.locator("[data-action=call-tanker]").click();
  await p.waitForFunction(() => window.__POT_DEBUG__.getState().tankerActive);
  await swap();
  const snapshot = () =>
    p.evaluate(() => {
      const d = window.__POT_DEBUG__,
        s = d.getState();
      return {
        cash: s.cash,
        diesel: s.fuels.dizel,
        staff: s.staffRoster.length,
        guests: s.motelGuestsCheckedIn,
        decor: s.decorations.forecourt_sw_1,
        name: s.stationName,
        calls: s.stats.tankersCalled,
        investment: s.investments.dualSideFueling,
      };
    });
  const clean = await snapshot();
  assert.notEqual(clean.name, "Test Avlu");
  assert.equal(clean.calls, 0);
  // Explicitly seed a separate 3D fixture to exercise the same prepaid delivery
  // and full station workload without relying on automatic cross-mode loading.
  await p.evaluate(() => {
    const key = "petrol_ofisi_tycoon_save_v6";
    const fixture = localStorage.getItem(key);
    if (!fixture) throw new Error("Missing classic fixture");
    window.addEventListener("pagehide", () => localStorage.setItem("3d:" + key, fixture));
  });
  await p.reload();
  await ready();
  const first = await snapshot();
  console.log(first);
  assert.ok(
    first.diesel > 100 && first.calls === 1,
    "paid fuel lost in explicitly seeded 3D fixture",
  );
  assert.equal(first.guests, 1);
  assert.equal(first.decor, "flower_bed");
  await start();
  await p.waitForFunction(() => {
    const v = window.__POT_DEBUG__.getSceneSnapshot();
    return v.jobs.length >= 9 && v.sites.length === 9 && v.drawCalls > 0;
  });
  await p.evaluate(() => { window.__POT_DEBUG__.getState().stationName = "Separate Beta"; });
  await p.waitForTimeout(6500);
  const metrics = await p.evaluate(() => {
    const v = window.__POT_DEBUG__.getSceneSnapshot();
    return {
      calls: v.drawCalls,
      parts: v.parts,
      static: v.fixedParts,
      jobs: v.jobs.map((j) => j.role),
      triangles: v.triangles,
    };
  });
  console.log(metrics);
  assert.equal(new Set(metrics.jobs).size, 9);
  assert.ok(metrics.calls < 130 && metrics.static[0] > 100);
  await swap();
  const after = await snapshot();
  for (const k of ["name", "staff", "decor", "investment", "calls"])
    assert.equal(after[k], first[k], k);
  assert.ok(after.cash > 0 && after.diesel > 0 && after.guests >= 1);
  assert.deepEqual(errors, []);
  console.log("PASS classic / 3D / classic");
} finally {
  await browser?.close();
  await server.close();
}
