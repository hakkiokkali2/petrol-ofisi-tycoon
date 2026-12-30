import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

// ============================================================================
// Shared 3D Modeling Infrastructure for Paket 2–4 Buildings
// Style: Modern, clean, warm stylized low-poly Turkish fuel station architecture
// ============================================================================

export const GROUND_Y = 0.04;

// Natural, balanced palette (no neon, no sci-fi glow).
export const PALETTE = Object.freeze({
  plasterLight: 0xf7f2e8,
  plaster: 0xefe7d8,
  plasterWarm: 0xe6dcc9,
  concreteLight: 0xdfd9cc,
  concrete: 0xcfc9bc,
  concreteDark: 0xa9a396,
  anthracite: 0x2b363f,
  slate: 0x41505c,
  steel: 0x8f9ba4,
  aluminum: 0xc2cbd1,
  woodLight: 0xc88d5c,
  wood: 0xb17246,
  woodDark: 0x825130,
  terracotta: 0xb45e3d,
  foliage: 0x357a5b,
  foliageMid: 0x4b8f64,
  foliageLight: 0x62a36c,
  glassDay: 0x486f84,
  glassNightTint: 0x7e8a92,
  railGlass: 0x74a3ba,
  warmBrass: 0xdca744,
  brandDefault: 0xc83c35,
  interiorDay: 0xf3ead8,
  interiorWarmGlow: 0xffcf7d,
  interiorCoolGlow: 0xf2f4f8,
  fixtureDay: 0xf9f3e4,
  fixtureWarmGlow: 0xffe2a8,
  fixtureCoolGlow: 0xe4effc,
  solarCell: 0x213c57,
  solarFrame: 0xc6cfd8,
});

export function normalizeQuality(q) {
  if (q === "low" || q === "battery") return "low";
  if (q === "medium" || q === "balanced") return "medium";
  return "high";
}

// ============================================================================
// Shared Geometry & Material Pool (prevents per-frame allocations)
// ============================================================================

export class AssetPool {
  constructor() {
    this._geometries = new Map();
    this._materials = new Map();
  }

  geometry(key, factory) {
    let geo = this._geometries.get(key);
    if (!geo) {
      geo = factory();
      geo.userData = { ...(geo.userData || {}), sharedPool: true };
      this._geometries.set(key, geo);
    }
    return geo;
  }

  material(key, factory) {
    let mat = this._materials.get(key);
    if (!mat) {
      mat = factory();
      mat.userData = { ...(mat.userData || {}), sharedPool: true };
      this._materials.set(key, mat);
    }
    return mat;
  }

  unitBox() {
    return this.geometry("unit:box", () => new T.BoxGeometry(1, 1, 1));
  }

  unitRoundedBox() {
    return this.geometry(
      "unit:roundedBox",
      () => new RoundedBoxGeometry(1, 1, 1, 1, 0.12),
    );
  }

  unitCylinder(segments = 10) {
    return this.geometry(
      "unit:cyl:" + segments,
      () => new T.CylinderGeometry(0.5, 0.5, 1, segments),
    );
  }

  unitCone(segments = 8) {
    return this.geometry(
      "unit:cone:" + segments,
      () => new T.ConeGeometry(0.5, 1, segments),
    );
  }

  unitBush() {
    return this.geometry("unit:bush", () => new T.DodecahedronGeometry(0.5, 0));
  }

  unitPlane() {
    return this.geometry("unit:plane", () => new T.PlaneGeometry(1, 1));
  }

  sharedSolidMaterial() {
    return this.material(
      "mat:solidVertex",
      () =>
        new T.MeshStandardMaterial({
          vertexColors: true,
          emissiveIntensity: 0,
          roughness: 0.78,
          metalness: 0.04,
        }),
    );
  }

  createInstancedLayer(geoKey, geoFactory, material, maxCount, options = {}) {
    const geo = this.geometry(geoKey, geoFactory);
    const mesh = new T.InstancedMesh(geo, material, maxCount);
    mesh.count = 0;
    mesh.castShadow = options.castShadow ?? true;
    mesh.receiveShadow = options.receiveShadow ?? true;
    mesh.frustumCulled = options.frustumCulled ?? true;
    return mesh;
  }

  stats() {
    return {
      geometries: this._geometries.size,
      materials: this._materials.size,
    };
  }

  disposeAll() {
    for (const g of this._geometries.values()) g.dispose();
    for (const m of this._materials.values()) m.dispose();
    this._geometries.clear();
    this._materials.clear();
  }
}

let defaultPool = null;
export function getSharedPool() {
  if (!defaultPool) defaultPool = new AssetPool();
  return defaultPool;
}

