export type FuelType = 'benzin' | 'dizel' | 'lpg';
export type PricingPolicy = 'economic' | 'balanced' | 'premium';
export type FuelMarketTier = 'cheap' | 'normal' | 'expensive';
export type QualityPreset = 'high' | 'balanced' | 'battery';
export type TimeLockMode = 'auto' | 'day' | 'night';
export type NightLightTone = 'warm' | 'cool';
export type WeatherMode = 'auto' | 'sunny' | 'rain';
export type ActiveWeather = 'sunny' | 'rain';
export type GameSpeed = 1 | 1.5;
export type OrientationMode = 'auto' | 'portrait';
export type ThemeMode = 'light' | 'dark' | 'system';
export type FontSizeMode = 'normal' | 'large';
export type FpsMode = 'auto' | '60' | '120';
export type ShiftMode = 'standard' | 'extended' | 'double';
export type BrandColorId = 'crimson' | 'navy' | 'emerald' | 'amber';
export type SeasonId = 'spring' | 'summer' | 'autumn' | 'winter';
export type FlagStyle = 'classic' | 'star' | 'wave' | 'diamond';
export type TabId = 'station' | 'staff' | 'facilities' | 'stats' | 'achievements' | 'settings';

export type DecorationId =
  | 'stone_fountain'
  | 'flower_bed'
  | 'park_bench'
  | 'olive_planter'
  | 'flag_trio'
  | 'clock_tower'
  | 'horse_statue'
  | 'gazebo_pergola'
  | 'lantern_post'
  | 'topiary_arch'
  | 'koi_pond'
  | 'cafe_cart';

export type DecorSlotId =
  | 'forecourt_sw_1'
  | 'forecourt_se_1'
  | 'forecourt_mid_w'
  | 'forecourt_mid_e'
  | 'front_terrace_w'
  | 'front_terrace_e'
  | 'rear_west_1'
  | 'rear_center_1'
  | 'rear_center_2'
  | 'rear_east_1'
  | 'plaza_west'
  | 'plaza_mid_left'
  | 'plaza_mid_right'
  | 'plaza_east';

export type DecorZone = 'forecourt' | 'rearLand' | 'plaza';

export interface DecorationDef {
  id: DecorationId;
  name: string;
  category: 'landscape' | 'comfort' | 'prestige';
  description: string;
  cost: number;
  starBonus: number;
  hasNightGlow: boolean;
}

export interface DecorSlotDef {
  id: DecorSlotId;
  label: string;
  zone: DecorZone;
}

export type FestivalThemeId = 'auto' | 'none' | 'new_year' | 'spring_fest' | 'republic_fest';

export interface SeasonDef {
  id: SeasonId;
  label: string;
  trafficMult: number;
  cafeMarketMult: number;
  foliageTint: number;
  snow: boolean;
  skyTint: string;
}

export interface BrandColorThemeDef {
  id: BrandColorId;
  name: string;
  cost: number;
  primaryHex: string;
  lightHex: string;
  accentHex: string;
  primaryNum: number;
  accentNum: number;
}
export type VehicleKind =
  | 'sedan'
  | 'suv'
  | 'minibus'
  | 'vip'
  | 'bus'
  | 'truck'
  | 'ev'
  | 'taxi'
  | 'courier'
  | 'influencer'
  | 'ambulance'
  | 'police';

export type CampaignId =
  | 'weekend_discount'
  | 'night_drivers'
  | 'local_radio'
  | 'price_war_counter';

export type DynamicEventId =
  | 'holiday_traffic'
  | 'golden_hour'
  | 'vip_convoy'
  | 'tanker_discount'
  | 'classic_meetup'
  | 'biker_convoy';

export type LegacyStationUpgradeId =
  | 'pumps'
  | 'turboNozzle'
  | 'fuelQuality'
  | 'tankCapacity'
  | 'solarRoof'
  | 'autoTanker';

export type StationUpgradeId = LegacyStationUpgradeId | 'parkingLot' | 'airWater';

export type LegacyStaffId = 'attendant' | 'cashier' | 'ledSign' | 'manager';

export type LegacyStaffIdV5 =
  | LegacyStaffId
  | 'technician'
  | 'security'
  | 'detailer'
  | 'barista';

export type StaffId = LegacyStaffIdV5 | 'valet' | 'warehouseClerk';

