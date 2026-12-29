import type { FuelType, RuntimeGameState, SupplyId } from "../../core/types";
import type { DeliveryFleet, SupplyUnloadVisualState, TankerUnloadVisualState } from "./delivery";
import type { Moves } from "./layout";
import { isOccludedByBuilding } from "./customerHitTest.js";

export interface Vec3Like {
  x: number;
  y: number;
  z: number;
}

export interface RayLike {
  origin: Vec3Like;
  direction: Vec3Like;
}

// ============================================================================
// Paket 9E.5 — Read-Only Delivery Inspection Card & Occlusion-Safe OBB Hit-Test
// - Zero per-frame full-scene Raycaster; oriented local OBB (2.4 x 3.3 x 7.2 m).
// - Reuses existing building AABB occlusion guard so trucks behind walls cannot be picked.
// - Zero per-frame DOM creation: mounts once, patches textContent & progress width on diff.
// - Displays ONLY verified real DeliveryFleet state (zero fake timers/buttons/actions).
// ============================================================================

export type DeliveryKind = "fuel" | "supply";

export interface DeliveryTruckLike {
  visible: boolean;
  position: { x: number; y: number; z: number };
  rotation: { y: number };
}

export interface DeliveryTruckSet {
  fuel?: DeliveryTruckLike | null;
  supply?: DeliveryTruckLike | null;
}

export interface DeliveryHitResult {
  kind: DeliveryKind;
  txId: string;
  distance: number;
}

export interface DeliveryCardSelection {
  kind: DeliveryKind;
  txId: string;
  title: string;
  status: string;
  summary: string;
  detail: string;
  progressPct: number;
  remainingSec: number | null;
}

export interface DeliveryInspectionCardController {
  readonly element: HTMLElement;
  open(hit: Pick<DeliveryHitResult, "kind" | "txId">): void;
  close(): void;
  sync(): void;
  isOpen(): boolean;
  getSelected(): Readonly<DeliveryCardSelection> | null;
  destroy(): void;
}

// Zero-allocation slab intersection against local truck OBB (2.4 x 3.3 x 7.2 m, y in [0, 3.3]).
function rayHitTruckObb(ray: RayLike, truck: DeliveryTruckLike): number {
  const ox = ray.origin.x - truck.position.x;
  const oy = ray.origin.y - truck.position.y;
  const oz = ray.origin.z - truck.position.z;
  const yaw = truck.rotation.y || 0;
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);

  // Inverse Y-rotation R_y(-yaw) transforms world ray into truck local space.
  const lx = ox * c - oz * s;
  const lz = ox * s + oz * c;
  const dx = ray.direction.x * c - ray.direction.z * s;
  const dy = ray.direction.y;
  const dz = ray.direction.x * s + ray.direction.z * c;

  let tmin = -Infinity;
  let tmax = Infinity;

  const slabs: readonly [number, number, number, number][] = [
    [lx, dx, -1.2, 1.2],
    [oy, dy, 0, 3.3],
    [lz, dz, -3.6, 3.6],
  ];
  for (let i = 0; i < 3; i++) {
    const [o, d, minB, maxB] = slabs[i];
    if (Math.abs(d) < 1e-8) {
      if (o < minB || o > maxB) return Infinity;
    } else {
      let t1 = (minB - o) / d;
      let t2 = (maxB - o) / d;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
      }
      if (t1 > tmin) tmin = t1;
      if (t2 < tmax) tmax = t2;
      if (tmin > tmax) return Infinity;
    }
  }
  if (tmax < 0) return Infinity;
  return tmin >= 0 ? tmin : tmax;
}

