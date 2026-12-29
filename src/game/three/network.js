import * as T from "three";
import { items, resolve, gate, slots, laneId } from "./layout";
import { LANES, SHOPS, frontage } from "./sites";
import { places } from "./operations";
const path = (points, routeMeta) => {
  const clean = points.filter(
    ([x, z], i) =>
      !i || Math.hypot(points[i - 1][0] - x, points[i - 1][1] - z) > 0.05,
  );
  const curve = new T.CatmullRomCurve3(
    clean.map(([x, z]) => new T.Vector3(x, 0, z)),
    false,
    "centripetal",
    0.5,
  );
  if (routeMeta) curve.routeMeta = routeMeta;
  return curve;
};

// Chamfer sharp 90-degree BFS corners so vehicles turn smoothly without cutting into parcels.
function smoothCorners(points, keep) {
  if (points.length < 3) return points;
  const out = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    const a = points[i - 1],
      b = points[i],
      c = points[i + 1];
    if (keep && b[0] === keep[0] && b[1] === keep[1]) {
      out.push(b);
      continue;
    }
    const abx = b[0] - a[0],
      abz = b[1] - a[1];
    const bcx = c[0] - b[0],
      bcz = c[1] - b[1];
    const lab = Math.hypot(abx, abz),
      lbc = Math.hypot(bcx, bcz);
    if (lab > 0.1 && lbc > 0.1) {
      const dot = (abx * bcx + abz * bcz) / (lab * lbc);
      if (dot < 0.35 && lab >= 2.8 && lbc >= 2.8) {
        const cut = Math.min(1.35, lab * 0.32, lbc * 0.32);
        out.push(
          [b[0] - (abx / lab) * cut, b[1] - (abz / lab) * cut],
          [b[0] + (bcx / lbc) * cut, b[1] + (bcz / lbc) * cut],
        );
        continue;
      }
    }
    out.push(b);
  }
  out.push(points[points.length - 1]);
  return out;
}
// Build four distance fields on layout change, never in the render loop.
export function network(moves, revision = 0) {
  const parcels = Object.keys(items)
    .filter((id) => !slots[id] || moves[id])
    .map((id) => resolve(moves, id));
  const used = new Uint8Array(120 * 112),
    index = (x, z) => x + 60 + (z + 55) * 120;
  for (const p of parcels) {
    const pad =
      p.id.startsWith("pump") || p.id === "freight"
        ? 0
        : p.id === "depot"
          ? -4
          : 0;
    for (let x = p.x - p.w - pad; x <= p.x + p.w + pad; x++)
      for (let z = p.z - p.h - pad; z <= p.z + p.h + pad; z++)
        used[index(x, z)] = 1;
  }
  const fields = {};
  function field(d, incoming, goal) {
    const key = d + ":" + incoming + ":" + (goal?.join(",") ?? "gate");
    if (fields[key]) return fields[key];
    const [x, z] = goal ?? gate(d, incoming),
      start = index(x, z),
      prev = new Int32Array(used.length).fill(-1),
      q = [start];
    prev[start] = start;
    for (let i = 0; i < q.length; i++) {
      const a = q[i];
      for (const b of [a + 120, a - 120, a + 1, a - 1]) {
        const u = (b % 120) - 60,
          v = Math.floor(b / 120) - 55;
        if (
          prev[b] !== -1 ||
          used[b] ||
          u * d < 7 ||
          u * d > 54 ||
          Math.abs(v) > (d < 0 ? 50 : 40)
        )
          continue;
        prev[b] = a;
        q.push(b);
      }
    }
    return (fields[key] = prev);
  }
  let error = "";
  function trail(p, port, entry, goal) {
    const d = Math.sign(p.x),
      prev = field(d, entry, goal),
      [x, z] = port;
    let a = -1,
      best = Infinity;
    for (let i = -4; i <= 4; i++)
      for (let j = -4; j <= 4; j++) {
        const u = Math.round(x) + i,
          v = Math.round(z) + j,
          b = index(u, v),
          dist = (x - u) ** 2 + (z - v) ** 2;
        if (prev[b] >= 0 && dist < best) {
          best = dist;
          a = b;
        }
      }
    if (a < 0) {
      error += p.name + " için geçiş yolu yok";
      return [port, gate(d, entry)];
    }
    const list = [port];
    let last;
    while (true) {
      const next = prev[a] - a;
      if (next !== last) list.push([(a % 120) - 60, Math.floor(a / 120) - 55]);
      if (!next) break;
      last = next;
      a = prev[a];
    }
    if (goal) return smoothCorners(list);
    const g = gate(d, entry);
    list.push(
      [4 * d, g[1] + (entry ? -2 : 2) * d],
      [4 * d, g[1] + (entry ? -22 : 22) * d],
    );
    return smoothCorners(list, g);
  }
  function route(id, stop, before, after, kind = "extra", heavyApproach = false) {
    const p = resolve(moves, id),
      d = Math.sign(p.x),
      at = p.point(...stop),
      enter = trail(p, p.point(...before), true),
      leave = trail(p, p.point(...after), false),
      entryGate = gate(d, true),
      exitGate = gate(d, false);
    const approachDist = heavyApproach ? 6.5 : 5.0;
    const leaveDist = heavyApproach ? 5.2 : 4.0;
    return {
      arrival: path([...enter.reverse(), at], {
        kind,
        mode: "arrival",
        walk: false,
        hasHighway: true,
        gatePoint: entryGate,
        servicePoint: at,
        side: d,
        approachDist,
        leaveDist,
      }),
      exit: path([at, ...leave], {
        kind,
        mode: "exit",
        walk: false,
        hasHighway: true,
        gatePoint: exitGate,
        servicePoint: at,
        side: d,
        approachDist,
        leaveDist,
      }),
    };
  }
  const lanes = LANES.map((l, i) => {
    const n = i === 12 ? 7 : 6;
    return route(
      laneId(i),
      [l.stop, l.z],
      [l.stop, l.z - n * l.direction],
      [l.stop, l.z + n * l.direction],
      "lane",
      i === 12,
    );
  });
  const shops = {};
  for (const [id, p] of Object.entries(SHOPS)) {
    if (p.x > 0) {
      const resolved = resolve(moves, id);
      const { point } = resolved;
      const a = [
        point(...frontage(id, 7)),
        point(...frontage(id, 5)),
        point(...frontage(id)),
      ];
      shops[id] = {
        walk: true,
        arrival: path(a, {
          kind: "shop",
          mode: "arrival",
          walk: true,
          hasHighway: false,
          gatePoint: null,
          servicePoint: a[a.length - 1],
          side: Math.sign(resolved.x),
        }),
        exit: path(a.slice().reverse(), {
          kind: "shop",
          mode: "exit",
          walk: true,
          hasHighway: false,
          gatePoint: null,
          servicePoint: a[a.length - 1],
          side: Math.sign(resolved.x),
        }),
      };
    } else
      shops[id] = route(
        id,
        [p.x, p.z],
        [p.x, p.z + 7],
        [p.x, p.z - 7],
        "shop",
      );
  }
  const depot = {
    fuel: route("depot", [14, -22.7], [8, -22.7], [28, -22.7], "depot", true),
    supply: route("depot", [22, -26.4], [8, -26.4], [29, -26.4], "depot", true),
  };
  const extra = {};
  for (const [id, [x, z]] of Object.entries(places)) {
    if (["helipad", "greenPark", "parkingLot"].includes(id)) continue;
    if (id === "airWater") {
      extra[id] = route(id, [x, z], [x, z - 4.5], [x, z + 4.5], "extra");
      continue;
    }
    const offset = 4.45;
    // Drive-through arc across the frontage prevents 180-degree in-place spins.
    const dir = x < 0 ? 1 : -1;
    extra[id] = route(
      id,
      [x, z + offset],
      [x - 2.4 * dir, z + offset + 3.8],
      [x + 2.4 * dir, z + offset + 3.8],
      "extra",
      id === "fuelSilo",
    );
  }
  const lot = resolve(moves, "parkingLot");
  const lotSide = Math.sign(lot.x);
  const parkingCache = new Map();
  function parking(p) {
    const cacheKey = p.lane + ":" + p.slot;
    const cached = parkingCache.get(cacheKey);
    if (cached) return cached;
    const l = LANES[p.lane],
      home = resolve(moves, laneId(p.lane)),
      x = 23.4 + p.slot * 2.64;
    const end = lot.point(x, 16),
      approach = lot.point(x, 10);
    const target = trail(lot, approach, true)[1];
    const link = trail(
      home,
      home.point(l.stop, l.z + 6 * l.direction),
      false,
      target,
    );
    const pair = {
      arrival: path([home.point(l.stop, l.z), ...link, approach, end], {
        kind: "parking",
        mode: "transfer",
        walk: false,
        hasHighway: false,
        gatePoint: null,
        servicePoint: end,
        side: lotSide,
        approachDist: 5.0,
        leaveDist: 4.0,
      }),
      exit: path([end, ...trail(lot, lot.point(x, 22), false)], {
        kind: "parking",
        mode: "exit",
        walk: false,
        hasHighway: true,
        gatePoint: gate(lotSide, false),
        servicePoint: end,
        side: lotSide,
        approachDist: 5.0,
        leaveDist: 4.0,
      }),
    };
    parkingCache.set(cacheKey, pair);
    return pair;
  }
  return {
    lanes,
    shops,
    depot,
    parking,
    extra,
    revision,
    get error() {
      return error;
    },
  };
}
