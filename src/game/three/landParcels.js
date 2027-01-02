import * as T from "three";
import { SURFACE_TONE_META } from "../../core/architecture";
import {
  EAST_WING_REQUIRED_OFFICE_LEVEL,
  EAST_WING_UNLOCK_COST,
  WEST_NORTH_COST, WEST_SOUTH_COST, WEST_FRONT_COST, WEST_BACK_COST,
  REAR_LAND_COST,
  REAR_LAND_REQUIRED_OFFICE,
} from "../../core/config";
import { isGodMode } from "../../core/economy";
import { formatTL } from "../../core/format";
import { GROUND_Y, PALETTE } from "./models/shared.js";
import {
  REAR_LAND_MAX_Z,
  WORLD_HALF_LENGTH,
  WORLD_OUTER_X, eastOuterX, westPlots,
} from "./layout";

// ============================================================================
// Paket 8 & Paket 9B.3-C — Owned Station Perimeter Wall & Fenced For-Sale Parcels
// - Rear Land (west-north): x in [-56, -14], z in [-52, -34]
//     Leaves x in [-14, -6], z in [-52, -34] 100% open & paved for west exit
//     gate (-8, -50) so no vehicle ever clips the property fence.
// - East Wing (east): x in [39.2, 56], z in [-52, +52] (symmetric with West ±52;
//     wall at x=39.25 and fence at x=39.65 sit cleanly clear of default Cafe &
//     ParkingLot x<=39.0 while layout build-lock stays at EAST_WING_MIN_X = 38).
// - Zero PointLight / SpotLight, zero kit.js pressure, strict GPU dispose().
// - Strict Y-layer discipline:
//     0.040 : base ground (grounds.js)
//     0.054 : wild dirt patches inside locked meadow
//     0.066 : unified owned station asphalt (pavement.js)
// ============================================================================

export const LAND_ZONES = Object.freeze({
  rearLand: Object.freeze({
    id: "rearLand",
    minX: -WORLD_OUTER_X,
    maxX: -14,
    minZ: -WORLD_HALF_LENGTH,
    maxZ: REAR_LAND_MAX_Z,
    cost: REAR_LAND_COST,
    requiredOffice: REAR_LAND_REQUIRED_OFFICE,
    title: "ARKA ARAZİ",
    billboardPos: [-35, -43],
    billboardYaw: -0.52,
    billboardSize: [5.9, 3.3],
    gateEdge: "south",
  }),
  // Leave the shared access lane along the highway clear for both gates.
  westNorth: Object.freeze({
    ...westPlots({})[0], cost: WEST_NORTH_COST,
    requiredOffice: 1, title: "KUZEY PARSELİ", billboardPos: [-35, -26],
    billboardYaw: -0.52, billboardSize: [6.4, 3.6], gateEdge: "east",
  }),
  westSouth: Object.freeze({
    ...westPlots({})[1], cost: WEST_SOUTH_COST,
    requiredOffice: 1, title: "GÜNEY PARSELİ", billboardPos: [-35, 26],
    billboardYaw: -0.52, billboardSize: [6.4, 3.6], gateEdge: "east",
  }),
  eastWing: Object.freeze({
    id: "eastWing",
    minX: 39.2,
    maxX: WORLD_OUTER_X,
    minZ: -WORLD_HALF_LENGTH,
    maxZ: WORLD_HALF_LENGTH,
    cost: EAST_WING_UNLOCK_COST,
    requiredOffice: EAST_WING_REQUIRED_OFFICE_LEVEL,
    title: "DOĞU KANADI",
    billboardPos: [47.5, 0],
    billboardYaw: -0.62,
    billboardSize: [6.4, 3.6],
    gateEdge: "west",
  }),
});

