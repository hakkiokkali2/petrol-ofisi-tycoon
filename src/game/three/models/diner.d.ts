import type { BuildingController } from "./shared.js";

export function createDiner(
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
