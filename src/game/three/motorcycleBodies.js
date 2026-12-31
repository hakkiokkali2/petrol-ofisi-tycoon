import { blendHex } from "./vehicleDynamics.js";

// ============================================================================
// Paket 9H.2D — 6 Low-Poly Motorcycle Body Variants & Model-Specific Riders
// - Zero per-frame allocations (all rigs, anchors & tables frozen at module level).
// - Strictly inside motion.js bike physics profile:
//     halfWidth <= 0.62m (total 1.24m), halfLength <= 1.25m (total 2.50m).
// - Authentic model-specific rider anatomy locked to seat/handlebar/footrest anchors.
// - Clean rider hide + kickstand when parked & walking/shopping/dining.
// ============================================================================

const ink = 0x202b34;
const seatDark = 0x262c33;
const metal = 0xb2bfc5;
const chrome = 0xd6dfe4;
const steelMid = 0x5c6670;
const glass = 0x314e61;
const visorDark = 0x1d2b36;
const white = 0xfff6dc;
const headlightGlow = 0xfffbe6;
const tailIdle = 0xcf3024;
const tailBrake = 0xff3b24;
const signalAmber = 0xffaa1a;
const evAccent = 0x2dd4bf;
const evGlow = 0x34d399;
const riderJacket = 0x2c333c;
const riderPants = 0x24303e;
const riderBoot = 0x1a1e24;
const riderGlove = 0x1f242a;
const PAIR_SIDES = Object.freeze([-1, 1]);

// Model-specific geometric anchors & rider posture rigs (all frozen, zero runtime alloc)
export const BIKE_RIGS = Object.freeze(
  Object.assign(Object.create(null), {
    scooter: Object.freeze({
      seatAnchor: Object.freeze([0, 0.74, -0.18]),
      handlebarAnchor: Object.freeze([0, 1.04, 0.46]),
      footrestAnchor: Object.freeze([0.16, 0.38, 0.16]),
      helmetAnchor: Object.freeze([0, 1.54, -0.14]),
      frontAxle: 0.66,
      rearAxle: -0.64,
      barWidth: 0.62,
      torsoLean: 0.08,
      helmetStyle: "urban",
      hasExhaust: true,
      hasFuelCap: true,
    }),
    sport_bike: Object.freeze({
      seatAnchor: Object.freeze([0, 0.84, -0.3]),
      handlebarAnchor: Object.freeze([0, 0.96, 0.44]),
      footrestAnchor: Object.freeze([0.2, 0.44, -0.3]),
      helmetAnchor: Object.freeze([0, 1.44, 0.08]),
      frontAxle: 0.74,
      rearAxle: -0.72,
      barWidth: 0.64,
      torsoLean: 0.66,
      helmetStyle: "sport",
      hasExhaust: true,
      hasFuelCap: true,
    }),
    touring_bike: Object.freeze({
      seatAnchor: Object.freeze([0, 0.8, -0.16]),
      handlebarAnchor: Object.freeze([0, 1.12, 0.46]),
      footrestAnchor: Object.freeze([0.21, 0.38, 0.04]),
      helmetAnchor: Object.freeze([0, 1.6, -0.12]),
      frontAxle: 0.78,
      rearAxle: -0.78,
      barWidth: 0.82,
      torsoLean: 0.12,
      helmetStyle: "full",
      hasExhaust: true,
      hasFuelCap: true,
    }),
    chopper: Object.freeze({
      seatAnchor: Object.freeze([0, 0.64, -0.26]),
      handlebarAnchor: Object.freeze([0, 1.2, 0.32]),
      footrestAnchor: Object.freeze([0.21, 0.34, 0.28]),
      helmetAnchor: Object.freeze([0, 1.44, -0.34]),
      frontAxle: 0.84,
      rearAxle: -0.82,
      barWidth: 0.84,
      torsoLean: -0.18,
      helmetStyle: "cruiser",
      hasExhaust: true,
      hasFuelCap: true,
    }),
    dirt_bike: Object.freeze({
      seatAnchor: Object.freeze([0, 0.92, -0.16]),
      handlebarAnchor: Object.freeze([0, 1.18, 0.46]),
      footrestAnchor: Object.freeze([0.19, 0.48, -0.1]),
      helmetAnchor: Object.freeze([0, 1.68, -0.04]),
      frontAxle: 0.78,
      rearAxle: -0.76,
      barWidth: 0.8,
      torsoLean: 0.24,
      helmetStyle: "mx",
      hasExhaust: true,
      hasFuelCap: true,
    }),
    electric_bike: Object.freeze({
      seatAnchor: Object.freeze([0, 0.78, -0.18]),
      handlebarAnchor: Object.freeze([0, 1.04, 0.44]),
      footrestAnchor: Object.freeze([0.19, 0.38, -0.04]),
      helmetAnchor: Object.freeze([0, 1.56, -0.1]),
      frontAxle: 0.72,
      rearAxle: -0.7,
      barWidth: 0.68,
      torsoLean: 0.2,
      helmetStyle: "full",
      hasExhaust: false,
      hasFuelCap: false,
    }),
  }),
);

