import type { BuildingController } from "./shared.js";
import type { RuntimeGameState } from "../../../core/types";

export interface PriceBoardController extends BuildingController {
  updatePrices(state: RuntimeGameState): boolean;
  setStationName(
    name: string,
    theme?: { primaryHex?: string; primaryNum?: number },
    tone?: string,
  ): void;
}

export function createPriceBoard(
  originX?: number,
  originZ?: number,
  options?: {
    stationName?: string;
    standalone?: boolean;
    quality?: string;
    brandHex?: string;
    tone?: string;
    pool?: unknown;
  },
): PriceBoardController;
