import type { EventBus, GameEvents } from "../../core/eventBus";
import { applySupplyDelivery, getMaxFuelCapacity } from "../../core/economy";
import { FUEL_TYPE_LIST } from "../../core/config";
import type { RuntimeGameState } from "../../core/types";

export class DeliveryFleet {
  fuel?: GameEvents["tanker:dispatch"];
  supply?: GameEvents["supply:dispatch"];
  fuelTime = 0;
  supplyTime = 0;
  readonly state: RuntimeGameState;
  readonly bus: EventBus;
  constructor(state: RuntimeGameState, bus: EventBus) {
    this.state = state;
    this.bus = bus;
    bus.on("tanker:dispatch", (order) => {
      this.fuel = order;
      this.fuelTime = this.supply ? approachOffset(this.supplyTime) : 0;
      state.tankerActive = true;
      state.tankerStage = "arriving";
      state.prepaidFuel = order.deliveries;
    });
    bus.on("supply:dispatch", (order) => {
      this.supply = order;
      this.supplyTime = this.fuel ? approachOffset(this.fuelTime) : 0;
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
  tick(dt: number) {
    const { state: s, bus } = this;
    if (this.fuel) {
      this.fuelTime += dt;
      if (this.fuelTime >= 4 && s.tankerStage === "arriving")
        s.tankerStage = "refilling";
      if (this.fuelTime >= 7 && s.prepaidFuel) {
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
      if (this.fuelTime >= 11) {
        this.fuel = undefined;
        s.tankerActive = false;
        s.tankerStage = "idle";
        bus.emit("state:changed");
      }
    }
    if (this.supply) {
      this.supplyTime += dt;
      if (this.supplyTime >= 7 && s.prepaidSupplies) {
        applySupplyDelivery(s, s.prepaidSupplies);
        s.prepaidSupplies = undefined;
        bus.emit("supply:delivered", { target: this.supply.target });
        bus.emit("state:changed");
      }
      if (this.supplyTime >= 11) {
        this.supply = undefined;
        s.supplyTruckActive = false;
        bus.emit("state:changed");
      }
    }
  }
}

// Reserve the shared approach while the first truck turns into its bay.
function approachOffset(otherTime: number) {
  return otherTime < 4 ? otherTime - 4 : otherTime - 11;
}
