import { normalizeCenter } from "./serviceOrders";
import { normalizeArchitecture } from "./architecture";
import { galleryIds, normalizeGallery } from "./vehicleGallery";
import { normalizeLayout } from '../game/three/layout';
import { normalizeRegulars } from '../game/three/regulars.js';
import { normalizeRareLooks } from '../game/three/rareLooks.js';
import {
  ACHIEVEMENTS,
  AD_BUDGET_TIERS,
  BRAND_COLOR_IDS,
  CAMPAIGN_DEFS,
  CORPORATE_FLEET_OFFER_IDS,
  DAILY_HISTORY_MAX_DAYS,
  DECORATION_IDS,
  DECOR_SLOT_IDS,
  FACILITY_ID_LIST,
  FACILITY_SUB_UPGRADE_IDS,
  FESTIVAL_THEME_IDS,
  FLAG_STYLE_IDS,
  FUEL_MARKET_TIERS,
  FUEL_TYPE_LIST,
  HOSPITALITY_FACILITY_DEFS,
  HOSPITALITY_FACILITY_IDS,
  LOAN_OFFERS,
  LOYALTY_TIERS,
  OFFICE_MAX_LEVEL,
  REAR_FACILITY_IDS,
  SAVE_VERSION,
  STAFF_ID_LIST,
  STAFF_TRAINING_MAX_LEVEL,
  SUPPLY_IDS,
  TRUCK_PARK_MAX_LEVEL,
  VEHICLE_CATALOG_IDS,
  buildSyncedStaffRoster,
  createInitialCompetitorState,
  createInitialCorporateSlaState,
  createInitialFacilityPricing,
  createInitialFacilityStats,
  createInitialFacilitySubUpgrades,
  createInitialHospitalityState,
  createInitialInvestments,
  createInitialLoanState,
  createInitialLoyaltyState,
  createInitialRearFacilities,
  createInitialSaveData,
  createInitialStaffOpsState,
  createInitialSupplyState,
  createInitialTruckParkState,
  createInitialVehicleCatalog,
  createSeededMarketHistory,
  normalizeDailyTracker,
} from './config';
import type {
  ActiveCampaignState,
  BrandColorId,
  CampaignId,
  CompetitorState,
  CorporateFleetContract,
  CorporateFleetOfferId,
  CorporateSlaSettlement,
  CorporateSlaState,
  DailyZReport,
  DecorSlotId,
  DecorationId,
  FacilityId,
  FacilityPriceTier,
  FacilityStatRecord,
  FacilitySubUpgradeId,
  FestivalThemeId,
  FlagStyle,
  FleetContractState,
  FpsMode,
  FontSizeMode,
  FuelMarketTier,
  FuelType,
  HospitalityFacilityId,
  InvestmentId,
  LoanState,
  LoyaltyState,
  NightLightTone,
  PricingPolicy,
  RearFacilityId,
  RuntimeGameState,
  SaveDataV2,
  SaveDataV3,
  SaveDataV4,
  SaveDataV5,
  SaveDataV6,
  ShiftMode,
  StaffId,
  StaffMember,
  StaffOpsState,
  StationExpansionTier,
  SupplyState,
  ThemeMode,
  TruckParkState,
  VehicleCatalogEntry,
  VehicleCatalogId,
  VehicleKind,
} from './types';

export const SAVE_PRIMARY_KEY = 'petrol_ofisi_tycoon_save_v6';
export const SAVE_BACKUP_KEY = 'petrol_ofisi_tycoon_save_v6_bak';
export const SAVE_TEMP_KEY = 'petrol_ofisi_tycoon_save_v6_tmp';
export const LEGACY_V5_PRIMARY_KEY = 'petrol_ofisi_tycoon_save_v5';
export const LEGACY_V5_BACKUP_KEY = 'petrol_ofisi_tycoon_save_v5_bak';
export const LEGACY_V4_PRIMARY_KEY = 'petrol_ofisi_tycoon_save_v4';
export const LEGACY_V4_BACKUP_KEY = 'petrol_ofisi_tycoon_save_v4_bak';
export const LEGACY_V3_PRIMARY_KEY = 'petrol_ofisi_tycoon_save_v3';
export const LEGACY_V3_BACKUP_KEY = 'petrol_ofisi_tycoon_save_v3_bak';
export const LEGACY_V2_PRIMARY_KEY = 'petrol_ofisi_tycoon_save_v2';
export const LEGACY_V2_BACKUP_KEY = 'petrol_ofisi_tycoon_save_v2_bak';
export const LEGACY_V1_PRIMARY_KEY = 'petrol_ofisi_tycoon_save_v1';
export const LEGACY_V1_BACKUP_KEY = 'petrol_ofisi_tycoon_save_v1_bak';
export const SAVE_CODE_PREFIX = 'POT6:';
export const LEGACY_V5_SAVE_CODE_PREFIX = 'POT5:';
export const LEGACY_V4_SAVE_CODE_PREFIX = 'POT4:';
export const LEGACY_V3_SAVE_CODE_PREFIX = 'POT3:';
export const LEGACY_SAVE_CODE_PREFIX = 'POT2:';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

// Keep the existing 3D namespace for all save, backup and reset operations.
function activeSaveStorage(): StorageLike {
  const storage = window.localStorage;

  return {
    getItem: key => storage.getItem('3d:' + key),
    setItem: (key, value) => storage.setItem('3d:' + key, value),
    removeItem: key => storage.removeItem('3d:' + key),
  };
}

interface SaveEnvelope {
  checksum: string;
  payload: Record<string, unknown>;
}

export interface LoadSaveResult {
  data: SaveDataV6;
  found: boolean;
  recoveredFromBackup: boolean;
  migratedFromV1: boolean;
  migratedFromLegacy: boolean;
  refusedNewerVersion: boolean;
}

type MigrationFn = (d: Record<string, unknown>) => Record<string, unknown>;

