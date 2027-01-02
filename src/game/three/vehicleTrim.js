import { customerHashUnit } from "./customers.js";
import { getBodyVariant } from "./bodyVariants.js";
import { blendHex } from "./vehicleDynamics.js";

// ============================================================================
// Paket 9H.3 — Vehicle Trim Accessories (20+) & Dirt vs. Wear Separation
// - Pure deterministic selection via customerHashUnit(token + ":9h:trim").
// - Strict geometry guard: max 1 roof load + max 2 extra details.
// - No roof loads on cabrio, safari, open pickups, bikes, air, or heavy cargo.
// - Dirt resets to 0 on successful car wash; wear (faded/scratched) persists.
// ============================================================================

export const ROOF_LOAD_IDS = Object.freeze([
  "roof_box",
  "roof_luggage",
  "roof_bike",
  "roof_camp",
  "roof_surf",
  "roof_ski",
]);

export const EXTRA_TRIM_IDS = Object.freeze([
  "roof_rails",
  "spoiler",
  "racing_stripe",
  "contrast_roof",
  "side_steps",
  "spare_wheel",
  "mudflaps",
  "bull_bar",
  "company_stripe",
  "tinted_glass",
  "antenna",
  "hubcaps",
  "side_pannier",
  "fog_lights",
]);

export const TRIM_IDS = Object.freeze([...ROOF_LOAD_IDS, ...EXTRA_TRIM_IDS]);

export const WEAR_STATES = Object.freeze(["clean", "faded", "scratched"]);

const NO_ROOF_LOAD_BODIES = new Set([
  "cabrio",
  "safari",
  "pickup_single",
  "pickup_double",
  "flatbed",
  "microcar",
]);

const NO_ROOF_LOAD_BASES = new Set([
  "motorcycle",
  "helicopter",
  "tir",
  "truck",
  "supply_truck",
  "bus",
  "police",
  "ambulance",
  "supercar",
  "vip",
  "limousine",
]);

const SUV_LIKE_BODIES = new Set([
  "suv",
  "ev_suv",
  "crossover",
  "offroad",
  "lifted_suv",
  "safari",
  "pickup_double",
  "pickup_single",
]);

const COMMERCIAL_LIKE = new Set([
  "van",
  "courier",
  "minibus",
  "small_panelvan",
  "passenger_van",
  "flatbed",
  "refrigerated_van",
  "service_van",
  "dolmus",
  "staff_shuttle",
]);

const SPORT_LIKE = new Set([
  "supercar",
  "rally",
  "coupe",
  "tuned_car",
  "influencer",
]);

const ROOF_SET = new Set(ROOF_LOAD_IDS);

export function isRoofLoad(id) {
  return ROOF_SET.has(id);
}

