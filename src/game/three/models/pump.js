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
// - Supports 4 architectural families (classic, aegean, urban, anatolia)
//   and independent part overrides: cap (üst kenar profili) & cladding (gövde).
// ============================================================================

const FUEL_INDICATOR = {
  benzin: 0x2e9463, // Unleaded green
  dizel: 0xe2a832, // Diesel amber
  lpg: 0x3b7ec2, // Autogas blue
};

// Shared architectural palette tokens for pump families
const ARCH_COLORS = {
  aegean: {
    cream: 0xffedcb,
    stoneLight: 0xf2e4cc,
    stone: 0xdcc5a2,
    wood: 0xb67a47,
    woodLight: 0xd49d64,
    turquoise: 0x267c78,
  },
  urban: {
    lightGray: 0xe0e5e9,
    midGray: 0x52606c,
    graphite: 0x29323b,
    darkRecess: 0x1d252c,
    aluminum: 0xc2ccd4,
  },
  anatolia: {
    earth: 0xead8bc,
    stone: 0xcfb692,
    brick: 0x9b573e,
    terracotta: 0xa8553a,
    darkWood: 0x5b3b27,
    darkMetal: 0x2d3338,
  },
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

function getPartStyle(b, key) {
  return typeof b.partStyle === "function"
    ? b.partStyle(key)
    : b.architecture || "classic";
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
function bumperBar(b, baseY, zPos, width = 1.06, height = 0.72, accentColor = PALETTE.warmBrass) {
  const half = width / 2;
  for (const s of [-1, 1]) {
    b.cyl(s * half, baseY + height / 2, zPos, 0.065, 0.07, height, accentColor, 8);
    b.cyl(s * half, baseY + 0.08, zPos, 0.09, 0.09, 0.16, PALETTE.anthracite, 8);
  }
  b.box(0, baseY + height - 0.05, zPos, width + 0.08, 0.1, 0.11, accentColor);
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

// Architectural top cap profile for standard pump (stays inside island bounds, below smart module).
function buildStandardPumpCap(b, headerY, capStyle, prestige, smart, dual) {
  let roofTop = headerY + 0.16;
  let smartY = headerY + 0.24;

  if (capStyle === "aegean") {
    const c = ARCH_COLORS.aegean;
    b.box(0, headerY + 0.18, 0, 1.52, 0.1, 1.32, c.cream);
    for (const side of [-1, 1]) {
      b.box(0, headerY + 0.12, side * 0.62, 1.5, 0.045, 0.065, c.turquoise);
      if (b.quality === "low") {
        b.box(0, headerY + 0.09, side * 0.51, 1.38, 0.06, 0.16, c.wood);
      } else {
        for (let i = -3; i <= 3; i++) {
          b.box(i * 0.2, headerY + 0.09, side * 0.51, 0.15, 0.07, 0.16, c.wood);
        }
      }
    }
    b.soft(0, headerY, 0, 1.16, 0.26, 0.82, PALETTE.anthracite);
    b.brand(0, headerY, 0, 1.18, 0.12, 0.84);
    roofTop = headerY + 0.23;
    smartY = headerY + 0.32;
  } else if (capStyle === "urban") {
    const c = ARCH_COLORS.urban;
    // Razor-clean thin cantilevered matte-aluminum visor with dark graphite recessed soffit
    b.box(0, headerY + 0.16, 0, 1.54, 0.065, 1.26, c.aluminum);
    b.box(0, headerY + 0.115, 0, 1.44, 0.045, 1.16, c.darkRecess);
    if (b.quality !== "low") {
      for (const side of [-1, 1]) {
        b.box(0, headerY + 0.195, side * 0.58, 1.54, 0.025, 0.05, c.graphite);
      }
      for (const sx of [-0.62, 0.62]) {
        b.box(sx, headerY + 0.09, 0, 0.05, 0.12, 1.06, c.midGray);
      }
    }
    b.box(0, headerY, 0, 1.16, 0.24, 0.82, c.graphite);
    b.brand(0, headerY + 0.01, 0, 1.2, 0.09, 0.86);
    roofTop = headerY + 0.21;
    smartY = headerY + 0.29;
  } else if (capStyle === "anatolia") {
    const c = ARCH_COLORS.anatolia;
    // Two-tier stepped eave (kademeli saçak) with dark timber soffit & terracotta rim
    b.box(0, headerY + 0.1, 0, 1.42, 0.085, 1.16, c.darkWood);
    b.soft(0, headerY + 0.19, 0, 1.56, 0.11, 1.32, c.stone);
    b.box(0, headerY + 0.26, 0, 1.48, 0.05, 1.24, c.terracotta);
    if (b.quality !== "low") {
      for (const sx of [-0.56, 0.56]) {
        b.box(sx, headerY + 0.03, 0, 0.12, 0.14, 0.96, c.darkMetal);
      }
    }
    b.soft(0, headerY, 0, 1.18, 0.26, 0.84, c.darkMetal);
    b.brand(0, headerY - 0.02, 0, 1.2, 0.1, 0.86);
    roofTop = headerY + 0.29;
    smartY = headerY + 0.37;
  } else {
    // Classic 9G header
    b.soft(0, headerY, 0, 1.16, 0.26, 0.82, PALETTE.anthracite);
    b.brand(0, headerY, 0, 1.18, 0.12, 0.84);
    if (prestige) {
      b.box(0, headerY + 0.15, 0, 1.12, 0.06, 0.78, PALETTE.warmBrass);
    }
  }

  if (prestige >= 2) {
    for (const side of [-1,1]) {
      b.box(side*0.61,headerY,0,0.07,0.34,0.94,PALETTE.warmBrass);
      if (prestige >= 3) b.fixture(side*0.61,headerY,0.48,0.07,0.24,0.04);
    }
  }
  if (smart) {
    // Sleek smart-automation status module (controlled emissive, no PointLight)
    b.soft(0, smartY, 0, 0.72, 0.16, 0.34, PALETTE.anthracite);
    b.fixture(0, smartY, 0.18, 0.56, 0.06, 0.03);
    if (dual) b.fixture(0, smartY, -0.18, 0.56, 0.06, 0.03);
  }

  return { roofTop, smartY };
}

// Architectural body & column cladding for standard pump (keeps ±0.56 hose clearance intact).
function buildStandardPumpCladding(b, baseY, cabH, tier, claddingStyle) {
  if (claddingStyle === "aegean") {
    const c = ARCH_COLORS.aegean;
    // Light coastal stone collar at cabinet foot + cream upper housing + warm wood corner pilasters
    b.box(0, baseY + 0.12, 0, 1.2, 0.24, 0.9, c.stone);
    b.soft(0, baseY + 0.42, 0, 1.06, 0.84, 0.72, c.stoneLight);
    b.brand(0, baseY + 0.44, 0, 1.09, 0.52, 0.68);
    b.box(0, baseY + 0.82, 0, 1.1, 0.06, 0.74, c.turquoise);
    b.soft(0, baseY + 1.32, 0, 1.04, 0.96, 0.74, c.cream);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        b.box(sx * 0.48, baseY + cabH * 0.52, sz * 0.36, 0.1, cabH * 0.92, 0.1, c.wood);
      }
    }
    return;
  }

  if (claddingStyle === "urban") {
    const c = ARCH_COLORS.urban;
    // Matte graphite plinth collar + sleek light-gray cabinet + slim anodized aluminum channel ribs
    b.box(0, baseY + 0.1, 0, 1.18, 0.2, 0.86, c.graphite);
    b.box(0, baseY + 0.42, 0, 1.06, 0.84, 0.72, c.graphite);
    b.brand(0, baseY + 0.44, 0, 1.09, 0.5, 0.68);
    b.box(0, baseY + 1.32, 0, 1.04, 0.96, 0.74, c.lightGray);
    for (const sx of [-1, 1]) {
      b.box(sx * 0.5, baseY + cabH * 0.51, 0, 0.075, cabH * 0.98, 0.79, c.aluminum);
      if (b.quality !== "low") {
        b.box(sx * 0.46, baseY + cabH * 0.51, 0, 0.03, cabH * 0.9, 0.81, c.darkRecess);
      }
    }
    return;
  }

  if (claddingStyle === "anatolia") {
    const c = ARCH_COLORS.anatolia;
    // Brick/stone stepped plinth foot + substantial dark metal corner wraps + earth-tone housing
    b.box(0, baseY + 0.15, 0, 1.24, 0.3, 0.94, c.brick);
    b.box(0, baseY + 0.32, 0, 1.18, 0.06, 0.88, c.stone);
    b.soft(0, baseY + 0.5, 0, 1.06, 0.72, 0.72, c.darkMetal);
    b.brand(0, baseY + 0.54, 0, 1.09, 0.44, 0.68);
    b.soft(0, baseY + 1.34, 0, 1.04, 0.94, 0.74, c.earth);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        b.box(sx * 0.47, baseY + cabH * 0.54, sz * 0.35, 0.13, cabH * 0.9, 0.13, c.darkMetal);
      }
      if (b.quality !== "low") {
        b.box(sx * 0.48, baseY + 0.86, 0, 0.11, 0.08, 0.78, c.darkWood);
      }
    }
    return;
  }

  // Classic 9G dispenser cabinet
  b.soft(0, baseY + 0.42, 0, 1.06, 0.84, 0.72, PALETTE.anthracite);
  b.brand(0, baseY + 0.44, 0, 1.09, 0.62, 0.68);
  b.soft(0, baseY + 1.32, 0, 1.04, 0.96, 0.74, PALETTE.plasterLight);
  if (tier >= 2) {
    for (const s of [-1, 1]) {
      b.box(s * 0.51, baseY + cabH * 0.52, 0, 0.09, cabH * 0.96, 0.78, PALETTE.aluminum);
    }
  }
}

