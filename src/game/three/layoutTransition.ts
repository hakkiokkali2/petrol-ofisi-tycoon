import {
  isStructureActive,
  validatePlan,
  type OwnershipOptions,
  type Layout,
  type Moves,
} from "./layout";
import { network, trafficLayoutKey } from "./network.js";
import type { Bay } from "./bay";
import type { ServiceVisit } from "./services";
import type { DeliveryFleet } from "./delivery";
import type { Operations } from "./operations";
import type { StationNetwork } from "./traffic";
import type { RuntimeGameState } from "../../core/types";
import type { EventBus } from "../../core/eventBus";

export interface LayoutTransactionResult {
  ok: boolean;
  error?: string;
  structuralChange: boolean;
  net: StationNetwork;
  revision: number;
  changedIds: string[];
}

export function diffMovedIds(prev: Moves = {}, next: Moves = {}): string[] {
  const ids = new Set([...Object.keys(prev), ...Object.keys(next)]);
  const changed: string[] = [];
  for (const id of ids) {
    const a = prev[id];
    const b = next[id];
    if (!a && !b) continue;
    if (!a || !b || a[0] !== b[0] || a[1] !== b[1] || a[2] !== b[2]) {
      changed.push(id);
    }
  }
  return changed;
}

// Atomic instant layout transaction: validates, prepares the network, transitions all active
// vehicles without draining traffic, preserves orders/payments/service progress, and commits.
export function applyLayoutTransaction(params: {
  state: RuntimeGameState;
  bus: EventBus;
  bays: Bay[];
  visits: ServiceVisit[];
  fleet: DeliveryFleet;
  op: Operations;
  plan: Layout;
  currentNet: StationNetwork;
  prebuiltNet?: StationNetwork;
  forceStructural?: boolean;
  ownership?: OwnershipOptions;
  purchase?: {
    ownership: OwnershipOptions;
    // Run the economic action only after the final route and parking checks.
    authorize: () => string | undefined;
    rollback: () => void;
  };
}): LayoutTransactionResult {
  const {
    state,
    bus,
    bays,
    visits,
    fleet,
    op,
    plan,
    currentNet,
    prebuiltNet,
    forceStructural,
  } = params;
  const prevMoves = state.layout3d?.current.moves ?? {};
  const nextMoves = plan.current.moves ?? {};

  const opts = params.purchase?.ownership ?? params.ownership;
  const error = validatePlan(nextMoves, state, undefined, opts);
  if (error) {
    return {
      ok: false,
      error,
      structuralChange: false,
      net: currentNet,
      revision: currentNet.revision ?? 0,
      changedIds: [],
    };
  }

  const changedIds = diffMovedIds(prevMoves, nextMoves);
  const prevTrafficKey = trafficLayoutKey(prevMoves, state, opts);
  const nextTrafficKey = trafficLayoutKey(nextMoves, state, opts);
  const structuralChange =
    Boolean(params.purchase || forceStructural) ||
    (changedIds.length > 0 && prevTrafficKey !== nextTrafficKey);

  if (!structuralChange) {
    // Paint-only or identical moves: commit layout without touching traffic revision or active vehicles.
    state.layout3d = plan;
    bus.emit("state:changed");
    return {
      ok: true,
      structuralChange: false,
      net: currentNet,
      revision: currentNet.revision ?? 0,
      changedIds,
    };
  }

  const nextRevision = (currentNet.revision ?? 0) + 1;
  const nextNet: StationNetwork =
    prebuiltNet && !prebuiltNet.error && prebuiltNet.topologyKey === nextTrafficKey
      ? Object.assign(prebuiltNet, { revision: nextRevision })
      : (network(nextMoves, nextRevision, state, opts) as unknown as StationNetwork);

  const blockedParking =
    isStructureActive(state, "parkingLot", opts) &&
    op.parked.some((parked) => {
      const pair = nextNet.parking(parked);
      return (
        pair.exit.routeMeta?.blocked ||
        (parked.stage === "transfer" && pair.arrival.routeMeta?.blocked)
      );
    });
  if (nextNet.error || blockedParking) {
    return {
      ok: false,
      error: nextNet.error || "Otopark yolu kapalı.",
      structuralChange: false,
      net: currentNet,
      revision: currentNet.revision ?? 0,
      changedIds: [],
    };
  }

  const previous = state.layout3d;
  const bind = (net: StationNetwork, moves: Moves) => {
    op.setNetwork(net, moves);
    fleet.setRouteDurations(net.depot, net.revision ?? 0, net);
    for (const b of bays) b.transitionToNetwork(net);
    for (const v of visits) v.transitionToNetwork(net);
  };
  const failed = (error: string): LayoutTransactionResult => ({
    ok: false, error, structuralChange: false, net: currentNet,
    revision: currentNet.revision ?? 0, changedIds: [],
  });

  try {
    const denied = params.purchase?.authorize();
    if (denied) {
      params.purchase?.rollback();
      return failed(denied);
    }
    state.layout3d = plan;
    bind(nextNet, nextMoves);
  } catch (err) {
    if (!params.purchase) throw err;
    const needsRebind = state.layout3d === plan;
    state.layout3d = previous;
    params.purchase.rollback();
    if (needsRebind) bind(currentNet, prevMoves);
    console.error("İnşaat işlemi geri alındı", err);
    return failed("İnşaat tamamlanamadı. Önceki düzen korundu.");
  }

  bus.emit("state:changed");
  return {
    ok: true,
    structuralChange: true,
    net: nextNet,
    revision: nextRevision,
    changedIds,
  };
}
