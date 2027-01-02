import { createStreetGroups, stepStreetGroups } from "./sidewalkCrowd";
import { center, orderPart, vipSeconds } from "../../core/serviceOrders";
import { roadConflict } from "./ambientTraffic.js";
import { items, resolve, transform } from "./layout";
import { SHOPS, PUMP_SITES, frontage } from "./sites";
import { Traffic, type StationNetwork } from "./traffic";
import { settle } from "./services";
import { StaffTaskEngine } from "./staff";
import type { RuntimeGameState, VehicleCatalogId } from "../../core/types";
import type { EventBus } from "../../core/eventBus";
import type { Bay } from "./bay";
import { creditModel } from "./catalog";
import { makeLook, nextVisitToken, type VisitLook } from "./visitLook.js";
import { customerHashUnit, resolveCustomerGroup } from "./customers.js";
import { chooseStop, splitVisitDurations } from "./visitChoice.js";
import { readyToLeave } from "./visitGestures.js";
import {
  createJourney,
  nextJourneyId,
  routeDuration,
  stepJourney,
  syncJourneyRoute,
  type VehicleJourney,
} from "./motion.js";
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
  getRosterRoleSpeedMultiplier,
  getDinerOrderPayout,
  getHelipadVipPayout,
  getMotelCapacity,
  getParkingFee,
  getRearFacilityServiceReward,
  getRepairBonus,
  getSpillCleanBonus,
  getTruckParkCapacity,
  isTruckParkUnlocked,
  recordContractProgress,
  recordDailyMetric,
  settleTruckParkVisit,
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
export type Site = keyof typeof places;
export const sites = Object.keys(places) as Site[];

export type VisitPhase = "arrival" | "queued" | "service" | "exit" | "complete";

export interface AirWaterCustomerState {
  visible: boolean;
  subPhase: "exitCar" | "checkUnit" | "checkTire" | "returnCar";
  localX: number;
  localZ: number;
  localYaw: number;
  stepDist: number;
  crouch: number;
  work: number;
  moving: boolean;
}

export interface ExtraFacilityVisit {
  id: string;
  siteId: Site;
  model: string;
  look?: VisitLook;
  phase: VisitPhase;
  elapsed: number;
  serviceElapsed: number;
  serviceDuration: number;
  waitingForStock: boolean;
  settled: boolean;
  settledAmount?: number;
  journey?: VehicleJourney;
  specialTime: number;
  customer?: AirWaterCustomerState;
}

export interface SiteCycle {
  id: Site;
  time: number;
  visits: number;
  demanded: number;
  accepted: number;
  serviced: number;
  completed: number;
  deferred: number;
  pendingDemand: number;
  waitingStock: boolean;
}

export type ParkingStage =
  | "transfer"
  | "walkOut"
  | "shopping"
  | "walkBack"
  | "parked"
  | "exit"
  | "complete";

export interface ParkedVehicle {
  id: string;
  vehicleToken?: string;
  look?: VisitLook;
  slot: number;
  lane: number;
  model: string;
  stage: ParkingStage;
  stageTime: number;
  time: number;
  duration: number;
  destination: "market" | "highwayCafe";
  transferDuration: number;
  walkDuration: number;
  shopDuration: number;
  dwellDuration: number;
  exitDuration: number;
  shopped: boolean;
  shopPurchaseSuccess?: boolean;
  shopSpentAmount?: number;
  fuelLiters?: number;
  fuelType?: string;
  fuelSpentAmount?: number;
  feePaid: boolean;
  bayReleased: boolean;
  journey?: VehicleJourney;
  walkProgress: number;
  pedestrianVisible: boolean;
  pedX: number;
  pedZ: number;
  pedYaw: number;
  pedStepDist: number;
  pedPathLength: number;
  groupExpected?: number;
  groupReturned?: number;
}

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

const MAX_ACTIVE_PER_ROAD_SITE = 3;
const MAX_ACTIVE_GLOBAL_ROAD_EXTRA = 42;
const MAX_PENDING_DEMAND_PER_SITE = 6;

function isRoadSite(id: Site) {
  return id !== "helipad" && id !== "greenPark" && id !== "parkingLot";
}

function modelForExtraSite(s: RuntimeGameState, id: Site): string {
  switch (id) {
    case "fuelSilo":
      return "supply_truck";
    case "driverRest": {
      const isNight = s.dayTimeHours >= 20 || s.dayTimeHours < 6;
      const tpLvl = s.truckPark?.level ?? 0;
      const tirChance = isNight || tpLvl >= 1 ? 0.8 : 0.6;
      return Math.random() < tirChance ? "tir" : "van";
    }
    case "detailGarage":
      return "supercar";
    case "motel":
      return "camper";
    case "airWater":
      return "sedan";
    case "diner":
      return s.activeEvent?.id === "biker_convoy" ? "motorcycle" : "beetle";
    case "helipad":
      return "helicopter";
    case "greenPark":
      return "walk";
    default:
      return "sedan";
  }
}

