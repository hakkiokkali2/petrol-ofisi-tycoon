import { busyRoute, reservedStock, SHIPPING, normalizeRoutes } from './routeData';
import {
  ACHIEVEMENTS,
  AD_BUDGET_TIERS,
  BRANCHES,
  BRAND_COLOR_THEMES,
  CAMPAIGN_DEFS,
  CONTRACT_TEMPLATES,
  DECISION_POOL,
  DECORATION_DEFS,
  DECOR_SLOT_DEFS,
  DECOR_SLOT_IDS,
  DYNAMIC_EVENTS,
  EAST_WING_REQUIRED_OFFICE_LEVEL,
  EAST_WING_UNLOCK_COST,
  FACILITY_ID_LIST,
  FACILITY_PRICE_POLICIES,
  FACILITY_SUB_UPGRADES,
  FACILITY_UPGRADES,
  FUEL_MARKET_TIERS,
  FUEL_THEFT_BASE_REWARD,
  FUEL_TYPES,
  FUEL_TYPE_LIST,
  HOSPITALITY_FACILITY_DEFS,
  INVESTMENT_UPGRADES,
  LOAN_OFFERS,
  LOYALTY_TIERS,
  MISSIONS,
  OFFICE_MAX_LEVEL,
  PRICING_POLICIES,
  REAR_FACILITY_UPGRADES,
  REAR_LAND_COST,
  REAR_LAND_REQUIRED_OFFICE,
  SEASON_DEFS,
  SEASON_ORDER,
  SHIFT_MODES,
  STAFF_EXPANSION_CAPS,
  STAFF_ID_LIST,
  STAFF_TRAINING_BASE_COST,
  STAFF_TRAINING_MAX_LEVEL,
  STAFF_DEFS,
  STAFF_UPGRADES,
  STATION_EXPANSIONS,
  STATION_UPGRADES,
  SUPPLY_DEFS,
  SUPPLY_IDS,
  VEHICLE_CATALOG_DEFS,
  VEHICLE_SPECS,
  buildSyncedStaffRoster,
  createInitialDailyTracker,
  createInitialFacilityPricing,
  createInitialFacilityStats,
  createInitialFacilitySubUpgrades,
  createInitialHospitalityState,
  createInitialLoanState,
  createInitialRearFacilities,
  createInitialSaveData,
  createInitialSupplyState,
  createInitialVehicleCatalog,
  getFacilitySubUpgradesFor,
  getOfficeLevelDef,
  getParkingCapacity,
  isPriorityVehicle,
  isSpecialCustomer,
} from './config';
import { formatDuration, formatLiters, formatTL } from './format';
import type {
  ActiveCampaignState,
  BrandColorId,
  CampaignId,
  CustomerReviewItem,
  DailyZReport,
  DecorSlotId,
  DecorationId,
  DynamicEventId,
  FacilityId,
  FacilityPriceTier,
  FacilitySubUpgradeId,
  FestivalThemeId,
  FinanceSummary,
  FleetContractState,
  FuelMarketTier,
  FuelType,
  HospitalityFacilityId,
  InvestmentId,
  LoanOfferDef,
  ManagerDecisionState,
  OfficeLevelDef,
  PricingPolicy,
  RearFacilityId,
  RuntimeGameState,
  SeasonDef,
  SeasonId,
  ShiftMode,
  StaffId,
  StaffMember,
  StationExpansionDef,
  StationExpansionTier,
  StationUpgradeId,
  SupplyId,
  TankerQuote,
  UpgradeDef,
  VehicleCatalogDef,
  VehicleCatalogId,
  VehicleKind,
} from './types';

export { getOfficeLevelDef, getParkingCapacity, isPriorityVehicle, isSpecialCustomer };

export function isGodMode(state: RuntimeGameState): boolean {
  return Boolean(state.settings?.godMode);
}

export function spendCash(state: RuntimeGameState, amount: number): void {
  if (isGodMode(state) || !Number.isFinite(amount) || amount <= 0) return;
  const paid = Math.min(state.cash, amount);
  state.cash = Math.max(0, state.cash - amount);
  if (state.dailyTracker) {
    state.dailyTracker.expenseTotal += paid;
  }
}

export function getCurrentSeason(state: RuntimeGameState): SeasonDef {
  const dayCount = Number.isFinite(state.dayCount) ? Math.max(0, Math.floor(state.dayCount)) : 0;
  const idx = Math.floor(dayCount / 2) % SEASON_ORDER.length;
  return SEASON_DEFS[SEASON_ORDER[idx]];
}

// ============================================================
// v22.0 14-Slot Decoration Shop & Festival Themes
// ============================================================

export function isDecorSlotUnlocked(state: RuntimeGameState, slotId: DecorSlotId): boolean {
  const slot = DECOR_SLOT_DEFS[slotId];
  if (!slot) return false;
  if (slot.zone === 'forecourt') return true;
  if (slot.zone === 'rearLand') return Boolean(state.rearLandUnlocked) || isGodMode(state);
  return Boolean(state.eastWingUnlocked) || isGodMode(state);
}

export function getDecorationStarBonus(state: RuntimeGameState): number {
  if (!state.decorations) return 0;
  let sum = 0;
  for (const slotId of DECOR_SLOT_IDS) {
    if (!isDecorSlotUnlocked(state, slotId)) continue;
    const decorId = state.decorations[slotId];
    if (!decorId) continue;
    const def = DECORATION_DEFS[decorId];
    if (def && Number.isFinite(def.starBonus) && def.starBonus > 0) {
      sum += def.starBonus;
    }
  }
  return Math.round(Math.min(0.9, sum) * 100) / 100;
}

export function buyOrPlaceDecoration(
  state: RuntimeGameState,
  slotId: DecorSlotId,
  decorId: DecorationId
): { ok: boolean; cost: number; alreadyOwned: boolean; reason?: string } {
  const slot = DECOR_SLOT_DEFS[slotId];
  const def = DECORATION_DEFS[decorId];
  if (!slot || !def) {
    return { ok: false, cost: 0, alreadyOwned: false, reason: 'Geçersiz dekorasyon veya alan.' };
  }
  if (!state.decorations) {
    state.decorations = {};
  }
  if (!Array.isArray(state.ownedDecorations)) {
    state.ownedDecorations = [];
  }
  const alreadyOwned = state.ownedDecorations.includes(decorId);
  if (!isDecorSlotUnlocked(state, slotId)) {
    const reason =
      slot.zone === 'rearLand'
        ? 'Bu alan için önce Arka Araziyi satın almalısın.'
        : 'Bu alan için önce Konaklama Plazasını açmalısın.';
    return { ok: false, cost: def.cost, alreadyOwned, reason };
  }
  if (state.decorations[slotId] === decorId) {
    return {
      ok: false,
      cost: 0,
      alreadyOwned,
      reason: 'Bu dekorasyon zaten bu alanda kurulu.',
    };
  }
  const god = isGodMode(state);
  const cost = god ? 0 : def.cost;
  if (!god && state.cash < cost) {
    return { ok: false, cost: def.cost, alreadyOwned, reason: 'Yetersiz bakiye.' };
  }
  spendCash(state, cost);
  state.decorations[slotId] = decorId;
  if (!alreadyOwned) {
    state.ownedDecorations.push(decorId);
  }
  return { ok: true, cost, alreadyOwned };
}

export function removeDecoration(state: RuntimeGameState, slotId: DecorSlotId): boolean {
  if (!state.decorations || !state.decorations[slotId]) {
    return false;
  }
  delete state.decorations[slotId];
  return true;
}

export function getActiveFestivalTheme(
  state: RuntimeGameState
): Exclude<FestivalThemeId, 'auto'> {
  const pref = state.settings?.festivalTheme ?? 'auto';
  if (pref === 'new_year' || pref === 'spring_fest' || pref === 'republic_fest' || pref === 'none') {
    return pref;
  }
  const seasonId = getCurrentSeason(state).id;
  if (seasonId === 'winter') return 'new_year';
  if (seasonId === 'spring') return 'spring_fest';
  return 'none';
}

export function computeFuelTheftReward(state: RuntimeGameState): number {
  const expansion = Number.isFinite(state.stationExpansion) ? Math.max(1, state.stationExpansion) : 1;
  const office = Number.isFinite(state.officeLevel) ? Math.max(1, state.officeLevel) : 1;
  return Math.round(FUEL_THEFT_BASE_REWARD + expansion * 120 + office * 85);
}

export function awardFuelTheftCaught(state: RuntimeGameState): number {
  const reward = computeFuelTheftReward(state);
  addCash(state, reward);
  state.stats.theftCaught = Math.max(0, Math.floor(state.stats.theftCaught ?? 0)) + 1;
  return reward;
}

export function getRearFacilityServiceReward(
  state: RuntimeGameState,
  id: RearFacilityId
): number {
  const lvl = Math.max(0, Math.min(5, Math.floor(state.rearFacilities?.[id] ?? 0)));
  if (lvl <= 0) return 0;
  const mult = getGlobalProfitMultiplier(state);
  switch (id) {
    case 'detailGarage':
      return Math.round((240 + lvl * 140) * mult);
    case 'driverRest':
      return Math.round((180 + lvl * 110) * mult);
    case 'fuelSilo':
      return Math.round((150 + lvl * 95) * mult);
    case 'greenPark':
      return Math.round((90 + lvl * 55) * mult);
  }
}

export function getUpgradeCost<T extends string>(def: UpgradeDef<T>, currentLevel: number): number {
  const effectiveIdx = def.id === 'pumps' ? Math.max(0, currentLevel - 1) : currentLevel;
  return Math.round(def.baseCost * Math.pow(def.costMultiplier, effectiveIdx));
}

export function getBranchMultiplier(state: RuntimeGameState): number {
  const branch = BRANCHES[Math.min(state.branchIndex, BRANCHES.length - 1)];
  return branch ? branch.multiplier : 1.0;
}

export function getStationExpansionDef(tier: number): StationExpansionDef {
  const safe = Number.isFinite(tier) ? Math.floor(tier) : 1;
  const clamped = Math.max(1, Math.min(STATION_EXPANSIONS.length, safe));
  return STATION_EXPANSIONS[clamped - 1];
}

export function getRequiredOfficeLevelForExpansion(tier: StationExpansionTier): number {
  if (tier <= 1) return 1;
  if (tier === 2) return 2;
  if (tier === 3) return 3;
  return 4;
}

export function getRequiredOfficeLevelForPump(targetPumpLevel: number): number {
  if (targetPumpLevel <= 2) return 1;
  if (targetPumpLevel === 3) return 2;
  if (targetPumpLevel === 4) return 3;
  if (targetPumpLevel === 5) return 4;
  return 5;
}

export function getRequiredOfficeLevelForFacilityLevel(targetLevel: number): number {
  if (targetLevel <= 2) return 1;
  if (targetLevel <= 4) return 2;
  if (targetLevel <= 5) return 3;
  if (targetLevel <= 7) return 4;
  return 5;
}

export function getRequiredOfficeLevelForRearFacilityLevel(targetLevel: number): number {
  if (targetLevel <= 3) return 3;
  if (targetLevel === 4) return 4;
  return 5;
}

export function getRequiredOfficeLevelForStationUpgrade(
  id: StationUpgradeId,
  nextLevel: number
): number {
  if (id === 'pumps') return getRequiredOfficeLevelForPump(nextLevel);
  if (id === 'autoTanker') return 2;
  return 1;
}

export function getRequiredOfficeLevelForInvestment(id: InvestmentId): number {
  if (id === 'dualSideFueling' || id === 'heavyTruckBay') return 4;
  if (id === 'solarFarm' || id === 'prestigeCanopy') return 5;
  return 3;
}

export function getOfficeUpgradeCost(currentLevel: number): number {
  const safe = Number.isFinite(currentLevel) ? Math.floor(currentLevel) : 1;
  if (safe >= OFFICE_MAX_LEVEL) return 0;
  return getOfficeLevelDef(safe + 1).cost;
}

export function canBuyOfficeUpgrade(state: RuntimeGameState): {
  ok: boolean;
  isMax: boolean;
  current: OfficeLevelDef;
  next: OfficeLevelDef | null;
  cost: number;
  reason?: string;
} {
  const current = getOfficeLevelDef(state.officeLevel ?? 1);
  if (current.level >= OFFICE_MAX_LEVEL) {
    return {
      ok: false,
      isMax: true,
      current,
      next: null,
      cost: 0,
      reason: 'Yönetim ofisi maksimum seviyede.',
    };
  }
  const next = getOfficeLevelDef(current.level + 1);
  const cost = next.cost;
  if (!isGodMode(state) && state.cash < cost) {
    return {
      ok: false,
      isMax: false,
      current,
      next,
      cost,
      reason: 'Yetersiz bakiye.',
    };
  }
  return {
    ok: true,
    isMax: false,
    current,
    next,
    cost,
  };
}

export function buyOfficeUpgrade(state: RuntimeGameState): {
  ok: boolean;
  level: number;
  cost: number;
  def?: OfficeLevelDef;
  reason?: string;
} {
  const check = canBuyOfficeUpgrade(state);
  if (!check.ok || !check.next) {
    return {
      ok: false,
      level: check.current.level,
      cost: check.cost,
      reason: check.reason,
    };
  }
  spendCash(state, check.cost);
  state.officeLevel = check.next.level;
  adjustStarRating(state, 0.15);
  adjustMarketShare(state, 1.5);
  return {
    ok: true,
    level: state.officeLevel,
    cost: check.cost,
    def: check.next,
  };
}

export function getMaxFacilityLevelAllowed(state: RuntimeGameState): number {
  return getOfficeLevelDef(state.officeLevel ?? 1).maxFacilityLevel;
}

export function getMaxPumpsAllowed(state: RuntimeGameState): number {
  return Math.min(
    getStationExpansionDef(state.stationExpansion).maxPumps,
    getOfficeLevelDef(state.officeLevel ?? 1).maxPumps
  );
}

export function isDualSideFuelingUnlocked(state: RuntimeGameState): boolean {
  return (state.investments?.dualSideFueling ?? 0) >= 1;
}

export function isHeavyTruckBayUnlocked(state: RuntimeGameState): boolean {
  return (state.investments?.heavyTruckBay ?? 0) >= 1 && state.stationExpansion >= 3;
}

export function getTotalActiveFuelingLanes(state: RuntimeGameState): number {
  return (
    state.upgrades.pumps * (isDualSideFuelingUnlocked(state) ? 2 : 1) +
    (isHeavyTruckBayUnlocked(state) ? 1 : 0)
  );
}

export function getMaxStaffAllowed(state: RuntimeGameState, id: StaffId): number {
  const caps = STAFF_EXPANSION_CAPS[id];
  const def = STAFF_UPGRADES.find((u) => u.id === id);
  const tier = getStationExpansionDef(state.stationExpansion).tier;
  const baseCap = caps ? caps[tier - 1] : def?.maxLevel ?? 0;
  const officeMult = getOfficeLevelDef(state.officeLevel ?? 1).staffCapMult;
  const scaledCap = Math.max(1, Math.floor(baseCap * officeMult));
  return def ? Math.min(def.maxLevel, scaledCap) : scaledCap;
}

export function getStaffCapForRole(state: RuntimeGameState, id: StaffId): number {
  return getMaxStaffAllowed(state, id);
}

export function getRequiredExpansionTierForStaff(
  id: StaffId,
  nextLevel: number
): StationExpansionTier | null {
  const caps = STAFF_EXPANSION_CAPS[id];
  if (!caps || !Number.isFinite(nextLevel) || nextLevel <= 0) return null;
  for (let i = 0; i < caps.length; i++) {
    if (caps[i] >= nextLevel) {
      return (i + 1) as StationExpansionTier;
    }
  }
  return null;
}

export function getFacilityServiceSpeedMultiplier(state: RuntimeGameState): number {
  const base = 1 + state.staff.detailer * 0.1;
  return Math.round(base * getRosterRoleSpeedMultiplier(state, 'detailer') * 1000) / 1000;
}

export function getBreakdownIntervalMultiplier(state: RuntimeGameState): number {
  return Math.round((1 + state.staff.technician * getRosterRoleSpeedMultiplier(state, 'technician') * 0.18) * 1000) / 1000;
}

export function isNightTime(state: RuntimeGameState): boolean {
  const h = state.dayTimeHours;
  return h >= 20 || h < 6;
}

export function getSecurityNightBonus(state: RuntimeGameState): {
  patienceMult: number;
  vipWeightMult: number;
  starGainMult: number;
  isNight: boolean;
} {
  const lvl = state.staff.security * getRosterRoleSpeedMultiplier(state, 'security');
  const isNight = isNightTime(state);
  return {
    patienceMult: Math.round((1 + lvl * (isNight ? 0.18 : 0.08)) * 1000) / 1000,
    vipWeightMult: Math.round((1 + lvl * 0.12) * 1000) / 1000,
    starGainMult: Math.round((1 + lvl * 0.08) * 1000) / 1000,
    isNight,
  };
}

export function getExpansionTrafficMultiplier(state: RuntimeGameState): number {
  return getStationExpansionDef(state.stationExpansion).trafficMult;
}

export function canExpandStation(state: RuntimeGameState): {
  canExpand: boolean;
  isMax: boolean;
  current: StationExpansionDef;
  next: StationExpansionDef | null;
  progressPct: number;
  requiredOfficeLevel?: number;
  officeLocked?: boolean;
} {
  const current = getStationExpansionDef(state.stationExpansion);
  const next = STATION_EXPANSIONS.find((d) => d.tier === current.tier + 1) ?? null;
  if (!next) {
    return {
      canExpand: false,
      isMax: true,
      current,
      next: null,
      progressPct: 100,
    };
  }
  const god = isGodMode(state);
  const requiredOfficeLevel = getRequiredOfficeLevelForExpansion(next.tier);
  const officeLocked = !god && (state.officeLevel ?? 1) < requiredOfficeLevel;
  const canExpand = !officeLocked && (god || state.cash >= next.cost);
  const ratio = next.cost > 0 ? Math.min(1, Math.max(0, state.cash / next.cost)) : 1;
  const progressPct = god || state.cash >= next.cost ? 100 : Math.min(99, Math.floor(ratio * 100));
  return {
    canExpand,
    isMax: false,
    current,
    next,
    progressPct,
    requiredOfficeLevel,
    officeLocked,
  };
}

export function expandStation(
  state: RuntimeGameState
): {
  ok: boolean;
  newTier?: StationExpansionTier;
  def?: StationExpansionDef;
  requiredOfficeLevel?: number;
} {
  const check = canExpandStation(state);
  if (!check.canExpand || !check.next) {
    return {
      ok: false,
      requiredOfficeLevel: check.officeLocked ? check.requiredOfficeLevel : undefined,
    };
  }
  spendCash(state, check.next.cost);
  state.stationExpansion = check.next.tier;
  adjustStarRating(state, 0.25);
  adjustMarketShare(state, 3.5);
  return {
    ok: true,
    newTier: check.next.tier,
    def: check.next,
  };
}

export function canBuyRearLand(state: RuntimeGameState): { ok: boolean; reason?: string } {
  if (state.rearLandUnlocked) {
    return { ok: false, reason: 'Arka arazi zaten satın alındı.' };
  }
  const god = isGodMode(state);
  if (!god && (state.officeLevel ?? 1) < REAR_LAND_REQUIRED_OFFICE) {
    return {
      ok: false,
      reason: `Arka arazi için Yönetim Ofisi Sv.${REAR_LAND_REQUIRED_OFFICE} gerekli.`,
    };
  }
  if (!god && state.cash < REAR_LAND_COST) {
    return { ok: false, reason: 'Yetersiz bakiye.' };
  }
  return { ok: true };
}

export function buyRearLand(state: RuntimeGameState): { ok: boolean; reason?: string } {
  const check = canBuyRearLand(state);
  if (!check.ok) return check;
  spendCash(state, REAR_LAND_COST);
  state.rearLandUnlocked = true;
  adjustStarRating(state, 0.2);
  adjustMarketShare(state, 2.5);
  return { ok: true };
}

