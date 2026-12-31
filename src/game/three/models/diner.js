import { skyRoom } from "./levelDetails.js";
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

// Architectural family accents for Diner (9I.3-C)
const AEGEAN_WALL = 0xf5edde;
const AEGEAN_STONE = 0xe1d4bd;
const AEGEAN_WOOD = 0xb57b4a;
const AEGEAN_TURQ = 0x267c78;
const AEGEAN_CANVAS = 0xfaf6ec;
const AEGEAN_ROOF = 0xc47b53;

const URBAN_WALL = 0xdce2e7;
const URBAN_DARK = 0x28313a;
const URBAN_METAL = 0x8f9ca8;

const ANATOLIA_WALL = 0xe2cfb2;
const ANATOLIA_BRICK = 0x8e4c36;
const ANATOLIA_STONE = 0xb89f7d;
const ANATOLIA_TIMBER = 0x563622;
const ANATOLIA_TILE = 0x9e4830;

function diningSet(b, x, baseY, z, facadeStyle = "classic") {
  const topCol =
    facadeStyle === "aegean"
      ? AEGEAN_CANVAS
      : facadeStyle === "urban"
        ? URBAN_WALL
        : facadeStyle === "anatolia"
          ? ANATOLIA_STONE
          : PALETTE.woodLight;
  const benchCol =
    facadeStyle === "aegean"
      ? AEGEAN_WOOD
      : facadeStyle === "urban"
        ? URBAN_DARK
        : facadeStyle === "anatolia"
          ? ANATOLIA_TIMBER
          : PALETTE.wood;
  // Rectangular 4-seat diner table (distinct from cafe round bistro tables)
  b.box(x, baseY + 0.72, z, 1.15, 0.06, 0.72, topCol);
  for (const sx of [-0.45, 0.45]) {
    b.box(x + sx, baseY + 0.36, z, 0.07, 0.72, 0.52, PALETTE.anthracite);
  }
  for (const sz of [-0.52, 0.52]) {
    b.box(x, baseY + 0.42, z + sz, 1.05, 0.07, 0.28, benchCol);
  }
}

