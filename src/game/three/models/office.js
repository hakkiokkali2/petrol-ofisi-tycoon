import {
  GROUND_Y,
  PALETTE,
  createBuilding,
  getSharedPool,
} from "./shared.js";

// ============================================================================
// 5-Level Station Management Office (Built on models/shared.js)
// Visually distinct from Market; preserves headquarters identity across all 5 levels.
// Supports 4 architectural families (classic, aegean, urban, anatolia)
// and 5 customizable parts:
//   - windows  (pencere çerçeveleri)
//   - entrance (giriş çevresi)
//   - facade   (cephe vurguları)
//   - cladding (dış kaplama — levels 2..5)
//   - cornice  (üst kenar detayları)
// ============================================================================

const OFFICE_META = [
  { roofY: 3.16, height: 3.7, starY: 3.68, starZ: 2.38, solarY: 3.26, solarW: 5.2 },
  { roofY: 3.54, height: 4.2, starY: 4.18, starZ: 2.58, solarY: 3.64, solarW: 6.4 },
  { roofY: 6.26, height: 6.9, starY: 6.92, starZ: 2.72, solarY: 6.36, solarW: 7.0 },
  { roofY: 8.94, height: 9.7, starY: 9.62, starZ: 2.86, solarY: 9.04, solarW: 7.4 },
  { roofY: 11.42, height: 12.2, starY: 12.1, starZ: 2.86, solarY: 11.52, solarW: 7.8 },
];

const OFFICE_COLORS = {
  aegean: {
    wall: 0xfff0d4,
    wallAlt: 0xf6e6c8,
    stone: 0xdcc5a2,
    stoneLight: 0xf2e4cc,
    wood: 0xb47746,
    woodLight: 0xd39c64,
    turquoise: 0x267c78,
  },
  urban: {
    wall: 0xe1e6ea,
    wallAlt: 0xd2d9df,
    graphite: 0x273038,
    midGray: 0x4f5c68,
    darkRecess: 0x1b232a,
    aluminum: 0xc2ccd4,
  },
  anatolia: {
    wall: 0xe8d5b8,
    wallAlt: 0xdcc4a2,
    stone: 0xcfb692,
    brick: 0x9b573e,
    terracotta: 0xa8553a,
    darkWood: 0x5b3b27,
    darkMetal: 0x2e3439,
  },
};

export function clampOfficeLevel(level) {
  const n = Math.floor(Number(level) || 1);
  return Math.max(1, Math.min(5, n));
}

export function officeMeta(level) {
  return OFFICE_META[clampOfficeLevel(level) - 1];
}

function part(b, key) {
  return typeof b.partStyle === "function"
    ? b.partStyle(key)
    : b.architecture || "classic";
}

function facadeWall(b, classicHex = PALETTE.concreteLight) {
  const st = part(b, "facade");
  if (st === "aegean") return OFFICE_COLORS.aegean.wall;
  if (st === "urban") return OFFICE_COLORS.urban.wall;
  if (st === "anatolia") return OFFICE_COLORS.anatolia.wall;
  return classicHex;
}

function facadeUpperWall(b, classicHex = PALETTE.plasterLight) {
  const st = part(b, "facade");
  if (st === "aegean") return OFFICE_COLORS.aegean.wallAlt;
  if (st === "urban") return OFFICE_COLORS.urban.wallAlt;
  if (st === "anatolia") return OFFICE_COLORS.anatolia.wallAlt;
  return classicHex;
}

function facadeBaseColor(b, classicHex = PALETTE.slate) {
  const st = part(b, "facade");
  if (st === "aegean") return OFFICE_COLORS.aegean.stone;
  if (st === "urban") return OFFICE_COLORS.urban.graphite;
  if (st === "anatolia") return OFFICE_COLORS.anatolia.brick;
  return classicHex;
}

function officePlinth(b, w, d, h) {
  const st = part(b, "facade");
  if (st === "aegean") {
    return b.plinth(w, d, h, {
      topColor: OFFICE_COLORS.aegean.stoneLight,
      edgeColor: OFFICE_COLORS.aegean.stone,
    });
  }
  if (st === "urban") {
    return b.plinth(w, d, h, {
      topColor: OFFICE_COLORS.urban.midGray,
      edgeColor: OFFICE_COLORS.urban.graphite,
    });
  }
  if (st === "anatolia") {
    return b.plinth(w, d, h, {
      topColor: OFFICE_COLORS.anatolia.stone,
      edgeColor: OFFICE_COLORS.anatolia.brick,
    });
  }
  return b.plinth(w, d, h, {
    topColor: PALETTE.concreteLight,
    edgeColor: PALETTE.concreteDark,
  });
}

