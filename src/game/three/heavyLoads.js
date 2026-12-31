import { customerHashUnit } from "./customers.js";

// ============================================================================
// Paket 9H.2C — Deterministic Heavy Vehicle Dynamic Cargo & Animation Helpers
// - Pure deterministic selection via independent customerHashUnit() channels.
// - Zero Math.random() calls, zero per-frame allocations, zero save mutations.
// - All returned HeavyLoad records are frozen and immutable for visit lifetime.
// ============================================================================

export const MIXER_PERIOD_SEC = 10.0;
const TWO_PI = Math.PI * 2;

export const CONTAINER_COLORS = Object.freeze([
  0x243e67, // Lacivert
  0xc43632, // Kırmızı
  0xd96e26, // Turuncu
  0x2c5a40, // Koyu yeşil
  0xc4c9cd, // Açık gri
  0x2f6ea3, // Mavi
  0x762e3b, // Bordo
  0x2e888a, // Turkuaz
]);

export const CONTAINER_ACCENTS = Object.freeze([
  0xf0ede4, // Kırık beyaz
  0xe5b842, // Altın sarısı
  0x24303a, // Koyu antrasit
  0xd4dce2, // Açık metalik
]);

export const BOX_TRUCK_COLORS = Object.freeze([
  0xf0f1ee, // Beyaz
  0xc4c9cd, // Açık gri
  0xe6d9b8, // Krem
  0x253e63, // Lacivert
  0xb83530, // Kırmızı
]);

export const BOX_TRUCK_ACCENTS = Object.freeze([
  0x243e67, // Lacivert şerit
  0xc43632, // Kırmızı şerit
  0xd9752b, // Turuncu şerit
  0x2b6e68, // Petrol yeşili şerit
  0xe8e5db, // İnci beyazı şerit
]);

export const MIXER_STRIPE_COLORS = Object.freeze([
  0xe4772b, // Turuncu
  0xd63832, // Yarış kırmızısı
  0x326a9c, // Okyanus mavisi
  0x365d42, // Orman yeşili
  0xd9ac42, // Altın sarısı
  0x243e67, // Lacivert
]);

export const CARRIER_CAR_COLORS = Object.freeze([
  0xd63832, // Yarış kırmızısı
  0x326a9c, // Okyanus mavisi
  0xf1cd37, // Limon sarısı
  0xf2f3f1, // Kar beyazı
  0x3b9997, // Turkuaz
  0xe4772b, // Turuncu
  0x365d42, // Orman yeşili
  0x762e3b, // Bordo
  0x77a9cb, // Açık mavi
  0x704b91, // Mor
  0xc9b58c, // Kum beji
  0x343a40, // Antrasit
]);

const SAND_TONES = Object.freeze([0xd8c394, 0xcfb582, 0xe0cd9f]);
const GRAVEL_TONES = Object.freeze([0x7d848a, 0x6d747a, 0x8c9298]);
const BARK_TONES = Object.freeze([0x5c3c26, 0x4e3220, 0x69462d]);
const WOOD_END_TONES = Object.freeze([0xd7b98c, 0xdfc499, 0xc9a878]);

const HEAVY_ID_SET = Object.freeze(
  Object.assign(Object.create(null), {
    dump_truck: true,
    concrete_mixer: true,
    container_truck: true,
    log_truck: true,
    car_carrier: true,
    tractor_unit: true,
    box_truck: true,
  }),
);

function pickFrom(arr, u) {
  const idx = Math.min(arr.length - 1, Math.floor(u * arr.length));
  return arr[idx];
}

function pickContrastingAccent(primary, palette, u) {
  const start = Math.min(palette.length - 1, Math.floor(u * palette.length));
  const pr = (primary >> 16) & 255;
  const pg = (primary >> 8) & 255;
  const pb = primary & 255;
  for (let off = 0; off < palette.length; off++) {
    const candidate = palette[(start + off) % palette.length];
    const cr = (candidate >> 16) & 255;
    const cg = (candidate >> 8) & 255;
    const cb = candidate & 255;
    const diff = Math.abs(pr - cr) + Math.abs(pg - cg) + Math.abs(pb - cb);
    if (diff >= 120) return candidate;
  }
  return palette[start];
}

