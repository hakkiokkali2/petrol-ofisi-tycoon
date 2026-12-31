import * as T from "three";
import {
  GROUND_Y,
  PALETTE,
  createBuilding,
  createPartBuilder,
  disposeObject,
  getSharedPool,
  normalizeQuality,
} from "./shared.js";
import {
  createVehicleAnimState,
  stepVehicleDynamics,
} from "../vehicleDynamics.js";

// ============================================================================
// Industrial Fuel Depot & Delivery Fleet Trucks (Built on models/shared.js)
// - Fits cleanly inside the 26 x 18 m depot parcel centered at (17, -26).
// - Keeps tanker (14, -21.3 => local -3.0, +4.7) & supply truck (22, -24.0 => local +5.0, +2.0) lanes open.
// - Clean Z-layer discipline: slab 0.065, markings 0.085 (zero Z-fighting).
// - Preserves trucks.fuel and trucks.supply visibility contract & 0.50 wheel radius.
// ============================================================================

const SAFETY_RED = 0xc23e33;
const PIPE_STEEL = 0x9aa6b0;
const SUPPLY_TEAL = 0x2d6e78;
const SAFETY_AMBER = 0xdba028;
const RUBBER_DARK = 0x20252a;

// Architectural family accents for Depot (9I.3-D)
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

// Shared single source of truth for depot-local logistics anchors (relative to depot center 17, -26).
// Rotating/moving depot.group automatically rotates/moves all child visuals & anchors cleanly.
export const DEPOT_LOGISTICS_ANCHORS = Object.freeze({
  tankerStopLocal: Object.freeze([-3.0, 4.7]),
  tankerValveLocal: Object.freeze([-2.25, 0.96, 5.86]),
  depotManifoldLocal: Object.freeze([-2.25, 0.36, 6.66]),
  supplyStopLocal: Object.freeze([5.0, 2.0]),
  supplyRearLocal: Object.freeze([8.85, 2.0]),
  dockStagingLocal: Object.freeze([7.2, -2.0]),
  stockRackLocal: Object.freeze([7.2, -3.5]),
});