export type LegacyInvestmentIdV5 =
  | 'smartAutomation'
  | 'vipLounge'
  | 'megaReserve'
  | 'solarFarm'
  | 'corporateFleet'
  | 'prestigeCanopy';

export type InvestmentId =
  | 'dualSideFueling'
  | 'heavyTruckBay'
  | LegacyInvestmentIdV5;

export type FacilityId =
  | 'market'
  | 'carWash'
  | 'tireService'
  | 'evCharger'
  | 'highwayCafe';

export type RearFacilityId = 'fuelSilo' | 'driverRest' | 'detailGarage' | 'greenPark';

export type HospitalityFacilityId = 'motel' | 'diner' | 'helipad';

export type SupplyId = 'marketStock' | 'cafeStock' | 'dinerStock';

export type VehicleCatalogId =
  | 'sedan'
  | 'taxi'
  | 'suv'
  | 'camper'
  | 'beetle'
  | 'supercar'
  | 'rally'
  | 'limousine'
  | 'van'
  | 'tir'
  | 'ev_sedan'
  | 'ev_suv'
  | 'supply_truck'
  | 'motorcycle'
  | 'classic_club'
  | 'helicopter';

export interface HospitalityFacilityDef {
  id: HospitalityFacilityId;
  name: string;
  shortName: string;
  description: string;
  baseCost: number;
  costMult: number;
  maxLevel: number;
  requiredOfficeLevel: number;
}

export interface SupplyState {
  marketStock: number;
  cafeStock: number;
  dinerStock: number;
}


export interface StaffMember {
  id: string;
  role: StaffId;
  name: string;
  level: number;
  xp: number;
  status: 'working' | 'swap';
  shift: 'day' | 'night';
}

export type DailyRevenueCategory =
  | 'fuel'
  | 'market'
  | 'cafe'
  | 'vehicleService'
  | 'other';

export type DailyExpenseCategory =
  | 'staffSalary'
  | 'shiftPremium'
  | 'staffHire'
  | 'staffUpgrade'
  | 'ad'
  | 'loan'
  | 'other';

export interface BulkStaffPromotePlan {
  role: StaffId | 'all';
  totalCount: number;
  eligibleCount: number;
  maxedCount: number;
  memberIds: string[];
  totalCost: number;
  effectiveCost: number;
  currentDailySalary: number;
  nextDailySalary: number;
  dailySalaryDelta: number;
  canAfford: boolean;
  balanceAfter: number;
  snapshotSignature: string;
}

export interface StaffPayrollSummary {
  totalStaff: number;
  averageLevel: number;
  averageBonusPct: number;
  maxedCount: number;
  baseDailySalary: number;
  shiftPremiumDaily: number;
  totalDailySalary: number;
  baseSalaryPerSec: number;
  shiftPremiumPerSec: number;
  totalSalaryPerSec: number;
  baseSalaryPerMin: number;
  shiftPremiumPerMin: number;
  totalSalaryPerMin: number;
}

export interface VehicleCatalogDef {
  id: VehicleCatalogId;
  name: string;
  category: 'standard' | 'rare' | 'service' | 'vip';
  description: string;
  discoveryReward: number;
}

export interface VehicleCatalogEntry {
  unlocked: boolean;
  count: number;
  firstSeenDay: number;
}

export interface DailyZReport {
  dayNumber: number;
  carsServed: number;
  evCharged: number;
  litersSold: number;
  motelCheckouts: number;
  topFacilityName: string;
  topFacilityRevenue: number;
  highestTip: number;
  revenueTotal: number;
  expenseTotal: number;
  netProfit: number;
  newVehiclesUnlocked: number;
  fuelRevenue?: number;
  marketRevenue?: number;
  cafeRevenue?: number;
  vehicleServiceRevenue?: number;
  otherRevenue?: number;
  staffSalaryExpense?: number;
  shiftPremiumExpense?: number;
  staffHireExpense?: number;
  staffUpgradeExpense?: number;
  adExpense?: number;
  loanExpense?: number;
  otherOperatingExpense?: number;
  truckParkTrucks?: number;
  truckParkRevenue?: number;
  corporateSla?: CorporateSlaSettlement | null;
}

export interface TruckParkState {
  level: number; // 0..3
  totalRested: number;
  comboCompleted: number;
  todayTrucks: number;
  todayRevenue: number;
  overnightActive: number;
}

export type CorporateFleetOfferId =
  | 'anadolu_kargo'
  | 'metro_otobus'
  | 'ege_lojistik'
  | 'belediye_filo';

