import * as T from "three";
import { FIELD_COLORS } from "./countrysideFields.js";

const WALL_CREAM = 0xf0e1c4;
const WALL_OCHRE = 0xe4c799;
const WALL_STONE = 0xc9bfa9;
const WALL_BARN = 0xb36a46;
const PLINTH_STONE = 0x8f8373;
const STONE_DARK = 0x756c60;
const ROOF_TILE = 0xb65232;
const ROOF_DARK = 0x8a3d2b;
const ROOF_BARN = 0x783d31;
const TIMBER = 0x5c3a27;
const TIMBER_LIGHT = 0x9b6b43;
const SHUTTER_BLUE = 0x4b7087;
const SHUTTER_GREEN = 0x4f7556;
const WINDOW_SILL = 0xf3e4c9;
const WINDOW_GLOW = 0xffcc7e;
const SILO_METAL = 0xb9c0c4;
const SILO_CAP = 0x8a959c;
const GLASS_TINT = 0xaec9d4;
const GLASS_FRAME = 0xe4e9ec;
const WATER_TANK = 0x6f8fa0;
const STRAW_BALE = 0xe4c16f;
const AWNING_RED = 0xb83c2c;
const AWNING_CREAM = 0xf4ebd9;
const WATER_BASIN = 0x5a8ca3;
const CHIMNEY_BRICK = 0x9b6245;

// Rotated local helper so every building can face roads & courtyards naturally.
function makeBuilder(x, z, s, yaw) {
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  function world(dx, dz) {
    const sx = dx * s;
    const sz = dz * s;
    return [x + sx * cos + sz * sin, z - sx * sin + sz * cos];
  }
  function part(batch, dx, y, dz, w, h, d, tint, tilt = 0) {
    const [wx, wz] = world(dx, dz);
    batch.box(wx, y * s, wz, w * s, h * s, d * s, tint, yaw, tilt);
  }
  function shape(batch, geo, dx, y, dz, sx, sy, sz, tint, extraYaw = 0, tilt = 0, tone = 1) {
    const [wx, wz] = world(dx, dz);
    batch.add(geo, wx, y * s, wz, sx * s, sy * s, sz * s, tint, yaw + extraYaw, tilt, tone);
  }
  return { part, shape, world };
}

function addGableRoof(base, fine, B, halfW, depth, wallH, pitch, wallCol, roofCol) {
  const rise = halfW * Math.tan(pitch);
  B.shape(
    base,
    new T.CylinderGeometry(1, 1, 1, 3).rotateX(Math.PI / 2).rotateZ(Math.PI),
    0,
    wallH + rise / 3,
    0,
    (halfW * 2) / Math.sqrt(3),
    (2 * rise) / 3,
    depth,
    wallCol,
  );
  const run = halfW + 0.55;
  const slopeLen = run / Math.cos(pitch) + 0.06;
  const roofDepth = depth + 0.96;
  for (const side of [-1, 1]) {
    B.part(
      base,
      (side * run) / 2,
      wallH + rise - (run * Math.tan(pitch)) / 2,
      0,
      slopeLen,
      0.26,
      roofDepth,
      roofCol,
      -side * pitch,
    );
    // Wooden fascia & eaves trim
    B.part(fine, side * run, wallH - 0.28, 0, 0.16, 0.22, roofDepth, TIMBER);
  }
  // Terracotta ridge cap beam
  B.part(base, 0, wallH + rise + 0.11, 0, 0.3, 0.22, roofDepth + 0.08, ROOF_DARK);
  return rise;
}

function addShutteredWindow(fine, lights, B, dx, y, dz, shutterCol, onSide = false) {
  if (onSide) {
    const s = dx >= 0 ? 1 : -1;
    B.part(fine, dx, y, dz, 0.14, 1.38, 1.24, TIMBER);
    B.part(lights, dx + s * 0.06, y, dz, 0.05, 1.06, 0.94, WINDOW_GLOW);
    B.part(fine, dx + s * 0.08, y - 0.68, dz, 0.28, 0.14, 1.34, WINDOW_SILL);
    return;
  }
  B.part(fine, dx, y, dz, 1.32, 1.44, 0.14, TIMBER);
  B.part(lights, dx, y, dz + 0.07, 1.02, 1.12, 0.05, WINDOW_GLOW);
  B.part(fine, dx, y, dz + 0.1, 0.08, 1.12, 0.06, TIMBER);
  B.part(fine, dx, y - 0.72, dz + 0.12, 1.48, 0.15, 0.3, WINDOW_SILL);
  // Traditional Anatolian wooden shutters flanking the frame
  for (const side of [-1, 1]) {
    B.part(fine, dx + side * 0.84, y, dz + 0.06, 0.34, 1.36, 0.08, shutterCol);
  }
}

