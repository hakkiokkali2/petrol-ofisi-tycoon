import type { Moves } from "./layout";
import type { StationNetwork } from "./traffic";

export function trafficLayoutKey(moves?: Moves): string;
export function network(moves: Moves, revision?: number): StationNetwork;