export function getBikeRig(id) {
  if (typeof id !== "string" || !Object.hasOwn(BIKE_RIGS, id)) return null;
  return BIKE_RIGS[id];
}

// Zero-allocation 3D box limb connector between two local points (ax,ay,az) -> (bx,by,bz)
function drawSegment(b, ax, ay, az, bx, by, bz, w, h, color) {
  const dx = bx - ax;
  const dy = by - ay;
  const dz = bz - az;
  const len = Math.hypot(dx, dy, dz);
  if (len < 1e-4) return;
  const rx = Math.atan2(-dy, Math.hypot(dx, dz));
  const ry = Math.atan2(dx, dz);
  b((ax + bx) * 0.5, (ay + by) * 0.5, (az + bz) * 0.5, w, h, len + 0.02, color, rx, ry, 0);
}

// Steered handlebar assembly rotating in exact same direction as front wheel (+steer)
function drawSteeredHandlebar(b, rig, steer, barCol, gripCol, lod) {
  const hbY = rig.handlebarAnchor[1];
  const hbZ = rig.handlebarAnchor[2];
  const barW = rig.barWidth;
  // Main handlebar tube pivoted around steering stem at (0, hbY, hbZ)
  b(0, hbY, hbZ, barW, 0.06, 0.06, barCol, 0, steer, 0);
  if (lod >= 1) {
    const cosS = Math.cos(steer);
    const sinS = Math.sin(steer);
    const gripOff = barW * 0.46;
    for (let si = 0; si < 2; si++) {
      const gx = PAIR_SIDES[si] * gripOff;
      b(gx * cosS, hbY, hbZ - gx * sinS, 0.12, 0.075, 0.075, gripCol, 0, steer, 0);
    }
  }
}

