import {
  GROUND_Y,
  PALETTE,
  createBuilding,
  getSharedPool,
} from "./shared.js";

// ============================================================================
// Modular Fuel Pump Island & Heavy TIR Dispenser (Built on models/shared.js)
// - NO fixed canopy / NO roof() — each island moves and rotates independently.
// - Matches staff.ts hose connection (x = ±0.55, y = 1.34) & attendant standpoints.
// - Visually reflects pump tech tier (1..4) AND purchased upgrades:
//   dualSideFueling, turboNozzle, fuelQuality, smartAutomation, prestigeCanopy.
// ============================================================================

const FUEL_INDICATOR = {
  benzin: 0x2e9463, // Unleaded green
  dizel: 0xe2a832, // Diesel amber
  lpg: 0x3b7ec2, // Autogas blue
};

// Map station upgrades into 4 distinct dispenser technology tiers.
export function computePumpTier(upgrades = {}) {
  const turbo = Number(upgrades.turboNozzle || 0);
  const quality = Number(upgrades.fuelQuality || 0);
  const smart = Number(upgrades.smartAutomation || 0);
  if (smart > 0 || turbo >= 8 || quality >= 8) return 4;
  if (turbo >= 5 || quality >= 5) return 3;
  if (turbo >= 2 || quality >= 2) return 2;
  return 1;
}

// Natural hanging fuel hose curve along the dispenser side (x = ±0.56).
function hangingHose(b, side, baseY, zOffset, color, thick = 0.042) {
  const x = side * 0.56;
  // Upper collar at dispenser exit (y ≈ 1.48) -> graceful loop down to y ≈ 0.84 -> nozzle holster
  const pts = [
    [x, baseY + 1.24, zOffset - 0.14],
    [x + side * 0.07, baseY + 0.96, zOffset - 0.06],
    [x + side * 0.1, baseY + 0.68, zOffset + 0.02],
    [x + side * 0.06, baseY + 0.82, zOffset + 0.12],
    [x, baseY + 1.02, zOffset + 0.16],
  ];
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0, z0] = pts[i - 1];
    const [x1, y1, z1] = pts[i];
    const dx = x1 - x0,
      dy = y1 - y0,
      dz = z1 - z0;
    const len = Math.hypot(dx, dy, dz);
    const rx = Math.atan2(-dy, Math.hypot(dx, dz));
    const ry = Math.atan2(dx, dz);
    b.box(
      (x0 + x1) / 2,
      (y0 + y1) / 2,
      (z0 + z1) / 2,
      thick,
      thick,
      len + 0.02,
      color,
      rx,
      ry,
      0,
    );
  }
}

// Protective U-shaped steel island bumper at each end of the concrete pad.
function bumperBar(b, baseY, zPos, width = 1.06, height = 0.72) {
  const half = width / 2;
  for (const s of [-1, 1]) {
    b.cyl(s * half, baseY + height / 2, zPos, 0.065, 0.07, height, PALETTE.warmBrass, 8);
    b.cyl(s * half, baseY + 0.08, zPos, 0.09, 0.09, 0.16, PALETTE.anthracite, 8);
  }
  b.box(0, baseY + height - 0.05, zPos, width + 0.08, 0.1, 0.11, PALETTE.warmBrass);
  if (b.quality !== "low") {
    b.box(0, baseY + height * 0.55, zPos, width - 0.06, 0.06, 0.06, PALETTE.anthracite);
  }
}

// Small realistic Turkish forecourt utility bin + glove/paper towel stand on tier 3+.
function islandUtilityStand(b, baseY, zPos) {
  if (b.quality === "low") return;
  b.soft(0, baseY + 0.38, zPos, 0.42, 0.76, 0.36, PALETTE.slate);
  b.box(0, baseY + 0.78, zPos, 0.45, 0.06, 0.39, PALETTE.anthracite);
  b.box(0, baseY + 0.62, zPos + 0.19, 0.24, 0.14, 0.03, PALETTE.plasterLight);
}

