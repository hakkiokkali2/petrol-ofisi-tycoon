import { recordVehicleCatalogVisit } from "../../core/economy";
import type { EventBus } from "../../core/eventBus";
import type {
  VehicleKind,
  RuntimeGameState,
  VehicleCatalogId,
} from "../../core/types";
const mapping: Record<VehicleKind, VehicleCatalogId> = {
  sedan: "sedan",
  suv: "suv",
  taxi: "taxi",
  ev: "ev_sedan",
  vip: "supercar",
  truck: "tir",
  courier: "van",
  minibus: "van",
  bus: "van",
  police: "sedan",
  influencer: "sedan",
  ambulance: "van",
};
export function catalogId(kind: VehicleKind) {
  return mapping[kind];
}
export function creditDiscovery(
  state: RuntimeGameState,
  bus: EventBus,
  kind: VehicleKind,
) {
  creditModel(state, bus, catalogId(kind));
}
export function creditModel(
  state: RuntimeGameState,
  bus: EventBus,
  id: VehicleCatalogId,
) {
  const entry = recordVehicleCatalogVisit(state, id);
  if (entry.newlyUnlocked)
    bus.emit("catalog:unlocked", {
      id,
      name: entry.def.name,
      reward: entry.reward,
    });
}
