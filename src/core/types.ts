export type FuelType = 'benzin' | 'dizel' | 'lpg';
export type PricingPolicy = 'economic' | 'balanced' | 'premium';
export type FuelMarketTier = 'cheap' | 'normal' | 'expensive';
export type QualityPreset = 'high' | 'balanced' | 'battery';
export type TimeLockMode = 'auto' | 'day' | 'night';
export type WeatherMode = 'auto' | 'sunny' | 'rain';
export type ActiveWeather = 'sunny' | 'rain';
export type GameSpeed = 1 | 1.5;
export type OrientationMode = 'auto' | 'portrait';
export type TabId = 'station' | 'staff' | 'facilities' | 'stats' | 'settings';
export type VehicleKind = 'sedan' | 'suv' | 'minibus' | 'vip' | 'bus' | 'truck' | 'ev';

export type DynamicEventId =
  | 'holiday_traffic'
  | 'golden_hour'
  | 'vip_convoy'
  | 'tanker_discount';

export type StationUpgradeId =
  | 'pumps'
  | 'turboNozzle'
  | 'fuelQuality'
  | 'tankCapacity'
  | 'solarRoof'
  | 'autoTanker';

export type StaffId = 'attendant' | 'cashier' | 'ledSign' | 'manager';

export type FacilityId =
  | 'market'
  | 'carWash'
  | 'tireService'
  | 'evCharger'
  | 'highwayCafe';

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

export interface GameSettings extends GameSettingsV1 {
  ambientVolume: number;
  hapticsEnabled: boolean;
  orientationMode: OrientationMode;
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

export interface GameStats extends GameStatsV1 {
  evCharged: number;
  carsWashed: number;
  tiresServiced: number;
  spillsCleaned: number;
  contractsCompleted: number;
  decisionsMade: number;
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
  upgrades: Record<StationUpgradeId, number>;
  staff: Record<StaffId, number>;
  facilities: Record<FacilityId, number>;
  missionIndex: number;
  claimedAchievements: string[];
  stats: GameStatsV1;
  settings: GameSettingsV1;
}

export interface SaveDataV2 {
  version: 2;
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
  upgrades: Record<StationUpgradeId, number>;
  staff: Record<StaffId, number>;
  facilities: Record<FacilityId, number>;
  missionIndex: number;
  claimedAchievements: string[];
  stats: GameStats;
  settings: GameSettings;
}

export type SaveData = SaveDataV2;

export interface RuntimeGameState extends SaveDataV2 {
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
}

export interface DynamicEventDef {
  id: DynamicEventId;
  title: string;
  subtitle: string;
  icon: string;
  durationSec: number;
  accent: string;
}
