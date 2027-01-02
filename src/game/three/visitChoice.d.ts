import type { TravellerTraits } from "./travellerTraits.js";

export type StopId = "market" | "highwayCafe";

export function chooseStop(
  open: readonly string[],
  traits: TravellerTraits | { profile?: string; id?: string; marketBias?: number } | string | null | undefined,
  u?: number,
): StopId | null;

export function splitVisitDurations(
  walkDuration: number,
  dwellDuration: number,
  traits?: TravellerTraits | { profile?: string; paceShift?: number } | string | null,
): {
  walkDuration: number;
  dwellDuration: number;
  totalDuration: number;
};
