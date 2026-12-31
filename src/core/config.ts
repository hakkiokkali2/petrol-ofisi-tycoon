import { normalizeArchitecture } from "./architecture";
import type {
  AchievementDef,
  AdBudgetTierDef,
  BranchDef,
  BrandColorId,
  BrandColorThemeDef,
  CampaignDef,
  CampaignId,
  CompetitorState,
  DailyTrackerState,
  DailyZReport,
  DecorSlotDef,
  DecorSlotId,
  DecorationDef,
  DecorationId,
  DynamicEventDef,
  DynamicEventId,
  FacilityId,
  FacilityPriceTier,
  FacilityStatRecord,
  FacilitySubUpgradeDef,
  FacilitySubUpgradeId,
  FestivalThemeId,
  FlagStyle,
  FuelMarketTier,
  FuelType,
  GameRuntimeMode,
  HospitalityFacilityDef,
  HospitalityFacilityId,
  InvestmentId,
  LoanOfferDef,
  LoanState,
  LoyaltyState,
  LoyaltyTierDef,
  ManagerDecisionOption,
  MissionDef,
  OfficeLevelDef,
  PatchNoteEntry,
  PricingPolicy,
  RearFacilityId,
  RuntimeGameState,
  SaveDataV2,
  SaveDataV3,
  SaveDataV4,
  SaveDataV5,
  SaveDataV6,
  SeasonDef,
  SeasonId,
  ShiftMode,
  ShiftModeDef,
  StaffId,
  StaffMember,
  StaffOpsState,
  StationExpansionDef,
  StationExpansionTier,
  StationUpgradeId,
  SupplyId,
  SupplyState,
  UpgradeDef,
  VehicleCatalogDef,
  VehicleCatalogEntry,
  VehicleCatalogId,
  VehicleKind,
  VehicleSpec,
} from './types';

export const SAVE_VERSION = 6 as const;
export const BASE_FUEL_PRICE_PER_LITER = 44.5; // ₺ display price for totem
export const BASE_REVENUE_PER_LITER = 2.85; // Balanced gameplay cash/liter
export const BASE_WHOLESALE_COST_PER_LITER = 0.55; // Tanker refill cost/liter

export const SEASON_ORDER: SeasonId[] = ['spring', 'summer', 'autumn', 'winter'];

export const SEASON_DEFS: Record<SeasonId, SeasonDef> = {
  spring: {
    id: 'spring',
    label: 'İlkbahar',
    trafficMult: 1.04,
    cafeMarketMult: 1.05,
    foliageTint: 0xffffff,
    snow: false,
    skyTint: '#dbeafe',
  },
  summer: {
    id: 'summer',
    label: 'Yaz',
    trafficMult: 1.15,
    cafeMarketMult: 1.2,
    foliageTint: 0xeef8d8,
    snow: false,
    skyTint: '#fef3c7',
  },
  autumn: {
    id: 'autumn',
    label: 'Sonbahar',
    trafficMult: 0.98,
    cafeMarketMult: 1.04,
    foliageTint: 0xf2be78,
    snow: false,
    skyTint: '#fed7aa',
  },
  winter: {
    id: 'winter',
    label: 'Kış',
    trafficMult: 0.95,
    cafeMarketMult: 1.15,
    foliageTint: 0xcbd8df,
    snow: true,
    skyTint: '#e2e8f0',
  },
};

export const FLAG_STYLE_IDS: readonly FlagStyle[] = ['classic', 'star', 'wave', 'diamond'];

export const FLAG_STYLES: Array<{ id: FlagStyle; label: string; desc: string }> = [
  { id: 'classic', label: 'Klasik', desc: 'Çift şeritli geleneksel kurumsal bayrak tasarımı.' },
  { id: 'star', label: 'Yıldız', desc: 'Merkezinde parlak yıldız amblemli prestij bayrağı.' },
  { id: 'wave', label: 'Dalga', desc: 'Akışkan yatay şeritlerle dinamik otoyol bayrağı.' },
  { id: 'diamond', label: 'Elmas', desc: 'Geometrik elmas desenli modern istasyon bayrağı.' },
];

export const DECORATION_IDS: readonly DecorationId[] = [
  'flower_bed',
  'park_bench',
  'lantern_post',
  'olive_planter',
  'flag_trio',
  'topiary_arch',
  'stone_fountain',
  'cafe_cart',
  'gazebo_pergola',
  'clock_tower',
  'koi_pond',
  'horse_statue',
];

export const DECORATION_DEFS: Record<DecorationId, DecorationDef> = {
  flower_bed: {
    id: 'flower_bed',
    name: 'Lale & Çiçeklik',
    category: 'landscape',
    description: 'Mevsimlik laleler ve bakımlı çiçek bordürüyle istasyona taze renk katar.',
    cost: 6_500,
    starBonus: 0.03,
    hasNightGlow: false,
  },
  park_bench: {
    id: 'park_bench',
    name: 'Ahşap Oturma Bankı',
    category: 'comfort',
    description: 'Mola veren sürücüler için sıcak aydınlatmalı konforlu dinlenme bankı.',
    cost: 7_500,
    starBonus: 0.03,
    hasNightGlow: true,
  },
  lantern_post: {
    id: 'lantern_post',
    name: 'Nostaljik Fener Direği',
    category: 'comfort',
    description: 'Ferforje gövdeli fener direğiyle gece yürüyüş yollarını zarifçe aydınlatır.',
    cost: 9_500,
    starBonus: 0.04,
    hasNightGlow: true,
  },
  olive_planter: {
    id: 'olive_planter',
    name: 'Zeytin Ağacı Saksısı',
    category: 'landscape',
    description: 'Akdeniz esintili taş saksı içinde budanmış bodur zeytin ağacı.',
    cost: 11_000,
    starBonus: 0.04,
    hasNightGlow: false,
  },
  flag_trio: {
    id: 'flag_trio',
    name: 'Mini Bayrak Seti',
    category: 'prestige',
    description: 'Üçlü gönder setiyle istasyonun kurumsal kimliğini ve görünürlüğünü güçlendirir.',
    cost: 14_000,
    starBonus: 0.04,
    hasNightGlow: false,
  },
  topiary_arch: {
    id: 'topiary_arch',
    name: 'Şekilli Çit & Kemer',
    category: 'landscape',
    description: 'Özenle budanmış yeşil kemer geçişiyle peyzaj düzenine şıklık katar.',
    cost: 16_500,
    starBonus: 0.05,
    hasNightGlow: false,
  },
  stone_fountain: {
    id: 'stone_fountain',
    name: 'Taş Fıskiye',
    category: 'prestige',
    description: 'Çok katmanlı taş süs fıskiyesi ve gece su altı ışıklarıyla prestij kazandırır.',
    cost: 18_000,
    starBonus: 0.06,
    hasNightGlow: true,
  },
  cafe_cart: {
    id: 'cafe_cart',
    name: 'Dondurma & Limonata Arabası',
    category: 'comfort',
    description: 'Tenteli nostaljik servis arabasıyla yolculuk molalarını keyifli hale getirir.',
    cost: 24_000,
    starBonus: 0.06,
    hasNightGlow: true,
  },
  gazebo_pergola: {
    id: 'gazebo_pergola',
    name: 'Ahşap Kamelya',
    category: 'comfort',
    description: 'Gölgelik çatılı ve fenerli ahşap kamelya ile ailelere ferah mola alanı sunar.',
    cost: 34_000,
    starBonus: 0.08,
    hasNightGlow: true,
  },
  clock_tower: {
    id: 'clock_tower',
    name: 'Dekoratif Saat Kulesi',
    category: 'prestige',
    description: 'Aydınlatmalı kadranıyla otoyoldan seçilen ikonik meydan saat kulesi.',
    cost: 42_000,
    starBonus: 0.1,
    hasNightGlow: true,
  },
  koi_pond: {
    id: 'koi_pond',
    name: 'Süs Havuzu & Köprü',
    category: 'landscape',
    description: 'Ahşap köprülü ve ışık yansımalı huzurlu süs havuzu düzenlemesi.',
    cost: 48_000,
    starBonus: 0.11,
    hasNightGlow: true,
  },
  horse_statue: {
    id: 'horse_statue',
    name: 'Bronz At Heykeli',
    category: 'prestige',
    description: 'Mermer kaideli ve spot ışıklı bronz heykel ile zirve prestij simgesi.',
    cost: 55_000,
    starBonus: 0.12,
    hasNightGlow: true,
  },
};

export const DECOR_SLOT_IDS: readonly DecorSlotId[] = [
  'forecourt_sw_1',
  'forecourt_se_1',
  'forecourt_mid_w',
  'forecourt_mid_e',
  'front_terrace_w',
  'front_terrace_e',
  'rear_west_1',
  'rear_center_1',
  'rear_center_2',
  'rear_east_1',
  'plaza_west',
  'plaza_mid_left',
  'plaza_mid_right',
  'plaza_east',
];

