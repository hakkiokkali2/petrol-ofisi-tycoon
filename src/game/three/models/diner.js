import {
  GROUND_Y,
  PALETTE,
  createBuilding,
  getSharedPool,
} from "./shared.js";

// ============================================================================
// 5-Level Roadside Restaurant / Diner (Built on models/shared.js)
// - Fits strictly inside 10 x 12 m parcel ([-5, +5] x [-6, +6]).
// - Distinct Turkish highway lokanta / dining hall identity (clearly different
//   from the timber/espresso Highway Cafe): wide pitched terracotta/slate roof,
//   stone facade, panoramic dining windows, drive-thru service window, kitchen flue.
// - Leaves z = +4.45 open for the diner vehicle drive-through route.
// ============================================================================

const DINER_ROOF = 0x9b4d37; // Warm terracotta tile accent
const DINER_STONE = 0xc7bfb0;
const DINER_TRIM = 0x2f3c46;

function diningSet(b, x, baseY, z) {
  // Rectangular 4-seat diner table (distinct from cafe round bistro tables)
  b.box(x, baseY + 0.72, z, 1.15, 0.06, 0.72, PALETTE.woodLight);
  for (const sx of [-0.45, 0.45]) {
    b.box(x + sx, baseY + 0.36, z, 0.07, 0.72, 0.52, PALETTE.anthracite);
  }
  for (const sz of [-0.52, 0.52]) {
    b.box(x, baseY + 0.42, z + sz, 1.05, 0.07, 0.28, PALETTE.wood);
  }
}

