import {
  CORPORATE_FLEET_OFFERS,
  TRUCK_PARK_LEVEL_DEFS,
  TRUCK_PARK_MAX_LEVEL,
  createInitialCorporateSlaState,
  createInitialTruckParkState,
} from '../config';
import type {
  CorporateFleetContract,
  CorporateFleetOfferDef,
  CorporateFleetOfferId,
  CorporateSlaSettlement,
  RuntimeGameState,
  VehicleKind,
} from '../types';
import {
  isGodMode,
  recordExpenseBucket,
  spendCash,
  getBranchMultiplier,
  isHeavyTruckBayUnlocked,
  consumeSupply,
  isSupplyEmpty,
  recordDailyMetric,
  adjustStarRating,
  adjustMarketShare,
  addCash,
} from './core';

export function isTruckParkUnlocked(state: RuntimeGameState): boolean {
  return (
    (state.rearLandUnlocked && (state.rearFacilities?.driverRest ?? 0) >= 1) ||
    isHeavyTruckBayUnlocked(state)
  );
}

export function getTruckParkCapacity(state: RuntimeGameState): number {
  if (!isTruckParkUnlocked(state)) return 0;
  const tpLvl = Math.max(0, Math.min(TRUCK_PARK_MAX_LEVEL, Math.floor(state.truckPark?.level ?? 0)));
  if (tpLvl >= 1) {
    return TRUCK_PARK_LEVEL_DEFS[tpLvl - 1]?.capacity ?? 4;
  }
  const restLvl = Math.max(0, Math.floor(state.rearFacilities?.driverRest ?? 0));
  return Math.min(3, Math.max(2, 1 + Math.ceil(restLvl / 2)));
}

export function getTruckParkNightMultiplier(state: RuntimeGameState): number {
  const tpLvl = Math.max(0, Math.min(TRUCK_PARK_MAX_LEVEL, Math.floor(state.truckPark?.level ?? 0)));
  if (tpLvl >= 1) {
    return TRUCK_PARK_LEVEL_DEFS[tpLvl - 1]?.nightMult ?? 1.35;
  }
  return 1.25;
}

export function canUpgradeTruckPark(state: RuntimeGameState): {
  ok: boolean;
  level: number;
  maxLevel: number;
  nextDef: (typeof TRUCK_PARK_LEVEL_DEFS)[number] | null;
  lockedReason?: string;
} {
  const tp = state.truckPark ?? (state.truckPark = createInitialTruckParkState());
  const level = Math.max(0, Math.min(TRUCK_PARK_MAX_LEVEL, Math.floor(tp.level ?? 0)));
  if (level >= TRUCK_PARK_MAX_LEVEL) {
    return { ok: false, level, maxLevel: TRUCK_PARK_MAX_LEVEL, nextDef: null };
  }
  const nextDef = TRUCK_PARK_LEVEL_DEFS[level];
  const god = isGodMode(state);
  if (!god && !isTruckParkUnlocked(state)) {
    return {
      ok: false,
      level,
      maxLevel: TRUCK_PARK_MAX_LEVEL,
      nextDef,
      lockedReason: 'Önce TIR & Şoför Dinlenme veya Ağır Vasıta Peronu açılmalı.',
    };
  }
  if (!god && state.cash < nextDef.cost) {
    return {
      ok: false,
      level,
      maxLevel: TRUCK_PARK_MAX_LEVEL,
      nextDef,
      lockedReason: 'Yetersiz nakit',
    };
  }
  return { ok: true, level, maxLevel: TRUCK_PARK_MAX_LEVEL, nextDef };
}

export function upgradeTruckPark(state: RuntimeGameState): {
  ok: boolean;
  level: number;
  cost: number;
  name: string;
} {
  const check = canUpgradeTruckPark(state);
  if (!check.ok || !check.nextDef) {
    return { ok: false, level: check.level, cost: check.nextDef?.cost ?? 0, name: check.nextDef?.name ?? '' };
  }
  const cost = isGodMode(state) ? 0 : check.nextDef.cost;
  if (cost > 0) {
    if (state.cash < cost) {
      return { ok: false, level: check.level, cost: check.nextDef.cost, name: check.nextDef.name };
    }
    spendCash(state, cost, 'other');
  }
  const tp = state.truckPark ?? (state.truckPark = createInitialTruckParkState());
  tp.level = check.nextDef.level;
  return { ok: true, level: tp.level, cost, name: check.nextDef.name };
}

export interface TruckParkVisitSettlement {
  total: number;
  baseFee: number;
  mealBonus: number;
  serviceBonus: number;
  comboBonus: number;
  isNight: boolean;
  chains: string[];
}

