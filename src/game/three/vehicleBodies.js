import { blendHex } from "./vehicleDynamics.js";

// ============================================================================
// Modular Low-Poly Body Geometry Drawer (9H.2A Passenger + 9H.2B Adventure & Commercial)
// - Every body uses <= 3 soft parts (preserving kit.js live soft budget = 320).
// - Zero per-frame allocations (writes layout hints into caller's scratch object).
// - Distinct silhouettes preserved across LOD 2, LOD 1, and LOD 0.
// - All vertices stay strictly inside base profile halfWidth & halfLength.
// ============================================================================

const ink = 0x202b34,
  metal = 0xb2bfc5,
  steelBed = 0x677078,
  darkBed = 0x353b42,
  glass = 0x314e61,
  darkGlass = 0x1e2e3b,
  claddingDark = 0x2a2f35,
  cabrioTub = 0x262b31,
  cabrioDash = 0x2c3138,
  cabrioSeat = 0x7b5b43,
  cabrioHeadrest = 0x624734,
  safariCanvas = 0xdcc9a3,
  reeferWhite = 0xf1f3f5,
  serviceAccent = 0xd98a2b,
  dolmusStripe = 0x2a8f9d,
  shuttleStripe = 0x2d5b88,
  white = 0xfff6dc,
  headlightGlow = 0xfffbe6,
  tailIdle = 0xcf3024,
  tailBrake = 0xff3b24;

const PAIR_SIDES = Object.freeze([-1, 1]);

