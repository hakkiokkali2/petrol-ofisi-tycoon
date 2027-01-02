import { policies } from "../../core/stationPolicy";
import type { RuntimeGameState, StaffId } from "../../core/types";
import type { Bay } from "./bay";
import { roadConflict } from "./ambientTraffic.js";
import type { Operations } from "./operations";
import type { ServiceVisit } from "./services";
import type { DeliveryFleet } from "./delivery";
import { LANES } from "./sites";
import { getVehicleProfile, normalizeAngle } from "./motion.js";
import { transform } from "./layout";
import { DEPOT_LOGISTICS_ANCHORS } from "./models/depot.js";

const DEPOT_ORIGIN_X = 17;
const DEPOT_ORIGIN_Z = -26;

export function connection(index: number, model?: string) {
  const { x, z, stop, direction } = LANES[index],
    side = Math.sign(stop - x);
  const halfW = model ? getVehicleProfile(model).halfWidth : 0.99;
  // Place fuel cap flush with the vehicle's outer body flank so the hose never penetrates any vehicle class.
  const bodyOffset = Math.min(1.18, Math.max(0.54, halfW - 0.04));
  return {
    x: x + side * 0.73,
    z: z - direction * 0.76,
    capX: stop - side * bodyOffset,
    pumpX: x + side * 0.55,
    pumpZ: z,
    side,
  };
}

export function bayArrivalEta(b: Bay): number {
  if (b.phase === "fill") return 0;
  if (b.phase !== "arrival") return Infinity;
  if (b.journey) {
    const rem = Math.max(0, b.journey.duration - b.journey.elapsed);
    const tf = Math.max(0.25, b.journey.trafficFactor);
    return rem / tf;
  }
  const fallbackDur = b.heavy ? 8.2 : 5 + (b.index % 2) * 0.5;
  return Math.max(0, (1 - b.progress) * fallbackDur);
}

export function bayRemainingDistance(b: Bay): number {
  if (b.phase === "fill") return 0;
  if (b.phase !== "arrival") return Infinity;
  if (b.journey?.route) {
    return Math.max(0, b.journey.route.getLength() - b.journey.distance);
  }
  return Math.max(0, (1 - b.progress) * 40);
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

  const attendants: Duty[] = [];
  const claimedLanes = new Set<number>();

  for (const m of s.staffRoster) {
    if (m.role === "ledSign") continue;
    const slot = slots.get(m.role) ?? 0;
    if (slot >= s.staff[m.role]) continue;
    slots.set(m.role, slot + 1);
    const job: Duty = { id: m.id, role: m.role, level: m.level, slot };
    if (m.role === "attendant") {
      const island = slot % Math.max(1, s.upgrades.pumps);
      job.island = island;
      const pair = bays.filter(
        (b) => !b.heavy && b.pump === island && !claimedLanes.has(b.index),
      );
      // Prefer active fill, then imminent arrival (ETA <= 3.2s or distance <= 12m), then any arrival on own island.
      const fillBay = pair.find((b) => b.phase === "fill");
      const imminent = pair
        .filter((b) => b.phase === "arrival")
        .sort((a, b) => bayArrivalEta(a) - bayArrivalEta(b))[0];
      const chosen = fillBay ?? imminent;
      if (chosen) {
        job.lane = chosen.index;
        claimedLanes.add(chosen.index);
        chosen.assisted = chosen.phase === "fill";
      }
      attendants.push(job);
    }
    jobs.push(job);
  }

  // Pass 2: idle attendants whose home island has no active/imminent car temporarily assist nearby unlocked faces.
  const moves = s.layout3d?.current.moves ?? {};
  // During rushes idle attendants can favor the least advanced fill.
  const rush = policies.get(s)?.rush && bays.filter(b=>b.enabled(s) && b.phase!=="idle").length >=
    bays.filter(b=>b.enabled(s)).length * 0.75;
  for (const job of attendants) {
    if (job.lane !== undefined) continue;
    const homeIsland = job.island ?? 0;
    const homePos = transform(moves, "pump" + homeIsland, LANES[homeIsland].x, LANES[homeIsland].z);
    const candidates = bays
      .filter(
        (b) =>
          !b.heavy &&
          !b.broken &&
          b.enabled(s) &&
          !claimedLanes.has(b.index) &&
          (b.phase === "fill" ||
            (b.phase === "arrival" && bayArrivalEta(b) <= 3.0)),
      )
      .sort((a, b) => {
        if (a.phase === "fill" && b.phase !== "fill") return -1;
        if (b.phase === "fill" && a.phase !== "fill") return 1;
        if (rush && a.phase === "fill" && b.phase === "fill" && a.progress !== b.progress)
          return a.progress - b.progress;
        const pa = transform(moves, "pump" + a.pump, LANES[a.pump].x, LANES[a.pump].z);
        const pb = transform(moves, "pump" + b.pump, LANES[b.pump].x, LANES[b.pump].z);
        const da = Math.hypot(pa[0] - homePos[0], pa[1] - homePos[1]);
        const db = Math.hypot(pb[0] - homePos[0], pb[1] - homePos[1]);
        return da - db;
      });
    const help = candidates[0];
    if (help) {
      job.island = help.pump;
      job.lane = help.index;
      claimedLanes.add(help.index);
      help.assisted = help.phase === "fill";
    }
  }

  return jobs;
}