function buildStandardPump(b, ctx, stateRef) {
  const tier = ctx.level;
  const u = stateRef();
  const dual = Boolean(u.dualSideFueling);
  const turbo = Number(u.turboNozzle || 0) > 0;
  const smart = Boolean(u.smartAutomation);
  const prestige = Number(u.prestigeCanopy) || 0;
  const label = u.label || "1";
  const capStyle = getPartStyle(b, "cap");
  const claddingStyle = getPartStyle(b, "cladding");

  // 1. Raised rounded concrete/stone/graphite pump island (1.56 x 3.24 m, y = 0.04..0.26)
  const islandH = 0.22;
  const plinthColors =
    claddingStyle === "aegean"
      ? { topColor: ARCH_COLORS.aegean.stoneLight, edgeColor: ARCH_COLORS.aegean.stone }
      : claddingStyle === "urban"
        ? { topColor: ARCH_COLORS.urban.midGray, edgeColor: ARCH_COLORS.urban.graphite }
        : claddingStyle === "anatolia"
          ? { topColor: ARCH_COLORS.anatolia.stone, edgeColor: ARCH_COLORS.anatolia.brick }
          : { topColor: PALETTE.concreteLight, edgeColor: PALETTE.concreteDark };

  const baseY = b.plinth(1.56, 3.24, islandH, plinthColors);
  const curbCol =
    claddingStyle === "aegean"
      ? ARCH_COLORS.aegean.turquoise
      : claddingStyle === "urban"
        ? ARCH_COLORS.urban.aluminum
        : claddingStyle === "anatolia"
          ? ARCH_COLORS.anatolia.terracotta
          : PALETTE.warmBrass;
  b.box(0, GROUND_Y + islandH * 0.5 + 0.005, 1.56, 1.48, islandH, 0.16, curbCol);
  b.box(0, GROUND_Y + islandH * 0.5 + 0.005, -1.56, 1.48, islandH, 0.16, curbCol);

  // 2. Dispenser cabinet & cladding (w = 1.06 m -> nozzle ports align with staff.ts ±0.55)
  const cabH = tier >= 3 ? 2.02 : 1.88;
  buildStandardPumpCladding(b, baseY, cabH, tier, claddingStyle);

  // Top dispenser header cap profile
  const headerY = baseY + cabH;
  const { roofTop, smartY } = buildStandardPumpCap(b, headerY, capStyle, prestige, smart, dual);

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
    b.box(s * 0.53, baseY + 1.06, 0.16, 0.1, 0.44, 0.16, PALETTE.slate);
    b.box(s * 0.56, baseY + 1.08, 0.16, 0.11, 0.24, 0.11, nozzleCol);
    hangingHose(b, s, baseY, 0.0, PALETTE.anthracite, hoseThick);
    if (tier >= 3 && b.quality !== "low") {
      hangingHose(b, s, baseY, -0.16, FUEL_INDICATOR.benzin, 0.034);
    }
  }
  if (!dual) {
    const opp = -(u.primarySide || -1);
    b.box(opp * 0.53, baseY + 1.06, 0, 0.06, 0.55, 0.38, PALETTE.slate);
  }

  // 5. Island protective bumpers & optional utility bin
  const bumperCol =
    claddingStyle === "urban" ? ARCH_COLORS.urban.aluminum : PALETTE.warmBrass;
  bumperBar(b, baseY, 1.28, 1.04, 0.72, bumperCol);
  bumperBar(b, baseY, -1.28, 1.04, 0.72, bumperCol);
  if (tier >= 3) {
    islandUtilityStand(b, baseY, -0.84);
  }

  if (tier >= 3) {
    for (const side of [-1,1]) {
      b.box(side*0.47,headerY,0.415,0.12,0.23,0.06,PALETTE.warmBrass);
      if(tier===4) b.brand(side*0.49,baseY+1.2,0.38,0.08,1.12,0.06);
    }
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
      roofY: roofTop,
      height: smart ? smartY + 0.1 : Math.max(roofTop, headerY + 0.2),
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
  const capStyle = getPartStyle(b, "cap");
  const claddingStyle = getPartStyle(b, "cladding");

  // Lane markings for heavy TIR bay (kept inside 8 x 12 m freight parcel)
  for (const xLine of [0.65, 3.85]) {
    b.box(xLine, GROUND_Y + 0.015, 0, 0.14, 0.02, 11.4, PALETTE.plasterLight);
  }

  // Reinforced heavy-duty island with style-specific plinth
  const plinthColors =
    claddingStyle === "aegean"
      ? { topColor: ARCH_COLORS.aegean.stoneLight, edgeColor: ARCH_COLORS.aegean.stone }
      : claddingStyle === "urban"
        ? { topColor: ARCH_COLORS.urban.midGray, edgeColor: ARCH_COLORS.urban.graphite }
        : claddingStyle === "anatolia"
          ? { topColor: ARCH_COLORS.anatolia.stone, edgeColor: ARCH_COLORS.anatolia.brick }
          : { topColor: PALETTE.concrete, edgeColor: PALETTE.concreteDark };

  const baseY = b.plinth(1.74, 3.7, 0.24, plinthColors);
  const curbCol =
    claddingStyle === "aegean"
      ? ARCH_COLORS.aegean.turquoise
      : claddingStyle === "urban"
        ? ARCH_COLORS.urban.aluminum
        : claddingStyle === "anatolia"
          ? ARCH_COLORS.anatolia.terracotta
          : PALETTE.warmBrass;
  b.box(0, GROUND_Y + 0.125, 1.78, 1.66, 0.24, 0.18, curbCol);
  b.box(0, GROUND_Y + 0.125, -1.78, 1.66, 0.24, 0.18, curbCol);

  // Heavy high-flow diesel dispenser cabinet & cladding (keeps +X truck clearance clear!)
  const cabH = 2.18;
  if (claddingStyle === "aegean") {
    const c = ARCH_COLORS.aegean;
    b.box(0, baseY + 0.14, 0, 1.38, 0.28, 1.02, c.stone);
    b.soft(0, baseY + 0.5, 0, 1.24, 1.0, 0.84, c.stoneLight);
    b.box(0, baseY + 0.5, 0, 1.27, 0.44, 0.8, FUEL_INDICATOR.dizel);
    b.box(0, baseY + 0.96, 0, 1.28, 0.06, 0.86, c.turquoise);
    b.soft(0, baseY + 1.44, 0, 1.18, 1.0, 0.84, c.cream);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        b.box(sx * 0.56, baseY + cabH * 0.5, sz * 0.41, 0.12, cabH * 0.92, 0.12, c.wood);
      }
    }
  } else if (claddingStyle === "urban") {
    const c = ARCH_COLORS.urban;
    b.box(0, baseY + 0.12, 0, 1.36, 0.24, 0.98, c.graphite);
    b.box(0, baseY + 0.5, 0, 1.24, 1.0, 0.84, c.graphite);
    b.box(0, baseY + 0.5, 0, 1.27, 0.44, 0.8, FUEL_INDICATOR.dizel);
    b.box(0, baseY + 1.44, 0, 1.18, 1.0, 0.84, c.lightGray);
    for (const sx of [-1, 1]) {
      b.box(sx * 0.58, baseY + cabH * 0.5, 0, 0.09, cabH * 0.96, 0.9, c.aluminum);
    }
  } else if (claddingStyle === "anatolia") {
    const c = ARCH_COLORS.anatolia;
    b.box(0, baseY + 0.16, 0, 1.42, 0.32, 1.06, c.brick);
    b.box(0, baseY + 0.34, 0, 1.36, 0.07, 1.0, c.stone);
    b.soft(0, baseY + 0.56, 0, 1.24, 0.88, 0.84, c.darkMetal);
    b.box(0, baseY + 0.56, 0, 1.27, 0.42, 0.8, FUEL_INDICATOR.dizel);
    b.soft(0, baseY + 1.46, 0, 1.18, 0.98, 0.84, c.earth);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        b.box(sx * 0.56, baseY + cabH * 0.52, sz * 0.4, 0.14, cabH * 0.9, 0.14, c.darkMetal);
      }
    }
  } else {
    b.soft(0, baseY + 0.5, 0, 1.24, 1.0, 0.84, PALETTE.anthracite);
    b.box(0, baseY + 0.5, 0, 1.27, 0.52, 0.8, FUEL_INDICATOR.dizel);
    b.soft(0, baseY + 1.44, 0, 1.18, 1.0, 0.84, PALETTE.plasterLight);
  }

  // Heavy header cap profile (strictly within x ∈ [-0.98, +0.98] for full TIR cab/mirror clearance)
  const headerY = baseY + cabH;
  let roofTop = headerY + 0.42;
  if (capStyle === "aegean") {
    const c = ARCH_COLORS.aegean;
    b.soft(0, headerY + 0.14, 0, 1.88, 0.54, 0.46, c.cream);
    b.brand(0, headerY - 0.1, 0, 1.28, 0.12, 0.88);
    b.box(0, headerY + 0.45, 0, 1.94, 0.08, 1.08, c.wood);
    b.box(0, headerY + 0.53, 0, 1.96, 0.1, 1.16, c.cream);
    b.box(0, headerY + 0.61, 0, 1.86, 0.055, 1.04, c.turquoise);
    roofTop = headerY + 0.64;
  } else if (capStyle === "urban") {
    const c = ARCH_COLORS.urban;
    b.box(0, headerY + 0.14, 0, 1.88, 0.52, 0.46, c.graphite);
    b.brand(0, headerY - 0.1, 0, 1.3, 0.1, 0.9);
    b.box(0, headerY + 0.44, 0, 1.96, 0.065, 1.1, c.aluminum);
    b.box(0, headerY + 0.39, 0, 1.88, 0.04, 1.0, c.darkRecess);
    roofTop = headerY + 0.48;
  } else if (capStyle === "anatolia") {
    const c = ARCH_COLORS.anatolia;
    b.soft(0, headerY + 0.14, 0, 1.88, 0.54, 0.48, c.darkMetal);
    b.brand(0, headerY - 0.1, 0, 1.3, 0.11, 0.9);
    b.box(0, headerY + 0.44, 0, 1.84, 0.09, 1.02, c.darkWood);
    b.soft(0, headerY + 0.54, 0, 1.96, 0.12, 1.16, c.stone);
    b.box(0, headerY + 0.63, 0, 1.86, 0.06, 1.06, c.terracotta);
    roofTop = headerY + 0.66;
  } else {
    b.soft(0, headerY + 0.14, 0, 1.88, 0.54, 0.46, PALETTE.anthracite);
    b.brand(0, headerY - 0.1, 0, 1.28, 0.12, 0.88);
  }

  displayFace(b, baseY + 0.08, 0.42, 1, Math.max(2, tier), smart);
  displayFace(b, baseY + 0.08, -0.42, -1, Math.max(2, tier), smart);

  // Heavy high-flow diesel hose facing the truck bay (+X side)
  b.box(0.62, baseY + 1.16, 0.16, 0.14, 0.52, 0.2, PALETTE.slate);
  b.box(0.66, baseY + 1.2, 0.16, 0.14, 0.28, 0.14, turbo ? PALETTE.warmBrass : FUEL_INDICATOR.dizel);
  hangingHose(b, 1.14, baseY + 0.08, 0, PALETTE.anthracite, 0.056);

  const bumperCol =
    claddingStyle === "urban" ? ARCH_COLORS.urban.aluminum : PALETTE.warmBrass;
  bumperBar(b, baseY, 1.46, 1.2, 0.84, bumperCol);
  bumperBar(b, baseY, -1.46, 1.2, 0.84, bumperCol);
  islandUtilityStand(b, baseY, -0.96);

  b.signBoard({
    text: "TIR DİZEL",
    variant: "dark",
    x: 0,
    y: headerY + 0.14,
    z: 0.25,
    w: 1.74,
    h: 0.42,
    cw: 320,
    ch: 96,
    fontSize: 52,
  });

  return {
    meta: {
      roofY: roofTop,
      height: roofTop + 0.04,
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
    prestigeCanopy: Number(options.prestigeCanopy) || 0,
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
        prestigeCanopy: Number(next.prestigeCanopy) || 0,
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
