import type {
  AchievementDef,
  AdBudgetTierDef,
  BranchDef,
  CampaignDef,
  CampaignId,
  CorporateFleetOfferDef,
  CorporateFleetOfferId,
  CorporateSlaState,
  DynamicEventDef,
  DynamicEventId,
  FacilityId,
  FacilityPriceTier,
  FacilitySubUpgradeDef,
  FacilitySubUpgradeId,
  FuelMarketTier,
  FuelType,
  InvestmentId,
  LoyaltyTierDef,
  ManagerDecisionOption,
  MissionDef,
  PricingPolicy,
  ShiftMode,
  ShiftModeDef,
  StaffId,
  StationUpgradeId,
  TruckParkState,
  UpgradeDef,
  VehicleKind,
  VehicleSpec,
} from '../types';

export const FUEL_TYPE_LIST: FuelType[] = ['benzin', 'dizel', 'lpg'];

export const FUEL_TYPES: Record<
  FuelType,
  {
    id: FuelType;
    label: string;
    short: string;
    color: string;
    hex: number;
    baseRetail: number;
    baseRevenuePerLiter: number;
    baseWholesale: number;
    hatchY: number;
  }
> = {
  benzin: {
    id: 'benzin',
    label: 'Benzin',
    short: 'B',
    color: '#16a34a',
    hex: 0x16a34a,
    baseRetail: 44.9,
    baseRevenuePerLiter: 2.95,
    baseWholesale: 0.56,
    hatchY: 316,
  },
  dizel: {
    id: 'dizel',
    label: 'Dizel',
    short: 'D',
    color: '#d97706',
    hex: 0xd97706,
    baseRetail: 43.8,
    baseRevenuePerLiter: 2.8,
    baseWholesale: 0.52,
    hatchY: 346,
  },
  lpg: {
    id: 'lpg',
    label: 'LPG',
    short: 'L',
    color: '#0284c7',
    hex: 0x0284c7,
    baseRetail: 26.4,
    baseRevenuePerLiter: 2.15,
    baseWholesale: 0.36,
    hatchY: 376,
  },
};

export function createSeededMarketHistory(): Record<FuelType, number[]> {
  return {
    benzin: [0.96, 1.02, 1.08, 1.04, 0.99, 0.94, 0.91, 0.96, 1.03, 1.05, 1.01, 1.0],
    dizel: [1.06, 1.01, 0.94, 0.88, 0.82, 0.79, 0.74, 0.71, 0.72, 0.7, 0.69, 0.68],
    lpg: [0.92, 0.95, 1.01, 1.07, 1.12, 1.09, 1.04, 0.98, 0.95, 0.97, 0.99, 1.0],
  };
}

export const PRICING_POLICIES: Record<
  PricingPolicy,
  {
    id: PricingPolicy;
    label: string;
    shortDesc: string;
    totemPrice: number;
    revenueMult: number;
    spawnRateMult: number;
    vipChanceMult: number;
    tipMult: number;
  }
> = {
  economic: {
    id: 'economic',
    label: 'Ekonomik',
    shortDesc: '+%35 araç akışı',
    totemPrice: 41.5,
    revenueMult: 0.86,
    spawnRateMult: 1.35,
    vipChanceMult: 0.75,
    tipMult: 0.9,
  },
  balanced: {
    id: 'balanced',
    label: 'Dengeli',
    shortDesc: 'İdeal kâr & hız',
    totemPrice: 44.9,
    revenueMult: 1.0,
    spawnRateMult: 1.0,
    vipChanceMult: 1.0,
    tipMult: 1.0,
  },
  premium: {
    id: 'premium',
    label: 'Premium',
    shortDesc: '+%28 kâr & 2.2x VIP',
    totemPrice: 49.4,
    revenueMult: 1.28,
    spawnRateMult: 0.82,
    vipChanceMult: 2.2,
    tipMult: 1.35,
  },
};

export const FUEL_MARKET_TIERS: Record<
  FuelMarketTier,
  {
    id: FuelMarketTier;
    label: string;
    costMult: number;
    color: string;
    trend: 'down' | 'flat' | 'up';
  }
> = {
  cheap: {
    id: 'cheap',
    label: 'Ucuz',
    costMult: 0.68,
    color: '#22c55e',
    trend: 'down',
  },
  normal: {
    id: 'normal',
    label: 'Normal',
    costMult: 1.0,
    color: '#f5b841',
    trend: 'flat',
  },
  expensive: {
    id: 'expensive',
    label: 'Pahalı',
    costMult: 1.36,
    color: '#ef4444',
    trend: 'up',
  },
};

export const VEHICLE_SPECS: Record<VehicleKind, VehicleSpec> = {
  sedan: {
    kind: 'sedan',
    label: 'Sedan',
    fuelMin: 18,
    fuelMax: 28,
    revenueBonus: 1.0,
    tipBonus: 1.0,
    speed: 138,
    length: 52,
    width: 26,
  },
  suv: {
    kind: 'suv',
    label: 'SUV',
    fuelMin: 28,
    fuelMax: 40,
    revenueBonus: 1.15,
    tipBonus: 1.2,
    speed: 126,
    length: 58,
    width: 29,
  },
  minibus: {
    kind: 'minibus',
    label: 'Minibüs',
    fuelMin: 38,
    fuelMax: 52,
    revenueBonus: 1.25,
    tipBonus: 1.1,
    speed: 112,
    length: 66,
    width: 30,
  },
  vip: {
    kind: 'vip',
    label: 'VIP Spor',
    fuelMin: 24,
    fuelMax: 34,
    revenueBonus: 2.35,
    tipBonus: 2.6,
    speed: 162,
    length: 56,
    width: 27,
  },
  bus: {
    kind: 'bus',
    label: 'Tur Otobüsü',
    fuelMin: 70,
    fuelMax: 95,
    revenueBonus: 1.55,
    tipBonus: 1.4,
    speed: 98,
    length: 78,
    width: 32,
  },
  truck: {
    kind: 'truck',
    label: 'Ağır TIR',
    fuelMin: 85,
    fuelMax: 115,
    revenueBonus: 1.75,
    tipBonus: 1.5,
    speed: 92,
    length: 84,
    width: 33,
  },
  ev: {
    kind: 'ev',
    label: 'Elektrikli Araç',
    fuelMin: 0,
    fuelMax: 0,
    revenueBonus: 1.4,
    tipBonus: 1.35,
    speed: 144,
    length: 54,
    width: 27,
  },
  taxi: {
    kind: 'taxi',
    label: 'Ticari Taksi',
    fuelMin: 20,
    fuelMax: 30,
    revenueBonus: 1.22,
    tipBonus: 1.35,
    speed: 148,
    length: 53,
    width: 26,
    isSpecial: true,
    isPriority: false,
  },
  courier: {
    kind: 'courier',
    label: 'Kurye Vanı',
    fuelMin: 24,
    fuelMax: 34,
    revenueBonus: 1.28,
    tipBonus: 1.3,
    speed: 152,
    length: 56,
    width: 27,
    isSpecial: true,
    isPriority: false,
  },
  influencer: {
    kind: 'influencer',
    label: 'Fenomen Araç',
    fuelMin: 26,
    fuelMax: 38,
    revenueBonus: 1.85,
    tipBonus: 2.2,
    speed: 156,
    length: 56,
    width: 28,
    isSpecial: true,
    isPriority: false,
  },
  ambulance: {
    kind: 'ambulance',
    label: 'Acil Ambulans',
    fuelMin: 34,
    fuelMax: 46,
    revenueBonus: 1.45,
    tipBonus: 1.65,
    speed: 170,
    length: 64,
    width: 30,
    isSpecial: true,
    isPriority: true,
  },
  police: {
    kind: 'police',
    label: 'Polis Devriyesi',
    fuelMin: 24,
    fuelMax: 36,
    revenueBonus: 1.4,
    tipBonus: 1.55,
    speed: 168,
    length: 55,
    width: 27,
    isSpecial: true,
    isPriority: true,
  },
};

export function isPriorityVehicle(kind: VehicleKind): boolean {
  return kind === 'ambulance' || kind === 'police';
}

export function isSpecialCustomer(kind: VehicleKind): boolean {
  return (
    kind === 'taxi' ||
    kind === 'courier' ||
    kind === 'influencer' ||
    kind === 'ambulance' ||
    kind === 'police'
  );
}

export const AD_BUDGET_TIERS: AdBudgetTierDef[] = [
  {
    level: 0,
    label: 'Kapalı',
    desc: 'Aktif reklam yayını yok.',
    costPerSec: 0,
    shareGainPerMin: 0,
    trafficMult: 1.0,
  },
  {
    level: 1,
    label: 'Yerel İlan',
    desc: 'Mahalle ve sürücü duraklarında broşür (+%7 trafik).',
    costPerSec: 2.5,
    shareGainPerMin: 1.1,
    trafficMult: 1.07,
  },
  {
    level: 2,
    label: 'Radyo Spotu',
    desc: 'Trafik radyosunda saatlik anons (+%15 trafik).',
    costPerSec: 7.0,
    shareGainPerMin: 2.3,
    trafficMult: 1.15,
  },
  {
    level: 3,
    label: 'Otoyol Panosu',
    desc: 'Gişe öncesi ışıklı dev pano (+%24 trafik).',
    costPerSec: 16.0,
    shareGainPerMin: 3.8,
    trafficMult: 1.24,
  },
  {
    level: 4,
    label: 'Şehir Ağı',
    desc: 'Şehir geneli dijital ekran ağı (+%35 trafik).',
    costPerSec: 32.0,
    shareGainPerMin: 5.6,
    trafficMult: 1.35,
  },
];

