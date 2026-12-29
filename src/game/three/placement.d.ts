import type * as T from "three";
import type { Moves, OwnershipOptions, StructureOwnershipState, resolve } from "./layout";
import type { StationNetwork } from "./traffic";

export function placement(
  id: string,
  x: number,
  z: number,
  r: number,
): [number, number, number];

export function tintGroup(
  root: T.Object3D | null | undefined,
  color: number,
): () => void;

export function ghostGroup(
  root: T.Object3D | null | undefined,
  color: number,
  opacity?: number,
): () => void;

export function parkingWarning(
  state: StructureOwnershipState, moves: Moves,
  opts?: OwnershipOptions | null, net?: StationNetwork,
): string;

export function checkDraft(
  state: StructureOwnershipState | null | undefined,
  moves: Moves,
  opts?: OwnershipOptions | null,
): {
  error: string;
  net?: StationNetwork;
  hit?: ReturnType<typeof resolve>;
};
