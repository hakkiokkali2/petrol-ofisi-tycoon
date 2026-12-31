import { bayFacade } from "./levelDetails.js";
import * as T from "three";
import {
  GROUND_Y,
  PALETTE,
  createBuilding,
  getSharedPool,
} from "./shared.js";

// ============================================================================
// 8-Level Automatic Car Wash Tunnel (Built on models/shared.js)
// - Fits strictly inside 6 x 12 m parcel ([-3, +3] x [-6, +6]).
// - Open drive-through bay along Z axis (+Z entry -> -Z exit, car stops at z=0).
// - Reflects carwash_wax, carwash_underbody, carwash_interior sub-upgrades.
// - Low-cost gantry + spinning brush & foam animation runs ONLY during active wash.
// ============================================================================

const WASH_BLUE = 0x357494;
const WASH_LIGHT = 0x87bcd0;
const WAX_AMBER = 0xd9a13b;
const FOAM_WHITE = 0xedf6f9;

// Architectural family accents for Car Wash (9I.3-D)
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

function buildCarWashTier(b, ctx, subRef) {
  const lv = ctx.level;
  const sub = subRef();
  const wax = Number(sub.carwash_wax || 0);
  const underbody = Number(sub.carwash_underbody || 0);
  const interior = Number(sub.carwash_interior || 0);

  const portalStyle = b.partStyle("portal");
  const cladStyle = b.partStyle("cladding");

  // Tunnel footprint grows cleanly with level while keeping clear drive-through width.
  const bayW = lv >= 5 ? 5.2 : 4.8;
  const bayD = lv >= 7 ? 7.6 : lv >= 5 ? 6.8 : lv >= 3 ? 6.0 : 5.2;
  const wallH = lv >= 6 ? 3.7 : lv >= 3 ? 3.5 : 3.3;
  const halfW = bayW / 2;
  const halfD = bayD / 2;

  // 1. Concrete wash apron + center drainage trench & metal grates (wet ground y=0.065..0.078 preserved)
  const apronD = Math.min(10.8, bayD + 3.0);
  b.box(0, GROUND_Y + 0.03, 0, bayW + 0.4, 0.06, apronD, PALETTE.concrete);
  b.box(0, GROUND_Y + 0.065, 0, 1.35, 0.02, bayD + 0.8, PALETTE.anthracite);
  if (b.quality !== "low") {
    const bars = Math.floor((bayD + 0.6) / 0.55);
    for (let i = 0; i <= bars; i++) {
      const gz = -(bayD + 0.4) / 2 + (i * (bayD + 0.4)) / Math.max(1, bars);
      b.box(0, GROUND_Y + 0.078, gz, 1.28, 0.015, 0.07, PALETTE.steel);
    }
  }
  for (const s of [-1, 1]) {
    b.box(s * 1.48, GROUND_Y + 0.1, 0, 0.14, 0.12, bayD + 1.8, PALETTE.warmBrass);
  }

  if (underbody > 0) {
    const rows = Math.min(3, underbody);
    for (let r = 0; r < rows; r++) {
      const nz = -0.9 + r * 0.9;
      b.box(0, GROUND_Y + 0.1, nz, 1.45, 0.07, 0.16, WASH_BLUE);
      if (b.quality !== "low") {
        for (const nx of [-0.5, 0, 0.5]) {
          b.cyl(nx, GROUND_Y + 0.15, nz, 0.04, 0.05, 0.08, PALETTE.aluminum, 6);
        }
      }
    }
  }

  // 2. Side walls & structural portal frames (open front +Z & rear -Z)
  const wallT = 0.28;
  const splashCol =
    cladStyle === "aegean"
      ? AEGEAN_STONE
      : cladStyle === "urban"
        ? URBAN_WALL
        : cladStyle === "anatolia"
          ? ANATOLIA_BRICK
          : PALETTE.concreteLight;
  const baseTrimCol =
    cladStyle === "aegean"
      ? AEGEAN_TURQ
      : cladStyle === "urban"
        ? URBAN_DARK
        : cladStyle === "anatolia"
          ? ANATOLIA_STONE
          : PALETTE.slate;
  const pierCol =
    cladStyle === "aegean"
      ? AEGEAN_WALL
      : cladStyle === "urban"
        ? URBAN_DARK
        : cladStyle === "anatolia"
          ? ANATOLIA_WALL
          : PALETTE.plasterLight;
  const frameCol =
    cladStyle === "aegean"
      ? AEGEAN_WOOD
      : cladStyle === "urban"
        ? URBAN_DARK
        : cladStyle === "anatolia"
          ? ANATOLIA_TIMBER
          : PALETTE.anthracite;

  for (const s of [-1, 1]) {
    const wx = s * (halfW - wallT / 2);
    b.soft(wx, GROUND_Y + 0.68, 0, wallT, 1.24, bayD, splashCol);
    b.box(wx, GROUND_Y + 0.16, 0, wallT + 0.05, 0.24, bayD + 0.04, baseTrimCol);

    if (cladStyle === "aegean") {
      b.box(wx, GROUND_Y + 1.32, 0, wallT + 0.08, 0.08, bayD + 0.08, AEGEAN_CANVAS);
      if (b.quality !== "low") {
        for (const lz of [-halfD + 0.72, halfD - 0.72]) {
          b.box(wx + s * 0.17, GROUND_Y + wallH * 0.56, lz, 0.06, wallH - 0.9, 0.1, AEGEAN_WOOD);
        }
      }
    } else if (cladStyle === "urban") {
      b.box(wx + s * 0.16, GROUND_Y + 1.28, 0, 0.05, 0.08, bayD + 0.04, URBAN_METAL);
      b.box(wx + s * 0.16, GROUND_Y + wallH - 0.28, 0, 0.05, 0.06, bayD + 0.04, URBAN_METAL);
    } else if (cladStyle === "anatolia") {
      b.box(wx, GROUND_Y + 1.32, 0, wallT + 0.12, 0.12, bayD + 0.1, ANATOLIA_STONE);
    }

    if (lv <= 2) {
      for (const pz of [-halfD + 0.22, 0, halfD - 0.22]) {
        b.box(wx, GROUND_Y + wallH / 2, pz, wallT + 0.04, wallH, 0.28, frameCol);
      }
    } else {
      b.windowSide(wx + s * (wallT / 2), GROUND_Y + 2.18, 0, bayD - 0.9, 1.55, s, {
        mullions: lv >= 5 ? 3 : 2,
        frameColor: frameCol,
      });
      for (const pz of [-halfD + 0.22, halfD - 0.22]) {
        b.soft(wx, GROUND_Y + wallH / 2, pz, wallT + 0.08, wallH, 0.44, pierCol);
      }
    }
  }

  // 3. Portal surrounds (front +Z and rear -Z arch frames) & roof fascia
  const roofBase = GROUND_Y + wallH;
  if (portalStyle === "aegean") {
    for (const s of [-1, 1]) {
      for (const ez of [-halfD - 0.04, halfD + 0.04]) {
        b.box(s * (halfW - 0.12), GROUND_Y + wallH / 2, ez, 0.34, wallH + 0.12, 0.24, AEGEAN_STONE);
      }
    }
    b.soft(0, roofBase + 0.26, 0, bayW + 0.46, 0.5, bayD + 0.48, AEGEAN_CANVAS);
    b.box(0, roofBase + 0.08, halfD + 0.25, bayW + 0.5, 0.12, 0.08, AEGEAN_TURQ);
    b.box(0, roofBase + 0.54, 0, bayW + 0.56, 0.1, bayD + 0.56, AEGEAN_WOOD);
  } else if (portalStyle === "urban") {
    for (const s of [-1, 1]) {
      for (const ez of [-halfD - 0.02, halfD + 0.02]) {
        b.box(s * (halfW - 0.08), GROUND_Y + wallH / 2, ez, 0.22, wallH + 0.04, 0.22, URBAN_DARK);
      }
    }
    b.box(0, roofBase + 0.22, 0, bayW + 0.68, 0.42, bayD + 0.64, URBAN_DARK);
    b.box(0, roofBase + 0.44, 0, bayW + 0.72, 0.06, bayD + 0.68, URBAN_METAL);
    b.box(0, roofBase + 0.02, halfD + 0.33, bayW + 0.7, 0.05, 0.06, URBAN_METAL);
  } else if (portalStyle === "anatolia") {
    for (const s of [-1, 1]) {
      for (const ez of [-halfD - 0.04, halfD + 0.04]) {
        b.box(s * (halfW - 0.12), GROUND_Y + 0.62, ez, 0.42, 1.24, 0.32, ANATOLIA_BRICK);
        b.box(s * (halfW - 0.12), GROUND_Y + wallH / 2 + 0.55, ez, 0.32, wallH - 1.1, 0.26, ANATOLIA_TIMBER);
      }
    }
    b.box(0, roofBase + 0.24, 0, bayW + 0.76, 0.46, bayD + 0.72, ANATOLIA_TIMBER);
    b.box(0, roofBase + 0.56, 0, bayW + 0.46, 0.22, bayD + 0.44, ANATOLIA_TILE);
  } else {
    b.soft(0, roofBase + 0.24, 0, bayW + 0.42, 0.48, bayD + 0.44, WASH_BLUE);
    b.box(0, roofBase + 0.52, 0, bayW + 0.16, 0.12, bayD + 0.18, PALETTE.plasterLight);
  }
  if (lv >= 4) {
    b.brand(0, roofBase + 0.24, halfD + 0.25, bayW + 0.44, 0.14, 0.05);
    b.soft(-0.9, roofBase + 0.84, -0.6, 2.2, 0.56, 2.0, PALETTE.concreteLight);
    b.hvacUnit(1.15, roofBase + 0.58, -0.7, { w: 1.0, h: 0.52, d: 0.85 });
  }
  if (lv >= 6) {
    b.soft(0, GROUND_Y + wallH - 0.35, -halfD + 0.55, bayW - 0.6, 0.48, 0.65, PALETTE.anthracite);
    for (const s of [-1, 1]) {
      b.cyl(s * 0.95, GROUND_Y + wallH - 0.62, -halfD + 0.55, 0.26, 0.22, 0.22, WASH_LIGHT, 8);
    }
  }

  // 4. Interior subtle ceiling downlights
  b.lightFixture(0, roofBase - 0.04, halfD - 0.5, "downlight", { w: 2.2 });
  if (lv >= 4) {
    b.lightFixture(0, roofBase - 0.04, -halfD + 0.5, "downlight", { w: 2.2 });
  }

  // 5. Sub-upgrade visible equipment (mounted cleanly inside parcel width <= 6 m)
  if (wax > 0) {
    const tx = halfW + 0.16;
    for (let i = 0; i < Math.min(3, wax); i++) {
      b.cyl(tx, GROUND_Y + 0.68, -0.8 + i * 0.58, 0.18, 0.18, 1.24, i % 2 ? WAX_AMBER : WASH_LIGHT, 8);
    }
    b.box(tx, GROUND_Y + 1.34, -0.2, 0.44, 0.08, 1.75, PALETTE.anthracite);
  }
  if (interior > 0) {
    const vx = -halfW + 0.35;
    const vz = halfD + 0.72;
    b.soft(vx, GROUND_Y + 0.68, vz, 0.56, 1.28, 0.52, PALETTE.anthracite);
    b.box(vx, GROUND_Y + 0.92, vz + 0.28, 0.36, 0.28, 0.04, WASH_LIGHT);
    if (interior >= 2) {
      b.cyl(vx + 0.34, GROUND_Y + 0.55, vz, 0.04, 0.04, 1.1, PALETTE.steel, 6);
    }
  }

  // Entry bay guidance sign
  const signZ =
    portalStyle === "urban"
      ? halfD + 0.36
      : portalStyle === "anatolia"
        ? halfD + 0.38
        : halfD + 0.26;
  b.signBoard({
    text: lv >= 6 ? "PRO OTO YIKAMA" : lv >= 3 ? "OTOMATİK YIKAMA" : "OTO YIKAMA",
    variant: portalStyle === "aegean" ? "light" : "dark",
    x: 0,
    y: roofBase + 0.24,
    z: signZ,
    w: Math.min(4.4, bayW - 0.4),
    h: 0.42,
    fontSize: 44,
  });

  bayFacade(b, lv, bayW, bayD, roofBase, true);
  return {
    meta: {
      roofY: roofBase + 0.58,
      height: roofBase + (lv >= 7 ? 1.35 : lv >= 4 ? 1.15 : 0.65),
      starY: lv >= 7 ? roofBase + 1.52 : roofBase + 0.82,
      starZ: signZ + 0.02,
      bayD,
      wallH,
    },
  };
}