function buildDepotTier(b, ctx, upgRef) {
  const u = upgRef();
  const tankCap = Number(u.tankCapacity || 0);
  const autoTanker = Number(u.autoTanker || 0);
  const megaReserve = Boolean(u.megaReserve);

  const doorStyle = b.partStyle("doorFrame");
  const bandStyle = b.partStyle("loadingBand");

  // 1. Concrete industrial apron (y top = 0.065)
  b.box(0, GROUND_Y + 0.0125, 0, 23.6, 0.025, 13.8, PALETTE.concrete);

  // Clean bay lane markings aligned with true truck lanes (supply dz=+2.0, tanker dz=+4.7) at y = 0.085
  for (const lz of [0.55, 3.35, 6.05]) {
    for (let j = 0; j < 6; j++) {
      b.box(-8.5 + j * 3.4, 0.085, lz, 2.0, 0.01, 0.14, PALETTE.plasterLight);
    }
  }
  b.box(-6.6, 0.085, 4.7, 0.16, 0.01, 2.2, SAFETY_AMBER);

  // Underground fuel transfer fill pit & coupling box on south apron edge (clear of both truck lanes!)
  b.box(-2.25, GROUND_Y + 0.04, 6.66, 1.95, 0.08, 0.72, PALETTE.concreteDark);
  b.soft(-2.25, GROUND_Y + 0.19, 6.72, 1.56, 0.28, 0.44, PALETTE.anthracite);
  b.cyl(-2.72, GROUND_Y + 0.34, 6.66, 0.1, 0.1, 0.06, 0x3b8c5a, 8);
  b.cyl(-2.25, GROUND_Y + 0.34, 6.66, 0.12, 0.12, 0.08, PIPE_STEEL, 8);
  b.cyl(-1.78, GROUND_Y + 0.34, 6.66, 0.1, 0.1, 0.06, 0x3f7ca8, 8);
  b.box(-2.25, 0.085, 6.26, 2.1, 0.01, 0.12, SAFETY_AMBER);

  // 2. Containment bund & vertical fuel storage tanks along north edge (local z = -4.2)
  const bundY = GROUND_Y + 0.16;
  const bundEdge =
    bandStyle === "aegean"
      ? AEGEAN_STONE
      : bandStyle === "urban"
        ? URBAN_DARK
        : bandStyle === "anatolia"
          ? ANATOLIA_BRICK
          : PALETTE.concreteDark;
  b.box(-4.2, GROUND_Y + 0.08, -4.4, 13.2, 0.16, 4.2, bundEdge);
  b.box(-4.2, bundY + 0.01, -4.4, 12.6, 0.04, 3.6, PALETTE.concrete);

  // Two primary storage tanks + level-scaled vertical height & family band rings
  const tankH = 3.2 + Math.min(4, Math.floor(tankCap / 2)) * 0.35;
  const tankAccent =
    bandStyle === "aegean"
      ? AEGEAN_TURQ
      : bandStyle === "urban"
        ? URBAN_DARK
        : bandStyle === "anatolia"
          ? ANATOLIA_TILE
          : null;
  for (const tx of [-9.0, -5.8]) {
    b.cyl(tx, bundY + tankH / 2, -4.4, 1.32, 1.32, tankH, PALETTE.plasterLight, 14);
    b.brand(tx, bundY + tankH * 0.62, -4.4, 2.7, 0.36, 2.7);
    if (tankAccent !== null) {
      b.cyl(tx, bundY + tankH * 0.84, -4.4, 1.36, 1.36, 0.22, tankAccent, 14);
    }
    b.cyl(tx, bundY + tankH + 0.12, -4.4, 1.24, 1.32, 0.24, PALETTE.steel, 14);
    b.cyl(tx, bundY + 1.0, -2.95, 0.09, 0.09, 2.0, PIPE_STEEL, 8);
    b.cyl(tx, bundY + 1.25, -2.85, 0.14, 0.14, 0.08, SAFETY_RED, 8, Math.PI / 2, 0, 0);
  }

  if(tankCap >= 4){
    const deck = bundY+tankH+0.3;
    b.box(-7.4,deck,-4.4,4.65,0.12,0.86,PIPE_STEEL);
    if(tankCap>=6) for(const z of [-4.8,-4])
      b.railing(-9.65,z,-5.15,z,deck+0.06,{h:0.68,color:PALETTE.warmBrass});
  }
  if (megaReserve) {
    for (let j = 0; j < 3; j++) {
      const mx = -2.2 + j * 2.75;
      b.cyl(mx, bundY + 1.8, -4.4, 1.18, 1.18, 3.6, PALETTE.concreteLight, 14);
      b.cyl(mx, bundY + 2.5, -4.4, 1.22, 1.22, 0.32, tankAccent ?? PALETTE.anthracite, 14);
      b.cyl(mx, bundY + 3.7, -4.4, 1.1, 1.18, 0.2, PALETTE.steel, 14);
    }
  }

  b.cyl(-4.5, bundY + 2.35, -3.15, 0.1, 0.1, 11.4, PIPE_STEEL, 8, 0, 0, Math.PI / 2);

  // 3. Tanker unloading manifold cabinet & safety bollards
  const cabBody =
    bandStyle === "aegean"
      ? AEGEAN_STONE
      : bandStyle === "urban"
        ? URBAN_DARK
        : bandStyle === "anatolia"
          ? ANATOLIA_TIMBER
          : PALETTE.anthracite;
  b.soft(-3.0, GROUND_Y + 0.72, -1.65, 2.4, 1.35, 0.72, cabBody);
  if (bandStyle === "aegean") {
    b.box(-3.0, GROUND_Y + 1.44, -1.65, 2.52, 0.1, 0.82, AEGEAN_WOOD);
  } else if (bandStyle === "urban") {
    b.box(-3.0, GROUND_Y + 1.42, -1.65, 2.52, 0.06, 0.8, URBAN_METAL);
  } else if (bandStyle === "anatolia") {
    b.box(-3.0, GROUND_Y + 1.45, -1.65, 2.6, 0.12, 0.86, ANATOLIA_TILE);
  }
  b.box(-3.0, GROUND_Y + 0.92, -1.27, 1.85, 0.52, 0.05, PALETTE.plasterLight);
  b.fixture(-3.0, GROUND_Y + 1.22, -1.27, 0.95, 0.08, 0.04);
  for (const bx of [-4.5, -1.5, 4.5]) {
    b.cyl(bx, GROUND_Y + 0.44, -1.65, 0.08, 0.085, 0.78, PALETTE.warmBrass, 8);
  }

  // 4. Supply unloading dock, roll-up loading door, platform & steel stock racks on east side
  // Strictly inside existing east dock obstacle footprint (x in [4.5..9.9], z in [-6.05..-1.35])!
  const dockWall =
    doorStyle === "aegean"
      ? AEGEAN_WALL
      : doorStyle === "urban"
        ? URBAN_WALL
        : doorStyle === "anatolia"
          ? ANATOLIA_WALL
          : PALETTE.concreteLight;
  b.soft(7.2, GROUND_Y + 0.92, -4.4, 5.2, 1.78, 3.2, dockWall);
  if (doorStyle === "aegean") {
    b.box(7.2, GROUND_Y + 0.34, -4.4, 5.28, 0.62, 3.28, AEGEAN_STONE);
  } else if (doorStyle === "urban") {
    b.box(7.2, GROUND_Y + 0.32, -4.4, 5.26, 0.58, 3.26, URBAN_DARK);
  } else if (doorStyle === "anatolia") {
    b.box(7.2, GROUND_Y + 0.38, -4.4, 5.3, 0.72, 3.3, ANATOLIA_BRICK);
    b.box(7.2, GROUND_Y + 0.76, -4.4, 5.36, 0.09, 3.36, ANATOLIA_STONE);
  }

  // Roll-up supply loading door & architectural door surround on south face (z = -2.79)
  const frameCol =
    doorStyle === "aegean"
      ? AEGEAN_WOOD
      : doorStyle === "urban"
        ? URBAN_DARK
        : doorStyle === "anatolia"
          ? ANATOLIA_TIMBER
          : PALETTE.anthracite;
  b.box(7.2, GROUND_Y + 1.02, -2.79, 2.58, 1.44, 0.08, frameCol);
  if (doorStyle === "aegean") {
    for (const sx of [-1.36, 1.36]) {
      b.box(7.2 + sx, GROUND_Y + 1.04, -2.77, 0.18, 1.56, 0.14, AEGEAN_WOOD);
    }
    b.box(7.2, GROUND_Y + 1.82, -2.76, 2.94, 0.14, 0.16, AEGEAN_CANVAS);
  } else if (doorStyle === "urban") {
    for (const sx of [-1.35, 1.35]) {
      b.box(7.2 + sx, GROUND_Y + 1.04, -2.77, 0.12, 1.54, 0.14, URBAN_METAL);
    }
    b.box(7.2, GROUND_Y + 1.8, -2.76, 2.86, 0.1, 0.16, URBAN_METAL);
  } else if (doorStyle === "anatolia") {
    for (const sx of [-1.38, 1.38]) {
      b.box(7.2 + sx, GROUND_Y + 1.04, -2.76, 0.24, 1.58, 0.18, ANATOLIA_TIMBER);
    }
    b.box(7.2, GROUND_Y + 1.84, -2.75, 3.04, 0.18, 0.2, ANATOLIA_STONE);
  }
  b.box(7.2, GROUND_Y + 1.02, -2.76, 2.34, 1.28, 0.06, PALETTE.slate);
  for (let slat = 0; slat < 4; slat++) {
    b.box(7.2, GROUND_Y + 0.56 + slat * 0.28, -2.73, 2.28, 0.03, 0.02, PALETTE.steel);
  }
  for (const bx of [5.72, 8.68]) {
    b.box(bx, GROUND_Y + 0.54, -2.74, 0.16, 0.36, 0.14, RUBBER_DARK);
  }
  b.box(7.2, GROUND_Y + 0.11, -2.4, 4.9, 0.22, 0.78, PALETTE.concreteDark);
  b.box(7.2, 0.085, -1.94, 5.0, 0.01, 0.12, SAFETY_AMBER);

  // Industrial metal shelving frames flanking the dock platform (anchors untouched!)
  for (const rx of [5.25, 9.15]) {
    for (const dx of [-0.46, 0.46]) {
      for (const dz of [-0.3, 0.3]) {
        b.box(rx + dx, GROUND_Y + 1.02, -2.4 + dz, 0.06, 1.62, 0.06, PALETTE.anthracite);
      }
    }
    b.box(rx, GROUND_Y + 0.96, -2.4, 0.98, 0.05, 0.66, PALETTE.steel);
    b.box(rx, GROUND_Y + 1.62, -2.4, 0.98, 0.05, 0.66, PALETTE.steel);
  }

  // Dock loading canopy & columns (doorFrame + loadingBand accents)
  const canopyCol =
    doorStyle === "aegean"
      ? AEGEAN_CANVAS
      : doorStyle === "urban"
        ? URBAN_DARK
        : doorStyle === "anatolia"
          ? ANATOLIA_TIMBER
          : PALETTE.anthracite;
  b.canopy(7.2, GROUND_Y + 2.42, -2.8, 5.4, 1.65, {
    thickness: doorStyle === "urban" ? 0.14 : 0.18,
    color: canopyCol,
    woodSoffit: doorStyle === "aegean" || doorStyle === "anatolia",
    underLight: true,
  });
  if (bandStyle === "aegean") {
    b.box(7.2, GROUND_Y + 2.41, -1.14, 5.44, 0.1, 0.06, AEGEAN_TURQ);
  } else if (bandStyle === "urban") {
    b.box(7.2, GROUND_Y + 2.46, -1.14, 5.48, 0.06, 0.06, URBAN_METAL);
  } else if (bandStyle === "anatolia") {
    b.box(7.2, GROUND_Y + 2.54, -1.98, 5.56, 0.1, 1.72, ANATOLIA_TILE);
  }
  for (const sx of [4.8, 9.6]) {
    if (doorStyle === "aegean") {
      b.box(sx, GROUND_Y + 0.34, -1.35, 0.24, 0.6, 0.24, AEGEAN_STONE);
      b.column(sx, GROUND_Y + 0.64, -1.35, 1.74, 0.1, { color: AEGEAN_WOOD });
    } else if (doorStyle === "anatolia") {
      b.box(sx, GROUND_Y + 0.4, -1.35, 0.3, 0.72, 0.3, ANATOLIA_BRICK);
      b.column(sx, GROUND_Y + 0.76, -1.35, 1.62, 0.11, { color: ANATOLIA_TIMBER, square: true });
    } else {
      b.column(sx, GROUND_Y + 0.04, -1.35, 2.35, 0.1, {
        color: doorStyle === "urban" ? URBAN_DARK : PALETTE.anthracite,
        square: doorStyle === "urban",
      });
    }
  }
  if (autoTanker > 0) {
    b.cyl(1.4, GROUND_Y + 1.6, -1.7, 0.07, 0.09, 3.2, PALETTE.anthracite, 8);
    b.box(1.4, GROUND_Y + 2.95, -1.7, 0.6, 0.42, 0.18, PALETTE.warmBrass);
    b.fixture(1.4, GROUND_Y + 3.24, -1.7, 0.2, 0.12, 0.2);
  }

  // Compact safety sign with family frame
  const signFrameCol =
    bandStyle === "aegean"
      ? AEGEAN_CANVAS
      : bandStyle === "urban"
        ? URBAN_DARK
        : bandStyle === "anatolia"
          ? ANATOLIA_TIMBER
          : PALETTE.anthracite;
  b.soft(7.2, GROUND_Y + 2.75, -2.65, 3.8, 0.56, 0.24, signFrameCol);
  if (bandStyle === "aegean") {
    b.box(7.2, GROUND_Y + 3.06, -2.63, 3.92, 0.08, 0.28, AEGEAN_WOOD);
  } else if (bandStyle === "urban") {
    b.box(7.2, GROUND_Y + 3.05, -2.63, 3.88, 0.05, 0.26, URBAN_METAL);
  } else if (bandStyle === "anatolia") {
    b.box(7.2, GROUND_Y + 3.08, -2.63, 4.02, 0.1, 0.3, ANATOLIA_TILE);
  }
  b.signBoard({
    text: "YAKIT DEPOSU & LOJİSTİK",
    variant: bandStyle === "aegean" ? "light" : "dark",
    x: 7.2,
    y: GROUND_Y + 2.75,
    z: -2.52,
    w: 3.6,
    h: 0.46,
    fontSize: 34,
  });

  return {
    meta: {
      roofY: bundY + tankH + 0.3,
      height: bundY + tankH + 0.5,
    },
  };
}