// ============================================================================
// Simulation-side Staff Task State Machine (Paket 6A)
// ============================================================================

export type StaffPhase =
  | "idle"
  | "selectTask"
  | "walking"
  | "prepare"
  | "working"
  | "finish"
  | "returning";

export type StaffTool =
  | "none"
  | "nozzle"
  | "cloth"
  | "wrench"
  | "tray"
  | "box"
  | "clipboard"
  | "sponge"
  | "scanner";

export interface StaffWaypoint {
  x: number;
  z: number;
  yaw: number;
}

export interface WorkerTaskState {
  workerId: string;
  role: StaffId;
  level: number;
  slot: number;
  home: string;
  task: string;
  phase: StaffPhase;
  targetId: string;
  lane?: number;
  waypointIndex: number;
  waypoints: StaffWaypoint[];
  worldSpace: boolean;
  x: number;
  z: number;
  yaw: number;
  stepDist: number;
  elapsed: number;
  duration: number;
  progress: number;
  facing: number;
  tool: StaffTool;
  priority: number;
  layoutRevision: number;
  phaseOffset: number;
  crouch: number;
  lean: number;
  workIntensity: number;
  hoseAttach: number;
  moving: boolean;
}

export interface TaskPlanSpec {
  task: string;
  targetId: string;
  lane?: number;
  x: number;
  z: number;
  facing: number;
  tool: StaffTool;
  priority: number;
  duration: number;
  workPhase: "idle" | "prepare" | "working" | "finish";
  crouch?: number;
  lean?: number;
  workIntensity?: number;
}

function hashPhaseOffset(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 6283) / 1000;
}

function homeParcelFor(job: Duty, s: RuntimeGameState): string {
  switch (job.role) {
    case "attendant":
      return "pump" + (job.island ?? job.slot % Math.max(1, s.upgrades.pumps));
    case "cashier":
      return "market";
    case "barista":
      return s.facilities.highwayCafe ? "highwayCafe" : "market";
    case "technician":
      return s.facilities.tireService ? "tireService" : "office";
    case "detailer":
      return s.rearLandUnlocked &&
        s.rearFacilities.detailGarage &&
        (job.slot > 0 || !s.facilities.carWash)
        ? "detailGarage"
        : s.facilities.carWash
          ? "carWash"
          : "office";
    case "valet":
      return s.upgrades.parkingLot ? "parkingLot" : "office";
    case "warehouseClerk":
      return "depot";
    case "security":
      return "market";
    case "manager":
    default:
      return "office";
  }
}

