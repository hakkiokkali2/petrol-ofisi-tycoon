import * as T from "three";

// Seasonal key colors — indices match SEASON_PALETTES entries
export const FIELD_COLORS = Object.freeze({
  grain: 0xd8ac4e,
  soil: 0xa77650,
  leaf: 0x82a447,
  sunflower: 0xe6be32,
  vineyard: 0x628c44,
  orchard: 0x769458,
  foliage: 0x648444,
  pine: 0x3b6a4c,
  ridge: 0x788e88,
});

export const SEASON_KEYS = Object.freeze([
  FIELD_COLORS.grain,
  FIELD_COLORS.soil,
  FIELD_COLORS.leaf,
  FIELD_COLORS.sunflower,
  FIELD_COLORS.vineyard,
  FIELD_COLORS.orchard,
  FIELD_COLORS.foliage,
  FIELD_COLORS.pine,
  FIELD_COLORS.ridge,
]);

export const SEASON_PALETTES = Object.freeze({
  spring: Object.freeze([
    0xbacc79, // grain (young green-gold wheat)
    0x997457, // soil (damp spring earth)
    0x76ad51, // leaf (fresh greens)
    0x8eb854, // sunflower (spring sprouts)
    0x6ba14d, // vineyard (fresh vine leaves)
    0x8fb86e, // orchard (olive & spring blossom tint)
    0x74a94d, // foliage
    0x3b7252, // pine
    0x779388, // ridge
  ]),
  summer: Object.freeze([
    FIELD_COLORS.grain,
    FIELD_COLORS.soil,
    FIELD_COLORS.leaf,
    FIELD_COLORS.sunflower,
    FIELD_COLORS.vineyard,
    FIELD_COLORS.orchard,
    FIELD_COLORS.foliage,
    FIELD_COLORS.pine,
    FIELD_COLORS.ridge,
  ]),
  autumn: Object.freeze([
    0xd5a45d, // grain (harvested stubble)
    0x936748, // soil
    0x9a904e, // leaf (late season)
    0xb9863a, // sunflower (ripened golden-brown)
    0xb57c3a, // vineyard (amber-russet vine leaves)
    0x878d52, // orchard
    0xc38735, // foliage (warm autumn canopy)
    0x3c6347, // pine
    0x888984, // ridge
  ]),
  winter: Object.freeze([
    0xaba686, // grain (dormant winter field)
    0x816e60, // soil (cold earth)
    0x829085, // leaf
    0x928a74, // sunflower (dormant)
    0x7e786a, // vineyard (bare winter vines)
    0x758577, // orchard (evergreen olive muted)
    0x75806c, // foliage
    0x3f5e52, // pine (evergreen)
    0xa9b7be, // ridge (frosted winter mountains)
  ]),
});

const EARTH_BORDER = 0xc4a477;
const STONE_WALL = 0x9c9689;
const STONE_CAP = 0xb5afa1;
const WOOD_POST = 0x6b4730;
const WOOD_RAIL = 0xb38a5e;
const STRAW_BALE = 0xe4c16f;
const IRRIGATION_WATER = 0x5c8496;
const OLIVE_TRUNK = 0x6f513b;
const TRACTOR_RED = 0xc83e2b;
const TRACTOR_DARK = 0x2b343b;
const TRACTOR_CAB = 0x9bb7c4;

