import { skyRoom } from "./levelDetails.js";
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

// Architectural family accents for Highway Cafe (9I.3-B)
const AEGEAN_WALL = 0xf5edde;
const AEGEAN_STONE = 0xe3d6bf;
const AEGEAN_DECK = 0xeadfc9;
const AEGEAN_WOOD = 0xb57b4a;
const AEGEAN_WOOD_LIGHT = 0xd3a476;
const AEGEAN_TURQ = 0x267c78;
const AEGEAN_CANVAS = 0xfaf6ec;

const URBAN_WALL = 0xdce2e7;
const URBAN_DARK = 0x28313a;
const URBAN_DECK = 0x3b444e;
const URBAN_METAL = 0x8f9ca8;
const URBAN_SLATE = 0x47535f;

const ANATOLIA_WALL = 0xe3d0b3;
const ANATOLIA_BRICK = 0x8e4c36;
const ANATOLIA_STONE = 0xb89f7d;
const ANATOLIA_TIMBER = 0x563622;
const ANATOLIA_TILE = 0x9f4a32;

function cafeTable(b, x, baseY, z, umbrella = false, awningStyle = "classic") {
  const legCol =
    awningStyle === "aegean"
      ? AEGEAN_WOOD
      : awningStyle === "anatolia"
        ? ANATOLIA_TIMBER
        : PALETTE.anthracite;
  const topCol =
    awningStyle === "aegean"
      ? AEGEAN_CANVAS
      : awningStyle === "urban"
        ? URBAN_WALL
        : awningStyle === "anatolia"
          ? ANATOLIA_STONE
          : PALETTE.woodLight;
  const chairCol =
    awningStyle === "aegean"
      ? AEGEAN_WOOD_LIGHT
      : awningStyle === "urban"
        ? URBAN_DARK
        : awningStyle === "anatolia"
          ? ANATOLIA_TIMBER
          : PALETTE.wood;
  const umbCol =
    awningStyle === "aegean"
      ? AEGEAN_TURQ
      : awningStyle === "urban"
        ? URBAN_SLATE
        : awningStyle === "anatolia"
          ? ANATOLIA_TILE
          : PALETTE.plasterLight;

  b.cyl(x, baseY + 0.37, z, 0.045, 0.06, 0.74, legCol, 8);
  b.cyl(x, baseY + 0.03, z, 0.24, 0.28, 0.05, legCol, 8);
  b.cyl(x, baseY + 0.75, z, 0.48, 0.48, 0.055, topCol, 10);
  for (const s of [-1, 1]) {
    const cx = x + s * 0.62;
    b.box(cx, baseY + 0.23, z, 0.055, 0.46, 0.28, legCol);
    b.soft(cx, baseY + 0.46, z, 0.34, 0.07, 0.34, chairCol);
    b.soft(cx + s * 0.15, baseY + 0.7, z, 0.06, 0.4, 0.32, chairCol);
  }
  if (umbrella) {
    b.cyl(x, baseY + 1.4, z, 0.035, 0.035, 1.35, legCol, 8);
    b.cone(x, baseY + 2.15, z, 0.96, 0.36, umbCol, 8);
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

  const facadeStyle = b.partStyle("facade");
  const awningStyle = b.partStyle("awning");
  const signStyle = b.partStyle("signFrame");

  // Local width <= 7.6 m (world Z <= 8 m), local depth <= 9.2 m (world X <= 10 m).
  const w = lv >= 6 ? 7.0 : lv >= 3 ? 6.4 : 5.6;
  const d = lv >= 5 ? 4.4 : 3.8;
  const h = lv >= 6 ? 3.65 : lv >= 3 ? 3.35 : 3.05;
  const zMid = -1.25;
  const zFront = zMid + d / 2; // +0.65 .. +0.95 -> leaves spacious veranda up to z = +4.2!

  // 1. Stone & timber veranda deck
  const deckW = Math.min(7.6, w + 0.55);
  const deckD = lv >= 4 ? 8.2 : 7.4;
  const deckTop =
    facadeStyle === "aegean"
      ? AEGEAN_DECK
      : facadeStyle === "urban"
        ? URBAN_DECK
        : facadeStyle === "anatolia"
          ? ANATOLIA_STONE
          : PALETTE.woodLight;
  const deckEdge =
    facadeStyle === "aegean"
      ? AEGEAN_STONE
      : facadeStyle === "urban"
        ? URBAN_DARK
        : facadeStyle === "anatolia"
          ? ANATOLIA_BRICK
          : PALETTE.concreteDark;
  const baseY = b.plinth(deckW, deckD, 0.18, {
    z: -0.1,
    topColor: deckTop,
    edgeColor: deckEdge,
  });

  // 2. Cafe cabin volume & architectural facade cladding
  const wallColor =
    facadeStyle === "aegean"
      ? AEGEAN_WALL
      : facadeStyle === "urban"
        ? URBAN_WALL
        : facadeStyle === "anatolia"
          ? ANATOLIA_WALL
          : PALETTE.plasterWarm;
  const dadoColor =
    facadeStyle === "aegean"
      ? AEGEAN_STONE
      : facadeStyle === "urban"
        ? URBAN_DARK
        : facadeStyle === "anatolia"
          ? ANATOLIA_BRICK
          : PALETTE.concreteDark;
  const frameColor =
    facadeStyle === "aegean"
      ? AEGEAN_WOOD
      : facadeStyle === "urban"
        ? URBAN_DARK
        : facadeStyle === "anatolia"
          ? ANATOLIA_TIMBER
          : CAFE_ESPRESSO;

  b.soft(0, baseY + h / 2, zMid, w, h, d, wallColor);
  b.box(0, baseY + 0.48, zMid, w + 0.08, 0.96, d + 0.08, dadoColor);

  if (facadeStyle === "aegean") {
    // Aegean: warm cedar corner pilasters + cream-stone water table + turquoise frieze + timber lamels
    b.box(0, baseY + 0.98, zMid, w + 0.16, 0.09, d + 0.16, AEGEAN_CANVAS);
    for (const sx of [-1, 1]) {
      b.soft(sx * (w / 2 - 0.1), baseY + h / 2, zFront - 0.02, 0.36, h + 0.06, 0.36, AEGEAN_STONE);
      // Warm vertical wooden lamel accents flanking front corners
      b.box(sx * (w / 2 - 0.36), baseY + h * 0.56, zFront + 0.06, 0.08, h - 0.9, 0.12, AEGEAN_WOOD);
      if (b.quality !== "low") {
        b.box(sx * (w / 2 - 0.5), baseY + h * 0.56, zFront + 0.05, 0.07, h - 0.95, 0.1, AEGEAN_WOOD_LIGHT);
      }
    }
    b.box(0, baseY + h - 0.22, zMid, w + 0.14, 0.2, d + 0.14, AEGEAN_TURQ);
  } else if (facadeStyle === "urban") {
    // Urban: slim graphite vertical edge channels, recessed matte-aluminum fascia & horizontal sun-breakers
    for (const sx of [-1, 1]) {
      b.box(sx * (w / 2 - 0.04), baseY + h / 2, zFront + 0.02, 0.18, h + 0.04, 0.2, URBAN_DARK);
      b.box(sx * (w / 2 + 0.04), baseY + h * 0.72, zMid + 0.15, 0.14, 0.06, d - 0.9, URBAN_METAL);
      if (b.quality !== "low") {
        b.box(sx * (w / 2 + 0.04), baseY + h * 0.62, zMid + 0.15, 0.14, 0.05, d - 0.9, URBAN_METAL);
      }
    }
    b.box(0, baseY + h - 0.18, zMid, w + 0.12, 0.22, d + 0.12, URBAN_METAL);
  } else if (facadeStyle === "anatolia") {
    // Anatolia: brick dado with projecting sandstone ledge, dark heavy timber corner posts & mid-beam
    b.box(0, baseY + 1.0, zMid, w + 0.2, 0.12, d + 0.2, ANATOLIA_STONE);
    for (const sx of [-1, 1]) {
      b.box(sx * (w / 2 - 0.12), baseY + h / 2, zFront + 0.02, 0.4, h + 0.08, 0.4, ANATOLIA_TIMBER);
      b.box(sx * (w / 2 - 0.12), baseY + 0.52, zFront + 0.06, 0.48, 1.02, 0.46, ANATOLIA_BRICK);
    }
    b.box(0, baseY + h - 0.26, zMid, w + 0.16, 0.32, d + 0.16, ANATOLIA_TIMBER);
    // Warm brick entrance portal pilasters
    for (const sx of [-1, 1]) {
      b.box(sx * 1.0, baseY + 1.25, zFront + 0.07, 0.22, 2.46, 0.16, ANATOLIA_TIMBER);
    }
    b.box(0, baseY + 2.44, zFront + 0.09, 2.24, 0.22, 0.2, ANATOLIA_TIMBER);
  } else {
    // Classic
    for (const sx of [-1, 1]) {
      b.soft(sx * (w / 2 - 0.12), baseY + h / 2, zFront - 0.04, 0.34, h + 0.04, 0.34, PALETTE.wood);
    }
    if (lv >= 3) {
      b.box(0, baseY + h - 0.28, zMid, w + 0.1, 0.36, d + 0.1, PALETTE.woodDark);
    }
  }

  // 3. Entrance door + wide warm café windows
  b.door(0, baseY, zFront, { w: 1.72, h: 2.26, frameColor });
  const winW = (w - 2.6) / 2;
  b.windowFront(-(w / 2 + 0.86) / 2 + 0.12, baseY + 1.48, zFront, winW, 1.62, {
    mullions: facadeStyle === "urban" ? 2 : 1,
    frameColor,
  });
  b.windowFront((w / 2 + 0.86) / 2 - 0.12, baseY + 1.48, zFront, winW, 1.62, {
    mullions: facadeStyle === "urban" ? 2 : 1,
    frameColor,
  });
  b.windowSide(-w / 2, baseY + 1.48, zMid + 0.15, d - 1.2, 1.54, -1, {
    mullions: 1,
    frameColor,
  });
  b.windowSide(w / 2, baseY + 1.48, zMid + 0.15, d - 1.2, 1.54, 1, {
    mullions: 1,
    frameColor,
  });

  // Interior counter & sub-upgrade displays visible behind the windows
  if (b.quality !== "low") {
    b.box(-w * 0.28, baseY + 0.96, zFront - 0.06, winW - 0.2, 0.18, 0.16, PALETTE.wood);
    if (espresso > 0) {
      b.box(-w * 0.28, baseY + 1.22, zFront - 0.05, 0.52, 0.36, 0.14, PALETTE.aluminum);
      b.box(-w * 0.28, baseY + 1.12, zFront - 0.04, 0.44, 0.12, 0.14, CAFE_ESPRESSO);
    }
    if (bakery > 0) {
      b.box(w * 0.28, baseY + 1.12, zFront - 0.05, Math.min(1.1, winW - 0.22), 0.44, 0.14, CAFE_CREMA);
      b.box(w * 0.28, baseY + 1.14, zFront - 0.03, Math.min(0.9, winW - 0.36), 0.12, 0.12, HEATER_WARM);
    }
  }

  // 4. Café awning or full veranda pergola (architecturally distinct per family!)
  if (lv <= 3) {
    const awW = w - 0.2;
    if (awningStyle === "aegean") {
      // Aegean: Mediterranean turquoise & off-white woven canvas awning with warm wood side brackets
      const stripes = 7;
      const sw = awW / stripes;
      for (let i = 0; i < stripes; i++) {
        const sx = -awW / 2 + sw * (i + 0.5);
        const col = i % 2 === 0 ? AEGEAN_TURQ : AEGEAN_CANVAS;
        b.box(sx, baseY + 2.54, zFront + 0.54, sw - 0.01, 0.07, 1.08, col, 0.28);
        b.box(sx, baseY + 2.34, zFront + 1.06, sw - 0.01, 0.18, 0.05, col);
      }
      for (const sx of [-awW / 2 + 0.18, awW / 2 - 0.18]) {
        b.box(sx, baseY + 2.36, zFront + 0.48, 0.09, 0.09, 0.92, AEGEAN_WOOD, 0.28);
      }
    } else if (awningStyle === "urban") {
      // Urban: sleek flat cantilevered dark-graphite metal canopy with aluminum louver ribs
      b.box(0, baseY + 2.6, zFront + 0.56, awW + 0.18, 0.11, 1.12, URBAN_DARK);
      b.box(0, baseY + 2.65, zFront + 1.1, awW + 0.2, 0.06, 0.06, URBAN_METAL);
      for (let i = 0; i < 3; i++) {
        b.box(0, baseY + 2.53, zFront + 0.25 + i * 0.3, awW - 0.12, 0.04, 0.08, URBAN_METAL);
      }
      for (const sx of [-awW / 2 + 0.3, awW / 2 - 0.3]) {
        b.box(sx, baseY + 2.86, zFront + 0.52, 0.04, 0.04, 1.02, URBAN_METAL, -0.45);
      }
    } else if (awningStyle === "anatolia") {
      // Anatolia: heavy dark timber pitched eave canopy with terracotta tile trim and angled knee braces
      b.box(0, baseY + 2.58, zFront + 0.54, awW + 0.16, 0.12, 1.08, ANATOLIA_TILE, 0.22);
      b.box(0, baseY + 2.43, zFront + 1.05, awW + 0.2, 0.12, 0.1, ANATOLIA_TIMBER);
      for (const sx of [-awW / 2 + 0.24, -1.05, 1.05, awW / 2 - 0.24]) {
        b.box(sx, baseY + 2.24, zFront + 0.38, 0.1, 0.52, 0.1, ANATOLIA_TIMBER, -0.68);
      }
    } else {
      // Classic: warm brown & cream striped fabric awning
      const stripes = 7;
      const sw = awW / stripes;
      for (let i = 0; i < stripes; i++) {
        const sx = -awW / 2 + sw * (i + 0.5);
        const col = i % 2 === 0 ? CAFE_AWNING : PALETTE.plasterLight;
        b.box(sx, baseY + 2.52, zFront + 0.48, sw - 0.01, 0.07, 0.96, col, 0.26);
        b.box(sx, baseY + 2.34, zFront + 0.95, sw - 0.01, 0.15, 0.05, col);
      }
    }
  } else {
    // L4–L8 veranda pergola (keeps z = +3.3 entry open!)
    const pDepth = lv >= 6 ? 2.55 : 2.15;
    const pFront = zFront + pDepth;
    if (awningStyle === "aegean") {
      // Aegean: stone-based cedar columns, cream-white timber fascia, turquoise woven shade sail bands
      for (const sx of [-w / 2 + 0.16, -1.25, 1.25, w / 2 - 0.16]) {
        b.box(sx, baseY + 0.34, pFront, 0.26, 0.68, 0.26, AEGEAN_STONE);
        b.box(sx, baseY + 1.72, pFront, 0.13, 2.08, 0.13, AEGEAN_WOOD);
      }
      b.box(0, baseY + 2.78, pFront, w + 0.08, 0.18, 0.18, AEGEAN_CANVAS);
      const slats = b.quality === "low" ? 3 : lv >= 6 ? 7 : 5;
      for (let i = 0; i < slats; i++) {
        const bx = -(w - 0.4) / 2 + (i * (w - 0.4)) / (slats - 1);
        b.box(bx, baseY + 2.88, zFront + pDepth / 2, 0.11, 0.11, pDepth + 0.26, AEGEAN_WOOD_LIGHT);
      }
      // Woven turquoise-and-cream shade fabric panels resting on pergola rafters
      b.box(-w * 0.26, baseY + 2.95, zFront + pDepth * 0.5, w * 0.38, 0.04, pDepth - 0.2, AEGEAN_TURQ);
      b.box(w * 0.26, baseY + 2.95, zFront + pDepth * 0.5, w * 0.38, 0.04, pDepth - 0.2, AEGEAN_CANVAS);
      b.lightFixture(0, baseY + 2.66, zFront + 0.95, "downlight", { w: 1.8 });
      b.railing(-w / 2 + 0.16, pFront, -1.35, pFront, baseY, { h: 0.76, glass: false, color: AEGEAN_CANVAS });
      b.railing(1.35, pFront, w / 2 - 0.16, pFront, baseY, { h: 0.76, glass: false, color: AEGEAN_CANVAS });
    } else if (awningStyle === "urban") {
      // Urban: slender graphite steel columns, crisp perimeter frame, horizontal aluminum louvers & glass-rail balustrade
      for (const sx of [-w / 2 + 0.16, -1.25, 1.25, w / 2 - 0.16]) {
        b.box(sx, baseY + 1.38, pFront, 0.1, 2.74, 0.1, URBAN_DARK);
      }
      b.box(0, baseY + 2.76, pFront, w + 0.12, 0.16, 0.16, URBAN_DARK);
      b.box(0, baseY + 2.82, pFront + 0.08, w + 0.14, 0.05, 0.05, URBAN_METAL);
      const blades = b.quality === "low" ? 3 : lv >= 6 ? 6 : 5;
      for (let i = 0; i < blades; i++) {
        const bz = zFront + 0.28 + (i * (pDepth - 0.42)) / (blades - 1);
        b.box(0, baseY + 2.82, bz, w - 0.24, 0.05, 0.14, URBAN_METAL);
      }
      b.lightFixture(0, baseY + 2.66, zFront + 0.95, "downlight", { w: 1.8 });
      b.railing(-w / 2 + 0.16, pFront, -1.35, pFront, baseY, { h: 0.78, glass: true, color: URBAN_DARK });
      b.railing(1.35, pFront, w / 2 - 0.16, pFront, baseY, { h: 0.78, glass: true, color: URBAN_DARK });
    } else if (awningStyle === "anatolia") {
      // Anatolia: brick pier bases, thick dark walnut posts, stepped beam eaves with terracotta cap & wooden rails
      for (const sx of [-w / 2 + 0.16, -1.25, 1.25, w / 2 - 0.16]) {
        b.box(sx, baseY + 0.42, pFront, 0.34, 0.84, 0.34, ANATOLIA_BRICK);
        b.box(sx, baseY + 0.86, pFront, 0.4, 0.08, 0.4, ANATOLIA_STONE);
        b.box(sx, baseY + 1.82, pFront, 0.16, 1.88, 0.16, ANATOLIA_TIMBER);
      }
      b.box(0, baseY + 2.78, pFront, w + 0.16, 0.2, 0.2, ANATOLIA_TIMBER);
      b.box(0, baseY + 2.93, pFront + 0.04, w + 0.24, 0.1, 0.28, ANATOLIA_TILE);
      const rafters = b.quality === "low" ? 3 : lv >= 6 ? 7 : 5;
      for (let i = 0; i < rafters; i++) {
        const bx = -(w - 0.4) / 2 + (i * (w - 0.4)) / (rafters - 1);
        b.box(bx, baseY + 2.86, zFront + pDepth / 2, 0.12, 0.12, pDepth + 0.32, ANATOLIA_TIMBER);
      }
      b.lightFixture(0, baseY + 2.66, zFront + 0.95, "downlight", { w: 1.8 });
      b.railing(-w / 2 + 0.16, pFront, -1.35, pFront, baseY, { h: 0.78, glass: false, color: ANATOLIA_TIMBER });
      b.railing(1.35, pFront, w / 2 - 0.16, pFront, baseY, { h: 0.78, glass: false, color: ANATOLIA_TIMBER });
    } else {
      // Classic timber pergola
      for (const sx of [-w / 2 + 0.16, -1.25, 1.25, w / 2 - 0.16]) {
        b.box(sx, baseY + 1.38, pFront, 0.11, 2.72, 0.11, PALETTE.woodDark);
      }
      b.box(0, baseY + 2.76, pFront, w - 0.1, 0.14, 0.14, PALETTE.woodDark);
      const slats = b.quality === "low" ? 3 : lv >= 6 ? 9 : 7;
      for (let i = 0; i < slats; i++) {
        const bx = -(w - 0.4) / 2 + (i * (w - 0.4)) / (slats - 1);
        b.box(bx, baseY + 2.86, zFront + pDepth / 2, 0.1, 0.1, pDepth + 0.2, PALETTE.woodLight);
      }
      b.lightFixture(0, baseY + 2.66, zFront + 0.95, "downlight", { w: 1.8 });
      b.railing(-w / 2 + 0.16, pFront, -1.35, pFront, baseY, { h: 0.72, glass: false, color: PALETTE.woodDark });
      b.railing(1.35, pFront, w / 2 - 0.16, pFront, baseY, { h: 0.72, glass: false, color: PALETTE.woodDark });
    }
  }

  // 5. Roof: family-distinct eaves & cornice silhouette
  let roofY;
  if (facadeStyle === "aegean") {
    // Aegean: stepped cream-white Mediterranean parapet cornice with warm stone cap
    roofY = b.roofTrim(0, baseY + h, zMid, w + 0.34, d + 0.34, {
      h: 0.3,
      color: AEGEAN_CANVAS,
    });
    b.box(0, roofY + 0.04, zMid, w + 0.42, 0.09, d + 0.42, AEGEAN_STONE);
  } else if (facadeStyle === "urban") {
    // Urban: crisp cantilevered thin flat graphite roof plate + silver edge strip
    roofY = b.roofTrim(0, baseY + h, zMid, w + 0.64, d + 0.64, {
      h: 0.2,
      color: URBAN_DARK,
    });
    b.box(0, baseY + h + 0.18, zFront + 0.33, w + 0.66, 0.06, 0.06, URBAN_METAL);
  } else if (facadeStyle === "anatolia") {
    // Anatolia: double-tiered stepped eaves with terracotta cap ridge
    roofY = b.roofTrim(0, baseY + h, zMid, w + 0.7, d + 0.7, {
      h: 0.22,
      color: ANATOLIA_TIMBER,
    });
    b.box(0, roofY + 0.11, zMid, w + 0.38, 0.22, d + 0.38, ANATOLIA_TILE);
    roofY += 0.22;
  } else {
    roofY = b.roofTrim(0, baseY + h, zMid, w + 0.42, d + 0.42, {
      h: 0.28,
      color: CAFE_ESPRESSO,
    });
  }
  b.brand(0, baseY + h + 0.14, zFront + 0.24, w + 0.44, 0.1, 0.05);
  if (lv < 8) b.hvacUnit(-w * 0.26, roofY, zMid - 0.6, { w: 0.92, h: 0.48, d: 0.76 });
  if (lv >= 5 && lv < 8) {
    // Clerestory café skylight lantern on roof
    const lanternCol =
      facadeStyle === "aegean"
        ? AEGEAN_WOOD
        : facadeStyle === "urban"
          ? URBAN_DARK
          : facadeStyle === "anatolia"
            ? ANATOLIA_TIMBER
            : CAFE_ESPRESSO;
    b.box(0.5, roofY + 0.22, zMid - 0.2, 2.5, 0.42, 1.35, lanternCol);
    b.interior(0.5, roofY + 0.22, zMid - 0.2, 2.34, 0.3, 1.18);
    b.glass(0.5, roofY + 0.22, zMid - 0.2, 2.54, 0.32, 1.38);
  }

  // 6. Outdoor café tables (flanking the center walkway z = +3.3!)
  cafeTable(b, -2.15, baseY, zFront + 1.55, lv <= 3 || lv >= 7, awningStyle);
  cafeTable(b, 2.15, baseY, zFront + 1.55, lv <= 3 || lv >= 7, awningStyle);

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
  const potColor =
    facadeStyle === "aegean"
      ? AEGEAN_CANVAS
      : facadeStyle === "urban"
        ? URBAN_DARK
        : facadeStyle === "anatolia"
          ? ANATOLIA_BRICK
          : PALETTE.terracotta;
  b.planter(-w / 2 + 0.1, baseY, zFront + 0.48, { size: 0.56, potColor });
  b.planter(w / 2 - 0.1, baseY, zFront + 0.48, { size: 0.56, potColor });
  b.lightFixture(-1.08, baseY + 1.98, zFront, "sconce");
  b.lightFixture(1.08, baseY + 1.98, zFront, "sconce");

  // 7. Architectural café signboard frame
  const signW = Math.min(4.8, w - 0.6);
  if (lv >= 2) {
    for (const side of [-1,1]) {
      b.box(side*(w/2-0.18),baseY+h/2,zFront+0.11,0.24,h,0.25,CAFE_ESPRESSO);
      b.planter(side*(w/2-0.36),baseY,zFront+0.43,{size:0.55,potColor:CAFE_ESPRESSO});
    }
  }
  const crown = lv === 8 ? skyRoom(b,roofY,zMid-0.39,w-1.1,d-1.48,CAFE_ESPRESSO,true) : 0;
  const signY = roofY + 0.24;
  if (signStyle === "aegean") {
    b.soft(0, signY, zFront + 0.12, signW + 0.24, 0.72, 0.28, AEGEAN_CANVAS);
    b.box(0, signY + 0.39, zFront + 0.14, signW + 0.32, 0.09, 0.32, AEGEAN_WOOD);
    b.box(-signW / 2 - 0.06, signY, zFront + 0.16, 0.12, 0.68, 0.28, AEGEAN_TURQ);
    b.box(signW / 2 + 0.06, signY, zFront + 0.16, 0.12, 0.68, 0.28, AEGEAN_TURQ);
  } else if (signStyle === "urban") {
    b.box(0, signY, zFront + 0.12, signW + 0.16, 0.68, 0.24, URBAN_DARK);
    b.box(0, signY + 0.36, zFront + 0.15, signW + 0.22, 0.05, 0.26, URBAN_METAL);
    b.box(0, signY - 0.36, zFront + 0.15, signW + 0.22, 0.05, 0.26, URBAN_METAL);
  } else if (signStyle === "anatolia") {
    b.box(0, signY, zFront + 0.12, signW + 0.28, 0.74, 0.3, ANATOLIA_TIMBER);
    b.box(0, signY + 0.42, zFront + 0.14, signW + 0.42, 0.12, 0.36, ANATOLIA_TILE);
    b.box(-signW / 2 - 0.12, signY, zFront + 0.14, 0.18, 0.76, 0.32, ANATOLIA_BRICK);
    b.box(signW / 2 + 0.12, signY, zFront + 0.14, 0.18, 0.76, 0.32, ANATOLIA_BRICK);
  } else {
    b.soft(0, signY, zFront + 0.12, signW, 0.64, 0.28, CAFE_ESPRESSO);
  }
  b.signBoard({
    text: lv >= 6 ? "OTOYOL KAFE & TERAS" : lv >= 3 ? "OTOYOL KAFE" : "KAFE",
    variant: signStyle === "aegean" ? "light" : "dark",
    x: 0,
    y: signY,
    z: zFront + 0.28,
    w: Math.min(4.5, w - 0.85),
    h: 0.52,
    fontSize: lv >= 6 ? 38 : 48,
  });

  return {
    meta: {
      roofY: crown || roofY,
      height: crown || signY + 0.5,
      starY: crown ? crown + 0.3 : signY + 0.6,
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
    architecture: options.architecture,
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