const legacyZones = Object.values(LAND_ZONES);
const parallel = { westLayout: "parallel" };
const [front, back] = westPlots(parallel);
const east = { ...LAND_ZONES.eastWing, maxX: eastOuterX(parallel) };
const parallelZones = [
  LAND_ZONES.rearLand,
  { ...LAND_ZONES.westNorth, ...front, title: "YOL KENARI", cost: WEST_FRONT_COST, skipWest: true,
    billboardPos: [(front.minX + front.maxX) / 2, 0] },
  { ...LAND_ZONES.westSouth, ...back, title: "ARKA PARSEL", cost: WEST_BACK_COST, needsFront: true,
    billboardPos: [(back.minX + back.maxX) / 2, 0] },
  { ...east, billboardPos: [(east.minX + east.maxX) / 2, 0] },
];
const zonesFor = state => state.westLayout === "parallel" ? parallelZones : legacyZones;
function locked(id, state) {
  const split = state.westSouthUnlocked !== undefined;
  if (id === "eastWing") return !state.eastWingUnlocked;
  if (id === "westSouth") return split && !state.westSouthUnlocked;
  return !state.rearLandUnlocked && (split ? id === "westNorth" : id === "rearLand");
}

export function getLockedLandRects(state) {
  if (!state) return [];
  return zonesFor(state).filter(zone => locked(zone.id, state)).map(z => ({
    id: z.id, x: (z.minX + z.maxX) / 2, z: (z.minZ + z.maxZ) / 2,
    w: (z.maxX - z.minX) / 2, h: (z.maxZ - z.minZ) / 2,
  }));
}

export function isInLockedLand(x, z, state) {
  if (!state) return false;
  return zonesFor(state).some(r => locked(r.id, state) &&
    x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ);
}

const _mat4 = new T.Matrix4();
const _quat = new T.Quaternion();
const _euler = new T.Euler();
const _pos = new T.Vector3();
const _scale = new T.Vector3(1, 1, 1);
const _col = new T.Color();

function createBucket() {
  return { position: [], normal: [], color: [], index: [] };
}

function appendGeo(bucket, geo, x, y, z, colorHex, rx = 0, ry = 0, rz = 0) {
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

function addBox(bucket, x, y, z, w, h, d, colorHex, rx = 0, ry = 0, rz = 0) {
  appendGeo(bucket, new T.BoxGeometry(w, h, d), x, y, z, colorHex, rx, ry, rz);
}

function addBush(bucket, x, y, z, radius, colorHex) {
  appendGeo(
    bucket,
    new T.DodecahedronGeometry(radius, 0),
    x,
    y,
    z,
    colorHex,
  );
}

function buildBucketGeo(bucket) {
  if (!bucket.position.length) return null;
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(bucket.position, 3));
  g.setAttribute("normal", new T.Float32BufferAttribute(bucket.normal, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(bucket.color, 3));
  g.setIndex(bucket.index);
  g.computeBoundingSphere();
  return g;
}

// ============================================================================
// Owned Station Perimeter Curb & Modern Short Architectural Wall
// ============================================================================

function addWallSpan(bucket, x1, z1, x2, z2, toneColors) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const len = Math.hypot(dx, dz);
  if (len < 0.25) return;
  const cx = (x1 + x2) * 0.5;
  const cz = (z1 + z2) * 0.5;
  const ry = Math.atan2(dx, dz);
  const footingHex = toneColors.footing;
  const copingHex = toneColors.coping;
  const capHex = toneColors.cap;

  // Light concrete curb footing (grounded cleanly at GROUND_Y = 0.04)
  addBox(bucket, cx, GROUND_Y + 0.11, cz, 0.44, 0.22, len + 0.2, footingHex, 0, ry, 0);
  // Modern short dark anthracite wall body
  addBox(bucket, cx, GROUND_Y + 0.48, cz, 0.26, 0.54, len, PALETTE.slate, 0, ry, 0);
  // Clean pale stone coping cap
  addBox(bucket, cx, GROUND_Y + 0.79, cz, 0.34, 0.08, len + 0.08, copingHex, 0, ry, 0);

  // Architectural square pillars at corners and every ~9 m (lean merged geometry across 104 m spans)
  const count = Math.max(1, Math.round(len / 9.0));
  for (let i = 0; i <= count; i++) {
    const f = i / count;
    const px = x1 + dx * f;
    const pz = z1 + dz * f;
    addBox(bucket, px, GROUND_Y + 0.46, pz, 0.42, 0.92, 0.42, PALETTE.anthracite, 0, ry, 0);
    addBox(bucket, px, GROUND_Y + 0.95, pz, 0.48, 0.08, 0.48, capHex, 0, ry, 0);
  }
}

