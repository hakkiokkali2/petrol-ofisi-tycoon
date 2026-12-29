import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

// Warm, clean stylized palette matching the 3D station aesthetic.
const C = {
  cream: 0xf7efe2,
  creamWarm: 0xf1e5d2,
  creamBright: 0xfcf7ee,
  stone: 0xd5cfc2,
  stoneDark: 0xbcb5a7,
  stoneLight: 0xe6e0d4,
  ink: 0x283742,
  slate: 0x384b58,
  slateLight: 0x526776,
  wood: 0xb77549,
  woodLight: 0xcc8f60,
  woodDark: 0x8e5633,
  terracotta: 0xb65a38,
  leaf: 0x2e7d62,
  leafMid: 0x439166,
  leafBright: 0x5ba86d,
  gold: 0xeab344,
  goldBright: 0xf5cc68,
  goldDeep: 0xc9912b,
  red: 0xc83c35,
  blueShelf: 0x4f8cb0,
  orangeShelf: 0xe48942,
  mintShelf: 0x59a68c,
  solar: 0x203e5e,
  solarFrame: 0xcbd5df,
  metal: 0x9aa6b0,
  metalLight: 0xc8d0d6,
  asphalt: 0x4a525a,
};

const GROUND_Y = 0.04;

// Per-level roof and attachment anchors so environment.js props (stars, flags,
// VIP lounge, festival bunting) sit cleanly on every market tier.
const TIER_META = [
  {
    roofY: 3.3,
    flagX: 3.1,
    flagZ: -0.2,
    starY: 3.68,
    starZ: 2.52,
    festY: 3.05,
    festW: 6.8,
    festZ: 2.32,
    vipX: 2.1,
    vipZ: -0.3,
  },
  {
    roofY: 3.66,
    flagX: 3.5,
    flagZ: -0.2,
    starY: 4.28,
    starZ: 2.6,
    festY: 3.4,
    festW: 7.8,
    festZ: 2.52,
    vipX: 2.4,
    vipZ: -0.4,
  },
  {
    roofY: 4.03,
    flagX: 4.1,
    flagZ: -0.4,
    starY: 4.74,
    starZ: 3.06,
    festY: 3.72,
    festW: 9.2,
    festZ: 2.68,
    vipX: 2.9,
    vipZ: -0.5,
  },
  {
    roofY: 4.34,
    flagX: 4.5,
    flagZ: -0.5,
    starY: 5.56,
    starZ: 3.16,
    festY: 4.02,
    festW: 10.2,
    festZ: 2.75,
    vipX: 3.2,
    vipZ: -0.6,
  },
  {
    roofY: 5.8,
    flagX: 4.8,
    flagZ: -0.6,
    starY: 6.72,
    starZ: 3.28,
    festY: 5.32,
    festW: 11.0,
    festZ: 2.86,
    vipX: 3.5,
    vipZ: -0.8,
  },
  {
    roofY: 7.11,
    flagX: 5.2,
    flagZ: -0.7,
    starY: 8.12,
    starZ: 2.95,
    festY: 6.48,
    festW: 11.6,
    festZ: 2.82,
    vipX: 3.8,
    vipZ: -0.9,
  },
  {
    roofY: 7.43,
    flagX: 5.2,
    flagZ: -2.2,
    starY: 8.24,
    starZ: 1.56,
    festY: 6.72,
    festW: 12.2,
    festZ: 2.72,
    vipX: 3.6,
    vipZ: -2.0,
  },
  {
    roofY: 7.76,
    flagX: 5.1,
    flagZ: -2.4,
    starY: 8.62,
    starZ: 1.6,
    festY: 6.92,
    festW: 12.8,
    festZ: 2.72,
    vipX: 3.8,
    vipZ: -2.2,
  },
];

export function clampMarketLevel(level) {
  const n = Math.floor(Number(level) || 1);
  return Math.max(1, Math.min(8, n));
}

export function marketMeta(level) {
  return TIER_META[clampMarketLevel(level) - 1];
}

// Lightweight geometry collector that merges all parts of a material bucket
// into one BufferGeometry for minimal draw calls.
function createBucket() {
  return { position: [], normal: [], color: [], index: [] };
}

const _mat = new T.Matrix4();
const _quat = new T.Quaternion();
const _euler = new T.Euler();
const _pos = new T.Vector3();
const _scale = new T.Vector3(1, 1, 1);
const _col = new T.Color();

function pushGeo(bucket, geo, x, y, z, colorHex, rx = 0, ry = 0, rz = 0) {
  _euler.set(rx, ry, rz);
  _quat.setFromEuler(_euler);
  _pos.set(x, y, z);
  _mat.compose(_pos, _quat, _scale);
  geo.applyMatrix4(_mat);

  const posArr = geo.attributes.position.array;
  const normArr = geo.attributes.normal.array;
  const count = geo.attributes.position.count;
  const base = bucket.position.length / 3;

  for (let i = 0; i < posArr.length; i++) bucket.position.push(posArr[i]);
  for (let i = 0; i < normArr.length; i++) bucket.normal.push(normArr[i]);

  _col.setHex(colorHex);
  for (let i = 0; i < count; i++) bucket.color.push(_col.r, _col.g, _col.b);

  if (geo.index) {
    const idx = geo.index.array;
    for (let i = 0; i < idx.length; i++) bucket.index.push(idx[i] + base);
  } else {
    for (let i = 0; i < count; i++) bucket.index.push(base + i);
  }
  geo.dispose();
}

