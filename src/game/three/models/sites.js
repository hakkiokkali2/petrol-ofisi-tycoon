import {
  GROUND_Y,
  PALETTE,
  createBuilding,
  getSharedPool,
} from "./shared.js";

// ============================================================================
// Remaining Rear, Utility & Hospitality Facilities (Built on models/shared.js)
// - fuelSilo (5 levels, 10x10), driverRest (5 levels, 10x10),
//   detailGarage (5 levels, 10x10), greenPark (5 levels, 10x10),
//   helipad (3 levels, 10x10), parkingLot (5 levels, 18x10),
//   airWater (3 levels, 10x10).
// - Strict Z-layer discipline:
//     ground = 0.04 | asphalt/pad = 0.065 | markings = 0.085
// - Zero PointLights, standalone preview ready, full attach & tintGroup support.
// ============================================================================

const GRASS_GREEN = 0x76a35e;
const WATER_BLUE = 0x4b99b0;
const ASPHALT = 0x73797f;

// ----------------------------------------------------------------------------
// 1. FUEL SILO (5 levels, 10 x 10 m)
// ----------------------------------------------------------------------------
function buildFuelSiloTier(b, ctx) {
  const lv = ctx.level;
  const baseY = b.plinth(8.6, 8.2, 0.2, {
    topColor: PALETTE.concrete,
    edgeColor: PALETTE.concreteDark,
  });

  // Cylindrical silos scale in count & height across levels 1..5
  const coords =
    lv >= 4
      ? [
          [-2.0, -1.6],
          [2.0, -1.6],
          [-2.0, 1.4],
          [2.0, 1.4],
        ]
      : lv >= 3
        ? [
            [-2.2, -1.4],
            [0, -1.4],
            [2.2, -1.4],
          ]
        : [
            [-1.9, -1.2],
            [1.9, -1.2],
          ];
  const r = lv >= 4 ? 1.38 : 1.52;
  const h = 3.2 + lv * 0.42;

  for (const [sx, sz] of coords) {
    b.cyl(sx, baseY + h / 2, sz, r, r, h, PALETTE.plasterLight, 14);
    b.brand(sx, baseY + h * 0.68, sz, r * 2.04, 0.38, r * 2.04);
    b.cyl(sx, baseY + h + 0.16, sz, r * 0.88, r, 0.32, PALETTE.steel, 14);
  }

  // Industrial catwalk & pipe bridge connecting silos on L2+
  if (lv >= 2) {
    b.box(0, baseY + h + 0.34, coords[0][1], 4.6, 0.08, 0.72, PALETTE.anthracite);
    b.railing(-2.2, coords[0][1] + 0.34, 2.2, coords[0][1] + 0.34, baseY + h + 0.38, {
      h: 0.75,
      glass: false,
      color: PALETTE.warmBrass,
    });
  }

  // Manifold valve house at front
  b.soft(0, baseY + 0.75, 3.1, 3.2, 1.4, 1.0, PALETTE.slate);
  b.fixture(0, baseY + 1.25, 3.62, 1.2, 0.08, 0.04);
  b.signBoard({
    text: "YAKIT SİLOSU",
    variant: "dark",
    x: 0,
    y: baseY + 0.82,
    z: 3.62,
    w: 2.9,
    h: 0.48,
    fontSize: 44,
  });

  return { meta: { roofY: baseY + h + 0.4, height: baseY + h + 1.1 } };
}

export function createFuelSilo(originX = -10, originZ = -41, options = {}) {
  return createBuilding({
    id: "fuelSilo",
    tiers: Array.from({ length: 5 }, () => buildFuelSiloTier),
    footprint: { w: 10, d: 10 },
    entry: [0, 4.45],
    servicePoints: [[0, 4.45]],
    origin: [originX, originZ],
    standalone: Boolean(options.standalone),
    level: options.level ?? 1,
    quality: options.quality ?? "high",
    brandHex: options.brandHex ?? "#c83c35",
    tone: options.tone ?? "warm",
    pool: options.pool ?? getSharedPool(),
  });
}