function buildPerimeterGeometry(rearUnlocked, eastUnlocked, curbTone, south, state) {
  const b = createBucket();
  const outerZ = WORLD_HALF_LENGTH + 0.25; // ±52.25 symmetric on west & east
  const outerX = WORLD_OUTER_X + 0.25;     // ±56.25
  const toneMeta = SURFACE_TONE_META[curbTone];
  const toneColors =
    curbTone === "standard" || !toneMeta
      ? {
          footing: PALETTE.concrete,
          coping: PALETTE.plaster,
          cap: PALETTE.plasterLight,
        }
      : {
          footing: toneMeta.curbHex,
          coping: toneMeta.plazaHex,
          cap: toneMeta.plazaHex,
        };

  // ---- WEST SIDE OWNED BOUNDARY ----
  if (state.westLayout === "parallel") {
    const edge = south ? -outerX : (rearUnlocked ? front.minX : -9.35) - 0.15;
    addWallSpan(b, edge, -outerZ, edge, outerZ, toneColors);
    if (rearUnlocked) for (const z of [-outerZ, outerZ]) addWallSpan(b, edge, z, -11.5, z, toneColors);
  } else if (south !== undefined) {
    for (const side of [-1, 1]) {
      const owned = side < 0 ? rearUnlocked : south;
      const edge = owned ? -outerX : -14.15;
      addWallSpan(b, edge, 0, edge, side * outerZ, toneColors);
      if (owned) addWallSpan(b, edge, side * outerZ, -11.5, side * outerZ, toneColors);
    }
  } else {
    const westNorthZ = rearUnlocked ? -outerZ : REAR_LAND_MAX_Z + 0.15;
    // South border (clear of west entry gate at [-8, +50])
    addWallSpan(b, -outerX, outerZ, -11.5, outerZ, toneColors);
    // Outer west border
    addWallSpan(b, -outerX, westNorthZ, -outerX, outerZ, toneColors);
    if (rearUnlocked) {
      // Full north border (clear of west exit gate at [-8, -50])
      addWallSpan(b, -outerX, -outerZ, -11.5, -outerZ, toneColors);
    } else {
      // Separates owned west yard from locked Rear Land while keeping west exit corridor [-14..-6] open
      addWallSpan(b, -outerX, westNorthZ, -14.15, westNorthZ, toneColors);
      addWallSpan(b, -14.15, -outerZ, -14.15, westNorthZ, toneColors);
    }
  }
  // ---- EAST SIDE OWNED BOUNDARY (symmetric Z = ±52.25; locked wall at 39.25 clears Cafe/ParkingLot x<=39) ----
  const eastMaxX = eastUnlocked ? eastOuterX(state) + 0.25 : LAND_ZONES.eastWing.minX + 0.05;
  // North border (clear of east entry gate at [+8, -50])
  addWallSpan(b, 11.5, -outerZ, eastMaxX, -outerZ, toneColors);
  // South border (clear of east exit gate at [+8, +50])
  addWallSpan(b, 11.5, outerZ, eastMaxX, outerZ, toneColors);
  // Outer east border
  addWallSpan(b, eastMaxX, -outerZ, eastMaxX, outerZ, toneColors);

  return buildBucketGeo(b);
}

// ============================================================================
// Locked For-Sale Parcel Fence + Natural Meadow Details (Merged Geometry)
// ============================================================================

