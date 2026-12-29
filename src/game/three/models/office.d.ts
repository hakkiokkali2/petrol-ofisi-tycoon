import type { BuildingController, BuildingMeta } from "./shared.js";

export function clampOfficeLevel(level?: number): number;
export function officeMeta(level?: number): BuildingMeta & {
  starY: number;
  starZ: number;
  solarY: number;
  solarW: number;
};
export function createOffice(
  originX?: number,
  originZ?: number,
  options?: {
    standalone?: boolean;
    level?: number;
    quality?: string;
    brandHex?: string;
    tone?: string;
    pool?: unknown;
  },
): BuildingController;
