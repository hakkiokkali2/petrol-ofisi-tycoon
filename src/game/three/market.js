import {
  GROUND_Y,
  PALETTE,
  createBuilding,
  getSharedPool,
} from "./models/shared.js";

// ============================================================================
// 8-Tier Station Market (Built on models/shared.js)
// Clean, grounded Turkish fuel-station market architecture:
// - Zero PointLights (uses controlled emissive glass/interior/fixtures/signs)
// - No excessive neon/LED strips; natural balanced palette & proportions
// - Fits strictly inside the 14 x 10 m parcel ([-7, +7] x [-5, +5])
// - Supports 4 architectural families (classic, aegean, urban, anatolia)
//   and 5 independent parts across all 8 tiers:
//   facade, entrance, awning, windows, plinth.
// ============================================================================

const SHELF_COLORS = [0xd68545, 0x529b82, 0x5483a6, 0xddb04a, 0xc45147];

const MARKET_COLORS = {
  aegean: {
    wall: 0xfff0d4,
    wallAlt: 0xf7e7ca,
    stoneLight: 0xf3e5ce,
    stone: 0xdcc5a2,
    wood: 0xb47746,
    woodLight: 0xd49d64,
    turquoise: 0x267c78,
    turquoiseSoft: 0x368985,
  },
  urban: {
    wall: 0xe2e7eb,
    wallAlt: 0xd5dce2,
    graphite: 0x273038,
    midGray: 0x4f5c68,
    darkRecess: 0x1b232a,
    aluminum: 0xc2ccd4,
  },
  anatolia: {
    wall: 0xe8d5b8,
    wallAlt: 0xdcc4a2,
    stone: 0xd2ba96,
    brick: 0x9b573e,
    terracotta: 0xa8553a,
    darkWood: 0x5b3b27,
    darkMetal: 0x2e3439,
  },
};

const TIER_META = [
  { roofY: 3.3, flagX: 3.1, flagZ: -0.2, starY: 3.68, starZ: 2.5, festY: 3.05, festW: 6.8, festZ: 2.3, vipX: 2.0, vipZ: -0.3 },
  { roofY: 3.62, flagX: 3.5, flagZ: -0.2, starY: 4.22, starZ: 2.58, festY: 3.38, festW: 7.8, festZ: 2.48, vipX: 2.3, vipZ: -0.3 },
  { roofY: 3.96, flagX: 4.1, flagZ: -0.4, starY: 4.64, starZ: 2.94, festY: 3.68, festW: 9.0, festZ: 2.62, vipX: 2.8, vipZ: -0.4 },
  { roofY: 4.24, flagX: 4.5, flagZ: -0.5, starY: 5.26, starZ: 3.04, festY: 3.96, festW: 10.0, festZ: 2.7, vipX: 3.1, vipZ: -0.5 },
  { roofY: 5.58, flagX: 4.8, flagZ: -0.6, starY: 6.38, starZ: 3.12, festY: 5.24, festW: 10.8, festZ: 2.78, vipX: 3.4, vipZ: -0.7 },
  { roofY: 6.88, flagX: 5.1, flagZ: -0.7, starY: 7.68, starZ: 2.88, festY: 6.46, festW: 11.4, festZ: 2.76, vipX: 3.6, vipZ: -0.9 },
  { roofY: 7.16, flagX: 5.0, flagZ: -1.9, starY: 7.98, starZ: 1.56, festY: 6.66, festW: 12.0, festZ: 2.68, vipX: 3.5, vipZ: -1.8 },
  { roofY: 7.46, flagX: 5.2, flagZ: -2.0, starY: 8.32, starZ: 1.62, festY: 6.88, festW: 12.4, festZ: 2.68, vipX: 3.7, vipZ: -1.9 },
];

export function clampMarketLevel(level) {
  const n = Math.floor(Number(level) || 1);
  return Math.max(1, Math.min(8, n));
}

export function marketMeta(level) {
  return TIER_META[clampMarketLevel(level) - 1];
}

function part(b, key) {
  return typeof b.partStyle === "function"
    ? b.partStyle(key)
    : b.architecture || "classic";
}

// 1. Plinth (Alt kaide kaplaması)
function marketPlinth(b, w, d, h, classicOpts = {}) {
  const st = part(b, "plinth");
  if (st === "aegean") {
    const c = MARKET_COLORS.aegean;
    const y = b.plinth(w, d, h, { topColor: c.stoneLight, edgeColor: c.stone });
    b.box(0, GROUND_Y + h * 0.5, d / 2 + 0.015, w * 0.38, h * 0.48, 0.04, c.turquoise);
    return y;
  }
  if (st === "urban") {
    const c = MARKET_COLORS.urban;
    const y = b.plinth(w, d, h, { topColor: c.wallAlt, edgeColor: c.graphite });
    b.box(0, y - 0.02, d / 2 + 0.015, w + 0.04, 0.045, 0.05, c.aluminum);
    return y;
  }
  if (st === "anatolia") {
    const c = MARKET_COLORS.anatolia;
    const y = b.plinth(w, d, h, { topColor: c.stone, edgeColor: c.brick });
    b.box(0, GROUND_Y + h * 0.88, d / 2 + 0.02, w + 0.08, 0.06, 0.06, c.stone);
    return y;
  }
  return b.plinth(w, d, h, classicOpts);
}

// 2. Facade wall/dado colors & architectural corner/roof treatment (Cephe kaplaması)
function wallColor(b, classicHex = PALETTE.plaster) {
  const st = part(b, "facade");
  if (st === "aegean") return MARKET_COLORS.aegean.wall;
  if (st === "urban") return MARKET_COLORS.urban.wall;
  if (st === "anatolia") return MARKET_COLORS.anatolia.wall;
  return classicHex;
}

function upperWallColor(b, classicHex = PALETTE.plasterLight) {
  const st = part(b, "facade");
  if (st === "aegean") return MARKET_COLORS.aegean.wallAlt;
  if (st === "urban") return MARKET_COLORS.urban.wallAlt;
  if (st === "anatolia") return MARKET_COLORS.anatolia.wallAlt;
  return classicHex;
}

function dadoColor(b, classicHex = PALETTE.slate) {
  const st = part(b, "facade");
  if (st === "aegean") return MARKET_COLORS.aegean.stone;
  if (st === "urban") return MARKET_COLORS.urban.graphite;
  if (st === "anatolia") return MARKET_COLORS.anatolia.brick;
  return classicHex;
}

function facadeDetails(b, baseY, zFront, w, h, zMid = 0) {
  const st = part(b, "facade");
  if (st === "classic") return;

  if (st === "aegean") {
    const c = MARKET_COLORS.aegean;
    // Vertical warm wood slat accents on facade edges (concise count for budget; 1 beam in low mode)
    const slats = b.quality === "low" ? 1 : 3;
    for (const sx of [-1, 1]) {
      for (let i = 0; i < slats; i++) {
        const px = sx * (w / 2 - 0.14 - i * 0.15);
        b.box(px, baseY + h * 0.54, zFront + 0.08, 0.085, h * 0.84, 0.11, i % 2 ? c.woodLight : c.wood);
      }
      b.box(sx * (w / 2 + 0.03), baseY + 0.36, zMid, 0.1, 0.72, 0.6, c.stone);
    }
    return;
  }

  if (st === "urban") {
    const c = MARKET_COLORS.urban;
    // Slim graphite & brushed aluminum architectural corner framing + horizontal sun-louvers
    for (const sx of [-1, 1]) {
      b.box(sx * (w / 2 + 0.02), baseY + h / 2, zFront + 0.06, 0.12, h, 0.18, c.graphite);
      b.box(sx * (w / 2 + 0.08), baseY + h / 2, zFront + 0.07, 0.04, h - 0.04, 0.2, c.aluminum);
    }
    const louverRows = b.quality === "low" ? 1 : 2;
    for (let r = 0; r < louverRows; r++) {
      b.box(0, baseY + h - 0.28 - r * 0.16, zFront + 0.14, w - 0.3, 0.04, 0.18, c.aluminum);
    }
    return;
  }

  if (st === "anatolia") {
    const c = MARKET_COLORS.anatolia;
    // Natural stone corner piers + substantial dark metal corner angle + timber belt band
    for (const sx of [-1, 1]) {
      b.box(sx * (w / 2 - 0.04), baseY + h / 2, zFront + 0.04, 0.44, h, 0.28, c.stone);
      b.box(sx * (w / 2 + 0.11), baseY + h / 2, zFront + 0.08, 0.12, h, 0.22, c.darkMetal);
    }
    b.box(0, baseY + 0.72, zFront + 0.05, w + 0.14, 0.09, 0.12, c.darkWood);
  }
}