// Digital price/liter meter display face (subtle emissive readout at night).
function displayFace(b, baseY, zFace, dir, tier, smart) {
  const z = zFace + dir * 0.025;
  const screenH = tier >= 3 ? 0.54 : 0.44;
  const screenW = tier >= 2 ? 0.84 : 0.74;
  const screenY = baseY + 1.38;

  // Bezel
  b.box(0, screenY, z, screenW + 0.08, screenH + 0.08, 0.05, PALETTE.anthracite);
  // Subtle illuminated LCD price/liter window
  b.fixture(0, screenY + 0.05, z + dir * 0.02, screenW - 0.08, screenH * 0.52, 0.025);
  // Secondary liter counter bar
  b.box(0, screenY - screenH * 0.24, z + dir * 0.02, screenW - 0.14, 0.09, 0.025, PALETTE.slate);

  // Fuel-grade color badges (Benzin, Dizel, LPG)
  const badges = [FUEL_INDICATOR.benzin, FUEL_INDICATOR.dizel, FUEL_INDICATOR.lpg];
  for (let i = 0; i < 3; i++) {
    const bx = (i - 1) * 0.24;
    b.box(bx, baseY + 0.96, z + dir * 0.018, 0.16, 0.12, 0.03, badges[i]);
  }

  // Contactless payment / NFC keypad on tier 4 or smartAutomation
  if ((tier >= 4 || smart) && b.quality !== "low") {
    b.box(0.28, baseY + 0.74, z + dir * 0.025, 0.22, 0.22, 0.04, PALETTE.anthracite);
    b.fixture(0.28, baseY + 0.78, z + dir * 0.048, 0.14, 0.07, 0.015);
  }
}

function buildStandardPump(b, ctx, stateRef) {
  const tier = ctx.level;
  const u = stateRef();
  const dual = Boolean(u.dualSideFueling);
  const turbo = Number(u.turboNozzle || 0) > 0;
  const smart = Boolean(u.smartAutomation);
  const prestige = Boolean(u.prestigeCanopy);
  const label = u.label || "1";

  // 1. Raised rounded concrete pump island (1.56 x 3.24 m, y = 0.04..0.26)
  const islandH = 0.22;
  const baseY = b.plinth(1.56, 3.24, islandH, {
    topColor: PALETTE.concreteLight,
    edgeColor: PALETTE.concreteDark,
  });
  // Subtle safety curb paint at island ends (rests cleanly on GROUND_Y = 0.04)
  b.box(0, GROUND_Y + islandH * 0.5 + 0.005, 1.56, 1.48, islandH, 0.16, PALETTE.warmBrass);
  b.box(0, GROUND_Y + islandH * 0.5 + 0.005, -1.56, 1.48, islandH, 0.16, PALETTE.warmBrass);

  // 2. Dispenser cabinet (w = 1.06 m -> nozzle ports align with staff.ts ±0.55)
  const cabH = tier >= 3 ? 2.02 : 1.88;
  // Base plinth
  b.soft(0, baseY + 0.42, 0, 1.06, 0.84, 0.72, PALETTE.anthracite);
  // Brand-colored lower front/side skirt
  b.brand(0, baseY + 0.44, 0, 1.09, 0.62, 0.68);
  // Clean white/light-plaster upper meter housing
  b.soft(0, baseY + 1.32, 0, 1.04, 0.96, 0.74, PALETTE.plasterLight);

  // Side steel frame pillars (tier 2+)
  if (tier >= 2) {
    for (const s of [-1, 1]) {
      b.box(s * 0.51, baseY + cabH * 0.52, 0, 0.09, cabH * 0.96, 0.78, PALETTE.aluminum);
    }
  }

  // Top dispenser header cap
  const headerY = baseY + cabH;
  const coastal = b.architecture === "aegean";
  if (coastal) {
    // Slatted soffit, kept inside the island and below the automation module.
    b.box(0, headerY + 0.18, 0, 1.52, 0.1, 1.32, 0xffedcb);
    for (const side of [-1, 1]) {
      b.box(0, headerY + 0.12, side * 0.62, 1.5, 0.045, 0.065, 0x267c78);
      for (let i = -3; i <= 3; i++)
        b.box(i * 0.2, headerY + 0.09, side * 0.51, 0.15, 0.07, 0.16, 0xb67a47);
    }
  }
  b.soft(0, headerY, 0, 1.16, 0.26, 0.82, PALETTE.anthracite);
  b.brand(0, headerY, 0, 1.18, 0.12, 0.84);
  if (prestige && !coastal) {
    b.box(0, headerY + 0.15, 0, 1.12, 0.06, 0.78, PALETTE.warmBrass);
  }
  if (smart) {
    // Sleek smart-automation status module (controlled emissive, no PointLight)
    b.soft(0, headerY + (coastal ? 0.32 : 0.24), 0, 0.72, 0.16, 0.34, PALETTE.anthracite);
    b.fixture(0, headerY + (coastal ? 0.32 : 0.24), 0.18, 0.56, 0.06, 0.03);
    if (dual) b.fixture(0, headerY + (coastal ? 0.32 : 0.24), -0.18, 0.56, 0.06, 0.03);
  }

  // 3. Digital meter displays (single face or dual-sided upgrade)
  displayFace(b, baseY, 0.37, 1, tier, smart);
  if (dual || tier >= 2) {
    displayFace(b, baseY, -0.37, -1, tier, smart);
  }

  // 4. Fuel nozzles & naturally hanging hoses on active sides
  const sides = dual ? [-1, 1] : [u.primarySide || -1];
  const nozzleCol = turbo ? PALETTE.warmBrass : PALETTE.anthracite;
  const hoseThick = turbo ? 0.048 : 0.04;
  for (const s of sides) {
    // Nozzle holster recess
    b.box(s * 0.53, baseY + 1.06, 0.16, 0.1, 0.44, 0.16, PALETTE.slate);
    // Nozzle handle + spout
    b.box(s * 0.56, baseY + 1.08, 0.16, 0.11, 0.24, 0.11, nozzleCol);
    // Primary hanging hose + secondary grade hose on tier 3+
    hangingHose(b, s, baseY, 0.0, PALETTE.anthracite, hoseThick);
    if (tier >= 3 && b.quality !== "low") {
      hangingHose(b, s, baseY, -0.16, FUEL_INDICATOR.benzin, 0.034);
    }
  }
  // If single-sided, keep a neat inactive holster plate on the opposite side
  if (!dual) {
    const opp = -(u.primarySide || -1);
    b.box(opp * 0.53, baseY + 1.06, 0, 0.06, 0.55, 0.38, PALETTE.slate);
  }

  // 5. Island protective bumpers & optional utility bin
  bumperBar(b, baseY, 1.28, 1.04, 0.72);
  bumperBar(b, baseY, -1.28, 1.04, 0.72);
  if (tier >= 3) {
    islandUtilityStand(b, baseY, -0.84);
  }

  // 6. Clean island number sign on top header
  b.signBoard({
    text: String(label),
    variant: "dark",
    x: 0,
    y: headerY,
    z: 0.43,
    w: 0.72,
    h: 0.24,
    cw: 192,
    ch: 96,
    fontSize: 64,
  });
  if (dual) {
    b.signBoard({
      text: String(label),
      variant: "dark",
      x: 0,
      y: headerY,
      z: -0.43,
      ry: Math.PI,
      w: 0.72,
      h: 0.24,
      cw: 192,
      ch: 96,
      fontSize: 64,
    });
  }

  return {
    meta: {
      roofY: headerY + (coastal ? 0.23 : 0.16),
      height: headerY + (smart ? 0.4 : coastal ? 0.23 : 0.2),
      tier,
      dualSide: dual,
    },
  };
}

