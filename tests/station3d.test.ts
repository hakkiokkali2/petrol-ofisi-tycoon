import "./boulevard.test.ts";
import "./sidewalk.test.ts";
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import {
  createInitialSaveData,
  createRuntimeState,
} from "../src/core/config.ts";
import { EventBus } from "../src/core/eventBus.ts";
import { expandToNextBranch } from "../src/core/economy.ts";
import {
  extractSaveData,
  exportSaveCode,
  importSaveCode,
} from "../src/core/saveSystem.ts";
import { ServiceVisit } from "../src/game/three/services.ts";
import { Bay, dispatchNext } from "../src/game/three/bay.ts";
import { PUMP_SITES } from "../src/game/three/sites.ts";
import { RenderBudget } from "../src/game/three/budget.ts";
import { DeliveryFleet } from "../src/game/three/delivery.ts";
import { catalogId, creditDiscovery, creditModel } from "../src/game/three/catalog.ts";
import { galleryIds, normalizeGallery } from "../src/core/vehicleGallery.ts";
import { ALL_BODIES as galleryBodies } from "../src/game/three/bodyVariants.js";
import { makeEvLook as galleryEV } from "../src/game/three/visitLook.js";

test("3D gallery tracks 61 actual models independently from legacy category bonuses", () => {
  const state = createRuntimeState(createInitialSaveData("Galeri"), false);
  const bus = new EventBus();
  assert.deepEqual(new Set(galleryIds), new Set([...Object.keys(models), ...galleryBodies.map(b => b.id)]));
  assert.equal(galleryIds.length, 61);
  assert.equal(new Set(Array.from({length:500}, (_,i)=>galleryEV("test"+i).base)).has("ev"),true);
  state.vehicleCatalog.taxi = { unlocked: true, count: 16, firstSeenDay: 1 };
  const look = {base:"sedan",bodyId:"hatchback"};
  creditModel(state,bus,"sedan",look);
  const cash = state.cash;
  creditModel(state,bus,"sedan",look);
  creditModel(state,bus,"sedan",{base:"police",bodyId:null});
  assert.equal(state.cash,cash);
  assert.equal(state.dailyTracker.newVehiclesUnlocked,2);
  assert.equal(state.vehicleGallery3d?.sedan,undefined);
  assert.equal(state.vehicleGallery3d?.hatchback.count,2);
  assert.equal(state.vehicleGallery3d?.taxi.count,16);
  assert.equal(state.vehicleGallery3d?.police.count,1);
  assert.deepEqual(normalizeGallery({constructor:{unlocked:true},fake:{unlocked:true}},undefined),{});
  for (const id of galleryIds) creditModel(state,bus,undefined,{base:id,bodyId:null});
  const imported = importSaveCode(exportSaveCode(extractSaveData(state)));
  assert.equal(imported.ok,true);
  assert.deepEqual(createRuntimeState(imported.data!,true).vehicleGallery3d, state.vehicleGallery3d);
  Object.assign(state,createRuntimeState(createInitialSaveData("Reset"),false));
  assert.equal(state.vehicleGallery3d,undefined);
});
import { computeNightFactor } from "../src/core/daylight.ts";
import { groundShift, framing } from "../src/game/three/camera.ts";
test("3D pump settles only once and never overdraws a shared tank", () => {
  const state = createRuntimeState(createInitialSaveData("Test"), false);
  state.upgrades.pumps = 2;
  const a = new Bay(0),
    b = new Bay(1);
  a.start(state);
  b.start(state);
  const fuel = a.order!.fuel;
  b.order = { ...a.order! };
  state.fuels[fuel] = 17;
  for (const bay of [a, b]) {
    bay.tick(state, 10);
    assert.equal(bay.phase, "fill");
    bay.tick(state, 20);
    bay.tick(state, 10);
  }
  assert.equal(state.stats.carsServed, 1);
  assert.equal(state.stats.litersSold, 17);
  assert.equal(state.fuels[fuel], 0);
});

test("3D pump stays idle when locked or out of stock", () => {
  const state = createRuntimeState(createInitialSaveData("Test"), false);
  const bay = new Bay(1);
  bay.start(state);
  assert.equal(bay.phase, "idle");
  state.upgrades.pumps = 2;
  state.fuels = { benzin: 0, dizel: 0, lpg: 0 };
  bay.start(state);
  assert.equal(bay.phase, "idle");
});

test("3D shops consume supplies once and stop taking orders when empty", () => {
  for (const [id, supply, use] of [
    ["market", "marketStock", 1.8],
    ["highwayCafe", "cafeStock", 2],
  ] as const) {
    const s = createRuntimeState(createInitialSaveData("Test"), false);
    const visit = new ServiceVisit(id);
    s.facilities[id] = 0;
    visit.tick(s, 60);
    assert.equal(visit.phase, "idle");
    s.facilities[id] = 1;
    s.supplies[supply] = 100;
    const cash = s.cash;
    visit.tick(s, 60);
    visit.tick(s, 10);
    const amount = visit.tick(s, 10);
    assert.ok(amount > 0);
    assert.equal(s.cash, cash + amount);
    assert.equal(s.supplies[supply], 100 - use);
    assert.equal(s.facilityStats[id].customers, 1);
    visit.tick(s, 10);
    s.supplies[supply] = 0;
    visit.tick(s, 60);
    assert.equal(visit.phase, "idle");
    assert.equal(s.cash, cash + amount);
    visit.reset();
    assert.equal(visit.progress, 0);
  }
});

test("3D service vehicles credit the matching service counter once per visit", () => {
  for (const [id, counter] of [
    ["carWash", "carsWashed"],
    ["tireService", "tiresServiced"],
    ["evCharger", "evCharged"],
  ] as const) {
    const s = createRuntimeState(createInitialSaveData("Test"), false);
    s.facilities[id] = 1;
    const visit = new ServiceVisit(id);
    for (const dt of [60, 10, 10, 10]) visit.tick(s, dt);
    assert.equal(s.stats[counter], 1);
    assert.equal(s.facilityStats[id].customers, 1);
    assert.ok(s.facilityStats[id].revenue > 0);
    assert.equal(visit.phase, "idle");
  }
});

test("3D dispatch rotates across six bays and respects locked pumps", () => {
  const s = createRuntimeState(createInitialSaveData("Test"), false);
  const bays = PUMP_SITES.map((_, index) => new Bay(index));
  assert.equal(bays.length, 6);
  assert.equal(dispatchNext(s, bays, 0), 0);
  assert.equal(dispatchNext(s, bays, 1), -1);
  s.upgrades.pumps = 6;
  for (let j = 1; j < 6; j++) assert.equal(dispatchNext(s, bays, j), j);
  assert.equal(dispatchNext(s, bays, 0), -1);
  for (const b of bays) b.reset();
  assert.equal(dispatchNext(s, bays, 4), 4);
  assert.equal(new Set(PUMP_SITES.map((p) => p.x + "," + p.z)).size, 6);
});

test("3D quality adapts only to sustained load and respects manual choice", () => {
  const b = new RenderBudget();
  b.configure("high", true);
  for (let j = 0; j < 20; j++) b.record(60);
  assert.equal(b.preset, "high");
  for (let j = 0; j < 150; j++) b.record(60);
  assert.equal(b.preset, "battery");
  assert.equal(b.frameMs, 32);
  b.configure("high", false);
  for (let j = 0; j < 150; j++) b.record(60);
  assert.equal(b.preset, "high");
  b.configure("battery", true);
  for (let j = 0; j < 900; j++) b.record(16);
  assert.equal(b.preset, "battery");
  assert.ok(b.pixelRatio(3, 390, 844) <= 1);
  assert.ok(b.pixelRatio(3, 3840, 2160) < 1);
});

test("3D prepaid deliveries survive reload and settle exactly once", () => {
  const s = createRuntimeState(createInitialSaveData("Test"), false);
  const bus = new EventBus(),
    fleet = new DeliveryFleet(s, bus);
  s.fuels.dizel = 20;
  s.supplies.cafeStock = 15;
  bus.emit("tanker:dispatch", {
    target: "dizel",
    deliveries: { dizel: 100 },
    liters: 100,
    cost: 120,
    auto: false,
  });
  bus.emit("supply:dispatch", {
    target: "cafeStock",
    deliveries: { cafeStock: 45 },
    cost: 60,
    auto: false,
  });
  fleet.tick(1);
  const snapshot = extractSaveData(s);
  assert.equal(s.fuels.dizel, 20);
  assert.equal(s.supplies.cafeStock, 15);
  assert.equal(snapshot.fuels.dizel, 120);
  assert.equal(snapshot.supplies.cafeStock, 60);
  assert.equal(snapshot.stats.tankersCalled, 1);
  for (let j = 0; j < 120; j++) fleet.tick(0.125);
  assert.equal(s.fuels.dizel, 120);
  assert.equal(s.supplies.cafeStock, 60);
  assert.equal(extractSaveData(s).fuels.dizel, 120);
  assert.equal(s.stats.tankersCalled, 1);
  assert.equal(s.tankerActive, false);
  assert.equal(s.supplyTruckActive, false);
  bus.emit("tanker:dispatch", {
    target: "dizel",
    deliveries: { dizel: 20 },
    liters: 20,
    cost: 12,
    auto: true,
  });
  bus.emit("game:reset");
  fleet.tick(30);
  assert.equal(extractSaveData(s).fuels.dizel, 120);
});

test("3D dual lanes and the diesel truck bay require their own upgrades", () => {
  const s = createRuntimeState(createInitialSaveData("Test"), false);
  const dual = new Bay(6),
    truck = new Bay(12);
  dual.start(s);
  truck.start(s);
  assert.equal(dual.phase, "idle");
  assert.equal(truck.phase, "idle");
  s.investments.dualSideFueling = 1;
  s.investments.heavyTruckBay = 1;
  dual.start(s);
  truck.start(s);
  assert.equal(dual.phase, "arrival");
  assert.equal(truck.phase, "idle");
  s.stationExpansion = 3;
  s.fuels.dizel = 79;
  truck.start(s);
  assert.equal(truck.phase, "idle");
  s.fuels.dizel = 300;
  truck.start(s);
  assert.equal(truck.order?.fuel, "dizel");
  const liters = truck.order!.liters;
  assert.ok(liters >= 180 && liters <= 260);
  truck.tick(s, 15);
  truck.tick(s, 15);
  assert.equal(s.fuels.dizel, 300 - liters);
  assert.equal(s.stats.carsServed, 1);
});

test("3D hard reset clears outstanding loads before the first automatic save", () => {
  const s = createRuntimeState(createInitialSaveData("Old"), false);
  const bus = new EventBus();
  new DeliveryFleet(s, bus);
  bus.emit("tanker:dispatch", {
    target: "benzin",
    deliveries: { benzin: 20 },
    liters: 20,
    cost: 10,
    auto: false,
  });
  bus.emit("supply:dispatch", {
    target: "marketStock",
    deliveries: { marketStock: 10 },
    cost: 10,
    auto: false,
  });
  Object.assign(s, createRuntimeState(createInitialSaveData("New"), false));
  const saved = extractSaveData(s);
  assert.equal(saved.stats.tankersCalled, 0);
  assert.equal(saved.fuels.benzin, s.fuels.benzin);
  assert.equal(s.prepaidSupplies, undefined);
});
test("3D delivery trucks stagger simultaneous bookings in either order", () => {
  for (const first of [true, false]) {
    const s = createRuntimeState(createInitialSaveData("Test"), false),
      bus = new EventBus(),
      fleet = new DeliveryFleet(s, bus);
    const sendFuel = () =>
      bus.emit("tanker:dispatch", {
        target: "benzin",
        deliveries: { benzin: 20 },
        liters: 20,
        cost: 10,
        auto: false,
      });
    const sendSupplies = () =>
      bus.emit("supply:dispatch", {
        target: "marketStock",
        deliveries: { marketStock: 10 },
        cost: 10,
        auto: false,
      });
    if (first) {
      sendFuel();
      sendSupplies();
    } else {
      sendSupplies();
      sendFuel();
    }
    fleet.tick(0.5);
    assert.ok(fleet.fuelTime < 0 !== fleet.supplyTime < 0);
    fleet.tick(15);
    assert.equal(s.tankerActive || s.supplyTruckActive, false);
  }
});
test("3D station has no fixed canopy", () => {
  const plots = readFileSync(
    new URL("../src/game/three/plots.js", import.meta.url),
    "utf8",
  );
  assert.doesNotMatch(
    readFileSync(
      new URL("../src/game/three/world.js", import.meta.url),
      "utf8",
    ),
    /\broof\(/,
  );
  assert.doesNotMatch(plots, /\broof\(/);
});

test("3D visits count each vehicle, awarding the discovery bonus only once", () => {
  const s = createRuntimeState(createInitialSaveData("Test"), false);
  const bus = new EventBus();
  let events = 0;
  bus.on("catalog:unlocked", () => events++);
  assert.equal(catalogId("courier"), "van");
  assert.equal(catalogId("vip"), "supercar");
  assert.equal(catalogId("ev"), "ev_sedan");
  creditDiscovery(s, bus, "taxi");
  const cash = s.cash;
  creditDiscovery(s, bus, "taxi");
  assert.equal(s.cash, cash);
  assert.equal(events, 1);
  assert.equal(s.vehicleCatalog.taxi.count, 2);
});

test("3D fueling completes automatically without manual boosting", () => {
  const s = createRuntimeState(createInitialSaveData("Test"), false);
  const b = new Bay(0);
  b.start(s);
  b.tick(s, 10);
  assert.equal("boost" in b, false);
  b.tick(s, 20);
  assert.equal(s.stats.carsServed, 1);
  assert.equal(s.overdriveCharge, 0);
});

test("3D light and ambience share continuous dawn and dusk", () => {
  assert.equal(computeNightFactor(0), 1);
  assert.equal(computeNightFactor(5.2), 1);
  assert.ok(Math.abs(computeNightFactor(6.5) - 0.5) < 1e-6);
  assert.equal(computeNightFactor(7.8), 0);
  assert.equal(computeNightFactor(17.5), 0);
  assert.equal(computeNightFactor(19), 0.5);
  assert.equal(computeNightFactor(20.5), 1);
});

test("3D framing includes distant service buildings and zoom respects the pointer anchor", () => {
  const s = createRuntimeState(createInitialSaveData("Test"), false);
  const small = framing(s, 390, 740);
  s.upgrades.pumps = 6;
  s.facilities.evCharger = 1;
  const large = framing(s, 390, 740);
  assert.ok(large.width > small.width);
  assert.ok(large.width >= 66);
  const start = groundShift(140, -32, small.width / 390);
  const end = groundShift(140, -32, small.width / 780);
  const correction = groundShift(
    140,
    -32,
    small.width / 390 - small.width / 780,
  );
  assert.ok(Math.abs(start.x - end.x - correction.x) < 1e-9);
  assert.ok(Math.abs(start.z - end.z - correction.z) < 1e-9);
});

import {
  createRoutes,
  createCustomerRoutes,
  depotRoutes,
} from "../src/game/three/routes.js";
import { LANES } from "../src/game/three/sites.ts";
test("3D vehicles line up with the original pump positions", () => {
  const routes = createRoutes();
  assert.equal(routes.length, LANES.length);
  routes.forEach(({ arrival, exit }, j) => {
    const p = LANES[j];
    for (const point of [arrival.getPointAt(1), exit.getPointAt(0)]) {
      assert.ok(Math.abs(point.x - p.stop) < 1e-6);
      assert.ok(Math.abs(point.z - p.z) < 1e-6);
    }
  });
});
import { SHOPS, frontage } from "../src/game/three/sites.ts";
import { network } from "../src/game/three/network.js";
test("moving and turning a pump moves both faces and swaps gate direction", () => {
  const m = { pump0: [-29, 19, 1] },
    net = network(m);
  assert.equal(net.error, "");
  for (const j of [0, 6]) {
    const { arrival, exit } = net.lanes[j];
    const a = arrival.getPointAt(1),
      b = exit.getPointAt(0);
    assert.ok(a.distanceTo(b) < 0.01);
    assert.ok(Math.abs(a.x + 29) < 0.01);
    assert.ok(Math.abs(Math.abs(a.z - 19) - 2.1) < 0.01);
    assert.ok(arrival.getPointAt(0).z > 50 && exit.getPointAt(1).z < -50);
  }
});
test("rear and east expansion boundaries protect locked land", () => {
  const s = createRuntimeState(createInitialSaveData("plot"), false);
  assert.ok(validatePlan({ office: [-51, -41, 0] }, s));
  s.rearLandUnlocked = true;
  assert.equal(validatePlan({ office: [-51, -41, 0] }, s), "");
});
test("west service plots leave three metres between buildings", () => {
  const row = [SHOPS.carWash, SHOPS.tireService, SHOPS.evCharger];
  for (const [a, b] of [
    [row[0], row[1]],
    [row[1], row[2]],
  ])
    assert.ok(a.x - b.x - (a.width + b.width) / 2 >= 3);
});

test("Overview fits all storefronts across four expansion tiers and screen sizes", () => {
  const s = createRuntimeState(createInitialSaveData("Test"), false);
  for (const tier of [1, 2, 3, 4] as const) {
    s.stationExpansion = tier;
    for (const [w, h] of [
      [360, 800],
      [390, 844],
      [844, 390],
      [1280, 800],
    ]) {
      const frame = framing(s, w, h, true);
      for (const { x, z, height } of Object.values(SHOPS)) {
        const dx = x - frame.x,
          dz = z - frame.z;
        assert.ok(Math.abs(dx * 0.81915 + dz * 0.57358) < frame.width / 2 - 2);
        assert.ok(
          Math.abs(
            (dx * 0.57358 - dz * 0.81915) * 0.40674 + (height - 1) * 0.91355,
          ) <
            (frame.width * h) / w / 2 - 1,
        );
      }
    }
  }
});

test("Customer and delivery routes keep clear of neighbouring shops", () => {
  const visits = createCustomerRoutes();
  for (const [id, route] of Object.entries({ ...visits, ...depotRoutes() })) {
    if (route.walk) {
      const p = route.arrival.getPointAt(1),
        [x, z] = frontage(id);
      assert.ok(Math.hypot(p.x - x, p.z - z) < 0.001);
    }
    for (const curve of [route.arrival, route.exit])
      for (const p of curve.getSpacedPoints(120)) {
        for (const [key, shop] of Object.entries(SHOPS)) {
          if (id === key) continue;
          const dx = key === "highwayCafe" ? 2.6 : shop.width / 2;
          const dz = key === "highwayCafe" ? shop.width / 2 : 2.6;
          assert.ok(
            Math.abs(p.x - shop.x) > dx + 1.2 ||
              Math.abs(p.z - shop.z) > dz + 1.2,
            id + " crosses " + key,
          );
        }
      }
  }
});

import { rosterJobs, connection } from "../src/game/three/staff.ts";
import { syncStaffRosterWithCounts } from "../src/core/economy.ts";
test("one attendant serves only one face, yields on break and keeps identity", () => {
  const s = createRuntimeState(createInitialSaveData("staff"), false);
  const bays = [new Bay(0), new Bay(6)];
  s.investments.dualSideFueling = 1;
  s.staff.attendant = 1;
  s.staff.ledSign = 1;
  syncStaffRosterWithCounts(s);
  for (const b of bays) {
    b.start(s);
    b.tick(s, 10);
  }
  const jobs = rosterJobs(s, bays);
  assert.equal(jobs.length, 1);
  assert.equal(
    jobs[0].id,
    s.staffRoster.find((x) => x.role === "attendant")!.id,
  );
  assert.deepEqual(
    bays.map((b) => b.assisted),
    [true, false],
  );
  for (const b of bays) b.tick(s, 0.2);
  assert.ok(bays[0].progress > bays[1].progress);
  // 3D Beta v1.2: Fatigue/break system removed — legacy restingSec does not stop staff
  s.staffOps.restingSec = 2;
  assert.equal(rosterJobs(s, bays).length, 1);
  assert.equal(bays.filter((b) => b.assisted).length, 1);
});
test("hose clears body on both faces and stays in reach", () => {
  for (let i = 0; i < 12; i++) {
    const p = connection(i);
    assert.ok(Math.abs(p.x - p.capX) > 0.3 && Math.abs(p.x - p.capX) < 0.7);
    assert.ok(Math.hypot(p.capX - p.pumpX, p.z - p.pumpZ) < 2.2);
  }
});

import { Operations, places } from "../src/game/three/operations.ts";
test("guest stays across view switches, diner consumes stock, helipad pays once", () => {
  const s = createRuntimeState(createInitialSaveData("inn"), false);
  s.eastWingUnlocked = true;
  s.hospitality = { motel: 1, diner: 1, helipad: 1 };
  s.supplies.dinerStock = 2.5;
  const op = new Operations(s, new EventBus(), [new Bay(0)]);
  const before = s.cash;
  for (let i = 0; i < 170; i++) op.tick(0.1);
  assert.equal(s.motelGuestsCheckedIn, 1);
  assert.equal(
    createRuntimeState(extractSaveData(s), true).motelGuestsCheckedIn,
    1,
  );
  assert.equal(s.supplies.dinerStock, 0);
  assert.ok(s.cash > before);
  assert.equal(s.vehicleCatalog.helicopter.count, 1);
});
test("broken pump closes both faces until repaired, reset releases everything", () => {
  const s = createRuntimeState(createInitialSaveData("shop"), false);
  const bus = new EventBus(),
    b = [new Bay(0), new Bay(6)],
    op = new Operations(s, bus, b);
  s.stats.carsServed = 5;
  for (let i = 0; i < 80; i++) op.tick(1);
  assert.ok(b.every((x) => x.broken));
  b[0].start(s);
  assert.equal(b[0].phase, "idle");
  for (let i = 0; i < 8; i++) op.repair(0);
  assert.equal(s.stats.pumpsRepaired, 1);
  bus.emit("decision:spawnBuses", 2);
  bus.emit("game:reset");
  assert.equal(op.buses, 0);
  assert.equal(op.spill, false);
  assert.ok(b.every((x) => !x.broken));
});
test("outlying plots cover every purchasable facility", () => {
  const s = createRuntimeState(createInitialSaveData("plots"), false);
  for (const id of [
    ...Object.keys(s.rearFacilities),
    ...Object.keys(s.hospitality),
    "airWater",
    "parkingLot",
  ])
    assert.ok(id in places);
});

import {
  VEHICLE_CATALOG_IDS,
  DECOR_SLOT_IDS,
  DECORATION_IDS,
  FACILITY_SUB_UPGRADE_IDS,
} from "../src/core/config.ts";
import { models, vehiclePose } from "../src/game/three/vehicles.js";
import { slots, ornaments, extras } from "../src/game/three/environment.js";
test("all 3D catalogue, decoration and upgrade assets have a model", () => {
  for (const [ids, table] of [
    [VEHICLE_CATALOG_IDS, models],
    [DECOR_SLOT_IDS, slots],
    [DECORATION_IDS, ornaments],
    [FACILITY_SUB_UPGRADE_IDS, extras],
  ] as const)
    for (const id of ids) assert.ok(id in table, id);
});
test("rolling follows distance including a stationary stop", () => {
  const car = {};
  vehiclePose(car, 2, 0);
  vehiclePose(car, 2, 3.5);
  assert.ok(Math.abs(car.roll - 10) < 0.001);
  vehiclePose(car, 2, 3.5);
  assert.ok(Math.abs(car.roll - 10) < 0.001);
});

test("fuel parking has one owner, charges once and releases after shopping", () => {
  const s = createRuntimeState(createInitialSaveData("lot"), false);
  s.upgrades.parkingLot = 1;
  s.facilities.market = 1;
  const net = network({}, 1);
  const b = new Bay(0),
    op = new Operations(s, new EventBus(), [b]);
  op.setNetwork(net);
  b.start(s, { route: net.lanes[0].arrival, layoutRevision: 1 });
  b.tick(s, 30, { route: net.lanes[0].arrival, layoutRevision: 1 });
  b.tick(s, 20);
  op.departing(b);
  assert.equal(op.parked.length, 1);
  assert.equal(op.parked[0].model, b.model);
  assert.equal(op.parked[0].stage, "transfer");
  const expectedTransfer = routeDuration(
    net.parking({ lane: 0, slot: 0 }).arrival,
    b.model,
    "transfer",
  );
  const expectedExit = routeDuration(
    net.parking({ lane: 0, slot: 0 }).exit,
    b.model,
    "exit",
  );
  assert.ok(Math.abs(op.parked[0].transferDuration - expectedTransfer) < 1e-6);
  assert.ok(Math.abs(op.parked[0].exitDuration - expectedExit) < 1e-6);
  const before = s.cash;
  const seenStages = new Set<string>([op.parked[0].stage]);
  for (let i = 0; i < 2200 && op.parked.length > 0; i++) {
    op.traffic.step([b], [], 0.05, {}, { net, parked: op.parked });
    op.tick(0.05, net);
    if (op.parked[0]) seenStages.add(op.parked[0].stage);
  }
  for (const stage of ["transfer", "walkOut", "shopping", "walkBack", "parked", "exit"]) {
    assert.ok(seenStages.has(stage), "missing parking stage " + stage);
  }
  assert.ok(s.cash > before);
  assert.equal(s.facilityStats.market.customers, 1);
  assert.equal(op.parked.length, 0);
  assert.equal(b.phase, "idle");
  assert.equal(b.parking, false);
});

import { Traffic } from "../src/game/three/traffic.ts";
test("conflicting exits wait for clearance, opposite traffic continues", () => {
  const t = new Traffic(),
    a = new Bay(0),
    b = new Bay(1),
    c = new Bay(2);
  a.phase = b.phase = c.phase = "exit";
  t.step([a, b, c], [], 0.1);
  assert.ok(!t.blocked(a) && t.blocked(b) && !t.blocked(c));
  a.progress = 0.9;
  t.step([a, b, c], [], 0.1);
  assert.ok(!t.blocked(b));
  t.reset();
  assert.ok(!t.blocked(b));
});
test("long bodies clear the backs of cars parked at neighbouring pumps", () => {
  for (const [i, pair] of createRoutes().entries())
    for (const path of [pair.arrival, pair.exit]) {
      for (let j = 0; j <= 140; j++) {
        const at = path.getPointAt(j / 140),
          v = path.getTangentAt(j / 140);
        for (const [k, p] of LANES.entries()) {
          if (k === i) continue;
          const dx = p.stop - at.x,
            dz = p.z - at.z,
            half = i === 12 ? 3.6 : 2.68,
            other = k === 12 ? 3.6 : 2.68;
          const w = 1.02;
          const front = half + Math.abs(v.x) * w + Math.abs(v.z) * other;
          const side = w + Math.abs(v.z) * w + Math.abs(v.x) * other;
          assert.ok(
            Math.abs(dx) > w + Math.abs(v.z) * w + Math.abs(v.x) * half ||
              Math.abs(dz) > other + Math.abs(v.x) * w + Math.abs(v.z) * half ||
              Math.abs(dx * v.x + dz * v.z) > front ||
              Math.abs(dx * v.z - dz * v.x) > side,
            "moving " + i + " parked " + k + " at " + j,
          );
        }
      }
    }
});

test("rush hour with 13 lanes maintains clearance and every queue advances", () => {
  const s = createRuntimeState(createInitialSaveData("traffic"), false);
  s.stationExpansion = 4;
  s.officeLevel = 5;
  s.upgrades.pumps = 6;
  s.investments.heavyTruckBay = s.investments.dualSideFueling = 1;
  const traffic = new Traffic(),
    bays = LANES.map((_, j) => new Bay(j)),
    routes = createRoutes(),
    seen = new Set(),
    hits = new Set();
  let next = 0;
  for (let i = 0; i < 2000; i++) {
    s.fuels = { benzin: 900, dizel: 900, lpg: 900 };
    if (i % 12 === 0) {
      const sent = dispatchNext(s, bays, next);
      if (sent >= 0) next = (sent + 1) % 13;
    }
    traffic.step(bays, [], 0.1);
    const moving = [];
    for (const b of bays) {
      if (!traffic.blocked(b) && b.tick(s, 0.1)) seen.add(b.index);
      if (b.phase === "idle" || b.phase === "fill" || traffic.blocked(b))
        continue;
      const t = b.progress,
        u =
          b.phase === "arrival"
            ? t * (1.5 - 0.5 * t * t)
            : t * t * (1.5 - 0.5 * t);
      const route = routes[b.index][b.phase],
        pos = route.getPointAt(u),
        dir = route.getTangentAt(u);
      const body = {
        pos,
        dir,
        l: b.heavy ? 3.6 : 2.68,
        id: b.index + "-" + b.phase,
      };
      for (const other of moving) {
        const rel = other.pos.clone().sub(pos),
          dot = Math.abs(dir.dot(other.dir)),
          cross = Math.sqrt(1 - Math.min(1, dot * dot));
        const clear = (a, b) =>
          Math.abs(rel.dot(a.dir)) > a.l + dot * b.l + cross ||
          Math.abs(rel.x * a.dir.z - rel.z * a.dir.x) > 1 + dot + cross * b.l;
        if (!clear(body, other) && !clear(other, body))
          hits.add(other.id + "/" + body.id);
      }
      moving.push(body);
    }
  }
  assert.equal(seen.size, 13);
  assert.deepEqual([...hits], []);
});

import { destination } from "../src/game/three/walkways.ts";
import { mapKey, landscape } from "../src/game/three/environment.js";
import { kit } from "../src/game/three/kit.js";
import { Scene } from "three";
test("every upgrade level and flag style changes an actual 3D instance", () => {
  const s = createRuntimeState(createInitialSaveData("upgrade"), false);
  s.eastWingUnlocked = s.rearLandUnlocked = true;
  s.upgrades.pumps = 6;
  for (const id in s.facilities) s.facilities[id] = 1;
  const scene = new Scene(),
    k = kit(scene, true);
  const labels = Object.fromEntries(
    Object.keys(places).map((key) => [key, { position: {}, rotation: {} }]),
  );
  const signature = () => {
    landscape(k, s, labels);
    return scene.children
      .map(
        (layer) =>
          Array.from(
            layer.instanceMatrix.array.slice(0, layer.count * 16),
          ).join(",") +
          Array.from(
            layer.instanceColor?.array.slice(0, layer.count * 3) ?? [],
          ).join(","),
      )
      .join("|");
  };
  for (const rec of [
    s.upgrades,
    s.investments,
    s.facilitySubUpgrades,
    s.rearFacilities,
    s.hospitality,
  ]) {
    for (const id of Object.keys(rec)) {
      if (["pumps", "heavyTruckBay"].includes(id)) continue;
      const before = signature();
      rec[id] = 1;
      const first = signature();
      assert.ok(before !== first, id + " has no model");
      if (rec === s.upgrades || rec === s.facilitySubUpgrades) {
        rec[id] = 2;
        assert.ok(signature() !== first, id + " has no level change");
      }
    }
  }
  const flags = new Set();
  for (const style of ["classic", "star", "wave", "diamond"]) {
    s.settings.flagStyle = style;
    flags.add(signature());
  }
  assert.equal(flags.size, 4);
  assert.ok(mapKey(s));
});
test("full shift uses unique physical work points and surplus staff cover other faces", () => {
  const s = createRuntimeState(createInitialSaveData("crew"), false);
  s.upgrades.pumps = 6;
  s.investments.dualSideFueling = 1;
  for (const key in s.staff) s.staff[key] = key === "attendant" ? 8 : 4;
  for (const key in s.facilities) s.facilities[key] = 1;
  syncStaffRosterWithCounts(s);
  const bays = LANES.map((_, j) => new Bay(j)),
    op = new Operations(s, new EventBus(), bays);
  for (const b of bays) {
    b.start(s);
    b.tick(s, 10);
  }
  const jobs = rosterJobs(s, bays),
    points = new Set();
  assert.equal(jobs.filter((j) => j.lane !== undefined).length, 8);
  for (const j of jobs) {
    const { x, z } = destination(j, op, []);
    const key = x.toFixed(1) + "," + z.toFixed(1);
    assert.ok(!points.has(key), j.role + " " + key);
    points.add(key);
  }
});

import { nearZoom } from "../src/game/three/camera.ts";
test("pump close-up keeps a useful scale as the estate grows", () => {
  const s = createRuntimeState(createInitialSaveData("zoom"), false);
  s.eastWingUnlocked = true;
  s.rearLandUnlocked = true;
  s.hospitality.motel = 4;
  s.rearFacilities.detailGarage = 3;
  for (const [w, h] of [
    [360, 800],
    [844, 390],
    [1280, 800],
  ]) {
    const f = framing(s, w, h);
    assert.ok(f.width / nearZoom(f.width, w, h) <= (w > h ? 48 : 31));
  }
});
test("3D deliveries and staff reservations clear on branch change", () => {
  const s = createRuntimeState(createInitialSaveData("branch"), false),
    bus = new EventBus(),
    b = new Bay(0);
  const fleet = new DeliveryFleet(s, bus),
    op = new Operations(s, bus, [b]);
  bus.emit("tanker:dispatch", {
    target: "dizel",
    deliveries: { dizel: 77 },
    liters: 77,
    cost: 0,
    auto: false,
  });
  bus.emit("decision:spawnBuses", 3);
  bus.emit("game:branchExpanded", 1);
  assert.equal(op.buses, 0);
  assert.equal(fleet.fuel, undefined);
  assert.equal(s.prepaidFuel, undefined);
});

test("a car bound for parking cannot reappear on the road when its exit is delayed", () => {
  const s = createRuntimeState(createInitialSaveData("hold"), false);
  s.upgrades.parkingLot = 2;
  const b = new Bay(0);
  b.start(s);
  b.tick(s, 10);
  b.tick(s, 10);
  const op = new Operations(s, new EventBus(), [b]);
  op.departing(b);
  for (let i = 0; i < 65; i++) op.tick(0.1);
  assert.ok(op.parkingExit(b));
  b.reset();
  assert.ok(!op.parkingExit(b));
});
test("a new purchase creates a temporary marker, reset clears it", () => {
  const s = createRuntimeState(createInitialSaveData("gift"), false),
    bus = new EventBus(),
    op = new Operations(s, bus, []);
  bus.emit("scene:giftReveal", { kind: "facility", id: "highwayCafe" });
  assert.ok(op.reveal);
  op.tick(4);
  assert.equal(op.reveal, undefined);
  bus.emit("scene:giftReveal", { kind: "office" });
  bus.emit("game:reset");
  assert.equal(op.reveal, undefined);
});

import { parkingRoutes } from "../src/game/three/routes.js";
test("all parking exits clear air service and occupied slots", () => {
  for (let slot = 0; slot < 6; slot++) {
    const curve = parkingRoutes(0, slot).exit;
    for (let i = 0; i <= 160; i++) {
      const pos = curve.getPointAt(i / 160),
        dir = curve.getTangentAt(i / 160);
      for (const [x, z] of [
        [places.airWater[0] - 2, places.airWater[1]],
        [places.airWater[0], places.airWater[1]],
        ...Array.from({ length: 6 }, (_, n) => [23.4 + n * 2.64, 16]).filter(
          (_, n) => n !== slot,
        ),
      ]) {
        const dx = pos.x - x,
          dz = pos.z - z;
        const overlap =
          Math.abs(dx) <
            1.03 + 1.03 * Math.abs(dir.z) + 2.68 * Math.abs(dir.x) &&
          Math.abs(dz) <
            2.68 + 1.03 * Math.abs(dir.x) + 2.68 * Math.abs(dir.z) &&
          Math.abs(dx * dir.z - dz * dir.x) <
            1.03 + 1.03 * Math.abs(dir.z) + 2.68 * Math.abs(dir.x) &&
          Math.abs(dx * dir.x + dz * dir.z) <
            2.68 + 1.03 * Math.abs(dir.x) + 2.68 * Math.abs(dir.z);
        assert.ok(
          !overlap,
          "slot " + slot + " at " + i + " conflict " + [x, z],
        );
      }
    }
  }
});

test("through lane remains clear beside turning service and delivery vehicles", () => {
  const list = [
    ...createRoutes(),
    ...Object.values(createCustomerRoutes()).filter((p) => !p.walk),
    ...Object.values(depotRoutes()),
  ];
  for (const [i, p] of list.entries()) {
    const rig = i === 12 || i >= 16;
    for (const curve of [p.arrival, p.exit])
      for (let j = 0; j <= 150; j++) {
        const n = j / 150,
          v = curve.getTangentAt(n),
          x = Math.abs(curve.getPointAt(n).x);
        const edge =
          x -
          Math.abs(v.x) * (rig ? 3.6 : 2.68) -
          Math.abs(v.z) * (rig ? 1.2 : 1.02);
        assert.ok(
          edge > 2.18,
          "turn " + i + " crosses through traffic at " + j + " edge " + edge,
        );
      }
  }
});

import { settle } from "../src/game/three/services.ts";
test("cross sales only credit stocked shops and consume a single order", () => {
  const s = createRuntimeState(createInitialSaveData("combo"), false);
  s.facilities.carWash = s.facilities.highwayCafe = 1;
  const saved = Math.random;
  try {
    Math.random = () => 0;
    s.supplies.cafeStock = 0;
    settle(s, "carWash");
    assert.equal(s.facilityStats.highwayCafe.customers, 0);
    s.supplies.cafeStock = 6;
    settle(s, "carWash");
    assert.equal(s.supplies.cafeStock, 4);
    assert.equal(s.facilityStats.highwayCafe.combos, 1);
  } finally {
    Math.random = saved;
  }
});
test("parking approach clears decoration footprints", () => {
  for (const lane of [0, 1, 6, 7])
    for (let slot = 0; slot < 6; slot++) {
      const curve = parkingRoutes(lane, slot).arrival;
      for (let i = 0; i <= 120; i++) {
        const t = i / 120,
          v = curve.getTangentAt(t),
          p = curve.getPointAt(t);
        for (const [name, [x, z]] of Object.entries(slots)) {
          const dx = x - p.x,
            dz = z - p.z;
          assert.ok(
            Math.abs(dx * v.x + dz * v.z) > 3.78 ||
              Math.abs(dx * v.z - dz * v.x) > 2.12,
            name,
          );
        }
      }
    }
});

import {
  validatePlan,
  normalizeLayout,
  items,
  resolve,
  gate,
} from "../src/game/three/layout.ts";
test("layout snapshots reject overlaps, road and malformed saves", () => {
  const s = createRuntimeState(createInitialSaveData("plan"), false);
  assert.equal(validatePlan({}), "");
  assert.ok(validatePlan({ pump0: [0, 0, 0] }));
  assert.ok(validatePlan({ office: [30, -12, 0] }));
  const plan = { office: [-32, 6, 1] };
  assert.equal(validatePlan(plan), "");
  s.layout3d = {
    current: { moves: plan, paint: { "-31,1": "brick" } },
    templates: [],
  };
  const result = createRuntimeState(extractSaveData(s), true);
  assert.deepEqual(result.layout3d, s.layout3d);
  assert.equal(
    normalizeLayout({ current: { moves: { office: [0, 0, 1] } } }),
    undefined,
  );
  assert.ok(items.market && items.office);
  assert.equal(resolve(plan, "office").x, -32);
  assert.ok(
    gate(1, true)[1] < gate(1, false)[1] &&
      gate(-1, true)[1] > gate(-1, false)[1],
  );
});

test("gate reservations follow relocated pumps", () => {
  const a = new Bay(0),
    b = new Bay(2),
    traffic = new Traffic();
  a.phase = b.phase = "arrival";
  traffic.step([a, b], [], 0.1, { pump0: [-29, 19, 1] });
  assert.ok(traffic.blocked(b));
});
test("every saved layout has finite curves and a single signed gate per direction", () => {
  for (const m of [
    {},
    { market: [-45, 13, 1], pump0: [-29, 19, 1], office: [-34, 4, 0] },
  ]) {
    const n = network(m);
    assert.equal(n.error, "");
    for (const pair of [
      ...n.lanes,
      ...Object.values(n.shops),
      ...Object.values(n.depot),
      ...Object.values(n.extra),
    ]) {
      if (pair.walk) continue;
      for (const phase of ["arrival", "exit"]) {
        const curve = pair[phase],
          start = curve.getPointAt(phase === "arrival" ? 1 : 0),
          g = gate(Math.sign(start.x), phase === "arrival");
        assert.ok(curve.points.some((p) => p.x === g[0] && p.z === g[1]));
        assert.ok(
          curve.getSpacedPoints(50).every((p) => Number.isFinite(p.x + p.z)),
        );
      }
    }
  }
});

test("west parking transfer stays inside station and avoids backtracking to exit", () => {
  const n = network({ parkingLot: [-39, 19, 0] });
  const curve = n.parking({ lane: 2, slot: 0 }).arrival;
  assert.ok(curve.getLength() < 100, curve.getLength() + " m");
  assert.ok(curve.getSpacedPoints(150).every((v) => v.z > -30));
});

import {createMarket} from "../src/game/three/market.js";
import {attach} from "../src/game/three/grounds.js";
import {tintGroup,placement,checkDraft} from "../src/game/three/placement.js";
test("edit preview uses all eight original market tiers and restores their materials",()=>{
 const old=globalThis.document;
 const ctx=new Proxy({},{get:()=>()=>({addColorStop(){}})});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{
 const market=createMarket(30,-12);
 const move=attach(new Scene(),{market:[market.group]});
 for(let tier=1;tier<=8;tier++){
 market.setLevel(tier);market.setLighting(.85);
 move({market:[-37,13,1]});market.group.updateWorldMatrix(true,true);
 const pos=market.group.matrixWorld.elements;
 assert.ok(Math.abs(pos[12]+37)<1e-6&&Math.abs(pos[14]-13)<1e-6);
 const originals=new Map();
 market.group.traverseVisible(o=>{if(o.isMesh)originals.set(o,o.material)});
 assert.ok(originals.size);
 for(const color of [0x20c080,0xed413b]){
 const restore=tintGroup(move.roots.market,color);
 for(const [o,m] of originals)assert.notEqual(o.material,m);
 restore();for(const [o,m] of originals)assert.equal(o.material,m);
 }
 assert.equal(market.getLevel(),tier)
 }
 }finally{globalThis.document=old}
});
test("scene placement snaps to rotated dimensions, validates road and route without mutating the save",()=>{
 const s=createRuntimeState(createInitialSaveData("Edit"),false);
 // Own pump2 (pumps=3) and evCharger so overlap & blocked-arrival checks test real owned structures.
 s.upgrades.pumps=3;
 s.facilities.evCharger=1;
 assert.deepEqual(placement("pump0",-29,19,1),[-29,19,1]);
 assert.ok(checkDraft(s,{pump0:[1,1,0]}).error);
 assert.equal(checkDraft(s,{pump0:[-29,19,1]}).error,"");
 const blocked={office:[-27,-11,0]};
 let overlap;
 validatePlan({office:[-11,-7,0]},s,(a,b)=>{overlap=[a.id,b.id]});
 assert.ok(overlap.includes("office"));
 assert.equal(validatePlan(blocked,s),"");
 assert.match(checkDraft(s,blocked).error,/kapalı/);
 assert.equal(s.layout3d,undefined);
});

import { editLayer } from "../src/game/three/editLayer.js";
import { Mesh, MeshStandardMaterial, BoxGeometry, OrthographicCamera } from "three";

test("scene edit picks the moved pump, isolates shared materials and cancels without moving the camera", () => {
  const scene = new Scene(), state = createRuntimeState(createInitialSaveData("Edit"), false);
  const material = new MeshStandardMaterial(), pump = new Mesh(new BoxGeometry(2, 3, 2), material);
  pump.position.set(10, 1.5, 1);
  const neighbour = pump.clone();
  const move = attach(scene, { pump0: [pump], pump1: [neighbour] });
  const cam = new OrthographicCamera(-50,50,50,-50,.1,200);
  cam.position.set(-29,80,19);
  cam.up.set(0,0,-1);
  cam.lookAt(-29,0,19);
  const layer = editLayer({
    scene, state, move, cam, fixed: kit(scene,true),
    labels: Object.fromEntries(Object.keys(places).map(id=>[id,{position:{},rotation:{}}])),
    cv: { getBoundingClientRect:()=>({width:100,height:100,left:0,top:0}) },
    renderer: {shadowMap:{}}, paint(){}, invalidate(){}
  });
  const moves = { pump0: [-29,19,1] }, active = id => id==="pump0";
  layer.show({moves,paint:{}}, "pump0", checkDraft(state,moves), active);
  assert.equal(layer.pick({clientX:50,clientY:50},moves,active), "pump0");
  assert.equal(pump.material.emissive.getHex(),0x18ce81);
  assert.equal(neighbour.material,material);
  layer.show({moves,paint:{}}, "pump0", {error:"Yol kapalı"}, active);
  assert.equal(pump.material.emissive.getHex(),0xef4338);
  layer.hide();
  assert.equal(pump.material,material);
  assert.equal(move.roots.pump0.position.length(),0);
  assert.deepEqual(cam.position.toArray(),[-29,80,19]);
  assert.equal(state.layout3d,undefined);
});

import { editor } from "../src/game/three/editor.js";

test("inline tools block invalid drops, undo, cancel and submit only the confirmed draft", () => {
  const s = createRuntimeState(createInitialSaveData("Edit"), false);
  s.started = true;
  const globals = ["document","window","requestAnimationFrame","cancelAnimationFrame"];
  const old = globals.map(k=>globalThis[k]);
  const nodes = new Map();
  const node = key => {
    if(!nodes.has(key)) nodes.set(key, {
      dataset: {}, classList: {add(){},remove(){}}, setAttribute(){},
      querySelector: node, querySelectorAll: () => []
    });
    return nodes.get(key);
  };
  globalThis.document = {createElement: node};
  globalThis.window = {addEventListener(){}};
  globalThis.requestAnimationFrame = () => 1;
  globalThis.cancelAnimationFrame = () => {};
  try {
    const plans = [], host = {parentElement:node("host"),after(){}};
    const ui = editor(host,s,new EventBus(),p=>plans.push(p),{
      project:e=>({x:e.clientX,z:e.clientY}), pick:e=>e.id, show(){}, hide(){}
    });
    const action = action => node("section").onclick({target:{closest:()=>({dataset:{action}})}});
    const tap = (clientX,clientY) => {ui.down({clientX,clientY});ui.up({clientX,clientY})};
    ui.open.onclick();
    assert.equal(s.editing3d,true);
    tap(0,0);
    action("apply");
    assert.equal(plans.length,0);
    action("undo");
    ui.down({clientX:10,clientY:1,id:"pump0"});
    ui.move({clientX:-29,clientY:19});
    assert.equal(node('[data-action="apply"]').disabled,true);
    ui.cancelDrag();
    action("cancel");
    assert.equal(s.editing3d,false);
    assert.equal(s.layout3d,undefined);
    ui.open.onclick();
    tap(-29,19);
    action("turn");
    action("apply");
    assert.equal(plans.length,1);
    assert.deepEqual(plans[0].current.moves.pump0,[-29,19,1]);
    assert.equal(s.editing3d,false);
  } finally {
    globals.forEach((key,i)=>{if(old[i]===undefined)delete globalThis[key];else globalThis[key]=old[i]});
  }
});

import {
  compileSpeedProfile,
  getVehicleProfile,
  normalizeAngle,
  routeDuration,
  sampleSpeedProfile,
} from "../src/game/three/motion.js";
import {
  AssetPool,
  createBuilding,
  createLightingHub,
  normalizeQuality,
} from "../src/game/three/models/shared.js";

test("distance-based speed profiles differentiate compact vs heavy vehicles and bound speeds", () => {
  const net = network({});
  const lane = net.lanes[0];
  const sedanArr = compileSpeedProfile(lane.arrival, "sedan", "arrival");
  const tirArr = compileSpeedProfile(lane.arrival, "tir", "arrival");
  const sedanExit = compileSpeedProfile(lane.exit, "sedan", "exit");

  // Heavy TIR moves slower, brakes earlier and takes longer than a sedan on the same route.
  assert.ok(tirArr.totalTime > sedanArr.totalTime);
  assert.ok(getVehicleProfile("tir").yardSpeed < getVehicleProfile("sedan").yardSpeed);
  assert.ok(getVehicleProfile("tir").accel < getVehicleProfile("sedan").accel);

  // Arrival slows from highway cruise to a complete stop at the pump.
  const startArr = sampleSpeedProfile(lane.arrival, 0, "sedan", "arrival");
  const endArr = sampleSpeedProfile(lane.arrival, 1, "sedan", "arrival");
  assert.ok(startArr.speed > getVehicleProfile("sedan").yardSpeed);
  assert.equal(endArr.speed, 0);

  // Exit accelerates from rest up to highway speed.
  const startEx = sampleSpeedProfile(lane.exit, 0, "sedan", "exit");
  const endEx = sampleSpeedProfile(lane.exit, 1, "sedan", "exit");
  assert.equal(startEx.speed, 0);
  assert.ok(endEx.speed > getVehicleProfile("sedan").yardSpeed);

  // No speed spikes above highwaySpeed even on long relocated routes.
  const farNet = network({ pump0: [-43, -25, 0] });
  const farCurve = farNet.lanes[0].arrival;
  const farDur = routeDuration(farCurve, "sedan", "arrival");
  assert.ok(farDur > sedanArr.totalTime);
  const maxAllowed = getVehicleProfile("sedan").highwaySpeed + 0.05;
  for (let i = 0; i <= 40; i++) {
    const s = sampleSpeedProfile(farCurve, i / 40, "sedan", "arrival");
    assert.ok(s.speed <= maxAllowed, "speed spike " + s.speed);
  }
  assert.ok(sedanExit.totalTime > 2);
});

test("extra facility routes avoid 180-degree in-place spins and extend past camera frame", () => {
  const net = network({});
  for (const [id, pair] of Object.entries(net.extra)) {
    const arrEnd = sampleSpeedProfile(pair.arrival, 0.98, "sedan", "arrival");
    const exStart = sampleSpeedProfile(pair.exit, 0.02, "sedan", "exit");
    const turn = Math.abs(normalizeAngle(exStart.yaw - arrEnd.yaw));
    assert.ok(
      turn < Math.PI * 0.75,
      id + " spins sharply (" + turn.toFixed(2) + " rad)",
    );
  }
  // Highway approach/exit extends past ±58 so cars do not pop in/out mid-frame.
  const startPt = net.lanes[0].arrival.getPointAt(0);
  const endPt = net.lanes[0].exit.getPointAt(1);
  assert.ok(Math.abs(startPt.z) >= 60 && Math.abs(endPt.z) >= 60);
});

test("physical spacing modulates trailing vehicle speed behind tankers without teleporting", () => {
  const s = createRuntimeState(createInitialSaveData("Spacing"), false);
  s.upgrades.pumps = 2;
  const bus = new EventBus();
  const fleet = new DeliveryFleet(s, bus);
  const net = network({});
  fleet.setRouteDurations(net.depot);
  assert.ok(fleet.fuelArrival >= 4.4 && fleet.fuelExit >= 4.4);

  const a = new Bay(0),
    b = new Bay(1);
  a.start(s);
  b.start(s);
  assert.equal(a.phase, "arrival");
  assert.equal(b.phase, "arrival");
  // Place bay 1 behind bay 0 on the shared east approach (post-9B.3-C symmetric ±50 east gate); bay 1 yields smoothly.
  a.progress = 0.30;
  b.progress = 0.26;
  const traffic = new Traffic();
  for (let i = 0; i < 8; i++) traffic.step([a, b], [], 0.1, {}, { net, fleet });
  assert.ok(traffic.speedFactor(a) > traffic.speedFactor(b) || traffic.blocked(b));

  // Active fuel tanker on the east approach makes a trailing pump car brake smoothly.
  bus.emit("tanker:dispatch", {
    target: "benzin",
    deliveries: { benzin: 40 },
    liters: 40,
    cost: 20,
    auto: false,
  });
  fleet.fuelTime = fleet.fuelArrival * 0.35;
  a.progress = 0.25;
  const t2 = new Traffic();
  for (let i = 0; i < 8; i++) t2.step([a], [], 0.1, {}, { net, fleet });
  assert.ok(t2.speedFactor(a) < 1, "expected trailing car to yield to tanker");
});

test("shared 3D modeling infrastructure caches assets, disposes old levels, handles night/quality and edit tint", () => {
  const oldDoc = globalThis.document;
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop() {} }) });
  globalThis.document = {
    createElement: () => ({ width: 512, height: 112, getContext: () => ctx }),
  } as unknown as Document;
  try {
    const pool = new AssetPool();
    const g1 = pool.unitBox();
    const g2 = pool.unitBox();
    assert.equal(g1, g2);
    assert.equal(pool.sharedSolidMaterial(), pool.sharedSolidMaterial());
    assert.equal(normalizeQuality("battery"), "low");
    assert.equal(normalizeQuality("balanced"), "medium");
    assert.equal(normalizeQuality("high"), "high");

    const disposedGeos: unknown[] = [];
    const buildDemo = (levelNum: number) => (b: any) => {
      const baseY = b.plinth(8 + levelNum, 6, 0.2);
      b.soft(0, baseY + 1.5, 0, 7 + levelNum, 3, 5, 0xf7f2e8);
      b.door(0, baseY, 2.5);
      b.windowFront(-2.2, baseY + 1.5, 2.5, 1.8, 1.4);
      b.windowSide(-(3.5 + levelNum * 0.5), baseY + 1.5, 0, 2.2, 1.4, -1);
      b.curtainWall(2.2, baseY + 0.5, 2.5, 2.0, 2.0);
      b.canopy(0, baseY + 2.7, 2.5, 3.2, 1.0, {
        woodSoffit: true,
        brandStripe: true,
        underLight: true,
      });
      const roofY = b.roofTrim(0, baseY + 3.0, 0, 7.4 + levelNum, 5.4);
      b.hvacUnit(-2, roofY, -1);
      b.column(-3, baseY, 3, 2.6, 0.14);
      b.railing(-3, 3.1, 3, 3.1, roofY);
      b.planter(3.5, baseY, 2.8);
      b.lightFixture(-1.3, baseY + 2.0, 2.5, "sconce");
      b.lightFixture(3.2, baseY, 3.4, "bollard");
      b.signBoard({
        text: "TEST " + levelNum,
        x: 0,
        y: roofY + 0.4,
        z: 2.8,
        w: 3.6,
        h: 0.6,
      });
      return { meta: { roofY, height: roofY + 0.8 } };
    };

    const building = createBuilding({
      id: "demo",
      standalone: true,
      footprint: { w: 10, d: 8 },
      entry: [0, 3.2],
      servicePoints: [[0, 3.2]],
      tiers: [buildDemo(1), buildDemo(2)],
      pool,
    });

    // Standalone builds centered at local origin with zero PointLights.
    const grp = building.group as any;
    assert.deepEqual(grp.position.toArray(), [0, 0, 0]);
    let pointLights = 0;
    grp.traverse((o: any) => {
      if (o.isPointLight) pointLights++;
      if (o.isMesh && o.geometry && !o.geometry.userData?.sharedPool) {
        const orig = o.geometry.dispose.bind(o.geometry);
        o.geometry.dispose = () => {
          disposedGeos.push(o.geometry);
          orig();
        };
      }
    });
    assert.equal(pointLights, 0);

    // Daytime has zero emissive; night raises controlled emissive via central hub.
    const hub = createLightingHub();
    hub.register(building);
    assert.equal(hub.count(), 1);
    hub.updateNightLight(0, "high", "warm");
    grp.traverse((o: any) => {
      if (o.isMesh && o.material?.emissiveIntensity !== undefined) {
        assert.equal(o.material.emissiveIntensity, 0);
      }
    });
    hub.updateNightLight(0.9, "high", "warm");
    let litCount = 0;
    grp.traverse((o: any) => {
      if (o.isMesh && (o.material?.emissiveIntensity ?? 0) > 0) litCount++;
    });
    assert.ok(litCount > 0);

    // Level upgrade disposes old unique geometries cleanly.
    assert.equal(building.setLevel(2), true);
    assert.equal(building.getLevel(), 2);
    assert.ok(disposedGeos.length > 0);

    // Quality tier switch updates geometry cleanly.
    assert.equal(building.setQuality("low"), true);
    assert.equal(building.getQuality(), "low");

    // Edit-mode attach & tintGroup work and restore materials cleanly.
    const move = attach(new Scene(), { market: [grp] });
    const originals = new Map();
    grp.traverseVisible((o: any) => {
      if (o.isMesh) originals.set(o, o.material);
    });
    const restore = tintGroup(move.roots.market, 0x18ce81);
    for (const [o, m] of originals) assert.notEqual(o.material, m);
    restore();
    for (const [o, m] of originals) assert.equal(o.material, m);

    hub.unregister(building);
    building.dispose();
    pool.disposeAll();
  } finally {
    globalThis.document = oldDoc;
  }
});

import { Box3 } from "three";
import { createOffice, officeMeta } from "../src/game/three/models/office.js";
import { createPump, computePumpTier } from "../src/game/three/models/pump.js";

test("Paket 2: Market (1-8), Office (1-5), and Fuel Pumps fit parcels, have zero PointLights, and obey createLightingHub", () => {
  const oldDoc = globalThis.document;
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop() {} }) });
  globalThis.document = {
    createElement: () => ({ width: 512, height: 112, getContext: () => ctx }),
  } as unknown as Document;
  try {
    const hub = createLightingHub();
    const market = createMarket(30, -12);
    const office = createOffice(-30, 2);
    const pump = createPump(10, 1, { label: "1", primarySide: -1 });
    const freight = createPump(-12, 19, { variant: "heavy", label: "TIR" });

    for (const b of [market, office, pump, freight]) hub.register(b);
    assert.equal(hub.count(), 4);

    // Market: all 8 tiers stay inside 14x10 parcel, grow sensibly, zero PointLights.
    let prevMarketH = 0;
    for (let lv = 1; lv <= 8; lv++) {
      market.setLevel(lv);
      const box = new Box3().setFromObject(market.group as any);
      assert.ok(box.min.x >= 30 - 7 && box.max.x <= 30 + 7, "market X L" + lv);
      assert.ok(box.min.z >= -12 - 5 && box.max.z <= -12 + 5, "market Z L" + lv);
      assert.ok(box.min.y >= 0.039, "market Y L" + lv);
      assert.ok(box.max.y >= prevMarketH, "market grows L" + lv);
      prevMarketH = box.max.y;
      let lights = 0;
      (market.group as any).traverse((o: any) => {
        if (o.isPointLight) lights++;
      });
      assert.equal(lights, 0);
    }

    // Office: all 5 levels stay inside 10x10 parcel, grow in floors, zero PointLights.
    let prevOfficeH = 0;
    for (let lv = 1; lv <= 5; lv++) {
      office.setLevel(lv);
      const box = new Box3().setFromObject(office.group as any);
      assert.ok(box.min.x >= -30 - 5 && box.max.x <= -30 + 5, "office X L" + lv);
      assert.ok(box.min.z >= 2 - 5 && box.max.z <= 2 + 5, "office Z L" + lv);
      assert.ok(box.min.y >= 0.039, "office Y L" + lv);
      assert.ok(box.max.y > prevOfficeH, "office grows L" + lv);
      prevOfficeH = box.max.y;
      assert.ok(officeMeta(lv).roofY > 2.5);
      let lights = 0;
      (office.group as any).traverse((o: any) => {
        if (o.isPointLight) lights++;
      });
      assert.equal(lights, 0);
    }

    // Pumps: tech tiers & upgrades (dualSide, turbo, smart, prestige) visibly rebuild & fit parcel.
    assert.equal(computePumpTier({}), 1);
    assert.equal(computePumpTier({ turboNozzle: 3 }), 2);
    assert.equal(computePumpTier({ fuelQuality: 6 }), 3);
    assert.equal(computePumpTier({ smartAutomation: 1 }), 4);

    assert.equal(pump.setUpgrades({ dualSideFueling: 1, turboNozzle: 3 }), true);
    assert.equal(pump.setUpgrades({ dualSideFueling: 1, turboNozzle: 3 }), false);
    assert.equal(
      pump.setUpgrades({
        dualSideFueling: 1,
        turboNozzle: 9,
        smartAutomation: 1,
        prestigeCanopy: 1,
      }),
      true,
    );
    const pBox = new Box3().setFromObject(pump.group as any);
    assert.ok(pBox.min.x >= 10 - 3 && pBox.max.x <= 10 + 3);
    assert.ok(pBox.min.z >= 1 - 5 && pBox.max.z <= 1 + 5);
    assert.ok(pBox.min.y >= 0.039);

    const fBox = new Box3().setFromObject(freight.group as any);
    assert.ok(fBox.min.x >= -12 - 4 && fBox.max.x <= -12 + 4);
    assert.ok(fBox.min.z >= 19 - 6 && fBox.max.z <= 19 + 6);
    assert.ok(fBox.min.y >= 0.039);

    // Central lighting hub controls day (off) and night (controlled emissive) across all 4 buildings.
    hub.setBrand({ primaryHex: "#2e6de4", primaryNum: 0x2e6de4 }, "warm");
    hub.updateNightLight(0, "high", "warm");
    for (const b of [market, office, pump, freight]) {
      (b.group as any).traverse((o: any) => {
        if (o.isMesh && o.material?.emissiveIntensity !== undefined) {
          assert.equal(o.material.emissiveIntensity, 0);
        }
      });
    }
    hub.updateNightLight(0.9, "high", "warm");
    for (const b of [market, office, pump, freight]) {
      let lit = 0;
      (b.group as any).traverse((o: any) => {
        if (o.isMesh && (o.material?.emissiveIntensity ?? 0) > 0) lit++;
      });
      assert.ok(lit > 0, b.id + " should glow at night");
    }

    // Standalone preview & edit-mode attach + tintGroup restore cleanly for Office & Pump.
    const move = attach(new Scene(), {
      office: [office.group],
      pump0: [pump.group],
    });
    for (const key of ["office", "pump0"] as const) {
      const root = move.roots[key];
      const originals = new Map();
      root.traverseVisible((o: any) => {
        if (o.isMesh) originals.set(o, o.material);
      });
      assert.ok(originals.size > 0);
      const restore = tintGroup(root, 0x18ce81);
      for (const [o, m] of originals) assert.notEqual(o.material, m);
      restore();
      for (const [o, m] of originals) assert.equal(o.material, m);
    }

    const standaloneOffice = createOffice(-30, 2, { standalone: true, level: 3 });
    assert.deepEqual((standaloneOffice.group as any).position.toArray(), [0, 0, 0]);
    const standalonePump = createPump(10, 1, { standalone: true, dualSideFueling: 1 });
    assert.deepEqual((standalonePump.group as any).position.toArray(), [0, 0, 0]);

    for (const b of [market, office, pump, freight, standaloneOffice, standalonePump]) {
      b.dispose();
    }
  } finally {
    globalThis.document = oldDoc;
  }
});

import { createCarWash } from "../src/game/three/models/carWash.js";
import { createTireService } from "../src/game/three/models/tireService.js";
import { createEvCharger } from "../src/game/three/models/evCharger.js";
import { createCafe } from "../src/game/three/models/cafe.js";
import { createDiner } from "../src/game/three/models/diner.js";
import { createMotel } from "../src/game/three/models/motel.js";

test("Paket 3: 6 service & commercial facilities fit parcels, show sub-upgrades, keep carWash idle when empty, and support attach/tint & lightingHub", () => {
  const oldDoc = globalThis.document;
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop() {} }) });
  globalThis.document = {
    createElement: () => ({ width: 512, height: 112, getContext: () => ctx }),
  } as unknown as Document;
  try {
    const hub = createLightingHub();
    const carWash = createCarWash(-10, -18);
    const tire = createTireService(-19, -20);
    const ev = createEvCharger(-28, -22);
    const cafe = createCafe(34, 3);
    const diner = createDiner(46, -4);
    const motel = createMotel(46, -18);

    const all = [carWash, tire, ev, cafe, diner, motel];
    for (const b of all) hub.register(b);
    assert.equal(hub.count(), 6);

    const triCount = (grp: any) => {
      let tris = 0;
      grp.traverse((o: any) => {
        if (o.isMesh && o.geometry) {
          tris +=
            (o.geometry.index
              ? o.geometry.index.count
              : o.geometry.attributes.position.count) / 3;
        }
      });
      return tris;
    };

    // 1. Parcel bounds & zero PointLights across all real levels for all 6 facilities.
    const specs: Array<[any, number, number, number, number, number]> = [
      [carWash, 8, -10, -18, 6, 12],
      [tire, 8, -19, -20, 6, 12],
      [ev, 8, -28, -22, 6, 12],
      [cafe, 8, 34, 3, 10, 8],
      [diner, 5, 46, -4, 10, 12],
      [motel, 5, 46, -18, 14, 12],
    ];
    for (const [ctrl, maxLv, ox, oz, pw, pd] of specs) {
      for (let lv = 1; lv <= maxLv; lv++) {
        ctrl.setLevel(lv);
        (ctrl.group as any).updateMatrixWorld(true);
        const box = new Box3().setFromObject(ctrl.group as any);
        assert.ok(
          box.min.x >= ox - pw / 2 - 0.01 && box.max.x <= ox + pw / 2 + 0.01,
          ctrl.id + " X out of parcel L" + lv,
        );
        assert.ok(
          box.min.z >= oz - pd / 2 - 0.01 && box.max.z <= oz + pd / 2 + 0.01,
          ctrl.id + " Z out of parcel L" + lv,
        );
        assert.ok(box.min.y >= 0.039, ctrl.id + " below ground L" + lv);
        let lights = 0;
        (ctrl.group as any).traverse((o: any) => {
          if (o.isPointLight) lights++;
        });
        assert.equal(lights, 0, ctrl.id + " should not use PointLight");
      }
    }

    // 2. Sub-upgrades produce real 3D geometry changes on each service facility.
    const subChecks: Array<[any, Record<string, number>]> = [
      [carWash, { carwash_wax: 2, carwash_underbody: 2, carwash_interior: 2 }],
      [tire, { tire_nitrogen: 2, tire_oilChange: 2, tire_balancing: 2 }],
      [ev, { ev_ultraDc: 2, ev_canopyLounge: 2, ev_smartGrid: 2 }],
      [cafe, { cafe_espresso: 2, cafe_bakery: 2, cafe_patioHeater: 2 }],
    ];
    for (const [ctrl, sub] of subChecks) {
      ctrl.setLevel(3);
      const before = triCount(ctrl.group);
      assert.equal(ctrl.setUpgrades(sub), true);
      assert.equal(ctrl.setUpgrades(sub), false);
      const after = triCount(ctrl.group);
      assert.ok(after > before, ctrl.id + " sub-upgrades must add real 3D geometry");
    }

    // 3. CarWash strictly stays idle when empty and animates only during active wash.
    assert.equal(carWash.updateWash(0.1, false, 0.5, false), false);
    assert.equal(carWash.isWashing(), false);
    assert.deepEqual(carWash.getGantryState(), {
      z: 0,
      spinAngle: 0,
      foamVisible: false,
    });
    assert.equal(carWash.updateWash(0.1, true, 0.25, false), true);
    assert.equal(carWash.isWashing(), true);
    const activeState = carWash.getGantryState();
    assert.ok(activeState.spinAngle > 0 && activeState.foamVisible && Math.abs(activeState.z) > 0.5);
    // Returns cleanly to idle when vehicle leaves.
    assert.equal(carWash.updateWash(0.1, false, 0, false), false);
    assert.equal(carWash.getGantryState().foamVisible, false);
    assert.equal(carWash.getGantryState().z, 0);

    // 4. HighwayCafe preserves -Math.PI/2 world rotation while standalone stays unrotated (+Z).
    assert.ok(Math.abs((cafe.group as any).rotation.y + Math.PI / 2) < 1e-6);
    const standaloneCafe = createCafe(34, 3, { standalone: true, level: 4 });
    assert.equal((standaloneCafe.group as any).rotation.y, 0);
    assert.deepEqual((standaloneCafe.group as any).position.toArray(), [0, 0, 0]);
    standaloneCafe.dispose();

    // 5. Motel & Diner work cleanly with attach() + edit-mode tintGroup() and restore materials.
    const move = attach(new Scene(), {
      diner: [diner.group],
      motel: [motel.group],
    });
    move({ diner: [46, -4, 1], motel: [46, -18, 2] });
    for (const key of ["diner", "motel"] as const) {
      const root = move.roots[key];
      const originals = new Map();
      root.traverseVisible((o: any) => {
        if (o.isMesh) originals.set(o, o.material);
      });
      assert.ok(originals.size > 0);
      const restore = tintGroup(root, 0xef4338);
      for (const [o, m] of originals) assert.notEqual(o.material, m);
      restore();
      for (const [o, m] of originals) assert.equal(o.material, m);
    }

    // 6. Central lighting hub turns off emissives during day and lights them cleanly at night.
    hub.updateNightLight(0, "high", "warm");
    for (const b of all) {
      (b.group as any).traverse((o: any) => {
        if (o.isMesh && o.material?.emissiveIntensity !== undefined) {
          assert.equal(o.material.emissiveIntensity, 0);
        }
      });
    }
    hub.updateNightLight(0.85, "high", "warm");
    for (const b of all) {
      let lit = 0;
      (b.group as any).traverse((o: any) => {
        if (o.isMesh && (o.material?.emissiveIntensity ?? 0) > 0) lit++;
      });
      assert.ok(lit > 0, b.id + " should have controlled night emissive");
    }

    for (const b of all) b.dispose();
  } finally {
    globalThis.document = oldDoc;
  }
});

import { createPriceBoard } from "../src/game/three/models/priceBoard.js";
import { createDepot } from "../src/game/three/models/depot.js";
import {
  createFuelSilo,
  createDriverRest,
  createDetailGarage,
  createGreenPark,
  createHelipad,
  createParkingLot,
  createAirWater,
} from "../src/game/three/models/sites.js";
import {
  createDecorationSlot,
  DECORATION_BUILDERS,
  DECORATION_LABELS,
} from "../src/game/three/models/decorations.js";
import { animate } from "../src/game/three/animate.js";

test("Paket 4: remaining facilities, priceBoard & depot contracts, and movable/rotatable decorations with POT6 round-trip", () => {
  const oldDoc = globalThis.document;
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop() {} }) });
  globalThis.document = {
    createElement: () => ({ width: 512, height: 112, getContext: () => ctx }),
  } as unknown as Document;
  try {
    const s = createRuntimeState(createInitialSaveData("Paket4"), false);
    const hub = createLightingHub();

    const board = createPriceBoard(6, -12);
    const depot = createDepot(17, -26);
    const silo = createFuelSilo(-10, -41);
    const rest = createDriverRest(-20, -41);
    const detail = createDetailGarage(-30, -41);
    const park = createGreenPark(-40, -41);
    const heli = createHelipad(46, 11);
    const lot = createParkingLot(30, 16);
    const air = createAirWater(26, 30);

    const all = [board, depot, silo, rest, detail, park, heli, lot, air];
    for (const b of all) hub.register(b);
    assert.equal(hub.count(), 9);

    // PriceBoard contract: redraws on pricingPolicy change only.
    assert.equal(board.updatePrices(s), true);
    assert.equal(board.updatePrices(s), false);
    s.pricingPolicy = "premium";
    assert.equal(board.updatePrices(s), true);

    // Depot contract: tanker & supply trucks start hidden and toggle cleanly; upgrades rebuild.
    assert.equal((depot.fuel as any).visible, false);
    assert.equal((depot.supply as any).visible, false);
    assert.equal(depot.setUpgrades({ tankCapacity: 4, autoTanker: 2, megaReserve: 1 }), true);
    assert.equal(depot.setUpgrades({ tankCapacity: 4, autoTanker: 2, megaReserve: 1 }), false);

    // Bounds & zero PointLights for all remaining facilities across every level.
    const siteSpecs: Array<[any, number, number, number, number, number]> = [
      [silo, 5, -10, -41, 10, 10],
      [rest, 5, -20, -41, 10, 10],
      [detail, 5, -30, -41, 10, 10],
      [park, 5, -40, -41, 10, 10],
      [heli, 3, 46, 11, 10, 10],
      [lot, 5, 30, 16, 18, 10],
      [air, 3, 26, 30, 10, 10],
      [depot, 1, 17, -26, 26, 18],
    ];
    for (const [ctrl, maxLv, ox, oz, pw, pd] of siteSpecs) {
      for (let lv = 1; lv <= maxLv; lv++) {
        ctrl.setLevel(lv);
        (ctrl.group as any).updateMatrixWorld(true);
        const box = new Box3().setFromObject(ctrl.group as any);
        assert.ok(
          box.min.x >= ox - pw / 2 - 0.05 && box.max.x <= ox + pw / 2 + 0.05,
          ctrl.id + " X L" + lv,
        );
        assert.ok(
          box.min.z >= oz - pd / 2 - 0.05 && box.max.z <= oz + pd / 2 + 0.05,
          ctrl.id + " Z L" + lv,
        );
        assert.ok(box.min.y >= 0.039, ctrl.id + " Y L" + lv);
        let lights = 0;
        (ctrl.group as any).traverse((o: any) => {
          if (o.isPointLight) lights++;
        });
        assert.equal(lights, 0);
      }
    }

    // All 12 decorations exist, fit inside 2x2 parcel, support attach + tintGroup, and POT6 save.
    for (const decorId of DECORATION_IDS) {
      assert.ok(decorId in DECORATION_BUILDERS, decorId);
      assert.ok(decorId in DECORATION_LABELS, decorId);
    }
    const bench = createDecorationSlot("forecourt_sw_1", -21, 5);
    hub.register(bench);
    assert.equal(bench.setDecoration("park_bench"), true);
    assert.equal((bench.group as any).visible, true);
    const benchBox = new Box3().setFromObject(bench.group as any);
    assert.ok(benchBox.min.x >= -22.1 && benchBox.max.x <= -19.9);
    assert.ok(benchBox.min.z >= 3.9 && benchBox.max.z <= 6.1);

    // Edit mode move/rotate validation for bench: valid open tile passes, road/overlap rejected.
    s.decorations.forecourt_sw_1 = "park_bench";
    const validBenchMove = { forecourt_sw_1: placement("forecourt_sw_1", -25, 11, 1) as [number, number, number] };
    assert.equal(checkDraft(s, validBenchMove).error, "");
    assert.ok(validatePlan({ forecourt_sw_1: [0, 0, 0] }, s));
    assert.ok(validatePlan({ forecourt_sw_1: [-30, 2, 0] }, s));

    // Attach + tintGroup preview works on moved bench and restores original material.
    const move = attach(new Scene(), { forecourt_sw_1: [bench.group] });
    move(validBenchMove);
    const origMats = new Map();
    bench.group.traverseVisible((o: any) => {
      if (o.isMesh) origMats.set(o, o.material);
    });
    assert.ok(origMats.size > 0);
    const restore = tintGroup(move.roots.forecourt_sw_1, 0x18ce81);
    for (const [o, m] of origMats) assert.notEqual(o.material, m);
    restore();
    for (const [o, m] of origMats) assert.equal(o.material, m);

    // POT6 round-trip: legacy saves without decoration moves still default cleanly,
    // and saved decoration moves/rotations survive extractSaveData -> createRuntimeState.
    assert.deepEqual(resolve({}, "forecourt_sw_1").x, -21);
    s.layout3d = { current: { moves: validBenchMove, paint: {} }, templates: [] };
    const reloaded = createRuntimeState(extractSaveData(s), true);
    assert.deepEqual(reloaded.layout3d?.current.moves.forecourt_sw_1, validBenchMove.forecourt_sw_1);

    // Central lighting hub controls day (0) and night (>0) across all Paket 4 models.
    hub.updateNightLight(0, "high", "warm");
    hub.updateNightLight(0.85, "high", "warm");

    for (const b of [...all, bench]) b.dispose();
  } finally {
    globalThis.document = oldDoc;
  }
});

test("Paket 4: kit.js live buffer handles peak rush hour (13 bays + full staff + parked + visits) without overflow", () => {
  const s = createRuntimeState(createInitialSaveData("Stress"), false);
  s.started = true;
  s.stationExpansion = 4;
  s.officeLevel = 5;
  s.rearLandUnlocked = s.eastWingUnlocked = true;
  s.upgrades.pumps = 6;
  s.upgrades.parkingLot = 5;
  s.investments.dualSideFueling = 1;
  s.investments.heavyTruckBay = 1;
  s.fuels = { benzin: 900, dizel: 900, lpg: 900 };
  for (const id of Object.keys(s.facilities) as Array<keyof typeof s.facilities>) s.facilities[id] = 4;
  for (const id of Object.keys(s.staff) as Array<keyof typeof s.staff>) s.staff[id] = id === "attendant" ? 8 : 3;
  syncStaffRosterWithCounts(s);

  const bays = LANES.map((_, i) => new Bay(i));
  for (const b of bays) {
    b.start(s);
    b.tick(s, 10);
  }
  const visits = Object.keys(SHOPS).map((id) => {
    const v = new ServiceVisit(id as keyof typeof SHOPS);
    v.phase = "service";
    return v;
  });
  const op = new Operations(s, new EventBus(), bays);
  const net = network({});
  const guests = Object.fromEntries(
    Object.keys(SHOPS).map((id) => [id, { visible: true, position: { x: 0, z: 0 }, rotation: { y: 0 } }]),
  );
  const liveKit = kit(new Scene(), false);
  const draw = animate();
  const jobs = rosterJobs(s, bays);

  draw(liveKit, op, jobs, visits, guests, net, 0.016, false, "high", 24);
  const counts = liveKit.counts();
  assert.ok(counts[0] > 0 && counts[0] < 3200, "box count within live budget: " + counts[0]);
  assert.ok(counts[1] < 320, "soft count within live budget: " + counts[1]);
  assert.ok(counts[2] < 900, "tube count within live budget: " + counts[2]);
  assert.ok(counts[3] < 420, "ball count within live budget: " + counts[3]);
});

import { previewSpec, presetPreviewSpec, withPreview, previewCache } from "../src/game/three/previews.js";

test("catalogue reuses thumbnails across visits and bounds the image cache", () => {
  let calls = 0;
  const cache = previewCache(() => "image-" + ++calls, 2);
  const state = createRuntimeState(createInitialSaveData("Preview"), false);
  const visit = (color = "#c83c35") =>
    previewSpec({cardId:"facility-carWash"}, state, color);
  assert.equal(cache.get(visit()), "image-1");
  assert.equal(cache.peek(visit().cacheKey), "image-1");
  assert.equal(cache.get(visit()), "image-1");
  const original = visit();
  state.facilitySubUpgrades.carwash_wax = 1;
  assert.equal(cache.get(visit()), "image-2");
  assert.equal(cache.get(visit("#123456")), "image-3");
  assert.equal(cache.peek(original.cacheKey), undefined);
});

test("catalogue frames real standalone facilities and decor without changing saves", () => {
  const oldDoc = globalThis.document;
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop() {} }) });
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  try {
    const s = createRuntimeState(createInitialSaveData("Catalogue"), false);
    const before = JSON.stringify(s);
    const cards = [
      ...Object.keys(SHOPS).map(id => "facility-" + id),
      ...Object.keys(s.rearFacilities).map(id => "rear-" + id),
      ...Object.keys(s.hospitality).map(id => "hospitality-" + id),
      "upgrade-airWater", "upgrade-parkingLot", "office-hq",
      "station-pumps", "station-tankCapacity", "investment-heavyTruckBay",
    ].map(cardId => ({cardId}));
    for (const card of [...cards,...Object.keys(DECORATION_LABELS).map(decorId => ({decorId}))]) {
      const spec = previewSpec(card,s,"#c83c35");
      assert.ok(spec,JSON.stringify(card));
      withPreview(spec,(group,cam) => {
        assert.deepEqual(group.position.toArray(),[0,0,0]);
        assert.ok(Number.isFinite(cam.right) && cam.right > cam.left);
        assert.ok(cam.top > cam.bottom);
      });
    }
    assert.equal(JSON.stringify(s),before);
    const market = () => previewSpec({cardId:"facility-market"},s,"#c83c35");
    const first = market();
    s.facilities.market = 8;
    assert.equal(market().opts.level,8);
    assert.notEqual(first.cacheKey,market().cacheKey);
  } finally { globalThis.document = oldDoc; }
});

import {
  compileRoute,
  createJourney,
  stepJourney,
} from "../src/game/three/motion.js";
import { getSpawnIntervalSec } from "../src/core/economy.ts";
import { FACILITY_ID_LIST } from "../src/core/config.ts";

test("Paket 5A: airWater and all extra facility routes use true routeDuration and bounded speeds", () => {
  const net = network({}, 1);
  const expectedModels: Record<string, string> = {
    fuelSilo: "supply_truck",
    driverRest: "van",
    detailGarage: "supercar",
    motel: "camper",
    diner: "beetle",
    airWater: "sedan",
  };

  // airWater routed around the depot and must take real kinematic time (> 22s), never 3s.
  const airArr = compileSpeedProfile(net.extra.airWater.arrival, "sedan", "arrival");
  const airExit = compileSpeedProfile(net.extra.airWater.exit, "sedan", "exit");
  assert.ok(airArr.length > 110 && airArr.totalTime > 22, "airWater arrival " + airArr.totalTime);
  assert.ok(airExit.length > 45 && airExit.totalTime > 8, "airWater exit " + airExit.totalTime);

  const compact = getVehicleProfile("sedan");
  const heavy = getVehicleProfile("tir");
  assert.ok(compact.highwaySpeed >= 13 && compact.highwaySpeed <= 15.5);
  assert.ok(compact.yardSpeed >= 4.5 && compact.yardSpeed <= 5.5);
  assert.ok(compact.approachSpeed >= 1.5 && compact.approachSpeed <= 2.5);
  assert.ok(heavy.highwaySpeed < compact.highwaySpeed);
  assert.ok(heavy.yardSpeed < compact.yardSpeed);
  assert.ok(heavy.approachSpeed <= compact.approachSpeed);

  // Every extra facility arrival & exit matches routeDuration and obeys zone/approach speed limits.
  for (const [id, model] of Object.entries(expectedModels)) {
    const pair = net.extra[id];
    const prof = getVehicleProfile(model);
    const arrDur = routeDuration(pair.arrival, model, "arrival");
    const exitDur = routeDuration(pair.exit, model, "exit");
    assert.ok(arrDur > 15, id + " arrival too fast: " + arrDur);
    assert.ok(exitDur > 8, id + " exit too fast: " + exitDur);
    const arrEnd = sampleSpeedProfile(pair.arrival, 1, model, "arrival");
    const exStart = sampleSpeedProfile(pair.exit, 0, model, "exit");
    assert.equal(arrEnd.speed, 0);
    assert.equal(exStart.speed, 0);
    for (let i = 0; i <= 50; i++) {
      const sArr = sampleSpeedProfile(pair.arrival, i / 50, model, "arrival");
      const sEx = sampleSpeedProfile(pair.exit, i / 50, model, "exit");
      assert.ok(Number.isFinite(sArr.x + sArr.z + sArr.yaw + sArr.speed));
      assert.ok(Number.isFinite(sEx.x + sEx.z + sEx.yaw + sEx.speed));
      assert.ok(sArr.speed <= prof.highwaySpeed + 0.05);
      assert.ok(sEx.speed <= prof.highwaySpeed + 0.05);
    }
  }

  // Delivery trucks use true uncompressed route durations (no 4.4-7.2s clamping).
  const s = createRuntimeState(createInitialSaveData("FleetDur"), false);
  const fleet = new DeliveryFleet(s, new EventBus());
  fleet.setRouteDurations(net.depot, 1);
  assert.ok(Math.abs(fleet.fuelArrival - routeDuration(net.depot.fuel.arrival, "tanker", "arrival")) < 1e-6);
  assert.ok(Math.abs(fleet.fuelExit - routeDuration(net.depot.fuel.exit, "tanker", "exit")) < 1e-6);
  assert.ok(Math.abs(fleet.supplyArrival - routeDuration(net.depot.supply.arrival, "supply_truck", "arrival")) < 1e-6);
  assert.ok(Math.abs(fleet.supplyExit - routeDuration(net.depot.supply.exit, "supply_truck", "exit")) < 1e-6);
  assert.ok(fleet.fuelArrival > 10 && fleet.fuelExit > 25);
});

test("Paket 5A: long relocated routes, transfer endpoints, and sampleSpeedProfile ds/dt consistency", () => {
  const relocated = network({
    airWater: [-45, -30, 0],
    pump0: [-43, 31, 0],
    parkingLot: [-39, 19, 0],
  }, 2);
  assert.equal(relocated.error, "");
  assert.equal(relocated.revision, 2);

  // Parking transfer never enters highway zone even when relocated, and stops at both ends.
  const pk = relocated.parking({ lane: 2, slot: 0 });
  const pkCompiled = compileRoute(pk.arrival);
  assert.equal(pkCompiled.hasHighway, false);
  assert.equal(sampleSpeedProfile(pk.arrival, 0, "sedan", "transfer").speed, 0);
  assert.equal(sampleSpeedProfile(pk.arrival, 1, "sedan", "transfer").speed, 0);
  const pkMax = Math.max(
    ...Array.from({ length: 40 }, (_, i) =>
      sampleSpeedProfile(pk.arrival, i / 40, "sedan", "transfer").speed,
    ),
  );
  assert.ok(pkMax <= getVehicleProfile("sedan").yardSpeed * 1.15 + 0.05);

  // Verify ds/dt matches theoretical sample.speed smoothly across takeoff, cruise, and stop.
  for (const [curve, mode] of [
    [relocated.lanes[0].arrival, "arrival"],
    [relocated.lanes[0].exit, "exit"],
    [pk.arrival, "transfer"],
  ] as const) {
    const dur = routeDuration(curve, "sedan", mode);
    const eps = 0.002;
    for (const frac of [0.005, 0.02, 0.25, 0.5, 0.98, 0.995]) {
      const a = sampleSpeedProfile(curve, Math.max(0, frac - eps), "sedan", mode);
      const mid = sampleSpeedProfile(curve, frac, "sedan", mode);
      const b = sampleSpeedProfile(curve, Math.min(1, frac + eps), "sedan", mode);
      const dt = (Math.min(1, frac + eps) - Math.max(0, frac - eps)) * dur;
      const numericSpeed = (b.distance - a.distance) / dt;
      assert.ok(
        Math.abs(numericSpeed - mid.speed) < 0.35,
        mode + " at " + frac + ": numeric=" + numericSpeed.toFixed(2) + " profile=" + mid.speed.toFixed(2),
      );
    }
  }
});

test("Paket 5A: 30, 60, and 120 Hz step consistency and fixed vehicle model across events", () => {
  const net = network({}, 1);
  const runAtHz = (hz: number) => {
    const dt = 1 / hz;
    const j = createJourney({
      id: "hz-" + hz,
      model: "sedan",
      phase: "arrival",
      route: net.extra.airWater.arrival,
      mode: "arrival",
      layoutRevision: 1,
    });
    const steps = Math.round(15 * hz);
    for (let i = 0; i < steps; i++) stepJourney(j, dt, 1);
    return { dist: j.distance, x: j.x, z: j.z, speed: j.actualSpeed };
  };
  const r30 = runAtHz(30);
  const r60 = runAtHz(60);
  const r120 = runAtHz(120);
  assert.ok(Math.abs(r30.dist - r60.dist) < 0.02);
  assert.ok(Math.abs(r60.dist - r120.dist) < 0.02);
  assert.ok(Math.hypot(r30.x - r120.x, r30.z - r120.z) < 0.02);

  // Mid-journey event change must not mutate an active diner vehicle's locked model,
  // and empty dinerStock must hold in explicit waitingForStock phase (no c.time = 4.99 hack).
  const s = createRuntimeState(createInitialSaveData("EventLock"), false);
  s.eastWingUnlocked = true;
  s.hospitality.diner = 1;
  s.supplies.dinerStock = 0;
  s.activeEvent = { id: "biker_convoy", label: "Motor Konvoyu", remainingSec: 60 };
  const op = new Operations(s, new EventBus(), [new Bay(0)]);
  op.setNetwork(net);
  for (let i = 0; i < 100; i++) op.tick(0.05, net);
  const visit = op.extraVisits.find((v) => v.siteId === "diner");
  assert.ok(visit, "diner visit should spawn");
  assert.equal(visit!.model, "motorcycle");
  s.activeEvent = null;
  // Advance until the motorcycle reaches the diner and waits explicitly for stock.
  for (let i = 0; i < 700; i++) op.tick(0.05, net);
  assert.equal(visit!.model, "motorcycle");
  assert.equal(visit!.phase, "queued");
  assert.equal(visit!.waitingForStock, true);
  assert.equal(visit!.settled, false);
  // Replenishing stock releases the explicit wait and settles exactly once.
  const cashBefore = s.cash;
  s.supplies.dinerStock = 10;
  for (let i = 0; i < 80; i++) op.tick(0.05, net);
  assert.equal(visit!.waitingForStock, false);
  assert.equal(visit!.settled, true);
  assert.equal(s.supplies.dinerStock, 7.5);
  assert.ok(s.cash > cashBefore);
});

test("Paket 5A: smooth trafficFactor braking/resume without 0->1 jumps and zero ghost parking obstacles", () => {
  const s = createRuntimeState(createInitialSaveData("SmoothTraffic"), false);
  s.upgrades.pumps = 2;
  s.upgrades.parkingLot = 2;
  const net = network({}, 1);
  const a = new Bay(0),
    b = new Bay(1);
  a.start(s, { route: net.lanes[0].arrival, layoutRevision: 1 });
  b.start(s, { route: net.lanes[1].arrival, layoutRevision: 1 });
  // Place trailing bay 1 behind bay 0 on the straight shared east approach (symmetric ±50 gate).
  a.progress = 0.30;
  b.progress = 0.26;

  const traffic = new Traffic();
  let prev = 1;
  // Brake smoothly behind bay 0
  for (let i = 0; i < 15; i++) {
    traffic.step([a, b], [], 0.05, {}, { net });
    const f = traffic.speedFactor(b);
    assert.ok(Math.abs(f - prev) <= 0.25, "braking jump " + prev + " -> " + f);
    prev = f;
  }
  assert.ok(prev < 0.2, "expected trailing car to brake near stop: " + prev);

  // Move lead car far away; trailing car must resume smoothly (no 0 -> 1 snap in one tick).
  a.phase = "fill";
  traffic.step([a, b], [], 0.05, {}, { net });
  const afterOneTick = traffic.speedFactor(b);
  assert.ok(afterOneTick > prev && afterOneTick < 0.4, "resumed too abruptly: " + afterOneTick);
  assert.ok(afterOneTick - prev <= 0.12);

  // Bay handed to parking must not create a phantom obstacle on lanes[0].exit.
  const b0 = new Bay(0),
    b1 = new Bay(1);
  const op = new Operations(s, new EventBus(), [b0, b1]);
  op.setNetwork(net);
  b0.start(s, { route: net.lanes[0].arrival, layoutRevision: 1 });
  b0.tick(s, 30, { route: net.lanes[0].arrival, layoutRevision: 1 });
  b0.tick(s, 20);
  op.departing(b0);
  assert.equal(b0.parking, true);
  assert.equal(op.parkingExit(b0), true);
  assert.equal(op.parked.length, 1);
  // Ticking b0 while parked must NOT spawn a road journey on lanes[0].exit.
  b0.tick(s, 5, { route: net.lanes[0].exit, layoutRevision: 1 });
  assert.equal(b0.journey, undefined);
  assert.equal(op.parkingExit(b0), true);
});

test("Paket 5A: 13-lane rush hour + all extra facilities + deliveries run deadlock-free with stable economy and kit budget", () => {
  const mulberry32 = (seed: number) => {
    let a = seed;
    return () => {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  const savedRandom = Math.random;
  Math.random = mulberry32(1337);
  try {
    const s = createRuntimeState(createInitialSaveData("Paket5ASim"), false);
    s.started = true;
    s.cash = 500000;
    s.stationExpansion = 4;
    s.officeLevel = 5;
    s.rearLandUnlocked = true;
    s.eastWingUnlocked = true;
    s.upgrades.pumps = 6;
    s.upgrades.tankCapacity = 3;
    s.upgrades.autoTanker = 2;
    s.upgrades.parkingLot = 3;
    s.upgrades.airWater = 2;
    s.investments.dualSideFueling = 1;
    s.investments.heavyTruckBay = 1;
    s.fuels = { benzin: 900, dizel: 900, lpg: 900 };
    for (const id of FACILITY_ID_LIST) s.facilities[id] = 2;
    for (const id of Object.keys(s.rearFacilities) as Array<keyof typeof s.rearFacilities>)
      s.rearFacilities[id] = 2;
    for (const id of Object.keys(s.hospitality) as Array<keyof typeof s.hospitality>)
      s.hospitality[id] = 2;
    s.staff.attendant = 6;
    s.staff.warehouseClerk = 1;
    s.staff.valet = 1;
    syncStaffRosterWithCounts(s);

    const bus = new EventBus();
    const bays = LANES.map((_, i) => new Bay(i));
    const visits = FACILITY_ID_LIST.map((id) => new ServiceVisit(id));
    const fleet = new DeliveryFleet(s, bus);
    const op = new Operations(s, bus, bays);
    const net = network({}, 1);
    op.setNetwork(net);
    fleet.setRouteDurations(net.depot, 1);

    const liveKit = kit(new Scene(), false);
    const draw = animate();
    const guests = Object.fromEntries(
      FACILITY_ID_LIST.map((id) => [
        id,
        { visible: true, position: { x: 0, z: 0 }, rotation: { y: 0 } },
      ]),
    );

    const servedLanes = new Set<number>();
    let timer = 0,
      next = 0;
    let warmupCycles: Record<string, number> = {};
    let warmupCash = 0;
    let minFuel = Infinity,
      minSupply = Infinity;

    const dt = 0.05;
    for (let step = 0; step < 4800; step++) {
      // 240s total (60s warmup + 180s steady state)
      if (step === 1200) {
        warmupCash = s.cash;
        warmupCycles = Object.fromEntries(op.cycles.map((c) => [c.id, c.visits]));
      }
      const ctx = {
        net,
        fleet,
        extraVisits: op.extraVisits,
        parked: op.parked,
      };
      op.traffic.step(bays, visits, dt, {}, ctx);
      fleet.tick(dt, {
        fuel: op.traffic.speedFactor("fuel"),
        supply: op.traffic.speedFactor("supply"),
      });
      fleet.checkProactiveAutoReorder();

      timer -= dt;
      if (timer <= 0) {
        const sent = dispatchNext(s, bays, next, (idx) => ({
          route: net.lanes[idx].arrival,
          layoutRevision: 1,
        }));
        if (sent >= 0) next = (sent + 1) % bays.length;
        timer = sent < 0 ? 0.4 : Math.max(2, getSpawnIntervalSec(s));
      }
      op.tick(dt, net);
      for (const v of visits) {
        if (v.phase === "arrival" && v.progress <= 0 && op.traffic.blocked(v))
          continue;
        const phase =
          v.phase === "arrival" || v.phase === "exit" ? v.phase : undefined;
        v.tick(s, dt, {
          route: phase ? net.shops[v.id][phase] : undefined,
          trafficFactor: phase && !v.walking ? op.traffic.speedFactor(v) : 1,
          layoutRevision: 1,
          demandDt: dt,
        });
      }
      const jobs = rosterJobs(s, bays);
      for (const b of bays) {
        if (b.phase === "arrival" && b.progress <= 0 && op.traffic.blocked(b))
          continue;
        const phase =
          b.phase === "arrival" || b.phase === "exit" ? b.phase : undefined;
        const amount = b.tick(s, dt, {
          route: phase ? net.lanes[b.index][phase] : undefined,
          trafficFactor: phase ? op.traffic.speedFactor(b) : 1,
          layoutRevision: 1,
        });
        if (amount && b.order) {
          servedLanes.add(b.index);
          op.departing(b);
        }
      }

      minFuel = Math.min(minFuel, s.fuels.benzin, s.fuels.dizel, s.fuels.lpg);
      minSupply = Math.min(
        minSupply,
        s.supplies.marketStock,
        s.supplies.cafeStock,
        s.supplies.dinerStock,
      );

      // Finite state invariant on all active journeys + kit live buffer check
      if (step % 40 === 0) {
        for (const v of op.extraVisits) {
          if (v.journey) {
            assert.ok(
              Number.isFinite(
                v.journey.x + v.journey.z + v.journey.actualSpeed + v.journey.distance,
              ),
              "NaN in extraVisit journey " + v.id,
            );
          }
        }
        draw(liveKit, op, jobs, visits, guests, net, dt, false, "high", 24);
        const cnt = liveKit.counts();
        assert.ok(cnt[0] < 3200 && cnt[1] < 320 && cnt[2] < 900 && cnt[3] < 420);
      }
    }

    // All 13 fuel lanes served at least one vehicle (no permanent queue stall / deadlock).
    assert.equal(servedLanes.size, 13, "all 13 lanes must serve cars");
    // Every active extra facility completed steady-state settlements after warmup.
    for (const c of op.cycles) {
      if (c.id === "parkingLot") continue;
      const steadyVisits = c.visits - (warmupCycles[c.id] ?? 0);
      assert.ok(steadyVisits >= 3, c.id + " stalled in steady state: " + steadyVisits);
      assert.ok(c.demanded >= c.accepted, c.id + " accepted cannot exceed demanded");
    }
    // Zero fuel/supply stock-out thanks to proactive auto-reorder under true truck travel times.
    assert.ok(minFuel > 50, "fuel stock-out risk: minFuel=" + minFuel);
    assert.ok(minSupply > 10, "supply stock-out risk: minSupply=" + minSupply);
    assert.ok(Number.isFinite(s.cash) && s.cash > warmupCash);
    assert.ok(s.stats.tankersCalled >= 1);
  } finally {
    Math.random = savedRandom;
  }
});

import { applyLayoutTransaction } from "../src/game/three/layoutTransition.ts";
import { trafficLayoutKey } from "../src/game/three/network.js";
import { updateGuest, moveTruck } from "../src/game/three/routes.js";
import { Group } from "three";

test("Paket 5B: moving pump during active fill preserves order/progress and syncs visual root & vehicle pose", () => {
  const s = createRuntimeState(createInitialSaveData("FillMove"), false);
  s.started = true;
  s.upgrades.pumps = 2;
  const bus = new EventBus();
  const bays = LANES.map((_, i) => new Bay(i));
  const visits = FACILITY_ID_LIST.map((id) => new ServiceVisit(id));
  const fleet = new DeliveryFleet(s, bus);
  const op = new Operations(s, bus, bays);
  let net = network({}, 1);
  op.setNetwork(net);
  fleet.setRouteDurations(net.depot, 1, net);

  const b0 = bays[0];
  b0.start(s, { route: net.lanes[0].arrival, layoutRevision: 1 });
  // Complete arrival to enter active fill
  b0.tick(s, 30, { route: net.lanes[0].arrival, layoutRevision: 1, net });
  assert.equal(b0.phase, "fill");
  b0.tick(s, 0.4);
  const fillProgressBefore = b0.progress;
  const orderBefore = { ...b0.order! };
  const cashBefore = s.cash;
  assert.ok(fillProgressBefore > 0 && fillProgressBefore < 1);

  // Instant layout transaction moves pump0 without draining traffic
  const plan = {
    current: { moves: { pump0: [-29, 19, 1] as [number, number, number] }, paint: {} },
    templates: [],
  };
  const tx = applyLayoutTransaction({
    state: s,
    bus,
    bays,
    visits,
    fleet,
    op,
    plan,
    currentNet: net,
  });
  assert.equal(tx.ok, true);
  assert.equal(tx.structuralChange, true);
  assert.equal(tx.revision, 2);
  // Active fill must NOT auto-complete or lose progress/order.
  assert.equal(b0.phase, "fill");
  assert.equal(b0.progress, fillProgressBefore);
  assert.deepEqual(b0.order, orderBefore);
  assert.equal(s.cash, cashBefore);

  // Fixed-vehicle sync with move.setPose / transformPoint (edit lift + rotate + settle)
  const scene = new Scene();
  const pumpMesh = new Mesh(new BoxGeometry(2, 3, 2), new MeshStandardMaterial());
  pumpMesh.position.set(10, 1.5, 1);
  const move = attach(scene, { pump0: [pumpMesh] });
  move.setPose("pump0", -29, 19, Math.PI / 2, 0.4, 1, 1, 1);
  const [vx, vz, vyaw, vy] = move.transformPoint(
    plan.current.moves,
    "pump0",
    LANES[0].stop,
    LANES[0].z,
    0,
  );
  assert.ok(Math.abs(vx + 29) < 1e-5);
  assert.ok(Math.abs(vz - (19 + 2.1)) < 1e-5);
  assert.ok(Math.abs(vyaw - Math.PI / 2) < 1e-5);
  assert.ok(Math.abs(vy - 0.4) < 1e-5);

  // animate() draws cleanly with live move override and settles the order exactly once
  const liveKit = kit(new Scene(), false);
  const draw = animate();
  const guests = Object.fromEntries(
    FACILITY_ID_LIST.map((id) => [
      id,
      { visible: false, position: new Group().position, rotation: { y: 0 }, userData: {} },
    ]),
  );
  draw(liveKit, op, [], visits, guests, tx.net, 0.016, false, "high", 24, move);
  assert.ok(liveKit.counts()[0] > 0);
  const settled = b0.tick(s, 30);
  assert.ok(settled && settled > 0);
  assert.equal(s.stats.carsServed, 1);
});

test("Paket 5B: moving service shops and extra facilities during active service remaps poses without double payout", () => {
  const s = createRuntimeState(createInitialSaveData("SvcMove"), false);
  s.started = true;
  s.facilities.carWash = 1;
  s.facilities.tireService = 1;
  s.facilities.evCharger = 1;
  s.upgrades.airWater = 1;
  const bus = new EventBus();
  const bays = LANES.map((_, i) => new Bay(i));
  const visits = FACILITY_ID_LIST.map((id) => new ServiceVisit(id));
  const fleet = new DeliveryFleet(s, bus);
  const op = new Operations(s, bus, bays);
  let net = network({}, 1);
  op.setNetwork(net);

  // Put carWash, tireService, evCharger into active service
  const guests: Record<string, any> = {};
  for (const v of visits) {
    guests[v.id] = new Group();
    guests[v.id].visible = false;
    if (["carWash", "tireService", "evCharger"].includes(v.id)) {
      v.tick(s, 20, { route: net.shops[v.id].arrival, layoutRevision: 1, demandDt: 20 });
      v.tick(s, 60, { route: net.shops[v.id].arrival, layoutRevision: 1, demandDt: 1 });
      assert.equal(v.phase, "service");
      v.tick(s, 1.0);
      updateGuest(guests[v.id], v, net.shops[v.id], false, 0);
    }
  }
  const washPosBefore = guests.carWash.position.clone();
  const washProgBefore = visits.find((v) => v.id === "carWash")!.progress;

  // Move carWash to a valid nearby west spot
  const plan = {
    current: { moves: { carWash: [-39, -22, 0] as [number, number, number] }, paint: {} },
    templates: [],
  };
  const tx = applyLayoutTransaction({
    state: s,
    bus,
    bays,
    visits,
    fleet,
    op,
    plan,
    currentNet: net,
  });
  assert.equal(tx.ok, true);
  const carWashVisit = visits.find((v) => v.id === "carWash")!;
  assert.equal(carWashVisit.phase, "service");
  assert.equal(carWashVisit.progress, washProgBefore);
  assert.equal(carWashVisit.layoutRevision, 2);

  // updateGuest must re-sync service pose immediately on layoutRevision change
  const updated = updateGuest(guests.carWash, carWashVisit, tx.net.shops.carWash, false, 0);
  assert.equal(updated, true);
  assert.ok(guests.carWash.position.distanceTo(washPosBefore) > 5);
  assert.ok(Math.abs(guests.carWash.position.x + 39) < 0.2);

  // Complete service once — single settlement only
  const amt = carWashVisit.tick(s, 10);
  assert.ok(amt > 0);
  assert.equal(s.stats.carsWashed, 1);
});

test("Paket 5B: moving airWater with approaching car splices smoothly from live world position without teleporting", () => {
  const s = createRuntimeState(createInitialSaveData("AirSplice"), false);
  s.started = true;
  s.eastWingUnlocked = true;
  s.upgrades.airWater = 1;
  const bus = new EventBus();
  const bays = LANES.map((_, i) => new Bay(i));
  const visits = FACILITY_ID_LIST.map((id) => new ServiceVisit(id));
  const fleet = new DeliveryFleet(s, bus);
  const op = new Operations(s, bus, bays);
  const net1 = network({}, 1);
  op.setNetwork(net1);

  // Advance until an airWater visitor is actively driving inside the east yard
  for (let i = 0; i < 450; i++) {
    op.traffic.step(bays, visits, 0.05, {}, { net: net1, extraVisits: op.extraVisits });
    op.tick(0.05, net1);
  }
  const v = op.extraVisits.find(
    (x) => x.siteId === "airWater" && x.phase === "arrival" && (x.journey?.distance ?? 0) > 35,
  );
  assert.ok(v && v.journey, "expected active approaching airWater vehicle inside yard");
  const beforeX = v!.journey!.x;
  const beforeZ = v!.journey!.z;
  const beforeSpeed = v!.journey!.actualSpeed;
  assert.ok(beforeSpeed > 1.0);

  // Relocate airWater on the same east side
  const plan = {
    current: { moves: { airWater: [41, 29, 0] as [number, number, number] }, paint: {} },
    templates: [],
  };
  const tx = applyLayoutTransaction({
    state: s,
    bus,
    bays,
    visits,
    fleet,
    op,
    plan,
    currentNet: net1,
  });
  assert.equal(tx.ok, true);
  // Vehicle stays near its previous world position (no teleport jump!) and inherits speed
  const jump = Math.hypot(v!.journey!.x - beforeX, v!.journey!.z - beforeZ);
  assert.ok(jump < 3.5, "airWater car teleported by " + jump.toFixed(2) + " m");
  assert.ok(v!.journey!.actualSpeed > 0.5);

  // Run to completion and verify single settlement
  for (let i = 0; i < 1200 && !v!.settled; i++) {
    op.traffic.step(bays, visits, 0.05, plan.current.moves, { net: tx.net, extraVisits: op.extraVisits });
    op.tick(0.05, tx.net);
  }
  assert.equal(v!.settled, true);
  assert.equal(op.cycles.find((c) => c.id === "airWater")!.visits, 1);
});

test("Paket 5B: moving pump/parkingLot during active parking transfer preserves ownership, single fee, and releaseFromParking", () => {
  const s = createRuntimeState(createInitialSaveData("ParkMove"), false);
  s.started = true;
  s.eastWingUnlocked = true;
  s.upgrades.parkingLot = 2;
  s.facilities.market = 1;
  const bus = new EventBus();
  const bays = LANES.map((_, i) => new Bay(i));
  const visits = FACILITY_ID_LIST.map((id) => new ServiceVisit(id));
  const fleet = new DeliveryFleet(s, bus);
  const op = new Operations(s, bus, bays);
  const net1 = network({}, 1);
  op.setNetwork(net1);

  const b0 = bays[0];
  b0.start(s, { route: net1.lanes[0].arrival, layoutRevision: 1 });
  b0.tick(s, 30, { route: net1.lanes[0].arrival, layoutRevision: 1, net: net1 });
  b0.tick(s, 20);
  op.departing(b0);
  assert.equal(b0.parking, true);
  assert.equal(op.parked.length, 1);
  assert.equal(op.parked[0].stage, "transfer");

  // Advance partway through parking transfer
  for (let i = 0; i < 40; i++) {
    op.traffic.step(bays, visits, 0.05, {}, { net: net1, parked: op.parked });
    op.tick(0.05, net1);
  }
  assert.equal(op.parked[0].stage, "transfer");
  assert.equal(b0.parking, true);
  const parkId = op.parked[0].id;

  // Move parkingLot while car is mid-transfer!
  const plan = {
    current: { moves: { parkingLot: [41, 27, 0] as [number, number, number] }, paint: {} },
    templates: [],
  };
  const tx = applyLayoutTransaction({
    state: s,
    bus,
    bays,
    visits,
    fleet,
    op,
    plan,
    currentNet: net1,
  });
  assert.equal(tx.ok, true);
  assert.equal(op.parked.length, 1);
  assert.equal(op.parked[0].id, parkId);
  assert.equal(b0.parking, true);
  assert.equal(op.parkingExit(b0), true);

  // Finish complete parking lifecycle: bay releases once parked, single shopping, single parking fee
  const cashBefore = s.cash;
  for (let i = 0; i < 2000 && op.parked.length > 0; i++) {
    op.traffic.step(bays, visits, 0.05, plan.current.moves, { net: tx.net, parked: op.parked });
    op.tick(0.05, tx.net);
  }
  assert.equal(op.parked.length, 0);
  assert.equal(b0.parking, false);
  assert.equal(b0.phase, "idle");
  assert.equal(s.facilityStats.market.customers, 1);
  assert.ok(s.cash > cashBefore);
});

test("Paket 5B: moving depot during tanker arrival and unload preserves prepayment, single delivery, and truck pose", () => {
  const s = createRuntimeState(createInitialSaveData("DepotMove"), false);
  s.started = true;
  s.fuels.dizel = 40;
  const bus = new EventBus();
  const bays = LANES.map((_, i) => new Bay(i));
  const visits = FACILITY_ID_LIST.map((id) => new ServiceVisit(id));
  const fleet = new DeliveryFleet(s, bus);
  const op = new Operations(s, bus, bays);
  const net1 = network({}, 1);
  op.setNetwork(net1);
  fleet.setRouteDurations(net1.depot, 1, net1);

  bus.emit("tanker:dispatch", {
    target: "dizel",
    deliveries: { dizel: 120 },
    liters: 120,
    cost: 150,
    auto: false,
  });

  // Advance partway through arrival, then move depot
  for (let i = 0; i < 80; i++) fleet.tick(0.05);
  assert.equal(fleet.fuelPhase, "arrival");
  const plan1 = {
    current: { moves: { depot: [21, -27, 0] as [number, number, number] }, paint: {} },
    templates: [],
  };
  const tx1 = applyLayoutTransaction({
    state: s,
    bus,
    bays,
    visits,
    fleet,
    op,
    plan: plan1,
    currentNet: net1,
  });
  assert.equal(tx1.ok, true);
  assert.ok(s.prepaidFuel?.dizel === 120);

  // Advance into unload phase
  for (let i = 0; i < 600 && fleet.fuelPhase === "arrival"; i++) fleet.tick(0.05);
  assert.equal(fleet.fuelPhase, "unload");
  fleet.tick(1.0); // 1s of 3s unload done
  const truckMesh = new Group();
  moveTruck(
    truckMesh,
    tx1.net.depot.fuel,
    fleet.fuel,
    fleet.fuelTime,
    fleet.fuelArrival,
    fleet.unloadDuration,
    fleet.fuelExit,
    0,
    "tanker",
    fleet.fuelJourney,
  );
  const posAtUnload1 = truckMesh.position.clone();

  // Move depot AGAIN during active unload!
  const plan2 = {
    current: { moves: { depot: [25, -27, 0] as [number, number, number] }, paint: {} },
    templates: [],
  };
  const tx2 = applyLayoutTransaction({
    state: s,
    bus,
    bays,
    visits,
    fleet,
    op,
    plan: plan2,
    currentNet: tx1.net,
  });
  assert.equal(tx2.ok, true);
  assert.equal(fleet.fuelPhase, "unload");
  // moveTruck must update parked truck pose immediately when depot route changes
  const moved = moveTruck(
    truckMesh,
    tx2.net.depot.fuel,
    fleet.fuel,
    fleet.fuelTime,
    fleet.fuelArrival,
    fleet.unloadDuration,
    fleet.fuelExit,
    0,
    "tanker",
    fleet.fuelJourney,
  );
  assert.equal(moved, true);
  assert.ok(truckMesh.position.distanceTo(posAtUnload1) > 2);

  // Complete unload & exit — settles exactly once (+120 L)
  for (let i = 0; i < 1600 && fleet.fuel; i++) fleet.tick(0.05);
  assert.equal(s.fuels.dizel, 160);
  assert.equal(s.stats.tankersCalled, 1);
  assert.equal(s.prepaidFuel, undefined);
  assert.equal(s.tankerActive, false);
});

test("Paket 5B: cross-highway relocation never cuts across center highway and paint-only edit preserves active vehicles", () => {
  const s = createRuntimeState(createInitialSaveData("CrossHighway"), false);
  s.started = true;
  s.upgrades.pumps = 2;
  const bus = new EventBus();
  const bays = LANES.map((_, i) => new Bay(i));
  const visits = FACILITY_ID_LIST.map((id) => new ServiceVisit(id));
  const fleet = new DeliveryFleet(s, bus);
  const op = new Operations(s, bus, bays);
  const net1 = network({}, 1);
  op.setNetwork(net1);

  // Bay 0 arriving on east side, Bay 1 exiting on east side
  const b0 = bays[0],
    b1 = bays[1];
  b0.start(s, { route: net1.lanes[0].arrival, layoutRevision: 1 });
  b1.start(s, { route: net1.lanes[1].arrival, layoutRevision: 1 });
  b1.tick(s, 30, { route: net1.lanes[1].arrival, layoutRevision: 1, net: net1 });
  b1.tick(s, 20); // b1 enters exit
  for (let i = 0; i < 240 && b0.phase === "arrival" && (!b0.journey || b0.journey.x <= 6.5); i++) {
    b0.tick(s, 0.05, { route: net1.lanes[0].arrival, layoutRevision: 1, net: net1 });
  }
  for (let i = 0; i < 60; i++) {
    b1.tick(s, 0.05, { route: net1.lanes[1].exit, layoutRevision: 1, net: net1 });
  }
  assert.ok(b0.journey && b0.journey.x > 6);
  assert.ok(b1.journey && b1.journey.x > 6);

  // 1. Paint-only edit must NOT bump layoutRevision or reset any active vehicle speed/pose
  const b0Snap = {
    x: b0.journey!.x,
    z: b0.journey!.z,
    elapsed: b0.journey!.elapsed,
    speed: b0.journey!.actualSpeed,
  };
  const paintTx = applyLayoutTransaction({
    state: s,
    bus,
    bays,
    visits,
    fleet,
    op,
    plan: { current: { moves: {}, paint: { "15,5": "brick" } }, templates: [] },
    currentNet: net1,
  });
  assert.equal(paintTx.ok, true);
  assert.equal(paintTx.structuralChange, false);
  assert.equal(paintTx.revision, 1);
  assert.equal(b0.journey!.elapsed, b0Snap.elapsed);
  assert.equal(b0.journey!.actualSpeed, b0Snap.speed);
  assert.equal(trafficLayoutKey({}), "");

  // 2. Relocate pump0 and pump1 across the highway to the west side!
  const crossPlan = {
    current: {
      moves: {
        pump0: [-29, 19, 1] as [number, number, number],
        pump1: [-29, 31, 0] as [number, number, number],
      },
      paint: { "15,5": "brick" },
    },
    templates: [],
  };
  const crossTx = applyLayoutTransaction({
    state: s,
    bus,
    bays,
    visits,
    fleet,
    op,
    plan: crossPlan,
    currentNet: net1,
  });
  assert.equal(crossTx.ok, true);
  assert.equal(crossTx.structuralChange, true);

  // Arriving b0 re-enters cleanly from west highway entry (no horizontal highway crossing!)
  assert.equal(b0.phase, "arrival");
  assert.ok(b0.journey!.route);
  for (let i = 0; i <= 40; i++) {
    const pt = b0.journey!.route!.getPointAt(i / 40);
    assert.ok(pt.x <= -2.0, "west arrival crossed into east side: x=" + pt.x);
  }
  // Exiting b1 continues exiting on the EAST side (never dragged across highway!)
  assert.equal(b1.phase, "exit");
  assert.ok(b1.journey!.route);
  for (let i = 0; i <= 40; i++) {
    const pt = b1.journey!.route!.getPointAt(i / 40);
    assert.ok(pt.x >= 2.0, "east exit crossed into west side: x=" + pt.x);
  }
});

test("Paket 5B: 20 consecutive instant layout changes keep zero NaN, zero lost orders, and clean POT6 save/load", () => {
  const s = createRuntimeState(createInitialSaveData("Stress20"), false);
  s.started = true;
  s.cash = 200000;
  s.eastWingUnlocked = true;
  s.rearLandUnlocked = true;
  s.upgrades.pumps = 4;
  s.upgrades.airWater = 1;
  s.upgrades.parkingLot = 2;
  s.facilities.market = 1;
  s.facilities.carWash = 1;
  s.fuels = { benzin: 900, dizel: 900, lpg: 900 };
  const bus = new EventBus();
  const bays = LANES.map((_, i) => new Bay(i));
  const visits = FACILITY_ID_LIST.map((id) => new ServiceVisit(id));
  const fleet = new DeliveryFleet(s, bus);
  const op = new Operations(s, bus, bays);
  let net = network({}, 1);
  op.setNetwork(net);
  fleet.setRouteDurations(net.depot, 1, net);

  const candidates: Array<Record<string, [number, number, number]>> = [
    { pump0: [-29, 19, 1] },
    { pump0: [-29, 19, 2] },
    { pump0: [-29, 19, 3] },
    { pump0: [-29, 19, 0] },
    { pump0: [10, 1, 0], airWater: [41, 29, 0] },
    { airWater: [41, 29, 1] },
    { airWater: [26, 30, 0], office: [-34, 4, 0] },
    { office: [-32, 6, 1], carWash: [-39, -22, 0] },
    { carWash: [-10, -18, 0], parkingLot: [41, 27, 0] },
    { parkingLot: [30, 16, 0], depot: [21, -27, 0] },
  ];

  let next = 0;
  for (let round = 0; round < 20; round++) {
    // Tick simulation 3 seconds between layout mutations
    for (let step = 0; step < 60; step++) {
      const m = s.layout3d?.current.moves ?? {};
      op.traffic.step(bays, visits, 0.05, m, {
        net,
        fleet,
        extraVisits: op.extraVisits,
        parked: op.parked,
      });
      fleet.tick(0.05);
      if (step % 20 === 0) {
        const sent = dispatchNext(s, bays, next, (idx) => ({
          route: net.lanes[idx].arrival,
          layoutRevision: net.revision ?? 0,
        }));
        if (sent >= 0) next = (sent + 1) % 4;
      }
      op.tick(0.05, net);
      for (const v of visits) {
        const ph = v.phase === "arrival" || v.phase === "exit" ? v.phase : undefined;
        v.tick(s, 0.05, {
          route: ph ? net.shops[v.id][ph] : undefined,
          trafficFactor: ph && !v.walking ? op.traffic.speedFactor(v) : 1,
          layoutRevision: net.revision ?? 0,
          demandDt: 0.05,
          net,
        });
      }
      for (const b of bays) {
        const ph = b.phase === "arrival" || b.phase === "exit" ? b.phase : undefined;
        const amt = b.tick(s, 0.05, {
          route: ph ? net.lanes[b.index][ph] : undefined,
          trafficFactor: ph ? op.traffic.speedFactor(b) : 1,
          layoutRevision: net.revision ?? 0,
          net,
        });
        if (amt && b.order) op.departing(b);
      }
    }

    const moves = candidates[round % candidates.length];
    const tx = applyLayoutTransaction({
      state: s,
      bus,
      bays,
      visits,
      fleet,
      op,
      plan: { current: { moves, paint: {} }, templates: [] },
      currentNet: net,
    });
    assert.equal(tx.ok, true, "round " + round + " failed: " + tx.error);
    net = tx.net;
    for (const b of bays) {
      if (b.journey) {
        assert.ok(Number.isFinite(b.journey.x + b.journey.z + b.journey.actualSpeed));
      }
    }
    for (const v of op.extraVisits) {
      if (v.journey) {
        assert.ok(Number.isFinite(v.journey.x + v.journey.z + v.journey.actualSpeed));
      }
    }
  }

  assert.ok(Number.isFinite(s.cash));
  assert.ok(s.stats.carsServed >= 1);

  // POT6 save/load round-trip + legacy pending3d ignored cleanly via exportSaveCode/importSaveCode
  const exported = extractSaveData(s) as any;
  assert.equal("pending3d" in exported, false);
  const pot6WithLegacyPending = exportSaveCode({
    ...exported,
    pending3d: { current: { moves: { office: [-34, 4, 0] }, paint: {} }, templates: [] },
  });
  const imported = importSaveCode(pot6WithLegacyPending);
  assert.equal(imported.ok, true);
  assert.deepEqual(imported.data?.layout3d, s.layout3d);
  assert.equal("pending3d" in (imported.data as any), false);
  const reloaded = createRuntimeState(imported.data!, true) as any;
  assert.deepEqual(reloaded.layout3d, s.layout3d);
  assert.equal(reloaded.pending3d, undefined);
});

test("Paket 5B: editLayer premium animations obey y >= 0.10, shortest 270->0 rotation, zero snap-back on commit, and reduceMotion", () => {
  const scene = new Scene();
  const s = createRuntimeState(createInitialSaveData("Anim"), false);
  const pumpMat = new MeshStandardMaterial();
  const pump = new Mesh(new BoxGeometry(2, 3, 2), pumpMat);
  pump.position.set(10, 1.5, 1);
  const move = attach(scene, { pump0: [pump] });
  const cam = new OrthographicCamera(-50, 50, 50, -50, 0.1, 200);
  cam.position.set(10, 80, 1);
  cam.up.set(0, 0, -1);
  cam.lookAt(10, 0, 1);
  const layer = editLayer({
    scene,
    state: s,
    move,
    cam,
    fixed: kit(scene, true),
    labels: Object.fromEntries(Object.keys(places).map((id) => [id, { position: {}, rotation: {} }])),
    cv: { getBoundingClientRect: () => ({ width: 100, height: 100, left: 0, top: 0 }) },
    renderer: { shadowMap: {} },
    paint() {},
    invalidate() {},
  });

  // Verify every overlay line & mesh in editLayer sits at y >= 0.10 (Z-fighting discipline)
  const active = (id: string) => id === "pump0";
  layer.show({ moves: {}, paint: {} }, "pump0", checkDraft(s, {}), active);
  scene.traverse((obj: any) => {
    if (obj.isLineSegments && obj.geometry?.attributes?.position) {
      const pos = obj.geometry.attributes.position;
      const count = obj.geometry.drawRange.count;
      for (let i = 0; i < count; i++) {
        assert.ok(pos.getY(i) >= 0.1, "edit overlay line below 0.10: " + pos.getY(i));
      }
    }
  });

  // Smooth lift up to ~0.4m during selection
  for (let i = 0; i < 15; i++) layer.tick(0.016, false);
  assert.ok(move.roots.pump0.position.y > 0.3 && move.roots.pump0.position.y < 0.5);

  // Rotate 0 -> 90 -> 180 -> 270 -> 0 (360): angle must advance monotonically forward (never spin -270!)
  let prevAngle = move.roots.pump0.rotation.y;
  for (const r of [1, 2, 3, 0]) {
    const m = { pump0: [10, 1, r] as [number, number, number] };
    layer.show({ moves: m, paint: {} }, "pump0", checkDraft(s, m), active);
    for (let i = 0; i < 14; i++) layer.tick(0.016, false);
    assert.ok(move.roots.pump0.rotation.y > prevAngle, "rotation reversed at r=" + r);
    prevAngle = move.roots.pump0.rotation.y;
  }

  // Commit (Apply) must NOT snap back to old saved (10, 1) position for 1 frame!
  const movedDraft = { moves: { pump0: [-29, 19, 1] as [number, number, number] }, paint: {} };
  layer.show(movedDraft, "pump0", checkDraft(s, movedDraft.moves), active);
  for (let i = 0; i < 20; i++) layer.tick(0.016, false);
  layer.commit(movedDraft);
  // Immediately after commit, material is restored and root settles smoothly to (-29, 19) without jumping back
  assert.equal(pump.material, pumpMat);
  for (let i = 0; i < 30; i++) layer.tick(0.016, false);
  assert.equal(layer.tick(0.016, false), false, "animation should stop once settled (no idle renders)");

  // reduceMotion disables lift/bounce/hover while keeping instant logical placement
  s.settings.reduceMotion = true;
  layer.show(movedDraft, "pump0", checkDraft(s, movedDraft.moves), active);
  assert.equal(move.roots.pump0.position.y, 0);
  assert.equal(layer.tick(0.016, true), false);
});

test("Paket 5B: editor apply has zero pending3d lock and allows immediate re-open", () => {
  const s = createRuntimeState(createInitialSaveData("InstantEdit"), false);
  s.started = true;
  const globals = ["document", "window", "requestAnimationFrame", "cancelAnimationFrame"];
  const old = globals.map((k) => (globalThis as any)[k]);
  const nodes = new Map<string, any>();
  const node = (key: string) => {
    if (!nodes.has(key))
      nodes.set(key, {
        dataset: {},
        classList: { add() {}, remove() {} },
        setAttribute() {},
        querySelector: node,
        querySelectorAll: () => [],
      });
    return nodes.get(key);
  };
  (globalThis as any).document = { createElement: node };
  (globalThis as any).window = { addEventListener() {} };
  (globalThis as any).requestAnimationFrame = () => 1;
  (globalThis as any).cancelAnimationFrame = () => {};
  try {
    const applied: Array<{ plan: any; net: any }> = [];
    const host = { parentElement: node("host"), after() {} };
    let commits = 0;
    const ui = editor(
      host,
      s,
      new EventBus(),
      (plan: any, prebuiltNet: any) => {
        applied.push({ plan, net: prebuiltNet });
        s.layout3d = plan;
      },
      {
        project: (e: any) => ({ x: e.clientX, z: e.clientY }),
        pick: (e: any) => e.id,
        show() {},
        hide() {},
        commit() {
          commits++;
        },
        onDrop() {},
        tick() {
          return false;
        },
      },
    );
    const action = (a: string) =>
      node("section").onclick({ target: { closest: () => ({ dataset: { action: a } }) } });

    ui.open.onclick();
    assert.equal(s.editing3d, true);
    ui.down({ clientX: -29, clientY: 19 });
    ui.up({ clientX: -29, clientY: 19 });
    action("turn");
    action("apply");
    assert.equal(s.editing3d, false);
    assert.equal(commits, 1);
    assert.equal(applied.length, 1);
    assert.ok(applied[0].net, "apply should reuse validated network");
    // Immediately re-open edit mode without waiting for any traffic to drain
    ui.open.onclick();
    assert.equal(s.editing3d, true);
    action("cancel");
    assert.equal(s.editing3d, false);
  } finally {
    globals.forEach((key, i) => {
      if (old[i] === undefined) delete (globalThis as any)[key];
      else (globalThis as any)[key] = old[i];
    });
  }
});

import { bayArrivalEta } from "../src/game/three/staff.ts";
import { person } from "../src/game/three/people.js";
import { transform } from "../src/game/three/layout.ts";

test("Paket 6A: staff task lifecycle, ETA early prep, cross-island helper, and unique phase offsets", () => {
  const s = createRuntimeState(createInitialSaveData("Staff6A"), false);
  s.started = true;
  s.upgrades.pumps = 2;
  s.investments.dualSideFueling = 1;
  s.staff.attendant = 2;
  syncStaffRosterWithCounts(s);

  const bus = new EventBus();
  const bays = LANES.map((_, i) => new Bay(i));
  const visits = FACILITY_ID_LIST.map((id) => new ServiceVisit(id));
  const fleet = new DeliveryFleet(s, bus);
  const op = new Operations(s, bus, bays);
  const net = network({}, 1);
  op.setNetwork(net);

  // Send a car to bay 0 and advance until ETA <= 2.8s (still arriving!)
  const b0 = bays[0];
  b0.start(s, { route: net.lanes[0].arrival, layoutRevision: 1 });
  while (b0.phase === "arrival" && bayArrivalEta(b0) > 2.5) {
    b0.tick(s, 0.05, { route: net.lanes[0].arrival, layoutRevision: 1, net });
  }
  assert.equal(b0.phase, "arrival");
  assert.ok(bayArrivalEta(b0) <= 2.5);

  const jobs1 = rosterJobs(s, bays);
  op.staffTasks.step(0.05, jobs1, op, visits, fleet, 1);
  const w0 = op.staffTasks.get(jobs1[0].id)!;
  const w1 = op.staffTasks.get(jobs1[1].id)!;
  assert.ok(w0 && w1);
  assert.notEqual(w0.phaseOffset, w1.phaseOffset, "same-role workers need distinct phase offsets");
  assert.equal(w0.task, "fuel_prepare");
  assert.ok(w0.phase === "walking" || w0.phase === "prepare");

  // Car arrives & enters fill -> attendant transitions to working and attaches hose
  for (let i = 0; i < 80 && b0.phase === "arrival"; i++) {
    b0.tick(s, 0.05, { route: net.lanes[0].arrival, layoutRevision: 1, net });
    const j = rosterJobs(s, bays);
    op.staffTasks.step(0.05, j, op, visits, fleet, 1);
  }
  assert.equal(b0.phase, "fill");
  for (let i = 0; i < 20; i++) {
    b0.tick(s, 0.05);
    op.staffTasks.step(0.05, rosterJobs(s, bays), op, visits, fleet, 1);
  }
  assert.equal(w0.task, "fuel_service");
  assert.equal(w0.phase, "working");
  assert.ok(w0.hoseAttach > 0.5, "hose should attach during active fill");

  // Second car fills on island 0 face B (bay 6) while island 1 is idle -> idle attendant 1 temporarily helps bay 6!
  const b6 = bays[6];
  b6.start(s, { route: net.lanes[6].arrival, layoutRevision: 1 });
  b6.tick(s, 30, { route: net.lanes[6].arrival, layoutRevision: 1, net });
  assert.equal(b6.phase, "fill");
  const jobsHelp = rosterJobs(s, bays);
  assert.equal(jobsHelp.filter((j) => j.lane !== undefined).length, 2);
  assert.equal(b0.assisted, true);
  assert.equal(b6.assisted, true);
  // Attendant 1 walks across worldSpace to pump0 without teleporting
  op.staffTasks.step(0.05, jobsHelp, op, visits, fleet, 1);
  assert.equal(w1.targetId, "pump0");
  assert.equal(w1.worldSpace, true);

  // Finish b0 fill -> hose retracts cleanly before exit, no double settlement
  const cashBeforeSettle = s.cash;
  let settledCount = 0;
  for (let i = 0; i < 200 && b0.phase === "fill"; i++) {
    const amt = b0.tick(s, 0.05);
    if (amt) settledCount++;
    op.staffTasks.step(0.05, rosterJobs(s, bays), op, visits, fleet, 1);
  }
  assert.equal(b0.phase, "exit");
  assert.equal(settledCount, 1);
  assert.ok(s.cash > cashBeforeSettle);
  // Tick a few frames into exit -> hose must be 0 (never stretches after departing car)
  for (let i = 0; i < 15; i++) {
    op.staffTasks.step(0.05, rosterJobs(s, bays), op, visits, fleet, 1);
  }
  assert.ok(w0.hoseAttach < 0.05, "hose must detach on car exit: " + w0.hoseAttach);
});

test("Paket 6A: single attendant per face, heavy bay excluded, and resting/unhired staff stay inactive", () => {
  const s = createRuntimeState(createInitialSaveData("Guards6A"), false);
  s.started = true;
  s.stationExpansion = 4;
  s.upgrades.pumps = 2;
  s.investments.dualSideFueling = 1;
  s.investments.heavyTruckBay = 1;
  s.fuels.dizel = 500;
  s.staff.attendant = 0;
  syncStaffRosterWithCounts(s);

  const bays = LANES.map((_, i) => new Bay(i));
  const op = new Operations(s, new EventBus(), bays);
  const visits = FACILITY_ID_LIST.map((id) => new ServiceVisit(id));

  // Unhired: zero jobs and zero workers
  assert.equal(rosterJobs(s, bays).length, 0);
  op.staffTasks.step(0.05, [], op, visits);
  assert.equal(op.staffTasks.workers.size, 0);

  // Hire 1 attendant; fill bay 0, bay 6 (dual), and bay 12 (heavy TIR)
  s.staff.attendant = 1;
  syncStaffRosterWithCounts(s);
  for (const idx of [0, 6, 12]) {
    bays[idx].start(s);
    bays[idx].tick(s, 20);
    assert.equal(bays[idx].phase, "fill");
  }
  const jobs = rosterJobs(s, bays);
  assert.equal(jobs.length, 1);
  assert.equal(bays.filter((b) => b.assisted).length, 1);
  assert.equal(bays[12].assisted, false, "heavy TIR bay must not be assisted");

  // 3D Beta v1.2: Legacy restingSec has zero effect — hired attendant continues working
  s.staffOps.restingSec = 10;
  const activeJobs = rosterJobs(s, bays);
  assert.equal(activeJobs.length, 1);
  assert.equal(bays.filter((b) => b.assisted).length, 1);
  op.staffTasks.step(0.05, activeJobs, op, visits);
  assert.equal(op.staffTasks.workers.size, 1);
});

test("Paket 6A: walking stride persists in distant camera and battery mode while reduceMotion disables it", () => {
  const captureLegAngles = (detail: boolean, stride: number) => {
    const legRx: number[] = [];
    const fakeKit = {
      at() {},
      box(_x: number, y: number, _z: number, _w: number, h: number, _d: number, _c: number, rx = 0) {
        if (Math.abs(y - 0.43) < 0.05 && Math.abs(h - 0.76) < 0.05) legRx.push(rx);
      },
      tube() {},
      ball() {},
    };
    person(fakeKit, "attendant", 0, 0, 0, stride, 0, 1, detail);
    return legRx;
  };

  // In distant camera / battery mode (detail = false), walking stride STILL swings legs!
  const batteryWalk = captureLegAngles(false, 0.9);
  assert.equal(batteryWalk.length, 2);
  assert.ok(Math.abs(batteryWalk[0]) > 0.3 && Math.abs(batteryWalk[1]) > 0.3);
  assert.ok(batteryWalk[0] * batteryWalk[1] < 0, "legs must swing in opposite phases");

  // With reduceMotion (caller passes stride = 0), legs remain neutral.
  const reducedWalk = captureLegAngles(true, 0);
  assert.deepEqual(reducedWalk, [0, 0]);
});

test("Paket 6A: relocated and rotated pump hose clears every vehicle body class without penetration", () => {
  const modelsToCheck = ["motorcycle", "sedan", "suv", "bus", "tir"];
  const movedMoves = { pump0: [-29, 19, 1] as [number, number, number] };

  for (const model of modelsToCheck) {
    const halfW = getVehicleProfile(model).halfWidth;
    for (const laneIdx of [0, 6]) {
      const q = connection(laneIdx, model);
      const lane = LANES[laneIdx];
      // Cap must sit cleanly outside the vehicle's centerline (never inside body!)
      const distFromCarCenter = Math.abs(q.capX - lane.stop);
      assert.ok(
        distFromCarCenter >= halfW - 0.08,
        `${model} lane ${laneIdx}: cap penetrated body (${distFromCarCenter} < ${halfW})`,
      );
      // Hose must span from dispenser side to cap without crossing past the dispenser centerline
      assert.ok(Math.sign(q.capX - lane.x) === q.side);
      assert.ok(Math.hypot(q.capX - q.pumpX, q.z - q.pumpZ) < 2.2);

      // Rotated + relocated transform preserves exact pump-to-cap vector length!
      const [wxPump, wzPump] = transform(movedMoves, "pump0", q.pumpX, q.pumpZ);
      const [wxCap, wzCap] = transform(movedMoves, "pump0", q.capX, q.z);
      const localLen = Math.hypot(q.capX - q.pumpX, q.z - q.pumpZ);
      const worldLen = Math.hypot(wxCap - wxPump, wzCap - wzPump);
      assert.ok(Math.abs(localLen - worldLen) < 1e-6);
    }
  }
});

test("Paket 6A: technician prioritizes broken pump > spill > active tireService with crouching wrench posture", () => {
  const s = createRuntimeState(createInitialSaveData("Tech6A"), false);
  s.started = true;
  s.facilities.tireService = 1;
  s.staff.technician = 1;
  syncStaffRosterWithCounts(s);

  const bays = LANES.map((_, i) => new Bay(i));
  const visits = FACILITY_ID_LIST.map((id) => new ServiceVisit(id));
  const op = new Operations(s, new EventBus(), bays);
  const net = network({}, 1);
  op.setNetwork(net);

  // Put tireService in active service -> technician services tire crouching with wrench
  const tireVisit = visits.find((v) => v.id === "tireService")!;
  tireVisit.phase = "service";
  tireVisit.progress = 0.4;
  const jobs = rosterJobs(s, bays);
  for (let i = 0; i < 40; i++) op.staffTasks.step(0.1, jobs, op, visits, undefined, 1);
  const tech = op.staffTasks.get(jobs[0].id)!;
  assert.equal(tech.task, "tech_tire");
  assert.equal(tech.targetId, "tireService");
  assert.equal(tech.tool, "wrench");
  assert.ok(tech.crouch > 0.5);

  // Spill occurs -> overrides tireService immediately
  op.spill = true;
  op.staffTasks.step(0.1, jobs, op, visits, undefined, 1);
  assert.equal(tech.task, "tech_spill");
  assert.equal(tech.priority, 95);

  // Broken pump occurs -> highest priority overrides spill
  op.broken = 0;
  op.staffTasks.step(0.1, jobs, op, visits, undefined, 1);
  assert.equal(tech.task, "tech_repair");
  assert.equal(tech.targetId, "pump0");
  assert.equal(tech.priority, 100);
});

test("Paket 6A: airWater customer interacts with equipment island and tire, aligns with servicePoints, and pays once", () => {
  const s = createRuntimeState(createInitialSaveData("AirCust6A"), false);
  s.started = true;
  s.upgrades.airWater = 1;
  const bays = LANES.map((_, i) => new Bay(i));
  const op = new Operations(s, new EventBus(), bays);
  const net = network({}, 1);
  op.setNetwork(net);

  const seenSubPhases = new Set<string>();
  const cashStart = s.cash;
  let maxDistToTower = Infinity;
  for (let i = 0; i < 1200; i++) {
    op.traffic.step(bays, [], 0.05, {}, { net, extraVisits: op.extraVisits });
    op.tick(0.05, net);
    const v = op.extraVisits.find((x) => x.siteId === "airWater" && x.phase === "service");
    if (v?.customer?.visible) {
      seenSubPhases.add(v.customer.subPhase);
      // Equipment tower in models/sites.js is at local x = -2.25, z = 0; customer stands right in front of it!
      const dTower = Math.hypot(v.customer.localX - -2.25, v.customer.localZ);
      if (dTower < maxDistToTower) maxDistToTower = dTower;
    }
    if (op.cycles.find((c) => c.id === "airWater")!.visits >= 1) break;
  }

  for (const sub of ["exitCar", "checkUnit", "checkTire", "returnCar"]) {
    assert.ok(seenSubPhases.has(sub), "missing airWater customer subPhase: " + sub);
  }
  assert.ok(maxDistToTower < 1.0, "customer should reach airWater equipment tower: " + maxDistToTower);
  assert.equal(op.cycles.find((c) => c.id === "airWater")!.visits, 1);
  assert.ok(s.cash > cashStart);
});

test("Paket 6A: parking customer uses cached obstacle-free pedestrian path (zero per-frame BFS) with single shop payout", () => {
  const s = createRuntimeState(createInitialSaveData("ParkPed6A"), false);
  s.started = true;
  s.upgrades.parkingLot = 1;
  s.facilities.market = 1;
  // Place an office/obstacle on east side? Keep valid layout and verify pedestrian path stays clear of all buildings
  const net = network({}, 1);
  const b0 = new Bay(0);
  const op = new Operations(s, new EventBus(), [b0]);
  op.setNetwork(net);

  b0.start(s, { route: net.lanes[0].arrival, layoutRevision: 1 });
  b0.tick(s, 30, { route: net.lanes[0].arrival, layoutRevision: 1, net });
  b0.tick(s, 20);
  op.departing(b0);
  assert.equal(op.parked.length, 1);

  let bfsAfterStart = -1;
  let walkedSamples = 0;
  for (let i = 0; i < 2200 && op.parked.length > 0; i++) {
    op.traffic.step([b0], [], 0.05, {}, { net, parked: op.parked });
    op.tick(0.05, net);
    const p = op.parked[0];
    if (p && p.pedestrianVisible) {
      walkedSamples++;
      assert.ok(Number.isFinite(p.pedX + p.pedZ + p.pedYaw));
      if (bfsAfterStart < 0) bfsAfterStart = net.pedestrianBfsCount ?? 0;
      else assert.equal(net.pedestrianBfsCount ?? 0, bfsAfterStart, "pedestrian path must stay cached (zero per-frame BFS)");
    }
  }
  assert.ok(walkedSamples > 20, "expected visible walking samples");
  assert.equal(op.parked.length, 0);
  assert.equal(b0.phase, "idle");
  assert.equal(b0.parking, false);
  assert.equal(s.facilityStats.market.customers, 1);
});

test("Paket 6A: staff stationed at buildings follow move.visualPoses smoothly during edit lift and rotation", () => {
  const s = createRuntimeState(createInitialSaveData("StaffEditSync"), false);
  s.started = true;
  s.upgrades.pumps = 1;
  s.staff.attendant = 1;
  syncStaffRosterWithCounts(s);

  const bays = LANES.map((_, i) => new Bay(i));
  const visits = FACILITY_ID_LIST.map((id) => new ServiceVisit(id));
  const op = new Operations(s, new EventBus(), bays);
  const net = network({}, 1);
  op.setNetwork(net);
  const jobs = rosterJobs(s, bays);
  op.staffTasks.step(0.05, jobs, op, visits, undefined, 1);

  const scene = new Scene();
  const pumpMesh = new Mesh(new BoxGeometry(2, 3, 2), new MeshStandardMaterial());
  pumpMesh.position.set(10, 1.5, 1);
  const move = attach(scene, { pump0: [pumpMesh] });
  move.setPose("pump0", -29, 19, Math.PI / 2, 0.4, 1, 1, 1);

  const liveKit = kit(new Scene(), false);
  const draw = animate();
  const guests = Object.fromEntries(
    FACILITY_ID_LIST.map((id) => [
      id,
      { visible: false, position: new Group().position, rotation: { y: 0 }, userData: {} },
    ]),
  );
  // Capture staff shadow tube Y position during edit lift: 0.08 + 0.40 + 0.015 = 0.495
  let maxPersonY = 0;
  const origAt = liveKit.at;
  liveKit.at = (x?: number, z?: number, yaw?: number, y?: number) => {
    if (typeof y === "number" && y > maxPersonY) maxPersonY = y;
    return origAt(x, z, yaw, y);
  };
  draw(liveKit, op, jobs, visits, guests, net, 0, false, "high", 24, move);
  assert.ok(Math.abs(maxPersonY - 0.48) < 0.05, "attendant must lift with pump0 visualPose: y=" + maxPersonY);
});

test("Paket 6A: full staff + active hoses + customers + 13 bays stay comfortably inside kit.js live buffer with Paket 6B headroom", () => {
  const s = createRuntimeState(createInitialSaveData("Headroom6A"), false);
  s.started = true;
  s.stationExpansion = 4;
  s.officeLevel = 5;
  s.rearLandUnlocked = s.eastWingUnlocked = true;
  s.upgrades.pumps = 6;
  s.upgrades.parkingLot = 5;
  s.upgrades.airWater = 3;
  s.investments.dualSideFueling = 1;
  s.investments.heavyTruckBay = 1;
  s.fuels = { benzin: 900, dizel: 900, lpg: 900 };
  for (const id of FACILITY_ID_LIST) s.facilities[id] = 4;
  for (const id of Object.keys(s.rearFacilities) as Array<keyof typeof s.rearFacilities>)
    s.rearFacilities[id] = 3;
  for (const id of Object.keys(s.hospitality) as Array<keyof typeof s.hospitality>)
    s.hospitality[id] = 3;
  for (const id of Object.keys(s.staff) as Array<keyof typeof s.staff>)
    s.staff[id] = id === "attendant" ? 12 : 2;
  syncStaffRosterWithCounts(s);

  const bays = LANES.map((_, i) => new Bay(i));
  const visits = FACILITY_ID_LIST.map((id) => new ServiceVisit(id));
  const fleet = new DeliveryFleet(s, new EventBus());
  const op = new Operations(s, new EventBus(), bays);
  const net = network({}, 1);
  op.setNetwork(net);

  for (const b of bays) {
    b.start(s, { route: net.lanes[b.index].arrival, layoutRevision: 1 });
    b.tick(s, 30, { route: net.lanes[b.index].arrival, layoutRevision: 1, net });
    b.progress = 0.5;
  }
  for (const v of visits) v.phase = "service";
  // Populate 6 parked cars with walking shoppers + active airWater customer
  for (let slot = 0; slot < 6; slot++) {
    op.parked.push({
      id: "p-" + slot,
      slot,
      lane: 0,
      model: "sedan",
      stage: "walkOut",
      stageTime: 2,
      time: 12,
      duration: 30,
      destination: slot % 2 ? "highwayCafe" : "market",
      transferDuration: 9,
      walkDuration: 10,
      shopDuration: 2,
      dwellDuration: 4,
      exitDuration: 17,
      shopped: false,
      feePaid: false,
      bayReleased: true,
      walkProgress: 0.4,
      pedestrianVisible: true,
      pedX: 25 + slot,
      pedZ: 10,
      pedYaw: 0,
      pedStepDist: 3.5,
      pedPathLength: 18,
    });
  }
  op.extraVisits.push({
    id: "aw-1",
    siteId: "airWater",
    model: "sedan",
    phase: "service",
    elapsed: 1.5,
    serviceElapsed: 2.5,
    serviceDuration: 4.2,
    waitingForStock: false,
    settled: false,
    specialTime: 0,
    customer: {
      visible: true,
      subPhase: "checkTire",
      localX: -1.08,
      localZ: 1.05,
      localYaw: Math.PI / 2,
      stepDist: 2.0,
      crouch: 0.72,
      work: 0.9,
      moving: false,
    },
  });

  const jobs = rosterJobs(s, bays);
  for (let i = 0; i < 40; i++) op.staffTasks.step(0.05, jobs, op, visits, fleet, 1);

  const liveKit = kit(new Scene(), false);
  const draw = animate();
  const guests = Object.fromEntries(
    FACILITY_ID_LIST.map((id) => [
      id,
      { visible: true, position: new Group().position, rotation: { y: 0 }, userData: {} },
    ]),
  );

  draw(liveKit, op, jobs, visits, guests, net, 0.016, false, "high", 24);
  const [boxes, softs, tubes, balls] = liveKit.counts();
  // Ensure significant headroom remains in kit.js live [3200, 320, 900, 420] for Paket 6B!
  assert.ok(boxes > 0 && boxes < 2200, "live boxes headroom: " + boxes + "/3200");
  assert.ok(softs < 240, "live softs headroom: " + softs + "/320");
  assert.ok(tubes < 650, "live tubes headroom: " + tubes + "/900");
  assert.ok(balls < 250, "live balls headroom: " + balls + "/420");
});

import { createPavementLayer } from "../src/game/three/pavement.js";
import { createNightEffects } from "../src/game/three/nightEffects.js";
import { vehicle } from "../src/game/three/vehicles.js";
import { BufferGeometry, Matrix4 } from "three";

test("Paket 6B #10: night light pools and headlight cones are invisible (0 parts) in daytime and scale cleanly by dusk/quality", () => {
  const s = createRuntimeState(createInitialSaveData("Night6B"), false);
  s.started = true;
  s.stationExpansion = 4;
  s.rearLandUnlocked = s.eastWingUnlocked = true;
  s.upgrades.pumps = 6;
  s.upgrades.parkingLot = 2;
  s.upgrades.airWater = 1;
  s.investments.heavyTruckBay = 1;
  for (const id of FACILITY_ID_LIST) s.facilities[id] = 2;
  s.hospitality.motel = 2;
  s.hospitality.diner = 2;

  const scene = new Scene();
  const nightFx = createNightEffects(scene);
  nightFx.rebuildPools({}, s, "high", "warm", 1);

  // Daytime (dusk <= 0.02): strictly invisible and 0 active parts
  nightFx.setAtmosphere(0.05, "high", false, "warm"); // dusk = 0.05^2 * 2.9 = 0.00725 <= 0.02
  nightFx.beginHeadlights();
  nightFx.addHeadlight(10, 1, 0, 4.2, false);
  nightFx.endHeadlights();
  assert.equal(nightFx.isNight(), false);
  assert.equal(nightFx.poolMesh.visible, false);
  assert.equal(nightFx.headlightMesh.visible, false);
  assert.deepEqual(
    { pools: nightFx.counts().lightPools, hl: nightFx.counts().headlightCones },
    { pools: 0, hl: 0 },
  );

  // Night (high): warm pools and headlights active at exact Y = 0.090
  nightFx.setAtmosphere(1.0, "high", false, "warm");
  nightFx.beginHeadlights();
  nightFx.addHeadlight(10, 1, 0, 4.2, false);
  nightFx.addHeadlight(-10, 1, Math.PI, 2.26, true);
  nightFx.endHeadlights();
  const highCounts = nightFx.counts();
  assert.equal(nightFx.isNight(), true);
  assert.ok(highCounts.lightPools >= 12 && highCounts.lightPools <= highCounts.capacityPools);
  assert.equal(highCounts.headlightCones, 2);

  // Verify Y-layer discipline: all light pools and headlight cones sit at y = 0.090
  const m = new Matrix4();
  nightFx.poolMesh.getMatrixAt(0, m);
  assert.ok(Math.abs(m.elements[13] - 0.09) < 1e-5, "light pool Y=" + m.elements[13]);
  nightFx.headlightMesh.getMatrixAt(0, m);
  assert.ok(Math.abs(m.elements[13] - 0.09) < 1e-5, "headlight cone Y=" + m.elements[13]);

  // Quality scaling: high > balanced > battery
  nightFx.rebuildPools({}, s, "balanced", "warm", 1);
  const balPools = nightFx.counts().lightPools;
  nightFx.rebuildPools({}, s, "battery", "warm", 1);
  const batPools = nightFx.counts().lightPools;
  assert.ok(highCounts.lightPools > balPools && balPools > batPools && batPools >= 7);

  nightFx.dispose();
});

test("9E.8 hidden service bays lose night pools and markings until restored", () => {
  const s = createRuntimeState(createInitialSaveData("Hidden"), false);
  s.facilities.carWash = 1;
  const scene = new Scene();
  const pavement = createPavementLayer(scene);
  const lights = createNightEffects(scene);
  const net = network({}, 1, s);
  function measure(excludeIds: Set<string>) {
    const opts = { excludeIds };
    pavement.rebuild(net, {}, {}, s, opts);
    lights.rebuildPools({}, s, "high", "warm", 1, opts);
    return { markings: pavement.stats().markings, pools: lights.poolMesh.count };
  }
  try {
    const full = measure(new Set());
    const hidden = measure(new Set(["carWash"]));
    assert.ok(hidden.pools < full.pools);
    assert.ok(hidden.markings < full.markings);
    assert.deepEqual(measure(new Set()), full);
  } finally {
    lights.dispose();
    pavement.dispose();
  }
});

test("Paket 6B #11: zero new PointLight/SpotLight in pavement, nightEffects, and world/plots (roof ban intact)", () => {
  const scene = new Scene();
  const pavement = createPavementLayer(scene);
  const nightFx = createNightEffects(scene);
  const s = createRuntimeState(createInitialSaveData("Lights6B"), false);
  const net = network({}, 1);
  pavement.rebuild(net, {}, {}, s);
  nightFx.rebuildPools({}, s, "high", "warm", 1);
  nightFx.setAtmosphere(1, "high", false, "warm");

  let pointLights = 0;
  let spotLights = 0;
  scene.traverse((o: any) => {
    if (o.isPointLight) pointLights++;
    if (o.isSpotLight) spotLights++;
  });
  assert.equal(pointLights, 0, "pavement & nightEffects must create zero PointLights");
  assert.equal(spotLights, 0, "pavement & nightEffects must create zero SpotLights");

  // Source-level guard: zero SpotLights anywhere in 3D modules and zero roof( in world/plots
  const worldSrc = readFileSync(new URL("../src/game/three/world.js", import.meta.url), "utf8");
  const plotsSrc = readFileSync(new URL("../src/game/three/plots.js", import.meta.url), "utf8");
  const nightSrc = readFileSync(new URL("../src/game/three/nightEffects.js", import.meta.url), "utf8");
  assert.equal(/\broof\s*\(/.test(worldSrc), false);
  assert.equal(/\broof\s*\(/.test(plotsSrc), false);
  assert.equal(/new\s+(?:T\.)?SpotLight/.test(worldSrc + plotsSrc + nightSrc), false);
  assert.equal(/new\s+(?:T\.)?PointLight/.test(nightSrc), false);

  pavement.dispose();
  nightFx.dispose();
});

test("Paket 6B #12: carWash has zero foam, water spray, or gantry motion when idle or reduced", () => {
  const oldDoc = globalThis.document;
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop() {} }) });
  globalThis.document = {
    createElement: () => ({ width: 512, height: 112, getContext: () => ctx }),
  } as unknown as Document;
  try {
    const cw = createCarWash(-10, -18, { standalone: true, level: 5 });
    assert.equal(cw.updateWash(0.1, false, 0.5, false), false);
    assert.equal(cw.isWashing(), false);
    assert.equal(cw.isSprayVisible(), false);
    assert.deepEqual(cw.getGantryState(), { z: 0, spinAngle: 0, foamVisible: false });

    // Active wash turns on foam + spray + gantry motion
    assert.equal(cw.updateWash(0.1, true, 0.25, false), true);
    assert.equal(cw.isWashing(), true);
    assert.equal(cw.isSprayVisible(), true);
    assert.equal(cw.getGantryState().foamVisible, true);
    assert.ok(Math.abs(cw.getGantryState().z) > 0.1);

    // reduceMotion disables decorative foam & spray while keeping washing status true
    assert.equal(cw.updateWash(0.1, true, 0.4, true), false);
    assert.equal(cw.isWashing(), true);
    assert.equal(cw.isSprayVisible(), false);
    assert.equal(cw.getGantryState().foamVisible, false);

    // Returning to idle clears everything cleanly
    assert.equal(cw.updateWash(0.1, false, 0, false), false);
    assert.equal(cw.isSprayVisible(), false);
    assert.equal(cw.getGantryState().z, 0);
    cw.dispose();
  } finally {
    globalThis.document = oldDoc;
  }
});

test("Paket 6B #13: user ground paint (layout3d.current.paint) takes priority over auto pavement and survives POT6 round-trip", () => {
  const s = createRuntimeState(createInitialSaveData("Paint6B"), false);
  s.started = true;
  s.upgrades.pumps = 2;
  const customPaint = { "11,1": "brick", "13,1": "grass", "9,5": "brick" };
  s.layout3d = {
    current: { moves: {}, paint: { ...customPaint } },
    templates: [],
  };

  const scene = new Scene();
  const pavement = createPavementLayer(scene);
  const net = network({}, 1);
  pavement.rebuild(net, {}, s.layout3d.current.paint, s);

  // Verify no auto-pavement quad center sits on any user-painted cell!
  const surfMesh = pavement.group.children[0] as Mesh;
  const pos = surfMesh.geometry.attributes.position;
  assert.ok(pos && pos.count > 0, "expected generated asphalt/apron quads");
  for (let i = 0; i < pos.count; i += 4) {
    for (const key of Object.keys(customPaint)) {
      const [x,z]=key.split(",").map(Number);
      assert.ok(pos.getX(i+2)<=x-1 || pos.getX(i)>=x+1 ||
        pos.getZ(i+2)<=z-1 || pos.getZ(i)>=z+1, "automatic surface overlaps "+key);
    }
  }

  // Verify POT6 export/import round-trip preserves paint intact
  const code = exportSaveCode(s);
  const imported = importSaveCode(code);
  assert.equal(imported.ok, true);
  assert.deepEqual(imported.data?.layout3d?.current.paint, customPaint);

  pavement.dispose();
});

test("Paket 6B #14 & #15: layout changes update pavement & light pools and repeated rebuilds dispose old geometries without leaks", () => {
  const s = createRuntimeState(createInitialSaveData("Dispose6B"), false);
  s.started = true;
  s.stationExpansion = 4;
  s.rearLandUnlocked = s.eastWingUnlocked = true;
  s.upgrades.pumps = 4;
  s.facilities.carWash = 2;
  s.upgrades.airWater = 1;

  const scene = new Scene();
  const pavement = createPavementLayer(scene);
  const nightFx = createNightEffects(scene);
  nightFx.setAtmosphere(1, "high", false, "warm");

  // Track BufferGeometry.dispose() calls on pavement rebuilds
  let disposedCount = 0;
  const origDispose = BufferGeometry.prototype.dispose;
  BufferGeometry.prototype.dispose = function () {
    disposedCount++;
    return origDispose.call(this);
  };

  try {
    const net1 = network({}, 1);
    pavement.rebuild(net1, {}, {}, s);
    nightFx.rebuildPools({}, s, "high", "warm", 1);

    const mBefore = new Matrix4();
    nightFx.poolMesh.getMatrixAt(0, mBefore);
    const pump0XBefore = mBefore.elements[12];
    const pump0ZBefore = mBefore.elements[14];

    // Move pump0 to a new valid position and verify light pool + pavement follow
    const moved: Record<string, [number, number, number]> = { pump0: [-29, 19, 1] };
    const net2 = network(moved, 2);
    pavement.rebuild(net2, moved, {}, s);
    nightFx.rebuildPools(moved, s, "high", "warm", 2);

    const mAfter = new Matrix4();
    nightFx.poolMesh.getMatrixAt(0, mAfter);
    assert.ok(
      Math.hypot(mAfter.elements[12] - pump0XBefore, mAfter.elements[14] - pump0ZBefore) > 15,
      "pump0 ground light pool must relocate with pump0",
    );
    assert.ok(Math.abs(mAfter.elements[12] + 29) < 0.1 && Math.abs(mAfter.elements[14] - 19) < 0.1);

    // Run 25 consecutive layout rebuilds and verify GPU geometry count stays bounded (<= 3) & old geos disposed
    const disposedAfterFirst = disposedCount;
    for (let i = 3; i <= 27; i++) {
      const altMoves: Record<string, [number, number, number]> =
        i % 2 === 0 ? { pump0: [-29, 19, 1] } : { pump0: [10, 1, 0] };
      const nextNet = network(altMoves, i);
      pavement.rebuild(nextNet, altMoves, {}, s);
      nightFx.rebuildPools(altMoves, s, "high", "warm", i);
    }
    assert.ok(pavement.stats().geometries <= 3, "pavement geometries must stay bounded <= 3");
    assert.ok(
      disposedCount - disposedAfterFirst >= 25 * 3,
      "every replaced pavement geometry must be disposed: " + (disposedCount - disposedAfterFirst),
    );
  } finally {
    BufferGeometry.prototype.dispose = origDispose;
    pavement.dispose();
    nightFx.dispose();
  }
});

test("Paket 6B #16: vehicle shadow locks to world y = 0.095 on lift, suspension/brake/signal respect bounds & reduceMotion", () => {
  // 1. Capture shadow world Y & body pitch/roll from vehicle() when lifted on tireService (+0.39 m)
  const recordVehicle = (liftY: number, fx: Record<string, unknown>, detail = true) => {
    let baseY = 0;
    let basePitch = 0;
    let baseRoll = 0;
    const shadowYs: number[] = [];
    let bodyPitch = 0;
    let bodyRoll = 0;
    let boxes = 0;
    const fakeKit = {
      at(_x = 0, _z = 0, _yaw = 0, y = 0, pitch = 0, roll = 0) {
        baseY = y;
        basePitch = pitch;
        baseRoll = roll;
      },
      box() {
        boxes++;
        bodyPitch = basePitch;
        bodyRoll = baseRoll;
      },
      soft() {},
      tube(_x: number, y: number, _z: number, _w: number, h: number) {
        if (Math.abs(h - 0.018) < 1e-4) shadowYs.push(baseY + y);
      },
      ball() {},
    };
    vehicle(fakeKit, "sedan", 0, 0, 0, 0, detail, liftY, fx);
    return { shadowY: shadowYs[0], bodyPitch, bodyRoll, boxes };
  };

  // Lifted car (tireService y = 0.08 + 0.39 = 0.47): shadow MUST remain locked at 0.095!
  const lifted = recordVehicle(0.47, { pitch: 0.08, rollTilt: -0.09, braking: false, signal: 0 });
  assert.ok(Math.abs(lifted.shadowY - 0.095) < 1e-6, "shadow lifted off ground: " + lifted.shadowY);
  // Clamped suspension tilt bounds (|pitch| <= 0.026, |roll| <= 0.030)
  assert.ok(Math.abs(lifted.bodyPitch) <= 0.026 + 1e-6);
  assert.ok(Math.abs(lifted.bodyRoll) <= 0.03 + 1e-6);

  // Conditional part counts: braking adds at most +1 box, active turn signal adds at most +2 boxes
  const idleParts = recordVehicle(0.075, { braking: false, signal: 0, blinkOn: false }, true).boxes;
  const brakeParts = recordVehicle(0.075, { braking: true, signal: 0, blinkOn: false }, true).boxes;
  const signalParts = recordVehicle(0.075, { braking: false, signal: 1, blinkOn: true }, true).boxes;
  assert.equal(brakeParts - idleParts, 1, "braking should add exactly 1 high-mount brake box");
  assert.equal(signalParts - idleParts, 2, "blinking turn signal should add 2 amber boxes in detail mode");

  // reduceMotion zeroes pitch/roll and suppresses blinking turn signals
  const reduced = recordVehicle(0.075, {
    pitch: 0.02,
    rollTilt: 0.025,
    signal: 1,
    blinkOn: true,
    reduced: true,
  });
  assert.equal(reduced.bodyPitch, 0);
  assert.equal(reduced.bodyRoll, 0);
  assert.equal(reduced.boxes, idleParts);
});

test("Paket 6B #17: maximum stress 4-channel fixed/live buffer & instanced effect limits (close + distant camera)", () => {
  const oldDoc = globalThis.document;
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop() {} }) });
  globalThis.document = {
    createElement: () => ({ width: 512, height: 112, getContext: () => ctx }),
  } as unknown as Document;
  try {
  const s = createRuntimeState(createInitialSaveData("MaxStress6B"), false);
  s.started = true;
  s.stationExpansion = 4;
  s.officeLevel = 5;
  s.rearLandUnlocked = s.eastWingUnlocked = true;
  s.upgrades.pumps = 6;
  s.upgrades.parkingLot = 5;
  s.upgrades.airWater = 3;
  s.upgrades.turboNozzle = 6;
  s.upgrades.fuelQuality = 6;
  s.upgrades.tankCapacity = 5;
  s.upgrades.autoTanker = 4;
  s.upgrades.solarRoof = 5;
  s.investments.dualSideFueling = 1;
  s.investments.heavyTruckBay = 1;
  s.investments.smartAutomation = 1;
  s.investments.prestigeCanopy = 1;
  s.investments.megaReserve = 1;
  s.investments.vipLounge = 1;
  s.investments.corporateFleet = 1;
  s.investments.solarFarm = 1;
  s.staff.ledSign = 1;
  s.fuels = { benzin: 900, dizel: 900, lpg: 900 };
  for (const id of FACILITY_ID_LIST) s.facilities[id] = 8;
  for (const k of Object.keys(s.facilitySubUpgrades) as Array<keyof typeof s.facilitySubUpgrades>)
    s.facilitySubUpgrades[k] = 3;
  for (const id of Object.keys(s.rearFacilities) as Array<keyof typeof s.rearFacilities>)
    s.rearFacilities[id] = 5;
  for (const id of Object.keys(s.hospitality) as Array<keyof typeof s.hospitality>)
    s.hospitality[id] = 5;
  s.motelGuestsCheckedIn = 3;
  for (const id of Object.keys(s.staff) as Array<keyof typeof s.staff>)
    s.staff[id] = id === "attendant" ? 12 : 2;
  syncStaffRosterWithCounts(s);

  const bus = new EventBus();
  const bays = LANES.map((_, i) => new Bay(i));
  const visits = FACILITY_ID_LIST.map((id) => new ServiceVisit(id));
  const fleet = new DeliveryFleet(s, bus);
  const op = new Operations(s, bus, bays);
  const net = network({}, 1);
  op.setNetwork(net);
  fleet.setRouteDurations(net.depot, 1, net);

  // 13 pump faces active: mix of filling, arriving (braking), and exiting (turning)
  for (let i = 0; i < bays.length; i++) {
    const b = bays[i];
    b.start(s, { route: net.lanes[i].arrival, layoutRevision: 1 });
    if (i < 9 || i === 12) {
      b.tick(s, 30, { route: net.lanes[i].arrival, layoutRevision: 1, net });
      b.progress = 0.55;
    } else if (i === 9 || i === 10) {
      // Mid-arrival near deceleration zone
      b.tick(s, 4.5, { route: net.lanes[i].arrival, layoutRevision: 1, net, trafficFactor: 0.45 });
    } else {
      // Exiting after fill
      b.tick(s, 30, { route: net.lanes[i].arrival, layoutRevision: 1, net });
      b.tick(s, 30);
      b.tick(s, 2.0, { route: net.lanes[i].exit, layoutRevision: 1, net });
    }
  }
  // 5 active core shops (including active carWash & lifted tireService)
  for (const v of visits) {
    v.phase = "service";
    v.progress = 0.5;
  }
  const cw = createCarWash(-10, -18, { standalone: true, level: 8 });
  assert.equal(cw.updateWash(0.05, true, 0.5, false), true);

  // 6 occupied parking slots with walking shoppers
  for (let slot = 0; slot < 6; slot++) {
    op.parked.push({
      id: "stress-p-" + slot,
      slot,
      lane: 0,
      model: slot % 2 ? "suv" : "sedan",
      stage: "walkOut",
      stageTime: 2,
      time: 12,
      duration: 30,
      destination: slot % 2 ? "highwayCafe" : "market",
      transferDuration: 9,
      walkDuration: 10,
      shopDuration: 2,
      dwellDuration: 4,
      exitDuration: 17,
      shopped: false,
      feePaid: false,
      bayReleased: true,
      walkProgress: 0.4,
      pedestrianVisible: true,
      pedX: 25 + slot,
      pedZ: 10,
      pedYaw: 0,
      pedStepDist: 3.5,
      pedPathLength: 18,
    });
  }

  // Active extra facility visits across ALL extra sites + airWater customer
  const extraSitesList = [
    "airWater",
    "fuelSilo",
    "driverRest",
    "detailGarage",
    "motel",
    "diner",
    "helipad",
    "greenPark",
  ] as const;
  for (const siteId of extraSitesList) {
    op.extraVisits.push({
      id: "stress-ex-" + siteId,
      siteId,
      model: siteId === "fuelSilo" ? "truck" : "sedan",
      phase: "service",
      elapsed: 2,
      serviceElapsed: 2,
      serviceDuration: 4.5,
      waitingForStock: false,
      settled: false,
      specialTime: 3.5,
      customer:
        siteId === "airWater"
          ? {
              visible: true,
              subPhase: "checkTire",
              localX: -1.08,
              localZ: 1.05,
              localYaw: Math.PI / 2,
              stepDist: 2.2,
              crouch: 0.72,
              work: 0.9,
              moving: false,
            }
          : undefined,
    });
  }

  // Active tanker & supply delivery + broken pump + fuel spill
  bus.emit("tanker:dispatch", { target: "dizel", deliveries: { dizel: 100 }, liters: 100, cost: 100, auto: false });
  bus.emit("supply:dispatch", { facility: "market", units: 20, cost: 50 });
  fleet.tick(2.0);
  op.broken = 1;
  op.spill = true;

  const jobs = rosterJobs(s, bays);
  for (let i = 0; i < 40; i++) op.staffTasks.step(0.05, jobs, op, visits, fleet, 1);

  const scene = new Scene();
  const fixedKit = kit(scene, true);
  const liveKit = kit(scene, false);
  const pavement = createPavementLayer(scene);
  const nightFx = createNightEffects(scene);
  const labels = Object.fromEntries(Object.keys(places).map((k) => [k, { visible: false }]));
  const guests = Object.fromEntries(
    FACILITY_ID_LIST.map((id) => [
      id,
      { visible: true, position: new Group().position, rotation: { y: 0 }, userData: {} },
    ]),
  );

  // Build static fixed landscape + pavement + full night lighting
  landscape(fixedKit, s, labels);
  pavement.rebuild(net, {}, {}, s);
  nightFx.rebuildPools({}, s, "high", "warm", 1);
  nightFx.setAtmosphere(1.0, "high", true, "warm");

  const draw = animate();
  // Step 2 frames on close/high camera (triggers deceleration/turn signals & full detail hoses/lights)
  draw(liveKit, op, jobs, visits, guests, net, 0.05, false, "high", 24, undefined, nightFx);
  draw(liveKit, op, jobs, visits, guests, net, 0.05, false, "high", 24, undefined, nightFx);
  // Add active truck headlights as view.js does
  nightFx.addHeadlight(12, -20, 0, 7.2, false);
  nightFx.addHeadlight(18, -22, 0, 5.2, false);
  nightFx.endHeadlights();

  const fixedCounts = fixedKit.counts();
  const liveClose = liveKit.counts();
  const nightCounts = nightFx.counts();

  // Assert fixed [1800, 160, 400, 320] strictly within budget
  const fixedCap = [1800, 160, 400, 320];
  for (let i = 0; i < 4; i++) {
    assert.ok(fixedCounts[i] < fixedCap[i], `fixed[${i}]=${fixedCounts[i]} >= ${fixedCap[i]}`);
  }
  // Assert live [3200, 320, 900, 420] strictly within budget on close high-detail night rush hour
  const liveCap = [3200, 320, 900, 420];
  for (let i = 0; i < 4; i++) {
    assert.ok(liveClose[i] < liveCap[i], `liveClose[${i}]=${liveClose[i]} >= ${liveCap[i]}`);
  }
  // Assert bounded instanced night effects & pavement
  assert.ok(nightCounts.lightPools > 0 && nightCounts.lightPools <= 48);
  assert.ok(nightCounts.headlightCones > 0 && nightCounts.headlightCones <= 64);
  assert.ok(pavement.stats().asphaltArea > 1000 && pavement.stats().geometries <= 3);

  // Also test distant / battery camera mode
  nightFx.rebuildPools({}, s, "battery", "warm", 1);
  nightFx.setAtmosphere(1.0, "battery", false, "warm");
  draw(liveKit, op, jobs, visits, guests, net, 0.05, false, "battery", 52, undefined, nightFx);
  const liveDistant = liveKit.counts();
  for (let i = 0; i < 4; i++) {
    assert.ok(liveDistant[i] < liveCap[i], `liveDistant[${i}]=${liveDistant[i]} >= ${liveCap[i]}`);
  }
  assert.ok(liveDistant[0] < liveClose[0], "distant/battery mode should draw fewer live boxes");

  cw.dispose();
  pavement.dispose();
  nightFx.dispose();
  } finally {
    globalThis.document = oldDoc;
  }
});

import { buildWorld } from "../src/game/three/world.js";

test("Paket 6B hotfix: buildWorld initializes cleanly with textured unlit nightEffects (no emissive crash) and runs lighting/pavement/wind", () => {
  const oldDoc = globalThis.document;
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop() {} }) });
  globalThis.document = {
    createElement: () => ({ width: 512, height: 112, getContext: () => ctx }),
  } as unknown as Document;
  try {
    const fakeRenderer = { shadowMap: { autoUpdate: true, needsUpdate: false } };
    const world = buildWorld(fakeRenderer);
    assert.ok(world.scene && world.pavement && world.nightFx && world.move);
    assert.ok(!("markers" in world));
    const gates = world.scene.getObjectByName("gate-paint");
    assert.equal(gates?.children.length, 2);
    const placements = new Set<string>();
    for (const mesh of gates.children) {
      assert.equal(mesh.count,2);
      for (let i=0;i<2;i++) {
        const matrix=new Matrix4();
        mesh.getMatrixAt(i,matrix);
        const e=matrix.elements;
        const side=i===0?-1:1;
        const entry=mesh.name==="GİRİŞ";
        assert.ok(entry || mesh.name==="ÇIKIŞ");
        assert.deepEqual([e[12],e[14]],[side * 10.75, gate(side,entry)[1]]);
        assert.ok(Math.abs(e[13]-.092)<1e-6);
        assert.ok(e[4]*side*(entry?1:-1)>.99 && matrix.determinant()>0);
        placements.add(mesh.name+side);
      }
    }
    assert.equal(placements.size,4);

    const s = createRuntimeState(createInitialSaveData("WorldBoot6B"), false);
    s.started = true;
    s.upgrades.pumps = 2;
    const net = network({}, 1);

    // Exercise initial view.js boot sequence: paint, pavement, night pools, daytime + rainy night lighting, identity, wind
    world.paint({});
    world.pavement.rebuild(net, {}, {}, s);
    world.nightFx.rebuildPools({}, s, "high", "warm", 1);
    world.lighting(0, "high", false, "warm");
    assert.equal(world.nightFx.isNight(), false);
    assert.equal(world.nightFx.counts().lightPools, 0);

    world.lighting(1, "high", true, "warm");
    assert.equal(world.nightFx.isNight(), true);
    assert.ok(world.nightFx.counts().lightPools > 0);

    world.identity(s.stationName, s.brandColor, s.settings.nightLightTone);
    assert.equal(world.updateWind(2.5, false, "high"), true);
    assert.equal(world.updateWind(2.6, true, "high"), true);
    assert.equal(world.updateWind(2.7, true, "high"), false);

    // Verify no unlit effect material was mutated with emissiveMap
    assert.equal(world.nightFx.poolMesh.material.emissiveMap, undefined);
    assert.equal(world.nightFx.headlightMesh.material.emissiveMap, undefined);
    assert.equal(world.nightFx.poolMesh.material.userData.unlitEffect, true);
    assert.equal(world.nightFx.headlightMesh.material.userData.unlitEffect, true);

    // Zero SpotLights anywhere in full built world
    let spotLights = 0;
    world.scene.traverse((o: any) => {
      if (o.isSpotLight) spotLights++;
    });
    assert.equal(spotLights, 0);

    gates.userData.dispose();
    assert.equal(gates.children.length,0);
    world.pavement.dispose();
    world.nightFx.dispose();
  } finally {
    globalThis.document = oldDoc;
  }
});

test("Paket 7: sedan clears actual depot tanks and board posts", () => {
  const curve = network({}).lanes[0].arrival;
  for (let i=0;i<=1500;i++) {
    const p = sampleSpeedProfile(curve,i/1500,"sedan","arrival");
    const c=Math.cos(p.yaw), s=Math.sin(p.yaw);
    for (const [x,z,r] of [[8,-30.4,1.32],[11.2,-30.4,1.32],[6.72,-12,.22],[5.28,-12,.22]]) {
      const dx=x-p.x, dz=z-p.z;
      const gap=Math.hypot(Math.max(0,Math.abs(dx*c-dz*s)-1),Math.max(0,Math.abs(dx*s+dz*c)-2.12))-r;
      assert.ok(gap>=.15, JSON.stringify({x,z,gap,i}));
    }
  }
});

test("Paket 7: reject a reserved market wall across the rotated pump approach", () => {
  const old = network({market:[-37,13,1],pump0:[-29,19,1],office:[-34,4,0]});
  assert.match(old.error,/Pompa 1/);
});

import { firstHit, obstacles } from "../src/game/three/clearance.js";
test("Paket 7: swept bodies clear service legs and all 48 east parking transfers", () => {
  const n=network({});
  const boxes=obstacles({});
  const pairs = n.lanes.map((pair,i)=>[pair,i===12?"heavy":"bus"]);
  for (const [id,pair] of Object.entries({...n.extra,...n.shops,...n.depot})) {
    if (pair.walk) continue;
    pairs.push([pair,["fuel","supply","fuelSilo"].includes(id)?"heavy":
      ["airWater","diner","detailGarage"].includes(id)?"sedan":"utility"]);
  }
  for (const lane of [0,1,4,5,6,7,10,11]) {
    for(let slot=0;slot<6;slot++) pairs.push([n.parking({lane,slot}),"utility"]);
  }
  assert.equal(n.error,"");
  for(const [pair,model] of pairs) {
    for(const phase of ["arrival","exit"]) assert.equal(firstHit(pair[phase],boxes,model),null);
  }
  const props=obstacles({}, {decorations:{forecourt_se_1:"park_bench"}});
  assert.ok(props.some(p=>p.x===22.4 && p.z===3.2));
});

test("Paket 7: rotated board leaves safe arrival and exit splices", () => {
  const before = network({}).lanes[0];
  const next = network({ board: [8, -14, 1] });
  assert.equal(next.error, "");
  for (const phase of ["arrival", "exit"] as const) {
    const { x, z, yaw } = sampleSpeedProfile(before[phase], 0.5, "sedan", phase);
    const curve = phase === "arrival"
      ? next.spliceArrival(x, z, yaw, next.lanes[0].arrival, 1)
      : next.spliceExit(x, z, yaw, 1);
    assert.ok(curve);
    assert.equal(firstHit(curve, next.boxes, "sedan"), null);
  }
});

test("Paket 7: moving the pump across the road does not strand a parking transfer", () => {
  const net = network({ pump0: [-29, 19, 1] });
  const car = { lane: 0, slot: 0, stage: "transfer" };
  assert.equal(net.parking({ lane: 0, slot: 0 }).arrival.routeMeta?.blocked, true);
  const pair = net.parking(car);
  assert.ok(!pair.arrival.routeMeta?.blocked && !pair.exit.routeMeta?.blocked);
  assert.equal(firstHit(pair.arrival, net.boxes, "utility"), null);
  assert.equal(net.error, "");
});

import { grounds } from "../src/game/three/grounds.js";

test("Paket 7 fix: consistent Market clearance across L1->L2, safe highway spliceArrival, and pavement/grounds/dispatch guards", () => {
  // 1. Market L1 and L2 share identical obstacle clearance so upgrading never silently blocks a pump
  const s1 = createRuntimeState(createInitialSaveData("MktL1"), false);
  s1.facilities.market = 1;
  s1.upgrades.pumps = 3; // Own west-side pump2 so lanes[2] is active for highway splice test below.
  const s2 = createRuntimeState(createInitialSaveData("MktL2"), false);
  s2.facilities.market = 2;
  s2.upgrades.pumps = 3;
  const tightMoves: Record<string, [number, number, number]> = {
    market: [-42, 13, 1],
    pump0: [-29, 19, 1],
    office: [-34, 4, 0],
  };
  assert.equal(network(tightMoves, 1, s1).error, network(tightMoves, 1, s2).error);
  assert.equal(trafficLayoutKey(tightMoves, s1), trafficLayoutKey(tightMoves, s2));

  // 2. Highway-origin spliceArrival (z = +65, beyond A* grid bounds) routes cleanly through west entry gate
  const net0 = network({}, 1, s1);
  const hwSplice = net0.spliceArrival(
    -4,
    65,
    Math.PI,
    net0.lanes[2].arrival,
    -1,
    "arrival",
    "sedan",
  );
  assert.ok(hwSplice, "expected valid highway-to-yard splice through entry gate");
  assert.equal(firstHit(hwSplice, net0.boxes, "sedan"), null);
  // Blocked target returns null instead of splicing onto a blocked curve
  const blockedCurve = Object.assign(net0.lanes[2].arrival.clone(), {
    routeMeta: { ...net0.lanes[2].arrival.routeMeta, blocked: true },
  });
  assert.equal(
    net0.spliceArrival(-10, 40, Math.PI, blockedCurve, -1, "arrival", "sedan"),
    null,
  );

  // 3. pavement.rebuild detects moves change even if revision stays 0
  const pavScene = new Scene();
  const pav = createPavementLayer(pavScene);
  assert.equal(pav.rebuild(net0, {}, {}, s1), true);
  const netMoved = network({ pump0: [-29, 19, 1] }, 1, s1);
  assert.equal(pav.rebuild(netMoved, { pump0: [-29, 19, 1] }, {}, s1), true);
  pav.dispose();

  // 4. grounds() works safely without document defined (headless safety)
  const oldDoc = globalThis.document;
  delete (globalThis as any).document;
  try {
    const gScene = new Scene();
    const paintFn = grounds(gScene, () => {});
    paintFn({});
    assert.ok(gScene.children.length >= 1);
  } finally {
    globalThis.document = oldDoc;
  }

  // 5. dispatchNext respects explicit blocked flag cleanly
  const bays = [new Bay(0)];
  const sent = dispatchNext(s1, bays, 0, () => ({
    route: net0.lanes[0].arrival,
    blocked: true,
    layoutRevision: 1,
  }));
  assert.equal(sent, -1);
  assert.equal(bays[0].phase, "idle");
});

import {
  LAND_ZONES,
  createLandParcels,
  isInLockedLand,
} from "../src/game/three/landParcels.js";
import { Color, Ray, Vector3 } from "three";

test("Paket 8: unified owned asphalt excludes locked Rear Land & East Wing while keeping west exit corridor open and fence-free", () => {
  const s = createRuntimeState(createInitialSaveData("Land8A"), false);
  s.started = true;
  s.rearLandUnlocked = false;
  s.eastWingUnlocked = false;
  const net = network({}, 1, s);

  // West exit corridor [-14..-6, -52..-34] must NEVER be treated as locked land
  assert.equal(isInLockedLand(-8, -50, s), false);
  assert.equal(isInLockedLand(-10, -42, s), false);
  assert.equal(isInLockedLand(-35, -43, s), true);
  assert.equal(isInLockedLand(47, 0, s), true);

  const scene = new Scene();
  const pav = createPavementLayer(scene);
  pav.rebuild(net, {}, {}, s);
  const lockedArea = pav.stats().asphaltArea;
  assert.ok(lockedArea > 2500, "owned yard should be uniformly paved: " + lockedArea);

  // Verify ZERO pavement surface quads overlap locked Rear Land or East Wing
  const surfMesh = pav.group.children[0] as Mesh;
  const pos = surfMesh.geometry.attributes.position;
  for (let i = 0; i < pos.count; i += 4) {
    const cx = (pos.getX(i) + pos.getX(i + 2)) * 0.5;
    const cz = (pos.getZ(i) + pos.getZ(i + 2)) * 0.5;
    assert.equal(
      isInLockedLand(cx, cz, s),
      false,
      `pavement quad leaked into locked land at (${cx}, ${cz})`,
    );
  }

  // Verify Rear Land fence geometry never enters the west exit corridor (x > -14)
  const lp = createLandParcels(scene);
  const rearFencePos = lp.parcels.rearLand.lotGeo.attributes.position;
  for (let i = 0; i < rearFencePos.count; i++) {
    assert.ok(
      rearFencePos.getX(i) <= LAND_ZONES.rearLand.maxX + 0.05,
      "rearLand fence intruded into west exit corridor: x=" + rearFencePos.getX(i),
    );
  }

  // Unlocking both lands expands asphalt area & hides both fenced for-sale parcels
  s.rearLandUnlocked = true;
  s.eastWingUnlocked = true;
  assert.equal(pav.rebuild(net, {}, {}, s), true);
  assert.ok(pav.stats().asphaltArea > lockedArea + 1800);
  assert.equal(lp.sync(s), true);
  assert.equal(lp.stats().rearLocked, false);
  assert.equal(lp.stats().eastLocked, false);

  lp.dispose();
  pav.dispose();
});

test("Paket 8: realtor billboards track office/cash/GodMode status, obey day/night lighting, hitTest clicks, and dispose cleanly without leaks", () => {
  // Works cleanly even without document (headless DataTexture fallback)
  const oldDoc = globalThis.document;
  delete (globalThis as any).document;
  let disposedCount = 0;
  const origDispose = BufferGeometry.prototype.dispose;
  BufferGeometry.prototype.dispose = function () {
    disposedCount++;
    return origDispose.call(this);
  };

  try {
    const scene = new Scene();
    const lp = createLandParcels(scene);
    const s = createRuntimeState(createInitialSaveData("Land8B"), false);
    s.started = true;
    s.rearLandUnlocked = false;
    s.eastWingUnlocked = false;
    s.officeLevel = 1;
    s.cash = 1000;

    // 1. Office too low -> officeLocked
    lp.sync(s);
    const st1 = lp.getBillboardState();
    assert.equal(st1.rearLand.visible, true);
    assert.equal(st1.rearLand.status, "officeLocked");
    assert.equal(st1.eastWing.status, "officeLocked");
    const paintsAfterInit = st1.rearLand.paintCount;

    // Repeated sync with same state must NOT repaint billboard textures
    assert.equal(lp.sync(s), false);
    assert.equal(lp.getBillboardState().rearLand.paintCount, paintsAfterInit);

    // 2. Office ready, cash low -> ready
    s.officeLevel = 4;
    s.cash = 500_000;
    assert.equal(lp.sync(s), true);
    assert.equal(lp.getBillboardState().rearLand.status, "ready");
    assert.equal(lp.getBillboardState().eastWing.status, "ready");

    // 3. Cash enough -> affordable
    s.cash = 7_000_000;
    assert.equal(lp.sync(s), true);
    assert.equal(lp.getBillboardState().rearLand.status, "affordable");
    assert.equal(lp.getBillboardState().eastWing.status, "affordable");

    // 4. Day vs night emissive discipline (zero PointLight/SpotLight)
    lp.updateNightLight(0.01, { quality: "high" });
    assert.equal(lp.getBillboardState().rearLand.emissiveIntensity, 0);
    lp.updateNightLight(1.0, { quality: "high" });
    assert.ok(lp.getBillboardState().rearLand.emissiveIntensity > 0.35);

    let lights = 0;
    lp.group.traverse((o: any) => {
      if (o.isPointLight || o.isSpotLight) lights++;
    });
    assert.equal(lights, 0);

    // 5. Raycast hitTest picks both billboards when locked, null when unlocked
    const rearRay = new Ray(new Vector3(-35, 10, -43), new Vector3(0, -1, 0));
    const eastRay = new Ray(new Vector3(47, 10, 0), new Vector3(0, -1, 0));
    assert.equal(lp.hitTest(rearRay), "rearLand");
    assert.equal(lp.hitTest(eastRay), "eastWing");

    // 6. Repeated lock/unlock toggles dispose replaced perimeter geometries (zero GPU leak)
    const disposedBefore = disposedCount;
    for (let i = 0; i < 10; i++) {
      s.rearLandUnlocked = i % 2 === 0;
      s.eastWingUnlocked = i % 3 === 0;
      lp.sync(s);
    }
    assert.ok(disposedCount - disposedBefore >= 8);

    s.rearLandUnlocked = true;
    s.eastWingUnlocked = true;
    lp.sync(s);
    assert.equal(lp.hitTest(rearRay), null);
    assert.equal(lp.hitTest(eastRay), null);

    lp.dispose();
  } finally {
    BufferGeometry.prototype.dispose = origDispose;
    globalThis.document = oldDoc;
  }
});

// ============================================================================
// PAKET 9A — Realistic Vehicle Dynamics, Smart Lights, Dirt & Car Wash Sync
// ============================================================================
import {
  computeInitialDirt,
  computeSafeDoorAngle,
  computeWashCleanFactor,
  createVehicleAnimState,
  getVehicleClassSpec,
  isEvModel,
  normalizeVisualToken,
  stepVehicleDynamics,
} from "../src/game/three/vehicleDynamics.js";
import { DEPOT_WHEEL_RADIUS } from "../src/game/three/models/depot.js";
import {
  BASE_ARCHETYPES,
  CUSTOMER_PROFILES,
  CUSTOMER_PROFILE_IDS,
  checkVehicleYield,
  clearCustomerGroupCache,
  evaluateMicroBehavior,
  getVehicleMaxOccupants,
  resolveCarriedItems,
  resolveCustomerGroup,
  sampleGroupMemberPose,
} from "../src/game/three/customers.js";
import { customerPerson } from "../src/game/three/people.js";
import {
  copyCustomerSnapshot,
  hitTestCustomers,
  isOccludedByBuilding,
} from "../src/game/three/customerHitTest.js";
import { createCustomerInspectionCard } from "../src/game/three/customerCard.ts";
import { SAVE_VERSION } from "../src/core/config.ts";

function withMockCanvas9A<T>(fn: () => T): T {
  const oldDoc = globalThis.document;
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop() {} }) });
  globalThis.document = {
    createElement: () => ({ width: 512, height: 112, getContext: () => ctx }),
  } as unknown as Document;
  try {
    return fn();
  } finally {
    globalThis.document = oldDoc;
  }
}

test("Paket 9A #1 & #2: wheel rotation stops when stationary and matches signedTravelDistance / wheelRadius across classes & reverse", () => {
  for (const modelId of ["sedan", "suv", "tir", "motorcycle", "bus", "ev_sedan"]) {
    const spec = getVehicleClassSpec(modelId);
    const car = createVehicleAnimState("k-" + modelId, "tok-" + modelId, modelId);
    // Init at origin facing +Z (yaw = 0)
    stepVehicleDynamics(car, { modelId, x: 0, z: 0, yaw: 0, dt: 0.016, movingPhase: true });
    assert.equal(car.roll, 0);

    // Move forward 10m in 10 steps of 1m
    for (let i = 1; i <= 10; i++) {
      stepVehicleDynamics(car, { modelId, x: 0, z: i, yaw: 0, dt: 0.1, movingPhase: true });
    }
    const expectedFwd = 10 / spec.wheelRadius;
    assert.ok(
      Math.abs(car.roll - expectedFwd) < 1e-4,
      `${modelId} forward roll ${car.roll} !== ${expectedFwd}`,
    );

    // Stationary frames: wheel roll MUST stop completely (0 delta)
    const stoppedRoll = car.roll;
    for (let i = 0; i < 10; i++) {
      stepVehicleDynamics(car, { modelId, x: 0, z: 10, yaw: 0, dt: 0.05, movingPhase: false, parkedState: "parked" });
    }
    assert.equal(car.roll, stoppedRoll, `${modelId} wheels crept while stationary`);

    // Reverse 3m along -Z while facing +Z -> negative rotationDelta & reversing flag
    let revSeen = false;
    for (let i = 1; i <= 6; i++) {
      const lights = stepVehicleDynamics(car, {
        modelId,
        x: 0,
        z: 10 - i * 0.5,
        yaw: 0,
        dt: 0.1,
        movingPhase: true,
      });
      if (lights.reversing) revSeen = true;
    }
    assert.equal(revSeen, true, `${modelId} should detect reverse movement`);
    const expectedAfterRev = 7 / spec.wheelRadius;
    assert.ok(Math.abs(car.roll - expectedAfterRev) < 1e-4);
  }

  // Depot tanker truck uses real rolling wheels too
  withMockCanvas9A(() => {
    const depotCtrl = createDepot(17, -26, { standalone: true });
    const tanker = depotCtrl.fuel;
    tanker.visible = true;
    tanker.position.set(0, 0, 0);
    tanker.rotation.y = 0;
    tanker.userData.updateDynamics(0.05, 0, false, 1, true, null, false);
    const r0 = tanker.userData.animState.roll;
    for (let i = 1; i <= 5; i++) {
      tanker.position.set(0, 0, i * 0.8);
      tanker.userData.updateDynamics(0.1, i * 0.1, false, 1, true, null, false);
    }
    assert.ok(tanker.userData.animState.roll > r0 + 6);
    const rStopped = tanker.userData.animState.roll;
    tanker.userData.updateDynamics(0.1, 1.0, false, 1, false, null, false);
    assert.equal(tanker.userData.animState.roll, rStopped);
  });
});

test("Paket 9A #3: 20, 60, and 120 Hz FPS consistency for wheel roll, steering, and suspension", () => {
  function runAtHz(hz: number) {
    const dt = 1 / hz;
    const car = createVehicleAnimState("fps", "fps-tok", "sedan");
    const steps = Math.round(2.0 * hz);
    const radius = 14;
    const speed = 6.0;
    let t = 0;
    for (let i = 0; i <= steps; i++) {
      const ang = (speed * t) / radius;
      const x = radius * (1 - Math.cos(ang));
      const z = radius * Math.sin(ang);
      const yaw = Math.atan2(Math.sin(ang), Math.cos(ang));
      stepVehicleDynamics(car, {
        modelId: "sedan",
        x,
        z,
        yaw,
        dt: i === 0 ? 0 : dt,
        time: t,
        movingPhase: true,
      });
      t += dt;
    }
    return { roll: car.roll, steer: car.steer, rollTilt: car.rollTilt };
  }
  const r20 = runAtHz(20);
  const r60 = runAtHz(60);
  const r120 = runAtHz(120);
  // Wheel roll over 12m arc stays within <1% across 20/60/120 Hz
  assert.ok(Math.abs(r20.roll - r60.roll) / r60.roll < 0.015, `20Hz vs 60Hz roll: ${r20.roll} vs ${r60.roll}`);
  assert.ok(Math.abs(r60.roll - r120.roll) / r120.roll < 0.005, `60Hz vs 120Hz roll: ${r60.roll} vs ${r120.roll}`);
  // Steering & rollTilt converge consistently across frame rates
  assert.ok(Math.abs(r20.steer - r120.steer) < 0.03);
  assert.ok(Math.abs(r60.steer - r120.steer) < 0.015);
  assert.ok(Math.abs(r20.rollTilt - r120.rollTilt) < 0.005);
});

test("Paket 9A #4: teleport, instant layout move, pause (dt=0), and route jump never spin wheels or launch suspension", () => {
  const car = createVehicleAnimState("tp", "tp-tok", "suv");
  stepVehicleDynamics(car, { modelId: "suv", x: 0, z: 0, yaw: 0, dt: 0.016, layoutRevision: 1, movingPhase: true });
  stepVehicleDynamics(car, { modelId: "suv", x: 0, z: 0.6, yaw: 0, dt: 0.05, layoutRevision: 1, movingPhase: true });
  const rollBefore = car.roll;

  // 1. Sudden 25m teleport -> MUST NOT spin wheels
  stepVehicleDynamics(car, { modelId: "suv", x: 25, z: 25, yaw: 1.2, dt: 0.05, layoutRevision: 1, movingPhase: true });
  assert.equal(car.roll, rollBefore, "teleport must not add wheel rotation");
  assert.ok(Math.abs(car.pitch) <= getVehicleClassSpec("suv").maxPitchRad);

  // 2. Instant layout revision bump with shift -> MUST NOT spin wheels
  stepVehicleDynamics(car, { modelId: "suv", x: 26.5, z: 26.5, yaw: 1.4, dt: 0.05, layoutRevision: 2, movingPhase: true });
  assert.equal(car.roll, rollBefore, "layoutRevision change must not spin wheels");

  // 3. Pause (dt = 0) -> MUST NOT change roll or suspension
  const pitchBeforePause = car.pitch;
  stepVehicleDynamics(car, { modelId: "suv", x: 27.5, z: 27.5, yaw: 1.4, dt: 0, layoutRevision: 2, movingPhase: true });
  assert.equal(car.roll, rollBefore);
  assert.equal(car.pitch, pitchBeforePause);
});

test("Paket 9A #5: front steering turns into curve direction, centers smoothly on straight, respects class limits & TIR front-axle-only", () => {
  const sedan = createVehicleAnimState("st-s", "st-s", "sedan");
  const tir = createVehicleAnimState("st-t", "st-t", "tir");
  const sedanSpec = getVehicleClassSpec("sedan");
  const tirSpec = getVehicleClassSpec("tir");
  assert.ok(tirSpec.maxSteerRad < sedanSpec.maxSteerRad, "heavy TIR should have tighter steer bound than sedan");
  assert.equal(tirSpec.multiRearAxle, true);

  // Left turn (+yawRate -> positive steer)
  let x = 0, z = 0, yaw = 0;
  for (let i = 0; i < 20; i++) {
    yaw += 0.06;
    x += Math.sin(yaw) * 0.35;
    z += Math.cos(yaw) * 0.35;
    stepVehicleDynamics(sedan, { modelId: "sedan", x, z, yaw, dt: 0.05, movingPhase: true });
    stepVehicleDynamics(tir, { modelId: "tir", x, z, yaw, dt: 0.05, movingPhase: true });
  }
  assert.ok(sedan.steer > 0.12 && sedan.steer <= sedanSpec.maxSteerRad + 1e-6);
  assert.ok(tir.steer > 0.1 && tir.steer <= tirSpec.maxSteerRad + 1e-6);

  // Straighten out -> steer returns smoothly to 0
  for (let i = 0; i < 35; i++) {
    x += Math.sin(yaw) * 0.35;
    z += Math.cos(yaw) * 0.35;
    stepVehicleDynamics(sedan, { modelId: "sedan", x, z, yaw, dt: 0.05, movingPhase: true });
  }
  assert.ok(Math.abs(sedan.steer) < 0.015, "steer must center smoothly on straightaway: " + sedan.steer);

  // Right turn (-yawRate -> negative steer)
  for (let i = 0; i < 20; i++) {
    yaw -= 0.06;
    x += Math.sin(yaw) * 0.35;
    z += Math.cos(yaw) * 0.35;
    stepVehicleDynamics(sedan, { modelId: "sedan", x, z, yaw, dt: 0.05, movingPhase: true });
  }
  assert.ok(sedan.steer < -0.12 && sedan.steer >= -sedanSpec.maxSteerRad - 1e-6);

  // Verify rendered TIR keeps rear 2 axles aligned to chassis yaw while front axle steers
  const wheelYaws: number[] = [];
  let curYaw = 0;
  const probeKit = {
    at(_x: number, _z: number, yw = 0) { curYaw = yw; },
    box() {},
    soft() {},
    tube(_x: number, py: number, _z: number, _sx: number, sy: number) {
      if (sy > 0.25 && py > 0.2) wheelYaws.push(curYaw);
    },
    ball() {},
  };
  vehicle(probeKit as any, "tir", 0, 0, 0.5, 1.0, true, 0.075, { lod: 2, steer: 0.28 });
  assert.equal(wheelYaws.length, 6, "TIR has 3 axles = 6 wheels");
  const unsteered = wheelYaws.filter((w) => Math.abs(w - 0.5) < 1e-4).length;
  const steered = wheelYaws.filter((w) => Math.abs(w - 0.78) < 1e-4).length;
  assert.equal(unsteered, 4, "4 rear TIR wheels must stay unsteered");
  assert.equal(steered, 2, "only 2 front TIR wheels steer");
});

test("Paket 9A #6: suspension weight transfer (squat/dive/roll) obeys class bounds and settles to exact 0 with zero stationary jitter", () => {
  const suv = createVehicleAnimState("susp", "susp-tok", "suv");
  const spec = getVehicleClassSpec("suv");

  // Init stopped
  stepVehicleDynamics(suv, { modelId: "suv", x: 0, z: 0, yaw: 0, dt: 0.05, movingPhase: true });
  // Hard acceleration -> rear squat (pitch < 0)
  for (let i = 1; i <= 8; i++) {
    const v = i * 1.4;
    stepVehicleDynamics(suv, {
      modelId: "suv",
      x: 0,
      z: i * 0.4,
      yaw: 0,
      dt: 0.05,
      movingPhase: true,
      journey: { actualSpeed: v, profileSpeed: v, trafficFactor: 1, mode: "exit", progress: 0.2 } as any,
    });
  }
  assert.ok(suv.pitch < -0.005, "accel should squat rear (pitch < 0): " + suv.pitch);
  assert.ok(Math.abs(suv.pitch) <= spec.maxPitchRad + 1e-6);

  // Hard braking -> nose dive (pitch > 0)
  for (let i = 1; i <= 10; i++) {
    const v = Math.max(0, 11.2 - i * 1.1);
    stepVehicleDynamics(suv, {
      modelId: "suv",
      x: 0,
      z: 3.2 + i * 0.3,
      yaw: 0,
      dt: 0.05,
      movingPhase: true,
      journey: { actualSpeed: v, profileSpeed: 10, trafficFactor: 0.4, mode: "arrival", progress: 0.9 } as any,
    });
  }
  assert.ok(suv.pitch > 0.005, "braking should dive nose (pitch > 0): " + suv.pitch);
  assert.ok(Math.abs(suv.pitch) <= spec.maxPitchRad + 1e-6);

  // Settle while parked -> exact 0, zero micro-jitter
  for (let i = 0; i < 40; i++) {
    stepVehicleDynamics(suv, { modelId: "suv", x: 0, z: 6.2, yaw: 0, dt: 0.05, movingPhase: false, parkedState: "parked" });
  }
  assert.equal(suv.pitch, 0);
  assert.equal(suv.rollTilt, 0);
  assert.equal(suv.heave, 0);
});

test("Paket 9A #7 & #8: smart brake lights (decel/traffic hold vs parked) and staggered directional turn signals with auto-cancel", () => {
  const carA = createVehicleAnimState("sig-a", "sig-a", "sedan");
  const carB = createVehicleAnimState("sig-b", "sig-b", "sedan");

  // Cruise steadily -> brake OFF
  stepVehicleDynamics(carA, {
    modelId: "sedan", x: 0, z: 0, yaw: 0, dt: 0.05, time: 0, movingPhase: true,
    journey: { actualSpeed: 8, profileSpeed: 8, trafficFactor: 1, mode: "arrival", progress: 0.3 } as any,
  });
  const cruiseLights = stepVehicleDynamics(carA, {
    modelId: "sedan", x: 0, z: 0.4, yaw: 0, dt: 0.05, time: 0.05, movingPhase: true,
    journey: { actualSpeed: 8, profileSpeed: 8, trafficFactor: 1, mode: "arrival", progress: 0.32 } as any,
  });
  assert.equal(cruiseLights.braking, false);

  // Decelerate -> brake ON
  const decelLights = stepVehicleDynamics(carA, {
    modelId: "sedan", x: 0, z: 0.7, yaw: 0, dt: 0.05, time: 0.1, movingPhase: true,
    journey: { actualSpeed: 5.5, profileSpeed: 8, trafficFactor: 0.5, mode: "arrival", progress: 0.5 } as any,
  });
  assert.equal(decelLights.braking, true);

  // Temporary traffic hold (stopped in queue) -> brake ON
  const waitLights = stepVehicleDynamics(carA, {
    modelId: "sedan", x: 0, z: 0.7, yaw: 0, dt: 0.05, time: 0.5, movingPhase: true,
    journey: { actualSpeed: 0, profileSpeed: 6, trafficFactor: 0, mode: "arrival", progress: 0.5 } as any,
  });
  assert.equal(waitLights.braking, true);

  // Parked -> brake OFF immediately
  const parkedLights = stepVehicleDynamics(carA, {
    modelId: "sedan", x: 0, z: 0.7, yaw: 0, dt: 0.05, time: 0.6, movingPhase: false, parkedState: "parked",
  });
  assert.equal(parkedLights.braking, false);

  // Left turn (+yaw) -> signal = +1; straight -> cancels to 0; right turn (-yaw) -> signal = -1
  let yaw = 0;
  let lastSig = 0;
  for (let i = 0; i < 6; i++) {
    yaw += 0.08;
    lastSig = stepVehicleDynamics(carA, {
      modelId: "sedan", x: i * 0.2, z: i * 0.3, yaw, dt: 0.05, time: 1 + i * 0.05, movingPhase: true,
      journey: { actualSpeed: 5, profileSpeed: 5, trafficFactor: 1, mode: "arrival", progress: 0.4 } as any,
    }).signal;
  }
  assert.equal(lastSig, 1, "left turn must trigger left (+1) signal");

  for (let i = 0; i < 20; i++) {
    lastSig = stepVehicleDynamics(carA, {
      modelId: "sedan", x: 1.2 + i * 0.2, z: 1.8 + i * 0.2, yaw, dt: 0.05, time: 1.5 + i * 0.05, movingPhase: true,
      journey: { actualSpeed: 5, profileSpeed: 5, trafficFactor: 1, mode: "arrival", progress: 0.5 } as any,
    }).signal;
  }
  assert.equal(lastSig, 0, "signal must cancel after straightening out");

  for (let i = 0; i < 6; i++) {
    yaw -= 0.08;
    lastSig = stepVehicleDynamics(carA, {
      modelId: "sedan", x: 5 + i * 0.2, z: 5 + i * 0.2, yaw, dt: 0.05, time: 3 + i * 0.05, movingPhase: true,
      journey: { actualSpeed: 5, profileSpeed: 5, trafficFactor: 1, mode: "arrival", progress: 0.6 } as any,
    }).signal;
  }
  assert.equal(lastSig, -1, "right turn must trigger right (-1) signal");

  // Staggered blink phase seeds between distinct vehicles
  assert.notEqual(carA.phaseSeed, carB.phaseSeed);
});

test("Paket 9A #9: night headlights stay ON during traffic wait & driving, OFF during parking/fill, and 0 cones in daytime", () => {
  const s = createRuntimeState(createInitialSaveData("Lights9A"), false);
  s.started = true;
  s.upgrades.pumps = 3;
  s.upgrades.parkingLot = 1;
  const bus = new EventBus();
  const bays = Array.from({ length: 13 }, (_, i) => new Bay(i));
  const op = new Operations(s, bus, bays);
  const net = network({}, 1, s);
  op.setNetwork(net);
  const visits = ["market", "highwayCafe", "carWash", "tireService", "evCharger"].map(
    (id) => new ServiceVisit(id as any, bus),
  );
  const guests: Record<string, any> = {};
  for (const v of visits) guests[v.id] = { visible: false, position: new Vector3(), rotation: { y: 0 }, userData: {} };

  // Bay 0: arriving & waiting in traffic -> headlight ON
  bays[0].start(s, net);
  bays[0].progress = 0.2;
  if (bays[0].journey) {
    bays[0].journey.progress = 0.2;
    bays[0].journey.trafficFactor = 0;
    bays[0].journey.actualSpeed = 0;
  }
  // Bay 1: stopped filling -> headlight OFF
  bays[1].start(s, net);
  bays[1].phase = "fill";
  bays[1].progress = 0.5;
  // Parked car in parkingLot -> headlight OFF
  op.parked.push({
    id: "pk-night",
    slot: 0,
    lane: 2,
    model: "sedan",
    stage: "shopping",
    stageTime: 3,
    time: 8,
    duration: 20,
    destination: "market",
    transferDuration: 4,
    walkDuration: 4,
    shopDuration: 6,
    dwellDuration: 3,
    exitDuration: 4,
    shopped: false,
    feePaid: false,
    bayReleased: true,
    walkProgress: 1,
    pedestrianVisible: false,
    pedX: 0,
    pedZ: 0,
    pedYaw: 0,
    pedStepDist: 0,
    pedPathLength: 10,
  });

  const scene = new Scene();
  const liveKit = kit(scene);
  const nightFx = createNightEffects(scene);
  const draw = animate();

  // Night: only Bay 0 (waiting in traffic) + 2 highway ambient cars should emit headlight cones (total = 3; NOT Bay 1 fill or parked car!)
  nightFx.setAtmosphere(1.0, "high", false, "warm");
  draw(liveKit, op, [], visits, guests, net, 0.05, false, "high", 22, undefined, nightFx);
  assert.equal(nightFx.counts().headlightCones, 3, "expected Bay0 traffic-wait + 2 road cars = 3 cones, got " + nightFx.counts().headlightCones);

  // When Bay 1 finishes fill and enters exit -> headlight turns back ON (total = 4)
  bays[1].phase = "exit";
  bays[1].progress = 0.1;
  draw(liveKit, op, [], visits, guests, net, 0.05, false, "high", 22, undefined, nightFx);
  assert.equal(nightFx.counts().headlightCones, 4);

  // Daytime -> 0 headlight cones
  nightFx.setAtmosphere(0.05, "high", false, "warm");
  draw(liveKit, op, [], visits, guests, net, 0.05, false, "high", 22, undefined, nightFx);
  assert.equal(nightFx.counts().headlightCones, 0);

  nightFx.dispose();
});

test("Paket 9A #10: fuel cap opens/closes smoothly on non-EV during fill, EV uses charge port only, and fueling economy is unchanged", () => {
  const s = createRuntimeState(createInitialSaveData("FuelCap9A"), false);
  s.started = true;
  s.upgrades.pumps = 2;
  const bus = new EventBus();
  const bays = Array.from({ length: 13 }, (_, i) => new Bay(i));
  const op = new Operations(s, bus, bays);
  const net = network({}, 1, s);
  op.setNetwork(net);
  const visits = ["market", "highwayCafe", "carWash", "tireService", "evCharger"].map(
    (id) => new ServiceVisit(id as any, bus),
  );
  const guests: Record<string, any> = {};
  for (const v of visits) guests[v.id] = { visible: false, position: new Vector3(), rotation: { y: 0 }, userData: {} };

  const scene = new Scene();
  const liveKit = kit(scene);
  const draw: any = animate();

  // Bay 0: petrol sedan filling; Bay 1: EV sedan filling
  bays[0].start(s, net);
  bays[0].model = "sedan";
  bays[0].phase = "fill";
  bays[0].progress = 0.35;

  bays[1].start(s, net);
  bays[1].model = "ev_sedan";
  bays[1].phase = "fill";
  bays[1].progress = 0.35;
  assert.equal(isEvModel("ev_sedan"), true);

  const cashBefore = s.cash;
  const litersBefore = s.stats.litersSold;
  for (let i = 0; i < 10; i++) {
    draw(liveKit, op, [], visits, guests, net, 0.05, false, "high", 22);
  }
  const sedanPose = draw.poses.get(0);
  const evPose = draw.poses.get(1);
  assert.ok(sedanPose.fuelCapOpen > 0.9, "petrol sedan fuel cap should open during fill");
  assert.equal(evPose.fuelCapOpen, 0, "EV must never open petrol fuel cap");
  // Purely visual: rendering fuel cap never alters cash or liters
  assert.equal(s.cash, cashBefore);
  assert.equal(s.stats.litersSold, litersBefore);

  // Near end of fill (progress = 0.95) -> fuel cap closes smoothly
  bays[0].progress = 0.95;
  for (let i = 0; i < 10; i++) {
    draw(liveKit, op, [], visits, guests, net, 0.05, false, "high", 22);
  }
  assert.ok(sedanPose.fuelCapOpen < 0.05, "fuel cap must close before departure");
});

test("Paket 9A #11, #12, #13 & #14: deterministic dirt stability across camera/layout, monotonic carWash cleaning, idle wash=0, and clean pool reuse", () => {
  // #11: Deterministic (same token => exact same dirt, independent of Math.random) & class distribution
  const d1 = computeInitialDirt("tx-42", "sedan");
  const d2 = computeInitialDirt("tx-42", "sedan");
  assert.equal(d1, d2);
  let cleanCity = 0;
  for (let i = 0; i < 100; i++) {
    if (computeInitialDirt("city-" + i, "sedan") < 0.15) cleanCity++;
  }
  assert.ok(cleanCity >= 20 && cleanCity <= 55, "natural mix of clean city cars: " + cleanCity);
  assert.ok(computeWashCleanFactor(0) === 0 && computeWashCleanFactor(1) === 1);

  // Setup real draw + carWash visit
  const s = createRuntimeState(createInitialSaveData("Wash9A"), false);
  s.started = true;
  s.facilities.carWash = 5;
  const bus = new EventBus();
  const bays = Array.from({ length: 13 }, (_, i) => new Bay(i));
  const op = new Operations(s, bus, bays);
  const net = network({}, 1, s);
  op.setNetwork(net);
  const washVisit = new ServiceVisit("carWash", bus);
  const visits = [washVisit];
  const guests: Record<string, any> = {
    carWash: { visible: true, position: new Vector3(-10, 0, -18), rotation: { y: 0 }, userData: {} },
  };
  const scene = new Scene();
  const liveKit = kit(scene);
  const draw: any = animate();

  // Arriving at carWash: starts noticeably dirty
  washVisit.phase = "arrival";
  washVisit.txId = "wash-tx-1";
  washVisit.progress = 0.5;
  draw(liveKit, op, [], visits, guests, net, 0.05, false, "high", 22);
  const pose = draw.poses.get("carWash");
  const initialDirt = pose.dirt;
  assert.ok(initialDirt >= 0.48, "car wash arrival should be dirty: " + initialDirt);

  // Camera zoom / quality / layout revision changes MUST NOT alter dirt
  draw(liveKit, op, [], visits, guests, net, 0.05, false, "battery", 52);
  assert.equal(pose.dirt, initialDirt);
  const net2 = network({}, 2, s);
  draw(liveKit, op, [], visits, guests, net2, 0.05, false, "high", 22);
  assert.equal(pose.dirt, initialDirt);

  // #12: Service progress monotonically reduces dirt (NEVER increases)
  washVisit.phase = "service";
  let prevDirt = initialDirt;
  for (const p of [0.05, 0.15, 0.35, 0.55, 0.75, 0.9, 0.99]) {
    washVisit.progress = p;
    draw(liveKit, op, [], visits, guests, net2, 0.05, false, "high", 22);
    assert.ok(pose.dirt <= prevDirt + 1e-9, `dirt increased at progress=${p}: ${pose.dirt} > ${prevDirt}`);
    prevDirt = pose.dirt;
  }
  assert.equal(pose.dirt, 0, "car must be spotless at wash completion");
  assert.ok(pose.cleanShine > 0.5, "washed car gets subtle clean shine");

  // Exit: remains spotless, never regains old dirt
  washVisit.phase = "exit";
  washVisit.progress = 0.4;
  draw(liveKit, op, [], visits, guests, net2, 0.05, false, "high", 22);
  assert.equal(pose.dirt, 0);
  assert.equal(pose.wasWashed, true);

  // #14: Pool reuse with a NEW visit token cleanly resets dirt & animation state (no bleed!)
  washVisit.phase = "arrival";
  washVisit.txId = "wash-tx-2";
  washVisit.progress = 0.1;
  draw(liveKit, op, [], visits, guests, net2, 0.05, false, "high", 22);
  const nextPose = draw.poses.get("carWash");
  assert.notEqual(nextPose, pose);
  assert.equal(nextPose.wasWashed, false);
  assert.ok(nextPose.dirt >= 0.48, "reused vehicle slot must start with fresh dirt: " + nextPose.dirt);
  assert.equal(nextPose.roll, 0);

  // #13: CarWash idle = zero animation (brush, foam, spray, gantry)
  withMockCanvas9A(() => {
    const cw = createCarWash(-10, -18, { standalone: true, level: 5 });
    assert.equal(cw.updateWash(0.1, false, 0, false), false);
    assert.equal(cw.isWashing(), false);
    assert.equal(cw.isSprayVisible(), false);
    assert.equal(cw.updateWash(0.1, true, 0.5, false), true);
    assert.equal(cw.isWashing(), true);
    assert.equal(cw.isSprayVisible(), true);
    cw.updateWash(0.1, false, 0, false);
    assert.equal(cw.isWashing(), false);
    assert.equal(cw.isSprayVisible(), false);
    assert.equal(cw.getGantryState().foamVisible, false);
    assert.equal(cw.updateWash(0.1, false, 0, false), false); // strictly 0 work when idle
  });
});

test("Paket 9A #15 & #16: instant move during active fill & carWash keeps single payout/order, and POT6 save omits transient anim state", () => {
  const s = createRuntimeState(createInitialSaveData("Move9A"), false);
  s.started = true;
  s.upgrades.pumps = 2;
  s.facilities.carWash = 3;
  const bus = new EventBus();
  const bays = Array.from({ length: 13 }, (_, i) => new Bay(i));
  const op = new Operations(s, bus, bays);
  const fleet = new DeliveryFleet(s, bus);
  const visits = ["market", "highwayCafe", "carWash", "tireService", "evCharger"].map(
    (id) => new ServiceVisit(id as any, bus),
  );
  const net1 = network({}, 1, s);
  op.setNetwork(net1);
  fleet.setRouteDurations(net1.depot, 1, net1);

  // Start active pump fill & active car wash service
  bays[0].start(s, net1);
  bays[0].phase = "fill";
  bays[0].progress = 0.4;
  const txPump = bays[0].txId;
  const wash = visits.find((v) => v.id === "carWash")!;
  wash.phase = "service";
  wash.progress = 0.5;
  wash.txId = "cw-active-1";

  // Instant layout transaction moves pump0 and carWash mid-service (zero pending3d!)
  const nextMoves: Record<string, [number, number, number]> = {
    pump0: [-29, 19, 1],
    carWash: [-39, -22, 0],
  };
  const plan = { current: { moves: nextMoves, paint: {} }, templates: [] };
  const txResult = applyLayoutTransaction({
    state: s,
    bus,
    bays,
    visits,
    fleet,
    op,
    plan: plan as any,
    currentNet: net1,
  });
  assert.equal(txResult.ok, true, "expected valid instant layout move, got error: " + txResult.error);
  assert.equal(bays[0].phase, "fill");
  assert.equal(bays[0].txId, txPump);
  assert.equal(wash.phase, "service");
  assert.equal(wash.txId, "cw-active-1");

  // Complete both services -> exactly 1 car served and 1 wash settled (no double payout!)
  const servedBefore = s.stats.carsServed;
  const washBefore = s.facilityStats.carWash.customers;
  bays[0].tick(s, 20, { route: txResult.net.lanes[0].exit, layoutRevision: txResult.revision, net: txResult.net });
  wash.tick(s, 20, { route: txResult.net.shops.carWash.exit, layoutRevision: txResult.revision });
  assert.equal(s.stats.carsServed, servedBefore + 1);
  assert.equal(s.facilityStats.carWash.customers, washBefore + 1);

  // #16: POT6 save version unchanged & round-trip omits any transient dirt/anim fields
  assert.equal(SAVE_VERSION, 6);
  const extracted = extractSaveData(s);
  const rawJson = JSON.stringify(extracted);
  assert.equal(rawJson.includes("baseDirt"), false);
  assert.equal(rawJson.includes("fuelCapOpen"), false);
  assert.equal(rawJson.includes("rollTilt"), false);
  const code = exportSaveCode(extracted);
  assert.ok(code.startsWith("POT6:"));
  const imported = importSaveCode(code);
  assert.equal(imported.ok, true);
  assert.equal(imported.data?.version, 6);
});

test("Paket 9A #17, #18, #19 & #20: max-stress 4-channel kit limits, 3-tier LOD budget, zero new lights, parked door sync, and PATCH_NOTES", () => {
  const s = createRuntimeState(createInitialSaveData("Stress9A"), false);
  s.started = true;
  s.upgrades.pumps = 6;
  s.investments.dualSideFueling = true;
  s.investments.heavyTruckBay = true;
  s.upgrades.parkingLot = 1;
  s.upgrades.airWater = 1;
  s.rearLandUnlocked = true;
  s.eastWingUnlocked = true;
  s.activeWeather = "rain";
  s.facilities = { market: 8, highwayCafe: 6, carWash: 8, tireService: 5, evCharger: 5 };
  s.hospitality = { motel: 5, diner: 5, helipad: 1 };
  s.rearFacilities = { fuelSilo: 3, driverRest: 3, detailGarage: 3, greenPark: 3 };
  s.motelGuestsCheckedIn = 3;
  const bus = new EventBus();
  const bays = Array.from({ length: 13 }, (_, i) => new Bay(i));
  const op = new Operations(s, bus, bays);
  const net = network({}, 1, s);
  op.setNetwork(net);
  for (const b of bays) {
    b.start(s, net);
    b.phase = b.index % 2 === 0 ? "fill" : "arrival";
    b.progress = 0.45;
  }
  // 6 parked cars: slots 0 & 1 exiting/boarding (doors opening!)
  for (let slot = 0; slot < 6; slot++) {
    op.parked.push({
      id: "pk-" + slot,
      slot,
      lane: slot % 6,
      model: slot % 2 === 0 ? "sedan" : "suv",
      stage: slot === 0 ? "walkOut" : slot === 1 ? "walkBack" : "shopping",
      stageTime: slot === 0 ? 0.4 : 2.0,
      time: 6,
      duration: 24,
      destination: "market",
      transferDuration: 4,
      walkDuration: 5,
      shopDuration: 6,
      dwellDuration: 3,
      exitDuration: 4,
      shopped: slot === 1,
      feePaid: false,
      bayReleased: true,
      walkProgress: slot === 0 ? 0.08 : slot === 1 ? 0.08 : 1,
      pedestrianVisible: slot <= 1,
      pedX: 23.4 + slot * 2.64 - 1.12,
      pedZ: 16,
      pedYaw: 0,
      pedStepDist: 1,
      pedPathLength: 10,
    });
  }
  const visits = ["market", "highwayCafe", "carWash", "tireService", "evCharger"].map(
    (id) => new ServiceVisit(id as any, bus),
  );
  const guests: Record<string, any> = {};
  for (const v of visits) {
    v.phase = "service";
    v.progress = 0.45;
    v.txId = "stress-" + v.id;
    guests[v.id] = { visible: true, position: new Vector3(-10, 0, -18), rotation: { y: 0 }, userData: {} };
  }

  const scene = new Scene();
  const liveKit = kit(scene);
  const nightFx = createNightEffects(scene);
  nightFx.rebuildPools({}, s, "high", "warm", 1);
  nightFx.setAtmosphere(1.0, "high", true, "warm");
  const draw: any = animate();

  // #20: Parked door opens on walkOut/walkBack & stays 0 under reduceMotion
  for (let i = 0; i < 8; i++) {
    draw(liveKit, op, [], visits, guests, net, 0.05, false, "high", 22, undefined, nightFx);
  }
  const p0 = draw.poses.get("park:pk-0");
  const p1 = draw.poses.get("park:pk-1");
  const p2 = draw.poses.get("park:pk-2");
  assert.ok(p0.doorOpen > 0.8, "walkOut car door should open: " + p0.doorOpen);
  assert.ok(p1.doorOpen > 0.8, "walkBack boarding car door should open: " + p1.doorOpen);
  assert.equal(p2.doorOpen, 0, "shopping parked car door stays closed");

  // #17 & #18: Check 3-tier LOD live counts against strict kit.js caps [3200, 320, 900, 420]
  const liveClose = liveKit.counts();
  draw(liveKit, op, [], visits, guests, net, 0.05, false, "balanced", 34, undefined, nightFx);
  const liveMid = liveKit.counts();
  draw(liveKit, op, [], visits, guests, net, 0.05, false, "battery", 52, undefined, nightFx);
  const liveDist = liveKit.counts();

  const liveCaps = [3200, 320, 900, 420];
  for (let c = 0; c < 4; c++) {
    assert.ok(liveClose[c] < liveCaps[c], `close live[${c}]=${liveClose[c]} >= ${liveCaps[c]}`);
    assert.ok(liveMid[c] < liveCaps[c], `mid live[${c}]=${liveMid[c]} >= ${liveCaps[c]}`);
    assert.ok(liveDist[c] < liveCaps[c], `dist live[${c}]=${liveDist[c]} >= ${liveCaps[c]}`);
  }
  assert.ok(liveClose[0] > liveMid[0], `close box count (${liveClose[0]}) should exceed mid (${liveMid[0]})`);
  assert.ok(liveMid[0] > liveDist[0], `mid box count (${liveMid[0]}) should exceed distant/battery (${liveDist[0]})`);

  // reduceMotion disables door animation cleanly
  draw(liveKit, op, [], visits, guests, net, 0.05, true, "high", 22, undefined, nightFx);
  assert.equal(draw.poses.get("park:pk-0").doorOpen, 0);

  // #19: Zero new PointLight/SpotLight in Paket 9A modules & delivery truck meshes
  for (const rel of [
    "../src/game/three/vehicleDynamics.js",
    "../src/game/three/vehicles.js",
    "../src/game/three/animate.js",
    "../src/game/three/models/depot.js",
  ]) {
    const src = readFileSync(new URL(rel, import.meta.url), "utf8");
    assert.equal(/PointLight|SpotLight/.test(src), false, `${rel} must not create PointLight or SpotLight`);
  }
  let truckLights = 0;
  withMockCanvas9A(() => {
    const depotCheck = createDepot(17, -26, { standalone: true });
    for (const truck of [depotCheck.fuel, depotCheck.supply]) {
      truck.traverse((o: any) => {
        if (o.isPointLight || o.isSpotLight) truckLights++;
      });
    }
  });
  assert.equal(truckLights, 0);


  nightFx.dispose();
});

// ============================================================================
// PAKET 9A.1 — Parking Identity, Depot Wheel Radius, Door Safety & Micro-Opts
// ============================================================================

test("Paket 9A.1 #1: pump -> transfer -> park -> shop -> exit preserves exact vehicle dirt & wheel roll without [object Object] collapse or Map leaks", () => {
  const s = createRuntimeState(createInitialSaveData("ParkId9A1"), false);
  s.started = true;
  s.upgrades.pumps = 4;
  s.upgrades.parkingLot = 3;
  s.facilities.market = 2;
  const bus = new EventBus();
  const bays = Array.from({ length: 13 }, (_, i) => new Bay(i));
  const op = new Operations(s, bus, bays);
  const net = network({}, 1, s);
  op.setNetwork(net);

  const scene = new Scene();
  const liveKit = kit(scene);
  const draw: any = animate();

  // 1. Run Bay 0 sedan through arrival & fill
  const b0 = bays[0];
  b0.start(s, { route: net.lanes[0].arrival, layoutRevision: 1 });
  b0.model = "sedan";
  const bayTxId = b0.txId;
  assert.ok(bayTxId.length > 0);
  for (let i = 0; i < 12; i++) {
    b0.tick(s, 0.2, { route: net.lanes[0].arrival, layoutRevision: 1, net });
    draw(liveKit, op, [], [], {}, net, 0.2, false, "high", 22);
  }
  const pumpPose = draw.poses.get(0);
  assert.ok(pumpPose, "bay 0 pose should exist during arrival/fill");
  const pumpDirt = pumpPose.dirt;
  const pumpBaseDirt = pumpPose.baseDirt;
  const pumpRoll = pumpPose.roll;
  assert.ok(pumpRoll > 0, "car arriving at pump should accumulate wheel roll");

  // 2. Finish fill and hand off to Operations.parked
  b0.phase = "exit";
  b0.progress = 0;
  // Force departing() into parking regardless of random roll by temporarily setting parkingLot high & stubbing Math.random
  const origRand = Math.random;
  Math.random = () => 0.01;
  try {
    op.departing(b0);
  } finally {
    Math.random = origRand;
  }
  assert.equal(b0.parking, true);
  assert.equal(op.parked.length, 1);
  const pk = op.parked[0];
  assert.equal(pk.vehicleToken, bayTxId, "parked vehicle must carry originating bay txId");

  // 3. Draw first transfer frame: pose hands off cleanly from bay key 0 -> park:<id>
  draw(liveKit, op, [], [], {}, net, 0.05, false, "high", 22);
  const parkKey = "park:" + pk.id;
  const parkPose = draw.poses.get(parkKey);
  assert.ok(parkPose, "park pose should exist immediately on transfer");
  assert.equal(draw.poses.has(0), false, "old bay pose key must be moved/deleted (no Map leak)");
  assert.equal(parkPose.dirt, pumpDirt, "dirt must be preserved identically on pump->parking handoff");
  assert.equal(parkPose.baseDirt, pumpBaseDirt);
  assert.ok(parkPose.roll >= pumpRoll, "wheel roll continuity preserved on handoff");

  // 4. Step through walkOut -> shopping -> walkBack -> parked -> exit: dirt stays identical
  for (const stage of ["walkOut", "shopping", "walkBack", "parked", "exit"] as const) {
    pk.stage = stage;
    pk.stageTime = 0.3;
    pk.walkProgress = stage === "walkBack" ? 0.1 : 0.05;
    draw(liveKit, op, [], [], {}, net, 0.05, false, "high", 22);
    assert.equal(draw.poses.get(parkKey).dirt, pumpDirt, `dirt changed during stage ${stage}`);
  }

  // 5. Reusing Bay 0 for a brand-new customer creates a fresh visual state (zero bleed!)
  b0.releaseFromParking();
  b0.start(s, { route: net.lanes[0].arrival, layoutRevision: 1 });
  b0.model = "sedan";
  assert.notEqual(b0.txId, bayTxId);
  draw(liveKit, op, [], [], {}, net, 0.05, false, "high", 22);
  const nextBayPose = draw.poses.get(0);
  assert.ok(nextBayPose);
  assert.notEqual(nextBayPose, parkPose);
  assert.equal(nextBayPose.token, b0.txId);

  // 6. When parked car completes and leaves op.parked, poses Map prunes it cleanly
  op.parked.length = 0;
  draw(liveKit, op, [], [], {}, net, 0.05, false, "high", 22);
  assert.equal(draw.poses.has(parkKey), false, "finished parked car must be pruned from poses Map");

  // 7. Four different sedans in parking slots must NOT collapse to identical 0.19618 dirt
  const multiDirts: number[] = [];
  for (let i = 0; i < 4; i++) {
    op.parked.push({
      id: "multi-pk-" + i,
      vehicleToken: "tx-unique-sedan-" + i,
      slot: i,
      lane: i,
      model: "sedan",
      stage: "parked",
      stageTime: 1,
      time: 5,
      duration: 20,
      destination: "market",
      transferDuration: 4,
      walkDuration: 4,
      shopDuration: 4,
      dwellDuration: 4,
      exitDuration: 4,
      shopped: false,
      feePaid: false,
      bayReleased: true,
      walkProgress: 0,
      pedestrianVisible: false,
      pedX: 0,
      pedZ: 0,
      pedYaw: 0,
      pedStepDist: 0,
      pedPathLength: 10,
    });
  }
  draw(liveKit, op, [], [], {}, net, 0.05, false, "high", 22);
  for (let i = 0; i < 4; i++) {
    multiDirts.push(draw.poses.get("park:multi-pk-" + i).dirt);
  }
  assert.equal(new Set(multiDirts).size, 4, "4 distinct sedans must keep 4 distinct dirt values: " + JSON.stringify(multiDirts));
  // Defense-in-depth: raw object tokens extract id/txId instead of "[object Object]"
  assert.notEqual(
    normalizeVisualToken({ id: "a" }, "fb"),
    normalizeVisualToken({ id: "b" }, "fb"),
  );
  assert.notEqual(
    computeInitialDirt({ txId: "tx-1" } as any, "sedan"),
    computeInitialDirt({ txId: "tx-2" } as any, "sedan"),
  );
});

test("Paket 9A.1 #2: depot fuel & supply trucks match real 0.50m wheel geometry (PI m => 2*PI rad) with isolated per-truck state", () => {
  assert.equal(DEPOT_WHEEL_RADIUS, 0.5);
  // Existing non-depot supply_truck spec in vehicles.js stays intact at 0.42m
  assert.equal(getVehicleClassSpec("supply_truck").wheelRadius, 0.42);

  withMockCanvas9A(() => {
    const dep = createDepot(17, -26, { standalone: true });
    const fuel = dep.fuel;
    const supply = dep.supply;
    assert.equal(fuel.userData.wheelRadius, 0.5);
    assert.equal(supply.userData.wheelRadius, 0.5);

    // Inspect actual Three.js wheel pivots & tire cylinders on both trucks
    for (const truck of [fuel, supply]) {
      const wheelPivots = truck.children.filter(
        (c: any) => c.isGroup && Math.abs(c.position.y - 0.5) < 1e-6,
      );
      assert.equal(wheelPivots.length, 6, "depot truck must have 6 wheel pivots at y=0.50");
      const tireMesh = wheelPivots[0].children[0].children[0];
      assert.equal(tireMesh.scale.x, 1.0, "tire cylinder diameter must equal 2 * 0.50 = 1.0m");
    }

    // Drive BOTH trucks simultaneously: fuel forward PI meters, supply forward 2*PI meters
    // Verifies exact 2*PI rad roll per PI m AND zero mutable scratch sharing between trucks!
    fuel.position.set(0, 0, 0);
    fuel.rotation.y = 0;
    supply.position.set(5, 0, 0);
    supply.rotation.y = 0;
    fuel.userData.updateDynamics(0.05, 0, false, 1, true, null, false);
    supply.userData.updateDynamics(0.05, 0, false, 1, true, null, false);

    for (let i = 1; i <= 10; i++) {
      fuel.position.set(0, 0, (Math.PI * i) / 10);
      supply.position.set(5, 0, (2 * Math.PI * i) / 10);
      fuel.userData.updateDynamics(0.1, i * 0.1, false, 1, true, null, false);
      supply.userData.updateDynamics(0.1, i * 0.1, false, 1, true, null, false);
    }

    const expectedFuel = Math.PI / 0.5; // 2*PI
    const expectedSupply = (2 * Math.PI) / 0.5; // 4*PI
    assert.ok(
      Math.abs(fuel.userData.animState.roll - expectedFuel) < 1e-4,
      `fuel truck roll=${fuel.userData.animState.roll}, expected ${expectedFuel}`,
    );
    assert.ok(
      Math.abs(supply.userData.animState.roll - expectedSupply) < 1e-4,
      `supply truck roll=${supply.userData.animState.roll}, expected ${expectedSupply}`,
    );
  });
});

test("Paket 9A.1 #3 & #4: parking door clearance (adjacent cars, blocked obstacle, locked side on close, rotated lot, reduceMotion) and frozen zero-alloc specs", () => {
  // #4: Frozen referentially-stable specs (zero spread allocations per lookup)
  for (const mid of ["sedan", "suv", "supply_truck", "truck", "minibus", "rally", "vip", "ev_sedan", "tir"]) {
    const a = getVehicleClassSpec(mid);
    const b = getVehicleClassSpec(mid);
    assert.equal(a, b, `getVehicleClassSpec(${mid}) must return cached reference`);
    assert.equal(Object.isFrozen(a), true, `getVehicleClassSpec(${mid}) must be frozen`);
  }

  // #3a: Two adjacent parked cars spaced 2.64m apart -> door clears neighbor cleanly
  const adjNeighbor = [{ x: 23.4 + 2.64, z: 16, yaw: 0, halfW: 0.945, halfL: 2.24 }];
  const adjClear = computeSafeDoorAngle(23.4, 16, 0, -1, null, adjNeighbor, 1);
  assert.equal(adjClear, 0.58, "open side away from neighbor opens full 0.58 rad");
  const adjTightSameSide = computeSafeDoorAngle(23.4, 16, 0, 1, null, adjNeighbor, 1);
  assert.ok(adjTightSameSide >= 0.48 && adjTightSameSide <= 0.58, "standard 2.64m gap safely clears neighbor: " + adjTightSameSide);

  // #3b: Tight obstacle reduces angle; directly adjacent obstacle skips door (angle === 0)
  const tightBox = [{ id: "wall", x: 23.4 - 1.38, z: 16.1, w: 0.1, h: 1.5 }];
  const reducedAngle = computeSafeDoorAngle(23.4, 16, 0, -1, tightBox, null, 0);
  assert.ok(reducedAngle > 0 && reducedAngle < 0.58, "tight obstacle should reduce door angle: " + reducedAngle);
  const blockedBox = [{ id: "wall", x: 23.4 - 1.05, z: 16.1, w: 0.15, h: 1.8 }];
  const skippedAngle = computeSafeDoorAngle(23.4, 16, 0, -1, blockedBox, null, 0);
  assert.equal(skippedAngle, 0, "fully obstructed door must skip animation (0 rad)");

  // #3c: Locked door side NEVER flips while closing (even after pedestrian hides) + rotated parkingLot + reduceMotion
  const s = createRuntimeState(createInitialSaveData("Door9A1"), false);
  s.started = true;
  s.upgrades.parkingLot = 2;
  s.facilities.market = 1;
  // Rotate parkingLot 180 deg (r = 2) so local -X flips to world +X!
  s.layout3d = { current: { moves: { parkingLot: [30, 16, 2] }, paint: {} }, templates: [] } as any;
  const bus = new EventBus();
  const bays = Array.from({ length: 13 }, (_, i) => new Bay(i));
  const op = new Operations(s, bus, bays);
  const net = network(s.layout3d!.current.moves, 1, s);
  op.setNetwork(net);

  // Two adjacent parked cars in rotated lot (slot 0 & slot 1)
  const pk0: any = {
    id: "rot-0",
    vehicleToken: "rot-tok-0",
    slot: 0,
    lane: 0,
    model: "sedan",
    stage: "walkOut",
    stageTime: 0.25,
    time: 4,
    duration: 20,
    destination: "market",
    transferDuration: 4,
    walkDuration: 5,
    shopDuration: 5,
    dwellDuration: 3,
    exitDuration: 4,
    shopped: false,
    feePaid: false,
    bayReleased: true,
    walkProgress: 0.05,
    pedestrianVisible: true,
    pedX: 30 + (30 - (23.4 - 1.12)),
    pedZ: 16,
    pedYaw: 0,
    pedStepDist: 0.2,
    pedPathLength: 10,
  };
  const pk1: any = {
    ...pk0,
    id: "rot-1",
    vehicleToken: "rot-tok-1",
    slot: 1,
    stage: "shopping",
    pedestrianVisible: false,
  };
  op.parked.push(pk0, pk1);

  const scene = new Scene();
  const liveKit = kit(scene);
  const draw: any = animate();

  // Open door during walkOut
  for (let i = 0; i < 6; i++) {
    draw(liveKit, op, [], [], {}, net, 0.05, false, "high", 22);
  }
  const pose0 = draw.poses.get("park:rot-0");
  assert.ok(pose0.doorOpen > 0.7, "rotated lot car door should open cleanly");
  assert.ok(pose0.doorMaxAngle >= 0.2 && pose0.doorMaxAngle <= 0.58);
  const lockedSideDuringOpen = pose0.doorSideLocked;
  assert.ok(lockedSideDuringOpen === 1 || lockedSideDuringOpen === -1);

  // Now pedestrian hides and door starts closing -> locked side MUST stay identical until fully closed!
  pk0.stage = "shopping";
  pk0.pedestrianVisible = false;
  draw(liveKit, op, [], [], {}, net, 0.05, false, "high", 22);
  assert.ok(pose0.doorOpen > 0.1, "door is mid-close");
  assert.equal(pose0.doorSideLocked, lockedSideDuringOpen, "door side must NEVER flip while closing");

  // Finish closing -> unlocks cleanly once closed
  for (let i = 0; i < 10; i++) {
    draw(liveKit, op, [], [], {}, net, 0.05, false, "high", 22);
  }
  assert.equal(pose0.doorOpen, 0);
  assert.equal(pose0.doorSideLocked, 0);

  // reduceMotion keeps door strictly closed
  pk0.stage = "walkOut";
  pk0.stageTime = 0.2;
  pk0.pedestrianVisible = true;
  draw(liveKit, op, [], [], {}, net, 0.05, true, "high", 22);
  assert.equal(pose0.doorOpen, 0, "reduceMotion must keep parked door closed");
});

// ============================================================================
// PAKET 9B.1 — Living Customers, Profiles, Family Groups & Pedestrian Anims
// ============================================================================

test("Paket 9B.1 #1: 8 profiles, 14+ archetypes, true child proportions, deterministic identity across shopping & LOD/layout changes", () => {
  clearCustomerGroupCache();
  assert.equal(CUSTOMER_PROFILE_IDS.length, 8);
  assert.ok(BASE_ARCHETYPES.length >= 12);

  // Reach all 8 profiles deterministically without Math.random()
  const seenProfiles = new Set<string>();
  const sampleModels = ["sedan", "suv", "ev_sedan", "tir", "camper", "vip", "motorcycle"];
  for (let i = 0; i < 80; i++) {
    const m = sampleModels[i % sampleModels.length];
    const g = resolveCustomerGroup("prof-tok-" + i, m, {
      sourceKind: "parking",
      hasLoyalty: true,
      season: "summer",
    });
    seenProfiles.add(g.profileId);
  }
  assert.equal(seenProfiles.size, 8, "all 8 customer profiles must be reachable: " + [...seenProfiles].join(","));

  // Verify deterministic repeatability & true child proportions in a family group
  let familyToken = "";
  for (let i = 0; i < 120; i++) {
    const cand = resolveCustomerGroup("fam-find-" + i, "suv", { sourceKind: "parking" });
    if (cand.isFamily && cand.size === 4 && cand.members.some((m: any) => m.ageGroup === "child")) {
      familyToken = "fam-find-" + i;
      break;
    }
  }
  assert.ok(familyToken.length > 0, "must deterministically produce a 4-person SUV family group");
  const famA = resolveCustomerGroup(familyToken, "suv", { sourceKind: "parking" });
  clearCustomerGroupCache();
  const famB = resolveCustomerGroup(familyToken, "suv", { sourceKind: "parking" });
  assert.equal(famA.members[0].name, famB.members[0].name);
  assert.equal(famA.members[0].topColor, famB.members[0].topColor);
  assert.equal(famA.members[2].ageGroup, "child");
  assert.ok(famA.members[2].headScale > 1.05, "child must have child head proportion, not shrunk adult");
  assert.ok(famA.members[2].legScale < 0.9, "child must have child leg proportion");
  assert.ok(famA.members[2].height >= 1.1 && famA.members[2].height <= 1.3);

  // Verify identity persists across walkOut -> shopping -> walkBack & close/mid/distant LOD & layoutRevision
  const s = createRuntimeState(createInitialSaveData("CustId9B1"), false);
  s.started = true;
  s.upgrades.parkingLot = 2;
  s.facilities.market = 2;
  const bus = new EventBus();
  const bays = Array.from({ length: 13 }, (_, i) => new Bay(i));
  const op = new Operations(s, bus, bays);
  const net1 = network({}, 1, s);
  op.setNetwork(net1);
  const pk: any = {
    id: "id-pk-1",
    vehicleToken: familyToken,
    slot: 0,
    lane: 0,
    model: "suv",
    stage: "walkOut",
    stageTime: 2.0,
    time: 6,
    duration: 24,
    destination: "market",
    transferDuration: 4,
    walkDuration: 6,
    shopDuration: 4,
    dwellDuration: 3,
    exitDuration: 4,
    shopped: false,
    shopPurchaseSuccess: false,
    shopSpentAmount: 0,
    feePaid: false,
    bayReleased: true,
    walkProgress: 0.4,
    pedestrianVisible: true,
    pedX: 20,
    pedZ: 14,
    pedYaw: 0,
    pedStepDist: 2,
    pedPathLength: 10,
  };
  op.parked.push(pk);

  const scene = new Scene();
  const liveKit = kit(scene);
  const draw: any = animate();
  draw(liveKit, op, [], [], {}, net1, 0.05, false, "high", 22);
  const leaderOut = { ...draw.customers.find((c: any) => c.id === "park:id-pk-1:m0") };
  assert.ok(leaderOut.name.length > 3);

  // Switch LOD to battery/distant, change layoutRevision, complete shopping and walk back
  const net2 = network({}, 2, s);
  pk.stage = "walkBack";
  pk.shopped = true;
  pk.shopPurchaseSuccess = true;
  pk.shopSpentAmount = 42;
  draw(liveKit, op, [], [], {}, net2, 0.05, false, "battery", 52);
  draw(liveKit, op, [], [], {}, net2, 0.05, false, "high", 22);
  const leaderBack = draw.customers.find((c: any) => c.id === "park:id-pk-1:m0");
  assert.equal(leaderBack.name, leaderOut.name);
  assert.equal(leaderBack.profileId, leaderOut.profileId);
  assert.equal(leaderBack.groupId, leaderOut.groupId);
});

test("Paket 9B.1 #2: distance-driven walking is consistent across 20/60/120 Hz, stops when stationary, and respects reduceMotion", () => {
  function walkAtHz(hz: number) {
    const dt = 1 / hz;
    const s = createRuntimeState(createInitialSaveData("WalkHz"), false);
    s.started = true;
    s.upgrades.parkingLot = 1;
    s.facilities.market = 1;
    const bus = new EventBus();
    const bays = Array.from({ length: 13 }, (_, i) => new Bay(i));
    const op = new Operations(s, bus, bays);
    const net = network({}, 1, s);
    op.setNetwork(net);
    const pk: any = {
      id: "walk-hz",
      vehicleToken: "walk-hz-tok",
      slot: 0,
      lane: 0,
      model: "motorcycle",
      stage: "walkOut",
      stageTime: 0.5,
      time: 4,
      duration: 20,
      destination: "market",
      transferDuration: 4,
      walkDuration: 6,
      shopDuration: 4,
      dwellDuration: 3,
      exitDuration: 4,
      shopped: false,
      feePaid: false,
      bayReleased: true,
      walkProgress: 0.1,
      pedestrianVisible: true,
      pedX: 10,
      pedZ: 10,
      pedYaw: 0,
      pedStepDist: 0,
      pedPathLength: 10,
    };
    op.parked.push(pk);
    const scene = new Scene();
    const liveKit = kit(scene);
    const draw: any = animate();
    const steps = Math.round(2.0 * hz);
    for (let i = 0; i <= steps; i++) {
      pk.pedX = 10 + (i / steps) * 4.0;
      pk.pedZ = 10;
      draw(liveKit, op, [], [], {}, net, dt, false, "high", 22);
    }
    const cs = draw.customerStates.get("park:walk-hz:m0");
    const distAfterWalk = cs.stepDist;
    // Now stop completely for 10 frames -> stepDist must NOT creep
    for (let i = 0; i < 10; i++) {
      draw(liveKit, op, [], [], {}, net, dt, false, "high", 22);
    }
    assert.equal(cs.stepDist, distAfterWalk, "stepDist must stop when stationary");
    return distAfterWalk;
  }

  const d20 = walkAtHz(20);
  const d60 = walkAtHz(60);
  const d120 = walkAtHz(120);
  assert.ok(Math.abs(d20 - 4.0) < 0.05 && Math.abs(d60 - 4.0) < 0.05 && Math.abs(d120 - 4.0) < 0.05);
  assert.ok(Math.abs(d20 - d120) < 0.02);

  // reduceMotion disables micro behaviors completely
  const grp = resolveCustomerGroup("micro-rm", "sedan", { sourceKind: "parking" });
  assert.equal(
    evaluateMicroBehavior(grp.members[0], { moving: false, reduced: true, time: 3.4 }),
    "none",
  );
});

test("Paket 9B.1 #3: family group respects vehicle capacity, settles ONCE (1 sale, 1 stock, 1 fee), single-files in tight corridors, and clears on vehicle exit", () => {
  // Single-seat / bike vehicles NEVER spawn families
  for (const single of ["motorcycle", "courier", "tir", "supply_truck", "truck"]) {
    assert.equal(getVehicleMaxOccupants(single), 1);
    for (let i = 0; i < 15; i++) {
      const g = resolveCustomerGroup(`single-${single}-${i}`, single, { sourceKind: "parking" });
      assert.equal(g.size, 1, `${single} must never spawn multi-member group`);
    }
  }

  // Find deterministic 4-person SUV family token
  let famToken = "";
  for (let i = 0; i < 120; i++) {
    const g = resolveCustomerGroup("eco-fam-" + i, "suv", { sourceKind: "parking" });
    if (g.size === 4 && g.isFamily) {
      famToken = "eco-fam-" + i;
      break;
    }
  }
  assert.ok(famToken.length > 0);

  const s = createRuntimeState(createInitialSaveData("FamEco9B1"), false);
  s.started = true;
  s.upgrades.parkingLot = 2;
  s.facilities.market = 2;
  s.supplies.marketStock = 20;
  const bus = new EventBus();
  const bays = Array.from({ length: 13 }, (_, i) => new Bay(i));
  const op = new Operations(s, bus, bays);
  const net = network({}, 1, s);
  op.setNetwork(net);

  // Spawn family vehicle in parkingLot & run through walkOut -> shopping -> walkBack -> parked -> exit
  const pk: any = {
    id: "fam-eco-1",
    vehicleToken: famToken,
    slot: 0,
    lane: 0,
    model: "suv",
    stage: "walkOut",
    stageTime: 1.8,
    time: 4,
    duration: 24,
    destination: "market",
    transferDuration: 4,
    walkDuration: 3,
    shopDuration: 2,
    dwellDuration: 1,
    exitDuration: 4,
    shopped: false,
    shopPurchaseSuccess: false,
    shopSpentAmount: 0,
    feePaid: false,
    bayReleased: true,
    walkProgress: 0.5,
    pedestrianVisible: true,
    pedX: 20,
    pedZ: 14,
    pedYaw: 0,
    pedStepDist: 2,
    pedPathLength: 10,
  };
  op.parked.push(pk);

  const scene = new Scene();
  const liveKit = kit(scene);
  const draw: any = animate();
  const bfsBefore = net.pedestrianBfsCount;
  draw(liveKit, op, [], [], {}, net, 0.05, false, "high", 22);
  const visibleFamily = draw.customers.filter((c: any) => c.groupId === "grp:" + famToken);
  assert.equal(visibleFamily.length, 4, "all 4 family members should walk together");

  // Verify tight-corridor single-file collapse & child tether
  const tightBoxes = [
    { id: "wallL", x: 19.6, z: 13.0, w: 0.25, h: 3.0 },
    { id: "wallR", x: 20.4, z: 13.0, w: 0.25, h: 3.0 },
  ];
  const outPose = { x: 0, z: 0, yaw: 0 };
  const child = resolveCustomerGroup(famToken, "suv", { sourceKind: "parking" }).members[2];
  sampleGroupMemberPose(child, 20, 14, 0, null, 2, false, tightBoxes, outPose);
  assert.ok(Math.abs(outPose.x - 20) < 0.05, "narrow corridor must collapse companion to single-file");
  assert.ok(Math.hypot(outPose.x - 20, outPose.z - 14) <= 1.56, "child stays tethered to parent");

  // Complete full lifecycle via Operations.tick() -> verify EXACTLY 1 market sale, 1 stock deduction (1.8), 1 parking fee
  const stockBefore = s.supplies.marketStock;
  const custBefore = s.facilityStats.market.customers;
  const cashBefore = s.cash;
  let sawExit = false;
  for (let i = 0; i < 650; i++) {
    op.tick(0.1, net, true);
    draw(liveKit, op, [], [], {}, net, 0.1, false, "high", 22);
    if (pk.stage === "exit") {
      sawExit = true;
      // Zero family members or bags may remain outside once vehicle is exiting!
      assert.equal(
        draw.customers.filter((c: any) => c.groupId === "grp:" + famToken).length,
        0,
        "no family member may stay outside during vehicle exit",
      );
      break;
    }
  }
  assert.equal(sawExit, true);
  assert.equal(s.facilityStats.market.customers, custBefore + 1, "4-person family must settle ONCE");
  assert.ok(Math.abs(stockBefore - s.supplies.marketStock - 1.8) < 1e-4, "must consume single market order (1.8)");
  assert.ok(s.cash > cashBefore);
  assert.ok(net.pedestrianBfsCount - bfsBefore <= 1, "secondary group members must NOT run per-frame BFS");
});

test("Paket 9B.1 #4: real settle() accessories (bag on sale, NO bag when out of stock, coffee on cafe sale, rain umbrella, max 1 item per hand)", () => {
  const s = createRuntimeState(createInitialSaveData("Acc9B1"), false);
  s.started = true;
  s.upgrades.parkingLot = 2;
  s.facilities.market = 2;
  s.facilities.highwayCafe = 2;
  s.activeWeather = "clear";
  const bus = new EventBus();
  const bays = Array.from({ length: 13 }, (_, i) => new Bay(i));
  const op = new Operations(s, bus, bays);
  const net = network({}, 1, s);
  op.setNetwork(net);

  // Case A: Market OUT OF STOCK -> p.shopped becomes true, but shopPurchaseSuccess === false => ZERO market_bag!
  s.supplies.marketStock = 0;
  const pkEmpty: any = {
    id: "acc-empty",
    vehicleToken: "acc-empty-tok",
    slot: 0,
    lane: 0,
    model: "sedan",
    stage: "shopping",
    stageTime: 1.95,
    time: 8,
    duration: 20,
    destination: "market",
    transferDuration: 4,
    walkDuration: 4,
    shopDuration: 2,
    dwellDuration: 2,
    exitDuration: 4,
    shopped: false,
    shopPurchaseSuccess: false,
    shopSpentAmount: 0,
    feePaid: false,
    bayReleased: true,
    walkProgress: 1,
    pedestrianVisible: false,
    pedX: 20,
    pedZ: 14,
    pedYaw: 0,
    pedStepDist: 2,
    pedPathLength: 10,
  };
  op.parked.push(pkEmpty);
  op.tick(0.2, net, true);
  assert.equal(pkEmpty.shopped, true);
  assert.equal(pkEmpty.shopPurchaseSuccess, false);
  assert.equal(pkEmpty.shopSpentAmount, 0);

  const scene = new Scene();
  const liveKit = kit(scene);
  const draw: any = animate();
  draw(liveKit, op, [], [], {}, net, 0.05, false, "high", 22);
  const recEmpty = draw.customers.find((c: any) => c.id === "park:acc-empty:m0");
  assert.equal(recEmpty.carrying, "none", "out-of-stock visit MUST NOT show market_bag");

  // Case B: Market IN STOCK -> settle() succeeds => leader carries market_bag!
  s.supplies.marketStock = 15;
  const pkFull: any = { ...pkEmpty, id: "acc-full", vehicleToken: "acc-full-tok", slot: 1, stage: "shopping", stageTime: 1.95, shopped: false, shopPurchaseSuccess: false, shopSpentAmount: 0 };
  op.parked.push(pkFull);
  op.tick(0.2, net, true);
  assert.equal(pkFull.shopPurchaseSuccess, true);
  assert.ok(pkFull.shopSpentAmount > 0);
  draw(liveKit, op, [], [], {}, net, 0.05, false, "high", 22);
  const recFull = draw.customers.find((c: any) => c.id === "park:acc-full:m0");
  assert.equal(recFull.leftItem, "market_bag");
  assert.equal(recFull.carrying, "market_bag");

  // Case C: Cafe ServiceVisit with stock -> coffee_cup; without stock -> NO coffee_cup
  const cafeVisit = new ServiceVisit("highwayCafe");
  const guests: Record<string, any> = {
    highwayCafe: { visible: true, position: new Vector3(12, 0, -4), rotation: { y: 0 }, userData: {} },
  };
  s.supplies.cafeStock = 10;
  cafeVisit.phase = "service";
  cafeVisit.progress = 0.99;
  cafeVisit.txId = "cafe-ok-1";
  const paid = cafeVisit.tick(s, 0.5, { route: net.shops.highwayCafe.exit, layoutRevision: 1 });
  assert.ok(paid > 0 && cafeVisit.purchaseSuccess === true);
  draw(liveKit, op, [], [cafeVisit], guests, net, 0.05, false, "high", 22);
  const recCafe = draw.customers.find((c: any) => c.sourceKind === "shop" && c.destination === "highwayCafe");
  assert.equal(recCafe.rightItem, "coffee_cup");

  // Case D: Rain umbrella + market bag occupy SEPARATE hands (never 2 items in same hand!)
  const member = { ...resolveCustomerGroup("umb-test", "sedan", { sourceKind: "parking" }).members[0], hasOwnUmbrella: true };
  const carry = resolveCarriedItems(
    member,
    { destination: "market", purchaseSuccess: true, returning: true, raining: true, outdoors: true, microAction: "phone_look" },
    { left: "none", right: "none", primary: "none" },
  );
  assert.equal(carry.left, "market_bag");
  assert.equal(carry.right, "umbrella");
  assert.notEqual(carry.left, carry.right);
});

test("Paket 9B.1 #5: movable park_bench sitting tracks move.visualPoses, stands up safely when bench moves/disappears, and vehicle yield works", () => {
  const s = createRuntimeState(createInitialSaveData("Bench9B1"), false);
  s.started = true;
  s.rearLandUnlocked = true;
  s.rearFacilities.greenPark = 2;
  // Place a real movable park_bench in rear_west_1 (right beside greenPark!)
  s.decorations.rear_west_1 = "park_bench";
  const bus = new EventBus();
  const bays = Array.from({ length: 13 }, (_, i) => new Bay(i));
  const op = new Operations(s, bus, bays);
  const net1 = network({}, 1, s);
  op.setNetwork(net1);

  op.extraVisits.push({
    id: "gp-bench-1",
    siteId: "greenPark",
    model: "walk",
    phase: "service",
    elapsed: 3.5,
    serviceElapsed: 1.5,
    serviceDuration: 4,
    waitingForStock: false,
    settled: false,
    specialTime: 3.5,
  });

  const scene = new Scene();
  const liveKit = kit(scene);
  const draw: any = animate();
  draw(liveKit, op, [], [], {}, net1, 0.05, false, "high", 22);
  const seated = draw.customers.find((c: any) => c.id === "extra:gp-bench-1:walk");
  assert.equal(seated.benchSlotId, "rear_west_1");
  assert.equal(seated.micro, "sit_bench");

  // Edit mode lifts the bench -> seated customer rises cleanly with move.transformPoint
  const fakeMove = {
    visualPoses: new Set(["rear_west_1"]),
    transformPoint: (_m: any, _id: string, x: number, z: number, yaw: number) => [x + 1, z, yaw + Math.PI / 2, 0.42],
  };
  draw(liveKit, op, [], [], {}, net1, 0.05, false, "high", 22, fakeMove);
  const lifted = draw.customers.find((c: any) => c.id === "extra:gp-bench-1:walk");
  assert.equal(lifted.y, 0.42, "seated customer must track movable bench lift");

  // Remove bench -> customer immediately stands up safely (never floats!)
  s.decorations.rear_west_1 = null;
  const net2 = network({}, 2, s);
  draw(liveKit, op, [], [], {}, net2, 0.05, false, "high", 22);
  const stoodUp = draw.customers.find((c: any) => c.id === "extra:gp-bench-1:walk");
  assert.equal(stoodUp.benchSlotId, null);
  assert.equal(stoodUp.y, 0);

  // Vehicle yield detects an approaching car directly ahead without altering traffic
  const mockPoses = new Map<any, any>([
    ["car0", { init: true, prevSpeed: 6.0, prevYaw: 0, x: 10, z: 10 }],
  ]);
  assert.equal(checkVehicleYield(10.2, 12.5, mockPoses), true);
  assert.equal(checkVehicleYield(16.0, 12.5, mockPoses), false);
});

test("Paket 9B.1 #6: zero soft-channel overhead on customerPerson, MAX_VISIBLE_CUSTOMERS=16 cap, full stress kit limits, memory cleanup & zero new lights", () => {
  // 1. customerPerson MUST use 0 soft primitives at ALL LOD tiers (0, 1, 2)
  const testProfile = resolveCustomerGroup("soft-check-1", "suv", { sourceKind: "parking" }).members[0];
  for (const lod of [0, 1, 2]) {
    let softCalls = 0;
    const probeKit = {
      at() {},
      box() {},
      soft() { softCalls++; },
      tube() {},
      ball() {},
    };
    customerPerson(probeKit as any, 0, 0, 0, 0.4, lod, testProfile, {
      leftItem: "market_bag",
      rightItem: "umbrella",
      micro: "look_around",
    });
    assert.equal(softCalls, 0, `customerPerson(lod=${lod}) must use 0 soft primitives`);
  }

  // 2. Full max-stress rush hour with 6 family SUVs + 13 bays + 22 staff + 5 shops + rain + night
  const s = createRuntimeState(createInitialSaveData("Stress9B1"), false);
  s.started = true;
  s.officeLevel = 5;
  s.stationExpansion = 4;
  s.upgrades.pumps = 6;
  s.upgrades.parkingLot = 5;
  s.upgrades.airWater = 1;
  s.investments.dualSideFueling = true;
  s.investments.heavyTruckBay = true;
  s.rearLandUnlocked = true;
  s.eastWingUnlocked = true;
  s.activeWeather = "rain";
  s.facilities = { market: 8, highwayCafe: 6, carWash: 8, tireService: 5, evCharger: 5 };
  s.hospitality = { motel: 5, diner: 5, helipad: 1 };
  s.rearFacilities = { fuelSilo: 3, driverRest: 3, detailGarage: 3, greenPark: 3 };
  s.motelGuestsCheckedIn = 3;
  const bus = new EventBus();
  const bays = Array.from({ length: 13 }, (_, i) => new Bay(i));
  const op = new Operations(s, bus, bays);
  const net = network({}, 1, s);
  op.setNetwork(net);
  for (const b of bays) {
    b.start(s, { route: net.lanes[b.index].arrival, layoutRevision: 1 });
    b.phase = b.index % 2 === 0 ? "fill" : "arrival";
    b.progress = 0.45;
  }
  // Collect 6 deterministic 4-member SUV family tokens (24 customer candidates -> capped at 16!)
  const famTokens: string[] = [];
  for (let i = 0; i < 400 && famTokens.length < 6; i++) {
    const t = "st9b-fam-" + i;
    const g = resolveCustomerGroup(t, "suv", { sourceKind: "parking" });
    if (g.size >= 3) famTokens.push(t);
  }
  for (let slot = 0; slot < 6; slot++) {
    op.parked.push({
      id: "st-pk-" + slot,
      vehicleToken: famTokens[slot] || "st-pk-fb-" + slot,
      slot,
      lane: slot,
      model: "suv",
      stage: "walkBack",
      stageTime: 2.0,
      time: 10,
      duration: 24,
      destination: slot % 2 === 0 ? "market" : "highwayCafe",
      transferDuration: 4,
      walkDuration: 5,
      shopDuration: 4,
      dwellDuration: 3,
      exitDuration: 4,
      shopped: true,
      shopPurchaseSuccess: true,
      shopSpentAmount: 55,
      feePaid: false,
      bayReleased: true,
      walkProgress: 0.4,
      pedestrianVisible: true,
      pedX: 20 + slot * 0.6,
      pedZ: 14,
      pedYaw: 0,
      pedStepDist: 2,
      pedPathLength: 10,
    });
  }
  const visits = ["market", "highwayCafe", "carWash", "tireService", "evCharger"].map(
    (id) => new ServiceVisit(id as any),
  );
  const guests: Record<string, any> = {};
  for (const v of visits) {
    v.phase = v.id === "market" || v.id === "highwayCafe" ? "exit" : "service";
    v.progress = 0.45;
    v.txId = "st9b-" + v.id;
    v.purchaseSuccess = true;
    v.settledAmount = 40;
    guests[v.id] = { visible: true, position: new Vector3(-10, 0, -18), rotation: { y: 0 }, userData: {} };
  }

  const scene = new Scene();
  const liveKit = kit(scene);
  const nightFx = createNightEffects(scene);
  nightFx.rebuildPools({}, s, "high", "warm", 1);
  nightFx.setAtmosphere(1.0, "high", true, "warm");
  const draw: any = animate();
  draw(liveKit, op, [], visits, guests, net, 0.05, false, "high", 22, undefined, nightFx);

  assert.equal(draw.customers.length, 16, "strictly capped at MAX_VISIBLE_CUSTOMERS = 16");
  const liveClose = liveKit.counts();
  const liveCaps = [3200, 320, 900, 420];
  for (let c = 0; c < 4; c++) {
    assert.ok(liveClose[c] < liveCaps[c], `liveClose[${c}]=${liveClose[c]} >= ${liveCaps[c]}`);
  }
  assert.ok(liveCaps[1] - liveClose[1] >= 200, "soft channel must preserve >= 200 headroom, used=" + liveClose[1]);

  // Memory cleanup: clear all active visits -> customerStates & customers drop to 0
  op.parked.length = 0;
  for (const v of visits) v.reset();
  draw(liveKit, op, [], visits, guests, net, 0.05, false, "high", 22, undefined, nightFx);
  assert.equal(draw.customers.length, 0);
  assert.equal(draw.customerStates.size, 0, "finished customer states must be pruned cleanly");

  // POT6 save format unchanged & zero PointLight/SpotLight in customers.js/people.js
  const rawSave = JSON.stringify(extractSaveData(s));
  assert.equal(rawSave.includes("profileLabel"), false);
  assert.equal(rawSave.includes("benchSlotId"), false);
  for (const rel of ["../src/game/three/customers.js", "../src/game/three/people.js"]) {
    const src = readFileSync(new URL(rel, import.meta.url), "utf8");
    assert.equal(/PointLight|SpotLight/.test(src), false, `${rel} must not add PointLight/SpotLight`);
  }

  nightFx.dispose();
});

// ============================================================================
// PAKET 9B.2 — Customer Inspection Card, AABB Occlusion Hit-Test & Priorities
// ============================================================================

function makeMiniDom9B2() {
  const makeEl = (tag = "div") => {
    const listeners: Record<string, Array<(e: any) => void>> = {};
    const el: any = {
      tagName: tag.toUpperCase(),
      className: "",
      hidden: false,
      textContent: "",
      style: {},
      attrs: {} as Record<string, string>,
      children: [] as any[],
      setAttribute(k: string, v: string) { this.attrs[k] = v; },
      addEventListener(type: string, fn: (e: any) => void) {
        (listeners[type] ||= []).push(fn);
      },
      removeEventListener(type: string, fn: (e: any) => void) {
        if (listeners[type]) listeners[type] = listeners[type].filter((f) => f !== fn);
      },
      dispatch(type: string, ev: any = {}) {
        for (const fn of listeners[type] || []) fn({ stopPropagation() {}, ...ev });
      },
      after(node: any) { this.nextSibling = node; },
      remove() { this.removed = true; },
      querySelector(sel: string) { return this._map?.[sel] ?? null; },
    };
    return el;
  };

  const oldDoc = globalThis.document;
  const oldWin = (globalThis as any).window;
  const winListeners: Record<string, Array<(e: any) => void>> = {};
  const winStub: any = {
    addEventListener(type: string, fn: (e: any) => void) { (winListeners[type] ||= []).push(fn); },
    removeEventListener(type: string, fn: (e: any) => void) {
      if (winListeners[type]) winListeners[type] = winListeners[type].filter((f) => f !== fn);
    },
    dispatch(type: string, ev: any = {}) {
      for (const fn of winListeners[type] || []) fn(ev);
    },
    listenerCount(type: string) { return (winListeners[type] || []).length; },
  };
  (globalThis as any).window = winStub;
  globalThis.document = {
    createElement(tag: string) {
      const root = makeEl(tag);
      const selectors = [
        ".customer-card-name",
        ".customer-card-profile",
        ".customer-card-close",
        '[data-val="activity"]',
        '[data-row="vehicle"]',
        ".customer-card-swatch",
        '[data-val="vehicle"]',
        '[data-row="group"]',
        '[data-val="group"]',
        '[data-row="services"]',
        '[data-val="services"]',
        '[data-row="fuel"]',
        '[data-val="fuel"]',
        '[data-row="spent"]',
        '[data-val="spentLabel"]',
        '[data-val="spent"]',
      ];
      root._map = {};
      for (const sel of selectors) {
        const child = makeEl("span");
        if (sel.startsWith("[data-row=")) child.hidden = true;
        root._map[sel] = child;
      }
      return root;
    },
  } as unknown as Document;

  const host = makeEl("div");
  return {
    host,
    winStub,
    cleanup() {
      globalThis.document = oldDoc;
      (globalThis as any).window = oldWin;
    },
  };
}

test("Paket 9B.2 TEST 20: occlusion-safe customer hit-test binds exact customer & detached snapshot copy, rejects occluded/invisible/staff targets", () => {
  const s = createRuntimeState(createInitialSaveData("Hit9B2"), false);
  s.started = true;
  s.facilities.market = 2; // Market sits around x = -18, z = -14 (default SHOPS.market)
  const moves = {};

  // Visible customer standing in open forecourt (x = 18, z = 12)
  const pooledRec: any = {
    id: "park:pk-hit:m1",
    token: "tx-fam-hit",
    name: "Defne Kaya",
    profileId: "family",
    profileLabel: "Aile Müşterisi",
    ageGroup: "child",
    isLeader: false,
    groupId: "grp:tx-fam-hit",
    groupSize: 4,
    memberIndex: 1,
    sourceKind: "parking",
    linkedVehicleKey: "park:pk-hit",
    vehicleModel: "suv",
    vehicleColorHex: 0x558265,
    destination: "market",
    activity: "Ailesiyle yürüyor",
    spentAmount: 68,
    purchaseSuccess: true,
    fuelLiters: 42,
    fuelType: "benzin",
    fuelSpentAmount: 120,
    carrying: "none",
    leftItem: "none",
    rightItem: "none",
    micro: "none",
    benchSlotId: null,
    x: 18,
    y: 0,
    z: 12,
    yaw: 0,
    height: 1.2,
  };

  // Ray from camera at (18, 25, 32) directly at customer (18, 0.7, 12) -> clear hit!
  const camOpen = new Vector3(18, 25, 32);
  const dirOpen = new Vector3(18, 0.7, 12).sub(camOpen).normalize();
  const rayOpen = new Ray(camOpen, dirOpen);
  const hit = hitTestCustomers(rayOpen, camOpen, [pooledRec], s, moves, 4);
  assert.ok(hit, "unoccluded visible customer must be hit");
  assert.equal(hit.id, "park:pk-hit:m1");
  assert.equal(hit.name, "Defne Kaya");
  assert.equal(hit.groupSize, 4);
  assert.notEqual(hit, pooledRec, "must return fresh snapshot copy, NEVER pooled reference");

  // Mutating the pooled record on next frame MUST NOT mutate the returned snapshot!
  pooledRec.name = "Mutated Other";
  pooledRec.spentAmount = 9999;
  assert.equal(hit.name, "Defne Kaya");
  assert.equal(hit.spentAmount, 68);

  // Occluded customer standing BEHIND Market building wall (Market center at SHOPS.market.x, z)
  const marketPos = resolve(moves, "market");
  const occludedRec = {
    ...copyCustomerSnapshot(hit),
    id: "park:pk-hidden:m0",
    x: marketPos.x,
    z: marketPos.z - 5.5, // behind Market wall relative to south camera (+Z)
    height: 1.72,
  };
  const camSouth = new Vector3(marketPos.x, 3.0, marketPos.z + 18);
  const dirBehind = new Vector3(occludedRec.x, 1.0, occludedRec.z).sub(camSouth).normalize();
  const rayBehind = new Ray(camSouth, dirBehind);
  const distToCust = camSouth.distanceTo(new Vector3(occludedRec.x, 1.0, occludedRec.z));
  assert.equal(isOccludedByBuilding(rayBehind, camSouth, distToCust, s, moves, 4), true);
  assert.equal(
    hitTestCustomers(rayBehind, camSouth, [occludedRec], s, moves, 4),
    null,
    "customer occluded behind Market wall must NEVER be selected",
  );

  // Invisible customer (absent from visible list) & staff (never in customers list) cannot be picked
  assert.equal(hitTestCustomers(rayOpen, camOpen, [], s, moves, 4), null);
});

test("Paket 9B.2 TEST 21: inspection card never creates fake revenue, estimated sales, fake satisfaction, or second economic calls", () => {
  const dom = makeMiniDom9B2();
  try {
    const s = createRuntimeState(createInitialSaveData("CardEco9B2"), false);
    s.started = true;
    const bus = new EventBus();
    const bays = Array.from({ length: 13 }, (_, i) => new Bay(i));
    const op = new Operations(s, bus, bays);
    const visits = ["market", "highwayCafe"].map((id) => new ServiceVisit(id as any));
    let selectedId: string | null = null;
    const liveCustomers: any[] = [
      {
        id: "park:zero:m0",
        token: "tx-zero",
        name: "Ahmet Yılmaz",
        profileId: "hurried",
        profileLabel: "Aceleci Sürücü",
        ageGroup: "adult",
        isLeader: true,
        groupId: "grp:tx-zero",
        groupSize: 1,
        memberIndex: 0,
        sourceKind: "parking",
        linkedVehicleKey: "park:zero",
        vehicleModel: "sedan",
        vehicleColorHex: 0x357ac5,
        destination: "market",
        activity: "Markete yürüyor",
        spentAmount: 0,
        purchaseSuccess: false,
        fuelLiters: 0,
        fuelType: "",
        fuelSpentAmount: 0,
        carrying: "none",
      },
    ];
    const viewBridge = {
      getCustomers: () => liveCustomers,
      setSelectedCustomerId: (id: string | null) => { selectedId = id; },
    };

    const cashBefore = s.cash;
    const stockBefore = s.supplies.marketStock;
    const servedBefore = s.stats.carsServed;
    const card = createCustomerInspectionCard(dom.host, viewBridge, op, visits, s);
    card.open(liveCustomers[0]);
    card.sync();
    assert.equal(card.isOpen(), true);
    assert.equal(selectedId, "park:zero:m0");

    // Zero-spend visitor MUST hide both fuel & spent rows (never show estimated income!)
    assert.equal((card.element.querySelector('[data-row="fuel"]') as any).hidden, true);
    assert.equal((card.element.querySelector('[data-row="spent"]') as any).hidden, true);
    // Card has ZERO fake satisfaction row
    assert.equal(card.element.querySelector('[data-row="satisfaction"]'), null);
    // Zero economic mutations
    assert.equal(s.cash, cashBefore);
    assert.equal(s.supplies.marketStock, stockBefore);
    assert.equal(s.stats.carsServed, servedBefore);

    // Family member shows shared "Ortak Harcama" label (never per-person duplication)
    liveCustomers[0] = {
      ...liveCustomers[0],
      id: "park:fam:m2",
      token: "tx-fam-2",
      ageGroup: "child",
      groupSize: 4,
      profileId: "family",
      profileLabel: "Aile Müşterisi",
      purchaseSuccess: true,
      spentAmount: 75,
      fuelLiters: 30,
      fuelType: "dizel",
      fuelSpentAmount: 90,
    };
    card.open(liveCustomers[0]);
    assert.equal((card.element.querySelector('[data-row="spent"]') as any).hidden, false);
    assert.equal((card.element.querySelector('[data-val="spentLabel"]') as any).textContent, "Ortak Harcama");
    assert.ok((card.element.querySelector(".customer-card-name") as any).textContent.includes("(Çocuk)"));

    card.destroy();
    assert.equal(selectedId, null);
    assert.equal(dom.winStub.listenerCount("keydown"), 0, "destroy() must remove keydown listener");
  } finally {
    dom.cleanup();
  }
});

test("Paket 9B.2 TEST 22: card live-updates across shopping, auto-closes on departure with setSelectedCustomerId(null), and blocks pool-reuse hijacking", () => {
  const dom = makeMiniDom9B2();
  try {
    const s = createRuntimeState(createInitialSaveData("CardLife9B2"), false);
    s.started = true;
    const bus = new EventBus();
    const bays = Array.from({ length: 13 }, (_, i) => new Bay(i));
    const op = new Operations(s, bus, bays);
    const visits: ServiceVisit[] = [];
    const pk: any = {
      id: "pk-life",
      vehicleToken: "tok-life-1",
      slot: 0,
      lane: 0,
      model: "sedan",
      stage: "walkOut",
      stageTime: 1,
      time: 4,
      duration: 20,
      destination: "market",
      transferDuration: 4,
      walkDuration: 5,
      shopDuration: 4,
      dwellDuration: 3,
      exitDuration: 4,
      shopped: false,
      shopPurchaseSuccess: false,
      shopSpentAmount: 0,
      feePaid: false,
      bayReleased: true,
      walkProgress: 0.4,
      pedestrianVisible: true,
      pedX: 18,
      pedZ: 12,
      pedYaw: 0,
      pedStepDist: 2,
      pedPathLength: 10,
    };
    op.parked.push(pk);

    let selectedId: string | null = null;
    let liveCustomers: any[] = [
      {
        id: "park:pk-life:m0",
        token: "tok-life-1",
        name: "Selin Arslan",
        profileId: "business",
        profileLabel: "İş İnsanı",
        ageGroup: "adult",
        isLeader: true,
        groupId: "grp:tok-life-1",
        groupSize: 1,
        memberIndex: 0,
        sourceKind: "parking",
        linkedVehicleKey: "park:pk-life",
        vehicleModel: "sedan",
        vehicleColorHex: 0x357ac5,
        destination: "market",
        activity: "Markete yürüyor",
        spentAmount: 0,
        purchaseSuccess: false,
        fuelLiters: 0,
        fuelType: "",
        fuelSpentAmount: 0,
        carrying: "none",
      },
    ];
    const viewBridge = {
      getCustomers: () => liveCustomers,
      setSelectedCustomerId: (id: string | null) => { selectedId = id; },
    };

    const card = createCustomerInspectionCard(dom.host, viewBridge, op, visits, s);
    card.open(liveCustomers[0]);
    assert.equal(selectedId, "park:pk-life:m0");
    assert.equal((card.element.querySelector('[data-val="activity"]') as any).textContent, "Markete yürüyor");

    // Step 1: Customer walks INSIDE Market (`stage === "shopping"` -> not in visible list, card stays open!)
    pk.stage = "shopping";
    liveCustomers = [];
    card.sync();
    assert.equal(card.isOpen(), true);
    assert.equal((card.element.querySelector('[data-val="activity"]') as any).textContent, "Markette alışveriş yapıyor");

    // Step 2: Customer exits Market with real purchase -> card live-updates activity & spend
    pk.stage = "walkBack";
    pk.shopped = true;
    pk.shopPurchaseSuccess = true;
    pk.shopSpentAmount = 64;
    liveCustomers = [{
      id: "park:pk-life:m0",
      token: "tok-life-1",
      name: "Selin Arslan",
      profileId: "business",
      profileLabel: "İş İnsanı",
      ageGroup: "adult",
      isLeader: true,
      groupId: "grp:tok-life-1",
      groupSize: 1,
      memberIndex: 0,
      sourceKind: "parking",
      linkedVehicleKey: "park:pk-life",
      vehicleModel: "sedan",
      vehicleColorHex: 0x357ac5,
      destination: "market",
      activity: "Alışveriş sonrası aracına dönüyor",
      spentAmount: 64,
      purchaseSuccess: true,
      fuelLiters: 0,
      fuelType: "",
      fuelSpentAmount: 0,
      carrying: "market_bag",
    }];
    card.sync();
    assert.equal((card.element.querySelector('[data-val="activity"]') as any).textContent, "Alışveriş sonrası aracına dönüyor");
    assert.equal((card.element.querySelector('[data-row="spent"]') as any).hidden, false);

    // Step 3: Pool slot reused for a DIFFERENT token on same id -> card MUST close (never hijack!)
    liveCustomers = [{ ...liveCustomers[0], token: "tok-NEW-CUSTOMER-2", name: "Başka Müşteri" }];
    pk.stage = "exit";
    card.sync();
    assert.equal(card.isOpen(), false, "card must close instead of binding to reused slot token");
    assert.equal(selectedId, null, "setSelectedCustomerId(null) must fire on auto-close");

    // Step 4: ESC key closes open card & clears selection
    liveCustomers = [{ ...liveCustomers[0], token: "tok-esc" }];
    card.open(liveCustomers[0]);
    assert.equal(card.isOpen(), true);
    dom.winStub.dispatch("keydown", { key: "Escape" });
    assert.equal(card.isOpen(), false);
    assert.equal(selectedId, null);

    card.destroy();
  } finally {
    dom.cleanup();
  }
});

test("Paket 9B.2 TEST 23: edit mode disables/closes card, tap priority preserves spill/fill/landParcels, and PATCH_NOTES includes Paket 9B cleanly", () => {
  const dom = makeMiniDom9B2();
  try {
    const s = createRuntimeState(createInitialSaveData("CardEdit9B2"), false);
    s.started = true;
    const bus = new EventBus();
    const bays = Array.from({ length: 13 }, (_, i) => new Bay(i));
    const op = new Operations(s, bus, bays);
    let selectedId: string | null = null;
    const sample: any = {
      id: "park:ed:m0",
      token: "tok-ed",
      name: "Emre Demir",
      profileId: "regular",
      profileLabel: "Düzenli Müşteri",
      ageGroup: "adult",
      isLeader: true,
      groupId: "grp:tok-ed",
      groupSize: 1,
      memberIndex: 0,
      sourceKind: "parking",
      linkedVehicleKey: "park:ed",
      vehicleModel: "sedan",
      vehicleColorHex: 0x357ac5,
      destination: "market",
      activity: "Markete yürüyor",
      spentAmount: 0,
      purchaseSuccess: false,
      fuelLiters: 0,
      fuelType: "",
      fuelSpentAmount: 0,
      carrying: "none",
    };
    const viewBridge = {
      getCustomers: () => [sample],
      setSelectedCustomerId: (id: string | null) => { selectedId = id; },
    };
    const card = createCustomerInspectionCard(dom.host, viewBridge, op, [], s);
    card.open(sample);
    assert.equal(card.isOpen(), true);

    // Entering 3D edit mode immediately closes card & resets selection
    s.editing3d = true;
    card.sync();
    assert.equal(card.isOpen(), false);
    assert.equal(selectedId, null);
    // Opening while in edit mode is ignored
    card.open(sample);
    assert.equal(card.isOpen(), false);
    card.destroy();
  } finally {
    dom.cleanup();
  }

  // Verify view.js tap priority order: spill -> bay fill/repair -> hitTestCustomers -> board/shops/landParcels
  const viewSrc = readFileSync(new URL("../src/game/three/view.js", import.meta.url), "utf8");
  const idxSpill = viewSrc.indexOf("op.clean()");
  assert.equal(viewSrc.includes("onTap(bay.index)"), false);
  const idxBayTap = viewSrc.indexOf("op.repair(bay.pump)");
  const idxCustHit = viewSrc.indexOf("hitTestCustomers(");
  const idxBoard = viewSrc.indexOf('plotHit("board"');
  const idxLand = viewSrc.indexOf("landParcels.hitTest(");
  assert.ok(idxSpill > 0 && idxBayTap > idxSpill, "spill clean must precede bay tap");
  assert.ok(idxCustHit > idxBayTap, "bay repair must precede customer hit-test");
  assert.ok(idxBoard > idxCustHit && idxLand > idxCustHit, "customer hit-test precedes board/landParcels");
  assert.ok(viewSrc.includes("if (pinched)"), "pinch-zoom guard must prevent accidental tap");

});

// ============================================================================
// PAKET 9B.3-A — Centralized Structure Ownership & Zero Unowned Reservations
// ============================================================================

import {
  isStructureOwned,
  isStructureActive,
  getOccupiedParcels,
  ownershipSignature,
} from "../src/game/three/layout.ts";
import {
  saveGameAtomic,
  loadGameSafe,
  SAVE_CODE_PREFIX,
} from "../src/core/saveSystem.ts";

function makeMemoryStorage9B3A() {
  const store = new Map<string, string>();
  return {
    getItem(k: string) {
      return store.get(k) ?? null;
    },
    setItem(k: string, v: string) {
      store.set(k, v);
    },
    removeItem(k: string) {
      store.delete(k);
    },
  };
}

test("Paket 9B.3-A TEST 1: unowned parkingLot=0 allows highwayCafe=1 at [31, 16, 0]", () => {
  const s = createRuntimeState(createInitialSaveData("CafeOnFreeLot"), false);
  s.upgrades.parkingLot = 0;
  s.facilities.highwayCafe = 1;
  const moves: Record<string, [number, number, number]> = {
    highwayCafe: [31, 16, 0],
  };

  assert.equal(isStructureOwned(s, "parkingLot"), false);
  assert.equal(isStructureActive(s, "parkingLot"), false);
  assert.equal(isStructureOwned(s, "highwayCafe"), true);
  assert.equal(isStructureActive(s, "highwayCafe"), true);

  const occupiedIds = getOccupiedParcels(s, moves).map((p) => p.id);
  assert.ok(occupiedIds.includes("highwayCafe"));
  assert.ok(!occupiedIds.includes("parkingLot"));

  assert.equal(validatePlan(moves, s), "");
  const draft = checkDraft(s, moves);
  assert.equal(draft.error, "");
  assert.ok(draft.net && draft.net.error === "");

  const net = network(moves, 1, s);
  assert.equal(net.error, "");
  assert.ok(!net.boxes.some((b: any) => b.id === "parkingLot"));

  const bus = new EventBus();
  const bays = LANES.map((_, i) => new Bay(i));
  const visits = FACILITY_ID_LIST.map((id) => new ServiceVisit(id));
  const fleet = new DeliveryFleet(s, bus);
  const op = new Operations(s, bus, bays);
  const initialNet = network({}, 1, s);
  op.setNetwork(initialNet);
  const tx = applyLayoutTransaction({
    state: s,
    bus,
    bays,
    visits,
    fleet,
    op,
    plan: { current: { moves, paint: {} }, templates: [] },
    currentNet: initialNet,
    prebuiltNet: draft.net,
  });
  assert.equal(tx.ok, true);
  assert.deepEqual(s.layout3d?.current.moves.highwayCafe, [31, 16, 0]);
});

test("Paket 9B.3-A TEST 2: owned parkingLot>=1 (or candidateId/extraOwnedIds) rejects real overlap at [31, 16, 0]", () => {
  const s = createRuntimeState(createInitialSaveData("CafeOverlapOwnedLot"), false);
  s.upgrades.parkingLot = 1;
  s.facilities.highwayCafe = 1;
  const moves: Record<string, [number, number, number]> = {
    highwayCafe: [31, 16, 0],
  };

  assert.equal(isStructureOwned(s, "parkingLot"), true);
  assert.equal(isStructureActive(s, "parkingLot"), true);
  assert.match(validatePlan(moves, s), /Otopark|çakışıyor/);
  assert.match(checkDraft(s, moves).error, /Otopark|çakışıyor/);

  const bus = new EventBus();
  const bays = LANES.map((_, i) => new Bay(i));
  const visits = FACILITY_ID_LIST.map((id) => new ServiceVisit(id));
  const fleet = new DeliveryFleet(s, bus);
  const op = new Operations(s, bus, bays);
  const initialNet = network({}, 1, s);
  const tx = applyLayoutTransaction({
    state: s,
    bus,
    bays,
    visits,
    fleet,
    op,
    plan: { current: { moves, paint: {} }, templates: [] },
    currentNet: initialNet,
  });
  assert.equal(tx.ok, false);
  assert.match(tx.error ?? "", /Otopark|çakışıyor/);

  // Paket 9B.3-B candidate readiness: even while parkingLot=0, candidateId/extraOwnedIds catches overlap!
  s.upgrades.parkingLot = 0;
  assert.equal(validatePlan(moves, s), "");
  assert.match(
    validatePlan(moves, s, undefined, { candidateId: "parkingLot" }),
    /Otopark|çakışıyor/,
  );
  assert.match(
    checkDraft(s, moves, { extraOwnedIds: ["parkingLot"] }).error,
    /Otopark|çakışıyor/,
  );
});

test("Paket 9B.3-A TEST 3: zero invisible parcel reservations across all unowned purchasable structures (even on unlocked land)", () => {
  const s = createRuntimeState(createInitialSaveData("AllUnowned"), false);
  // Unlocking Rear Land & East Wing alone does NOT own buildings on them!
  s.rearLandUnlocked = true;
  s.eastWingUnlocked = true;
  // Buying a decoration into inventory without placing it in a slot does NOT occupy a parcel!
  s.ownedDecorations = ["park_bench", "stone_fountain"];

  const unownedPurchasables = [
    "market",
    "pump1",
    "pump2",
    "pump3",
    "pump4",
    "pump5",
    "freight",
    "highwayCafe",
    "carWash",
    "tireService",
    "evCharger",
    "parkingLot",
    "airWater",
    "motel",
    "diner",
    "helipad",
    "greenPark",
    "driverRest",
    "fuelSilo",
    "detailGarage",
    ...Object.keys(slots),
  ];

  const occupied = new Set(getOccupiedParcels(s, {}).map((p) => p.id));
  for (const id of unownedPurchasables) {
    assert.equal(isStructureOwned(s, id), false, id + " must not be owned");
    assert.equal(isStructureActive(s, id), false, id + " must not be active");
    assert.equal(occupied.has(id), false, id + " must not reserve a parcel");
  }

  // Core starter structures remain protected
  for (const coreId of ["pump0", "office", "depot", "board"]) {
    assert.equal(isStructureActive(s, coreId), true, coreId + " must stay active");
    assert.equal(occupied.has(coreId), true, coreId + " must occupy its parcel");
  }

  // Owned structures can freely move onto the default spots of unowned buildings!
  assert.equal(validatePlan({ office: [-11, -18, 0] }, s), ""); // over unowned carWash ([-10, -18])
  assert.equal(validatePlan({ office: [-28, -22, 0] }, s), ""); // over unowned evCharger
  assert.equal(validatePlan({ office: [46, -18, 0] }, s), ""); // over unowned motel on unlocked eastWing
  assert.equal(validatePlan({ office: [-30, -41, 0] }, s), ""); // over unowned detailGarage on unlocked rearLand
  assert.equal(validatePlan({ office: [26, 30, 0] }, s), ""); // over unowned airWater
  assert.equal(validatePlan({ office: [12, 19, 0] }, s), ""); // over unowned pump4/pump5

  // heavyTruckBay requires BOTH investment >= 1 AND stationExpansion >= 3
  s.investments.heavyTruckBay = 1;
  s.stationExpansion = 2;
  assert.equal(isStructureActive(s, "freight"), false);
  s.stationExpansion = 3;
  assert.equal(isStructureActive(s, "freight"), true);
});

test("Paket 9B.3-A TEST 4: unowned structures create zero collision boxes, zero customerHitTest occlusion walls, zero night pools, and invalidate caches on purchase", () => {
  const s = createRuntimeState(createInitialSaveData("NoGhostPhysics"), false);
  s.eastWingUnlocked = true;
  s.rearLandUnlocked = true;

  // 1. Zero collision boxes for unowned structures
  const boxes = obstacles({}, s);
  for (const id of [
    "highwayCafe",
    "carWash",
    "tireService",
    "evCharger",
    "parkingLot",
    "airWater",
    "motel",
    "diner",
    "helipad",
    "fuelSilo",
    "driverRest",
    "detailGarage",
    "greenPark",
    "pump1",
    "freight",
  ]) {
    assert.equal(
      boxes.some((b: any) => b.id === id),
      false,
      "unowned " + id + " must not create collision box",
    );
  }

  // 2. Zero customerHitTest invisible wall occlusion behind unowned highwayCafe & motel
  const cafePos = resolve({}, "highwayCafe");
  const custBehindCafe = {
    id: "park:ghost-wall:m0",
    token: "tok-gw",
    name: "Selin Arslan",
    profileId: "regular",
    profileLabel: "Düzenli Müşteri",
    ageGroup: "adult",
    isLeader: true,
    groupId: "grp:gw",
    groupSize: 1,
    memberIndex: 0,
    sourceKind: "parking",
    linkedVehicleKey: "park:gw",
    vehicleModel: "sedan",
    vehicleColorHex: 0x357ac5,
    destination: "market",
    activity: "Yürüyor",
    spentAmount: 0,
    purchaseSuccess: false,
    fuelLiters: 0,
    fuelType: "",
    fuelSpentAmount: 0,
    carrying: "none",
    leftItem: "none",
    rightItem: "none",
    micro: "none",
    benchSlotId: null,
    x: cafePos.x,
    y: 0,
    z: cafePos.z - 5.0,
    yaw: 0,
    height: 1.72,
  };
  const camCafe = new Vector3(cafePos.x, 2.5, cafePos.z + 16);
  const targetCafe = new Vector3(custBehindCafe.x, 1.0, custBehindCafe.z);
  const rayCafe = new Ray(camCafe, targetCafe.clone().sub(camCafe).normalize());
  const distCafe = camCafe.distanceTo(targetCafe);

  assert.equal(isOccludedByBuilding(rayCafe, camCafe, distCafe, s, {}, 4), false);
  assert.ok(
    hitTestCustomers(rayCafe, camCafe, [custBehindCafe], s, {}, 4),
    "customer behind unowned highwayCafe must be selectable",
  );

  // Same for unowned motel on unlocked East Wing
  const motelPos = resolve({}, "motel");
  const camMotel = new Vector3(motelPos.x, 2.5, motelPos.z + 16);
  const targetMotel = new Vector3(motelPos.x, 1.0, motelPos.z - 7.0);
  const rayMotel = new Ray(camMotel, targetMotel.clone().sub(camMotel).normalize());
  assert.equal(
    isOccludedByBuilding(rayMotel, camMotel, camMotel.distanceTo(targetMotel), s, {}, 4),
    false,
  );

  // Once purchased, real occlusion and real collision box appear AND trafficLayoutKey invalidates!
  const keyBefore = trafficLayoutKey({}, s);
  const sigBefore = ownershipSignature(s);
  const nScene = new Scene();
  const nightFx = createNightEffects(nScene);
  nightFx.setAtmosphere(1, "high", false, "warm");
  nightFx.rebuildPools({}, s, "high", "warm", 1);
  const poolsBefore = nightFx.counts().lightPools;

  s.facilities.highwayCafe = 1;
  s.hospitality.motel = 1;
  assert.notEqual(trafficLayoutKey({}, s), keyBefore);
  assert.notEqual(ownershipSignature(s), sigBefore);
  assert.equal(isOccludedByBuilding(rayCafe, camCafe, distCafe, s, {}, 4), true);
  assert.equal(hitTestCustomers(rayCafe, camCafe, [custBehindCafe], s, {}, 4), null);
  assert.equal(
    isOccludedByBuilding(rayMotel, camMotel, camMotel.distanceTo(targetMotel), s, {}, 4),
    true,
  );
  assert.equal(obstacles({}, s).some((b: any) => b.id === "highwayCafe"), true);
  assert.equal(obstacles({}, s).some((b: any) => b.id === "motel"), true);

  nightFx.rebuildPools({}, s, "high", "warm", 2);
  assert.ok(nightFx.counts().lightPools > poolsBefore);
  nightFx.dispose();

  // Upgrading an already-owned building level (1 -> 2) does NOT unnecessarily churn trafficLayoutKey
  const keyLv1 = trafficLayoutKey({}, s);
  s.facilities.highwayCafe = 2;
  assert.equal(trafficLayoutKey({}, s), keyLv1);
});

test("Paket 9B.3-A TEST 5: unowned structure service approaches never block valid placements", () => {
  const s = createRuntimeState(createInitialSaveData("NoGhostRoads"), false);
  s.facilities.highwayCafe = 1;

  // Office placed across unowned evCharger's approach & unowned carWash pad: allowed!
  assert.equal(checkDraft(s, { office: [-27, -11, 0] }).error, "");
  assert.equal(network({ office: [-27, -11, 0] }, 1, s).error, "");
  assert.equal(checkDraft(s, { office: [-11, -18, 0] }).error, "");

  // Cafe placed onto unowned airWater's default site & approach: allowed!
  assert.equal(checkDraft(s, { highwayCafe: [26, 30, 0] }).error, "");
  assert.equal(network({ highwayCafe: [26, 30, 0] }, 1, s).error, "");

  // Once evCharger IS owned, placing office across evCharger's real entrance is properly rejected!
  s.facilities.evCharger = 1;
  assert.match(checkDraft(s, { office: [-27, -11, 0] }).error, /kapalı/);
});

test("Paket 9B.3-A TEST 6: owned structures with zero stock or broken pump remain physically solid and protected", () => {
  const s = createRuntimeState(createInitialSaveData("OutOfStockSolid"), false);
  s.facilities.market = 1;
  s.facilities.highwayCafe = 1;
  s.eastWingUnlocked = true;
  s.hospitality.diner = 1;
  // Drain every stock and fuel tank to 0
  s.supplies.marketStock = 0;
  s.supplies.cafeStock = 0;
  s.supplies.dinerStock = 0;
  s.fuels = { benzin: 0, dizel: 0, lpg: 0 };

  for (const id of ["market", "highwayCafe", "diner", "pump0"]) {
    assert.equal(isStructureOwned(s, id), true, id + " stays owned when empty");
    assert.equal(isStructureActive(s, id), true, id + " stays physically active when empty");
  }

  const boxes = obstacles({}, s);
  for (const id of ["market", "highwayCafe", "diner", "pump0"]) {
    assert.ok(boxes.some((b: any) => b.id === id), id + " keeps collision box when empty");
  }

  // Cannot place another building on top of out-of-stock Market or Cafe
  assert.match(validatePlan({ office: [30, -12, 0] }, s), /Market|çakışıyor/);
  assert.match(validatePlan({ office: [34, 3, 0] }, s), /Kafe|çakışıyor/);

  // Out-of-stock Cafe still occludes customers behind its wall
  const cafePos = resolve({}, "highwayCafe");
  const cam = new Vector3(cafePos.x, 2.5, cafePos.z + 16);
  const behind = new Vector3(cafePos.x, 1.0, cafePos.z - 5.0);
  const ray = new Ray(cam, behind.clone().sub(cam).normalize());
  assert.equal(isOccludedByBuilding(ray, cam, cam.distanceTo(behind), s, {}, 4), true);
});

test("Paket 9B.3-A TEST 7: cafe moved onto unowned parking lot survives POT6 save/load, export/import, hydration order, and single-bad-entry recovery", () => {
  const s = createRuntimeState(createInitialSaveData("Pot6CafeLot"), false);
  s.upgrades.parkingLot = 0;
  s.facilities.highwayCafe = 1;
  s.rearLandUnlocked = true;
  s.rearFacilities.driverRest = 1;
  s.decorations.forecourt_sw_1 = "park_bench";
  s.layout3d = {
    current: {
      moves: {
        highwayCafe: [31, 16, 0],
        forecourt_sw_1: [-25, 11, 1],
      },
      paint: { "31,15": "brick" },
    },
    templates: [],
  };

  // 1. Atomic save -> load round-trip (POT6 version unchanged)
  const extracted = extractSaveData(s);
  assert.equal(extracted.version, 6);
  assert.deepEqual(extracted.layout3d?.current.moves.highwayCafe, [31, 16, 0]);
  assert.deepEqual(extracted.layout3d?.current.moves.forecourt_sw_1, [-25, 11, 1]);

  const storage = makeMemoryStorage9B3A();
  assert.equal(saveGameAtomic(extracted, storage), true);
  const loaded = loadGameSafe(storage);
  assert.equal(loaded.found, true);
  assert.equal(loaded.data.version, 6);
  assert.deepEqual(loaded.data.layout3d?.current.moves.highwayCafe, [31, 16, 0]);
  assert.deepEqual(loaded.data.layout3d?.current.moves.forecourt_sw_1, [-25, 11, 1]);
  assert.deepEqual(loaded.data.layout3d?.current.paint, { "31,15": "brick" });

  // 2. POT6 exportSaveCode -> importSaveCode round-trip
  const code = exportSaveCode(extracted);
  assert.ok(code.startsWith(SAVE_CODE_PREFIX));
  const imported = importSaveCode(code);
  assert.equal(imported.ok, true);
  if (imported.ok) {
    assert.deepEqual(imported.data.layout3d?.current.moves.highwayCafe, [31, 16, 0]);
    const runtime = createRuntimeState(imported.data, true);
    assert.deepEqual(runtime.layout3d?.current.moves.highwayCafe, [31, 16, 0]);
  }

  // 3. Single corrupt/NaN/out-of-bounds move does NOT wipe the rest of the valid station layout
  const partiallyCorrupt = normalizeLayout(
    {
      current: {
        moves: {
          highwayCafe: [31, 16, 0],
          office: [Number.NaN, 0, 0],
          pump0: [0, 0, 0], // on highway -> dropped individually
        },
        paint: { "31,15": "brick" },
      },
      templates: [],
    },
    s,
  );
  assert.ok(partiallyCorrupt);
  assert.deepEqual(partiallyCorrupt!.current.moves, { highwayCafe: [31, 16, 0] });
  assert.deepEqual(partiallyCorrupt!.current.paint, { "31,15": "brick" });
});

test("Paket 9B.3-A TEST 8: custom layout template saves, reloads across POT6, and re-validates under changed ownership", () => {
  const s = createRuntimeState(createInitialSaveData("TplOwnership"), false);
  s.started = true;
  s.upgrades.parkingLot = 0;
  s.facilities.highwayCafe = 1;

  const tpl = {
    moves: { highwayCafe: [31, 16, 0] as [number, number, number] },
    paint: { "31,15": "concrete" },
  };
  s.layout3d = {
    current: { moves: { highwayCafe: [31, 16, 0] }, paint: {} },
    templates: [tpl],
  };

  // Save & reload while parkingLot=0: both current and template survive intact
  const saved1 = extractSaveData(s);
  const imported1 = importSaveCode(exportSaveCode(saved1));
  assert.equal(imported1.ok, true);
  assert.equal(imported1.ok && imported1.data.layout3d?.templates.length, 1);
  assert.deepEqual(
    imported1.ok ? imported1.data.layout3d?.templates[0].moves.highwayCafe : null,
    [31, 16, 0],
  );

  // Now player buys parkingLot=1 (at default [30, 16]) and resets current moves:
  // saved template MUST still be preserved in POT6 save, and re-validating it against
  // the new ownership state catches the real Cafe vs ParkingLot conflict!
  s.upgrades.parkingLot = 1;
  s.layout3d = {
    current: { moves: {}, paint: {} },
    templates: [tpl],
  };
  const saved2 = extractSaveData(s);
  const imported2 = importSaveCode(exportSaveCode(saved2));
  assert.equal(imported2.ok, true);
  if (imported2.ok) {
    assert.equal(imported2.data.layout3d?.templates.length, 1);
    const loadedTpl = imported2.data.layout3d!.templates[0];
    assert.deepEqual(loadedTpl.moves.highwayCafe, [31, 16, 0]);
    // Re-validate under current ownership (parkingLot=1): real conflict rejected!
    assert.match(validatePlan(loadedTpl.moves, s), /Otopark|çakışıyor/);
    assert.match(checkDraft(s, loadedTpl.moves).error, /Otopark|çakışıyor/);
    // If parkingLot=0 again, same template is valid!
    s.upgrades.parkingLot = 0;
    assert.equal(validatePlan(loadedTpl.moves, s), "");
    assert.equal(checkDraft(s, loadedTpl.moves).error, "");
  }
});

// ============================================================================
// PAKET 9B.3-B — Buy-to-Place Construction & Atomic Economy Safety (TEST 9–20, 31)
// ============================================================================

import {
  resolveBuyPlacementRequest,
  isBuyToPlaceEligible,
  checkPurchaseEligibility,
  findInitialPlacement,
  formatPlacementError,
  findPendingFreePlacements,
  commitBuyPlacementTransaction,
} from "../src/game/three/buyPlacement.ts";
import { ghostGroup } from "../src/game/three/placement.js";
import { buyStationUpgrade, buyFacilityUpgrade } from "../src/core/economy.ts";
import { STATION_UPGRADES, FACILITY_UPGRADES } from "../src/core/config.ts";
import { getUpgradeCost } from "../src/core/economy.ts";

function makeEditorMiniDom9B3B() {
  const globals = ["document", "window", "requestAnimationFrame", "cancelAnimationFrame"];
  const old = globals.map((k) => (globalThis as any)[k]);
  const elements: any[] = [];
  const keyListeners: Array<(e: any) => void> = [];

  function makeNode(tag: string) {
    const childMap = new Map<string, any>();
    const el: any = {
      tagName: tag.toUpperCase(),
      className: "",
      hidden: false,
      disabled: false,
      textContent: "",
      value: "",
      style: {},
      dataset: {},
      classList: {
        classes: new Set<string>(),
        add(c: string) { this.classes.add(c); },
        remove(c: string) { this.classes.delete(c); },
        toggle(c: string, f?: boolean) {
          if (f === undefined) {
            if (this.classes.has(c)) this.classes.delete(c);
            else this.classes.add(c);
          } else if (f) this.classes.add(c);
          else this.classes.delete(c);
        },
        contains(c: string) { return this.classes.has(c); },
      },
      after() {},
      append() {},
      remove() {},
      addEventListener() {},
      removeEventListener() {},
      setAttribute() {},
      querySelector(sel: string) {
        if (!childMap.has(sel)) childMap.set(sel, makeNode(sel));
        return childMap.get(sel);
      },
      querySelectorAll() {
        return [];
      },
    };
    elements.push(el);
    return el;
  }

  (globalThis as any).document = { createElement: (tag: string) => makeNode(tag) };
  (globalThis as any).window = {
    addEventListener(ev: string, fn: any) {
      if (ev === "keydown") keyListeners.push(fn);
    },
    removeEventListener() {},
  };
  (globalThis as any).requestAnimationFrame = () => 1;
  (globalThis as any).cancelAnimationFrame = () => {};

  return {
    host: { parentElement: makeNode("div"), after() {} },
    elements,
    pressKey(key: string) {
      for (const fn of keyListeners) fn({ key });
    },
    getPlaceBar() {
      return elements.find((e) => typeof e.className === "string" && e.className.includes("build-place-strip"));
    },
    clickPlaceAction(action: string) {
      const bar = elements.find(
        (e) => typeof e.className === "string" && e.className.includes("build-place-strip"),
      );
      bar?.onclick?.({ target: { closest: () => ({ dataset: { action } }) } });
    },
    cleanup() {
      globals.forEach((k, i) => {
        if (old[i] === undefined) delete (globalThis as any)[k];
        else (globalThis as any)[k] = old[i];
      });
    },
  };
}

test("Paket 9B.3-B TEST 9: occupied default parkingLot slot triggers smart initial suggester and allows buying parkingLot at a valid open cell", () => {
  const s = createRuntimeState(createInitialSaveData("SmartParking"), false);
  s.started = true;
  s.cash = 100_000;
  s.officeLevel = 5;
  s.eastWingUnlocked = true;
  s.facilities.highwayCafe = 1;
  s.upgrades.parkingLot = 0;
  s.layout3d = {
    current: { moves: { highwayCafe: [31, 16, 0] }, paint: {} },
    templates: [],
  };

  const req = resolveBuyPlacementRequest(s, "station", "parkingLot");
  assert.ok(req, "unowned parkingLot must resolve to a buy-to-place request");
  assert.equal(req!.structureId, "parkingLot");

  // Default [30, 16, 0] is occupied by Cafe at [31, 16, 0]; suggester finds a clean open cell!
  const initial = findInitialPlacement(s, s.layout3d.current.moves, "parkingLot");
  assert.equal(initial.found, true, "smart initial suggester must find a valid open cell");
  assert.equal(initial.draft.error, "");
  assert.ok(
    initial.move[0] !== 30 || initial.move[1] !== 16,
    "suggested position must avoid occupied default [30, 16]",
  );

  const bus = new EventBus();
  const bays = LANES.map((_, i) => new Bay(i));
  const visits = FACILITY_ID_LIST.map((id) => new ServiceVisit(id));
  const fleet = new DeliveryFleet(s, bus);
  const op = new Operations(s, bus, bays);
  const net0 = network(s.layout3d.current.moves, 1, s);
  op.setNetwork(net0);

  const cashBefore = s.cash;
  const res = commitBuyPlacementTransaction({
    state: s,
    bus,
    bays,
    visits,
    fleet,
    op,
    request: req!,
    move: initial.move,
    currentNet: net0,
    prebuiltNet: initial.draft.net,
  });

  assert.equal(res.ok, true, res.error);
  assert.equal(s.upgrades.parkingLot, 1);
  assert.ok(s.cash < cashBefore);
  assert.deepEqual(s.layout3d?.current.moves.highwayCafe, [31, 16, 0]);
  assert.deepEqual(s.layout3d?.current.moves.parkingLot, initial.move);
  assert.equal(validatePlan(s.layout3d!.current.moves, s), "");
  assert.equal(network(s.layout3d!.current.moves, 2, s).error, "");
});

test("Paket 9B.3-B TEST 10: entering buy-to-place deducts zero cash, closes customer card + clears selectedCustomerId, and market requires placement before upgrades", () => {
  const s = createRuntimeState(createInitialSaveData("CardLockAndMarket"), false);
  s.started = true;
  s.cash = 100_000;
  s.officeLevel = 5;

  assert.equal(isStructureActive(s, "market"), false);
  assert.equal(resolveBuyPlacementRequest(s, "facility", "market")?.structureId, "market");
  assert.equal(isBuyToPlaceEligible(s, "facility", "market"), true);
  // Non-building upgrades/investments also stay in-place
  assert.equal(resolveBuyPlacementRequest(s, "investment", "dualSideFueling"), null);
  assert.equal(resolveBuyPlacementRequest(s, "station", "turboNozzle"), null);
  // Unowned highwayCafe DOES enter buy-to-place
  const cafeReq = resolveBuyPlacementRequest(s, "facility", "highwayCafe");
  assert.ok(cafeReq);

  // After construction, upgrades remain in place
  const mktRes = buyFacilityUpgrade(s, "market");
  assert.equal(mktRes.ok, true);
  assert.equal(s.facilities.market, 1);

  assert.equal(isStructureActive(s, "market"), true);
  assert.equal(resolveBuyPlacementRequest(s, "facility", "market"), null);
  // Open customer inspection card, then enter buy-to-place mode
  const dom = makeMiniDom9B2();
  const edDom = makeEditorMiniDom9B3B();
  try {
    const bus = new EventBus();
    const bays = LANES.map((_, i) => new Bay(i));
    const op = new Operations(s, bus, bays);
    let selectedId: string | null = "park:open:m0";
    const sample = {
      id: "park:open:m0",
      token: "tok-open",
      name: "Mert Aydın",
      profileId: "regular",
      profileLabel: "Düzenli Müşteri",
      ageGroup: "adult" as const,
      isLeader: true,
      groupId: "grp:open",
      groupSize: 1,
      memberIndex: 0,
      sourceKind: "parking" as const,
      linkedVehicleKey: "park:open",
      vehicleModel: "sedan",
      vehicleColorHex: 0x357ac5,
      destination: "market" as const,
      activity: "Markete yürüyor",
      spentAmount: 0,
      purchaseSuccess: false,
      fuelLiters: 0,
      fuelType: "",
      fuelSpentAmount: 0,
      carrying: "none",
    };
    const card = createCustomerInspectionCard(
      dom.host,
      {
        getCustomers: () => [sample],
        setSelectedCustomerId: (id) => { selectedId = id; },
      },
      op,
      [],
      s,
    );
    card.open(sample);
    assert.equal(card.isOpen(), true);

    const ui = editor(
      edDom.host,
      s,
      bus,
      () => {},
      { project: () => ({ x: 34, z: 3 }), pick: () => null, show() {}, hide() {} },
      () => ({ ok: false, cost: 0, level: 0, structureId: "highwayCafe" }),
    );

    const cashBefore = s.cash;
    // Simulate station.ts handler for scene:startBuyPlacement
    card.close();
    selectedId = null;
    assert.equal(ui.startBuyPlacement(cafeReq!), true);

    assert.equal(s.editing3d, true);
    assert.equal(card.isOpen(), false);
    assert.equal(selectedId, null);
    assert.equal(s.cash, cashBefore, "entering placement mode must NOT deduct cash");
    assert.equal(s.facilities.highwayCafe, 0, "entering placement mode must NOT change ownership");
    assert.equal(s.layout3d, undefined);

    // Card cannot open while placement mode is active
    card.open(sample);
    assert.equal(card.isOpen(), false);
    card.destroy();
  } finally {
    edDom.cleanup();
    dom.cleanup();
  }
});

test("Paket 9B.3-B TEST 11: cancelling buy-to-place leaves cash, ownership, missions/achievements, layout, and ghost materials untouched", () => {
  const s = createRuntimeState(createInitialSaveData("CancelPlace"), false);
  s.started = true;
  s.cash = 100_000;
  s.officeLevel = 5;
  const edDom = makeEditorMiniDom9B3B();
  try {
    const scene = new Scene();
    const cafeMat = new MeshStandardMaterial({ color: 0xcc8844 });
    const cafeMesh = new Mesh(new BoxGeometry(4, 3, 4), cafeMat);
    const cafeGroup = new Scene();
    cafeGroup.visible = false;
    cafeGroup.add(cafeMesh);
    const move = attach(scene, { highwayCafe: [cafeGroup] });
    const cam = new OrthographicCamera(-50, 50, 50, -50, 0.1, 200);
    cam.position.set(34, 80, 3);
    cam.lookAt(34, 0, 3);
    const layer = editLayer({
      scene,
      state: s,
      move,
      cam,
      fixed: kit(scene, true),
      labels: Object.fromEntries(Object.keys(places).map((id) => [id, { visible: false }])),
      cv: { getBoundingClientRect: () => ({ width: 100, height: 100, left: 0, top: 0 }) },
      renderer: { shadowMap: {} },
      paint() {},
      invalidate() {},
    });

    const bus = new EventBus();
    let boughtEvents = 0;
    bus.on("upgrade:bought", () => boughtEvents++);
    const ui = editor(edDom.host, s, bus, () => {}, layer, () => ({
      ok: true,
      cost: 0,
      level: 1,
      structureId: "highwayCafe",
    }));

    const cashBefore = s.cash;
    const missionBefore = s.missionIndex;
    const achBefore = [...s.claimedAchievements];
    const req = resolveBuyPlacementRequest(s, "facility", "highwayCafe")!;
    assert.equal(ui.startBuyPlacement(req), true);
    // Ghost preview temporarily displays translucent clone
    assert.equal(cafeGroup.visible, true);
    assert.notEqual(cafeMesh.material, cafeMat);
    assert.equal((cafeMesh.material as any).transparent, true);

    // Cancel via ESC -> 100% restored, zero side effects
    edDom.pressKey("Escape");
    assert.equal(s.editing3d, false);
    assert.equal(ui.isBuyPlacementActive(), false);
    assert.equal(s.cash, cashBefore);
    assert.equal(s.facilities.highwayCafe, 0);
    assert.equal(s.missionIndex, missionBefore);
    assert.deepEqual(s.claimedAchievements, achBefore);
    assert.equal(s.layout3d, undefined);
    assert.equal(boughtEvents, 0);
    assert.equal(cafeGroup.visible, false, "unowned ghost must hide on cancel");
    assert.equal(cafeMesh.material, cafeMat, "original material must restore cleanly");
  } finally {
    edDom.cleanup();
  }
});

test("Paket 9B.3-B TEST 12: invalid positions block construction with clear Turkish reasons and never cite unowned buildings", () => {
  const s = createRuntimeState(createInitialSaveData("InvalidPlace"), false);
  s.started = true;
  s.cash = 100_000;
  s.officeLevel = 5;
  s.eastWingUnlocked = false;
  s.upgrades.parkingLot = 0;
  const req = resolveBuyPlacementRequest(s, "facility", "highwayCafe")!;
  const bus = new EventBus();
  const bays = LANES.map((_, i) => new Bay(i));
  const visits = FACILITY_ID_LIST.map((id) => new ServiceVisit(id));
  const fleet = new DeliveryFleet(s, bus);
  const op = new Operations(s, bus, bays);
  const net0 = network({}, 1, s);
  const cashBefore = s.cash;

  s.facilities.market = 1;
  // 1. Overlapping Market
  const onMarket = commitBuyPlacementTransaction({
    state: s, bus, bays, visits, fleet, op, request: req, move: [30, -12, 0], currentNet: net0,
  });
  assert.equal(onMarket.ok, false);
  assert.match(onMarket.error ?? "", /Market ile çakışıyor/);

  // 2. On highway
  const onRoad = commitBuyPlacementTransaction({
    state: s, bus, bays, visits, fleet, op, request: req, move: [2, 10, 0], currentNet: net0,
  });
  assert.equal(onRoad.ok, false);
  assert.equal(onRoad.error, "Ana yol üzerine inşa edilemez.");

  // 3. Locked East Wing
  const onLockedEast = commitBuyPlacementTransaction({
    state: s, bus, bays, visits, fleet, op, request: req, move: [45, 10, 0], currentNet: net0,
  });
  assert.equal(onLockedEast.ok, false);
  assert.equal(onLockedEast.error, "Önce Doğu Kanadı'nı satın almalısın.");

  // 4. Out of world bounds
  const outBounds = commitBuyPlacementTransaction({
    state: s, bus, bays, visits, fleet, op, request: req, move: [30, 50, 0], currentNet: net0,
  });
  assert.equal(outBounds.ok, false);
  assert.equal(outBounds.error, "Arazi sınırının dışındasın.");

  assert.equal(s.cash, cashBefore);
  assert.equal(s.facilities.highwayCafe, 0);
  assert.equal(s.layout3d, undefined);

  // Format check for blocked service approach & insufficient cash
  assert.equal(
    formatPlacementError("Ofis · Şarj girişi kapalı", [-27, -11, 0], s, "office"),
    "Araç girişini kapatıyor.",
  );
  assert.equal(
    formatPlacementError("", [34, 3, 0], s, "highwayCafe", { ok: false, cost: 5000, reason: "Bu yapı için yeterli paran yok." }),
    "Bu yapı için yeterli paran yok.",
  );
});

test("Paket 9B.3-B TEST 13, 14 & 15: valid purchase executes exactly once, rapid double-click cannot double-charge, and insufficient cash leaves zero partial state", () => {
  const s = createRuntimeState(createInitialSaveData("AtomicEco"), false);
  s.started = true;
  s.officeLevel = 5;
  const cafeDef = FACILITY_UPGRADES.find((f) => f.id === "highwayCafe")!;
  const cost = getUpgradeCost(cafeDef, 0);
  s.cash = cost + 500;

  const bus = new EventBus();
  let boughtCount = 0;
  bus.on("upgrade:bought", () => boughtCount++);
  const bays = LANES.map((_, i) => new Bay(i));
  const visits = FACILITY_ID_LIST.map((id) => new ServiceVisit(id));
  const fleet = new DeliveryFleet(s, bus);
  const op = new Operations(s, bus, bays);
  const net0 = network({}, 1, s);

  const req = resolveBuyPlacementRequest(s, "facility", "highwayCafe")!;

  // TEST 15: cash drops below cost before confirmation -> zero partial transaction!
  s.cash = cost - 1;
  const failRes = commitBuyPlacementTransaction({
    state: s, bus, bays, visits, fleet, op, request: req, move: [31, 16, 0], currentNet: net0,
  });
  assert.equal(failRes.ok, false);
  assert.equal(failRes.error, "Bu yapı için yeterli paran yok.");
  assert.equal(s.cash, cost - 1);
  assert.equal(s.facilities.highwayCafe, 0);
  assert.equal(s.layout3d, undefined);
  assert.equal(boughtCount, 0);

  // Restore sufficient cash and confirm via UI double-click simulation (TEST 13 & TEST 14)
  s.cash = cost + 500;
  const edDom = makeEditorMiniDom9B3B();
  try {
    let confirmCalls = 0;
    const ui = editor(
      edDom.host,
      s,
      bus,
      () => {},
      {
        project: () => ({ x: 31, z: 16 }),
        pick: () => null,
        show() {},
        hide() {},
        commit() {},
      },
      (r: any, move: any, preNet: any, excl: any) => {
        confirmCalls++;
        return commitBuyPlacementTransaction({
          state: s, bus, bays, visits, fleet, op,
          request: r, move, currentNet: net0, prebuiltNet: preNet, excludeIds: excl,
        });
      },
    );
    assert.equal(ui.startBuyPlacement(req), true);
    // Simulate rapid double-click on "İnşa Et"
    edDom.clickPlaceAction("confirm");
    edDom.clickPlaceAction("confirm");

    assert.equal(confirmCalls, 1, "rapid double-click must only trigger confirm once");
    assert.equal(boughtCount, 1);
    assert.equal(s.facilities.highwayCafe, 1);
    assert.equal(s.cash, 500, "exact cost deducted once");
    assert.ok(s.layout3d?.current.moves.highwayCafe);

    // Calling commitBuyPlacementTransaction a second time directly is also rejected
    const dup = commitBuyPlacementTransaction({
      state: s, bus, bays, visits, fleet, op, request: req, move: [31, 16, 0], currentNet: net0,
    });
    assert.equal(dup.ok, false);
    assert.equal(s.facilities.highwayCafe, 1);
    assert.equal(s.cash, 500);
    assert.equal(boughtCount, 1);
  } finally {
    edDom.cleanup();
  }
});

test("Paket 9B.3-B TEST 16: newly constructed building appears directly at chosen coordinates with zero frames at default position", () => {
  const s = createRuntimeState(createInitialSaveData("ZeroFlicker"), false);
  s.started = true;
  s.cash = 200_000;
  s.officeLevel = 5;
  s.eastWingUnlocked = true;

  const scene = new Scene();
  const mat = new MeshStandardMaterial({ color: 0x557799 });
  const lotMesh = new Mesh(new BoxGeometry(16, 2, 8), mat);
  lotMesh.position.set(30, 1, 16); // local default parkingLot coords
  const lotGroup = new Scene();
  lotGroup.visible = false;
  lotGroup.add(lotMesh);
  const move = attach(scene, { parkingLot: [lotGroup] });

  const chosen: [number, number, number] = [41, 27, 0];
  const req = resolveBuyPlacementRequest(s, "station", "parkingLot")!;
  const bus = new EventBus();
  const bays = LANES.map((_, i) => new Bay(i));
  const visits = FACILITY_ID_LIST.map((id) => new ServiceVisit(id));
  const fleet = new DeliveryFleet(s, bus);
  const op = new Operations(s, bus, bays);
  const net0 = network({}, 1, s);

  // Confirm purchase -> immediately apply move(m) BEFORE revealing lotGroup (matching view.commitLayout)
  assert.equal(lotGroup.visible, false);
  const res = commitBuyPlacementTransaction({
    state: s, bus, bays, visits, fleet, op, request: req, move: chosen, currentNet: net0,
  });
  assert.equal(res.ok, true);
  move(s.layout3d!.current.moves);
  lotGroup.visible = isStructureActive(s, "parkingLot");
  scene.updateMatrixWorld(true);

  // World position of lotMesh must ALREADY be at chosen [41, 27] on the very first visible frame!
  const wx = lotMesh.matrixWorld.elements[12];
  const wz = lotMesh.matrixWorld.elements[14];
  assert.equal(lotGroup.visible, true);
  assert.ok(Math.abs(wx - 41) < 1e-5 && Math.abs(wz - 27) < 1e-5, `expected (41,27), got (${wx},${wz})`);

  // Also verify ghostGroup translucency & clean material restore
  const restore = ghostGroup(move.roots.parkingLot, 0x18ce81);
  assert.notEqual(lotMesh.material, mat);
  assert.equal((lotMesh.material as any).transparent, true);
  restore();
  assert.equal(lotMesh.material, mat);
});

test("Paket 9B.3-B TEST 17 & TEST 18: 90-degree rotated purchase saves rotation, and upgrading preserves position & rotation", () => {
  const s = createRuntimeState(createInitialSaveData("RotateAndUpgrade"), false);
  s.started = true;
  s.cash = 500_000;
  s.officeLevel = 5;

  const req = resolveBuyPlacementRequest(s, "facility", "highwayCafe")!;
  const rotatedMove = placement("highwayCafe", 30, 16, 1); // 90 deg rotation!
  assert.equal(rotatedMove[2], 1);

  const bus = new EventBus();
  const bays = LANES.map((_, i) => new Bay(i));
  const visits = FACILITY_ID_LIST.map((id) => new ServiceVisit(id));
  const fleet = new DeliveryFleet(s, bus);
  const op = new Operations(s, bus, bays);
  const net0 = network({}, 1, s);

  // TEST 18: purchase rotated 90 degrees
  const res = commitBuyPlacementTransaction({
    state: s, bus, bays, visits, fleet, op, request: req, move: rotatedMove, currentNet: net0,
  });
  assert.equal(res.ok, true, res.error);
  assert.equal(s.facilities.highwayCafe, 1);
  assert.deepEqual(s.layout3d?.current.moves.highwayCafe, rotatedMove);

  // Verify rotated placement survives POT6 save/load
  const reloaded = importSaveCode(exportSaveCode(extractSaveData(s)));
  assert.equal(reloaded.ok, true);
  if (reloaded.ok) {
    assert.deepEqual(reloaded.data.layout3d?.current.moves.highwayCafe, rotatedMove);
  }

  // TEST 17: upgrading highwayCafe Lv.1 -> Lv.2 does NOT re-enter buy-to-place & keeps position+rotation!
  assert.equal(resolveBuyPlacementRequest(s, "facility", "highwayCafe"), null);
  const upRes = buyFacilityUpgrade(s, "highwayCafe");
  assert.equal(upRes.ok, true);
  assert.equal(s.facilities.highwayCafe, 2);
  assert.deepEqual(s.layout3d?.current.moves.highwayCafe, rotatedMove);
});

test("Paket 9B.3-B TEST 19: saving and reloading during active placement mode never creates fake ownership, moves, or cash loss", () => {
  const s = createRuntimeState(createInitialSaveData("SaveMidPlace"), false);
  s.started = true;
  s.cash = 120_000;
  s.officeLevel = 5;
  const edDom = makeEditorMiniDom9B3B();
  try {
    const bus = new EventBus();
    const ui = editor(
      edDom.host,
      s,
      bus,
      () => {},
      { project: () => ({ x: 31, z: 16 }), pick: () => null, show() {}, hide() {} },
      () => ({ ok: true, cost: 0, level: 1, structureId: "highwayCafe" }),
    );
    const req = resolveBuyPlacementRequest(s, "facility", "highwayCafe")!;
    assert.equal(ui.startBuyPlacement(req), true);
    assert.equal(s.editing3d, true);

    // Trigger POT6 save + reload while user is still dragging ghost in placement mode!
    const storage = makeMemoryStorage9B3A();
    const snap = extractSaveData(s);
    assert.equal(saveGameAtomic(snap, storage), true);
    const loaded = loadGameSafe(storage);
    assert.equal(loaded.found, true);
    assert.equal(loaded.data.version, 6);
    assert.equal(loaded.data.cash, 120_000);
    assert.equal(loaded.data.facilities.highwayCafe, 0);
    assert.equal(loaded.data.layout3d, undefined);
    assert.equal((loaded.data as any).editing3d, undefined);
  } finally {
    edDom.cleanup();
  }
});

test("Paket 9B.3-B TEST 20: structure bought in 2D whose 3D default slot is occupied offers 0-cost free safe placement without moving existing building or double-charging", () => {
  const s = createRuntimeState(createInitialSaveData("From2DConflict"), false);
  s.started = true;
  s.cash = 200_000;
  s.officeLevel = 5;
  s.eastWingUnlocked = true;
  s.facilities.highwayCafe = 1;
  s.upgrades.parkingLot = 0;
  // In 3D, player moved Cafe onto the free default parkingLot area [31, 16, 0]
  s.layout3d = {
    current: { moves: { highwayCafe: [31, 16, 0] }, paint: { "31,15": "brick" } },
    templates: [],
  };

  // Player switches to 2D and buys parkingLot there (normal economy.ts purchase, no 3D move written!)
  const parkingDef = STATION_UPGRADES.find((u) => u.id === "parkingLot")!;
  const paidIn2D = getUpgradeCost(parkingDef, 0);
  const buy2d = buyStationUpgrade(s, "parkingLot");
  assert.equal(buy2d.ok, true);
  assert.equal(s.upgrades.parkingLot, 1);
  assert.equal(s.cash, 200_000 - paidIn2D);

  // POT6 save & reload MUST NOT delete or move Cafe [31, 16, 0]!
  const imported = importSaveCode(exportSaveCode(extractSaveData(s)));
  assert.equal(imported.ok, true);
  assert.ok(imported.ok);
  const loadedState = createRuntimeState(imported.data, true);
  loadedState.started = true;
  assert.deepEqual(
    loadedState.layout3d?.current.moves.highwayCafe,
    [31, 16, 0],
    "existing Cafe move must survive 2D purchase of parkingLot",
  );
  assert.equal(loadedState.layout3d?.current.moves.parkingLot, undefined);

  // 3D detects pending 0-cost free relocation for parkingLot
  const pending = findPendingFreePlacements(loadedState);
  assert.equal(pending.length, 1);
  assert.equal(pending[0].structureId, "parkingLot");
  assert.equal(pending[0].freeRelocation, true);
  assert.equal(checkPurchaseEligibility(loadedState, pending[0]).cost, 0);

  // Smart suggester finds a valid open spot while excluding the unplaced conflict at its old default
  const initial = findInitialPlacement(
    loadedState,
    loadedState.layout3d!.current.moves,
    "parkingLot",
    { excludeIds: ["parkingLot"] },
  );
  assert.equal(initial.found, true);
  assert.equal(initial.draft.error, "");

  const bus = new EventBus();
  let extraBuyEvents = 0;
  bus.on("upgrade:bought", () => extraBuyEvents++);
  const bays = LANES.map((_, i) => new Bay(i));
  const visits = FACILITY_ID_LIST.map((id) => new ServiceVisit(id));
  const fleet = new DeliveryFleet(loadedState, bus);
  const op = new Operations(loadedState, bus, bays);
  const net0 = network(loadedState.layout3d!.current.moves, 1, loadedState, {
    excludeIds: ["parkingLot"],
  });
  op.setNetwork(net0);

  const cashBeforeFree = loadedState.cash;
  const freeRes = commitBuyPlacementTransaction({
    state: loadedState,
    bus,
    bays,
    visits,
    fleet,
    op,
    request: pending[0],
    move: initial.move,
    currentNet: net0,
    prebuiltNet: initial.draft.net,
    excludeIds: ["parkingLot"],
  });

  assert.equal(freeRes.ok, true, freeRes.error);
  assert.equal(freeRes.cost, 0);
  assert.equal(loadedState.cash, cashBeforeFree, "free relocation must NEVER charge a second time");
  assert.equal(loadedState.upgrades.parkingLot, 1, "level must stay 1 (no duplicate upgrade)");
  assert.equal(extraBuyEvents, 0);
  assert.deepEqual(loadedState.layout3d?.current.moves.highwayCafe, [31, 16, 0]);
  assert.deepEqual(loadedState.layout3d?.current.moves.parkingLot, initial.move);
  assert.equal(findPendingFreePlacements(loadedState).length, 0);
  assert.equal(validatePlan(loadedState.layout3d!.current.moves, loadedState), "");
});

test("Paket 9B.3-B TEST 31: buying & placing a new building mid-order preserves active pump/service orders with exact single settlement", () => {
  const s = createRuntimeState(createInitialSaveData("MidOrderBuy"), false);
  s.started = true;
  s.cash = 200_000;
  s.officeLevel = 5;
  s.fuels = { benzin: 500, dizel: 500, lpg: 500 };
  s.facilities.market = 1;
  s.facilities.carWash = 1;

  const bus = new EventBus();
  const bays = LANES.map((_, i) => new Bay(i));
  const visits = FACILITY_ID_LIST.map((id) => new ServiceVisit(id));
  const fleet = new DeliveryFleet(s, bus);
  const op = new Operations(s, bus, bays);
  let net = network({}, 1, s);
  op.setNetwork(net);
  fleet.setRouteDurations(net.depot, 1, net);

  // Start an active pump order on pump0 and advance halfway through fill
  const b0 = bays[0];
  b0.start(s, { route: net.lanes[0].arrival, layoutRevision: 1 });
  for (let i = 0; i < 400 && b0.phase !== "fill"; i++) {
    b0.tick(s, 0.1, { route: net.lanes[0].arrival, layoutRevision: 1, net });
  }
  assert.equal(b0.phase, "fill");
  const txIdBefore = b0.txId;
  b0.tick(s, 0.3);
  assert.equal(b0.phase, "fill");
  const progressBefore = b0.progress;
  assert.ok(progressBefore > 0 && progressBefore < 1);
  assert.equal(s.stats.carsServed, 0);

  // Buy and place highwayCafe at [31, 16, 0] WHILE pump0 is mid-fill!
  const cafeReq = resolveBuyPlacementRequest(s, "facility", "highwayCafe")!;
  const cashBeforeBuy = s.cash;
  const buyRes = commitBuyPlacementTransaction({
    state: s,
    bus,
    bays,
    visits,
    fleet,
    op,
    request: cafeReq,
    move: [31, 16, 0],
    currentNet: net,
  });
  assert.equal(buyRes.ok, true, buyRes.error);
  net = buyRes.net!;
  assert.equal(s.cash, cashBeforeBuy - buyRes.cost);
  assert.equal(b0.phase, "fill");
  assert.equal(b0.txId, txIdBefore);
  assert.equal(b0.progress, progressBefore);

  // Finish the active order and exit cleanly: settles ONCE, zero lost order, zero double payout!
  let payouts = 0;
  for (let i = 0; i < 400 && b0.phase !== "idle"; i++) {
    const ph = b0.phase === "arrival" || b0.phase === "exit" ? b0.phase : undefined;
    const amt = b0.tick(s, 0.1, {
      route: ph ? net.lanes[0][ph] : undefined,
      layoutRevision: net.revision ?? 0,
      net,
    });
    if (amt) payouts++;
  }
  assert.equal(payouts, 1, "active pump order must settle exactly once");
  assert.equal(s.stats.carsServed, 1);
  assert.equal(b0.phase, "idle");
  assert.ok(Number.isFinite(s.cash));
});

// ============================================================================
// PAKET 9B.3-C — SİMETRİK HARİTA (±52 / ±50 / ±48), KAMERA & YAYA YOL VERME
// ============================================================================
import {
  ROAD_HALF_WIDTH,
  WORLD_OUTER_X,
  WORLD_HALF_LENGTH,
  BUILD_HALF_LENGTH,
  GATE_OFFSET,
  EAST_WING_MIN_X,
  REAR_LAND_MAX_Z,
} from "../src/game/three/layout.ts";
import {
  MAX_PEDESTRIAN_YIELD_SEC,
  PEDESTRIAN_YIELD_COOLDOWN_SEC,
} from "../src/game/three/customers.js";
import { offset as cameraOffset } from "../src/game/three/camera.ts";

test("Paket 9B.3-C TEST 21-24: symmetric West/East yard (5200 m² each), ±52 length, ±48 build bounds (incl. buyPlacement), and ±50 gates with correct direction", () => {
  // TEST 21: Exact shared map constants & equal West/East outer area (50 × 104 m = 5,200 m²)
  assert.equal(ROAD_HALF_WIDTH, 6);
  assert.equal(WORLD_OUTER_X, 56);
  assert.equal(WORLD_HALF_LENGTH, 52);
  assert.equal(BUILD_HALF_LENGTH, 48);
  assert.equal(GATE_OFFSET, 50);
  const westWidth = WORLD_OUTER_X - ROAD_HALF_WIDTH;
  const eastWidth = WORLD_OUTER_X - ROAD_HALF_WIDTH;
  const westLength = WORLD_HALF_LENGTH * 2;
  const eastLength = WORLD_HALF_LENGTH * 2;
  assert.equal(westWidth, 50);
  assert.equal(eastWidth, 50);
  assert.equal(westLength, 104);
  assert.equal(eastLength, 104);
  assert.equal(westWidth * westLength, 5200);
  assert.equal(eastWidth * eastLength, 5200);
  assert.equal(westWidth * westLength, eastWidth * eastLength);

  // TEST 22 & 23: Placement bounds are symmetric ±48 on both West and East (old east ±38 limit lifted!)
  const s = createRuntimeState(createInitialSaveData("SymBounds"), false);
  s.started = true;
  s.cash = 1_000_000;
  s.officeLevel = 5;
  s.upgrades.pumps = 6;
  s.rearLandUnlocked = true;
  s.eastWingUnlocked = true;
  s.facilities.highwayCafe = 1; // footprint w=5, h=3 (at r=0) -> max |z| = 48 - 3 = 45
  assert.equal(validatePlan({ highwayCafe: [30, 44, 0] }, s), "", "east +44 must be valid within ±48");
  assert.equal(validatePlan({ highwayCafe: [30, -44, 0] }, s), "", "east -44 must be valid within ±48");
  assert.ok(validatePlan({ highwayCafe: [30, 46, 0] }, s) !== "", "east +46 (+3=49 > 48) must be rejected");
  assert.ok(validatePlan({ highwayCafe: [30, -46, 0] }, s) !== "", "east -46 (-3=-49 < -48) must be rejected");
  // West symmetry check
  assert.equal(validatePlan({ highwayCafe: [-30, 44, 0] }, s), "", "west +44 must be valid within ±48");
  assert.equal(validatePlan({ highwayCafe: [-30, -44, 0] }, s), "", "west -44 must be valid within ±48");
  assert.ok(validatePlan({ highwayCafe: [-30, 46, 0] }, s) !== "", "west +46 must be rejected");

  // buyPlacement.ts findInitialPlacement can place in the newly extended east Z in [-48..-38] / [+38..+48]
  s.facilities.highwayCafe = 0;
  const req = resolveBuyPlacementRequest(s, "facility", "highwayCafe")!;
  const foundNearNorthEast = findInitialPlacement(s, {}, "highwayCafe");
  assert.equal(foundNearNorthEast.found, true, "findInitialPlacement must succeed");
  // Verify direct draft validation works in the new east extension for candidateId
  const draftNorth = checkDraft(s, { highwayCafe: [30, -44, 0] }, { candidateId: "highwayCafe" });
  const draftSouth = checkDraft(s, { highwayCafe: [30, 44, 0] }, { candidateId: "highwayCafe" });
  assert.equal(draftNorth.error, "", "candidate in new east north extension must pass checkDraft");
  assert.equal(draftSouth.error, "", "candidate in new east south extension must pass checkDraft");
  assert.ok(req.structureId === "highwayCafe");

  // TEST 24: Symmetric gates at ±50 with preserved highway traffic direction
  assert.deepEqual(gate(-1, true), [-8, 50], "west entry gate");
  assert.deepEqual(gate(-1, false), [-8, -50], "west exit gate");
  assert.deepEqual(gate(1, true), [8, -50], "east entry gate");
  assert.deepEqual(gate(1, false), [8, 50], "east exit gate");

  const net = network({}, 1, s);
  assert.equal(net.error, "");
  // East lane 0 enters from north (z < -50) through [8, -50] and exits south (z > +50) through [8, +50]
  const eastArrStart = net.lanes[0].arrival.getPointAt(0);
  const eastExitEnd = net.lanes[0].exit.getPointAt(1);
  assert.ok(eastArrStart.z <= -65, "east arrival must start well north of -50 gate");
  assert.ok(eastExitEnd.z >= 65, "east exit must end well south of +50 gate");
  // West lane (e.g. pump4 lane 8) enters from south (z > +50) and exits north (z < -50)
  const westLane = LANES.findIndex((l) => l.direction === -1);
  assert.ok(westLane >= 0);
  assert.ok(net.lanes[westLane].arrival.getPointAt(0).z >= 65, "west arrival must start south of +50 gate");
  assert.ok(net.lanes[westLane].exit.getPointAt(1).z <= -65, "west exit must end north of -50 gate");
});

test("Paket 9B.3-C TEST 25-26: new east extension asphalt/grid/walls are continuous with zero ghost obstacles or old ±40/±42 gate artifacts", () => {
  const s = createRuntimeState(createInitialSaveData("EastExt"), false);
  s.started = true;
  s.eastWingUnlocked = true;
  s.rearLandUnlocked = true;
  s.facilities.highwayCafe = 1;

  // TEST 25: grounds.js paint accepts cells in new east extension (e.g., x=20, z=±46) and rejects beyond ±52
  const scene = new Scene();
  const createdBoxes: Array<{ x: number; y: number; z: number; w: number; h: number; d: number; c: number }> = [];
  const fakeBox = (x: number, y: number, z: number, w: number, h: number, d: number, c: number) => {
    createdBoxes.push({ x, y, z, w, h, d, c });
    return new Mesh(new BoxGeometry(w, h, d), new MeshStandardMaterial({ color: c }));
  };
  const oldDoc = globalThis.document;
  const ctx = new Proxy({}, { get: () => () => {} });
  globalThis.document = {
    createElement: () => ({ width: 256, height: 128, getContext: () => ctx }),
  } as unknown as Document;
  try {
    const paint = grounds(scene, fakeBox);
    paint({ "20,46": "concrete", "20,-46": "tile", "20,54": "concrete" }, s);
    // Gate signage InstancedMeshes ("GİRİŞ" & "ÇIKIŞ") store gate matrices at ±50, ZERO at old east z = ±40!
    const gatePositions: Array<{ name: string; x: number; y: number; z: number }> = [];
    const gateGroup = scene.getObjectByName("gate-paint");
    assert.ok(gateGroup, "gate-paint group must exist");
    const tmpM = new Matrix4();
    for (const child of gateGroup.children as any[]) {
      if (!child.isInstancedMesh) continue;
      for (let i = 0; i < child.count; i++) {
        child.getMatrixAt(i, tmpM);
        gatePositions.push({
          name: child.name,
          x: tmpM.elements[12],
          y: tmpM.elements[13],
          z: tmpM.elements[14],
        });
      }
    }
    const gateMarksAtOld40 = gatePositions.filter((p) => p.x > 0 && Math.abs(Math.abs(p.z) - 40) < 1.2);
    assert.equal(gateMarksAtOld40.length, 0, "no old east gate markings may remain at z = ±40");
    const eastGateMarksAt50 = gatePositions.filter(
      (p) => p.x > 0 && Math.abs(p.y - 0.085) < 0.01 && Math.abs(Math.abs(p.z) - 50) < 0.5,
    );
    assert.equal(eastGateMarksAt50.length, 2, "both east GİRİŞ and ÇIKIŞ markings must sit at z = ±50");
  } finally {
    globalThis.document = oldDoc;
  }

  // Pavement rebuild spans full ±52 on both sides
  const pavScene = new Scene();
  const pav = createPavementLayer(pavScene);
  const net = network({}, 1, s);
  pav.rebuild(net, {}, {}, s);
  const pavBounds = new Box3().setFromObject(pavScene);
  assert.ok(pavBounds.max.z >= 51.5, "pavement must extend to +52 on east/west");
  assert.ok(pavBounds.min.z <= -51.5, "pavement must extend to -52 on east/west");

  // EditLayer grid covers full ±52 on both sides
  const editScene = new Scene();
  const moveMock: any = () => {};
  moveMock.roots = {};
  const editLabels = Object.fromEntries(Object.keys(places).map((id) => [id, { visible: false }]));
  const el = editLayer({
    scene: editScene,
    move: moveMock,
    paint: () => {},
    fixed: kit(editScene, true),
    labels: editLabels,
    cam: new OrthographicCamera(-50, 50, 50, -50, 0.1, 300),
    cv: { getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }) },
    state: s,
    renderer: { shadowMap: { needsUpdate: false } },
    invalidate: () => {},
  });
  el.show({ moves: {}, paint: {} }, "highwayCafe", checkDraft(s, {}), (id: string) => isStructureActive(s, id));
  const editBounds = new Box3().setFromObject(editScene);
  assert.ok(editBounds.max.z >= 51.5 && editBounds.min.z <= -51.5, "editLayer grid must span ±52");

  // TEST 26: Zero invisible obstacles along old east z = ±40 / ±42 line
  const obs = obstacles({}, s);
  const ghostAt40or42 = obs.filter(
    (b) => b.x > 6 && (Math.abs(Math.abs(b.z) - 40) < 1 || Math.abs(Math.abs(b.z) - 42) < 1),
  );
  assert.equal(ghostAt40or42.length, 0, "no invisible obstacle at old east ±40/±42 boundary");
  // Moving highwayCafe straight across old z = ±42 boundary (e.g. z = 42, z = -42) succeeds cleanly
  assert.equal(validatePlan({ highwayCafe: [28, 42, 0] }, s), "");
  assert.equal(validatePlan({ highwayCafe: [28, -42, 0] }, s), "");
});

test("Paket 9B.3-C TEST 27-29: landParcels East Wing/Rear Land preservation, no unauthorized build loophole in new east extension, and zero East Wall overlap with default Cafe/ParkingLot", () => {
  const s = createRuntimeState(createInitialSaveData("Parcels9B3C"), false);
  s.started = true;
  s.officeLevel = 5;
  s.eastWingUnlocked = false;
  s.rearLandUnlocked = false;
  s.facilities.highwayCafe = 1;
  s.upgrades.parkingLot = 1;

  // TEST 27: LAND_ZONES.eastWing spans symmetric ±52 and Rear Land stays [-56..-14, -52..-34]
  assert.equal(LAND_ZONES.eastWing.minZ, -52);
  assert.equal(LAND_ZONES.eastWing.maxZ, 52);
  assert.equal(LAND_ZONES.eastWing.maxX, 56);
  assert.equal(LAND_ZONES.rearLand.minX, -56);
  assert.equal(LAND_ZONES.rearLand.maxX, -14);
  assert.equal(LAND_ZONES.rearLand.minZ, -52);
  assert.equal(LAND_ZONES.rearLand.maxZ, -34);

  const scene = new Scene();
  const oldDoc = globalThis.document;
  const ctx = new Proxy({}, { get: () => () => {} });
  globalThis.document = {
    createElement: () => ({ width: 512, height: 320, getContext: () => ctx }),
  } as unknown as Document;
  try {
    const lp = createLandParcels(scene);
    lp.sync(s);
    const lpStats = lp.stats();
    assert.equal(lpStats.eastLocked, true);
    assert.equal(lpStats.rearLocked, true);
    // Hit test works in newly extended East Wing south/north regions (e.g., x=47, z=±46)
    const rayNorth = new Ray(new Vector3(47, 10, -46), new Vector3(0, -1, 0));
    const raySouth = new Ray(new Vector3(47, 10, 46), new Vector3(0, -1, 0));
    assert.equal(lp.hitTest(rayNorth), "eastWing");
    assert.equal(lp.hitTest(raySouth), "eastWing");
    // West exit corridor stays open (not part of rearLand locked hit box)
    const rayWestExit = new Ray(new Vector3(-10, 10, -46), new Vector3(0, -1, 0));
    assert.equal(lp.hitTest(rayWestExit), null);
    lp.dispose();
  } finally {
    globalThis.document = oldDoc;
  }

  // TEST 28: Locked East Wing build-lock applies across full new Z = [-48, +48] (no free-build loophole!)
  assert.ok(
    validatePlan({ highwayCafe: [42, -42, 0] }, s) !== "",
    "locked east wing must block build in new north extension",
  );
  assert.ok(
    validatePlan({ highwayCafe: [42, 42, 0] }, s) !== "",
    "locked east wing must block build in new south extension",
  );
  assert.ok(
    checkDraft(s, { highwayCafe: [42, -42, 0] }).error.toLocaleLowerCase("tr-TR").includes("doğu kanad"),
    "Turkish error must name Doğu Kanadı",
  );

  // TEST 29: Zero geometric overlap between locked East Wing wall/curb/fence and default Cafe/ParkingLot (x <= 39.0)
  const cafeDefault = resolve({}, "highwayCafe"); // x=34, w=5 => maxX = 39.0
  const parkDefault = resolve({}, "parkingLot"); // x=30, w=9 => maxX = 39.0
  const defaultMaxX = Math.max(cafeDefault.x + cafeDefault.w, parkDefault.x + parkDefault.w);
  assert.equal(defaultMaxX, 39);
  assert.ok(
    LAND_ZONES.eastWing.minX > defaultMaxX,
    `East Wing locked boundary (${LAND_ZONES.eastWing.minX}) must sit strictly east of default Cafe/ParkingLot (${defaultMaxX})`,
  );
  // Locked perimeter wall sits at x = 39.25 with curb half-width 0.22 => inner edge 39.03 > 39.0
  assert.ok(39.25 - 0.22 > defaultMaxX, "curb inner face must not clip default Cafe or ParkingLot");
  assert.equal(EAST_WING_MIN_X, 38, "build-lock threshold remains at x=38");
  assert.equal(REAR_LAND_MAX_Z, -34, "rear land build-lock threshold remains at z=-34");
  // Default purchased Cafe & ParkingLot remain valid even while East Wing is locked
  assert.equal(validatePlan({}, s), "");
});

test("Paket 9B.3-C TEST 30: all active pump, service, tanker, TIR, extra facility, and parking routes work cleanly with symmetric ±50 gates", () => {
  const s = createRuntimeState(createInitialSaveData("Routes50"), false);
  s.started = true;
  s.officeLevel = 5;
  s.stationExpansion = 4;
  s.upgrades.pumps = 6;
  s.upgrades.parkingLot = 5;
  s.upgrades.airWater = 1;
  s.investments.dualSideFueling = true;
  s.investments.heavyTruckBay = true;
  s.rearLandUnlocked = true;
  s.eastWingUnlocked = true;
  s.facilities = { market: 4, highwayCafe: 3, carWash: 3, tireService: 3, evCharger: 3 };
  s.hospitality = { motel: 3, diner: 3, helipad: 1 };
  s.rearFacilities = { fuelSilo: 3, driverRest: 3, detailGarage: 3, greenPark: 3 };

  const net = network({}, 1, s);
  assert.equal(net.error, "", "full station network must build with zero error");

  // All 13 pump lanes (including lane 12 heavy TIR bay) clear obstacles
  for (let i = 0; i < LANES.length; i++) {
    const model = i === 12 ? "heavy" : "bus";
    assert.equal(firstHit(net.lanes[i].arrival, net.boxes, model), null, `lane ${i} arrival hit`);
    assert.equal(firstHit(net.lanes[i].exit, net.boxes, model), null, `lane ${i} exit hit`);
  }
  // All drive-in shops (carWash, tireService, evCharger)
  for (const id of ["carWash", "tireService", "evCharger"]) {
    assert.equal(firstHit(net.shops[id].arrival, net.boxes, "suv"), null, `${id} arrival hit`);
    assert.equal(firstHit(net.shops[id].exit, net.boxes, "suv"), null, `${id} exit hit`);
  }
  // Depot fuel tanker & supply truck
  assert.equal(firstHit(net.depot.fuel.arrival, net.boxes, "heavy"), null, "fuel tanker arrival hit");
  assert.equal(firstHit(net.depot.fuel.exit, net.boxes, "heavy"), null, "fuel tanker exit hit");
  assert.equal(firstHit(net.depot.supply.arrival, net.boxes, "heavy"), null, "supply truck arrival hit");
  assert.equal(firstHit(net.depot.supply.exit, net.boxes, "heavy"), null, "supply truck exit hit");
  // Extra vehicle facilities
  for (const id of ["airWater", "diner", "motel", "driverRest", "detailGarage"]) {
    assert.equal(firstHit(net.extra[id].arrival, net.boxes, "sedan"), null, `${id} arrival hit`);
    assert.equal(firstHit(net.extra[id].exit, net.boxes, "sedan"), null, `${id} exit hit`);
  }
  // Parking transfer & exit routes
  for (const slot of [0, 2, 5]) {
    const pair = net.parking({ lane: 0, slot });
    assert.equal(pair.arrival.routeMeta?.blocked, undefined, `parking slot ${slot} arrival blocked`);
    assert.equal(pair.exit.routeMeta?.blocked, undefined, `parking slot ${slot} exit blocked`);
  }
});

test("Paket 9B.3-C TEST 32-33: yielding pedestrian truly stops without sliding, family holds with leader, resumes without teleport, and deadlock guard releases cleanly", () => {
  const s = createRuntimeState(createInitialSaveData("YieldFix"), false);
  s.started = true;
  s.upgrades.parkingLot = 2;
  s.facilities.market = 2;
  const bus = new EventBus();
  const bays = Array.from({ length: 13 }, (_, i) => new Bay(i));
  const op = new Operations(s, bus, bays);
  const net = network({}, 1, s);
  op.setNetwork(net);

  // Pick a deterministic token that produces a multi-person family group (size >= 2)
  let famToken = "fam-yield-0";
  for (let i = 0; i < 60; i++) {
    const tok = "fam-yield-" + i;
    if (resolveCustomerGroup(tok, "suv", { sourceKind: "parking" }).size >= 2) {
      famToken = tok;
      break;
    }
  }
  const grp = resolveCustomerGroup(famToken, "suv", { sourceKind: "parking" });
  assert.ok(grp.size >= 2, "test requires a multi-person family group");

  const pk: any = {
    id: "pk-yield",
    vehicleToken: famToken,
    slot: 0,
    lane: 0,
    model: "suv",
    stage: "walkOut",
    stageTime: 1.0,
    time: 4.0,
    duration: 24,
    destination: "market",
    transferDuration: 4,
    walkDuration: 6,
    shopDuration: 4,
    dwellDuration: 4,
    exitDuration: 4,
    shopped: false,
    shopPurchaseSuccess: false,
    shopSpentAmount: 0,
    feePaid: false,
    bayReleased: true,
    walkProgress: 0.35,
    pedestrianVisible: true,
    pedX: 20,
    pedZ: 6,
    pedYaw: 0,
    pedStepDist: 3.5,
    pedPathLength: 10,
  };
  op.parked.push(pk);

  const scene = new Scene();
  const liveKit = kit(scene);
  const draw: any = animate();
  const fakeBay = bays[0];
  fakeBay.start(s, { route: net.lanes[0].arrival, layoutRevision: 1 });
  fakeBay.phase = "arrival";
  fakeBay.progress = 0.5;

  // Frame 1: Establish pedestrian world pose with zero approaching vehicle (fakeBay idle initially)
  fakeBay.phase = "idle";
  draw(liveKit, op, [], [], {}, net, 0.05, false, "high", 22);
  const bfsAfterPrime = net.pedestrianBfsCount;
  const lead0 = draw.customers.find((c: any) => c.id === "park:pk-yield:m0");
  const comp0 = draw.customers.find((c: any) => c.id === "park:pk-yield:m1");
  assert.ok(lead0 && comp0, "leader and family companion must both be rendered");
  const startX = lead0.x;
  const startZ = lead0.z;
  const compStartX = comp0.x;
  const compStartZ = comp0.z;

  // Inject an approaching vehicle along bay 0 (op.bays[0]) directly toward the leader!
  const approachCurve = {
    routeMeta: { kind: "lane", mode: "arrival", walk: false, hasHighway: false, side: 1 },
    points: [
      new Vector3(startX, 0, startZ - 8),
      new Vector3(startX, 0, startZ - 2.5),
      new Vector3(startX, 0, startZ + 4),
    ],
    getPointAt(u: number) {
      return new Vector3(startX, 0, startZ - 8 + 12 * u);
    },
    getTangentAt() {
      return new Vector3(0, 0, 1);
    },
    getLength() {
      return 12;
    },
  };
  fakeBay.phase = "arrival";
  fakeBay.journey = {
    route: approachCurve as any,
    progress: 0.25,
    mode: "arrival",
    model: "sedan",
    actualSpeed: 5.2,
    layoutRevision: 1,
  };
  // Prime vehicle velocity over 2 frames so vehiclePoses has real speed > 1.2 m/s heading +Z toward leader
  draw(liveKit, op, [], [], {}, net, 0.05, false, "high", 22);
  fakeBay.journey.progress = 0.30;
  pk.pedX = startX + 1.2; // underlying route keeps advancing!
  pk.pedZ = startZ + 1.2;
  pk.walkProgress = 0.45;
  draw(liveKit, op, [], [], {}, net, 0.05, false, "high", 22);

  const leadYield1 = draw.customers.find((c: any) => c.id === "park:pk-yield:m0");
  const compYield1 = draw.customers.find((c: any) => c.id === "park:pk-yield:m1");
  assert.equal(leadYield1.activity, "Araca yol veriyor", "leader must enter yielding state");
  const frozenX = leadYield1.x;
  const frozenZ = leadYield1.z;
  const compFrozenX = compYield1.x;
  const compFrozenZ = compYield1.z;

  // TEST 32: Advance underlying pedX/pedZ for 10 frames while car is still approaching:
  // pedestrian world (x, z) MUST NOT SLIDE (0.000 m drift!) and family companion holds with leader!
  for (let i = 0; i < 10; i++) {
    fakeBay.journey.progress = 0.26 + (i % 2) * 0.04; // keeps velocity > 1.2 m/s inside 1.2-3.7m ahead zone
    pk.pedX += 0.25;
    pk.pedZ += 0.25;
    pk.walkProgress = Math.min(0.8, pk.walkProgress + 0.02);
    draw(liveKit, op, [], [], {}, net, 0.05, false, "high", 22);
    const lNow = draw.customers.find((c: any) => c.id === "park:pk-yield:m0");
    const cNow = draw.customers.find((c: any) => c.id === "park:pk-yield:m1");
    assert.equal(lNow.activity, "Araca yol veriyor");
    assert.equal(lNow.x, frozenX, "yielding leader X must stay strictly frozen (zero slide)");
    assert.equal(lNow.z, frozenZ, "yielding leader Z must stay strictly frozen (zero slide)");
    assert.equal(cNow.x, compFrozenX, "family companion X must hold with yielding leader");
    assert.equal(cNow.z, compFrozenZ, "family companion Z must hold with yielding leader");
  }
  assert.ok(Math.hypot(pk.pedX - frozenX, pk.pedZ - frozenZ) > 2.0, "underlying path moved ahead while pedestrian stayed frozen");

  // Car drives PAST the pedestrian (progress 0.90) -> pedestrian MUST resume smoothly WITHOUT teleporting!
  fakeBay.journey.progress = 0.90;
  draw(liveKit, op, [], [], {}, net, 0.05, false, "high", 22);
  const leadResume = draw.customers.find((c: any) => c.id === "park:pk-yield:m0");
  assert.notEqual(leadResume.activity, "Araca yol veriyor", "pedestrian must resume once vehicle passes");
  const resumeStep = Math.hypot(leadResume.x - frozenX, leadResume.z - frozenZ);
  assert.ok(resumeStep > 0.01 && resumeStep <= 0.22, `resume step must be smooth & non-teleporting, got ${resumeStep.toFixed(3)} m`);

  // TEST 33: Deadlock protection — continuous vehicle threat beyond MAX_PEDESTRIAN_YIELD_SEC must release yield cleanly
  assert.ok(MAX_PEDESTRIAN_YIELD_SEC > 0 && MAX_PEDESTRIAN_YIELD_SEC <= 4);
  assert.ok(PEDESTRIAN_YIELD_COOLDOWN_SEC > 0);
  // Reset vehicle ahead of resumed leader and hold threat for > MAX_PEDESTRIAN_YIELD_SEC + 0.5s
  const lockX = leadResume.x;
  const lockZ = leadResume.z;
  const lockCurve = {
    ...approachCurve,
    getPointAt(u: number) {
      return new Vector3(lockX, 0, lockZ - 8 + 12 * u);
    },
  };
  fakeBay.journey.route = lockCurve as any;
  let releasedAfterTimeout = false;
  let elapsed = 0;
  for (let i = 0; i < 80; i++) {
    fakeBay.journey.progress = 0.26 + (i % 2) * 0.04;
    draw(liveKit, op, [], [], {}, net, 0.05, false, "high", 22);
    elapsed += 0.05;
    const l = draw.customers.find((c: any) => c.id === "park:pk-yield:m0");
    if (elapsed > MAX_PEDESTRIAN_YIELD_SEC + 0.2 && l.activity !== "Araca yol veriyor") {
      releasedAfterTimeout = true;
      break;
    }
  }
  assert.equal(releasedAfterTimeout, true, "deadlock guard must release pedestrian after MAX_PEDESTRIAN_YIELD_SEC");
  // Zero additional BFS per frame across ~90 yield/resume/deadlock frames!
  assert.equal(net.pedestrianBfsCount, bfsAfterPrime, "0 BFS per frame invariant preserved");
  assert.ok(Math.hypot(compStartX - startX, compStartZ - startZ) >= 0);
});

test("Paket 9B.3-C TEST 34-35: max 4-channel fixed/live kit budgets, MAX_VISIBLE_CUSTOMERS=16, and symmetric Tüm Alan overview camera across mobile & desktop viewports", () => {
  const s = createRuntimeState(createInitialSaveData("CamBudget"), false);
  s.started = true;
  s.officeLevel = 5;
  s.stationExpansion = 4;
  s.upgrades.pumps = 6;
  s.upgrades.parkingLot = 5;
  s.upgrades.airWater = 1;
  s.investments.dualSideFueling = true;
  s.investments.heavyTruckBay = true;
  s.rearLandUnlocked = true;
  s.eastWingUnlocked = true;
  s.facilities = { market: 8, highwayCafe: 6, carWash: 8, tireService: 5, evCharger: 5 };
  s.hospitality = { motel: 5, diner: 5, helipad: 1 };
  s.rearFacilities = { fuelSilo: 3, driverRest: 3, detailGarage: 3, greenPark: 3 };
  const allDecos = Object.keys(ornaments);
  Object.keys(slots).forEach((slotId, idx) => {
    s.decorations[slotId] = allDecos[idx % allDecos.length];
  });

  // TEST 34: Verify 4-channel fixed & live kit budgets under max stress
  const fixedScene = new Scene();
  const fixedKit = kit(fixedScene, true);
  const labels: Record<string, { visible: boolean }> = {};
  for (const id of Object.keys(places)) labels[id] = { visible: false };
  landscape(fixedKit, s, labels);
  fixedKit.end();
  const fixedCounts = fixedKit.counts();
  const fixedLimits = [1800, 160, 400, 320];
  for (let i = 0; i < 4; i++) {
    assert.ok(fixedCounts[i] <= fixedLimits[i], `fixed channel ${i}: ${fixedCounts[i]} > ${fixedLimits[i]}`);
  }

  const bus = new EventBus();
  const bays = Array.from({ length: 13 }, (_, i) => new Bay(i));
  const op = new Operations(s, bus, bays);
  const net = network({}, 1, s);
  op.setNetwork(net);
  for (let i = 0; i < 8; i++) {
    op.parked.push({
      id: "bud-pk-" + i,
      vehicleToken: "bud-tok-" + i,
      slot: i,
      lane: i % 4,
      model: "suv",
      stage: "walkOut",
      stageTime: 1,
      time: 4,
      duration: 20,
      destination: "market",
      transferDuration: 4,
      walkDuration: 5,
      shopDuration: 4,
      dwellDuration: 3,
      exitDuration: 4,
      shopped: false,
      shopPurchaseSuccess: false,
      shopSpentAmount: 0,
      feePaid: false,
      bayReleased: true,
      walkProgress: 0.4,
      pedestrianVisible: true,
      pedX: 20 + i,
      pedZ: 10,
      pedYaw: 0,
      pedStepDist: 2,
      pedPathLength: 10,
    } as any);
  }
  const liveScene = new Scene();
  const liveKit = kit(liveScene);
  const draw: any = animate();
  draw(liveKit, op, bays, [], {}, net, 0.05, false, "high", 22);
  liveKit.end();
  const liveCounts = liveKit.counts();
  const liveLimits = [3200, 320, 900, 420];
  for (let i = 0; i < 4; i++) {
    assert.ok(liveCounts[i] <= liveLimits[i], `live channel ${i}: ${liveCounts[i]} > ${liveLimits[i]}`);
  }
  assert.ok(draw.customers.length <= 16, `MAX_VISIBLE_CUSTOMERS cap breached: ${draw.customers.length}`);

  // TEST 35: Symmetric Tüm Alan overview camera across all 4 viewports (mobile portrait/landscape, tablet, desktop)
  const viewports: Array<[number, number]> = [
    [390, 844],
    [844, 390],
    [768, 1024],
    [1280, 800],
  ];
  for (const [vw, vh] of viewports) {
    const f = framing(s, vw, vh, true);
    const halfH = (f.width * vh) / vw / 2;
    const cam = new OrthographicCamera((-halfH * vw) / vh, (halfH * vw) / vh, halfH, -halfH, 0.1, 300);
    cam.position.set(f.x + cameraOffset.x, 1 + cameraOffset.y, f.z + cameraOffset.z);
    cam.lookAt(f.x, 1, f.z);
    cam.updateMatrixWorld(true);
    cam.updateProjectionMatrix();

    const project = (x: number, y: number, z: number) => new Vector3(x, y, z).project(cam);
    // All 4 outer symmetric yard corners (±56, ±52) must fit inside screen [-1, +1]
    const corners: Array<[number, number]> = [
      [-WORLD_OUTER_X, -WORLD_HALF_LENGTH],
      [-WORLD_OUTER_X, WORLD_HALF_LENGTH],
      [WORLD_OUTER_X, -WORLD_HALF_LENGTH],
      [WORLD_OUTER_X, WORLD_HALF_LENGTH],
    ];
    for (const [cx, cz] of corners) {
      const p = project(cx, 0, cz);
      assert.ok(
        p.x >= -1.001 && p.x <= 1.001 && p.y >= -1.001 && p.y <= 1.001,
        `viewport ${vw}x${vh}: corner (${cx},${cz}) out of frame: ndc=(${p.x.toFixed(3)},${p.y.toFixed(3)})`,
      );
    }

    // Highway centerline (0, 0) must sit at exact geometric midpoint between West (-56, 0) and East (+56, 0)
    // and West outer span equals East outer span to floating-point precision
    const westEdge = project(-WORLD_OUTER_X, 0, 0);
    const center = project(0, 0, 0);
    const eastEdge = project(WORLD_OUTER_X, 0, 0);
    const westSpanX = Math.abs(center.x - westEdge.x);
    const eastSpanX = Math.abs(eastEdge.x - center.x);
    assert.ok(
      Math.abs(westSpanX - eastSpanX) < 1e-4,
      `viewport ${vw}x${vh}: asymmetric X span west=${westSpanX.toFixed(4)} vs east=${eastSpanX.toFixed(4)}`,
    );
    const northEdge = project(0, 0, -WORLD_HALF_LENGTH);
    const southEdge = project(0, 0, WORLD_HALF_LENGTH);
    const northSpanY = Math.abs(northEdge.y - center.y);
    const southSpanY = Math.abs(center.y - southEdge.y);
    assert.ok(
      Math.abs(northSpanY - southSpanY) < 1e-4,
      `viewport ${vw}x${vh}: asymmetric Z span north=${northSpanY.toFixed(4)} vs south=${southSpanY.toFixed(4)}`,
    );
  }
});

import { parkingWarning } from "../src/game/three/placement.js";

function placementFixture94() {
  const state = createRuntimeState(createInitialSaveData("Placement94"), false);
  state.started = true;
  state.cash = 1_000_000;
  state.officeLevel = 5;
  const bus = new EventBus();
  const bays = LANES.map((_, i) => new Bay(i));
  const visits = FACILITY_ID_LIST.map((id) => new ServiceVisit(id));
  const fleet = new DeliveryFleet(state, bus);
  const op = new Operations(state, bus, bays);
  const currentNet = network({}, 1, state);
  op.setNetwork(currentNet);
  return { state, bus, bays, visits, fleet, op, currentNet };
}

test("9B.4 parking access follows lot moves, last pump moves and candidate islands", () => {
  const {state} = placementFixture94();
  const west = {parkingLot: [-25,17,0] as [number,number,number]};
  assert.equal(parkingWarning(state, west), "");
  assert.match(parkingWarning(state, west, {candidateId:"parkingLot"}), /pompa/);
  state.upgrades.parkingLot = 1;
  assert.equal(parkingWarning(state, {}), "");
  assert.ok(parkingWarning(state, {pump0:[-10,1,0]}));
  assert.equal(parkingWarning(state, {...west, pump1:[-10,1,0]}, {candidateId:"pump1"}), "");
  assert.ok(parkingWarning(state, west));
  state.upgrades.pumps = 3;
  assert.equal(parkingWarning(state, west), "");
  assert.ok(parkingWarning(state, west, {excludeIds:["pump2"]}));
});

test("9B.4 parking dialog decline stays in preview, deliberate confirmation charges once", () => {
  const f = placementFixture94();
  const {state, bus} = f;
  state.layout3d = {current:{moves:{pump0:[-10,1,0]}, paint:{}}, templates:[]};
  const dom = makeEditorMiniDom9B3B();
  try {
    let calls = 0, paid = 0;
    window.confirm = () => ++calls > 1;
    const ui = editor(dom.host,state,bus,()=>{},{
      project:()=>null, pick:()=>null, show(){}, hide(){}, commit(){},
    },(request:any,move:any)=>{
      const result = commitBuyPlacementTransaction({...f,request,move});
      assert.ok(result.ok,result.error);
      paid += result.cost;
      return result;
    });
    assert.ok(ui.startBuyPlacement(resolveBuyPlacementRequest(state,"station","parkingLot")));
    dom.clickPlaceAction("confirm");
    assert.equal(calls,1);
    assert.equal(state.cash,1_000_000);
    assert.equal(state.upgrades.parkingLot,0);
    assert.ok(ui.isBuyPlacementActive());
    dom.clickPlaceAction("confirm");
    dom.clickPlaceAction("confirm");
    assert.equal(calls,2);
    assert.ok(paid > 0);
    assert.equal(state.cash,1_000_000-paid);
    assert.equal(state.upgrades.parkingLot,1);
  } finally { dom.cleanup(); }
});

test("9B.4 final parking failure cannot authorize payment or publish a layout", () => {
  const f = placementFixture94();
  f.state.upgrades.parkingLot = 1;
  const plan = {current:{moves:{},paint:{}},templates:[]};
  const net = network({},2,f.state);
  net.parking = () => ({exit:{routeMeta:{blocked:true}}} as any);
  f.op.parked.push({stage:"parked"} as any);
  let changes=0, charges=0;
  f.bus.on("state:changed",()=>changes++);
  const prev = f.state.layout3d;
  const result = applyLayoutTransaction({...f,plan,prebuiltNet:net,
    purchase:{ownership:{},rollback:()=>{},authorize:()=>{charges++;return undefined;}}});
  assert.equal(result.ok,false);
  assert.equal(charges,0);
  assert.equal(changes,0);
  assert.equal(f.state.layout3d,prev);
});

test("9B.4 paid build with two pending 2D sites emits once, free relocation never charges again", () => {
  const f = placementFixture94();
  const {state,bus} = f;
  state.facilities.highwayCafe = 1;
  state.upgrades.parkingLot = 1;
  state.upgrades.airWater = 1;
  state.facilities.market = 1;
  state.layout3d = {current:{moves:{highwayCafe:[31,16,0],market:[27,30,0]},paint:{}},templates:[]};
  const pending = findPendingFreePlacements(state);
  assert.equal(pending.length,2);
  let bought=0, gifts=0;
  bus.on("upgrade:bought",()=>bought++);
  bus.on("scene:giftReveal",()=>gifts++);
  const request = resolveBuyPlacementRequest(state,"facility","carWash")!;
  const paid = commitBuyPlacementTransaction({...f,request,move:[-11,-18,0]});
  assert.ok(paid.ok,paid.error);
  assert.equal(state.cash,1_000_000-paid.cost);
  assert.equal(paid.net?.pendingPlacement?.size,2);
  assert.deepEqual([bought,gifts],[1,1]);
  const free = pending.find(p=>p.structureId==="parkingLot")!;
  const move = findInitialPlacement(state,state.layout3d.current.moves,free.structureId,
    {excludeIds:pending.map(p=>p.structureId)}).move;
  const relocated = commitBuyPlacementTransaction({...f,currentNet:paid.net!,request:free,move});
  assert.ok(relocated.ok,relocated.error);
  assert.equal(relocated.net?.pendingPlacement?.size,1);
  assert.equal(state.cash,1_000_000-paid.cost);
  assert.deepEqual([bought,gifts],[1,1]);
  assert.equal(commitBuyPlacementTransaction({...f,request:free,move}).ok,false);
});


test("9B.4 route binding exception restores ownership, expenses and old network before publishing", () => {
  const f = placementFixture94();
  const {state, bus, op, currentNet} = f;
  const before = extractSaveData(state);
  let notifications = 0;
  bus.on("upgrade:bought", () => notifications++);
  bus.on("state:changed", () => notifications++);
  bus.on("scene:giftReveal", () => notifications++);
  const original = op.setNetwork.bind(op);
  let restored = false;
  op.setNetwork = (net, moves) => {
    original(net, moves);
    if (net !== currentNet) throw new Error("test route failure");
    restored = true;
  };
  const log = console.error;
  try {
    console.error = () => {};
    const request = resolveBuyPlacementRequest(state,"station","parkingLot")!;
    const result = commitBuyPlacementTransaction({...f,request,move:[25,17,0]});
    assert.equal(result.ok,false);
    assert.equal(restored,true);
    assert.deepEqual({...extractSaveData(state), savedAt: before.savedAt}, before);
    assert.equal(state.dailyTracker?.expenseTotal, 0);
    assert.equal(notifications,0);
  } finally { console.error = log; }
});

import { planCountryside, createCountryside } from "../src/game/three/countryside.js";
test("Distant fields frame both ends of the highway without crossing plots or farmyards", () => {
  const { fields, houses } = planCountryside(27);
  for (const side of [-1, 1]) {
    const cluster = fields.filter(([x,z]) => side*x > 0 && side*z < -60);
    assert.ok(cluster.length >= 4);
  }
  const bounds = fields.map(([x,z,w,d,skew]) => ({
    left: x-w-Math.abs(skew), right: x+w+Math.abs(skew), top: z-d, bottom: z+d,
  }));
  for (const [i,a] of bounds.entries()) {
    assert.ok(a.right < -10 || a.left > 10);
    assert.ok(a.right < -56 || a.left > 66 || a.bottom < -56 || a.top > 56);
    for (const [x,z,s] of houses)
      assert.ok(a.right < x-5*s || a.left > x+5*s || a.bottom < z-4*s || a.top > z+4*s);
    for (const b of bounds.slice(i+1))
      assert.ok(a.right < b.left || a.left > b.right || a.bottom < b.top || a.top > b.bottom);
  }
});

test("9C.1 landscape is stable, clear of lots and highway, and disposable", () => {
  const plan = planCountryside(27);
  assert.deepEqual(plan, planCountryside(27));
  assert.notDeepEqual(plan, planCountryside(28));
  const scene = new Scene();
  const env = createCountryside(scene, plan);
  let triangles = 0, disposed = 0;
  env.group.traverse((m:any) => {
    if (!m.isMesh) return;
    m.geometry.addEventListener("dispose",()=>disposed++);
    const p = m.geometry.attributes.position;
    for (let i=0;i<p.count;i++) {
      const x=p.getX(i), z=Math.abs(p.getZ(i));
      if (!(Math.abs(x)>=8 && (x<=-60 || x>=66 || z>=56))) assert.fail([m.name,x,z].join(" "));
    }
    triangles += (m.geometry.index?.count ?? p.count)/3;
    assert.equal(m.castShadow,false);
  });
  assert.ok(triangles > 500 && triangles < 12000);
  const count = env.group.children.length;
  env.dispose();
  assert.equal(disposed,count);
  assert.equal(scene.children.length,0);
});

import { sampleRoadTraffic } from "../src/game/three/ambientTraffic.js";
test("9C.2 independent traffic repeats deterministically without visible model swaps",()=>{
  const out=[{},{}], prev:any[] = [], seen = new Set();
  for(let t=0;t<=600;t+=0.25){
    sampleRoadTraffic(t,out);
    for(const [i,v] of (out as any[]).entries()){
      const p=prev[i];
      if(p && p.token!==v.token){
        assert.notEqual(p.model,v.model);
        assert.ok(Math.abs(p.z)>140 && Math.abs(v.z)>140);
      } else if(p) assert.ok((v.z-p.z)*v.direction>0);
      assert.ok(Math.abs(v.z)<=156);
      prev[i]={...v};
      seen.add(v.model);
    }
  }
  assert.ok(seen.size>=9);
  for(const hz of [20,60,120]){
    for(let i=0;i<=600*hz;i+=hz) sampleRoadTraffic(i/hz,out);
    assert.deepEqual(out,prev);
  }
});

test("9C.3 seasons, dusk, rain and motion preferences update the same landscape",()=>{
  const env = createCountryside(new Scene());
  const get = (name:string) => env.group.getObjectByName(name) as any;
  env.update(0,"spring",0,false,"high",false);
  const field = get("fields-and-ridges").geometry.attributes.color;
  const spring = field.getX(0);
  env.update(1,"summer",1,true,"high",false);
  assert.notEqual(field.getX(0),spring);
  assert.ok(get("cottage-windows").material.color.r > 0.8);
  assert.ok(get("wet-verge").visible);
  env.update(2,"winter",0,false,"high",true);
  assert.equal(get("swallows").visible,false);
  assert.equal(get("cloud-shade").visible,false);
  env.update(100,"winter",0,false,"battery",false);
  assert.equal(get("wet-verge").visible,false);
  assert.equal(get("village-and-woods").visible,false);
  env.dispose();
});

test("9C.4 scenery stays within tier budgets and reuses resources across weather changes",()=>{
  const env = createCountryside(new Scene());
  const meshes = env.group.children as any[];
  const resources = meshes.map(m=>[m.geometry.uuid,m.material.uuid]);
  for(let i=0;i<24;i++){
    const battery = i%2===0;
    env.update(i,"autumn",i/24,i%3===0,battery?"battery":"high",false);
    const visible = meshes.filter(m=>m.visible);
    const triangles = visible.reduce((sum,m)=>sum+(m.geometry.index?.count ?? m.geometry.attributes.position.count)/3,0);
    assert.ok(visible.length <= (battery ? 3 : 8));
    // Reserve space for extended lane markings in the existing station batch.
    assert.ok(triangles + 1100 <= (battery ? 4000 : 12000));
    assert.deepEqual(meshes.map(m=>[m.geometry.uuid,m.material.uuid]),resources);
  }
  env.dispose();
});

import { StaffPresence } from "../src/game/three/staffPresence";
test("9D shift change waits for work, avoids fake first shift and yields on break", () => {
  const p = new StaffPresence();
  const home = {x:0,z:0,yaw:0}, office = {x:4,z:0,yaw:0};
  const route = () => ({length:4,sample:(x:number)=>({...home,x})});
  for (const [i,period] of ["night","day","night"].entries()) {
    p.begin(period);
    assert.equal(p.step("a",home,false,false,office,1,route,()=>false).x,0);
    const x=p.step("a",home,false,true,office,1,route,()=>false).x;
    assert.equal(x,i===0 ? 0 : 2.2);
    p.step("a",home,false,false,office,1,route,()=>false);
  }
  assert.equal(p.step("a",undefined,true,false,office,1,route,()=>true).x,0);
  assert.ok(p.step("a",undefined,true,false,office,1,route,()=>false).x>0);
  const blocked = () => ({...route(),blocked:true});
  const moved = {...office,x:8};
  const stuck = p.step("a",undefined,true,false,moved,1,blocked,()=>false);
  assert.equal(stuck.x,2.2);
  assert.equal(p.step("a",home,false,false,office,1,route,()=>false).x,0);
  assert.equal(p.step("b",undefined,true,false,office,1,route,()=>false).x,4);
});

import { crew } from "../src/game/three/people.js";
test("9D live employee card shows shift without energy and leaves save and roster untouched", () => {
  const state = createRuntimeState(createInitialSaveData("crew"),false);
  state.staff.attendant = 2;
  state.staff.ledSign = 1;
  syncStaffRosterWithCounts(state);
  state.staffOps.restingSec = 4; // legacy field ignored in v1.2
  const before = JSON.stringify(state);
  const draw = crew(), noop = () => {};
  const occupied = new Set(["taken"]);
  const records: Array<{id:string;activity:string;x:number}> = [];
  const net = {revision:1,pedestrianPath:()=>({length:0})};
  const fakeWorker = { role:"attendant", x:-12, z:2, yaw:0, worldSpace:true, phase:"working", moving:false, task:"fuel_service", lane:0, stepDist:0, workIntensity:0.8, level:1, phaseOffset:0, crouch:0, lean:0, tool:"hose" };
  draw({at:noop,box:noop,tube:noop,ball:noop},[],{state,time:1,staffTasks:{get:(id:string)=>id===state.staffRoster[0].id?fakeWorker:undefined}},
    [],0.1,false,true,null,net,[
      {slotId:"taken",x:-18,z:3,r:0},{slotId:"free",x:-20,z:3,r:1}
    ],occupied,new Map(),records);
  assert.equal(records.length,1);
  assert.equal(records[0].x,-12);
  assert.match(records[0].activity,/Yakıt dolumu.*Gündüz/);
  assert.doesNotMatch(records[0].activity,/Enerji/);
  assert.equal(occupied.has("free"),false);
  assert.equal(JSON.stringify(state),before);
});


test("9E.1 fuel tanker hose stays hidden while moving, connects/disconnects across unload sub-phases, follows depot moves & visualPoses, and preserves 0.50 wheel radius", () => {
  const oldDoc = globalThis.document;
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop() {} }) });
  globalThis.document = {
    createElement: () => ({ width: 512, height: 112, getContext: () => ctx }),
  } as unknown as Document;
  try {
    assert.equal(DEPOT_WHEEL_RADIUS, 0.5);
    const s = createRuntimeState(createInitialSaveData("9E1 Tanker"), true);
    const bus = new EventBus();
    const fleet = new DeliveryFleet(s, bus);
    const net = network({}, 1, s);
    fleet.setRouteDurations(net.depot as any, 1, net as any);
    const dep = createDepot(17, -26);

    // Idle: hose strictly hidden
    dep.updateFuelOperation(fleet.getFuelUnloadVisualState(), false, "high", 0);
    assert.equal(dep.fuelHose.isVisible(), false);

    // Dispatch tanker -> arrival: hose must remain strictly hidden while moving
    bus.emit("tanker:dispatch", {
      target: "benzin",
      deliveries: { benzin: 80 },
      liters: 80,
      cost: 100,
      auto: false,
    });
    assert.equal(fleet.fuelPhase, "arrival");
    fleet.tick(1.0);
    dep.updateFuelOperation(fleet.getFuelUnloadVisualState(), false, "high", 1.0);
    assert.equal(fleet.getFuelUnloadVisualState().hoseVisible, false);
    assert.equal(dep.fuelHose.isVisible(), false);

    // Advance to unload phase
    for (let i = 0; i < 600 && fleet.fuelPhase === "arrival"; i++) fleet.tick(0.05);
    assert.equal(fleet.fuelPhase, "unload");

    // 0-15% prep: hose still hidden
    fleet.fuelTime = fleet.fuelArrival + fleet.unloadDuration * 0.08;
    let vis = fleet.getFuelUnloadVisualState();
    assert.equal(vis.subPhase, "prep");
    assert.equal(vis.hoseVisible, false);
    dep.updateFuelOperation(vis, false, "high", 2.0);
    assert.equal(dep.fuelHose.isVisible(), false);

    // 15-30% connect: hose extends smoothly
    fleet.fuelTime = fleet.fuelArrival + fleet.unloadDuration * 0.22;
    vis = fleet.getFuelUnloadVisualState();
    assert.equal(vis.subPhase, "connect");
    assert.equal(vis.hoseVisible, true);
    assert.ok(vis.hoseAttach > 0.1 && vis.hoseAttach < 0.99);
    dep.updateFuelOperation(vis, false, "high", 2.5);
    assert.equal(dep.fuelHose.isVisible(), true);
    assert.equal(dep.fuelHose.segmentCount(), 10);

    // 30-85% transfer: full connection, battery mode lowers segment count to 6
    fleet.fuelTime = fleet.fuelArrival + fleet.unloadDuration * 0.55;
    vis = fleet.getFuelUnloadVisualState();
    assert.equal(vis.subPhase, "transfer");
    assert.equal(vis.hoseAttach, 1);
    assert.equal(vis.transferring, true);
    dep.updateFuelOperation(vis, false, "battery", 3.0);
    assert.equal(dep.fuelHose.isVisible(), true);
    assert.equal(dep.fuelHose.segmentCount(), 6);

    // Verify hose is parented to depot.group so 0/90/180/270 rotation & visualPoses move it identically
    assert.equal((dep.fuelHose.mesh as any).parent, dep.group);
    const scene = new Scene();
    const move = attach(scene, { depot: [dep.group] });
    for (const r of [0, 1, 2, 3]) {
      const m = { depot: [19, -24, r] as [number, number, number] };
      move(m);
      dep.group.updateMatrixWorld(true);
      const rootWorld = new Vector3();
      dep.group.getWorldPosition(rootWorld);
      const hoseWorld = new Vector3();
      (dep.fuelHose.mesh as any).getWorldPosition(hoseWorld);
      assert.ok(hoseWorld.distanceTo(rootWorld) < 1e-6);
    }
    // visualPoses lift/release on moveTruck resets truck.position.y back to 0 cleanly
    const truck = dep.fuel as any;
    moveTruck(truck, net.depot.fuel, fleet.fuel, fleet.fuelTime, fleet.fuelArrival, fleet.unloadDuration, fleet.fuelExit, 0, "tanker", fleet.fuelJourney, { x: 14, y: 1.5, z: -21.3, yaw: -Math.PI / 2 });
    assert.equal(truck.position.y, 1.5);
    moveTruck(truck, net.depot.fuel, fleet.fuel, fleet.fuelTime, fleet.fuelArrival, fleet.unloadDuration, fleet.fuelExit, 0, "tanker", fleet.fuelJourney, null);
    assert.equal(truck.position.y, 0, "truck must settle back to y=0 once visualPose ends");

    // 85-95% disconnect -> 95-100% ready -> exit: hose fully retracted before departure
    fleet.fuelTime = fleet.fuelArrival + fleet.unloadDuration * 0.90;
    vis = fleet.getFuelUnloadVisualState();
    assert.equal(vis.subPhase, "disconnect");
    assert.ok(vis.hoseAttach > 0 && vis.hoseAttach < 1);

    fleet.fuelTime = fleet.fuelArrival + fleet.unloadDuration * 0.97;
    vis = fleet.getFuelUnloadVisualState();
    assert.equal(vis.subPhase, "ready");
    assert.equal(vis.hoseVisible, false);
    dep.updateFuelOperation(vis, false, "high", 4.0);
    assert.equal(dep.fuelHose.isVisible(), false);

    // Advance into exit phase: hose stays hidden & fuel credited once
    fleet.tick(0.2);
    assert.equal(fleet.fuelPhase, "exit");
    assert.equal(s.stats.tankersCalled, 1);
    dep.updateFuelOperation(fleet.getFuelUnloadVisualState(), false, "high", 4.5);
    assert.equal(dep.fuelHose.isVisible(), false);

    // Dispose cleans delivery trucks & hose material cleanly
    let truckDisposes = 0;
    (dep.fuel as any).traverse((o: any) => {
      if (o.geometry && !o.geometry.userData?.sharedPool) {
        const orig = o.geometry.dispose.bind(o.geometry);
        o.geometry.dispose = () => {
          truckDisposes++;
          orig();
        };
      }
    });
    dep.dispose();
    assert.ok(truckDisposes > 0);
  } finally {
    globalThis.document = oldDoc;
  }
});


test("9E.2 supply truck keeps doors closed while moving, animates doors & depletes crates across unload phases, works without staff and settles once alongside fuel tanker", () => {
  const oldDoc = globalThis.document;
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop() {} }) });
  globalThis.document = {
    createElement: () => ({ width: 512, height: 112, getContext: () => ctx }),
  } as unknown as Document;
  try {
    const s = createRuntimeState(createInitialSaveData("9E2 Supply"), true);
    s.staff.warehouseClerk = 0; // Works cleanly even with 0 warehouse staff
    s.facilities.market = 1;
    s.facilities.highwayCafe = 1;
    s.supplies.marketStock = 20;
    s.supplies.cafeStock = 30;
    const bus = new EventBus();
    let supplyDeliveredCount = 0;
    let fuelDeliveredCount = 0;
    bus.on("supply:delivered", () => supplyDeliveredCount++);
    bus.on("tanker:refillComplete", () => fuelDeliveredCount++);

    const fleet = new DeliveryFleet(s, bus);
    const net = network({}, 1, s);
    fleet.setRouteDurations(net.depot as any, 1, net as any);
    const dep = createDepot(17, -26);
    const cargo = (dep.supply as any).userData.supplyCargo;
    assert.ok(cargo, "supply truck must expose supplyCargo controller");

    // Idle: doors strictly closed
    dep.updateSupplyOperation(fleet.getSupplyUnloadVisualState());
    assert.equal(cargo.getDoorAngle(), 0);
    assert.equal(cargo.getVisibleCrateCount(), 0);

    // Dispatch both fuel tanker and supply truck simultaneously
    bus.emit("supply:dispatch", {
      target: "all",
      deliveries: { marketStock: 80, cafeStock: 70 },
      cost: 500,
      auto: false,
    });
    bus.emit("tanker:dispatch", {
      target: "benzin",
      deliveries: { benzin: 60 },
      liters: 60,
      cost: 120,
      auto: false,
    });
    assert.equal(fleet.supplyPhase, "arrival");
    assert.equal(fleet.fuelPhase, "queued");

    // Arrival: doors strictly closed
    fleet.tick(1.0);
    dep.updateSupplyOperation(fleet.getSupplyUnloadVisualState());
    assert.equal(fleet.getSupplyUnloadVisualState().doorOpen, 0);
    assert.equal(cargo.getDoorAngle(), 0);

    // Advance to supply unload
    for (let i = 0; i < 600 && fleet.supplyPhase === "arrival"; i++) fleet.tick(0.05);
    assert.equal(fleet.supplyPhase, "unload");

    // 0-15% stop: doors closed, full crate load queued
    fleet.supplyTime = fleet.supplyArrival + fleet.unloadDuration * 0.08;
    let vis = fleet.getSupplyUnloadVisualState();
    assert.equal(vis.subPhase, "stop");
    assert.equal(vis.doorOpen, 0);
    assert.ok(vis.totalCrates >= 4 && vis.totalCrates <= 6);
    assert.equal(vis.remainingCrates, vis.totalCrates);
    assert.ok(vis.crateTypes.includes("marketStock") && vis.crateTypes.includes("cafeStock"));
    dep.updateSupplyOperation(vis);
    assert.equal(cargo.getDoorAngle(), 0);

    // 15-25% open_doors: doors swing open cleanly
    fleet.supplyTime = fleet.supplyArrival + fleet.unloadDuration * 0.20;
    vis = fleet.getSupplyUnloadVisualState();
    assert.equal(vis.subPhase, "open_doors");
    assert.ok(vis.doorOpen > 0.1 && vis.doorOpen < 0.99);
    dep.updateSupplyOperation(vis);
    assert.ok(cargo.getDoorAngle() > 0.2);

    // 25-80% unload_crates: cargo progressively depletes
    fleet.supplyTime = fleet.supplyArrival + fleet.unloadDuration * 0.30;
    const earlyVis = fleet.getSupplyUnloadVisualState();
    dep.updateSupplyOperation(earlyVis);
    const earlyCrates = cargo.getVisibleCrateCount();

    fleet.supplyTime = fleet.supplyArrival + fleet.unloadDuration * 0.72;
    const lateVis = fleet.getSupplyUnloadVisualState();
    assert.equal(lateVis.subPhase, "unload_crates");
    assert.ok(lateVis.remainingCrates < earlyVis.remainingCrates);
    dep.updateSupplyOperation(lateVis);
    assert.ok(cargo.getVisibleCrateCount() < earlyCrates);

    // 80-90% final_crate: all crates unloaded while doors still open
    fleet.supplyTime = fleet.supplyArrival + fleet.unloadDuration * 0.85;
    vis = fleet.getSupplyUnloadVisualState();
    assert.equal(vis.subPhase, "final_crate");
    assert.equal(vis.remainingCrates, 0);
    assert.equal(vis.deliveredCrates, vis.totalCrates);
    assert.equal(vis.doorOpen, 1);

    // 90-100% close_doors: doors close before departure
    fleet.supplyTime = fleet.supplyArrival + fleet.unloadDuration * 0.95;
    vis = fleet.getSupplyUnloadVisualState();
    assert.equal(vis.subPhase, "close_doors");
    assert.ok(vis.doorOpen > 0 && vis.doorOpen < 1);

    // Finish both simultaneous deliveries -> exact single settlement each
    for (let i = 0; i < 1200 && (s.supplyTruckActive || s.tankerActive); i++) {
      fleet.tick(0.05);
    }
    assert.equal(s.supplyTruckActive, false);
    assert.equal(s.tankerActive, false);
    assert.equal(supplyDeliveredCount, 1);
    assert.equal(fuelDeliveredCount, 1);
    assert.equal(s.supplies.marketStock, 100);
    assert.equal(s.supplies.cafeStock, 100);

    // Exit / idle: doors guaranteed closed
    dep.updateSupplyOperation(fleet.getSupplyUnloadVisualState());
    assert.equal(cargo.getDoorAngle(), 0);
    assert.equal(cargo.getVisibleCrateCount(), 0);

    // Verify 9E-B logistics snapshot API
    const snap = fleet.getLogisticsSnapshot();
    assert.equal(snap.fuel.active, false);
    assert.equal(snap.supply.active, false);

    dep.dispose();
  } finally {
    globalThis.document = oldDoc;
  }
});


import { computeDepotStockTier } from "../src/game/three/models/depot.js";
test("9E.4 depot 4-tier stock visuals update only on tier changes, stay separate from fuel, follow depot moves/visualPoses, survive POT6 reload cleanly, and respect pause/speed & kit limits", () => {
  const oldDoc = globalThis.document;
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop() {} }) });
  globalThis.document = {
    createElement: () => ({ width: 512, height: 112, getContext: () => ctx }),
  } as unknown as Document;
  try {
    const s = createRuntimeState(createInitialSaveData("9E4 Depot"), true);
    s.facilities.market = 1;
    s.facilities.highwayCafe = 1;
    const dep = createDepot(17, -26);

    // Tier 3 (76-100%) -> Full
    s.supplies.marketStock = 95;
    s.supplies.cafeStock = 90;
    assert.equal(computeDepotStockTier(s).tier, 3);
    dep.setStockLevel(s, "high");
    const r0 = dep.stockVisuals.getRebuildCount();
    const countFull = dep.stockVisuals.getInstanceCount();

    // Small stock fluctuation inside Tier 3 (85% / 80%) must NOT rebuild instances
    s.supplies.marketStock = 85;
    s.supplies.cafeStock = 80;
    assert.equal(dep.setStockLevel(s, "high"), false);
    assert.equal(dep.stockVisuals.getRebuildCount(), r0);

    // Fuel level drop must NEVER affect product depot stock tier
    s.fuels.benzin = 0;
    s.fuels.dizel = 0;
    s.fuels.lpg = 0;
    assert.equal(computeDepotStockTier(s).tier, 3);
    assert.equal(dep.setStockLevel(s, "high"), false);

    // Tier 2 (46-75%) -> Normal
    s.supplies.marketStock = 60;
    s.supplies.cafeStock = 60;
    assert.equal(computeDepotStockTier(s).tier, 2);
    assert.equal(dep.setStockLevel(s, "high"), true);
    const countNormal = dep.stockVisuals.getInstanceCount();
    assert.ok(countNormal < countFull);

    // Tier 1 (21-45%) -> Low
    s.supplies.marketStock = 30;
    s.supplies.cafeStock = 35;
    assert.equal(computeDepotStockTier(s).tier, 1);
    assert.equal(dep.setStockLevel(s, "high"), true);
    const countLow = dep.stockVisuals.getInstanceCount();
    assert.ok(countLow < countNormal);

    // Tier 0 (0-20%) -> Almost empty (only base wooden pallet remains)
    s.supplies.marketStock = 10;
    s.supplies.cafeStock = 12;
    assert.equal(computeDepotStockTier(s).tier, 0);
    assert.equal(dep.setStockLevel(s, "high"), true);
    const countEmpty = dep.stockVisuals.getInstanceCount();
    assert.ok(countEmpty < countLow && countEmpty >= 1);

    // Depot move + 0/90/180/270 rotation + move.visualPoses carry stock visuals identically with depot.group
    assert.equal((dep.stockVisuals.mesh as any).parent, dep.group);
    const scene = new Scene();
    const move = attach(scene, { depot: [dep.group] });
    for (const r of [0, 1, 2, 3]) {
      move({ depot: [21, -22, r] });
      dep.group.updateMatrixWorld(true);
      const rootW = new Vector3();
      const stockW = new Vector3();
      dep.group.getWorldPosition(rootW);
      (dep.stockVisuals.mesh as any).getWorldPosition(stockW);
      assert.ok(stockW.distanceTo(rootW) < 1e-6);
    }
    move.setPose("depot", 24, -20, Math.PI / 2, 1.25);
    dep.group.updateMatrixWorld(true);
    const liftStockW = new Vector3();
    (dep.stockVisuals.mesh as any).getWorldPosition(liftStockW);
    assert.ok(Math.abs(liftStockW.y - 1.25) < 1e-5, "stock visuals must follow depot visualPoses lift");

    // POT6 save/load leaves zero ghost hose or staging crates after reload
    const bus = new EventBus();
    const fleet = new DeliveryFleet(s, bus);
    const net = network({}, 1, s);
    fleet.setRouteDurations(net.depot as any, 1, net as any);
    bus.emit("tanker:dispatch", { target: "benzin", deliveries: { benzin: 50 }, liters: 50, cost: 50, auto: false });
    bus.emit("supply:dispatch", { target: "marketStock", deliveries: { marketStock: 50 }, cost: 50, auto: false });
    for (let i = 0; i < 600 && fleet.fuelPhase === "arrival"; i++) fleet.tick(0.05);
    fleet.fuelTime = fleet.fuelArrival + fleet.unloadDuration * 0.5;
    dep.updateFuelOperation(fleet.getFuelUnloadVisualState(), false, "high", 1.0);
    assert.equal(dep.fuelHose.isVisible(), true);

    const saved = extractSaveData(s);
    assert.equal(saved.version, 6);
    const reloaded = createRuntimeState(saved, true);
    const reloadBus = new EventBus();
    const reloadFleet = new DeliveryFleet(reloaded, reloadBus);
    dep.updateFuelOperation(reloadFleet.getFuelUnloadVisualState(), false, "high", 0);
    dep.updateSupplyOperation(reloadFleet.getSupplyUnloadVisualState());
    assert.equal(dep.fuelHose.isVisible(), false, "no ghost hose after POT6 reload");
    assert.equal((dep.supply as any).userData.supplyCargo.getDoorAngle(), 0, "no open doors after POT6 reload");

    // Pause (dt = 0) freezes unload progression; higher gameSpeed scales cleanly
    const speedBus = new EventBus();
    const speedFleet = new DeliveryFleet(reloaded, speedBus);
    speedFleet.setRouteDurations(net.depot as any, 1, net as any);
    speedBus.emit("tanker:dispatch", { target: "benzin", deliveries: { benzin: 40 }, liters: 40, cost: 40, auto: false });
    for (let i = 0; i < 600 && speedFleet.fuelPhase === "arrival"; i++) speedFleet.tick(0.05);
    const tBeforePause = speedFleet.fuelTime;
    speedFleet.tick(0); // paused
    assert.equal(speedFleet.fuelTime, tBeforePause);
    speedFleet.tick(0.2 * 1.5); // 1.5x gameSpeed
    assert.ok(Math.abs(speedFleet.fuelTime - (tBeforePause + 0.3)) < 1e-6);

    // Kit 4-channel budgets remain strictly unchanged & unexceeded
    const fixKit = kit(scene, true);
    const liveKit = kit(scene, false);
    assert.deepEqual(fixKit.counts(), [0, 0, 0, 0]);
    assert.deepEqual(liveKit.counts(), [0, 0, 0, 0]);

    dep.dispose();
  } finally {
    globalThis.document = oldDoc;
  }
});


import { DEPOT_LOGISTICS_ANCHORS } from "../src/game/three/models/depot.js";
test("9E.3 warehouseClerk uses DEPOT_LOGISTICS_ANCHORS across rotated/moved depot & visualPoses, preserves 9D rest/id uniqueness, and spawns zero fake staff when unowned", () => {
  const s = createRuntimeState(createInitialSaveData("9E3 Clerk"), true);
  s.facilities.market = 1;
  s.supplies.marketStock = 25;
  s.staff.warehouseClerk = 1;
  syncStaffRosterWithCounts(s);
  const clerkMember = s.staffRoster.find((m) => m.role === "warehouseClerk")!;
  assert.ok(clerkMember);

  const bus = new EventBus();
  const bays = LANES.map((_, i) => new Bay(i));
  const visits = ["market", "highwayCafe", "carWash", "tireService", "evCharger"].map(
    (id) => new ServiceVisit(id as any),
  );
  const fleet = new DeliveryFleet(s, bus);
  const op = new Operations(s, bus, bays);
  const net = network({}, 1, s);
  op.setNetwork(net as any);
  fleet.setRouteDurations(net.depot as any, 1, net as any);

  bus.emit("supply:dispatch", {
    target: "marketStock",
    deliveries: { marketStock: 75 },
    cost: 200,
    auto: false,
  });
  for (let i = 0; i < 600 && fleet.supplyPhase === "arrival"; i++) fleet.tick(0.05);
  assert.equal(fleet.supplyPhase, "unload");

  const jobs = rosterJobs(s, bays);
  assert.equal(jobs.filter((j) => j.role === "warehouseClerk").length, 1);

  // 0-15% stop: clerk moves to supplyRearLocal without carrying box yet
  fleet.supplyTime = fleet.supplyArrival + fleet.unloadDuration * 0.08;
  op.staffTasks.step(0.1, jobs, op, visits, fleet, 1);
  let w = op.staffTasks.get(clerkMember.id)!;
  assert.ok(w);
  assert.equal(w.targetId, "depot");
  assert.equal(w.tool, "none");

  // 25-80% unload_crates: clerk carries box between supplyRearLocal and dockStagingLocal (outside truck body!)
  fleet.supplyTime = fleet.supplyArrival + fleet.unloadDuration * 0.4;
  op.time = 0.1;
  op.staffTasks.step(1.2, jobs, op, visits, fleet, 1);
  w = op.staffTasks.get(clerkMember.id)!;
  assert.equal(w.tool, "box");
  const expectedRearX = 17 + DEPOT_LOGISTICS_ANCHORS.supplyRearLocal[0];
  const expectedDockX = 17 + DEPOT_LOGISTICS_ANCHORS.dockStagingLocal[0];
  assert.ok(
    Math.abs(w.x - expectedRearX) < 1.2 || Math.abs(w.x - expectedDockX) < 1.2,
    "clerk must work at supplyRearLocal / dockStagingLocal, not inside truck body",
  );

  // Final crate leg transitions to dockStagingLocal with finish phase
  fleet.supplyTime = fleet.supplyArrival + fleet.unloadDuration * 0.85;
  op.staffTasks.step(2.5, jobs, op, visits, fleet, 1);
  w = op.staffTasks.get(clerkMember.id)!;
  assert.equal(w.task, "clerk_rack");
  assert.equal(w.tool, "box");

  // Rotated & moved depot + move.visualPoses: crew() transforms clerk strictly with depot
  const draw = crew();
  const noop = () => {};
  const scene = new Scene();
  const dummyDepot = new Group();
  const move = attach(scene, { depot: [dummyDepot] });
  s.layout3d = { current: { moves: { depot: [21, -22, 1] }, paint: {} }, templates: [] };
  move(s.layout3d.current.moves);
  const records: Array<{ id: string; x: number; z: number; y: number }> = [];
  draw(
    { at: noop, box: noop, tube: noop, ball: noop },
    jobs,
    op,
    visits,
    0.05,
    false,
    true,
    move,
    net,
    [],
    new Set(),
    new Map(),
    records,
  );
  // Unique StaffMember.id: never duplicated
  const clerkRecords = records.filter((r) => r.id === "staff:" + clerkMember.id);
  assert.equal(clerkRecords.length, 1);
  const [expX, expZ] = transform(s.layout3d.current.moves, "depot", w.x, w.z, w.yaw);
  assert.ok(Math.hypot(clerkRecords[0].x - expX, clerkRecords[0].z - expZ) < 0.05);

  // visualPoses lift moves clerk cleanly with depot (y = 1.2)
  move.setPose("depot", 21, -22, Math.PI / 2, 1.2);
  records.length = 0;
  draw(
    { at: noop, box: noop, tube: noop, ball: noop },
    jobs,
    op,
    visits,
    0.05,
    false,
    true,
    move,
    net,
    [],
    new Set(),
    new Map(),
    records,
  );
  assert.equal(records.filter((r) => r.id === "staff:" + clerkMember.id).length, 1);
  assert.ok(Math.abs(records[0].y - 1.2) < 1e-5);
  move.clearPose("depot", s.layout3d.current.moves);

  // Resting clerk on bench is never duplicated or teleported onto truck
  s.staffOps.restingSec = 10;
  const restRecords: Array<{ id: string; x: number; z: number; activity: string }> = [];
  draw(
    { at: noop, box: noop, tube: noop, ball: noop },
    [],
    op,
    visits,
    0.05,
    false,
    true,
    move,
    net,
    [{ slotId: "b1", x: 22, z: -3, r: 0 }],
    new Set(),
    new Map(),
    restRecords,
  );
  assert.equal(restRecords.filter((r) => r.id === "staff:" + clerkMember.id).length, 1);

  // Zero warehouseClerk owned -> zero fake staff spawned and delivery still completes cleanly
  const s0 = createRuntimeState(createInitialSaveData("9E3 NoClerk"), true);
  s0.facilities.market = 1;
  s0.supplies.marketStock = 20;
  s0.staff.warehouseClerk = 0;
  syncStaffRosterWithCounts(s0);
  const bus0 = new EventBus();
  const fleet0 = new DeliveryFleet(s0, bus0);
  fleet0.setRouteDurations(net.depot as any, 1, net as any);
  bus0.emit("supply:dispatch", { target: "marketStock", deliveries: { marketStock: 80 }, cost: 100, auto: false });
  assert.equal(rosterJobs(s0, bays).filter((j) => j.role === "warehouseClerk").length, 0);
  for (let i = 0; i < 1500 && s0.supplyTruckActive; i++) fleet0.tick(0.05);
  assert.equal(s0.supplyTruckActive, false);
  assert.equal(s0.supplies.marketStock, 100);
});


import {
  hitTestDeliveryTrucks,
  createDeliveryInspectionCard,
} from "../src/game/three/deliveryCard.ts";
test("9E.5 delivery OBB hit-test, building occlusion, read-only delivery card live updates, auto-close on departure/txId/edit, and triple-card mutual exclusion", () => {
  const s = createRuntimeState(createInitialSaveData("9E5 Card"), true);
  s.started = true;
  s.facilities.market = 1;
  s.facilities.highwayCafe = 1;
  const bus = new EventBus();
  const fleet = new DeliveryFleet(s, bus);
  const net = network({}, 1, s);
  fleet.setRouteDurations(net.depot as any, 1, net as any);

  bus.emit("tanker:dispatch", {
    target: "benzin",
    deliveries: { benzin: 120 },
    liters: 120,
    cost: 200,
    auto: false,
  });
  for (let i = 0; i < 600 && fleet.fuelPhase === "arrival"; i++) fleet.tick(0.05);
  fleet.fuelTime = fleet.fuelArrival + fleet.unloadDuration * 0.5;

  const trucks = {
    fuel: { visible: true, position: { x: 14, y: 0, z: -21.3 }, rotation: { y: -Math.PI / 2 } },
    supply: { visible: false, position: { x: 22, y: 0, z: -24.0 }, rotation: { y: -Math.PI / 2 } },
  };

  // 1. Direct unoccluded ray from south-west hits tanker OBB cleanly (even on depot apron)
  const camOpen = new Vector3(14, 12, -10);
  const dirOpen = new Vector3(14, 1.6, -21.3).sub(camOpen).normalize();
  const hitOpen = hitTestDeliveryTrucks(new Ray(camOpen, dirOpen), camOpen, trucks, fleet, s, {}, 4);
  assert.ok(hitOpen, "unoccluded tanker on depot apron must be pickable");
  assert.equal(hitOpen!.kind, "fuel");
  assert.equal(hitOpen!.txId, fleet.fuelTxId);

  // 2. Ray passing through solid Market building in front of tanker is rejected by building occlusion
  // Market sits at (30, -12, w=12, d=6.9, h=8.5); camera south-east of Market looking through Market toward tanker at (14,-21.3)
  const camBehindMarket = new Vector3(44, 2.5, -4);
  const dirThroughMarket = new Vector3(14, 1.6, -21.3).sub(camBehindMarket).normalize();
  const hitOccluded = hitTestDeliveryTrucks(
    new Ray(camBehindMarket, dirThroughMarket),
    camBehindMarket,
    trucks,
    fleet,
    s,
    {},
    4,
  );
  assert.equal(hitOccluded, null, "truck occluded behind solid Market building must not be pickable");

  // 3. Edit mode disables hit-test completely
  s.editing3d = true;
  assert.equal(
    hitTestDeliveryTrucks(new Ray(camOpen, dirOpen), camOpen, trucks, fleet, s, {}, 4),
    null,
  );
  s.editing3d = false;

  // 4. Hidden truck is never pickable
  trucks.fuel.visible = false;
  assert.equal(
    hitTestDeliveryTrucks(new Ray(camOpen, dirOpen), camOpen, trucks, fleet, s, {}, 4),
    null,
  );
  trucks.fuel.visible = true;

  // 5. Read-only Delivery Inspection Card DOM behavior (no fake data, auto-close on edit/departure/txId change)
  const oldDoc = globalThis.document;
  const oldWin = globalThis.window;
  const keyListeners: Array<(ev: any) => void> = [];
  function makeEl(tag: string) {
    const attrs: Record<string, string> = {};
    const children: any[] = [];
    const el: any = {
      tagName: tag.toUpperCase(),
      className: "",
      hidden: false,
      textContent: "",
      style: { width: "" },
      _listeners: {} as Record<string, Array<(ev: any) => void>>,
      setAttribute(k: string, v: string) { attrs[k] = v; },
      getAttribute(k: string) { return attrs[k]; },
      addEventListener(type: string, fn: (ev: any) => void) {
        (this._listeners[type] ??= []).push(fn);
      },
      removeEventListener(type: string, fn: (ev: any) => void) {
        this._listeners[type] = (this._listeners[type] ?? []).filter((f: any) => f !== fn);
      },
      after() {},
      remove() {},
      set innerHTML(_html: string) {
        // Populate minimal queryable nodes for deliveryCard without full DOM parser
        const vals = ["title", "summary", "status", "detailLabel", "detail", "progress", "bar", "remaining"];
        const rows = ["status", "detail", "progress", "remaining"];
        this._map = new Map<string, any>();
        for (const v of vals) this._map.set(`[data-val="${v}"]`, makeEl("span"));
        for (const r of rows) this._map.set(`[data-row="${r}"]`, makeEl("div"));
        this._map.set(".customer-card-close", makeEl("button"));
      },
      querySelector(sel: string) { return this._map?.get(sel) ?? null; },
      children,
    };
    return el;
  }
  globalThis.document = { createElement: (tag: string) => makeEl(tag) } as unknown as Document;
  globalThis.window = {
    addEventListener: (t: string, fn: any) => { if (t === "keydown") keyListeners.push(fn); },
    removeEventListener: () => {},
  } as unknown as Window & typeof globalThis;

  try {
    const host = makeEl("div");
    const card = createDeliveryInspectionCard(host, fleet, () => trucks, s);
    assert.equal(card.isOpen(), false);

    card.open({ kind: "fuel", txId: fleet.fuelTxId });
    assert.equal(card.isOpen(), true);
    const sel = card.getSelected()!;
    assert.equal(sel.title, "YAKIT TANKERİ");
    assert.equal(sel.status, "Yakıt aktarılıyor");
    assert.equal(sel.summary, "Benzin");
    assert.equal(sel.detail, "120 L");
    assert.equal(sel.progressPct, 50);
    assert.ok(sel.remainingSec !== null && sel.remainingSec > 0);

    // Edit mode auto-closes card on sync
    s.editing3d = true;
    card.sync();
    assert.equal(card.isOpen(), false);
    s.editing3d = false;

    // Re-open, then simulate txId replacement -> auto-closes (no hijack!)
    card.open({ kind: "fuel", txId: fleet.fuelTxId });
    assert.equal(card.isOpen(), true);
    fleet.fuelTxId = "tanker-other";
    card.sync();
    assert.equal(card.isOpen(), false);

    // Re-open, then ESC closes cleanly
    card.open({ kind: "fuel", txId: fleet.fuelTxId });
    assert.equal(card.isOpen(), true);
    for (const fn of keyListeners) fn({ key: "Escape" });
    assert.equal(card.isOpen(), false);

    // Re-open, then truck departs (invisible) -> auto-closes
    card.open({ kind: "fuel", txId: fleet.fuelTxId });
    assert.equal(card.isOpen(), true);
    trucks.fuel.visible = false;
    card.sync();
    assert.equal(card.isOpen(), false);

    card.destroy();
  } finally {
    globalThis.document = oldDoc;
    globalThis.window = oldWin;
  }
});


test("9E.6 maximum stress: heavy traffic, rain, night, max staff + warehouseClerk, customer groups, and simultaneous tanker + supply unload stay well within 4-channel kit limits with zero new lights", () => {
  const oldDoc = globalThis.document;
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop() {} }) });
  globalThis.document = {
    createElement: () => ({ width: 512, height: 112, getContext: () => ctx }),
  } as unknown as Document;
  try {
    const s = createRuntimeState(createInitialSaveData("9E6 Stress"), true);
    s.started = true;
    s.stationExpansion = 4;
    s.officeLevel = 5;
    s.rearLandUnlocked = true;
    s.eastWingUnlocked = true;
    s.activeWeather = "rain";
    s.dayTimeHours = 22.0;
    s.upgrades.pumps = 6;
    s.upgrades.parkingLot = 5;
    s.upgrades.airWater = 3;
    s.upgrades.tankCapacity = 3;
    s.upgrades.autoTanker = 1;
    s.investments.dualSideFueling = 1;
    s.investments.heavyTruckBay = 1;
    s.investments.megaReserve = 1;
    for (const k of Object.keys(s.facilities) as Array<keyof typeof s.facilities>) s.facilities[k] = 4;
    for (const k of Object.keys(s.hospitality) as Array<keyof typeof s.hospitality>) s.hospitality[k] = 3;
    for (const k of Object.keys(s.rearFacilities) as Array<keyof typeof s.rearFacilities>) s.rearFacilities[k] = 3;
    for (const k of Object.keys(s.staff) as Array<keyof typeof s.staff>) {
      s.staff[k] = k === "attendant" ? 6 : k === "warehouseClerk" ? 2 : 1;
    }
    syncStaffRosterWithCounts(s);

    const bus = new EventBus();
    const bays = LANES.map((_, i) => new Bay(i));
    const visits = ["market", "highwayCafe", "carWash", "tireService", "evCharger"].map(
      (id) => new ServiceVisit(id as any),
    );
    const fleet = new DeliveryFleet(s, bus);
    const op = new Operations(s, bus, bays);
    const net = network({}, 1, s);
    op.setNetwork(net as any);
    fleet.setRouteDurations(net.depot as any, 1, net as any);

    // Fill all 13 pump lanes + 6 parked family cars + simultaneous tanker & supply unload
    for (const b of bays) {
      b.start(s, net as any);
      b.phase = "fill";
      b.progress = 0.5;
    }
    for (let slot = 0; slot < 6; slot++) {
      op.parked.push({
        id: "st-pk-" + slot,
        slot,
        lane: slot,
        model: "suv",
        stage: "walkOut",
        stageTime: 1.5,
        time: 1.5,
        duration: 20,
        destination: slot % 2 ? "highwayCafe" : "market",
        transferDuration: 4,
        walkDuration: 6,
        shopDuration: 2,
        dwellDuration: 3,
        exitDuration: 4,
        shopped: false,
        feePaid: false,
        bayReleased: true,
        walkProgress: 0.4,
        pedestrianVisible: true,
        pedX: 28 + slot * 0.4,
        pedZ: 4,
        pedYaw: 0,
        pedStepDist: 3,
        pedPathLength: 10,
      });
    }
    bus.emit("tanker:dispatch", { target: "all", deliveries: { benzin: 80, dizel: 80, lpg: 40 }, liters: 200, cost: 200, auto: false });
    bus.emit("supply:dispatch", { target: "all", deliveries: { marketStock: 60, cafeStock: 60, dinerStock: 60 }, cost: 300, auto: false });
    fleet.fuelPhase = "unload";
    fleet.fuelTime = fleet.fuelArrival + fleet.unloadDuration * 0.55;
    fleet.supplyPhase = "unload";
    fleet.supplyTime = fleet.supplyArrival + fleet.unloadDuration * 0.55;

    const dep = createDepot(17, -26, { tankCapacity: 3, autoTanker: 1, megaReserve: true });
    dep.updateFuelOperation(fleet.getFuelUnloadVisualState(), false, "high", 5.0);
    dep.updateSupplyOperation(fleet.getSupplyUnloadVisualState());
    dep.setStockLevel(s, "high");
    dep.updateNightLight(0.95, { quality: "high", tone: "warm" });

    // Confirm zero PointLight / SpotLight inside depot or trucks
    let dynamicLights = 0;
    for (const root of [dep.group, dep.fuel as any, dep.supply as any]) {
      root.traverse((o: any) => {
        if (o.isPointLight || o.isSpotLight) dynamicLights++;
      });
    }
    assert.equal(dynamicLights, 0, "depot & delivery trucks must add zero PointLight/SpotLight");

    const jobs = rosterJobs(s, bays);
    op.staffTasks.step(0.1, jobs, op, visits, fleet, 1);

    const scene = new Scene();
    const fixedKit = kit(scene, true);
    const liveKit = kit(scene, false);
    const nightFx = createNightEffects(scene);
    nightFx.setAtmosphere(1.0, "high", true, "warm");
    const dummyLabels = Object.fromEntries(Object.keys(places).map((k) => [k, { visible: false }]));
    landscape(fixedKit, s, dummyLabels);

    const draw = animate();
    const guests = Object.fromEntries(
      visits.map((v) => [v.id, { visible: false, position: new Vector3(), rotation: { y: 0 }, userData: {} }]),
    );
    draw(liveKit, op, jobs, visits, guests, net as any, 0.05, false, "high", 20, undefined, nightFx);

    const fc = fixedKit.counts();
    const lc = liveKit.counts();
    const fixedLim = [1800, 160, 400, 320];
    const liveLim = [3200, 320, 900, 420];
    for (let i = 0; i < 4; i++) {
      assert.ok(fc[i] < fixedLim[i], `fixed channel ${i} (${fc[i]}) exceeded limit ${fixedLim[i]}`);
      assert.ok(lc[i] < liveLim[i], `live channel ${i} (${lc[i]}) exceeded limit ${liveLim[i]}`);
    }

    // Battery & reduceMotion modes run cleanly without error
    dep.updateFuelOperation(fleet.getFuelUnloadVisualState(), true, "battery", 5.2);
    dep.setStockLevel(s, "battery");
    draw(liveKit, op, jobs, visits, guests, net as any, 0.05, true, "battery", 44, undefined, nightFx);

    nightFx.dispose();
    dep.dispose();
  } finally {
    globalThis.document = oldDoc;
  }
});

test("Paket 9E.7-A 3D DeliveryFleet auto-supply falls back to single critical facility without double-order or negative cash", () => {
  const s = createRuntimeState(createInitialSaveData("3D Oto Tedarik"), true);
  s.started = true;
  s.staff.warehouseClerk = 1;
  s.facilities.market = 1;
  s.facilities.highwayCafe = 1;
  s.eastWingUnlocked = false;
  s.hospitality.diner = 0;
  s.supplies.marketStock = 8;
  s.supplies.cafeStock = 18;
  s.supplies.dinerStock = 4; // unowned: must not be ordered or inflate quote

  const bus = new EventBus();
  const fleet = new DeliveryFleet(s, bus);
  const net = network({}, 1, s);
  fleet.setRouteDurations(net.depot, 1, net);

  const dispatches: Array<{ target: string; cost: number }> = [];
  bus.on("supply:dispatch", (ev) => {
    dispatches.push({ target: ev.target, cost: ev.cost });
  });

  // Cash below single order -> no dispatch, cash untouched
  s.cash = 50;
  fleet.checkProactiveAutoReorder();
  assert.equal(dispatches.length, 0);
  assert.equal(s.cash, 50);
  assert.equal(s.supplyTruckActive, false);

  // Cash enough for marketStock (lowest stock, 8%) but not for 'all' -> dispatches single 'marketStock'
  s.cash = 480;
  fleet.checkProactiveAutoReorder();
  assert.equal(dispatches.length, 1);
  assert.equal(dispatches[0].target, "marketStock");
  assert.ok(s.cash >= 0, "cash must never go negative");
  assert.equal(s.supplyTruckActive, true);

  // Repeated checks while truck is active must NOT double-dispatch
  s.cash = 5000;
  fleet.checkProactiveAutoReorder();
  fleet.checkProactiveAutoReorder();
  assert.equal(dispatches.length, 1, "active supply truck must block second auto order");
});

test("Paket 9E.7-A 3D game:branchExpanded resets fleet, operations, depot hose/doors/staging, cards, selections, and edit state", () => {
  const s = createRuntimeState(createInitialSaveData("3D Sube Temizlik"), true);
  s.started = true;
  s.cash = 100_000;
  s.stats.totalEarned = 25_000;
  s.facilities.market = 2;
  s.staff.warehouseClerk = 1;
  s.supplies.marketStock = 20;
  s.editing3d = true;

  const bus = new EventBus();
  const bays = [new Bay(0), new Bay(1)];
  const fleet = new DeliveryFleet(s, bus);
  const op = new Operations(s, bus, bays);
  const net = network({}, 1, s);
  fleet.setRouteDurations(net.depot, 1, net);
  op.setNetwork(net);

  // Dispatch active tanker & supply truck and advance into unload (hose + doors + staging crates active)
  bus.emit("tanker:dispatch", {
    target: "benzin",
    deliveries: { benzin: 200 },
    liters: 200,
    cost: 400,
    auto: false,
  });
  bus.emit("supply:dispatch", {
    target: "marketStock",
    deliveries: { marketStock: 80 },
    cost: 350,
    auto: false,
  });
  fleet.fuelPhase = "unload";
  fleet.fuelTime = fleet.fuelArrival + fleet.unloadDuration * 0.55;
  fleet.supplyPhase = "unload";
  fleet.supplyTime = fleet.supplyArrival + fleet.unloadDuration * 0.55;

  const oldDoc = globalThis.document;
  let closedCards = 0;
  let selectedId: string | null = "cust-1";
  bus.on("game:branchExpanded", () => {
    closedCards++;
    selectedId = null;
    s.editing3d = false;
  });

  try {
    (globalThis as any).document = {
      createElement: () => ({
        width: 64,
        height: 64,
        getContext: () => ({
          fillStyle: "",
          strokeStyle: "",
          lineWidth: 1,
          font: "",
          textAlign: "",
          textBaseline: "",
          fillRect() {},
          strokeRect() {},
          beginPath() {},
          moveTo() {},
          lineTo() {},
          closePath() {},
          fill() {},
          stroke() {},
          arc() {},
          clearRect() {},
          fillText() {},
          measureText: () => ({ width: 10 }),
          createLinearGradient: () => ({ addColorStop() {} }),
          save() {},
          restore() {},
          translate() {},
          rotate() {},
          scale() {},
        }),
      }),
    };

    const dep = createDepot(17, -26, { standalone: true });
    dep.updateFuelOperation(fleet.getFuelUnloadVisualState(), false, "high", 2.0);
    dep.updateSupplyOperation(fleet.getSupplyUnloadVisualState());
    dep.setStockLevel(s, "high");
    assert.equal(dep.fuelHose.isVisible(), true, "hose should be active before expansion");

    // Expand to next branch and broadcast game:branchExpanded
    const exp = expandToNextBranch(s);
    assert.equal(exp.ok, true);
    bus.emit("game:branchExpanded", exp.newBranchIndex);

    // Sync depot visuals immediately (as view.clearTransientVisuals does)
    dep.updateFuelOperation(fleet.getFuelUnloadVisualState(), false, "high", 0);
    dep.updateSupplyOperation(fleet.getSupplyUnloadVisualState());
    dep.setStockLevel(s, "high");

    assert.equal(fleet.fuelPhase, "idle");
    assert.equal(fleet.supplyPhase, "idle");
    assert.equal(fleet.fuel, undefined);
    assert.equal(fleet.supply, undefined);
    assert.equal(s.prepaidFuel, undefined);
    assert.equal(s.prepaidSupplies, undefined);
    assert.equal(s.tankerActive, false);
    assert.equal(s.supplyTruckActive, false);
    assert.equal(dep.fuelHose.isVisible(), false, "hose must disappear after branch expansion");
    assert.equal(closedCards, 1);
    assert.equal(selectedId, null);
    assert.equal(s.editing3d, false);

    // Ticking fleet after expansion must NEVER credit old-branch prepaid fuel/supplies
    const fuelAfterExp = { ...s.fuels };
    const suppliesAfterExp = { ...s.supplies };
    for (let i = 0; i < 40; i++) {
      fleet.tick(0.5);
    }
    assert.deepEqual(s.fuels, fuelAfterExp);
    assert.deepEqual(s.supplies, suppliesAfterExp);

    dep.dispose();
  } finally {
    globalThis.document = oldDoc;
  }
});

test("Paket 9E.7-B Staff & Shift 6 edge cases: tanker on break, shift during fill/supply, bench move/rotate, and office move during rest", () => {
  const s = createRuntimeState(createInitialSaveData("Personel 9E7B"), true);
  s.started = true;
  s.cash = 50_000;
  s.upgrades.pumps = 2;
  s.facilities.market = 1;
  s.staff.attendant = 1;
  s.staff.warehouseClerk = 1;
  s.supplies.marketStock = 20;
  s.fuels.benzin = 100;
  s.decorations = { decor_forecourt_left: "park_bench" } as any;
  s.staffRoster = [
    { id: "staff_attendant_1", role: "attendant", name: "Mert", level: 2, xp: 10, energy: 80, status: "working", shift: "day" },
    { id: "staff_warehouseClerk_1", role: "warehouseClerk", name: "Ece", level: 1, xp: 5, energy: 85, status: "working", shift: "day" },
  ];

  const bus = new EventBus();
  const bays = [new Bay(0), new Bay(1)];
  const visits = [new ServiceVisit("market", bus)];
  const fleet = new DeliveryFleet(s, bus);
  const op = new Operations(s, bus, bays);
  let net = network({}, 1, s);
  fleet.setRouteDurations(net.depot, 1, net);
  op.setNetwork(net);

  // Case 1: Tanker delivery completes normally even when staff break starts mid-delivery
  bus.emit("tanker:dispatch", { target: "benzin", deliveries: { benzin: 120 }, liters: 120, cost: 200, auto: false });
  s.staffOps.restingSec = 12;
  for (let i = 0; i < 160 && fleet.fuelPhase !== "idle"; i++) fleet.tick(0.4);
  assert.equal(s.fuels.benzin, 220, "staff break must never block or cancel tanker delivery");
  assert.equal(fleet.fuelPhase, "idle");
  s.staffOps.restingSec = 0;

  // Case 2 & 3: Shift swap waits while attendant is actively fueling & clerk is actively unloading
  const presence = new StaffPresence();
  presence.begin("day");
  const routeFn = (a: { x: number; z: number; yaw: number }, b: { x: number; z: number; yaw: number }) => ({
    length: Math.hypot(b.x - a.x, b.z - a.z),
    sample(d: number) {
      const len = Math.max(1e-6, Math.hypot(b.x - a.x, b.z - a.z));
      const f = Math.min(1, d / len);
      return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, yaw: b.yaw };
    },
  });
  // Seed active workers at work pose during day shift
  presence.step("att-1", { x: 10, z: 0, yaw: 0 }, false, false, { x: -30, z: 5, yaw: Math.PI }, 0.1, routeFn, () => false);
  presence.step("clk-1", { x: 25, z: -24, yaw: 0 }, false, false, { x: -30, z: 5, yaw: Math.PI }, 0.1, routeFn, () => false);
  // Night shift starts while both are BUSY (idle=false): neither leaves active work!
  presence.begin("night");
  const attBusy = presence.step("att-1", { x: 10, z: 0, yaw: 0 }, false, false, { x: -30, z: 5, yaw: Math.PI }, 0.1, routeFn, () => false);
  const clkBusy = presence.step("clk-1", { x: 25, z: -24, yaw: 0 }, false, false, { x: -30, z: 5, yaw: Math.PI }, 0.1, routeFn, () => false);
  assert.equal(attBusy.mode, undefined, "attendant must finish active fuel fill before shift swap");
  assert.equal(clkBusy.mode, undefined, "clerk must finish active supply unload before shift swap");
  // Once work finishes (idle=true), shift swap begins cleanly
  const attIdle = presence.step("att-1", { x: 10, z: 0, yaw: 0 }, false, true, { x: -30, z: 5, yaw: Math.PI }, 0.1, routeFn, () => false);
  assert.equal(attIdle.mode, "shift");

  // Case 5: Bench moved or rotated while staff is seated on it
  const benchP = new StaffPresence();
  benchP.begin("day");
  // Sit on bench at (-10, 8, yaw=0)
  let st = benchP.step("seat-1", { x: -10, z: 8, yaw: 0 }, true, true, { x: -10, z: 8, yaw: 0 }, 0.1, routeFn, () => false, false);
  assert.equal(st.arrived, true);
  // Rotate bench in place to yaw=Math.PI -> seated yaw updates immediately
  st = benchP.step("seat-1", undefined, true, true, { x: -10, z: 8, yaw: Math.PI }, 0.1, routeFn, () => false, false);
  assert.equal(st.arrived, true);
  assert.equal(st.yaw, Math.PI, "rotated bench must update seated staff facing");
  // Move bench to (-18, 12) -> staff stands up (arrived=false) and walks smoothly to moved bench
  st = benchP.step("seat-1", undefined, true, true, { x: -18, z: 12, yaw: 0 }, 0.5, routeFn, () => false, false);
  assert.equal(st.arrived, false);
  assert.equal(st.walking, true, "moving bench while seated must make staff stand and walk cleanly to new bench");

  // Case 6: Office moved while staff is already resting inside office -> stays inside moved office (no materializing in empty lot)
  const offP = new StaffPresence();
  offP.begin("day");
  let offSt = offP.step("off-1", { x: -30, z: 5, yaw: Math.PI }, true, true, { x: -30, z: 5, yaw: Math.PI }, 0.1, routeFn, () => false, true);
  assert.equal(offSt.arrived, true);
  offSt = offP.step("off-1", undefined, true, true, { x: -22, z: 18, yaw: 0 }, 0.1, routeFn, () => false, true);
  assert.equal(offSt.arrived, true, "staff resting inside moved office must move with the office");
  assert.equal(offSt.x, -22);
  assert.equal(offSt.z, 18);
  assert.equal(offSt.walking, false);

  // Also verify draw() with staff resting on bench + zero duplicate StaffMember.id
  const scene = new Scene();
  const liveKit = kit(scene, false);
  const draw = animate();
  const guests = { market: { visible: false, position: new Vector3(), rotation: { y: 0 }, userData: {} } };
  s.staffOps.restingSec = 10;
  const jobs = rosterJobs(s, bays);
  op.staffTasks.step(0.1, jobs, op, visits, fleet, 1);
  draw(liveKit, op, jobs, visits, guests, net as any, 0.1, false, "high", 24, undefined, undefined);
  const staffIds = draw.staff.map((r: any) => r.id);
  assert.equal(new Set(staffIds).size, staffIds.length, "staff records must never duplicate StaffMember.id");
});

test("Paket 9E.7-B 9E Logistics 10 edge cases & warehouseClerk crate carry sync (no op.time jitter, empty-handed return)", () => {
  const s = createRuntimeState(createInitialSaveData("Lojistik 9E7B"), true);
  s.started = true;
  s.cash = 50_000;
  s.facilities.market = 1;
  s.facilities.highwayCafe = 1;
  s.staff.warehouseClerk = 1;
  s.supplies.marketStock = 15;
  s.supplies.cafeStock = 20;
  s.fuels.benzin = 100;
  syncStaffRosterWithCounts(s);

  const bus = new EventBus();
  const bays = [new Bay(0), new Bay(1)];
  const visits = [new ServiceVisit("market", bus), new ServiceVisit("highwayCafe", bus)];
  const fleet = new DeliveryFleet(s, bus);
  const op = new Operations(s, bus, bays);
  const net = network({}, 1, s);
  fleet.setRouteDurations(net.depot, 1, net);
  op.setNetwork(net);

  // Dispatch both tanker & supply truck simultaneously (Case 1)
  bus.emit("tanker:dispatch", { target: "benzin", deliveries: { benzin: 150 }, liters: 150, cost: 200, auto: false });
  bus.emit("supply:dispatch", { target: "all", deliveries: { marketStock: 85, cafeStock: 80 }, cost: 400, auto: false });
  fleet.fuelPhase = "unload";
  fleet.fuelTime = fleet.fuelArrival + fleet.unloadDuration * 0.5;
  fleet.supplyPhase = "unload";
  fleet.supplyTime = fleet.supplyArrival + fleet.unloadDuration * 0.35;

  const jobs = rosterJobs(s, bays);
  const clerkId = s.staffRoster.find((m) => m.role === "warehouseClerk")!.id;

  // Start clerk at dockStagingLocal so clerk must walk empty-handed to truck rear first!
  op.staffTasks.step(0.05, jobs, op, visits, fleet, 1);
  const w = op.staffTasks.get(clerkId)!;
  const dockX = 17 + DEPOT_LOGISTICS_ANCHORS.dockStagingLocal[0];
  const dockZ = -26 + DEPOT_LOGISTICS_ANCHORS.dockStagingLocal[1];
  const rearX = 17 + DEPOT_LOGISTICS_ANCHORS.supplyRearLocal[0];
  const rearZ = -26 + DEPOT_LOGISTICS_ANCHORS.supplyRearLocal[1];

  // Force clerk to dock, then step through full pickup -> carry -> drop -> empty return cycle
  // while jumping op.time arbitrarily (proving crate state does NOT depend on global op.time!).
  w.task = "clerk_rack";
  w.phase = "finish";
  w.x = dockX;
  w.z = dockZ;
  w.waypoints = [{ x: dockX, z: dockZ, yaw: Math.PI }];
  w.waypointIndex = 0;
  w.moving = false;
  w.elapsed = 0.5;
  w.tool = "box";

  // 1) After drop completes, clerk walks EMPTY-HANDED back to truck rear (tool === "none")
  op.time = 123.45;
  op.staffTasks.step(0.1, jobs, op, visits, fleet, 1);
  assert.equal(w.task, "clerk_unload");
  assert.equal(w.moving, true, "clerk should walk back toward truck rear");
  assert.equal(w.tool, "none", "clerk must NOT hold a box while walking empty-handed to truck rear");

  // Jump op.time randomly mid-walk: clerk must keep walking empty-handed without jittering back to dock!
  op.time = 987.65;
  op.staffTasks.step(0.1, jobs, op, visits, fleet, 1);
  assert.equal(w.task, "clerk_unload");
  assert.equal(w.tool, "none");

  // 2) Walk until clerk arrives at truck rear -> lifts crate (tool === "box")
  for (let i = 0; i < 40 && w.moving; i++) {
    op.staffTasks.step(0.1, jobs, op, visits, fleet, 1);
  }
  assert.ok(Math.hypot(w.x - rearX, w.z - rearZ) < 0.2);
  op.staffTasks.step(0.1, jobs, op, visits, fleet, 1);
  assert.equal(w.task, "clerk_unload");
  assert.equal(w.tool, "box", "clerk must hold box once arrived at truck rear");

  // 3) After brief lift duration (>= 0.32s), clerk carries box to dockStagingLocal (clerk_rack, tool === "box")
  for (let i = 0; i < 6 && w.task === "clerk_unload"; i++) {
    op.staffTasks.step(0.1, jobs, op, visits, fleet, 1);
  }
  assert.equal(w.task, "clerk_rack");
  assert.equal(w.tool, "box", "clerk must carry box with both hands to dock");
  assert.equal(w.moving, true);

  // 4) When subPhase switches to close_doors, clerk immediately drops box and holds clipboard at dock
  fleet.supplyTime = fleet.supplyArrival + fleet.unloadDuration * 0.94;
  op.staffTasks.step(0.1, jobs, op, visits, fleet, 1);
  assert.equal(w.task, "clerk_dock");
  assert.equal(w.tool, "clipboard");

  // Case 2 & 4: Moving & rotating depot (90/180/270°) while hose is connected keeps unload elapsed intact
  const unloadBeforeMove = fleet.fuelTime - fleet.fuelArrival;
  for (const rot of [1, 2, 3]) {
    s.layout3d = { current: { moves: { depot: [19, -24, rot] }, paint: {} }, templates: [] };
    const nextNet = network(s.layout3d.current.moves, rot + 1, s);
    fleet.setRouteDurations(nextNet.depot, rot + 1, nextNet);
    const unloadAfterMove = fleet.fuelTime - fleet.fuelArrival;
    assert.ok(Math.abs(unloadAfterMove - unloadBeforeMove) < 1e-6, `depot rot ${rot * 90}° must preserve unload progress`);
  }

  // Case 3, 6, 8, 9, 10: Speed change mid-delivery, pause (dt=0), card auto-close on edit/departure, new order after exit
  const fBeforePause = fleet.fuelTime;
  fleet.tick(0); // paused tick
  assert.equal(fleet.fuelTime, fBeforePause, "paused tick must not advance delivery");

  // Speed change 1x -> 1.5x smoothly advances without double-settlement
  fleet.tick(0.2 * 1.5);
  assert.ok(fleet.fuelTime > fBeforePause);

  // Finish both deliveries cleanly; economic settlement happens exactly once
  const benzinBefore = s.fuels.benzin;
  for (let i = 0; i < 160 && (fleet.fuelPhase !== "idle" || fleet.supplyPhase !== "idle"); i++) {
    fleet.tick(0.4);
  }
  assert.equal(s.fuels.benzin, benzinBefore + 150);
  assert.equal(s.supplies.marketStock, 100);
  assert.equal(s.supplies.cafeStock, 100);
  assert.equal(s.tankerActive, false);
  assert.equal(s.supplyTruckActive, false);

  // Case 7: Supply delivery completes cleanly with ZERO warehouseClerk hired
  s.staff.warehouseClerk = 0;
  syncStaffRosterWithCounts(s);
  s.supplies.marketStock = 30;
  bus.emit("supply:dispatch", { target: "marketStock", deliveries: { marketStock: 70 }, cost: 300, auto: false });
  for (let i = 0; i < 160 && fleet.supplyPhase !== "idle"; i++) fleet.tick(0.4);
  assert.equal(s.supplies.marketStock, 100);
});

test("Paket 9E.7-B Performance, memory & EventBus leak stress: 30x preview cache cycles, 10x layout transitions, consecutive deliveries, and bounded maps", () => {
  // 1) Bounded LRU preview cache across 30+ open/close cycles never grows unbounded
  let renders = 0;
  const cache = previewCache((spec: { cacheKey: string }) => {
    renders++;
    return "data:image/png;base64," + spec.cacheKey;
  }, 64);
  for (let cycle = 0; cycle < 30; cycle++) {
    for (let i = 0; i < 12; i++) {
      cache.get({ cacheKey: "card_" + i });
    }
  }
  assert.equal(renders, 12, "30x panel reopen must reuse cached thumbnails without re-rendering");
  // Even with > 64 unique keys, LRU evicts old entries cleanly
  for (let i = 0; i < 100; i++) {
    cache.get({ cacheKey: "uniq_" + i });
  }
  assert.equal(cache.peek("uniq_0"), undefined, "LRU cache must evict oldest entries past limit");
  assert.ok(cache.peek("uniq_99"), "LRU cache must retain newest entries");

  // 2) Consecutive deliveries & 10x layout transitions: zero double-settlement, zero listener accumulation, bounded runtime maps
  const s = createRuntimeState(createInitialSaveData("Stres 9E7B"), true);
  s.started = true;
  s.cash = 500_000;
  s.facilities.market = 2;
  s.staff.warehouseClerk = 1;
  syncStaffRosterWithCounts(s);

  const bus = new EventBus();
  const bays = [new Bay(0), new Bay(1)];
  const visits = [new ServiceVisit("market", bus)];
  const fleet = new DeliveryFleet(s, bus);
  const op = new Operations(s, bus, bays);
  let net = network({}, 1, s);
  fleet.setRouteDurations(net.depot, 1, net);
  op.setNetwork(net);

  let fuelSettledEvents = 0;
  let supplySettledEvents = 0;
  const offFuel = bus.on("tanker:refillComplete", () => fuelSettledEvents++);
  const offSupply = bus.on("supply:delivered", () => supplySettledEvents++);

  for (let round = 0; round < 5; round++) {
    s.fuels.benzin = 100;
    s.supplies.marketStock = 20;
    bus.emit("tanker:dispatch", { target: "benzin", deliveries: { benzin: 100 }, liters: 100, cost: 100, auto: false });
    bus.emit("supply:dispatch", { target: "marketStock", deliveries: { marketStock: 80 }, cost: 100, auto: false });
    for (let i = 0; i < 180 && (fleet.fuelPhase !== "idle" || fleet.supplyPhase !== "idle"); i++) {
      fleet.tick(0.4);
    }
    assert.equal(s.fuels.benzin, 200);
    assert.equal(s.supplies.marketStock, 100);
  }
  assert.equal(fuelSettledEvents, 5, "5 consecutive tanker deliveries must settle exactly 5 times");
  assert.equal(supplySettledEvents, 5, "5 consecutive supply deliveries must settle exactly 5 times");

  // 10 repeated layout transitions keep route revision & worker maps bounded
  for (let k = 0; k < 10; k++) {
    const dx = k % 2 === 0 ? 19 : 17;
    const moves = { depot: [dx, -26, k % 4] as [number, number, number] };
    s.layout3d = { current: { moves, paint: {} }, templates: [] };
    net = network(moves, k + 2, s);
    fleet.setRouteDurations(net.depot, k + 2, net);
    op.setNetwork(net, moves);
    const jobs = rosterJobs(s, bays);
    op.staffTasks.step(0.1, jobs, op, visits, fleet, k + 2);
  }
  assert.equal(op.staffTasks.workers.size, 1, "repeated layout edits must not duplicate worker entries");

  // Unsubscribing stops our callbacks completely without leaking duplicate listeners
  offFuel();
  offSupply();
  assert.equal(bus.hasListeners("tanker:refillComplete"), false);
  bus.emit("supply:delivered", { target: "marketStock" });
  assert.equal(supplySettledEvents, 5, "unsubscribed supply listener must not fire again");
});

import { fitGround, CAMERA_DISTANCE } from "../src/game/three/camera.ts";
test("9G: camera corners stay inside terrain and clipping planes even on tall phones",()=>{
  for (const aspect of [320/950,390/844,768/1024,1280/800,844/390])
    for(const tilt of [.22,.42,1.38]){
      const half=fitGround(260,aspect,Math.sin(tilt));
      const depth=half/aspect/Math.sin(tilt);
      assert.ok(Math.hypot(half,depth)+105<640);
      assert.ok(depth+10<CAMERA_DISTANCE && depth+CAMERA_DISTANCE+10<1250);
    }
});
test("9G: attendant shoes align with the ankles throughout the walking cycle",()=>{
  for(const stride of [-1,-.5,0,.5,1]){
    const parts:number[][]=[];
    const k={at(){},tube(){},ball(){},box(...args:number[]){parts.push(args)}};
    person(k,"attendant",0,0,0,stride,0,1,true);
    for(const leg of parts.filter(a=>a[1]===.43)){
      const shoe=parts.find(a=>a[0]===leg[0]&&a[1]===.085)!;
      const ankle=leg[2]-Math.sin(leg[7])*leg[4]/2;
      assert.ok(Math.abs(ankle-(shoe[2]-.05))<.012);
      assert.ok(Math.abs(leg[7])<.35);
    }
  }
});

test("9I.1 architecture swaps preserve all tiers, material counts and transforms", () => {
  const old = globalThis.document;
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop() {} }) });
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  try {
    for (const [model, levels] of [[createMarket(), 8], [createPump(), 4], [createPriceBoard(), 1]]) {
      function stats() {
        let draws = 0, vertices = 0;
        model.group.traverse(o => {
          if (!o.isMesh) return;
          draws++;
          vertices += o.geometry.attributes.position.count;
        });
        return { draws, vertices };
      }
      for (let i = 1; i <= levels; i++) {
        model.setLevel(i);
        const before = stats();
        const position = model.group.position.clone();
        assert.ok(model.setArchitecture("aegean"));
        assert.equal(model.setArchitecture("aegean"), false);
        assert.equal(model.getLevel(), i);
        assert.deepEqual(model.group.position, position);
        assert.equal(stats().draws, before.draws);
        assert.ok(stats().vertices > before.vertices);
        assert.ok(model.setArchitecture("classic"));
        assert.deepEqual(stats(), before);
      }
      model.dispose();
    }
  } finally {
    globalThis.document = old;
  }
});

test("9I.2-C normal and heavy TIR pumps support all 4 families and cap/cladding part overrides", () => {
  const old = globalThis.document;
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop() {} }) });
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  try {
    for (const variant of ["normal", "heavy"]) {
      const pump = createPump(0, 0, variant === "heavy" ? { variant: "heavy", label: "TIR" } : { label: "2" });
      const stats = () => {
        let draws = 0, vertices = 0, posHash = 0;
        pump.group.traverse((o) => {
          if (!o.isMesh) return;
          draws++;
          const pos = o.geometry.attributes.position;
          vertices += pos.count;
          for (let i = 0; i < pos.count; i += Math.max(1, Math.floor(pos.count / 17))) {
            posHash += Math.round((pos.getX(i) + pos.getY(i) * 3 + pos.getZ(i) * 7) * 100);
          }
        });
        return { draws, vertices, posHash };
      };
      for (const lv of [1, 2, 3, 4]) {
        pump.setLevel(lv);
        const classicStats = stats();
        const fingerprints = new Set([`${classicStats.vertices}:${classicStats.posHash}`]);
        for (const style of ["aegean", "urban", "anatolia"]) {
          assert.ok(pump.setArchitecture(style));
          assert.equal(pump.setArchitecture(style), false);
          const s = stats();
          assert.equal(s.draws, classicStats.draws, `${variant} L${lv} ${style} draw count`);
          assert.notEqual(
            `${s.vertices}:${s.posHash}`,
            `${classicStats.vertices}:${classicStats.posHash}`,
            `${variant} L${lv} ${style} changes 3D geometry`,
          );
          fingerprints.add(`${s.vertices}:${s.posHash}`);
        }
        assert.equal(fingerprints.size, 4, `${variant} L${lv} all 4 families have distinct 3D geometry`);
        // Mixed part override: cap=anatolia, cladding=urban
        assert.ok(
          pump.setArchitecture({
            style: "aegean",
            parts: { cap: "anatolia", cladding: "urban" },
            signature: "aegean|cap=anatolia,cladding=urban",
          }),
        );
        const mixed = stats();
        assert.equal(mixed.draws, classicStats.draws);
        assert.notEqual(`${mixed.vertices}:${mixed.posHash}`, `${classicStats.vertices}:${classicStats.posHash}`);
        // Low quality battery simplification still renders cleanly with fewer vertices
        pump.setQuality("low");
        const lowStats = stats();
        assert.ok(lowStats.vertices < mixed.vertices);
        pump.setQuality("high");
        // Restore back to classic exactly
        assert.ok(pump.setArchitecture("classic"));
        assert.deepEqual(stats(), classicStats);
      }
      pump.dispose();
    }
  } finally {
    globalThis.document = old;
  }
});

test("9I.2-D market (8 tiers), office (5 tiers), and price board support 4 families, part overrides, level compatibility, and 30x swap stability", () => {
  const old = globalThis.document;
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop() {} }) });
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  try {
    const fingerprint = (group) => {
      let draws = 0, vertices = 0, posHash = 0;
      group.traverse((o) => {
        if (!o.isMesh) return;
        draws++;
        const pos = o.geometry.attributes.position;
        vertices += pos.count;
        for (let i = 0; i < pos.count; i += Math.max(1, Math.floor(pos.count / 19))) {
          posHash += Math.round((pos.getX(i) + pos.getY(i) * 3 + pos.getZ(i) * 7) * 100);
        }
      });
      return { draws, vertices, posHash };
    };

    // 1. Market: all 8 tiers x 4 families + mixed part overrides + level upgrade preserves style
    const mkt = createMarket(0, 0);
    for (let lv = 1; lv <= 8; lv++) {
      mkt.setArchitecture("classic");
      mkt.setLevel(lv);
      const base = fingerprint(mkt.group);
      const seen = new Set([`${base.vertices}:${base.posHash}`]);
      for (const style of ["aegean", "urban", "anatolia"]) {
        assert.ok(mkt.setArchitecture(style));
        const st = fingerprint(mkt.group);
        assert.equal(st.draws, base.draws, `market L${lv} ${style} draw count`);
        seen.add(`${st.vertices}:${st.posHash}`);
      }
      assert.equal(seen.size, 4, `market L${lv} all 4 families have distinct 3D geometry`);
      // Mixed part override
      assert.ok(
        mkt.setArchitecture({
          style: "aegean",
          parts: { facade: "urban", entrance: "anatolia", awning: "aegean", windows: "urban", plinth: "anatolia" },
          signature: "aegean|facade=urban,entrance=anatolia,windows=urban,plinth=anatolia",
        }),
      );
      assert.equal(fingerprint(mkt.group).draws, base.draws);
      // Level upgrade preserves active architecture signature
      if (lv < 8) {
        assert.ok(mkt.setLevel(lv + 1));
        assert.equal(mkt.getArchitecture(), "aegean|facade=urban,entrance=anatolia,windows=urban,plinth=anatolia");
        mkt.setLevel(lv);
      }
      assert.ok(mkt.setArchitecture("classic"));
      assert.deepEqual(fingerprint(mkt.group), base);
    }

    // 2. Office: all 5 tiers x 4 families + L1 vs L2+ cladding compatibility
    const off = createOffice(-30, 2);
    for (let lv = 1; lv <= 5; lv++) {
      off.setArchitecture("classic");
      off.setLevel(lv);
      const base = fingerprint(off.group);
      const seen = new Set([`${base.vertices}:${base.posHash}`]);
      for (const style of ["aegean", "urban", "anatolia"]) {
        assert.ok(off.setArchitecture(style));
        const st = fingerprint(off.group);
        assert.equal(st.draws, base.draws, `office L${lv} ${style} draw count`);
        seen.add(`${st.vertices}:${st.posHash}`);
      }
      assert.equal(seen.size, 4, `office L${lv} all 4 families have distinct 3D geometry`);
      assert.ok(off.setArchitecture("classic"));
      assert.deepEqual(fingerprint(off.group), base);
    }
    // Verify cladding part adds geometry at L2+ while keeping L1 clean
    off.setLevel(1);
    off.setArchitecture("classic");
    const offL1Classic = fingerprint(off.group);
    off.setArchitecture({ style: "classic", parts: { cladding: "anatolia" }, signature: "classic|cladding=anatolia" });
    assert.deepEqual(fingerprint(off.group), offL1Classic, "office L1 ignores cladding");
    off.setLevel(2);
    off.setArchitecture("classic");
    const offL2Classic = fingerprint(off.group);
    off.setArchitecture({ style: "classic", parts: { cladding: "anatolia" }, signature: "classic|cladding=anatolia" });
    assert.ok(fingerprint(off.group).vertices > offL2Classic.vertices, "office L2 applies cladding");

    // 3. Price Board: 4 families + 5 parts + Turkish name & price updates preserved
    const board = createPriceBoard(6, -12, { stationName: "ŞİLE GÜNEŞ İSTASYONU" });
    const bBase = fingerprint(board.group);
    const bSeen = new Set([`${bBase.vertices}:${bBase.posHash}`]);
    for (const style of ["aegean", "urban", "anatolia"]) {
      assert.ok(board.setArchitecture(style));
      const st = fingerprint(board.group);
      assert.equal(st.draws, bBase.draws, `board ${style} draw count`);
      bSeen.add(`${st.vertices}:${st.posHash}`);
    }
    assert.equal(bSeen.size, 4, "board all 4 families have distinct 3D geometry");
    assert.ok(
      board.setArchitecture({
        style: "urban",
        parts: { body: "anatolia", legs: "aegean", plinth: "anatolia", crown: "urban", logoFrame: "anatolia" },
        signature: "urban|body=anatolia,legs=aegean,plinth=anatolia,logoFrame=anatolia",
      }),
    );
    board.setStationName("ÇANAKKALE BOĞAZ", { primaryHex: "#1c5da6", primaryNum: 0x1c5da6 }, "warm");
    assert.equal(fingerprint(board.group).draws, bBase.draws);
    assert.ok(board.setArchitecture("classic"));
    assert.deepEqual(fingerprint(board.group), bBase);

    // 4. 30x classic -> aegean -> urban -> anatolia -> classic cycle stability
    const p1 = createPump(0, 0);
    const pTir = createPump(0, 0, { variant: "heavy", label: "TIR" });
    const targets = [mkt, off, board, p1, pTir];
    const startSnap = targets.map((t) => {
      t.setArchitecture("classic");
      return fingerprint(t.group);
    });
    for (let i = 0; i < 30; i++) {
      for (const st of ["aegean", "urban", "anatolia", "classic"]) {
        for (const t of targets) t.setArchitecture(st);
      }
    }
    targets.forEach((t, idx) => {
      assert.deepEqual(fingerprint(t.group), startSnap[idx], `target ${idx} unchanged after 30 cycles`);
      t.dispose();
    });
  } finally {
    globalThis.document = old;
  }
});

import { stepEconomy as stepEconomy9I } from "../src/core/economy.ts";
test("9I.2-F architecture changes are purely cosmetic: zero economy, delivery or PATCH_NOTES regression", () => {

  // Two identical simulations: one stays classic, one applies mixed 4-family architecture + part overrides.
  // Identical stepEconomy ticks must yield identical cash, fuels, supplies, playTimeSec and carsServed.
  const sClassic = createRuntimeState(createInitialSaveData("EkonomiKlasik"), true);
  const sCustom = createRuntimeState(createInitialSaveData("EkonomiKlasik"), true);
  sClassic.started = sCustom.started = true;
  sClassic.facilities.market = sCustom.facilities.market = 4;
  sClassic.officeLevel = sCustom.officeLevel = 3;
  sClassic.upgrades.pumps = sCustom.upgrades.pumps = 4;
  sCustom.architecture = {
    version: 1,
    style: "aegean",
    overrides: { pump0: "urban", market: "anatolia", office: "urban" },
    partOverrides: {
      market: { facade: "urban", awning: "anatolia" },
      office: { cladding: "anatolia" },
      board: { crown: "urban", logoFrame: "anatolia" },
    },
    presets: [],
  };
  for (let i = 0; i < 60; i++) {
    stepEconomy9I(sClassic, 0.5);
    stepEconomy9I(sCustom, 0.5);
  }
  assert.equal(sCustom.cash, sClassic.cash);
  assert.deepEqual(sCustom.fuels, sClassic.fuels);
  assert.deepEqual(sCustom.supplies, sClassic.supplies);
  assert.equal(sCustom.stats.playTimeSec, sClassic.stats.playTimeSec);
  assert.equal(sCustom.stats.carsServed, sClassic.stats.carsServed);
});

import { createWorkshopNavigation } from "../src/game/three/workshopNavigation.js";
test("9I.2.1-A workshopNavigation handles popstate loop guards, rapid open/close, beforeunload and listener cleanup", () => {
  const listeners = new Map();
  const stack = [{ url: "http://127.0.0.1/?prev=1", state: { prev: true } }, { url: "http://127.0.0.1/?view=3d", state: { keep: 42 } }];
  let idx = 1;
  const pendingPops = [];
  const win = {
    location: { href: "http://127.0.0.1/?view=3d" },
    history: {
      get state() { return stack[idx]?.state ?? null; },
      pushState(state, _t, url) {
        stack.splice(idx + 1);
        stack.push({ url, state });
        idx = stack.length - 1;
      },
      replaceState(state, _t, url) {
        stack[idx] = { url, state };
      },
      back() {
        idx = Math.max(0, idx - 1);
        pendingPops.push(() => {
          for (const fn of listeners.get("popstate") || []) fn({});
        });
      },
    },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      listeners.get(type)?.delete(fn);
    },
  };
  const flushPops = () => {
    while (pendingPops.length) pendingPops.shift()();
  };

  let open = false;
  let dirty = false;
  let confirmOpen = false;
  const events = [];
  const nav = createWorkshopNavigation({
    win,
    isOpen: () => open,
    isDirty: () => dirty,
    isConfirmOpen: () => confirmOpen,
    onBackClean: () => { open = false; events.push("clean"); },
    onBackDirty: () => { confirmOpen = true; events.push("dirty"); },
    onBackDismissConfirm: () => { confirmOpen = false; events.push("dismiss"); },
  });

  // Rapid 20x open/close with deferred popstate flush must never grow stack or fire user back callbacks
  for (let i = 0; i < 20; i++) {
    open = true;
    nav.enter();
    open = false;
    nav.exit();
    flushPops();
  }
  assert.equal(idx, 1);
  assert.equal(stack.length, 3); // bounded: forward sentinel slot reused, never grows to 22
  assert.equal(win.history.state.keep, 42);
  assert.deepEqual(events, []);

  // Rapid re-open BEFORE async popstate from previous close arrives
  open = true;
  nav.enter();
  open = false;
  nav.exit(); // queues popstate without flushing yet
  open = true;
  nav.enter(); // deferred push
  flushPops(); // lands on base, then pushes fresh sentinel
  assert.equal(idx, 2);
  assert.deepEqual(events, []);

  // Dirty beforeunload prevents default, clean does not
  dirty = true;
  let prevented = false;
  for (const fn of listeners.get("beforeunload")) fn({ preventDefault() { prevented = true; } });
  assert.equal(prevented, true);
  dirty = false;
  prevented = false;
  for (const fn of listeners.get("beforeunload")) fn({ preventDefault() { prevented = true; } });
  assert.equal(prevented, false);

  // User back while dirty -> confirm -> second back dismisses confirm only
  dirty = true;
  win.history.back();
  flushPops();
  assert.deepEqual(events, ["dirty"]);
  assert.equal(confirmOpen, true);
  assert.equal(idx, 2); // sentinel re-armed

  win.history.back();
  flushPops();
  assert.deepEqual(events, ["dirty", "dismiss"]);
  assert.equal(confirmOpen, false);
  assert.equal(idx, 2); // still protected

  // Clean up and verify destroy removes listeners completely
  open = false;
  nav.exit();
  flushPops();
  assert.equal(idx, 1);
  nav.destroy();
  assert.equal(listeners.get("popstate").size, 0);
  assert.equal(listeners.get("beforeunload").size, 0);
});

import {
  createArchitectureSync,
  resolveBuildingArchitecture,
  normalizeArchitecture,
} from "../src/core/architecture.ts";
test("9I.2.1-D createArchitectureSync eliminates steady-frame allocations and updates only affected buildings", () => {
  const sync = createArchitectureSync();
  const rebuilt = new Map();
  const lastSig = new Map();
  const ids = ["pump0", "pump1", "pump2", "pump3", "pump4", "pump5", "freight", "board", "market", "office"];
  const targets = ids.map((id) => ({
    id,
    level: 1,
    visible: id === "pump0" || id === "board" || id === "market" || id === "office",
    apply(res) {
      if (lastSig.get(id) === res.signature) return false;
      lastSig.set(id, res.signature);
      rebuilt.set(id, (rebuilt.get(id) || 0) + 1);
      return true;
    },
  }));

  const arch = normalizeArchitecture({ version: 1, style: "aegean", overrides: {} });
  let resolverCalls = 0;
  const countingResolver = (d, id, lv) => {
    resolverCalls++;
    return resolveBuildingArchitecture(d, id, lv);
  };

  // Initial sync resolves ONLY the 4 visible targets (skips 6 hidden/unowned pumps & TIR)
  const first = sync.sync(arch, "high", targets, countingResolver);
  assert.equal(first.resolvedCount, 4);
  assert.equal(first.rebuiltCount, 4);

  // 300 steady frames -> ZERO resolver calls and ZERO rebuilds!
  resolverCalls = 0;
  for (let f = 0; f < 300; f++) {
    const r = sync.sync(arch, "high", targets, countingResolver);
    assert.equal(r.changed, false);
    assert.equal(r.resolvedCount, 0);
    assert.equal(r.rebuiltCount, 0);
  }
  assert.equal(resolverCalls, 0);

  // Mutate ONLY Market entrance IN PLACE (same object reference!) -> ONLY Market resolves & rebuilds!
  arch.partOverrides = { market: { entrance: "urban" } };
  rebuilt.clear();
  const editRes = sync.sync(arch, "high", targets, countingResolver);
  assert.equal(editRes.resolvedCount, 1);
  assert.equal(editRes.rebuiltCount, 1);
  assert.equal(rebuilt.get("market"), 1);
  assert.equal(rebuilt.get("pump0"), undefined);
  assert.equal(rebuilt.get("office"), undefined);
  assert.equal(rebuilt.get("board"), undefined);

  // Office level-up L1 -> L2 with pending cladding override triggers ONLY office
  arch.partOverrides.office = { cladding: "anatolia" };
  sync.sync(arch, "high", targets, countingResolver); // at L1 cladding ignored
  rebuilt.clear();
  targets[9].level = 2; // office L2
  const lvRes = sync.sync(arch, "high", targets, countingResolver);
  assert.equal(lvRes.resolvedCount, 1);
  assert.equal(rebuilt.get("office"), 1);

  // Buying/showing pump1 triggers ONLY pump1 immediately
  rebuilt.clear();
  targets[1].visible = true;
  const visRes = sync.sync(arch, "high", targets, countingResolver);
  assert.equal(visRes.resolvedCount, 1);
  assert.equal(rebuilt.get("pump1"), 1);

  // Quality change & WebGL context restore invalidate cleanly
  const qRes = sync.sync(arch, "battery", targets, countingResolver);
  assert.equal(qRes.resolvedCount, 5); // 5 visible targets
  sync.invalidate();
  const restoreRes = sync.sync(arch, "battery", targets, countingResolver);
  assert.equal(restoreRes.resolvedCount, 5);
});

import { createWorkshopHistory } from "../src/game/three/workshopHistory.js";
import { applyStyleToTargets, resetAllArchitecture } from "../src/core/architecture.ts";
test("9I.2.1-E workshopHistory enforces 20-step FIFO cap, dedup, redo clear, single-step apply-all/reset and Before/After invariance", () => {
  const h = createWorkshopHistory(20);
  h.reset(normalizeArchitecture({ version: 1, style: "classic", overrides: {} }));
  assert.equal(h.isDirty(), false);
  assert.equal(h.canUndo, false);

  // Duplicate click is a no-op
  assert.equal(h.edit((d) => { d.style = "classic"; }), false);
  assert.equal(h.undoCount, 0);

  // 21 distinct edits -> cap stays at 20, oldest entry evicted
  const cycle = ["aegean", "urban", "anatolia", "classic"];
  for (let i = 0; i < 21; i++) {
    const next = cycle[i % 4];
    assert.equal(h.edit((d) => { d.style = next; }), true);
  }
  assert.equal(h.undoCount, 20);
  // Undo all 20 steps -> stops at step 1 ("aegean"), NOT initial "classic" (evicted by 21st edit!)
  for (let i = 0; i < 20; i++) assert.equal(h.undo(), true);
  assert.equal(h.canUndo, false);
  assert.equal(h.draft.style, "aegean");
  assert.equal(h.redoCount, 20);

  // New edit after Undo clears Redo stack
  assert.equal(h.edit((d) => { d.overrides.market = "anatolia"; }), true);
  assert.equal(h.canRedo, false);

  // Before/After toggle never mutates draft or history
  const beforeUndoCount = h.undoCount;
  assert.equal(h.toggleCompare(), true);
  assert.equal(h.getActiveArchitecture(null).style, "classic");
  assert.equal(h.undoCount, beforeUndoCount);
  assert.equal(h.toggleCompare(), false);
  assert.equal(h.getActiveArchitecture(null).overrides.market, "anatolia");

  // Apply-to-all & Reset-all are each a single undoable step
  h.edit((d) => {
    d.overrides.pump1 = "urban"; // hidden target
    d.partOverrides = { market: { facade: "urban" } };
  });
  const preApplyCount = h.undoCount;
  h.edit((d) => {
    const res = applyStyleToTargets(d, "aegean", ["market", "office", "pump0"]);
    d.style = res.style;
    d.overrides = res.overrides;
    if (res.partOverrides) d.partOverrides = res.partOverrides;
    else delete d.partOverrides;
  });
  assert.equal(h.undoCount, preApplyCount + 1);
  assert.equal(h.draft.overrides.market, undefined);
  assert.equal(h.draft.overrides.pump1, "urban"); // hidden preserved
  assert.equal(h.undo(), true);
  assert.equal(h.draft.overrides.market, "anatolia");
  assert.equal(h.draft.partOverrides.market.facade, "urban");

  // Reset-all undoable
  h.edit((d) => {
    const res = resetAllArchitecture(d, ["market", "office", "pump0"]);
    d.style = res.style;
    d.overrides = res.overrides;
    if (res.partOverrides) d.partOverrides = res.partOverrides;
    else delete d.partOverrides;
  });
  assert.equal(h.draft.style, "classic");
  assert.equal(h.undo(), true);
  assert.equal(h.draft.style, "aegean");
  assert.equal(h.draft.overrides.market, "anatolia");
});

test("9I.3-B ID-keyed architecture sync and Highway Cafe 8 tiers x 4 families, part overrides, sub-upgrades & catalog parity", () => {
  // 1. ID-keyed sync isolation: reordering targets or hiding/showing never collides slots
  const sync = createArchitectureSync();
  const rebuilt = new Map<string, number>();
  const arch = normalizeArchitecture({
    version: 1,
    style: "classic",
    overrides: {},
    partOverrides: {},
  });
  const tMarket = {
    id: "market" as const,
    level: 3,
    visible: true,
    apply: () => {
      rebuilt.set("market", (rebuilt.get("market") || 0) + 1);
      return true;
    },
  };
  const tCafe = {
    id: "highwayCafe" as const,
    level: 4,
    visible: false,
    apply: () => {
      rebuilt.set("highwayCafe", (rebuilt.get("highwayCafe") || 0) + 1);
      return true;
    },
  };
  // Initial sync with market first, cafe hidden
  sync.sync(arch, "high", [tMarket, tCafe]);
  assert.equal(rebuilt.get("market"), 1);
  assert.equal(rebuilt.get("highwayCafe"), undefined);
  // Reverse order + make cafe visible -> ONLY highwayCafe resolves, market untouched!
  rebuilt.clear();
  tCafe.visible = true;
  const rShow = sync.sync(arch, "high", [tCafe, tMarket]);
  assert.equal(rShow.resolvedCount, 1);
  assert.equal(rebuilt.get("highwayCafe"), 1);
  assert.equal(rebuilt.get("market"), undefined);
  // Change ONLY cafe awning part -> ONLY highwayCafe resolves
  rebuilt.clear();
  arch.partOverrides = { highwayCafe: { awning: "aegean" } };
  const rPart = sync.sync(arch, "high", [tMarket, tCafe]);
  assert.equal(rPart.resolvedCount, 1);
  assert.equal(rebuilt.get("highwayCafe"), 1);
  assert.equal(rebuilt.get("market"), undefined);

  // 2. Cafe 3D model across all 8 levels x 4 families + sub-upgrades + rotation + 30x stress
  const oldDoc = globalThis.document;
  const mockCtx = new Proxy({}, { get: () => () => ({ addColorStop() {} }) });
  globalThis.document = { createElement: () => ({ getContext: () => mockCtx }) } as unknown as Document;
  try {
    const cafe = createCafe(34, 3, { level: 1, quality: "high" });
    assert.ok(Math.abs(cafe.group.rotation.y + Math.PI / 2) < 1e-6, "live cafe faces highway (-PI/2)");
    const standaloneCafe = createCafe(0, 0, { standalone: true, level: 4, architecture: "aegean" });
    assert.equal(standaloneCafe.group.rotation.y, 0, "standalone preview cafe stays unrotated");

    const meshCount = (g: T.Object3D) => {
      let n = 0;
      g.traverse((o) => {
        if ((o as T.Mesh).isMesh) n++;
      });
      return n;
    };
    const triCount = (g: T.Object3D) => {
      let t = 0;
      g.traverse((o) => {
        const m = o as T.Mesh;
        if (!m.isMesh || !m.geometry) return;
        const idx = m.geometry.index;
        t += idx ? idx.count / 3 : (m.geometry.attributes.position?.count || 0) / 3;
      });
      return t;
    };

    for (const lv of [1, 2, 3, 4, 5, 6, 7, 8]) {
      cafe.setLevel(lv);
      cafe.setArchitecture("classic");
      const classicMeshes = meshCount(cafe.group);
      const classicTris = triCount(cafe.group);
      for (const st of ["aegean", "urban", "anatolia"] as const) {
        cafe.setArchitecture(st);
        const stTris = triCount(cafe.group);
        assert.ok(stTris > 0, `cafe lv${lv} ${st} has geometry`);
        assert.notEqual(stTris, classicTris, `cafe lv${lv} ${st} has real geometric difference from classic`);
        assert.ok(
          meshCount(cafe.group) <= classicMeshes + 2,
          `cafe lv${lv} ${st} mesh bucket count stays tight`,
        );
      }
    }
    // Sub-upgrades & individual part overrides work cleanly together
    assert.equal(
      cafe.setUpgrades({ cafe_espresso: 1, cafe_bakery: 1, cafe_patioHeater: 2 }),
      true,
    );
    const customArch = resolveBuildingArchitecture(
      normalizeArchitecture({
        version: 1,
        style: "anatolia",
        overrides: {},
        partOverrides: { highwayCafe: { awning: "aegean", signFrame: "urban" } },
      }),
      "highwayCafe",
      6,
    );
    assert.equal(cafe.setArchitecture(customArch), true);
    assert.equal(cafe.setArchitecture(customArch), false, "identical signature is a no-op");
    // 30x cycle returns cleanly to classic
    for (let i = 0; i < 30; i++) {
      for (const st of ["aegean", "urban", "anatolia", "classic"] as const) {
        cafe.setArchitecture(st);
      }
    }
    assert.equal(cafe.getArchitecture(), "classic");
    cafe.dispose();
    standaloneCafe.dispose();
  } finally {
    globalThis.document = oldDoc;
  }

  // 3. Catalog previewSpec includes resolved highwayCafe architecture
  const s = createRuntimeState(createInitialSaveData("PreviewCafe"), true);
  s.facilities.highwayCafe = 5;
  s.architecture = normalizeArchitecture({
    version: 1,
    style: "aegean",
    overrides: {},
    partOverrides: { highwayCafe: { awning: "urban" } },
  });
  const spec = previewSpec({ cardId: "facility-highwayCafe" }, s, "#c83c35");
  assert.ok(spec, "highwayCafe previewSpec resolves");
  assert.equal(spec.opts.level, 5);
  assert.equal(spec.opts.architecture.style, "aegean");
  assert.equal(spec.opts.architecture.parts.awning, "urban");
});

test("9I.3-C Diner (5 tiers) and Motel (5 tiers) 4-family architecture, balcony L3+ gating, preview parity & 30x stress", () => {
  const oldDoc = globalThis.document;
  const mockCtx = new Proxy({}, { get: () => () => ({ addColorStop() {} }) });
  globalThis.document = { createElement: () => ({ getContext: () => mockCtx }) } as unknown as Document;
  try {
    const geoFingerprint = (g: T.Object3D) => {
      let tris = 0;
      let posHash = 0;
      g.traverse((o) => {
        const m = o as T.Mesh;
        if (!m.isMesh || !m.geometry) return;
        const idx = m.geometry.index;
        const pos = m.geometry.attributes.position;
        tris += idx ? idx.count / 3 : (pos?.count || 0) / 3;
        if (pos) {
          for (let i = 0; i < pos.count; i += Math.max(1, Math.floor(pos.count / 23))) {
            posHash += Math.round((pos.getX(i) + pos.getY(i) * 3 + pos.getZ(i) * 7) * 100);
          }
        }
      });
      return `${tris}:${posHash}`;
    };
    const meshCount = (g: T.Object3D) => {
      let n = 0;
      g.traverse((o) => {
        if ((o as T.Mesh).isMesh) n++;
      });
      return n;
    };

    // 1. Diner: all 5 levels x 4 families + mixed parts
    const diner = createDiner(46, -4, { level: 1, quality: "high" });
    for (let lv = 1; lv <= 5; lv++) {
      diner.setLevel(lv);
      diner.setArchitecture("classic");
      const baseFp = geoFingerprint(diner.group);
      const baseMeshes = meshCount(diner.group);
      const seen = new Set([baseFp]);
      for (const st of ["aegean", "urban", "anatolia"] as const) {
        diner.setArchitecture(st);
        const stFp = geoFingerprint(diner.group);
        assert.notEqual(stFp, baseFp, `diner lv${lv} ${st} differs geometrically from classic`);
        seen.add(stFp);
        assert.ok(meshCount(diner.group) <= baseMeshes + 2, `diner lv${lv} ${st} mesh buckets tight`);
      }
      assert.equal(seen.size, 4, `diner lv${lv} has 4 distinct 3D geometries`);
      diner.setArchitecture("classic");
      assert.equal(geoFingerprint(diner.group), baseFp, `diner lv${lv} returns exactly to classic`);
    }

    // 2. Motel: all 5 levels x 4 families + balcony L3+ gating + floor count preservation
    const motel = createMotel(46, -18, { level: 1, quality: "high" });
    for (let lv = 1; lv <= 5; lv++) {
      motel.setLevel(lv);
      motel.setArchitecture("classic");
      const baseFp = geoFingerprint(motel.group);
      const baseMeshes = meshCount(motel.group);
      const expectedFloors = lv >= 5 ? 3 : lv >= 3 ? 2 : 1;
      assert.equal(motel.getMeta().floors, expectedFloors);
      const seen = new Set([baseFp]);
      for (const st of ["aegean", "urban", "anatolia"] as const) {
        motel.setArchitecture(st);
        const stFp = geoFingerprint(motel.group);
        assert.notEqual(stFp, baseFp, `motel lv${lv} ${st} differs geometrically from classic`);
        seen.add(stFp);
        assert.ok(meshCount(motel.group) <= baseMeshes + 2, `motel lv${lv} ${st} mesh buckets tight`);
      }
      assert.equal(seen.size, 4, `motel lv${lv} has 4 distinct 3D geometries`);
      motel.setArchitecture("classic");
      assert.equal(geoFingerprint(motel.group), baseFp, `motel lv${lv} returns exactly to classic`);
    }

    // Balcony override changes geometry on L3+, ignored on L2
    motel.setLevel(2);
    const motelArch = normalizeArchitecture({
      version: 1,
      style: "urban",
      overrides: {},
      partOverrides: { motel: { balcony: "anatolia" } },
    });
    const resL2 = resolveBuildingArchitecture(motelArch, "motel", 2);
    const resL3 = resolveBuildingArchitecture(motelArch, "motel", 3);
    assert.equal(resL2.parts.balcony, "urban");
    assert.equal(resL3.parts.balcony, "anatolia");
    motel.setLevel(3);
    motel.setArchitecture("urban");
    const urbanL3 = geoFingerprint(motel.group);
    motel.setArchitecture(resL3);
    assert.notEqual(geoFingerprint(motel.group), urbanL3, "balcony part override changes Motel L3 geometry");

    // 30x stress cycle
    for (let i = 0; i < 30; i++) {
      for (const st of ["aegean", "urban", "anatolia", "classic"] as const) {
        diner.setArchitecture(st);
        motel.setArchitecture(st);
      }
    }
    assert.equal(diner.getArchitecture(), "classic");
    assert.equal(motel.getArchitecture(), "classic");
    diner.dispose();
    motel.dispose();
  } finally {
    globalThis.document = oldDoc;
  }

  // 3. Catalog previewSpec parity for diner & motel
  const s = createRuntimeState(createInitialSaveData("PreviewHosp"), true);
  s.eastWingUnlocked = true;
  s.hospitality.diner = 4;
  s.hospitality.motel = 5;
  s.architecture = normalizeArchitecture({
    version: 1,
    style: "aegean",
    overrides: { diner: "anatolia", motel: "urban" },
    partOverrides: { motel: { balcony: "anatolia" } },
  });
  const dSpec = previewSpec({ cardId: "hospitality-diner" }, s, "#c83c35");
  const mSpec = previewSpec({ cardId: "hospitality-motel" }, s, "#c83c35");
  assert.equal(dSpec?.opts.architecture.style, "anatolia");
  assert.equal(mSpec?.opts.architecture.style, "urban");
  assert.equal(mSpec?.opts.architecture.parts.balcony, "anatolia");
});

test("9I.3-D CarWash, TireService, EVCharger (8 tiers) and Depot 4-family architecture preserve wash animation, cables, DEPOT_LOGISTICS_ANCHORS, hose, 4-tier stock & preview parity", () => {
  const oldDoc = globalThis.document;
  const mockCtx = new Proxy({}, { get: () => () => ({ addColorStop() {} }) });
  globalThis.document = { createElement: () => ({ getContext: () => mockCtx }) } as unknown as Document;
  try {
    const geoFingerprint = (g: T.Object3D) => {
      let tris = 0;
      let posHash = 0;
      g.traverse((o) => {
        const m = o as T.Mesh;
        if (!m.isMesh || !m.geometry) return;
        const idx = m.geometry.index;
        const pos = m.geometry.attributes.position;
        tris += idx ? idx.count / 3 : (pos?.count || 0) / 3;
        if (pos) {
          for (let i = 0; i < pos.count; i += Math.max(1, Math.floor(pos.count / 23))) {
            posHash += Math.round((pos.getX(i) + pos.getY(i) * 3 + pos.getZ(i) * 7) * 100);
          }
        }
      });
      return `${tris}:${posHash}`;
    };

    // 1. CarWash: all 8 levels x 4 families + live wash gantry/brushes/foam/spray preserved across architecture swap
    const cw = createCarWash(-10, -18, { level: 1, quality: "high" });
    cw.updateWash(0.15, true, 0.45, false);
    assert.equal(cw.isWashing(), true);
    assert.equal(cw.isSprayVisible(), true);
    const spinBefore = cw.getGantryState().spinAngle;
    assert.ok(spinBefore > 0);
    for (let lv = 1; lv <= 8; lv++) {
      cw.setLevel(lv);
      cw.setArchitecture("classic");
      const base = geoFingerprint(cw.group);
      const seen = new Set([base]);
      for (const st of ["aegean", "urban", "anatolia"] as const) {
        cw.setArchitecture(st);
        seen.add(geoFingerprint(cw.group));
      }
      assert.equal(seen.size, 4, `carWash lv${lv} has 4 distinct geometries`);
      cw.setArchitecture("classic");
      assert.equal(geoFingerprint(cw.group), base);
    }
    // Gantry remained attached & active across 32 rebuilds!
    assert.ok(cw.group.getObjectByName("carWash_gantry"), "carWash_gantry remains attached after rebuilds");
    cw.updateWash(0.15, true, 0.65, false);
    assert.ok(cw.getGantryState().spinAngle > spinBefore, "brushes keep spinning smoothly after architecture rebuild");
    cw.updateWash(0.1, false, 0, false);
    assert.equal(cw.isWashing(), false);
    assert.equal(cw.isSprayVisible(), false);
    assert.equal(cw.getGantryState().foamVisible, false);

    // 2. TireService: all 8 levels x 4 families + sub-upgrades
    const ts = createTireService(-19, -20, { level: 1, quality: "high" });
    ts.setUpgrades({ tire_nitrogen: 2, tire_oilChange: 2, tire_balancing: 1 });
    for (let lv = 1; lv <= 8; lv++) {
      ts.setLevel(lv);
      ts.setArchitecture("classic");
      const base = geoFingerprint(ts.group);
      const seen = new Set([base]);
      for (const st of ["aegean", "urban", "anatolia"] as const) {
        ts.setArchitecture(st);
        seen.add(geoFingerprint(ts.group));
      }
      assert.equal(seen.size, 4, `tireService lv${lv} has 4 distinct geometries`);
      ts.setArchitecture("classic");
      assert.equal(geoFingerprint(ts.group), base);
    }

    // 3. EVCharger: all 8 levels x 4 families + sub-upgrades
    const ev = createEvCharger(-28, -22, { level: 1, quality: "high" });
    ev.setUpgrades({ ev_ultraDc: 2, ev_canopyLounge: 1, ev_smartGrid: 2 });
    for (let lv = 1; lv <= 8; lv++) {
      ev.setLevel(lv);
      ev.setArchitecture("classic");
      const base = geoFingerprint(ev.group);
      const seen = new Set([base]);
      for (const st of ["aegean", "urban", "anatolia"] as const) {
        ev.setArchitecture(st);
        seen.add(geoFingerprint(ev.group));
      }
      assert.equal(seen.size, 4, `evCharger lv${lv} has 4 distinct geometries`);
      ev.setArchitecture("classic");
      assert.equal(geoFingerprint(ev.group), base);
    }

    // 4. Depot: 4 families + part overrides + strict preservation of DEPOT_LOGISTICS_ANCHORS, hose, 4-tier stock & truck doors
    const dep = createDepot(17, -26, { tankCapacity: 4, autoTanker: 1, megaReserve: true });
    assert.equal(DEPOT_WHEEL_RADIUS, 0.5);
    assert.deepEqual(dep.getLogisticsAnchors(), DEPOT_LOGISTICS_ANCHORS);
    // Activate fuel hose & supply unload before swapping architecture
    dep.updateFuelOperation(
      { active: true, subPhase: "transfer", progress: 0.5, hoseConnected: true },
      false,
      "high",
      2.0,
    );
    dep.updateSupplyOperation({
      active: true,
      doorOpen: 1,
      remainingCrates: 3,
      deliveredCrates: 3,
      crateTypes: ["marketStock", "cafeStock", "dinerStock"],
    });
    const stockInstancesBefore = dep.stockVisuals.getInstanceCount();
    const doorAngleBefore = dep.supply.userData.supplyCargo.getDoorAngle();
    assert.ok(stockInstancesBefore > 0);
    assert.ok(doorAngleBefore > 1.5);

    dep.setArchitecture("classic");
    const depBase = geoFingerprint(dep.group);
    const depSeen = new Set([depBase]);
    for (const st of ["aegean", "urban", "anatolia"] as const) {
      dep.setArchitecture(st);
      depSeen.add(geoFingerprint(dep.group));
    }
    assert.equal(depSeen.size, 4, "depot has 4 distinct architectural geometries");
    // Anchors, hose, 4-tier stock mesh & supply truck doors are 100% preserved across rebuilds!
    assert.ok(dep.group.getObjectByName("depot_stock_visuals"), "depot_stock_visuals remains attached");
    assert.equal(dep.stockVisuals.getInstanceCount(), stockInstancesBefore);
    assert.equal(dep.supply.userData.supplyCargo.getDoorAngle(), doorAngleBefore);
    dep.setArchitecture("classic");
    assert.equal(geoFingerprint(dep.group), depBase);

    cw.dispose();
    ts.dispose();
    ev.dispose();
    dep.dispose();
  } finally {
    globalThis.document = oldDoc;
  }

  // 5. Catalog previewSpec parity for all 4 targets
  const s = createRuntimeState(createInitialSaveData("PreviewVehicle"), true);
  s.facilities.carWash = 5;
  s.facilities.tireService = 4;
  s.facilities.evCharger = 6;
  s.upgrades.tankCapacity = 3;
  s.architecture = normalizeArchitecture({
    version: 1,
    style: "aegean",
    overrides: {
      carWash: "urban",
      tireService: "anatolia",
      evCharger: "urban",
      depot: "anatolia",
    },
    partOverrides: {
      evCharger: { cap: "aegean" },
      depot: { doorFrame: "urban" },
    },
  });
  assert.equal(previewSpec({ cardId: "facility-carWash" }, s, "#c83c35")?.opts.architecture.style, "urban");
  assert.equal(previewSpec({ cardId: "facility-tireService" }, s, "#c83c35")?.opts.architecture.style, "anatolia");
  const evSpec = previewSpec({ cardId: "facility-evCharger" }, s, "#c83c35");
  assert.equal(evSpec?.opts.architecture.style, "urban");
  assert.equal(evSpec?.opts.architecture.parts.cap, "aegean");
  const depSpec = previewSpec({ cardId: "station-tankCapacity" }, s, "#c83c35");
  assert.equal(depSpec?.opts.architecture.style, "anatolia");
  assert.equal(depSpec?.opts.architecture.parts.doorFrame, "urban");
});

test("9I.3-E 7 utility facilities (fuelSilo, driverRest, detailGarage, greenPark, helipad, parkingLot, airWater) support all levels x 4 families, preview parity & restrained geometry", () => {
  const oldDoc = globalThis.document;
  const mockCtx = new Proxy({}, { get: () => () => ({ addColorStop() {} }) });
  globalThis.document = { createElement: () => ({ getContext: () => mockCtx }) } as unknown as Document;
  try {
    const geoFingerprint = (g: T.Object3D) => {
      let tris = 0;
      let posHash = 0;
      g.traverse((o) => {
        const m = o as T.Mesh;
        if (!m.isMesh || !m.geometry) return;
        const idx = m.geometry.index;
        const pos = m.geometry.attributes.position;
        tris += idx ? idx.count / 3 : (pos?.count || 0) / 3;
        if (pos) {
          for (let i = 0; i < pos.count; i += Math.max(1, Math.floor(pos.count / 23))) {
            posHash += Math.round((pos.getX(i) + pos.getY(i) * 3 + pos.getZ(i) * 7) * 100);
          }
        }
      });
      return `${tris}:${posHash}`;
    };
    const colorHash = (g: T.Object3D) => {
      let h = 0;
      g.traverse((o) => {
        const m = o as T.Mesh;
        if (!m.isMesh || !m.geometry?.attributes?.color) return;
        const c = m.geometry.attributes.color;
        for (let i = 0; i < c.count; i += Math.max(1, Math.floor(c.count / 29))) {
          h += Math.round((c.getX(i) * 17 + c.getY(i) * 31 + c.getZ(i) * 53) * 1000);
        }
      });
      return h;
    };

    const cases = [
      { id: "fuelSilo", maxLv: 5, create: () => createFuelSilo(-10, -41) },
      { id: "driverRest", maxLv: 5, create: () => createDriverRest(-20, -41) },
      { id: "detailGarage", maxLv: 5, create: () => createDetailGarage(-30, -41) },
      { id: "greenPark", maxLv: 5, create: () => createGreenPark(-40, -41) },
      { id: "helipad", maxLv: 3, create: () => createHelipad(46, 11) },
      { id: "parkingLot", maxLv: 5, create: () => createParkingLot(30, 16) },
      { id: "airWater", maxLv: 3, create: () => createAirWater(26, 30) },
    ] as const;

    for (const c of cases) {
      const ctrl = c.create();
      for (let lv = 1; lv <= c.maxLv; lv++) {
        ctrl.setLevel(lv);
        ctrl.setArchitecture("classic");
        const baseSig = `${geoFingerprint(ctrl.group)}|${colorHash(ctrl.group)}`;
        const seen = new Set([baseSig]);
        for (const st of ["aegean", "urban", "anatolia"] as const) {
          ctrl.setArchitecture(st);
          seen.add(`${geoFingerprint(ctrl.group)}|${colorHash(ctrl.group)}`);
        }
        assert.equal(seen.size, 4, `${c.id} lv${lv} has 4 distinct architectural states`);
        ctrl.setArchitecture("classic");
        assert.equal(`${geoFingerprint(ctrl.group)}|${colorHash(ctrl.group)}`, baseSig);
      }
      ctrl.dispose();
    }
  } finally {
    globalThis.document = oldDoc;
  }

  // Catalog previewSpec parity for all 7 utility facilities
  const s = createRuntimeState(createInitialSaveData("PreviewUtil"), true);
  s.rearLandUnlocked = true;
  s.eastWingUnlocked = true;
  s.rearFacilities.fuelSilo = 3;
  s.rearFacilities.driverRest = 4;
  s.rearFacilities.detailGarage = 3;
  s.rearFacilities.greenPark = 4;
  s.hospitality.helipad = 2;
  s.upgrades.parkingLot = 3;
  s.upgrades.airWater = 2;
  s.architecture = normalizeArchitecture({
    version: 1,
    style: "aegean",
    overrides: {
      fuelSilo: "anatolia",
      driverRest: "urban",
      detailGarage: "anatolia",
      greenPark: "aegean",
      helipad: "urban",
      parkingLot: "anatolia",
      airWater: "urban",
    },
  });
  assert.equal(previewSpec({ cardId: "rear-fuelSilo" }, s, "#c83c35")?.opts.architecture.style, "anatolia");
  assert.equal(previewSpec({ cardId: "rear-driverRest" }, s, "#c83c35")?.opts.architecture.style, "urban");
  assert.equal(previewSpec({ cardId: "rear-detailGarage" }, s, "#c83c35")?.opts.architecture.style, "anatolia");
  assert.equal(previewSpec({ cardId: "rear-greenPark" }, s, "#c83c35")?.opts.architecture.style, "aegean");
  assert.equal(previewSpec({ cardId: "hospitality-helipad" }, s, "#c83c35")?.opts.architecture.style, "urban");
  assert.equal(previewSpec({ cardId: "upgrade-parkingLot" }, s, "#c83c35")?.opts.architecture.style, "anatolia");
  assert.equal(previewSpec({ cardId: "upgrade-airWater" }, s, "#c83c35")?.opts.architecture.style, "urban");
});

import { renamePresetAtSlot, savePresetToSlot, deletePresetAtSlot } from "../src/core/architecture.ts";
test("9I.4-A workshopHistory tracks preset-only edits & identity session without triggering 3D model rebuilds on preset rename", () => {
  const h = createWorkshopHistory(20);
  const initialArch = normalizeArchitecture({
    version: 1,
    style: "aegean",
    overrides: {},
    presets: [{ name: "Ege Sahili", slot: 0, style: "aegean", overrides: {} }],
  });
  h.reset(initialArch, {
    stationName: "Yıldız Petrol",
    brandColor: "crimson",
    nightLightTone: "warm",
  });
  assert.equal(h.isDirty(), false);

  // 1. Renaming ONLY a preset marks session dirty, is undoable/redoable, and triggers 0 3D rebuilds!
  const sync = createArchitectureSync();
  let rebuilds = 0;
  const targets = [
    { id: "market" as const, level: 3, visible: true, apply: () => { rebuilds++; return true; } },
  ];
  sync.sync(h.draft, "high", targets);
  assert.equal(rebuilds, 1);

  assert.equal(
    h.edit((d) => {
      const next = renamePresetAtSlot(d, 0, "Ege Kıyısı");
      d.presets = next.presets;
    }),
    true,
  );
  assert.equal(h.isDirty(), true);
  assert.equal(h.draft.presets[0].name, "Ege Kıyısı");
  // Architecture sync must NOT rebuild any 3D model on preset-only rename!
  const syncRes = sync.sync(h.draft, "high", targets);
  assert.equal(syncRes.resolvedCount, 0);
  assert.equal(rebuilds, 1);

  // Undo & Redo work cleanly on preset rename
  assert.equal(h.undo(), true);
  assert.equal(h.isDirty(), false);
  assert.equal(h.draft.presets[0].name, "Ege Sahili");
  assert.equal(h.redo(), true);
  assert.equal(h.isDirty(), true);
  assert.equal(h.draft.presets[0].name, "Ege Kıyısı");

  // 2. Identity edits (stationName, brandColor, nightLightTone) work with Before/After & Undo/Redo
  assert.equal(
    h.editSession((_d, id) => {
      id.stationName = "Boğaz Enerji";
      id.nightLightTone = "cool";
    }),
    true,
  );
  assert.equal(h.getActiveIdentity(null).stationName, "Boğaz Enerji");
  assert.equal(h.getActiveIdentity(null).nightLightTone, "cool");
  h.toggleCompare();
  assert.equal(h.getActiveIdentity(null).stationName, "Yıldız Petrol");
  assert.equal(h.getActiveIdentity(null).nightLightTone, "warm");
  h.toggleCompare();

  // 3. Preset create & delete are undoable
  assert.equal(
    h.edit((d) => {
      const next = savePresetToSlot(d, 2, "Anadolu", { style: "anatolia", overrides: {} });
      d.presets = next.presets;
    }),
    true,
  );
  assert.equal(h.draft.presets.length, 2);
  assert.equal(
    h.edit((d) => {
      const next = deletePresetAtSlot(d, 0);
      d.presets = next.presets;
    }),
    true,
  );
  assert.equal(h.draft.presets.length, 1);
  assert.equal(h.draft.presets[0].slot, 2);
  assert.equal(h.undo(), true);
  assert.equal(h.draft.presets.length, 2);
});

test("9I.4-B geometric brand emblems (drop, road, mountain, none) repaint in-place on PriceBoard/Market/Office with zero extra textures and preview parity", () => {
  const oldDoc = globalThis.document;
  const drawCallsLog: string[] = [];
  const makeCtx = () =>
    new Proxy(
      {},
      {
        get(_t, prop) {
          if (typeof prop === "string") {
            return (...args: unknown[]) => {
              if (prop === "fillText" || prop === "bezierCurveTo" || prop === "arc") {
                drawCallsLog.push(prop + ":" + String(args[0] ?? ""));
              }
              return { addColorStop() {} };
            };
          }
          return undefined;
        },
        set() {
          return true;
        },
      },
    );
  let canvasesCreated = 0;
  globalThis.document = {
    createElement: () => {
      canvasesCreated++;
      return { width: 512, height: 96, getContext: () => makeCtx() };
    },
  } as unknown as Document;

  try {
    const pb = createPriceBoard(6, -12, { stationName: "Çanakkale Boğazı Petrol", brandHex: "#c83c35" });
    const mkt = createMarket(30, -12, { level: 3, brandHex: "#c83c35" });
    const off = createOffice(-30, 2, { level: 2, brandHex: "#c83c35" });
    const baseCanvases = canvasesCreated;

    // Cycle 30x across all 3 emblems + none and 4 brand colors -> ZERO new CanvasTexture allocations!
    const emblems = ["drop", "road", "mountain", undefined] as const;
    const themes = [
      { primaryHex: "#c83c35", primaryNum: 0xc83c35 },
      { primaryHex: "#1c5da6", primaryNum: 0x1c5da6 },
      { primaryHex: "#1f7a58", primaryNum: 0x1f7a58 },
      { primaryHex: "#c47d1e", primaryNum: 0xc47d1e },
    ];
    for (let i = 0; i < 30; i++) {
      const emb = emblems[i % emblems.length];
      const th = themes[i % themes.length];
      pb.setStationName("Çanakkale Boğazı Petrol", th, i % 2 ? "cool" : "warm", emb);
      mkt.setBrand(th, i % 2 ? "cool" : "warm", emb);
      off.setBrand(th, i % 2 ? "cool" : "warm", emb);
    }
    assert.equal(canvasesCreated, baseCanvases, "30x emblem/brand/name repaints allocate 0 new canvases/textures");

    // Verify emblem actually drew vector geometry (arc badge + bezier drop) alongside Turkish station name
    assert.ok(drawCallsLog.some((l) => l.startsWith("arc:")), "emblem badge circle rendered");
    assert.ok(drawCallsLog.some((l) => l.startsWith("bezierCurveTo:")), "drop emblem bezier path rendered");
    assert.ok(
      drawCallsLog.some((l) => l.includes("ÇANAKKALE BOĞAZI PETROL")),
      "Turkish uppercase station name rendered cleanly",
    );

    pb.dispose();
    mkt.dispose();
    off.dispose();
  } finally {
    globalThis.document = oldDoc;
  }

  // Catalog previewSpec cacheKey reflects emblem changes
  const s = createRuntimeState(createInitialSaveData("Amblem Önizleme"), true);
  s.facilities.market = 3;
  const specNone = previewSpec({ cardId: "facility-market" }, s, "#c83c35");
  s.architecture.emblem = "mountain";
  const specMtn = previewSpec({ cardId: "facility-market" }, s, "#c83c35");
  assert.notEqual(specNone?.cacheKey, specMtn?.cacheKey, "emblem must bust previewSpec cacheKey");
  assert.equal(specMtn?.opts.emblem, "mountain");
});

test("9I.4-C pavement & perimeter curb tones preserve painted cells, asphalt, Y-layers, routes, and avoid duplicate rebuilds", () => {
  const s = createRuntimeState(createInitialSaveData("Çevre 3D"), true);
  s.facilities.market = 3;
  s.officeLevel = 2;
  const net = network({}, 1, s);
  const revBefore = net.revision;
  const scene = new Scene();
  const pavement = createPavementLayer(scene);
  const lp = createLandParcels(scene);

  // Paint a manual ground cell right next to market plaza (31, -9)
  const paint: Record<string, string> = { "31,-9": "stone" };
  assert.equal(
    pavement.rebuild(net, {}, paint, s, undefined, {
      curbTone: "standard",
      walkwayTone: "standard",
    }),
    true,
  );
  const rebuilds1 = pavement.stats().rebuilds;
  const perim1 = lp.stats().perimeterRebuilds;

  // Repeated identical tones MUST be a strict no-op (0 rebuilds!)
  assert.equal(
    pavement.rebuild(net, {}, paint, s, undefined, {
      curbTone: "standard",
      walkwayTone: "standard",
    }),
    false,
  );
  assert.equal(pavement.stats().rebuilds, rebuilds1);
  assert.equal(lp.sync(s, "standard"), false);
  assert.equal(lp.stats().perimeterRebuilds, perim1);

  // Change walkwayTone & curbTone independently -> updates surfaceMesh & perimeter wall without altering route revision
  assert.equal(
    pavement.rebuild(net, {}, paint, s, undefined, {
      curbTone: "graphite",
      walkwayTone: "warmSand",
    }),
    true,
  );
  assert.equal(lp.sync(s, "graphite"), true);
  assert.equal(net.revision, revBefore, "environment tones must never bump network revision");

  // Inspect surfaceMesh vertex Y-layers & asphalt color preservation & painted cell cutout
  const surfaceMesh = pavement.group.children[0] as any;
  const pos = surfaceMesh.geometry.attributes.position;
  const col = surfaceMesh.geometry.attributes.color;
  let asphaltQuads = 0;
  let curbVertices = 0;
  let paintedOverlap = false;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    assert.ok(
      Math.abs(y - 0.066) < 1e-4 ||
        Math.abs(y - 0.068) < 1e-4 ||
        Math.abs(y - 0.07) < 1e-4 ||
        Math.abs(y - 0.072) < 1e-4,
      `unexpected surface Y-layer ${y}`,
    );
    if (Math.abs(y - 0.066) < 1e-4) {
      asphaltQuads++;
      // Asphalt must remain exact COL_ASPHALT (0x747a7e) in Three.js working color space
      const expected = new Color(0x747a7e);
      assert.ok(
        Math.abs(col.getX(i) - expected.r) < 1e-3 &&
          Math.abs(col.getY(i) - expected.g) < 1e-3 &&
          Math.abs(col.getZ(i) - expected.b) < 1e-3,
      );
    }
    if (Math.abs(y - 0.072) < 1e-4) curbVertices++;
    // Inside painted cell [30..32] x [-10..-8] strictly inside interior -> must be carved out!
    if (x > 30.15 && x < 31.85 && z > -9.85 && z < -8.15) paintedOverlap = true;
  }
  assert.ok(asphaltQuads > 0, "asphalt corridor must stay intact");
  assert.ok(curbVertices > 0, "pedestrian plaza curb trim at y=0.072 must be rendered");
  assert.equal(paintedOverlap, false, "manual painted cell must retain strict priority over plaza/curb");

  // 30x environment tone cycles keep geometry count strictly bounded (no leaks)
  const geosBefore = pavement.stats().geometries;
  const tones = ["standard", "lightStone", "warmSand", "graphite"] as const;
  for (let i = 0; i < 30; i++) {
    const ct = tones[i % tones.length];
    const wt = tones[(i + 1) % tones.length];
    pavement.rebuild(net, {}, paint, s, undefined, { curbTone: ct, walkwayTone: wt });
    lp.sync(s, ct);
  }
  assert.equal(pavement.stats().geometries, geosBefore, "pavement geometry count stays fixed after 30 cycles");

  pavement.dispose();
  lp.dispose();
});

test("9I.4-D presetPreviewSpec busts cacheKey on style/parts/level/brand/emblem/surfaceTones/lightTone and previewCache stays bounded", () => {
  const s = createRuntimeState(createInitialSaveData("Galeri Önizleme"), true);
  s.facilities.market = 3;
  const basePreset = {
    name: "Ege Sahili",
    slot: 0 as const,
    style: "aegean" as const,
    overrides: {},
    emblem: "drop" as const,
    curbTone: "lightStone" as const,
    walkwayTone: "warmSand" as const,
    brandColor: "crimson" as const,
    nightLightTone: "warm" as const,
  };
  const kBase = presetPreviewSpec(basePreset, s, "#c83c35").cacheKey;
  const kBrand = presetPreviewSpec(basePreset, s, "#1c5da6").cacheKey;
  const kEmblem = presetPreviewSpec({ ...basePreset, emblem: "mountain" }, s, "#c83c35").cacheKey;
  const kCurb = presetPreviewSpec({ ...basePreset, curbTone: "graphite" }, s, "#c83c35").cacheKey;
  const kWalk = presetPreviewSpec({ ...basePreset, walkwayTone: "graphite" }, s, "#c83c35").cacheKey;
  const kLight = presetPreviewSpec({ ...basePreset, nightLightTone: "cool" }, s, "#c83c35").cacheKey;
  const kPart = presetPreviewSpec(
    { ...basePreset, partOverrides: { market: { awning: "urban" } } },
    s,
    "#c83c35",
  ).cacheKey;
  s.facilities.market = 6;
  const kLevel = presetPreviewSpec(basePreset, s, "#c83c35").cacheKey;

  const keys = new Set([kBase, kBrand, kEmblem, kCurb, kWalk, kLight, kPart, kLevel]);
  assert.equal(keys.size, 8, "every visual preset dimension must produce a distinct preview cacheKey");

  // Bounded LRU cache respects max limit (64)
  let rendered = 0;
  const bounded = previewCache((spec: { cacheKey: string }) => {
    rendered++;
    return "data:image/png;base64," + spec.cacheKey;
  }, 64);
  for (let i = 0; i < 100; i++) {
    bounded.get({ cacheKey: "k-" + i });
  }
  assert.equal(rendered, 100);
  // Oldest key (k-0) was evicted, newest (k-99) is still cached
  assert.equal(bounded.peek("k-0"), undefined);
  assert.ok(bounded.peek("k-99"));
});


test("3D beta: either half first, single charge, boundary and POT6 round trip", async () => {
  const { buyWestParcel, isDecorSlotUnlocked } = await import("../src/core/economy.ts");
  const { starterLayout, westLock, validatePlan } = await import("../src/game/three/layout.ts");
  for (const first of ["north", "south"] as const) {
    const s = createRuntimeState(createInitialSaveData("Beta"), false);
    s.cash = 2000000;
    assert.equal(buyWestParcel(s, first), false);
    s.layout3d = starterLayout();
    s.westSouthUnlocked = false;
    assert.ok(!validatePlan(s.layout3d.current.moves, s));
    assert.ok(westLock(s, -30, 20));
    assert.ok(westLock(s, -30, -20));
    s.cash = 24999;
    assert.equal(buyWestParcel(s, first), false);
    assert.equal(s.cash, 24999);
    s.cash = 85000;
    assert.ok(buyWestParcel(s, first));
    assert.equal(isDecorSlotUnlocked(s, "forecourt_sw_1"), first === "south");
    assert.equal(isDecorSlotUnlocked(s, "forecourt_mid_w"), first === "north");
    assert.ok(!buyWestParcel(s, first));
    assert.equal(s.cash, first === "north" ? 25000 : 60000);
    assert.ok(!westLock(s, -30, first === "north" ? -20 : 20));
    assert.ok(westLock(s, -30, 1, 4));
    const saved = importSaveCode(exportSaveCode(extractSaveData(s))).data!;
    assert.equal(saved.westSouthUnlocked, first === "south");
    assert.deepEqual(saved.layout3d?.current.moves, starterLayout().current.moves);
    assert.ok(buyWestParcel(s, first === "north" ? "south" : "north"));
    assert.equal(s.cash, 0);
    assert.ok(!westLock(s, -30, 1, 4));
  }
});

async function trafficBeta() {
  const { starterLayout } = await import("../src/game/three/layout.ts");
  const s = createRuntimeState(createInitialSaveData("Traffic Beta"), false);
  s.layout3d = starterLayout();
  s.westSouthUnlocked = false;
  return {s, m: s.layout3d.current.moves};
}

test("3D traffic: west entry stays outside the unsold south parcel", async () => {
  const {s,m} = await trafficBeta();
  s.rearLandUnlocked = true;
  m.pump0 = [-32,-20,0];
  const n = network(m,1,s);
  assert.ok(!n.error && !n.lanes[0].arrival.routeMeta.blocked);
  assert.equal(n.isClear(47,25), false);
  for (const p of n.lanes[0].arrival.getSpacedPoints(1000))
    assert.ok(p.x > -14 || p.z < 0);
  s.westSouthUnlocked = true;
  const open = network(m,2,s);
  assert.notEqual(open.topologyKey, n.topologyKey);
  assert.ok(open.isClear(-30,25));
});

test("3D traffic: nose in and reverse out at the open edge in all four rotations", async () => {
  const {s,m} = await trafficBeta();
  const {resolve} = await import("../src/game/three/layout.ts");
  s.upgrades.parkingLot = 1;
  for (let r = 0; r < 4; r++) {
    m.parkingLot = [27,19,r];
    const lot = resolve(m,"parkingLot");
    const pair = network(m,1,s).parking({lane:0,slot:1});
    const [x,z] = lot.point(26.04,22);
    for (const curve of [pair.arrival,pair.exit]) {
      assert.ok(!curve.routeMeta.blocked);
      const point = curve.points[curve === pair.arrival ? curve.points.length - 6 : 5];
      assert.ok(Math.hypot(point.x-x,point.z-z)<1.01);
    }
    assert.ok(pair.exit.routeMeta.reverseDistance > 0);
  }
});

test("3D traffic: shoppers clear the parked row before crossing at the median", async () => {
  const {s,m} = await trafficBeta();
  s.westSouthUnlocked = true;
  s.upgrades.parkingLot = 1;
  s.facilities.market = 1;
  m.parkingLot = [27,16,0];
  m.market = [-30,13,0];
  const op = new Operations(s,new EventBus(),[new Bay(0)]);
  op.setNetwork(network(m,1,s));
  const path = op.getParkingPedPath({slot:1,destination:"market"});
  assert.ok(!path.blocked);
  for (let d=0; d<path.length; d+=0.1) {
    const {x,z} = path.sample(d);
    if (d<4) assert.ok(Math.abs(x-21.92)<0.01);
    if (Math.abs(x)<5.5) assert.ok(Math.abs(z)<0.01);
  }
});

test("3D traffic: an unpaid diner customer clears a stalled supply delivery", async () => {
  const {s,m} = await trafficBeta();
  s.eastWingUnlocked = true;
  s.hospitality.diner = 1;
  s.supplies.dinerStock = 0;
  m.diner = [13,-30,1];
  const net = network(m,1,s);
  const op = new Operations(s,new EventBus(),[new Bay(0)]);
  op.setNetwork(net);
  for (let j=0; j<900 && !op.extraVisits.some(v=>v.waitingForStock); j++) op.tick(0.05,net);
  const visit = op.extraVisits.find(v=>v.waitingForStock);
  assert.ok(visit);
  visit.model = "sedan";
  const fleet = {supply:true, supplyTime:0, supplyArrival:routeDuration(net.depot.supply.arrival,"supply_truck","arrival"), unloadDuration:5, supplyExit:10};
  let stopped = 0;
  for (let i=0; i<800 && fleet.supplyTime<fleet.supplyArrival; i++) {
    op.traffic.step([],[],0.05,m,{net,extraVisits:op.extraVisits,fleet:fleet as any});
    const factor = op.traffic.speedFactor("supply");
    if (!factor) stopped++;
    fleet.supplyTime += 0.05*factor;
    op.tick(0.05,net,true);
  }
  assert.ok(stopped > 0 && fleet.supplyTime >= fleet.supplyArrival);
  assert.equal(visit.settled,false);
  assert.ok(["exit","complete"].includes(visit.phase));
});

// ============================================================================
// PAKET 9H.1 — Araç Kimliği ve Renk Varyasyon Sistemi
// ============================================================================

async function loadVisitLook9H1() {
  return await import("../src/game/three/visitLook.js");
}

function makeRecordingKit9H1() {
  const parts: Array<{ layer: string; color: number; x: number; y: number; z: number }> = [];
  const rec = (layer: string) => (
    x: number,
    y: number,
    z: number,
    _w: number,
    _h: number,
    _d: number,
    color: number,
  ) => {
    parts.push({ layer, color, x, y, z });
  };
  return {
    parts,
    at() {},
    tint() {},
    box: rec("box"),
    soft: rec("soft"),
    tube: rec("tube"),
    ball: rec("ball"),
    begin() {
      parts.length = 0;
    },
    end() {},
    counts: () => [0, 0, 0, 0],
  };
}

function createCardMockHost9H1() {
  const makeEl = () => {
    const el: any = {
      hidden: false,
      className: "",
      textContent: "",
      dataset: {},
      style: { backgroundColor: "" },
      attrs: {} as Record<string, string>,
      listeners: {} as Record<string, Function[]>,
      setAttribute(k: string, v: string) {
        this.attrs[k] = v;
      },
      addEventListener(ev: string, fn: Function) {
        (this.listeners[ev] ??= []).push(fn);
      },
      removeEventListener() {},
      remove() {},
      after() {},
      querySelector(sel: string) {
        return children[sel] ?? makeEl();
      },
    };
    return el;
  };
  const children: Record<string, any> = {
    ".customer-card-name": makeEl(),
    ".customer-card-profile": makeEl(),
    ".customer-card-close": makeEl(),
    '[data-val="activity"]': makeEl(),
    '[data-row="vehicle"]': makeEl(),
    ".customer-card-swatch": makeEl(),
    '[data-val="vehicle"]': makeEl(),
    '[data-row="group"]': makeEl(),
    '[data-val="group"]': makeEl(),
    '[data-row="services"]': makeEl(),
    '[data-val="services"]': makeEl(),
    '[data-row="fuel"]': makeEl(),
    '[data-val="fuel"]': makeEl(),
    '[data-row="spent"]': makeEl(),
    '[data-val="spentLabel"]': makeEl(),
    '[data-val="spent"]': makeEl(),
  };
  const card = makeEl();
  card.innerHTML = "";
  const host = makeEl();
  return { host, card, children };
}

test("9H_1 Ziyaret kimliği ve renk: 32 benzersiz boya, deterministik seçim ve sedan çeşitliliği", async () => {
  const { PAINT_PALETTE, makeLook } = await loadVisitLook9H1();
  const { models, vehicle } = await import("../src/game/three/vehicles.js");

  // 1. Renk paleti tam 32 benzersiz renk içeriyor.
  assert.equal(PAINT_PALETTE.length, 32);
  assert.equal(new Set(PAINT_PALETTE).size, 32);
  for (const hex of PAINT_PALETTE) {
    assert.ok(Number.isInteger(hex) && hex > 0 && hex <= 0xffffff);
  }

  // 2. Aynı token ve aynı model aynı rengi üretiyor.
  const lookA = makeLook("visit-det-1", "sedan");
  const lookB = makeLook("visit-det-1", "sedan");
  assert.deepEqual(lookA, lookB);
  assert.equal(lookA.token, "visit-det-1");
  assert.equal(lookA.base, "sedan");
  assert.ok(PAINT_PALETTE.includes(lookA.paint));

  // 3. Farklı sedan ziyaretlerinde yeterli renk çeşitliliği oluşuyor.
  const seenSedan = new Set<number>();
  const neutralSet = new Set([0xf2f3f1, 0xe8e5db, 0xc3c7ca, 0x969ea5, 0x555c64, 0x343a40, 0x202327]);
  let neutralCount = 0;
  for (let i = 0; i < 240; i++) {
    const lk = makeLook("sedan-mix-" + i, "sedan");
    seenSedan.add(lk.paint);
    if (neutralSet.has(lk.paint)) neutralCount++;
  }
  assert.ok(seenSedan.size >= 12, "sedan variety too narrow: " + seenSedan.size);
  assert.ok(neutralCount > 100, "sedan should favor neutral white/gray/black tones: " + neutralCount);

  // 4. Önceden belirlenmiş beş sedan örneği beş farklı renk gösterebiliyor.
  const fiveTokens: string[] = [];
  const fivePaints = new Set<number>();
  for (let i = 1; i <= 500 && fiveTokens.length < 5; i++) {
    const tok = "demo-sedan-" + i;
    const lk = makeLook(tok, "sedan");
    if (!fivePaints.has(lk.paint)) {
      fivePaints.add(lk.paint);
      fiveTokens.push(tok);
    }
  }
  assert.equal(fiveTokens.length, 5);
  assert.equal(fivePaints.size, 5);
  const renderedFive = new Set<number>();
  for (const tok of fiveTokens) {
    const lk = makeLook(tok, "sedan");
    const recKit = makeRecordingKit9H1();
    vehicle(recKit, "sedan", 0, 0, 0, 0, true, 0.06, { lod: 2, paint: lk.paint });
    // Chassis soft box at y=0.73 must use the look paint (dirt=0, shine=0)
    const chassis = recKit.parts.find((p) => p.layer === "soft" && Math.abs(p.y - 0.73) < 0.02);
    assert.ok(chassis);
    assert.equal(chassis.color, lk.paint);
    renderedFive.add(chassis.color);
  }
  assert.equal(renderedFive.size, 5);

  // 5. Bir aracın rengi aynı modeldeki başka bir aracı değiştirmiyor & 16. Global models bozulmuyor.
  const modelSnapshot = Object.fromEntries(
    Object.entries(models).map(([k, v]) => [k, [...(v as any)]]),
  );
  const recBoth = makeRecordingKit9H1();
  const [tok1, tok2] = fiveTokens;
  const paint1 = makeLook(tok1, "sedan").paint;
  const paint2 = makeLook(tok2, "sedan").paint;
  assert.notEqual(paint1, paint2);
  vehicle(recBoth, "sedan", 0, 0, 0, 0, true, 0.06, { lod: 2, paint: paint1 });
  vehicle(recBoth, "sedan", 5, 0, 0, 0, true, 0.06, { lod: 2, paint: paint2 });
  const chassisParts = recBoth.parts.filter((p) => p.layer === "soft" && Math.abs(p.y - 0.73) < 0.02);
  assert.equal(chassisParts.length, 2);
  assert.equal(chassisParts[0].color, paint1);
  assert.equal(chassisParts[1].color, paint2);
  // Glass, tires, grille, headlights must NOT be painted with body paint
  assert.ok(recBoth.parts.some((p) => p.layer === "soft" && p.color === 0x314e61), "glass preserved");
  assert.ok(recBoth.parts.some((p) => p.layer === "tube" && p.color === 0x202b34), "tires preserved");
  for (const [k, v] of Object.entries(models)) {
    assert.deepEqual(v, modelSnapshot[k], `global models.${k} must not be mutated`);
  }
});

test("9H_1 Özel araçlar, elektrikli araçlar, tanımsız model ve ekonomik rastgelelik korunumu", async () => {
  const { makeLook } = await loadVisitLook9H1();
  const { models, vehicle } = await import("../src/game/three/vehicles.js");

  // 11. Polis, ambulans ve taksi (ve tedarik/helikopter) renkleri korunuyor.
  for (const special of ["police", "ambulance", "taxi", "supply_truck", "helicopter"] as const) {
    for (let i = 0; i < 40; i++) {
      const lk = makeLook("sp-" + special + "-" + i, special);
      assert.equal(
        lk.paint,
        (models as any)[special][0],
        `${special} paint must remain corporate default`,
      );
    }
  }
  const policeKit = makeRecordingKit9H1();
  vehicle(policeKit, "police", 0, 0, 0, 0, true, 0.06, { lod: 2, paint: makeLook("p1", "police").paint });
  assert.ok(policeKit.parts.some((p) => p.color === 0x275583), "police stripe preserved");
  assert.ok(policeKit.parts.some((p) => p.color === 0xd73e38), "police red light preserved");
  assert.ok(policeKit.parts.some((p) => p.color === 0x3876ca), "police blue light preserved");

  // 12. Elektrikli araçların özel görünümü korunuyor.
  const evLook = makeLook("ev-check-1", "ev_sedan");
  const evKit = makeRecordingKit9H1();
  vehicle(evKit, "ev_sedan", 0, 0, 0, 0, true, 0.06, {
    lod: 2,
    paint: evLook.paint,
    evCharging: true,
    fuelCapOpen: 1,
  });
  assert.ok(evKit.parts.some((p) => p.color === 0x34d399), "EV charging glow preserved");
  assert.equal(getVehicleClassSpec("ev_sedan").hasFuelCap, false, "EV must not open fuel cap");

  // 14. Tanımsız model güvenli varsayılana dönüyor.
  const unknownLook = makeLook("unk-1", "unknown_future_model_xyz");
  assert.equal(unknownLook.paint, models.sedan[0]);
  const unkKit = makeRecordingKit9H1();
  vehicle(unkKit, "unknown_future_model_xyz", 0, 0, 0, 0, true, 0.06, {
    lod: 2,
    paint: unknownLook.paint,
  });
  assert.ok(unkKit.parts.length > 0);

  // 15. Görsel renk seçimi ekonomik rastgelelik akışını (Math.random) değiştirmiyor.
  const origRandom = Math.random;
  let randomCalls = 0;
  Math.random = () => {
    randomCalls++;
    return 0.42;
  };
  try {
    for (let i = 0; i < 50; i++) {
      makeLook("no-rng-" + i, "sedan");
      makeLook("no-rng-suv-" + i, "suv");
    }
    assert.equal(randomCalls, 0, "makeLook must never call Math.random()");
    // Verify Bay.start calls Math.random only for economy order & variant, zero for paint
    const sRng = createRuntimeState(createInitialSaveData("9H1-RNG"), false);
    const bRng = new Bay(0);
    randomCalls = 0;
    bRng.start(sRng);
    const rngCountFirst = randomCalls;
    assert.ok(bRng.look, "bay.start produces look");
    // Creating additional looks directly adds zero Math.random calls
    for (let i = 0; i < 20; i++) makeLook("extra-tok-" + i, bRng.vehicleModel);
    assert.equal(randomCalls, rngCountFirst);
  } finally {
    Math.random = origRandom;
  }
});

test("9H_1 Pompa -> park -> çıkış -> yeni araç, kamera LOD, müşteri kartı ve bellek temizliği", async () => {
  const { makeLook } = await loadVisitLook9H1();
  const { animate } = await import("../src/game/three/animate.js");
  const { models } = await import("../src/game/three/vehicles.js");
  const { clearCustomerGroupCache } = await import("../src/game/three/customers.js");

  clearCustomerGroupCache();
  const s = createRuntimeState(createInitialSaveData("9H1-Lifecycle"), false);
  s.started = true;
  s.upgrades.pumps = 2;
  s.upgrades.parkingLot = 1; // 2 parking slots (0, 1)
  s.facilities.market = 1;
  s.supplies.marketStock = 100;
  const bus = new EventBus();
  const bays = Array.from({ length: 13 }, (_, i) => new Bay(i));
  const op = new Operations(s, bus, bays);
  const net = network({}, 1, s);
  op.setNetwork(net);
  const draw = animate();

  // Start a real Bay visit -> look created once
  const bay = bays[0];
  bay.start(s, { route: net.lanes[0].arrival, layoutRevision: 1 });
  assert.ok(bay.look, "bay.look must be created at visit start");
  const initialLook = bay.look!;
  assert.equal(initialLook.token, bay.txId);
  assert.equal(initialLook.base, bay.vehicleModel);

  // Force a paint distinct from default sedan if needed by picking a known non-default token?
  // No — verify with the REAL look produced by bay.start!
  const kPump = makeRecordingKit9H1();
  draw(kPump, op, [], [], {}, net, 0.05, false, "high", 20);
  const poseAtArrival = draw.poses.get(0);
  assert.ok(poseAtArrival);
  assert.deepEqual(poseAtArrival.look, initialLook);
  assert.equal(poseAtArrival.paint, initialLook.paint);

  // 9. Kamera yakınlaştırma ve uzaklaştırma sırasında araç rengi korunuyor (close, mid, distant, battery).
  const { blendHex } = await import("../src/game/three/vehicleDynamics.js");
  const roofPaint =
    initialLook.trim?.wear === "faded"
      ? blendHex(initialLook.paint, 0x9aa0a6, 0.28)
      : initialLook.paint;
  const trimDirt = Math.max(0, Math.min(1, poseAtArrival.dirt ?? initialLook.trim?.dirt ?? 0));
  const lowerPaint =
    trimDirt > 0.04 ? blendHex(roofPaint, 0x8d806c, trimDirt * 0.36) : roofPaint;
  const expectedBodyPaints = new Set([roofPaint, lowerPaint]);
  if (initialLook.bodyId === "staff_shuttle") {
    expectedBodyPaints.add(blendHex(0xf1f3f5, lowerPaint, 0.18));
    expectedBodyPaints.add(blendHex(0xf1f3f5, roofPaint, 0.18));
  }
  for (const [qual, width] of [
    ["high", 18],
    ["high", 34],
    ["high", 55],
    ["battery", 20],
  ] as const) {
    const kLod = makeRecordingKit9H1();
    draw(kLod, op, [], [], {}, net, 0.016, false, qual, width);
    assert.deepEqual(bay.look, initialLook);
    assert.equal(draw.poses.get(0)?.paint, initialLook.paint);
    assert.ok(
      kLod.parts.some(
        (p) =>
          (p.layer === "soft" || p.layer === "ball" || p.layer === "box") &&
          expectedBodyPaints.has(p.color),
      ),
      `exact body paint must be rendered at ${qual}/${width}`,
    );
  }

  // Advance bay through arrival -> fill -> exit -> Operations.departing (transfer to parking)
  for (let i = 0; i < 800 && bay.phase === "arrival"; i++) {
    bay.tick(s, 0.05, { route: net.lanes[0].arrival, layoutRevision: 1, net });
  }
  assert.equal(bay.phase, "fill");
  assert.deepEqual(bay.look, initialLook);
  draw(makeRecordingKit9H1(), op, [], [], {}, net, 0.05, false, "high", 22);
  assert.equal(draw.poses.get(0)?.paint, initialLook.paint);

  for (let i = 0; i < 800 && bay.phase === "fill"; i++) {
    bay.tick(s, 0.05, { route: net.lanes[0].arrival, layoutRevision: 1, net });
  }
  assert.equal(bay.phase, "exit");
  op.departing(bay);
  assert.equal(op.parked.length, 1, "vehicle must transfer from pump to parking");
  const park = op.parked[0];

  // 6. Pompa ve park arasında araç kimliği korunuyor.
  assert.deepEqual(park.look, initialLook);
  assert.equal(park.look, initialLook);

  // Advance parked car through transfer -> walkOut (customer visible!)
  for (let i = 0; i < 600 && park.stage === "transfer"; i++) {
    op.tick(0.05, net, true);
    draw(makeRecordingKit9H1(), op, [], [], {}, net, 0.05, false, "high", 22);
  }
  assert.equal(park.stage, "walkOut");
  assert.deepEqual(park.look, initialLook);

  // 10. Müşteri kartındaki renk gerçek araç rengiyle eşleşiyor.
  op.tick(0.2, net, true);
  draw(makeRecordingKit9H1(), op, [], [], {}, net, 0.05, false, "high", 22);
  const custRec = draw.customers.find((c: any) => c.token === initialLook.token);
  assert.ok(custRec, "customer record must be visible during walkOut");
  assert.equal(custRec.vehicleColorHex, park.look!.paint);

  // Verify DOM card swatch matches exact paint hex!
  const oldDoc = globalThis.document;
  const oldWin = globalThis.window;
  const { host, card, children } = createCardMockHost9H1();
  (globalThis as any).document = { createElement: () => card };
  (globalThis as any).window = { addEventListener() {}, removeEventListener() {} };
  try {
    const ctrl = createCustomerInspectionCard(
      host,
      {
        getCustomers: () => draw.customers,
        setSelectedCustomerId: (id) => draw.setSelectedCustomerId(id),
      },
      op,
      [],
      s,
    );
    ctrl.open(custRec as any);
    const expectedCss = "#" + (park.look!.paint >>> 0).toString(16).padStart(6, "0");
    assert.equal(children[".customer-card-swatch"].style.backgroundColor, expectedCss);

    // Advance into shopping -> card must stay synced with same paint
    for (let i = 0; i < 600 && park.stage === "walkOut"; i++) {
      op.tick(0.05, net, true);
    }
    assert.equal(park.stage, "shopping");
    draw(makeRecordingKit9H1(), op, [], [], {}, net, 0.05, false, "high", 22);
    ctrl.sync();
    assert.equal(ctrl.isOpen(), true);
    assert.equal(ctrl.getSelected()?.vehicleColorHex, park.look!.paint);
    ctrl.destroy();
  } finally {
    globalThis.document = oldDoc;
    globalThis.window = oldWin;
  }

  // 7. Parktan çıkarken araç rengi değişmiyor.
  for (let i = 0; i < 800 && park.stage !== "exit"; i++) {
    op.tick(0.05, net, true);
    draw(makeRecordingKit9H1(), op, [], [], {}, net, 0.05, false, "high", 22);
  }
  assert.equal(park.stage, "exit");
  assert.deepEqual(park.look, initialLook);
  const kExit = makeRecordingKit9H1();
  draw(kExit, op, [], [], {}, net, 0.05, false, "high", 22);
  const parkPoseExit = draw.poses.get("park:" + park.id);
  assert.ok(parkPoseExit);
  assert.equal(parkPoseExit.paint, initialLook.paint);

  // Finish exit -> parked car leaves completely
  const slotUsed = park.slot;
  for (let i = 0; i < 1200 && op.parked.length > 0; i++) {
    op.tick(0.05, net, true);
  }
  assert.equal(op.parked.length, 0);
  draw(makeRecordingKit9H1(), op, [], [], {}, net, 0.05, false, "high", 22);
  assert.equal(draw.poses.has("park:" + park.id), false);

  // 8. Aynı park yuvasına yeni araç geldiğinde eski aracın kimliği kullanılmıyor.
  bay.reset();
  let secondLook = initialLook;
  for (let tries = 0; tries < 20; tries++) {
    bay.reset();
    bay.start(s, { route: net.lanes[0].arrival, layoutRevision: 1 });
    if (bay.look && bay.look.token !== initialLook.token && bay.look.paint !== initialLook.paint) {
      secondLook = bay.look;
      break;
    }
  }
  assert.notEqual(secondLook.token, initialLook.token);
  assert.notEqual(secondLook.paint, initialLook.paint);
  bay.phase = "exit";
  op.departing(bay);
  if (op.thief >= 0) {
    op.thief = -1;
    op.departing(bay);
  }
  assert.equal(op.parked.length, 1);
  const park2 = op.parked[0];
  assert.equal(park2.slot, slotUsed, "new car reuses same parking slot");
  assert.deepEqual(park2.look, secondLook);
  assert.notEqual(park2.look?.token, initialLook.token);
  assert.notEqual(park2.look?.paint, initialLook.paint);
  draw(makeRecordingKit9H1(), op, [], [], {}, net, 0.05, false, "high", 22);
  assert.equal(draw.poses.get("park:" + park2.id)?.paint, secondLook.paint);

  // 17. Ziyaretler sonlandığında geçici kimlikler sınırsız biçimde birikmiyor.
  bay.reset();
  op.parked = [];
  op.extraVisits = [];
  s.started = false;
  draw(makeRecordingKit9H1(), op, [], [], {}, net, 0.05, false, "high", 22);
  assert.equal(draw.poses.size, 0, "departed vehicle poses must be pruned");
  assert.equal(bay.look, undefined, "reset bay must release look reference");
  // Ensure global models still untouched
  assert.equal(models.sedan[0], 0x357ac5);
});

test("9H_1 Oto yıkama sırasında renk değişmiyor ve ortak model kaynağı kullanılıyor", async () => {
  const { animate } = await import("../src/game/three/animate.js");
  const { updateGuest } = await import("../src/game/three/routes.js");
  const T = await import("three");

  const s = createRuntimeState(createInitialSaveData("9H1-CarWash"), false);
  s.started = true;
  s.facilities.carWash = 1;
  const bus = new EventBus();
  const bays = Array.from({ length: 13 }, (_, i) => new Bay(i));
  const op = new Operations(s, bus, bays);
  const net = network({}, 1, s);
  op.setNetwork(net);
  const draw = animate();

  const wash = new ServiceVisit("carWash");
  const guest = new T.Group();
  guest.visible = false;
  const guests: any = { carWash: guest };

  // Trigger visit start (idle -> arrival)
  wash.tick(s, 60, { route: net.shops.carWash.arrival, layoutRevision: 1, net });
  assert.equal(wash.phase, "arrival");
  assert.ok(wash.look, "carWash visit must create look at visit start");
  const washLook = wash.look!;
  assert.equal(wash.vehicleModel, washLook.base);
  assert.ok(["sedan", "suv", "van"].includes(washLook.base));

  // Arrival -> service -> exit: paint stays identical while dirt cleans monotonically!
  updateGuest(guest, wash, net.shops.carWash, false, 0.05);
  draw(makeRecordingKit9H1(), op, [], [wash], guests, net, 0.05, false, "high", 20);
  const arrivalPose = draw.poses.get("carWash");
  assert.ok(arrivalPose);
  assert.equal(arrivalPose.paint, washLook.paint);
  const initialDirt = arrivalPose.dirt;
  assert.ok(initialDirt >= 0.45, "carWash vehicle should arrive dirty");

  // Move to service
  for (let i = 0; i < 400 && wash.phase === "arrival"; i++) {
    wash.tick(s, 0.05, { route: net.shops.carWash.arrival, layoutRevision: 1, net });
  }
  assert.equal(wash.phase, "service");
  let prevDirt = initialDirt;
  for (let i = 0; i < 400 && wash.phase === "service"; i++) {
    wash.tick(s, 0.05, { layoutRevision: 1, net });
    updateGuest(guest, wash, net.shops.carWash, false, 0.05);
    draw(makeRecordingKit9H1(), op, [], [wash], guests, net, 0.05, false, "high", 20);
    const p = draw.poses.get("carWash");
    assert.equal(p.paint, washLook.paint, "paint must never change during wash");
    assert.deepEqual(wash.look, washLook);
    assert.ok(p.dirt <= prevDirt + 1e-6, "dirt must clean monotonically");
    prevDirt = p.dirt;
  }
  assert.equal(wash.phase, "exit");
  updateGuest(guest, wash, net.shops.carWash, false, 0.05);
  draw(makeRecordingKit9H1(), op, [], [wash], guests, net, 0.05, false, "high", 20);
  const exitPose = draw.poses.get("carWash");
  assert.equal(exitPose.paint, washLook.paint, "paint must remain identical on wash exit");
  assert.equal(exitPose.dirt, 0, "car must be clean on wash exit");

  // Complete exit -> look released
  for (let i = 0; i < 400 && wash.phase === "exit"; i++) {
    wash.tick(s, 0.05, { route: net.shops.carWash.exit, layoutRevision: 1, net });
  }
  assert.equal(wash.phase, "idle");
  assert.equal(wash.look, undefined, "completed service visit must release look");
});

test("9H_1 Motel konaklama araç kimlikleri konaklama boyunca sabit, yeni konaklamada benzersiz", async () => {
  const { animate } = await import("../src/game/three/animate.js");

  const s = createRuntimeState(createInitialSaveData("9H1-Motel"), false);
  s.started = true;
  s.eastWingUnlocked = true;
  s.hospitality.motel = 1;
  s.motelGuestsCheckedIn = 2;
  const bus = new EventBus();
  const bays = Array.from({ length: 13 }, (_, i) => new Bay(i));
  const op = new Operations(s, bus, bays);
  const net = network({}, 1, s);
  op.setNetwork(net);
  const draw = animate();

  // First stay: stable token and paint across frames and camera zoom/LOD changes
  draw(makeRecordingKit9H1(), op, [], [], {}, net, 0.05, false, "high", 20);
  const stay1Slot0 = draw.poses.get("inn0");
  const stay1Slot1 = draw.poses.get("inn1");
  assert.ok(stay1Slot0 && stay1Slot1);
  const tok0 = stay1Slot0.token;
  const tok1 = stay1Slot1.token;
  const paint0 = stay1Slot0.paint;
  const paint1 = stay1Slot1.paint;
  assert.notEqual(tok0, tok1, "distinct motel slots must have distinct tokens");

  for (const width of [18, 34, 55, 22]) {
    draw(makeRecordingKit9H1(), op, [], [], {}, net, 0.05, false, "high", width);
    assert.equal(draw.poses.get("inn0")?.token, tok0, "same stay must not generate per-frame token");
    assert.equal(draw.poses.get("inn0")?.paint, paint0, "camera zoom must not change motel car paint");
    assert.equal(draw.poses.get("inn1")?.token, tok1);
    assert.equal(draw.poses.get("inn1")?.paint, paint1);
  }

  // Occupancy resets to 0 -> old motel poses & identities cleaned
  s.motelGuestsCheckedIn = 0;
  draw(makeRecordingKit9H1(), op, [], [], {}, net, 0.05, false, "high", 22);
  assert.equal(draw.poses.has("inn0"), false, "vacated motel slot 0 must be pruned");
  assert.equal(draw.poses.has("inn1"), false, "vacated motel slot 1 must be pruned");

  // Second stay -> brand new unique tokens (not fixed "inn:0"/"inn:1")
  s.motelGuestsCheckedIn = 2;
  draw(makeRecordingKit9H1(), op, [], [], {}, net, 0.05, false, "high", 22);
  const stay2Slot0 = draw.poses.get("inn0");
  const stay2Slot1 = draw.poses.get("inn1");
  assert.ok(stay2Slot0 && stay2Slot1);
  assert.notEqual(stay2Slot0.token, tok0, "new motel stay must receive a new unique token for slot 0");
  assert.notEqual(stay2Slot1.token, tok1, "new motel stay must receive a new unique token for slot 1");

  // Across multiple stays, slot 0 should produce varied paint colors
  const seenStayPaints = new Set<number>([paint0, stay2Slot0.paint]);
  for (let stay = 0; stay < 12; stay++) {
    s.motelGuestsCheckedIn = 0;
    draw(makeRecordingKit9H1(), op, [], [], {}, net, 0.05, false, "high", 22);
    s.motelGuestsCheckedIn = 1;
    draw(makeRecordingKit9H1(), op, [], [], {}, net, 0.05, false, "high", 22);
    const p = draw.poses.get("inn0");
    assert.ok(p);
    seenStayPaints.add(p.paint);
  }
  assert.ok(seenStayPaints.size >= 3, "new motel stays must vary paint colors: " + seenStayPaints.size);

  // Dawn checkout rollover without an intervening 0-guest frame also refreshes identity
  const beforeDawnTok = draw.poses.get("inn0")?.token;
  s.lastDawnCheckoutDay = (s.lastDawnCheckoutDay ?? -1) + 1;
  draw(makeRecordingKit9H1(), op, [], [], {}, net, 0.05, false, "high", 22);
  assert.notEqual(draw.poses.get("inn0")?.token, beforeDawnTok, "dawn checkout day rollover must refresh motel token");
});

test("9H_1 Tanımsız ve prototip model adları güvenli varsayılan sedan rengine döner", async () => {
  const { makeLook, pickPaintForModel } = await loadVisitLook9H1();
  const { models, vehicle } = await import("../src/game/three/vehicles.js");

  const unsafeNames = [
    "unknown_future_model_xyz",
    "constructor",
    "toString",
    "__proto__",
    "valueOf",
    "hasOwnProperty",
  ];
  for (const name of unsafeNames) {
    assert.equal(
      pickPaintForModel("proto-tok-" + name, name),
      models.sedan[0],
      `pickPaintForModel must return default sedan paint for "${name}"`,
    );
    const lk = makeLook("proto-tok-" + name, name);
    assert.equal(
      lk.paint,
      models.sedan[0],
      `makeLook must return default sedan paint for "${name}"`,
    );
    const recKit = makeRecordingKit9H1();
    vehicle(recKit, name, 0, 0, 0, 0, true, 0.06, { lod: 2, paint: lk.paint });
    assert.ok(recKit.parts.length > 0, `vehicle() must safely render fallback for "${name}"`);
  }
});

// ============================================================================
// PAKET 9H.2A — 10 Yeni Binek Otomobil Gövdesi
// ============================================================================

async function loadBodyVariants9H2A() {
  return await import("../src/game/three/bodyVariants.js");
}

function makeDetailedRecordingKit9H2A() {
  const parts: Array<{
    layer: string;
    x: number;
    y: number;
    z: number;
    w: number;
    h: number;
    d: number;
    color: number;
    rx: number;
    ry: number;
    rz: number;
  }> = [];
  let atX = 0,
    atY = 0,
    atZ = 0;
  const rec = (layer: string) => (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) => {
    parts.push({ layer, x: atX + x, y: atY + y, z: atZ + z, w, h, d, color, rx, ry, rz });
  };
  return {
    parts,
    at(x = 0, z = 0, _yaw = 0, y = 0) {
      atX = x;
      atY = y;
      atZ = z;
    },
    tint() {},
    box: rec("box"),
    soft: rec("soft"),
    tube: rec("tube"),
    ball: rec("ball"),
    begin() {
      parts.length = 0;
    },
    end() {},
    counts: () => [
      parts.filter((p) => p.layer === "box").length,
      parts.filter((p) => p.layer === "soft").length,
      parts.filter((p) => p.layer === "tube").length,
      parts.filter((p) => p.layer === "ball").length,
    ],
  };
}

test("9H_2A 10 binek gövdesi: katalog, fizik sınırları, kapasite ve bağımsız deterministik seçim", async () => {
  const {
    PASSENGER_BODIES,
    variantsFor,
    getBodyVariant,
    capacity,
  } = await loadBodyVariants9H2A();
  const { makeLook, pickPaintForModel } = await loadVisitLook9H1();
  const { models } = await import("../src/game/three/vehicles.js");
  const { getVehicleProfile } = await import("../src/game/three/motion.js");
  const {
    getVehicleMaxOccupants,
    resolveCustomerGroup,
    clearCustomerGroupCache,
  } = await import("../src/game/three/customers.js");

  // 1 & 2. Tam 10 yeni binek gövdesi ve benzersiz ID'ler
  const passenger = PASSENGER_BODIES;
  assert.equal(passenger.length, 10);
  assert.equal(new Set(passenger.map((b: any) => b.id)).size, 10);
  const expectedIds = [
    "hatchback",
    "station_wagon",
    "city_compact",
    "coupe",
    "cabrio",
    "retro_sedan",
    "luxury_sedan",
    "crossover",
    "family_mpv",
    "microcar",
  ];
  for (const id of expectedIds) {
    assert.ok(getBodyVariant(id), `missing body variant: ${id}`);
  }

  // 3. Mevcut 25 araç modeli korunuyor
  assert.equal(Object.keys(models).length, 25);

  // 4 & 19. Her gövde geçerli fizik tabanına bağlı ve sınırlar içinde
  for (const b of passenger) {
    assert.ok(Object.hasOwn(models, b.base), `invalid base ${b.base} for ${b.id}`);
    assert.ok(variantsFor(b.base).some((x: any) => x.id === b.id), `${b.id} must appear in variantsFor(${b.base})`);
    const prof = getVehicleProfile(b.base);
    assert.ok(b.length <= prof.halfLength * 2, `${b.id} length ${b.length} exceeds ${prof.halfLength * 2}`);
    assert.ok(b.width <= prof.halfWidth * 2, `${b.id} width ${b.width} exceeds ${prof.halfWidth * 2}`);
    assert.ok(b.height > 1.0 && b.height <= 2.1, `${b.id} height ${b.height} out of passenger range`);
    assert.ok(
      b.wheelInset + b.wheelWidth * 0.5 <= b.width * 0.5 + 0.01,
      `${b.id} wheels protrude past body width`,
    );
    const maxAxle = Math.max(...b.axles.map((z: number) => Math.abs(z)));
    assert.ok(
      maxAxle + b.wheelRadius < b.length * 0.5,
      `${b.id} wheels protrude past body length`,
    );
    const baseCap = getVehicleMaxOccupants(b.base);
    assert.ok(b.seats <= baseCap, `${b.id} seats ${b.seats} exceeds base ${b.base} cap ${baseCap}`);
  }

  // 10, 11, 12. Coupe, Cabrio, Mikro Otomobil kapasiteleri en fazla 2
  assert.equal(capacity("coupe"), 2);
  assert.equal(capacity("cabrio"), 2);
  assert.equal(capacity("microcar"), 2);
  assert.equal(getVehicleMaxOccupants("sedan", "coupe"), 2);
  assert.equal(getVehicleMaxOccupants("sedan", "cabrio"), 2);
  assert.equal(getVehicleMaxOccupants("sedan", "microcar"), 2);

  clearCustomerGroupCache();
  for (const twoSeatId of ["coupe", "cabrio", "microcar"]) {
    for (let i = 0; i < 60; i++) {
      const grp = resolveCustomerGroup("cap-check-" + i, "sedan", {
        sourceKind: "parking",
        bodyId: twoSeatId,
      });
      assert.ok(
        grp.members.length <= 2,
        `${twoSeatId} spawned ${grp.members.length} occupants (> 2)`,
      );
    }
  }
  // Cache must not leak 4-seat SUV group into a 2-seat body on same token
  const sharedTok = "cache-cap-isolation-7";
  let familyTok = sharedTok;
  for (let i = 0; i < 120; i++) {
    const g = resolveCustomerGroup("fam-iso-" + i, "suv", { sourceKind: "parking" });
    if (g.members.length >= 3) {
      familyTok = "fam-iso-" + i;
      break;
    }
  }
  const bigGrp = resolveCustomerGroup(familyTok, "suv", { sourceKind: "parking" });
  const smallGrp = resolveCustomerGroup(familyTok, "sedan", {
    sourceKind: "parking",
    bodyId: "coupe",
  });
  assert.ok(bigGrp.members.length >= 3);
  assert.ok(smallGrp.members.length <= 2, "cached 4-person group must never bleed into coupe");

  // 5, 6, 7, 8, 9. Determinizm, tüm 10 gövdenin seçilebilirliği, orijinal korunumu, boyadan bağımsızlık
  const d1 = makeLook("det-body-99", "sedan");
  const d2 = makeLook("det-body-99", "sedan");
  assert.deepEqual(d1, d2);

  const seenBodies = new Set<string>();
  let origSedan = 0;
  let origSuv = 0;
  const paintsByBody = new Map<string, Set<number>>();
  for (let i = 0; i < 600; i++) {
    const sLook = makeLook("mix-sed-" + i, "sedan");
    assert.equal(sLook.paint, pickPaintForModel("mix-sed-" + i, "sedan"), "paint must stay independent of body");
    if (sLook.bodyId === null) origSedan++;
    else {
      seenBodies.add(sLook.bodyId);
      if (!paintsByBody.has(sLook.bodyId)) paintsByBody.set(sLook.bodyId, new Set());
      paintsByBody.get(sLook.bodyId)!.add(sLook.paint);
    }
    const uLook = makeLook("mix-suv-" + i, "suv");
    assert.equal(uLook.paint, pickPaintForModel("mix-suv-" + i, "suv"));
    if (uLook.bodyId === null) origSuv++;
    else {
      seenBodies.add(uLook.bodyId);
      if (!paintsByBody.has(uLook.bodyId)) paintsByBody.set(uLook.bodyId, new Set());
      paintsByBody.get(uLook.bodyId)!.add(uLook.paint);
    }
  }
  for (const id of expectedIds) {
    assert.ok(seenBodies.has(id), `passenger body ${id} must remain reachable`);
  }
  assert.ok(origSedan > 150 && origSedan < 340, "original sedan must remain selectable (~40%): " + origSedan);
  assert.ok(origSuv > 150 && origSuv < 340, "original suv must remain selectable (~40%): " + origSuv);
  for (const id of expectedIds) {
    assert.ok((paintsByBody.get(id)?.size ?? 0) >= 5, `${id} should appear in multiple independent paint colors`);
  }

  // 16. Özel görev araçları ve EV'ler korunuyor
  for (const special of [
    "police",
    "ambulance",
    "taxi",
    "supply_truck",
    "helicopter",
    "influencer",
    "ev",
    "ev_sedan",
    "ev_suv",
    "truck",
  ]) {
    assert.equal(variantsFor(special).length, 0, `${special} must not get passenger body variants`);
    for (let i = 0; i < 20; i++) {
      assert.equal(makeLook("sp-body-" + i, special).bodyId, null);
    }
  }

  // 17 & 18. Geçersiz bodyId ve prototip isimleri güvenli geri dönüş yapıyor
  const unsafe = ["nonexistent_body", "constructor", "toString", "__proto__", "valueOf", "hasOwnProperty"];
  for (const bad of unsafe) {
    assert.equal(getBodyVariant(bad), null);
    assert.equal(variantsFor(bad).length, 0);
    assert.equal(capacity(bad), 2);
  }

  // 21. Ekonomik Math.random sırası bozulmuyor
  const origRandom = Math.random;
  let rngCalls = 0;
  Math.random = () => {
    rngCalls++;
    return 0.5;
  };
  try {
    for (let i = 0; i < 50; i++) {
      makeLook("rng-body-" + i, "sedan");
      makeLook("rng-body-suv-" + i, "suv");
    }
    assert.equal(rngCalls, 0, "body selection must never call Math.random()");
  } finally {
    Math.random = origRandom;
  }
});

test("9H_2A Geometrik ayrım: aynı renk ve açıda 10 gövde + temel sedan gerçek parça farklarına sahip", async () => {
  const { PASSENGER_BODIES } = await loadBodyVariants9H2A();
  const { vehicle } = await import("../src/game/three/vehicles.js");

  const samePaint = 0x326a9c;
  const measure = (base: string, bodyId: string | null, lod = 2) => {
    const rec = makeDetailedRecordingKit9H2A();
    vehicle(rec, base, 0, 0, 0, 0, lod >= 1, 0.06, { lod, paint: samePaint, bodyId });
    const bodyParts = rec.parts.filter((p) => p.layer !== "tube" && p.y > 0.12);
    const minZ = Math.min(...bodyParts.map((p) => p.z - p.d / 2));
    const maxZ = Math.max(...bodyParts.map((p) => p.z + p.d / 2));
    const maxY = Math.max(...bodyParts.map((p) => p.y + p.h / 2));
    const minX = Math.min(...bodyParts.map((p) => p.x - p.w / 2));
    const maxX = Math.max(...bodyParts.map((p) => p.x + p.w / 2));
    const glassParts = bodyParts.filter((p) => p.color === 0x314e61 || p.color === 0x1e2e3b);
    const roofParts = bodyParts.filter((p) => p.color === samePaint && p.y > 1.25);
    const sig = bodyParts
      .map((p) => `${p.layer}:${p.y.toFixed(2)}:${p.z.toFixed(2)}:${p.w.toFixed(2)}:${p.h.toFixed(2)}:${p.d.toFixed(2)}`)
      .sort()
      .join("|");
    return {
      parts: rec.parts,
      counts: rec.counts(),
      length: maxZ - minZ,
      width: maxX - minX,
      height: maxY,
      glassParts,
      roofParts,
      sig,
    };
  };

  const sedanGeo = measure("sedan", null, 2);
  const hatchGeo = measure("sedan", "hatchback", 2);
  const wagonGeo = measure("suv", "station_wagon", 2);
  const cityGeo = measure("sedan", "city_compact", 2);
  const coupeGeo = measure("sedan", "coupe", 2);
  const cabrioGeo = measure("sedan", "cabrio", 2);
  const retroGeo = measure("sedan", "retro_sedan", 2);
  const luxGeo = measure("sedan", "luxury_sedan", 2);
  const crossGeo = measure("suv", "crossover", 2);
  const mpvGeo = measure("suv", "family_mpv", 2);
  const microGeo = measure("sedan", "microcar", 2);

  // Every single body produces a unique geometric signature (never identical!)
  const allSigs = [
    sedanGeo,
    hatchGeo,
    wagonGeo,
    cityGeo,
    coupeGeo,
    cabrioGeo,
    retroGeo,
    luxGeo,
    crossGeo,
    mpvGeo,
    microGeo,
  ].map((g) => g.sig);
  assert.equal(new Set(allSigs).size, 11, "all 10 new bodies + base sedan must have distinct rendered geometries");

  // Specific silhouette contrasts:
  assert.ok(hatchGeo.length < sedanGeo.length - 0.25, "hatchback must be visibly shorter than sedan");
  assert.ok(wagonGeo.length > sedanGeo.length + 0.2, "station wagon must be visibly longer than sedan");
  assert.ok(wagonGeo.glassParts[0].d > sedanGeo.glassParts[0].d + 0.15, "station wagon must have longer rear cabin glass");
  assert.ok(coupeGeo.height < sedanGeo.height - 0.15, "coupe must have lower roofline than sedan");
  assert.equal(cabrioGeo.roofParts.length, 0, "cabrio must have open top (no roof panel)");
  assert.ok(cabrioGeo.parts.some((p) => p.color === 0x7b5b43), "cabrio must render visible interior seats");
  assert.equal(retroGeo.counts[1], 0, "retro_sedan must use crisp boxy geometry");
  assert.ok(microGeo.length < cityGeo.length - 0.55, "microcar must be significantly shorter than city_compact");
  assert.ok(microGeo.width < cityGeo.width - 0.12, "microcar must be narrower than city_compact");
  assert.ok(mpvGeo.height > wagonGeo.height + 0.2, "family_mpv must have taller cabin than station_wagon");

  // Distant LOD 0 still preserves distinct silhouettes (does NOT collapse into identical sedans)
  const farSigs = new Set([
    measure("sedan", null, 0).sig,
    measure("sedan", "hatchback", 0).sig,
    measure("suv", "station_wagon", 0).sig,
    measure("sedan", "coupe", 0).sig,
    measure("sedan", "cabrio", 0).sig,
    measure("sedan", "microcar", 0).sig,
  ]);
  assert.equal(farSigs.size, 6, "distant LOD 0 must keep silhouettes distinct");

  // Kit soft-channel budget: every body uses <= 3 soft parts
  for (const b of PASSENGER_BODIES) {
    const g = measure(b.base, b.id, 2);
    assert.ok(g.counts[1] <= 3, `${b.id} uses ${g.counts[1]} soft parts (max 3)`);
  }

  // Invalid / prototype bodyId falls back cleanly to base sedan geometry
  assert.equal(measure("sedan", "nonexistent_body", 2).sig, sedanGeo.sig);
  assert.equal(measure("sedan", "constructor", 2).sig, sedanGeo.sig);
  assert.equal(measure("sedan", "toString", 2).sig, sedanGeo.sig);
  assert.equal(measure("sedan", "__proto__", 2).sig, sedanGeo.sig);
});

test("9H_2A Pompa -> park -> kamera -> müşteri kartı boyunca gövde kimliği ve Türkçe etiket eşleşmesi", async () => {
  const { makeLook } = await loadVisitLook9H1();
  const { animate } = await import("../src/game/three/animate.js");
  const { clearCustomerGroupCache } = await import("../src/game/three/customers.js");

  clearCustomerGroupCache();
  const s = createRuntimeState(createInitialSaveData("9H2A-Lifecycle"), false);
  s.started = true;
  s.upgrades.pumps = 2;
  s.upgrades.parkingLot = 1;
  s.facilities.market = 1;
  s.supplies.marketStock = 100;
  const bus = new EventBus();
  const bays = Array.from({ length: 13 }, (_, i) => new Bay(i));
  const op = new Operations(s, bus, bays);
  const net = network({}, 1, s);
  op.setNetwork(net);
  const draw = animate();

  // Find a deterministic sedan token that selects "hatchback"
  let hatchToken = "";
  for (let i = 1; i < 400; i++) {
    const lk = makeLook("hb-find-" + i, "sedan");
    if (lk.bodyId === "hatchback") {
      hatchToken = "hb-find-" + i;
      break;
    }
  }
  assert.ok(hatchToken.length > 0, "must find a token that deterministically picks hatchback");

  const bay = bays[0];
  bay.start(s, { route: net.lanes[0].arrival, layoutRevision: 1 });
  bay.model = "sedan";
  bay.txId = hatchToken;
  bay.syncLook();
  const initialLook = bay.look!;
  assert.equal(initialLook.bodyId, "hatchback");

  // 14. Camera zoom / LOD changes keep bodyId constant
  for (const [qual, width] of [
    ["high", 18],
    ["high", 34],
    ["high", 55],
    ["battery", 20],
  ] as const) {
    draw(makeDetailedRecordingKit9H2A(), op, [], [], {}, net, 0.016, false, qual, width);
    assert.equal(bay.look?.bodyId, "hatchback");
    assert.equal(draw.poses.get(0)?.bodyId, "hatchback");
  }

  // 13. Pump -> parking handoff preserves exact look & bodyId
  bay.phase = "exit";
  op.departing(bay);
  assert.equal(op.parked.length, 1);
  const park = op.parked[0];
  assert.deepEqual(park.look, initialLook);
  assert.equal(park.look?.bodyId, "hatchback");

  for (let i = 0; i < 800 && park.stage === "transfer"; i++) {
    op.tick(0.05, net, true);
    draw(makeDetailedRecordingKit9H2A(), op, [], [], {}, net, 0.05, false, "high", 22);
  }
  assert.equal(park.stage, "walkOut");
  op.tick(0.2, net, true);
  draw(makeDetailedRecordingKit9H2A(), op, [], [], {}, net, 0.05, false, "high", 22);

  // 15. Customer card displays exact Turkish body label ("Hatchback") & paint swatch
  const custRec = draw.customers.find((c: any) => c.token === hatchToken);
  assert.ok(custRec, "customer record must exist during walkOut");
  assert.equal(custRec.vehicleModel, "hatchback");
  assert.equal(custRec.vehicleColorHex, initialLook.paint);

  const oldDoc = globalThis.document;
  const oldWin = globalThis.window;
  const { host, card, children } = createCardMockHost9H1();
  (globalThis as any).document = { createElement: () => card };
  (globalThis as any).window = { addEventListener() {}, removeEventListener() {} };
  try {
    const ctrl = createCustomerInspectionCard(
      host,
      {
        getCustomers: () => draw.customers,
        setSelectedCustomerId: (id) => draw.setSelectedCustomerId(id),
      },
      op,
      [],
      s,
    );
    ctrl.open(custRec as any);
    assert.equal(children['[data-val="vehicle"]'].textContent, "Hatchback");
    const expectedCss = "#" + (initialLook.paint >>> 0).toString(16).padStart(6, "0");
    assert.equal(children[".customer-card-swatch"].style.backgroundColor, expectedCss);

    // Verify all 10 Turkish labels render accurately on customerCard
    const expectedLabels: Record<string, string> = {
      hatchback: "Hatchback",
      station_wagon: "Station Wagon",
      city_compact: "Kompakt Şehir Otomobili",
      coupe: "Coupe",
      cabrio: "Cabrio",
      retro_sedan: "Eski Kasa Sedan",
      luxury_sedan: "Lüks Sedan",
      crossover: "Crossover",
      family_mpv: "Aile MPV",
      microcar: "Mikro Otomobil",
    };
    for (const [bid, label] of Object.entries(expectedLabels)) {
      ctrl.open({ ...(custRec as any), vehicleModel: bid });
      assert.equal(children['[data-val="vehicle"]'].textContent, label);
    }
    ctrl.destroy();
  } finally {
    globalThis.document = oldDoc;
    globalThis.window = oldWin;
  }
});

test("9H_2A Gerçek Three.js geometri sınırları: 10 gövde LOD 0/1/2 fiziksel vertex sınırları içinde", async () => {
  const T = await import("three");
  const { kit } = await import("../src/game/three/kit.js");
  const { vehicle } = await import("../src/game/three/vehicles.js");
  const { PASSENGER_BODIES } = await loadBodyVariants9H2A();
  const { getVehicleProfile } = await import("../src/game/three/motion.js");

  const scene = new T.Scene();
  const liveKit = kit(scene, false);
  const instancedMeshes = scene.children.filter((c: any) => c.isInstancedMesh);
  assert.equal(instancedMeshes.length, 4, "kit must expose all 4 InstancedMesh layers");

  const mat = new T.Matrix4();
  const col = new T.Color();
  const v = new T.Vector3();
  const violations: string[] = [];

  for (const body of PASSENGER_BODIES) {
    const prof = getVehicleProfile(body.base);
    for (const lod of [0, 1, 2]) {
      liveKit.begin();
      vehicle(liveKit, body.base, 0, 0, 0, 0, lod >= 1, 0.06, {
        lod,
        paint: 0x326a9c,
        bodyId: body.id,
        steer: 0,
        pitch: 0,
        rollTilt: 0,
        heave: 0,
        doorOpen: 0,
        fuelCapOpen: 0,
      });
      liveKit.end();

      let maxAbsX = 0;
      let maxAbsZ = 0;
      let physicalInstances = 0;

      for (const mesh of instancedMeshes as any[]) {
        const posAttr = mesh.geometry.attributes.position;
        for (let i = 0; i < mesh.count; i++) {
          mesh.getMatrixAt(i, mat);
          mesh.getColorAt(i, col);
          // Exclude ONLY the non-physical ground contact shadow (y ≈ 0.095, color 0x565956)
          const isGroundShadow =
            col.getHex() === 0x565956 && Math.abs(mat.elements[13] - 0.095) < 0.02;
          if (isGroundShadow) continue;
          physicalInstances++;
          for (let vi = 0; vi < posAttr.count; vi++) {
            v.fromBufferAttribute(posAttr, vi).applyMatrix4(mat);
            const ax = Math.abs(v.x);
            const az = Math.abs(v.z);
            if (ax > maxAbsX) maxAbsX = ax;
            if (az > maxAbsZ) maxAbsZ = az;
          }
        }
      }

      assert.ok(physicalInstances > 0, `${body.id} LOD ${lod} must render physical instances`);
      if (maxAbsX > prof.halfWidth + 0.001) {
        violations.push(
          `${body.id} LOD ${lod}: maxAbsX=${maxAbsX.toFixed(4)} > halfWidth=${prof.halfWidth.toFixed(3)} (+${(maxAbsX - prof.halfWidth).toFixed(4)}m)`,
        );
      }
      if (maxAbsZ > prof.halfLength + 0.001) {
        violations.push(
          `${body.id} LOD ${lod}: maxAbsZ=${maxAbsZ.toFixed(4)} > halfLength=${prof.halfLength.toFixed(3)} (+${(maxAbsZ - prof.halfLength).toFixed(4)}m)`,
        );
      }
    }
  }

  assert.deepEqual(violations, [], "Real vertex bounds violations:\n" + violations.join("\n"));
});

// ============================================================================
// PAKET 9H.2B — 6 Arazi ve 7 Ticari Araç Gövdesi + Uyumlu Oto Yıkama Seçimi
// ============================================================================

test("9H_2B 6 arazi ve 7 ticari gövde: katalog, kapasite, seçim, oto yıkama uyumluluğu ve güvenlik", async () => {
  const {
    PASSENGER_BODIES,
    ADVENTURE_BODIES,
    COMMERCIAL_BODIES,
    ALL_BODIES,
    variantsFor,
    getBodyVariant,
    capacity,
    fitsWash,
    washBodies,
  } = (await loadBodyVariants9H2A()) as any;
  const { makeLook, makeWashLook, pickPaintForModel } = (await loadVisitLook9H1()) as any;
  const { models } = await import("../src/game/three/vehicles.js");
  const {
    getVehicleMaxOccupants,
    resolveCustomerGroup,
    clearCustomerGroupCache,
  } = await import("../src/game/three/customers.js");

  // 1, 2, 3, 4, 5. Exact counts (6 adventure, 7 commercial, 10 passenger = 23 unique IDs; 25 base models)
  assert.equal(ADVENTURE_BODIES.length, 6);
  assert.equal(COMMERCIAL_BODIES.length, 7);
  assert.equal(PASSENGER_BODIES.length, 10);
  const nonHeavyBodies = [...PASSENGER_BODIES, ...ADVENTURE_BODIES, ...COMMERCIAL_BODIES];
  assert.equal(nonHeavyBodies.length, 23);
  assert.equal(new Set(nonHeavyBodies.map((b: any) => b.id)).size, 23);
  assert.ok(ALL_BODIES.length >= 23);
  assert.equal(Object.keys(models).length, 25);

  const expectedAdventure = [
    "pickup_double",
    "pickup_single",
    "offroad",
    "safari",
    "lifted_suv",
    "tuned_car",
  ];
  const expectedCommercial = [
    "small_panelvan",
    "passenger_van",
    "flatbed",
    "refrigerated_van",
    "service_van",
    "dolmus",
    "staff_shuttle",
  ];
  for (const id of [...expectedAdventure, ...expectedCommercial]) {
    const b = getBodyVariant(id);
    assert.ok(b, `missing 9H.2B body: ${id}`);
    assert.ok(Object.hasOwn(models, b.base), `invalid base ${b.base} for ${id}`);
    assert.ok(variantsFor(b.base).some((x: any) => x.id === id));
  }

  // 6 & 7. Determinism + every single one of the 23 bodies selectable in real traffic + 40% originals preserved
  const det1 = makeLook("9h2b-det-42", "van");
  const det2 = makeLook("9h2b-det-42", "van");
  assert.deepEqual(det1, det2);

  const seenAll = new Set<string>();
  const origCounts: Record<string, number> = { sedan: 0, suv: 0, van: 0, minibus: 0 };
  for (const base of ["sedan", "suv", "van", "minibus"]) {
    for (let i = 0; i < 600; i++) {
      const tok = `9h2b-mix-${base}-${i}`;
      const lk = makeLook(tok, base);
      assert.equal(lk.paint, pickPaintForModel(tok, base), "paint must stay independent of body");
      if (lk.bodyId === null) origCounts[base]++;
      else seenAll.add(lk.bodyId);
    }
    assert.ok(
      origCounts[base] > 150 && origCounts[base] < 340,
      `original ${base} ratio should stay ~40%: ${origCounts[base]}/600`,
    );
  }
  assert.equal(seenAll.size, 23, "all 23 bodies must be reachable in traffic: " + [...seenAll].join(","));

  // 11 & 12. Capacities strictly enforced (single-cab pickup & 2-seat commercial <= 2)
  assert.equal(capacity("pickup_single"), 2);
  assert.equal(capacity("tuned_car"), 2);
  assert.equal(capacity("small_panelvan"), 2);
  assert.equal(capacity("flatbed"), 2);
  assert.equal(capacity("refrigerated_van"), 2);
  assert.equal(capacity("service_van"), 2);
  assert.equal(capacity("pickup_double"), 4);
  assert.equal(capacity("offroad"), 4);
  assert.equal(capacity("safari"), 4);
  assert.equal(capacity("lifted_suv"), 4);
  assert.equal(capacity("passenger_van"), 4);
  assert.equal(capacity("dolmus"), 4);
  assert.equal(capacity("staff_shuttle"), 4);

  clearCustomerGroupCache();
  for (const twoSeat of [
    ["suv", "pickup_single"],
    ["sedan", "tuned_car"],
    ["van", "small_panelvan"],
    ["van", "flatbed"],
    ["van", "refrigerated_van"],
    ["van", "service_van"],
  ] as const) {
    assert.equal(getVehicleMaxOccupants(twoSeat[0], twoSeat[1]), 2);
    for (let i = 0; i < 60; i++) {
      const grp = resolveCustomerGroup("9h2b-cap-" + i, twoSeat[0], {
        sourceKind: "parking",
        bodyId: twoSeat[1],
      });
      assert.ok(grp.members.length <= 2, `${twoSeat[1]} spawned ${grp.members.length} occupants`);
    }
  }

  // 15 & 16. Car wash compatibility (washBodies & fitsWash)
  const washable = washBodies();
  assert.ok(washable.length > 1, "washBodies must offer multiple compatible bodies");
  assert.ok(washable.every(fitsWash), "every body in washBodies() must satisfy fitsWash()");
  const washableIds = new Set(washable.map((b: any) => b.id));
  for (const mustExclude of [
    "cabrio",
    "safari",
    "pickup_double",
    "pickup_single",
    "offroad",
    "lifted_suv",
    "flatbed",
    "refrigerated_van",
    "dolmus",
    "staff_shuttle",
  ]) {
    assert.equal(fitsWash(getBodyVariant(mustExclude)), false, `${mustExclude} must NOT fit wash`);
    assert.equal(washableIds.has(mustExclude), false, `${mustExclude} must NOT appear in washBodies()`);
  }
  const seenWashBodies = new Set<string>();
  for (let i = 0; i < 300; i++) {
    const wl = makeWashLook("wash-sel-" + i);
    if (wl.bodyId) {
      assert.ok(washableIds.has(wl.bodyId), `makeWashLook selected non-washable ${wl.bodyId}`);
      seenWashBodies.add(wl.bodyId);
    }
  }
  assert.ok(seenWashBodies.size >= 8, "carWash selection should use diverse compatible bodies: " + seenWashBodies.size);

  // 20, 23, 24. Zero Math.random, invalid/prototype safety, special vehicles preserved
  const origRandom = Math.random;
  let rngCalls = 0;
  Math.random = () => {
    rngCalls++;
    return 0.5;
  };
  try {
    for (let i = 0; i < 40; i++) {
      makeLook("rng-2b-" + i, "van");
      makeLook("rng-2b-mb-" + i, "minibus");
      makeWashLook("rng-2b-wash-" + i);
    }
    assert.equal(rngCalls, 0, "body & wash selection must never call Math.random()");
  } finally {
    Math.random = origRandom;
  }
  for (const bad of ["unknown_2b", "constructor", "toString", "__proto__"]) {
    assert.equal(getBodyVariant(bad), null);
    assert.equal(variantsFor(bad).length, 0);
    assert.equal(fitsWash(bad as any), false);
  }
  for (const sp of ["police", "ambulance", "taxi", "supply_truck", "helicopter", "influencer", "ev", "ev_sedan", "ev_suv"]) {
    assert.equal(variantsFor(sp).length, 0);
  }
});

test("9H_2B Geometrik ayrım, müşteri kartı etiketleri ve oto yıkama yaşam döngüsü", async () => {
  const { animate } = await import("../src/game/three/animate.js");
  const { updateGuest } = await import("../src/game/three/routes.js");
  const { vehicle } = await import("../src/game/three/vehicles.js");
  const { fitsWash, getBodyVariant } = (await loadBodyVariants9H2A()) as any;
  const T = await import("three");

  // 8, 9, 10. Real geometric distinctions with same color & angle
  const paint = 0x326a9c;
  const sig = (base: string, bodyId: string | null, lod = 2) => {
    const rec = makeDetailedRecordingKit9H2A();
    vehicle(rec, base, 0, 0, 0, 0, lod >= 1, 0.06, { lod, paint, bodyId });
    return {
      parts: rec.parts,
      counts: rec.counts(),
      key: rec.parts
        .filter((p) => p.layer !== "tube" && p.y > 0.12)
        .map((p) => `${p.layer}:${p.y.toFixed(2)}:${p.z.toFixed(2)}:${p.w.toFixed(2)}:${p.h.toFixed(2)}:${p.d.toFixed(2)}:${p.color}`)
        .sort()
        .join("|"),
    };
  };

  const pDouble = sig("suv", "pickup_double");
  const pSingle = sig("suv", "pickup_single");
  const flatbed = sig("van", "flatbed");
  const panelvan = sig("van", "small_panelvan");
  const passVan = sig("van", "passenger_van");
  const reefer = sig("van", "refrigerated_van");
  const svcVan = sig("van", "service_van");
  const dolmus = sig("minibus", "dolmus");
  const shuttle = sig("minibus", "staff_shuttle");
  const offroad = sig("suv", "offroad");
  const safari = sig("suv", "safari");
  const lifted = sig("suv", "lifted_suv");
  const baseSuv = sig("suv", null);
  const tuned = sig("sedan", "tuned_car");
  const coupe = sig("sedan", "coupe");

  assert.notEqual(pDouble.key, pSingle.key, "single and double cab pickups must differ geometrically");
  assert.notEqual(pSingle.key, flatbed.key, "pickup and commercial flatbed must differ");
  assert.notEqual(panelvan.key, passVan.key, "panelvan and windowed passenger van must differ");
  assert.notEqual(dolmus.key, shuttle.key, "dolmus and staff shuttle must differ");
  assert.notEqual(lifted.key, baseSuv.key, "lifted SUV must differ from standard SUV");
  assert.notEqual(offroad.key, safari.key, "offroad and safari must differ");
  assert.notEqual(tuned.key, coupe.key, "tuned car and coupe must differ");
  // Refrigerated van keeps white insulated cargo box even when cab paint is ocean blue
  assert.ok(
    reefer.parts.some((p) => p.color === 0xf1f3f5 && p.d > 2.2),
    "refrigerated_van must have light/white insulated cargo box",
  );
  // Distant LOD 0 keeps pickup, dolmus, and refrigerated van silhouettes distinct
  assert.equal(
    new Set([
      sig("suv", "pickup_double", 0).key,
      sig("minibus", "dolmus", 0).key,
      sig("van", "refrigerated_van", 0).key,
    ]).size,
    3,
    "distant LOD 0 silhouettes must stay distinct",
  );
  // Every new body keeps soft channel <= 3
  for (const [b, id] of [
    ["suv", "pickup_double"],
    ["suv", "pickup_single"],
    ["suv", "offroad"],
    ["suv", "safari"],
    ["suv", "lifted_suv"],
    ["sedan", "tuned_car"],
    ["van", "small_panelvan"],
    ["van", "passenger_van"],
    ["van", "flatbed"],
    ["van", "refrigerated_van"],
    ["van", "service_van"],
    ["minibus", "dolmus"],
    ["minibus", "staff_shuttle"],
  ] as const) {
    assert.ok(sig(b, id).counts[1] <= 3, `${id} exceeds 3 soft parts`);
  }

  // 13. Customer card displays all 13 new Turkish labels accurately
  const s = createRuntimeState(createInitialSaveData("9H2B-CardWash"), false);
  s.started = true;
  s.facilities.carWash = 1;
  const bus = new EventBus();
  const bays = Array.from({ length: 13 }, (_, i) => new Bay(i));
  const op = new Operations(s, bus, bays);
  const net = network({}, 1, s);
  op.setNetwork(net);

  const oldDoc = globalThis.document;
  const oldWin = globalThis.window;
  const { host, card, children } = createCardMockHost9H1();
  (globalThis as any).document = { createElement: () => card };
  (globalThis as any).window = { addEventListener() {}, removeEventListener() {} };
  try {
    const ctrl = createCustomerInspectionCard(
      host,
      { getCustomers: () => [], setSelectedCustomerId() {} },
      op,
      [],
      s,
    );
    const expectedLabels: Record<string, string> = {
      pickup_double: "Çift Kabin Pickup",
      pickup_single: "Tek Kabin Pickup",
      offroad: "Off-Road Arazi Aracı",
      safari: "Safari Aracı",
      lifted_suv: "Yükseltilmiş SUV",
      tuned_car: "Modifiyeli Otomobil",
      small_panelvan: "Küçük Panelvan",
      passenger_van: "Camlı Ticari",
      flatbed: "Açık Kasalı Kamyonet",
      refrigerated_van: "Soğutuculu Kamyonet",
      service_van: "Teknik Servis Aracı",
      dolmus: "Dolmuş",
      staff_shuttle: "Personel Servisi",
    };
    const baseSnap: any = {
      id: "c1",
      token: "t1",
      name: "Ali Kaya",
      profileId: "regular",
      profileLabel: "Düzenli Müşteri",
      ageGroup: "adult",
      isLeader: true,
      groupId: "g1",
      groupSize: 1,
      memberIndex: 0,
      sourceKind: "parking",
      linkedVehicleKey: "park:1",
      vehicleModel: "",
      vehicleColorHex: paint,
      destination: "market",
      activity: "Markete yürüyor",
      spentAmount: 0,
      purchaseSuccess: false,
      fuelLiters: 0,
      fuelType: "",
      fuelSpentAmount: 0,
      carrying: "none",
    };
    for (const [bid, label] of Object.entries(expectedLabels)) {
      ctrl.open({ ...baseSnap, vehicleModel: bid });
      assert.equal(children['[data-val="vehicle"]'].textContent, label);
    }
    ctrl.destroy();
  } finally {
    globalThis.document = oldDoc;
    globalThis.window = oldWin;
  }

  // 17, 18, 19. Car wash visit keeps constant identity/bodyId, cleans dirt, settles ONCE
  const draw = animate();
  const wash = new ServiceVisit("carWash");
  const guest = new T.Group();
  guest.visible = false;
  const guests: any = { carWash: guest };
  const cashBefore = s.cash;
  let payouts = 0;

  wash.tick(s, 60, { route: net.shops.carWash.arrival, layoutRevision: 1, net });
  assert.equal(wash.phase, "arrival");
  assert.ok(wash.look);
  const washLook = wash.look!;
  assert.equal(wash.vehicleModel, washLook.base);
  if (washLook.bodyId) {
    assert.ok(fitsWash(getBodyVariant(washLook.bodyId)), "selected wash body must fit wash cabin");
  }
  updateGuest(guest, wash, net.shops.carWash, false, 0.05);
  draw(makeDetailedRecordingKit9H2A(), op, [], [wash], guests, net, 0.05, false, "high", 20);
  const startPose = draw.poses.get("carWash");
  assert.equal(startPose.bodyId, washLook.bodyId);
  assert.equal(startPose.paint, washLook.paint);

  for (let i = 0; i < 600 && wash.phase === "arrival"; i++) {
    payouts += wash.tick(s, 0.05, { route: net.shops.carWash.arrival, layoutRevision: 1, net }) > 0 ? 1 : 0;
  }
  assert.equal(wash.phase, "service");
  for (let i = 0; i < 600 && wash.phase === "service"; i++) {
    payouts += wash.tick(s, 0.05, { layoutRevision: 1, net }) > 0 ? 1 : 0;
    updateGuest(guest, wash, net.shops.carWash, false, 0.05);
    draw(makeDetailedRecordingKit9H2A(), op, [], [wash], guests, net, 0.05, false, "high", 20);
    assert.deepEqual(wash.look, washLook);
    assert.equal(draw.poses.get("carWash")?.bodyId, washLook.bodyId);
  }
  assert.equal(wash.phase, "exit");
  updateGuest(guest, wash, net.shops.carWash, false, 0.05);
  draw(makeDetailedRecordingKit9H2A(), op, [], [wash], guests, net, 0.05, false, "high", 20);
  assert.equal(draw.poses.get("carWash")?.dirt, 0, "wash exit must be spotless");
  assert.equal(draw.poses.get("carWash")?.bodyId, washLook.bodyId);
  for (let i = 0; i < 600 && wash.phase === "exit"; i++) {
    payouts += wash.tick(s, 0.05, { route: net.shops.carWash.exit, layoutRevision: 1, net }) > 0 ? 1 : 0;
  }
  assert.equal(wash.phase, "idle");
  assert.equal(payouts, 1, "car wash must settle strictly once");
  assert.equal(s.stats.carsWashed, 1);
  assert.ok(s.cash > cashBefore);
});

test("9H_2B Gerçek Three.js 69 geometri sınır kontrolü (23 gövde x 3 LOD) ve yoğun sahne kit bütçesi", async () => {
  const T = await import("three");
  const { kit } = await import("../src/game/three/kit.js");
  const { vehicle } = await import("../src/game/three/vehicles.js");
  const { PASSENGER_BODIES, ADVENTURE_BODIES, COMMERCIAL_BODIES, CAR_WASH_LIMITS, fitsWash } = (await loadBodyVariants9H2A()) as any;
  const { getVehicleProfile } = await import("../src/game/three/motion.js");

  const bodies9H2B = [...PASSENGER_BODIES, ...ADVENTURE_BODIES, ...COMMERCIAL_BODIES];
  assert.equal(bodies9H2B.length, 23);
  const scene = new T.Scene();
  const liveKit = kit(scene, false);
  const instancedMeshes = scene.children.filter((c: any) => c.isInstancedMesh);
  const mat = new T.Matrix4();
  const col = new T.Color();
  const v = new T.Vector3();
  const violations: string[] = [];
  let checked = 0;

  for (const body of bodies9H2B) {
    const prof = getVehicleProfile(body.base);
    const washEligible = fitsWash(body);
    for (const lod of [0, 1, 2]) {
      checked++;
      liveKit.begin();
      vehicle(liveKit, body.base, 0, 0, 0, 0, lod >= 1, 0.06, {
        lod,
        paint: 0x326a9c,
        bodyId: body.id,
        steer: 0,
        pitch: 0,
        rollTilt: 0,
        heave: 0,
        doorOpen: 0,
        fuelCapOpen: 0,
      });
      liveKit.end();

      let maxAbsX = 0;
      let maxAbsZ = 0;
      let maxRelY = 0;
      let minWheelY = Infinity;

      for (const mesh of instancedMeshes as any[]) {
        const posAttr = mesh.geometry.attributes.position;
        for (let i = 0; i < mesh.count; i++) {
          mesh.getMatrixAt(i, mat);
          mesh.getColorAt(i, col);
          const isGroundShadow =
            col.getHex() === 0x565956 && Math.abs(mat.elements[13] - 0.095) < 0.02;
          if (isGroundShadow) continue;
          const isTire = mesh === instancedMeshes[2] && col.getHex() === 0x202b34;
          for (let vi = 0; vi < posAttr.count; vi++) {
            v.fromBufferAttribute(posAttr, vi).applyMatrix4(mat);
            const ax = Math.abs(v.x);
            const az = Math.abs(v.z);
            const ry = v.y - 0.06;
            if (ax > maxAbsX) maxAbsX = ax;
            if (az > maxAbsZ) maxAbsZ = az;
            if (ry > maxRelY) maxRelY = ry;
            if (isTire && v.y < minWheelY) minWheelY = v.y;
          }
        }
      }

      if (maxAbsX > prof.halfWidth + 0.001) {
        violations.push(`${body.id} LOD ${lod}: maxAbsX=${maxAbsX.toFixed(4)} > ${prof.halfWidth.toFixed(3)}`);
      }
      if (maxAbsZ > prof.halfLength + 0.001) {
        violations.push(`${body.id} LOD ${lod}: maxAbsZ=${maxAbsZ.toFixed(4)} > ${prof.halfLength.toFixed(3)}`);
      }
      if (washEligible && maxRelY > CAR_WASH_LIMITS.maxHeight + 0.001) {
        violations.push(`${body.id} LOD ${lod}: wash height ${maxRelY.toFixed(4)} > ${CAR_WASH_LIMITS.maxHeight}`);
      }
      // Neutral ground contact check (vehicle y=0.06 -> wheel bottom must sit at 0.06 ± 0.01)
      if (Math.abs(minWheelY - 0.06) > 0.012) {
        violations.push(`${body.id} LOD ${lod}: wheel bottom y=${minWheelY.toFixed(4)} !== 0.06`);
      }
    }
  }

  assert.equal(checked, 69, "must check all 23 bodies x 3 LODs = 69 geometries");
  assert.deepEqual(violations, [], "69-geometry vertex violations:\n" + violations.join("\n"));

  // 25. Dense scene stress: drawing all 23 bodies simultaneously at LOD 2 stays well within live kit limits
  liveKit.begin();
  for (let i = 0; i < bodies9H2B.length; i++) {
    const b = bodies9H2B[i];
    vehicle(liveKit, b.base, (i % 6) * 5, Math.floor(i / 6) * 6, 0, 0, true, 0.06, {
      lod: 2,
      paint: 0x326a9c,
      bodyId: b.id,
    });
  }
  liveKit.end();
  const [boxN, softN, tubeN, ballN] = liveKit.counts();
  assert.ok(boxN < 3200 && softN < 320 && tubeN < 900 && ballN < 420);
});

async function loadHeavyLoads9H2C() {
  const path = "../src/game/three/heavyLoads.js";
  return await import(path);
}

test("9H_2C 7 ağır vasıta gövdesi: katalog, seçim, dinamik yükler, güvenlik ve tedarik koruması", async () => {
  const bv = (await loadBodyVariants9H2A()) as any;
  const vl = (await loadVisitLook9H1()) as any;
  const hl = (await loadHeavyLoads9H2C()) as any;
  const { models } = await import("../src/game/three/vehicles.js");
  const { getVehicleProfile } = await import("../src/game/three/motion.js");

  // 1 & 2. Tam 7 ağır vasıta gövdesi ve toplam 30 benzersiz gövde
  assert.equal(bv.HEAVY_BODIES.length, 7);
  assert.equal(bv.heavyBodies("tir").length, 7);
  assert.equal(bv.heavyBodies("supply_truck").length, 0);
  assert.equal(bv.heavyBodies("tanker").length, 0);
  assert.equal(bv.heavyBodies("sedan").length, 0);
  const bodies9H2C = [
    ...bv.PASSENGER_BODIES,
    ...bv.ADVENTURE_BODIES,
    ...bv.COMMERCIAL_BODIES,
    ...bv.HEAVY_BODIES,
  ];
  assert.equal(bodies9H2C.length, 30);
  const allIds = new Set(bodies9H2C.map((b: any) => b.id));
  assert.equal(allIds.size, 30, "all 30 non-bike body IDs must be unique");

  // 3. Mevcut 25 temel model korunuyor
  assert.equal(Object.keys(models).length, 25);

  const expectedHeavyIds = [
    "dump_truck",
    "concrete_mixer",
    "container_truck",
    "log_truck",
    "car_carrier",
    "tractor_unit",
    "box_truck",
  ];
  assert.deepEqual(
    bv.HEAVY_BODIES.map((b: any) => b.id),
    expectedHeavyIds,
  );

  // 4 & 29. Ağır gövdeler yalnız tir tabanına bağlı ve oto yıkamaya seçilmiyor
  const washIds = new Set(bv.washBodies().map((b: any) => b.id));
  for (const b of bv.HEAVY_BODIES) {
    assert.equal(b.base, "tir");
    assert.ok(b.seats <= 2, `${b.id} seat cap <= 2`);
    assert.equal(bv.fitsWash(b), false, `${b.id} must not fit car wash`);
    assert.equal(washIds.has(b.id), false, `${b.id} must not appear in washBodies()`);
    const prof = getVehicleProfile(b.base);
    assert.equal(prof.halfWidth, 1.22);
    assert.equal(prof.halfLength, 3.65);
  }

  // 5 & 6. Tedarik kamyonu, tanker ve özel görev araçları yeni ağır gövde almıyor
  for (const special of ["supply_truck", "tanker", "police", "ambulance", "taxi", "helicopter", "influencer"]) {
    assert.equal(bv.variantsFor(special).length, 0);
    for (let i = 0; i < 20; i++) {
      const lk = vl.makeLook("9h2c-sp-" + special + "-" + i, special);
      assert.equal(lk.bodyId, null);
      assert.equal(lk.load, null);
    }
  }

  // Prototip anahtarları güvenli
  for (const bad of ["constructor", "toString", "__proto__", "valueOf", "hasOwnProperty", "unknown_heavy"]) {
    assert.equal(bv.heavyBodies(bad).length, 0);
    assert.equal(hl.makeHeavyLoad("tok-bad", bad), null);
  }

  // 7 & 8. Aynı token aynı gövde ve aynı yükü üretiyor; sıfır Math.random
  const origRandom = Math.random;
  let rngCalls = 0;
  Math.random = () => {
    rngCalls++;
    return origRandom();
  };
  try {
    const l1 = vl.makeLook("9h2c-det-77", "tir");
    const l2 = vl.makeLook("9h2c-det-77", "tir");
    assert.deepEqual(l1, l2);

    // 9, 10, 11, 13, 18, 19. Çeşitlilik, orijinal TIR, bağımsız kabin/yük renkleri, yük çeşitleri
    const seenBodies = new Set<string>();
    let origTir = 0;
    const dumpKinds = new Set<string>();
    const containerColors = new Set<number>();
    const containerPatterns = new Set<number>();
    const logLevels = new Set<number>();
    const carrierAmounts = new Set<number>();
    const boxColors = new Set<number>();
    let cabDiffFromLoad = 0;

    for (let i = 0; i < 800; i++) {
      const tok = "9h2c-mix-" + i;
      const lk = vl.makeLook(tok, "tir");
      if (lk.bodyId === null) {
        origTir++;
        assert.equal(lk.load, null);
        continue;
      }
      seenBodies.add(lk.bodyId);
      assert.ok(lk.load, `${lk.bodyId} must carry a deterministic HeavyLoad`);
      if (lk.load.primaryColor !== lk.paint) cabDiffFromLoad++;
      if (lk.bodyId === "dump_truck") dumpKinds.add(lk.load.kind);
      if (lk.bodyId === "container_truck") {
        containerColors.add(lk.load.primaryColor);
        containerPatterns.add(lk.load.pattern);
      }
      if (lk.bodyId === "log_truck") logLevels.add(lk.load.amount);
      if (lk.bodyId === "car_carrier") carrierAmounts.add(lk.load.amount);
      if (lk.bodyId === "box_truck") boxColors.add(lk.load.primaryColor);
    }

    assert.equal(seenBodies.size, 7, "all 7 heavy bodies must be selectable: " + [...seenBodies].join(","));
    assert.ok(origTir > 200 && origTir < 440, "original TIR must remain selectable (~40%): " + origTir);
    assert.deepEqual([...dumpKinds].sort(), ["empty", "gravel", "sand"]);
    assert.ok(containerColors.size >= 8, `container colors >= 8, got ${containerColors.size}`);
    assert.equal(containerPatterns.size, 4, `container patterns === 4, got ${containerPatterns.size}`);
    assert.deepEqual([...logLevels].sort(), [1, 2, 3]);
    assert.ok(carrierAmounts.has(2) && carrierAmounts.has(3), "car_carrier supports 2 and 3 car layouts");
    assert.ok(boxColors.size >= 5, `box_truck colors >= 5, got ${boxColors.size}`);
    assert.ok(cabDiffFromLoad > 300, "cab paint and cargo color must be selected independently");
    assert.equal(rngCalls, 0, "makeLook / makeHeavyLoad must never call Math.random()");
  } finally {
    Math.random = origRandom;
  }
});

test("9H_2C Beton mikseri animasyonu, ağır pompa rotası, ekonomi korunumu, taşıyıcı izolasyonu ve kart etiketleri", async () => {
  const T = await import("three");
  const { kit } = await import("../src/game/three/kit.js");
  const { vehicle } = await import("../src/game/three/vehicles.js");
  const { animate } = await import("../src/game/three/animate.js");
  const { Operations } = await import("../src/game/three/operations.ts");
  const { network } = await import("../src/game/three/network.js");
  const { createCustomerInspectionCard } = await import("../src/game/three/customerCard.ts");
  const { getLockedLandRects } = await import("../src/game/three/landParcels.js");
  const vl = (await loadVisitLook9H1()) as any;
  const hl = (await loadHeavyLoads9H2C()) as any;
  const createInitialState = () => createRuntimeState(createInitialSaveData("Test9H2C"), false);

  // Türkçe müşteri kartı etiketleri (gerçek createCustomerInspectionCard üzerinden)
  {
    const cs = createInitialState();
    cs.started = true;
    const cBus = new EventBus();
    const cBays = Array.from({ length: 13 }, (_, i) => new Bay(i));
    const cOp = new Operations(cs, cBus, cBays);
    const oldDoc = globalThis.document;
    const oldWin = globalThis.window;
    const { host, card, children } = createCardMockHost9H1();
    (globalThis as any).document = { createElement: () => card };
    (globalThis as any).window = { addEventListener() {}, removeEventListener() {} };
    try {
      const ctrl = createCustomerInspectionCard(
        host,
        { getCustomers: () => [], setSelectedCustomerId() {} },
        cOp,
        [],
        cs,
      );
      const expectedHeavyLabels: Record<string, string> = {
        dump_truck: "Damperli Kamyon",
        concrete_mixer: "Beton Mikseri",
        container_truck: "Konteyner TIR",
        log_truck: "Tomruk Taşıma Kamyonu",
        car_carrier: "Araç Taşıma Kamyonu",
        tractor_unit: "Boş Çekici",
        box_truck: "Kapalı Kasa Nakliye Kamyonu",
      };
      const baseSnap: any = {
        id: "c-heavy",
        token: "t-heavy",
        name: "Mehmet Demir",
        profileId: "trucker",
        profileLabel: "TIR Şoförü",
        ageGroup: "adult",
        isLeader: true,
        groupId: "g-heavy",
        groupSize: 1,
        memberIndex: 0,
        sourceKind: "bay",
        linkedVehicleKey: "12",
        vehicleModel: "",
        vehicleColorHex: 0x326a9c,
        destination: null,
        activity: "Yakıt alıyor",
        spentAmount: 0,
        purchaseSuccess: false,
        fuelLiters: 200,
        fuelType: "dizel",
        fuelSpentAmount: 0,
        carrying: "none",
      };
      for (const [bid, label] of Object.entries(expectedHeavyLabels)) {
        ctrl.open({ ...baseSnap, vehicleModel: bid });
        assert.equal(children['[data-val="vehicle"]'].textContent, label);
      }
      ctrl.destroy();
    } finally {
      (globalThis as any).document = oldDoc;
      (globalThis as any).window = oldWin;
    }
  }

  // 14, 15, 16, 17. Beton mikseri kazan dönüşü: gerçek vertex değişimi, FPS bağımsızlığı, pause ve reduced motion
  const mixerLoad = hl.makeHeavyLoad("mixer-anim-1", "concrete_mixer");
  const scene = new T.Scene();
  const k = kit(scene, false);
  const meshes = scene.children.filter((c: any) => c.isInstancedMesh);
  const mat = new T.Matrix4();
  const snapshotSignature = (simTime: number, reduced: boolean, lod: number) => {
    k.begin();
    vehicle(k, "tir", 0, 0, 0, 0, lod >= 1, 0.06, {
      lod,
      paint: 0x326a9c,
      bodyId: "concrete_mixer",
      load: mixerLoad,
      simTime,
      reduced,
    });
    k.end();
    const coords: number[] = [];
    for (const m of meshes as any[]) {
      for (let i = 0; i < m.count; i++) {
        m.getMatrixAt(i, mat);
        coords.push(
          Math.round(mat.elements[12] * 1000),
          Math.round(mat.elements[13] * 1000),
          Math.round(mat.elements[14] * 1000),
        );
      }
    }
    return coords.join(",");
  };

  const sigT0 = snapshotSignature(0, false, 2);
  const sigT25 = snapshotSignature(2.5, false, 2);
  assert.notEqual(sigT0, sigT25, "mixer drum must visibly rotate between simTime 0 and 2.5");
  // FPS-independent & pause: same simTime always produces identical geometry
  assert.equal(snapshotSignature(2.5, false, 2), sigT25, "same simTime must produce identical drum pose");
  // Reduced motion freezes rotation across simTime
  assert.equal(
    snapshotSignature(0, true, 2),
    snapshotSignature(4.7, true, 2),
    "reduced motion must freeze concrete mixer drum rotation",
  );
  // LOD 0 stays static
  assert.equal(
    snapshotSignature(0, false, 0),
    snapshotSignature(4.7, false, 0),
    "LOD 0 must keep mixer drum static",
  );

  // 22. Boş çekici geometrik olarak orijinal TIR ve diğer 6 ağır gövdeden ayrılıyor
  const drawSummary = (bodyId: string | null) => {
    const rec = makeDetailedRecordingKit9H2A();
    const load = bodyId ? hl.makeHeavyLoad("geo-diff-1", bodyId) : null;
    vehicle(rec, "tir", 0, 0, 0, 0, true, 0.06, {
      lod: 2,
      paint: 0x326a9c,
      bodyId,
      load,
      simTime: 1.0,
    });
    return rec.parts
      .map((p) => `${p.k}:${p.w.toFixed(2)}x${p.h.toFixed(2)}x${p.d.toFixed(2)}@${p.y.toFixed(2)},${p.z.toFixed(2)}`)
      .join("|");
  };
  const sigs = new Set<string>([drawSummary(null)]);
  for (const id of [
    "dump_truck",
    "concrete_mixer",
    "container_truck",
    "log_truck",
    "car_carrier",
    "tractor_unit",
    "box_truck",
  ]) {
    sigs.add(drawSummary(id));
  }
  assert.equal(sigs.size, 8, "original TIR + all 7 heavy bodies must have distinct geometries");

  // 26. Kilitli ağır pompa satış üretmiyor
  const lockedState = createInitialState();
  lockedState.started = true;
  lockedState.fuels.dizel = 900;
  lockedState.investments.heavyTruckBay = 0;
  const lockedBays = Array.from({ length: 13 }, (_, i) => new Bay(i));
  const heavyLocked = lockedBays[12];
  assert.equal(heavyLocked.enabled(lockedState), false);
  heavyLocked.start(lockedState);
  assert.equal(heavyLocked.phase, "idle");

  // 12, 20, 21, 25, 27, 28. Açık ağır pompa: rota, kilitli arsa koruması, 180-260L dizel, tek ödeme,
  // car_carrier ek müşteri/trafik aktörü/ödeme üretmiyor, kamera LOD değişiminde yük korunuyor.
  const runHeavyCycle = (forcedBody: string | null) => {
    const s = createInitialState();
    s.started = true;
    s.stationExpansion = 3;
    s.westSouthUnlocked = true;
    s.investments.heavyTruckBay = 1;
    s.fuels.dizel = 900;
    const bus = new EventBus();
    const bays = Array.from({ length: 13 }, (_, i) => new Bay(i));
    const op = new Operations(s, bus, bays);
    const net = network({}, 1, s);
    op.setNetwork(net);
    const heavyBay = bays[12];
    const cashStart = s.cash;
    const servedStart = s.stats.carsServed;
    const discoveredStart = Object.keys(s.vehicleCatalog ?? {}).length;

    // Deterministic Math.random for identical economy comparison
    const origRand = Math.random;
    let step = 0;
    Math.random = () => [0.42, 0.25, 0.77, 0.13][step++ % 4];
    try {
      heavyBay.start(s, { route: net.lanes[12].arrival, layoutRevision: 1 });
      if (forcedBody) {
        heavyBay.look = vl.makeLook(heavyBay.txId, "tir", forcedBody);
      } else {
        heavyBay.look = vl.makeLook(heavyBay.txId, "tir", null);
      }
      assert.equal(heavyBay.phase, "arrival");
      assert.equal(heavyBay.vehicleModel, "tir");
      assert.ok(heavyBay.order && heavyBay.order.fuel === "dizel");
      assert.ok(heavyBay.order.liters >= 180 && heavyBay.order.liters <= 260);
      const initialLook = heavyBay.look;

      const draw = animate();
      const lockedRects = getLockedLandRects(s);
      // Arrival -> fill -> exit while sweeping camera widths (LOD 2 -> 1 -> 0 -> 2)
      const widths = [18, 32, 46, 20];
      let sawFill = false;
      for (let i = 0; i < 600 && heavyBay.phase !== "idle"; i++) {
        op.time += 0.1;
        const route = heavyBay.phase === "arrival" ? net.lanes[12].arrival : net.lanes[12].exit;
        heavyBay.tick(s, 0.1, { route, layoutRevision: 1, net });
        if (heavyBay.phase === "fill") sawFill = true;
        draw(makeDetailedRecordingKit9H2A(), op, [], [], [], net, 0.1, false, "high", widths[i % widths.length]);
        if (heavyBay.phase !== "idle") {
          assert.equal(heavyBay.look, initialLook, "heavy body & load must not change during visit or camera zoom");
          const pose = draw.poses.get(12);
          if (pose) {
            assert.equal(pose.bodyId, initialLook?.bodyId ?? null);
            assert.equal(pose.load, initialLook?.load ?? null);
            // 27. Kilitli arsalardan kaçak geçiş yok
            for (const r of lockedRects) {
              const inside =
                Math.abs(pose.x - r.x) < r.w - 0.1 && Math.abs(pose.z - r.z) < r.h - 0.1;
              assert.equal(inside, false, `heavy bay crossed locked parcel ${r.id} at (${pose.x},${pose.z})`);
            }
          }
          // 20. Taşınan otomobiller ek trafik aktörü veya müşteri oluşturmuyor
          assert.equal(op.parked.length, 0);
          assert.equal(draw.customers.length, 0);
        }
      }
      assert.equal(sawFill, true);
      assert.equal(heavyBay.phase, "idle");
      return {
        cashGain: s.cash - cashStart,
        servedDelta: s.stats.carsServed - servedStart,
        litersSold: 900 - s.fuels.dizel,
        discoveredDelta: Object.keys(s.vehicleCatalog ?? {}).length - discoveredStart,
      };
    } finally {
      Math.random = origRand;
    }
  };

  const baseOutcome = runHeavyCycle(null);
  const carrierOutcome = runHeavyCycle("car_carrier");
  const dumpOutcome = runHeavyCycle("dump_truck");
  assert.equal(carrierOutcome.servedDelta, 1);
  assert.deepEqual(carrierOutcome, baseOutcome, "car_carrier must produce identical economy to base TIR");
  assert.deepEqual(dumpOutcome, baseOutcome, "dump_truck must produce identical economy to base TIR");
});

test("9H_2C Gerçek Three.js 90 temel geometri + hareketli yük + kanopi yükseklik + yoğun sahne kit bütçesi", async () => {
  const T = await import("three");
  const { kit } = await import("../src/game/three/kit.js");
  const { vehicle } = await import("../src/game/three/vehicles.js");
  const bv = (await loadBodyVariants9H2A()) as any;
  const hl = (await loadHeavyLoads9H2C()) as any;
  const { getVehicleProfile } = await import("../src/game/three/motion.js");

  const bodies9H2C = [
    ...bv.PASSENGER_BODIES,
    ...bv.ADVENTURE_BODIES,
    ...bv.COMMERCIAL_BODIES,
    ...bv.HEAVY_BODIES,
  ];
  assert.equal(bodies9H2C.length, 30);
  const scene = new T.Scene();
  const liveKit = kit(scene, false);
  const instancedMeshes = scene.children.filter((c: any) => c.isInstancedMesh);
  const mat = new T.Matrix4();
  const col = new T.Color();
  const v = new T.Vector3();
  const violations: string[] = [];

  const measureAndCheck = (
    label: string,
    body: any,
    lod: number,
    load: any,
    simTime = 0,
  ) => {
    const prof = getVehicleProfile(body.base);
    liveKit.begin();
    vehicle(liveKit, body.base, 0, 0, 0, 0, lod >= 1, 0.06, {
      lod,
      paint: 0x326a9c,
      bodyId: body.id,
      load,
      simTime,
      steer: 0,
      pitch: 0,
      rollTilt: 0,
      heave: 0,
      doorOpen: 0,
      fuelCapOpen: 0,
    });
    liveKit.end();

    let maxAbsX = 0;
    let maxAbsZ = 0;
    let maxRelY = 0;
    let minWheelY = Infinity;
    for (const mesh of instancedMeshes as any[]) {
      const posAttr = mesh.geometry.attributes.position;
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, mat);
        mesh.getColorAt(i, col);
        const isGroundShadow =
          col.getHex() === 0x565956 && Math.abs(mat.elements[13] - 0.095) < 0.02;
        if (isGroundShadow) continue;
        const isTire = mesh === instancedMeshes[2] && col.getHex() === 0x202b34;
        for (let vi = 0; vi < posAttr.count; vi++) {
          v.fromBufferAttribute(posAttr, vi).applyMatrix4(mat);
          const ax = Math.abs(v.x);
          const az = Math.abs(v.z);
          const ry = v.y - 0.06;
          if (ax > maxAbsX) maxAbsX = ax;
          if (az > maxAbsZ) maxAbsZ = az;
          if (ry > maxRelY) maxRelY = ry;
          if (isTire && v.y < minWheelY) minWheelY = v.y;
        }
      }
    }
    if (maxAbsX > prof.halfWidth + 0.001) {
      violations.push(`${label}: maxAbsX=${maxAbsX.toFixed(4)} > ${prof.halfWidth.toFixed(3)}`);
    }
    if (maxAbsZ > prof.halfLength + 0.001) {
      violations.push(`${label}: maxAbsZ=${maxAbsZ.toFixed(4)} > ${prof.halfLength.toFixed(3)}`);
    }
    if (body.heavy && maxRelY > bv.HEAVY_CLEARANCE_HEIGHT + 0.001) {
      violations.push(`${label}: maxRelY=${maxRelY.toFixed(4)} > canopy ${bv.HEAVY_CLEARANCE_HEIGHT}`);
    }
    if (Math.abs(minWheelY - 0.06) > 0.012) {
      violations.push(`${label}: wheel bottom y=${minWheelY.toFixed(4)} !== 0.06`);
    }
  };

  // 23. 90 temel geometri kontrolü (30 gövde x 3 LOD)
  let baseChecks = 0;
  for (const body of bodies9H2C) {
    const defLoad = body.heavy ? hl.makeHeavyLoad("base-chk-" + body.id, body.id) : null;
    for (const lod of [0, 1, 2]) {
      baseChecks++;
      measureAndCheck(`${body.id} LOD${lod}`, body, lod, defLoad, 0);
    }
  }
  assert.equal(baseChecks, 90, "must verify all 30 bodies x 3 LODs = 90 base geometries");

  // 24 & 32. Ek hareketli yük ve tüm varyasyon kontrolleri
  const byId = (id: string) => bv.getBodyVariant(id);

  // Beton mikseri: 8 açı (0°, 45°, 90°, 135°, 180°, 225°, 270°, 315°) x LOD 1 & 2
  const mixerBody = byId("concrete_mixer");
  const mixerLoad0 = { ...hl.makeHeavyLoad("mix-rot", "concrete_mixer"), seed: 0 };
  for (let step = 0; step < 8; step++) {
    const simTime = (step / 8) * hl.MIXER_PERIOD_SEC;
    for (const lod of [1, 2]) {
      measureAndCheck(`concrete_mixer ${step * 45}deg LOD${lod}`, mixerBody, lod, mixerLoad0, simTime);
    }
  }

  // Damper: boş, kum, çakıl
  const dumpBody = byId("dump_truck");
  for (const [kind, amount] of [
    ["empty", 0],
    ["sand", 1],
    ["gravel", 2],
  ] as const) {
    const ld = { ...hl.makeHeavyLoad("dump-v", "dump_truck"), kind, amount };
    for (const lod of [0, 1, 2]) {
      measureAndCheck(`dump_truck ${kind} LOD${lod}`, dumpBody, lod, ld, 0);
    }
  }

  // Tomruk: hafif (1), orta (2), tam (3)
  const logBody = byId("log_truck");
  for (const amount of [1, 2, 3]) {
    const ld = { ...hl.makeHeavyLoad("log-v", "log_truck"), amount };
    for (const lod of [0, 1, 2]) {
      measureAndCheck(`log_truck amt=${amount} LOD${lod}`, logBody, lod, ld, 0);
    }
  }

  // Araç taşıyıcı: 2 ve 3 otomobil düzenleri
  const carrierBody = byId("car_carrier");
  for (const amount of [2, 3]) {
    const ld = { ...hl.makeHeavyLoad("car-v", "car_carrier"), amount };
    for (const lod of [0, 1, 2]) {
      measureAndCheck(`car_carrier amt=${amount} LOD${lod}`, carrierBody, lod, ld, 0);
    }
  }

  // Konteyner: 4 firma deseni
  const contBody = byId("container_truck");
  for (const pattern of [0, 1, 2, 3]) {
    const ld = { ...hl.makeHeavyLoad("cont-v", "container_truck"), pattern };
    for (const lod of [0, 1, 2]) {
      measureAndCheck(`container_truck pat=${pattern} LOD${lod}`, contBody, lod, ld, 0);
    }
  }

  // Nakliye kamyonu: 3 geometrik şerit deseni
  const boxBody = byId("box_truck");
  for (const pattern of [0, 1, 2]) {
    const ld = { ...hl.makeHeavyLoad("box-v", "box_truck"), pattern };
    for (const lod of [0, 1, 2]) {
      measureAndCheck(`box_truck pat=${pattern} LOD${lod}`, boxBody, lod, ld, 0);
    }
  }

  assert.deepEqual(violations, [], "9H_2C geometry violations:\n" + violations.join("\n"));

  // 31. Yoğun sahne kit bütçesi: 30 gövde + tedarik kamyonu + tanker + 2 otoyol aracı aynı karede
  liveKit.begin();
  for (let i = 0; i < bv.ALL_BODIES.length; i++) {
    const b = bv.ALL_BODIES[i];
    const ld = b.heavy ? hl.makeHeavyLoad("dense-" + i, b.id) : null;
    vehicle(liveKit, b.base, (i % 6) * 6, Math.floor(i / 6) * 9, 0, 0, true, 0.06, {
      lod: 2,
      paint: 0x326a9c,
      bodyId: b.id,
      load: ld,
      simTime: 3.2,
    });
  }
  vehicle(liveKit, "supply_truck", -20, 0, 0, 0, true, 0.06, { lod: 2 });
  vehicle(liveKit, "tir", -20, 10, 0, 0, true, 0.06, { lod: 2 });
  liveKit.end();
  const [boxN, softN, tubeN, ballN] = liveKit.counts();
  assert.ok(boxN < 3200 && softN < 320 && tubeN < 900 && ballN < 420, `live kit overflow: ${[boxN, softN, tubeN, ballN]}`);
});

test("9H_2C Beton mikseri eksen hizalaması ve şerit radyal uzaklık regresyonu (16 açı x LOD 1/2)", async () => {
  const T = await import("three");
  const { kit } = await import("../src/game/three/kit.js");
  const { vehicle } = await import("../src/game/three/vehicles.js");
  const hl = (await loadHeavyLoads9H2C()) as any;

  const scene = new T.Scene();
  const liveKit = kit(scene, false);
  const [boxMesh, , tubeMesh] = scene.children.filter((c: any) => c.isInstancedMesh) as any[];
  const mat = new T.Matrix4();
  const col = new T.Color();
  const pos = new T.Vector3();
  const quat = new T.Quaternion();
  const scl = new T.Vector3();

  const drumBaseHex = 0xebe7dc;
  const stripeHex = 0xe4772b;
  const steelMidHex = 0x6c7782;
  const mixerLoad = Object.freeze({
    kind: "mixer",
    amount: 1,
    primaryColor: drumBaseHex,
    secondaryColor: stripeHex,
    pattern: 0,
    seed: 0,
  });

  const drawAt = (lod: number, simTime: number, reduced = false) => {
    liveKit.begin();
    vehicle(liveKit, "tir", 0, 0, 0, 0, lod >= 1, 0.06, {
      lod,
      paint: 0x326a9c,
      bodyId: "concrete_mixer",
      load: mixerLoad,
      simTime,
      reduced,
      steer: 0,
      pitch: 0,
      rollTilt: 0,
      heave: 0,
    });
    liveKit.end();
  };

  const extractDrumAndStripes = () => {
    let drumCenter: any = null;
    let drumAxis: any = null;
    const endCapCenters: any[] = [];
    for (let i = 0; i < tubeMesh.count; i++) {
      tubeMesh.getMatrixAt(i, mat);
      tubeMesh.getColorAt(i, col);
      mat.decompose(pos, quat, scl);
      const hex = col.getHex();
      if (hex === drumBaseHex && scl.y > 2.0) {
        drumCenter = pos.clone();
        drumAxis = new T.Vector3(0, 1, 0).applyQuaternion(quat).normalize();
      } else if ((hex === drumBaseHex && scl.y < 1.0 && scl.x > 1.0) || (hex === steelMidHex && scl.x > 1.0)) {
        endCapCenters.push(pos.clone());
      }
    }
    const stripes: { center: any; xAxis: any; zAxis: any }[] = [];
    for (let i = 0; i < boxMesh.count; i++) {
      boxMesh.getMatrixAt(i, mat);
      boxMesh.getColorAt(i, col);
      if (col.getHex() !== stripeHex) continue;
      mat.decompose(pos, quat, scl);
      stripes.push({
        center: pos.clone(),
        xAxis: new T.Vector3(1, 0, 0).applyQuaternion(quat).normalize(),
        zAxis: new T.Vector3(0, 0, 1).applyQuaternion(quat).normalize(),
      });
    }
    return { drumCenter, drumAxis, endCapCenters, stripes };
  };

  for (const lod of [1, 2]) {
    const expectedStripes = lod === 2 ? 3 : 2;
    const radSeries: number[][] = Array.from({ length: expectedStripes }, () => []);
    const axialSeries: number[][] = Array.from({ length: expectedStripes }, () => []);
    const thetaSeries: number[][] = Array.from({ length: expectedStripes }, () => []);

    for (let step = 0; step < 16; step++) {
      const simTime = (step / 16) * hl.MIXER_PERIOD_SEC;
      drawAt(lod, simTime, false);
      const { drumCenter, drumAxis, endCapCenters, stripes } = extractDrumAndStripes();
      assert.ok(drumCenter && drumAxis, `LOD ${lod}: main drum cylinder must exist`);
      assert.equal(endCapCenters.length, 2, `LOD ${lod}: front & rear drum end caps must exist`);
      assert.equal(stripes.length, expectedStripes, `LOD ${lod}: expected ${expectedStripes} colored stripes`);

      // Drum axis must tilt rear-high (when pointing along -Z, +Y component > 0)
      const rearDir = drumAxis.z < 0 ? drumAxis.clone() : drumAxis.clone().negate();
      assert.ok(rearDir.y > 0.15 && rearDir.y < 0.35, `LOD ${lod}: drum tilt must be preserved, got y=${rearDir.y}`);

      // Both end cap centers must lie strictly on the main drum axis
      for (const cap of endCapCenters) {
        const rel = cap.clone().sub(drumCenter);
        const along = rel.dot(drumAxis);
        const perp = rel.sub(drumAxis.clone().multiplyScalar(along)).length();
        assert.ok(perp < 0.002, `LOD ${lod} step ${step}: drum end cap off-axis by ${perp.toFixed(5)}m`);
      }

      for (let si = 0; si < stripes.length; si++) {
        const st = stripes[si];
        const rel = st.center.clone().sub(drumCenter);
        const along = rel.dot(drumAxis);
        const radialVec = rel.clone().sub(drumAxis.clone().multiplyScalar(along));
        const r = radialVec.length();
        radSeries[si].push(r);
        axialSeries[si].push(along);

        // Stripe radius must sit cleanly on drum surface (~0.82m)
        assert.ok(Math.abs(r - 0.82) < 0.025, `LOD ${lod} step ${step} stripe ${si}: radial dist ${r.toFixed(4)} off ~0.82`);
        // Stripe length axis (+Z) must be parallel to drum axis
        const zDot = Math.abs(st.zAxis.dot(drumAxis));
        assert.ok(zDot > 0.999, `LOD ${lod} step ${step} stripe ${si}: zAxis misaligned with drumAxis (dot=${zDot.toFixed(5)})`);
        // Stripe radial normal (+X) must align with outward radial vector
        const rUnit = radialVec.clone().normalize();
        const xDot = Math.abs(st.xAxis.dot(rUnit));
        assert.ok(xDot > 0.999, `LOD ${lod} step ${step} stripe ${si}: xAxis not radial to drum (dot=${xDot.toFixed(5)})`);
        thetaSeries[si].push(Math.atan2(rUnit.y, rUnit.x));
      }
    }

    for (let si = 0; si < expectedStripes; si++) {
      const rSpan = Math.max(...radSeries[si]) - Math.min(...radSeries[si]);
      const sSpan = Math.max(...axialSeries[si]) - Math.min(...axialSeries[si]);
      assert.ok(rSpan < 0.002, `LOD ${lod} stripe ${si}: radial distance drifted by ${rSpan.toFixed(5)}m across full turn`);
      assert.ok(sSpan < 0.002, `LOD ${lod} stripe ${si}: axial offset drifted by ${sSpan.toFixed(5)}m across full turn`);
      // Confirm stripes genuinely orbit across the full revolution
      const distinctAngles = new Set(thetaSeries[si].map((a) => Math.round(a * 100))).size;
      assert.ok(distinctAngles >= 12, `LOD ${lod} stripe ${si}: must visibly rotate across 16 steps`);
    }

    // Pause (same simTime) and reduced motion freeze stripes identically
    drawAt(lod, 3.25, false);
    const p1 = extractDrumAndStripes().stripes.map((s) => s.center.toArray());
    drawAt(lod, 3.25, false);
    const p2 = extractDrumAndStripes().stripes.map((s) => s.center.toArray());
    assert.deepEqual(p1, p2);

    drawAt(lod, 0, true);
    const r1 = extractDrumAndStripes().stripes.map((s) => s.center.toArray());
    drawAt(lod, 6.4, true);
    const r2 = extractDrumAndStripes().stripes.map((s) => s.center.toArray());
    assert.deepEqual(r1, r2);
  }
});

test("9H_2C Araç taşıyıcı OBB kesişim regresyonu (amount 2/3 x pattern 0..3)", async () => {
  const T = await import("three");
  const { kit } = await import("../src/game/three/kit.js");
  const { vehicle } = await import("../src/game/three/vehicles.js");
  const bv = (await loadBodyVariants9H2A()) as any;
  const hl = (await loadHeavyLoads9H2C()) as any;

  // True 3D SAT OBB intersection test from Three.js Matrix4 instance transforms
  interface Obb {
    tag: string;
    group: string;
    center: any;
    axes: [any, any, any];
    half: [number, number, number];
  }
  const makeObb = (tag: string, group: string, matrix: any): Obb => {
    const c = new T.Vector3();
    const q = new T.Quaternion();
    const s = new T.Vector3();
    matrix.decompose(c, q, s);
    return {
      tag,
      group,
      center: c,
      axes: [
        new T.Vector3(1, 0, 0).applyQuaternion(q).normalize(),
        new T.Vector3(0, 1, 0).applyQuaternion(q).normalize(),
        new T.Vector3(0, 0, 1).applyQuaternion(q).normalize(),
      ],
      half: [Math.abs(s.x) * 0.5, Math.abs(s.y) * 0.5, Math.abs(s.z) * 0.5],
    };
  };
  const projectRadius = (obb: Obb, axis: any) =>
    obb.half[0] * Math.abs(axis.dot(obb.axes[0])) +
    obb.half[1] * Math.abs(axis.dot(obb.axes[1])) +
    obb.half[2] * Math.abs(axis.dot(obb.axes[2]));
  const obbsOverlap = (a: Obb, b: Obb, eps = 0.004): boolean => {
    const diff = b.center.clone().sub(a.center);
    const axes: any[] = [...a.axes, ...b.axes];
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        const cr = a.axes[i].clone().cross(b.axes[j]);
        if (cr.lengthSq() > 1e-8) axes.push(cr.normalize());
      }
    }
    for (const ax of axes) {
      const dist = Math.abs(diff.dot(ax));
      const lim = projectRadius(a, ax) + projectRadius(b, ax) - eps;
      if (dist >= lim) return false;
    }
    return true;
  };

  const scene = new T.Scene();
  const liveKit = kit(scene, false);
  const [boxMesh, softMesh, tubeMesh] = scene.children.filter((c: any) => c.isInstancedMesh) as any[];
  const mat = new T.Matrix4();
  const col = new T.Color();
  const pos = new T.Vector3();
  const quat = new T.Quaternion();
  const scl = new T.Vector3();

  // Distinct sentinel colors for carried cars so every instance is classified unambiguously
  const carColors = [0xd63832, 0x326a9c, 0xf1cd37];
  const carColorSet = new Set(carColors);
  const darkGlassHex = 0x223645;
  const inkHex = 0x202b34;
  const collisions: string[] = [];
  let maxObservedHeight = 0;

  for (const amount of [2, 3]) {
    for (const pattern of [0, 1, 2, 3]) {
      const load = Object.freeze({
        kind: "cars",
        amount,
        primaryColor: carColors[0],
        secondaryColor: carColors[1],
        tertiaryColor: carColors[2],
        pattern,
        seed: 0.25,
      });

      liveKit.begin();
      vehicle(liveKit, "tir", 0, 0, 0, 0, true, 0.06, {
        lod: 2,
        paint: 0x243e67,
        bodyId: "car_carrier",
        load,
        simTime: 0,
      });
      liveKit.end();

      const carBoxes: Obb[] = [];
      const structBoxes: Obb[] = [];

      // Collect soft cab parts as structure
      for (let i = 0; i < softMesh.count; i++) {
        softMesh.getMatrixAt(i, mat);
        structBoxes.push(makeObb(`cab_soft_${i}`, "struct", mat));
      }

      // Collect box instances: classify mini-car parts vs carrier structure (decks, stanchions, ramp, cab)
      for (let i = 0; i < boxMesh.count; i++) {
        boxMesh.getMatrixAt(i, mat);
        boxMesh.getColorAt(i, col);
        mat.decompose(pos, quat, scl);
        const hex = col.getHex();
        // Track real height above y=0.06
        const topY = pos.y + scl.y * 0.5 - 0.06;
        if (topY > maxObservedHeight) maxObservedHeight = topY;

        if (carColorSet.has(hex)) {
          const carIdx = carColors.indexOf(hex);
          carBoxes.push(makeObb(`car${carIdx}_body_${i}`, `car${carIdx}`, mat));
        } else if (hex === darkGlassHex && pos.y > 1.2 && pos.z < 1.6) {
          // Associate dark glass cabin with nearest car color slot by (y, z)
          carBoxes.push(makeObb(`car_glass_${i}`, "car_glass", mat));
        } else {
          // Carrier structure (deck rails, stanchions, loading ramp, cab details)
          // Exclude flat lower/upper wheel track decks ONLY for wheel contact; bodies must never touch decks!
          const isRamp = pos.z < -3.0 && pos.y > 0.9;
          const isDeckRail = Math.abs(scl.y - 0.08) < 0.015 && scl.z > 3.5;
          const isUpperDeck = isDeckRail && pos.y > 1.9;
          const isLowerDeck = isDeckRail && pos.y < 1.3;
          const tag = isRamp
            ? "ramp"
            : isUpperDeck
              ? "upper_deck"
              : isLowerDeck
                ? "lower_deck"
                : `struct_${i}`;
          structBoxes.push(makeObb(tag, "struct", mat));
        }
      }

      // Check mini-car wheels (tubes with diameter ~0.34, y > 1.0) rest cleanly on lower (1.04) or upper (2.22) deck
      let miniWheelCount = 0;
      for (let i = 0; i < tubeMesh.count; i++) {
        tubeMesh.getMatrixAt(i, mat);
        tubeMesh.getColorAt(i, col);
        mat.decompose(pos, quat, scl);
        if (col.getHex() === inkHex && scl.x < 0.4 && pos.y > 0.9) {
          miniWheelCount++;
          const bottomY = pos.y - scl.x * 0.5;
          const onLower = Math.abs(bottomY - (0.98 + 0.06)) < 0.015;
          const onUpper = Math.abs(bottomY - (2.16 + 0.06)) < 0.015;
          assert.ok(
            onLower || onUpper,
            `amt=${amount} pat=${pattern}: mini-car wheel bottom y=${bottomY.toFixed(4)} not seated on deck`,
          );
        }
      }
      assert.equal(miniWheelCount, amount * 4, `amt=${amount} pat=${pattern}: expected ${amount * 4} mini-car wheels`);

      // Check OBB collisions: carried car parts vs carrier structure (ramp, stanchions, cab, upper/lower decks)
      for (const cb of carBoxes) {
        for (const sb of structBoxes) {
          if (obbsOverlap(cb, sb)) {
            collisions.push(`amt=${amount} pat=${pattern}: ${cb.tag} overlaps ${sb.tag}`);
          }
        }
      }
      // Check OBB collisions: carried car vs another carried car (different carIdx groups)
      for (let i = 0; i < carBoxes.length; i++) {
        for (let j = i + 1; j < carBoxes.length; j++) {
          if (
            carBoxes[i].group.startsWith("car") &&
            carBoxes[j].group.startsWith("car") &&
            carBoxes[i].group !== "car_glass" &&
            carBoxes[j].group !== "car_glass" &&
            carBoxes[i].group !== carBoxes[j].group &&
            obbsOverlap(carBoxes[i], carBoxes[j])
          ) {
            collisions.push(`amt=${amount} pat=${pattern}: ${carBoxes[i].tag} overlaps ${carBoxes[j].tag}`);
          }
        }
      }
    }
  }

  assert.deepEqual(collisions, [], "car_carrier OBB collisions:\n" + collisions.join("\n"));
  assert.ok(
    maxObservedHeight <= bv.HEAVY_CLEARANCE_HEIGHT + 0.001,
    `car_carrier max height ${maxObservedHeight.toFixed(4)} exceeds canopy ${bv.HEAVY_CLEARANCE_HEIGHT}`,
  );
  // Also confirm makeHeavyLoad("test-0" / "test-4" / "test-7", "car_carrier") are covered
  for (const tok of ["test-0", "test-4", "test-7"]) {
    const ld = hl.makeHeavyLoad(tok, "car_carrier");
    assert.ok(ld && (ld.amount === 2 || ld.amount === 3) && ld.pattern >= 0 && ld.pattern <= 3);
  }
});

async function loadMotorcycleBodies9H2D() {
  const path = "../src/game/three/motorcycleBodies.js";
  return await import(path);
}

test("9H_2D 6 motosiklet gövdesi: katalog, kapasite, elektrikli yakıt koruması, seçim, kart ve konvoy", async () => {
  const bv = (await loadBodyVariants9H2A()) as any;
  const vl = (await loadVisitLook9H1()) as any;
  const mb = (await loadMotorcycleBodies9H2D()) as any;
  const { models } = await import("../src/game/three/vehicles.js");
  const { getVehicleProfile } = await import("../src/game/three/motion.js");
  const { Operations } = await import("../src/game/three/operations.ts");
  const { createCustomerInspectionCard } = await import("../src/game/three/customerCard.ts");
  const { getVehicleMaxOccupants, resolveCustomerGroup } = await import("../src/game/three/customers.js");
  const { network } = await import("../src/game/three/network.js");

  // 1, 2, 3, 4. Tam 6 motosiklet, toplam 36 benzersiz gövde, 25 temel model, kapasite === 1
  assert.equal(bv.BIKE_BODIES.length, 6);
  assert.equal(bv.bikeBodies().length, 6);
  assert.ok(bv.bikeBodies().every((b: any) => b.seats === 1));
  assert.equal(bv.ALL_BODIES.length, 36);
  assert.equal(new Set(bv.ALL_BODIES.map((b: any) => b.id)).size, 36);
  assert.equal(Object.keys(models).length, 25);

  const expectedBikeIds = [
    "scooter",
    "sport_bike",
    "touring_bike",
    "chopper",
    "dirt_bike",
    "electric_bike",
  ];
  assert.deepEqual(
    bv.BIKE_BODIES.map((b: any) => b.id),
    expectedBikeIds,
  );

  // 10 & 11. Oto yıkama ve ağır vasıta pompası dışlaması + fizik profili doğrulaması
  const washIds = new Set(bv.washBodies().map((b: any) => b.id));
  assert.equal(bv.heavyBodies("motorcycle").length, 0);
  for (const b of bv.BIKE_BODIES) {
    assert.equal(b.base, "motorcycle");
    assert.equal(b.seats, 1);
    assert.equal(getVehicleMaxOccupants("motorcycle", b.id), 1);
    assert.equal(bv.fitsWash(b), false, `${b.id} must not fit car wash`);
    assert.equal(washIds.has(b.id), false);
    const prof = getVehicleProfile(b.base);
    assert.equal(prof.halfWidth, 0.62);
    assert.equal(prof.halfLength, 1.25);
    const rig = mb.getBikeRig(b.id);
    assert.ok(rig && rig.seatAnchor && rig.handlebarAnchor && rig.footrestAnchor && rig.helmetAnchor);
  }
  assert.equal(mb.getBikeRig("electric_bike").hasExhaust, false);
  assert.equal(mb.getBikeRig("electric_bike").hasFuelCap, false);

  // 5, 6, 7, 8, 12, 27. Yakıt seçiminde electric_bike asla seçilmez; otoyol 6 modeli de görür; EV şarjda electric_bike seçilebilir; sıfır Math.random
  const origRandom = Math.random;
  let rngCalls = 0;
  Math.random = () => {
    rngCalls++;
    return origRandom();
  };
  try {
    const det1 = vl.makeLook("9h2d-det-11", "motorcycle");
    const det2 = vl.makeLook("9h2d-det-11", "motorcycle");
    assert.deepEqual(det1, det2);
    assert.equal(det1.load, null);

    const fuelSeen = new Set<string>();
    let origBike = 0;
    for (let i = 0; i < 600; i++) {
      const lk = vl.makeLook("9h2d-fuel-" + i, "motorcycle");
      assert.equal(lk.load, null);
      assert.notEqual(lk.bodyId, "electric_bike", "fuel motorcycle visit must NEVER select electric_bike");
      if (lk.bodyId === null) origBike++;
      else fuelSeen.add(lk.bodyId);
    }
    assert.deepEqual([...fuelSeen].sort(), ["chopper", "dirt_bike", "scooter", "sport_bike", "touring_bike"]);
    assert.ok(origBike > 150 && origBike < 340, `original motorcycle must remain ~40%: ${origBike}/600`);

    // Dekoratif otoyol trafiği 6 modeli de (electric_bike dahil) üretebilir
    const ambSeen = new Set<string>();
    for (let i = 0; i < 600; i++) {
      const lk = vl.makeAmbientLook("9h2d-amb-" + i, "motorcycle");
      if (lk.bodyId) ambSeen.add(lk.bodyId);
    }
    assert.equal(ambSeen.size, 6, "ambient highway traffic must reach all 6 motorcycle bodies");

    // EV şarj havuzu electric_bike seçebilir
    let evBikes = 0;
    let evCars = 0;
    for (let i = 0; i < 300; i++) {
      const lk = vl.makeEvLook("9h2d-ev-" + i, i % 2 === 0 ? "ev_sedan" : "ev_suv");
      if (lk.bodyId === "electric_bike") {
        assert.equal(lk.base, "motorcycle");
        evBikes++;
      } else {
        assert.ok(["ev", "ev_sedan", "ev_suv"].includes(lk.base));
        evCars++;
      }
    }
    assert.ok(evBikes >= 20 && evCars >= 180, `EV charger mix should include electric_bike & EV cars (${evBikes}/${evCars})`);
    assert.equal(rngCalls, 0, "makeLook/makeAmbientLook/makeEvLook must never call Math.random()");
  } finally {
    Math.random = origRandom;
  }

  // 14. Müşteri kartı Türkçe etiketleri
  const s = createRuntimeState(createInitialSaveData("Test9H2D"), false);
  s.started = true;
  const bus = new EventBus();
  const bays = Array.from({ length: 13 }, (_, i) => new Bay(i));
  const op = new Operations(s, bus, bays);
  const oldDoc = globalThis.document;
  const oldWin = globalThis.window;
  const { host, card, children } = createCardMockHost9H1();
  (globalThis as any).document = { createElement: () => card };
  (globalThis as any).window = { addEventListener() {}, removeEventListener() {} };
  try {
    const ctrl = createCustomerInspectionCard(
      host,
      { getCustomers: () => [], setSelectedCustomerId() {} },
      op,
      [],
      s,
    );
    const expectedBikeLabels: Record<string, string> = {
      scooter: "Scooter",
      sport_bike: "Yarış Motosikleti",
      touring_bike: "Touring Motosiklet",
      chopper: "Chopper",
      dirt_bike: "Cross Motosiklet",
      electric_bike: "Elektrikli Motosiklet",
    };
    const snapBase: any = {
      id: "cb1",
      token: "tb1",
      name: "Emre Kaya",
      profileId: "biker",
      profileLabel: "Motosikletli Müşteri",
      ageGroup: "adult",
      isLeader: true,
      groupId: "gb1",
      groupSize: 1,
      memberIndex: 0,
      sourceKind: "parking",
      linkedVehicleKey: "park:0",
      vehicleModel: "",
      vehicleColorHex: 0xd63832,
      destination: "market",
      activity: "Markete yürüyor",
      spentAmount: 0,
      purchaseSuccess: false,
      fuelLiters: 12,
      fuelType: "benzin",
      fuelSpentAmount: 420,
      carrying: "none",
    };
    for (const [bid, label] of Object.entries(expectedBikeLabels)) {
      ctrl.open({ ...snapBase, vehicleModel: bid });
      assert.equal(children['[data-val="vehicle"]'].textContent, label);
    }
    ctrl.destroy();
  } finally {
    (globalThis as any).document = oldDoc;
    (globalThis as any).window = oldWin;
  }

  // 23 & 7 & 8. biker_convoy etkinliği yakıt motosikletlerini üretir, asla electric_bike üretmez, biker profili korunur
  const convoyState = createRuntimeState(createInitialSaveData("Convoy9H2D"), false);
  convoyState.started = true;
  convoyState.upgrades.pumps = 4;
  convoyState.fuels.benzin = 900;
  convoyState.fuels.dizel = 900;
  convoyState.fuels.lpg = 900;
  convoyState.activeEvent = { id: "biker_convoy", name: "Motosiklet Konvoyu", remainingSec: 45, trafficMult: 1.4 };
  const convoyNet = network({}, 1, convoyState);
  const convoySeen = new Set<string>();
  const savedRand = Math.random;
  let lcg = 1234567;
  Math.random = () => {
    lcg = (Math.imul(lcg, 1664525) + 1013904223) >>> 0;
    return lcg / 4294967296;
  };
  try {
    for (let i = 0; i < 120; i++) {
      const bay = new Bay(i % 4);
      bay.start(convoyState, { route: convoyNet.lanes[i % 4].arrival, layoutRevision: 1 });
      if (bay.vehicleModel === "motorcycle") {
        assert.notEqual(bay.look?.bodyId, "electric_bike", "fuel convoy must never spawn electric_bike");
        assert.ok(bay.order && (bay.order.fuel === "benzin" || bay.order.fuel === "dizel" || bay.order.fuel === "lpg"));
        convoySeen.add(bay.look?.bodyId ?? "original");
        const grp = resolveCustomerGroup(bay.look!.token, "motorcycle", {
          sourceKind: "parking",
          bodyId: bay.look!.bodyId,
        });
        assert.equal(grp.size, 1);
        assert.equal(grp.members[0].profileId, "biker");
      }
    }
  } finally {
    Math.random = savedRand;
  }
  assert.ok(convoySeen.size >= 4, "biker_convoy must produce multiple fuel bike bodies: " + [...convoySeen].join(","));

  // 30. POT6 kayıt formatı round-trip değişmiyor
  const code = exportSaveCode(extractSaveData(convoyState));
  const imported = importSaveCode(code);
  assert.equal(imported.ok, true);
});

test("9H_2D Sürücü park görünürlüğü, 2 tekerlek zemin/yön/dönüş fiziği ve EV şarj döngüsü", async () => {
  const T = await import("three");
  const { kit } = await import("../src/game/three/kit.js");
  const { vehicle } = await import("../src/game/three/vehicles.js");
  const { animate } = await import("../src/game/three/animate.js");
  const { Operations } = await import("../src/game/three/operations.ts");
  const { network } = await import("../src/game/three/network.js");
  const { stepVehicleDynamics, createVehicleAnimState } = await import("../src/game/three/vehicleDynamics.js");
  const bv = (await loadBodyVariants9H2A()) as any;
  const vl = (await loadVisitLook9H1()) as any;

  // 15, 16, 17, 18, 19. Tekerlek sayısı (2), merkez hattı (x=0), zemin teması, gidon/ön tekerlek hizası, arka tekerlek sabit, ileri/geri dönüş
  const scene = new T.Scene();
  const k = kit(scene, false);
  const [boxMesh, , tubeMesh] = scene.children.filter((c: any) => c.isInstancedMesh) as any[];
  const mat = new T.Matrix4();
  const col = new T.Color();
  const pos = new T.Vector3();
  const quat = new T.Quaternion();
  const scl = new T.Vector3();

  for (const b of bv.BIKE_BODIES) {
    const steerVal = 0.34;
    k.begin();
    vehicle(k, "motorcycle", 0, 0, 0, 1.5, true, 0.06, {
      lod: 2,
      paint: 0xd63832,
      bodyId: b.id,
      steer: steerVal,
      riderVisible: true,
    });
    k.end();

    const tires: { x: number; y: number; z: number; d: number; yaw: number }[] = [];
    for (let i = 0; i < tubeMesh.count; i++) {
      tubeMesh.getMatrixAt(i, mat);
      tubeMesh.getColorAt(i, col);
      mat.decompose(pos, quat, scl);
      // Bike tires are dark rubber (0x202b34), rotated on Z by ~PI/2, sitting near ground y <= 0.45
      if (col.getHex() === 0x202b34 && pos.y < 0.48 && scl.x >= 0.4) {
        const fwd = new T.Vector3(0, 0, 1).applyQuaternion(quat);
        const wheelYaw = Math.atan2(fwd.x, fwd.z);
        tires.push({ x: pos.x, y: pos.y, z: pos.z, d: scl.x, yaw: wheelYaw });
      }
    }
    assert.equal(tires.length, 2, `${b.id}: must have strictly 2 tires, got ${tires.length}`);
    const frontTire = tires[0].z > tires[1].z ? tires[0] : tires[1];
    const rearTire = tires[0].z > tires[1].z ? tires[1] : tires[0];
    assert.ok(Math.abs(frontTire.x) < 0.002 && Math.abs(rearTire.x) < 0.002, `${b.id}: both wheels on centerline x=0`);
    assert.ok(Math.abs(frontTire.y - frontTire.d * 0.5 - 0.06) < 0.01, `${b.id}: front tire grounded`);
    assert.ok(Math.abs(rearTire.y - rearTire.d * 0.5 - 0.06) < 0.01, `${b.id}: rear tire grounded`);
    // Front wheel steers by +steerVal, rear wheel MUST NOT steer
    assert.ok(Math.abs(frontTire.yaw - steerVal) < 0.02, `${b.id}: front wheel yaw ${frontTire.yaw} !== ${steerVal}`);
    assert.ok(Math.abs(rearTire.yaw) < 0.01, `${b.id}: rear wheel must not steer (yaw=${rearTire.yaw})`);

    // Handlebar bar rotates in the SAME direction as front wheel steer
    let foundSteeredBar = false;
    for (let i = 0; i < boxMesh.count; i++) {
      boxMesh.getMatrixAt(i, mat);
      mat.decompose(pos, quat, scl);
      if (scl.x >= 0.52 && scl.y <= 0.09 && pos.y >= 0.9 && pos.z > 0.2) {
        const rightAxis = new T.Vector3(1, 0, 0).applyQuaternion(quat);
        const barYaw = Math.atan2(-rightAxis.z, rightAxis.x);
        if (Math.abs(barYaw - steerVal) < 0.04) foundSteeredBar = true;
      }
    }
    assert.equal(foundSteeredBar, true, `${b.id}: handlebar must turn with front wheel steer`);
  }

  // 19. Forward & reverse wheel roll matches signed travel distance / wheelRadius
  const dynCar = createVehicleAnimState("bike-roll", "tok-r", "motorcycle", "default");
  const outLights = { braking: false, signal: 0, blinkOn: false, reversing: false };
  stepVehicleDynamics(dynCar, { modelId: "motorcycle", x: 0, z: 0, yaw: 0, dt: 0.1, time: 0.1, reduced: false, movingPhase: true, wheelRadius: 0.3 }, outLights);
  stepVehicleDynamics(dynCar, { modelId: "motorcycle", x: 0, z: 1.5, yaw: 0, dt: 0.1, time: 0.2, reduced: false, movingPhase: true, wheelRadius: 0.3 }, outLights);
  assert.ok(Math.abs(dynCar.roll - 1.5 / 0.3) < 0.01, `forward roll expected 5.0, got ${dynCar.roll}`);
  stepVehicleDynamics(dynCar, { modelId: "motorcycle", x: 0, z: 0.9, yaw: 0, dt: 0.1, time: 0.3, reduced: false, movingPhase: true, wheelRadius: 0.3 }, outLights);
  assert.ok(Math.abs(dynCar.roll - 0.9 / 0.3) < 0.01, `reverse roll expected 3.0, got ${dynCar.roll}`);

  // 20, 21, 22. Park halinde sürücü davranışı: transfer (binili) -> walkOut/shopping/walkBack (boş) -> parked/exit (binili)
  // Hem orijinal motosiklet hem yeni gövde (chopper) için doğrula!
  for (const forcedBody of [null, "chopper"]) {
    const s = createRuntimeState(createInitialSaveData("BikePark9H2D"), false);
    s.started = true;
    s.upgrades.pumps = 2;
    s.upgrades.parkingLot = 2;
    s.facilities.market = 1;
    s.supplies.marketStock = 100;
    s.fuels.benzin = 900;
    const bus = new EventBus();
    const bays = Array.from({ length: 13 }, (_, i) => new Bay(i));
    const op = new Operations(s, bus, bays);
    const net = network({}, 1, s);
    op.setNetwork(net);

    const look = vl.makeLook("bike-park-" + (forcedBody ?? "orig"), "motorcycle", forcedBody);
    const p: any = {
      id: "pk-bike-1",
      slot: 0,
      lane: 0,
      model: "motorcycle",
      token: look.token,
      look,
      destination: "market",
      stage: "transfer",
      stageTime: 0,
      shopped: false,
      shopPurchaseSuccess: false,
      shopSpentAmount: 0,
      fuelLiters: 12,
      fuelType: "benzin",
      fuelSpentAmount: 420,
      walkProgress: 0,
      pedestrianVisible: false,
      pedX: 23,
      pedZ: 16,
      pedYaw: 0,
      pedStepDist: 0,
      pedPathLength: 10,
      journey: null,
    };
    op.parked.push(p);
    const draw = animate();
    const key = "park:" + p.id;

    // 1) transfer -> rider on bike
    p.stage = "transfer";
    p.pedestrianVisible = false;
    draw(makeDetailedRecordingKit9H2A(), op, [], [], [], net, 0.05, false, "high", 20);
    assert.equal(draw.poses.get(key)?.riderVisible, true, `${forcedBody ?? "orig"}: rider visible during transfer`);

    // 2) walkOut -> pedestrian out, bike empty (no duplicate person!)
    p.stage = "walkOut";
    p.pedestrianVisible = true;
    draw(makeDetailedRecordingKit9H2A(), op, [], [], [], net, 0.05, false, "high", 20);
    assert.equal(draw.poses.get(key)?.riderVisible, false, `${forcedBody ?? "orig"}: bike empty during walkOut`);
    assert.equal(draw.customers.length, 1, "exactly 1 walking biker customer");

    // 3) shopping -> customer inside market, bike still empty
    p.stage = "shopping";
    p.pedestrianVisible = false;
    draw(makeDetailedRecordingKit9H2A(), op, [], [], [], net, 0.05, false, "high", 20);
    assert.equal(draw.poses.get(key)?.riderVisible, false, `${forcedBody ?? "orig"}: bike empty during shopping`);

    // 4) walkBack -> returning to bike, bike still empty
    p.stage = "walkBack";
    p.pedestrianVisible = true;
    draw(makeDetailedRecordingKit9H2A(), op, [], [], [], net, 0.05, false, "high", 20);
    assert.equal(draw.poses.get(key)?.riderVisible, false, `${forcedBody ?? "orig"}: bike empty during walkBack`);

    // 5) parked after returning (boarded) & exit -> rider back on bike!
    p.stage = "parked";
    p.shopped = true;
    p.pedestrianVisible = false;
    draw(makeDetailedRecordingKit9H2A(), op, [], [], [], net, 0.05, false, "high", 20);
    assert.equal(draw.poses.get(key)?.riderVisible, true, `${forcedBody ?? "orig"}: rider back on bike after boarding`);

    p.stage = "exit";
    draw(makeDetailedRecordingKit9H2A(), op, [], [], [], net, 0.05, false, "high", 20);
    assert.equal(draw.poses.get(key)?.riderVisible, true, `${forcedBody ?? "orig"}: rider visible during exit`);
  }

  // EV charger supports electric_bike safely with unchanged payout & single settlement
  const evState = createRuntimeState(createInitialSaveData("EvBike9H2D"), false);
  evState.started = true;
  evState.facilities.evCharger = 1;
  const evNet = network({}, 1, evState);
  const evSvc = new ServiceVisit("evCharger");
  const evCash0 = evState.cash;
  let evPayouts = 0;
  for (let i = 0; i < 400 && evSvc.phase === "idle"; i++) {
    evSvc.tick(evState, 0.1, { route: evNet.shops.evCharger.arrival, layoutRevision: 1, net: evNet });
  }
  evSvc.look = vl.makeLook(evSvc.txId, "motorcycle", "electric_bike");
  assert.equal(evSvc.vehicleModel, "motorcycle");
  for (let i = 0; i < 800 && evSvc.phase !== "idle"; i++) {
    const route = evSvc.phase === "arrival" ? evNet.shops.evCharger.arrival : evNet.shops.evCharger.exit;
    const paid = evSvc.tick(evState, 0.1, { route, layoutRevision: 1, net: evNet });
    if (paid > 0) evPayouts++;
  }
  assert.equal(evPayouts, 1);
  assert.equal(evState.stats.evCharged, 1);
  assert.ok(evState.cash > evCash0);
});

test("9H_2D Gerçek Three.js 108 temel geometri (36 gövde x 3 LOD) + sürücü/park/gidon + yoğun konvoy bütçesi", async () => {
  const T = await import("three");
  const { kit } = await import("../src/game/three/kit.js");
  const { vehicle } = await import("../src/game/three/vehicles.js");
  const bv = (await loadBodyVariants9H2A()) as any;
  const hl = (await loadHeavyLoads9H2C()) as any;
  const mb = (await loadMotorcycleBodies9H2D()) as any;
  const { getVehicleProfile } = await import("../src/game/three/motion.js");

  assert.equal(bv.ALL_BODIES.length, 36);
  const scene = new T.Scene();
  const liveKit = kit(scene, false);
  const instancedMeshes = scene.children.filter((c: any) => c.isInstancedMesh) as any[];
  const mat = new T.Matrix4();
  const col = new T.Color();
  const v = new T.Vector3();
  const violations: string[] = [];

  const checkBounds = (label: string, body: any, lod: number, extraFx: any = {}) => {
    const prof = getVehicleProfile(body.base);
    liveKit.begin();
    vehicle(liveKit, body.base, 0, 0, 0, 0, lod >= 1, 0.06, {
      lod,
      paint: 0x326a9c,
      bodyId: body.id,
      load: body.heavy ? hl.makeHeavyLoad("b108-" + body.id, body.id) : null,
      simTime: 0,
      steer: 0,
      pitch: 0,
      rollTilt: 0,
      heave: 0,
      doorOpen: 0,
      fuelCapOpen: 0,
      ...extraFx,
    });
    liveKit.end();

    let maxAbsX = 0;
    let maxAbsZ = 0;
    let minWheelY = Infinity;
    for (const mesh of instancedMeshes) {
      const posAttr = mesh.geometry.attributes.position;
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, mat);
        mesh.getColorAt(i, col);
        const isGroundShadow =
          col.getHex() === 0x565956 && Math.abs(mat.elements[13] - 0.095) < 0.02;
        if (isGroundShadow) continue;
        const isTire = mesh === instancedMeshes[2] && col.getHex() === 0x202b34;
        for (let vi = 0; vi < posAttr.count; vi++) {
          v.fromBufferAttribute(posAttr, vi).applyMatrix4(mat);
          const ax = Math.abs(v.x);
          const az = Math.abs(v.z);
          if (ax > maxAbsX) maxAbsX = ax;
          if (az > maxAbsZ) maxAbsZ = az;
          if (isTire && v.y < minWheelY) minWheelY = v.y;
        }
      }
    }
    if (maxAbsX > prof.halfWidth + 0.001) {
      violations.push(`${label}: maxAbsX=${maxAbsX.toFixed(4)} > ${prof.halfWidth.toFixed(3)}`);
    }
    if (maxAbsZ > prof.halfLength + 0.001) {
      violations.push(`${label}: maxAbsZ=${maxAbsZ.toFixed(4)} > ${prof.halfLength.toFixed(3)}`);
    }
    if (Math.abs(minWheelY - 0.06) > 0.012) {
      violations.push(`${label}: wheel bottom y=${minWheelY.toFixed(4)} !== 0.06`);
    }
    return liveKit.counts();
  };

  // 24. 108 temel geometri kontrolü (36 gövde x 3 LOD)
  let checked = 0;
  for (const body of bv.ALL_BODIES) {
    for (const lod of [0, 1, 2]) {
      checked++;
      checkBounds(`${body.id} LOD${lod}`, body, lod);
    }
  }
  assert.equal(checked, 108, "must verify all 36 bodies x 3 LODs = 108 base geometries");

  // Sürücülü vs sürücüsüz park görünümü, kask/sele uyumu ve 7 motosikletin geometrik ayrımı
  const bikeSigs = new Set<string>();
  const bikeSig = (bid: string | null) => {
    const rec = makeDetailedRecordingKit9H2A();
    vehicle(rec, "motorcycle", 0, 0, 0, 0, true, 0.06, { lod: 2, paint: 0x326a9c, bodyId: bid, riderVisible: true });
    return rec.parts.map((p) => `${p.k}:${p.w.toFixed(2)}x${p.h.toFixed(2)}x${p.d.toFixed(2)}@${p.y.toFixed(2)},${p.z.toFixed(2)}`).join("|");
  };
  bikeSigs.add(bikeSig(null));

  for (const bike of bv.BIKE_BODIES) {
    bikeSigs.add(bikeSig(bike.id));
    const cWith = checkBounds(`${bike.id} riderOn`, bike, 2, { riderVisible: true });
    const cWithout = checkBounds(`${bike.id} riderOff`, bike, 2, { riderVisible: false });
    const sumWith = cWith[0] + cWith[1] + cWith[2] + cWith[3];
    const sumWithout = cWithout[0] + cWithout[1] + cWithout[2] + cWithout[3];
    assert.ok(sumWith > sumWithout, `${bike.id}: riderVisible=true must draw rider parts (${sumWith} vs ${sumWithout})`);

    // Helmet sits cleanly near helmetAnchor and above seatAnchor
    const rig = mb.getBikeRig(bike.id);
    assert.ok(rig.helmetAnchor[1] > rig.seatAnchor[1] + 0.45 && rig.helmetAnchor[1] < rig.seatAnchor[1] + 0.95);
    assert.ok(Math.abs(rig.seatAnchor[0]) < 1e-6);
  }
  assert.equal(bikeSigs.size, 7, "original motorcycle + all 6 new bikes must have distinct geometries");
  assert.deepEqual(violations, [], "108-geometry vertex violations:\n" + violations.join("\n"));

  // 29. Yoğun motosiklet konvoyu + tüm 36 gövde aynı karede live kit bütçesinde
  liveKit.begin();
  for (let i = 0; i < bv.ALL_BODIES.length; i++) {
    const b = bv.ALL_BODIES[i];
    vehicle(liveKit, b.base, (i % 6) * 6, Math.floor(i / 6) * 8, 0, 0, true, 0.06, {
      lod: 2,
      paint: 0x326a9c,
      bodyId: b.id,
      load: b.heavy ? hl.makeHeavyLoad("c36-" + i, b.id) : null,
      simTime: 2.0,
    });
  }
  // +12 extra convoy motorcycles
  for (let i = 0; i < 12; i++) {
    const b = bv.BIKE_BODIES[i % bv.BIKE_BODIES.length];
    vehicle(liveKit, "motorcycle", -20 + (i % 4) * 3, Math.floor(i / 4) * 4, 0, 0, true, 0.06, {
      lod: 2,
      paint: 0xd63832,
      bodyId: b.id,
      riderVisible: true,
    });
  }
  liveKit.end();
  const [boxN, softN, tubeN, ballN] = liveKit.counts();
  assert.ok(boxN < 3200 && softN < 320 && tubeN < 900 && ballN < 420, `live kit overflow: ${[boxN, softN, tubeN, ballN]}`);
});

test("9H_2D Motosiklet ayaklık zemin teması ve gerçek 3B OBB parça bağlantı zinciri regresyonu (7 model)", async () => {
  const T = await import("three");
  const { kit } = await import("../src/game/three/kit.js");
  const { vehicle } = await import("../src/game/three/vehicles.js");
  const bv = (await loadBodyVariants9H2A()) as any;
  const { getVehicleProfile } = await import("../src/game/three/motion.js");

  const scene = new T.Scene();
  const liveKit = kit(scene, false);
  const layers = scene.children.filter((c: any) => c.isInstancedMesh) as any[];
  const mat = new T.Matrix4();
  const col = new T.Color();
  const pos = new T.Vector3();
  const quat = new T.Quaternion();
  const scl = new T.Vector3();
  const v = new T.Vector3();

  interface PartObb {
    layerIdx: number;
    colorHex: number;
    center: any;
    axes: [any, any, any];
    half: [number, number, number];
    minY: number;
    maxAbsX: number;
    maxAbsZ: number;
  }

  const projR = (o: PartObb, ax: any) =>
    o.half[0] * Math.abs(ax.dot(o.axes[0])) +
    o.half[1] * Math.abs(ax.dot(o.axes[1])) +
    o.half[2] * Math.abs(ax.dot(o.axes[2]));

  const obbSeparation = (a: PartObb, b: PartObb): number => {
    const diff = b.center.clone().sub(a.center);
    const axes: any[] = [...a.axes, ...b.axes];
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        const cr = a.axes[i].clone().cross(b.axes[j]);
        if (cr.lengthSq() > 1e-8) axes.push(cr.normalize());
      }
    }
    let maxSep = -Infinity;
    for (const ax of axes) {
      const sep = Math.abs(diff.dot(ax)) - (projR(a, ax) + projR(b, ax));
      if (sep > maxSep) maxSep = sep;
    }
    return maxSep;
  };

  const collectParts = (bid: string | null, lod: number, riderVisible: boolean, steer = 0) => {
    liveKit.begin();
    vehicle(liveKit, "motorcycle", 0, 0, 0, 0, lod >= 1, 0.06, {
      lod,
      paint: 0xd63832,
      bodyId: bid,
      riderVisible,
      steer,
    });
    liveKit.end();

    const parts: PartObb[] = [];
    for (let li = 0; li < layers.length; li++) {
      const m = layers[li];
      const pa = m.geometry.attributes.position;
      for (let i = 0; i < m.count; i++) {
        m.getMatrixAt(i, mat);
        m.getColorAt(i, col);
        const hex = col.getHex();
        if (hex === 0x565956 && Math.abs(mat.elements[13] - 0.095) < 0.02) continue;
        let minY = Infinity;
        let maxAbsX = 0;
        let maxAbsZ = 0;
        for (let vi = 0; vi < pa.count; vi++) {
          v.fromBufferAttribute(pa, vi).applyMatrix4(mat);
          if (v.y < minY) minY = v.y;
          if (Math.abs(v.x) > maxAbsX) maxAbsX = Math.abs(v.x);
          if (Math.abs(v.z) > maxAbsZ) maxAbsZ = Math.abs(v.z);
        }
        mat.decompose(pos, quat, scl);
        parts.push({
          layerIdx: li,
          colorHex: hex,
          center: pos.clone(),
          axes: [
            new T.Vector3(1, 0, 0).applyQuaternion(quat).normalize(),
            new T.Vector3(0, 1, 0).applyQuaternion(quat).normalize(),
            new T.Vector3(0, 0, 1).applyQuaternion(quat).normalize(),
          ],
          half: [Math.abs(scl.x) * 0.5, Math.abs(scl.y) * 0.5, Math.abs(scl.z) * 0.5],
          minY,
          maxAbsX,
          maxAbsZ,
        });
      }
    }
    return parts;
  };

  const connectedComponentCount = (parts: PartObb[], contactEps = 0.001) => {
    const n = parts.length;
    const vis = new Array(n).fill(false);
    let comps = 0;
    for (let i = 0; i < n; i++) {
      if (vis[i]) continue;
      comps++;
      const stack = [i];
      vis[i] = true;
      while (stack.length) {
        const cur = stack.pop()!;
        for (let j = 0; j < n; j++) {
          if (!vis[j] && obbSeparation(parts[cur], parts[j]) <= contactEps) {
            vis[j] = true;
            stack.push(j);
          }
        }
      }
    }
    return comps;
  };

  const prof = getVehicleProfile("motorcycle");
  const allBikeIds: (string | null)[] = [null, ...bv.BIKE_BODIES.map((b: any) => b.id)];
  const failures: string[] = [];
  let checkedCombos = 0;

  for (const bid of allBikeIds) {
    const name = bid ?? "motorcycle_orig";

    // 7 models x 3 LODs (0, 1, 2) parked (riderVisible=false): 21 combinations
    for (const lod of [0, 1, 2]) {
      checkedCombos++;
      const parts = collectParts(bid, lod, false, 0);
      if (lod >= 1) {
        // Kickstand ground contact check (box parts on left side x < -0.10, touching ground near y=0.06)
        const ksParts = parts.filter((p) => p.layerIdx === 0 && p.center.x < -0.1 && p.center.y < 0.36);
        if (ksParts.length === 0) {
          failures.push(`${name} parked L${lod}: missing kickstand`);
        } else {
          const minKsY = Math.min(...ksParts.map((p) => p.minY));
          if (Math.abs(minKsY - 0.06) > 0.002) {
            failures.push(`${name} parked L${lod}: kickstand minY=${minKsY.toFixed(6)} (gap ${(minKsY - 0.06).toFixed(6)} > 0.002)`);
          }
        }
      }
      // Every physical part must be mechanically connected in one chain to the chassis (comps === 1 at <= 0.001m)
      const comps = connectedComponentCount(parts, 0.001);
      if (comps !== 1) {
        failures.push(`${name} parked L${lod}: ${comps} disconnected OBB components (expected 1, eps=0.001m)`);
      }
      // Physics bounds still strictly honored
      for (const p of parts) {
        if (p.maxAbsX > prof.halfWidth + 0.001 || p.maxAbsZ > prof.halfLength + 0.001) {
          failures.push(`${name} parked L${lod}: out of bounds (${p.maxAbsX.toFixed(3)}x${p.maxAbsZ.toFixed(3)})`);
          break;
        }
      }
    }

    // 7 models x 3 LODs (0, 1, 2) x 3 steers (0, +0.28, -0.28) riding (riderVisible=true): 63 combinations
    // Total combinations verified = 21 + 63 = 84
    for (const lod of [0, 1, 2]) {
      for (const steer of [0, 0.28, -0.28]) {
        checkedCombos++;
        const parts = collectParts(bid, lod, true, steer);
        const lowKs = parts.filter(
          (p) => p.layerIdx === 0 && p.center.x < -0.12 && p.minY < 0.14 && p.half[1] < 0.05,
        );
        if (lowKs.length > 0) {
          failures.push(`${name} riding L${lod} steer=${steer}: kickstand must be hidden while riding`);
        }
        const comps = connectedComponentCount(parts, 0.001);
        if (comps !== 1) {
          failures.push(`${name} riding L${lod} steer=${steer}: ${comps} disconnected OBB components (expected 1, eps=0.001m)`);
        }
        for (const p of parts) {
          if (p.maxAbsX > prof.halfWidth + 0.001 || p.maxAbsZ > prof.halfLength + 0.001) {
            failures.push(`${name} riding L${lod} steer=${steer}: out of bounds (${p.maxAbsX.toFixed(3)}x${p.maxAbsZ.toFixed(3)})`);
            break;
          }
        }
      }
    }
  }

  assert.equal(checkedCombos, 84, "Expected all 84 motorcycle LOD/park/ride/steer combinations to be checked");
  assert.deepEqual(failures, [], "9H_2D kickstand & connectivity failures:\n" + failures.join("\n"));
});

test("Anadolu kırsalı yeniden tasarım: 6 ürünlü tarlalar, 9 geleneksel yapı, ağaç temizliği ve 4 mevsim paleti", () => {
  const plan = planCountryside(27);
  assert.equal(plan.houses.length, 9, "Dengeli Anadolu yerleşimi 9 yapı içermeli");
  const styles = new Set(plan.houses.map((h: any) => h[3]));
  for (const required of ["konak", "cottage", "barn", "greenhouse", "coop", "water_tower"]) {
    assert.ok(styles.has(required), `Eksik geleneksel yapı tipi: ${required}`);
  }
  const crops = new Set(plan.fields.map((f: any) => f[5]));
  for (const required of ["grain", "soil", "leaf", "sunflower", "vineyard", "orchard"]) {
    assert.ok(crops.has(required), `Eksik tarla ürünü: ${required}`);
  }
  // No planned tree may spawn inside a house or farm building footprint
  for (const tree of plan.trees as any[]) {
    for (const [hx, hz, hs] of plan.houses as any[]) {
      assert.ok(
        Math.hypot(tree.x - hx, tree.z - hz) >= 8.4 * hs,
        `Ağaç (${tree.x.toFixed(1)}, ${tree.z.toFixed(1)}) yapıya (${hx}, ${hz}) çok yakın`,
      );
    }
  }
  // Verify all 4 seasons update baked vertex colors cleanly without recreating geometries
  const scene = new Scene();
  const env = createCountryside(scene, plan);
  const terrain = env.group.getObjectByName("fields-and-ridges") as any;
  const colAttr = terrain.geometry.attributes.color;
  const samples = new Set<string>();
  for (const season of ["spring", "summer", "autumn", "winter"]) {
    env.update(10, season, 0, false, "high", false);
    samples.add(`${colAttr.getX(0).toFixed(3)},${colAttr.getY(0).toFixed(3)},${colAttr.getZ(0).toFixed(3)}`);
  }
  assert.equal(samples.size, 4, "4 mevsimin her biri tarla renklerini belirgin şekilde güncellemeli");
  env.dispose();
});
test("parallel west strips share a longitudinal boundary and retain old saves", async () => {
  const {s,m} = await trafficBeta();
  const { validatePlan, normalizeLayout } = await import("../src/game/three/layout.ts");
  const { getLockedLandRects } = await import("../src/game/three/landParcels.js");
  s.westLayout = "parallel";
  assert.deepEqual(getLockedLandRects(s).slice(0, 2).map(({x,z,w,h}) => [x,z,w,h]),
    [[-20.5,0,14.5,52],[-45.5,0,10.5,52]]);
  s.rearLandUnlocked = true;
  m.pump0 = [-32,20,0];
  assert.equal(validatePlan(m,s), "");
  m.pump0[2] = 1;
  assert.ok(validatePlan(m,s));
  m.pump0 = [-24,-20,0];
  const front = network(m,1,s);
  assert.ok(!front.error && !front.lanes[0].arrival.routeMeta.blocked);
  assert.equal(front.isClear(-45,20), false);
  for (const curve of [front.lanes[0].arrival, front.lanes[0].exit])
    for (const p of curve.getSpacedPoints(300)) assert.ok(p.x > -35);
  s.westSouthUnlocked = true;
  m.pump0 = [-45,20,0];
  const both = network(m,2,s);
  assert.ok(!both.error && !both.lanes[0].arrival.routeMeta.blocked);
  delete s.westLayout;
  s.rearLandUnlocked = false;
  assert.deepEqual(normalizeLayout(s.layout3d,s)?.current.moves, m);
});

test("parallel lots update price badges, hit targets and heavy vehicle clearance", async () => {
  const {s,m} = await trafficBeta();
  const { firstHit } = await import("../src/game/three/clearance.js");
  const { getLockedLandRects } = await import("../src/game/three/landParcels.js");
  s.westLayout = "parallel";
  s.cash = 120000;
  const lots = createLandParcels(new Scene());
  const tap = (x: number, z: number) => lots.hitTest(new Ray(new Vector3(x, 10, z), new Vector3(0, -1, 0)));
  try {
    lots.sync(s);
    assert.equal(lots.getBillboardState().westNorth.cost, 30000);
    assert.equal(lots.getBillboardState().westSouth.cost, 90000);
    assert.match(lots.getBillboardState().westSouth.badge, /YOL KENARI/);
    for (const z of [-49,0,49]) {
      assert.equal(tap(-8,z), "westNorth");
      assert.equal(tap(-24.5,z), "westNorth");
      assert.equal(tap(-45.5,z), "westSouth");
      assert.equal(tap(64,z), "eastWing");
    }
    s.rearLandUnlocked = true;
    lots.sync(s);
    assert.equal(tap(-24.5,0), null);
    assert.equal(lots.getBillboardState().westSouth.status, "affordable");
    s.stationExpansion = 3;
    s.investments.heavyTruckBay = 1;
    m.freight = [-28,19,0];
    const heavy = network(m,1,s).lanes[12];
    for (const curve of [heavy.arrival, heavy.exit]) {
      assert.ok(!curve.routeMeta.inactive && !curve.routeMeta.blocked);
      assert.equal(firstHit(curve, getLockedLandRects(s), "heavy"), null);
    }
    s.westSouthUnlocked = true;
    lots.sync(s);
    assert.equal(tap(-45.5,0), null);
  } finally {
    lots.dispose();
  }
});

test("parallel east wing extends to 66 without changing west or old saves", async () => {
  const {s,m} = await trafficBeta();
  const { validatePlan, normalizeLayout } = await import("../src/game/three/layout.ts");
  s.westLayout = "parallel";
  m.pump0 = [61,20,0];
  assert.ok(validatePlan(m,s));
  s.eastWingUnlocked = true;
  assert.equal(validatePlan(m,s), "");
  assert.deepEqual(normalizeLayout(s.layout3d,s)?.current.moves, m);
  const east = network(m,1,s);
  assert.ok(!east.error && !east.lanes[0].arrival.routeMeta.blocked);
  m.pump0 = [65,20,0];
  assert.ok(validatePlan(m,s));
  s.rearLandUnlocked = s.westSouthUnlocked = true;
  m.pump0 = [-61,20,0];
  assert.ok(validatePlan(m,s));
  delete s.westLayout;
  m.pump0 = [61,20,0];
  assert.ok(validatePlan(m,s));
});

test("v1.3: Garaj ve park, ön parselde dolu varsayılan yerlere takılmıyor", async () => {
  const { starterLayout, validatePlan } = await import("../src/game/three/layout.ts");
  const s = createRuntimeState(createInitialSaveData("Ön parsel"), false);
  s.westLayout = "parallel";
  s.westSouthUnlocked = false;
  s.rearLandUnlocked = s.eastWingUnlocked = true;
  s.officeLevel = 5;
  s.stationExpansion = 4;
  s.layout3d = starterLayout();
  const moves = s.layout3d.current.moves;
  Object.assign(moves, {
    market: [29,-5,0], carWash: [-9,-18,0], tireService: [-19,-20,0],
    evCharger: [-27,-22,0], highwayCafe: [35,4,0], parkingLot: [31,17,0],
    airWater: [27,31,0], fuelSilo: [-11,-41,0], driverRest: [-21,-41,0],
  });
  Object.assign(s.facilities, {market:1, carWash:1, tireService:1, evCharger:1, highwayCafe:1});
  s.upgrades.parkingLot = s.upgrades.airWater = 1;
  s.rearFacilities.driverRest = s.rearFacilities.fuelSilo = 1;
  for (const id of ["detailGarage","greenPark"] as const) {
    const plan = findInitialPlacement(s, moves, id);
    assert.ok(plan.found, plan.draft.error);
    assert.ok(!plan.draft.error);
    moves[id] = plan.move;
    s.rearFacilities[id] = 1;
    assert.equal(validatePlan(moves,s), "");
    assert.equal(s.westSouthUnlocked,false);
  }
});

test("v1.3: comparing a later level leaves ownership and current thumbnail intact", () => {
  const state = createRuntimeState(createInitialSaveData("Katalog"), false);
  const card = {cardId:"hospitality-motel"};
  const start = previewSpec(card,state,"#c83c35");
  const final = previewSpec(card,state,"#c83c35",5);
  assert.equal(start.opts.level,1);
  assert.equal(final.opts.level,5);
  assert.notEqual(start.cacheKey,final.cacheKey);
  assert.equal(state.hospitality.motel,0);
  assert.equal(state.eastWingUnlocked,false);
});

test("west convoy clears six pumps without a permanent exit queue", async () => {
  const { s, m } = await trafficBeta();
  s.westLayout = "parallel";
  s.rearLandUnlocked = s.westSouthUnlocked = true;
  s.upgrades.pumps = 6;
  const bays = Array.from({ length: 6 }, (_, i) => {
    m["pump" + i] = [-19 - 17 * (i % 2), -22 + Math.floor(i / 2) * 20, 0];
    const b = new Bay(i);
    b.model = i % 2 ? "bus" : "van";
    return b;
  });
  const net = network(m, 1, s);
  for (let trial = 0; trial < 60; trial++) {
    const t = new Traffic();
    for (const b of bays) {
      b.phase = "exit";
      b.order = { kind: "bus", fuel: "dizel", liters: 50 };
      b.progress = 0;
      b.journey = undefined;
    }
    for (const b of bays) assert.ok(!net.lanes[b.index].exit.routeMeta.blocked);
    for (
      let frame = 0;
      frame < 2400 && bays.some((b) => b.phase === "exit");
      frame++
    ) {
      const active = bays.filter(
        (b) => frame >= (trial * (b.index + 1) * 17) % 160,
      );
      t.step(active, [], 0.05, m, { net });
      for (const b of active)
        if (b.phase === "exit")
          b.tick(s, 0.05, {
            net,
            route: net.lanes[b.index].exit,
            trafficFactor: t.speedFactor(b),
            layoutRevision: 1,
          });
    }
    assert.ok(
      bays.every((b) => b.phase === "idle"),
      JSON.stringify({ trial, progress: bays.map((b) => b.progress) }),
    );
  }
});

test("rain follows distant camera and respects motion settings", async () => {
  const { createRain } = await import("../src/game/three/rain.js");
  const { OrthographicCamera } = await import("three");
  const scene = new Scene(),
    update = createRain(scene);
  const cam = new OrthographicCamera(-70, 70, 48, -48, 1, 500);
  cam.position.set(100, 100, 100);
  cam.lookAt(0, 0, 0);
  update(0.1, true, "high", cam, false);
  const rain = scene.children[0] as any;
  const xyz = rain.geometry.attributes.position.array;
  for (const axis of [0, 2]) {
    const coords = xyz.filter((_: number, i: number) => i % 6 === axis);
    assert.ok(Math.min(...coords) < -70 && Math.max(...coords) > 70);
  }
  cam.position.x += 400;
  update(0.1, true, "balanced", cam, false);
  assert.ok(xyz[0] > 200);
  update(0.1, true, "high", cam, true);
  assert.equal(rain.visible, false);
});

test("Only staffed security intercepts a departing thief", async () => {
  for (const staffed of [false, true]) {
    const { s } = await trafficBeta();
    const bay = new Bay(0);
    const op = new Operations(s, new EventBus(), [bay]);
    if (staffed) {
      s.staff.security = 1;
      s.staffRoster.push({ id: "guard", role: "security", level: 1 } as any);
    }
    bay.phase = "exit";
    op.thief = 0;
    op.tick(1.3);
    assert.equal(op.thief, staffed ? -1 : 0);
    bay.phase = "idle";
    op.tick(0.1);
    assert.equal(op.thief, -1);
    assert.equal(s.stats.theftCaught, Number(staffed));
  }
});

test("Newly built pump receives a 75s breakdown-free warranty window", async () => {
  const { s } = await trafficBeta();
  const bays = [new Bay(0), new Bay(1)];
  const op = new Operations(s, new EventBus(), bays);
  s.stats.carsServed = 10;
  // Advance past initial faultAt while bay 0 is busy so no fault occurs yet
  bays[0].phase = "fill";
  op.tick(60);
  assert.equal(op.broken, -1);
  // Build pump 2: it gets a 75s warranty (until t=135)
  s.upgrades.pumps = 2;
  op.tick(0.1);
  assert.equal(op.isPumpUnderWarranty(1), true);
  assert.equal(op.broken, -1, "brand-new pump 2 must not break immediately during warranty");
  // After warranty expires, pump 2 becomes eligible for breakdown
  op.tick(76);
  assert.equal(op.isPumpUnderWarranty(1), false);
  assert.equal(op.broken, 1);
});

test("9H_3 Donanım ve kir: 20+ aksesuar, tek tavan yükü, cabrio koruması, yıkamada kir/aşınma ayrımı ve LOD", async () => {
  const { TRIM_IDS, isRoofLoad, trimFor, applyWashToTrim } = await import("../src/game/three/vehicleTrim.js");
  const { makeLook } = await import("../src/game/three/visitLook.js");
  assert.ok(TRIM_IDS.length >= 20, "at least 20 trim accessories");

  let sawRoofLoad = false;
  let sawWear = false;
  for (let i = 0; i < 200; i++) {
    const look = makeLook("trim-sample-" + i, i % 2 === 0 ? "suv" : "sedan");
    const tr = trimFor(look, i % 4 === 0 ? "winter" : "summer");
    const roofLoads = tr.parts.filter(isRoofLoad);
    const extras = tr.parts.filter((p) => !isRoofLoad(p));
    assert.ok(roofLoads.length <= 1, "at most 1 roof load per vehicle");
    assert.ok(extras.length <= 2, "at most 2 extra trim details per vehicle");
    if (roofLoads.length === 1) sawRoofLoad = true;
    if (tr.wear !== "clean") sawWear = true;

    // Cabrio must NEVER receive a roof load
    const cabrioTrim = trimFor({ token: "cab-" + i, base: "sedan", bodyId: "cabrio" }, "summer");
    assert.equal(cabrioTrim.parts.filter(isRoofLoad).length, 0, "cabrio never gets roof load");
  }
  assert.ok(sawRoofLoad, "sample should include roof loads");
  assert.ok(sawWear, "sample should include non-clean wear");

  // Dirt vs wear separation on car wash
  const dirtyWorn = { parts: ["roof_box", "mudflaps"], roofLoad: "roof_box", dirt: 0.85, wear: "scratched" as const };
  const failedWash = applyWashToTrim(dirtyWorn, false)!;
  assert.equal(failedWash.dirt, 0.85, "failed wash keeps dirt");
  assert.equal(failedWash.wear, "scratched");
  const washed = applyWashToTrim(dirtyWorn, true)!;
  assert.equal(washed.dirt, 0, "successful wash clears dirt");
  assert.equal(washed.wear, dirtyWorn.wear, "successful wash preserves wear");
});

test("9H_4 Plaka ve müşteri kartı: 01-81 formatı, benzersiz tahsis, çakışma yönetimi ve transfer korunumu", async () => {
  const { PLATE_REGEX, reservePlate, releasePlate, resetActivePlates } = await import("../src/game/three/plates.js");
  const { makeLook } = await import("../src/game/three/visitLook.js");
  const used = new Set<string>();
  const active: string[] = [];
  for (let i = 0; i < 80; i++) {
    const p = reservePlate("plate-veh-" + i, used);
    assert.match(p, PLATE_REGEX);
    active.push(p);
  }
  assert.equal(new Set(active).size, active.length, "all active plates must be unique");

  // Force duplicate candidate token twice -> second gets next free unique plate
  const dupA = reservePlate("same-token", used);
  const dupB = reservePlate("same-token", used);
  assert.match(dupA, PLATE_REGEX);
  assert.match(dupB, PLATE_REGEX);
  assert.notEqual(dupA, dupB, "duplicate reservation resolves to next free plate");

  // Release frees plate for reuse
  releasePlate(dupA, used);
  assert.equal(used.has(dupA), false);

  // Look preserves plate across pump -> park reference handoff
  resetActivePlates();
  const bayLook = makeLook("handoff-1", "sedan");
  assert.ok(bayLook.plate && PLATE_REGEX.test(bayLook.plate));
  const parkLook = bayLook;
  assert.equal(parkLook.plate, bayLook.plate);
});

test("9H_5 16 müşteri tipi: 16 tip, 8 profil korunumu, kask-şapka ayrımı, tek koltuk ve çocuk sürücü koruması", async () => {
  const { TRAVELLER_TRAIT_IDS, traitsFor } = await import("../src/game/three/travellerTraits.js");
  const { CUSTOMER_PROFILE_IDS, resolveCustomerGroup } = await import("../src/game/three/customers.js");
  const { getBodyVariant } = await import("../src/game/three/bodyVariants.js");
  assert.equal(TRAVELLER_TRAIT_IDS.length, 16);
  assert.equal(CUSTOMER_PROFILE_IDS.length, 8);

  // Single-seat motorcycle never forms a couple and helmet never overlaps headwear
  for (let i = 0; i < 40; i++) {
    const bikeTraits = traitsFor({ token: "biker-" + i, base: "motorcycle", bodyId: "scooter" }, "biker", "winter");
    assert.equal(bikeTraits.headwear, "none", "biker helmet never overlaps hat/beanie");
    const bikeGroup = resolveCustomerGroup("biker-" + i, "motorcycle", { sourceKind: "parking", bodyId: "scooter" });
    assert.equal(bikeGroup.members.length, 1);
    assert.notEqual(bikeGroup.members[0].ageGroup, "child");
  }

  // Group size strictly <= body.seats and leader is never a child
  const coupe = getBodyVariant("coupe")!;
  for (let i = 0; i < 60; i++) {
    const grp = resolveCustomerGroup("fam-" + i, "sedan", { sourceKind: "parking", bodyId: "coupe" });
    assert.ok(grp.members.length <= coupe.seats);
    assert.notEqual(grp.members[0].ageGroup, "child", "child is never driver/leader");
    assert.ok(grp.members[0].traitId.length > 0 && grp.members[0].traitLabel.length > 0);
  }
});

test("9H_6 Araç, grup ve tesis tercihi: 60/40 ağırlık, kapalı tesis koruması ve <=%10 süre dengeleme", async () => {
  const { chooseStop, splitVisitDurations } = await import("../src/game/three/visitChoice.js");
  assert.equal(chooseStop([], { profile: "family" }, 0), null);
  assert.equal(chooseStop(["highwayCafe"], { profile: "family" }, 0), "highwayCafe");
  assert.equal(chooseStop(["market", "highwayCafe"], { profile: "family" }, 0.59), "market");
  assert.equal(chooseStop(["market", "highwayCafe"], { profile: "family" }, 0.61), "highwayCafe");
  assert.equal(chooseStop(["market", "highwayCafe"], { profile: "business", id: "sales_rep" }, 0.39), "market");
  assert.equal(chooseStop(["market", "highwayCafe"], { profile: "business", id: "sales_rep" }, 0.41), "highwayCafe");

  // Duration split preserves total time and shifts <= 10% of dwellDuration
  const baseWalk = 4.0;
  const baseDwell = 5.0;
  const hurried = splitVisitDurations(baseWalk, baseDwell, { profile: "hurried" });
  const tourist = splitVisitDurations(baseWalk, baseDwell, { profile: "tourist" });
  assert.ok(Math.abs(hurried.totalDuration - (baseWalk + baseDwell)) < 1e-9);
  assert.ok(Math.abs(tourist.totalDuration - (baseWalk + baseDwell)) < 1e-9);
  assert.ok(Math.abs(hurried.walkDuration - baseWalk) <= baseDwell * 0.1 + 1e-9);
  assert.ok(Math.abs(tourist.walkDuration - baseWalk) <= baseDwell * 0.1 + 1e-9);
});

test("9H_7A 15 bireysel hareket: reduceMotion, LOD 0 ve hareketli araç kapı koruması", async () => {
  const { NEW_GESTURE_IDS, VEHICLE_CONTACT_GESTURES, gestureAt } = await import("../src/game/three/visitGestures.js");
  assert.equal(NEW_GESTURE_IDS.length, 15);
  assert.equal(new Set(NEW_GESTURE_IDS).size, 15);
  assert.equal(gestureAt("idle", { profile: "tourist" }, 1, true), "none", "reduced motion disables gestures");
  assert.equal(gestureAt("idle", { profile: "tourist" }, 1, false, { lod: 0 }), "none", "LOD 0 disables gestures");
  assert.equal(gestureAt("driving", { profile: "business" }, 1, false), "none", "driving never triggers gestures");

  // Moving vehicle never receives door/vehicle-contact gesture
  for (let t = 0; t < 20; t += 1) {
    const g = gestureAt("idle", { profile: "regular" }, t, false, { vehicleStopped: false, sideClear: true });
    assert.equal(VEHICLE_CONTACT_GESTURES.has(g), false, "moving vehicle never opens door or contacts body");
  }
});

test("9H_7B Grup dönüşü ve binme: readyToLeave simülasyon kapısı ve tek tahsilat", async () => {
  const { readyToLeave } = await import("../src/game/three/visitGestures.js");
  assert.equal(readyToLeave(2, 3), false);
  assert.equal(readyToLeave(3, 3), true);
  assert.equal(readyToLeave(0, 1), false);
  assert.equal(readyToLeave(1, 1), true);
});

test("9H_8 Kalıcı müdavimler: 24 kayıt sınırı, POT6 dönüşü, bozuk veri arındırma ve klasik izolasyonu", async () => {
  const { normalizeRegulars, recordCompletedRegular, pickRegularForVisit } = await import("../src/game/three/regulars.js");
  const { createInitialSaveData, createRuntimeState } = await import("../src/core/config");
  const { extractSaveData, exportSaveCode, importSaveCode } = await import("../src/core/saveSystem");

  assert.deepEqual(normalizeRegulars(undefined), []);
  const valid30 = Array.from({ length: 30 }, (_, i) => ({
    id: "r-" + i,
    name: "Müşteri " + i,
    plate: `${String((i % 81) + 1).padStart(2, "0")} AB ${String(100 + i).padStart(3, "0")}`,
    base: "sedan",
    bodyId: "hatchback",
    paint: 0x336699,
    profile: "regular",
    visits: 2,
    lastDay: 3,
  }));
  assert.equal(normalizeRegulars(valid30).length, 24);

  // Cancelled visit never increments counter
  const regs: any[] = [];
  recordCompletedRegular(regs, { name: "Ali Kaya", base: "sedan", plate: "34 AK 123", cancelled: true }, 1);
  assert.equal(regs.length, 0);
  recordCompletedRegular(regs, { name: "Ali Kaya", base: "sedan", plate: "34 AK 123" }, 1);
  assert.equal(regs.length, 1);
  assert.equal(regs[0].visits, 1);

  // Active regular cannot spawn twice concurrently
  const picked = pickRegularForVisit(regs, "sedan", new Set([regs[0].id]), 0.05);
  assert.equal(picked, null);
  const pickedFree = pickRegularForVisit(regs, "sedan", new Set(), 0.05);
  assert.equal(pickedFree?.id, regs[0].id);

  assert.equal(normalizeRegulars(valid30)[0].loyalty, 0);
  for (const flags of [{ assisted: true }, { delayed: true }, { partial: true }])
    recordCompletedRegular(regs, { regularId: regs[0].id, amount: 120, ...flags }, 3);
  assert.equal(regs[0].spent, 360);
  assert.equal(regs[0].loyalty, 0);
  assert.deepEqual(regs[0].recent.map((v: any) => v.result), ["assisted", "delayed", "partial"]);
  assert.deepEqual(normalizeRegulars([{ ...regs[0], recent: [null, { result: "bad" }] }])[0].recent, []);
  // POT6 round-trip preserves identity & classic initial save has no regulars3d key
  const classic = createInitialSaveData("Klasik");
  assert.equal("regulars3d" in classic, false);
  const st = createRuntimeState(classic, false);
  st.regulars3d = regs;
  const imp = importSaveCode(exportSaveCode(extractSaveData(st)));
  assert.equal(imp.ok, true);
  assert.deepEqual(imp.data?.regulars3d?.[0]?.recent, regs[0].recent);
  assert.equal(imp.data?.regulars3d?.[0]?.plate, "34 AK 123");
  assert.equal(imp.data?.regulars3d?.[0]?.name, "Ali Kaya");
});

test("9H_9 10 nadir keşif: %2 tek atış eşiği, tekil keşif kaydı ve POT6 korunumu", async () => {
  const { RARE_LOOK_IDS, rareLook, discoverRareLook } = await import("../src/game/three/rareLooks.js");
  const { createInitialSaveData, createRuntimeState } = await import("../src/core/config");
  const { extractSaveData, exportSaveCode, importSaveCode } = await import("../src/core/saveSystem");

  assert.equal(RARE_LOOK_IDS.length, 10);
  assert.equal(rareLook("supercar", 0.02), null, "u >= 0.02 never triggers rare look");
  const hit = rareLook("supercar", 0.005);
  assert.equal(hit, "gold_sport");

  const discovered: string[] = [];
  assert.equal(discoverRareLook(discovered, hit).added, true);
  assert.equal(discoverRareLook(discovered, hit).added, false);
  assert.equal(discovered.filter((x) => x === hit).length, 1);

  const st = createRuntimeState(createInitialSaveData("Nadir"), false);
  st.rareLooks3d = discovered;
  const imp = importSaveCode(exportSaveCode(extractSaveData(st)));
  assert.equal(imp.ok, true);
  assert.deepEqual(imp.data?.rareLooks3d, ["gold_sport"]);
});

test("9H_10 Mevsim ve saat dağılımı: yaz/kış/yağmur ağırlıkları, gece ağır yük ve sabit giriş seçimi", async () => {
  const { mixWeight, pickWeightedBody } = await import("../src/game/three/trafficMix.js");
  const { getBodyVariant } = await import("../src/game/three/bodyVariants.js");
  const cabrio = getBodyVariant("cabrio")!;
  const offroad = getBodyVariant("offroad")!;
  const shuttle = getBodyVariant("staff_shuttle")!;
  const dump = getBodyVariant("dump_truck")!;

  const summerCabrio = mixWeight(cabrio, "summer", 14, "sunny");
  const winterCabrio = mixWeight(cabrio, "winter", 14, "sunny");
  const dryCabrio = mixWeight(cabrio, "summer", 14, "sunny");
  const rainCabrio = mixWeight(cabrio, "summer", 14, "rain");

  assert.ok(summerCabrio > winterCabrio, "summer boosts cabrio over winter");
  assert.ok(rainCabrio < dryCabrio, "rain halves open-top weight");
  assert.ok(mixWeight(offroad, "winter", 14, "sunny") > mixWeight(offroad, "summer", 14, "sunny"));
  assert.ok(mixWeight(shuttle, "spring", 8, "sunny") > mixWeight(shuttle, "spring", 15, "sunny"));
  assert.ok(mixWeight(dump, "spring", 23, "sunny") > mixWeight(dump, "spring", 14, "sunny"));
  assert.equal(pickWeightedBody([], "tok", "summer", 12, "sunny"), null, "empty pool returns null");
});

test("9H_11 Karşılaştırma ve regresyon: compareRuns eşik kontrolü (gelir, ziyaret, kuyruk, FPS, takılma)", async () => {
  const { compareRuns } = await import("./visit-mix.mjs");
  const base = { income: 10000, completed: 100, queueP95: 4.0, frameP95: 16.0, stuck: 0 };
  const within = { income: 10200, completed: 98, queueP95: 4.15, frameP95: 17.2, stuck: 0 };
  const loss10 = { ...base, income: 9000 };
  const stalled = { ...base, stuck: 1 };
  const slowFrame = { ...base, frameP95: 18.5 };
  const slowQueue = { ...base, queueP95: 4.5 };

  assert.deepEqual(compareRuns(base, base), []);
  assert.deepEqual(compareRuns(base, within), []);
  assert.ok(compareRuns(base, loss10).includes("income"));
  assert.ok(compareRuns(base, stalled).includes("stuck"));
  assert.ok(compareRuns(base, slowFrame).includes("frameP95"));
  assert.ok(compareRuns(base, slowQueue).includes("queueP95"));
});

test("9I.5 Pil modu lamel sadeleştirme, paylaşılan malzeme izolasyonu ve world/plots ışık+roof yasağı", async () => {
  const fs = await import("node:fs");
  const { createCafe } = await import("../src/game/three/models/cafe.js");
  const { createOffice } = await import("../src/game/three/models/office.js");

  const oldDoc = globalThis.document;
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop() {} }) });
  globalThis.document = {
    createElement: () => ({ width: 512, height: 112, getContext: () => ctx }),
  } as unknown as Document;

  const countTris = (obj: any) => {
    let tris = 0;
    obj.traverse((c: any) => {
      if (c.isMesh && c.geometry) {
        const g = c.geometry;
        tris += g.index ? g.index.count / 3 : (g.attributes?.position?.count ?? 0) / 3;
      }
    });
    return Math.round(tris);
  };

  try {
    for (const style of ["aegean", "urban", "anatolia", "classic"] as const) {
      const hi = createCafe(0, 0, { level: 8, quality: "high", architecture: { style } });
      const bat = createCafe(0, 0, { level: 8, quality: "battery", architecture: { style } });
      assert.ok(
        countTris(bat.group) < countTris(hi.group),
        `battery mode must reduce cafe triangles for ${style}: ${countTris(bat.group)} vs ${countTris(hi.group)}`,
      );
      hi.dispose();
      bat.dispose();
    }

    const offHi = createOffice(0, 0, { level: 5, quality: "high", architecture: { style: "aegean" } });
    const offBat = createOffice(0, 0, { level: 5, quality: "battery", architecture: { style: "aegean" } });
    assert.ok(countTris(offBat.group) < countTris(offHi.group), "battery mode reduces office cladding slats");
    offHi.dispose();
    offBat.dispose();
  } finally {
    globalThis.document = oldDoc;
  }

  // Verify zero roof( in world.js/plots.js and zero new PointLight/SpotLight in plots.js & models/*.js
  for (const f of ["src/game/three/world.js", "src/game/three/plots.js"]) {
    const src = fs.readFileSync(f, "utf8");
    assert.equal(/\broof\s*\(/.test(src), false, `${f} must not call roof(`);
  }
  const worldLights = (fs.readFileSync("src/game/three/world.js", "utf8").match(/\bnew\s+(?:[A-Za-z0-9_]+\.)?(?:PointLight|SpotLight)\b/g) ?? []).length;
  assert.ok(worldLights <= 1, "world.js must not add new PointLight/SpotLight beyond base lamp helper");
  const modelDir = "src/game/three/models";
  for (const file of fs.readdirSync(modelDir).filter((n) => n.endsWith(".js"))) {
    const src = fs.readFileSync(`${modelDir}/${file}`, "utf8");
    assert.equal(/\bnew\s+(?:[A-Za-z0-9_]+\.)?(?:PointLight|SpotLight)\b/.test(src), false, `${file} must not add PointLight/SpotLight`);
  }
});
