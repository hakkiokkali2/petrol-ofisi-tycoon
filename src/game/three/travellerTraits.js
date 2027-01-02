import { customerHashUnit } from "./customers.js";

// ============================================================================
// Paket 9H.5 — 16 Traveller Types (Clothes, Props, Seasonal Outerwear)
// - Preserves existing 8 CUSTOMER_PROFILE_IDS untouched.
// - Pure deterministic selection via customerHashUnit(token + ":9h:trait").
// - Strict guard: helmet and hat/beanie/cap NEVER overlap.
// ============================================================================

export const TRAVELLER_TRAITS = Object.freeze([
  Object.freeze({
    id: "student",
    label: "Öğrenci",
    profile: "hurried",
    props: Object.freeze(["backpack", "notebook"]),
    headwear: "none",
    outfitHint: "hoodie",
    topColor: 0x3b6ca8,
    marketBias: 0.4,
    paceShift: 0.06,
  }),
  Object.freeze({
    id: "worker",
    label: "İşçi",
    profile: "regular",
    props: Object.freeze(["vest", "toolbox"]),
    headwear: "cap",
    outfitHint: "vest",
    topColor: 0xd97724,
    marketBias: 0.6,
    paceShift: 0,
  }),
  Object.freeze({
    id: "farmer",
    label: "Çiftçi",
    profile: "regular",
    props: Object.freeze(["cap", "cloth_bag"]),
    headwear: "cap",
    outfitHint: "shirt",
    topColor: 0x4f7a44,
    marketBias: 0.6,
    paceShift: -0.04,
  }),
  Object.freeze({
    id: "photographer",
    label: "Fotoğrafçı",
    profile: "tourist",
    props: Object.freeze(["camera", "backpack"]),
    headwear: "none",
    outfitHint: "jacket",
    topColor: 0x4b5563,
    marketBias: 0.45,
    paceShift: -0.08,
  }),
  Object.freeze({
    id: "camper",
    label: "Kampçı",
    profile: "tourist",
    props: Object.freeze(["backpack", "thermos"]),
    headwear: "beanie",
    outfitHint: "jacket",
    topColor: 0x3f6b52,
    marketBias: 0.55,
    paceShift: -0.05,
  }),
  Object.freeze({
    id: "hiker",
    label: "Dağcı",
    profile: "tourist",
    props: Object.freeze(["backpack", "poles"]),
    headwear: "beanie",
    outfitHint: "jacket",
    topColor: 0x9e3b33,
    marketBias: 0.5,
    paceShift: -0.05,
  }),
  Object.freeze({
    id: "fan",
    label: "Taraftar",
    profile: "family",
    props: Object.freeze(["scarf", "cap"]),
    headwear: "cap",
    outfitHint: "tshirt",
    topColor: 0xc83232,
    marketBias: 0.55,
    paceShift: 0.04,
  }),
  Object.freeze({
    id: "musician",
    label: "Müzisyen",
    profile: "tourist",
    props: Object.freeze(["guitar_case", "sunglasses"]),
    headwear: "none",
    outfitHint: "jacket",
    topColor: 0x2b2d38,
    marketBias: 0.4,
    paceShift: -0.04,
  }),
  Object.freeze({
    id: "technician",
    label: "Teknisyen",
    profile: "hurried",
    props: Object.freeze(["vest", "wrench_bag"]),
    headwear: "cap",
    outfitHint: "vest",
    topColor: 0x2d5e88,
    marketBias: 0.55,
    paceShift: 0.06,
  }),
  Object.freeze({
    id: "courier_worker",
    label: "Kargo Çalışanı",
    profile: "hurried",
    props: Object.freeze(["parcel", "cap"]),
    headwear: "cap",
    outfitHint: "polo",
    topColor: 0xd47a2a,
    marketBias: 0.55,
    paceShift: 0.09,
  }),
  Object.freeze({
    id: "sales_rep",
    label: "Satış Temsilcisi",
    profile: "business",
    props: Object.freeze(["briefcase", "tie"]),
    headwear: "none",
    outfitHint: "suit",
    topColor: 0x27364a,
    marketBias: 0.4,
    paceShift: 0.05,
  }),
  Object.freeze({
    id: "retired_couple",
    label: "Emekli Çift",
    profile: "family",
    props: Object.freeze(["handbag", "sweater"]),
    headwear: "none",
    outfitHint: "coat",
    topColor: 0x7b6d5d,
    marketBias: 0.6,
    paceShift: -0.07,
  }),
  Object.freeze({
    id: "chauffeur",
    label: "Kurumsal Şoför",
    profile: "business",
    props: Object.freeze(["tie", "suit"]),
    headwear: "cap",
    outfitHint: "suit",
    topColor: 0x1e252e,
    marketBias: 0.4,
    paceShift: 0.04,
  }),
  Object.freeze({
    id: "cyclist",
    label: "Bisikletçi",
    profile: "biker",
    props: Object.freeze(["bottle", "jersey"]),
    headwear: "none",
    outfitHint: "tshirt",
    topColor: 0x2a9d8f,
    marketBias: 0.45,
    paceShift: 0.07,
  }),
  Object.freeze({
    id: "wanderer",
    label: "Gezgin",
    profile: "tourist",
    props: Object.freeze(["backpack", "map"]),
    headwear: "cap",
    outfitHint: "jacket",
    topColor: 0x8a6a4b,
    marketBias: 0.45,
    paceShift: -0.09,
  }),
  Object.freeze({
    id: "athlete",
    label: "Sporcu",
    profile: "hurried",
    props: Object.freeze(["duffel_bag", "bottle"]),
    headwear: "none",
    outfitHint: "tshirt",
    topColor: 0x2b6cb0,
    marketBias: 0.45,
    paceShift: 0.08,
  }),
]);

