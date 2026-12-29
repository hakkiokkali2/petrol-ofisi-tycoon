import {
  GROUND_Y,
  PALETTE,
  createBuilding,
  getSharedPool,
} from "./shared.js";

// ============================================================================
// 8-Level EV Fast Charging Station (Built on models/shared.js)
// - Fits strictly inside 6 x 12 m parcel ([-3, +3] x [-6, +6]).
// - Drive-through EV bay along Z (+Z entry -> -Z exit, car stops at z=0).
// - Natural muted emerald/slate palette (no sci-fi neon!).
// - Reflects ev_ultraDc, ev_canopyLounge, ev_smartGrid sub-upgrades.
// ============================================================================

const EV_GREEN = 0x2e7d63;
const EV_TEAL = 0x3b8686;

function chargerUnit(b, x, baseY, z, ultra = false, facingX = -1) {
  const h = ultra ? 2.25 : 1.95;
  const w = ultra ? 0.64 : 0.56;
  const d = ultra ? 0.72 : 0.62;
  // Base pedestal
  b.box(x, baseY + 0.08, z, w + 0.14, 0.16, d + 0.14, PALETTE.concreteDark);
  // Sleek light cabinet + natural green trim
  b.soft(x, baseY + h / 2 + 0.08, z, w, h, d, PALETTE.plasterLight);
  b.box(x, baseY + h + 0.1, z, w + 0.04, 0.12, d + 0.04, EV_GREEN);
  // Subtle illuminated status strip + digital kWh screen
  const sx = x + facingX * (w / 2 + 0.02);
  b.box(sx, baseY + 1.32, z, 0.04, 0.44, 0.42, PALETTE.anthracite);
  b.fixture(sx + facingX * 0.018, baseY + 1.36, z, 0.02, 0.26, 0.32);
  b.box(sx + facingX * 0.015, baseY + h - 0.06, z, 0.03, 0.08, d - 0.12, ultra ? EV_TEAL : EV_GREEN);

  // Charging cable & CCS2 plug holster looping cleanly along side
  const cx = x + facingX * (w / 2 + 0.08);
  b.box(cx, baseY + 1.0, z + 0.2, 0.08, 0.24, 0.1, PALETTE.anthracite);
  const pts = [
    [cx, baseY + 1.18, z - 0.14],
    [cx + facingX * 0.08, baseY + 0.85, z - 0.04],
    [cx + facingX * 0.1, baseY + 0.58, z + 0.08],
    [cx, baseY + 0.88, z + 0.18],
  ];
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0, z0] = pts[i - 1];
    const [x1, y1, z1] = pts[i];
    const dx = x1 - x0,
      dy = y1 - y0,
      dz = z1 - z0;
    const len = Math.hypot(dx, dy, dz);
    b.box(
      (x0 + x1) / 2,
      (y0 + y1) / 2,
      (z0 + z1) / 2,
      0.04,
      0.04,
      len + 0.02,
      PALETTE.anthracite,
      Math.atan2(-dy, Math.hypot(dx, dz)),
      Math.atan2(dx, dz),
      0,
    );
  }
}

