import { items, slots, resolve } from "./layout";
import {
  compileRoute,
  sampleRouteAtDistance,
  getVehicleProfile,
} from "./motion.js";

// Solid parts, expressed in parcel-local metres. Paved drives and open service
// channels are intentionally separate from the land reserved for construction.
export function obstacles(moves, state) {
  const boxes = [];
  for (const id of Object.keys(items)) {
    if (slots[id] && !(state ? state.decorations?.[id] : moves[id])) continue;
    const p = resolve(moves, id);
    const add = (u, v, w, h) => {
      const [x, z] = p.point(items[id][1] + u, items[id][2] + v);
      boxes.push({ id, x, z, w: p.r % 2 ? h : w, h: p.r % 2 ? w : h });
    };
    if (id === "market")
      add(
        0,
        0,
        state && (state.facilities?.market ?? 0) <= 1 ? 3.8 : 6.4,
        state && (state.facilities?.market ?? 0) <= 1 ? 2.5 : 4.4,
      );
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
      add(8.45, 1, 0.55, 0.7);
      for (const x of [-8.7, 8.7]) add(x, -3.75, 0.12, 0.12);
    } else if (id === "motel" || id === "diner")
      add(0, -1.5, p.id === "motel" ? 6.3 : 4.3, 3.1);
    else if (id === "fuelSilo") add(0, -0.55, 4, 3.55);
    else if (id === "driverRest" || id === "detailGarage")
      add(0, -1, 4.25, 2.55);
    else add(0, 0, items[id][3], items[id][4]);
  }
  // Broad phase: include the maximum swept radius of any supported truck.
  const cells = new Map();
  for (const b of boxes) {
    for (
      let x = Math.floor((b.x - b.w - 5) / 5);
      x <= Math.floor((b.x + b.w + 5) / 5);
      x++
    )
      for (
        let z = Math.floor((b.z - b.h - 5) / 5);
        z <= Math.floor((b.z + b.h + 5) / 5);
        z++
      ) {
        const key = x * 100 + z;
        if (!cells.has(key)) cells.set(key, []);
        cells.get(key).push(b);
      }
  }
  boxes.near = (x, z) =>
    cells.get(Math.floor(x / 5) * 100 + Math.floor(z / 5)) ?? EMPTY;
  return boxes;
}

// Separating axes of a yawed vehicle and a quarter-turn aligned obstacle.
export function contact(boxes, x, z, yaw, width, length) {
  const s = Math.sin(yaw),
    c = Math.cos(yaw),
    a = Math.abs(s),
    b = Math.abs(c);
  const ex = width * b + length * a,
    ez = length * b + width * a;
  for (const box of boxes.near?.(x, z) ?? boxes) {
    const dx = box.x - x,
      dz = box.z - z;
    if (Math.abs(dx) >= box.w + ex || Math.abs(dz) >= box.h + ez) continue;
    if (Math.abs(dx * c - dz * s) >= width + box.w * b + box.h * a) continue;
    if (Math.abs(dx * s + dz * c) >= length + box.w * a + box.h * b) continue;
    return box;
  }
  return null;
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
const DIR = [
  [0, 1],
  [1, 1],
  [1, 0],
  [1, -1],
  [0, -1],
  [-1, -1],
  [-1, 0],
  [-1, 1],
];
const angle = (d) => (d * Math.PI) / 4;
const turn = (a, b) => Math.abs(((a - b + 12) % 8) - 4);

// A* on (position,heading), so a long body cannot turn a corner just
// because its centre fits. The final curve is checked again after smoothing.
// Searches are synchronous. Share scratch arrays instead of retaining them per draft.
const size = 120 * 112 * 8;
const cost = new Float32Array(size),
  seen = new Uint32Array(size);
let revision = 0;
export function planner(boxes) {
  return function plan(
    start,
    goal,
    heading,
    endHeading,
    model,
    margin = 0.22,
    tight = false,
  ) {
    const p = getVehicleProfile(model);
    const w = p.halfWidth + margin,
      l = p.halfLength + margin;
    const side = Math.sign(goal[0]),
      limit = side < 0 ? 50 : 40;
    const toDir = (y) => (Math.round((y * 4) / Math.PI) + 8) % 8;
    const end = endHeading == null ? null : toDir(endHeading);
    const open = [];
    revision++;
    function push(x, z, d, g, parent) {
      const k = (x + 60 + (z + 55) * 120) * 8 + d;
      if (seen[k] === revision && cost[k] <= g + 0.001) return;
      seen[k] = revision;
      cost[k] = g;
      const dx = goal[0] - x,
        dz = goal[1] - z;
      const f = g + 1.12 * Math.hypot(dx, dz);
      let i = open.length;
      while (i > 0 && open[(i - 1) >> 1].f > f) {
        open[i] = open[(i - 1) >> 1];
        i = (i - 1) >> 1;
      }
      open[i] = { x, z, d, g, f, k, parent };
    }
    const d = toDir(heading);
    push(Math.round(start[0]), Math.round(start[1]), d, 0, null);
    while (open.length) {
      const node = open[0],
        tail = open.pop();
      if (open.length) {
        let i = 0;
        while (i * 2 + 1 < open.length) {
          let j = i * 2 + 1;
          if (j + 1 < open.length && open[j + 1].f < open[j].f) j++;
          if (open[j].f >= tail.f) break;
          open[i] = open[j];
          i = j;
        }
        open[i] = tail;
      }
      if (node.g > cost[node.k] + 0.001) continue;
      const dx = goal[0] - node.x,
        dz = goal[1] - node.z;
      if (
        Math.abs(dx) <= 0.51 &&
        Math.abs(dz) <= 0.51 &&
        (end === null || turn(node.d, end) <= 1)
      ) {
        const pts = [goal];
        for (let n = node.parent; n?.parent; n = n.parent) pts.push([n.x, n.z]);
        pts.push(start);
        return pts.reverse();
      }
      for (const delta of [0, 1, -1]) {
        if (delta && node.g < 1.8 && !tight && model === "bus") continue;
        const nd = (node.d + delta + 8) % 8;
        const [u, v] = DIR[nd],
          x = node.x + u,
          z = node.z + v;
        if (x * side < 7 || x * side > 54 || Math.abs(z) > limit) continue;
        if (contact(boxes, x, z, angle(nd), w, l)) continue;
        if (
          delta &&
          (contact(boxes, node.x, node.z, angle(node.d + delta * 0.5), w, l) ||
            contact(boxes, node.x + u * 0.5, node.z + v * 0.5, angle(nd), w, l))
        )
          continue;
        const close = contact(boxes, x, z, angle(nd), w + 0.45, l + 0.25);
        push(
          x,
          z,
          nd,
          node.g +
            (nd % 2 ? Math.SQRT2 : 1) +
            (delta ? 1.8 : 0) +
            (close ? 0.55 : 0),
          node,
        );
      }
    }
    return null;
  };
}
