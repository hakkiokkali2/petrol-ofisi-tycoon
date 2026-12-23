import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CONTRACT_TEMPLATES,
  DECISION_POOL,
  FUEL_MARKET_TIERS,
  FUEL_TYPE_LIST,
  createInitialSaveData,
  createRuntimeState,
} from '../src/core/config.ts';
import {
  acceptContract,
  addCash,
  adjustStarRating,
  buyFacilityUpgrade,
  buyStaffUpgrade,
  buyStationUpgrade,
  canExpandToNextBranch,
  expandToNextBranch,
  getAvailableContracts,
  getSpillCleanBonus,
  getStarRatingModifiers,
  getTankerRefillQuote,
  maybeSpawnDecision,
  recordContractProgress,
  resolveDecision,
  stepEconomy,
} from '../src/core/economy.ts';
import {
  LEGACY_V1_PRIMARY_KEY,
  SAVE_PRIMARY_KEY,
  extractSaveData,
  loadGameSafe,
  saveGameAtomic,
  type StorageLike,
} from '../src/core/saveSystem.ts';
import type { SaveDataV1 } from '../src/core/types.ts';
import {
  FACILITY_PLOTS,
  PUMP_BAYS,
  getBayEntryPath,
  getBayExitPath,
  getCarWashEntryPath,
  getCarWashExitPath,
  getEvEntryPath,
  getEvExitPath,
  getTankerEntryPath,
  getTankerExitPath,
  getTireServiceEntryPath,
  getTireServiceExitPath,
  pointInRect,
  samplePathAtDistance,
} from '../src/game/layout.ts';

function makeMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

