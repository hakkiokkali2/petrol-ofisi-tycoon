import type { BuildingController } from "./shared.js";

export interface SiteOptions {
  standalone?: boolean;
  level?: number;
  quality?: string;
  brandHex?: string;
  tone?: string;
  pool?: unknown;
}

export function createFuelSilo(
  originX?: number,
  originZ?: number,
  options?: SiteOptions,
): BuildingController;
export function createDriverRest(
  originX?: number,
  originZ?: number,
  options?: SiteOptions,
): BuildingController;
export function createDetailGarage(
  originX?: number,
  originZ?: number,
  options?: SiteOptions,
): BuildingController;
export function createGreenPark(
  originX?: number,
  originZ?: number,
  options?: SiteOptions,
): BuildingController;
export function createHelipad(
  originX?: number,
  originZ?: number,
  options?: SiteOptions,
): BuildingController;
export function createParkingLot(
  originX?: number,
  originZ?: number,
  options?: SiteOptions,
): BuildingController;
export function createAirWater(
  originX?: number,
  originZ?: number,
  options?: SiteOptions,
): BuildingController;
