import {
  STYLE_META,
  EMBLEM_META,
  SURFACE_TONE_META,
  STYLE_DECOR_SUGGESTIONS,
  STRUCTURE_GROUP_LABELS,
  STRUCTURE_GROUP_ORDER,
  DESIGN_SLOT_COUNT,
  styleIds,
  surfaceToneIds,
  styles,
  normalPumpIds,
  architectureTargetIds,
  structureGroupOf,
  compatiblePartsFor,
  normalizeArchitecture,
  normalizeStationName,
  styleFor,
  describeStructureSelection,
  countCustomStructures,
  applyStyleToTargets,
  resetStructureArchitecture,
  resetAllArchitecture,
  getPresetAtSlot,
  savePresetToSlot,
  renamePresetAtSlot,
  deletePresetAtSlot,
  applyPresetToDesign,
} from "../../core/architecture";
import { extractSaveData, saveGameAtomic } from "../../core/saveSystem";
import {
  BRAND_COLOR_IDS,
  BRAND_COLOR_THEMES,
  DECORATION_DEFS,
  DECOR_SLOT_DEFS,
  DECOR_SLOT_IDS,
  getBrandColorTheme,
} from "../../core/config";
import { isDecorSlotUnlocked, selectOrBuyBrandColor } from "../../core/economy";
import { formatTL } from "../../core/format";
import { isStructureActive, items } from "./layout";
import { computePumpTier } from "./models/pump.js";
import { workshopTarget, renderPresetThumbnail, renderStyleThumbnail } from "./previews.js";
import { createWorkshopHistory } from "./workshopHistory.js";
import { createWorkshopNavigation } from "./workshopNavigation.js";
import "./workshop.css";

const MAX_HISTORY = 20;

const EMBLEM_SVGS = {
  none: `<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="10" fill="none" stroke="currentColor" stroke-width="2.2" opacity="0.55"/><line x1="9" y1="23" x2="23" y2="9" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" opacity="0.75"/></svg>`,
  drop: `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 4 C21.8 11.4 24.5 16.5 24.5 20.4 A8.5 8.5 0 1 1 7.5 20.4 C7.5 16.5 10.2 11.4 16 4 Z" fill="currentColor"/><path d="M13.5 17.5 C12.4 20.2 13.8 23.2 16.4 23.6" fill="none" stroke="#f5c76e" stroke-width="2.2" stroke-linecap="round"/></svg>`,
  road: `<svg viewBox="0 0 32 32" aria-hidden="true"><polygon points="12.5,5 19.5,5 27,27 5,27" fill="currentColor"/><rect x="15.1" y="7.5" width="1.8" height="4.2" fill="#f5c76e"/><rect x="14.9" y="14" width="2.2" height="5" fill="#f5c76e"/><rect x="14.6" y="21.2" width="2.8" height="4.3" fill="#f5c76e"/></svg>`,
  mountain: `<svg viewBox="0 0 32 32" aria-hidden="true"><polygon points="4,24.5 13.8,6.5 19.5,17.5 22.3,12 28,24.5" fill="currentColor"/><polygon points="13.8,6.5 16.6,13.2 14,11.9 11.4,13.2" fill="#f5c76e"/><rect x="4" y="25.6" width="24" height="2" rx="1" fill="#f5c76e"/></svg>`,
};