export function getRearFacilityCost(id: RearFacilityId, currentLevel: number): number {
  const def = REAR_FACILITY_UPGRADES.find((u) => u.id === id);
  if (!def) return 0;
  const lvl = Math.max(0, Math.floor(Number.isFinite(currentLevel) ? currentLevel : 0));
  return Math.round(def.baseCost * Math.pow(def.costMultiplier, lvl));
}

export function canBuyRearFacilityUpgrade(
  state: RuntimeGameState,
  id: RearFacilityId
): {
  ok: boolean;
  cost: number;
  level: number;
  maxLevel: number;
  requiredOfficeLevel?: number;
  reason?: string;
} {
  const def = REAR_FACILITY_UPGRADES.find((u) => u.id === id);
  if (!def) {
    return { ok: false, cost: 0, level: 0, maxLevel: 0, reason: 'Geçersiz arka tesis.' };
  }
  const current = Math.max(0, Math.floor(state.rearFacilities?.[id] ?? 0));
  const god = isGodMode(state);
  if (!god && !state.rearLandUnlocked) {
    return {
      ok: false,
      cost: getRearFacilityCost(id, current),
      level: current,
      maxLevel: def.maxLevel,
      reason: 'Önce arka araziyi satın almalısın.',
    };
  }
  if (current >= def.maxLevel) {
    return {
      ok: false,
      cost: 0,
      level: current,
      maxLevel: def.maxLevel,
      reason: 'Tesis maksimum seviyede.',
    };
  }
  const nextLevel = current + 1;
  const cost = getRearFacilityCost(id, current);
  const requiredOfficeLevel = getRequiredOfficeLevelForRearFacilityLevel(nextLevel);
  if (!god && (state.officeLevel ?? 1) < requiredOfficeLevel) {
    return {
      ok: false,
      cost,
      level: current,
      maxLevel: def.maxLevel,
      requiredOfficeLevel,
      reason: `Yönetim Ofisi Sv.${requiredOfficeLevel} gerekli.`,
    };
  }
  if (!god && state.cash < cost) {
    return {
      ok: false,
      cost,
      level: current,
      maxLevel: def.maxLevel,
      reason: 'Yetersiz bakiye.',
    };
  }
  return { ok: true, cost, level: current, maxLevel: def.maxLevel };
}

export function buyRearFacilityUpgrade(
  state: RuntimeGameState,
  id: RearFacilityId
): {
  ok: boolean;
  cost: number;
  level: number;
  requiredOfficeLevel?: number;
  reason?: string;
} {
  const check = canBuyRearFacilityUpgrade(state, id);
  if (!check.ok) {
    return {
      ok: false,
      cost: check.cost,
      level: check.level,
      requiredOfficeLevel: check.requiredOfficeLevel,
      reason: check.reason,
    };
  }
  if (!state.rearFacilities) {
    state.rearFacilities = createInitialRearFacilities();
  }
  spendCash(state, check.cost);
  state.rearFacilities[id] = check.level + 1;
  if (id === 'fuelSilo') {
    const cap = getMaxFuelCapacity(state);
    for (const ft of FUEL_TYPE_LIST) {
      state.fuels[ft] = Math.min(cap, state.fuels[ft] + 150);
    }
  }
  return {
    ok: true,
    cost: check.cost,
    level: state.rearFacilities[id],
  };
}

export function getRearParkTrafficMultiplier(state: RuntimeGameState): number {
  const lvl = Math.max(0, Math.min(5, Math.floor(state.rearFacilities?.greenPark ?? 0)));
  return Math.round((1 + lvl * 0.08) * 1000) / 1000;
}

// ============================================================
// v19.0 East Wing & Hospitality Plaza
// ============================================================

export function canBuyEastWing(state: RuntimeGameState): {
  ok: boolean;
  cost: number;
  reason?: string;
} {
  if (state.eastWingUnlocked) {
    return { ok: false, cost: EAST_WING_UNLOCK_COST, reason: 'Doğu kanadı zaten açıldı.' };
  }
  const god = isGodMode(state);
  if (!god && !state.rearLandUnlocked) {
    return {
      ok: false,
      cost: EAST_WING_UNLOCK_COST,
      reason: 'Önce arka araziyi satın almalısın.',
    };
  }
  if (!god && (state.officeLevel ?? 1) < EAST_WING_REQUIRED_OFFICE_LEVEL) {
    return {
      ok: false,
      cost: EAST_WING_UNLOCK_COST,
      reason: `Doğu kanadı için Yönetim Ofisi Sv.${EAST_WING_REQUIRED_OFFICE_LEVEL} gerekli.`,
    };
  }
  if (!god && state.cash < EAST_WING_UNLOCK_COST) {
    return { ok: false, cost: EAST_WING_UNLOCK_COST, reason: 'Yetersiz bakiye.' };
  }
  return { ok: true, cost: EAST_WING_UNLOCK_COST };
}

export function buyEastWing(state: RuntimeGameState): {
  ok: boolean;
  cost: number;
  reason?: string;
} {
  const check = canBuyEastWing(state);
  if (!check.ok) return check;
  spendCash(state, check.cost);
  state.eastWingUnlocked = true;
  adjustStarRating(state, 0.25);
  adjustMarketShare(state, 3.0);
  return { ok: true, cost: check.cost };
}

export function getHospitalityUpgradeCost(id: HospitalityFacilityId, currentLevel: number): number {
  const def = HOSPITALITY_FACILITY_DEFS[id];
  if (!def) return 0;
  const lvl = Math.max(0, Math.floor(Number.isFinite(currentLevel) ? currentLevel : 0));
  return Math.round(def.baseCost * Math.pow(def.costMult, lvl));
}

export function canBuyHospitalityUpgrade(
  state: RuntimeGameState,
  id: HospitalityFacilityId
): {
  ok: boolean;
  cost: number;
  level: number;
  maxLevel: number;
  requiredOfficeLevel?: number;
  reason?: string;
} {
  const def = HOSPITALITY_FACILITY_DEFS[id];
  if (!def) {
    return { ok: false, cost: 0, level: 0, maxLevel: 0, reason: 'Geçersiz konaklama tesisi.' };
  }
  const current = Math.max(0, Math.floor(state.hospitality?.[id] ?? 0));
  const god = isGodMode(state);
  if (current >= def.maxLevel) {
    return {
      ok: false,
      cost: 0,
      level: current,
      maxLevel: def.maxLevel,
      reason: 'Tesis maksimum seviyede.',
    };
  }
  const cost = getHospitalityUpgradeCost(id, current);
  if (!god && !state.eastWingUnlocked) {
    return {
      ok: false,
      cost,
      level: current,
      maxLevel: def.maxLevel,
      reason: 'Önce Doğu Kanadı Konaklama Plazasını açmalısın.',
    };
  }
  if (!god && (state.officeLevel ?? 1) < def.requiredOfficeLevel) {
    return {
      ok: false,
      cost,
      level: current,
      maxLevel: def.maxLevel,
      requiredOfficeLevel: def.requiredOfficeLevel,
      reason: `Yönetim Ofisi Sv.${def.requiredOfficeLevel} gerekli.`,
    };
  }
  if (!god && state.cash < cost) {
    return {
      ok: false,
      cost,
      level: current,
      maxLevel: def.maxLevel,
      reason: 'Yetersiz bakiye.',
    };
  }
  return { ok: true, cost, level: current, maxLevel: def.maxLevel };
}

export function buyHospitalityUpgrade(
  state: RuntimeGameState,
  id: HospitalityFacilityId
): {
  ok: boolean;
  cost: number;
  level: number;
  requiredOfficeLevel?: number;
  reason?: string;
} {
  const check = canBuyHospitalityUpgrade(state, id);
  if (!check.ok) {
    return {
      ok: false,
      cost: check.cost,
      level: check.level,
      requiredOfficeLevel: check.requiredOfficeLevel,
      reason: check.reason,
    };
  }
  if (!state.hospitality) {
    state.hospitality = createInitialHospitalityState();
  }
  spendCash(state, check.cost);
  state.hospitality[id] = check.level + 1;
  if (id === 'helipad') {
    adjustStarRating(state, 0.15);
  }
  return { ok: true, cost: check.cost, level: state.hospitality[id] };
}

export function getMotelCapacity(state: RuntimeGameState): number {
  const lvl = Math.max(0, Math.min(5, Math.floor(state.hospitality?.motel ?? 0)));
  return [0, 2, 4, 6, 9, 12][lvl] ?? 0;
}

export function getMotelNightlyRate(state: RuntimeGameState): number {
  const lvl = Math.max(0, Math.min(5, Math.floor(state.hospitality?.motel ?? 0)));
  if (lvl <= 0) return 0;
  const helipadPrestige = 1 + Math.max(0, Math.floor(state.hospitality?.helipad ?? 0)) * 0.22;
  const base = 420 + lvl * 280;
  return Math.round(base * helipadPrestige * getGlobalProfitMultiplier(state));
}

export function settleMotelDawnCheckouts(
  state: RuntimeGameState
): { guests: number; revenue: number } {
  const capacity = getMotelCapacity(state);
  const guests = Math.max(0, Math.min(capacity, Math.floor(state.motelGuestsCheckedIn ?? 0)));
  if (guests <= 0 || capacity <= 0) {
    state.motelGuestsCheckedIn = 0;
    return { guests: 0, revenue: 0 };
  }
  const rate = getMotelNightlyRate(state);
  const revenue = Math.round(guests * rate);
  state.motelGuestsCheckedIn = 0;
  addCash(state, revenue);
  recordDailyMetric(state, {
    motelCheckouts: guests,
    facilityName: HOSPITALITY_FACILITY_DEFS.motel.name,
    facilityRevenue: revenue,
  });
  return { guests, revenue };
}

export function getDinerOrderPayout(state: RuntimeGameState): number {
  const lvl = Math.max(0, Math.min(5, Math.floor(state.hospitality?.diner ?? 0)));
  if (lvl <= 0) return 0;
  const bikerMult = state.activeEvent?.id === 'biker_convoy' ? 1.5 : 1.0;
  const baristaMult = 1 + (state.staff?.barista ?? 0) * 0.12;
  const seasonMult = getCurrentSeason(state).cafeMarketMult;
  const base = 165 + lvl * 95;
  return Math.max(
    40,
    Math.round(base * bikerMult * baristaMult * seasonMult * getGlobalProfitMultiplier(state))
  );
}

export function getHelipadVipPayout(state: RuntimeGameState): number {
  const lvl = Math.max(0, Math.min(3, Math.floor(state.hospitality?.helipad ?? 0)));
  if (lvl <= 0) return 0;
  const motelSynergy = 1 + Math.max(0, Math.floor(state.hospitality?.motel ?? 0)) * 0.12;
  const garageSynergy = 1 + Math.max(0, Math.floor(state.rearFacilities?.detailGarage ?? 0)) * 0.15;
  const base = 2_600 + lvl * 1_650;
  return Math.max(
    500,
    Math.round(base * motelSynergy * garageSynergy * getGlobalProfitMultiplier(state))
  );
}

// ============================================================
// v19.0 Live Supply Chain
// ============================================================

export function consumeSupply(state: RuntimeGameState, id: SupplyId, amount: number): boolean {
  if (!state.supplies) {
    state.supplies = createInitialSupplyState();
  }
  if (isGodMode(state)) {
    state.supplies[id] = 100;
    return true;
  }
  const current = Number.isFinite(state.supplies[id]) ? state.supplies[id] : 0;
  if (current <= 0.01) {
    state.supplies[id] = 0;
    return false;
  }
  const safeAmt = Number.isFinite(amount) && amount > 0 ? amount : 0;
  if (reservedStock(state,id)>0 && current-safeAmt<reservedStock(state,id)) return false;
  state.supplies[id] = Math.max(0, Math.round((current - safeAmt) * 100) / 100);
  return true;
}

export function isSupplyEmpty(state: RuntimeGameState, id: SupplyId): boolean {
  if (isGodMode(state)) return false;
  const current = state.supplies?.[id] ?? 100;
  const held=reservedStock(state,id);
  return current <= 0.01 || (held>0 && current-held < (id==='marketStock'?1.8:id==='cafeStock'?2:2.5));
}

export function getSupplyOrderQuote(
  state: RuntimeGameState,
  target: SupplyId | 'all'
): {
  cost: number;
  missing: number;
  discountPct: number;
  deliveries: Partial<Record<SupplyId, number>>;
} {
  if (!state.supplies) {
    state.supplies = createInitialSupplyState();
  }
  const targets: readonly SupplyId[] = target === 'all' ? SUPPLY_IDS : [target];
  const clerkLvl = Math.max(0, Math.min(4, Math.floor(state.staff?.warehouseClerk ?? 0)));
  const discountPct = clerkLvl * 6;
  const discountMult = Math.max(0.5, 1 - discountPct / 100);

  const deliveries: Partial<Record<SupplyId, number>> = {};
  let totalMissing = 0;
  let rawCost = 0;

  for (const id of targets) {
    const current = Math.max(
      0,
      Math.min(100, Number.isFinite(state.supplies[id]) ? state.supplies[id] : 100)
    );
    const missingAmt = Math.round((100 - current) * 100) / 100;
    if (missingAmt > 0.01) {
      deliveries[id] = missingAmt;
      totalMissing += missingAmt;
      rawCost += (missingAmt / 100) * SUPPLY_DEFS[id].wholesaleCostPer100 * discountMult;
    }
  }

  return {
    cost: isGodMode(state) ? 0 : Math.round(rawCost*SHIPPING[state.routes.shipping].price),
    missing: Math.round(totalMissing * 100) / 100,
    discountPct,
    deliveries,
  };
}

export function applySupplyDelivery(
  state: RuntimeGameState,
  deliveries: Partial<Record<SupplyId, number>>
): void {
  if (!state.supplies) {
    state.supplies = createInitialSupplyState();
  }
  for (const id of SUPPLY_IDS) {
    const delta = deliveries[id];
    if (typeof delta === 'number' && Number.isFinite(delta) && delta > 0) {
      const next = (Number.isFinite(state.supplies[id]) ? state.supplies[id] : 0) + delta;
      state.supplies[id] = Math.min(100, Math.round(next * 100) / 100);
    }
  }
}

export function stockBuffer(state: RuntimeGameState): number {
  return state.supplyPolicy === 'safe' ? 1.5 : state.supplyPolicy === 'economy' ? 1.1 : 1.25;
}

export function supplyThreshold(state: RuntimeGameState, id: SupplyId): number {
  const rate = state.supplyRates?.[id] ?? 0;
  return Math.min(100, reservedStock(state,id) + Math.min(85, Math.max(25, Math.ceil(rate * 22 * stockBuffer(state)/SHIPPING[state.routes.shipping].speed))));
}

export function activeSupplies(state: RuntimeGameState): SupplyId[] {
  return SUPPLY_IDS.filter(id => id === 'marketStock' ? state.facilities.market > 0
    : id === 'cafeStock' ? state.facilities.highwayCafe > 0 : state.hospitality.diner > 0);
}

// Decay recent demand independently of deliveries. A positive stock change is not consumption.
const lastInventory = new WeakMap<RuntimeGameState, Record<string, number>>();
function trackDemand(state: RuntimeGameState, dt: number): void {
  const previous = lastInventory.get(state) ?? {};
  const decay = Math.exp(-dt / 20);
  function sample(id: string, stock: number, rate = 0): number {
    const used = Math.max(0, (previous[id] ?? stock) - stock);
    previous[id] = stock;
    return rate * decay + used / 20;
  }
  state.supplyRates ??= {};
  state.fuelRates ??= {};
  for (const id of SUPPLY_IDS) state.supplyRates[id] = sample(id, state.supplies[id], state.supplyRates[id]);
  for (const id of FUEL_TYPE_LIST) state.fuelRates[id] = sample(id, state.fuels[id], state.fuelRates[id]);
  lastInventory.set(state, previous);
  if (activeSupplies(state).some(id => state.supplies[id] <= 0)) {
    state.dailyTracker.shortageSec = (state.dailyTracker.shortageSec ?? 0) + dt;
  }
}

export function shouldAutoOrderSupply(state: RuntimeGameState): SupplyId | 'all' | null {
  if ((state.staff?.warehouseClerk ?? 0) < 1) return null;
  if (state.supplyTruckActive) return null;
  if (isGodMode(state)) return null;
  if (!state.supplies) {
    state.supplies = createInitialSupplyState();
  }

  const low = activeSupplies(state).filter(id => state.supplies[id] < supplyThreshold(state, id));
  if (!low.length) return null;
  if (low.length === 1) return low[0];
  const available = Math.max(0, state.cash - (state.cashReserve ?? 0));
  if (getSupplyOrderQuote(state, 'all').cost <= available) return 'all';
  const remaining = (id: SupplyId) => Math.max(0, state.supplies[id] - reservedStock(state,id)) /
    Math.max(0.01, state.supplyRates?.[id] ?? 0);
  return low.sort((a, b) => remaining(a) - remaining(b))
    .find(id => getSupplyOrderQuote(state, id).cost <= available) ?? 'all';
}

// ============================================================
// v19.0 Named Staff Roster & Promotions
// ============================================================

export function syncStaffRosterWithCounts(state: RuntimeGameState): void {
  const existing = Array.isArray(state.staffRoster) ? state.staffRoster : [];
  state.staffRoster = buildSyncedStaffRoster(state.staff, existing, state.dayTimeHours);
}

export function dailyWage(member: Pick<StaffMember, 'role' | 'level'>): number {
  return Math.round(STAFF_DEFS[member.role].wagePerMin * 3 * (1 + 0.15 * (member.level - 1)));
}

export function payroll(state: RuntimeGameState): number {
  const base = STAFF_ID_LIST.reduce((sum, role) => sum + (state.staff[role] ?? 0) * dailyWage({ role, level: 1 }), 0);
  if (!base) return 0;
  const raises = state.staffRoster.reduce((sum, member) =>
    sum + dailyWage(member) - dailyWage({ role: member.role, level: 1 }), 0);
  return base + raises + SHIFT_MODES[state.staffOps.shiftMode].wagePerSec * 180;
}

export const loungeSeats = [0, 2, 3, 3, 4, 4, 5, 5, 6, 7, 8];
export const loungeBonus = [0, 10, 10, 15, 15, 20, 20, 25, 25, 30, 35];
export const loungeCost = [3500, 5500, 8500, 13000, 20000, 30000, 45000, 65000, 95000, 140000];

export function upgradeLounge(state: RuntimeGameState): boolean {
  const level = state.loungeLevel ?? 0;
  if (!state.rearLandUnlocked || level >= state.officeLevel * 2 || level >= 10) return false;
  if (!isGodMode(state) && state.cash < loungeCost[level]) return false;
  spendCash(state, loungeCost[level]);
  state.loungeLevel = level + 1;
  return true;
}

export function getStaffPromoteCost(member: StaffMember): number {
  const lvl = Math.max(1, Math.min(5, Math.floor(member.level)));
  if (lvl >= 5) return 0;
  const roleDef = STAFF_UPGRADES.find((u) => u.id === member.role);
  const base = roleDef ? Math.max(250, Math.round(roleDef.baseCost * 0.8)) : 400;
  return Math.round(base * Math.pow(1.95, lvl - 1));
}

export function promoteStaffMember(
  state: RuntimeGameState,
  memberId: string
): { ok: boolean; member?: StaffMember; cost: number; reason?: string } {
  if (!Array.isArray(state.staffRoster)) {
    syncStaffRosterWithCounts(state);
  }
  const member = state.staffRoster.find((m) => m.id === memberId);
  if (!member) {
    return { ok: false, cost: 0, reason: 'Personel bulunamadı.' };
  }
  if (member.level >= 5) {
    return { ok: false, member, cost: 0, reason: 'Personel maksimum seviyede.' };
  }
  const cost = getStaffPromoteCost(member);
  if (!isGodMode(state) && state.cash < cost) {
    return { ok: false, member, cost, reason: 'Yetersiz bakiye.' };
  }
  spendCash(state, cost);
  member.level = Math.min(5, member.level + 1);
  member.xp = 0;
  member.energy = Math.min(100, member.energy + 25);
  return { ok: true, member, cost };
}

