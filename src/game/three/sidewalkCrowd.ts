import { resolveCustomerGroup } from "./customers.js";

// Height relative to the character rig's 0.08 ground plane (sidewalk top 0.145, driveway 0.075).
export function sidewalkLift(z: number) {
  const d = Math.abs(z);
  return -0.005 + 0.07 * Math.min(1, Math.max(0, 46 - d, d - 57));
}

type Board = { x: number; z: number; r: number };

export function sidewalkX(side: number, z: number, board?: Board) {
  const center = 7.85;
  if (!board || board.x * side <= 0) return center * side;
  const halfX = board.r % 2 ? 0.48 : 1.8;
  const halfZ = board.r % 2 ? 1.8 : 0.48;
  const x = Math.abs(board.x);
  const inner = x - halfX - 0.85;
  const outer = x + halfX + 0.85;
  if (center < inner || center > outer) return side * center;
  const shift = inner >= 7.45 ? inner - center : outer - center;
  const t = Math.max(0, Math.min(1, (halfZ + 4 - Math.abs(z - board.z)) / 2.5));
  return side * (center + shift * t * t * (3 - 2 * t));
}

function streetGroup(seed: number, side: number, dir: number, z: number, speed: number) {
  const { members } = resolveCustomerGroup("sidewalk:" + seed, "suv", {
    sourceKind: "parking", allowGroup: true,
  });
  return { side, x: side * 7.85 + dir * 0.29, z, dir, speed, members, distance: 0, moving: false };
}

// No purchases, reservations for shop service or saved actors.
export function createStreetGroups() {
  return [
    streetGroup(7, 1, 1, -19, 1.35),
    streetGroup(8, 1, -1, 39, 1.95),
    streetGroup(4, -1, -1, 9, 1.5),
    streetGroup(0, -1, 1, -43, 1.7),
    streetGroup(2, 1, 1, 113, 1.35),
    streetGroup(9, -1, -1, -116, 1.5),
    streetGroup(5, 1, -1, -89, 1.95),
    streetGroup(6, -1, 1, 87, 1.7),
  ];
}

type Crossing = {
  reserveWalker(x: number, z: number): void;
  walkerCanAdvance(x: number, z: number, nextX: number, nextZ: number): boolean;
};

export function stepStreetGroups(groups: ReturnType<typeof createStreetGroups>, dt: number, traffic: Crossing, board?: Board) {
  for (const g of groups) {
    const advance = g.speed * dt;
    g.x = sidewalkX(g.side, g.z, board) + g.dir * 0.29;
    const nextZ = g.z + g.dir * 0.8;
    g.moving = traffic.walkerCanAdvance(g.x, g.z,
      sidewalkX(g.side, nextZ, board) + g.dir * 0.29, nextZ);
    if (!g.moving) continue;
    // Once the leader commits, keep the crossing clear until the last companion passes.
    for (let i = 1; i < g.members.length; i++) {
      const z = g.z - g.dir * i * 0.86;
      traffic.reserveWalker(sidewalkX(g.side, z, board) + g.dir * 0.29, z);
    }
    g.distance += advance;
    g.z += g.dir * advance;
    // Recycle the whole group beyond the distant ends of the promenade.
    if (g.dir * g.z > 179) g.z -= g.dir * 356;
  }
}