function marketRoofTrim(b, cx, roofY, cz, w, d, opts = {}) {
  const st = part(b, "facade");
  const h = opts.h ?? 0.28;
  if (st === "aegean") {
    const c = MARKET_COLORS.aegean;
    b.box(cx, roofY + 0.05, cz, w + 0.2, 0.08, d + 0.2, c.wood);
    const top = b.roofTrim(cx, roofY + 0.04, cz, w + 0.38, d + 0.38, {
      h: Math.max(0.2, h - 0.04),
      color: c.wall,
      deckColor: c.stoneLight,
    });
    b.box(cx, roofY + h + 0.03, cz + (d + 0.38) / 2 + 0.01, w + 0.36, 0.065, 0.05, c.turquoise);
    return top;
  }
  if (st === "urban") {
    const c = MARKET_COLORS.urban;
    const top = b.roofTrim(cx, roofY, cz, w + 0.24, d + 0.24, {
      h,
      color: c.graphite,
      deckColor: c.midGray,
    });
    b.box(cx, roofY + h - 0.03, cz, w + 0.46, 0.065, d + 0.46, c.aluminum);
    return top;
  }
  if (st === "anatolia") {
    const c = MARKET_COLORS.anatolia;
    b.box(cx, roofY + 0.05, cz, w + 0.14, 0.1, d + 0.14, c.darkWood);
    const top = b.roofTrim(cx, roofY + 0.04, cz, w + 0.44, d + 0.44, {
      h: Math.max(0.2, h - 0.04),
      color: c.stone,
      deckColor: c.wallAlt,
    });
    b.box(cx, roofY + h + 0.03, cz, w + 0.38, 0.07, d + 0.38, c.terracotta);
    return top;
  }
  return b.roofTrim(cx, roofY, cz, w, d, opts);
}

// 3. Windows (Pencere doğramaları)
function windowFrameColor(b) {
  const st = part(b, "windows");
  if (st === "aegean") return MARKET_COLORS.aegean.turquoise;
  if (st === "urban") return MARKET_COLORS.urban.aluminum;
  if (st === "anatolia") return MARKET_COLORS.anatolia.darkWood;
  return PALETTE.anthracite;
}

function marketWindowFront(b, cx, cy, zFront, w, h, opts = {}) {
  const st = part(b, "windows");
  b.windowFront(cx, cy, zFront, w, h, { ...opts, frameColor: windowFrameColor(b) });
  if (st === "aegean") {
    b.box(cx, cy - h / 2 - 0.065, zFront + 0.06, w + 0.18, 0.06, 0.15, MARKET_COLORS.aegean.stoneLight);
    b.box(cx, cy + h / 2 + 0.08, zFront + 0.05, w + 0.18, 0.06, 0.14, MARKET_COLORS.aegean.wood);
  } else if (st === "urban" && b.quality !== "low") {
    b.box(cx, cy + h / 2 + 0.085, zFront + 0.14, w + 0.12, 0.038, 0.2, MARKET_COLORS.urban.aluminum);
  } else if (st === "anatolia") {
    b.box(cx, cy - h / 2 - 0.07, zFront + 0.07, w + 0.24, 0.08, 0.18, MARKET_COLORS.anatolia.stone);
    b.box(cx, cy + h / 2 + 0.09, zFront + 0.07, w + 0.24, 0.09, 0.18, MARKET_COLORS.anatolia.stone);
  }
}

function marketWindowSide(b, xFace, cy, cz, d, h, side = -1, opts = {}) {
  const st = part(b, "windows");
  b.windowSide(xFace, cy, cz, d, h, side, { ...opts, frameColor: windowFrameColor(b) });
  if (st === "urban" && b.quality !== "low") {
    b.box(xFace + side * 0.12, cy + h / 2 + 0.08, cz, 0.18, 0.038, d + 0.12, MARKET_COLORS.urban.aluminum);
  } else if (st === "anatolia") {
    b.box(xFace + side * 0.06, cy + h / 2 + 0.08, cz, 0.16, 0.08, d + 0.2, MARKET_COLORS.anatolia.stone);
  }
}

function marketCurtainWall(b, cx, baseY, zFront, w, h, opts = {}) {
  b.curtainWall(cx, baseY, zFront, w, h, { ...opts, frameColor: windowFrameColor(b) });
}

// Low-cost interior shelf silhouettes visible through storefront glass.
function shopWindow(b, cx, cy, zFront, w, h, mullions = 1, rows = 2) {
  marketWindowFront(b, cx, cy, zFront, w, h, { mullions });
  if (b.quality === "low") return;
  for (let r = 0; r < rows; r++) {
    const sy = cy - h * 0.28 + (r * (h * 0.42)) / Math.max(1, rows - 0.35);
    b.box(cx, sy - 0.05, zFront - 0.04, w - 0.2, 0.04, 0.1, PALETTE.woodLight);
    const count = Math.max(2, Math.floor(w * 1.5));
    for (let k = 0; k < count; k++) {
      const ix = cx - (w - 0.42) / 2 + (k / Math.max(1, count - 1)) * (w - 0.42);
      const ih = 0.14 + ((k + r) % 2) * 0.05;
      b.box(
        ix,
        sy + ih / 2 - 0.02,
        zFront - 0.03,
        Math.min(0.24, (w - 0.36) / count - 0.05),
        ih,
        0.08,
        SHELF_COLORS[(k + r * 2) % SHELF_COLORS.length],
      );
    }
  }
}

// 4. Entrance Frame (Giriş çerçevesi)
function entrance(b, x, y, z, options) {
  const st = part(b, "entrance");
  const awSt = part(b, "awning");
  const { w, h } = options;

  if (st === "aegean") {
    const c = MARKET_COLORS.aegean;
    b.door(x, y, z, { ...options, frameColor: c.turquoise });
    const slats = b.quality === "low" ? 1 : 3;
    for (const side of [-1, 1]) {
      const post = x + side * (w / 2 + 0.32);
      b.box(post, y + 0.25, z + 0.18, 0.46, 0.5, 0.42, 0xe2cbab);
      if (slats === 1) {
        b.box(post, y + (h + 0.5) / 2, z + 0.17, 0.32, h - 0.5, 0.23, c.wood);
      } else {
        for (let i = -1; i <= 1; i++) {
          b.box(
            post + i * 0.13,
            y + (h + 0.5) / 2,
            z + 0.17,
            0.095,
            h - 0.5,
            0.23,
            i ? 0xad7344 : 0xd49d64,
          );
        }
      }
    }
    b.box(x, y + h + 0.06, z + 0.21, w + 1.16, 0.13, 0.42, 0xffedcb);
    if (b.level !== 1 && awSt === "aegean") {
      stripedAwning(b, x, y + h + 0.23, z + 0.12, w + 1.11, 0.77);
    }
    return;
  }

  if (st === "urban") {
    const c = MARKET_COLORS.urban;
    b.door(x, y, z, { ...options, frameColor: c.graphite, handleColor: c.aluminum });
    for (const side of [-1, 1]) {
      const px = x + side * (w / 2 + 0.22);
      b.box(px, y + (h + 0.16) / 2, z + 0.18, 0.14, h + 0.16, 0.36, c.graphite);
      b.box(px + side * 0.05, y + (h + 0.16) / 2, z + 0.2, 0.04, h + 0.12, 0.38, c.aluminum);
    }
    b.box(x, y + h + 0.12, z + 0.2, w + 0.72, 0.11, 0.42, c.graphite);
    b.box(x, y + h + 0.19, z + 0.22, w + 0.78, 0.045, 0.44, c.aluminum);
    return;
  }

  if (st === "anatolia") {
    const c = MARKET_COLORS.anatolia;
    b.door(x, y, z, { ...options, frameColor: c.darkWood });
    for (const side of [-1, 1]) {
      const px = x + side * (w / 2 + 0.36);
      b.box(px, y + 0.38, z + 0.22, 0.52, 0.76, 0.46, c.brick);
      b.box(px, y + (h + 0.76) / 2, z + 0.2, 0.38, h - 0.74, 0.38, c.stone);
      b.box(px, y + h * 0.56, z + 0.24, 0.42, 0.1, 0.4, c.darkWood);
    }
    b.box(x, y + h + 0.06, z + 0.22, w + 1.18, 0.15, 0.46, c.darkWood);
    b.soft(x, y + h + 0.2, z + 0.25, w + 1.38, 0.14, 0.54, c.stone);
    b.box(x, y + h + 0.3, z + 0.24, w + 1.24, 0.065, 0.48, c.terracotta);
    return;
  }

  b.door(x, y, z, options);
}