// ----------------------------------------------------------------------------
// 2. DRIVER REST FACILITY (5 levels, 10 x 10 m)
// ----------------------------------------------------------------------------
function buildDriverRestTier(b, ctx) {
  const lv = ctx.level;
  const floors = lv >= 3 ? 2 : 1;
  const w = lv >= 4 ? 8.2 : 7.6;
  const d = 4.8;
  const fh = 2.85;
  const zMid = -1.2;
  const zFront = zMid + d / 2;

  const baseY = b.plinth(8.8, 7.6, 0.2, {
    z: -0.2,
    topColor: PALETTE.concreteLight,
    edgeColor: PALETTE.concreteDark,
  });

  for (let f = 0; f < floors; f++) {
    const fy = baseY + f * (fh + 0.2);
    b.soft(0, fy + fh / 2, zMid, w, fh, d, f === 0 ? PALETTE.plaster : PALETTE.plasterLight);
    if (f === 0) {
      b.box(0, fy + 0.36, zMid, w + 0.08, 0.72, d + 0.08, PALETTE.wood);
      b.door(0, fy, zFront, { w: 1.75, h: 2.28 });
      b.canopy(0, fy + 2.52, zFront, 2.8, 1.05, {
        thickness: 0.16,
        woodSoffit: true,
        underLight: true,
      });
      b.windowFront(-2.45, fy + 1.5, zFront, 1.85, 1.35, { mullions: 1 });
      b.windowFront(2.45, fy + 1.5, zFront, 1.85, 1.35, { mullions: 1 });
    } else {
      b.soft(0, fy - 0.1, zMid + 0.3, w + 0.32, 0.2, d + 0.85, PALETTE.anthracite);
      b.windowFront(-2.2, fy + 1.48, zFront, 2.2, 1.38, { mullions: 1, lit: true });
      b.windowFront(2.2, fy + 1.48, zFront, 2.2, 1.38, { mullions: 1, lit: lv >= 4 });
      b.railing(-w / 2, zFront + 0.68, w / 2, zFront + 0.68, fy, {
        h: 0.82,
        glass: lv >= 4,
      });
    }
    b.windowSide(-w / 2, fy + 1.48, zMid + 0.1, 2.1, 1.32, -1, { mullions: 1 });
  }

  const topY = baseY + floors * fh + (floors - 1) * 0.2;
  const roofY = b.roofTrim(0, topY, zMid, w + 0.42, d + 0.42, { h: 0.26 });
  b.brand(0, topY + 0.13, zFront + 0.23, w + 0.44, 0.1, 0.05);
  b.hvacUnit(-2.2, roofY, zMid - 0.8, { w: 1.05, h: 0.52, d: 0.8 });

  // Outdoor rest benches for truck drivers
  for (const bx of [-2.7, 2.7]) {
    b.box(bx, baseY + 0.45, zFront + 1.35, 1.5, 0.08, 0.46, PALETTE.wood);
    b.box(bx, baseY + 0.72, zFront + 1.15, 1.5, 0.46, 0.07, PALETTE.wood);
    b.planter(bx + (bx < 0 ? -1.05 : 1.05), baseY, zFront + 0.55, { size: 0.56 });
  }

  b.soft(0, topY + 0.52, zFront + 0.12, 5.0, 0.64, 0.28, PALETTE.anthracite);
  b.signBoard({
    text: "ŞOFÖR DİNLENME",
    variant: "dark",
    x: 0,
    y: topY + 0.52,
    z: zFront + 0.27,
    w: 4.7,
    h: 0.54,
    fontSize: 44,
  });

  return { meta: { roofY, height: topY + 0.9 } };
}

export function createDriverRest(originX = -20, originZ = -41, options = {}) {
  return createBuilding({
    id: "driverRest",
    tiers: Array.from({ length: 5 }, () => buildDriverRestTier),
    footprint: { w: 10, d: 10 },
    entry: [0, 4.45],
    servicePoints: [[0, 4.45]],
    origin: [originX, originZ],
    standalone: Boolean(options.standalone),
    level: options.level ?? 1,
    quality: options.quality ?? "high",
    brandHex: options.brandHex ?? "#c83c35",
    tone: options.tone ?? "warm",
    pool: options.pool ?? getSharedPool(),
  });
}

