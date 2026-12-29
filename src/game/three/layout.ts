export type Moves = Record<string, [number, number, number]>;
export type Blueprint = { moves: Moves; paint: Record<string, string> };
export type Layout = { current: Blueprint; templates: Blueprint[] };
export const items: Record<string, [string, number, number, number, number]> = {
  pump0: ["Pompa 1", 10, 1, 3, 5],
  pump1: ["Pompa 2", 17, 1, 3, 5],
  pump2: ["Pompa 3", -10, 1, 3, 5],
  pump3: ["Pompa 4", -17, 1, 3, 5],
  pump4: ["Pompa 5", 10, 19, 3, 5],
  pump5: ["Pompa 6", 17, 19, 3, 5],
  freight: ["TIR", -12, 19, 4, 6],
  office: ["Ofis", -30, 2, 5, 5],
  market: ["Market", 30, -12, 7, 5],
  highwayCafe: ["Kafe", 34, 3, 5, 4],
  carWash: ["Yıkama", -10, -18, 3, 6],
  tireService: ["Lastik", -19, -20, 3, 6],
  evCharger: ["Şarj", -28, -22, 3, 6],
  parkingLot: ["Otopark", 30, 16, 9, 5],
  airWater: ["Hava-su", 26, 30, 5, 5],
  motel: ["Motel", 46, -18, 7, 6],
  diner: ["Lokanta", 46, -4, 5, 6],
  helipad: ["Pist", 46, 11, 5, 5],
  greenPark: ["Park", -40, -41, 5, 5],
  driverRest: ["Mola", -20, -41, 5, 5],
  fuelSilo: ["Silo", -10, -41, 5, 5],
  detailGarage: ["Detay", -30, -41, 5, 5],
  depot: ["Depo", 17, -26, 13, 9],
  board: ["Fiyat", 6, -12, 1, 2],
};
export const slots: Record<string, [number, number]> = {
  forecourt_sw_1: [-21, 5],
  forecourt_se_1: [22.4, 3.2],
  forecourt_mid_w: [-21, -3],
  forecourt_mid_e: [22, -3],
  front_terrace_w: [26, -5],
  front_terrace_e: [34, -5],
  rear_west_1: [-35, -44],
  rear_center_1: [-25, -44],
  rear_center_2: [-15, -44],
  rear_east_1: [-6, -44],
  plaza_west: [26.5, 4.6],
  plaza_mid_left: [29, 4.6],
  plaza_mid_right: [29, -4.9],
  plaza_east: [36.8, -5.6],
};
Object.entries(slots).forEach(
  ([key, [x, z]], i) => (items[key] = ["Dekor " + (i + 1), x, z, 1, 1]),
);
export const colors: Record<string, string> = {
  concrete: "#d7d2c6",
  road: "#888d90",
  brick: "#c99c7c",
  grass: "#91b66c",
};
export function gate(side: number, entry: boolean) {
  return [side * 8, (entry ? -1 : 1) * side * (side < 0 ? 50 : 40)];
}
export function resolve(m: Moves, id: string) {
  const [name, a, b, w, h] = items[id],
    [x, z, r] = m[id] ?? [a, b, 0];
  const angle = (r * Math.PI) / 2,
    c = Math.round(Math.cos(angle)),
    s = Math.round(Math.sin(angle));
  return {
    id,
    name,
    x,
    z,
    r,
    angle,
    w: r % 2 ? h : w,
    h: r % 2 ? w : h,
    point: (u: number, v: number) => [
      x + c * (u - a) + s * (v - b),
      z - s * (u - a) + c * (v - b),
    ],
  };
}
export function validatePlan(
  m: Moves,
  s?: import("../../core/types").RuntimeGameState,
  onOverlap?: (a: ReturnType<typeof resolve>, b: ReturnType<typeof resolve>) => void,
) {
  for (const [id, p] of Object.entries(m))
    if (
      !Object.hasOwn(items, id) ||
      !Array.isArray(p) ||
      p.length !== 3 ||
      !p.every(Number.isInteger) ||
      p[2] < 0 ||
      p[2] > 3
    )
      return "Geçersiz parsel";
  const all = Object.keys(items).map((id) => resolve(m, id));
  for (const [i, p] of all.entries()) {
    if (m[p.id] && s) {
      if (p.x < 0 && p.z - p.h < -34 && !s.rearLandUnlocked)
        return "Önce arka araziyi aç";
      if (p.x + p.w > 38 && !s.eastWingUnlocked) return "Önce doğu kanadını aç";
    }
    if (
      m[p.id] &&
      (Math.abs(p.x) - p.w < 6 ||
        Math.abs(p.x) + p.w > 56 ||
        Math.abs(p.z) + p.h > (p.x < 0 ? 48 : 38))
    )
      return p.name + " yol veya arazi sınırında";
    for (const q of all.slice(i + 1)) {
      if (
        (slots[p.id] &&
          !m[p.id] &&
          !s?.decorations[p.id as keyof typeof s.decorations]) ||
        (slots[q.id] &&
          !m[q.id] &&
          !s?.decorations[q.id as keyof typeof s.decorations])
      )
        continue;
      if (
        (m[p.id] || m[q.id]) &&
        Math.abs(p.x - q.x) < p.w + q.w &&
        Math.abs(p.z - q.z) < p.h + q.h
      ) {
        onOverlap?.(p,q);
        return p.name + " ile " + q.name + " çakışıyor";
      }
    }
  }
  return "";
}
export function normalizeLayout(raw: unknown): Layout | undefined {
  if (!raw || typeof raw !== "object") return;
  const l = raw as Layout;
  function valid(p: Blueprint) {
    return (
      !!p &&
      !!p.moves &&
      typeof p.moves === "object" &&
      !Array.isArray(p.moves) &&
      !validatePlan(p.moves) &&
      !!p.paint &&
      typeof p.paint === "object" &&
      !Array.isArray(p.paint) &&
      Object.entries(p.paint).every(
        ([k, v]) =>
          /^-?\d{1,2},-?\d{1,2}$/.test(k) &&
          typeof v === "string" &&
          Object.hasOwn(colors, v),
      )
    );
  }
  if (!valid(l.current)) return;
  return {
    current: l.current,
    templates: Array.isArray(l.templates)
      ? l.templates.slice(0, 3).filter(valid)
      : [],
  };
}
export function transform(m: Moves, id: string, x: number, z: number, yaw = 0) {
  if (!m[id]) return [x, z, yaw];
  const p = resolve(m, id);
  return [...p.point(x, z), yaw + p.angle];
}
export const laneId = (i: number) => (i === 12 ? "freight" : "pump" + (i % 6));