function fnv1aHash(str: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function clampFinite(val: unknown, fallback: number, min = 0, max = Number.MAX_SAFE_INTEGER): number {
  if (val === null || val === undefined || typeof val === 'boolean') return fallback;
  if (typeof val === 'string') {
    if (val.trim().length === 0) return fallback;
  } else if (typeof val !== 'number') {
    return fallback;
  }
  const num = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

function clampInt(val: unknown, fallback: number, min: number, max: number): number {
  return Math.floor(clampFinite(val, fallback, min, max));
}

function normalizeMarketTier(val: unknown, fallback: FuelMarketTier): FuelMarketTier {
  if (val === 'cheap' || val === 'normal' || val === 'expensive') return val;
  return fallback;
}

function normalizePricingPolicy(val: unknown, fallback: PricingPolicy = 'balanced'): PricingPolicy {
  if (val === 'economic' || val === 'balanced' || val === 'premium') return val;
  return fallback;
}

function normalizeThemeMode(val: unknown): ThemeMode {
  if (val === 'dark' || val === 'system' || val === 'light') return val;
  return 'light';
}

function normalizeFontSize(val: unknown): FontSizeMode {
  return val === 'large' ? 'large' : 'normal';
}

function normalizeFpsMode(val: unknown): FpsMode {
  if (val === '60' || val === '120' || val === 'auto') return val;
  return 'auto';
}

function normalizeNightLightTone(val: unknown): NightLightTone {
  return val === 'cool' ? 'cool' : 'warm';
}

function normalizeFlagStyle(val: unknown): FlagStyle {
  if (typeof val === 'string' && FLAG_STYLE_IDS.includes(val as FlagStyle)) {
    return val as FlagStyle;
  }
  return 'classic';
}

function normalizeFestivalTheme(val: unknown): FestivalThemeId {
  if (typeof val === 'string' && FESTIVAL_THEME_IDS.includes(val as FestivalThemeId)) {
    return val as FestivalThemeId;
  }
  return 'auto';
}

function normalizeDecorations(raw: unknown): Partial<Record<DecorSlotId, DecorationId>> {
  const r = asRecord(raw);
  const out: Partial<Record<DecorSlotId, DecorationId>> = {};
  for (const slotId of DECOR_SLOT_IDS) {
    const val = r[slotId];
    if (typeof val === 'string' && DECORATION_IDS.includes(val as DecorationId)) {
      out[slotId] = val as DecorationId;
    }
  }
  return out;
}

function normalizeOwnedDecorations(
  raw: unknown,
  placed: Partial<Record<DecorSlotId, DecorationId>>
): DecorationId[] {
  const valid = Array.isArray(raw)
    ? raw.filter(
        (d): d is DecorationId => typeof d === 'string' && DECORATION_IDS.includes(d as DecorationId)
      )
    : [];
  const fromPlaced = Object.values(placed).filter((v): v is DecorationId => Boolean(v));
  return Array.from(new Set<DecorationId>([...valid, ...fromPlaced]));
}

function normalizeShiftMode(val: unknown): ShiftMode {
  if (val === 'extended' || val === 'double' || val === 'standard') return val;
  return 'standard';
}

function normalizeUnlockedBrandColors(raw: unknown): BrandColorId[] {
  const valid = Array.isArray(raw)
    ? raw.filter((c): c is BrandColorId => typeof c === 'string' && BRAND_COLOR_IDS.includes(c as BrandColorId))
    : [];
  return Array.from(new Set<BrandColorId>(['crimson', ...valid]));
}

function normalizeBrandColor(raw: unknown, unlocked: BrandColorId[]): BrandColorId {
  if (typeof raw === 'string' && unlocked.includes(raw as BrandColorId)) {
    return raw as BrandColorId;
  }
  return 'crimson';
}

function normalizeCampaignId(val: unknown): CampaignId | null {
  if (
    val === 'weekend_discount' ||
    val === 'night_drivers' ||
    val === 'local_radio' ||
    val === 'price_war_counter'
  ) {
    return val;
  }
  return null;
}

function normalizeActiveCampaign(raw: unknown): ActiveCampaignState | null {
  if (!raw || typeof raw !== 'object') return null;
  const c = raw as Record<string, unknown>;
  const id = normalizeCampaignId(c.id);
  if (!id) return null;
  const def = CAMPAIGN_DEFS[id];
  const durationSec = clampFinite(c.durationSec, def.durationSec, 5, 600);
  const remainingSec = clampFinite(c.remainingSec, durationSec, 0, durationSec);
  if (remainingSec <= 0) return null;
  return {
    id,
    title: typeof c.title === 'string' && c.title.trim().length > 0 ? c.title.slice(0, 64) : def.title,
    remainingSec,
    durationSec,
    discountMult: clampFinite(c.discountMult, def.discountMult, 0.5, 1.5),
    trafficMult: clampFinite(c.trafficMult, def.trafficMult, 0.5, 3.0),
    shareGainPerMin: clampFinite(c.shareGainPerMin, def.shareGainPerMin, 0, 30),
  };
}

function normalizeCompetitor(raw: unknown): CompetitorState {
  const defaults = createInitialCompetitorState();
  const r = asRecord(raw);
  const priceWarActive = Boolean(r.priceWarActive);
  const priceWarRemainingSec = priceWarActive ? clampFinite(r.priceWarRemainingSec, 30, 0, 180) : 0;
  return {
    name:
      typeof r.name === 'string' && r.name.trim().length > 0
        ? r.name.trim().slice(0, 32)
        : defaults.name,
    marketShare: Math.round(clampFinite(r.marketShare, defaults.marketShare, 15, 92) * 100) / 100,
    rivalPolicy: normalizePricingPolicy(r.rivalPolicy, defaults.rivalPolicy),
    rivalTimerSec: clampFinite(r.rivalTimerSec, defaults.rivalTimerSec, 1, 180),
    priceWarActive: priceWarActive && priceWarRemainingSec > 0,
    priceWarRemainingSec,
    adBudgetLevel: clampInt(r.adBudgetLevel, defaults.adBudgetLevel, 0, AD_BUDGET_TIERS.length - 1),
    activeCampaign: normalizeActiveCampaign(r.activeCampaign),
  };
}

function normalizeLoyalty(raw: unknown): LoyaltyState {
  const defaults = createInitialLoyaltyState();
  const r = asRecord(raw);
  return {
    tier: clampInt(r.tier, defaults.tier, 0, LOYALTY_TIERS.length - 1),
    members: clampInt(r.members, defaults.members, 0, 999_999),
    pointsIssued: clampInt(r.pointsIssued, defaults.pointsIssued, 0, 999_999_999),
  };
}

function normalizeStaffOps(raw: unknown): StaffOpsState {
  const r = asRecord(raw);
  const tr = asRecord(r.training);
  return {
    shiftMode: normalizeShiftMode(r.shiftMode),
    fatigue: 0,
    restingSec: 0,
    training: {
      attendant: clampInt(tr.attendant, 0, 0, STAFF_TRAINING_MAX_LEVEL),
      cashier: clampInt(tr.cashier, 0, 0, STAFF_TRAINING_MAX_LEVEL),
      ledSign: clampInt(tr.ledSign, 0, 0, STAFF_TRAINING_MAX_LEVEL),
      manager: clampInt(tr.manager, 0, 0, STAFF_TRAINING_MAX_LEVEL),
      technician: clampInt(tr.technician, 0, 0, STAFF_TRAINING_MAX_LEVEL),
      security: clampInt(tr.security, 0, 0, STAFF_TRAINING_MAX_LEVEL),
      detailer: clampInt(tr.detailer, 0, 0, STAFF_TRAINING_MAX_LEVEL),
      barista: clampInt(tr.barista, 0, 0, STAFF_TRAINING_MAX_LEVEL),
      valet: clampInt(tr.valet, 0, 0, STAFF_TRAINING_MAX_LEVEL),
      warehouseClerk: clampInt(tr.warehouseClerk, 0, 0, STAFF_TRAINING_MAX_LEVEL),
    },
  };
}

function normalizeInvestments(raw: unknown): Record<InvestmentId, number> {
  const inv = asRecord(raw);
  return {
    dualSideFueling: clampInt(inv.dualSideFueling, 0, 0, 1),
    heavyTruckBay: clampInt(inv.heavyTruckBay, 0, 0, 1),
    smartAutomation: clampInt(inv.smartAutomation, 0, 0, 5),
    vipLounge: clampInt(inv.vipLounge, 0, 0, 4),
    megaReserve: clampInt(inv.megaReserve, 0, 0, 4),
    solarFarm: clampInt(inv.solarFarm, 0, 0, 4),
    corporateFleet: clampInt(inv.corporateFleet, 0, 0, 3),
    prestigeCanopy: clampInt(inv.prestigeCanopy, 0, 0, 3),
  };
}

function normalizeFacilityPriceTier(val: unknown): FacilityPriceTier {
  if (val === 'budget' || val === 'normal' || val === 'premium') return val;
  return 'normal';
}

function normalizeFacilitySubUpgrades(raw: unknown): Record<FacilitySubUpgradeId, number> {
  const r = asRecord(raw);
  const out = createInitialFacilitySubUpgrades();
  for (const id of FACILITY_SUB_UPGRADE_IDS) {
    out[id] = clampInt(r[id], 0, 0, 3);
  }
  return out;
}

function normalizeFacilityPricing(raw: unknown): Record<FacilityId, FacilityPriceTier> {
  const r = asRecord(raw);
  const out = createInitialFacilityPricing();
  for (const id of FACILITY_ID_LIST) {
    out[id] = normalizeFacilityPriceTier(r[id]);
  }
  return out;
}

function normalizeFacilityStats(raw: unknown): Record<FacilityId, FacilityStatRecord> {
  const r = asRecord(raw);
  const out = createInitialFacilityStats();
  for (const id of FACILITY_ID_LIST) {
    const entry = asRecord(r[id]);
    out[id] = {
      revenue: Math.round(clampFinite(entry.revenue, 0, 0) * 100) / 100,
      customers: clampInt(entry.customers, 0, 0, 1e9),
      combos: clampInt(entry.combos, 0, 0, 1e9),
    };
  }
  return out;
}

function normalizeRearFacilities(raw: unknown): Record<RearFacilityId, number> {
  const r = asRecord(raw);
  const out = createInitialRearFacilities();
  for (const id of REAR_FACILITY_IDS) {
    out[id] = clampInt(r[id], 0, 0, 5);
  }
  return out;
}

function normalizeHospitality(raw: unknown): Record<HospitalityFacilityId, number> {
  const r = asRecord(raw);
  const out = createInitialHospitalityState();
  for (const id of HOSPITALITY_FACILITY_IDS) {
    out[id] = clampInt(r[id], 0, 0, HOSPITALITY_FACILITY_DEFS[id].maxLevel);
  }
  return out;
}

function normalizeSupplies(raw: unknown): SupplyState {
  const r = asRecord(raw);
  const out = createInitialSupplyState();
  for (const id of SUPPLY_IDS) {
    out[id] = Math.round(clampFinite(r[id], 100, 0, 100) * 100) / 100;
  }
  return out;
}

function normalizeStaffRoster(
  raw: unknown,
  staffCounts: Record<StaffId, number>,
  dayTimeHours: number
): StaffMember[] {
  const parsed: StaffMember[] = [];
  const seenIds = new Set<string>();
  if (Array.isArray(raw)) {
    for (const item of raw.slice(0, 80)) {
      if (!item || typeof item !== 'object') continue;
      const m = item as Record<string, unknown>;
      const role = typeof m.role === 'string' && STAFF_ID_LIST.includes(m.role as StaffId)
        ? (m.role as StaffId)
        : null;
      if (!role || typeof m.id !== 'string' || !m.id.trim()) continue;
      const id = m.id.trim().slice(0, 48);
      if (seenIds.has(id)) continue;
      seenIds.add(id);
      const member: StaffMember = {
        id,
        role,
        name:
          typeof m.name === 'string' && m.name.trim().length > 0
            ? m.name.trim().slice(0, 32)
            : 'Personel',
        level: clampInt(m.level, 1, 1, 5),
        xp: Math.round(clampFinite(m.xp, 0, 0, 100) * 100) / 100,
        status: m.status === 'swap'
            ? 'swap'
            : 'working',
        shift: m.shift === 'night' ? 'night' : 'day',
      };

      parsed.push(member);
    }
  }
  return buildSyncedStaffRoster(staffCounts, parsed, dayTimeHours);
}

function normalizeVehicleCatalog(raw: unknown): Record<VehicleCatalogId, VehicleCatalogEntry> {
  const r = asRecord(raw);
  const out = createInitialVehicleCatalog();
  for (const id of VEHICLE_CATALOG_IDS) {
    const rec = asRecord(r[id]);
    out[id] = {
      unlocked: Boolean(rec.unlocked),
      count: clampInt(rec.count, 0, 0, 1e9),
      firstSeenDay: clampInt(rec.firstSeenDay, -1, -1, 1e9),
    };
  }
  return out;
}

function normalizeDailyZReport(raw: unknown): DailyZReport | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const dayNumber = clampInt(r.dayNumber, 0, 0, 1e9);
  if (dayNumber <= 0) return null;
  const revenueTotal = Math.round(clampFinite(r.revenueTotal, 0, 0, 1e12));
  const expenseTotal = Math.round(clampFinite(r.expenseTotal, 0, 0, 1e12));
  const optNonNeg = (val: unknown): number | undefined =>
    val === undefined || val === null ? undefined : Math.round(clampFinite(val, 0, 0, 1e12));
  const report: DailyZReport = {
    dayNumber,
    carsServed: clampInt(r.carsServed, 0, 0, 1e9),
    evCharged: clampInt(r.evCharged, 0, 0, 1e9),
    litersSold: Math.round(clampFinite(r.litersSold, 0, 0, 1e9)),
    motelCheckouts: clampInt(r.motelCheckouts, 0, 0, 1e9),
    topFacilityName:
      typeof r.topFacilityName === 'string' && r.topFacilityName.trim().length > 0
        ? r.topFacilityName.trim().slice(0, 64)
        : 'Akaryakıt Pompaları',
    topFacilityRevenue: Math.round(clampFinite(r.topFacilityRevenue, 0, 0, 1e12)),
    highestTip: Math.round(clampFinite(r.highestTip, 0, 0, 1e9)),
    revenueTotal,
    expenseTotal,
    netProfit: Math.round(clampFinite(r.netProfit, revenueTotal - expenseTotal, -1e12, 1e12)),
    newVehiclesUnlocked: clampInt(r.newVehiclesUnlocked, 0, 0, galleryIds.length),
  };
  const optionalKeys = [
    'fuelRevenue',
    'marketRevenue',
    'cafeRevenue',
    'vehicleServiceRevenue',
    'otherRevenue',
    'staffSalaryExpense',
    'shiftPremiumExpense',
    'staffHireExpense',
    'staffUpgradeExpense',
    'adExpense',
    'loanExpense',
    'otherOperatingExpense',
    'truckParkTrucks',
    'truckParkRevenue',
  ] as const;
  for (const key of optionalKeys) {
    const val = optNonNeg(r[key]);
    if (val !== undefined) {
      report[key] = val;
    }
  }
  const sla = normalizeCorporateSlaSettlement(r.corporateSla);
  if (sla) {
    report.corporateSla = sla;
  }
  return report;
}

function normalizeTruckPark(raw: unknown): TruckParkState {
  const base = createInitialTruckParkState();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Record<string, unknown>;
  return {
    level: clampInt(r.level, 0, 0, TRUCK_PARK_MAX_LEVEL),
    totalRested: clampInt(r.totalRested, 0, 0, 1e9),
    comboCompleted: clampInt(r.comboCompleted, 0, 0, 1e9),
    todayTrucks: clampInt(r.todayTrucks, 0, 0, 1e6),
    todayRevenue: Math.round(clampFinite(r.todayRevenue, 0, 0, 1e12)),
    overnightActive: 0,
  };
}

function normalizeCorporateSlaSettlement(raw: unknown): CorporateSlaSettlement | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const dayNumber = clampInt(r.dayNumber, 0, 0, 1e9);
  if (dayNumber <= 0) return null;
  return {
    dayNumber,
    partnerName:
      typeof r.partnerName === 'string' && r.partnerName.trim().length > 0
        ? r.partnerName.trim().slice(0, 64)
        : 'Kurumsal Filo',
    passed: Boolean(r.passed),
    served: clampInt(r.served, 0, 0, 1e6),
    quota: clampInt(r.quota, 1, 1, 1e6),
    outageSec: Math.round(clampFinite(r.outageSec, 0, 0, 1e6)),
    cashDelta: Math.round(clampFinite(r.cashDelta, 0, -1e12, 1e12)),
    completedAll: Boolean(r.completedAll),
    terminated: Boolean(r.terminated),
  };
}