// 5. Awning & Entrance Canopy (Tente ve giriş üstü tasarımı)
function stripedAwning(b, cx, y, zFront, w, depth = 0.9, stripes = 7) {
  const st = part(b, "awning");
  if (st === "urban") {
    const c = MARKET_COLORS.urban;
    // Minimalist flat cantilevered metal canopy with crisp horizontal louvers & thin brand line
    b.box(cx, y + 0.06, zFront + depth * 0.5, w + 0.08, 0.075, depth + 0.08, c.graphite);
    b.box(cx, y + 0.105, zFront + depth * 0.52, w + 0.12, 0.035, depth + 0.12, c.aluminum);
    b.brand(cx, y + 0.055, zFront + depth + 0.055, w + 0.08, 0.045, 0.035);
    if (b.quality !== "low") {
      const bars = 3;
      for (let i = 0; i < bars; i++) {
        const bz = zFront + 0.2 + (i / (bars - 1)) * (depth - 0.26);
        b.box(cx, y - 0.005, bz, w - 0.12, 0.03, 0.06, c.aluminum);
      }
    }
    return;
  }

  if (st === "anatolia") {
    const c = MARKET_COLORS.anatolia;
    // Stepped dark timber & terracotta architectural eave canopy with restrained brand accent
    b.box(cx, y + 0.02, zFront + depth * 0.42, w + 0.04, 0.1, depth * 0.86, c.darkWood);
    b.box(cx, y + 0.12, zFront + depth * 0.5, w + 0.18, 0.09, depth + 0.14, c.stone, 0.14);
    b.box(cx, y + 0.18, zFront + depth * 0.46, w + 0.14, 0.065, depth * 0.94, c.terracotta, 0.14);
    b.brand(cx, y + 0.02, zFront + depth * 0.86, w + 0.06, 0.05, 0.04);
    if (b.quality !== "low") {
      for (const s of [-1, 1]) {
        b.box(cx + s * (w * 0.42), y - 0.09, zFront + depth * 0.34, 0.1, 0.14, depth * 0.62, c.darkMetal);
      }
    }
    return;
  }

  const count = b.quality === "low" ? Math.min(5, stripes) : stripes;
  const sw = w / count;
  const tilt = 0.26;
  for (let i = 0; i < count; i++) {
    const sx = cx - w / 2 + sw * (i + 0.5);
    if (st === "aegean") {
      const fabric = i % 2 ? 0xffedcb : 0x368985;
      b.box(sx, y, zFront + depth * 0.45, sw - 0.01, 0.07, depth, fabric, tilt);
      if (i === 0 || i === count - 1)
        b.brand(sx, y - 0.17, zFront + depth * 0.92, sw - 0.01, 0.14, 0.05);
      else
        b.box(sx, y - 0.17, zFront + depth * 0.92, sw - 0.01, 0.14, 0.05, fabric);
    } else if (i % 2 === 0) {
      b.brand(sx, y, zFront + depth * 0.45, sw - 0.01, 0.07, depth, tilt);
      b.brand(sx, y - 0.17, zFront + depth * 0.92, sw - 0.01, 0.14, 0.05);
    } else {
      b.box(sx, y, zFront + depth * 0.45, sw - 0.01, 0.07, depth, PALETTE.plasterLight, tilt);
      b.box(sx, y - 0.17, zFront + depth * 0.92, sw - 0.01, 0.14, 0.05, PALETTE.plasterLight);
    }
  }
}

function marketCanopy(b, cx, y, zFront, w, depth = 1.1, options = {}) {
  const st = part(b, "awning");
  if (st === "aegean") {
    const c = MARKET_COLORS.aegean;
    b.canopy(cx, y, zFront, w + 0.18, depth + 0.08, {
      ...options,
      color: c.wall,
      woodSoffit: true,
    });
    b.box(cx, y + 0.11, zFront + depth + 0.08, w + 0.2, 0.06, 0.06, c.turquoise);
    return;
  }
  if (st === "urban") {
    const c = MARKET_COLORS.urban;
    b.box(cx, y, zFront + depth * 0.5, w + 0.24, 0.1, depth + 0.1, c.graphite);
    b.box(cx, y + 0.07, zFront + depth * 0.52, w + 0.28, 0.04, depth + 0.14, c.aluminum);
    if (options.brandStripe) {
      b.brand(cx, y, zFront + depth + 0.07, w + 0.26, 0.07, 0.05);
    }
    if (options.underLight) {
      b.fixture(cx, y - 0.07, zFront + depth * 0.72, Math.max(0.6, w - 0.5), 0.035, 0.07);
    }
    return;
  }
  if (st === "anatolia") {
    const c = MARKET_COLORS.anatolia;
    b.box(cx, y - 0.02, zFront + depth * 0.45, w + 0.08, 0.12, depth * 0.92, c.darkWood);
    b.soft(cx, y + 0.1, zFront + depth * 0.52, w + 0.34, 0.14, depth + 0.16, c.stone);
    b.box(cx, y + 0.19, zFront + depth * 0.5, w + 0.26, 0.065, depth + 0.08, c.terracotta);
    if (options.brandStripe) {
      b.brand(cx, y - 0.02, zFront + depth + 0.02, w + 0.12, 0.07, 0.05);
    }
    if (options.underLight) {
      b.fixture(cx, y - 0.09, zFront + depth * 0.68, Math.max(0.6, w - 0.5), 0.04, 0.08);
    }
    return;
  }
  b.canopy(cx, y, zFront, w, depth, options);
}

function outdoorRack(b, x, baseY, z, w = 1.6, canopy = true) {
  b.box(x, baseY + 0.54, z, w, 1.08, 0.54, PALETTE.woodDark);
  b.box(x, baseY + 0.44, z + 0.05, w - 0.1, 0.05, 0.48, PALETTE.woodLight);
  b.box(x, baseY + 0.8, z + 0.05, w - 0.1, 0.05, 0.44, PALETTE.woodLight);
  if (b.quality !== "low") {
    const cols = Math.max(3, Math.floor(w * 2));
    for (let i = 0; i < cols; i++) {
      const ix = x - (w - 0.34) / 2 + (i / Math.max(1, cols - 1)) * (w - 0.34);
      b.box(ix, baseY + 0.57, z + 0.07, 0.25, 0.18, 0.3, SHELF_COLORS[i % SHELF_COLORS.length]);
      b.box(ix, baseY + 0.93, z + 0.06, 0.24, 0.18, 0.28, SHELF_COLORS[(i + 2) % SHELF_COLORS.length]);
    }
  }
  if (canopy) {
    for (const s of [-1, 1]) {
      b.box(x + s * (w / 2 - 0.05), baseY + 1.32, z - 0.2, 0.05, 0.58, 0.05, PALETTE.anthracite);
    }
    b.brand(x, baseY + 1.58, z + 0.05, w + 0.14, 0.06, 0.68, 0.22);
  }
}

function seatingSet(b, x, baseY, z, umbrella = false) {
  b.cyl(x, baseY + 0.37, z, 0.05, 0.065, 0.74, PALETTE.anthracite, 8);
  b.cyl(x, baseY + 0.03, z, 0.26, 0.3, 0.06, PALETTE.anthracite, 8);
  b.cyl(x, baseY + 0.76, z, 0.5, 0.5, 0.06, PALETTE.woodLight, 10);
  for (const s of [-1, 1]) {
    const cx = x + s * 0.66;
    b.box(cx, baseY + 0.23, z, 0.06, 0.46, 0.3, PALETTE.anthracite);
    b.soft(cx, baseY + 0.47, z, 0.36, 0.07, 0.36, PALETTE.wood);
    b.soft(cx + s * 0.16, baseY + 0.72, z, 0.06, 0.42, 0.34, PALETTE.wood);
  }
  if (umbrella) {
    b.cyl(x, baseY + 1.44, z, 0.035, 0.035, 1.4, PALETTE.anthracite, 8);
    b.cone(x, baseY + 2.22, z, 1.02, 0.38, PALETTE.plasterLight, 8);
  }
}