// ----------------------------------------------------------------------------
// 3. VIP DETAILING & CERAMIC GARAGE (5 levels, 10 x 10 m)
// ----------------------------------------------------------------------------
function buildDetailGarageTier(b, ctx) {
  const lv = ctx.level;
  const w = lv >= 3 ? 8.4 : 7.6;
  const d = 5.2;
  const h = lv >= 4 ? 3.8 : 3.45;
  const zMid = -1.1;
  const zFront = zMid + d / 2;

  const baseY = b.plinth(9.0, 8.2, 0.18, {
    z: -0.2,
    topColor: PALETTE.slate,
    edgeColor: PALETTE.anthracite,
  });

  // Sleek dark boutique garage volume + aluminum trim
  b.soft(0, baseY + h / 2, zMid, w, h, d, PALETTE.anthracite);
  b.box(0, baseY + h - 0.18, zMid, w + 0.12, 0.18, d + 0.12, PALETTE.aluminum);

  // Wide glazed detailing bay doors (single wide bay L1-2, twin studio bays L3-5)
  if (lv <= 2) {
    b.curtainWall(-0.9, baseY + 0.06, zFront, 3.8, 2.7, { cols: 3, rows: 2 });
    b.windowFront(2.3, baseY + 1.5, zFront, 1.85, 1.8, { mullions: 1 });
  } else {
    b.curtainWall(-2.05, baseY + 0.06, zFront, 3.2, 2.75, { cols: 2, rows: 2 });
    b.curtainWall(2.05, baseY + 0.06, zFront, 3.2, 2.75, { cols: 2, rows: 2 });
  }
  b.windowSide(-w / 2, baseY + 1.75, zMid + 0.2, 3.0, 1.9, -1, { mullions: 2 });

  // Clean approach alignment rails at y = 0.085 (zero Z-fighting)
  for (const s of [-1, 1]) {
    b.box(s * 1.12, 0.085, zFront + 1.55, 0.18, 0.015, 2.8, PALETTE.warmBrass);
  }

  b.canopy(0, baseY + h - 0.35, zFront, w + 0.1, 0.95, {
    thickness: 0.16,
    brandStripe: true,
    underLight: true,
  });

  const roofY = b.roofTrim(0, baseY + h, zMid, w + 0.4, d + 0.4, { h: 0.26 });
  b.hvacUnit(2.4, roofY, zMid - 0.8, { w: 1.1, h: 0.54, d: 0.85 });

  b.soft(0, baseY + h + 0.5, zFront + 0.1, 5.4, 0.66, 0.28, PALETTE.anthracite);
  b.signBoard({
    text: lv >= 4 ? "VIP SERAMİK & DETAY" : "DETAY GARAJI",
    variant: "dark",
    x: 0,
    y: baseY + h + 0.5,
    z: zFront + 0.25,
    w: 5.1,
    h: 0.54,
    fontSize: 40,
  });

  return { meta: { roofY, height: baseY + h + 0.9 } };
}

export function createDetailGarage(originX = -30, originZ = -41, options = {}) {
  return createBuilding({
    id: "detailGarage",
    tiers: Array.from({ length: 5 }, () => buildDetailGarageTier),
    footprint: { w: 10, d: 10 },
    entry: [0, 4.45],
    servicePoints: [[0, 4.45]],
    origin: [originX, originZ],
    standalone: Boolean(options.standalone),
    level: options.level ?? 1,
    quality: options.quality ?? "high",
    brandHex: options.brandHex ?? "#c83c35",
    tone: options.tone ?? "warm",
    pool: options.pool ?? getSharedPool(),
  });
}

