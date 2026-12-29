import {
  GROUND_Y,
  PALETTE,
  createBuilding,
  getSharedPool,
} from "./shared.js";

// ============================================================================
// 8-Level Highway Cafe (Built on models/shared.js)
// - Built in standard local +Z front coordinates.
// - Rotated -Math.PI / 2 in world/plots to face the highway (-X).
// - Local bounds kept strictly inside 8 m (X) x 10 m (Z) so after -90° rotation
//   it fits inside the 10 x 8 m world parcel with frontage at local z = +3.3.
// - Reflects cafe_espresso, cafe_bakery, cafe_patioHeater sub-upgrades.
// ============================================================================

const CAFE_ESPRESSO = 0x4b3428;
const CAFE_CREMA = 0xd9b08c;
const CAFE_AWNING = 0x7c4a32;
const HEATER_WARM = 0xdc883b;

function cafeTable(b, x, baseY, z, umbrella = false) {
  b.cyl(x, baseY + 0.37, z, 0.045, 0.06, 0.74, PALETTE.anthracite, 8);
  b.cyl(x, baseY + 0.03, z, 0.24, 0.28, 0.05, PALETTE.anthracite, 8);
  b.cyl(x, baseY + 0.75, z, 0.48, 0.48, 0.055, PALETTE.woodLight, 10);
  for (const s of [-1, 1]) {
    const cx = x + s * 0.62;
    b.box(cx, baseY + 0.23, z, 0.055, 0.46, 0.28, PALETTE.anthracite);
    b.soft(cx, baseY + 0.46, z, 0.34, 0.07, 0.34, PALETTE.wood);
    b.soft(cx + s * 0.15, baseY + 0.7, z, 0.06, 0.4, 0.32, PALETTE.wood);
  }
  if (umbrella) {
    b.cyl(x, baseY + 1.4, z, 0.035, 0.035, 1.35, PALETTE.anthracite, 8);
    b.cone(x, baseY + 2.15, z, 0.96, 0.36, PALETTE.plasterLight, 8);
  }
}

function patioHeater(b, x, baseY, z) {
  b.cyl(x, baseY + 0.36, z, 0.18, 0.22, 0.72, PALETTE.slate, 8);
  b.cyl(x, baseY + 1.25, z, 0.045, 0.05, 1.15, PALETTE.steel, 8);
  // Subtle warm emissive heating element + aluminum reflector hood
  b.fixture(x, baseY + 1.88, z, 0.16, 0.22, 0.16);
  b.cone(x, baseY + 2.1, z, 0.38, 0.16, PALETTE.aluminum, 8);
}

