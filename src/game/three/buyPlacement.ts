import {
  FACILITY_UPGRADES,
  HOSPITALITY_FACILITY_DEFS,
  REAR_FACILITY_UPGRADES,
  STATION_UPGRADES,
} from "../../core/config";
import {
  buyFacilityUpgrade,
  buyHospitalityUpgrade,
  buyInvestmentUpgrade,
  buyRearFacilityUpgrade,
  buyStationUpgrade,
  canBuyHospitalityUpgrade,
  canBuyInvestment,
  canBuyRearFacilityUpgrade,
  getMaxPumpsAllowed,
  getRequiredOfficeLevelForFacilityLevel,
  getRequiredOfficeLevelForStationUpgrade,
  getUpgradeCost,
  isGodMode,
} from "../../core/economy";
import type { EventBus } from "../../core/eventBus";
import type {
  FacilityId,
  HospitalityFacilityId,
  InvestmentId,
  RearFacilityId,
  RuntimeGameState,
  StationUpgradeId,
} from "../../core/types";
import type { Bay } from "./bay";
import type { DeliveryFleet } from "./delivery";
import {
  BUILD_HALF_LENGTH,
  EAST_WING_MIN_X,
  REAR_LAND_MAX_Z,
  ROAD_HALF_WIDTH,
  WORLD_OUTER_X,
  findUnplacedDefaultConflicts,
  isStructureActive,
  isStructureOwned,
  items,
  resolve,
  validatePlan,
  type Layout,
  type Moves,
  type OwnershipOptions,
} from "./layout";
import { applyLayoutTransaction } from "./layoutTransition";
import { network, trafficLayoutKey } from "./network.js";
import type { Operations } from "./operations";
import { checkDraft, placement } from "./placement.js";
import type { ServiceVisit } from "./services";
import type { StationNetwork } from "./traffic";

// ============================================================================
// Paket 9B.3-B — Buy-to-Place Construction & Atomic Economy Transaction Module
// - Uses Paket 9B.3-A `{ candidateId, excludeIds }` API directly (zero temp mutations).
// - Starter `market` shell (`isStructureActive === true`) upgrades in-place.
// - Smart initial position suggester finds the nearest valid open cell when
//   a building's default slot is occupied by another moved structure.
// - Single authoritative purchase execution via `src/core/economy.ts`.
// - Supports 0-cost free safe relocation for structures bought in 2D whose
//   3D default slot is occupied by an existing moved building.
// ============================================================================

export type PurchaseCategory =
  | "facility"
  | "station"
  | "investment"
  | "rearFacility"
  | "hospitality";

export interface PurchasePlacementRequest {
  category: PurchaseCategory;
  economyId: string;
  structureId: string;
  title: string;
  targetLevel: number;
  freeRelocation?: boolean;
}

export interface PurchaseEligibilityResult {
  ok: boolean;
  cost: number;
  reason?: string;
}

export interface InitialPlacementResult {
  move: [number, number, number];
  draft: { error: string; net?: StationNetwork; hit?: ReturnType<typeof resolve> };
  found: boolean;
}

export interface BuyPlacementCommitResult {
  ok: boolean;
  error?: string;
  cost: number;
  level: number;
  structureId: string;
  move?: [number, number, number];
  net?: StationNetwork;
  structuralChange?: boolean;
  revision?: number;
}

const STRUCTURE_TITLES: Readonly<Record<string, string>> = {
  highwayCafe: "OTOYOL KAFE",
  carWash: "OTO YIKAMA",
  tireService: "LASTİK SERVİSİ",
  evCharger: "EV HIZLI ŞARJ",
  parkingLot: "OTOPARK",
  airWater: "HAVA VE SU",
  motel: "MİNİ OTEL",
  diner: "DRIVE-THRU LOKANTA",
  helipad: "HELİKOPTER PİSTİ",
  greenPark: "YEŞİL PARK",
  driverRest: "ŞOFÖR DİNLENME",
  fuelSilo: "YAKIT SİLOSU",
  detailGarage: "DETAY GARAJI",
  freight: "TIR PERONU",
};

