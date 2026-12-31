import { skyRoom, garageFront } from "./levelDetails.js";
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

// Shared architectural family accents for utility facilities (9I.3-E)
const AEGEAN_WALL = 0xf5edde;
const AEGEAN_STONE = 0xe1d4bd;
const AEGEAN_WOOD = 0xb57b4a;
const AEGEAN_WOOD_LIGHT = 0xd3a476;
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

// ----------------------------------------------------------------------------
// 1. FUEL SILO (5 levels, 10 x 10 m)
// ----------------------------------------------------------------------------
function buildFuelSiloTier(b, ctx) {
  const lv = ctx.level;
  const bandStyle = b.partStyle("band");
  const edgeCol =
    bandStyle === "aegean"
      ? AEGEAN_STONE
      : bandStyle === "urban"
        ? URBAN_DARK
        : bandStyle === "anatolia"
          ? ANATOLIA_BRICK
          : PALETTE.concreteDark;
  const baseY = b.plinth(8.6, 8.2, 0.2, {
    topColor: PALETTE.concrete,
    edgeColor: edgeCol,
  });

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
  const ringCol =
    bandStyle === "aegean"
      ? AEGEAN_TURQ
      : bandStyle === "urban"
        ? URBAN_DARK
        : bandStyle === "anatolia"
          ? ANATOLIA_TILE
          : null;

  for (const [sx, sz] of coords) {
    b.cyl(sx, baseY + h / 2, sz, r, r, h, PALETTE.plasterLight, 14);
    b.brand(sx, baseY + h * 0.68, sz, r * 2.04, 0.38, r * 2.04);
    if (ringCol !== null) {
      b.cyl(sx, baseY + h * 0.86, sz, r + 0.04, r + 0.04, 0.22, ringCol, 14);
    }
    b.cyl(sx, baseY + h + 0.16, sz, r * 0.88, r, 0.32, PALETTE.steel, 14);
  }

  if (lv >= 2) {
    const railCol =
      bandStyle === "aegean"
        ? AEGEAN_WOOD
        : bandStyle === "urban"
          ? URBAN_METAL
          : bandStyle === "anatolia"
            ? ANATOLIA_TIMBER
            : PALETTE.warmBrass;
    b.box(0, baseY + h + 0.34, coords[0][1], 4.6, 0.08, 0.72, PALETTE.anthracite);
    b.railing(-2.2, coords[0][1] + 0.34, 2.2, coords[0][1] + 0.34, baseY + h + 0.38, {
      h: 0.75,
      glass: false,
      color: railCol,
    });
  }

  if(lv === 5) {
    for(const [x,z] of coords) {
      b.cyl(x,baseY+h+0.5,z,0.38,0.38,0.4,PALETTE.anthracite,12);
      b.cyl(x,baseY+h+0.74,z,0.45,0.45,0.1,PALETTE.warmBrass,12);
    }
    for(const x of [-0.32,0.32]) b.box(x,baseY+h/2,coords[0][1]+0.62,0.07,h,0.08,PALETTE.steel);
    for(let i=1;i<=12;i++) b.box(0,baseY+i*0.43,coords[0][1]+0.63,0.65,0.055,0.08,PALETTE.warmBrass);
  }
  // Manifold valve house at front
  const houseCol =
    bandStyle === "aegean"
      ? AEGEAN_CANVAS
      : bandStyle === "urban"
        ? URBAN_DARK
        : bandStyle === "anatolia"
          ? ANATOLIA_TIMBER
          : PALETTE.slate;
  b.soft(0, baseY + 0.75, 3.1, 3.2, 1.4, 1.0, houseCol);
  if (bandStyle === "aegean") {
    b.box(0, baseY + 1.5, 3.1, 3.34, 0.1, 1.12, AEGEAN_WOOD);
  } else if (bandStyle === "urban") {
    b.box(0, baseY + 1.48, 3.1, 3.32, 0.06, 1.08, URBAN_METAL);
  } else if (bandStyle === "anatolia") {
    b.box(0, baseY + 1.52, 3.1, 3.44, 0.14, 1.18, ANATOLIA_TILE);
  }
  b.fixture(0, baseY + 1.25, 3.62, 1.2, 0.08, 0.04);
  b.signBoard({
    text: "YAKIT SİLOSU",
    variant: bandStyle === "aegean" ? "light" : "dark",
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
    architecture: options.architecture,
    pool: options.pool ?? getSharedPool(),
  });
}

