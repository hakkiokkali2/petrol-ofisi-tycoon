import { getLockedLandRects } from "./landParcels.js";
import {
  GATE_OFFSET, WORLD_OUTER_X, eastOuterX,
  items,
  slots,
  resolve,
  isStructureActive,
} from "./layout";
import {
  compileRoute,
  sampleRouteAtDistance,
  getVehicleProfile,
} from "./motion.js";

// Solid parts, expressed in parcel-local metres. Paved drives and open service
// channels are intentionally separate from the land reserved for construction.
export function obstacles(moves, state, opts) {
  const boxes = getLockedLandRects(state);
  for (const id of Object.keys(items)) {
    if (state) {
      if (!isStructureActive(state, id, opts)) continue;
    } else if (slots[id] && !moves[id] && !isStructureActive(null, id, opts)) {
      continue;
    }
    const p = resolve(moves, id);
    const add = (u, v, w, h) => {
      const [x, z] = p.point(items[id][1] + u, items[id][2] + v);
      boxes.push({ id, x, z, w: p.r % 2 ? h : w, h: p.r % 2 ? w : h });
    };
    if (id === "market") add(0, 0, 6.4, 4.4);
    else if (id === "highwayCafe") add(0.35, 0, 4.25, 3.4);
    else if (id === "helipad") add(0, -4.4, 4, 0.22);
    else if (id === "greenPark") add(0, 0, 4, 4);
    else if (id === "depot") {
      add(-4.2, -4.4, 6.6, 2.1);
      add(7.2, -4.4, 2.7, 1.65);
      add(-3, -1.65, 1.6, 0.4);
      for (const x of [1.4, 4.5, 4.8, 9.6]) add(x, -1.5, 0.15, 0.3);
    } else if (id === "board") add(0, 0, 1.8, 0.48);
    else if (id.startsWith("pump")) add(0, 0, 0.78, 1.65);
    else if (id === "freight") add(0, 0, 0.87, 1.88);
    else if (id === "airWater") add(-2.25, 0, 0.925, 2.2);
    else if (["carWash", "tireService", "evCharger"].includes(id)) {
      for (const side of [-1, 1]) add(side * 2.12, 0, 0.66, 4);
    } else if (id === "parkingLot") {
      add(0, -4.65, 8.7, 0.12);
      add(8.45, 1, 0.55, 0.7);
      for (const x of [-8.7, 8.7]) add(x, -3.75, 0.12, 0.12);
    } else if (id === "motel" || id === "diner")
      add(0, -1.5, p.id === "motel" ? 6.3 : 4.3, 3.1);
    else if (id === "fuelSilo") add(0, -0.55, 4, 3.55);
    else if (id === "driverRest" || id === "detailGarage")
      add(0, -1, 4.25, 2.55);
    else add(0, 0, items[id][3], items[id][4]);
  }
  // Broad phase: flat 32x32 grid covering [-80, +80) in 5 m cells (no Map hashing in hot loop).
  const GRID = 32;
  const GRID_OFF = 16;
  const cells = new Array(GRID * GRID);
  for (const b of boxes) {
    const x0 = Math.max(0, Math.floor((b.x - b.w - 5) / 5) + GRID_OFF);
    const x1 = Math.min(GRID - 1, Math.floor((b.x + b.w + 5) / 5) + GRID_OFF);
    const z0 = Math.max(0, Math.floor((b.z - b.h - 5) / 5) + GRID_OFF);
    const z1 = Math.min(GRID - 1, Math.floor((b.z + b.h + 5) / 5) + GRID_OFF);
    for (let x = x0; x <= x1; x++) {
      const row = x * GRID;
      for (let z = z0; z <= z1; z++) {
        const key = row + z;
        let list = cells[key];
        if (!list) cells[key] = list = [];
        list.push(b);
      }
    }
  }
  boxes.near = (x, z) => {
    const cx = Math.floor(x / 5) + GRID_OFF;
    const cz = Math.floor(z / 5) + GRID_OFF;
    if (cx < 0 || cx >= GRID || cz < 0 || cz >= GRID) return EMPTY;
    return cells[cx * GRID + cz] ?? EMPTY;
  };
  return boxes;
}

// Precomputed trig tables for 16 discrete heading steps (multiples of PI/8).
const SIN16 = new Float64Array(16);
const COS16 = new Float64Array(16);
const ASIN16 = new Float64Array(16);
const ACOS16 = new Float64Array(16);
for (let i = 0; i < 16; i++) {
  const a = (i * Math.PI) / 8;
  SIN16[i] = Math.sin(a);
  COS16[i] = Math.cos(a);
  ASIN16[i] = Math.abs(SIN16[i]);
  ACOS16[i] = Math.abs(COS16[i]);
}