function cartBay(b, x, baseY, z, glassRoof = false) {
  const w = 1.55,
    d = 1.18;
  b.box(x, baseY + 0.03, z, w, 0.06, d, PALETTE.concrete);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      b.box(x + sx * (w / 2 - 0.05), baseY + 0.62, z + sz * (d / 2 - 0.05), 0.06, 1.24, 0.06, PALETTE.anthracite);
    }
    b.box(x + sx * (w / 2 - 0.05), baseY + 0.42, z, 0.04, 0.05, d - 0.1, PALETTE.steel);
  }
  if (glassRoof) {
    b.box(x, baseY + 1.26, z, w + 0.08, 0.07, d + 0.08, PALETTE.anthracite);
    b.railGlass(x, baseY + 1.3, z, w - 0.08, 0.04, d - 0.08);
  } else {
    b.brand(x, baseY + 1.26, z, w + 0.1, 0.08, d + 0.1);
  }
  if (b.quality !== "low") {
    for (let i = 0; i < 3; i++) {
      const cx = x - 0.38 + i * 0.38;
      b.box(cx, baseY + 0.44, z + 0.04, 0.25, 0.3, 0.62, PALETTE.aluminum);
      b.brand(cx, baseY + 0.62, z + 0.33, 0.26, 0.06, 0.06);
    }
  }
}

function solarRow(b, startX, roofY, z, count, w = 1.32, d = 0.96, gap = 1.48) {
  for (let i = 0; i < count; i++) {
    const x = startX + i * gap;
    b.box(x, roofY + 0.15, z - d * 0.26, 0.06, 0.3, 0.06, PALETTE.steel);
    b.box(x, roofY + 0.08, z + d * 0.26, 0.06, 0.16, 0.06, PALETTE.steel);
    b.box(x, roofY + 0.21, z, w, 0.05, d, PALETTE.solarFrame, 0.22);
    b.box(x, roofY + 0.24, z, w - 0.08, 0.025, d - 0.08, PALETTE.solarCell, 0.22);
  }
}

function skylight(b, x, roofY, z, w, h, d) {
  b.box(x, roofY + 0.07, z, w + 0.14, 0.14, d + 0.14, PALETTE.anthracite);
  b.interior(x, roofY + 0.14 + h / 2, z, w - 0.1, h - 0.06, d - 0.1);
  b.glass(x, roofY + 0.14 + h / 2, z, w, h, d);
  b.box(x, roofY + 0.14 + h + 0.03, z, w + 0.1, 0.06, d + 0.1, PALETTE.anthracite);
}

// ============================================================================
// TIERS 1–8 (Natural, progressively richer Turkish station market architecture)
// ============================================================================

function buildTier1(b) {
  const baseY = marketPlinth(b, 7.6, 5.0, 0.16);
  const w = 6.9,
    d = 4.1,
    h = 2.86;
  const zFront = d / 2;

  b.soft(0, baseY + h / 2, 0, w, h, d, wallColor(b, PALETTE.plaster));
  b.box(0, baseY + 0.24, 0, w + 0.06, 0.48, d + 0.06, dadoColor(b, PALETTE.slate));
  facadeDetails(b, baseY, zFront, w, h, 0);
  marketWindowSide(b, -w / 2, baseY + 1.54, 0.55, 1.45, 1.32, -1, { mullions: 0 });
  if (b.quality !== "low") {
    for (let i = -2; i <= 1; i++) {
      b.box(-w / 2 - 0.04, baseY + 1.5, -0.75 + i * 0.34, 0.06, 2.0, 0.12, PALETTE.wood);
    }
  }

  entrance(b, 0, baseY, zFront, { w: 1.65, h: 2.2 });
  shopWindow(b, -2.1, baseY + 1.45, zFront, 1.98, 1.48, 1, 2);
  shopWindow(b, 2.1, baseY + 1.45, zFront, 1.98, 1.48, 1, 2);
  stripedAwning(b, 0, baseY + 2.46, zFront, w - 0.16, 0.88, 9);

  const roofY = marketRoofTrim(b, 0, baseY + h, 0, w + 0.34, d + 0.34, { h: 0.24 });
  b.hvacUnit(-1.75, roofY, -0.7, { w: 0.85, h: 0.45, d: 0.7 });

  b.soft(0, baseY + h + 0.18, zFront + 0.22, 3.7, 0.62, 0.24, PALETTE.anthracite);
  b.signBoard({ text: "MİNİ MARKET", variant: "brand", x: 0, y: baseY + h + 0.18, z: zFront + 0.35, w: 3.5, h: 0.52, fontSize: 52 });

  b.planter(-3.1, baseY, zFront + 0.56, { size: 0.58 });
  b.planter(3.1, baseY, zFront + 0.56, { size: 0.58 });
  b.lightFixture(-1.05, baseY + 1.96, zFront, "sconce");
  b.lightFixture(1.05, baseY + 1.96, zFront, "sconce");

  return { meta: TIER_META[0] };
}

function buildTier2(b) {
  const baseY = marketPlinth(b, 8.8, 5.6, 0.18);
  const w = 7.9,
    d = 4.5,
    h = 3.12;
  const zFront = d / 2;

  b.box(0, baseY + 0.015, zFront + 0.34, w + 0.3, 0.03, 0.68, PALETTE.woodLight);
  b.soft(0, baseY + h / 2, 0, w, h, d, wallColor(b, PALETTE.plaster));
  b.box(0, baseY + 0.4, 0, w + 0.08, 0.8, d + 0.08, dadoColor(b, PALETTE.concrete));
  for (const sx of [-1, 1]) {
    b.soft(sx * (w / 2 - 0.05), baseY + h / 2, zFront - 0.05, 0.32, h + 0.04, 0.32, PALETTE.wood);
  }
  facadeDetails(b, baseY, zFront, w, h, 0);

  marketWindowSide(b, -w / 2, baseY + 1.62, 0.3, 2.2, 1.54, -1, { mullions: 1 });
  entrance(b, 0, baseY, zFront, { w: 1.84, h: 2.32 });
  shopWindow(b, -2.42, baseY + 1.54, zFront, 2.26, 1.64, 1, 2);
  shopWindow(b, 2.42, baseY + 1.54, zFront, 2.26, 1.64, 1, 2);

  stripedAwning(b, -2.45, baseY + 2.6, zFront, 2.68, 0.9, 5);
  stripedAwning(b, 2.45, baseY + 2.6, zFront, 2.68, 0.9, 5);
  marketCanopy(b, 0, baseY + 2.64, zFront, 2.25, 1.05, { thickness: 0.16, underLight: true });

  const roofY = marketRoofTrim(b, 0, baseY + h, 0, w + 0.38, d + 0.38, { h: 0.26 });
  b.brand(0, baseY + h + 0.14, zFront + 0.21, w + 0.4, 0.09, 0.05);
  b.soft(0, baseY + h + 0.42, zFront - 0.06, 4.7, 0.64, 0.62, upperWallColor(b, PALETTE.plasterWarm));
  b.box(0, baseY + h + 0.76, zFront - 0.06, 4.86, 0.1, 0.7, PALETTE.anthracite);

  skylight(b, 0, roofY, -0.55, 2.1, 0.3, 1.25);
  b.hvacUnit(-2.4, roofY, -0.82, { w: 1.0, h: 0.54, d: 0.8 });

  outdoorRack(b, -2.9, baseY, zFront + 0.58, 1.4, false);
  b.soft(3.25, baseY + 0.6, zFront + 0.52, 0.82, 1.2, 0.58, PALETTE.plasterLight);
  b.glass(3.25, baseY + 0.66, zFront + 0.82, 0.64, 0.82, 0.04);
  b.interior(3.25, baseY + 0.66, zFront + 0.76, 0.58, 0.74, 0.03);
  b.brand(3.25, baseY + 1.14, zFront + 0.56, 0.84, 0.14, 0.62);

  b.planter(-3.95, baseY, zFront + 0.34, { size: 0.6, tall: true, potColor: PALETTE.wood });
  b.planter(3.95, baseY, zFront + 0.34, { size: 0.6, tall: true, potColor: PALETTE.wood });
  b.lightFixture(-1.12, baseY + 2.04, zFront, "sconce");
  b.lightFixture(1.12, baseY + 2.04, zFront, "sconce");

  b.signBoard({ text: "EKSPRES MARKET", variant: "brand", x: 0, y: baseY + h + 0.42, z: zFront + 0.27, w: 4.4, h: 0.56, fontSize: 44 });
  return { meta: TIER_META[1] };
}