function titleForStructure(structureId: string): string {
  if (structureId.startsWith("pump")) {
    const num = Number(structureId.slice(4)) + 1;
    return `POMPA ${num}`;
  }
  return STRUCTURE_TITLES[structureId] ?? items[structureId]?.[0]?.toLocaleUpperCase("tr-TR") ?? structureId;
}

/**
 * Resolves whether purchasing `(category, economyId)` in 3D mode must open the
 * interactive Buy-to-Place workflow.
 *
 * Returns `null` when the item should be purchased/upgraded immediately in-place:
 * - Starter `market` shell (`isStructureActive(state, "market") === true`)
 * - Level upgrades (`level >= 1`) of already-placed buildings
 * - Non-building upgrades (`turboNozzle`, `fuelQuality`, `tankCapacity`, `solarRoof`, `autoTanker`)
 * - Non-building investments (`dualSideFueling`, `smartAutomation`, `vipLounge`, `megaReserve`, etc.)
 */
export function resolveBuyPlacementRequest(
  state: RuntimeGameState,
  category: PurchaseCategory,
  economyId: string,
): PurchasePlacementRequest | null {
  if (category === "facility") {
    if (economyId === "market") return null;
    if (!Object.hasOwn(items, economyId)) return null;
    if (isStructureActive(state, economyId)) return null;
    return {
      category,
      economyId,
      structureId: economyId,
      title: titleForStructure(economyId),
      targetLevel: 1,
    };
  }

  if (category === "station") {
    if (economyId === "parkingLot" || economyId === "airWater") {
      if (isStructureActive(state, economyId)) return null;
      return {
        category,
        economyId,
        structureId: economyId,
        title: titleForStructure(economyId),
        targetLevel: 1,
      };
    }
    if (economyId === "pumps") {
      const currentPumps = Math.max(1, Math.floor(state.upgrades.pumps ?? 1));
      if (currentPumps >= 6) return null;
      const structureId = "pump" + currentPumps;
      if (isStructureActive(state, structureId)) return null;
      return {
        category,
        economyId: "pumps",
        structureId,
        title: titleForStructure(structureId),
        targetLevel: currentPumps + 1,
      };
    }
    return null;
  }

  if (category === "investment") {
    if (economyId !== "heavyTruckBay") return null;
    if (isStructureActive(state, "freight")) return null;
    return {
      category,
      economyId: "heavyTruckBay",
      structureId: "freight",
      title: titleForStructure("freight"),
      targetLevel: 1,
    };
  }

  if (category === "rearFacility") {
    if (!Object.hasOwn(items, economyId)) return null;
    if (isStructureActive(state, economyId)) return null;
    return {
      category,
      economyId,
      structureId: economyId,
      title: titleForStructure(economyId),
      targetLevel: 1,
    };
  }

  if (category === "hospitality") {
    if (!Object.hasOwn(items, economyId)) return null;
    if (isStructureActive(state, economyId)) return null;
    return {
      category,
      economyId,
      structureId: economyId,
      title: titleForStructure(economyId),
      targetLevel: 1,
    };
  }

  return null;
}

export function isBuyToPlaceEligible(
  state: RuntimeGameState,
  category: PurchaseCategory,
  economyId: string,
): boolean {
  return resolveBuyPlacementRequest(state, category, economyId) !== null;
}

/**
 * Checks purchase preconditions and exact cost using `src/core/economy.ts`
 * rules without mutating `state`.
 */