// Shared single source of truth for depot delivery truck wheel geometry & roll math.
export const DEPOT_WHEEL_RADIUS = 0.5;

// Builds a clean low-poly Fuel Tanker or Supply Truck mesh group (reused on routes)
// with dynamic rolling wheels (3 axles), steerable front axle, subtle body suspension,
// and conditional brake/turn-signal lights (shared AssetPool geometries, zero per-frame alloc).
function createDeliveryVehicle(isTanker, pool) {
  const b = createPartBuilder("high");
  const accent = isTanker ? SAFETY_RED : SUPPLY_TEAL;

  // Chassis & cab (body group receives subtle heavy-truck weight transfer pitch/roll)
  b.box(0, 0.68, 0, 2.32, 0.42, 7.1, PALETTE.anthracite);
  b.soft(0, 1.72, 2.48, 2.36, 2.1, 2.02, accent);
  b.box(0, 2.1, 2.66, 2.38, 0.78, 1.75, PALETTE.glassDay);
  b.box(0, 1.12, 3.52, 1.24, 0.36, 0.08, PALETTE.anthracite);
  for (const s of [-1, 1]) {
    b.box(s * 0.88, 1.12, 3.53, 0.36, 0.22, 0.08, PALETTE.plasterLight);
    // Rear idle tail lights
    b.box(s * 0.82, 0.86, -3.54, 0.36, 0.18, 0.06, 0xb82e24);
  }

  if (isTanker) {
    // Cylindrical brushed steel fuel tank with safety bands, metal straps, top manholes & rear service bay
    b.cyl(0, 2.02, -1.14, 1.16, 1.16, 4.64, PALETTE.concreteLight, 14, Math.PI / 2, 0, 0);
    for (const tz of [-2.45, 0.12]) {
      b.cyl(0, 2.02, tz, 1.2, 1.2, 0.34, SAFETY_RED, 14, Math.PI / 2, 0, 0);
    }
    // Brushed steel structural tension straps around the tank shell
    for (const sz of [-3.1, -1.7, -0.5, 0.85]) {
      b.cyl(0, 2.02, sz, 1.185, 1.185, 0.08, PALETTE.steel, 14, Math.PI / 2, 0, 0);
    }
    // Top catwalk, safety rail & 3 dome hatches
    b.box(0, 3.22, -1.14, 0.56, 0.08, 3.8, PALETTE.steel);
    for (const hz of [-2.3, -1.14, 0.05]) {
      b.cyl(0, 3.29, hz, 0.22, 0.24, 0.12, PALETTE.anthracite, 10);
    }
    b.box(0.32, 3.38, -1.14, 0.04, 0.04, 3.6, PALETTE.aluminum);
    for (const pz of [-2.85, -1.14, 0.55]) {
      b.box(0.32, 3.29, pz, 0.04, 0.2, 0.04, PALETTE.aluminum);
    }
    // Rear service cabinet & compact rear access ladder
    b.box(0, 1.32, -3.44, 1.52, 0.72, 0.26, PALETTE.anthracite);
    b.box(0, 1.36, -3.57, 1.18, 0.44, 0.05, PALETTE.slate);
    for (const lx of [-0.26, 0.26]) {
      b.box(lx, 2.38, -3.53, 0.05, 1.65, 0.05, PALETTE.aluminum);
    }
    for (let rung = 0; rung < 5; rung++) {
      b.box(0, 1.72 + rung * 0.34, -3.53, 0.54, 0.04, 0.04, PALETTE.aluminum);
    }
    // Left-side (+X => south-facing at depot stop) valve manifold box & side hose storage tube
    b.box(1.06, 0.96, -0.75, 0.28, 0.44, 0.92, PALETTE.anthracite);
    b.cyl(1.19, 0.96, -0.75, 0.09, 0.09, 0.12, PALETTE.warmBrass, 8, 0, 0, Math.PI / 2);
    b.cyl(1.19, 0.96, -0.5, 0.07, 0.07, 0.1, SAFETY_RED, 8, 0, 0, Math.PI / 2);
    b.cyl(1.19, 0.88, 0.55, 0.11, 0.11, 1.65, PALETTE.slate, 10, Math.PI / 2, 0, 0);
    // Subtle reflective safety strips & wheel fenders along all 3 axles
    for (const s of [-1, 1]) {
      b.box(s * 1.17, 0.98, -1.14, 0.04, 0.08, 4.35, SAFETY_AMBER);
      for (const fz of [-2.52, -1.2, 2.45]) {
        b.box(s * 1.09, 1.06, fz, 0.4, 0.08, 1.08, PALETTE.anthracite);
      }
    }
    b.box(0, 0.98, -3.58, 1.98, 0.08, 0.04, SAFETY_AMBER);
  } else {
    // Open-back logistics box truck cargo body (hollow interior floor/walls/roof in 1 merged solid mesh!)
    // Rear opening sits at local z = -3.43; two hinged rear doors close flush across it.
    const boxZ = -1.12;
    const boxLen = 4.62;
    const frontZ = boxZ + boxLen * 0.5; // +1.19
    const rearZ = boxZ - boxLen * 0.5; // -3.43
    // Cargo deck floor & sub-frame
    b.box(0, 0.94, boxZ, 2.28, 0.14, boxLen, PALETTE.woodDark);
    // Roof panel
    b.box(0, 3.04, boxZ, 2.3, 0.12, boxLen, PALETTE.plasterLight);
    // Front bulkhead
    b.box(0, 1.98, frontZ - 0.06, 2.3, 2.18, 0.12, PALETTE.plasterLight);
    // Left & right side walls + teal brand stripe + subtle reflective strips + fenders
    for (const s of [-1, 1]) {
      b.box(s * 1.1, 1.98, boxZ, 0.1, 2.18, boxLen, PALETTE.plasterLight);
      b.box(s * 1.16, 1.98, boxZ, 0.04, 0.52, 4.3, SUPPLY_TEAL);
      b.box(s * 1.16, 1.0, boxZ, 0.04, 0.08, 4.35, SAFETY_AMBER);
      // Rear corner frame posts & door hinges
      b.box(s * 1.11, 1.98, rearZ + 0.03, 0.12, 2.18, 0.08, PALETTE.steel);
      for (const hy of [1.34, 2.62]) {
        b.box(s * 1.14, hy, rearZ - 0.02, 0.07, 0.14, 0.07, PALETTE.anthracite);
      }
      for (const fz of [-2.52, -1.2, 2.45]) {
        b.box(s * 1.09, 1.06, fz, 0.4, 0.08, 1.08, PALETTE.anthracite);
      }
    }
    // Rear top header bar, loading step & rubber dock bumpers
    b.box(0, 3.04, rearZ + 0.03, 2.3, 0.14, 0.09, PALETTE.steel);
    b.box(0, 0.62, rearZ - 0.18, 2.08, 0.08, 0.28, PALETTE.steel);
    for (const s of [-1, 1]) {
      b.box(s * 0.96, 0.78, rearZ - 0.1, 0.16, 0.22, 0.14, PALETTE.anthracite);
    }
  }

  const grp = new T.Group();
  grp.name = isTanker ? "delivery_tanker" : "delivery_supply";
  const bodyGroup = new T.Group();
  bodyGroup.rotation.order = "YXZ";
  const bucket = b.buckets.solid;
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(bucket.position, 3));
  geo.setAttribute("normal", new T.Float32BufferAttribute(bucket.normal, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(bucket.color, 3));
  geo.setIndex(bucket.index);
  const mesh = new T.Mesh(geo, pool.sharedSolidMaterial());
  mesh.receiveShadow = true;
  bodyGroup.add(mesh);

  // Conditional brake & amber turn-signal bars on bodyGroup (shared pool materials, 0 alloc/frame)
  const unitBox = pool.unitBox();
  const unitCyl = pool.unitCylinder(12);
  const brakeMat = pool.material(
    "depotTruck:brake",
    () => new T.MeshBasicMaterial({ color: 0xff3b24 }),
  );
  const signalMat = pool.material(
    "depotTruck:signal",
    () => new T.MeshBasicMaterial({ color: 0xffaa1a }),
  );
  const tireMat = pool.material(
    "depotTruck:tire",
    () =>
      new T.MeshStandardMaterial({
        color: PALETTE.anthracite,
        roughness: 0.88,
      }),
  );
  const hubMat = pool.material(
    "depotTruck:hub",
    () =>
      new T.MeshStandardMaterial({
        color: PALETTE.aluminum,
        roughness: 0.45,
        metalness: 0.25,
      }),
  );

  const brakeBar = new T.Mesh(unitBox, brakeMat);
  brakeBar.scale.set(1.88, 0.16, 0.08);
  brakeBar.position.set(0, 0.86, -3.57);
  brakeBar.visible = false;
  bodyGroup.add(brakeBar);

  const sigLeft = new T.Group();
  const sigRight = new T.Group();
  for (const [sg, side] of [
    [sigLeft, 1],
    [sigRight, -1],
  ]) {
    for (const sz of [3.54, -3.56]) {
      const lamp = new T.Mesh(unitBox, signalMat);
      lamp.scale.set(0.2, 0.16, 0.09);
      lamp.position.set(side * 1.08, 0.94, sz);
      sg.add(lamp);
    }
    sg.visible = false;
    bodyGroup.add(sg);
  }
  grp.add(bodyGroup);

  // Supply truck hinged double rear doors + interior instanced cargo crates (0 draw calls when closed/hidden)
  let supplyCargoCtrl = null;
  if (!isTanker) {
    const buildDoorLeaf = (side) => {
      // side = +1 (left pivot at x=+1.06) or -1 (right pivot at x=-1.06); leaf spans inward toward x=0
      const db = createPartBuilder("high");
      const midX = -side * 0.525;
      db.box(midX, 0, 0, 1.04, 2.04, 0.06, PALETTE.plaster);
      db.box(midX, 0, -0.035, 1.02, 0.46, 0.02, SUPPLY_TEAL);
      // Vertical locking rod & latch handle near meeting seam
      const lockX = -side * 0.88;
      db.cyl(lockX, 0, -0.045, 0.022, 0.022, 1.88, PALETTE.steel, 6);
      db.box(lockX, -0.28, -0.065, 0.12, 0.06, 0.04, PALETTE.anthracite);
      const dbBucket = db.buckets.solid;
      const dGeo = new T.BufferGeometry();
      dGeo.setAttribute("position", new T.Float32BufferAttribute(dbBucket.position, 3));
      dGeo.setAttribute("normal", new T.Float32BufferAttribute(dbBucket.normal, 3));
      dGeo.setAttribute("color", new T.Float32BufferAttribute(dbBucket.color, 3));
      dGeo.setIndex(dbBucket.index);
      const dMesh = new T.Mesh(dGeo, pool.sharedSolidMaterial());
      dMesh.receiveShadow = true;
      const pivot = new T.Group();
      pivot.name = side > 0 ? "supply_door_left" : "supply_door_right";
      pivot.position.set(side * 1.06, 1.98, -3.44);
      pivot.add(dMesh);
      bodyGroup.add(pivot);
      return pivot;
    };

    const leftDoor = buildDoorLeaf(1);
    const rightDoor = buildDoorLeaf(-1);

    // Interior cargo pallets + up to 6 representative crates in 1 shared InstancedMesh
    const MAX_CARGO_INSTANCES = 8; // 2 pallets + 6 crates
    const cargoMat = pool.material(
      "depotTruck:cargo",
      () => new T.MeshStandardMaterial({ roughness: 0.84, metalness: 0.03 }),
    );
    const cargoMesh = new T.InstancedMesh(unitBox, cargoMat, MAX_CARGO_INSTANCES);
    cargoMesh.name = "supply_truck_cargo";
    cargoMesh.count = 0;
    cargoMesh.visible = false;
    cargoMesh.frustumCulled = false;
    bodyGroup.add(cargoMesh);

    const _cm = new T.Matrix4();
    const _cp = new T.Vector3();
    const _cq = new T.Quaternion();
    const _cs = new T.Vector3();
    const _cc = new T.Color();
    const CRATE_SLOTS = [
      [-0.46, 1.38, -2.55],
      [0.46, 1.38, -2.55],
      [-0.46, 1.38, -1.55],
      [0.46, 1.38, -1.55],
      [-0.46, 1.96, -2.25],
      [0.46, 1.96, -2.25],
    ];
    const CRATE_COLORS = {
      marketStock: 0xc99f6d, // kraft cardboard
      cafeStock: 0xa67c52, // warm coffee carton
      dinerStock: 0xb87654, // warm kitchen crate
    };
    const PALLET_COLOR = 0x936b43;

    let lastDoor = -1;
    let lastRemain = -1;
    let lastTypesSig = "";

    supplyCargoCtrl = {
      leftDoor,
      rightDoor,
      cargoMesh,
      getDoorAngle: () => Math.abs(leftDoor.rotation.y),
      getVisibleCrateCount: () =>
        cargoMesh.visible ? Math.max(0, cargoMesh.count - (cargoMesh.count >= 2 ? 2 : 0)) : 0,
      update(supplyVisual) {
        const active = Boolean(supplyVisual && supplyVisual.active);
        const doorOpen = active
          ? Math.max(0, Math.min(1, supplyVisual.doorOpen || 0))
          : 0;
        const remain = active
          ? Math.max(0, Math.min(6, supplyVisual.remainingCrates || 0))
          : 0;
        const types = supplyVisual?.crateTypes || [];
        const sig = types.join(",");

        if (
          Math.abs(doorOpen - lastDoor) < 0.004 &&
          remain === lastRemain &&
          sig === lastTypesSig
        ) {
          return false;
        }
        lastDoor = doorOpen;
        lastRemain = remain;
        lastTypesSig = sig;

        // Doors swing cleanly outward around rear corner hinges (strictly 0 when moving!)
        const angle = doorOpen * 2.15;
        leftDoor.rotation.y = angle;
        rightDoor.rotation.y = -angle;

        // Only draw interior crates while doors are open enough to see inside (0 draw calls in transit)
        if (doorOpen < 0.02 || remain <= 0) {
          cargoMesh.count = 0;
          cargoMesh.visible = false;
          return true;
        }

        let n = 0;
        // Two wooden pallets resting cleanly on cargo deck floor (y = 1.01 + 0.06)
        for (const pz of [-2.55, -1.55]) {
          _cp.set(0, 1.06, pz);
          _cs.set(1.78, 0.1, 0.88);
          _cm.compose(_cp, _cq, _cs);
          cargoMesh.setMatrixAt(n, _cm);
          cargoMesh.setColorAt(n, _cc.setHex(PALLET_COLOR));
          n++;
        }
        // Remaining representative crates decrease progressively during unload
        for (let i = 0; i < remain && i < CRATE_SLOTS.length; i++) {
          const [cx, cy, cz] = CRATE_SLOTS[i];
          const typeKey = types[i] || "marketStock";
          _cp.set(cx, cy, cz);
          _cs.set(0.68, 0.52, 0.68);
          _cm.compose(_cp, _cq, _cs);
          cargoMesh.setMatrixAt(n, _cm);
          cargoMesh.setColorAt(n, _cc.setHex(CRATE_COLORS[typeKey] ?? 0xc99f6d));
          n++;
        }
        cargoMesh.count = n;
        cargoMesh.visible = n > 0;
        cargoMesh.instanceMatrix.needsUpdate = true;
        if (cargoMesh.instanceColor) cargoMesh.instanceColor.needsUpdate = true;
        return true;
      },
    };
    grp.userData.supplyCargo = supplyCargoCtrl;
  }

  // 3 axles grounded cleanly at y = DEPOT_WHEEL_RADIUS (0.50 m): front steers & rolls, rear 2 roll
  const steerPivots = [];
  const spinWheels = [];
  const wheelDiam = DEPOT_WHEEL_RADIUS * 2;
  for (const wz of [-2.52, -1.2, 2.45]) {
    const isFront = wz > 0;
    for (const s of [-1, 1]) {
      const pivot = new T.Group();
      pivot.position.set(s * 1.08, DEPOT_WHEEL_RADIUS, wz);
      const wheelSpin = new T.Group();
      const tire = new T.Mesh(unitCyl, tireMat);
      tire.scale.set(wheelDiam, 0.36, wheelDiam);
      tire.rotation.z = Math.PI / 2;
      wheelSpin.add(tire);
      const hub = new T.Mesh(unitCyl, hubMat);
      hub.scale.set(wheelDiam * 0.52, 0.04, wheelDiam * 0.52);
      hub.rotation.z = Math.PI / 2;
      hub.position.x = s * 0.19;
      wheelSpin.add(hub);
      // Visible spoke bar so truck wheel rotation reads cleanly at close/mid camera
      const spoke = new T.Mesh(unitBox, tireMat);
      spoke.scale.set(0.03, wheelDiam * 0.44, 0.09);
      spoke.position.x = s * 0.215;
      wheelSpin.add(spoke);
      pivot.add(wheelSpin);
      grp.add(pivot);
      spinWheels.push(wheelSpin);
      if (isFront) steerPivots.push(pivot);
    }
  }

  const modelId = isTanker ? "tanker" : "supply_truck";
  const animState = createVehicleAnimState(grp.name, grp.name, modelId);
  // Per-truck persistent scratch objects (zero per-frame alloc, zero sharing across fuel/supply trucks).
  const stepParams = {
    modelId,
    x: 0,
    z: 0,
    yaw: 0,
    dt: 0,
    time: 0,
    reduced: false,
    journey: null,
    layoutRevision: 0,
    movingPhase: false,
    parkedState: "service",
    skipRoll: false,
    wheelbase: 4.3,
    wheelRadius: DEPOT_WHEEL_RADIUS,
  };
  const lightOut = {
    braking: false,
    signal: 0,
    blinkOn: false,
    reversing: false,
  };

  grp.userData.wheelRadius = DEPOT_WHEEL_RADIUS;
  grp.userData.updateDynamics = (
    dt,
    time,
    reduced,
    layoutRevision,
    movingPhase,
    journey,
    skipRoll = false,
  ) => {
    stepParams.x = grp.position.x;
    stepParams.z = grp.position.z;
    stepParams.yaw = grp.rotation.y;
    stepParams.dt = dt;
    stepParams.time = time;
    stepParams.reduced = reduced;
    stepParams.journey = journey;
    stepParams.layoutRevision = layoutRevision;
    stepParams.movingPhase = movingPhase;
    stepParams.parkedState = movingPhase ? "driving" : "service";
    stepParams.skipRoll = skipRoll;

    const lights = stepVehicleDynamics(animState, stepParams, lightOut);
    for (let i = 0; i < spinWheels.length; i++) {
      spinWheels[i].rotation.x = reduced ? 0 : animState.roll;
    }
    for (let i = 0; i < steerPivots.length; i++) {
      steerPivots[i].rotation.y = reduced ? 0 : animState.steer;
    }
    bodyGroup.position.y = reduced ? 0 : animState.heave;
    bodyGroup.rotation.set(
      reduced ? 0 : animState.pitch,
      0,
      reduced ? 0 : animState.rollTilt,
      "YXZ",
    );
    brakeBar.visible = lights.braking;
    sigLeft.visible = !reduced && lights.blinkOn && lights.signal > 0;
    sigRight.visible = !reduced && lights.blinkOn && lights.signal < 0;
  };
  grp.userData.animState = animState;

  grp.visible = false;
  return grp;
}

