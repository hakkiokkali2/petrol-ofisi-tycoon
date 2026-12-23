import {
  ACHIEVEMENTS,
  BASE_REVENUE_PER_LITER,
  BASE_WHOLESALE_COST_PER_LITER,
  BRANCHES,
  DYNAMIC_EVENTS,
  FACILITY_UPGRADES,
  FUEL_MARKET_TIERS,
  MISSIONS,
  PRICING_POLICIES,
  STAFF_UPGRADES,
  STATION_UPGRADES,
  VEHICLE_SPECS,
  createInitialSaveData,
} from './config';
import type {
  DynamicEventId,
  FacilityId,
  FuelMarketTier,
  PricingPolicy,
  RuntimeGameState,
  StaffId,
  StationUpgradeId,
  UpgradeDef,
  VehicleKind,
} from './types';

export function getUpgradeCost<T extends string>(def: UpgradeDef<T>, currentLevel: number): number {
  const effectiveIdx = def.id === 'pumps' ? Math.max(0, currentLevel - 1) : currentLevel;
  return Math.round(def.baseCost * Math.pow(def.costMultiplier, effectiveIdx));
}

export function getBranchMultiplier(state: RuntimeGameState): number {
  const branch = BRANCHES[Math.min(state.branchIndex, BRANCHES.length - 1)];
  return branch ? branch.multiplier : 1.0;
}

export function getMaxFuelCapacity(state: RuntimeGameState): number {
  return 500 + state.upgrades.tankCapacity * 250;
}

export function getGlobalProfitMultiplier(state: RuntimeGameState): number {
  const branchMult = getBranchMultiplier(state);
  const managerMult = 1 + state.staff.manager * 0.14;
  const cashierMult = 1 + state.staff.cashier * 0.06;
  const eventMult = state.activeEvent?.id === 'golden_hour' ? 2.0 : 1.0;
  return branchMult * managerMult * cashierMult * eventMult;
}

export function getPassiveIncomePerSec(state: RuntimeGameState): number {
  const facilityBase =
    state.facilities.market * 11 +
    state.facilities.carWash * 22 +
    state.facilities.tireService * 38 +
    state.facilities.evCharger * 64 +
    state.facilities.highwayCafe * 105;

  const staffBase = state.staff.cashier * 6 + state.upgrades.solarRoof * 8;
  const raw = facilityBase + staffBase;
  if (raw <= 0) return 0;

  return raw * getGlobalProfitMultiplier(state);
}

export function getFuelRevenueForVehicle(state: RuntimeGameState, kind: VehicleKind, liters: number): number {
  const spec = VEHICLE_SPECS[kind];
  const policy = PRICING_POLICIES[state.pricingPolicy];
  const qualityMult = 1 + state.upgrades.fuelQuality * 0.2;
  const marketBonus = 1 + state.facilities.market * 0.06 + state.facilities.tireService * 0.04;
  const globalMult = getGlobalProfitMultiplier(state);

  const amount = liters * BASE_REVENUE_PER_LITER * spec.revenueBonus * policy.revenueMult * qualityMult * marketBonus * globalMult;
  return Math.max(5, Math.round(amount));
}

export function getTapTipAmount(state: RuntimeGameState, kind: VehicleKind, combo: number): number {
  const spec = VEHICLE_SPECS[kind];
  const policy = PRICING_POLICIES[state.pricingPolicy];
  const vipConvoyMult = state.activeEvent?.id === 'vip_convoy' ? 3.0 : 1.0;
  const qualityMult = 1 + state.upgrades.fuelQuality * 0.15;
  const branchMult = getBranchMultiplier(state);
  const comboMult = 1 + Math.min(combo, 5) * 0.25;
  return Math.max(2, Math.round(3.5 * spec.tipBonus * policy.tipMult * qualityMult * branchMult * comboMult * vipConvoyMult));
}

export function getRepairBonus(state: RuntimeGameState): number {
  const branchMult = getBranchMultiplier(state);
  return Math.round((75 + state.upgrades.pumps * 30 + state.upgrades.fuelQuality * 20) * branchMult);
}