function finalizeBucket(bucket, material, castShadow, receiveShadow) {
  if (!bucket.position.length) return null;
  const geo = new T.BufferGeometry();
  geo.setAttribute(
    "position",
    new T.Float32BufferAttribute(bucket.position, 3),
  );
  geo.setAttribute("normal", new T.Float32BufferAttribute(bucket.normal, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(bucket.color, 3));
  geo.setIndex(bucket.index);
  const mesh = new T.Mesh(geo, material);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  return mesh;
}

function createBuilder() {
  const buckets = {
    solid: createBucket(),
    brand: createBucket(),
    glass: createBucket(),
    rail: createBucket(),
    interior: createBucket(),
    led: createBucket(),
    goldLed: createBucket(),
  };

  function makeBoxGeo(w, h, d, rounded) {
    if (rounded && Math.min(w, h, d) >= 0.12) {
      const r = Math.min(0.06, Math.min(w, h, d) * 0.28);
      return new RoundedBoxGeometry(w, h, d, 1, r);
    }
    return new T.BoxGeometry(w, h, d);
  }

  function addBox(
    kind,
    x,
    y,
    z,
    w,
    h,
    d,
    c,
    rx = 0,
    ry = 0,
    rz = 0,
    rounded = false,
  ) {
    pushGeo(buckets[kind], makeBoxGeo(w, h, d, rounded), x, y, z, c, rx, ry, rz);
  }

  function addCyl(
    kind,
    x,
    y,
    z,
    rt,
    rb,
    h,
    c,
    seg = 12,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    pushGeo(
      buckets[kind],
      new T.CylinderGeometry(rt, rb, h, seg),
      x,
      y,
      z,
      c,
      rx,
      ry,
      rz,
    );
  }

  function addCone(kind, x, y, z, r, h, c, seg = 8, rx = 0, ry = 0, rz = 0) {
    pushGeo(
      buckets[kind],
      new T.ConeGeometry(r, h, seg),
      x,
      y,
      z,
      c,
      rx,
      ry,
      rz,
    );
  }

  function addBush(x, y, z, r, c = C.leaf) {
    pushGeo(buckets.solid, new T.DodecahedronGeometry(r, 0), x, y, z, c);
  }

  // Reusable architectural building blocks
  const b = {
    buckets,
    box: (x, y, z, w, h, d, c, rx, ry, rz) =>
      addBox("solid", x, y, z, w, h, d, c, rx, ry, rz, false),
    soft: (x, y, z, w, h, d, c, rx, ry, rz) =>
      addBox("solid", x, y, z, w, h, d, c, rx, ry, rz, true),
    brand: (x, y, z, w, h, d, rx, ry, rz, rounded = false) =>
      addBox("brand", x, y, z, w, h, d, 0xffffff, rx, ry, rz, rounded),
    glass: (x, y, z, w, h, d, rx, ry, rz) =>
      addBox("glass", x, y, z, w, h, d, 0xffffff, rx, ry, rz, false),
    rail: (x, y, z, w, h, d, rx, ry, rz) =>
      addBox("rail", x, y, z, w, h, d, 0xffffff, rx, ry, rz, false),
    glow: (x, y, z, w, h, d, rx, ry, rz) =>
      addBox("interior", x, y, z, w, h, d, 0xffffff, rx, ry, rz, false),
    led: (x, y, z, w, h, d, rx, ry, rz) =>
      addBox("led", x, y, z, w, h, d, 0xffffff, rx, ry, rz, false),
    goldLed: (x, y, z, w, h, d, rx, ry, rz) =>
      addBox("goldLed", x, y, z, w, h, d, 0xffffff, rx, ry, rz, false),
    cyl: (x, y, z, rt, rb, h, c, seg, rx, ry, rz) =>
      addCyl("solid", x, y, z, rt, rb, h, c, seg, rx, ry, rz),
    brandCyl: (x, y, z, rt, rb, h, seg, rx, ry, rz) =>
      addCyl("brand", x, y, z, rt, rb, h, 0xffffff, seg, rx, ry, rz),
    ledCyl: (x, y, z, rt, rb, h, seg, rx, ry, rz) =>
      addCyl("led", x, y, z, rt, rb, h, 0xffffff, seg, rx, ry, rz),
    cone: (x, y, z, r, h, c, seg, rx, ry, rz) =>
      addCone("solid", x, y, z, r, h, c, seg, rx, ry, rz),
    bush: addBush,

    // Plinth resting cleanly on GROUND_Y = 0.04
    plinth(w, d, h, topColor = C.stoneLight, edgeColor = C.stone) {
      const y = GROUND_Y + h / 2;
      b.box(0, y, 0, w, h, d, edgeColor);
      b.box(0, GROUND_Y + h - 0.025, 0, w - 0.16, 0.05, d - 0.16, topColor);
      return GROUND_Y + h;
    },

    // Recessed illuminated storefront window with interior shelf silhouettes
    windowFront(cx, cy, zFront, w, h, mullions = 1, shelfRows = 2) {
      // Dark outer frame
      b.box(cx, cy + h / 2 + 0.05, zFront + 0.02, w + 0.12, 0.1, 0.14, C.ink);
      b.box(cx, cy - h / 2 - 0.05, zFront + 0.02, w + 0.14, 0.1, 0.16, C.ink);
      for (const s of [-1, 1]) {
        b.box(cx + s * (w / 2 + 0.04), cy, zFront + 0.02, 0.09, h + 0.16, 0.14, C.ink);
      }
      // Interior illuminated backdrop (glows warmly at night)
      b.glow(cx, cy, zFront - 0.09, w - 0.06, h - 0.06, 0.04);
      // Colorful stylized product shelves inside the window
      const colors = [C.orangeShelf, C.mintShelf, C.blueShelf, C.gold, C.red];
      for (let r = 0; r < shelfRows; r++) {
        const sy = cy - h * 0.28 + (r * (h * 0.44)) / Math.max(1, shelfRows - 0.3);
        b.box(cx, sy - 0.06, zFront - 0.03, w - 0.16, 0.04, 0.12, C.woodLight);
        const items = Math.max(2, Math.floor(w * 2.1));
        for (let k = 0; k < items; k++) {
          const ix = cx - (w - 0.36) / 2 + (k / Math.max(1, items - 1)) * (w - 0.36);
          const ih = 0.14 + ((k + r) % 3) * 0.04;
          b.box(
            ix,
            sy + ih / 2 - 0.03,
            zFront - 0.02,
            Math.min(0.24, (w - 0.3) / items - 0.04),
            ih,
            0.09,
            colors[(k + r * 2) % colors.length],
          );
        }
      }
      // Glass pane in front
      b.glass(cx, cy, zFront + 0.04, w, h, 0.05);
      // Vertical mullions
      for (let m = 1; m <= mullions; m++) {
        const mx = cx - w / 2 + (w * m) / (mullions + 1);
        b.box(mx, cy, zFront + 0.06, 0.065, h, 0.07, C.ink);
      }
    },

    // Left (-X) or right (+X) side storefront window (important for isometric view!)
    windowSide(xFace, cy, cz, d, h, side = -1, mullions = 1) {
      const s = side; // -1 for -X face, +1 for +X face
      b.box(xFace + s * 0.02, cy + h / 2 + 0.05, cz, 0.14, 0.1, d + 0.12, C.ink);
      b.box(xFace + s * 0.02, cy - h / 2 - 0.05, cz, 0.16, 0.1, d + 0.14, C.ink);
      for (const e of [-1, 1]) {
        b.box(xFace + s * 0.02, cy, cz + e * (d / 2 + 0.04), 0.14, h + 0.16, 0.09, C.ink);
      }
      b.glow(xFace - s * 0.08, cy, cz, 0.04, h - 0.06, d - 0.06);
      // Interior shelf lines
      for (const ry of [-0.25, 0.18]) {
        b.box(xFace - s * 0.03, cy + ry * h, cz, 0.1, 0.05, d - 0.18, C.woodLight);
      }
      b.glass(xFace + s * 0.04, cy, cz, 0.05, h, d);
      for (let m = 1; m <= mullions; m++) {
        const mz = cz - d / 2 + (d * m) / (mullions + 1);
        b.box(xFace + s * 0.06, cy, mz, 0.07, h, 0.065, C.ink);
      }
    },

    // Entrance door assembly with warm interior glow, handles, welcome mat
    door(cx, baseY, zFront, w = 1.9, h = 2.35, luxury = false) {
      const cy = baseY + h / 2;
      const frameCol = luxury ? C.goldDeep : C.ink;
      // Outer portal frame
      b.box(cx, baseY + h + 0.07, zFront + 0.05, w + 0.24, 0.14, 0.22, frameCol);
      for (const s of [-1, 1]) {
        b.box(cx + s * (w / 2 + 0.07), cy, zFront + 0.05, 0.14, h + 0.06, 0.22, frameCol);
      }
      // Warm interior glow behind glass doors
      b.glow(cx, cy, zFront - 0.08, w - 0.08, h - 0.08, 0.04);
      // Sliding / double glass panels
      b.glass(cx, cy, zFront + 0.05, w - 0.04, h - 0.04, 0.05);
      // Center seam + handles
      b.box(cx, cy, zFront + 0.08, 0.055, h - 0.04, 0.07, frameCol);
      for (const s of [-1, 1]) {
        b.box(
          cx + s * 0.16,
          baseY + h * 0.45,
          zFront + 0.11,
          0.045,
          0.52,
          0.06,
          luxury ? C.goldBright : C.gold,
        );
      }
      // Transom light strip above door
      b.led(cx, baseY + h - 0.05, zFront + 0.11, w - 0.14, 0.06, 0.06);
      // Welcome mat on plinth/ground
      b.box(cx, baseY + 0.015, zFront + 0.48, w * 0.92, 0.03, 0.72, C.slate);
    },

    // Striped slanted fabric awning
    awning(cx, y, zFront, w, depth = 1.05, stripes = 9) {
      const sw = w / stripes;
      const tilt = 0.28;
      for (let i = 0; i < stripes; i++) {
        const sx = cx - w / 2 + sw * (i + 0.5);
        if (i % 2 === 0) {
          b.brand(sx, y, zFront + depth * 0.45, sw - 0.01, 0.08, depth, tilt);
          b.brand(sx, y - 0.2, zFront + depth * 0.93, sw - 0.01, 0.16, 0.06);
        } else {
          b.box(sx, y, zFront + depth * 0.45, sw - 0.01, 0.08, depth, C.creamBright, tilt);
          b.box(sx, y - 0.2, zFront + depth * 0.93, sw - 0.01, 0.16, 0.06, C.creamBright);
        }
      }
      // Support brackets
      for (const s of [-1, 1]) {
        b.box(cx + s * (w / 2 - 0.15), y - 0.08, zFront + depth * 0.4, 0.06, 0.06, depth * 0.85, C.ink, tilt);
      }
    },

    // Potted bush / ornamental tree
    planter(x, baseY, z, size = 0.72, tall = false, potColor = C.terracotta) {
      const ph = tall ? 0.68 : 0.52;
      b.soft(x, baseY + ph / 2, z, size, ph, size, potColor);
      b.box(x, baseY + ph - 0.04, z, size + 0.08, 0.09, size + 0.08, C.stoneLight);
      if (tall) {
        b.cyl(x, baseY + ph + 0.35, z, 0.06, 0.08, 0.7, C.woodDark, 8);
        b.bush(x, baseY + ph + 0.92, z, size * 0.62, C.leaf);
        b.bush(x + 0.16, baseY + ph + 0.78, z + 0.1, size * 0.42, C.leafMid);
      } else {
        b.bush(x, baseY + ph + size * 0.36, z, size * 0.56, C.leaf);
        b.bush(x - 0.14, baseY + ph + size * 0.44, z + 0.12, size * 0.34, C.leafBright);
      }
    },

    // Rooftop AC / HVAC unit with grille and fan top
    hvac(x, roofY, z, w = 1.15, h = 0.68, d = 0.92) {
      b.soft(x, roofY + h / 2, z, w, h, d, C.stoneLight);
      b.box(x, roofY + h + 0.02, z, w - 0.12, 0.04, d - 0.12, C.metal);
      b.cyl(x - w * 0.18, roofY + h + 0.05, z, d * 0.32, d * 0.32, 0.05, C.ink, 12);
      b.box(x + w * 0.24, roofY + h * 0.5, z + d / 2 + 0.02, w * 0.36, h * 0.55, 0.04, C.slate);
      // Duct stub
      b.box(x, roofY + 0.16, z - d / 2 - 0.18, 0.26, 0.22, 0.36, C.metal);
    },

    // Tilted solar panel module on roof
    solarPanel(x, roofY, z, w = 1.45, d = 1.05) {
      b.box(x, roofY + 0.18, z - d * 0.28, 0.08, 0.36, 0.08, C.metal);
      b.box(x, roofY + 0.09, z + d * 0.28, 0.08, 0.18, 0.08, C.metal);
      b.box(x, roofY + 0.24, z, w, 0.06, d, C.solarFrame, 0.24);
      b.box(x, roofY + 0.275, z, w - 0.1, 0.03, d - 0.1, C.solar, 0.24);
      // Cell grid lines
      b.box(x, roofY + 0.295, z, 0.025, 0.015, d - 0.12, C.solarFrame, 0.24);
      b.box(x, roofY + 0.295, z, w - 0.12, 0.015, 0.025, C.solarFrame, 0.24);
    },

    // Outdoor café/seating set (table + 2 chairs, optional umbrella)
    seatingSet(x, baseY, z, umbrella = false, light = false) {
      // Table
      b.cyl(x, baseY + 0.38, z, 0.055, 0.07, 0.76, C.ink, 8);
      b.cyl(x, baseY + 0.03, z, 0.28, 0.32, 0.06, C.ink, 10);
      b.cyl(x, baseY + 0.78, z, 0.52, 0.52, 0.065, C.woodLight, 12);
      // Two stools/chairs
      for (const s of [-1, 1]) {
        const cx = x + s * 0.68;
        b.box(cx, baseY + 0.24, z, 0.06, 0.48, 0.32, C.ink);
        b.soft(cx, baseY + 0.48, z, 0.38, 0.08, 0.38, C.wood);
        b.soft(cx + s * 0.17, baseY + 0.74, z, 0.07, 0.45, 0.36, C.wood);
      }
      if (umbrella) {
        b.cyl(x, baseY + 1.48, z, 0.04, 0.04, 1.45, C.ink, 8);
        b.cone(x, baseY + 2.28, z, 1.08, 0.42, C.creamBright, 8);
        b.brandCyl(x, baseY + 2.09, z, 1.07, 1.09, 0.08, 8);
      }
      if (light) {
        b.ledCyl(x, baseY + 0.87, z, 0.06, 0.07, 0.14, 8);
      }
    },

    // Outdoor display shelf / produce & drinks rack
    outdoorRack(x, baseY, z, w = 1.65, canopy = true) {
      b.box(x, baseY + 0.56, z, w, 1.12, 0.58, C.woodDark);
      b.box(x, baseY + 0.44, z + 0.06, w - 0.1, 0.06, 0.54, C.woodLight);
      b.box(x, baseY + 0.82, z + 0.06, w - 0.1, 0.06, 0.5, C.woodLight);
      const crateColors = [C.orangeShelf, C.leafBright, C.gold, C.red, C.blueShelf];
      const cols = Math.max(3, Math.floor(w * 2.2));
      for (let i = 0; i < cols; i++) {
        const ix = x - (w - 0.34) / 2 + (i / Math.max(1, cols - 1)) * (w - 0.34);
        b.soft(ix, baseY + 0.58, z + 0.08, 0.28, 0.2, 0.34, crateColors[i % crateColors.length]);
        b.soft(ix, baseY + 0.96, z + 0.07, 0.26, 0.2, 0.3, crateColors[(i + 2) % crateColors.length]);
      }
      if (canopy) {
        for (const s of [-1, 1]) {
          b.box(x + s * (w / 2 - 0.05), baseY + 1.38, z - 0.22, 0.06, 0.65, 0.06, C.ink);
        }
        b.brand(x, baseY + 1.66, z + 0.06, w + 0.16, 0.07, 0.74, 0.24);
      }
    },

    // Shopping cart bay with mini nested carts
    cartBay(x, baseY, z, glassRoof = false) {
      const w = 1.65,
        d = 1.25;
      b.box(x, baseY + 0.03, z, w, 0.06, d, C.stone);
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          b.box(x + sx * (w / 2 - 0.06), baseY + 0.66, z + sz * (d / 2 - 0.06), 0.07, 1.32, 0.07, C.ink);
        }
        b.box(x + sx * (w / 2 - 0.06), baseY + 0.45, z, 0.05, 0.06, d - 0.1, C.metal);
      }
      if (glassRoof) {
        b.box(x, baseY + 1.34, z, w + 0.1, 0.08, d + 0.1, C.ink);
        b.rail(x, baseY + 1.38, z, w - 0.08, 0.04, d - 0.08);
      } else {
        b.brand(x, baseY + 1.34, z, w + 0.12, 0.09, d + 0.12);
      }
      // 3 stylized nested shopping carts
      for (let i = 0; i < 3; i++) {
        const cx = x - 0.42 + i * 0.42;
        b.box(cx, baseY + 0.46, z + 0.05, 0.28, 0.34, 0.68, C.metalLight);
        b.brand(cx, baseY + 0.66, z + 0.36, 0.3, 0.07, 0.07);
        b.box(cx, baseY + 0.16, z + 0.05, 0.24, 0.12, 0.56, C.slate);
      }
    },

    // Modern low garden bollard light
    bollard(x, baseY, z) {
      b.cyl(x, baseY + 0.32, z, 0.08, 0.095, 0.64, C.ink, 8);
      b.ledCyl(x, baseY + 0.68, z, 0.075, 0.075, 0.16, 8);
      b.cyl(x, baseY + 0.78, z, 0.095, 0.095, 0.05, C.ink, 8);
    },

    // Wall sconce lamp
    sconce(x, y, z, side = "front") {
      if (side === "front") {
        b.box(x, y, z + 0.05, 0.16, 0.24, 0.12, C.ink);
        b.led(x, y - 0.02, z + 0.11, 0.11, 0.16, 0.06);
      } else {
        b.box(x - 0.05, y, z, 0.12, 0.24, 0.16, C.ink);
        b.led(x - 0.11, y - 0.02, z, 0.06, 0.16, 0.11);
      }
    },

    // Rooftop skylight lantern that glows warmly at night
    skylight(x, roofY, z, w, h, d, goldTrim = false) {
      const trim = goldTrim ? C.goldDeep : C.ink;
      b.box(x, roofY + 0.08, z, w + 0.16, 0.16, d + 0.16, trim);
      b.glow(x, roofY + 0.16 + h / 2, z, w - 0.12, h - 0.06, d - 0.12);
      b.glass(x, roofY + 0.16 + h / 2, z, w, h, d);
      b.box(x, roofY + 0.16 + h + 0.04, z, w + 0.12, 0.08, d + 0.12, trim);
      for (let i = -1; i <= 1; i++) {
        b.box(x + i * (w * 0.28), roofY + 0.16 + h / 2, z, 0.06, h + 0.04, d + 0.05, trim);
      }
    },

    // Glass balustrade along terrace edge
    railingFront(cx, baseY, z, w, h = 0.88, goldTrim = false) {
      const trim = goldTrim ? C.gold : C.ink;
      b.box(cx, baseY + 0.05, z, w, 0.1, 0.09, C.stoneDark);
      b.rail(cx, baseY + h / 2 + 0.04, z, w - 0.06, h - 0.1, 0.045);
      b.box(cx, baseY + h + 0.02, z, w + 0.04, 0.065, 0.09, trim);
      const posts = Math.max(2, Math.round(w / 1.8) + 1);
      for (let i = 0; i < posts; i++) {
        const px = cx - w / 2 + (w * i) / (posts - 1);
        b.box(px, baseY + h / 2, z, 0.065, h, 0.075, trim);
      }
    },

    railingSide(x, baseY, cz, d, h = 0.88, goldTrim = false) {
      const trim = goldTrim ? C.gold : C.ink;
      b.box(x, baseY + 0.05, cz, 0.09, 0.1, d, C.stoneDark);
      b.rail(x, baseY + h / 2 + 0.04, cz, 0.045, h - 0.1, d - 0.06);
      b.box(x, baseY + h + 0.02, cz, 0.09, 0.065, d + 0.04, trim);
      const posts = Math.max(2, Math.round(d / 1.8) + 1);
      for (let i = 0; i < posts; i++) {
        const pz = cz - d / 2 + (d * i) / (posts - 1);
        b.box(x, baseY + h / 2, pz, 0.075, h, 0.065, trim);
      }
    },
  };

  return b;
}