function normalizeCorporateSla(raw: unknown): CorporateSlaState {
  const base = createInitialCorporateSlaState();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Record<string, unknown>;
  const rawActive = r.active && typeof r.active === 'object' ? (r.active as Record<string, unknown>) : null;
  let active: CorporateFleetContract | null = null;
  if (
    rawActive &&
    typeof rawActive.offerId === 'string' &&
    CORPORATE_FLEET_OFFER_IDS.includes(rawActive.offerId as CorporateFleetOfferId)
  ) {
    const validFuel: FuelType =
      rawActive.fuelType === 'benzin' || rawActive.fuelType === 'lpg' ? rawActive.fuelType : 'dizel';
    const validKind: VehicleKind =
      typeof rawActive.vehicleKind === 'string' &&
      ['sedan', 'suv', 'minibus', 'vip', 'bus', 'truck', 'ev', 'taxi', 'courier', 'influencer', 'ambulance', 'police'].includes(
        rawActive.vehicleKind
      )
        ? (rawActive.vehicleKind as VehicleKind)
        : 'courier';
    const daysTotal = clampInt(rawActive.daysTotal, 3, 1, 14);
    const daysRemaining = clampInt(rawActive.daysRemaining, daysTotal, 1, daysTotal);
    active = {
      offerId: rawActive.offerId as CorporateFleetOfferId,
      partnerName:
        typeof rawActive.partnerName === 'string' && rawActive.partnerName.trim().length > 0
          ? rawActive.partnerName.trim().slice(0, 64)
          : 'Kurumsal Filo',
      vehicleKind: validKind,
      fuelType: validFuel,
      daysTotal,
      daysRemaining,
      dailyQuota: clampInt(rawActive.dailyQuota, 4, 1, 50),
      servedToday: clampInt(rawActive.servedToday, 0, 0, 1000),
      fuelOutageSecToday: clampFinite(rawActive.fuelOutageSecToday, 0, 0, 3600),
      maxFuelOutageSec: clampFinite(rawActive.maxFuelOutageSec, 20, 5, 300),
      slaViolations: clampInt(rawActive.slaViolations, 0, 0, 10),
      rewardPerDay: Math.round(clampFinite(rawActive.rewardPerDay, 500, 0, 1e9)),
      completionBonus: Math.round(clampFinite(rawActive.completionBonus, 1000, 0, 1e9)),
      penaltyPerDay: Math.round(clampFinite(rawActive.penaltyPerDay, 200, 0, 1e9)),
      starReward: clampFinite(rawActive.starReward, 0.08, 0, 1),
      shareReward: clampFinite(rawActive.shareReward, 1.0, 0, 15),
      totalBonusEarned: Math.round(clampFinite(rawActive.totalBonusEarned, 0, 0, 1e12)),
    };
  }
  return {
    active,
    completedCount: clampInt(r.completedCount, 0, 0, 1e6),
    lastSettlement: normalizeCorporateSlaSettlement(r.lastSettlement),
  };
}

function normalizeDailyHistory(raw: unknown, fallbackReport: DailyZReport | null): DailyZReport[] {
  if (!Array.isArray(raw)) {
    return fallbackReport ? [fallbackReport] : [];
  }
  const out: DailyZReport[] = [];
  for (const item of raw) {
    const rep = normalizeDailyZReport(item);
    if (rep) out.push(rep);
  }
  return out.slice(-DAILY_HISTORY_MAX_DAYS);
}

const VALID_ACHIEVEMENT_ID_SET = new Set(ACHIEVEMENTS.map((a) => a.id));

function normalizeAchievementUnlockedAt(raw: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    if (VALID_ACHIEVEMENT_ID_SET.has(key) && typeof val === 'string' && val.trim().length > 0) {
      out[key] = val.trim().slice(0, 32);
    }
  }
  return out;
}

function normalizeFuelLitersByType(raw: unknown): Record<FuelType, number> {
  const r = asRecord(raw);
  return {
    benzin: Math.round(clampFinite(r.benzin, 0, 0, 1e12) * 100) / 100,
    dizel: Math.round(clampFinite(r.dizel, 0, 0, 1e12) * 100) / 100,
    lpg: Math.round(clampFinite(r.lpg, 0, 0, 1e12) * 100) / 100,
  };
}

function normalizeLoan(raw: unknown): LoanState {
  if (!raw || typeof raw !== 'object') return createInitialLoanState();
  const r = asRecord(raw);
  if (!r.active) return createInitialLoanState();
  const offerId =
    typeof r.offerId === 'string' && r.offerId.trim().length > 0
      ? r.offerId.trim().slice(0, 40)
      : LOAN_OFFERS[0].id;
  const matchedOffer = LOAN_OFFERS.find((o) => o.id === offerId) ?? LOAN_OFFERS[0];
  const principal = clampFinite(r.principal, matchedOffer.principal, 0, 1e9);
  const totalRepay = clampFinite(r.totalRepay, matchedOffer.totalRepay, 0, 1e9);
  const remaining = clampFinite(r.remaining, totalRepay, 0, Math.max(totalRepay, 1e9));
  const paymentPerMin = clampFinite(r.paymentPerMin, matchedOffer.paymentPerMin, 0, 1e9);
  if (remaining <= 0.5 || paymentPerMin <= 0) {
    return createInitialLoanState();
  }
  return {
    active: true,
    offerId,
    principal,
    totalRepay,
    remaining: Math.round(remaining * 100) / 100,
    paymentPerMin,
  };
}

export function inferLegacyOfficeLevel(save: Record<string, unknown>): number {
  let inferred = 1;
  const expTier = clampInt(save.stationExpansion, 1, 1, 4);
  if (expTier >= 2) {
    inferred = Math.max(inferred, expTier);
  }

  const upg = asRecord(save.upgrades);
  const pumps = clampInt(upg.pumps, 1, 1, 6);
  if (pumps >= 6) inferred = Math.max(inferred, 5);
  else if (pumps >= 5) inferred = Math.max(inferred, 4);
  else if (pumps >= 4) inferred = Math.max(inferred, 3);
  else if (pumps >= 3) inferred = Math.max(inferred, 2);

  if (clampInt(upg.autoTanker, 0, 0, 3) >= 1) {
    inferred = Math.max(inferred, 2);
  }

  const fac = asRecord(save.facilities);
  const maxFacilityLevel = Math.max(
    clampInt(fac.market, 0, 0, 8),
    clampInt(fac.carWash, 0, 0, 8),
    clampInt(fac.tireService, 0, 0, 8),
    clampInt(fac.evCharger, 0, 0, 8),
    clampInt(fac.highwayCafe, 0, 0, 8)
  );
  if (maxFacilityLevel >= 8) inferred = Math.max(inferred, 5);
  else if (maxFacilityLevel >= 6) inferred = Math.max(inferred, 4);
  else if (maxFacilityLevel >= 5) inferred = Math.max(inferred, 3);
  else if (maxFacilityLevel >= 3) inferred = Math.max(inferred, 2);

  if (clampInt(fac.evCharger, 0, 0, 8) >= 1) {
    inferred = Math.max(inferred, 3);
  }

  const inv = asRecord(save.investments);
  if (clampInt(inv.solarFarm, 0, 0, 4) >= 1 || clampInt(inv.prestigeCanopy, 0, 0, 3) >= 1) {
    inferred = Math.max(inferred, 5);
  } else if (
    clampInt(inv.dualSideFueling, 0, 0, 1) >= 1 ||
    clampInt(inv.heavyTruckBay, 0, 0, 1) >= 1
  ) {
    inferred = Math.max(inferred, 4);
  } else if (
    clampInt(inv.smartAutomation, 0, 0, 5) >= 1 ||
    clampInt(inv.vipLounge, 0, 0, 4) >= 1 ||
    clampInt(inv.megaReserve, 0, 0, 4) >= 1 ||
    clampInt(inv.corporateFleet, 0, 0, 3) >= 1
  ) {
    inferred = Math.max(inferred, 3);
  }

  const rear = asRecord(save.rearFacilities);
  const maxRear = Math.max(
    clampInt(rear.fuelSilo, 0, 0, 5),
    clampInt(rear.driverRest, 0, 0, 5),
    clampInt(rear.detailGarage, 0, 0, 5),
    clampInt(rear.greenPark, 0, 0, 5)
  );
  if (maxRear >= 5) inferred = Math.max(inferred, 5);
  else if (maxRear >= 4) inferred = Math.max(inferred, 4);
  else if (maxRear >= 1) inferred = Math.max(inferred, 3);

  return Math.max(1, Math.min(OFFICE_MAX_LEVEL, inferred));
}

