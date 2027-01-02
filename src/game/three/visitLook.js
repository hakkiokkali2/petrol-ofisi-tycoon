import { customerHashUnit } from "./customers.js";
import { models } from "./vehicles.js";
import {
  bikeBodies,
  fuelBikeBodies,
  getBodyVariant,
  variantsFor,
  washBodies,
} from "./bodyVariants.js";
import { makeHeavyLoad } from "./heavyLoads.js";
import { trimFor } from "./vehicleTrim.js";
import { candidatePlateIndex, isValidPlate, plateFromIndex, reservePlate } from "./plates.js";
import { pickWeightedBody } from "./trafficMix.js";

// ============================================================================
// Paket 9H.1 — Persistent Visit Identity & 32-Color Vehicle Paint Variations
// - Pure deterministic selection via customerHashUnit(token + ":9h:paint").
// - Zero Math.random() calls, zero unbounded caches, zero per-frame allocs.
// - Preserves corporate/emergency/special vehicle liveries untouched.
// - Look shape { token, base, paint } is designed to extend in 9H.2A+.
// ============================================================================

export const PAINT_SWATCHES = Object.freeze([
  Object.freeze({ id: "snow_white", name: "Kar beyazı", hex: 0xf2f3f1 }),
  Object.freeze({ id: "pearl_white", name: "İnci beyazı", hex: 0xe8e5db }),
  Object.freeze({ id: "light_gray", name: "Açık gri", hex: 0xc3c7ca }),
  Object.freeze({ id: "metallic_gray", name: "Metalik gri", hex: 0x969ea5 }),
  Object.freeze({ id: "smoked_gray", name: "Füme", hex: 0x555c64 }),
  Object.freeze({ id: "anthracite", name: "Antrasit", hex: 0x343a40 }),
  Object.freeze({ id: "black", name: "Siyah", hex: 0x202327 }),
  Object.freeze({ id: "midnight_blue", name: "Gece mavisi", hex: 0x192e49 }),

  Object.freeze({ id: "navy", name: "Lacivert", hex: 0x243e67 }),
  Object.freeze({ id: "ocean_blue", name: "Okyanus mavisi", hex: 0x326a9c }),
  Object.freeze({ id: "light_blue", name: "Açık mavi", hex: 0x77a9cb }),
  Object.freeze({ id: "turquoise", name: "Turkuaz", hex: 0x3b9997 }),
  Object.freeze({ id: "petrol_green", name: "Petrol yeşili", hex: 0x285d5c }),
  Object.freeze({ id: "forest_green", name: "Orman yeşili", hex: 0x365d42 }),
  Object.freeze({ id: "khaki", name: "Haki", hex: 0x747b50 }),
  Object.freeze({ id: "olive_green", name: "Zeytin yeşili", hex: 0x596344 }),

  Object.freeze({ id: "sand_beige", name: "Kum beji", hex: 0xc9b58c }),
  Object.freeze({ id: "champagne", name: "Şampanya", hex: 0xc9b99e }),
  Object.freeze({ id: "brown", name: "Kahverengi", hex: 0x76503a }),
  Object.freeze({ id: "copper", name: "Bakır", hex: 0xae673e }),
  Object.freeze({ id: "bordeaux", name: "Bordo", hex: 0x762e3b }),
  Object.freeze({ id: "cherry_red", name: "Kiraz kırmızısı", hex: 0xa22d36 }),
  Object.freeze({ id: "racing_red", name: "Yarış kırmızısı", hex: 0xd63832 }),
  Object.freeze({ id: "orange", name: "Turuncu", hex: 0xe4772b }),

  Object.freeze({ id: "gold_yellow", name: "Altın sarısı", hex: 0xd9ac42 }),
  Object.freeze({ id: "lemon_yellow", name: "Limon sarısı", hex: 0xf1cd37 }),
  Object.freeze({ id: "purple", name: "Mor", hex: 0x704b91 }),
  Object.freeze({ id: "lavender", name: "Lavanta", hex: 0xa48abb }),
  Object.freeze({ id: "pastel_pink", name: "Pastel pembe", hex: 0xd599a6 }),
  Object.freeze({ id: "cream", name: "Krem", hex: 0xe6d6ac }),
  Object.freeze({ id: "pastel_mint", name: "Pastel mint", hex: 0x8ebeb0 }),
  Object.freeze({ id: "ice_blue", name: "Buz mavisi", hex: 0xaccad5 }),
]);

export const PAINT_PALETTE = Object.freeze(PAINT_SWATCHES.map((s) => s.hex));

