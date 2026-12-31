export interface BikeRig {
  readonly seatAnchor: readonly [number, number, number];
  readonly handlebarAnchor: readonly [number, number, number];
  readonly footrestAnchor: readonly [number, number, number];
  readonly helmetAnchor: readonly [number, number, number];
  readonly kickstandAnchor: readonly [number, number, number];
  readonly frontAxle: number;
  readonly rearAxle: number;
  readonly barWidth: number;
  readonly torsoLean: number;
  readonly helmetStyle: "urban" | "sport" | "full" | "cruiser" | "mx";
  readonly hasExhaust: boolean;
  readonly hasFuelCap: boolean;
}

export const BIKE_RIGS: Readonly<Record<string, BikeRig>>;
export function getBikeRig(id: string | null | undefined): BikeRig | null;
export function drawBikeKickstand(
  b: (...args: any[]) => void,
  lod: number,
  ax: number,
  ay: number,
  az: number,
  color?: number,
): void;
export function drawMotorcycleBody(body: unknown, ctx: unknown): void;
