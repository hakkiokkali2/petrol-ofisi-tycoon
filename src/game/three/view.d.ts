import type { Operations } from "./operations";
import type { Duty } from "./staff";
import type { DeliveryFleet } from "./delivery";
import type { Bay } from "./bay";
import type { ServiceVisit } from "./services";
import type { Layout } from "./layout";
import type { StationNetwork } from "./traffic";
import type { RuntimeGameState, FacilityId } from "../../core/types";

export interface CustomerRuntimeRecord {
  id: string;
  token: string;
  name: string;
  profileId: string;
  profileLabel: string;
  ageGroup: "adult" | "senior" | "child";
  isLeader: boolean;
  groupId: string;
  groupSize: number;
  memberIndex: number;
  sourceKind: "parking" | "shop" | "airWater" | "greenPark" | "helipad" | "evCharger";
  linkedVehicleKey: string | null;
  vehicleModel: string;
  vehicleColorHex: number;
  plate?: string;
  traitLabel?: string;
  regularBadge?: string;
  rareLabel?: string;
  destination: string | null;
  activity: string;
  spentAmount: number;
  purchaseSuccess: boolean;
  fuelLiters: number;
  fuelType: string;
  fuelSpentAmount: number;
  carrying: string;
  leftItem: string;
  rightItem: string;
  micro: string;
  benchSlotId: string | null;
  x: number;
  y: number;
  z: number;
  yaw: number;
  height: number;
}

export function createView(
  canvas: HTMLCanvasElement | undefined,
  host: HTMLElement,
  bays: Bay[],
  visits: ServiceVisit[],
  fleet: DeliveryFleet,
  op: Operations,
  onShop: (id: FacilityId) => void,
  onPanel: (target: "prices" | "pumps") => void,
  onCustomer?: (snapshot: CustomerRuntimeRecord | null) => void,
  onDelivery?: (hit: import("./deliveryCard").DeliveryHitResult | null) => void,
  onInspect?: (target: import("./stationCard").StationCardTarget | null) => void,
): {
  edit(
    fn: (
      plan: Layout,
      prebuiltNet?: StationNetwork,
      excludeIds?: Set<string> | null,
    ) => unknown,
    onConfirmBuy?: (
      req: import("./buyPlacement").PurchasePlacementRequest,
      move: [number, number, number],
      prebuiltNet?: StationNetwork,
      excludeIds?: string[] | null,
    ) => import("./buyPlacement").BuyPlacementCommitResult,
  ): HTMLButtonElement;
  startBuyPlacement(
    req: import("./buyPlacement").PurchasePlacementRequest,
  ): boolean;
  isBuyPlacementActive(): boolean;
  update(
    dt: number,
    dark: number,
    employees: Duty[],
    state: RuntimeGameState,
  ): void;
  frameMs(fps: string): number;
  commitLayout(
    plan: Layout,
    committedNet: StationNetwork,
    structuralChange?: boolean,
  ): void;
  refreshLayout(): void;
  getNetwork(): StationNetwork;
  trackButton(card: HTMLElement): void;
  getCustomers(): readonly CustomerRuntimeRecord[];
  getStaff?(): readonly ReturnType<typeof import('./staffCard').staffRecord>[];
  getDeliveryTrucks(): import("./deliveryCard").DeliveryTruckSet;
  projectWorld(x: number, y: number, z: number, out: [number, number]): boolean;
  setSelectedCustomerId(id: string | null): void;
  clearTransientVisuals?(): void;
  resetSamples(): void;
  reset(all?: boolean, near?: boolean): void;
  magnify(f: number): void;
  diagnostics(): Record<string, unknown>;
};