// Crisp canvas signage tailored to each tier's architectural identity.
function createSignBoard(spec, brandHex) {
  const canvas = document.createElement("canvas");
  canvas.width = spec.cw || 512;
  canvas.height = spec.ch || 112;
  const ctx = canvas.getContext("2d");
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;

  function paint(primaryHex) {
    const W = canvas.width,
      H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    if (spec.style === "plaza") {
      // Dark luxury slate/marble backdrop with champagne-gold trim & typography
      const grad = ctx.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0, "#1d2933");
      grad.addColorStop(0.5, "#263643");
      grad.addColorStop(1, "#1a252e");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      ctx.strokeStyle = "#f2c65e";
      ctx.lineWidth = 6;
      ctx.strokeRect(8, 8, W - 16, H - 16);

      ctx.fillStyle = primaryHex;
      ctx.fillRect(16, H - 20, W - 32, 6);

      ctx.fillStyle = "#fce4a6";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `900 ${spec.fontSize || 50}px "Segoe UI", Arial, sans-serif`;
      ctx.fillText(spec.text, W / 2, H * 0.46, W - 44);
    } else if (spec.style === "dark24") {
      // Modern 7/24 illuminated fascia with vibrant 24H pill badge
      ctx.fillStyle = "#1f2e38";
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = primaryHex;
      ctx.fillRect(0, 0, W, 10);
      ctx.fillRect(0, H - 10, W, 10);

      // 7/24 pill badge on left
      ctx.fillStyle = "#2ea376";
      ctx.beginPath();
      if (typeof ctx.roundRect === "function") {
        ctx.roundRect(20, 22, 114, H - 44, 16);
      } else {
        ctx.rect(20, 22, 114, H - 44);
      }
      ctx.fill();
      ctx.fillStyle = "#fff8e8";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = '900 40px "Segoe UI", Arial, sans-serif';
      ctx.fillText("7/24", 77, H / 2 + 2);

      // Title
      ctx.fillStyle = "#fff8ec";
      ctx.textAlign = "center";
      ctx.font = `900 ${spec.fontSize || 48}px "Segoe UI", Arial, sans-serif`;
      ctx.fillText(spec.text, (W + 130) / 2, H / 2 + 2, W - 165);
    } else if (spec.style === "super") {
      // Modern supermarket fascia with brand band and bright accent bar
      ctx.fillStyle = primaryHex;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#1e2c36";
      ctx.fillRect(0, H - 16, W, 16);
      ctx.fillStyle = "#ffd368";
      ctx.fillRect(24, H - 22, W - 48, 6);

      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `900 ${spec.fontSize || 54}px "Segoe UI", Arial, sans-serif`;
      ctx.fillText(spec.text, W / 2, H * 0.44, W - 40);
    } else if (spec.style === "badge") {
      // Compact vertical/square side blade sign
      ctx.fillStyle = primaryHex;
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "#fff4d9";
      ctx.lineWidth = 8;
      ctx.strokeRect(8, 8, W - 16, H - 16);
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `900 ${spec.fontSize || 54}px "Segoe UI", Arial, sans-serif`;
      ctx.fillText(spec.text, W / 2, H / 2 + 2, W - 24);
    } else {
      // Clean warm brand sign for mini markets (Tier 1-2)
      ctx.fillStyle = primaryHex;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#ffd15c";
      ctx.fillRect(0, H - 12, W, 12);
      ctx.fillStyle = "#fffdf8";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `900 ${spec.fontSize || 54}px "Segoe UI", Arial, sans-serif`;
      ctx.fillText(spec.text, W / 2, H * 0.46, W - 36);
    }
    tex.needsUpdate = true;
  }

  paint(brandHex);

  const mat = new T.MeshStandardMaterial({
    map: tex,
    emissive: new T.Color(0xffffff),
    emissiveMap: tex,
    emissiveIntensity: 0,
    roughness: 0.42,
  });

  const mesh = new T.Mesh(new T.PlaneGeometry(spec.w, spec.h), mat);
  mesh.position.set(spec.x, spec.y, spec.z);
  if (spec.ry) mesh.rotation.y = spec.ry;
  return { mesh, mat, tex, paint };
}

// ============================================================================
// TIER 1 — Kompakt Modern Büfe (7.4 x 4.6 m, H ~3.7 m)
// ============================================================================
function buildTier1(b) {
  const baseY = b.plinth(7.8, 5.2, 0.16, C.stoneLight, C.stone);
  const w = 7.0,
    d = 4.2,
    h = 2.86;
  const zFront = d / 2; // +2.1

  // Main warm cream body + dark skirt
  b.soft(0, baseY + h / 2, 0, w, h, d, C.cream);
  b.box(0, baseY + 0.24, 0, w + 0.06, 0.48, d + 0.06, C.slate);

  // Subtle vertical wood slats on visible -X left side
  for (let i = -2; i <= 2; i++) {
    b.box(-w / 2 - 0.04, baseY + 1.55, i * 0.72, 0.07, 2.2, 0.18, C.wood);
  }
  // Small side service window on -X
  b.windowSide(-w / 2, baseY + 1.58, 0.65, 1.5, 1.35, -1, 0);

  // Front door (center x=0) + twin shopfront windows
  b.door(0, baseY, zFront, 1.65, 2.22, false);
  b.windowFront(-2.15, baseY + 1.46, zFront, 2.05, 1.52, 1, 2);
  b.windowFront(2.15, baseY + 1.46, zFront, 2.05, 1.52, 1, 2);

  // Striped awning across front facade
  b.awning(0, baseY + 2.48, zFront, w - 0.15, 0.92, 9);

  // Clean flat dark parapet roof + small vent
  const roofY = baseY + h;
  b.soft(0, roofY + 0.12, 0, w + 0.38, 0.24, d + 0.38, C.ink);
  b.box(0, roofY + 0.25, 0, w - 0.1, 0.06, d - 0.1, C.stone);
  b.soft(-1.8, roofY + 0.46, -0.7, 0.85, 0.42, 0.75, C.metalLight);
  b.cyl(1.7, roofY + 0.42, -0.8, 0.18, 0.22, 0.36, C.metal, 10);

  // Compact fascia sign housing above awning
  b.soft(0, roofY + 0.18, zFront + 0.24, 3.8, 0.66, 0.28, C.ink);

  // Front planters (outside central walkway & sub-upgrade zone)
  b.planter(-3.15, baseY, zFront + 0.62, 0.62, false, C.terracotta);
  b.planter(3.15, baseY, zFront + 0.62, 0.62, false, C.terracotta);

  // Small trash bin at left corner
  b.cyl(-3.65, baseY + 0.36, zFront - 0.1, 0.2, 0.18, 0.68, C.slate, 10);
  b.cyl(-3.65, baseY + 0.72, zFront - 0.1, 0.22, 0.22, 0.06, C.gold, 10);

  // Warm wall sconces beside door
  b.sconce(-1.05, baseY + 1.98, zFront, "front");
  b.sconce(1.05, baseY + 1.98, zFront, "front");

  return {
    signs: [
      {
        text: "MİNİ MARKET",
        style: "mini",
        x: 0,
        y: roofY + 0.18,
        z: zFront + 0.39,
        w: 3.62,
        h: 0.56,
        fontSize: 54,
      },
    ],
    lightPos: [0, 2.75, zFront + 1.35],
    lightPower: 26,
  };
}