export function drawField(base, fine, [x, z, w, d, skew, crop]) {
  const tint = FIELD_COLORS[crop] ?? FIELD_COLORS.grain;

  // Shear in field coordinates so furrows, walls and tracks align cleanly with slanted edges.
  function shearX(localZ) {
    return (localZ * skew) / d;
  }

  function strip(batch, offset, halfWidth, halfDepth, y, color, tone = 1) {
    const shape = new T.PlaneGeometry(halfWidth * 2, halfDepth * 2).rotateX(-Math.PI / 2);
    const p = shape.attributes.position;
    for (let i = 0; i < p.count; i++) {
      p.setX(i, p.getX(i) + (p.getZ(i) * skew) / d);
    }
    batch.add(shape, x + offset, y, z, 1, 1, 1, color, 0, 0, tone);
  }

  // Base field ground & plowed headland border (visible in all quality tiers including battery)
  strip(base, 0, w, d, -0.061, tint);
  strip(base, 0, w + 0.65, d + 0.65, -0.072, EARTH_BORDER);

  // Far horizon fields keep clean low-triangle broad furrows
  const distant = Math.abs(z) > 106 || Math.abs(x) > 112;
  if (distant) {
    const step = crop === "orchard" ? 5.2 : 4.2;
    for (let i = -w + 2.2; i < w - 1.2; i += step) {
      strip(
        fine,
        i,
        crop === "sunflower" ? 0.72 : 0.54,
        d - 0.9,
        -0.053,
        tint,
        crop === "grain" ? 0.78 : crop === "sunflower" ? 1.12 : 0.68,
      );
    }
    return;
  }

  // Near & mid fields — rich crop-specific 3D texture and Anatolian border character
  if (crop === "grain") {
    for (let i = 1.2; i < 2 * w - 1; i += 4.8) {
      strip(fine, i - w, 0.52, d - 0.55, -0.055, tint, 1.2);
      for (const track of [1.25, 2.35]) {
        if (i + track < 2 * w - 0.6) {
          strip(fine, i - w + track, 0.16, d - 1.1, -0.054, tint, 0.64);
        }
      }
    }
    // Stacked round hay bales tucked inside the near grain headland
    const baleCount = w >= 12 ? 3 : 2;
    for (let b = 0; b < baleCount; b++) {
      const bz = -d * 0.45 + b * 2.5;
      const bx = x - w + 2.1 + shearX(bz);
      fine.add(
        new T.CylinderGeometry(0.56, 0.56, 1.25, 7).rotateZ(Math.PI / 2),
        bx,
        0.5,
        z + bz,
        1,
        1,
        1,
        STRAW_BALE,
        0.18 * (b - 1),
      );
    }
  } else if (crop === "soil") {
    // Deep plowed furrows + field stone cairn at corner
    for (let i = 1.2; i < 2 * w - 0.8; i += 1.85) {
      strip(fine, i - w, 0.28, d - 0.65, -0.055, tint, 0.62);
      strip(fine, i - w + 0.34, 0.22, d - 0.85, -0.05, tint, 1.12);
    }
    // Stone pile cleared from plowed earth
    for (let s = 0; s < 3; s++) {
      const sz = d * 0.55 - s * 1.15;
      const sx = x + w - 1.8 + shearX(sz) - (s % 2) * 0.5;
      fine.add(new T.OctahedronGeometry(0.55 - s * 0.08, 0), sx, 0.26, z + sz, 1.3, 0.72, 1.1, STONE_WALL, s);
    }
  } else if (crop === "sunflower") {
    // Dark leaf rows topped with bright golden-yellow 3D flower strips
    for (let i = 1.8; i < 2 * w - 1.2; i += 3.9) {
      strip(fine, i - w, 0.84, d - 0.7, -0.055, FIELD_COLORS.foliage, 0.72);
      // Raised low-poly flower-head ridge along row
      const bx = x + (i - w);
      const yaw = Math.atan2(skew, d);
      const rowLen = Math.hypot(2 * d - 2.2, (skew * (2 * d - 2.2)) / d);
      fine.box(bx, 0.24, z, 0.54, 0.34, rowLen, FIELD_COLORS.foliage, yaw, 0, 0.85);
      fine.box(bx, 0.48, z, 0.62, 0.16, rowLen * 0.98, tint, yaw, 0, 1.06);
    }
  } else if (crop === "vineyard") {
    // Trellised Anatolian vineyard rows with wooden end posts & 3D leaf canopies
    const yaw = Math.atan2(skew, d);
    const rowLen = Math.hypot(2 * d - 2.6, (skew * (2 * d - 2.6)) / d);
    const step = w >= 16 ? 4.4 : 3.8;
    for (let i = 1.8; i < 2 * w - 1.4; i += step) {
      const off = i - w;
      strip(fine, off, 0.34, d - 0.8, -0.055, FIELD_COLORS.soil, 0.84);
      fine.box(x + off, 0.54, z, 0.54, 0.66, rowLen, tint, yaw, 0, 1.0);
      // End wooden trellis stakes
      for (const frac of [-0.46, 0.46]) {
        const dz = frac * (2 * d - 2.4);
        fine.box(x + off + shearX(dz), 0.52, z + dz, 0.12, 1.04, 0.12, WOOD_POST);
      }
    }
  } else if (crop === "orchard") {
    // Gridded olive / fruit orchard + dry-stone boundary wall along one long edge
    const colStep = w >= 14 ? 6.4 : 5.4;
    const rowStep = d >= 18 ? 7.2 : 6.2;
    for (let ox = -w + 3.2; ox <= w - 2.8; ox += colStep) {
      for (let oz = -d + 3.2; oz <= d - 2.8; oz += rowStep) {
        const tx = x + ox + shearX(oz);
        const tz = z + oz;
        fine.box(tx, 0.68, tz, 0.3, 1.36, 0.3, OLIVE_TRUNK);
        fine.add(new T.OctahedronGeometry(1, 0), tx, 1.72, tz, 1.45, 1.08, 1.45, tint, (ox + oz) * 0.3);
      }
    }
  } else {
    // Vegetable / alfalfa rows + slender irrigation furrow channel
    for (let i = 1.4; i < 2 * w - 0.8; i += 2.6) {
      strip(fine, i - w, 0.68, d - 0.65, -0.055, tint, 0.52);
      strip(fine, i - w - 0.12, 0.36, d - 1.1, -0.049, tint, 1.18);
    }
    // Thin stone-lined irrigation channel along inner edge
    strip(fine, -w + 0.9, 0.28, d - 0.8, -0.048, IRRIGATION_WATER, 1.0);
  }

  // Border craft: dry-stone low walls on orchard/vineyard/soil, wooden post-and-rail fence on grain/sunflower/leaf
  const edgeYaw = Math.atan2(skew, d);
  const edgeLen = Math.hypot(2 * d - 2.0, (skew * (2 * d - 2.0)) / d);
  const sideSign = x < 0 ? -1 : 1; // place edge wall on outer side away from highway/station
  const edgeX = x + sideSign * (w + 0.22);
  if (crop === "orchard" || crop === "vineyard" || crop === "soil") {
    fine.box(edgeX, 0.28, z, 0.42, 0.56, edgeLen * 0.92, STONE_WALL, edgeYaw);
    fine.box(edgeX, 0.59, z, 0.48, 0.08, edgeLen * 0.92, STONE_CAP, edgeYaw);
  } else {
    fine.box(edgeX, 0.62, z, 0.08, 0.09, edgeLen * 0.9, WOOD_RAIL, edgeYaw);
    fine.box(edgeX, 0.3, z, 0.08, 0.08, edgeLen * 0.9, WOOD_RAIL, edgeYaw);
    const posts = Math.max(3, Math.min(6, Math.round(d / 6)));
    for (let p = 0; p < posts; p++) {
      const f = posts === 1 ? 0 : p / (posts - 1) - 0.5;
      const pz = f * (2 * d - 3.6);
      fine.box(edgeX + shearX(pz), 0.44, z + pz, 0.14, 0.88, 0.14, WOOD_POST);
    }
  }

  // Compact low-poly hedgerow shrubs (Octahedron = 8 tris instead of 20-tri Icosahedron!)
  for (let i = 0; i < 2; i++) {
    const dz = (i === 0 ? -0.48 : 0.48) * d;
    const bx = x + sideSign * (w + 0.95) + shearX(dz);
    fine.add(
      new T.OctahedronGeometry(1, 0),
      bx,
      0.34,
      z + dz,
      0.86,
      0.66,
      1.05,
      FIELD_COLORS.foliage,
      i * 1.1,
      0,
      i === 0 ? 0.88 : 1.04,
    );
  }
}

