// ============================================================================
// Paket 9H.2A + 9H.2B + 9H.2C + 9H.2D — Low-Poly Vehicle Body Variants
// - 10 Passenger (9H.2A) + 6 Adventure (9H.2B) + 7 Commercial (9H.2B) + 7 Heavy (9H.2C) + 6 Motorcycles (9H.2D) = 36 bodies.
// - Pure frozen descriptors (zero runtime allocs, zero Math.random).
// - Every body sits strictly inside its base physics profile bounds and seat cap.
// - Car wash compatibility derived from real models/carWash.js tunnel envelope.
// - Prototype-safe lookups via Object.create(null) + Object.hasOwn.
// ============================================================================

export const PASSENGER_BODIES = Object.freeze([
  Object.freeze({
    id: "hatchback",
    label: "Hatchback",
    base: "sedan",
    seats: 3,
    length: 3.84,
    width: 1.84,
    height: 1.62,
    wheelRadius: 0.34,
    wheelWidth: 0.25,
    wheelInset: 0.79,
    axles: Object.freeze([1.26, -1.24]),
  }),
  Object.freeze({
    id: "station_wagon",
    label: "Station Wagon",
    base: "suv",
    seats: 4,
    length: 4.54,
    width: 1.88,
    height: 1.66,
    wheelRadius: 0.35,
    wheelWidth: 0.26,
    wheelInset: 0.81,
    axles: Object.freeze([1.46, -1.42]),
  }),
  Object.freeze({
    id: "city_compact",
    label: "Kompakt Şehir Otomobili",
    base: "sedan",
    seats: 3,
    length: 3.46,
    width: 1.74,
    height: 1.68,
    wheelRadius: 0.31,
    wheelWidth: 0.23,
    wheelInset: 0.75,
    axles: Object.freeze([1.14, -1.12]),
  }),
  Object.freeze({
    id: "coupe",
    label: "Coupe",
    base: "sedan",
    seats: 2,
    length: 4.26,
    width: 1.84,
    height: 1.44,
    wheelRadius: 0.34,
    wheelWidth: 0.25,
    wheelInset: 0.79,
    axles: Object.freeze([1.36, -1.32]),
  }),
  Object.freeze({
    id: "cabrio",
    label: "Cabrio",
    base: "sedan",
    seats: 2,
    length: 4.2,
    width: 1.84,
    height: 1.36,
    wheelRadius: 0.34,
    wheelWidth: 0.25,
    wheelInset: 0.79,
    axles: Object.freeze([1.34, -1.3]),
    openCabin: true,
  }),
  Object.freeze({
    id: "retro_sedan",
    label: "Eski Kasa Sedan",
    base: "sedan",
    seats: 3,
    length: 4.32,
    width: 1.84,
    height: 1.64,
    wheelRadius: 0.34,
    wheelWidth: 0.25,
    wheelInset: 0.79,
    axles: Object.freeze([1.38, -1.36]),
  }),
  Object.freeze({
    id: "luxury_sedan",
    label: "Lüks Sedan",
    base: "sedan",
    seats: 3,
    length: 4.36,
    width: 1.84,
    height: 1.6,
    wheelRadius: 0.35,
    wheelWidth: 0.25,
    wheelInset: 0.79,
    axles: Object.freeze([1.41, -1.38]),
  }),
  Object.freeze({
    id: "crossover",
    label: "Crossover",
    base: "suv",
    seats: 4,
    length: 4.3,
    width: 1.9,
    height: 1.8,
    wheelRadius: 0.37,
    wheelWidth: 0.27,
    wheelInset: 0.81,
    axles: Object.freeze([1.36, -1.34]),
  }),
  Object.freeze({
    id: "family_mpv",
    label: "Aile MPV",
    base: "suv",
    seats: 4,
    length: 4.48,
    width: 1.92,
    height: 1.94,
    wheelRadius: 0.36,
    wheelWidth: 0.27,
    wheelInset: 0.82,
    axles: Object.freeze([1.44, -1.42]),
  }),
  Object.freeze({
    id: "microcar",
    label: "Mikro Otomobil",
    base: "sedan",
    seats: 2,
    length: 2.72,
    width: 1.56,
    height: 1.58,
    wheelRadius: 0.27,
    wheelWidth: 0.2,
    wheelInset: 0.67,
    axles: Object.freeze([0.88, -0.86]),
  }),
]);