// ----------------------------------------------------------------------------
// 4. GREEN PARK (5 levels, 10 x 10 m)
// ----------------------------------------------------------------------------
function buildGreenParkTier(b, ctx) {
  const lv = ctx.level;
  // Clean layered grass lawn at y = 0.065 + stone walking path at y = 0.085
  b.box(0, GROUND_Y + 0.0125, 0, 9.2, 0.025, 9.2, GRASS_GREEN);
  b.box(0, 0.085, 0, 1.8, 0.012, 8.8, PALETTE.concreteLight);
  b.box(0, 0.085, 0, 8.8, 0.012, 1.8, PALETTE.concreteLight);
  b.cyl(0, 0.085, 0, 1.85, 1.85, 0.014, PALETTE.concreteLight, 14);

  // Corner trees (grow fuller with level)
  const trees =
    lv >= 3
      ? [
          [-3.2, -3.0],
          [3.2, -3.0],
          [-3.2, 2.8],
          [3.2, 2.8],
        ]
      : [
          [-3.0, -2.6],
          [3.0, -2.6],
        ];
  for (const [tx, tz] of trees) {
    b.cyl(tx, GROUND_Y + 0.95, tz, 0.16, 0.22, 1.8, PALETTE.woodDark, 8);
    b.bush(tx, GROUND_Y + 2.35, tz, 1.25 + lv * 0.06, PALETTE.foliage);
    if (b.quality !== "low") {
      b.bush(tx + 0.55, GROUND_Y + 2.0, tz + 0.35, 0.78, PALETTE.foliageMid);
    }
  }

  // Wooden park benches
  for (const [bx, bz, ry] of [
    [-2.4, 0, Math.PI / 2],
    [2.4, 0, -Math.PI / 2],
  ]) {
    b.box(bx, GROUND_Y + 0.46, bz, 1.55, 0.08, 0.48, PALETTE.wood, 0, ry, 0);
    b.box(bx + (bx < 0 ? -0.2 : 0.2), GROUND_Y + 0.72, bz, 1.55, 0.44, 0.07, PALETTE.wood, 0, ry, 0);
  }

  // Centerpiece: stone fountain on L4+, timber pergola on L3, flower bed on L1-2
  if (lv >= 4) {
    b.cyl(0, GROUND_Y + 0.24, 0, 1.25, 1.32, 0.42, PALETTE.concrete, 12);
    b.cyl(0, GROUND_Y + 0.46, 0, 1.12, 1.12, 0.06, WATER_BLUE, 12);
    b.cyl(0, GROUND_Y + 0.88, 0, 0.22, 0.26, 0.82, PALETTE.concreteLight, 10);
    b.cyl(0, GROUND_Y + 1.3, 0, 0.62, 0.42, 0.16, PALETTE.plasterLight, 10);
  } else if (lv >= 3) {
    for (const sx of [-1.2, 1.2]) {
      for (const sz of [-1.2, 1.2]) {
        b.box(sx, GROUND_Y + 1.28, sz, 0.12, 2.5, 0.12, PALETTE.woodDark);
      }
    }
    for (let i = -2; i <= 2; i++) {
      b.box(i * 0.56, GROUND_Y + 2.58, 0, 0.14, 0.12, 2.75, PALETTE.woodLight);
    }
  } else {
    b.cyl(0, GROUND_Y + 0.2, 0, 1.15, 1.2, 0.34, PALETTE.wood, 10);
    b.bush(0, GROUND_Y + 0.78, 0, 0.58, PALETTE.foliageLight);
  }

  // Subtle park bollards
  for (const [lx, lz] of [
    [-1.4, 3.8],
    [1.4, 3.8],
  ]) {
    b.lightFixture(lx, GROUND_Y + 0.03, lz, "bollard");
  }

  return { meta: { roofY: 2.6, height: 3.4 } };
}

export function createGreenPark(originX = -40, originZ = -41, options = {}) {
  return createBuilding({
    id: "greenPark",
    tiers: Array.from({ length: 5 }, () => buildGreenParkTier),
    footprint: { w: 10, d: 10 },
    entry: [0, 4.2],
    servicePoints: [[0, 0]],
    origin: [originX, originZ],
    standalone: Boolean(options.standalone),
    level: options.level ?? 1,
    quality: options.quality ?? "high",
    brandHex: options.brandHex ?? "#c83c35",
    tone: options.tone ?? "warm",
    pool: options.pool ?? getSharedPool(),
  });
}