export const CAMPAIGN_DEFS: Record<CampaignId, CampaignDef> = {
  weekend_discount: {
    id: 'weekend_discount',
    title: 'Hafta Sonu İndirimi',
    desc: 'Kısa süreli yakıt indirimi ile yüksek sürücü akışı oluşturur.',
    icon: 'tag',
    cost: 320,
    durationSec: 60,
    discountMult: 0.92,
    trafficMult: 1.32,
    shareGainPerMin: 3.2,
  },
  night_drivers: {
    id: 'night_drivers',
    title: 'Gece Sürücüleri',
    desc: 'Uzun yol ve gece sürücülerine özel mola kampanyası başlatır.',
    icon: 'moon',
    cost: 480,
    durationSec: 75,
    discountMult: 0.96,
    trafficMult: 1.24,
    shareGainPerMin: 4.0,
  },
  local_radio: {
    id: 'local_radio',
    title: 'Yerel Radyo Maratonu',
    desc: 'Bölge genelinde marka bilinirliğini ve pazar payını hızla artırır.',
    icon: 'radio',
    cost: 760,
    durationSec: 90,
    discountMult: 1.0,
    trafficMult: 1.28,
    shareGainPerMin: 5.5,
  },
  price_war_counter: {
    id: 'price_war_counter',
    title: 'Fiyat Savaşı Karşı Hamlesi',
    desc: 'Rakip fiyat savaşının etkisini kırar ve pazar payını hızla toparlar.',
    icon: 'shield',
    cost: 620,
    durationSec: 55,
    discountMult: 0.9,
    trafficMult: 1.38,
    shareGainPerMin: 7.5,
  },
};

export const CAMPAIGN_LIST: CampaignDef[] = [
  CAMPAIGN_DEFS.weekend_discount,
  CAMPAIGN_DEFS.night_drivers,
  CAMPAIGN_DEFS.local_radio,
  CAMPAIGN_DEFS.price_war_counter,
];

export const LOYALTY_TIERS: LoyaltyTierDef[] = [
  {
    tier: 0,
    label: 'Kapalı',
    desc: 'Sadakat kartı programı henüz aktif değil.',
    upgradeCost: 0,
    discountPct: 0,
    trafficBonus: 0,
    tipBonus: 0,
    priceWarShield: 0,
  },
  {
    tier: 1,
    label: 'Bronz Kart',
    desc: 'Düzenli sürücüler puan biriktirir (+%8 trafik, +%10 bahşiş).',
    upgradeCost: 550,
    discountPct: 3,
    trafficBonus: 0.08,
    tipBonus: 0.1,
    priceWarShield: 0.15,
  },
  {
    tier: 2,
    label: 'Gümüş Kart',
    desc: 'Haftalık üyelere ekstra avantaj (+%16 trafik, +%20 bahşiş).',
    upgradeCost: 1450,
    discountPct: 5,
    trafficBonus: 0.16,
    tipBonus: 0.2,
    priceWarShield: 0.3,
  },
  {
    tier: 3,
    label: 'Altın Kart',
    desc: 'Sadık filo ve yerel sürücü ağı (+%25 trafik, +%32 bahşiş).',
    upgradeCost: 3400,
    discountPct: 7,
    trafficBonus: 0.25,
    tipBonus: 0.32,
    priceWarShield: 0.48,
  },
  {
    tier: 4,
    label: 'Platin Kulüp',
    desc: 'Zirve müşteri bağlılığı ve güçlü fiyat savaşı kalkanı.',
    upgradeCost: 7800,
    discountPct: 10,
    trafficBonus: 0.35,
    tipBonus: 0.45,
    priceWarShield: 0.65,
  },
];

export const GAME_DAY_DURATION_SEC = 180;
export const DAILY_HISTORY_MAX_DAYS = 7;
export const STAFF_MAX_LEVEL = 5;
export const STAFF_LEVEL_BONUS_STEP_PCT = 10;
export const STAFF_SALARY_LEVEL_STEP = 0.05;

export const STAFF_DAILY_BASE_SALARY: Record<StaffId, number> = {
  attendant: 150,
  cashier: 175,
  barista: 175,
  ledSign: 200,
  security: 225,
  warehouseClerk: 225,
  valet: 250,
  technician: 300,
  detailer: 300,
  manager: 500,
};

export interface StaffRoleMeta {
  title: string;
  bonusLabel: string;
  trainingEffect: string;
}

export const STAFF_ROLE_META: Record<StaffId, StaffRoleMeta> = {
  attendant: {
    title: 'Pompacı',
    bonusLabel: 'Dolum performansı',
    trainingEffect: 'Ekip verimini +%3/seviye artırır ve yakıt ikmalini hızlandırır.',
  },
  cashier: {
    title: 'Kasiyer',
    bonusLabel: 'Kasa gelir katkısı',
    trainingEffect: 'Kasiyer pasif gelirini +%12/seviye ve genel verimi +%3/seviye artırır.',
  },
  ledSign: {
    title: 'Tabela Uzmanı',
    bonusLabel: 'Müşteri çekme etkisi',
    trainingEffect: 'Genel istasyon verimini +%3/seviye artırır.',
  },
  manager: {
    title: 'İstasyon Müdürü',
    bonusLabel: 'Yönetim verimliliği',
    trainingEffect: 'Genel istasyon verimini +%3/seviye artırır ve saha koordinasyonunu güçlendirir.',
  },
  technician: {
    title: 'Teknisyen',
    bonusLabel: 'Teknik bakım performansı',
    trainingEffect: 'Genel istasyon verimini +%3/seviye artırır ve teknik operasyonu hızlandırır.',
  },
  security: {
    title: 'Güvenlik',
    bonusLabel: 'Güvenlik koruma etkisi',
    trainingEffect: 'Genel istasyon verimini +%3/seviye artırır ve vardiya disiplinini güçlendirir.',
  },
  detailer: {
    title: 'Detay Uzmanı',
    bonusLabel: 'Araç detaylandırma',
    trainingEffect: 'Genel istasyon verimini +%3/seviye artırır ve servis kalitesini destekler.',
  },
  barista: {
    title: 'Barista',
    bonusLabel: 'Kafe gelir katkısı',
    trainingEffect: 'Barista pasif gelirini +%12/seviye ve genel verimi +%3/seviye artırır.',
  },
  valet: {
    title: 'Vale',
    bonusLabel: 'Vale hizmet performansı',
    trainingEffect: 'Otopark devir hızını +%10, park bahşişini +%12 ve genel verimi +%3/seviye artırır.',
  },
  warehouseClerk: {
    title: 'Depo Görevlisi',
    bonusLabel: 'Depo ve tedarik indirimi',
    trainingEffect: 'Genel istasyon verimini +%3/seviye artırır ve stok takibini hızlandırır.',
  },
};

export const SHIFT_MODES: Record<ShiftMode, ShiftModeDef> = {
  standard: {
    id: 'standard',
    label: 'Standart Vardiya',
    desc: 'Dengeli çalışma temposu. Temel günlük personel maaşları geçerlidir, ek vardiya primi yoktur.',
    speedMult: 1.0,
    profitMult: 1.0,
    salaryMult: 1.0,
    shiftPremiumPct: 0,
  },
  double: {
    id: 'double',
    label: 'Çift Vardiya',
    desc: 'Dengeli hız artışı (+%12); günlük personel maaşlarına +%15 vardiya primi eklenir.',
    speedMult: 1.12,
    profitMult: 1.08,
    salaryMult: 1.15,
    shiftPremiumPct: 15,
  },
  extended: {
    id: 'extended',
    label: 'Yoğun Mesai',
    desc: 'Yüksek dolum ve hizmet hızı (+%22); günlük personel maaşlarına +%25 mesai primi eklenir.',
    speedMult: 1.22,
    profitMult: 1.12,
    salaryMult: 1.25,
    shiftPremiumPct: 25,
  },
};

export const STAFF_TRAINING_MAX_LEVEL = 3;

export const STAFF_ID_LIST: readonly StaffId[] = [
  'attendant',
  'cashier',
  'ledSign',
  'manager',
  'technician',
  'security',
  'detailer',
  'barista',
  'valet',
  'warehouseClerk',
];

export const STAFF_TRAINING_BASE_COST: Record<StaffId, number> = {
  attendant: 420,
  cashier: 520,
  ledSign: 600,
  manager: 950,
  technician: 680,
  security: 760,
  detailer: 840,
  barista: 720,
  valet: 700,
  warehouseClerk: 780,
};