function buildCafeTier(b, ctx, subRef) {
  const lv = ctx.level;
  const sub = subRef();
  const espresso = Number(sub.cafe_espresso || 0);
  const bakery = Number(sub.cafe_bakery || 0);
  const heater = Number(sub.cafe_patioHeater || 0);

  // Local width <= 7.6 m (world Z <= 8 m), local depth <= 9.2 m (world X <= 10 m).
  const w = lv >= 6 ? 7.0 : lv >= 3 ? 6.4 : 5.6;
  const d = lv >= 5 ? 4.4 : 3.8;
  const h = lv >= 6 ? 3.65 : lv >= 3 ? 3.35 : 3.05;
  const zMid = -1.25;
  const zFront = zMid + d / 2; // +0.65 .. +0.95 -> leaves spacious veranda up to z = +4.2!

  // 1. Stone & timber veranda deck
  const deckW = Math.min(7.6, w + 0.55);
  const deckD = lv >= 4 ? 8.2 : 7.4;
  const baseY = b.plinth(deckW, deckD, 0.18, {
    z: -0.1,
    topColor: PALETTE.woodLight,
    edgeColor: PALETTE.concreteDark,
  });

  // 2. Warm stone + cedar-wood cafe cabin
  b.soft(0, baseY + h / 2, zMid, w, h, d, PALETTE.plasterWarm);
  // Natural stone lower wall cladding
  b.box(0, baseY + 0.48, zMid, w + 0.08, 0.96, d + 0.08, PALETTE.concreteDark);
  // Warm wood vertical facade framing
  for (const sx of [-1, 1]) {
    b.soft(sx * (w / 2 - 0.12), baseY + h / 2, zFront - 0.04, 0.34, h + 0.04, 0.34, PALETTE.wood);
  }
  if (lv >= 3) {
    b.box(0, baseY + h - 0.28, zMid, w + 0.1, 0.36, d + 0.1, PALETTE.woodDark);
  }

  // 3. Entrance door + wide warm café windows
  b.door(0, baseY, zFront, { w: 1.72, h: 2.26, frameColor: CAFE_ESPRESSO });
  const winW = (w - 2.6) / 2;
  b.windowFront(-(w / 2 + 0.86) / 2 + 0.12, baseY + 1.48, zFront, winW, 1.62, {
    mullions: 1,
    frameColor: CAFE_ESPRESSO,
  });
  b.windowFront((w / 2 + 0.86) / 2 - 0.12, baseY + 1.48, zFront, winW, 1.62, {
    mullions: 1,
    frameColor: CAFE_ESPRESSO,
  });
  b.windowSide(-w / 2, baseY + 1.48, zMid + 0.15, d - 1.2, 1.54, -1, {
    mullions: 1,
    frameColor: CAFE_ESPRESSO,
  });
  b.windowSide(w / 2, baseY + 1.48, zMid + 0.15, d - 1.2, 1.54, 1, {
    mullions: 1,
    frameColor: CAFE_ESPRESSO,
  });

  // Interior counter & sub-upgrade displays visible behind the windows
  if (b.quality !== "low") {
    b.box(-w * 0.28, baseY + 0.96, zFront - 0.06, winW - 0.2, 0.18, 0.16, PALETTE.wood);
    if (espresso > 0) {
      // Chrome espresso machine silhouette behind left window
      b.box(-w * 0.28, baseY + 1.22, zFront - 0.05, 0.52, 0.36, 0.14, PALETTE.aluminum);
      b.box(-w * 0.28, baseY + 1.12, zFront - 0.04, 0.44, 0.12, 0.14, CAFE_ESPRESSO);
    }
    if (bakery > 0) {
      // Warm illuminated pastry display behind right window
      b.box(w * 0.28, baseY + 1.12, zFront - 0.05, Math.min(1.1, winW - 0.22), 0.44, 0.14, CAFE_CREMA);
      b.box(w * 0.28, baseY + 1.14, zFront - 0.03, Math.min(0.9, winW - 0.36), 0.12, 0.12, HEATER_WARM);
    }
  }

  // 4. Café awning or full timber pergola veranda
  if (lv <= 3) {
    // Warm brown & cream striped fabric awning
    const stripes = 7;
    const awW = w - 0.2;
    const sw = awW / stripes;
    for (let i = 0; i < stripes; i++) {
      const sx = -awW / 2 + sw * (i + 0.5);
      const col = i % 2 === 0 ? CAFE_AWNING : PALETTE.plasterLight;
      b.box(sx, baseY + 2.52, zFront + 0.48, sw - 0.01, 0.07, 0.96, col, 0.26);
      b.box(sx, baseY + 2.34, zFront + 0.95, sw - 0.01, 0.15, 0.05, col);
    }
  } else {
    // Timber pergola veranda extending over patio seating (keeps z = +3.3 entry open!)
    const pDepth = lv >= 6 ? 2.55 : 2.15;
    const pFront = zFront + pDepth;
    for (const sx of [-w / 2 + 0.16, -1.25, 1.25, w / 2 - 0.16]) {
      b.box(sx, baseY + 1.38, pFront, 0.11, 2.72, 0.11, PALETTE.woodDark);
    }
    b.box(0, baseY + 2.76, pFront, w - 0.1, 0.14, 0.14, PALETTE.woodDark);
    const slats = lv >= 6 ? 9 : 7;
    for (let i = 0; i < slats; i++) {
      const bx = -(w - 0.4) / 2 + (i * (w - 0.4)) / (slats - 1);
      b.box(bx, baseY + 2.86, zFront + pDepth / 2, 0.1, 0.1, pDepth + 0.2, PALETTE.woodLight);
    }
    b.lightFixture(0, baseY + 2.66, zFront + 0.95, "downlight", { w: 1.8 });
    // Low veranda planters/railing on sides (center entry stays wide open)
    b.railing(-w / 2 + 0.16, pFront, -1.35, pFront, baseY, { h: 0.72, glass: false, color: PALETTE.woodDark });
    b.railing(1.35, pFront, w / 2 - 0.16, pFront, baseY, { h: 0.72, glass: false, color: PALETTE.woodDark });
  }

  // 5. Roof: pitched-trim warm architectural roof + optional upper loft parapet on L6+
  const roofY = b.roofTrim(0, baseY + h, zMid, w + 0.42, d + 0.42, {
    h: 0.28,
    color: CAFE_ESPRESSO,
  });
  b.brand(0, baseY + h + 0.14, zFront + 0.23, w + 0.44, 0.1, 0.05);
  b.hvacUnit(-w * 0.26, roofY, zMid - 0.6, { w: 0.92, h: 0.48, d: 0.76 });
  if (lv >= 5) {
    // Clerestory café skylight lantern on roof
    b.box(0.5, roofY + 0.22, zMid - 0.2, 2.5, 0.42, 1.35, CAFE_ESPRESSO);
    b.interior(0.5, roofY + 0.22, zMid - 0.2, 2.34, 0.3, 1.18);
    b.glass(0.5, roofY + 0.22, zMid - 0.2, 2.54, 0.32, 1.38);
  }

  // 6. Outdoor café tables (flanking the center walkway z = +3.3!)
  cafeTable(b, -2.15, baseY, zFront + 1.55, lv <= 3 || lv >= 7);
  cafeTable(b, 2.15, baseY, zFront + 1.55, lv <= 3 || lv >= 7);

  // Sub-upgrade: outdoor patio heaters (cafe_patioHeater)
  if (heater > 0) {
    patioHeater(b, -3.15, baseY, zFront + 1.15);
    if (heater >= 2) patioHeater(b, 3.15, baseY, zFront + 1.15);
  }

  // Sub-upgrade: outdoor espresso chalkboard / menu A-frame (cafe_espresso)
  if (espresso > 0 && b.quality !== "low") {
    b.box(-1.18, baseY + 0.44, zFront + 0.95, 0.44, 0.72, 0.08, PALETTE.anthracite, -0.18);
    b.box(-1.18, baseY + 0.48, zFront + 1.0, 0.36, 0.52, 0.02, CAFE_CREMA, -0.18);
  }

  // Planters & warm wall sconces
  b.planter(-w / 2 + 0.1, baseY, zFront + 0.48, { size: 0.56, potColor: PALETTE.terracotta });
  b.planter(w / 2 - 0.1, baseY, zFront + 0.48, { size: 0.56, potColor: PALETTE.terracotta });
  b.lightFixture(-1.08, baseY + 1.98, zFront, "sconce");
  b.lightFixture(1.08, baseY + 1.98, zFront, "sconce");

  // Warm café signboard
  b.soft(0, baseY + h + 0.46, zFront + 0.12, Math.min(4.8, w - 0.6), 0.64, 0.28, CAFE_ESPRESSO);
  b.signBoard({
    text: lv >= 6 ? "OTOYOL KAFE & TERAS" : lv >= 3 ? "OTOYOL KAFE" : "KAFE",
    variant: "dark",
    x: 0,
    y: baseY + h + 0.46,
    z: zFront + 0.27,
    w: Math.min(4.5, w - 0.85),
    h: 0.52,
    fontSize: lv >= 6 ? 38 : 48,
  });

  return {
    meta: {
      roofY,
      height: baseY + h + 0.85,
      starY: baseY + h + 0.95,
      starZ: zFront + 0.28,
    },
  };
}