function fnv1aHash(str: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function makeEnvelope(payload: Record<string, unknown>): string {
  return JSON.stringify({
    checksum: fnv1aHash(JSON.stringify(payload)),
    payload,
  });
}

test('No vehicle, tanker, or facility waypoint path ever intersects buildings or pump islands', () => {
  const paths = [
    ...PUMP_BAYS.map((b) => ({ name: `entry_bay_${b.index}`, path: getBayEntryPath(b.index) })),
    ...PUMP_BAYS.map((b) => ({ name: `exit_bay_${b.index}`, path: getBayExitPath(b.index) })),
    { name: 'tanker_entry', path: getTankerEntryPath() },
    { name: 'tanker_exit', path: getTankerExitPath() },
    { name: 'carwash_entry', path: getCarWashEntryPath() },
    { name: 'carwash_exit', path: getCarWashExitPath() },
    { name: 'tireservice_entry', path: getTireServiceEntryPath() },
    { name: 'tireservice_exit', path: getTireServiceExitPath() },
    { name: 'ev_entry_0', path: getEvEntryPath(0) },
    { name: 'ev_exit_0', path: getEvExitPath(0) },
    { name: 'ev_entry_1', path: getEvEntryPath(1) },
    { name: 'ev_exit_1', path: getEvExitPath(1) },
  ];

  assert.equal(paths.length, 18);
  assert.equal(FACILITY_PLOTS.length, 5);
  assert.equal(PUMP_BAYS.length, 4);

  for (const { name, path } of paths) {
    assert.ok(path.totalLength > 100, `${name} should have valid length`);
    const samples = 160;
    for (let i = 0; i <= samples; i++) {
      const dist = (path.totalLength * i) / samples;
      const p = samplePathAtDistance(path, dist);

      // Must never clip any of the 5 facility buildings (pad 8)
      for (const plot of FACILITY_PLOTS) {
        assert.equal(
          pointInRect(p.x, p.y, plot.bounds, 8),
          false,
          `${name} clipped facility ${plot.id} at (${p.x.toFixed(1)}, ${p.y.toFixed(1)})`
        );
      }

      // Must never clip any of the 4 pump islands (pad 8)
      for (const bay of PUMP_BAYS) {
        assert.equal(
          pointInRect(p.x, p.y, bay.pumpBounds, 8),
          false,
          `${name} clipped pump ${bay.index} at (${p.x.toFixed(1)}, ${p.y.toFixed(1)})`
        );
      }
    }
  }
});

test('Legacy v1 save envelope migrates cleanly to v2 3-tank format', () => {
  const storage = makeMemoryStorage();
  const frozenV1: SaveDataV1 = {
    version: 1,
    savedAt: 1735000000000,
    stationName: 'Anadolu Yıldız',
    branchIndex: 0,
    cash: 4200,
    fuel: 360,
    pricingPolicy: 'balanced',
    marketTier: 'cheap',
    marketTimerSec: 21,
    dayTimeHours: 14.25,
    activeWeather: 'sunny',
    weatherTimerSec: 50,
    upgrades: {
      pumps: 2,
      turboNozzle: 1,
      fuelQuality: 1,
      tankCapacity: 0,
      solarRoof: 0,
      autoTanker: 0,
    },
    staff: {
      attendant: 1,
      cashier: 0,
      ledSign: 1,
      manager: 0,
    },
    facilities: {
      market: 1,
      carWash: 0,
      tireService: 0,
      evCharger: 0,
      highwayCafe: 0,
    },
    missionIndex: 3,
    claimedAchievements: ['ach_first_car'],
    stats: {
      totalEarned: 8500,
      branchEarned: 8500,
      carsServed: 18,
      vipServed: 2,
      litersSold: 540,
      maxCombo: 4,
      pumpsRepaired: 1,
      tankersCalled: 2,
      playTimeSec: 420,
      incomeHistory: [12, 18, 25],
    },
    settings: {
      soundEnabled: true,
      soundVolume: 0.55,
      quality: 'balanced',
      timeLock: 'auto',
      weatherMode: 'auto',
      gameSpeed: 1,
      reduceMotion: false,
    },
  };

  assert.equal(LEGACY_V1_PRIMARY_KEY, 'petrol_ofisi_tycoon_save_v1');
  storage.setItem(LEGACY_V1_PRIMARY_KEY, makeEnvelope(frozenV1 as unknown as Record<string, unknown>));

  const loaded = loadGameSafe(storage);
  assert.equal(loaded.found, true);
  assert.equal(loaded.migratedFromV1, true);
  assert.equal(loaded.recoveredFromBackup, false);
  assert.equal(loaded.refusedNewerVersion, false);

  assert.equal(loaded.data.version, 2);
  assert.equal(loaded.data.stationName, 'Anadolu Yıldız');
  assert.equal(loaded.data.cash, 4200);
  assert.equal(loaded.data.upgrades.pumps, 2);
  assert.equal(loaded.data.starRating, 3.5);

  // maxCap = 300 (tankCapacity 0); 360 * 0.6/0.55/0.5 = 216/198/180
  assert.equal(loaded.data.fuels.benzin, 216);
  assert.equal(loaded.data.fuels.dizel, 198);
  assert.equal(loaded.data.fuels.lpg, 180);

  assert.deepEqual(loaded.data.marketTiers, {
    benzin: 'cheap',
    dizel: 'cheap',
    lpg: 'cheap',
  });
  assert.equal(loaded.data.marketHistory.benzin.at(-1), FUEL_MARKET_TIERS.cheap.costMult);
  assert.equal(loaded.data.marketHistory.dizel.at(-1), FUEL_MARKET_TIERS.cheap.costMult);
  assert.equal(loaded.data.marketHistory.lpg.at(-1), FUEL_MARKET_TIERS.cheap.costMult);
  assert.equal(loaded.data.stats.evCharged, 0);
  assert.equal(loaded.data.stats.carsWashed, 0);
  assert.equal(loaded.data.stats.tiresServiced, 0);
  assert.equal(loaded.data.settings.ambientVolume, 0.45);
  assert.equal(loaded.data.settings.hapticsEnabled, true);
  assert.equal(loaded.data.settings.orientationMode, 'auto');
});

test('Save system v2 atomic round-trip, backup corruption recovery, and newer-version (99) refusal', () => {
  assert.equal(SAVE_PRIMARY_KEY, 'petrol_ofisi_tycoon_save_v2');
  const storage = makeMemoryStorage();
  const s1 = createRuntimeState(createInitialSaveData('Anadolu Petrol'), false);
  s1.cash = 1234;
  s1.upgrades.pumps = 2;
  s1.fuels = { benzin: 140, dizel: 200, lpg: 90 };
  assert.equal(saveGameAtomic(extractSaveData(s1), storage), true);

  const s2 = createRuntimeState(createInitialSaveData('Anadolu Petrol'), true);
  s2.cash = 9876;
  s2.upgrades.pumps = 3;
  s2.fuels = { benzin: 260, dizel: 280, lpg: 210 };
  assert.equal(saveGameAtomic(extractSaveData(s2), storage), true);

  // Normal load returns latest v2 save
  const loadedOk = loadGameSafe(storage);
  assert.equal(loadedOk.found, true);
  assert.equal(loadedOk.recoveredFromBackup, false);
  assert.equal(loadedOk.migratedFromV1, false);
  assert.equal(loadedOk.refusedNewerVersion, false);
  assert.equal(loadedOk.data.version, 2);
  assert.equal(loadedOk.data.cash, 9876);
  assert.equal(loadedOk.data.upgrades.pumps, 3);
  assert.equal(loadedOk.data.fuels.lpg, 210);

  // Corrupt primary save -> falls back to backup (s1) and self-heals primary
  storage.setItem(SAVE_PRIMARY_KEY, '{"checksum":"bad","payload":{"version":2');
  const recovered = loadGameSafe(storage);
  assert.equal(recovered.found, true);
  assert.equal(recovered.recoveredFromBackup, true);
  assert.equal(recovered.refusedNewerVersion, false);
  assert.equal(recovered.data.cash, 1234);
  assert.equal(recovered.data.upgrades.pumps, 2);
  assert.equal(recovered.data.fuels.benzin, 140);

  const healed = loadGameSafe(storage);
  assert.equal(healed.found, true);
  assert.equal(healed.recoveredFromBackup, false);
  assert.equal(healed.data.cash, 1234);

  // Forged valid FNV-1a envelope with version 99 -> refused cleanly
  const sFuture = makeMemoryStorage();
  const futurePayload = { ...extractSaveData(s1), version: 99 };
  sFuture.setItem(SAVE_PRIMARY_KEY, makeEnvelope(futurePayload as unknown as Record<string, unknown>));

  const refused = loadGameSafe(sFuture);
  assert.equal(refused.refusedNewerVersion, true);
  assert.equal(refused.found, false);
  assert.equal(refused.recoveredFromBackup, false);
  assert.equal(refused.data.version, 2);
});

test('3-tank getTankerRefillQuote supports single fuel, all, partial low-cash, and emergency free refill', () => {
  const state = createRuntimeState(createInitialSaveData('Test İstasyon'), false);
  // maxCap = 300 with tankCapacity = 0
  state.marketTiers = { benzin: 'normal', dizel: 'normal', lpg: 'normal' };

  // 1) Single fuel full refill
  state.cash = 5000;
  state.fuels = { benzin: 100, dizel: 120, lpg: 80 };
  const singleQuote = getTankerRefillQuote(state, 'benzin');
  assert.equal(singleQuote.target, 'benzin');
  assert.equal(singleQuote.missingLiters, 200);
  assert.equal(singleQuote.affordableLiters, 200);
  assert.equal(singleQuote.isEmergencyFree, false);
  assert.deepEqual(singleQuote.deliveries, { benzin: 200 });

  // 2) 'all' full refill
  const allQuote = getTankerRefillQuote(state, 'all');
  assert.equal(allQuote.target, 'all');
  assert.equal(allQuote.missingLiters, 200 + 180 + 220);
  assert.equal(allQuote.affordableLiters, 600);
  assert.equal(allQuote.isEmergencyFree, false);
  assert.deepEqual(allQuote.deliveries, { benzin: 200, dizel: 180, lpg: 220 });
  assert.ok(allQuote.actualCost > 0 && allQuote.actualCost === allQuote.fullCost);

  // 3) Partial refill when cash is insufficient for full refill (all & single)
  state.cash = 80;
  const partialAll = getTankerRefillQuote(state, 'all');
  assert.equal(partialAll.isEmergencyFree, false);
  assert.ok(partialAll.affordableLiters >= 30 && partialAll.affordableLiters < partialAll.missingLiters);
  assert.ok(partialAll.actualCost <= 80 && partialAll.actualCost > 0);
  const partialAllSum = Object.values(partialAll.deliveries).reduce((acc, v) => acc + (v ?? 0), 0);
  assert.equal(partialAllSum, partialAll.affordableLiters);

  state.cash = 40;
  const partialSingle = getTankerRefillQuote(state, 'benzin');
  assert.equal(partialSingle.isEmergencyFree, false);
  assert.ok(partialSingle.affordableLiters >= 30 && partialSingle.affordableLiters < 200);
  assert.ok(partialSingle.actualCost <= 40 && partialSingle.actualCost > 0);
  assert.equal(partialSingle.deliveries.benzin, partialSingle.affordableLiters);

  // 4) Emergency free refill when targeted tank < 30 L and player is broke
  state.cash = 0;
  state.fuels = { benzin: 10, dizel: 200, lpg: 200 };
  const emSingle = getTankerRefillQuote(state, 'benzin');
  assert.equal(emSingle.isEmergencyFree, true);
  assert.equal(emSingle.actualCost, 0);
  assert.equal(emSingle.affordableLiters, 100);
  assert.deepEqual(emSingle.deliveries, { benzin: 100 });

  const emAll = getTankerRefillQuote(state, 'all');
  assert.equal(emAll.isEmergencyFree, true);
  assert.equal(emAll.actualCost, 0);
  assert.equal(emAll.affordableLiters, 100);
  assert.deepEqual(emAll.deliveries, { benzin: 100 });

  // Non-critical targeted tank when broke is NOT eligible for emergency free refill
  const nonCritical = getTankerRefillQuote(state, 'dizel');
  assert.equal(nonCritical.isEmergencyFree, false);
  assert.equal(nonCritical.affordableLiters, 0);
  assert.deepEqual(nonCritical.deliveries, {});
});

test('Economy upgrades and expandToNextBranch resets 3 tanks & upgrades while keeping totalEarned & branchIndex', () => {
  const state = createRuntimeState(createInitialSaveData('Test İstasyon'), false);
  state.cash = 2000;

  assert.equal(buyStationUpgrade(state, 'pumps').ok, true);
  assert.equal(buyStationUpgrade(state, 'tankCapacity').ok, true);
  assert.equal(buyStaffUpgrade(state, 'attendant').ok, true);
  assert.equal(buyFacilityUpgrade(state, 'market').ok, true);
  assert.equal(state.upgrades.pumps, 2);
  assert.equal(state.upgrades.tankCapacity, 1);
  assert.equal(state.staff.attendant, 1);
  assert.equal(state.facilities.market, 1);

  state.fuels = { benzin: 40, dizel: 55, lpg: 70 };

  // Branch expansion unlocks at 15000 lifetime earned
  addCash(state, 16000);
  const totalEarnedBefore = state.stats.totalEarned;
  const check = canExpandToNextBranch(state);
  assert.equal(check.canExpand, true);
  assert.equal(check.nextBranch?.city, 'Ankara');

  const exp = expandToNextBranch(state);
  assert.equal(exp.ok, true);
  assert.equal(exp.newBranchIndex, 1);
  assert.equal(state.branchIndex, 1);
  assert.equal(state.stats.totalEarned, totalEarnedBefore);
  assert.equal(state.stats.branchEarned, 0);

  // Upgrades, staff, facilities, and 3 tanks reset to initial values
  const fresh = createInitialSaveData('Test İstasyon');
  assert.deepEqual(state.fuels, fresh.fuels);
  assert.deepEqual(state.upgrades, fresh.upgrades);
  assert.deepEqual(state.staff, fresh.staff);
  assert.deepEqual(state.facilities, fresh.facilities);
  assert.equal(state.cash, Math.round(450 * 1.6));
});

test('adjustStarRating clamps [1.0, 5.0] and getStarRatingModifiers returns expected multipliers', () => {
  const state = createRuntimeState(createInitialSaveData('Yıldız Test'), false);
  assert.equal(state.starRating, 3.5);

  assert.equal(adjustStarRating(state, 10), 5.0);
  assert.equal(state.starRating, 5.0);
  const high = getStarRatingModifiers(state);
  assert.equal(Number(high.profitMult.toFixed(4)), 1.16);
  assert.equal(Number(high.vipMult.toFixed(4)), 1.5);
  assert.equal(Number(high.spawnRateMult.toFixed(4)), 1.24);

  assert.equal(adjustStarRating(state, -10), 1.0);
  assert.equal(state.starRating, 1.0);
  const low = getStarRatingModifiers(state);
  assert.equal(low.profitMult, 0.85);
  assert.equal(low.vipMult, 0.6);
  assert.equal(low.spawnRateMult, 0.8);

  state.starRating = 3.0;
  const mid = getStarRatingModifiers(state);
  assert.equal(mid.profitMult, 1.0);
  assert.equal(mid.vipMult, 1.0);
  assert.equal(mid.spawnRateMult, 1.0);

  // Rounding & non-finite safety
  assert.equal(adjustStarRating(state, 0.126), 3.13);
  assert.equal(adjustStarRating(state, Number.NaN), 3.13);
  assert.equal(adjustStarRating(state, Number.POSITIVE_INFINITY), 3.13);
});

test('getSpillCleanBonus scales positively with pumps and branchMultiplier', () => {
  const state = createRuntimeState(createInitialSaveData('Temizlik Test'), false);

  state.branchIndex = 0; // 1.0x
  state.upgrades.pumps = 1;
  const b0p1 = getSpillCleanBonus(state);
  state.upgrades.pumps = 2;
  const b0p2 = getSpillCleanBonus(state);
  state.upgrades.pumps = 4;
  const b0p4 = getSpillCleanBonus(state);

  assert.equal(b0p1, 75);
  assert.equal(b0p2, 95);
  assert.equal(b0p4, 135);
  assert.ok(b0p1 > 0 && b0p2 > b0p1 && b0p4 > b0p2);

  state.branchIndex = 1; // 1.6x
  const b1p4 = getSpillCleanBonus(state);
  assert.equal(b1p4, Math.round(135 * 1.6));
  assert.ok(b1p4 > b0p4);

  state.branchIndex = 2; // 2.4x
  const b2p4 = getSpillCleanBonus(state);
  assert.equal(b2p4, Math.round(135 * 2.4));
  assert.ok(b2p4 > b1p4);
});

test('maybeSpawnDecision and resolveDecision cover cash=0 safety, tour_bus_deal, vip_detour, invalid guard, counter, and cooldown', () => {
  const state = createRuntimeState(createInitialSaveData('Karar Test'), false);
  const idxOf = (id: string) => DECISION_POOL.findIndex((d) => d.id === id);
  const rngFor = (id: string) => () => (idxOf(id) + 0.1) / DECISION_POOL.length;

  // Guard: resolving with no pending decision fails
  assert.equal(resolveDecision(state, 'accept').ok, false);

  // Guard: spawning while pending returns null
  const spawnedSpot = maybeSpawnDecision(state, rngFor('spot_fuel_offer'));
  assert.ok(spawnedSpot);
  assert.equal(spawnedSpot.id, 'spot_fuel_offer');
  assert.equal(maybeSpawnDecision(state, rngFor('tour_bus_deal')), null);

  // Invalid option guard preserves pending decision and stats
  state.nextDecisionCooldownSec = 9;
  const badOpt = resolveDecision(state, 'nonexistent_option');
  assert.equal(badOpt.ok, false);
  assert.equal(state.pendingDecision?.id, 'spot_fuel_offer');
  assert.equal(state.stats.decisionsMade, 0);
  assert.equal(state.nextDecisionCooldownSec, 9);

  // cash=0 safety on spot_fuel_offer buy fails safely, pass succeeds
  state.cash = 0;
  state.fuels.dizel = 100;
  const cantBuy = resolveDecision(state, 'buy');
  assert.equal(cantBuy.ok, false);
  assert.equal(state.cash, 0);
  assert.equal(state.fuels.dizel, 100);
  assert.equal(state.pendingDecision?.id, 'spot_fuel_offer');
  assert.equal(state.stats.decisionsMade, 0);

  const passed = resolveDecision(state, 'pass', () => 0.4);
  assert.equal(passed.ok, true);
  assert.equal(state.cash, 90);
  assert.equal(state.pendingDecision, null);
  assert.equal(state.stats.decisionsMade, 1);
  assert.equal(state.nextDecisionCooldownSec, 55 + 0.4 * 25);

  // cash=0 safety on night_inspection inspect fails safely, skip succeeds
  maybeSpawnDecision(state, rngFor('night_inspection'));
  state.cash = 0;
  const cantInspect = resolveDecision(state, 'inspect');
  assert.equal(cantInspect.ok, false);
  assert.equal(state.cash, 0);
  assert.equal(state.pendingDecision?.id, 'night_inspection');
  const skipped = resolveDecision(state, 'skip', () => 0.2);
  assert.equal(skipped.ok, true);
  assert.equal(state.cash, 110);
  assert.equal(state.stats.decisionsMade, 2);
  assert.equal(state.nextDecisionCooldownSec, 55 + 0.2 * 25);

  // tour_bus_deal accept returns spawnBuses: 3 and resets cooldown
  maybeSpawnDecision(state, rngFor('tour_bus_deal'));
  const busDeal = resolveDecision(state, 'accept', () => 0.8);
  assert.equal(busDeal.ok, true);
  assert.equal(busDeal.spawnBuses, 3);
  assert.equal(state.pendingDecision, null);
  assert.equal(state.stats.decisionsMade, 3);
  assert.equal(state.nextDecisionCooldownSec, 55 + 0.8 * 25);

  // vip_detour priority triggers golden_hour and boosts starRating
  state.starRating = 3.5;
  state.activeEvent = null;
  maybeSpawnDecision(state, rngFor('vip_detour'));
  const vipDeal = resolveDecision(state, 'priority', () => 0.5);
  assert.equal(vipDeal.ok, true);
  assert.equal(vipDeal.triggeredEvent, 'golden_hour');
  assert.equal(state.activeEvent?.id, 'golden_hour');
  assert.ok((state.activeEvent?.remainingSec ?? 0) > 0);
  assert.equal(state.starRating, 3.7);
  assert.equal(state.pendingDecision, null);
  assert.equal(state.stats.decisionsMade, 4);
  assert.equal(state.nextDecisionCooldownSec, 55 + 0.5 * 25);
});

test('Fleet contracts listing, acceptance guards, and completion payout/buff/counter', () => {
  const state = createRuntimeState(createInitialSaveData('Kontrat Test'), false);
  const baseContracts = getAvailableContracts(state);
  assert.equal(baseContracts.length, 3);
  assert.equal(new Set(baseContracts.map((c) => c.id)).size, 3);

  // Special facility unlocks service_pro in available list and branch multiplier scales rewardCash
  state.branchIndex = 1; // 1.6x
  state.facilities.carWash = 1;
  const specContracts = getAvailableContracts(state);
  assert.equal(specContracts.length, 3);
  assert.ok(specContracts.some((c) => c.id === 'service_pro'));
  const expressTpl = CONTRACT_TEMPLATES.find((t) => t.id === 'express_rush')!;
  const listedExpress = specContracts.find((c) => c.id === 'express_rush')!;
  assert.equal(listedExpress.rewardCash, Math.round(expressTpl.rewardBase * 1.6));

  // Invalid contract ID rejected
  assert.equal(acceptContract(state, 'unknown_contract').ok, false);
  assert.equal(state.activeContract, null);

  // Accept valid contract
  const accepted = acceptContract(state, 'express_rush');
  assert.equal(accepted.ok, true);
  assert.equal(state.activeContract?.id, 'express_rush');
  const expectedReward = Math.round(expressTpl.rewardBase * 1.6);
  assert.equal(state.activeContract?.rewardCash, expectedReward);

  // Cannot accept second contract while one is active
  assert.equal(acceptContract(state, 'bulk_fuel').ok, false);

  // Mismatched metric and non-positive/NaN deltas ignored
  assert.equal(recordContractProgress(state, 'liters', 50).completed, false);
  assert.equal(recordContractProgress(state, 'cars', 0).completed, false);
  assert.equal(recordContractProgress(state, 'cars', Number.NaN).completed, false);
  assert.equal(state.activeContract?.progress, 0);

  // Partial progress
  const p1 = recordContractProgress(state, 'cars', 4);
  assert.equal(p1.completed, false);
  assert.equal(state.activeContract?.progress, 4);

  // Complete contract
  const cashBefore = state.cash;
  const totalBefore = state.stats.totalEarned;
  const done = recordContractProgress(state, 'cars', 3);
  assert.equal(done.completed, true);
  assert.equal(done.reward, expectedReward);
  assert.equal(state.cash, cashBefore + expectedReward);
  assert.equal(state.stats.totalEarned, totalBefore + expectedReward);
  assert.equal(state.contractBuffSec, expressTpl.buffDurationSec);
  assert.equal(state.stats.contractsCompleted, 1);
  assert.equal(state.activeContract, null);
});

test('stepEconomy oscillates 3-fuel marketHistory (capped at 16) and handles decision/contract expiry', () => {
  const state = createRuntimeState(createInitialSaveData('Tick Test'), false);
  state.started = true;
  state.stats.carsServed = 3;

  // Fill marketHistory to cap (16) and force oscillation on next tick
  for (const ft of FUEL_TYPE_LIST) {
    state.marketHistory[ft] = new Array(16).fill(1.0);
  }
  state.marketTimerSec = 0.05;
  state.nextDecisionCooldownSec = 0.05;

  const ev1 = stepEconomy(state, 0.2, () => 0.15);
  assert.ok(ev1.marketChanged.length >= 1);
  for (const ft of FUEL_TYPE_LIST) {
    assert.equal(state.marketHistory[ft].length, 16, `${ft} history must stay capped at 16`);
    const last = state.marketHistory[ft].at(-1)!;
    assert.ok(last >= 0.62 && last <= 1.44, `${ft} sample out of bounds: ${last}`);
  }
  assert.ok(state.marketTimerSec >= 24 && state.marketTimerSec <= 36);
  assert.equal(ev1.decisionSpawned, true);
  assert.ok(state.pendingDecision);

  // Also check growth from shorter array (e.g., 12 -> 13)
  state.marketHistory.benzin = new Array(12).fill(1.0);
  state.marketTimerSec = 0.05;
  stepEconomy(state, 0.2, () => 0.6);
  assert.equal(state.marketHistory.benzin.length, 13);

  // Decision expiry & contract expiry
  state.pendingDecision!.remainingSec = 0.05;
  assert.equal(acceptContract(state, 'express_rush').ok, true);
  state.activeContract!.remainingSec = 0.05;

  const ev2 = stepEconomy(state, 0.2, () => 0.3);
  assert.equal(ev2.decisionExpired, true);
  assert.equal(state.pendingDecision, null);
  assert.equal(state.nextDecisionCooldownSec, 52 + 0.3 * 25);
  assert.equal(ev2.contractExpired, true);
  assert.equal(state.activeContract, null);
});

