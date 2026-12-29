import { laneId, resolve, type Moves } from "./layout";
import type { Bay } from "./bay";
import type { ServiceVisit } from "./services";
import type { DeliveryFleet } from "./delivery";
import { LANES } from "./sites";
import {
  getVehicleProfile,
  sampleSpeedProfile,
  type CurveLike,
} from "./motion.js";

type Customer = Bay | ServiceVisit;

export interface TrafficContext {
  net?: {
    lanes: { arrival: CurveLike; exit: CurveLike }[];
    shops: Record<
      string,
      { arrival: CurveLike; exit: CurveLike; walk?: boolean }
    >;
    depot: {
      fuel: { arrival: CurveLike; exit: CurveLike };
      supply: { arrival: CurveLike; exit: CurveLike };
    };
  };
  fleet?: DeliveryFleet;
}

interface Actor {
  ref: Customer | "fuel" | "supply";
  x: number;
  z: number;
  fx: number;
  fz: number;
  halfLength: number;
  halfWidth: number;
  followGap: number;
  priority: number;
}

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

function modelFor(c: Customer): string {
  if ("id" in c) {
    if (c.walking) return "walk";
    return c.id === "evCharger"
      ? c.model
      : c.id === "carWash"
        ? "suv"
        : "sedan";
  }
  return c.heavy ? "tir" : c.model;
}

export class Traffic {
  private waiting = new Set<Customer>();
  private queue: Customer[] = [];
  private factors = new WeakMap<Customer, number>();

  reset() {
    this.waiting.clear();
    this.queue = [];
    this.factors = new WeakMap();
  }

  blocked(c: Customer) {
    return this.waiting.has(c);
  }

  // Smooth [0, 1] spacing speed multiplier so vehicles brake gently behind traffic
  // instead of snapping to zero or oscillating in queues.
  speedFactor(c: Customer) {
    if (this.waiting.has(c)) return 0;
    return this.factors.get(c) ?? 1;
  }

  step(
    bays: Bay[],
    visits: ServiceVisit[],
    dt: number,
    m?: Moves,
    context?: TrafficContext,
  ) {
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

    // Physical separation & following-distance modulation when live routes are available.
    const net = context?.net;
    if (!net) return;

    const actors: Actor[] = [];
    const sample = { x: 0, z: 0, yaw: 0 };

    const pushCustomer = (c: Customer, orderIndex: number) => {
      if (c.phase !== "arrival" && c.phase !== "exit") return;
      if ("id" in c && c.walking) return;
      // Waiting at origin before spawning does not occupy road space.
      if (c.phase === "arrival" && c.progress <= 0 && this.waiting.has(c)) return;
      const pair = "id" in c ? net.shops[c.id] : net.lanes[c.index];
      const curve = pair?.[c.phase];
      if (!curve) return;
      const model = modelFor(c);
      const prof = getVehicleProfile(model);
      sampleSpeedProfile(curve, c.progress, model, c.phase, sample);
      // Exits clear bays first; further-along vehicles have priority to prevent deadlock.
      const priority =
        (c.phase === "exit" ? 200 : 100) +
        c.progress * 50 -
        orderIndex * 0.05;
      actors.push({
        ref: c,
        x: sample.x,
        z: sample.z,
        fx: Math.sin(sample.yaw),
        fz: Math.cos(sample.yaw),
        halfLength: prof.halfLength,
        halfWidth: prof.halfWidth,
        followGap: prof.followGap,
        priority,
      });
    };

    bays.forEach((b, i) => pushCustomer(b, i));
    visits.forEach((v, i) => pushCustomer(v, bays.length + i));

    // Include active fuel tanker & supply truck as high-priority physical obstacles.
    const fleet = context?.fleet;
    if (fleet) {
      const trucks: Array<
        ["fuel" | "supply", boolean, number, number, number, number]
      > = [
        [
          "fuel",
          Boolean(fleet.fuel) && fleet.fuelTime >= 0,
          fleet.fuelTime,
          fleet.fuelArrival,
          fleet.unloadDuration,
          fleet.fuelExit,
        ],
        [
          "supply",
          Boolean(fleet.supply) && fleet.supplyTime >= 0,
          fleet.supplyTime,
          fleet.supplyArrival,
          fleet.unloadDuration,
          fleet.supplyExit,
        ],
      ];
      const heavy = getVehicleProfile("heavy");
      for (const [key, active, sec, arr, unload, ex] of trucks) {
        if (!active) continue;
        const pair = net.depot[key];
        const unloadEnd = arr + unload;
        const curve = sec < unloadEnd ? pair.arrival : pair.exit;
        const t =
          sec < arr
            ? sec / arr
            : sec < unloadEnd
              ? 1
              : Math.min(1, (sec - unloadEnd) / ex);
        const mode = sec < unloadEnd ? "arrival" : "exit";
        sampleSpeedProfile(curve, t, "heavy", mode, sample);
        actors.push({
          ref: key,
          x: sample.x,
          z: sample.z,
          fx: Math.sin(sample.yaw),
          fz: Math.cos(sample.yaw),
          halfLength: heavy.halfLength,
          halfWidth: heavy.halfWidth,
          followGap: heavy.followGap,
          priority: 400,
        });
      }
    }

    const stepDt = Math.max(0.001, Math.min(0.25, dt || 0.016));
    for (const a of actors) {
      if (typeof a.ref === "string") continue;
      let target = 1;
      for (const b of actors) {
        if (a === b) continue;
        // Only yield to strictly higher-priority traffic ahead/crossing.
        if (b.priority <= a.priority) continue;

        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const forward = dx * a.fx + dz * a.fz;
        if (forward <= 0.2) continue;

        const lateral = Math.abs(dx * a.fz - dz * a.fx);
        const headingDot = a.fx * b.fx + a.fz * b.fz;
        const projectedBHalfLen =
          Math.abs(headingDot) * b.halfLength +
          Math.sqrt(Math.max(0, 1 - headingDot * headingDot)) * b.halfWidth;
        const corridorWidth = a.halfWidth + b.halfWidth + 0.75;
        if (lateral > corridorWidth) continue;

        const stopDist = a.halfLength + projectedBHalfLen + a.followGap;
        const slowDist = stopDist + 5.2;
        if (forward <= stopDist) {
          target = 0;
          break;
        }
        if (forward < slowDist) {
          const ratio = (forward - stopDist) / (slowDist - stopDist);
          if (ratio < target) target = ratio;
        }
      }

      const prev = this.factors.get(a.ref) ?? 1;
      // Asymmetric damping (faster braking, smooth acceleration) prevents queue jitter.
      const rate = target < prev ? 4.2 : 1.8;
      const next =
        Math.abs(target - prev) < 0.02
          ? target
          : prev + Math.sign(target - prev) * Math.min(Math.abs(target - prev), rate * stepDt);
      this.factors.set(a.ref, Math.max(0, Math.min(1, next)));
    }
  }
}