// ----------------------------------------------------------------------------
// 2. DRIVER REST FACILITY (5 levels, 10 x 10 m)
// ----------------------------------------------------------------------------
function buildDriverRestTier(b, ctx) {
  const lv = ctx.level;
  const facadeStyle = b.partStyle("facade");
  const canopyStyle = b.partStyle("canopy");

  const floors = lv >= 3 ? 2 : 1;
  const w = lv >= 4 ? 8.2 : 7.6;
  const d = 4.8;
  const fh = 2.85;
  const zMid = -1.2;
  const zFront = zMid + d / 2;

  const baseY = b.plinth(8.8, 7.6, 0.2, {
    z: -0.2,
    topColor:
      facadeStyle === "aegean"
        ? AEGEAN_CANVAS
        : facadeStyle === "anatolia"
          ? ANATOLIA_STONE
          : PALETTE.concreteLight,
    edgeColor:
      facadeStyle === "aegean"
        ? AEGEAN_STONE
        : facadeStyle === "urban"
          ? URBAN_DARK
          : facadeStyle === "anatolia"
            ? ANATOLIA_BRICK
            : PALETTE.concreteDark,
  });

  const wallCol0 =
    facadeStyle === "aegean"
      ? AEGEAN_WALL
      : facadeStyle === "urban"
        ? URBAN_WALL
        : facadeStyle === "anatolia"
          ? ANATOLIA_WALL
          : PALETTE.plaster;
  const wallCol1 =
    facadeStyle === "aegean"
      ? AEGEAN_CANVAS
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
          : PALETTE.wood;
  const frameCol =
    facadeStyle === "aegean"
      ? AEGEAN_WOOD
      : facadeStyle === "urban"
        ? URBAN_DARK
        : facadeStyle === "anatolia"
          ? ANATOLIA_TIMBER
          : PALETTE.anthracite;

  for (let f = 0; f < floors; f++) {
    const fy = baseY + f * (fh + 0.2);
    b.soft(0, fy + fh / 2, zMid, w, fh, d, f === 0 ? wallCol0 : wallCol1);
    if (f === 0) {
      b.box(0, fy + 0.36, zMid, w + 0.08, 0.72, d + 0.08, dadoCol);
      if (facadeStyle === "anatolia") {
        b.box(0, fy + 0.76, zMid, w + 0.16, 0.1, d + 0.16, ANATOLIA_STONE);
      } else if (facadeStyle === "aegean") {
        b.box(0, fy + 0.75, zMid, w + 0.14, 0.08, d + 0.14, AEGEAN_CANVAS);
      }
      b.door(0, fy, zFront, { w: 1.75, h: 2.28, frameColor: frameCol });
      if (canopyStyle === "aegean") {
        b.canopy(0, fy + 2.54, zFront, 3.0, 1.15, {
          thickness: 0.18,
          color: AEGEAN_CANVAS,
          woodSoffit: true,
          underLight: true,
        });
        b.box(0, fy + 2.52, zFront + 1.16, 3.04, 0.1, 0.06, AEGEAN_TURQ);
      } else if (canopyStyle === "urban") {
        b.canopy(0, fy + 2.54, zFront, 3.1, 1.15, {
          thickness: 0.13,
          color: URBAN_DARK,
          woodSoffit: false,
          underLight: true,
        });
        b.box(0, fy + 2.59, zFront + 1.16, 3.14, 0.05, 0.06, URBAN_METAL);
      } else if (canopyStyle === "anatolia") {
        b.canopy(0, fy + 2.55, zFront, 3.15, 1.2, {
          thickness: 0.2,
          color: ANATOLIA_TIMBER,
          woodSoffit: true,
          underLight: true,
        });
        b.box(0, fy + 2.71, zFront + 0.6, 3.28, 0.1, 1.28, ANATOLIA_TILE, 0.1);
      } else {
        b.canopy(0, fy + 2.52, zFront, 2.8, 1.05, {
          thickness: 0.16,
          woodSoffit: true,
          underLight: true,
        });
      }
      b.windowFront(-2.45, fy + 1.5, zFront, 1.85, 1.35, { mullions: 1, frameColor: frameCol });
      b.windowFront(2.45, fy + 1.5, zFront, 1.85, 1.35, { mullions: 1, frameColor: frameCol });
    } else {
      b.soft(0, fy - 0.1, zMid + 0.3, w + 0.32, 0.2, d + 0.85, frameCol);
      b.windowFront(-2.2, fy + 1.48, zFront, 2.2, 1.38, { mullions: 1, lit: true, frameColor: frameCol });
      b.windowFront(2.2, fy + 1.48, zFront, 2.2, 1.38, { mullions: 1, lit: lv >= 4, frameColor: frameCol });
      b.railing(-w / 2, zFront + 0.68, w / 2, zFront + 0.68, fy, {
        h: 0.82,
        glass: facadeStyle === "urban" || (facadeStyle === "classic" && lv >= 4),
        color: facadeStyle === "aegean" ? AEGEAN_CANVAS : frameCol,
      });
    }
    b.windowSide(-w / 2, fy + 1.48, zMid + 0.1, 2.1, 1.32, -1, { mullions: 1, frameColor: frameCol });
  }

  const topY = baseY + floors * fh + (floors - 1) * 0.2;
  let roofY;
  if (canopyStyle === "aegean") {
    roofY = b.roofTrim(0, topY, zMid, w + 0.44, d + 0.44, { h: 0.28, color: AEGEAN_CANVAS });
    b.box(0, topY + 0.08, zFront + 0.23, w + 0.48, 0.1, 0.06, AEGEAN_TURQ);
    b.box(0, roofY + 0.04, zMid, w + 0.52, 0.08, d + 0.52, AEGEAN_WOOD);
  } else if (canopyStyle === "urban") {
    roofY = b.roofTrim(0, topY, zMid, w + 0.68, d + 0.64, { h: 0.2, color: URBAN_DARK });
    b.box(0, topY + 0.18, zFront + 0.33, w + 0.72, 0.06, 0.06, URBAN_METAL);
  } else if (canopyStyle === "anatolia") {
    roofY = b.roofTrim(0, topY, zMid, w + 0.74, d + 0.72, { h: 0.24, color: ANATOLIA_TIMBER });
    b.box(0, roofY + 0.12, zMid, w + 0.44, 0.22, d + 0.42, ANATOLIA_TILE);
    roofY += 0.22;
  } else {
    roofY = b.roofTrim(0, topY, zMid, w + 0.42, d + 0.42, { h: 0.26 });
  }
  b.brand(0, topY + 0.13, zFront + 0.24, w + 0.44, 0.1, 0.05);
  if(lv>=2) {
    b.canopy(0,baseY+2.45,zFront,4.7,1.45,{color:frameCol,woodSoffit:true,underLight:true});
    for(const x of [-2.22,2.22]) b.box(x,baseY+1.2,zFront+1.28,0.15,2.4,0.15,frameCol);
  }
  if(lv===5) {
    b.box(0,roofY+0.16,zMid,w-0.75,0.32,d-0.32,PALETTE.wood);
    for(const x of [-2.8,2.8]) for(const z of [-2.6,0.1])
      b.box(x,roofY+1.1,z,0.14,1.8,0.14,frameCol);
    for(let i=-5;i<=5;i++) b.box(i*0.6,roofY+2,zMid,0.29,0.16,3.4,PALETTE.woodDark);
    b.railing(-3.4,0.74,3.4,0.74,roofY+0.32,{h:0.86,color:frameCol});
    for(const x of [-2,2]) b.planter(x,roofY+0.32,0.25,{size:0.64,potColor:frameCol});
  } else b.hvacUnit(-2.2, roofY, zMid - 0.8, { w: 1.05, h: 0.52, d: 0.8 });

  // Outdoor rest benches for truck drivers
  const benchCol =
    facadeStyle === "aegean"
      ? AEGEAN_WOOD_LIGHT
      : facadeStyle === "urban"
        ? URBAN_DARK
        : facadeStyle === "anatolia"
          ? ANATOLIA_TIMBER
          : PALETTE.wood;
  for (const bx of [-2.7, 2.7]) {
    b.box(bx, baseY + 0.45, zFront + 1.35, 1.5, 0.08, 0.46, benchCol);
    b.box(bx, baseY + 0.72, zFront + 1.15, 1.5, 0.46, 0.07, benchCol);
    b.planter(bx + (bx < 0 ? -1.05 : 1.05), baseY, zFront + 0.55, {
      size: 0.56,
      potColor: facadeStyle === "aegean" ? AEGEAN_CANVAS : facadeStyle === "anatolia" ? ANATOLIA_BRICK : PALETTE.terracotta,
    });
  }

  const signY = roofY + 0.28;
  const signBackCol =
    canopyStyle === "aegean"
      ? AEGEAN_CANVAS
      : canopyStyle === "urban"
        ? URBAN_DARK
        : canopyStyle === "anatolia"
          ? ANATOLIA_TIMBER
          : PALETTE.anthracite;
  b.soft(0, signY, zFront + 0.12, 5.0, 0.64, 0.28, signBackCol);
  b.signBoard({
    text: "ŞOFÖR DİNLENME",
    variant: canopyStyle === "aegean" ? "light" : "dark",
    x: 0,
    y: signY,
    z: zFront + 0.27,
    w: 4.7,
    h: 0.54,
    fontSize: 44,
  });

  return { meta: { roofY: lv===5 ? roofY+2.08 : roofY, height: lv===5 ? roofY+2.08 : signY + 0.5 } };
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
    architecture: options.architecture,
    pool: options.pool ?? getSharedPool(),
  });
}