function buildDinerTier(b, ctx) {
  const lv = ctx.level;
  const w = lv >= 4 ? 8.0 : lv >= 2 ? 7.5 : 6.8;
  const d = lv >= 4 ? 5.6 : lv >= 2 ? 5.0 : 4.4;
  const h = lv >= 4 ? 3.9 : lv >= 2 ? 3.55 : 3.25;
  const zMid = -1.6;
  const zFront = zMid + d / 2; // +0.6 .. +1.2 -> keeps z = +4.45 road completely clear!

  // 1. Stone restaurant terrace platform
  const platW = Math.min(9.4, w + 0.7);
  const platD = Math.min(8.6, d + 2.8);
  const baseY = b.plinth(platW, platD, 0.2, {
    z: zMid + 0.85,
    topColor: PALETTE.concreteLight,
    edgeColor: PALETTE.concreteDark,
  });

  // 2. Main stone & plaster dining hall
  b.soft(0, baseY + h / 2, zMid, w, h, d, PALETTE.plasterLight);
  b.box(0, baseY + 0.56, zMid, w + 0.1, 1.12, d + 0.1, DINER_STONE);
  for (const sx of [-1, 1]) {
    b.soft(sx * (w / 2 - 0.14), baseY + h / 2, zFront - 0.04, 0.38, h + 0.04, 0.4, DINER_TRIM);
  }

  // 3. Prominent center entrance + wide panoramic dining windows (with interior table silhouettes)
  b.door(0, baseY, zFront, { w: 2.0, h: 2.42, frameColor: DINER_TRIM });
  b.canopy(0, baseY + 2.68, zFront, lv >= 3 ? 3.4 : 2.6, 1.25, {
    thickness: 0.2,
    woodSoffit: true,
    brandStripe: true,
    underLight: true,
  });
  if (lv >= 3) {
    for (const s of [-1, 1]) {
      b.column(s * 1.48, baseY, zFront + 1.05, 2.62, 0.12, { color: DINER_TRIM });
    }
  }

  const sideWinW = (w - 3.0) / 2;
  for (const s of [-1, 1]) {
    const wx = s * (1.25 + sideWinW / 2);
    b.windowFront(wx, baseY + 1.66, zFront, sideWinW, 1.75, { mullions: lv >= 3 ? 2 : 1 });
    if (b.quality !== "low") {
      // Subtle interior dining table silhouette
      b.box(wx, baseY + 1.02, zFront - 0.05, sideWinW - 0.3, 0.14, 0.14, PALETTE.woodLight);
    }
  }

  // Visible -X side facade: drive-thru service window + order canopy!
  b.windowSide(-w / 2, baseY + 1.66, zMid + 0.4, d - 1.4, 1.55, -1, { mullions: 2 });
  // Compact drive-thru service awning on -X (stays inside 10 m parcel width)
  b.box(-w / 2 - 0.36, baseY + 2.55, zMid + 0.4, 0.72, 0.14, 2.1, DINER_TRIM);
  b.brand(-w / 2 - 0.74, baseY + 2.55, zMid + 0.4, 0.05, 0.1, 2.12);

  // 4. Distinctive sloped/stepped terracotta-accented roof + stainless kitchen exhaust flue
  const roofY = b.roofTrim(0, baseY + h, zMid, w + 0.56, d + 0.56, {
    h: 0.28,
    color: DINER_TRIM,
  });
  // Warm sloped hip-style crown cap (distinguishes Lokanta silhouette from flat-roof buildings)
  const capH = lv >= 4 ? 0.85 : 0.62;
  b.soft(0, roofY + capH * 0.42, zMid, w + 0.18, capH * 0.72, d + 0.18, DINER_ROOF);
  b.soft(0, roofY + capH * 0.86, zMid, w - 0.9, capH * 0.42, d - 0.9, DINER_ROOF);

  // Stainless steel commercial kitchen exhaust chimney & roof HVAC
  b.cyl(w * 0.32, roofY + capH + 0.42, zMid - d * 0.24, 0.24, 0.28, 0.9, PALETTE.aluminum, 10);
  b.cyl(w * 0.32, roofY + capH + 0.9, zMid - d * 0.24, 0.34, 0.34, 0.08, PALETTE.anthracite, 10);
  b.hvacUnit(-w * 0.28, roofY + capH * 0.72, zMid - d * 0.18, { w: 1.1, h: 0.52, d: 0.85 });

  // 5. Outdoor dining terrace tables (levels 2–5, kept clear of entrance & z=+4.45 road)
  if (lv >= 2) {
    diningSet(b, -2.55, baseY, zFront + 1.35);
    diningSet(b, 2.55, baseY, zFront + 1.35);
  }
  if (lv >= 4) {
    // Low stone terrace border & warm garden bollards
    b.railing(-platW / 2 + 0.15, zFront + 2.15, -1.55, zFront + 2.15, baseY, {
      h: 0.72,
      glass: false,
      color: DINER_TRIM,
    });
    b.railing(1.55, zFront + 2.15, platW / 2 - 0.15, zFront + 2.15, baseY, {
      h: 0.72,
      glass: false,
      color: DINER_TRIM,
    });
    b.lightFixture(-1.55, baseY, zFront + 2.15, "bollard");
    b.lightFixture(1.55, baseY, zFront + 2.15, "bollard");
  }

  b.planter(-w / 2 + 0.12, baseY, zFront + 0.45, { size: 0.62, tall: lv >= 3, potColor: PALETTE.terracotta });
  b.planter(w / 2 - 0.12, baseY, zFront + 0.45, { size: 0.62, tall: lv >= 3, potColor: PALETTE.terracotta });
  b.lightFixture(-1.26, baseY + 2.08, zFront, "sconce");
  b.lightFixture(1.26, baseY + 2.08, zFront, "sconce");

  // Clean fascia restaurant sign
  const signY = roofY + 0.46;
  b.soft(0, signY, zFront + 0.18, Math.min(5.8, w - 1.0), 0.72, 0.3, DINER_TRIM);
  b.signBoard({
    text: lv >= 4 ? "DİNLENME RESTORANI" : lv >= 2 ? "7/24 LOKANTA" : "LOKANTA",
    variant: "dark",
    x: 0,
    y: signY,
    z: zFront + 0.34,
    w: Math.min(5.45, w - 1.3),
    h: 0.6,
    fontSize: lv >= 4 ? 40 : 50,
  });

  return {
    meta: {
      roofY: roofY + capH,
      height: roofY + capH + 1.0,
      starY: signY + 0.56,
      starZ: zFront + 0.34,
    },
  };
}

export function createDiner(originX = 46, originZ = -4, options = {}) {
  const tiers = Array.from({ length: 5 }, () => buildDinerTier);
  return createBuilding({
    id: "diner",
    tiers,
    footprint: { w: 10, d: 12 },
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