function normalizeContract(raw: unknown): FleetContractState | null {
  if (!raw || typeof raw !== 'object') return null;
  const c = raw as Record<string, unknown>;
  if (typeof c.id !== 'string' || typeof c.title !== 'string') return null;
  const metric =
    c.metric === 'cars' || c.metric === 'liters' || c.metric === 'special' ? c.metric : null;
  if (!metric) return null;

  const durationSec = clampFinite(c.durationSec, 90, 5, 3600);
  const target = clampInt(c.target, 1, 1, 100000);
  return {
    id: c.id.slice(0, 64),
    title: c.title.slice(0, 80),
    metric,
    target,
    progress: clampFinite(c.progress, 0, 0, target),
    remainingSec: clampFinite(c.remainingSec, durationSec, 0, durationSec),
    durationSec,
    rewardCash: clampInt(c.rewardCash, 100, 0, 1e9),
    buffDurationSec: clampFinite(c.buffDurationSec, 30, 0, 600),
  };
}

function asRecord(val: unknown): Record<string, unknown> {
  return val && typeof val === 'object' ? (val as Record<string, unknown>) : {};
}

export function migrateV1ToV2(d: Record<string, unknown>): Record<string, unknown> {
  const upg = asRecord(d.upgrades);
  const stats = asRecord(d.stats);
  const settings = asRecord(d.settings);

  const tankLevel = clampInt(upg.tankCapacity, 0, 0, 8);
  const maxCap = 300 + tankLevel * 150;
  const oldFuel = clampFinite(d.fuel, 420, 0, 5000);

  const fuels: Record<FuelType, number> = {
    benzin: Math.min(maxCap, Math.round(oldFuel * 0.6)),
    dizel: Math.min(maxCap, Math.round(oldFuel * 0.55)),
    lpg: Math.min(maxCap, Math.round(oldFuel * 0.5)),
  };

  const oldTier = normalizeMarketTier(d.marketTier, 'normal');
  const marketTiers: Record<FuelType, FuelMarketTier> = {
    benzin: oldTier,
    dizel: oldTier,
    lpg: oldTier,
  };

  const seeded = createSeededMarketHistory();
  const tierCostMult = FUEL_MARKET_TIERS[oldTier].costMult;
  const marketHistory: Record<FuelType, number[]> = {
    benzin: [...seeded.benzin.slice(0, 11), tierCostMult],
    dizel: [...seeded.dizel.slice(0, 11), tierCostMult],
    lpg: [...seeded.lpg.slice(0, 11), tierCostMult],
  };

  const migrated: Record<string, unknown> = { ...d };
  delete migrated.fuel;
  delete migrated.marketTier;

  return {
    ...migrated,
    version: 2,
    fuels,
    marketTiers,
    marketHistory,
    starRating: 3.5,
    activeContract: null,
    contractBuffSec: 0,
    stats: {
      ...stats,
      evCharged: 0,
      carsWashed: 0,
      tiresServiced: 0,
      spillsCleaned: 0,
      contractsCompleted: 0,
      decisionsMade: 0,
    },
    settings: {
      ...settings,
      ambientVolume: 0.45,
      hapticsEnabled: true,
      orientationMode: 'auto',
    },
  };
}

export function migrateV2ToV3(d: Record<string, unknown>): Record<string, unknown> {
  const stats = asRecord(d.stats);
  const settings = asRecord(d.settings);
  const hasPlayed = clampInt(stats.carsServed, 0, 0, 1e9) >= 1;

  return {
    ...d,
    version: 3,
    competitor: createInitialCompetitorState(),
    loyalty: createInitialLoyaltyState(),
    staffOps: createInitialStaffOpsState(),
    stats: {
      ...stats,
      specialServed: 0,
      influencersServed: 0,
      emergencyServed: 0,
    },
    settings: {
      ...settings,
      themeMode: 'light',
      fontSize: 'normal',
      colorBlindSafe: false,
      fpsMode: 'auto',
      autoQuality: true,
      ftueCompleted: hasPlayed,
      ftueStep: hasPlayed ? 3 : 0,
      nightLightTone: normalizeNightLightTone(settings.nightLightTone),
    },
  };
}

export function migrateV3ToV4(d: Record<string, unknown>): Record<string, unknown> {
  return {
    ...d,
    version: 4,
    stationExpansion: 1,
  };
}

export function migrateV4ToV5(d: Record<string, unknown>): Record<string, unknown> {
  const staff = asRecord(d.staff);
  const staffOps = asRecord(d.staffOps);
  const training = asRecord(staffOps.training);
  return {
    ...d,
    version: 5,
    staff: {
      attendant: clampInt(staff.attendant, 0, 0, 8),
      cashier: clampInt(staff.cashier, 0, 0, 6),
      ledSign: clampInt(staff.ledSign, 0, 0, 5),
      manager: clampInt(staff.manager, 0, 0, 5),
      technician: clampInt(staff.technician, 0, 0, 6),
      security: clampInt(staff.security, 0, 0, 6),
      detailer: clampInt(staff.detailer, 0, 0, 6),
      barista: clampInt(staff.barista, 0, 0, 6),
    },
    staffOps: {
      ...staffOps,
      training: {
        attendant: clampInt(training.attendant, 0, 0, STAFF_TRAINING_MAX_LEVEL),
        cashier: clampInt(training.cashier, 0, 0, STAFF_TRAINING_MAX_LEVEL),
        ledSign: clampInt(training.ledSign, 0, 0, STAFF_TRAINING_MAX_LEVEL),
        manager: clampInt(training.manager, 0, 0, STAFF_TRAINING_MAX_LEVEL),
        technician: clampInt(training.technician, 0, 0, STAFF_TRAINING_MAX_LEVEL),
        security: clampInt(training.security, 0, 0, STAFF_TRAINING_MAX_LEVEL),
        detailer: clampInt(training.detailer, 0, 0, STAFF_TRAINING_MAX_LEVEL),
        barista: clampInt(training.barista, 0, 0, STAFF_TRAINING_MAX_LEVEL),
      },
    },
    investments: createInitialInvestments(),
  };
}

export function migrateV5ToV6(d: Record<string, unknown>): Record<string, unknown> {
  const inv = asRecord(d.investments);
  const upg = asRecord(d.upgrades);
  const stf = asRecord(d.staff);
  const fac = asRecord(d.facilities);
  const staffOps = asRecord(d.staffOps);
  const tr = asRecord(staffOps.training);
  const settings = asRecord(d.settings);
  const rearFacilities = normalizeRearFacilities(d.rearFacilities);
  const hasEvOrRear =
    clampInt(fac.evCharger, 0, 0, 8) >= 1 ||
    REAR_FACILITY_IDS.some((id) => rearFacilities[id] >= 1);
  return {
    ...d,
    version: 6,
    officeLevel:
      d.officeLevel !== undefined && d.officeLevel !== null
        ? clampInt(d.officeLevel, 1, 1, OFFICE_MAX_LEVEL)
        : inferLegacyOfficeLevel(d),
    rearLandUnlocked:
      typeof d.rearLandUnlocked === 'boolean' ? d.rearLandUnlocked || hasEvOrRear : hasEvOrRear,
    rearFacilities,
    loan: normalizeLoan(d.loan),
    upgrades: {
      ...upg,
      parkingLot: clampInt(upg.parkingLot, 0, 0, 5),
      airWater: clampInt(upg.airWater, 0, 0, 3),
    },
    staff: {
      ...stf,
      valet: clampInt(stf.valet, 0, 0, 4),
      warehouseClerk: clampInt(stf.warehouseClerk, 0, 0, 4),
    },
    staffOps: {
      ...staffOps,
      training: {
        ...tr,
        valet: clampInt(tr.valet, 0, 0, STAFF_TRAINING_MAX_LEVEL),
        warehouseClerk: clampInt(tr.warehouseClerk, 0, 0, STAFF_TRAINING_MAX_LEVEL),
      },
    },
    investments: {
      ...createInitialInvestments(),
      ...inv,
      dualSideFueling: clampInt(inv.dualSideFueling, 0, 0, 1),
      heavyTruckBay: clampInt(inv.heavyTruckBay, 0, 0, 1),
    },
    brandColor: 'crimson',
    unlockedBrandColors: ['crimson'],
    facilitySubUpgrades: createInitialFacilitySubUpgrades(),
    facilityPricing: createInitialFacilityPricing(),
    facilityStats: createInitialFacilityStats(),
    eastWingUnlocked: false,
    hospitality: createInitialHospitalityState(),
    supplies: createInitialSupplyState(),
    staffRoster: [],
    vehicleCatalog: createInitialVehicleCatalog(),
    lastDailyReport: null,
    decorations: {},
    ownedDecorations: [],
    dayCount: clampInt(d.dayCount, 0, 0, 1e9),
    stats: {
      ...asRecord(d.stats),
      theftCaught: clampInt(asRecord(d.stats).theftCaught, 0, 0, 1e9),
    },
    settings: {
      ...settings,
      nightLightTone: normalizeNightLightTone(settings.nightLightTone),
      godMode: Boolean(settings.godMode),
      giftOnlyOnUnlock: Boolean(settings.giftOnlyOnUnlock),
      flagStyle: normalizeFlagStyle(settings.flagStyle),
      showDailyReport: true,
      festivalTheme: normalizeFestivalTheme(settings.festivalTheme),
    },
  };
}

