import type { BuildingController } from "./shared.js";

export interface EvChargerSubUpgrades {
  ev_ultraDc?: number;
  ev_canopyLounge?: number;
  ev_smartGrid?: number;
}

export interface EvChargerController extends BuildingController {
  setUpgrades(upgrades?: EvChargerSubUpgrades): boolean;
}

export function createEvCharger(
  originX?: number,
  originZ?: number,
  options?: EvChargerSubUpgrades & {
    standalone?: boolean;
    level?: number;
    quality?: string;
    brandHex?: string;
    tone?: string;
    pool?: unknown;
  },
): EvChargerController;
