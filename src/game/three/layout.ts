import {
  STARTER_STRUCTURE_IDS,
  hasOwnershipOverride,
  isStructureActive,
  isStructureOwned,
  ownershipSignature,
  type OwnershipOptions,
  type StructureOwnershipState,
} from "./ownership";

export {
  isStructureActive,
  isStructureOwned,
  ownershipSignature,
  type OwnershipOptions,
  type StructureOwnershipState,
};

export type Moves = Record<string, [number, number, number]>;
export type Blueprint = { moves: Moves; paint: Record<string, string> };
export type Layout = { current: Blueprint; templates: Blueprint[] };

export function starterLayout(): Layout {
  return {
    current: {
      moves: { depot: [29, -35, 3], office: [31, -15, 3], board: [10, -59, 0], pump0: [15, 3, 0] },
      paint: {},
    },
    templates: [],
  };
}

export const ROAD_HALF_WIDTH = 6;
export const WORLD_OUTER_X = 56;
export const WORLD_HALF_LENGTH = 52;
const westBounds = { minX: -WORLD_OUTER_X, maxX: -14, minZ: -WORLD_HALF_LENGTH, maxZ: WORLD_HALF_LENGTH };
const legacyPlots = [
  { ...westBounds, id: "westNorth", maxZ: 0 },
  { ...westBounds, id: "westSouth", minZ: 0 },
] as const;
const parallelPlots = [
  { ...westBounds, id: "westNorth", minX: -35, maxX: -ROAD_HALF_WIDTH },
  { ...westBounds, id: "westSouth", maxX: -35 },
] as const;

export function westPlots(s: StructureOwnershipState) {
  return s.westLayout === "parallel" ? parallelPlots : legacyPlots;
}

export function eastOuterX(s?: StructureOwnershipState | null) {
  return s?.westLayout === "parallel" ? 66 : WORLD_OUTER_X;
}

export function westLock(s: StructureOwnershipState, x: number, z: number, halfDepth = 0, halfWidth = 0) {
  if (x >= 0) return "";
  if (s.westLayout === "parallel") {
    if (!s.rearLandUnlocked) return "Önce Yol Kenarı parselini satın al.";
    if (!s.westSouthUnlocked && x - halfWidth < westPlots(s)[0].minX)
      return "Önce Arka Parseli satın al.";
    return "";
  }
  if (!s.rearLandUnlocked && z - halfDepth < (s.westSouthUnlocked === undefined ? REAR_LAND_MAX_Z : 0))
    return s.westSouthUnlocked === undefined ? "Önce arka araziyi aç" : "Önce kuzey parselini aç";
  if (s.westSouthUnlocked === false && z + halfDepth > 0)
    return "Önce güney parselini aç";
  return "";
}

export const BUILD_HALF_LENGTH = 48;
export const GATE_OFFSET = 50;
export const EAST_WING_MIN_X = 38;
export const REAR_LAND_MAX_Z = -34;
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
  return [side * 8, (entry ? -1 : 1) * side * GATE_OFFSET];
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
function isValidMoveTuple(p: unknown): p is [number, number, number] {
  return (
    Array.isArray(p) &&
    p.length === 3 &&
    p.every((v) => typeof v === "number" && Number.isFinite(v) && Number.isInteger(v)) &&
    p[2] >= 0 &&
    p[2] <= 3
  );
}

function isWithinWorldBounds(p: ReturnType<typeof resolve>, state?: StructureOwnershipState | null): boolean {
  if (
    p.id === "board" &&
    Math.abs(p.x) - p.w >= 8 &&
    Math.abs(p.x) + p.w <= 16 &&
    Math.abs(p.z) - p.h >= 56 &&
    Math.abs(p.z) + p.h <= 64
  ) {
    return true;
  }
  return !(
    Math.abs(p.x) - p.w < ROAD_HALF_WIDTH ||
    p.x - p.w < -WORLD_OUTER_X || p.x + p.w > eastOuterX(state) ||
    Math.abs(p.z) + p.h > BUILD_HALF_LENGTH
  );
}