export function getFuelUnitWholesaleCost(state: RuntimeGameState): number {
  const market = FUEL_MARKET_TIERS[state.marketTier];
  const solarDiscount = Math.max(0.65, 1 - state.upgrades.solarRoof * 0.06);
  const autoDiscount = Math.max(0.75, 1 - state.upgrades.autoTanker * 0.07);
  const eventDiscount = state.activeEvent?.id === 'tanker_discount' ? 0.5 : 1.0;
  return BASE_WHOLESALE_COST_PER_LITER * market.costMult * solarDiscount * autoDiscount * eventDiscount;
}

export function getTankerRefillQuote(state: RuntimeGameState): {
  missingLiters: number;
  fullCost: number;
  affordableLiters: number;
  actualCost: number;
  isEmergencyFree: boolean;
} {
  const maxCap = getMaxFuelCapacity(state);
  const missingLiters = Math.max(0, Math.round(maxCap - state.fuel));
  const unitCost = getFuelUnitWholesaleCost(state);
  const fullCost = Math.max(0, Math.round(missingLiters * unitCost));

  if (missingLiters < 15) {
    return { missingLiters: 0, fullCost: 0, affordableLiters: 0, actualCost: 0, isEmergencyFree: false };
  }

  if (state.cash >= fullCost) {
    return { missingLiters, fullCost, affordableLiters: missingLiters, actualCost: fullCost, isEmergencyFree: false };
  }

  // Partial refill with available cash so player never gets stuck
  const partialLiters = Math.floor(state.cash / Math.max(0.05, unitCost));
  if (partialLiters >= 40) {
    return {
      missingLiters,
      fullCost,
      affordableLiters: Math.min(missingLiters, partialLiters),
      actualCost: Math.min(Math.floor(state.cash), Math.round(partialLiters * unitCost)),
      isEmergencyFree: false,
    };
  }

  // Emergency subsidy if fuel is critically low and player is broke
  if (state.fuel < 45) {
    return {
      missingLiters,
      fullCost,
      affordableLiters: Math.min(missingLiters, 140),
      actualCost: 0,
      isEmergencyFree: true,
    };
  }

  return { missingLiters, fullCost, affordableLiters: 0, actualCost: fullCost, isEmergencyFree: false };
}

export function getBaseFillRatePerSec(state: RuntimeGameState, hasAttendant: boolean): number {
  const turboMult = 1 + state.upgrades.turboNozzle * 0.18;
  const attendantMult = hasAttendant ? 1.55 : 1.0;
  return 0.19 * turboMult * attendantMult; // ~5.2s base without upgrades, faster with upgrades/attendant
}

export function getTapFillBoost(state: RuntimeGameState): number {
  return Math.min(0.36, 0.18 + state.upgrades.turboNozzle * 0.015);
}

export function getSpawnIntervalSec(state: RuntimeGameState): number {
  const policy = PRICING_POLICIES[state.pricingPolicy];
  const ledMult = 1 + state.staff.ledSign * 0.14;
  const eventMult = state.activeEvent?.id === 'holiday_traffic' ? 2.1 : state.activeEvent?.id === 'vip_convoy' ? 1.5 : 1.0;
  const pumpsFactor = 1 + (state.upgrades.pumps - 1) * 0.28;
  const baseSec = 4.2;
  return Math.max(0.95, baseSec / (policy.spawnRateMult * ledMult * eventMult * pumpsFactor));
}

export function pickVehicleKind(state: RuntimeGameState, rng = Math.random): VehicleKind {
  if (state.activeEvent?.id === 'vip_convoy') {
    return 'vip';
  }
  const policy = PRICING_POLICIES[state.pricingPolicy];
  const ledBonus = state.staff.ledSign * 0.025;
  const vipChance = Math.min(0.45, (0.07 + ledBonus) * policy.vipChanceMult);
  const r = rng();
  if (r < vipChance) return 'vip';
  if (r < vipChance + 0.19) return 'minibus';
  if (r < vipChance + 0.48) return 'suv';
  return 'sedan';
}

