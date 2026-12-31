import { blendHex } from "./vehicleDynamics.js";
import { mixerDrumAngle } from "./heavyLoads.js";

// ============================================================================
// Paket 9H.2C — Low-Poly Heavy Vehicle Body Renderers (7 Heavy TIR Variants)
// - Pure zero-allocation drawer sharing kit.js instanced layers.
// - Every variant + dynamic cargo sits strictly inside heavy physics profile:
//     halfWidth <= 1.22m, halfLength <= 3.65m, height <= 3.55m, y0 = 0.06m.
// - Distinct silhouettes preserved across LOD 2, LOD 1, and LOD 0.
// ============================================================================

const ink = 0x202b34;
const chassisDark = 0x2b343d;
const metal = 0xb2bfc5;
const steelMid = 0x6c7782;
const steelLight = 0x8e99a3;
const glass = 0x314e61;
const darkGlass = 0x223645;
const white = 0xfff6dc;
const headlightGlow = 0xfffbe6;
const tailIdle = 0xcf3024;
const tailBrake = 0xff3b24;

// Preallocated module-level coordinate & rib tables (zero per-frame allocations)
const PAIR_SIDES = Object.freeze([-1, 1]);
const DUMP_RIB_Z = Object.freeze([0.75, -0.35, -1.45, -2.55]);
const CONTAINER_RIB_Z = Object.freeze([0.9, 0.0, -0.9, -1.8, -2.7]);
const LOG_STANCHION_Z = Object.freeze([0.85, -0.95, -2.75]);
const LOG_STRAP_Z = Object.freeze([0.1, -1.9]);
const CARRIER_POST_Z = Object.freeze([1.44, -0.78, -2.92]);

// Preallocated timber stack coordinates: amount 1 -> first 3, amount 2 -> first 5, amount 3 -> all 6
const LOG_STACK_COORDS = Object.freeze([
  Object.freeze([-0.56, 1.25]),
  Object.freeze([0, 1.25]),
  Object.freeze([0.56, 1.25]),
  Object.freeze([-0.28, 1.72]),
  Object.freeze([0.28, 1.72]),
  Object.freeze([0, 2.19]),
]);

// Concrete mixer shared drum axis constants:
// uAxis = (0, +DRUM_SIN, -DRUM_COS) points up toward rear (-Z) and down toward cab (+Z).
// CylinderGeometry (+Y axis) rotated by rx = DRUM_CYL_RX = DRUM_TILT - PI/2 aligns +Y with uAxis.
// Stripe boxes rotated by (rx = DRUM_TILT, ry = 0, rz = th) align +Z with -uAxis and +X with radial normal.
const DRUM_TILT = 0.22;
const DRUM_COS = Math.cos(DRUM_TILT);
const DRUM_SIN = Math.sin(DRUM_TILT);
const DRUM_CYL_RX = DRUM_TILT - Math.PI * 0.5;
const DRUM_STRIPE_RAD = 0.82;

// [axialOffset, phaseRad, segLen, useInkColor]
const MIXER_RIBS_LOD2 = Object.freeze([
  Object.freeze([-0.78, 0, 0.72, false]),
  Object.freeze([0.02, 2.05, 0.82, false]),
  Object.freeze([0.82, 4.1, 0.68, false]),
  Object.freeze([-0.2, 3.15, 0.54, true]),
]);

const MIXER_RIBS_LOD1 = Object.freeze([
  Object.freeze([-0.45, 0, 0.92, false]),
  Object.freeze([0.45, 2.5, 0.92, false]),
]);