function addChimney(base, fine, B, dx, roofTopY, dz) {
  B.part(base, dx, roofTopY + 0.75, dz, 0.68, 1.9, 0.68, CHIMNEY_BRICK);
  B.part(fine, dx, roofTopY + 1.72, dz, 0.88, 0.2, 0.88, STONE_DARK);
}

// 1. Two-story Anatolian Konak with projecting timber-braced cumba, stone plinth & courtyard wall
function drawKonak(base, fine, lights, B) {
  const half = 3.7;
  const depth = 5.2;
  const h1 = 3.05;
  const h2 = 3.0;
  const totalH = h1 + h2;

  // Stone ground plinth & lower masonry story
  B.part(base, 0, 0.36, 0, half * 2 + 0.28, 0.72, depth + 0.28, PLINTH_STONE);
  B.part(base, 0, h1 * 0.5 + 0.32, 0, half * 2, h1 - 0.32, depth, WALL_STONE);
  // Timber belt course between floors
  B.part(base, 0, h1, 0, half * 2 + 0.26, 0.26, depth + 0.26, TIMBER);
  // Upper whitewashed story + projecting front cumba bay
  B.part(base, 0, h1 + h2 * 0.5, 0, half * 2 + 0.12, h2, depth + 0.12, WALL_CREAM);
  B.part(base, 0, h1 + h2 * 0.5, depth * 0.5 + 0.42, 3.3, h2 - 0.18, 0.92, WALL_CREAM);
  // Angled timber corbel brackets supporting the projecting cumba
  for (const sx of [-1.25, 0, 1.25]) {
    B.part(fine, sx, h1 - 0.28, depth * 0.5 + 0.36, 0.18, 0.72, 0.62, TIMBER, 0);
  }
  // Cumba corner timber posts & top trim
  for (const sx of [-1.62, 1.62]) {
    B.part(fine, sx, h1 + h2 * 0.5, depth * 0.5 + 0.86, 0.16, h2 - 0.16, 0.16, TIMBER);
  }
  // Cumba mini gable roof cap
  B.part(fine, 0, totalH + 0.12, depth * 0.5 + 0.52, 3.7, 0.22, 1.22, ROOF_TILE);

  addGableRoof(base, fine, B, half + 0.08, depth + 0.12, totalH, 0.4, WALL_CREAM, ROOF_TILE);
  addChimney(base, fine, B, 2.1, totalH + 0.35, -1.1);

  // Entry door, stone steps, wooden porch canopy & warm entry lantern
  B.part(base, 0, 1.32, depth * 0.5 + 0.08, 1.48, 2.2, 0.18, TIMBER);
  B.part(fine, 0, 0.22, depth * 0.5 + 0.55, 1.9, 0.36, 0.9, PLINTH_STONE);
  B.part(fine, 0, 2.52, depth * 0.5 + 0.55, 2.15, 0.18, 1.05, ROOF_DARK);
  B.part(lights, 0.98, 2.15, depth * 0.5 + 0.22, 0.2, 0.28, 0.2, WINDOW_GLOW);

  // Ground-floor & upper-floor shuttered windows + cumba bay window trio
  for (const side of [-1, 1]) {
    addShutteredWindow(fine, lights, B, side * 2.25, 1.78, depth * 0.5 + 0.04, SHUTTER_BLUE);
    addShutteredWindow(fine, lights, B, side * 2.48, h1 + 1.56, depth * 0.5 + 0.1, SHUTTER_BLUE);
    addShutteredWindow(fine, lights, B, side * (half + 0.08), h1 + 1.56, 0, SHUTTER_BLUE, true);
  }
  // Cumba center bay warm windows
  B.part(fine, 0, h1 + 1.56, depth * 0.5 + 0.89, 2.48, 1.42, 0.12, TIMBER);
  B.part(lights, 0, h1 + 1.56, depth * 0.5 + 0.95, 2.16, 1.08, 0.05, WINDOW_GLOW);
  for (const sx of [-0.68, 0.68]) {
    B.part(fine, sx, h1 + 1.56, depth * 0.5 + 0.97, 0.09, 1.12, 0.06, TIMBER);
  }

  // Low stone courtyard garden wall with open entry path
  for (const side of [-1, 1]) {
    B.part(fine, side * (half + 1.05), 0.54, 1.5, 0.42, 1.08, 5.2, PLINTH_STONE);
    B.part(fine, side * (half + 1.05), 1.12, 1.5, 0.5, 0.1, 5.3, WINDOW_SILL);
    B.part(fine, side * 2.95, 0.54, 4.1, 3.2, 1.08, 0.42, PLINTH_STONE);
    B.part(fine, side * 1.4, 0.66, 4.1, 0.36, 1.32, 0.36, STONE_DARK); // gate piers
  }
}

