// ============================================================================
// Paket 9H.6 — Vehicle, Group & Facility Stop Preference (60/40)
// - Pure deterministic choice over verified open & reachable stops ONLY.
// - Never generates phantom visits to unowned or blocked facilities.
// - Shifts at most +-10% of existing dwell duration between walking and pause
//   while preserving total visit time and single settlement.
// ============================================================================

export function chooseStop(open, traits, u = 0.5) {
  if (!Array.isArray(open) || open.length === 0) return null;
  const valid = open.filter((s) => s === "market" || s === "highwayCafe");
  if (valid.length === 0) return null;
  if (valid.length === 1) return valid[0];

  const hasMarket = valid.includes("market");
  const hasCafe = valid.includes("highwayCafe");
  if (hasMarket && !hasCafe) return "market";
  if (hasCafe && !hasMarket) return "highwayCafe";

  const clampedU = Number.isFinite(u) ? Math.max(0, Math.min(0.999999, u)) : 0.5;
  const profile = typeof traits === "string" ? traits : traits?.profile ?? "";
  const traitId = typeof traits === "object" && traits ? traits.id ?? "" : "";

  // Explicit 60/40 preference: family/farmer/worker -> Market, student/business -> Cafe
  let marketWeight = 0.5;
  if (
    profile === "family" ||
    traitId === "farmer" ||
    traitId === "worker" ||
    traitId === "retired_couple"
  ) {
    marketWeight = 0.6;
  } else if (
    profile === "business" ||
    traitId === "student" ||
    traitId === "sales_rep" ||
    traitId === "chauffeur"
  ) {
    marketWeight = 0.4;
  } else if (typeof traits?.marketBias === "number" && Number.isFinite(traits.marketBias)) {
    marketWeight = Math.max(0.35, Math.min(0.65, traits.marketBias));
  }

  return clampedU < marketWeight ? "market" : "highwayCafe";
}

// Rebalances at most 10% of dwellDuration between walk & dwell while keeping total time identical.
export function splitVisitDurations(walkDuration, dwellDuration, traits) {
  const safeWalk = Math.max(0.5, Number(walkDuration) || 1.5);
  const safeDwell = Math.max(0.5, Number(dwellDuration) || 2.0);
  const total = safeWalk + safeDwell;
  const profile = typeof traits === "string" ? traits : traits?.profile ?? "";
  let shiftFrac = 0;
  if (profile === "hurried") {
    shiftFrac = -0.1; // slightly brisker walk, remainder stays in pause
  } else if (profile === "tourist") {
    shiftFrac = 0.1; // slightly more leisurely walk, shorter idle pause
  } else if (typeof traits?.paceShift === "number" && Number.isFinite(traits.paceShift)) {
    shiftFrac = Math.max(-0.1, Math.min(0.1, -traits.paceShift));
  }
  const delta = safeDwell * shiftFrac;
  const nextWalk = Math.max(0.5, safeWalk + delta);
  const nextDwell = Math.max(0.5, total - nextWalk);
  return {
    walkDuration: nextWalk,
    dwellDuration: nextDwell,
    totalDuration: nextWalk + nextDwell,
  };
}