// Shared heavy cab builder (primitive boolean args — zero per-call options object allocation).
function drawHeavyCab(
  ctx,
  cabZ,
  cabLen,
  cabW,
  cabTopY,
  chromeGrille,
  windDeflector,
  exhaustStacks,
) {
  const { b, r, lod, lowerBodyColor, roofColor, night } = ctx;
  const cabFront = cabZ + cabLen * 0.5;
  const cabRear = cabZ - cabLen * 0.5;
  const halfCabW = cabW * 0.5;
  const lowerH = 1.02;
  const lowerY = 0.52 + lowerH * 0.5; // 1.03 (bottom 0.52, top 1.54)
  const glassH = Math.max(0.56, cabTopY - 1.58);
  const glassY = 1.54 + glassH * 0.5;

  // Main heavy cab lower shell & front bumper
  r(0, lowerY, cabZ, cabW, lowerH, cabLen, lowerBodyColor);
  b(0, 0.58, cabFront - 0.02, cabW + 0.02, 0.28, 0.14, chassisDark);

  // Heavy slatted front grille
  b(0, 1.02, cabFront + 0.01, cabW * 0.58, 0.52, 0.06, ink);
  if (lod >= 1) {
    const slatCol = chromeGrille ? metal : steelMid;
    b(0, 1.14, cabFront + 0.035, cabW * 0.5, 0.06, 0.03, slatCol);
    b(0, 0.98, cabFront + 0.035, cabW * 0.5, 0.06, 0.03, slatCol);
    b(0, 0.84, cabFront + 0.035, cabW * 0.42, 0.05, 0.03, slatCol);
  }

  // Large rectangular heavy headlights
  const hlCol = night ? headlightGlow : white;
  for (let si = 0; si < 2; si++) {
    const s = PAIR_SIDES[si];
    b(s * (halfCabW - 0.26), 0.74, cabFront + 0.015, 0.34, 0.18, 0.06, hlCol);
  }

  // Wrap windshield & side cab windows + roof cap
  r(0, glassY, cabZ + 0.02, cabW - 0.12, glassH, cabLen - 0.12, glass);
  r(0, cabTopY + 0.06, cabZ - 0.02, cabW - 0.1, 0.16, cabLen - 0.08, roofColor);

  // Sun visor above windshield
  if (lod >= 1) {
    b(0, cabTopY - 0.04, cabFront - 0.02, cabW - 0.14, 0.1, 0.14, ink);
  }

  // Optional aerodynamic roof wind deflector (slopes cleanly up toward rear trailer)
  if (windDeflector) {
    b(0, cabTopY + 0.24, cabZ - 0.14, cabW - 0.22, 0.26, cabLen * 0.56, roofColor, -0.32);
  }

  // Optional twin vertical exhaust stacks behind cab
  if (exhaustStacks && lod >= 1) {
    for (let si = 0; si < 2; si++) {
      const s = PAIR_SIDES[si];
      ctx.t(s * (halfCabW - 0.16), 1.66, cabRear - 0.08, 0.11, 1.84, 0.11, metal);
    }
  }
}

// Shared heavy chassis frame rails & rear underrun bumper + taillights
function drawHeavyChassis(ctx, zStart, zEnd, chassisW, rearZ) {
  const { b, braking } = ctx;
  const len = Math.max(0.4, zStart - zEnd);
  const zMid = (zStart + zEnd) * 0.5;
  b(0, 0.64, zMid, chassisW, 0.22, len, chassisDark);
  // Rear bumper & heavy taillights
  b(0, 0.62, rearZ + 0.05, ctx.w - 0.08, 0.2, 0.12, chassisDark);
  const tailCol = braking ? tailBrake : tailIdle;
  for (let si = 0; si < 2; si++) {
    const s = PAIR_SIDES[si];
    b(s * (ctx.halfW - 0.28), 0.66, rearZ, 0.38, 0.15, 0.06, tailCol);
  }
}

// Simplified low-poly mini passenger car carried on car_carrier (NEVER calls vehicle()!)
function drawCarriedMiniCar(ctx, zCenter, deckY, color, styleIdx) {
  const { b, t, lod } = ctx;
  const carW = 1.38;
  const carL = styleIdx === 2 ? 1.82 : 2.06;
  const wheelR = 0.17;
  const wheelY = deckY + wheelR;
  const bodyY = deckY + 0.38;

  // Lower body
  b(0, bodyY, zCenter, carW, 0.36, carL, color);
  // Cabin silhouette varies by style (0=sedan, 1=hatchback, 2=compact)
  const cabLen = styleIdx === 0 ? 1.06 : styleIdx === 1 ? 1.24 : 1.08;
  const cabOff = styleIdx === 0 ? -0.1 : styleIdx === 1 ? -0.2 : -0.14;
  const cabH = styleIdx === 2 ? 0.36 : 0.32;
  b(0, bodyY + 0.18 + cabH * 0.5, zCenter + cabOff, carW - 0.16, cabH, cabLen, darkGlass);
  b(0, bodyY + 0.18 + cabH + 0.03, zCenter + cabOff - 0.02, carW - 0.2, 0.06, cabLen - 0.1, color);

  // Wheels resting firmly on deckY
  if (lod === 2) {
    const axF = zCenter + carL * 0.31;
    const axR = zCenter - carL * 0.31;
    for (let si = 0; si < 2; si++) {
      const sx = PAIR_SIDES[si] * (carW * 0.44);
      t(sx, wheelY, axF, wheelR * 2, 0.14, wheelR * 2, ink, 0, 0, Math.PI / 2);
      t(sx, wheelY, axR, wheelR * 2, 0.14, wheelR * 2, ink, 0, 0, Math.PI / 2);
    }
  } else if (lod === 1) {
    b(0, wheelY, zCenter + carL * 0.31, carW - 0.06, wheelR * 1.9, 0.3, ink);
    b(0, wheelY, zCenter - carL * 0.31, carW - 0.06, wheelR * 1.9, 0.3, ink);
  }
}