// ----------------------------------------------------------------------------
// 3. VIP DETAILING & CERAMIC GARAGE (5 levels, 10 x 10 m)
// ----------------------------------------------------------------------------
function buildDetailGarageTier(b, ctx) {
  const lv = ctx.level;
  const doorStyle = b.partStyle("doorFrame");
  const fasciaStyle = b.partStyle("fascia");

  const w = lv >= 3 ? 8.4 : 7.6;
  const d = 5.2;
  const h = lv >= 4 ? 3.8 : 3.45;
  const zMid = -1.1;
  const zFront = zMid + d / 2;

  const baseY = b.plinth(9.0, 8.2, 0.18, {
    z: -0.2,
    topColor: doorStyle === "aegean" ? AEGEAN_STONE : PALETTE.slate,
    edgeColor: doorStyle === "anatolia" ? ANATOLIA_BRICK : PALETTE.anthracite,
  });

  const bodyCol =
    doorStyle === "aegean"
      ? AEGEAN_WALL
      : doorStyle === "urban"
        ? URBAN_DARK
        : doorStyle === "anatolia"
          ? ANATOLIA_WALL
          : lv >= 3 ? 0x566c7d : PALETTE.slate;
  const topTrimCol =
    doorStyle === "aegean"
      ? AEGEAN_TURQ
      : doorStyle === "urban"
        ? URBAN_METAL
        : doorStyle === "anatolia"
          ? ANATOLIA_TIMBER
          : PALETTE.aluminum;
  b.soft(0, baseY + h / 2, zMid, w, h, d, bodyCol);
  b.box(0, baseY + h - 0.18, zMid, w + 0.12, 0.18, d + 0.12, topTrimCol);

  if (doorStyle === "aegean") {
    b.box(0, baseY + 0.42, zMid, w + 0.1, 0.84, d + 0.1, AEGEAN_STONE);
    for (const sx of [-1, 1]) {
      b.box(sx * (w / 2 - 0.12), baseY + h / 2, zFront + 0.05, 0.3, h, 0.2, AEGEAN_WOOD);
    }
  } else if (doorStyle === "urban") {
    for (const sx of [-1, 1]) {
      b.box(sx * (w / 2 - 0.08), baseY + h / 2, zFront + 0.04, 0.16, h, 0.18, URBAN_METAL);
    }
  } else if (doorStyle === "anatolia") {
    b.box(0, baseY + 0.46, zMid, w + 0.12, 0.92, d + 0.12, ANATOLIA_BRICK);
    for (const sx of [-1, 1]) {
      b.box(sx * (w / 2 - 0.12), baseY + h / 2, zFront + 0.06, 0.34, h, 0.24, ANATOLIA_TIMBER);
    }
  }

  // Wide glazed detailing bay doors
  const frameCol =
    doorStyle === "aegean"
      ? AEGEAN_WOOD
      : doorStyle === "urban"
        ? URBAN_METAL
        : doorStyle === "anatolia"
          ? ANATOLIA_TIMBER
          : PALETTE.anthracite;
  if (lv <= 2) {
    b.curtainWall(-0.9, baseY + 0.06, zFront, 3.8, 2.7, { cols: 3, rows: 2, frameColor: frameCol });
    b.windowFront(2.3, baseY + 1.5, zFront, 1.85, 1.8, { mullions: 1, frameColor: frameCol });
  } else {
    b.curtainWall(-2.05, baseY + 0.06, zFront, 3.2, 2.75, { cols: 2, rows: 2, frameColor: frameCol });
    b.curtainWall(2.05, baseY + 0.06, zFront, 3.2, 2.75, { cols: 2, rows: 2, frameColor: frameCol });
  }
  b.windowSide(-w / 2, baseY + 1.75, zMid + 0.2, 3.0, 1.9, -1, { mullions: 2, frameColor: frameCol });

  // Clean approach alignment rails at y = 0.085 (zero Z-fighting)
  for (const s of [-1, 1]) {
    b.box(s * 1.12, 0.085, zFront + 1.55, 0.18, 0.015, 2.8, PALETTE.warmBrass);
  }

  const canCol =
    fasciaStyle === "aegean"
      ? AEGEAN_CANVAS
      : fasciaStyle === "urban"
        ? URBAN_DARK
        : fasciaStyle === "anatolia"
          ? ANATOLIA_TIMBER
          : PALETTE.anthracite;
  b.canopy(0, baseY + h - 0.35, zFront, w + 0.16, 0.98, {
    thickness: fasciaStyle === "urban" ? 0.13 : 0.18,
    color: canCol,
    woodSoffit: fasciaStyle === "aegean" || fasciaStyle === "anatolia",
    brandStripe: true,
    underLight: true,
  });

  let roofY;
  if (fasciaStyle === "aegean") {
    roofY = b.roofTrim(0, baseY + h, zMid, w + 0.44, d + 0.44, { h: 0.28, color: AEGEAN_CANVAS });
    b.box(0, roofY + 0.04, zMid, w + 0.52, 0.08, d + 0.52, AEGEAN_WOOD);
  } else if (fasciaStyle === "urban") {
    roofY = b.roofTrim(0, baseY + h, zMid, w + 0.64, d + 0.62, { h: 0.2, color: URBAN_DARK });
    b.box(0, baseY + h + 0.18, zFront + 0.32, w + 0.68, 0.06, 0.06, URBAN_METAL);
  } else if (fasciaStyle === "anatolia") {
    roofY = b.roofTrim(0, baseY + h, zMid, w + 0.72, d + 0.68, { h: 0.24, color: ANATOLIA_TIMBER });
    b.box(0, roofY + 0.12, zMid, w + 0.44, 0.22, d + 0.42, ANATOLIA_TILE);
    roofY += 0.22;
  } else {
    roofY = b.roofTrim(0, baseY + h, zMid, w + 0.4, d + 0.4, { h: 0.26 });
  }
  garageFront(b,lv,w,zFront,baseY,roofY);
  const crown = lv===5 ? skyRoom(b,roofY+0.87,zMid,w-1.25,2.4,PALETTE.warmBrass) : 0;
  if(lv<3) b.hvacUnit(2.4, roofY, zMid - 0.8, { w: 1.1, h: 0.54, d: 0.85 });

  const signY = roofY + 0.28;
  b.soft(0, signY, zFront + 0.1, 5.4, 0.66, 0.28, canCol);
  b.signBoard({
    text: lv >= 4 ? "VIP SERAMİK & DETAY" : "DETAY GARAJI",
    variant: fasciaStyle === "aegean" ? "light" : "dark",
    x: 0,
    y: signY,
    z: zFront + 0.25,
    w: 5.1,
    h: 0.54,
    fontSize: 40,
  });

  return { meta: { roofY: crown || roofY, height: crown || Math.max(signY + 0.48,roofY+0.88) } };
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
    architecture: options.architecture,
    pool: options.pool ?? getSharedPool(),
  });
}

