import type { EventBus, GameEvents } from "../../core/eventBus";
import {
  applySupplyDelivery,
  getMaxFuelCapacity,
  getSupplyOrderQuote,
  getTankerRefillQuote,
  getUrgentTankTarget,
  isGodMode,
  spendCash,
} from "../../core/economy";
import { FUEL_TYPE_LIST, SUPPLY_DEFS } from "../../core/config";
import type { RuntimeGameState, SupplyId } from "../../core/types";
import {
  createJourney,
  nextJourneyId,
  routeDuration,
  stepJourney,
  syncJourneyRoute,
  type CurveLike,
  type SpliceNetworkLike,
  type VehicleJourney,
} from "./motion.js";

export type DepotRoutes = {
  fuel: { arrival: CurveLike; exit: CurveLike };
  supply: { arrival: CurveLike; exit: CurveLike };
};

export type TruckPhase = "idle" | "queued" | "arrival" | "unload" | "exit";

export type TankerUnloadSubPhase =
  | "none"
  | "prep"
  | "connect"
  | "transfer"
  | "disconnect"
  | "ready";

export interface TankerUnloadVisualState {
  active: boolean;
  phase: TruckPhase;
  subPhase: TankerUnloadSubPhase;
  progress: number;
  overallProgress: number;
  remainingSec: number | null;
  hoseAttach: number;
  hoseVisible: boolean;
  transferring: boolean;
  txId: string;
  target: GameEvents["tanker:dispatch"]["target"] | null;
  liters: number;
  deliveries: Partial<Record<import("../../core/types").FuelType, number>>;
}

export type SupplyUnloadSubPhase =
  | "none"
  | "stop"
  | "open_doors"
  | "unload_crates"
  | "final_crate"
  | "close_doors";

export interface SupplyUnloadVisualState {
  active: boolean;
  phase: TruckPhase;
  subPhase: SupplyUnloadSubPhase;
  progress: number;
  overallProgress: number;
  remainingSec: number | null;
  doorOpen: number;
  totalCrates: number;
  remainingCrates: number;
  deliveredCrates: number;
  crateTypes: SupplyId[];
  txId: string;
  target: SupplyId | "all" | null;
  deliveries: Partial<Record<SupplyId, number>>;
}

export interface LogisticsSnapshot {
  fuel: TankerUnloadVisualState;
  supply: SupplyUnloadVisualState;
}