// Corporate office window with style-aware framing, sills, and optional louvers.
function officeWindow(b, cx, cy, zFront, w, h, mullions = 1) {
  const st = part(b, "windows");
  const frameColor =
    st === "aegean"
      ? OFFICE_COLORS.aegean.turquoise
      : st === "urban"
        ? OFFICE_COLORS.urban.aluminum
        : st === "anatolia"
          ? OFFICE_COLORS.anatolia.darkWood
          : PALETTE.anthracite;

  b.windowFront(cx, cy, zFront, w, h, { mullions, frameColor });
  if (b.quality !== "low") {
    b.box(cx, cy + h * 0.24, zFront - 0.04, w - 0.14, 0.06, 0.04, PALETTE.concreteLight);
    const sillColor =
      st === "aegean"
        ? OFFICE_COLORS.aegean.stoneLight
        : st === "urban"
          ? OFFICE_COLORS.urban.graphite
          : st === "anatolia"
            ? OFFICE_COLORS.anatolia.stone
            : PALETTE.aluminum;
    b.box(cx, cy - h / 2 - 0.06, zFront + 0.06, w + 0.16, 0.05, 0.14, sillColor);
  }
  if (st === "aegean") {
    b.box(cx, cy + h / 2 + 0.09, zFront + 0.06, w + 0.2, 0.07, 0.15, OFFICE_COLORS.aegean.wood);
  } else if (st === "urban" && b.quality !== "low") {
    // Crisp horizontal aluminum sun-breaker above office window
    b.box(cx, cy + h / 2 + 0.1, zFront + 0.14, w + 0.14, 0.04, 0.22, OFFICE_COLORS.urban.aluminum);
    b.box(cx, cy + h * 0.26, zFront + 0.1, w + 0.04, 0.03, 0.12, OFFICE_COLORS.urban.graphite);
  } else if (st === "anatolia") {
    b.box(cx, cy + h / 2 + 0.1, zFront + 0.07, w + 0.26, 0.09, 0.18, OFFICE_COLORS.anatolia.stone);
    if (b.quality !== "low") {
      for (const s of [-1, 1]) {
        b.box(cx + s * (w / 2 + 0.08), cy, zFront + 0.04, 0.08, h + 0.18, 0.14, OFFICE_COLORS.anatolia.darkWood);
      }
    }
  }
}

function officeSideWindow(b, xFace, cy, cz, d, h, side = -1, mullions = 1) {
  const st = part(b, "windows");
  const frameColor =
    st === "aegean"
      ? OFFICE_COLORS.aegean.turquoise
      : st === "urban"
        ? OFFICE_COLORS.urban.aluminum
        : st === "anatolia"
          ? OFFICE_COLORS.anatolia.darkWood
          : PALETTE.anthracite;
  b.windowSide(xFace, cy, cz, d, h, side, { mullions, frameColor });
  if (b.quality !== "low") {
    b.box(xFace - side * 0.04, cy + h * 0.24, cz, 0.04, 0.06, d - 0.14, PALETTE.concreteLight);
    if (st === "urban") {
      b.box(xFace + side * 0.12, cy + h / 2 + 0.08, cz, 0.2, 0.04, d + 0.14, OFFICE_COLORS.urban.aluminum);
    } else if (st === "anatolia") {
      b.box(xFace + side * 0.06, cy + h / 2 + 0.09, cz, 0.15, 0.08, d + 0.22, OFFICE_COLORS.anatolia.stone);
    }
  }
}

function officeCurtainWall(b, cx, baseY, zFront, w, h, options = {}) {
  const st = part(b, "windows");
  const frameColor =
    st === "aegean"
      ? OFFICE_COLORS.aegean.wood
      : st === "urban"
        ? OFFICE_COLORS.urban.aluminum
        : st === "anatolia"
          ? OFFICE_COLORS.anatolia.darkWood
          : PALETTE.anthracite;
  b.curtainWall(cx, baseY, zFront, w, h, { ...options, frameColor });
  if (st === "urban" && b.quality !== "low") {
    b.box(cx, baseY + h + 0.04, zFront + 0.16, w + 0.14, 0.045, 0.24, OFFICE_COLORS.urban.aluminum);
  } else if (st === "aegean") {
    b.box(cx, baseY + h + 0.05, zFront + 0.1, w + 0.18, 0.08, 0.16, OFFICE_COLORS.aegean.turquoise);
  } else if (st === "anatolia") {
    b.box(cx, baseY + h + 0.06, zFront + 0.09, w + 0.24, 0.1, 0.18, OFFICE_COLORS.anatolia.stone);
  }
}