const HEX_BY_ID = Object.create(null);
for (let i = 0; i < PAINT_SWATCHES.length; i++) {
  HEX_BY_ID[PAINT_SWATCHES[i].id] = PAINT_SWATCHES[i].hex;
}

// Special corporate / emergency / event-livery models keep their signature paint.
export const PRESERVED_MODELS = Object.freeze(
  new Set([
    "taxi",
    "police",
    "ambulance",
    "supply_truck",
    "tanker",
    "helicopter",
    "influencer",
  ]),
);

function buildWeightedPool(entries) {
  let total = 0;
  for (let i = 0; i < entries.length; i++) total += entries[i][1];
  const thresholds = new Float64Array(entries.length);
  const colors = new Uint32Array(entries.length);
  let acc = 0;
  for (let i = 0; i < entries.length; i++) {
    acc += entries[i][1];
    thresholds[i] = acc / total;
    colors[i] = HEX_BY_ID[entries[i][0]];
  }
  thresholds[entries.length - 1] = 1;
  return Object.freeze({ thresholds, colors });
}

const CATEGORY_POOLS = Object.freeze({
  sedan: buildWeightedPool([
    // Neutral whites, grays & black (highest frequency)
    ["snow_white", 14],
    ["pearl_white", 10],
    ["light_gray", 11],
    ["metallic_gray", 12],
    ["smoked_gray", 10],
    ["anthracite", 9],
    ["black", 12],
    // Blue, navy & bordeaux (medium frequency)
    ["navy", 7],
    ["ocean_blue", 6],
    ["midnight_blue", 5],
    ["bordeaux", 6],
    ["cherry_red", 4],
    // Other understated passenger tones (low frequency)
    ["champagne", 3],
    ["sand_beige", 2],
    ["brown", 2],
    ["copper", 2],
    ["petrol_green", 2],
    ["light_blue", 2],
    ["ice_blue", 2],
    ["forest_green", 1],
    ["olive_green", 1],
    ["cream", 1],
  ]),
  suv: buildWeightedPool([
    ["snow_white", 12],
    ["pearl_white", 8],
    ["black", 12],
    ["anthracite", 10],
    ["smoked_gray", 11],
    ["khaki", 9],
    ["forest_green", 8],
    ["olive_green", 7],
    ["navy", 8],
    ["metallic_gray", 8],
    ["sand_beige", 8],
    ["midnight_blue", 5],
    ["brown", 5],
    ["petrol_green", 5],
    ["copper", 4],
    ["bordeaux", 4],
    ["champagne", 4],
    ["light_gray", 4],
    ["ocean_blue", 3],
  ]),
  sport: buildWeightedPool([
    ["racing_red", 14],
    ["orange", 12],
    ["lemon_yellow", 11],
    ["gold_yellow", 9],
    ["ocean_blue", 9],
    ["black", 9],
    ["snow_white", 8],
    ["cherry_red", 8],
    ["purple", 8],
    ["anthracite", 5],
    ["turquoise", 5],
    ["midnight_blue", 4],
    ["copper", 4],
    ["bordeaux", 4],
    ["lavender", 3],
    ["ice_blue", 3],
  ]),
  vip: buildWeightedPool([
    ["black", 22],
    ["anthracite", 16],
    ["pearl_white", 14],
    ["midnight_blue", 14],
    ["smoked_gray", 12],
    ["navy", 8],
    ["bordeaux", 5],
    ["champagne", 4],
  ]),
  classic: buildWeightedPool([
    ["cream", 13],
    ["bordeaux", 12],
    ["turquoise", 12],
    ["pastel_mint", 11],
    ["cherry_red", 10],
    ["light_blue", 10],
    ["pastel_pink", 9],
    ["pearl_white", 6],
    ["sand_beige", 6],
    ["gold_yellow", 5],
    ["lavender", 5],
    ["olive_green", 5],
    ["ice_blue", 5],
    ["champagne", 4],
  ]),
  ev: buildWeightedPool([
    ["snow_white", 15],
    ["ice_blue", 14],
    ["metallic_gray", 12],
    ["turquoise", 11],
    ["black", 10],
    ["light_blue", 10],
    ["pearl_white", 7],
    ["light_gray", 7],
    ["smoked_gray", 6],
    ["anthracite", 5],
    ["pastel_mint", 5],
    ["petrol_green", 4],
    ["midnight_blue", 4],
  ]),
  commercial: buildWeightedPool([
    ["snow_white", 20],
    ["light_gray", 13],
    ["navy", 11],
    ["metallic_gray", 10],
    ["pearl_white", 7],
    ["ocean_blue", 7],
    ["smoked_gray", 6],
    ["champagne", 5],
    ["sand_beige", 5],
    ["petrol_green", 4],
    ["bordeaux", 4],
    ["copper", 4],
    ["orange", 4],
  ]),
  heavy: buildWeightedPool([
    ["snow_white", 14],
    ["racing_red", 12],
    ["ocean_blue", 12],
    ["navy", 11],
    ["orange", 10],
    ["forest_green", 9],
    ["metallic_gray", 9],
    ["cherry_red", 8],
    ["smoked_gray", 6],
    ["petrol_green", 6],
    ["light_gray", 6],
    ["gold_yellow", 5],
    ["bordeaux", 5],
    ["black", 5],
    ["brown", 4],
  ]),
  motorcycle: buildWeightedPool([
    ["black", 16],
    ["racing_red", 15],
    ["snow_white", 12],
    ["ocean_blue", 11],
    ["orange", 11],
    ["lemon_yellow", 10],
    ["anthracite", 7],
    ["cherry_red", 7],
    ["gold_yellow", 6],
    ["purple", 5],
    ["turquoise", 5],
    ["navy", 5],
  ]),
  camper: buildWeightedPool([
    ["snow_white", 16],
    ["cream", 14],
    ["light_gray", 12],
    ["pearl_white", 11],
    ["sand_beige", 10],
    ["champagne", 9],
    ["pastel_mint", 9],
    ["ice_blue", 8],
    ["khaki", 7],
    ["olive_green", 7],
    ["light_blue", 6],
    ["copper", 5],
    ["brown", 4],
  ]),
});