export const MIGRATIONS: Record<number, MigrationFn> = {
  1: migrateV1ToV2,
  2: migrateV2ToV3,
  3: migrateV3ToV4,
  4: migrateV4ToV5,
  5: migrateV5ToV6,
};

export function extractSaveData(state: RuntimeGameState): SaveDataV6 {
  // V6 has no in-flight vehicles. Project already paid loads into the snapshot
  // without changing the live simulation or charging again when it resumes.
  if (state.prepaidFuel || state.prepaidSupplies) {
    const fuels = { ...state.fuels };
    const supplies = state.supplies ? { ...state.supplies } : createInitialSupplyState();
    let hasFuelDelivery = false;
    for (const key of ['benzin', 'dizel', 'lpg'] as const) {
      const add = state.prepaidFuel?.[key];
      if (typeof add === 'number' && Number.isFinite(add) && add > 0) {
        const base = Number.isFinite(fuels[key]) ? Math.max(0, fuels[key]) : 0;
        fuels[key] = base + add;
        hasFuelDelivery = true;
      }
    }
    for (const key of ['marketStock', 'cafeStock', 'dinerStock'] as const) {
      const add = state.prepaidSupplies?.[key];
      if (typeof add === 'number' && Number.isFinite(add) && add > 0) {
        const base = Number.isFinite(supplies[key]) ? Math.max(0, supplies[key]) : 0;
        supplies[key] = base + add;
      }
    }
    const baseTankers = clampInt(state.stats?.tankersCalled, 0, 0, 1e9);
    const stats = { ...state.stats, tankersCalled: baseTankers + Number(hasFuelDelivery) };
    state = { ...state, fuels, supplies, stats };
  }
  const tankCapLvl = clampInt(state.upgrades.tankCapacity, 0, 0, 8);
  const investments = normalizeInvestments(state.investments);
  const rearFacilities = normalizeRearFacilities(state.rearFacilities);
  const loan = normalizeLoan(state.loan);
  const unlockedBrandColors = normalizeUnlockedBrandColors(state.unlockedBrandColors);
  const brandColor = normalizeBrandColor(state.brandColor, unlockedBrandColors);
  const maxCap =
    300 + tankCapLvl * 150 + investments.megaReserve * 600 + rearFacilities.fuelSilo * 450;
  const anyRearBuilt = REAR_FACILITY_IDS.some((id) => rearFacilities[id] >= 1);
  const hospitality = normalizeHospitality(state.hospitality);
  const anyHospitalityBuilt = HOSPITALITY_FACILITY_IDS.some((id) => hospitality[id] >= 1);
  const dayTimeHours = clampFinite(state.dayTimeHours, 10.5, 0, 24);
  const staffCounts: Record<StaffId, number> = {
    attendant: clampInt(state.staff.attendant, 0, 0, 8),
    cashier: clampInt(state.staff.cashier, 0, 0, 6),
    ledSign: clampInt(state.staff.ledSign, 0, 0, 5),
    manager: clampInt(state.staff.manager, 0, 0, 5),
    technician: clampInt(state.staff.technician, 0, 0, 6),
    security: clampInt(state.staff.security, 0, 0, 6),
    detailer: clampInt(state.staff.detailer, 0, 0, 6),
    barista: clampInt(state.staff.barista, 0, 0, 6),
    valet: clampInt(state.staff.valet, 0, 0, 4),
    warehouseClerk: clampInt(state.staff.warehouseClerk, 0, 0, 4),
  };

  const decorations = normalizeDecorations(state.decorations);
  const saveData: SaveDataV6 = {
    version: SAVE_VERSION,
    savedAt: Date.now(),
    stationName: (state.stationName || 'Yıldız Petrol').trim().slice(0, 24) || 'Yıldız Petrol',
    branchIndex: clampInt(state.branchIndex, 0, 0, 4),
    stationExpansion: clampInt(state.stationExpansion, 1, 1, 4) as StationExpansionTier,
    officeLevel: clampInt(state.officeLevel, 1, 1, OFFICE_MAX_LEVEL),
    westLayout: state.westLayout,
    westSouthUnlocked: state.westSouthUnlocked,
    rearLandUnlocked: Boolean(state.rearLandUnlocked) || state.facilities.evCharger >= 1 || anyRearBuilt,
    rearFacilities,
    loan,
    cash: clampFinite(state.cash, 350, 0),
    fuels: {
      benzin: clampFinite(state.fuels.benzin, 250, 0, maxCap),
      dizel: clampFinite(state.fuels.dizel, 250, 0, maxCap),
      lpg: clampFinite(state.fuels.lpg, 220, 0, maxCap),
    },
    pricingPolicy: normalizePricingPolicy(state.pricingPolicy, 'balanced'),
    marketTiers: {
      benzin: normalizeMarketTier(state.marketTiers.benzin, 'normal'),
      dizel: normalizeMarketTier(state.marketTiers.dizel, 'cheap'),
      lpg: normalizeMarketTier(state.marketTiers.lpg, 'normal'),
    },
    marketHistory: {
      benzin: Array.isArray(state.marketHistory.benzin)
        ? state.marketHistory.benzin.slice(-16).map((n) => clampFinite(n, 1, 0.5, 1.8))
        : createSeededMarketHistory().benzin,
      dizel: Array.isArray(state.marketHistory.dizel)
        ? state.marketHistory.dizel.slice(-16).map((n) => clampFinite(n, 0.68, 0.5, 1.8))
        : createSeededMarketHistory().dizel,
      lpg: Array.isArray(state.marketHistory.lpg)
        ? state.marketHistory.lpg.slice(-16).map((n) => clampFinite(n, 1, 0.5, 1.8))
        : createSeededMarketHistory().lpg,
    },
    marketTimerSec: clampFinite(state.marketTimerSec, 30, 1, 120),
    dayTimeHours,
    dayCount: clampInt(state.dayCount, 0, 0, 1e9),
    activeWeather: state.activeWeather === 'rain' ? 'rain' : 'sunny',
    weatherTimerSec: clampFinite(state.weatherTimerSec, 60, 1, 240),
    starRating: clampFinite(state.starRating, 3.5, 1.0, 5.0),
    activeContract: state.activeContract ? normalizeContract(state.activeContract) : null,
    contractBuffSec: clampFinite(state.contractBuffSec, 0, 0, 3600),
    competitor: normalizeCompetitor(state.competitor),
    loyalty: normalizeLoyalty(state.loyalty),
    staffOps: normalizeStaffOps(state.staffOps),
    upgrades: {
      pumps: clampInt(state.upgrades.pumps, 1, 1, 6),
      turboNozzle: clampInt(state.upgrades.turboNozzle, 0, 0, 10),
      fuelQuality: clampInt(state.upgrades.fuelQuality, 0, 0, 10),
      tankCapacity: tankCapLvl,
      solarRoof: clampInt(state.upgrades.solarRoof, 0, 0, 5),
      autoTanker: clampInt(state.upgrades.autoTanker, 0, 0, 3),
      parkingLot: clampInt(state.upgrades.parkingLot, 0, 0, 5),
      airWater: clampInt(state.upgrades.airWater, 0, 0, 3),
    },
    staff: staffCounts,
    facilities: {
      market: clampInt(state.facilities.market, 0, 0, 8),
      carWash: clampInt(state.facilities.carWash, 0, 0, 8),
      tireService: clampInt(state.facilities.tireService, 0, 0, 8),
      evCharger: clampInt(state.facilities.evCharger, 0, 0, 8),
      highwayCafe: clampInt(state.facilities.highwayCafe, 0, 0, 8),
    },
    investments,
    brandColor,
    unlockedBrandColors,
    facilitySubUpgrades: normalizeFacilitySubUpgrades(state.facilitySubUpgrades),
    facilityPricing: normalizeFacilityPricing(state.facilityPricing),
    facilityStats: normalizeFacilityStats(state.facilityStats),
    eastWingUnlocked: Boolean(state.eastWingUnlocked) || anyHospitalityBuilt,
    hospitality,
    supplies: normalizeSupplies(state.supplies),
    serviceCenter: state.serviceCenter ? normalizeCenter(state.serviceCenter) : undefined,
    layout3d: undefined,
    motelGuestsCheckedIn: clampInt(state.motelGuestsCheckedIn, 0, 0, 12),
    staffRoster: normalizeStaffRoster(state.staffRoster, staffCounts, dayTimeHours),
    vehicleCatalog: normalizeVehicleCatalog(state.vehicleCatalog),
    ...(state.vehicleGallery3d && { vehicleGallery3d: normalizeGallery(state.vehicleGallery3d, state.vehicleCatalog) }),
    lastDailyReport: normalizeDailyZReport(state.lastDailyReport),
    dailyHistory: normalizeDailyHistory(state.dailyHistory, normalizeDailyZReport(state.lastDailyReport)),
    dailyTracker: normalizeDailyTracker(state.dailyTracker),
    achievementUnlockedAt: normalizeAchievementUnlockedAt(state.achievementUnlockedAt),
    decorations,
    ownedDecorations: normalizeOwnedDecorations(state.ownedDecorations, decorations),
    truckPark: normalizeTruckPark(state.truckPark),
    corporateSla: normalizeCorporateSla(state.corporateSla),
    ...(Array.isArray(state.regulars3d) && state.regulars3d.length > 0
      ? { regulars3d: normalizeRegulars(state.regulars3d) }
      : {}),
    ...(Array.isArray(state.rareLooks3d) && state.rareLooks3d.length > 0
      ? { rareLooks3d: normalizeRareLooks(state.rareLooks3d) }
      : {}),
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
      evCharged: clampInt(state.stats.evCharged, 0, 0, 1e9),
      carsWashed: clampInt(state.stats.carsWashed, 0, 0, 1e9),
      tiresServiced: clampInt(state.stats.tiresServiced, 0, 0, 1e9),
      spillsCleaned: clampInt(state.stats.spillsCleaned, 0, 0, 1e9),
      contractsCompleted: clampInt(state.stats.contractsCompleted, 0, 0, 1e9),
      decisionsMade: clampInt(state.stats.decisionsMade, 0, 0, 1e9),
      specialServed: clampInt(state.stats.specialServed, 0, 0, 1e9),
      influencersServed: clampInt(state.stats.influencersServed, 0, 0, 1e9),
      emergencyServed: clampInt(state.stats.emergencyServed, 0, 0, 1e9),
      theftCaught: clampInt(state.stats.theftCaught, 0, 0, 1e9),
      fuelLitersByType: normalizeFuelLitersByType(state.stats.fuelLitersByType),
    },
    settings: {
      soundEnabled: Boolean(state.settings.soundEnabled),
      soundVolume: clampFinite(state.settings.soundVolume, 0.65, 0, 1),
      ambientVolume: clampFinite(state.settings.ambientVolume, 0.45, 0, 1),
      hapticsEnabled: Boolean(state.settings.hapticsEnabled),
      orientationMode: state.settings.orientationMode === 'portrait' ? 'portrait' : 'auto',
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
      themeMode: normalizeThemeMode(state.settings.themeMode),
      fontSize: normalizeFontSize(state.settings.fontSize),
      colorBlindSafe: Boolean(state.settings.colorBlindSafe),
      fpsMode: normalizeFpsMode(state.settings.fpsMode),
      autoQuality: Boolean(state.settings.autoQuality),
      ftueCompleted: Boolean(state.settings.ftueCompleted),
      ftueStep: clampInt(state.settings.ftueStep, 0, 0, 3),
      nightLightTone: normalizeNightLightTone(state.settings.nightLightTone),
      godMode: Boolean(state.settings.godMode),
      giftOnlyOnUnlock: Boolean(state.settings.giftOnlyOnUnlock),
      flagStyle: normalizeFlagStyle(state.settings.flagStyle),
      showDailyReport: true,
      festivalTheme: normalizeFestivalTheme(state.settings.festivalTheme),
    },
  };
  // Ownership-aware layout normalization runs ONLY after every ownership field is fully hydrated.
  saveData.architecture = normalizeArchitecture(state.architecture);
  saveData.layout3d = normalizeLayout(state.layout3d, saveData);
  return saveData;
}

