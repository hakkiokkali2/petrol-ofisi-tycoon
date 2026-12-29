import * as T from "three";
import {
  GROUND_Y,
  PALETTE,
  createBuilding,
  createPartBuilder,
  getSharedPool,
} from "./shared.js";

// ============================================================================
// Industrial Fuel Depot & Delivery Fleet Trucks (Built on models/shared.js)
// - Fits cleanly inside the 26 x 18 m depot parcel centered at (17, -26).
// - Keeps tanker (14, -22.7) & supply truck (22, -26.4) lanes completely open.
// - Clean Z-layer discipline: slab 0.065, markings 0.085 (zero Z-fighting).
// - Preserves trucks.fuel and trucks.supply visibility contract.
// ============================================================================

const SAFETY_RED = 0xc23e33;
const PIPE_STEEL = 0x9aa6b0;
const SUPPLY_TEAL = 0x2d6e78;

function buildDepotTier(b, ctx, upgRef) {
  const u = upgRef();
  const tankCap = Number(u.tankCapacity || 0);
  const autoTanker = Number(u.autoTanker || 0);
  const megaReserve = Boolean(u.megaReserve);

  // 1. Concrete industrial apron (y top = 0.065)
  b.box(0, GROUND_Y + 0.0125, 0, 23.6, 0.025, 13.8, PALETTE.concrete);

  // Clean bay lane markings at y = 0.085 (zero Z-fighting)
  for (const lz of [-0.4, 4.2]) {
    for (let j = 0; j < 6; j++) {
      b.box(-8.5 + j * 3.4, 0.085, lz, 2.0, 0.01, 0.14, PALETTE.plasterLight);
    }
  }

  // 2. Containment bund & vertical fuel storage tanks along north edge (local z = -4.2)
  const bundY = GROUND_Y + 0.16;
  b.box(-4.2, GROUND_Y + 0.08, -4.4, 13.2, 0.16, 4.2, PALETTE.concreteDark);
  b.box(-4.2, bundY + 0.01, -4.4, 12.6, 0.04, 3.6, PALETTE.concrete);

  // Two primary storage tanks + level-scaled vertical height & rings
  const tankH = 3.2 + Math.min(4, Math.floor(tankCap / 2)) * 0.35;
  for (const tx of [-9.0, -5.8]) {
    b.cyl(tx, bundY + tankH / 2, -4.4, 1.32, 1.32, tankH, PALETTE.plasterLight, 14);
    b.brand(tx, bundY + tankH * 0.62, -4.4, 2.7, 0.36, 2.7);
    b.cyl(tx, bundY + tankH + 0.12, -4.4, 1.24, 1.32, 0.24, PALETTE.steel, 14);
    // Steel valve pipe descending from each tank
    b.cyl(tx, bundY + 1.0, -2.95, 0.09, 0.09, 2.0, PIPE_STEEL, 8);
    b.cyl(tx, bundY + 1.25, -2.85, 0.14, 0.14, 0.08, SAFETY_RED, 8, Math.PI / 2, 0, 0);
  }

  // Mega reserve expansion tanks (3 additional industrial tanks when purchased)
  if (megaReserve) {
    for (let j = 0; j < 3; j++) {
      const mx = -2.2 + j * 2.75;
      b.cyl(mx, bundY + 1.8, -4.4, 1.18, 1.18, 3.6, PALETTE.concreteLight, 14);
      b.cyl(mx, bundY + 2.5, -4.4, 1.22, 1.22, 0.32, PALETTE.anthracite, 14);
      b.cyl(mx, bundY + 3.7, -4.4, 1.1, 1.18, 0.2, PALETTE.steel, 14);
    }
  }

  // Overhead steel transfer pipe manifold connecting tanks to unloading cabinet
  b.cyl(-4.5, bundY + 2.35, -3.15, 0.1, 0.1, 11.4, PIPE_STEEL, 8, 0, 0, Math.PI / 2);

  // 3. Tanker unloading manifold cabinet & safety bollards (north of fuel stop at z = +3.3)
  b.soft(-3.0, GROUND_Y + 0.72, -1.65, 2.4, 1.35, 0.72, PALETTE.anthracite);
  b.box(-3.0, GROUND_Y + 0.92, -1.27, 1.85, 0.52, 0.05, PALETTE.plasterLight);
  b.fixture(-3.0, GROUND_Y + 1.22, -1.27, 0.95, 0.08, 0.04);
  for (const bx of [-4.5, -1.5, 4.5]) {
    b.cyl(bx, GROUND_Y + 0.44, -1.65, 0.08, 0.085, 0.78, PALETTE.warmBrass, 8);
  }

  // 4. Supply unloading dock & pallet rack on east side (north of supply bay)
  b.soft(7.2, GROUND_Y + 0.85, -4.4, 5.2, 1.65, 3.2, PALETTE.concreteLight);
  b.canopy(7.2, GROUND_Y + 2.42, -2.8, 5.4, 1.65, {
    thickness: 0.18,
    color: PALETTE.anthracite,
    underLight: true,
  });
  for (const sx of [4.8, 9.6]) {
    b.column(sx, GROUND_Y + 0.04, -1.35, 2.35, 0.1, { color: PALETTE.anthracite });
  }
  if (autoTanker > 0) {
    // Automated dispatch telemetry pole
    b.cyl(1.4, GROUND_Y + 1.6, -1.7, 0.07, 0.09, 3.2, PALETTE.anthracite, 8);
    b.box(1.4, GROUND_Y + 2.95, -1.7, 0.6, 0.42, 0.18, PALETTE.warmBrass);
    b.fixture(1.4, GROUND_Y + 3.24, -1.7, 0.2, 0.12, 0.2);
  }

  // Compact safety sign
  b.soft(7.2, GROUND_Y + 2.75, -2.65, 3.8, 0.56, 0.24, PALETTE.anthracite);
  b.signBoard({
    text: "YAKIT DEPOSU & LOJİSTİK",
    variant: "dark",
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

// Builds a clean low-poly Fuel Tanker or Supply Truck mesh group (reused on routes).
function createDeliveryVehicle(isTanker, pool) {
  const b = createPartBuilder("high");
  const accent = isTanker ? SAFETY_RED : SUPPLY_TEAL;

  // Chassis & cab
  b.box(0, 0.68, 0, 2.32, 0.42, 7.1, PALETTE.anthracite);
  b.soft(0, 1.72, 2.48, 2.36, 2.1, 2.02, accent);
  b.box(0, 2.1, 2.66, 2.38, 0.78, 1.75, PALETTE.glassDay);
  b.box(0, 1.12, 3.52, 1.24, 0.36, 0.08, PALETTE.anthracite);
  for (const s of [-1, 1]) {
    b.box(s * 0.88, 1.12, 3.53, 0.36, 0.22, 0.08, PALETTE.plasterLight);
    for (const wz of [-2.52, -1.2, 2.45]) {
      b.cyl(s * 1.08, 0.56, wz, 0.5, 0.5, 0.36, PALETTE.anthracite, 12, 0, 0, Math.PI / 2);
      b.cyl(s * 1.28, 0.56, wz, 0.26, 0.26, 0.04, PALETTE.aluminum, 10, 0, 0, Math.PI / 2);
    }
  }

  if (isTanker) {
    // Cylindrical brushed steel fuel tank with safety bands
    b.cyl(0, 2.02, -1.14, 1.16, 1.16, 4.64, PALETTE.concreteLight, 14, Math.PI / 2, 0, 0);
    for (const tz of [-2.45, 0.12]) {
      b.cyl(0, 2.02, tz, 1.2, 1.2, 0.34, SAFETY_RED, 14, Math.PI / 2, 0, 0);
    }
    b.box(0, 3.22, -1.14, 0.56, 0.08, 3.8, PALETTE.steel);
  } else {
    // Clean logistics box truck cargo body
    b.soft(0, 1.98, -1.12, 2.3, 2.24, 4.62, PALETTE.plasterLight);
    for (const s of [-1, 1]) {
      b.box(s * 1.16, 1.98, -1.12, 0.05, 0.52, 4.3, SUPPLY_TEAL);
    }
  }

  const grp = new T.Group();
  grp.name = isTanker ? "delivery_tanker" : "delivery_supply";
  const bucket = b.buckets.solid;
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(bucket.position, 3));
  geo.setAttribute("normal", new T.Float32BufferAttribute(bucket.normal, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(bucket.color, 3));
  geo.setIndex(bucket.index);
  const mesh = new T.Mesh(geo, pool.sharedSolidMaterial());
  mesh.receiveShadow = true;
  grp.add(mesh);
  grp.visible = false;
  return grp;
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
    pool,
  });

  const fuel = createDeliveryVehicle(true, pool);
  const supply = createDeliveryVehicle(false, pool);
  let sig = JSON.stringify(upg);

  return {
    ...controller,
    apron: controller.group,
    fuel,
    supply,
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