export const ADVENTURE_BODIES = Object.freeze([
  Object.freeze({
    id: "pickup_double",
    label: "Çift Kabin Pickup",
    base: "suv",
    seats: 4,
    length: 4.78,
    width: 1.92,
    height: 1.88,
    wheelRadius: 0.4,
    wheelWidth: 0.29,
    wheelInset: 0.81,
    axles: Object.freeze([1.52, -1.48]),
    openBed: true,
  }),
  Object.freeze({
    id: "pickup_single",
    label: "Tek Kabin Pickup",
    base: "suv",
    seats: 2,
    length: 4.62,
    width: 1.9,
    height: 1.84,
    wheelRadius: 0.39,
    wheelWidth: 0.28,
    wheelInset: 0.8,
    axles: Object.freeze([1.44, -1.42]),
    openBed: true,
  }),
  Object.freeze({
    id: "offroad",
    label: "Off-Road Arazi Aracı",
    base: "suv",
    seats: 4,
    length: 4.38,
    width: 1.9,
    height: 2.08,
    wheelRadius: 0.44,
    wheelWidth: 0.32,
    wheelInset: 0.79,
    axles: Object.freeze([1.38, -1.36]),
  }),
  Object.freeze({
    id: "safari",
    label: "Safari Aracı",
    base: "suv",
    seats: 4,
    length: 4.46,
    width: 1.88,
    height: 2.1,
    wheelRadius: 0.43,
    wheelWidth: 0.31,
    wheelInset: 0.78,
    axles: Object.freeze([1.4, -1.38]),
    openCabin: true,
  }),
  Object.freeze({
    id: "lifted_suv",
    label: "Yükseltilmiş SUV",
    base: "suv",
    seats: 4,
    length: 4.54,
    width: 1.92,
    height: 2.2,
    wheelRadius: 0.45,
    wheelWidth: 0.32,
    wheelInset: 0.8,
    axles: Object.freeze([1.44, -1.42]),
  }),
  Object.freeze({
    id: "tuned_car",
    label: "Modifiyeli Otomobil",
    base: "sedan",
    seats: 2,
    length: 4.28,
    width: 1.84,
    height: 1.4,
    wheelRadius: 0.34,
    wheelWidth: 0.25,
    wheelInset: 0.79,
    axles: Object.freeze([1.36, -1.34]),
  }),
]);

export const COMMERCIAL_BODIES = Object.freeze([
  Object.freeze({
    id: "small_panelvan",
    label: "Küçük Panelvan",
    base: "van",
    seats: 2,
    length: 4.18,
    width: 1.84,
    height: 1.98,
    wheelRadius: 0.35,
    wheelWidth: 0.26,
    wheelInset: 0.78,
    axles: Object.freeze([1.34, -1.32]),
  }),
  Object.freeze({
    id: "passenger_van",
    label: "Camlı Ticari",
    base: "van",
    seats: 4,
    length: 4.42,
    width: 1.88,
    height: 1.98,
    wheelRadius: 0.36,
    wheelWidth: 0.27,
    wheelInset: 0.8,
    axles: Object.freeze([1.44, -1.4]),
  }),
  Object.freeze({
    id: "flatbed",
    label: "Açık Kasalı Kamyonet",
    base: "van",
    seats: 2,
    length: 4.76,
    width: 1.92,
    height: 2.02,
    wheelRadius: 0.38,
    wheelWidth: 0.28,
    wheelInset: 0.81,
    axles: Object.freeze([1.54, -1.46]),
    openBed: true,
  }),
  Object.freeze({
    id: "refrigerated_van",
    label: "Soğutuculu Kamyonet",
    base: "van",
    seats: 2,
    length: 4.86,
    width: 1.94,
    height: 2.42,
    wheelRadius: 0.39,
    wheelWidth: 0.28,
    wheelInset: 0.82,
    axles: Object.freeze([1.58, -1.5]),
    boxCargo: true,
  }),
  Object.freeze({
    id: "service_van",
    label: "Teknik Servis Aracı",
    base: "van",
    seats: 2,
    length: 4.46,
    width: 1.88,
    height: 2.02,
    wheelRadius: 0.37,
    wheelWidth: 0.27,
    wheelInset: 0.8,
    axles: Object.freeze([1.44, -1.4]),
  }),
  Object.freeze({
    id: "dolmus",
    label: "Dolmuş",
    base: "minibus",
    seats: 4,
    length: 4.74,
    width: 1.92,
    height: 2.24,
    wheelRadius: 0.38,
    wheelWidth: 0.28,
    wheelInset: 0.81,
    axles: Object.freeze([1.52, -1.46]),
  }),
  Object.freeze({
    id: "staff_shuttle",
    label: "Personel Servisi",
    base: "minibus",
    seats: 4,
    length: 4.94,
    width: 1.94,
    height: 2.34,
    wheelRadius: 0.39,
    wheelWidth: 0.28,
    wheelInset: 0.82,
    axles: Object.freeze([1.6, -1.52]),
  }),
]);

