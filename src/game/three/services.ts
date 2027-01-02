import { center, tireOptions, tireTasks, tireInterval, tireQuote } from '../../core/serviceOrders';
import type { FacilityId, RuntimeGameState } from "../../core/types";
import {
  addCash,
  consumeSupply,
  getCarWashPayout,
  getEvChargePayout,
  getFacilityFlowMultiplier,
  getFacilityServiceSpeedMultiplier,
  getPedestrianShopPayout,
  getStationExpansionDef,
  getTireServicePayout,
  isSupplyEmpty,
  recordContractProgress,
  recordDailyMetric,
  recordFacilityTransaction,
  tryResolveCrossSellCombo,
} from "../../core/economy";
import {
  createJourney,
  nextJourneyId,
  stepJourney,
  syncJourneyRoute,
  type CurveLike,
  type SpliceNetworkLike,
  type VehicleJourney,
} from "./motion.js";
import type { Traffic, StationNetwork } from "./traffic";
import { makeEvLook, makeLook, makeWashLook, type VisitLook } from "./visitLook.js";

const supply = { market: "marketStock", highwayCafe: "cafeStock" } as const;
const vehicleService = {
  carWash: getCarWashPayout,
  tireService: getTireServicePayout,
  evCharger: getEvChargePayout,
};
const counter = {
  carWash: "carsWashed",
  tireService: "tiresServiced",
  evCharger: "evCharged",
} as const;

export interface ServiceTickOptions {
  route?: CurveLike | null;
  trafficFactor?: number;
  layoutRevision?: number;
  demandDt?: number;
  traffic?: Traffic;
  net?: SpliceNetworkLike | null;
}

// Model only active customers. The main economy tick owns passive income.
export function settle(s: RuntimeGameState, id: FacilityId, occupied?: number) {
  let amount: number;
  if (id === "market" || id === "highwayCafe") {
    if (!consumeSupply(s, supply[id], id === "market" ? 1.8 : 2)) return 0;
    amount = getPedestrianShopPayout(s, id, occupied);
  } else {
    amount = id === "tireService" && s.serviceCenter ? tireQuote(s,s.serviceCenter.tire) : vehicleService[id](s);
    s.stats[counter[id]]++;
    if (id === "evCharger") recordDailyMetric(s, { evCharged: 1 });
    recordContractProgress(s, "special", 1);
  }
  const revenueCat =
    id === "market" ? "market" : id === "highwayCafe" ? "cafe" : "vehicleService";
  addCash(s, amount, revenueCat);
  recordFacilityTransaction(s, id, amount);
  if (id === "carWash" || id === "evCharger") tryResolveCrossSellCombo(s, id);
  return amount;
}

// Single source of truth for commercial service vehicle models (shared by ServiceVisit, traffic, routes, animate).
export function serviceVehicleModel(
  id: FacilityId,
  evModel: "ev_sedan" | "ev_suv" = "ev_sedan",
): string {
  if (id === "market" || id === "highwayCafe") return "walk";
  if (id === "evCharger") return evModel;
  if (id === "carWash") return "suv";
  return "sedan";
}

// One demand clock per shop, independent travel slots. A long walk home cannot
// suppress a subsequent purchase or duplicate the shop's arrival frequency.
export function createServiceVisits(ids: readonly FacilityId[]) {
  const visits = ids.map(id => new ServiceVisit(id));
  const shops = visits.filter(v => v.walking);
  for (const shop of shops)
    for (let slot = 1; slot < 12; slot++) visits.push(new ServiceVisit(shop.id, shop, slot));
  return visits;
}