// Style-aware office entrance surround & canopy.
function officeEntrance(b, cx, baseY, zFront, doorOpts, canopyOpts) {
  const st = part(b, "entrance");
  const dw = doorOpts.w ?? 1.7;
  const dh = doorOpts.h ?? 2.3;
  const cw = canopyOpts.w ?? dw + 0.9;
  const cd = canopyOpts.depth ?? 1.0;
  const cy = canopyOpts.y ?? baseY + dh + 0.22;

  if (st === "aegean") {
    const c = OFFICE_COLORS.aegean;
    b.door(cx, baseY, zFront, { ...doorOpts, frameColor: c.turquoise });
    for (const s of [-1, 1]) {
      const px = cx + s * (dw / 2 + 0.26);
      b.box(px, baseY + 0.26, zFront + 0.16, 0.36, 0.52, 0.34, c.stone);
      b.box(px, baseY + (dh + 0.5) / 2, zFront + 0.14, 0.22, dh - 0.52, 0.24, c.wood);
    }
    b.canopy(cx, cy, zFront, cw + 0.24, cd + 0.08, {
      ...canopyOpts,
      color: c.wall,
      woodSoffit: true,
    });
    b.box(cx, cy + 0.09, zFront + cd + 0.08, cw + 0.26, 0.055, 0.06, c.turquoise);
    return;
  }

  if (st === "urban") {
    const c = OFFICE_COLORS.urban;
    b.door(cx, baseY, zFront, { ...doorOpts, frameColor: c.graphite, handleColor: c.aluminum });
    for (const s of [-1, 1]) {
      b.box(cx + s * (dw / 2 + 0.18), baseY + dh / 2 + 0.05, zFront + 0.14, 0.09, dh + 0.16, 0.28, c.aluminum);
    }
    b.box(cx, cy, zFront + cd * 0.5, cw + 0.3, 0.09, cd + 0.12, c.graphite);
    b.box(cx, cy + 0.06, zFront + cd * 0.52, cw + 0.34, 0.04, cd + 0.16, c.aluminum);
    if (canopyOpts.brandStripe) {
      b.brand(cx, cy, zFront + cd + 0.07, cw + 0.32, 0.07, 0.05);
    }
    if (canopyOpts.underLight) {
      b.fixture(cx, cy - 0.065, zFront + cd * 0.72, Math.max(0.6, cw - 0.4), 0.035, 0.07);
    }
    return;
  }

  if (st === "anatolia") {
    const c = OFFICE_COLORS.anatolia;
    b.door(cx, baseY, zFront, { ...doorOpts, frameColor: c.darkWood });
    for (const s of [-1, 1]) {
      const px = cx + s * (dw / 2 + 0.3);
      b.box(px, baseY + 0.36, zFront + 0.2, 0.44, 0.72, 0.42, c.brick);
      b.box(px, baseY + (dh + 0.72) / 2, zFront + 0.18, 0.32, dh - 0.72, 0.34, c.stone);
    }
    b.box(cx, cy - 0.02, zFront + cd * 0.46, cw + 0.2, 0.12, cd, c.darkWood);
    b.soft(cx, cy + 0.1, zFront + cd * 0.52, cw + 0.44, 0.14, cd + 0.16, c.stone);
    b.box(cx, cy + 0.19, zFront + cd * 0.52, cw + 0.34, 0.06, cd + 0.08, c.terracotta);
    if (canopyOpts.brandStripe) {
      b.brand(cx, cy - 0.02, zFront + cd + 0.02, cw + 0.22, 0.07, 0.05);
    }
    if (canopyOpts.underLight) {
      b.fixture(cx, cy - 0.09, zFront + cd * 0.68, Math.max(0.6, cw - 0.4), 0.04, 0.08);
    }
    return;
  }

  // Classic 9G
  b.door(cx, baseY, zFront, doorOpts);
  b.canopy(cx, cy, zFront, cw, cd, canopyOpts);
}

// Style-aware roof cornice (preserves exact roofY height for solar panels & stars).
function officeRoofTrim(b, cx, roofY, cz, w, d, opts = {}) {
  const st = part(b, "cornice");
  const h = opts.h ?? 0.26;
  if (st === "aegean") {
    const c = OFFICE_COLORS.aegean;
    b.box(cx, roofY + 0.06, cz, w + 0.28, 0.08, d + 0.28, c.wood);
    const top = b.roofTrim(cx, roofY + 0.04, cz, w + 0.42, d + 0.42, {
      h: Math.max(0.18, h - 0.04),
      color: c.wall,
      deckColor: c.stoneLight,
    });
    b.box(cx, roofY + h + 0.02, cz + (d + 0.42) / 2 + 0.01, w + 0.4, 0.06, 0.05, c.turquoise);
    return top;
  }
  if (st === "urban") {
    const c = OFFICE_COLORS.urban;
    const top = b.roofTrim(cx, roofY, cz, w + 0.26, d + 0.26, {
      h,
      color: c.graphite,
      deckColor: c.midGray,
    });
    b.box(cx, roofY + h - 0.03, cz, w + 0.44, 0.065, d + 0.44, c.aluminum);
    return top;
  }
  if (st === "anatolia") {
    const c = OFFICE_COLORS.anatolia;
    b.box(cx, roofY + 0.05, cz, w + 0.16, 0.1, d + 0.16, c.darkWood);
    const top = b.roofTrim(cx, roofY + 0.04, cz, w + 0.42, d + 0.42, {
      h: Math.max(0.18, h - 0.04),
      color: c.stone,
      deckColor: c.wallAlt,
    });
    b.box(cx, roofY + h + 0.03, cz, w + 0.36, 0.065, d + 0.36, c.terracotta);
    return top;
  }
  return b.roofTrim(cx, roofY, cz, w, d, opts);
}

