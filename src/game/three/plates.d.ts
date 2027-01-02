export const PLATE_REGEX: RegExp;
export const ACTIVE_PLATES: Set<string>;

export function formatPlate(
  cityCode: number,
  l1Idx: number,
  l2Idx: number,
  num: number,
): string;
export function plateFromIndex(index: number): string;
export function candidatePlateIndex(token: string): number;
export function reservePlate(
  token: string,
  used?: Set<string>,
  preferredPlate?: string | null,
): string;
export function releasePlate(plate: string | null | undefined, used?: Set<string>): void;
export function resetActivePlates(used?: Set<string>): void;
export function isValidPlate(plate: unknown): plate is string;
export function drawPlateDetail(
  k: unknown,
  plate: string | null | undefined,
  a: number,
  y: number,
  lod: number,
  bike?: boolean,
): void;