function contactTrig(boxes, x, z, s, c, a, b, width, length) {
  const ex = width * b + length * a,
    ez = length * b + width * a;
  const near = boxes.near ? boxes.near(x, z) : boxes;
  for (let i = 0; i < near.length; i++) {
    const box = near[i];
    const dx = box.x - x,
      dz = box.z - z;
    if (Math.abs(dx) >= box.w + ex || Math.abs(dz) >= box.h + ez) continue;
    if (Math.abs(dx * c - dz * s) >= width + box.w * b + box.h * a) continue;
    if (Math.abs(dx * s + dz * c) >= length + box.w * a + box.h * b) continue;
    return box;
  }
  return null;
}

// Separating axes of a yawed vehicle and a quarter-turn aligned obstacle.
export function contact(boxes, x, z, yaw, width, length) {
  const s = Math.sin(yaw),
    c = Math.cos(yaw);
  return contactTrig(boxes, x, z, s, c, Math.abs(s), Math.abs(c), width, length);
}

export function firstHit(curve, boxes, model) {
  const data = compileRoute(curve),
    p = getVehicleProfile(model);
  const pose = {},
    count = Math.ceil(data.length / 0.18);
  for (let i = 0; i <= count; i++) {
    sampleRouteAtDistance(data, (data.length * i) / count, p.lookAhead, pose);
    const hit = contact(
      boxes,
      pose.x,
      pose.z,
      pose.yaw,
      p.halfWidth + 0.16,
      p.halfLength + 0.16,
    );
    if (hit)
      return { id: hit.id, x: pose.x, z: pose.z, distance: pose.distance };
  }
  return null;
}

const EMPTY = [];
const DIR_X = [0, 1, 1, 1, 0, -1, -1, -1];
const DIR_Z = [1, 1, 0, -1, -1, -1, 0, 1];
const turn = (a, b) => Math.abs(((a - b + 12) % 8) - 4);

// A* on (position,heading), so a long body cannot turn a corner just
// because its centre fits. The final curve is checked again after smoothing.
// Searches are synchronous. Share flat scratch buffers (zero per-node GC).
const GX = 64 + eastOuterX({ westLayout: "parallel" });
const GZ = 112;
const size = GX * GZ * 8;
const cost = new Float32Array(size),
  seen = new Uint32Array(size),
  parentKey = new Int32Array(size);
let heapCap = 16384;
let heapK = new Int32Array(heapCap),
  heapF = new Float32Array(heapCap),
  heapG = new Float32Array(heapCap);
let revision = 0;

function ensureHeap(need) {
  if (need <= heapCap) return;
  while (heapCap < need) heapCap *= 2;
  const nk = new Int32Array(heapCap);
  const nf = new Float32Array(heapCap);
  const ng = new Float32Array(heapCap);
  nk.set(heapK);
  nf.set(heapF);
  ng.set(heapG);
  heapK = nk;
  heapF = nf;
  heapG = ng;
}