export function getRosterRoleSpeedMultiplier(state: RuntimeGameState, role: StaffId): number {
  if (!Array.isArray(state.staffRoster) || state.staffRoster.length === 0) return 1.0;
  const members = state.staffRoster.filter((m) => m.role === role);
  if (members.length === 0) return 1.0;
  let sum = 0;
  for (const m of members) {
    const lvl = Math.max(1, Math.min(5, Math.floor(m.level)));
    sum += (m.status === 'resting' ? 0.5 : 1) * (1 + (lvl - 1) * 0.1);
  }
  return Math.round((sum / members.length) * 1000) / 1000;
}

export function stepStaffRoster(state: RuntimeGameState, dt: number): { shiftSwapped: boolean } {
  if (!Array.isArray(state.staffRoster)) {
    state.staffRoster = [];
  }
  const safeDt = Number.isFinite(dt) && dt > 0 ? dt : 0;
  const currentShift: 'day' | 'night' =
    state.dayTimeHours >= 7 && state.dayTimeHours < 19 ? 'day' : 'night';
  let shiftSwapped = false;

  if (state.lastShiftPeriod && state.lastShiftPeriod !== currentShift) {
    state.loungeSeats = [];
    state.lastShiftPeriod = currentShift;
    shiftSwapped = true;
    for (const member of state.staffRoster) {
      member.shift = currentShift;
      member.status = 'swap';
      member.energy = Math.min(100, Math.max(member.energy, 75));
    }
    return { shiftSwapped };
  }
  state.lastShiftPeriod = currentShift;

  if (safeDt <= 0 || state.staffRoster.length === 0) {
    return { shiftSwapped };
  }

  const globalRest = (state.staffOps?.restingSec ?? 0) > 0;
  const level = state.rearLandUnlocked ? state.loungeLevel ?? 0 : 0;
  const seats = (state.loungeSeats ?? []).filter(id =>
    state.staffRoster.some(m => m.id === id && m.status === 'resting')).slice(0, loungeSeats[level]);
  state.loungeSeats = seats;
  const baseDrain =
    state.staffOps?.shiftMode === 'extended'
      ? 1.4
      : state.staffOps?.shiftMode === 'double'
        ? 0.45
        : 0.85;

  for (const member of state.staffRoster) {
    member.shift = currentShift;
    if (member.status === 'swap') {
      member.status = 'working';
    }
    if (globalRest || member.status === 'resting') {
      member.status = 'resting';
      if (seats.length < loungeSeats[level] && !seats.includes(member.id)) seats.push(member.id);
      const bonus = seats.includes(member.id) ? loungeBonus[level] : 0;
      member.energy = Math.min(100, Math.round((member.energy + 8.5 * (1 + bonus / 100) * safeDt) * 100) / 100);
      if (member.energy >= 80 && !globalRest) {
        member.status = 'working';
      }
    } else {
      const levelDamp = Math.max(0.6, 1 - (Math.max(1, member.level) - 1) * 0.08);
      member.energy = Math.max(
        0,
        Math.round((member.energy - baseDrain * levelDamp * safeDt) * 100) / 100
      );
      member.xp = Math.min(100, Math.round((member.xp + 0.6 * safeDt) * 100) / 100);
      const threshold = state.breakPolicy === 'early' ? 40 : state.breakPolicy === 'peak' ? 22 : 30;
      const canRotate = level > 0 && member.energy <= threshold && seats.length < loungeSeats[level]
        && state.staffRoster.some(m => m.role === member.role && m !== member && m.status === 'working')
        && !state.staffRoster.some(m => m.role === member.role && m.status === 'resting');
      if (member.energy <= 18 || canRotate) {
        member.status = 'resting';
      }
    }
  }

  state.loungeSeats = seats.filter(id => state.staffRoster.some(m => m.id === id && m.status === 'resting'));
  return { shiftSwapped };
}

// ============================================================
// v19.0 Vehicle Catalog & Daily Z-Report
// ============================================================

export function recordVehicleCatalogVisit(
  state: RuntimeGameState,
  id: VehicleCatalogId
): { newlyUnlocked: boolean; reward: number; def: VehicleCatalogDef } {
  const def = VEHICLE_CATALOG_DEFS[id];
  if (!state.vehicleCatalog) {
    state.vehicleCatalog = createInitialVehicleCatalog();
  }
  if (!state.vehicleCatalog[id]) {
    state.vehicleCatalog[id] = { unlocked: false, count: 0, firstSeenDay: -1 };
  }
  const entry = state.vehicleCatalog[id];
  entry.count += 1;

  if (!entry.unlocked) {
    entry.unlocked = true;
    entry.firstSeenDay = Math.max(0, Math.floor(state.dayCount ?? 0));
    const reward = def.discoveryReward;
    addCash(state, reward);
    if (!state.dailyTracker) {
      state.dailyTracker = createInitialDailyTracker();
    }
    state.dailyTracker.newVehiclesUnlocked += 1;
    return { newlyUnlocked: true, reward, def };
  }

  return { newlyUnlocked: false, reward: 0, def };
}

export function recordDailyMetric(
  state: RuntimeGameState,
  patch: {
    carsServed?: number;
    evCharged?: number;
    litersSold?: number;
    motelCheckouts?: number;
    tip?: number;
    revenue?: number;
    expense?: number;
    newVehiclesUnlocked?: number;
    facilityName?: string;
    facilityRevenue?: number;
  }
): void {
  if (!state.dailyTracker) {
    state.dailyTracker = createInitialDailyTracker();
  }
  const t = state.dailyTracker;
  if (patch.carsServed && Number.isFinite(patch.carsServed) && patch.carsServed > 0) {
    t.carsServed += Math.floor(patch.carsServed);
  }
  if (patch.evCharged && Number.isFinite(patch.evCharged) && patch.evCharged > 0) {
    t.evCharged += Math.floor(patch.evCharged);
  }
  if (patch.litersSold && Number.isFinite(patch.litersSold) && patch.litersSold > 0) {
    t.litersSold += patch.litersSold;
  }
  if (patch.motelCheckouts && Number.isFinite(patch.motelCheckouts) && patch.motelCheckouts > 0) {
    t.motelCheckouts += Math.floor(patch.motelCheckouts);
  }
  if (patch.tip && Number.isFinite(patch.tip) && patch.tip > t.highestTip) {
    t.highestTip = Math.round(patch.tip);
  }
  if (patch.revenue && Number.isFinite(patch.revenue) && patch.revenue > 0) {
    t.revenueTotal += patch.revenue;
  }
  if (patch.expense && Number.isFinite(patch.expense) && patch.expense > 0) {
    t.expenseTotal += patch.expense;
  }
  if (
    patch.newVehiclesUnlocked &&
    Number.isFinite(patch.newVehiclesUnlocked) &&
    patch.newVehiclesUnlocked > 0
  ) {
    t.newVehiclesUnlocked += Math.floor(patch.newVehiclesUnlocked);
  }
  if (
    patch.facilityName &&
    patch.facilityRevenue &&
    Number.isFinite(patch.facilityRevenue) &&
    patch.facilityRevenue > 0
  ) {
    t.facilityRevenue[patch.facilityName] =
      (t.facilityRevenue[patch.facilityName] ?? 0) + patch.facilityRevenue;
  }
}

export function finalizeDailyZReport(state: RuntimeGameState): DailyZReport {
  if (!state.dailyTracker) {
    state.dailyTracker = createInitialDailyTracker();
  }
  const t = state.dailyTracker;
  let topFacilityName = 'Akaryakıt Pompaları';
  let topFacilityRevenue = 0;
  for (const [name, rev] of Object.entries(t.facilityRevenue)) {
    if (Number.isFinite(rev) && rev > topFacilityRevenue) {
      topFacilityRevenue = rev;
      topFacilityName = name;
    }
  }
  const revenueTotal = Math.round(t.revenueTotal);
  const expenseTotal = Math.round(t.expenseTotal);
  const report: DailyZReport = {
    payroll: t.payroll, shortageSec: t.shortageSec, longestWait: t.longestWait,
    routeOrders:t.routeOrders, routeRevenue:t.routeRevenue, missedOrders:t.missedOrders,
    dayNumber: Math.max(1, Math.floor(state.dayCount ?? 1)),
    carsServed: t.carsServed,
    evCharged: t.evCharged,
    litersSold: Math.round(t.litersSold),
    motelCheckouts: t.motelCheckouts,
    topFacilityName,
    topFacilityRevenue: Math.round(topFacilityRevenue),
    highestTip: Math.round(t.highestTip),
    revenueTotal,
    expenseTotal,
    netProfit: revenueTotal - expenseTotal,
    newVehiclesUnlocked: t.newVehiclesUnlocked,
  };
  const prior=state.lastDailyReport;
  if(prior)report.prior={cars:prior.carsServed,profit:prior.netProfit,wait:prior.longestWait??0};
  state.lastDailyReport = report;
  state.dailyTracker = createInitialDailyTracker();
  return report;
}

export function selectOrBuyBrandColor(
  state: RuntimeGameState,
  colorId: BrandColorId
): { ok: boolean; purchased: boolean } {
  const theme = BRAND_COLOR_THEMES[colorId];
  if (!theme) {
    return { ok: false, purchased: false };
  }
  if (!Array.isArray(state.unlockedBrandColors)) {
    state.unlockedBrandColors = ['crimson'];
  } else if (!state.unlockedBrandColors.includes('crimson')) {
    state.unlockedBrandColors.unshift('crimson');
  }

  if (state.unlockedBrandColors.includes(colorId) || theme.cost <= 0) {
    if (!state.unlockedBrandColors.includes(colorId)) {
      state.unlockedBrandColors.push(colorId);
    }
    state.brandColor = colorId;
    return { ok: true, purchased: false };
  }

  if (!isGodMode(state) && state.cash < theme.cost) {
    return { ok: false, purchased: false };
  }

  spendCash(state, theme.cost);
  state.unlockedBrandColors.push(colorId);
  state.brandColor = colorId;
  return { ok: true, purchased: true };
}

export function getMaxFuelCapacity(state: RuntimeGameState): number {
  const fuelSiloLvl = Math.max(0, Math.min(5, Math.floor(state.rearFacilities?.fuelSilo ?? 0)));
  return 300 + state.upgrades.tankCapacity * 150 + state.investments.megaReserve * 600 + fuelSiloLvl * 450;
}

export function adjustStarRating(state: RuntimeGameState, delta: number): number {
  const safeDelta = Number.isFinite(delta) ? delta : 0;
  const gainMult =
    safeDelta > 0
      ? getSecurityNightBonus(state).starGainMult * (1 + state.investments.vipLounge * 0.15)
      : 1.0;
  const next = Math.min(5.0, Math.max(1.0, state.starRating + safeDelta * gainMult));
  state.starRating = Math.round(next * 100) / 100;
  return state.starRating;
}

export function getAirWaterFee(state: RuntimeGameState): number {
  const level = Math.max(0, Math.min(3, Math.floor(state.upgrades.airWater ?? 0)));
  if (level <= 0) return 0;
  return 5 * level;
}

export function getAirWaterReputationBonus(state: RuntimeGameState): number {
  const level = Math.max(0, Math.min(3, Math.floor(state.upgrades.airWater ?? 0)));
  if (level <= 0) return 0;
  return Math.round(0.18 * level * 100) / 100;
}

export function getEffectiveStarRating(state: RuntimeGameState): number {
  const driverRestLvl = Math.max(0, Math.min(5, Math.floor(state.rearFacilities?.driverRest ?? 0)));
  const greenParkLvl = Math.max(0, Math.min(5, Math.floor(state.rearFacilities?.greenPark ?? 0)));
  const rearStarBonus = driverRestLvl * 0.08 + greenParkLvl * 0.14;
  const raw =
    state.starRating +
    getAirWaterReputationBonus(state) +
    rearStarBonus +
    getDecorationStarBonus(state);
  return Math.round(Math.min(5.0, Math.max(1.0, raw)) * 100) / 100;
}

export function getStarRatingModifiers(state: RuntimeGameState): {
  profitMult: number;
  vipMult: number;
  spawnRateMult: number;
} {
  const effectiveRating = getEffectiveStarRating(state);
  return {
    profitMult: Math.max(0.85, 1 + (effectiveRating - 3) * 0.08),
    vipMult: Math.max(0.6, 1 + (effectiveRating - 3) * 0.25),
    spawnRateMult: Math.max(0.8, 1 + (effectiveRating - 3) * 0.12),
  };
}

export function adjustMarketShare(state: RuntimeGameState, delta: number): number {
  const safeDelta = Number.isFinite(delta) ? delta : 0;
  const next = Math.min(92, Math.max(15, state.competitor.marketShare + safeDelta));
  state.competitor.marketShare = Math.round(next * 100) / 100;
  return state.competitor.marketShare;
}

export function getMarketShareModifiers(state: RuntimeGameState): {
  spawnMult: number;
  revenueMult: number;
} {
  const share = Math.min(92, Math.max(15, state.competitor.marketShare));
  const spawnMult = Math.max(0.72, Math.min(1.42, 1 + (share - 50) * 0.0085));
  const revenueMult = Math.max(0.92, Math.min(1.18, 1 + (share - 50) * 0.003));
  return {
    spawnMult: Math.round(spawnMult * 1000) / 1000,
    revenueMult: Math.round(revenueMult * 1000) / 1000,
  };
}

export function getLoyaltyModifiers(state: RuntimeGameState): {
  tier: number;
  discountMult: number;
  trafficMult: number;
  tipMult: number;
  priceWarShield: number;
} {
  const idx = Math.max(0, Math.min(LOYALTY_TIERS.length - 1, Math.floor(state.loyalty.tier)));
  const def = LOYALTY_TIERS[idx];
  return {
    tier: def.tier,
    discountMult: 1 - def.discountPct / 100,
    trafficMult: 1 + def.trafficBonus,
    tipMult: 1 + def.tipBonus,
    priceWarShield: def.priceWarShield,
  };
}

export function getStaffEfficiencyMultiplier(state: RuntimeGameState): number {
  const ops = state.staffOps;
  const shiftDef = SHIFT_MODES[ops.shiftMode] ?? SHIFT_MODES.standard;
  const totalTraining = STAFF_ID_LIST.reduce((acc, id) => acc + (ops.training[id] ?? 0), 0);
  const trainingMult = 1 + totalTraining * 0.03;
  const fatigue = Math.max(0, Math.min(100, ops.fatigue));
  const fatigueMult = fatigue <= 25 ? 1.0 : Math.max(0.65, 1 - ((fatigue - 25) / 75) * 0.35);
  const restMult = ops.restingSec > 0 ? 0.72 : 1.0;
  const raw = shiftDef.speedMult * trainingMult * fatigueMult * restMult;
  return Math.round(Math.max(0.5, Math.min(1.8, raw)) * 1000) / 1000;
}

export function getGlobalProfitMultiplier(state: RuntimeGameState): number {
  const branchMult = getBranchMultiplier(state);
  const expansionMult = getStationExpansionDef(state.stationExpansion).profitMult;
  const managerMult = 1 + state.staff.manager * getRosterRoleSpeedMultiplier(state, 'manager') * 0.14;
  const cashierMult = 1 + state.staff.cashier * getRosterRoleSpeedMultiplier(state, 'cashier') * 0.06;
  const prestigeMult = 1 + state.investments.prestigeCanopy * 0.2;
  const eventMult =
    state.activeEvent?.id === 'golden_hour'
      ? 2.0
      : state.activeEvent?.id === 'classic_meetup'
        ? 1.45
        : 1.0;
  const starMult = getStarRatingModifiers(state).profitMult;
  const contractMult = state.contractBuffSec > 0 ? 1.25 : 1.0;
  const overdriveMult = state.overdriveTimerSec > 0 ? 1.35 : 1.0;
  const marketShareMult = getMarketShareModifiers(state).revenueMult;
  const staffEff = getStaffEfficiencyMultiplier(state);
  const staffProfitMult = Math.max(0.75, 1 + (staffEff - 1) * 0.5);
  return (
    branchMult *
    expansionMult *
    managerMult *
    cashierMult *
    prestigeMult *
    eventMult *
    starMult *
    contractMult *
    overdriveMult *
    marketShareMult *
    staffProfitMult
  );
}

export function getParkingMarketBonus(state: RuntimeGameState, occupiedCount?: number): number {
  const level = Math.max(0, Math.min(5, Math.floor(state.upgrades.parkingLot ?? 0)));
  if (level <= 0) return 1.0;
  const levelBonus = 0.1 + (level - 1) * 0.025; // +10% .. +20%
  const occ =
    typeof occupiedCount === 'number' && Number.isFinite(occupiedCount)
      ? Math.max(0, Math.floor(occupiedCount))
      : 0;
  const occBonus = Math.min(0.05, occ * 0.01); // up to +5% when occupied -> max +25%
  const totalBonus = Math.min(0.25, levelBonus + occBonus);
  return Math.round((1 + totalBonus) * 1000) / 1000;
}

export function getValetTurnoverMultiplier(state: RuntimeGameState): number {
  const valetCount = Math.max(0, Math.floor(state.staff.valet ?? 0));
  const valetTraining = Math.max(0, Math.floor(state.staffOps.training.valet ?? 0));
  const raw =
    (1 + valetCount * 0.2 + valetTraining * 0.1) *
    getStaffEfficiencyMultiplier(state) *
    getRosterRoleSpeedMultiplier(state, 'valet');
  return Math.round(Math.max(0.75, Math.min(2.6, raw)) * 1000) / 1000;
}

export function getParkingFee(state: RuntimeGameState): number {
  const level = Math.max(0, Math.min(5, Math.floor(state.upgrades.parkingLot ?? 0)));
  if (level <= 0) return 0;
  // v16.0: Rebalanced ~2.5x upward for extended realistic 22-32s Otopark stay durations
  const baseFee = 110 + level * 90; // Sv.1: 200 .. Sv.5: 560 before multipliers
  const valetCount = Math.max(0, Math.floor(state.staff.valet ?? 0));
  const valetTraining = Math.max(0, Math.floor(state.staffOps.training.valet ?? 0));
  const valetBonusMult = 1 + valetCount * 0.22 + valetTraining * 0.12;
  const raw = baseFee * valetBonusMult * getGlobalProfitMultiplier(state);
  return Math.max(60, Math.round(raw));
}

export function getFacilitySubUpgradeCost(id: FacilitySubUpgradeId, currentLevel: number): number {
  const def = FACILITY_SUB_UPGRADES.find((u) => u.id === id);
  if (!def) return 0;
  const lvl = Math.max(0, Math.floor(Number.isFinite(currentLevel) ? currentLevel : 0));
  return Math.round(def.baseCost * Math.pow(def.costMultiplier, lvl));
}

export function buyFacilitySubUpgrade(
  state: RuntimeGameState,
  id: FacilitySubUpgradeId
): { ok: boolean; level: number; cost: number } {
  const def = FACILITY_SUB_UPGRADES.find((u) => u.id === id);
  if (!def) return { ok: false, level: 0, cost: 0 };
  if (!state.facilitySubUpgrades) {
    state.facilitySubUpgrades = createInitialFacilitySubUpgrades();
  }
  const current = Math.max(0, Math.floor(state.facilitySubUpgrades[id] ?? 0));
  const god = isGodMode(state);
  if (!god && (state.facilities[def.facilityId] ?? 0) < 1) {
    return { ok: false, level: current, cost: getFacilitySubUpgradeCost(id, current) };
  }
  if (current >= def.maxLevel) {
    return { ok: false, level: current, cost: 0 };
  }
  const cost = getFacilitySubUpgradeCost(id, current);
  if (!god && state.cash < cost) {
    return { ok: false, level: current, cost };
  }
  spendCash(state, cost);
  state.facilitySubUpgrades[id] = current + 1;
  return { ok: true, level: state.facilitySubUpgrades[id], cost };
}