export const HEAVY_BODIES = Object.freeze([
  Object.freeze({
    id: "dump_truck",
    label: "Damperli Kamyon",
    base: "tir",
    seats: 2,
    length: 6.84,
    width: 2.24,
    height: 2.98,
    wheelRadius: 0.45,
    wheelWidth: 0.32,
    wheelInset: 0.9,
    axles: Object.freeze([2.25, -1.12, -2.28]),
    heavy: true,
  }),
  Object.freeze({
    id: "concrete_mixer",
    label: "Beton Mikseri",
    base: "tir",
    seats: 2,
    length: 7.04,
    width: 2.24,
    height: 3.18,
    wheelRadius: 0.45,
    wheelWidth: 0.32,
    wheelInset: 0.9,
    axles: Object.freeze([2.36, -1.18, -2.36]),
    heavy: true,
  }),
  Object.freeze({
    id: "container_truck",
    label: "Konteyner TIR",
    base: "tir",
    seats: 2,
    length: 7.12,
    width: 2.26,
    height: 3.12,
    wheelRadius: 0.45,
    wheelWidth: 0.32,
    wheelInset: 0.9,
    axles: Object.freeze([2.42, -1.08, -2.34]),
    heavy: true,
  }),
  Object.freeze({
    id: "log_truck",
    label: "Tomruk Taşıma Kamyonu",
    base: "tir",
    seats: 2,
    length: 7.08,
    width: 2.24,
    height: 3.06,
    wheelRadius: 0.45,
    wheelWidth: 0.32,
    wheelInset: 0.9,
    axles: Object.freeze([2.38, -1.12, -2.34]),
    heavy: true,
  }),
  Object.freeze({
    id: "car_carrier",
    label: "Araç Taşıma Kamyonu",
    base: "tir",
    seats: 2,
    length: 7.12,
    width: 2.24,
    height: 3.18,
    wheelRadius: 0.45,
    wheelWidth: 0.32,
    wheelInset: 0.9,
    axles: Object.freeze([2.42, -1.16, -2.4]),
    heavy: true,
  }),
  Object.freeze({
    id: "tractor_unit",
    label: "Boş Çekici",
    base: "tir",
    seats: 2,
    length: 4.96,
    width: 2.22,
    height: 2.86,
    wheelRadius: 0.45,
    wheelWidth: 0.32,
    wheelInset: 0.9,
    axles: Object.freeze([1.56, -0.82, -1.9]),
    heavy: true,
  }),
  Object.freeze({
    id: "box_truck",
    label: "Kapalı Kasa Nakliye Kamyonu",
    base: "tir",
    seats: 2,
    length: 6.96,
    width: 2.24,
    height: 3.1,
    wheelRadius: 0.45,
    wheelWidth: 0.32,
    wheelInset: 0.9,
    axles: Object.freeze([2.32, -1.14, -2.32]),
    heavy: true,
  }),
]);

export const BIKE_BODIES = Object.freeze([
  Object.freeze({
    id: "scooter",
    label: "Scooter",
    base: "motorcycle",
    seats: 1,
    length: 1.92,
    width: 0.74,
    height: 1.28,
    wheelRadius: 0.23,
    frontWheelRadius: 0.23,
    rearWheelRadius: 0.23,
    wheelWidth: 0.16,
    frontWheelWidth: 0.15,
    rearWheelWidth: 0.16,
    wheelInset: 0,
    axles: Object.freeze([0.66, -0.64]),
    bike: true,
  }),
  Object.freeze({
    id: "sport_bike",
    label: "Yarış Motosikleti",
    base: "motorcycle",
    seats: 1,
    length: 2.18,
    width: 0.78,
    height: 1.24,
    wheelRadius: 0.31,
    frontWheelRadius: 0.3,
    rearWheelRadius: 0.31,
    wheelWidth: 0.24,
    frontWheelWidth: 0.17,
    rearWheelWidth: 0.24,
    wheelInset: 0,
    axles: Object.freeze([0.74, -0.72]),
    bike: true,
  }),
  Object.freeze({
    id: "touring_bike",
    label: "Touring Motosiklet",
    base: "motorcycle",
    seats: 1,
    length: 2.38,
    width: 1.08,
    height: 1.46,
    wheelRadius: 0.31,
    frontWheelRadius: 0.31,
    rearWheelRadius: 0.31,
    wheelWidth: 0.22,
    frontWheelWidth: 0.18,
    rearWheelWidth: 0.22,
    wheelInset: 0,
    axles: Object.freeze([0.78, -0.78]),
    bike: true,
  }),
  Object.freeze({
    id: "chopper",
    label: "Chopper",
    base: "motorcycle",
    seats: 1,
    length: 2.42,
    width: 0.92,
    height: 1.38,
    wheelRadius: 0.3,
    frontWheelRadius: 0.36,
    rearWheelRadius: 0.3,
    wheelWidth: 0.26,
    frontWheelWidth: 0.14,
    rearWheelWidth: 0.26,
    wheelInset: 0,
    axles: Object.freeze([0.84, -0.82]),
    bike: true,
  }),
  Object.freeze({
    id: "dirt_bike",
    label: "Cross Motosiklet",
    base: "motorcycle",
    seats: 1,
    length: 2.24,
    width: 0.86,
    height: 1.36,
    wheelRadius: 0.34,
    frontWheelRadius: 0.37,
    rearWheelRadius: 0.34,
    wheelWidth: 0.17,
    frontWheelWidth: 0.14,
    rearWheelWidth: 0.17,
    wheelInset: 0,
    axles: Object.freeze([0.78, -0.76]),
    bike: true,
  }),
  Object.freeze({
    id: "electric_bike",
    label: "Elektrikli Motosiklet",
    base: "motorcycle",
    seats: 1,
    length: 2.12,
    width: 0.78,
    height: 1.24,
    wheelRadius: 0.3,
    frontWheelRadius: 0.3,
    rearWheelRadius: 0.3,
    wheelWidth: 0.2,
    frontWheelWidth: 0.17,
    rearWheelWidth: 0.2,
    wheelInset: 0,
    axles: Object.freeze([0.72, -0.7]),
    bike: true,
    electric: true,
  }),
]);

