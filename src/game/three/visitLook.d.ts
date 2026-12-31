export interface PaintSwatch {
  readonly id: string;
  readonly name: string;
  readonly hex: number;
}

export interface VisitLook {
  readonly token: string;
  readonly base: string;
  readonly paint: number;
}

export type Look = VisitLook;

export const PAINT_SWATCHES: readonly PaintSwatch[];
export const PAINT_PALETTE: readonly number[];
export const PRESERVED_MODELS: ReadonlySet<string>;

export function nextVisitToken(prefix?: string): string;
export function pickPaintForModel(token: string | number, base: string): number;
export function makeLook(token: string | number | undefined, base: string): VisitLook;
