import type { BuildingController } from "./shared.js";

export interface PumpUpgrades {
  dualSideFueling?: boolean | number;
  turboNozzle?: number;
  fuelQuality?: number;
  smartAutomation?: boolean | number;
  prestigeCanopy?: boolean | number;
}

export interface PumpController extends BuildingController {
  setUpgrades(upgrades?: PumpUpgrades): boolean;
}

export function computePumpTier(upgrades?: PumpUpgrades): number;
export function createPump(
  originX?: number,
  originZ?: number,
  options?: PumpUpgrades & {
    variant?: "standard" | "heavy";
    label?: string;
    primarySide?: number;
    standalone?: boolean;
    level?: number;
    quality?: string;
    brandHex?: string;
    tone?: string;
    pool?: unknown;
  },
): PumpController;