// Reusable zero-allocation catenary fuel transfer hose mounted on depot.group
// (moves/rotates automatically with depot layout edits and move.visualPoses).
const HOSE_MAX_SEGMENTS = 10;
const _hA = new T.Vector3();
const _hB = new T.Vector3();
const _hP0 = new T.Vector3();
const _hP1 = new T.Vector3();
const _hMid = new T.Vector3();
const _hDir = new T.Vector3();
const _hUp = new T.Vector3(0, 1, 0);
const _hQuat = new T.Quaternion();
const _hScale = new T.Vector3();
const _hMat = new T.Matrix4();

function createDepotFuelHose(parentGroup, pool) {
  const mat = new T.MeshStandardMaterial({
    color: RUBBER_DARK,
    roughness: 0.92,
    metalness: 0.05,
  });
  const mesh = new T.InstancedMesh(pool.unitCylinder(8), mat, HOSE_MAX_SEGMENTS);
  mesh.name = "depot_fuel_hose";
  mesh.count = 0;
  mesh.visible = false;
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  parentGroup.add(mesh);

  const [vx, vy, vz] = DEPOT_LOGISTICS_ANCHORS.tankerValveLocal;
  const [mx, my, mz] = DEPOT_LOGISTICS_ANCHORS.depotManifoldLocal;
  let lastVisible = false;
  let lastAttach = -1;
  let lastSegs = 0;
  let lastPulseKey = 0;

  function samplePoint(out, t, attach, sag, pulse) {
    const u = t * attach;
    const x = vx + (mx - vx) * u;
    const z = vz + (mz - vz) * u;
    const linY = vy + (my - vy) * u;
    // Natural catenary sag, clamped strictly above ground (y >= 0.16) so hose never clips concrete.
    const arch = 4 * t * (1 - t);
    const y = Math.max(0.16, linY - sag * arch + pulse * arch);
    out.set(x, y, z);
    return out;
  }

  function update(fuelVisual, reduced = false, quality = "high", time = 0) {
    const active = Boolean(
      fuelVisual &&
        fuelVisual.active &&
        fuelVisual.hoseVisible &&
        fuelVisual.hoseAttach > 0.02,
    );
    if (!active) {
      if (!lastVisible) return false;
      lastVisible = false;
      lastAttach = -1;
      mesh.count = 0;
      mesh.visible = false;
      return true;
    }

    const q = normalizeQuality(quality);
    const segs = q === "low" ? 6 : HOSE_MAX_SEGMENTS;
    const attach = Math.max(0.02, Math.min(1, fuelVisual.hoseAttach));
    const pulsing = Boolean(fuelVisual.transferring) && !reduced && q !== "low";
    const pulse = pulsing ? Math.sin(time * 8.5) * 0.008 : 0;
    const pulseKey = pulsing ? Math.round(time * 18) : 0;

    if (
      lastVisible &&
      segs === lastSegs &&
      Math.abs(attach - lastAttach) < 0.004 &&
      pulseKey === lastPulseKey
    ) {
      return false;
    }

    lastVisible = true;
    lastAttach = attach;
    lastSegs = segs;
    lastPulseKey = pulseKey;

    const sag = 0.24 * attach;
    const radius = 0.075;
    _hA.set(vx, vy, vz);
    _hB.set(mx, my, mz);

    for (let i = 0; i < segs; i++) {
      const t0 = i / segs;
      const t1 = (i + 1) / segs;
      samplePoint(_hP0, t0, attach, sag, pulse);
      samplePoint(_hP1, t1, attach, sag, pulse);
      _hMid.copy(_hP0).add(_hP1).multiplyScalar(0.5);
      _hDir.copy(_hP1).sub(_hP0);
      const len = Math.max(0.01, _hDir.length());
      _hDir.divideScalar(len);
      _hQuat.setFromUnitVectors(_hUp, _hDir);
      // Slight overlap (+14%) hides cylinder joints cleanly along the curve.
      _hScale.set(radius * 2, len * 1.14, radius * 2);
      _hMat.compose(_hMid, _hQuat, _hScale);
      mesh.setMatrixAt(i, _hMat);
    }
    mesh.count = segs;
    mesh.visible = true;
    mesh.instanceMatrix.needsUpdate = true;
    return true;
  }

  return {
    mesh,
    update,
    isVisible: () => mesh.visible && mesh.count > 0,
    segmentCount: () => mesh.count,
    dispose() {
      parentGroup.remove(mesh);
      mat.dispose();
    },
  };
}

