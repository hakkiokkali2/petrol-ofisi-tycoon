import { preview } from "vite";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";

// Optional endurance run. Only serve a disposable build on loopback.
const outDir = process.env.STATION_TEST_BUILD;
if (!outDir)
  throw new Error("Provide STATION_TEST_BUILD with the local build directory");
const duration = Number(process.env.STATION_TEST_SECONDS || 180);
const server = await preview({
  build: { outDir },
  preview: { host: "127.0.0.1", port: 0, open: false },
});
let browser;
try {
  browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "msedge",
    args: ["--enable-unsafe-swiftshader", "--mute-audio"],
  });
  const p = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 375, height: 700 },
    serviceWorkers: "block",
  });
  const errors = [];
  p.on("pageerror", (e) => {
    if (errors.length < 4) errors.push(e.message);
  });
  await p.goto(server.resolvedUrls.local[0] + "?view=3d&playtest");
  await p.tap(".btn-start");
  await p.waitForFunction(() => window.__POT_DEBUG__?.getState().started);
  await p.evaluate(() => {
    const s = window.__POT_DEBUG__.getState();
    Object.assign(s.settings, {
      soundEnabled: false,
      gameSpeed: 1.5,
      showDailyReport: false,
      ftueCompleted: true,
      autoQuality: false,
      quality: "battery",
    });
    s.cash = 500000;
    s.eastWingUnlocked=s.rearLandUnlocked=true;
    for(const group of [s.staff,s.hospitality,s.rearFacilities,s.facilitySubUpgrades,s.investments])for(const key in group)group[key]=1;
    s.staffRoster=Object.keys(s.staff).flatMap(role=>Array.from({length:role==="attendant"?6:1},(_,i)=>({
      id:role+"-"+i,name:role+i,role,level:1,energy:100,xp:0,status:"working",shift:"day"
    })));
    s.upgrades.parkingLot=5;s.upgrades.airWater=2;
    s.officeLevel = 5;
    s.stationExpansion = 4;
    Object.assign(s.upgrades, { pumps: 6, autoTanker: 1, tankCapacity: 3 });
    Object.assign(s.investments, { dualSideFueling: 1, heavyTruckBay: 1 });
    Object.assign(s.staff, { attendant: 6, warehouseClerk: 1 });
    for (const k in s.facilities) s.facilities[k] = 1;
    s.supplies.marketStock = 21;
    s.supplies.cafeStock = 23;
  });
  const start = Date.now();
  let n = 0,
    last,
    base,
    stuck = 0;
  do {
    await p.waitForTimeout(
      n === 0
        ? 6000
        : Math.max(
            1000,
            Math.min(30000, duration * 1000 - (Date.now() - start)),
          ),
    );
    const row = await p.evaluate((n) => {
      const d = window.__POT_DEBUG__,
        s = d.getState(),
        v = d.getSceneSnapshot();
      s.settings.weatherMode = ["rain", "sunny", "auto"][n % 3];
      s.settings.reduceMotion = n % 4 === 0;
      s.settings.quality = n % 6 === 4 ? "balanced" : "battery";
      return {
        jobs:v.jobs.length,
        sites:v.sites.length,
        timing:v.timing,
        calls:v.drawCalls,
        triangles:v.triangles,
        day: s.dayCount,
        cars: s.stats.carsServed,
        tankers: s.stats.tankersCalled,
        people: Object.values(s.facilityStats).map((f) => f.customers),
        geos: v.geometries,
        textures: v.textures,
        stocks: [...Object.values(s.fuels), ...Object.values(s.supplies)],
        cash: s.cash,
        save: !!localStorage.getItem("3d:petrol_ofisi_tycoon_save_v6"),
      };
    }, n++);
    assert.deepEqual(errors, []);
    assert.equal(row.sites,9);
    assert.ok(row.calls<135&&row.timing.samples>0);
    if(n===1)assert.ok(row.jobs>=9);
    assert.ok(
      row.stocks.every((x) => Number.isFinite(x) && x >= 0) &&
        Number.isFinite(row.cash),
    );
    if (last) stuck = last.cars === row.cars ? stuck + 1 : 0;
    assert.ok(stuck < 4, "No sales across four checks");
    if (n === 4) base = row;
    if (base) {
      assert.ok(row.geos <= base.geos + 18);
      assert.ok(row.textures <= base.textures + 3);
    }
    if (n === 1 || n % 6 === 0)
      console.log(
        Math.round((Date.now() - start) / 1000),
        row.cars,
        row.tankers,
        row.geos,
        row.textures,
      );
    last = row;
  } while (Date.now() - start < duration * 1000);
  assert.ok(last.save && last.cars > 0);
  if (duration >= 120)
    assert.ok(last.people.every((x) => x > 0) && last.tankers > 0);
  await p.reload();
  await p.waitForFunction(
    () => window.__POT_DEBUG__?.getState().hasExistingSave,
  );
  const restored = await p.evaluate(
    () => window.__POT_DEBUG__.getState().stats.carsServed,
  );
  assert.ok(restored >= last.cars);
  console.log("PASS", duration, restored, JSON.stringify(last));
} finally {
  await browser?.close();
  server.httpServer.close();
}
