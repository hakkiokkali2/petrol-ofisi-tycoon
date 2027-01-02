import { sidewalkX } from "./sidewalkCrowd";
import { obstacles, firstHit, contact, planner } from "./clearance.js";
import * as T from "three";
import { getVehicleProfile } from "./motion.js";
import {
  GATE_OFFSET,
  WORLD_OUTER_X, eastOuterX,
  items,
  resolve,
  gate,
  laneId,
  isStructureActive,
  ownershipSignature,
} from "./layout";
import { LANES, SHOPS, frontage } from "./sites";
import { places } from "./operations";

// Extend straight outer lanes well past the widest overview. Retain the
// intermediate tangent at 22 so gate curvature remains independent of length.
const highwayEnds = (gateZ, side, direction) => [
  [4 * side, gateZ + 2 * direction],
  [4 * side, gateZ + 22 * direction],
  [4 * side, 110 * direction],
];

export function trafficLayoutKey(moves = {}, state, opts) {
  const keys = Object.keys(moves)
    .filter(
      (id) =>
        Object.hasOwn(items, id) && (!state || isStructureActive(state, id, opts)),
    )
    .sort();
  const ownSig = state || opts ? ownershipSignature(state, opts) : "";
  const movesPart = keys.map((id) => id + ":" + moves[id].join(",")).join("|");
  const land = state ? [state.westLayout, state.rearLandUnlocked, state.westSouthUnlocked, state.eastWingUnlocked].join(",") : "";
  return ownSig ? ownSig + "|" + land + "|" + movesPart : movesPart;
}