function clock(): SiteCycle[] {
  return sites.map((id, i) => ({
    id,
    time: -i * 0.75,
    visits: 0,
    demanded: 0,
    accepted: 0,
    serviced: 0,
    completed: 0,
    deferred: 0,
    pendingDemand: 0,
    waitingStock: false,
  }));
}

export class Operations {
  reveal?: { x: number; z: number; y: number; until: number };
  readonly traffic = new Traffic();
  streetBoard?: ReturnType<typeof resolve>;
  streetGroups = createStreetGroups();
  readonly staffTasks = new StaffTaskEngine();
  parked: ParkedVehicle[] = [];
  extraVisits: ExtraFacilityVisit[] = [];
  time = 0;
  buses = 0;
  broken = -1;
  repairProgress = 0;
  spill = false;
  thief = -1;
  cycles: SiteCycle[] = clock();
  private net?: StationNetwork;
  private spawnCursor = 0;
  private faultAt = 51;
  private spillAt = 38;
  private theftAt = FUEL_THEFT_MIN_INTERVAL_SEC;
  private faultAge = 0;
  private spillAge = 0;
  private chase = 0;
  private knownPumpCount = 1;
  private readonly pumpWarrantyUntil = new Float64Array(6);
  readonly state: RuntimeGameState;
  readonly bus: EventBus;
  readonly departures: Bay[] = [];
  readonly bays: Bay[];
  constructor(s: RuntimeGameState, bus: EventBus, bays: Bay[]) {
    this.state = s;
    this.bus = bus;
    this.bays = bays;
    const reset = () => {
      this.traffic.reset();
      this.streetGroups = createStreetGroups();
      this.staffTasks.reset();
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
      this.extraVisits = [];
      this.cycles = clock();
      this.faultAt = 51;
      this.spillAt = 38;
      this.theftAt = FUEL_THEFT_MIN_INTERVAL_SEC;
      this.knownPumpCount = Math.max(1, s.upgrades.pumps);
      this.pumpWarrantyUntil.fill(0);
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
  staffPath(x: number, z: number, tx: number, tz: number) {
    return this.net?.pedestrianPath?.("", [x,z], [tx,tz]);
  }
  getParkingPedPath(p: Pick<ParkedVehicle, "slot" | "destination">) {
    const moves = this.state.layout3d?.current.moves ?? {};
    return this.parkingPedPath(p, moves);
  }
  private parkingPedPath(
    p: Pick<ParkedVehicle, "slot" | "destination">,
    moves: Record<string, [number, number, number]>,
  ) {
    // Driver-side door beside the parked vehicle -> storefront entry door.
    const slotDoor = transform(
      moves,
      "parkingLot",
      23.4 + p.slot * 2.64 - 1.12,
      16.0,
    );
    const [fx, fz] = frontage(p.destination);
    const shopDoor = transform(moves, p.destination, fx, fz);
    const fromPt: [number, number] = [slotDoor[0], slotDoor[1]];
    const toPt: [number, number] = [shopDoor[0], shopDoor[1]];
    if (this.net?.pedestrianPath) {
      return this.net.pedestrianPath(
        "park:" + p.slot + "->" + p.destination,
        fromPt,
        toPt,
        p.slot,
      );
    }
    const dist = Math.max(0.5, Math.hypot(toPt[0] - fromPt[0], toPt[1] - fromPt[1]));
    return {
      points: [fromPt, toPt] as [number, number][],
      length: dist,
      sample(d: number, reverse = false) {
        const clamped = Math.max(0, Math.min(dist, d));
        const f = reverse ? 1 - clamped / dist : clamped / dist;
        const dx = reverse ? fromPt[0] - toPt[0] : toPt[0] - fromPt[0];
        const dz = reverse ? fromPt[1] - toPt[1] : toPt[1] - fromPt[1];
        return {
          x: fromPt[0] + (toPt[0] - fromPt[0]) * f,
          z: fromPt[1] + (toPt[1] - fromPt[1]) * f,
          yaw: Math.atan2(dx, dz),
        };
      },
    };
  }
  setNetwork(net?: StationNetwork, movesOverride?: Record<string, [number, number, number]>) {
    if (!net || net === this.net) return;
    const hadNet = Boolean(this.net);
    this.net = net;
    const rev = net.revision ?? 0;
    if (hadNet) this.traffic.onLayoutChanged();
    for (const v of this.extraVisits) {
      if (!v.journey) continue;
      const pair = net.extra[v.siteId];
      if (!pair) continue;
      const curve = v.phase === "exit" ? pair.exit : pair.arrival;
      syncJourneyRoute(v.journey, curve, rev, undefined, net);
    }
    const moves = movesOverride ?? this.state.layout3d?.current.moves ?? {};
    this.streetBoard = resolve(moves, "board");
    for (const p of this.parked) {
      const pair = net.parking(p);
      p.transferDuration = routeDuration(pair.arrival, p.model, "transfer");
      p.exitDuration = routeDuration(pair.exit, p.model, "exit");
      const pedPath = this.parkingPedPath(p, moves);
      p.pedPathLength = pedPath.length;
      p.walkDuration = Math.max(1.5, pedPath.length / 1.75);
      if (p.stage === "walkOut" || p.stage === "walkBack") {
        const reverse = p.stage === "walkBack";
        p.stageTime = (reverse ? 1 - p.walkProgress : p.walkProgress) * p.walkDuration;
        const dist = reverse
          ? (1 - p.walkProgress) * pedPath.length
          : p.walkProgress * pedPath.length;
        const pos = pedPath.sample(dist, reverse);
        p.pedX = pos.x;
        p.pedZ = pos.z;
        p.pedYaw = pos.yaw;
      }
      if (p.journey && (p.stage === "transfer" || p.stage === "exit")) {
        const curve = p.stage === "exit" ? pair.exit : pair.arrival;
        syncJourneyRoute(p.journey, curve, rev, undefined, net);
      }
    }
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
      this.notify("Yakıt hırsızlığı! Güvenlik görevlisi müdahale edebilir.", true);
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
          !other.parking &&
          [0, 1, 6, 7].includes(other.index) &&
          other.phase === "exit" &&
          other.progress < 0.67,
      ) &&
      !this.parked.some((p) => p.stage === "transfer" && p.stageTime < 4)
    ) {
      const slot = [0, 1, 2, 3, 4, 5]
        .slice(0, 1 + s.upgrades.parkingLot)
        .find((j) => !this.parked.some((p) => p.slot === j));
      if (slot !== undefined) {
        const pair = this.net?.parking({ lane: b.index, slot });
        if (pair?.arrival.routeMeta?.blocked || pair?.exit.routeMeta?.blocked) return;
        const moves = s.layout3d?.current.moves ?? {};
        const visitLook =
          b.look ?? makeLook(b.txId || nextVisitToken("park"), b.vehicleModel);
        const groupInfo = resolveCustomerGroup(visitLook.token, b.vehicleModel, {
          sourceKind: "parking",
          bodyId: visitLook.bodyId,
        });
        const openStops: Array<"market" | "highwayCafe"> = [];
        for (const cand of ["market", "highwayCafe"] as const) {
          if (
            (s.facilities[cand] ?? 0) >= 1 &&
            !this.net?.pendingPlacement?.has(cand) &&
            !this.parkingPedPath({ slot, destination: cand }, moves).blocked
          ) {
            openStops.push(cand);
          }
        }
        const chosenStop = chooseStop(
          openStops,
          groupInfo.traits,
          customerHashUnit(visitLook.token + ":9h:stop"),
        );
        const destination: "market" | "highwayCafe" = chosenStop ?? "market";
        const id = nextJourneyId("park");
        const transferJourney = createJourney({
          id: id + "-transfer",
          model: b.model,
          phase: "transfer",
          route: pair?.arrival ?? null,
          mode: "transfer",
          layoutRevision: this.net?.revision ?? 0,
          fallbackDuration: 9.28,
        });
        const exitDuration = pair
          ? routeDuration(pair.exit, b.model, "exit")
          : 17.74;
        const pedPath = this.parkingPedPath({ slot, destination }, moves);
        const rawWalkDuration = Math.max(1.5, pedPath.length / 1.75);
        const shopDuration = 2.0;
        const rawDwellDuration = Math.max(1.0, 5.0 / getValetTurnoverMultiplier(s));
        const split = splitVisitDurations(rawWalkDuration, rawDwellDuration, groupInfo.traits);
        const walkDuration = split.walkDuration;
        const dwellDuration = split.dwellDuration;
        const hasShop = Boolean(chosenStop);
        b.parking = true;
        b.journey = undefined;
        const preExitDuration =
          transferJourney.duration +
          (hasShop ? walkDuration * 2 + shopDuration : 0) +
          dwellDuration;
        const doorStart = pedPath.sample(0, false);

        this.parked.push({
          id,
          vehicleToken: visitLook.token,
          look: visitLook,
          lane: b.index,
          slot,
          model: b.vehicleModel,
          stage: "transfer",
          stageTime: 0,
          time: 0,
          duration: preExitDuration,
          destination,
          transferDuration: transferJourney.duration,
          walkDuration,
          shopDuration,
          dwellDuration,
          exitDuration,
          shopped: false,
          shopPurchaseSuccess: false,
          shopSpentAmount: 0,
          fuelLiters: b.lastSoldLiters || 0,
          fuelType: b.lastSoldFuel || "",
          fuelSpentAmount: b.lastSoldAmount || 0,
          feePaid: false,
          bayReleased: false,
          journey: transferJourney,
          walkProgress: 0,
          pedestrianVisible: false,
          pedX: doorStart.x,
          pedZ: doorStart.z,
          pedYaw: doorStart.yaw,
          pedStepDist: 0,
          pedPathLength: pedPath.length,
          groupExpected: groupInfo.size,
          groupReturned: hasShop ? 0 : groupInfo.size,
        });
      }
    }
  }
  private catchThief() {
    if (this.thief < 0) return;
    this.thief = -1;
    const amount = awardFuelTheftCaught(this.state);
    this.bus.emit("security:theftCaught", { amount, autoCaught: true });
    this.notify("Araç durduruldu");
  }
  isPumpUnderWarranty(pumpIndex: number): boolean {
    if (pumpIndex < 0 || pumpIndex >= 6) return false;
    return this.time < this.pumpWarrantyUntil[pumpIndex];
  }
  getPumpWarrantyRemaining(pumpIndex: number): number {
    if (pumpIndex < 0 || pumpIndex >= 6) return 0;
    return Math.max(0, this.pumpWarrantyUntil[pumpIndex] - this.time);
  }
  private siteInterval(id: Site, lv: number) {
    let seconds = Math.max(8, interval[id] - (lv - 1) * 0.65);
    if (id === "helipad") seconds = Math.max(24, 36 - (lv - 1) * 4.5);
    if (id === "diner" && this.state.activeEvent?.id === "biker_convoy")
      seconds *= 0.85;
    if (id === "driverRest") {
      const isNight =
        this.state.dayTimeHours >= 20 || this.state.dayTimeHours < 6;
      const tpLvl = this.state.truckPark?.level ?? 0;
      if (isNight) seconds *= 0.72;
      if (tpLvl >= 1) seconds *= Math.max(0.65, 1 - tpLvl * 0.1);
      seconds = Math.max(6.5, seconds);
    }
    return seconds;
  }
  private canSpawnExtra(id: Site) {
    const perSite = this.extraVisits.filter((v) => v.siteId === id).length;
    if (!isRoadSite(id)) return perSite < 2;
    const pair=this.net?.extra[id];
    if(pair?.arrival.routeMeta?.blocked || pair?.exit.routeMeta?.blocked) return false;
    const maxForSite =
      id === "driverRest"
        ? Math.min(4, Math.max(MAX_ACTIVE_PER_ROAD_SITE, getTruckParkCapacity(this.state)))
        : MAX_ACTIVE_PER_ROAD_SITE;
    if (perSite >= maxForSite) return false;
    // Do not pile up extra cars at diner while stock is completely empty.
    if (
      id === "diner" &&
      isSupplyEmpty(this.state, "dinerStock") &&
      perSite >= 1
    ) {
      return false;
    }
    const globalRoad = this.extraVisits.filter((v) =>
      isRoadSite(v.siteId),
    ).length;
    return globalRoad < MAX_ACTIVE_GLOBAL_ROAD_EXTRA;
  }
  private spawnExtraVisit(c: SiteCycle) {
    const id = c.id;
    const model = modelForExtraSite(this.state, id);
    const visitId = nextJourneyId("extra-" + id);
    const road = isRoadSite(id);
    const route = road ? (this.net?.extra[id]?.arrival ?? null) : null;
    const journey = road
      ? createJourney({
          id: visitId + "-arrival",
          model,
          phase: "arrival",
          route,
          mode: "arrival",
          layoutRevision: this.net?.revision ?? 0,
          fallbackDuration: 3,
        })
      : undefined;
    const look = model === "walk" ? undefined : makeLook(visitId, model);
    this.extraVisits.push({
      id: visitId,
      siteId: id,
      model,
      look,
      phase: "arrival",
      elapsed: 0,
      serviceElapsed: 0,
      serviceDuration: id === "airWater" ? 4.2 : id === "driverRest" ? 5.2 : 2.0,
      waitingForStock: false,
      settled: false,
      journey,
      specialTime: 0,
    });
    c.accepted++;
  }
  tick(dt: number, net?: StationNetwork, pauseDemand = false) {
    if (net) this.setNetwork(net);
    const s = this.state;
    this.time += dt;
    if (net) stepStreetGroups(this.streetGroups, dt, this.traffic, this.streetBoard);
    if (this.reveal && this.time >= this.reveal.until) this.reveal = undefined;
    // Grant a 75-second breakdown-free warranty window to newly constructed pumps.
    const currentPumps = Math.max(1, Math.min(6, Math.floor(s.upgrades.pumps)));
    if (currentPumps > this.knownPumpCount) {
      for (let i = this.knownPumpCount; i < currentPumps; i++) {
        this.pumpWarrantyUntil[i] = this.time + 75;
      }
      this.knownPumpCount = currentPumps;
    } else if (currentPumps < this.knownPumpCount) {
      this.knownPumpCount = currentPumps;
    }
    const active = (role: string) =>
      s.staffRoster.filter((m) => m.role === role).length;
    if (this.thief >= 0) {
      this.chase += dt;
      if (this.chase >= 1.2 && s.staff.security > 0 && active("security")) this.catchThief();
      else if (this.bays[this.thief]?.phase !== "exit") {
        this.thief = -1;
        this.notify("Kaçak araç istasyondan ayrıldı.", true);
      }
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
          this.time >= this.pumpWarrantyUntil[b.index] &&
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
        const techMult = getRosterRoleSpeedMultiplier(s, "technician");
        const mgrMult = getRosterRoleSpeedMultiplier(s, "manager");
        if (
          this.broken >= 0 &&
          this.faultAge > Math.max(1.2, 3.5 - tech * 0.45 * techMult)
        )
          this.repair(
            this.broken,
            dt * (0.12 + mgr * 0.05 * mgrMult + tech * 0.08 * techMult),
            false,
          );
        else if (this.spill && this.spillAge > Math.max(1.8, 6 - tech * 0.7 * techMult))
          this.clean();
      }
    }

