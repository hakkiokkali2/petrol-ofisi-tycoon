import { contact } from "./clearance.js";
import { normalizeVisualToken } from "./vehicleDynamics.js";
import { resolve, slots } from "./layout";
import { getBodyVariant } from "./bodyVariants.js";
import { traitsFor } from "./travellerTraits.js";

// ============================================================================
// Paket 9B.1 — Living Customers, 8 Profiles, Family Groups & Social Behaviors
// - Strictly deterministic (FNV-1a hash from immutable token; zero Math.random).
// - Zero economy mutations, zero extra settle() calls, zero per-frame BFS.
// - Exposes lightweight runtime metadata ready for Paket 9B.2 inspection card.
// ============================================================================

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

function hash32(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function customerHashUnit(seed) {
  return (hash32(String(seed ?? "")) % 10000) / 10000;
}

function pick(list, seed) {
  return list[hash32(seed) % list.length];
}

// 8 distinct behavioral & visual customer profiles
export const CUSTOMER_PROFILES = Object.freeze({
  hurried: Object.freeze({
    id: "hurried",
    label: "Aceleci Sürücü",
    strideFreq: 5.8,
    strideAmp: 1.12,
    microPref: "watch",
  }),
  family: Object.freeze({
    id: "family",
    label: "Aile Müşterisi",
    strideFreq: 4.9,
    strideAmp: 0.94,
    microPref: "look_around",
  }),
  trucker: Object.freeze({
    id: "trucker",
    label: "Uzun Yol Şoförü",
    strideFreq: 4.5,
    strideAmp: 0.88,
    microPref: "stretch",
  }),
  tourist: Object.freeze({
    id: "tourist",
    label: "Turist",
    strideFreq: 4.7,
    strideAmp: 0.92,
    microPref: "look_around",
  }),
  business: Object.freeze({
    id: "business",
    label: "İş İnsanı",
    strideFreq: 5.4,
    strideAmp: 1.04,
    microPref: "phone_call",
  }),
  regular: Object.freeze({
    id: "regular",
    label: "Düzenli Müşteri",
    strideFreq: 5.0,
    strideAmp: 0.98,
    microPref: "greet_staff",
  }),
  ev_driver: Object.freeze({
    id: "ev_driver",
    label: "Elektrikli Araç Müşterisi",
    strideFreq: 5.1,
    strideAmp: 1.0,
    microPref: "phone_look",
  }),
  biker: Object.freeze({
    id: "biker",
    label: "Motosikletli Müşteri",
    strideFreq: 5.2,
    strideAmp: 1.02,
    microPref: "adjust_bag",
  }),
});

export const CUSTOMER_PROFILE_IDS = Object.freeze(
  Object.keys(CUSTOMER_PROFILES),
);

// Vehicle visual occupant capacity (never spawns families from bikes or single-seat rigs)
const VEHICLE_MAX_OCCUPANTS = Object.freeze({
  motorcycle: 1,
  courier: 1,
  supply_truck: 1,
  truck: 1,
  tir: 1,
  supercar: 2,
  rally: 2,
  influencer: 2,
  vip: 2,
  police: 2,
  ambulance: 2,
  sedan: 3,
  taxi: 3,
  beetle: 3,
  ev: 3,
  ev_sedan: 3,
  classic_club: 3,
  suv: 4,
  ev_suv: 4,
  van: 4,
  camper: 4,
  minibus: 4,
  bus: 4,
  limousine: 3,
});

export function getVehicleMaxOccupants(modelId, bodyId = null) {
  let baseMax = 2;
  let resolvedBody = getBodyVariant(bodyId);
  if (typeof modelId === "string" && Object.hasOwn(VEHICLE_MAX_OCCUPANTS, modelId)) {
    baseMax = VEHICLE_MAX_OCCUPANTS[modelId];
  } else if (!resolvedBody) {
    resolvedBody = getBodyVariant(modelId);
    if (resolvedBody && Object.hasOwn(VEHICLE_MAX_OCCUPANTS, resolvedBody.base)) {
      baseMax = VEHICLE_MAX_OCCUPANTS[resolvedBody.base];
    }
  }
  return resolvedBody ? Math.min(baseMax, resolvedBody.seats) : baseMax;
}

// 14 distinct natural everyday visual archetypes (balanced Turkish daily palette)
export const BASE_ARCHETYPES = Object.freeze([
  Object.freeze({ id: "young_casual_m", gender: "m", ageGroup: "adult", outfit: "tshirt", top: 0x3b6e8c, bottom: 0x2f3e4e, shoe: 0x2a2d34, hairStyle: "short", height: 1.77, width: 1.0 }),
  Object.freeze({ id: "young_casual_f", gender: "f", ageGroup: "adult", outfit: "tshirt", top: 0xb85d52, bottom: 0x344659, shoe: 0xebe4d8, hairStyle: "ponytail", height: 1.65, width: 0.92 }),
  Object.freeze({ id: "office_m", gender: "m", ageGroup: "adult", outfit: "blazer", top: 0x2c3b4f, bottom: 0x252b34, shoe: 0x2c2420, hairStyle: "parted", height: 1.81, width: 1.02 }),
  Object.freeze({ id: "office_f", gender: "f", ageGroup: "adult", outfit: "blazer", top: 0x5c3743, bottom: 0x2a303b, shoe: 0x292524, hairStyle: "bob", height: 1.68, width: 0.93 }),
  Object.freeze({ id: "dress_casual_f", gender: "f", ageGroup: "adult", outfit: "dress", top: 0x466d5e, bottom: 0x466d5e, shoe: 0x6e513c, hairStyle: "long", height: 1.66, width: 0.93 }),
  Object.freeze({ id: "driver_vest_m", gender: "m", ageGroup: "adult", outfit: "vest", top: 0x4b5842, bottom: 0x323944, shoe: 0x3a2d24, hairStyle: "cap", height: 1.83, width: 1.1 }),
  Object.freeze({ id: "tourist_m", gender: "m", ageGroup: "adult", outfit: "polo", top: 0xd4a459, bottom: 0x5d5345, shoe: 0x4a433c, hairStyle: "short", height: 1.75, width: 0.99 }),
  Object.freeze({ id: "tourist_f", gender: "f", ageGroup: "adult", outfit: "polo", top: 0x5f8f96, bottom: 0xc8bca8, shoe: 0xded6c8, hairStyle: "long", height: 1.64, width: 0.92 }),
  Object.freeze({ id: "sporty_m", gender: "m", ageGroup: "adult", outfit: "sport", top: 0x3d556e, bottom: 0x2b3038, shoe: 0xd8dce0, hairStyle: "short", height: 1.79, width: 0.98 }),
  Object.freeze({ id: "sporty_f", gender: "f", ageGroup: "adult", outfit: "sport", top: 0x6d846c, bottom: 0x2c323a, shoe: 0xe3e0d8, hairStyle: "ponytail", height: 1.67, width: 0.91 }),
  Object.freeze({ id: "senior_m", gender: "m", ageGroup: "senior", outfit: "jacket", top: 0x6b5c4d, bottom: 0x393c42, shoe: 0x332b24, hairStyle: "balding", height: 1.7, width: 0.97 }),
  Object.freeze({ id: "senior_f", gender: "f", ageGroup: "senior", outfit: "coat", top: 0x7b6376, bottom: 0x373c44, shoe: 0x3b322e, hairStyle: "bob", height: 1.59, width: 0.94 }),
  Object.freeze({ id: "biker_rider", gender: "m", ageGroup: "adult", outfit: "jacket", top: 0x2b2e34, bottom: 0x242d38, shoe: 0x1e2024, hairStyle: "short", height: 1.78, width: 1.03 }),
  Object.freeze({ id: "commuter_coat", gender: "f", ageGroup: "adult", outfit: "coat", top: 0x9c7b5c, bottom: 0x2c3847, shoe: 0x3c2d23, hairStyle: "long", height: 1.71, width: 0.94 }),
]);

const SKIN_TONES = Object.freeze([0xe2b38c, 0xd69b70, 0xc6875c, 0xead0b3, 0xa86e49]);
const HAIR_COLORS = Object.freeze([0x22201e, 0x3a2a20, 0x5c3e2b, 0x8b6742, 0x6b3a2c]);
const SENIOR_HAIR = Object.freeze([0x9ea3a8, 0xb8bdc2, 0x7b8086]);
const TOP_PALETTE = Object.freeze([
  0x2f4b6e, 0x3c434d, 0xdccfb9, 0xeae5db, 0x8f775c,
  0x5f85a6, 0x355c47, 0x7a343d, 0xc77c4e, 0x6b8c7c,
  0x7c6e8a, 0x4b6a78,
]);
const BOTTOM_PALETTE = Object.freeze([
  0x293545, 0x30363f, 0x4b433a, 0x3c4c5e, 0x5c554b, 0x262a31,
]);
const UMBRELLA_PALETTE = Object.freeze([
  0x2c4a6b, 0x7d363c, 0x395c4a, 0x424750, 0x8c6d46,
]);

const FIRST_NAMES_M = Object.freeze([
  "Ahmet", "Mehmet", "Mustafa", "Emre", "Burak", "Kerem",
  "Murat", "Serkan", "Can", "Oğuz", "Hakan", "Yusuf",
  "Kaan", "Deniz", "Tarık", "Onur",
]);
const FIRST_NAMES_F = Object.freeze([
  "Ayşe", "Fatma", "Zeynep", "Elif", "Selin", "Merve",
  "Ece", "Derya", "Ceren", "Büşra", "Seda", "Gül",
  "Aslı", "Nehir", "İrem", "Pınar",
]);
const CHILD_NAMES = Object.freeze([
  "Ege", "Defne", "Arda", "Mira", "Çınar", "Ada", "Yiğit", "Ela",
]);
const LAST_NAMES = Object.freeze([
  "Yılmaz", "Kaya", "Demir", "Çelik", "Şahin", "Yıldız",
  "Aydın", "Öztürk", "Arslan", "Doğan", "Kılıç", "Aslan",
  "Koç", "Kurt", "Özdemir", "Aksoy",
]);

function chooseProfileId(token, modelId, context = {}) {
  if (modelId === "motorcycle") return "biker";
  if (
    modelId === "ev" ||
    modelId === "ev_sedan" ||
    modelId === "ev_suv" ||
    context.sourceKind === "evCharger"
  ) {
    return "ev_driver";
  }
  if (
    modelId === "tir" ||
    modelId === "truck" ||
    modelId === "supply_truck" ||
    context.siteId === "driverRest" ||
    context.siteId === "fuelSilo"
  ) {
    return "trucker";
  }
  if (modelId === "camper" || modelId === "bus" || context.siteId === "motel") {
    return "tourist";
  }
  if (modelId === "limousine" || modelId === "vip" || context.siteId === "helipad") {
    return "business";
  }

  const u = customerHashUnit(token + ":prof");
  const maxOcc =
    context.maxOcc ?? getVehicleMaxOccupants(modelId, context.bodyId);
  if (context.sourceKind === "parking" && maxOcc >= 3 && u < 0.22) {
    return "family";
  }
  if (u < 0.36) return "hurried";
  if (u < 0.52) return "business";
  if (u < 0.68) return "tourist";
  if (context.hasLoyalty && u < 0.84) return "regular";
  if (u < 0.92) return "regular";
  return maxOcc >= 3 ? "family" : "hurried";
}

function buildMemberAppearance(memberSeed, profileId, roleKind, season, weather) {
  const isChild = roleKind === "child";
  const u1 = customerHashUnit(memberSeed + ":a1");
  const u2 = customerHashUnit(memberSeed + ":a2");
  const u3 = customerHashUnit(memberSeed + ":a3");
  const u4 = customerHashUnit(memberSeed + ":a4");

  const skin = pick(SKIN_TONES, memberSeed + ":skin");
  const cold = season === "winter" || season === "autumn";
  const sunny = season === "summer" && weather !== "rain";
  const umbrellaColor = pick(UMBRELLA_PALETTE, memberSeed + ":umb");

  if (isChild) {
    const height = 1.12 + u1 * 0.16; // 1.12 - 1.28 m with true child proportions
    const hairColor = pick(HAIR_COLORS, memberSeed + ":hair");
    const hairStyle = u2 < 0.4 ? "short" : u2 < 0.72 ? "bob" : "cap";
    const top = pick(TOP_PALETTE, memberSeed + ":ctop");
    const bottom = pick(BOTTOM_PALETTE, memberSeed + ":cbot");
    const name =
      pick(CHILD_NAMES, memberSeed + ":cname") +
      " " +
      pick(LAST_NAMES, memberSeed + ":lname");
    return Object.freeze({
      name,
      gender: u2 < 0.5 ? "m" : "f",
      ageGroup: "child",
      profileId,
      profileLabel: CUSTOMER_PROFILES[profileId].label,
      height,
      width: 0.78,
      headScale: 1.14, // Children have proportionally larger heads than scaled-down adults
      legScale: 0.84,
      skin,
      hairColor,
      hairStyle: cold && u3 < 0.35 ? "beanie" : hairStyle,
      outfit: cold ? "jacket" : "tshirt",
      topColor: top,
      bottomColor: bottom,
      shoeColor: 0xd9dde0,
      hasBackpack: u3 < 0.4,
      hasHandbag: false,
      hasSunglasses: false,
      hasVest: false,
      hasTie: false,
      umbrellaColor,
      hasOwnUmbrella: false,
      strideFreq: 6.1,
      strideAmp: 0.84,
      phaseSeed: u4,
    });
  }

  let base;
  if (profileId === "biker") base = BASE_ARCHETYPES[12];
  else if (profileId === "trucker") base = BASE_ARCHETYPES[5];
  else if (profileId === "business") base = u1 < 0.5 ? BASE_ARCHETYPES[2] : BASE_ARCHETYPES[3];
  else if (profileId === "tourist") base = u1 < 0.5 ? BASE_ARCHETYPES[6] : BASE_ARCHETYPES[7];
  else base = pick(BASE_ARCHETYPES, memberSeed + ":arch");

  const senior = base.ageGroup === "senior";
  const height = clamp(base.height + (u2 - 0.5) * 0.14, 1.56, 1.9);
  const width = clamp(base.width + (u3 - 0.5) * 0.08, 0.88, 1.14);
  const hairColor = senior
    ? pick(SENIOR_HAIR, memberSeed + ":shair")
    : pick(HAIR_COLORS, memberSeed + ":hair");
  let outfit = base.outfit;
  if (cold && (outfit === "tshirt" || outfit === "polo")) {
    outfit = u3 < 0.55 ? "jacket" : "coat";
  } else if (sunny && outfit === "coat") {
    outfit = "tshirt";
  }
  let hairStyle = base.hairStyle;
  if (cold && u4 < 0.18 && hairStyle !== "cap") hairStyle = "beanie";
  else if (sunny && u4 < 0.16 && base.gender === "m") hairStyle = "cap";

  const topColor =
    profileId === "biker"
      ? 0x262a30
      : u1 < 0.45
        ? base.top
        : pick(TOP_PALETTE, memberSeed + ":top");
  const bottomColor =
    outfit === "dress"
      ? topColor
      : u2 < 0.45
        ? base.bottom
        : pick(BOTTOM_PALETTE, memberSeed + ":bot");

  const first =
    base.gender === "f"
      ? pick(FIRST_NAMES_F, memberSeed + ":fn")
      : pick(FIRST_NAMES_M, memberSeed + ":fn");
  const last = pick(LAST_NAMES, memberSeed + ":lname");
  const prof = CUSTOMER_PROFILES[profileId] ?? CUSTOMER_PROFILES.regular;

  return Object.freeze({
    name: `${first} ${last}`,
    gender: base.gender,
    ageGroup: senior ? "senior" : "adult",
    profileId,
    profileLabel: prof.label,
    height,
    width,
    headScale: 1.0,
    legScale: 1.0,
    skin,
    hairColor,
    hairStyle,
    outfit,
    topColor,
    bottomColor,
    shoeColor: base.shoe,
    hasBackpack:
      profileId === "tourist"
        ? true
        : profileId !== "business" && u3 < 0.16,
    hasHandbag: base.gender === "f" && profileId !== "tourist" && u3 > 0.62,
    hasSunglasses: sunny && u4 < 0.24 && profileId !== "trucker",
    hasVest: profileId === "trucker" || outfit === "vest",
    hasTie: profileId === "business" && base.gender === "m",
    umbrellaColor,
    hasOwnUmbrella: u1 < 0.72,
    strideFreq: senior ? prof.strideFreq * 0.88 : prof.strideFreq,
    strideAmp: senior ? prof.strideAmp * 0.85 : prof.strideAmp,
    phaseSeed: u4,
  });
}

// Cache resolved immutable group descriptors by token so appearance NEVER mutates mid-journey
// (even across camera LOD, weather flip, or layout changes).
const groupCache = new Map();
const MAX_GROUP_CACHE = 256;

export function resolveCustomerGroup(token, modelId = "sedan", context = {}) {
  const safeToken = normalizeVisualToken(token, context.fallbackKey || "cust");
  const resolvedBody = getBodyVariant(context.bodyId);
  const safeBodyId = resolvedBody ? resolvedBody.id : "";
  const cacheKey = safeBodyId
    ? `${safeToken}|${modelId}|${safeBodyId}`
    : `${safeToken}|${modelId}`;
  const cached = groupCache.get(cacheKey);
  if (cached) return cached;

  const season = context.season || "spring";
  const weather = context.weather || "clear";
  const maxOcc = getVehicleMaxOccupants(modelId, safeBodyId || null);
  const profileId = chooseProfileId(safeToken, modelId, {
    ...context,
    bodyId: safeBodyId || null,
    maxOcc,
  });
  const groupTraits = traitsFor(
    { token: safeToken, base: modelId, bodyId: safeBodyId || null },
    profileId,
    season,
  );
  const allowGroup =
    context.allowGroup !== false &&
    context.sourceKind === "parking" &&
    maxOcc >= 2;

  const groupRoll = customerHashUnit(safeToken + ":grp");
  let memberRoles = ["adult"];

  if (allowGroup) {
    if (profileId === "family" && maxOcc >= 3) {
      // Family: 1-2 adults + 1-2 children, strictly bounded by vehicle capacity
      if (maxOcc >= 4 && groupRoll < 0.45) {
        memberRoles = ["adult", "adult", "child", "child"];
      } else if (groupRoll < 0.78) {
        memberRoles = ["adult", "child", "child"].slice(0, maxOcc);
      } else {
        memberRoles = ["adult", "adult", "child"].slice(0, maxOcc);
      }
    } else if (profileId === "tourist" && maxOcc >= 2 && groupRoll < 0.42) {
      memberRoles = maxOcc >= 3 && groupRoll < 0.16 ? ["adult", "adult", "adult"] : ["adult", "adult"];
    } else if (groupRoll < 0.18) {
      // ~18% couples / two friends on general multi-seat vehicles
      memberRoles = ["adult", "adult"];
    }
  }

  // Share family surname across family group members for natural cohesion
  const sharedSurnameSeed = safeToken + ":lname";
  const members = memberRoles.map((roleKind, idx) => {
    const memberSeed = idx === 0 ? safeToken : `${safeToken}:m${idx}`;
    const appearance = buildMemberAppearance(
      memberSeed,
      profileId,
      roleKind,
      season,
      weather,
    );
    const memberTraits =
      roleKind === "child"
        ? null
        : idx === 0
          ? groupTraits
          : traitsFor(
              { token: memberSeed, base: modelId, bodyId: safeBodyId || null },
              profileId,
              season,
            );
    const safeHairStyle =
      memberTraits && profileId !== "biker" && memberTraits.headwear !== "none"
        ? memberTraits.headwear
        : profileId === "biker"
          ? "short"
          : appearance.hairStyle;
    const enriched = {
      ...appearance,
      hairStyle: safeHairStyle,
      traitId: memberTraits ? memberTraits.id : "",
      traitLabel: memberTraits ? memberTraits.label : "",
      traitProps: memberTraits ? memberTraits.props : Object.freeze([]),
      hasBeard: memberTraits ? memberTraits.hasBeard : false,
      hasBackpack:
        appearance.hasBackpack ||
        Boolean(memberTraits?.props.includes("backpack")),
      hasVest:
        appearance.hasVest || Boolean(memberTraits?.props.includes("vest")),
      hasTie:
        appearance.hasTie || Boolean(memberTraits?.props.includes("tie")),
    };
    if (idx > 0 && profileId === "family") {
      const sharedLast = pick(LAST_NAMES, sharedSurnameSeed);
      const firstOnly = enriched.name.split(" ")[0];
      return Object.freeze({
        ...enriched,
        name: `${firstOnly} ${sharedLast}`,
        memberIndex: idx,
        isLeader: false,
        lagDist: roleKind === "child" ? 0.68 + idx * 0.24 : 0.76 + idx * 0.22,
        sideBias: idx % 2 === 1 ? 0.42 : -0.42,
        exitDelay: idx * 0.36,
      });
    }
    return Object.freeze({
      ...enriched,
      memberIndex: idx,
      isLeader: idx === 0,
      lagDist: idx === 0 ? 0 : 0.78 + idx * 0.26,
      sideBias: idx === 0 ? 0 : idx % 2 === 1 ? 0.44 : -0.44,
      exitDelay: idx * 0.36,
    });
  });

  const group = Object.freeze({
    groupId: "grp:" + safeToken,
    token: safeToken,
    profileId,
    profileLabel: CUSTOMER_PROFILES[profileId].label,
    traits: groupTraits,
    size: members.length,
    isFamily: profileId === "family" && members.length > 1,
    members: Object.freeze(members),
  });

  if (groupCache.size >= MAX_GROUP_CACHE) {
    const firstKey = groupCache.keys().next().value;
    if (firstKey !== undefined) groupCache.delete(firstKey);
  }
  groupCache.set(cacheKey, group);
  return group;
}

export function clearCustomerGroupCache() {
  groupCache.clear();
}

// Compute a secondary group member's safe world pose along the leader's already-cached
// pedestrian path (ZERO per-frame BFS!). Narrows automatically to single-file near obstacles.
export function sampleGroupMemberPose(
  member,
  leaderX,
  leaderZ,
  leaderYaw,
  pedPath,
  leaderDist,
  reverse,
  boxes,
  out,
) {
  let baseX = leaderX;
  let baseZ = leaderZ;
  let baseYaw = leaderYaw;

  if (pedPath && pedPath.length > 0.2) {
    const targetD = clamp(leaderDist - member.lagDist, 0, pedPath.length);
    const s = pedPath.sample(targetD, reverse);
    baseX = s.x;
    baseZ = s.z;
    baseYaw = s.yaw;
  } else {
    baseX = leaderX - Math.sin(leaderYaw) * member.lagDist;
    baseZ = leaderZ - Math.cos(leaderYaw) * member.lagDist;
  }

  // Try gentle lateral offset so companions walk naturally side-by-side when space permits,
  // collapsing smoothly to single-file (offset = 0) in narrow corridors or near obstacles.
  const sideX = Math.cos(baseYaw);
  const sideZ = -Math.sin(baseYaw);
  let wx = baseX + sideX * member.sideBias;
  let wz = baseZ + sideZ * member.sideBias;
  if (boxes && contact(boxes, wx, wz, baseYaw, 0.36, 0.36)) {
    wx = baseX + sideX * (member.sideBias * 0.45);
    wz = baseZ + sideZ * (member.sideBias * 0.45);
    if (contact(boxes, wx, wz, baseYaw, 0.34, 0.34)) {
      wx = baseX;
      wz = baseZ;
    }
  }

  // Safety tether: children & companions never stray far from their group leader
  const maxSep = member.ageGroup === "child" ? 1.55 : 1.95;
  const dx = wx - leaderX;
  const dz = wz - leaderZ;
  const sep = Math.hypot(dx, dz);
  if (sep > maxSep && sep > 1e-4) {
    const k = maxSep / sep;
    wx = leaderX + dx * k;
    wz = leaderZ + dz * k;
  }

  out.x = wx;
  out.z = wz;
  out.yaw = baseYaw;
  return out;
}

// Hand-item arbitration: guarantees AT MOST ONE item per hand and strictly ties
// market bags / coffee cups to REAL settle() purchaseSuccess === true!
export function resolveCarriedItems(
  member,
  {
    destination = null,
    purchaseSuccess = false,
    returning = false,
    raining = false,
    outdoors = true,
    isBiker = false,
    microAction = "none",
  },
  out,
) {
  let left = "none";
  let right = "none";

  const hasMarketBag =
    returning && purchaseSuccess && destination === "market";
  const hasCoffee =
    returning && purchaseSuccess && destination === "highwayCafe";

  // Children don't carry heavy bags or hot coffee; parents carry for the family
  const canCarryPurchase = member.ageGroup !== "child" && member.isLeader;
  if (canCarryPurchase && hasMarketBag) {
    left = "market_bag";
  } else if (canCarryPurchase && hasCoffee) {
    right = "coffee_cup";
  } else if (isBiker && member.isLeader && member.ageGroup !== "child") {
    left = "helmet";
  } else if (member.hasHandbag && left === "none") {
    left = "handbag";
  }

  // Weather umbrella (only when raining & outdoors; opens on exit, clears on boarding)
  if (raining && outdoors && member.hasOwnUmbrella) {
    if (right === "none") right = "umbrella";
    else if (left === "none") left = "umbrella";
  }

  // Phone micro-behavior only uses a free hand (never doubles up on an occupied hand)
  if (
    (microAction === "phone_look" || microAction === "phone_call") &&
    right === "none"
  ) {
    right = "phone";
  }

  out.left = left;
  out.right = right;
  out.primary =
    left === "market_bag"
      ? "market_bag"
      : right === "coffee_cup"
        ? "coffee_cup"
        : right === "umbrella" || left === "umbrella"
          ? "umbrella"
          : left === "helmet"
            ? "helmet"
            : right === "phone"
              ? "phone"
              : "none";
  return out;
}

// Sparse, deterministic idle micro-animation selector (zero motion when walking or reduced)
export function evaluateMicroBehavior(
  member,
  {
    moving = false,
    reduced = false,
    time = 0,
    hasCoffee = false,
    nearCompanion = false,
    nearStaff = false,
    seated = false,
    evWaiting = false,
  },
) {
  if (reduced) return "none";
  if (seated) return "sit_bench";
  if (moving) return "none";

  // Deterministic 5-second cadence per person with unique phase offset
  const cycle = (time * 0.22 + member.phaseSeed * 7.3) % 1;
  if (cycle < 0.42) return "none"; // Stay calm ~42% of idle time — never fidgety!

  if (nearStaff && member.profileId === "regular" && cycle < 0.68) {
    return "greet_staff";
  }
  if (nearCompanion && member.ageGroup !== "child" && cycle < 0.72) {
    return "chat";
  }
  if (hasCoffee && cycle > 0.66 && cycle < 0.88) {
    return "sip_coffee";
  }
  if (evWaiting && cycle < 0.76) {
    return "phone_look";
  }

  const prof = CUSTOMER_PROFILES[member.profileId] ?? CUSTOMER_PROFILES.regular;
  if (cycle < 0.74) return prof.microPref;
  if (cycle < 0.86) return "look_around";
  return member.hasBackpack ? "adjust_bag" : "clasp_hands";
}

// Lightweight movable bench discovery (scans placed `park_bench` decorations from layout/state).
export function findPlacedBenches(state, moves) {
  const result = [];
  const decors = state?.decorations;
  if (!decors) return result;
  for (const slotId of Object.keys(slots)) {
    if (decors[slotId] !== "park_bench") continue;
    const pl = resolve(moves || {}, slotId);
    result.push({
      slotId,
      x: pl.x,
      z: pl.z,
      r: pl.r,
    });
  }
  return result;
}

// Deadlock-safe yield timeout & release cooldown (vehicles always have priority,
// so pedestrians never stall indefinitely against a slow/stopped vehicle).
export const MAX_PEDESTRIAN_YIELD_SEC = 2.8;
export const PEDESTRIAN_YIELD_COOLDOWN_SEC = 1.2;

// Lightweight pedestrian safety yield: checks if a moving vehicle is approaching directly
// across the pedestrian's path within 3.6m without touching traffic.ts or economy timers.
export function checkVehicleYield(px, pz, vehiclePoses) {
  if (!vehiclePoses || vehiclePoses.size === 0) return false;
  for (const car of vehiclePoses.values()) {
    if (!car || !car.init || (car.prevSpeed ?? 0) < 1.2) continue;
    if (car.x === undefined || car.z === undefined) continue;
    const dx = px - car.x;
    const dz = pz - car.z;
    const distSq = dx * dx + dz * dz;
    if (distSq > 14.5 || distSq < 0.01) continue;
    const fx = Math.sin(car.prevYaw || 0);
    const fz = Math.cos(car.prevYaw || 0);
    const forwardDot = dx * fx + dz * fz;
    const lateral = Math.abs(dx * fz - dz * fx);
    // Vehicle heading directly toward the pedestrian within 1.4-3.7m ahead & 1.35m lane width
    if (forwardDot > 1.2 && forwardDot < 3.7 && lateral < 1.35) {
      return true;
    }
  }
  return false;
}