// Level 2–5 Exterior Cladding Wraps (cladding part — incompatible/omitted at level 1).
function officeExteriorCladding(b, baseY, zFront, w, h, zCenter = 0) {
  if (b.level < 2) return;
  const st = part(b, "cladding");
  if (st === "classic") return;

  if (st === "aegean") {
    const c = OFFICE_COLORS.aegean;
    const slats = b.quality === "low" ? 1 : 3;
    for (const sx of [-1, 1]) {
      for (let i = 0; i < slats; i++) {
        const ox = sx * (w / 2 - 0.12 - i * 0.16);
        b.box(ox, baseY + h / 2, zFront + 0.08, 0.09, h - 0.12, 0.12, i % 2 ? c.woodLight : c.wood);
      }
      b.box(sx * (w / 2 + 0.05), baseY + h / 2, zCenter, 0.08, h - 0.2, 0.52, c.stone);
    }
  } else if (st === "urban") {
    const c = OFFICE_COLORS.urban;
    for (const sx of [-1, 1]) {
      b.box(sx * (w / 2 + 0.03), baseY + h / 2, zFront + 0.05, 0.14, h + 0.04, 0.22, c.graphite);
      b.box(sx * (w / 2 + 0.09), baseY + h / 2, zFront + 0.06, 0.04, h + 0.02, 0.24, c.aluminum);
    }
    if (b.quality !== "low") {
      b.box(0, baseY + h - 0.12, zFront + 0.09, w + 0.14, 0.06, 0.14, c.aluminum);
    }
  } else if (st === "anatolia") {
    const c = OFFICE_COLORS.anatolia;
    for (const sx of [-1, 1]) {
      b.box(sx * (w / 2 - 0.02), baseY + h / 2, zFront + 0.04, 0.44, h + 0.04, 0.32, c.stone);
      b.box(sx * (w / 2 + 0.12), baseY + h / 2, zFront + 0.08, 0.12, h, 0.22, c.darkMetal);
    }
    b.box(0, baseY + 0.78, zFront + 0.05, w + 0.16, 0.09, 0.14, c.darkWood);
  }
}

// Vertical sun-shading fins (style-aware).
function sideFins(b, xFace, baseY, startZ, count, h, spacing = 0.48) {
  if (b.quality === "low") return;
  const st = part(b, "facade");
  const col =
    st === "aegean"
      ? OFFICE_COLORS.aegean.wood
      : st === "urban"
        ? OFFICE_COLORS.urban.aluminum
        : st === "anatolia"
          ? OFFICE_COLORS.anatolia.darkWood
          : PALETTE.aluminum;
  for (let i = 0; i < count; i++) {
    b.box(xFace - 0.08, baseY + h / 2, startZ - i * spacing, 0.12, h, 0.06, col);
  }
}

// Compact roof comms mast for regional/HQ offices.
function commsMast(b, x, roofY, z) {
  b.cyl(x, roofY + 0.65, z, 0.035, 0.05, 1.3, PALETTE.steel, 8);
  if (b.quality !== "low") {
    b.box(x, roofY + 1.1, z, 0.55, 0.04, 0.04, PALETTE.aluminum);
    b.box(x, roofY + 0.85, z, 0.36, 0.04, 0.04, PALETTE.aluminum);
  }
}

// ============================================================================
// LEVEL 1 — Yönetim Kulübesi (1 Floor, 5.8 x 4.2 m)
// ============================================================================
function buildLevel1(b) {
  const baseY = officePlinth(b, 6.4, 4.8, 0.16);
  const w = 5.6,
    d = 3.9,
    h = 2.74;
  const zFront = d / 2;

  b.soft(0, baseY + h / 2, 0, w, h, d, facadeWall(b, PALETTE.concreteLight));
  b.box(0, baseY + 0.32, 0, w + 0.06, 0.64, d + 0.06, facadeBaseColor(b, PALETTE.slate));
  const cornerCol =
    part(b, "facade") === "aegean"
      ? OFFICE_COLORS.aegean.wood
      : part(b, "facade") === "anatolia"
        ? OFFICE_COLORS.anatolia.darkMetal
        : PALETTE.anthracite;
  for (const s of [-1, 1]) {
    b.box(s * (w / 2 - 0.06), baseY + h / 2, zFront + 0.02, 0.18, h, 0.14, cornerCol);
  }

  officeEntrance(
    b,
    -1.35,
    baseY,
    zFront,
    { w: 1.25, h: 2.15 },
    { w: 1.65, depth: 0.85, y: baseY + 2.34, thickness: 0.14, underLight: true },
  );
  officeWindow(b, 1.15, baseY + 1.54, zFront, 2.25, 1.32, 1);
  officeSideWindow(b, -w / 2, baseY + 1.54, 0.1, 1.85, 1.28, -1, 1);

  const roofY = officeRoofTrim(b, 0, baseY + h, 0, w + 0.32, d + 0.32, { h: 0.22 });
  b.brand(0, baseY + h + 0.11, zFront + 0.18, w + 0.34, 0.08, 0.05);
  b.hvacUnit(1.55, roofY, -0.75, { w: 0.9, h: 0.48, d: 0.72 });

  b.soft(0, baseY + h + 0.44, zFront + 0.04, 3.2, 0.56, 0.24, PALETTE.anthracite);
  b.signBoard({ text: "YÖNETİM", variant: "dark", x: 0, y: baseY + h + 0.44, z: zFront + 0.17, w: 3.0, h: 0.46, fontSize: 52 });

  b.lightFixture(-0.52, baseY + 1.9, zFront, "sconce");
  b.planter(2.65, baseY, zFront + 0.42, { size: 0.54, potColor: PALETTE.concreteDark });

  return { meta: OFFICE_META[0] };
}