// ----------------------------------------------------------------------------
// 5. VIP HELIPAD (3 levels, 10 x 10 m)
// ----------------------------------------------------------------------------
function buildHelipadTier(b, ctx) {
  const lv = ctx.level;
  // Strict layered pad: tarmac at 0.065, markings at 0.085 (zero Z-fighting!)
  b.cyl(0, GROUND_Y + 0.0125, 0, 4.5, 4.65, 0.025, PALETTE.anthracite, 24);
  b.cyl(0, 0.085, 0, 3.65, 3.65, 0.012, PALETTE.warmBrass, 24);
  b.cyl(0, 0.09, 0, 3.32, 3.32, 0.012, PALETTE.anthracite, 24);
  // Crisp white "H" landing mark
  for (const s of [-1, 1]) {
    b.box(s * 1.15, 0.098, 0, 0.44, 0.01, 3.6, PALETTE.plasterLight);
  }
  b.box(0, 0.098, 0, 2.5, 0.01, 0.44, PALETTE.plasterLight);

  // Perimeter low aviation approach lights (controlled emissive at night)
  const count = lv >= 2 ? 8 : 4;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + Math.PI / 4;
    const lx = Math.cos(a) * 4.35;
    const lz = Math.sin(a) * 4.35;
    b.cyl(lx, GROUND_Y + 0.12, lz, 0.14, 0.16, 0.16, PALETTE.anthracite, 8);
    b.fixture(lx, GROUND_Y + 0.24, lz, 0.16, 0.1, 0.16);
  }

  // Aviation windsock mast in rear-left corner
  b.cyl(-4.2, GROUND_Y + 1.5, -4.1, 0.05, 0.07, 3.0, PALETTE.aluminum, 8);
  b.cone(-3.65, GROUND_Y + 2.85, -4.1, 0.22, 0.95, PALETTE.terracotta, 8, 0, 0, -Math.PI / 2);

  // Level 2+: VIP arrival shelter on rear edge
  if (lv >= 2) {
    b.canopy(0, GROUND_Y + 2.35, -4.65, 3.4, 1.0, {
      thickness: 0.14,
      color: PALETTE.anthracite,
      underLight: true,
    });
    for (const sx of [-1.5, 1.5]) {
      b.column(sx, GROUND_Y + 0.03, -4.4, 2.3, 0.08, { color: PALETTE.anthracite });
    }
    b.signBoard({
      text: "VIP HELİKOPTER",
      variant: "dark",
      x: 0,
      y: GROUND_Y + 2.38,
      z: -3.62,
      w: 3.1,
      h: 0.36,
      fontSize: 38,
    });
  }

  return { meta: { roofY: 2.5, height: 3.2 } };
}

export function createHelipad(originX = 46, originZ = 11, options = {}) {
  return createBuilding({
    id: "helipad",
    tiers: Array.from({ length: 3 }, () => buildHelipadTier),
    footprint: { w: 10, d: 10 },
    entry: [0, 0],
    servicePoints: [[0, 0]],
    origin: [originX, originZ],
    standalone: Boolean(options.standalone),
    level: options.level ?? 1,
    quality: options.quality ?? "high",
    brandHex: options.brandHex ?? "#c83c35",
    tone: options.tone ?? "warm",
    pool: options.pool ?? getSharedPool(),
  });
}