export function checkPurchaseEligibility(
  state: RuntimeGameState,
  req: PurchasePlacementRequest,
): PurchaseEligibilityResult {
  if (req.freeRelocation) {
    if (!isStructureOwned(state, req.structureId)) {
      return { ok: false, cost: 0, reason: "Yapı artık sahip olunanlar arasında değil." };
    }
    return { ok: true, cost: 0 };
  }

  if (isStructureActive(state, req.structureId)) {
    return { ok: false, cost: 0, reason: "Bu yapı zaten inşa edildi." };
  }

  const god = isGodMode(state);
  const officeLevel = state.officeLevel ?? 1;

  if (req.category === "facility") {
    const id = req.economyId as FacilityId;
    const def = FACILITY_UPGRADES.find((u) => u.id === id);
    if (!def) return { ok: false, cost: 0, reason: "Geçersiz tesis." };
    const current = Math.max(0, Math.floor(state.facilities[id] ?? 0));
    if (current >= def.maxLevel) return { ok: false, cost: 0, reason: "Tesis maksimum seviyede." };
    const cost = getUpgradeCost(def, current);
    if (!god && id === "evCharger" && current === 0 && !state.rearLandUnlocked) {
      return { ok: false, cost, reason: "Önce Arka Arazi'yi satın almalısın." };
    }
    const reqOffice = getRequiredOfficeLevelForFacilityLevel(current + 1);
    if (!god && officeLevel < reqOffice) {
      return { ok: false, cost, reason: `Yönetim Ofisi Sv.${reqOffice} gerekli.` };
    }
    if (!god && state.cash < cost) {
      return { ok: false, cost, reason: "Bu yapı için yeterli paran yok." };
    }
    return { ok: true, cost };
  }

  if (req.category === "station") {
    const id = req.economyId as StationUpgradeId;
    const def = STATION_UPGRADES.find((u) => u.id === id);
    if (!def) return { ok: false, cost: 0, reason: "Geçersiz yükseltme." };
    const current = Math.max(0, Math.floor(state.upgrades[id] ?? 0));
    if (current >= def.maxLevel) return { ok: false, cost: 0, reason: "Maksimum seviyede." };
    const nextLevel = current + 1;
    const cost = getUpgradeCost(def, current);
    const reqOffice = getRequiredOfficeLevelForStationUpgrade(id, nextLevel);
    if (!god && officeLevel < reqOffice) {
      return { ok: false, cost, reason: `Yönetim Ofisi Sv.${reqOffice} gerekli.` };
    }
    if (id === "pumps" && !god && current >= Math.min(def.maxLevel, getMaxPumpsAllowed(state))) {
      return { ok: false, cost, reason: "Yeni pompa için istasyon sahasını büyütmelisin." };
    }
    if (!god && state.cash < cost) {
      return { ok: false, cost, reason: "Bu yapı için yeterli paran yok." };
    }
    return { ok: true, cost };
  }

  if (req.category === "investment") {
    const id = req.economyId as InvestmentId;
    const check = canBuyInvestment(state, id);
    if (!check.ok) {
      if (check.requiredOfficeLevel !== undefined) {
        return {
          ok: false,
          cost: check.cost,
          reason: `Yönetim Ofisi Sv.${check.requiredOfficeLevel} gerekli.`,
        };
      }
      if (check.requiredTier !== undefined) {
        return {
          ok: false,
          cost: check.cost,
          reason: `Saha Sv.${check.requiredTier} gerekli.`,
        };
      }
      if (!god && state.cash < check.cost) {
        return { ok: false, cost: check.cost, reason: "Bu yapı için yeterli paran yok." };
      }
      return { ok: false, cost: check.cost, reason: "Bu yatırım şu an yapılamaz." };
    }
    return { ok: true, cost: check.cost };
  }

  if (req.category === "rearFacility") {
    const id = req.economyId as RearFacilityId;
    const check = canBuyRearFacilityUpgrade(state, id);
    if (!check.ok) {
      const reason =
        !god && state.cash < check.cost && state.rearLandUnlocked && !check.requiredOfficeLevel
          ? "Bu yapı için yeterli paran yok."
          : check.reason === "Önce arka araziyi satın almalısın."
            ? "Önce Arka Arazi'yi satın almalısın."
            : check.reason === "Yetersiz bakiye."
              ? "Bu yapı için yeterli paran yok."
              : check.reason ?? "Arka tesis şu an inşa edilemez.";
      return { ok: false, cost: check.cost, reason };
    }
    return { ok: true, cost: check.cost };
  }

  if (req.category === "hospitality") {
    const id = req.economyId as HospitalityFacilityId;
    const check = canBuyHospitalityUpgrade(state, id);
    if (!check.ok) {
      const reason =
        !god && !state.eastWingUnlocked
          ? "Önce Doğu Kanadı'nı satın almalısın."
          : check.reason === "Yetersiz bakiye."
            ? "Bu yapı için yeterli paran yok."
            : check.reason ?? "Konaklama tesisi şu an inşa edilemez.";
      return { ok: false, cost: check.cost, reason };
    }
    return { ok: true, cost: check.cost };
  }

  return { ok: false, cost: 0, reason: "Geçersiz yapı." };
}

