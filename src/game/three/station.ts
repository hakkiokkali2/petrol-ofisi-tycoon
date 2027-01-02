import { frozen } from "../../core/stationPolicy";
import type { Layout } from "./layout";
import { computeNightFactor } from "../../core/daylight";
import { soundEngine } from "../../core/audio";
import { Operations } from "./operations";
import { rosterJobs, type Duty } from "./staff";
import { creditModel } from "./catalog";
import { DeliveryFleet } from "./delivery";
import { FUEL_TYPES } from "../../core/config";
import { getSpawnIntervalSec } from "../../core/economy";
import { formatTL } from "../../core/format";
import type { EventBus } from "../../core/eventBus";
import type { RuntimeGameState } from "../../core/types";
import { ServiceVisit } from "./services";
import { LANES, SHOPS } from "./sites";
import { FACILITY_ID_LIST, FUEL_TYPE_LIST } from "../../core/config";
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
  const view = createView(
    canvas,
    host,
    bays,
    visits,
    fleet,
    op,
    (index) => tap(bays[index]),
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
      if (snap) deliveryCard?.close();
      if (!customerCard) return;
      if (snap) customerCard.open(snap);
      else customerCard.close();
    },
    (hit) => {
      if (hit) {
        customerCard?.close();
        view.setSelectedCustomerId(null);
      }
      if (!deliveryCard) return;
      if (hit) deliveryCard.open(hit);
      else deliveryCard.close();
    },
  );
  customerCard = createCustomerInspectionCard(host, view, op, visits, state);
  deliveryCard = createDeliveryInspectionCard(
    host,
    fleet,
    () => view.getDeliveryTrucks(),
    state,
  );
  const closeAllCards = () => {
    customerCard?.close();
    deliveryCard?.close();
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
  // One control per physical island. Prefer the lane still waiting for a boost.
  const groups = [0, 1, 2, 3, 4, 5, 12].map((j) =>
    j === 12 ? [bays[j]] : [bays[j], bays[j + 6]],
  );
  function primary(group: Bay[]) {
    return (
      group.find((b) => b.phase === "fill" && !b.boosted) ??
      group.find((b) => b.phase === "fill") ??
      group.find((b) => b.phase !== "idle") ??
      group[0]
    );
  }
  const receipt = document.createElement("output");
  receipt.className = "pump-tip";
  host.after(receipt);
  let tipTimer = 0;
  function tap(b: Bay) {
    if (!state.started) return;
    if (b.broken) {
      op.repair(b.pump);
      return;
    }
    const hit = b.boost(state);
    if (!hit) return;
    soundEngine.playFuelTap(hit.combo);
    soundEngine.triggerHaptic(8);
    receipt.textContent = "+" + formatTL(hit.tip) + " · ×" + hit.combo;
    tipTimer = 1.2;
    if (hit.triggeredOverdrive) bus.emit("overdrive:started");
    bus.emit("hud:tick");
  }
  const buttons = groups.map((group) => {
    const button = document.createElement("button");
    button.onclick = () => tap(primary(group));
    bar.append(button);
    return button;
  });
  const reset = document.createElement("button");
  reset.textContent = "Tüm alan";
  reset.onclick = () => {
    const all = reset.textContent === "Tüm alan";
    view.reset(all, !all);
    reset.textContent = all ? "Yakın" : "Tüm alan";
  };
  bar.append(reset);
  bus.on("camera:resetView", () => {
    view.reset(true);
    reset.textContent = "Yakın";
  });
  const alert = document.createElement("button");
  alert.className = "scene-alert";
  alert.hidden = true;
  host.after(alert);
  alert.onclick = () => (op.thief >= 0 ? op.catch() : op.clean());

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
    next = 0,
    last = performance.now(),
    hud = 0;
  const clear = () => {
    jobs = [];
    timer = next = 0;
    tipTimer = 0;
    receipt.textContent = "";
    op.departures.length = 0;
    bays.forEach((b) => b.reset());
    visits.forEach((v) => v.reset());
    view.clearTransientVisuals?.();
    view.reset(false);
    reset.textContent = "Tüm alan";
  };
  bus.on("game:reset", clear);
  bus.on("game:branchExpanded", clear);
  function controls() {
    alert.hidden = !state.started || (!op.spill && op.thief < 0);
    if (!alert.hidden)
      alert.textContent = op.thief >= 0 ? "Aracı yakala" : "Döküntüyü temizle";
    bar.hidden = !state.started;
    const empty = FUEL_TYPE_LIST.every((id) => state.fuels[id] < 15);
    for (const [j, group] of groups.entries()) {
      const b = primary(group);
      const btn = buttons[j],
        active = b.phase === "fill";
      btn.hidden = !group[0].enabled(state);
      if (btn.hidden) continue;
      btn.disabled = !active && !b.broken;
      const text =
        b.phase === "idle"
          ? (b.heavy ? state.fuels.dizel < 80 : empty)
            ? "Stok yok"
            : "Hazır"
          : b.phase === "arrival"
            ? "Geliyor"
            : b.phase === "exit"
              ? "Çıkış"
              : FUEL_TYPES[b.order!.fuel].short + " · Hızlandır";
      const prefix = b.heavy
        ? "TIR"
        : String(b.pump + 1) +
          (group[1]?.enabled(state) ? (b.index >= 6 ? "B" : "A") : "");
      const label =
        prefix +
        " · " +
        (b.broken ? "Onar " + Math.round(op.repairProgress * 100) + "%" : text);
      if (btn.textContent !== label) btn.textContent = label;
      btn.style.setProperty(
        "--fill",
        active ? Math.floor(b.progress * 100) + "%" : "0%",
      );
    }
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
          if (timer <= 0) {
            const sent = dispatchNext(state, bays, next, (idx) => ({
              route: net.lanes[idx]?.arrival,
              blocked: Boolean(
                net.lanes[idx]?.arrival?.routeMeta?.blocked ||
                  net.lanes[idx]?.exit?.routeMeta?.blocked,
              ),
              layoutRevision: rev,
            }));
            if (sent >= 0) {
              const b = bays[sent];
              if (op.buses > 0 && !b.heavy && b.order) {
                b.order.kind = "bus";
                b.model = "bus";
                b.discovery = "van";
                b.order.liters = 80;
                op.buses--;
                b.journey = undefined;
                b.syncLook();
              }
              next = (sent + 1) % bays.length;
            }
            timer = sent < 0 ? 0.4 : Math.max(2, getSpawnIntervalSec(state));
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
            )
              continue;
            const phase =
              b.phase === "arrival" || b.phase === "exit" ? b.phase : undefined;
            const factor = phase ? op.traffic.speedFactor(b) : 1;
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
    if (tipTimer > 0) {
      tipTimer -= dt;
      if (tipTimer <= 0) receipt.textContent = "";
    }
    hud -= dt;
    if (hud <= 0) {
      controls();
      customerCard?.sync();
      deliveryCard?.sync();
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