// ============================================================================
// LEVEL 2 — Saha Yönetim Ofisi (1 Expanded Floor, 7.2 x 4.6 m)
// ============================================================================
function buildLevel2(b) {
  const baseY = officePlinth(b, 7.8, 5.4, 0.18);
  const w = 7.0,
    d = 4.4,
    h = 3.06;
  const zFront = d / 2;

  b.soft(0, baseY + h / 2, 0, w, h, d, facadeUpperWall(b, PALETTE.plasterLight));
  b.box(0, baseY + 0.38, 0, w + 0.08, 0.76, d + 0.08, facadeBaseColor(b, PALETTE.slate));
  for (const sx of [-1, 1]) {
    b.soft(sx * (w / 2 - 0.12), baseY + h / 2, zFront - 0.04, 0.32, h + 0.04, 0.36, PALETTE.anthracite);
  }
  b.box(0, baseY + h - 0.2, 0, w + 0.08, 0.24, d + 0.08, PALETTE.aluminum);
  officeExteriorCladding(b, baseY, zFront, w, h, 0);

  officeEntrance(
    b,
    0,
    baseY,
    zFront,
    { w: 1.68, h: 2.28 },
    { w: 2.65, depth: 1.05, y: baseY + 2.52, thickness: 0.16, woodSoffit: true, brandStripe: true, underLight: true },
  );
  officeWindow(b, -2.18, baseY + 1.56, zFront, 1.78, 1.48, 1);
  officeWindow(b, 2.18, baseY + 1.56, zFront, 1.78, 1.48, 1);

  officeSideWindow(b, -w / 2, baseY + 1.56, 0.45, 2.25, 1.44, -1, 1);
  sideFins(b, -w / 2, baseY + 0.82, -1.0, 3, 2.0, 0.42);

  const roofY = officeRoofTrim(b, 0, baseY + h, 0, w + 0.4, d + 0.4, { h: 0.26 });
  b.hvacUnit(-2.0, roofY, -0.95, { w: 1.05, h: 0.56, d: 0.82 });
  b.hvacUnit(-0.65, roofY, -0.95, { w: 0.95, h: 0.52, d: 0.78 });

  b.soft(0, baseY + h + 0.52, zFront + 0.06, 4.3, 0.64, 0.28, PALETTE.anthracite);
  b.signBoard({ text: "YÖNETİM OFİSİ", variant: "dark", x: 0, y: baseY + h + 0.52, z: zFront + 0.21, w: 4.05, h: 0.54, fontSize: 44 });

  b.lightFixture(-1.05, baseY + 1.98, zFront, "sconce");
  b.lightFixture(1.05, baseY + 1.98, zFront, "sconce");
  b.planter(-3.3, baseY, zFront + 0.46, { size: 0.58, tall: true, potColor: PALETTE.concreteDark });
  b.planter(3.3, baseY, zFront + 0.46, { size: 0.58, tall: true, potColor: PALETTE.concreteDark });

  return { meta: OFFICE_META[1] };
}

