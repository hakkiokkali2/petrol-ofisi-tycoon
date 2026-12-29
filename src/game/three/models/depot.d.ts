import type { BuildingController } from "./shared.js";
import type {
  SupplyUnloadVisualState,
  TankerUnloadVisualState,
} from "../delivery";

export const DEPOT_WHEEL_RADIUS: number;

export interface DepotLogisticsAnchors {
  readonly tankerStopLocal: readonly [number, number];
  readonly tankerValveLocal: readonly [number, number, number];
  readonly depotManifoldLocal: readonly [number, number, number];
  readonly supplyStopLocal: readonly [number, number];
  readonly supplyRearLocal: readonly [number, number];
  readonly dockStagingLocal: readonly [number, number];
  readonly stockRackLocal: readonly [number, number];
}

export const DEPOT_LOGISTICS_ANCHORS: DepotLogisticsAnchors;

export interface DepotController extends BuildingController {
  apron: unknown;
  fuel: unknown;
  supply: unknown;
  fuelHose: {
    mesh: unknown;
    update(
      fuelVisual: TankerUnloadVisualState | null,
      reduced?: boolean,
      quality?: string,
      time?: number,
    ): boolean;
    isVisible(): boolean;
    segmentCount(): number;
    dispose(): void;
  };
  getLogisticsAnchors(): DepotLogisticsAnchors;
  updateFuelOperation(
    fuelVisual: TankerUnloadVisualState | null,
    reduced?: boolean,
    quality?: string,
    time?: number,
  ): boolean;
  updateSupplyOperation(supplyVisual: SupplyUnloadVisualState | null): boolean;
  setUpgrades(next?: {
    tankCapacity?: number;
    autoTanker?: number;
    megaReserve?: boolean | number;
  }): boolean;
}

export function createDepot(
  originX?: number,
  originZ?: number,
  options?: {
    tankCapacity?: number;
    autoTanker?: number;
    megaReserve?: boolean | number;
    standalone?: boolean;
    quality?: string;
    brandHex?: string;
    tone?: string;
    pool?: unknown;
  },
): DepotController;