    // --- Parking Lot explicit multi-stage state machine ---
    let lotExitReserved = this.parked.some(
      (p) => p.stage === "exit" && (p.journey?.distance ?? 0) < 12,
    );
    for (const p of this.parked) {
      p.time += dt;
      p.stageTime += dt;

      if (p.stage === "transfer") {
        if (!p.journey) {
          const pair = this.net?.parking(p);
          p.journey = createJourney({
            id: p.id + "-transfer",
            model: p.model,
            phase: "transfer",
            route: pair?.arrival ?? null,
            mode: "transfer",
            layoutRevision: this.net?.revision ?? 0,
            fallbackDuration: p.transferDuration,
          });
        }
        const factor = this.traffic.speedFactor(p);
        const done = stepJourney(p.journey, dt, factor);
        if (done) {
          if (!p.bayReleased) {
            this.bays[p.lane]?.releaseFromParking();
            p.bayReleased = true;
          }
          p.journey = undefined;
          p.stageTime = 0;
          if (s.facilities[p.destination] && !this.getParkingPedPath(p).blocked) {
            p.stage = "walkOut";
            p.pedestrianVisible = true;
            p.walkProgress = 0;
          } else {
            p.stage = "parked";
            p.pedestrianVisible = false;
            p.walkProgress = 0;
          }
        }
      } else if (p.stage === "walkOut" || p.stage === "walkBack") {
        const reverse = p.stage === "walkBack";
        const pedPath = this.getParkingPedPath(p);
        if (pedPath.blocked) {
          p.stage = "parked";
          p.pedestrianVisible = false;
          p.groupReturned = p.groupExpected ?? 1;
          p.stageTime = 0;
          continue;
        }
        p.pedPathLength = pedPath.length;
        p.walkDuration = Math.max(1.5, pedPath.length / 1.75);
        const fraction = Math.min(1, p.stageTime / p.walkDuration);
        const sample = pedPath.sample(fraction * pedPath.length, reverse);
        if (this.traffic.pedestrianMustWait(sample.x, sample.z) ||
            roadConflict(this.time, sample.x, sample.z, Math.sin(sample.yaw), 1.75)) {
          p.stageTime -= dt;
          continue;
        }
        p.pedestrianVisible = true;
        p.walkProgress = reverse ? 1 - fraction : fraction;
        p.pedStepDist += dt * 1.75;
        p.pedX = sample.x;
        p.pedZ = sample.z;
        p.pedYaw = sample.yaw;
        if (reverse) {
          const expected = Math.max(1, p.groupExpected ?? 1);
          // Stagger companion boarding within the final 25% of walkBack without stalling departure.
          if (fraction >= 1) {
            p.groupReturned = expected;
          } else if (fraction >= 0.75) {
            p.groupReturned = Math.min(
              expected - 1,
              Math.floor(((fraction - 0.75) / 0.25) * expected),
            );
          }
        }
        if (fraction >= 1) {
          p.stage = reverse ? "parked" : "shopping";
          p.stageTime = 0;
          p.pedestrianVisible = false;
        }
      } else if (p.stage === "shopping") {
        p.pedestrianVisible = false;
        p.walkProgress = 1;
        if (p.stageTime >= p.shopDuration) {
          if (!p.shopped && s.facilities[p.destination]) {
            p.shopped = true;
            const amount = settle(s, p.destination, this.parked.length);
            p.shopPurchaseSuccess = amount > 0;
            p.shopSpentAmount = amount;
            if (amount) {
              this.bus.emit("facility:serviceComplete", {
                facility: p.destination,
                amount,
              });
            }
          }
          p.stage = "walkBack";
          p.stageTime = 0;
          p.pedestrianVisible = true;
          p.walkProgress = 1;
        }
      } else if (p.stage === "parked") {
        p.pedestrianVisible = false;
        const expected = Math.max(1, p.groupExpected ?? 1);
        const returned = p.groupReturned ?? expected;
        if (!readyToLeave(returned, expected)) {
          // Catch-up safeguard so a group can never deadlock off-camera or after layout edits
          if (p.stageTime >= 2.0) p.groupReturned = expected;
          continue;
        }
        if (p.stageTime >= p.dwellDuration) {
          if (lotExitReserved) continue;
          lotExitReserved = true;
          if (!p.feePaid) {
            p.feePaid = true;
            addCash(s, getParkingFee(s));
            this.bus.emit("state:changed");
          }
          const pair = this.net?.parking(p);
          p.journey = createJourney({
            id: p.id + "-exit",
            model: p.model,
            phase: "exit",
            route: pair?.exit ?? null,
            mode: "exit",
            layoutRevision: this.net?.revision ?? 0,
            fallbackDuration: p.exitDuration,
          });
          p.exitDuration = p.journey.duration;
          p.stage = "exit";
          p.stageTime = 0;
        }
      } else if (p.stage === "exit") {
        if (!p.journey) {
          const pair = this.net?.parking(p);
          p.journey = createJourney({
            id: p.id + "-exit",
            model: p.model,
            phase: "exit",
            route: pair?.exit ?? null,
            mode: "exit",
            layoutRevision: this.net?.revision ?? 0,
            fallbackDuration: p.exitDuration,
          });
        }
        const factor = this.traffic.speedFactor(p);
        const done = stepJourney(p.journey, dt, factor);
        if (done) {
          p.stage = "complete";
          p.journey = undefined;
        }
      }
    }
    if (this.parked.length) {
      this.parked = this.parked.filter((p) => p.stage !== "complete");
    }