// ============================================================================
// TIER 2 — Şık Modern Mini Market (8.4 x 5.0 m, H ~4.2 m)
// ============================================================================
function buildTier2(b) {
  const baseY = b.plinth(9.0, 5.8, 0.18, C.stoneLight, C.stone);
  const w = 8.0,
    d = 4.6,
    h = 3.16;
  const zFront = d / 2; // +2.3

  // Front wooden deck accent strip
  b.box(0, baseY + 0.015, zFront + 0.36, w + 0.4, 0.03, 0.72, C.woodLight);

  // Main body with warm stone lower wainscoting & wood corner pilasters
  b.soft(0, baseY + h / 2, 0, w, h, d, C.cream);
  b.box(0, baseY + 0.42, 0, w + 0.08, 0.84, d + 0.08, C.stone);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      b.soft(sx * (w / 2 - 0.05), baseY + h / 2, sz * (d / 2 - 0.05), 0.36, h + 0.04, 0.36, C.wood);
    }
  }

  // Visible -X side large showcase window + wood trim
  b.windowSide(-w / 2, baseY + 1.66, 0.35, 2.25, 1.58, -1, 1);
  b.box(-w / 2 - 0.06, baseY + 2.66, 0.35, 0.18, 0.14, 2.55, C.ink);

  // Front double door + wider display windows
  b.door(0, baseY, zFront, 1.85, 2.34, false);
  b.windowFront(-2.48, baseY + 1.56, zFront, 2.32, 1.68, 1, 2);
  b.windowFront(2.48, baseY + 1.56, zFront, 2.32, 1.68, 1, 2);

  // Striped awning + center crisp dark entry canopy
  b.awning(-2.5, baseY + 2.64, zFront, 2.75, 0.96, 5);
  b.awning(2.5, baseY + 2.64, zFront, 2.75, 0.96, 5);
  b.soft(0, baseY + 2.68, zFront + 0.56, 2.3, 0.16, 1.15, C.ink);
  b.led(0, baseY + 2.59, zFront + 0.95, 2.05, 0.05, 0.08);

  // Stepped roof with raised center parapet & skylight + compact AC unit
  const roofY = baseY + h;
  b.soft(0, roofY + 0.14, 0, w + 0.42, 0.28, d + 0.42, C.ink);
  b.box(0, roofY + 0.28, 0, w - 0.1, 0.06, d - 0.1, C.stone);
  // Raised front fascia gable
  b.soft(0, roofY + 0.42, zFront - 0.08, 4.9, 0.68, 0.68, C.creamWarm);
  b.box(0, roofY + 0.78, zFront - 0.08, 5.1, 0.12, 0.78, C.ink);
  b.brand(0, roofY + 0.14, zFront + 0.23, w + 0.44, 0.1, 0.06);

  b.skylight(0, roofY + 0.28, -0.55, 2.2, 0.34, 1.3);
  b.hvac(-2.45, roofY + 0.28, -0.85, 1.05, 0.58, 0.82);

  // Outdoor produce stand on left front & cold beverage fridge on right front
  b.outdoorRack(-2.95, baseY, zFront + 0.62, 1.45, false);
  b.soft(3.3, baseY + 0.62, zFront + 0.55, 0.85, 1.24, 0.62, C.creamBright);
  b.glass(3.3, baseY + 0.68, zFront + 0.87, 0.68, 0.86, 0.05);
  b.glow(3.3, baseY + 0.68, zFront + 0.8, 0.62, 0.78, 0.04);
  b.brand(3.3, baseY + 1.18, zFront + 0.6, 0.88, 0.16, 0.66);

  // Potted mini trees at corners
  b.planter(-4.05, baseY, zFront + 0.35, 0.64, true, C.wood);
  b.planter(4.05, baseY, zFront + 0.35, 0.64, true, C.wood);

  b.sconce(-1.12, baseY + 2.08, zFront, "front");
  b.sconce(1.12, baseY + 2.08, zFront, "front");
  b.sconce(-w / 2, baseY + 2.1, -1.25, "left");

  return {
    signs: [
      {
        text: "EKSPRES MARKET",
        style: "mini",
        x: 0,
        y: roofY + 0.42,
        z: zFront + 0.28,
        w: 4.55,
        h: 0.62,
        fontSize: 46,
      },
    ],
    lightPos: [0, 3.0, zFront + 1.45],
    lightPower: 34,
  };
}

// ============================================================================
// TIER 3 — 7/24 İstasyon Marketi (9.8 x 5.6 m, H ~4.7 m)
// ============================================================================
function buildTier3(b) {
  const baseY = b.plinth(10.8, 7.0, 0.2, C.stoneLight, C.stone);
  const w = 9.4,
    d = 5.0,
    h = 3.45;
  const zMid = -0.1;
  const zFront = zMid + d / 2; // +2.4

  // Main expanded body
  b.soft(0, baseY + h / 2, zMid, w, h, d, C.cream);
  b.box(0, baseY + 0.34, zMid, w + 0.08, 0.68, d + 0.08, C.slate);

  // Modern architectural dark frames on left & right wings + warm wood upper band
  for (const s of [-1, 1]) {
    b.box(s * (w / 2 - 0.14), baseY + h / 2, zFront + 0.06, 0.34, h + 0.08, 0.36, C.ink);
    b.box(s * (w / 2 - 0.14), baseY + h / 2, zMid - d / 2 - 0.04, 0.34, h + 0.08, 0.28, C.ink);
  }
  b.box(0, baseY + h - 0.28, zMid, w + 0.12, 0.38, d + 0.12, C.wood);

  // Double storefront windows on front + large dual window on -X side
  b.door(0, baseY, zFront, 2.05, 2.42, false);
  b.windowFront(-2.85, baseY + 1.54, zFront, 2.85, 1.92, 2, 3);
  b.windowFront(2.85, baseY + 1.54, zFront, 2.85, 1.92, 2, 3);
  b.windowSide(-w / 2, baseY + 1.58, zMid + 0.3, 3.0, 1.85, -1, 2);

  // Clean overhanging fascia canopy with warm under-LED strip
  const roofY = baseY + h;
  b.soft(0, roofY + 0.16, zMid + 0.35, w + 0.56, 0.34, d + 1.15, C.ink);
  b.brand(0, roofY + 0.18, zFront + 0.94, w + 0.58, 0.16, 0.08);
  b.brand(-w / 2 - 0.29, roofY + 0.18, zMid + 0.35, 0.08, 0.16, d + 1.16);
  // Warm under-canopy LED strip
  b.led(0, roofY - 0.02, zFront + 0.72, w - 0.2, 0.055, 0.08);
  b.led(-w / 2 - 0.18, roofY - 0.02, zMid + 0.35, 0.08, 0.055, d + 0.6);

  // Raised roof fascia box for illuminated 7/24 sign
  b.soft(0, roofY + 0.52, zFront + 0.34, 5.8, 0.76, 0.58, C.ink);

  // Twin rooftop AC / HVAC units + central skylight
  b.box(0, roofY + 0.34, zMid, w - 0.1, 0.06, d - 0.1, C.stone);
  b.hvac(-3.1, roofY + 0.36, zMid - 0.95, 1.25, 0.68, 0.92);
  b.hvac(-1.6, roofY + 0.36, zMid - 0.95, 1.1, 0.62, 0.88);
  b.skylight(1.5, roofY + 0.36, zMid - 0.65, 2.8, 0.42, 1.45);

  // Left-front outdoor display shelves with mini canopy
  b.outdoorRack(-3.45, baseY, zFront + 0.72, 1.85, true);

  // Right-front cozy outdoor seating corner (kept clear of sub-upgrade x=1.25..2.33)
  b.seatingSet(3.85, baseY, zFront + 0.88, false, true);
  b.planter(4.95, baseY, zFront + 0.35, 0.62, true, C.terracotta);
  b.planter(-4.85, baseY, zFront + 0.35, 0.62, true, C.terracotta);

  // Side vertical "24H" blade sign housing on -X corner
  b.box(-w / 2 - 0.42, baseY + 2.45, zFront - 0.15, 0.72, 0.76, 0.16, C.ink);

  // Wall sconces
  b.sconce(-1.28, baseY + 2.12, zFront, "front");
  b.sconce(1.28, baseY + 2.12, zFront, "front");
  b.sconce(-w / 2, baseY + 2.15, zMid - 1.65, "left");

  return {
    signs: [
      {
        text: "MARKET",
        style: "dark24",
        x: 0,
        y: roofY + 0.52,
        z: zFront + 0.64,
        w: 5.5,
        h: 0.66,
        fontSize: 54,
      },
      {
        text: "24H",
        style: "badge",
        x: -w / 2 - 0.42,
        y: baseY + 2.45,
        z: zFront - 0.06,
        w: 0.62,
        h: 0.64,
        cw: 160,
        ch: 160,
        fontSize: 64,
      },
    ],
    lightPos: [0, 3.3, zFront + 1.55],
    lightPower: 42,
  };
}

