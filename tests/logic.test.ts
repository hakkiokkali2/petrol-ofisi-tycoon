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
  getBaseFillRatePerSec,
  getGlobalProfitMultiplier,
  getSpillCleanBonus,
  getStarRatingModifiers,
  getTankerRefillQuote,
  getTapTipAmount,
  maybeSpawnDecision,
  recordContractProgress,
  registerComboTapWithOverdrive,
  resolveDecision,
  stepEconomy,
} from '../src/core/economy.ts';
import {
  LEGACY_V1_PRIMARY_KEY,
  SAVE_CODE_PREFIX,
  SAVE_PRIMARY_KEY,
  exportSaveCode,
  extractSaveData,
  importSaveCode,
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
import { BIOMES, getBiomeByIndex } from '../src/game/biomes.ts';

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

test('registerComboTapWithOverdrive ramps combo 1..5, charges +25/tap at combo 5, and triggers 10s overdrive at 100', () => {
  const state = createRuntimeState(createInitialSaveData('Overdrive Test'), false);
  state.started = true;

  // Taps 1..4 ramp combo without charging overdrive
  for (let expectedCombo = 1; expectedCombo <= 4; expectedCombo++) {
    const r = registerComboTapWithOverdrive(state);
    assert.equal(r.combo, expectedCombo);
    assert.equal(r.charge, 0);
    assert.equal(r.triggeredOverdrive, false);
    assert.equal(state.overdriveCharge, 0);
    assert.equal(state.overdriveTimerSec, 0);
    assert.equal(state.comboTimerSec, 2.8);
  }

  // Tap 5 reaches combo 5 AND adds first +25 charge
  const t5 = registerComboTapWithOverdrive(state);
  assert.equal(t5.combo, 5);
  assert.equal(t5.charge, 25);
  assert.equal(t5.triggeredOverdrive, false);
  assert.equal(state.stats.maxCombo, 5);

  const t6 = registerComboTapWithOverdrive(state);
  assert.equal(t6.combo, 5);
  assert.equal(t6.charge, 50);
  assert.equal(t6.triggeredOverdrive, false);

  const t7 = registerComboTapWithOverdrive(state);
  assert.equal(t7.combo, 5);
  assert.equal(t7.charge, 75);
  assert.equal(t7.triggeredOverdrive, false);

  // Tap 8 hits 100 charge -> resets charge to 0, activates 10s overdrive
  const t8 = registerComboTapWithOverdrive(state);
  assert.equal(t8.combo, 5);
  assert.equal(t8.charge, 0);
  assert.equal(t8.triggeredOverdrive, true);
  assert.equal(state.overdriveCharge, 0);
  assert.equal(state.overdriveTimerSec, 10);

  // While overdrive is active, extra taps do not accumulate charge or re-trigger
  const t9 = registerComboTapWithOverdrive(state);
  assert.equal(t9.combo, 5);
  assert.equal(t9.charge, 0);
  assert.equal(t9.triggeredOverdrive, false);
  assert.equal(state.overdriveTimerSec, 10);
});

test('Overdrive multiplies fill rate (2.0x), tap tip (1.35x), and global profit (1.35x)', () => {
  const state = createRuntimeState(createInitialSaveData('Çarpan Test'), false);
  state.started = true;
  state.upgrades.turboNozzle = 2;
  state.staff.manager = 1;
  state.staff.cashier = 2;
  state.branchIndex = 1;
  state.starRating = 4.0;
  state.activeEvent = { id: 'vip_convoy', remainingSec: 15, durationSec: 15 };

  // Baseline (overdrive inactive)
  state.overdriveTimerSec = 0;
  const fillBaseNoAtt = getBaseFillRatePerSec(state, false);
  const fillBaseAtt = getBaseFillRatePerSec(state, true);
  const profitBase = getGlobalProfitMultiplier(state);
  const tipBase = getTapTipAmount(state, 'vip', 5);

  // Activate overdrive
  state.overdriveTimerSec = 8.5;
  const fillOdNoAtt = getBaseFillRatePerSec(state, false);
  const fillOdAtt = getBaseFillRatePerSec(state, true);
  const profitOd = getGlobalProfitMultiplier(state);
  const tipOd = getTapTipAmount(state, 'vip', 5);

  assert.equal(fillOdNoAtt, fillBaseNoAtt * 2.0);
  assert.equal(fillOdAtt, fillBaseAtt * 2.0);
  assert.ok(Math.abs(profitOd / profitBase - 1.35) < 1e-12, `expected 1.35x profit, got ${profitOd / profitBase}`);

  // getTapTipAmount rounds to integer; verify exact formula with 1.35x and ratio within rounding tolerance
  const rawBaseTip = 3.5 * 2.6 * 1.0 * 1.0 * 1.6 * (1 + 5 * 0.25) * 3.0;
  assert.equal(tipBase, Math.round(rawBaseTip));
  assert.equal(tipOd, Math.round(rawBaseTip * 1.35));
  assert.ok(Math.abs(tipOd / tipBase - 1.35) < 0.02, `expected ~1.35x tip, got ${tipOd / tipBase}`);
});

test('stepEconomy decays overdriveTimerSec and decays overdriveCharge at 10/sec only when combo & overdrive expire', () => {
  const state = createRuntimeState(createInitialSaveData('Decay Test'), false);
  state.started = true;
  state.settings.gameSpeed = 1;
  state.marketTimerSec = 999;
  state.nextEventCooldownSec = 999;
  state.nextDecisionCooldownSec = 999;

  // 1) Overdrive timer decays cleanly with simDt
  state.overdriveTimerSec = 1.0;
  state.overdriveCharge = 60;
  state.comboTimerSec = 0;
  stepEconomy(state, 0.25);
  assert.ok(Math.abs(state.overdriveTimerSec - 0.75) < 1e-9);
  // While overdriveTimerSec > 0, charge must NOT decay
  assert.equal(state.overdriveCharge, 60);

  // Decay remaining overdriveTimerSec (capped per tick at 0.25s)
  stepEconomy(state, 0.25); // 0.50s left
  stepEconomy(state, 0.25); // 0.25s left
  assert.ok(Math.abs(state.overdriveTimerSec - 0.25) < 1e-9);
  assert.equal(state.overdriveCharge, 60);

  // Expiry tick brings overdriveTimerSec to 0 and immediately applies same-tick charge decay (-2.5)
  stepEconomy(state, 0.25);
  assert.equal(state.overdriveTimerSec, 0);
  assert.ok(Math.abs(state.overdriveCharge - 57.5) < 1e-9);

  // Reset charge to 60 for combo guard & 10/sec decay checks
  state.overdriveCharge = 60;

  // 2) While comboTimerSec > 0, overdriveCharge must NOT decay
  state.comboCount = 5;
  state.comboTimerSec = 1.0;
  stepEconomy(state, 0.2);
  assert.ok(Math.abs(state.comboTimerSec - 0.8) < 1e-9);
  assert.equal(state.overdriveCharge, 60);

  // 3) Once comboTimerSec <= 0 && overdriveTimerSec <= 0, charge decays at 10/sec
  state.comboTimerSec = 0;
  state.comboCount = 0;
  state.overdriveTimerSec = 0;
  stepEconomy(state, 0.2);
  assert.ok(Math.abs(state.overdriveCharge - 58) < 1e-9);
  stepEconomy(state, 0.5);
  assert.ok(Math.abs(state.overdriveCharge - 53) < 1e-9);

  // Clamps cleanly at 0
  state.overdriveCharge = 3;
  stepEconomy(state, 0.5);
  assert.equal(state.overdriveCharge, 0);
});

test('BIOMES contains all 5 unique regions with valid treeKey values and getBiomeByIndex clamps safely', () => {
  const validTreeKeys = new Set(['tree_round', 'tree_cypress', 'tree_palm', 'planter_modern']);
  assert.equal(BIOMES.length, 5);

  const ids = new Set<string>();
  const names = new Set<string>();
  for (let i = 0; i < 5; i++) {
    const b = BIOMES[i];
    assert.equal(b.index, i, `Biome ${i} index mismatch`);
    assert.ok(b.id.trim().length > 0, `Biome ${i} missing id`);
    assert.ok(b.name.trim().length > 0, `Biome ${i} missing name`);
    assert.equal(ids.has(b.id), false, `Duplicate biome id: ${b.id}`);
    assert.equal(names.has(b.name), false, `Duplicate biome name: ${b.name}`);
    ids.add(b.id);
    names.add(b.name);
    assert.ok(validTreeKeys.has(b.treeKey), `Invalid treeKey for ${b.id}: ${b.treeKey}`);
    assert.equal(getBiomeByIndex(i).id, b.id);
  }

  // Antalya coastal biome check
  assert.equal(getBiomeByIndex(3).id, 'antalya');
  assert.equal(getBiomeByIndex(3).treeKey, 'tree_palm');

  // Out-of-range & fractional index clamping
  assert.equal(getBiomeByIndex(-5).id, BIOMES[0].id);
  assert.equal(getBiomeByIndex(-1).id, BIOMES[0].id);
  assert.equal(getBiomeByIndex(5).id, BIOMES[4].id);
  assert.equal(getBiomeByIndex(99).id, BIOMES[4].id);
  assert.equal(getBiomeByIndex(2.9).id, BIOMES[2].id);
});

test('exportSaveCode and importSaveCode preserve UTF-8 Turkish characters round-trip', () => {
  const state = createRuntimeState(createInitialSaveData('Yıldız Göktürk'), true);
  state.cash = 15432;
  state.branchIndex = 3;
  state.upgrades.pumps = 3;
  state.fuels = { benzin: 245, dizel: 190, lpg: 165 };
  state.activeContract = {
    id: 'turkish_utf8_test',
    title: 'Şahinbey Göktürk İstasyonu ₺',
    metric: 'cars',
    target: 10,
    progress: 4,
    remainingSec: 65,
    durationSec: 120,
    rewardCash: 950,
    buffDurationSec: 30,
  };

  const exported = exportSaveCode(extractSaveData(state));
  assert.ok(exported.startsWith(SAVE_CODE_PREFIX), `Expected ${SAVE_CODE_PREFIX} prefix`);

  const imported = importSaveCode(exported);
  assert.equal(imported.ok, true);
  if (imported.ok) {
    assert.equal(imported.migratedFromV1, false);
    assert.equal(imported.data.version, 2);
    assert.equal(imported.data.stationName, 'Yıldız Göktürk');
    assert.equal(imported.data.cash, 15432);
    assert.equal(imported.data.branchIndex, 3);
    assert.equal(imported.data.upgrades.pumps, 3);
    assert.deepEqual(imported.data.fuels, { benzin: 245, dizel: 190, lpg: 165 });
    assert.equal(imported.data.activeContract?.title, 'Şahinbey Göktürk İstasyonu ₺');
    assert.equal(imported.data.activeContract?.progress, 4);
  }

  // Explicitly cover every Turkish special character: ş, ğ, ı, İ, ö, ü, ç, ₺
  const stateChars = createRuntimeState(createInitialSaveData('Çağış Öztürk'), true);
  stateChars.activeContract = {
    id: 'turkish_all_chars',
    title: 'ş ğ ı İ ö ü ç ₺ İstasyonu',
    metric: 'liters',
    target: 200,
    progress: 50,
    remainingSec: 80,
    durationSec: 120,
    rewardCash: 1200,
    buffDurationSec: 45,
  };
  const importedChars = importSaveCode(exportSaveCode(extractSaveData(stateChars)));
  assert.equal(importedChars.ok, true);
  if (importedChars.ok) {
    assert.equal(importedChars.data.stationName, 'Çağış Öztürk');
    assert.equal(importedChars.data.activeContract?.title, 'ş ğ ı İ ö ü ç ₺ İstasyonu');
  }
});

test('importSaveCode accepts whitespace-wrapped POT2 codes and rejects empty or garbage input', () => {
  const state = createRuntimeState(createInitialSaveData('Boşluk Test'), true);
  state.cash = 2750;
  const code = exportSaveCode(extractSaveData(state));

  // Wrap with leading/trailing whitespace and internal line breaks/tabs
  const mid1 = Math.floor(code.length / 3);
  const mid2 = Math.floor((code.length * 2) / 3);
  const wrapped = `  \n\t ${code.slice(0, mid1)}\r\n  ${code.slice(mid1, mid2)}\t\n${code.slice(mid2)}  \n `;
  const resWrapped = importSaveCode(wrapped);
  assert.equal(resWrapped.ok, true);
  if (resWrapped.ok) {
    assert.equal(resWrapped.data.stationName, 'Boşluk Test');
    assert.equal(resWrapped.data.cash, 2750);
  }

  // Empty, whitespace-only, prefix-only, and garbage strings must fail
  for (const bad of ['', '   \n\t  ', 'POT2:', 'POT2:   ', 'POT2:!!!not-base64!!!', 'garbage text', '{}', '[]', '12345']) {
    const r = importSaveCode(bad);
    assert.equal(r.ok, false, `Expected failure for input: ${JSON.stringify(bad)}`);
    if (!r.ok) {
      assert.ok(r.error.trim().length > 0);
    }
  }
});

test('importSaveCode rejects tampered checksums and tampered payloads', () => {
  const state = createRuntimeState(createInitialSaveData('Güvenlik Test'), true);
  state.cash = 500;
  const payload = extractSaveData(state);
  const rawEnvelope = JSON.parse(makeEnvelope(payload as unknown as Record<string, unknown>)) as {
    checksum: string;
    payload: Record<string, unknown>;
  };

  // Tampered checksum in raw JSON envelope
  const badChecksumRaw = JSON.stringify({
    checksum: rawEnvelope.checksum === '00000000' ? '11111111' : '00000000',
    payload: rawEnvelope.payload,
  });
  assert.equal(importSaveCode(badChecksumRaw).ok, false);

  // Tampered payload with original checksum in raw JSON envelope
  const tamperedPayloadRaw = JSON.stringify({
    checksum: rawEnvelope.checksum,
    payload: { ...rawEnvelope.payload, cash: 9999999 },
  });
  assert.equal(importSaveCode(tamperedPayloadRaw).ok, false);

  // Tampered checksum inside valid UTF-8 base64 POT2: code
  const tamperedB64 = Buffer.from(badChecksumRaw, 'utf8').toString('base64');
  assert.equal(importSaveCode(`${SAVE_CODE_PREFIX}${tamperedB64}`).ok, false);
});

test('importSaveCode refuses forged valid FNV-1a envelope with version 99 in Turkish', () => {
  const base = extractSaveData(createRuntimeState(createInitialSaveData('Gelecek Sürüm'), false));
  const futurePayload = { ...base, version: 99 };
  const futureRaw = makeEnvelope(futurePayload as unknown as Record<string, unknown>);
  const futureCode = `${SAVE_CODE_PREFIX}${Buffer.from(futureRaw, 'utf8').toString('base64')}`;

  for (const input of [futureRaw, futureCode]) {
    const res = importSaveCode(input);
    assert.equal(res.ok, false);
    if (!res.ok) {
      assert.match(res.error.toLocaleLowerCase('tr-TR'), /yeni/, `Expected Turkish 'yeni' in: ${res.error}`);
      assert.match(res.error.toLocaleLowerCase('tr-TR'), /sürüm/, `Expected Turkish 'sürüm' in: ${res.error}`);
    }
  }
});

test('importSaveCode migrates legacy v1 envelope from raw JSON and POT2 code with migratedFromV1=true', () => {
  const legacyV1: SaveDataV1 = {
    version: 1,
    savedAt: 1735000000000,
    stationName: 'Eski Şube Çağrı',
    branchIndex: 1,
    cash: 6100,
    fuel: 300,
    pricingPolicy: 'premium',
    marketTier: 'expensive',
    marketTimerSec: 18,
    dayTimeHours: 19.5,
    activeWeather: 'rain',
    weatherTimerSec: 40,
    upgrades: {
      pumps: 3,
      turboNozzle: 2,
      fuelQuality: 1,
      tankCapacity: 1,
      solarRoof: 0,
      autoTanker: 0,
    },
    staff: {
      attendant: 2,
      cashier: 1,
      ledSign: 1,
      manager: 0,
    },
    facilities: {
      market: 1,
      carWash: 1,
      tireService: 0,
      evCharger: 0,
      highwayCafe: 0,
    },
    missionIndex: 4,
    claimedAchievements: ['ach_first_car'],
    stats: {
      totalEarned: 19500,
      branchEarned: 4500,
      carsServed: 42,
      vipServed: 5,
      litersSold: 1200,
      maxCombo: 5,
      pumpsRepaired: 2,
      tankersCalled: 4,
      playTimeSec: 900,
      incomeHistory: [30, 45, 50],
    },
    settings: {
      soundEnabled: false,
      soundVolume: 0.4,
      quality: 'high',
      timeLock: 'night',
      weatherMode: 'rain',
      gameSpeed: 1.5,
      reduceMotion: true,
    },
  };

  const rawV1 = makeEnvelope(legacyV1 as unknown as Record<string, unknown>);
  const pot2V1 = `${SAVE_CODE_PREFIX}${Buffer.from(rawV1, 'utf8').toString('base64')}`;

  for (const input of [rawV1, pot2V1]) {
    const res = importSaveCode(input);
    assert.equal(res.ok, true);
    if (res.ok) {
      assert.equal(res.migratedFromV1, true);
      assert.equal(res.data.version, 2);
      assert.equal(res.data.stationName, 'Eski Şube Çağrı');
      assert.equal(res.data.branchIndex, 1);
      assert.equal(res.data.cash, 6100);
      assert.equal(res.data.pricingPolicy, 'premium');
      assert.deepEqual(res.data.fuels, { benzin: 180, dizel: 165, lpg: 150 });
      assert.deepEqual(res.data.marketTiers, {
        benzin: 'expensive',
        dizel: 'expensive',
        lpg: 'expensive',
      });
      assert.equal(res.data.settings.orientationMode, 'auto');
      assert.equal(res.data.settings.ambientVolume, 0.45);
      assert.equal(res.data.settings.hapticsEnabled, true);
      assert.equal(res.data.stats.evCharged, 0);
    }
  }
});