    // --- Extra Facilities: step existing active visits FIRST, then spawn new demand ---
    // Stepping before spawning ensures traffic.step evaluates every new vehicle at progress=0
    // before it ever moves into the road (prevents spawn overlap & teleportation).
    const cycleBySite = new Map<Site, SiteCycle>();
    for (const c of this.cycles) {
      cycleBySite.set(c.id, c);
      if (c.id === "parkingLot") continue;
      if (!level(s, c.id)) {
        c.waitingStock = false;
        c.pendingDemand = 0;
        this.extraVisits = this.extraVisits.filter((v) => v.siteId !== c.id);
      }
    }

    // Step all active extra facility visits through arrival -> queued -> service -> exit -> complete.
    const inServiceBySite = new Set<Site>();
    for (const v of this.extraVisits) {
      if (v.phase === "service") inServiceBySite.add(v.siteId);
    }

    for (const v of this.extraVisits) {
      const c = cycleBySite.get(v.siteId)!;
      const road = isRoadSite(v.siteId);
      v.elapsed += dt;

      if (v.phase === "arrival") {
        if (road) {
          if (!v.journey) {
            v.journey = createJourney({
              id: v.id + "-arrival",
              model: v.model,
              phase: "arrival",
              route: this.net?.extra[v.siteId]?.arrival ?? null,
              mode: "arrival",
              layoutRevision: this.net?.revision ?? 0,
              fallbackDuration: 3,
            });
          }
          if (v.journey.elapsed <= 0 && this.traffic.blocked(v)) {
            v.journey.trafficFactor = 0;
            v.journey.actualSpeed = 0;
            continue;
          }
          const factor = this.traffic.speedFactor(v);
          const done = stepJourney(v.journey, dt, factor);
          if (done) {
            v.journey.actualSpeed = 0;
            v.phase = "queued";
            v.elapsed = 0;
          }
        } else {
          v.specialTime += dt;
          if (v.specialTime >= 3) {
            v.specialTime = 3;
            v.phase = "queued";
            v.elapsed = 0;
          }
        }
      }

      if (v.phase === "queued") {
        if (inServiceBySite.has(v.siteId)) continue;
        if (v.siteId === "diner" && isSupplyEmpty(s, "dinerStock")) {
          // Leave unpaid if the waiting car may be blocking its own delivery.
          if (this.traffic.supplyStalled || v.elapsed >= 45) {
            v.waitingForStock = false;
            v.phase = "exit";
            v.elapsed = 0;
            v.journey = undefined;
            continue;
          }
          v.waitingForStock = true;
          c.waitingStock = true;
          continue;
        }
        v.waitingForStock = false;
        c.waitingStock = false;
        v.phase = "service";
        v.elapsed = 0;
        v.serviceElapsed = 0;
        inServiceBySite.add(v.siteId);
        c.serviced++;
        continue;
      }

      if (v.phase === "service") {
        if(v.siteId==="detailGarage"){
          const c=center(s);
          if(!v.serviceElapsed){
            if(!c.vipProgress){
              c.vip=c.vipCount%Math.min(4,Math.max(1,s.rearFacilities.detailGarage));
              if(c.vip>=2 && !c.inventory[7])c.vip=1;
            }
            v.serviceDuration=vipSeconds[c.vip];
            v.serviceElapsed=c.vipProgress*v.serviceDuration;
          }
          c.vipProgress=Math.min(0.999999,(v.serviceElapsed+dt)/v.serviceDuration);
        }
        v.serviceElapsed += dt;
        if (!road) v.specialTime = 3 + Math.min(2, v.serviceElapsed);
        // Real Air & Water customer journey aligned with models/sites.js equipment island (x = -2.25) & car stop (0, 0).
        if (v.siteId === "airWater") {
          const se = v.serviceElapsed;
          const prevStep = v.customer?.stepDist ?? 0;
          if (se < 0.9) {
            const f = se / 0.9;
            v.customer = {
              visible: true,
              subPhase: "exitCar",
              localX: -1.05 + (-1.42 - -1.05) * f,
              localZ: 0.25 + (0.0 - 0.25) * f,
              localYaw: -Math.PI / 2,
              stepDist: prevStep + dt * 1.6,
              crouch: 0,
              work: 0,
              moving: true,
            };
          } else if (se < 2.0) {
            v.customer = {
              visible: true,
              subPhase: "checkUnit",
              localX: -1.42,
              localZ: 0.0,
              localYaw: -Math.PI / 2,
              stepDist: prevStep,
              crouch: 0,
              work: 0.85,
              moving: false,
            };
          } else if (se < 3.3) {
            const f = Math.min(1, (se - 2.0) / 0.45);
            const movingToTire = f < 1;
            v.customer = {
              visible: true,
              subPhase: "checkTire",
              localX: -1.42 + (-1.08 - -1.42) * f,
              localZ: 0.0 + 1.05 * f,
              localYaw: movingToTire ? 0.3 : Math.PI / 2,
              stepDist: prevStep + (movingToTire ? dt * 1.7 : 0),
              crouch: movingToTire ? 0 : 0.72,
              work: movingToTire ? 0.25 : 0.9,
              moving: movingToTire,
            };
          } else {
            const f = Math.min(1, (se - 3.3) / 0.9);
            v.customer = {
              visible: true,
              subPhase: "returnCar",
              localX: -1.08 + (-1.05 - -1.08) * f,
              localZ: 1.05 + (0.25 - 1.05) * f,
              localYaw: Math.PI,
              stepDist: prevStep + dt * 1.65,
              crouch: 0,
              work: 0,
              moving: true,
            };
          }
        }
        if (v.serviceElapsed >= v.serviceDuration) {
          if (v.customer) v.customer.visible = false;
          if (!v.settled) {
            const ok = this.serve(v.siteId, v.model, v.look);
            if (!ok) {
              // Diner stock ran out during service: hold explicitly in queued stock-wait state.
              v.phase = "queued";
              v.elapsed = 0;
              v.waitingForStock = true;
              c.waitingStock = true;
              inServiceBySite.delete(v.siteId);
              continue;
            }
            v.settled = true;
            c.visits++;
          }
          inServiceBySite.delete(v.siteId);
          v.phase = "exit";
          v.elapsed = 0;
          if (road) {
            v.journey = createJourney({
              id: v.id + "-exit",
              model: v.model,
              phase: "exit",
              route: this.net?.extra[v.siteId]?.exit ?? null,
              mode: "exit",
              layoutRevision: this.net?.revision ?? 0,
              fallbackDuration: 3,
            });
          } else {
            v.specialTime = 5;
          }
        }
      } else if (v.phase === "exit") {
        if (road) {
          if (!v.journey) {
            v.journey = createJourney({
              id: v.id + "-exit",
              model: v.model,
              phase: "exit",
              route: this.net?.extra[v.siteId]?.exit ?? null,
              mode: "exit",
              layoutRevision: this.net?.revision ?? 0,
              fallbackDuration: 3,
            });
          }
          const factor = this.traffic.speedFactor(v);
          const done = stepJourney(v.journey, dt, factor);
          if (done) {
            v.phase = "complete";
            v.journey = undefined;
            c.completed++;
          }
        } else {
          v.specialTime += dt;
          if (v.specialTime >= 8) {
            v.phase = "complete";
            c.completed++;
          }
        }
      }
    }