// ============================================================================
// TIER 4 — Genişlemiş 7/24 İstasyon Marketi & Köşe Terası (10.8 x 6.0 m, H ~5.3 m)
// ============================================================================
function buildTier4(b) {
  const baseY = b.plinth(12.2, 7.8, 0.22, C.stoneLight, C.stone);
  const w = 10.4,
    d = 5.4,
    h = 3.72;
  const zMid = -0.25;
  const zFront = zMid + d / 2; // +2.45

  // Wooden terrace decks on left & right front corners
  b.box(-3.95, baseY + 0.02, zFront + 0.92, 3.4, 0.04, 1.75, C.woodLight);
  b.box(4.15, baseY + 0.02, zFront + 0.95, 3.1, 0.04, 1.8, C.woodLight);

  // Main building volume
  b.soft(0, baseY + h / 2, zMid, w, h, d, C.cream);
  b.box(0, baseY + 0.36, zMid, w + 0.1, 0.72, d + 0.1, C.slate);

  // Signature raised modern wood-lined entry portal framing the entrance
  const portalH = h + 0.72;
  b.soft(0, baseY + portalH - 0.2, zFront + 0.35, 3.5, 0.4, 1.35, C.ink);
  b.box(0, baseY + portalH - 0.42, zFront + 0.35, 3.15, 0.08, 1.22, C.woodLight);
  for (const s of [-1, 1]) {
    b.soft(s * 1.62, baseY + portalH / 2, zFront + 0.22, 0.28, portalH, 1.05, C.ink);
    b.box(s * 1.46, baseY + (portalH - 0.4) / 2, zFront + 0.22, 0.06, portalH - 0.45, 0.96, C.wood);
    b.led(s * 1.62, baseY + portalH / 2, zFront + 0.76, 0.06, portalH - 0.6, 0.05);
  }
  // Portal entry door
  b.door(0, baseY, zFront, 2.25, 2.52, false);

  // Floor-to-ceiling twin storefront windows
  b.windowFront(-3.42, baseY + 1.64, zFront, 3.05, 2.2, 2, 3);
  b.windowFront(3.42, baseY + 1.64, zFront, 3.05, 2.2, 2, 3);

  // Wrap-around L-corner window on visible -X facade + decorative vertical wood fins
  b.windowSide(-w / 2, baseY + 1.64, zMid + 0.75, 3.25, 2.15, -1, 2);
  for (let i = 0; i < 4; i++) {
    b.box(-w / 2 - 0.06, baseY + 1.9, zMid - 1.25 - i * 0.36, 0.1, 2.8, 0.1, C.wood);
  }

  // Deep fascia overhang + full perimeter warm LED strip
  const roofY = baseY + h;
  b.soft(0, roofY + 0.18, zMid + 0.25, w + 0.64, 0.36, d + 1.05, C.ink);
  b.brand(0, roofY + 0.22, zFront + 0.79, w + 0.66, 0.14, 0.07);
  b.brand(-w / 2 - 0.33, roofY + 0.22, zMid + 0.25, 0.07, 0.14, d + 1.06);
  b.led(0, roofY - 0.02, zFront + 0.65, w + 0.1, 0.055, 0.08);
  b.led(-w / 2 - 0.2, roofY - 0.02, zMid + 0.25, 0.08, 0.055, d + 0.5);

  // Rooftop HVAC screen, twin HVAC units, and long illuminated skylight
  b.box(0, roofY + 0.36, zMid, w - 0.12, 0.06, d - 0.12, C.stone);
  b.hvac(-3.55, roofY + 0.38, zMid - 1.15, 1.3, 0.72, 0.95);
  b.hvac(-1.95, roofY + 0.38, zMid - 1.15, 1.3, 0.72, 0.95);
  // Slatted privacy screen around HVAC
  for (let i = 0; i < 9; i++) {
    b.box(-4.35 + i * 0.41, roofY + 0.82, zMid - 0.55, 0.12, 0.85, 0.06, C.wood);
  }
  b.skylight(1.85, roofY + 0.38, zMid - 0.75, 3.6, 0.48, 1.55);

  // Sign box perched on top of portal
  b.soft(0, baseY + portalH + 0.34, zFront + 0.42, 6.2, 0.78, 0.54, C.ink);

  // Left-front: double outdoor display rack + colorful mini awning
  b.outdoorRack(-3.8, baseY + 0.04, zFront + 0.82, 2.25, true);

  // Right-front: wooden pergola seating nook with warm hanging light
  const px = 4.2,
    pz = zFront + 1.02;
  for (const sx of [-1.25, 1.25]) {
    for (const sz of [-0.72, 0.72]) {
      b.box(px + sx, baseY + 1.28, pz + sz, 0.11, 2.52, 0.11, C.woodDark);
    }
  }
  for (let i = -3; i <= 3; i++) {
    b.box(px + i * 0.42, baseY + 2.56, pz, 0.12, 0.1, 1.72, C.woodLight);
  }
  b.led(px, baseY + 2.46, pz, 1.8, 0.05, 0.08);
  b.seatingSet(px, baseY + 0.04, pz, false, true);

  // Planters + garden bollards
  b.planter(-5.45, baseY, zFront + 0.6, 0.68, true, C.wood);
  b.planter(5.55, baseY, zFront + 0.1, 0.68, true, C.wood);
  b.bollard(-2.15, baseY, zFront + 1.55);
  b.bollard(2.85, baseY, zFront + 1.55);

  // Illuminated vertical corner totem on -X
  b.soft(-w / 2 - 0.48, baseY + 2.25, zFront + 0.15, 0.55, 1.45, 0.22, C.ink);

  return {
    signs: [
      {
        text: "İSTASYON MARKET",
        style: "dark24",
        x: 0,
        y: baseY + portalH + 0.34,
        z: zFront + 0.7,
        w: 5.9,
        h: 0.68,
        fontSize: 42,
      },
      {
        text: "AÇIK",
        style: "badge",
        x: -w / 2 - 0.48,
        y: baseY + 2.25,
        z: zFront + 0.27,
        w: 0.46,
        h: 1.25,
        cw: 128,
        ch: 256,
        fontSize: 44,
      },
    ],
    lightPos: [0, 3.65, zFront + 1.65],
    lightPower: 52,
  };
}

// ============================================================================
// TIER 5 — Yüksek Tavanlı Modern Süpermarket (11.4 x 6.4 m, H ~6.6 m)
// ============================================================================
function buildTier5(b) {
  const baseY = b.plinth(12.6, 8.2, 0.24, C.stoneLight, C.stone);
  const w = 11.2,
    d = 6.0,
    h = 5.15;
  const zMid = -0.5;
  const zFront = zMid + d / 2; // +2.5

  // Broad entry steps on front
  b.box(0, GROUND_Y + 0.08, zFront + 1.62, 3.8, 0.16, 0.42, C.stone);
  b.box(0, GROUND_Y + 0.16, zFront + 1.25, 3.4, 0.14, 0.42, C.stoneLight);

  // High-ceiling double-height gallery body
  b.soft(0, baseY + h / 2, zMid, w, h, d, C.creamBright);
  b.box(0, baseY + 0.38, zMid, w + 0.12, 0.76, d + 0.12, C.slate);

  // Strong corner piers with warm wood cladding
  for (const s of [-1, 1]) {
    b.soft(s * (w / 2 - 0.22), baseY + h / 2, zFront - 0.08, 0.72, h + 0.06, 0.76, C.ink);
    b.box(s * (w / 2 - 0.22), baseY + h / 2, zFront + 0.32, 0.44, h - 0.4, 0.08, C.wood);
  }

  // Lower-level panoramic storefront + grand central automatic doors
  b.door(0, baseY, zFront, 2.45, 2.65, false);
  b.windowFront(-3.45, baseY + 1.62, zFront, 3.55, 2.35, 2, 3);
  b.windowFront(3.45, baseY + 1.62, zFront, 3.55, 2.35, 2, 3);

  // Mid-height architectural canopy separating lower & upper clerestory glass
  b.soft(0, baseY + 2.95, zFront + 0.56, w + 0.36, 0.22, 1.32, C.ink);
  b.box(0, baseY + 2.83, zFront + 0.52, w + 0.12, 0.06, 1.15, C.woodLight);
  b.led(0, baseY + 2.82, zFront + 1.12, w + 0.12, 0.06, 0.08);
  b.brand(0, baseY + 2.97, zFront + 1.23, w + 0.38, 0.1, 0.06);

  // Upper clerestory full-width gallery windows (dramatic double-height supermarket feel!)
  b.windowFront(0, baseY + 4.12, zFront, w - 1.35, 1.55, 5, 1);

  // Visible -X side facade: lower + upper gallery windows & vertical wood brise-soleil louvers
  b.windowSide(-w / 2, baseY + 1.62, zMid + 0.9, 3.4, 2.3, -1, 2);
  b.windowSide(-w / 2, baseY + 4.1, zMid + 0.35, 4.4, 1.48, -1, 3);
  for (let i = 0; i < 6; i++) {
    b.box(-w / 2 - 0.1, baseY + 2.7, zMid - 1.1 - i * 0.36, 0.14, 4.7, 0.09, C.wood);
  }

  // Sweeping modern winged roof with warm wood soffit & dual LED strip!
  const roofY = baseY + h;
  b.soft(0, roofY + 0.2, zMid + 0.3, w + 0.85, 0.34, d + 1.45, C.ink, -0.05);
  b.box(0, roofY + 0.01, zFront + 0.45, w + 0.55, 0.07, 1.35, C.woodLight, -0.05);
  b.brand(0, roofY + 0.25, zFront + 1.03, w + 0.88, 0.16, 0.08);
  b.led(0, roofY + 0.05, zFront + 0.98, w + 0.65, 0.07, 0.08);
  b.led(-w / 2 - 0.36, roofY + 0.05, zMid + 0.3, 0.08, 0.07, d + 1.1);

  // Rooftop raised monitor skylight + HVAC + first solar panel array!
  b.skylight(0, roofY + 0.32, zMid - 0.45, 5.2, 0.62, 1.75);
  b.hvac(-3.9, roofY + 0.3, zMid - 1.75, 1.35, 0.72, 0.98);
  for (let i = 0; i < 3; i++) {
    b.solarPanel(1.3 + i * 1.55, roofY + 0.3, zMid - 1.85, 1.35, 1.05);
  }

  // Prominent rooftop fascia sign cabinet
  b.soft(0, roofY + 0.66, zFront + 0.55, 6.9, 0.92, 0.46, C.ink);

  // Left-front: Shopping cart bay + outdoor promo rack
  b.cartBay(-4.55, baseY, zFront + 1.08, false);
  b.outdoorRack(-2.55, baseY, zFront + 0.75, 1.45, false);

  // Right-front: Umbrella café seating + wooden bench + planters + garden bollards
  b.seatingSet(4.55, baseY, zFront + 1.15, true, true);
  b.planter(-5.75, baseY, zFront + 0.2, 0.72, true, C.stoneDark);
  b.planter(5.75, baseY, zFront + 0.2, 0.72, true, C.stoneDark);
  for (const bx of [-2.4, 2.95, 5.8]) {
    b.bollard(bx, baseY, zFront + 1.65);
  }

  return {
    signs: [
      {
        text: "SÜPER MARKET",
        style: "super",
        x: 0,
        y: roofY + 0.66,
        z: zFront + 0.79,
        w: 6.55,
        h: 0.8,
        fontSize: 56,
      },
    ],
    lightPos: [0, 4.4, zFront + 1.85],
    lightPower: 64,
  };
}

