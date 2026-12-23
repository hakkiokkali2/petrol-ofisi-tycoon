export type PricingPolicy = 'economic' | 'balanced' | 'premium';
export type FuelMarketTier = 'cheap' | 'normal' | 'expensive';
export type QualityPreset = 'high' | 'balanced' | 'battery';
export type TimeLockMode = 'auto' | 'day' | 'night';
export type WeatherMode = 'auto' | 'sunny' | 'rain';
export type ActiveWeather = 'sunny' | 'rain';
export type GameSpeed = 1 | 1.5;
export type TabId = 'station' | 'staff' | 'facilities' | 'stats' | 'settings';
export type VehicleKind = 'sedan' | 'suv' | 'minibus' | 'vip';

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

export interface GameSettings {
  soundEnabled: boolean;
  soundVolume: number;
  quality: QualityPreset;
  timeLock: TimeLockMode;
  weatherMode: WeatherMode;
  gameSpeed: GameSpeed;
  reduceMotion: boolean;
}

export interface GameStats {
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
  stats: GameStats;
  settings: GameSettings;
}

export interface RuntimeGameState extends SaveDataV1 {
  started: boolean;
  activeTab: TabId;
  activeEvent: ActiveDynamicEvent | null;
  nextEventCooldownSec: number;
  comboCount: number;
  comboTimerSec: number;
  tankerActive: boolean;
  tankerStage: 'idle' | 'arriving' | 'refilling' | 'leaving';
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