// Computes 4-tier visual product stock fullness strictly from real supply stocks
// (never mixes fuel tank levels with product depot shelves).
// Tier 0: 0-20% (almost empty) | Tier 1: 21-45% (low) | Tier 2: 46-75% (normal) | Tier 3: 76-100% (full).
export function computeDepotStockTier(state) {
  const sup = state?.supplies;
  if (!sup) {
    return { tier: 3, ratio: 1, percent: 100, activeKeys: ["marketStock"] };
  }
  const activeKeys = [];
  if ((state.facilities?.market ?? 0) >= 1) activeKeys.push("marketStock");
  if ((state.facilities?.highwayCafe ?? 0) >= 1) activeKeys.push("cafeStock");
  if (state.eastWingUnlocked && (state.hospitality?.diner ?? 0) >= 1) {
    activeKeys.push("dinerStock");
  }
  const keys = activeKeys.length > 0 ? activeKeys : ["marketStock"];
  let sum = 0;
  for (let i = 0; i < keys.length; i++) {
    const val = Number(sup[keys[i]]);
    sum += Number.isFinite(val) ? Math.max(0, Math.min(100, val)) : 100;
  }
  const percent = sum / keys.length;
  const tier = percent <= 20 ? 0 : percent <= 45 ? 1 : percent <= 75 ? 2 : 3;
  return {
    tier,
    ratio: percent / 100,
    percent,
    activeKeys: keys,
  };
}

