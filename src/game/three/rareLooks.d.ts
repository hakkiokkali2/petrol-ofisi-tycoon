export interface RareLookDef {
  readonly id: string;
  readonly name: string;
  readonly bases: readonly string[];
  readonly paint: number;
  readonly description: string;
}

export const RARE_LOOKS: readonly RareLookDef[];
export const RARE_LOOK_IDS: readonly string[];

export function getRareLookDef(id: string | null | undefined): RareLookDef | null;
export function rareLook(base: string, u: number): string | null;
export function normalizeRareLooks(raw: unknown): string[];
export function discoverRareLook(
  discovered: string[],
  rareId: string | null | undefined,
): { added: boolean; list: string[] };
