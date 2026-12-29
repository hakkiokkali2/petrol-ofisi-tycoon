import * as T from "three";
import { items, resolve, gate, slots, laneId } from "./layout";
import { LANES, SHOPS, frontage } from "./sites";
import { places } from "./operations";
const path = (points) =>
  new T.CatmullRomCurve3(
    points
      .filter(
        ([x, z], i) => !i || points[i - 1][0] !== x || points[i - 1][1] !== z,
      )
      .map(([x, z]) => new T.Vector3(x, 0, z)),
    false,
    "catmullrom",
    0.23,
  );
// Build four distance fields on layout change, never in the render loop.
export function network(moves) {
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
    if (goal) return list;
    const g = gate(d, entry);
    list.push(
      [4 * d, g[1] + (entry ? -2 : 2) * d],
      [4 * d, g[1] + (entry ? -14 : 14) * d],
    );
    return list;
  }
  function route(id, stop, before, after) {
    const p = resolve(moves, id),
      at = p.point(...stop),
      enter = trail(p, p.point(...before), true),
      leave = trail(p, p.point(...after), false);
    return {
      arrival: path([...enter.reverse(), at]),
      exit: path([at, ...leave]),
    };
  }
  const lanes = LANES.map((l, i) => {
    const n = i === 12 ? 7 : 6;
    return route(
      laneId(i),
      [l.stop, l.z],
      [l.stop, l.z - n * l.direction],
      [l.stop, l.z + n * l.direction],
    );
  });
  const shops = {};
  for (const [id, p] of Object.entries(SHOPS)) {
    if (p.x > 0) {
      const { point } = resolve(moves, id);
      const a = [
        point(...frontage(id, 7)),
        point(...frontage(id, 5)),
        point(...frontage(id)),
      ];
      shops[id] = {
        walk: true,
        arrival: path(a),
        exit: path(a.slice().reverse()),
      };
    } else shops[id] = route(id, [p.x, p.z], [p.x, p.z + 7], [p.x, p.z - 7]);
  }
  const depot = {
    fuel: route("depot", [14, -22.7], [8, -22.7], [28, -22.7]),
    supply: route("depot", [22, -26.4], [8, -26.4], [29, -26.4]),
  };
  const extra = {};
  for (const [id, [x, z]] of Object.entries(places)) {
    if (["helipad", "greenPark", "parkingLot"].includes(id)) continue;
    const offset = id === "airWater" ? 0 : 4.45;
    extra[id] = route(
      id,
      [x, z + offset],
      [x, z + offset + 4],
      [x, z + offset + 4],
    );
  }
  const lot = resolve(moves, "parkingLot");
  function parking(p) {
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
    return {
      arrival: path([home.point(l.stop, l.z), ...link, approach, end]),
      exit: path([end, ...trail(lot, lot.point(x, 22), false)]),
    };
  }
  return { lanes, shops, depot, parking, extra, get error() { return error; } };
}
