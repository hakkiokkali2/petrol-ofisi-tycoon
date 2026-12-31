export interface Body {
  readonly id: string;
  readonly label: string;
  readonly base: string;
  readonly seats: number;
  readonly length: number;
  readonly width: number;
  readonly height: number;
  readonly wheelRadius: number;
  readonly wheelWidth: number;
  readonly wheelInset: number;
  readonly axles: readonly number[];
}

export const PASSENGER_BODIES: readonly Body[];
export const BODY_LABELS: Readonly<Record<string, string>>;

export function variantsFor(base: string): readonly Body[];
export function getBodyVariant(id: string | null | undefined): Body | null;
export function capacity(id: string | null | undefined): number;