export function trimFor(look, season = "spring") {
  const token = String(look?.token ?? "visit:0");
  const base = String(look?.base ?? "sedan");
  const bodyId = look?.bodyId ?? null;
  const body = bodyId ? getBodyVariant(bodyId) : null;
  const safeSeason =
    season === "summer" || season === "autumn" || season === "winter"
      ? season
      : "spring";

  const isBike = base === "motorcycle" || Boolean(body?.bike);
  const isAir = base === "helicopter";
  const isHeavy = base === "tir" || base === "truck" || base === "supply_truck";
  const isEmergency = base === "police" || base === "ambulance" || base === "taxi";
  const isSuvLike =
    SUV_LIKE_BODIES.has(base) || (bodyId !== null && SUV_LIKE_BODIES.has(bodyId));
  const isCommercial =
    COMMERCIAL_LIKE.has(base) || (bodyId !== null && COMMERCIAL_LIKE.has(bodyId));
  const isSport =
    SPORT_LIKE.has(base) || (bodyId !== null && SPORT_LIKE.has(bodyId));

  // 1. Dirt & Wear separation (deterministic)
  const uDirt = customerHashUnit(token + ":9h:trim:dirt");
  let dirt = 0;
  if (isAir || isEmergency) {
    dirt = uDirt > 0.85 ? 0.18 : 0;
  } else if (safeSeason === "winter" || safeSeason === "autumn") {
    dirt = uDirt < 0.2 ? 0 : uDirt < 0.5 ? 0.25 : uDirt < 0.8 ? 0.55 : 0.85;
  } else if (isSuvLike || isHeavy) {
    dirt = uDirt < 0.22 ? 0 : uDirt < 0.52 ? 0.22 : uDirt < 0.78 ? 0.56 : 0.84;
  } else {
    dirt = uDirt < 0.35 ? 0 : uDirt < 0.72 ? 0.2 : uDirt < 0.9 ? 0.5 : 0.78;
  }

  const uWear = customerHashUnit(token + ":9h:trim:wear");
  const wear =
    isAir || isEmergency || base === "vip" || base === "supercar"
      ? "clean"
      : uWear < 0.68
        ? "clean"
        : uWear < 0.86
          ? "faded"
          : "scratched";

  if (isAir) {
    return Object.freeze({
      parts: Object.freeze([]),
      roofLoad: null,
      dirt,
      wear,
    });
  }

  const parts = [];
  let roofLoad = null;

  // 2. Optional single roof load (max 1; never on cabrio/open/bike/heavy/emergency)
  const canHaveRoofLoad =
    !isBike &&
    !isHeavy &&
    !isEmergency &&
    !NO_ROOF_LOAD_BASES.has(base) &&
    !(bodyId && NO_ROOF_LOAD_BODIES.has(bodyId));

  if (canHaveRoofLoad) {
    const uRoof = customerHashUnit(token + ":9h:trim:roof");
    const roofChance = isSuvLike || base === "camper" || bodyId === "station_wagon" ? 0.34 : 0.18;
    if (uRoof < roofChance) {
      const pool = ["roof_box", "roof_luggage", "roof_bike", "roof_camp"];
      if (safeSeason === "summer") pool.push("roof_surf", "roof_surf");
      else if (safeSeason === "winter") pool.push("roof_ski", "roof_ski");
      else pool.push("roof_surf", "roof_ski");
      const pickU = customerHashUnit(token + ":9h:trim:roofpick");
      roofLoad = pool[Math.min(pool.length - 1, Math.floor(pickU * pool.length))];
      parts.push(roofLoad);
    }
  }

  // 3. Up to 2 compatible extra trim details
  const extraPool = [];
  if (isBike) {
    extraPool.push("side_pannier", "fog_lights", "racing_stripe");
  } else if (isHeavy) {
    extraPool.push("mudflaps", "fog_lights", "antenna", "company_stripe");
  } else if (isEmergency) {
    extraPool.push("antenna", "fog_lights");
  } else {
    extraPool.push("tinted_glass", "antenna", "hubcaps", "fog_lights", "mudflaps");
    if (!NO_ROOF_LOAD_BODIES.has(bodyId ?? "")) {
      extraPool.push("roof_rails", "contrast_roof");
    }
    if (isSport || base === "sedan" || bodyId === "hatchback") {
      extraPool.push("spoiler", "racing_stripe");
    }
    if (isSuvLike) {
      extraPool.push("side_steps", "spare_wheel", "bull_bar");
    }
    if (isCommercial) {
      extraPool.push("company_stripe", "side_steps");
    }
  }

  const uCount = customerHashUnit(token + ":9h:trim:count");
  const targetExtras = uCount < 0.25 ? 0 : uCount < 0.7 ? 1 : 2;
  for (let i = 0; i < targetExtras && extraPool.length > 0; i++) {
    const uPick = customerHashUnit(token + ":9h:trim:e" + i);
    const idx = Math.min(extraPool.length - 1, Math.floor(uPick * extraPool.length));
    const chosen = extraPool.splice(idx, 1)[0];
    if (chosen && !parts.includes(chosen)) {
      parts.push(chosen);
    }
  }

  return Object.freeze({
    parts: Object.freeze(parts),
    roofLoad,
    dirt,
    wear,
  });
}

export function applyWashToTrim(trim, washSucceeded) {
  if (!trim) return null;
  if (!washSucceeded) return trim;
  return Object.freeze({
    parts: trim.parts,
    roofLoad: trim.roofLoad,
    dirt: 0,
    wear: trim.wear,
  });
}