export const STAFF_EXPANSION_CAPS: Record<StaffId, readonly [number, number, number, number]> = {
  attendant: [4, 5, 6, 8],
  cashier: [3, 4, 5, 6],
  technician: [2, 3, 4, 6],
  security: [2, 3, 4, 6],
  detailer: [2, 3, 4, 6],
  barista: [2, 3, 4, 6],
  manager: [2, 3, 4, 5],
  ledSign: [2, 3, 4, 5],
  valet: [1, 2, 3, 4],
  warehouseClerk: [1, 2, 3, 4],
};

export function getParkingCapacity(level: number): number {
  const safe = Number.isFinite(level) ? Math.floor(level) : 0;
  if (safe <= 0) return 0;
  return Math.min(6, safe + 1);
}

export const STATION_UPGRADES: UpgradeDef<StationUpgradeId>[] = [
  {
    id: 'pumps',
    name: 'Yeni Pompa Peronu',
    description: 'Yeni bir akaryakıt peronu açarak aynı anda daha fazla araca hizmet ver.',
    icon: 'pump',
    baseCost: 220,
    costMultiplier: 3.1,
    maxLevel: 6,
    effectText: (lvl) => `${lvl} / 6 Peron Aktif`,
  },
  {
    id: 'turboNozzle',
    name: 'Turbo Yakıt Başlığı',
    description: 'Pompa dolum hızını artırır.',
    icon: 'bolt',
    baseCost: 140,
    costMultiplier: 1.65,
    maxLevel: 10,
    effectText: (lvl) => `+%${lvl * 18} Dolum Hızı`,
  },
  {
    id: 'fuelQuality',
    name: 'Premium Yakıt Katkısı',
    description: 'Litre başına kâr marjını ve müşteri bahşişini yükseltir.',
    icon: 'drop',
    baseCost: 180,
    costMultiplier: 1.72,
    maxLevel: 10,
    effectText: (lvl) => `+%${lvl * 20} Litre Kârı`,
  },
  {
    id: 'tankCapacity',
    name: 'Yeraltı Yakıt Tankı',
    description: 'Benzin, Dizel ve LPG depolarının her birinin kapasitesini artırır.',
    icon: 'tank',
    baseCost: 210,
    costMultiplier: 1.75,
    maxLevel: 8,
    effectText: (lvl) => `${300 + lvl * 150} L x 3 Depo`,
  },
  {
    id: 'solarRoof',
    name: 'Güneş Paneli Çatısı',
    description: 'Kanopi üstüne güneş panelleri ekler; tanker maliyetini düşürür ve pasif tasarruf sağlar.',
    icon: 'solar',
    baseCost: 480,
    costMultiplier: 2.15,
    maxLevel: 5,
    effectText: (lvl) => (lvl === 0 ? 'Kurulu Değil' : `-%${lvl * 6} Tanker • +₺${lvl * 8}/sn`),
  },
  {
    id: 'autoTanker',
    name: 'Otomatik Tanker Sevk',
    description: 'Herhangi bir depo %28 altına inince tankeri otomatik çağırır ve toptan indirim sağlar.',
    icon: 'truck',
    baseCost: 650,
    costMultiplier: 2.6,
    maxLevel: 3,
    effectText: (lvl) => (lvl === 0 ? 'Manuel Çağrı' : `Oto Sevk • -%${lvl * 7} Maliyet`),
  },
  {
    id: 'parkingLot',
    name: 'Otopark',
    description: 'Sağ alana ücretli otopark kurar; kapasite, park ücreti ve market/kafe satış bonusu artar.',
    icon: 'parking',
    baseCost: 18_000,
    costMultiplier: 2.35,
    maxLevel: 5,
    effectText: (lvl) =>
      lvl === 0
        ? 'Kurulu Değil'
        : `${getParkingCapacity(lvl)} Araç Kapasite • +%${Math.round(10 + (Math.min(5, lvl) - 1) * 2.5)} Market/Kafe`,
  },
  {
    id: 'airWater',
    name: 'Hava & Su İstasyonu',
    description:
      'Sol üst alana Hava & Su ünitesi kurar. Çok düşük ücretle lastik/su hizmeti sunarak müşteri memnuniyetini ve puanı yükseltir.',
    icon: 'airWater',
    baseCost: 12_000,
    costMultiplier: 2.35,
    maxLevel: 3,
    effectText: (lvl) =>
      lvl === 0
        ? 'Kurulu Değil'
        : `₺${lvl * 5} Hizmet • +${(lvl * 0.18).toFixed(2).replace('.', ',')} Yıldız`,
  },
];

export const STAFF_UPGRADES: UpgradeDef<StaffId>[] = [
  {
    id: 'attendant',
    name: 'Pompacı Ekibi',
    description: 'Sahada araçlara koşan görevliler dolumu hızlandırır ve otomatik bahşiş kazandırır.',
    icon: 'worker',
    baseCost: 260,
    costMultiplier: 2.35,
    maxLevel: 8,
    effectText: (lvl) => `${lvl} / 8 Sahada Görevli`,
  },
  {
    id: 'cashier',
    name: 'Hızlı Kasiyer',
    description: 'Ödeme işlemlerini hızlandırır, market ve yakıt kasasına düzenli gelir katar.',
    icon: 'cashier',
    baseCost: 340,
    costMultiplier: 1.85,
    maxLevel: 6,
    effectText: (lvl) => (lvl === 0 ? 'Yok' : `+%${lvl * 12} Kasa • +₺${lvl * 6}/sn`),
  },
  {
    id: 'ledSign',
    name: 'Konforlu Petrol Ofisi Tabelası',
    description: 'Sağ alt girişteki ışıklı karşılama tabelasını güçlendirir; müşteri akışı ve VIP oranını artırır.',
    icon: 'sign',
    baseCost: 420,
    costMultiplier: 2.0,
    maxLevel: 5,
    effectText: (lvl) => (lvl === 0 ? 'Standart Tabela' : `+%${lvl * 14} Trafik & VIP`),
  },
  {
    id: 'manager',
    name: 'İstasyon Müdürü',
    description: 'Arızalı pompaları otomatik tamir eder, tüm gelirleri ve çevrimdışı kazancı büyütür.',
    icon: 'manager',
    baseCost: 850,
    costMultiplier: 2.25,
    maxLevel: 5,
    effectText: (lvl) => (lvl === 0 ? 'Yok' : `Oto Tamir • +%${lvl * 14} Kâr`),
  },
  {
    id: 'technician',
    name: 'Bakım Teknisyeni',
    description: 'Pompa arızalarını azaltır, oto-tamir ve dökülme temizliğini hızlandırır.',
    icon: 'technician',
    baseCost: 520,
    costMultiplier: 2.05,
    maxLevel: 6,
    effectText: (lvl) => (lvl === 0 ? 'Yok' : `+%${lvl * 18} Arıza Aralığı • +%${lvl * 15} Tamir`),
  },
  {
    id: 'security',
    name: 'Güvenlik Görevlisi',
    description: 'Gece müşteri sabrını korur, VIP önceliğini ve yıldız kazancını artırır.',
    icon: 'security',
    baseCost: 680,
    costMultiplier: 2.1,
    maxLevel: 6,
    effectText: (lvl) => (lvl === 0 ? 'Yok' : `+%${lvl * 12} VIP • +%${lvl * 8} Puan`),
  },
  {
    id: 'detailer',
    name: 'Yıkama & Detay Uzmanı',
    description: 'Oto yıkama, lastik bakımı ve EV şarj işlemlerini hızlandırır ve gelirini artırır.',
    icon: 'detailer',
    baseCost: 790,
    costMultiplier: 2.15,
    maxLevel: 6,
    effectText: (lvl) => (lvl === 0 ? 'Yok' : `+%${lvl * 10} Hız • +%${lvl * 15} Servis Geliri`),
  },
  {
    id: 'barista',
    name: 'Barista & Market Şefi',
    description: 'Market ve kafe yaya alışverişlerini büyütür, kasaya sürekli pasif gelir katar.',
    icon: 'barista',
    baseCost: 620,
    costMultiplier: 2.0,
    maxLevel: 6,
    effectText: (lvl) => (lvl === 0 ? 'Yok' : `+%${lvl * 18} Market/Kafe • +₺${lvl * 14}/sn`),
  },
  {
    id: 'valet',
    name: 'Vale',
    description: 'Otopark giriş-çıkış hızını ve araç başı park bahşişini artırır.',
    icon: 'valet',
    baseCost: 920,
    costMultiplier: 2.2,
    maxLevel: 4,
    effectText: (lvl) =>
      lvl === 0 ? 'Yok' : `+%${lvl * 20} Park Hızı • +%${lvl * 22} Park Bahşişi`,
  },
  {
    id: 'warehouseClerk',
    name: 'Depo & Tedarik Görevlisi',
    description:
      'Dükkan stokları %25 altına inince otomatik tedarik kamyoneti çağırır ve toptan indirim sağlar.',
    icon: 'warehouse',
    baseCost: 950,
    costMultiplier: 1.72,
    maxLevel: 4,
    effectText: (lvl) =>
      lvl === 0 ? 'Yok' : `Oto Tedarik • -%${lvl * 6} Toptan Stok`,
  },
];

