import type { TravellerTraits } from "./travellerTraits.js";

export interface CustomerMember {
  readonly name: string;
  readonly gender: "m" | "f";
  readonly ageGroup: "adult" | "senior" | "child";
  readonly profileId: string;
  readonly profileLabel: string;
  readonly traitId: string;
  readonly traitLabel: string;
  readonly traitProps: readonly string[];
  readonly hasBeard: boolean;
  readonly memberIndex: number;
  readonly isLeader: boolean;
  readonly lagDist: number;
  readonly sideBias: number;
  readonly exitDelay: number;
  readonly height: number;
  readonly phaseSeed: number;
}

export interface CustomerGroup {
  readonly groupId: string;
  readonly token: string;
  readonly profileId: string;
  readonly profileLabel: string;
  readonly traits: TravellerTraits;
  readonly size: number;
  readonly isFamily: boolean;
  readonly members: readonly CustomerMember[];
}

export const CUSTOMER_PROFILE_IDS: readonly string[];
export function customerHashUnit(seed: string | number): number;
export function getVehicleMaxOccupants(modelId: string, bodyId?: string | null): number;
export function resolveCustomerGroup(
  token: string,
  modelId?: string,
  context?: Record<string, unknown>,
): CustomerGroup;
export function clearCustomerGroupCache(): void;
