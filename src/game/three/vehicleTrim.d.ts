import type { Look } from "./visitLook.js";

export type WearState = "clean" | "faded" | "scratched";

export interface VehicleTrim {
  readonly parts: readonly string[];
  readonly roofLoad: string | null;
  readonly dirt: number;
  readonly wear: WearState;
}

export const ROOF_LOAD_IDS: readonly string[];
export const EXTRA_TRIM_IDS: readonly string[];
export const TRIM_IDS: readonly string[];
export const WEAR_STATES: readonly WearState[];

export function isRoofLoad(id: string): boolean;
export function trimFor(look: Pick<Look, "token" | "base" | "bodyId">, season?: string): VehicleTrim;
export function applyWashToTrim(
  trim: VehicleTrim | null | undefined,
  washSucceeded: boolean,
): VehicleTrim | null;
export function drawVehicleTrim(
  k: unknown,
  trim: VehicleTrim | null | undefined,
  ctx: {
    lod: number;
    w: number;
    l: number;
    h: number;
    halfW: number;
    a: number;
    bodyColor: number;
    bike: boolean;
  },
): void;