export const STAFF_DEFS: Record<
  StaffId,
  UpgradeDef<StaffId> & { baseDailySalary: number; wagePerMin: number }
> = {
  attendant: { ...STAFF_UPGRADES[0], baseDailySalary: STAFF_DAILY_BASE_SALARY.attendant, wagePerMin: Math.round((STAFF_DAILY_BASE_SALARY.attendant / (GAME_DAY_DURATION_SEC / 60)) * 100) / 100 },
  cashier: { ...STAFF_UPGRADES[1], baseDailySalary: STAFF_DAILY_BASE_SALARY.cashier, wagePerMin: Math.round((STAFF_DAILY_BASE_SALARY.cashier / (GAME_DAY_DURATION_SEC / 60)) * 100) / 100 },
  ledSign: { ...STAFF_UPGRADES[2], baseDailySalary: STAFF_DAILY_BASE_SALARY.ledSign, wagePerMin: Math.round((STAFF_DAILY_BASE_SALARY.ledSign / (GAME_DAY_DURATION_SEC / 60)) * 100) / 100 },
  manager: { ...STAFF_UPGRADES[3], baseDailySalary: STAFF_DAILY_BASE_SALARY.manager, wagePerMin: Math.round((STAFF_DAILY_BASE_SALARY.manager / (GAME_DAY_DURATION_SEC / 60)) * 100) / 100 },
  technician: { ...STAFF_UPGRADES[4], baseDailySalary: STAFF_DAILY_BASE_SALARY.technician, wagePerMin: Math.round((STAFF_DAILY_BASE_SALARY.technician / (GAME_DAY_DURATION_SEC / 60)) * 100) / 100 },
  security: { ...STAFF_UPGRADES[5], baseDailySalary: STAFF_DAILY_BASE_SALARY.security, wagePerMin: Math.round((STAFF_DAILY_BASE_SALARY.security / (GAME_DAY_DURATION_SEC / 60)) * 100) / 100 },
  detailer: { ...STAFF_UPGRADES[6], baseDailySalary: STAFF_DAILY_BASE_SALARY.detailer, wagePerMin: Math.round((STAFF_DAILY_BASE_SALARY.detailer / (GAME_DAY_DURATION_SEC / 60)) * 100) / 100 },
  barista: { ...STAFF_UPGRADES[7], baseDailySalary: STAFF_DAILY_BASE_SALARY.barista, wagePerMin: Math.round((STAFF_DAILY_BASE_SALARY.barista / (GAME_DAY_DURATION_SEC / 60)) * 100) / 100 },
  valet: { ...STAFF_UPGRADES[8], baseDailySalary: STAFF_DAILY_BASE_SALARY.valet, wagePerMin: Math.round((STAFF_DAILY_BASE_SALARY.valet / (GAME_DAY_DURATION_SEC / 60)) * 100) / 100 },
  warehouseClerk: { ...STAFF_UPGRADES[9], baseDailySalary: STAFF_DAILY_BASE_SALARY.warehouseClerk, wagePerMin: Math.round((STAFF_DAILY_BASE_SALARY.warehouseClerk / (GAME_DAY_DURATION_SEC / 60)) * 100) / 100 },
};

export const FACILITY_UPGRADES: UpgradeDef<FacilityId>[] = [
  {
    id: 'market',
    name: '7/24 Ekspres Market',
    description: 'Sahnede aydınlatmalı market binası açar. Her araç ek market alışverişi bırakır.',
    icon: 'market',
    baseCost: 380,
    costMultiplier: 1.85,
    maxLevel: 8,
    effectText: (lvl) => (lvl === 0 ? 'İnşa Edilmedi' : `Sv.${lvl} • +₺${lvl * 11}/sn`),
  },
  {
    id: 'carWash',
    name: 'Köpüklü Oto Yıkama',
    description: 'Dönen fırçalı ve köpüklü oto yıkama tüneli kurarak yüksek ek gelir elde et.',
    icon: 'carwash',
    baseCost: 820,
    costMultiplier: 1.9,
    maxLevel: 8,
    effectText: (lvl) => (lvl === 0 ? 'İnşa Edilmedi' : `Sv.${lvl} • +₺${lvl * 22}/sn`),
  },
  {
    id: 'tireService',
    name: 'Lastik & Bakım Atölyesi',
    description: 'Hızlı balans ve bakım servisi ile araç başına kârı ve pasif kazancı yükselt.',
    icon: 'wrench',
    baseCost: 1550,
    costMultiplier: 1.95,
    maxLevel: 8,
    effectText: (lvl) => (lvl === 0 ? 'İnşa Edilmedi' : `Sv.${lvl} • +₺${lvl * 38}/sn`),
  },
  {
    id: 'evCharger',
    name: 'EV Hızlı Şarj Ünitesi',
    description: 'Yeni nesil elektrikli araçlar için yüksek voltajlı şarj istasyonu kur.',
    icon: 'ev',
    baseCost: 2900,
    costMultiplier: 2.0,
    maxLevel: 8,
    effectText: (lvl) => (lvl === 0 ? 'İnşa Edilmedi' : `Sv.${lvl} • +₺${lvl * 64}/sn`),
  },
  {
    id: 'highwayCafe',
    name: 'Otoyol Kafe & Teras',
    description: 'Sıcak teraslı kahve durağı ile şubenin prestijini ve pasif gelirini zirveye taşı.',
    icon: 'cafe',
    baseCost: 5400,
    costMultiplier: 2.05,
    maxLevel: 8,
    effectText: (lvl) => (lvl === 0 ? 'İnşa Edilmedi' : `Sv.${lvl} • +₺${lvl * 105}/sn`),
  },
];

export const FACILITY_ID_LIST: readonly FacilityId[] = [
  'market',
  'carWash',
  'tireService',
  'evCharger',
  'highwayCafe',
];

export const FACILITY_PRICE_POLICIES: Record<
  FacilityPriceTier,
  {
    id: FacilityPriceTier;
    label: string;
    flowMult: number;
    revenueMult: number;
    starMult: number;
    summary: string;
  }
> = {
  budget: {
    id: 'budget',
    label: 'Uygun',
    flowMult: 1.3,
    revenueMult: 0.85,
    starMult: 1.1,
    summary: '+%30 Müşteri • +%10 Yıldız • -%15 Sepet',
  },
  normal: {
    id: 'normal',
    label: 'Normal',
    flowMult: 1.0,
    revenueMult: 1.0,
    starMult: 1.0,
    summary: 'Dengeli müşteri ve kâr',
  },
  premium: {
    id: 'premium',
    label: 'Yüksek',
    flowMult: 0.8,
    revenueMult: 1.35,
    starMult: 0.94,
    summary: '+%35 Sepet • -%20 Müşteri',
  },
};

export const FACILITY_SUB_UPGRADE_IDS: readonly FacilitySubUpgradeId[] = [
  'market_sandwich',
  'market_accessories',
  'market_coldDrinks',
  'carwash_wax',
  'carwash_underbody',
  'carwash_interior',
  'tire_nitrogen',
  'tire_oilChange',
  'tire_balancing',
  'ev_ultraDc',
  'ev_canopyLounge',
  'ev_smartGrid',
  'cafe_espresso',
  'cafe_bakery',
  'cafe_patioHeater',
];

