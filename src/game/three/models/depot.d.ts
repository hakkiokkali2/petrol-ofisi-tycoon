import type { BuildingController } from "./shared.js";

export interface DepotController extends BuildingController {
  apron: unknown;
  fuel: unknown;
  supply: unknown;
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
