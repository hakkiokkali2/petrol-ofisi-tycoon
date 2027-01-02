import { frozen } from "../../core/stationPolicy";
import type { Layout } from "./layout";
import { computeNightFactor } from "../../core/daylight";
import { soundEngine } from "../../core/audio";
import { Operations } from "./operations";
import { rosterJobs, type Duty } from "./staff";
import { creditModel } from "./catalog";
import { DeliveryFleet } from "./delivery";
import { getSpawnIntervalSec } from "../../core/economy";
import { formatTL } from "../../core/format";
import type { EventBus } from "../../core/eventBus";
import type { RuntimeGameState } from "../../core/types";
import { ServiceVisit } from "./services";
import { LANES, SHOPS } from "./sites";
import { FACILITY_ID_LIST } from "../../core/config";
import { Bay, dispatchNext } from "./bay";
import { createView } from "./view.js";
import type { StationNetwork } from "./traffic";
import { applyLayoutTransaction } from "./layoutTransition";
import {
  commitBuyPlacementTransaction,
  findPendingFreePlacements,
} from "./buyPlacement";
import {
  createCustomerInspectionCard,
  type CustomerInspectionCardController,
} from "./customerCard";
import {
  createDeliveryInspectionCard,
  type DeliveryInspectionCardController,
} from "./deliveryCard";
import {
  createStationInspectionCard,
  type StationInspectionCardController,
} from "./stationCard";
import {
  createSceneBubbles,
  type SceneBubblesController,
} from "./sceneBubbles";
import { catalogId } from "./catalog";
import { VEHICLE_SPECS } from "../../core/config";
import "./station.css";

