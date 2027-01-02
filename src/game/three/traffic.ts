import { laneId, resolve, type Moves } from "./layout";
import type { Bay } from "./bay";
import { serviceVehicleModel, type ServiceVisit } from "./services";
import type { DeliveryFleet } from "./delivery";
import type { ExtraFacilityVisit, ParkedVehicle } from "./operations";
import { LANES } from "./sites";
import {
  compileRoute,
  getVehicleProfile,
  sampleSpeedProfile,
  type CurveLike,
  type MotionMode,
  type SpliceNetworkLike,
} from "./motion.js";

export type RoutePair = { arrival: CurveLike; exit: CurveLike; walk?: boolean };

export interface PedestrianPath {
  blocked?: boolean;
  points: [number, number][];
  length: number;
  sample(
    dist: number,
    reverse?: boolean,
  ): { x: number; z: number; yaw: number };
}

export interface StationNetwork extends SpliceNetworkLike {
  topologyKey?: string;
  pendingPlacement?: ReadonlySet<string>;
  lanes: RoutePair[];
  shops: Record<string, RoutePair>;
  depot: {
    fuel: RoutePair;
    supply: RoutePair;
  };
  extra: Record<string, RoutePair>;
  parking(p: { lane: number; slot: number }): RoutePair;
  pedestrianPath?: (
    cacheKey: string,
    fromPt: [number, number],
    toPt: [number, number],
    parkingSlot?: number,
  ) => PedestrianPath;
  readonly pedestrianBfsCount?: number;
  revision?: number;
  error?: string;
}

export type TrafficActorRef =
  | Bay
  | ServiceVisit
  | ExtraFacilityVisit
  | ParkedVehicle
  | "fuel"
  | "supply";

type LegacyCustomer = Bay | ServiceVisit;

export interface TrafficContext {
  net?: StationNetwork;
  fleet?: DeliveryFleet;
  extraVisits?: ExtraFacilityVisit[];
  parked?: ParkedVehicle[];
}

interface Actor {
  ref: TrafficActorRef;
  isTruck: boolean;
  isStationary: boolean;
  siteKey: string;
  x: number;
  z: number;
  fx: number;
  fz: number;
  dist: number;
  length: number;
  progress: number;
  gateKey: string;
  gateS: number;
  side: number;
  mode: MotionMode;
  halfLength: number;
  halfWidth: number;
  followGap: number;
  priority: number;
  fifoRank: number;
}