// Safely disposes only geometries, textures, and materials NOT owned by AssetPool.
export function disposeObject(root) {
  if (!root) return;
  const disposedGeos = new Set();
  const disposedMats = new Set();
  const disposedTex = new Set();

  root.traverse((obj) => {
    if (obj.geometry && !obj.geometry.userData?.sharedPool && !disposedGeos.has(obj.geometry)) {
      disposedGeos.add(obj.geometry);
      obj.geometry.dispose();
    }
    const mats = Array.isArray(obj.material)
      ? obj.material
      : obj.material
        ? [obj.material]
        : [];
    for (const m of mats) {
      if (!m || m.userData?.sharedPool || disposedMats.has(m)) continue;
      if (m.userData?.buildingShared) continue;
      disposedMats.add(m);
      for (const texKey of ["map", "emissiveMap"]) {
        const tex = m[texKey];
        if (tex && !disposedTex.has(tex)) {
          disposedTex.add(tex);
          tex.dispose();
        }
      }
      m.dispose();
    }
  });
}

// ============================================================================
// Vertex-Color Mesh Batching & Reusable Architectural Parts
// ============================================================================

function createBucket() {
  return { position: [], normal: [], color: [], index: [] };
}

const _mat4 = new T.Matrix4();
const _quat = new T.Quaternion();
const _euler = new T.Euler();
const _pos = new T.Vector3();
const _scale = new T.Vector3(1, 1, 1);
const _col = new T.Color();

function appendGeometry(bucket, geo, x, y, z, colorHex, rx = 0, ry = 0, rz = 0) {
  _euler.set(rx, ry, rz);
  _quat.setFromEuler(_euler);
  _pos.set(x, y, z);
  _mat4.compose(_pos, _quat, _scale);
  geo.applyMatrix4(_mat4);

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

function buildBucketMesh(bucket, material, castShadow, receiveShadow) {
  if (!bucket.position.length) return null;
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(bucket.position, 3));
  geo.setAttribute("normal", new T.Float32BufferAttribute(bucket.normal, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(bucket.color, 3));
  geo.setIndex(bucket.index);
  const mesh = new T.Mesh(geo, material);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  return mesh;
}

// Original geometric brand emblems (zero emoji, crisp at every canvas scale).
export function drawEmblemGlyph(ctx, emblem, cx, cy, r, fg = "#ffffff", accent = "#f5c76e") {
  if (!emblem || !ctx || typeof ctx.beginPath !== "function") return;
  ctx.save();
  ctx.translate(cx, cy);
  if (emblem === "drop") {
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.92);
    ctx.bezierCurveTo(r * 0.56, -r * 0.18, r * 0.72, r * 0.34, 0, r * 0.9);
    ctx.bezierCurveTo(-r * 0.72, r * 0.34, -r * 0.56, -r * 0.18, 0, -r * 0.92);
    ctx.closePath();
    ctx.fillStyle = fg;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-r * 0.16, r * 0.08);
    ctx.bezierCurveTo(-r * 0.3, r * 0.32, -r * 0.12, r * 0.58, r * 0.08, r * 0.62);
    ctx.lineWidth = Math.max(2, r * 0.14);
    ctx.lineCap = "round";
    ctx.strokeStyle = accent;
    ctx.stroke();
  } else if (emblem === "road") {
    ctx.beginPath();
    ctx.moveTo(-r * 0.24, -r * 0.78);
    ctx.lineTo(r * 0.24, -r * 0.78);
    ctx.lineTo(r * 0.84, r * 0.82);
    ctx.lineTo(-r * 0.84, r * 0.82);
    ctx.closePath();
    ctx.fillStyle = fg;
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.fillRect(-r * 0.06, -r * 0.58, r * 0.12, r * 0.32);
    ctx.fillRect(-r * 0.08, -r * 0.1, r * 0.16, r * 0.38);
    ctx.fillRect(-r * 0.1, r * 0.44, r * 0.2, r * 0.32);
  } else if (emblem === "mountain") {
    ctx.beginPath();
    ctx.moveTo(-r * 0.88, r * 0.68);
    ctx.lineTo(-r * 0.16, -r * 0.78);
    ctx.lineTo(r * 0.28, r * 0.12);
    ctx.lineTo(r * 0.48, -r * 0.34);
    ctx.lineTo(r * 0.88, r * 0.68);
    ctx.closePath();
    ctx.fillStyle = fg;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-r * 0.16, -r * 0.78);
    ctx.lineTo(r * 0.05, -r * 0.24);
    ctx.lineTo(-r * 0.14, -r * 0.34);
    ctx.lineTo(-r * 0.34, -r * 0.24);
    ctx.closePath();
    ctx.fillStyle = accent;
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.fillRect(-r * 0.88, r * 0.76, r * 1.76, r * 0.12);
  }
  ctx.restore();
}