export function createCafe(originX = 34, originZ = 3, options = {}) {
  let subUpgrades = {
    cafe_espresso: Number(options.cafe_espresso || 0),
    cafe_bakery: Number(options.cafe_bakery || 0),
    cafe_patioHeater: Number(options.cafe_patioHeater || 0),
  };

  const tiers = Array.from({ length: 8 }, () => (b, ctx) =>
    buildCafeTier(b, ctx, () => subUpgrades),
  );

  const controller = createBuilding({
    id: "highwayCafe",
    tiers,
    footprint: { w: 10, d: 8 },
    entry: [0, 3.3],
    servicePoints: [[0, 3.3]],
    origin: [originX, originZ],
    standalone: Boolean(options.standalone),
    level: options.level ?? 1,
    quality: options.quality ?? "high",
    brandHex: options.brandHex ?? "#c83c35",
    tone: options.tone ?? "warm",
    pool: options.pool ?? getSharedPool(),
  });

  // Preserve the west-facing orientation (-Math.PI / 2) in the live station world;
  // standalone thumbnail previews remain unrotated (+Z front).
  if (!options.standalone) {
    controller.group.rotation.y = -Math.PI / 2;
  }

  let subSig = JSON.stringify(subUpgrades);
  return {
    ...controller,
    setUpgrades(next = {}) {
      const merged = {
        cafe_espresso: Number(next.cafe_espresso || 0),
        cafe_bakery: Number(next.cafe_bakery || 0),
        cafe_patioHeater: Number(next.cafe_patioHeater || 0),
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