const MODEL_POOL_MAP = Object.freeze(
  Object.assign(Object.create(null), {
    sedan: CATEGORY_POOLS.sedan,
    suv: CATEGORY_POOLS.suv,
    supercar: CATEGORY_POOLS.sport,
    rally: CATEGORY_POOLS.sport,
    vip: CATEGORY_POOLS.vip,
    limousine: CATEGORY_POOLS.vip,
    beetle: CATEGORY_POOLS.classic,
    classic_club: CATEGORY_POOLS.classic,
    ev: CATEGORY_POOLS.ev,
    ev_sedan: CATEGORY_POOLS.ev,
    ev_suv: CATEGORY_POOLS.ev,
    van: CATEGORY_POOLS.commercial,
    courier: CATEGORY_POOLS.commercial,
    minibus: CATEGORY_POOLS.commercial,
    bus: CATEGORY_POOLS.commercial,
    tir: CATEGORY_POOLS.heavy,
    truck: CATEGORY_POOLS.heavy,
    motorcycle: CATEGORY_POOLS.motorcycle,
    camper: CATEGORY_POOLS.camper,
  }),
);

let visitTokenSeq = 1;

export function nextVisitToken(prefix = "visit") {
  const safePrefix =
    typeof prefix === "string" && prefix.length > 0 ? prefix : "visit";
  return safePrefix + ":" + visitTokenSeq++;
}

function defaultPaintForModel(base) {
  if (typeof base === "string" && Object.hasOwn(models, base)) {
    const entry = models[base];
    if (Array.isArray(entry) && Number.isInteger(entry[0])) {
      return entry[0];
    }
  }
  return models.sedan[0];
}

export function pickPaintForModel(token, base) {
  if (typeof base !== "string" || base.length === 0) {
    return models.sedan[0];
  }
  if (PRESERVED_MODELS.has(base)) {
    return defaultPaintForModel(base);
  }
  if (!Object.hasOwn(MODEL_POOL_MAP, base)) {
    return defaultPaintForModel(base);
  }
  const pool = MODEL_POOL_MAP[base];
  const u = customerHashUnit(String(token) + ":9h:paint");
  const thresholds = pool.thresholds;
  for (let i = 0; i < thresholds.length; i++) {
    if (u < thresholds[i]) {
      return pool.colors[i];
    }
  }
  return pool.colors[pool.colors.length - 1];
}