// Static low-poly parked farm tractor & hay trailer (pure countryside scenery, 0 draw calls)
export function drawParkedTractor(fine, lights, x, z, yaw = 0) {
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  function part(batch, lx, ly, lz, w, h, d, tint, tilt = 0) {
    const wx = x + lx * cos + lz * sin;
    const wz = z - lx * sin + lz * cos;
    batch.box(wx, ly, wz, w, h, d, tint, yaw, tilt);
  }
  function wheel(lx, ly, lz, radius, width) {
    const wx = x + lx * cos + lz * sin;
    const wz = z - lx * sin + lz * cos;
    fine.add(
      new T.CylinderGeometry(radius, radius, width, 7).rotateZ(Math.PI / 2),
      wx,
      ly,
      wz,
      1,
      1,
      1,
      TRACTOR_DARK,
      yaw,
    );
  }

  // Tractor engine hood, chassis & open/glazed cab
  part(fine, 0, 1.05, 0.72, 1.02, 0.76, 1.65, TRACTOR_RED);
  part(fine, 0, 0.62, 0.15, 0.88, 0.36, 2.3, TRACTOR_DARK);
  part(fine, 0, 1.68, -0.42, 1.12, 1.15, 1.06, TRACTOR_CAB);
  part(fine, 0, 2.3, -0.42, 1.24, 0.14, 1.18, TRACTOR_RED);
  part(fine, 0.36, 1.65, 1.05, 0.1, 0.72, 0.1, TRACTOR_DARK); // vertical exhaust stack
  part(lights, 0, 1.12, 1.56, 0.68, 0.18, 0.06, 0xffdf99); // warm tractor headlamps

  // Large rear tractor tires + smaller front tires
  for (const s of [-1, 1]) {
    wheel(s * 0.74, 0.66, -0.58, 0.66, 0.38);
    wheel(s * 0.62, 0.42, 1.12, 0.42, 0.24);
  }

  // Tow bar + wooden farm trailer loaded with golden hay bales
  part(fine, 0, 0.52, -1.65, 0.14, 0.12, 1.2, TRACTOR_DARK);
  part(fine, 0, 0.76, -3.55, 1.72, 0.24, 2.9, WOOD_POST);
  part(fine, 0, 1.14, -3.55, 1.78, 0.52, 2.92, WOOD_RAIL);
  part(fine, 0, 1.62, -3.55, 1.52, 0.72, 2.55, STRAW_BALE);
  for (const s of [-1, 1]) {
    wheel(s * 0.88, 0.42, -3.55, 0.42, 0.24);
  }
}