// Single shared InstancedMesh mounted on depot.group for both:
// - 4-tier persistent depot shelf & pallet stock visuals (rebuilt ONLY on tier/ownership change), and
// - temporary dock staging crates unloaded during an active 9E.2 supply delivery (cleared on departure).
const MAX_DEPOT_STOCK_INSTANCES = 26;
const _stM = new T.Matrix4();
const _stP = new T.Vector3();
const _stQ = new T.Quaternion();
const _stS = new T.Vector3();
const _stC = new T.Color();

const STOCK_PALLET_COLOR = 0x946c44;
const STOCK_COLORS_BY_SUPPLY = {
  marketStock: 0xc99f6d,
  cafeStock: 0xa67c52,
  dinerStock: 0xb87654,
};

function createDepotStockVisuals(parentGroup, pool) {
  const mat = pool.material(
    "depot:stockCrates",
    () => new T.MeshStandardMaterial({ roughness: 0.85, metalness: 0.03 }),
  );
  const mesh = new T.InstancedMesh(pool.unitBox(), mat, MAX_DEPOT_STOCK_INSTANCES);
  mesh.name = "depot_stock_visuals";
  mesh.count = 0;
  mesh.visible = false;
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  parentGroup.add(mesh);

  let currentTier = -1;
  let lastStockSig = "";
  let lastStagingSig = "";
  let activeKeys = ["marketStock"];
  let currentQuality = "high";
  let stagingDelivered = 0;
  let stagingTypes = [];
  let rebuildCount = 0;

  // Shelf & pallet slot presets (strictly inside depot east dock racks/platform, y >= GROUND_Y + 0.22)
  // Shelf base y: lower platform top = 0.26, mid rack = 1.025, upper rack = 1.685
  const RACK_SLOTS = [
    // Tier 1 (low stock): lower shelves + 1 crate
    [5.05, GROUND_Y + 0.44, -2.4, 0.44, 0.36, 0.44, 0],
    [5.48, GROUND_Y + 0.44, -2.4, 0.38, 0.32, 0.42, 1],
    [9.15, GROUND_Y + 0.44, -2.4, 0.46, 0.36, 0.44, 2],
    // Tier 2 (normal stock): mid shelves filled cleanly
    [5.05, GROUND_Y + 1.18, -2.4, 0.44, 0.38, 0.44, 1],
    [5.48, GROUND_Y + 1.16, -2.4, 0.38, 0.34, 0.42, 0],
    [8.95, GROUND_Y + 1.18, -2.4, 0.42, 0.38, 0.44, 0],
    [9.38, GROUND_Y + 1.16, -2.4, 0.38, 0.34, 0.42, 2],
    [6.35, GROUND_Y + 0.46, -2.42, 0.44, 0.34, 0.42, 0],
    // Tier 3 (full stock): upper shelves + second dock pallet stack
    [5.05, GROUND_Y + 1.84, -2.4, 0.42, 0.36, 0.42, 2],
    [5.48, GROUND_Y + 1.82, -2.4, 0.36, 0.32, 0.4, 0],
    [8.95, GROUND_Y + 1.84, -2.4, 0.42, 0.36, 0.42, 1],
    [9.38, GROUND_Y + 1.82, -2.4, 0.36, 0.32, 0.4, 0],
    [6.35, GROUND_Y + 0.78, -2.42, 0.38, 0.3, 0.38, 1],
    [8.05, GROUND_Y + 0.46, -2.42, 0.44, 0.34, 0.42, 2],
  ];

  // Temporary dock staging crate slots for active 9E.2 unloading (on platform center front)
  const STAGING_SLOTS = [
    [6.85, GROUND_Y + 0.45, -2.26, 0.38, 0.32, 0.38],
    [7.28, GROUND_Y + 0.45, -2.26, 0.38, 0.32, 0.38],
    [7.68, GROUND_Y + 0.45, -2.26, 0.36, 0.32, 0.36],
    [6.95, GROUND_Y + 0.77, -2.26, 0.34, 0.3, 0.34],
    [7.36, GROUND_Y + 0.77, -2.26, 0.34, 0.3, 0.34],
    [7.16, GROUND_Y + 1.07, -2.26, 0.32, 0.28, 0.32],
  ];

  function rebuildInstances() {
    rebuildCount++;
    let n = 0;
    const q = normalizeQuality(currentQuality);

    // Base wooden pallets on loading platform (always 1 pallet even when almost empty, 2 at tier >= 2)
    const palletCount = currentTier >= 2 ? 2 : 1;
    for (let i = 0; i < palletCount && n < MAX_DEPOT_STOCK_INSTANCES; i++) {
      const px = i === 0 ? 6.35 : 8.05;
      _stP.set(px, GROUND_Y + 0.255, -2.42);
      _stS.set(0.84, 0.07, 0.62);
      _stM.compose(_stP, _stQ, _stS);
      mesh.setMatrixAt(n, _stM);
      mesh.setColorAt(n, _stC.setHex(STOCK_PALLET_COLOR));
      n++;
    }

    // Tiered shelf/pallet crates: Tier 0 => 0 crates, Tier 1 => 3, Tier 2 => 8, Tier 3 => 14 (capped in low quality)
    const tierCrateLimit =
      currentTier <= 0 ? 0 : currentTier === 1 ? 3 : currentTier === 2 ? 8 : RACK_SLOTS.length;
    const limit = q === "low" ? Math.min(tierCrateLimit, 8) : tierCrateLimit;

    for (let i = 0; i < limit && n < MAX_DEPOT_STOCK_INSTANCES; i++) {
      const [cx, cy, cz, sx, sy, sz, colorIdx] = RACK_SLOTS[i];
      const supplyKey = activeKeys[colorIdx % activeKeys.length] || "marketStock";
      _stP.set(cx, cy, cz);
      _stS.set(sx, sy, sz);
      _stM.compose(_stP, _stQ, _stS);
      mesh.setMatrixAt(n, _stM);
      mesh.setColorAt(n, _stC.setHex(STOCK_COLORS_BY_SUPPLY[supplyKey] ?? 0xc99f6d));
      n++;
    }

    // Temporary unloaded crates resting neatly on platform during active 9E.2 supply unload
    if (stagingDelivered > 0) {
      if (n < MAX_DEPOT_STOCK_INSTANCES) {
        _stP.set(7.25, GROUND_Y + 0.255, -2.26);
        _stS.set(1.22, 0.07, 0.48);
        _stM.compose(_stP, _stQ, _stS);
        mesh.setMatrixAt(n, _stM);
        mesh.setColorAt(n, _stC.setHex(STOCK_PALLET_COLOR));
        n++;
      }
      const stCount = Math.min(stagingDelivered, STAGING_SLOTS.length);
      for (let i = 0; i < stCount && n < MAX_DEPOT_STOCK_INSTANCES; i++) {
        const [cx, cy, cz, sx, sy, sz] = STAGING_SLOTS[i];
        const key = stagingTypes[i] || activeKeys[0] || "marketStock";
        _stP.set(cx, cy, cz);
        _stS.set(sx, sy, sz);
        _stM.compose(_stP, _stQ, _stS);
        mesh.setMatrixAt(n, _stM);
        mesh.setColorAt(n, _stC.setHex(STOCK_COLORS_BY_SUPPLY[key] ?? 0xc99f6d));
        n++;
      }
    }

    mesh.count = n;
    mesh.visible = n > 0;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }

  // Initialize default full tier (tier 3) for standalone previews & initial frame
  currentTier = 3;
  lastStockSig = "3|marketStock|high";
  rebuildInstances();

  return {
    mesh,
    setStockLevel(state, quality = currentQuality) {
      const info = computeDepotStockTier(state);
      const q = normalizeQuality(quality);
      const sig = info.tier + "|" + info.activeKeys.join(",") + "|" + q;
      if (sig === lastStockSig) return false;
      lastStockSig = sig;
      currentTier = info.tier;
      activeKeys = info.activeKeys;
      currentQuality = q;
      rebuildInstances();
      return true;
    },
    setStaging(supplyVisual) {
      const active = Boolean(supplyVisual && supplyVisual.active);
      const delivered = active ? Math.max(0, Math.min(6, supplyVisual.deliveredCrates || 0)) : 0;
      const types = active && Array.isArray(supplyVisual.crateTypes) ? supplyVisual.crateTypes : [];
      const sig = delivered + "|" + (delivered > 0 ? types.join(",") : "");
      if (sig === lastStagingSig) return false;
      lastStagingSig = sig;
      stagingDelivered = delivered;
      stagingTypes = types;
      rebuildInstances();
      return true;
    },
    getTier: () => currentTier,
    getRebuildCount: () => rebuildCount,
    getInstanceCount: () => mesh.count,
    dispose() {
      parentGroup.remove(mesh);
    },
  };
}