interface ValidationOutcome {
  data: SaveDataV6 | null;
  newerVersion: boolean;
  migratedFromV1: boolean;
  migratedFromLegacy: boolean;
}

function validateAndNormalize(raw: unknown): ValidationOutcome {
  if (!raw || typeof raw !== 'object') {
    return { data: null, newerVersion: false, migratedFromV1: false, migratedFromLegacy: false };
  }
  const initialRecord = raw as Record<string, unknown>;
  let ver = Math.floor(Number(initialRecord.version ?? 0));
  if (!Number.isFinite(ver) || ver < 1) {
    return { data: null, newerVersion: false, migratedFromV1: false, migratedFromLegacy: false };
  }
  if (ver > SAVE_VERSION) {
    return { data: null, newerVersion: true, migratedFromV1: false, migratedFromLegacy: false };
  }

  let record: Record<string, unknown> = initialRecord;
  let migratedFromV1 = false;
  let migratedFromLegacy = false;
  while (ver < SAVE_VERSION) {
    const migrate = MIGRATIONS[ver];
    if (!migrate) {
      return { data: null, newerVersion: false, migratedFromV1: false, migratedFromLegacy: false };
    }
    if (ver === 1) migratedFromV1 = true;
    migratedFromLegacy = true;
    record = migrate(record);
    ver += 1;
    record.version = ver;
  }

  const defaults = createInitialSaveData();
  const upg = asRecord(record.upgrades);
  const stf = asRecord(record.staff);
  const fac = asRecord(record.facilities);
  const stats = asRecord(record.stats);
  const settings = asRecord(record.settings);
  const fuelsRaw = asRecord(record.fuels);
  const marketTiersRaw = asRecord(record.marketTiers);
  const marketHistoryRaw = asRecord(record.marketHistory);

  const tankCapLvl = clampInt(upg.tankCapacity, 0, 0, 8);
  const investments = normalizeInvestments(record.investments);
  const rearFacilities = normalizeRearFacilities(record.rearFacilities);
  const loan = normalizeLoan(record.loan);
  const unlockedBrandColors = normalizeUnlockedBrandColors(record.unlockedBrandColors);
  const brandColor = normalizeBrandColor(record.brandColor, unlockedBrandColors);
  const maxCap =
    300 + tankCapLvl * 150 + investments.megaReserve * 600 + rearFacilities.fuelSilo * 450;
  const evChargerLvl = clampInt(fac.evCharger, 0, 0, 8);
  const anyRearBuilt = REAR_FACILITY_IDS.some((id) => rearFacilities[id] >= 1);
  const officeLevel =
    record.officeLevel !== undefined && record.officeLevel !== null
      ? clampInt(record.officeLevel, 1, 1, OFFICE_MAX_LEVEL)
      : inferLegacyOfficeLevel(record);
  const rearLandUnlocked =
    typeof record.rearLandUnlocked === 'boolean'
      ? record.rearLandUnlocked || evChargerLvl >= 1 || anyRearBuilt
      : evChargerLvl >= 1 || anyRearBuilt;
  const hospitality = normalizeHospitality(record.hospitality);
  const anyHospitalityBuilt = HOSPITALITY_FACILITY_IDS.some((id) => hospitality[id] >= 1);
  const eastWingUnlocked =
    typeof record.eastWingUnlocked === 'boolean'
      ? record.eastWingUnlocked || anyHospitalityBuilt
      : anyHospitalityBuilt;
  const dayTimeHours = clampFinite(record.dayTimeHours, defaults.dayTimeHours, 0, 24);
  const normalizedStaff: Record<StaffId, number> = {
    attendant: clampInt(stf.attendant, 0, 0, 8),
    cashier: clampInt(stf.cashier, 0, 0, 6),
    ledSign: clampInt(stf.ledSign, 0, 0, 5),
    manager: clampInt(stf.manager, 0, 0, 5),
    technician: clampInt(stf.technician, 0, 0, 6),
    security: clampInt(stf.security, 0, 0, 6),
    detailer: clampInt(stf.detailer, 0, 0, 6),
    barista: clampInt(stf.barista, 0, 0, 6),
    valet: clampInt(stf.valet, 0, 0, 4),
    warehouseClerk: clampInt(stf.warehouseClerk, 0, 0, 4),
  };

  const marketHistory: Record<FuelType, number[]> = {
    benzin: defaults.marketHistory.benzin,
    dizel: defaults.marketHistory.dizel,
    lpg: defaults.marketHistory.lpg,
  };
  for (const ft of FUEL_TYPE_LIST) {
    const arr = marketHistoryRaw[ft];
    if (Array.isArray(arr) && arr.length > 0) {
      marketHistory[ft] = arr.slice(-16).map((n) => clampFinite(n, 1, 0.5, 1.8));
    }
  }

  const normalized: SaveDataV6 = {
    version: SAVE_VERSION,
    savedAt: clampFinite(record.savedAt, Date.now(), 0),
    stationName:
      typeof record.stationName === 'string' && record.stationName.trim().length > 0
        ? record.stationName.trim().slice(0, 24)
        : defaults.stationName,
    branchIndex: clampInt(record.branchIndex, 0, 0, 4),
    stationExpansion: clampInt(record.stationExpansion, 1, 1, 4) as StationExpansionTier,
    officeLevel,
    westLayout: record.westLayout === 'parallel' && typeof record.westSouthUnlocked === 'boolean' ? 'parallel' : undefined,
    westSouthUnlocked: typeof record.westSouthUnlocked === "boolean" ? record.westSouthUnlocked : undefined,
    rearLandUnlocked,
    rearFacilities,
    loan,
    cash: clampFinite(record.cash, defaults.cash, 0),
    fuels: {
      benzin: clampFinite(fuelsRaw.benzin, defaults.fuels.benzin, 0, maxCap),
      dizel: clampFinite(fuelsRaw.dizel, defaults.fuels.dizel, 0, maxCap),
      lpg: clampFinite(fuelsRaw.lpg, defaults.fuels.lpg, 0, maxCap),
    },
    pricingPolicy: normalizePricingPolicy(record.pricingPolicy, 'balanced'),
    marketTiers: {
      benzin: normalizeMarketTier(marketTiersRaw.benzin, defaults.marketTiers.benzin),
      dizel: normalizeMarketTier(marketTiersRaw.dizel, defaults.marketTiers.dizel),
      lpg: normalizeMarketTier(marketTiersRaw.lpg, defaults.marketTiers.lpg),
    },
    marketHistory,
    marketTimerSec: clampFinite(record.marketTimerSec, defaults.marketTimerSec, 1, 120),
    dayTimeHours,
    dayCount: clampInt(record.dayCount, 0, 0, 1e9),
    activeWeather: record.activeWeather === 'rain' ? 'rain' : 'sunny',
    weatherTimerSec: clampFinite(record.weatherTimerSec, defaults.weatherTimerSec, 1, 240),
    starRating: clampFinite(record.starRating, defaults.starRating, 1.0, 5.0),
    activeContract: normalizeContract(record.activeContract),
    contractBuffSec: clampFinite(record.contractBuffSec, 0, 0, 3600),
    competitor: normalizeCompetitor(record.competitor),
    loyalty: normalizeLoyalty(record.loyalty),
    staffOps: normalizeStaffOps(record.staffOps),
    upgrades: {
      pumps: clampInt(upg.pumps, 1, 1, 6),
      turboNozzle: clampInt(upg.turboNozzle, 0, 0, 10),
      fuelQuality: clampInt(upg.fuelQuality, 0, 0, 10),
      tankCapacity: tankCapLvl,
      solarRoof: clampInt(upg.solarRoof, 0, 0, 5),
      autoTanker: clampInt(upg.autoTanker, 0, 0, 3),
      parkingLot: clampInt(upg.parkingLot, 0, 0, 5),
      airWater: clampInt(upg.airWater, 0, 0, 3),
    },
    staff: normalizedStaff,
    facilities: {
      market: clampInt(fac.market, 0, 0, 8),
      carWash: clampInt(fac.carWash, 0, 0, 8),
      tireService: clampInt(fac.tireService, 0, 0, 8),
      evCharger: clampInt(fac.evCharger, 0, 0, 8),
      highwayCafe: clampInt(fac.highwayCafe, 0, 0, 8),
    },
    investments,
    brandColor,
    unlockedBrandColors,
    facilitySubUpgrades: normalizeFacilitySubUpgrades(record.facilitySubUpgrades),
    facilityPricing: normalizeFacilityPricing(record.facilityPricing),
    facilityStats: normalizeFacilityStats(record.facilityStats),
    eastWingUnlocked,
    hospitality,
    supplies: normalizeSupplies(record.supplies),
    serviceCenter: record.serviceCenter ? normalizeCenter(record.serviceCenter) : undefined,
    layout3d: undefined,
    motelGuestsCheckedIn: clampInt(record.motelGuestsCheckedIn, 0, 0, 12),
    staffRoster: normalizeStaffRoster(record.staffRoster, normalizedStaff, dayTimeHours),
    vehicleCatalog: normalizeVehicleCatalog(record.vehicleCatalog),
    ...(record.vehicleGallery3d && typeof record.vehicleGallery3d === 'object' && !Array.isArray(record.vehicleGallery3d)
      ? { vehicleGallery3d: normalizeGallery(record.vehicleGallery3d, undefined) } : {}),
    lastDailyReport: normalizeDailyZReport(record.lastDailyReport),
    dailyHistory: normalizeDailyHistory(record.dailyHistory, normalizeDailyZReport(record.lastDailyReport)),
    dailyTracker: normalizeDailyTracker(record.dailyTracker),
    achievementUnlockedAt: normalizeAchievementUnlockedAt(record.achievementUnlockedAt),
    decorations: normalizeDecorations(record.decorations),
    ownedDecorations: normalizeOwnedDecorations(
      record.ownedDecorations,
      normalizeDecorations(record.decorations)
    ),
    truckPark: normalizeTruckPark(record.truckPark),
    corporateSla: normalizeCorporateSla(record.corporateSla),
    ...(Array.isArray(record.regulars3d) && normalizeRegulars(record.regulars3d).length > 0
      ? { regulars3d: normalizeRegulars(record.regulars3d) }
      : {}),
    ...(Array.isArray(record.rareLooks3d) && normalizeRareLooks(record.rareLooks3d).length > 0
      ? { rareLooks3d: normalizeRareLooks(record.rareLooks3d) }
      : {}),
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
      evCharged: clampInt(stats.evCharged, 0, 0, 1e9),
      carsWashed: clampInt(stats.carsWashed, 0, 0, 1e9),
      tiresServiced: clampInt(stats.tiresServiced, 0, 0, 1e9),
      spillsCleaned: clampInt(stats.spillsCleaned, 0, 0, 1e9),
      contractsCompleted: clampInt(stats.contractsCompleted, 0, 0, 1e9),
      decisionsMade: clampInt(stats.decisionsMade, 0, 0, 1e9),
      specialServed: clampInt(stats.specialServed, 0, 0, 1e9),
      influencersServed: clampInt(stats.influencersServed, 0, 0, 1e9),
      emergencyServed: clampInt(stats.emergencyServed, 0, 0, 1e9),
      theftCaught: clampInt(stats.theftCaught, 0, 0, 1e9),
      fuelLitersByType: normalizeFuelLitersByType(stats.fuelLitersByType),
    },
    settings: {
      soundEnabled: settings.soundEnabled !== false,
      soundVolume: clampFinite(settings.soundVolume, 0.65, 0, 1),
      ambientVolume: clampFinite(settings.ambientVolume, 0.45, 0, 1),
      hapticsEnabled: settings.hapticsEnabled !== false,
      orientationMode: settings.orientationMode === 'portrait' ? 'portrait' : 'auto',
      quality:
        settings.quality === 'balanced' || settings.quality === 'battery' ? settings.quality : 'high',
      timeLock:
        settings.timeLock === 'day' || settings.timeLock === 'night' ? settings.timeLock : 'auto',
      weatherMode:
        settings.weatherMode === 'sunny' || settings.weatherMode === 'rain' ? settings.weatherMode : 'auto',
      gameSpeed: settings.gameSpeed === 1.5 ? 1.5 : 1,
      reduceMotion: Boolean(settings.reduceMotion),
      themeMode: normalizeThemeMode(settings.themeMode),
      fontSize: normalizeFontSize(settings.fontSize),
      colorBlindSafe: Boolean(settings.colorBlindSafe),
      fpsMode: normalizeFpsMode(settings.fpsMode),
      autoQuality: settings.autoQuality !== false,
      ftueCompleted: Boolean(settings.ftueCompleted),
      ftueStep: clampInt(settings.ftueStep, 0, 0, 3),
      nightLightTone: normalizeNightLightTone(settings.nightLightTone),
      godMode: Boolean(settings.godMode),
      giftOnlyOnUnlock: Boolean(settings.giftOnlyOnUnlock),
      flagStyle: normalizeFlagStyle(settings.flagStyle),
      showDailyReport: true,
      festivalTheme: normalizeFestivalTheme(settings.festivalTheme),
    },
  };

  // HYDRATION ORDER: run ownership-aware layout normalization ONLY AFTER every ownership
  // field (upgrades, facilities, hospitality, rearFacilities, investments, decorations,
  // stationExpansion, rearLandUnlocked, eastWingUnlocked) is fully populated.
  normalized.architecture = normalizeArchitecture(record.architecture);
  normalized.layout3d = normalizeLayout(record.layout3d, normalized);

  return { data: normalized, newerVersion: false, migratedFromV1, migratedFromLegacy };
}