export class ServiceVisit {
  serviceTask = 0;
  readonly id: FacilityId;
  phase: "idle" | "arrival" | "service" | "exit" = "idle";
  progress = 0;
  model: "ev_sedan" | "ev_suv" = "ev_sedan";
  journey?: VehicleJourney;
  layoutRevision = 0;
  txId = "";
  look?: VisitLook;
  purchaseSuccess = false;
  settledAmount = 0;
  private settledTxId = "";
  private delay = 0;
  readonly guestKey: string;
  private readonly clock?: ServiceVisit;
  constructor(id: FacilityId, clock?: ServiceVisit, slot = 0) {
    this.clock = clock;
    this.guestKey = slot ? id + "-" + slot : id;
    this.id = id;
    this.reset();
  }
  reset() {
    this.phase = "idle";
    this.progress = 0;
    this.journey = undefined;
    this.txId = "";
    this.look = undefined;
    this.purchaseSuccess = false;
    this.settledAmount = 0;
    this.settledTxId = "";
    this.delay = {
      market: 1,
      highwayCafe: 4,
      carWash: 2,
      tireService: 5,
      evCharger: 8,
    }[this.id];
  }
  transitionToNetwork(net: StationNetwork) {
    const rev = net.revision ?? 0;
    this.layoutRevision = rev;
    if (this.phase === "idle" || this.phase === "service") {
      return;
    }
    const targetCurve = net.shops[this.id]?.[this.phase];
    if (!targetCurve) return;
    if (!this.journey) {
      this.journey = createJourney({
        id: (this.txId || nextJourneyId("svc-" + this.id)) + "-" + this.phase,
        model: this.vehicleModel,
        phase: this.phase,
        route: targetCurve,
        mode: this.phase,
        layoutRevision: rev,
        fallbackDuration: this.walking ? 3.2 : 5.2,
      });
      this.progress = this.journey.progress;
      return;
    }
    syncJourneyRoute(
      this.journey,
      targetCurve,
      rev,
      this.walking ? 3.2 : 5.2,
      net,
    );
    this.progress = this.journey.progress;
  }
  get walking() {
    return this.id === "market" || this.id === "highwayCafe";
  }
  get vehicleModel() {
    if (this.walking) return "walk";
    return this.look?.base ?? serviceVehicleModel(this.id, this.model);
  }
  get actualSpeed() {
    return this.journey?.actualSpeed ?? 0;
  }
  get trafficFactor() {
    return this.journey?.trafficFactor ?? 1;
  }
  private interval(s: RuntimeGameState) {
    if(this.id === "tireService") return tireInterval(s);
    const d = getStationExpansionDef(s.stationExpansion);
    const visits = {
      market: 2.6 * d.trafficMult,
      highwayCafe: 2 * d.trafficMult,
      carWash: 1.8 * d.carWashSlotCount,
      evCharger: 1.4 * d.evSlotCount,
    };
    return (
      60 /
      (visits[this.id] *
        getFacilityFlowMultiplier(s, this.id) *
        (this.walking ? 1 : getFacilityServiceSpeedMultiplier(s)))
    );
  }
  tick(
    s: RuntimeGameState,
    dt: number,
    travel?: number | ServiceTickOptions,
  ): number {
    const id = this.id;
    if (!s.facilities[id]) {
      if (this.phase !== "idle") this.reset();
      return 0;
    }
    const opts: ServiceTickOptions =
      typeof travel === "number" ? {} : (travel ?? {});
    const demandDt = opts.demandDt ?? dt;
    const clock = this.clock ?? this;
    if (!this.clock) this.delay -= demandDt;
    if(id==="tireService" && this.phase==="idle" && s.serviceCenter?.tireProgress){
      this.phase="service";
      this.progress=s.serviceCenter.tireProgress;
      this.txId=nextJourneyId("svc-"+id);
      this.look=makeLook(this.txId,"sedan");
    }
    if (this.phase === "idle") {
      if (
        clock.delay > 0 ||
        ((id === "market" || id === "highwayCafe") &&
          isSupplyEmpty(s, supply[id]))
      )
        return 0;
      if (id === "evCharger")
        this.model = Math.random() < 0.4 ? "ev_suv" : "ev_sedan";
      this.phase = "arrival";
      this.progress = 0;
      this.txId = nextJourneyId("svc-" + id);
      this.look = this.walking
        ? undefined
        : id === "carWash"
          ? makeWashLook(this.txId)
          : id === "evCharger"
            ? makeEvLook(this.txId, this.model)
            : makeLook(this.txId, serviceVehicleModel(id, this.model));
      this.purchaseSuccess = false;
      this.settledAmount = 0;
      this.settledTxId = "";
      clock.delay = this.interval(s);
      const route = opts.route ?? null;
      this.journey = route
        ? createJourney({
            id: this.txId + "-arrival",
            model: this.vehicleModel,
            phase: "arrival",
            route,
            mode: "arrival",
            layoutRevision: opts.layoutRevision ?? 0,
            fallbackDuration: this.walking ? 3.2 : 5.2,
          })
        : undefined;
      return 0;
    }

    if (this.phase === "service") {
      this.journey = undefined;
      const c=id==="tireService"?center(s):undefined;
      if(c){
        if(!this.progress){
          const available=tireOptions(s);
          c.tire=available[c.tireCount%available.length];
        }
        this.serviceTask=c.tire;
      }
      const seconds = this.walking
        ? 2
        : (c?tireTasks[c.tire][1]:5) / getFacilityServiceSpeedMultiplier(s);
      this.progress = Math.min(1, this.progress + dt / seconds);
      if(c)c.tireProgress=this.progress<1?this.progress:0;
      if (this.progress < 1) return 0;
      this.progress = 0;
      this.phase = "exit";
      if (this.txId && this.settledTxId === this.txId) return 0;
      this.settledTxId = this.txId || "settled";
      const amount = settle(s, id);
      if(c){
        c.lastTire=amount;
        c.tireCount++;
        c.today.count++;
        c.today.sales+=amount;
      }
      this.settledAmount = amount;
      this.purchaseSuccess = amount > 0;
      return amount;
    }

    const fallbackSec = Math.max(
      1.5,
      typeof travel === "number" ? travel : this.walking ? 3.2 : 5.2,
    );
    const route = opts.route ?? null;
    const layoutRev = opts.layoutRevision ?? 0;
    const trafficFactor = opts.trafficFactor ?? 1;
    const mode = this.phase === "exit" ? "exit" : "arrival";
    const model = this.vehicleModel;

    if (!this.journey || this.journey.phase !== this.phase) {
      this.journey = createJourney({
        id: (this.txId || nextJourneyId("svc-" + id)) + "-" + this.phase,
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

    let pace = trafficFactor;
    if (this.walking && opts.traffic) {
      const { x, z, yaw } = this.journey;
      if (!opts.traffic.walkerCanAdvance(x,z,x + 0.8*Math.sin(yaw),z + 0.8*Math.cos(yaw))) pace = 0;
    }
    const finished = stepJourney(this.journey, dt, pace);
    this.progress = this.journey.progress;
    if (!finished) return 0;

    this.progress = 0;
    this.journey = undefined;
    this.phase = this.phase === "arrival" ? "service" : "idle";
    if (this.phase === "idle") this.look = undefined;
    return 0;
  }
}