export function makeHeavyLoad(token, bodyId) {
  if (typeof bodyId !== "string" || !Object.hasOwn(HEAVY_ID_SET, bodyId)) {
    return null;
  }
  const key = String(token ?? "heavy");
  const uLoad = customerHashUnit(key + ":9h:load");
  const uColor = customerHashUnit(key + ":9h:loadColor");
  const uColor2 = customerHashUnit(key + ":9h:loadColor2");
  const uAmount = customerHashUnit(key + ":9h:loadAmount");
  const uPattern = customerHashUnit(key + ":9h:loadPattern");

  if (bodyId === "dump_truck") {
    // 35% empty, 40% sand, 25% gravel
    if (uAmount < 0.35) {
      return Object.freeze({
        kind: "empty",
        amount: 0,
        primaryColor: 0x4b535b,
        secondaryColor: 0x394047,
        pattern: 0,
        seed: uLoad,
      });
    }
    if (uAmount < 0.75) {
      return Object.freeze({
        kind: "sand",
        amount: 1,
        primaryColor: pickFrom(SAND_TONES, uColor),
        secondaryColor: 0xbba474,
        pattern: uPattern < 0.5 ? 0 : 1,
        seed: uLoad,
      });
    }
    return Object.freeze({
      kind: "gravel",
      amount: 2,
      primaryColor: pickFrom(GRAVEL_TONES, uColor),
      secondaryColor: 0x555c62,
      pattern: uPattern < 0.5 ? 0 : 1,
      seed: uLoad,
    });
  }

  if (bodyId === "concrete_mixer") {
    const drumBase = uColor < 0.55 ? 0xebe7dc : 0xd9dfe3;
    const stripe = pickFrom(MIXER_STRIPE_COLORS, uColor2);
    return Object.freeze({
      kind: "mixer",
      amount: 1,
      primaryColor: drumBase,
      secondaryColor: stripe,
      pattern: Math.min(2, Math.floor(uPattern * 3)),
      seed: uLoad,
    });
  }

  if (bodyId === "container_truck") {
    const primary = pickFrom(CONTAINER_COLORS, uColor);
    const secondary = pickContrastingAccent(primary, CONTAINER_ACCENTS, uColor2);
    return Object.freeze({
      kind: "container",
      amount: 1,
      primaryColor: primary,
      secondaryColor: secondary,
      pattern: Math.min(3, Math.floor(uPattern * 4)),
      seed: uLoad,
    });
  }

  if (bodyId === "log_truck") {
    // 30% light (1), 35% medium (2), 35% full (3)
    const amount = uAmount < 0.3 ? 1 : uAmount < 0.65 ? 2 : 3;
    return Object.freeze({
      kind: "logs",
      amount,
      primaryColor: pickFrom(BARK_TONES, uColor),
      secondaryColor: pickFrom(WOOD_END_TONES, uColor2),
      pattern: 0,
      seed: uLoad,
    });
  }

  if (bodyId === "car_carrier") {
    // 45% two cars, 55% three cars (all safely inside 7.30m x 2.44m x 3.55m)
    const amount = uAmount < 0.45 ? 2 : 3;
    const n = CARRIER_CAR_COLORS.length;
    const i0 = Math.min(n - 1, Math.floor(uColor * n));
    const step1 = 1 + Math.floor(uColor2 * (n - 1));
    const i1 = (i0 + step1) % n;
    const step2 = 1 + Math.floor(uLoad * (n - 2));
    let i2 = (i1 + step2) % n;
    if (i2 === i0) i2 = (i2 + 1) % n;
    return Object.freeze({
      kind: "cars",
      amount,
      primaryColor: CARRIER_CAR_COLORS[i0],
      secondaryColor: CARRIER_CAR_COLORS[i1],
      tertiaryColor: CARRIER_CAR_COLORS[i2],
      pattern: Math.min(3, Math.floor(uPattern * 4)),
      seed: uLoad,
    });
  }

  if (bodyId === "tractor_unit") {
    return Object.freeze({
      kind: "tractor",
      amount: 0,
      primaryColor: 0x363f47,
      secondaryColor: 0xb2bfc5,
      pattern: 0,
      seed: uLoad,
    });
  }

  // box_truck
  const boxPrimary = pickFrom(BOX_TRUCK_COLORS, uColor);
  const boxStripe = pickContrastingAccent(boxPrimary, BOX_TRUCK_ACCENTS, uColor2);
  return Object.freeze({
    kind: "box",
    amount: 1,
    primaryColor: boxPrimary,
    secondaryColor: boxStripe,
    pattern: Math.min(2, Math.floor(uPattern * 3)),
    seed: uLoad,
  });
}

// FPS-independent simulation-time drum rotation (freezes when paused, reduced motion, or LOD 0).
export function mixerDrumAngle(simTime, seed = 0, reduced = false, lod = 2) {
  const baseAngle = (Number.isFinite(seed) ? seed : 0) * TWO_PI;
  if (reduced || lod === 0) return baseAngle;
  const t = Number.isFinite(simTime) ? simTime : 0;
  return baseAngle + (t / MIXER_PERIOD_SEC) * TWO_PI;
}