// Clean Turkish architectural sign board using a cached CanvasTexture (in-place repaint, 0 extra textures).
export function createSignBoard(spec, brandHex = "#c83c35", initialEmblem = undefined) {
  const canvas = document.createElement("canvas");
  canvas.width = spec.cw || 512;
  canvas.height = spec.ch || 112;
  const ctx = canvas.getContext("2d");
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;

  let lastBrand = brandHex;
  let lastEmblem = initialEmblem;

  function paint(primaryHex = lastBrand, emblem = lastEmblem) {
    lastBrand = primaryHex;
    lastEmblem = emblem;
    const W = canvas.width,
      H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    const variant = spec.variant || "brand";
    let textColor = "#ffffff";
    let badgeBg = "#1c2830";
    let badgeFg = "#ffffff";
    let badgeAccent = "#f5c76e";

    if (variant === "dark") {
      ctx.fillStyle = "#222e37";
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = primaryHex;
      ctx.fillRect(0, H - 10, W, 10);
      textColor = "#f9f3e6";
      badgeBg = primaryHex;
      badgeFg = "#ffffff";
      badgeAccent = "#ffe099";
    } else if (variant === "clean" || variant === "light") {
      ctx.fillStyle = "#f7f2e8";
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = primaryHex;
      ctx.lineWidth = 8;
      ctx.strokeRect(6, 6, W - 12, H - 12);
      textColor = "#222e37";
      badgeBg = primaryHex;
      badgeFg = "#ffffff";
      badgeAccent = "#ffe099";
    } else {
      ctx.fillStyle = primaryHex;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#222e37";
      ctx.fillRect(0, H - 10, W, 10);
      textColor = "#ffffff";
      badgeBg = "#1c2830";
      badgeFg = "#ffffff";
      badgeAccent = "#f5c76e";
    }

    const showEmblem =
      Boolean(emblem) &&
      (spec.showEmblem === true || (spec.showEmblem !== false && (spec.w || 0) >= 2.6));
    if (showEmblem) {
      const r = Math.min(H * 0.34, 34);
      const cx = Math.max(r + 18, W * 0.095);
      const cy = H * 0.46;
      ctx.beginPath();
      ctx.arc(cx, cy, r + 5, 0, Math.PI * 2);
      ctx.fillStyle = badgeBg;
      ctx.fill();
      drawEmblemGlyph(ctx, emblem, cx, cy, r * 0.86, badgeFg, badgeAccent);
      const textLeft = cx + r + 18;
      const availW = Math.max(80, W - textLeft - 22);
      ctx.fillStyle = textColor;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `800 ${spec.fontSize || 50}px "Segoe UI", Arial, sans-serif`;
      ctx.fillText(spec.text || "", textLeft + availW / 2, H * 0.48, availW);
    } else {
      ctx.fillStyle = textColor;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `800 ${spec.fontSize || 50}px "Segoe UI", Arial, sans-serif`;
      ctx.fillText(spec.text || "", W / 2, H * 0.48, W - 36);
    }
    tex.needsUpdate = true;
  }

  paint(brandHex, initialEmblem);

  const mat = new T.MeshStandardMaterial({
    map: tex,
    emissive: new T.Color(0xffffff),
    emissiveMap: tex,
    emissiveIntensity: 0,
    roughness: 0.48,
  });
  mat.userData.managedSign = true;

  const mesh = new T.Mesh(new T.PlaneGeometry(spec.w, spec.h), mat);
  mesh.position.set(spec.x, spec.y, spec.z);
  if (spec.ry) mesh.rotation.y = spec.ry;
  if (spec.rx) mesh.rotation.x = spec.rx;

  return {
    mesh,
    mat,
    tex,
    paint,
    dispose() {
      mesh.geometry.dispose();
      tex.dispose();
      mat.dispose();
    },
  };
}