export function planner(boxes, east = WORLD_OUTER_X) {
  // Lazily cache (x, z, heading) clearance state per (model, margin) across legs
  // of the same layout so shared pump/shop/depot searches never re-test identical poses.
  const stateCache = new Map();

  function getCellCache(model, margin) {
    const key = model + "|" + margin;
    let buf = stateCache.get(key);
    if (!buf) {
      buf = new Uint8Array(size);
      stateCache.set(key, buf);
    }
    return buf;
  }

  return function plan(
    start,
    goal,
    heading,
    endHeading,
    model,
    margin = 0.22,
    tight = false,
  ) {
    const sx = Math.round(start[0]);
    const sz = Math.round(start[1]);
    if (sx < -60 || sx >= east + 4 || sz < -55 || sz >= 57) return null;

    const p = getVehicleProfile(model);
    const w = p.halfWidth + margin,
      l = p.halfLength + margin;
    const cw = w + 0.45,
      cl = l + 0.25;
    const side = Math.sign(goal[0]);
    if (!side) return null;
    const limit = GATE_OFFSET;
    const gx = goal[0],
      gz = goal[1];
    const isBus = model === "bus";
    const toDir = (y) => (Math.round((y * 4) / Math.PI) + 8) % 8;
    const end = endHeading == null ? null : toDir(endHeading);
    const cellState = getCellCache(model, margin);

    if (revision >= 0xfffffffe) {
      seen.fill(0);
      revision = 0;
    }
    revision++;

    let heapLen = 0;
    function push(k, x, z, g, pk) {
      if (seen[k] === revision && cost[k] <= g + 0.001) return;
      seen[k] = revision;
      cost[k] = g;
      parentKey[k] = pk;
      const f = g + 1.12 * Math.hypot(gx - x, gz - z);
      if (heapLen >= heapCap) ensureHeap(heapLen + 1);
      let i = heapLen++;
      while (i > 0) {
        const pi = (i - 1) >> 1;
        if (heapF[pi] <= f) break;
        heapK[i] = heapK[pi];
        heapF[i] = heapF[pi];
        heapG[i] = heapG[pi];
        i = pi;
      }
      heapK[i] = k;
      heapF[i] = f;
      heapG[i] = g;
    }

    const startDir = toDir(heading);
    const startK = (sx + 60 + (sz + 55) * GX) * 8 + startDir;
    push(startK, sx, sz, 0, -1);

    while (heapLen > 0) {
      const k = heapK[0];
      const ng = heapG[0];
      heapLen--;
      if (heapLen > 0) {
        const tk = heapK[heapLen];
        const tf = heapF[heapLen];
        const tg = heapG[heapLen];
        let i = 0;
        while (true) {
          let j = i * 2 + 1;
          if (j >= heapLen) break;
          if (j + 1 < heapLen && heapF[j + 1] < heapF[j]) j++;
          if (heapF[j] >= tf) break;
          heapK[i] = heapK[j];
          heapF[i] = heapF[j];
          heapG[i] = heapG[j];
          i = j;
        }
        heapK[i] = tk;
        heapF[i] = tf;
        heapG[i] = tg;
      }
      if (ng > cost[k] + 0.001) continue;

      const d = k & 7;
      const cell = k >> 3;
      const nx = (cell % GX) - 60;
      const nz = ((cell / GX) | 0) - 55;

      if (
        Math.abs(gx - nx) <= 0.51 &&
        Math.abs(gz - nz) <= 0.51 &&
        (end === null || turn(d, end) <= 1)
      ) {
        const pts = [goal];
        let pk = parentKey[k];
        while (pk >= 0 && parentKey[pk] >= 0) {
          const pc = pk >> 3;
          pts.push([(pc % GX) - 60, ((pc / GX) | 0) - 55]);
          pk = parentKey[pk];
        }
        pts.push(start);
        return pts.reverse();
      }

      for (let di = 0; di < 3; di++) {
        const delta = di === 0 ? 0 : di === 1 ? 1 : -1;
        if (delta && ng < 1.8 && !tight && isBus) continue;
        const nd = (d + delta + 8) & 7;
        const u = DIR_X[nd],
          v = DIR_Z[nd];
        const x = nx + u,
          z = nz + v;
        if (x * side < 7 || x * side > (side < 0 ? WORLD_OUTER_X : east) - 2 || z < -limit || z > limit) continue;

        const nk = (x + 60 + (z + 55) * GX) * 8 + nd;
        let st = cellState[nk];
        const h16 = nd << 1;
        if (st === 0) {
          if (
            contactTrig(
              boxes,
              x,
              z,
              SIN16[h16],
              COS16[h16],
              ASIN16[h16],
              ACOS16[h16],
              w,
              l,
            )
          ) {
            cellState[nk] = 1;
            continue;
          }
          st = contactTrig(
            boxes,
            x,
            z,
            SIN16[h16],
            COS16[h16],
            ASIN16[h16],
            ACOS16[h16],
            cw,
            cl,
          )
            ? 3
            : 2;
          cellState[nk] = st;
        } else if (st === 1) {
          continue;
        }

        if (delta) {
          const mid16 = (d * 2 + delta + 16) & 15;
          if (
            contactTrig(
              boxes,
              nx,
              nz,
              SIN16[mid16],
              COS16[mid16],
              ASIN16[mid16],
              ACOS16[mid16],
              w,
              l,
            ) ||
            contactTrig(
              boxes,
              nx + u * 0.5,
              nz + v * 0.5,
              SIN16[h16],
              COS16[h16],
              ASIN16[h16],
              ACOS16[h16],
              w,
              l,
            )
          ) {
            continue;
          }
        }

        push(
          nk,
          x,
          z,
          ng +
            (nd & 1 ? Math.SQRT2 : 1) +
            (delta ? 1.8 : 0) +
            (st === 3 ? 0.55 : 0),
          k,
        );
      }
    }
    return null;
  };
}