export interface CorporateFleetOfferDef {
  id: CorporateFleetOfferId;
  partnerName: string;
  tagline: string;
  icon: string;
  requiredOfficeLevel: number;
  daysTotal: number;
  dailyQuota: number;
  vehicleKind: VehicleKind;
  fuelType: FuelType;
  rewardPerDay: number;
  completionBonus: number;
  penaltyPerDay: number;
  starReward: number;
  shareReward: number;
  maxFuelOutageSec: number;
}

export interface CorporateSlaSettlement {
  dayNumber: number;
  partnerName: string;
  passed: boolean;
  served: number;
  quota: number;
  outageSec: number;
  cashDelta: number;
  completedAll: boolean;
  terminated: boolean;
}

export interface CorporateFleetContract {
  offerId: CorporateFleetOfferId;
  partnerName: string;
  vehicleKind: VehicleKind;
  fuelType: FuelType;
  daysTotal: number;
  daysRemaining: number;
  dailyQuota: number;
  servedToday: number;
  fuelOutageSecToday: number;
  maxFuelOutageSec: number;
  slaViolations: number;
  rewardPerDay: number;
  completionBonus: number;
  penaltyPerDay: number;
  starReward: number;
  shareReward: number;
  totalBonusEarned: number;
}

export interface CorporateSlaState {
  active: CorporateFleetContract | null;
  completedCount: number;
  lastSettlement: CorporateSlaSettlement | null;
}

export interface DailyTrackerState {
  carsServed: number;
  evCharged: number;
  litersSold: number;
  motelCheckouts: number;
  highestTip: number;
  revenueTotal: number;
  expenseTotal: number;
  newVehiclesUnlocked: number;
  facilityRevenue: Record<string, number>;
  fuelRevenue: number;
  marketRevenue: number;
  cafeRevenue: number;
  vehicleServiceRevenue: number;
  otherRevenue: number;
  fuelLitersByType: Record<FuelType, number>;
  staffSalaryExpense: number;
  shiftPremiumExpense: number;
  staffHireExpense: number;
  staffUpgradeExpense: number;
  adExpense: number;
  loanExpense: number;
  otherOperatingExpense: number;
}

export interface OfficeLevelDef {
  level: number;
  name: string;
  description: string;
  cost: number;
  maxExpansionTier: StationExpansionTier;
  maxPumps: number;
  maxFacilityLevel: number;
  staffCapMult: number;
  unlocks: string[];
}

export interface LoanOfferDef {
  id: string;
  name: string;
  principal: number;
  interestRate: number;
  totalRepay: number;
  paymentPerMin: number;
  description: string;
}

export interface LoanState {
  active: boolean;
  offerId: string;
  principal: number;
  totalRepay: number;
  remaining: number;
  paymentPerMin: number;
}

export interface FinanceSummary {
  fuelIncomePerMin: number;
  marketIncomePerMin: number;
  cafeIncomePerMin: number;
  vehicleServiceIncomePerMin: number;
  shopIncomePerMin: number;
  parkingIncomePerMin: number;
  rearIncomePerMin: number;
  hospitalityIncomePerMin: number;
  grossIncomePerMin: number;
  staffBaseSalaryPerMin: number;
  shiftPremiumPerMin: number;
  staffWagePerMin: number;
  adSpendPerMin: number;
  loanPaymentPerMin: number;
  totalExpensePerMin: number;
  netProfitPerMin: number;
  marginPct: number;
}

export interface CustomerReviewItem {
  id: string;
  author: string;
  stars: number;
  text: string;
  tag: string;
}

export interface PatchNoteEntry {
  version: string;
  date: string;
  title: string;
  items: string[];
}

export type FacilityPriceTier = 'budget' | 'normal' | 'premium';

export type FacilitySubUpgradeId =
  | 'market_sandwich'
  | 'market_accessories'
  | 'market_coldDrinks'
  | 'carwash_wax'
  | 'carwash_underbody'
  | 'carwash_interior'
  | 'tire_nitrogen'
  | 'tire_oilChange'
  | 'tire_balancing'
  | 'ev_ultraDc'
  | 'ev_canopyLounge'
  | 'ev_smartGrid'
  | 'cafe_espresso'
  | 'cafe_bakery'
  | 'cafe_patioHeater';