export function settleTruckParkVisit(
  state: RuntimeGameState,
  isNight = state.dayTimeHours >= 20 || state.dayTimeHours < 6
): TruckParkVisitSettlement {
  if (!isTruckParkUnlocked(state)) {
    return { total: 0, baseFee: 0, mealBonus: 0, serviceBonus: 0, comboBonus: 0, isNight, chains: [] };
  }
  const tp = state.truckPark ?? (state.truckPark = createInitialTruckParkState());
  const tpLvl = Math.max(0, Math.min(TRUCK_PARK_MAX_LEVEL, Math.floor(tp.level ?? 0)));
  const restLvl = Math.max(0, Math.floor(state.rearFacilities?.driverRest ?? 0));
  const branchMult = getBranchMultiplier(state);
  const nightMult = isNight ? getTruckParkNightMultiplier(state) : 1;

  const baseFee = Math.round((280 + restLvl * 140 + tpLvl * 160) * branchMult * nightMult);
  const chains: string[] = ['Park & Duş'];

  // Food / Cafe logistics chain (consumes real supply stock)
  let mealBonus = 0;
  const dinerLvl = state.eastWingUnlocked ? Math.max(0, Math.floor(state.hospitality?.diner ?? 0)) : 0;
  const cafeLvl = Math.max(0, Math.floor(state.facilities?.highwayCafe ?? 0));
  if (dinerLvl >= 1 && !isSupplyEmpty(state, 'dinerStock')) {
    consumeSupply(state, 'dinerStock', 2);
    mealBonus = Math.round((210 + dinerLvl * 95) * branchMult);
    chains.push('Lokanta');
  } else if (cafeLvl >= 1 && !isSupplyEmpty(state, 'cafeStock')) {
    consumeSupply(state, 'cafeStock', 2);
    mealBonus = Math.round((150 + cafeLvl * 65) * branchMult);
    chains.push('Kafe');
  }

  // Heavy vehicle / tire check chain
  let serviceBonus = 0;
  const heavyShopLvl = state.serviceCenter?.levels?.heavy ?? 0;
  const tireLvl = Math.max(0, Math.floor(state.facilities?.tireService ?? 0));
  if (heavyShopLvl >= 1) {
    serviceBonus = Math.round((260 + heavyShopLvl * 110) * branchMult);
    chains.push('Ağır Vasıta Kontrol');
  } else if (tireLvl >= 1) {
    serviceBonus = Math.round((130 + tireLvl * 45) * branchMult);
    chains.push('Lastik Kontrol');
  }

  const hasCombo = chains.length >= 2;
  const comboPct = tpLvl >= 1 ? (TRUCK_PARK_LEVEL_DEFS[tpLvl - 1]?.comboBonusPct ?? 25) : 12;
  const comboBonus = hasCombo ? Math.round((baseFee + mealBonus + serviceBonus) * (comboPct / 100)) : 0;
  const total = baseFee + mealBonus + serviceBonus + comboBonus;

  addCash(state, total, 'other');
  recordDailyMetric(state, {
    facilityName: 'Tır Parkı & Mola',
    facilityRevenue: total,
  });
  tp.totalRested += 1;
  tp.todayTrucks += 1;
  tp.todayRevenue += total;
  if (hasCombo) {
    tp.comboCompleted += 1;
    adjustStarRating(state, 0.02);
  }
  return { total, baseFee, mealBonus, serviceBonus, comboBonus, isNight, chains };
}

// ============================================================================
// Corporate Fleet & Fuel Card SLA Contracts
// ============================================================================

export function getCorporateFleetOffers(state: RuntimeGameState): CorporateFleetOfferDef[] {
  const mult = getBranchMultiplier(state);
  return CORPORATE_FLEET_OFFERS.map((offer) => ({
    ...offer,
    rewardPerDay: Math.round(offer.rewardPerDay * mult),
    completionBonus: Math.round(offer.completionBonus * mult),
    penaltyPerDay: Math.round(offer.penaltyPerDay * mult),
  }));
}

export function matchesCorporateFleetVehicle(
  contract: CorporateFleetContract,
  kind: VehicleKind
): boolean {
  if (kind === contract.vehicleKind) return true;
  if (contract.offerId === 'anadolu_kargo' && kind === 'minibus') return true;
  if (contract.offerId === 'belediye_filo' && (kind === 'police' || kind === 'ambulance')) return true;
  return false;
}