function buildTier3(b) {
  const baseY = marketPlinth(b, 10.6, 6.8, 0.2);
  const w = 9.3,
    d = 4.9,
    h = 3.4;
  const zMid = -0.1;
  const zFront = zMid + d / 2;

  b.soft(0, baseY + h / 2, zMid, w, h, d, wallColor(b, PALETTE.plaster));
  b.box(0, baseY + 0.34, zMid, w + 0.08, 0.68, d + 0.08, dadoColor(b, PALETTE.slate));
  for (const s of [-1, 1]) {
    b.box(s * (w / 2 - 0.14), baseY + h / 2, zFront + 0.05, 0.32, h + 0.06, 0.32, PALETTE.anthracite);
  }
  b.box(0, baseY + h - 0.26, zMid, w + 0.1, 0.34, d + 0.1, PALETTE.wood);
  facadeDetails(b, baseY, zFront, w, h, zMid);

  entrance(b, 0, baseY, zFront, { w: 2.02, h: 2.4 });
  if (part(b, "awning") !== "classic") {
    marketCanopy(b, 0, baseY + 2.66, zFront, 2.7, 0.96, { thickness: 0.14 });
  }
  shopWindow(b, -2.8, baseY + 1.52, zFront, 2.78, 1.88, 2, 3);
  shopWindow(b, 2.8, baseY + 1.52, zFront, 2.78, 1.88, 2, 3);
  marketWindowSide(b, -w / 2, baseY + 1.55, zMid + 0.28, 2.9, 1.8, -1, { mullions: 2 });

  const roofY = marketRoofTrim(b, 0, baseY + h, zMid + 0.28, w + 0.5, d + 1.0, { h: 0.32 });
  b.brand(0, baseY + h + 0.16, zFront + 0.8, w + 0.52, 0.14, 0.06);
  b.lightFixture(0, baseY + h - 0.02, zFront + 0.6, "downlight", { w: 2.6 });

  b.hvacUnit(-3.0, roofY, zMid - 0.9, { w: 1.2, h: 0.62, d: 0.88 });
  b.hvacUnit(-1.55, roofY, zMid - 0.9, { w: 1.05, h: 0.58, d: 0.84 });
  skylight(b, 1.45, roofY, zMid - 0.6, 2.6, 0.38, 1.4);

  b.soft(0, baseY + h + 0.52, zFront + 0.3, 5.4, 0.72, 0.5, PALETTE.anthracite);
  b.signBoard({ text: "7/24 MARKET", variant: "dark", x: 0, y: baseY + h + 0.52, z: zFront + 0.56, w: 5.1, h: 0.62, fontSize: 52 });

  outdoorRack(b, -3.4, baseY, zFront + 0.68, 1.8, true);
  seatingSet(b, 3.85, baseY, zFront + 0.86, false);
  b.planter(4.85, baseY, zFront + 0.34, { size: 0.6, tall: true });
  b.planter(-4.75, baseY, zFront + 0.34, { size: 0.6, tall: true });
  b.lightFixture(-1.26, baseY + 2.08, zFront, "sconce");
  b.lightFixture(1.26, baseY + 2.08, zFront, "sconce");

  return { meta: TIER_META[2] };
}

function buildTier4(b) {
  const baseY = marketPlinth(b, 11.8, 7.6, 0.22);
  const w = 10.2,
    d = 5.3,
    h = 3.64;
  const zMid = -0.25;
  const zFront = zMid + d / 2;

  b.box(-3.8, baseY + 0.015, zFront + 0.88, 3.2, 0.03, 1.65, PALETTE.woodLight);
  b.box(4.05, baseY + 0.015, zFront + 0.9, 3.0, 0.03, 1.7, PALETTE.woodLight);

  b.soft(0, baseY + h / 2, zMid, w, h, d, wallColor(b, PALETTE.plaster));
  b.box(0, baseY + 0.36, zMid, w + 0.1, 0.72, d + 0.1, dadoColor(b, PALETTE.slate));
  facadeDetails(b, baseY, zFront, w, h, zMid);

  // Clean architectural entry portal with warm wood soffit
  const portalH = h + 0.62;
  const portalCol =
    part(b, "entrance") === "aegean"
      ? MARKET_COLORS.aegean.wall
      : part(b, "entrance") === "urban"
        ? MARKET_COLORS.urban.graphite
        : part(b, "entrance") === "anatolia"
          ? MARKET_COLORS.anatolia.darkWood
          : PALETTE.anthracite;
  b.soft(0, baseY + portalH - 0.18, zFront + 0.3, 3.4, 0.36, 1.24, portalCol);
  b.box(0, baseY + portalH - 0.38, zFront + 0.3, 3.08, 0.07, 1.12, PALETTE.woodLight);
  for (const s of [-1, 1]) {
    b.soft(s * 1.56, baseY + portalH / 2, zFront + 0.2, 0.26, portalH, 0.96, portalCol);
    b.box(s * 1.42, baseY + (portalH - 0.36) / 2, zFront + 0.2, 0.06, portalH - 0.42, 0.88, PALETTE.wood);
  }
  b.lightFixture(0, baseY + portalH - 0.42, zFront + 0.6, "downlight", { w: 2.2 });
  entrance(b, 0, baseY, zFront, { w: 2.2, h: 2.48 });
  if (part(b, "awning") !== "classic") {
    stripedAwning(b, -3.35, baseY + 2.86, zFront, 2.9, 0.78, 5);
    stripedAwning(b, 3.35, baseY + 2.86, zFront, 2.9, 0.78, 5);
  }

  shopWindow(b, -3.35, baseY + 1.6, zFront, 2.98, 2.12, 2, 3);
  shopWindow(b, 3.35, baseY + 1.6, zFront, 2.98, 2.12, 2, 3);
  marketWindowSide(b, -w / 2, baseY + 1.6, zMid + 0.7, 3.15, 2.08, -1, { mullions: 2 });
  if (b.quality !== "low") {
    for (let i = 0; i < 4; i++) {
      b.box(-w / 2 - 0.06, baseY + 1.84, zMid - 1.2 - i * 0.36, 0.09, 2.65, 0.09, PALETTE.wood);
    }
  }

  const roofY = marketRoofTrim(b, 0, baseY + h, zMid + 0.22, w + 0.56, d + 0.96, { h: 0.34 });
  b.brand(0, baseY + h + 0.2, zFront + 0.72, w + 0.58, 0.13, 0.06);

  b.hvacUnit(-3.45, roofY, zMid - 1.1, { w: 1.24, h: 0.66, d: 0.9 });
  b.hvacUnit(-1.9, roofY, zMid - 1.1, { w: 1.24, h: 0.66, d: 0.9 });
  if (b.quality !== "low") {
    for (let i = 0; i < 8; i++) {
      b.box(-4.2 + i * 0.44, roofY + 0.42, zMid - 0.52, 0.11, 0.78, 0.05, PALETTE.wood);
    }
  }
  skylight(b, 1.8, roofY, zMid - 0.7, 3.4, 0.44, 1.48);

  b.soft(0, baseY + portalH + 0.32, zFront + 0.36, 5.8, 0.72, 0.48, PALETTE.anthracite);
  b.signBoard({ text: "7/24 İSTASYON MARKET", variant: "dark", x: 0, y: baseY + portalH + 0.32, z: zFront + 0.61, w: 5.5, h: 0.62, fontSize: 38 });

  outdoorRack(b, -3.7, baseY + 0.03, zFront + 0.78, 2.15, true);

  const px = 4.1,
    pz = zFront + 0.96;
  for (const sx of [-1.2, 1.2]) {
    for (const sz of [-0.68, 0.68]) {
      b.box(px + sx, baseY + 1.24, pz + sz, 0.1, 2.44, 0.1, PALETTE.woodDark);
    }
  }
  for (let i = -3; i <= 3; i++) {
    b.box(px + i * 0.4, baseY + 2.48, pz, 0.11, 0.09, 1.62, PALETTE.woodLight);
  }
  seatingSet(b, px, baseY + 0.03, pz, false);

  b.planter(-5.3, baseY, zFront + 0.52, { size: 0.64, tall: true, potColor: PALETTE.wood });
  b.planter(5.35, baseY, zFront + 0.12, { size: 0.64, tall: true, potColor: PALETTE.wood });
  b.lightFixture(-2.1, baseY, zFront + 1.48, "bollard");
  b.lightFixture(2.85, baseY, zFront + 1.48, "bollard");

  return { meta: TIER_META[3] };
}