export interface FacilitySubUpgradeDef {
  id: FacilitySubUpgradeId;
  facilityId: FacilityId;
  name: string;
  description: string;
  baseCost: number;
  costMultiplier: number;
  maxLevel: number;
  revenueBonusPerLevel: number;
  flowBonusPerLevel: number;
  nightBonusPerLevel?: number;
  effectText: (lvl: number) => string;
}

export interface FacilityStatRecord {
  revenue: number;
  customers: number;
  combos: number;
}

export interface VehicleSpec {
  kind: VehicleKind;
  label: string;
  fuelMin: number;
  fuelMax: number;
  revenueBonus: number;
  tipBonus: number;
  speed: number;
  length: number;
  width: number;
  isSpecial?: boolean;
  isPriority?: boolean;
}

export interface AdBudgetTierDef {
  level: number;
  label: string;
  desc: string;
  costPerSec: number;
  shareGainPerMin: number;
  trafficMult: number;
}

export interface CampaignDef {
  id: CampaignId;
  title: string;
  desc: string;
  icon: string;
  cost: number;
  durationSec: number;
  discountMult: number;
  trafficMult: number;
  shareGainPerMin: number;
}

export interface ActiveCampaignState {
  id: CampaignId;
  title: string;
  remainingSec: number;
  durationSec: number;
  discountMult: number;
  trafficMult: number;
  shareGainPerMin: number;
}

export interface CompetitorState {
  name: string;
  marketShare: number; // 15..92
  rivalPolicy: PricingPolicy;
  rivalTimerSec: number;
  priceWarActive: boolean;
  priceWarRemainingSec: number;
  adBudgetLevel: number; // 0..4
  activeCampaign: ActiveCampaignState | null;
}

export interface LoyaltyTierDef {
  tier: number;
  label: string;
  desc: string;
  upgradeCost: number;
  discountPct: number;
  trafficBonus: number;
  tipBonus: number;
  priceWarShield: number;
}

export interface LoyaltyState {
  tier: number; // 0..4
  members: number; // 0..999999
  pointsIssued: number;
}

export interface ShiftModeDef {
  id: ShiftMode;
  label: string;
  desc: string;
  speedMult: number;
  profitMult: number;
  salaryMult: number;
  shiftPremiumPct: number;
}

export interface StaffOpsStateV3 {
  shiftMode: ShiftMode;
  fatigue: number; // 0..100
  restingSec: number; // 0..15
  training: Record<LegacyStaffId, number>; // 0..3
}

export interface StaffOpsStateV5 {
  shiftMode: ShiftMode;
  fatigue: number; // 0..100
  restingSec: number; // 0..15
  training: Record<LegacyStaffIdV5, number>; // 0..3
}

export interface StaffOpsState {
  shiftMode: ShiftMode;
  /** @deprecated Legacy save-compatibility field; always 0 and ignored by simulation. */
  fatigue?: number;
  /** @deprecated Legacy save-compatibility field; always 0 and ignored by simulation. */
  restingSec?: number;
  training: Record<StaffId, number>; // 0..3
}

export interface ActiveDynamicEvent {
  id: DynamicEventId;
  remainingSec: number;
  durationSec: number;
}

export interface FleetContractState {
  id: string;
  title: string;
  metric: 'cars' | 'liters' | 'special';
  target: number;
  progress: number;
  remainingSec: number;
  durationSec: number;
  rewardCash: number;
  buffDurationSec: number;
}

export interface ManagerDecisionOption {
  id: string;
  label: string;
  effectSummary: string;
}

export interface ManagerDecisionState {
  id: string;
  title: string;
  body: string;
  icon: string;
  remainingSec: number;
  durationSec: number;
  options: [ManagerDecisionOption, ManagerDecisionOption];
}

export interface TankerQuote {
  target: FuelType | 'all';
  missingLiters: number;
  fullCost: number;
  affordableLiters: number;
  actualCost: number;
  isEmergencyFree: boolean;
  deliveries: Partial<Record<FuelType, number>>;
}

export interface GameSettingsV1 {
  soundEnabled: boolean;
  soundVolume: number;
  quality: QualityPreset;
  timeLock: TimeLockMode;
  weatherMode: WeatherMode;
  gameSpeed: GameSpeed;
  reduceMotion: boolean;
}

export interface GameSettingsV2 extends GameSettingsV1 {
  ambientVolume: number;
  hapticsEnabled: boolean;
  orientationMode: OrientationMode;
}

