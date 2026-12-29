// ============================================================================
// Paket 9B.3-A — Single Centralized 3D Structure Ownership & Activity Module
// Pure, side-effect-free predicates shared by layout, placement, clearance,
// network, pavement, nightEffects, customerHitTest, editor, editLayer, view,
// and saveSystem.
//
// Supports Paket 9B.3-B candidate-building checks via `opts.candidateId` and
// `opts.extraOwnedIds` without mutating live game state.
// ============================================================================

export interface StructureOwnershipState {
  stationExpansion?: number;
  officeLevel?: number;
  rearLandUnlocked?: boolean;
  eastWingUnlocked?: boolean;
  upgrades?: Partial<Record<string, number>>;
  facilities?: Partial<Record<string, number>>;
  hospitality?: Partial<Record<string, number>>;
  rearFacilities?: Partial<Record<string, number>>;
  investments?: Partial<Record<string, number>>;
  decorations?: Partial<Record<string, string | undefined>>;
}

export interface OwnershipOptions {
  /** Candidate structure being evaluated for purchase/placement (Paket 9B.3-B). */
  candidateId?: string | null;
  /** Additional structure IDs treated as owned/active during draft validation. */
  extraOwnedIds?: Iterable<string> | null;
  /** Structure IDs temporarily excluded (e.g. unplaced 2D-bought conflicts awaiting free placement). */
  excludeIds?: Iterable<string> | null;
}

export const CORE_INFRASTRUCTURE_IDS: ReadonlySet<string> = new Set([
  "office",
  "depot",
  "board",
]);

export const STARTER_STRUCTURE_IDS: ReadonlySet<string> = new Set([
  "office",
  "depot",
  "board",
  "pump0",
  "market",
]);

const PUMP_INDEX: Readonly<Record<string, number>> = {
  pump0: 0,
  pump1: 1,
  pump2: 2,
  pump3: 3,
  pump4: 4,
  pump5: 5,
};

const FACILITY_IDS: ReadonlySet<string> = new Set([
  "market",
  "highwayCafe",
  "carWash",
  "tireService",
  "evCharger",
]);

const UPGRADE_SITE_IDS: ReadonlySet<string> = new Set([
  "parkingLot",
  "airWater",
]);

const HOSPITALITY_IDS: ReadonlySet<string> = new Set([
  "motel",
  "diner",
  "helipad",
]);

const REAR_FACILITY_SET: ReadonlySet<string> = new Set([
  "fuelSilo",
  "driverRest",
  "detailGarage",
  "greenPark",
]);

const DECOR_SLOT_SET: ReadonlySet<string> = new Set([
  "forecourt_sw_1",
  "forecourt_se_1",
  "forecourt_mid_w",
  "forecourt_mid_e",
  "front_terrace_w",
  "front_terrace_e",
  "rear_west_1",
  "rear_center_1",
  "rear_center_2",
  "rear_east_1",
  "plaza_west",
  "plaza_mid_left",
  "plaza_mid_right",
  "plaza_east",
]);

export const ALL_STRUCTURE_IDS: readonly string[] = [
  "pump0",
  "pump1",
  "pump2",
  "pump3",
  "pump4",
  "pump5",
  "freight",
  "office",
  "market",
  "highwayCafe",
  "carWash",
  "tireService",
  "evCharger",
  "parkingLot",
  "airWater",
  "motel",
  "diner",
  "helipad",
  "greenPark",
  "driverRest",
  "fuelSilo",
  "detailGarage",
  "depot",
  "board",
  ...DECOR_SLOT_SET,
];

const KNOWN_STRUCTURE_SET: ReadonlySet<string> = new Set(ALL_STRUCTURE_IDS);

export function isKnownStructureId(id: string): boolean {
  return KNOWN_STRUCTURE_SET.has(id);
}

export function isStarterStructure(id: string): boolean {
  return STARTER_STRUCTURE_IDS.has(id);
}

function iterableHas(list: Iterable<string> | null | undefined, id: string): boolean {
  if (!list) return false;
  if (list instanceof Set) return list.has(id);
  if (Array.isArray(list)) return list.includes(id);
  for (const entry of list) {
    if (entry === id) return true;
  }
  return false;
}

export function isOwnershipExcluded(
  id: string,
  opts?: OwnershipOptions | null,
): boolean {
  if (!opts?.excludeIds) return false;
  if (opts.candidateId === id) return false;
  return iterableHas(opts.excludeIds, id);
}

export function hasOwnershipOverride(
  id: string,
  opts?: OwnershipOptions | null,
): boolean {
  if (!opts || !KNOWN_STRUCTURE_SET.has(id)) return false;
  if (opts.candidateId === id) return true;
  return iterableHas(opts.extraOwnedIds, id);
}

