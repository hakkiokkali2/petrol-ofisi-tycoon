export function mixWeight(
  body: { readonly id: string; readonly base?: string } | null | undefined,
  season?: string,
  hour?: number,
  weather?: string,
): number;

export function pickWeightedBody(
  pool: readonly { readonly id: string; readonly base?: string }[],
  token: string | number,
  season?: string,
  hour?: number,
  weather?: string,
): string | null;