function buildEvChargerTier(b, ctx, subRef) {
  const lv = ctx.level;
  const sub = subRef();
  const ultraDc = Number(sub.ev_ultraDc || 0);
  const canopyLounge = Number(sub.ev_canopyLounge || 0);
  const smartGrid = Number(sub.ev_smartGrid || 0);

  const bayW = lv >= 5 ? 5.2 : 4.8;
  const bayD = lv >= 6 ? 7.2 : lv >= 3 ? 6.2 : 5.4;
  const roofH = lv >= 5 ? 3.7 : 3.45;
  const halfW = bayW / 2;
  const halfD = bayD / 2;

  // 1. Clean concrete charging bay + green EV parking markings
  b.box(0, GROUND_Y + 0.03, 0, bayW + 0.4, 0.06, Math.min(10.6, bayD + 2.8), PALETTE.concrete);
  // Subtle green bay border & stylized bolt marker on pavement
  b.box(0, GROUND_Y + 0.066, 0, 2.55, 0.012, 4.9, EV_GREEN);
  b.box(0, GROUND_Y + 0.072, 0, 2.31, 0.012, 4.66, PALETTE.concreteLight);
  // Simple crisp lightning icon in center of bay
  b.box(-0.08, GROUND_Y + 0.08, 0.22, 0.24, 0.01, 0.62, EV_GREEN, 0, 0.35, 0);
  b.box(0.08, GROUND_Y + 0.08, -0.22, 0.24, 0.01, 0.62, EV_GREEN, 0, 0.35, 0);

  // Wheel stops
  b.box(0, GROUND_Y + 0.11, -2.05, 1.7, 0.1, 0.18, PALETTE.anthracite);

  // 2. Charger pedestals (always on right +X side; dual chargers on L4+ or ultraDc)
  const islandX = halfW - 0.52;
  b.plinth(0.95, bayD - 0.6, 0.14, {
    x: islandX,
    z: 0,
    topColor: PALETTE.concreteLight,
    edgeColor: PALETTE.concreteDark,
  });
  const baseY = GROUND_Y + 0.14;
  chargerUnit(b, islandX, baseY, lv >= 4 ? 0.9 : 0.3, ultraDc > 0 || lv >= 5, -1);
  if (lv >= 4 || ultraDc >= 2) {
    chargerUnit(b, islandX, baseY, -1.05, ultraDc > 0 || lv >= 6, -1);
  }

  // Protective bollards beside charger island
  for (const bz of [-halfD + 0.5, halfD - 0.5]) {
    b.cyl(islandX - 0.42, GROUND_Y + 0.42, bz, 0.06, 0.065, 0.72, PALETTE.anthracite, 8);
    b.cyl(islandX - 0.42, GROUND_Y + 0.72, bz, 0.065, 0.065, 0.1, EV_GREEN, 8);
  }

  // 3. Modern open steel canopy (grows from compact shelter to full solar carport)
  const hasFullCanopy = lv >= 2 || canopyLounge > 0;
  const colPositions = hasFullCanopy
    ? [
        [islandX, -halfD + 0.55],
        [islandX, halfD - 0.55],
        [-halfW + 0.32, -halfD + 0.55],
        [-halfW + 0.32, halfD - 0.55],
      ]
    : [
        [islandX, -halfD + 0.8],
        [islandX, halfD - 0.8],
      ];
  for (const [cx, cz] of colPositions) {
    b.column(cx, GROUND_Y + 0.06, cz, roofH, 0.12, { color: PALETTE.anthracite, square: true });
  }

  const roofBase = GROUND_Y + roofH;
  const canopyW = hasFullCanopy ? bayW + 0.25 : 2.3;
  const canopyX = hasFullCanopy ? 0 : islandX - 0.65;
  b.soft(canopyX, roofBase + 0.18, 0, canopyW, 0.32, bayD + 0.25, PALETTE.anthracite);
  b.box(canopyX, roofBase + 0.18, halfD + 0.14, canopyW + 0.04, 0.14, 0.05, EV_GREEN);
  if (lv >= 3 && b.quality !== "low") {
    b.box(canopyX, roofBase, 0, canopyW - 0.2, 0.05, bayD - 0.2, PALETTE.woodLight);
  }
  b.lightFixture(canopyX, roofBase - 0.03, 0, "downlight", { w: 2.0 });

  // 4. Rooftop solar panels (L3+ or ev_smartGrid upgrade)
  if (lv >= 3 || smartGrid > 0) {
    const cols = lv >= 6 || smartGrid >= 2 ? 3 : 2;
    const rows = lv >= 5 || smartGrid >= 3 ? 2 : 1;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const px = canopyX - ((cols - 1) * 1.48) / 2 + c * 1.48;
        const pz = -((rows - 1) * 1.35) / 2 + r * 1.35;
        b.box(px, roofBase + 0.44, pz, 1.3, 0.05, 1.05, PALETTE.solarFrame, 0.16);
        b.box(px, roofBase + 0.47, pz, 1.2, 0.025, 0.95, PALETTE.solarCell, 0.16);
      }
    }
  }

  // 5. Smart-grid battery energy storage cabinet on left rear (ev_smartGrid)
  if (smartGrid > 0) {
    const gx = -halfW + 0.42;
    const count = Math.min(2, smartGrid);
    for (let i = 0; i < count; i++) {
      b.soft(gx, GROUND_Y + 0.96, -halfD + 1.0 + i * 1.1, 0.62, 1.8, 0.9, PALETTE.concreteLight);
      b.box(gx + 0.32, GROUND_Y + 1.45, -halfD + 1.0 + i * 1.1, 0.04, 0.26, 0.62, EV_GREEN);
    }
  }

  // 6. Small waiting bench & planter on left front (L5+ or ev_canopyLounge)
  if (lv >= 5 || canopyLounge > 0) {
    const bx = -halfW + 0.46;
    b.box(bx, GROUND_Y + 0.46, halfD - 1.15, 0.46, 0.08, 1.5, PALETTE.wood);
    b.box(bx - 0.18, GROUND_Y + 0.72, halfD - 1.15, 0.07, 0.48, 1.5, PALETTE.wood);
    for (const lz of [-0.55, 0.55]) {
      b.box(bx, GROUND_Y + 0.24, halfD - 1.15 + lz, 0.36, 0.42, 0.08, PALETTE.anthracite);
    }
    b.planter(bx, GROUND_Y + 0.06, halfD + 0.35, { size: 0.54, potColor: PALETTE.concreteDark });
  }

  b.signBoard({
    text: ultraDc > 0 || lv >= 6 ? "ULTRA EV ŞARJ" : "EV HIZLI ŞARJ",
    variant: "dark",
    x: canopyX,
    y: roofBase + 0.18,
    z: halfD + 0.16,
    w: Math.min(4.0, canopyW - 0.2),
    h: 0.38,
    fontSize: 44,
  });

  return {
    meta: {
      roofY: roofBase + 0.38,
      height: roofBase + (lv >= 3 || smartGrid > 0 ? 0.75 : 0.45),
      starY: roofBase + 0.68,
      starZ: halfD + 0.18,
    },
  };
}

export function createEvCharger(originX = -28, originZ = -22, options = {}) {
  let subUpgrades = {
    ev_ultraDc: Number(options.ev_ultraDc || 0),
    ev_canopyLounge: Number(options.ev_canopyLounge || 0),
    ev_smartGrid: Number(options.ev_smartGrid || 0),
  };

  const tiers = Array.from({ length: 8 }, () => (b, ctx) =>
    buildEvChargerTier(b, ctx, () => subUpgrades),
  );

  const controller = createBuilding({
    id: "evCharger",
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
        ev_ultraDc: Number(next.ev_ultraDc || 0),
        ev_canopyLounge: Number(next.ev_canopyLounge || 0),
        ev_smartGrid: Number(next.ev_smartGrid || 0),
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