/**
 * Translates raw layout/routing/eligibility errors into concise, player-facing
 * Turkish reasons for the construction bar.
 */
export function formatPlacementError(
  rawError: string,
  move: [number, number, number] | undefined,
  state: RuntimeGameState,
  structureId: string,
  eligibility?: PurchaseEligibilityResult | null,
): string {
  if (rawError) {
    const lower = rawError.toLocaleLowerCase("tr-TR");
    if (lower.includes("doğu kanadını aç")) {
      return "Önce Doğu Kanadı'nı satın almalısın.";
    }
    if (lower.includes("arka araziyi aç")) {
      return "Önce Arka Arazi'yi satın almalısın.";
    }
    if (lower.includes("yol veya arazi sınırında")) {
      const p = resolve(move ? { [structureId]: move } : {}, structureId);
      if (Math.abs(p.x) - p.w < 6) {
        return "Ana yol üzerine inşa edilemez.";
      }
      return "Arazi sınırının dışındasın.";
    }
    if (lower.includes("çakışıyor")) {
      const selfName = items[structureId]?.[0];
      const match = rawError.match(/^(.+?)\s+ile\s+(.+?)\s+çakışıyor/);
      if (match && selfName) {
        const other = match[1] === selfName ? match[2] : match[1];
        return `${other} ile çakışıyor.`;
      }
      return rawError.endsWith(".") ? rawError : rawError + ".";
    }
    if (
      lower.includes("otopark yolunu kapatıyor") ||
      lower.includes("girişi kapalı") ||
      lower.includes("çıkışı kapalı")
    ) {
      return "Araç girişini kapatıyor.";
    }
    if (lower.includes("yolu kapalı")) {
      return "Bu konumda servis yolu oluşturulamıyor.";
    }
    return rawError.endsWith(".") ? rawError : rawError + ".";
  }

  if (eligibility && !eligibility.ok) {
    return eligibility.reason ?? "Bu yapı için yeterli paran yok.";
  }

  // Defensive check if state was mutated externally after validation
  if (move && !state.eastWingUnlocked) {
    const p = resolve({ [structureId]: move }, structureId);
    if (p.x + p.w > EAST_WING_MIN_X) return "Önce Doğu Kanadı'nı satın almalısın.";
  }
  return "";
}

/**
 * Smart initial placement finder:
 * 1. Tries the structure's default coordinates `[origX, origZ, 0]` first.
 * 2. If occupied or route-blocked (e.g. Cafe already occupies default parkingLot
 *    slot `[31, 16, 0]`), searches unlocked yard cells sorted by proximity to
 *    default coordinates (trying rotation 0 first, then 90-degree turns) and
 *    returns the nearest fully routable valid position.
 */