function buildTier5(b) {
  const baseY = marketPlinth(b, 12.4, 8.0, 0.24);
  const w = 11.0,
    d = 5.9,
    h = 4.95;
  const zMid = -0.5;
  const zFront = zMid + d / 2;

  b.box(0, GROUND_Y + 0.08, zFront + 1.56, 3.6, 0.16, 0.38, PALETTE.concrete);
  b.box(0, GROUND_Y + 0.16, zFront + 1.22, 3.3, 0.14, 0.38, PALETTE.concreteLight);

  b.soft(0, baseY + h / 2, zMid, w, h, d, upperWallColor(b, PALETTE.plasterLight));
  b.box(0, baseY + 0.36, zMid, w + 0.1, 0.72, d + 0.1, dadoColor(b, PALETTE.slate));
  for (const s of [-1, 1]) {
    b.soft(s * (w / 2 - 0.2), baseY + h / 2, zFront - 0.06, 0.66, h + 0.04, 0.7, PALETTE.anthracite);
    b.box(s * (w / 2 - 0.2), baseY + h / 2, zFront + 0.3, 0.4, h - 0.4, 0.07, PALETTE.wood);
  }
  facadeDetails(b, baseY, zFront, w, h, zMid);

  entrance(b, 0, baseY, zFront, { w: 2.38, h: 2.58 });
  shopWindow(b, -3.38, baseY + 1.58, zFront, 3.45, 2.28, 2, 3);
  shopWindow(b, 3.38, baseY + 1.58, zFront, 3.45, 2.28, 2, 3);

  marketCanopy(b, 0, baseY + 2.88, zFront, w + 0.28, 1.2, {
    thickness: 0.2,
    woodSoffit: true,
    brandStripe: true,
    underLight: true,
  });

  marketWindowFront(b, 0, baseY + 3.98, zFront, w - 1.4, 1.44, { mullions: 5 });
  marketWindowSide(b, -w / 2, baseY + 1.58, zMid + 0.85, 3.3, 2.24, -1, { mullions: 2 });
  marketWindowSide(b, -w / 2, baseY + 3.96, zMid + 0.35, 4.2, 1.4, -1, { mullions: 3 });
  if (b.quality !== "low") {
    for (let i = 0; i < 5; i++) {
      b.box(-w / 2 - 0.08, baseY + 2.55, zMid - 1.15 - i * 0.38, 0.12, 4.4, 0.08, PALETTE.wood);
    }
  }

  const roofY = marketRoofTrim(b, 0, baseY + h, zMid + 0.22, w + 0.68, d + 1.2, { h: 0.34 });
  b.brand(0, baseY + h + 0.18, zFront + 0.85, w + 0.7, 0.14, 0.06);

  skylight(b, 0, roofY, zMid - 0.45, 4.8, 0.54, 1.65);
  b.hvacUnit(-3.8, roofY, zMid - 1.7, { w: 1.3, h: 0.66, d: 0.92 });
  solarRow(b, 1.25, roofY, zMid - 1.75, 3, 1.32, 0.98, 1.48);

  b.soft(0, baseY + h + 0.6, zFront + 0.46, 6.4, 0.84, 0.42, PALETTE.anthracite);
  b.signBoard({ text: "SÜPER MARKET", variant: "brand", x: 0, y: baseY + h + 0.6, z: zFront + 0.68, w: 6.1, h: 0.72, fontSize: 54 });

  cartBay(b, -4.45, baseY, zFront + 1.05, false);
  outdoorRack(b, -2.55, baseY, zFront + 0.72, 1.38, false);
  seatingSet(b, 4.45, baseY, zFront + 1.1, true);
  b.planter(-5.6, baseY, zFront + 0.2, { size: 0.68, tall: true, potColor: PALETTE.concreteDark });
  b.planter(5.6, baseY, zFront + 0.2, { size: 0.68, tall: true, potColor: PALETTE.concreteDark });
  b.lightFixture(-2.35, baseY, zFront + 1.6, "bollard");
  b.lightFixture(2.95, baseY, zFront + 1.6, "bollard");

  return { meta: TIER_META[4] };
}

function buildTier6(b) {
  const baseY = marketPlinth(b, 12.8, 8.2, 0.26);
  const w = 11.6,
    d = 6.1,
    h1 = 3.22,
    h2 = 2.86;
  const zMid = -0.6;
  const zFront = zMid + d / 2;

  b.box(0, GROUND_Y + 0.09, zFront + 1.62, 4.0, 0.18, 0.4, PALETTE.concreteDark);
  b.box(0, GROUND_Y + 0.18, zFront + 1.26, 3.6, 0.16, 0.4, PALETTE.concreteLight);

  // Floor 1
  b.soft(0, baseY + h1 / 2, zMid, w, h1, d, wallColor(b, PALETTE.plaster));
  b.box(0, baseY + 0.34, zMid, w + 0.1, 0.68, d + 0.1, dadoColor(b, PALETTE.slate));
  facadeDetails(b, baseY, zFront, w, h1, zMid);

  b.soft(0, baseY + 1.46, zFront + 0.2, 3.1, 2.92, 0.58, PALETTE.anthracite);
  b.brand(0, baseY + 2.82, zFront + 0.5, 3.14, 0.18, 0.07);
  entrance(b, 0, baseY, zFront + 0.38, { w: 2.42, h: 2.54 });
  if (part(b, "awning") !== "classic") {
    marketCanopy(b, 0, baseY + 2.92, zFront + 0.38, 3.2, 0.92, { thickness: 0.14 });
  }
  shopWindow(b, -3.65, baseY + 1.54, zFront, 3.55, 2.22, 2, 3);
  shopWindow(b, 3.65, baseY + 1.54, zFront, 3.55, 2.22, 2, 3);
  marketWindowSide(b, -w / 2, baseY + 1.54, zMid + 0.62, 3.7, 2.2, -1, { mullions: 2 });

  // Mid slab + balcony deck
  const floor2Y = baseY + h1;
  const slabCol =
    part(b, "facade") === "aegean"
      ? MARKET_COLORS.aegean.stone
      : part(b, "facade") === "anatolia"
        ? MARKET_COLORS.anatolia.darkWood
        : PALETTE.anthracite;
  b.soft(0, floor2Y + 0.14, zMid + 0.34, w + 0.44, 0.28, d + 1.1, slabCol);
  b.box(0, floor2Y + 0.29, zFront + 0.3, w + 0.12, 0.05, 0.96, PALETTE.woodLight);
  b.lightFixture(0, floor2Y - 0.01, zFront + 0.72, "downlight", { w: 3.0 });

  // Floor 2
  const f2Base = floor2Y + 0.28;
  b.soft(0, f2Base + h2 / 2, zMid - 0.2, w - 0.3, h2, d - 0.52, upperWallColor(b, PALETTE.plasterLight));
  for (const s of [-1, 1]) {
    b.soft(s * 4.25, f2Base + h2 / 2, zFront - 0.1, 2.8, h2 + 0.04, 1.28, PALETTE.wood);
    marketWindowFront(b, s * 4.25, f2Base + h2 * 0.52, zFront + 0.54, 1.98, 1.76, { mullions: 1 });
  }
  marketWindowFront(b, 0, f2Base + h2 * 0.52, zFront - 0.44, 5.2, 2.08, { mullions: 3 });
  b.railing(-2.75, zFront + 0.8, 2.75, zFront + 0.8, f2Base, { h: 0.84, glass: true });
  b.planter(-2.35, f2Base, zFront + 0.44, { size: 0.48, potColor: PALETTE.concreteDark });
  b.planter(2.35, f2Base, zFront + 0.44, { size: 0.48, potColor: PALETTE.concreteDark });

  marketWindowSide(b, -w / 2 + 0.15, f2Base + h2 * 0.52, zMid + 0.2, 3.9, 1.88, -1, { mullions: 3 });

  const roofY = marketRoofTrim(b, 0, f2Base + h2, zMid + 0.04, w + 0.48, d + 0.64, { h: 0.32 });
  b.brand(0, f2Base + h2 + 0.18, zFront + 0.39, w + 0.5, 0.13, 0.06);
  skylight(b, 0, roofY, zMid - 0.35, 4.4, 0.62, 1.9);
  solarRow(b, 2.85, roofY, zMid - 1.85, 3, 1.0, 0.9, 1.12);
  b.hvacUnit(-4.0, roofY, zMid - 1.8, { w: 1.3, h: 0.66, d: 0.92 });

  b.soft(0, f2Base + h2 + 0.62, zFront + 0.16, 7.0, 0.88, 0.44, PALETTE.anthracite);
  b.signBoard({ text: "SÜPER MARKET 24H", variant: "brand", x: 0, y: f2Base + h2 + 0.62, z: zFront + 0.39, w: 6.65, h: 0.76, fontSize: 46 });

  cartBay(b, -4.65, baseY, zFront + 1.12, true);
  seatingSet(b, 4.55, baseY, zFront + 1.14, true);
  b.planter(-5.85, baseY, zFront + 0.24, { size: 0.68, tall: true, potColor: PALETTE.concreteDark });
  b.planter(5.85, baseY, zFront + 0.24, { size: 0.68, tall: true, potColor: PALETTE.concreteDark });
  b.lightFixture(-2.2, baseY, zFront + 1.66, "bollard");
  b.lightFixture(2.95, baseY, zFront + 1.66, "bollard");

  return { meta: TIER_META[5] };
}

