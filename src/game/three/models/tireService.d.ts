import type { BuildingController } from "./shared.js";

export interface TireServiceSubUpgrades {
  tire_nitrogen?: number;
  tire_oilChange?: number;
  tire_balancing?: number;
}

export interface TireServiceController extends BuildingController {
  setUpgrades(upgrades?: TireServiceSubUpgrades): boolean;
}

export function createTireService(
  originX?: number,
  originZ?: number,
  options?: TireServiceSubUpgrades & {
    standalone?: boolean;
    level?: number;
    quality?: string;
    brandHex?: string;
    tone?: string;
    pool?: unknown;
  },
): TireServiceController;