export function findInitialPlacement(
  state: RuntimeGameState,
  baseMoves: Moves,
  structureId: string,
  extraOpts?: Omit<OwnershipOptions, "candidateId">,
): InitialPlacementResult {
  const spec = items[structureId];
  const opts: OwnershipOptions = {
    candidateId: structureId,
    extraOwnedIds: extraOpts?.extraOwnedIds,
    excludeIds: extraOpts?.excludeIds,
  };
  const defMove = placement(structureId, spec[1], spec[2], 0) as [number, number, number];
  const defDraftMoves: Moves = { ...baseMoves, [structureId]: defMove };
  const defCheck = checkDraft(state, defDraftMoves, opts) as InitialPlacementResult["draft"];
  if (!defCheck.error) {
    return { move: defMove, draft: defCheck, found: true };
  }

  const origX = spec[1];
  const origZ = spec[2];
  const origSide = Math.sign(origX) || 1;
  const maxEastX = state.eastWingUnlocked ? WORLD_OUTER_X : EAST_WING_MIN_X;
  const minWestZ = state.rearLandUnlocked ? -BUILD_HALF_LENGTH : REAR_LAND_MAX_Z;

  const candidates: Array<{
    move: [number, number, number];
    score: number;
  }> = [];

  for (const r of [0, 1, 2, 3]) {
    const w = r % 2 ? spec[4] : spec[3];
    const h = r % 2 ? spec[3] : spec[4];
    const seen = new Set<string>();

    const collectSide = (minX: number, maxX: number, minZ: number, maxZ: number, side: number) => {
      for (let rawX = minX + w; rawX <= maxX - w; rawX += 2) {
        for (let rawZ = minZ + h; rawZ <= maxZ - h; rawZ += 2) {
          const snapped = placement(structureId, rawX, rawZ, r) as [number, number, number];
          const key = `${snapped[0]},${snapped[1]},${snapped[2]}`;
          if (seen.has(key)) continue;
          seen.add(key);

          const testMoves: Moves = { ...baseMoves, [structureId]: snapped };
          if (validatePlan(testMoves, state, undefined, opts)) continue;

          const d2 = (snapped[0] - origX) ** 2 + (snapped[1] - origZ) ** 2;
          const sidePenalty = side === origSide ? 0 : 1200;
          const rotPenalty = r === 0 ? 0 : 60 + r * 8;
          candidates.push({ move: snapped, score: d2 + sidePenalty + rotPenalty });
        }
      }
    };

    // East unlocked yard (symmetric Z = [-48, +48])
    collectSide(ROAD_HALF_WIDTH, maxEastX, -BUILD_HALF_LENGTH, BUILD_HALF_LENGTH, 1);
    // West unlocked yard (Z = [minWestZ, +48])
    collectSide(-WORLD_OUTER_X, -ROAD_HALF_WIDTH, minWestZ, BUILD_HALF_LENGTH, -1);
  }

  candidates.sort((a, b) => a.score - b.score);

  const MAX_ROUTE_PROBES = 28;
  const limit = Math.min(candidates.length, MAX_ROUTE_PROBES);
  for (let i = 0; i < limit; i++) {
    const move = candidates[i].move;
    const testMoves: Moves = { ...baseMoves, [structureId]: move };
    const draft = checkDraft(state, testMoves, opts) as InitialPlacementResult["draft"];
    if (!draft.error) {
      return { move, draft, found: true };
    }
  }

  return { move: defMove, draft: defCheck, found: false };
}

/**
 * Returns free-relocation placement requests for any owned structure bought
 * outside 3D (e.g. in 2D classic mode) whose 3D default slot collides with an
 * explicitly placed building in `state.layout3d`.
 */
export function findPendingFreePlacements(
  state: RuntimeGameState,
): PurchasePlacementRequest[] {
  const moves = state.layout3d?.current.moves ?? {};
  const ids = findUnplacedDefaultConflicts(state, moves);
  const requests: PurchasePlacementRequest[] = [];

  for (const id of ids) {
    if (id === "parkingLot" || id === "airWater") {
      requests.push({
        category: "station",
        economyId: id,
        structureId: id,
        title: titleForStructure(id),
        targetLevel: Math.max(1, state.upgrades[id] ?? 1),
        freeRelocation: true,
      });
    } else if (id.startsWith("pump")) {
      const idx = Number(id.slice(4));
      requests.push({
        category: "station",
        economyId: "pumps",
        structureId: id,
        title: titleForStructure(id),
        targetLevel: idx + 1,
        freeRelocation: true,
      });
    } else if (id === "freight") {
      requests.push({
        category: "investment",
        economyId: "heavyTruckBay",
        structureId: "freight",
        title: titleForStructure("freight"),
        targetLevel: 1,
        freeRelocation: true,
      });
    } else if (FACILITY_UPGRADES.some((f) => f.id === id)) {
      requests.push({
        category: "facility",
        economyId: id,
        structureId: id,
        title: titleForStructure(id),
        targetLevel: Math.max(1, state.facilities[id as FacilityId] ?? 1),
        freeRelocation: true,
      });
    } else if (REAR_FACILITY_UPGRADES.some((f) => f.id === id)) {
      requests.push({
        category: "rearFacility",
        economyId: id,
        structureId: id,
        title: titleForStructure(id),
        targetLevel: Math.max(1, state.rearFacilities[id as RearFacilityId] ?? 1),
        freeRelocation: true,
      });
    } else if (id in HOSPITALITY_FACILITY_DEFS) {
      requests.push({
        category: "hospitality",
        economyId: id,
        structureId: id,
        title: titleForStructure(id),
        targetLevel: Math.max(1, state.hospitality[id as HospitalityFacilityId] ?? 1),
        freeRelocation: true,
      });
    }
  }
  return requests;
}