export function signCorporateFleetContract(
  state: RuntimeGameState,
  offerId: CorporateFleetOfferId
): { ok: boolean; contract: CorporateFleetContract | null; reason?: string } {
  const sla = state.corporateSla ?? (state.corporateSla = createInitialCorporateSlaState());
  if (sla.active) {
    return { ok: false, contract: null, reason: 'Zaten aktif bir kurumsal sözleşme var.' };
  }
  const offer = getCorporateFleetOffers(state).find((o) => o.id === offerId);
  if (!offer) {
    return { ok: false, contract: null, reason: 'Sözleşme bulunamadı.' };
  }
  const officeLevel = Math.max(1, Math.floor(state.officeLevel ?? 1));
  if (!isGodMode(state) && officeLevel < offer.requiredOfficeLevel) {
    return {
      ok: false,
      contract: null,
      reason: `Ofis Sv.${offer.requiredOfficeLevel} gerekli.`,
    };
  }
  const contract: CorporateFleetContract = {
    offerId: offer.id,
    partnerName: offer.partnerName,
    vehicleKind: offer.vehicleKind,
    fuelType: offer.fuelType,
    daysTotal: offer.daysTotal,
    daysRemaining: offer.daysTotal,
    dailyQuota: offer.dailyQuota,
    servedToday: 0,
    fuelOutageSecToday: 0,
    maxFuelOutageSec: offer.maxFuelOutageSec,
    slaViolations: 0,
    rewardPerDay: offer.rewardPerDay,
    completionBonus: offer.completionBonus,
    penaltyPerDay: offer.penaltyPerDay,
    starReward: offer.starReward,
    shareReward: offer.shareReward,
    totalBonusEarned: 0,
  };
  sla.active = contract;
  return { ok: true, contract };
}

export function cancelCorporateFleetContract(state: RuntimeGameState): boolean {
  const sla = state.corporateSla;
  if (!sla?.active) return false;
  sla.active = null;
  return true;
}

export function recordCorporateFleetService(
  state: RuntimeGameState,
  kind: VehicleKind,
  liters: number
): { matched: boolean; cardBonus: number; quotaReached: boolean } {
  const active = state.corporateSla?.active;
  if (!active || !matchesCorporateFleetVehicle(active, kind)) {
    return { matched: false, cardBonus: 0, quotaReached: false };
  }
  const prevServed = active.servedToday;
  active.servedToday += 1;
  const cardBonus = Math.max(12, Math.round(liters * 0.55 * getBranchMultiplier(state)));
  addCash(state, cardBonus, 'fuel');
  active.totalBonusEarned += cardBonus;
  recordDailyMetric(state, {
    facilityName: 'Kurumsal Filo Kartı',
    facilityRevenue: cardBonus,
  });
  return {
    matched: true,
    cardBonus,
    quotaReached: prevServed < active.dailyQuota && active.servedToday >= active.dailyQuota,
  };
}

export function tickCorporateFleetOutage(state: RuntimeGameState, simDt: number): void {
  const active = state.corporateSla?.active;
  if (!active || !(simDt > 0) || isGodMode(state)) return;
  if ((state.fuels[active.fuelType] ?? 0) < 15) {
    active.fuelOutageSecToday = Math.min(3600, active.fuelOutageSecToday + simDt);
  }
}

export function settleCorporateFleetDay(state: RuntimeGameState): CorporateSlaSettlement | null {
  const sla = state.corporateSla;
  if (!sla?.active) return null;
  const active = sla.active;
  const dayNumber = Math.max(1, Math.floor(state.dayCount ?? 1));
  const served = active.servedToday;
  const quota = active.dailyQuota;
  const outageSec = Math.round(active.fuelOutageSecToday);
  const passed = served >= quota && active.fuelOutageSecToday <= active.maxFuelOutageSec;

  let cashDelta = 0;
  let completedAll = false;
  let terminated = false;

  if (passed) {
    cashDelta = active.rewardPerDay;
    addCash(state, active.rewardPerDay, 'other');
    active.totalBonusEarned += active.rewardPerDay;
    adjustStarRating(state, active.starReward);
    adjustMarketShare(state, active.shareReward);
    recordDailyMetric(state, {
      facilityName: 'Kurumsal Filo SLA',
      facilityRevenue: active.rewardPerDay,
    });
    active.daysRemaining -= 1;
    if (active.daysRemaining <= 0) {
      completedAll = true;
      cashDelta += active.completionBonus;
      addCash(state, active.completionBonus, 'other');
      recordDailyMetric(state, {
        facilityName: 'Kurumsal Filo SLA',
        facilityRevenue: active.completionBonus,
      });
      sla.completedCount = (sla.completedCount ?? 0) + 1;
      sla.active = null;
    } else {
      active.servedToday = 0;
      active.fuelOutageSecToday = 0;
    }
  } else {
    const penalty = isGodMode(state) ? 0 : Math.min(state.cash, active.penaltyPerDay);
    if (penalty > 0) {
      state.cash = Math.max(0, state.cash - penalty);
      recordExpenseBucket(state, penalty, 'other');
    }
    cashDelta = -Math.round(penalty);
    adjustStarRating(state, -0.05);
    active.slaViolations += 1;
    active.daysRemaining -= 1;
    if (active.slaViolations >= 2 || active.daysRemaining <= 0) {
      terminated = active.slaViolations >= 2;
      sla.active = null;
    } else {
      active.servedToday = 0;
      active.fuelOutageSecToday = 0;
    }
  }

  const settlement: CorporateSlaSettlement = {
    dayNumber,
    partnerName: active.partnerName,
    passed,
    served,
    quota,
    outageSec,
    cashDelta,
    completedAll,
    terminated,
  };
  sla.lastSettlement = settlement;
  return settlement;
}

