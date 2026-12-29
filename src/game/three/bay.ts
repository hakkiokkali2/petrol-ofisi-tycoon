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
  readonly index: number;
  constructor(index: number) {
    this.index = index;
  }
  reset() {
    this.parking = false;
    this.broken = this.assisted = false;
    this.phase = "idle";
    this.progress = 0;
    this.order = undefined;
    this.boosted = false;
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
  start(s: RuntimeGameState) {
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
    }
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
  tick(s: RuntimeGameState, dt: number, travelSec?: number) {
    if (!this.order || this.phase === "idle") return;
    const assisted = this.assisted && !this.heavy && s.staffOps.restingSec <= 0;
    const speed =
      this.phase === "fill"
        ? getBaseFillRatePerSec(s, assisted) * (this.heavy ? 1.45 : 1)
        : 1 /
          Math.max(
            1.5,
            travelSec ?? (this.heavy ? 8.2 : 5 + (this.index % 2) * 0.5),
          );
    this.progress = Math.min(1, this.progress + dt * speed);
    if (this.progress < 1) return;
    this.progress = 0;
    if (this.phase === "arrival") {
      this.phase = "fill";
      return;
    }
    if (this.phase === "exit") {
      this.phase = "idle";
      this.order = undefined;
      return;
    }
    this.phase = "exit";
    // Settle once at departure. Two simultaneous orders cannot sell the same liters.
    const { kind, fuel, liters } = this.order;
    const sold = Math.min(liters, Math.floor(s.fuels[fuel]));
    if (sold < 1) return;
    const amount = this.heavy
      ? getHeavyTruckRevenue(s, sold)
      : getFuelRevenueForVehicle(s, kind, fuel, sold);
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
}

export function dispatchNext(s: RuntimeGameState, bays: Bay[], next: number) {
  for (let offset = 0; offset < bays.length; offset++) {
    const b = bays[(next + offset) % bays.length];
    if (b.phase !== "idle" || !b.enabled(s)) continue;
    b.start(s);
    if (b.order) return b.index;
  }
  return -1;
}