function buildHeavyTruckPump(b, ctx, stateRef) {
  const tier = ctx.level;
  const u = stateRef();
  const turbo = Number(u.turboNozzle || 0) > 0;
  const smart = Boolean(u.smartAutomation);

  // Lane markings for heavy TIR bay (kept inside 8 x 12 m freight parcel)
  for (const xLine of [0.65, 3.85]) {
    b.box(xLine, GROUND_Y + 0.015, 0, 0.14, 0.02, 11.4, PALETTE.plasterLight);
  }

  // Reinforced concrete heavy-duty island
  const baseY = b.plinth(1.74, 3.7, 0.24, {
    topColor: PALETTE.concrete,
    edgeColor: PALETTE.concreteDark,
  });
  b.box(0, GROUND_Y + 0.125, 1.78, 1.66, 0.24, 0.18, PALETTE.warmBrass);
  b.box(0, GROUND_Y + 0.125, -1.78, 1.66, 0.24, 0.18, PALETTE.warmBrass);

  // Heavy high-flow diesel dispenser cabinet
  const cabH = 2.18;
  b.soft(0, baseY + 0.5, 0, 1.24, 1.0, 0.84, PALETTE.anthracite);
  b.box(0, baseY + 0.5, 0, 1.27, 0.52, 0.8, FUEL_INDICATOR.dizel);
  b.soft(0, baseY + 1.44, 0, 1.18, 1.0, 0.84, PALETTE.plasterLight);

  const headerY = baseY + cabH;
  b.soft(0, headerY + 0.14, 0, 1.88, 0.54, 0.46, PALETTE.anthracite);
  b.brand(0, headerY - 0.1, 0, 1.28, 0.12, 0.88);

  displayFace(b, baseY + 0.08, 0.42, 1, Math.max(2, tier), smart);
  displayFace(b, baseY + 0.08, -0.42, -1, Math.max(2, tier), smart);

  // Heavy high-flow diesel hose facing the truck bay (+X side)
  b.box(0.62, baseY + 1.16, 0.16, 0.14, 0.52, 0.2, PALETTE.slate);
  b.box(0.66, baseY + 1.2, 0.16, 0.14, 0.28, 0.14, turbo ? PALETTE.warmBrass : FUEL_INDICATOR.dizel);
  hangingHose(b, 1.14, baseY + 0.08, 0, PALETTE.anthracite, 0.056);

  bumperBar(b, baseY, 1.46, 1.2, 0.84);
  bumperBar(b, baseY, -1.46, 1.2, 0.84);
  islandUtilityStand(b, baseY, -0.96);

  b.signBoard({
    text: "TIR DİZEL",
    variant: "dark",
    x: 0,
    y: headerY + 0.14,
    z: 0.24,
    w: 1.74,
    h: 0.42,
    cw: 320,
    ch: 96,
    fontSize: 52,
  });

  return {
    meta: {
      roofY: headerY + 0.42,
      height: headerY + 0.45,
      tier,
      heavy: true,
    },
  };
}