export function setFacilityPriceTier(
  state: RuntimeGameState,
  facilityId: FacilityId,
  tier: FacilityPriceTier
): boolean {
  if (!FACILITY_ID_LIST.includes(facilityId)) return false;
  if (tier !== 'budget' && tier !== 'normal' && tier !== 'premium') return false;
  if (!state.facilityPricing) {
    state.facilityPricing = createInitialFacilityPricing();
  }
  state.facilityPricing[facilityId] = tier;
  return true;
}

export function getFacilityRevenueMultiplier(state: RuntimeGameState, facilityId: FacilityId): number {
  const tier = state.facilityPricing?.[facilityId] ?? 'normal';
  const priceMult = (FACILITY_PRICE_POLICIES[tier] ?? FACILITY_PRICE_POLICIES.normal).revenueMult;
  const night = isNightTime(state);
  let subBonus = 0;
  for (const def of getFacilitySubUpgradesFor(facilityId)) {
    const lvl = Math.max(0, Math.min(def.maxLevel, Math.floor(state.facilitySubUpgrades?.[def.id] ?? 0)));
    if (lvl > 0) {
      subBonus += def.revenueBonusPerLevel * lvl;
      if (night && def.nightBonusPerLevel) {
        subBonus += def.nightBonusPerLevel * lvl;
      }
    }
  }
  const bikerMult = state.activeEvent?.id === 'biker_convoy' ? 1.5 : 1.0;
  return Math.round(priceMult * (1 + subBonus) * bikerMult * 1000) / 1000;
}

export function getFacilityFlowMultiplier(state: RuntimeGameState, facilityId: FacilityId): number {
  const tier = state.facilityPricing?.[facilityId] ?? 'normal';
  const priceFlow = (FACILITY_PRICE_POLICIES[tier] ?? FACILITY_PRICE_POLICIES.normal).flowMult;
  let subFlow = 0;
  for (const def of getFacilitySubUpgradesFor(facilityId)) {
    const lvl = Math.max(0, Math.min(def.maxLevel, Math.floor(state.facilitySubUpgrades?.[def.id] ?? 0)));
    if (lvl > 0 && def.flowBonusPerLevel > 0) {
      subFlow += def.flowBonusPerLevel * lvl;
    }
  }
  return Math.round(priceFlow * (1 + subFlow) * 1000) / 1000;
}

export function recordFacilityTransaction(
  state: RuntimeGameState,
  facilityId: FacilityId,
  amount: number,
  isCombo = false
): void {
  if (!FACILITY_ID_LIST.includes(facilityId)) return;
  if (!state.facilityStats) {
    state.facilityStats = createInitialFacilityStats();
  }
  if (!state.facilityStats[facilityId]) {
    state.facilityStats[facilityId] = { revenue: 0, customers: 0, combos: 0 };
  }
  const safeAmount = Number.isFinite(amount) && amount > 0 ? amount : 0;
  const rec = state.facilityStats[facilityId];
  rec.revenue = Math.round((rec.revenue + safeAmount) * 100) / 100;
  rec.customers += 1;
  if (isCombo) {
    rec.combos += 1;
  }
  if (safeAmount > 0) {
    const fDef = FACILITY_UPGRADES.find((f) => f.id === facilityId);
    recordDailyMetric(state, {
      facilityName: fDef ? fDef.name : facilityId,
      facilityRevenue: safeAmount,
    });
  }
  if (safeAmount > 0 && (state.facilities[facilityId] ?? 0) >= 1) {
    const tier = state.facilityPricing?.[facilityId] ?? 'normal';
    const starMult = (FACILITY_PRICE_POLICIES[tier] ?? FACILITY_PRICE_POLICIES.normal).starMult;
    if (starMult > 1) {
      adjustStarRating(state, (starMult - 1) * 0.1);
    }
  }
}

export function getPassiveIncomePerSec(state: RuntimeGameState): number {
  const parkingMarketMult = getParkingMarketBonus(state);
  const seasonCafeMult = getCurrentSeason(state).cafeMarketMult;
  const facilityBase =
    state.facilities.market * 11 * parkingMarketMult * seasonCafeMult * getFacilityRevenueMultiplier(state, 'market') +
    state.facilities.carWash * 22 * getFacilityRevenueMultiplier(state, 'carWash') +
    state.facilities.tireService * 38 * getFacilityRevenueMultiplier(state, 'tireService') +
    state.facilities.evCharger * 64 * getFacilityRevenueMultiplier(state, 'evCharger') +
    state.facilities.highwayCafe * 105 * parkingMarketMult * seasonCafeMult * getFacilityRevenueMultiplier(state, 'highwayCafe');

  const staffEff = getStaffEfficiencyMultiplier(state);
  const cashierTrainingMult = 1 + state.staffOps.training.cashier * 0.12;
  const baristaTrainingMult = 1 + state.staffOps.training.barista * 0.12;
  const staffBase =
    state.staff.cashier * getRosterRoleSpeedMultiplier(state, 'cashier') * 6 * cashierTrainingMult * staffEff +
    state.staff.barista * getRosterRoleSpeedMultiplier(state, 'barista') * 14 * baristaTrainingMult * staffEff +
    state.upgrades.solarRoof * 8;
  const investmentBase = state.investments.solarFarm * 120;
  const driverRestLvl = Math.max(0, Math.min(5, Math.floor(state.rearFacilities?.driverRest ?? 0)));
  const detailGarageLvl = Math.max(0, Math.min(5, Math.floor(state.rearFacilities?.detailGarage ?? 0)));
  const rearBase = driverRestLvl * 240 + detailGarageLvl * 360;

  const motelLvl = Math.max(0, Math.min(5, Math.floor(state.hospitality?.motel ?? 0)));
  const dinerLvl = Math.max(0, Math.min(5, Math.floor(state.hospitality?.diner ?? 0)));
  const helipadLvl = Math.max(0, Math.min(3, Math.floor(state.hospitality?.helipad ?? 0)));
  const bikerMult = state.activeEvent?.id === 'biker_convoy' ? 1.5 : 1.0;
  const dinerStockActive = !isSupplyEmpty(state, 'dinerStock');
  const hospitalityBase =
    motelLvl * 110 +
    (dinerStockActive ? dinerLvl * 185 * bikerMult * seasonCafeMult : 0) +
    helipadLvl * 320;

  const raw = facilityBase + staffBase + investmentBase + rearBase + hospitalityBase;
  if (raw <= 0) return 0;

  return raw * getGlobalProfitMultiplier(state);
}

export function getFuelRetailPrice(state: RuntimeGameState, fuelType: FuelType): number {
  return FUEL_TYPES[fuelType].baseRetail * (PRICING_POLICIES[state.pricingPolicy].totemPrice / 44.9);
}

export function getFuelRevenueForVehicle(
  state: RuntimeGameState,
  kind: VehicleKind,
  fuelType: FuelType,
  liters: number
): number {
  const spec = VEHICLE_SPECS[kind];
  const fuelDef = FUEL_TYPES[fuelType];
  const policy = PRICING_POLICIES[state.pricingPolicy];
  const qualityMult = 1 + state.upgrades.fuelQuality * 0.2;
  const marketBonus = 1 + state.facilities.market * 0.06 + state.facilities.tireService * 0.04;
  const fleetMult = 1 + state.investments.corporateFleet * 0.18;
  const driverRestLvl = Math.max(0, Math.min(5, Math.floor(state.rearFacilities?.driverRest ?? 0)));
  const detailGarageLvl = Math.max(0, Math.min(5, Math.floor(state.rearFacilities?.detailGarage ?? 0)));
  const rearVehicleMult =
    kind === 'truck' || kind === 'bus'
      ? 1 + driverRestLvl * 0.18
      : kind === 'vip'
        ? 1 + detailGarageLvl * 0.22
        : 1.0;
  const campaignDiscount = state.competitor.activeCampaign?.discountMult ?? 1.0;
  const loyaltyDiscount = getLoyaltyModifiers(state).discountMult;
  const globalMult = getGlobalProfitMultiplier(state);

  const amount =
    liters *
    fuelDef.baseRevenuePerLiter *
    spec.revenueBonus *
    policy.revenueMult *
    qualityMult *
    marketBonus *
    fleetMult *
    rearVehicleMult *
    campaignDiscount *
    loyaltyDiscount *
    globalMult;
  return Math.max(5, Math.round(amount));
}

export function getHeavyTruckRevenue(state: RuntimeGameState, liters: number): number {
  const safeLiters = Number.isFinite(liters) ? Math.max(0, liters) : 0;
  if (safeLiters <= 0) return 0;
  const retailDiesel = getFuelRetailPrice(state, 'dizel');
  const driverRestLvl = Math.max(0, Math.min(5, Math.floor(state.rearFacilities?.driverRest ?? 0)));
  const heavyRestMult = 1 + driverRestLvl * 0.18;
  const raw = safeLiters * retailDiesel * 1.45 * heavyRestMult * getGlobalProfitMultiplier(state);
  return Math.max(50, Math.round(raw));
}

export function getCarWashPayout(state: RuntimeGameState): number {
  const level = Math.max(1, state.facilities.carWash);
  const detailerMult = 1 + state.staff.detailer * 0.15;
  const facilityRevMult = getFacilityRevenueMultiplier(state, 'carWash');
  const raw = (48 + level * 28) * detailerMult * facilityRevMult * getGlobalProfitMultiplier(state);
  return Math.max(15, Math.round(raw));
}

export function getEvChargePayout(state: RuntimeGameState): number {
  const level = Math.max(1, state.facilities.evCharger);
  const detailerMult = 1 + state.staff.detailer * 0.15;
  const solarFarmEvMult = 1 + state.investments.solarFarm * 0.25;
  const facilityRevMult = getFacilityRevenueMultiplier(state, 'evCharger');
  const raw =
    (115 + level * 58) *
    VEHICLE_SPECS.ev.revenueBonus *
    detailerMult *
    solarFarmEvMult *
    facilityRevMult *
    getGlobalProfitMultiplier(state);
  return Math.max(40, Math.round(raw));
}

export function getTireServicePayout(state: RuntimeGameState): number {
  const level = Math.max(1, state.facilities.tireService);
  const detailerMult = 1 + state.staff.detailer * 0.15;
  const facilityRevMult = getFacilityRevenueMultiplier(state, 'tireService');
  const raw = (78 + level * 42) * detailerMult * facilityRevMult * getGlobalProfitMultiplier(state);
  return Math.max(25, Math.round(raw));
}

export function getPedestrianShopPayout(
  state: RuntimeGameState,
  facility: 'market' | 'highwayCafe',
  occupiedParkingCount?: number
): number {
  const level = Math.max(1, state.facilities[facility]);
  const base = facility === 'market' ? 24 + level * 14 : 68 + level * 36;
  const baristaMult = 1 + state.staff.barista * getRosterRoleSpeedMultiplier(state, 'barista') * 0.18;
  const parkingMult = getParkingMarketBonus(state, occupiedParkingCount);
  const seasonCafeMult = getCurrentSeason(state).cafeMarketMult;
  const facilityRevMult = getFacilityRevenueMultiplier(state, facility);
  return Math.max(
    10,
    Math.round(base * baristaMult * parkingMult * seasonCafeMult * facilityRevMult * getGlobalProfitMultiplier(state))
  );
}

export function getFacilityIncomePerMinute(state: RuntimeGameState, facilityId: FacilityId): number {
  const level = Math.max(0, Math.floor(state.facilities[facilityId] ?? 0));
  if (level < 1) return 0;

  const globalMult = getGlobalProfitMultiplier(state);
  const parkingMarketMult = getParkingMarketBonus(state);
  const seasonCafeMult = getCurrentSeason(state).cafeMarketMult;
  const revMult = getFacilityRevenueMultiplier(state, facilityId);
  const flowMult = getFacilityFlowMultiplier(state, facilityId);
  const expansionDef = getStationExpansionDef(state.stationExpansion);
  const serviceSpeedMult = getFacilityServiceSpeedMultiplier(state);

  let passivePerSec = 0;
  let activePerMin = 0;
  switch (facilityId) {
    case 'market':
      passivePerSec = level * 11 * parkingMarketMult * seasonCafeMult * revMult * globalMult;
      activePerMin = getPedestrianShopPayout(state, 'market') * (2.6 * expansionDef.trafficMult * flowMult);
      break;
    case 'carWash':
      passivePerSec = level * 22 * revMult * globalMult;
      activePerMin =
        getCarWashPayout(state) * (1.8 * expansionDef.carWashSlotCount * serviceSpeedMult * flowMult);
      break;
    case 'tireService':
      passivePerSec = level * 38 * revMult * globalMult;
      activePerMin =
        getTireServicePayout(state) * (1.5 * expansionDef.tireSlotCount * serviceSpeedMult * flowMult);
      break;
    case 'evCharger':
      passivePerSec = level * 64 * revMult * globalMult;
      activePerMin =
        getEvChargePayout(state) * (1.4 * expansionDef.evSlotCount * serviceSpeedMult * flowMult);
      break;
    case 'highwayCafe':
      passivePerSec = level * 105 * parkingMarketMult * seasonCafeMult * revMult * globalMult;
      activePerMin =
        getPedestrianShopPayout(state, 'highwayCafe') * (2.0 * expansionDef.trafficMult * flowMult);
      break;
  }

  return Math.max(0, Math.round(passivePerSec * 60 + activePerMin));
}

export function tryResolveCrossSellCombo(
  state: RuntimeGameState,
  sourceFacility: 'carWash' | 'evCharger',
  rng?: number
): { triggered: boolean; targetFacility: 'highwayCafe' | 'market'; amount: number } | null {
  const roll = typeof rng === 'number' && Number.isFinite(rng) ? rng : Math.random();

  if (sourceFacility === 'carWash') {
    if ((state.facilities.highwayCafe ?? 0) < 1) return null;
    if (roll >= 0.25 || isSupplyEmpty(state,'cafeStock') || !consumeSupply(state,'cafeStock',2)) {
      return { triggered: false, targetFacility: 'highwayCafe', amount: 0 };
    }
    const amount = Math.max(10, Math.round(getPedestrianShopPayout(state, 'highwayCafe') * 1.15));
    addCash(state, amount);
    recordFacilityTransaction(state, 'highwayCafe', amount, true);
    return { triggered: true, targetFacility: 'highwayCafe', amount };
  }

  const hasMarket = (state.facilities.market ?? 0) >= 1;
  const hasCafe = (state.facilities.highwayCafe ?? 0) >= 1;
  if (!hasMarket && !hasCafe) return null;

  const targetFacility: 'highwayCafe' | 'market' =
    hasMarket && hasCafe ? (roll < 0.175 ? 'market' : 'highwayCafe') : hasMarket ? 'market' : 'highwayCafe';

  const stock = targetFacility === 'market' ? 'marketStock' : 'cafeStock';
  if (roll >= 0.35 || isSupplyEmpty(state,stock) || !consumeSupply(state,stock,stock==='marketStock'?1.8:2)) {
    return { triggered: false, targetFacility, amount: 0 };
  }
  const amount = Math.max(10, Math.round(getPedestrianShopPayout(state, targetFacility) * 1.15));
  addCash(state, amount);
  recordFacilityTransaction(state, targetFacility, amount, true);
  return { triggered: true, targetFacility, amount };
}

export function getTapTipAmount(state: RuntimeGameState, kind: VehicleKind, combo: number): number {
  const spec = VEHICLE_SPECS[kind];
  const policy = PRICING_POLICIES[state.pricingPolicy];
  const vipConvoyMult = state.activeEvent?.id === 'vip_convoy' ? 3.0 : 1.0;
  const qualityMult = 1 + state.upgrades.fuelQuality * 0.15;
  const automationTipMult = 1 + state.investments.smartAutomation * 0.18;
  const branchMult = getBranchMultiplier(state);
  const comboMult = 1 + Math.min(combo, 5) * 0.25;
  const overdriveMult = state.overdriveTimerSec > 0 ? 1.35 : 1.0;
  const loyaltyTipMult = getLoyaltyModifiers(state).tipMult;
  return Math.max(
    2,
    Math.round(
      3.5 *
        spec.tipBonus *
        policy.tipMult *
        qualityMult *
        automationTipMult *
        branchMult *
        comboMult *
        vipConvoyMult *
        overdriveMult *
        loyaltyTipMult
    )
  );
}

export function getRepairBonus(state: RuntimeGameState): number {
  const branchMult = getBranchMultiplier(state);
  const technicianMult = 1 + state.staff.technician * getRosterRoleSpeedMultiplier(state, 'technician') * 0.15;
  return Math.round(
    (75 + state.upgrades.pumps * 30 + state.upgrades.fuelQuality * 20) * branchMult * technicianMult
  );
}

export function getSpillCleanBonus(state: RuntimeGameState): number {
  const technicianMult = 1 + state.staff.technician * getRosterRoleSpeedMultiplier(state, 'technician') * 0.15;
  return Math.round((55 + state.upgrades.pumps * 20) * getBranchMultiplier(state) * technicianMult);
}

export function getFuelUnitWholesaleCost(state: RuntimeGameState, fuelType: FuelType): number {
  const fuelDef = FUEL_TYPES[fuelType];
  const market = FUEL_MARKET_TIERS[state.marketTiers[fuelType]];
  const solarDiscount = Math.max(0.65, 1 - state.upgrades.solarRoof * 0.06);
  const autoDiscount = Math.max(0.75, 1 - state.upgrades.autoTanker * 0.07);
  const reserveDiscount = Math.max(0.6, 1 - state.investments.megaReserve * 0.08);
  const fuelSiloLvl = Math.max(0, Math.min(5, Math.floor(state.rearFacilities?.fuelSilo ?? 0)));
  const siloDiscount = Math.max(0.75, 1 - fuelSiloLvl * 0.04);
  const eventDiscount = state.activeEvent?.id === 'tanker_discount' ? 0.5 : 1.0;
  return (
    fuelDef.baseWholesale *
    market.costMult *
    solarDiscount *
    autoDiscount *
    reserveDiscount *
    siloDiscount *
    eventDiscount
  );
}

export function getWholesalePricePerLiter(state: RuntimeGameState, fuelType: FuelType): number {
  return getFuelUnitWholesaleCost(state, fuelType);
}

export function getUrgentTankTarget(state: RuntimeGameState): FuelType | 'all' {
  const maxCap = Math.max(1, getMaxFuelCapacity(state));
  const ratios = FUEL_TYPE_LIST.map((ft) => ({
    ft,
    ratio: state.fuels[ft] / maxCap,
  })).sort((a, b) => a.ratio - b.ratio);

  if (ratios[0].ratio < 0.3) {
    return ratios[0].ft;
  }
  const below75 = ratios.filter((r) => r.ratio < 0.75).length;
  if (below75 >= 2) {
    return 'all';
  }
  if (ratios[0].ratio < 0.95) {
    return ratios[0].ft;
  }
  return 'all';
}