export function hitTestDeliveryTrucks(
  ray: RayLike,
  camPos: Vec3Like,
  trucks: DeliveryTruckSet | null | undefined,
  fleet: DeliveryFleet | null | undefined,
  state: RuntimeGameState | null | undefined,
  moves: Moves | null | undefined,
  officeHeight = 4,
  opts?: { excludeIds?: Iterable<string> | null },
): DeliveryHitResult | null {
  if (!trucks || !fleet) return null;
  if (state && (!state.started || state.editing3d)) return null;

  let best: DeliveryHitResult | null = null;
  const candidates: Array<{
    kind: DeliveryKind;
    truck: DeliveryTruckLike | null | undefined;
    active: boolean;
    txId: string;
  }> = [
    {
      kind: "fuel",
      truck: trucks.fuel,
      active: Boolean(fleet.fuel && fleet.fuelPhase !== "idle"),
      txId: fleet.fuelTxId || "",
    },
    {
      kind: "supply",
      truck: trucks.supply,
      active: Boolean(fleet.supply && fleet.supplyPhase !== "idle"),
      txId: fleet.supplyTxId || "",
    },
  ];

  for (let i = 0; i < candidates.length; i++) {
    const c = candidates[i];
    if (!c.active || !c.truck || !c.truck.visible) continue;
    const dist = rayHitTruckObb(ray, c.truck);
    if (!Number.isFinite(dist)) continue;
    if (best && dist >= best.distance) continue;
    if (
      isOccludedByBuilding(
        ray,
        camPos,
        dist,
        state ?? undefined,
        moves ?? undefined,
        officeHeight,
        opts,
      )
    ) {
      continue;
    }
    best = { kind: c.kind, txId: c.txId, distance: dist };
  }

  return best;
}

const FUEL_NAMES: Record<FuelType, string> = {
  benzin: "Benzin",
  dizel: "Dizel",
  lpg: "LPG",
};

const SUPPLY_NAMES: Record<SupplyId, string> = {
  marketStock: "7/24 Market",
  cafeStock: "Otoyol Kafe",
  dinerStock: "Lokanta",
};

function formatFuelStatus(vis: TankerUnloadVisualState): string {
  if (vis.phase === "queued") return "Sıra bekliyor";
  if (vis.phase === "arrival") return "Yanaşıyor";
  if (vis.phase === "exit") return "Ayrılıyor";
  if (vis.phase === "unload") {
    switch (vis.subPhase) {
      case "prep":
        return "Servis hazırlanıyor";
      case "connect":
        return "Hortum bağlanıyor";
      case "transfer":
        return "Yakıt aktarılıyor";
      case "disconnect":
        return "Hortum sökülüyor";
      case "ready":
        return "Ayrılışa hazır";
      default:
        return "Yakıt boşaltılıyor";
    }
  }
  return "Beklemede";
}

function formatFuelSummary(vis: TankerUnloadVisualState): string {
  const keys = (["benzin", "dizel", "lpg"] as FuelType[]).filter(
    (k) => (vis.deliveries[k] ?? 0) > 0,
  );
  if (keys.length > 1) return keys.map((k) => FUEL_NAMES[k]).join(" · ");
  if (keys.length === 1) return FUEL_NAMES[keys[0]];
  if (vis.target && vis.target !== "all" && FUEL_NAMES[vis.target]) {
    return FUEL_NAMES[vis.target];
  }
  return "Tüm Yakıt Depoları";
}

function formatSupplyStatus(vis: SupplyUnloadVisualState): string {
  if (vis.phase === "queued") return "Sıra bekliyor";
  if (vis.phase === "arrival") return "Yanaşıyor";
  if (vis.phase === "exit") return "Ayrılıyor";
  if (vis.phase === "unload") {
    switch (vis.subPhase) {
      case "stop":
        return "Yükleme rampasına konumlanıyor";
      case "open_doors":
        return "Arka kapılar açılıyor";
      case "unload_crates":
        return "Koliler boşaltılıyor";
      case "final_crate":
        return "Son yük teslim ediliyor";
      case "close_doors":
        return "Arka kapılar kapanıyor";
      default:
        return "Yük boşaltılıyor";
    }
  }
  return "Beklemede";
}

function formatSupplySummary(vis: SupplyUnloadVisualState): string {
  const keys = (["marketStock", "cafeStock", "dinerStock"] as SupplyId[]).filter(
    (k) => (vis.deliveries[k] ?? 0) > 0,
  );
  if (keys.length > 0) return keys.map((k) => SUPPLY_NAMES[k]).join(" · ");
  if (vis.target && vis.target !== "all" && SUPPLY_NAMES[vis.target]) {
    return SUPPLY_NAMES[vis.target];
  }
  return "Tüm Ürün Depoları";
}