export function pickBodyForModel(
  token,
  base,
  allowElectric = false,
  mixCtx = undefined,
) {
  if (typeof base !== "string" || base.length === 0) return null;
  if (PRESERVED_MODELS.has(base)) return null;
  const pool =
    base === "motorcycle"
      ? allowElectric
        ? bikeBodies()
        : fuelBikeBodies()
      : variantsFor(base);
  if (!pool.length) return null;
  const u = customerHashUnit(String(token) + ":9h:body");
  // 40% original base model, 60% compatible new body variants
  if (u < 0.4) return null;
  if (mixCtx && (mixCtx.hour !== undefined || mixCtx.weather !== undefined)) {
    return pickWeightedBody(
      pool,
      token,
      mixCtx.season ?? "spring",
      mixCtx.hour ?? 12,
      mixCtx.weather ?? "sunny",
    );
  }
  const idx = Math.min(
    pool.length - 1,
    Math.floor(((u - 0.4) / 0.6) * pool.length),
  );
  return pool[idx].id;
}

export function makeLook(
  token,
  base,
  bodyOverride = undefined,
  allowElectric = false,
  opts = undefined,
) {
  const safeBase =
    typeof base === "string" && base.length > 0 ? base : "sedan";
  const safeToken =
    typeof token === "string" && token.length > 0
      ? token
      : typeof token === "number" && Number.isFinite(token)
        ? String(token)
        : nextVisitToken("visit");
  let bodyId = null;
  if (bodyOverride !== undefined) {
    const overrideBody = getBodyVariant(bodyOverride);
    bodyId = overrideBody && overrideBody.base === safeBase ? overrideBody.id : null;
  } else {
    bodyId = pickBodyForModel(
      safeToken,
      safeBase,
      allowElectric,
      opts && (opts.hour !== undefined || opts.weather !== undefined)
        ? { season: opts.season, hour: opts.hour, weather: opts.weather }
        : undefined,
    );
  }
  const paintBase = bodyId === "electric_bike" ? "ev" : safeBase;
  const paint =
    opts && Number.isInteger(opts.paintOverride)
      ? opts.paintOverride
      : pickPaintForModel(safeToken, paintBase);
  const load = bodyId ? makeHeavyLoad(safeToken, bodyId) : null;
  const trim = trimFor({ token: safeToken, base: safeBase, bodyId }, opts?.season);
  const plate =
    opts?.skipPlate || safeBase === "helicopter"
      ? null
      : opts?.usedPlates
        ? reservePlate(safeToken, opts.usedPlates, opts?.plateOverride ?? null)
        : isValidPlate(opts?.plateOverride)
          ? opts.plateOverride
          : plateFromIndex(candidatePlateIndex(safeToken));
  return Object.freeze({
    token: safeToken,
    base: safeBase,
    paint,
    bodyId,
    load,
    trim,
    plate,
    regularId: opts?.regularId ?? null,
    regularName: opts?.regularName ?? null,
    regularVisits: opts?.regularVisits ?? 0,
    rareId: opts?.rareId ?? null,
  });
}

// Decorative highway traffic look: allows all 6 motorcycle variants (including electric_bike).
export function makeAmbientLook(token, base, season = undefined) {
  return makeLook(token, base, undefined, true, { skipPlate: true, season });
}

// EV charger look selection: ~82% EV car (ev_sedan/ev_suv) + ~18% electric_bike (zero Math.random()).
export function makeEvLook(token, evModel = "ev_sedan") {
  const safeToken =
    typeof token === "string" && token.length > 0
      ? token
      : typeof token === "number" && Number.isFinite(token)
        ? String(token)
        : nextVisitToken("ev");
  const u = customerHashUnit(safeToken + ":9h:ev");
  if (u < 0.18) {
    return makeLook(safeToken, "motorcycle", "electric_bike");
  }
  // The compact electric coupé shares the sedan's charger and payout.
  return makeLook(safeToken, evModel === "ev_sedan" && u < 0.45 ? "ev" : evModel, null);
}

// Car wash look selection: picks ONLY physically tunnel-compatible bodies
// (~25% original SUV + ~75% washBodies()) with zero Math.random().
export function makeWashLook(token) {
  const safeToken =
    typeof token === "string" && token.length > 0
      ? token
      : typeof token === "number" && Number.isFinite(token)
        ? String(token)
        : nextVisitToken("wash");
  const pool = washBodies();
  if (!pool.length) {
    return makeLook(safeToken, "suv", null);
  }
  const u = customerHashUnit(safeToken + ":9h:wash");
  if (u < 0.25) {
    return makeLook(safeToken, "suv", null);
  }
  const idx = Math.min(
    pool.length - 1,
    Math.floor(((u - 0.25) / 0.75) * pool.length),
  );
  const chosen = pool[idx];
  return makeLook(safeToken, chosen.base, chosen.id);
}