export function createPump(originX = 0, originZ = 0, options = {}) {
  const isHeavy = options.variant === "heavy";
  let upgradeState = {
    label: options.label ?? (isHeavy ? "TIR" : "1"),
    primarySide: options.primarySide ?? -1,
    dualSideFueling: Boolean(options.dualSideFueling),
    turboNozzle: Number(options.turboNozzle || 0),
    fuelQuality: Number(options.fuelQuality || 0),
    smartAutomation: Boolean(options.smartAutomation),
    prestigeCanopy: Boolean(options.prestigeCanopy),
  };

  const stateRef = () => upgradeState;
  const builder = isHeavy ? buildHeavyTruckPump : buildStandardPump;
  // 4 distinct pump tech tiers (each invokes the builder with ctx.level = 1..4).
  const tiers = [1, 2, 3, 4].map(() => (b, ctx) => builder(b, ctx, stateRef));

  const controller = createBuilding({
    architecture: options.architecture,
    id: isHeavy ? "freight" : "pump_" + upgradeState.label,
    tiers,
    footprint: isHeavy ? { w: 8, d: 12 } : { w: 6, d: 10 },
    entry: [isHeavy ? 2.5 : -2.1, 0],
    servicePoints: isHeavy
      ? [[2.5, 0]]
      : [
          [-2.1, 0],
          [2.1, 0],
        ],
    origin: [originX, originZ],
    standalone: Boolean(options.standalone),
    level: options.level ?? computePumpTier(upgradeState),
    quality: options.quality ?? "high",
    brandHex: options.brandHex ?? "#c83c35",
    tone: options.tone ?? "warm",
    pool: options.pool ?? getSharedPool(),
  });

  let upgradeSig = JSON.stringify([
    upgradeState.dualSideFueling,
    upgradeState.turboNozzle > 0,
    upgradeState.smartAutomation,
    upgradeState.prestigeCanopy,
    computePumpTier(upgradeState),
  ]);

  return {
    ...controller,
    setUpgrades(next = {}) {
      const merged = {
        ...upgradeState,
        dualSideFueling: Boolean(next.dualSideFueling),
        turboNozzle: Number(next.turboNozzle || 0),
        fuelQuality: Number(next.fuelQuality || 0),
        smartAutomation: Boolean(next.smartAutomation),
        prestigeCanopy: Boolean(next.prestigeCanopy),
      };
      const tier = computePumpTier(merged);
      const nextSig = JSON.stringify([
        merged.dualSideFueling,
        merged.turboNozzle > 0,
        merged.smartAutomation,
        merged.prestigeCanopy,
        tier,
      ]);
      if (nextSig === upgradeSig) return false;
      upgradeState = merged;
      upgradeSig = nextSig;
      // Single clean rebuild + dispose of previous pump geometry.
      controller.refresh(tier);
      return true;
    },
  };
}