export function addCash(state: RuntimeGameState, amount: number): void {
  if (!Number.isFinite(amount) || amount <= 0) return;
  state.cash += amount;
  state.stats.totalEarned += amount;
  state.stats.branchEarned += amount;
  state.recentRevenueBucket += amount;
}

export function buyStationUpgrade(state: RuntimeGameState, id: StationUpgradeId): { ok: boolean; cost: number; level: number } {
  const def = STATION_UPGRADES.find((u) => u.id === id);
  if (!def) return { ok: false, cost: 0, level: 0 };
  const current = state.upgrades[id];
  if (current >= def.maxLevel) return { ok: false, cost: 0, level: current };
  const cost = getUpgradeCost(def, current);
  if (state.cash < cost) return { ok: false, cost, level: current };

  state.cash -= cost;
  state.upgrades[id] = current + 1;
  if (id === 'tankCapacity') {
    state.fuel = Math.min(getMaxFuelCapacity(state), state.fuel + 150);
  }
  return { ok: true, cost, level: state.upgrades[id] };
}

export function buyStaffUpgrade(state: RuntimeGameState, id: StaffId): { ok: boolean; cost: number; level: number } {
  const def = STAFF_UPGRADES.find((u) => u.id === id);
  if (!def) return { ok: false, cost: 0, level: 0 };
  const current = state.staff[id];
  if (current >= def.maxLevel) return { ok: false, cost: 0, level: current };
  const cost = getUpgradeCost(def, current);
  if (state.cash < cost) return { ok: false, cost, level: current };

  state.cash -= cost;
  state.staff[id] = current + 1;
  return { ok: true, cost, level: state.staff[id] };
}

export function buyFacilityUpgrade(state: RuntimeGameState, id: FacilityId): { ok: boolean; cost: number; level: number } {
  const def = FACILITY_UPGRADES.find((u) => u.id === id);
  if (!def) return { ok: false, cost: 0, level: 0 };
  const current = state.facilities[id];
  if (current >= def.maxLevel) return { ok: false, cost: 0, level: current };
  const cost = getUpgradeCost(def, current);
  if (state.cash < cost) return { ok: false, cost, level: current };

  state.cash -= cost;
  state.facilities[id] = current + 1;
  return { ok: true, cost, level: state.facilities[id] };
}

export function setPricingPolicy(state: RuntimeGameState, policy: PricingPolicy): void {
  state.pricingPolicy = policy;
}

export function registerComboTap(state: RuntimeGameState): number {
  state.comboCount = Math.min(5, state.comboCount + 1);
  state.comboTimerSec = 2.8;
  if (state.comboCount > state.stats.maxCombo) {
    state.stats.maxCombo = state.comboCount;
  }
  return state.comboCount;
}

export function getActiveMission(state: RuntimeGameState) {
  if (state.missionIndex >= MISSIONS.length) return null;
  const def = MISSIONS[state.missionIndex];
  const current = Math.min(def.target, Math.floor(def.progress(state)));
  return {
    def,
    current,
    completed: current >= def.target,
    ratio: Math.min(1, current / Math.max(1, def.target)),
  };
}

export function claimActiveMission(state: RuntimeGameState): { ok: boolean; reward: number; title: string } {
  const active = getActiveMission(state);
  if (!active || !active.completed) return { ok: false, reward: 0, title: '' };
  const reward = Math.round(active.def.reward * getBranchMultiplier(state));
  addCash(state, reward);
  state.missionIndex += 1;
  return { ok: true, reward, title: active.def.title };
}

export function claimAchievement(state: RuntimeGameState, id: string): { ok: boolean; reward: number; title: string } {
  if (state.claimedAchievements.includes(id)) return { ok: false, reward: 0, title: '' };
  const def = ACHIEVEMENTS.find((a) => a.id === id);
  if (!def || !def.check(state)) return { ok: false, reward: 0, title: '' };
  const reward = Math.round(def.reward * getBranchMultiplier(state));
  state.claimedAchievements.push(id);
  addCash(state, reward);
  return { ok: true, reward, title: def.title };
}

