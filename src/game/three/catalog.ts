import { recordVehicleCatalogVisit } from "../../core/economy";
import { normalizeGallery, VEHICLE_LABELS } from "../../core/vehicleGallery";
import type { VisitLook } from "./visitLook.js";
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
  creditModel(state, bus, catalogId(kind), { base: kind, bodyId: null });
}
export function creditModel(
  state: RuntimeGameState,
  bus: EventBus,
  id: VehicleCatalogId | undefined,
  look?: Pick<VisitLook, "bodyId" | "base">,
) {
  const model = look?.bodyId || look?.base || id;
  if (!model || !Object.hasOwn(VEHICLE_LABELS, model)) return;
  const gallery = state.vehicleGallery3d ??= normalizeGallery(undefined, state.vehicleCatalog);
  const reward = id ? recordVehicleCatalogVisit(state, id, false).reward : 0;
  const entry = gallery[model];
  if (entry) {
    entry.count++;
    if (reward) bus.emit("toast", { text: `Koleksiyon bonusu +${reward} TL`, tone: "gold" });
    return;
  }
  gallery[model] = { unlocked: true, count: 1, firstSeenDay: state.dayCount };
  state.dailyTracker.newVehiclesUnlocked++;
  bus.emit("catalog:unlocked", { id: model, name: VEHICLE_LABELS[model], reward });
}