export function createPartBuilder(quality = "high") {
  const q = normalizeQuality(quality);
  const buckets = {
    solid: createBucket(),
    brand: createBucket(),
    glass: createBucket(),
    rail: createBucket(),
    interior: createBucket(),
    fixture: createBucket(),
  };
  const signs = [];

  function boxGeo(w, h, d, rounded) {
    if (rounded && q !== "low" && Math.min(w, h, d) >= 0.14) {
      const r = Math.min(0.055, Math.min(w, h, d) * 0.25);
      return new RoundedBoxGeometry(w, h, d, 1, r);
    }
    return new T.BoxGeometry(w, h, d);
  }

  function addBox(kind, x, y, z, w, h, d, c, rx = 0, ry = 0, rz = 0, rounded = false) {
    appendGeometry(buckets[kind], boxGeo(w, h, d, rounded), x, y, z, c, rx, ry, rz);
  }

  function addCyl(kind, x, y, z, rt, rb, h, c, seg, rx = 0, ry = 0, rz = 0) {
    const s = seg ?? (q === "low" ? 8 : 12);
    appendGeometry(buckets[kind], new T.CylinderGeometry(rt, rb, h, s), x, y, z, c, rx, ry, rz);
  }

  function addCone(kind, x, y, z, r, h, c, seg, rx = 0, ry = 0, rz = 0) {
    const s = seg ?? (q === "low" ? 6 : 8);
    appendGeometry(buckets[kind], new T.ConeGeometry(r, h, s), x, y, z, c, rx, ry, rz);
  }

  const b = {
    quality: q,
    buckets,
    signs,

    // Primitives
    box: (x, y, z, w, h, d, c, rx, ry, rz) =>
      addBox("solid", x, y, z, w, h, d, c, rx, ry, rz, false),
    soft: (x, y, z, w, h, d, c, rx, ry, rz) =>
      addBox("solid", x, y, z, w, h, d, c, rx, ry, rz, true),
    brand: (x, y, z, w, h, d, rx, ry, rz, rounded = false) =>
      addBox("brand", x, y, z, w, h, d, 0xffffff, rx, ry, rz, rounded),
    glass: (x, y, z, w, h, d, rx, ry, rz) =>
      addBox("glass", x, y, z, w, h, d, 0xffffff, rx, ry, rz, false),
    railGlass: (x, y, z, w, h, d, rx, ry, rz) =>
      addBox(q === "low" ? "glass" : "rail", x, y, z, w, h, d, 0xffffff, rx, ry, rz, false),
    interior: (x, y, z, w, h, d, rx, ry, rz) =>
      q === "low"
        ? addBox("solid", x, y, z, w, h, d, PALETTE.interiorDay, rx, ry, rz, false)
        : addBox("interior", x, y, z, w, h, d, 0xffffff, rx, ry, rz, false),
    fixture: (x, y, z, w, h, d, rx, ry, rz) =>
      q === "low"
        ? addBox("solid", x, y, z, w, h, d, PALETTE.fixtureDay, rx, ry, rz, false)
        : addBox("fixture", x, y, z, w, h, d, 0xffffff, rx, ry, rz, false),
    cyl: (x, y, z, rt, rb, h, c, seg, rx, ry, rz) =>
      addCyl("solid", x, y, z, rt, rb, h, c, seg, rx, ry, rz),
    cone: (x, y, z, r, h, c, seg, rx, ry, rz) =>
      addCone("solid", x, y, z, r, h, c, seg, rx, ry, rz),
    bush: (x, y, z, r, c = PALETTE.foliage) =>
      appendGeometry(buckets.solid, new T.DodecahedronGeometry(r, 0), x, y, z, c),

    // ------------------------------------------------------------------------
    // Reusable Architectural Components
    // ------------------------------------------------------------------------

    // Grounded foundation plinth (rests cleanly on GROUND_Y = 0.04)
    plinth(w, d, h = 0.18, options = {}) {
      const edge = options.edgeColor ?? PALETTE.concrete;
      const top = options.topColor ?? PALETTE.concreteLight;
      const z = options.z ?? 0;
      const x = options.x ?? 0;
      b.box(x, GROUND_Y + h / 2, z, w, h, d, edge);
      if (q !== "low") {
        b.box(x, GROUND_Y + h - 0.02, z, w - 0.14, 0.04, d - 0.14, top);
      }
      return GROUND_Y + h;
    },

    // Clean entrance door (automatic sliding or double leaf)
    door(cx, baseY, zFront, options = {}) {
      const w = options.w ?? 1.9;
      const h = options.h ?? 2.3;
      const frame = options.frameColor ?? PALETTE.anthracite;
      const handle = options.handleColor ?? PALETTE.aluminum;
      const cy = baseY + h / 2;

      b.box(cx, baseY + h + 0.06, zFront + 0.03, w + 0.2, 0.12, 0.18, frame);
      for (const s of [-1, 1]) {
        b.box(cx + s * (w / 2 + 0.06), cy, zFront + 0.03, 0.12, h + 0.04, 0.18, frame);
      }
      b.interior(cx, cy, zFront - 0.07, w - 0.08, h - 0.08, 0.04);
      b.glass(cx, cy, zFront + 0.04, w - 0.04, h - 0.04, 0.045);
      b.box(cx, cy, zFront + 0.07, 0.05, h - 0.04, 0.06, frame);
      if (q !== "low") {
        for (const s of [-1, 1]) {
          b.box(cx + s * 0.15, baseY + h * 0.46, zFront + 0.1, 0.04, 0.48, 0.05, handle);
        }
        b.box(cx, baseY + 0.015, zFront + 0.44, w * 0.88, 0.03, 0.65, PALETTE.slate);
      }
    },

    // Clean front/rear storefront window
    windowFront(cx, cy, zFront, w, h, options = {}) {
      const mullions = options.mullions ?? 1;
      const dir = options.dir ?? 1; // +1 for +Z front, -1 for -Z rear
      const frame = options.frameColor ?? PALETTE.anthracite;
      const lit = options.lit !== false;

      b.box(cx, cy + h / 2 + 0.045, zFront + dir * 0.02, w + 0.12, 0.09, 0.12, frame);
      b.box(cx, cy - h / 2 - 0.045, zFront + dir * 0.02, w + 0.14, 0.09, 0.14, frame);
      for (const s of [-1, 1]) {
        b.box(cx + s * (w / 2 + 0.04), cy, zFront + dir * 0.02, 0.08, h + 0.14, 0.12, frame);
      }
      if (lit) {
        b.interior(cx, cy, zFront - dir * 0.08, w - 0.06, h - 0.06, 0.04);
      } else {
        b.box(cx, cy, zFront - dir * 0.08, w - 0.06, h - 0.06, 0.04, PALETTE.anthracite);
      }
      b.glass(cx, cy, zFront + dir * 0.04, w, h, 0.045);
      for (let m = 1; m <= mullions; m++) {
        const mx = cx - w / 2 + (w * m) / (mullions + 1);
        b.box(mx, cy, zFront + dir * 0.06, 0.06, h, 0.06, frame);
      }
    },

    // Clean side window (-X or +X facade)
    windowSide(xFace, cy, cz, d, h, side = -1, options = {}) {
      const mullions = options.mullions ?? 1;
      const frame = options.frameColor ?? PALETTE.anthracite;
      const lit = options.lit !== false;

      b.box(xFace + side * 0.02, cy + h / 2 + 0.045, cz, 0.12, 0.09, d + 0.12, frame);
      b.box(xFace + side * 0.02, cy - h / 2 - 0.045, cz, 0.14, 0.09, d + 0.14, frame);
      for (const e of [-1, 1]) {
        b.box(xFace + side * 0.02, cy, cz + e * (d / 2 + 0.04), 0.12, h + 0.14, 0.08, frame);
      }
      if (lit) {
        b.interior(xFace - side * 0.08, cy, cz, 0.04, h - 0.06, d - 0.06);
      } else {
        b.box(xFace - side * 0.08, cy, cz, 0.04, h - 0.06, d - 0.06, PALETTE.anthracite);
      }
      b.glass(xFace + side * 0.04, cy, cz, 0.045, h, d);
      for (let m = 1; m <= mullions; m++) {
        const mz = cz - d / 2 + (d * m) / (mullions + 1);
        b.box(xFace + side * 0.06, cy, mz, 0.06, h, 0.06, frame);
      }
    },

    // Modular curtain wall (multi-bay glass facade)
    curtainWall(cx, baseY, zFront, w, h, options = {}) {
      const cols = options.cols ?? Math.max(2, Math.round(w / 1.6));
      const rows = options.rows ?? (h > 3.5 ? 2 : 1);
      const frame = options.frameColor ?? PALETTE.anthracite;
      const cy = baseY + h / 2;

      b.interior(cx, cy, zFront - 0.09, w - 0.08, h - 0.08, 0.04);
      b.glass(cx, cy, zFront + 0.03, w, h, 0.05);
      for (let i = 0; i <= cols; i++) {
        const mx = cx - w / 2 + (w * i) / cols;
        b.box(mx, cy, zFront + 0.055, 0.075, h + 0.06, 0.09, frame);
      }
      for (let j = 0; j <= rows; j++) {
        const my = baseY + (h * j) / rows;
        b.box(cx, my, zFront + 0.055, w + 0.08, 0.085, 0.09, frame);
      }
    },

    // Rooftop / exterior AC unit
    hvacUnit(x, baseY, z, options = {}) {
      const w = options.w ?? 1.1;
      const h = options.h ?? 0.65;
      const d = options.d ?? 0.85;
      b.soft(x, baseY + h / 2, z, w, h, d, PALETTE.concreteLight);
      if (q !== "low") {
        b.cyl(x - w * 0.16, baseY + h + 0.03, z, d * 0.3, d * 0.3, 0.04, PALETTE.anthracite, 10);
        b.box(x + w * 0.22, baseY + h * 0.5, z + d / 2 + 0.02, w * 0.35, h * 0.5, 0.04, PALETTE.slate);
      }
    },

    // Clean roof parapet & flat roof deck
    roofTrim(cx, roofY, cz, w, d, options = {}) {
      const h = options.h ?? 0.26;
      const color = options.color ?? PALETTE.anthracite;
      const deckColor = options.deckColor ?? PALETTE.concrete;
      b.soft(cx, roofY + h / 2, cz, w, h, d, color);
      b.box(cx, roofY + h + 0.02, cz, Math.max(0.2, w - 0.28), 0.04, Math.max(0.2, d - 0.28), deckColor);
      return roofY + h + 0.04;
    },

    // Clean architectural overhang / entrance canopy
    canopy(cx, y, zFront, w, depth = 1.1, options = {}) {
      const thickness = options.thickness ?? 0.2;
      const z = zFront + depth / 2;
      b.soft(cx, y, z, w, thickness, depth, options.color ?? PALETTE.anthracite);
      if (options.woodSoffit && q !== "low") {
        b.box(cx, y - thickness / 2 - 0.02, z, w - 0.14, 0.04, depth - 0.12, PALETTE.woodLight);
      }
      if (options.brandStripe) {
        b.brand(cx, y, zFront + depth + 0.03, w + 0.04, thickness * 0.55, 0.06);
      }
      if (options.underLight) {
        b.fixture(cx, y - thickness / 2 - 0.035, zFront + depth * 0.72, Math.max(0.6, w - 0.5), 0.04, 0.08);
      }
    },

    // Steel / aluminum structural frame & columns
    metalFrame(x, y, z, w, h, d, color = PALETTE.anthracite) {
      b.box(x, y, z, w, h, d, color);
    },

    column(x, baseY, z, h, radius = 0.14, options = {}) {
      const color = options.color ?? PALETTE.anthracite;
      if (options.square) {
        b.box(x, baseY + h / 2, z, radius * 2, h, radius * 2, color);
      } else {
        b.cyl(x, baseY + h / 2, z, radius, radius, h, color, q === "low" ? 8 : 12);
      }
    },

    // Clean horizontal railing between two ground points (glass or metal)
    railing(x1, z1, x2, z2, baseY, options = {}) {
      const h = options.h ?? 0.88;
      const glass = options.glass !== false;
      const trim = options.color ?? PALETTE.anthracite;
      const dx = x2 - x1;
      const dz = z2 - z1;
      const len = Math.hypot(dx, dz);
      if (len < 0.1) return;
      const cx = (x1 + x2) / 2;
      const cz = (z1 + z2) / 2;
      const ry = Math.atan2(dx, dz);

      b.box(cx, baseY + 0.04, cz, 0.08, 0.08, len, PALETTE.concreteDark, 0, ry, 0);
      b.box(cx, baseY + h, cz, 0.08, 0.06, len + 0.04, trim, 0, ry, 0);
      if (glass) {
        b.railGlass(cx, baseY + h / 2 + 0.02, cz, 0.04, h - 0.1, len - 0.06, 0, ry, 0);
      }
      const posts = Math.max(2, Math.round(len / 1.8) + 1);
      for (let i = 0; i < posts; i++) {
        const f = i / (posts - 1);
        b.box(x1 + dx * f, baseY + h / 2, z1 + dz * f, 0.06, h, 0.06, trim);
      }
    },

    // Stylized Mediterranean planter
    planter(x, baseY, z, options = {}) {
      const size = options.size ?? 0.65;
      const tall = options.tall ?? false;
      const potColor = options.potColor ?? PALETTE.terracotta;
      const ph = tall ? 0.6 : 0.46;
      b.soft(x, baseY + ph / 2, z, size, ph, size, potColor);
      if (tall) {
        b.cyl(x, baseY + ph + 0.3, z, 0.055, 0.075, 0.6, PALETTE.woodDark, 8);
        b.bush(x, baseY + ph + 0.82, z, size * 0.56, PALETTE.foliage);
      } else {
        b.bush(x, baseY + ph + size * 0.32, z, size * 0.52, PALETTE.foliage);
        if (q === "high") {
          b.bush(x - 0.12, baseY + ph + size * 0.4, z + 0.1, size * 0.32, PALETTE.foliageMid);
        }
      }
    },

    // Controlled emissive lighting fixture (no extra PointLight!)
    lightFixture(x, y, z, kind = "sconce", options = {}) {
      if (kind === "bollard") {
        b.cyl(x, y + 0.3, z, 0.075, 0.09, 0.6, PALETTE.anthracite, 8);
        b.fixture(x, y + 0.66, z, 0.12, 0.14, 0.12);
        b.cyl(x, y + 0.75, z, 0.09, 0.09, 0.04, PALETTE.anthracite, 8);
      } else if (kind === "downlight") {
        const w = options.w ?? 0.45;
        b.box(x, y, z, w + 0.08, 0.05, 0.2, PALETTE.anthracite);
        b.fixture(x, y - 0.03, z, w, 0.03, 0.14);
      } else {
        const dir = options.side === "left" ? -1 : 1;
        if (options.side === "left") {
          b.box(x - 0.04, y, z, 0.1, 0.22, 0.14, PALETTE.anthracite);
          b.fixture(x - 0.09, y - 0.02, z, 0.05, 0.14, 0.1);
        } else {
          b.box(x, y, z + dir * 0.04, 0.14, 0.22, 0.1, PALETTE.anthracite);
          b.fixture(x, y - 0.02, z + dir * 0.09, 0.1, 0.14, 0.05);
        }
      }
    },

    // Register a canvas sign board to be built into this tier
    signBoard(spec) {
      signs.push(spec);
    },
  };

  return b;
}