export const DECOR_SLOT_DEFS: Record<DecorSlotId, DecorSlotDef> = {
  forecourt_sw_1: {
    id: 'forecourt_sw_1',
    label: 'Ön Saha Güneybatı Köşesi',
    zone: 'forecourt',
  },
  forecourt_se_1: {
    id: 'forecourt_se_1',
    label: 'Ön Saha Güneydoğu Köşesi',
    zone: 'forecourt',
  },
  forecourt_mid_w: {
    id: 'forecourt_mid_w',
    label: 'Batı Servis Yeşil Alanı',
    zone: 'forecourt',
  },
  forecourt_mid_e: {
    id: 'forecourt_mid_e',
    label: 'Otopark Orta Peyzaj Adası',
    zone: 'forecourt',
  },
  front_terrace_w: {
    id: 'front_terrace_w',
    label: 'Market Yanı Ön Teras',
    zone: 'forecourt',
  },
  front_terrace_e: {
    id: 'front_terrace_e',
    label: 'Kafe Yanı Ön Teras',
    zone: 'forecourt',
  },
  rear_west_1: {
    id: 'rear_west_1',
    label: 'Arka Bulvar Batı Bandı',
    zone: 'rearLand',
  },
  rear_center_1: {
    id: 'rear_center_1',
    label: 'Arka Bulvar Merkez Batı',
    zone: 'rearLand',
  },
  rear_center_2: {
    id: 'rear_center_2',
    label: 'Arka Bulvar Merkez Doğu',
    zone: 'rearLand',
  },
  rear_east_1: {
    id: 'rear_east_1',
    label: 'Arka Bulvar Doğu Bandı',
    zone: 'rearLand',
  },
  plaza_west: {
    id: 'plaza_west',
    label: 'Plaza Batı Köşesi',
    zone: 'plaza',
  },
  plaza_mid_left: {
    id: 'plaza_mid_left',
    label: 'Otel–Lokanta Arası Meydan',
    zone: 'plaza',
  },
  plaza_mid_right: {
    id: 'plaza_mid_right',
    label: 'Lokanta–Pist Arası Meydan',
    zone: 'plaza',
  },
  plaza_east: {
    id: 'plaza_east',
    label: 'Plaza Doğu Köşesi',
    zone: 'plaza',
  },
};

export const FESTIVAL_THEME_IDS: readonly FestivalThemeId[] = [
  'auto',
  'new_year',
  'spring_fest',
  'republic_fest',
  'none',
];

export const FESTIVAL_THEMES: Array<{ id: FestivalThemeId; label: string; desc: string }> = [
  {
    id: 'auto',
    label: 'Otomatik (Mevsime Göre)',
    desc: 'Kışın Yılbaşı Işıkları, ilkbaharda Bahar Çiçek Festivali otomatik açılır.',
  },
  {
    id: 'new_year',
    label: 'Yılbaşı Işıkları',
    desc: 'Kanopi ve binalarda renkli yılbaşı ışıkları ile kış şenliği süslemeleri.',
  },
  {
    id: 'spring_fest',
    label: 'Bahar Çiçek Festivali',
    desc: 'Çiçekli flamalar ve bahar çelenkleriyle canlı istasyon atmosferi.',
  },
  {
    id: 'republic_fest',
    label: 'Bayram Süslemesi',
    desc: 'Kırmızı-beyaz bayrak dizileri ve şölen aydınlatmasıyla kutlama görünümü.',
  },
  {
    id: 'none',
    label: 'Kapalı',
    desc: 'Özel gün süslemelerini kapatır ve standart istasyon görünümünü korur.',
  },
];

export const TURKISH_CITY_PLATES: readonly string[] = [
  '34 İST',
  '06 ANK',
  '35 İZM',
  '07 ANT',
  '16 BRS',
  '01 ADN',
  '42 KNY',
  '61 TRB',
  '26 ESK',
  '55 SMS',
  '33 MRS',
  '41 KCL',
];

export const HAPPY_REACTION_TEXTS: readonly string[] = [
  'Harika!',
  'Çok Hızlı',
  'Tertemiz',
  'Teşekkürler',
  'Süper Hizmet',
  '5 Yıldız',
];

export const FUEL_THEFT_BASE_REWARD = 180;
export const FUEL_THEFT_MIN_INTERVAL_SEC = 55;
export const FUEL_THEFT_MAX_INTERVAL_SEC = 105;

export const BRAND_COLOR_IDS: readonly BrandColorId[] = ['crimson', 'navy', 'emerald', 'amber'];

export const BRAND_COLOR_THEMES: Record<BrandColorId, BrandColorThemeDef> = {
  crimson: {
    id: 'crimson',
    name: 'Klasik Kırmızı',
    cost: 0,
    primaryHex: '#b91c1c',
    lightHex: '#dc2626',
    accentHex: '#ef4444',
    primaryNum: 0xb91c1c,
    accentNum: 0xdc2626,
  },
  navy: {
    id: 'navy',
    name: 'Kurumsal Lacivert',
    cost: 25_000,
    primaryHex: '#1e3a8a',
    lightHex: '#1d4ed8',
    accentHex: '#2563eb',
    primaryNum: 0x1e3a8a,
    accentNum: 0x2563eb,
  },
  emerald: {
    id: 'emerald',
    name: 'Zümrüt Yeşili',
    cost: 45_000,
    primaryHex: '#047857',
    lightHex: '#059669',
    accentHex: '#10b981',
    primaryNum: 0x047857,
    accentNum: 0x10b981,
  },
  amber: {
    id: 'amber',
    name: 'Kehribar Amber',
    cost: 75_000,
    primaryHex: '#b45309',
    lightHex: '#d97706',
    accentHex: '#f59e0b',
    primaryNum: 0xb45309,
    accentNum: 0xd97706,
  },
};

export function getBrandColorTheme(id: BrandColorId): BrandColorThemeDef {
  return BRAND_COLOR_THEMES[id] ?? BRAND_COLOR_THEMES.crimson;
}

export const STATION_EXPANSIONS: readonly StationExpansionDef[] = [
  {
    tier: 1,
    name: 'Standart İstasyon',
    shortLabel: 'Seviye 1',
    description: '4 pompa peronu ve 5 temel tesis arsasıyla şehir içi başlangıç istasyonu.',
    cost: 0,
    worldW: 860,
    worldH: 670,
    maxPumps: 4,
    trafficMult: 1.0,
    profitMult: 1.0,
    evSlotCount: 2,
    carWashSlotCount: 1,
    tireSlotCount: 1,
    highlights: ['4 pompa peronu', '5 temel tesis arsası', 'Standart giriş-çıkış'],
  },
  {
    tier: 2,
    name: 'Geniş Otoyol İstasyonu',
    shortLabel: 'Seviye 2',
    description: 'Sahayı genişlet, 5. pompa peronunun kilidini aç ve ekstra EV şarj cebi ekle.',
    cost: 45_000,
    worldW: 980,
    worldH: 764,
    maxPumps: 5,
    trafficMult: 1.28,
    profitMult: 1.12,
    evSlotCount: 3,
    carWashSlotCount: 1,
    tireSlotCount: 1,
    highlights: [
      '5. pompa peronu kilidi açılır',
      '+%28 araç girişi ve +%12 gelir',
      '3 EV şarj slotu ve ferah arsa aralığı',
    ],
  },
  {
    tier: 3,
    name: 'Bölge Dinlenme Tesisi',
    shortLabel: 'Seviye 3',
    description: '6. pompa peronu, çift oto yıkama ve çift lastik servisiyle tam donanımlı dinlenme tesisi.',
    cost: 185_000,
    worldW: 1100,
    worldH: 910,
    maxPumps: 6,
    trafficMult: 1.6,
    profitMult: 1.28,
    evSlotCount: 3,
    carWashSlotCount: 2,
    tireSlotCount: 2,
    highlights: [
      '6. pompa peronu kilidi açılır',
      '+%60 araç girişi ve +%28 gelir',
      'Çift Oto Yıkama & Lastik servis cebi',
      'Ağaçlı refüj ve geniş servis yolu',
    ],
  },
  {
    tier: 4,
    name: 'Dev Otoyol Kompleksi',
    shortLabel: 'Seviye 4',
    description: 'Maksimum kapasiteli dev kompleks: 4 EV hızlı şarj, geniş TIR/VIP şeritleri ve park cepleri.',
    cost: 650_000,
    worldW: 1200,
    worldH: 940,
    maxPumps: 6,
    trafficMult: 2.0,
    profitMult: 1.5,
    evSlotCount: 4,
    carWashSlotCount: 2,
    tireSlotCount: 2,
    highlights: [
      'Maksimum ferah kompleks & park cepleri',
      '+%100 araç girişi ve +%50 gelir',
      '4 EV hızlı şarj + geniş VIP/TIR şeritleri',
      'Çift yönlü geniş otoyol giriş bulvarı',
    ],
  },
];

export const OFFICE_MAX_LEVEL = 5;