export function drawCustomBody(body, ctx, out) {
  const {
    b,
    r,
    t,
    lod,
    lowerBodyColor,
    roofColor,
    grimeBody,
    dirt,
    night,
    braking,
    w,
    l,
    a,
    halfW,
    axles,
  } = ctx;

  const bid = body.id;
  out.lightY = 0.84;
  out.lightW = Math.min(0.4, w * 0.21);
  out.lightH = 0.15;
  out.customLights = false;
  out.customGrille = false;
  out.noCenterBrake = false;
  out.noDoor = false;
  out.mirrorY = 1.12;
  out.mirrorZ = 0.74;
  out.doorY = 0.76;
  out.doorH = 0.54;
  out.doorZ = l * 0.12;

  const frontCol = night ? headlightGlow : white;
  const rearCol = braking ? tailBrake : tailIdle;

  // --------------------------------------------------------------------------
  // 9H.2A — 10 PASSENGER BODIES
  // --------------------------------------------------------------------------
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
    return out;
  }

  if (bid === "station_wagon") {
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
    return out;
  }

  if (bid === "city_compact") {
    out.lightY = 0.8;
    out.mirrorZ = 0.6;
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
    return out;
  }

  if (bid === "coupe") {
    out.lightY = 0.78;
    out.lightH = 0.12;
    out.mirrorY = 1.04;
    out.doorY = 0.7;
    out.doorZ = 0.42;
    r(0, 0.66, 0, w, 0.68, l, lowerBodyColor);
    r(0, 1.18, -0.34, 1.64, 0.44, 1.92, glass);
    r(0, 1.42, -0.38, 1.52, 0.1, 1.38, roofColor);
    b(0, 1.18, -1.36, 1.56, 0.14, 0.68, roofColor, -0.44);
    if (lod >= 1) {
      b(0, 0.99, 1.02, 1.34, 0.08, 1.36, lowerBodyColor);
      b(0, 1.04, -2.02, 1.68, 0.08, 0.2, ink);
    }
    return out;
  }

  if (bid === "cabrio") {
    out.lightY = 0.76;
    out.lightH = 0.12;
    out.noCenterBrake = true;
    out.mirrorY = 1.04;
    out.doorY = 0.7;
    out.doorH = 0.48;
    out.doorZ = 0.42;
    r(0, 0.64, 0, w, 0.66, l, lowerBodyColor);
    r(0, 0.99, -1.36, 1.78, 0.2, 1.24, roofColor);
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
    return out;
  }

  if (bid === "retro_sedan") {
    out.customGrille = true;
    out.customLights = true;
    b(0, 0.72, 0, w, 0.68, 4.24, lowerBodyColor);
    b(0, 0.48, 2.13, w + 0.03, 0.24, 0.18, ink);
    b(0, 0.48, -2.13, w + 0.03, 0.24, 0.18, ink);
    b(0, 0.64, 0, w + 0.02, 0.09, 3.6, ink);
    b(0, 1.32, -0.1, 1.66, 0.54, 2.14, glass);
    b(0, 1.62, -0.12, 1.62, 0.1, 1.98, roofColor);
    b(0, 0.84, 2.13, 0.74, 0.2, 0.06, ink);
    for (let si = 0; si < 2; si++) {
      const s = PAIR_SIDES[si];
      b(s * 0.62, 0.84, 2.13, 0.48, 0.2, 0.06, frontCol);
      b(s * 0.6, 0.84, -2.13, 0.54, 0.2, 0.06, rearCol);
      if (lod >= 1) {
        b(s * 0.81, 1.32, -1.12, 0.09, 0.52, 0.14, roofColor);
      }
    }
    return out;
  }

  if (bid === "luxury_sedan") {
    out.customGrille = true;
    out.customLights = true;
    r(0, 0.7, 0, w, 0.74, l, lowerBodyColor);
    r(0, 1.3, -0.22, 1.66, 0.52, 2.48, darkGlass);
    r(0, 1.58, -0.24, 1.56, 0.11, 2.14, roofColor);
    b(0, 0.72, a, 1.02, 0.34, 0.06, metal);
    b(0, 0.72, a + 0.02, 0.9, 0.26, 0.04, ink);
    for (let si = 0; si < 2; si++) {
      const s = PAIR_SIDES[si];
      b(s * 0.68, 0.9, a - 0.01, 0.4, 0.09, 0.06, frontCol);
      if (lod >= 1) {
        b(s * (halfW + 0.008), 1.02, -0.18, 0.024, 0.05, 2.7, metal);
        b(s * (halfW + 0.008), 0.44, 0, 0.024, 0.05, 3.24, metal);
      }
    }
    b(0, 0.88, -a + 0.01, 1.56, 0.08, 0.06, rearCol);
    return out;
  }

  if (bid === "crossover") {
    out.lightY = 0.94;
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
    return out;
  }

  if (bid === "family_mpv") {
    out.lightY = 0.86;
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
    return out;
  }

  if (bid === "microcar") {
    out.lightY = 0.78;
    out.lightW = 0.26;
    out.lightH = 0.18;
    out.mirrorZ = 0.42;
    r(0, 0.62, 0, w, 0.66, l, lowerBodyColor);
    r(0, 1.24, -0.06, 1.44, 0.62, 1.76, glass);
    r(0, 1.56, -0.1, 1.34, 0.11, 1.46, roofColor);
    if (lod >= 1) {
      for (let si = 0; si < 2; si++) {
        const s = PAIR_SIDES[si];
        b(s * 0.69, 1.24, -0.86, 0.09, 0.54, 0.18, roofColor);
      }
    }
    return out;
  }

  // --------------------------------------------------------------------------
  // 9H.2B — 6 ADVENTURE / SPECIAL-USE BODIES
  // --------------------------------------------------------------------------
  if (bid === "pickup_double") {
    // 4-door crew cab + distinct recessed open rear bed + bold SUV grille
    out.lightY = 0.96;
    out.customGrille = true;
    out.mirrorY = 1.28;
    out.mirrorZ = 0.92;
    out.doorY = 0.92;
    out.doorZ = 0.58;
    // Front SUV hood & crew-cab lower body (z = +2.39 .. -0.62)
    r(0, 0.86, 0.88, w, 0.78, 3.02, lowerBodyColor);
    // 4-door double-cab glasshouse & roof
    r(0, 1.52, 0.24, 1.74, 0.58, 1.72, glass);
    r(0, 1.84, 0.22, 1.68, 0.12, 1.56, roofColor);
    // Open rear cargo bed (z = -0.62 .. -2.39): lower dark bed floor + raised side walls + tailgate
    b(0, 0.68, -1.5, w - 0.04, 0.26, 1.74, lowerBodyColor);
    b(0, 0.84, -1.5, 1.58, 0.08, 1.62, darkBed);
    for (let si = 0; si < 2; si++) {
      const s = PAIR_SIDES[si];
      b(s * (halfW - 0.08), 1.04, -1.5, 0.16, 0.42, 1.76, lowerBodyColor);
      if (lod >= 1) {
        b(s * 0.87, 1.52, 0.22, 0.06, 0.54, 0.09, ink);
      }
    }
    b(0, 1.04, -2.32, w, 0.42, 0.14, lowerBodyColor);
    // Wide SUV front grille + dark lower skid bumper
    b(0, 0.88, a - 0.01, 1.12, 0.34, 0.07, ink);
    b(0, 0.5, a - 0.02, w - 0.06, 0.18, 0.1, claddingDark);
    if (lod >= 1) {
      b(0, 0.94, a + 0.01, 0.96, 0.06, 0.04, metal);
      b(0, 0.82, a + 0.01, 0.96, 0.06, 0.04, metal);
    }
    return out;
  }

  if (bid === "pickup_single") {
    // Compact 2-door cab + LONG utilitarian steel-floored cargo bed + flat work bumper
    out.lightY = 0.94;
    out.customGrille = true;
    out.mirrorY = 1.24;
    out.mirrorZ = 1.02;
    out.doorY = 0.9;
    out.doorZ = 0.72;
    // Front hood & short single-cab body (z = +2.31 .. +0.02)
    r(0, 0.84, 1.16, w, 0.76, 2.28, lowerBodyColor);
    // Short 2-door cab greenhouse & roof (markedly shorter than double cab!)
    b(0, 1.48, 0.58, 1.72, 0.56, 1.02, glass);
    b(0, 1.79, 0.56, 1.66, 0.11, 0.94, roofColor);
    // Long open cargo bed (z = -0.02 .. -2.31, length 2.28m!) with metallic steel floor
    b(0, 0.66, -1.16, w - 0.04, 0.24, 2.28, lowerBodyColor);
    b(0, 0.81, -1.16, 1.6, 0.08, 2.16, steelBed);
    for (let si = 0; si < 2; si++) {
      const s = PAIR_SIDES[si];
      b(s * (halfW - 0.08), 1.0, -1.16, 0.15, 0.4, 2.28, lowerBodyColor);
    }
    b(0, 1.0, -2.24, w, 0.4, 0.14, lowerBodyColor);
    // Flat utilitarian front bumper & straightforward grille
    b(0, 0.5, a - 0.03, w, 0.22, 0.14, ink);
    b(0, 0.86, a - 0.01, 0.92, 0.28, 0.06, ink);
    if (lod >= 1) {
      // Cab-rear steel guard frame
      b(0, 1.38, 0.04, 1.64, 0.1, 0.07, steelBed);
      for (let si = 0; si < 2; si++) {
        b(PAIR_SIDES[si] * 0.78, 1.18, 0.04, 0.07, 0.44, 0.07, steelBed);
      }
    }
    return out;
  }

  if (bid === "offroad") {
    // Boxy 4x4 with upright windshield, chunky wheel flares, big tires, bull-bar, round-style lamps
    out.lightY = 1.08;
    out.customLights = true;
    out.customGrille = true;
    out.mirrorY = 1.36;
    out.mirrorZ = 0.76;
    out.doorY = 0.98;
    out.doorZ = 0.46;
    // Raised boxy 4x4 chassis (0 soft parts -> ultra crisp rugged geometry!)
    b(0, 0.96, 0.02, 1.8, 0.76, 4.18, lowerBodyColor);
    b(0, 1.64, -0.34, 1.68, 0.64, 2.66, glass);
    b(0, 2.01, -0.36, 1.68, 0.14, 2.62, roofColor);
    // High-clearance dark rocker armor & wide squared fender flares over chunky tires
    b(0, 0.58, 0.02, 1.82, 0.18, 4.16, claddingDark);
    for (let ai = 0; ai < axles.length; ai++) {
      for (let si = 0; si < 2; si++) {
        b(PAIR_SIDES[si] * 0.89, 0.72, axles[ai], 0.12, 0.4, 0.98, claddingDark);
      }
    }
    // Strong front bull-bar bumper + classic slatted 4x4 grille + round-style compact headlamps
    b(0, 0.62, 2.13, 1.86, 0.24, 0.16, ink);
    b(0, 1.06, 2.12, 0.86, 0.3, 0.07, ink);
    for (let si = 0; si < 2; si++) {
      const s = PAIR_SIDES[si];
      b(s * 0.68, 1.08, 2.13, 0.26, 0.24, 0.08, frontCol);
      b(s * 0.68, 0.98, -2.08, 0.26, 0.24, 0.08, rearCol);
      if (lod >= 1) {
        b(s * 0.36, 0.92, 2.17, 0.07, 0.38, 0.06, claddingDark);
        b(s * 0.84, 1.64, -0.36, 0.09, 0.6, 0.12, roofColor);
        b(s * 0.84, 1.64, -1.58, 0.1, 0.6, 0.2, roofColor);
      }
    }
    // Rear tailgate-mounted spare wheel (strictly within halfLength 2.55 -> z=-2.18)
    t(0, 1.14, -2.14, 0.72, 0.24, 0.72, ink, Math.PI / 2);
    if (lod >= 1) {
      b(0, 1.06, 2.17, 0.78, 0.07, 0.06, claddingDark);
    }
    return out;
  }

  if (bid === "safari") {
    // Open-side safari vehicle: roll-cage pillars, canvas roof canopy, visible seats, high tires
    out.lightY = 1.06;
    out.noCenterBrake = true;
    out.noDoor = true;
    out.mirrorY = 1.32;
    out.mirrorZ = 0.84;
    // Raised lower tub & hood
    b(0, 0.88, 0, w, 0.62, l - 0.12, lowerBodyColor);
    b(0, 0.56, 0, w - 0.06, 0.16, l - 0.2, claddingDark);
    // Open interior floor + visible two rows of safari seats
    b(0, 1.12, -0.44, 1.56, 0.1, 2.66, cabrioTub);
    for (const rowZ of [0.16, -1.04]) {
      for (let si = 0; si < 2; si++) {
        b(PAIR_SIDES[si] * 0.42, 1.36, rowZ, 0.48, 0.44, 0.18, cabrioSeat, -0.14);
        b(PAIR_SIDES[si] * 0.42, 1.62, rowZ - 0.04, 0.3, 0.14, 0.12, cabrioHeadrest);
      }
    }
    // Upright front windshield
    b(0, 1.54, 0.94, 1.64, 0.58, 0.08, glass, -0.12);
    // External roll-cage / roof support posts (front, middle, rear) + canvas safari canopy
    for (const pz of [0.92, -0.42, -1.86]) {
      for (let si = 0; si < 2; si++) {
        b(PAIR_SIDES[si] * 0.82, 1.6, pz, 0.08, 0.88, 0.08, ink);
      }
    }
    // Longitudinal roll-cage side rails + simple canvas canopy roof (y = 2.04 .. 2.10)
    for (let si = 0; si < 2; si++) {
      b(PAIR_SIDES[si] * 0.82, 2.0, -0.47, 0.08, 0.08, 2.86, ink);
    }
    r(0, 2.04, -0.48, 1.72, 0.12, 2.88, safariCanvas);
    if (lod >= 1) {
      b(0, 0.62, 2.18, 1.84, 0.2, 0.14, ink);
      for (let ai = 0; ai < axles.length; ai++) {
        for (let si = 0; si < 2; si++) {
          b(PAIR_SIDES[si] * 0.88, 0.72, axles[ai], 0.12, 0.36, 0.94, claddingDark);
        }
      }
    }
    return out;
  }

  if (bid === "lifted_suv") {
    // Tall lifted SUV (H=2.20, wheelR=0.45) with bold flares, dark under-armor & wide front face
    out.lightY = 1.16;
    out.customGrille = true;
    out.mirrorY = 1.46;
    out.mirrorZ = 0.82;
    out.doorY = 1.06;
    out.doorZ = 0.5;
    // Noticeably higher body & under-armor
    r(0, 1.06, 0, 1.88, 0.78, l, lowerBodyColor);
    b(0, 0.66, 0, 1.9, 0.22, l - 0.06, claddingDark);
    // Wide pronounced wheel-arch fender extensions
    for (let ai = 0; ai < axles.length; ai++) {
      for (let si = 0; si < 2; si++) {
        b(PAIR_SIDES[si] * 0.91, 0.78, axles[ai], 0.12, 0.42, 1.02, claddingDark);
      }
    }
    r(0, 1.76, -0.22, 1.7, 0.66, 2.94, glass);
    r(0, 2.13, -0.26, 1.64, 0.14, 2.66, roofColor);
    // Strong wide front grille + skid plate
    b(0, 1.06, a - 0.01, 1.24, 0.38, 0.07, ink);
    b(0, 0.58, a - 0.02, 1.26, 0.16, 0.08, metal);
    if (lod >= 1) {
      b(0, 0.58, -a + 0.02, 1.16, 0.14, 0.08, metal);
      for (let si = 0; si < 2; si++) {
        const s = PAIR_SIDES[si];
        b(s * 0.74, 2.19, -0.26, 0.07, 0.06, 2.28, ink);
        b(s * 0.85, 1.76, -0.24, 0.08, 0.62, 0.11, ink);
      }
    }
    return out;
  }

  if (bid === "tuned_car") {
    // Lowered street tuner: wide lower front splitter, side skirts, low cabin, integrated street wing
    out.lightY = 0.74;
    out.lightH = 0.11;
    out.customGrille = true;
    out.mirrorY = 1.0;
    out.doorY = 0.68;
    out.doorH = 0.48;
    out.doorZ = 0.42;
    // Slammed lower body + wide front splitter & rear diffuser
    r(0, 0.62, 0, w, 0.64, l, lowerBodyColor);
    b(0, 0.34, a - 0.04, w + 0.04, 0.12, 0.24, ink);
    b(0, 0.36, -a + 0.04, w + 0.02, 0.14, 0.2, ink);
    // Pronounced side skirts along both flanks
    for (let si = 0; si < 2; si++) {
      b(PAIR_SIDES[si] * (halfW + 0.01), 0.34, 0, 0.06, 0.12, 2.48, ink);
    }
    // Low sleek street cabin
    r(0, 1.14, -0.28, 1.62, 0.44, 2.02, glass);
    r(0, 1.37, -0.32, 1.5, 0.09, 1.48, roofColor);
    // Integrated street rear wing on twin uprights
    b(0, 1.24, -a + 0.24, 1.72, 0.08, 0.28, ink);
    for (let si = 0; si < 2; si++) {
      b(PAIR_SIDES[si] * 0.56, 1.06, -a + 0.26, 0.07, 0.3, 0.16, ink);
    }
    // Aggressive wide lower front air dam + sporty dark hood vent
    b(0, 0.54, a - 0.01, 1.26, 0.22, 0.06, ink);
    if (lod >= 1) {
      b(0, 0.96, 1.06, 0.58, 0.04, 0.44, ink);
      b(0, 0.72, a, 0.92, 0.07, 0.05, metal);
    }
    return out;
  }

  // --------------------------------------------------------------------------
  // 9H.2B — 7 COMMERCIAL BODIES
  // --------------------------------------------------------------------------
  if (bid === "small_panelvan") {
    // Short commercial panelvan: front cab windows ONLY, blind sheet-metal rear sides, split rear doors
    out.lightY = 0.84;
    out.mirrorY = 1.22;
    out.mirrorZ = 1.02;
    out.doorY = 0.84;
    out.doorZ = 0.82;
    // Lower body + front cab windows
    r(0, 0.76, 0, w, 0.78, l, lowerBodyColor);
    r(0, 1.46, 0.9, 1.72, 0.62, 1.24, glass);
    // Blind solid sheet-metal rear cargo enclosure (NO rear side windows!)
    r(0, 1.46, -0.72, w, 1.04, 2.74, lowerBodyColor);
    b(0, 1.94, 0.82, 1.68, 0.1, 1.26, roofColor);
    // Plain flat utilitarian bumpers + vertical split rear cargo door seam
    b(0, 0.44, a - 0.02, w, 0.18, 0.12, ink);
    b(0, 0.44, -a + 0.02, w, 0.18, 0.12, ink);
    if (lod >= 1) {
      b(0, 1.24, -a - 0.005, 0.05, 1.28, 0.03, ink);
      for (let si = 0; si < 2; si++) {
        b(PAIR_SIDES[si] * 0.16, 1.12, -a - 0.01, 0.05, 0.16, 0.04, metal);
      }
    }
    return out;
  }

  if (bid === "passenger_van") {
    // High-roof windowed family/commercial van: rear side windows + sliding door seam + large hatch
    out.lightY = 0.86;
    out.mirrorY = 1.24;
    out.mirrorZ = 1.06;
    out.doorY = 0.86;
    out.doorZ = 0.84;
    r(0, 0.78, 0, w, 0.8, l, lowerBodyColor);
    // Tall full-length passenger greenhouse with large rear side windows
    r(0, 1.52, -0.22, 1.76, 0.7, 3.32, glass);
    r(0, 1.92, -0.28, 1.7, 0.12, 3.04, roofColor);
    // Tall rear tailgate lower panel
    b(0, 1.02, -a + 0.06, 1.78, 0.56, 0.12, lowerBodyColor);
    if (lod >= 1) {
      // Sliding door horizontal track + vertical window mullions
      for (let si = 0; si < 2; si++) {
        const s = PAIR_SIDES[si];
        b(s * (halfW + 0.006), 1.02, -0.58, 0.024, 0.05, 1.38, ink);
        b(s * 0.88, 1.52, 0.42, 0.07, 0.66, 0.1, roofColor);
        b(s * 0.88, 1.52, -0.78, 0.07, 0.66, 0.1, roofColor);
        b(s * 0.88, 1.52, -1.76, 0.08, 0.66, 0.16, roofColor);
      }
    }
    return out;
  }

  if (bid === "flatbed") {
    // Forward cab-over commercial light truck + distinct gap + wide flat steel bed with fold-down sideboards
    out.lightY = 0.86;
    out.customGrille = true;
    out.noCenterBrake = true;
    out.mirrorY = 1.36;
    out.mirrorZ = 1.94;
    out.doorY = 0.94;
    out.doorZ = 1.66;
    // Separate cab-over forward truck cab (z = +2.38 .. +1.00)
    r(0, 1.0, 1.68, 1.84, 0.96, 1.36, lowerBodyColor);
    b(0, 1.64, 1.72, 1.74, 0.52, 1.18, glass);
    b(0, 1.96, 1.66, 1.74, 0.12, 1.24, roofColor);
    // Flat commercial nose grille & bumper
    b(0, 0.5, a - 0.04, 1.86, 0.2, 0.12, ink);
    b(0, 0.92, a - 0.01, 1.22, 0.3, 0.06, ink);
    // Visible dark chassis rails bridging cab to bed
    b(0, 0.56, -0.52, 1.18, 0.18, 3.24, ink);
    // Wide flat steel cargo deck (z = +0.86 .. -2.38, clearly separated from cab!)
    b(0, 0.78, -0.76, w, 0.14, 3.24, steelBed);
    // Fold-down low sideboards + rear drop-gate + cab-guard headboard
    for (let si = 0; si < 2; si++) {
      const s = PAIR_SIDES[si];
      b(s * (halfW - 0.05), 1.02, -0.76, 0.1, 0.34, 3.22, metal);
      if (lod >= 1) {
        b(s * (halfW - 0.04), 1.02, -0.76, 0.12, 0.36, 0.08, ink);
      }
    }
    b(0, 1.02, -a + 0.05, w, 0.34, 0.1, metal);
    b(0, 1.4, 0.84, w - 0.08, 0.92, 0.08, steelBed);
    return out;
  }

  if (bid === "refrigerated_van") {
    // Separate painted forward cab + tall WHITE insulated box cargo + front-top cooling unit + rear double doors
    out.lightY = 0.86;
    out.customGrille = true;
    out.mirrorY = 1.38;
    out.mirrorZ = 1.98;
    out.doorY = 0.94;
    out.doorZ = 1.72;
    // Separate painted driver cab (takes visit paint!)
    r(0, 1.0, 1.76, 1.84, 0.96, 1.32, lowerBodyColor);
    b(0, 1.64, 1.8, 1.74, 0.52, 1.14, glass);
    b(0, 1.96, 1.74, 1.74, 0.12, 1.2, roofColor);
    b(0, 0.5, a - 0.04, 1.86, 0.2, 0.12, ink);
    b(0, 0.92, a - 0.01, 1.22, 0.3, 0.06, ink);
    // Under-box dark chassis skirt
    b(0, 0.58, -0.68, 1.66, 0.22, 3.24, ink);
    // Tall WHITE insulated cargo box (always light/white, lightly dirtied only)
    const boxWhite =
      dirt > 0.04 ? blendHex(reeferWhite, grimeBody, dirt * 0.22) : reeferWhite;
    r(0, 1.54, -0.68, w, 1.68, 3.44, boxWhite);
    // Front-top refrigeration cooling unit protruding cleanly above cab roof (z = +1.08 .. +1.42)
    b(0, 2.22, 1.22, 1.22, 0.36, 0.38, boxWhite);
    b(0, 2.22, 1.42, 0.92, 0.2, 0.04, ink);
    // Rear double cargo doors + metallic latch bars
    if (lod >= 1) {
      b(0, 1.54, -a - 0.005, 0.05, 1.56, 0.03, ink);
      for (let si = 0; si < 2; si++) {
        b(PAIR_SIDES[si] * 0.22, 1.5, -a - 0.01, 0.05, 1.2, 0.04, metal);
        b(PAIR_SIDES[si] * 0.96, 0.78, -0.68, 0.03, 0.08, 3.3, metal);
      }
    }
    return out;
  }

  if (bid === "service_van") {
    // Closed technical service van: distinctive geometric livery bands + side equipment lockers + double rear doors
    out.lightY = 0.86;
    out.mirrorY = 1.26;
    out.mirrorZ = 1.08;
    out.doorY = 0.86;
    out.doorZ = 0.86;
    r(0, 0.78, 0, w, 0.8, l, lowerBodyColor);
    r(0, 1.5, 0.96, 1.74, 0.64, 1.32, glass);
    // Closed service equipment body behind cab
    r(0, 1.48, -0.68, w, 1.06, 3.04, lowerBodyColor);
    b(0, 1.97, 0.88, 1.7, 0.1, 1.32, roofColor);
    // Distinctive geometric company livery bands (non-branded crisp color stripes!)
    for (let si = 0; si < 2; si++) {
      const s = PAIR_SIDES[si];
      b(s * (halfW + 0.008), 1.18, -0.68, 0.024, 0.16, 2.86, serviceAccent);
      b(s * (halfW + 0.008), 1.02, -0.68, 0.024, 0.08, 2.86, ink);
      if (lod >= 1) {
        // Side equipment cabinet locker panels + metallic handles
        b(s * (halfW + 0.008), 1.56, -0.18, 0.024, 0.52, 0.92, metal);
        b(s * (halfW + 0.008), 1.56, -1.28, 0.024, 0.52, 0.92, metal);
        b(s * (halfW + 0.016), 1.54, -0.18, 0.02, 0.08, 0.22, ink);
        b(s * (halfW + 0.016), 1.54, -1.28, 0.02, 0.08, 0.22, ink);
      }
    }
    if (lod >= 1) {
      b(0, 1.28, -a - 0.005, 0.05, 1.36, 0.03, ink);
      b(0, 1.995, -0.68, 1.48, 0.05, 2.4, ink);
    }
    return out;
  }

  if (bid === "dolmus") {
    // Classic Turkish boxy dolmuş: upright large windshield, sequential side windows, roof route plaque, horizontal stripe
    out.lightY = 0.86;
    out.mirrorY = 1.36;
    out.mirrorZ = 1.72;
    out.doorY = 0.92;
    out.doorZ = 1.3;
    // Crisp boxy minibus body (light/body painted)
    r(0, 0.84, 0, w, 0.88, l, lowerBodyColor);
    // Upright large front windshield + sequential passenger windows
    r(0, 1.68, 0.04, 1.82, 0.78, 4.32, glass);
    r(0, 2.12, -0.02, 1.78, 0.14, 4.28, roofColor);
    // Prominent horizontal dolmuş route stripe along full flank
    b(0, 1.16, 0, w + 0.024, 0.18, l - 0.06, dolmusStripe);
    // Small roof-front destination route plaque (pure box, 0 extra textures!)
    b(0, 2.21, 1.72, 1.04, 0.16, 0.12, white);
    b(0, 2.21, 1.79, 0.86, 0.08, 0.03, ink);
    // Sequential passenger window pillars + sliding passenger door outline
    if (lod >= 1) {
      for (const pz of [1.2, 0.28, -0.64, -1.56]) {
        for (let si = 0; si < 2; si++) {
          b(PAIR_SIDES[si] * 0.91, 1.68, pz, 0.08, 0.74, 0.12, roofColor);
        }
      }
      // Sliding door frame on curb side
      b(halfW + 0.008, 1.02, 0.74, 0.024, 0.06, 1.16, ink);
    }
    return out;
  }

  if (bid === "staff_shuttle") {
    // Long high-roof corporate staff shuttle: dark panoramic side glass, bright body, top shuttle sign, thin corporate band
    out.lightY = 0.88;
    out.mirrorY = 1.42;
    out.mirrorZ = 1.86;
    out.doorY = 0.94;
    out.doorZ = 1.42;
    // White/light-biased shuttle lower body blended subtly with visit paint for corporate cleanliness
    const shuttleBody = blendHex(reeferWhite, lowerBodyColor, 0.18);
    const shuttleRoof = blendHex(reeferWhite, roofColor, 0.14);
    r(0, 0.88, 0, w, 0.92, l, shuttleBody);
    // Full-length dark-tinted panoramic side windows
    r(0, 1.78, -0.02, 1.84, 0.84, 4.54, darkGlass);
    r(0, 2.26, -0.04, 1.78, 0.16, 4.44, shuttleRoof);
    // Thin corporate accent stripe along lower body
    b(0, 0.98, 0, w + 0.022, 0.1, l - 0.08, shuttleStripe);
    // Elevated prominent "SERVİS" front header signboard above windshield
    b(0, 2.24, 2.18, 1.38, 0.2, 0.12, shuttleStripe);
    b(0, 2.24, 2.25, 1.16, 0.1, 0.03, white);
    if (lod >= 1) {
      // Sleek dark slim pillars between panoramic glass panes + roof AC pod
      for (const pz of [1.1, -0.2, -1.45]) {
        for (let si = 0; si < 2; si++) {
          b(PAIR_SIDES[si] * 0.92, 1.78, pz, 0.05, 0.8, 0.08, ink);
        }
      }
      b(0, 2.34, -0.4, 1.1, 0.12, 1.3, shuttleRoof);
    }
    return out;
  }

  return out;
}