export function createStationGame(
  parentId: string,
  state: RuntimeGameState,
  bus: EventBus,
  canvas?: HTMLCanvasElement,
) {
  const host = document.getElementById(parentId)!;
  const bays = LANES.map((_, i) => new Bay(i));
  const visits = FACILITY_ID_LIST.map((id) => new ServiceVisit(id));
  const fleet = new DeliveryFleet(state, bus);
  const op = new Operations(state, bus, bays);
  let jobs: Duty[] = [];
  let customerCard: CustomerInspectionCardController | null = null;
  let deliveryCard: DeliveryInspectionCardController | null = null;
  let stationCard: StationInspectionCardController | null = null;
  let bubbles: SceneBubblesController | null = null;
  const view = createView(
    canvas,
    host,
    bays,
    visits,
    fleet,
    op,
    (id) => {
      if (state.started)
        bus.emit("scene:focusUpgrade", {
          tab: "facilities",
          selector: '[data-card-id="facility-' + id + '"]',
          openShopId: state.facilities[id] ? id : undefined,
        });
    },
    (target) =>
      bus.emit("scene:focusUpgrade", {
        tab: "station",
        selector:
          target === "prices"
            ? "#fuel-market-section"
            : '[data-card-id="station-pumps"]',
      }),
    (snap) => {
      if (snap) {
        deliveryCard?.close();
        stationCard?.close();
      }
      if (!customerCard) return;
      if (snap) customerCard.open(snap);
      else customerCard.close();
    },
    (hit) => {
      if (hit) {
        customerCard?.close();
        stationCard?.close();
        view.setSelectedCustomerId(null);
      }
      if (!deliveryCard) return;
      if (hit) deliveryCard.open(hit);
      else deliveryCard.close();
    },
    (target) => {
      if (target) {
        customerCard?.close();
        deliveryCard?.close();
        view.setSelectedCustomerId(null);
        stationCard?.open(target);
      } else {
        stationCard?.close();
      }
    },
  );
  customerCard = createCustomerInspectionCard(host, view, op, visits, state);
  deliveryCard = createDeliveryInspectionCard(
    host,
    fleet,
    () => view.getDeliveryTrucks(),
    state,
  );
  stationCard = createStationInspectionCard(
    host,
    state,
    bus,
    bays,
    visits,
    op,
    fleet,
    (el) => view.trackButton?.(el),
  );
  bubbles = createSceneBubbles(host, state, bays, visits, op);
  const closeAllCards = () => {
    customerCard?.close();
    deliveryCard?.close();
    stationCard?.close();
    view.setSelectedCustomerId(null);
  };
  bus.on("game:reset", closeAllCards);
  bus.on("game:branchExpanded", closeAllCards);
  bus.on("scene:focusUpgrade", closeAllCards);
  // Ensure the first route network is wired into Operations and DeliveryFleet before simulation begins.
  const initialNet = view.getNetwork();
  if (initialNet) {
    op.setNetwork(initialNet);
    fleet.setRouteDurations(initialNet.depot, initialNet.revision ?? 0, initialNet);
  }
  const bar = document.createElement("div");
  bar.className = "pump-controls";
  host.after(bar);
  const reset = document.createElement("button");
  reset.textContent = "Tüm alan";
  reset.onclick = () => {
    const all = reset.textContent === "Tüm alan";
    view.reset(all, !all);
    reset.textContent = all ? "Yakın" : "Tüm alan";
  };
  bar.append(reset);
  const alert = document.createElement("button");
  alert.className = "scene-alert";
  alert.hidden = true;
  host.after(alert);
  alert.onclick = () => op.clean();

  // Instant atomic layout application + interactive Buy-to-Place commit.
  const dismissedFreeRelocations = new Set<string>();
  const maybeOfferPendingFreePlacement = () => {
    if (!state.started || state.editing3d) return;
    const pending = findPendingFreePlacements(state).find(
      (req) => !dismissedFreeRelocations.has(req.structureId),
    );
    if (!pending) return;
    customerCard?.close();
    deliveryCard?.close();
    view.setSelectedCustomerId(null);
    view.startBuyPlacement(pending);
  };

  const editButton = view.edit(
    (plan: Layout, prebuiltNet?: StationNetwork, excludeIds?: Set<string> | null) => {
      const tx = applyLayoutTransaction({
        state,
        bus,
        bays,
        visits,
        fleet,
        op,
        plan,
        currentNet: view.getNetwork(),
        prebuiltNet,
        ownership: excludeIds?.size ? { excludeIds } : undefined,
      });
      if (!tx.ok) {
        bus.emit("toast", {
          text: tx.error || "Düzen uygulanamadı.",
          tone: "warn",
        });
        return tx;
      }
      view.commitLayout(plan, tx.net, tx.structuralChange);
      jobs = rosterJobs(state, bays);
      op.staffTasks.step(0, jobs, op, visits, fleet, tx.revision);
      return tx;
    },
    (req, chosenMove, prebuiltNet, excludeIds) => {
      const res = commitBuyPlacementTransaction({
        state,
        bus,
        bays,
        visits,
        fleet,
        op,
        request: req,
        move: chosenMove,
        currentNet: view.getNetwork(),
        prebuiltNet,
        excludeIds,
      });
      if (!res.ok || !res.net) return res;
      if (state.layout3d) {
        view.commitLayout(
          state.layout3d,
          res.net,
          res.structuralChange ?? true,
        );
      }
      dismissedFreeRelocations.delete(req.structureId);
      soundEngine.playUpgradeBuy();
      soundEngine.triggerHaptic(10);
      jobs = rosterJobs(state, bays);
      op.staffTasks.step(0, jobs, op, visits, fleet, res.revision ?? 0);
      return res;
    },
  );
  editButton.hidden = !state.started;

  bus.on("scene:startBuyPlacement", (req) => {
    if (!state.started) return;
    // Paket 9B.2/9E.5 card lock: close customer/staff/delivery cards & clear selection before placement mode.
    customerCard?.close();
    deliveryCard?.close();
    stationCard?.close();
    view.setSelectedCustomerId(null);
    view.startBuyPlacement(req);
  });
  bus.on("scene:buyPlacementClosed", ({ committed, structureId }) => {
    if (!committed) {
      dismissedFreeRelocations.add(structureId);
    } else {
      dismissedFreeRelocations.delete(structureId);
      maybeOfferPendingFreePlacement();
    }
  });
  bus.on("game:started", () => {
    dismissedFreeRelocations.clear();
    maybeOfferPendingFreePlacement();
  });
  bus.on("game:reset", () => {
    dismissedFreeRelocations.clear();
  });
  bus.on("game:branchExpanded", () => {
    dismissedFreeRelocations.clear();
  });

  let timer = 0,
    corpSpawnTimer = 14,
    next = 0,
    last = performance.now(),
    hud = 0;
  const clear = () => {
    jobs = [];
    timer = next = 0;
    corpSpawnTimer = 14;
    op.departures.length = 0;
    bays.forEach((b) => b.reset());
    visits.forEach((v) => v.reset());
    bubbles?.hideAll();
    stationCard?.close();
    view.clearTransientVisuals?.();
    view.reset(false);
    reset.textContent = "Tüm alan";
  };
  bus.on("game:reset", clear);
  bus.on("game:branchExpanded", clear);
  let reportedFault = -1;
  bus.on("pump:repair", ({ index }) => {
    if (state.started && index === op.broken) op.repair(index, 1);
  });
  function controls() {
    if (reportedFault !== op.broken) {
      reportedFault = op.broken;
      bus.emit("pump:fault", { index: reportedFault });
    }
    alert.hidden = !state.started || !op.spill;
    alert.textContent = "Döküntüyü temizle";
    bar.hidden = !state.started;
  }
  const loop = {
    running: true,
    sleep() {
      this.running = false;
    },
    wake() {
      this.running = true;
      last = performance.now();
    },
  };
  function frame(now: number) {
    requestAnimationFrame(frame);
    if (
      !loop.running ||
      document.hidden ||
      now - last < view.frameMs(state.settings.fpsMode)
    )
      return;
    const dt = Math.min(0.25, (now - last) / 1000);
    last = now;
    editButton.hidden = !state.started;
    editButton.disabled = false;
    if (state.editing3d) {
      stationCard?.close();
      bubbles?.hideAll();
      view.update(dt, computeNightFactor(state.dayTimeHours), jobs, state);
      return;
    }
    if (state.started && !frozen.has(state)) {
      const net = view.getNetwork();
      if (net) {
        op.setNetwork(net);
        const simDt = dt * state.settings.gameSpeed;
        // Sub-step simulation when frame drops occur so speeds & collision gaps stay consistent.
        const subSteps = Math.max(1, Math.ceil(simDt / 0.05));
        const stepDt = simDt / subSteps;
        const moves = state.layout3d?.current.moves ?? {};
        const rev = net.revision ?? 0;
        for (let step = 0; step < subSteps; step++) {
          const trafficCtx = {
            net,
            fleet,
            extraVisits: op.extraVisits,
            parked: op.parked,
          };
          op.traffic.step([...bays, ...op.departures], visits, stepDt, moves, trafficCtx);
          fleet.tick(stepDt, {
            fuel: op.traffic.speedFactor("fuel"),
            supply: op.traffic.speedFactor("supply"),
          });
          fleet.checkProactiveAutoReorder();
          for (let i = op.departures.length - 1; i >= 0; i--) {
            const b = op.departures[i];
            b.tick(state, stepDt, {
              net, route: net.lanes[b.index].exit, layoutRevision: rev,
              trafficFactor: op.traffic.speedFactor(b),
            });
            if (b.phase === "idle") op.departures.splice(i, 1);
          }
          timer -= stepDt;
          corpSpawnTimer = Math.max(0, corpSpawnTimer - stepDt);
          if (timer <= 0) {
            const activeRegulars = new Set<string>();
            for (const vehicle of [...bays, ...op.parked, ...op.departures]) {
              if (vehicle.look?.regularId) activeRegulars.add(vehicle.look.regularId);
            }
            const sent = dispatchNext(state, bays, next, (idx) => ({
              activeRegulars,
              route: net.lanes[idx]?.arrival,
              blocked: Boolean(
                net.lanes[idx]?.arrival?.routeMeta?.blocked ||
                  net.lanes[idx]?.exit?.routeMeta?.blocked,
              ),
              layoutRevision: rev,
            }));
            if (sent >= 0) {
              const b = bays[sent];
              const activeSla = state.corporateSla?.active;
              if (op.buses > 0 && !b.heavy && b.order) {
                b.order.kind = "bus";
                b.model = "bus";
                b.discovery = "van";
                b.order.liters = 80;
                op.buses--;
                b.journey = undefined;
                b.syncLook();
              } else if (
                activeSla &&
                corpSpawnTimer <= 0 &&
                !b.heavy &&
                b.order &&
                activeSla.servedToday < activeSla.dailyQuota &&
                state.fuels[activeSla.fuelType] >= 15
              ) {
                const spec = VEHICLE_SPECS[activeSla.vehicleKind];
                b.order.kind = activeSla.vehicleKind;
                b.order.fuel = activeSla.fuelType;
                b.order.liters = Math.floor(
                  spec.fuelMin + Math.random() * (spec.fuelMax - spec.fuelMin + 1),
                );
                b.model = activeSla.vehicleKind;
                b.discovery = catalogId(activeSla.vehicleKind);
                b.corporatePartner = activeSla.partnerName;
                b.journey = undefined;
                b.syncLook();
                corpSpawnTimer = Math.max(12, Math.floor(130 / Math.max(1, activeSla.dailyQuota)));
              }
              next = (sent + 1) % bays.length;
            }
            timer = sent < 0 ? 0.4 : getSpawnIntervalSec(state);
          }
          op.tick(stepDt, net, false);
          for (const visit of visits) {
            if (
              visit.phase === "arrival" &&
              visit.progress <= 0 &&
              op.traffic.blocked(visit)
            )
              continue;
            const phase =
              visit.phase === "arrival" || visit.phase === "exit"
                ? visit.phase
                : undefined;
            const factor =
              phase && !visit.walking ? op.traffic.speedFactor(visit) : 1;
            const service = net.shops[visit.id];
            if (
              !service ||
              (visit.phase === "idle" &&
                (service.arrival?.routeMeta?.blocked ||
                  service.exit?.routeMeta?.blocked))
            )
              continue;
            const route = phase ? service?.[phase] : undefined;
            const amount = visit.tick(state, stepDt, {
              route,
              trafficFactor: factor,
              layoutRevision: rev,
              demandDt: stepDt,
              net,
            });
            if (amount) {
              if (visit.look)
                creditModel(state, bus, visit.id === "evCharger" ? visit.model : undefined, visit.look);
              bus.emit("facility:serviceComplete", {
                facility: visit.id,
                amount,
              });
              bus.emit("toast", {
                text: SHOPS[visit.id].label + " · +" + formatTL(amount),
                tone: "success",
              });
              bus.emit("state:changed");
            }
          }
          jobs = rosterJobs(state, bays);
          op.staffTasks.step(stepDt, jobs, op, visits, fleet, rev);
          for (const b of bays) {
            if (
              b.phase === "arrival" &&
              b.progress <= 0 &&
              op.traffic.blocked(b)
            ) {
              b.arrivalWait += stepDt;
              continue;
            }
            const phase =
              b.phase === "arrival" || b.phase === "exit" ? b.phase : undefined;
            const factor = phase ? op.traffic.speedFactor(b) : 1;
            if (b.phase === "arrival" && factor < 0.25) {
              b.arrivalWait += stepDt;
              b.waitAge += stepDt;
            } else if (b.waitAge > 0) {
              b.waitAge = Math.max(0, b.waitAge - stepDt * 2);
            }
            const route = phase ? net.lanes[b.index]?.[phase] : undefined;
            const amount = b.tick(state, stepDt, {
              route,
              trafficFactor: factor,
              layoutRevision: rev,
              net,
            });
            // Keep the same journey and traffic identity until off the highway.
            if (b.phase === "exit" && !b.parking && !b.heavy && op.thief !== b.index &&
                (b.journey?.distance ?? 0) >= 9 && op.departures.length < 6 &&
                !op.departures.some(other => other.index === b.index)) {
              op.departures.push(b);
              bays[b.index] = new Bay(b.index);
            }
            if (amount && b.order) {
              creditModel(state, bus, b.discovery, b.look);
              op.departing(b);
            }
            if (amount) {
              soundEngine.playCashRegister(b.heavy || b.order?.kind === "vip");
              bus.emit("toast", {
                text:
                  (b.heavy ? "TIR" : "Pompa " + (b.pump + 1)) +
                  " · +" +
                  formatTL(amount),
                tone: "success",
              });
              if (!state.settings.ftueCompleted && state.settings.ftueStep === 0)
                bus.emit("ftue:advance", { step: 1, completed: false });
              bus.emit("state:changed");
            }
          }
        }
      }
    }
    hud -= dt;
    if (hud <= 0) {
      controls();
      customerCard?.sync();
      deliveryCard?.sync();
      stationCard?.sync();
      bubbles?.sync(view);
      hud = 0.1;
    }
    view.update(dt, computeNightFactor(state.dayTimeHours), jobs, state);
  }
  controls();
  requestAnimationFrame(frame);
  return {
    game: { loop, isRunning: true },
    scene: {
      resetAdaptiveQualityWarmup() {
        view.resetSamples();
        last = performance.now();
      },
      getDebugSnapshot: () => ({
        mode: "3d",
        jobs,
        staffTasks: op.staffTasks.list(),
        waiting: bays.filter((b) => op.traffic.blocked(b)).length,
        parked: op.parked,
        extraVisits: op.extraVisits,
        cycles: op.cycles,
        broken: op.broken,
        spill: op.spill,
        visibleCustomers: view.getCustomers().length,
        selectedCustomer: customerCard?.getSelected() ?? null,
        selectedDelivery: deliveryCard?.getSelected() ?? null,
        logistics: fleet.getLogisticsSnapshot(),
        ...view.diagnostics(),
        visits: visits.map(
          ({ id, phase, progress, actualSpeed, trafficFactor }) => ({
            id,
            phase,
            progress,
            actualSpeed,
            trafficFactor,
          }),
        ),
        bays: bays.map((b) => ({ ...b })),
      }),
    },
  };
}
