import {
  GROUND_Y,
  PALETTE,
  createBuilding,
  getSharedPool,
} from "./shared.js";

// ============================================================================
// 5-Level Station Management Office (Built on models/shared.js)
// Visually distinct from Market:
// - Cool architectural stone/concrete + anthracite & aluminum office framing
// - Crisp regular office windows with subtle venetian blind slats (no shop shelves)
// - Progressive floor count matching OFFICE_LEVEL_DEFS (1 -> 1+ -> 2 -> 3 -> 4)
// - Executive balcony/terrace on upper levels; strictly inside 10 x 10 m parcel
// ============================================================================

const OFFICE_META = [
  { roofY: 3.16, height: 3.7, starY: 3.68, starZ: 2.38, solarY: 3.26, solarW: 5.2 },
  { roofY: 3.54, height: 4.2, starY: 4.18, starZ: 2.58, solarY: 3.64, solarW: 6.4 },
  { roofY: 6.26, height: 6.9, starY: 6.92, starZ: 2.72, solarY: 6.36, solarW: 7.0 },
  { roofY: 8.94, height: 9.7, starY: 9.62, starZ: 2.86, solarY: 9.04, solarW: 7.4 },
  { roofY: 11.42, height: 12.2, starY: 12.1, starZ: 2.86, solarY: 11.52, solarW: 7.8 },
];

export function clampOfficeLevel(level) {
  const n = Math.floor(Number(level) || 1);
  return Math.max(1, Math.min(5, n));
}

export function officeMeta(level) {
  return OFFICE_META[clampOfficeLevel(level) - 1];
}

// Corporate office window with crisp aluminum sill and subtle interior blind line.
function officeWindow(b, cx, cy, zFront, w, h, mullions = 1) {
  b.windowFront(cx, cy, zFront, w, h, { mullions, frameColor: PALETTE.anthracite });
  if (b.quality !== "low") {
    b.box(cx, cy + h * 0.24, zFront - 0.04, w - 0.14, 0.06, 0.04, PALETTE.concreteLight);
    b.box(cx, cy - h / 2 - 0.06, zFront + 0.06, w + 0.16, 0.05, 0.14, PALETTE.aluminum);
  }
}

function officeSideWindow(b, xFace, cy, cz, d, h, side = -1, mullions = 1) {
  b.windowSide(xFace, cy, cz, d, h, side, { mullions, frameColor: PALETTE.anthracite });
  if (b.quality !== "low") {
    b.box(xFace - side * 0.04, cy + h * 0.24, cz, 0.04, 0.06, d - 0.14, PALETTE.concreteLight);
  }
}