// 2. Single-story Anatolian stone/plaster village cottage with shaded timber veranda & pantry wing
function drawCottage(base, fine, lights, B) {
  const half = 3.45;
  const depth = 4.9;
  const h = 3.3;

  B.part(base, 0, 0.28, 0, half * 2 + 0.24, 0.56, depth + 0.24, PLINTH_STONE);
  B.part(base, 0, h * 0.5 + 0.22, 0, half * 2, h - 0.22, depth, WALL_OCHRE);
  addGableRoof(base, fine, B, half, depth, h, 0.4, WALL_OCHRE, ROOF_TILE);
  addChimney(base, fine, B, -1.9, h + 0.2, -0.9);

  // Shaded front timber veranda (hayat) with posts, railing & lean-to tile roof
  B.part(fine, 0, 0.22, depth * 0.5 + 1.0, half * 1.72, 0.34, 1.95, PLINTH_STONE);
  B.part(fine, 0, 2.58, depth * 0.5 + 1.02, half * 1.82, 0.18, 2.15, ROOF_TILE);
  for (const px of [-2.7, -0.95, 0.95, 2.7]) {
    B.part(fine, px, 1.42, depth * 0.5 + 1.88, 0.18, 2.24, 0.18, TIMBER);
  }
  for (const side of [-1, 1]) {
    B.part(fine, side * 1.85, 0.88, depth * 0.5 + 1.88, 1.75, 0.14, 0.14, TIMBER_LIGHT);
  }

  // Side stone pantry/woodshed annex & stacked firewood
  B.part(base, half + 0.88, 1.18, -0.35, 1.76, 2.36, 2.9, WALL_STONE);
  B.part(base, half + 0.92, 2.48, -0.35, 2.02, 0.22, 3.16, ROOF_DARK, -0.18);
  B.part(fine, -(half + 0.65), 0.46, 0.4, 0.95, 0.82, 1.85, TIMBER_LIGHT); // firewood stack

  // Door, warm porch lamp & shuttered windows
  B.part(base, 0, 1.28, depth * 0.5 + 0.06, 1.38, 2.18, 0.16, TIMBER);
  B.part(lights, -0.9, 2.12, depth * 0.5 + 0.22, 0.18, 0.26, 0.18, WINDOW_GLOW);
  for (const side of [-1, 1]) {
    addShutteredWindow(fine, lights, B, side * 2.05, 1.82, depth * 0.5 + 0.04, SHUTTER_GREEN);
    addShutteredWindow(fine, lights, B, -half - 0.02, 1.82, side * 0.2, SHUTTER_GREEN, true);
  }
}