/**
 * True if the player genuinely owns this structure in `state` (or if it is
 * explicitly included via `opts.candidateId` / `opts.extraOwnedIds`).
 *
 * - Unlocking Rear Land or East Wing does NOT mark facilities on that land as owned.
 * - Out-of-stock, broken, or temporarily idle owned structures remain owned.
 * - When `state` is null/undefined (legacy stateless callers), non-decoration
 *   structures default to true for backward compatibility.
 */
export function isStructureOwned(
  state: StructureOwnershipState | null | undefined,
  id: string,
  opts?: OwnershipOptions | null,
): boolean {
  if (!KNOWN_STRUCTURE_SET.has(id)) return false;
  if (isOwnershipExcluded(id, opts)) return false;
  if (hasOwnershipOverride(id, opts)) return true;

  if (!state) {
    return !DECOR_SLOT_SET.has(id);
  }

  if (CORE_INFRASTRUCTURE_IDS.has(id)) return true;

  if (id in PUMP_INDEX) {
    const pumps = Math.max(1, Math.floor(Number(state.upgrades?.pumps ?? 1)));
    return PUMP_INDEX[id] < pumps;
  }

  if (id === "freight") {
    return (
      (state.investments?.heavyTruckBay ?? 0) >= 1 &&
      (state.stationExpansion ?? 1) >= 3
    );
  }

  if (FACILITY_IDS.has(id)) {
    return (state.facilities?.[id] ?? 0) > 0;
  }

  if (UPGRADE_SITE_IDS.has(id)) {
    return (state.upgrades?.[id] ?? 0) > 0;
  }

  if (HOSPITALITY_IDS.has(id)) {
    return Boolean(state.eastWingUnlocked) && (state.hospitality?.[id] ?? 0) > 0;
  }

  if (REAR_FACILITY_SET.has(id)) {
    return (
      Boolean(state.rearLandUnlocked) && (state.rearFacilities?.[id] ?? 0) > 0
    );
  }

  if (DECOR_SLOT_SET.has(id)) {
    return Boolean(state.decorations?.[id]);
  }

  return false;
}

/**
 * True if this structure physically exists on the 3D station and must occupy
 * its parcel, cast obstacles/occlusion, receive pavement/night pools, and be
 * editable.
 *
 * Matches `isStructureOwned` for all purchasable structures, plus treats the
 * starter 3D Market building shell (`market`) as physically present on the
 * station (rendered at Tier 1 from start, carrying station flags and clickable
 * in 3D view/edit mode).
 *
 * Out-of-stock or broken structures remain physically active.
 */
export function isStructureActive(
  state: StructureOwnershipState | null | undefined,
  id: string,
  opts?: OwnershipOptions | null,
): boolean {
  if (!KNOWN_STRUCTURE_SET.has(id)) return false;
  if (isOwnershipExcluded(id, opts)) return false;
  if (id === "market") return true;
  return isStructureOwned(state, id, opts);
}

/** Returns all structure IDs currently owned in `state` (plus candidate/extra overrides). */
export function getOwnedStructureIds(
  state: StructureOwnershipState | null | undefined,
  opts?: OwnershipOptions | null,
): string[] {
  const out: string[] = [];
  for (const id of ALL_STRUCTURE_IDS) {
    if (isStructureOwned(state, id, opts)) out.push(id);
  }
  return out;
}

/** Returns all structure IDs physically active on the 3D station (plus candidate/extra overrides). */
export function getActiveStructureIds(
  state: StructureOwnershipState | null | undefined,
  opts?: OwnershipOptions | null,
): string[] {
  const out: string[] = [];
  for (const id of ALL_STRUCTURE_IDS) {
    if (isStructureActive(state, id, opts)) out.push(id);
  }
  return out;
}

/**
 * Compact deterministic cache signature of active physical ownership (boolean
 * per structure, NOT level number) plus `dualSideFueling`, so purchasing/placing
 * any structure invalidates traffic/collision/pavement/night caches while
 * level upgrades (e.g. Market L1 -> L2) do not trigger unnecessary rebuilds.
 */
export function ownershipSignature(
  state: StructureOwnershipState | null | undefined,
  opts?: OwnershipOptions | null,
): string {
  if (!state && !opts?.candidateId && !opts?.extraOwnedIds && !opts?.excludeIds)
    return "";
  let bits = "";
  for (let i = 0; i < ALL_STRUCTURE_IDS.length; i++) {
    bits += isStructureActive(state, ALL_STRUCTURE_IDS[i], opts) ? "1" : "0";
  }
  const dual = state?.investments?.dualSideFueling ? "1" : "0";
  return bits + ":" + dual;
}
