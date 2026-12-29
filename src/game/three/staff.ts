import type { RuntimeGameState, StaffId } from "../../core/types";
import type { Bay } from "./bay";
import { LANES } from "./sites";

export function connection(index: number) {
  const { x, z, stop, direction } = LANES[index],
    side = Math.sign(stop - x);
  return {
    x: x + side * 0.73,
    z: z - direction * 0.76,
    capX: stop - side * 0.95,
    pumpX: x + side * 0.55,
    pumpZ: z,
    side,
  };
}
export type Duty = {
  id: string;
  role: StaffId;
  level: number;
  slot: number;
  island?: number;
  lane?: number;
};
export function rosterJobs(s: RuntimeGameState, bays: Bay[]): Duty[] {
  const jobs: Duty[] = [];
  const slots = new Map<StaffId, number>();
  for (const b of bays) b.assisted = false;
  if (s.staffOps.restingSec > 0) return jobs;
  for (const m of s.staffRoster) {
    if (m.role === "ledSign" || m.status !== "working") continue;
    const slot = slots.get(m.role) ?? 0;
    if (slot >= s.staff[m.role]) continue;
    slots.set(m.role, slot + 1);
    const job: Duty = { id: m.id, role: m.role, level: m.level, slot };
    if (m.role === "attendant") {
      const island = slot % s.upgrades.pumps;
      job.island = island;
      const pair = bays.filter(
        (b) =>
          !b.heavy &&
          b.pump === island &&
          !jobs.some((j) => j.lane === b.index),
      );
      const b =
        pair.find((b) => b.phase === "fill") ??
        pair.find((b) => b.phase === "arrival");
      if (b) {
        job.lane = b.index;
        b.assisted = b.phase === "fill";
      }
    }
    jobs.push(job);
  }
  return jobs;
}