// Low-poly rider seated strictly on rig.seatAnchor with hands locked to steered handlebar grips
function drawBikeRider(ctx, rig, helmetColor, jacketColor) {
  const { b, ball, lod, steer } = ctx;
  const seatY = rig.seatAnchor[1];
  const seatZ = rig.seatAnchor[2];
  const hbY = rig.handlebarAnchor[1];
  const hbZ = rig.handlebarAnchor[2];
  const footX = rig.footrestAnchor[0];
  const footY = rig.footrestAnchor[1];
  const footZ = rig.footrestAnchor[2];
  const lean = rig.torsoLean;
  const cosL = Math.cos(lean);
  const sinL = Math.sin(lean);

  // Pelvis sits squarely on seatAnchor
  const pelvisY = seatY + 0.09;
  const pelvisZ = seatZ;
  const torsoLen = 0.46;
  const shoulderY = pelvisY + torsoLen * cosL;
  const shoulderZ = pelvisZ + torsoLen * sinL;
  const torsoMidY = (pelvisY + shoulderY) * 0.5;
  const torsoMidZ = (pelvisZ + shoulderZ) * 0.5;

  // Helmet attached directly above shoulders/neck
  const helmY = shoulderY + 0.17;
  const helmZ = shoulderZ + 0.04 * sinL;

  if (lod === 0) {
    // Low-cost recognizable rider + helmet silhouette
    b(0, torsoMidY, torsoMidZ, 0.42, 0.48, 0.28, jacketColor, lean, 0, 0);
    ball(0, helmY, helmZ, 0.34, 0.34, 0.36, helmetColor);
    return;
  }

  // Pelvis & torso + shoulders
  b(0, pelvisY, pelvisZ, 0.34, 0.18, 0.26, riderPants);
  b(0, torsoMidY, torsoMidZ, 0.4, 0.48, 0.26, jacketColor, lean, 0, 0);
  if (lod === 2) {
    b(0, shoulderY - 0.02, shoulderZ, 0.46, 0.12, 0.22, jacketColor, lean, 0, 0);
  }

  // Helmet (style-distinct: peaked MX, aero sport, full-face, urban/cruiser)
  ball(0, helmY, helmZ, 0.34, 0.33, 0.36, helmetColor);
  b(0, helmY - 0.01, helmZ + 0.14, 0.26, 0.12, 0.1, visorDark);
  if (rig.helmetStyle === "mx" && lod === 2) {
    // Peaked off-road helmet sun visor & chin guard
    b(0, helmY + 0.11, helmZ + 0.19, 0.2, 0.04, 0.16, helmetColor, 0.18, 0, 0);
    b(0, helmY - 0.09, helmZ + 0.17, 0.16, 0.08, 0.12, ink);
  }

  // Arms locked directly to rotated handlebar grips!
  const cosS = Math.cos(steer);
  const sinS = Math.sin(steer);
  const gripHalf = rig.barWidth * 0.44;
  for (let si = 0; si < 2; si++) {
    const s = PAIR_SIDES[si];
    const shX = s * 0.2;
    const shY = shoulderY - 0.03;
    const shZ = shoulderZ;
    const rawGx = s * gripHalf;
    const hx = rawGx * cosS;
    const hy = hbY;
    const hz = hbZ - rawGx * sinS;

    if (lod === 2) {
      const elbX = (shX + hx) * 0.5 + s * 0.035;
      const elbY = (shY + hy) * 0.5 - 0.075;
      const elbZ = (shZ + hz) * 0.5 - 0.04;
      drawSegment(b, shX, shY, shZ, elbX, elbY, elbZ, 0.1, 0.1, jacketColor);
      drawSegment(b, elbX, elbY, elbZ, hx, hy, hz, 0.09, 0.09, jacketColor);
      b(hx, hy, hz, 0.09, 0.08, 0.09, riderGlove);
    } else {
      drawSegment(b, shX, shY, shZ, hx, hy, hz, 0.1, 0.1, jacketColor);
    }

    // Legs: hip -> knee -> foot on footrest/floorboard (strictly outside wheel tracks!)
    const hipX = s * 0.14;
    const hipY = pelvisY;
    const hipZ = pelvisZ;
    const fx = s * footX;
    if (lod === 2) {
      const kneeX = s * (footX + 0.04);
      const kneeY = (hipY + footY) * 0.54 + 0.07;
      const kneeZ = Math.max(hipZ, footZ) + 0.1;
      drawSegment(b, hipX, hipY, hipZ, kneeX, kneeY, kneeZ, 0.12, 0.12, riderPants);
      drawSegment(b, kneeX, kneeY, kneeZ, fx, footY + 0.04, footZ, 0.1, 0.1, riderPants);
      b(fx, footY + 0.02, footZ + 0.05, 0.1, 0.09, 0.2, riderBoot);
    } else {
      drawSegment(b, hipX, hipY, hipZ, fx, footY + 0.04, footZ, 0.11, 0.11, riderPants);
    }
  }
}

// Parked kickstand (shown when rider dismounts in parking / diner so bike stays visibly supported)
function drawKickstand(b, lod) {
  if (lod === 0) return;
  b(-0.14, 0.22, -0.14, 0.04, 0.34, 0.04, steelMid, 0.16, 0, 0.42);
}

