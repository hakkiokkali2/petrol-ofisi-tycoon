import { blendHex, getVehicleClassSpec } from "./vehicleDynamics.js";
import { getBodyVariant } from "./bodyVariants.js";

// paint, length, roof height, body family
export const models = {
  sedan: [0x357ac5, 4.24, 1.67, "saloon"],
  suv: [0x558265, 4.48, 1.94, "wagon"],
  taxi: [0xffbc18, 4.24, 1.68, "taxi"],
  van: [0xf4efe0, 4.66, 2.28, "van"],
  camper: [0xc8884d, 4.84, 2.44, "camper"],
  beetle: [0x83b6b6, 3.86, 1.77, "round"],
  supercar: [0xa93530, 4.3, 1.36, "sport"],
  rally: [0xe46935, 4.1, 1.6, "sport"],
  limousine: [0x353443, 5.25, 1.64, "saloon"],
  tir: [0x3b7480, 7.2, 2.85, "cargo"],
  ev_sedan: [0x62a6ac, 4.21, 1.58, "sport"],
  ev_suv: [0xaccaba, 4.58, 1.9, "wagon"],
  supply_truck: [0xcf8339, 5.2, 2.42, "cargo"],
  motorcycle: [0xc34939, 2.26, 1.12, "bike"],
  classic_club: [0x924137, 4.48, 1.64, "round"],
  helicopter: [0xf1aa3c, 5, 2, "air"],
  bus: [0x398094, 5.36, 2.53, "bus"],
  minibus: [0xe0e9ed, 4.93, 2.23, "bus"],
  police: [0xfaf9ed, 4.25, 1.72, "police"],
  ambulance: [0xfff6e5, 4.88, 2.36, "medical"],
  courier: [0xdb8037, 4.35, 2.14, "van"],
  influencer: [0xb87896, 4.12, 1.46, "sport"],
  vip: [0x9c282d, 4.28, 1.36, "sport"],
  ev: [0x8fc4bb, 4.2, 1.6, "sport"],
  truck: [0xa5654b, 5.02, 2.51, "cargo"],
};

export function vehiclePose(car, x, z, yaw, modelId) {
  const dx = x - (car.x ?? x);
  const dz = z - (car.z ?? z);
  const dist = Math.hypot(dx, dz);
  if (dist < 8 && dist > 1e-6) {
    const radius = modelId ? getVehicleClassSpec(modelId).wheelRadius : 0.35;
    const signed =
      yaw === undefined ? dist : dx * Math.sin(yaw) + dz * Math.cos(yaw);
    car.roll = (car.roll || 0) + signed / radius;
  }
  car.x = x;
  car.z = z;
}

const ink = 0x202b34,
  metal = 0xb2bfc5,
  glass = 0x314e61,
  darkGlass = 0x1e2e3b,
  claddingDark = 0x2a2f35,
  cabrioTub = 0x262b31,
  cabrioDash = 0x2c3138,
  cabrioSeat = 0x7b5b43,
  cabrioHeadrest = 0x624734,
  white = 0xfff6dc,
  headlightGlow = 0xfffbe6,
  tailIdle = 0xcf3024,
  tailBrake = 0xff3b24,
  signalAmber = 0xffaa1a,
  reverseWhite = 0xf4f9ff,
  evGlow = 0x34d399,
  dryDustBody = 0x8d806c,
  wetGrimeBody = 0x4b4742,
  dryDustTire = 0x62594d,
  wetGrimeTire = 0x3a3734,
  dryDustHub = 0x7c7365,
  wetGrimeHub = 0x625e58;
const clampTilt = (v, lim) => Math.max(-lim, Math.min(lim, v || 0));
const PAIR_SIDES = Object.freeze([-1, 1]);
const BIKE_WHEEL_SIDES = Object.freeze([0]);
const LONG_TYPES = new Set(["wagon", "bus", "camper", "van", "medical", "cargo"]);
const DEFAULT_AXLES = Object.freeze([4.24 * 0.32, -4.24 * 0.32]);
const MODEL_AXLES = Object.create(null);
for (const [mid, entry] of Object.entries(models)) {
  const len = entry[1];
  const sp = getVehicleClassSpec(mid);
  MODEL_AXLES[mid] = sp.multiRearAxle
    ? Object.freeze([len * 0.34, -len * 0.13, -len * 0.36])
    : Object.freeze([len * 0.32, -len * 0.32]);
}