// ----------------------------------------------------------------------------
// 4. GREEN PARK (5 levels, 10 x 10 m) — restrained adaptation of existing fixtures
// ----------------------------------------------------------------------------
function buildGreenParkTier(b, ctx) {
  const lv = ctx.level;
  const fixStyle = b.partStyle("fixtures");
  const pathCol =
    fixStyle === "aegean"
      ? AEGEAN_CANVAS
      : fixStyle === "urban"
        ? URBAN_WALL
        : fixStyle === "anatolia"
          ? ANATOLIA_STONE
          : PALETTE.concreteLight;

  // Clean layered grass lawn at y = 0.065 + stone walking path at y = 0.085
  b.box(0, GROUND_Y + 0.0125, 0, 9.2, 0.025, 9.2, GRASS_GREEN);
  b.box(0, 0.085, 0, 1.8, 0.012, 8.8, pathCol);
  b.box(0, 0.085, 0, 8.8, 0.012, 1.8, pathCol);
  b.cyl(0, 0.085, 0, 1.85, 1.85, 0.014, pathCol, 14);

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

  // Existing park benches styled to architectural family
  const benchSeat =
    fixStyle === "aegean"
      ? AEGEAN_WOOD_LIGHT
      : fixStyle === "urban"
        ? URBAN_DARK
        : fixStyle === "anatolia"
          ? ANATOLIA_TIMBER
          : PALETTE.wood;
  for (const [bx, bz, ry] of [
    [-2.4, 0, Math.PI / 2],
    [2.4, 0, -Math.PI / 2],
  ]) {
    b.box(bx, GROUND_Y + 0.46, bz, 1.55, 0.08, 0.48, benchSeat, 0, ry, 0);
    b.box(bx + (bx < 0 ? -0.2 : 0.2), GROUND_Y + 0.72, bz, 1.55, 0.44, 0.07, benchSeat, 0, ry, 0);
    if (fixStyle === "aegean") {
      b.box(bx, GROUND_Y + 0.22, bz, 1.32, 0.38, 0.36, AEGEAN_STONE, 0, ry, 0);
    } else if (fixStyle === "urban") {
      b.box(bx, GROUND_Y + 0.22, bz, 1.4, 0.36, 0.12, URBAN_METAL, 0, ry, 0);
    } else if (fixStyle === "anatolia") {
      b.box(bx, GROUND_Y + 0.22, bz, 1.36, 0.38, 0.38, ANATOLIA_BRICK, 0, ry, 0);
    }
  }

  if (lv >= 2) {
    for(const x of [-2.75,2.75]) for(const z of [-1.32,1.32]){
      b.box(x,0.24,z,1.85,0.32,0.54,benchSeat);
      b.box(x,0.48,z,1.74,0.24,0.49,0x46805b);
      if(b.quality!=="low") for(let i=-2;i<=2;i++)
        b.cyl(x+i*0.31,0.65,z,0.105,0.08,0.14,i%2?0xffcc56:0xe76b68,6);
    }
  }
  if(lv===5) for(const x of [-2.65,2.65]){
    for(const z of [-1.12,1.12]) b.box(x,1.34,z,0.12,2.58,0.12,benchSeat);
    for(let i=-3;i<=3;i++) b.box(x,2.67,i*0.4,1.9,0.14,0.24,0xd2ab75);
  }
  // Existing centerpiece (fountain L4+, pergola L3, planter L1-2) adapted cleanly
  if (lv >= 4) {
    const basinCol =
      fixStyle === "aegean"
        ? AEGEAN_CANVAS
        : fixStyle === "urban"
          ? URBAN_DARK
          : fixStyle === "anatolia"
            ? ANATOLIA_BRICK
            : PALETTE.concrete;
    const capCol =
      fixStyle === "aegean"
        ? AEGEAN_TURQ
        : fixStyle === "urban"
          ? URBAN_METAL
          : fixStyle === "anatolia"
            ? ANATOLIA_STONE
            : PALETTE.plasterLight;
    b.cyl(0, GROUND_Y + 0.24, 0, 1.25, 1.32, 0.42, basinCol, 12);
    b.cyl(0, GROUND_Y + 0.46, 0, 1.12, 1.12, 0.06, WATER_BLUE, 12);
    b.cyl(0, GROUND_Y + 0.88, 0, 0.22, 0.26, 0.82, pathCol, 10);
    b.cyl(0, GROUND_Y + 1.3, 0, 0.62, 0.42, 0.16, capCol, 10);
  } else if (lv >= 3) {
    const postCol =
      fixStyle === "aegean"
        ? AEGEAN_WOOD
        : fixStyle === "urban"
          ? URBAN_DARK
          : fixStyle === "anatolia"
            ? ANATOLIA_TIMBER
            : PALETTE.woodDark;
    const beamCol =
      fixStyle === "aegean"
        ? AEGEAN_CANVAS
        : fixStyle === "urban"
          ? URBAN_METAL
          : fixStyle === "anatolia"
            ? ANATOLIA_TILE
            : PALETTE.woodLight;
    for (const sx of [-1.2, 1.2]) {
      for (const sz of [-1.2, 1.2]) {
        b.box(sx, GROUND_Y + 1.28, sz, 0.12, 2.5, 0.12, postCol);
      }
    }
    for (let i = -2; i <= 2; i++) {
      b.box(i * 0.56, GROUND_Y + 2.58, 0, 0.14, 0.12, 2.75, beamCol);
    }
  } else {
    const ringCol =
      fixStyle === "aegean"
        ? AEGEAN_STONE
        : fixStyle === "urban"
          ? URBAN_DARK
          : fixStyle === "anatolia"
            ? ANATOLIA_BRICK
            : PALETTE.wood;
    b.cyl(0, GROUND_Y + 0.2, 0, 1.15, 1.2, 0.34, ringCol, 10);
    if (fixStyle !== "classic") {
      b.cyl(0, GROUND_Y + 0.38, 0, 1.2, 1.22, 0.06, pathCol, 10);
    }
    b.bush(0, GROUND_Y + 0.78, 0, 0.58, PALETTE.foliageLight);
  }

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
    architecture: options.architecture,
    pool: options.pool ?? getSharedPool(),
  });
}

