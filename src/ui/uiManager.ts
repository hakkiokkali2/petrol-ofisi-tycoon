import {
  tireTasks,
  tireQuote,
  vipTasks,
  vipSeconds,
} from '../core/serviceOrders';
import {
  getFacilityServiceSpeedMultiplier,
  buyWestParcel,
  westParcelCost,
} from "../core/economy";
import {
  iconSvg,
} from '../assets/svgIcons';
import {
  normalizeStationName,
} from '../core/architecture';
import {
  checkPurchaseEligibility,
  findPendingFreePlacements,
  resolveBuyPlacementRequest,
  type PurchaseCategory,
} from '../game/three/buyPlacement';
import {
  VehicleGallery,
} from './vehicleGallery';
import {
  soundEngine,
} from '../core/audio';
import {
  ACHIEVEMENTS,
  AD_BUDGET_TIERS,
  BRAND_COLOR_IDS,
  BRAND_COLOR_THEMES,
  CAMPAIGN_LIST,
  DECORATION_DEFS,
  DECORATION_IDS,
  DECOR_SLOT_DEFS,
  DECOR_SLOT_IDS,
  DYNAMIC_EVENTS,
  FACILITY_ID_LIST,
  FACILITY_UPGRADES,
  FLAG_STYLES,
  FUEL_MARKET_TIERS,
  FUEL_TYPES,
  FUEL_TYPE_LIST,
  HOSPITALITY_FACILITY_IDS,
  INVESTMENT_UPGRADES,
  LOYALTY_TIERS,
  OFFICE_MAX_LEVEL,
  REAR_FACILITY_IDS,
  SHIFT_MODES,
  STAFF_ID_LIST,
  STAFF_MAX_LEVEL,
  STAFF_ROLE_META,
  STAFF_TRAINING_MAX_LEVEL,
  STAFF_UPGRADES,
  STATION_UPGRADES,
  SUPPLY_IDS,
  VEHICLE_CATALOG_IDS,
  getBrandColorTheme,
  getFacilitySubUpgradesFor,
} from '../core/config';
import {
  acceptContract,
  buildStatsExportCsv,
  buildStatsExportJson,
  buildStatsSummaryText,
  buyEastWing,
  buyFacilitySubUpgrade,
  buyFacilityUpgrade,
  buyHospitalityUpgrade,
  buyInvestmentUpgrade,
  buyOfficeUpgrade,
  buyOrPlaceDecoration,
  buyRearFacilityUpgrade,
  buyRearLand,
  buyStaffUpgrade,
  buyStationUpgrade,
  canBuyEastWing,
  canBuyHospitalityUpgrade,
  canBuyInvestment,
  canBuyOfficeUpgrade,
  canBuyRearFacilityUpgrade,
  canBuyRearLand,
  canExpandStation,
  canUpgradeTruckPark,
  cancelCorporateFleetContract,
  claimAchievement,
  claimActiveMission,
  expandStation,
  getActiveMission,
  getAirWaterReputationBonus,
  getBranchMultiplier,
  getBulkStaffPromotePlan,
  getCurrentSeason,
  getEffectiveStarRating,
  getFacilityIncomePerMinute,
  getFacilitySubUpgradeCost,
  getFinanceSummary,
  getMaxFuelCapacity,
  getMaxPumpsAllowed,
  getMaxStaffAllowed,
  getOfficeUpgradeCost,
  getPassiveIncomePerSec,
  getRequiredOfficeLevelForFacilityLevel,
  getRequiredOfficeLevelForStationUpgrade,
  getStaffEfficiencyMultiplier,
  getStaffPromoteCost,
  getStaffTrainingCost,
  getSupplyOrderQuote,
  getTankerRefillQuote,
  getUnclaimedAchievementCount,
  getUpgradeCost,
  getUrgentTankTarget,
  isGodMode,
  launchCampaign,
  promoteStaffBulk,
  promoteStaffMember,
  removeDecoration,
  repayLoanEarly,
  resolveDecision,
  selectOrBuyBrandColor,
  setAdBudgetLevel,
  setFacilityPriceTier,
  setPricingPolicy,
  setShiftMode,
  signCorporateFleetContract,
  takeLoan,
  trainStaffRole,
  upgradeLoyaltyTier,
  upgradeTruckPark,
} from '../core/economy';
import type {
  EventBus,
} from '../core/eventBus';
import {
  escapeHtml,
  formatClock,
  formatDuration,
  formatLiters,
  formatRateTL,
  formatTL,
} from '../core/format';
import {
  exportSaveCode,
  extractSaveData,
  importSaveCode,
} from '../core/saveSystem';
import type {
  BrandColorId,
  CampaignId,
  CorporateFleetOfferId,
  DailyZReport,
  DecorSlotId,
  DecorationId,
  FacilityId,
  FacilityPriceTier,
  FacilitySubUpgradeId,
  FlagStyle,
  FontSizeMode,
  FpsMode,
  FuelType,
  GameSpeed,
  HospitalityFacilityId,
  InvestmentId,
  NightLightTone,
  PricingPolicy,
  QualityPreset,
  RearFacilityId,
  RuntimeGameState,
  SaveData,
  ShiftMode,
  StaffId,
  StationUpgradeId,
  SupplyId,
  TabId,
  ThemeMode,
  TimeLockMode,
  WeatherMode,
} from '../core/types';
import {
  getAppearanceCost,
  type TabRenderContext,
} from './tabs/shared';
import { buildStationTab } from './tabs/stationTab';
import { buildStaffTab } from './tabs/staffTab';
import { buildFacilitiesTab } from './tabs/facilitiesTab';
import { buildStatsTab, buildAchievementsTab } from './tabs/statsTab';
import { buildSettingsTab } from './tabs/settingsTab';


export interface UiCallbacks {
  onManualSave: () => void;
  onHardReset: () => void;
  onImportSave: (data: SaveData, migratedFromV1: boolean) => void;
  onDispatchTanker: (target: FuelType | 'all', auto: boolean) => void;
  onDispatchSupply: (target: SupplyId | 'all', auto: boolean) => void;
  onStartGame: (stationName: string) => void;
}

const COLOR_SCHEME_STORAGE_KEY = 'pot_color_scheme';

const FTUE_HINTS: readonly string[] = [
  'İpucu 1/3: Pompacı işe alarak dolumları hızlandır.',
  'İpucu 2/3: Üst bardaki yakıt depolarına dokunarak ucuz borsada tanker çağır.',
  'İpucu 3/3: Sol menüden pompa, sadakat kartı veya personelini geliştir.',
];

const TABS: { id: TabId; label: string; icon: string }[] = [
  { id: 'station', label: 'İstasyon', icon: 'station' },
  { id: 'staff', label: 'Personel', icon: 'staff' },
  { id: 'facilities', label: 'Tesisler', icon: 'building' },
  { id: 'stats', label: 'İstatistik', icon: 'chart' },
  { id: 'achievements', label: 'Başarımlar', icon: 'trophy' },
  { id: 'settings', label: 'Ayarlar', icon: 'settings' },
];

export class UIManager {
  private readonly gallery = new VehicleGallery();
  private topHudEl: HTMLElement;
  private stageOverlayEl: HTMLElement;
  private decisionCardEl: HTMLElement;
  private tabContentEl: HTMLElement;
  private tabBarEl: HTMLElement;
  private mgmtModalEl: HTMLElement;
  private mgmtModalTitleEl: HTMLElement;
  private mgmtModalIconEl: HTMLElement;
  private startOverlayEl: HTMLElement;
  private toastContainerEl: HTMLElement;
  private confirmDialog: HTMLDialogElement;
  private confirmTitleEl: HTMLElement;
  private confirmBodyEl: HTMLElement;
  private confirmOkEl: HTMLButtonElement;
  private importDialog: HTMLDialogElement;
  private importInputEl: HTMLTextAreaElement;
  private importErrorEl: HTMLElement;
  private importApplyEl: HTMLButtonElement;
  private zReportOverlayEl: HTMLElement;