// ============================================================================
// TIER 6 — İki Katlı Modern Süpermarket (12.0 x 6.8 m, H ~7.7 m)
// ============================================================================
function buildTier6(b) {
  const baseY = b.plinth(13.0, 8.4, 0.26, C.stoneLight, C.stone);
  const w = 11.8,
    d = 6.2,
    h1 = 3.25,
    h2 = 2.92;
  const zMid = -0.6;
  const zFront = zMid + d / 2; // +2.5

  // Illuminated entry steps
  b.box(0, GROUND_Y + 0.09, zFront + 1.68, 4.2, 0.18, 0.42, C.stoneDark);
  b.box(0, GROUND_Y + 0.18, zFront + 1.3, 3.8, 0.16, 0.42, C.stoneLight);
  b.led(0, GROUND_Y + 0.22, zFront + 1.52, 3.6, 0.04, 0.05);

  // ---- FLOOR 1 ----
  b.soft(0, baseY + h1 / 2, zMid, w, h1, d, C.cream);
  b.box(0, baseY + 0.34, zMid, w + 0.12, 0.68, d + 0.12, C.slate);

  // Brand-framed grand entrance vestibule
  b.soft(0, baseY + 1.48, zFront + 0.22, 3.2, 2.96, 0.65, C.ink);
  b.brand(0, baseY + 2.86, zFront + 0.56, 3.24, 0.22, 0.08);
  b.door(0, baseY, zFront + 0.42, 2.48, 2.6, false);

  // Floor 1 wide storefronts + wrap-around -X window
  b.windowFront(-3.72, baseY + 1.56, zFront, 3.65, 2.28, 2, 3);
  b.windowFront(3.72, baseY + 1.56, zFront, 3.65, 2.28, 2, 3);
  b.windowSide(-w / 2, baseY + 1.56, zMid + 0.65, 3.85, 2.25, -1, 2);

  // Mid-floor slab & overhanging balcony deck
  const floor2Y = baseY + h1;
  b.soft(0, floor2Y + 0.14, zMid + 0.38, w + 0.48, 0.28, d + 1.18, C.ink);
  b.box(0, floor2Y + 0.3, zFront + 0.32, w + 0.15, 0.05, 1.0, C.woodLight);
  b.led(0, floor2Y - 0.02, zFront + 0.88, w + 0.28, 0.06, 0.08);
  b.led(-w / 2 - 0.2, floor2Y - 0.02, zMid + 0.38, 0.08, 0.06, d + 0.9);

  // ---- FLOOR 2 (Cantilevered side wings + recessed glass gallery + balcony!) ----
  const f2Base = floor2Y + 0.28;
  // Main 2nd floor core
  b.soft(0, f2Base + h2 / 2, zMid - 0.22, w - 0.3, h2, d - 0.55, C.creamBright);
  // Warm wood-clad projecting side bays on left & right
  for (const s of [-1, 1]) {
    b.soft(s * 4.35, f2Base + h2 / 2, zFront - 0.12, 2.9, h2 + 0.04, 1.35, C.wood);
    b.windowFront(s * 4.35, f2Base + h2 * 0.52, zFront + 0.55, 2.05, 1.82, 1, 2);
    // Vertical architectural LED strip on outer edges
    b.led(s * 5.84, f2Base + h2 / 2, zFront + 0.52, 0.07, h2 - 0.3, 0.07);
  }
  // Center recessed panoramic 2nd-floor glass curtain wall
  b.windowFront(0, f2Base + h2 * 0.52, zFront - 0.46, 5.4, 2.15, 3, 2);
  // Front glass balcony railing across center opening + balcony plants
  b.railingFront(0, f2Base, zFront + 0.84, 5.65, 0.85, false);
  b.planter(-2.45, f2Base, zFront + 0.46, 0.52, false, C.stoneDark);
  b.planter(2.45, f2Base, zFront + 0.46, 0.52, false, C.stoneDark);

  // Visible -X side 2nd-floor panoramic window + sleek fins
  b.windowSide(-w / 2 + 0.15, f2Base + h2 * 0.52, zMid + 0.2, 4.1, 1.92, -1, 3);
  for (let i = 0; i < 4; i++) {
    b.box(-w / 2 - 0.02, f2Base + h2 / 2, zMid - 2.05 - i * 0.36, 0.12, h2, 0.09, C.ink);
  }

  // ---- ROOF & CROWN ----
  const roofY = f2Base + h2;
  b.soft(0, roofY + 0.18, zMid + 0.05, w + 0.55, 0.36, d + 0.72, C.ink);
  b.brand(0, roofY + 0.24, zFront + 0.44, w + 0.58, 0.14, 0.08);
  b.led(0, roofY - 0.01, zFront + 0.38, w + 0.35, 0.065, 0.08);
  b.led(-w / 2 - 0.24, roofY - 0.01, zMid + 0.05, 0.08, 0.065, d + 0.5);

  // Rooftop illuminated cube skylight + solar array + HVAC
  b.skylight(0, roofY + 0.36, zMid - 0.35, 4.6, 0.74, 2.05);
  for (let i = 0; i < 3; i++) {
    b.solarPanel(2.95 + i * 1.15, roofY + 0.36, zMid - 1.9, 1.02, 0.95);
  }
  b.hvac(-4.1, roofY + 0.36, zMid - 1.85, 1.35, 0.72, 0.95);

  // Upper illuminated fascia sign
  b.soft(0, roofY + 0.68, zFront + 0.18, 7.4, 0.96, 0.48, C.ink);
  b.goldLed(0, roofY + 1.18, zFront + 0.34, 7.3, 0.06, 0.06);

  // Outdoor amenities: Glass-roofed cart bay + shaded seating terrace + bollard lights
  b.cartBay(-4.75, baseY, zFront + 1.15, true);
  b.seatingSet(4.65, baseY, zFront + 1.18, true, true);
  b.planter(-5.95, baseY, zFront + 0.25, 0.72, true, C.stoneDark);
  b.planter(5.95, baseY, zFront + 0.25, 0.72, true, C.stoneDark);
  for (const bx of [-3.3, -2.15, 2.95, 5.95]) {
    b.bollard(bx, baseY, zFront + 1.72);
  }

  return {
    signs: [
      {
        text: "SÜPER MARKET 24H",
        style: "super",
        x: 0,
        y: roofY + 0.68,
        z: zFront + 0.43,
        w: 7.05,
        h: 0.84,
        fontSize: 48,
      },
    ],
    lightPos: [0, 4.9, zFront + 2.0],
    lightPower: 76,
  };
}

// ============================================================================
// TIER 7 — Lüks Cam Teraslı Market Plaza (12.6 x 7.4 m, H ~8.9 m)
// ============================================================================
function buildTier7(b) {
  const baseY = b.plinth(13.4, 8.8, 0.28, C.creamWarm, C.stoneDark);
  const w = 12.4,
    d = 6.6,
    h1 = 3.42,
    h2 = 2.95;
  const zMid = -0.8;
  const zFront = zMid + d / 2; // +2.5

  // Grand marble-like entry stairs with subtle step LEDs
  b.box(0, GROUND_Y + 0.1, zFront + 1.78, 4.8, 0.2, 0.44, C.stoneDark);
  b.box(0, GROUND_Y + 0.2, zFront + 1.38, 4.4, 0.18, 0.44, C.creamWarm);
  b.goldLed(0, GROUND_Y + 0.24, zFront + 1.6, 4.2, 0.045, 0.05);

  // ---- FLOOR 1 — Luxury Plaza Podium ----
  b.soft(0, baseY + h1 / 2, zMid, w, h1, d, C.creamBright);
  b.box(0, baseY + 0.32, zMid, w + 0.12, 0.64, d + 0.12, C.ink);

  // Champagne-gold architectural entrance colonnade + glass canopy
  b.door(0, baseY, zFront, 2.75, 2.85, true);
  for (const s of [-1, 1]) {
    b.cyl(s * 1.62, baseY + h1 / 2, zFront + 0.55, 0.16, 0.18, h1, C.goldDeep, 12);
    b.cyl(s * 1.62, baseY + h1 - 0.12, zFront + 0.55, 0.22, 0.18, 0.24, C.goldBright, 12);
  }
  b.box(0, baseY + 3.05, zFront + 0.68, 3.85, 0.14, 1.45, C.ink);
  b.rail(0, baseY + 3.14, zFront + 0.68, 3.55, 0.05, 1.2);
  b.goldLed(0, baseY + 2.96, zFront + 1.36, 3.65, 0.055, 0.06);

  // Tall luxury display windows on Floor 1
  b.windowFront(-3.92, baseY + 1.7, zFront, 3.85, 2.55, 2, 3);
  b.windowFront(3.92, baseY + 1.7, zFront, 3.85, 2.55, 2, 3);
  // Rhythmic gold-trimmed vertical fins + tall curtain glass on -X facade
  b.windowSide(-w / 2, baseY + 1.7, zMid + 0.4, 4.8, 2.55, -1, 3);
  for (let i = 0; i < 6; i++) {
    b.box(-w / 2 - 0.08, baseY + h1 / 2, zFront - 0.5 - i * 1.15, 0.14, h1, 0.1, C.goldDeep);
  }

  // ---- FLOOR 2 — Recessed Glass Gallery + Spacious Glass Sky Terrace! ----
  const floor2Y = baseY + h1;
  b.soft(0, floor2Y + 0.16, zMid + 0.25, w + 0.55, 0.32, d + 1.05, C.ink);
  b.goldLed(0, floor2Y + 0.02, zFront + 0.78, w + 0.45, 0.06, 0.07);
  b.goldLed(-w / 2 - 0.26, floor2Y + 0.02, zMid + 0.25, 0.07, 0.06, d + 0.9);

  const f2Base = floor2Y + 0.32;
  // Wood-decked upper terrace spanning front & wrapping around -X corner
  b.box(0, f2Base + 0.03, zFront - 0.25, w + 0.1, 0.06, 2.0, C.woodLight);

  // Recessed 2nd floor luxury glass pavilion (leaves ~1.7m open front glass terrace!)
  const f2W = w - 1.1,
    f2D = d - 1.9,
    f2Z = zMid - 0.95;
  const f2Front = f2Z + f2D / 2; // +0.6
  b.soft(0, f2Base + h2 / 2, f2Z, f2W, h2, f2D, C.cream);
  b.windowFront(0, f2Base + h2 * 0.5, f2Front, f2W - 1.2, 2.32, 5, 2);
  b.windowSide(-f2W / 2, f2Base + h2 * 0.5, f2Z + 0.15, f2D - 0.9, 2.32, -1, 2);

  // Vertical champagne-gold accents flanking 2nd floor
  for (const s of [-1, 1]) {
    b.soft(s * (f2W / 2 - 0.18), f2Base + h2 / 2, f2Front + 0.05, 0.52, h2 + 0.04, 0.52, C.ink);
    b.goldLed(s * (f2W / 2 - 0.18), f2Base + h2 / 2, f2Front + 0.33, 0.07, h2 - 0.3, 0.05);
  }

  // Open GLASS TERRACE along entire front & left corner (with pergola + café seating!)
  b.railingFront(0, f2Base, zFront + 0.68, w + 0.25, 0.92, true);
  b.railingSide(-w / 2 - 0.12, f2Base, zFront - 0.25, 1.88, 0.92, true);
  b.railingSide(w / 2 + 0.12, f2Base, zFront - 0.25, 1.88, 0.92, true);

  // Terrace seating & sleek wooden pergola on left terrace wing
  b.seatingSet(-3.8, f2Base + 0.06, zFront - 0.22, false, true);
  b.seatingSet(3.8, f2Base + 0.06, zFront - 0.22, true, true);
  // Sleek pergola beams over left terrace
  for (const sx of [-5.2, -2.35]) {
    b.box(sx, f2Base + 1.38, zFront + 0.42, 0.11, 2.68, 0.11, C.ink);
  }
  for (let i = 0; i < 6; i++) {
    b.box(-5.2 + i * 0.57, f2Base + 2.74, zFront - 0.28, 0.1, 0.11, 1.65, C.woodLight);
  }
  b.led(-3.78, f2Base + 2.64, zFront + 0.18, 2.5, 0.05, 0.06);
  // Terrace planters
  for (const tx of [-5.7, -1.6, 1.6, 5.7]) {
    b.planter(tx, f2Base + 0.06, zFront + 0.25, 0.5, false, C.stoneDark);
  }

  // ---- ROOF: Atrium Skylight, Solar Panels, Crown Logo ----
  const roofY = f2Base + h2;
  b.soft(0, roofY + 0.2, f2Z + 0.25, f2W + 0.85, 0.38, f2D + 1.1, C.ink);
  b.box(0, roofY + 0.4, f2Z, f2W + 0.4, 0.08, f2D + 0.3, C.goldDeep);
  b.goldLed(0, roofY + 0.02, f2Front + 0.72, f2W + 0.65, 0.065, 0.07);

  // Central glass atrium skylight
  b.skylight(0, roofY + 0.42, f2Z - 0.2, 4.4, 0.95, 2.25, true);

  // Solar panel array on both wings of the roof
  for (let i = 0; i < 2; i++) {
    b.solarPanel(-4.2 + i * 1.45, roofY + 0.42, f2Z - 0.6, 1.25, 1.15);
    b.solarPanel(2.75 + i * 1.45, roofY + 0.42, f2Z - 0.6, 1.25, 1.15);
  }

  // Rooftop illuminated Plaza Logo Emblem (stylized golden diamond crown)
  const logoY = roofY + 1.42;
  b.cyl(0, roofY + 0.92, f2Front + 0.42, 0.14, 0.18, 0.95, C.ink, 10);
  b.soft(0, logoY, f2Front + 0.42, 0.92, 0.92, 0.26, C.gold, 0, 0, Math.PI / 4);
  b.goldLed(0, logoY, f2Front + 0.56, 0.58, 0.58, 0.08, 0, 0, Math.PI / 4);
  b.brand(0, logoY, f2Front + 0.42, 0.34, 0.34, 0.32, 0, 0, Math.PI / 4);

  // Prestigious Plaza sign mounted cleanly on upper fascia
  b.soft(0, roofY + 0.58, f2Front + 0.72, 7.2, 0.94, 0.42, C.ink);

  // Ground-level luxury landscaping & amenities
  b.cartBay(-4.9, baseY, zFront + 1.22, true);
  b.seatingSet(4.9, baseY, zFront + 1.22, true, true);
  b.planter(-6.15, baseY, zFront + 0.15, 0.76, true, C.stoneDark);
  b.planter(6.15, baseY, zFront + 0.15, 0.76, true, C.stoneDark);
  for (const bx of [-3.4, -2.25, 2.95, 6.1]) {
    b.bollard(bx, baseY, zFront + 1.78);
  }

  return {
    signs: [
      {
        text: "MARKET PLAZA",
        style: "plaza",
        x: 0,
        y: roofY + 0.58,
        z: f2Front + 0.94,
        w: 6.9,
        h: 0.82,
        fontSize: 54,
      },
    ],
    lightPos: [0, 5.4, zFront + 1.9],
    lightPower: 88,
  };
}

