// ============================================================================
// Paket 9H.2A — 10 Distinct Low-Poly Passenger Vehicle Body Variants
// - Pure frozen descriptors (zero runtime allocs, zero Math.random).
// - Every body sits strictly inside its base physics profile bounds and seat cap.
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

const EMPTY_BODIES = Object.freeze([]);
const BY_ID = Object.create(null);
const BY_BASE_MUT = Object.create(null);
const LABELS_MUT = Object.create(null);

for (let i = 0; i < PASSENGER_BODIES.length; i++) {
  const b = PASSENGER_BODIES[i];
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
