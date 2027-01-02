// ============================================================================
// Paket 9H.7A & 9H.7B — 15 Individual Customer Gestures & Group Return Gate
// - Zero Math.random(), zero allocations on frame tick.
// - Vehicle-contact gestures ONLY trigger when vehicle is stopped & side clear.
// - Returns "none" when reducedMotion is true or at distant LOD 0.
// ============================================================================

export const NEW_GESTURE_IDS = Object.freeze([
  "open_door",
  "trunk_grab",
  "check_tire",
  "wipe_glass",
  "remove_helmet",
  "stretch_arms",
  "lean_car",
  "take_photo",
  "check_watch",
  "wave_hand",
  "phone_talk",
  "open_map",
  "pull_luggage",
  "wipe_brow",
  "rub_hands",
]);

export const VEHICLE_CONTACT_GESTURES = Object.freeze(
  new Set(["open_door", "trunk_grab", "check_tire", "wipe_glass", "lean_car"]),
);

export function gestureAt(phase, traits, t = 0, reduced = false, opts = undefined) {
  if (reduced) return "none";
  if (opts && opts.lod === 0) return "none";
  if (!phase || phase === "driving" || phase === "exit" || phase === "complete") {
    return "none";
  }

  const vehicleStopped = opts?.vehicleStopped !== false;
  const sideClear = opts?.sideClear !== false;
  const season = opts?.season ?? "spring";
  const profile = typeof traits === "string" ? traits : traits?.profile ?? "regular";
  const traitId = typeof traits === "object" && traits ? traits.id ?? "" : "";
  const slot = Math.floor(Math.max(0, Number(t) || 0) / 3.5);

  if (phase === "boarding" || phase === "alighting") {
    if (!vehicleStopped) return "none";
    if (profile === "biker" || traitId === "cyclist") return "remove_helmet";
    return sideClear ? "open_door" : "none";
  }

  if (phase === "walkOut" || phase === "walkBack") {
    if (traitId === "photographer" || (profile === "tourist" && slot % 3 === 0)) {
      return "take_photo";
    }
    if (traitId === "wanderer" && slot % 2 === 0) return "open_map";
    if (traitId === "camper" || traitId === "retired_couple") return "pull_luggage";
    if (profile === "business" || traitId === "sales_rep") return "phone_talk";
    if (profile === "hurried" || traitId === "courier_worker") return "check_watch";
    if (profile === "family" || profile === "regular") return "wave_hand";
    if (season === "winter") return "rub_hands";
    if (season === "summer") return "wipe_brow";
    return "none";
  }

  // Idle / parked / waiting near car
  const candidates = [];
  if (vehicleStopped && sideClear) {
    candidates.push("trunk_grab", "check_tire", "wipe_glass", "lean_car");
  }
  if (profile === "biker") candidates.push("remove_helmet");
  if (profile === "trucker" || traitId === "worker") candidates.push("stretch_arms");
  if (profile === "tourist" || traitId === "photographer") {
    candidates.push("take_photo", "open_map", "pull_luggage");
  }
  if (profile === "business" || traitId === "sales_rep") {
    candidates.push("phone_talk", "check_watch");
  }
  if (profile === "hurried") candidates.push("check_watch");
  if (profile === "family" || profile === "regular") candidates.push("wave_hand");
  if (season === "winter") candidates.push("rub_hands");
  else if (season === "summer") candidates.push("wipe_brow");
  else candidates.push("stretch_arms");

  if (candidates.length === 0) return "none";
  return candidates[slot % candidates.length];
}

// Paket 9H.7B: Simulation-driven group departure readiness (independent of camera frustum).
export function readyToLeave(returned, expected) {
  const safeExpected = Math.max(1, Math.floor(Number(expected) || 1));
  const safeReturned = Math.max(0, Math.floor(Number(returned) || 0));
  return safeReturned >= safeExpected;
}