function buildTier7(b) {
  const baseY = marketPlinth(b, 13.2, 8.6, 0.28, { topColor: PALETTE.plasterWarm, edgeColor: PALETTE.concreteDark });
  const w = 12.2,
    d = 6.5,
    h1 = 3.36,
    h2 = 2.88;
  const zMid = -0.8;
  const zFront = zMid + d / 2;

  b.box(0, GROUND_Y + 0.1, zFront + 1.7, 4.4, 0.2, 0.42, PALETTE.concreteDark);
  b.box(0, GROUND_Y + 0.2, zFront + 1.32, 4.0, 0.18, 0.42, PALETTE.concreteLight);

  // Floor 1 — Refined modern station market
  b.soft(0, baseY + h1 / 2, zMid, w, h1, d, upperWallColor(b, PALETTE.plasterLight));
  b.box(0, baseY + 0.32, zMid, w + 0.1, 0.64, d + 0.1, dadoColor(b, PALETTE.anthracite));
  facadeDetails(b, baseY, zFront, w, h1, zMid);

  entrance(b, 0, baseY, zFront, { w: 2.65, h: 2.74, handleColor: PALETTE.warmBrass });
  for (const s of [-1, 1]) {
    b.column(s * 1.56, baseY, zFront + 0.52, h1, 0.15, { color: PALETTE.anthracite });
  }
  marketCanopy(b, 0, baseY + 2.98, zFront, 3.7, 1.32, {
    thickness: 0.16,
    woodSoffit: true,
    underLight: true,
  });

  shopWindow(b, -3.85, baseY + 1.64, zFront, 3.75, 2.46, 2, 3);
  shopWindow(b, 3.85, baseY + 1.64, zFront, 3.75, 2.46, 2, 3);
  marketWindowSide(b, -w / 2, baseY + 1.64, zMid + 0.38, 4.6, 2.46, -1, { mullions: 3 });

  // Floor 2 — Recessed glass gallery + calm open terrace
  const floor2Y = baseY + h1;
  const slabCol =
    part(b, "facade") === "aegean"
      ? MARKET_COLORS.aegean.stone
      : part(b, "facade") === "anatolia"
        ? MARKET_COLORS.anatolia.darkWood
        : PALETTE.anthracite;
  b.soft(0, floor2Y + 0.15, zMid + 0.22, w + 0.48, 0.3, d + 0.98, slabCol);
  const f2Base = floor2Y + 0.3;
  b.box(0, f2Base + 0.03, zFront - 0.24, w + 0.08, 0.06, 1.9, PALETTE.woodLight);

  const f2W = w - 1.1,
    f2D = d - 1.9,
    f2Z = zMid - 0.95;
  const f2Front = f2Z + f2D / 2;
  b.soft(0, f2Base + h2 / 2, f2Z, f2W, h2, f2D, wallColor(b, PALETTE.plaster));
  marketCurtainWall(b, 0, f2Base + 0.22, f2Front, f2W - 1.2, 2.34, { cols: 6, rows: 1 });
  marketWindowSide(b, -f2W / 2, f2Base + h2 * 0.5, f2Z + 0.15, f2D - 0.8, 2.26, -1, { mullions: 2 });

  b.railing(-w / 2 - 0.08, zFront + 0.62, w / 2 + 0.08, zFront + 0.62, f2Base, { h: 0.88, glass: true });
  b.railing(-w / 2 - 0.08, zFront + 0.62, -w / 2 - 0.08, zFront - 1.18, f2Base, { h: 0.88, glass: true });
  b.railing(w / 2 + 0.08, zFront + 0.62, w / 2 + 0.08, zFront - 1.18, f2Base, { h: 0.88, glass: true });

  seatingSet(b, -3.75, f2Base + 0.06, zFront - 0.22, false);
  seatingSet(b, 3.75, f2Base + 0.06, zFront - 0.22, true);
  for (const sx of [-5.0, -2.4]) {
    b.box(sx, f2Base + 1.34, zFront + 0.38, 0.1, 2.6, 0.1, PALETTE.anthracite);
  }
  for (let i = 0; i < 5; i++) {
    b.box(-5.0 + i * 0.65, f2Base + 2.66, zFront - 0.26, 0.1, 0.1, 1.56, PALETTE.woodLight);
  }
  b.planter(-5.55, f2Base + 0.06, zFront + 0.22, { size: 0.48, potColor: PALETTE.concreteDark });
  b.planter(5.55, f2Base + 0.06, zFront + 0.22, { size: 0.48, potColor: PALETTE.concreteDark });

  const roofY = marketRoofTrim(b, 0, f2Base + h2, f2Z + 0.2, f2W + 0.72, f2D + 0.96, { h: 0.34 });
  b.brand(0, f2Base + h2 + 0.2, f2Front + 0.7, f2W + 0.74, 0.13, 0.06);
  skylight(b, 0, roofY, f2Z - 0.15, 4.2, 0.76, 2.0);
  solarRow(b, -4.1, roofY, f2Z - 0.55, 2, 1.22, 1.05, 1.38);
  solarRow(b, 2.75, roofY, f2Z - 0.55, 2, 1.22, 1.05, 1.38);

  b.soft(0, f2Base + h2 + 0.54, f2Front + 0.64, 6.8, 0.86, 0.4, PALETTE.anthracite);
  b.signBoard({ text: "MARKET PLAZA", variant: "dark", x: 0, y: f2Base + h2 + 0.54, z: f2Front + 0.85, w: 6.5, h: 0.74, fontSize: 52 });

  cartBay(b, -4.8, baseY, zFront + 1.18, true);
  seatingSet(b, 4.8, baseY, zFront + 1.18, true);
  b.planter(-6.0, baseY, zFront + 0.16, { size: 0.72, tall: true, potColor: PALETTE.concreteDark });
  b.planter(6.0, baseY, zFront + 0.16, { size: 0.72, tall: true, potColor: PALETTE.concreteDark });
  b.lightFixture(-2.25, baseY, zFront + 1.72, "bollard");
  b.lightFixture(2.95, baseY, zFront + 1.72, "bollard");

  return { meta: TIER_META[6] };
}

