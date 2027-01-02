import type { Look } from "./visitLook.js";

export interface TravellerTraitDef {
  readonly id: string;
  readonly label: string;
  readonly profile: string;
  readonly props: readonly string[];
  readonly headwear: string;
  readonly outfitHint: string;
  readonly topColor: number;
  readonly marketBias: number;
  readonly paceShift: number;
}

export interface TravellerTraits {
  readonly id: string;
  readonly label: string;
  readonly profile: string;
  readonly props: readonly string[];
  readonly headwear: string;
  readonly outerwear: string;
  readonly topColor: number;
  readonly hasBeard: boolean;
  readonly marketBias: number;
  readonly paceShift: number;
}

export const TRAVELLER_TRAITS: readonly TravellerTraitDef[];
export const TRAVELLER_TRAIT_IDS: readonly string[];

export function getTravellerTrait(id: string | null | undefined): TravellerTraitDef | null;
export function traitsFor(
  look: Pick<Look, "token" | "base" | "bodyId">,
  profile?: string,
  season?: string,
): TravellerTraits;