// ============================================================================
// TIER 8 — İkonik AVM / Plaza Süpermarket (13.2 x 7.8 m, H ~10.2 m)
// ============================================================================
function buildTier8(b) {
  const baseY = b.plinth(13.6, 9.0, 0.3, C.creamBright, C.stoneDark);
  const w = 13.0,
    d = 7.0,
    h1 = 3.55,
    h2 = 3.05;
  const zMid = -1.0;
  const zFront = zMid + d / 2; // +2.5

  // Illuminated grand plaza steps + warm perimeter plinth LEDs
  b.box(0, GROUND_Y + 0.1, zFront + 1.85, 5.2, 0.2, 0.45, C.stoneDark);
  b.box(0, GROUND_Y + 0.21, zFront + 1.44, 4.8, 0.18, 0.44, C.creamWarm);
  b.goldLed(0, GROUND_Y + 0.26, zFront + 1.66, 4.6, 0.05, 0.05);
  b.goldLed(0, baseY - 0.02, zFront + 1.99, 13.2, 0.045, 0.05);

  // ---- LEVEL 1 — Grand Mall Podium ----
  b.soft(0, baseY + h1 / 2, zMid, w, h1, d, C.creamBright);
  b.box(0, baseY + 0.34, zMid, w + 0.12, 0.68, d + 0.12, C.ink);

  // Monumental protruding golden glass entrance atrium
  b.soft(0, baseY + h1 / 2, zFront + 0.32, 4.1, h1 + 0.06, 0.88, C.ink);
  b.door(0, baseY, zFront + 0.72, 2.95, 2.98, true);
  for (const s of [-1, 1]) {
    b.cyl(s * 1.92, baseY + h1 / 2, zFront + 0.84, 0.18, 0.2, h1 + 0.08, C.gold, 12);
    b.goldLed(s * 1.92, baseY + h1 / 2, zFront + 1.03, 0.06, h1 - 0.5, 0.04);
  }
  // Dramatic extended glass entrance canopy
  b.soft(0, baseY + 3.22, zFront + 1.05, 4.7, 0.18, 1.35, C.ink);
  b.rail(0, baseY + 3.33, zFront + 1.05, 4.35, 0.05, 1.1);
  b.goldLed(0, baseY + 3.12, zFront + 1.72, 4.55, 0.06, 0.06);

  // Floor 1 sweeping panoramic shopfronts
  b.windowFront(-4.25, baseY + 1.76, zFront, 4.05, 2.68, 3, 3);
  b.windowFront(4.25, baseY + 1.76, zFront, 4.05, 2.68, 3, 3);
  // Visible -X side full curtain wall + rhythmic champagne-gold mullions
  b.windowSide(-w / 2, baseY + 1.76, zMid + 0.25, 5.4, 2.68, -1, 4);
  for (let i = 0; i < 6; i++) {
    b.box(-w / 2 - 0.1, baseY + h1 / 2, zFront - 0.45 - i * 1.22, 0.16, h1 + 0.05, 0.11, C.goldDeep);
  }

  // ---- LEVEL 2 — Wrap-Around Sky Glass Terrace & Panoramic Mall Gallery ----
  const floor2Y = baseY + h1;
  b.soft(0, floor2Y + 0.18, zMid + 0.25, w + 0.65, 0.36, d + 1.15, C.ink);
  b.box(0, floor2Y + 0.36, zMid + 0.25, w + 0.5, 0.06, d + 1.0, C.goldDeep);
  b.goldLed(0, floor2Y + 0.02, zFront + 0.84, w + 0.55, 0.07, 0.07);
  b.goldLed(-w / 2 - 0.32, floor2Y + 0.02, zMid + 0.25, 0.07, 0.07, d + 1.0);

  const f2Base = floor2Y + 0.36;
  // Warm teak deck on front & -X wrap-around terrace
  b.box(0, f2Base + 0.03, zFront - 0.22, w + 0.2, 0.06, 2.15, C.woodLight);
  b.box(-w / 2 + 0.55, f2Base + 0.03, zMid - 0.1, 1.35, 0.06, d + 0.2, C.woodLight);

  // Recessed 2nd-floor all-glass galleria core
  const f2W = w - 1.9,
    f2D = d - 2.0,
    f2Z = zMid - 0.95;
  const f2Front = f2Z + f2D / 2; // +0.55
  b.soft(0, f2Base + h2 / 2, f2Z, f2W, h2, f2D, C.cream);
  b.windowFront(0, f2Base + h2 * 0.5, f2Front, f2W - 1.1, 2.45, 5, 2);
  b.windowSide(-f2W / 2, f2Base + h2 * 0.5, f2Z, f2D - 0.8, 2.45, -1, 3);
  b.windowSide(f2W / 2, f2Base + h2 * 0.5, f2Z, f2D - 0.8, 2.45, 1, 3);

  // Corner gold-accented structural columns on Level 2
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      b.soft(sx * (f2W / 2 - 0.14), f2Base + h2 / 2, f2Z + sz * (f2D / 2 - 0.14), 0.52, h2 + 0.04, 0.52, C.ink);
    }
    b.goldLed(sx * (f2W / 2 - 0.14), f2Base + h2 / 2, f2Front + 0.14, 0.075, h2 - 0.25, 0.05);
  }

  // Full L-shaped glass terrace balustrade (front + both sides)
  b.railingFront(0, f2Base, zFront + 0.78, w + 0.45, 0.96, true);
  b.railingSide(-w / 2 - 0.22, f2Base, zMid + 0.25, d + 1.0, 0.96, true);
  b.railingSide(w / 2 + 0.22, f2Base, zFront - 0.22, 2.0, 0.96, true);

  // Terrace lounge sets, modern pergola, ornamental planters & warm terrace lanterns
  b.seatingSet(-4.1, f2Base + 0.06, zFront - 0.2, false, true);
  b.seatingSet(4.1, f2Base + 0.06, zFront - 0.2, true, true);
  b.seatingSet(-w / 2 + 0.55, f2Base + 0.06, zMid - 0.65, false, true);
  for (const sx of [-5.5, -2.65]) {
    b.box(sx, f2Base + 1.42, zFront + 0.52, 0.12, 2.75, 0.12, C.ink);
  }
  for (let i = 0; i < 6; i++) {
    b.box(-5.5 + i * 0.57, f2Base + 2.82, zFront - 0.25, 0.11, 0.11, 1.75, C.woodLight);
  }
  b.led(-4.08, f2Base + 2.72, zFront + 0.22, 2.6, 0.055, 0.06);
  for (const tx of [-6.0, -1.75, 1.75, 6.0]) {
    b.planter(tx, f2Base + 0.06, zFront + 0.34, 0.54, true, C.stoneDark);
  }

  // ---- LEVEL 3 — Rooftop Glass Pavilion, Solar Farm & Iconic Illuminated Crown Logo ----
  const roofY = f2Base + h2;
  b.soft(0, roofY + 0.2, f2Z + 0.22, f2W + 1.05, 0.4, f2D + 1.15, C.ink);
  b.box(0, roofY + 0.42, f2Z + 0.22, f2W + 0.9, 0.09, f2D + 1.0, C.gold);
  b.goldLed(0, roofY + 0.02, f2Front + 0.78, f2W + 0.92, 0.075, 0.08);
  b.goldLed(-f2W / 2 - 0.52, roofY + 0.02, f2Z + 0.22, 0.08, 0.075, f2D + 1.0);

  // 3rd-tier recessed illuminated Glass Atrium Crown Pavilion!
  const pBase = roofY + 0.46;
  const pW = 5.4,
    pD = 3.1,
    pH = 1.55;
  b.soft(0, pBase + pH / 2, f2Z - 0.15, pW, pH, pD, C.ink);
  b.glow(0, pBase + pH / 2, f2Z - 0.15, pW - 0.24, pH - 0.22, pD - 0.24);
  b.glass(0, pBase + pH / 2, f2Z - 0.15, pW + 0.06, pH - 0.18, pD + 0.06);
  // Gold ribs wrapping the glass crown pavilion
  for (let i = -2; i <= 2; i++) {
    b.box(i * 1.15, pBase + pH / 2, f2Z - 0.15, 0.09, pH + 0.08, pD + 0.14, C.gold);
  }
  b.soft(0, pBase + pH + 0.12, f2Z - 0.15, pW + 0.48, 0.24, pD + 0.48, C.ink);
  b.goldLed(0, pBase + pH + 0.02, f2Z - 0.15 + pD / 2 + 0.24, pW + 0.38, 0.065, 0.07);

  // Dual rooftop solar panel arrays flanking the pavilion
  for (const s of [-1, 1]) {
    for (let r = 0; r < 2; r++) {
      b.solarPanel(s * 4.35, pBase, f2Z + 0.45 - r * 1.28, 1.85, 1.05);
    }
  }

  // Iconic 3D Illuminated Plaza Logo Monument atop the 3rd tier (reaches ~10.2 m)
  const monY = pBase + pH + 0.24;
  b.cyl(0, monY + 0.35, f2Z - 0.15, 0.72, 0.88, 0.55, C.ink, 12);
  b.cyl(0, monY + 0.65, f2Z - 0.15, 0.78, 0.78, 0.09, C.goldBright, 12);
  // Twin rising golden blades + glowing central star diamond
  for (const s of [-1, 1]) {
    b.soft(s * 0.55, monY + 1.18, f2Z - 0.15, 0.16, 1.12, 0.22, C.gold, 0, 0, -s * 0.16);
  }
  b.soft(0, monY + 1.28, f2Z - 0.15, 0.88, 0.88, 0.3, C.goldBright, 0, 0, Math.PI / 4);
  b.goldLed(0, monY + 1.28, f2Z + 0.02, 0.62, 0.62, 0.08, 0, 0, Math.PI / 4);
  b.brand(0, monY + 1.28, f2Z - 0.15, 0.38, 0.38, 0.36, 0, 0, Math.PI / 4);

  // Grand Plaza fascia sign
  b.soft(0, roofY + 0.64, f2Front + 0.8, 8.2, 1.02, 0.44, C.ink);
  b.goldLed(0, roofY + 1.18, f2Front + 0.96, 8.1, 0.065, 0.06);

  // Ground-level VIP mall plaza amenities
  b.cartBay(-5.05, baseY, zFront + 1.28, true);
  // Illuminated promotional totem beside cart bay
  b.soft(-3.42, baseY + 1.08, zFront + 1.38, 0.62, 2.1, 0.22, C.ink);
  b.led(-3.42, baseY + 1.28, zFront + 1.5, 0.46, 1.22, 0.05);
  b.brand(-3.42, baseY + 2.02, zFront + 1.38, 0.66, 0.18, 0.26);

  // Right-front luxury lounge corner
  b.seatingSet(5.05, baseY, zFront + 1.28, true, true);
  b.planter(-6.35, baseY, zFront + 0.35, 0.78, true, C.stoneDark);
  b.planter(6.35, baseY, zFront + 0.35, 0.78, true, C.stoneDark);
  for (const bx of [-4.15, -2.55, 2.95, 4.15, 6.3, -6.3]) {
    b.bollard(bx, baseY, zFront + 1.85);
  }

  return {
    signs: [
      {
        text: "GRAND PLAZA MARKET",
        style: "plaza",
        x: 0,
        y: roofY + 0.64,
        z: f2Front + 1.03,
        w: 7.9,
        h: 0.88,
        fontSize: 44,
      },
    ],
    lightPos: [0, 5.8, zFront + 2.05],
    lightPower: 105,
  };
}