const COL_POST = 0x67727c;
const COL_RAIL = 0x828e98;
const COL_WIRE = 0x9aa6af;
const COL_GATE = 0x2b363f;
const COL_GATE_ACCENT = 0xc83c35;
const COL_DIRT = 0x9e9273;
const COL_GRASS_A = 0x4c8248;
const COL_GRASS_B = 0x5f9454;
const COL_ROCK = 0x8d897f;

function addFenceSpan(bucket, x1, z1, x2, z2, hasGate = false) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const len = Math.hypot(dx, dz);
  if (len < 0.4) return;
  const ry = Math.atan2(dx, dz);
  const ux = dx / len;
  const uz = dz / len;

  const gateHalf = hasGate && len >= 10 ? 2.4 : 0;
  const mid = len * 0.5;

  function drawSection(s0, s1) {
    const slen = s1 - s0;
    if (slen < 0.3) return;
    const midS = (s0 + s1) * 0.5;
    const cx = x1 + ux * midS;
    const cz = z1 + uz * midS;

    // Horizontal steel rails (top, mid, bottom wire)
    addBox(bucket, cx, GROUND_Y + 1.42, cz, 0.06, 0.06, slen, COL_RAIL, 0, ry, 0);
    addBox(bucket, cx, GROUND_Y + 0.84, cz, 0.045, 0.045, slen, COL_WIRE, 0, ry, 0);
    addBox(bucket, cx, GROUND_Y + 0.3, cz, 0.045, 0.045, slen, COL_WIRE, 0, ry, 0);

    // Posts every ~4.5 m + subtle vertical pickets (lean merged geometry on 104 m spans)
    const bays = Math.max(1, Math.round(slen / 4.5));
    const bayLen = slen / bays;
    for (let i = 0; i <= bays; i++) {
      const s = s0 + i * bayLen;
      const px = x1 + ux * s;
      const pz = z1 + uz * s;
      addBox(bucket, px, GROUND_Y + 0.1, pz, 0.22, 0.2, 0.22, PALETTE.concreteDark, 0, ry, 0);
      addBox(bucket, px, GROUND_Y + 0.78, pz, 0.1, 1.52, 0.1, COL_POST, 0, ry, 0);
      if (i < bays) {
        const bx = x1 + ux * (s + bayLen * 0.5);
        const bz = z1 + uz * (s + bayLen * 0.5);
        // Subtle vertical wire pickets inside each bay
        for (const frac of [-0.25, 0.25]) {
          addBox(
            bucket,
            bx + ux * bayLen * frac,
            GROUND_Y + 0.84,
            bz + uz * bayLen * frac,
            0.028,
            1.14,
            0.028,
            COL_WIRE,
            0,
            ry,
            0,
          );
        }
      }
    }
  }

  if (gateHalf > 0) {
    drawSection(0, mid - gateHalf);
    drawSection(mid + gateHalf, len);
    // Double-leaf locked property gate in the center of the station-facing fence
    for (const sgn of [-1, 1]) {
      const gx = x1 + ux * (mid + sgn * gateHalf);
      const gz = z1 + uz * (mid + sgn * gateHalf);
      addBox(bucket, gx, GROUND_Y + 0.86, gz, 0.16, 1.68, 0.16, COL_GATE, 0, ry, 0);
      const lx = x1 + ux * (mid + sgn * gateHalf * 0.5);
      const lz = z1 + uz * (mid + sgn * gateHalf * 0.5);
      const leafLen = gateHalf - 0.12;
      addBox(bucket, lx, GROUND_Y + 1.38, lz, 0.08, 0.08, leafLen, COL_GATE, 0, ry, 0);
      addBox(bucket, lx, GROUND_Y + 0.32, lz, 0.08, 0.08, leafLen, COL_GATE, 0, ry, 0);
      addBox(bucket, lx, GROUND_Y + 0.85, lz, 0.06, 0.14, leafLen, COL_GATE_ACCENT, 0, ry, 0);
    }
  } else {
    drawSection(0, len);
  }
}

