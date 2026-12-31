import type { SaveDataV6, VehicleCatalogEntry } from "./types";

export const VEHICLE_LABELS: Record<string, string> = {
  sedan: "Sedan",
  suv: "SUV",
  taxi: "Taksi",
  van: "Van",
  camper: "Karavan",
  beetle: "Klasik Binek",
  supercar: "Spor Otomobil",
  rally: "Ralli Aracı",
  limousine: "Limuzin",
  tir: "TIR",
  ev_sedan: "Elektrikli Sedan",
  ev_suv: "Elektrikli SUV",
  ev: "Elektrikli Coupé",
  supply_truck: "Tedarik Kamyonu",
  motorcycle: "Motosiklet",
  classic_club: "Klasik Kulüp Aracı",
  helicopter: "VIP Helikopter",
  bus: "Otobüs",
  minibus: "Minibüs",
  police: "Polis Aracı",
  ambulance: "Ambulans",
  courier: "Kurye Aracı",
  influencer: "Spor Coupé",
  vip: "VIP Araç",
  truck: "Kamyon",
  hatchback: "Hatchback",
  station_wagon: "Station Wagon",
  city_compact: "Kompakt Şehir Otomobili",
  coupe: "Coupe",
  cabrio: "Cabrio",
  retro_sedan: "Eski Kasa Sedan",
  luxury_sedan: "Lüks Sedan",
  crossover: "Crossover",
  family_mpv: "Aile MPV",
  microcar: "Mikro Otomobil",
  pickup_double: "Çift Kabin Pickup",
  pickup_single: "Tek Kabin Pickup",
  offroad: "Off-Road Arazi Aracı",
  safari: "Safari Aracı",
  lifted_suv: "Yükseltilmiş SUV",
  tuned_car: "Modifiyeli Otomobil",
  small_panelvan: "Küçük Panelvan",
  passenger_van: "Camlı Ticari",
  flatbed: "Açık Kasalı Kamyonet",
  refrigerated_van: "Soğutuculu Kamyonet",
  service_van: "Teknik Servis Aracı",
  dolmus: "Dolmuş",
  staff_shuttle: "Personel Servisi",
  dump_truck: "Damperli Kamyon",
  concrete_mixer: "Beton Mikseri",
  container_truck: "Konteyner TIR",
  log_truck: "Tomruk Taşıma Kamyonu",
  car_carrier: "Araç Taşıma Kamyonu",
  tractor_unit: "Boş Çekici",
  box_truck: "Kapalı Kasa Nakliye Kamyonu",
  scooter: "Scooter",
  sport_bike: "Yarış Motosikleti",
  touring_bike: "Touring Motosiklet",
  chopper: "Chopper",
  dirt_bike: "Cross Motosiklet",
  electric_bike: "Elektrikli Motosiklet",
};

export const galleryIds = Object.keys(VEHICLE_LABELS);

// Old saves only knew the original discovery categories. Migrate once, before
// adding any new category rewards, so variants never unlock an unseen base.
export function normalizeGallery(raw: unknown, legacy: SaveDataV6["vehicleCatalog"]) {
  const source = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : legacy;
  const result: Record<string, VehicleCatalogEntry> = {};
  for (const id of galleryIds) {
    if (!source || !Object.hasOwn(source, id)) continue;
    const item = (source as Record<string, VehicleCatalogEntry>)[id];
    if (item?.unlocked !== true) continue;
    result[id] = {
      unlocked: true,
      count: Number.isSafeInteger(item.count) ? Math.max(1, Math.min(1e9, item.count)) : 1,
      firstSeenDay: Number.isSafeInteger(item.firstSeenDay) ? Math.max(-1, item.firstSeenDay) : -1,
    };
  }
  return result;
}