// ============================================================================
// LEVEL 3 — 2 Katlı İstasyon Ofisi (2 Floors + Executive Balcony, 7.8 x 5.0 m)
// ============================================================================
function buildLevel3(b) {
  const baseY = officePlinth(b, 8.4, 5.8, 0.2);
  const w = 7.6,
    d = 4.8,
    h1 = 2.95,
    h2 = 2.75;
  const zFront = d / 2;

  b.soft(0, baseY + h1 / 2, 0, w, h1, d, facadeWall(b, PALETTE.concreteLight));
  b.box(0, baseY + 0.34, 0, w + 0.08, 0.68, d + 0.08, facadeBaseColor(b, PALETTE.anthracite));
  officeExteriorCladding(b, baseY, zFront, w, h1, 0);

  officeEntrance(
    b,
    0,
    baseY,
    zFront,
    { w: 1.88, h: 2.38 },
    { w: 3.0, depth: 1.12, y: baseY + 2.6, thickness: 0.16, woodSoffit: true, brandStripe: true, underLight: true },
  );
  officeWindow(b, -2.38, baseY + 1.54, zFront, 1.96, 1.52, 1);
  officeWindow(b, 2.38, baseY + 1.54, zFront, 1.96, 1.52, 1);
  officeSideWindow(b, -w / 2, baseY + 1.54, 0.35, 2.55, 1.5, -1, 2);

  // Slab + projecting executive balcony on right half of Floor 2
  const floor2Y = baseY + h1;
  const slabCol =
    part(b, "facade") === "aegean"
      ? OFFICE_COLORS.aegean.stone
      : part(b, "facade") === "anatolia"
        ? OFFICE_COLORS.anatolia.darkWood
        : PALETTE.anthracite;
  b.soft(0, floor2Y + 0.13, 0.12, w + 0.36, 0.26, d + 0.52, slabCol);
  const f2Base = floor2Y + 0.26;

  b.soft(-1.15, f2Base + h2 / 2, 0, w - 2.3, h2, d - 0.1, facadeUpperWall(b, PALETTE.plasterLight));
  b.soft(2.45, f2Base + h2 / 2, -0.45, 2.65, h2, d - 1.0, facadeBaseColor(b, PALETTE.slate));
  b.box(2.45, f2Base + 0.025, zFront - 0.36, 2.6, 0.05, 1.1, PALETTE.woodLight);

  officeWindow(b, -1.2, f2Base + h2 * 0.52, zFront - 0.05, 4.1, 1.62, 3);
  officeWindow(b, 2.45, f2Base + h2 * 0.52, zFront - 0.95, 1.85, 1.85, 1);
  b.railing(1.18, zFront + 0.24, w / 2 + 0.06, zFront + 0.24, f2Base, { h: 0.86, glass: true });
  b.railing(w / 2 + 0.06, zFront + 0.24, w / 2 + 0.06, zFront - 0.85, f2Base, { h: 0.86, glass: true });
  b.planter(3.35, f2Base + 0.05, zFront - 0.1, { size: 0.44, potColor: PALETTE.concreteDark });

  officeSideWindow(b, -w / 2, f2Base + h2 * 0.52, 0.3, 2.8, 1.58, -1, 2);
  sideFins(b, -w / 2, f2Base + 0.18, -1.25, 4, h2 - 0.3, 0.36);

  const roofY = officeRoofTrim(b, 0, f2Base + h2, 0, w + 0.38, d + 0.38, { h: 0.28 });
  b.brand(0, f2Base + h2 + 0.14, zFront + 0.21, w + 0.4, 0.1, 0.05);
  b.hvacUnit(-2.3, roofY, -1.0, { w: 1.15, h: 0.6, d: 0.86 });
  b.hvacUnit(-0.9, roofY, -1.0, { w: 1.05, h: 0.56, d: 0.82 });

  b.soft(0, f2Base + h2 + 0.56, zFront + 0.08, 4.9, 0.68, 0.3, PALETTE.anthracite);
  b.signBoard({ text: "İSTASYON OFİSİ", variant: "dark", x: 0, y: f2Base + h2 + 0.56, z: zFront + 0.24, w: 4.65, h: 0.58, fontSize: 44 });

  b.planter(-3.6, baseY, zFront + 0.48, { size: 0.62, tall: true, potColor: PALETTE.concreteDark });
  b.planter(3.6, baseY, zFront + 0.48, { size: 0.62, tall: true, potColor: PALETTE.concreteDark });
  b.lightFixture(-1.2, baseY + 2.02, zFront, "sconce");
  b.lightFixture(1.2, baseY + 2.02, zFront, "sconce");

  return { meta: OFFICE_META[2] };
}