export const HEAVY_CLEARANCE_HEIGHT = 3.55;

export const ALL_BODIES = Object.freeze([
  ...PASSENGER_BODIES,
  ...ADVENTURE_BODIES,
  ...COMMERCIAL_BODIES,
  ...HEAVY_BODIES,
  ...BIKE_BODIES,
]);

// Physical envelope of Level 1 Car Wash tunnel (models/carWash.js):
// - Tunnel bayD = 5.20m -> maxLength 4.68m keeps >= 0.26m front/rear margin
// - Wheel curbs at ±1.41m, rigid gantry legs at ±1.76m -> maxWidth 1.94m (with mirrors <= 1.045m)
// - Overhead roller brush bottom at 2.12m, crossbeam at 2.87m -> maxHeight 2.04m
// - Open cabins (cabrio, safari), open beds (pickups, flatbed), tall box cargo, and heavy TIR bodies excluded
export const CAR_WASH_LIMITS = Object.freeze({
  maxLength: 4.68,
  maxWidth: 1.94,
  maxHeight: 2.04,
});

export function fitsWash(body) {
  if (!body || typeof body !== "object") return false;
  if (typeof body.id !== "string" || !Object.hasOwn(BY_ID, body.id)) return false;
  if (body.heavy || body.bike || body.openCabin || body.openBed || body.boxCargo) return false;
  return (
    body.length <= CAR_WASH_LIMITS.maxLength &&
    body.width <= CAR_WASH_LIMITS.maxWidth &&
    body.height <= CAR_WASH_LIMITS.maxHeight
  );
}

const EMPTY_BODIES = Object.freeze([]);
const BY_ID = Object.create(null);
const BY_BASE_MUT = Object.create(null);
const LABELS_MUT = Object.create(null);

for (let i = 0; i < ALL_BODIES.length; i++) {
  const b = ALL_BODIES[i];
  BY_ID[b.id] = b;
  LABELS_MUT[b.id] = b.label;
  if (!Object.hasOwn(BY_BASE_MUT, b.base)) {
    BY_BASE_MUT[b.base] = [];
  }
  BY_BASE_MUT[b.base].push(b);
}

const BY_BASE = Object.create(null);
for (const key of Object.keys(BY_BASE_MUT)) {
  BY_BASE[key] = Object.freeze(BY_BASE_MUT[key]);
}
Object.freeze(BY_ID);
Object.freeze(BY_BASE);

const WASH_COMPATIBLE = Object.freeze(ALL_BODIES.filter(fitsWash));

export const BODY_LABELS = Object.freeze(LABELS_MUT);

export function variantsFor(base) {
  if (typeof base !== "string" || !Object.hasOwn(BY_BASE, base)) {
    return EMPTY_BODIES;
  }
  return BY_BASE[base];
}

export function getBodyVariant(id) {
  if (typeof id !== "string" || !Object.hasOwn(BY_ID, id)) {
    return null;
  }
  return BY_ID[id];
}

export function capacity(id) {
  const body = getBodyVariant(id);
  return body ? body.seats : 2;
}

export function washBodies() {
  return WASH_COMPATIBLE;
}

const FUEL_BIKES = Object.freeze(BIKE_BODIES.filter((b) => !b.electric));

export function heavyBodies(base) {
  if (base !== "tir") return EMPTY_BODIES;
  return HEAVY_BODIES;
}

export function bikeBodies() {
  return BIKE_BODIES;
}

export function fuelBikeBodies() {
  return FUEL_BIKES;
}