// Per-state in-flight re-entrancy guard prevents double-purchase from rapid double-clicks.
const activeCommits = new WeakSet<RuntimeGameState>();

/**
 * Atomically validates eligibility + placement, prepares the next route network,
 * executes the single authoritative `economy.ts` purchase (or 0-cost free relocation),
 * commits the layout via `applyLayoutTransaction`, and emits purchase events once.
 *
 * If ANY check fails, ZERO cash is deducted, ZERO ownership changes, and ZERO
 * residual `moves[id]` is written.
 */
export function commitBuyPlacementTransaction(params: {
  state: RuntimeGameState;
  bus: EventBus;
  bays: Bay[];
  visits: ServiceVisit[];
  fleet: DeliveryFleet;
  op: Operations;
  request: PurchasePlacementRequest;
  move: [number, number, number];
  currentNet: StationNetwork;
  prebuiltNet?: StationNetwork | null;
  excludeIds?: Iterable<string> | null;
}): BuyPlacementCommitResult {
  const {
    state,
    bus,
    bays,
    visits,
    fleet,
    op,
    request,
    move,
    currentNet,
    prebuiltNet,
    excludeIds,
  } = params;

  if (activeCommits.has(state)) {
    return {
      ok: false,
      error: "İşlem devam ediyor.",
      cost: 0,
      level: 0,
      structureId: request.structureId,
    };
  }

  activeCommits.add(state);
  try {
    // 1. Re-verify economic eligibility & preconditions BEFORE touching state
    const eligibility = checkPurchaseEligibility(state, request);
    if (!eligibility.ok) {
      return {
        ok: false,
        error: eligibility.reason ?? "Satın alma koşulları sağlanmıyor.",
        cost: eligibility.cost,
        level: 0,
        structureId: request.structureId,
      };
    }

    const baseMoves = state.layout3d?.current.moves ?? {};
    const nextMoves: Moves = {
      ...baseMoves,
      [request.structureId]: [move[0], move[1], move[2]],
    };
    const nextPaint = { ...(state.layout3d?.current.paint ?? {}) };
    const nextTemplates = structuredClone(state.layout3d?.templates ?? []);
    const nextPlan: Layout = {
      current: { moves: nextMoves, paint: nextPaint },
      templates: nextTemplates,
    };

    const candidateOpts: OwnershipOptions = {
      candidateId: request.structureId,
      excludeIds: excludeIds ?? undefined,
    };

    // 2. Re-validate placement & routing using Paket 9B.3-A `{ candidateId }` API
    const planErr = validatePlan(nextMoves, state, undefined, candidateOpts);
    if (planErr) {
      return {
        ok: false,
        error: formatPlacementError(planErr, move, state, request.structureId, eligibility),
        cost: eligibility.cost,
        level: 0,
        structureId: request.structureId,
      };
    }

    const draftCheck = checkDraft(state, nextMoves, candidateOpts) as {
      error: string;
      net?: StationNetwork;
    };
    if (draftCheck.error) {
      return {
        ok: false,
        error: formatPlacementError(draftCheck.error, move, state, request.structureId, eligibility),
        cost: eligibility.cost,
        level: 0,
        structureId: request.structureId,
      };
    }

    const nextRevision = (currentNet.revision ?? 0) + 1;
    const expectedTopology = trafficLayoutKey(nextMoves, state, candidateOpts);
    const preparedNet: StationNetwork =
      prebuiltNet && !prebuiltNet.error && prebuiltNet.topologyKey === expectedTopology
        ? Object.assign(prebuiltNet, { revision: nextRevision })
        : draftCheck.net && !draftCheck.net.error && draftCheck.net.topologyKey === expectedTopology
          ? Object.assign(draftCheck.net, { revision: nextRevision })
          : (network(nextMoves, nextRevision, state, candidateOpts) as unknown as StationNetwork);

    if (preparedNet.error) {
      return {
        ok: false,
        error: formatPlacementError(preparedNet.error, move, state, request.structureId, eligibility),
        cost: eligibility.cost,
        level: 0,
        structureId: request.structureId,
      };
    }

    // Verify no active parked vehicle would be stranded
    const parkingActiveAfter =
      request.structureId === "parkingLot" || isStructureActive(state, "parkingLot", candidateOpts);
    if (
      parkingActiveAfter &&
      op.parked.some((parked) => {
        const pair = preparedNet.parking(parked);
        return (
          pair.exit.routeMeta?.blocked ||
          (parked.stage === "transfer" && pair.arrival.routeMeta?.blocked)
        );
      })
    ) {
      return {
        ok: false,
        error: "Araç girişini kapatıyor.",
        cost: eligibility.cost,
        level: 0,
        structureId: request.structureId,
      };
    }

    // 3. Execute single authoritative economy purchase (skipped for 0-cost free relocation)
    let paidCost = 0;
    let newLevel = request.targetLevel;

    if (!request.freeRelocation) {
      if (request.category === "facility") {
        const res = buyFacilityUpgrade(state, request.economyId as FacilityId);
        if (!res.ok) {
          return {
            ok: false,
            error: "Satın alma tamamlanamadı.",
            cost: res.cost,
            level: res.level,
            structureId: request.structureId,
          };
        }
        paidCost = res.cost;
        newLevel = res.level;
      } else if (request.category === "station") {
        const res = buyStationUpgrade(state, request.economyId as StationUpgradeId);
        if (!res.ok) {
          return {
            ok: false,
            error: "Satın alma tamamlanamadı.",
            cost: res.cost,
            level: res.level,
            structureId: request.structureId,
          };
        }
        paidCost = res.cost;
        newLevel = res.level;
      } else if (request.category === "investment") {
        const res = buyInvestmentUpgrade(state, request.economyId as InvestmentId);
        if (!res.ok) {
          return {
            ok: false,
            error: "Satın alma tamamlanamadı.",
            cost: res.cost,
            level: res.level,
            structureId: request.structureId,
          };
        }
        paidCost = res.cost;
        newLevel = res.level;
      } else if (request.category === "rearFacility") {
        const res = buyRearFacilityUpgrade(state, request.economyId as RearFacilityId);
        if (!res.ok) {
          return {
            ok: false,
            error: res.reason ?? "Satın alma tamamlanamadı.",
            cost: res.cost,
            level: res.level,
            structureId: request.structureId,
          };
        }
        paidCost = res.cost;
        newLevel = res.level;
      } else if (request.category === "hospitality") {
        const res = buyHospitalityUpgrade(state, request.economyId as HospitalityFacilityId);
        if (!res.ok) {
          return {
            ok: false,
            error: res.reason ?? "Satın alma tamamlanamadı.",
            cost: res.cost,
            level: res.level,
            structureId: request.structureId,
          };
        }
        paidCost = res.cost;
        newLevel = res.level;
      }
    }

    // 4. Commit layout atomically in the exact same synchronous tick (0-frame flicker protection)
    const remainingConflicts = findUnplacedDefaultConflicts(state, nextMoves);
    if (remainingConflicts.length > 0) {
      // Other 2D-bought conflicts may still exist; commit moves directly while updating traffic safely.
      const safeNet = network(nextMoves, nextRevision, state, {
        excludeIds: remainingConflicts,
      }) as unknown as StationNetwork;
      state.layout3d = nextPlan;
      op.setNetwork(safeNet, nextMoves);
      fleet.setRouteDurations(safeNet.depot, nextRevision, safeNet);
      for (const b of bays) b.transitionToNetwork(safeNet);
      for (const v of visits) v.transitionToNetwork(safeNet);
      bus.emit("state:changed");
      return {
        ok: true,
        cost: paidCost,
        level: newLevel,
        structureId: request.structureId,
        move: [move[0], move[1], move[2]],
        net: safeNet,
        structuralChange: true,
        revision: nextRevision,
      };
    }

    const tx = applyLayoutTransaction({
      state,
      bus,
      bays,
      visits,
      fleet,
      op,
      plan: nextPlan,
      currentNet,
      prebuiltNet: preparedNet,
      forceStructural: true,
    });

    if (!tx.ok) {
      // Should be unreachable because we pre-validated with identical candidateOpts,
      // but guard cleanly against any unexpected mismatch.
      state.layout3d = nextPlan;
      op.setNetwork(preparedNet, nextMoves);
      fleet.setRouteDurations(preparedNet.depot, nextRevision, preparedNet);
      for (const b of bays) b.transitionToNetwork(preparedNet);
      for (const v of visits) v.transitionToNetwork(preparedNet);
      bus.emit("state:changed");
    }

    // 5. Emit standard purchase events ONCE (skipped for 0-cost free relocation)
    if (!request.freeRelocation) {
      if (request.category === "facility") {
        bus.emit("scene:giftReveal", { kind: "facility", id: request.economyId });
        bus.emit("upgrade:bought", {
          category: "facility",
          id: request.economyId as FacilityId,
          level: newLevel,
        });
      } else if (request.category === "station") {
        if (request.economyId === "pumps") {
          bus.emit("scene:giftReveal", { kind: "pump", pumpIndex: newLevel - 1 });
        } else if (request.economyId === "parkingLot") {
          bus.emit("scene:giftReveal", { kind: "parkingLot" });
        } else if (request.economyId === "airWater") {
          bus.emit("scene:giftReveal", { kind: "airWater" });
        }
        bus.emit("upgrade:bought", {
          category: "station",
          id: request.economyId as StationUpgradeId,
          level: newLevel,
        });
      } else if (request.category === "investment") {
        bus.emit("upgrade:bought", {
          category: "investment",
          id: request.economyId as InvestmentId,
          level: newLevel,
        });
        if (request.economyId === "heavyTruckBay") {
          bus.emit("toast", {
            text: "TIR & Ağır Vasıta Hızlı Dizel Peronu açıldı! Dev tırlar yüksek ciroyla geliyor.",
            tone: "gold",
          });
        }
      } else if (request.category === "rearFacility") {
        bus.emit("scene:giftReveal", { kind: "rearFacility", id: request.economyId });
        bus.emit("rearFacility:bought", {
          id: request.economyId as RearFacilityId,
          level: newLevel,
        });
      } else if (request.category === "hospitality") {
        bus.emit("scene:giftReveal", { kind: "hospitality", id: request.economyId });
        bus.emit("hospitality:bought", {
          id: request.economyId as HospitalityFacilityId,
          level: newLevel,
        });
      }
      bus.emit("state:changed");
    } else {
      bus.emit("toast", {
        text: `${request.title} ücretsiz olarak yeni konumuna yerleştirildi.`,
        tone: "success",
      });
      bus.emit("state:changed");
    }

    return {
      ok: true,
      cost: paidCost,
      level: newLevel,
      structureId: request.structureId,
      move: [move[0], move[1], move[2]],
      net: tx.ok ? tx.net : preparedNet,
      structuralChange: tx.ok ? tx.structuralChange : true,
      revision: tx.ok ? tx.revision : nextRevision,
    };
  } finally {
    activeCommits.delete(state);
  }
}
