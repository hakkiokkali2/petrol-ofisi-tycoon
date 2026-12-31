import { catalogId } from "./catalog";
import { FUEL_TYPE_LIST, VEHICLE_SPECS } from "../../core/config";
import {
  addCash,
  adjustStarRating,
  getBaseFillRatePerSec,
  getFuelRevenueForVehicle,
  getHeavyTruckRevenue,
  isDualSideFuelingUnlocked,
  isHeavyTruckBayUnlocked,
  getTapFillBoost,
  getTapTipAmount,
  registerComboTapWithOverdrive,
  handleSpecialCustomerServed,
  isSpecialCustomer,
  pickFuelVehicleAndType,
  recordDailyMetric,
  recordContractProgress,
  recordLoyaltyVisit,
} from "../../core/economy";
import type { RuntimeGameState } from "../../core/types";
import {
  createJourney,
  nextJourneyId,
  stepJourney,
  syncJourneyRoute,
  type CurveLike,
  type SpliceNetworkLike,
  type VehicleJourney,
} from "./motion.js";
import type { StationNetwork } from "./traffic";
import { makeLook, nextVisitToken, type VisitLook } from "./visitLook.js";

export interface BayTickOptions {
  route?: CurveLike | null;
  trafficFactor?: number;
  layoutRevision?: number;
  net?: SpliceNetworkLike | null;
  blocked?: boolean;
}

export function nextOrder(s: RuntimeGameState) {
  const { kind, fuelType } = pickFuelVehicleAndType(s);
  const fuel =
    s.fuels[fuelType] >= 15
      ? fuelType
      : FUEL_TYPE_LIST.find((f) => s.fuels[f] >= 15);
  if (!fuel) return;
  const spec = VEHICLE_SPECS[kind];
  return {
    kind,
    fuel,
    liters: Math.floor(
      spec.fuelMin + Math.random() * (spec.fuelMax - spec.fuelMin + 1),
    ),
  };
}