// 3. Large Anatolian Barn + Adjoining Conical-Roof Grain Silo + Open Equipment Lean-To
function drawBarnComplex(base, fine, lights, B) {
  const half = 4.25;
  const depth = 5.4;
  const h = 4.15;

  B.part(base, 0, 0.34, 0, half * 2 + 0.28, 0.68, depth + 0.28, PLINTH_STONE);
  B.part(base, 0, h * 0.5 + 0.25, 0, half * 2, h - 0.25, depth, WALL_BARN);
  addGableRoof(base, fine, B, half, depth, h, 0.42, WALL_BARN, ROOF_BARN);

  // Double-leaf braced barn doors + hayloft shutter + overhead warm lantern
  B.part(base, 0, 1.72, depth * 0.5 + 0.09, 3.85, 3.25, 0.18, TIMBER);
  for (const side of [-1, 1]) {
    B.part(fine, side * 0.9, 1.68, depth * 0.5 + 0.19, 1.68, 3.04, 0.08, 0x895334);
    B.part(fine, side * 0.9, 1.68, depth * 0.5 + 0.25, 0.18, 3.32, 0.09, 0xd4b287, side * 0.46);
    addShutteredWindow(fine, lights, B, side * (half + 0.04), 2.1, -0.4, TIMBER, true);
  }
  B.part(fine, 0, 3.55, depth * 0.5 + 0.2, 4.35, 0.24, 0.36, 0xe0c19a);
  B.part(fine, 0, 4.55, depth * 0.5 + 0.1, 1.35, 1.12, 0.16, TIMBER); // hayloft hatch
  B.part(lights, 0, 3.86, depth * 0.5 + 0.28, 0.28, 0.22, 0.22, WINDOW_GLOW);

  // Adjoining cylindrical metallic grain silo (8-sided cylinder + conical roof + chute)
  const siloX = half + 2.05;
  const siloZ = -0.6;
  B.shape(base, new T.CylinderGeometry(1.48, 1.54, 5.2, 8), siloX, 2.6, siloZ, 1, 1, 1, SILO_METAL);
  B.shape(base, new T.ConeGeometry(1.68, 1.35, 8), siloX, 5.85, siloZ, 1, 1, 1, SILO_CAP);
  // Silo rib rings & grain auger pipe connecting silo to barn loft
  for (const ry of [1.4, 3.0, 4.4]) {
    B.shape(fine, new T.CylinderGeometry(1.56, 1.56, 0.12, 8), siloX, ry, siloZ, 1, 1, 1, STONE_DARK);
  }
  B.part(fine, half + 0.9, 4.15, siloZ, 2.1, 0.22, 0.22, SILO_CAP, 0.34);

  // Opposite-side open timber lean-to shelter with stacked straw bales
  const leanX = -(half + 1.55);
  B.part(fine, leanX, 2.45, 0.1, 3.1, 0.18, 4.5, ROOF_BARN, 0.22);
  for (const pz of [-1.85, 2.05]) {
    B.part(fine, -(half + 2.95), 1.15, pz, 0.22, 2.25, 0.22, TIMBER);
  }
  B.part(fine, -(half + 1.5), 0.72, -0.5, 1.8, 1.25, 2.6, STRAW_BALE);
}

// 4. Agricultural Greenhouse (Hooped/Gable Glass-Poly Tunnel with Interior Crop Rows)
function drawGreenhouse(base, fine, lights, B) {
  const half = 3.2;
  const depth = 6.2;
  const wallH = 1.65;

  // Low masonry foundation curb
  B.part(base, 0, 0.3, 0, half * 2 + 0.2, 0.6, depth + 0.2, PLINTH_STONE);
  // Translucent-look pale cyan-glass walls & pitched canopy
  B.part(base, 0, wallH * 0.5 + 0.45, 0, half * 2, wallH - 0.3, depth, GLASS_TINT);
  addGableRoof(base, fine, B, half, depth, wallH + 0.3, 0.38, GLASS_TINT, GLASS_TINT);

  // Crisp exterior structural ribs & central door frame (cleanly flush within roof edges)
  for (let rz = -depth * 0.44; rz <= depth * 0.45; rz += 1.82) {
    for (const side of [-1, 1]) {
      B.part(fine, side * (half + 0.04), wallH * 0.5 + 0.45, rz, 0.12, wallH - 0.2, 0.14, GLASS_FRAME);
      B.part(fine, side * (half * 0.52), wallH + 0.88, rz, half * 1.06, 0.12, 0.14, GLASS_FRAME, -side * 0.38);
    }
  }
  B.part(fine, 0, 1.25, depth * 0.5 + 0.06, 1.5, 2.1, 0.14, GLASS_FRAME);

  // Subtle warm interior grow-lamp strip visible through front/sides at night + exterior seedling beds
  B.part(lights, 0, 1.35, depth * 0.5 + 0.12, 1.12, 1.55, 0.05, 0xffe4a8);
  for (const side of [-1, 1]) {
    B.part(lights, side * (half + 0.08), 1.32, 0, 0.05, 0.65, depth * 0.72, 0xffe4a8);
    // Exterior raised seedling planter beside greenhouse
    B.part(fine, side * (half + 1.0), 0.32, 0, 1.1, 0.52, depth * 0.74, TIMBER_LIGHT);
    B.part(fine, side * (half + 1.0), 0.64, 0, 0.94, 0.24, depth * 0.68, FIELD_COLORS.leaf);
  }
}