const TIER_BUILDERS = [
  buildTier1,
  buildTier2,
  buildTier3,
  buildTier4,
  buildTier5,
  buildTier6,
  buildTier7,
  buildTier8,
];

// ============================================================================
// PUBLIC FACTORY — Creates the 8-level 3D Market controller
// ============================================================================
export function createMarket(originX, originZ, initialBrandHex = "#c83c35") {
  const group = new T.Group();
  group.name = "market_8tier_root";
  group.position.set(originX, 0, originZ);

  // Shared dynamic materials across tiers (minimal GPU state changes)
  const solidMat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.74,
    metalness: 0.04,
  });

  const brandMat = new T.MeshStandardMaterial({
    color: new T.Color(initialBrandHex),
    roughness: 0.62,
    metalness: 0.06,
  });

  const glassDayColor = new T.Color(0x4b7c96);
  const glassNightColor = new T.Color(0x8a959c);
  const glassMat = new T.MeshStandardMaterial({
    color: glassDayColor.clone(),
    emissive: new T.Color(0xffc366),
    emissiveIntensity: 0,
    roughness: 0.2,
    metalness: 0.16,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });

  const railMat = new T.MeshStandardMaterial({
    color: new T.Color(0x74a9c4),
    emissive: new T.Color(0xffd894),
    emissiveIntensity: 0,
    roughness: 0.16,
    metalness: 0.1,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });

  const interiorMat = new T.MeshStandardMaterial({
    color: new T.Color(0xf6ead0),
    emissive: new T.Color(0xffc766),
    emissiveIntensity: 0,
    roughness: 0.85,
  });

  const ledMat = new T.MeshStandardMaterial({
    color: new T.Color(0xfff4dd),
    emissive: new T.Color(0xffe09c),
    emissiveIntensity: 0,
    roughness: 0.3,
  });

  const goldLedMat = new T.MeshStandardMaterial({
    color: new T.Color(0xf5c85c),
    emissive: new T.Color(0xffcb4d),
    emissiveIntensity: 0,
    roughness: 0.28,
  });

  // Warm ambient night light anchored to the market facade
  const lamp = new T.PointLight(0xffd58f, 0, 18, 1.55);
  lamp.visible = false;
  group.add(lamp);

  // Lazy-built cache of the 8 tier groups
  const cache = new Array(8).fill(null);
  let activeTier = 0;
  let currentBrandHex = initialBrandHex;
  let currentTone = "warm";
  let currentDusk = 0;
  let currentQuality = "high";
  let activeLightPower = 26;

  function applyLighting() {
    const d = currentDusk;
    const cool = currentTone === "cool";

    glassMat.color.copy(glassDayColor).lerp(glassNightColor, d * 0.45);
    glassMat.emissive.setHex(cool ? 0xe8f0ff : 0xffc366);
    glassMat.emissiveIntensity = 0.56 * d;

    railMat.emissive.setHex(cool ? 0xddeaff : 0xffd894);
    railMat.emissiveIntensity = 0.24 * d;

    interiorMat.emissive.setHex(cool ? 0xfff3dd : 0xffc766);
    interiorMat.emissiveIntensity = 1.08 * d;

    ledMat.emissive.setHex(cool ? 0xe6f1ff : 0xffe09c);
    ledMat.emissiveIntensity = 1.38 * d;

    goldLedMat.emissive.setHex(cool ? 0xffe39e : 0xffcb4d);
    goldLedMat.emissiveIntensity = 1.28 * d;

    for (const entry of cache) {
      if (!entry) continue;
      for (const s of entry.signs) {
        s.mat.emissiveIntensity = 0.92 * d;
      }
    }

    const battery = currentQuality === "battery";
    lamp.visible = !battery && d > 0.02;
    lamp.color.setHex(cool ? 0xeef5ff : 0xffd58f);
    lamp.intensity = activeLightPower * d;
  }

  function ensureTier(tierIndex) {
    if (cache[tierIndex]) return cache[tierIndex];

    const builder = createBuilder();
    const spec = TIER_BUILDERS[tierIndex](builder);
    const tierGroup = new T.Group();
    tierGroup.name = "market_tier_" + (tierIndex + 1);

    const layers = [
      finalizeBucket(builder.buckets.solid, solidMat, true, true),
      finalizeBucket(builder.buckets.brand, brandMat, true, true),
      finalizeBucket(builder.buckets.interior, interiorMat, false, true),
      finalizeBucket(builder.buckets.glass, glassMat, false, false),
      finalizeBucket(builder.buckets.rail, railMat, false, false),
      finalizeBucket(builder.buckets.led, ledMat, false, false),
      finalizeBucket(builder.buckets.goldLed, goldLedMat, false, false),
    ];
    for (const m of layers) {
      if (m) tierGroup.add(m);
    }

    const signs = spec.signs.map((s) => {
      const board = createSignBoard(s, currentBrandHex);
      board.mat.emissiveIntensity = 0.92 * currentDusk;
      tierGroup.add(board.mesh);
      return board;
    });

    tierGroup.visible = false;
    group.add(tierGroup);

    cache[tierIndex] = {
      group: tierGroup,
      signs,
      lightPos: spec.lightPos,
      lightPower: spec.lightPower,
    };
    return cache[tierIndex];
  }

  function setLevel(level) {
    const clamped = clampMarketLevel(level);
    if (clamped === activeTier && cache[clamped - 1]) return false;
    const prev = activeTier ? cache[activeTier - 1] : null;
    if (prev) prev.group.visible = false;

    const next = ensureTier(clamped - 1);
    next.group.visible = true;
    activeTier = clamped;

    lamp.position.set(next.lightPos[0], next.lightPos[1], next.lightPos[2]);
    activeLightPower = next.lightPower;
    applyLighting();
    return true;
  }

  function setBrand(theme, tone = "warm") {
    currentBrandHex = theme.primaryHex;
    currentTone = tone || "warm";
    brandMat.color.setHex(theme.primaryNum);
    for (const entry of cache) {
      if (!entry) continue;
      for (const s of entry.signs) {
        s.paint(currentBrandHex);
      }
    }
    applyLighting();
  }

  function setLighting(dusk, quality = "high") {
    currentDusk = dusk;
    currentQuality = quality;
    applyLighting();
  }

  // Initialize with Tier 1 so market is immediately ready on first frame
  setLevel(1);

  return {
    group,
    setLevel,
    setBrand,
    setLighting,
    getLevel: () => activeTier,
  };
}
