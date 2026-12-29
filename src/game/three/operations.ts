import { items, resolve } from "./layout";
import { SHOPS, PUMP_SITES } from "./sites";
import { Traffic } from "./traffic";
import { settle } from "./services";
import type { RuntimeGameState, VehicleCatalogId } from "../../core/types";
import type { EventBus } from "../../core/eventBus";
import type { Bay } from "./bay";
import { creditModel } from "./catalog";
import {
  FUEL_THEFT_MIN_INTERVAL_SEC,
  FUEL_THEFT_MAX_INTERVAL_SEC,
} from "../../core/config";
import {
  isSpecialCustomer,
  isPriorityVehicle,
  isGodMode,
  isSupplyEmpty,
  addCash,
  adjustStarRating,
  awardFuelTheftCaught,
  consumeSupply,
  getAirWaterFee,
  getBreakdownIntervalMultiplier,
  getDinerOrderPayout,
  getHelipadVipPayout,
  getMotelCapacity,
  getParkingFee,
  getRearFacilityServiceReward,
  getRepairBonus,
  getSpillCleanBonus,
  recordContractProgress,
  recordDailyMetric,
  getValetTurnoverMultiplier,
} from "../../core/economy";

export const places = {
  fuelSilo: [-10, -41, "Yakıt Silosu"],
  driverRest: [-20, -41, "Sürücü Molası"],
  detailGarage: [-30, -41, "Detay Garajı"],
  greenPark: [-40, -41, "Park"],
  motel: [46, -18, "Motel"],
  diner: [46, -4, "Lokanta"],
  helipad: [46, 11, "Helikopter"],
  parkingLot: [30, 16, "Otopark"],
  airWater: [26, 30, "Hava ve Su"],
} as const;
type Site = keyof typeof places;
export const sites = Object.keys(places) as Site[];
export function level(s: RuntimeGameState, id: Site) {
  switch (id) {
    case "parkingLot":
    case "airWater":
      return s.upgrades[id];
    case "motel":
    case "diner":
    case "helipad":
      return s.eastWingUnlocked ? s.hospitality[id] : 0;
    default:
      return s.rearLandUnlocked ? s.rearFacilities[id] : 0;
  }
}
const interval: Record<Site, number> = {
  fuelSilo: 11,
  driverRest: 10,
  detailGarage: 9,
  greenPark: 9,
  motel: 12,
  diner: 10,
  helipad: 36,
  parkingLot: 28,
  airWater: 13,
};
function clock() {
  return sites.map((id, i) => ({ id, time: -i * 0.75, visits: 0 }));
}
export class Operations {
  reveal?: { x: number; z: number; y: number; until: number };
  readonly traffic = new Traffic();
  parked: {
    slot: number;
    lane: number;
    model: string;
    time: number;
    duration: number;
    destination: "market" | "highwayCafe";
  }[] = [];
  time = 0;
  buses = 0;
  broken = -1;
  repairProgress = 0;
  spill = false;
  thief = -1;
  cycles = clock();
  private faultAt = 51;
  private spillAt = 38;
  private theftAt = FUEL_THEFT_MIN_INTERVAL_SEC;
  private faultAge = 0;
  private spillAge = 0;
  private chase = 0;
  readonly state: RuntimeGameState;
  readonly bus: EventBus;
  readonly bays: Bay[];
  constructor(s: RuntimeGameState, bus: EventBus, bays: Bay[]) {
    this.state = s;
    this.bus = bus;
    this.bays = bays;
    const reset = () => {
      this.traffic.reset();
      this.reveal = undefined;
      this.time =
        this.buses =
        this.repairProgress =
        this.faultAge =
        this.spillAge =
        this.chase =
          0;
      this.broken = this.thief = -1;
      this.spill = false;
      this.parked = [];
      this.cycles = clock();
      this.faultAt = 51;
      this.spillAt = 38;
      this.theftAt = FUEL_THEFT_MIN_INTERVAL_SEC;
      for (const b of bays) b.broken = false;
    };
    bus.on("scene:giftReveal", ({ id, kind, pumpIndex }) => {
      const shop =
        kind === "facility" ? SHOPS[id as keyof typeof SHOPS] : undefined;
      const pump = kind === "pump" ? PUMP_SITES[pumpIndex ?? 0] : undefined;
      const key = kind === "pump" ? "pump" + (pumpIndex ?? 0) : (id ?? kind);
      const pos = resolve(
        s.layout3d?.current.moves ?? {},
        items[key] ? key : "office",
      );
      this.reveal = {
        x: pos.x,
        z: pos.z,
        y: shop
          ? shop.height + 1.5
          : pump
            ? 6.1
            : kind === "office"
              ? 10
              : id === "motel"
                ? 5 + Math.ceil(s.hospitality.motel / 2) * 3
                : 6,
        until: this.time + 3,
      };
    });
    bus.on("decision:spawnBuses", (n) => (this.buses += n));
    bus.on("game:reset", reset);
    bus.on("game:branchExpanded", reset);
    bus.on("supply:delivered", () => creditModel(s, bus, "supply_truck"));
  }
  notify(text: string, warn = false) {
    this.bus.emit("toast", { text, tone: warn ? "warn" : "success" });
    this.bus.emit("state:changed");
  }
  repair(index: number, step = 0.34, manual = true) {
    if (this.broken < 0 || this.broken !== index) return;
    this.repairProgress += step;
    if (this.repairProgress < 1) return;
    this.broken = -1;
    this.repairProgress = 0;
    for (const b of this.bays) b.broken = false;
    const s = this.state;
    s.stats.pumpsRepaired++;
    addCash(s, getRepairBonus(s));
    if (manual) adjustStarRating(s, 0.06);
    recordContractProgress(s, "special", 1);
    this.notify("Pompa tekrar çalışıyor");
  }
  clean() {
    if (!this.spill) return;
    this.spill = false;
    const s = this.state;
    s.stats.spillsCleaned++;
    const amount = getSpillCleanBonus(s);
    addCash(s, amount);
    adjustStarRating(s, 0.08);
    recordContractProgress(s, "special", 1);
    this.bus.emit("spill:cleaned", { amount });
    this.notify("Zemin temizlendi");
  }
  parkingExit(b: Bay) {
    return b.phase === "exit" && b.parking;
  }
  departing(b: Bay) {
    if (
      !b.heavy &&
      b.order &&
      !isGodMode(this.state) &&
      !isPriorityVehicle(b.order.kind) &&
      !isSpecialCustomer(b.order.kind) &&
      !["truck", "bus"].includes(b.order.kind) &&
      this.time >= this.theftAt &&
      this.thief < 0
    ) {
      this.thief = b.index;
      this.chase = 0;
      this.theftAt =
        this.time +
        FUEL_THEFT_MIN_INTERVAL_SEC +
        Math.random() *
          (FUEL_THEFT_MAX_INTERVAL_SEC - FUEL_THEFT_MIN_INTERVAL_SEC);
      this.notify("Kaçan aracı yakala!", true);
      return;
    }
    const s = this.state;
    if (
      s.upgrades.parkingLot &&
      !b.heavy &&
      Math.sign(resolve(s.layout3d?.current.moves ?? {}, "pump" + b.pump).x) ===
        Math.sign(s.layout3d?.current.moves.parkingLot?.[0] ?? 30) &&
      !this.bays.some(
        (other) =>
          other !== b &&
          [0, 1, 6, 7].includes(other.index) &&
          other.phase === "exit" &&
          other.progress < 0.67,
      ) &&
      !this.parked.some((p) => p.time < 5)
    ) {
      const slot = [0, 1, 2, 3, 4, 5]
        .slice(0, 1 + s.upgrades.parkingLot)
        .find((j) => !this.parked.some((p) => p.slot === j));
      if (slot !== undefined) {
        b.parking = true;
        this.parked.push({
          lane: b.index,
          slot,
          model: b.model,
          time: 0,
          duration: Math.max(16, 28 / getValetTurnoverMultiplier(s)),
          destination:
            s.facilities.highwayCafe && (!s.facilities.market || slot % 2)
              ? "highwayCafe"
              : "market",
        });
      }
    }
  }
  catch(autoCaught = false) {
    if (this.thief < 0) return;
    this.thief = -1;
    const amount = awardFuelTheftCaught(this.state);
    this.bus.emit("security:theftCaught", { amount, autoCaught });
    this.notify("Araç durduruldu");
  }
  tick(dt: number) {
    const s = this.state;
    this.time += dt;
    if (this.reveal && this.time >= this.reveal.until) this.reveal = undefined;
    const active = (role: string) =>
      s.staffOps.restingSec > 0
        ? 0
        : s.staffRoster.filter((m) => m.role === role && m.status === "working")
            .length;
    if (this.thief >= 0) {
      this.chase += dt;
      if (this.chase >= 1.2 && active("security")) this.catch(true);
      else if (this.bays[this.thief]?.phase !== "exit") this.thief = -1;
    }
    if (
      this.broken < 0 &&
      s.stats.carsServed >= 3 &&
      this.time >= this.faultAt
    ) {
      const free = this.bays.filter(
        (b) =>
          b.index < 6 &&
          b.enabled(s) &&
          this.bays.every(
            (x) => x.heavy || x.pump !== b.index || x.phase === "idle",
          ),
      );
      if (free.length) {
        this.broken = free[Math.floor(Math.random() * free.length)].index;
        this.faultAge = 0;
        for (const b of this.bays)
          b.broken = !b.heavy && b.pump === this.broken;
        this.notify(
          "Pompa " + (this.broken + 1) + " arızalı · Onarmak için dokun",
          true,
        );
        this.faultAt =
          this.time +
          (46 + Math.random() * 28) * getBreakdownIntervalMultiplier(s);
      }
    }
    if (!this.spill && s.stats.carsServed >= 2 && this.time >= this.spillAt) {
      this.spill = true;
      this.spillAge = 0;
      this.spillAt = this.time + 38 + Math.random() * 17;
    }
    if (this.spill || this.broken >= 0) {
      const tech = active("technician"),
        mgr = active("manager");
      this.faultAge += dt;
      this.spillAge += dt;
      if (tech + mgr) {
        if (
          this.broken >= 0 &&
          this.faultAge > Math.max(1.2, 3.5 - tech * 0.45)
        )
          this.repair(
            this.broken,
            dt * (0.12 + mgr * 0.05 + tech * 0.08),
            false,
          );
        else if (this.spill && this.spillAge > Math.max(1.8, 6 - tech * 0.7))
          this.clean();
      }
    }
    let leaving = this.parked.some((p) => p.time >= p.duration);
    for (const p of this.parked) {
      // Exits share the bend before the access road. Reserve it through the last axle.
      if (p.time < p.duration && p.time + dt >= p.duration) {
        if (leaving) continue;
        leaving = true;
      }
      if (p.time === 0 && this.traffic.blocked(this.bays[p.lane])) continue;
      const prev = p.time;
      p.time += dt;
      if (prev < 10 && p.time >= 10 && s.facilities[p.destination]) {
        const amount = settle(s, p.destination, this.parked.length);
        if (amount)
          this.bus.emit("facility:serviceComplete", {
            facility: p.destination,
            amount,
          });
      }
      if (prev < p.duration && p.time >= p.duration) {
        addCash(s, getParkingFee(s));
        this.bus.emit("state:changed");
      }
    }
    if (this.parked.length)
      this.parked = this.parked.filter((p) => p.time < p.duration + 4);
    for (const c of this.cycles) {
      if (c.id === "parkingLot") continue;
      const id = c.id,
        lv = level(s, id);
      if (!lv) continue;
      const prev = c.time;
      c.time += dt;
      if (prev < 5 && c.time >= 5) {
        if (id === "diner" && isSupplyEmpty(s, "dinerStock")) {
          c.time = 4.99;
          continue;
        }
        this.serve(id);
        c.visits++;
      }
      let seconds = Math.max(8, interval[id] - (lv - 1) * 0.65);
      if (id === "helipad") seconds = Math.max(24, 36 - (lv - 1) * 4.5);
      if (id === "diner" && s.activeEvent?.id === "biker_convoy")
        seconds *= 0.85;
      if (c.time >= seconds) c.time -= seconds;
    }
  }
  private serve(id: Site) {
    const s = this.state;
    let amount = 0,
      model: VehicleCatalogId | undefined;
    switch (id) {
      case "motel":
        s.motelGuestsCheckedIn = Math.min(
          getMotelCapacity(s),
          s.motelGuestsCheckedIn + 1,
        );
        model = "camper";
        break;
      case "diner":
        if (!consumeSupply(s, "dinerStock", 2.5)) return;
        amount = getDinerOrderPayout(s);
        model = s.activeEvent?.id === "biker_convoy" ? "motorcycle" : "beetle";
        break;
      case "helipad":
        amount = getHelipadVipPayout(s);
        model = "helicopter";
        break;
      case "airWater":
        amount = getAirWaterFee(s);
        adjustStarRating(s, 0.015);
        break;
      case "parkingLot":
        return;
      default:
        amount = getRearFacilityServiceReward(s, id);
    }
    if (model) creditModel(s, this.bus, model);
    if (amount > 0) {
      addCash(s, amount);
      recordDailyMetric(s, {
        facilityName: places[id][2],
        facilityRevenue: amount,
        carsServed: id === "greenPark" || id === "airWater" ? 0 : 1,
      });
    }
    this.bus.emit("state:changed");
  }
}