function buildSelection(
  kind: DeliveryKind,
  fleet: DeliveryFleet,
): DeliveryCardSelection | null {
  const snap = fleet.getLogisticsSnapshot();
  if (kind === "fuel") {
    const f = snap.fuel;
    if (!fleet.fuel || f.phase === "idle") return null;
    const pct = Math.max(0, Math.min(100, Math.round(f.overallProgress * 100)));
    return {
      kind: "fuel",
      txId: f.txId,
      title: "YAKIT TANKERİ",
      status: formatFuelStatus(f),
      summary: formatFuelSummary(f),
      detail: f.liters > 0 ? `${Math.round(f.liters)} L` : "",
      progressPct: pct,
      remainingSec:
        typeof f.remainingSec === "number" && Number.isFinite(f.remainingSec)
          ? Math.max(0, f.remainingSec)
          : null,
    };
  }
  const s = snap.supply;
  if (!fleet.supply || s.phase === "idle") return null;
  const pct = Math.max(0, Math.min(100, Math.round(s.overallProgress * 100)));
  const detail =
    s.totalCrates > 0
      ? s.phase === "unload"
        ? `${s.deliveredCrates} / ${s.totalCrates} koli`
        : `${s.totalCrates} koli`
      : "";
  return {
    kind: "supply",
    txId: s.txId,
    title: "TEDARİK KAMYONU",
    status: formatSupplyStatus(s),
    summary: formatSupplySummary(s),
    detail,
    progressPct: pct,
    remainingSec:
      typeof s.remainingSec === "number" && Number.isFinite(s.remainingSec)
        ? Math.max(0, s.remainingSec)
        : null,
  };
}