export function getUnclaimedAchievementCount(state: RuntimeGameState): number {
  let count = 0;
  for (const ach of ACHIEVEMENTS) {
    if (!state.claimedAchievements.includes(ach.id) && ach.check(state)) {
      count += 1;
    }
  }
  return count;
}

export function canExpandToNextBranch(state: RuntimeGameState): {
  canExpand: boolean;
  nextBranch: (typeof BRANCHES)[number] | null;
  progressRatio: number;
} {
  const next = BRANCHES[state.branchIndex + 1] ?? null;
  if (!next) {
    return { canExpand: false, nextBranch: null, progressRatio: 1 };
  }
  const ratio = Math.min(1, state.stats.totalEarned / next.unlockTotalEarned);
  return {
    canExpand: state.stats.totalEarned >= next.unlockTotalEarned,
    nextBranch: next,
    progressRatio: ratio,
  };
}

export function expandToNextBranch(state: RuntimeGameState): { ok: boolean; newBranchIndex: number } {
  const check = canExpandToNextBranch(state);
  if (!check.canExpand || !check.nextBranch) {
    return { ok: false, newBranchIndex: state.branchIndex };
  }

  const fresh = createInitialSaveData(state.stationName);
  const nextIndex = state.branchIndex + 1;
  const startingBonus = Math.round(450 * BRANCHES[nextIndex].multiplier);

  state.branchIndex = nextIndex;
  state.cash = startingBonus;
  state.fuel = fresh.fuel;
  state.pricingPolicy = 'balanced';
  state.upgrades = { ...fresh.upgrades };
  state.staff = { ...fresh.staff };
  state.facilities = { ...fresh.facilities };
  state.stats.branchEarned = 0;
  state.activeEvent = null;
  state.tankerActive = false;
  state.tankerStage = 'idle';
  state.comboCount = 0;
  state.comboTimerSec = 0;

  return { ok: true, newBranchIndex: nextIndex };
}

export function rollNextFuelMarket(current: FuelMarketTier, rng = Math.random): FuelMarketTier {
  const tiers: FuelMarketTier[] = ['cheap', 'normal', 'expensive'];
  const candidates = tiers.filter((t) => t !== current);
  // Slightly favor normal & cheap for fun buying windows
  const r = rng();
  if (current !== 'normal' && r < 0.45) return 'normal';
  return candidates[Math.floor(rng() * candidates.length)];
}

export function pickRandomDynamicEvent(rng = Math.random): DynamicEventId {
  const ids: DynamicEventId[] = ['holiday_traffic', 'golden_hour', 'vip_convoy', 'tanker_discount'];
  return ids[Math.floor(rng() * ids.length)];
}

export interface TickEvents {
  marketChanged: FuelMarketTier | null;
  weatherChanged: boolean;
  eventStarted: DynamicEventId | null;
  eventEnded: DynamicEventId | null;
  shouldAutoDispatchTanker: boolean;
  sampleRecorded: boolean;
}