// ============================================================================
// Standard Building Contract (for all Paket 2–4 buildings + standalone preview)
// ============================================================================

export function createBuilding(config) {
  const {
    id,
    tiers,
    footprint = { w: 10, d: 8 },
    entry = [0, 3],
    servicePoints = [entry],
    origin = [0, 0],
    standalone = false,
    level: initialLevel = 1,
    quality: initialQuality = "high",
    brandHex: initialBrand = "#c83c35",
    tone: initialTone = "warm",
    pool = getSharedPool(),
  } = config;

  if (!Array.isArray(tiers) || tiers.length === 0) {
    throw new Error("Building '" + id + "' requires at least one tier builder.");
  }

  const maxLevel = tiers.length;
  const group = new T.Group();
  group.name = "building_" + id;
  if (!standalone) {
    group.position.set(origin[0], 0, origin[1]);
  }

  // Per-building dynamic materials (isolated so edit-mode tinting never bleeds across buildings).
  const solidMat = pool.sharedSolidMaterial();

  const brandMat = new T.MeshStandardMaterial({
    color: new T.Color(initialBrand),
    emissiveIntensity: 0,
    roughness: 0.65,
    metalness: 0.05,
  });
  brandMat.userData.buildingShared = true;

  const glassDay = new T.Color(PALETTE.glassDay);
  const glassNight = new T.Color(PALETTE.glassNightTint);
  const glassMat = new T.MeshStandardMaterial({
    color: glassDay.clone(),
    emissive: new T.Color(PALETTE.interiorWarmGlow),
    emissiveIntensity: 0,
    roughness: 0.22,
    metalness: 0.12,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  glassMat.userData.buildingShared = true;

  const railMat = new T.MeshStandardMaterial({
    color: new T.Color(PALETTE.railGlass),
    emissive: new T.Color(PALETTE.fixtureWarmGlow),
    emissiveIntensity: 0,
    roughness: 0.18,
    metalness: 0.08,
    transparent: true,
    opacity: 0.4,
    depthWrite: false,
  });
  railMat.userData.buildingShared = true;

  const interiorMat = new T.MeshStandardMaterial({
    color: new T.Color(PALETTE.interiorDay),
    emissive: new T.Color(PALETTE.interiorWarmGlow),
    emissiveIntensity: 0,
    roughness: 0.88,
  });
  interiorMat.userData.buildingShared = true;

  const fixtureMat = new T.MeshStandardMaterial({
    color: new T.Color(PALETTE.fixtureDay),
    emissive: new T.Color(PALETTE.fixtureWarmGlow),
    emissiveIntensity: 0,
    roughness: 0.35,
  });
  fixtureMat.userData.buildingShared = true;

  let activeLevel = 0;
  let activeQuality = normalizeQuality(initialQuality);
  let activeGroup = null;
  let activeSigns = [];
  let activeMeta = { roofY: 3.2, height: 3.5 };
  let currentBrandHex = initialBrand;
  let currentTone = initialTone;
  let currentEmblem = config.emblem;
  let currentDusk = 0;
  let disposed = false;

  function applyNightLight() {
    // Strictly keep lights off during daytime (dusk <= 0.02)
    const d = currentDusk <= 0.02 ? 0 : Math.min(1, currentDusk);
    const cool = currentTone === "cool";
    const scale = activeQuality === "low" ? 0.72 : 1;

    glassMat.color.copy(glassDay).lerp(glassNight, d * 0.4);
    glassMat.emissive.setHex(cool ? PALETTE.interiorCoolGlow : PALETTE.interiorWarmGlow);
    glassMat.emissiveIntensity = (id === "highwayCafe" || id === "diner" ? 0.53 : id === "depot" ? 0.35 : 0.46) * d * scale;

    railMat.emissive.setHex(cool ? PALETTE.fixtureCoolGlow : PALETTE.fixtureWarmGlow);
    railMat.emissiveIntensity = 0.18 * d * scale;

    interiorMat.emissive.setHex(cool ? PALETTE.interiorCoolGlow : PALETTE.interiorWarmGlow);
    interiorMat.emissiveIntensity = 0.92 * d * scale;

    fixtureMat.emissive.setHex(cool ? PALETTE.fixtureCoolGlow : PALETTE.fixtureWarmGlow);
    fixtureMat.emissiveIntensity = 1.15 * d * scale;

    for (const s of activeSigns) {
      s.mat.emissiveIntensity = 0.85 * d;
    }
  }

  function clearActiveTier() {
    if (activeGroup) {
      group.remove(activeGroup);
      disposeObject(activeGroup);
      activeGroup = null;
    }
    for (const s of activeSigns) s.dispose();
    activeSigns = [];
  }

  function normalizeArchArg(arch) {
    if (!arch) return { style: "classic", parts: {}, signature: "classic" };
    if (typeof arch === "string") return { style: arch, parts: {}, signature: arch };
    const style = arch.style || "classic";
    const parts = arch.parts && typeof arch.parts === "object" ? { ...arch.parts } : {};
    const signature = typeof arch.signature === "string" ? arch.signature : style;
    return { style, parts, signature };
  }

  let archSpec = normalizeArchArg(config.architecture);
  function rebuild(level, quality, force = false) {
    if (disposed) return false;
    const clamped = Math.max(1, Math.min(maxLevel, Math.floor(Number(level) || 1)));
    const nextQ = normalizeQuality(quality);
    if (!force && clamped === activeLevel && nextQ === activeQuality && activeGroup) {
      return false;
    }

    // Dispose previous level's unique geometries & canvas textures to prevent leaks.
    clearActiveTier();

    const builder = createPartBuilder(nextQ);
    builder.level = clamped;
    builder.architecture = archSpec.style;
    builder.arch = archSpec;
    builder.partStyle = (partKey) => archSpec.parts[partKey] || archSpec.style;
    const tierResult =
      tiers[clamped - 1](builder, {
        level: clamped,
        quality: nextQ,
        footprint,
        entry,
        servicePoints,
        standalone,
      }) || {};

    const tierGroup = new T.Group();
    tierGroup.name = `${id}_tier_${clamped}_${nextQ}`;

    const shadows = nextQ !== "low";
    const meshes = [
      buildBucketMesh(builder.buckets.solid, solidMat, shadows, true),
      buildBucketMesh(builder.buckets.brand, brandMat, shadows, true),
      buildBucketMesh(builder.buckets.interior, interiorMat, false, true),
      buildBucketMesh(builder.buckets.glass, glassMat, false, false),
      buildBucketMesh(builder.buckets.rail, railMat, false, false),
      buildBucketMesh(builder.buckets.fixture, fixtureMat, false, false),
    ];
    for (const m of meshes) {
      if (m) tierGroup.add(m);
    }

    const builtSigns = builder.signs.map((s) => {
      const board = createSignBoard(s, currentBrandHex, currentEmblem);
      tierGroup.add(board.mesh);
      return board;
    });

    group.add(tierGroup);
    activeGroup = tierGroup;
    activeSigns = builtSigns;
    activeLevel = clamped;
    activeQuality = nextQ;
    activeMeta = tierResult.meta ?? { roofY: 3.2, height: 3.5 };
    applyNightLight();
    return true;
  }

  rebuild(initialLevel, initialQuality);

  return {
    id,
    group,
    footprint,
    entry,
    servicePoints,
    maxLevel,
    standalone,
    getLevel: () => activeLevel,
    getArchitecture: () => archSpec.signature,
    setArchitecture(nextArch) {
      if (disposed) return false;
      const resolved = normalizeArchArg(nextArch);
      if (resolved.signature === archSpec.signature) return false;
      archSpec = resolved;
      return rebuild(activeLevel, activeQuality, true);
    },
    getQuality: () => activeQuality,
    getMeta: () => activeMeta,
    setLevel(level) {
      return rebuild(level, activeQuality);
    },
    refresh(level = activeLevel) {
      return rebuild(level, activeQuality, true);
    },
    setQuality(quality) {
      return rebuild(activeLevel, quality);
    },
    setBrand(theme, tone = currentTone, emblem = currentEmblem) {
      if (disposed) return;
      currentBrandHex = theme.primaryHex ?? currentBrandHex;
      currentTone = tone || "warm";
      if (emblem !== undefined) currentEmblem = emblem || undefined;
      if (theme.primaryNum !== undefined) {
        brandMat.color.setHex(theme.primaryNum);
      } else {
        brandMat.color.set(currentBrandHex);
      }
      for (const s of activeSigns) s.paint(currentBrandHex, currentEmblem);
      applyNightLight();
    },
    updateNightLight(dusk, options = {}) {
      if (disposed) return;
      currentDusk = Math.max(0, Math.min(1, Number(dusk) || 0));
      if (options.tone) currentTone = options.tone;
      if (options.quality) rebuild(activeLevel, options.quality);
      applyNightLight();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      clearActiveTier();
      brandMat.dispose();
      glassMat.dispose();
      railMat.dispose();
      interiorMat.dispose();
      fixtureMat.dispose();
    },
  };
}

// ============================================================================
// Centralized Night Lighting & Brand Hub (shared across all Paket 2–4 models)
// ============================================================================

export function createLightingHub() {
  const buildings = new Set();
  let lastDusk = 0;
  let lastQuality = "high";
  let lastTone = "warm";
  let lastTheme = null;
  let lastEmblem = undefined;

  return {
    register(building) {
      if (!building) return;
      buildings.add(building);
      if (lastTheme) building.setBrand(lastTheme, lastTone, lastEmblem);
      building.updateNightLight(lastDusk, {
        quality: lastQuality,
        tone: lastTone,
      });
    },
    unregister(building) {
      buildings.delete(building);
    },
    updateNightLight(dusk, quality = lastQuality, tone = lastTone) {
      lastDusk = dusk;
      lastQuality = normalizeQuality(quality);
      lastTone = tone;
      for (const b of buildings) {
        b.updateNightLight(dusk, { quality: lastQuality, tone: lastTone });
      }
    },
    setBrand(theme, tone = lastTone, emblem = lastEmblem) {
      lastTheme = theme;
      lastTone = tone;
      lastEmblem = emblem || undefined;
      for (const b of buildings) b.setBrand(theme, tone, lastEmblem);
    },
    count: () => buildings.size,
  };
}
