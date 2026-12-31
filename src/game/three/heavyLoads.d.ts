export interface HeavyLoad {
  readonly kind: string;
  readonly amount: number;
  readonly primaryColor: number;
  readonly secondaryColor: number;
  readonly tertiaryColor?: number;
  readonly pattern: number;
  readonly seed: number;
}

export const MIXER_PERIOD_SEC: number;
export const CONTAINER_COLORS: readonly number[];
export const CONTAINER_ACCENTS: readonly number[];
export const BOX_TRUCK_COLORS: readonly number[];
export const BOX_TRUCK_ACCENTS: readonly number[];
export const MIXER_STRIPE_COLORS: readonly number[];
export const CARRIER_CAR_COLORS: readonly number[];

export function makeHeavyLoad(
  token: string | number | undefined,
  bodyId: string | null | undefined,
): HeavyLoad | null;

export function mixerDrumAngle(
  simTime: number,
  seed?: number,
  reduced?: boolean,
  lod?: number,
): number;