export function createCarWash(originX = -10, originZ = -18, options = {}) {
  const pool = options.pool ?? getSharedPool();
  let subUpgrades = {
    carwash_wax: Number(options.carwash_wax || 0),
    carwash_underbody: Number(options.carwash_underbody || 0),
    carwash_interior: Number(options.carwash_interior || 0),
  };

  const tiers = Array.from({ length: 8 }, () => (b, ctx) =>
    buildCarWashTier(b, ctx, () => subUpgrades),
  );

  const controller = createBuilding({
    id: "carWash",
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
    pool,
  });

  // ---- Lightweight Reusable Gantry + Spinning Brushes + Foam (zero per-frame alloc) ----
  const gantry = new T.Group();
  gantry.name = "carWash_gantry";

  const gantryFrameMat = pool.material(
    "carWash:frame",
    () =>
      new T.MeshStandardMaterial({
        color: PALETTE.anthracite,
        emissiveIntensity: 0,
        roughness: 0.65,
      }),
  );
  const brushMat = pool.material(
    "carWash:brush",
    () =>
      new T.MeshStandardMaterial({
        color: WASH_LIGHT,
        emissiveIntensity: 0,
        roughness: 0.85,
      }),
  );
  const brushAccentMat = pool.material(
    "carWash:brushAccent",
    () =>
      new T.MeshStandardMaterial({
        color: WASH_BLUE,
        emissiveIntensity: 0,
        roughness: 0.8,
      }),
  );
  const foamMat = pool.material(
    "carWash:foam",
    () =>
      new T.MeshStandardMaterial({
        color: FOAM_WHITE,
        emissiveIntensity: 0,
        roughness: 0.9,
        transparent: true,
        opacity: 0.85,
      }),
  );
  const sprayMat = pool.material(
    "carWash:spray",
    () =>
      new T.MeshBasicMaterial({
        color: 0xcbe8f4,
        transparent: true,
        opacity: 0.32,
        depthWrite: false,
        side: T.DoubleSide,
      }),
  );

  const unitBox = pool.unitBox();
  const unitCyl = pool.unitCylinder(10);
  const unitBush = pool.unitBush();
  const unitPlane = pool.unitPlane();

  // Gantry arch beam + side legs
  for (const s of [-1, 1]) {
    const leg = new T.Mesh(unitBox, gantryFrameMat);
    leg.scale.set(0.18, 2.95, 0.24);
    leg.position.set(s * 1.85, GROUND_Y + 1.5, 0);
    gantry.add(leg);
  }
  const crossBeam = new T.Mesh(unitBox, gantryFrameMat);
  crossBeam.scale.set(3.9, 0.24, 0.28);
  crossBeam.position.set(0, GROUND_Y + 2.95, 0);
  gantry.add(crossBeam);

  // Two vertical spinning side brushes
  const sideBrushes = [-1, 1].map((s) => {
    const holder = new T.Group();
    holder.position.set(s * 1.38, GROUND_Y + 1.4, 0);
    for (let i = 0; i < 4; i++) {
      const seg = new T.Mesh(unitCyl, i % 2 ? brushMat : brushAccentMat);
      seg.scale.set(0.76, 0.46, 0.76);
      seg.position.y = -0.78 + i * 0.52;
      holder.add(seg);
    }
    gantry.add(holder);
    return holder;
  });

  // One horizontal overhead roller brush
  const topBrush = new T.Group();
  topBrush.position.set(0, GROUND_Y + 2.42, 0);
  const topCyl = new T.Mesh(unitCyl, brushMat);
  topCyl.scale.set(0.68, 2.3, 0.68);
  topCyl.rotation.z = Math.PI / 2;
  topBrush.add(topCyl);
  gantry.add(topBrush);

  // Foam puffs (STRICTLY hidden when no car is being washed!)
  const foamGroup = new T.Group();
  foamGroup.visible = false;
  const foamPuffs = [];
  for (let i = 0; i < 8; i++) {
    const puff = new T.Mesh(unitBush, foamMat);
    const a = (i / 8) * Math.PI * 2;
    puff.scale.setScalar(0.32 + (i % 2) * 0.1);
    puff.position.set(Math.cos(a) * 0.95, GROUND_Y + 0.9 + (i % 3) * 0.45, Math.sin(a) * 0.55);
    foamGroup.add(puff);
    foamPuffs.push({ mesh: puff, baseY: puff.position.y, phase: i * 0.9 });
  }
  gantry.add(foamGroup);

  // Subtle low-cost water mist curtains (STRICTLY hidden when idle or reduced motion!)
  const sprayGroup = new T.Group();
  sprayGroup.name = "carWash_spray";
  sprayGroup.visible = false;
  const sprayCurtains = [];
  for (let i = 0; i < 4; i++) {
    const s = i < 2 ? -1 : 1;
    const sheet = new T.Mesh(unitPlane, sprayMat);
    sheet.scale.set(0.75, 1.55, 1);
    sheet.position.set(s * 1.15, GROUND_Y + 1.15, (i % 2 === 0 ? -0.28 : 0.28));
    sheet.rotation.y = s * (Math.PI / 2 - 0.18);
    sprayGroup.add(sheet);
    sprayCurtains.push({ mesh: sheet, baseY: sheet.position.y, phase: i * 1.3 });
  }
  gantry.add(sprayGroup);
  controller.group.add(gantry);

  let spinAngle = 0;
  let washActive = false;
  let subSig = JSON.stringify(subUpgrades);

  return {
    ...controller,
    isWashing: () => washActive,
    isSprayVisible: () => sprayGroup.visible,
    getGantryState: () => ({
      z: gantry.position.z,
      spinAngle,
      foamVisible: foamGroup.visible,
    }),
    setUpgrades(next = {}) {
      const merged = {
        carwash_wax: Number(next.carwash_wax || 0),
        carwash_underbody: Number(next.carwash_underbody || 0),
        carwash_interior: Number(next.carwash_interior || 0),
      };
      const sig = JSON.stringify(merged);
      if (sig === subSig) return false;
      subUpgrades = merged;
      subSig = sig;
      controller.refresh();
      return true;
    },
    updateWash(dt, active, progress = 0, reduced = false) {
      washActive = Boolean(active);
      if (!washActive) {
        // Strictly idle when no vehicle is inside: zero motion, zero foam, zero water spray.
        foamGroup.visible = false;
        sprayGroup.visible = false;
        gantry.position.z = 0;
        return false;
      }
      foamGroup.visible = !reduced;
      sprayGroup.visible = !reduced;
      if (reduced) return false;
      const step = Math.max(0, Math.min(0.25, dt || 0));
      spinAngle += step * 8.5;
      sideBrushes[0].rotation.y = spinAngle;
      sideBrushes[1].rotation.y = -spinAngle;
      topBrush.rotation.x = spinAngle * 1.1;
      // Smooth single pass back & forth over the parked vehicle.
      gantry.position.z = Math.sin(progress * Math.PI * 2) * 1.45;
      for (const p of foamPuffs) {
        p.mesh.position.y = p.baseY + Math.sin(spinAngle * 0.8 + p.phase) * 0.18;
      }
      for (const sp of sprayCurtains) {
        sp.mesh.position.y = sp.baseY + Math.sin(spinAngle * 1.4 + sp.phase) * 0.12;
      }
      return true;
    },
  };
}