export function computeTaskPlan(
  job: Duty,
  op: Operations,
  visits: ServiceVisit[],
  fleet: DeliveryFleet | undefined,
  phaseOffset: number,
  idleCycleIndex: number,
  current?: WorkerTaskState,
): TaskPlanSpec {
  const s = op.state;
  const i = job.slot;
  const shopVisit = (id: string) => visits.find(v => v.id === id && v.phase === "service") ?? visits.find(v => v.id === id && v.phase !== "idle");

  switch (job.role) {
    case "attendant": {
      const homeIsland = job.island ?? i % Math.max(1, s.upgrades.pumps);
      const targetId = "pump" + homeIsland;
      const p = LANES[homeIsland];
      if (job.lane !== undefined) {
        const b = op.bays[job.lane];
        const q = connection(job.lane, b.vehicleModel);
        const faceYaw = (q.side * Math.PI) / 2;
        if (b.phase === "fill") {
          const finishing = b.progress >= 0.88;
          return {
            task: "fuel_service",
            targetId: "pump" + b.pump,
            lane: b.index,
            x: q.x,
            z: q.z,
            facing: faceYaw,
            tool: "nozzle",
            priority: 100,
            duration: 1,
            workPhase: finishing ? "finish" : "working",
            lean: finishing ? 0.08 : 0.24,
            workIntensity: finishing ? 0.45 : 1.0,
          };
        }
        if (b.phase === "arrival") {
          const eta = bayArrivalEta(b);
          const remDist = bayRemainingDistance(b);
          if (eta <= 3.0 || remDist <= 12) {
            return {
              task: "fuel_prepare",
              targetId: "pump" + b.pump,
              lane: b.index,
              x: q.x,
              z: q.z,
              facing: faceYaw,
              tool: "nozzle",
              priority: 85,
              duration: 2.5,
              workPhase: "prepare",
              lean: 0.1,
              workIntensity: 0.45,
            };
          }
        }
      }
      // Calm, purposeful island maintenance cycle when idle (no frantic wandering).
      const row = Math.floor(i / Math.max(1, s.upgrades.pumps));
      if (row >= 2) {
        return {
          task: "standby",
          targetId: "market",
          x: 21.8,
          z: 3 + i * 0.75,
          facing: -Math.PI / 2,
          tool: "clipboard",
          priority: 10,
          duration: 6,
          workPhase: "idle",
          workIntensity: 0.15,
        };
      }
      const mode = idleCycleIndex % 3;
      const sideSign = row ? -1 : 1;
      if (mode === 1) {
        // Screen / dispenser readout check at island front face
        return {
          task: "screen_check",
          targetId,
          x: p.x + sideSign * 0.65 * p.direction,
          z: p.z + 0.78 * p.direction,
          facing: p.direction > 0 ? Math.PI : 0,
          tool: "clipboard",
          priority: 20,
          duration: 4.5,
          workPhase: "working",
          lean: 0.08,
          workIntensity: 0.42,
        };
      }
      if (mode === 2) {
        // Wipe dispenser cabinet cleanly
        return {
          task: "island_wipe",
          targetId,
          x: p.x - sideSign * 0.72 * p.direction,
          z: p.z + 0.15 * p.direction,
          facing: sideSign * p.direction * (Math.PI / 2),
          tool: "cloth",
          priority: 20,
          duration: 4.0,
          workPhase: "working",
          lean: 0.14,
          workIntensity: 0.7,
        };
      }
      return {
        task: "island_ready",
        targetId,
        x: p.x + sideSign * 0.58 * p.direction,
        z: p.z + 1.82 * p.direction,
        facing: p.direction > 0 ? Math.PI : 0,
        tool: "none",
        priority: 10,
        duration: 5.5,
        workPhase: "idle",
        workIntensity: 0.1,
      };
    }

    case "cashier": {
      if (!s.facilities.market) {
        return {
          task: "desk_standby",
          targetId: "office",
          x: -31 + i * 0.8,
          z: 5.5,
          facing: 0,
          tool: "clipboard",
          priority: 10,
          duration: 6,
          workPhase: "idle",
        };
      }
      const mVisit = shopVisit("market");
      const parkShopper = op.parked.some(
        (p) => p.destination === "market" && (p.stage === "shopping" || p.stage === "walkOut"),
      );
      if (mVisit?.phase === "service" || parkShopper) {
        return {
          task: "cashier_serve",
          targetId: "market",
          x: 29.0 - i * 0.85,
          z: -8.35,
          facing: 0.65,
          tool: "scanner",
          priority: 90,
          duration: 3.0,
          workPhase: "working",
          lean: 0.12,
          workIntensity: 0.9,
        };
      }
      const mode = idleCycleIndex % 3;
      if (mode === 1) {
        // Restock market entrance shelf / display
        return {
          task: "shelf_restock",
          targetId: "market",
          x: 26.8 + (i % 2) * 1.1,
          z: -8.2,
          facing: Math.PI,
          tool: "box",
          priority: 25,
          duration: 4.8,
          workPhase: "working",
          lean: 0.16,
          workIntensity: 0.65,
        };
      }
      if (mode === 2) {
        // Greet near door & check display
        return {
          task: "door_greet",
          targetId: "market",
          x: 31.2 - i * 0.7,
          z: -8.1,
          facing: 0,
          tool: "none",
          priority: 20,
          duration: 4.2,
          workPhase: "idle",
          workIntensity: 0.25,
        };
      }
      return {
        task: "cashier_counter",
        targetId: "market",
        x: 29.0 - i * 0.85,
        z: -8.45,
        facing: 0,
        tool: "none",
        priority: 15,
        duration: 5.0,
        workPhase: "idle",
      };
    }

    case "barista": {
      const hasCafe = s.facilities.highwayCafe > 0;
      const targetId = hasCafe ? "highwayCafe" : "market";
      if (!hasCafe && !s.facilities.market) {
        return {
          task: "desk_standby",
          targetId: "office",
          x: -29 + i * 0.8,
          z: 5.5,
          facing: 0,
          tool: "none",
          priority: 10,
          duration: 6,
          workPhase: "idle",
        };
      }
      const cVisit = shopVisit(targetId);
      const parkCafe = op.parked.some(
        (p) => p.destination === targetId && (p.stage === "shopping" || p.stage === "walkOut"),
      );
      if (cVisit?.phase === "service" || parkCafe) {
        const serveStep = Math.floor((op.time + phaseOffset) * 0.6) % 2;
        if (hasCafe) {
          return serveStep === 0
            ? {
                task: "barista_brew",
                targetId: "highwayCafe",
                x: 30.3,
                z: 2.4 - i * 0.72,
                facing: Math.PI / 2,
                tool: "tray",
                priority: 90,
                duration: 2.4,
                workPhase: "working",
                lean: 0.14,
                workIntensity: 0.85,
              }
            : {
                task: "barista_serve",
                targetId: "highwayCafe",
                x: 29.8,
                z: 1.8 - i * 0.72,
                facing: -Math.PI / 2,
                tool: "tray",
                priority: 90,
                duration: 2.4,
                workPhase: "working",
                lean: 0.1,
                workIntensity: 0.75,
              };
        }
        return {
          task: "barista_serve",
          targetId: "market",
          x: 31 + i * 0.8,
          z: -8.1,
          facing: -0.9,
          tool: "tray",
          priority: 85,
          duration: 3.0,
          workPhase: "working",
          workIntensity: 0.8,
        };
      }
      if (hasCafe) {
        const mode = idleCycleIndex % 2;
        return mode === 0
          ? {
              task: "counter_wipe",
              targetId: "highwayCafe",
              x: 30.1,
              z: 2.1 - i * 0.72,
              facing: -Math.PI / 2,
              tool: "cloth",
              priority: 20,
              duration: 4.5,
              workPhase: "working",
              lean: 0.15,
              workIntensity: 0.6,
            }
          : {
              task: "barista_ready",
              targetId: "highwayCafe",
              x: 30.1,
              z: 3.2 - i * 0.72,
              facing: -Math.PI / 2,
              tool: "none",
              priority: 15,
              duration: 5.0,
              workPhase: "idle",
            };
      }
      return {
        task: "barista_ready",
        targetId: "market",
        x: 31 + i * 0.8,
        z: -8.1,
        facing: -1.1,
        tool: "cloth",
        priority: 15,
        duration: 5.0,
        workPhase: "idle",
      };
    }

    case "technician": {
      // Priority 1: Broken pump repair (slot 0 leads, extra techs help if idle)
      if (op.broken >= 0 && i === 0) {
        const p = LANES[op.broken];
        return {
          task: "tech_repair",
          targetId: "pump" + op.broken,
          x: p.x - 0.68,
          z: p.z + 1.08,
          facing: Math.PI,
          tool: "wrench",
          priority: 100,
          duration: 3.5,
          workPhase: "working",
          crouch: 0.45,
          lean: 0.25,
          workIntensity: 1.0,
        };
      }
      // Priority 2: Ground spill cleanup
      if (op.spill && i === 0) {
        return {
          task: "tech_spill",
          targetId: "pump0",
          x: 13.5,
          z: 2.0,
          facing: 0,
          tool: "sponge",
          priority: 95,
          duration: 3.5,
          workPhase: "working",
          crouch: 0.75,
          lean: 0.22,
          workIntensity: 0.95,
        };
      }
      // Priority 3: Active tire service visit (crouching beside lifted tire with wrench!)
      const tireVisit = shopVisit("tireService");
      if (
        s.facilities.tireService > 0 &&
        tireVisit &&
        (tireVisit.phase === "service" ||
          (tireVisit.phase === "arrival" && tireVisit.progress > 0.75))
      ) {
        const sideSign = i % 2 === 0 ? -1 : 1;
        return {
          task: "tech_tire",
          targetId: "tireService",
          x: -19 + sideSign * 1.48,
          z: -20 + (i % 2 === 0 ? 0.82 : -0.82),
          facing: sideSign < 0 ? Math.PI / 2 : -Math.PI / 2,
          tool: "wrench",
          priority: 75,
          duration: 4.0,
          workPhase: tireVisit.phase === "service" ? "working" : "prepare",
          crouch: tireVisit.phase === "service" ? 0.82 : 0.2,
          lean: 0.2,
          workIntensity: tireVisit.phase === "service" ? 1.0 : 0.4,
        };
      }
      // Idle: equipment check at tire workshop or office utility side
      const mode = idleCycleIndex % 2;
      if (s.facilities.tireService > 0 && mode === 0) {
        return {
          task: "tech_inspect",
          targetId: "tireService",
          x: -19 - 1.55,
          z: -20 + 2.8 + i * 0.7,
          facing: Math.PI / 2,
          tool: "clipboard",
          priority: 20,
          duration: 5.0,
          workPhase: "working",
          workIntensity: 0.38,
        };
      }
      return {
        task: "tech_standby",
        targetId: "office",
        x: -34.0,
        z: -1.0 + i * 0.82,
        facing: -Math.PI / 2,
        tool: "wrench",
        priority: 15,
        duration: 5.5,
        workPhase: "idle",
      };
    }

    case "detailer": {
      const washVisit = shopVisit("carWash");
      const garageVisit = op.extraVisits.find(
        (v) =>
          v.siteId === "detailGarage" &&
          (v.phase === "service" ||
            v.phase === "queued" ||
            (v.phase === "arrival" && (v.journey?.progress ?? 0) > 0.78)),
      );
      const preferGarage =
        s.rearLandUnlocked &&
        s.rearFacilities.detailGarage > 0 &&
        (Boolean(garageVisit) && (i > 0 || !washVisit || washVisit.phase !== "service"));

      if (preferGarage && garageVisit) {
        const side = i % 2 === 0 ? -1.55 : 1.55;
        return {
          task: "detail_garage",
          targetId: "detailGarage",
          x: -30 + side,
          z: -36.5,
          facing: side < 0 ? Math.PI / 2 : -Math.PI / 2,
          tool: "cloth",
          priority: 85,
          duration: 3.5,
          workPhase: garageVisit.phase === "service" ? "working" : "prepare",
          lean: 0.2,
          workIntensity: garageVisit.phase === "service" ? 0.95 : 0.4,
        };
      }
      if (s.facilities.carWash > 0 && washVisit && washVisit.phase !== "idle") {
        const washZ =
          washVisit.phase === "service"
            ? -18 + Math.sin(washVisit.progress * Math.PI * 2) * 1.4
            : -15.0 - i * 0.75;
        return {
          task: washVisit.phase === "service" ? "detail_wash" : "detail_prep",
          targetId: "carWash",
          x: -12.6,
          z: washZ,
          facing: Math.PI / 2,
          tool: "sponge",
          priority: 80,
          duration: 3.5,
          workPhase:
            washVisit.phase === "service"
              ? "working"
              : washVisit.phase === "exit"
                ? "finish"
                : "prepare",
          lean: washVisit.phase === "service" ? 0.18 : 0.05,
          workIntensity: washVisit.phase === "service" ? 0.9 : 0.45,
        };
      }
      if (s.rearLandUnlocked && s.rearFacilities.detailGarage > 0 && (i > 0 || !s.facilities.carWash)) {
        return {
          task: "garage_ready",
          targetId: "detailGarage",
          x: -32 + i * 0.9,
          z: -38.0,
          facing: Math.PI / 2,
          tool: "cloth",
          priority: 20,
          duration: 5.5,
          workPhase: "idle",
        };
      }
      if (s.facilities.carWash > 0) {
        return {
          task: "wash_ready",
          targetId: "carWash",
          x: -12.6,
          z: -15.0 - i * 0.78,
          facing: Math.PI / 2,
          tool: "sponge",
          priority: 15,
          duration: 5.5,
          workPhase: "idle",
        };
      }
      return {
        task: "desk_standby",
        targetId: "office",
        x: -28 + i * 0.8,
        z: 5.5,
        facing: 0,
        tool: "none",
        priority: 10,
        duration: 6,
        workPhase: "idle",
      };
    }

    case "valet": {
      if (!s.upgrades.parkingLot) {
        return {
          task: "desk_standby",
          targetId: "office",
          x: -27 + i * 0.8,
          z: 5.5,
          facing: 0,
          tool: "none",
          priority: 10,
          duration: 6,
          workPhase: "idle",
        };
      }
      const movingPark = op.parked.find(
        (p) => p.stage === "transfer" || p.stage === "exit",
      );
      if (movingPark) {
        const slotX = 23.4 + movingPark.slot * 2.64;
        return {
          task: movingPark.stage === "transfer" ? "valet_greet" : "valet_guide_exit",
          targetId: "parkingLot",
          x: slotX - 1.35,
          z: movingPark.stage === "transfer" ? 11.4 : 20.2,
          facing: Math.PI / 2,
          tool: "clipboard",
          priority: 85,
          duration: 3.5,
          workPhase: "working",
          workIntensity: 0.78,
        };
      }
      const mode = idleCycleIndex % 3;
      const vx = mode === 0 ? 22.8 + i * 0.9 : mode === 1 ? 28.5 + i * 0.9 : 34.0 + i * 0.7;
      return {
        task: "valet_patrol",
        targetId: "parkingLot",
        x: vx,
        z: mode === 1 ? 11.6 : 12.4,
        facing: 0,
        tool: "clipboard",
        priority: 20,
        duration: 5.5,
        workPhase: mode === 1 ? "working" : "idle",
        workIntensity: mode === 1 ? 0.35 : 0.1,
      };
    }

    case "warehouseClerk": {
      const sup = fleet?.getLogisticsSnapshot().supply;
      const rearX = DEPOT_ORIGIN_X + DEPOT_LOGISTICS_ANCHORS.supplyRearLocal[0];
      const rearZ = DEPOT_ORIGIN_Z + DEPOT_LOGISTICS_ANCHORS.supplyRearLocal[1];
      const dockX = DEPOT_ORIGIN_X + DEPOT_LOGISTICS_ANCHORS.dockStagingLocal[0];
      const dockZ = DEPOT_ORIGIN_Z + DEPOT_LOGISTICS_ANCHORS.dockStagingLocal[1];
      const laneOffset = i * 0.42;

      if (sup && sup.active) {
        if (sup.subPhase === "stop" || sup.subPhase === "open_doors") {
          // Approach rear doors safely behind the parked supply truck without clipping body.
          return {
            task: "clerk_unload",
            targetId: "depot",
            x: rearX + laneOffset,
            z: rearZ + (i % 2 ? 0.3 : 0),
            facing: -Math.PI / 2,
            tool: "none",
            priority: 92,
            duration: 1.6,
            workPhase: "prepare",
            lean: 0.08,
            workIntensity: 0.35,
          };
        }
        if (sup.subPhase === "unload_crates" || sup.subPhase === "final_crate") {
          const isCarryingToDock = current?.task === "clerk_rack";
          const arrivedAtCurrent =
            Boolean(current) &&
            !current!.moving &&
            current!.phase !== "walking" &&
            current!.phase !== "returning";
          const atTruckRear = current?.task === "clerk_unload" && arrivedAtCurrent;
          const finishedPickup = atTruckRear && current!.elapsed >= 0.32;
          const finishedDrop = isCarryingToDock && arrivedAtCurrent && current!.elapsed >= 0.38;

          // Real delivery + task-phase driven crate cycle (zero global-clock op.time jitter):
          // 1) Approach rear doors empty-handed (clerk_unload, walking -> tool: "none")
          // 2) Arrived at rear doors: bend & lift crate (clerk_unload, working -> tool: "box")
          // 3) Carry crate with both hands to dockStagingLocal (clerk_rack, walking -> tool: "box")
          // 4) Arrived at dock: lower & release crate (clerk_rack, finish -> release after 0.38s)
          // 5) If crates remain in unload_crates, return empty-handed to truck rear for next crate.
          let goToDock = false;
          if (isCarryingToDock) {
            goToDock = sup.subPhase === "final_crate" || !finishedDrop || sup.remainingCrates <= 0;
          } else if (sup.subPhase === "final_crate" && (atTruckRear || !current)) {
            goToDock = true;
          } else if (finishedPickup) {
            goToDock = true;
          }

          if (goToDock) {
            const crateReleased = isCarryingToDock && arrivedAtCurrent && current!.elapsed >= 0.36;
            return {
              task: "clerk_rack",
              targetId: "depot",
              x: dockX + (i - 0.5) * 0.44,
              z: dockZ,
              facing: Math.PI,
              tool: crateReleased ? "none" : "box",
              priority: 95,
              duration: 1.6,
              workPhase: "finish",
              crouch: crateReleased ? 0.04 : 0.14,
              lean: crateReleased ? 0.04 : 0.18,
              workIntensity: crateReleased ? 0.25 : 0.72,
            };
          }

          return {
            task: "clerk_unload",
            targetId: "depot",
            x: rearX + laneOffset,
            z: rearZ + (i % 2 ? 0.3 : 0),
            facing: -Math.PI / 2,
            tool: atTruckRear ? "box" : "none",
            priority: 95,
            duration: 1.6,
            workPhase: "working",
            crouch: atTruckRear ? 0.22 : 0.06,
            lean: atTruckRear ? 0.24 : 0.06,
            workIntensity: atTruckRear ? 0.85 : 0.3,
          };
        }
        // close_doors: stand safely clear at dock platform while truck doors close before exit.
        return {
          task: "clerk_dock",
          targetId: "depot",
          x: dockX + (i - 0.5) * 0.44,
          z: dockZ,
          facing: 0,
          tool: "clipboard",
          priority: 85,
          duration: 1.8,
          workPhase: "working",
          lean: 0.04,
          workIntensity: 0.35,
        };
      }

      if (fleet?.supplyPhase === "arrival") {
        // Wait safely clear of the supply truck lane on the dock edge while truck approaches.
        return {
          task: "clerk_dock",
          targetId: "depot",
          x: dockX + (i - 0.5) * 0.5,
          z: dockZ,
          facing: 0,
          tool: "clipboard",
          priority: 80,
          duration: 2.4,
          workPhase: "prepare",
          workIntensity: 0.3,
        };
      }

      const mode = idleCycleIndex % 2;
      return {
        task: mode === 0 ? "clerk_inventory" : "clerk_dock",
        targetId: "depot",
        x: dockX + (mode === 0 ? -0.9 : 0.9) + i * 0.55,
        z: dockZ - (mode === 0 ? 0.12 : 0),
        facing: mode === 0 ? Math.PI : 0,
        tool: "clipboard",
        priority: 20,
        duration: 5.5,
        workPhase: mode === 0 ? "working" : "idle",
        workIntensity: mode === 0 ? 0.35 : 0.1,
      };
    }

    case "security": {
      if (op.thief >= 0 && i === 0) {
        const p = LANES[op.thief];
        return {
          task: "security_chase",
          targetId: "pump" + op.bays[op.thief].pump,
          x: p.x,
          z: p.z + 2.35 * p.direction,
          facing: 0,
          tool: "none",
          priority: 100,
          duration: 2.5,
          workPhase: "working",
          workIntensity: 0.95,
        };
      }
      const mode = idleCycleIndex % 3;
      const sz = mode === 0 ? -5.8 : mode === 1 ? 6.8 : 0.5;
      return {
        task: "security_patrol",
        targetId: "market",
        x: 23.35 + i * 0.72,
        z: sz,
        facing: mode === 1 ? Math.PI : 0,
        tool: "none",
        priority: 25,
        duration: 6.0,
        workPhase: "idle",
        workIntensity: 0.15,
      };
    }

    case "manager":
    default: {
      const mode = idleCycleIndex % 3;
      if (s.activeEvent || mode === 1) {
        return {
          task: "manager_inspect",
          targetId: "office",
          x: -25.0,
          z: 2.8 + i * 0.95,
          facing: Math.PI / 2,
          tool: "clipboard",
          priority: 40,
          duration: 5.5,
          workPhase: "working",
          workIntensity: 0.45,
        };
      }
      if (mode === 2) {
        return {
          task: "manager_terrace",
          targetId: "office",
          x: -27.5 + i * 0.85,
          z: 6.2,
          facing: 0,
          tool: "clipboard",
          priority: 25,
          duration: 5.5,
          workPhase: "idle",
          workIntensity: 0.2,
        };
      }
      return {
        task: "manager_desk",
        targetId: "office",
        x: -32.0 + i * 0.85,
        z: 5.5,
        facing: 0,
        tool: "clipboard",
        priority: 15,
        duration: 6.0,
        workPhase: "idle",
      };
    }
  }
}

