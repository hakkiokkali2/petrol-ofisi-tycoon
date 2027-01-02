import type { FacilityId, RuntimeGameState, SupplyId } from "../../core/types";
import type { EventBus } from "../../core/eventBus";
import type { Bay } from "./bay";
import type { Operations, Site } from "./operations";
import type { ServiceVisit } from "./services";
import type { DeliveryFleet } from "./delivery";
import {
  FACILITY_UPGRADES,
  HOSPITALITY_FACILITY_DEFS,
  REAR_FACILITY_UPGRADES,
  SUPPLY_DEFS,
  VEHICLE_SPECS,
} from "../../core/config";
import {
  buyFacilityUpgrade,
  getFacilityIncomePerMinute,
  getRequiredOfficeLevelForFacilityLevel,
  getSupplyOrderQuote,
  getTruckParkCapacity,
  getUpgradeCost,
  isGodMode,
  spendCash,
} from "../../core/economy";
import { formatTL } from "../../core/format";
import { places, level as siteLevel } from "./operations";
import { soundEngine } from "../../core/audio";

// ============================================================================
// Inline 3D Field Card for Pumps & Facilities (Non-blocking popover)
// - Zero per-frame DOM creation: mounts once, patches textContent only on diff.
// - Provides live pump/facility status, one-tap repair, quick upgrade/supply,
//   and a button to open the full management tab.
// ============================================================================

export type StationCardTarget =
  | { kind: "pump"; pumpIndex: number }
  | { kind: "facility"; facilityId: FacilityId }
  | { kind: "extra"; siteId: Site };

export interface StationInspectionCardController {
  readonly element: HTMLElement;
  open(target: StationCardTarget): void;
  close(): void;
  sync(): void;
  isOpen(): boolean;
  getTarget(): StationCardTarget | null;
  destroy(): void;
}

const FUEL_NAMES: Record<string, string> = {
  benzin: "Benzin",
  dizel: "Dizel",
  lpg: "LPG",
};

const SUPPLY_BY_FACILITY: Partial<Record<FacilityId, SupplyId>> = {
  market: "marketStock",
  highwayCafe: "cafeStock",
};