export const TRAVELLER_TRAIT_IDS = Object.freeze(
  TRAVELLER_TRAITS.map((t) => t.id),
);

const TRAIT_BY_ID = Object.create(null);
for (let i = 0; i < TRAVELLER_TRAITS.length; i++) {
  TRAIT_BY_ID[TRAVELLER_TRAITS[i].id] = TRAVELLER_TRAITS[i];
}

const PROFILE_TRAIT_POOLS = Object.freeze({
  hurried: ["student", "courier_worker", "technician", "athlete"],
  family: ["fan", "retired_couple", "farmer", "camper"],
  trucker: ["worker", "technician", "chauffeur", "farmer"],
  tourist: ["photographer", "camper", "hiker", "musician", "wanderer"],
  business: ["sales_rep", "chauffeur", "student"],
  regular: ["worker", "farmer", "retired_couple", "athlete", "student"],
  ev_driver: ["sales_rep", "photographer", "athlete", "student"],
  biker: ["cyclist", "wanderer", "musician", "athlete"],
});

export function getTravellerTrait(id) {
  if (typeof id !== "string" || !Object.hasOwn(TRAIT_BY_ID, id)) return null;
  return TRAIT_BY_ID[id];
}

export function traitsFor(look, profile = "regular", season = "spring") {
  const token = String(look?.token ?? "visit:0");
  const base = String(look?.base ?? "sedan");
  const bodyId = look?.bodyId ?? null;
  const safeProfile = Object.hasOwn(PROFILE_TRAIT_POOLS, profile)
    ? profile
    : "regular";
  const isBiker = base === "motorcycle" || safeProfile === "biker";
  const cold = season === "winter" || season === "autumn";

  // Contextual vehicle/body affinity boosts
  let pool = PROFILE_TRAIT_POOLS[safeProfile];
  if (bodyId === "pickup_double" || bodyId === "pickup_single" || bodyId === "flatbed") {
    pool = ["farmer", "worker", "technician", "camper"];
  } else if (bodyId === "service_van" || base === "courier") {
    pool = ["technician", "courier_worker", "worker"];
  } else if (bodyId === "luxury_sedan" || base === "limousine" || base === "vip") {
    pool = ["chauffeur", "sales_rep"];
  }

  const u = customerHashUnit(token + ":9h:trait");
  const chosenId = pool[Math.min(pool.length - 1, Math.floor(u * pool.length))];
  const def = TRAIT_BY_ID[chosenId] ?? TRAVELLER_TRAITS[0];

  // Helmet and hat/cap/beanie MUST NEVER overlap
  const headwear = isBiker
    ? "none"
    : cold && def.headwear === "none" && customerHashUnit(token + ":9h:hat") < 0.3
      ? "beanie"
      : def.headwear;

  const outerwear = cold
    ? def.outfitHint === "suit"
      ? "coat"
      : "jacket"
    : def.outfitHint;

  const hasBeard =
    !isBiker && customerHashUnit(token + ":9h:beard") < 0.28;

  return Object.freeze({
    id: def.id,
    label: def.label,
    profile: safeProfile,
    props: def.props,
    headwear,
    outerwear,
    topColor: def.topColor,
    hasBeard,
    marketBias: def.marketBias,
    paceShift: def.paceShift,
  });
}