function buildTier8(b) {
  const baseY = marketPlinth(b, 13.5, 8.8, 0.3, { topColor: PALETTE.plasterLight, edgeColor: PALETTE.concreteDark });
  const w = 12.7,
    d = 6.8,
    h1 = 3.48,
    h2 = 2.98;
  const zMid = -0.9;
  const zFront = zMid + d / 2;

  b.box(0, GROUND_Y + 0.1, zFront + 1.78, 4.8, 0.2, 0.42, PALETTE.concreteDark);
  b.box(0, GROUND_Y + 0.21, zFront + 1.38, 4.4, 0.18, 0.42, PALETTE.plasterWarm);

  // Floor 1 — Flagship stone & wood trimmed station storefront
  b.soft(0, baseY + h1 / 2, zMid, w, h1, d, upperWallColor(b, PALETTE.plasterLight));
  b.box(0, baseY + 0.34, zMid, w + 0.1, 0.68, d + 0.1, dadoColor(b, PALETTE.anthracite));
  facadeDetails(b, baseY, zFront, w, h1, zMid);

  b.soft(0, baseY + h1 / 2, zFront + 0.28, 3.85, h1 + 0.04, 0.76, PALETTE.anthracite);
  entrance(b, 0, baseY, zFront + 0.62, { w: 2.8, h: 2.86, handleColor: PALETTE.warmBrass });
  for (const s of [-1, 1]) {
    b.column(s * 1.82, baseY, zFront + 0.72, h1, 0.15, { color: PALETTE.warmBrass });
  }
  marketCanopy(b, 0, baseY + 3.14, zFront + 0.4, 4.4, 1.15, {
    thickness: 0.18,
    woodSoffit: true,
    brandStripe: true,
    underLight: true,
  });

  shopWindow(b, -4.15, baseY + 1.72, zFront, 3.95, 2.58, 3, 3);
  shopWindow(b, 4.15, baseY + 1.72, zFront, 3.95, 2.58, 3, 3);
  marketWindowSide(b, -w / 2, baseY + 1.72, zMid + 0.25, 5.2, 2.58, -1, { mullions: 4 });
  if (b.quality !== "low") {
    for (let i = 0; i < 5; i++) {
      b.box(-w / 2 - 0.08, baseY + h1 / 2, zFront - 0.55 - i * 1.25, 0.12, h1, 0.09, PALETTE.wood);
    }
  }

  // Floor 2 — Panoramic gallery with L-shaped timber & glass terrace
  const floor2Y = baseY + h1;
  const slabCol =
    part(b, "facade") === "aegean"
      ? MARKET_COLORS.aegean.stone
      : part(b, "facade") === "anatolia"
        ? MARKET_COLORS.anatolia.darkWood
        : PALETTE.anthracite;
  b.soft(0, floor2Y + 0.16, zMid + 0.24, w + 0.56, 0.32, d + 1.06, slabCol);
  const f2Base = floor2Y + 0.32;
  b.box(0, f2Base + 0.03, zFront - 0.22, w + 0.14, 0.06, 2.05, PALETTE.woodLight);
  b.box(-w / 2 + 0.52, f2Base + 0.03, zMid - 0.1, 1.28, 0.06, d + 0.15, PALETTE.woodLight);

  const f2W = w - 1.8,
    f2D = d - 1.95,
    f2Z = zMid - 0.92;
  const f2Front = f2Z + f2D / 2;
  b.soft(0, f2Base + h2 / 2, f2Z, f2W, h2, f2D, wallColor(b, PALETTE.plaster));
  marketCurtainWall(b, 0, f2Base + 0.2, f2Front, f2W - 1.0, 2.48, { cols: 6, rows: 1 });
  marketWindowSide(b, -f2W / 2, f2Base + h2 * 0.5, f2Z, f2D - 0.75, 2.38, -1, { mullions: 3 });
  marketWindowSide(b, f2W / 2, f2Base + h2 * 0.5, f2Z, f2D - 0.75, 2.38, 1, { mullions: 3 });

  for (const sx of [-1, 1]) {
    b.soft(sx * (f2W / 2 - 0.12), f2Base + h2 / 2, f2Front + 0.04, 0.46, h2 + 0.04, 0.46, PALETTE.anthracite);
  }

  b.railing(-w / 2 - 0.18, zFront + 0.72, w / 2 + 0.18, zFront + 0.72, f2Base, { h: 0.92, glass: true });
  b.railing(-w / 2 - 0.18, zFront + 0.72, -w / 2 - 0.18, zMid - d / 2 - 0.25, f2Base, { h: 0.92, glass: true });
  b.railing(w / 2 + 0.18, zFront + 0.72, w / 2 + 0.18, zFront - 1.25, f2Base, { h: 0.92, glass: true });

  seatingSet(b, -4.0, f2Base + 0.06, zFront - 0.2, false);
  seatingSet(b, 4.0, f2Base + 0.06, zFront - 0.2, true);
  for (const sx of [-5.3, -2.55]) {
    b.box(sx, f2Base + 1.38, zFront + 0.46, 0.11, 2.68, 0.11, PALETTE.anthracite);
  }
  for (let i = 0; i < 6; i++) {
    b.box(-5.3 + i * 0.55, f2Base + 2.74, zFront - 0.24, 0.1, 0.1, 1.68, PALETTE.woodLight);
  }
  for (const tx of [-5.8, -1.7, 1.7, 5.8]) {
    b.planter(tx, f2Base + 0.06, zFront + 0.3, { size: 0.5, tall: true, potColor: PALETTE.concreteDark });
  }

  const roofY = marketRoofTrim(b, 0, f2Base + h2, f2Z + 0.18, f2W + 0.9, f2D + 1.02, { h: 0.36 });
  b.brand(0, f2Base + h2 + 0.22, f2Front + 0.72, f2W + 0.92, 0.14, 0.06);
  skylight(b, 0, roofY, f2Z - 0.15, 4.6, 0.92, 2.3);
  solarRow(b, -4.65, roofY, f2Z - 0.55, 2, 1.35, 1.05, 1.5);
  solarRow(b, 3.15, roofY, f2Z - 0.55, 2, 1.35, 1.05, 1.5);

  b.soft(0, f2Base + h2 + 0.62, f2Front + 0.72, 7.6, 0.92, 0.42, PALETTE.anthracite);
  b.signBoard({ text: "AMİRAL MARKET PLAZA", variant: "dark", x: 0, y: f2Base + h2 + 0.62, z: f2Front + 0.94, w: 7.25, h: 0.8, fontSize: 42 });

  cartBay(b, -4.95, baseY, zFront + 1.22, true);
  seatingSet(b, 4.95, baseY, zFront + 1.22, true);
  b.planter(-6.2, baseY, zFront + 0.28, { size: 0.74, tall: true, potColor: PALETTE.concreteDark });
  b.planter(6.2, baseY, zFront + 0.28, { size: 0.74, tall: true, potColor: PALETTE.concreteDark });
  for (const bx of [-3.6, -2.35, 2.95, 6.1]) {
    b.lightFixture(bx, baseY, zFront + 1.78, "bollard");
  }

  return { meta: TIER_META[7] };
}

const TIER_BUILDERS = [
  buildTier1,
  buildTier2,
  buildTier3,
  buildTier4,
  buildTier5,
  buildTier6,
  buildTier7,
  buildTier8,
];

// ============================================================================
// PUBLIC FACTORY — Keeps 100% compatibility with station3d.test.ts & edit mode
// ============================================================================
export function createMarket(originX = 0, originZ = 0, optionsOrBrand = "#c83c35") {
  const opts =
    typeof optionsOrBrand === "string"
      ? { brandHex: optionsOrBrand }
      : optionsOrBrand || {};

  const controller = createBuilding({
    architecture: opts.architecture,
    id: "market",
    tiers: TIER_BUILDERS,
    footprint: { w: 14, d: 10 },
    entry: [0, 3.3],
    servicePoints: [[0, 3.3]],
    origin: [originX, originZ],
    standalone: Boolean(opts.standalone),
    level: opts.level ?? 1,
    quality: opts.quality ?? "high",
    brandHex: opts.brandHex ?? "#c83c35",
    tone: opts.tone ?? "warm",
    emblem: opts.emblem,
    pool: opts.pool ?? getSharedPool(),
  });

  // Alias setLighting(dusk, quality) -> updateNightLight(dusk, { quality })
  // so existing callers and station3d.test.ts work seamlessly.
  return {
    ...controller,
    setLighting(dusk, quality) {
      controller.updateNightLight(dusk, quality ? { quality } : undefined);
    },
  };
}