export function validateMovesSyntax(m: unknown): string {
  if (!m || typeof m !== "object" || Array.isArray(m)) return "Geçersiz parsel";
  for (const [id, p] of Object.entries(m as Record<string, unknown>)) {
    if (!Object.hasOwn(items, id) || !isValidMoveTuple(p)) {
      return "Geçersiz parsel";
    }
  }
  return "";
}

export function getOccupiedParcels(
  s?: StructureOwnershipState | null,
  m: Moves = {},
  opts?: OwnershipOptions | null,
) {
  const occupied: Array<ReturnType<typeof resolve>> = [];
  for (const id of Object.keys(items)) {
    const active = s
      ? isStructureActive(s, id, opts)
      : !slots[id] || Boolean(m[id]) || isStructureActive(null, id, opts);
    if (!active) continue;
    occupied.push(resolve(m, id));
  }
  return occupied;
}

export function validatePlan(
  m: Moves,
  s?: StructureOwnershipState | null,
  onOverlap?: (a: ReturnType<typeof resolve>, b: ReturnType<typeof resolve>) => void,
  opts?: OwnershipOptions | null,
) {
  const syntaxError = validateMovesSyntax(m);
  if (syntaxError) return syntaxError;
  const all = getOccupiedParcels(s, m, opts);
  for (const [i, p] of all.entries()) {
    const moved = Boolean(m[p.id]);
    const isCandidate = hasOwnershipOverride(p.id, opts);
    if ((moved || isCandidate) && s) {
      const locked = westLock(s, p.x, p.z, p.h, p.w);
      if (locked) return locked;
      if (p.x + p.w > EAST_WING_MIN_X && !s.eastWingUnlocked)
        return "Önce doğu kanadını aç";
    }
    if ((moved || isCandidate) && !isWithinWorldBounds(p, s))
      return p.name + " yol veya arazi sınırında";
    for (const q of all.slice(i + 1)) {
      const qMoved = Boolean(m[q.id]);
      const qCandidate = hasOwnershipOverride(q.id, opts);
      if (
        (moved || qMoved || isCandidate || qCandidate) &&
        Math.abs(p.x - q.x) < p.w + q.w &&
        Math.abs(p.z - q.z) < p.h + q.h
      ) {
        onOverlap?.(p, q);
        return p.name + " ile " + q.name + " çakışıyor";
      }
    }
  }
  return "";
}

function sanitizeBlueprintStructure(raw: unknown, state?: StructureOwnershipState | null): Blueprint | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const p = raw as Partial<Blueprint>;
  if (!p.moves || typeof p.moves !== "object" || Array.isArray(p.moves)) return null;
  if (!p.paint || typeof p.paint !== "object" || Array.isArray(p.paint)) return null;

  const paint: Record<string, string> = {};
  for (const [k, v] of Object.entries(p.paint)) {
    if (
      /^-?\d{1,2},-?\d{1,2}$/.test(k) &&
      typeof v === "string" &&
      Object.hasOwn(colors, v)
    ) {
      paint[k] = v;
    } else {
      return null;
    }
  }

  const moves: Moves = {};
  for (const [id, tuple] of Object.entries(p.moves)) {
    if (!Object.hasOwn(items, id) || !isValidMoveTuple(tuple)) continue;
    const copy: [number, number, number] = [tuple[0], tuple[1], tuple[2]];
    const resolved = resolve({ [id]: copy }, id);
    if (!isWithinWorldBounds(resolved, state)) continue;
    moves[id] = copy;
  }

  return { moves, paint };
}