export function stepEconomy(state: RuntimeGameState, dtSec: number, rng = Math.random): TickEvents {
  const out: TickEvents = {
    marketChanged: null,
    weatherChanged: false,
    eventStarted: null,
    eventEnded: null,
    shouldAutoDispatchTanker: false,
    sampleRecorded: false,
  };

  const simDt = Math.min(0.25, Math.max(0, dtSec)) * state.settings.gameSpeed;

  // Time of day progression (1 full 24h day = ~180 real seconds at 1x)
  if (state.settings.timeLock === 'day') {
    state.dayTimeHours = 13.0;
  } else if (state.settings.timeLock === 'night') {
    state.dayTimeHours = 22.5;
  } else {
    state.dayTimeHours = (state.dayTimeHours + simDt * (24 / 180)) % 24;
  }

  // Weather progression
  if (state.settings.weatherMode === 'sunny') {
    if (state.activeWeather !== 'sunny') {
      state.activeWeather = 'sunny';
      out.weatherChanged = true;
    }
  } else if (state.settings.weatherMode === 'rain') {
    if (state.activeWeather !== 'rain') {
      state.activeWeather = 'rain';
      out.weatherChanged = true;
    }
  } else {
    state.weatherTimerSec -= simDt;
    if (state.weatherTimerSec <= 0) {
      const nextWeather = state.activeWeather === 'sunny' ? (rng() < 0.4 ? 'rain' : 'sunny') : 'sunny';
      state.weatherTimerSec = nextWeather === 'rain' ? 35 + rng() * 25 : 65 + rng() * 45;
      if (nextWeather !== state.activeWeather) {
        state.activeWeather = nextWeather;
        out.weatherChanged = true;
      }
    }
  }

  if (!state.started) {
    return out;
  }

  state.stats.playTimeSec += dtSec;

  // Passive income tick
  const passiveRate = getPassiveIncomePerSec(state);
  if (passiveRate > 0) {
    addCash(state, passiveRate * simDt);
  }

  // Combo decay
  if (state.comboTimerSec > 0) {
    state.comboTimerSec -= dtSec;
    if (state.comboTimerSec <= 0) {
      state.comboTimerSec = 0;
      state.comboCount = 0;
    }
  }

  // Fuel market oscillation
  state.marketTimerSec -= simDt;
  if (state.marketTimerSec <= 0) {
    state.marketTier = rollNextFuelMarket(state.marketTier, rng);
    state.marketTimerSec = 30 + rng() * 18;
    out.marketChanged = state.marketTier;
  }

  // Dynamic events
  if (state.activeEvent) {
    state.activeEvent.remainingSec -= simDt;
    if (state.activeEvent.remainingSec <= 0) {
      out.eventEnded = state.activeEvent.id;
      state.activeEvent = null;
      state.nextEventCooldownSec = 48 + rng() * 32;
    }
  } else {
    state.nextEventCooldownSec -= simDt;
    if (state.nextEventCooldownSec <= 0) {
      const evId = pickRandomDynamicEvent(rng);
      const def = DYNAMIC_EVENTS[evId];
      state.activeEvent = {
        id: evId,
        remainingSec: def.durationSec,
        durationSec: def.durationSec,
      };
      out.eventStarted = evId;
    }
  }

  // Auto-tanker check
  if (state.upgrades.autoTanker > 0 && !state.tankerActive) {
    const fuelRatio = state.fuel / getMaxFuelCapacity(state);
    if (fuelRatio < 0.28) {
      const quote = getTankerRefillQuote(state);
      if (quote.affordableLiters > 0) {
        out.shouldAutoDispatchTanker = true;
      }
    }
  }

  return out;
}

export function recordIncomeSecondSample(state: RuntimeGameState): void {
  const val = Math.round(state.recentRevenueBucket * 10) / 10;
  state.recentRevenueBucket = 0;
  state.stats.incomeHistory.push(val);
  if (state.stats.incomeHistory.length > 60) {
    state.stats.incomeHistory.shift();
  }
  // Smooth moving average over last 5 seconds for stable HUD/chart reading
  const tail = state.stats.incomeHistory.slice(-5);
  const avg = tail.reduce((acc, n) => acc + n, 0) / Math.max(1, tail.length);
  const passive = getPassiveIncomePerSec(state);
  state.currentIncomePerSec = Math.max(passive, Math.round(avg * 10) / 10);
}

export function computeOfflineEarnings(state: RuntimeGameState, awaySec: number): number {
  if (awaySec < 30) return 0;
  const capped = Math.min(awaySec, 4 * 3600); // max 4 hours
  const passive = getPassiveIncomePerSec(state);
  const baseStationRate = Math.max(2, state.upgrades.pumps * 4 * getBranchMultiplier(state));
  const managerEff = 0.35 + state.staff.manager * 0.12;
  return Math.round((passive + baseStationRate) * capped * Math.min(0.95, managerEff));
}
