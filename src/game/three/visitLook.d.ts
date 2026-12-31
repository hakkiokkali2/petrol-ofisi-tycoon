import type { HeavyLoad } from "./heavyLoads.js";

export interface PaintSwatch {
  readonly id: string;
  readonly name: string;
  readonly hex: number;
}

export interface VisitLook {
  readonly token: string;
  readonly base: string;
  readonly paint: number;
  readonly bodyId: string | null;
  readonly load: HeavyLoad | null;
}

export type Look = VisitLook;

export const PAINT_SWATCHES: readonly PaintSwatch[];
export const PAINT_PALETTE: readonly number[];
export const PRESERVED_MODELS: ReadonlySet<string>;

export function nextVisitToken(prefix?: string): string;
export function pickPaintForModel(token: string | number, base: string): number;
export function pickBodyForModel(
  token: string | number,
  base: string,
  allowElectric?: boolean,
): string | null;
export function makeLook(
  token: string | number | undefined,
  base: string,
  bodyOverride?: string | null,
  allowElectric?: boolean,
): VisitLook;
export function makeAmbientLook(
  token: string | number | undefined,
  base: string,
): VisitLook;
export function makeEvLook(
  token: string | number | undefined,
  evModel?: "ev_sedan" | "ev_suv",
): VisitLook;
export function makeWashLook(token: string | number | undefined): VisitLook;
