import { loyaltyLevel, visitLabel } from "../../core/regularLoyalty.js";
import type { RuntimeGameState } from "../../core/types";
import type { Operations } from "./operations";
import type { ServiceVisit } from "./services";
import type { CustomerRuntimeRecord } from "./view";
import { formatTL } from "../../core/format";
import { VEHICLE_LABELS } from "../../core/vehicleGallery";
import { copyCustomerSnapshot } from "./customerHitTest.js";

// ============================================================================
// Paket 9B.2 — Compact Customer Inspection Card
// - Zero per-frame DOM creation: mounts once, patches textContent only on diff.
// - Never retains mutable pooled references from view.getCustomers().
// - Displays ONLY verified real simulation data (never fake revenue/mood).
// - Auto-closes cleanly when customer departs, pool reuses slot, or edit mode opens.
// ============================================================================

const FUEL_LABELS: Record<string, string> = {
  benzin: "Benzin",
  dizel: "Dizel",
  lpg: "LPG",
};

const DEST_LABELS: Record<string, string> = {
  market: "7/24 Market",
  highwayCafe: "Otoyol Kafe",
  airWater: "Hava ve Su",
  greenPark: "Dinlenme Parkı",
  helipad: "VIP Helikopter Pisti",
  evCharger: "EV Şarj",
};

export interface CustomerCardSnapshot {
  id: string;
  token: string;
  name: string;
  profileId: string;
  profileLabel: string;
  ageGroup: "adult" | "senior" | "child";
  isLeader: boolean;
  groupId: string;
  groupSize: number;
  memberIndex: number;
  sourceKind: CustomerRuntimeRecord["sourceKind"];
  linkedVehicleKey: string | null;
  vehicleModel: string;
  vehicleColorHex: number;
  plate?: string;
  traitLabel?: string;
  regularBadge?: string;
  rareLabel?: string;
  destination: string | null;
  activity: string;
  spentAmount: number;
  purchaseSuccess: boolean;
  fuelLiters: number;
  fuelType: string;
  fuelSpentAmount: number;
  carrying: string;
}

export interface CustomerCardViewBridge {
  trackButton?(card: HTMLElement): void;
  getCustomers(): readonly CustomerRuntimeRecord[];
  getStaff?(): readonly ReturnType<typeof import('./staffCard').staffRecord>[];
  setSelectedCustomerId(id: string | null): void;
}

export interface CustomerInspectionCardController {
  readonly element: HTMLElement;
  open(snapshot: CustomerCardSnapshot): void;
  close(): void;
  sync(): void;
  isOpen(): boolean;
  getSelected(): Readonly<CustomerCardSnapshot> | null;
  destroy(): void;
}

function hexToCss(hex: number): string {
  return "#" + (hex >>> 0).toString(16).padStart(6, "0");
}

function buildServicesSummary(snap: CustomerCardSnapshot): string {
  const list: string[] = [];
  if (snap.fuelLiters > 0) list.push("Akaryakıt");
  if (snap.destination && DEST_LABELS[snap.destination]) {
    list.push(DEST_LABELS[snap.destination]);
  }
  return list.join(" · ");
}