function buildForSaleLotGeometry(zone) {
  const b = createBucket();
  const pad = 0.45;
  const x0 = zone.minX + (zone.skipWest ? -pad : pad);
  // Clear the public sidewalk and frontage rail on the parallel frontage without shrinking its purchase area.
  const x1 = (zone.maxX === front.maxX ? -9.35 : zone.maxX) - pad;
  const z0 = zone.minZ + pad;
  const z1 = zone.maxZ - pad;

  // Perimeter fence around all 4 sides of the locked meadow parcel
  addFenceSpan(b, x0, z0, x1, z0, zone.gateEdge === "north");
  addFenceSpan(b, x1, z0, x1, z1, zone.gateEdge === "east");
  addFenceSpan(b, x1, z1, x0, z1, zone.gateEdge === "south");
  if (!zone.skipWest) addFenceSpan(b, x0, z1, x0, z0, zone.gateEdge === "west");

  // Natural wild meadow accents (dirt patches at y = 0.054, bushes & field stones)
  const [bx, bz] = zone.billboardPos;
  let seed = zone.id === "rearLand" ? 131 : 277;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // Subtle unpaved dirt/earth patches (y = 0.054: above 0.04 grass, below 0.066 asphalt & 0.105 edit grid)
  const dirtCount = zone.id === "eastWing" ? 7 : 4;
  for (let i = 0; i < dirtCount; i++) {
    const px = x0 + 2.5 + rnd() * Math.max(2, x1 - x0 - 5);
    const pz = z0 + 2.5 + rnd() * Math.max(2, z1 - z0 - 5);
    const w = 2.4 + rnd() * 2.6;
    const d = 1.8 + rnd() * 2.4;
    addBox(b, px, 0.054, pz, w, 0.012, d, COL_DIRT, 0, rnd() * Math.PI, 0);
  }

  // Wild grass bushes & small rocks (stay cleanly clear of the central billboard!)
  const floraCount = zone.id === "eastWing" ? 14 : 9;
  for (let i = 0; i < floraCount; i++) {
    const px = x0 + 2.0 + rnd() * Math.max(2, x1 - x0 - 4);
    const pz = z0 + 2.0 + rnd() * Math.max(2, z1 - z0 - 4);
    if (Math.hypot(px - bx, pz - bz) < 4.8) continue;
    if (i % 3 === 0) {
      const r = 0.32 + rnd() * 0.24;
      addBush(b, px, GROUND_Y + r * 0.45, pz, r, COL_ROCK);
    } else {
      const r = 0.48 + rnd() * 0.36;
      addBush(b, px, GROUND_Y + r * 0.6, pz, r, i % 2 ? COL_GRASS_A : COL_GRASS_B);
      if (r > 0.62) {
        addBush(b, px + 0.38, GROUND_Y + r * 0.42, pz - 0.22, r * 0.65, COL_GRASS_B);
      }
    }
  }

  return buildBucketGeo(b);
}

// ============================================================================
// Dynamic 3D "SATILIK ARSA" Realtor Billboard (CanvasTexture + DataTexture fallback)
// ============================================================================