export class Bay {
  phase: "idle" | "arrival" | "fill" | "exit" = "idle";
  progress = 0;
  order: ReturnType<typeof nextOrder>;
  boosted = false;
  assisted = false;
  broken = false;
  parking = false;
  model = "sedan";
  discovery: ReturnType<typeof catalogId> = "sedan";
  journey?: VehicleJourney;
  layoutRevision = 0;
  txId = "";
  look?: VisitLook;
  lastSoldLiters = 0;
  lastSoldFuel = "";
  lastSoldAmount = 0;
  private settledTxId = "";
  readonly index: number;
  constructor(index: number) {
    this.index = index;
  }
  get vehicleModel() {
    return this.heavy ? "tir" : this.model;
  }
  get actualSpeed() {
    return this.journey?.actualSpeed ?? 0;
  }
  get trafficFactor() {
    return this.journey?.trafficFactor ?? 1;
  }
  reset() {
    this.parking = false;
    this.broken = this.assisted = false;
    this.phase = "idle";
    this.progress = 0;
    this.order = undefined;
    this.boosted = false;
    this.journey = undefined;
    this.txId = "";
    this.look = undefined;
    this.lastSoldLiters = 0;
    this.lastSoldFuel = "";
    this.lastSoldAmount = 0;
    this.settledTxId = "";
  }
  transitionToNetwork(net: StationNetwork) {
    const rev = net.revision ?? 0;
    this.layoutRevision = rev;
    if (
      this.phase === "idle" ||
      this.phase === "fill" ||
      (this.phase === "exit" && this.parking)
    ) {
      return;
    }
    const targetCurve = net.lanes[this.index]?.[this.phase];
    if (!targetCurve) return;
    if (!this.journey) {
      this.journey = createJourney({
        id: (this.txId || nextJourneyId("bay" + this.index)) + "-" + this.phase,
        model: this.vehicleModel,
        phase: this.phase,
        route: targetCurve,
        mode: this.phase,
        layoutRevision: rev,
        fallbackDuration: this.fallbackTravelSec(),
      });
      this.progress = this.journey.progress;
      return;
    }
    syncJourneyRoute(
      this.journey,
      targetCurve,
      rev,
      this.fallbackTravelSec(),
      net,
    );
    this.progress = this.journey.progress;
  }
  releaseFromParking() {
    if (!this.parking) return;
    this.parking = false;
    this.phase = "idle";
    this.progress = 0;
    this.order = undefined;
    this.boosted = false;
    this.journey = undefined;
    this.look = undefined;
  }
  syncLook() {
    if (this.phase === "idle" && !this.order) {
      this.look = undefined;
      return;
    }
    const token = this.txId || (this.txId = nextVisitToken("bay" + this.index));
    this.look = makeLook(token, this.vehicleModel);
  }
  get heavy() {
    return this.index === 12;
  }
  get pump() {
    return this.index % 6;
  }
  enabled(s: RuntimeGameState) {
    return this.heavy
      ? isHeavyTruckBayUnlocked(s)
      : this.pump < s.upgrades.pumps &&
          (this.index < 6 || isDualSideFuelingUnlocked(s));
  }
  start(s: RuntimeGameState, options?: BayTickOptions) {
    if (this.broken || this.phase !== "idle" || !this.enabled(s)) return;
    if (this.heavy && s.fuels.dizel < 80) return;
    this.order = this.heavy
      ? {
          kind: "truck",
          fuel: "dizel",
          liters: 180 + Math.round(Math.random() * 80),
        }
      : nextOrder(s);
    if (this.order) {
      this.parking = false;
      const kind = this.order.kind;
      this.model = kind;
      this.discovery = catalogId(kind);
      if (!this.heavy && kind === "sedan") {
        const variant =
          s.activeEvent?.id === "biker_convoy"
            ? "motorcycle"
            : s.activeEvent?.id === "classic_meetup"
              ? "classic_club"
              : Math.random() < 0.16
                ? "rally"
                : "sedan";
        this.model = this.discovery = variant;
      }
      if (kind === "vip" && Math.random() < 0.35)
        this.model = this.discovery = "limousine";
      this.phase = "arrival";
      this.progress = 0;
      this.boosted = false;
      this.txId = nextJourneyId("bay" + this.index);
      this.look = makeLook(this.txId, this.vehicleModel);
      this.lastSoldLiters = 0;
      this.lastSoldFuel = "";
      this.lastSoldAmount = 0;
      this.settledTxId = "";
      this.journey = options?.route
        ? createJourney({
            id: this.txId + "-arrival",
            model: this.vehicleModel,
            phase: "arrival",
            route: options.route,
            mode: "arrival",
            layoutRevision: options.layoutRevision ?? 0,
            fallbackDuration: this.fallbackTravelSec(),
          })
        : undefined;
    }
  }
  private fallbackTravelSec(override?: number) {
    return Math.max(
      1.5,
      override ?? (this.heavy ? 8.2 : 5 + (this.index % 2) * 0.5),
    );
  }
  boost(s: RuntimeGameState) {
    if (
      this.phase !== "fill" ||
      this.progress >= 1 ||
      !this.order ||
      s.fuels[this.order.fuel] < 1
    )
      return;
    const result = registerComboTapWithOverdrive(s);
    const tip = getTapTipAmount(s, this.order.kind, result.combo);
    addCash(s, tip);
    recordDailyMetric(s, { tip });
    this.boosted = true;
    this.progress = Math.min(1, this.progress + getTapFillBoost(s));
    return { ...result, tip };
  }
  tick(
    s: RuntimeGameState,
    dt: number,
    travel?: number | BayTickOptions,
  ) {
    if (!this.order || this.phase === "idle") return;
    // Ownership has been handed to Operations.parked; do not run a phantom road exit.
    if (this.phase === "exit" && this.parking) {
      this.journey = undefined;
      return;
    }
    if (this.phase === "fill") {
      this.journey = undefined;
      const assisted =
        this.assisted && !this.heavy && s.staffOps.restingSec <= 0;
      const speed =
        getBaseFillRatePerSec(s, assisted) * (this.heavy ? 1.45 : 1);
      this.progress = Math.min(1, this.progress + dt * speed);
      if (this.progress < 1) return;
      this.progress = 0;
      this.phase = "exit";
      // Single settlement guarantee per transaction ID.
      if (this.txId && this.settledTxId === this.txId) return;
      this.settledTxId = this.txId || "settled";
      const { kind, fuel, liters } = this.order;
      const sold = Math.min(liters, Math.floor(s.fuels[fuel]));
      if (sold < 1) return;
      const amount = this.heavy
        ? getHeavyTruckRevenue(s, sold)
        : getFuelRevenueForVehicle(s, kind, fuel, sold);
      this.lastSoldLiters = sold;
      this.lastSoldFuel = fuel;
      this.lastSoldAmount = amount;
      s.fuels[fuel] -= sold;
      addCash(s, amount);
      s.stats.carsServed++;
      s.stats.litersSold += sold;
      recordDailyMetric(s, {
        carsServed: 1,
        litersSold: sold,
        facilityName: this.heavy ? "Ağır Vasıta TIR" : "Akaryakıt Pompası",
        facilityRevenue: amount,
      });
      adjustStarRating(s, this.heavy ? 0.04 : kind === "vip" ? 0.05 : 0.02);
      if (kind === "vip") s.stats.vipServed++;
      if (s.loyalty.tier > 0) recordLoyaltyVisit(s, sold);
      if (isSpecialCustomer(kind))
        handleSpecialCustomerServed(s, kind, this.boosted);
      recordContractProgress(s, "cars", 1);
      recordContractProgress(s, "liters", sold);
      return amount;
    }

    const opts: BayTickOptions =
      typeof travel === "number" ? {} : (travel ?? {});
    const fallbackSec = this.fallbackTravelSec(
      typeof travel === "number" ? travel : undefined,
    );
    const route = opts.route ?? null;
    const layoutRev = opts.layoutRevision ?? 0;
    const trafficFactor = opts.trafficFactor ?? 1;
    const mode = this.phase === "exit" ? "exit" : "arrival";
    const model = this.vehicleModel;

    if (
      !this.journey ||
      this.journey.phase !== this.phase ||
      this.journey.model !== model
    ) {
      this.journey = createJourney({
        id: (this.txId || nextJourneyId("bay" + this.index)) + "-" + this.phase,
        model,
        phase: this.phase,
        route,
        mode,
        layoutRevision: layoutRev,
        fallbackDuration: fallbackSec,
      });
      if (this.progress > 0 && this.progress < 1) {
        this.journey.progress = this.progress;
        this.journey.elapsed = this.progress * this.journey.duration;
      }
    } else if (
      layoutRev !== this.journey.layoutRevision ||
      (!this.journey.route && route)
    ) {
      syncJourneyRoute(this.journey, route, layoutRev, fallbackSec, opts.net);
    } else if (!route && Math.abs(this.journey.duration - fallbackSec) > 1e-6) {
      syncJourneyRoute(this.journey, null, layoutRev, fallbackSec);
    }

    const finished = stepJourney(this.journey, dt, trafficFactor);
    this.progress = this.journey.progress;
    if (!finished) return;

    this.progress = 0;
    this.journey = undefined;
    if (this.phase === "arrival") {
      this.phase = "fill";
      return;
    }
    this.phase = "idle";
    this.order = undefined;
    this.parking = false;
    this.look = undefined;
  }
}

export function dispatchNext(
  s: RuntimeGameState,
  bays: Bay[],
  next: number,
  getStartOptions?: (index: number) => BayTickOptions | undefined,
) {
  for (let offset = 0; offset < bays.length; offset++) {
    const b = bays[(next + offset) % bays.length];
    if (b.phase !== "idle" || !b.enabled(s)) continue;
    const options = getStartOptions?.(b.index);
    if (options?.blocked || options?.route?.routeMeta?.blocked) continue;
    b.start(s, options);
    if (b.order) return b.index;
  }
  return -1;
}