function buildDinerTier(b, ctx) {
  const lv = ctx.level;
  const facadeStyle = b.partStyle("facade");
  const entranceStyle = b.partStyle("entrance");
  const awningStyle = b.partStyle("awning");
  const signStyle = b.partStyle("signFrame");

  const w = lv >= 4 ? 8.0 : lv >= 2 ? 7.5 : 6.8;
  const d = lv >= 4 ? 5.6 : lv >= 2 ? 5.0 : 4.4;
  const h = lv >= 4 ? 3.9 : lv >= 2 ? 3.55 : 3.25;
  const zMid = -1.6;
  const zFront = zMid + d / 2; // +0.6 .. +1.2 -> keeps z = +4.45 road completely clear!

  // 1. Stone restaurant terrace platform
  const platW = Math.min(9.4, w + 0.7);
  const platD = Math.min(8.6, d + 2.8);
  const platTop =
    facadeStyle === "aegean"
      ? AEGEAN_CANVAS
      : facadeStyle === "urban"
        ? URBAN_WALL
        : facadeStyle === "anatolia"
          ? ANATOLIA_STONE
          : PALETTE.concreteLight;
  const platEdge =
    facadeStyle === "aegean"
      ? AEGEAN_STONE
      : facadeStyle === "urban"
        ? URBAN_DARK
        : facadeStyle === "anatolia"
          ? ANATOLIA_BRICK
          : PALETTE.concreteDark;
  const baseY = b.plinth(platW, platD, 0.2, {
    z: zMid + 0.85,
    topColor: platTop,
    edgeColor: platEdge,
  });

  // 2. Main stone & plaster dining hall
  const wallCol =
    facadeStyle === "aegean"
      ? AEGEAN_WALL
      : facadeStyle === "urban"
        ? URBAN_WALL
        : facadeStyle === "anatolia"
          ? ANATOLIA_WALL
          : PALETTE.plasterLight;
  const dadoCol =
    facadeStyle === "aegean"
      ? AEGEAN_STONE
      : facadeStyle === "urban"
        ? URBAN_DARK
        : facadeStyle === "anatolia"
          ? ANATOLIA_BRICK
          : DINER_STONE;
  const trimCol =
    facadeStyle === "aegean"
      ? AEGEAN_WOOD
      : facadeStyle === "urban"
        ? URBAN_DARK
        : facadeStyle === "anatolia"
          ? ANATOLIA_TIMBER
          : DINER_TRIM;

  b.soft(0, baseY + h / 2, zMid, w, h, d, wallCol);
  b.box(0, baseY + 0.56, zMid, w + 0.1, 1.12, d + 0.1, dadoCol);

  if (facadeStyle === "aegean") {
    b.box(0, baseY + 1.14, zMid, w + 0.18, 0.1, d + 0.18, AEGEAN_CANVAS);
    for (const sx of [-1, 1]) {
      b.soft(sx * (w / 2 - 0.14), baseY + h / 2, zFront - 0.02, 0.4, h + 0.06, 0.42, AEGEAN_STONE);
      b.box(sx * (w / 2 - 0.42), baseY + h * 0.58, zFront + 0.06, 0.09, h - 1.0, 0.12, AEGEAN_WOOD);
    }
    b.box(0, baseY + h - 0.2, zMid, w + 0.16, 0.22, d + 0.16, AEGEAN_TURQ);
  } else if (facadeStyle === "urban") {
    for (const sx of [-1, 1]) {
      b.box(sx * (w / 2 - 0.08), baseY + h / 2, zFront + 0.02, 0.22, h + 0.04, 0.24, URBAN_DARK);
    }
    b.box(0, baseY + h - 0.18, zMid, w + 0.14, 0.2, d + 0.14, URBAN_METAL);
    // Horizontal aluminum sun-fin above -X window
    b.box(-w / 2 - 0.08, baseY + 2.52, zMid + 0.4, 0.16, 0.06, d - 1.1, URBAN_METAL);
  } else if (facadeStyle === "anatolia") {
    // Anatolia: warm brick dado + sandstone water-table + thick dark timber corner piers
    b.box(0, baseY + 1.15, zMid, w + 0.22, 0.14, d + 0.22, ANATOLIA_STONE);
    for (const sx of [-1, 1]) {
      b.box(sx * (w / 2 - 0.14), baseY + 0.58, zFront + 0.06, 0.54, 1.16, 0.54, ANATOLIA_BRICK);
      b.box(sx * (w / 2 - 0.14), baseY + h / 2 + 0.45, zFront + 0.02, 0.4, h - 0.9, 0.42, ANATOLIA_TIMBER);
    }
    b.box(0, baseY + h - 0.24, zMid, w + 0.18, 0.3, d + 0.18, ANATOLIA_TIMBER);
  } else {
    for (const sx of [-1, 1]) {
      b.soft(sx * (w / 2 - 0.14), baseY + h / 2, zFront - 0.04, 0.38, h + 0.04, 0.4, DINER_TRIM);
    }
  }

  // 3. Prominent wide dining entrance (per entranceStyle) + awning/canopy (per awningStyle)
  const doorFrame =
    entranceStyle === "aegean"
      ? AEGEAN_WOOD
      : entranceStyle === "urban"
        ? URBAN_DARK
        : entranceStyle === "anatolia"
          ? ANATOLIA_TIMBER
          : DINER_TRIM;
  b.door(0, baseY, zFront, { w: 2.0, h: 2.42, frameColor: doorFrame });
  if (entranceStyle === "aegean") {
    for (const s of [-1, 1]) {
      b.box(s * 1.16, baseY + 1.32, zFront + 0.08, 0.24, 2.58, 0.2, AEGEAN_STONE);
    }
    b.box(0, baseY + 2.56, zFront + 0.1, 2.6, 0.22, 0.24, AEGEAN_CANVAS);
    b.box(0, baseY + 2.42, zFront + 0.12, 2.28, 0.09, 0.12, AEGEAN_TURQ);
  } else if (entranceStyle === "urban") {
    for (const s of [-1, 1]) {
      b.box(s * 1.14, baseY + 1.28, zFront + 0.08, 0.16, 2.54, 0.22, URBAN_DARK);
    }
    b.box(0, baseY + 2.54, zFront + 0.1, 2.48, 0.14, 0.24, URBAN_METAL);
  } else if (entranceStyle === "anatolia") {
    // Wide welcoming Anatolian stone & dark-timber lodge entrance portal
    for (const s of [-1, 1]) {
      b.box(s * 1.24, baseY + 0.56, zFront + 0.12, 0.44, 1.12, 0.34, ANATOLIA_BRICK);
      b.box(s * 1.24, baseY + 1.82, zFront + 0.1, 0.28, 1.46, 0.26, ANATOLIA_TIMBER);
    }
    b.box(0, baseY + 2.56, zFront + 0.14, 2.94, 0.28, 0.34, ANATOLIA_TIMBER);
    b.box(0, baseY + 2.74, zFront + 0.16, 3.06, 0.1, 0.38, ANATOLIA_STONE);
  }

  // Entrance canopy + optional support columns on L3+
  const canW = lv >= 3 ? 3.5 : 2.7;
  if (awningStyle === "aegean") {
    b.canopy(0, baseY + 2.72, zFront, canW, 1.32, {
      thickness: 0.2,
      color: AEGEAN_CANVAS,
      woodSoffit: true,
      brandStripe: false,
      underLight: true,
    });
    b.box(0, baseY + 2.7, zFront + 1.32, canW + 0.04, 0.12, 0.08, AEGEAN_TURQ);
    if (lv >= 3) {
      for (const s of [-1, 1]) {
        b.box(s * 1.52, baseY + 0.42, zFront + 1.08, 0.3, 0.84, 0.3, AEGEAN_STONE);
        b.column(s * 1.52, baseY + 0.84, zFront + 1.08, 1.82, 0.1, { color: AEGEAN_WOOD });
      }
    }
  } else if (awningStyle === "urban") {
    b.canopy(0, baseY + 2.72, zFront, canW + 0.3, 1.35, {
      thickness: 0.14,
      color: URBAN_DARK,
      woodSoffit: false,
      brandStripe: true,
      underLight: true,
    });
    b.box(0, baseY + 2.78, zFront + 1.36, canW + 0.34, 0.05, 0.06, URBAN_METAL);
    if (lv >= 3) {
      for (const s of [-1, 1]) {
        b.column(s * 1.56, baseY, zFront + 1.12, 2.66, 0.09, { color: URBAN_DARK, square: true });
      }
    }
  } else if (awningStyle === "anatolia") {
    b.canopy(0, baseY + 2.74, zFront, canW + 0.35, 1.4, {
      thickness: 0.22,
      color: ANATOLIA_TIMBER,
      woodSoffit: true,
      brandStripe: false,
      underLight: true,
    });
    b.box(0, baseY + 2.91, zFront + 0.7, canW + 0.46, 0.12, 1.46, ANATOLIA_TILE, 0.12);
    if (lv >= 3) {
      for (const s of [-1, 1]) {
        b.box(s * 1.58, baseY + 0.46, zFront + 1.14, 0.38, 0.92, 0.38, ANATOLIA_BRICK);
        b.box(s * 1.58, baseY + 1.78, zFront + 1.14, 0.18, 1.76, 0.18, ANATOLIA_TIMBER);
      }
    }
  } else {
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
  }

  const sideWinW = (w - 3.0) / 2;
  for (const s of [-1, 1]) {
    const wx = s * (1.25 + sideWinW / 2);
    b.windowFront(wx, baseY + 1.66, zFront, sideWinW, 1.75, {
      mullions: lv >= 3 || facadeStyle === "urban" ? 2 : 1,
      frameColor: trimCol,
    });
    if (b.quality !== "low") {
      b.box(wx, baseY + 1.02, zFront - 0.05, sideWinW - 0.3, 0.14, 0.14, PALETTE.woodLight);
    }
  }

  // Visible -X side facade: drive-thru service window + order canopy
  b.windowSide(-w / 2, baseY + 1.66, zMid + 0.4, d - 1.4, 1.55, -1, {
    mullions: 2,
    frameColor: trimCol,
  });
  const sideAwningCol =
    awningStyle === "aegean"
      ? AEGEAN_TURQ
      : awningStyle === "urban"
        ? URBAN_DARK
        : awningStyle === "anatolia"
          ? ANATOLIA_TILE
          : DINER_TRIM;
  b.box(-w / 2 - 0.36, baseY + 2.55, zMid + 0.4, 0.72, 0.14, 2.1, sideAwningCol);
  b.brand(-w / 2 - 0.74, baseY + 2.55, zMid + 0.4, 0.05, 0.1, 2.12);

  // 4. Family-distinct roof silhouette + stainless kitchen exhaust flue
  let roofY;
  let capH = lv >= 4 ? 0.85 : 0.62;
  if (facadeStyle === "aegean") {
    roofY = b.roofTrim(0, baseY + h, zMid, w + 0.46, d + 0.46, {
      h: 0.3,
      color: AEGEAN_CANVAS,
    });
    b.soft(0, roofY + capH * 0.38, zMid, w + 0.12, capH * 0.62, d + 0.12, AEGEAN_ROOF);
    b.soft(0, roofY + capH * 0.74, zMid, w - 1.1, capH * 0.34, d - 1.1, AEGEAN_ROOF);
  } else if (facadeStyle === "urban") {
    // Crisp flat cantilevered roof plate + architectural monitor box
    capH = lv >= 4 ? 0.62 : 0.44;
    roofY = b.roofTrim(0, baseY + h, zMid, w + 0.72, d + 0.72, {
      h: 0.22,
      color: URBAN_DARK,
    });
    b.box(0, baseY + h + 0.19, zFront + 0.37, w + 0.74, 0.06, 0.06, URBAN_METAL);
    b.box(0, roofY + capH * 0.5, zMid, w - 1.0, capH, d - 1.0, URBAN_DARK);
    b.box(0, roofY + capH + 0.03, zMid, w - 0.92, 0.06, d - 0.92, URBAN_METAL);
  } else if (facadeStyle === "anatolia") {
    // Generous double-stepped Anatolian eaves + rich terracotta hipped roof
    capH = lv >= 4 ? 0.96 : 0.74;
    roofY = b.roofTrim(0, baseY + h, zMid, w + 0.86, d + 0.86, {
      h: 0.24,
      color: ANATOLIA_TIMBER,
    });
    b.box(0, roofY + 0.12, zMid, w + 0.56, 0.24, d + 0.56, ANATOLIA_TILE);
    b.soft(0, roofY + capH * 0.54, zMid, w - 0.15, capH * 0.64, d - 0.15, ANATOLIA_TILE);
    b.soft(0, roofY + capH * 0.92, zMid, w - 1.4, capH * 0.38, d - 1.2, ANATOLIA_TIMBER);
  } else {
    roofY = b.roofTrim(0, baseY + h, zMid, w + 0.56, d + 0.56, {
      h: 0.28,
      color: DINER_TRIM,
    });
    b.soft(0, roofY + capH * 0.42, zMid, w + 0.18, capH * 0.72, d + 0.18, DINER_ROOF);
    b.soft(0, roofY + capH * 0.86, zMid, w - 0.9, capH * 0.42, d - 0.9, DINER_ROOF);
  }

  // Keep the exhaust on top when the upper dining room is added.
  const exhaustBase = roofY + capH + (lv === 5 ? 2.64 : 0);
  b.cyl(w * 0.32, exhaustBase + 0.42, zMid - d * 0.24, 0.24, 0.28, 0.9, PALETTE.aluminum, 10);
  b.cyl(w * 0.32, exhaustBase + 0.9, zMid - d * 0.24, 0.34, 0.34, 0.08, PALETTE.anthracite, 10);
  if(lv < 5) b.hvacUnit(-w * 0.28, roofY + capH * 0.72, zMid - d * 0.18, { w: 1.1, h: 0.52, d: 0.85 });

  // 5. Outdoor dining terrace tables (levels 2–5, kept clear of entrance & z=+4.45 road)
  if (lv >= 2) {
    diningSet(b, -2.55, baseY, zFront + 1.35, facadeStyle);
    diningSet(b, 2.55, baseY, zFront + 1.35, facadeStyle);
  }
  if (lv >= 4) {
    const railCol =
      facadeStyle === "aegean"
        ? AEGEAN_CANVAS
        : facadeStyle === "urban"
          ? URBAN_DARK
          : facadeStyle === "anatolia"
            ? ANATOLIA_TIMBER
            : DINER_TRIM;
    b.railing(-platW / 2 + 0.15, zFront + 2.15, -1.55, zFront + 2.15, baseY, {
      h: 0.72,
      glass: facadeStyle === "urban",
      color: railCol,
    });
    b.railing(1.55, zFront + 2.15, platW / 2 - 0.15, zFront + 2.15, baseY, {
      h: 0.72,
      glass: facadeStyle === "urban",
      color: railCol,
    });
    b.lightFixture(-1.55, baseY, zFront + 2.15, "bollard");
    b.lightFixture(1.55, baseY, zFront + 2.15, "bollard");
  }

  const potColor =
    facadeStyle === "aegean"
      ? AEGEAN_CANVAS
      : facadeStyle === "urban"
        ? URBAN_DARK
        : facadeStyle === "anatolia"
          ? ANATOLIA_BRICK
          : PALETTE.terracotta;
  b.planter(-w / 2 + 0.12, baseY, zFront + 0.45, { size: 0.62, tall: lv >= 3, potColor });
  b.planter(w / 2 - 0.12, baseY, zFront + 0.45, { size: 0.62, tall: lv >= 3, potColor });
  b.lightFixture(-1.26, baseY + 2.08, zFront, "sconce");
  b.lightFixture(1.26, baseY + 2.08, zFront, "sconce");

  // 6. Architectural fascia restaurant signboard
  const signW = Math.min(5.8, w - 1.0);
  const crown = lv === 5 ? skyRoom(b,roofY+capH,zMid-0.42,w-1.42,d-1.7,0xa6412c,true) : 0;
  const signY = roofY + 0.46;
  if (signStyle === "aegean") {
    b.soft(0, signY, zFront + 0.18, signW + 0.24, 0.78, 0.3, AEGEAN_CANVAS);
    b.box(0, signY + 0.42, zFront + 0.2, signW + 0.34, 0.1, 0.34, AEGEAN_WOOD);
    for (const s of [-1, 1]) {
      b.box(s * (signW / 2 + 0.08), signY, zFront + 0.22, 0.14, 0.72, 0.28, AEGEAN_TURQ);
    }
  } else if (signStyle === "urban") {
    b.box(0, signY, zFront + 0.18, signW + 0.16, 0.72, 0.26, URBAN_DARK);
    b.box(0, signY + 0.38, zFront + 0.2, signW + 0.24, 0.06, 0.28, URBAN_METAL);
    b.box(0, signY - 0.38, zFront + 0.2, signW + 0.24, 0.06, 0.28, URBAN_METAL);
  } else if (signStyle === "anatolia") {
    b.box(0, signY, zFront + 0.18, signW + 0.3, 0.8, 0.32, ANATOLIA_TIMBER);
    b.box(0, signY + 0.46, zFront + 0.2, signW + 0.48, 0.14, 0.38, ANATOLIA_TILE);
    for (const s of [-1, 1]) {
      b.box(s * (signW / 2 + 0.14), signY, zFront + 0.2, 0.2, 0.82, 0.34, ANATOLIA_BRICK);
    }
  } else {
    b.soft(0, signY, zFront + 0.18, signW, 0.72, 0.3, DINER_TRIM);
  }
  b.signBoard({
    text: lv >= 4 ? "DİNLENME RESTORANI" : lv >= 2 ? "7/24 LOKANTA" : "LOKANTA",
    variant: signStyle === "aegean" ? "light" : "dark",
    x: 0,
    y: signY,
    z: zFront + 0.35,
    w: Math.min(5.45, w - 1.3),
    h: 0.6,
    fontSize: lv >= 4 ? 40 : 50,
  });

  return {
    meta: {
      roofY: crown || roofY + capH,
      height: exhaustBase + 1.0,
      starY: crown ? crown+0.3 : signY + 0.56,
      starZ: zFront + 0.35,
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
    architecture: options.architecture,
    pool: options.pool ?? getSharedPool(),
  });
}