// ============================================================================
// LEVEL 4 — 3 Katlı Bölge Merkezi (3 Floors + Top Terrace, 8.4 x 5.4 m)
// ============================================================================
function buildLevel4(b) {
  const baseY = officePlinth(b, 8.8, 6.2, 0.22);
  const w = 8.2,
    d = 5.2,
    h1 = 3.05,
    h2 = 2.65,
    h3 = 2.55;
  const zFront = d / 2;

  b.soft(0, baseY + h1 / 2, 0, w, h1, d, facadeWall(b, PALETTE.concreteLight));
  b.box(0, baseY + 0.34, 0, w + 0.1, 0.68, d + 0.1, facadeBaseColor(b, PALETTE.anthracite));
  for (const s of [-1, 1]) {
    b.column(s * 1.38, baseY, zFront + 0.52, h1, 0.13, { color: PALETTE.anthracite });
  }
  officeEntrance(
    b,
    0,
    baseY,
    zFront,
    { w: 2.15, h: 2.5, handleColor: PALETTE.warmBrass },
    { w: 3.4, depth: 1.2, y: baseY + 2.74, thickness: 0.18, woodSoffit: true, brandStripe: true, underLight: true },
  );
  officeWindow(b, -2.65, baseY + 1.56, zFront, 2.05, 1.68, 1);
  officeWindow(b, 2.65, baseY + 1.56, zFront, 2.05, 1.68, 1);
  officeSideWindow(b, -w / 2, baseY + 1.56, 0.35, 3.1, 1.65, -1, 2);

  // Floor 2 — Full-width corporate curtain-wall band
  const f2Base = baseY + h1 + 0.22;
  const slabCol =
    part(b, "facade") === "aegean"
      ? OFFICE_COLORS.aegean.stone
      : part(b, "facade") === "anatolia"
        ? OFFICE_COLORS.anatolia.darkWood
        : PALETTE.anthracite;
  b.soft(0, baseY + h1 + 0.11, 0.08, w + 0.38, 0.22, d + 0.44, slabCol);
  b.soft(0, f2Base + h2 / 2, 0, w, h2, d, facadeUpperWall(b, PALETTE.plasterLight));
  officeCurtainWall(b, 0, f2Base + 0.32, zFront, w - 1.2, 1.92, { cols: 5, rows: 1 });
  officeSideWindow(b, -w / 2, f2Base + h2 * 0.5, 0.25, 3.5, 1.82, -1, 3);
  for (const s of [-1, 1]) {
    b.soft(s * (w / 2 - 0.18), f2Base + h2 / 2, zFront - 0.04, 0.42, h2 + 0.04, 0.44, PALETTE.wood);
  }
  officeExteriorCladding(b, f2Base, zFront, w, h2, 0);

  // Floor 3 — Setback executive suite + front terrace
  const f3Base = f2Base + h2 + 0.22;
  b.soft(0, f2Base + h2 + 0.11, 0.1, w + 0.4, 0.22, d + 0.5, slabCol);
  b.box(0, f3Base + 0.025, zFront - 0.45, w - 0.2, 0.05, 1.35, PALETTE.woodLight);

  const f3W = w - 0.7,
    f3D = d - 1.35,
    f3Z = -0.68;
  const f3Front = f3Z + f3D / 2;
  b.soft(0, f3Base + h3 / 2, f3Z, f3W, h3, f3D, facadeBaseColor(b, PALETTE.slate));
  officeCurtainWall(b, 0, f3Base + 0.22, f3Front, f3W - 1.1, 1.95, { cols: 4, rows: 1 });
  officeSideWindow(b, -f3W / 2, f3Base + h3 * 0.5, f3Z, f3D - 0.8, 1.85, -1, 2);
  b.railing(-w / 2 + 0.05, zFront + 0.25, w / 2 - 0.05, zFront + 0.25, f3Base, { h: 0.86, glass: true });
  b.planter(-3.5, f3Base + 0.05, zFront - 0.18, { size: 0.46, potColor: PALETTE.concreteDark });
  b.planter(3.5, f3Base + 0.05, zFront - 0.18, { size: 0.46, potColor: PALETTE.concreteDark });
  sideFins(b, -w / 2, f2Base, -1.45, 4, h2, 0.36);

  const roofY = officeRoofTrim(b, 0, f3Base + h3, f3Z, f3W + 0.44, f3D + 0.44, { h: 0.28 });
  b.brand(0, f3Base + h3 + 0.14, f3Front + 0.24, f3W + 0.46, 0.11, 0.05);
  b.hvacUnit(-1.85, roofY, f3Z - 0.7, { w: 1.2, h: 0.62, d: 0.88 });
  b.hvacUnit(1.85, roofY, f3Z - 0.7, { w: 1.2, h: 0.62, d: 0.88 });
  commsMast(b, 3.0, roofY, f3Z - 1.1);

  b.soft(0, f3Base + h3 + 0.58, f3Front + 0.14, 5.4, 0.72, 0.32, PALETTE.anthracite);
  b.signBoard({ text: "BÖLGE MERKEZİ", variant: "dark", x: 0, y: f3Base + h3 + 0.58, z: f3Front + 0.31, w: 5.1, h: 0.6, fontSize: 46 });

  b.planter(-3.9, baseY, zFront + 0.48, { size: 0.64, tall: true, potColor: PALETTE.concreteDark });
  b.planter(3.9, baseY, zFront + 0.48, { size: 0.64, tall: true, potColor: PALETTE.concreteDark });
  b.lightFixture(-2.1, baseY, zFront + 0.9, "bollard");
  b.lightFixture(2.1, baseY, zFront + 0.9, "bollard");

  return { meta: OFFICE_META[3] };
}