export const OFFICE_LEVEL_DEFS: readonly OfficeLevelDef[] = [
  {
    level: 1,
    name: 'Yönetim Kulübesi',
    description: 'Temel saha operasyonlarını yöneten başlangıç kulübesi.',
    cost: 0,
    maxExpansionTier: 1,
    maxPumps: 2,
    maxFacilityLevel: 2,
    staffCapMult: 1.0,
    unlocks: ['Temel İstasyon Yönetimi', 'En fazla 2 Pompa', 'Dükkanlar Sv.2'],
  },
  {
    level: 2,
    name: 'Saha Yönetim Ofisi',
    description: 'Saha genişletme, 3. pompa ve otomatik tanker sevkini yöneten modern ofis.',
    cost: 28_000,
    maxExpansionTier: 2,
    maxPumps: 3,
    maxFacilityLevel: 4,
    staffCapMult: 1.25,
    unlocks: [
      'Saha Büyütme Seviye 2',
      '3. Pompa & Otomatik Tanker',
      'Dükkanlar Sv.4',
      'Personel Limiti x1.25',
    ],
  },
  {
    level: 3,
    name: '2 Katlı İstasyon Ofisi',
    description: 'Arka arazi yatırımını ve bölgesel tesis büyümesini açan iki katlı yönetim binası.',
    cost: 145_000,
    maxExpansionTier: 3,
    maxPumps: 4,
    maxFacilityLevel: 5,
    staffCapMult: 1.5,
    unlocks: [
      'Arka Arazi Satın Alma Kilidi',
      'Saha Büyütme Seviye 3',
      '4. Pompa & Dükkanlar Sv.5',
      'Personel Limiti x1.5',
    ],
  },
  {
    level: 4,
    name: '3 Katlı Bölge Merkezi',
    description: 'Çift taraflı pompa ve TIR dizel peronu gibi büyük yatırımları koordine eden bölge merkezi.',
    cost: 680_000,
    maxExpansionTier: 4,
    maxPumps: 5,
    maxFacilityLevel: 7,
    staffCapMult: 1.75,
    unlocks: [
      'Saha Büyütme Seviye 4',
      'Çift Taraflı Pompa & TIR Peronu',
      '5. Pompa & Dükkanlar Sv.7',
      'Arka Tesisler Sv.4',
    ],
  },
  {
    level: 5,
    name: '4 Katlı Genel Merkez Kulesi',
    description: 'Tüm tesislerde ve personel kadrosunda zirve kapasiteyi açan genel merkez kulesi.',
    cost: 2_400_000,
    maxExpansionTier: 4,
    maxPumps: 6,
    maxFacilityLevel: 8,
    staffCapMult: 2.0,
    unlocks: [
      '6. Pompa & Tüm Dükkanlar Sv.8',
      'Tüm Arka Arazi Tesisleri Sv.5',
      'Maksimum Personel Limiti x2',
    ],
  },
];

export function getOfficeLevelDef(level: number): OfficeLevelDef {
  const safe = Number.isFinite(level) ? Math.floor(level) : 1;
  const clamped = Math.max(1, Math.min(OFFICE_MAX_LEVEL, safe));
  return OFFICE_LEVEL_DEFS[clamped - 1];
}

export const WEST_FRONT_COST = 30_000;
export const WEST_BACK_COST = 90_000;
export const WEST_NORTH_COST = 60_000;
export const WEST_SOUTH_COST = 25_000;
export const REAR_LAND_COST = 2_500_000;
export const REAR_LAND_REQUIRED_OFFICE = 3;

export const EAST_WING_UNLOCK_COST = 6_500_000;
export const EAST_WING_REQUIRED_OFFICE_LEVEL = 4;

export const HOSPITALITY_FACILITY_IDS: readonly HospitalityFacilityId[] = [
  'motel',
  'diner',
  'helipad',
];

export const HOSPITALITY_FACILITY_DEFS: Record<HospitalityFacilityId, HospitalityFacilityDef> = {
  motel: {
    id: 'motel',
    name: 'Mini Otel / Motel',
    shortName: 'Mini Otel',
    description:
      'Uzun yol konukları gece konaklar; şafak vakti toplu oda ödemesi ve bahşiş bırakır.',
    baseCost: 850_000,
    costMult: 1.85,
    maxLevel: 5,
    requiredOfficeLevel: 4,
  },
  diner: {
    id: 'diner',
    name: '24 Saat Drive-Thru Lokanta',
    shortName: 'Drive-Thru',
    description:
      'Araçlar sıraya girip pencereden sipariş verir; içerideki masalar 7/24 gelir üretir.',
    baseCost: 720_000,
    costMult: 1.8,
    maxLevel: 5,
    requiredOfficeLevel: 4,
  },
  helipad: {
    id: 'helipad',
    name: 'VIP Helikopter Pisti',
    shortName: 'Helikopter Pisti',
    description:
      'VIP konuklar helikopterle iniş yapar; otel ve VIP garaja dev prestij kazandırır.',
    baseCost: 2_400_000,
    costMult: 2.15,
    maxLevel: 3,
    requiredOfficeLevel: 5,
  },
};

export const SUPPLY_IDS: readonly SupplyId[] = ['marketStock', 'cafeStock', 'dinerStock'];

export const SUPPLY_DEFS: Record<
  SupplyId,
  { id: SupplyId; label: string; facilityLabel: string; wholesaleCostPer100: number }
> = {
  marketStock: {
    id: 'marketStock',
    label: 'Market Raf Stoğu',
    facilityLabel: '7/24 Market',
    wholesaleCostPer100: 480,
  },
  cafeStock: {
    id: 'cafeStock',
    label: 'Kafe & Kahve Stoğu',
    facilityLabel: 'Otoyol Kafe',
    wholesaleCostPer100: 560,
  },
  dinerStock: {
    id: 'dinerStock',
    label: 'Lokanta Mutfak Stoğu',
    facilityLabel: 'Drive-Thru Lokanta',
    wholesaleCostPer100: 720,
  },
};

export const TURKISH_STAFF_NAMES: readonly string[] = [
  'Ahmet Y.',
  'Zeynep K.',
  'Emre D.',
  'Elif S.',
  'Burak T.',
  'Selin A.',
  'Mert Ö.',
  'Ayşe C.',
  'Kerem B.',
  'Deniz M.',
  'Caner P.',
  'Gamze R.',
  'Onur G.',
  'Buse N.',
  'Hakan Ş.',
  'Ceren V.',
  'Volkan U.',
  'Melis K.',
  'Serhat E.',
  'Derya H.',
  'Tolga Ç.',
  'İrem A.',
  'Kaan F.',
  'Ece T.',
];

export const VEHICLE_CATALOG_IDS: readonly VehicleCatalogId[] = [
  'sedan',
  'taxi',
  'suv',
  'camper',
  'beetle',
  'supercar',
  'rally',
  'limousine',
  'van',
  'tir',
  'ev_sedan',
  'ev_suv',
  'supply_truck',
  'motorcycle',
  'classic_club',
  'helicopter',
];

export const VEHICLE_CATALOG_DEFS: Record<VehicleCatalogId, VehicleCatalogDef> = {
  sedan: {
    id: 'sedan',
    name: 'Şehir Sedanı',
    category: 'standard',
    description: 'Otoyolun en sık uğrayan günlük binek aracı.',
    discoveryReward: 150,
  },
  taxi: {
    id: 'taxi',
    name: 'Sarı Ticari Taksi',
    category: 'standard',
    description: 'Şehir içi ve havalimanı hattından sürekli uğrayan ticari taksi.',
    discoveryReward: 220,
  },
  suv: {
    id: 'suv',
    name: '4x4 Aile SUV',
    category: 'standard',
    description: 'Geniş depolu uzun yol arazi ve aile aracı.',
    discoveryReward: 260,
  },
  camper: {
    id: 'camper',
    name: 'Uzun Yol Karavanı',
    category: 'rare',
    description: 'Tatil rotasında konaklama ve kafe molası veren gezi karavanı.',
    discoveryReward: 680,
  },
  beetle: {
    id: 'beetle',
    name: 'Klasik Vosvos',
    category: 'rare',
    description: 'Nostaljik hatlarıyla koleksiyoncuların gözdesi klasik otomobil.',
    discoveryReward: 950,
  },
  supercar: {
    id: 'supercar',
    name: 'VIP Süper Spor',
    category: 'vip',
    description: 'Yüksek oktanlı yakıt ve yüksek bahşiş bırakan egzotik spor otomobil.',
    discoveryReward: 2400,
  },
  rally: {
    id: 'rally',
    name: 'Ralli Yarış Aracı',
    category: 'rare',
    description: 'Özel çıkartmalı ve yüksek devirli etap yarış otomobili.',
    discoveryReward: 1750,
  },
  limousine: {
    id: 'limousine',
    name: 'VIP Uzatılmış Limuzin',
    category: 'vip',
    description: 'Protokol konuklarını taşıyan lüks uzun şasi limuzin.',
    discoveryReward: 3400,
  },
  van: {
    id: 'van',
    name: 'Ticari Panelvan',
    category: 'standard',
    description: 'Bölge dağıtımı yapan hızlı teslimat panelvanı.',
    discoveryReward: 280,
  },
  tir: {
    id: 'tir',
    name: 'Ağır Lojistik TIR',
    category: 'service',
    description: 'Yüksek hacimli dizel ikmali yapan uluslararası nakliye çekicisi.',
    discoveryReward: 900,
  },
  ev_sedan: {
    id: 'ev_sedan',
    name: 'Elektrikli Sedan',
    category: 'service',
    description: 'Ultra hızlı DC şarj ünitesini tercih eden yeni nesil elektrikli sedan.',
    discoveryReward: 780,
  },
  ev_suv: {
    id: 'ev_suv',
    name: 'Elektrikli SUV',
    category: 'service',
    description: 'Yüksek batarya kapasiteli sessiz ve prestijli elektrikli SUV.',
    discoveryReward: 1050,
  },
  supply_truck: {
    id: 'supply_truck',
    name: 'Tedarik Kamyoneti',
    category: 'service',
    description: 'Market, kafe ve lokanta raflarını dolduran toptan dağıtım kamyoneti.',
    discoveryReward: 480,
  },
  motorcycle: {
    id: 'motorcycle',
    name: 'Tur Motosikleti',
    category: 'standard',
    description: 'Kısa yakıt ve sıcak kahve molası veren otoyol motosikleti.',
    discoveryReward: 350,
  },
  classic_club: {
    id: 'classic_club',
    name: 'Klasik Kulüp Coupe',
    category: 'rare',
    description: 'Buluşma günlerinde ortaya çıkan nadir koleksiyon klasik coupe.',
    discoveryReward: 1500,
  },
  helicopter: {
    id: 'helicopter',
    name: 'VIP Özel Helikopter',
    category: 'vip',
    description: 'Helikopter pistine iniş yapan seçkin konukların özel hava aracı.',
    discoveryReward: 5000,
  },
};