export function createStationInspectionCard(
  host: HTMLElement,
  state: RuntimeGameState,
  bus: EventBus,
  bays: Bay[],
  visits: ServiceVisit[],
  op: Operations,
  _fleet: DeliveryFleet,
  trackCard?: (el: HTMLElement) => void,
): StationInspectionCardController {
  const card = document.createElement("aside");
  card.className = "station-inspect-card";
  card.hidden = true;
  card.setAttribute("role", "dialog");
  card.setAttribute("aria-label", "Tesis Bilgisi");
  card.innerHTML = `
    <div class="station-card-head">
      <div class="station-card-title-wrap">
        <strong class="station-card-title"></strong>
        <span class="station-card-sub"></span>
      </div>
      <button type="button" class="station-card-close" aria-label="Kapat">×</button>
    </div>
    <div class="station-card-body">
      <div class="station-card-row" data-row="status">
        <span class="station-card-label">Durum</span>
        <span class="station-card-val" data-val="status"></span>
      </div>
      <div class="station-card-row" data-row="detail" hidden>
        <span class="station-card-label" data-label="detail">Bilgi</span>
        <span class="station-card-val" data-val="detail"></span>
      </div>
      <div class="station-card-row" data-row="metric" hidden>
        <span class="station-card-label" data-label="metric">Gelir</span>
        <span class="station-card-val" data-val="metric"></span>
      </div>
      <div class="station-card-progress" data-row="progress" hidden>
        <div class="station-card-bar"><div class="station-card-bar-fill"></div></div>
      </div>
    </div>
    <div class="station-card-actions">
      <button type="button" class="station-card-btn is-primary" data-btn="primary" hidden></button>
      <button type="button" class="station-card-btn is-warn" data-btn="secondary" hidden></button>
      <button type="button" class="station-card-btn" data-btn="open-tab">Detaylar</button>
    </div>
  `;
  host.after(card);
  trackCard?.(card);

  const titleEl = card.querySelector<HTMLElement>(".station-card-title")!;
  const subEl = card.querySelector<HTMLElement>(".station-card-sub")!;
  const closeBtn = card.querySelector<HTMLButtonElement>(".station-card-close")!;
  const statusVal = card.querySelector<HTMLElement>('[data-val="status"]')!;
  const detailRow = card.querySelector<HTMLElement>('[data-row="detail"]')!;
  const detailLabel = card.querySelector<HTMLElement>('[data-label="detail"]')!;
  const detailVal = card.querySelector<HTMLElement>('[data-val="detail"]')!;
  const metricRow = card.querySelector<HTMLElement>('[data-row="metric"]')!;
  const metricLabel = card.querySelector<HTMLElement>('[data-label="metric"]')!;
  const metricVal = card.querySelector<HTMLElement>('[data-val="metric"]')!;
  const progressRow = card.querySelector<HTMLElement>('[data-row="progress"]')!;
  const progressFill = card.querySelector<HTMLElement>(".station-card-bar-fill")!;
  const primaryBtn = card.querySelector<HTMLButtonElement>('[data-btn="primary"]')!;
  const secondaryBtn = card.querySelector<HTMLButtonElement>('[data-btn="secondary"]')!;
  const openTabBtn = card.querySelector<HTMLButtonElement>('[data-btn="open-tab"]')!;

  let current: StationCardTarget | null = null;
  let lastSig = "";

  const setText = (el: HTMLElement, text: string) => {
    if (el.textContent !== text) el.textContent = text;
  };

  const close = () => {
    current = null;
    lastSig = "";
    card.hidden = true;
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape" && current && !card.hidden) {
      close();
    }
  };
  window.addEventListener("keydown", onKeyDown);
  closeBtn.addEventListener("click", close);

  primaryBtn.addEventListener("click", () => {
    if (!current) return;
    if (current.kind === "pump") {
      if (op.broken === current.pumpIndex) {
        op.repair(current.pumpIndex, 1, true);
        soundEngine.playUpgradeBuy();
        sync();
      }
      return;
    }
    if (current.kind === "facility") {
      const fid = current.facilityId;
      const res = buyFacilityUpgrade(state, fid);
      if (res.ok) {
        soundEngine.playUpgradeBuy();
        bus.emit("state:changed");
        bus.emit("toast", {
          text: `${FACILITY_UPGRADES.find((f) => f.id === fid)?.name ?? "Tesis"} yükseltildi!`,
          tone: "success",
        });
        sync();
      }
    }
  });

  secondaryBtn.addEventListener("click", () => {
    if (!current) return;
    if (current.kind === "facility") {
      const sid = SUPPLY_BY_FACILITY[current.facilityId];
      if (!sid || state.supplyTruckActive) return;
      const quote = getSupplyOrderQuote(state, sid);
      if (quote.missing <= 0.01) return;
      if (!isGodMode(state) && state.cash < quote.cost) return;
      spendCash(state, quote.cost);
      state.supplyTruckActive = true;
      bus.emit("supply:dispatch", {
        target: sid,
        deliveries: quote.deliveries,
        cost: quote.cost,
        auto: false,
      });
      bus.emit("toast", {
        text: `Tedarik kamyoneti yola çıktı: ${SUPPLY_DEFS[sid].facilityLabel} (${formatTL(quote.cost)})`,
        tone: "info",
      });
      bus.emit("state:changed");
      sync();
    }
  });

  openTabBtn.addEventListener("click", () => {
    const target = current;
    if (!target) return;
    close();
    if (target.kind === "pump") {
      bus.emit("scene:focusUpgrade", {
        tab: "station",
        selector: '[data-card-id="station-pumps"]',
      });
    } else if (target.kind === "facility") {
      bus.emit("scene:focusUpgrade", {
        tab: "facilities",
        selector: `[data-card-id="facility-${target.facilityId}"]`,
        openShopId: (state.facilities[target.facilityId] ?? 0) >= 1 ? target.facilityId : undefined,
      });
    } else {
      const id = target.siteId;
      if (id === "airWater" || id === "parkingLot") {
        bus.emit("scene:focusUpgrade", {
          tab: "facilities",
          selector: `[data-card-id="upgrade-${id}"]`,
        });
      } else if (id === "driverRest") {
        bus.emit("scene:focusUpgrade", {
          tab: "facilities",
          selector: '[data-card-id="truck-park-panel"]',
        });
      } else {
        bus.emit("scene:focusUpgrade", {
          tab: "facilities",
          selector: places[id][0] < 0 ? "#rear-land-section" : "#east-wing-section",
          openRearLand: places[id][0] < 0,
          openEastWing: places[id][0] >= 0,
        });
      }
    }
  });

  const sync = () => {
    if (!current || !state.started || state.editing3d) {
      if (!card.hidden) close();
      return;
    }

    if (current.kind === "pump") {
      const idx = current.pumpIndex;
      if (idx >= state.upgrades.pumps) {
        close();
        return;
      }
      const laneA = bays[idx];
      const laneB = bays[idx + 6];
      const activeBay =
        (laneA && laneA.phase !== "idle" ? laneA : null) ??
        (laneB && laneB.phase !== "idle" ? laneB : null) ??
        laneA;
      const isBroken = op.broken === idx;
      const warrantySec = Math.ceil(op.getPumpWarrantyRemaining(idx));
      const statusText = isBroken
        ? `Arızalı (%${Math.round(op.repairProgress * 100)})`
        : activeBay?.phase === "fill"
          ? `Dolumda (%${Math.round(activeBay.progress * 100)})`
          : activeBay?.phase === "arrival"
            ? "Araç yanaşıyor"
            : activeBay?.phase === "exit"
              ? "Araç ayrılıyor"
              : warrantySec > 0
                ? `Müsait · Garanti (${warrantySec} sn)`
                : "Müsait";

      const plateTag = activeBay?.look?.plate ? ` · ${activeBay.look.plate}` : "";
      const vehText = activeBay?.order
        ? `${VEHICLE_SPECS[activeBay.order.kind]?.label ?? activeBay.model}${plateTag} · ${FUEL_NAMES[activeBay.order.fuel] ?? activeBay.order.fuel} (${activeBay.order.liters} L)`
        : "";
      const corpText = activeBay?.corporatePartner
        ? `Kurumsal: ${activeBay.corporatePartner}`
        : activeBay?.lastSoldAmount
          ? `Son satış: ${formatTL(activeBay.lastSoldAmount)}`
          : "";
      const pct = isBroken
        ? Math.round(op.repairProgress * 100)
        : activeBay?.phase === "fill"
          ? Math.round(activeBay.progress * 100)
          : -1;

      const sig = `p|${idx}|${statusText}|${vehText}|${corpText}|${pct}`;
      if (sig === lastSig) return;
      lastSig = sig;

      setText(titleEl, `Pompa ${idx + 1}`);
      setText(subEl, laneB?.enabled(state) ? "Çift Yönlü Peron" : "Tek Yönlü Peron");
      setText(statusVal, statusText);
      statusVal.className = `station-card-val ${isBroken ? "is-danger" : activeBay?.phase === "fill" ? "is-ok" : ""}`;

      detailRow.hidden = !vehText;
      if (vehText) {
        setText(detailLabel, "Aktif Araç");
        setText(detailVal, vehText);
      }
      metricRow.hidden = !corpText;
      if (corpText) {
        setText(metricLabel, activeBay?.corporatePartner ? "Filo SLA" : "Özet");
        setText(metricVal, corpText);
      }
      progressRow.hidden = pct < 0;
      if (pct >= 0) {
        progressFill.style.width = `${Math.max(0, Math.min(100, pct))}%`;
        progressFill.className = `station-card-bar-fill ${isBroken ? "is-danger" : ""}`;
      }

      primaryBtn.hidden = !isBroken;
      primaryBtn.disabled = false;
      if (isBroken) setText(primaryBtn, "Hemen Onar");
      secondaryBtn.hidden = true;
      setText(openTabBtn, "Pompa Paneli");
      return;
    }

    if (current.kind === "facility") {
      const fid = current.facilityId;
      const lvl = Math.max(0, Math.floor(state.facilities[fid] ?? 0));
      if (lvl < 1) {
        close();
        return;
      }
      const def = FACILITY_UPGRADES.find((f) => f.id === fid);
      const visit = visits.find(v => v.id === fid && v.phase === "service") ?? visits.find(v => v.id === fid && v.phase !== "idle");
      const perMin = getFacilityIncomePerMinute(state, fid);
      const maxed = !def || lvl >= def.maxLevel;
      const cost = def ? getUpgradeCost(def, lvl) : 0;
      const reqOffice = !maxed ? getRequiredOfficeLevelForFacilityLevel(lvl + 1) : 1;
      const god = isGodMode(state);
      const officeLocked = !god && !maxed && state.officeLevel < reqOffice;
      const canBuy = !maxed && (god || (!officeLocked && state.cash >= cost));

      const sid = SUPPLY_BY_FACILITY[fid];
      const stockPct = sid ? Math.round(state.supplies?.[sid] ?? 100) : -1;
      const showSupply = Boolean(sid && !god && stockPct < 65 && !state.supplyTruckActive);
      const supplyQuote = sid ? getSupplyOrderQuote(state, sid) : null;

      const statusText =
        visit?.phase === "service"
          ? `Hizmette (%${Math.round(visit.progress * 100)})`
          : visit?.phase === "arrival"
            ? "Müşteri geliyor"
            : stockPct >= 0 && stockPct < 15
              ? "Stok kritik!"
              : "Aktif";
      const metricText = `${formatTL(perMin)}/dk`;
      const detailText = stockPct >= 0 ? `Raf Stoğu: %${stockPct}` : "";

      const sig = `f|${fid}|${lvl}|${statusText}|${metricText}|${detailText}|${canBuy}|${officeLocked}|${maxed}|${showSupply}|${supplyQuote?.cost ?? 0}`;
      if (sig === lastSig) return;
      lastSig = sig;

      setText(titleEl, def?.name ?? fid);
      setText(subEl, `Seviye ${lvl}/${def?.maxLevel ?? 8}`);
      setText(statusVal, statusText);
      statusVal.className = `station-card-val ${stockPct >= 0 && stockPct < 15 ? "is-danger" : "is-ok"}`;

      detailRow.hidden = !detailText;
      if (detailText) {
        setText(detailLabel, "Tedarik");
        setText(detailVal, detailText);
      }
      metricRow.hidden = false;
      setText(metricLabel, "Canlı Gelir");
      setText(metricVal, metricText);

      const barPct = stockPct >= 0 ? stockPct : visit?.phase === "service" ? Math.round(visit.progress * 100) : -1;
      progressRow.hidden = barPct < 0;
      if (barPct >= 0) {
        progressFill.style.width = `${Math.max(0, Math.min(100, barPct))}%`;
        progressFill.className = `station-card-bar-fill ${stockPct >= 0 && stockPct < 20 ? "is-danger" : ""}`;
      }

      primaryBtn.hidden = maxed;
      primaryBtn.disabled = !canBuy;
      if (!maxed) {
        setText(primaryBtn, officeLocked ? `Ofis Sv.${reqOffice}` : `Yükselt (${formatTL(cost)})`);
      }

      secondaryBtn.hidden = !showSupply;
      if (showSupply && supplyQuote) {
        secondaryBtn.disabled = state.cash < supplyQuote.cost || supplyQuote.missing < 1;
        setText(secondaryBtn, `Stok (${formatTL(supplyQuote.cost)})`);
      }
      setText(openTabBtn, "Dükkanı Yönet");
      return;
    }

    // Extra site (driverRest / Truck Park, parkingLot, airWater, diner, motel, etc.)
    const sid = current.siteId;
    const lvl = siteLevel(state, sid);
    if (lvl < 1) {
      close();
      return;
    }
    const activeCount = op.extraVisits.filter((v) => v.siteId === sid).length;
    const isTruckPark = sid === "driverRest";
    const name =
      REAR_FACILITY_UPGRADES.find((r) => r.id === sid)?.name ??
      HOSPITALITY_FACILITY_DEFS[sid as keyof typeof HOSPITALITY_FACILITY_DEFS]?.name ??
      places[sid][2];
    const tp = state.truckPark;
    const statusText = isTruckPark
      ? `${tp?.overnightActive ?? activeCount}/${getTruckParkCapacity(state)} TIR Molada`
      : sid === "parkingLot"
        ? `${op.parked.length} Araç Parkta`
        : activeCount > 0
          ? `${activeCount} Aktif Ziyaretçi`
          : "Hazır";
    const detailText = isTruckPark
      ? `Bugün: ${tp?.todayTrucks ?? 0} TIR · ${formatTL(tp?.todayRevenue ?? 0)}`
      : sid === "diner"
        ? `Lokanta Stoğu: %${Math.round(state.supplies?.dinerStock ?? 100)}`
        : sid === "motel"
          ? `Konaklayan: ${state.motelGuestsCheckedIn} oda`
          : "";

    const sig = `e|${sid}|${lvl}|${statusText}|${detailText}`;
    if (sig === lastSig) return;
    lastSig = sig;

    setText(titleEl, name);
    setText(subEl, isTruckPark ? `Seviye ${lvl} · Lojistik Sv.${tp?.level ?? 0}` : `Seviye ${lvl}`);
    setText(statusVal, statusText);
    statusVal.className = "station-card-val is-ok";
    detailRow.hidden = !detailText;
    if (detailText) {
      setText(detailLabel, isTruckPark ? "Lojistik" : "Durum");
      setText(detailVal, detailText);
    }
    metricRow.hidden = true;
    progressRow.hidden = true;
    primaryBtn.hidden = true;
    secondaryBtn.hidden = true;
    setText(openTabBtn, isTruckPark ? "Tır Parkı Paneli" : "Tesis Paneli");
  };

  const open = (target: StationCardTarget) => {
    current = target;
    lastSig = "";
    card.hidden = false;
    sync();
  };

  const destroy = () => {
    window.removeEventListener("keydown", onKeyDown);
    card.remove();
  };

  return {
    element: card,
    open,
    close,
    sync,
    isOpen: () => Boolean(current) && !card.hidden,
    getTarget: () => current,
    destroy,
  };
}
