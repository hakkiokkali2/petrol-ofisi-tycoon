import {
  STYLE_META,
  EMBLEM_META,
  SURFACE_TONE_META,
  styleIds,
  surfaceToneIds,
  styles,
} from "../../core/architecture";
import { BRAND_COLOR_IDS, BRAND_COLOR_THEMES } from "../../core/config";
import { items } from "./layout";
import { computePumpTier } from "./models/pump.js";

export const EMBLEM_SVGS = {
  none: `<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="10" fill="none" stroke="currentColor" stroke-width="2.2" opacity="0.55"/><line x1="9" y1="23" x2="23" y2="9" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" opacity="0.75"/></svg>`,
  drop: `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 4 C21.8 11.4 24.5 16.5 24.5 20.4 A8.5 8.5 0 1 1 7.5 20.4 C7.5 16.5 10.2 11.4 16 4 Z" fill="currentColor"/><path d="M13.5 17.5 C12.4 20.2 13.8 23.2 16.4 23.6" fill="none" stroke="#f5c76e" stroke-width="2.2" stroke-linecap="round"/></svg>`,
  road: `<svg viewBox="0 0 32 32" aria-hidden="true"><polygon points="12.5,5 19.5,5 27,27 5,27" fill="currentColor"/><rect x="15.1" y="7.5" width="1.8" height="4.2" fill="#f5c76e"/><rect x="14.9" y="14" width="2.2" height="5" fill="#f5c76e"/><rect x="14.6" y="21.2" width="2.8" height="4.3" fill="#f5c76e"/></svg>`,
  mountain: `<svg viewBox="0 0 32 32" aria-hidden="true"><polygon points="4,24.5 13.8,6.5 19.5,17.5 22.3,12 28,24.5" fill="currentColor"/><polygon points="13.8,6.5 16.6,13.2 14,11.9 11.4,13.2" fill="#f5c76e"/><rect x="4" y="25.6" width="24" height="2" rx="1" fill="#f5c76e"/></svg>`,
};

export const PRESET_PLACEHOLDERS = [
  "Gece Neon",
  "Ege Yazlık",
  "Klasik Kırmızı",
];

export const TARGET_LABELS = {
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

export function buildWorkshopHtml() {
  return `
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
}

export function levelForWorkshopTarget(state, id) {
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

export function labelForWorkshopTarget(id) {
  if (TARGET_LABELS[id]) return TARGET_LABELS[id];
  if (id.startsWith("pump")) return "Pompa " + (Number(id.slice(4)) + 1);
  return items[id]?.[0] || id;
}

export function subtitleForWorkshopTarget(state, id, normalPumpCount) {
  if (id === "allPumps") {
    return `Tüm Pompalar • ${normalPumpCount} ada`;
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
    return `Yakıt Deposu • Seviye ${levelForWorkshopTarget(state, id)}`;
  }
  return `${labelForWorkshopTarget(id)} • Seviye ${levelForWorkshopTarget(state, id)}`;
}