export const REAR_FACILITY_IDS: readonly RearFacilityId[] = [
  'fuelSilo',
  'driverRest',
  'detailGarage',
  'greenPark',
];

export const REAR_FACILITY_UPGRADES: UpgradeDef<RearFacilityId>[] = [
  {
    id: 'fuelSilo',
    name: 'Ana Yakıt Silosu',
    description:
      'Arka arazide yüksek hacimli yakıt silosu kurar; her depo kapasitesini büyütür ve toptan yakıt alım maliyetini düşürür.',
    icon: 'silo',
    baseCost: 180_000,
    costMultiplier: 2.15,
    maxLevel: 5,
    effectText: (lvl) =>
      lvl === 0 ? 'İnşa Edilmedi' : `+${lvl * 450} L Kapasite • -%${lvl * 4} Toptan Alım`,
  },
  {
    id: 'driverRest',
    name: 'TIR & Şoför Dinlenme Tesisi',
    description:
      'Uzun yol şoförlerine özel dinlenme ve duş tesisi kurar; pasif gelir, ağır vasıta kârı ve yıldız puanı kazandırır.',
    icon: 'driverRest',
    baseCost: 240_000,
    costMultiplier: 2.15,
    maxLevel: 5,
    effectText: (lvl) =>
      lvl === 0
        ? 'İnşa Edilmedi'
        : `+₺${lvl * 240}/sn • +%${lvl * 18} TIR/Otobüs • +${(lvl * 0.08).toFixed(2).replace('.', ',')} Yıldız`,
  },
  {
    id: 'detailGarage',
    name: 'VIP Detay & Kaplama Garajı',
    description:
      'Seramik kaplama ve detaylı bakım garajıyla yüksek pasif gelir ve VIP araç gelir artışı sağlar.',
    icon: 'detailGarage',
    baseCost: 360_000,
    costMultiplier: 2.2,
    maxLevel: 5,
    effectText: (lvl) =>
      lvl === 0 ? 'İnşa Edilmedi' : `+₺${lvl * 360}/sn • +%${lvl * 22} VIP Geliri`,
  },
  {
    id: 'greenPark',
    name: 'Yeşil Park & Oturma Alanı',
    description:
      'Gölgelik ağaçlar ve oturma alanıyla istasyon puanını, yaya ve otopark müşteri akışını yükseltir.',
    icon: 'greenPark',
    baseCost: 150_000,
    costMultiplier: 2.1,
    maxLevel: 5,
    effectText: (lvl) =>
      lvl === 0
        ? 'İnşa Edilmedi'
        : `+${(lvl * 0.14).toFixed(2).replace('.', ',')} Yıldız • +%${lvl * 8} Yaya & Otopark`,
  },
];

export const LOAN_OFFERS: readonly LoanOfferDef[] = [
  {
    id: 'starter_loan',
    name: 'İşletme Kredisi',
    principal: 150_000,
    interestRate: 0.12,
    totalRepay: 168_000,
    paymentPerMin: 28_000,
    description: 'Ofis yükseltmesi, yeni pompa ve erken tesis yatırımları için düşük taksitli işletme finansmanı.',
  },
  {
    id: 'growth_loan',
    name: 'Büyüme Kredisi',
    principal: 750_000,
    interestRate: 0.14,
    totalRepay: 855_000,
    paymentPerMin: 114_000,
    description: 'Saha büyütme, çift taraflı pompa ve bölge merkezi projeleri için orta ölçekli yatırım kredisi.',
  },
  {
    id: 'expansion_loan',
    name: 'Arazi Yatırım Kredisi',
    principal: 2_500_000,
    interestRate: 0.15,
    totalRepay: 2_875_000,
    paymentPerMin: 345_000,
    description: 'Arka arazi satın alımı ve büyük arka tesis kurulumları için yüksek limitli finansman.',
  },
];

