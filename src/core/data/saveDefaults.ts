import { normalizeArchitecture } from '../architecture';
import { normalizeRegulars } from '../../game/three/regulars.js';
import { normalizeRareLooks } from '../../game/three/rareLooks.js';
import type {
  BrandColorId,
  CompetitorState,
  CorporateSlaState,
  DailyTrackerState,
  DailyZReport,
  DecorSlotId,
  DecorationId,
  FacilityId,
  FacilityPriceTier,
  FacilityStatRecord,
  FacilitySubUpgradeId,
  FestivalThemeId,
  FlagStyle,
  FuelType,
  HospitalityFacilityId,
  InvestmentId,
  LoanState,
  LoyaltyState,
  RearFacilityId,
  RuntimeGameState,
  SaveDataV2,
  SaveDataV3,
  SaveDataV4,
  SaveDataV5,
  SaveDataV6,
  StaffId,
  StaffMember,
  StaffOpsState,
  StationExpansionTier,
  StationUpgradeId,
  SupplyState,
  TruckParkState,
  VehicleCatalogEntry,
  VehicleCatalogId,
} from '../types';
import {
  SAVE_VERSION,
  FLAG_STYLE_IDS,
  DECORATION_IDS,
  DECOR_SLOT_IDS,
  FESTIVAL_THEME_IDS,
  BRAND_COLOR_IDS,
  OFFICE_MAX_LEVEL,
  HOSPITALITY_FACILITY_IDS,
  HOSPITALITY_FACILITY_DEFS,
  SUPPLY_IDS,
  TURKISH_STAFF_NAMES,
  VEHICLE_CATALOG_IDS,
  REAR_FACILITY_IDS,
} from './worldCatalogs';
import {
  createSeededMarketHistory,
  DAILY_HISTORY_MAX_DAYS,
  STAFF_MAX_LEVEL,
  STAFF_ID_LIST,
  FACILITY_ID_LIST,
  TRUCK_PARK_MAX_LEVEL,
  CORPORATE_FLEET_OFFER_IDS,
  createInitialTruckParkState,
  createInitialCorporateSlaState,
  ACHIEVEMENTS,
} from './operationsCatalogs';

export function createInitialCompetitorState(): CompetitorState {
  return {
    name: 'Rakip Petrol A.Ş.',
    marketShare: 52,
    rivalPolicy: 'balanced',
    rivalTimerSec: 45,
    priceWarActive: false,
    priceWarRemainingSec: 0,
    adBudgetLevel: 0,
    activeCampaign: null,
  };
}

export function createInitialLoyaltyState(): LoyaltyState {
  return {
    tier: 0,
    members: 0,
    pointsIssued: 0,
  };
}

export function createInitialStaffOpsState(): StaffOpsState {
  return {
    shiftMode: 'standard',
    fatigue: 0,
    restingSec: 0,
    training: {
      attendant: 0,
      cashier: 0,
      ledSign: 0,
      manager: 0,
      technician: 0,
      security: 0,
      detailer: 0,
      barista: 0,
      valet: 0,
      warehouseClerk: 0,
    },
  };
}

export function createInitialInvestments(): Record<InvestmentId, number> {
  return {
    dualSideFueling: 0,
    heavyTruckBay: 0,
    smartAutomation: 0,
    vipLounge: 0,
    megaReserve: 0,
    solarFarm: 0,
    corporateFleet: 0,
    prestigeCanopy: 0,
  };
}

export function createInitialFacilitySubUpgrades(): Record<FacilitySubUpgradeId, number> {
  return {
    market_sandwich: 0,
    market_accessories: 0,
    market_coldDrinks: 0,
    carwash_wax: 0,
    carwash_underbody: 0,
    carwash_interior: 0,
    tire_nitrogen: 0,
    tire_oilChange: 0,
    tire_balancing: 0,
    ev_ultraDc: 0,
    ev_canopyLounge: 0,
    ev_smartGrid: 0,
    cafe_espresso: 0,
    cafe_bakery: 0,
    cafe_patioHeater: 0,
  };
}

export function createInitialFacilityPricing(): Record<FacilityId, FacilityPriceTier> {
  return {
    market: 'normal',
    carWash: 'normal',
    tireService: 'normal',
    evCharger: 'normal',
    highwayCafe: 'normal',
  };
}

export function createInitialFacilityStats(): Record<FacilityId, FacilityStatRecord> {
  return {
    market: { revenue: 0, customers: 0, combos: 0 },
    carWash: { revenue: 0, customers: 0, combos: 0 },
    tireService: { revenue: 0, customers: 0, combos: 0 },
    evCharger: { revenue: 0, customers: 0, combos: 0 },
    highwayCafe: { revenue: 0, customers: 0, combos: 0 },
  };
}

