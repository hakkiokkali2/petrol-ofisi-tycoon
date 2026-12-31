export interface Body {
  readonly id: string;
  readonly label: string;
  readonly base: string;
  readonly seats: number;
  readonly length: number;
  readonly width: number;
  readonly height: number;
  readonly wheelRadius: number;
  readonly frontWheelRadius?: number;
  readonly rearWheelRadius?: number;
  readonly wheelWidth: number;
  readonly frontWheelWidth?: number;
  readonly rearWheelWidth?: number;
  readonly wheelInset: number;
  readonly axles: readonly number[];
  readonly openCabin?: boolean;
  readonly openBed?: boolean;
  readonly boxCargo?: boolean;
  readonly heavy?: boolean;
  readonly bike?: boolean;
  readonly electric?: boolean;
}

export const PASSENGER_BODIES: readonly Body[];
export const ADVENTURE_BODIES: readonly Body[];
export const COMMERCIAL_BODIES: readonly Body[];
export const HEAVY_BODIES: readonly Body[];
export const BIKE_BODIES: readonly Body[];
export const HEAVY_CLEARANCE_HEIGHT: number;
export const ALL_BODIES: readonly Body[];
export const CAR_WASH_LIMITS: Readonly<{
  maxLength: number;
  maxWidth: number;
  maxHeight: number;
}>;
export const BODY_LABELS: Readonly<Record<string, string>>;

export function variantsFor(base: string): readonly Body[];
export function heavyBodies(base: string): readonly Body[];
export function bikeBodies(): readonly Body[];
export function fuelBikeBodies(): readonly Body[];
export function getBodyVariant(id: string | null | undefined): Body | null;
export function capacity(id: string | null | undefined): number;
export function fitsWash(body: Body | null | undefined): boolean;
export function washBodies(): readonly Body[];