export const PATCH_NOTES: readonly PatchNoteEntry[] = [
  {
    version: 'v23.0',
    date: '27 Aralık 2026',
    title: 'Yeni Araçlar, Motosikletler, Hafriyat Kamyonları & Gerçekçi İnsan Kadrosu',
    items: [
      '7 yeni binek ve ticari araç (Hatchback, 4x4 Pick-up, Nostalji Sedan, Servis Minibüsü, Zırhlı Banka Aracı, Soğuk Zincir Frigo) 3-yönlü 2.5D HiDPI olarak oyuna eklendi.',
      '4 yeni motosiklet çeşidi (Kurye Scooter, Chopper/Cruiser, Enduro Macera Motoru, Elektrikli Moped) kasklı sürücüleriyle eklendi.',
      '4 dev ağır vasıta ve şantiye aracı (Damperli Hafriyat Kamyonu, Beton Mikseri, Mini Ekskavatörlü Lowbed, İtfaiye Aracı) otoyol ve TIR peronuna eklendi.',
      'NPC müşteri çeşitliliği 3 tipten 12 gerçekçi 2.5D karaktere çıkarıldı (şantiye baretli şoför, deri ceketli motorcu, iş insanı, turist, kurye vb.) ve indikleri araçla eşleştirildi.',
      'Tüm çalışanlar (Pompacı, Teknisyen, Güvenlik, Oto Yıkama, Barista, Depo Görevlisi) farklı saç/ten varyasyonları, role özel iş kıyafetleri, el aletleri ve Sv.4+ kıdemli yaka şeridiyle gerçekçi insan olarak yenilendi.',
    ],
  },
  {
    version: '3D Beta v1.2',
    date: '31 Aralık 2026',
    title: 'Personel Yönetimi ve Arayüz Yenilemesi',
    items: [
      'Personel yorgunluk sistemi kaldırıldı; çalışanlar artık yorgunluk nedeniyle yavaşlamaz veya molaya ayrılmaz.',
      'Günlük personel maaşları eklendi; maaşlar simülasyon süresine orantılı tahsil edilir ve vardiya primleri şeffaf biçimde ayrılır.',
      'Toplu personel geliştirme sistemi eklendi: tekli, mesleğe göre ve tüm kadroyu onay penceresiyle bir seviye yükseltebilirsin.',
      'Personel seviyelerinin avantajları geliştirildi; 10 mesleğin tamamında Sv.1–Sv.5 bireysel seviye verimi gerçek ekonomiye yansır.',
      'İşçiler ekranı özet kartı, kompakt vardiya çubuğu ve İşe Al / Ekibim / Eğitim alt sekmeleriyle yenilendi.',
      'İstatistik ve finans ekranları Genel / Finans / İşletme sekmeleri ve gerçekleşmiş gider ayrımıyla yenilendi.',
      'Son 7 oyun gününü karşılaştıran günlük performans grafikleri eklendi.',
      'Başarımlar ana menüde bağımsız bir sekmeye taşındı; filtreler ve ölçülebilir ilerleme çubukları eklendi.',
      'Araç koleksiyonunun görsel tasarımı tok çerçeveli kartlar, ortalanmış fotoğraflar ve yenilenen başlık/filtrelerle iyileştirildi.',
      'Mobil arayüz ve dar ekran yerleşimleri iyileştirildi.',
    ],
  },
  {
    version: '3D Beta v1.1.1',
    date: '31 Aralık 2026',
    title: 'Geleneksel Anadolu köyü ve 6 ürünlü tarlalar',
    items: [
      'İstasyon çevresindeki köy evleri cumbalı Anadolu konağı, avlulu köy evleri, köy kahvesi, taş çeşme ve ulu çınarlı köy meydanıyla baştan çizildi.',
      'Doğu çiftlik bölgesine tahıl silolu büyük ambar, tarım serası, kırsal su deposu kulesi ve park etmiş saman römorklu traktör eklendi.',
      'Tarlalar 6 farklı tarım ürünüyle (buğday, sürülmüş toprak, sebze, ayçiçeği, üzüm bağı ve zeytinlik) kuru taş duvarlar ve ahşap çitlerle zenginleştirildi.',
      'Gece sıcak yanan köy sokak lambaları, pencere ve fener ışıkları ile 4 mevsim renk geçişleri mevcut performans bütçesi korunarak eklendi.',
    ],
  },
  {
    version: '3D Beta v1.1',
    date: '31 Aralık 2026',
    title: 'Karşı Yaka ve yenilenen kır manzarası',
    items: [
      'Yeni istasyonlarda yol kenarını 30.000 TL’ye, ardından arka parseli 90.000 TL’ye alabilirsin. Doğu Kanadı 10 metre genişledi.',
      'Uzak tarlalar, köy evleri ve çiftlikler yenilendi. Mevcut kayıtların arazi sınırları korundu.',
      'Saha kapasitesini Yönetim Ofisinden, renk ve bayrağı Ayarlar → Görünüm bölümünden yönetebilirsin.',
      'Stil kartlarında seçtiğin yapıyı görürsün. Gün sonu Z raporu artık otomatik açılır.',
    ],
  },
  {
    version: '3D Beta v1.0.3',
    date: '31 Aralık 2026',
    title: '61 araçlık koleksiyon',
    items: [
      'İstatistikler ekranında 61 aracın görselini inceleyebilir, kategoriye göre filtreleyebilir ve eksik araçları nerede bulacağını görebilirsin.',
      'Önceki keşiflerin korundu. Yeni araç gövdeleri artık ayrı ayrı sayılıyor.',
      'Elektrikli Coupé artık şarj istasyonuna da uğruyor.',
    ],
  },
  {
    version: '3D Beta v1.0.2',
    date: '31 Aralık 2026',
    title: '36 yeni araç görünümü ve 32 renk',
    items: [
      'Trafiğe 10 binek otomobil, 6 arazi ve özel kullanım aracı, 7 ticari araç, 7 ağır vasıta ve 6 motosiklet görünümü eklendi.',
      'Araçlar istasyona girişten çıkışa kadar aynı rengi ve gövdeyi korur. Müşteri kartında aracın modelini ve rengini görebilirsin.',
      'Ağır vasıta pompasında dönen beton mikserlerine, otomobil taşıyıcılarına ve farklı miktarlarda yük taşıyan kamyonlara rastlayabilirsin.',
      'Oto yıkamaya artık farklı araçlar geliyor. Elektrikli motosikletler şarj istasyonuna uğruyor. Parkta sürücüsü inen motosikletler ayaklık üzerinde duruyor.',
    ],
  },
  {
    version: '3D Beta v1.0.1',
    date: '31 Aralık 2026',
    title: 'İstasyon trafiği ve yaya yolları',
    items: [
      'Araçlar satılık parsellerin çevresinden dolaşır. Otoparka açık taraftan girer ve geri çıkar.',
      'Müşteriler park sıralarının arasından yürür, yaklaşan araçları bekler ve ana yolu belirlenen noktadan geçer.',
      'Ek tesis kuyrukları kısaltıldı. Stok bekleyen lokanta müşterileri teslimat yolunu uzun süre kapatırsa ücret ödemeden ayrılır.',
    ],
  },
  {
    version: '3D Beta v1.0',
    date: '30 Aralık 2026',
    title: 'Tek taraftan başlayan istasyon',
    items: ['Klasik ve 3D artık ayrı kaydedilir. Sıfırlama yalnız açık oyunu etkiler.', 'Yeni istasyonda ofis, depo, fiyat tabelası ve ilk pompa aynı tarafta.', 'Karşı yakadaki iki eşit parseli ayrı ayrı satın alabilirsin.', 'Marketin yerini ilk inşaatta seçebilirsin.'],
  },
  {
    version: '3D Beta · Paket 9I.4.1',
    date: '30 Aralık 2026',
    title: 'Atölye kayıt güvenliği',
    items: ['Renk satın alımı ve tamamlanmamış isim değişiklikleri koruma altına alındı.'],
  },
  {
    version: '3D Beta · Paket 9I.4',
    date: '30 Aralık 2026',
    title: 'Marka Kimliği, Çevre Tonları ve Tasarımlarım Galerisi',
    items: [
      'İstasyon Tasarım Atölyesi beş sekmeye genişletildi: Stiller, Yapılar, Kimlik, Çevre ve Tasarımlarım (mobilde yatay kaydırılabilir sekme şeridi).',
      'Kimlik sekmesinde canlı istasyon adı düzenleme, 4 marka rengi için güvenli kilitli önizleme/satın alma, 3 özgün geometrik amblem (Damla, Yol, Dağ) + Amblemsiz seçenek ve kalıcı sıcak/soğuk gece ışığı tonu eklendi.',
      'Çevre sekmesinde bordür ve yaya zemini tonları (Standart, Açık taş, Sıcak kum, Grafit) bağımsız seçilebilir hale getirildi; elle boyanan zemin hücreleri, ana asfalt ve yol çizgileri korundu.',
      'Gerçek 12 dekorasyon kataloğundan mimari aileye uygun dekorasyon önerileri ve mevcut dekor mağazasına 3 seçenekli güvenli geçiş eklendi.',
      'Tasarımlarım sekmesinde 3 sabit tasarım yuvası, paylaşılan 3D kart önizlemeleri, geçici Önizle, tek adımlı Taslağa yükle, yeniden adlandırma, üzerine yazma ve orta yuvayı güvenle silme eklendi.',
    ],
  },
  {
    version: '3D Beta · Paket 9I.3',
    date: '30 Aralık 2026',
    title: 'Tüm Tesislerin Mimari Dönüşümü (14 Yeni Tesis)',
    items: [
      'Yerleşimde bir yapı seçip Görünüm’e geçtiğinde atölye doğrudan o yapının ayarlarını açar.',
      'İstasyon Tasarım Atölyesi 14 yeni tesise genişletildi: Kafe, Lokanta, Motel, Oto Yıkama, Lastikçi, EV Şarj, Yakıt Deposu, Yakıt Silosu, Şoför Dinlenme, Detay Garajı, Yeşil Park, Helikopter Pisti, Otopark ve Hava & Su.',
      'Her tesis Klasik, Ege, Kent ve Anadolu ailelerinde gerçek 3D cephe, saçak, doğrama, balkon, portal ve tabela detaylarıyla ayrı ayrı veya parça bazında kişiselleştirilebilir.',
      'Yapılar listesi 6 kategoriye ayrıldı; Motel balkon seçimi yalnızca balkonlu seviyelerde (Sv.3+) gösterilir, katalog önizlemeleri istasyon tasarımıyla eşleşir.',
      'Onay penceresi açıkken klavye odak tuzağı ve arka plan etkileşim kilidi eklendi; tüm aktif yıkama, lojistik depo ve POT6 kayıt uyumluluğu korundu.',
    ],
  },
  {
    version: '3D Beta · Paket 9I.2.1',
    date: '30 Aralık 2026',
    title: 'Tasarım Atölyesi Güvenilirlik ve Optimizasyon',
    items: [
      'Mobil ve tarayıcı geri tuşuna tam taslak koruması eklendi: kaydedilmemiş değişiklikte 3 seçenekli onay penceresi (Uygula ve çık, Vazgeç, Düzenlemeye dön) açılır.',
      'Ana stili istasyondan alma ile yapıyı tamamen sıfırlama işlemleri ayrıldı; özel parça sayısı ve yapı durumu rozetleri netleştirildi.',
      'Tümüne uygula ve Sıfırla işlemleri yalnızca aktif yapılara uygulanarak gizli veya henüz alınmamış yapıların kayıtlı tercihleri korundu.',
      'Mimari çözümleyici sabit karelerde sıfır gereksiz hesaplama yapacak şekilde optimize edildi; 360×800 küçük ekranlar ve onay kilidi güçlendirildi.',
    ],
  },
  {
    version: '3D Beta · Paket 9I.2',
    date: '30 Aralık 2026',
    title: 'İstasyon Tasarım Atölyesi ve Dört Mimari Aile',
    items: [
      'Kalem simgesinden Yerleşim ve Görünüm arasında 3 seçenekli güvenli geçişle tam İstasyon Tasarım Atölyesi açılır.',
      'Klasik, Ege, Kent ve Anadolu mimari aileleri gerçek 3D siluet, saçak, çerçeve ve malzeme detaylarıyla eklendi.',
      'Tüm normal pompalar (toplu veya tekil), TIR pompası, Market (8 seviye), Yönetim Ofisi (5 seviye) ve Fiyat Totemi yapı ve parça bazında kişiselleştirilebilir.',
      'Canlı önizleme, Önce/Sonra karşılaştırması, 20 adımlı Geri al/İleri al, doğrudan 3D yapı seçimi ve daraltılabilir mobil alt panel eklendi.',
      'Tüm mimari tercihler tamamen kozmetik ve ücretsizdir; POT6 kayıt, şube geçişi ve ekonomi akışıyla uyumludur.',
    ],
  },
  {
    version: '3D Beta · Paket 9I.1',
    date: '29 Aralık 2026',
    title: 'İstasyon mimarisi • Ege',
    items: [
      'Kalem simgesinden Görünüm’e gir. Pompa 1, market ve fiyat toteminde Klasik ile Ege’yi aynı açıdan karşılaştır.',
      'Işığı ve kamerayı değiştirebilirsin. Oyun deneme boyunca durur. Uygula seçimini ücretsiz kaydeder.',
    ],
  },
  {
    version: '3D Beta · Paket 9G',
    date: '29 Aralık 2026',
    title: 'Yaşayan dünya ve atmosfer',
    items: [
      'Uzaklaştırma ve alçak bakışta zemin sınırları genişletildi. Kamera ve düzenleme düğmeleri aynı sırada.',
      'Pompacıların yürüyüşü, araçların yakın plan detayları ve otoparkta bardak toplama hareketi yenilendi.',
      'Kamera menüsünden motor, doğa ve hizmet seslerini ayrı ayrı ayarlayabilirsin.',
      'Yağmurda su sıçramaları ve ışık izleri, sonbaharda yapraklar, kışın egzoz buharı ve market çatısında kar eklendi.',
    ],
  },
  {
    version: '3D Beta · Paket 9F',
    date: '29 Aralık 2026',
    title: 'İstasyonu izle ve yönet',
    items: [
      'Kamera & analiz üzerinden sinematik tura çık, tesislere odaklan veya serbest kamerayla fotoğraf çek.',
      'Araç seç ile araçları, bilgi kartlarıyla müşteri ve çalışanları takip et.',
      'Son 60 oyun saniyesinin yoğunluk haritasını incele. Otomatik sipariş eşiklerini, nakit rezervini ve mola politikasını belirle.',
    ],
  },
  {
    version: 'Paket 9E.8',
    date: '29 Aralık 2026',
    title: 'Saha büyütme ve teslimat güvenliği',
    items: [
      'Klasik görünümde saha büyütüldüğünde yoldaki yakıt ve ürün siparişlerinin kalan miktarı stoklara aktarılır.',
      'Onay ve kayıt yükleme pencereleri açıkken klasik sahnedeki etkileşimler engellenir.',
      '3D yerleşimde çakışma nedeniyle gizlenen tesislerin ışıkları, zemin işaretleri ve bina ayrıntıları da gizlenir.',
    ],
  },
  {
    version: '3D Beta · Paket 9E.7',
    date: '29 Aralık 2026',
    title: 'Sistem Sağlamlaştırma ve Hata Düzeltmeleri',
    items: [
      'Otomatik tedarik sistemi 2D ve 3D modlarında ortak karara bağlandı: nakit toplu siparişe yetmediğinde en düşük stoklu karşılanabilir tesise tekil sipariş verilir; kapalı veya yoldaki tesisler toplu maliyeti şişirmez.',
      'Şube geçişlerinde bekleyen teslimatlar, eski gelir hızı, vardiya yorgunluğu, kampanyalar, açık modallar, inceleme kartları ve geçici 3D ekipmanların eksiksiz temizlenmesi sağlandı.',
      'Kayıt sistemi POT6 uyumluluğu korunarak null/NaN/Infinity değerlere karşı sertleştirildi; geçerli sıfır değerlerinin (0 TL, %0 stok, 0 personel/enerji) korunması sağlandı.',
      'Finans özeti kasiyer, barista ve güneş enerjisi pasif gelirleriyle hizalandı; anında personel rotasyonunda kadro enerjisi, taşınan bank/ofis davranışları ve depo çalışanının koli taşıma aşamaları senkronize edildi.',
      'Arayüzde ESC ile kapatma, düzenleme modundayken modal çakışmasının önlenmesi, Tesisler sekmesi kaydırma kararlılığı, GPU doku/ağaç bellek temizliği ve mobil ses devamlılığı iyileştirildi.',
    ],
  },
  {
    version: '3D Beta · Paket 9E.6',
    date: '29 Aralık 2026',
    title: 'Teslimatlar',
    items: ['Gece teslimatlarının görünümü iyileştirildi.'],
  },
  {
    version: '3D Beta · Paket 9E.5',
    date: '29 Aralık 2026',
    title: 'Teslimatlar',
    items: ['Kamyonlara dokunarak teslimat bilgilerini inceleyebilirsin.'],
  },
  {
    version: '3D Beta · Paket 9E.4',
    date: '29 Aralık 2026',
    title: 'Teslimatlar',
    items: ['Yükleme alanı ve stok görünümü depo seviyesine göre değişiyor.'],
  },
  {
    version: '3D Beta · Paket 9E.3',
    date: '29 Aralık 2026',
    title: 'Teslimatlar',
    items: ['Depo çalışanı teslimat sırasında kasa taşımaya başladı.'],
  },
  {
    version: '3D Beta · Paket 9E.2',
    date: '29 Aralık 2026',
    title: 'Teslimatlar',
    items: ['Tedarik kamyonunun kapıları ve kasa boşaltma hareketleri yenilendi.'],
  },
  {
    version: '3D Beta · Paket 9E.1',
    date: '29 Aralık 2026',
    title: 'Teslimatlar',
    items: ['Yakıt tankerinde hortum bağlantısı ve dolum hareketleri eklendi.'],
  },
  {
    version: '3D Beta · Paket 9E',
    date: '29 Aralık 2026',
    title: 'Yaşayan Lojistik ve Gerçekçi Teslimatlar',
    items: [
      'Yakıt tankeri artık yanaşma, servis hazırlığı, kauçuk hortum bağlantısı, yakıt aktarımı ve ayrılış aşamalarıyla çalışır; taşınmış veya döndürülmüş depoyla tam senkron kalır.',
      'Tedarik kamyonuna dışa açılan çift arka kapı ve sipariş içeriğine göre kademeli boşalan kraft koli/palet yükleri eklendi.',
      'Depo çalışanı (9D vardiya ve mola sistemiyle uyumlu) aktif tedarik teslimatlarında kamyon arkasından rıhtıma iki eliyle koli taşır; çalışan yokken teslimatlar sorunsuz tamamlanır.',
      'Depo doğu yükleme rıhtımına rulo kapı, platform, çelik raflar ve gerçek ürün stokuna bağlı 4 kademeli dinamik stok görselleri eklendi.',
      '3D sahnede yakıt tankerine veya tedarik kamyonuna dokunarak gerçek teslimat durumunu, yakıt/yük özetini, canlı ilerleme çubuğunu ve kalan süreyi salt-okunur inceleme kartından görebilirsin.',
    ],
  },
  {
    version: '3D Beta · Paket 9D',
    date: '29 Aralık 2026',
    title: 'İstasyonda bir vardiya',
    items: [
      '3D sahnede çalışana dokunarak görevini, seviyesini, XP ve enerjisini gör.',
      'Molaya çıkan ekip boş banklara veya ofise yönelir. Vardiya değişiminde müsait çalışanlar ofise uğrar.',
    ],
  },
  {
    version: '3D Beta · Paket 9C',
    date: '29 Aralık 2026',
    title: 'Anadolu Yolunda Bir Mola',
    items: [
      'İstasyonun çevresine kiremit çatılı köy evleri, tarlalar, kavaklar ve ormanlık tepeler eklendi.',
      'Tarlalar mevsime göre renk değiştiriyor. Yağmurdan sonra yol kenarları yavaşça kuruyor, akşamları köyün pencereleri aydınlanıyor.',
      'Otoyolda karavanlardan otobüslere kadar farklı araçlar geçiyor. Yüksek kalitede tarlaların üzerinde kuşlar ve bulut gölgesi görülebiliyor.',
    ],
  },
  {
    version: '3D Beta · Paket 9B.4',
    date: '29 Aralık 2026',
    title: 'Otopark erişimi ve güvenli inşaat',
    items: [
      'Otoparka ulaşabilen pompa yoksa inşa etmeden veya düzeni uygulamadan önce uyarı alırsın. İstersen yine de devam edebilirsin.',
      'İnşaat bedeli son yol kontrolünden sonra kesilir. 2D’de aldığın tesislerin ücretsiz yerleşimi diğer satın alımları etkilemez.',
    ],
  },
  {
    version: '3D Beta · Paket 9B.3',
    date: '29 Aralık 2026',
    title: 'Merkezi Sahiplik, Satın Alırken Konum Seçme, Simetrik İstasyon Haritası & Yaya Yol Verme',
    items: [
      'Satın alınmamış binaların görünmez alan, parsel, servis yolu, çarpışma kutusu ve duvar engeli rezervasyonları kaldırıldı; tüm 3D sistemler tek merkezi sahiplik ve aktiflik kontrolüne bağlandı.',
      'Yeni yapılar ilk kez satın alınırken 3D haritada gerçek boyutlu yarı saydam hayalet önizleme ile konum seçme, 90° döndürme, akıllı ilk boş hücre önerisi ve atomik tek-seferli satın alma akışı eklendi; 2D görünümde dolu varsayılan slota alınan yapılar için ücretsiz güvenli yerleşim desteği eklendi.',
      'Doğu ve Batı istasyon sahaları ana yol (X = 0) ekseninde tam simetrik hale getirildi (her iki tarafta 50 x 104 m = 5.200 m², Z = [-52, +52], yapı sınırı ±48 ve kapılar ±50); Doğu Kanadı duvar/çit geometrisi varsayılan Kafe ve Otopark yapılarıyla çakışmayacak biçimde hizalandı.',
      'Tüm Alan (overview) kamerası yeni simetrik ±52 sınırlara göre ana yol merkezinde her iki tarafı eşit ölçekle kadrajlayacak biçimde hizalandı.',
      '3D yayaların araç yaklaşırken kaymadan gerçek dünya konumunda durup yol vermesi, aile üyelerinin liderle uyumlu beklemesi ve araç geçince ışınlanmadan yumuşakça yürümeye devam etmesi sağlandı.',
    ],
  },
  {
    version: '3D Beta · Paket 9B.2',
    date: '29 Aralık 2026',
    title: 'Müşteriler',
    items: ['Müşteri kartları ve dokunma algılama iyileştirildi.'],
  },
  {
    version: '3D Beta · Paket 9B.1',
    date: '29 Aralık 2026',
    title: 'Müşteriler',
    items: ['Müşterilere farklı profiller, aile grupları ve yürüyüşler eklendi.'],
  },
  {
    version: '3D Beta · Paket 9B',
    date: '29 Aralık 2026',
    title: '3D Yaşayan Müşteriler, Aile Grupları ve Müşteri İnceleme Kartı',
    items: [
      '8 müşteri profili (Aceleci Sürücü, Aile Müşterisi, Uzun Yol Şoförü, Turist, İş İnsanı, Düzenli Müşteri, Elektrikli Araç ve Motosikletli Müşteri) ve 14 temel görsel arketiple gerçek boy ve çocuk oranları eklendi.',
      'Uygun araç kapasitesine göre 2-4 kişilik aile ve arkadaş grupları eklendi; tüm grup tek ekonomik satışla yönetilir, dar alanda tek sıraya geçer ve araç çıkışında eksiksiz araca biner.',
      'Gerçek satış sonucuna bağlı market poşeti ve kahve bardağı, yağmurda şemsiye, mesafeye bağlı yürüyüş, bekleme mikro davranışları ve taşınabilir park bankında oturma eklendi.',
      'Görünür müşterilere tıklama/dokunma ile açılan kompakt Müşteri İnceleme Kartı eklendi; duvar arkası AABB gizleme koruması, canlı faaliyet ve gerçek harcama takibi, ESC/dışarı tıklama ve ayrılışta otomatik kapanma desteklenir.',
    ],
  },
  {
    version: '3D Beta · Paket 9A.1',
    date: '29 Aralık 2026',
    title: 'Araçlar',
    items: ['Park eden araçların görünümü, tekerlekleri ve kapı hareketleri düzeltildi.'],
  },
  {
    version: '3D Beta · Paket 9A',
    date: '29 Aralık 2026',
    title: '3D Gerçekçi Araç Animasyonları, Kirlenme ve Senkron Oto Yıkama',
    items: [
      'Tüm 3D araç sınıflarına ve depo kamyonlarına gerçek mesafeye bağlı tekerlek dönüşü ve yumuşak ön aks direksiyon hareketi eklendi.',
      'Kalkış, frenleme ve virajlarda sınıfına göre ölçeklenen dengeli ağırlık transferi ve süspansiyon hareketi eklendi.',
      'Akıllı fren lambaları, manevraya göre faz farklı dönüş sinyalleri, geri vites lambası ve park ile trafik beklemesini ayıran gece far davranışı geliştirildi.',
      'Pompa dolumu sırasında araca uygun tarafta açılıp kapanan yakıt kapağı, elektrikli araç şarj göstergesi ve otoparkta yolcu iniş-binişine bağlı kapı animasyonu eklendi.',
      'Araçlara deterministik yol kiri ve yağmur tonu eklendi; oto yıkama araçları hizmet ilerledikçe kademeli olarak temizlenip parlak biçimde çıkış yapar.',
    ],
  },
  {
    version: '3D Beta · Paket 8',
    date: '29 Aralık 2026',
    title: 'Satılık araziler',
    items: ['İstasyon zemini birleştirildi. Satılık arazilere çit ve tabela eklendi.'],
  },
  {
    version: '3D Beta · Paket 7',
    date: '29 Aralık 2026',
    title: 'Araç geçişleri',
    items: ['Bina ve tank çevresindeki araç rotaları ile giriş ve çıkış işaretleri yenilendi.'],
  },
  {
    version: '3D Beta · Paket 6',
    date: '29 Aralık 2026',
    title: 'İstasyonda vardiya',
    items: ['Çalışanların görevleri, müşterilerin yürüyüşleri, gece aydınlatması ve zemin detayları yenilendi.'],
  },
  {
    version: '3D Beta · Paket 5',
    date: '29 Aralık 2026',
    title: 'Trafik ve düzenleme',
    items: ['Araç hızları eşitlendi. Yapıları anında taşıma ve döndürme eklendi.'],
  },
  {
    version: '3D Beta · Paket 1–4',
    date: '29 Aralık 2026',
    title: 'İlk 3D istasyon',
    items: ['Ofis, market, pompalar ve hizmet tesisleri üç boyutlu modellere kavuştu.', 'Zemini boyama, üç yerleşim planı kaydetme ve kamera yakınlaştırma eklendi.'],
  },
  {
    version: 'v22.3',
    date: '27 Aralık 2026',
    title: 'Ultra Net HiDPI Grafik Motoru & Mipmap Keskinleştirme',
    items: [
      'Oyun sahnesi artık cihazın gerçek ekran yoğunluğunda (Retina 2x / Mobil 3x DPR) çizilir; uzaktan bakışta ve yakınlaştırmada bulanıklık ve piksellenme giderildi.',
      'Tüm dükkan cepheleri, yönetim ofisi, pompalar, araçlar, dekorlar, tabelalar ve zemin dokuları 2x-3x yüksek çözünürlükle yeniden üretildi.',
      'WebGL trilinear mipmap ve anisotropic filtreleme eklendi; dükkan tabelaları, pompa ekranları ve ince çizgiler uzak görünümde bile net ve okunaklı hale getirildi.',
      'Dekorasyon mağazası ve 16 araçlık galeri önizleme görselleri 2x yüksek çözünürlüğe yükseltildi.',
      'Başlangıç ekranı kapandıktan sonra sahne tıklama/zoom kilidi ve HiDPI kamera kaydırma hassasiyeti düzeltildi.',
    ],
  },
  {
    version: 'v22.0',
    date: '26 Aralık 2026',
    title: '3-Yönlü Araçlar, Dekorasyon Dükkanı, Plakalar & Bayram Temaları',
    items: [
      'Tüm araçlar (29 tip) için 2.5D Ön, Arka ve Yan görünümler eklendi; dikey hareketlerde yan yan kayma sorunu tamamen çözüldü ve far/stop yönleri hizalandı.',
      '12 çeşit özel çizimli 2.5D peyzaj ve dekorasyon ürünü (Taş Fıskiye, Saat Kulesi, Süs Havuzu, Bronz Heykel, Kamelya, Dondurma Arabası vb.) ile istasyon genelinde 14 yerleştirme alanı eklendi.',
      'İstasyona girişte ve Konaklama Plazası ayrımında 2.5D yön tabelaları eklendi.',
      'Araçlara Türk şehir plakaları (34, 06, 35, 07...) ve memnun müşteri teşekkür baloncukları eklendi.',
      'Ayarlar sekmesine Özel Gün & Festival Teması (Yılbaşı Işıkları, Bahar Çiçek Festivali, Bayram Süslemesi) eklendi.',
    ],
  },
  {
    version: 'v21.0',
    date: '26 Aralık 2026',
    title: 'Hay Day Tarzı 2.5D Önden Açılı Diorama Devrimi',
    items: [
      'Oyun kuş bakışından tamamen 2.5D önden açılı diorama görünümüne (Hay Day tarzı) geçirildi.',
      'Tüm binalar (Ofis, Market, Kafe, Oto Yıkama, Lastik Bakım, Arka Arazi ve Konaklama Plazası) çatılı, cam vitrinli, balkonlu ve sıcak gece ışıklı tam ön cephe olarak yeniden çizildi.',
      'Ayakta duran 3D yakıt pompaları, 3D totem, çiçekli konfor tabelası, gövdeli ağaçlar ve şirin 2.5D yürüyen karakterler eklendi.',
      'Tüm araçlar, tanker, TIR ve helikopter 3/4 yan profil görünüme geçirildi; gerçek ön–arka derinlik (Y-sorting) sistemi eklendi.',
      'En uzak zoom\'da serbest kaydırma, 2 parmak yakınlaştırma ve pencere arkası tıklama koruması korundu.',
    ],
  },
  {
    version: 'v19.0',
    date: '26 Aralık 2026',
    title: 'Konaklama Plazası, Tedarik Zinciri, İsimli Kadro & Araç Galerisi',
    items: [
      'Doğu Kanadı Konaklama Plazası (₺6.500.000, Ofis Sv.4): Mini Otel / Motel, 24 Saat Drive-Thru Lokanta ve VIP Helikopter Pisti eklendi.',
      'Canlı Tedarik Zinciri: 7/24 Market, Otoyol Kafe ve Drive-Thru Lokanta için raf stoğu, toptan kamyonet ikmali ve Depo & Tedarik Görevlisi eklendi.',
      'İsimli Personel Kadrosu & Terfi: Tüm kadro artık gerçek isim, enerji, gündüz/gece vardiyası ve Sv.1-Sv.5 terfi hız bonusu ile yönetilir.',
      '16 Araçlık Koleksiyon Galerisi: İstasyona gelen standart, nadir, servis ve VIP araçlar ilk keşifte ₺150-₺5.000 arası ödül kazandırır.',
      'Gün Sonu Z-Raporu: Her gece yarısı günün cirosu, gideri, net kârı, en çok kazandıran tesisi ve keşfedilen araçları özetler.',
      'Klasik Araba Buluşması (+%45 gelir) ve Motosiklet Kulübü Konvoyu (+%50 dükkan geliri) dinamik etkinlikleri ile yeni sentezlenmiş ses efektleri eklendi.',
    ],
  },
  {
    version: 'v18.0',
    date: '25 Aralık 2026',
    title: 'Geniş Arka Arazi, God Mode, Mevsimler & Güvenlik',
    items: [
      'Arka arazi yukarı doğru büyütüldü (380px); iki sıra arasına geniş asfalt iç yol ve VIP garaj, şoför dinlenme ile yakıt silosu için gerçek araç giriş/çıkış cepleri eklendi.',
      'Ayarlar sekmesine God Mode (sınırsız para, yakıt ve kilit bypass) eklendi.',
      'Sürpriz hediye paketi ve kurdele açılışı artık tüm seviye atlamalarda çalışıyor (Ayarlardan yalnızca yeni açılışta gösterilebilir).',
      'Güvenlik kameraları ve kaçak yakıt olayı eklendi; kaçak aracı yakalayarak veya güvenlik personeliyle ek ödül kazanılır.',
      '4 mevsim döngüsü (İlkbahar, Yaz, Sonbahar, Kış), kışın hafif kar yağışı ve mevsimsel trafik/kafe bonusları eklendi.',
      'Kişiselleştirilebilir kurumsal bayrak stilleri ve yeni sentezlenmiş ses efektleri eklendi.',
    ],
  },
  {
    version: 'v17.0',
    date: '25 Aralık 2026',
    title: 'Yönetim Ofisi, Arka Arazi, Finans & Yorumlar',
    items: [
      'Yönetim Ofisi (Sv.1–Sv.5): Saha büyütme, pompa sayısı, dükkan seviyesi, personel limiti ve büyük yatırımlar ofis seviyesine bağlandı.',
      'Arka Arazi (₺2.500.000): Ofis Sv.3 ile açılan arka parselde EV Hızlı Şarj ve 4 yeni tesis eklendi (Ana Yakıt Silosu, TIR & Şoför Dinlenme Tesisi, VIP Detay & Kaplama Garajı, Yeşil Park & Oturma Alanı).',
      'Finans Özeti & Yatırım Kredisi: Dakikalık gelir-gider dağılımı, net kâr marjı, 3 isteğe bağlı kredi paketi ve erken kapama desteği eklendi.',
      'Canlı Müşteri Yorumları: Fiyat politikası, yakıt stokları, otopark, dükkanlar ve arka arazi tesislerine anlık tepki veren değerlendirmeler eklendi.',
      'Tam Kayıt Uyumluluğu: Eski kayıtlar mevcut ilerlemeye göre otomatik ofis seviyesi ve arka arazi korumasıyla sorunsuz aktarılır.',
    ],
  },
  {
    version: 'v16.0',
    date: '24 Aralık 2026',
    title: 'Dükkan Yönetimi, Otopark & Alt Yükseltmeler',
    items: [
      'Her dükkan için 3 alt yükseltme, fiyat kademesi (Uygun / Normal / Yüksek) ve gelir takibi eklendi.',
      'Otopark, Vale ve Hava & Su İstasyonu ile çapraz satış komboları eklendi.',
      'Gece aydınlatma tonu (Sıcak / Soğuk) ve kurumsal marka renk temaları eklendi.',
    ],
  },
];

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