export function createDeliveryInspectionCard(
  host: HTMLElement,
  fleet: DeliveryFleet,
  getTrucks: () => DeliveryTruckSet | null | undefined,
  state: RuntimeGameState,
): DeliveryInspectionCardController {
  const card = document.createElement("aside");
  card.className = "customer-card delivery-card";
  card.hidden = true;
  card.setAttribute("role", "dialog");
  card.setAttribute("aria-label", "Teslimat Bilgisi");
  card.innerHTML = `
    <div class="customer-card-head">
      <div class="customer-card-title-wrap">
        <strong class="customer-card-name" data-val="title"></strong>
        <span class="customer-card-profile" data-val="summary"></span>
      </div>
      <button type="button" class="customer-card-close" aria-label="Kapat">×</button>
    </div>
    <div class="customer-card-body">
      <div class="customer-card-row" data-row="status">
        <span class="customer-card-label">Durum</span>
        <span class="customer-card-val" data-val="status"></span>
      </div>
      <div class="customer-card-row" data-row="detail" hidden>
        <span class="customer-card-label" data-val="detailLabel">Teslimat</span>
        <span class="customer-card-val" data-val="detail"></span>
      </div>
      <div class="customer-card-row" data-row="progress">
        <span class="customer-card-label">İlerleme</span>
        <span class="customer-card-val" data-val="progress"></span>
      </div>
      <div class="delivery-progress-track" aria-hidden="true">
        <div class="delivery-progress-fill" data-val="bar"></div>
      </div>
      <div class="customer-card-row" data-row="remaining" hidden>
        <span class="customer-card-label">Kalan Süre</span>
        <span class="customer-card-val" data-val="remaining"></span>
      </div>
    </div>
  `;
  host.after(card);

  const titleEl = card.querySelector<HTMLElement>('[data-val="title"]')!;
  const summaryEl = card.querySelector<HTMLElement>('[data-val="summary"]')!;
  const closeBtn = card.querySelector<HTMLButtonElement>(".customer-card-close")!;
  const statusEl = card.querySelector<HTMLElement>('[data-val="status"]')!;
  const detailRow = card.querySelector<HTMLElement>('[data-row="detail"]')!;
  const detailLabelEl = card.querySelector<HTMLElement>('[data-val="detailLabel"]')!;
  const detailEl = card.querySelector<HTMLElement>('[data-val="detail"]')!;
  const progressEl = card.querySelector<HTMLElement>('[data-val="progress"]')!;
  const barEl = card.querySelector<HTMLElement>('[data-val="bar"]')!;
  const remainingRow = card.querySelector<HTMLElement>('[data-row="remaining"]')!;
  const remainingEl = card.querySelector<HTMLElement>('[data-val="remaining"]')!;

  let selected: DeliveryCardSelection | null = null;
  const rendered = {
    title: "",
    summary: "",
    status: "",
    detailLabel: "",
    detail: "",
    progress: "",
    pct: -1,
    remaining: "",
  };

  function renderDom(sel: DeliveryCardSelection) {
    if (rendered.title !== sel.title) {
      rendered.title = sel.title;
      titleEl.textContent = sel.title;
    }
    if (rendered.summary !== sel.summary) {
      rendered.summary = sel.summary;
      summaryEl.textContent = sel.summary;
    }
    if (rendered.status !== sel.status) {
      rendered.status = sel.status;
      statusEl.textContent = sel.status;
    }

    const dLabel = sel.kind === "fuel" ? "Miktar" : "Yük";
    detailRow.hidden = !sel.detail;
    if (sel.detail) {
      if (rendered.detailLabel !== dLabel) {
        rendered.detailLabel = dLabel;
        detailLabelEl.textContent = dLabel;
      }
      if (rendered.detail !== sel.detail) {
        rendered.detail = sel.detail;
        detailEl.textContent = sel.detail;
      }
    }

    const pText = `%${sel.progressPct}`;
    if (rendered.progress !== pText) {
      rendered.progress = pText;
      progressEl.textContent = pText;
    }
    if (rendered.pct !== sel.progressPct) {
      rendered.pct = sel.progressPct;
      barEl.style.width = `${sel.progressPct}%`;
    }

    const hasRem = sel.remainingSec !== null && sel.remainingSec > 0.05;
    remainingRow.hidden = !hasRem;
    if (hasRem && sel.remainingSec !== null) {
      const remText = `${Math.ceil(sel.remainingSec)} sn`;
      if (rendered.remaining !== remText) {
        rendered.remaining = remText;
        remainingEl.textContent = remText;
      }
    }
  }

  function close() {
    if (!selected && card.hidden) return;
    selected = null;
    card.hidden = true;
  }

  function open(hit: Pick<DeliveryHitResult, "kind" | "txId">) {
    if (state.editing3d || !state.started) {
      close();
      return;
    }
    const truck = getTrucks()?.[hit.kind];
    if (!truck || !truck.visible) {
      close();
      return;
    }
    const next = buildSelection(hit.kind, fleet);
    if (!next || (hit.txId && next.txId && next.txId !== hit.txId)) {
      close();
      return;
    }
    selected = next;
    renderDom(next);
    card.hidden = false;
  }

  function sync() {
    if (!selected) return;
    if (state.editing3d || !state.started) {
      close();
      return;
    }
    const truck = getTrucks()?.[selected.kind];
    if (!truck || !truck.visible) {
      close();
      return;
    }
    const next = buildSelection(selected.kind, fleet);
    if (!next || next.txId !== selected.txId) {
      close();
      return;
    }
    selected = next;
    renderDom(next);
  }

  const onCloseClick = (ev: MouseEvent) => {
    ev.stopPropagation();
    close();
  };
  const onCardPointerDown = (ev: PointerEvent) => {
    ev.stopPropagation();
  };
  const onKeyDown = (ev: KeyboardEvent) => {
    if (ev.key === "Escape" && selected) close();
  };

  closeBtn.addEventListener("click", onCloseClick);
  card.addEventListener("pointerdown", onCardPointerDown);
  if (typeof window !== "undefined") {
    window.addEventListener("keydown", onKeyDown);
  }

  return {
    element: card,
    open,
    close,
    sync,
    isOpen: () => Boolean(selected && !card.hidden),
    getSelected: () => (selected ? { ...selected } : null),
    destroy() {
      close();
      closeBtn.removeEventListener("click", onCloseClick);
      card.removeEventListener("pointerdown", onCardPointerDown);
      if (typeof window !== "undefined") {
        window.removeEventListener("keydown", onKeyDown);
      }
      card.remove();
    },
  };
}