export function drawHeavyBody(body, ctx, out) {
  const { b, t, lod, dirt, grimeBody, a, simTime, reduced } = ctx;
  const load = ctx.load || null;
  const bid = body.id;

  out.lightY = 0.74;
  out.lightW = 0.34;
  out.lightH = 0.16;
  out.customLights = true;
  out.customGrille = true;
  out.noCenterBrake = true;
  out.noDoor = true;
  out.mirrorY = 1.88;
  out.mirrorZ = a - 0.48;
  out.doorY = 1.1;
  out.doorH = 0.6;
  out.doorZ = a - 0.7;

  // ========================================================================
  // MODEL 01 — DAMPERLİ KAMYON (dump_truck)
  // ========================================================================
  if (bid === "dump_truck") {
    const cabLen = 1.72;
    const cabZ = a - cabLen * 0.5 - 0.04; // 2.52
    out.mirrorY = 1.86;
    out.mirrorZ = cabZ + 0.36;
    drawHeavyCab(ctx, cabZ, cabLen, 2.14, 2.34, false, false, false);
    drawHeavyChassis(ctx, cabZ - cabLen * 0.4, -a + 0.04, 1.56, -a + 0.02);

    // High steel dump bed with cab guard canopy & visible side ribs + hydraulic piston
    const bedCol = blendHex(0x88949d, grimeBody, dirt * 0.3);
    const bedTrim = 0x5c6670;
    const bedZ = -0.94;
    const bedLen = 4.66; // z ∈ [-3.27, +1.39]
    const bedW = 2.14;
    // Bed floor
    b(0, 1.14, bedZ, bedW, 0.22, bedLen, bedTrim);
    // Side walls (open top so empty/sand/gravel load is clearly visible!)
    for (let si = 0; si < 2; si++) {
      const s = PAIR_SIDES[si];
      b(s * (bedW * 0.5 - 0.07), 1.76, bedZ, 0.14, 1.06, bedLen, bedCol);
      if (lod >= 1) {
        // Vertical metal reinforcing ribs along dump walls
        for (let ri = 0; ri < DUMP_RIB_Z.length; ri++) {
          b(s * (bedW * 0.5 + 0.01), 1.74, DUMP_RIB_Z[ri], 0.05, 1.02, 0.12, bedTrim);
        }
      }
    }
    // Front bulkhead + overhanging cab protector shield
    b(0, 1.78, bedZ + bedLen * 0.5 - 0.07, bedW, 1.1, 0.14, bedCol);
    b(0, 2.38, bedZ + bedLen * 0.5 + 0.26, bedW - 0.08, 0.1, 0.72, bedCol, 0.08);
    // Rear tailgate with hinge accents
    b(0, 1.72, bedZ - bedLen * 0.5 + 0.07, bedW - 0.04, 0.96, 0.14, bedTrim);
    // Hydraulic lift piston under front of dump bed
    if (lod >= 1) {
      t(0, 1.0, 1.12, 0.18, 0.72, 0.18, metal, -0.18, 0, 0);
      t(0, 0.82, 1.08, 0.24, 0.34, 0.24, chassisDark, -0.18, 0, 0);
    }

    // Dynamic load: empty (0), sand (1), gravel (2)
    const kind = load?.kind ?? "sand";
    if (kind === "sand" || kind === "gravel") {
      const colMain = load?.primaryColor ?? (kind === "sand" ? 0xd8c394 : 0x7d848a);
      const colShade = load?.secondaryColor ?? (kind === "sand" ? 0xbba474 : 0x555c62);
      // Natural faceted heaped mound (non-flat low-poly ridge)
      b(0, 1.88, bedZ, bedW - 0.3, 0.86, bedLen - 0.38, colMain);
      b(0, 2.36, bedZ + 0.18, bedW - 0.56, 0.44, bedLen - 1.1, colMain, 0.08);
      if (lod >= 1) {
        b(-0.18, 2.54, bedZ - 0.45, bedW - 0.92, 0.34, 2.1, colShade, -0.12, 0.08, 0.06);
        b(0.22, 2.52, bedZ + 0.62, bedW - 1.02, 0.32, 1.7, colMain, 0.14, -0.06, -0.05);
      }
    }
    return out;
  }

  // ========================================================================
  // MODEL 02 — BETON MİKSERİ (concrete_mixer)
  // ========================================================================
  if (bid === "concrete_mixer") {
    const cabLen = 1.72;
    const cabZ = a - cabLen * 0.5 - 0.04; // 2.62
    out.mirrorY = 1.86;
    out.mirrorZ = cabZ + 0.36;
    drawHeavyCab(ctx, cabZ, cabLen, 2.14, 2.34, true, false, false);
    drawHeavyChassis(ctx, cabZ - cabLen * 0.4, -a + 0.06, 1.56, -a + 0.04);

    // Front drum pedestal & rear support cradle + water tank + rear discharge chute
    b(0, 1.24, 1.12, 1.52, 0.96, 0.42, steelMid);
    b(0, 1.48, -2.52, 1.62, 1.44, 0.38, steelMid);
    if (lod >= 1) {
      // Water tank behind cab + rear charging hopper & angled pour chute
      t(0, 2.02, 1.16, 0.48, 1.32, 0.48, metal, 0, 0, Math.PI / 2);
      b(0, 2.52, -2.86, 0.86, 0.48, 0.56, steelMid);
      b(0, 1.56, -3.14, 0.46, 0.18, 0.84, metal, -0.42);
    }

    // Inclined rotating mixing drum sharing unified local axis uAxis = (0, +DRUM_SIN, -DRUM_COS)
    const drumBase = load?.primaryColor ?? 0xebe7dc;
    const drumStripe = load?.secondaryColor ?? 0xe4772b;
    const drumZ = -0.78;
    const drumY = 1.92;
    const spin = mixerDrumAngle(simTime, load?.seed ?? 0, reduced, lod);

    // Main drum barrel (cylinder +Y aligned with uAxis: rear-high, front-low)
    t(0, drumY, drumZ, 1.66, 2.56, 1.66, drumBase, DRUM_CYL_RX, 0, 0);
    if (lod >= 1) {
      // Rear tapered cone (+1.44 along uAxis) + front drive neck (-1.42 along uAxis)
      t(0, drumY + 1.44 * DRUM_SIN, drumZ - 1.44 * DRUM_COS, 1.24, 0.68, 1.24, drumBase, DRUM_CYL_RX, 0, 0);
      t(0, drumY - 1.42 * DRUM_SIN, drumZ + 1.42 * DRUM_COS, 1.28, 0.56, 1.28, steelMid, DRUM_CYL_RX, 0, 0);
    }

    // Asymmetric orbiting stripes strictly on plane perpendicular to uAxis (constant radius 0.82m)
    if (lod >= 1) {
      const ribs = lod === 2 ? MIXER_RIBS_LOD2 : MIXER_RIBS_LOD1;
      for (let i = 0; i < ribs.length; i++) {
        const rib = ribs[i];
        const sOff = rib[0];
        const th = spin + rib[1];
        const segLen = rib[2];
        const col = rib[3] ? ink : drumStripe;
        const cosTh = Math.cos(th);
        const sinTh = Math.sin(th);
        const px = DRUM_STRIPE_RAD * cosTh;
        const py = drumY + sOff * DRUM_SIN + DRUM_STRIPE_RAD * sinTh * DRUM_COS;
        const pz = drumZ - sOff * DRUM_COS + DRUM_STRIPE_RAD * sinTh * DRUM_SIN;
        b(px, py, pz, 0.14, 0.22, segLen, col, DRUM_TILT, 0, th);
      }
    } else {
      // LOD 0: static high-contrast band aligned on exact same drum axis
      t(0, drumY, drumZ, 1.7, 0.52, 1.7, drumStripe, DRUM_CYL_RX, 0, 0);
    }
    return out;
  }

  // ========================================================================
  // MODEL 03 — KONTEYNER TIR (container_truck)
  // ========================================================================
  if (bid === "container_truck") {
    const cabLen = 1.66;
    const cabZ = a - cabLen * 0.5 - 0.04; // 2.69
    out.mirrorY = 1.9;
    out.mirrorZ = cabZ + 0.34;
    drawHeavyCab(ctx, cabZ, cabLen, 2.16, 2.42, true, true, false);
    drawHeavyChassis(ctx, cabZ - cabLen * 0.4, -a + 0.04, 1.66, -a + 0.02);

    // Distinct coupling gap (z = 1.54..1.82) between cab and shipping container
    const cColor = load?.primaryColor ?? 0x243e67;
    const cAccent = load?.secondaryColor ?? 0xf0ede4;
    const pattern = load?.pattern ?? 0;
    const contZ = -0.99;
    const contLen = 5.04; // z ∈ [-3.51, +1.53]
    const contW = 2.18;
    const contH = 2.04;
    const contY = 1.96; // bottom 0.94, top 2.98

    if (pattern === 3) {
      // Pattern 3: Two-tone color block design (front 38% accent, rear 62% primary)
      const frontLen = contLen * 0.38;
      const rearLen = contLen - frontLen;
      b(0, contY, contZ + contLen * 0.5 - frontLen * 0.5, contW, contH, frontLen, cAccent);
      b(0, contY, contZ - contLen * 0.5 + rearLen * 0.5, contW, contH, rearLen, cColor);
      b(0, contY, contZ + contLen * 0.5 - frontLen, contW + 0.02, contH - 0.14, 0.14, ink);
    } else {
      b(0, contY, contZ, contW, contH, contLen, cColor);
      if (pattern === 0) {
        // Pattern 0: Double horizontal stripes
        b(0, contY + 0.28, contZ, contW + 0.025, 0.16, contLen - 0.24, cAccent);
        b(0, contY - 0.16, contZ, contW + 0.025, 0.14, contLen - 0.24, cAccent);
      } else if (pattern === 1) {
        // Pattern 1: Diagonal geometric slash stripe along both flanks
        for (let si = 0; si < 2; si++) {
          const sx = PAIR_SIDES[si] * (contW * 0.5 + 0.01);
          b(sx, contY + 0.42, contZ + 0.95, 0.028, 0.34, 1.35, cAccent);
          b(sx, contY, contZ, 0.028, 0.34, 1.35, cAccent);
          b(sx, contY - 0.42, contZ - 0.95, 0.028, 0.34, 1.35, cAccent);
        }
      } else {
        // Pattern 2: Framed rectangular company emblem
        for (let si = 0; si < 2; si++) {
          const sx = PAIR_SIDES[si] * (contW * 0.5 + 0.01);
          b(sx, contY + 0.06, contZ + 0.1, 0.024, 0.78, 1.96, cAccent);
          b(sx + PAIR_SIDES[si] * 0.012, contY + 0.06, contZ + 0.1, 0.02, 0.52, 1.66, cColor);
          b(sx + PAIR_SIDES[si] * 0.02, contY + 0.06, contZ + 0.1, 0.016, 0.22, 1.18, cAccent);
        }
      }
    }

    // Top/bottom container corner rails + limited LOD 2 side corrugation ribs + rear twin doors & lock bars
    if (lod === 2) {
      const ribCol = blendHex(cColor, ink, 0.22);
      for (let ri = 0; ri < CONTAINER_RIB_Z.length; ri++) {
        const rz = CONTAINER_RIB_Z[ri];
        for (let si = 0; si < 2; si++) {
          b(PAIR_SIDES[si] * (contW * 0.5 + 0.014), contY, rz, 0.024, contH - 0.2, 0.07, ribCol);
        }
      }
      // Twin rear container doors + metallic vertical lock rods
      b(0, contY, contZ - contLen * 0.5 - 0.008, 0.05, contH - 0.14, 0.025, ink);
      for (let si = 0; si < 2; si++) {
        b(PAIR_SIDES[si] * 0.34, contY, contZ - contLen * 0.5 - 0.014, 0.04, contH - 0.22, 0.03, metal);
      }
    } else if (lod === 1) {
      b(0, contY, contZ - contLen * 0.5 - 0.008, 0.05, contH - 0.16, 0.025, ink);
    }
    return out;
  }

  // ========================================================================
  // MODEL 04 — TOMRUK TAŞIMA KAMYONU (log_truck)
  // ========================================================================
  if (bid === "log_truck") {
    const cabLen = 1.72;
    const cabZ = a - cabLen * 0.5 - 0.04; // 2.64
    out.mirrorY = 1.88;
    out.mirrorZ = cabZ + 0.36;
    drawHeavyCab(ctx, cabZ, cabLen, 2.14, 2.38, false, false, true);
    drawHeavyChassis(ctx, cabZ - cabLen * 0.4, -a + 0.04, 1.62, -a + 0.02);

    // Open timber flatbed platform + protective steel headboard behind cab
    const deckZ = -0.96;
    const deckLen = 4.96; // z ∈ [-3.44, +1.52]
    b(0, 0.9, deckZ, 2.14, 0.16, deckLen, steelMid);
    b(0, 1.82, 1.54, 2.12, 1.76, 0.12, chassisDark);

    // Vertical metal log stanchions along both sides
    for (let li = 0; li < LOG_STANCHION_Z.length; li++) {
      const sz = LOG_STANCHION_Z[li];
      for (let si = 0; si < 2; si++) {
        b(PAIR_SIDES[si] * 1.0, 1.76, sz, 0.1, 1.68, 0.1, chassisDark);
      }
    }

    // Stacked timber logs: amount 1 (light: 3), 2 (medium: 5), 3 (full: 6)
    const amount = load?.amount ?? 2;
    const bark = load?.primaryColor ?? 0x5c3c26;
    const cutEnd = load?.secondaryColor ?? 0xd7b98c;
    const logLen = 4.82;
    const logD = 0.54;

    if (lod >= 1) {
      const logCount = amount <= 1 ? 3 : amount === 2 ? 5 : 6;
      for (let i = 0; i < logCount; i++) {
        const coord = LOG_STACK_COORDS[i];
        const lx = coord[0];
        const ly = coord[1];
        t(lx, ly, deckZ, logD, logLen, logD, bark, Math.PI * 0.5, 0, 0);
        if (lod === 2) {
          // Pale cut timber ends on front & rear faces
          b(lx, ly, deckZ - logLen * 0.5 - 0.008, 0.36, 0.36, 0.024, cutEnd);
          b(lx, ly, deckZ + logLen * 0.5 + 0.008, 0.36, 0.36, 0.024, cutEnd);
        }
      }
      // Dark load tie-down straps wrapping around the stack
      const strapTop = amount <= 1 ? 1.54 : amount === 2 ? 2.01 : 2.48;
      const strapW = amount <= 1 ? 1.72 : amount === 2 ? 1.48 : 1.12;
      for (let ti = 0; ti < LOG_STRAP_Z.length; ti++) {
        b(0, strapTop, LOG_STRAP_Z[ti], strapW, 0.06, 0.09, ink);
      }
    } else {
      // LOD 0: ultra-light stacked timber silhouette matching exact load level height
      b(0, 1.25, deckZ, 1.68, 0.52, logLen, bark);
      if (amount >= 2) b(0, 1.72, deckZ, 1.16, 0.48, logLen, bark);
      if (amount >= 3) b(0, 2.18, deckZ, 0.62, 0.44, logLen, bark);
    }
    return out;
  }

  // ========================================================================
  // MODEL 05 — ARAÇ TAŞIMA KAMYONU (car_carrier)
  // ========================================================================
  if (bid === "car_carrier") {
    const cabLen = 1.64;
    const cabZ = a - cabLen * 0.5 - 0.04; // 2.70
    out.mirrorY = 1.82;
    out.mirrorZ = cabZ + 0.34;
    // Sleek low-roof carrier tractor cab
    drawHeavyCab(ctx, cabZ, cabLen, 2.14, 2.26, true, false, false);
    drawHeavyChassis(ctx, cabZ - cabLen * 0.4, -a + 0.04, 1.66, -a + 0.02);

    // Open bi-level steel auto-carrier structure (lower deck y=0.98, upper deck y=2.16)
    const deckZ = -0.96;
    const deckLen = 5.0; // z ∈ [-3.46, +1.54]
    const deckCol = steelMid;
    const railCol = steelLight;
    // Lower car track rails & upper deck track rails
    for (let si = 0; si < 2; si++) {
      const sx = PAIR_SIDES[si] * 0.62;
      b(sx, 0.94, deckZ, 0.48, 0.08, deckLen, deckCol);
      b(sx, 2.12, deckZ + 0.14, 0.46, 0.08, 3.9, railCol);
    }
    // Vertical steel support stanchions + side safety rails
    for (let pi = 0; pi < CARRIER_POST_Z.length; pi++) {
      const pz = CARRIER_POST_Z[pi];
      for (let si = 0; si < 2; si++) {
        b(PAIR_SIDES[si] * 0.98, 1.56, pz, 0.1, 1.24, 0.1, deckCol);
      }
    }
    if (lod >= 1) {
      for (let si = 0; si < 2; si++) {
        b(PAIR_SIDES[si] * 0.98, 2.16, deckZ + 0.14, 0.08, 0.1, 3.94, deckCol);
      }
      // Stowed rear loading ramp hinged cleanly behind rear car (z ∈ [-3.545, -3.235], zero OBB overlap)
      b(0, 1.26, -3.39, 1.84, 0.08, 0.62, railCol, -1.18);
    }

    // Carried mini passenger cars (2 or 3 cars, varied vibrant colors & styles, zero extra actors/economy!)
    const amount = load?.amount ?? 3;
    const c0 = load?.primaryColor ?? 0xd63832;
    const c1 = load?.secondaryColor ?? 0x326a9c;
    const c2 = load?.tertiaryColor ?? 0xf1cd37;
    const pat = load?.pattern ?? 0;

    if (amount === 2) {
      // Lower rear (z ∈ [-3.03, -0.97]) + upper front (z ∈ [-1.21, +0.85])
      drawCarriedMiniCar(ctx, -2.0, 0.98, c0, pat % 3);
      drawCarriedMiniCar(ctx, -0.18, 2.16, c1, (pat + 1) % 3);
    } else {
      // Lower rear (z ∈ [-3.03, -0.97]), lower front (z ∈ [-0.69, +1.37]), upper mid (z ∈ [-1.85, +0.21])
      // Guarantees >= 0.20m clearance to stowed rear ramp, 0.28m car-to-car gap, and height <= 3.14m!
      drawCarriedMiniCar(ctx, -2.0, 0.98, c0, pat % 3);
      drawCarriedMiniCar(ctx, 0.34, 0.98, c1, (pat + 1) % 3);
      drawCarriedMiniCar(ctx, -0.82, 2.16, c2, (pat + 2) % 3);
    }
    return out;
  }

  // ========================================================================
  // MODEL 06 — BOŞ ÇEKİCİ (tractor_unit)
  // ========================================================================
  if (bid === "tractor_unit") {
    // Shorter bobtail semi-tractor with bold sleeper cab, exposed rear frame & fifth-wheel coupling plate
    const cabLen = 2.26;
    const cabZ = a - cabLen * 0.5 - 0.06; // 1.29 (z ∈ [0.16, 2.42])
    out.mirrorY = 1.9;
    out.mirrorZ = cabZ + 0.56;
    drawHeavyCab(ctx, cabZ, cabLen, 2.14, 2.42, true, true, true);

    // Twin exposed rear chassis frame rails (z ∈ [-2.40, +0.20])
    for (let si = 0; si < 2; si++) {
      b(PAIR_SIDES[si] * 0.44, 0.68, -1.1, 0.18, 0.22, 2.58, chassisDark);
    }
    // Crossmembers & rear underrun taillight bar
    b(0, 0.66, -2.36, 1.88, 0.18, 0.14, chassisDark);
    const tailCol = ctx.braking ? tailBrake : tailIdle;
    for (let si = 0; si < 2; si++) {
      b(PAIR_SIDES[si] * 0.72, 0.68, -a + 0.03, 0.36, 0.14, 0.06, tailCol);
    }

    // Side cylindrical aluminum diesel fuel tanks (aligned with heavy pump service zone)
    for (let si = 0; si < 2; si++) {
      t(PAIR_SIDES[si] * 0.88, 0.66, -0.18, 0.44, 0.96, 0.44, metal, Math.PI * 0.5, 0, 0);
    }

    // Visible fifth-wheel trailer coupling plate & kingpin lock saddle over tandem drive axles
    const plateCol = load?.primaryColor ?? 0x363f47;
    b(0, 0.86, -1.36, 1.18, 0.14, 0.92, steelMid); // mounting saddle
    t(0, 0.98, -1.36, 1.1, 0.12, 1.1, plateCol); // circular fifth-wheel skid plate
    if (lod >= 1) {
      // Rear V-throat kingpin slot + locking handle + rear mudguards over tandem tires
      b(0, 1.01, -1.78, 0.28, 0.13, 0.44, chassisDark);
      b(0, 1.38, 0.08, 1.24, 0.92, 0.14, chassisDark); // catwalk / air-line headache rack
      for (let si = 0; si < 2; si++) {
        b(PAIR_SIDES[si] * 0.88, 0.96, -1.36, 0.42, 0.08, 1.88, ink);
      }
    }
    return out;
  }

  // ========================================================================
  // MODEL 07 — KAPALI KASA NAKLİYE KAMYONU (box_truck)
  // ========================================================================
  if (bid === "box_truck") {
    const cabLen = 1.72;
    const cabZ = a - cabLen * 0.5 - 0.04; // 2.58
    out.mirrorY = 1.88;
    out.mirrorZ = cabZ + 0.36;
    drawHeavyCab(ctx, cabZ, cabLen, 2.14, 2.38, false, false, false);
    drawHeavyChassis(ctx, cabZ - cabLen * 0.4, -a + 0.04, 1.62, -a + 0.02);

    // Distinct smooth flat-wall cargo box (visually separated from corrugated container_truck & smaller refrigerated_van)
    const boxCol = load?.primaryColor ?? 0xf0f1ee;
    const stripeCol = load?.secondaryColor ?? 0x243e67;
    const pattern = load?.pattern ?? 0;
    const boxZ = -0.96;
    const boxLen = 4.9; // z ∈ [-3.41, +1.49] -> clean 0.23m gap behind cab!
    const boxW = 2.18;
    const boxH = 2.06;
    const boxY = 1.98; // bottom 0.95, top 3.01

    // Smooth enclosed rectangular freight box
    b(0, boxY, boxZ, boxW, boxH, boxLen, boxCol);

    // Metallic box corner perimeter frames
    b(0, boxY + boxH * 0.5 - 0.04, boxZ, boxW + 0.024, 0.09, boxLen + 0.02, metal);
    b(0, boxY - boxH * 0.5 + 0.04, boxZ, boxW + 0.024, 0.09, boxLen + 0.02, metal);

    // Clean geometric non-branded side company stripe (3 styles)
    if (pattern === 0) {
      b(0, boxY - 0.24, boxZ, boxW + 0.022, 0.2, boxLen - 0.2, stripeCol);
    } else if (pattern === 1) {
      b(0, boxY + 0.38, boxZ, boxW + 0.022, 0.14, boxLen - 0.24, stripeCol);
      b(0, boxY - 0.38, boxZ, boxW + 0.022, 0.14, boxLen - 0.24, stripeCol);
    } else {
      b(0, boxY - 0.12, boxZ + 0.55, boxW + 0.022, 0.28, boxLen * 0.58, stripeCol);
    }

    // Rear double cargo doors + hinges & locking rods + vertical metallic corner posts
    if (lod >= 1) {
      for (let ei = 0; ei < 2; ei++) {
        const ez = ei === 0 ? boxZ + boxLen * 0.5 - 0.04 : boxZ - boxLen * 0.5 + 0.04;
        for (let si = 0; si < 2; si++) {
          b(PAIR_SIDES[si] * (boxW * 0.5 - 0.02), boxY, ez, 0.08, boxH, 0.08, metal);
        }
      }
      const rearFace = boxZ - boxLen * 0.5 - 0.008;
      b(0, boxY, rearFace, 0.05, boxH - 0.18, 0.025, ink);
      if (lod === 2) {
        for (let si = 0; si < 2; si++) {
          const s = PAIR_SIDES[si];
          b(s * 0.28, boxY, rearFace - 0.008, 0.04, boxH - 0.28, 0.03, metal);
          b(s * (boxW * 0.5 - 0.06), boxY + 0.52, rearFace - 0.006, 0.1, 0.07, 0.03, ink);
          b(s * (boxW * 0.5 - 0.06), boxY - 0.52, rearFace - 0.006, 0.1, 0.07, 0.03, ink);
        }
      }
    }
    return out;
  }

  return out;
}