// ----------------------------------------------------------------------------
// 6. PARKING LOT (5 levels, 18 x 10 m)
// ----------------------------------------------------------------------------
function buildParkingLotTier(b, ctx) {
  const lv = ctx.level;
  // Clean asphalt surface at y = 0.065 (zero Z-fighting with ground 0.04)
  b.box(0, GROUND_Y + 0.0125, 0, 17.2, 0.025, 9.4, ASPHALT);

  // 6 parking slot dividers at y = 0.085 (aligned with animate.js slot X = 23.4 + slot * 2.64)
  for (let n = -3; n <= 3; n++) {
    b.box(n * 2.64, 0.085, 0, 0.1, 0.012, 5.6, PALETTE.plasterLight);
  }
  // Wheel stops along rear edge of bays
  for (let slot = 0; slot < 6; slot++) {
    const sx = -6.6 + slot * 2.64;
    b.box(sx, GROUND_Y + 0.09, -2.55, 1.5, 0.1, 0.18, PALETTE.concreteLight);
  }

  // Perimeter curb & corner planters
  b.box(0, GROUND_Y + 0.1, -4.65, 17.4, 0.14, 0.22, PALETTE.concreteLight);
  b.planter(-8.3, GROUND_Y + 0.03, -4.1, { size: 0.62, potColor: PALETTE.concreteDark });
  b.planter(8.3, GROUND_Y + 0.03, -4.1, { size: 0.62, potColor: PALETTE.concreteDark });

  // Level 2+: Entry valet booth + barrier arm at north-west corner (outside car tracks!)
  if (lv >= 2) {
    b.soft(-8.1, GROUND_Y + 1.1, 3.6, 1.2, 2.15, 1.4, PALETTE.plasterLight);
    b.box(-8.1, GROUND_Y + 2.25, 3.6, 1.36, 0.16, 1.56, PALETTE.anthracite);
    b.windowFront(-8.1, GROUND_Y + 1.38, 4.3, 0.85, 0.85, { mullions: 0 });
  }

  // Level 3+: Sleek shaded carport canopy over rear edge (open height 2.95 m clears all cars!)
  if (lv >= 3) {
    for (const cx of [-7.9, 0, 7.9]) {
      b.column(cx, GROUND_Y + 0.03, -3.75, 2.95, 0.12, { color: PALETTE.anthracite });
    }
    b.soft(0, GROUND_Y + 3.05, -2.2, 16.4, 0.2, 3.8, PALETTE.anthracite, 0.06);
    if (lv >= 4) {
      // Solar panels atop parking shade canopy
      for (let i = 0; i < 6; i++) {
        const px = -6.25 + i * 2.5;
        b.box(px, GROUND_Y + 3.24, -2.2, 2.15, 0.05, 2.4, PALETTE.solarFrame, 0.08);
        b.box(px, GROUND_Y + 3.27, -2.2, 2.02, 0.025, 2.25, PALETTE.solarCell, 0.08);
      }
    }
    b.lightFixture(-4.0, GROUND_Y + 2.92, -2.2, "downlight", { w: 1.8 });
    b.lightFixture(4.0, GROUND_Y + 2.92, -2.2, "downlight", { w: 1.8 });
  }

  // Compact parking sign post on north edge
  b.cyl(0, GROUND_Y + 1.65, -4.45, 0.08, 0.09, 3.2, PALETTE.anthracite, 8);
  b.soft(0, GROUND_Y + 3.4, -4.45, 3.6, 0.56, 0.22, PALETTE.anthracite);
  b.signBoard({
    text: "OTOPARK",
    variant: "dark",
    x: 0,
    y: GROUND_Y + 3.4,
    z: -4.33,
    w: 3.35,
    h: 0.46,
    fontSize: 48,
  });

  return { meta: { roofY: lv >= 3 ? 3.35 : 3.6, height: 3.8 } };
}

export function createParkingLot(originX = 30, originZ = 16, options = {}) {
  return createBuilding({
    id: "parkingLot",
    tiers: Array.from({ length: 5 }, () => buildParkingLotTier),
    footprint: { w: 18, d: 10 },
    entry: [0, -6],
    servicePoints: [[0, 0]],
    origin: [originX, originZ],
    standalone: Boolean(options.standalone),
    level: options.level ?? 1,
    quality: options.quality ?? "high",
    brandHex: options.brandHex ?? "#c83c35",
    tone: options.tone ?? "warm",
    pool: options.pool ?? getSharedPool(),
  });
}