// ----------------------------------------------------------------------------
// 5. VIP HELIPAD (3 levels, 10 x 10 m) — keeps aviation markings 100% legible!
// ----------------------------------------------------------------------------
function buildHelipadTier(b, ctx) {
  const lv = ctx.level;
  const perimStyle = b.partStyle("perimeter");

  // Strict layered pad: tarmac at 0.065, markings at 0.085..0.098 (unchanged & readable!)
  b.cyl(0, GROUND_Y + 0.0125, 0, 4.5, 4.65, 0.025, PALETTE.anthracite, 24);
  b.cyl(0, 0.085, 0, 3.65, 3.65, 0.012, PALETTE.warmBrass, 24);
  b.cyl(0, 0.09, 0, 3.32, 3.32, 0.012, PALETTE.anthracite, 24);
  for (const s of [-1, 1]) {
    b.box(s * 1.15, 0.098, 0, 0.44, 0.01, 3.6, PALETTE.plasterLight);
  }
  b.box(0, 0.098, 0, 2.5, 0.01, 0.44, PALETTE.plasterLight);

  // Perimeter light housings styled subtly to family
  const housingCol =
    perimStyle === "aegean"
      ? AEGEAN_STONE
      : perimStyle === "urban"
        ? URBAN_METAL
        : perimStyle === "anatolia"
          ? ANATOLIA_BRICK
          : PALETTE.anthracite;
  const count = lv >= 2 ? 8 : 4;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + Math.PI / 4;
    const lx = Math.cos(a) * 4.35;
    const lz = Math.sin(a) * 4.35;
    b.cyl(lx, GROUND_Y + 0.12, lz, 0.14, 0.16, 0.16, housingCol, 8);
    if (perimStyle === "aegean") {
      b.cyl(lx, GROUND_Y + 0.2, lz, 0.16, 0.16, 0.04, AEGEAN_TURQ, 8);
    } else if (perimStyle === "urban") {
      b.box(lx, GROUND_Y + 0.1, lz, 0.34, 0.06, 0.34, URBAN_DARK);
    } else if (perimStyle === "anatolia") {
      b.box(lx, GROUND_Y + 0.1, lz, 0.36, 0.08, 0.36, ANATOLIA_STONE);
    }
    b.fixture(lx, GROUND_Y + 0.24, lz, 0.16, 0.1, 0.16);
  }

  // Aviation windsock mast in rear-left corner
  b.cyl(-4.2, GROUND_Y + 1.5, -4.1, 0.05, 0.07, 3.0, PALETTE.aluminum, 8);
  b.cone(-3.65, GROUND_Y + 2.85, -4.1, 0.22, 0.95, PALETTE.terracotta, 8, 0, 0, -Math.PI / 2);

  // Level 2+: VIP arrival shelter on rear edge
  if (lv >= 2) {
    const canCol =
      perimStyle === "aegean"
        ? AEGEAN_CANVAS
        : perimStyle === "urban"
          ? URBAN_DARK
          : perimStyle === "anatolia"
            ? ANATOLIA_TIMBER
            : PALETTE.anthracite;
    b.canopy(0, GROUND_Y + 2.35, -4.65, 3.4, 1.0, {
      thickness: 0.14,
      color: canCol,
      woodSoffit: perimStyle === "aegean" || perimStyle === "anatolia",
      underLight: true,
    });
    if (perimStyle === "aegean") {
      b.box(0, GROUND_Y + 2.34, -3.64, 3.44, 0.08, 0.05, AEGEAN_TURQ);
    } else if (perimStyle === "urban") {
      b.box(0, GROUND_Y + 2.4, -3.64, 3.48, 0.05, 0.05, URBAN_METAL);
    } else if (perimStyle === "anatolia") {
      b.box(0, GROUND_Y + 2.46, -4.15, 3.56, 0.1, 1.08, ANATOLIA_TILE);
    }
    for (const sx of [-1.5, 1.5]) {
      b.column(sx, GROUND_Y + 0.03, -4.4, 2.3, 0.08, {
        color: perimStyle === "aegean" ? AEGEAN_WOOD : perimStyle === "anatolia" ? ANATOLIA_TIMBER : PALETTE.anthracite,
      });
    }
    b.signBoard({
      text: "VIP HELİKOPTER",
      variant: perimStyle === "aegean" ? "light" : "dark",
      x: 0,
      y: GROUND_Y + 2.38,
      z: -3.62,
      w: 3.1,
      h: 0.36,
      fontSize: 38,
    });
  }

  if(lv===3) {
    for(const x of [-2.9,2.9]){
      b.soft(x,1.19,-4.36,1.68,2.2,0.94,PALETTE.anthracite);
      b.windowFront(x,1.43,-3.89,1.42,1.22,{mullions:1});
      b.box(x,2.34,-4.36,1.86,0.2,1.18,PALETTE.warmBrass);
      b.cyl(x,2.69,-4.36,0.12,0.12,0.52,0xd34935,8);
    }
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
    architecture: options.architecture,
    pool: options.pool ?? getSharedPool(),
  });
}