export const FACILITY_SUB_UPGRADES: FacilitySubUpgradeDef[] = [
  {
    id: 'market_sandwich',
    facilityId: 'market',
    name: 'Sıcak Sandviç Dolabı',
    description: 'Taze sandviç ve tost vitrini ile market sepet ortalamasını yükseltir.',
    baseCost: 450,
    costMultiplier: 2.15,
    maxLevel: 3,
    revenueBonusPerLevel: 0.16,
    flowBonusPerLevel: 0,
    effectText: (lvl) => (lvl === 0 ? 'Kurulu Değil' : `+%${Math.round(lvl * 16)} Market Geliri`),
  },
  {
    id: 'market_accessories',
    facilityId: 'market',
    name: 'Oto Aksesuar Standı',
    description: 'Silecek, koku ve yol aksesuarları ile yüksek kârlı ek satış sağlar.',
    baseCost: 780,
    costMultiplier: 2.2,
    maxLevel: 3,
    revenueBonusPerLevel: 0.2,
    flowBonusPerLevel: 0,
    effectText: (lvl) => (lvl === 0 ? 'Kurulu Değil' : `+%${Math.round(lvl * 20)} Market Geliri`),
  },
  {
    id: 'market_coldDrinks',
    facilityId: 'market',
    name: 'Soğuk İçecek Reyonu',
    description: 'Geniş içecek dolapları ile hem müşteri akışını hem sepet tutarını artırır.',
    baseCost: 1150,
    costMultiplier: 2.25,
    maxLevel: 3,
    revenueBonusPerLevel: 0.14,
    flowBonusPerLevel: 0.1,
    effectText: (lvl) =>
      lvl === 0 ? 'Kurulu Değil' : `+%${Math.round(lvl * 14)} Gelir • +%${Math.round(lvl * 10)} Müşteri`,
  },
  {
    id: 'carwash_wax',
    facilityId: 'carWash',
    name: 'Cilalı Yıkama',
    description: 'Koruyucu parlak cila programı ile araç başı yıkama ücretini artırır.',
    baseCost: 950,
    costMultiplier: 2.15,
    maxLevel: 3,
    revenueBonusPerLevel: 0.18,
    flowBonusPerLevel: 0,
    effectText: (lvl) => (lvl === 0 ? 'Kurulu Değil' : `+%${Math.round(lvl * 18)} Yıkama Geliri`),
  },
  {
    id: 'carwash_underbody',
    facilityId: 'carWash',
    name: 'Alt Takım Yıkama',
    description: 'Yüksek basınçlı şasi yıkama nozulları ile kapsamlı temizlik paketi sunar.',
    baseCost: 1500,
    costMultiplier: 2.2,
    maxLevel: 3,
    revenueBonusPerLevel: 0.22,
    flowBonusPerLevel: 0,
    effectText: (lvl) => (lvl === 0 ? 'Kurulu Değil' : `+%${Math.round(lvl * 22)} Yıkama Geliri`),
  },
  {
    id: 'carwash_interior',
    facilityId: 'carWash',
    name: 'İç Kuaför',
    description: 'Detaylı iç mekan bakımı ve döşeme temizliği ile premium yıkama geliri üretir.',
    baseCost: 2300,
    costMultiplier: 2.3,
    maxLevel: 3,
    revenueBonusPerLevel: 0.28,
    flowBonusPerLevel: 0,
    effectText: (lvl) => (lvl === 0 ? 'Kurulu Değil' : `+%${Math.round(lvl * 28)} Yıkama Geliri`),
  },
  {
    id: 'tire_nitrogen',
    facilityId: 'tireService',
    name: 'Nitrojen Hava',
    description: 'Nitrojen dolum ünitesi ile servis talebini ve işlem başı kazancı yükseltir.',
    baseCost: 1750,
    costMultiplier: 2.15,
    maxLevel: 3,
    revenueBonusPerLevel: 0.16,
    flowBonusPerLevel: 0.08,
    effectText: (lvl) =>
      lvl === 0 ? 'Kurulu Değil' : `+%${Math.round(lvl * 16)} Gelir • +%${Math.round(lvl * 8)} Müşteri`,
  },
  {
    id: 'tire_oilChange',
    facilityId: 'tireService',
    name: 'Motor Yağı Değişimi',
    description: 'Hızlı motor yağı ve filtre değişimi ile atölye cirosunu büyütür.',
    baseCost: 2800,
    costMultiplier: 2.25,
    maxLevel: 3,
    revenueBonusPerLevel: 0.24,
    flowBonusPerLevel: 0,
    effectText: (lvl) => (lvl === 0 ? 'Kurulu Değil' : `+%${Math.round(lvl * 24)} Servis Geliri`),
  },
  {
    id: 'tire_balancing',
    facilityId: 'tireService',
    name: 'Balans Ayarı',
    description: 'Hassas dijital balans makinesi ile yüksek kârlı bakım hizmetleri sunar.',
    baseCost: 4100,
    costMultiplier: 2.3,
    maxLevel: 3,
    revenueBonusPerLevel: 0.28,
    flowBonusPerLevel: 0,
    effectText: (lvl) => (lvl === 0 ? 'Kurulu Değil' : `+%${Math.round(lvl * 28)} Servis Geliri`),
  },
  {
    id: 'ev_ultraDc',
    facilityId: 'evCharger',
    name: 'Ultra Hızlı DC Başlık',
    description: 'Yüksek güçlü DC başlıklarla daha fazla elektrikli aracı hızlı şarj eder.',
    baseCost: 3400,
    costMultiplier: 2.2,
    maxLevel: 3,
    revenueBonusPerLevel: 0.2,
    flowBonusPerLevel: 0.12,
    effectText: (lvl) =>
      lvl === 0 ? 'Kurulu Değil' : `+%${Math.round(lvl * 20)} Gelir • +%${Math.round(lvl * 12)} EV Akışı`,
  },
  {
    id: 'ev_canopyLounge',
    facilityId: 'evCharger',
    name: 'Gölgelik & Bekleme Alanı',
    description: 'Konforlu şarj gölgeliği ve oturma köşesi ile EV müşteri memnuniyetini artırır.',
    baseCost: 5200,
    costMultiplier: 2.25,
    maxLevel: 3,
    revenueBonusPerLevel: 0.18,
    flowBonusPerLevel: 0,
    effectText: (lvl) => (lvl === 0 ? 'Kurulu Değil' : `+%${Math.round(lvl * 18)} EV Geliri`),
  },
  {
    id: 'ev_smartGrid',
    facilityId: 'evCharger',
    name: 'Akıllı Enerji Yönetimi',
    description: 'Dinamik yük dengeleme ile şebeke verimliliğini ve şarj kâr marjını yükseltir.',
    baseCost: 7600,
    costMultiplier: 2.3,
    maxLevel: 3,
    revenueBonusPerLevel: 0.26,
    flowBonusPerLevel: 0,
    effectText: (lvl) => (lvl === 0 ? 'Kurulu Değil' : `+%${Math.round(lvl * 26)} EV Geliri`),
  },
  {
    id: 'cafe_espresso',
    facilityId: 'highwayCafe',
    name: 'Taze Kahve Makinesi',
    description: 'Özel çekirdek espresso barı ile daha fazla yolcuyu kafeye çeker.',
    baseCost: 6000,
    costMultiplier: 2.2,
    maxLevel: 3,
    revenueBonusPerLevel: 0.2,
    flowBonusPerLevel: 0.1,
    effectText: (lvl) =>
      lvl === 0 ? 'Kurulu Değil' : `+%${Math.round(lvl * 20)} Gelir • +%${Math.round(lvl * 10)} Müşteri`,
  },
  {
    id: 'cafe_bakery',
    facilityId: 'highwayCafe',
    name: 'Pastane & Tatlı Vitrini',
    description: 'Sıcak poğaça ve tatlı seçenekleriyle kafe sepet tutarını belirgin artırır.',
    baseCost: 9200,
    costMultiplier: 2.25,
    maxLevel: 3,
    revenueBonusPerLevel: 0.26,
    flowBonusPerLevel: 0,
    effectText: (lvl) => (lvl === 0 ? 'Kurulu Değil' : `+%${Math.round(lvl * 26)} Kafe Geliri`),
  },
  {
    id: 'cafe_patioHeater',
    facilityId: 'highwayCafe',
    name: 'Dış Mekan Isıtıcısı',
    description: 'Serin akşam saatlerinde terası sıcak tutarak gece kafe gelirini ekstra katlar.',
    baseCost: 13500,
    costMultiplier: 2.35,
    maxLevel: 3,
    revenueBonusPerLevel: 0.15,
    flowBonusPerLevel: 0,
    nightBonusPerLevel: 0.2,
    effectText: (lvl) =>
      lvl === 0 ? 'Kurulu Değil' : `+%${Math.round(lvl * 15)} Gelir • Gece +%${Math.round(lvl * 20)}`,
  },
];

export function getFacilitySubUpgradesFor(facilityId: FacilityId): FacilitySubUpgradeDef[] {
  return FACILITY_SUB_UPGRADES.filter((u) => u.facilityId === facilityId);
}

