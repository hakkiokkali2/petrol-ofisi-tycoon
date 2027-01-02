import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  GAME_DAY_DURATION_SEC,
  FACILITY_ID_LIST,
  FUEL_TYPE_LIST,
  VEHICLE_SPECS,
  createInitialSaveData,
  createRuntimeState,
} from "../src/core/config.ts";
import {
  signCorporateFleetContract,
  getSpawnIntervalSec,
  getSupplyOrderQuote,
  getTankerRefillQuote,
  spendCash,
  stepEconomy,
} from "../src/core/economy.ts";
import { EventBus } from "../src/core/eventBus.ts";
import { Bay, dispatchNext } from "../src/game/three/bay.ts";
import { DeliveryFleet } from "../src/game/three/delivery.ts";
import { starterLayout } from "../src/game/three/layout.ts";
import { network } from "../src/game/three/network.js";
import { Operations } from "../src/game/three/operations.ts";
import { createServiceVisits } from "../src/game/three/services.ts";
import { LANES } from "../src/game/three/sites.ts";
import { catalogId } from "../src/game/three/catalog.ts";
import { rosterJobs } from "../src/game/three/staff.ts";

// Deterministic PRNG (Mulberry32) so 30-min economy balance runs are 100% reproducible.
function mulberry32(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildProfileState(profile) {
  const save = createInitialSaveData();
  save.started = true;
  save.westLayout = "parallel";
  save.layout3d = starterLayout();
  save.settings.showDailyReport = false;
  save.settings.autoRefill = true;

  if (profile === "early") {
    save.cash = 15000;
    save.officeLevel = 1;
    save.stationExpansion = 1;
    save.upgrades.pumps = 1;
    save.upgrades.tankCapacity = 1;
    save.facilities.market = 1;
    save.staff.attendant = 1;
    save.autoSupplyEnabled = true;
  } else if (profile === "mid") {
    save.cash = 120000;
    save.officeLevel = 3;
    save.stationExpansion = 2;
    save.upgrades.pumps = 3;
    save.upgrades.tankCapacity = 3;
    save.upgrades.fuelFlow = 2;
    save.facilities.market = 2;
    save.facilities.carWash = 2;
    save.facilities.tireService = 2;
    save.facilities.highwayCafe = 1;
    save.staff.attendant = 2;
    save.staff.cashier = 1;
    save.staff.technician = 1;
    save.staff.manager = 1;
    save.staff.warehouseClerk = 1;
    save.autoSupplyEnabled = true;
  } else if (profile === "late") {
    save.cash = 500000;
    save.officeLevel = 5;
    save.stationExpansion = 4;
    save.upgrades.pumps = 6;
    save.upgrades.tankCapacity = 5;
    save.upgrades.fuelFlow = 4;
    save.facilities.market = 3;
    save.facilities.carWash = 3;
    save.facilities.tireService = 3;
    save.facilities.highwayCafe = 3;
    save.facilities.evCharger = 2;
    save.dualSideFueling = true;
    save.heavyTruckBay = true;
    save.rearLandUnlocked = true;
    save.rearFacilities.driverRest = 2;
    save.truckPark = {
      level: 1,
      totalRested: 0,
      comboCompleted: 0,
      todayTrucks: 0,
      todayRevenue: 0,
    };
    save.staff.attendant = 3;
    save.staff.cashier = 2;
    save.staff.technician = 2;
    save.staff.manager = 1;
    save.staff.warehouseClerk = 2;
    save.staff.security = 1;
    save.autoSupplyEnabled = true;
  } else {
    throw new Error("Unknown balance profile: " + profile);
  }

  const state = createRuntimeState(save, true);
  state.started = true;
  // Fill tanks & supplies cleanly at start of simulation window
  for (const ft of FUEL_TYPE_LIST) state.fuels[ft] = 1000;
  state.supplies.marketStock = 220;
  state.supplies.cafeStock = 180;
  state.supplies.washStock = 180;

  if (profile === "mid" || profile === "late") {
    signCorporateFleetContract(state, "anadolu_kargo");
  }
  return state;
}

export function runEconomyBalanceSim(profile = "mid", durationSec = 1800, seed = 20260401) {
  const rng = mulberry32(seed + profile.length * 997);
  const origRandom = Math.random;
  Math.random = rng;

  try {
    const state = buildProfileState(profile);
    const startCash = state.cash;
    const bus = new EventBus();
    const bays = LANES.map((_, i) => new Bay(i));
    const visits = createServiceVisits(FACILITY_ID_LIST);
    const fleet = new DeliveryFleet(state, bus);
    const op = new Operations(state, bus, bays);
    const net = network(state.layout3d?.current.moves ?? {}, 0, state);

    let fuelWholesaleCost = 0;
    let supplyWholesaleCost = 0;
    let totalFuelGross = 0;
    let totalMarketGross = 0;
    let totalCafeGross = 0;
    let totalVehicleServiceGross = 0;
    let totalOtherGross = 0;
    let totalStaffExpense = 0;
    let totalTruckParkRevenue = 0;
    let corporateSlaPassedDays = 0;
    let corporateSlaFailedDays = 0;
    let minCash = state.cash;
    let lastFoldedReport = state.lastDailyReport;

    const dispatchTanker = (target) => {
      if (state.tankerActive) return;
      const quote = getTankerRefillQuote(state, target);
      if (quote.affordableLiters <= 0) return;
      spendCash(state, quote.actualCost);
      fuelWholesaleCost += quote.actualCost;
      state.tankerFuelTarget = target;
      bus.emit("tanker:dispatch", {
        target,
        deliveries: quote.deliveries,
        liters: quote.affordableLiters,
        cost: quote.actualCost,
        auto: true,
      });
    };

    const dispatchSupply = (target) => {
      if (state.supplyTruckActive) return;
      const quote = getSupplyOrderQuote(state, target);
      if (quote.missing <= 0 || state.cash < quote.cost) return;
      spendCash(state, quote.cost);
      supplyWholesaleCost += quote.cost;
      bus.emit("supply:dispatch", {
        target,
        deliveries: quote.deliveries,
        cost: quote.cost,
        auto: true,
      });
    };

    bus.on("delivery:autoRefill", ({ target }) => dispatchTanker(target || "all"));
    bus.on("delivery:autoSupply", ({ target }) => dispatchSupply(target || "all"));

    const foldBucket = (t) => {
      if (!t) return;
      totalFuelGross += t.fuelRevenue ?? 0;
      totalMarketGross += t.marketRevenue ?? 0;
      totalCafeGross += t.cafeRevenue ?? 0;
      totalVehicleServiceGross += t.vehicleServiceRevenue ?? 0;
      totalOtherGross += t.otherRevenue ?? 0;
      totalStaffExpense += (t.staffSalaryExpense ?? 0) + (t.shiftPremiumExpense ?? 0);
      totalTruckParkRevenue += t.truckParkRevenue ?? 0;
      if (t.corporateSla) {
        if (t.corporateSla.passed) corporateSlaPassedDays++;
        else corporateSlaFailedDays++;
      }
    };

    const dt = 0.2;
    const steps = Math.round(durationSec / dt);
    let spawnTimer = 0.5;
    let corpSpawnTimer = 0;
    let nextBayCursor = 0;

    for (let step = 0; step < steps; step++) {
      const ev = stepEconomy(state, dt, rng);
      if (state.lastDailyReport && state.lastDailyReport !== lastFoldedReport) {
        foldBucket(state.lastDailyReport);
        lastFoldedReport = state.lastDailyReport;
      }
      if (ev.shouldAutoDispatchTanker) {
        dispatchTanker(ev.autoTankerTarget || "all");
      }

      // Proactive low-tank / low-supply refill just like a reasonably attentive player
      if (!state.tankerActive) {
        const lowFuel = FUEL_TYPE_LIST.find((f) => state.fuels[f] < 160);
        if (lowFuel) dispatchTanker("all");
      }
      if (!state.supplyTruckActive) {
        const lowMarket = state.facilities.market > 0 && state.supplies.marketStock < 30;
        const lowCafe = state.facilities.highwayCafe > 0 && state.supplies.cafeStock < 30;
        const lowWash = state.facilities.carWash > 0 && state.supplies.washStock < 30;
        if (lowMarket || lowCafe || lowWash) dispatchSupply("all");
      }

      const moves = state.layout3d?.current.moves ?? {};
      op.traffic.step([...bays, ...op.departures], visits, dt, moves, {
        net,
        fleet,
        extraVisits: op.extraVisits,
        parked: op.parked,
      });
      fleet.tick(dt, {
        fuel: op.traffic.speedFactor("fuel"),
        supply: op.traffic.speedFactor("supply"),
      });
      fleet.checkProactiveAutoReorder();

      for (let i = op.departures.length - 1; i >= 0; i--) {
        const b = op.departures[i];
        b.tick(state, dt, {
          net,
          route: net.lanes[b.index].exit,
          layoutRevision: net.revision ?? 0,
          trafficFactor: op.traffic.speedFactor(b),
        });
        if (b.phase === "idle") op.departures.splice(i, 1);
      }

      spawnTimer -= dt;
      corpSpawnTimer = Math.max(0, corpSpawnTimer - dt);
      if (spawnTimer <= 0) {
        const sent = dispatchNext(state, bays, nextBayCursor, (idx) => ({
          route: net.lanes[idx]?.arrival,
          blocked: Boolean(
            net.lanes[idx]?.arrival?.routeMeta?.blocked ||
              net.lanes[idx]?.exit?.routeMeta?.blocked,
          ),
          layoutRevision: net.revision ?? 0,
        }));
        if (sent >= 0) {
          const b = bays[sent];
          const activeSla = state.corporateSla?.active;
          if (
            activeSla &&
            corpSpawnTimer <= 0 &&
            !b.heavy &&
            b.order &&
            activeSla.servedToday < activeSla.dailyQuota &&
            state.fuels[activeSla.fuelType] >= 15
          ) {
            const spec = VEHICLE_SPECS[activeSla.vehicleKind];
            b.order.kind = activeSla.vehicleKind;
            b.order.fuel = activeSla.fuelType;
            b.order.liters = Math.floor(
              spec.fuelMin + rng() * (spec.fuelMax - spec.fuelMin + 1),
            );
            b.model = activeSla.vehicleKind;
            b.discovery = catalogId(activeSla.vehicleKind);
            b.corporatePartner = activeSla.partnerName;
            b.journey = undefined;
            b.syncLook();
            corpSpawnTimer = Math.max(12, Math.floor(130 / Math.max(1, activeSla.dailyQuota)));
          }
          nextBayCursor = (sent + 1) % bays.length;
        }
        spawnTimer = sent < 0 ? 0.4 : getSpawnIntervalSec(state);
      }

      op.tick(dt, net, false);
      // Simulate attentive player repairing breakdowns/spills when no technician is hired yet
      if (op.broken >= 0 && state.staff.technician === 0 && state.staff.manager === 0) {
        op.repair(op.broken, dt * 0.45, true);
      }
      if (op.spill && state.staff.technician === 0 && state.staff.manager === 0) {
        op.clean();
      }

      for (const visit of visits) {
        if (visit.phase === "arrival" && visit.progress <= 0 && op.traffic.blocked(visit)) {
          continue;
        }
        const phase =
          visit.phase === "arrival" || visit.phase === "exit" ? visit.phase : undefined;
        const factor = phase && !visit.walking ? op.traffic.speedFactor(visit) : 1;
        const service = net.shops[visit.id];
        if (!service) continue;
        visit.tick(state, dt, {
          traffic: op.traffic,
          route: phase ? service[phase] : service.arrival,
          trafficFactor: factor,
          layoutRevision: net.revision ?? 0,
          demandDt: dt,
          net,
        });
      }

      const jobs = rosterJobs(state, bays);
      op.staffTasks.step(dt, jobs, op, visits, fleet, net.revision ?? 0);

      for (const b of bays) {
        if (b.phase === "arrival" && b.progress <= 0 && op.traffic.blocked(b)) continue;
        const phase = b.phase === "arrival" || b.phase === "exit" ? b.phase : undefined;
        const factor = phase ? op.traffic.speedFactor(b) : 1;
        const amount = b.tick(state, dt, {
          route: phase ? net.lanes[b.index]?.[phase] : undefined,
          trafficFactor: factor,
          layoutRevision: net.revision ?? 0,
          net,
        });
        if (
          b.phase === "exit" &&
          !b.parking &&
          !b.heavy &&
          op.thief !== b.index &&
          (b.journey?.distance ?? 0) >= 9 &&
          op.departures.length < 6 &&
          !op.departures.some((other) => other.index === b.index)
        ) {
          op.departures.push(b);
          bays[b.index] = new Bay(b.index);
        }
        if (amount && b.order) {
          op.departing(b);
        }
      }

      if (state.cash < minCash) minCash = state.cash;
    }

    // Fold final partial day
    foldBucket(state.dailyTracker);
    totalTruckParkRevenue += state.truckPark?.todayRevenue ?? 0;

    const fuelNetContribution = totalFuelGross - fuelWholesaleCost;
    const nonFuelGross =
      totalMarketGross + totalCafeGross + totalVehicleServiceGross + totalOtherGross;
    const nonFuelNetContribution = nonFuelGross - supplyWholesaleCost;
    const totalGrossContribution = fuelNetContribution + nonFuelNetContribution;
    const fuelContributionSharePct =
      totalGrossContribution > 0
        ? Math.round((fuelNetContribution / totalGrossContribution) * 1000) / 10
        : 0;
    const netCashDelta = Math.round(state.cash - startCash);

    return {
      profile,
      durationSec,
      daysElapsed: state.dayCount,
      carsServed: state.stats.carsServed,
      litersSold: Math.round(state.stats.litersSold),
      startCash,
      endCash: Math.round(state.cash),
      minCash: Math.round(minCash),
      netCashDelta,
      totalFuelGross: Math.round(totalFuelGross),
      fuelWholesaleCost: Math.round(fuelWholesaleCost),
      fuelNetContribution: Math.round(fuelNetContribution),
      nonFuelGross: Math.round(nonFuelGross),
      supplyWholesaleCost: Math.round(supplyWholesaleCost),
      nonFuelNetContribution: Math.round(nonFuelNetContribution),
      totalStaffExpense: Math.round(totalStaffExpense),
      totalTruckParkRevenue: Math.round(totalTruckParkRevenue),
      corporateSlaPassedDays,
      corporateSlaFailedDays,
      fuelContributionSharePct,
    };
  } finally {
    Math.random = origRandom;
  }
}

export function runAllBalanceProfiles(durationSec = 1800) {
  return ["early", "mid", "late"].map((p) => runEconomyBalanceSim(p, durationSec));
}

const isMain =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isMain) {
  const days = Number(process.argv[2]?.split("--days=")[1]);
  const durationSec = days > 0 ? days * GAME_DAY_DURATION_SEC : Number(process.argv[2]) || 1800;
  const results = runAllBalanceProfiles(durationSec);
  console.log(`\n=== Mixed-Traffic Economy Balance (${durationSec}s) ===`);
  for (const r of results) {
    console.log(
      `[${r.profile.toUpperCase()}] days=${r.daysElapsed} | cars=${r.carsServed} | liters=${r.litersSold}L | ` +
        `fuelGross=${r.totalFuelGross} - wholesale=${r.fuelWholesaleCost} => fuelNet=${r.fuelNetContribution} TL | ` +
        `nonFuelGross=${r.nonFuelGross} - supply=${r.supplyWholesaleCost} => nonFuelNet=${r.nonFuelNetContribution} TL | ` +
        `fuelShare=${r.fuelContributionSharePct}% | staff=${r.totalStaffExpense} TL | ` +
        `netCash=${r.netCashDelta >= 0 ? "+" : ""}${r.netCashDelta} TL (min=${r.minCash} TL) | ` +
        `truckPark=${r.totalTruckParkRevenue} TL | SLA=${r.corporateSlaPassedDays}P/${r.corporateSlaFailedDays}F`,
    );
  }
}