// 5. Anatolian Village Coffeehouse / Agricultural Co-op with Shaded Porch & Outdoor Tables
function drawVillageCoop(base, fine, lights, B) {
  const half = 3.9;
  const depth = 4.6;
  const h = 3.55;

  B.part(base, 0, 0.26, 0, half * 2 + 0.28, 0.52, depth + 0.28, PLINTH_STONE);
  B.part(base, 0, h * 0.5 + 0.2, 0, half * 2, h - 0.2, depth, WALL_CREAM);
  addGableRoof(base, fine, B, half, depth, h, 0.36, WALL_CREAM, ROOF_TILE);
  addChimney(base, fine, B, 2.4, h + 0.2, -1.0);

  // Deep front veranda porch with striped awning fascia (red/cream village co-op character)
  B.part(fine, 0, 0.2, depth * 0.5 + 1.2, half * 2.04, 0.32, 2.35, PLINTH_STONE);
  B.part(base, 0, 2.75, depth * 0.5 + 1.18, half * 2.1, 0.2, 2.45, ROOF_TILE);
  // Geometric traditional signboard ribbon on fascia (no extra texture!)
  B.part(fine, 0, 2.95, depth * 0.5 + 2.42, 4.4, 0.46, 0.14, AWNING_RED);
  B.part(fine, 0, 2.95, depth * 0.5 + 2.5, 3.8, 0.14, 0.06, AWNING_CREAM);

  for (const px of [-3.6, -1.2, 1.2, 3.6]) {
    B.part(fine, px, 1.5, depth * 0.5 + 2.26, 0.2, 2.45, 0.2, TIMBER);
  }
  // Wide warm village tea-house windows & double entry door
  B.part(base, 0, 1.32, depth * 0.5 + 0.06, 1.65, 2.26, 0.16, TIMBER);
  B.part(lights, 0, 1.62, depth * 0.5 + 0.16, 1.22, 1.05, 0.05, WINDOW_GLOW);
  for (const side of [-1, 1]) {
    B.part(fine, side * 2.35, 1.62, depth * 0.5 + 0.05, 2.1, 1.5, 0.14, TIMBER);
    B.part(lights, side * 2.35, 1.62, depth * 0.5 + 0.13, 1.78, 1.18, 0.05, WINDOW_GLOW);
    // Outdoor tea tables & benches on front stone patio
    B.part(fine, side * 2.35, 0.72, depth * 0.5 + 1.35, 0.95, 0.12, 0.95, TIMBER_LIGHT);
    B.part(fine, side * 2.35, 0.42, depth * 0.5 + 1.35, 0.16, 0.58, 0.16, TIMBER);
    B.part(fine, side * 2.35, 0.48, depth * 0.5 + 2.02, 1.05, 0.14, 0.34, TIMBER_LIGHT);
  }
  // Warm hanging porch lantern
  B.part(lights, 0, 2.52, depth * 0.5 + 1.65, 0.26, 0.26, 0.26, WINDOW_GLOW);
}