export function createDepot(originX = 17, originZ = -26, options = {}) {
  const pool = options.pool ?? getSharedPool();
  let upg = {
    tankCapacity: Number(options.tankCapacity || 0),
    autoTanker: Number(options.autoTanker || 0),
    megaReserve: Boolean(options.megaReserve),
  };

  const tiers = [1].map(() => (b, ctx) => buildDepotTier(b, ctx, () => upg));
  const controller = createBuilding({
    id: "depot",
    tiers,
    footprint: { w: 26, d: 18 },
    entry: [-3, 3.3],
    servicePoints: [
      [-3, 3.3],
      [5, -0.4],
    ],
    origin: [originX, originZ],
    standalone: Boolean(options.standalone),
    level: 1,
    quality: options.quality ?? "high",
    brandHex: options.brandHex ?? "#c83c35",
    tone: options.tone ?? "warm",
    architecture: options.architecture,
    pool,
  });

  const fuel = createDeliveryVehicle(true, pool);
  const supply = createDeliveryVehicle(false, pool);
  const fuelHose = createDepotFuelHose(controller.group, pool);
  const stockVisuals = createDepotStockVisuals(controller.group, pool);
  let sig = JSON.stringify(upg);

  return {
    ...controller,
    apron: controller.group,
    fuel,
    supply,
    fuelHose,
    stockVisuals,
    getLogisticsAnchors() {
      return DEPOT_LOGISTICS_ANCHORS;
    },
    updateFuelOperation(fuelVisual, reduced = false, quality = controller.getQuality(), time = 0) {
      return fuelHose.update(fuelVisual, reduced, quality, time);
    },
    updateSupplyOperation(supplyVisual) {
      const a = Boolean(supply.userData.supplyCargo?.update(supplyVisual));
      const b = stockVisuals.setStaging(supplyVisual);
      return a || b;
    },
    setStockLevel(state, quality = controller.getQuality()) {
      return stockVisuals.setStockLevel(state, quality);
    },
    dispose() {
      fuelHose.dispose();
      stockVisuals.dispose();
      controller.dispose();
      disposeObject(fuel);
      disposeObject(supply);
    },
    setUpgrades(next = {}) {
      const merged = {
        tankCapacity: Number(next.tankCapacity || 0),
        autoTanker: Number(next.autoTanker || 0),
        megaReserve: Boolean(next.megaReserve),
      };
      const nextSig = JSON.stringify(merged);
      if (nextSig === sig) return false;
      upg = merged;
      sig = nextSig;
      controller.refresh(1);
      return true;
    },
  };
}
