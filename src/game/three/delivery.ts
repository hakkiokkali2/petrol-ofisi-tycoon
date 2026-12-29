import type { EventBus, GameEvents } from "../../core/eventBus";
import { applySupplyDelivery, getMaxFuelCapacity } from "../../core/economy";
import { FUEL_TYPE_LIST } from "../../core/config";
import type { RuntimeGameState } from "../../core/types";
import { routeDuration, type CurveLike } from "./motion.js";

export class DeliveryFleet {
  fuel?: GameEvents["tanker:dispatch"];
  supply?: GameEvents["supply:dispatch"];
  fuelTime = 0;
  supplyTime = 0;
  fuelArrival = 4;
  fuelExit = 4;
  supplyArrival = 4;
  supplyExit = 4;
  readonly unloadDuration = 3;
  readonly state: RuntimeGameState;
  readonly bus: EventBus;
  constructor(state: RuntimeGameState, bus: EventBus) {
    this.state = state;
    this.bus = bus;
    bus.on("tanker:dispatch", (order) => {
      this.fuel = order;
      this.fuelTime = this.supply
        ? approachOffset(
            this.supplyTime,
            this.supplyArrival,
            this.supplyArrival + this.unloadDuration + this.supplyExit,
          )
        : 0;
      state.tankerActive = true;
      state.tankerStage = "arriving";
      state.prepaidFuel = order.deliveries;
    });
    bus.on("supply:dispatch", (order) => {
      this.supply = order;
      this.supplyTime = this.fuel
        ? approachOffset(
            this.fuelTime,
            this.fuelArrival,
            this.fuelArrival + this.unloadDuration + this.fuelExit,
          )
        : 0;
      state.supplyTruckActive = true;
      state.prepaidSupplies = order.deliveries;
    });
    const reset = () => {
      this.fuel = this.supply = undefined;
      this.fuelTime = this.supplyTime = 0;
      state.prepaidFuel = state.prepaidSupplies = undefined;
      state.tankerActive = state.supplyTruckActive = false;
      state.tankerStage = "idle";
    };
    bus.on("game:reset", reset);
    bus.on("game:branchExpanded", reset);
  }
  setRouteDurations(depot?: {
    fuel: { arrival: CurveLike; exit: CurveLike };
    supply: { arrival: CurveLike; exit: CurveLike };
  }) {
    if (!depot) return;
    // Scale tanker/supply timing from true route length (heavy truck profile),
    // while keeping total roundtrip crisp and bounded for gameplay.
    const clampTruck = (sec: number) => Math.max(4.4, Math.min(7.2, sec * 0.55));
    this.fuelArrival = clampTruck(
      routeDuration(depot.fuel.arrival, "heavy", "arrival"),
    );
    this.fuelExit = clampTruck(routeDuration(depot.fuel.exit, "heavy", "exit"));
    this.supplyArrival = clampTruck(
      routeDuration(depot.supply.arrival, "heavy", "arrival"),
    );
    this.supplyExit = clampTruck(
      routeDuration(depot.supply.exit, "heavy", "exit"),
    );
  }
  tick(dt: number) {
    const { state: s, bus } = this;
    if (this.fuel) {
      const unloadEnd = this.fuelArrival + this.unloadDuration;
      const total = unloadEnd + this.fuelExit;
      this.fuelTime += dt;
      if (this.fuelTime >= this.fuelArrival && s.tankerStage === "arriving")
        s.tankerStage = "refilling";
      if (this.fuelTime >= unloadEnd && s.prepaidFuel) {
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
      if (this.fuelTime >= total) {
        this.fuel = undefined;
        s.tankerActive = false;
        s.tankerStage = "idle";
        bus.emit("state:changed");
      }
    }
    if (this.supply) {
      const unloadEnd = this.supplyArrival + this.unloadDuration;
      const total = unloadEnd + this.supplyExit;
      this.supplyTime += dt;
      if (this.supplyTime >= unloadEnd && s.prepaidSupplies) {
        applySupplyDelivery(s, s.prepaidSupplies);
        s.prepaidSupplies = undefined;
        bus.emit("supply:delivered", { target: this.supply.target });
        bus.emit("state:changed");
      }
      if (this.supplyTime >= total) {
        this.supply = undefined;
        s.supplyTruckActive = false;
        bus.emit("state:changed");
      }
    }
  }
}

// Reserve the shared approach while the first truck turns into its bay.
function approachOffset(otherTime: number, arrivalSec: number, totalSec: number) {
  return otherTime < arrivalSec
    ? otherTime - arrivalSec
    : otherTime - totalSec;
}