export function createInitialRearFacilities(): Record<RearFacilityId, number> {
  return {
    fuelSilo: 0,
    driverRest: 0,
    detailGarage: 0,
    greenPark: 0,
  };
}

export function createInitialLoanState(): LoanState {
  return {
    active: false,
    offerId: '',
    principal: 0,
    totalRepay: 0,
    remaining: 0,
    paymentPerMin: 0,
  };
}

export function createInitialHospitalityState(): Record<HospitalityFacilityId, number> {
  return {
    motel: 0,
    diner: 0,
    helipad: 0,
  };
}

export function createInitialSupplyState(): SupplyState {
  return {
    marketStock: 100,
    cafeStock: 100,
    dinerStock: 100,
  };
}

export function createInitialVehicleCatalog(): Record<VehicleCatalogId, VehicleCatalogEntry> {
  const out = {} as Record<VehicleCatalogId, VehicleCatalogEntry>;
  for (const id of VEHICLE_CATALOG_IDS) {
    out[id] = { unlocked: false, count: 0, firstSeenDay: -1 };
  }
  return out;
}

export function createInitialDailyTracker(): DailyTrackerState {
  return {
    carsServed: 0,
    evCharged: 0,
    litersSold: 0,
    motelCheckouts: 0,
    highestTip: 0,
    revenueTotal: 0,
    expenseTotal: 0,
    newVehiclesUnlocked: 0,
    facilityRevenue: {},
    fuelRevenue: 0,
    marketRevenue: 0,
    cafeRevenue: 0,
    vehicleServiceRevenue: 0,
    otherRevenue: 0,
    fuelLitersByType: { benzin: 0, dizel: 0, lpg: 0 },
    staffSalaryExpense: 0,
    shiftPremiumExpense: 0,
    staffHireExpense: 0,
    staffUpgradeExpense: 0,
    adExpense: 0,
    loanExpense: 0,
    otherOperatingExpense: 0,
  };
}

export function normalizeDailyTracker(raw: unknown): DailyTrackerState {
  const base = createInitialDailyTracker();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return base;
  }
  const r = raw as Record<string, unknown>;
  const nonNeg = (val: unknown): number => {
    if (typeof val !== 'number' || !Number.isFinite(val) || val < 0) return 0;
    return Math.min(1e12, val);
  };
  const nonNegInt = (val: unknown): number => Math.floor(nonNeg(val));

  const facilityRevenue: Record<string, number> = {};
  if (r.facilityRevenue && typeof r.facilityRevenue === 'object' && !Array.isArray(r.facilityRevenue)) {
    let entries = 0;
    for (const [k, v] of Object.entries(r.facilityRevenue as Record<string, unknown>)) {
      if (entries >= 32) break;
      const key = k.trim().slice(0, 64);
      const amount = nonNeg(v);
      if (key && amount > 0) {
        facilityRevenue[key] = amount;
        entries += 1;
      }
    }
  }

  const rawFuelByType =
    r.fuelLitersByType && typeof r.fuelLitersByType === 'object' && !Array.isArray(r.fuelLitersByType)
      ? (r.fuelLitersByType as Record<string, unknown>)
      : {};

  return {
    carsServed: nonNegInt(r.carsServed),
    evCharged: nonNegInt(r.evCharged),
    litersSold: nonNeg(r.litersSold),
    motelCheckouts: nonNegInt(r.motelCheckouts),
    highestTip: nonNeg(r.highestTip),
    revenueTotal: nonNeg(r.revenueTotal),
    expenseTotal: nonNeg(r.expenseTotal),
    newVehiclesUnlocked: nonNegInt(r.newVehiclesUnlocked),
    facilityRevenue,
    fuelRevenue: nonNeg(r.fuelRevenue),
    marketRevenue: nonNeg(r.marketRevenue),
    cafeRevenue: nonNeg(r.cafeRevenue),
    vehicleServiceRevenue: nonNeg(r.vehicleServiceRevenue),
    otherRevenue: nonNeg(r.otherRevenue),
    fuelLitersByType: {
      benzin: nonNeg(rawFuelByType.benzin),
      dizel: nonNeg(rawFuelByType.dizel),
      lpg: nonNeg(rawFuelByType.lpg),
    },
    staffSalaryExpense: nonNeg(r.staffSalaryExpense),
    shiftPremiumExpense: nonNeg(r.shiftPremiumExpense),
    staffHireExpense: nonNeg(r.staffHireExpense),
    staffUpgradeExpense: nonNeg(r.staffUpgradeExpense),
    adExpense: nonNeg(r.adExpense),
    loanExpense: nonNeg(r.loanExpense),
    otherOperatingExpense: nonNeg(r.otherOperatingExpense),
  };
}