export const INVESTMENT_UPGRADES: UpgradeDef<InvestmentId>[] = [
  {
    id: 'dualSideFueling',
    name: 'Çift Taraflı Pompa Sistemi',
    description: 'Tüm aktif pompaların 2. tarafını (alt şerit) açarak aynı anda 2 kat fazla araca yakıt verir.',
    icon: 'dualSide',
    baseCost: 750_000,
    costMultiplier: 1,
    maxLevel: 1,
    effectText: (lvl) => (lvl > 0 ? 'Aktif • Pompa Başına 2 Şerit (Maks 12)' : 'Kapalı • Sadece Üst Şerit'),
  },
  {
    id: 'heavyTruckBay',
    name: 'TIR & Ağır Vasıta Hızlı Dizel Peronu',
    description: 'Dev tır ve otobüsler için özel yüksek debili dizel peronu açar (180–260 L/araç). Saha Seviye 3 gerektirir.',
    icon: 'tirBay',
    baseCost: 1_500_000,
    costMultiplier: 1,
    maxLevel: 1,
    effectText: (lvl) => (lvl > 0 ? 'Aktif • Özel TIR Hızlı Dizel Peronu' : 'Kapalı • Saha Sv.3 Gerekli'),
  },
  {
    id: 'smartAutomation',
    name: 'Akıllı Pompa Otomasyonu',
    description: 'Sensörlü hızlı dolum valfleri ve temassız ödeme ile dolum hızını ve bahşişi büyütür.',
    icon: 'automation',
    baseCost: 25_000,
    costMultiplier: 2.35,
    maxLevel: 5,
    effectText: (lvl) => (lvl === 0 ? 'Kurulu Değil' : `+%${lvl * 16} Dolum Hızı • +%${lvl * 18} Bahşiş`),
  },
  {
    id: 'vipLounge',
    name: 'VIP Dinlenme & Peyzaj',
    description: 'Özel dinlenme alanı ve modern peyzaj ile VIP/Fenomen ilgisini ve yıldız kazancını artırır.',
    icon: 'lounge',
    baseCost: 60_000,
    costMultiplier: 2.4,
    maxLevel: 4,
    effectText: (lvl) => (lvl === 0 ? 'Kurulu Değil' : `+%${lvl * 22} VIP/Fenomen • +%${lvl * 15} Puan`),
  },
  {
    id: 'megaReserve',
    name: 'Mega Rezerv & Borsa Koruması',
    description: 'Yüksek hacimli yeraltı rezervleri açar ve toptan yakıt alım maliyetini kalıcı düşürür.',
    icon: 'reserve',
    baseCost: 95_000,
    costMultiplier: 2.45,
    maxLevel: 4,
    effectText: (lvl) => (lvl === 0 ? 'Kurulu Değil' : `+${lvl * 600} L x 3 Depo • -%${lvl * 8} Tanker`),
  },
  {
    id: 'solarFarm',
    name: 'Güneş & Batarya Çiftliği',
    description: 'Enerji depolama çiftliği ile güçlü pasif gelir ve yüksek EV hızlı şarj geliri sağlar.',
    icon: 'battery',
    baseCost: 140_000,
    costMultiplier: 2.5,
    maxLevel: 4,
    effectText: (lvl) => (lvl === 0 ? 'Kurulu Değil' : `+₺${lvl * 120}/sn Pasif • +%${lvl * 25} EV Geliri`),
  },
  {
    id: 'corporateFleet',
    name: 'Kurumsal Filo Anlaşması',
    description: 'Ulusal lojistik filolarıyla uzun vadeli anlaşma yaparak araç trafiğini ve yakıt gelirini artırır.',
    icon: 'fleet',
    baseCost: 280_000,
    costMultiplier: 2.6,
    maxLevel: 3,
    effectText: (lvl) => (lvl === 0 ? 'Anlaşma Yok' : `+%${lvl * 18} Trafik • +%${lvl * 18} Yakıt Geliri`),
  },
  {
    id: 'prestigeCanopy',
    name: 'Prestij Mimari & Altın Kanopi',
    description: 'İkonik altın detaylı kanopi mimarisiyle tüm istasyon gelirini kalıcı olarak katlar.',
    icon: 'prestige',
    baseCost: 520_000,
    costMultiplier: 2.75,
    maxLevel: 3,
    effectText: (lvl) =>
      lvl === 0 ? 'Standart Kanopi' : `+%${lvl * 20} Tüm Gelir • Altın Kanopi Sv.${lvl}`,
  },
];

export const DYNAMIC_EVENTS: Record<DynamicEventId, DynamicEventDef> = {
  holiday_traffic: {
    id: 'holiday_traffic',
    title: 'Bayram Trafiği',
    subtitle: 'Araç yoğunluğu 2x arttı!',
    icon: 'car',
    durationSec: 32,
    accent: '#f59e0b',
  },
  golden_hour: {
    id: 'golden_hour',
    title: 'Altın Saat',
    subtitle: 'Tüm satış ve bahşişler 2x!',
    icon: 'sparkle',
    durationSec: 28,
    accent: '#fbbf24',
  },
  vip_convoy: {
    id: 'vip_convoy',
    title: 'VIP Konvoyu',
    subtitle: 'Lüks araçlar ve 3x bahşiş!',
    icon: 'crown',
    durationSec: 26,
    accent: '#e53946',
  },
  tanker_discount: {
    id: 'tanker_discount',
    title: 'Tanker İndirimi',
    subtitle: 'Yakıt alımı %50 indirimli!',
    icon: 'truck',
    durationSec: 35,
    accent: '#22c55e',
  },
  classic_meetup: {
    id: 'classic_meetup',
    title: 'Klasik Araba Buluşması',
    subtitle: 'Nadir klasikler istasyona akın ediyor! +45% gelir ve koleksiyon şansı',
    icon: 'car',
    durationSec: 34,
    accent: '#d97706',
  },
  biker_convoy: {
    id: 'biker_convoy',
    title: 'Motosiklet Kulübü Konvoyu',
    subtitle: 'Motorcular kafe ve lokantayı dolduruyor! +50% dükkan geliri',
    icon: 'bolt',
    durationSec: 30,
    accent: '#dc2626',
  },
};

export interface ManagerDecisionTemplate {
  id: string;
  title: string;
  body: string;
  icon: string;
  durationSec: number;
  options: [ManagerDecisionOption, ManagerDecisionOption];
}

export const DECISION_POOL: ManagerDecisionTemplate[] = [
  {
    id: 'tour_bus_deal',
    title: 'Tur Otobüsü Anlaşması',
    body: 'Bir tur şirketi indirim karşılığında istasyonunuza 3 tur otobüsü yönlendirmek istiyor.',
    icon: 'bus',
    durationSec: 25,
    options: [
      {
        id: 'accept',
        label: 'Anlaşmayı İmzala',
        effectSummary: '3 tur otobüsü gelir • %15 indirimli fiyat → yüksek hacim',
      },
      {
        id: 'decline',
        label: 'Standart Tarife',
        effectSummary: '+0.10★ prestij • kasaya +₺120',
      },
    ],
  },
  {
    id: 'spot_fuel_offer',
    title: 'Spot Toptan Yakıt',
    body: 'Bölge dağıtıcısı fazla Dizel stokunu piyasanın altında hızlıca devretmek istiyor.',
    icon: 'truck',
    durationSec: 25,
    options: [
      {
        id: 'buy',
        label: 'Ucuz Al (+120 L Dizel)',
        effectSummary: '₺140 öde • Dizel deposunu doldur',
      },
      {
        id: 'pass',
        label: 'Teklifi Geç',
        effectSummary: '+₺90 danışmanlık komisyonu',
      },
    ],
  },
  {
    id: 'night_inspection',
    title: 'Hızlı Kalite Denetimi',
    body: 'Bölge müfettişi temizlik ve pompa güvenliği için ani bir kalite kontrolü başlattı.',
    icon: 'clipboard',
    durationSec: 25,
    options: [
      {
        id: 'inspect',
        label: 'Temizlik & Kontrol Yap',
        effectSummary: '+0.30★ puan • ₺90 bakım maliyeti',
      },
      {
        id: 'skip',
        label: 'Sadece Evrak Onayı',
        effectSummary: 'Ücretsiz • +₺110 tasarruf',
      },
    ],
  },
  {
    id: 'lpg_promo',
    title: 'LPG Kampanyası',
    body: 'LPG tedarikçisi hafta sonuna özel ikmal ve tanıtım desteği teklif ediyor.',
    icon: 'drop',
    durationSec: 25,
    options: [
      {
        id: 'promo',
        label: 'Kampanya Başlat',
        effectSummary: '+100 L LPG • +0.15★ müşteri puanı',
      },
      {
        id: 'hold',
        label: 'Mevcut Fiyatlar',
        effectSummary: '+₺180 nakit kâr',
      },
    ],
  },
  {
    id: 'ev_fleet_pilot',
    title: 'Kurumsal EV Filo Testi',
    body: 'Bir teknoloji firması elektrikli araç filosunu istasyonunuzda tanıtmak istiyor.',
    icon: 'bolt',
    durationSec: 25,
    options: [
      {
        id: 'host',
        label: 'İstasyonda Ağırla',
        effectSummary: '+0.25★ prestij • +₺320 sponsorluk',
      },
      {
        id: 'standard',
        label: 'Kısa Destek',
        effectSummary: '+₺140 hızlı ödeme',
      },
    ],
  },
  {
    id: 'vip_detour',
    title: 'Özel VIP Konvoy Talebi',
    body: 'Şehir merkezine ilerleyen özel bir konvoy hızlı ve öncelikli yakıt molası istiyor.',
    icon: 'crown',
    durationSec: 25,
    options: [
      {
        id: 'priority',
        label: 'Öncelikli Hizmet',
        effectSummary: 'Altın Saat etkisi • +0.20★ prestij',
      },
      {
        id: 'normal',
        label: 'Sırayı Koru',
        effectSummary: '+0.05★ puan • +₺150 bonus',
      },
    ],
  },
];

export interface FleetContractTemplate {
  id: string;
  title: string;
  metric: 'cars' | 'liters' | 'special';
  target: number;
  durationSec: number;
  rewardBase: number;
  buffDurationSec: number;
}

export const CONTRACT_TEMPLATES: FleetContractTemplate[] = [
  {
    id: 'express_rush',
    title: 'Ekspres Servis',
    metric: 'cars',
    target: 6,
    durationSec: 120,
    rewardBase: 650,
    buffDurationSec: 120,
  },
  {
    id: 'bulk_fuel',
    title: 'Büyük Yakıt Siparişi',
    metric: 'liters',
    target: 220,
    durationSec: 150,
    rewardBase: 900,
    buffDurationSec: 120,
  },
  {
    id: 'night_fleet',
    title: 'Şehirlerarası Filo',
    metric: 'cars',
    target: 10,
    durationSec: 180,
    rewardBase: 1400,
    buffDurationSec: 150,
  },
  {
    id: 'service_pro',
    title: 'Tam Hizmet Uzmanı',
    metric: 'special',
    target: 4,
    durationSec: 180,
    rewardBase: 1200,
    buffDurationSec: 120,
  },
];