export interface ClassicShiftDef {
  id: ShiftMode;
  label: string;
  desc: string;
  speedMult: number;
  profitMult: number;
  fatiguePerSec: number;
  wagePerSec: number;
}

/** b5e7023 Classic-mode shift rules kept independent from 3D Beta v1.2 daily salaries. */
export const CLASSIC_SHIFT_MODES: Record<ShiftMode, ClassicShiftDef> = {
  standard: {
    id: 'standard',
    label: 'Standart Vardiya',
    desc: 'Dengeli çalışma temposu, ekstra vardiya ücreti yok.',
    speedMult: 1.0,
    profitMult: 1.0,
    fatiguePerSec: 0.55,
    wagePerSec: 0,
  },
  extended: {
    id: 'extended',
    label: 'Yoğun Mesai',
    desc: 'Yüksek dolum hızı ve kâr, ancak personel daha hızlı yorulur.',
    speedMult: 1.22,
    profitMult: 1.12,
    fatiguePerSec: 1.15,
    wagePerSec: 3.5,
  },
  double: {
    id: 'double',
    label: 'Çift Vardiya',
    desc: 'Çok düşük yorgunluk ve istikrarlı yüksek verimlilik.',
    speedMult: 1.12,
    profitMult: 1.08,
    fatiguePerSec: 0.2,
    wagePerSec: 5.0,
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
    title: 'Turbo Usta',
    description: 'Maksimum 5x Turbo Komboya ulaş.',
    icon: 'bolt',
    reward: 500,
    check: (s) => s.stats.maxCombo >= 5,
    progress: (s) => ({ current: s.stats.maxCombo, target: 5, unit: 'x' }),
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
  mode: GameRuntimeMode = '3d'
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
          mode === 'classic'
            ? m.status === 'resting' || m.status === 'swap'
              ? m.status
              : 'working'
            : m.status === 'swap'
              ? 'swap'
              : 'working',
        shift: m.shift === 'night' ? 'night' : 'day',
      };
      if (mode === 'classic') {
        baseMember.energy =
          typeof m.energy === 'number' && Number.isFinite(m.energy)
            ? Math.max(0, Math.min(100, m.energy))
            : 100;
      }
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
      if (mode === 'classic') {
        freshMember.energy = 100;
      }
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
  runtimeMode: GameRuntimeMode = '3d'
): RuntimeGameState {
  const mode: GameRuntimeMode = runtimeMode === 'classic' ? 'classic' : '3d';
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
  const rawFatigue = Number(maybeV5.staffOps?.fatigue ?? 0);
  const rawResting = Number(maybeV5.staffOps?.restingSec ?? 0);
  const staffOps: StaffOpsState = maybeV5.staffOps
    ? {
        ...defaults.staffOps,
        ...maybeV5.staffOps,
        fatigue: mode === 'classic' && Number.isFinite(rawFatigue) ? Math.max(0, Math.min(100, rawFatigue)) : 0,
        restingSec: mode === 'classic' && Number.isFinite(rawResting) ? Math.max(0, Math.min(120, rawResting)) : 0,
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
            status: (mode === 'classic'
              ? m.status === 'resting' || m.status === 'swap'
                ? m.status
                : 'working'
              : m.status === 'swap'
                ? 'swap'
                : 'working') as StaffMember['status'],
            shift: (m.shift === 'night' ? 'night' : 'day') as StaffMember['shift'],
          };
          if (mode === 'classic') {
            item.energy =
              typeof m.energy === 'number' && Number.isFinite(m.energy)
                ? Math.max(0, Math.min(100, m.energy))
                : 100;
          }
          return item;
        })
    : [];
  const staffRoster = buildSyncedStaffRoster(staff, rawRoster, save.dayTimeHours ?? 10.5, mode);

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

  const dayTime = Number.isFinite(save.dayTimeHours) ? save.dayTimeHours : 10.5;

  return {
    ...save,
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
    dailyTracker: normalizeDailyTracker(maybeV5.dailyTracker),
    runtimeMode: mode,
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
