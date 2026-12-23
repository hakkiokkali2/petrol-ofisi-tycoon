import type {
  AchievementDef,
  BranchDef,
  DynamicEventDef,
  DynamicEventId,
  FacilityId,
  FuelMarketTier,
  MissionDef,
  PricingPolicy,
  RuntimeGameState,
  SaveDataV1,
  StaffId,
  StationUpgradeId,
  UpgradeDef,
  VehicleKind,
} from './types';

export const SAVE_VERSION = 1 as const;
export const BASE_FUEL_PRICE_PER_LITER = 44.5; // ₺ display price for totem
export const BASE_REVENUE_PER_LITER = 2.85; // Balanced gameplay cash/liter
export const BASE_WHOLESALE_COST_PER_LITER = 0.55; // Tanker refill cost/liter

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

export const VEHICLE_SPECS: Record<
  VehicleKind,
  {
    kind: VehicleKind;
    label: string;
    fuelMin: number;
    fuelMax: number;
    revenueBonus: number;
    tipBonus: number;
    speed: number;
    length: number;
    width: number;
  }
> = {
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
};

export const STATION_UPGRADES: UpgradeDef<StationUpgradeId>[] = [
  {
    id: 'pumps',
    name: 'Yeni Pompa Peronu',
    description: 'Yeni bir akaryakıt peronu açarak aynı anda daha fazla araca hizmet ver.',
    icon: 'pump',
    baseCost: 220,
    costMultiplier: 3.1,
    maxLevel: 4,
    effectText: (lvl) => `${lvl} / 4 Peron Aktif`,
  },
  {
    id: 'turboNozzle',
    name: 'Turbo Yakıt Başlığı',
    description: 'Pompa dolum hızını ve dokunma turbo gücünü artırır.',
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
    description: 'Ana yakıt deposu kapasitesini artırır, yoğun saatlerde kesintisiz çalış.',
    icon: 'tank',
    baseCost: 210,
    costMultiplier: 1.75,
    maxLevel: 8,
    effectText: (lvl) => `${500 + lvl * 250} L Kapasite`,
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
    description: 'Yakıt %28 altına inince tankeri otomatik çağırır ve toptan indirim sağlar.',
    icon: 'truck',
    baseCost: 650,
    costMultiplier: 2.6,
    maxLevel: 3,
    effectText: (lvl) => (lvl === 0 ? 'Manuel Çağrı' : `Oto Sevk • -%${lvl * 7} Maliyet`),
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
    maxLevel: 4,
    effectText: (lvl) => `${lvl} / 4 Sahada Görevli`,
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
    name: 'LED Işıklı Tabela',
    description: 'Otoyoldan geçen araçların dikkatini çeker; müşteri akışı ve VIP oranını artırır.',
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
];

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
};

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
    title: '4x Turbo Komboya ulaş',
    reward: 350,
    target: 4,
    progress: (s) => s.stats.maxCombo,
  },
  {
    id: 'm_tanker_1',
    title: 'İlk yakıt tankerini çağır',
    reward: 420,
    target: 1,
    progress: (s) => s.stats.tankersCalled,
  },
  {
    id: 'm_carwash_1',
    title: 'Köpüklü Oto Yıkama inşa et',
    reward: 750,
    target: 1,
    progress: (s) => s.facilities.carWash,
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
    id: 'm_branch_2',
    title: 'Ankara Şubesine genişle',
    reward: 6500,
    target: 1,
    progress: (s) => s.branchIndex,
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
  },
  {
    id: 'ach_25_cars',
    title: 'Yoğun İstasyon',
    description: '25 araca akaryakıt hizmeti ver.',
    icon: 'car',
    reward: 450,
    check: (s) => s.stats.carsServed >= 25,
  },
  {
    id: 'ach_vip_5',
    title: 'VIP Ağırlama',
    description: '5 adet VIP Spor araca hizmet ver.',
    icon: 'crown',
    reward: 800,
    check: (s) => s.stats.vipServed >= 5,
  },
  {
    id: 'ach_combo_5',
    title: 'Turbo Usta',
    description: 'Maksimum 5x Turbo Komboya ulaş.',
    icon: 'bolt',
    reward: 500,
    check: (s) => s.stats.maxCombo >= 5,
  },
  {
    id: 'ach_mechanic',
    title: 'Hızlı Müdahale',
    description: '3 pompa arızasını tamir et.',
    icon: 'wrench',
    reward: 900,
    check: (s) => s.stats.pumpsRepaired >= 3,
  },
  {
    id: 'ach_full_canopy',
    title: 'Tam Kapasite',
    description: 'Tüm 4 pompa peronunu aktif et.',
    icon: 'station',
    reward: 2200,
    check: (s) => s.upgrades.pumps >= 4,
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
  },
  {
    id: 'ach_fuel_2500',
    title: 'Akaryakıt Devi',
    description: 'Toplam 2.500 litre yakıt sat.',
    icon: 'drop',
    reward: 1800,
    check: (s) => s.stats.litersSold >= 2500,
  },
  {
    id: 'ach_50k',
    title: 'İlk Büyük Kasa',
    description: 'Toplam ₺50.000 ciroya ulaş.',
    icon: 'coin',
    reward: 3500,
    check: (s) => s.stats.totalEarned >= 50000,
  },
  {
    id: 'ach_branch',
    title: 'Zincir Kurucusu',
    description: 'Yeni bir şehir şubesine genişle.',
    icon: 'globe',
    reward: 4500,
    check: (s) => s.branchIndex >= 1,
  },
];

export function createInitialSaveData(stationName = 'Yıldız Petrol'): SaveDataV1 {
  return {
    version: SAVE_VERSION,
    savedAt: Date.now(),
    stationName,
    branchIndex: 0,
    cash: 350,
    fuel: 420,
    pricingPolicy: 'balanced',
    marketTier: 'normal',
    marketTimerSec: 32,
    dayTimeHours: 10.5, // Start in bright late morning
    activeWeather: 'sunny',
    weatherTimerSec: 75,
    upgrades: {
      pumps: 1,
      turboNozzle: 0,
      fuelQuality: 0,
      tankCapacity: 0,
      solarRoof: 0,
      autoTanker: 0,
    },
    staff: {
      attendant: 0,
      cashier: 0,
      ledSign: 0,
      manager: 0,
    },
    facilities: {
      market: 0,
      carWash: 0,
      tireService: 0,
      evCharger: 0,
      highwayCafe: 0,
    },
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
    },
    settings: {
      soundEnabled: true,
      soundVolume: 0.65,
      quality: 'high',
      timeLock: 'auto',
      weatherMode: 'auto',
      gameSpeed: 1,
      reduceMotion: false,
    },
  };
}

export function createRuntimeState(save: SaveDataV1, hasExistingSave: boolean): RuntimeGameState {
  return {
    ...save,
    started: false,
    activeTab: 'station',
    activeEvent: null,
    nextEventCooldownSec: 38,
    comboCount: 0,
    comboTimerSec: 0,
    tankerActive: false,
    tankerStage: 'idle',
    currentIncomePerSec: 0,
    recentRevenueBucket: 0,
    offlineEarnedPending: 0,
    offlineAwaySec: 0,
    hasExistingSave,
  };
}