export interface TruckParkLevelDef {
  level: number;
  name: string;
  description: string;
  cost: number;
  capacity: number;
  nightMult: number;
  comboBonusPct: number;
}

export const TRUCK_PARK_MAX_LEVEL = 3;

export const TRUCK_PARK_LEVEL_DEFS: readonly TruckParkLevelDef[] = [
  {
    level: 1,
    name: 'Gece TIR Parkı & Duş',
    description: '4 TIR mola kapasitesi, gece şoför duş/dinlenme ücreti ve %25 mola kombo primi.',
    cost: 48_000,
    capacity: 4,
    nightMult: 1.35,
    comboBonusPct: 25,
  },
  {
    level: 2,
    name: 'Şoför Yemek & Kafe Zinciri',
    description: '5 TIR kapasitesi, lokanta/kafe sıcak yemek bağlantısı ve %45 lojistik zincir primi.',
    cost: 145_000,
    capacity: 5,
    nightMult: 1.45,
    comboBonusPct: 45,
  },
  {
    level: 3,
    name: 'Uluslararası Lojistik Merkezi',
    description: '6 TIR kapasitesi, ağır vasıta hızlı kontrol bonusu ve %70 uzun yol kombo geliri.',
    cost: 360_000,
    capacity: 6,
    nightMult: 1.6,
    comboBonusPct: 70,
  },
];

export const CORPORATE_FLEET_OFFER_IDS: readonly CorporateFleetOfferId[] = [
  'anadolu_kargo',
  'metro_otobus',
  'ege_lojistik',
  'belediye_filo',
];

export const CORPORATE_FLEET_OFFERS: readonly CorporateFleetOfferDef[] = [
  {
    id: 'anadolu_kargo',
    partnerName: 'Anadolu Kargo Filosu',
    tagline: 'Günlük hızlı kurye ve dağıtım filosu — istikrarlı dizel talebi.',
    icon: 'truck',
    requiredOfficeLevel: 1,
    daysTotal: 3,
    dailyQuota: 4,
    vehicleKind: 'courier',
    fuelType: 'dizel',
    rewardPerDay: 650,
    completionBonus: 1_200,
    penaltyPerDay: 220,
    starReward: 0.08,
    shareReward: 1.2,
    maxFuelOutageSec: 25,
  },
  {
    id: 'belediye_filo',
    partnerName: 'Belediye & Acil Yakıt Kartı',
    tagline: 'Öncelikli resmi araç ve ticari taksi kartı — yüksek prestij.',
    icon: 'shield',
    requiredOfficeLevel: 2,
    daysTotal: 3,
    dailyQuota: 5,
    vehicleKind: 'taxi',
    fuelType: 'benzin',
    rewardPerDay: 1_350,
    completionBonus: 2_400,
    penaltyPerDay: 420,
    starReward: 0.14,
    shareReward: 1.8,
    maxFuelOutageSec: 20,
  },
  {
    id: 'metro_otobus',
    partnerName: 'Metro Şehirlerarası Otobüs',
    tagline: 'Uzun yol yolcu otobüsleri — yüksek litre ve pazar payı artışı.',
    icon: 'bus',
    requiredOfficeLevel: 2,
    daysTotal: 3,
    dailyQuota: 4,
    vehicleKind: 'bus',
    fuelType: 'dizel',
    rewardPerDay: 1_650,
    completionBonus: 3_100,
    penaltyPerDay: 520,
    starReward: 0.12,
    shareReward: 2.2,
    maxFuelOutageSec: 20,
  },
  {
    id: 'ege_lojistik',
    partnerName: 'Ege Lojistik TIR Filosu',
    tagline: '4 günlük ağır vasıta kurumsal sözleşmesi — zirve yakıt cirosu.',
    icon: 'truck',
    requiredOfficeLevel: 3,
    daysTotal: 4,
    dailyQuota: 4,
    vehicleKind: 'truck',
    fuelType: 'dizel',
    rewardPerDay: 2_800,
    completionBonus: 5_500,
    penaltyPerDay: 900,
    starReward: 0.16,
    shareReward: 2.6,
    maxFuelOutageSec: 18,
  },
];

export function createInitialTruckParkState(): TruckParkState {
  return {
    level: 0,
    totalRested: 0,
    comboCompleted: 0,
    todayTrucks: 0,
    todayRevenue: 0,
    overnightActive: 0,
  };
}

export function createInitialCorporateSlaState(): CorporateSlaState {
  return {
    active: null,
    completedCount: 0,
    lastSettlement: null,
  };
}

export const BRANCHES: BranchDef[] = [
  {
    id: 'istanbul',
    city: 'İstanbul',
    badge: 'TEM Otoyolu',
    multiplier: 1.0,
    unlockTotalEarned: 0,
    tagline: 'Başlangıç şubesi — köprü trafiğinin kalbi.',
  },
  {
    id: 'ankara',
    city: 'Ankara',
    badge: 'Başkent Bulvarı',
    multiplier: 1.6,
    unlockTotalEarned: 15000,
    tagline: 'Tüm gelirlerde kalıcı 1.6x çarpan.',
  },
  {
    id: 'izmir',
    city: 'İzmir',
    badge: 'Ege Otoyolu',
    multiplier: 2.4,
    unlockTotalEarned: 75000,
    tagline: 'Tüm gelirlerde kalıcı 2.4x çarpan.',
  },
  {
    id: 'antalya',
    city: 'Antalya',
    badge: 'Akdeniz Sahil',
    multiplier: 3.5,
    unlockTotalEarned: 300000,
    tagline: 'Tüm gelirlerde kalıcı 3.5x çarpan.',
  },
  {
    id: 'avrupa',
    city: 'Avrupa',
    badge: 'Uluslararası Hub',
    multiplier: 5.0,
    unlockTotalEarned: 1200000,
    tagline: 'Zirve prestij — kalıcı 5.0x gelir çarpanı!',
  },
];