function smooth01(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

// Pure visual sub-phase mapping over existing DeliveryFleet.unloadDuration (zero economy mutation).
// 0-15% prep | 15-30% hose connect | 30-85% fuel transfer | 85-95% hose disconnect | 95-100% ready.
export function computeTankerUnloadVisualState(
  fleet: Pick<
    DeliveryFleet,
    | "fuel"
    | "fuelPhase"
    | "fuelTime"
    | "fuelArrival"
    | "fuelExit"
    | "fuelJourney"
    | "unloadDuration"
    | "fuelTxId"
  >,
): TankerUnloadVisualState {
  const phase = fleet.fuelPhase;
  const order = fleet.fuel;
  const deliveries = order?.deliveries ? { ...order.deliveries } : {};
  const dur = Math.max(0.01, fleet.unloadDuration);
  const arr = Math.max(0.01, fleet.fuelArrival);
  const ext = Math.max(0.01, fleet.fuelExit ?? 4);
  const unloadEnd = arr + dur;

  let remainingSec: number | null = null;
  let overallProgress = 0;
  if (order && phase !== "idle") {
    if (phase === "queued") {
      remainingSec = Math.max(0, -fleet.fuelTime) + arr + dur;
      overallProgress = 0;
    } else if (phase === "arrival") {
      const remArr =
        fleet.fuelJourney?.phase === "arrival"
          ? Math.max(0, fleet.fuelJourney.duration - fleet.fuelJourney.elapsed)
          : Math.max(0, arr - fleet.fuelTime);
      remainingSec = remArr + dur;
      overallProgress =
        fleet.fuelJourney?.phase === "arrival"
          ? Math.max(0, Math.min(1, fleet.fuelJourney.progress))
          : Math.max(0, Math.min(1, fleet.fuelTime / arr));
    } else if (phase === "unload") {
      remainingSec = Math.max(0, unloadEnd - fleet.fuelTime);
      overallProgress = Math.max(0, Math.min(1, (fleet.fuelTime - arr) / dur));
    } else if (phase === "exit") {
      remainingSec =
        fleet.fuelJourney?.phase === "exit"
          ? Math.max(0, fleet.fuelJourney.duration - fleet.fuelJourney.elapsed)
          : Math.max(0, unloadEnd + ext - fleet.fuelTime);
      overallProgress =
        fleet.fuelJourney?.phase === "exit"
          ? Math.max(0, Math.min(1, fleet.fuelJourney.progress))
          : Math.max(0, Math.min(1, (fleet.fuelTime - unloadEnd) / ext));
    }
  }

  if (!order || phase !== "unload") {
    return {
      active: false,
      phase,
      subPhase: "none",
      progress: 0,
      overallProgress,
      remainingSec,
      hoseAttach: 0,
      hoseVisible: false,
      transferring: false,
      txId: fleet.fuelTxId || "",
      target: order?.target ?? null,
      liters: order?.liters ?? 0,
      deliveries,
    };
  }
  const progress = Math.max(
    0,
    Math.min(1, (fleet.fuelTime - arr) / dur),
  );
  let subPhase: TankerUnloadSubPhase = "prep";
  let hoseAttach = 0;
  let transferring = false;
  if (progress < 0.15) {
    subPhase = "prep";
    hoseAttach = 0;
  } else if (progress < 0.3) {
    subPhase = "connect";
    hoseAttach = smooth01((progress - 0.15) / 0.15);
  } else if (progress < 0.85) {
    subPhase = "transfer";
    hoseAttach = 1;
    transferring = true;
  } else if (progress < 0.95) {
    subPhase = "disconnect";
    hoseAttach = smooth01(1 - (progress - 0.85) / 0.1);
  } else {
    subPhase = "ready";
    hoseAttach = 0;
  }
  return {
    active: true,
    phase,
    subPhase,
    progress,
    overallProgress: progress,
    remainingSec,
    hoseAttach,
    hoseVisible: hoseAttach > 0.02,
    transferring,
    txId: fleet.fuelTxId || "",
    target: order.target,
    liters: order.liters,
    deliveries,
  };
}

const SUPPLY_ORDER_KEYS: readonly SupplyId[] = [
  "marketStock",
  "cafeStock",
  "dinerStock",
];

function buildCrateTypes(
  deliveries: Partial<Record<SupplyId, number>> | undefined,
  target: SupplyId | "all" | null,
): SupplyId[] {
  const weighted: Array<{ id: SupplyId; amount: number }> = [];
  let totalAmount = 0;
  for (const id of SUPPLY_ORDER_KEYS) {
    const amt = Number(deliveries?.[id] ?? 0);
    if (amt > 0.01) {
      weighted.push({ id, amount: amt });
      totalAmount += amt;
    }
  }
  if (weighted.length === 0) {
    const fallback: SupplyId =
      target && target !== "all" ? target : "marketStock";
    return [fallback, fallback, fallback, fallback];
  }
  // 4 to 6 representative crates proportional to real order size (never 1 mesh per unit).
  const totalCrates = Math.max(
    4,
    Math.min(6, Math.round(3 + totalAmount / 55)),
  );
  const out: SupplyId[] = [];
  // Guarantee at least 1 crate per actually ordered product type
  for (const item of weighted) {
    if (out.length < totalCrates) out.push(item.id);
  }
  let idx = 0;
  while (out.length < totalCrates) {
    out.push(weighted[idx % weighted.length].id);
    idx++;
  }
  return out;
}

// Pure visual sub-phase mapping over existing DeliveryFleet.unloadDuration (zero economy mutation).
// 0-15% full stop | 15-25% open doors | 25-80% unload crates | 80-90% final crate | 90-100% close doors.
export function computeSupplyUnloadVisualState(
  fleet: Pick<
    DeliveryFleet,
    | "supply"
    | "supplyPhase"
    | "supplyTime"
    | "supplyArrival"
    | "supplyExit"
    | "supplyJourney"
    | "unloadDuration"
    | "supplyTxId"
  >,
): SupplyUnloadVisualState {
  const phase = fleet.supplyPhase;
  const order = fleet.supply;
  const deliveries = order?.deliveries ? { ...order.deliveries } : {};
  const crateTypes = order
    ? buildCrateTypes(order.deliveries, order.target)
    : [];
  const totalCrates = crateTypes.length;
  const dur = Math.max(0.01, fleet.unloadDuration);
  const arr = Math.max(0.01, fleet.supplyArrival);
  const ext = Math.max(0.01, fleet.supplyExit ?? 4);
  const unloadEnd = arr + dur;

  let remainingSec: number | null = null;
  let overallProgress = 0;
  if (order && phase !== "idle") {
    if (phase === "queued") {
      remainingSec = Math.max(0, -fleet.supplyTime) + arr + dur;
      overallProgress = 0;
    } else if (phase === "arrival") {
      const remArr =
        fleet.supplyJourney?.phase === "arrival"
          ? Math.max(0, fleet.supplyJourney.duration - fleet.supplyJourney.elapsed)
          : Math.max(0, arr - fleet.supplyTime);
      remainingSec = remArr + dur;
      overallProgress =
        fleet.supplyJourney?.phase === "arrival"
          ? Math.max(0, Math.min(1, fleet.supplyJourney.progress))
          : Math.max(0, Math.min(1, fleet.supplyTime / arr));
    } else if (phase === "unload") {
      remainingSec = Math.max(0, unloadEnd - fleet.supplyTime);
      overallProgress = Math.max(0, Math.min(1, (fleet.supplyTime - arr) / dur));
    } else if (phase === "exit") {
      remainingSec =
        fleet.supplyJourney?.phase === "exit"
          ? Math.max(0, fleet.supplyJourney.duration - fleet.supplyJourney.elapsed)
          : Math.max(0, unloadEnd + ext - fleet.supplyTime);
      overallProgress =
        fleet.supplyJourney?.phase === "exit"
          ? Math.max(0, Math.min(1, fleet.supplyJourney.progress))
          : Math.max(0, Math.min(1, (fleet.supplyTime - unloadEnd) / ext));
    }
  }

  if (!order || phase !== "unload") {
    const remaining = phase === "exit" || phase === "idle" ? 0 : totalCrates;
    return {
      active: false,
      phase,
      subPhase: "none",
      progress: 0,
      overallProgress,
      remainingSec,
      doorOpen: 0,
      totalCrates,
      remainingCrates: remaining,
      deliveredCrates: Math.max(0, totalCrates - remaining),
      crateTypes,
      txId: fleet.supplyTxId || "",
      target: order?.target ?? null,
      deliveries,
    };
  }

  const progress = Math.max(
    0,
    Math.min(1, (fleet.supplyTime - arr) / dur),
  );
  let subPhase: SupplyUnloadSubPhase = "stop";
  let doorOpen = 0;
  let deliveredCrates = 0;

  if (progress < 0.15) {
    subPhase = "stop";
    doorOpen = 0;
    deliveredCrates = 0;
  } else if (progress < 0.25) {
    subPhase = "open_doors";
    doorOpen = smooth01((progress - 0.15) / 0.1);
    deliveredCrates = 0;
  } else if (progress < 0.8) {
    subPhase = "unload_crates";
    doorOpen = 1;
    const frac = (progress - 0.25) / 0.55;
    deliveredCrates = Math.min(
      Math.max(0, totalCrates - 1),
      Math.floor(frac * Math.max(1, totalCrates)),
    );
  } else if (progress < 0.9) {
    subPhase = "final_crate";
    doorOpen = 1;
    deliveredCrates = totalCrates;
  } else {
    subPhase = "close_doors";
    doorOpen = smooth01(1 - (progress - 0.9) / 0.1);
    deliveredCrates = totalCrates;
  }

  const remainingCrates = Math.max(0, totalCrates - deliveredCrates);
  return {
    active: true,
    phase,
    subPhase,
    progress,
    overallProgress: progress,
    remainingSec,
    doorOpen,
    totalCrates,
    remainingCrates,
    deliveredCrates,
    crateTypes,
    txId: fleet.supplyTxId || "",
    target: order.target,
    deliveries,
  };
}

export class DeliveryFleet {
  fuel?: GameEvents["tanker:dispatch"];
  supply?: GameEvents["supply:dispatch"];
  fuelTime = 0;
  supplyTime = 0;
  fuelArrival = 4;
  fuelExit = 4;
  supplyArrival = 4;
  supplyExit = 4;
  fuelPhase: TruckPhase = "idle";
  supplyPhase: TruckPhase = "idle";
  fuelJourney?: VehicleJourney;
  supplyJourney?: VehicleJourney;
  fuelTxId = "";
  supplyTxId = "";
  private settledFuelTxId = "";
  private settledSupplyTxId = "";
  private depot?: DepotRoutes;
  private layoutRevision = 0;
  readonly unloadDuration = 3;
  readonly state: RuntimeGameState;
  readonly bus: EventBus;
  constructor(state: RuntimeGameState, bus: EventBus) {
    this.state = state;
    this.bus = bus;
    bus.on("tanker:dispatch", (order) => {
      this.fuel = order;
      this.fuelTxId = nextJourneyId("tanker");
      this.settledFuelTxId = "";
      this.fuelTime = this.supply
        ? approachOffset(
            this.supplyTime,
            this.supplyArrival,
            this.supplyArrival + this.unloadDuration + this.supplyExit,
          )
        : 0;
      this.fuelPhase = this.fuelTime < 0 ? "queued" : "arrival";
      this.fuelJourney =
        this.fuelPhase === "arrival"
          ? createJourney({
              id: this.fuelTxId + "-arrival",
              model: "tanker",
              phase: "arrival",
              route: this.depot?.fuel.arrival ?? null,
              mode: "arrival",
              layoutRevision: this.layoutRevision,
              fallbackDuration: this.fuelArrival,
            })
          : undefined;
      state.tankerActive = true;
      state.tankerStage = "arriving";
      state.prepaidFuel = order.deliveries;
    });
    bus.on("supply:dispatch", (order) => {
      this.supply = order;
      this.supplyTxId = nextJourneyId("supply");
      this.settledSupplyTxId = "";
      this.supplyTime = this.fuel
        ? approachOffset(
            this.fuelTime,
            this.fuelArrival,
            this.fuelArrival + this.unloadDuration + this.fuelExit,
          )
        : 0;
      this.supplyPhase = this.supplyTime < 0 ? "queued" : "arrival";
      this.supplyJourney =
        this.supplyPhase === "arrival"
          ? createJourney({
              id: this.supplyTxId + "-arrival",
              model: "supply_truck",
              phase: "arrival",
              route: this.depot?.supply.arrival ?? null,
              mode: "arrival",
              layoutRevision: this.layoutRevision,
              fallbackDuration: this.supplyArrival,
            })
          : undefined;
      state.supplyTruckActive = true;
      state.prepaidSupplies = order.deliveries;
    });
    const reset = () => {
      this.fuel = this.supply = undefined;
      this.fuelTime = this.supplyTime = 0;
      this.fuelPhase = this.supplyPhase = "idle";
      this.fuelJourney = this.supplyJourney = undefined;
      this.fuelTxId = this.supplyTxId = "";
      this.settledFuelTxId = this.settledSupplyTxId = "";
      state.prepaidFuel = state.prepaidSupplies = undefined;
      state.tankerActive = state.supplyTruckActive = false;
      state.tankerStage = "idle";
    };
    bus.on("game:reset", reset);
    bus.on("game:branchExpanded", reset);
  }
  setRouteDurations(
    depot?: DepotRoutes,
    layoutRevision = 0,
    net?: SpliceNetworkLike | null,
  ) {
    if (!depot) return;
    const prevFuelArrival = this.fuelArrival;
    const prevSupplyArrival = this.supplyArrival;
    this.depot = depot;
    this.layoutRevision = layoutRevision;
    // Uncompressed true travel durations from real depot curves and heavy truck profile.
    this.fuelArrival = routeDuration(depot.fuel.arrival, "tanker", "arrival");
    this.fuelExit = routeDuration(depot.fuel.exit, "tanker", "exit");
    this.supplyArrival = routeDuration(
      depot.supply.arrival,
      "supply_truck",
      "arrival",
    );
    this.supplyExit = routeDuration(
      depot.supply.exit,
      "supply_truck",
      "exit",
    );

    if (this.fuel) {
      if (this.fuelPhase === "unload") {
        // Preserve exact remaining unload duration without restarting or double-settling.
        const unloadElapsed = Math.max(
          0,
          Math.min(this.unloadDuration, this.fuelTime - prevFuelArrival),
        );
        this.fuelTime = this.fuelArrival + unloadElapsed;
      } else if (this.fuelJourney) {
        const curve =
          this.fuelJourney.phase === "exit"
            ? depot.fuel.exit
            : depot.fuel.arrival;
        syncJourneyRoute(this.fuelJourney, curve, layoutRevision, undefined, net);
        this.fuelTime =
          this.fuelJourney.phase === "exit"
            ? this.fuelArrival +
              this.unloadDuration +
              this.fuelJourney.progress * this.fuelExit
            : this.fuelJourney.progress * this.fuelArrival;
      }
    }

    if (this.supply) {
      if (this.supplyPhase === "unload") {
        const unloadElapsed = Math.max(
          0,
          Math.min(this.unloadDuration, this.supplyTime - prevSupplyArrival),
        );
        this.supplyTime = this.supplyArrival + unloadElapsed;
      } else if (this.supplyJourney) {
        const curve =
          this.supplyJourney.phase === "exit"
            ? depot.supply.exit
            : depot.supply.arrival;
        syncJourneyRoute(this.supplyJourney, curve, layoutRevision, undefined, net);
        this.supplyTime =
          this.supplyJourney.phase === "exit"
            ? this.supplyArrival +
              this.unloadDuration +
              this.supplyJourney.progress * this.supplyExit
            : this.supplyJourney.progress * this.supplyArrival;
      }
    }
  }
  getFuelUnloadVisualState(): TankerUnloadVisualState {
    return computeTankerUnloadVisualState(this);
  }
  getSupplyUnloadVisualState(): SupplyUnloadVisualState {
    return computeSupplyUnloadVisualState(this);
  }
  getLogisticsSnapshot(): LogisticsSnapshot {
    return {
      fuel: this.getFuelUnloadVisualState(),
      supply: this.getSupplyUnloadVisualState(),
    };
  }
  // Safe early auto-reorder thresholds compensate for true uncompressed truck travel times
  // without breaking 2D game economy constants.
  getAutoFuelThresholdRatio() {
    const leadSec = this.fuelArrival + this.unloadDuration;
    return Math.min(0.45, 0.28 + Math.max(0, leadSec - 10) * 0.012);
  }
  getAutoSupplyThreshold() {
    const leadSec = this.supplyArrival + this.unloadDuration;
    return Math.min(38, 25 + Math.max(0, leadSec - 10) * 0.8);
  }
  checkProactiveAutoReorder() {
    const s = this.state;
    if (s.upgrades.autoTanker > 0 && !s.tankerActive && !this.fuel) {
      const maxCap = Math.max(1, getMaxFuelCapacity(s));
      const threshold = this.getAutoFuelThresholdRatio();
      const anyLow = FUEL_TYPE_LIST.some((ft) => s.fuels[ft] / maxCap < threshold);
      if (anyLow) {
        const target = getUrgentTankTarget(s);
        const quote = getTankerRefillQuote(s, target);
        if (quote.affordableLiters > 0) {
          spendCash(s, quote.actualCost);
          s.tankerFuelTarget = target;
          this.bus.emit("tanker:dispatch", {
            target,
            deliveries: quote.deliveries,
            liters: quote.affordableLiters,
            cost: quote.actualCost,
            auto: true,
          });
          this.bus.emit("state:changed");
        }
      }
    }
    if (
      (s.staff?.warehouseClerk ?? 0) >= 1 &&
      !s.supplyTruckActive &&
      !this.supply &&
      !isGodMode(s)
    ) {
      const threshold = this.getAutoSupplyThreshold();
      const lowUnlocked: SupplyId[] = [];
      if ((s.facilities?.market ?? 0) >= 1 && s.supplies.marketStock < threshold)
        lowUnlocked.push("marketStock");
      if (
        (s.facilities?.highwayCafe ?? 0) >= 1 &&
        s.supplies.cafeStock < threshold
      )
        lowUnlocked.push("cafeStock");
      if (
        s.eastWingUnlocked &&
        (s.hospitality?.diner ?? 0) >= 1 &&
        s.supplies.dinerStock < threshold
      )
        lowUnlocked.push("dinerStock");
      if (lowUnlocked.length > 0) {
        const target: SupplyId | "all" =
          lowUnlocked.length >= 2 ? "all" : lowUnlocked[0];
        const quote = getSupplyOrderQuote(s, target);
        if (quote.missing > 0.01 && s.cash >= quote.cost) {
          spendCash(s, quote.cost);
          s.supplyTruckActive = true;
          this.bus.emit("supply:dispatch", {
            target,
            deliveries: quote.deliveries,
            cost: quote.cost,
            auto: true,
          });
          const label =
            target === "all"
              ? "Tüm dükkanlar"
              : SUPPLY_DEFS[target].facilityLabel;
          this.bus.emit("toast", {
            text: `Depo görevlisi otomatik tedarik sevk etti: ${label}`,
            tone: "info",
          });
          this.bus.emit("state:changed");
        }
      }
    }
  }
  tick(
    dt: number,
    factors?: { fuel?: number; supply?: number },
  ) {
    const { state: s, bus } = this;
    if (this.fuel) {
      const unloadEnd = this.fuelArrival + this.unloadDuration;
      const fuelFactor = factors?.fuel ?? 1;
      if (this.fuelTime < 0) {
        this.fuelPhase = "queued";
        this.fuelTime += dt;
        if (this.fuelTime >= 0) {
          const overflow = this.fuelTime;
          this.fuelTime = 0;
          this.fuelPhase = "arrival";
          this.fuelJourney = createJourney({
            id: this.fuelTxId + "-arrival",
            model: "tanker",
            phase: "arrival",
            route: this.depot?.fuel.arrival ?? null,
            mode: "arrival",
            layoutRevision: this.layoutRevision,
            fallbackDuration: this.fuelArrival,
          });
          if (overflow > 0) {
            this.advanceFuel(overflow, fuelFactor);
          }
        }
      } else {
        this.advanceFuel(dt, fuelFactor);
      }
      if (this.fuel && this.fuelTime >= this.fuelArrival && s.tankerStage === "arriving")
        s.tankerStage = "refilling";
      if (
        this.fuel &&
        this.fuelTime >= unloadEnd &&
        s.prepaidFuel &&
        this.settledFuelTxId !== this.fuelTxId
      ) {
        this.settledFuelTxId = this.fuelTxId || "settled";
        let liters = 0;
        const cap = getMaxFuelCapacity(s);
        for (const id of FUEL_TYPE_LIST) {
          const delta = Math.min(
            s.prepaidFuel[id] ?? 0,
            Math.max(0, cap - s.fuels[id]),
          );
          s.fuels[id] += delta;
          liters += delta;
        }
        s.prepaidFuel = undefined;
        s.stats.tankersCalled++;
        s.tankerStage = "leaving";
        bus.emit("tanker:refillComplete", { target: this.fuel.target, liters });
        bus.emit("toast", {
          text: "Tanker boşaltıldı · +" + Math.round(liters) + " L",
          tone: "success",
        });
        bus.emit("state:changed");
      }
      if (this.fuel && this.fuelPhase === "idle") {
        this.fuel = undefined;
        this.fuelJourney = undefined;
        s.tankerActive = false;
        s.tankerStage = "idle";
        bus.emit("state:changed");
      }
    }
    if (this.supply) {
      const unloadEnd = this.supplyArrival + this.unloadDuration;
      const supplyFactor = factors?.supply ?? 1;
      if (this.supplyTime < 0) {
        this.supplyPhase = "queued";
        this.supplyTime += dt;
        if (this.supplyTime >= 0) {
          const overflow = this.supplyTime;
          this.supplyTime = 0;
          this.supplyPhase = "arrival";
          this.supplyJourney = createJourney({
            id: this.supplyTxId + "-arrival",
            model: "supply_truck",
            phase: "arrival",
            route: this.depot?.supply.arrival ?? null,
            mode: "arrival",
            layoutRevision: this.layoutRevision,
            fallbackDuration: this.supplyArrival,
          });
          if (overflow > 0) {
            this.advanceSupply(overflow, supplyFactor);
          }
        }
      } else {
        this.advanceSupply(dt, supplyFactor);
      }
      if (
        this.supply &&
        this.supplyTime >= unloadEnd &&
        s.prepaidSupplies &&
        this.settledSupplyTxId !== this.supplyTxId
      ) {
        this.settledSupplyTxId = this.supplyTxId || "settled";
        applySupplyDelivery(s, s.prepaidSupplies);
        s.prepaidSupplies = undefined;
        bus.emit("supply:delivered", { target: this.supply.target });
        bus.emit("state:changed");
      }
      if (this.supply && this.supplyPhase === "idle") {
        this.supply = undefined;
        this.supplyJourney = undefined;
        s.supplyTruckActive = false;
        bus.emit("state:changed");
      }
    }
  }
  private advanceFuel(dt: number, factor: number) {
    let rem = dt;
    const unloadEnd = this.fuelArrival + this.unloadDuration;
    while (rem > 1e-9 && this.fuelPhase !== "idle") {
      if (this.fuelPhase === "arrival") {
        if (!this.fuelJourney || this.fuelJourney.phase !== "arrival") {
          this.fuelJourney = createJourney({
            id: this.fuelTxId + "-arrival",
            model: "tanker",
            phase: "arrival",
            route: this.depot?.fuel.arrival ?? null,
            mode: "arrival",
            layoutRevision: this.layoutRevision,
            fallbackDuration: this.fuelArrival,
          });
          this.fuelJourney.elapsed = Math.min(this.fuelArrival, this.fuelTime);
          this.fuelJourney.progress = this.fuelJourney.elapsed / Math.max(0.25, this.fuelJourney.duration);
        }
        const left = Math.max(0, this.fuelJourney.duration - this.fuelJourney.elapsed);
        const effFactor = Math.max(0, Math.min(1, factor));
        const used = effFactor > 1e-6 ? Math.min(rem, left / effFactor) : rem;
        const done = stepJourney(this.fuelJourney, used, effFactor);
        this.fuelTime = Math.min(
          this.fuelArrival,
          this.fuelJourney.progress * this.fuelArrival,
        );
        rem -= used;
        if (done) {
          this.fuelPhase = "unload";
          this.fuelJourney = undefined;
          this.fuelTime = this.fuelArrival;
        } else break;
      } else if (this.fuelPhase === "unload") {
        const left = Math.max(0, unloadEnd - this.fuelTime);
        const used = Math.min(rem, left);
        this.fuelTime += used;
        rem -= used;
        if (this.fuelTime >= unloadEnd - 1e-9) {
          this.fuelTime = unloadEnd;
          this.fuelPhase = "exit";
          this.fuelJourney = createJourney({
            id: this.fuelTxId + "-exit",
            model: "tanker",
            phase: "exit",
            route: this.depot?.fuel.exit ?? null,
            mode: "exit",
            layoutRevision: this.layoutRevision,
            fallbackDuration: this.fuelExit,
          });
        } else break;
      } else if (this.fuelPhase === "exit") {
        if (!this.fuelJourney || this.fuelJourney.phase !== "exit") {
          this.fuelJourney = createJourney({
            id: this.fuelTxId + "-exit",
            model: "tanker",
            phase: "exit",
            route: this.depot?.fuel.exit ?? null,
            mode: "exit",
            layoutRevision: this.layoutRevision,
            fallbackDuration: this.fuelExit,
          });
        }
        const left = Math.max(0, this.fuelJourney.duration - this.fuelJourney.elapsed);
        const effFactor = Math.max(0, Math.min(1, factor));
        const used = effFactor > 1e-6 ? Math.min(rem, left / effFactor) : rem;
        const done = stepJourney(this.fuelJourney, used, effFactor);
        this.fuelTime = unloadEnd + this.fuelJourney.progress * this.fuelExit;
        rem -= used;
        if (done) {
          this.fuelPhase = "idle";
          this.fuelJourney = undefined;
        } else break;
      } else break;
    }
  }
  private advanceSupply(dt: number, factor: number) {
    let rem = dt;
    const unloadEnd = this.supplyArrival + this.unloadDuration;
    while (rem > 1e-9 && this.supplyPhase !== "idle") {
      if (this.supplyPhase === "arrival") {
        if (!this.supplyJourney || this.supplyJourney.phase !== "arrival") {
          this.supplyJourney = createJourney({
            id: this.supplyTxId + "-arrival",
            model: "supply_truck",
            phase: "arrival",
            route: this.depot?.supply.arrival ?? null,
            mode: "arrival",
            layoutRevision: this.layoutRevision,
            fallbackDuration: this.supplyArrival,
          });
          this.supplyJourney.elapsed = Math.min(this.supplyArrival, this.supplyTime);
          this.supplyJourney.progress = this.supplyJourney.elapsed / Math.max(0.25, this.supplyJourney.duration);
        }
        const left = Math.max(0, this.supplyJourney.duration - this.supplyJourney.elapsed);
        const effFactor = Math.max(0, Math.min(1, factor));
        const used = effFactor > 1e-6 ? Math.min(rem, left / effFactor) : rem;
        const done = stepJourney(this.supplyJourney, used, effFactor);
        this.supplyTime = Math.min(
          this.supplyArrival,
          this.supplyJourney.progress * this.supplyArrival,
        );
        rem -= used;
        if (done) {
          this.supplyPhase = "unload";
          this.supplyJourney = undefined;
          this.supplyTime = this.supplyArrival;
        } else break;
      } else if (this.supplyPhase === "unload") {
        const left = Math.max(0, unloadEnd - this.supplyTime);
        const used = Math.min(rem, left);
        this.supplyTime += used;
        rem -= used;
        if (this.supplyTime >= unloadEnd - 1e-9) {
          this.supplyTime = unloadEnd;
          this.supplyPhase = "exit";
          this.supplyJourney = createJourney({
            id: this.supplyTxId + "-exit",
            model: "supply_truck",
            phase: "exit",
            route: this.depot?.supply.exit ?? null,
            mode: "exit",
            layoutRevision: this.layoutRevision,
            fallbackDuration: this.supplyExit,
          });
        } else break;
      } else if (this.supplyPhase === "exit") {
        if (!this.supplyJourney || this.supplyJourney.phase !== "exit") {
          this.supplyJourney = createJourney({
            id: this.supplyTxId + "-exit",
            model: "supply_truck",
            phase: "exit",
            route: this.depot?.supply.exit ?? null,
            mode: "exit",
            layoutRevision: this.layoutRevision,
            fallbackDuration: this.supplyExit,
          });
        }
        const left = Math.max(0, this.supplyJourney.duration - this.supplyJourney.elapsed);
        const effFactor = Math.max(0, Math.min(1, factor));
        const used = effFactor > 1e-6 ? Math.min(rem, left / effFactor) : rem;
        const done = stepJourney(this.supplyJourney, used, effFactor);
        this.supplyTime =
          unloadEnd + this.supplyJourney.progress * this.supplyExit;
        rem -= used;
        if (done) {
          this.supplyPhase = "idle";
          this.supplyJourney = undefined;
        } else break;
      } else break;
    }
  }
}

// Reserve the shared approach while the first truck turns into its bay.
function approachOffset(
  otherTime: number,
  arrivalSec: number,
  totalSec: number,
) {
  return otherTime < arrivalSec
    ? otherTime - arrivalSec
    : otherTime - totalSec;
}