// ----------------------------------------------------------------------------
// 7. AIR & WATER SERVICE STATION (3 levels, 10 x 10 m)
// ----------------------------------------------------------------------------
function buildAirWaterTier(b, ctx) {
  const lv = ctx.level;
  // Clean concrete service pad at y = 0.065 + bay stripe at y = 0.085 (leaves x=0 open for car!)
  b.box(0, GROUND_Y + 0.0125, 0, 8.6, 0.025, 8.4, PALETTE.concrete);
  b.box(0.6, 0.085, 0, 2.5, 0.012, 5.2, PALETTE.plasterLight);
  b.box(0.6, 0.089, 0, 2.26, 0.012, 4.96, PALETTE.concrete);

  // Raised equipment island on left (-X = -2.2) so vehicles stop cleanly at x = 0..+0.6
  const baseY = b.plinth(1.85, 4.4, 0.16, {
    x: -2.25,
    z: 0,
    topColor: PALETTE.concreteLight,
    edgeColor: PALETTE.concreteDark,
  });

  // Primary Air & Water tower cabinet
  const towers = lv >= 2 ? [-0.95, 0.95] : [0];
  for (const tz of towers) {
    b.soft(-2.25, baseY + 1.05, tz, 0.82, 2.05, 0.72, WATER_BLUE);
    b.box(-2.25, baseY + 1.98, tz, 0.86, 0.18, 0.76, PALETTE.anthracite);
    // Digital pressure gauge display facing car (+X)
    b.box(-1.82, baseY + 1.38, tz, 0.05, 0.44, 0.44, PALETTE.anthracite);
    b.fixture(-1.79, baseY + 1.42, tz, 0.02, 0.24, 0.3);
    // Coiled air/water hose reel
    b.cyl(-1.82, baseY + 0.78, tz, 0.24, 0.24, 0.12, PALETTE.anthracite, 10, 0, 0, Math.PI / 2);
  }

  // Protective bollards
  for (const bz of [-1.85, 1.85]) {
    b.cyl(-2.25, baseY + 0.36, bz, 0.07, 0.075, 0.72, PALETTE.warmBrass, 8);
  }

  // Level 2+: Compact shelter canopy over equipment island
  if (lv >= 2) {
    for (const cz of [-1.8, 1.8]) {
      b.column(-2.65, baseY, cz, 2.65, 0.09, { color: PALETTE.anthracite });
    }
    b.soft(-2.1, baseY + 2.72, 0, 2.1, 0.18, 4.3, PALETTE.anthracite);
    b.lightFixture(-2.1, baseY + 2.6, 0, "downlight", { w: 1.4 });
  }

  // Level 3: Mat-beater & windshield wash bucket stand
  if (lv >= 3 && b.quality !== "low") {
    b.soft(-2.25, baseY + 0.48, -1.75, 0.52, 0.92, 0.44, PALETTE.slate);
  }

  b.soft(-2.25, baseY + (lv >= 2 ? 3.05 : 2.38), 0, 0.28, 0.5, 3.0, PALETTE.anthracite);
  b.signBoard({
    text: "HAVA & SU",
    variant: "dark",
    x: -2.1,
    y: baseY + (lv >= 2 ? 3.05 : 2.38),
    z: 0,
    ry: Math.PI / 2,
    w: 2.8,
    h: 0.4,
    fontSize: 48,
  });

  return { meta: { roofY: baseY + (lv >= 2 ? 2.9 : 2.3), height: baseY + 3.3 } };
}

export function createAirWater(originX = 26, originZ = 30, options = {}) {
  return createBuilding({
    id: "airWater",
    tiers: Array.from({ length: 3 }, () => buildAirWaterTier),
    footprint: { w: 10, d: 10 },
    entry: [0, -4.5],
    servicePoints: [[0, 0]],
    origin: [originX, originZ],
    standalone: Boolean(options.standalone),
    level: options.level ?? 1,
    quality: options.quality ?? "high",
    brandHex: options.brandHex ?? "#c83c35",
    tone: options.tone ?? "warm",
    pool: options.pool ?? getSharedPool(),
  });
}