export function getTankerRefillQuote(state: RuntimeGameState, target: FuelType | 'all' = 'all'): TankerQuote {
  const maxCap = getMaxFuelCapacity(state);
  const targets: FuelType[] = target === 'all' ? FUEL_TYPE_LIST : [target];

  const missingByFuel: Record<FuelType, number> = { benzin: 0, dizel: 0, lpg: 0 };
  const unitCosts: Record<FuelType, number> = { benzin: 0, dizel: 0, lpg: 0 };
  const rawCostByFuel: Record<FuelType, number> = { benzin: 0, dizel: 0, lpg: 0 };

  let missingLiters = 0;
  let rawFullCost = 0;

  for (const ft of targets) {
    const missing = Math.max(0, Math.round(maxCap - state.fuels[ft]));
    const unit = getFuelUnitWholesaleCost(state, ft);
    missingByFuel[ft] = missing;
    unitCosts[ft] = unit;
    rawCostByFuel[ft] = missing * unit;
    missingLiters += missing;
    rawFullCost += rawCostByFuel[ft];
  }

  const fullCost = Math.max(0, Math.round(rawFullCost));

  if (missingLiters < 15) {
    return {
      target,
      missingLiters: 0,
      fullCost: 0,
      affordableLiters: 0,
      actualCost: 0,
      isEmergencyFree: false,
      deliveries: {},
    };
  }

  if (isGodMode(state) || state.cash >= fullCost) {
    const deliveries: Partial<Record<FuelType, number>> = {};
    for (const ft of targets) {
      if (missingByFuel[ft] > 0) deliveries[ft] = missingByFuel[ft];
    }
    return {
      target,
      missingLiters,
      fullCost,
      affordableLiters: missingLiters,
      actualCost: isGodMode(state) ? 0 : fullCost,
      isEmergencyFree: false,
      deliveries,
    };
  }

  // Partial refill distributed proportionally across targeted tanks so player never gets stuck
  const cashAvail = Math.max(0, state.cash);
  const deliveries: Partial<Record<FuelType, number>> = {};
  let affordableLiters = 0;
  let rawPartialCost = 0;

  if (targets.length === 1) {
    const ft = targets[0];
    const qty = Math.min(missingByFuel[ft], Math.floor(cashAvail / Math.max(0.05, unitCosts[ft])));
    if (qty > 0) {
      deliveries[ft] = qty;
      affordableLiters = qty;
      rawPartialCost = qty * unitCosts[ft];
    }
  } else {
    const ratio = rawFullCost > 0 ? cashAvail / rawFullCost : 0;
    for (const ft of targets) {
      if (missingByFuel[ft] <= 0) continue;
      const qty = Math.min(missingByFuel[ft], Math.floor(missingByFuel[ft] * ratio));
      if (qty > 0) {
        deliveries[ft] = qty;
        affordableLiters += qty;
        rawPartialCost += qty * unitCosts[ft];
      }
    }
  }

  if (affordableLiters >= 30) {
    return {
      target,
      missingLiters,
      fullCost,
      affordableLiters,
      actualCost: Math.min(Math.floor(cashAvail), Math.round(rawPartialCost)),
      isEmergencyFree: false,
      deliveries,
    };
  }

  // Emergency free refill if any targeted tank is critically low (< 30 L) and player cannot afford 30 L
  const criticalTanks = targets.filter((ft) => state.fuels[ft] < 30 && missingByFuel[ft] > 0);
  if (criticalTanks.length > 0) {
    const emergencyDeliveries: Partial<Record<FuelType, number>> = {};
    let totalEmergency = 0;
    for (const ft of criticalTanks) {
      const qty = Math.min(missingByFuel[ft], 100);
      emergencyDeliveries[ft] = qty;
      totalEmergency += qty;
    }
    return {
      target,
      missingLiters,
      fullCost,
      affordableLiters: totalEmergency,
      actualCost: 0,
      isEmergencyFree: true,
      deliveries: emergencyDeliveries,
    };
  }

  return {
    target,
    missingLiters,
    fullCost,
    affordableLiters: 0,
    actualCost: fullCost,
    isEmergencyFree: false,
    deliveries: {},
  };
}

export function getBaseFillRatePerSec(state: RuntimeGameState, hasAttendant: boolean): number {
  const turboMult = 1 + state.upgrades.turboNozzle * 0.18;
  const automationMult = 1 + state.investments.smartAutomation * 0.16;
  const attendantMult = hasAttendant ? 1.55 * getRosterRoleSpeedMultiplier(state, 'attendant') : 1.0;
  const overdriveMult = state.overdriveTimerSec > 0 ? 2.0 : 1.0;
  const staffEff = getStaffEfficiencyMultiplier(state);
  const service = state.routes?.active?.phase==='service';
  const assignment=service ? (state.routes.priority==='group'?0.88:state.routes.priority==='normal'?1.12:1) : 1;
  return 0.19 * assignment * turboMult * automationMult * attendantMult * overdriveMult * staffEff;
}

export function getTapFillBoost(state: RuntimeGameState): number {
  return Math.min(0.36, 0.18 + state.upgrades.turboNozzle * 0.015);
}

export function getSpawnIntervalSec(state: RuntimeGameState): number {
  const policy = PRICING_POLICIES[state.pricingPolicy];
  const ledMult = 1 + state.staff.ledSign * getRosterRoleSpeedMultiplier(state, 'ledSign') * 0.14;
  const eventMult =
    state.activeEvent?.id === 'holiday_traffic' ? 2.1 : state.activeEvent?.id === 'vip_convoy' ? 1.5 : 1.0;
  const pumpsFactor = 1 + (state.upgrades.pumps - 1) * 0.28;
  const expansionTrafficMult = getExpansionTrafficMultiplier(state);
  const fleetTrafficMult = 1 + state.investments.corporateFleet * 0.18;
  const dualSideTrafficMult = isDualSideFuelingUnlocked(state) ? 1.45 : 1.0;
  const starMult = getStarRatingModifiers(state).spawnRateMult;
  const shareMult = getMarketShareModifiers(state).spawnMult;
  const adTier = AD_BUDGET_TIERS[Math.max(0, Math.min(AD_BUDGET_TIERS.length - 1, state.competitor.adBudgetLevel))];
  const adTrafficMult =
    adTier.costPerSec <= 0 || isGodMode(state) || state.cash >= adTier.costPerSec ? adTier.trafficMult : 1.0;
  const campaignTrafficMult = state.competitor.activeCampaign?.trafficMult ?? 1.0;
  const loyaltyTrafficMult = getLoyaltyModifiers(state).trafficMult;
  const rearParkTrafficMult = getRearParkTrafficMultiplier(state);
  const seasonTrafficMult = getCurrentSeason(state).trafficMult;
  const baseSec = 4.2;
  return Math.max(
    0.55,
    baseSec /
      (policy.spawnRateMult *
        ledMult *
        eventMult *
        pumpsFactor *
        expansionTrafficMult *
        fleetTrafficMult *
        dualSideTrafficMult *
        starMult *
        shareMult *
        adTrafficMult *
        campaignTrafficMult *
        loyaltyTrafficMult *
        rearParkTrafficMult *
        seasonTrafficMult)
  );
}

const COMPATIBLE_FUELS: Record<Exclude<VehicleKind, 'ev'>, FuelType[]> = {
  sedan: ['benzin', 'lpg', 'dizel'],
  suv: ['dizel', 'benzin'],
  minibus: ['dizel', 'lpg'],
  vip: ['benzin'],
  bus: ['dizel'],
  truck: ['dizel'],
  taxi: ['lpg', 'benzin'],
  courier: ['dizel', 'lpg'],
  influencer: ['benzin'],
  ambulance: ['dizel'],
  police: ['benzin', 'dizel'],
};

import { flow, precipitation } from './living';

export function pickFuelVehicleAndType(
  state: RuntimeGameState,
  rng = Math.random
): { kind: VehicleKind; fuelType: FuelType } {
  if (state.activeEvent?.id === 'vip_convoy') {
    return { kind: 'vip', fuelType: 'benzin' };
  }

  const policy = PRICING_POLICIES[state.pricingPolicy];
  const ledBonus = state.staff.ledSign * getRosterRoleSpeedMultiplier(state, 'ledSign') * 0.025;
  const starVipMult = getStarRatingModifiers(state).vipMult;
  const securityVipMult = getSecurityNightBonus(state).vipWeightMult;
  const vipLoungeMult = 1 + state.investments.vipLounge * 0.22;
  const vipChance = Math.min(
    0.42,
    (0.06 + ledBonus) * policy.vipChanceMult * starVipMult * securityVipMult * vipLoungeMult
  );
  const heavyUnlocked = state.upgrades.pumps >= 2;
  const ambulanceChance = Math.min(0.06, (heavyUnlocked ? 0.03 : 0.02) * securityVipMult);
  const policeChance = Math.min(0.06, 0.03 * securityVipMult);
  const influencerChance = Math.min(0.12, 0.022 * starVipMult * vipLoungeMult);
  const f=flow(state.dayTimeHours);
  const taxiChance = 0.065*f.taxi;
  const courierChance = 0.055*f.courier;
  const truckChance = (heavyUnlocked ? 0.085 : 0.03)*f.heavy;
  const busChance = truckChance;
  const minibusChance = 0.11*f.shuttle;
  const suvChance = 0.19*f.family;
  // Reserve the tail for sedans even with every VIP multiplier active.
  const total=vipChance+ambulanceChance+policeChance+influencerChance+taxiChance+
    courierChance+truckChance+busChance+minibusChance+suvChance;
  const r = rng()*Math.max(1,total/.84);
  let acc = 0;
  let kind: Exclude<VehicleKind, 'ev'> = 'sedan';
  if (r < (acc += vipChance)) kind = 'vip';
  else if (r < (acc += ambulanceChance)) kind = 'ambulance';
  else if (r < (acc += policeChance)) kind = 'police';
  else if (r < (acc += influencerChance)) kind = 'influencer';
  else if (r < (acc += taxiChance)) kind = 'taxi';
  else if (r < (acc += courierChance)) kind = 'courier';
  else if (r < (acc += truckChance)) kind = 'truck';
  else if (r < (acc += busChance)) kind = 'bus';
  else if (r < (acc += minibusChance)) kind = 'minibus';
  else if (r < (acc += suvChance)) kind = 'suv';

  const compatible = COMPATIBLE_FUELS[kind];
  const stocked = compatible.filter((ft) => state.fuels[ft] >= 15);
  const pool = stocked.length > 0 ? stocked : compatible;
  const fuelType = pool[Math.min(pool.length - 1, Math.floor(rng() * pool.length))];
  return { kind, fuelType };
}

export function pickVehicleKind(state: RuntimeGameState, rng = Math.random): VehicleKind {
  return pickFuelVehicleAndType(state, rng).kind;
}

export function addCash(state: RuntimeGameState, amount: number): void {
  if (!Number.isFinite(amount) || amount <= 0) return;
  state.cash += amount;
  state.stats.totalEarned += amount;
  state.stats.branchEarned += amount;
  state.recentRevenueBucket += amount;
  if (state.dailyTracker) {
    state.dailyTracker.revenueTotal += amount;
  }
}

export function buyStationUpgrade(
  state: RuntimeGameState,
  id: StationUpgradeId
): { ok: boolean; cost: number; level: number; requiredOfficeLevel?: number } {
  const def = STATION_UPGRADES.find((u) => u.id === id);
  if (!def) return { ok: false, cost: 0, level: 0 };
  const current = state.upgrades[id];
  if (current >= def.maxLevel) return { ok: false, cost: 0, level: current };
  const nextLevel = current + 1;
  const cost = getUpgradeCost(def, current);
  const god = isGodMode(state);
  const requiredOfficeLevel = getRequiredOfficeLevelForStationUpgrade(id, nextLevel);
  if (!god && (state.officeLevel ?? 1) < requiredOfficeLevel) {
    return { ok: false, cost, level: current, requiredOfficeLevel };
  }
  const effectiveMax = id === 'pumps' && !god ? Math.min(def.maxLevel, getMaxPumpsAllowed(state)) : def.maxLevel;
  if (current >= effectiveMax) return { ok: false, cost: 0, level: current };
  if (!god && state.cash < cost) return { ok: false, cost, level: current };

  spendCash(state, cost);
  state.upgrades[id] = nextLevel;
  if (id === 'tankCapacity') {
    const cap = getMaxFuelCapacity(state);
    for (const ft of FUEL_TYPE_LIST) {
      state.fuels[ft] = Math.min(cap, state.fuels[ft] + 75);
    }
  }
  return { ok: true, cost, level: state.upgrades[id] };
}

export function buyStaffUpgrade(
  state: RuntimeGameState,
  id: StaffId
): { ok: boolean; cost: number; level: number } {
  const def = STAFF_UPGRADES.find((u) => u.id === id);
  if (!def) return { ok: false, cost: 0, level: 0 };
  const current = state.staff[id];
  const god = isGodMode(state);
  const effectiveMax = god ? def.maxLevel : Math.min(def.maxLevel, getMaxStaffAllowed(state, id));
  if (current >= effectiveMax) return { ok: false, cost: 0, level: current };
  const cost = getUpgradeCost(def, current);
  if (!god && state.cash < cost) return { ok: false, cost, level: current };

  spendCash(state, cost);
  state.staff[id] = current + 1;
  syncStaffRosterWithCounts(state);
  return { ok: true, cost, level: state.staff[id] };
}

export function buyFacilityUpgrade(
  state: RuntimeGameState,
  id: FacilityId
): {
  ok: boolean;
  cost: number;
  level: number;
  requiredOfficeLevel?: number;
  requiresRearLand?: boolean;
} {
  const def = FACILITY_UPGRADES.find((u) => u.id === id);
  if (!def) return { ok: false, cost: 0, level: 0 };
  const current = state.facilities[id];
  if (current >= def.maxLevel) return { ok: false, cost: 0, level: current };
  const nextLevel = current + 1;
  const cost = getUpgradeCost(def, current);
  const god = isGodMode(state);
  if (!god && id === 'evCharger' && current === 0 && !state.rearLandUnlocked) {
    return { ok: false, cost, level: current, requiresRearLand: true };
  }
  const requiredOfficeLevel = getRequiredOfficeLevelForFacilityLevel(nextLevel);
  if (!god && (state.officeLevel ?? 1) < requiredOfficeLevel) {
    return { ok: false, cost, level: current, requiredOfficeLevel };
  }
  if (!god && state.cash < cost) return { ok: false, cost, level: current };

  spendCash(state, cost);
  state.facilities[id] = nextLevel;
  return { ok: true, cost, level: state.facilities[id] };
}

export function canBuyInvestment(
  state: RuntimeGameState,
  id: InvestmentId
): {
  ok: boolean;
  cost: number;
  requiredTier?: StationExpansionTier;
  requiredOfficeLevel?: number;
} {
  const def = INVESTMENT_UPGRADES.find((u) => u.id === id);
  if (!def) return { ok: false, cost: 0 };
  const current = state.investments[id] ?? 0;
  if (current >= def.maxLevel) return { ok: false, cost: 0 };
  const cost = getUpgradeCost(def, current);
  const god = isGodMode(state);
  const requiredOfficeLevel = getRequiredOfficeLevelForInvestment(id);
  if (!god && (state.officeLevel ?? 1) < requiredOfficeLevel) {
    return {
      ok: false,
      cost,
      requiredOfficeLevel,
      requiredTier: id === 'heavyTruckBay' && state.stationExpansion < 3 ? 3 : undefined,
    };
  }
  if (!god && id === 'heavyTruckBay' && state.stationExpansion < 3) {
    return { ok: false, cost, requiredTier: 3 };
  }
  if (!god && state.cash < cost) {
    return { ok: false, cost };
  }
  return { ok: true, cost };
}

export function buyInvestmentUpgrade(
  state: RuntimeGameState,
  id: InvestmentId
): {
  ok: boolean;
  level: number;
  cost: number;
  requiredTier?: StationExpansionTier;
  requiredOfficeLevel?: number;
} {
  const def = INVESTMENT_UPGRADES.find((u) => u.id === id);
  if (!def) return { ok: false, level: 0, cost: 0 };
  const current = state.investments[id] ?? 0;
  const check = canBuyInvestment(state, id);
  if (!check.ok) {
    return {
      ok: false,
      level: current,
      cost: check.cost,
      requiredTier: check.requiredTier,
      requiredOfficeLevel: check.requiredOfficeLevel,
    };
  }

  spendCash(state, check.cost);
  state.investments[id] = current + 1;
  if (id === 'megaReserve') {
    const cap = getMaxFuelCapacity(state);
    for (const ft of FUEL_TYPE_LIST) {
      state.fuels[ft] = Math.min(cap, state.fuels[ft] + 300);
    }
  }
  return { ok: true, level: state.investments[id], cost: check.cost };
}

export function setPricingPolicy(state: RuntimeGameState, policy: PricingPolicy): void {
  state.pricingPolicy = policy;
}

export interface ComboTapResult {
  combo: number;
  triggeredOverdrive: boolean;
  charge: number;
}

export function registerComboTapWithOverdrive(state: RuntimeGameState): ComboTapResult {
  state.comboCount = Math.min(5, state.comboCount + 1);
  state.comboTimerSec = 2.8;
  if (state.comboCount > state.stats.maxCombo) {
    state.stats.maxCombo = state.comboCount;
  }

  let triggeredOverdrive = false;
  if (state.overdriveTimerSec <= 0 && state.comboCount >= 5) {
    state.overdriveCharge = Math.min(100, Math.max(0, state.overdriveCharge + 25));
    if (state.overdriveCharge >= 100) {
      state.overdriveCharge = 0;
      state.overdriveTimerSec = 10;
      triggeredOverdrive = true;
    }
  }

  return {
    combo: state.comboCount,
    triggeredOverdrive,
    charge: state.overdriveCharge,
  };
}

