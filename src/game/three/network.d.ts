import type { RuntimeGameState } from "../../core/types";
import type { Moves } from "./layout";
import type { StationNetwork } from "./traffic";

export function trafficLayoutKey(moves?: Moves, state?: RuntimeGameState): string;
export function network(moves: Moves, revision?: number, state?: RuntimeGameState): StationNetwork;
