import type { Moves, OwnershipOptions, StructureOwnershipState } from "./layout";
import type { StationNetwork } from "./traffic";

export function trafficLayoutKey(
  moves?: Moves,
  state?: StructureOwnershipState | null,
  opts?: OwnershipOptions | null,
): string;
export function network(
  moves: Moves,
  revision?: number,
  state?: StructureOwnershipState | null,
  opts?: OwnershipOptions | null,
): StationNetwork;