export function buildSyncedStaffRoster(
  staffCounts: Record<StaffId, number>,
  existingRoster: StaffMember[] = [],
  dayTimeHours = 10.5,
): StaffMember[] {
  const shift: 'day' | 'night' = dayTimeHours >= 7 && dayTimeHours < 19 ? 'day' : 'night';
  const result: StaffMember[] = [];
  const usedIds = new Set<string>();
  const usedNames = new Set<string>();

  for (const m of existingRoster) {
    if (m && typeof m.id === 'string' && STAFF_ID_LIST.includes(m.role)) {
      usedIds.add(m.id);
      if (typeof m.name === 'string' && m.name.trim()) {
        usedNames.add(m.name.trim());
      }
    }
  }

  let nameCursor = existingRoster.length;
  const pickName = (): string => {
    for (let i = 0; i < TURKISH_STAFF_NAMES.length; i++) {
      const candidate = TURKISH_STAFF_NAMES[(nameCursor + i) % TURKISH_STAFF_NAMES.length];
      if (!usedNames.has(candidate)) {
        usedNames.add(candidate);
        nameCursor += i + 1;
        return candidate;
      }
    }
    const fallback = TURKISH_STAFF_NAMES[nameCursor % TURKISH_STAFF_NAMES.length];
    nameCursor += 1;
    return fallback;
  };

  for (const role of STAFF_ID_LIST) {
    const targetCount = Math.max(0, Math.floor(staffCounts[role] ?? 0));
    const roleMembers = existingRoster.filter((m) => m && m.role === role);
    // Preserve highest-level members if count shrank
    const normalizeMember = (m: StaffMember): StaffMember => {
      const baseMember: StaffMember = {
        id: m.id,
        role: m.role,
        name: m.name,
        level: Math.max(1, Math.min(STAFF_MAX_LEVEL, Math.floor(m.level))),
        xp: Number.isFinite(m.xp) ? Math.max(0, Math.min(100, m.xp)) : 0,
        status:
          m.status === 'swap'
              ? 'swap'
              : 'working',
        shift: m.shift === 'night' ? 'night' : 'day',
      };

      return baseMember;
    };

    const kept =
      roleMembers.length > targetCount
        ? [...roleMembers]
            .sort((a, b) => b.level - a.level)
            .slice(0, targetCount)
            .map(normalizeMember)
        : roleMembers.map(normalizeMember);

    let serial = kept.length + 1;
    while (kept.length < targetCount) {
      let id = `staff_${role}_${serial}`;
      while (usedIds.has(id)) {
        serial += 1;
        id = `staff_${role}_${serial}`;
      }
      usedIds.add(id);
      serial += 1;
      const freshMember: StaffMember = {
        id,
        role,
        name: pickName(),
        level: 1,
        xp: 0,
        status: 'working',
        shift,
      };

      kept.push(freshMember);
    }
    result.push(...kept);
  }

  return result;
}

export function createInitialSaveData(stationName = 'Yıldız Petrol'): SaveDataV6 {
  return {
    version: SAVE_VERSION,
    savedAt: Date.now(),
    stationName,
    branchIndex: 0,
    stationExpansion: 1,
    officeLevel: 1,
    rearLandUnlocked: false,
    rearFacilities: createInitialRearFacilities(),
    loan: createInitialLoanState(),
    cash: 350,
    fuels: {
      benzin: 250,
      dizel: 250,
      lpg: 220,
    },
    pricingPolicy: 'balanced',
    marketTiers: {
      benzin: 'normal',
      dizel: 'cheap',
      lpg: 'normal',
    },
    marketHistory: createSeededMarketHistory(),
    marketTimerSec: 32,
    dayTimeHours: 10.5, // Start in bright late morning
    dayCount: 0,
    activeWeather: 'sunny',
    weatherTimerSec: 75,
    starRating: 3.5,
    activeContract: null,
    contractBuffSec: 0,
    competitor: createInitialCompetitorState(),
    loyalty: createInitialLoyaltyState(),
    staffOps: createInitialStaffOpsState(),
    upgrades: {
      pumps: 1,
      turboNozzle: 0,
      fuelQuality: 0,
      tankCapacity: 0,
      solarRoof: 0,
      autoTanker: 0,
      parkingLot: 0,
      airWater: 0,
    },
    staff: {
      attendant: 0,
      cashier: 0,
      ledSign: 0,
      manager: 0,
      technician: 0,
      security: 0,
      detailer: 0,
      barista: 0,
      valet: 0,
      warehouseClerk: 0,
    },
    facilities: {
      market: 0,
      carWash: 0,
      tireService: 0,
      evCharger: 0,
      highwayCafe: 0,
    },
    investments: createInitialInvestments(),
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
    dailyHistory: [],
    dailyTracker: createInitialDailyTracker(),
    achievementUnlockedAt: {},
    decorations: {},
    ownedDecorations: [],
    truckPark: createInitialTruckParkState(),
    corporateSla: createInitialCorporateSlaState(),
    missionIndex: 0,
    claimedAchievements: [],
    stats: {
      totalEarned: 0,
      branchEarned: 0,
      carsServed: 0,
      vipServed: 0,
      litersSold: 0,
      maxCombo: 1,
      pumpsRepaired: 0,
      tankersCalled: 0,
      playTimeSec: 0,
      incomeHistory: new Array(30).fill(0),
      evCharged: 0,
      carsWashed: 0,
      tiresServiced: 0,
      spillsCleaned: 0,
      contractsCompleted: 0,
      decisionsMade: 0,
      specialServed: 0,
      influencersServed: 0,
      emergencyServed: 0,
      theftCaught: 0,
      fuelLitersByType: { benzin: 0, dizel: 0, lpg: 0 },
    },
    settings: {
      soundEnabled: true,
      soundVolume: 0.65,
      ambientVolume: 0.45,
      hapticsEnabled: true,
      orientationMode: 'auto',
      quality: 'high',
      timeLock: 'auto',
      weatherMode: 'auto',
      gameSpeed: 1,
      reduceMotion: false,
      themeMode: 'light',
      fontSize: 'normal',
      colorBlindSafe: false,
      fpsMode: 'auto',
      autoQuality: true,
      ftueCompleted: false,
      ftueStep: 0,
      nightLightTone: 'warm',
      godMode: false,
      giftOnlyOnUnlock: false,
      flagStyle: 'classic',
      showDailyReport: true,
      festivalTheme: 'auto',
    },
  };
}