// ----------------------------------------------------------------------------
// 6. PARKING LOT (5 levels, 18 x 10 m) — keeps asphalt & slot lines crisp!
// ----------------------------------------------------------------------------
function buildParkingLotTier(b, ctx) {
  const lv = ctx.level;
  const signStyle = b.partStyle("signage");

  // Clean asphalt surface at y = 0.065 + 6 parking slot dividers at y = 0.085 (preserved!)
  b.box(0, GROUND_Y + 0.0125, 0, 17.2, 0.025, 9.4, ASPHALT);
  for (let n = -3; n <= 3; n++) {
    b.box(n * 2.64, 0.085, 0, 0.1, 0.012, 5.6, PALETTE.plasterLight);
  }
  for (let slot = 0; slot < 6; slot++) {
    const sx = -6.6 + slot * 2.64;
    b.box(sx, GROUND_Y + 0.09, -2.55, 1.5, 0.1, 0.18, PALETTE.concreteLight);
  }

  // Perimeter curb & corner planters styled to family
  const curbCol =
    signStyle === "aegean"
      ? AEGEAN_STONE
      : signStyle === "urban"
        ? URBAN_DARK
        : signStyle === "anatolia"
          ? ANATOLIA_BRICK
          : PALETTE.concreteLight;
  const potCol =
    signStyle === "aegean"
      ? AEGEAN_CANVAS
      : signStyle === "urban"
        ? URBAN_DARK
        : signStyle === "anatolia"
          ? ANATOLIA_BRICK
          : PALETTE.concreteDark;
  b.box(0, GROUND_Y + 0.1, -4.65, 17.4, 0.14, 0.22, curbCol);
  b.planter(-8.65, GROUND_Y + 0.03, -4.1, { size: 0.62, potColor: potCol });
  b.planter(8.65, GROUND_Y + 0.03, -4.1, { size: 0.62, potColor: potCol });

  // Level 2+: Valet booth on east edge (outside car tracks!)
  if (lv >= 2) {
    const boothWall =
      signStyle === "aegean"
        ? AEGEAN_WALL
        : signStyle === "urban"
          ? URBAN_WALL
          : signStyle === "anatolia"
            ? ANATOLIA_WALL
            : PALETTE.plasterLight;
    const boothCap =
      signStyle === "aegean"
        ? AEGEAN_WOOD
        : signStyle === "urban"
          ? URBAN_DARK
          : signStyle === "anatolia"
            ? ANATOLIA_TILE
            : PALETTE.anthracite;
    b.soft(8.45, GROUND_Y + 1.1, 1, 1.1, 2.15, 1.4, boothWall);
    b.box(8.45, GROUND_Y + 2.25, 1, 1.18, 0.16, 1.62, boothCap);
    b.windowFront(8.45, GROUND_Y + 1.38, 1.7, 0.85, 0.85, { mullions: 0 });
  }

  // Level 3+: Sleek shaded carport canopy over rear edge (open height 2.95 m clears all cars!)
  if (lv >= 3) {
    const colCol =
      signStyle === "aegean"
        ? AEGEAN_WOOD
        : signStyle === "urban"
          ? URBAN_DARK
          : signStyle === "anatolia"
            ? ANATOLIA_TIMBER
            : PALETTE.anthracite;
    const roofCol =
      signStyle === "aegean"
        ? AEGEAN_CANVAS
        : signStyle === "urban"
          ? URBAN_DARK
          : signStyle === "anatolia"
            ? ANATOLIA_TIMBER
            : PALETTE.anthracite;
    for (const cx of [-8.7, 8.7]) {
      b.column(cx, GROUND_Y + 0.03, -3.75, 2.95, 0.12, { color: colCol });
    }
    b.soft(0, GROUND_Y + 3.05, -2.2, 17.6, 0.2, 3.8, roofCol, 0.06);
    if (signStyle === "urban") {
      b.box(0, GROUND_Y + 3.12, -0.32, 17.68, 0.06, 0.06, URBAN_METAL);
    } else if (signStyle === "aegean") {
      b.box(0, GROUND_Y + 3.04, -0.32, 17.64, 0.1, 0.06, AEGEAN_TURQ);
    } else if (signStyle === "anatolia") {
      b.box(0, GROUND_Y + 3.18, -2.2, 17.7, 0.09, 3.9, ANATOLIA_TILE, 0.06);
    }
    if (lv >= 4) {
      for (let i = 0; i < 6; i++) {
        const px = -6.25 + i * 2.5;
        b.box(px, GROUND_Y + 3.24, -2.2, 2.15, 0.05, 2.4, PALETTE.solarFrame, 0.08);
        b.box(px, GROUND_Y + 3.27, -2.2, 2.02, 0.025, 2.25, PALETTE.solarCell, 0.08);
      }
    }
    b.lightFixture(-4.0, GROUND_Y + 2.92, -2.2, "downlight", { w: 1.8 });
    b.lightFixture(4.0, GROUND_Y + 2.92, -2.2, "downlight", { w: 1.8 });
  }

  // Compact parking direction sign post on north edge
  const postCol =
    signStyle === "aegean"
      ? AEGEAN_WOOD
      : signStyle === "urban"
        ? URBAN_DARK
        : signStyle === "anatolia"
          ? ANATOLIA_TIMBER
          : PALETTE.anthracite;
  const signFrameCol =
    signStyle === "aegean"
      ? AEGEAN_CANVAS
      : signStyle === "urban"
        ? URBAN_DARK
        : signStyle === "anatolia"
          ? ANATOLIA_TIMBER
          : PALETTE.anthracite;
  b.cyl(0, GROUND_Y + 1.65, -4.45, 0.08, 0.09, 3.2, postCol, 8);
  b.soft(0, GROUND_Y + 3.4, -4.45, 3.6, 0.56, 0.22, signFrameCol);
  if (signStyle === "aegean") {
    b.box(0, GROUND_Y + 3.72, -4.44, 3.74, 0.08, 0.26, AEGEAN_TURQ);
  } else if (signStyle === "urban") {
    b.box(0, GROUND_Y + 3.7, -4.44, 3.7, 0.05, 0.25, URBAN_METAL);
  } else if (signStyle === "anatolia") {
    b.box(0, GROUND_Y + 3.73, -4.44, 3.84, 0.1, 0.28, ANATOLIA_TILE);
  }
  b.signBoard({
    text: "OTOPARK",
    variant: signStyle === "aegean" ? "light" : "dark",
    x: 0,
    y: GROUND_Y + 3.4,
    z: -4.33,
    w: 3.35,
    h: 0.46,
    fontSize: 48,
  });

  if(lv===5) {
    for(let i=-3;i<=3;i++){
      b.box(i*2.64,GROUND_Y+3.58,-0.28,0.19,0.72,0.28,PALETTE.anthracite);
      b.box(i*2.64,GROUND_Y+3.86,-2.15,0.24,0.16,4.24,PALETTE.plasterLight);
    }
    b.brand(0,GROUND_Y+3.5,-0.1,16.1,0.34,0.22);
  }
  return { meta: { roofY: lv===5 ? 4 : lv >= 3 ? 3.35 : 3.6, height: lv===5 ? 4.1 : 3.8 } };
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
    architecture: options.architecture,
    pool: options.pool ?? getSharedPool(),
  });
}