export function registerComboTap(state: RuntimeGameState): number {
  return registerComboTapWithOverdrive(state).combo;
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

export function claimAchievement(
  state: RuntimeGameState,
  id: string
): { ok: boolean; reward: number; title: string } {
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

  state.routes=normalizeRoutes();
  state.deliveries={};
  state.branchIndex = nextIndex;
  state.cash = startingBonus;
  state.fuels = { ...fresh.fuels };
  state.marketTiers = { ...fresh.marketTiers };
  state.marketHistory = {
    benzin: [...fresh.marketHistory.benzin],
    dizel: [...fresh.marketHistory.dizel],
    lpg: [...fresh.marketHistory.lpg],
  };
  state.pricingPolicy = 'balanced';
  state.starRating = Math.max(3.5, state.starRating);
  state.activeContract = null;
  state.contractBuffSec = 0;
  state.pendingDecision = null;
  state.nextDecisionCooldownSec = 55;
  state.overdriveCharge = 0;
  state.overdriveTimerSec = 0;
  state.tankerFuelTarget = 'all';
  state.upgrades = { ...fresh.upgrades };
  state.staff = { ...fresh.staff };
  state.facilities = { ...fresh.facilities };
  state.facilitySubUpgrades = { ...fresh.facilitySubUpgrades };
  state.facilityPricing = { ...fresh.facilityPricing };
  state.investments = { ...fresh.investments };
  state.officeLevel = Math.max(1, getRequiredOfficeLevelForExpansion(state.stationExpansion));
  state.rearLandUnlocked = false;
  state.loungeLevel = 0;
  state.loungeSeats = [];
  state.breakPolicy = 'balanced';
  state.supplyPolicy = 'balanced';
  state.cashReserve = 0;
  state.supplyRates = {};
  state.fuelRates = {};
  lastInventory.delete(state);
  state.rearFacilities = createInitialRearFacilities();
  state.eastWingUnlocked = false;
  state.hospitality = createInitialHospitalityState();
  state.decorations = {};
  state.supplies = createInitialSupplyState();
  state.staffRoster = [];
  state.motelGuestsCheckedIn = 0;
  state.supplyTruckActive = false;
  state.dailyTracker = createInitialDailyTracker();
  state.loan = createInitialLoanState();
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
  const ids: DynamicEventId[] = [
    'holiday_traffic',
    'golden_hour',
    'vip_convoy',
    'tanker_discount',
    'classic_meetup',
    'biker_convoy',
  ];
  return ids[Math.floor(rng() * ids.length)];
}

const DECISION_BASE_CASH = {
  tourBusDecline: 120,
  spotFuelCost: 140,
  spotFuelPass: 90,
  inspectionCost: 90,
  inspectionSkip: 110,
  lpgHold: 180,
  evHost: 320,
  evStandard: 140,
  vipNormal: 150,
} as const;

function getScaledDecisionOptionSummary(
  decisionId: string,
  optionId: string,
  branchMult: number,
  fallback: string
): string {
  const tl = (base: number) => formatTL(Math.round(base * branchMult));
  switch (decisionId) {
    case 'tour_bus_deal':
      if (optionId === 'decline') return `+0.10★ prestij • kasaya +${tl(DECISION_BASE_CASH.tourBusDecline)}`;
      return fallback;
    case 'spot_fuel_offer':
      if (optionId === 'buy') return `${tl(DECISION_BASE_CASH.spotFuelCost)} öde • Dizel deposunu doldur`;
      if (optionId === 'pass') return `+${tl(DECISION_BASE_CASH.spotFuelPass)} danışmanlık komisyonu`;
      return fallback;
    case 'night_inspection':
      if (optionId === 'inspect') return `+0.30★ puan • ${tl(DECISION_BASE_CASH.inspectionCost)} bakım maliyeti`;
      if (optionId === 'skip') return `Ücretsiz • +${tl(DECISION_BASE_CASH.inspectionSkip)} tasarruf`;
      return fallback;
    case 'lpg_promo':
      if (optionId === 'hold') return `+${tl(DECISION_BASE_CASH.lpgHold)} nakit kâr`;
      return fallback;
    case 'ev_fleet_pilot':
      if (optionId === 'host') return `+0.25★ prestij • +${tl(DECISION_BASE_CASH.evHost)} sponsorluk`;
      if (optionId === 'standard') return `+${tl(DECISION_BASE_CASH.evStandard)} hızlı ödeme`;
      return fallback;
    case 'vip_detour':
      if (optionId === 'normal') return `+0.05★ puan • +${tl(DECISION_BASE_CASH.vipNormal)} bonus`;
      return fallback;
    default:
      return fallback;
  }
}

export function maybeSpawnDecision(state: RuntimeGameState, rng = Math.random): ManagerDecisionState | null {
  if (state.pendingDecision !== null) return null;
  if (DECISION_POOL.length === 0) return null;

  const tpl = DECISION_POOL[Math.min(DECISION_POOL.length - 1, Math.floor(rng() * DECISION_POOL.length))];
  const branchMult = getBranchMultiplier(state);
  const decision: ManagerDecisionState = {
    id: tpl.id,
    title: tpl.title,
    body: tpl.body,
    icon: tpl.icon,
    remainingSec: tpl.durationSec,
    durationSec: tpl.durationSec,
    options: [
      {
        id: tpl.options[0].id,
        label: tpl.options[0].label,
        effectSummary: getScaledDecisionOptionSummary(
          tpl.id,
          tpl.options[0].id,
          branchMult,
          tpl.options[0].effectSummary
        ),
      },
      {
        id: tpl.options[1].id,
        label: tpl.options[1].label,
        effectSummary: getScaledDecisionOptionSummary(
          tpl.id,
          tpl.options[1].id,
          branchMult,
          tpl.options[1].effectSummary
        ),
      },
    ],
  };

  state.pendingDecision = decision;
  return decision;
}

export function resolveDecision(
  state: RuntimeGameState,
  optionId: string,
  rng = Math.random
): { ok: boolean; toast: string; spawnBuses?: number; triggeredEvent?: DynamicEventId } {
  const decision = state.pendingDecision;
  if (!decision) {
    return { ok: false, toast: 'Bekleyen yönetici kararı yok.' };
  }

  const branchMult = getBranchMultiplier(state);
  const scaled = (base: number) => Math.round(base * branchMult);
  let toast = '';
  let spawnBuses: number | undefined;
  let triggeredEvent: DynamicEventId | undefined;

  switch (decision.id) {
    case 'tour_bus_deal': {
      if (optionId === 'accept') {
        spawnBuses = 3;
        toast = 'Tur anlaşması imzalandı! 3 tur otobüsü yolda.';
      } else if (optionId === 'decline') {
        const cash = scaled(DECISION_BASE_CASH.tourBusDecline);
        adjustStarRating(state, 0.1);
        addCash(state, cash);
        toast = `Standart tarife korundu: +0.10★ ve +${formatTL(cash)}.`;
      } else {
        return { ok: false, toast: 'Geçersiz karar seçeneği.' };
      }
      break;
    }
    case 'spot_fuel_offer': {
      if (optionId === 'buy') {
        const cost = scaled(DECISION_BASE_CASH.spotFuelCost);
        if (!isGodMode(state) && state.cash < cost) {
          return { ok: false, toast: 'Yetersiz bakiye! Teklifi geçerek komisyon alabilirsin.' };
        }
        const cap = getMaxFuelCapacity(state);
        const space = Math.max(0, cap - state.fuels.dizel);
        if (space < 1) {
          return { ok: false, toast: 'Dizel deposu zaten dolu! Teklifi geçebilirsin.' };
        }
        const added = Math.min(120, space);
        spendCash(state, cost);
        state.fuels.dizel = Math.min(cap, state.fuels.dizel + added);
        toast = `Spot Dizel alındı: +${Math.round(added)} L Dizel (-${formatTL(cost)}).`;
      } else if (optionId === 'pass') {
        const cash = scaled(DECISION_BASE_CASH.spotFuelPass);
        addCash(state, cash);
        toast = `Teklif geçildi: +${formatTL(cash)} danışmanlık komisyonu.`;
      } else {
        return { ok: false, toast: 'Geçersiz karar seçeneği.' };
      }
      break;
    }
    case 'night_inspection': {
      if (optionId === 'inspect') {
        const cost = scaled(DECISION_BASE_CASH.inspectionCost);
        if (!isGodMode(state) && state.cash < cost) {
          return { ok: false, toast: 'Yetersiz bakiye! Evrak onayını seçebilirsin.' };
        }
        spendCash(state, cost);
        adjustStarRating(state, 0.3);
        toast = `Kalite denetimi tam not aldı! +0.30★ (-${formatTL(cost)}).`;
      } else if (optionId === 'skip') {
        const cash = scaled(DECISION_BASE_CASH.inspectionSkip);
        addCash(state, cash);
        toast = `Evrak onayı tamamlandı: +${formatTL(cash)} tasarruf.`;
      } else {
        return { ok: false, toast: 'Geçersiz karar seçeneği.' };
      }
      break;
    }
    case 'lpg_promo': {
      if (optionId === 'promo') {
        const cap = getMaxFuelCapacity(state);
        const added = Math.min(100, Math.max(0, cap - state.fuels.lpg));
        state.fuels.lpg = Math.min(cap, state.fuels.lpg + added);
        adjustStarRating(state, 0.15);
        toast =
          added > 0
            ? `LPG kampanyası başladı! +${Math.round(added)} L LPG ve +0.15★.`
            : 'LPG kampanyası başladı! +0.15★ müşteri puanı.';
      } else if (optionId === 'hold') {
        const cash = scaled(DECISION_BASE_CASH.lpgHold);
        addCash(state, cash);
        toast = `Mevcut fiyatlar korundu: +${formatTL(cash)}.`;
      } else {
        return { ok: false, toast: 'Geçersiz karar seçeneği.' };
      }
      break;
    }
    case 'ev_fleet_pilot': {
      if (optionId === 'host') {
        const cash = scaled(DECISION_BASE_CASH.evHost);
        adjustStarRating(state, 0.25);
        addCash(state, cash);
        toast = `EV filo testi tamamlandı: +0.25★ ve +${formatTL(cash)} sponsorluk.`;
      } else if (optionId === 'standard') {
        const cash = scaled(DECISION_BASE_CASH.evStandard);
        addCash(state, cash);
        toast = `Kısa destek ödemesi alındı: +${formatTL(cash)}.`;
      } else {
        return { ok: false, toast: 'Geçersiz karar seçeneği.' };
      }
      break;
    }
    case 'vip_detour': {
      if (optionId === 'priority') {
        adjustStarRating(state, 0.2);
        const evDef = DYNAMIC_EVENTS.golden_hour;
        state.activeEvent = {
          id: 'golden_hour',
          remainingSec: evDef.durationSec,
          durationSec: evDef.durationSec,
        };
        triggeredEvent = 'golden_hour';
        toast = 'VIP konvoy ağırlandı! Altın Saat başladı (+0.20★).';
      } else if (optionId === 'normal') {
        const cash = scaled(DECISION_BASE_CASH.vipNormal);
        adjustStarRating(state, 0.05);
        addCash(state, cash);
        toast = `Sıra korundu: +0.05★ ve +${formatTL(cash)} bonus.`;
      } else {
        return { ok: false, toast: 'Geçersiz karar seçeneği.' };
      }
      break;
    }
    default:
      return { ok: false, toast: 'Bilinmeyen yönetici kararı.' };
  }

  state.stats.decisionsMade += 1;
  state.pendingDecision = null;
  state.nextDecisionCooldownSec = 55 + rng() * 25;

  return { ok: true, toast, spawnBuses, triggeredEvent };
}

export function getAvailableContracts(state: RuntimeGameState): FleetContractState[] {
  const mult = getBranchMultiplier(state);
  const hasSpecialFacility =
    state.facilities.carWash >= 1 || state.facilities.tireService >= 1 || state.facilities.evCharger >= 1;

  const picked = hasSpecialFacility
    ? [
        CONTRACT_TEMPLATES[state.stats.contractsCompleted % CONTRACT_TEMPLATES.length],
        CONTRACT_TEMPLATES[(state.stats.contractsCompleted + 1) % CONTRACT_TEMPLATES.length],
        CONTRACT_TEMPLATES.find((t) => t.id === 'service_pro')!,
      ]
    : [CONTRACT_TEMPLATES[0], CONTRACT_TEMPLATES[1], CONTRACT_TEMPLATES[2]];

  const unique = picked.filter((tpl, idx, arr) => arr.findIndex((x) => x.id === tpl.id) === idx);
  if (unique.length < 3) {
    const extra = CONTRACT_TEMPLATES.find((t) => !unique.some((u) => u.id === t.id));
    if (extra) unique.push(extra);
  }

  return unique.map((tpl) => ({
    id: tpl.id,
    title: tpl.title,
    metric: tpl.metric,
    target: tpl.target,
    progress: 0,
    remainingSec: tpl.durationSec,
    durationSec: tpl.durationSec,
    rewardCash: Math.round(tpl.rewardBase * mult),
    buffDurationSec: tpl.buffDurationSec,
  }));
}

export function acceptContract(
  state: RuntimeGameState,
  templateId: string
): { ok: boolean; contract: FleetContractState | null } {
  if (state.activeContract !== null) {
    return { ok: false, contract: null };
  }
  const tpl = CONTRACT_TEMPLATES.find((c) => c.id === templateId);
  if (!tpl) {
    return { ok: false, contract: null };
  }
  const contract: FleetContractState = {
    id: tpl.id,
    title: tpl.title,
    metric: tpl.metric,
    target: tpl.target,
    progress: 0,
    remainingSec: tpl.durationSec,
    durationSec: tpl.durationSec,
    rewardCash: Math.round(tpl.rewardBase * getBranchMultiplier(state)),
    buffDurationSec: tpl.buffDurationSec,
  };
  state.activeContract = contract;
  return { ok: true, contract };
}

export function recordContractProgress(
  state: RuntimeGameState,
  metric: 'cars' | 'liters' | 'special',
  delta: number
): { completed: boolean; reward: number; title: string } {
  const c = state.activeContract;
  if (!c || busyRoute(state) || c.metric !== metric || !Number.isFinite(delta) || delta <= 0) {
    return { completed: false, reward: 0, title: '' };
  }
  const nextProgress = Math.round((c.progress + delta) * 100) / 100;
  c.progress = Math.min(c.target, nextProgress);
  if (c.progress >= c.target) {
    const reward = c.rewardCash;
    const title = c.title;
    addCash(state, reward);
    state.contractBuffSec = Math.max(state.contractBuffSec, c.buffDurationSec);
    state.stats.contractsCompleted += 1;
    state.activeContract = null;
    return { completed: true, reward, title };
  }
  return { completed: false, reward: 0, title: '' };
}

export interface SpecialCustomerRewardResult {
  isSpecial: boolean;
  bonusCash: number;
  starDelta: number;
  marketShareDelta: number;
  loyaltyMembersAdded: number;
  toast: string;
}

export function handleSpecialCustomerServed(
  state: RuntimeGameState,
  kind: VehicleKind,
  fastServed: boolean
): SpecialCustomerRewardResult {
  if (!isSpecialCustomer(kind)) {
    return {
      isSpecial: false,
      bonusCash: 0,
      starDelta: 0,
      marketShareDelta: 0,
      loyaltyMembersAdded: 0,
      toast: '',
    };
  }

  const branchMult = getBranchMultiplier(state);
  let bonusCash = 0;
  let starDelta = 0;
  let marketShareDelta = 0;
  let loyaltyMembersAdded = 0;
  let toast = '';

  switch (kind) {
    case 'taxi': {
      bonusCash = Math.round((fastServed ? 65 : 42) * branchMult);
      addCash(state, bonusCash);
      state.stats.specialServed += 1;
      marketShareDelta = 0.25;
      adjustMarketShare(state, marketShareDelta);
      if (state.loyalty.tier > 0) {
        loyaltyMembersAdded = 1;
        state.loyalty.members = Math.min(999_999, state.loyalty.members + loyaltyMembersAdded);
      }
      toast = `Ticari taksi sürekli müşteri bonusu: +${formatTL(bonusCash)}.`;
      break;
    }
    case 'courier': {
      bonusCash = Math.round((fastServed ? 95 : 50) * branchMult);
      addCash(state, bonusCash);
      state.stats.specialServed += 1;
      marketShareDelta = fastServed ? 0.4 : 0.15;
      adjustMarketShare(state, marketShareDelta);
      toast = fastServed
        ? `Hızlı kurye teslimat bonusu: +${formatTL(bonusCash)}.`
        : `Kurye aracı yakıt ikmali tamamlandı: +${formatTL(bonusCash)}.`;
      break;
    }
    case 'influencer': {
      starDelta = 0.22;
      marketShareDelta = 1.8;
      bonusCash = Math.round((fastServed ? 190 : 135) * branchMult);
      adjustStarRating(state, starDelta);
      adjustMarketShare(state, marketShareDelta);
      addCash(state, bonusCash);
      state.stats.specialServed += 1;
      state.stats.influencersServed += 1;
      if (state.loyalty.tier > 0) {
        loyaltyMembersAdded = 3;
        state.loyalty.members = Math.min(999_999, state.loyalty.members + loyaltyMembersAdded);
      }
      toast = `Fenomen istasyonunu paylaştı! +0,22 yıldız, +%1,8 pazar payı ve +${formatTL(bonusCash)}.`;
      break;
    }
    case 'ambulance': {
      state.stats.specialServed += 1;
      state.stats.emergencyServed += 1;
      if (fastServed) {
        starDelta = 0.2;
        marketShareDelta = 1.5;
        bonusCash = Math.round(160 * branchMult);
        adjustStarRating(state, starDelta);
        adjustMarketShare(state, marketShareDelta);
        addCash(state, bonusCash);
        toast = `Acil ambulansa öncelikli ikmal! +0,20 yıldız, +%1,5 pazar payı ve +${formatTL(bonusCash)}.`;
      } else {
        starDelta = 0.06;
        marketShareDelta = 0.4;
        bonusCash = Math.round(60 * branchMult);
        adjustStarRating(state, starDelta);
        adjustMarketShare(state, marketShareDelta);
        addCash(state, bonusCash);
        toast = `Ambulans ikmali tamamlandı (+${formatTL(bonusCash)}).`;
      }
      break;
    }
    case 'police': {
      state.stats.specialServed += 1;
      state.stats.emergencyServed += 1;
      if (fastServed) {
        starDelta = 0.15;
        marketShareDelta = 1.2;
        bonusCash = Math.round(135 * branchMult);
        adjustStarRating(state, starDelta);
        adjustMarketShare(state, marketShareDelta);
        addCash(state, bonusCash);
        toast = `Polis devriyesine hızlı hizmet! +0,15 yıldız, +%1,2 pazar payı ve +${formatTL(bonusCash)}.`;
      } else {
        starDelta = 0.05;
        marketShareDelta = 0.35;
        bonusCash = Math.round(50 * branchMult);
        adjustStarRating(state, starDelta);
        adjustMarketShare(state, marketShareDelta);
        addCash(state, bonusCash);
        toast = `Polis devriyesi ikmali tamamlandı (+${formatTL(bonusCash)}).`;
      }
      break;
    }
  }

  return {
    isSpecial: true,
    bonusCash,
    starDelta,
    marketShareDelta,
    loyaltyMembersAdded,
    toast,
  };
}

export function setAdBudgetLevel(state: RuntimeGameState, level: number): { ok: boolean; level: number } {
  if (!Number.isFinite(level)) {
    return { ok: false, level: state.competitor.adBudgetLevel };
  }
  const clamped = Math.max(0, Math.min(AD_BUDGET_TIERS.length - 1, Math.floor(level)));
  state.competitor.adBudgetLevel = clamped;
  return { ok: true, level: clamped };
}

export function launchCampaign(
  state: RuntimeGameState,
  id: CampaignId
): { ok: boolean; cost: number; campaign: ActiveCampaignState | null; reason?: string } {
  const def = CAMPAIGN_DEFS[id];
  if (!def) {
    return { ok: false, cost: 0, campaign: null, reason: 'Geçersiz kampanya.' };
  }
  if (state.competitor.activeCampaign !== null) {
    return { ok: false, cost: def.cost, campaign: null, reason: 'Zaten aktif bir kampanya sürüyor.' };
  }
  if (!isGodMode(state) && state.cash < def.cost) {
    return { ok: false, cost: def.cost, campaign: null, reason: 'Kampanya başlatmak için yeterli bakiye yok.' };
  }

  spendCash(state, def.cost);
  const campaign: ActiveCampaignState = {
    id: def.id,
    title: def.title,
    remainingSec: def.durationSec,
    durationSec: def.durationSec,
    discountMult: def.discountMult,
    trafficMult: def.trafficMult,
    shareGainPerMin: def.shareGainPerMin,
  };
  state.competitor.activeCampaign = campaign;

  if (id === 'price_war_counter' && state.competitor.priceWarActive) {
    state.competitor.priceWarRemainingSec = Math.max(5, Math.round(state.competitor.priceWarRemainingSec * 0.5));
  }

  return { ok: true, cost: def.cost, campaign };
}

export function upgradeLoyaltyTier(
  state: RuntimeGameState
): { ok: boolean; tier: number; cost: number; label: string } {
  const current = Math.max(0, Math.min(LOYALTY_TIERS.length - 1, Math.floor(state.loyalty.tier)));
  const next = current + 1;
  if (next >= LOYALTY_TIERS.length) {
    return { ok: false, tier: current, cost: 0, label: LOYALTY_TIERS[current].label };
  }
  const nextDef = LOYALTY_TIERS[next];
  if (!isGodMode(state) && state.cash < nextDef.upgradeCost) {
    return { ok: false, tier: current, cost: nextDef.upgradeCost, label: nextDef.label };
  }
  spendCash(state, nextDef.upgradeCost);
  state.loyalty.tier = next;
  if (state.loyalty.members < 5) {
    state.loyalty.members = 5;
  }
  return { ok: true, tier: next, cost: nextDef.upgradeCost, label: nextDef.label };
}

export function recordLoyaltyVisit(
  state: RuntimeGameState,
  liters: number,
  rng = Math.random
): { memberAdded: boolean; pointsAdded: number } {
  if (state.loyalty.tier <= 0) {
    return { memberAdded: false, pointsAdded: 0 };
  }
  const safeLiters = Number.isFinite(liters) && liters > 0 ? liters : 0;
  const pointsAdded = Math.max(1, Math.round(safeLiters * (0.5 + state.loyalty.tier * 0.25)));
  state.loyalty.pointsIssued = Math.min(999_999_999, state.loyalty.pointsIssued + pointsAdded);

  const enrollChance = state.loyalty.members < 10 ? 0.65 : Math.min(0.75, 0.22 + state.loyalty.tier * 0.12);
  let memberAdded = false;
  if (rng() < enrollChance && state.loyalty.members < 999_999) {
    state.loyalty.members += 1;
    memberAdded = true;
  }

  return { memberAdded, pointsAdded };
}

export function setShiftMode(state: RuntimeGameState, mode: ShiftMode): { ok: boolean; mode: ShiftMode } {
  if (mode !== 'standard' && mode !== 'extended' && mode !== 'double') {
    return { ok: false, mode: state.staffOps.shiftMode };
  }
  state.staffOps.shiftMode = mode;
  return { ok: true, mode };
}

export function getInstantRotationCost(state: RuntimeGameState): number {
  const crewSize =
    state.staff.attendant +
    state.staff.cashier +
    state.staff.manager +
    state.staff.technician +
    state.staff.security +
    state.staff.detailer +
    state.staff.barista +
    (state.staff.valet ?? 0) +
    (state.staff.warehouseClerk ?? 0);
  return Math.round((140 + crewSize * 35) * getBranchMultiplier(state));
}

export function triggerStaffBreak(
  state: RuntimeGameState,
  instantPaid = false
): { ok: boolean; cost: number; mode: 'free_break' | 'instant_rotation'; toast: string } {
  if (instantPaid) {
    const cost = getInstantRotationCost(state);
    if (!isGodMode(state) && state.cash < cost) {
      return {
        ok: false,
        cost,
        mode: 'instant_rotation',
        toast: 'Anında vardiya değişimi için yeterli bakiye yok.',
      };
    }
    spendCash(state, cost);
    state.staffOps.fatigue = 0;
    state.staffOps.restingSec = 0;
    return {
      ok: true,
      cost,
      mode: 'instant_rotation',
      toast: `Yedek ekip göreve başladı! Yorgunluk sıfırlandı (-${formatTL(cost)}).`,
    };
  }

  if (state.staffOps.restingSec > 0) {
    return {
      ok: false,
      cost: 0,
      mode: 'free_break',
      toast: 'Ekip zaten dinlenme molasında.',
    };
  }

  state.staffOps.restingSec = 12;
  return {
    ok: true,
    cost: 0,
    mode: 'free_break',
    toast: 'Ekip 12 saniyelik dinlenme molasına çıktı.',
  };
}

export function getStaffTrainingCost(id: StaffId, level: number): number {
  const base = STAFF_TRAINING_BASE_COST[id] ?? 450;
  return Math.round(base * Math.pow(1.9, Math.max(0, Math.floor(level))));
}

export function trainStaffRole(
  state: RuntimeGameState,
  id: StaffId
): { ok: boolean; cost: number; level: number } {
  if (!(id in state.staffOps.training)) {
    return { ok: false, cost: 0, level: 0 };
  }
  const current = state.staffOps.training[id];
  if (current >= STAFF_TRAINING_MAX_LEVEL) {
    return { ok: false, cost: 0, level: current };
  }
  const cost = getStaffTrainingCost(id, current);
  if (!isGodMode(state) && state.cash < cost) {
    return { ok: false, cost, level: current };
  }
  spendCash(state, cost);
  state.staffOps.training[id] = current + 1;
  return { ok: true, cost, level: state.staffOps.training[id] };
}

export function takeLoan(
  state: RuntimeGameState,
  offerId: string
): { ok: boolean; offer?: LoanOfferDef; reason?: string } {
  if (state.loan?.active && state.loan.remaining > 0.5) {
    return { ok: false, reason: 'Zaten aktif bir kredin bulunuyor.' };
  }
  const offer = LOAN_OFFERS.find((o) => o.id === offerId);
  if (!offer) {
    return { ok: false, reason: 'Geçersiz kredi paketi.' };
  }
  state.loan = {
    active: true,
    offerId: offer.id,
    principal: offer.principal,
    totalRepay: offer.totalRepay,
    remaining: offer.totalRepay,
    paymentPerMin: offer.paymentPerMin,
  };
  state.cash += offer.principal;
  return { ok: true, offer };
}

export function repayLoanEarly(state: RuntimeGameState): {
  ok: boolean;
  paid: number;
  reason?: string;
} {
  if (!state.loan?.active || state.loan.remaining <= 0.5) {
    return { ok: false, paid: 0, reason: 'Aktif kredi borcu yok.' };
  }
  const paid = Math.ceil(state.loan.remaining);
  if (!isGodMode(state) && state.cash < paid) {
    return { ok: false, paid, reason: 'Erken kapama için yeterli bakiye yok.' };
  }
  spendCash(state, paid);
  state.loan = createInitialLoanState();
  return { ok: true, paid };
}

// Value inventory at its average acquisition cost. V25 stocks have no invoice.
export function inventoryCost(s:RuntimeGameState,id:SupplyId|FuelType){
  return s.routes.unitCosts[id] ?? (id==='benzin'||id==='lpg'||id==='dizel'
    ? getFuelUnitWholesaleCost(s,id) : SUPPLY_DEFS[id].wholesaleCostPer100/100);
}

export function getFinanceSummary(state: RuntimeGameState): FinanceSummary {
  const lanes = getTotalActiveFuelingLanes(state);
  const spawnInterval = Math.max(0.55, getSpawnIntervalSec(state));
  const carsPerMinBySpawn = 60 / spawnInterval;
  const fillRate = getBaseFillRatePerSec(state, state.staff.attendant > 0);
  const carsPerMinByLanes = lanes * Math.max(2.5, fillRate * 60 * 0.55);
  const effectiveCarsPerMin = Math.min(carsPerMinBySpawn, carsPerMinByLanes);
  const avgLiters = state.upgrades.pumps >= 2 ? 34 : 26;
  const avgFuelRev = getFuelRevenueForVehicle(state, 'sedan', 'benzin', avgLiters);
  const heavyBayPerMin = isHeavyTruckBayUnlocked(state)
    ? getHeavyTruckRevenue(state, 200) * 0.85
    : 0;
  const fuelIncomePerMin = Math.max(0, Math.round(effectiveCarsPerMin * avgFuelRev + heavyBayPerMin));

  let shopIncomePerMin = 0;
  for (const fid of FACILITY_ID_LIST) {
    shopIncomePerMin += getFacilityIncomePerMinute(state, fid);
  }
  shopIncomePerMin = Math.max(0, Math.round(shopIncomePerMin));

  const parkingCap = getParkingCapacity(state.upgrades.parkingLot ?? 0);
  const parkingIncomePerMin =
    parkingCap > 0
      ? Math.max(
          0,
          Math.round(
            parkingCap *
              getParkingFee(state) *
              (60 / 32) *
              getValetTurnoverMultiplier(state) *
              getRearParkTrafficMultiplier(state)
          )
        )
      : 0;

  const driverRestLvl = Math.max(0, Math.min(5, Math.floor(state.rearFacilities?.driverRest ?? 0)));
  const detailGarageLvl = Math.max(0, Math.min(5, Math.floor(state.rearFacilities?.detailGarage ?? 0)));
  const rearIncomePerMin = Math.max(
    0,
    Math.round((driverRestLvl * 240 + detailGarageLvl * 360) * getGlobalProfitMultiplier(state) * 60)
  );

  const motelLvl = Math.max(0, Math.min(5, Math.floor(state.hospitality?.motel ?? 0)));
  const dinerLvl = Math.max(0, Math.min(5, Math.floor(state.hospitality?.diner ?? 0)));
  const helipadLvl = Math.max(0, Math.min(3, Math.floor(state.hospitality?.helipad ?? 0)));
  const globalMult = getGlobalProfitMultiplier(state);
  const seasonCafeMult = getCurrentSeason(state).cafeMarketMult;
  const bikerMult = state.activeEvent?.id === 'biker_convoy' ? 1.5 : 1.0;
  const motelCheckoutsPerMin = motelLvl > 0 ? (getMotelCapacity(state) * getMotelNightlyRate(state)) / 3 : 0;
  const dinerOrdersPerMin =
    dinerLvl > 0 && !isSupplyEmpty(state, 'dinerStock') ? getDinerOrderPayout(state) * 2.2 : 0;
  const helipadLandingsPerMin = helipadLvl > 0 ? getHelipadVipPayout(state) * 0.65 : 0;
  const hospitalityPassivePerMin =
    (motelLvl * 110 +
      (dinerLvl > 0 && !isSupplyEmpty(state, 'dinerStock')
        ? dinerLvl * 185 * bikerMult * seasonCafeMult
        : 0) +
      helipadLvl * 320) *
    globalMult *
    60;
  const hospitalityIncomePerMin = Math.max(
    0,
    Math.round(hospitalityPassivePerMin + motelCheckoutsPerMin + dinerOrdersPerMin + helipadLandingsPerMin)
  );

  const grossIncomePerMin =
    fuelIncomePerMin +
    shopIncomePerMin +
    parkingIncomePerMin +
    rearIncomePerMin +
    hospitalityIncomePerMin;

  const staffWagePerMin = Math.round(payroll(state) / 3);

  const adTier =
    AD_BUDGET_TIERS[Math.max(0, Math.min(AD_BUDGET_TIERS.length - 1, state.competitor.adBudgetLevel))];
  const adSpendPerMin = Math.max(0, Math.round(adTier.costPerSec * 60));

  const loanPaymentPerMin =
    state.loan?.active && state.loan.remaining > 0.5 ? Math.max(0, Math.round(state.loan.paymentPerMin)) : 0;

  const fuelCostPerMin=Math.round(FUEL_TYPE_LIST.reduce((sum,id)=>sum+(state.fuelRates?.[id]??0)*60*inventoryCost(state,id),0));
  const productCostPerMin=Math.round(activeSupplies(state).reduce((sum,id)=>sum+(state.supplyRates?.[id]??0)*60*inventoryCost(state,id),0));
  const totalExpensePerMin = staffWagePerMin + adSpendPerMin + loanPaymentPerMin + fuelCostPerMin + productCostPerMin;
  const netProfitPerMin = grossIncomePerMin - totalExpensePerMin;
  const marginPct =
    grossIncomePerMin > 0 ? Math.round((netProfitPerMin / grossIncomePerMin) * 1000) / 10 : 0;

  return {
    fuelIncomePerMin,
    shopIncomePerMin,
    parkingIncomePerMin,
    rearIncomePerMin,
    hospitalityIncomePerMin,
    grossIncomePerMin,
    fuelCostPerMin,
    productCostPerMin,
    staffWagePerMin,
    adSpendPerMin,
    loanPaymentPerMin,
    totalExpensePerMin,
    netProfitPerMin,
    marginPct,
  };
}

export function getCustomerReviews(state: RuntimeGameState): CustomerReviewItem[] {
  const reviews: CustomerReviewItem[] = [];
  const effectiveRating = getEffectiveStarRating(state);
  const maxCap = Math.max(1, getMaxFuelCapacity(state));
  const minFuelRatio = Math.min(
    state.fuels.benzin / maxCap,
    state.fuels.dizel / maxCap,
    state.fuels.lpg / maxCap
  );

  // 1. Pricing policy reaction
  if (state.pricingPolicy === 'economic') {
    reviews.push({
      id: 'rev_pricing_eco',
      author: 'Mert K.',
      stars: 5,
      text: 'Otoyoldaki en uygun akaryakıt fiyatları burada, depoyu düşünmeden fulledim.',
      tag: 'Fiyat',
    });
  } else if (state.pricingPolicy === 'premium') {
    const highQuality = state.upgrades.fuelQuality >= 3 || effectiveRating >= 4.2;
    reviews.push({
      id: 'rev_pricing_prem',
      author: 'Selin A.',
      stars: highQuality ? 4 : 3,
      text: highQuality
        ? 'Fiyatlar biraz yüksek ama yakıt katkısı ve saha hizmeti gerçekten üst seviye.'
        : 'Pompa fiyatları çevre istasyonlara göre yüksek, kalite katkısı artarsa daha iyi olur.',
      tag: 'Fiyat',
    });
  } else {
    reviews.push({
      id: 'rev_pricing_bal',
      author: 'Burak Y.',
      stars: effectiveRating >= 4.0 ? 5 : 4,
      text: 'Fiyatlar dengeli ve şeffaf, tabeladaki tarife ile pompa birebir tutuyor.',
      tag: 'Fiyat',
    });
  }

  // 2. Fuel stock & supply reaction
  if (minFuelRatio < 0.2) {
    reviews.push({
      id: 'rev_fuel_low',
      author: 'Kamil U.',
      stars: 2,
      text: 'Depolardan biri bitmek üzereydi, tanker zamanında yetişmese yolda kalacaktık.',
      tag: 'Yakıt Stoku',
    });
  } else if ((state.rearFacilities?.fuelSilo ?? 0) >= 1) {
    reviews.push({
      id: 'rev_fuel_silo',
      author: 'Hakan D.',
      stars: 5,
      text: 'Arka arazideki dev yakıt silosu sayesinde en yoğun saatte bile yakıt kesintisi yaşanmıyor.',
      tag: 'Yakıt',
    });
  } else {
    reviews.push({
      id: 'rev_fuel_ok',
      author: 'Emre T.',
      stars: 4,
      text: 'Benzin, dizel ve LPG sürekli dolu; ikmal sırası hızlı ilerliyor.',
      tag: 'Yakıt',
    });
  }

  // 3. Facilities (Cafe / Market / CarWash) reaction
  if (state.facilities.highwayCafe >= 1) {
    reviews.push({
      id: 'rev_cafe',
      author: 'Zeynep T.',
      stars: 5,
      text: 'Otoyol kafedeki taze kahve ve teras molası uzun yolculuğu çok keyifli hale getirdi.',
      tag: 'Kafe',
    });
  } else if (state.facilities.carWash >= 1) {
    reviews.push({
      id: 'rev_carwash',
      author: 'Onur S.',
      stars: 5,
      text: 'Köpüklü oto yıkama tüneli aracı pırıl pırıl çıkardı, tekrar uğrayacağım.',
      tag: 'Oto Yıkama',
    });
  } else if (state.facilities.market >= 1) {
    reviews.push({
      id: 'rev_market',
      author: 'Elif N.',
      stars: 4,
      text: '7/24 ekspres market çok düzenli, yol üstünde her ihtiyacımızı hızlıca aldık.',
      tag: 'Market',
    });
  } else {
    reviews.push({
      id: 'rev_no_shop',
      author: 'Deniz C.',
      stars: 3,
      text: 'Yakıt hizmeti temiz ama market veya kahve molası verecek bir alan açılırsa harika olur.',
      tag: 'Tesis',
    });
  }

  // 4. Parking & Rear facilities reaction
  if ((state.rearFacilities?.greenPark ?? 0) >= 1) {
    reviews.push({
      id: 'rev_greenpark',
      author: 'Ayşe G.',
      stars: 5,
      text: 'Arka alandaki yeşil park ve oturma bankları çocuklarla nefes almak için mükemmel olmuş.',
      tag: 'Yeşil Park',
    });
  } else if ((state.rearFacilities?.driverRest ?? 0) >= 1) {
    reviews.push({
      id: 'rev_driverrest',
      author: 'Mustafa B.',
      stars: 5,
      text: 'TIR şoförleri için dinlenme ve duş tesisi büyük nimet, her seferde burada mola veriyorum.',
      tag: 'Şoför Dinlenme',
    });
  } else if ((state.upgrades.parkingLot ?? 0) >= 1) {
    reviews.push({
      id: 'rev_parking',
      author: 'Cem P.',
      stars: (state.staff.valet ?? 0) >= 1 ? 5 : 4,
      text:
        (state.staff.valet ?? 0) >= 1
          ? 'Otopark alanı geniş ve vale ekibi aracımızı saniyeler içinde yönlendirdi.'
          : 'Ücretli otopark sayesinde istasyon içi sıkışmıyor, rahatça park edip mola verdik.',
      tag: 'Otopark',
    });
  } else {
    reviews.push({
      id: 'rev_no_parking',
      author: 'Serkan Ö.',
      stars: 3,
      text: 'Kısa mola için ayrı bir otopark alanı olsa saha çok daha ferah olur.',
      tag: 'Otopark',
    });
  }

  // 5. Office & Overall rating reaction
  const officeLvl = Math.max(1, Math.min(OFFICE_MAX_LEVEL, Math.floor(state.officeLevel ?? 1)));
  if (officeLvl >= 4) {
    reviews.push({
      id: 'rev_office_hq',
      author: 'Gökhan V.',
      stars: 5,
      text: 'Bölge merkezi kalitesinde işletiliyor; saha düzeni, aydınlatma ve ekip koordinasyonu kusursuz.',
      tag: 'Yönetim',
    });
  } else if (effectiveRating >= 4.4) {
    reviews.push({
      id: 'rev_rating_high',
      author: 'Nihan R.',
      stars: 5,
      text: 'Temizlik, güler yüzlü ekip ve hız açısından bölgenin açık ara en iyi istasyonu.',
      tag: 'Genel Puan',
    });
  } else if (effectiveRating < 2.8) {
    reviews.push({
      id: 'rev_rating_low',
      author: 'Tolga M.',
      stars: 2,
      text: 'Bekleme süreleri uzamış, bakım ve temizlik konusunda daha fazla özen gerekiyor.',
      tag: 'Genel Puan',
    });
  } else {
    reviews.push({
      id: 'rev_office_std',
      author: 'Derya L.',
      stars: 4,
      text: 'Yönetim ofisi ve saha ekibi düzenli çalışıyor; yeni tesislerle daha da büyüyeceğe benziyor.',
      tag: 'Hizmet',
    });
  }

  return reviews.slice(0, 5);
}

export interface TickEvents {
  marketChanged: FuelType[];
  weatherChanged: boolean;
  eventStarted: DynamicEventId | null;
  eventEnded: DynamicEventId | null;
  shouldAutoDispatchTanker: boolean;
  autoTankerTarget: FuelType | 'all';
  sampleRecorded: boolean;
  decisionSpawned: boolean;
  decisionExpired: boolean;
  contractExpired: boolean;
  priceWarStarted: boolean;
  priceWarEnded: boolean;
  campaignEnded: boolean;
  rivalPolicyChanged: boolean;
  staffBreakEnded: boolean;
  loanPaidOff: boolean;
  seasonChanged: SeasonId | null;
  dailyReportGenerated: DailyZReport | null;
  motelDawnCheckout: { guests: number; revenue: number } | null;
  autoSupplyOrder: SupplyId | 'all' | null;
  shiftSwapped: boolean;
}

export type EconomyTickResult = TickEvents;

export function stepEconomy(state: RuntimeGameState, dtSec: number, rng = Math.random): TickEvents {
  const out: TickEvents = {
    marketChanged: [],
    weatherChanged: false,
    eventStarted: null,
    eventEnded: null,
    shouldAutoDispatchTanker: false,
    autoTankerTarget: 'all',
    sampleRecorded: false,
    decisionSpawned: false,
    decisionExpired: false,
    contractExpired: false,
    priceWarStarted: false,
    priceWarEnded: false,
    campaignEnded: false,
    rivalPolicyChanged: false,
    staffBreakEnded: false,
    loanPaidOff: false,
    seasonChanged: null,
    dailyReportGenerated: null,
    motelDawnCheckout: null,
    autoSupplyOrder: null,
    shiftSwapped: false,
  };

  const simDt = Math.min(0.25, Math.max(0, dtSec)) * state.settings.gameSpeed;
  const god = isGodMode(state);
  const prevDayTimeHours = state.dayTimeHours;
  let didWrapDay = false;

  // Time of day & season progression (1 full 24h day = ~180 real seconds at 1x)
  if (state.settings.timeLock === 'day') {
    state.dayTimeHours = 13.0;
  } else if (state.settings.timeLock === 'night') {
    state.dayTimeHours = 22.5;
  } else {
    const prevSeason = getCurrentSeason(state).id;
    const nextHours = state.dayTimeHours + simDt * (24 / 180);
    if (nextHours >= 24) {
      state.dayCount = Math.max(0, Math.floor(state.dayCount ?? 0)) + Math.floor(nextHours / 24);
      state.dayTimeHours = nextHours % 24;
      didWrapDay = true;
      const nextSeason = getCurrentSeason(state).id;
      if (nextSeason !== prevSeason) {
        out.seasonChanged = nextSeason;
      }
    } else {
      state.dayTimeHours = nextHours;
    }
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
      const season=getCurrentSeason(state).id;
      const nextWeather = rng()<precipitation(season,state.dayTimeHours,state.activeWeather==='rain')?'rain':'sunny';
      state.weatherTimerSec = nextWeather==='rain' ? (season==='summer'?18:32)+rng()*24 : (season==='summer'?70:38)+rng()*42;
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

  // Daily Z-Report on midnight day wrap
  if (didWrapDay) {
    out.dailyReportGenerated = finalizeDailyZReport(state);
  }

  // God Mode keeps all 3 fuel tanks topped off and all 3 shop supply stocks at 100%
  if (god) {
    const cap = getMaxFuelCapacity(state);
    for (const ft of FUEL_TYPE_LIST) {
      state.fuels[ft] = cap;
    }
    if (!state.supplies) {
      state.supplies = createInitialSupplyState();
    }
    for (const sid of SUPPLY_IDS) {
      state.supplies[sid] = 100;
    }
  }

  // Motel dawn checkout once per morning when crossing 06:30
  const currentDay = Math.max(0, Math.floor(state.dayCount ?? 0));
  const crossedDawn =
    state.settings.timeLock === 'auto' &&
    state.dayTimeHours >= 6.5 &&
    (prevDayTimeHours < 6.5 || didWrapDay) &&
    (state.lastDawnCheckoutDay ?? -1) < currentDay;
  if (crossedDawn) {
    state.lastDawnCheckoutDay = currentDay;
    if ((state.motelGuestsCheckedIn ?? 0) > 0 && getMotelCapacity(state) > 0) {
      out.motelDawnCheckout = settleMotelDawnCheckouts(state);
    }
  }

  // Buff & overdrive timers
  if (state.contractBuffSec > 0) {
    state.contractBuffSec = Math.max(0, state.contractBuffSec - simDt);
  }
  if (state.overdriveTimerSec > 0) {
    state.overdriveTimerSec = Math.max(0, state.overdriveTimerSec - simDt);
  }

  // Passive income tick
  const passiveRate = getPassiveIncomePerSec(state);
  if (passiveRate > 0) {
    addCash(state, passiveRate * simDt);
  }

  // Combo & overdrive charge decay
  if (state.comboTimerSec > 0) {
    state.comboTimerSec -= dtSec;
    if (state.comboTimerSec <= 0) {
      state.comboTimerSec = 0;
      state.comboCount = 0;
    }
  }
  if (state.comboTimerSec <= 0 && state.overdriveTimerSec <= 0 && state.overdriveCharge > 0) {
    state.overdriveCharge = Math.max(0, state.overdriveCharge - 10 * Math.max(0, dtSec));
  }

  // 3-fuel market oscillation & sparkline history
  state.marketTimerSec -= simDt;
  if (state.marketTimerSec <= 0) {
    const rotateCount = rng() < 0.55 ? 2 : 1;
    const pool: FuelType[] = [...FUEL_TYPE_LIST];
    for (let i = 0; i < rotateCount && pool.length > 0; i++) {
      const idx = Math.floor(rng() * pool.length);
      const [ft] = pool.splice(idx, 1);
      state.marketTiers[ft] = rollNextFuelMarket(state.marketTiers[ft], rng);
      out.marketChanged.push(ft);
    }

    for (const ft of FUEL_TYPE_LIST) {
      const baseMult = FUEL_MARKET_TIERS[state.marketTiers[ft]].costMult;
      const jitter = (rng() * 2 - 1) * 0.06;
      const sample = Math.round(Math.min(1.44, Math.max(0.62, baseMult + jitter)) * 1000) / 1000;
      const hist = state.marketHistory[ft];
      hist.push(sample);
      while (hist.length > 16) {
        hist.shift();
      }
    }

    state.marketTimerSec = 24 + rng() * 12;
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
    if (!busyRoute(state)) state.nextEventCooldownSec -= simDt;
    if (state.nextEventCooldownSec <= 0 && !busyRoute(state)) {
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

  // Manager decisions
  if (state.pendingDecision) {
    state.pendingDecision.remainingSec -= simDt;
    if (state.pendingDecision.remainingSec <= 0) {
      state.pendingDecision = null;
      state.nextDecisionCooldownSec = 52 + rng() * 25;
      out.decisionExpired = true;
    }
  } else if (state.stats.carsServed >= 2 && !busyRoute(state)) {
    state.nextDecisionCooldownSec -= simDt;
    if (state.nextDecisionCooldownSec <= 0) {
      const spawned = maybeSpawnDecision(state, rng);
      if (spawned) {
        out.decisionSpawned = true;
      }
    }
  }

  // Suspend both the timer and progress while the route has control of staffing.
  if (state.activeContract && !busyRoute(state)) {
    state.activeContract.remainingSec -= simDt;
    if (state.activeContract.remainingSec <= 0) {
      state.activeContract = null;
      out.contractExpired = true;
    }
  }

  // Competitor station: ad budget, campaigns, rival policy, price war, and market share drift
  const adTier = AD_BUDGET_TIERS[Math.max(0, Math.min(AD_BUDGET_TIERS.length - 1, state.competitor.adBudgetLevel))];
  let adBoostActive = false;
  if (adTier.costPerSec > 0) {
    if (god) {
      adBoostActive = true;
    } else {
      const adCost = adTier.costPerSec * simDt;
      if (state.cash >= adCost) {
        state.cash = Math.max(0, state.cash - adCost);
        if (state.dailyTracker) {
          state.dailyTracker.expenseTotal += adCost;
        }
        adBoostActive = true;
      }
    }
  }

  let campaignShareGainPerMin = 0;
  let hasPriceWarCounter = false;
  if (state.competitor.activeCampaign) {
    campaignShareGainPerMin = state.competitor.activeCampaign.shareGainPerMin;
    hasPriceWarCounter = state.competitor.activeCampaign.id === 'price_war_counter';
    state.competitor.activeCampaign.remainingSec -= simDt;
    if (state.competitor.activeCampaign.remainingSec <= 0) {
      state.competitor.activeCampaign = null;
      out.campaignEnded = true;
    }
  }

  if (state.competitor.priceWarActive) {
    state.competitor.priceWarRemainingSec -= simDt;
    if (state.competitor.priceWarRemainingSec <= 0) {
      state.competitor.priceWarActive = false;
      state.competitor.priceWarRemainingSec = 0;
      out.priceWarEnded = true;
    }
  }

  state.competitor.rivalTimerSec -= simDt;
  if (state.competitor.rivalTimerSec <= 0) {
    const policies: PricingPolicy[] = ['economic', 'balanced', 'premium'];
    const nextPolicy = policies[Math.min(policies.length - 1, Math.floor(rng() * policies.length))];
    if (nextPolicy !== state.competitor.rivalPolicy) {
      state.competitor.rivalPolicy = nextPolicy;
      out.rivalPolicyChanged = true;
    }

    const canStartWar = !state.competitor.priceWarActive && state.stats.carsServed >= 3;
    const warChance = state.competitor.marketShare >= 54 ? 0.42 : 0.18;
    if (canStartWar && rng() < warChance) {
      state.competitor.priceWarActive = true;
      state.competitor.priceWarRemainingSec = 45;
      state.competitor.rivalPolicy = 'economic';
      out.priceWarStarted = true;
    }

    state.competitor.rivalTimerSec = 45 + rng() * 35;
  }

  const policyRank = (p: PricingPolicy): number => (p === 'economic' ? 0 : p === 'balanced' ? 1 : 2);
  const priceAdvantagePerMin = (policyRank(state.competitor.rivalPolicy) - policyRank(state.pricingPolicy)) * 2.2;
  let facilityPricingStarDrift = 0;
  for (const fid of FACILITY_ID_LIST) {
    if ((state.facilities[fid] ?? 0) >= 1) {
      const tier = state.facilityPricing?.[fid] ?? 'normal';
      const starMult = (FACILITY_PRICE_POLICIES[tier] ?? FACILITY_PRICE_POLICIES.normal).starMult;
      facilityPricingStarDrift += (starMult - 1) * 0.6;
    }
  }
  const starDriftPerMin = (getEffectiveStarRating(state) - 3.2) * 1.4 + facilityPricingStarDrift;
  const adSharePerMin = adBoostActive ? adTier.shareGainPerMin : 0;
  const loyaltyMods = getLoyaltyModifiers(state);
  const loyaltySharePerMin = loyaltyMods.tier * 0.55;

  let priceWarDragPerMin = 0;
  if (state.competitor.priceWarActive) {
    const baseDrag = 5.2 * (1 - loyaltyMods.priceWarShield);
    const policyFactor = state.pricingPolicy === 'economic' ? 0.45 : state.pricingPolicy === 'balanced' ? 0.85 : 1.15;
    const counterFactor = hasPriceWarCounter ? 0.2 : 1.0;
    priceWarDragPerMin = baseDrag * policyFactor * counterFactor;
  }

  const netSharePerMin =
    priceAdvantagePerMin +
    starDriftPerMin +
    adSharePerMin +
    campaignShareGainPerMin +
    loyaltySharePerMin -
    priceWarDragPerMin;
  adjustMarketShare(state, (netSharePerMin * simDt) / 60);

  // Staff break recovery & shift fatigue
  if (state.staffOps.restingSec > 0) {
    state.staffOps.restingSec = Math.max(0, state.staffOps.restingSec - simDt);
    state.staffOps.fatigue = Math.max(0, state.staffOps.fatigue - 9.0 * simDt);
    if (state.staffOps.restingSec <= 0) {
      out.staffBreakEnded = true;
    }
  } else {
    const activeStaffCount =
      state.staff.attendant +
      state.staff.cashier +
      state.staff.manager +
      state.staff.technician +
      state.staff.security +
      state.staff.detailer +
      state.staff.barista +
      (state.staff.valet ?? 0) +
      (state.staff.warehouseClerk ?? 0);
    if (activeStaffCount > 0) {
      const shiftDef = SHIFT_MODES[state.staffOps.shiftMode] ?? SHIFT_MODES.standard;
      const totalTraining = STAFF_ID_LIST.reduce(
        (acc, id) => acc + (state.staffOps.training[id] ?? 0),
        0
      );
      const avgTraining = totalTraining / STAFF_ID_LIST.length;
      const trainingDamp = Math.max(0.55, 1 - avgTraining * 0.14);
      state.staffOps.fatigue = Math.min(
        100,
        state.staffOps.fatigue + shiftDef.fatiguePerSec * trainingDamp * simDt
      );
    }
  }
  if (!god && state.cash > 0) {
    const wage = Math.min(state.cash, payroll(state) * simDt / 180);
    state.dailyTracker.payroll = (state.dailyTracker.payroll ?? 0) + wage;
    spendCash(state, wage);
  }

  // Named staff roster energy, rest, and shift swap updates
  const rosterStep = stepStaffRoster(state, simDt);
  out.shiftSwapped = rosterStep.shiftSwapped;

  // Active investment loan smooth deduction
  if (!god && state.loan?.active && state.loan.remaining > 0) {
    const due = Math.min(state.loan.remaining, (state.loan.paymentPerMin / 60) * simDt);
    const pay = Math.min(state.cash, due);
    if (pay > 0) {
      state.cash = Math.max(0, state.cash - pay);
      state.loan.remaining = Math.max(0, state.loan.remaining - pay);
      if (state.dailyTracker) {
        state.dailyTracker.expenseTotal += pay;
      }
    }
    if (state.loan.remaining <= 0.5) {
      state.loan = createInitialLoanState();
      out.loanPaidOff = true;
    }
  }

  if (!god) trackDemand(state, simDt);
  // Auto-tanker check across all 3 fuel tanks
  if (state.upgrades.autoTanker > 0 && !state.tankerActive) {
    const maxCap = Math.max(1, getMaxFuelCapacity(state));
    const anyLow = FUEL_TYPE_LIST.some((ft) => state.fuels[ft] < Math.max(maxCap * 0.28,
      Math.min(maxCap * 0.8, (state.fuelRates?.[ft] ?? 0) * 20 * stockBuffer(state))));
    if (anyLow) {
      const target = getUrgentTankTarget(state);
      const quote = getTankerRefillQuote(state, target);
      if (quote.affordableLiters > 0) {
        out.shouldAutoDispatchTanker = true;
        out.autoTankerTarget = target;
      }
    }
  }

  // Auto-supply check via warehouseClerk
  out.autoSupplyOrder = shouldAutoOrderSupply(state);

  return out;
}

export function recordIncomeSecondSample(state: RuntimeGameState): void {
  const val = Math.round(state.recentRevenueBucket * 10) / 10;
  state.recentRevenueBucket = 0;
  state.stats.incomeHistory.push(val);
  if (state.stats.incomeHistory.length > 60) {
    state.stats.incomeHistory.shift();
  }
  const tail = state.stats.incomeHistory.slice(-5);
  const avg = tail.reduce((acc, n) => acc + n, 0) / Math.max(1, tail.length);
  const passive = getPassiveIncomePerSec(state);
  state.currentIncomePerSec = Math.max(passive, Math.round(avg * 10) / 10);
}

export function computeOfflineEarnings(state: RuntimeGameState, awaySec: number): number {
  if (awaySec < 30) return 0;
  if (!Number.isFinite(awaySec) || isGodMode(state)) return 0;
  const seconds = Math.min(awaySec, 7200);
  const finance = getFinanceSummary(state);
  const wholesale = getFuelUnitWholesaleCost(state, 'benzin');
  const sale = Math.max(1, getFuelRetailPrice(state, 'benzin'));
  const fuelCost = finance.fuelIncomePerMin * Math.min(1, wholesale / sale);
  const netRate = Math.max(0, (finance.netProfitPerMin - Math.max(0,fuelCost-finance.fuelCostPerMin)) / 60);
  const stationRate = getPassiveIncomePerSec(state) + state.upgrades.pumps * 4 * getBranchMultiplier(state);
  const efficiency = Math.min(0.3, 0.18 + state.staff.manager * getRosterRoleSpeedMultiplier(state, 'manager') * 0.03);
  return Math.round(Math.min(netRate, stationRate) * seconds * efficiency);
}

function escapeCsvCell(value: string | number): string {
  const text = String(value);
  if (text.includes(',') || text.includes('"') || text.includes('\n')) {
    return `"${text.replaceAll('"', '""')}"`;
  }
  return text;
}

export function buildStatsExportJson(state: RuntimeGameState): string {
  const loyaltyDef =
    LOYALTY_TIERS[Math.max(0, Math.min(LOYALTY_TIERS.length - 1, Math.floor(state.loyalty.tier)))];
  const shiftDef = SHIFT_MODES[state.staffOps.shiftMode] ?? SHIFT_MODES.standard;
  const expansionDef = getStationExpansionDef(state.stationExpansion);
  const payload = {
    exportedAt: new Date().toISOString(),
    stationName: state.stationName,
    stationExpansion: expansionDef.tier,
    stationExpansionName: expansionDef.name,
    cash: Math.round(state.cash),
    totalEarned: Math.round(state.stats.totalEarned),
    starRating: state.starRating,
    marketShare: state.competitor.marketShare,
    rivalName: state.competitor.name,
    loyaltyTier: loyaltyDef.label,
    loyaltyMembers: state.loyalty.members,
    loyaltyPointsIssued: state.loyalty.pointsIssued,
    shiftMode: shiftDef.label,
    staffFatigue: Math.round(state.staffOps.fatigue),
    staffEfficiency: getStaffEfficiencyMultiplier(state),
    carsServed: state.stats.carsServed,
    vipServed: state.stats.vipServed,
    specialServed: state.stats.specialServed,
    influencersServed: state.stats.influencersServed,
    emergencyServed: state.stats.emergencyServed,
    litersSold: Math.round(state.stats.litersSold),
    evCharged: state.stats.evCharged,
    carsWashed: state.stats.carsWashed,
    tiresServiced: state.stats.tiresServiced,
    contractsCompleted: state.stats.contractsCompleted,
    decisionsMade: state.stats.decisionsMade,
    playTimeSec: Math.round(state.stats.playTimeSec),
  };
  return JSON.stringify(payload, null, 2);
}

export function buildStatsExportCsv(state: RuntimeGameState): string {
  const loyaltyDef =
    LOYALTY_TIERS[Math.max(0, Math.min(LOYALTY_TIERS.length - 1, Math.floor(state.loyalty.tier)))];
  const expansionDef = getStationExpansionDef(state.stationExpansion);
  const rows: Array<[string, string | number]> = [
    ['Metrik', 'Değer'],
    ['İstasyon Adı', state.stationName],
    ['İstasyon Seviyesi', `${expansionDef.shortLabel} — ${expansionDef.name}`],
    ['Nakit (₺)', Math.round(state.cash)],
    ['Toplam Ciro (₺)', Math.round(state.stats.totalEarned)],
    ['Yıldız Puanı', state.starRating.toFixed(2)],
    ['Pazar Payı (%)', state.competitor.marketShare.toFixed(1)],
    ['Sadakat Seviyesi', loyaltyDef.label],
    ['Sadakat Üyesi', state.loyalty.members],
    ['Toplam Hizmet Verilen Araç', state.stats.carsServed],
    ['VIP Araç', state.stats.vipServed],
    ['Özel Müşteri', state.stats.specialServed],
    ['Fenomen Ziyareti', state.stats.influencersServed],
    ['Acil Durum Aracı', state.stats.emergencyServed],
    ['Satılan Yakıt (L)', Math.round(state.stats.litersSold)],
    ['EV Şarj', state.stats.evCharged],
    ['Oto Yıkama', state.stats.carsWashed],
    ['Lastik & Bakım', state.stats.tiresServiced],
    ['Tamamlanan Filo Kontratı', state.stats.contractsCompleted],
    ['Oynama Süresi (sn)', Math.round(state.stats.playTimeSec)],
  ];
  return rows.map(([k, v]) => `${escapeCsvCell(k)},${escapeCsvCell(v)}`).join('\n');
}

export function buildStatsSummaryText(state: RuntimeGameState): string {
  const loyaltyDef =
    LOYALTY_TIERS[Math.max(0, Math.min(LOYALTY_TIERS.length - 1, Math.floor(state.loyalty.tier)))];
  const expansionDef = getStationExpansionDef(state.stationExpansion);
  return [
    `Petrol Ofisi Tycoon — ${state.stationName}`,
    `İstasyon Seviyesi: ${expansionDef.shortLabel} (${expansionDef.name})`,
    `Nakit: ${formatTL(state.cash)} | Toplam Ciro: ${formatTL(state.stats.totalEarned)}`,
    `Hizmet Verilen Araç: ${state.stats.carsServed} (Özel: ${state.stats.specialServed}, Acil: ${state.stats.emergencyServed})`,
    `Pazar Payı: %${state.competitor.marketShare.toFixed(1)} | Yıldız Puanı: ${state.starRating.toFixed(2)}/5,00`,
    `Sadakat Programı: ${loyaltyDef.label} (${state.loyalty.members} üye)`,
    `Satılan Yakıt: ${formatLiters(state.stats.litersSold)} | Oynama Süresi: ${formatDuration(state.stats.playTimeSec)}`,
  ].join('\n');
}