export interface GameSettings extends GameSettingsV2 {
  themeMode: ThemeMode;
  fontSize: FontSizeMode;
  colorBlindSafe: boolean;
  fpsMode: FpsMode;
  autoQuality: boolean;
  ftueCompleted: boolean;
  ftueStep: number; // 0..3
  nightLightTone: NightLightTone;
  godMode: boolean;
  giftOnlyOnUnlock: boolean;
  flagStyle: FlagStyle;
  showDailyReport: boolean;
  festivalTheme: FestivalThemeId;
}

export interface GameStatsV1 {
  totalEarned: number;
  branchEarned: number;
  carsServed: number;
  vipServed: number;
  litersSold: number;
  maxCombo: number;
  pumpsRepaired: number;
  tankersCalled: number;
  playTimeSec: number;
  incomeHistory: number[];
}

export interface GameStatsV2 extends GameStatsV1 {
  evCharged: number;
  carsWashed: number;
  tiresServiced: number;
  spillsCleaned: number;
  contractsCompleted: number;
  decisionsMade: number;
}

export interface GameStats extends GameStatsV2 {
  specialServed: number;
  influencersServed: number;
  emergencyServed: number;
  theftCaught?: number;
  fuelLitersByType?: Record<FuelType, number>;
}

export interface SaveDataV1 {
  version: 1;
  savedAt: number;
  stationName: string;
  branchIndex: number;
  cash: number;
  fuel: number;
  pricingPolicy: PricingPolicy;
  marketTier: FuelMarketTier;
  marketTimerSec: number;
  dayTimeHours: number; // 0..24
  activeWeather: ActiveWeather;
  weatherTimerSec: number;
  upgrades: Record<LegacyStationUpgradeId, number>;
  staff: Record<LegacyStaffId, number>;
  facilities: Record<FacilityId, number>;
  missionIndex: number;
  claimedAchievements: string[];
  stats: GameStatsV1;
  settings: GameSettingsV1;
}

export interface SaveDataV2 {
  version: 2 | 3;
  savedAt: number;
  stationName: string;
  branchIndex: number;
  cash: number;
  fuels: Record<FuelType, number>;
  pricingPolicy: PricingPolicy;
  marketTiers: Record<FuelType, FuelMarketTier>;
  marketHistory: Record<FuelType, number[]>;
  marketTimerSec: number;
  dayTimeHours: number; // 0..24
  activeWeather: ActiveWeather;
  weatherTimerSec: number;
  starRating: number; // 1.0..5.0
  activeContract: FleetContractState | null;
  contractBuffSec: number;
  upgrades: Record<LegacyStationUpgradeId, number>;
  staff: Record<LegacyStaffId, number>;
  facilities: Record<FacilityId, number>;
  missionIndex: number;
  claimedAchievements: string[];
  stats: GameStatsV2;
  settings: GameSettingsV2;
}

export type StationExpansionTier = 1 | 2 | 3 | 4;

export interface StationExpansionDef {
  tier: StationExpansionTier;
  name: string;
  shortLabel: string;
  description: string;
  cost: number;
  worldW: number;
  worldH: number;
  maxPumps: number;
  trafficMult: number;
  profitMult: number;
  evSlotCount: number;
  carWashSlotCount: number;
  tireSlotCount: number;
  highlights: string[];
}

export interface SaveDataV3 extends Omit<SaveDataV2, 'version' | 'stats' | 'settings'> {
  version: 3;
  competitor: CompetitorState;
  loyalty: LoyaltyState;
  staffOps: StaffOpsStateV3;
  stats: GameStats;
  settings: GameSettings;
}

export interface SaveDataV4 extends Omit<SaveDataV3, 'version'> {
  version: 4;
  stationExpansion: StationExpansionTier;
}

export interface SaveDataV5 extends Omit<SaveDataV4, 'version' | 'staff' | 'staffOps'> {
  version: 5;
  staff: Record<LegacyStaffIdV5, number>;
  staffOps: StaffOpsStateV5;
  investments: Record<LegacyInvestmentIdV5, number>;
}