function hasStatelessConflict(moves: Moves): boolean {
  const ids = new Set<string>([...STARTER_STRUCTURE_IDS, ...Object.keys(moves)]);
  const list = Array.from(ids).map((id) => resolve(moves, id));
  for (let i = 0; i < list.length; i++) {
    const p = list[i];
    for (let j = i + 1; j < list.length; j++) {
      const q = list[j];
      if (
        (moves[p.id] || moves[q.id]) &&
        Math.abs(p.x - q.x) < p.w + q.w &&
        Math.abs(p.z - q.z) < p.h + q.h
      ) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Finds owned/active structures that have NO explicit entry in `moves` yet
 * (e.g. bought in 2D mode) whose 3D default footprint collides with an
 * explicitly placed owned/active structure (`Boolean(moves[other])`).
 *
 * These structures must NEVER evict or overwrite the already-placed building;
 * instead 3D mode offers free (0-cost) safe placement for them.
 */
export function findUnplacedDefaultConflicts(
  state: StructureOwnershipState | null | undefined,
  moves: Moves = {},
): string[] {
  if (!state) return [];
  const active = getOccupiedParcels(state, moves);
  const movedParcels = active.filter((p) => Boolean(moves[p.id]));

  const conflicts: string[] = [];
  for (const p of active) {
    if (moves[p.id] || STARTER_STRUCTURE_IDS.has(p.id) || slots[p.id]) continue;
    const overlapsMoved = movedParcels.some(
      (q) =>
        q.id !== p.id &&
        Math.abs(p.x - q.x) < p.w + q.w &&
        Math.abs(p.z - q.z) < p.h + q.h,
    );
    if (overlapsMoved || (state.westSouthUnlocked !== undefined && westLock(state, p.x, p.z, p.h, p.w))) conflicts.push(p.id);
  }
  return conflicts;
}

function recoverMoves(
  moves: Moves,
  state?: StructureOwnershipState | null,
): Moves {
  const unplacedConflicts = state
    ? findUnplacedDefaultConflicts(state, moves)
    : [];
  const opts: OwnershipOptions | undefined = unplacedConflicts.length
    ? { excludeIds: unplacedConflicts }
    : undefined;
  const isBad = (candidate: Moves) =>
    state
      ? Boolean(validatePlan(candidate, state, undefined, opts))
      : hasStatelessConflict(candidate);

  if (!isBad(moves)) return moves;

  const entries = Object.entries(moves);
  // First try dropping a single offending move so valid multi-building swaps survive.
  if (entries.length > 1) {
    for (let drop = entries.length - 1; drop >= 0; drop--) {
      const candidate: Moves = {};
      for (let i = 0; i < entries.length; i++) {
        if (i !== drop) candidate[entries[i][0]] = entries[i][1];
      }
      if (!isBad(candidate)) return candidate;
    }
  }

  const recovered: Moves = {};
  for (const [id, tuple] of entries) {
    const candidate = { ...recovered, [id]: tuple };
    if (!isBad(candidate)) {
      recovered[id] = tuple;
    }
  }
  return recovered;
}

export function normalizeLayout(
  raw: unknown,
  state?: StructureOwnershipState | null,
): Layout | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return;
  const l = raw as Partial<Layout>;
  const currentStruct = sanitizeBlueprintStructure(l.current, state);
  if (!currentStruct) return;

  const current: Blueprint = {
    moves: recoverMoves(currentStruct.moves, state),
    paint: currentStruct.paint,
  };

  // Preserve structurally valid templates across ownership changes; editor re-validates
  // against live ownership when a template is loaded.
  const templates: Blueprint[] = Array.isArray(l.templates)
    ? l.templates
        .slice(0, 3)
        .map((tpl) => sanitizeBlueprintStructure(tpl, state))
        .filter((tpl): tpl is Blueprint => tpl !== null)
    : [];

  return { current, templates };
}
export function transform(m: Moves, id: string, x: number, z: number, yaw = 0) {
  if (!m[id]) return [x, z, yaw];
  const p = resolve(m, id);
  return [...p.point(x, z), yaw + p.angle];
}
export const laneId = (i: number) => (i === 12 ? "freight" : "pump" + (i % 6));