export class StaffTaskEngine {
  readonly workers = new Map<string, WorkerTaskState>();
  private replanTimer = 0;
  private lastEventKey = "";

  reset() {
    this.workers.clear();
    this.replanTimer = 0;
    this.lastEventKey = "";
  }

  get(workerId: string) {
    return this.workers.get(workerId);
  }

  list(): WorkerTaskState[] {
    return Array.from(this.workers.values());
  }

  step(
    dt: number,
    jobs: Duty[],
    op: Operations,
    visits: ServiceVisit[],
    fleet?: DeliveryFleet,
    layoutRevision = 0,
  ) {
    const stepDt = Math.max(0, Math.min(0.25, Number.isFinite(dt) ? dt : 0));
    const s = op.state;
    const moves = s.layout3d?.current.moves ?? {};
    const activeIds = new Set(jobs.map((j) => j.id));

    for (const id of this.workers.keys()) {
      if (!activeIds.has(id)) this.workers.delete(id);
    }

    // Event-driven + throttled task replanning (not blindly rebuilt every single frame).
    const supSubPhase = fleet?.getLogisticsSnapshot().supply.subPhase ?? "none";
    const eventKey =
      `${layoutRevision}|${op.broken}|${Number(op.spill)}|${op.thief}|` +
      `${Number(s.supplyTruckActive)}|${fleet?.supplyPhase ?? "idle"}|${supSubPhase}|${op.parked.length}|` +
      op.bays.map((b) => (b.phase === "fill" ? "F" : b.phase === "arrival" ? "A" : "I")).join("") +
      "|" +
      visits.map((v) => v.phase[0]).join("");

    this.replanTimer -= stepDt;
    const shouldReplan =
      eventKey !== this.lastEventKey ||
      this.replanTimer <= 0 ||
      jobs.some((j) => !this.workers.has(j.id));
    if (shouldReplan) {
      this.lastEventKey = eventKey;
      this.replanTimer = 0.35;
    }

    for (const job of jobs) {
      let w = this.workers.get(job.id);
      const isNew = !w;
      const phaseOffset = w?.phaseOffset ?? hashPhaseOffset(job.id);
      const idleCycle = Math.floor((op.time + phaseOffset * 2.1) / 7.5);

      if (!w) {
        const plan = computeTaskPlan(job, op, visits, fleet, phaseOffset, idleCycle);
        w = {
          workerId: job.id,
          role: job.role,
          level: job.level,
          slot: job.slot,
          home: homeParcelFor(job, s),
          task: plan.task,
          phase: plan.workPhase === "idle" ? "idle" : plan.workPhase,
          targetId: plan.targetId,
          lane: plan.lane,
          waypointIndex: 0,
          waypoints: [{ x: plan.x, z: plan.z, yaw: plan.facing }],
          worldSpace: false,
          x: plan.x,
          z: plan.z,
          yaw: plan.facing,
          stepDist: 0,
          elapsed: 0,
          duration: plan.duration,
          progress: 0,
          facing: plan.facing,
          tool: plan.tool,
          priority: plan.priority,
          layoutRevision,
          phaseOffset,
          crouch: plan.crouch ?? 0,
          lean: plan.lean ?? 0,
          workIntensity: plan.workIntensity ?? 0,
          hoseAttach: 0,
          moving: false,
        };
        this.workers.set(job.id, w);
      }

      w.level = job.level;
      w.slot = job.slot;
      w.home = homeParcelFor(job, s);

      // Handle instant layout revision transition without teleporting transiting workers.
      if (w.layoutRevision !== layoutRevision) {
        w.layoutRevision = layoutRevision;
        if (w.worldSpace && w.waypoints.length) {
          const plan = computeTaskPlan(job, op, visits, fleet, phaseOffset, idleCycle, w);
          const [tx, tz, tyaw] = transform(moves, plan.targetId, plan.x, plan.z, plan.facing);
          w.targetId = plan.targetId;
          w.waypoints = [
            { x: tx, z: tz, yaw: tyaw },
            { x: plan.x, z: plan.z, yaw: plan.facing },
          ];
          w.waypointIndex = 0;
        }
      }

      const clerkReadyForLegChange =
        w.role === "warehouseClerk" &&
        !w.moving &&
        w.phase !== "walking" &&
        w.phase !== "returning" &&
        ((w.task === "clerk_unload" && (w.tool === "none" || w.elapsed >= 0.32)) ||
          (w.task === "clerk_rack" && w.elapsed >= 0.36));

      if (!isNew && (shouldReplan || clerkReadyForLegChange)) {
        const plan = computeTaskPlan(job, op, visits, fleet, phaseOffset, idleCycle, w);
        const targetChanged =
          plan.targetId !== w.targetId ||
          plan.task !== w.task ||
          plan.lane !== w.lane;

        if (targetChanged) {
          if (plan.targetId !== w.targetId || w.worldSpace) {
            // Walk smoothly across world space from old building to new building (zero teleport!).
            const [curWX, curWZ, curWYaw] = w.worldSpace
              ? [w.x, w.z, w.yaw]
              : transform(moves, w.targetId, w.x, w.z, w.yaw);
            const [destWX, destWZ, destWYaw] = transform(
              moves,
              plan.targetId,
              plan.x,
              plan.z,
              plan.facing,
            );
            const route = op.staffPath?.(curWX, curWZ, destWX, destWZ);
            if (route?.blocked) continue;
            w.worldSpace = true;
            w.x = curWX;
            w.z = curWZ;
            w.yaw = curWYaw;
            w.targetId = plan.targetId;
            w.waypoints = [
              ...(route?.points.slice(1, -1) ?? []).map(([x,z]) => ({x,z,yaw:destWYaw})),
              { x: destWX, z: destWZ, yaw: destWYaw },
              { x: plan.x, z: plan.z, yaw: plan.facing }, // final local anchor on arrival
            ];
            w.waypointIndex = 0;
          } else {
            // Moving within the same building parcel (e.g. attendant routing around pump island body).
            const nextWaypoints: StaffWaypoint[] = [];
            if (w.role === "attendant" && plan.targetId.startsWith("pump")) {
              const islandIdx = Number(plan.targetId.slice(4)) || 0;
              const site = LANES[islandIdx];
              const frontZ = site.z + 1.82 * site.direction;
              if (
                !w.worldSpace &&
                (plan.x - site.x) * (w.x - site.x) < 0 &&
                Math.abs(w.z - frontZ) > 0.1
              ) {
                nextWaypoints.push(
                  { x: w.x, z: frontZ, yaw: site.direction > 0 ? 0 : Math.PI },
                  { x: plan.x, z: frontZ, yaw: Math.atan2(plan.x - w.x, 0) },
                );
              }
            }
            nextWaypoints.push({ x: plan.x, z: plan.z, yaw: plan.facing });
            w.waypoints = nextWaypoints;
            w.waypointIndex = 0;
          }
          w.task = plan.task;
          w.lane = plan.lane;
          w.facing = plan.facing;
          w.tool = plan.tool;
          w.priority = plan.priority;
          w.duration = plan.duration;
          w.elapsed = 0;
          w.progress = 0;
          w.phase = plan.priority <= 15 ? "returning" : "walking";
        } else {
          // Keep smooth target refinement on same task (e.g. detailer following carWash gantry)
          if (!w.worldSpace && w.waypoints.length) {
            const lastWp = w.waypoints[w.waypoints.length - 1];
            lastWp.x = plan.x;
            lastWp.z = plan.z;
            lastWp.yaw = plan.facing;
          }
          w.facing = plan.facing;
          w.tool = plan.tool;
          w.priority = plan.priority;
          w.crouch = plan.crouch ?? 0;
          w.lean = plan.lean ?? 0;
          w.workIntensity = plan.workIntensity ?? 0;
          if (w.phase !== "walking" && w.phase !== "returning") {
            w.phase = plan.workPhase;
          }
        }
      }

      // Advance movement along current waypoint(s)
      const walkSpeed =
        w.task === "security_chase" ? 3.3 : w.role === "attendant" ? 1.85 : 2.3;
      const wp = w.waypoints[w.waypointIndex];
      let walkingNow = false;
      if (wp) {
        const dx = wp.x - w.x;
        const dz = wp.z - w.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.06) {
          walkingNow = true;
          const step = Math.min(dist, walkSpeed * stepDt);
          if (w.worldSpace && (op.traffic?.pedestrianMustWait(w.x + dx / dist * step, w.z + dz / dist * step) ||
              roadConflict(op.time, w.x, w.z, dx, walkSpeed))) {
            w.moving = false;
            continue;
          }
          w.x += (dx / dist) * step;
          w.z += (dz / dist) * step;
          w.stepDist += step;
          const targetYaw = Math.atan2(dx, dz);
          const diff = normalizeAngle(targetYaw - w.yaw);
          const maxTurn = 9.5 * Math.max(0.016, stepDt);
          w.yaw =
            Math.abs(diff) <= maxTurn
              ? targetYaw
              : normalizeAngle(w.yaw + Math.sign(diff) * maxTurn);
        } else if (w.worldSpace && w.waypointIndex === w.waypoints.length - 2) {
          // Arrived at target building in world space -> lock into target building's local coords.
          const localAnchor = w.waypoints[w.waypoints.length - 1];
          w.worldSpace = false;
          w.x = localAnchor.x;
          w.z = localAnchor.z;
          w.yaw = localAnchor.yaw;
          w.waypoints = [localAnchor];
          w.waypointIndex = 0;
        } else if (w.waypointIndex < w.waypoints.length - 1) {
          w.waypointIndex++;
          walkingNow = true;
        } else {
          w.x = wp.x;
          w.z = wp.z;
          const diff = normalizeAngle(w.facing - w.yaw);
          const maxTurn = 9.5 * Math.max(0.016, stepDt);
          w.yaw =
            Math.abs(diff) <= maxTurn
              ? w.facing
              : normalizeAngle(w.yaw + Math.sign(diff) * maxTurn);
        }
      }

      w.moving = walkingNow;
      w.elapsed += stepDt;
      w.progress = Math.min(1, w.elapsed / Math.max(0.25, w.duration));

      if (!walkingNow) {
        if (w.phase === "walking") {
          const plan = computeTaskPlan(job, op, visits, fleet, phaseOffset, idleCycle, w);
          w.phase = plan.workPhase;
          w.tool = plan.tool;
          w.crouch = plan.crouch ?? 0;
          w.lean = plan.lean ?? 0;
          w.workIntensity = plan.workIntensity ?? 0;
          w.elapsed = 0;
        } else if (w.phase === "returning") {
          w.phase = "idle";
          w.crouch = 0;
          w.lean = 0;
          w.workIntensity = 0.08;
          w.elapsed = 0;
        }
      } else {
        w.crouch = Math.max(0, w.crouch - stepDt * 4);
        w.lean = Math.max(0, w.lean - stepDt * 4);
      }

      // Compute smooth fuel hose attachment factor (only while attendant is actively fueling a stopped car).
      let targetHose = 0;
      if (
        w.role === "attendant" &&
        !walkingNow &&
        !w.worldSpace &&
        w.lane !== undefined
      ) {
        const b = op.bays[w.lane];
        if (b && b.phase === "fill") {
          // Connect smoothly in first 10% of fill, detach cleanly in last 12% BEFORE car departs!
          targetHose = Math.max(
            0,
            Math.min(1, b.progress * 10, (1 - b.progress) / 0.12),
          );
        }
      }
      const hoseRate = targetHose > w.hoseAttach ? 6.5 : 8.5;
      const hoseDiff = targetHose - w.hoseAttach;
      w.hoseAttach =
        Math.abs(hoseDiff) <= hoseRate * stepDt
          ? targetHose
          : w.hoseAttach + Math.sign(hoseDiff) * hoseRate * stepDt;
    }
  }
}
