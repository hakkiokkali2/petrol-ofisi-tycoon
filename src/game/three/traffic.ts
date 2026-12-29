import { laneId, resolve, type Moves } from "./layout";
import type { Bay } from "./bay";
import type { ServiceVisit } from "./services";
import { LANES } from "./sites";

type Customer = Bay | ServiceVisit;
// Road segments ordered in the direction of travel, including the turn pockets.
function corridor(c: Customer, m?: Moves) {
  if (c.phase !== "arrival" && c.phase !== "exit") return 0;
  if (m) {
    if ("id" in c && c.walking) return 0;
    if (c.progress >= 0.84) return 0;
    const id = "id" in c ? c.id : laneId(c.index);
    const side = Math.sign(resolve(m, id).x);
    return (c.phase === "arrival" ? 1 : 2) << (side > 0 ? 0 : 2);
  }
  if ("id" in c) return c.walking ? 0 : c.phase === "arrival" ? 64 : 128;
  const p = LANES[c.index],
    near = p.direction === 1 ? p.z === 1 : p.z === 19;
  if (c.progress >= 0.84) return 0;
  const mask = c.phase === "arrival" ? (near ? 1 : 3) : near ? 6 : 4;
  return p.direction === 1 ? mask : mask << 3;
}
export class Traffic {
  private waiting = new Set<Customer>();
  private queue: Customer[] = [];
  reset() {
    this.waiting.clear();
    this.queue = [];
  }
  blocked(c: Customer) {
    return this.waiting.has(c);
  }
  step(bays: Bay[], visits: ServiceVisit[], _dt: number, m?: Moves) {
    this.waiting.clear();
    for (const c of [...bays, ...visits])
      if (corridor(c, m) && !this.queue.includes(c)) this.queue.push(c);
    this.queue = this.queue.filter((c) => corridor(c, m));
    let used = 0;
    for (const c of this.queue) {
      const mask = corridor(c, m);
      if (used & mask) this.waiting.add(c);
      used |= mask;
    }
  }
}