export interface SaveDataV6
  extends Omit<SaveDataV5, 'version' | 'upgrades' | 'staff' | 'staffOps' | 'investments'> {
  version: 6;
  officeLevel: number;
  rearLandUnlocked: boolean;
  westLayout?: 'parallel';
  westSouthUnlocked?: boolean;
  rearFacilities: Record<RearFacilityId, number>;
  loan: LoanState;
  upgrades: Record<StationUpgradeId, number>;
  staff: Record<StaffId, number>;
  staffOps: StaffOpsState;
  investments: Record<InvestmentId, number>;
  brandColor: BrandColorId;
  unlockedBrandColors: BrandColorId[];
  facilitySubUpgrades: Record<FacilitySubUpgradeId, number>;
  facilityPricing: Record<FacilityId, FacilityPriceTier>;
  facilityStats: Record<FacilityId, FacilityStatRecord>;
  dayCount?: number;
  eastWingUnlocked?: boolean;
  hospitality?: Record<HospitalityFacilityId, number>;
  supplies?: SupplyState;
  architecture?: import('./architecture').Architecture;
  serviceCenter?: import("./serviceOrders").Center;
  layout3d?: import('../game/three/layout').Layout;
  editing3d?: boolean;
  motelGuestsCheckedIn?: number;
  staffRoster?: StaffMember[];
  vehicleCatalog?: Record<VehicleCatalogId, VehicleCatalogEntry>;
  vehicleGallery3d?: Record<string, VehicleCatalogEntry>;
  lastDailyReport?: DailyZReport | null;
  dailyHistory?: DailyZReport[];
  dailyTracker?: DailyTrackerState;
  achievementUnlockedAt?: Record<string, string>;
  decorations?: Partial<Record<DecorSlotId, DecorationId>>;
  ownedDecorations?: DecorationId[];
  truckPark?: TruckParkState;
  corporateSla?: CorporateSlaState;
  regulars3d?: import('../game/three/regulars.js').RegularRecord[];
  rareLooks3d?: string[];
}

export type SaveData = SaveDataV6;

export interface RuntimeGameState extends SaveDataV6 {
  dayCount: number;
  eastWingUnlocked: boolean;
  hospitality: Record<HospitalityFacilityId, number>;
  supplies: SupplyState;
  staffRoster: StaffMember[];
  vehicleCatalog: Record<VehicleCatalogId, VehicleCatalogEntry>;
  lastDailyReport: DailyZReport | null;
  dailyHistory: DailyZReport[];
  achievementUnlockedAt: Record<string, string>;
  decorations: Partial<Record<DecorSlotId, DecorationId>>;
  ownedDecorations: DecorationId[];
  truckPark: TruckParkState;
  corporateSla: CorporateSlaState;
  dailyTracker: DailyTrackerState;
  motelGuestsCheckedIn: number;
  supplyTruckActive: boolean;
  lastDawnCheckoutDay: number;
  lastShiftPeriod: 'day' | 'night';
  started: boolean;
  activeTab: TabId;
  activeEvent: ActiveDynamicEvent | null;
  nextEventCooldownSec: number;
  comboCount: number;
  comboTimerSec: number;
  overdriveCharge: number; // 0..100
  overdriveTimerSec: number; // 0..10
  pendingDecision: ManagerDecisionState | null;
  nextDecisionCooldownSec: number;
  prepaidFuel?: Partial<Record<FuelType, number>>;
  prepaidSupplies?: Partial<SupplyState>;
  tankerActive: boolean;
  tankerStage: 'idle' | 'arriving' | 'refilling' | 'leaving';
  tankerFuelTarget: FuelType | 'all';
  currentIncomePerSec: number;
  recentRevenueBucket: number;
  offlineEarnedPending: number;
  offlineAwaySec: number;
  hasExistingSave: boolean;
}

export interface UpgradeDef<TId extends string = string> {
  id: TId;
  name: string;
  description: string;
  icon: string;
  baseCost: number;
  costMultiplier: number;
  maxLevel: number;
  effectText: (level: number) => string;
}

export interface BranchDef {
  id: string;
  city: string;
  badge: string;
  multiplier: number;
  unlockTotalEarned: number;
  tagline: string;
}

export interface MissionDef {
  id: string;
  title: string;
  reward: number;
  target: number;
  progress: (state: RuntimeGameState) => number;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  icon: string;
  reward: number;
  check: (state: RuntimeGameState) => boolean;
  progress?: (state: RuntimeGameState) => { current: number; target: number; unit?: string } | null;
}

export interface DynamicEventDef {
  id: DynamicEventId;
  title: string;
  subtitle: string;
  icon: string;
  durationSec: number;
  accent: string;
}