// ============================================================================
// LEVEL 5 — 4 Katlı Genel Merkez Kulesi (4 Floors + Executive Terrace, 8.8 x 5.6 m)
// ============================================================================
function buildLevel5(b) {
  const baseY = officePlinth(b, 9.2, 6.6, 0.24);
  const w = 8.6,
    d = 5.5,
    h1 = 3.15,
    h2 = 2.55,
    h3 = 2.55,
    h4 = 2.45;
  const zFront = d / 2;

  b.box(0, GROUND_Y + 0.09, zFront + 0.78, 3.6, 0.18, 0.44, PALETTE.concreteDark);

  b.soft(0, baseY + h1 / 2, 0, w, h1, d, facadeWall(b, PALETTE.concreteLight));
  b.box(0, baseY + 0.34, 0, w + 0.1, 0.68, d + 0.1, facadeBaseColor(b, PALETTE.anthracite));
  for (const s of [-1, 1]) {
    b.column(s * 1.52, baseY, zFront + 0.56, h1, 0.14, { color: PALETTE.warmBrass });
  }
  officeEntrance(
    b,
    0,
    baseY,
    zFront,
    { w: 2.35, h: 2.62, handleColor: PALETTE.warmBrass },
    { w: 3.8, depth: 1.24, y: baseY + 2.86, thickness: 0.18, woodSoffit: true, brandStripe: true, underLight: true },
  );
  officeWindow(b, -2.85, baseY + 1.62, zFront, 2.1, 1.82, 1);
  officeWindow(b, 2.85, baseY + 1.62, zFront, 2.1, 1.82, 1);
  officeSideWindow(b, -w / 2, baseY + 1.62, 0.3, 3.6, 1.82, -1, 3);

  // Floors 2 & 3 — Refined modular aluminum & glass corporate shaft
  const f2Base = baseY + h1 + 0.22;
  const slabCol =
    part(b, "facade") === "aegean"
      ? OFFICE_COLORS.aegean.stone
      : part(b, "facade") === "anatolia"
        ? OFFICE_COLORS.anatolia.darkWood
        : PALETTE.anthracite;
  b.soft(0, baseY + h1 + 0.11, 0.08, w + 0.4, 0.22, d + 0.44, slabCol);
  const shaftH = h2 + h3;
  b.soft(0, f2Base + shaftH / 2, 0, w, shaftH, d, facadeUpperWall(b, PALETTE.plasterLight));
  officeCurtainWall(b, 0, f2Base + 0.26, zFront, w - 1.1, shaftH - 0.52, { cols: 6, rows: 2 });
  b.box(0, f2Base + h2, zFront + 0.05, w + 0.14, 0.24, 0.16, slabCol);
  officeSideWindow(b, -w / 2, f2Base + h2 * 0.5, 0.25, 3.9, 1.86, -1, 3);
  officeSideWindow(b, -w / 2, f2Base + h2 + h3 * 0.5, 0.25, 3.9, 1.86, -1, 3);
  for (const s of [-1, 1]) {
    b.soft(s * (w / 2 - 0.18), f2Base + shaftH / 2, zFront - 0.04, 0.44, shaftH + 0.04, 0.46, PALETTE.anthracite);
  }
  officeExteriorCladding(b, f2Base, zFront, w, shaftH, 0);
  sideFins(b, -w / 2, f2Base + 0.15, -1.6, 4, shaftH - 0.3, 0.34);

  // Floor 4 — Setback executive penthouse + panoramic terrace
  const f4Base = f2Base + shaftH + 0.22;
  b.soft(0, f2Base + shaftH + 0.11, 0.1, w + 0.44, 0.22, d + 0.52, slabCol);
  b.box(0, f4Base + 0.025, zFront - 0.45, w - 0.16, 0.05, 1.45, PALETTE.woodLight);

  const f4W = w - 1.1,
    f4D = d - 1.45,
    f4Z = -0.72;
  const f4Front = f4Z + f4D / 2;
  b.soft(0, f4Base + h4 / 2, f4Z, f4W, h4, f4D, facadeBaseColor(b, PALETTE.slate));
  officeCurtainWall(b, 0, f4Base + 0.2, f4Front, f4W - 0.9, 1.92, { cols: 5, rows: 1 });
  officeSideWindow(b, -f4W / 2, f4Base + h4 * 0.5, f4Z, f4D - 0.7, 1.85, -1, 2);
  b.railing(-w / 2 + 0.05, zFront + 0.26, w / 2 - 0.05, zFront + 0.26, f4Base, { h: 0.88, glass: true });
  b.railing(-w / 2 + 0.05, zFront + 0.26, -w / 2 + 0.05, f4Front, f4Base, { h: 0.88, glass: true });
  b.planter(-3.7, f4Base + 0.05, zFront - 0.15, { size: 0.48, tall: true, potColor: PALETTE.concreteDark });
  b.planter(3.7, f4Base + 0.05, zFront - 0.15, { size: 0.48, tall: true, potColor: PALETTE.concreteDark });

  const roofY = officeRoofTrim(b, 0, f4Base + h4, f4Z, f4W + 0.52, f4D + 0.52, { h: 0.3 });
  b.brand(0, f4Base + h4 + 0.16, f4Front + 0.28, f4W + 0.54, 0.12, 0.05);
  b.hvacUnit(-2.0, roofY, f4Z - 0.75, { w: 1.25, h: 0.62, d: 0.9 });
  b.hvacUnit(2.0, roofY, f4Z - 0.75, { w: 1.25, h: 0.62, d: 0.9 });
  commsMast(b, 3.1, roofY, f4Z - 1.15);

  b.soft(0, f4Base + h4 + 0.6, f4Front + 0.18, 6.0, 0.76, 0.34, PALETTE.anthracite);
  b.signBoard({ text: "GENEL MERKEZ", variant: "dark", x: 0, y: f4Base + h4 + 0.6, z: f4Front + 0.36, w: 5.7, h: 0.64, fontSize: 48 });

  b.planter(-4.1, baseY, zFront + 0.48, { size: 0.66, tall: true, potColor: PALETTE.concreteDark });
  b.planter(4.1, baseY, zFront + 0.48, { size: 0.66, tall: true, potColor: PALETTE.concreteDark });
  b.lightFixture(-2.25, baseY, zFront + 1.0, "bollard");
  b.lightFixture(2.25, baseY, zFront + 1.0, "bollard");

  return { meta: OFFICE_META[4] };
}

const OFFICE_TIERS = [
  buildLevel1,
  buildLevel2,
  buildLevel3,
  buildLevel4,
  buildLevel5,
];

export function createOffice(originX = -30, originZ = 2, options = {}) {
  return createBuilding({
    architecture: options.architecture,
    id: "office",
    tiers: OFFICE_TIERS,
    footprint: { w: 10, d: 10 },
    entry: [0, 3.2],
    servicePoints: [
      [0, 3.2],
      [-2, 3.5],
    ],
    origin: [originX, originZ],
    standalone: Boolean(options.standalone),
    level: options.level ?? 1,
    quality: options.quality ?? "high",
    brandHex: options.brandHex ?? "#c83c35",
    tone: options.tone ?? "warm",
    emblem: options.emblem,
    pool: options.pool ?? getSharedPool(),
  });
}