function createRealtorBillboard(zone) {
  const [px, pz] = zone.billboardPos;
  const [bw, bh] = zone.billboardSize;
  const legH = 2.35;
  const boardCenterY = GROUND_Y + legH + bh * 0.5;

  const group = new T.Group();
  group.name = "realtor_billboard_" + zone.id;
  group.position.set(px, 0, pz);
  group.rotation.y = zone.billboardYaw;

  // Frame, concrete footings & twin steel legs (merged into 1 static mesh)
  const fb = createBucket();
  const legOffX = bw * 0.34;
  for (const s of [-1, 1]) {
    addBox(fb, s * legOffX, GROUND_Y + 0.14, 0, 0.52, 0.28, 0.52, PALETTE.concreteDark);
    addBox(fb, s * legOffX, GROUND_Y + (legH + bh * 0.5) * 0.5, -0.06, 0.18, legH + bh * 0.5, 0.18, PALETTE.anthracite);
    // Rear diagonal support strut
    addBox(fb, s * legOffX, GROUND_Y + 1.1, -0.62, 0.11, 2.35, 0.11, PALETTE.slate, 0.42, 0, 0);
  }
  // Framing board housing & subtle accent trim
  addBox(fb, 0, boardCenterY, -0.08, bw + 0.28, bh + 0.28, 0.18, PALETTE.anthracite);
  addBox(fb, 0, boardCenterY + bh * 0.5 + 0.16, 0.02, bw + 0.34, 0.12, 0.24, 0xc83c35);

  const frameGeo = buildBucketGeo(fb);
  const frameMat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.74,
    metalness: 0.08,
  });
  const frameMesh = new T.Mesh(frameGeo, frameMat);
  frameMesh.castShadow = true;
  frameMesh.receiveShadow = true;
  group.add(frameMesh);

  // Canvas texture (or headless DataTexture fallback when document is unavailable)
  const hasCanvas =
    typeof document !== "undefined" && typeof document.createElement === "function";
  let canvas = null;
  let ctx = null;
  let tex = null;

  if (hasCanvas) {
    canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 288;
    ctx = canvas.getContext?.("2d") ?? null;
  }
  if (canvas && ctx) {
    tex = new T.CanvasTexture(canvas);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 4;
  } else {
    const data = new Uint8Array(4 * 4 * 4);
    data.fill(245);
    tex = new T.DataTexture(data, 4, 4, T.RGBAFormat);
    tex.needsUpdate = true;
  }

  const faceMat = new T.MeshStandardMaterial({
    map: tex,
    emissive: new T.Color(0xfff4e0),
    emissiveMap: tex,
    emissiveIntensity: 0,
    roughness: 0.52,
  });
  faceMat.userData.managedSign = true;

  const faceGeo = new T.PlaneGeometry(bw, bh);
  const faceMesh = new T.Mesh(faceGeo, faceMat);
  faceMesh.position.set(0, boardCenterY, 0.03);
  group.add(faceMesh);

  let statusKey = "";
  let currentStatus = "officeLocked";
  let currentBadge = `OFİS SV.${zone.requiredOffice} GEREKLİ`;
  let paintCount = 0;

  function paintFace(status, badgeText) {
    currentStatus = status;
    currentBadge = badgeText;
    paintCount++;
    if (!ctx || !canvas) return;
    const W = canvas.width;
    const H = canvas.height;

    // Crisp cream-white realtor background with subtle border
    ctx.fillStyle = "#faf6ee";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#22303c";
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, W - 10, H - 10);

    // Classic crimson header ribbon: SATILIK ARSA
    ctx.fillStyle = "#c8322b";
    ctx.fillRect(10, 10, W - 20, 66);
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = '900 38px "Segoe UI", Arial, sans-serif';
    ctx.fillText("SATILIK ARSA", W / 2, 44);

    // Parcel name
    ctx.fillStyle = "#253440";
    ctx.font = '800 30px "Segoe UI", Arial, sans-serif';
    ctx.fillText(zone.title, W / 2, 114);

    // Bold price readout
    ctx.fillStyle = "#14202b";
    ctx.font = '900 54px "Segoe UI", Arial, sans-serif';
    ctx.fillText(formatTL(zone.cost), W / 2, 174, W - 56);

    // Dynamic bottom status pill
    const pillBg =
      status === "affordable"
        ? "#18965d"
        : status === "ready"
          ? "#255785"
          : "#b5691d";
    ctx.fillStyle = pillBg;
    ctx.fillRect(54, 218, W - 108, 48);
    ctx.fillStyle = "#ffffff";
    ctx.font = '800 24px "Segoe UI", Arial, sans-serif';
    ctx.fillText(badgeText, W / 2, 243, W - 130);

    tex.needsUpdate = true;
  }

  function updateStatus(state) {
    const god = Boolean(state && isGodMode(state));
    const officeLv = state?.officeLevel ?? 1;
    const cash = state?.cash ?? 0;
    const waiting = zone.needsFront && !state?.rearLandUnlocked;
    const officeOk = !waiting && (god || officeLv >= zone.requiredOffice);
    const affordable = officeOk && (god || cash >= zone.cost);

    const nextStatus = !officeOk
      ? "officeLocked"
      : affordable
        ? "affordable"
        : "ready";
    const badge = waiting ? "ÖNCE YOL KENARI" : !officeOk
      ? `OFİS SV.${zone.requiredOffice} GEREKLİ`
      : affordable
        ? "✓ HEMEN SATIN AL"
        : "SATIN ALMAK İÇİN TIKLA";
    const key = nextStatus + "|" + badge;
    if (key === statusKey) return false;
    statusKey = key;
    paintFace(nextStatus, badge);
    return true;
  }

  // Initial paint
  updateStatus(null);

  // World-space click bounding box covering the billboard cleanly
  const clickBox = new T.Box3().setFromCenterAndSize(
    new T.Vector3(px, boardCenterY * 0.65, pz),
    new T.Vector3(bw + 1.4, boardCenterY + bh * 0.5 + 0.5, bw + 1.4),
  );

  return {
    group,
    faceMat,
    clickBox,
    updateStatus,
    getState: () => ({
      id: zone.id,
      status: currentStatus,
      badge: currentBadge,
      cost: zone.cost,
      paintCount,
      emissiveIntensity: faceMat.emissiveIntensity,
    }),
    setNight(dusk, quality) {
      const d = dusk <= 0.02 ? 0 : Math.min(1, dusk);
      const qScale = quality === "battery" || quality === "low" ? 0.72 : 1;
      faceMat.emissiveIntensity = 0.52 * d * qScale;
    },
    dispose() {
      frameGeo?.dispose();
      frameMat.dispose();
      faceGeo.dispose();
      tex.dispose();
      faceMat.dispose();
    },
  };
}

