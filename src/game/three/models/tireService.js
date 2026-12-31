import { bayFacade } from "./levelDetails.js";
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

// Architectural family accents for Tire Service (9I.3-D)
const AEGEAN_WALL = 0xf5edde;
const AEGEAN_STONE = 0xe1d4bd;
const AEGEAN_WOOD = 0xb57b4a;
const AEGEAN_TURQ = 0x267c78;
const AEGEAN_CANVAS = 0xfaf6ec;

const URBAN_WALL = 0xdce2e7;
const URBAN_DARK = 0x28313a;
const URBAN_METAL = 0x8f9ca8;

const ANATOLIA_WALL = 0xe3d1b5;
const ANATOLIA_BRICK = 0x8e4c36;
const ANATOLIA_STONE = 0xb89f7d;
const ANATOLIA_TIMBER = 0x563622;
const ANATOLIA_TILE = 0x9e4830;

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

  const portalStyle = b.partStyle("portal");
  const fasciaStyle = b.partStyle("fascia");

  const bayW = lv >= 5 ? 5.4 : 5.0;
  const bayD = lv >= 7 ? 7.4 : lv >= 5 ? 6.6 : lv >= 3 ? 5.8 : 5.0;
  const wallH = lv >= 5 ? 3.85 : 3.55;
  const halfW = bayW / 2;
  const halfD = bayD / 2;

  // 1. Heavy workshop concrete floor slab
  b.box(0, GROUND_Y + 0.035, 0, bayW + 0.36, 0.07, Math.min(10.6, bayD + 2.8), PALETTE.concrete);
  b.box(0, GROUND_Y + 0.074, 0, 2.75, 0.014, bayD + 0.4, PALETTE.slate);

  // 2. Two-post hydraulic vehicle lift + floor ramp tracks
  for (const s of [-1, 1]) {
    b.box(s * 0.86, GROUND_Y + 0.12, 0, 0.42, 0.11, 3.8, SERVICE_AMBER);
    if (lv >= 2) {
      b.box(s * 1.56, GROUND_Y + 1.35, -0.15, 0.18, 2.6, 0.2, lv >= 5 ? SERVICE_AMBER : PALETTE.anthracite);
      b.box(s * 1.32, GROUND_Y + 0.36, -0.15, 0.48, 0.1, 0.16, PALETTE.steel);
    }
  }

  // 3. Semi-open service workshop walls & portal opening surround
  const wallT = 0.28;
  const wallCol =
    portalStyle === "aegean"
      ? AEGEAN_WALL
      : portalStyle === "urban"
        ? URBAN_WALL
        : portalStyle === "anatolia"
          ? ANATOLIA_WALL
          : PALETTE.plaster;
  const dadoCol =
    portalStyle === "aegean"
      ? AEGEAN_STONE
      : portalStyle === "urban"
        ? URBAN_DARK
        : portalStyle === "anatolia"
          ? ANATOLIA_BRICK
          : PALETTE.slate;
  const winFrameCol =
    portalStyle === "aegean"
      ? AEGEAN_WOOD
      : portalStyle === "urban"
        ? URBAN_DARK
        : portalStyle === "anatolia"
          ? ANATOLIA_TIMBER
          : PALETTE.anthracite;

  for (const s of [-1, 1]) {
    const wx = s * (halfW - wallT / 2);
    b.soft(wx, GROUND_Y + wallH / 2, 0, wallT, wallH, bayD, wallCol);
    b.box(wx, GROUND_Y + 0.48, 0, wallT + 0.06, 0.96, bayD + 0.04, dadoCol);
    if (portalStyle === "aegean") {
      b.box(wx, GROUND_Y + 0.98, 0, wallT + 0.1, 0.08, bayD + 0.08, AEGEAN_CANVAS);
      for (const ez of [-halfD - 0.03, halfD + 0.03]) {
        b.box(wx, GROUND_Y + wallH / 2, ez, 0.36, wallH + 0.08, 0.24, AEGEAN_WOOD);
      }
    } else if (portalStyle === "urban") {
      b.box(wx + s * 0.16, GROUND_Y + 1.0, 0, 0.05, 0.06, bayD + 0.04, URBAN_METAL);
      for (const ez of [-halfD - 0.02, halfD + 0.02]) {
        b.box(wx, GROUND_Y + wallH / 2, ez, 0.24, wallH + 0.04, 0.2, URBAN_DARK);
        b.box(wx + s * 0.13, GROUND_Y + wallH / 2, ez, 0.05, wallH, 0.22, URBAN_METAL);
      }
    } else if (portalStyle === "anatolia") {
      b.box(wx, GROUND_Y + 1.0, 0, wallT + 0.14, 0.12, bayD + 0.1, ANATOLIA_STONE);
      for (const ez of [-halfD - 0.04, halfD + 0.04]) {
        b.box(wx, GROUND_Y + 0.56, ez, 0.42, 1.12, 0.34, ANATOLIA_BRICK);
        b.box(wx, GROUND_Y + wallH / 2 + 0.5, ez, 0.34, wallH - 1.0, 0.28, ANATOLIA_TIMBER);
      }
    }
    if (lv >= 3) {
      b.windowSide(wx + s * (wallT / 2), GROUND_Y + 2.45, 0, bayD - 1.1, 0.96, s, {
        mullions: 2,
        frameColor: winFrameCol,
      });
    }
  }

  // Side workshop equipment inside the sheltered bays (keeps center 2.5 m clear for cars!)
  tireRack(b, halfW - 0.56, GROUND_Y + 0.07, -0.5, lv >= 4 ? 2 : 1);
  tireStack(b, halfW - 0.62, GROUND_Y + 0.07, halfD - 0.6, lv >= 5 ? 4 : 3);

  b.soft(-halfW + 0.58, GROUND_Y + 0.54, halfD - 0.9, 0.54, 0.94, 0.72, TOOL_RED);
  b.box(-halfW + 0.58, GROUND_Y + 1.03, halfD - 0.9, 0.58, 0.06, 0.76, PALETTE.anthracite);
  b.cyl(-halfW + 0.56, GROUND_Y + 0.48, -halfD + 1.0, 0.24, 0.24, 1.05, COMPRESSOR_BLUE, 10, Math.PI / 2, 0, 0);
  b.box(-halfW + 0.56, GROUND_Y + 0.76, -halfD + 1.0, 0.24, 0.22, 0.34, PALETTE.anthracite);

  // 4. Sub-upgrades
  if (nitrogen > 0) {
    const nx = -halfW + 0.56;
    b.soft(nx, GROUND_Y + 0.72, 0.35, 0.46, 1.32, 0.48, NITRO_GREEN);
    b.box(nx + 0.24, GROUND_Y + 1.05, 0.35, 0.04, 0.26, 0.3, PALETTE.anthracite);
    if (nitrogen >= 2) {
      b.cyl(nx, GROUND_Y + 0.65, -0.18, 0.16, 0.16, 1.18, NITRO_GREEN, 8);
    }
  }
  if (oilChange > 0) {
    const ox = halfW - 0.56;
    for (let i = 0; i < Math.min(2, oilChange); i++) {
      b.cyl(ox, GROUND_Y + 0.52, -halfD + 0.75 + i * 0.62, 0.24, 0.24, 0.88, i ? SERVICE_AMBER : PALETTE.anthracite, 10);
    }
  }
  if (balancing > 0) {
    const bx = -halfW + 0.62;
    const bz = halfD + 0.68;
    b.soft(bx, GROUND_Y + 0.54, bz, 0.64, 0.92, 0.64, PALETTE.concreteLight);
    b.box(bx, GROUND_Y + 1.12, bz - 0.06, 0.58, 0.38, 0.48, SERVICE_AMBER);
    b.box(bx, GROUND_Y + 1.18, bz + 0.22, 0.36, 0.24, 0.04, PALETTE.anthracite);
  }

  // 5. Roof & workshop fascia (family-distinct cornice & monitor trim)
  const roofBase = GROUND_Y + wallH;
  if (fasciaStyle === "aegean") {
    b.soft(0, roofBase + 0.26, 0, bayW + 0.48, 0.52, bayD + 0.48, AEGEAN_CANVAS);
    b.box(0, roofBase + 0.08, halfD + 0.25, bayW + 0.52, 0.12, 0.08, AEGEAN_TURQ);
    b.box(0, roofBase + 0.56, 0, bayW + 0.58, 0.12, bayD + 0.58, AEGEAN_WOOD);
  } else if (fasciaStyle === "urban") {
    b.box(0, roofBase + 0.24, 0, bayW + 0.7, 0.46, bayD + 0.66, URBAN_DARK);
    b.box(0, roofBase + 0.49, 0, bayW + 0.74, 0.07, bayD + 0.7, URBAN_METAL);
    b.box(0, roofBase + 0.04, halfD + 0.34, bayW + 0.72, 0.06, 0.06, URBAN_METAL);
  } else if (fasciaStyle === "anatolia") {
    b.box(0, roofBase + 0.26, 0, bayW + 0.78, 0.5, bayD + 0.74, ANATOLIA_TIMBER);
    b.box(0, roofBase + 0.6, 0, bayW + 0.48, 0.24, bayD + 0.46, ANATOLIA_TILE);
  } else {
    b.soft(0, roofBase + 0.26, 0, bayW + 0.44, 0.52, bayD + 0.46, SERVICE_AMBER);
    b.box(0, roofBase + 0.54, 0, bayW + 0.2, 0.14, bayD + 0.2, PALETTE.anthracite);
  }
  if (lv >= 4) {
    b.hvacUnit(1.2, roofBase + 0.62, -0.8, { w: 1.05, h: 0.52, d: 0.82 });
  }
  if (lv >= 6) {
    const monCol =
      fasciaStyle === "aegean"
        ? AEGEAN_WOOD
        : fasciaStyle === "urban"
          ? URBAN_DARK
          : fasciaStyle === "anatolia"
            ? ANATOLIA_TIMBER
            : PALETTE.anthracite;
    b.soft(0, roofBase + 0.84, 0.2, bayW - 1.4, 0.48, bayD - 2.4, monCol);
    b.interior(0, roofBase + 0.84, (bayD - 2.4) / 2 + 0.22, bayW - 1.7, 0.3, 0.04);
    b.glass(0, roofBase + 0.84, (bayD - 2.4) / 2 + 0.25, bayW - 1.65, 0.32, 0.04);
  }

  // Ceiling work lights
  b.lightFixture(0, roofBase - 0.04, halfD - 0.55, "downlight", { w: 2.2 });
  if (lv >= 4) b.lightFixture(0, roofBase - 0.04, -halfD + 0.55, "downlight", { w: 2.2 });

  const signZ =
    fasciaStyle === "urban"
      ? halfD + 0.37
      : fasciaStyle === "anatolia"
        ? halfD + 0.39
        : halfD + 0.26;
  b.signBoard({
    text: lv >= 6 ? "PRO LASTİK & SERVİS" : lv >= 3 ? "LASTİK & BAKIM" : "LASTİK SERVİS",
    variant: fasciaStyle === "aegean" ? "light" : "dark",
    x: 0,
    y: roofBase + 0.26,
    z: signZ,
    w: Math.min(4.6, bayW - 0.35),
    h: 0.44,
    fontSize: 42,
  });

  bayFacade(b, lv, bayW, bayD, roofBase, false);
  return {
    meta: {
      roofY: roofBase + 0.62,
      height: roofBase + (lv >= 6 ? 1.86 : lv >= 3 ? 1.56 : 0.72),
      starY: roofBase + (lv >= 3 ? 2 : 0.88),
      starZ: signZ + 0.02,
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
    architecture: options.architecture,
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
