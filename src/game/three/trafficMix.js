import { customerHashUnit } from "./customers.js";

// ============================================================================
// Paket 9H.10 — Seasonal, Time-of-Day & Weather Visual Body Weighting
// - Applies 1.5x weights for season/time-appropriate silhouettes and 0.5x for
//   open-top/exposed vehicles in rain.
// - Pure deterministic normalized selection ONLY at visit entry; never alters
//   spawn timings, fuel classes, or active vehicles mid-visit.
// ============================================================================

const OPEN_TOP_IDS = new Set([
  "cabrio",
  "safari",
  "scooter",
  "sport_bike",
  "touring_bike",
  "chopper",
  "dirt_bike",
  "electric_bike",
]);

const WINTER_SUV_IDS = new Set([
  "offroad",
  "lifted_suv",
  "pickup_double",
  "pickup_single",
  "crossover",
  "station_wagon",
]);

const MORNING_COMMUTE_IDS = new Set([
  "staff_shuttle",
  "dolmus",
  "service_van",
  "small_panelvan",
  "city_compact",
  "hatchback",
]);

const NIGHT_FREIGHT_IDS = new Set([
  "dump_truck",
  "concrete_mixer",
  "container_truck",
  "log_carrier",
  "car_carrier",
  "tractor_unit",
  "box_truck",
  "refrigerated_van",
]);

export function mixWeight(body, season = "spring", hour = 12, weather = "sunny") {
  if (!body || typeof body.id !== "string") return 1;
  const id = body.id;
  const safeHour = ((Number(hour) || 0) % 24 + 24) % 24;
  let w = 1.0;

  if (season === "summer") {
    if (OPEN_TOP_IDS.has(id) || id === "family_mpv") w *= 1.5;
  } else if (season === "winter") {
    if (OPEN_TOP_IDS.has(id)) w *= 0.45;
    if (WINTER_SUV_IDS.has(id)) w *= 1.5;
  }

  if (safeHour >= 6 && safeHour < 10) {
    if (MORNING_COMMUTE_IDS.has(id)) w *= 1.5;
  } else if (safeHour >= 21 || safeHour < 5) {
    if (NIGHT_FREIGHT_IDS.has(id)) w *= 1.5;
  }

  if (weather === "rain" && OPEN_TOP_IDS.has(id)) {
    w *= 0.5;
  }

  return Math.max(0.05, Math.round(w * 1000) / 1000);
}

export function pickWeightedBody(pool, token, season = "spring", hour = 12, weather = "sunny") {
  if (!Array.isArray(pool) || pool.length === 0) return null;
  let total = 0;
  const weights = new Float64Array(pool.length);
  for (let i = 0; i < pool.length; i++) {
    const wt = mixWeight(pool[i], season, hour, weather);
    weights[i] = wt;
    total += wt;
  }
  if (!(total > 0)) return null;
  const u = customerHashUnit(String(token) + ":9h:mix") * total;
  let acc = 0;
  for (let i = 0; i < pool.length; i++) {
    acc += weights[i];
    if (u < acc) return pool[i].id;
  }
  return pool[pool.length - 1].id;
}