// Renders lightweight instanced trim parts strictly within vehicle bounds.
// Distant LOD 0 skips small details; LOD 1 draws roof load; LOD 2 draws all.
export function drawVehicleTrim(k, trim, ctx) {
  if (!trim || !trim.parts || trim.parts.length === 0) return;
  const { lod, w, l, h, halfW, a, bodyColor, bike } = ctx;
  if (lod === 0) return;
  const { box: b, tube: t } = k;
  const dark = 0x222930;
  const metal = 0xb4c0c8;
  const roofY = h + 0.02;

  for (let i = 0; i < trim.parts.length; i++) {
    const part = trim.parts[i];
    if (lod === 1 && !ROOF_SET.has(part)) continue;

    switch (part) {
      case "roof_box":
        b(0, roofY + 0.14, -0.1, Math.min(0.86, w * 0.46), 0.24, Math.min(1.55, l * 0.38), 0x2a313a);
        break;
      case "roof_luggage":
        b(-0.22, roofY + 0.13, -0.05, 0.42, 0.24, 0.54, 0x8b5a3c);
        b(0.24, roofY + 0.11, -0.12, 0.38, 0.2, 0.48, 0x3b6e8c);
        break;
      case "roof_bike":
        b(0, roofY + 0.04, -0.08, 0.1, 0.05, Math.min(1.3, l * 0.32), dark);
        b(0, roofY + 0.24, -0.08, 0.08, 0.32, Math.min(1.15, l * 0.28), 0xd14b3a);
        break;
      case "roof_camp":
        b(0, roofY + 0.12, -0.08, Math.min(1.02, w * 0.54), 0.22, Math.min(1.1, l * 0.28), 0x4c6b4a);
        break;
      case "roof_surf":
        b(0.12, roofY + 0.06, -0.04, 0.44, 0.07, Math.min(1.85, l * 0.46), 0x3ec1c9);
        break;
      case "roof_ski":
        b(-0.14, roofY + 0.05, -0.05, 0.12, 0.05, Math.min(1.7, l * 0.42), 0xe65239);
        b(0.14, roofY + 0.05, -0.05, 0.12, 0.05, Math.min(1.7, l * 0.42), 0x2f6ba3);
        break;
      case "roof_rails":
        if (!bike) {
          b(-halfW * 0.64, roofY + 0.04, -0.12, 0.06, 0.06, Math.min(1.6, l * 0.38), metal);
          b(halfW * 0.64, roofY + 0.04, -0.12, 0.06, 0.06, Math.min(1.6, l * 0.38), metal);
        }
        break;
      case "spoiler":
        if (!bike) {
          b(0, Math.min(h - 0.15, 1.26), -a + 0.24, Math.min(w * 0.82, 1.54), 0.07, 0.2, dark);
        }
        break;
      case "racing_stripe":
        b(0, bike ? h * 0.82 : 1.07, bike ? 0 : 0.65, bike ? 0.12 : 0.28, 0.025, Math.min(1.3, l * 0.34), 0xf6f3ea);
        break;
      case "contrast_roof":
        if (!bike) {
          b(0, h + 0.012, -0.1, Math.min(w * 0.72, 1.38), 0.025, Math.min(1.48, l * 0.36), dark);
        }
        break;
      case "side_steps":
        if (!bike) {
          b(-halfW + 0.02, 0.34, 0, 0.08, 0.06, l * 0.42, metal);
          b(halfW - 0.02, 0.34, 0, 0.08, 0.06, l * 0.42, metal);
        }
        break;
      case "spare_wheel":
        if (!bike) {
          t(0, 0.86, -a + 0.02, 0.34, 0.18, 0.34, dark, Math.PI / 2);
        }
        break;
      case "mudflaps":
        if (!bike) {
          b(-halfW * 0.78, 0.28, -a + 0.36, 0.18, 0.18, 0.04, dark);
          b(halfW * 0.78, 0.28, -a + 0.36, 0.18, 0.18, 0.04, dark);
        }
        break;
      case "bull_bar":
        if (!bike) {
          b(0, 0.66, a - 0.01, Math.min(1.26, w * 0.68), 0.26, 0.07, dark);
        }
        break;
      case "company_stripe":
        if (!bike) {
          const stripeCol = blendHex(bodyColor, 0xe89b2d, 0.75);
          b(-halfW + 0.01, 0.9, -0.1, 0.025, 0.14, l * 0.56, stripeCol);
          b(halfW - 0.01, 0.9, -0.1, 0.025, 0.14, l * 0.56, stripeCol);
        }
        break;
      case "antenna":
        if (!bike) {
          b(halfW * 0.42, roofY + 0.16, -l * 0.22, 0.025, 0.32, 0.025, dark);
        }
        break;
      case "side_pannier":
        if (bike) {
          b(-0.32, 0.68, -0.52, 0.16, 0.24, 0.36, dark);
          b(0.32, 0.68, -0.52, 0.16, 0.24, 0.36, dark);
        }
        break;
      case "fog_lights":
        if (!bike) {
          b(-halfW * 0.56, 0.52, a - 0.01, 0.18, 0.09, 0.05, 0xffefaa);
          b(halfW * 0.56, 0.52, a - 0.01, 0.18, 0.09, 0.05, 0xffefaa);
        }
        break;
      case "tinted_glass":
      case "hubcaps":
        // Handled cleanly via color/tint modifiers without extra geometry
        break;
    }
  }

  // Scratched wear mark (close camera only, strictly +1 subtle box, survives car wash)
  if (lod === 2 && trim.wear === "scratched" && !bike) {
    const scratchCol = blendHex(bodyColor, 0xcfd6dc, 0.58);
    b(halfW - 0.008, 0.78, 0.1, 0.016, 0.035, 0.68, scratchCol);
  }
}
