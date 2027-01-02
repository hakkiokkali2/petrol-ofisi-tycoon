import type { TravellerTraits } from "./travellerTraits.js";

export const NEW_GESTURE_IDS: readonly string[];
export const VEHICLE_CONTACT_GESTURES: ReadonlySet<string>;

export function gestureAt(
  phase: string,
  traits: TravellerTraits | { profile?: string; id?: string } | string | null | undefined,
  t?: number,
  reduced?: boolean,
  opts?: {
    lod?: number;
    vehicleStopped?: boolean;
    sideClear?: boolean;
    season?: string;
  },
): string;

export function readyToLeave(returned: number, expected: number): boolean;