export function vehicle(k, id, x, z, yaw, roll, detail = true, y = 0.06, fx = null) {
  const [defaultPaint, baseL, baseH, type] =
    typeof id === "string" && Object.hasOwn(models, id)
      ? models[id]
      : models.sedan;
  const body =
    type !== "air" && type !== "bike" ? getBodyVariant(fx?.bodyId) : null;
  const l = body ? body.length : baseL;
  const w = body ? body.width : 1.89;
  const h = body ? body.height : baseH;
  const halfW = w * 0.5;
  const c =
    fx &&
    Number.isInteger(fx.paint) &&
    fx.paint >= 0 &&
    fx.paint <= 0xffffff
      ? fx.paint
      : defaultPaint;
  const { box: b, soft: r, tube: t, ball } = k;
  if (type === "air") {
    k.at(x, z, yaw, y);
    r(0, 1.18, 0, 2, 1.85, 3.92, c);
    r(0, 1.37, 0.86, 2.03, 1.34, 2.38, glass);
    b(0, 1.36, -2.95, 0.41, 0.48, 4, c, 0.12);
    b(0, 1.89, -4.67, 0.18, 1.75, 0.65, c);
    t(0, 2.27, 0, 0.21, 0.77, 0.21, ink);
    for (let si = 0; si < 2; si++) {
      const s = PAIR_SIDES[si];
      b(s * 0.87, 0.1, 0, 0.14, 0.13, 3.44, ink);
      b(s * 0.74, 0.39, 0, 0.14, 0.69, 0.15, metal, 0, 0, s * 0.34);
      b(0, 2.64, 0, 8.7, 0.07, 0.19, ink, 0, roll + s * 0.785);
    }
    return;
  }

  const spec = getVehicleClassSpec(id);
  const bike = type === "bike",
    long = LONG_TYPES.has(type),
    a = l / 2;
  // 3-tier LOD: 2 = close, 1 = mid, 0 = distant / battery (backward-compatible with detail boolean)
  const lod = fx?.lod !== undefined ? fx.lod : detail ? 2 : 0;
  const reduced = Boolean(fx?.reduced);
  const braking = Boolean(fx?.braking);
  const reversing = Boolean(fx?.reversing);
  const night = Boolean(fx?.night);
  const raining = Boolean(fx?.raining);
  const signal = !reduced && fx?.blinkOn ? fx?.signal || 0 : 0;
  const suspScale = lod === 2 ? 1 : lod === 1 ? 0.65 : 0;
  const pitch = reduced ? 0 : clampTilt(fx?.pitch, spec.maxPitchRad) * suspScale;
  const rollTilt = reduced ? 0 : clampTilt(fx?.rollTilt, spec.maxRollRad) * suspScale;
  const heave = reduced ? 0 : clampTilt(fx?.heave, spec.maxHeave) * suspScale;
  const steer =
    reduced || lod === 0 ? 0 : clampTilt(fx?.steer, spec.maxSteerRad);
  const shadowWorldY = fx?.shadowY ?? 0.095;

  // Zero-extra-part dirt color blending on lower chassis, tires & hubs (keeps roof & cabin clean!)
  const dirt = Math.max(0, Math.min(1, fx?.dirt || 0));
  const cleanShine = Math.max(0, Math.min(1, fx?.cleanShine || 0));
  const grimeBody = raining ? wetGrimeBody : dryDustBody;
  const grimeTire = raining ? wetGrimeTire : dryDustTire;
  const grimeHub = raining ? wetGrimeHub : dryDustHub;
  const roofColor =
    cleanShine > 0.08 ? blendHex(c, 0xffffff, cleanShine * 0.08) : c;
  const lowerBodyColor =
    dirt > 0.04 ? blendHex(roofColor, grimeBody, dirt * 0.36) : roofColor;
  const tireColor =
    cleanShine > 0.12 && dirt < 0.05
      ? 0x1a232b
      : dirt > 0.05
        ? blendHex(ink, grimeTire, dirt * 0.56)
        : ink;
  const hubColor =
    cleanShine > 0.12 && dirt < 0.05
      ? 0xcbd7de
      : dirt > 0.05
        ? blendHex(metal, grimeHub, dirt * 0.52)
        : metal;

  // 1. Ground contact shadow is ALWAYS decoupled from lift & suspension (world y = 0.095).
  k.at(x, z, yaw, 0);
  t(
    0.06,
    shadowWorldY,
    0.03,
    bike ? 0.85 : body ? w + 0.28 : 2.2,
    0.018,
    l,
    0x565956,
  );

  // 2. Wheels: planted firmly on ground contact height y + wheelRadius (zero sinking/floating),
  //    class-scaled radii, multi-axle support for TIR, and steered front axle on close/mid LOD.
  const wheelR = body ? body.wheelRadius : spec.wheelRadius;
  const wheelD = wheelR * 2;
  const wheelW = body ? body.wheelWidth : spec.wheelWidth;
  const wheelInset = body ? body.wheelInset : spec.wheelInset;
  const wheelSides = bike ? BIKE_WHEEL_SIDES : PAIR_SIDES;
  const axles = body ? body.axles : MODEL_AXLES[id] ?? DEFAULT_AXLES;
  const showSpoke = lod >= 1 || bike;
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);

  // Non-steered rear axles (and unsteered front axle when steer ≈ 0)
  k.at(x, z, yaw, y);
  for (let ai = 0; ai < axles.length; ai++) {
    const zPos = axles[ai];
    const isSteeredFront = ai === 0 && Math.abs(steer) >= 0.005;
    if (isSteeredFront) continue;
    for (const s of wheelSides) {
      const wx = s * wheelInset;
      t(wx, wheelR, zPos, wheelD, wheelW, wheelD, tireColor, 0, 0, Math.PI / 2);
      if (showSpoke) {
        const outSign = bike ? 1 : s;
        t(
          wx + outSign * (wheelW * 0.52),
          wheelR,
          zPos,
          wheelD * 0.58,
          0.032,
          wheelD * 0.58,
          hubColor,
          0,
          0,
          Math.PI / 2,
        );
        b(
          wx + outSign * (wheelW * 0.57),
          wheelR,
          zPos,
          0.022,
          wheelD * 0.48,
          0.082,
          ink,
          roll,
        );
      }
    }
  }
  // Steered front axle: each front wheel pivots cleanly around its own hub center
  if (Math.abs(steer) >= 0.005) {
    const zPos = axles[0];
    for (const s of wheelSides) {
      const lx = s * wheelInset;
      const wx = x + lx * cosY + zPos * sinY;
      const wz = z - lx * sinY + zPos * cosY;
      k.at(wx, wz, yaw + steer, y);
      t(0, wheelR, 0, wheelD, wheelW, wheelD, tireColor, 0, 0, Math.PI / 2);
      if (showSpoke) {
        const outSign = bike ? 1 : s;
        t(
          outSign * (wheelW * 0.52),
          wheelR,
          0,
          wheelD * 0.58,
          0.032,
          wheelD * 0.58,
          hubColor,
          0,
          0,
          Math.PI / 2,
        );
        b(
          outSign * (wheelW * 0.57),
          wheelR,
          0,
          0.022,
          wheelD * 0.48,
          0.082,
          ink,
          roll,
        );
      }
    }
  }

  // 3. Vehicle body with realistic weight-transfer pitch/roll/heave & smart lighting/details.
  k.at(x, z, yaw, y + heave, pitch, rollTilt);
  if (bike) {
    r(0, 0.74, 0, 0.56, 0.56, 1.55, lowerBodyColor);
    b(0, 1, 0.75, 0.88, 0.09, 0.1, metal, 0, steer * 0.65, 0);
    b(0, 1.3, -0.16, 0.55, 0.76, 0.37, ink, 0.25);
    ball(0, 1.85, 0.02, 0.56, 0.55, 0.56, roofColor);
    b(0, 1.84, 0.25, 0.46, 0.21, 0.16, glass);
    for (let si = 0; si < 2; si++) {
      const s = PAIR_SIDES[si];
      b(s * 0.28, 1.28, 0.32, 0.15, 0.16, 0.93, ink, 0.45);
    }
    if (braking) b(0, 0.86, -0.82, 0.24, 0.12, 0.07, tailBrake);
    if (signal !== 0 && lod >= 1)
      b(signal * 0.32, 0.9, 0.65, 0.12, 0.1, 0.1, signalAmber);
  } else if (body) {
    // 9H.2A — 10 distinct low-poly passenger silhouettes (each <= 3 soft parts, distinct across LOD 0/1/2).
    const bid = body.id;
    let lightY = 0.84;
    let lightW = Math.min(0.4, w * 0.21);
    let lightH = 0.15;
    let customLights = false;
    let customGrille = false;

    if (bid === "hatchback") {
      r(0, 0.72, 0, w, 0.76, l, lowerBodyColor);
      r(0, 1.31, -0.34, 1.66, 0.56, 2.24, glass);
      r(0, 1.61, -0.38, 1.58, 0.12, 1.98, roofColor);
      b(0, 1.62, -1.42, 1.56, 0.08, 0.2, roofColor);
      b(0, 0.92, -1.87, 1.72, 0.44, 0.12, lowerBodyColor);
      if (lod >= 1) {
        for (let si = 0; si < 2; si++) {
          const s = PAIR_SIDES[si];
          b(s * 0.81, 1.32, -1.28, 0.1, 0.52, 0.34, roofColor);
        }
        b(0, 0.42, 1.9, 1.66, 0.14, 0.08, ink);
      }
    } else if (bid === "station_wagon") {
      r(0, 0.72, 0, w, 0.76, l, lowerBodyColor);
      r(0, 1.34, -0.44, 1.7, 0.58, 2.98, glass);
      r(0, 1.65, -0.48, 1.62, 0.12, 2.74, roofColor);
      b(0, 0.92, -2.22, 1.76, 0.46, 0.12, lowerBodyColor);
      if (lod >= 1) {
        for (let si = 0; si < 2; si++) {
          const s = PAIR_SIDES[si];
          b(s * 0.72, 1.74, -0.48, 0.06, 0.06, 2.38, metal);
          b(s * 0.84, 1.34, -0.92, 0.08, 0.54, 0.11, ink);
          b(s * 0.84, 1.34, -1.84, 0.09, 0.54, 0.18, roofColor);
        }
      }
    } else if (bid === "city_compact") {
      lightY = 0.8;
      r(0, 0.68, -0.02, w, 0.72, l, lowerBodyColor);
      r(0, 1.32, -0.04, 1.58, 0.66, 2.18, glass);
      r(0, 1.67, -0.1, 1.48, 0.13, 1.84, roofColor);
      if (lod >= 1) {
        b(0, 0.42, 1.7, 1.54, 0.18, 0.1, ink);
        b(0, 0.42, -1.7, 1.54, 0.18, 0.1, ink);
        for (let si = 0; si < 2; si++) {
          const s = PAIR_SIDES[si];
          b(s * 0.77, 1.32, -1.04, 0.1, 0.58, 0.24, roofColor);
        }
      }
    } else if (bid === "coupe") {
      lightY = 0.78;
      lightH = 0.12;
      r(0, 0.66, 0, w, 0.68, l, lowerBodyColor);
      r(0, 1.18, -0.34, 1.64, 0.44, 1.92, glass);
      r(0, 1.42, -0.38, 1.52, 0.1, 1.38, roofColor);
      b(0, 1.18, -1.36, 1.56, 0.14, 0.68, roofColor, -0.44);
      if (lod >= 1) {
        b(0, 0.99, 1.02, 1.34, 0.08, 1.36, lowerBodyColor);
        b(0, 1.04, -2.02, 1.68, 0.08, 0.2, ink);
      }
    } else if (bid === "cabrio") {
      lightY = 0.76;
      lightH = 0.12;
      r(0, 0.64, 0, w, 0.66, l, lowerBodyColor);
      r(0, 0.99, -1.36, 1.78, 0.2, 1.24, roofColor);
      // Open-top cabin: raked windshield frame, dark interior tub, dashboard, two visible seats
      b(0, 1.15, 0.62, 1.64, 0.44, 0.08, glass, -0.48);
      b(0, 1.34, 0.52, 1.66, 0.07, 0.09, metal);
      for (let si = 0; si < 2; si++) {
        const s = PAIR_SIDES[si];
        b(s * 0.81, 1.15, 0.61, 0.07, 0.44, 0.09, roofColor, -0.48);
        b(s * 0.38, 1.06, -0.34, 0.46, 0.44, 0.16, cabrioSeat, -0.16);
        b(s * 0.38, 1.32, -0.38, 0.28, 0.14, 0.12, cabrioHeadrest);
      }
      b(0, 0.91, -0.18, 1.54, 0.12, 1.34, cabrioTub);
      b(0, 0.98, 0.44, 1.5, 0.2, 0.26, cabrioDash);
      if (lod >= 1) {
        t(0.38, 1.06, 0.3, 0.26, 0.05, 0.26, ink, 0.85);
        for (let si = 0; si < 2; si++) {
          const s = PAIR_SIDES[si];
          t(s * 0.38, 1.24, -0.62, 0.3, 0.06, 0.22, metal, Math.PI / 2);
        }
      }
    } else if (bid === "retro_sedan") {
      customGrille = true;
      customLights = true;
      // 1990s crisp boxy 3-box silhouette (0 soft parts!)
      b(0, 0.72, 0, w, 0.68, 4.24, lowerBodyColor);
      b(0, 0.48, 2.13, w + 0.03, 0.24, 0.18, ink);
      b(0, 0.48, -2.13, w + 0.03, 0.24, 0.18, ink);
      b(0, 0.64, 0, w + 0.02, 0.09, 3.6, ink);
      b(0, 1.32, -0.1, 1.66, 0.54, 2.14, glass);
      b(0, 1.62, -0.12, 1.62, 0.1, 1.98, roofColor);
      b(0, 0.84, 2.13, 0.74, 0.2, 0.06, ink);
      const frontColRetro = night ? headlightGlow : white;
      const rearColRetro = braking ? tailBrake : tailIdle;
      for (let si = 0; si < 2; si++) {
        const s = PAIR_SIDES[si];
        b(s * 0.62, 0.84, 2.13, 0.48, 0.2, 0.06, frontColRetro);
        b(s * 0.6, 0.84, -2.13, 0.54, 0.2, 0.06, rearColRetro);
        if (lod >= 1) {
          b(s * 0.81, 1.32, -1.12, 0.09, 0.52, 0.14, roofColor);
        }
      }
    } else if (bid === "luxury_sedan") {
      customGrille = true;
      customLights = true;
      r(0, 0.7, 0, w, 0.74, l, lowerBodyColor);
      r(0, 1.3, -0.22, 1.66, 0.52, 2.48, darkGlass);
      r(0, 1.58, -0.24, 1.56, 0.11, 2.14, roofColor);
      b(0, 0.72, a, 1.02, 0.34, 0.06, metal);
      b(0, 0.72, a + 0.02, 0.9, 0.26, 0.04, ink);
      const frontColLux = night ? headlightGlow : white;
      const rearColLux = braking ? tailBrake : tailIdle;
      for (let si = 0; si < 2; si++) {
        const s = PAIR_SIDES[si];
        b(s * 0.68, 0.9, a - 0.01, 0.4, 0.09, 0.06, frontColLux);
        if (lod >= 1) {
          b(s * (halfW + 0.008), 1.02, -0.18, 0.024, 0.05, 2.7, metal);
          b(s * (halfW + 0.008), 0.44, 0, 0.024, 0.05, 3.24, metal);
        }
      }
      b(0, 0.88, -a + 0.01, 1.56, 0.08, 0.06, rearColLux);
    } else if (bid === "crossover") {
      lightY = 0.94;
      r(0, 0.82, 0, 1.88, 0.76, l, lowerBodyColor);
      b(0, 0.46, 0, 1.91, 0.22, 4.32, claddingDark);
      for (let ai = 0; ai < axles.length; ai++) {
        const az = axles[ai];
        for (let si = 0; si < 2; si++) {
          const s = PAIR_SIDES[si];
          b(s * 0.91, 0.56, az, 0.1, 0.34, 0.88, claddingDark);
        }
      }
      r(0, 1.44, -0.22, 1.66, 0.58, 2.48, glass);
      r(0, 1.77, -0.28, 1.56, 0.13, 2.12, roofColor);
      if (lod >= 1) {
        b(0, 0.36, 2.15, 0.96, 0.12, 0.06, metal);
        b(0, 0.36, -2.15, 0.96, 0.12, 0.06, metal);
        for (let si = 0; si < 2; si++) {
          const s = PAIR_SIDES[si];
          b(s * 0.68, 1.85, -0.28, 0.06, 0.05, 1.85, ink);
        }
      }
    } else if (bid === "family_mpv") {
      lightY = 0.86;
      r(0, 0.78, -0.04, w, 0.82, 4.42, lowerBodyColor);
      b(0, 0.92, 1.82, 1.82, 0.36, 0.82, lowerBodyColor, 0.24);
      r(0, 1.5, -0.24, 1.76, 0.74, 3.24, glass);
      r(0, 1.91, -0.32, 1.68, 0.14, 2.94, roofColor);
      b(0, 1.0, -2.21, 1.82, 0.54, 0.12, lowerBodyColor);
      if (lod >= 1) {
        for (let si = 0; si < 2; si++) {
          const s = PAIR_SIDES[si];
          b(s * 0.88, 1.5, 0.36, 0.06, 0.68, 0.09, ink);
          b(s * 0.88, 1.5, -0.64, 0.06, 0.68, 0.09, ink);
        }
      }
    } else if (bid === "microcar") {
      lightY = 0.78;
      lightW = 0.26;
      lightH = 0.18;
      r(0, 0.62, 0, w, 0.66, l, lowerBodyColor);
      r(0, 1.24, -0.06, 1.44, 0.62, 1.76, glass);
      r(0, 1.56, -0.1, 1.34, 0.11, 1.46, roofColor);
      if (lod >= 1) {
        for (let si = 0; si < 2; si++) {
          const s = PAIR_SIDES[si];
          b(s * 0.69, 1.24, -0.86, 0.09, 0.54, 0.18, roofColor);
        }
      }
    }

    // Shared proportional grime sill, grille, plates, mirrors, lights, signals, fuel cap & hinged door
    if (lod === 2 && dirt > 0.25) {
      const sillCol = blendHex(lowerBodyColor, grimeBody, 0.52);
      b(0, 0.4, 0, w + 0.02, 0.14, l * 0.74, sillCol);
    }
    if (!customGrille) {
      b(0, lightY - 0.22, a, Math.min(0.9, w * 0.46), 0.2, 0.05, ink);
    }
    if (lod === 2) {
      b(0, 0.61, -a - 0.035, 0.47, 0.12, 0.035, white);
      b(-0.2, 0.61, -a - 0.055, 0.06, 0.12, 0.012, 0x25588a);
      const mirrorZ = bid === "microcar" ? 0.42 : bid === "city_compact" ? 0.6 : 0.74;
      const mirrorY = bid === "cabrio" || bid === "coupe" ? 1.04 : 1.12;
      for (let si = 0; si < 2; si++) {
        const side = PAIR_SIDES[si];
        b(side * (halfW + 0.012), lightY + 0.12, 0.12, 0.032, 0.048, 0.2, metal);
        b(side * (halfW + 0.028), mirrorY, mirrorZ - 0.055, 0.088, 0.072, 0.02, 0xa4bdc9);
        b(side * (halfW + 0.015), mirrorY, mirrorZ, 0.12, 0.1, 0.16, roofColor);
      }
    }
    if (!customLights) {
      const frontCol = night ? headlightGlow : white;
      const rearCol = braking ? tailBrake : tailIdle;
      const lx = halfW * 0.67;
      for (let si = 0; si < 2; si++) {
        const s = PAIR_SIDES[si];
        b(lx * s, lightY, a, lightW, lightH, 0.06, frontCol);
        b(lx * s, lightY, -a, lightW, lightH + 0.01, 0.06, rearCol);
      }
    }
    if (braking && lod >= 1 && bid !== "cabrio") {
      b(0, Math.min(h - 0.1, 1.38), -a + 0.04, Math.min(0.6, w * 0.32), 0.08, 0.07, tailBrake);
    }
    if (reversing && lod >= 1) {
      b(0, 0.62, -a - 0.01, 0.38, 0.09, 0.05, reverseWhite);
    }
    if (signal !== 0) {
      const side = signal > 0 ? 1 : -1;
      const sx = halfW * 0.88;
      b(sx * side, lightY - 0.02, a - 0.02, 0.15, 0.13, 0.09, signalAmber);
      if (lod >= 1) {
        b(sx * side, lightY - 0.02, -a + 0.02, 0.15, 0.13, 0.09, signalAmber);
      }
    }
    const capOpen = !reduced && spec.hasFuelCap ? fx?.fuelCapOpen || 0 : 0;
    if (lod === 2 && capOpen > 0.05) {
      const capSide = fx?.fuelCapSide >= 0 ? 1 : -1;
      const capAngle = capOpen * 1.1;
      const flapLen = 0.2;
      const hx = capSide * (halfW + 0.005);
      const hz = -l * 0.27;
      b(
        hx + capSide * (flapLen * 0.5) * Math.sin(capAngle),
        lightY,
        hz - (flapLen * 0.5) * Math.cos(capAngle),
        0.032,
        0.16,
        flapLen,
        lowerBodyColor,
        0,
        -capSide * capAngle,
        0,
      );
    }
    const doorOpen = !reduced && spec.hasDoor ? fx?.doorOpen || 0 : 0;
    const doorMaxAngle = fx?.doorMaxAngle !== undefined ? fx.doorMaxAngle : 0.58;
    const doorAngle = Math.min(1, doorOpen) * doorMaxAngle;
    if (lod === 2 && doorOpen > 0.05 && doorAngle >= 0.04) {
      const doorSide = fx?.doorSide >= 0 ? 1 : -1;
      const doorLen = Math.min(0.8, l * 0.24);
      const hx = doorSide * (halfW - 0.005);
      const hz = bid === "coupe" || bid === "cabrio" ? 0.42 : l * 0.12;
      const doorY = bid === "cabrio" || bid === "coupe" ? 0.7 : 0.76;
      const doorH = bid === "cabrio" ? 0.48 : 0.54;
      b(
        hx + doorSide * (doorLen * 0.5) * Math.sin(doorAngle),
        doorY,
        hz - (doorLen * 0.5) * Math.cos(doorAngle),
        0.055,
        doorH,
        doorLen,
        lowerBodyColor,
        0,
        -doorSide * doorAngle,
        0,
      );
    }
  } else {
    r(0, 0.73, 0, 1.89, 0.81, l, lowerBodyColor);
    const len = long ? l - 0.41 : l * 0.65;
    r(0, 1.06 + (h - 1.06) / 2, -0.09, 1.72, h - 1, len, glass);
    r(0, h, -0.15, 1.63, 0.13, len - 0.34, roofColor);
    if (type === "round")
      ball(0, 1.32, 0, 1.8, h - 1 + 0.22, len + 0.13, glass);
    if (type === "cargo" || type === "van" || type === "medical")
      r(
        0,
        h * 0.59,
        -0.85,
        1.91,
        h * 0.85,
        l - 1.64,
        type === "cargo"
          ? blendHex(0xe4dece, grimeBody, dirt * 0.26)
          : lowerBodyColor,
      );
    if (type === "bus" || type === "camper")
      for (let j = -2; j <= 2; j++)
        b(0, (1.08 + h) / 2, j * 0.71, 1.76, h - 1, 0.09, roofColor);
    if (type === "camper") b(0, h + 0.14, -0.58, 1.4, 0.24, 1.85, white);
    if (type === "sport") b(0, 1.19, -a + 0.22, 1.72, 0.1, 0.29, ink);
    if (type === "taxi") b(0, h + 0.17, 0, 0.74, 0.27, 0.31, white);
    if (type === "police" || type === "medical") {
      for (let si = 0; si < 2; si++) {
        const s = PAIR_SIDES[si];
        b(
          s * 0.34,
          h + 0.14,
          0.45,
          0.67,
          0.22,
          0.28,
          s < 0 ? 0xd73e38 : 0x3876ca,
        );
      }
      b(
        0,
        0.93,
        0,
        1.93,
        0.23,
        l * 0.95,
        type === "police" ? 0x275583 : 0xd74534,
      );
    }

    // Subtle close-camera lower-sill / bumper road grime band (ONLY when visibly dirty, +1 box)
    if (lod === 2 && dirt > 0.25) {
      const sillCol = blendHex(lowerBodyColor, grimeBody, 0.52);
      b(0, 0.42, 0, 1.91, 0.16, l * 0.76, sillCol);
    }

    b(0, 0.61, a, 0.93, 0.23, 0.05, ink);
    if (lod === 2) {
      b(0, 0.63, -a - 0.035, 0.49, 0.13, 0.035, white);
      b(-0.21, 0.63, -a - 0.055, 0.065, 0.13, 0.012, 0x25588a);
      for (const side of PAIR_SIDES) {
        b(side * 0.967, 1.015, 0.22, 0.045, 0.055, 0.23, metal);
        b(side * 1.005, 1.14, 0.755, 0.15, 0.092, 0.022, 0xa4bdc9);
      }
    }
    const frontCol = night ? headlightGlow : white;
    const rearCol = braking ? tailBrake : tailIdle;
    for (let si = 0; si < 2; si++) {
      const s = PAIR_SIDES[si];
      b(0.64 * s, 0.87, a, 0.41, 0.16, 0.06, frontCol);
      b(0.65 * s, 0.86, -a, 0.4, 0.18, 0.06, rearCol);
      if (lod === 2) {
        b(0.94 * s, 0.88, -0.76, 0.04, 0.24, 0.26, metal);
        b(0.87 * s, (h + 1.06) / 2, 0, 0.08, h - 1, 0.1, ink);
        b(0.97 * s, 1.14, 0.87, 0.23, 0.14, 0.21, roofColor);
      }
    }
    // Conditional high-mount center brake strip (0 extra parts when not braking!)
    if (braking && lod >= 1) {
      b(0, Math.min(h - 0.1, 1.38), -a + 0.04, 0.62, 0.08, 0.07, tailBrake);
    }
    // Conditional reverse white light (0 extra parts when moving forward or stopped)
    if (reversing && lod >= 1) {
      b(0, 0.66, -a - 0.01, 0.42, 0.1, 0.05, reverseWhite);
    }
    // Conditional amber turn signals (0 extra parts when off; 1-2 boxes when blinking!)
    if (signal !== 0) {
      const side = signal > 0 ? 1 : -1;
      b(0.86 * side, 0.85, a - 0.02, 0.16, 0.14, 0.09, signalAmber);
      if (lod >= 1) {
        b(0.86 * side, 0.85, -a + 0.02, 0.16, 0.14, 0.09, signalAmber);
      }
    }
    // Conditional hinged fuel cap flap during active fuel fill (non-EV, close camera only, +1 box)
    const capOpen = !reduced && spec.hasFuelCap ? fx?.fuelCapOpen || 0 : 0;
    if (lod === 2 && capOpen > 0.05) {
      const capSide = fx?.fuelCapSide >= 0 ? 1 : -1;
      const capAngle = capOpen * 1.1;
      const flapLen = 0.22;
      const hx = capSide * 0.95;
      const hz = -l * 0.27;
      b(
        hx + capSide * (flapLen * 0.5) * Math.sin(capAngle),
        0.88,
        hz - (flapLen * 0.5) * Math.cos(capAngle),
        0.032,
        0.18,
        flapLen,
        lowerBodyColor,
        0,
        -capSide * capAngle,
        0,
      );
    }
    // Subtle EV charging port status indicator during active EV charging (never fuel cap!)
    if (lod >= 1 && fx?.evCharging) {
      b(0.955, 0.86, -l * 0.26, 0.04, 0.15, 0.18, evGlow);
    }
    // Conditional hinged driver door when parked pedestrian enters/exits (close camera only, +1 box)
    const doorOpen = !reduced && spec.hasDoor ? fx?.doorOpen || 0 : 0;
    const doorMaxAngle = fx?.doorMaxAngle !== undefined ? fx.doorMaxAngle : 0.58;
    const doorAngle = Math.min(1, doorOpen) * doorMaxAngle;
    if (lod === 2 && doorOpen > 0.05 && doorAngle >= 0.04) {
      const doorSide = fx?.doorSide >= 0 ? 1 : -1;
      const doorLen = 0.8;
      const hx = doorSide * 0.94;
      const hz = 0.52;
      b(
        hx + doorSide * (doorLen * 0.5) * Math.sin(doorAngle),
        0.77,
        hz - (doorLen * 0.5) * Math.cos(doorAngle),
        0.055,
        0.58,
        doorLen,
        lowerBodyColor,
        0,
        -doorSide * doorAngle,
        0,
      );
    }
  }
}