// 6. Rural Stone & Timber Water Tower — vertical horizon landmark for farm cluster
function drawWaterTower(base, fine, lights, B) {
  // Stone plinth foundation
  B.shape(base, new T.CylinderGeometry(2.05, 2.35, 1.2, 8), 0, 0.6, 0, 1, 1, 1, PLINTH_STONE);
  // Four sturdy steel/timber support legs + mid bracing ring
  for (const sx of [-1.15, 1.15]) {
    for (const sz of [-1.15, 1.15]) {
      B.part(fine, sx, 3.1, sz, 0.28, 4.4, 0.28, STONE_DARK);
    }
  }
  B.part(fine, 0, 3.1, 0, 2.55, 0.2, 2.55, TIMBER);
  // Central vertical water riser pipe
  B.shape(fine, new T.CylinderGeometry(0.32, 0.36, 4.6, 6), 0, 3.0, 0, 1, 1, 1, SILO_CAP);
  // Elevated cylindrical water tank + catwalk ring + conical roof cap
  B.shape(base, new T.CylinderGeometry(1.92, 1.92, 2.45, 8), 0, 6.45, 0, 1, 1, 1, WATER_TANK);
  B.shape(fine, new T.CylinderGeometry(2.18, 2.18, 0.18, 8), 0, 5.25, 0, 1, 1, 1, TIMBER);
  B.shape(base, new T.ConeGeometry(2.24, 1.25, 8), 0, 8.28, 0, 1, 1, 1, ROOF_DARK);
  // Subtle warm beacon at tower apex at night
  B.part(lights, 0, 8.95, 0, 0.28, 0.28, 0.28, WINDOW_GLOW);
}

// Public building dispatcher
export function drawVillageBuilding(base, fine, lights, entry) {
  const [x, z, s = 1, style = "cottage", yaw = 0] = entry;
  const B = makeBuilder(x, z, s, yaw);
  if (style === "konak" || style === "upper") {
    drawKonak(base, fine, lights, B);
  } else if (style === "barn") {
    drawBarnComplex(base, fine, lights, B);
  } else if (style === "greenhouse") {
    drawGreenhouse(base, fine, lights, B);
  } else if (style === "coop") {
    drawVillageCoop(base, fine, lights, B);
  } else if (style === "water_tower") {
    drawWaterTower(base, fine, lights, B);
  } else {
    drawCottage(base, fine, lights, B);
  }
}

// Village Square Landmark: Traditional arched stone fountain (köy çeşmesi), trough & shade plane tree
export function drawVillageSquare(base, fine, lights, x, z) {
  // Compact stone-paved square apron
  base.box(x, -0.056, z, 7.2, 0.025, 6.2, 0xbcb3a0, 0.08);

  // Arched Anatolian stone fountain (çeşme) + water trough
  fine.box(x - 1.4, 1.25, z - 0.8, 2.2, 2.5, 0.9, PLINTH_STONE, 0.1);
  fine.box(x - 1.4, 2.56, z - 0.8, 2.48, 0.26, 1.15, ROOF_TILE, 0.1);
  fine.box(x - 1.4, 0.42, z - 0.05, 1.9, 0.68, 0.82, STONE_DARK, 0.1);
  fine.box(x - 1.4, 0.68, z - 0.05, 1.62, 0.22, 0.56, WATER_BASIN, 0.1);
  // Warm fountain niche lamp at dusk
  lights.box(x - 1.4, 1.88, z - 0.3, 0.24, 0.24, 0.12, WINDOW_GLOW, 0.1);

  // Iconic broad village plane tree (ulu çınar) shading the square
  const tx = x + 1.8;
  const tz = z - 0.6;
  fine.box(tx, 1.35, tz, 0.56, 2.7, 0.56, TIMBER);
  fine.add(new T.OctahedronGeometry(1, 0), tx, 3.6, tz, 2.65, 1.9, 2.65, FIELD_COLORS.foliage, 0.4, 0, 1.0);
  fine.add(new T.OctahedronGeometry(1, 0), tx - 1.1, 3.1, tz + 0.8, 1.65, 1.3, 1.65, FIELD_COLORS.foliage, 1.2, 0, 0.92);
  // Wooden bench beneath the plane tree
  fine.box(tx + 0.2, 0.52, tz + 1.75, 1.85, 0.16, 0.56, TIMBER_LIGHT, -0.1);
}

// Wooden utility poles & warm village streetlights lining the dirt lane (0 PointLights!)
export function drawUtilityPoles(fine, lights, poles) {
  for (let i = 0; i < poles.length; i++) {
    const [px, pz, lamp] = poles[i];
    fine.box(px, 2.75, pz, 0.18, 5.5, 0.18, TIMBER);
    fine.box(px, 5.15, pz, 1.25, 0.12, 0.14, TIMBER_LIGHT);
    if (lamp) {
      fine.box(px, 4.78, pz + 0.38, 0.12, 0.12, 0.78, STONE_DARK);
      lights.box(px, 4.66, pz + 0.72, 0.34, 0.22, 0.34, WINDOW_GLOW);
    }
  }
}