export function drawMotorcycleBody(body, ctx) {
  const {
    b,
    r,
    t,
    lod,
    lowerBodyColor,
    roofColor,
    night,
    braking,
    signal,
    steer,
    riderVisible,
    evCharging,
  } = ctx;
  const bid = body.id;
  const rig = getBikeRig(bid);
  if (!rig) return;

  const frontCol = night ? headlightGlow : white;
  const rearCol = braking ? tailBrake : tailIdle;
  const accentDark = blendHex(lowerBodyColor, ink, 0.38);

  // ========================================================================
  // MODEL 01 — SCOOTER (scooter)
  // ========================================================================
  if (bid === "scooter") {
    // Low wide step-through floorboard + rear enclosed engine/underseat body
    b(0, 0.34, 0.04, 0.48, 0.08, 0.72, seatDark);
    r(0, 0.56, -0.36, 0.46, 0.38, 0.86, lowerBodyColor);
    // Tall front leg-shield fairing curving up to handlebar stem
    r(0, 0.66, 0.5, 0.5, 0.62, 0.24, lowerBodyColor);
    // Long padded city scooter bench seat
    r(0, 0.72, -0.24, 0.38, 0.14, 0.74, seatDark);
    // Front fork column & small front fender
    b(0, 0.54, 0.62, 0.12, 0.46, 0.12, metal, -0.22, steer, 0);
    b(0, 0.46, 0.68, 0.2, 0.06, 0.34, lowerBodyColor, 0, steer, 0);
    // Compact headlight on front shield & rear taillight
    b(0, 0.86, 0.63, 0.2, 0.14, 0.06, frontCol);
    b(0, 0.66, -0.8, 0.2, 0.1, 0.05, rearCol);
    if (lod >= 1) {
      // Compact scooter side muffler
      t(0.18, 0.3, -0.54, 0.1, 0.42, 0.1, steelMid, Math.PI * 0.5, 0, 0);
    }
    drawSteeredHandlebar(b, rig, steer, metal, ink, lod);
  }

  // ========================================================================
  // MODEL 02 — YARIŞ MOTOSİKLETİ (sport_bike)
  // ========================================================================
  else if (bid === "sport_bike") {
    // Sculpted full aerodynamic fairing, muscular tank & upswept sharp tail
    r(0, 0.64, 0.26, 0.46, 0.42, 0.84, lowerBodyColor);
    r(0, 0.86, 0.08, 0.4, 0.26, 0.54, roofColor); // fuel tank
    b(0, 0.86, -0.54, 0.3, 0.2, 0.76, lowerBodyColor, -0.24, 0, 0); // narrow high tail cowl
    b(0, 0.8, -0.3, 0.32, 0.08, 0.42, seatDark);
    // Sharp aerodynamic nose fairing & low raked windscreen
    b(0, 0.8, 0.76, 0.42, 0.28, 0.42, lowerBodyColor, 0.28, 0, 0);
    b(0, 0.99, 0.68, 0.34, 0.2, 0.32, glass, -0.58, 0, 0);
    // Twin split sport headlights + upswept racing exhaust
    for (let si = 0; si < 2; si++) {
      b(PAIR_SIDES[si] * 0.12, 0.8, 0.94, 0.13, 0.09, 0.05, frontCol);
    }
    b(0, 0.94, -0.9, 0.18, 0.08, 0.05, rearCol);
    if (lod >= 1) {
      // Two-tone racing side fairing stripes + angled sport muffler + front fork legs
      for (let si = 0; si < 2; si++) {
        b(PAIR_SIDES[si] * 0.24, 0.64, 0.26, 0.025, 0.12, 0.72, accentDark);
      }
      t(0.22, 0.48, -0.52, 0.11, 0.58, 0.11, chrome, Math.PI * 0.5 - 0.32, 0, 0);
      b(0, 0.58, 0.66, 0.22, 0.52, 0.08, metal, -0.34, steer, 0);
    }
    drawSteeredHandlebar(b, rig, steer, ink, riderGlove, lod);
  }

  // ========================================================================
  // MODEL 03 — TOURING MOTOSİKLET (touring_bike)
  // ========================================================================
  else if (bid === "touring_bike") {
    // Broad highway fairing, tall windscreen, plush seat & fixed hard panniers + top case
    r(0, 0.66, 0.12, 0.54, 0.46, 1.18, lowerBodyColor);
    r(0, 0.84, 0.22, 0.46, 0.24, 0.52, roofColor); // wide touring tank
    r(0, 0.78, -0.22, 0.44, 0.16, 0.66, seatDark); // plush thick touring seat
    // Broad front touring fairing & large tall windscreen
    b(0, 0.96, 0.68, 0.64, 0.44, 0.34, lowerBodyColor, 0.16, 0, 0);
    b(0, 1.28, 0.62, 0.54, 0.34, 0.06, glass, -0.24, 0, 0);
    // Fixed side luggage panniers (|x| = 0.42 + 0.11 = 0.53m <= 0.62m!)
    for (let si = 0; si < 2; si++) {
      const sx = PAIR_SIDES[si] * 0.42;
      b(sx, 0.62, -0.68, 0.22, 0.36, 0.64, lowerBodyColor);
      if (lod === 2) {
        b(sx + PAIR_SIDES[si] * 0.095, 0.64, -0.68, 0.035, 0.08, 0.52, metal);
      }
    }
    // Rear hard top-case trunk (rear edge -0.96 - 0.19 = -1.15m <= 1.25m!)
    b(0, 0.98, -0.96, 0.48, 0.32, 0.38, lowerBodyColor);
    if (lod >= 1) {
      b(0, 0.98, -0.77, 0.36, 0.2, 0.06, seatDark); // passenger backrest pad
      // Dual chrome touring exhaust pipes
      for (let si = 0; si < 2; si++) {
        t(PAIR_SIDES[si] * 0.24, 0.3, -0.62, 0.1, 0.64, 0.1, chrome, Math.PI * 0.5, 0, 0);
      }
    }
    // Prominent touring front headlamp cluster & rear light bar
    b(0, 0.92, 0.87, 0.36, 0.14, 0.06, frontCol);
    b(0, 0.92, -1.16, 0.32, 0.09, 0.04, rearCol);
    drawSteeredHandlebar(b, rig, steer, metal, ink, lod);
  }

  // ========================================================================
  // MODEL 04 — CHOPPER (chopper)
  // ========================================================================
  else if (bid === "chopper") {
    // Low-slung cruiser frame, exposed V-twin engine, teardrop tank & extended raked chrome forks
    b(0, 0.48, -0.14, 0.34, 0.26, 1.18, ink); // low tubular frame
    // Visible metallic V-twin engine block with cooling fins
    b(0, 0.52, 0.06, 0.38, 0.34, 0.42, metal);
    if (lod >= 1) {
      b(0, 0.56, 0.06, 0.42, 0.14, 0.28, chrome);
    }
    // Teardrop-style sculpted fuel tank (tapered back toward low seat)
    r(0, 0.78, 0.16, 0.42, 0.26, 0.54, lowerBodyColor);
    // Low scooped cruiser seat + rear wide fender over chunky rear tire
    b(0, 0.62, -0.28, 0.36, 0.1, 0.46, seatDark);
    b(0, 0.62, -0.8, 0.3, 0.1, 0.54, lowerBodyColor, -0.26, 0, 0);
    // Extended raked chrome front fork tubes (reaching from neck z=0.42 down to front axle z=0.84)
    const cosS = Math.cos(steer);
    const sinS = Math.sin(steer);
    for (let si = 0; si < 2; si++) {
      const fx = PAIR_SIDES[si] * 0.12;
      t(fx * cosS, 0.74, 0.62 - fx * sinS, 0.065, 0.88, 0.065, chrome, -0.54, steer, 0);
    }
    // Round chrome headlamp
    t(0, 0.94, 0.66, 0.22, 0.16, 0.22, frontCol, Math.PI * 0.5, steer, 0);
    b(0, 0.6, -1.06, 0.14, 0.1, 0.05, rearCol);
    if (lod >= 1) {
      // Twin long chrome side exhaust pipes
      for (let si = 0; si < 2; si++) {
        t(PAIR_SIDES[si] * 0.25, 0.34, -0.44, 0.085, 0.98, 0.085, chrome, Math.PI * 0.5, 0, 0);
      }
      // Sissy bar backrest hint behind seat
      b(0, 0.86, -0.62, 0.26, 0.42, 0.05, chrome, -0.18, 0, 0);
    }
    // High ape-hanger handlebars
    drawSteeredHandlebar(b, rig, steer, chrome, ink, lod);
  }

  // ========================================================================
  // MODEL 05 — CROSS MOTOSİKLET (dirt_bike)
  // ========================================================================
  else if (bid === "dirt_bike") {
    // High ground clearance, slim agile frame, tall front beak fender, skid plate & number plate
    b(0, 0.68, -0.02, 0.26, 0.28, 1.02, lowerBodyColor);
    b(0, 0.54, 0.08, 0.28, 0.22, 0.36, steelMid); // compact dirt engine
    b(0, 0.44, 0.14, 0.24, 0.05, 0.42, metal, 0.25, 0, 0); // metallic engine skid plate
    // Narrow long high motocross bench seat + high upswept rear mudguard
    b(0, 0.9, -0.14, 0.26, 0.1, 0.78, seatDark);
    b(0, 0.92, -0.78, 0.22, 0.06, 0.54, lowerBodyColor, -0.22, 0, 0);
    // Long upright inverted front suspension forks + high beak front mudguard (z <= 1.18m <= 1.25m)
    const cosS = Math.cos(steer);
    const sinS = Math.sin(steer);
    for (let si = 0; si < 2; si++) {
      const fx = PAIR_SIDES[si] * 0.11;
      t(fx * cosS, 0.74, 0.66 - fx * sinS, 0.065, 0.84, 0.065, metal, -0.34, steer, 0);
    }
    b(0, 0.9, 0.86, 0.2, 0.06, 0.52, lowerBodyColor, 0.1, steer, 0); // high beak front fender
    // Compact front white racing number plate
    b(0, 1.06, 0.62, 0.26, 0.24, 0.06, white, -0.22, steer, 0);
    b(0, 0.92, -1.04, 0.12, 0.07, 0.04, rearCol);
    if (lod >= 1) {
      // High tucked off-road exhaust silencer
      t(0.18, 0.72, -0.52, 0.09, 0.54, 0.09, metal, Math.PI * 0.5 - 0.16, 0, 0);
    }
    drawSteeredHandlebar(b, rig, steer, ink, riderGlove, lod);
  }

  // ========================================================================
  // MODEL 06 — ELEKTRİKLİ MOTOSİKLET (electric_bike) — ZERO EXHAUST, ZERO FUEL CAP!
  // ========================================================================
  else if (bid === "electric_bike") {
    // Minimalist modern streetframe + central enclosed battery pack + cyan/turquoise EV identity accent
    r(0, 0.56, 0.04, 0.4, 0.42, 0.78, ink); // central battery pack housing
    r(0, 0.82, 0.14, 0.38, 0.22, 0.64, lowerBodyColor); // smooth top fairing (no fuel cap!)
    b(0, 0.76, -0.22, 0.32, 0.1, 0.56, seatDark);
    b(0, 0.78, -0.64, 0.28, 0.14, 0.42, lowerBodyColor, -0.18, 0, 0);
    // Glowing turquoise/cyan EV side battery accents (emerald when actively charging!)
    const stripCol = evCharging ? evGlow : evAccent;
    for (let si = 0; si < 2; si++) {
      b(PAIR_SIDES[si] * 0.21, 0.58, 0.04, 0.025, 0.12, 0.62, stripCol);
    }
    // Sleek front fork + slim horizontal LED headlamp bar
    b(0, 0.62, 0.6, 0.18, 0.56, 0.08, steelMid, -0.32, steer, 0);
    b(0, 0.88, 0.68, 0.28, 0.07, 0.06, frontCol);
    b(0, 0.82, -0.84, 0.22, 0.06, 0.04, rearCol);
    if (lod >= 1) {
      // Minimalist rear swingarm & aero rim accent strip (strictly NO exhaust pipe!)
      b(0, 0.38, -0.38, 0.26, 0.08, 0.64, steelMid);
    }
    drawSteeredHandlebar(b, rig, steer, ink, riderGlove, lod);
  }

  // Optional turn signals
  if (signal !== 0 && lod >= 1) {
    const side = signal > 0 ? 1 : -1;
    b(side * 0.28, rig.handlebarAnchor[1] - 0.12, rig.handlebarAnchor[2] + 0.16, 0.09, 0.08, 0.08, signalAmber);
  }

  // Rider (drawn only when riderVisible !== false; kickstand shown when parked empty!)
  if (riderVisible !== false) {
    const helmCol = bid === "electric_bike" ? white : roofColor;
    const jackCol = bid === "sport_bike" ? accentDark : riderJacket;
    drawBikeRider(ctx, rig, helmCol, jackCol);
  } else {
    drawKickstand(b, lod);
  }
}