export function createRuntimeState(
  save: SaveDataV6 | SaveDataV5 | SaveDataV4 | SaveDataV3 | SaveDataV2,
  hasExistingSave: boolean,
): RuntimeGameState {
  const defaults = createInitialSaveData(save.stationName);
  const maybeV5 = save as Partial<SaveDataV6>;
  const rawTier = Number(maybeV5.stationExpansion ?? 1);
  const stationExpansion: StationExpansionTier = (
    Number.isFinite(rawTier) ? Math.max(1, Math.min(4, Math.floor(rawTier))) : 1
  ) as StationExpansionTier;
  const competitor: CompetitorState = maybeV5.competitor
    ? {
        ...defaults.competitor,
        ...maybeV5.competitor,
        activeCampaign: maybeV5.competitor.activeCampaign
          ? { ...maybeV5.competitor.activeCampaign }
          : null,
      }
    : defaults.competitor;
  const loyalty: LoyaltyState = maybeV5.loyalty
    ? { ...defaults.loyalty, ...maybeV5.loyalty }
    : defaults.loyalty;
  const staffOps: StaffOpsState = maybeV5.staffOps
    ? {
        ...defaults.staffOps,
        ...maybeV5.staffOps,
        fatigue: 0,
        restingSec: 0,
        training: {
          ...defaults.staffOps.training,
          ...(maybeV5.staffOps.training ?? {}),
        },
      }
    : defaults.staffOps;
  const upgrades: Record<StationUpgradeId, number> = {
    ...defaults.upgrades,
    ...(save.upgrades ?? {}),
  };
  const staff: Record<StaffId, number> = {
    ...defaults.staff,
    ...(save.staff ?? {}),
  };
  const investments: Record<InvestmentId, number> = {
    ...defaults.investments,
    ...(maybeV5.investments ?? {}),
  };
  const rawUnlocked = Array.isArray(maybeV5.unlockedBrandColors)
    ? maybeV5.unlockedBrandColors.filter((c): c is BrandColorId => BRAND_COLOR_IDS.includes(c as BrandColorId))
    : [];
  const unlockedBrandColors: BrandColorId[] = Array.from(new Set<BrandColorId>(['crimson', ...rawUnlocked]));
  const rawBrand = maybeV5.brandColor;
  const brandColor: BrandColorId =
    typeof rawBrand === 'string' && unlockedBrandColors.includes(rawBrand as BrandColorId)
      ? (rawBrand as BrandColorId)
      : 'crimson';
  const facilitySubUpgrades: Record<FacilitySubUpgradeId, number> = {
    ...defaults.facilitySubUpgrades,
    ...(maybeV5.facilitySubUpgrades ?? {}),
  };
  const facilityPricing: Record<FacilityId, FacilityPriceTier> = {
    ...defaults.facilityPricing,
    ...(maybeV5.facilityPricing ?? {}),
  };
  const facilityStats: Record<FacilityId, FacilityStatRecord> = createInitialFacilityStats();
  if (maybeV5.facilityStats) {
    for (const fid of FACILITY_ID_LIST) {
      const rec = maybeV5.facilityStats[fid];
      if (rec) {
        facilityStats[fid] = {
          revenue: Number.isFinite(rec.revenue) ? Math.max(0, rec.revenue) : 0,
          customers: Number.isFinite(rec.customers) ? Math.max(0, Math.floor(rec.customers)) : 0,
          combos: Number.isFinite(rec.combos) ? Math.max(0, Math.floor(rec.combos)) : 0,
        };
      }
    }
  }

  const rawOffice = Number(maybeV5.officeLevel ?? 1);
  const officeLevel = Number.isFinite(rawOffice)
    ? Math.max(1, Math.min(OFFICE_MAX_LEVEL, Math.floor(rawOffice)))
    : 1;
  const rearFacilities: Record<RearFacilityId, number> = {
    ...defaults.rearFacilities,
    ...(maybeV5.rearFacilities ?? {}),
  };
  for (const rfId of REAR_FACILITY_IDS) {
    const val = Number(rearFacilities[rfId] ?? 0);
    rearFacilities[rfId] = Number.isFinite(val) ? Math.max(0, Math.min(5, Math.floor(val))) : 0;
  }
  const anyRearBuilt = REAR_FACILITY_IDS.some((rfId) => rearFacilities[rfId] >= 1);
  const rearLandUnlocked =
    typeof maybeV5.rearLandUnlocked === 'boolean'
      ? maybeV5.rearLandUnlocked || (save.facilities?.evCharger ?? 0) >= 1 || anyRearBuilt
      : (save.facilities?.evCharger ?? 0) >= 1 || anyRearBuilt;
  const rawLoan = maybeV5.loan;
  const loan: LoanState =
    rawLoan && rawLoan.active && Number.isFinite(rawLoan.remaining) && rawLoan.remaining > 0.5
      ? {
          active: true,
          offerId: typeof rawLoan.offerId === 'string' ? rawLoan.offerId : '',
          principal: Number.isFinite(rawLoan.principal) ? Math.max(0, rawLoan.principal) : 0,
          totalRepay: Number.isFinite(rawLoan.totalRepay) ? Math.max(0, rawLoan.totalRepay) : 0,
          remaining: Math.max(0, rawLoan.remaining),
          paymentPerMin: Number.isFinite(rawLoan.paymentPerMin) ? Math.max(0, rawLoan.paymentPerMin) : 0,
        }
      : createInitialLoanState();

  const rawDayCount = Number(maybeV5.dayCount ?? 0);
  const dayCount = Number.isFinite(rawDayCount) ? Math.max(0, Math.floor(rawDayCount)) : 0;
  const rawSettings = (save.settings ?? {}) as {
    nightLightTone?: unknown;
    godMode?: unknown;
    giftOnlyOnUnlock?: unknown;
    flagStyle?: unknown;
    showDailyReport?: unknown;
    festivalTheme?: unknown;
  };
  const flagStyle: FlagStyle =
    typeof rawSettings.flagStyle === 'string' &&
    FLAG_STYLE_IDS.includes(rawSettings.flagStyle as FlagStyle)
      ? (rawSettings.flagStyle as FlagStyle)
      : 'classic';
  const festivalTheme: FestivalThemeId =
    typeof rawSettings.festivalTheme === 'string' &&
    FESTIVAL_THEME_IDS.includes(rawSettings.festivalTheme as FestivalThemeId)
      ? (rawSettings.festivalTheme as FestivalThemeId)
      : 'auto';

  const rawTheftCaught = Number(
    (save.stats as { theftCaught?: unknown } | undefined)?.theftCaught ?? 0
  );
  const theftCaught = Number.isFinite(rawTheftCaught) ? Math.max(0, Math.floor(rawTheftCaught)) : 0;

  const hospitality: Record<HospitalityFacilityId, number> = createInitialHospitalityState();
  if (maybeV5.hospitality) {
    for (const hid of HOSPITALITY_FACILITY_IDS) {
      const val = Number(maybeV5.hospitality[hid] ?? 0);
      hospitality[hid] = Number.isFinite(val)
        ? Math.max(0, Math.min(HOSPITALITY_FACILITY_DEFS[hid].maxLevel, Math.floor(val)))
        : 0;
    }
  }
  const anyHospitalityBuilt = HOSPITALITY_FACILITY_IDS.some((hid) => hospitality[hid] >= 1);
  const eastWingUnlocked =
    typeof maybeV5.eastWingUnlocked === 'boolean'
      ? maybeV5.eastWingUnlocked || anyHospitalityBuilt
      : anyHospitalityBuilt;

  const supplies: SupplyState = createInitialSupplyState();
  if (maybeV5.supplies) {
    for (const sid of SUPPLY_IDS) {
      const val = Number(maybeV5.supplies[sid]);
      supplies[sid] = Number.isFinite(val) ? Math.max(0, Math.min(100, val)) : 100;
    }
  }

  const rawRoster = Array.isArray(maybeV5.staffRoster)
    ? maybeV5.staffRoster
        .filter((m): m is StaffMember => Boolean(m && typeof m.id === 'string' && STAFF_ID_LIST.includes(m.role)))
        .map((m) => {
          const item: StaffMember = {
            id: m.id,
            role: m.role,
            name: typeof m.name === 'string' && m.name.trim() ? m.name.trim().slice(0, 32) : 'Personel',
            level: Number.isFinite(m.level) ? Math.max(1, Math.min(5, Math.floor(m.level))) : 1,
            xp: Number.isFinite(m.xp) ? Math.max(0, Math.min(100, m.xp)) : 0,
            status: (m.status === 'swap'
                ? 'swap'
                : 'working') as StaffMember['status'],
            shift: (m.shift === 'night' ? 'night' : 'day') as StaffMember['shift'],
          };

          return item;
        })
    : [];
  const staffRoster = buildSyncedStaffRoster(staff, rawRoster, save.dayTimeHours ?? 10.5);

  const vehicleCatalog: Record<VehicleCatalogId, VehicleCatalogEntry> = createInitialVehicleCatalog();
  if (maybeV5.vehicleCatalog) {
    for (const vid of VEHICLE_CATALOG_IDS) {
      const rec = maybeV5.vehicleCatalog[vid];
      if (rec) {
        vehicleCatalog[vid] = {
          unlocked: Boolean(rec.unlocked),
          count: Number.isFinite(rec.count) ? Math.max(0, Math.floor(rec.count)) : 0,
          firstSeenDay: Number.isFinite(rec.firstSeenDay) ? Math.floor(rec.firstSeenDay) : -1,
        };
      }
    }
  }

  const sanitizeDailyReport = (rawRep: DailyZReport | null | undefined): DailyZReport | null => {
    if (!rawRep || typeof rawRep !== 'object') return null;
    const rev = Number.isFinite(rawRep.revenueTotal) ? Math.max(0, rawRep.revenueTotal) : 0;
    const exp = Number.isFinite(rawRep.expenseTotal) ? Math.max(0, rawRep.expenseTotal) : 0;
    const optNum = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.round(v) : undefined);
    return {
      dayNumber: Number.isFinite(rawRep.dayNumber) ? Math.max(1, Math.floor(rawRep.dayNumber)) : 1,
      carsServed: Number.isFinite(rawRep.carsServed) ? Math.max(0, Math.floor(rawRep.carsServed)) : 0,
      evCharged: Number.isFinite(rawRep.evCharged) ? Math.max(0, Math.floor(rawRep.evCharged)) : 0,
      litersSold: Number.isFinite(rawRep.litersSold) ? Math.max(0, rawRep.litersSold) : 0,
      motelCheckouts: Number.isFinite(rawRep.motelCheckouts)
        ? Math.max(0, Math.floor(rawRep.motelCheckouts))
        : 0,
      topFacilityName:
        typeof rawRep.topFacilityName === 'string' && rawRep.topFacilityName.trim()
          ? rawRep.topFacilityName.trim().slice(0, 64)
          : 'Akaryakıt Pompaları',
      topFacilityRevenue: Number.isFinite(rawRep.topFacilityRevenue)
        ? Math.max(0, rawRep.topFacilityRevenue)
        : 0,
      highestTip: Number.isFinite(rawRep.highestTip) ? Math.max(0, rawRep.highestTip) : 0,
      revenueTotal: rev,
      expenseTotal: exp,
      netProfit: Number.isFinite(rawRep.netProfit) ? rawRep.netProfit : rev - exp,
      newVehiclesUnlocked: Number.isFinite(rawRep.newVehiclesUnlocked)
        ? Math.max(0, Math.floor(rawRep.newVehiclesUnlocked))
        : 0,
      ...(optNum(rawRep.fuelRevenue) !== undefined ? { fuelRevenue: optNum(rawRep.fuelRevenue) } : {}),
      ...(optNum(rawRep.marketRevenue) !== undefined ? { marketRevenue: optNum(rawRep.marketRevenue) } : {}),
      ...(optNum(rawRep.cafeRevenue) !== undefined ? { cafeRevenue: optNum(rawRep.cafeRevenue) } : {}),
      ...(optNum(rawRep.vehicleServiceRevenue) !== undefined ? { vehicleServiceRevenue: optNum(rawRep.vehicleServiceRevenue) } : {}),
      ...(optNum(rawRep.otherRevenue) !== undefined ? { otherRevenue: optNum(rawRep.otherRevenue) } : {}),
      ...(optNum(rawRep.staffSalaryExpense) !== undefined ? { staffSalaryExpense: optNum(rawRep.staffSalaryExpense) } : {}),
      ...(optNum(rawRep.shiftPremiumExpense) !== undefined ? { shiftPremiumExpense: optNum(rawRep.shiftPremiumExpense) } : {}),
      ...(optNum(rawRep.staffHireExpense) !== undefined ? { staffHireExpense: optNum(rawRep.staffHireExpense) } : {}),
      ...(optNum(rawRep.staffUpgradeExpense) !== undefined ? { staffUpgradeExpense: optNum(rawRep.staffUpgradeExpense) } : {}),
      ...(optNum(rawRep.adExpense) !== undefined ? { adExpense: optNum(rawRep.adExpense) } : {}),
      ...(optNum(rawRep.loanExpense) !== undefined ? { loanExpense: optNum(rawRep.loanExpense) } : {}),
      ...(optNum(rawRep.otherOperatingExpense) !== undefined ? { otherOperatingExpense: optNum(rawRep.otherOperatingExpense) } : {}),
      ...(optNum(rawRep.truckParkTrucks) !== undefined ? { truckParkTrucks: optNum(rawRep.truckParkTrucks) } : {}),
      ...(optNum(rawRep.truckParkRevenue) !== undefined ? { truckParkRevenue: optNum(rawRep.truckParkRevenue) } : {}),
      ...(rawRep.corporateSla && typeof rawRep.corporateSla === 'object'
        ? { corporateSla: { ...rawRep.corporateSla } }
        : {}),
    };
  };

  const lastDailyReport: DailyZReport | null = sanitizeDailyReport(maybeV5.lastDailyReport);
  const dailyHistory: DailyZReport[] = Array.isArray(maybeV5.dailyHistory)
    ? maybeV5.dailyHistory
        .map((r) => sanitizeDailyReport(r))
        .filter((r): r is DailyZReport => r !== null)
        .slice(-DAILY_HISTORY_MAX_DAYS)
    : lastDailyReport
      ? [lastDailyReport]
      : [];

  const achievementUnlockedAt: Record<string, string> = {};
  if (maybeV5.achievementUnlockedAt && typeof maybeV5.achievementUnlockedAt === 'object') {
    const validAchIds = new Set(ACHIEVEMENTS.map((a) => a.id));
    for (const [k, v] of Object.entries(maybeV5.achievementUnlockedAt)) {
      if (validAchIds.has(k) && typeof v === 'string' && v.trim().length > 0) {
        achievementUnlockedAt[k] = v.trim().slice(0, 32);
      }
    }
  }

  const rawFuelByType = (save.stats as { fuelLitersByType?: Partial<Record<FuelType, unknown>> } | undefined)?.fuelLitersByType;
  const fuelLitersByType: Record<FuelType, number> = {
    benzin: Number.isFinite(Number(rawFuelByType?.benzin)) ? Math.max(0, Number(rawFuelByType?.benzin)) : 0,
    dizel: Number.isFinite(Number(rawFuelByType?.dizel)) ? Math.max(0, Number(rawFuelByType?.dizel)) : 0,
    lpg: Number.isFinite(Number(rawFuelByType?.lpg)) ? Math.max(0, Number(rawFuelByType?.lpg)) : 0,
  };

  const decorations: Partial<Record<DecorSlotId, DecorationId>> = {};
  if (maybeV5.decorations && typeof maybeV5.decorations === 'object') {
    for (const slotId of DECOR_SLOT_IDS) {
      const val = maybeV5.decorations[slotId];
      if (typeof val === 'string' && DECORATION_IDS.includes(val as DecorationId)) {
        decorations[slotId] = val as DecorationId;
      }
    }
  }
  const rawOwnedDecor = Array.isArray(maybeV5.ownedDecorations)
    ? maybeV5.ownedDecorations.filter(
        (d): d is DecorationId => typeof d === 'string' && DECORATION_IDS.includes(d as DecorationId)
      )
    : [];
  const placedDecorIds = Object.values(decorations).filter((v): v is DecorationId => Boolean(v));
  const ownedDecorations: DecorationId[] = Array.from(new Set<DecorationId>([...rawOwnedDecor, ...placedDecorIds]));

  const rawTruckPark = maybeV5.truckPark;
  const truckPark: TruckParkState = rawTruckPark && typeof rawTruckPark === 'object'
    ? {
        level: Number.isFinite(rawTruckPark.level) ? Math.max(0, Math.min(TRUCK_PARK_MAX_LEVEL, Math.floor(rawTruckPark.level))) : 0,
        totalRested: Number.isFinite(rawTruckPark.totalRested) ? Math.max(0, Math.floor(rawTruckPark.totalRested)) : 0,
        comboCompleted: Number.isFinite(rawTruckPark.comboCompleted) ? Math.max(0, Math.floor(rawTruckPark.comboCompleted)) : 0,
        todayTrucks: Number.isFinite(rawTruckPark.todayTrucks) ? Math.max(0, Math.floor(rawTruckPark.todayTrucks)) : 0,
        todayRevenue: Number.isFinite(rawTruckPark.todayRevenue) ? Math.max(0, Math.round(rawTruckPark.todayRevenue)) : 0,
        overnightActive: 0,
      }
    : createInitialTruckParkState();

  const rawCorp = maybeV5.corporateSla;
  const corporateSla: CorporateSlaState = rawCorp && typeof rawCorp === 'object'
    ? {
        active:
          rawCorp.active &&
          typeof rawCorp.active === 'object' &&
          CORPORATE_FLEET_OFFER_IDS.includes(rawCorp.active.offerId)
            ? { ...rawCorp.active }
            : null,
        completedCount: Number.isFinite(rawCorp.completedCount)
          ? Math.max(0, Math.floor(rawCorp.completedCount))
          : 0,
        lastSettlement:
          rawCorp.lastSettlement && typeof rawCorp.lastSettlement === 'object'
            ? { ...rawCorp.lastSettlement }
            : null,
      }
    : createInitialCorporateSlaState();

  const dayTime = Number.isFinite(save.dayTimeHours) ? save.dayTimeHours : 10.5;

  return {
    ...save,
    serviceCenter: "serviceCenter" in save ? save.serviceCenter : undefined,
    vehicleGallery3d: 'vehicleGallery3d' in save ? save.vehicleGallery3d : undefined,
    architecture: normalizeArchitecture("architecture" in save ? save.architecture : undefined),
    westLayout: maybeV5.westLayout,
    westSouthUnlocked: maybeV5.westSouthUnlocked,
    layout3d:'layout3d' in save?save.layout3d:undefined,editing3d:false,
    version: SAVE_VERSION,
    stationExpansion,
    officeLevel,
    rearLandUnlocked,
    rearFacilities,
    loan,
    competitor,
    loyalty,
    staffOps,
    upgrades,
    staff,
    investments,
    brandColor,
    unlockedBrandColors,
    facilitySubUpgrades,
    facilityPricing,
    facilityStats,
    dayCount,
    eastWingUnlocked,
    hospitality,
    supplies,
    staffRoster,
    vehicleCatalog,
    lastDailyReport,
    dailyHistory,
    achievementUnlockedAt,
    decorations,
    ownedDecorations,
    truckPark,
    corporateSla,
    ...(maybeV5.regulars3d ? { regulars3d: normalizeRegulars(maybeV5.regulars3d) } : {}),
    ...(maybeV5.rareLooks3d ? { rareLooks3d: normalizeRareLooks(maybeV5.rareLooks3d) } : {}),
    dailyTracker: normalizeDailyTracker(maybeV5.dailyTracker),
    motelGuestsCheckedIn: Math.max(0, Math.min(12, Math.floor(Number(maybeV5.motelGuestsCheckedIn) || 0))),
    supplyTruckActive: false,
    lastDawnCheckoutDay: -1,
    lastShiftPeriod: dayTime >= 7 && dayTime < 19 ? 'day' : 'night',
    stats: {
      ...defaults.stats,
      ...save.stats,
      theftCaught,
      fuelLitersByType,
    },
    settings: {
      ...defaults.settings,
      ...save.settings,
      nightLightTone: rawSettings.nightLightTone === 'cool' ? 'cool' : 'warm',
      godMode: Boolean(rawSettings.godMode),
      giftOnlyOnUnlock: Boolean(rawSettings.giftOnlyOnUnlock),
      flagStyle,
      showDailyReport: rawSettings.showDailyReport !== false,
      festivalTheme,
    },
    started: false,
    activeTab: 'station',
    activeEvent: null,
    nextEventCooldownSec: 38,
    comboCount: 0,
    comboTimerSec: 0,
    overdriveCharge: 0,
    overdriveTimerSec: 0,
    pendingDecision: null,
    nextDecisionCooldownSec: 55,
    prepaidFuel: undefined,
    prepaidSupplies: undefined,
    tankerActive: false,
    tankerStage: 'idle',
    tankerFuelTarget: 'all',
    currentIncomePerSec: 0,
    recentRevenueBucket: 0,
    offlineEarnedPending: 0,
    offlineAwaySec: 0,
    hasExistingSave,
  };
}