// ----------------------------------------------------------------------------
// 7. AIR & WATER SERVICE STATION (3 levels, 10 x 10 m)
// ----------------------------------------------------------------------------
function buildAirWaterTier(b, ctx) {
  const lv = ctx.level;
  const cabStyle = b.partStyle("cabinet");

  // Clean concrete service pad at y = 0.065 + bay stripe at y = 0.085 (leaves x=0 open for car!)
  b.box(0, GROUND_Y + 0.0125, 0, 8.6, 0.025, 8.4, PALETTE.concrete);
  b.box(0.6, 0.085, 0, 2.5, 0.012, 5.2, PALETTE.plasterLight);
  b.box(0.6, 0.089, 0, 2.26, 0.012, 4.96, PALETTE.concrete);

  // Raised equipment island on left (-X = -2.2) so vehicles stop cleanly at x = 0..+0.6
  const baseY = b.plinth(1.85, 4.4, 0.16, {
    x: -2.25,
    z: 0,
    topColor: cabStyle === "aegean" ? AEGEAN_CANVAS : PALETTE.concreteLight,
    edgeColor:
      cabStyle === "aegean"
        ? AEGEAN_STONE
        : cabStyle === "urban"
          ? URBAN_DARK
          : cabStyle === "anatolia"
            ? ANATOLIA_BRICK
            : PALETTE.concreteDark,
  });

  // Primary Air & Water tower cabinet styled cleanly per family
  const towerBody =
    cabStyle === "aegean"
      ? AEGEAN_WALL
      : cabStyle === "urban"
        ? URBAN_DARK
        : cabStyle === "anatolia"
          ? ANATOLIA_WALL
          : WATER_BLUE;
  const towerCap =
    cabStyle === "aegean"
      ? AEGEAN_TURQ
      : cabStyle === "urban"
        ? URBAN_METAL
        : cabStyle === "anatolia"
          ? ANATOLIA_TILE
          : PALETTE.anthracite;
  const towers = lv >= 2 ? [-0.95, 0.95] : [0];
  for (const tz of towers) {
    b.soft(-2.25, baseY + 1.05, tz, 0.82, 2.05, 0.72, towerBody);
    b.box(-2.25, baseY + 1.98, tz, 0.86, 0.18, 0.76, towerCap);
    if (cabStyle === "aegean") {
      b.box(-2.25, baseY + 1.05, tz - 0.38, 0.86, 1.92, 0.06, AEGEAN_WOOD);
      b.box(-2.25, baseY + 1.05, tz + 0.38, 0.86, 1.92, 0.06, AEGEAN_WOOD);
    } else if (cabStyle === "urban") {
      b.box(-2.25, baseY + 1.05, tz - 0.38, 0.88, 2.02, 0.05, URBAN_METAL);
      b.box(-2.25, baseY + 1.05, tz + 0.38, 0.88, 2.02, 0.05, URBAN_METAL);
    } else if (cabStyle === "anatolia") {
      b.box(-2.25, baseY + 1.05, tz - 0.39, 0.9, 1.96, 0.08, ANATOLIA_TIMBER);
      b.box(-2.25, baseY + 1.05, tz + 0.39, 0.9, 1.96, 0.08, ANATOLIA_TIMBER);
    }
    // Digital pressure gauge display facing car (+X)
    b.box(-1.82, baseY + 1.38, tz, 0.05, 0.44, 0.44, PALETTE.anthracite);
    b.fixture(-1.79, baseY + 1.42, tz, 0.02, 0.24, 0.3);
    // Coiled air/water hose reel
    b.cyl(-1.82, baseY + 0.78, tz, 0.24, 0.24, 0.12, PALETTE.anthracite, 10, 0, 0, Math.PI / 2);
  }

  for (const bz of [-1.85, 1.85]) {
    b.cyl(-2.25, baseY + 0.36, bz, 0.07, 0.075, 0.72, PALETTE.warmBrass, 8);
  }

  // Level 2+: Compact shelter canopy over equipment island
  if (lv >= 2) {
    const colCol =
      cabStyle === "aegean"
        ? AEGEAN_WOOD
        : cabStyle === "urban"
          ? URBAN_DARK
          : cabStyle === "anatolia"
            ? ANATOLIA_TIMBER
            : PALETTE.anthracite;
    const roofCol =
      cabStyle === "aegean"
        ? AEGEAN_CANVAS
        : cabStyle === "urban"
          ? URBAN_DARK
          : cabStyle === "anatolia"
            ? ANATOLIA_TIMBER
            : PALETTE.anthracite;
    for (const cz of [-1.8, 1.8]) {
      b.column(-2.65, baseY, cz, 2.65, 0.09, { color: colCol });
    }
    b.soft(-2.1, baseY + 2.72, 0, 2.1, 0.18, 4.3, roofCol);
    if (cabStyle === "aegean") {
      b.box(-1.04, baseY + 2.72, 0, 0.06, 0.1, 4.34, AEGEAN_TURQ);
    } else if (cabStyle === "urban") {
      b.box(-1.04, baseY + 2.78, 0, 0.06, 0.05, 4.36, URBAN_METAL);
    } else if (cabStyle === "anatolia") {
      b.box(-2.1, baseY + 2.86, 0, 2.26, 0.1, 4.46, ANATOLIA_TILE);
    }
    b.lightFixture(-2.1, baseY + 2.6, 0, "downlight", { w: 1.4 });
  }

  if (lv >= 3 && b.quality !== "low") {
    b.soft(-2.25, baseY + 0.48, -1.75, 0.52, 0.92, 0.44, PALETTE.slate);
  }

  if (lv===3) {
    b.soft(-2.08,baseY+2.92,0,2.72,0.22,4.86,PALETTE.anthracite);
    b.brand(-2.08,baseY+3.07,0,2.74,0.1,4.88);
    for(const z of [-1.94,1.94]){
      b.box(-3,baseY+1.38,z,0.22,2.76,0.24,PALETTE.steel);
      b.box(-3.13,baseY+1.45,z,0.06,1.75,0.25,0x2a99c8);
    }
  }
  const signBackCol =
    cabStyle === "aegean"
      ? AEGEAN_CANVAS
      : cabStyle === "urban"
        ? URBAN_DARK
        : cabStyle === "anatolia"
          ? ANATOLIA_TIMBER
          : PALETTE.anthracite;
  b.soft(-2.25, baseY + (lv >= 2 ? 3.05 : 2.38), 0, 0.28, 0.5, 3.0, signBackCol);
  b.signBoard({
    text: "HAVA & SU",
    variant: cabStyle === "aegean" ? "light" : "dark",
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
    architecture: options.architecture,
    pool: options.pool ?? getSharedPool(),
  });
}
