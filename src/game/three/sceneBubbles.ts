import type { RuntimeGameState } from "../../core/types";
import type { Bay } from "./bay";
import type { Operations } from "./operations";
import type { ServiceVisit } from "./services";
import { resolve } from "./layout";

// ============================================================================
// 3D Projected Status & Customer Bubbles (Fixed Pool, 0 WebGL Draw Calls)
// - Pre-allocates MAX_BUBBLES DOM nodes once; zero per-frame DOM creation.
// - Shows broken pump alert (clickable), corporate SLA fleet badges, traffic
//   wait warnings, stock-out alerts, Truck Park rest badges, and shop visits.
// ============================================================================

const MAX_BUBBLES = 10;

export interface BubbleProjector {
  projectWorld(x: number, y: number, z: number, out: [number, number]): boolean;
  getVehicleScreenPos?(key: string, out: [number, number]): boolean;
}

interface BubbleSpec {
  key: string;
  label: string;
  tone: "danger" | "warn" | "fleet" | "truck" | "shop" | "service";
  sx: number;
  sy: number;
  pumpRepairIndex: number;
}

export interface SceneBubblesController {
  sync(projector: BubbleProjector): void;
  hideAll(): void;
  destroy(): void;
}

export function createSceneBubbles(
  host: HTMLElement,
  state: RuntimeGameState,
  bays: Bay[],
  visits: ServiceVisit[],
  op: Operations,
): SceneBubblesController {
  const layer = document.createElement("div");
  layer.className = "scene-bubbles-layer";
  layer.setAttribute("aria-hidden", "true");
  host.after(layer);

  interface PoolNode {
    el: HTMLButtonElement;
    label: string;
    tone: string;
    visible: boolean;
    pumpRepairIndex: number;
  }

  const pool: PoolNode[] = [];
  for (let i = 0; i < MAX_BUBBLES; i++) {
    const el = document.createElement("button");
    el.type = "button";
    el.className = "scene-bubble";
    el.hidden = true;
    const node: PoolNode = {
      el,
      label: "",
      tone: "",
      visible: false,
      pumpRepairIndex: -1,
    };
    el.addEventListener("click", (e) => {
      if (node.pumpRepairIndex >= 0) {
        e.stopPropagation();
        op.repair(node.pumpRepairIndex, 1, true);
      }
    });
    layer.append(el);
    pool.push(node);
  }

  const pt: [number, number] = [0, 0];
  const specs: BubbleSpec[] = [];

  const hideAll = () => {
    for (const node of pool) {
      if (node.visible) {
        node.el.hidden = true;
        node.visible = false;
        node.pumpRepairIndex = -1;
      }
    }
  };

  const pushBubble = (
    key: string,
    label: string,
    tone: BubbleSpec["tone"],
    x: number,
    y: number,
    z: number,
    projector: BubbleProjector,
    pumpRepairIndex = -1,
  ) => {
    if (specs.length >= MAX_BUBBLES) return;
    if (!projector.projectWorld(x, y, z, pt)) return;
    if (pt[0] < 0.04 || pt[0] > 0.96 || pt[1] < 0.08 || pt[1] > 0.9) return;
    specs.push({ key, label, tone, sx: pt[0], sy: pt[1], pumpRepairIndex });
  };

  const sync = (projector: BubbleProjector) => {
    if (!state.started || state.editing3d) {
      hideAll();
      return;
    }
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (w < 100 || h < 100) {
      hideAll();
      return;
    }

    specs.length = 0;
    const moves = state.layout3d?.current.moves ?? {};

    // 1. Highest priority: Broken pump repair badge (clickable)
    if (op.broken >= 0 && op.broken < state.upgrades.pumps) {
      const p = resolve(moves, "pump" + op.broken);
      pushBubble(
        "broken-" + op.broken,
        "! Arıza · Onar",
        "danger",
        p.x,
        4.1,
        p.z,
        projector,
        op.broken,
      );
    }

    // 2. Corporate SLA fleet vehicles & waiting/impatient queue vehicles at bays
    for (const b of bays) {
      if (specs.length >= MAX_BUBBLES) break;
      if (b.phase === "idle" || !b.order) continue;
      const p = resolve(moves, b.heavy ? "freight" : "pump" + b.pump);
      const vx = b.journey?.x ?? p.x;
      const vz = b.journey?.z ?? p.z;
      if (b.corporatePartner && (b.phase === "arrival" || b.phase === "fill")) {
        pushBubble("corp-" + b.index, "Filo SLA", "fleet", vx, 2.9, vz, projector);
      } else if (b.phase === "arrival" && b.waitAge >= 4.5) {
        pushBubble("wait-" + b.index, "Bekliyor", "warn", vx, 2.7, vz, projector);
      }
    }

    // 3. Stock-out warnings & active Truck Park (driverRest) long-haul breaks
    for (const v of op.extraVisits) {
      if (specs.length >= MAX_BUBBLES) break;
      if (v.waitingForStock) {
        const p = resolve(moves, v.siteId);
        pushBubble("stock-" + v.id, "Stok Yok!", "danger", p.x, 3.6, p.z, projector);
      } else if (v.siteId === "driverRest" && (v.phase === "service" || v.phase === "queued")) {
        const p = resolve(moves, "driverRest");
        pushBubble("tir-" + v.id, "TIR Mola", "truck", p.x, 3.7, p.z, projector);
      }
    }

    // 4. Parked vehicles heading to Market / Highway Cafe
    for (const p of op.parked) {
      if (specs.length >= MAX_BUBBLES) break;
      if (p.stage === "walkOut" || p.stage === "shopping") {
        const label = p.destination === "highwayCafe" ? "Kafe" : "Market";
        const bx = p.pedestrianVisible ? p.pedX : resolve(moves, p.destination).x;
        const bz = p.pedestrianVisible ? p.pedZ : resolve(moves, p.destination).z;
        pushBubble("shop-" + p.id, label, "shop", bx, 2.6, bz, projector);
      }
    }

    // 5. Active EV / Car Wash / Tire Service visits
    for (const visit of visits) {
      if (specs.length >= MAX_BUBBLES) break;
      if (visit.phase !== "service") continue;
      if (visit.id !== "evCharger" && visit.id !== "carWash" && visit.id !== "tireService") continue;
      const p = resolve(moves, visit.id);
      const label =
        visit.id === "evCharger"
          ? "EV Şarj"
          : visit.id === "carWash"
            ? "Yıkama"
            : "Bakım";
      pushBubble("svc-" + visit.id, label, "service", p.x, 3.4, p.z, projector);
    }

    for (let i = 0; i < MAX_BUBBLES; i++) {
      const node = pool[i];
      const spec = specs[i];
      if (!spec) {
        if (node.visible) {
          node.el.hidden = true;
          node.visible = false;
          node.pumpRepairIndex = -1;
        }
        continue;
      }
      if (!node.visible) {
        node.el.hidden = false;
        node.visible = true;
      }
      if (node.label !== spec.label) {
        node.el.textContent = spec.label;
        node.label = spec.label;
      }
      const nextTone = `scene-bubble is-${spec.tone}${spec.pumpRepairIndex >= 0 ? " is-action" : ""}`;
      if (node.tone !== nextTone) {
        node.el.className = nextTone;
        node.tone = nextTone;
      }
      node.pumpRepairIndex = spec.pumpRepairIndex;
      const px = Math.round(spec.sx * w);
      const py = Math.round(spec.sy * h);
      node.el.style.transform = `translate3d(${px}px, ${py}px, 0) translate(-50%, -100%)`;
    }
  };

  const destroy = () => {
    layer.remove();
  };

  return { sync, hideAll, destroy };
}
