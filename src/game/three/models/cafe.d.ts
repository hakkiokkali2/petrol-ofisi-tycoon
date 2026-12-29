import type { BuildingController } from "./shared.js";

export interface CafeSubUpgrades {
  cafe_espresso?: number;
  cafe_bakery?: number;
  cafe_patioHeater?: number;
}

export interface CafeController extends BuildingController {
  setUpgrades(upgrades?: CafeSubUpgrades): boolean;
}

export function createCafe(
  originX?: number,
  originZ?: number,
  options?: CafeSubUpgrades & {
    standalone?: boolean;
    level?: number;
    quality?: string;
    brandHex?: string;
    tone?: string;
    pool?: unknown;
  },
): CafeController;