export function createCustomerInspectionCard(
  host: HTMLElement,
  view: CustomerCardViewBridge,
  op: Operations,
  visits: ServiceVisit[],
  state: RuntimeGameState,
): CustomerInspectionCardController {
  const card = document.createElement("aside");
  card.className = "customer-card";
  card.hidden = true;
  card.setAttribute("role", "dialog");
  card.setAttribute("aria-label", "Müşteri Bilgisi");
  card.innerHTML = `
    <div class="customer-card-head">
      <div class="customer-card-title-wrap">
        <strong class="customer-card-name"></strong>
        <span class="customer-card-profile"></span>
      </div>
      <button type="button" class="customer-card-close" aria-label="Kapat">×</button>
    </div>
    <div class="customer-card-body">
      <div class="customer-card-row" data-row="activity">
        <span class="customer-card-label">Durum</span>
        <span class="customer-card-val" data-val="activity"></span>
      </div>
      <div class="customer-card-row" data-row="vehicle" hidden>
        <span class="customer-card-label">Araç</span>
        <span class="customer-card-val customer-card-veh">
          <i class="customer-card-swatch" aria-hidden="true"></i>
          <span data-val="vehicle"></span>
        </span>
      </div>
      <div class="customer-card-row" data-row="plate" hidden>
        <span class="customer-card-label">Plaka</span>
        <span class="customer-card-val" data-val="plate"></span>
      </div>
      <div class="customer-card-row" data-row="badge" hidden>
        <span class="customer-card-label">Not</span>
        <span class="customer-card-val" data-val="badge"></span>
      </div>
      <div class="customer-card-row" data-row="group" hidden>
        <span class="customer-card-label">Grup</span>
        <span class="customer-card-val" data-val="group"></span>
      </div>
      <div class="customer-card-row" data-row="services" hidden>
        <span class="customer-card-label">Hizmet</span>
        <span class="customer-card-val" data-val="services"></span>
      </div>
      <div class="customer-card-row" data-row="fuel" hidden>
        <span class="customer-card-label">Yakıt</span>
        <span class="customer-card-val" data-val="fuel"></span>
      </div>
      <div class="customer-card-row" data-row="spent" hidden>
        <span class="customer-card-label" data-val="spentLabel">Harcama</span>
        <span class="customer-card-val customer-card-money" data-val="spent"></span>
      </div>
    </div>
  `;
  host.after(card);
  view.trackButton?.(card);

  const nameEl = card.querySelector<HTMLElement>(".customer-card-name")!;
  const profileEl = card.querySelector<HTMLElement>(".customer-card-profile")!;
  const closeBtn = card.querySelector<HTMLButtonElement>(".customer-card-close")!;
  const activityEl = card.querySelector<HTMLElement>('[data-val="activity"]')!;
  const vehicleRow = card.querySelector<HTMLElement>('[data-row="vehicle"]')!;
  const vehicleSwatch = card.querySelector<HTMLElement>(".customer-card-swatch")!;
  const vehicleEl = card.querySelector<HTMLElement>('[data-val="vehicle"]')!;
  const plateRow = card.querySelector<HTMLElement>('[data-row="plate"]');
  const plateEl = card.querySelector<HTMLElement>('[data-val="plate"]');
  const badgeRow = card.querySelector<HTMLElement>('[data-row="badge"]');
  const badgeEl = card.querySelector<HTMLElement>('[data-val="badge"]');
  const groupRow = card.querySelector<HTMLElement>('[data-row="group"]')!;
  const groupEl = card.querySelector<HTMLElement>('[data-val="group"]')!;
  const servicesRow = card.querySelector<HTMLElement>('[data-row="services"]')!;
  const servicesEl = card.querySelector<HTMLElement>('[data-val="services"]')!;
  const fuelRow = card.querySelector<HTMLElement>('[data-row="fuel"]')!;
  const fuelEl = card.querySelector<HTMLElement>('[data-val="fuel"]')!;
  const spentRow = card.querySelector<HTMLElement>('[data-row="spent"]')!;
  const spentLabelEl = card.querySelector<HTMLElement>('[data-val="spentLabel"]')!;
  const spentEl = card.querySelector<HTMLElement>('[data-val="spent"]')!;

  let selected: CustomerCardSnapshot | null = null;
  const rendered = {
    name: "",
    profile: "",
    activity: "",
    vehicle: "",
    swatch: "",
    plate: "",
    badge: "",
    group: "",
    services: "",
    fuel: "",
    spentLabel: "",
    spent: "",
  };

  function renderDom(snap: CustomerCardSnapshot) {
    card.setAttribute("aria-label", snap.profileId === "staff" ? "Çalışan Bilgisi" : "Müşteri Bilgisi");
    if (view.trackButton) {
      card.dataset.who = snap.id;
      card.dataset.token = snap.token;
    }
    const titleName =
      snap.ageGroup === "child" ? `${snap.name} (Çocuk)` : snap.name;
    if (rendered.name !== titleName) {
      rendered.name = titleName;
      nameEl.textContent = titleName;
    }
    const profText = snap.traitLabel
      ? `${snap.profileLabel} · ${snap.traitLabel}`
      : snap.profileLabel;
    if (rendered.profile !== profText) {
      rendered.profile = profText;
      profileEl.textContent = profText;
    }
    if (rendered.activity !== snap.activity) {
      rendered.activity = snap.activity;
      activityEl.textContent = snap.activity;
    }

    const vehText = snap.vehicleModel
      ? Object.hasOwn(VEHICLE_LABELS, snap.vehicleModel)
        ? VEHICLE_LABELS[snap.vehicleModel]
        : snap.vehicleModel
      : "";
    vehicleRow.hidden = !vehText;
    if (vehText) {
      if (rendered.vehicle !== vehText) {
        rendered.vehicle = vehText;
        vehicleEl.textContent = vehText;
      }
      const sw = snap.vehicleColorHex ? hexToCss(snap.vehicleColorHex) : "";
      vehicleSwatch.hidden = !sw;
      if (sw && rendered.swatch !== sw) {
        rendered.swatch = sw;
        vehicleSwatch.style.backgroundColor = sw;
      }
    }

    const plateText = snap.plate ? String(snap.plate) : "";
    if (plateRow) plateRow.hidden = !plateText;
    if (plateText && plateEl && rendered.plate !== plateText) {
      rendered.plate = plateText;
      plateEl.textContent = plateText;
    }

    const reg = plateText && state.regulars3d?.find(r => r.plate === plateText);
    const history = reg ? [reg.name, loyaltyLevel(reg.loyalty) + " " + reg.loyalty + "/100",
      ...reg.recent.slice().reverse().map(visitLabel)].join(" · ") : snap.regularBadge;
    const badgeParts = [history, snap.rareLabel].filter(Boolean);
    const badgeText = badgeParts.join(" · ");
    if (badgeRow) badgeRow.hidden = !badgeText;
    if (badgeText && badgeEl && rendered.badge !== badgeText) {
      rendered.badge = badgeText;
      badgeEl.textContent = badgeText;
    }

    const groupText =
      snap.groupSize > 1
        ? snap.profileId === "family"
          ? `Aile grubu · ${snap.groupSize} kişi`
          : `Grup · ${snap.groupSize} kişi`
        : "";
    groupRow.hidden = !groupText;
    if (groupText && rendered.group !== groupText) {
      rendered.group = groupText;
      groupEl.textContent = groupText;
    }

    const svcText = buildServicesSummary(snap);
    servicesRow.hidden = !svcText;
    if (svcText && rendered.services !== svcText) {
      rendered.services = svcText;
      servicesEl.textContent = svcText;
    }

    const fuelText =
      snap.fuelLiters > 0
        ? `${Math.round(snap.fuelLiters)} L ${FUEL_LABELS[snap.fuelType] || "Yakıt"}${snap.fuelSpentAmount > 0 ? " · " + formatTL(snap.fuelSpentAmount) : ""}`
        : "";
    fuelRow.hidden = !fuelText;
    if (fuelText && rendered.fuel !== fuelText) {
      rendered.fuel = fuelText;
      fuelEl.textContent = fuelText;
    }

    // ONLY real verified settled spend (never estimated or doubled for family members)
    const totalSpent =
      (snap.fuelSpentAmount > 0 ? snap.fuelSpentAmount : 0) +
      (snap.purchaseSuccess && snap.spentAmount > 0 ? snap.spentAmount : 0);
    spentRow.hidden = totalSpent <= 0;
    if (totalSpent > 0) {
      const sLabel = snap.groupSize > 1 ? "Ortak Harcama" : "Harcama";
      const sText = formatTL(totalSpent);
      if (rendered.spentLabel !== sLabel) {
        rendered.spentLabel = sLabel;
        spentLabelEl.textContent = sLabel;
      }
      if (rendered.spent !== sText) {
        rendered.spent = sText;
        spentEl.textContent = sText;
      }
    }
  }

  function close() {
    if (!selected && card.hidden) return;
    selected = null;
    card.hidden = true;
    view.setSelectedCustomerId(null);
  }

  function open(snapshot: CustomerCardSnapshot) {
    if (state.editing3d || !state.started) {
      close();
      return;
    }
    selected = copyCustomerSnapshot(snapshot) as CustomerCardSnapshot;
    if (!selected) return;
    view.setSelectedCustomerId(selected.id);
    renderDom(selected);
    card.hidden = false;
  }

  function sync() {
    if (!selected) return;
    if (state.editing3d || !state.started) {
      close();
      return;
    }

    // 1. Check live visible customer list by exact (id + token) match so reused slots never hijack card
    if (selected.profileId === "staff") {
      const live = view.getStaff?.().find(m => m.id === selected!.id);
      if (!live) return close();
      selected = {...selected,...live};
      renderDom(selected);
      return;
    }
    const list = view.getCustomers();
    for (let i = 0; i < list.length; i++) {
      const rec = list[i];
      if (rec.id === selected.id && rec.token === selected.token) {
        selected = copyCustomerSnapshot(rec) as CustomerCardSnapshot;
        renderDom(selected);
        return;
      }
    }

    // 2. If customer stepped briefly inside Market/Cafe (`stage === "shopping"`), keep card alive with live status
    if (selected.sourceKind === "parking") {
      const pk = op.parked.find(
        (p) => (p.look?.token || p.vehicleToken || p.id) === selected!.token,
      );
      if (pk && pk.stage === "shopping") {
        const insideActivity =
          pk.destination === "highwayCafe"
            ? "Kafede sipariş veriyor"
            : "Markette alışveriş yapıyor";
        selected = {
          ...selected,
          activity: insideActivity,
          vehicleModel: pk.look?.bodyId || pk.model || selected.vehicleModel,
          vehicleColorHex: pk.look?.paint ?? selected.vehicleColorHex,
          spentAmount: pk.shopSpentAmount || selected.spentAmount,
          purchaseSuccess: Boolean(pk.shopPurchaseSuccess),
        };
        renderDom(selected);
        return;
      }
    } else if (selected.sourceKind === "shop") {
      const svc = visits.find((v) => v.txId === selected!.token);
      if (svc && svc.phase === "service") {
        selected = {
          ...selected,
          activity:
            svc.id === "highwayCafe"
              ? "Kafede sipariş veriyor"
              : "Markette alışveriş yapıyor",
          spentAmount: svc.settledAmount || selected.spentAmount,
          purchaseSuccess: Boolean(svc.purchaseSuccess),
        };
        renderDom(selected);
        return;
      }
    }

    // 3. Customer boarded vehicle or left the station -> close cleanly & release selection lock
    close();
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