// ============================================================================
// Main Controller: createLandParcels(scene)
// ============================================================================

export function createLandParcels(scene) {
  const group = new T.Group();
  group.name = "land_parcels";
  scene.add(group);

  const sharedMat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.84,
    metalness: 0.04,
  });

  // 1. Owned station perimeter curb & short wall (rebuilt only when unlock state flips)
  const perimeterMesh = new T.Mesh(new T.BufferGeometry(), sharedMat);
  perimeterMesh.name = "station_perimeter_wall";
  perimeterMesh.castShadow = true;
  perimeterMesh.receiveShadow = true;
  group.add(perimeterMesh);

  // Recreate only the changed parcel models when loading another layout.
  const parcels = {};
  let zones;
  function createParcel(zone) {
    const lotGroup = new T.Group();
    lotGroup.name = "for_sale_" + zone.id;

    const lotGeo = buildForSaleLotGeometry(zone);
    const lotMesh = new T.Mesh(lotGeo, sharedMat);
    lotMesh.name = "fence_and_meadow_" + zone.id;
    lotMesh.castShadow = true;
    lotMesh.receiveShadow = true;
    lotGroup.add(lotMesh);

    const billboard = createRealtorBillboard(zone);
    lotGroup.add(billboard.group);
    group.add(lotGroup);

    const lotClickBox = new T.Box3(
      new T.Vector3(zone.minX, 0, zone.minZ),
      new T.Vector3(zone.maxX, 0.05, zone.maxZ),
    );

    parcels[zone.id] = {
      zone,
      group: lotGroup,
      lotMesh,
      lotGeo,
      billboard,
      lotClickBox,
    };
  }

  let lastUnlockKey = "";
  let perimeterRebuilds = 0;
  let disposed = false;

  function rebuildPerimeter(rearUnlocked, eastUnlocked, curbTone, south, state) {
    const tone = SURFACE_TONE_META[curbTone] ? curbTone : "standard";
    const key = `${Number(rearUnlocked)}:${Number(eastUnlocked)}:${tone}:${south}:${state.westLayout}`;
    if (key === lastUnlockKey) return false;
    lastUnlockKey = key;
    perimeterRebuilds++;

    const prev = perimeterMesh.geometry;
    const next = buildPerimeterGeometry(rearUnlocked, eastUnlocked, tone, south, state);
    perimeterMesh.geometry = next ?? new T.BufferGeometry();
    perimeterMesh.visible = Boolean(next);
    if (prev) prev.dispose();
    return true;
  }

  function sync(state, curbTone = "standard") {
    if (disposed) return false;
    const rearUnlocked = Boolean(state?.rearLandUnlocked);
    const eastUnlocked = Boolean(state?.eastWingUnlocked);

    if (zones !== zonesFor(state)) {
      zones = zonesFor(state);
      for (const zone of zones) {
        const old = parcels[zone.id];
        if (old?.zone === zone) continue;
        if (old) {
          group.remove(old.group);
          old.lotGeo.dispose();
          old.billboard.dispose();
        }
        createParcel(zone);
      }
    }
    let changed = rebuildPerimeter(rearUnlocked, eastUnlocked, curbTone, state.westSouthUnlocked, state);
    for (const zone of zones) {
      const parcel = parcels[zone.id];
      const visible = locked(zone.id, state);
      if (parcel.group.visible !== visible) {
        parcel.group.visible = visible;
        changed = true;
      }
      if (visible && parcel.billboard.updateStatus(state)) changed = true;
    }
    return changed;
  }

  // Initial default sync (both locked)
  sync({ rearLandUnlocked: false, eastWingUnlocked: false, officeLevel: 1, cash: 0 });

  function updateNightLight(dusk, opts = {}) {
    if (disposed) return;
    const quality = typeof opts === "string" ? opts : opts?.quality || "high";
    for (const zone of zones) parcels[zone.id].billboard.setNight(dusk, quality);
  }

  // Give elevated signs priority over the ground beneath the ray.
  function hitTest(ray) {
    if (!ray) return null;
    for (const { id } of zones) {
      const p = parcels[id];
      if (p.group.visible && ray.intersectsBox(p.billboard.clickBox)) return id;
    }
    for (const { id } of zones) {
      const p = parcels[id];
      if (p.group.visible && ray.intersectsBox(p.lotClickBox)) return id;
    }
    return null;
  }

  return {
    id: "landParcels",
    group,
    perimeterMesh,
    parcels,
    sync,
    updateNightLight,
    setBrand() {},
    hitTest,
    getBillboardState() {
      return {
        westNorth: { visible: parcels.westNorth.group.visible, ...parcels.westNorth.billboard.getState() },
        westSouth: { visible: parcels.westSouth.group.visible, ...parcels.westSouth.billboard.getState() },
        rearLand: {
          visible: parcels.rearLand.group.visible,
          ...parcels.rearLand.billboard.getState(),
        },
        eastWing: {
          visible: parcels.eastWing.group.visible,
          ...parcels.eastWing.billboard.getState(),
        },
      };
    },
    stats() {
      return {
        rearLocked: parcels.rearLand.group.visible || parcels.westNorth.group.visible,
        southLocked: parcels.westSouth.group.visible,
        eastLocked: parcels.eastWing.group.visible,
        perimeterRebuilds,
        geometries:
          Number(perimeterMesh.visible) +
          (parcels.rearLand.group.visible ? 3 : 0) +
          (parcels.westNorth.group.visible ? 3 : 0) +
          (parcels.westSouth.group.visible ? 3 : 0) +
          (parcels.eastWing.group.visible ? 3 : 0),
      };
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      perimeterMesh.geometry?.dispose();
      for (const p of Object.values(parcels)) {
        p.lotGeo?.dispose();
        p.billboard.dispose();
      }
      sharedMat.dispose();
      scene.remove(group);
    },
  };
}
