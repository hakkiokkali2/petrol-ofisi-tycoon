import type { RuntimeGameState } from "./types";

// Browser-local preferences. Never serialize camera state or live samples in POT6.
export const defaults = {
  fuel: 0,
  supply: 0,
  reserve: 0,
  priority: "auto",
  rest: 0,
  rush: 0,
};
export type Policy = typeof defaults;
export const policies = new WeakMap<RuntimeGameState, Policy>();
export const frozen = new WeakSet<RuntimeGameState>();

export function normalizePolicy(raw: Partial<Policy> | null): Policy {
  const number = (n: unknown, max: number) =>
    typeof n === "number" && Number.isFinite(n)
      ? Math.max(0, Math.min(max, Math.floor(n)))
      : 0;
  return {
    fuel: number(raw?.fuel, 70),
    supply: number(raw?.supply, 70),
    reserve: number(raw?.reserve, 1e9),
    rest: number(raw?.rest, 100),
    rush: number(raw?.rush, 1),
    priority: ["marketStock", "cafeStock", "dinerStock"].includes(
      raw?.priority ?? "",
    )
      ? raw!.priority!
      : "auto",
  };
}

export function availableCash(state: RuntimeGameState) {
  return Math.max(0, state.cash - (policies.get(state)?.reserve ?? 0));
}