export function createWorkshop({
  zone,
  host,
  state,
  bus,
  hidden,
  onOpen,
  onClose,
  onFocusChange,
  onCameraAction,
  onLightCycle,
  onRequestLayoutMode,
}) {
  const root = document.createElement("div");
  root.className = "workshop-root";
  root.hidden = true;
  root.innerHTML = `
    <div class="ws-stage-bar" role="toolbar" aria-label="Önizleme ve kamera kontrolleri">
      <button type="button" data-ws="view-mode" aria-pressed="false">Tüm istasyon</button>
      <button type="button" data-ws="compare" aria-pressed="false">Sonra (Taslak)</button>
      <button type="button" data-ws="light">Işık: Canlı</button>
      <div class="ws-cam-group">
        <button type="button" data-ws="left" aria-label="Sola dön">↶</button>
        <button type="button" data-ws="right" aria-label="Sağa dön">↷</button>
        <button type="button" data-ws="up" aria-label="Yüksel">↑</button>
        <button type="button" data-ws="down" aria-label="Alçal">↓</button>
        <button type="button" data-ws="in" aria-label="Yakınlaştır">+</button>
        <button type="button" data-ws="out" aria-label="Uzaklaştır">−</button>
      </div>
    </div>
    <aside class="ws-panel" aria-label="İstasyon Tasarım Atölyesi">
      <div class="ws-sheet-handle" data-ws="toggle-collapse" role="button" tabindex="0" aria-label="Paneli küçült veya genişlet">
        <span class="ws-grabber"></span>
      </div>
      <header class="ws-header">
        <div class="ws-title-row">
          <div class="ws-title-stack">
            <strong>İstasyon Tasarım Atölyesi</strong>
            <div class="ws-mode-switch" role="group" aria-label="Düzenleme modu">
              <button type="button" data-ws="to-layout">Yerleşim</button>
              <button type="button" class="is-active" aria-pressed="true">Görünüm</button>
            </div>
          </div>
          <div class="ws-head-btns">
            <button type="button" class="ws-icon-btn ws-collapse-btn" data-ws="toggle-collapse" aria-label="Paneli daralt" aria-expanded="true">▾</button>
            <button type="button" class="ws-icon-btn ws-close-btn" data-ws="close" aria-label="Kapat">×</button>
          </div>
        </div>
      </header>
      <nav class="ws-tabs" role="tablist" aria-label="Atölye sekmeleri">
        <button type="button" role="tab" data-ws-tab="styles" aria-selected="true">Stiller</button>
        <button type="button" role="tab" data-ws-tab="structures" aria-selected="false">Yapılar</button>
        <button type="button" role="tab" data-ws-tab="identity" aria-selected="false">Kimlik</button>
        <button type="button" role="tab" data-ws-tab="environment" aria-selected="false">Çevre</button>
        <button type="button" role="tab" data-ws-tab="presets" aria-selected="false">Tasarımlarım</button>
      </nav>
      <div class="ws-body">
        <section class="ws-pane" data-ws-pane="styles">
          <div class="ws-style-grid">
            ${styleIds
              .map((id) => {
                const m = STYLE_META[id];
                return `<button type="button" class="ws-style-card" data-ws-style="${id}" aria-pressed="false">
                  <span class="ws-style-thumb" data-ws-thumb="${id}" style="--sw0:${m.swatch[0]};--sw1:${m.swatch[1]};--sw2:${m.swatch[2]}">
                    <span class="ws-swatch-bars"><i></i><i></i><i></i></span>
                  </span>
                  <span class="ws-style-name">${m.label}</span>
                  <span class="ws-style-sub">${m.subtitle}</span>
                </button>`;
              })
              .join("")}
          </div>
          <div class="ws-global-row">
            <button type="button" class="ws-btn-secondary" data-ws="apply-all">Tümüne uygula</button>
          </div>
          <div class="ws-selected-card">
            <div class="ws-selected-head">
              <span class="ws-kicker">Seçili yapı</span>
              <button type="button" class="ws-link-btn" data-ws="open-structures">Parçaları düzenle ›</button>
            </div>
            <div class="ws-selected-meta">
              <strong data-ws-role="selected-title">Market</strong>
              <span class="ws-badge" data-ws-role="selected-badge">İstasyon stili</span>
            </div>
            <div class="ws-state-summary" data-ws-role="selected-summary"></div>
            <div class="ws-quick-parts" data-ws-role="quick-parts"></div>
          </div>
        </section>
        <section class="ws-pane" data-ws-pane="structures" hidden>
          <div class="ws-structure-list" role="listbox" aria-label="Yapı seç"></div>
          <div class="ws-structure-detail">
            <div class="ws-selected-meta">
              <strong data-ws-role="detail-title">Market</strong>
              <span class="ws-badge" data-ws-role="detail-badge">İstasyon stili</span>
            </div>
            <div class="ws-state-summary" data-ws-role="detail-summary"></div>
            <button type="button" class="ws-inherit-btn" data-ws="use-station-style">Ana stili istasyondan al</button>
            <div class="ws-mini-styles" role="group" aria-label="Yapıya özel ana stil">
              ${styleIds
                .map(
                  (id) =>
                    `<button type="button" data-ws-struct-style="${id}" aria-pressed="false"><span class="ws-structure-thumb"></span>${styles[id]}</button>`,
                )
                .join("")}
            </div>
            <div class="ws-parts-wrap">
              <span class="ws-kicker">Uyumlu parçalar</span>
              <div class="ws-parts-list" data-ws-role="parts-list"></div>
            </div>
            <button type="button" class="ws-btn-subtle" data-ws="reset-structure">Bu yapıyı tamamen sıfırla</button>
          </div>
        </section>
        <section class="ws-pane" data-ws-pane="identity" hidden>
          <div class="ws-section-card">
            <label class="ws-kicker" for="ws-station-name">İstasyon adı</label>
            <div class="ws-name-row">
              <input id="ws-station-name" type="text" class="ws-text-input" maxlength="24" autocomplete="off" data-ws-role="station-name-input" placeholder="İstasyon adı" />
              <button type="button" class="ws-btn-secondary" data-ws="commit-name">Tamam</button>
            </div>
            <small class="ws-hint">2–24 karakter, Türkçe destekli. Uygula ile Ayarlar kaydına işlenir.</small>
          </div>

          <div class="ws-section-card">
            <span class="ws-kicker">Marka rengi</span>
            <div class="ws-brand-grid" role="group" aria-label="Marka rengi">
              ${BRAND_COLOR_IDS.map((cid) => {
                const t = BRAND_COLOR_THEMES[cid];
                return `<button type="button" class="ws-brand-card" data-ws-brand="${cid}" aria-pressed="false">
                  <span class="ws-brand-dot" style="--bc:${t.primaryHex}"></span>
                  <span class="ws-brand-info">
                    <strong>${t.name}</strong>
                    <small data-ws-brand-status="${cid}"></small>
                  </span>
                </button>`;
              }).join("")}
            </div>
            <div class="ws-locked-banner" data-ws-role="locked-brand-banner" hidden>
              <p data-ws-role="locked-brand-msg"></p>
              <div class="ws-locked-actions">
                <button type="button" class="ws-btn-apply" data-ws="buy-preview-brand">Rengi aç</button>
                <button type="button" class="ws-btn-secondary" data-ws="cancel-preview-brand">Önizlemeyi bitir</button>
                <button type="button" class="ws-btn-subtle" data-ws="open-brand-settings">Ayarlar'a git</button>
              </div>
            </div>
          </div>

          <div class="ws-section-card">
            <span class="ws-kicker">Marka amblemi</span>
            <div class="ws-emblem-grid" role="group" aria-label="Marka amblemi">
              ${["none", "drop", "road", "mountain"]
                .map((eid) => {
                  const m = EMBLEM_META[eid];
                  return `<button type="button" class="ws-emblem-card" data-ws-emblem="${eid}" aria-pressed="false">
                    <span class="ws-emblem-icon">${EMBLEM_SVGS[eid]}</span>
                    <span class="ws-emblem-name">${m.label}</span>
                  </button>`;
                })
                .join("")}
            </div>
          </div>

          <div class="ws-section-card">
            <span class="ws-kicker">Gece aydınlatma tonu</span>
            <div class="ws-tone-row" role="group" aria-label="Gece aydınlatma tonu">
              <button type="button" data-ws-light-tone="warm" aria-pressed="false">Sıcak ışık</button>
              <button type="button" data-ws-light-tone="cool" aria-pressed="false">Soğuk beyaz</button>
            </div>
            <small class="ws-hint">Kalıcı aydınlatma tercihi. Üstteki Işık düğmesi yalnız geçici saat önizlemesidir.</small>
          </div>
        </section>
        <section class="ws-pane" data-ws-pane="environment" hidden>
          <div class="ws-section-card">
            <span class="ws-kicker">Bordür tonu</span>
            <div class="ws-tone-grid" role="group" aria-label="Bordür tonu">
              ${surfaceToneIds
                .map((tid) => {
                  const m = SURFACE_TONE_META[tid];
                  const hex = `#${m.curbHex.toString(16).padStart(6, "0")}`;
                  return `<button type="button" class="ws-tone-card" data-ws-curb-tone="${tid}" aria-pressed="false">
                    <span class="ws-tone-swatch" style="--sw:${hex}"></span>
                    <span class="ws-tone-info">
                      <strong>${m.label}</strong>
                      <small>${m.subtitle}</small>
                    </span>
                  </button>`;
                })
                .join("")}
            </div>
          </div>

          <div class="ws-section-card">
            <span class="ws-kicker">Yaya zemini tonu</span>
            <div class="ws-tone-grid" role="group" aria-label="Yaya zemini tonu">
              ${surfaceToneIds
                .map((tid) => {
                  const m = SURFACE_TONE_META[tid];
                  const hex = `#${m.plazaHex.toString(16).padStart(6, "0")}`;
                  return `<button type="button" class="ws-tone-card" data-ws-walkway-tone="${tid}" aria-pressed="false">
                    <span class="ws-tone-swatch" style="--sw:${hex}"></span>
                    <span class="ws-tone-info">
                      <strong>${m.label}</strong>
                      <small>${m.subtitle}</small>
                    </span>
                  </button>`;
                })
                .join("")}
            </div>
            <small class="ws-hint">Elle boyanan zemin hücreleri, ana asfalt yol, şerit çizgileri ve GİRİŞ/ÇIKIŞ yazıları korunur.</small>
          </div>

          <div class="ws-section-card">
            <div class="ws-selected-head">
              <span class="ws-kicker" data-ws-role="decor-heading">Dekorasyon önerileri</span>
              <span class="ws-badge" data-ws-role="decor-slot-summary"></span>
            </div>
            <div class="ws-decor-list" data-ws-role="decor-list"></div>
            <small class="ws-hint">Öneriler yalnızca mevcut dekorasyon mağazasına yönlendirir; otomatik satın alma veya yerleştirme yapmaz.</small>
          </div>
        </section>
        <section class="ws-pane" data-ws-pane="presets" hidden>
          <div class="ws-presets-note">
            <strong>3 sabit tasarım yuvası</strong>
            <small>Kaydetme, adlandırma, üzerine yazma ve silme işlemleri <b>Uygula</b> düğmesine bastığında kalıcı olarak kaydedilir.</small>
          </div>
          <div class="ws-preset-preview-bar" data-ws-role="preset-preview-bar" hidden>
            <span data-ws-role="preset-preview-label"></span>
            <button type="button" class="ws-btn-secondary" data-ws="stop-preset-preview">Önizlemeyi kapat</button>
          </div>
          <div class="ws-presets-list" data-ws-role="presets-list"></div>
        </section>
      </div>
      <div class="ws-confirm" hidden role="alertdialog" aria-modal="true" aria-live="polite" tabindex="-1">
        <p data-ws-role="confirm-msg"></p>
        <div class="ws-confirm-actions" data-ws-role="confirm-actions"></div>
      </div>
      <footer class="ws-footer">
        <small class="ws-status" aria-live="polite"></small>
        <div class="ws-footer-tools">
          <button type="button" data-ws="undo" disabled>Geri al</button>
          <button type="button" data-ws="redo" disabled>İleri al</button>
          <button type="button" data-ws="reset-all">Sıfırla</button>
        </div>
        <div class="ws-footer-main">
          <button type="button" class="ws-btn-cancel" data-ws="close">Vazgeç</button>
          <button type="button" class="ws-btn-apply" data-ws="apply">Uygula</button>
        </div>
      </footer>
    </aside>
  `;
  zone.append(root);

  const $ = (sel) => root.querySelector(sel);
  const panel = $(".ws-panel");
  const stageBar = $(".ws-stage-bar");
  const bodyEl = $(".ws-body");
  const structListEl = $(".ws-structure-list");
  const quickPartsEl = $('[data-ws-role="quick-parts"]');
  const partsListEl = $('[data-ws-role="parts-list"]');
  const confirmEl = $(".ws-confirm");
  const confirmTitleEl = document.createElement("strong");
  confirmTitleEl.className = "ws-confirm-title";
  confirmTitleEl.id = "ws-confirm-title";
  confirmEl.prepend(confirmTitleEl);
  const confirmMsgEl = $('[data-ws-role="confirm-msg"]');
  confirmMsgEl.id = "ws-confirm-msg";
  confirmEl.setAttribute("aria-labelledby", "ws-confirm-title");
  confirmEl.setAttribute("aria-describedby", "ws-confirm-msg");
  const confirmActionsEl = $('[data-ws-role="confirm-actions"]');
  const statusEl = $(".ws-status");
  const lightBtn = $('[data-ws="light"]');
  const viewModeBtn = $('[data-ws="view-mode"]');
  const compareBtn = $('[data-ws="compare"]');
  const collapseBtn = $(".ws-collapse-btn");
  const nameInputEl = $('[data-ws-role="station-name-input"]');
  const lockedBrandBannerEl = $('[data-ws-role="locked-brand-banner"]');
  const lockedBrandMsgEl = $('[data-ws-role="locked-brand-msg"]');
  const buyBrandBtnEl = $('[data-ws="buy-preview-brand"]');
  const decorHeadingEl = $('[data-ws-role="decor-heading"]');
  const decorSlotSummaryEl = $('[data-ws-role="decor-slot-summary"]');
  const decorListEl = $('[data-ws-role="decor-list"]');
  const presetsListEl = $('[data-ws-role="presets-list"]');
  const presetPreviewBarEl = $('[data-ws-role="preset-preview-bar"]');
  const presetPreviewLabelEl = $('[data-ws-role="preset-preview-label"]');
  const sheetHandle = $(".ws-sheet-handle");
  const bgLockEls = [
    stageBar,
    sheetHandle,
    $(".ws-header"),
    $(".ws-tabs"),
    bodyEl,
    $(".ws-footer"),
  ].filter(Boolean);

  // Prevent panel/toolbar scroll & touch gestures from moving the 3D camera.
  for (const el of [panel, stageBar]) {
    for (const ev of ["pointerdown", "pointermove", "wheel", "touchstart", "touchmove"]) {
      el.addEventListener(ev, (e) => e.stopPropagation(), { passive: ev !== "wheel" });
    }
  }
  sheetHandle.addEventListener("keydown", (e) => {
    if (isConfirmOpen()) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      collapsed = !collapsed;
      syncUI();
      onFocusChange?.({ target: selectedTarget, overview: overviewMode, refitOnly: true });
    }
  });

  const history = createWorkshopHistory(MAX_HISTORY);
  let openState = false;
  let activeTab = "styles";
  let selectedTarget = "market"; // ArchitectureTargetId | "allPumps"
  let overviewMode = false;
  let collapsed = false;
  let pendingConfirm = null;
  let lastFocusedBeforeConfirm = null;
  let lastStructSig = "";
  let lastThumbKey = "";
  let lastDecorSig = "";
  let applying = false;
  let previewLockedBrand = null;
  let liveNamePreview = null;
  let previewPresetSlot = null;
  let previewPresetCache = null;
  let previewPresetCacheDraft = null;
  let previewPresetCacheSlot = null;
  let renamingSlot = null;
  const slotRenderTokens = [0, 0, 0];
  const slotThumbKeys = ["", "", ""];
  const slotDraftNames = ["", "", ""];
  const PRESET_PLACEHOLDERS = [
    "Örn: Ege Sahili",
    "Örn: İstanbul Premium",
    "Örn: Anadolu Dinlenme",
  ];

  function isConfirmOpen() {
    return Boolean(pendingConfirm && !confirmEl.hidden);
  }

  function setBackgroundLocked(locked) {
    for (const el of bgLockEls) {
      el.inert = locked;
      if (locked) el.setAttribute("aria-hidden", "true");
      else el.removeAttribute("aria-hidden");
    }
  }

  function confirmFocusables() {
    return Array.from(
      confirmActionsEl.querySelectorAll("button:not([disabled]):not([hidden])"),
    );
  }

  function focusSafeConfirmButton() {
    const btns = confirmFocusables();
    if (!btns.length) {
      confirmEl.focus?.();
      return;
    }
    const safe =
      btns.find(
        (b) =>
          b.dataset.wsConfirm === "stay" ||
          b.dataset.wsConfirm?.startsWith("cancel"),
      ) || btns[btns.length - 1];
    safe.focus?.();
  }

  const onConfirmKeydown = (e) => {
    if (!openState || !isConfirmOpen()) return;
    if (e.key !== "Tab") return;
    const btns = confirmFocusables();
    if (!btns.length) {
      e.preventDefault();
      confirmEl.focus?.();
      return;
    }
    const active = document.activeElement;
    const idx = btns.indexOf(active);
    e.preventDefault();
    if (idx === -1) {
      (e.shiftKey ? btns[btns.length - 1] : btns[0]).focus?.();
      return;
    }
    const nextIdx = e.shiftKey
      ? (idx - 1 + btns.length) % btns.length
      : (idx + 1) % btns.length;
    btns[nextIdx].focus?.();
  };

  const onConfirmFocusIn = (e) => {
    if (!openState || !isConfirmOpen()) return;
    if (!confirmEl.contains(e.target)) {
      focusSafeConfirmButton();
    }
  };

  document.addEventListener("keydown", onConfirmKeydown, true);
  document.addEventListener("focusin", onConfirmFocusIn, true);

  const nav = createWorkshopNavigation({
    isOpen: () => openState,
    isDirty: () => isDirty(),
    isConfirmOpen,
    onBackClean: () => closeNow({ fromPopState: true }),
    onBackDirty: () => {
      flushPendingTextEdits();
      showUnsavedConfirm();
    },
    onBackDismissConfirm: () => hideConfirm({ restoreFocus: true }),
  });

  function activeTargets() {
    return architectureTargetIds.filter(
      (id) => isStructureActive(state, id) && !hidden.has(id),
    );
  }

  function activeNormalPumps() {
    return normalPumpIds.filter(
      (id) => isStructureActive(state, id) && !hidden.has(id),
    );
  }

  const TARGET_LABELS = {
    allPumps: "Tüm Pompalar",
    board: "Fiyat Totemi",
    freight: "TIR Pompası",
    office: "Yönetim Ofisi",
    market: "Market",
    highwayCafe: "Otoyol Kafe",
    diner: "Lokanta",
    motel: "Motel",
    carWash: "Oto Yıkama",
    tireService: "Lastikçi",
    evCharger: "EV Şarj",
    depot: "Yakıt Deposu",
    fuelSilo: "Yakıt Silosu",
    driverRest: "Şoför Dinlenme",
    detailGarage: "Detay Garajı",
    greenPark: "Yeşil Park",
    helipad: "Helikopter Pisti",
    parkingLot: "Otopark",
    airWater: "Hava & Su",
  };

  function levelForTarget(id) {
    if (id === "market") return Math.max(1, Math.min(8, state.facilities.market || 1));
    if (id === "office") return Math.max(1, Math.min(5, state.officeLevel || 1));
    if (id === "board") return 1;
    if (id === "depot") return Math.max(1, Math.min(8, (state.upgrades.tankCapacity || 0) + 1));
    if (id in state.facilities) return Math.max(1, Math.min(8, state.facilities[id] || 1));
    if (id in state.hospitality) return Math.max(1, Math.min(5, state.hospitality[id] || 1));
    if (id in state.rearFacilities) return Math.max(1, Math.min(5, state.rearFacilities[id] || 1));
    if (id === "parkingLot" || id === "airWater") {
      return Math.max(1, Math.min(5, state.upgrades[id] || 1));
    }
    return computePumpTier({
      turboNozzle: state.upgrades.turboNozzle,
      fuelQuality: state.upgrades.fuelQuality,
      smartAutomation: state.investments.smartAutomation,
    });
  }

  function labelForTarget(id) {
    if (TARGET_LABELS[id]) return TARGET_LABELS[id];
    if (id.startsWith("pump")) return "Pompa " + (Number(id.slice(4)) + 1);
    return items[id]?.[0] || id;
  }

  function subtitleForTarget(id) {
    if (id === "allPumps") {
      const n = activeNormalPumps().length;
      return `Tüm Pompalar • ${n} ada`;
    }
    if (id === "market") {
      const lv = state.facilities.market;
      return lv > 0 ? `Market • Seviye ${lv}` : "Market • Başlangıç";
    }
    if (id === "office") {
      return `Yönetim Ofisi • Seviye ${Math.max(1, state.officeLevel || 1)}`;
    }
    if (id === "board") return "Fiyat Totemi";
    if (id === "freight") return "TIR Pompası";
    if (id === "depot") {
      return `Yakıt Deposu • Seviye ${levelForTarget(id)}`;
    }
    if (id.startsWith("pump")) {
      return `${labelForTarget(id)} • Seviye ${levelForTarget(id)}`;
    }
    return `${labelForTarget(id)} • Seviye ${levelForTarget(id)}`;
  }

  function representativeId(target = selectedTarget) {
    if (target === "allPumps") return activeNormalPumps()[0] || "pump0";
    return target;
  }

  function targetIdsList(target = selectedTarget) {
    if (target === "allPumps") return activeNormalPumps();
    return [target];
  }

  function getPendingStationNameChange() {
    if (!openState || !history.identity || !nameInputEl) return null;
    const cleaned = normalizeStationName(nameInputEl.value);
    if (!cleaned || cleaned === history.identity.stationName) return null;
    return cleaned;
  }

  function getPendingPresetRenameChange() {
    if (!openState || renamingSlot === null || !history.draft) return null;
    const preset = getPresetAtSlot(history.draft, renamingSlot);
    if (!preset) return null;
    const rInput = presetsListEl?.querySelector(
      `[data-ws-rename-input="${renamingSlot}"]`,
    );
    if (!rInput) return null;
    const clean = String(rInput.value || "").trim().slice(0, 24);
    if (!clean || clean === preset.name) return null;
    return { slot: renamingSlot, name: clean };
  }

  function flushPendingTextEdits() {
    if (getPendingStationNameChange() !== null) {
      commitStationNameInput(true);
    } else if (liveNamePreview !== null) {
      liveNamePreview = null;
      if (nameInputEl && history.identity) {
        nameInputEl.value = history.identity.stationName;
      }
    }
    const pendingRename = getPendingPresetRenameChange();
    if (pendingRename) {
      commitPresetRename(pendingRename.slot, pendingRename.name);
    }
  }

  function isDirty() {
    return (
      history.isDirty() ||
      getPendingStationNameChange() !== null ||
      getPendingPresetRenameChange() !== null
    );
  }

  function setStatus(msg = "", isError = false) {
    statusEl.textContent = msg;
    if (isError) statusEl.setAttribute("data-error", "");
    else statusEl.removeAttribute("data-error");
  }

  function hideConfirm(opts = {}) {
    const wasOpen = Boolean(pendingConfirm) || !confirmEl.hidden;
    const prevFocus = lastFocusedBeforeConfirm;
    pendingConfirm = null;
    lastFocusedBeforeConfirm = null;
    confirmEl.hidden = true;
    root.classList.remove("is-confirming");
    setBackgroundLocked(false);
    confirmTitleEl.textContent = "";
    confirmActionsEl.replaceChildren();
    if (
      wasOpen &&
      opts.restoreFocus !== false &&
      openState &&
      prevFocus &&
      document.contains(prevFocus) &&
      typeof prevFocus.focus === "function"
    ) {
      try {
        prevFocus.focus();
      } catch {
        /* Focus target may no longer be focusable */
      }
    }
  }

  function showConfirm(message, buttons, title = "") {
    if (collapsed) {
      collapsed = false;
      panel.classList.remove("is-collapsed");
      collapseBtn.setAttribute("aria-expanded", "true");
      collapseBtn.textContent = "▾";
    }
    if (!isConfirmOpen()) {
      lastFocusedBeforeConfirm =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
    }
    pendingConfirm = { buttons };
    confirmTitleEl.textContent = title;
    confirmTitleEl.hidden = !title;
    confirmMsgEl.textContent = message;
    confirmActionsEl.replaceChildren();
    for (const def of buttons) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = def.label;
      b.className = def.className || "ws-btn-secondary";
      b.dataset.wsConfirm = def.id;
      b.onclick = (ev) => {
        ev.stopPropagation();
        hideConfirm({ restoreFocus: def.restoreFocus !== false });
        def.onClick();
      };
      confirmActionsEl.append(b);
    }
    setBackgroundLocked(true);
    confirmEl.hidden = false;
    root.classList.add("is-confirming");
    focusSafeConfirmButton();
  }

  function showUnsavedConfirm(afterClose) {
    showConfirm(
      "İstasyon tasarımında yaptığın değişiklikler henüz kaydedilmedi.",
      [
        {
          id: "apply-exit",
          label: "Uygula ve çık",
          className: "ws-btn-apply",
          onClick: () => {
            if (applyDraft()) afterClose?.();
          },
        },
        {
          id: "discard",
          label: "Değişikliklerden vazgeç",
          className: "ws-btn-danger",
          onClick: () => {
            closeNow();
            afterClose?.();
          },
        },
        {
          id: "stay",
          label: "Düzenlemeye dön",
          className: "ws-btn-secondary",
          onClick: () => {},
        },
      ],
      "Kaydedilmemiş değişiklikler",
    );
  }

  function clearPresetPreview() {
    previewPresetSlot = null;
    previewPresetCache = null;
    previewPresetCacheDraft = null;
    previewPresetCacheSlot = null;
  }

  function pushEdit(mutator) {
    clearPresetPreview();
    if (!history.edit(mutator)) return false;
    hideConfirm();
    setStatus("");
    syncUI();
    return true;
  }

  function pushSessionEdit(mutator) {
    clearPresetPreview();
    if (!history.editSession(mutator)) return false;
    hideConfirm();
    setStatus("");
    syncUI();
    return true;
  }

  function getActiveArchitectureObject() {
    if (!openState) return state.architecture;
    if (history.compareBefore) {
      return history.saved || state.architecture;
    }
    if (previewPresetSlot !== null && history.draft) {
      const preset = getPresetAtSlot(history.draft, previewPresetSlot);
      if (preset) {
        if (
          previewPresetCache &&
          previewPresetCacheDraft === history.draft &&
          previewPresetCacheSlot === previewPresetSlot
        ) {
          return previewPresetCache;
        }
        previewPresetCache = applyPresetToDesign(
          history.draft,
          preset,
          activeTargets(),
        );
        previewPresetCacheDraft = history.draft;
        previewPresetCacheSlot = previewPresetSlot;
        return previewPresetCache;
      }
      clearPresetPreview();
    }
    return history.getActiveArchitecture(state.architecture);
  }

  function unlockedBrandColors() {
    const raw = Array.isArray(state.unlockedBrandColors)
      ? state.unlockedBrandColors
      : ["crimson"];
    return raw.includes("crimson") ? raw : ["crimson", ...raw];
  }

  function commitStationNameInput(silentIfSame = false) {
    if (!nameInputEl || !history.identity) return true;
    const cleaned = normalizeStationName(nameInputEl.value);
    if (!cleaned) {
      liveNamePreview = null;
      nameInputEl.value = history.identity.stationName;
      if (!silentIfSame) {
        setStatus("İstasyon adı en az 2 karakter olmalı.", true);
      }
      return false;
    }
    liveNamePreview = null;
    nameInputEl.value = cleaned;
    if (cleaned === history.identity.stationName) return true;
    pushSessionEdit((_d, id) => {
      id.stationName = cleaned;
    });
    return true;
  }

  function getActiveIdentityObject() {
    if (!openState || !history.identity) {
      return {
        stationName: state.stationName,
        brandColor: state.brandColor,
        nightLightTone: state.settings.nightLightTone || "warm",
        emblem: state.architecture?.emblem,
      };
    }
    if (history.compareBefore) {
      return {
        ...(history.savedIdentity || {
          stationName: state.stationName,
          brandColor: state.brandColor,
          nightLightTone: state.settings.nightLightTone || "warm",
        }),
        emblem: history.saved?.emblem,
      };
    }
    if (previewPresetSlot !== null && history.draft) {
      const preset = getPresetAtSlot(history.draft, previewPresetSlot);
      if (preset) {
        return {
          stationName: liveNamePreview ?? history.identity.stationName,
          brandColor: preset.brandColor || history.identity.brandColor,
          nightLightTone: preset.nightLightTone || history.identity.nightLightTone,
          emblem: preset.emblem,
        };
      }
    }
    return {
      stationName: liveNamePreview ?? history.identity.stationName,
      brandColor: previewLockedBrand || history.identity.brandColor,
      nightLightTone: history.identity.nightLightTone,
      emblem: history.draft?.emblem,
    };
  }

  if (nameInputEl) {
    nameInputEl.addEventListener("input", () => {
      if (isConfirmOpen()) return;
      const cleaned = normalizeStationName(nameInputEl.value);
      liveNamePreview = cleaned;
    });
    nameInputEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        commitStationNameInput();
      }
    });
    nameInputEl.addEventListener("blur", () => {
      if (!openState || isConfirmOpen()) return;
      commitStationNameInput(true);
    });
  }

  function previewSelection(brandHex) {
    const target = selectedTarget === "allPumps" ? activeNormalPumps()[0] : selectedTarget;
    return workshopTarget(state, target, levelForTarget(target), brandHex);
  }

  function renderStyleThumbnails() {
    const activeId = getActiveIdentityObject();
    const brandHex = getBrandColorTheme(activeId.brandColor).primaryHex;
    const emblem = activeId.emblem || "";
    const selection = previewSelection(brandHex);
    const thumbKey = JSON.stringify([selection, emblem]);
    if (lastThumbKey === thumbKey) return;
    lastThumbKey = thumbKey;
    for (const id of styleIds) {
      const box = root.querySelector(`[data-ws-thumb="${id}"]`);
      if (!box) continue;
      const mini = root.querySelector('[data-ws-struct-style="' + id + '"] .ws-structure-thumb');
      const src = selection && renderStyleThumbnail(id, selection, emblem || undefined);
      for (const holder of [box, mini]) {
        if (!holder) continue;
        holder.querySelector("img")?.remove();
        holder.classList.toggle("has-img", Boolean(src));
        holder.title = src ? labelForTarget(selectedTarget) : "Önizleme kullanılamıyor";
        if (src) {
          const img = document.createElement("img");
          img.alt = labelForTarget(selectedTarget);
          img.src = src;
          holder.prepend(img);
        }
      }
    }
  }

  function ensureStructureList() {
    const active = activeTargets();
    const pumps = activeNormalPumps();
    const grouped = new Map();
    for (const g of STRUCTURE_GROUP_ORDER) grouped.set(g, []);
    if (pumps.length > 1) {
      grouped.get("pumps").push({
        id: "allPumps",
        label: "Tüm Pompalar",
        meta: `${pumps.length} ada`,
      });
    }
    for (const id of active) {
      const group = structureGroupOf(id);
      const lv =
        id === "board" || id === "freight" || id.startsWith("pump")
          ? ""
          : `Sv.${levelForTarget(id)}`;
      grouped.get(group).push({ id, label: labelForTarget(id), meta: lv });
    }
    const nonEmptyGroups = STRUCTURE_GROUP_ORDER.filter(
      (g) => grouped.get(g).length > 0,
    );
    const sig = nonEmptyGroups
      .map(
        (g) =>
          g +
          ":" +
          grouped
            .get(g)
            .map((e) => `${e.id}@${e.meta}`)
            .join(","),
      )
      .join("|");
    if (sig !== lastStructSig) {
      const prevScroll = structListEl.scrollTop;
      lastStructSig = sig;
      structListEl.replaceChildren();
      for (const g of nonEmptyGroups) {
        if (nonEmptyGroups.length > 1) {
          const head = document.createElement("div");
          head.className = "ws-struct-group";
          head.setAttribute("role", "presentation");
          head.textContent = STRUCTURE_GROUP_LABELS[g];
          structListEl.append(head);
        }
        for (const entry of grouped.get(g)) {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "ws-struct-item";
          b.setAttribute("role", "option");
          b.dataset.wsTarget = entry.id;
          const nameSpan = document.createElement("span");
          nameSpan.className = "ws-struct-name";
          nameSpan.textContent = entry.label;
          const rightSpan = document.createElement("span");
          rightSpan.className = "ws-struct-tag";
          rightSpan.textContent = entry.meta;
          b.append(nameSpan, rightSpan);
          structListEl.append(b);
        }
      }
      structListEl.scrollTop = prevScroll;
    }
    const draft = history.draft;
    for (const btn of structListEl.querySelectorAll("[data-ws-target]")) {
      const id = btn.dataset.wsTarget;
      const isSelected = id === selectedTarget;
      btn.setAttribute("aria-selected", String(isSelected));
      btn.classList.toggle("is-selected", isSelected);
      const tag = btn.querySelector(".ws-struct-tag");
      if (tag && draft) {
        const list = id === "allPumps" ? pumps : [id];
        const info = describeStructureSelection(draft, list, levelForTarget);
        if (info.mode === "mixed") {
          tag.textContent = "Karışık";
        } else if (info.mode === "station") {
          tag.textContent = styles[draft.style];
        } else if (info.mode === "custom-style") {
          tag.textContent = `${styles[info.baseStyle]} • Özel`;
        } else if (info.mode === "custom-parts") {
          tag.textContent = `${styles[draft.style]} • ${info.customPartCount} parça`;
        } else {
          tag.textContent = `${styles[info.baseStyle]} • +${info.customPartCount} parça`;
        }
      }
    }
  }

  function renderPartRows(container, targetId, compact = false) {
    const repId = representativeId(targetId);
    const lv = levelForTarget(repId);
    const partDefs = compatiblePartsFor(repId, lv);
    const targets = targetIdsList(targetId);

    const buildSig = `${targetId}:${lv}:${compact ? "c" : "f"}:${partDefs.map((p) => p.key).join(",")}`;
    if (container.dataset.sig !== buildSig) {
      container.dataset.sig = buildSig;
      container.replaceChildren();
      for (const def of partDefs) {
        const row = document.createElement("div");
        row.className = compact ? "ws-part-row is-compact" : "ws-part-row";
        row.dataset.partKey = def.key;

        const lbl = document.createElement("span");
        lbl.className = "ws-part-label";
        lbl.textContent = def.label;

        const sel = document.createElement("select");
        sel.className = "ws-part-select";
        sel.setAttribute("aria-label", def.label);
        sel.dataset.wsPart = def.key;
        sel.append(new Option("Yapı stili", "auto"));
        for (const sid of styleIds) {
          sel.append(new Option(styles[sid], sid));
        }
        const mixedOpt = new Option("Karışık", "__mixed__");
        mixedOpt.hidden = true;
        mixedOpt.disabled = true;
        sel.append(mixedOpt);
        row.append(lbl, sel);
        container.append(row);
      }
    }

    // Update selected values without recreating selects (preserves focus & scroll).
    const draft = history.draft;
    for (const sel of container.querySelectorAll("select[data-ws-part]")) {
      const key = sel.dataset.wsPart;
      const values = targets.map((id) => draft.partOverrides?.[id]?.[key] || "auto");
      const allSame = values.every((v) => v === values[0]);
      const baseStyle = styleFor(draft, repId);
      const firstOpt = sel.options[0];
      if (firstOpt) {
        const wantText = `Varsayılan (${styles[baseStyle]})`;
        if (firstOpt.textContent !== wantText) firstOpt.textContent = wantText;
      }
      const nextVal = allSame ? values[0] : "__mixed__";
      if (sel.value !== nextVal) sel.value = nextVal;
      sel.classList.toggle("is-custom", !allSame || values[0] !== "auto");
    }
  }

  function pickRecommendedDecorSlot() {
    const unlockedSlots = DECOR_SLOT_IDS.filter((sid) => isDecorSlotUnlocked(state, sid));
    const emptySlot = unlockedSlots.find((sid) => !state.decorations?.[sid]);
    return emptySlot || unlockedSlots[0] || DECOR_SLOT_IDS[0];
  }

  function renderDecorSuggestions(styleId) {
    if (!decorListEl) return;
    const ids = STYLE_DECOR_SUGGESTIONS[styleId] || STYLE_DECOR_SUGGESTIONS.classic;
    const unlockedSlots = DECOR_SLOT_IDS.filter((sid) => isDecorSlotUnlocked(state, sid));
    const emptySlots = unlockedSlots.filter((sid) => !state.decorations?.[sid]);
    const placedCounts = {};
    for (const sid of unlockedSlots) {
      const placed = state.decorations?.[sid];
      if (placed) placedCounts[placed] = (placedCounts[placed] || 0) + 1;
    }
    if (decorHeadingEl) {
      const nextHeading = `${styles[styleId] || "Klasik"} için dekor önerileri`;
      if (decorHeadingEl.textContent !== nextHeading) decorHeadingEl.textContent = nextHeading;
    }
    if (decorSlotSummaryEl) {
      const nextSum =
        emptySlots.length > 0
          ? `${emptySlots.length} boş yuva hazır`
          : `${unlockedSlots.length} açık yuva dolu`;
      if (decorSlotSummaryEl.textContent !== nextSum) decorSlotSummaryEl.textContent = nextSum;
    }
    const sig =
      styleId +
      "|" +
      unlockedSlots.length +
      "|" +
      emptySlots.length +
      "|" +
      ids.map((id) => `${id}:${placedCounts[id] || 0}`).join(",");
    if (sig === lastDecorSig) return;
    lastDecorSig = sig;
    decorListEl.textContent = "";
    for (const decorId of ids) {
      const def = DECORATION_DEFS[decorId];
      if (!def) continue;
      const item = document.createElement("div");
      item.className = "ws-decor-item";
      const meta = document.createElement("div");
      meta.className = "ws-decor-meta";
      const title = document.createElement("strong");
      title.textContent = def.name;
      const sub = document.createElement("small");
      const count = placedCounts[decorId] || 0;
      const statusText =
        count > 0
          ? `Kurulu (${count})`
          : emptySlots.length > 0
            ? "Yerleştirmeye hazır"
            : "Açık yuva dolu";
      sub.textContent = `${formatTL(def.cost)} · +${def.starBonus.toFixed(2)}★ · ${statusText}`;
      meta.append(title, sub);
      const goBtn = document.createElement("button");
      goBtn.type = "button";
      goBtn.className = "ws-btn-secondary ws-decor-go";
      goBtn.dataset.wsDecorShop = decorId;
      goBtn.textContent = "Mağazada incele";
      item.append(meta, goBtn);
      decorListEl.append(item);
    }
  }

  function buildPresetPayloadFromDraft() {
    const draft = history.draft;
    const idState = history.identity;
    const unlocked = unlockedBrandColors();
    // Locked temporary brand preview is NEVER saved into a design slot.
    const safeBrand =
      idState?.brandColor && unlocked.includes(idState.brandColor)
        ? idState.brandColor
        : state.brandColor;
    return {
      style: draft.style,
      overrides: draft.overrides,
      partOverrides: draft.partOverrides,
      emblem: draft.emblem,
      curbTone: draft.curbTone,
      walkwayTone: draft.walkwayTone,
      brandColor: safeBrand,
      nightLightTone: idState?.nightLightTone === "cool" ? "cool" : "warm",
    };
  }

  function schedulePresetThumbnail(slot, preset, thumbBox, brandHex) {
    const selection = previewSelection(brandHex);
    const key = JSON.stringify([preset, selection]);
    const existingImg = thumbBox.querySelector("img");
    if (slotThumbKeys[slot] === key && existingImg) return;
    slotThumbKeys[slot] = key;
    const token = ++slotRenderTokens[slot];
    const applyThumb = () => {
      if (!openState || token !== slotRenderTokens[slot] || !thumbBox.isConnected) {
        return;
      }
      const src = renderPresetThumbnail(preset, state, brandHex, selection);
      if (!openState || token !== slotRenderTokens[slot] || !thumbBox.isConnected) {
        return;
      }
      if (!src) return;
      let img = thumbBox.querySelector("img");
      if (!img) {
        img = document.createElement("img");
        img.alt = "";
        img.decoding = "async";
        thumbBox.replaceChildren(img);
      }
      img.src = src;
      thumbBox.classList.add("has-img");
    };
    if (typeof requestAnimationFrame === "function") {
      requestAnimationFrame(applyThumb);
    } else {
      applyThumb();
    }
  }

  function syncPresetsUI() {
    if (!presetsListEl || !history.draft) return;
    const draft = history.draft;
    const unlocked = unlockedBrandColors();

    // Update preview banner
    if (presetPreviewBarEl) {
      const activePreview =
        previewPresetSlot !== null ? getPresetAtSlot(draft, previewPresetSlot) : null;
      if (activePreview) {
        presetPreviewBarEl.hidden = false;
        if (presetPreviewLabelEl) {
          presetPreviewLabelEl.textContent = `Önizleniyor: ${activePreview.name}`;
        }
      } else {
        presetPreviewBarEl.hidden = true;
      }
    }

    // Create 3 fixed slot card shells once (keeps fixed card geometry & scroll position)
    if (presetsListEl.children.length !== DESIGN_SLOT_COUNT) {
      presetsListEl.replaceChildren();
      for (let slot = 0; slot < DESIGN_SLOT_COUNT; slot++) {
        const card = document.createElement("article");
        card.className = "ws-preset-card";
        card.dataset.wsPresetSlot = String(slot);
        presetsListEl.append(card);
      }
    }

    for (let slot = 0; slot < DESIGN_SLOT_COUNT; slot++) {
      const card = presetsListEl.children[slot];
      const preset = getPresetAtSlot(draft, slot);
      const isRenaming = renamingSlot === slot && Boolean(preset);
      const isPreviewing = previewPresetSlot === slot && Boolean(preset);
      card.classList.toggle("is-empty", !preset);
      card.classList.toggle("is-previewing", isPreviewing);

      if (!preset) {
        slotThumbKeys[slot] = "";
        slotRenderTokens[slot]++;
        const emptyMode = card.dataset.wsCardMode === "empty";
        if (!emptyMode) {
          card.dataset.wsCardMode = "empty";
          card.replaceChildren();
          const top = document.createElement("div");
          top.className = "ws-preset-top";
          const thumb = document.createElement("div");
          thumb.className = "ws-preset-thumb is-empty-thumb";
          thumb.textContent = `Yuva ${slot + 1}`;
          const info = document.createElement("div");
          info.className = "ws-preset-info";
          const title = document.createElement("strong");
          title.textContent = `Boş tasarım yuvası ${slot + 1}`;
          const sub = document.createElement("small");
          sub.textContent = "Mevcut görünümü bağımsız kopya olarak sakla.";
          info.append(title, sub);
          top.append(thumb, info);

          const row = document.createElement("div");
          row.className = "ws-preset-save-row";
          const input = document.createElement("input");
          input.type = "text";
          input.className = "ws-text-input";
          input.maxLength = 24;
          input.autocomplete = "off";
          input.placeholder = PRESET_PLACEHOLDERS[slot] || `Tasarım ${slot + 1}`;
          input.dataset.wsPresetInput = String(slot);
          input.value = slotDraftNames[slot] || "";
          input.addEventListener("input", () => {
            slotDraftNames[slot] = input.value;
          });
          input.addEventListener("keydown", (ev) => {
            if (ev.key === "Enter") {
              ev.preventDefault();
              saveCurrentDraftToSlot(slot, input.value);
            }
          });
          const saveBtn = document.createElement("button");
          saveBtn.type = "button";
          saveBtn.className = "ws-btn-apply ws-preset-save-btn";
          saveBtn.dataset.wsPresetSave = String(slot);
          saveBtn.textContent = "Taslağı kaydet";
          row.append(input, saveBtn);
          card.append(top, row);
        }
        continue;
      }

      const brandId = preset.brandColor || history.identity?.brandColor || state.brandColor;
      const brandTheme = getBrandColorTheme(brandId);
      const brandLocked = Boolean(preset.brandColor && !unlocked.includes(preset.brandColor));
      const modeKey = isRenaming ? "rename" : "filled";

      if (card.dataset.wsCardMode !== modeKey) {
        card.dataset.wsCardMode = modeKey;
        card.replaceChildren();
        const top = document.createElement("div");
        top.className = "ws-preset-top";
        const thumb = document.createElement("div");
        thumb.className = "ws-preset-thumb";
        thumb.dataset.wsPresetThumb = String(slot);
        const info = document.createElement("div");
        info.className = "ws-preset-info";

        const head = document.createElement("div");
        head.className = "ws-preset-head";
        const nameEl = document.createElement("strong");
        nameEl.dataset.wsPresetName = String(slot);
        const slotTag = document.createElement("span");
        slotTag.className = "ws-slot-tag";
        slotTag.textContent = `#${slot + 1}`;
        head.append(nameEl, slotTag);

        const chips = document.createElement("div");
        chips.className = "ws-preset-chips";
        chips.dataset.wsPresetChips = String(slot);

        info.append(head, chips);
        top.append(thumb, info);
        card.append(top);

        if (isRenaming) {
          const renameRow = document.createElement("div");
          renameRow.className = "ws-preset-save-row";
          const rInput = document.createElement("input");
          rInput.type = "text";
          rInput.className = "ws-text-input";
          rInput.maxLength = 24;
          rInput.autocomplete = "off";
          rInput.value = preset.name;
          rInput.dataset.wsRenameInput = String(slot);
          rInput.addEventListener("keydown", (ev) => {
            if (ev.key === "Enter") {
              ev.preventDefault();
              commitPresetRename(slot, rInput.value);
            } else if (ev.key === "Escape") {
              ev.preventDefault();
              ev.stopPropagation();
              if (getPendingPresetRenameChange() !== null) {
                requestClose();
              } else {
                renamingSlot = null;
                syncUI();
              }
            }
          });
          const okBtn = document.createElement("button");
          okBtn.type = "button";
          okBtn.className = "ws-btn-apply";
          okBtn.dataset.wsPresetRenameOk = String(slot);
          okBtn.textContent = "Kaydet";
          const cancelBtn = document.createElement("button");
          cancelBtn.type = "button";
          cancelBtn.className = "ws-btn-secondary";
          cancelBtn.dataset.wsPresetRenameCancel = String(slot);
          cancelBtn.textContent = "İptal";
          renameRow.append(rInput, okBtn, cancelBtn);
          card.append(renameRow);
          setTimeout(() => rInput.focus?.(), 0);
        } else {
          const actions = document.createElement("div");
          actions.className = "ws-preset-actions";
          const defs = [
            { attr: "wsPresetPreview", label: "Önizle", cls: "ws-btn-secondary" },
            { attr: "wsPresetLoad", label: "Taslağa yükle", cls: "ws-btn-apply" },
            { attr: "wsPresetRename", label: "Adını değiştir", cls: "ws-btn-subtle" },
            { attr: "wsPresetOverwrite", label: "Üzerine yaz", cls: "ws-btn-subtle" },
            { attr: "wsPresetDelete", label: "Sil", cls: "ws-btn-danger-soft" },
          ];
          for (const d of defs) {
            const b = document.createElement("button");
            b.type = "button";
            b.className = d.cls;
            b.dataset[d.attr] = String(slot);
            b.textContent = d.label;
            actions.append(b);
          }
          card.append(actions);
        }
      }

      // Refresh filled card content without destroying DOM
      const nameEl = card.querySelector(`[data-ws-preset-name="${slot}"]`);
      if (nameEl && nameEl.textContent !== preset.name) {
        nameEl.textContent = preset.name;
      }
      const chipsEl = card.querySelector(`[data-ws-preset-chips="${slot}"]`);
      if (chipsEl) {
        const embLabel = EMBLEM_META[preset.emblem || "none"]?.label || "Amblemsiz";
        const toneLabel = preset.nightLightTone === "cool" ? "Soğuk ışık" : "Sıcak ışık";
        const chipSig = `${preset.style}|${brandId}|${brandLocked}|${embLabel}|${toneLabel}`;
        if (chipsEl.dataset.sig !== chipSig) {
          chipsEl.dataset.sig = chipSig;
          chipsEl.replaceChildren();
          const sChip = document.createElement("span");
          sChip.className = "ws-chip";
          sChip.textContent = styles[preset.style] || "Klasik";
          const cChip = document.createElement("span");
          cChip.className = "ws-chip";
          const dot = document.createElement("i");
          dot.className = "ws-chip-dot";
          dot.style.background = brandTheme.primaryHex;
          cChip.append(
            dot,
            document.createTextNode(
              brandLocked ? `${brandTheme.name} (Kilitli)` : brandTheme.name,
            ),
          );
          const eChip = document.createElement("span");
          eChip.className = "ws-chip";
          eChip.textContent = embLabel;
          chipsEl.append(sChip, cChip, eChip);
        }
      }
      const prevBtn = card.querySelector(`[data-ws-preset-preview="${slot}"]`);
      if (prevBtn) {
        prevBtn.setAttribute("aria-pressed", String(isPreviewing));
        prevBtn.textContent = isPreviewing ? "Önizlemeyi kapat" : "Önizle";
      }
      const thumbBox = card.querySelector(`[data-ws-preset-thumb="${slot}"]`);
      if (thumbBox) {
        schedulePresetThumbnail(slot, preset, thumbBox, brandTheme.primaryHex);
      }
    }
  }

  function saveCurrentDraftToSlot(slot, rawName) {
    const clean = String(rawName || "").trim().slice(0, 24) || `Tasarım ${slot + 1}`;
    const payload = buildPresetPayloadFromDraft();
    const hadLockedPreview = Boolean(previewLockedBrand);
    previewLockedBrand = null;
    slotDraftNames[slot] = "";
    pushEdit((d) => {
      const next = savePresetToSlot(d, slot, clean, payload);
      d.presets = next.presets;
    });
    if (hadLockedPreview) {
      setStatus(`"${clean}" kaydedildi (kilitli önizleme rengi dahil edilmedi).`);
    } else {
      setStatus(`"${clean}" Yuva ${slot + 1}'e kaydedildi. Kalıcı olması için Uygula'ya bas.`);
    }
  }

  function commitPresetRename(slot, rawName) {
    const clean = String(rawName || "").trim().slice(0, 24);
    if (!clean) {
      setStatus("Tasarım adı boş olamaz.", true);
      return;
    }
    renamingSlot = null;
    pushEdit((d) => {
      const next = renamePresetAtSlot(d, slot, clean);
      d.presets = next.presets;
    });
    setStatus(`Tasarım adı "${clean}" olarak güncellendi.`);
  }

  function syncUI() {
    const draft = history.draft;
    if (!openState || !draft) return;

    // Ensure selectedTarget is still active.
    const active = activeTargets();
    if (
      selectedTarget !== "allPumps" &&
      !active.includes(selectedTarget)
    ) {
      selectedTarget = active.includes("market") ? "market" : active[0] || "pump0";
    }
    if (selectedTarget === "allPumps" && activeNormalPumps().length <= 1) {
      selectedTarget = activeNormalPumps()[0] || active[0] || "pump0";
    }

    // Tabs
    for (const btn of root.querySelectorAll("[data-ws-tab]")) {
      btn.setAttribute("aria-selected", String(btn.dataset.wsTab === activeTab));
    }
    for (const pane of root.querySelectorAll("[data-ws-pane]")) {
      pane.hidden = pane.dataset.wsPane !== activeTab;
    }

    // Style cards (global station style)
    for (const card of root.querySelectorAll("[data-ws-style]")) {
      const sid = card.dataset.wsStyle;
      card.setAttribute("aria-pressed", String(draft.style === sid));
    }

    // Selected structure summary & detail — cleanly separates main style vs custom parts
    const targets = targetIdsList(selectedTarget);
    const selInfo = describeStructureSelection(draft, targets, levelForTarget);
    const badgeMap = {
      station: "İstasyon stili",
      "custom-style": "Özel mimari",
      "custom-parts": "Özel parça",
      "custom-both": "Özel tasarım",
      mixed: "Karışık tercihler",
    };
    const badgeText = badgeMap[selInfo.mode];
    const mainStyleLine =
      selInfo.baseStyle === null
        ? "Ana stil: Karışık"
        : selInfo.allFollowStationStyle
          ? `Ana stil: ${styles[selInfo.baseStyle]} (İstasyondan)`
          : `Ana stil: ${styles[selInfo.baseStyle]} (Özel)`;
    const partsLine =
      selInfo.customPartCount > 0
        ? `Özel parçalar: ${selInfo.customPartCount}`
        : "Özel parça yok";
    const summaryText = `${mainStyleLine} · ${partsLine}`;
    const titleText = subtitleForTarget(selectedTarget);

    for (const el of root.querySelectorAll(
      '[data-ws-role="selected-title"], [data-ws-role="detail-title"]',
    )) {
      if (el.textContent !== titleText) el.textContent = titleText;
    }
    for (const el of root.querySelectorAll(
      '[data-ws-role="selected-badge"], [data-ws-role="detail-badge"]',
    )) {
      if (el.textContent !== badgeText) el.textContent = badgeText;
      el.dataset.wsState = selInfo.mode;
      el.classList.toggle("is-custom", selInfo.mode !== "station");
    }
    for (const el of root.querySelectorAll(
      '[data-ws-role="selected-summary"], [data-ws-role="detail-summary"]',
    )) {
      if (el.textContent !== summaryText) el.textContent = summaryText;
    }

    // Inherit main style button (preserves custom parts) + per-structure style buttons
    const inheritBtn = $('[data-ws="use-station-style"]');
    if (inheritBtn) {
      inheritBtn.textContent = `Ana stili istasyondan al (${styles[draft.style]})`;
      inheritBtn.setAttribute("aria-pressed", String(selInfo.allFollowStationStyle));
    }
    for (const btn of root.querySelectorAll("[data-ws-struct-style]")) {
      const sid = btn.dataset.wsStructStyle;
      btn.setAttribute("aria-pressed", String(selInfo.sharedOverrideStyle === sid));
    }

    ensureStructureList();
    renderPartRows(quickPartsEl, selectedTarget, true);
    renderPartRows(partsListEl, selectedTarget, false);

    // Identity tab sync (preserves text input focus & cursor while typing)
    const idState = history.identity;
    if (idState) {
      if (nameInputEl && document.activeElement !== nameInputEl) {
        const wantName = liveNamePreview ?? idState.stationName;
        if (nameInputEl.value !== wantName) nameInputEl.value = wantName;
      }
      const unlocked = unlockedBrandColors();
      if (previewLockedBrand && unlocked.includes(previewLockedBrand)) {
        previewLockedBrand = null;
      }
      const displayedBrand = previewLockedBrand || idState.brandColor;
      for (const card of root.querySelectorAll("[data-ws-brand]")) {
        const cid = card.dataset.wsBrand;
        const isUnlocked = unlocked.includes(cid);
        const isSelected = displayedBrand === cid;
        const isPreviewLocked = previewLockedBrand === cid && !isUnlocked;
        card.setAttribute("aria-pressed", String(isSelected));
        card.classList.toggle("is-locked", !isUnlocked);
        card.classList.toggle("is-previewing", isPreviewLocked);
        const stEl = card.querySelector(`[data-ws-brand-status="${cid}"]`);
        if (stEl) {
          const cost = BRAND_COLOR_THEMES[cid]?.cost || 0;
          const nextText = isPreviewLocked
            ? "Önizleme (Kilitli)"
            : idState.brandColor === cid
              ? "Aktif"
              : isUnlocked
                ? "Açık"
                : `Kilitli · ${formatTL(cost)}`;
          if (stEl.textContent !== nextText) stEl.textContent = nextText;
        }
      }
      if (lockedBrandBannerEl) {
        if (previewLockedBrand) {
          const theme = getBrandColorTheme(previewLockedBrand);
          lockedBrandBannerEl.hidden = false;
          if (lockedBrandMsgEl) {
            lockedBrandMsgEl.textContent = `${theme.name} kilitli (${formatTL(theme.cost)}). Yalnızca geçici önizleniyor; ücretsiz uygulanamaz.`;
          }
          if (buyBrandBtnEl) {
            buyBrandBtnEl.textContent = `${formatTL(theme.cost)} ile aç`;
          }
        } else {
          lockedBrandBannerEl.hidden = true;
        }
      }
      const activeEmblem = draft.emblem || "none";
      for (const card of root.querySelectorAll("[data-ws-emblem]")) {
        card.setAttribute("aria-pressed", String(card.dataset.wsEmblem === activeEmblem));
      }
      for (const btn of root.querySelectorAll("[data-ws-light-tone]")) {
        btn.setAttribute(
          "aria-pressed",
          String(btn.dataset.wsLightTone === idState.nightLightTone),
        );
      }
    }

    // Environment tab sync (curbTone, walkwayTone & style-matched decoration suggestions)
    const activeCurb = draft.curbTone || "standard";
    const activeWalkway = draft.walkwayTone || "standard";
    for (const btn of root.querySelectorAll("[data-ws-curb-tone]")) {
      btn.setAttribute("aria-pressed", String(btn.dataset.wsCurbTone === activeCurb));
    }
    for (const btn of root.querySelectorAll("[data-ws-walkway-tone]")) {
      btn.setAttribute("aria-pressed", String(btn.dataset.wsWalkwayTone === activeWalkway));
    }
    renderDecorSuggestions(draft.style);
    syncPresetsUI();
    renderStyleThumbnails();

    // Undo / Redo / Reset / Compare / View mode buttons
    $('[data-ws="undo"]').disabled = !history.canUndo;
    $('[data-ws="redo"]').disabled = !history.canRedo;
    const resetStructBtn = $('[data-ws="reset-structure"]');
    if (resetStructBtn) {
      resetStructBtn.disabled = !selInfo.hasAnyCustomization;
      resetStructBtn.textContent =
        selectedTarget === "allPumps"
          ? "Tüm pompaları tamamen sıfırla"
          : "Bu yapıyı tamamen sıfırla";
    }
    compareBtn.setAttribute("aria-pressed", String(history.compareBefore));
    compareBtn.textContent = history.compareBefore ? "Önce (Kayıtlı)" : "Sonra (Taslak)";
    viewModeBtn.setAttribute("aria-pressed", String(overviewMode));
    viewModeBtn.textContent = overviewMode ? "Yapıya odaklan" : "Tüm istasyon";

    panel.classList.toggle("is-collapsed", collapsed);
    collapseBtn.setAttribute("aria-expanded", String(!collapsed));
    collapseBtn.textContent = collapsed ? "▴" : "▾";
  }

  function open(initialTarget) {
    const active = activeTargets();
    if (!active.length || state.editing3d || !state.started) return false;
    history.reset(state.architecture, {
      stationName: state.stationName,
      brandColor: state.brandColor,
      nightLightTone: state.settings.nightLightTone,
    });
    const hasTarget = active.includes(initialTarget);
    activeTab = hasTarget ? "structures" : "styles";
    overviewMode = false;
    collapsed = false;
    lastStructSig = "";
    lastDecorSig = "";
    previewLockedBrand = null;
    liveNamePreview = null;
    renamingSlot = null;
    clearPresetPreview();
    slotThumbKeys.fill("");
    slotDraftNames.fill("");
    hideConfirm();
    setStatus("");
    selectedTarget =
      hasTarget
        ? initialTarget
        : active.includes("market")
          ? "market"
          : active[0];
    openState = true;
    applying = false;
    root.hidden = false;
    nav.enter();
    onOpen?.();
    renderStyleThumbnails();
    syncUI();
    if (hasTarget) {
      structListEl.querySelector(".is-selected")?.scrollIntoView({ block: "nearest" });
    }
    onFocusChange?.({ target: selectedTarget, overview: overviewMode });
    return true;
  }

  function closeNow(opts = {}) {
    if (!openState) return;
    openState = false;
    applying = false;
    previewLockedBrand = null;
    liveNamePreview = null;
    renamingSlot = null;
    clearPresetPreview();
    for (let i = 0; i < DESIGN_SLOT_COUNT; i++) slotRenderTokens[i]++;
    history.clear();
    hideConfirm({ restoreFocus: false });
    setStatus("");
    root.hidden = true;
    nav.exit(opts);
    onClose?.();
  }

  function requestClose(afterClose) {
    if (!openState) return;
    if (isConfirmOpen()) {
      hideConfirm({ restoreFocus: true });
      return;
    }
    flushPendingTextEdits();
    if (!isDirty()) {
      closeNow();
      afterClose?.();
      return;
    }
    showUnsavedConfirm(afterClose);
  }

  function applyDraft() {
    if (!history.draft || applying || isConfirmOpen()) return false;
    flushPendingTextEdits();
    applying = true;
    const architecture = normalizeArchitecture(history.draft);
    const unlocked = unlockedBrandColors();
    const idDraft = history.identity;
    const nextName =
      normalizeStationName(idDraft?.stationName) ?? state.stationName;
    const nextBrand =
      idDraft?.brandColor && unlocked.includes(idDraft.brandColor)
        ? idDraft.brandColor
        : state.brandColor;
    const nextTone =
      idDraft?.nightLightTone === "cool" ? "cool" : "warm";
    // Locked preview color is NEVER persisted for free!
    previewLockedBrand = null;
    renamingSlot = null;
    clearPresetPreview();
    const baseSave = extractSaveData(state);
    let saved = false;
    try {
      saved = saveGameAtomic({
        ...baseSave,
        stationName: nextName,
        brandColor: nextBrand,
        settings: {
          ...baseSave.settings,
          nightLightTone: nextTone,
        },
        architecture,
      });
    } catch {
      /* Storage disabled or quota exceeded; keep draft open and persistent state intact. */
    }
    if (!saved) {
      applying = false;
      setStatus("Kaydedilemedi. Alan açıp tekrar dene.", true);
      return false;
    }
    const nameChanged = state.stationName !== nextName;
    const brandChanged = state.brandColor !== nextBrand;
    const toneChanged = state.settings.nightLightTone !== nextTone;
    state.architecture = architecture;
    state.stationName = nextName;
    state.brandColor = nextBrand;
    state.settings.nightLightTone = nextTone;
    closeNow();
    if (nameChanged) bus.emit("station:nameChanged", nextName);
    if (brandChanged) bus.emit("station:brandColorChanged", { brandColor: nextBrand });
    if (toneChanged) bus.emit("settings:changed");
    bus.emit("state:changed");
    return true;
  }

  function selectTarget(targetId, opts = {}) {
    if (isConfirmOpen()) return;
    const active = activeTargets();
    if (targetId !== "allPumps" && !active.includes(targetId)) return;
    selectedTarget = targetId;
    if (opts.focus) overviewMode = false;
    syncUI();
    if (opts.fromScene && activeTab === "structures") {
      const row = structListEl.querySelector(`[data-ws-target="${targetId}"]`);
      row?.scrollIntoView?.({ block: "nearest" });
    }
    onFocusChange?.({ target: selectedTarget, overview: overviewMode });
  }

  root.addEventListener("change", (e) => {
    if (isConfirmOpen() && !confirmEl.contains(e.target)) return;
    const sel = e.target.closest("select[data-ws-part]");
    if (!sel || !history.draft) return;
    const partKey = sel.dataset.wsPart;
    const val = sel.value;
    if (val === "__mixed__") return;
    const targets = targetIdsList(selectedTarget);
    pushEdit((d) => {
      for (const id of targets) {
        if (val === "auto") {
          if (d.partOverrides?.[id]) {
            delete d.partOverrides[id][partKey];
            if (Object.keys(d.partOverrides[id]).length === 0) {
              delete d.partOverrides[id];
            }
          }
        } else {
          if (!d.partOverrides) d.partOverrides = {};
          if (!d.partOverrides[id]) d.partOverrides[id] = {};
          d.partOverrides[id][partKey] = val;
        }
      }
      if (d.partOverrides && Object.keys(d.partOverrides).length === 0) {
        delete d.partOverrides;
      }
    });
  });

  root.addEventListener("click", (e) => {
    if (isConfirmOpen() && !confirmEl.contains(e.target)) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    const btn = e.target.closest("button, [data-ws]");
    if (!btn || !openState) return;

    if (btn.dataset.wsTab) {
      flushPendingTextEdits();
      if (btn.dataset.wsTab !== "identity" && previewLockedBrand) {
        previewLockedBrand = null;
      }
      if (btn.dataset.wsTab !== "presets") {
        renamingSlot = null;
        clearPresetPreview();
      }
      activeTab = btn.dataset.wsTab;
      if (collapsed) collapsed = false;
      syncUI();
      return;
    }

    if (btn.dataset.wsBrand) {
      const cid = btn.dataset.wsBrand;
      const unlocked = unlockedBrandColors();
      if (unlocked.includes(cid)) {
        previewLockedBrand = null;
        pushSessionEdit((_d, id) => {
          id.brandColor = cid;
        });
      } else {
        previewLockedBrand = cid;
        setStatus("");
        syncUI();
      }
      return;
    }

    if (btn.dataset.wsEmblem) {
      const eid = btn.dataset.wsEmblem;
      pushEdit((d) => {
        if (eid === "none") delete d.emblem;
        else d.emblem = eid;
      });
      return;
    }

    if (btn.dataset.wsLightTone) {
      const tone = btn.dataset.wsLightTone === "cool" ? "cool" : "warm";
      pushSessionEdit((_d, id) => {
        id.nightLightTone = tone;
      });
      return;
    }

    if (btn.dataset.wsCurbTone) {
      const tone = btn.dataset.wsCurbTone;
      pushEdit((d) => {
        if (tone === "standard") delete d.curbTone;
        else d.curbTone = tone;
      });
      return;
    }

    if (btn.dataset.wsWalkwayTone) {
      const tone = btn.dataset.wsWalkwayTone;
      pushEdit((d) => {
        if (tone === "standard") delete d.walkwayTone;
        else d.walkwayTone = tone;
      });
      return;
    }

    if (btn.dataset.wsDecorShop) {
      flushPendingTextEdits();
      const slotId = pickRecommendedDecorSlot();
      const goDecorShop = () => {
        bus.emit("scene:focusUpgrade", {
          tab: "facilities",
          openDecorSlot: slotId,
        });
      };
      if (!isDirty()) {
        closeNow();
        goDecorShop();
        return;
      }
      showConfirm(
        "Dekorasyon mağazasına geçmeden önce tasarım taslağınla ne yapmak istersin?",
        [
          {
            id: "apply-decor",
            label: "Uygula ve geç",
            className: "ws-btn-apply",
            onClick: () => {
              if (applyDraft()) goDecorShop();
            },
          },
          {
            id: "discard-decor",
            label: "Vazgeç ve geç",
            className: "ws-btn-danger",
            onClick: () => {
              closeNow();
              goDecorShop();
            },
          },
          {
            id: "cancel-decor",
            label: "Düzenlemeye dön",
            className: "ws-btn-secondary",
            onClick: () => {},
          },
        ],
        "Kaydedilmemiş değişiklikler",
      );
      return;
    }

    if (btn.dataset.wsStyle) {
      const nextStyle = btn.dataset.wsStyle;
      pushEdit((d) => {
        d.style = nextStyle;
      });
      return;
    }

    if (btn.dataset.wsTarget) {
      selectTarget(btn.dataset.wsTarget, { focus: true });
      return;
    }

    if (btn.dataset.wsStructStyle) {
      const nextStyle = btn.dataset.wsStructStyle;
      const targets = targetIdsList(selectedTarget);
      pushEdit((d) => {
        for (const id of targets) d.overrides[id] = nextStyle;
      });
      return;
    }

    if (btn.dataset.wsPresetSave !== undefined) {
      const slot = Number(btn.dataset.wsPresetSave);
      const input = presetsListEl?.querySelector(`[data-ws-preset-input="${slot}"]`);
      saveCurrentDraftToSlot(slot, input?.value ?? slotDraftNames[slot]);
      return;
    }

    if (btn.dataset.wsPresetPreview !== undefined) {
      const slot = Number(btn.dataset.wsPresetPreview);
      if (previewPresetSlot === slot) {
        clearPresetPreview();
      } else {
        previewPresetSlot = slot;
        previewPresetCache = null;
      }
      syncUI();
      return;
    }

    if (btn.dataset.wsPresetLoad !== undefined) {
      const slot = Number(btn.dataset.wsPresetLoad);
      const preset = getPresetAtSlot(history.draft, slot);
      if (!preset) return;
      const targets = activeTargets();
      const unlocked = unlockedBrandColors();
      let skippedLockedBrand = null;
      previewLockedBrand = null;
      renamingSlot = null;
      clearPresetPreview();
      pushSessionEdit((d, id) => {
        const applied = applyPresetToDesign(d, preset, targets);
        d.style = applied.style;
        d.overrides = applied.overrides;
        if (applied.partOverrides) d.partOverrides = applied.partOverrides;
        else delete d.partOverrides;
        if (applied.emblem) d.emblem = applied.emblem;
        else delete d.emblem;
        if (applied.curbTone) d.curbTone = applied.curbTone;
        else delete d.curbTone;
        if (applied.walkwayTone) d.walkwayTone = applied.walkwayTone;
        else delete d.walkwayTone;
        if (preset.nightLightTone) {
          id.nightLightTone = preset.nightLightTone;
        }
        if (preset.brandColor) {
          if (unlocked.includes(preset.brandColor)) {
            id.brandColor = preset.brandColor;
          } else {
            skippedLockedBrand = preset.brandColor;
          }
        }
      });
      if (skippedLockedBrand) {
        const theme = getBrandColorTheme(skippedLockedBrand);
        setStatus(
          `"${preset.name}" yüklendi. Kilitli marka rengi (${theme.name}) atlandı; mevcut rengin korundu.`,
        );
      } else {
        setStatus(`"${preset.name}" taslağa yüklendi.`);
      }
      return;
    }

    if (btn.dataset.wsPresetRename !== undefined) {
      renamingSlot = Number(btn.dataset.wsPresetRename);
      syncUI();
      return;
    }

    if (btn.dataset.wsPresetRenameOk !== undefined) {
      const slot = Number(btn.dataset.wsPresetRenameOk);
      const input = presetsListEl?.querySelector(`[data-ws-rename-input="${slot}"]`);
      commitPresetRename(slot, input?.value ?? "");
      return;
    }

    if (btn.dataset.wsPresetRenameCancel !== undefined) {
      renamingSlot = null;
      syncUI();
      return;
    }

    if (btn.dataset.wsPresetOverwrite !== undefined) {
      const slot = Number(btn.dataset.wsPresetOverwrite);
      const preset = getPresetAtSlot(history.draft, slot);
      if (!preset) return;
      showConfirm(
        `"${preset.name}" tasarımının üzerine mevcut taslak yazılacak. Eski içerik geri alma geçmişinde saklanır.`,
        [
          {
            id: "confirm-overwrite",
            label: "Üzerine yaz",
            className: "ws-btn-apply",
            onClick: () => {
              const payload = buildPresetPayloadFromDraft();
              const hadLocked = Boolean(previewLockedBrand);
              previewLockedBrand = null;
              pushEdit((d) => {
                const next = savePresetToSlot(d, slot, preset.name, payload);
                d.presets = next.presets;
              });
              setStatus(
                hadLocked
                  ? `"${preset.name}" güncellendi (kilitli önizleme rengi dahil edilmedi).`
                  : `"${preset.name}" mevcut taslakla güncellendi.`,
              );
            },
          },
          {
            id: "cancel-overwrite",
            label: "Vazgeç",
            className: "ws-btn-secondary",
            onClick: () => {},
          },
        ],
        "Tasarımın üzerine yaz",
      );
      return;
    }

    if (btn.dataset.wsPresetDelete !== undefined) {
      const slot = Number(btn.dataset.wsPresetDelete);
      const preset = getPresetAtSlot(history.draft, slot);
      if (!preset) return;
      showConfirm(
        `"${preset.name}" tasarımı Yuva ${slot + 1}'den silinecek. Diğer tasarım yuvaları yerinde kalır.`,
        [
          {
            id: "confirm-delete",
            label: "Tasarımı sil",
            className: "ws-btn-danger",
            onClick: () => {
              if (renamingSlot === slot) renamingSlot = null;
              pushEdit((d) => {
                const next = deletePresetAtSlot(d, slot);
                d.presets = next.presets;
              });
              setStatus(`"${preset.name}" silindi.`);
            },
          },
          {
            id: "cancel-delete",
            label: "Vazgeç",
            className: "ws-btn-secondary",
            onClick: () => {},
          },
        ],
        "Tasarımı sil",
      );
      return;
    }

    switch (btn.dataset.ws) {
      case "stop-preset-preview":
        clearPresetPreview();
        syncUI();
        return;
      case "commit-name":
        commitStationNameInput();
        return;
      case "cancel-preview-brand":
        previewLockedBrand = null;
        setStatus("");
        syncUI();
        return;
      case "buy-preview-brand": {
        if (!previewLockedBrand || applying) return;
        const cid = previewLockedBrand;
        const theme = getBrandColorTheme(cid);
        const prevCash = state.cash;
        const prevExpenseTotal = state.dailyTracker
          ? state.dailyTracker.expenseTotal
          : undefined;
        const prevBrandColor = state.brandColor;
        const prevUnlocked = Array.isArray(state.unlockedBrandColors)
          ? [...state.unlockedBrandColors]
          : undefined;
        const res = selectOrBuyBrandColor(state, cid);
        if (!res.ok) {
          setStatus(`${theme.name} için ${formatTL(theme.cost)} gerekiyor.`, true);
          return;
        }
        let saved = false;
        try {
          saved = saveGameAtomic(extractSaveData(state));
        } catch {
          saved = false;
        }
        if (!saved) {
          state.cash = prevCash;
          if (state.dailyTracker && prevExpenseTotal !== undefined) {
            state.dailyTracker.expenseTotal = prevExpenseTotal;
          }
          state.brandColor = prevBrandColor;
          if (prevUnlocked) state.unlockedBrandColors = prevUnlocked;
          else delete state.unlockedBrandColors;
          setStatus(
            "Kaydedilemedi. Renk satın alınmadı; alan açıp tekrar dene.",
            true,
          );
          syncUI();
          return;
        }
        previewLockedBrand = null;
        history.syncCommittedBrandColor(cid);
        bus.emit("station:brandColorChanged", { brandColor: cid });
        bus.emit("state:changed");
        setStatus(`${theme.name} açıldı ve uygulandı.`);
        syncUI();
        return;
      }
      case "open-brand-settings": {
        flushPendingTextEdits();
        const goSettings = () => {
          bus.emit("scene:focusUpgrade", { tab: "settings" });
        };
        if (!isDirty()) {
          closeNow();
          goSettings();
          return;
        }
        showConfirm(
          "Ayarlar ekranına geçmeden önce tasarım taslağınla ne yapmak istersin?",
          [
            {
              id: "apply-settings",
              label: "Uygula ve geç",
              className: "ws-btn-apply",
              onClick: () => {
                if (applyDraft()) goSettings();
              },
            },
            {
              id: "discard-settings",
              label: "Vazgeç ve geç",
              className: "ws-btn-danger",
              onClick: () => {
                closeNow();
                goSettings();
              },
            },
            {
              id: "cancel-settings",
              label: "Düzenlemeye dön",
              className: "ws-btn-secondary",
              onClick: () => {},
            },
          ],
          "Kaydedilmemiş değişiklikler",
        );
        return;
      }
      case "toggle-collapse":
        collapsed = !collapsed;
        syncUI();
        onFocusChange?.({ target: selectedTarget, overview: overviewMode, refitOnly: true });
        return;
      case "open-structures":
        activeTab = "structures";
        collapsed = false;
        syncUI();
        return;
      case "use-station-style": {
        const targets = targetIdsList(selectedTarget);
        pushEdit((d) => {
          for (const id of targets) delete d.overrides[id];
        });
        return;
      }
      case "apply-all": {
        const draft = history.draft;
        const targets = activeTargets();
        const affected = countCustomStructures(draft, targets);
        if (affected === 0) {
          setStatus(`Tüm aktif yapılar zaten ${styles[draft.style]} stilini kullanıyor.`);
          return;
        }
        showConfirm(
          `Aktif ${affected} yapının özel seçimi kaldırılıp tümüne ${styles[draft.style]} uygulanacak. Gizli veya henüz alınmamış yapı tercihleri korunur.`,
          [
            {
              id: "confirm-all",
              label: "Tümüne uygula",
              className: "ws-btn-apply",
              onClick: () => {
                pushEdit((d) => {
                  const res = applyStyleToTargets(d, d.style, targets);
                  d.style = res.style;
                  d.overrides = res.overrides;
                  if (res.partOverrides) d.partOverrides = res.partOverrides;
                  else delete d.partOverrides;
                });
              },
            },
            {
              id: "cancel-all",
              label: "Vazgeç",
              className: "ws-btn-secondary",
              onClick: () => {},
            },
          ],
          "Aktif yapılara uygula",
        );
        return;
      }
      case "reset-structure": {
        const targets = targetIdsList(selectedTarget);
        pushEdit((d) => {
          const res = resetStructureArchitecture(d, targets);
          d.overrides = res.overrides;
          if (res.partOverrides) d.partOverrides = res.partOverrides;
          else delete d.partOverrides;
        });
        return;
      }
      case "reset-all": {
        const draft = history.draft;
        const targets = activeTargets();
        const affected = countCustomStructures(draft, targets);
        if (draft.style === "classic" && affected === 0) {
          setStatus("Aktif istasyon mimarisi zaten Klasik varsayılanında.");
          return;
        }
        const applyReset = () => {
          pushEdit((d) => {
            const res = resetAllArchitecture(d, targets);
            d.style = res.style;
            d.overrides = res.overrides;
            if (res.partOverrides) d.partOverrides = res.partOverrides;
            else delete d.partOverrides;
          });
        };
        if (affected > 0) {
          showConfirm(
            `İstasyon genel stili Klasik yapılacak ve aktif ${affected} yapının özel seçimi sıfırlanacak. Geri al ile geri dönebilirsin.`,
            [
              {
                id: "confirm-reset-all",
                label: "Klasik'e sıfırla",
                className: "ws-btn-danger",
                onClick: applyReset,
              },
              {
                id: "cancel-reset-all",
                label: "Vazgeç",
                className: "ws-btn-secondary",
                onClick: () => {},
              },
            ],
            "Mimariyi Klasik'e sıfırla",
          );
        } else {
          applyReset();
        }
        return;
      }
      case "undo": {
        clearPresetPreview();
        renamingSlot = null;
        if (!history.undo()) return;
        hideConfirm();
        setStatus("");
        syncUI();
        return;
      }
      case "redo": {
        clearPresetPreview();
        renamingSlot = null;
        if (!history.redo()) return;
        hideConfirm();
        setStatus("");
        syncUI();
        return;
      }
      case "compare":
        clearPresetPreview();
        history.toggleCompare();
        syncUI();
        return;
      case "view-mode":
        overviewMode = !overviewMode;
        syncUI();
        onFocusChange?.({ target: selectedTarget, overview: overviewMode });
        return;
      case "light": {
        const label = onLightCycle?.();
        if (label) lightBtn.textContent = label;
        return;
      }
      case "left":
      case "right":
      case "up":
      case "down":
      case "in":
      case "out":
        onCameraAction?.(btn.dataset.ws);
        return;
      case "apply":
        applyDraft();
        return;
      case "close":
        requestClose();
        return;
      case "to-layout":
        requestClose(() => onRequestLayoutMode?.());
        return;
    }
  });

  // Expose layout geometry insets relative to the 3D canvas rect so camera framing
  // centers the building in the exact open canvas area (clear of panel & stage bar).
  function getInsets(canvasRect) {
    if (!openState || root.hidden || !canvasRect) {
      return { top: 0, right: 0, bottom: 0, left: 0 };
    }
    const pRect = panel.getBoundingClientRect();
    const sRect = stageBar.getBoundingClientRect();
    const cw = Math.max(1, canvasRect.width);
    const ch = Math.max(1, canvasRect.height);
    const isSidePanel =
      (window.innerWidth >= 900 && window.innerHeight >= 520) ||
      (window.innerHeight <= 450 && !collapsed);
    if (isSidePanel) {
      return {
        top: Math.max(10, Math.min(ch * 0.35, sRect.bottom - canvasRect.top + 8)),
        right: Math.max(10, Math.min(cw * 0.65, canvasRect.right - pRect.left + 10)),
        bottom: 14,
        left: 14,
      };
    }
    return {
      top: Math.max(10, Math.min(ch * 0.35, sRect.bottom - canvasRect.top + 8)),
      right: 12,
      bottom: Math.max(10, Math.min(ch * 0.62, canvasRect.bottom - pRect.top + 8)),
      left: 12,
    };
  }

  function setLightLabel(label) {
    if (lightBtn) lightBtn.textContent = label;
  }

  return {
    root,
    panel,
    open,
    closeNow,
    requestClose,
    selectTarget,
    getInsets,
    setLightLabel,
    get isOpen() {
      return openState;
    },
    get isConfirmOpen() {
      return isConfirmOpen();
    },
    get selectedTarget() {
      return selectedTarget;
    },
    get overview() {
      return overviewMode;
    },
    get compareBefore() {
      return history.compareBefore;
    },
    get architecture() {
      return getActiveArchitectureObject();
    },
    get identity() {
      return getActiveIdentityObject();
    },
  };
}