  private darkMediaQuery: MediaQueryList | null =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-color-scheme: dark)')
      : null;

  private pendingConfirmAction: (() => void) | null = null;
  private focusPulseTimer: number | null = null;
  private focusedEl: HTMLElement | null = null;
  private lastTabSignature = '';
  private lastStartVisible = true;
  private lastSoundIconState: boolean | null = null;
  private lastThemeIconState: 'light' | 'dark' | null = null;
  private lastWeatherIconName = '';
  private lastEventIconName = '';
  private lastDecisionIconName = '';

  private lastFtueStepRendered = -1;
  private appearanceDraft?: { color: BrandColorId; flag: FlagStyle };
  private stationSubTab: 'ops' | 'growth' | 'market' = 'ops';
  private facilitiesGroup: 'all' | 'core' | 'logistics' | 'land' | 'decor' = 'all';
  private staffSubTab: 'hire' | 'team' | 'training' = 'hire';
  private staffRoleFilter: StaffId | 'all' = 'all';
  private statsSubTab: 'overview' | 'finance' | 'operations' = 'overview';
  private selectedHistoryDay: number | null = null;
  private achFilter: 'all' | 'earned' | 'locked' = 'all';
  private bulkPromoteInFlight = false;
  private selectedShopId: FacilityId | null = null;
  private selectedDecorSlotId: DecorSlotId = 'forecourt_sw_1';
  private modalOpen = false;
  private activeZReport: DailyZReport | null = null;
  private queuedZReport: DailyZReport | null = null;

  constructor(
    private state: RuntimeGameState,
    private bus: EventBus,
    private callbacks: UiCallbacks
  ) {
    this.topHudEl = document.getElementById('top-hud')!;
    this.stageOverlayEl = document.getElementById('stage-overlay')!;
    this.decisionCardEl = document.getElementById('decision-dock')!;
    this.tabContentEl = document.getElementById('tab-content')!;
    this.tabBarEl = document.getElementById('tab-bar')!;
    this.mgmtModalEl = document.getElementById('management-modal')!;
    this.mgmtModalTitleEl = document.getElementById('mgmt-modal-title')!;
    this.mgmtModalIconEl = this.mgmtModalEl.querySelector<HTMLElement>('[data-bind="mgmt-modal-icon"]')!;
    this.startOverlayEl = document.getElementById('start-overlay')!;
    this.toastContainerEl = document.getElementById('toast-container')!;
    this.confirmDialog = document.getElementById('confirm-dialog') as HTMLDialogElement;
    this.confirmTitleEl = document.getElementById('confirm-dialog-title')!;
    this.confirmBodyEl = document.getElementById('confirm-dialog-body')!;
    this.confirmOkEl = document.getElementById('confirm-dialog-ok') as HTMLButtonElement;
    this.importDialog = document.getElementById('import-dialog') as HTMLDialogElement;
    this.importInputEl = document.getElementById('import-code-input') as HTMLTextAreaElement;
    this.importErrorEl = document.getElementById('import-dialog-error')!;
    this.importApplyEl = document.getElementById('import-dialog-apply') as HTMLButtonElement;

    const existingZ = document.getElementById('z-report-overlay');
    if (existingZ) {
      this.zReportOverlayEl = existingZ;
    } else {
      this.zReportOverlayEl = document.createElement('div');
      this.zReportOverlayEl.id = 'z-report-overlay';
      this.zReportOverlayEl.className = 'z-report-overlay';
      this.zReportOverlayEl.hidden = true;
      document.body.appendChild(this.zReportOverlayEl);
    }

    if (!this.state.hasExistingSave) {
      try {
        const storedScheme = window.localStorage.getItem(COLOR_SCHEME_STORAGE_KEY);
        if (storedScheme === 'light' || storedScheme === 'dark') {
          this.state.settings.themeMode = storedScheme;
        }
      } catch {
        // ignore storage restrictions
      }
    }

    this.mgmtModalEl.hidden = true;
    this.mountPersistentChrome();
    this.setupDialogHandlers();
    this.setupDelegatedListeners();
    this.setupSystemThemeListeners();
    this.subscribeEvents();
    this.applyDisplayPreferences();
    this.renderAll(true);
    requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
  }

  private resolveEffectiveTheme(): 'light' | 'dark' {
    const mode = this.state.settings.themeMode;
    if (mode === 'dark') return 'dark';
    if (mode === 'light') return 'light';
    return this.darkMediaQuery?.matches ? 'dark' : 'light';
  }

  public applyDisplayPreferences(): void {
    const s = this.state.settings;
    const mode: ThemeMode = s.themeMode === 'dark' || s.themeMode === 'system' ? s.themeMode : 'light';
    const effective = this.resolveEffectiveTheme();

    const schemeMeta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
    if (schemeMeta) {
      schemeMeta.content = mode === 'system' ? 'light dark' : mode;
    }

    if (mode === 'light' || mode === 'dark') {
      document.documentElement.dataset.theme = mode;
    } else {
      delete document.documentElement.dataset.theme;
    }

    const themeColorMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (themeColorMeta) {
      themeColorMeta.content = effective === 'dark' ? '#161c26' : '#ffffff';
    }

    try {
      if (mode === 'light' || mode === 'dark') {
        window.localStorage.setItem(COLOR_SCHEME_STORAGE_KEY, mode);
      } else {
        window.localStorage.removeItem(COLOR_SCHEME_STORAGE_KEY);
      }
    } catch {
      // ignore storage errors
    }

    const isLargeFont = s.fontSize === 'large';
    document.body.classList.toggle('font-large', isLargeFont);
    document.documentElement.classList.toggle('font-large', isLargeFont);
    document.body.classList.toggle('cb-safe', Boolean(s.colorBlindSafe));
    document.body.classList.toggle('reduce-motion', Boolean(s.reduceMotion));
    document.body.classList.toggle('lock-portrait', s.orientationMode === 'portrait');

    this.syncThemeToggleButton(effective);
  }

  private syncThemeToggleButton(effective: 'light' | 'dark'): void {
    if (this.lastThemeIconState === effective) return;
    this.lastThemeIconState = effective;
    const themeBtn = this.topHudEl.querySelector<HTMLButtonElement>('[data-bind="theme-btn"]');
    if (themeBtn) {
      const nextLabel = effective === 'dark' ? 'Açık temaya geç' : 'Karanlık temaya geç';
      themeBtn.innerHTML = iconSvg(effective === 'dark' ? 'sun' : 'moon', 18);
      themeBtn.title = nextLabel;
      themeBtn.setAttribute('aria-label', 'Karanlık / Açık tema değiştir');
    }
  }

  private setupSystemThemeListeners(): void {
    if (this.darkMediaQuery) {
      const onSchemeChange = () => {
        if (this.state.settings.themeMode === 'system') {
          this.applyDisplayPreferences();
          if (this.state.activeTab === 'settings') {
            this.renderActiveTab(true);
          }
        }
      };
      if (typeof this.darkMediaQuery.addEventListener === 'function') {
        this.darkMediaQuery.addEventListener('change', onSchemeChange);
      }
    }

    window.addEventListener('storage', (e) => {
      if (e.key !== COLOR_SCHEME_STORAGE_KEY) return;
      const val = e.newValue;
      const next: ThemeMode = val === 'dark' || val === 'light' ? val : 'system';
      if (next !== this.state.settings.themeMode) {
        this.state.settings.themeMode = next;
        this.applyDisplayPreferences();
        this.bus.emit('theme:changed', next);
        if (this.state.activeTab === 'settings') {
          this.renderActiveTab(true);
        }
      }
    });
  }

  /**
   * Mounts stable DOM trees for Top HUD, Stage Overlay, and 5-Tab Bar ONCE
   * so rapid HUD ticks NEVER detach buttons mid-tap on mobile touchscreens.
   */
  private mountPersistentChrome(): void {
    const initialBrandTheme = getBrandColorTheme(this.state.brandColor);
    this.topHudEl.innerHTML = `
      <div class="hud-left">
        <div class="hud-brand-row">
          <span class="hud-brand-icon" data-bind="brand-icon" style="background:${initialBrandTheme.primaryHex}">${iconSvg('pump', 17)}</span>
          <div class="hud-brand-meta">
            <div class="hud-station-name" data-bind="station-name"></div>
            <div class="hud-brand-sub">
              <div class="hud-share-pill" data-bind="share-pill" title="Bölge pazar payı">
                <span class="hud-share-war-icon" data-bind="share-war-icon" hidden>${iconSvg('siren', 12)}</span>
                <span data-bind="share-val">Pazar %52</span>
              </div>
              <div class="hud-star-pill is-neutral" data-bind="star-pill" title="İstasyon yıldız puanı">
                ${iconSvg('star', 13)}
                <span data-bind="star-rating">3,5</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="hud-center">
        <div class="hud-money-group">
          <div class="hud-cash-row">
            <div class="hud-cash" data-testid="hud-cash" data-bind="cash"></div>
            <span class="god-mode-badge" data-bind="god-badge" hidden>GOD</span>
          </div>
          <div class="hud-rate">
            ${iconSvg('sparkle', 12)}
            <span data-bind="passive-rate"></span>
          </div>
        </div>

        <div class="fuel-tri-group" role="group" aria-label="Yakıt depoları" data-action="focus-fuel-market">
          ${FUEL_TYPE_LIST.map(
            (ft) => `
              <div class="fuel-mini" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="80" data-fuel="${ft}" data-bind="fuel-mini-${ft}">
                <div class="fuel-mini-head">
                  <span class="fuel-mini-label fuel-label-${ft}">${FUEL_TYPES[ft].short}</span>
                  <span class="fuel-mini-val" data-bind="fuel-val-${ft}"></span>
                </div>
                <div class="fuel-mini-track">
                  <div class="fuel-mini-fill fill-${ft}" data-bind="fuel-fill-${ft}" style="width:80%"></div>
                </div>
              </div>
            `
          ).join('')}
        </div>

        <button type="button" class="tanker-btn" data-action="call-tanker" data-bind="tanker-btn" aria-label="Yakıt tankeri çağır">
          ${iconSvg('truck', 16)}
          <span data-bind="tanker-label">Tanker</span>
        </button>
      </div>

      <div class="hud-actions">
        <button type="button" class="icon-btn" data-action="toggle-theme" data-bind="theme-btn" aria-label="Karanlık / Açık tema değiştir"></button>
        <button type="button" class="icon-btn" data-action="toggle-sound" data-bind="sound-btn" aria-label="Sesi aç veya kapat"></button>
        <button type="button" class="icon-btn" data-action="open-menu" aria-label="Ana menüyü aç">
          ${iconSvg('menu', 19)}
        </button>
      </div>
    `;

    this.stageOverlayEl.innerHTML = `
      <div class="stage-top-row">
        <div class="env-pill">
          <span class="env-item"><span data-bind="weather-icon"></span> <span data-bind="clock-weather"></span></span>
          <span class="env-sep"></span>
          <span class="env-item env-market-group" data-bind="market-wrap">
            <span class="env-market-prefix">Borsa</span>
            ${FUEL_TYPE_LIST.map(
              (ft) => `<span class="env-mkt-chip market-normal" data-bind="env-mkt-${ft}"></span>`
            ).join('')}
          </span>
        </div>

        <div class="mission-pill" data-bind="mission-pill">
          <div class="mission-top">
            <span class="mission-icon">${iconSvg('target', 13)}</span>
            <span class="mission-title" data-bind="mission-title"></span>
          </div>
          <button type="button" class="mission-claim-btn" data-action="claim-mission" data-bind="mission-claim" hidden></button>
          <div class="mission-progress-row" data-bind="mission-prog-row">
            <div class="mission-bar"><div class="mission-bar-fill" data-bind="mission-bar-fill" style="width:0%"></div></div>
            <span class="mission-count" data-bind="mission-count"></span>
          </div>
        </div>
      </div>

      <div class="stage-bottom-row">
        <div class="event-banner" data-bind="event-banner" hidden>
          <span class="event-icon" data-bind="event-icon"></span>
          <div class="event-body">
            <div class="event-head">
              <strong data-bind="event-title"></strong>
              <span data-bind="event-timer"></span>
            </div>
            <div class="event-sub" data-bind="event-sub"></div>
            <div class="event-bar"><div class="event-bar-fill" data-bind="event-bar-fill" style="width:100%"></div></div>
          </div>
        </div>

        <div class="contract-pill" data-bind="contract-pill" hidden>
          <span class="contract-pill-icon">${iconSvg('clipboard', 13)}</span>
          <div class="contract-pill-body">
            <div class="contract-pill-head">
              <strong data-bind="contract-pill-title"></strong>
              <span data-bind="contract-pill-timer"></span>
            </div>
            <div class="contract-pill-prog">
              <div class="contract-pill-bar">
                <div class="contract-pill-bar-fill" data-bind="contract-pill-bar-fill" style="width:0%"></div>
              </div>
              <span data-bind="contract-pill-count"></span>
            </div>
          </div>
        </div>

        <div class="ftue-bar" data-bind="ftue-bar" role="status" aria-live="polite" hidden>
          <span class="ftue-icon">${iconSvg('lightbulb', 16)}</span>
          <span class="ftue-text" data-bind="ftue-text"></span>
          <div class="ftue-actions">
            <button type="button" class="ftue-btn ftue-btn-skip" data-action="ftue-skip">Atla</button>
            <button type="button" class="ftue-btn ftue-btn-next" data-action="ftue-next">Anladım</button>
          </div>
        </div>
      </div>
    `;

    this.decisionCardEl.innerHTML = `
      <div class="decision-head">
        <span class="decision-icon" data-bind="decision-icon"></span>
        <div class="decision-meta">
          <div class="decision-title-row">
            <span class="decision-kicker">Yönetici Kararı</span>
            <strong class="decision-title" data-bind="decision-title"></strong>
          </div>
          <p class="decision-body" data-bind="decision-body"></p>
        </div>
        <span class="decision-timer" data-bind="decision-timer"></span>
      </div>
      <div class="decision-bar" aria-hidden="true">
        <div class="decision-bar-fill" data-bind="decision-bar-fill" style="width:100%"></div>
      </div>
      <div class="decision-options">
        <button
          type="button"
          class="decision-opt-btn is-primary"
          data-action="resolve-decision"
          data-option-id=""
          data-bind="decision-opt-0"
        >
          <span class="decision-opt-label" data-bind="decision-opt-label-0"></span>
          <span class="decision-opt-effect" data-bind="decision-opt-effect-0"></span>
        </button>
        <button
          type="button"
          class="decision-opt-btn"
          data-action="resolve-decision"
          data-option-id=""
          data-bind="decision-opt-1"
        >
          <span class="decision-opt-label" data-bind="decision-opt-label-1"></span>
          <span class="decision-opt-effect" data-bind="decision-opt-effect-1"></span>
        </button>
      </div>
    `;

    this.tabBarEl.innerHTML = TABS.map(
      (t) => `
        <button
          type="button"
          class="tab-btn"
          data-tab="${t.id}"
          aria-label="${t.label}"
          title="${t.label}"
          aria-pressed="false"
        >
          <span class="tab-badge" data-bind="badge-${t.id}" hidden></span>
          ${iconSvg(t.icon, 20)}
        </button>
      `
    ).join('');
  }

  private attachLightDismissFallback(dialog: HTMLDialogElement): void {
    // Fallback click-outside light dismiss for browsers without closedBy support (Modern Web Guidance)
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const outside = (e: PointerEvent) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (e) => {
        pressedOutside = outside(e);
      });
      dialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && outside(e)) dialog.close('cancel');
      });
    }
  }

  private setupDialogHandlers(): void {
    this.attachLightDismissFallback(this.confirmDialog);
    this.attachLightDismissFallback(this.importDialog);

    this.confirmDialog.addEventListener('close', () => {
      const val = this.confirmDialog.returnValue;
      this.confirmDialog.returnValue = '';
      const fn = this.pendingConfirmAction;
      this.pendingConfirmAction = null;
      if (val === 'confirm' && fn) {
        fn();
      } else if (this.appearanceDraft && this.state.activeTab === 'settings') {
        this.appearanceDraft = undefined;
        this.renderActiveTab(true);
      }
      this.flushQueuedZReport();
    });

    this.importDialog.addEventListener('close', () => {
      this.importDialog.returnValue = '';
      this.importErrorEl.hidden = true;
      this.importErrorEl.textContent = '';
      this.flushQueuedZReport();
    });

    this.importInputEl.addEventListener('input', () => {
      if (!this.importErrorEl.hidden) {
        this.importErrorEl.hidden = true;
        this.importErrorEl.textContent = '';
      }
    });

    this.importApplyEl.addEventListener('click', () => {
      soundEngine.unlock();
      const res = importSaveCode(this.importInputEl.value);
      if (!res.ok) {
        this.importErrorEl.textContent = res.error;
        this.importErrorEl.hidden = false;
        soundEngine.playError();
        this.importInputEl.focus();
        return;
      }
      this.importErrorEl.hidden = true;
      this.importErrorEl.textContent = '';
      this.importDialog.close('applied');
      soundEngine.playUpgradeBuy();
      soundEngine.triggerHaptic(10);
      this.callbacks.onImportSave(res.data, res.migratedFromV1);
    });
  }

  private openConfirmDialog(title: string, body: string, confirmLabel: string, danger: boolean, onConfirm: () => void): void {
    this.confirmTitleEl.textContent = title;
    this.confirmBodyEl.textContent = body;
    this.confirmOkEl.textContent = confirmLabel;
    this.confirmOkEl.className = danger ? 'btn btn-danger' : 'btn btn-primary';
    this.pendingConfirmAction = onConfirm;
    this.confirmDialog.showModal();
  }

  private openImportDialog(prefill = '', selectAll = false): void {
    this.importInputEl.value = prefill;
    this.importErrorEl.hidden = true;
    this.importErrorEl.textContent = '';
    if (!this.importDialog.open) {
      this.importDialog.showModal();
    }
    this.importInputEl.focus();
    if (selectAll && prefill) {
      this.importInputEl.select();
    }
  }

  private faultyPump = -1;

  private subscribeEvents(): void {
    this.bus.on('pump:fault', ({ index }) => {
      this.faultyPump = index;
      if (this.state.activeTab === 'station') this.renderActiveTab(true);
    });
    this.bus.on('state:changed', () => {
      this.renderTopHud();
      this.renderStageOverlay();
      this.renderDecisionCard();
      this.renderTabBar();
      this.renderActiveTabIfNeeded(false);
      this.renderStationLiveTimers();
    });

    this.bus.on('hud:tick', () => {
      this.renderTopHud();
      this.renderStageOverlay();
      this.renderDecisionCard();
      this.renderTabBar();
      this.renderActiveTabIfNeeded(false);
      this.renderStationLiveTimers();
    });

    this.bus.on('toast', ({ text, tone }) => {
      this.showToast(text, tone ?? 'info');
    });

    this.bus.on('decor:changed', () => {
      this.renderTopHud();
      this.renderActiveTabIfNeeded(false);
    });

    this.bus.on('scene:service',({shop})=>{
      if(!this.state.started||this.state.editing3d)return;
      void import('./serviceCenter').then(({openCenter})=>openCenter(this.state,()=>{
        this.bus.emit('state:changed');
        this.callbacks.onManualSave();
      },1,shop));
    });
    this.bus.on('scene:focusUpgrade', (payload) => {
      const { openShopId, openOffice, openRearLand, openEastWing, openDecorSlot } = payload;
      if (!this.state.started) return;
      soundEngine.playUiClick();
      soundEngine.triggerHaptic(10);

      if (openDecorSlot && DECOR_SLOT_DEFS[openDecorSlot]) {
        this.selectedDecorSlotId = openDecorSlot;
      }

      const targetTab: TabId = openOffice
        ? 'station'
        : openRearLand || openEastWing || openDecorSlot
          ? 'facilities'
          : payload.tab;
      const targetSelector =
        payload.selector ||
        (openDecorSlot
          ? '[data-card-id="decor-shop-panel"]'
          : openOffice
            ? '[data-card-id="office-hq"]'
            : openEastWing
              ? this.state.eastWingUnlocked
                ? '#east-wing-section'
                : '[data-card-id="east-wing-unlock"]'
              : openRearLand
                ? this.state.rearLandUnlocked
                  ? this.state.westLayout === 'parallel' && !this.state.westSouthUnlocked ? '[data-card-id="south-land-unlock"]' : '#rear-land-section'
                  : '[data-card-id="rear-land-unlock"]'
                : '');

      if (targetTab === 'facilities') {
        if (
          !openRearLand &&
          !openEastWing &&
          !openDecorSlot &&
          openShopId &&
          (this.state.facilities[openShopId] ?? 0) >= 1
        ) {
          this.selectedShopId = openShopId;
        } else {
          this.selectedShopId = null;
        }
        if (openDecorSlot || targetSelector.includes('decor-shop')) {
          this.facilitiesGroup = 'decor';
        } else if (openEastWing || openRearLand || targetSelector.includes('east-wing') || targetSelector.includes('rear-land')) {
          this.facilitiesGroup = 'land';
        } else if (targetSelector.includes('truck-park') || targetSelector.includes('supply-chain')) {
          this.facilitiesGroup = 'logistics';
        } else if (openShopId || targetSelector.includes('facility-') || targetSelector.includes('parkingLot') || targetSelector.includes('airWater')) {
          this.facilitiesGroup = 'core';
        } else {
          this.facilitiesGroup = 'all';
        }
      } else {
        this.selectedShopId = null;
      }

      if (targetTab === 'station') {
        if (openOffice || targetSelector.includes('office-hq') || targetSelector.includes('office-section')) {
          this.stationSubTab = 'growth';
        } else if (
          targetSelector.includes('policy-section') ||
          targetSelector.includes('fuel-market-section') ||
          targetSelector.includes('contracts-section')
        ) {
          this.stationSubTab = 'ops';
        } else if (
          targetSelector.includes('expand-station') ||
          targetSelector.includes('expansion-section') ||
          targetSelector.includes('investments-section') ||
          targetSelector.includes('station-') ||
          targetSelector.includes('upgrade-') ||
          targetSelector.includes('investment-')
        ) {
          this.stationSubTab = 'growth';
        } else if (
          targetSelector.includes('competitor-section') ||
          targetSelector.includes('loyalty-section') ||
          targetSelector.includes('corporate-sla')
        ) {
          this.stationSubTab = 'market';
        }
      }
      this.openModal(targetTab);

      requestAnimationFrame(() => {
        const target =
          (targetSelector ? this.tabContentEl.querySelector<HTMLElement>(targetSelector) : null) ??
          (openDecorSlot ? this.tabContentEl.querySelector<HTMLElement>('[data-card-id="decor-shop-panel"]') : null) ??
          (openOffice ? this.tabContentEl.querySelector<HTMLElement>('[data-card-id="office-hq"]') : null) ??
          (openEastWing
            ? this.tabContentEl.querySelector<HTMLElement>('[data-card-id="east-wing-unlock"]') ??
              this.tabContentEl.querySelector<HTMLElement>('[data-card-id^="hospitality-"]') ??
              this.tabContentEl.querySelector<HTMLElement>('#east-wing-section')
            : null) ??
          (openRearLand
            ? this.tabContentEl.querySelector<HTMLElement>('[data-card-id="rear-land-unlock"]') ??
              this.tabContentEl.querySelector<HTMLElement>('#rear-land-section')
            : null) ??
          (targetSelector.includes('parkingLot')
            ? this.tabContentEl.querySelector<HTMLElement>('[data-card-id="upgrade-parkingLot"]')
            : targetSelector.includes('airWater')
              ? this.tabContentEl.querySelector<HTMLElement>('[data-card-id="upgrade-airWater"]')
              : null);
        if (!target) return;
        const capacity = target.closest<HTMLDetailsElement>('details#expansion-section');
        if (capacity) capacity.open = true;
        if (this.focusPulseTimer !== null) {
          window.clearTimeout(this.focusPulseTimer);
          this.focusPulseTimer = null;
        }
        if (this.focusedEl) {
          this.focusedEl.classList.remove('is-focused-pulse');
          this.focusedEl = null;
        }
        target.scrollIntoView({
          behavior: this.state.settings.reduceMotion ? 'auto' : 'smooth',
          block: 'center',
        });
        void target.offsetWidth;
        target.classList.add('is-focused-pulse');
        this.focusedEl = target;
        this.focusPulseTimer = window.setTimeout(() => {
          target.classList.remove('is-focused-pulse');
          if (this.focusedEl === target) this.focusedEl = null;
          this.focusPulseTimer = null;
        }, 1600);
      });
    });

    this.bus.on('game:reset', () => {
      this.dismissZReport(true);
      this.closeModal();
      this.applyDisplayPreferences();
      this.renderAll(true);
    });

    this.bus.on('settings:changed', () => {
      this.applyDisplayPreferences();
    });

    this.bus.on('ftue:advance', ({ step, completed }) => {
      this.state.settings.ftueStep = Math.max(0, Math.min(3, Math.floor(step)));
      this.state.settings.ftueCompleted = Boolean(completed);
      this.renderStageOverlay();
    });

    this.bus.on('upgrade:bought', () => {
      if (this.state.started && !this.state.settings.ftueCompleted) {
        const nextStep = Math.min(3, Math.max(this.state.settings.ftueStep + 1, 3));
        this.state.settings.ftueStep = nextStep;
        this.state.settings.ftueCompleted = true;
        this.bus.emit('ftue:advance', { step: nextStep, completed: true });
        this.bus.emit('settings:changed');
      }
    });

    this.bus.on('competitor:priceWar', () => {
      this.renderTopHud();
      if (this.state.activeTab === 'station') {
        this.renderActiveTab(true);
      }
    });

    this.bus.on('day:zReport', (report) => {
      if (!this.state.started || this.state.settings.showDailyReport !== true) return;
      if (this.modalOpen || this.confirmDialog.open || this.importDialog.open) {
        this.queuedZReport = report;
        return;
      }
      this.showZReportModal(report);
    });

    this.bus.on('supply:delivered', () => {
      if (this.modalOpen && this.state.activeTab === 'facilities') {
        this.renderActiveTab(true);
      }
    });

    this.bus.on('catalog:unlocked', () => {
      if (this.modalOpen && this.state.activeTab === 'stats') {
        this.renderActiveTab(true);
      }
    });
  }

  private advanceFtue(skipAll = false): void {
    if (this.state.settings.ftueCompleted) return;
    const nextStep = skipAll ? 3 : Math.min(3, this.state.settings.ftueStep + 1);
    const completed = skipAll || nextStep >= 3;
    this.state.settings.ftueStep = nextStep;
    this.state.settings.ftueCompleted = completed;
    this.bus.emit('ftue:advance', { step: nextStep, completed });
    this.bus.emit('settings:changed');
  }

  private triggerFileDownload(filename: string, content: string, mimeType: string): void {
    try {
      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      this.showToast('Dosya indirilemedi.', 'warn');
    }
  }

  private copyTextToClipboard(text: string, successToast: string): void {
    void (async () => {
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(text);
          this.showToast(successToast, 'success');
          return;
        }
        throw new Error('Clipboard API unavailable');
      } catch {
        try {
          const ta = document.createElement('textarea');
          ta.value = text;
          ta.setAttribute('readonly', '');
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          const copied = document.execCommand('copy');
          ta.remove();
          if (copied) {
            this.showToast(successToast, 'success');
            return;
          }
        } catch {
          // ignore fallback copy failure
        }
        this.showToast('Pano erişilemedi — kopyalama başarısız oldu.', 'warn');
      }
    })();
  }

  private setupDelegatedListeners(): void {
    // Top HUD button & fuel bar actions
    this.topHudEl.addEventListener('click', (e) => {
      const targetEl = e.target as HTMLElement;
      const fuelGroup = targetEl.closest<HTMLElement>('.fuel-tri-group');
      if (fuelGroup && !targetEl.closest('button')) {
        soundEngine.unlock();
        if (this.state.started && !this.state.settings.ftueCompleted && this.state.settings.ftueStep === 1) {
          this.advanceFtue(false);
        }
        this.bus.emit('scene:focusUpgrade', { tab: 'station', selector: '#fuel-market-section' });
        return;
      }

      const btn = targetEl.closest<HTMLButtonElement>('button[data-action]');
      if (!btn || btn.disabled) return;
      soundEngine.unlock();
      const action = btn.dataset.action;
      if (action === 'call-tanker') {
        soundEngine.triggerHaptic(10);
        if (this.state.started && !this.state.settings.ftueCompleted && this.state.settings.ftueStep === 1) {
          this.advanceFtue(false);
        }
        this.callbacks.onDispatchTanker(getUrgentTankTarget(this.state), false);
      } else if (action === 'toggle-theme') {
        const nextTheme: ThemeMode = this.resolveEffectiveTheme() === 'dark' ? 'light' : 'dark';
        this.state.settings.themeMode = nextTheme;
        soundEngine.playUiClick();
        soundEngine.triggerHaptic(10);
        this.applyDisplayPreferences();
        this.bus.emit('theme:changed', nextTheme);
        this.bus.emit('settings:changed');
        if (this.state.activeTab === 'settings') this.renderActiveTab(true);
      } else if (action === 'toggle-sound') {
        this.state.settings.soundEnabled = !this.state.settings.soundEnabled;
        soundEngine.configure(
          this.state.settings.soundEnabled,
          this.state.settings.soundVolume,
          this.state.settings.ambientVolume,
          this.state.settings.hapticsEnabled
        );
        if (this.state.settings.soundEnabled) soundEngine.playUiClick();
        soundEngine.triggerHaptic(10);
        this.bus.emit('settings:changed');
        this.renderTopHud();
        if (this.state.activeTab === 'settings') this.renderActiveTab(true);
      } else if (action === 'open-menu') {
        // The start menu can navigate between renderers before the next autosave.
        if (this.state.editing3d) this.bus.emit('editor:cancel');
        if (this.state.started) this.callbacks.onManualSave();
        soundEngine.playUiClick();
        soundEngine.triggerHaptic(10);
        this.dismissZReport(true);
        this.closeModal();
        this.state.started = false;
        this.renderStartOverlay();
      }
    });

    // Stage Overlay actions (claim mission & FTUE controls)
    this.stageOverlayEl.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-action]');
      if (!btn) return;
      soundEngine.unlock();
      const action = btn.dataset.action;
      if (action === 'claim-mission') {
        const res = claimActiveMission(this.state);
        if (res.ok) {
          soundEngine.playUpgradeBuy();
          soundEngine.triggerHaptic(10);
          this.showToast(`Görev tamamlandı! +${formatTL(res.reward)}`, 'gold');
          this.bus.emit('state:changed');
        }
      } else if (action === 'ftue-next') {
        soundEngine.playUiClick();
        soundEngine.triggerHaptic(10);
        this.advanceFtue(false);
      } else if (action === 'ftue-skip') {
        soundEngine.playUiClick();
        soundEngine.triggerHaptic(10);
        this.advanceFtue(true);
      }
    });

    // Persistent Manager Decision Card actions
    this.decisionCardEl.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-action="resolve-decision"]');
      if (!btn || btn.disabled) return;
      soundEngine.unlock();
      const optId = btn.dataset.optionId ?? '';
      if (!optId) return;
      const res = resolveDecision(this.state, optId);
      if (res.ok) {
        soundEngine.playUpgradeBuy();
        soundEngine.triggerHaptic(10);
        this.bus.emit('toast', { text: res.toast, tone: res.triggeredEvent ? 'gold' : 'success' });
        if (res.spawnBuses) {
          this.bus.emit('decision:spawnBuses', res.spawnBuses);
        }
        if (res.triggeredEvent) {
          soundEngine.playEventStart();
          this.bus.emit('event:started', res.triggeredEvent);
        }
        this.bus.emit('state:changed');
      } else {
        soundEngine.playError();
        this.bus.emit('toast', { text: res.toast, tone: 'warn' });
      }
    });

    // Left Floating Icon Dock navigation (opens modal or toggles active tab closed)
    this.tabBarEl.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-tab]');
      if (!btn) return;
      soundEngine.unlock();
      const tab = btn.dataset.tab as TabId;
      if (!tab) return;
      soundEngine.playUiClick();
      soundEngine.triggerHaptic(10);
      if (this.modalOpen && tab === this.state.activeTab) {
        this.closeModal();
      } else {
        this.openModal(tab);
      }
    });

    // Management Modal backdrop & close button dismissal
    this.mgmtModalEl.addEventListener('click', (e) => {
      const target = e.target as HTMLElement;
      const isBackdrop = target === this.mgmtModalEl;
      const closeBtn = target.closest<HTMLButtonElement>('button[data-action="close-modal"]');
      if (isBackdrop && !closeBtn && performance.now() - this.modalOpenedAtMs < 380) {
        return;
      }
      if (isBackdrop || closeBtn) {
        soundEngine.unlock();
        soundEngine.playUiClick();
        soundEngine.triggerHaptic(8);
        this.closeModal();
      }
    });

    // Z-Report Overlay dismissal
    this.zReportOverlayEl.addEventListener('click', (e) => {
      const target = e.target as HTMLElement;
      const isBackdrop = target === this.zReportOverlayEl;
      const dismissBtn = target.closest<HTMLButtonElement>('button[data-action="dismiss-z-report"]');
      if (isBackdrop || dismissBtn) {
        soundEngine.unlock();
        soundEngine.playUiClick();
        soundEngine.triggerHaptic(8);
        this.dismissZReport(false);
      }
    });

    // Keyboard Escape dismissal for Management Modal and Daily Z-Report dialog
    window.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || document.querySelector('dialog.level-compare[open],dialog.service-center[open]')) return;
      if (this.confirmDialog.open || this.importDialog.open) return;
      if (this.activeZReport) {
        e.preventDefault();
        this.dismissZReport(false);
      } else if (this.modalOpen) {
        e.preventDefault();
        this.closeModal();
      }
    });

    // Tab Content button clicks
    this.tabContentEl.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-action]');
      if (!btn || btn.disabled) return;
      soundEngine.unlock();
      const action = btn.dataset.action;

      if (action === 'service-center') {
        void import('./serviceCenter').then(({openCenter})=>openCenter(this.state,()=>{
          this.bus.emit('state:changed');
          this.callbacks.onManualSave();
        },btn.dataset.section==="staff"?4:6));
        return;
      }
      if (this.state.activeTab === 'settings') {
        const color = this.appearanceDraft?.color ?? this.state.brandColor;
        const flag = this.appearanceDraft?.flag ?? this.state.settings.flagStyle ?? 'classic';
        if (action === 'select-brand-color' || action === 'set-flag-style' || action === 'cancel-appearance') {
          const nextColor = BRAND_COLOR_IDS.find(id => id === btn.dataset.brandColor);
          const nextFlag = FLAG_STYLES.find(f => f.id === btn.dataset.val);
          this.appearanceDraft = action === 'cancel-appearance' ? undefined :
            { color: nextColor ?? color, flag: nextFlag?.id ?? flag };
          this.renderActiveTab(true);
          return;
        }
        if (action === 'apply-appearance') {
          const price = this.appearanceCost(color);
          this.openConfirmDialog('Görünümü uygula',
            `${BRAND_COLOR_THEMES[color].name} · ${FLAG_STYLES.find(f => f.id === flag)?.label} bayrak. ${price ? formatTL(price) : 'Ücretsiz'}`,
            'Uygula', false, () => {
              if (!this.appearanceDraft || this.appearanceCost(color) !== price) return;
              const res = selectOrBuyBrandColor(this.state, color);
              if (!res.ok) {
                this.showToast('Bu renk için bakiye yetersiz.', 'warn');
                return;
              }
              this.state.settings.flagStyle = flag;
              this.appearanceDraft = undefined;
              this.bus.emit('station:brandColorChanged', { brandColor: color });
              this.bus.emit('flag:changed', { flagStyle: flag });
              this.bus.emit('settings:changed');
              this.bus.emit('state:changed');
              this.callbacks.onManualSave();
              this.renderTopHud();
              this.renderActiveTab(true);
              this.showToast('İstasyon görünümü güncellendi.', 'success');
            });
          return;
        }
      }

      if (action === 'gallery') {
        const { filter, page } = btn.dataset;
        if (filter) this.gallery.change('filter', filter);
        if (page) this.gallery.change('page', page);
        this.renderActiveTab(true);
        if (page) this.tabContentEl.querySelector('.garage')?.scrollIntoView({ block: 'start' });
        return;
      }
      if (action === 'set-station-subtab') {
        const sub = btn.dataset.subtab;
        if ((sub === 'ops' || sub === 'growth' || sub === 'market') && sub !== this.stationSubTab) {
          this.stationSubTab = sub;
          soundEngine.playUiClick();
          soundEngine.triggerHaptic(8);
          this.tabContentEl.scrollTop = 0;
          this.renderActiveTab(true);
          this.renderStationLiveTimers();
        }
      } else if (action === 'set-facilities-group') {
        const grp = btn.dataset.group;
        if (
          (grp === 'all' || grp === 'core' || grp === 'logistics' || grp === 'land' || grp === 'decor') &&
          grp !== this.facilitiesGroup
        ) {
          this.facilitiesGroup = grp;
          soundEngine.playUiClick();
          soundEngine.triggerHaptic(8);
          this.tabContentEl.scrollTop = 0;
          this.renderActiveTab(true);
        }
      } else if (action === 'upgrade-truck-park') {
        const res = upgradeTruckPark(this.state);
        if (res.ok) {
          soundEngine.playUpgradeBuy();
          soundEngine.triggerHaptic([10, 18, 10]);
          this.bus.emit('state:changed');
          this.showToast(`Tır Parkı yükseldi: Sv.${res.level} • ${res.name}`, 'gold');
          this.renderActiveTab(true);
        } else {
          soundEngine.playError();
          this.showToast('Tır Parkı yükseltilemedi.', 'warn');
        }
      } else if (action === 'sign-corporate-sla') {
        const offerId = btn.dataset.id as CorporateFleetOfferId;
        const res = signCorporateFleetContract(this.state, offerId);
        if (res.ok && res.contract) {
          soundEngine.playUpgradeBuy();
          soundEngine.triggerHaptic(10);
          this.bus.emit('state:changed');
          this.showToast(`Kurumsal sözleşme imzalandı: ${res.contract.partnerName}`, 'success');
          this.renderActiveTab(true);
        } else {
          soundEngine.playError();
          this.showToast(res.reason ?? 'Sözleşme imzalanamadı.', 'warn');
        }
      } else if (action === 'cancel-corporate-sla') {
        if (cancelCorporateFleetContract(this.state)) {
          soundEngine.playUiClick();
          this.bus.emit('state:changed');
          this.showToast('Kurumsal filo sözleşmesi feshedildi.', 'warn');
          this.renderActiveTab(true);
        }
      } else if (action === 'set-policy') {
        const policy = btn.dataset.policy as PricingPolicy;
        if (policy && policy !== this.state.pricingPolicy) {
          setPricingPolicy(this.state, policy);
          soundEngine.playUiClick();
          soundEngine.triggerHaptic(10);
          this.bus.emit('policy:changed', policy);
          this.bus.emit('state:changed');
        }
      } else if (action === 'buy-office') {
        const prevLevel = this.state.officeLevel ?? 1;
        const res = buyOfficeUpgrade(this.state);
        if (res.ok) {
          const shouldReveal = !this.state.settings.giftOnlyOnUnlock || prevLevel === 0;
          soundEngine.playUpgradeBuy();
          soundEngine.triggerHaptic([12, 20, 12]);
          if (shouldReveal) {
            this.bus.emit('scene:giftReveal', { kind: 'office' });
            this.closeModal();
          }
          this.bus.emit('office:upgraded', { level: res.level });
          this.bus.emit('state:changed');
          this.showToast(
            `Yönetim Ofisi yükseldi: Sv.${res.level}/${OFFICE_MAX_LEVEL} • ${res.def?.name ?? ''}`,
            'gold'
          );
          this.renderActiveTab(true);
        } else {
          soundEngine.playError();
          this.showToast(res.reason ?? 'Yönetim ofisi yükseltilemedi.', 'warn');
        }
      } else if (action === 'buy-west-north' || action === 'buy-west-south') {
        const north = action === 'buy-west-north';
        if (!buyWestParcel(this.state, north ? 'north' : 'south')) {
          this.showToast('Parsel satın alınamadı. Bakiyeni kontrol et.', 'warn');
          return;
        }
        this.closeModal();
        soundEngine.playUpgradeBuy();
        if (north) this.bus.emit('rearLand:unlocked');
        this.bus.emit('state:changed');
        this.showToast(this.state.westLayout === 'parallel' ? (north ? 'Yol Kenarı açıldı.' : 'Arka parsel açıldı.') : north ? 'Kuzey parseli açıldı.' : 'Güney parseli açıldı.', 'gold');
      } else if (action === 'buy-rear-land') {
        const res = buyRearLand(this.state);
        if (res.ok) {
          soundEngine.playUpgradeBuy();
          soundEngine.triggerHaptic([14, 24, 14]);
          this.closeModal();
          this.bus.emit('rearLand:unlocked');
          this.bus.emit('state:changed');
          this.showToast('Arka Arazi satın alındı! EV Şarj ve 4 yeni arka tesis açıldı.', 'gold');
        } else {
          soundEngine.playError();
          this.showToast(res.reason ?? 'Arka arazi satın alınamadı.', 'warn');
        }
      } else if (action === 'buy-rear-facility') {
        const id = btn.dataset.id as RearFacilityId;
        if (this.tryStart3DBuyPlacement('rearFacility', id)) return;
        const prevLevel = this.state.rearFacilities?.[id] ?? 0;
        const res = buyRearFacilityUpgrade(this.state, id);
        if (res.ok) {
          const shouldReveal = !this.state.settings.giftOnlyOnUnlock || prevLevel === 0;
          soundEngine.playUpgradeBuy();
          soundEngine.triggerHaptic(10);
          if (shouldReveal) {
            this.bus.emit('scene:giftReveal', { kind: 'rearFacility', id });
            this.closeModal();
          }
          this.bus.emit('rearFacility:bought', { id, level: res.level });
          this.bus.emit('state:changed');
        } else {
          soundEngine.playError();
          if (res.reason) this.showToast(res.reason, 'warn');
        }
      } else if (action === 'buy-east-wing') {
        const res = buyEastWing(this.state);
        if (res.ok) {
          soundEngine.playUpgradeBuy();
          soundEngine.triggerHaptic([14, 24, 14]);
          this.closeModal();
          this.bus.emit('eastWing:unlocked');
          this.bus.emit('state:changed');
        } else {
          soundEngine.playError();
          this.showToast(res.reason ?? 'Konaklama Plazası açılamadı.', 'warn');
        }
      } else if (action === 'buy-hospitality') {
        const id = btn.dataset.id as HospitalityFacilityId;
        if (this.tryStart3DBuyPlacement('hospitality', id)) return;
        const prevLevel = this.state.hospitality?.[id] ?? 0;
        const res = buyHospitalityUpgrade(this.state, id);
        if (res.ok) {
          const shouldReveal = !this.state.settings.giftOnlyOnUnlock || prevLevel === 0;
          soundEngine.playUpgradeBuy();
          soundEngine.triggerHaptic(10);
          if (shouldReveal) {
            this.bus.emit('scene:giftReveal', { kind: 'hospitality', id });
            this.closeModal();
          }
          this.bus.emit('hospitality:bought', { id, level: res.level });
          this.bus.emit('state:changed');
        } else {
          soundEngine.playError();
          if (res.reason) this.showToast(res.reason, 'warn');
        }
      } else if (action === 'order-supply') {
        const raw = btn.dataset.id;
        const target: SupplyId | 'all' =
          raw === 'marketStock' || raw === 'cafeStock' || raw === 'dinerStock' ? raw : 'all';
        soundEngine.triggerHaptic(10);
        this.callbacks.onDispatchSupply(target, false);
      } else if (action === 'promote-staff') {
        const memberId = btn.dataset.id ?? '';
        const res = promoteStaffMember(this.state, memberId);
        if (res.ok && res.member) {
          soundEngine.playUpgradeBuy();
          soundEngine.triggerHaptic(10);
          this.bus.emit('staff:promoted', {
            memberId: res.member.id,
            name: res.member.name,
            role: res.member.role,
            level: res.member.level,
          });
          this.bus.emit('state:changed');
          this.callbacks.onManualSave();
          this.showToast(`${res.member.name} terfi etti! (Sv.${res.member.level}/5)`, 'gold');
        } else {
          soundEngine.playError();
          this.showToast(res.reason ?? 'Terfi için yeterli bakiye yok.', 'warn');
        }
      } else if (action === 'set-staff-subtab') {
        const nextSub = btn.dataset.subtab;
        if (nextSub === 'hire' || nextSub === 'team' || nextSub === 'training') {
          if (this.staffSubTab !== nextSub) {
            this.staffSubTab = nextSub;
            soundEngine.playUiClick();
            soundEngine.triggerHaptic(8);
            this.tabContentEl.scrollTop = 0;
            this.renderActiveTab(true);
          }
        }
      } else if (action === 'set-staff-role-filter') {
        const rawRole = btn.dataset.role ?? 'all';
        const nextRole: StaffId | 'all' =
          rawRole === 'all' || STAFF_ID_LIST.includes(rawRole as StaffId)
            ? (rawRole as StaffId | 'all')
            : 'all';
        if (this.staffRoleFilter !== nextRole) {
          this.staffRoleFilter = nextRole;
          soundEngine.playUiClick();
          soundEngine.triggerHaptic(6);
          this.renderActiveTab(true);
        }
      } else if (action === 'bulk-promote-staff') {
        if (this.bulkPromoteInFlight) return;
        const scope = btn.dataset.scope;
        const targetRole: StaffId | 'all' =
          scope === 'role' && this.staffRoleFilter !== 'all'
            ? this.staffRoleFilter
            : scope && STAFF_ID_LIST.includes(scope as StaffId)
              ? (scope as StaffId)
              : 'all';
        const plan = getBulkStaffPromotePlan(this.state, targetRole);
        if (plan.eligibleCount <= 0) {
          soundEngine.playError();
          this.showToast('Yükseltilebilecek personel bulunmuyor.', 'info');
          return;
        }
        if (!plan.canAfford) {
          soundEngine.playError();
          this.showToast(`Yetersiz bakiye! Gereken tutar: ${formatTL(plan.totalCost)}.`, 'warn');
          return;
        }
        const roleScopeName =
          targetRole === 'all'
            ? `${plan.eligibleCount} personel`
            : `${plan.eligibleCount} ${STAFF_ROLE_META[targetRole].title.toLowerCase()}`;
        const fmtSal = (v: number) =>
          Number.isInteger(v) ? formatTL(v) : `₺${v.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
        const body = [
          `${roleScopeName} bir seviye yükselecek.`,
          `Toplam maliyet: ${formatTL(plan.effectiveCost)}`,
          `Günlük maaş artışı: +${fmtSal(plan.dailySalaryDelta)}/gün`,
          `İşlem sonrası bakiye: ${formatTL(plan.balanceAfter)}`,
        ].join('\n');
        const expectedSig = plan.snapshotSignature;
        soundEngine.playUiClick();
        this.openConfirmDialog(
          'Toplu Personel Yükseltme',
          body,
          'Yükseltmeyi Onayla',
          false,
          () => {
            if (this.bulkPromoteInFlight) return;
            this.bulkPromoteInFlight = true;
            try {
              const res = promoteStaffBulk(this.state, targetRole, expectedSig);
              if (res.ok) {
                soundEngine.playUpgradeBuy();
                soundEngine.triggerHaptic(12);
                this.bus.emit('state:changed');
                this.callbacks.onManualSave();
                this.renderActiveTab(true);
                this.showToast(
                  `${res.upgradedCount} personel bir seviye yükseldi (-${formatTL(res.cost)}).`,
                  'gold'
                );
              } else {
                soundEngine.playError();
                this.showToast(res.reason ?? 'Toplu yükseltme yapılamadı.', 'warn');
                this.renderActiveTab(true);
              }
            } finally {
              this.bulkPromoteInFlight = false;
            }
          }
        );
      } else if (action === 'set-stats-subtab') {
        const nextSub = btn.dataset.subtab;
        if (nextSub === 'overview' || nextSub === 'finance' || nextSub === 'operations') {
          if (this.statsSubTab !== nextSub) {
            this.statsSubTab = nextSub;
            soundEngine.playUiClick();
            soundEngine.triggerHaptic(8);
            this.tabContentEl.scrollTop = 0;
            this.renderActiveTab(true);
          }
        }
      } else if (action === 'select-history-day') {
        const dayNum = Number(btn.dataset.day);
        if (Number.isFinite(dayNum) && dayNum > 0) {
          this.selectedHistoryDay = dayNum;
          soundEngine.playUiClick();
          this.renderActiveTab(true);
        }
      } else if (action === 'set-ach-filter') {
        const nextFilter = btn.dataset.filter;
        if (nextFilter === 'all' || nextFilter === 'earned' || nextFilter === 'locked') {
          if (this.achFilter !== nextFilter) {
            this.achFilter = nextFilter;
            soundEngine.playUiClick();
            soundEngine.triggerHaptic(6);
            this.renderActiveTab(true);
          }
        }
      } else if (action === 'take-loan') {
        const offerId = btn.dataset.id ?? '';
        const res = takeLoan(this.state, offerId);
        if (res.ok && res.offer) {
          soundEngine.playUpgradeBuy();
          soundEngine.triggerHaptic(12);
          this.bus.emit('loan:changed');
          this.bus.emit('state:changed');
          this.showToast(
            `${res.offer.name} hesabına aktarıldı (+${formatTL(res.offer.principal)}).`,
            'gold'
          );
        } else {
          soundEngine.playError();
          this.showToast(res.reason ?? 'Kredi çekilemedi.', 'warn');
        }
      } else if (action === 'repay-loan') {
        const res = repayLoanEarly(this.state);
        if (res.ok) {
          soundEngine.playUpgradeBuy();
          soundEngine.triggerHaptic(10);
          this.bus.emit('loan:changed');
          this.bus.emit('state:changed');
          this.showToast(`Kredi borcu erken kapatıldı (-${formatTL(res.paid)}).`, 'success');
        } else {
          soundEngine.playError();
          this.showToast(res.reason ?? 'Kredi erken kapatılamadı.', 'warn');
        }
      } else if (action === 'expand-station') {
        const check = canExpandStation(this.state);
        if (!check.canExpand || !check.next) {
          soundEngine.playError();
          if (check.officeLocked && check.requiredOfficeLevel) {
            this.showToast(`Saha büyütme için Ofis Sv.${check.requiredOfficeLevel} gerekli.`, 'warn');
          }
          return;
        }
        const next = check.next;
        soundEngine.playUiClick();
        soundEngine.triggerHaptic(10);
        this.openConfirmDialog(
          `Sahayı Büyüt • ${next.shortLabel}`,
          `${formatTL(next.cost)} ödeyerek istasyonunuzu "${next.name}" seviyesine büyütmek istiyor musun? Yeni kazanımlar: ${next.highlights.join(', ')}.`,
          `Büyüt (${formatTL(next.cost)})`,
          false,
          () => {
            const res = expandStation(this.state);
            if (res.ok && res.newTier) {
              soundEngine.playUpgradeBuy();
              soundEngine.triggerHaptic([14, 24, 14]);
              this.bus.emit('station:expanded', res.newTier);
              this.bus.emit('state:changed');
            } else {
              soundEngine.playError();
              this.showToast(
                res.requiredOfficeLevel
                  ? `Saha büyütme için Ofis Sv.${res.requiredOfficeLevel} gerekli.`
                  : 'Saha büyütülemedi — yeterli bakiye veya seviye kontrolü.',
                'warn'
              );
            }
          }
        );
      } else if (action === 'call-tanker') {
        soundEngine.triggerHaptic(10);
        this.callbacks.onDispatchTanker(getUrgentTankTarget(this.state), false);
      } else if (action === 'call-tanker-fuel') {
        const raw = btn.dataset.fuel;
        const target: FuelType | 'all' =
          raw === 'benzin' || raw === 'dizel' || raw === 'lpg' ? raw : 'all';
        soundEngine.triggerHaptic(10);
        this.callbacks.onDispatchTanker(target, false);
      } else if (action === 'accept-contract') {
        const id = btn.dataset.id ?? '';
        const res = acceptContract(this.state, id);
        if (res.ok && res.contract) {
          soundEngine.playUpgradeBuy();
          soundEngine.triggerHaptic(10);
          this.bus.emit('toast', { text: `Kontrat kabul edildi: ${res.contract.title}`, tone: 'success' });
          this.bus.emit('state:changed');
        } else {
          soundEngine.playError();
          this.bus.emit('toast', { text: 'Zaten aktif bir filo kontratı var.', tone: 'warn' });
        }
      } else if (action === 'repair-pump') {
        this.bus.emit('pump:repair', { index: this.faultyPump });
      } else if (action === 'buy-station') {
        const id = btn.dataset.id as StationUpgradeId;
        if (this.tryStart3DBuyPlacement('station', id)) return;
        const prevLevel = this.state.upgrades[id] ?? 0;
        const res = buyStationUpgrade(this.state, id);
        if (res.ok) {
          const shouldReveal = !this.state.settings.giftOnlyOnUnlock || prevLevel === 0;
          soundEngine.playUpgradeBuy();
          soundEngine.triggerHaptic(10);
          if (id === 'pumps' && shouldReveal && res.level > prevLevel) {
            this.bus.emit('scene:giftReveal', { kind: 'pump', pumpIndex: res.level - 1 });
            this.closeModal();
          } else if (id === 'parkingLot' && shouldReveal && res.level > prevLevel) {
            this.bus.emit('scene:giftReveal', { kind: 'parkingLot' });
            this.closeModal();
          } else if (id === 'airWater' && shouldReveal && res.level > prevLevel) {
            this.bus.emit('scene:giftReveal', { kind: 'airWater' });
            this.closeModal();
          }
          this.bus.emit('upgrade:bought', { category: 'station', id, level: res.level });
          this.bus.emit('state:changed');
        } else {
          soundEngine.playError();
        }
      } else if (action === 'buy-staff') {
        const id = btn.dataset.id as StaffId;
        const res = buyStaffUpgrade(this.state, id);
        if (res.ok) {
          soundEngine.playUpgradeBuy();
          soundEngine.triggerHaptic(10);
          this.bus.emit('upgrade:bought', { category: 'staff', id, level: res.level });
          this.bus.emit('state:changed');
        } else {
          soundEngine.playError();
        }
      } else if (action === 'buy-facility') {
        const id = btn.dataset.id as FacilityId;
        if (this.tryStart3DBuyPlacement('facility', id)) return;
        const prevLevel = this.state.facilities[id] ?? 0;
        const res = buyFacilityUpgrade(this.state, id);
        if (res.ok) {
          const shouldReveal = !this.state.settings.giftOnlyOnUnlock || prevLevel === 0;
          soundEngine.playUpgradeBuy();
          soundEngine.triggerHaptic(10);
          if (shouldReveal) {
            this.bus.emit('scene:giftReveal', { kind: 'facility', id });
            this.closeModal();
          }
          this.bus.emit('upgrade:bought', { category: 'facility', id, level: res.level });
          this.bus.emit('state:changed');
        } else {
          soundEngine.playError();
        }
      } else if (action === 'open-shop-detail') {
        const id = btn.dataset.id as FacilityId | undefined;
        if (id && FACILITY_ID_LIST.includes(id) && (this.state.facilities[id] ?? 0) >= 1) {
          this.selectedShopId = id;
          soundEngine.playUiClick();
          soundEngine.triggerHaptic(8);
          this.tabContentEl.scrollTop = 0;
          this.renderActiveTab(true);
        }
      } else if (action === 'close-shop-detail') {
        this.selectedShopId = null;
        soundEngine.playUiClick();
        soundEngine.triggerHaptic(8);
        this.tabContentEl.scrollTop = 0;
        this.renderActiveTab(true);
      } else if (action === 'set-facility-price') {
        const facilityId = btn.dataset.facilityId as FacilityId | undefined;
        const tier = btn.dataset.priceTier as FacilityPriceTier | undefined;
        if (facilityId && tier && setFacilityPriceTier(this.state, facilityId, tier)) {
          soundEngine.playUiClick();
          soundEngine.triggerHaptic(10);
          this.bus.emit('facility:priceChanged', { facilityId, tier });
          this.bus.emit('state:changed');
          this.renderActiveTab(true);
        }
      } else if (action === 'buy-facility-sub') {
        const subId = btn.dataset.subId as FacilitySubUpgradeId | undefined;
        if (!subId) return;
        const res = buyFacilitySubUpgrade(this.state, subId);
        if (res.ok) {
          soundEngine.playUpgradeBuy();
          soundEngine.triggerHaptic(10);
          const facilityId =
            FACILITY_ID_LIST.find((fid) => getFacilitySubUpgradesFor(fid).some((u) => u.id === subId)) ??
            this.selectedShopId ??
            'market';
          this.bus.emit('facility:subUpgradeBought', { facilityId, subId, level: res.level });
          this.bus.emit('state:changed');
          this.renderActiveTab(true);
        } else {
          soundEngine.playError();
        }
      } else if (action === 'buy-investment') {
        const id = btn.dataset.id as InvestmentId;
        if (this.tryStart3DBuyPlacement('investment', id)) return;
        const res = buyInvestmentUpgrade(this.state, id);
        if (res.ok) {
          soundEngine.playUpgradeBuy();
          soundEngine.triggerHaptic(10);
          this.bus.emit('upgrade:bought', { category: 'investment', id, level: res.level });
          const invDef = INVESTMENT_UPGRADES.find((u) => u.id === id);
          const invName = invDef ? invDef.name : 'Büyük Yatırım';
          if (id === 'dualSideFueling') {
            this.showToast(
              'Çift Taraflı Pompa Sistemi açıldı! Tüm aktif pompalarda 2. şerit hizmete girdi.',
              'gold'
            );
          } else if (id === 'heavyTruckBay') {
            this.showToast(
              'TIR & Ağır Vasıta Hızlı Dizel Peronu açıldı! Dev tırlar yüksek ciroyla geliyor.',
              'gold'
            );
          } else if (id === 'prestigeCanopy') {
            this.showToast(`Altın Kanopi yükseldi! ${invName} Sv.${res.level}`, 'gold');
          } else {
            this.showToast(`Yatırım tamamlandı: ${invName} Sv.${res.level}`, 'success');
          }
          this.bus.emit('state:changed');
        } else {
          soundEngine.playError();
        }
      } else if (action === 'claim-achievement') {
        const id = btn.dataset.id ?? '';
        const res = claimAchievement(this.state, id);
        if (res.ok) {
          soundEngine.playUpgradeBuy();
          soundEngine.triggerHaptic(10);
          this.showToast(`Başarım ödülü: ${res.title} (+${formatTL(res.reward)})`, 'gold');
          this.bus.emit('state:changed');
        }
      } else if (action === 'set-ad-budget') {
        const level = Number(btn.dataset.level ?? 0);
        const res = setAdBudgetLevel(this.state, level);
        if (res.ok) {
          soundEngine.playUiClick();
          soundEngine.triggerHaptic(10);
          const tierDef = AD_BUDGET_TIERS[res.level];
          this.showToast(`Reklam bütçesi: ${tierDef.label}`, 'info');
          this.bus.emit('state:changed');
        }
      } else if (action === 'launch-campaign') {
        const id = btn.dataset.id as CampaignId;
        const res = launchCampaign(this.state, id);
        if (res.ok && res.campaign) {
          soundEngine.playUpgradeBuy();
          soundEngine.triggerHaptic(10);
          this.showToast(`Kampanya başladı: ${res.campaign.title}`, 'gold');
          this.bus.emit('state:changed');
        } else {
          soundEngine.playError();
          this.showToast(res.reason ?? 'Kampanya başlatılamadı.', 'warn');
        }
      } else if (action === 'upgrade-loyalty') {
        const res = upgradeLoyaltyTier(this.state);
        if (res.ok) {
          soundEngine.playUpgradeBuy();
          soundEngine.triggerHaptic(10);
          this.showToast(`Sadakat Kulübü yükseltildi: ${res.label}!`, 'gold');
          this.bus.emit('state:changed');
        } else {
          soundEngine.playError();
          this.showToast('Sadakat programı yükseltmesi için yeterli bakiye yok.', 'warn');
        }
      } else if (action === 'set-shift-mode') {
        const mode = btn.dataset.mode as ShiftMode;
        if (mode !== this.state.staffOps.shiftMode) {
          const res = setShiftMode(this.state, mode);
          if (res.ok) {
            soundEngine.playUiClick();
            soundEngine.triggerHaptic(10);
            this.showToast(`Vardiya modu: ${SHIFT_MODES[res.mode].label}`, 'info');
            this.bus.emit('state:changed');
          }
        }
      } else if (action === 'train-staff') {
        const id = btn.dataset.id as StaffId;
        if ((this.state.staff[id] ?? 0) < 1) {
          soundEngine.playError();
          this.showToast('Önce bu personeli işe almalısın.', 'warn');
          return;
        }
        const res = trainStaffRole(this.state, id);
        if (res.ok) {
          soundEngine.playUpgradeBuy();
          soundEngine.triggerHaptic(10);
          this.showToast(`Eğitim tamamlandı (Lv ${res.level}/${STAFF_TRAINING_MAX_LEVEL})!`, 'gold');
          this.bus.emit('state:changed');
        } else {
          soundEngine.playError();
        }
      } else if (action === 'export-stats-json') {
        soundEngine.playUiClick();
        soundEngine.triggerHaptic(10);
        const json = buildStatsExportJson(this.state);
        this.triggerFileDownload('petrol-ofisi-istatistik.json', json, 'application/json;charset=utf-8');
        this.showToast('İstatistikler JSON olarak indirildi.', 'success');
      } else if (action === 'export-stats-csv') {
        soundEngine.playUiClick();
        soundEngine.triggerHaptic(10);
        const csv = `\uFEFF${buildStatsExportCsv(this.state)}`;
        this.triggerFileDownload('petrol-ofisi-istatistik.csv', csv, 'text/csv;charset=utf-8');
        this.showToast('İstatistikler CSV olarak indirildi.', 'success');
      } else if (action === 'copy-stats-summary') {
        soundEngine.playUiClick();
        soundEngine.triggerHaptic(10);
        const summary = buildStatsSummaryText(this.state);
        this.copyTextToClipboard(summary, 'İstatistik özeti panoya kopyalandı!');
      } else if (action === 'set-theme') {
        const val = btn.dataset.val;
        const nextTheme: ThemeMode = val === 'dark' || val === 'system' ? val : 'light';
        if (nextTheme !== this.state.settings.themeMode) {
          this.state.settings.themeMode = nextTheme;
          soundEngine.playUiClick();
          soundEngine.triggerHaptic(10);
          this.applyDisplayPreferences();
          this.bus.emit('theme:changed', nextTheme);
          this.bus.emit('settings:changed');
          this.renderActiveTab(true);
        }
      } else if (action === 'set-font-size') {
        const val: FontSizeMode = btn.dataset.val === 'large' ? 'large' : 'normal';
        if (val !== this.state.settings.fontSize) {
          this.state.settings.fontSize = val;
          soundEngine.playUiClick();
          soundEngine.triggerHaptic(10);
          this.applyDisplayPreferences();
          this.bus.emit('settings:changed');
          this.renderActiveTab(true);
        }
      } else if (action === 'toggle-cb-safe') {
        this.state.settings.colorBlindSafe = !this.state.settings.colorBlindSafe;
        soundEngine.playUiClick();
        soundEngine.triggerHaptic(10);
        this.applyDisplayPreferences();
        this.bus.emit('settings:changed');
        this.renderActiveTab(true);
      } else if (action === 'set-fps-mode') {
        const raw = btn.dataset.val;
        const nextFps: FpsMode = raw === '60' || raw === '120' ? raw : 'auto';
        if (nextFps !== this.state.settings.fpsMode) {
          this.state.settings.fpsMode = nextFps;
          soundEngine.playUiClick();
          soundEngine.triggerHaptic(10);
          this.bus.emit('settings:changed');
          this.renderActiveTab(true);
        }
      } else if (action === 'toggle-auto-quality') {
        this.state.settings.autoQuality = !this.state.settings.autoQuality;
        soundEngine.playUiClick();
        soundEngine.triggerHaptic(10);
        this.bus.emit('settings:changed');
        this.renderActiveTab(true);
      } else if (action === 'replay-ftue') {
        this.state.settings.ftueCompleted = false;
        this.state.settings.ftueStep = 0;
        soundEngine.playUiClick();
        soundEngine.triggerHaptic(10);
        this.bus.emit('ftue:advance', { step: 0, completed: false });
        this.bus.emit('settings:changed');
        this.renderStageOverlay();
        this.showToast('Hızlı başlangıç ipuçları tekrar açıldı.', 'info');
      } else if (action === 'set-quality') {
        this.state.settings.quality = btn.dataset.val as QualityPreset;
        soundEngine.playUiClick();
        soundEngine.triggerHaptic(10);
        this.bus.emit('settings:changed');
        this.renderActiveTab(true);
      } else if (action === 'set-timelock') {
        this.state.settings.timeLock = btn.dataset.val as TimeLockMode;
        soundEngine.playUiClick();
        soundEngine.triggerHaptic(10);
        this.bus.emit('settings:changed');
        this.renderActiveTab(true);
      } else if (action === 'set-night-light-tone') {
        const tone: NightLightTone = btn.dataset.val === 'cool' ? 'cool' : 'warm';
        this.state.settings.nightLightTone = tone;
        soundEngine.playUiClick();
        soundEngine.triggerHaptic(10);
        this.bus.emit('settings:changed');
        this.bus.emit('state:changed');
        this.renderActiveTab(true);
        this.showToast(
          tone === 'cool' ? 'Soğuk LED gece aydınlatması seçildi' : 'Sıcak Sarı gece aydınlatması seçildi',
          'info'
        );
      } else if (action === 'toggle-god-mode') {
        const nextEnabled = !this.state.settings.godMode;
        this.state.settings.godMode = nextEnabled;
        if (nextEnabled) {
          const cap = getMaxFuelCapacity(this.state);
          for (const ft of FUEL_TYPE_LIST) {
            this.state.fuels[ft] = cap;
          }
          if (this.state.supplies) {
            for (const sid of SUPPLY_IDS) {
              this.state.supplies[sid] = 100;
            }
          }
        }
        soundEngine.playUiClick();
        soundEngine.triggerHaptic(nextEnabled ? [10, 18, 10] : 10);
        this.bus.emit('godMode:changed', { enabled: nextEnabled });
        this.bus.emit('settings:changed');
        this.bus.emit('state:changed');
        this.callbacks.onManualSave();
        this.renderTopHud();
        this.renderActiveTab(true);
        this.showToast(
          nextEnabled
            ? 'God Mode açıldı! Tüm yükseltmeler ve yakıtlar sınırsız.'
            : 'God Mode kapatıldı. Normal ekonomi aktif.',
          nextEnabled ? 'gold' : 'info'
        );
      } else if (action === 'select-decor-slot') {
        const slotId = btn.dataset.id as DecorSlotId | undefined;
        if (slotId && DECOR_SLOT_DEFS[slotId]) {
          this.selectedDecorSlotId = slotId;
          soundEngine.playUiClick();
          soundEngine.triggerHaptic(8);
          this.renderActiveTab(true);
        }
      } else if (action === 'place-decor') {
        const decorId = btn.dataset.id as DecorationId | undefined;
        if (!decorId || !DECORATION_DEFS[decorId]) return;
        const slot = DECOR_SLOT_DEFS[this.selectedDecorSlotId];
        const def = DECORATION_DEFS[decorId];
        const res = buyOrPlaceDecoration(this.state, this.selectedDecorSlotId, decorId);
        if (res.ok) {
          soundEngine.playUpgradeBuy();
          soundEngine.triggerHaptic(12);
          this.bus.emit('decor:changed', { slotId: this.selectedDecorSlotId, decorId });
          this.bus.emit('state:changed');
          this.callbacks.onManualSave();
          this.renderActiveTab(true);
          this.showToast(`${def.name} yerleştirildi (${slot.label})!`, 'success');
        } else {
          soundEngine.playError();
          this.showToast(res.reason ?? 'Dekorasyon yerleştirilemedi.', 'warn');
        }
      } else if (action === 'remove-decor') {
        const slotId = (btn.dataset.id as DecorSlotId | undefined) ?? this.selectedDecorSlotId;
        if (!slotId || !DECOR_SLOT_DEFS[slotId]) return;
        const prevDecorId = this.state.decorations?.[slotId];
        const removed = removeDecoration(this.state, slotId);
        if (removed) {
          soundEngine.playUiClick();
          soundEngine.triggerHaptic(10);
          this.bus.emit('decor:changed', { slotId, decorId: null });
          this.bus.emit('state:changed');
          this.callbacks.onManualSave();
          this.renderActiveTab(true);
          const slotLabel = DECOR_SLOT_DEFS[slotId].label;
          const decorName =
            prevDecorId && DECORATION_DEFS[prevDecorId] ? DECORATION_DEFS[prevDecorId].name : 'Dekorasyon';
          this.showToast(`${decorName} kaldırıldı (${slotLabel}).`, 'info');
        }
      } else if (action === 'set-flag-style') {
        const raw = btn.dataset.val as FlagStyle | undefined;
        const found = FLAG_STYLES.find((f) => f.id === raw);
        if (found) {
          this.state.settings.flagStyle = found.id;
          soundEngine.playUiClick();
          soundEngine.triggerHaptic(10);
          this.bus.emit('flag:changed', { flagStyle: found.id });
          this.bus.emit('settings:changed');
          this.callbacks.onManualSave();
          this.renderActiveTab(true);
          this.showToast(`Bayrak stili: ${found.label}`, 'success');
        }
      } else if (action === 'set-weather') {
        this.state.settings.weatherMode = btn.dataset.val as WeatherMode;
        soundEngine.playUiClick();
        soundEngine.triggerHaptic(10);
        this.bus.emit('settings:changed');
        this.renderActiveTab(true);
      } else if (action === 'set-speed') {
        this.state.settings.gameSpeed = Number(btn.dataset.val) === 1.5 ? (1.5 as GameSpeed) : (1 as GameSpeed);
        soundEngine.playUiClick();
        soundEngine.triggerHaptic(10);
        this.bus.emit('settings:changed');
        this.renderActiveTab(true);
      } else if (action === 'set-orientation') {
        const mode = btn.dataset.val === 'portrait' ? 'portrait' : 'auto';
        if (mode !== this.state.settings.orientationMode) {
          this.state.settings.orientationMode = mode;
          this.applyDisplayPreferences();
          soundEngine.playUiClick();
          soundEngine.triggerHaptic(10);
          this.bus.emit('settings:changed');
          this.renderActiveTab(true);
          window.dispatchEvent(new Event('resize'));
        }
      } else if (action === 'toggle-sound-setting') {
        const s = this.state.settings;
        s.soundEnabled = !s.soundEnabled;
        soundEngine.configure(s.soundEnabled, s.soundVolume, s.ambientVolume, s.hapticsEnabled);
        if (s.soundEnabled) soundEngine.playUiClick();
        soundEngine.triggerHaptic(10);
        this.bus.emit('settings:changed');
        this.renderTopHud();
        this.renderActiveTab(true);
      } else if (action === 'toggle-haptics-setting') {
        const s = this.state.settings;
        s.hapticsEnabled = !s.hapticsEnabled;
        soundEngine.configure(s.soundEnabled, s.soundVolume, s.ambientVolume, s.hapticsEnabled);
        soundEngine.playUiClick();
        if (s.hapticsEnabled) soundEngine.triggerHaptic(10);
        this.bus.emit('settings:changed');
        this.renderActiveTab(true);
      } else if (action === 'toggle-motion-setting') {
        this.state.settings.reduceMotion = !this.state.settings.reduceMotion;
        this.applyDisplayPreferences();
        soundEngine.playUiClick();
        soundEngine.triggerHaptic(10);
        this.bus.emit('settings:changed');
        this.renderActiveTab(true);
      } else if (action === 'select-brand-color') {
        const colorId = btn.dataset.brandColor as BrandColorId | undefined;
        if (!colorId || !BRAND_COLOR_THEMES[colorId]) return;
        const theme = getBrandColorTheme(colorId);
        const res = selectOrBuyBrandColor(this.state, colorId);
        if (res.ok) {
          if (res.purchased) {
            soundEngine.playUpgradeBuy();
          } else {
            soundEngine.playUiClick();
          }
          soundEngine.triggerHaptic(10);
          this.renderTopHud();
          this.bus.emit('station:brandColorChanged', { brandColor: colorId });
          this.bus.emit('state:changed');
          this.renderActiveTab(true);
          this.showToast(`${theme.name} uygulandı`, 'success');
        } else {
          soundEngine.playError();
          this.showToast(`${theme.name} için ${formatTL(theme.cost)} gerekiyor.`, 'warn');
        }
      } else if (action === 'save-station-name') {
        const input = this.tabContentEl.querySelector<HTMLInputElement>('#settings-station-name');
        const nextName = normalizeStationName(input?.value ?? '');
        if (nextName) {
          this.state.stationName = nextName;
          soundEngine.playUpgradeBuy();
          soundEngine.triggerHaptic(10);
          this.bus.emit('station:nameChanged', nextName);
          this.showToast(`İstasyon tabelası "${nextName}" olarak güncellendi.`, 'success');
          this.callbacks.onManualSave();
          this.renderTopHud();
        } else {
          soundEngine.playError();
          this.showToast('İstasyon adı en az 2 karakter olmalı.', 'warn');
        }
      } else if (action === 'export-save-code') {
        const code = exportSaveCode(extractSaveData(this.state));
        soundEngine.playUiClick();
        soundEngine.triggerHaptic(10);
        void (async () => {
          try {
            if (navigator.clipboard?.writeText) {
              await navigator.clipboard.writeText(code);
              this.showToast('Kayıt kodu panoya kopyalandı!', 'success');
              return;
            }
            throw new Error('Clipboard unavailable');
          } catch {
            this.showToast('Pano erişilemedi — kodu elle kopyalayabilirsiniz.', 'warn');
            this.openImportDialog(code, true);
          }
        })();
      } else if (action === 'open-import-dialog') {
        soundEngine.playUiClick();
        soundEngine.triggerHaptic(10);
        this.openImportDialog('', false);
      } else if (action === 'manual-save') {
        soundEngine.playUiClick();
        soundEngine.triggerHaptic(10);
        this.callbacks.onManualSave();
        this.showToast('Oyun ilerlemesi güvenle kaydedildi.', 'success');
      } else if (action === 'reset-save') {
        soundEngine.triggerHaptic(10);
        this.openConfirmDialog(
          'Kaydı sıfırla',
          'Diğer oyunun kaydı korunacak. İstasyonunuzdaki tüm yükseltmeler, personel, tesisler, başarımlar ve istatistikler kalıcı olarak silinecek ve oyun baştan başlayacak. Emin misin?',
          'Evet, Sıfırla',
          true,
          () => {
            this.callbacks.onHardReset();
          }
        );
      }
    });

    // Live range sliders for SFX and ambience volume
    this.tabContentEl.addEventListener('input', (e) => {
      const target = e.target as HTMLInputElement;
      if (target.id === 'settings-volume-slider' || target.id === 'settings-ambient-slider') {
        const pct = Math.max(0, Math.min(100, Math.round(Number(target.value))));
        const vol = pct / 100;
        target.style.setProperty('--attr-min', target.min || '0');
        target.style.setProperty('--attr-max', target.max || '100');
        target.style.setProperty('--control-value', String(pct));
        target.setAttribute('aria-valuetext', `%${pct}`);

        const s = this.state.settings;
        if (target.id === 'settings-volume-slider') {
          s.soundVolume = vol;
          if (vol > 0 && !s.soundEnabled) s.soundEnabled = true;
          const label = this.tabContentEl.querySelector('#settings-volume-val');
          if (label) label.textContent = `%${pct}`;
        } else {
          s.ambientVolume = vol;
          if (vol > 0 && !s.soundEnabled) s.soundEnabled = true;
          const label = this.tabContentEl.querySelector('#settings-ambient-val');
          if (label) label.textContent = `%${pct}`;
        }

        soundEngine.configure(s.soundEnabled, s.soundVolume, s.ambientVolume, s.hapticsEnabled);
        this.renderTopHud();
      }
    });

    this.tabContentEl.addEventListener('change', (e) => {
      const target = e.target as HTMLInputElement;
      if (target.id === 'gallery-group') {
        this.gallery.change('group', target.value);
        this.renderActiveTab(true);
        return;
      }
      if (target.id === 'settings-volume-slider' || target.id === 'settings-ambient-slider') {
        this.bus.emit('settings:changed');
      }
    });

    // Start overlay submission
    this.startOverlayEl.addEventListener('submit', (e) => {
      e.preventDefault();
      soundEngine.unlock();
      soundEngine.playUpgradeBuy();
      const input = this.startOverlayEl.querySelector<HTMLInputElement>('#start-station-name');
      const typed = (input?.value ?? this.state.stationName).trim().slice(0, 24) || 'Yıldız Petrol';
      this.callbacks.onStartGame(typed);
      this.renderStartOverlay();
      this.renderAll(true);
    });
  }

  public renderAll(forceTab = false): void {
    this.renderStartOverlay();
    this.renderTopHud();
    this.renderStageOverlay();
    this.renderDecisionCard();
    this.renderTabBar();
    if (this.modalOpen) {
      this.renderActiveTab(forceTab);
      this.renderStationLiveTimers();
    }
  }

  private renderServiceStatus(): void {
    const s=this.state, c=s.serviceCenter;
    for(const el of this.tabContentEl.querySelectorAll<HTMLElement>('[data-service-status]')){
      const id=el.dataset.serviceStatus;
      let text='Müşteri bekleniyor';
      if(id==='office'){
        text=c ? `Servis · ${c.jobs.length} araç avluda · Bugün ${c.today.count} işlem · ${formatTL(c.today.sales)}` : 'Servis avlusunu incele';
      } else if(id==='tire' && c?.tireProgress){
        const [name,seconds]=tireTasks[c.tire];
        text=`${name} · ${Math.ceil((1-c.tireProgress)*seconds/getFacilityServiceSpeedMultiplier(s))} sn · ${formatTL(tireQuote(s,c.tire))}`;
      } else if(id==='vip' && c?.vipProgress){
        text=`${vipTasks[c.vip]} · ${Math.ceil((1-c.vipProgress)*vipSeconds[c.vip])} sn`;
      } else if(c){
        const last=id==='vip'?c.lastVip:c.lastTire;
        if(last)text='Son işlem tamamlandı · +'+formatTL(last);
      }
      if(text!==el.textContent)el.textContent=text;
    }
  }

  public renderStartOverlay(): void {
    const visible = !this.state.started;
    if (!visible) {
      if (this.lastStartVisible) {
        this.startOverlayEl.classList.add('is-hidden');
        this.lastStartVisible = false;
      }
      return;
    }

    this.lastStartVisible = true;
    this.startOverlayEl.classList.remove('is-hidden');

    const hasProgress = this.state.hasExistingSave || this.state.stats.carsServed > 0 || this.state.stats.totalEarned > 0;
    const unlockedFacs = Object.values(this.state.facilities).filter((lvl) => lvl > 0).length;
    const starFormatted = getEffectiveStarRating(this.state)
      .toFixed(1)
      .replace('.', ',');
    const marketShareRounded = Math.round(this.state.competitor.marketShare);

    this.startOverlayEl.innerHTML = `
      <div class="start-card">
        <div class="start-brand">
          <div class="start-emblem">${iconSvg('pump', 30)}</div>
          <div>
            <p class="start-kicker">3D AKARYAKIT YÖNETİM SİMÜLASYONU</p>
            <h1 class="start-title">Petrol Ofisi Tycoon</h1>
          </div>
        </div>

        ${
          hasProgress
            ? `
          <div class="start-resume-box">
            <div class="start-resume-summary">
              <div class="start-summary-chip">
                <span>Kasa</span>
                <strong>${formatTL(this.state.cash)}</strong>
              </div>
              <div class="start-summary-chip is-gold">
                <span>Yıldız</span>
                <strong>${iconSvg('star', 13)} ${starFormatted}</strong>
              </div>
              <div class="start-summary-chip">
                <span>Pazar Payı</span>
                <strong>%${marketShareRounded}</strong>
              </div>
            </div>
            <div class="start-resume-grid">
              <div><span>Araç</span><strong>${this.state.stats.carsServed}</strong></div>
              <div><span>Pompa</span><strong>${this.state.upgrades.pumps}/${getMaxPumpsAllowed(this.state)}</strong></div>
              <div><span>Tesis</span><strong>${unlockedFacs}/5</strong></div>
              <div><span>Ciro</span><strong>${formatTL(this.state.stats.totalEarned)}</strong></div>
            </div>
            <div class="start-fuel-strip">
              ${FUEL_TYPE_LIST.map(
                (ft) =>
                  `<span class="start-fuel-item"><span class="fuel-dot fuel-dot-${ft}"></span>${FUEL_TYPES[ft].short}: <strong>${formatLiters(this.state.fuels[ft])}</strong></span>`
              ).join('')}
            </div>
            ${
              this.state.offlineEarnedPending > 0
                ? `<div class="offline-pill">${iconSvg('sparkle', 16)} <span>Yokluğunda (${formatDuration(this.state.offlineAwaySec)}) <strong>+${formatTL(this.state.offlineEarnedPending)}</strong> kazanıldı!</span></div>`
                : ''
            }
          </div>
        `
            : `
          <p class="start-subtitle">
            Tek bir pompa ile başla; 3 yakıt borsası, ekibin, yan tesisler ve sadakat kulübü ile bölgenin en gözde akaryakıt istasyonunu kur.
          </p>
        `
        }

        <form class="start-form">
          <label class="field-label" for="start-station-name">İstasyon Tabelası Adı</label>
          <input
            id="start-station-name"
            class="text-input"
            type="text"
            maxlength="24"
            autocomplete="off"
            value="${escapeHtml(this.state.stationName)}"
            placeholder="Örn. Yıldız Petrol"
          />
          <button type="submit" class="btn btn-primary btn-start">
            ${iconSvg('play', 20)}
            <span>${hasProgress ? 'İstasyonu Yönetmeye Devam Et' : 'İstasyonu Aç ve Başla'}</span>
          </button>
        </form>
      </div>
    `;
  }

  private renderTopHud(): void {
    const maxFuel = Math.max(1, getMaxFuelCapacity(this.state));
    const urgentTarget = getUrgentTankTarget(this.state);
    const quote = getTankerRefillQuote(this.state, urgentTarget);
    const passive = getPassiveIncomePerSec(this.state);

    const anyLow = FUEL_TYPE_LIST.some((ft) => this.state.fuels[ft] / maxFuel < 0.28);
    const anyCheap = FUEL_TYPE_LIST.some((ft) => this.state.marketTiers[ft] === 'cheap');
    const targetShort = urgentTarget === 'all' ? 'Tümü' : FUEL_TYPES[urgentTarget].short;
    const targetFull = urgentTarget === 'all' ? 'Tüm depolar' : FUEL_TYPES[urgentTarget].label;

    const god = isGodMode(this.state);
    let tankerLabel = god ? '₺0' : 'Dolu';
    let tankerAria = god ? 'God Mode: Yakıt depoları sınırsız ve ücretsiz (₺0)' : 'Tüm yakıt depoları dolu';
    let tankerDisabled = true;
    let tankerClass = god ? 'tanker-btn is-god' : 'tanker-btn';
    if (this.state.tankerActive) {
      tankerLabel = this.state.tankerStage === 'refilling' ? 'Doluyor' : 'Yolda';
      tankerAria = this.state.tankerStage === 'refilling' ? 'Tanker dolum yapıyor' : 'Tanker yolda';
      tankerDisabled = true;
      tankerClass = 'tanker-btn is-active';
    } else if (quote.affordableLiters > 0) {
      tankerDisabled = false;
      if (god) {
        tankerLabel = `${targetShort} ₺0`;
        tankerAria = `${targetFull} tankeri çağır (God Mode: ₺0)`;
      } else if (quote.isEmergencyFree) {
        tankerLabel = `Acil ${targetShort}`;
        tankerAria = `Acil ücretsiz ${targetFull} tankeri çağır`;
      } else {
        tankerLabel = `${targetShort} ${formatTL(quote.actualCost)}`;
        tankerAria = `${targetFull} tankeri çağır (${formatTL(quote.actualCost)})`;
      }
      if (!god && (anyLow || anyCheap || this.state.activeEvent?.id === 'tanker_discount')) {
        tankerClass = 'tanker-btn is-highlight';
      }
    } else if (!god && quote.missingLiters >= 15) {
      tankerLabel = `${targetShort} ${formatTL(quote.fullCost)}`;
      tankerAria = `${targetFull} tankeri için yetersiz bakiye (${formatTL(quote.fullCost)})`;
      tankerDisabled = true;
    }

    const q = <T extends HTMLElement>(bind: string) => this.topHudEl.querySelector<T>(`[data-bind="${bind}"]`);
    const brandIconEl = q('brand-icon');
    if (brandIconEl) {
      brandIconEl.style.background = getBrandColorTheme(this.state.brandColor).primaryHex;
    }
    const nameEl = q('station-name');
    if (nameEl) nameEl.textContent = this.state.stationName;

    const shareVal = Math.round(this.state.competitor.marketShare);
    const isPriceWar = this.state.competitor.priceWarActive;
    const sharePillEl = q('share-pill');
    const shareValEl = q('share-val');
    const shareWarIconEl = q('share-war-icon');
    if (shareValEl) shareValEl.textContent = `Pazar %${shareVal}`;
    if (shareWarIconEl) shareWarIconEl.hidden = !isPriceWar;
    if (sharePillEl) {
      sharePillEl.className = isPriceWar
        ? 'hud-share-pill is-war'
        : shareVal >= 60
          ? 'hud-share-pill is-strong'
          : 'hud-share-pill';
      const label = isPriceWar
        ? `Pazar payı %${shareVal} — Rakip fiyat savaşı aktif (${Math.ceil(this.state.competitor.priceWarRemainingSec)}sn)`
        : `Bölge pazar payı %${shareVal}`;
      sharePillEl.title = label;
      sharePillEl.setAttribute('aria-label', label);
    }

    const starVal = getEffectiveStarRating(this.state);
    const starFormatted = starVal.toFixed(1).replace('.', ',');
    const starTextEl = q('star-rating');
    if (starTextEl) starTextEl.textContent = starFormatted;
    const starPillEl = q('star-pill');
    if (starPillEl) {
      const tone = starVal >= 4.0 ? 'is-gold' : starVal >= 3.0 ? 'is-neutral' : 'is-low';
      starPillEl.className = `hud-star-pill ${tone}`;
      const airWaterBonus = getAirWaterReputationBonus(this.state);
      const label =
        airWaterBonus > 0
          ? `İstasyon yıldız puanı ${starFormatted} (Hava & Su +${airWaterBonus.toFixed(2).replace('.', ',')})`
          : `İstasyon yıldız puanı ${starFormatted}`;
      starPillEl.title = label;
      starPillEl.setAttribute('aria-label', label);
    }
    const cashEl = q('cash');
    if (cashEl) {
      cashEl.textContent = god ? '∞' : formatTL(this.state.cash);
      cashEl.classList.toggle('is-god', god);
      cashEl.title = god ? 'God Mode: Sınırsız Bakiye' : '';
    }
    const godBadgeEl = q('god-badge');
    if (godBadgeEl) godBadgeEl.hidden = !god;
    const rateEl = q('passive-rate');
    if (rateEl) rateEl.textContent = formatRateTL(passive);

    for (const ft of FUEL_TYPE_LIST) {
      const stock = god ? maxFuel : this.state.fuels[ft];
      const pct = god ? 100 : Math.max(0, Math.min(100, (stock / maxFuel) * 100));
      const isLow = !god && pct < 22;
      const miniEl = q(`fuel-mini-${ft}`);
      if (miniEl) {
        miniEl.classList.toggle('is-low', isLow);
        const label = god
          ? `${FUEL_TYPES[ft].label}: Sınırsız (God Mode)`
          : `${FUEL_TYPES[ft].label}: ${formatLiters(stock)} / ${maxFuel} L`;
        miniEl.title = label;
        miniEl.setAttribute('aria-label', label);
        miniEl.setAttribute('aria-valuenow', String(Math.round(pct)));
      }
      const valEl = q(`fuel-val-${ft}`);
      if (valEl) valEl.textContent = `%${Math.round(pct)}`;
      const fillEl = q(`fuel-fill-${ft}`);
      if (fillEl) {
        fillEl.classList.toggle('is-low', isLow);
        fillEl.style.width = `${pct.toFixed(1)}%`;
      }
    }

    const tankerBtn = q<HTMLButtonElement>('tanker-btn');
    if (tankerBtn) {
      tankerBtn.className = tankerClass;
      tankerBtn.disabled = tankerDisabled;
      tankerBtn.title = tankerAria;
      tankerBtn.setAttribute('aria-label', tankerAria);
    }
    const tankerLbl = q('tanker-label');
    if (tankerLbl) tankerLbl.textContent = tankerLabel;

    this.syncThemeToggleButton(this.resolveEffectiveTheme());

    if (this.lastSoundIconState !== this.state.settings.soundEnabled) {
      this.lastSoundIconState = this.state.settings.soundEnabled;
      const soundBtn = q<HTMLButtonElement>('sound-btn');
      if (soundBtn) {
        soundBtn.innerHTML = iconSvg(this.state.settings.soundEnabled ? 'volumeOn' : 'volumeOff', 19);
        soundBtn.setAttribute('aria-label', this.state.settings.soundEnabled ? 'Sesi kapat' : 'Sesi aç');
      }
    }
  }

  private renderStageOverlay(): void {
    const isNight = this.state.dayTimeHours >= 19.5 || this.state.dayTimeHours < 6.0;
    const isRain = this.state.activeWeather === 'rain';
    const weatherIcon = isRain ? 'rain' : isNight ? 'moon' : 'sun';
    const weatherLabel = isRain ? 'Yağmurlu' : isNight ? 'Gece' : 'Gündüz';

    const q = <T extends HTMLElement>(bind: string) => this.stageOverlayEl.querySelector<T>(`[data-bind="${bind}"]`);

    if (this.lastWeatherIconName !== weatherIcon) {
      this.lastWeatherIconName = weatherIcon;
      const el = q('weather-icon');
      if (el) el.innerHTML = iconSvg(weatherIcon, 14);
    }
    const season = getCurrentSeason(this.state);
    const cwEl = q('clock-weather');
    if (cwEl) cwEl.textContent = `${season.label} • ${formatClock(this.state.dayTimeHours)} • ${weatherLabel}`;

    const marketSummaryParts: string[] = [];
    for (const ft of FUEL_TYPE_LIST) {
      const tier = this.state.marketTiers[ft];
      const market = FUEL_MARKET_TIERS[tier];
      const shortCode = tier === 'cheap' ? 'U' : tier === 'expensive' ? 'P' : 'N';
      const chip = q(`env-mkt-${ft}`);
      if (chip) {
        chip.textContent = `${FUEL_TYPES[ft].short}:${shortCode}`;
        chip.className = `env-mkt-chip market-${market.id}`;
        chip.title = `${FUEL_TYPES[ft].label}: ${market.label}`;
      }
      marketSummaryParts.push(`${FUEL_TYPES[ft].label} ${market.label}`);
    }
    const marketWrap = q('market-wrap');
    if (marketWrap) {
      marketWrap.setAttribute('aria-label', `Borsa: ${marketSummaryParts.join(', ')}`);
    }

    // Mission pill
    const mission = getActiveMission(this.state);
    const missionPill = q('mission-pill');
    if (missionPill) {
      if (!mission) {
        missionPill.hidden = true;
      } else {
        missionPill.hidden = false;
        missionPill.classList.toggle('is-ready', mission.completed);
        const titleEl = q('mission-title');
        if (titleEl) titleEl.textContent = mission.def.title;
        const claimBtn = q<HTMLButtonElement>('mission-claim');
        const progRow = q('mission-prog-row');
        if (claimBtn && progRow) {
          if (mission.completed) {
            const reward = Math.round(mission.def.reward * getBranchMultiplier(this.state));
            claimBtn.hidden = false;
            claimBtn.textContent = `Ödül Al +${formatTL(reward)}`;
            progRow.hidden = true;
          } else {
            claimBtn.hidden = true;
            progRow.hidden = false;
            const fill = q('mission-bar-fill');
            if (fill) fill.style.width = `${(mission.ratio * 100).toFixed(0)}%`;
            const count = q('mission-count');
            if (count) count.textContent = `${mission.current}/${mission.def.target}`;
          }
        }
      }
    }

    // Active dynamic event banner
    const activeEv = this.state.activeEvent;
    const evDef = activeEv ? DYNAMIC_EVENTS[activeEv.id] : null;
    const evBanner = q('event-banner');
    if (evBanner) {
      if (evDef && activeEv) {
        evBanner.hidden = false;
        evBanner.style.setProperty('--ev-accent', evDef.accent);
        if (this.lastEventIconName !== evDef.icon) {
          this.lastEventIconName = evDef.icon;
          const ic = q('event-icon');
          if (ic) ic.innerHTML = iconSvg(evDef.icon, 16);
        }
        const t = q('event-title');
        if (t) t.textContent = evDef.title;
        const tm = q('event-timer');
        if (tm) tm.textContent = `${Math.ceil(activeEv.remainingSec)}sn`;
        const sub = q('event-sub');
        if (sub) sub.textContent = evDef.subtitle;
        const pct = Math.max(0, Math.min(100, (activeEv.remainingSec / activeEv.durationSec) * 100));
        const bf = q('event-bar-fill');
        if (bf) bf.style.width = `${pct.toFixed(1)}%`;
      } else {
        evBanner.hidden = true;
      }
    }

    // Active fleet contract pill
    const contract = this.state.activeContract;
    const contractPill = q('contract-pill');
    if (contractPill) {
      if (!contract) {
        contractPill.hidden = true;
      } else {
        contractPill.hidden = false;
        contractPill.classList.toggle('is-urgent', contract.remainingSec <= 20);
        const cur = Math.min(contract.target, Math.floor(contract.progress));
        const unit = contract.metric === 'liters' ? ' L' : '';
        const pct = Math.max(0, Math.min(100, (contract.progress / Math.max(1, contract.target)) * 100));
        const ct = q('contract-pill-title');
        if (ct) ct.textContent = contract.title;
        const ctm = q('contract-pill-timer');
        if (ctm) ctm.textContent = `${Math.ceil(contract.remainingSec)}sn`;
        const cc = q('contract-pill-count');
        if (cc) cc.textContent = `${cur}/${contract.target}${unit}`;
        const cbf = q('contract-pill-bar-fill');
        if (cbf) cbf.style.width = `${pct.toFixed(1)}%`;
      }
    }

    // Persistent FTUE (<5s onboarding) non-blocking hint bar
    const ftueBar = q('ftue-bar');
    if (ftueBar) {
      const showFtue = this.state.started && !this.state.settings.ftueCompleted;
      ftueBar.hidden = !showFtue;
      if (showFtue) {
        const stepIdx = Math.max(0, Math.min(FTUE_HINTS.length - 1, Math.floor(this.state.settings.ftueStep)));
        if (this.lastFtueStepRendered !== stepIdx) {
          this.lastFtueStepRendered = stepIdx;
          const ftueText = q('ftue-text');
          if (ftueText) ftueText.textContent = FTUE_HINTS[stepIdx];
        }
      }
    }

  }

  private renderDecisionCard(): void {
    const decision = this.state.pendingDecision;
    if (!decision) {
      this.decisionCardEl.hidden = true;
      document.body.classList.remove('has-decision-card');
      document.documentElement.style.removeProperty('--decision-dock-h');
      return;
    }

    this.decisionCardEl.hidden = false;
    document.body.classList.add('has-decision-card');
    this.decisionCardEl.classList.toggle('is-urgent', decision.remainingSec <= 6);
    requestAnimationFrame(() => {
      if (!this.decisionCardEl.hidden) {
        const h = Math.max(120, Math.ceil(this.decisionCardEl.offsetHeight));
        document.documentElement.style.setProperty('--decision-dock-h', `${h}px`);
      }
    });

    const q = <T extends HTMLElement>(bind: string) =>
      this.decisionCardEl.querySelector<T>(`[data-bind="${bind}"]`);

    if (this.lastDecisionIconName !== decision.icon) {
      this.lastDecisionIconName = decision.icon;
      const ic = q('decision-icon');
      if (ic) ic.innerHTML = iconSvg(decision.icon, 18);
    }

    const titleEl = q('decision-title');
    if (titleEl && titleEl.textContent !== decision.title) titleEl.textContent = decision.title;
    const bodyEl = q('decision-body');
    if (bodyEl && bodyEl.textContent !== decision.body) bodyEl.textContent = decision.body;
    const timerEl = q('decision-timer');
    if (timerEl) timerEl.textContent = `${Math.ceil(decision.remainingSec)}sn`;

    const pct = Math.max(0, Math.min(100, (decision.remainingSec / Math.max(1, decision.durationSec)) * 100));
    const fillEl = q('decision-bar-fill');
    if (fillEl) fillEl.style.width = `${pct.toFixed(1)}%`;

    for (let i = 0; i < 2; i += 1) {
      const opt = decision.options[i];
      const btn = q<HTMLButtonElement>(`decision-opt-${i}`);
      if (btn && btn.dataset.optionId !== opt.id) {
        btn.dataset.optionId = opt.id;
      }
      const lbl = q(`decision-opt-label-${i}`);
      if (lbl && lbl.textContent !== opt.label) lbl.textContent = opt.label;
      const eff = q(`decision-opt-effect-${i}`);
      if (eff && eff.textContent !== opt.effectSummary) eff.textContent = opt.effectSummary;
    }
  }

  private renderStationLiveTimers(): void {
    if(this.modalOpen && (this.state.activeTab==='facilities'||this.state.activeTab==='station'))this.renderServiceStatus();
    if (!this.modalOpen) return;
    if (this.state.activeTab === 'station') {
      const c = this.state.activeContract;
      if (c) {
        const timerEl = this.tabContentEl.querySelector<HTMLElement>('[data-bind="active-contract-timer"]');
        if (timerEl) timerEl.textContent = `${Math.ceil(c.remainingSec)}sn`;
        const cur = Math.min(c.target, Math.floor(c.progress));
        const unit = c.metric === 'liters' ? ' L' : '';
        const countEl = this.tabContentEl.querySelector<HTMLElement>('[data-bind="active-contract-count"]');
        if (countEl) countEl.textContent = `${cur}/${c.target}${unit}`;
        const barEl = this.tabContentEl.querySelector<HTMLElement>('[data-bind="active-contract-bar-fill"]');
        if (barEl) {
          const pct = Math.max(0, Math.min(100, (c.progress / Math.max(1, c.target)) * 100));
          barEl.style.width = `${pct.toFixed(1)}%`;
        }
      }
      if (this.state.contractBuffSec > 0) {
        const buffEl = this.tabContentEl.querySelector<HTMLElement>('[data-bind="contract-buff-timer"]');
        if (buffEl) buffEl.textContent = `${Math.ceil(this.state.contractBuffSec)}sn`;
      }

      const comp = this.state.competitor;
      const youPct = Math.max(15, Math.min(92, comp.marketShare));
      const rivalPct = Math.max(0, 100 - youPct);
      const youValEl = this.tabContentEl.querySelector<HTMLElement>('[data-bind="market-share-val"]');
      if (youValEl) youValEl.textContent = `%${youPct.toFixed(1).replace('.', ',')}`;
      const rivalValEl = this.tabContentEl.querySelector<HTMLElement>('[data-bind="rival-share-val"]');
      if (rivalValEl) rivalValEl.textContent = `%${rivalPct.toFixed(1).replace('.', ',')}`;
      const youBarEl = this.tabContentEl.querySelector<HTMLElement>('[data-bind="market-share-bar-you"]');
      if (youBarEl) youBarEl.style.width = `${youPct.toFixed(1)}%`;
      if (comp.priceWarActive) {
        const warTimer = this.tabContentEl.querySelector<HTMLElement>('[data-bind="price-war-timer"]');
        if (warTimer) warTimer.textContent = `${Math.ceil(comp.priceWarRemainingSec)}sn`;
      }
      if (comp.activeCampaign) {
        const campTimer = this.tabContentEl.querySelector<HTMLElement>('[data-bind="active-campaign-timer"]');
        if (campTimer) campTimer.textContent = `${Math.ceil(comp.activeCampaign.remainingSec)}sn`;
        const campBar = this.tabContentEl.querySelector<HTMLElement>('[data-bind="active-campaign-bar-fill"]');
        if (campBar) {
          const pct = Math.max(
            0,
            Math.min(100, (comp.activeCampaign.remainingSec / Math.max(1, comp.activeCampaign.durationSec)) * 100)
          );
          campBar.style.width = `${pct.toFixed(1)}%`;
        }
      }
      return;
    }

    if (this.state.activeTab === 'staff') {
      const effPct = Math.round(getStaffEfficiencyMultiplier(this.state) * 100);
      const effEl = this.tabContentEl.querySelector<HTMLElement>('[data-bind="staff-eff-val"]');
      if (effEl) effEl.textContent = `Ekip Verimi %${effPct}`;
      return;
    }

    if (this.state.activeTab === 'facilities' && !this.selectedShopId) {
      const god = isGodMode(this.state);
      for (const sid of SUPPLY_IDS) {
        const pct = god ? 100 : Math.max(0, Math.min(100, Math.round(this.state.supplies?.[sid] ?? 100)));
        const tone = god || pct >= 50 ? 'tone-ok' : pct >= 20 ? 'tone-warn' : 'tone-danger';
        const valEl = this.tabContentEl.querySelector<HTMLElement>(`[data-bind="supply-pct-${sid}"]`);
        if (valEl) valEl.textContent = god ? '%100 GOD' : `%${pct}`;
        const barEl = this.tabContentEl.querySelector<HTMLElement>(`[data-bind="supply-bar-${sid}"]`);
        if (barEl) {
          barEl.style.width = `${pct}%`;
          barEl.className = `fuel-bar-fill ${tone}`;
        }
      }
    }
  }

  private showZReportModal(report: DailyZReport): void {
    this.activeZReport = report;
    const isProfit = report.netProfit >= 0;
    const netText = `${isProfit ? '+' : '-'}${formatTL(Math.abs(report.netProfit))}`;
    const staffSalary = Math.max(0, Math.round(report.staffSalaryExpense ?? 0));
    const shiftPremium = Math.max(0, Math.round(report.shiftPremiumExpense ?? 0));
    const otherExpenses = Math.max(0, Math.round(report.expenseTotal - staffSalary - shiftPremium));
    this.zReportOverlayEl.innerHTML = `
      <article class="z-report-card" data-card-id="z-report-modal" role="dialog" aria-modal="true" aria-labelledby="z-report-title">
        <div class="z-report-head">
          <div class="z-report-title-wrap">
            <span class="z-report-icon">${iconSvg('clipboard', 19)}</span>
            <div>
              <span class="z-report-kicker">GÜN SONU Z-RAPORU</span>
              <h2 id="z-report-title" class="z-report-title">Gün ${report.dayNumber} Özeti</h2>
            </div>
          </div>
          <span class="z-report-day-pill">Gün #${report.dayNumber}</span>
        </div>

        <div class="z-report-kpi-grid">
          <div class="z-report-kpi">
            <span>Hizmet Edilen Araç</span>
            <strong>${report.carsServed}</strong>
          </div>
          <div class="z-report-kpi">
            <span>EV Şarj</span>
            <strong>${report.evCharged}</strong>
          </div>
          <div class="z-report-kpi">
            <span>Satılan Yakıt</span>
            <strong>${formatLiters(report.litersSold)}</strong>
          </div>
          <div class="z-report-kpi">
            <span>Motel Çıkışı</span>
            <strong>${report.motelCheckouts}</strong>
          </div>
          <div class="z-report-kpi">
            <span>Servis · tamamlanan / katkı</span>
            <strong>${this.state.serviceCenter?.yesterday.count ?? 0} / ${formatTL((this.state.serviceCenter?.yesterday.sales??0)-(this.state.serviceCenter?.yesterday.materials??0))}</strong>
          </div>
          <div class="z-report-kpi">
            <span>Servis · tahsilat / ort. bekleme</span>
            <strong>${formatTL(this.state.serviceCenter?.yesterday.sales??0)} / ${Math.round((this.state.serviceCenter?.yesterday.wait??0)/Math.max(1,this.state.serviceCenter?.yesterday.count??0))} sn</strong>
          </div>
          <div class="z-report-kpi">
            <span>Kaçan servis · yer / parça</span>
            <strong>${this.state.serviceCenter?.yesterday.noRoom??0} / ${this.state.serviceCenter?.yesterday.noStock??0}</strong>
          </div>
          <div class="z-report-kpi">
            <span>En Yüksek Bahşiş</span>
            <strong>${formatTL(report.highestTip)}</strong>
          </div>
          <div class="z-report-kpi">
            <span>Yeni Keşfedilen Araç</span>
            <strong>${report.newVehiclesUnlocked}</strong>
          </div>
          ${
            (report.truckParkTrucks ?? 0) > 0
              ? `
            <div class="z-report-kpi">
              <span>Tır Parkı Mola</span>
              <strong>${report.truckParkTrucks} TIR · ${formatTL(report.truckParkRevenue ?? 0)}</strong>
            </div>
          `
              : ''
          }
        </div>

        ${
          report.corporateSla
            ? `
          <div class="z-report-sla-row ${report.corporateSla.passed ? 'is-pass' : 'is-fail'}">
            <span>Kurumsal Filo SLA · ${escapeHtml(report.corporateSla.partnerName)} (${report.corporateSla.served}/${report.corporateSla.quota})</span>
            <strong>${
              report.corporateSla.completedAll
                ? `Tamamlandı! +${formatTL(report.corporateSla.cashDelta)}`
                : report.corporateSla.passed
                  ? `Başarılı +${formatTL(report.corporateSla.cashDelta)}`
                  : `${report.corporateSla.terminated ? 'Feshedildi' : 'İhlal'} ${report.corporateSla.cashDelta < 0 ? '-' : ''}${formatTL(Math.abs(report.corporateSla.cashDelta))}`
            }</strong>
          </div>
        `
            : ''
        }

        <div class="z-report-top-facility">
          <div class="z-report-top-left">
            <span class="z-report-top-label">${iconSvg('trophy', 14)} En Çok Kazandıran Tesis</span>
            <strong>${escapeHtml(report.topFacilityName)}</strong>
          </div>
          <span class="z-report-top-rev">${formatTL(report.topFacilityRevenue)}</span>
        </div>

        <div class="z-report-expense-breakdown">
          <div class="z-report-exp-row"><span>Personel Maaşları</span><strong>${formatTL(staffSalary)}</strong></div>
          ${shiftPremium > 0 ? `<div class="z-report-exp-row"><span>Vardiya Primleri</span><strong>${formatTL(shiftPremium)}</strong></div>` : ''}
          <div class="z-report-exp-row"><span>Diğer İşletme Giderleri</span><strong>${formatTL(otherExpenses)}</strong></div>
        </div>

        <div class="z-report-finance-row">
          <div class="z-report-fin-box is-income">
            <span>Toplam Gelir</span>
            <strong>${formatTL(report.revenueTotal)}</strong>
          </div>
          <div class="z-report-fin-box is-expense">
            <span>Toplam Gider</span>
            <strong>${formatTL(report.expenseTotal)}</strong>
          </div>
          <div class="z-report-fin-box ${isProfit ? 'is-net-pos' : 'is-net-neg'}">
            <span>Net Kâr</span>
            <strong>${netText}</strong>
          </div>
        </div>

        <button type="button" class="btn btn-primary z-report-dismiss-btn" data-action="dismiss-z-report">
          ${iconSvg('sun', 16)}
          <span>Yeni Güne Başla</span>
        </button>
      </article>
    `;
    this.zReportOverlayEl.hidden = false;
  }

  private dismissZReport(clearQueue: boolean): void {
    this.activeZReport = null;
    if (clearQueue) {
      this.queuedZReport = null;
    }
    this.zReportOverlayEl.hidden = true;
    this.zReportOverlayEl.innerHTML = '';
  }

  private flushQueuedZReport(): void {
    if (!this.queuedZReport) return;
    if (!this.state.started || this.state.settings.showDailyReport !== true) {
      this.queuedZReport = null;
      return;
    }
    if (this.modalOpen || this.confirmDialog.open || this.importDialog.open || this.activeZReport) {
      return;
    }
    const next = this.queuedZReport;
    this.queuedZReport = null;
    this.showZReportModal(next);
  }

  private modalOpenedAtMs = 0;

  private openModal(tab: TabId): void {
    if (this.state.editing3d) {
      this.bus.emit('editor:cancel');
    }
    if (tab !== 'facilities') {
      this.selectedShopId = null;
    }
    this.appearanceDraft = undefined;
    this.state.activeTab = tab;
    this.modalOpen = true;
    this.modalOpenedAtMs = performance.now();
    const tabMeta = TABS.find((t) => t.id === tab) ?? TABS[0];
    this.mgmtModalTitleEl.textContent = tabMeta.label;
    this.mgmtModalIconEl.innerHTML = iconSvg(tabMeta.icon, 16);
    this.mgmtModalEl.hidden = false;
    this.tabContentEl.scrollTop = 0;
    this.renderTabBar();
    this.renderActiveTab(true);
    this.renderStationLiveTimers();
  }

  private closeModal(): void {
    this.appearanceDraft = undefined;
    this.selectedShopId = null;
    if (!this.modalOpen && this.mgmtModalEl.hidden) return;
    this.modalOpen = false;
    this.mgmtModalEl.hidden = true;
    ++this.previewRevision;
    this.stopPreviews?.();
    this.stopPreviews = undefined;
    this.renderTabBar();
    this.flushQueuedZReport();
  }

  private renderTabBar(): void {
    const achBadgeCount = getUnclaimedAchievementCount(this.state);

    for (const t of TABS) {
      const btn = this.tabBarEl.querySelector<HTMLButtonElement>(`button[data-tab="${t.id}"]`);
      if (!btn) continue;
      const active = this.modalOpen && this.state.activeTab === t.id;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');

      const badge = btn.querySelector<HTMLElement>(`[data-bind="badge-${t.id}"]`);
      if (badge) {
        if (t.id === 'achievements' && achBadgeCount > 0) {
          badge.hidden = false;
          badge.textContent = String(achBadgeCount);
        } else {
          badge.hidden = true;
        }
      }
    }
  }

  private tryStart3DBuyPlacement(category: PurchaseCategory, id: string): boolean {

    const freePending = findPendingFreePlacements(this.state).find(
      (r) => r.category === category && r.economyId === id
    );
    if (freePending) {
      soundEngine.playUiClick();
      soundEngine.triggerHaptic(8);
      this.closeModal();
      this.bus.emit('scene:startBuyPlacement', freePending);
      return true;
    }
    const req = resolveBuyPlacementRequest(this.state, category, id);
    if (!req) return false;
    const elig = checkPurchaseEligibility(this.state, req);
    if (!elig.ok) {
      soundEngine.playError();
      if (elig.reason) this.showToast(elig.reason, 'warn');
      return true;
    }
    soundEngine.playUiClick();
    soundEngine.triggerHaptic(8);
    this.closeModal();
    this.bus.emit('scene:startBuyPlacement', req);
    return true;
  }

  private computeTabSignature(): string {
    const s = this.state;
    const god = isGodMode(s);
    const godSig = god ? 'G1' : 'G0';
    const officeLvl = Math.max(1, Math.min(OFFICE_MAX_LEVEL, Math.floor(s.officeLevel ?? 1)));
    if (s.activeTab === 'station') {
      const officeCheck = canBuyOfficeUpgrade(s);
      const officeCost = getOfficeUpgradeCost(officeLvl);
      const officeAff = officeCheck.isMax ? 'M' : officeCheck.ok ? '1' : '0';
      const officePctBucket =
        !officeCheck.isMax && officeCost > 0
          ? Math.min(20, Math.floor((s.cash / officeCost) * 20))
          : 20;
      const maxPumpsAllowed = getMaxPumpsAllowed(s);
      const afford = STATION_UPGRADES.map((u) => {
        const lvl = s.upgrades[u.id];
        const effMax = u.id === 'pumps' ? Math.min(u.maxLevel, maxPumpsAllowed) : u.maxLevel;
        if (lvl >= u.maxLevel) return 'M';
        const reqOff = getRequiredOfficeLevelForStationUpgrade(u.id, lvl + 1);
        if (officeLvl < reqOff) return `O${reqOff}`;
        if (lvl >= effMax) return 'C';
        return s.cash >= getUpgradeCost(u, lvl) ? '1' : '0';
      }).join('');
      const invAfford = INVESTMENT_UPGRADES.map((u) => {
        const lvl = s.investments[u.id] ?? 0;
        if (lvl >= u.maxLevel) return 'M';
        const check = canBuyInvestment(s, u.id);
        if (check.requiredOfficeLevel !== undefined) return `O${check.requiredOfficeLevel}`;
        if (check.requiredTier !== undefined) return `T${check.requiredTier}`;
        return check.ok ? '1' : '0';
      }).join('');
      const invLevels = INVESTMENT_UPGRADES.map((u) => s.investments[u.id] ?? 0).join(',');
      const maxFuel = Math.max(1, getMaxFuelCapacity(s));
      const fuelsSig = FUEL_TYPE_LIST.map((ft) => {
        const stock = s.fuels[ft];
        const low = stock / maxFuel < 0.22 ? 'L' : 'O';
        const q = getTankerRefillQuote(s, ft);
        const aff = q.affordableLiters > 0 ? (q.isEmergencyFree ? 'E' : '1') : q.missingLiters < 15 ? 'F' : '0';
        return `${ft[0]}${Math.floor(stock / 20)}${low}${s.marketTiers[ft][0]}${aff}`;
      }).join(',');
      const allQ = getTankerRefillQuote(s, 'all');
      const allAff =
        allQ.affordableLiters > 0 ? (allQ.isEmergencyFree ? 'E' : '1') : allQ.missingLiters < 15 ? 'F' : '0';
      const histSig = FUEL_TYPE_LIST.map((ft) => {
        const h = s.marketHistory[ft] ?? [];
        return `${h.length}:${h[h.length - 1] ?? 0}`;
      }).join(',');
      const c = s.activeContract;
      const contractSig = c
        ? `${c.id}:${Math.floor(c.progress)}:${Math.floor(c.remainingSec / 5)}`
        : 'none';
      const buffActive = s.contractBuffSec > 0 ? '1' : '0';
      const starTenths = Math.round(getEffectiveStarRating(s) * 10);
      const comp = s.competitor;
      const campAff = CAMPAIGN_LIST.map((cp) => (s.cash >= cp.cost ? '1' : '0')).join('');
      const campSig = comp.activeCampaign ? comp.activeCampaign.id : 'none';
      const nextLoyalty = LOYALTY_TIERS[s.loyalty.tier + 1];
      const loyAff = nextLoyalty ? (s.cash >= nextLoyalty.upgradeCost ? '1' : '0') : 'M';
      const expCheck = canExpandStation(s);
      const expAff = expCheck.next ? (expCheck.officeLocked ? 'O' : expCheck.canExpand ? '1' : '0') : 'M';
      const expPctBucket = expCheck.next
        ? Math.min(20, Math.floor((s.cash / Math.max(1, expCheck.next.cost)) * 20))
        : 20;
      const csla = s.corporateSla?.active;
      const cslaSig = csla
        ? `${csla.offerId}:${csla.daysRemaining}:${csla.servedToday}:${Math.floor(csla.fuelOutageSecToday)}:${csla.slaViolations}`
        : `none:${s.corporateSla?.completedCount ?? 0}:${s.corporateSla?.lastSettlement?.dayNumber ?? 0}`;
      return `st|${godSig}|sub:${this.stationSubTab}|off:${officeLvl}:${officeAff}:${officePctBucket}|${afford}|inv:${invAfford}:${invLevels}|${s.pricingPolicy}|${fuelsSig}|h:${histSig}|all:${allAff}|${s.tankerActive}|${s.tankerStage}|${s.tankerFuelTarget}|${s.activeEvent?.id ?? ''}|c:${contractSig}|b:${buffActive}|sr:${starTenths}|cc:${s.stats.contractsCompleted}|rp:${comp.rivalPolicy}|pw:${comp.priceWarActive ? 1 : 0}|ad:${comp.adBudgetLevel}|cp:${campSig}:${campAff}|ly:${s.loyalty.tier}:${s.loyalty.members}:${loyAff}|csla:${cslaSig}|exp:${s.stationExpansion}:${expAff}:${expPctBucket}|${Object.values(s.upgrades).join(',')}`;
    }
    if (s.activeTab === 'staff') {
      const afford = STAFF_UPGRADES.map((u) => {
        const lvl = s.staff[u.id];
        const effMax = Math.min(u.maxLevel, getMaxStaffAllowed(s, u.id));
        if (lvl >= u.maxLevel) return 'M';
        if (lvl >= effMax) return 'C';
        return god || s.cash >= getUpgradeCost(u, lvl) ? '1' : '0';
      }).join('');
      const trainAff = STAFF_UPGRADES.map((u) => {
        const tl = s.staffOps.training[u.id] ?? 0;
        const hired = s.staff[u.id] >= 1;
        if (tl >= STAFF_TRAINING_MAX_LEVEL) return 'M';
        if (!hired) return 'L';
        return god || s.cash >= getStaffTrainingCost(u.id, tl) ? '1' : '0';
      }).join('');
      const staffLvls = STAFF_UPGRADES.map((u) => s.staff[u.id]).join(',');
      const trainLvls = STAFF_UPGRADES.map((u) => s.staffOps.training[u.id] ?? 0).join(',');
      const rosterSig = (Array.isArray(s.staffRoster) ? s.staffRoster : [])
        .map((m) => {
          const promAff = m.level >= STAFF_MAX_LEVEL ? 'M' : god || s.cash >= getStaffPromoteCost(m) ? '1' : '0';
          return `${m.id}:${m.level}:${m.shift[0]}:${promAff}`;
        })
        .join(',');
      const bulkAllAff = getBulkStaffPromotePlan(s, 'all').canAfford ? '1' : '0';
      const bulkRoleAff =
        this.staffRoleFilter !== 'all' && getBulkStaffPromotePlan(s, this.staffRoleFilter).canAfford
          ? '1'
          : '0';
      return `sf|${godSig}|sub:${this.staffSubTab}|flt:${this.staffRoleFilter}|off:${officeLvl}|exp:${s.stationExpansion}|${afford}|tr:${trainAff}|tl:${trainLvls}|sh:${s.staffOps.shiftMode}|ba:${bulkAllAff}:${bulkRoleAff}|${staffLvls}|rs:${rosterSig}`;
    }
    if (s.activeTab === 'facilities') {
      const afford = FACILITY_UPGRADES.map((u) => {
        const lvl = s.facilities[u.id];
        if (lvl >= u.maxLevel) return 'M';
        if (u.id === 'evCharger' && lvl === 0 && !s.rearLandUnlocked) return 'R';
        const reqOff = getRequiredOfficeLevelForFacilityLevel(lvl + 1);
        if (officeLvl < reqOff) return `O${reqOff}`;
        return s.cash >= getUpgradeCost(u, lvl) ? '1' : '0';
      }).join('');
      const pricingSig = FACILITY_ID_LIST.map((id) => (s.facilityPricing?.[id] ?? 'normal')[0]).join('');
      const subSig = FACILITY_ID_LIST.flatMap((fid) => getFacilitySubUpgradesFor(fid))
        .map((sub) => {
          const subLvl = Math.max(0, Math.floor(s.facilitySubUpgrades?.[sub.id] ?? 0));
          const unlocked = (s.facilities[sub.facilityId] ?? 0) >= 1;
          const aff = !unlocked
            ? 'L'
            : subLvl >= sub.maxLevel
              ? 'M'
              : s.cash >= getFacilitySubUpgradeCost(sub.id, subLvl)
                ? '1'
                : '0';
          return `${subLvl}${aff}`;
        })
        .join('');
      const perMinSig = FACILITY_ID_LIST.map((id) => Math.round(getFacilityIncomePerMinute(s, id) / 10)).join(',');
      const detailStatsSig = this.selectedShopId
        ? (() => {
            const rec = s.facilityStats?.[this.selectedShopId];
            return rec ? `${Math.round(rec.revenue)}:${rec.customers}:${rec.combos}` : '0:0:0';
          })()
        : '';
      const parkingDef = STATION_UPGRADES.find((u) => u.id === 'parkingLot');
      const parkingLvl = s.upgrades.parkingLot ?? 0;
      const parkingAff = !parkingDef
        ? 'X'
        : parkingLvl >= parkingDef.maxLevel
          ? 'M'
          : s.cash >= getUpgradeCost(parkingDef, parkingLvl)
            ? '1'
            : '0';
      const airWaterDef = STATION_UPGRADES.find((u) => u.id === 'airWater');
      const airWaterLvl = s.upgrades.airWater ?? 0;
      const airWaterAff = !airWaterDef
        ? 'X'
        : airWaterLvl >= airWaterDef.maxLevel
          ? 'M'
          : s.cash >= getUpgradeCost(airWaterDef, airWaterLvl)
            ? '1'
            : '0';
      const rearLandCheck = canBuyRearLand(s);
      const rearLandSig = `${s.westSouthUnlocked}:${s.cash >= westParcelCost(s,true)}:${s.cash >= westParcelCost(s,false)}:${s.rearLandUnlocked ? 1 : 0}:${rearLandCheck.ok ? 1 : 0}`;
      const rearFacSig = REAR_FACILITY_IDS.map((id) => {
        const check = canBuyRearFacilityUpgrade(s, id);
        const stateTag =
          check.level >= check.maxLevel
            ? 'M'
            : check.requiredOfficeLevel !== undefined
              ? `O${check.requiredOfficeLevel}`
              : check.ok
                ? '1'
                : '0';
        return `${check.level}${stateTag}`;
      }).join(',');
      const eastWingCheck = canBuyEastWing(s);
      const eastWingSig = `${s.eastWingUnlocked ? 1 : 0}:${eastWingCheck.ok ? 1 : 0}:${s.motelGuestsCheckedIn ?? 0}`;
      const hospSig = HOSPITALITY_FACILITY_IDS.map((id) => {
        const check = canBuyHospitalityUpgrade(s, id);
        const tag =
          check.level >= check.maxLevel
            ? 'M'
            : check.requiredOfficeLevel !== undefined
              ? `O${check.requiredOfficeLevel}`
              : check.ok
                ? '1'
                : '0';
        return `${check.level}${tag}`;
      }).join(',');
      const supplySig = SUPPLY_IDS.map((sid) => {
        const pctBucket = Math.floor((s.supplies?.[sid] ?? 100) / 5);
        const q = getSupplyOrderQuote(s, sid);
        const can = !s.supplyTruckActive && q.missing >= 1 && (god || s.cash >= q.cost) ? '1' : '0';
        return `${pctBucket}${can}`;
      }).join(',');
      const supplyAllQ = getSupplyOrderQuote(s, 'all');
      const supplyAllCan = !s.supplyTruckActive && supplyAllQ.missing >= 1 && (god || s.cash >= supplyAllQ.cost) ? '1' : '0';
      const decorPlacedEntries = Object.entries(s.decorations ?? {});
      const decorPlacedSig = DECOR_SLOT_IDS.map((sid) => `${sid}:${s.decorations?.[sid] ?? ''}`).join(',');
      const decorAffSig = DECORATION_IDS.map((did) => (god || s.cash >= DECORATION_DEFS[did].cost ? '1' : '0')).join('');
      const tpCheck = canUpgradeTruckPark(s);
      const tpSig = `${tpCheck.level}:${tpCheck.ok ? 1 : 0}:${s.truckPark?.todayTrucks ?? 0}:${s.truckPark?.overnightActive ?? 0}:${s.truckPark?.todayRevenue ?? 0}`;
      return `fc|${godSig}|fg:${this.facilitiesGroup}|off:${officeLvl}|shop:${this.selectedShopId ?? 'list'}|${afford}|pr:${pricingSig}|sub:${subSig}|pm:${perMinSig}|ds:${detailStatsSig}|pk:${parkingLvl}:${parkingAff}|aw:${airWaterLvl}:${airWaterAff}|rl:${rearLandSig}|rf:${rearFacSig}|ew:${eastWingSig}|hp:${hospSig}|sup:${s.supplyTruckActive ? 1 : 0}:${s.staff.warehouseClerk ?? 0}:${supplySig}:${supplyAllCan}|tp:${tpSig}|dec:${this.selectedDecorSlotId}:${decorPlacedEntries.length}:${decorAffSig}:${decorPlacedSig}|${Object.values(s.facilities).join(',')}`;
    }
    if (s.activeTab === 'stats') {
      const starTenths = Math.round(getEffectiveStarRating(s) * 10);
      const shareInt = Math.round(s.competitor.marketShare);
      const facStatsSig = FACILITY_ID_LIST.map((id) => {
        const rec = s.facilityStats?.[id];
        return rec ? `${Math.round(rec.revenue)}:${rec.customers}:${rec.combos}` : '0:0:0';
      }).join(',');
      const facLvlsSig = FACILITY_ID_LIST.map((id) => s.facilities[id] ?? 0).join(',');
      const rearLvlsSig = REAR_FACILITY_IDS.map((id) => s.rearFacilities?.[id] ?? 0).join(',');
      const hospLvlsSig = HOSPITALITY_FACILITY_IDS.map((id) => s.hospitality?.[id] ?? 0).join(',');
      const catalogSig = s.vehicleGallery3d
        ? Object.entries(s.vehicleGallery3d).map(([id, e]) => id + e.count).join(',')
        : VEHICLE_CATALOG_IDS.map((vid) => {
        const entry = s.vehicleCatalog?.[vid];
        return entry ? `${entry.unlocked ? 1 : 0}:${entry.count}` : '0:0';
      }).join(',');
      const loanActive = Boolean(s.loan?.active && s.loan.remaining > 0.5);
      const loanRemBucket = loanActive ? Math.round((s.loan?.remaining ?? 0) / 100) : 0;
      const loanCanRepay = loanActive && s.cash >= Math.ceil(s.loan.remaining) ? 1 : 0;
      const finance = getFinanceSummary(s);
      const netProfitBucket = Math.round(finance.netProfitPerMin / 50);
      const dt = s.dailyTracker;
      const dailyBucket = dt
        ? `${Math.floor(dt.revenueTotal / 50)}:${Math.floor(dt.expenseTotal / 25)}:${dt.carsServed}`
        : '0:0:0';
      const histLen = Array.isArray(s.dailyHistory) ? s.dailyHistory.length : 0;
      return `stat|sub:${this.statsSubTab}|hd:${this.selectedHistoryDay ?? 0}:${histLen}|db:${dailyBucket}|off:${officeLvl}|rl:${s.rearLandUnlocked ? 1 : 0}|ew:${s.eastWingUnlocked ? 1 : 0}|pp:${s.pricingPolicy}|${s.stats.carsServed}|${s.stats.specialServed}|${s.stats.emergencyServed}|${s.stats.influencersServed}|${s.stats.carsWashed}|${s.stats.evCharged}|${s.stats.tiresServiced}|${s.stats.spillsCleaned}|${s.stats.contractsCompleted}|${s.stats.decisionsMade}|sr:${starTenths}|ms:${shareInt}|lm:${s.loyalty.members}|${Math.floor(s.stats.totalEarned / 50)}|${s.stats.incomeHistory.length}|${s.stats.incomeHistory[s.stats.incomeHistory.length - 1] ?? 0}|fs:${facStatsSig}|fl:${facLvlsSig}|rf:${rearLvlsSig}|hp:${hospLvlsSig}|vc:${catalogSig}|ln:${loanActive ? 1 : 0}:${loanRemBucket}:${loanCanRepay}|np:${netProfitBucket}`;
    }
    if (s.activeTab === 'achievements') {
      const statesSig = ACHIEVEMENTS.map((a) => {
        const claimed = s.claimedAchievements.includes(a.id);
        const unlocked = a.check(s);
        const prog = a.progress ? a.progress(s) : null;
        const pct = prog ? Math.min(20, Math.floor((prog.current / Math.max(1, prog.target)) * 20)) : 0;
        return `${claimed ? 'C' : unlocked ? 'R' : 'L'}${pct}`;
      }).join('');
      return `ach|f:${this.achFilter}|${s.claimedAchievements.length}|${getUnclaimedAchievementCount(s)}|${statesSig}`;
    }
    const unlockedBrands = Array.isArray(s.unlockedBrandColors) ? s.unlockedBrandColors : ['crimson'];
    const brandAff = BRAND_COLOR_IDS.map((id) => {
      if (s.brandColor === id) return 'A';
      const def = BRAND_COLOR_THEMES[id];
      if (unlockedBrands.includes(id) || def.cost <= 0) return 'U';
      return god || s.cash >= def.cost ? '1' : '0';
    }).join('');
    return `set|${godSig}|fs:${s.settings.flagStyle ?? 'classic'}|off:${officeLvl}|${s.settings.soundEnabled}|${Math.round(s.settings.soundVolume * 100)}|${Math.round(s.settings.ambientVolume * 100)}|${s.settings.hapticsEnabled}|${s.settings.quality}|${s.settings.timeLock}|${s.settings.weatherMode}|${s.settings.gameSpeed}|${s.settings.reduceMotion}|${s.settings.orientationMode}|${s.settings.themeMode}|${s.settings.fontSize}|${s.settings.colorBlindSafe}|${s.settings.fpsMode}|${s.settings.autoQuality}|${s.stationName}|bc:${s.brandColor}:${brandAff}|nlt:${s.settings.nightLightTone ?? 'warm'}`;
  }

  private renderActiveTabIfNeeded(force: boolean): void {
    if (!this.modalOpen) return;
    // Avoid disrupting active text typing or range dragging in Settings tab
    if (!force && this.state.activeTab === 'settings') {
      const activeEl = document.activeElement;
      if (activeEl && this.tabContentEl.contains(activeEl) && (activeEl.tagName === 'INPUT')) {
        return;
      }
    }
    const sig = this.computeTabSignature();
    if (!force && sig === this.lastTabSignature) return;
    this.lastTabSignature = sig;
    this.renderActiveTab(false);
  }

  private previewRevision = 0;
  private mountCatalog?: typeof import('../game/three/previews.js').mountPreviews;
  private stopPreviews?: () => void;

  private renderActiveTab(forceResetSig: boolean): void {
    const revision = ++this.previewRevision;
    this.stopPreviews?.();
    this.stopPreviews = undefined;
    const preservePanel =
      this.state.activeTab === 'staff' ||
      this.state.activeTab === 'achievements' ||
      ((this.state.activeTab === 'settings' || this.state.activeTab === 'station'));
    const savedScroll = forceResetSig && !preservePanel ? -1 : this.tabContentEl.scrollTop;
    const focusables = '.settings-list :is(summary,button,input), .office-hq-card :is(summary,button)';
    const focusIndex = preservePanel
      ? Array.from(this.tabContentEl.querySelectorAll(focusables)).findIndex(el => el === document.activeElement)
      : -1;
    if (forceResetSig) {
      this.lastTabSignature = this.computeTabSignature();
    }
    switch (this.state.activeTab) {
      case 'station': {
        const expanded = this.tabContentEl.querySelector<HTMLDetailsElement>('details#expansion-section')?.open;
        this.tabContentEl.innerHTML = this.buildStationTab();
        const capacity = this.tabContentEl.querySelector<HTMLDetailsElement>('details#expansion-section');
        if (capacity && expanded) capacity.open = true;
        break;
      }
      case 'staff':
        this.tabContentEl.innerHTML = this.buildStaffTab();
        break;
      case 'facilities':
        this.tabContentEl.innerHTML = this.buildFacilitiesTab();
        break;
      case 'stats': {
        const previous = this.tabContentEl.querySelector<HTMLElement>('.garage');
        const focused = document.activeElement as HTMLElement | null;
        const restore = focused && previous?.contains(focused) ? focused : null;
        const y = previous?.getBoundingClientRect().top;
        const rows = Array.from(this.tabContentEl.querySelectorAll<HTMLDetailsElement>('.regular-pill'));
        const openRows = rows.map(row => row.open);
        const selected = rows.findIndex(row => row.contains(focused));
        this.tabContentEl.innerHTML = this.buildStatsTab();
        this.tabContentEl.querySelectorAll<HTMLDetailsElement>('.regular-pill').forEach((row, i) => {
          row.open = !!openRows[i];
          if (selected === i) row.querySelector('summary')?.focus({ preventScroll: true });
        });
        const next = this.tabContentEl.querySelector<HTMLElement>('.garage');
        if (previous && next && y !== undefined) {
          const panelY = this.tabContentEl.getBoundingClientRect().top;
          const top = next.getBoundingClientRect().top - panelY + this.tabContentEl.scrollTop;
          this.tabContentEl.scrollTop = top - y + panelY;
          if (restore) {
            const selector = restore.id ? '#gallery-group' : restore.dataset.filter
              ? `[data-filter="${restore.dataset.filter}"]` : `[data-page="${restore.dataset.page}"]`;
            const target = next.querySelector<HTMLElement>(selector + ':enabled') ?? next.querySelector<HTMLElement>('nav button:enabled');
            target?.focus({ preventScroll: true });
          }
        }
        break;
      }
      case 'achievements':
        this.tabContentEl.innerHTML = this.buildAchievementsTab();
        break;
      case 'settings': {
        const selector = '[data-settings-group], .release-archive, .release-row';
        const expanded = Array.from(this.tabContentEl.querySelectorAll<HTMLDetailsElement>(selector), el => el.open);
        this.tabContentEl.innerHTML = this.buildSettingsTab();
        this.tabContentEl.querySelectorAll<HTMLDetailsElement>(selector).forEach((el, i) => {
          if (i < expanded.length) el.open = expanded[i];
        });
        break;
      }
    }
    if (this.state.activeTab === 'facilities' || this.state.activeTab === 'station') {
      // Reattach cached thumbnails before the browser paints the refreshed list.
      const mount = () => {
        if (revision !== this.previewRevision) return;
        this.stopPreviews = this.mountCatalog!(
          this.tabContentEl, this.state, getBrandColorTheme(this.state.brandColor).primaryHex,
        );
      };
      if (this.mountCatalog) mount();
      else void import('../game/three/previews.js').then(({ mountPreviews }) => {
        this.mountCatalog = mountPreviews;
        mount();
      }).catch(error => console.warn('Tesis önizlemeleri yüklenemedi', error));
    }
    if (focusIndex >= 0) {
      this.tabContentEl.querySelectorAll<HTMLElement>(focusables)[focusIndex]?.focus({ preventScroll: true });
    }
    if (savedScroll > 0) {
      this.tabContentEl.scrollTop = savedScroll;
    }
  }


  private appearanceCost(color: BrandColorId): number {
    return getAppearanceCost(this.state, color);
  }

  private getTabContext(): TabRenderContext {
    const self = this;
    return {
      get state() { return self.state; },
      get gallery() { return self.gallery; },
      get darkMediaQuery() { return self.darkMediaQuery; },
      get faultyPump() { return self.faultyPump; },
      get stationSubTab() { return self.stationSubTab; },
      get facilitiesGroup() { return self.facilitiesGroup; },
      get staffSubTab() { return self.staffSubTab; },
      get staffRoleFilter() { return self.staffRoleFilter; },
      set staffRoleFilter(v) { self.staffRoleFilter = v; },
      get statsSubTab() { return self.statsSubTab; },
      get selectedHistoryDay() { return self.selectedHistoryDay; },
      get achFilter() { return self.achFilter; },
      get selectedShopId() { return self.selectedShopId; },
      set selectedShopId(v) { self.selectedShopId = v; },
      get selectedDecorSlotId() { return self.selectedDecorSlotId; },
      set selectedDecorSlotId(v) { self.selectedDecorSlotId = v; },
      get appearanceDraft() { return self.appearanceDraft; },
    };
  }

  private buildStationTab(): string {
    return buildStationTab(this.getTabContext());
  }

  private buildStaffTab(): string {
    return buildStaffTab(this.getTabContext());
  }

  private buildFacilitiesTab(): string {
    return buildFacilitiesTab(this.getTabContext());
  }

  private buildStatsTab(): string {
    return buildStatsTab(this.getTabContext());
  }

  private buildAchievementsTab(): string {
    return buildAchievementsTab(this.getTabContext());
  }

  private buildSettingsTab(): string {
    return buildSettingsTab(this.getTabContext());
  }


  public showToast(text: string, tone: 'info' | 'success' | 'warn' | 'gold' = 'info'): void {
    const el = document.createElement('div');
    el.className = `toast toast-${tone}`;
    const iconName = tone === 'gold' ? 'sparkle' : tone === 'warn' ? 'alert' : tone === 'success' ? 'check' : 'pump';
    el.innerHTML = `${iconSvg(iconName, 16)}<span>${escapeHtml(text)}</span>`;
    this.toastContainerEl.appendChild(el);
    while (this.toastContainerEl.children.length > 3) {
      this.toastContainerEl.firstElementChild?.remove();
    }
    window.setTimeout(() => {
      el.classList.add('is-leaving');
      window.setTimeout(() => el.remove(), 260);
    }, 3100);
  }
}

