import * as T from "three";
import { items, resolve, gate, slots, laneId } from "./layout";
import { LANES, SHOPS, frontage } from "./sites";
import { places } from "./operations";

export function trafficLayoutKey(moves = {}) {
  const keys = Object.keys(moves)
    .filter((id) => Object.hasOwn(items, id))
    .sort();
  return keys.map((id) => id + ":" + moves[id].join(",")).join("|");
}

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
  const inBounds = (x, z) => x >= -59 && x <= 59 && z >= -54 && z <= 55;
  for (const p of parcels) {
    const pad =
      p.id.startsWith("pump") || p.id === "freight"
        ? 0
        : p.id === "depot"
          ? -4
          : 0;
    for (let x = p.x - p.w - pad; x <= p.x + p.w + pad; x++)
      for (let z = p.z - p.h - pad; z <= p.z + p.h + pad; z++)
        if (inBounds(x, z)) used[index(x, z)] = 1;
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
  function findReachableCell(prev, x, z, maxRadius = 4) {
    let a = -1,
      best = Infinity;
    for (let i = -maxRadius; i <= maxRadius; i++)
      for (let j = -maxRadius; j <= maxRadius; j++) {
        const u = Math.round(x) + i,
          v = Math.round(z) + j;
        if (!inBounds(u, v)) continue;
        const b = index(u, v),
          dist = (x - u) ** 2 + (z - v) ** 2;
        if (prev[b] >= 0 && dist < best) {
          best = dist;
          a = b;
        }
      }
    return a;
  }
  function traceFromCell(prev, startCell, startPort) {
    const list = startPort ? [startPort] : [];
    let a = startCell;
    let last;
    while (true) {
      const next = prev[a] - a;
      if (next !== last) list.push([(a % 120) - 60, Math.floor(a / 120) - 55]);
      if (!next) break;
      last = next;
      a = prev[a];
    }
    return list;
  }
  function trail(p, port, entry, goal) {
    const d = Math.sign(p.x),
      prev = field(d, entry, goal),
      [x, z] = port;
    const a = findReachableCell(prev, x, z, 4);
    if (a < 0) {
      error += p.name + " için geçiş yolu yok";
      return [port, gate(d, entry)];
    }
    const list = traceFromCell(prev, a, port);
    if (goal) return smoothCorners(list);
    const g = gate(d, entry);
    list.push(
      [4 * d, g[1] + (entry ? -2 : 2) * d],
      [4 * d, g[1] + (entry ? -22 : 22) * d],
    );
    return smoothCorners(list, g);
  }
  function isClear(x, z, pad = 0) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
    if (Math.abs(x) < 6) return true;
    const rx = Math.round(x),
      rz = Math.round(z);
    const r = Math.ceil(pad);
    for (let dx = -r; dx <= r; dx++) {
      for (let dz = -r; dz <= r; dz++) {
        if (!inBounds(rx + dx, rz + dz)) return false;
        if (used[index(rx + dx, rz + dz)]) return false;
      }
    }
    return true;
  }
  // Safe BFS splice from any live world position (x, z) to an arrival/transfer destination on the same side.
  function spliceArrival(x, z, yaw, targetCurve, side, mode = "arrival") {
    const d = side || Math.sign(x);
    if (!d || !targetCurve) return null;
    const meta = targetCurve.routeMeta || {};
    const endPt = targetCurve.getPointAt(1);
    const prePt = targetCurve.getPointAt(Math.max(0, 1 - 4.5 / Math.max(5, targetCurve.getLength())));
    const exitField = field(d, false);
    const goalCell = findReachableCell(exitField, prePt.x, prePt.z, 6);
    if (goalCell < 0) return null;
    const gx = (goalCell % 120) - 60,
      gz = Math.floor(goalCell / 120) - 55;
    const prev = field(d, true, [gx, gz]);
    const startCell = findReachableCell(prev, x, z, 10);
    if (startCell < 0) return null;
    const sx = (startCell % 120) - 60,
      sz = Math.floor(startCell / 120) - 55;
    const startPort = isClear(x, z) ? [x, z] : [sx, sz];
    const pts = traceFromCell(prev, startCell, startPort);
    // Add a short tangent nudge in current heading if clear so initial yaw matches smoothly.
    if (Number.isFinite(yaw) && pts.length >= 2) {
      const lx = startPort[0] + Math.sin(yaw) * 1.1;
      const lz = startPort[1] + Math.cos(yaw) * 1.1;
      const dToNext = Math.hypot(pts[1][0] - startPort[0], pts[1][1] - startPort[1]);
      if (dToNext > 2.2 && isClear(lx, lz) && Math.sign(lx) === d && Math.abs(lx) >= 6.8) {
        pts.splice(1, 0, [lx, lz]);
      }
    }
    pts.push([prePt.x, prePt.z], [endPt.x, endPt.z]);
    const smoothed = smoothCorners(pts);
    if (smoothed.length < 2) return null;
    return path(smoothed, {
      kind: meta.kind || "extra",
      mode,
      walk: false,
      hasHighway: false,
      gatePoint: null,
      servicePoint: [endPt.x, endPt.z],
      side: d,
      approachDist: meta.approachDist ?? 5.0,
      leaveDist: meta.leaveDist ?? 4.0,
    });
  }
  // Safe BFS splice from any live world position (x, z) to the same-side exit gate & highway.
  function spliceExit(x, z, yaw, side) {
    const d = side || Math.sign(x);
    if (!d) return null;
    const g = gate(d, false);
    const hwEnd = [4 * d, g[1] + 22 * d];
    // Already past exit gate on the highway: continue straight off-camera without turning back.
    if (Math.abs(x) < 6.4) {
      const remaining = (hwEnd[1] - z) * d;
      if (remaining <= 1.0) {
        return path(
          [
            [x, z],
            [4 * d, z + 1.5 * d],
          ],
          { kind: "lane", mode: "exit", walk: false, hasHighway: true, gatePoint: null, side: d },
        );
      }
      return path(
        [
          [x, z],
          [4 * d, z + Math.min(4, remaining * 0.5) * d],
          hwEnd,
        ],
        { kind: "lane", mode: "exit", walk: false, hasHighway: true, gatePoint: null, side: d },
      );
    }
    const prev = field(d, false);
    const startCell = findReachableCell(prev, x, z, 10);
    if (startCell < 0) return null;
    const sx = (startCell % 120) - 60,
      sz = Math.floor(startCell / 120) - 55;
    const startPort = isClear(x, z) ? [x, z] : [sx, sz];
    const pts = traceFromCell(prev, startCell, startPort);
    if (Number.isFinite(yaw) && pts.length >= 2) {
      const lx = startPort[0] + Math.sin(yaw) * 1.1;
      const lz = startPort[1] + Math.cos(yaw) * 1.1;
      const dToNext = Math.hypot(pts[1][0] - startPort[0], pts[1][1] - startPort[1]);
      if (dToNext > 2.2 && isClear(lx, lz) && Math.sign(lx) === d && Math.abs(lx) >= 6.8) {
        pts.splice(1, 0, [lx, lz]);
      }
    }
    pts.push([4 * d, g[1] + 2 * d], hwEnd);
    const smoothed = smoothCorners(pts, g);
    if (smoothed.length < 2) return null;
    return path(smoothed, {
      kind: "lane",
      mode: "exit",
      walk: false,
      hasHighway: true,
      gatePoint: g,
      side: d,
      approachDist: 5.0,
      leaveDist: 4.0,
    });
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

  // Cached obstacle-free pedestrian paths (built lazily once per layoutRevision, never BFS per frame).
  const pedestrianCache = new Map();
  let pedBfsCount = 0;

  function makePedPath(pts) {
    const clean = [];
    for (const pt of pts) {
      if (
        !clean.length ||
        Math.hypot(
          clean[clean.length - 1][0] - pt[0],
          clean[clean.length - 1][1] - pt[1],
        ) > 0.05
      ) {
        clean.push([pt[0], pt[1]]);
      }
    }
    if (clean.length < 2) {
      const p0 = clean[0] ?? [0, 0];
      clean.push([p0[0] + 0.01, p0[1]]);
    }
    const cum = new Float32Array(clean.length);
    for (let i = 1; i < clean.length; i++) {
      cum[i] =
        cum[i - 1] +
        Math.hypot(clean[i][0] - clean[i - 1][0], clean[i][1] - clean[i - 1][1]);
    }
    const totalLength = Math.max(0.01, cum[clean.length - 1]);
    return {
      points: clean,
      length: totalLength,
      sample(dist, reverse = false) {
        const clamped = Math.max(0, Math.min(totalLength, dist));
        const target = reverse ? totalLength - clamped : clamped;
        let idx = 1;
        while (idx < clean.length - 1 && cum[idx] < target) idx++;
        const segLen = Math.max(1e-5, cum[idx] - cum[idx - 1]);
        const frac = Math.max(0, Math.min(1, (target - cum[idx - 1]) / segLen));
        const ax = clean[idx - 1][0],
          az = clean[idx - 1][1];
        const bx = clean[idx][0],
          bz = clean[idx][1];
        const dx = reverse ? ax - bx : bx - ax;
        const dz = reverse ? az - bz : bz - az;
        return {
          x: ax + (bx - ax) * frac,
          z: az + (bz - az) * frac,
          yaw: Math.hypot(dx, dz) > 1e-4 ? Math.atan2(dx, dz) : 0,
        };
      },
    };
  }

  function isSegmentClear(ax, az, bx, bz) {
    const dist = Math.hypot(bx - ax, bz - az);
    const steps = Math.max(2, Math.ceil(dist * 2));
    for (let i = 1; i < steps; i++) {
      const f = i / steps;
      const rx = Math.round(ax + (bx - ax) * f);
      const rz = Math.round(az + (bz - az) * f);
      if (!inBounds(rx, rz)) return false;
      if (Math.abs(rx) >= 6 && used[index(rx, rz)]) return false;
    }
    return true;
  }

  function findPedCell(px, pz) {
    const rx = Math.max(-58, Math.min(58, Math.round(px)));
    const rz = Math.max(-53, Math.min(53, Math.round(pz)));
    for (let rad = 0; rad <= 8; rad++) {
      let best = -1,
        bestD = Infinity;
      for (let dx = -rad; dx <= rad; dx++) {
        for (let dz = -rad; dz <= rad; dz++) {
          if (Math.abs(dx) !== rad && Math.abs(dz) !== rad) continue;
          const u = rx + dx,
            v = rz + dz;
          if (!inBounds(u, v)) continue;
          const c = index(u, v);
          if (used[c]) continue;
          const d2 = (u - px) ** 2 + (v - pz) ** 2;
          if (d2 < bestD) {
            bestD = d2;
            best = c;
          }
        }
      }
      if (best >= 0) return best;
    }
    return -1;
  }

  function pedestrianPath(cacheKey, fromPt, toPt) {
    const cached = pedestrianCache.get(cacheKey);
    if (cached) return cached;

    const [ax, az] = fromPt;
    const [bx, bz] = toPt;
    if (isSegmentClear(ax, az, bx, bz)) {
      const direct = makePedPath([
        [ax, az],
        [bx, bz],
      ]);
      pedestrianCache.set(cacheKey, direct);
      return direct;
    }

    // One-time BFS on obstacle-free cells for this layoutRevision; result cached on network.
    pedBfsCount++;
    const startCell = findPedCell(ax, az);
    const goalCell = findPedCell(bx, bz);
    if (startCell < 0 || goalCell < 0) {
      const fallback = makePedPath([
        [ax, az],
        [bx, bz],
      ]);
      pedestrianCache.set(cacheKey, fallback);
      return fallback;
    }

    const prev = new Int32Array(used.length).fill(-1);
    const q = [goalCell];
    prev[goalCell] = goalCell;
    const allowHighwayCross = Math.sign(ax) !== Math.sign(bx);
    let found = startCell === goalCell;

    for (let i = 0; i < q.length && !found; i++) {
      const a = q[i];
      for (const b of [a + 120, a - 120, a + 1, a - 1]) {
        if (b < 0 || b >= used.length || prev[b] !== -1 || used[b]) continue;
        const u = (b % 120) - 60,
          v = Math.floor(b / 120) - 55;
        if (u < -56 || u > 56 || v < -50 || v > 50) continue;
        if (!allowHighwayCross && Math.abs(u) < 6) continue;
        prev[b] = a;
        if (b === startCell) {
          found = true;
          break;
        }
        q.push(b);
      }
    }

    if (!found) {
      const fallback = makePedPath([
        [ax, az],
        [bx, bz],
      ]);
      pedestrianCache.set(cacheKey, fallback);
      return fallback;
    }

    const raw = traceFromCell(prev, startCell, [ax, az]);
    raw.push([bx, bz]);
    const built = makePedPath(smoothCorners(raw));
    pedestrianCache.set(cacheKey, built);
    return built;
  }

  return {
    lanes,
    shops,
    depot,
    parking,
    extra,
    revision,
    isClear,
    spliceArrival,
    spliceExit,
    pedestrianPath,
    get pedestrianBfsCount() {
      return pedBfsCount;
    },
    get error() {
      return error;
    },
  };
}