export const MISSIONS: MissionDef[] = [
  {
    id: 'm_serve_3',
    title: '3 araca yakıt doldur',
    reward: 180,
    target: 3,
    progress: (s) => s.stats.carsServed,
  },
  {
    id: 'm_pump_2',
    title: '2. Pompa peronunu aç',
    reward: 280,
    target: 2,
    progress: (s) => s.upgrades.pumps,
  },
  {
    id: 'm_attendant_1',
    title: 'İlk pompacıyı işe al',
    reward: 320,
    target: 1,
    progress: (s) => s.staff.attendant,
  },
  {
    id: 'm_market_1',
    title: '7/24 Ekspres Market aç',
    reward: 450,
    target: 1,
    progress: (s) => s.facilities.market,
  },
  {
    id: 'm_combo_4',
    title: '10 araca yakıt sat',
    reward: 350,
    target: 10,
    progress: (s) => s.stats.carsServed,
  },
  {
    id: 'm_tanker_1',
    title: 'İlk yakıt tankerini çağır',
    reward: 420,
    target: 1,
    progress: (s) => s.stats.tankersCalled,
  },
  {
    id: 'm_tank_cap_1',
    title: '3 yakıt deposunu genişlet',
    reward: 560,
    target: 1,
    progress: (s) => s.upgrades.tankCapacity,
  },
  {
    id: 'm_carwash_1',
    title: 'Köpüklü Oto Yıkama inşa et',
    reward: 750,
    target: 1,
    progress: (s) => s.facilities.carWash,
  },
  {
    id: 'm_wash_3',
    title: '3 aracı oto yıkamada temizle',
    reward: 850,
    target: 3,
    progress: (s) => s.stats.carsWashed,
  },
  {
    id: 'm_pump_3',
    title: '3. Pompa peronunu aç',
    reward: 950,
    target: 3,
    progress: (s) => s.upgrades.pumps,
  },
  {
    id: 'm_repair_1',
    title: 'Arızalanan bir pompayı tamir et',
    reward: 650,
    target: 1,
    progress: (s) => s.stats.pumpsRepaired,
  },
  {
    id: 'm_solar_1',
    title: 'Güneş Paneli Çatısı kur',
    reward: 900,
    target: 1,
    progress: (s) => s.upgrades.solarRoof,
  },
  {
    id: 'm_tire_1',
    title: 'Lastik & Bakım Atölyesi aç',
    reward: 1400,
    target: 1,
    progress: (s) => s.facilities.tireService,
  },
  {
    id: 'm_ev_1',
    title: 'EV Hızlı Şarj Ünitesi kur',
    reward: 2400,
    target: 1,
    progress: (s) => s.facilities.evCharger,
  },
  {
    id: 'm_ev_3',
    title: '3 elektrikli aracı şarj et',
    reward: 2800,
    target: 3,
    progress: (s) => s.stats.evCharged,
  },
  {
    id: 'm_pump_4',
    title: '4. Pompa peronunu aç',
    reward: 3500,
    target: 4,
    progress: (s) => s.upgrades.pumps,
  },
  {
    id: 'm_cafe_1',
    title: 'Otoyol Kafe & Teras inşa et',
    reward: 4800,
    target: 1,
    progress: (s) => s.facilities.highwayCafe,
  },
  {
    id: 'm_market_leader',
    title: 'Pazar payını %65 seviyesine çıkar',
    reward: 6500,
    target: 65,
    progress: (s) => Math.round(s.competitor.marketShare),
  },
  {
    id: 'm_cars_150',
    title: 'Toplam 150 araca hizmet ver',
    reward: 12000,
    target: 150,
    progress: (s) => s.stats.carsServed,
  },
];

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'ach_first_car',
    title: 'İlk Müşteri',
    description: 'İlk aracın deposunu doldur.',
    icon: 'pump',
    reward: 120,
    check: (s) => s.stats.carsServed >= 1,
    progress: (s) => ({ current: s.stats.carsServed, target: 1, unit: 'araç' }),
  },
  {
    id: 'ach_25_cars',
    title: 'Yoğun İstasyon',
    description: '25 araca akaryakıt hizmeti ver.',
    icon: 'car',
    reward: 450,
    check: (s) => s.stats.carsServed >= 25,
    progress: (s) => ({ current: s.stats.carsServed, target: 25, unit: 'araç' }),
  },
  {
    id: 'ach_vip_5',
    title: 'VIP Ağırlama',
    description: '5 adet VIP Spor araca hizmet ver.',
    icon: 'crown',
    reward: 800,
    check: (s) => s.stats.vipServed >= 5,
    progress: (s) => ({ current: s.stats.vipServed, target: 5, unit: 'VIP' }),
  },
  {
    id: 'ach_combo_5',
    title: 'Pompa Ustası',
    description: '500 litre yakıt sat.',
    icon: 'bolt',
    reward: 500,
    check: (s) => s.stats.litersSold >= 500,
    progress: (s) => ({ current: s.stats.litersSold, target: 500, unit: 'L' }),
  },
  {
    id: 'ach_mechanic',
    title: 'Hızlı Müdahale',
    description: '3 pompa arızasını tamir et.',
    icon: 'wrench',
    reward: 900,
    check: (s) => s.stats.pumpsRepaired >= 3,
    progress: (s) => ({ current: s.stats.pumpsRepaired, target: 3, unit: 'tamir' }),
  },
  {
    id: 'ach_wash_15',
    title: 'Pırıl Pırıl',
    description: '15 aracı köpüklü oto yıkamada temizle.',
    icon: 'carwash',
    reward: 1100,
    check: (s) => s.stats.carsWashed >= 15,
    progress: (s) => ({ current: s.stats.carsWashed, target: 15, unit: 'araç' }),
  },
  {
    id: 'ach_tires_10',
    title: 'Balans Ustası',
    description: '10 araca lastik ve bakım servisi ver.',
    icon: 'wrench',
    reward: 1400,
    check: (s) => s.stats.tiresServiced >= 10,
    progress: (s) => ({ current: s.stats.tiresServiced, target: 10, unit: 'araç' }),
  },
  {
    id: 'ach_ev_10',
    title: 'Yeşil Enerji Öncüsü',
    description: '10 elektrikli aracı hızlı şarj et.',
    icon: 'ev',
    reward: 1600,
    check: (s) => s.stats.evCharged >= 10,
    progress: (s) => ({ current: s.stats.evCharged, target: 10, unit: 'EV' }),
  },
  {
    id: 'ach_spills_5',
    title: 'Tertemiz Saha',
    description: '5 yakıt dökülmesini hızla temizle.',
    icon: 'drop',
    reward: 700,
    check: (s) => s.stats.spillsCleaned >= 5,
    progress: (s) => ({ current: s.stats.spillsCleaned, target: 5, unit: 'temizlik' }),
  },
  {
    id: 'ach_rating_45',
    title: 'Beş Yıldız Yolunda',
    description: 'İstasyon puanını 4,5 yıldız üzerine çıkar.',
    icon: 'star',
    reward: 2000,
    check: (s) => s.starRating >= 4.5,
    progress: (s) => ({ current: Math.round(s.starRating * 10) / 10, target: 4.5, unit: 'yıldız' }),
  },
  {
    id: 'ach_contracts_3',
    title: 'Filo Ortağı',
    description: '3 filo sözleşmesini başarıyla tamamla.',
    icon: 'contract',
    reward: 1800,
    check: (s) => s.stats.contractsCompleted >= 3,
    progress: (s) => ({ current: s.stats.contractsCompleted, target: 3, unit: 'sözleşme' }),
  },
  {
    id: 'ach_decisions_5',
    title: 'Usta Yönetici',
    description: '5 yönetici kararı ver.',
    icon: 'manager',
    reward: 1200,
    check: (s) => s.stats.decisionsMade >= 5,
    progress: (s) => ({ current: s.stats.decisionsMade, target: 5, unit: 'karar' }),
  },
  {
    id: 'ach_full_canopy',
    title: 'Tam Kapasite',
    description: 'Tüm 4 pompa peronunu aktif et.',
    icon: 'station',
    reward: 2200,
    check: (s) => s.upgrades.pumps >= 4,
    progress: (s) => ({ current: s.upgrades.pumps, target: 4, unit: 'peron' }),
  },
  {
    id: 'ach_all_facilities',
    title: 'Otoyol Kompleksi',
    description: 'Tüm 5 tesisi (Market, Yıkama, Bakım, EV, Kafe) aç.',
    icon: 'building',
    reward: 5000,
    check: (s) =>
      s.facilities.market >= 1 &&
      s.facilities.carWash >= 1 &&
      s.facilities.tireService >= 1 &&
      s.facilities.evCharger >= 1 &&
      s.facilities.highwayCafe >= 1,
    progress: (s) => ({
      current:
        (s.facilities.market >= 1 ? 1 : 0) +
        (s.facilities.carWash >= 1 ? 1 : 0) +
        (s.facilities.tireService >= 1 ? 1 : 0) +
        (s.facilities.evCharger >= 1 ? 1 : 0) +
        (s.facilities.highwayCafe >= 1 ? 1 : 0),
      target: 5,
      unit: 'tesis',
    }),
  },
  {
    id: 'ach_fuel_2500',
    title: 'Akaryakıt Devi',
    description: 'Toplam 2.500 litre yakıt sat.',
    icon: 'drop',
    reward: 1800,
    check: (s) => s.stats.litersSold >= 2500,
    progress: (s) => ({ current: Math.floor(s.stats.litersSold), target: 2500, unit: 'L' }),
  },
  {
    id: 'ach_50k',
    title: 'İlk Büyük Kasa',
    description: 'Toplam ₺50.000 ciroya ulaş.',
    icon: 'coin',
    reward: 3500,
    check: (s) => s.stats.totalEarned >= 50000,
    progress: (s) => ({ current: Math.floor(s.stats.totalEarned), target: 50000, unit: '₺' }),
  },
  {
    id: 'ach_market_leader',
    title: 'Bölge Lideri',
    description: 'Bölgedeki pazar payını %70 üzerine çıkar.',
    icon: 'trophy',
    reward: 4500,
    check: (s) => s.competitor.marketShare >= 70,
    progress: (s) => ({ current: Math.round(s.competitor.marketShare * 10) / 10, target: 70, unit: '%' }),
  },
  {
    id: 'ach_loyalty_club',
    title: 'Sadakat Kulübü',
    description: 'Sadakat programını Gümüş Kart yap ve 40 üyeye ulaş.',
    icon: 'card',
    reward: 2200,
    check: (s) => s.loyalty.tier >= 2 && s.loyalty.members >= 40,
  },
  {
    id: 'ach_emergency_hero',
    title: 'Acil Durum Kahramanı',
    description: '5 ambulans veya polis aracına öncelikli hizmet ver.',
    icon: 'shield',
    reward: 2600,
    check: (s) => s.stats.emergencyServed >= 5,
    progress: (s) => ({ current: s.stats.emergencyServed, target: 5, unit: 'araç' }),
  },
  {
    id: 'ach_trained_crew',
    title: 'Usta Ekip',
    description: 'Personel eğitimlerinde toplam 6 seviyeye ulaş.',
    icon: 'award',
    reward: 2800,
    check: (s) =>
      Object.values(s.staffOps.training).reduce((acc, v) => acc + v, 0) >= 6,
    progress: (s) => ({
      current: Object.values(s.staffOps.training).reduce((acc, v) => acc + v, 0),
      target: 6,
      unit: 'seviye',
    }),
  },
  {
    id: 'ach_expand_2',
    title: 'Genişleyen Saha',
    description: "İstasyonu Seviye 2'ye büyüt.",
    icon: 'station',
    reward: 3500,
    check: (s) => s.stationExpansion >= 2,
    progress: (s) => ({ current: s.stationExpansion, target: 2, unit: 'seviye' }),
  },
  {
    id: 'ach_expand_4',
    title: 'Dev Kompleks',
    description: "İstasyonu Seviye 4'e büyüt.",
    icon: 'trophy',
    reward: 25000,
    check: (s) => s.stationExpansion >= 4,
    progress: (s) => ({ current: s.stationExpansion, target: 4, unit: 'seviye' }),
  },
];