// Layered Anatolian horizon ridges (inner foothills + tall outer ranges) & diverse low-poly trees
export function drawRidgesAndWoods(base, fine, trees) {
  // Distant faceted mountain ridges — two depth tiers for rich horizon silhouette
  for (let i = 0; i < 18; i++) {
    const east = i < 10;
    const x = east ? 148 + 9 * Math.cos(i) : -44 - (i - 10) * 19;
    const z = east ? -136 + i * 31 : -144 + Math.sin(i) * 9;
    const h = 19 + (i % 4) * 5;
    base.add(
      new T.DodecahedronGeometry(1, 0),
      x,
      -5.5,
      z,
      32,
      h,
      36,
      FIELD_COLORS.ridge,
      i * 0.7,
      0,
      [0.95, 1.05, 0.86][i % 3],
    );
    // Low foreground foothill shoulder on every second ridge
    if (i % 2 === 0) {
      const fx = east ? x - 20 : x + 6;
      const fz = east ? z + 8 : z + 17;
      base.add(
        new T.OctahedronGeometry(1, 0),
        fx,
        -2.2,
        fz,
        18,
        7.5 + (i % 3) * 2,
        20,
        FIELD_COLORS.ridge,
        i * 1.1,
        0,
        1.1,
      );
    }
  }

  // Diverse Anatolian tree mix: cypress, layered pine, broad canopy oak/olive
  for (let i = 0; i < trees.length; i++) {
    const { x, z, height: h, kind } = trees[i];
    if (kind === "cypress") {
      fine.box(x, h * 0.14, z, 0.24, h * 0.28, 0.24, 0x6b4730);
      fine.add(new T.ConeGeometry(1, 1, 5, 1, true), x, h * 0.62, z, h * 0.14, h * 0.88, h * 0.14, FIELD_COLORS.pine, i, 0, 0.86);
    } else if (kind === "broad") {
      fine.box(x, h * 0.22, z, 0.34, h * 0.44, 0.34, 0x735034);
      fine.add(
        new T.OctahedronGeometry(1, 0),
        x,
        h * 0.62,
        z,
        h * 0.34,
        h * 0.36,
        h * 0.34,
        FIELD_COLORS.foliage,
        i * 0.8,
        0,
        i % 2 ? 0.94 : 1.06,
      );
    } else {
      // Two-tier Anatolian pine
      fine.box(x, h * 0.17, z, 0.3, h * 0.38, 0.3, 0x735034);
      fine.add(new T.ConeGeometry(1, 1, 5, 1, true), x, h * 0.5, z, h * 0.3, h * 0.56, h * 0.3, FIELD_COLORS.pine, i, 0, 0.96);
      fine.add(new T.ConeGeometry(1, 1, 5, 1, true), x, h * 0.78, z, h * 0.21, h * 0.48, h * 0.21, FIELD_COLORS.pine, i + 0.5, 0, 1.08);
    }
  }
}
