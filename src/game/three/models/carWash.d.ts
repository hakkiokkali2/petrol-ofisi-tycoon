import type { BuildingController } from "./shared.js";

export interface CarWashSubUpgrades {
  carwash_wax?: number;
  carwash_underbody?: number;
  carwash_interior?: number;
}

export interface CarWashController extends BuildingController {
  isWashing(): boolean;
  getGantryState(): { z: number; spinAngle: number; foamVisible: boolean };
  setUpgrades(upgrades?: CarWashSubUpgrades): boolean;
  updateWash(
    dt: number,
    active: boolean,
    progress?: number,
    reduced?: boolean,
  ): boolean;
}

export function createCarWash(
  originX?: number,
  originZ?: number,
  options?: CarWashSubUpgrades & {
    standalone?: boolean;
    level?: number;
    quality?: string;
    brandHex?: string;
    tone?: string;
    pool?: unknown;
  },
): CarWashController;