// Cache verified static curves independently per highway side (west vs east) so
// moving a building on one side never invalidates the opposite side's routes.
// No journey progress or transient splices are retained.
const sideLayouts = { "-1": new Map(), "1": new Map() };
function getSideCache(sideKey, sideBoxes) {
  const store = sideLayouts[sideKey];
  const sig = JSON.stringify(sideBoxes);
  let cache = store.get(sig);
  if (!cache) {
    if (store.size >= 8) store.delete(store.keys().next().value);
    cache = new Map();
    store.set(sig, cache);
  }
  return cache;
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
// Build the pedestrian mask and vehicle planner on layout change, never in the render loop.
export function network(moves, revision = 0, state, opts) {
  const east = eastOuterX(state);
  const stride = east + 64;
  const boxes = obstacles(moves, state, opts);
  const westCurves = getSideCache(
    "-1",
    boxes.filter((b) => b.x - b.w < 5),
  );
  const eastCurves = getSideCache(
    "1",
    [east, ...boxes.filter((b) => b.x + b.w > -5)],
  );
  const used = new Uint8Array(stride * 112),
    index = (x, z) => x + 60 + (z + 55) * stride;
  const inBounds = (x, z) => x >= -59 && x <= east + 3 && z >= -54 && z <= 55;
  for (const p of boxes) {
    const pad = 0.4;
    for (let x = Math.ceil(p.x - p.w - pad); x <= p.x + p.w + pad; x++)
      for (let z = Math.ceil(p.z - p.h - pad); z <= p.z + p.h + pad; z++)
        if (inBounds(x, z)) used[index(x, z)] = 1;
  }
  // Keep foot traffic outside every parking bay, even before cars arrive.
  const lot = resolve(moves, "parkingLot");
  if (!state || isStructureActive(state, "parkingLot", opts)) {
    for (let x = 22; x <= 38; x++) for (let z = 13; z <= 19; z++) {
      const [u, v] = lot.point(x, z);
      if (inBounds(u, v)) used[index(Math.round(u), Math.round(v))] = 1;
    }
  }
  let error = "";
  function traceFromCell(prev, startCell, startPort) {
    const list = startPort ? [startPort] : [];
    let a = startCell;
    let last;
    while (true) {
      const next = prev[a] - a;
      if (next !== last) list.push([(a % stride) - 60, Math.floor(a / stride) - 55]);
      if (!next) break;
      last = next;
      a = prev[a];
    }
    return list;
  }
  function isClear(x, z, pad = 0) {
    return (
      Number.isFinite(x + z) && !contact(boxes, x, z, 0, pad + 0.01, pad + 0.01)
    );
  }
  function clearLink(x, z, yaw, proj, model) {
    const p = getVehicleProfile(model);
    const count = Math.ceil(Math.hypot(proj.x - x, proj.z - z) / 0.15) + 12;
    const delta = Math.atan2(
      Math.sin(proj.yaw - yaw),
      Math.cos(proj.yaw - yaw),
    );
    for (let i = 0; i <= count; i++) {
      const f = i / count;
      if (
        contact(
          boxes,
          x + (proj.x - x) * f,
          z + (proj.z - z) * f,
          yaw + delta * f,
          p.halfWidth + 0.15,
          p.halfLength + 0.15,
        )
      )
        return false;
    }
    return true;
  }
  function spliceArrival(
    x,
    z,
    yaw,
    target,
    side,
    mode = "arrival",
    model = "sedan",
  ) {
    if (
      !target ||
      target.routeMeta?.blocked ||
      !target.points ||
      target.points.length < 2 ||
      Math.sign(x) !== side
    )
      return null;
    const meta = {
      ...target.routeMeta,
      mode,
      hasHighway: false,
      gatePoint: null,
    };
    // Rejoin a previously checked final approach, preserving its tangent.
    const tail = target.points.slice(-6).map((p) => [p.x, p.z]);
    const goal = tail.shift();
    if (!goal || !tail.length) return null;
    const endYaw = Math.atan2(tail[0][0] - goal[0], tail[0][1] - goal[1]);
    const limit = GATE_OFFSET;
    // Vehicle still on the highway approaching the entry gate: enter cleanly through gate.
    if (Math.abs(x) < 7 || Math.abs(z) > limit) {
      const g = gate(side, true);
      if ((z - g[1]) * side > 4) return null;
      const entryYaw = side > 0 ? Math.PI / 2 : -Math.PI / 2;
      const hwPrefix = [
        [x, z],
        [4 * side, g[1] - 2 * side],
      ];
      return drive(
        g,
        goal,
        entryYaw,
        endYaw,
        model,
        { ...meta, hasHighway: true, gatePoint: g },
        hwPrefix,
        tail,
        false,
        false,
      );
    }
    return drive([x, z], goal, yaw, endYaw, model, meta, [], tail, false, false);
  }
  function spliceExit(x, z, yaw, side, model = "sedan") {
    const g = gate(side, false);
    const ends = highwayEnds(g[1], side, side);
    const meta = {
      kind: "lane",
      mode: "exit",
      walk: false,
      side,
      hasHighway: true,
      gatePoint: g,
    };
    if (Math.abs(x) < 6.4 && (z - g[1]) * side >= 0) {
      const curve = path(
        [
          [x, z],
          [4 * side, z + side * Math.max(2, (ends.at(-1)[1] - z) * side)],
        ],
        meta,
      );
      return firstHit(curve, boxes, model) ? null : curve;
    }
    return drive([x, z], g, yaw, null, model, meta, [], ends, false, false);
  }
  const plan = planner(boxes, east);
  function drive(
    start,
    goal,
    yaw,
    endYaw,
    model,
    meta,
    prefix,
    suffix,
    reverse = false,
    cacheable = true,
  ) {
    const curves = (meta?.side ?? Math.sign(goal[0])) < 0 ? westCurves : eastCurves;
    const key =
      cacheable && (prefix.length || reverse)
        ? JSON.stringify([
            start,
            goal,
            yaw,
            endYaw,
            model,
            meta,
            prefix,
            suffix,
            reverse,
          ])
        : null;
    if (key && curves.has(key)) return curves.get(key);
    for (const margin of [0.24, 0.17, 0.38]) {
      const middle = plan(
        start,
        goal,
        yaw,
        endYaw,
        model,
        margin,
        cacheable && prefix.length === 2,
      );
      if (!middle) continue;
      const points = [...prefix, ...middle, ...suffix];
      const curve = path(reverse ? points.reverse() : points, meta);
      if (!firstHit(curve, boxes, model)) {
        if (key && curves.size < 180) curves.set(key, curve);
        return curve;
      }
    }
    return null;
  }
  function route(
    id,
    stop,
    before,
    after,
    kind = "extra",
    heavyApproach = false,
  ) {
    const p = resolve(moves, id),
      side = Math.sign(p.x),
      at = p.point(...stop);
    const model = heavyApproach
      ? "heavy"
      : kind === "lane"
        ? "bus"
        : id === "airWater" || id === "diner" || id === "detailGarage"
          ? "sedan"
          : "utility";
    function leg(entry, port) {
      const g = gate(side, entry),
        dir = side * (entry ? -1 : 1);
      const meta = {
        kind,
        mode: entry ? "arrival" : "exit",
        walk: false,
        hasHighway: true,
        gatePoint: g,
        servicePoint: at,
        side,
        approachDist: heavyApproach ? 6.5 : 5,
        leaveDist: heavyApproach ? 5.2 : 4,
      };
      const target = p.point(...port);
      const yaw = Math.atan2(target[0] - at[0], target[1] - at[1]);
      const ends = highwayEnds(g[1], side, dir);
      const lead =
        kind === "shop"
          ? 5
          : kind === "lane"
            ? heavyApproach
              ? 8
              : 5
            : id === "airWater"
              ? 5
              : id === "depot"
                ? 4
                : 2;
      for (const len of [lead, lead + 1, Math.max(1, lead - 2), 2]) {
        const start = [
          at[0] + Math.sin(yaw) * len,
          at[1] + Math.cos(yaw) * len,
        ];
        const prefix = Array.from({ length: len }, (_, i) => [
          at[0] + i * Math.sin(yaw),
          at[1] + i * Math.cos(yaw),
        ]);
        const curve = drive(
          start,
          g,
          yaw,
          null,
          model,
          meta,
          prefix,
          ends,
          entry,
        );
        if (curve) return curve;
      }
      error += p.name + " " + meta.mode + " yolu kapalı. ";
      // Invalid legacy layouts must never manufacture a straight shortcut.
      return path(ends, { ...meta, blocked: true });
    }
    return { arrival: leg(true, before), exit: leg(false, after) };
  }
  function inactivePair(id, kind, walk = false) {
    const p = resolve(moves, id);
    const side = Math.sign(p.x) || 1;
    const pts = [
      [p.x, p.z],
      [p.x, p.z + 0.1],
    ];
    return {
      walk,
      inactive: true,
      arrival: path(pts, {
        kind,
        mode: "arrival",
        walk,
        hasHighway: false,
        gatePoint: null,
        servicePoint: [p.x, p.z],
        side,
        blocked: true,
        inactive: true,
      }),
      exit: path(pts, {
        kind,
        mode: "exit",
        walk,
        hasHighway: false,
        gatePoint: null,
        servicePoint: [p.x, p.z],
        side,
        blocked: true,
        inactive: true,
      }),
    };
  }
  const lanes = LANES.map((l, i) => {
    const id = laneId(i);
    if (
      state &&
      (!isStructureActive(state, id, opts) ||
        (i >= 6 && i < 12 && !state.investments?.dualSideFueling))
    ) {
      return inactivePair(id, "lane", false);
    }
    const n = i === 12 ? 7 : 6;
    return route(
      id,
      [l.stop, l.z],
      [l.stop, l.z - n * l.direction],
      [l.stop, l.z + n * l.direction],
      "lane",
      i === 12,
    );
  });
  // Built once per layout. Walking customers and parked drivers share the same obstacle grid.
  const pedestrianCache = new Map();
  let pedBfsCount = 0;
  const shops = {};
  for (const [id, p] of Object.entries(SHOPS)) {
    if (state && !isStructureActive(state, id, opts)) {
      shops[id] = inactivePair(id, "shop", p.x > 0);
      continue;
    }
    if (p.x > 0) {
      const resolved = resolve(moves, id);
      const { point } = resolved;
      const side = Math.sign(resolved.x);
      const door = point(...frontage(id, id === "market" ? 5 : 4.6));
      const board = resolve(moves, "board");
      const openings = [-25, 0, 25].sort((a,b) => Math.abs(door[1]-a) - Math.abs(door[1]-b));
      shops[id] = inactivePair(id, "shop", true);
      for (const z of openings) {
        const entry = [sidewalkX(side,z,board), z];
        const link = pedestrianPath(null, entry, door);
        if (link.blocked || !isClear(...door, 0.16)) continue;
        const direction = z ? Math.sign(z) : id === "market" ? -1 : 1;
        // Short control-point spacing keeps the curved path on the sidewalk at corners.
        const a = [];
        for (let u = 105 * direction; Math.abs(u - z) > 2; u -= direction * 2)
          a.push([sidewalkX(side,u,board), u]);
        for (let i = 0; i < link.points.length; i++) {
          const [x, y] = link.points[i];
          const [nx, ny] = link.points[i+1] ?? [x,y];
          const pieces = Math.max(1, Math.ceil(Math.hypot(x-nx, y-ny) / 1.5));
          for (let j = 0; j < pieces; j++) a.push([x+(nx-x)*j/pieces, y+(ny-y)*j/pieces]);
        }
        const meta = { kind: "shop", walk: true, hasHighway: false, gatePoint: null, servicePoint: door, side };
        shops[id] = {
          walk: true,
          arrival: path(a, { ...meta, mode: "arrival" }),
          exit: path(a.slice().reverse(), { ...meta, mode: "exit" }),
        };
        break;
      }
    } else
      shops[id] = route(id, [p.x, p.z], [p.x, p.z + 7], [p.x, p.z - 7], "shop");
  }
  const depot = {
    fuel: route("depot", [14, -21.3], [28, -21.3], [8, -21.3], "depot", true),
    supply: route("depot", [22, -24], [29, -24], [8, -24], "depot", true),
  };
  const extra = {};
  for (const [id, [x, z]] of Object.entries(places)) {
    if (["helipad", "greenPark", "parkingLot"].includes(id)) continue;
    if (state && !isStructureActive(state, id, opts)) {
      extra[id] = inactivePair(id, "extra", false);
      continue;
    }
    if (id === "airWater") {
      extra[id] = route(id, [x, z], [x, z - 4.5], [x, z + 4.5], "extra");
      continue;
    }
    const offset = id === "fuelSilo" ? 7.5 : 4.45;
    const dir = x < 0 ? 1 : -1;
    extra[id] = route(
      id,
      [x, z + offset],
      [x - 2.4 * dir, z + offset],
      [
        x + 2.4 * dir,
        z + offset + (id === "fuelSilo" ? 1.5 : id === "motel" ? 1 : 0),
      ],
      "extra",
      id === "fuelSilo",
    );
  }
  const lotSide = Math.sign(lot.x);
  const parkingCache = new Map();
  function parking(p) {
    if (state && !isStructureActive(state, "parkingLot", opts)) {
      return inactivePair("parkingLot", "parking", false);
    }
    const cacheKey = p.lane + ":" + p.slot + (p.stage ? ":active" : "");
    const cached = parkingCache.get(cacheKey);
    if (cached) return cached;
    const l = LANES[p.lane],
      home = resolve(moves, laneId(p.lane)),
      x = 23.4 + p.slot * 2.64;
    const end = lot.point(x, 16),
      approach = lot.point(x, 22);
    const origin = home.point(l.stop, l.z);
    const out = home.point(l.stop, l.z + 5 * l.direction);
    const back = approach;
    const g = gate(lotSide, false);
    const transfer = {
      kind: "parking",
      mode: "transfer",
      walk: false,
      hasHighway: false,
      gatePoint: null,
      servicePoint: end,
      side: lotSide,
      approachDist: 5,
      leaveDist: 4,
    };
    const exit = { ...transfer, reverseDistance: 5, mode: "exit", hasHighway: true, gatePoint: g };
    const line = (a, b) =>
      Array.from({ length: 5 }, (_, i) => [
        a[0] + ((b[0] - a[0]) * i) / 5,
        a[1] + ((b[1] - a[1]) * i) / 5,
      ]);
    const endLine = line(end, approach).reverse();
    // Reverse on an arc into the aisle, then pull away facing along it.
    const tail = highwayEnds(g[1], lotSide, lotSide);
    let departure;
    for (const sign of [p.slot < 3 ? 1 : -1, p.slot < 3 ? -1 : 1]) {
      const turn = lot.point(x + sign * 2, 23);
      const lead = [...line(end, lot.point(x,21)), lot.point(x,21),
        lot.point(x + sign * 0.27,22), lot.point(x + sign,22.73)];
      departure = drive(turn, g, lot.angle - sign * Math.PI / 2, null, "utility",
        {...exit, reverseDistance: 8.1}, lead, tail);
      if (departure) break;
    }
    const pair = {
      arrival: drive(
        out,
        approach,
        home.angle + (l.direction < 0 ? Math.PI : 0),
        lot.angle + Math.PI,
        "utility",
        transfer,
        line(origin, out),
        endLine,
      ),
      exit: departure ?? drive(back, g, lot.angle, null, "utility", exit, line(end, back), tail),
    };
    // Once dispatched, a car no longer needs a path from the relocated pump.
    if (!pair.arrival && p.stage) {
      const finish = path([approach, ...endLine], transfer);
      if (!firstHit(finish, boxes, "utility")) pair.arrival = finish;
    }
    if (!pair.arrival || !pair.exit) {
      pair.arrival ??= path([approach, ...endLine], {
        ...transfer,
        blocked: true,
      });
      pair.exit ??= path(line(end, back), { ...exit, blocked: true });
    }
    parkingCache.set(cacheKey, pair);
    return pair;
  }

  // Cached obstacle-free pedestrian paths (built lazily once per layoutRevision, never BFS per frame).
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
        Math.hypot(
          clean[i][0] - clean[i - 1][0],
          clean[i][1] - clean[i - 1][1],
        );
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
      if (Math.abs(rx) < 6 || used[index(rx, rz)]) return false;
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

  function pedestrianPath(cacheKey, fromPt, toPt, slot) {
    const cached = pedestrianCache.get(cacheKey);
    if (cached) return cached;

    // Leave the car along the gap between stalls, never diagonally through a neighbour.
    const start = Number.isInteger(slot) ? lot.point(23.4 + slot * 2.64 - 1.12, 20) : fromPt;
    const [ax, az] = start;
    const [bx, bz] = toPt;
    if (isSegmentClear(ax, az, bx, bz)) {
      const direct = makePedPath([fromPt,
        [ax, az],
        [bx, bz],
      ]);
      if (cacheKey) pedestrianCache.set(cacheKey, direct);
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
      fallback.blocked = true;
      if (cacheKey) pedestrianCache.set(cacheKey, fallback);
      return fallback;
    }

    const prev = new Int32Array(used.length).fill(-1);
    const q = [goalCell];
    prev[goalCell] = goalCell;
    const allowHighwayCross = Math.sign(ax) !== Math.sign(bx);
    let found = startCell === goalCell;

    for (let i = 0; i < q.length && !found; i++) {
      const a = q[i];
      for (const b of [a + stride, a - stride, a + 1, a - 1]) {
        if (b < 0 || b >= used.length || prev[b] !== -1 || used[b]) continue;
        const u = (b % stride) - 60,
          v = Math.floor(b / stride) - 55;
        if (
          u < -WORLD_OUTER_X ||
          u > east ||
          v < -GATE_OFFSET ||
          v > GATE_OFFSET
        )
          continue;
        if (Math.abs(u) < 8 && (!allowHighwayCross || v !== 0)) continue;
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
      fallback.blocked = true;
      if (cacheKey) pedestrianCache.set(cacheKey, fallback);
      return fallback;
    }

    const raw = traceFromCell(prev, startCell, [ax, az]);
    raw.push([bx, bz]);
    const built = makePedPath([fromPt, ...raw]);
    if (cacheKey) pedestrianCache.set(cacheKey, built);
    return built;
  }

  return {
    topologyKey: trafficLayoutKey(moves, state, opts),
    pendingPlacement: new Set(Array.from(opts?.excludeIds ?? []).filter(id => id !== opts?.candidateId)),
    boxes,
    clearLink,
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