// Vertical aluminum sun-shading fins (distinctive corporate facade language).
function sideFins(b, xFace, baseY, startZ, count, h, spacing = 0.48) {
  if (b.quality === "low") return;
  for (let i = 0; i < count; i++) {
    b.box(xFace - 0.08, baseY + h / 2, startZ - i * spacing, 0.12, h, 0.06, PALETTE.aluminum);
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
  const baseY = b.plinth(6.4, 4.8, 0.16, { topColor: PALETTE.concreteLight, edgeColor: PALETTE.concreteDark });
  const w = 5.6,
    d = 3.9,
    h = 2.74;
  const zFront = d / 2;

  // Stone-gray base + crisp light corporate stucco
  b.soft(0, baseY + h / 2, 0, w, h, d, PALETTE.concreteLight);
  b.box(0, baseY + 0.32, 0, w + 0.06, 0.64, d + 0.06, PALETTE.slate);
  for (const s of [-1, 1]) {
    b.box(s * (w / 2 - 0.06), baseY + h / 2, zFront + 0.02, 0.18, h, 0.14, PALETTE.anthracite);
  }

  // Offset office entry door on left + wide office desk window on right
  b.door(-1.35, baseY, zFront, { w: 1.25, h: 2.15 });
  b.canopy(-1.35, baseY + 2.34, zFront, 1.65, 0.85, { thickness: 0.14, underLight: true });
  officeWindow(b, 1.15, baseY + 1.54, zFront, 2.25, 1.32, 1);
  officeSideWindow(b, -w / 2, baseY + 1.54, 0.1, 1.85, 1.28, -1, 1);

  const roofY = b.roofTrim(0, baseY + h, 0, w + 0.32, d + 0.32, { h: 0.22 });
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
  const baseY = b.plinth(7.8, 5.4, 0.18, { topColor: PALETTE.concreteLight, edgeColor: PALETTE.concreteDark });
  const w = 7.0,
    d = 4.4,
    h = 3.06;
  const zFront = d / 2;

  b.soft(0, baseY + h / 2, 0, w, h, d, PALETTE.plasterLight);
  b.box(0, baseY + 0.38, 0, w + 0.08, 0.76, d + 0.08, PALETTE.slate);
  // Crisp corporate corner framing
  for (const sx of [-1, 1]) {
    b.soft(sx * (w / 2 - 0.12), baseY + h / 2, zFront - 0.04, 0.32, h + 0.04, 0.36, PALETTE.anthracite);
  }
  b.box(0, baseY + h - 0.2, 0, w + 0.08, 0.24, d + 0.08, PALETTE.aluminum);

  // Centered glass lobby door + flanking office windows
  b.door(0, baseY, zFront, { w: 1.68, h: 2.28 });
  b.canopy(0, baseY + 2.52, zFront, 2.65, 1.05, {
    thickness: 0.16,
    woodSoffit: true,
    brandStripe: true,
    underLight: true,
  });
  officeWindow(b, -2.18, baseY + 1.56, zFront, 1.78, 1.48, 1);
  officeWindow(b, 2.18, baseY + 1.56, zFront, 1.78, 1.48, 1);

  officeSideWindow(b, -w / 2, baseY + 1.56, 0.45, 2.25, 1.44, -1, 1);
  sideFins(b, -w / 2, baseY + 0.82, -1.0, 3, 2.0, 0.42);

  const roofY = b.roofTrim(0, baseY + h, 0, w + 0.4, d + 0.4, { h: 0.26 });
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
  const baseY = b.plinth(8.4, 5.8, 0.2, { topColor: PALETTE.concreteLight, edgeColor: PALETTE.concreteDark });
  const w = 7.6,
    d = 4.8,
    h1 = 2.95,
    h2 = 2.75;
  const zFront = d / 2;

  // Floor 1 — Stone & anthracite administrative podium
  b.soft(0, baseY + h1 / 2, 0, w, h1, d, PALETTE.concreteLight);
  b.box(0, baseY + 0.34, 0, w + 0.08, 0.68, d + 0.08, PALETTE.anthracite);
  b.door(0, baseY, zFront, { w: 1.88, h: 2.38 });
  b.canopy(0, baseY + 2.6, zFront, 3.0, 1.12, {
    thickness: 0.16,
    woodSoffit: true,
    brandStripe: true,
    underLight: true,
  });
  officeWindow(b, -2.38, baseY + 1.54, zFront, 1.96, 1.52, 1);
  officeWindow(b, 2.38, baseY + 1.54, zFront, 1.96, 1.52, 1);
  officeSideWindow(b, -w / 2, baseY + 1.54, 0.35, 2.55, 1.5, -1, 2);

  // Slab + projecting executive balcony on right half of Floor 2
  const floor2Y = baseY + h1;
  b.soft(0, floor2Y + 0.13, 0.12, w + 0.36, 0.26, d + 0.52, PALETTE.anthracite);
  const f2Base = floor2Y + 0.26;

  // Floor 2 — Left main office block + right recessed manager balcony
  b.soft(-1.15, f2Base + h2 / 2, 0, w - 2.3, h2, d - 0.1, PALETTE.plasterLight);
  b.soft(2.45, f2Base + h2 / 2, -0.45, 2.65, h2, d - 1.0, PALETTE.slate);
  b.box(2.45, f2Base + 0.025, zFront - 0.36, 2.6, 0.05, 1.1, PALETTE.woodLight);

  officeWindow(b, -1.2, f2Base + h2 * 0.52, zFront - 0.05, 4.1, 1.62, 3);
  officeWindow(b, 2.45, f2Base + h2 * 0.52, zFront - 0.95, 1.85, 1.85, 1);
  b.railing(1.18, zFront + 0.24, w / 2 + 0.06, zFront + 0.24, f2Base, { h: 0.86, glass: true });
  b.railing(w / 2 + 0.06, zFront + 0.24, w / 2 + 0.06, zFront - 0.85, f2Base, { h: 0.86, glass: true });
  b.planter(3.35, f2Base + 0.05, zFront - 0.1, { size: 0.44, potColor: PALETTE.concreteDark });

  officeSideWindow(b, -w / 2, f2Base + h2 * 0.52, 0.3, 2.8, 1.58, -1, 2);
  sideFins(b, -w / 2, f2Base + 0.18, -1.25, 4, h2 - 0.3, 0.36);

  const roofY = b.roofTrim(0, f2Base + h2, 0, w + 0.38, d + 0.38, { h: 0.28 });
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
  const baseY = b.plinth(8.8, 6.2, 0.22, { topColor: PALETTE.concreteLight, edgeColor: PALETTE.concreteDark });
  const w = 8.2,
    d = 5.2,
    h1 = 3.05,
    h2 = 2.65,
    h3 = 2.55;
  const zFront = d / 2;

  // Floor 1 — Corporate lobby with paired columns
  b.soft(0, baseY + h1 / 2, 0, w, h1, d, PALETTE.concreteLight);
  b.box(0, baseY + 0.34, 0, w + 0.1, 0.68, d + 0.1, PALETTE.anthracite);
  b.door(0, baseY, zFront, { w: 2.15, h: 2.5, handleColor: PALETTE.warmBrass });
  for (const s of [-1, 1]) {
    b.column(s * 1.38, baseY, zFront + 0.52, h1, 0.13, { color: PALETTE.anthracite });
  }
  b.canopy(0, baseY + 2.74, zFront, 3.4, 1.2, {
    thickness: 0.18,
    woodSoffit: true,
    brandStripe: true,
    underLight: true,
  });
  officeWindow(b, -2.65, baseY + 1.56, zFront, 2.05, 1.68, 1);
  officeWindow(b, 2.65, baseY + 1.56, zFront, 2.05, 1.68, 1);
  officeSideWindow(b, -w / 2, baseY + 1.56, 0.35, 3.1, 1.65, -1, 2);

  // Floor 2 — Full-width corporate curtain-wall band
  const f2Base = baseY + h1 + 0.22;
  b.soft(0, baseY + h1 + 0.11, 0.08, w + 0.38, 0.22, d + 0.44, PALETTE.anthracite);
  b.soft(0, f2Base + h2 / 2, 0, w, h2, d, PALETTE.plasterLight);
  b.curtainWall(0, f2Base + 0.32, zFront, w - 1.2, 1.92, { cols: 5, rows: 1 });
  b.windowSide(-w / 2, f2Base + h2 * 0.5, 0.25, 3.5, 1.82, -1, { mullions: 3 });
  for (const s of [-1, 1]) {
    b.soft(s * (w / 2 - 0.18), f2Base + h2 / 2, zFront - 0.04, 0.42, h2 + 0.04, 0.44, PALETTE.wood);
  }

  // Floor 3 — Setback executive suite + front terrace
  const f3Base = f2Base + h2 + 0.22;
  b.soft(0, f2Base + h2 + 0.11, 0.1, w + 0.4, 0.22, d + 0.5, PALETTE.anthracite);
  b.box(0, f3Base + 0.025, zFront - 0.45, w - 0.2, 0.05, 1.35, PALETTE.woodLight);

  const f3W = w - 0.7,
    f3D = d - 1.35,
    f3Z = -0.68;
  const f3Front = f3Z + f3D / 2;
  b.soft(0, f3Base + h3 / 2, f3Z, f3W, h3, f3D, PALETTE.slate);
  b.curtainWall(0, f3Base + 0.22, f3Front, f3W - 1.1, 1.95, { cols: 4, rows: 1 });
  b.windowSide(-f3W / 2, f3Base + h3 * 0.5, f3Z, f3D - 0.8, 1.85, -1, { mullions: 2 });
  b.railing(-w / 2 + 0.05, zFront + 0.25, w / 2 - 0.05, zFront + 0.25, f3Base, { h: 0.86, glass: true });
  b.planter(-3.5, f3Base + 0.05, zFront - 0.18, { size: 0.46, potColor: PALETTE.concreteDark });
  b.planter(3.5, f3Base + 0.05, zFront - 0.18, { size: 0.46, potColor: PALETTE.concreteDark });
  sideFins(b, -w / 2, f2Base, -1.45, 4, h2, 0.36);

  const roofY = b.roofTrim(0, f3Base + h3, f3Z, f3W + 0.44, f3D + 0.44, { h: 0.28 });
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
  const baseY = b.plinth(9.2, 6.6, 0.24, { topColor: PALETTE.plasterLight, edgeColor: PALETTE.concreteDark });
  const w = 8.6,
    d = 5.5,
    h1 = 3.15,
    h2 = 2.55,
    h3 = 2.55,
    h4 = 2.45;
  const zFront = d / 2;

  b.box(0, GROUND_Y + 0.09, zFront + 0.78, 3.6, 0.18, 0.44, PALETTE.concreteDark);

  // Floor 1 — Tall corporate reception podium
  b.soft(0, baseY + h1 / 2, 0, w, h1, d, PALETTE.concreteLight);
  b.box(0, baseY + 0.34, 0, w + 0.1, 0.68, d + 0.1, PALETTE.anthracite);
  b.door(0, baseY, zFront, { w: 2.35, h: 2.62, handleColor: PALETTE.warmBrass });
  for (const s of [-1, 1]) {
    b.column(s * 1.52, baseY, zFront + 0.56, h1, 0.14, { color: PALETTE.warmBrass });
  }
  b.canopy(0, baseY + 2.86, zFront, 3.8, 1.24, {
    thickness: 0.18,
    woodSoffit: true,
    brandStripe: true,
    underLight: true,
  });
  officeWindow(b, -2.85, baseY + 1.62, zFront, 2.1, 1.82, 1);
  officeWindow(b, 2.85, baseY + 1.62, zFront, 2.1, 1.82, 1);
  officeSideWindow(b, -w / 2, baseY + 1.62, 0.3, 3.6, 1.82, -1, 3);

  // Floors 2 & 3 — Refined modular aluminum & glass corporate shaft
  const f2Base = baseY + h1 + 0.22;
  b.soft(0, baseY + h1 + 0.11, 0.08, w + 0.4, 0.22, d + 0.44, PALETTE.anthracite);
  const shaftH = h2 + h3;
  b.soft(0, f2Base + shaftH / 2, 0, w, shaftH, d, PALETTE.plasterLight);
  b.curtainWall(0, f2Base + 0.26, zFront, w - 1.1, shaftH - 0.52, { cols: 6, rows: 2 });
  // Horizontal floor-divider spandrel
  b.box(0, f2Base + h2, zFront + 0.05, w + 0.14, 0.24, 0.16, PALETTE.anthracite);
  b.windowSide(-w / 2, f2Base + h2 * 0.5, 0.25, 3.9, 1.86, -1, { mullions: 3 });
  b.windowSide(-w / 2, f2Base + h2 + h3 * 0.5, 0.25, 3.9, 1.86, -1, { mullions: 3 });
  for (const s of [-1, 1]) {
    b.soft(s * (w / 2 - 0.18), f2Base + shaftH / 2, zFront - 0.04, 0.44, shaftH + 0.04, 0.46, PALETTE.anthracite);
  }
  sideFins(b, -w / 2, f2Base + 0.15, -1.6, 4, shaftH - 0.3, 0.34);

  // Floor 4 — Setback executive penthouse + panoramic terrace
  const f4Base = f2Base + shaftH + 0.22;
  b.soft(0, f2Base + shaftH + 0.11, 0.1, w + 0.44, 0.22, d + 0.52, PALETTE.anthracite);
  b.box(0, f4Base + 0.025, zFront - 0.45, w - 0.16, 0.05, 1.45, PALETTE.woodLight);

  const f4W = w - 1.1,
    f4D = d - 1.45,
    f4Z = -0.72;
  const f4Front = f4Z + f4D / 2;
  b.soft(0, f4Base + h4 / 2, f4Z, f4W, h4, f4D, PALETTE.slate);
  b.curtainWall(0, f4Base + 0.2, f4Front, f4W - 0.9, 1.92, { cols: 5, rows: 1 });
  b.windowSide(-f4W / 2, f4Base + h4 * 0.5, f4Z, f4D - 0.7, 1.85, -1, { mullions: 2 });
  b.railing(-w / 2 + 0.05, zFront + 0.26, w / 2 - 0.05, zFront + 0.26, f4Base, { h: 0.88, glass: true });
  b.railing(-w / 2 + 0.05, zFront + 0.26, -w / 2 + 0.05, f4Front, f4Base, { h: 0.88, glass: true });
  b.planter(-3.7, f4Base + 0.05, zFront - 0.15, { size: 0.48, tall: true, potColor: PALETTE.concreteDark });
  b.planter(3.7, f4Base + 0.05, zFront - 0.15, { size: 0.48, tall: true, potColor: PALETTE.concreteDark });

  // Clean corporate crown parapet
  const roofY = b.roofTrim(0, f4Base + h4, f4Z, f4W + 0.52, f4D + 0.52, { h: 0.3 });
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
    pool: options.pool ?? getSharedPool(),
  });
}
