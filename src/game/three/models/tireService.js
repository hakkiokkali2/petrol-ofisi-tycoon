import {
  GROUND_Y,
  PALETTE,
  createBuilding,
  getSharedPool,
} from "./shared.js";

// ============================================================================
// 8-Level Tire & Maintenance Workshop (Built on models/shared.js)
// - Fits strictly inside 6 x 12 m parcel ([-3, +3] x [-6, +6]).
// - Semi-open drive-through service garage (+Z entry -> -Z exit, car lift at z=0).
// - Realistic tire racks, stacked tires, red tool cabinet, air compressor, 2-post lift.
// - Reflects tire_nitrogen, tire_oilChange, tire_balancing sub-upgrades.
// ============================================================================

const SERVICE_AMBER = 0xdc9a32;
const TOOL_RED = 0xba3e35;
const COMPRESSOR_BLUE = 0x3b6e8c;
const NITRO_GREEN = 0x368c64;

function tireStack(b, x, baseY, z, count = 4) {
  for (let i = 0; i < count; i++) {
    b.cyl(x, baseY + 0.13 + i * 0.25, z, 0.36, 0.36, 0.23, PALETTE.anthracite, 10);
    if (b.quality !== "low") {
      b.cyl(x, baseY + 0.13 + i * 0.25, z, 0.18, 0.18, 0.24, PALETTE.aluminum, 8);
    }
  }
}

function tireRack(b, x, baseY, z, levels = 2) {
  const w = 0.56,
    d = 1.95;
  const h = levels === 2 ? 1.75 : 1.05;
  for (const sz of [-d / 2, d / 2]) {
    b.box(x, baseY + h / 2, z + sz, 0.08, h, 0.08, PALETTE.steel);
  }
  for (let r = 0; r < levels; r++) {
    const sy = baseY + 0.48 + r * 0.82;
    b.box(x, sy - 0.28, z, w, 0.06, d, PALETTE.slate);
    const count = b.quality === "low" ? 3 : 4;
    for (let i = 0; i < count; i++) {
      const tz = z - 0.65 + (i * 1.3) / Math.max(1, count - 1);
      b.cyl(x, sy, tz, 0.32, 0.32, 0.2, PALETTE.anthracite, 10, 0, 0, Math.PI / 2);
    }
  }
}