    if (this.extraVisits.length) {
      this.extraVisits = this.extraVisits.filter((v) => v.phase !== "complete");
    }

    // Decoupled demand generation with round-robin fairness so no site starves another.
    if (!pauseDemand) {
      const n = this.cycles.length;
      const start = this.spawnCursor % n;
      this.spawnCursor = (this.spawnCursor + 1) % n;
      for (let offset = 0; offset < n; offset++) {
        const c = this.cycles[(start + offset) % n];
        if (c.id === "parkingLot") continue;
        const lv = level(s, c.id);
        if (!lv || this.net?.pendingPlacement?.has(c.id)) continue;
        c.time += dt;
        const seconds = this.siteInterval(c.id, lv);
        while (c.time >= 0) {
          c.time -= seconds;
          c.demanded++;
          if (this.canSpawnExtra(c.id)) {
            this.spawnExtraVisit(c);
          } else {
            c.deferred++;
            c.pendingDemand = Math.min(
              MAX_PENDING_DEMAND_PER_SITE,
              c.pendingDemand + 1,
            );
          }
        }
        while (c.pendingDemand > 0 && this.canSpawnExtra(c.id)) {
          c.pendingDemand--;
          this.spawnExtraVisit(c);
        }
      }
    }

    for (const c of this.cycles) {
      c.waitingStock = this.extraVisits.some(
        (v) => v.siteId === c.id && v.waitingForStock,
      );
    }
    if (s.truckPark) {
      s.truckPark.overnightActive = this.extraVisits.filter(
        (v) => v.siteId === "driverRest" && (v.phase === "queued" || v.phase === "service"),
      ).length;
    }
  }
  private serve(id: Site, fixedModel?: string, look?: VisitLook): boolean {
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
        if (!consumeSupply(s, "dinerStock", 2.5)) return false;
        amount = getDinerOrderPayout(s);
        model =
          fixedModel === "motorcycle" || fixedModel === "beetle"
            ? fixedModel
            : s.activeEvent?.id === "biker_convoy"
              ? "motorcycle"
              : "beetle";
        break;
      case "helipad":
        amount = getHelipadVipPayout(s);
        model = "helicopter";
        break;
      case "airWater":
        amount = getAirWaterFee(s);
        adjustStarRating(s, 0.015);
        break;
      case "driverRest": {
        model = fixedModel === "tir" ? "tir" : "van";
        if (isTruckParkUnlocked(s)) {
          const res = settleTruckParkVisit(s);
          if (model || look) creditModel(s, this.bus, model, look);
          if (res.total > 0) {
            const chainLabel =
              res.chains.length > 1
                ? `Tır Parkı (${res.chains.join(" + ")})`
                : "Tır Parkı Mola";
            this.bus.emit("toast", {
              text: `${chainLabel} · +₺${res.total.toLocaleString("tr-TR")}`,
              tone: "success",
            });
          }
          this.bus.emit("state:changed");
          return true;
        }
        amount = getRearFacilityServiceReward(s, id);
        break;
      }
      case "parkingLot":
        return false;
      default:
        amount = getRearFacilityServiceReward(s, id);
        if(id==="detailGarage" && amount>0){
          const c=center(s);
          if(c.vip>=2 && c.inventory[7]){
            c.inventory[7]--;c.used[7]++;c.today.materials+=180;
            amount+=c.vip===2?4500:3500;
          }
          if(c.auto&&!c.manualParts.includes(7)&&c.levels.depot&&s.rearFacilities.detailGarage>=3&&c.inventory[7]<=1)orderPart(s,7);
          c.vipProgress=0;
          c.lastVip=amount;
          c.vipCount++;
          c.today.count++;
          c.today.sales+=amount;
        }
    }
    if (model || look) creditModel(s, this.bus, model, look);
    if (amount > 0) {
      addCash(
        s,
        amount,
        id === "detailGarage" || id === "airWater" ? "vehicleService" : "other",
      );
      recordDailyMetric(s, {
        facilityName: places[id][2],
        facilityRevenue: amount,
        carsServed: id === "greenPark" || id === "airWater" ? 0 : 1,
      });
    }
    this.bus.emit("state:changed");
    return true;
  }
}