// Legacy corridor reservations (used only by isolated tests that call traffic.step without a network).
function legacyCorridor(c: LegacyCustomer, m?: Moves) {
  if ("parking" in c && c.parking) return 0;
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

function modelForCustomer(c: LegacyCustomer): string {
  if ("id" in c) {
    if (c.walking) return "walk";
    return c.look?.base || c.vehicleModel || serviceVehicleModel(c.id, c.model);
  }
  return c.look?.base || c.vehicleModel || (c.heavy ? "tir" : c.model);
}

export class Traffic {
  private roadUsers: Actor[] = [];
  private crossings: number[] = [];
  private serviceCrossings = [0, 0];
  private serviceZ = [0, 0];

  markServiceCrossing(worldZ: number) {
    const side = worldZ < 0 ? 0 : 1;
    this.serviceCrossings[side] = 0.4;
    this.serviceZ[side] = worldZ;
  }

  reserveWalker(x: number, z: number) {
    this.crossings.push(x,z);
  }

  walkerCanAdvance(x: number, z: number, nextX: number, nextZ: number) {
    const side = z < 0 ? 0 : 1;
    if (x > 6 && x < 11 && this.serviceCrossings[side] > 0 &&
        Math.abs(nextZ - this.serviceZ[side]) < 1.8 && Math.abs(z - this.serviceZ[side]) >= 1.8)
      return false;
    for (const a of this.roadUsers) {
      const dx = nextX - a.x, dz = nextZ - a.z;
      if (Math.abs(dx * a.fz - dz * a.fx) >= a.halfWidth + 0.32) continue;
      const along = dx * a.fx + dz * a.fz;
      if (along < -a.halfLength - 0.3 || along > a.halfLength + (a.isStationary ? 0.3 : 2.8)) continue;
      // A walker already crossing has priority over approaching vehicles.
      if (!a.isStationary && Math.abs((x-a.x)*a.fz - (z-a.z)*a.fx) < a.halfWidth + 0.32 && along > a.halfLength + 0.3) continue;
      return false;
    }
    this.reserveWalker(x,z);
    return true;
  }
  pedestrianMustWait(x: number, z: number) {
    return this.roadUsers.some(a => {
      const dx = x - a.x, dz = z - a.z;
      const along = dx * a.fx + dz * a.fz;
      return Math.abs(dx * a.fz - dz * a.fx) < a.halfWidth + 0.32 &&
        along > -a.halfLength - 0.3 && along < a.halfLength + (a.isStationary ? 0.3 : 2.8);
    });
  }
  serviceMergeBlocked(worldX: number, worldZ: number, dir: number): boolean {
    for (let i = 0; i < this.roadUsers.length; i++) {
      const a = this.roadUsers[i];
      if (a.x < -1.5 || a.x > 11.5) continue;
      const dz = a.z - worldZ;
      const absZ = Math.abs(dz);
      if (absZ < a.halfLength + 7.5 && Math.abs(a.x - worldX) < 9.5) return true;
      if (!a.isStationary && absZ < 18 && a.x > 0 && a.x < 8.5) {
        const closing = dz * a.fz < -0.15;
        if (closing) return true;
        // Also yield when a moving vehicle is just ahead in our target highway direction.
        if (dz * dir > 0 && absZ < 11) return true;
      }
    }
    return false;
  }
  get supplyStalled() {
    return (this.stallTimers.get("supply") ?? 0) > 3;
  }
  private waiting = new Set<TrafficActorRef>();
  private queue: LegacyCustomer[] = [];
  private factors = new Map<TrafficActorRef, number>();
  private fifoRanks = new Map<TrafficActorRef, { phase: string; rank: number }>();
  private stallTimers = new Map<TrafficActorRef, number>();
  private gateHolders = new Map<string, TrafficActorRef>();
  private nextRank = 1;

  reset() {
    this.roadUsers = [];
    this.crossings.length = 0;
    this.serviceCrossings.fill(0);
    this.waiting.clear();
    this.queue = [];
    this.factors.clear();
    this.fifoRanks.clear();
    this.stallTimers.clear();
    this.gateHolders.clear();
    this.nextRank = 1;
  }

  // Called during an atomic layout transition: release old gate reservations without
  // wiping active speed factors or FIFO queue ranks (prevents 0 -> 1 speed jumps).
  onLayoutChanged() {
    this.gateHolders.clear();
    this.waiting.clear();
  }

  blocked(c: TrafficActorRef) {
    return this.waiting.has(c);
  }

  // Smooth [0, 1] spacing speed multiplier so vehicles brake and resume gently
  // without snapping 0 -> 1 or oscillating in queues.
  speedFactor(c: TrafficActorRef) {
    if (this.waiting.has(c)) return 0;
    return this.factors.get(c) ?? 1;
  }

  private rankFor(ref: TrafficActorRef, phaseKey: string) {
    const existing = this.fifoRanks.get(ref);
    if (existing && existing.phase === phaseKey) return existing.rank;
    const rank = this.nextRank++;
    this.fifoRanks.set(ref, { phase: phaseKey, rank });
    return rank;
  }

  step(
    bays: Bay[],
    visits: ServiceVisit[],
    dt: number,
    m?: Moves,
    context?: TrafficContext,
  ) {
    const net = context?.net;

    // Fallback path for legacy isolated tests without a live route network.
    if (!net) {
      this.waiting.clear();
      for (const c of [...bays, ...visits])
        if (legacyCorridor(c, m) && !this.queue.includes(c)) this.queue.push(c);
      this.queue = this.queue.filter((c) => legacyCorridor(c, m));

      let used = 0;
      for (const c of this.queue) {
        const mask = legacyCorridor(c, m);
        if (used & mask) this.waiting.add(c);
        used |= mask;
      }
      return;
    }

    const stepDt = Math.max(0.001, Math.min(0.25, dt || 0.016));
    const actors: Actor[] = [];
    const activeRefs = new Set<TrafficActorRef>();
    const sample = { x: 0, z: 0, yaw: 0, distance: 0 };

    const pushActor = (params: {
      ref: TrafficActorRef;
      curve: CurveLike;
      progress: number;
      model: string;
      mode: MotionMode;
      phaseKey: string;
      tier: number;
      isTruck?: boolean;
      isStationary?: boolean;
      siteKey?: string;
      initialSpeed?: number;
    }) => {
      const {
        ref,
        curve,
        progress,
        model,
        mode,
        phaseKey,
        tier,
        isTruck = false,
        isStationary = false,
        siteKey = "",
        initialSpeed,
      } = params;
      const clampedP = Math.max(0, Math.min(1, progress));
      const compiled = compileRoute(curve);
      const prof = getVehicleProfile(model);
      sampleSpeedProfile(curve, clampedP, model, mode, sample, initialSpeed);
      const rank = this.rankFor(ref, phaseKey);
      const stall = this.stallTimers.get(ref) ?? 0;
      const stallBoost =
        !isStationary && stall > 6 ? Math.min(120, (stall - 6) * 24) : 0;
      const gateKey =
        compiled.gateS >= 0 && mode !== "transfer"
          ? (compiled.side >= 0 ? "E:" : "W:") +
            (mode === "arrival" ? "in" : "out")
          : "";
      const priority = tier + clampedP * 80 + stallBoost - rank * 1e-4;

      activeRefs.add(ref);
      actors.push({
        ref,
        isTruck,
        isStationary,
        siteKey,
        x: sample.x,
        z: sample.z,
        fx: Math.sin(sample.yaw),
        fz: Math.cos(sample.yaw),
        dist: sample.distance,
        length: compiled.length,
        progress: clampedP,
        gateKey,
        gateS: compiled.gateS,
        side: compiled.side,
        mode,
        halfLength: prof.halfLength,
        halfWidth: prof.halfWidth,
        followGap: prof.followGap,
        priority,
        fifoRank: rank,
      });
    };

    // 1. Pump lanes (skip bay while physical vehicle ownership is with Operations.parked)
    for (const b of bays) {
      if (b.parking) continue;
      if (b.phase !== "arrival" && b.phase !== "exit") continue;
      const curve = b.journey?.route ?? net.lanes[b.index]?.[b.phase];
      if (!curve) continue;
      const progress =
        b.journey && Math.abs(b.journey.progress - b.progress) < 1e-4
          ? b.journey.progress
          : b.progress;
      pushActor({
        ref: b,
        curve,
        progress,
        model: modelForCustomer(b),
        mode: b.phase,
        phaseKey: "bay:" + b.txId + ":" + b.phase,
        tier: b.phase === "exit" ? 300 : 150,
        siteKey: "lane:" + b.index,
        initialSpeed: b.journey?.initialSpeed,
      });
    }

    // 2. Drive-in commercial services (carWash, tireService, evCharger)
    for (const v of visits) {
      if (v.walking) continue;
      if (v.phase !== "arrival" && v.phase !== "exit") continue;
      const curve = v.journey?.route ?? net.shops[v.id]?.[v.phase];
      if (!curve) continue;
      const progress =
        v.journey && Math.abs(v.journey.progress - v.progress) < 1e-4
          ? v.journey.progress
          : v.progress;
      pushActor({
        ref: v,
        curve,
        progress,
        model: modelForCustomer(v),
        mode: v.phase,
        phaseKey: "svc:" + v.txId + ":" + v.phase,
        tier: v.phase === "exit" ? 300 : 150,
        siteKey: "shop:" + v.id,
        initialSpeed: v.journey?.initialSpeed,
      });
    }

    // 3. Extra road facilities (airWater, fuelSilo, driverRest, detailGarage, motel, diner)
    if (context.extraVisits) {
      for (const v of context.extraVisits) {
        const pair = net.extra[v.siteId];
        if (!pair) continue;
        if (v.phase === "arrival" || v.phase === "exit") {
          const curve = v.journey?.route ?? pair[v.phase];
          if (!curve) continue;
          const progress = v.journey ? v.journey.progress : 0;
          pushActor({
            ref: v,
            curve,
            progress,
            model: v.model,
            mode: v.phase,
            phaseKey: "extra:" + v.id + ":" + v.phase,
            tier: v.phase === "exit" ? 300 : 150,
            siteKey: "extra:" + v.siteId,
            initialSpeed: v.journey?.initialSpeed,
          });
        } else if (v.phase === "service" || v.phase === "queued") {
          // Stationary vehicle at service pad ensures trailing customers queue physically behind it.
          pushActor({
            ref: v,
            curve: pair.arrival,
            progress: 1,
            model: v.model,
            mode: "arrival",
            phaseKey: "extra:" + v.id + ":pad",
            tier: 700,
            isStationary: true,
            siteKey: "extra:" + v.siteId,
          });
        }
      }
    }

    // 4. Parking lot transfer & exit vehicles
    if (context.parked) {
      for (const p of context.parked) {
        if (p.stage !== "transfer" && p.stage !== "exit") continue;
        const pair = net.parking(p);
        const mode: MotionMode = p.stage === "transfer" ? "transfer" : "exit";
        const curve =
          p.journey?.route ?? (p.stage === "transfer" ? pair.arrival : pair.exit);
        if (!curve) continue;
        const progress = p.journey ? p.journey.progress : 0;
        pushActor({
          ref: p,
          curve,
          progress,
          model: p.model,
          mode,
          phaseKey: "park:" + p.id + ":" + p.stage,
          tier: p.stage === "exit" ? 310 : 250,
          siteKey: "park:" + p.slot,
          initialSpeed: p.journey?.initialSpeed,
        });
      }
    }

    // 5. Delivery fleet trucks (fuel tanker & supply truck)
    const fleet = context.fleet;
    if (fleet) {
      const trucks: Array<{
        key: "fuel" | "supply";
        active: boolean;
        sec: number;
        arr: number;
        unload: number;
        ex: number;
        model: string;
        txId: string;
        journey?: {
          route: CurveLike | null;
          progress: number;
          phase: string;
          initialSpeed?: number;
        };
      }> = [
        {
          key: "fuel",
          active: Boolean(fleet.fuel) && fleet.fuelTime >= 0,
          sec: fleet.fuelTime,
          arr: fleet.fuelArrival,
          unload: fleet.unloadDuration,
          ex: fleet.fuelExit,
          model: "tanker",
          txId: fleet.fuelTxId,
          journey: fleet.fuelJourney,
        },
        {
          key: "supply",
          active: Boolean(fleet.supply) && fleet.supplyTime >= 0,
          sec: fleet.supplyTime,
          arr: fleet.supplyArrival,
          unload: fleet.unloadDuration,
          ex: fleet.supplyExit,
          model: "supply_truck",
          txId: fleet.supplyTxId,
          journey: fleet.supplyJourney,
        },
      ];
      for (const tr of trucks) {
        if (!tr.active) continue;
        const pair = net.depot[tr.key];
        const unloadEnd = tr.arr + tr.unload;
        const unloading = tr.sec >= tr.arr && tr.sec < unloadEnd;
        const exiting = tr.sec >= unloadEnd;
        const mode: MotionMode = exiting ? "exit" : "arrival";
        const curve =
          tr.journey?.route ?? (exiting ? pair.exit : pair.arrival);
        const timeProgress = exiting
          ? Math.min(1, Math.max(0, (tr.sec - unloadEnd) / Math.max(0.25, tr.ex)))
          : Math.min(1, Math.max(0, tr.sec / Math.max(0.25, tr.arr)));
        const progress = unloading
          ? 1
          : tr.journey && Math.abs(tr.journey.progress - timeProgress) < 1e-4
            ? tr.journey.progress
            : timeProgress;
        pushActor({
          ref: tr.key,
          curve,
          progress,
          model: tr.model,
          mode,
          phaseKey: "depot:" + tr.txId + ":" + (unloading ? "unload" : mode),
          tier: unloading ? 700 : 500,
          isTruck: true,
          isStationary: unloading,
          siteKey: "depot:" + tr.key,
          initialSpeed: unloading ? undefined : tr.journey?.initialSpeed,
        });
      }
    }

    // Prune stale Weak-like maps for vehicles no longer active
    for (const ref of this.factors.keys()) {
      if (!activeRefs.has(ref)) this.factors.delete(ref);
    }
    for (const ref of this.fifoRanks.keys()) {
      if (!activeRefs.has(ref)) this.fifoRanks.delete(ref);
    }
    for (const ref of this.stallTimers.keys()) {
      if (!activeRefs.has(ref)) this.stallTimers.delete(ref);
    }

    // 6. Off-camera spawn clearance with strict FIFO fairness (prevents smaller cars cutting ahead of trucks).
    this.waiting.clear();
    const unspawnedBySide = new Map<number, Actor[]>();
    for (const a of actors) {
      if (a.isStationary || a.isTruck) continue;
      if (a.mode === "arrival" && a.progress <= 0.001) {
        const list = unspawnedBySide.get(a.side) ?? [];
        list.push(a);
        unspawnedBySide.set(a.side, list);
      }
    }
    for (const [, list] of unspawnedBySide) {
      list.sort((a, b) => a.fifoRank - b.fifoRank);
      const head = list[0];
      let headBlocked = false;
      for (const b of actors) {
        if (b === head) continue;
        if (b.mode === "arrival" && b.progress <= 0.001 && !b.isTruck) continue;
        const d = Math.hypot(b.x - head.x, b.z - head.z);
        const minClear = head.halfLength + b.halfLength + head.followGap + 1.6;
        if (d < minClear) {
          headBlocked = true;
          break;
        }
      }
      for (let i = 0; i < list.length; i++) {
        const a = list[i];
        if (i === 0 && !headBlocked) continue;
        this.waiting.add(a.ref);
        this.factors.set(a.ref, 0);
      }
    }

    this.roadUsers = actors.filter(a => !this.waiting.has(a.ref));

    // 7. Physical gate conflict-zone reservation (rear-axle clearance for merging approaches).
    const gateCandidates = new Map<string, Actor[]>();
    for (const a of actors) {
      if (a.isStationary || !a.gateKey || this.waiting.has(a.ref)) continue;
      const enterWindow = a.gateS - (a.halfLength + 7);
      const rearCleared = a.gateS + a.halfLength + 1.4;
      if (a.dist >= enterWindow && a.dist <= rearCleared) {
        const list = gateCandidates.get(a.gateKey) ?? [];
        list.push(a);
        gateCandidates.set(a.gateKey, list);
      }
    }
    const activeGateHolders = new Map<string, Actor>();
    for (const [gateKey, list] of gateCandidates) {
      const prevHolderRef = this.gateHolders.get(gateKey);
      let holder = list.find(
        (a) =>
          a.ref === prevHolderRef &&
          a.dist >= a.gateS - (a.halfLength + 1.6) &&
          a.dist <= a.gateS + a.halfLength + 1.4,
      );
      if (!holder) {
        const inside = list.filter(
          (a) => a.dist >= a.gateS - (a.halfLength + 1.2),
        );
        const pool = inside.length ? inside : list;
        pool.sort((a, b) => {
          const distDiff = (a.gateS - a.dist) - (b.gateS - b.dist);
          if (Math.abs(distDiff) > 0.01) return distDiff;
          return b.priority - a.priority;
        });
        holder = pool[0];
      }
      if (holder) {
        activeGateHolders.set(gateKey, holder);
        this.gateHolders.set(gateKey, holder.ref);
      }
    }
    for (const gateKey of this.gateHolders.keys()) {
      if (!activeGateHolders.has(gateKey)) this.gateHolders.delete(gateKey);
    }

    // 8. Compute smooth speedFactor per moving vehicle from gate reservation + physical spacing + crossings.
    for (const a of actors) {
      if (a.isStationary || this.waiting.has(a.ref)) continue;

      let target = 1;
      let blockedByStationarySameSite = false;

      // 8a. Physical gate hold line for merging approaches (same-lane convoy relies on physical following distance).
      if (a.gateKey) {
        const holder = activeGateHolders.get(a.gateKey);
        if (holder && holder !== a) {
          const headingDot = a.fx * holder.fx + a.fz * holder.fz;
          const isMerging = a.mode === "exit" || headingDot < 0.85;
          if (isMerging && (this.stallTimers.get(holder.ref) ?? 0) < 3) {
            const holdLine = a.gateS - (a.halfLength + 1.4);
            if (a.dist < holdLine + 0.4) {
              const gap = holdLine - a.dist;
              if (gap <= 0.3) {
                target = 0;
              } else if (gap < 4.2) {
                const gateFactor = (gap - 0.3) / 3.9;
                if (gateFactor < target) target = gateFactor;
              }
            }
          }
        }
      }

      // 8b. Physical following distance & crossing priority against all other spawned actors.
      for (const b of actors) {
        if (b === a) continue;
        if (this.waiting.has(b.ref)) continue;

        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const forward = dx * a.fx + dz * a.fz;
        // A car alongside the rear axle cannot be a leader. A negative
        // tolerance here creates a circular wait at 45-degree merges.
        if (forward < 0) continue;
        // If two actors are nearly coincident, strict priority lets the higher-priority one pull away.
        if (forward < 0.001 && b.priority <= a.priority) continue;

        const lateral = Math.abs(dx * a.fz - dz * a.fx);
        const headingDot = a.fx * b.fx + a.fz * b.fz;

        if (b.isStationary) {
          const sameSite = Boolean(a.siteKey && a.siteKey === b.siteKey);
          const tightWidth = a.halfWidth + b.halfWidth + 0.15;
          if (lateral > tightWidth) continue;
          const stopDist = a.halfLength + b.halfLength + a.followGap * 0.75;
          const slowDist = stopDist + 4.2;
          if (forward <= stopDist) {
            target = 0;
            if (sameSite) blockedByStationarySameSite = true;
            break;
          }
          if (forward < slowDist) {
            const ratio = (forward - stopDist) / (slowDist - stopDist);
            if (ratio < target) target = ratio;
          }
          continue;
        }

        const sameDirection = headingDot > 0.65;
        const opposing = headingDot < -0.65;
        // Diverging diagonals can put each car just ahead in the other's
        // frame. Yield by priority if both have stopped at the fork.
        if (sameDirection && headingDot < .98 && b.priority < a.priority &&
            (this.stallTimers.get(a.ref) ?? 0) > 2 &&
            (this.stallTimers.get(b.ref) ?? 0) > 1 &&
            dx*b.fx + dz*b.fz < 0) continue;

        // Station yard aisles visually allow two-way passing along the BFS centerline:
        // opposing vehicles slow gently when passing closely instead of deadlocking head-on.
        if (opposing) {
          if (lateral <= a.halfWidth + b.halfWidth + 0.35 && forward < a.halfLength + b.halfLength + 4.0) {
            target = Math.min(target, 0.58);
          }
          continue;
        }

        // For crossing/merging paths, strict total-order priority prevents mutual deadlock.
        // If a transitive deadlock occurs (e.g. a->b same-direction, b->c crossing, c->a crossing),
        // the longer-stalled higher-priority actor clears the junction cautiously.
        if (!sameDirection) {
          const leader = a.gateKey && a.gateKey === b.gateKey
            ? activeGateHolders.get(a.gateKey) : undefined;
          if (leader === a || (leader !== b && b.priority <= a.priority)) continue;
          const aStall = this.stallTimers.get(a.ref) ?? 0;
          const bStall = this.stallTimers.get(b.ref) ?? 0;
          if (aStall > 4.0 && bStall > 2.0) continue;
        }

        const projectedBHalfLen =
          Math.abs(headingDot) * b.halfLength +
          Math.sqrt(Math.max(0, 1 - headingDot * headingDot)) * b.halfWidth;
        const corridorWidth =
          a.halfWidth + b.halfWidth + (sameDirection ? 0.5 : 0.75);
        if (lateral > corridorWidth) continue;

        const stopDist = a.halfLength + projectedBHalfLen + a.followGap;
        const slowDist = stopDist + 4.2;
        if (forward <= stopDist) {
          target = 0;
          break;
        }
        if (forward < slowDist) {
          const ratio = (forward - stopDist) / (slowDist - stopDist);
          if (ratio < target) target = ratio;
        }
      }

      for (let i = 0; i < this.crossings.length; i += 2) {
        const dx = this.crossings[i] - a.x, dz = this.crossings[i+1] - a.z;
        const gap = dx * a.fx + dz * a.fz - a.halfLength;
        if (gap > -0.3 && gap < 3.5 && Math.abs(dx*a.fz - dz*a.fx) < a.halfWidth + 0.32)
          target = Math.min(target, Math.max(0, (gap - 1) / 2.5));
      }
      const prev = this.factors.get(a.ref) ?? 1;
      // Asymmetric damping: responsive braking, smooth acceleration — prevents 0->1 jumps & oscillation.
      const rate = target < prev ? 3.8 : 1.6;
      const maxStep = rate * stepDt;
      const next =
        Math.abs(target - prev) <= maxStep
          ? target
          : prev + Math.sign(target - prev) * maxStep;
      const clampedNext = Math.max(0, Math.min(1, next));
      this.factors.set(a.ref, clampedNext);

      const prevStall = this.stallTimers.get(a.ref) ?? 0;
      if (clampedNext < 0.08 && !blockedByStationarySameSite) {
        this.stallTimers.set(a.ref, prevStall + stepDt);
      } else {
        this.stallTimers.set(a.ref, Math.max(0, prevStall - stepDt * 2));
      }
    }
    this.crossings.length = 0;
    for (let i = 0; i < 2; i++) this.serviceCrossings[i] = Math.max(0, this.serviceCrossings[i] - stepDt);
  }
}
