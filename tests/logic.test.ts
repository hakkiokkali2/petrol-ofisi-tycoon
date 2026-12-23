import assert from 'node:assert/strict';
import test from 'node:test';
import { FUEL_MARKET_TIERS, createInitialSaveData, createRuntimeState } from '../src/core/config.ts';
import {
  addCash,
  buyFacilityUpgrade,
  buyStaffUpgrade,
  buyStationUpgrade,
  canExpandToNextBranch,
  expandToNextBranch,
  getTankerRefillQuote,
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