function parseEnvelope(rawText: string | null): ValidationOutcome {
  if (!rawText) {
    return { data: null, newerVersion: false, migratedFromV1: false, migratedFromLegacy: false };
  }
  try {
    const parsed = JSON.parse(rawText) as Partial<SaveEnvelope>;
    if (!parsed || typeof parsed !== 'object' || typeof parsed.checksum !== 'string' || !parsed.payload) {
      return { data: null, newerVersion: false, migratedFromV1: false, migratedFromLegacy: false };
    }
    const serializedPayload = JSON.stringify(parsed.payload);
    if (fnv1aHash(serializedPayload) !== parsed.checksum) {
      return { data: null, newerVersion: false, migratedFromV1: false, migratedFromLegacy: false };
    }
    return validateAndNormalize(parsed.payload);
  } catch {
    return { data: null, newerVersion: false, migratedFromV1: false, migratedFromLegacy: false };
  }
}

export function saveGameAtomic(
  data: SaveDataV6 | SaveDataV5 | SaveDataV4 | SaveDataV3 | SaveDataV2,
  storage: StorageLike = activeSaveStorage()
): boolean {
  try {
    let payloadData: SaveDataV6;
    if (
      data.version === SAVE_VERSION &&
      'investments' in data &&
      'dualSideFueling' in data.investments &&
      'heavyTruckBay' in data.investments &&
      'stationExpansion' in data &&
      'competitor' in data &&
      'loyalty' in data &&
      'staffOps' in data &&
      'parkingLot' in data.upgrades &&
      'airWater' in data.upgrades &&
      'valet' in data.staff &&
      'warehouseClerk' in data.staff &&
      'valet' in data.staffOps.training &&
      'warehouseClerk' in data.staffOps.training &&
      'brandColor' in data &&
      'unlockedBrandColors' in data &&
      'facilitySubUpgrades' in data &&
      'facilityPricing' in data &&
      'facilityStats' in data &&
      'officeLevel' in data &&
      'rearLandUnlocked' in data &&
      'rearFacilities' in data &&
      'loan' in data &&
      'eastWingUnlocked' in data &&
      'hospitality' in data &&
      'supplies' in data &&
      'staffRoster' in data &&
      'vehicleCatalog' in data &&
      'lastDailyReport' in data &&
      'decorations' in data &&
      'ownedDecorations' in data &&
      'nightLightTone' in data.settings &&
      (data.settings.nightLightTone === 'warm' || data.settings.nightLightTone === 'cool') &&
      'godMode' in data.settings &&
      'giftOnlyOnUnlock' in data.settings &&
      'flagStyle' in data.settings &&
      FLAG_STYLE_IDS.includes(data.settings.flagStyle) &&
      'showDailyReport' in data.settings &&
      'festivalTheme' in data.settings &&
      FESTIVAL_THEME_IDS.includes(data.settings.festivalTheme) &&
      typeof data.dayCount === 'number' &&
      Number.isFinite(data.dayCount) &&
      typeof data.stats.theftCaught === 'number'
    ) {
      payloadData = data;
    } else {
      const normalized = validateAndNormalize(data);
      if (!normalized.data) return false;
      payloadData = normalized.data;
    }

    const payloadJson = JSON.stringify(payloadData);
    const envelope: SaveEnvelope = {
      checksum: fnv1aHash(payloadJson),
      payload: payloadData as unknown as Record<string, unknown>,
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

export function loadGameSafe(storage: StorageLike = activeSaveStorage()): LoadSaveResult {
  const refuseResult: LoadSaveResult = {
    data: createInitialSaveData(),
    found: false,
    recoveredFromBackup: false,
    migratedFromV1: false,
    migratedFromLegacy: false,
    refusedNewerVersion: true,
  };

  // 1. V6 primary
  const primary = parseEnvelope(storage.getItem(SAVE_PRIMARY_KEY));
  if (primary.newerVersion) return refuseResult;
  if (primary.data) {
    return {
      data: primary.data,
      found: true,
      recoveredFromBackup: false,
      migratedFromV1: primary.migratedFromV1,
      migratedFromLegacy: primary.migratedFromLegacy,
      refusedNewerVersion: false,
    };
  }

  // 2. V6 backup (with primary self-heal)
  const backupRaw = storage.getItem(SAVE_BACKUP_KEY);
  const backup = parseEnvelope(backupRaw);
  if (backup.newerVersion) return refuseResult;
  if (backup.data) {
    try {
      if (backupRaw) storage.setItem(SAVE_PRIMARY_KEY, backupRaw);
    } catch {
      // ignore storage quota errors on self-heal
    }
    return {
      data: backup.data,
      found: true,
      recoveredFromBackup: true,
      migratedFromV1: backup.migratedFromV1,
      migratedFromLegacy: backup.migratedFromLegacy,
      refusedNewerVersion: false,
    };
  }

  // 3. Legacy V5 primary
  const legacyV5Primary = parseEnvelope(storage.getItem(LEGACY_V5_PRIMARY_KEY));
  if (legacyV5Primary.newerVersion) return refuseResult;
  if (legacyV5Primary.data) {
    return {
      data: legacyV5Primary.data,
      found: true,
      recoveredFromBackup: false,
      migratedFromV1: legacyV5Primary.migratedFromV1,
      migratedFromLegacy: true,
      refusedNewerVersion: false,
    };
  }

  // 4. Legacy V5 backup
  const legacyV5Backup = parseEnvelope(storage.getItem(LEGACY_V5_BACKUP_KEY));
  if (legacyV5Backup.newerVersion) return refuseResult;
  if (legacyV5Backup.data) {
    return {
      data: legacyV5Backup.data,
      found: true,
      recoveredFromBackup: true,
      migratedFromV1: legacyV5Backup.migratedFromV1,
      migratedFromLegacy: true,
      refusedNewerVersion: false,
    };
  }

  // 5. Legacy V4 primary
  const legacyV4Primary = parseEnvelope(storage.getItem(LEGACY_V4_PRIMARY_KEY));
  if (legacyV4Primary.newerVersion) return refuseResult;
  if (legacyV4Primary.data) {
    return {
      data: legacyV4Primary.data,
      found: true,
      recoveredFromBackup: false,
      migratedFromV1: legacyV4Primary.migratedFromV1,
      migratedFromLegacy: true,
      refusedNewerVersion: false,
    };
  }

  // 4. Legacy V4 backup
  const legacyV4Backup = parseEnvelope(storage.getItem(LEGACY_V4_BACKUP_KEY));
  if (legacyV4Backup.newerVersion) return refuseResult;
  if (legacyV4Backup.data) {
    return {
      data: legacyV4Backup.data,
      found: true,
      recoveredFromBackup: true,
      migratedFromV1: legacyV4Backup.migratedFromV1,
      migratedFromLegacy: true,
      refusedNewerVersion: false,
    };
  }

  // 5. Legacy V3 primary
  const legacyV3Primary = parseEnvelope(storage.getItem(LEGACY_V3_PRIMARY_KEY));
  if (legacyV3Primary.newerVersion) return refuseResult;
  if (legacyV3Primary.data) {
    return {
      data: legacyV3Primary.data,
      found: true,
      recoveredFromBackup: false,
      migratedFromV1: legacyV3Primary.migratedFromV1,
      migratedFromLegacy: true,
      refusedNewerVersion: false,
    };
  }

  // 4. Legacy V3 backup
  const legacyV3Backup = parseEnvelope(storage.getItem(LEGACY_V3_BACKUP_KEY));
  if (legacyV3Backup.newerVersion) return refuseResult;
  if (legacyV3Backup.data) {
    return {
      data: legacyV3Backup.data,
      found: true,
      recoveredFromBackup: true,
      migratedFromV1: legacyV3Backup.migratedFromV1,
      migratedFromLegacy: true,
      refusedNewerVersion: false,
    };
  }

  // 5. Legacy V2 primary
  const legacyV2Primary = parseEnvelope(storage.getItem(LEGACY_V2_PRIMARY_KEY));
  if (legacyV2Primary.newerVersion) return refuseResult;
  if (legacyV2Primary.data) {
    return {
      data: legacyV2Primary.data,
      found: true,
      recoveredFromBackup: false,
      migratedFromV1: legacyV2Primary.migratedFromV1,
      migratedFromLegacy: true,
      refusedNewerVersion: false,
    };
  }

  // 6. Legacy V2 backup
  const legacyV2Backup = parseEnvelope(storage.getItem(LEGACY_V2_BACKUP_KEY));
  if (legacyV2Backup.newerVersion) return refuseResult;
  if (legacyV2Backup.data) {
    return {
      data: legacyV2Backup.data,
      found: true,
      recoveredFromBackup: true,
      migratedFromV1: legacyV2Backup.migratedFromV1,
      migratedFromLegacy: true,
      refusedNewerVersion: false,
    };
  }

  // 7. Legacy V1 primary
  const legacyV1Primary = parseEnvelope(storage.getItem(LEGACY_V1_PRIMARY_KEY));
  if (legacyV1Primary.data) {
    return {
      data: legacyV1Primary.data,
      found: true,
      recoveredFromBackup: false,
      migratedFromV1: true,
      migratedFromLegacy: true,
      refusedNewerVersion: false,
    };
  }

  // 8. Legacy V1 backup
  const legacyV1Backup = parseEnvelope(storage.getItem(LEGACY_V1_BACKUP_KEY));
  if (legacyV1Backup.data) {
    return {
      data: legacyV1Backup.data,
      found: true,
      recoveredFromBackup: true,
      migratedFromV1: true,
      migratedFromLegacy: true,
      refusedNewerVersion: false,
    };
  }

  return {
    data: createInitialSaveData(),
    found: false,
    recoveredFromBackup: false,
    migratedFromV1: false,
    migratedFromLegacy: false,
    refusedNewerVersion: false,
  };
}

export function clearSavedGame(storage: StorageLike = activeSaveStorage()): void {
  try {
    storage.removeItem(SAVE_PRIMARY_KEY);
    storage.removeItem(SAVE_BACKUP_KEY);
    storage.removeItem(SAVE_TEMP_KEY);
    storage.removeItem(LEGACY_V5_PRIMARY_KEY);
    storage.removeItem(LEGACY_V5_BACKUP_KEY);
    storage.removeItem(LEGACY_V4_PRIMARY_KEY);
    storage.removeItem(LEGACY_V4_BACKUP_KEY);
    storage.removeItem(LEGACY_V3_PRIMARY_KEY);
    storage.removeItem(LEGACY_V3_BACKUP_KEY);
    storage.removeItem(LEGACY_V2_PRIMARY_KEY);
    storage.removeItem(LEGACY_V2_BACKUP_KEY);
    storage.removeItem(LEGACY_V1_PRIMARY_KEY);
    storage.removeItem(LEGACY_V1_BACKUP_KEY);
  } catch {
    // ignore
  }
}

export type ImportSaveResult =
  | { ok: true; data: SaveDataV6; migratedFromV1: boolean; migratedFromLegacy: boolean }
  | { ok: false; error: string };

function utf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  const chunkSize = 0x8000;
  const chunks: string[] = [];
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    let binary = '';
    for (let j = 0; j < chunk.length; j++) {
      binary += String.fromCharCode(chunk[j]);
    }
    chunks.push(binary);
  }
  return btoa(chunks.join(''));
}

function base64ToUtf8(base64: string): string {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}

export function exportSaveCode(data: SaveDataV6 | SaveDataV5 | SaveDataV4 | SaveDataV3 | SaveDataV2): string {
  const envelope: SaveEnvelope = {
    checksum: fnv1aHash(JSON.stringify(data)),
    payload: data as unknown as Record<string, unknown>,
  };
  return `${SAVE_CODE_PREFIX}${utf8ToBase64(JSON.stringify(envelope))}`;
}

export function importSaveCode(raw: string): ImportSaveResult {
  const trimmed = raw.trim();
  const compact = trimmed.replace(/\s+/g, '');
  if (!compact) {
    return { ok: false, error: 'Lütfen geçerli bir kayıt kodu yapıştırın.' };
  }

  const matchedPrefix = [
    SAVE_CODE_PREFIX,
    LEGACY_V5_SAVE_CODE_PREFIX,
    LEGACY_V4_SAVE_CODE_PREFIX,
    LEGACY_V3_SAVE_CODE_PREFIX,
    LEGACY_SAVE_CODE_PREFIX,
  ].find((p) => compact.startsWith(p));

  let jsonText: string;
  if (matchedPrefix) {
    const encoded = compact.slice(matchedPrefix.length);
    if (!encoded) {
      return { ok: false, error: 'Kayıt kodu çözülemedi. Kod eksik veya bozuk.' };
    }
    try {
      jsonText = base64ToUtf8(encoded);
    } catch {
      return { ok: false, error: 'Kayıt kodu çözülemedi. Kod eksik veya bozuk.' };
    }
  } else if (trimmed.startsWith('{')) {
    jsonText = trimmed;
  } else {
    return { ok: false, error: 'Kayıt kodu çözülemedi. Kod eksik veya bozuk.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return { ok: false, error: 'Kayıt kodu çözülemedi. Kod eksik veya bozuk.' };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'Kayıt kodu doğrulaması başarısız (veri değiştirilmiş veya eksik).' };
  }

  const envelope = parsed as Partial<SaveEnvelope>;
  if (
    typeof envelope.checksum !== 'string' ||
    !envelope.payload ||
    typeof envelope.payload !== 'object' ||
    Array.isArray(envelope.payload)
  ) {
    return { ok: false, error: 'Kayıt kodu doğrulaması başarısız (veri değiştirilmiş veya eksik).' };
  }

  if (fnv1aHash(JSON.stringify(envelope.payload)) !== envelope.checksum) {
    return { ok: false, error: 'Kayıt kodu doğrulaması başarısız (veri değiştirilmiş veya eksik).' };
  }

  const outcome = validateAndNormalize(envelope.payload);
  if (outcome.newerVersion) {
    return { ok: false, error: 'Bu kayıt kodu daha yeni bir oyun sürümüne ait. Lütfen oyunu güncelleyin.' };
  }
  if (!outcome.data) {
    return { ok: false, error: 'Kayıt kodu içeriği geçersiz.' };
  }

  return {
    ok: true,
    data: outcome.data,
    migratedFromV1: outcome.migratedFromV1,
    migratedFromLegacy: outcome.migratedFromLegacy,
  };
}