function buildTireServiceTier(b, ctx, subRef) {
  const lv = ctx.level;
  const sub = subRef();
  const nitrogen = Number(sub.tire_nitrogen || 0);
  const oilChange = Number(sub.tire_oilChange || 0);
  const balancing = Number(sub.tire_balancing || 0);

  const bayW = lv >= 5 ? 5.4 : 5.0;
  const bayD = lv >= 7 ? 7.4 : lv >= 5 ? 6.6 : lv >= 3 ? 5.8 : 5.0;
  const wallH = lv >= 5 ? 3.85 : 3.55;
  const halfW = bayW / 2;
  const halfD = bayD / 2;

  // 1. Heavy workshop concrete floor slab
  b.box(0, GROUND_Y + 0.035, 0, bayW + 0.36, 0.07, Math.min(10.6, bayD + 2.8), PALETTE.concrete);
  // Central bay floor epoxy highlight
  b.box(0, GROUND_Y + 0.074, 0, 2.75, 0.014, bayD + 0.4, PALETTE.slate);

  // 2. Two-post hydraulic vehicle lift + floor ramp tracks (matches animate.js tire lift!)
  for (const s of [-1, 1]) {
    b.box(s * 0.86, GROUND_Y + 0.12, 0, 0.42, 0.11, 3.8, SERVICE_AMBER);
    // Lift steel posts (tier 2+)
    if (lv >= 2) {
      b.box(s * 1.56, GROUND_Y + 1.35, -0.15, 0.18, 2.6, 0.2, lv >= 5 ? SERVICE_AMBER : PALETTE.anthracite);
      b.box(s * 1.32, GROUND_Y + 0.36, -0.15, 0.48, 0.1, 0.16, PALETTE.steel);
    }
  }

  // 3. Semi-open steel & masonry workshop walls
  const wallT = 0.28;
  for (const s of [-1, 1]) {
    const wx = s * (halfW - wallT / 2);
    b.soft(wx, GROUND_Y + wallH / 2, 0, wallT, wallH, bayD, PALETTE.plaster);
    b.box(wx, GROUND_Y + 0.48, 0, wallT + 0.06, 0.96, bayD + 0.04, PALETTE.slate);
    if (lv >= 3) {
      // High workshop clerestory windows on side walls
      b.windowSide(wx + s * (wallT / 2), GROUND_Y + 2.45, 0, bayD - 1.1, 0.96, s, {
        mullions: 2,
      });
    }
  }

  // Side workshop equipment inside the sheltered bays (keeps center 2.5 m clear for cars!)
  // Right wall (+X): tire rack + neat tire stack
  tireRack(b, halfW - 0.56, GROUND_Y + 0.07, -0.5, lv >= 4 ? 2 : 1);
  tireStack(b, halfW - 0.62, GROUND_Y + 0.07, halfD - 0.6, lv >= 5 ? 4 : 3);

  // Left wall (-X): red rolling tool cabinet + air compressor
  b.soft(-halfW + 0.58, GROUND_Y + 0.54, halfD - 0.9, 0.54, 0.94, 0.72, TOOL_RED);
  b.box(-halfW + 0.58, GROUND_Y + 1.03, halfD - 0.9, 0.58, 0.06, 0.76, PALETTE.anthracite);
  // Horizontal blue air compressor tank
  b.cyl(-halfW + 0.56, GROUND_Y + 0.48, -halfD + 1.0, 0.24, 0.24, 1.05, COMPRESSOR_BLUE, 10, Math.PI / 2, 0, 0);
  b.box(-halfW + 0.56, GROUND_Y + 0.76, -halfD + 1.0, 0.24, 0.22, 0.34, PALETTE.anthracite);

  // 4. Sub-upgrades mounted cleanly along workshop walls/apron
  // tire_nitrogen: green nitrogen inflation cylinder cabinet
  if (nitrogen > 0) {
    const nx = -halfW + 0.56;
    b.soft(nx, GROUND_Y + 0.72, 0.35, 0.46, 1.32, 0.48, NITRO_GREEN);
    b.box(nx + 0.24, GROUND_Y + 1.05, 0.35, 0.04, 0.26, 0.3, PALETTE.anthracite);
    if (nitrogen >= 2) {
      b.cyl(nx, GROUND_Y + 0.65, -0.18, 0.16, 0.16, 1.18, NITRO_GREEN, 8);
    }
  }
  // tire_oilChange: oil drum & drain stand
  if (oilChange > 0) {
    const ox = halfW - 0.56;
    for (let i = 0; i < Math.min(2, oilChange); i++) {
      b.cyl(ox, GROUND_Y + 0.52, -halfD + 0.75 + i * 0.62, 0.24, 0.24, 0.88, i ? SERVICE_AMBER : PALETTE.anthracite, 10);
    }
  }
  // tire_balancing: precision wheel balancing machine with hood & screen
  if (balancing > 0) {
    const bx = -halfW + 0.62;
    const bz = halfD + 0.68;
    b.soft(bx, GROUND_Y + 0.54, bz, 0.64, 0.92, 0.64, PALETTE.concreteLight);
    b.box(bx, GROUND_Y + 1.12, bz - 0.06, 0.58, 0.38, 0.48, SERVICE_AMBER);
    b.box(bx, GROUND_Y + 1.18, bz + 0.22, 0.36, 0.24, 0.04, PALETTE.anthracite);
  }

  // 5. Roof & workshop fascia (industrial clean profile)
  const roofBase = GROUND_Y + wallH;
  b.soft(0, roofBase + 0.26, 0, bayW + 0.44, 0.52, bayD + 0.46, SERVICE_AMBER);
  b.box(0, roofBase + 0.54, 0, bayW + 0.2, 0.14, bayD + 0.2, PALETTE.anthracite);
  if (lv >= 4) {
    b.hvacUnit(1.2, roofBase + 0.6, -0.8, { w: 1.05, h: 0.52, d: 0.82 });
  }
  if (lv >= 6) {
    // Raised daylight roof monitor for professional workshop look
    b.soft(0, roofBase + 0.84, 0.2, bayW - 1.4, 0.48, bayD - 2.4, PALETTE.anthracite);
    b.interior(0, roofBase + 0.84, (bayD - 2.4) / 2 + 0.22, bayW - 1.7, 0.3, 0.04);
    b.glass(0, roofBase + 0.84, (bayD - 2.4) / 2 + 0.25, bayW - 1.65, 0.32, 0.04);
  }

  // Ceiling work lights (off by day, controlled emissive at night)
  b.lightFixture(0, roofBase - 0.04, halfD - 0.55, "downlight", { w: 2.2 });
  if (lv >= 4) b.lightFixture(0, roofBase - 0.04, -halfD + 0.55, "downlight", { w: 2.2 });

  b.signBoard({
    text: lv >= 6 ? "PRO LASTİK & SERVİS" : lv >= 3 ? "LASTİK & BAKIM" : "LASTİK SERVİS",
    variant: "dark",
    x: 0,
    y: roofBase + 0.26,
    z: halfD + 0.25,
    w: Math.min(4.6, bayW - 0.35),
    h: 0.44,
    fontSize: 42,
  });

  return {
    meta: {
      roofY: roofBase + 0.62,
      height: roofBase + (lv >= 6 ? 1.15 : 0.72),
      starY: roofBase + 0.88,
      starZ: halfD + 0.26,
    },
  };
}

export function createTireService(originX = -19, originZ = -20, options = {}) {
  let subUpgrades = {
    tire_nitrogen: Number(options.tire_nitrogen || 0),
    tire_oilChange: Number(options.tire_oilChange || 0),
    tire_balancing: Number(options.tire_balancing || 0),
  };

  const tiers = Array.from({ length: 8 }, () => (b, ctx) =>
    buildTireServiceTier(b, ctx, () => subUpgrades),
  );

  const controller = createBuilding({
    id: "tireService",
    tiers,
    footprint: { w: 6, d: 12 },
    entry: [0, 5.5],
    servicePoints: [[0, 0]],
    origin: [originX, originZ],
    standalone: Boolean(options.standalone),
    level: options.level ?? 1,
    quality: options.quality ?? "high",
    brandHex: options.brandHex ?? "#c83c35",
    tone: options.tone ?? "warm",
    pool: options.pool ?? getSharedPool(),
  });

  let subSig = JSON.stringify(subUpgrades);
  return {
    ...controller,
    setUpgrades(next = {}) {
      const merged = {
        tire_nitrogen: Number(next.tire_nitrogen || 0),
        tire_oilChange: Number(next.tire_oilChange || 0),
        tire_balancing: Number(next.tire_balancing || 0),
      };
      const sig = JSON.stringify(merged);
      if (sig === subSig) return false;
      subUpgrades = merged;
      subSig = sig;
      controller.refresh();
      return true;
    },
  };
}
