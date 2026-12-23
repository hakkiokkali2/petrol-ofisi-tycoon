import { SAVE_VERSION, createInitialSaveData } from './config';
import type { RuntimeGameState, SaveDataV1 } from './types';

export const SAVE_PRIMARY_KEY = 'petrol_ofisi_tycoon_save_v1';
export const SAVE_BACKUP_KEY = 'petrol_ofisi_tycoon_save_v1_bak';
export const SAVE_TEMP_KEY = 'petrol_ofisi_tycoon_save_v1_tmp';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

interface SaveEnvelope {
  checksum: string;
  payload: SaveDataV1;
}

export interface LoadSaveResult {
  data: SaveDataV1;
  found: boolean;
  recoveredFromBackup: boolean;
  refusedNewerVersion: boolean;
}

function fnv1aHash(str: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function clampFinite(val: unknown, fallback: number, min = 0, max = Number.MAX_SAFE_INTEGER): number {
  const num = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

function clampInt(val: unknown, fallback: number, min: number, max: number): number {
  return Math.floor(clampFinite(val, fallback, min, max));
}

export function extractSaveData(state: RuntimeGameState): SaveDataV1 {
  return {
    version: SAVE_VERSION,
    savedAt: Date.now(),
    stationName: (state.stationName || 'Yıldız Petrol').trim().slice(0, 24) || 'Yıldız Petrol',
    branchIndex: clampInt(state.branchIndex, 0, 0, 4),
    cash: clampFinite(state.cash, 350, 0),
    fuel: clampFinite(state.fuel, 420, 0, 10000),
    pricingPolicy:
      state.pricingPolicy === 'economic' || state.pricingPolicy === 'premium' ? state.pricingPolicy : 'balanced',
    marketTier:
      state.marketTier === 'cheap' || state.marketTier === 'expensive' ? state.marketTier : 'normal',
    marketTimerSec: clampFinite(state.marketTimerSec, 30, 1, 120),
    dayTimeHours: clampFinite(state.dayTimeHours, 10.5, 0, 24),
    activeWeather: state.activeWeather === 'rain' ? 'rain' : 'sunny',
    weatherTimerSec: clampFinite(state.weatherTimerSec, 60, 1, 240),
    upgrades: {
      pumps: clampInt(state.upgrades.pumps, 1, 1, 4),
      turboNozzle: clampInt(state.upgrades.turboNozzle, 0, 0, 10),
      fuelQuality: clampInt(state.upgrades.fuelQuality, 0, 0, 10),
      tankCapacity: clampInt(state.upgrades.tankCapacity, 0, 0, 8),
      solarRoof: clampInt(state.upgrades.solarRoof, 0, 0, 5),
      autoTanker: clampInt(state.upgrades.autoTanker, 0, 0, 3),
    },
    staff: {
      attendant: clampInt(state.staff.attendant, 0, 0, 4),
      cashier: clampInt(state.staff.cashier, 0, 0, 6),
      ledSign: clampInt(state.staff.ledSign, 0, 0, 5),
      manager: clampInt(state.staff.manager, 0, 0, 5),
    },
    facilities: {
      market: clampInt(state.facilities.market, 0, 0, 8),
      carWash: clampInt(state.facilities.carWash, 0, 0, 8),
      tireService: clampInt(state.facilities.tireService, 0, 0, 8),
      evCharger: clampInt(state.facilities.evCharger, 0, 0, 8),
      highwayCafe: clampInt(state.facilities.highwayCafe, 0, 0, 8),
    },
    missionIndex: clampInt(state.missionIndex, 0, 0, 99),
    claimedAchievements: Array.isArray(state.claimedAchievements)
      ? state.claimedAchievements.filter((x): x is string => typeof x === 'string').slice(0, 50)
      : [],
    stats: {
      totalEarned: clampFinite(state.stats.totalEarned, 0, 0),
      branchEarned: clampFinite(state.stats.branchEarned, 0, 0),
      carsServed: clampInt(state.stats.carsServed, 0, 0, 1e9),
      vipServed: clampInt(state.stats.vipServed, 0, 0, 1e9),
      litersSold: clampFinite(state.stats.litersSold, 0, 0),
      maxCombo: clampInt(state.stats.maxCombo, 1, 1, 5),
      pumpsRepaired: clampInt(state.stats.pumpsRepaired, 0, 0, 1e9),
      tankersCalled: clampInt(state.stats.tankersCalled, 0, 0, 1e9),
      playTimeSec: clampFinite(state.stats.playTimeSec, 0, 0),
      incomeHistory: Array.isArray(state.stats.incomeHistory)
        ? state.stats.incomeHistory.slice(-60).map((n) => clampFinite(n, 0, 0))
        : new Array(30).fill(0),
    },
    settings: {
      soundEnabled: Boolean(state.settings.soundEnabled),
      soundVolume: clampFinite(state.settings.soundVolume, 0.65, 0, 1),
      quality:
        state.settings.quality === 'balanced' || state.settings.quality === 'battery'
          ? state.settings.quality
          : 'high',
      timeLock:
        state.settings.timeLock === 'day' || state.settings.timeLock === 'night' ? state.settings.timeLock : 'auto',
      weatherMode:
        state.settings.weatherMode === 'sunny' || state.settings.weatherMode === 'rain'
          ? state.settings.weatherMode
          : 'auto',
      gameSpeed: state.settings.gameSpeed === 1.5 ? 1.5 : 1,
      reduceMotion: Boolean(state.settings.reduceMotion),
    },
  };
}

function validateAndNormalize(raw: unknown): { data: SaveDataV1 | null; newerVersion: boolean } {
  if (!raw || typeof raw !== 'object') return { data: null, newerVersion: false };
  const record = raw as Record<string, unknown>;
  const ver = Math.floor(Number(record.version ?? 0));
  if (!Number.isFinite(ver) || ver < 1) return { data: null, newerVersion: false };
  if (ver > SAVE_VERSION) return { data: null, newerVersion: true };

  const defaults = createInitialSaveData();
  const upg = (record.upgrades as Record<string, unknown>) ?? {};
  const stf = (record.staff as Record<string, unknown>) ?? {};
  const fac = (record.facilities as Record<string, unknown>) ?? {};
  const stats = (record.stats as Record<string, unknown>) ?? {};
  const settings = (record.settings as Record<string, unknown>) ?? {};

  const normalized: SaveDataV1 = {
    version: SAVE_VERSION,
    savedAt: clampFinite(record.savedAt, Date.now(), 0),
    stationName:
      typeof record.stationName === 'string' && record.stationName.trim().length > 0
        ? record.stationName.trim().slice(0, 24)
        : defaults.stationName,
    branchIndex: clampInt(record.branchIndex, 0, 0, 4),
    cash: clampFinite(record.cash, defaults.cash, 0),
    fuel: clampFinite(record.fuel, defaults.fuel, 0, 10000),
    pricingPolicy:
      record.pricingPolicy === 'economic' || record.pricingPolicy === 'premium' ? record.pricingPolicy : 'balanced',
    marketTier: record.marketTier === 'cheap' || record.marketTier === 'expensive' ? record.marketTier : 'normal',
    marketTimerSec: clampFinite(record.marketTimerSec, defaults.marketTimerSec, 1, 120),
    dayTimeHours: clampFinite(record.dayTimeHours, defaults.dayTimeHours, 0, 24),
    activeWeather: record.activeWeather === 'rain' ? 'rain' : 'sunny',
    weatherTimerSec: clampFinite(record.weatherTimerSec, defaults.weatherTimerSec, 1, 240),
    upgrades: {
      pumps: clampInt(upg.pumps, 1, 1, 4),
      turboNozzle: clampInt(upg.turboNozzle, 0, 0, 10),
      fuelQuality: clampInt(upg.fuelQuality, 0, 0, 10),
      tankCapacity: clampInt(upg.tankCapacity, 0, 0, 8),
      solarRoof: clampInt(upg.solarRoof, 0, 0, 5),
      autoTanker: clampInt(upg.autoTanker, 0, 0, 3),
    },
    staff: {
      attendant: clampInt(stf.attendant, 0, 0, 4),
      cashier: clampInt(stf.cashier, 0, 0, 6),
      ledSign: clampInt(stf.ledSign, 0, 0, 5),
      manager: clampInt(stf.manager, 0, 0, 5),
    },
    facilities: {
      market: clampInt(fac.market, 0, 0, 8),
      carWash: clampInt(fac.carWash, 0, 0, 8),
      tireService: clampInt(fac.tireService, 0, 0, 8),
      evCharger: clampInt(fac.evCharger, 0, 0, 8),
      highwayCafe: clampInt(fac.highwayCafe, 0, 0, 8),
    },
    missionIndex: clampInt(record.missionIndex, 0, 0, 99),
    claimedAchievements: Array.isArray(record.claimedAchievements)
      ? record.claimedAchievements.filter((x): x is string => typeof x === 'string').slice(0, 50)
      : [],
    stats: {
      totalEarned: clampFinite(stats.totalEarned, 0, 0),
      branchEarned: clampFinite(stats.branchEarned, 0, 0),
      carsServed: clampInt(stats.carsServed, 0, 0, 1e9),
      vipServed: clampInt(stats.vipServed, 0, 0, 1e9),
      litersSold: clampFinite(stats.litersSold, 0, 0),
      maxCombo: clampInt(stats.maxCombo, 1, 1, 5),
      pumpsRepaired: clampInt(stats.pumpsRepaired, 0, 0, 1e9),
      tankersCalled: clampInt(stats.tankersCalled, 0, 0, 1e9),
      playTimeSec: clampFinite(stats.playTimeSec, 0, 0),
      incomeHistory:
        Array.isArray(stats.incomeHistory) && stats.incomeHistory.length > 0
          ? stats.incomeHistory.slice(-60).map((n) => clampFinite(n, 0, 0))
          : new Array(30).fill(0),
    },
    settings: {
      soundEnabled: settings.soundEnabled !== false,
      soundVolume: clampFinite(settings.soundVolume, 0.65, 0, 1),
      quality:
        settings.quality === 'balanced' || settings.quality === 'battery' ? settings.quality : 'high',
      timeLock:
        settings.timeLock === 'day' || settings.timeLock === 'night' ? settings.timeLock : 'auto',
      weatherMode:
        settings.weatherMode === 'sunny' || settings.weatherMode === 'rain' ? settings.weatherMode : 'auto',
      gameSpeed: settings.gameSpeed === 1.5 ? 1.5 : 1,
      reduceMotion: Boolean(settings.reduceMotion),
    },
  };

  return { data: normalized, newerVersion: false };
}

function parseEnvelope(rawText: string | null): { data: SaveDataV1 | null; newerVersion: boolean } {
  if (!rawText) return { data: null, newerVersion: false };
  try {
    const parsed = JSON.parse(rawText) as Partial<SaveEnvelope>;
    if (!parsed || typeof parsed !== 'object' || typeof parsed.checksum !== 'string' || !parsed.payload) {
      return { data: null, newerVersion: false };
    }
    const serializedPayload = JSON.stringify(parsed.payload);
    if (fnv1aHash(serializedPayload) !== parsed.checksum) {
      return { data: null, newerVersion: false };
    }
    return validateAndNormalize(parsed.payload);
  } catch {
    return { data: null, newerVersion: false };
  }
}

export function saveGameAtomic(data: SaveDataV1, storage: StorageLike = window.localStorage): boolean {
  try {
    const payloadJson = JSON.stringify(data);
    const envelope: SaveEnvelope = {
      checksum: fnv1aHash(payloadJson),
      payload: data,
    };
    const serialized = JSON.stringify(envelope);

    // 1. Write to temp slot first (verifies quota & serialization)
    storage.setItem(SAVE_TEMP_KEY, serialized);

    // 2. Rotate existing valid primary into backup
    const prevPrimary = storage.getItem(SAVE_PRIMARY_KEY);
    if (prevPrimary && parseEnvelope(prevPrimary).data) {
      storage.setItem(SAVE_BACKUP_KEY, prevPrimary);
    }

    // 3. Commit primary & clean temp
    storage.setItem(SAVE_PRIMARY_KEY, serialized);
    storage.removeItem(SAVE_TEMP_KEY);
    return true;
  } catch {
    return false;
  }
}

export function loadGameSafe(storage: StorageLike = window.localStorage): LoadSaveResult {
  const primary = parseEnvelope(storage.getItem(SAVE_PRIMARY_KEY));
  if (primary.newerVersion) {
    return {
      data: createInitialSaveData(),
      found: false,
      recoveredFromBackup: false,
      refusedNewerVersion: true,
    };
  }
  if (primary.data) {
    return {
      data: primary.data,
      found: true,
      recoveredFromBackup: false,
      refusedNewerVersion: false,
    };
  }

  // Fallback to backup slot if primary is missing or corrupted
  const backup = parseEnvelope(storage.getItem(SAVE_BACKUP_KEY));
  if (backup.data) {
    // Self-heal primary slot from valid backup
    try {
      const bakRaw = storage.getItem(SAVE_BACKUP_KEY);
      if (bakRaw) storage.setItem(SAVE_PRIMARY_KEY, bakRaw);
    } catch {
      // ignore storage quota errors on self-heal
    }
    return {
      data: backup.data,
      found: true,
      recoveredFromBackup: true,
      refusedNewerVersion: false,
    };
  }

  return {
    data: createInitialSaveData(),
    found: false,
    recoveredFromBackup: false,
    refusedNewerVersion: false,
  };
}

export function clearSavedGame(storage: StorageLike = window.localStorage): void {
  try {
    storage.removeItem(SAVE_PRIMARY_KEY);
    storage.removeItem(SAVE_BACKUP_KEY);
    storage.removeItem(SAVE_TEMP_KEY);
  } catch {
    // ignore
  }
}
