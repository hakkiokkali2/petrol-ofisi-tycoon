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

// Model only active customers. The main economy tick owns passive income.
export function settle(s: RuntimeGameState, id: FacilityId, occupied?: number) {
  let amount: number;
  if (id === "market" || id === "highwayCafe") {
    if (!consumeSupply(s, supply[id], id === "market" ? 1.8 : 2)) return 0;
    amount = getPedestrianShopPayout(s, id, occupied);
  } else {
    amount = vehicleService[id](s);
    s.stats[counter[id]]++;
    if (id === "evCharger") recordDailyMetric(s, { evCharged: 1 });
    recordContractProgress(s, "special", 1);
  }
  addCash(s, amount);
  recordFacilityTransaction(s, id, amount);
  if (id === "carWash" || id === "evCharger") tryResolveCrossSellCombo(s, id);
  return amount;
}

export class ServiceVisit {
  readonly id: FacilityId;
  phase: "idle" | "arrival" | "service" | "exit" = "idle";
  progress = 0;
  model: "ev_sedan" | "ev_suv" = "ev_sedan";
  private delay = 0;
  constructor(id: FacilityId) {
    this.id = id;
    this.reset();
  }
  reset() {
    this.phase = "idle";
    this.progress = 0;
    this.delay = {
      market: 1,
      highwayCafe: 4,
      carWash: 2,
      tireService: 5,
      evCharger: 8,
    }[this.id];
  }
  get walking() {
    return this.id === "market" || this.id === "highwayCafe";
  }
  private interval(s: RuntimeGameState) {
    const d = getStationExpansionDef(s.stationExpansion);
    const visits = {
      market: 2.6 * d.trafficMult,
      highwayCafe: 2 * d.trafficMult,
      carWash: 1.8 * d.carWashSlotCount,
      tireService: 1.5 * d.tireSlotCount,
      evCharger: 1.4 * d.evSlotCount,
    };
    return (
      60 /
      (visits[this.id] *
        getFacilityFlowMultiplier(s, this.id) *
        (this.walking ? 1 : getFacilityServiceSpeedMultiplier(s)))
    );
  }
  tick(s: RuntimeGameState, dt: number, travelSec?: number): number {
    const id = this.id;
    if (!s.facilities[id]) {
      if (this.phase !== "idle") this.reset();
      return 0;
    }
    this.delay -= dt;
    if (this.phase === "idle") {
      if (
        this.delay > 0 ||
        ((id === "market" || id === "highwayCafe") &&
          isSupplyEmpty(s, supply[id]))
      )
        return 0;
      if (id === "evCharger")
        this.model = Math.random() < 0.4 ? "ev_suv" : "ev_sedan";
      this.phase = "arrival";
      this.delay = this.interval(s);
      return 0;
    }
    const seconds =
      this.phase === "service"
        ? this.walking
          ? 2
          : 5 / getFacilityServiceSpeedMultiplier(s)
        : Math.max(1.5, travelSec ?? (this.walking ? 3.2 : 5.2));
    this.progress = Math.min(1, this.progress + dt / seconds);
    if (this.progress < 1) return 0;
    this.progress = 0;
    if (this.phase === "service") {
      this.phase = "exit";
      return settle(s, id);
    }
    this.phase = this.phase === "arrival" ? "service" : "idle";
    return 0;
  }
}
