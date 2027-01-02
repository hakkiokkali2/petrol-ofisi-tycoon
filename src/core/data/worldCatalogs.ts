import type {
  BrandColorId,
  BrandColorThemeDef,
  DecorSlotDef,
  DecorSlotId,
  DecorationDef,
  DecorationId,
  FestivalThemeId,
  FlagStyle,
  HospitalityFacilityDef,
  HospitalityFacilityId,
  LoanOfferDef,
  OfficeLevelDef,
  RearFacilityId,
  SeasonDef,
  SeasonId,
  StationExpansionDef,
  SupplyId,
  UpgradeDef,
  VehicleCatalogDef,
  VehicleCatalogId,
} from '../types';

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
