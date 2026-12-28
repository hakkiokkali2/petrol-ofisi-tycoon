import { SettingsPages } from './settingsPages';
import './settingsPages.css';
import './navigation.css';
import './routePanel.css';
import { RoutePanel, routeTerminal, routeProducts, routeStaff, routeShipping, routeReports, routeRegulars } from './routePanel';
import { routeSignature } from '../core/routes';
import { busyRoute } from '../core/routeData';
import { advice, duties, facilitySection, lounge, loungeAffordable, operations, promotionPanel, supplyStatus } from './operations';
import { dailyWage, payroll, upgradeLounge } from '../core/economy';
import { iconSvg } from '../assets/svgIcons';
import { getVehicleCatalogPreviewDataUrl } from '../assets/v19ExpansionTextures';
import { getDecorationPreviewDataUrl } from '../assets/v22DecorTextures';
import { soundEngine } from '../core/audio';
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
  EAST_WING_REQUIRED_OFFICE_LEVEL,
  EAST_WING_UNLOCK_COST,
  FACILITY_ID_LIST,
  FACILITY_PRICE_POLICIES,
  FACILITY_UPGRADES,
  FESTIVAL_THEMES,
  FLAG_STYLES,
  FUEL_MARKET_TIERS,
  FUEL_TYPES,
  FUEL_TYPE_LIST,
  HOSPITALITY_FACILITY_DEFS,
  HOSPITALITY_FACILITY_IDS,
  INVESTMENT_UPGRADES,
  LOAN_OFFERS,
  LOYALTY_TIERS,
  OFFICE_LEVEL_DEFS,
  OFFICE_MAX_LEVEL,
  PRICING_POLICIES,
  REAR_FACILITY_IDS,
  REAR_FACILITY_UPGRADES,
  REAR_LAND_COST,
  REAR_LAND_REQUIRED_OFFICE,
  SHIFT_MODES,
  STAFF_TRAINING_MAX_LEVEL,
  STAFF_UPGRADES,
  STATION_EXPANSIONS,
  STATION_UPGRADES,
  SUPPLY_DEFS,
  SUPPLY_IDS,
  VEHICLE_CATALOG_DEFS,
  VEHICLE_CATALOG_IDS,
  getBrandColorTheme,
  getFacilitySubUpgradesFor,
  getOfficeLevelDef,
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
  claimAchievement,
  claimActiveMission,
  expandStation,
  getActiveFestivalTheme,
  getActiveMission,
  getAirWaterFee,
  getAirWaterReputationBonus,
  getAvailableContracts,
  getBranchMultiplier,
  getCurrentSeason,
  getCustomerReviews,
  getDecorationStarBonus,
  getDinerOrderPayout,
  getEffectiveStarRating,
  getFacilityIncomePerMinute,
  getFacilitySubUpgradeCost,
  getFinanceSummary,
  getFuelRetailPrice,
  getHelipadVipPayout,
  getHospitalityUpgradeCost,
  getInstantRotationCost,
  getMaxFuelCapacity,
  getMaxPumpsAllowed,
  getMaxStaffAllowed,
  getMotelCapacity,
  getMotelNightlyRate,
  getOfficeUpgradeCost,
  getParkingCapacity,
  getParkingMarketBonus,
  getPassiveIncomePerSec,
  getRearFacilityCost,
  getRequiredExpansionTierForStaff,
  getRequiredOfficeLevelForExpansion,
  getRequiredOfficeLevelForFacilityLevel,
  getRequiredOfficeLevelForInvestment,
  getRequiredOfficeLevelForPump,
  getRequiredOfficeLevelForRearFacilityLevel,
  getRequiredOfficeLevelForStationUpgrade,
  getStaffEfficiencyMultiplier,
  getStaffPromoteCost,
  getStaffTrainingCost,
  getSupplyOrderQuote,
  getTankerRefillQuote,
  getTotalActiveFuelingLanes,
  getUnclaimedAchievementCount,
  getUpgradeCost,
  getUrgentTankTarget,
  isDecorSlotUnlocked,
  isDualSideFuelingUnlocked,
  isGodMode,
  isHeavyTruckBayUnlocked,
  launchCampaign,
  promoteStaffMember,
  removeDecoration,
  repayLoanEarly,
  resolveDecision,
  selectOrBuyBrandColor,
  setAdBudgetLevel,
  setFacilityPriceTier,
  setPricingPolicy,
  setShiftMode,
  takeLoan,
  trainStaffRole,
  triggerStaffBreak,
  upgradeLoyaltyTier,
} from '../core/economy';
import type { EventBus } from '../core/eventBus';
import {
  escapeHtml,
  formatClock,
  formatDuration,
  formatLiters,
  formatPriceDecimal,
  formatRateTL,
  formatTL,
} from '../core/format';
import { exportSaveCode, extractSaveData, importSaveCode } from '../core/saveSystem';
import type {
  BrandColorId,
  CampaignId,
  DailyZReport,
  DecorSlotId,
  DecorZone,
  DecorationId,
  FacilityId,
  FacilityPriceTier,
  FacilitySubUpgradeId,
  FestivalThemeId,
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
import { renderFuelMarketChartSvg, renderIncomeChartSvg } from './incomeChart';

export interface UiCallbacks {
  onManualSave: () => boolean;
  onHardReset: () => void;
  onImportSave: (data: SaveData, migratedFromV1: boolean) => void;
  onDispatchTanker: (target: FuelType | 'all', auto: boolean) => void;
  onDispatchSupply: (target: SupplyId | 'all', auto: boolean) => void;
  onStartGame: (stationName: string) => void;
}

const COLOR_SCHEME_STORAGE_KEY = 'pot_color_scheme';

const FTUE_HINTS: readonly string[] = [
  'İpucu 1/3: Dolum yapan bir araca dokunarak turbo hız ve bahşiş kazan.',
  'İpucu 2/3: Üst bardaki yakıt depolarına dokunarak ucuz borsada tanker çağır.',
  'İpucu 3/3: Sol menüden pompa, sadakat kartı veya personelini geliştir.',
];

const TABS: { id: TabId; label: string; icon: string }[] = [
  { id: 'station', label: 'İstasyon', icon: 'station' },
  { id: 'staff', label: 'Personel', icon: 'staff' },
  { id: 'facilities', label: 'Tesisler', icon: 'building' },
  { id: 'stats', label: 'İstatistik', icon: 'chart' },
  { id: 'settings', label: 'Ayarlar', icon: 'settings' },
];

export class UIManager {
  private catalogFilter = 'all';
  private readonly routePanel = new RoutePanel();

  private confirmPromotion(role: string): void {
    const staff = this.state.staffRoster.filter(m => m.level < 5 && (role === 'all' || m.role === role));
    const cost = staff.reduce((sum, m) => sum + getStaffPromoteCost(m), 0);
    const extra = staff.reduce((sum, m) => sum + dailyWage({ ...m, level: m.level + 1 }) - dailyWage(m), 0);
    const levels = staff.map(m => m.level);
    const before = payroll(this.state);
    const effects = [...new Set(staff.map(m => duties[m.role]))].join(', ');
    if (!staff.length) return;
    this.openConfirmDialog('Toplu terfi · ' + staff.length + ' çalışan',
      `Tek seferlik ${formatTL(cost)}. Günlük bordro ${formatTL(before)} → ${formatTL(before + extra)}. ${effects} katkısı kişi başına +10 puan.`,
      'Terfi ettir', false, () => {
        if (staff.some((m, i) => m.level !== levels[i] || !this.state.staffRoster.includes(m))) {
          this.showToast('Kadro değişti. Tekrar seçin.', 'warn');
          return;
        }
        if (!isGodMode(this.state) && this.state.cash < cost) {
          this.showToast('Yetersiz bakiye. Tek bir görev grubunu seçebilirsin.', 'warn');
          return;
        }
        for (const member of staff) promoteStaffMember(this.state, member.id);
        this.bus.emit('state:changed');
        soundEngine.playUpgradeBuy();
        this.renderActiveTab(true);
        this.showToast(staff.length + ' çalışan terfi etti.', 'gold');
      });
  }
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
  private lastComboIconName = '';
  private lastFtueStepRendered = -1;
  private settingsPages = new SettingsPages();
  private groups = { staff: 'hire', facilities: 'front', stats: 'overview' };
  private pageScroll = new Map<string, number>();
  private renderedPage = '';
  private lastHtml = '';
  private returnFocus: HTMLElement | null = null;
  private pressedPointer: number | null = null;
  private lastLoungeUpgrade = -Infinity;
  private backButton = document.getElementById('panel-back') as HTMLButtonElement;
  private stationSubTab: 'ops' | 'growth' | 'market' = 'ops';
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
          <button type="button" class="film-start" data-action="film" title="Sinematik izle" aria-label="Sinematik izle">▶ Film</button><button class="film-start" data-action="camera-tools" aria-label="Kamera araçları">◎</button>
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

        <div class="combo-pill" data-bind="combo-pill" hidden>
          <div class="combo-pill-head">
            <span class="combo-icon" data-bind="combo-icon"></span>
            <span class="combo-text" data-bind="combo-text"></span>
          </div>
          <div class="combo-bar" aria-hidden="true">
            <div class="combo-bar-fill" data-bind="combo-bar-fill" style="width:0%"></div>
          </div>
        </div>

        <button
          type="button"
          class="camera-reset-btn"
          data-action="reset-camera"
          data-bind="camera-reset-btn"
          aria-label="Kamerayı sıfırla ve tüm istasyonu gör"
          title="Tümünü Gör"
          hidden
        >
          ${iconSvg('fitView', 15)}
          <span>Tümünü Gör</span>
        </button>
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

  private subscribeEvents(): void {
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

    this.bus.on('festival:changed', () => {
      this.renderActiveTabIfNeeded(false);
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
                  ? '#rear-land-section'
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
      } else {
        this.selectedShopId = null;
      }

      if (targetTab === 'station') {
        this.routePanel.open = targetSelector === '#route-desk';
        if (this.routePanel.open) {
          this.routePanel.selectNext(this.state);
          this.stationSubTab = 'ops';
        } else if (openOffice || targetSelector.includes('office-hq') || targetSelector.includes('office-section')) {
          this.stationSubTab = 'growth';
        } else if (
          targetSelector.includes('policy-section') ||
          targetSelector.includes('fuel-market-section') ||
          targetSelector.includes('contracts-section')
        ) {
          this.stationSubTab = 'ops';
        } else if (
          targetSelector.includes('expansion-section') ||
          targetSelector.includes('investments-section') ||
          targetSelector.includes('station-') ||
          targetSelector.includes('upgrade-') ||
          targetSelector.includes('investment-')
        ) {
          this.stationSubTab = 'growth';
        } else if (
          targetSelector.includes('competitor-section') ||
          targetSelector.includes('loyalty-section')
        ) {
          this.stationSubTab = 'market';
        }
      }
      if (targetTab === 'facilities') {
        this.groups.facilities = facilitySection(payload);
      }
      if (targetTab === 'staff') {
        this.groups.staff = targetSelector.includes('shift-') ? 'shift' : targetSelector.includes('roster') ? 'roster' : 'hire';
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

    this.bus.on('camera:zoomChanged', ({ zoomed }) => {
      const resetBtn = this.stageOverlayEl.querySelector<HTMLButtonElement>('[data-bind="camera-reset-btn"]');
      if (resetBtn) {
        resetBtn.hidden = !zoomed;
      }
    });

    this.bus.on('game:branchExpanded', () => {
      this.applyDisplayPreferences();
      this.renderAll(true);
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

    this.bus.on('staff:breakStarted', () => {
      if (this.state.activeTab === 'staff') {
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
      } else if(action==='camera-tools'){this.bus.emit('camera:tools');
      } else if (action === 'film') {
        this.bus.emit('camera:film');
      } else if (action === 'reset-camera') {
        soundEngine.playUiClick();
        soundEngine.triggerHaptic(8);
        this.bus.emit('camera:resetView');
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

    this.backButton.addEventListener('click', () => this.goBack());
    window.addEventListener('keydown', e => {
      if (!this.modalOpen || this.confirmDialog.open || this.importDialog.open || this.activeZReport) return;
      if (e.key === 'Escape' && !e.repeat) {
        e.preventDefault();
        this.goBack();
      }
    });
    this.tabContentEl.addEventListener('pointerdown', e => { this.pressedPointer = e.pointerId; });
    const release = (e: PointerEvent) => {
      if (this.pressedPointer === e.pointerId) this.pressedPointer = null;
    };
    window.addEventListener('pointerup', release, true);
    window.addEventListener('pointercancel', release, true);
    window.addEventListener('blur', () => { this.pressedPointer = null; });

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

    // Tab Content button clicks
    this.tabContentEl.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-action]');
      if (!btn || btn.disabled) return;
      soundEngine.unlock();
      const action = btn.dataset.action;

      const tab = this.state.activeTab;
      if (action === 'route') {
        const command = btn.dataset.command ?? '';
        const id = btn.dataset.id ?? '';
        if (command === 'watch') {
          this.closeModal();
          this.bus.emit('camera:terminal');
          return;
        }
        if (command === 'terminal-link') {
          this.bus.emit('scene:focusUpgrade', {tab: 'facilities', selector: '#route-terminal'});
          return;
        }
        if (command === 'desk-link') {
          this.bus.emit('scene:focusUpgrade', {tab: 'station', selector: '#route-desk'});
          return;
        }
        const message = this.routePanel.handle(this.state, command, id);
        soundEngine.playUiClick();
        if (message !== null) {
          this.bus.emit('state:changed');
          if (message) this.showToast(message);
          this.bus.emit('game:checkpoint');
        }
        this.renderActiveTab(true);
        return;
      }
      if (action === 'settings-page' && tab === 'settings' && this.settingsPages.open(btn.dataset.page)) {
        this.renderActiveTab(true);
        return;
      }
      if (action === 'section' && (tab === 'staff' || tab === 'facilities' || tab === 'stats') && btn.dataset.id) {
        this.groups[tab] = btn.dataset.id;
        this.renderActiveTab(true);
        return;
      }
      if (action === 'visit-lounge') {
        this.bus.emit('scene:focusUpgrade', { tab: 'facilities', selector: '#staff-lounge' });
        return;
      }
      if (action === 'bulk-promote') {
        this.confirmPromotion(btn.dataset.id ?? 'all');
        return;
      }
      if (action === 'ops-fuel') {
        if (this.routePanel.open) {
          this.bus.emit('scene:focusUpgrade', {tab: 'station', selector: '#fuel-market-section'});
          return;
        }
        this.tabContentEl.querySelector('#fuel-market-section')?.scrollIntoView({block:'start'});
        return;
      }
      if (action === 'ops-supply') {
        this.bus.emit('scene:focusUpgrade', {tab: 'facilities', selector: '[data-card-id="supply-chain-panel"]'});
        return;
      }
      if (action === 'lounge-upgrade') {
        if (performance.now() - this.lastLoungeUpgrade < 450) return;
        if (!upgradeLounge(this.state)) {
          this.showToast('Bakiye veya ofis seviyesi yetersiz.', 'warn');
          return;
        }
        soundEngine.playUpgradeBuy();
        this.lastLoungeUpgrade = performance.now();
        this.showToast('Dinlenme Ofisi Sv.' + this.state.loungeLevel, 'gold');
      } else if (action === 'break-policy' && this.state.officeLevel >= 2) {
        const id = btn.dataset.id;
        this.state.breakPolicy = id === 'early' || id === 'peak' ? id : 'balanced';
      } else if (action === 'supply-policy' && this.state.officeLevel >= 3) {
        const id = btn.dataset.id;
        this.state.supplyPolicy = id === 'safe' || id === 'economy' ? id : 'balanced';
      } else if (action === 'cash-reserve' && this.state.officeLevel >= 4) {
        this.state.cashReserve = Number(btn.dataset.id);
      } else if (action === 'catalog-filter') {
        this.catalogFilter = btn.dataset.id ?? 'all';
        this.renderActiveTab(true);
        return;
      }
      if (['break-policy', 'supply-policy', 'cash-reserve', 'lounge-upgrade'].includes(action ?? '')) {
        this.bus.emit('state:changed');
        this.renderActiveTab(true);
        return;
      }

      if (action === 'set-station-subtab') {
        const sub = btn.dataset.subtab;
        this.routePanel.open = false;
        if ((sub === 'ops' || sub === 'growth' || sub === 'market') && sub !== this.stationSubTab) {
          this.stationSubTab = sub;
          soundEngine.playUiClick();
          soundEngine.triggerHaptic(8);
          this.renderActiveTab(true);
          this.renderStationLiveTimers();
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
          this.showToast(`${res.member.name} terfi etti! (Sv.${res.member.level}/5)`, 'gold');
        } else {
          soundEngine.playError();
          this.showToast(res.reason ?? 'Terfi için yeterli bakiye yok.', 'warn');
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
      } else if (action === 'buy-station') {
        const id = btn.dataset.id as StationUpgradeId;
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
          this.renderActiveTab(true);
        }
      } else if (action === 'close-shop-detail') {
        this.selectedShopId = null;
        soundEngine.playUiClick();
        soundEngine.triggerHaptic(8);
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
      } else if (action === 'staff-break-free') {
        const res = triggerStaffBreak(this.state, false);
        if (res.ok) {
          soundEngine.playUiClick();
          soundEngine.triggerHaptic(10);
          this.bus.emit('staff:breakStarted', { instantPaid: false, durationSec: 12 });
          this.showToast(res.toast, 'info');
          this.bus.emit('state:changed');
        } else {
          soundEngine.playError();
          this.showToast(res.toast, 'warn');
        }
      } else if (action === 'staff-break-paid') {
        const res = triggerStaffBreak(this.state, true);
        if (res.ok) {
          soundEngine.playUpgradeBuy();
          soundEngine.triggerHaptic(10);
          this.bus.emit('staff:breakStarted', { instantPaid: true, durationSec: 0 });
          this.showToast(res.toast, 'success');
          this.bus.emit('state:changed');
        } else {
          soundEngine.playError();
          this.showToast(res.toast, 'warn');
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
      } else if(action==='night-brightness'){
        const b=btn.dataset.val;
        this.state.settings.nightBrightness=b==='dim'||b==='bright'?b:'normal';
        this.bus.emit('settings:changed');this.renderActiveTab(true);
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
      } else if (action === 'toggle-daily-report') {
        const nextVal = this.state.settings.showDailyReport === false;
        this.state.settings.showDailyReport = nextVal;
        if (!nextVal) {
          this.dismissZReport(true);
        }
        soundEngine.playUiClick();
        soundEngine.triggerHaptic(10);
        this.bus.emit('settings:changed');
        this.callbacks.onManualSave();
        this.renderActiveTab(true);
        this.showToast(
          nextVal ? 'Gün Sonu Z-Raporu kartı açıldı.' : 'Gün Sonu Z-Raporu kartı kapatıldı.',
          'info'
        );
      } else if (action === 'set-gift-mode') {
        const onlyOnUnlock = btn.dataset.val === 'unlock';
        if (this.state.settings.giftOnlyOnUnlock !== onlyOnUnlock) {
          this.state.settings.giftOnlyOnUnlock = onlyOnUnlock;
          soundEngine.playUiClick();
          soundEngine.triggerHaptic(10);
          this.bus.emit('settings:changed');
          this.callbacks.onManualSave();
          this.renderActiveTab(true);
          this.showToast(
            onlyOnUnlock
              ? 'Hediye paketi sadece ilk açılışta gösterilecek.'
              : 'Hediye paketi her seviye yükseltmesinde gösterilecek.',
            'info'
          );
        }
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
      } else if (action === 'set-festival-theme') {
        const raw = btn.dataset.val as FestivalThemeId | undefined;
        const found = FESTIVAL_THEMES.find((t) => t.id === raw);
        if (found) {
          this.state.settings.festivalTheme = found.id;
          soundEngine.playUiClick();
          soundEngine.triggerHaptic(10);
          this.bus.emit('festival:changed', { theme: found.id });
          this.bus.emit('settings:changed');
          this.callbacks.onManualSave();
          this.renderActiveTab(true);
          this.showToast(`Festival teması: ${found.label}`, 'success');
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
        const nextName = (input?.value ?? '').trim().slice(0, 24);
        if (nextName.length >= 2) {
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
        if (this.callbacks.onManualSave()) this.showToast('Oyun ilerlemesi güvenle kaydedildi.', 'success');
      } else if (action === 'reset-save') {
        soundEngine.triggerHaptic(10);
        this.openConfirmDialog(
          'Kaydı Sıfırla',
          'İstasyonunuzdaki tüm yükseltmeler, personel, tesisler, başarımlar ve istatistikler kalıcı olarak silinecek ve oyun baştan başlayacak. Emin misin?',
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
            <p class="start-kicker">2.5D AKARYAKIT YÖNETİM SİMÜLASYONU</p>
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
                ? `<div class="offline-pill">${iconSvg('sparkle', 16)} <span>Yokluğunda (${formatDuration(this.state.offlineAwaySec)} · kazanca dahil ${formatDuration(Math.min(7200, this.state.offlineAwaySec))}) <strong>+${formatTL(this.state.offlineEarnedPending)}</strong> kazanıldı!</span></div>`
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
    const weatherLabel = isRain ? (getCurrentSeason(this.state).snow && this.state.settings.weatherMode==='auto'?'Karlı':'Yağmurlu') : isNight ? 'Gece' : 'Gündüz';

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

    // Persistent Turbo Combo / Overdrive ("Altın Akış") pill
    const comboPill = q('combo-pill');
    if (comboPill) {
      const overdriveSec = this.state.overdriveTimerSec;
      const comboCount = this.state.comboCount;
      if (overdriveSec > 0) {
        comboPill.hidden = false;
        comboPill.className = 'combo-pill is-overdrive';
        if (this.lastComboIconName !== 'flame') {
          this.lastComboIconName = 'flame';
          const ic = q('combo-icon');
          if (ic) ic.innerHTML = iconSvg('flame', 14);
        }
        const ct = q('combo-text');
        if (ct) ct.textContent = `ALTIN AKIŞ • ${Math.ceil(overdriveSec)}sn`;
        const barFill = q('combo-bar-fill');
        if (barFill) {
          const pct = Math.max(0, Math.min(100, (overdriveSec / 10) * 100));
          barFill.style.width = `${pct.toFixed(1)}%`;
        }
      } else if (comboCount >= 2) {
        comboPill.hidden = false;
        comboPill.className = comboCount >= 5 ? 'combo-pill is-charged' : 'combo-pill';
        if (this.lastComboIconName !== 'bolt') {
          this.lastComboIconName = 'bolt';
          const ic = q('combo-icon');
          if (ic) ic.innerHTML = iconSvg('bolt', 14);
        }
        const ct = q('combo-text');
        if (ct) ct.textContent = `TURBO x${comboCount}`;
        const barFill = q('combo-bar-fill');
        if (barFill) {
          const charge = Number.isFinite(this.state.overdriveCharge) ? this.state.overdriveCharge : 0;
          const pct = Math.max(0, Math.min(100, charge));
          barFill.style.width = `${pct.toFixed(1)}%`;
        }
      } else {
        comboPill.hidden = true;
        comboPill.className = 'combo-pill';
      }
    }
  }

  private renderDecisionCard(): void {
    const decision = this.state.pendingDecision;
    if (!decision) {
      this.decisionCardEl.hidden = true;
      return;
    }

    this.decisionCardEl.hidden = false;
    this.decisionCardEl.classList.toggle('is-urgent', decision.remainingSec <= 6);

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
      const ops = this.state.staffOps;
      const fatigue = Math.max(0, Math.min(100, ops.fatigue));
      const resting = ops.restingSec > 0;
      const effPct = Math.round(getStaffEfficiencyMultiplier(this.state) * 100);
      const statusLabel = resting
        ? `Molada (${Math.ceil(ops.restingSec)}sn)`
        : fatigue >= 70
          ? 'Yorgun'
          : fatigue >= 35
            ? 'Normal'
            : 'Dinç';

      const valEl = this.tabContentEl.querySelector<HTMLElement>('[data-bind="staff-fatigue-val"]');
      if (valEl) valEl.textContent = `%${Math.round(fatigue)}`;
      const statusEl = this.tabContentEl.querySelector<HTMLElement>('[data-bind="staff-fatigue-status"]');
      if (statusEl) {
        statusEl.textContent = statusLabel;
        statusEl.className = `fatigue-status-badge ${
          resting ? 'is-resting' : fatigue >= 70 ? 'is-tired' : fatigue >= 35 ? 'is-normal' : 'is-fresh'
        }`;
      }
      const effEl = this.tabContentEl.querySelector<HTMLElement>('[data-bind="staff-eff-val"]');
      if (effEl) effEl.textContent = `Verim %${effPct}`;
      const barEl = this.tabContentEl.querySelector<HTMLElement>('[data-bind="staff-fatigue-bar"]');
      if (barEl) {
        barEl.style.width = `${fatigue.toFixed(1)}%`;
        barEl.className = `fuel-bar-fill ${
          resting ? 'tone-ok' : fatigue >= 70 ? 'tone-danger' : fatigue >= 35 ? 'tone-warn' : 'tone-ok'
        }`;
      }
      const restLbl = this.tabContentEl.querySelector<HTMLElement>('[data-bind="staff-rest-btn-label"]');
      if (restLbl) {
        restLbl.textContent = resting ? `Molada (${Math.ceil(ops.restingSec)}sn)` : 'Mola (12sn)';
      }

      if (Array.isArray(this.state.staffRoster)) {
        for (const member of this.state.staffRoster) {
          const energy = Math.max(0, Math.min(100, Math.round(member.energy)));
          const eVal = this.tabContentEl.querySelector<HTMLElement>(`[data-bind="roster-energy-val-${member.id}"]`);
          if (eVal) eVal.textContent = `%${energy}`;
          const eBar = this.tabContentEl.querySelector<HTMLElement>(`[data-bind="roster-energy-bar-${member.id}"]`);
          if (eBar) {
            eBar.style.width = `${energy}%`;
            eBar.className = `fuel-bar-fill ${energy >= 50 ? 'tone-ok' : energy >= 22 ? 'tone-warn' : 'tone-danger'}`;
          }
        }
      }
      return;
    }

    if (this.state.activeTab === 'facilities' && !this.selectedShopId) {
      const delivery = this.tabContentEl.querySelector('[data-bind="supply-status"]');
      if (delivery) delivery.textContent = supplyStatus(this.state);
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
            <span>En Yüksek Bahşiş</span>
            <strong>${formatTL(report.highestTip)}</strong>
          </div>
          <div class="z-report-kpi">
            <span>Yeni Keşfedilen Araç</span>
            <strong>${report.newVehiclesUnlocked}</strong>
          </div>
        </div>

        <div class="z-report-top-facility">
          <div class="z-report-top-left">
            <span class="z-report-top-label">${iconSvg('trophy', 14)} En Çok Kazandıran Tesis</span>
            <strong>${escapeHtml(report.topFacilityName)}</strong>
          </div>
          <span class="z-report-top-rev">${formatTL(report.topFacilityRevenue)}</span>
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

        ${report.prior?'<div class="ops-summary">Önceki güne göre · Araç '+(report.carsServed-report.prior.cars)+' · Kâr '+formatTL(report.netProfit-report.prior.profit)+' · En uzun bekleme '+Math.round((report.longestWait??0)-report.prior.wait)+' sn</div>':''}
        <div class="ops-summary">Maaş ${formatTL(report.payroll ?? 0)} · Stoksuz ${Math.round(report.shortageSec ?? 0)} sn · En uzun bekleme ${Math.round(report.longestWait ?? 0)} sn
          ${(report.routeOrders ?? 0) || (report.missedOrders ?? 0) || (report.routeRevenue ?? 0) ?
            `<p>Seferler · ${report.routeOrders ?? 0} satış · ${report.missedOrders ?? 0} kaçan sipariş · ${formatTL(report.routeRevenue ?? 0)} gelir</p>` : ''}
          ${this.state.officeLevel >= 5 ? '<p>' + advice(report) + '</p>' : ''}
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
    if (tab !== 'station') this.routePanel.open = false;
    if (tab !== 'facilities') {
      this.selectedShopId = null;
    }
    if (tab === 'settings') this.settingsPages.reset();
    this.mgmtModalEl.dataset.tab = tab;
    this.state.activeTab = tab;
    if (!this.modalOpen) {
      this.returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      document.getElementById('app')!.inert = true;
    }
    this.modalOpen = true;
    this.modalOpenedAtMs = performance.now();
    const tabMeta = TABS.find((t) => t.id === tab) ?? TABS[0];
    this.mgmtModalTitleEl.textContent = tabMeta.label;
    this.mgmtModalIconEl.innerHTML = iconSvg(tabMeta.icon, 16);
    this.mgmtModalEl.hidden = false;
    this.mgmtModalEl.querySelector<HTMLButtonElement>('[data-action="close-modal"]')?.focus({ preventScroll: true });
    this.renderTabBar();
    this.renderActiveTab(true);
    this.renderStationLiveTimers();
  }

  private closeModal(): void {
    this.routePanel.open = false;
    this.selectedShopId = null;
    if (!this.modalOpen && this.mgmtModalEl.hidden) return;
    this.pageScroll.set(this.renderedPage, this.tabContentEl.scrollTop);
    this.renderedPage = '';
    this.pressedPointer = null;
    this.modalOpen = false;
    this.mgmtModalEl.hidden = true;
    document.getElementById('app')!.inert = false;
    this.returnFocus?.focus({ preventScroll: true });
    this.returnFocus = null;
    document.getElementById('panel-feedback')!.replaceChildren();
    this.renderTabBar();
    this.flushQueuedZReport();
  }

  private renderTabBar(): void {
    const statsBadgeCount = getUnclaimedAchievementCount(this.state);

    for (const t of TABS) {
      const btn = this.tabBarEl.querySelector<HTMLButtonElement>(`button[data-tab="${t.id}"]`);
      if (!btn) continue;
      const active = this.modalOpen && this.state.activeTab === t.id;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');

      const badge = btn.querySelector<HTMLElement>(`[data-bind="badge-${t.id}"]`);
      if (badge) {
        if (t.id === 'stats' && statsBadgeCount > 0) {
          badge.hidden = false;
          badge.textContent = String(statsBadgeCount);
        } else {
          badge.hidden = true;
        }
      }
    }
  }

  private computeTabSignature(): string {
    const s = this.state;
    const god = isGodMode(s);
    const godSig = (god ? 'G1' : 'G0') + (s.activeTab === 'settings' ? '' : '|' + routeSignature(s));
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
      return `st|${s.waitingCars}|${s.supplyEta}|${godSig}|sub:${this.stationSubTab}|off:${officeLvl}:${officeAff}:${officePctBucket}|${afford}|inv:${invAfford}:${invLevels}|${s.pricingPolicy}|${fuelsSig}|h:${histSig}|all:${allAff}|${s.tankerActive}|${s.tankerStage}|${s.tankerFuelTarget}|${s.activeEvent?.id ?? ''}|c:${contractSig}|b:${buffActive}|sr:${starTenths}|cc:${s.stats.contractsCompleted}|rp:${comp.rivalPolicy}|pw:${comp.priceWarActive ? 1 : 0}|ad:${comp.adBudgetLevel}|cp:${campSig}:${campAff}|ly:${s.loyalty.tier}:${s.loyalty.members}:${loyAff}|exp:${s.stationExpansion}:${expAff}:${expPctBucket}|${Object.values(s.upgrades).join(',')}`;
    }
    if (s.activeTab === 'staff') {
      const afford = STAFF_UPGRADES.map((u) => {
        const lvl = s.staff[u.id];
        const effMax = Math.min(u.maxLevel, getMaxStaffAllowed(s, u.id));
        if (lvl >= u.maxLevel) return 'M';
        if (lvl >= effMax) return 'C';
        return s.cash >= getUpgradeCost(u, lvl) ? '1' : '0';
      }).join('');
      const trainAff = STAFF_UPGRADES.map((u) => {
        const tl = s.staffOps.training[u.id] ?? 0;
        const hired = s.staff[u.id] >= 1;
        if (tl >= STAFF_TRAINING_MAX_LEVEL) return 'M';
        if (!hired) return 'L';
        return s.cash >= getStaffTrainingCost(u.id, tl) ? '1' : '0';
      }).join('');
      const staffLvls = STAFF_UPGRADES.map((u) => s.staff[u.id]).join(',');
      const trainLvls = STAFF_UPGRADES.map((u) => s.staffOps.training[u.id] ?? 0).join(',');
      const rotCost = getInstantRotationCost(s);
      const canRot = s.cash >= rotCost ? '1' : '0';
      const resting = s.staffOps.restingSec > 0 ? '1' : '0';
      const rosterSig = (Array.isArray(s.staffRoster) ? s.staffRoster : [])
        .map((m) => {
          const promAff = m.level >= 5 ? 'M' : god || s.cash >= getStaffPromoteCost(m) ? '1' : '0';
          return `${m.id}:${m.level}:${m.status[0]}:${m.shift[0]}:${promAff}`;
        })
        .join(',');
      return `sf|${s.loungeLevel}|${s.loungeSeats?.join()}|${godSig}|off:${officeLvl}|exp:${s.stationExpansion}|${afford}|tr:${trainAff}|tl:${trainLvls}|sh:${s.staffOps.shiftMode}|r:${resting}|rot:${canRot}|${staffLvls}|rs:${rosterSig}`;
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
      const perMinSig = FACILITY_ID_LIST.map((id) => Math.round(getFacilityIncomePerMinute(s, id))).join(',');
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
      const rearLandSig = `${s.rearLandUnlocked ? 1 : 0}:${rearLandCheck.ok ? 1 : 0}`;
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
      const rearStatus = this.groups.facilities === 'rear'
        ? [s.loungeLevel, loungeAffordable(s), s.loungeSeats?.join(), s.investments.solarFarm, canBuyInvestment(s, 'solarFarm').ok,
          s.staffRoster.some(m => m.status === 'resting') ? Math.floor(s.stats.playTimeSec) : '',
          s.staffRoster.filter(m => m.status === 'resting').map(m => m.id).join()].join(':') : '';
      return `fc|${rearStatus}|${godSig}|off:${officeLvl}|shop:${this.selectedShopId ?? 'list'}|${afford}|pr:${pricingSig}|sub:${subSig}|pm:${perMinSig}|ds:${detailStatsSig}|pk:${parkingLvl}:${parkingAff}|aw:${airWaterLvl}:${airWaterAff}|rl:${rearLandSig}|rf:${rearFacSig}|ew:${eastWingSig}|hp:${hospSig}|sup:${s.supplyTruckActive ? 1 : 0}:${s.staff.warehouseClerk ?? 0}:${supplySig}:${supplyAllCan}|dec:${this.selectedDecorSlotId}:${decorPlacedEntries.length}:${decorAffSig}:${decorPlacedSig}|${Object.values(s.facilities).join(',')}`;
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
      const catalogSig = VEHICLE_CATALOG_IDS.map((vid) => {
        const entry = s.vehicleCatalog?.[vid];
        return entry ? `${entry.unlocked ? 1 : 0}:${entry.count}` : '0:0';
      }).join(',');
      const loanActive = Boolean(s.loan?.active && s.loan.remaining > 0.5);
      const loanRemBucket = loanActive ? Math.round((s.loan?.remaining ?? 0) / 100) : 0;
      const loanCanRepay = loanActive && s.cash >= Math.ceil(s.loan.remaining) ? 1 : 0;
      const finance = getFinanceSummary(s);
      const netProfitBucket = Math.round(finance.netProfitPerMin / 50);
      return `stat|${Math.round(s.dailyTracker.revenueTotal)}:${Math.round(s.dailyTracker.expenseTotal)}|off:${officeLvl}|rl:${s.rearLandUnlocked ? 1 : 0}|ew:${s.eastWingUnlocked ? 1 : 0}|pp:${s.pricingPolicy}|${s.stats.carsServed}|${s.stats.specialServed}|${s.stats.emergencyServed}|${s.stats.influencersServed}|${s.stats.carsWashed}|${s.stats.evCharged}|${s.stats.tiresServiced}|${s.stats.spillsCleaned}|${s.stats.contractsCompleted}|${s.stats.decisionsMade}|sr:${starTenths}|ms:${shareInt}|lm:${s.loyalty.members}|${Math.floor(s.stats.totalEarned / 25)}|${s.stats.incomeHistory.length}|${s.stats.incomeHistory[s.stats.incomeHistory.length - 1] ?? 0}|${s.claimedAchievements.length}|${getUnclaimedAchievementCount(s)}|fs:${facStatsSig}|fl:${facLvlsSig}|rf:${rearLvlsSig}|hp:${hospLvlsSig}|vc:${catalogSig}|ln:${loanActive ? 1 : 0}:${loanRemBucket}:${loanCanRepay}|np:${netProfitBucket}`;
    }
    const unlockedBrands = Array.isArray(s.unlockedBrandColors) ? s.unlockedBrandColors : ['crimson'];
    const brandAff = BRAND_COLOR_IDS.map((id) => {
      if (s.brandColor === id) return 'A';
      const def = BRAND_COLOR_THEMES[id];
      if (unlockedBrands.includes(id) || def.cost <= 0) return 'U';
      return s.cash >= def.cost ? '1' : '0';
    }).join('');
    const seasonId = getCurrentSeason(s).id;
    return `set|${godSig}|sn:${seasonId}|fest:${s.settings.festivalTheme ?? 'auto'}|dr:${s.settings.showDailyReport !== false ? 1 : 0}|go:${s.settings.giftOnlyOnUnlock ? 1 : 0}|fs:${s.settings.flagStyle ?? 'classic'}|off:${officeLvl}|${s.settings.soundEnabled}|${Math.round(s.settings.soundVolume * 100)}|${Math.round(s.settings.ambientVolume * 100)}|${s.settings.hapticsEnabled}|${s.settings.quality}|${s.settings.timeLock}|${s.settings.weatherMode}|${s.settings.gameSpeed}|${s.settings.reduceMotion}|${s.settings.orientationMode}|${s.settings.themeMode}|${s.settings.fontSize}|${s.settings.colorBlindSafe}|${s.settings.fpsMode}|${s.settings.autoQuality}|${s.stationName}|bc:${s.brandColor}:${brandAff}|nlt:${s.settings.nightLightTone ?? 'warm'}`;
  }

  private renderActiveTabIfNeeded(force: boolean): void {
    if (!this.modalOpen) return;
    if (this.pressedPointer !== null) return;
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

  private renderActiveTab(forceResetSig: boolean): void {
    if (!this.modalOpen || this.pressedPointer !== null) return;
    if (forceResetSig) {
      this.lastTabSignature = this.computeTabSignature();
    }
    const tab = this.state.activeTab;
    const settings = this.settingsPages;
    const routes = tab === 'station' && this.routePanel.open;
    const page = routes ? this.routePanel.page(this.state) : tab === 'settings' ? settings.page : tab === 'station' ? this.stationSubTab
      : tab === 'facilities' && this.selectedShopId ? this.selectedShopId : this.groups[tab];
    const key = tab + '/' + page;
    const samePage = this.renderedPage === key;
    const content = this.tabContentEl;
    if (this.renderedPage) this.pageScroll.set(this.renderedPage, content.scrollTop);
    if (tab === 'settings') this.mgmtModalTitleEl.textContent = settings.title;
    if (tab === 'station') this.mgmtModalTitleEl.textContent = routes ? 'Sefer masası' : 'İstasyon';
    this.backButton.hidden = !routes && (tab !== 'settings' || !settings.backLabel);
    this.backButton.textContent = routes ? '‹ Operasyon' : '‹ ' + settings.backLabel;
    const html = routes ? this.routePanel.render(this.state) : tab === 'station' ? this.buildStationTab()
      : tab === 'staff' ? this.buildStaffTab()
      : tab === 'facilities' ? this.buildFacilitiesTab()
      : tab === 'stats' ? this.buildStatsTab()
      : settings.render(() => this.buildSettingsTab());
    if (samePage && html === this.lastHtml) return;

    const active = document.activeElement;
    const focusKey = (el: HTMLElement) => el.id || el.closest('details')?.id + JSON.stringify(el.dataset);
    const focus = active instanceof HTMLElement && content.contains(active) &&
      (samePage || active.closest('.subtab-bar')) ? focusKey(active) : null;
    const open = samePage ? Array.from(content.querySelectorAll('details[open]'), item => item.id) : [];
    this.renderedPage = key;
    this.lastHtml = html;
    content.innerHTML = html;
    for (const detail of content.querySelectorAll('details')) detail.open = open.includes(detail.id);
    content.scrollTop = this.pageScroll.get(key) ?? 0;
    if (focus) {
      Array.from(content.querySelectorAll<HTMLElement>('button, input, summary'))
        .find(el => focusKey(el) === focus)?.focus({ preventScroll: true });
    } else if ((routes || (tab === 'settings' && settings.backLabel)) && !samePage) {
      this.backButton.focus({ preventScroll: true });
    }
    if (tab === 'settings') settings.restoreFocus(content);
  }

  private goBack(): void {
    if (this.routePanel.open) {
      this.routePanel.open = false;
      this.stationSubTab = 'ops';
      this.renderActiveTab(true);
      this.tabContentEl.querySelector<HTMLElement>('[data-command="open"]')?.focus({ preventScroll: true });
    } else if (this.state.activeTab === 'settings' && this.settingsPages.back()) {
      this.renderActiveTab(true);
    } else if (this.selectedShopId) {
      this.selectedShopId = null;
      this.renderActiveTab(true);
    } else {
      this.closeModal();
    }
  }

  private sections(current: string, labels: Record<string, string>): string {
    return `<nav class="subtab-bar section-nav" aria-label="Alt bölümler">${Object.entries(labels)
      .map(([id, label]) => `<button type="button" data-action="section" data-id="${id}"
        class="subtab-btn ${current === id ? 'is-active' : ''}" aria-pressed="${current === id}">${label}</button>`).join('')}</nav>`;
  }

  private buildStationTab(): string {
    const expCheck = canExpandStation(this.state);
    const officeCheck = canBuyOfficeUpgrade(this.state);
    const comp = this.state.competitor;

    const subTabBarHtml = `
      <div class="subtab-bar" role="tablist" aria-label="İstasyon alt sekmeleri">
        <button
          type="button"
          class="subtab-btn ${this.stationSubTab === 'ops' ? 'is-active' : ''}"
          role="tab"
          aria-selected="${this.stationSubTab === 'ops' ? 'true' : 'false'}"
          data-action="set-station-subtab"
          data-subtab="ops"
        >
          ${iconSvg('ops', 14)}
          <span>Operasyon</span>
        </button>
        <button
          type="button"
          class="subtab-btn ${this.stationSubTab === 'growth' ? 'is-active' : ''}"
          role="tab"
          aria-selected="${this.stationSubTab === 'growth' ? 'true' : 'false'}"
          data-action="set-station-subtab"
          data-subtab="growth"
        >
          ${iconSvg('growth', 14)}
          <span>Gelişim</span>
          ${expCheck.canExpand || officeCheck.ok ? '<span class="subtab-dot is-gold" aria-hidden="true"></span>' : ''}
        </button>
        <button
          type="button"
          class="subtab-btn ${this.stationSubTab === 'market' ? 'is-active' : ''}"
          role="tab"
          aria-selected="${this.stationSubTab === 'market' ? 'true' : 'false'}"
          data-action="set-station-subtab"
          data-subtab="market"
        >
          ${iconSvg('marketTab', 14)}
          <span>Pazar</span>
          ${comp.priceWarActive ? '<span class="subtab-dot is-alert" aria-hidden="true"></span>' : ''}
        </button>
      </div>
    `;

    if (this.stationSubTab === 'ops') {
      return `${subTabBarHtml}${this.routePanel.card(this.state)}${operations(this.state)}${this.buildStationOpsSubTab()}`;
    }
    if (this.stationSubTab === 'growth') {
      return `${subTabBarHtml}${this.buildStationGrowthSubTab()}`;
    }
    return `${subTabBarHtml}${this.buildStationMarketSubTab()}`;
  }

  private buildStationOpsSubTab(): string {
    const maxFuel = Math.max(1, getMaxFuelCapacity(this.state));
    const isDiscount = this.state.activeEvent?.id === 'tanker_discount';
    const allQuote = getTankerRefillQuote(this.state, 'all');

    const policiesHtml = (['economic', 'balanced', 'premium'] as PricingPolicy[])
      .map((pid) => {
        const p = PRICING_POLICIES[pid];
        const active = this.state.pricingPolicy === pid;
        const shortTag =
          pid === 'economic'
            ? '+%35 akış'
            : pid === 'balanced'
              ? 'Dengeli kâr'
              : '+%28 kâr • 2.2x VIP';
        return `
          <button
            type="button"
            class="policy-btn ${active ? 'is-active' : ''}"
            data-action="set-policy"
            data-policy="${pid}"
            aria-pressed="${active ? 'true' : 'false'}"
          >
            <span class="policy-top">
              <span class="policy-name">${p.label}</span>
              <span class="policy-price">${formatPriceDecimal(p.totemPrice)}</span>
            </span>
            <span class="policy-desc">${shortTag}</span>
          </button>
        `;
      })
      .join('');

    const fuelCardsHtml = FUEL_TYPE_LIST.map((ft) => {
      const def = FUEL_TYPES[ft];
      const stock = this.state.fuels[ft];
      const pct = Math.max(0, Math.min(100, (stock / maxFuel) * 100));
      const isLow = pct < 22;
      const tier = this.state.marketTiers[ft];
      const market = FUEL_MARKET_TIERS[tier];
      const trendIcon = market.trend === 'down' ? 'trendDown' : market.trend === 'up' ? 'trendUp' : 'trendFlat';
      const retailPrice = getFuelRetailPrice(this.state, ft);
      const quote = getTankerRefillQuote(this.state, ft);
      const canRefill = !this.state.tankerActive && quote.affordableLiters > 0;
      const isTargetActive =
        this.state.tankerActive && (this.state.tankerFuelTarget === ft || this.state.tankerFuelTarget === 'all');

      let btnText = 'Dolu';
      let btnClass = 'btn-secondary';
      if (isTargetActive) {
        btnText = this.state.tankerStage === 'refilling' ? 'Doluyor' : 'Yolda';
        btnClass = 'is-active';
      } else if (this.state.tankerActive) {
        btnText = 'Bekliyor';
      } else if (quote.affordableLiters > 0) {
        if (quote.isEmergencyFree) {
          btnText = 'Acil Doldur';
          btnClass = 'btn-gold';
        } else {
          btnText = `Doldur ${formatTL(quote.actualCost)}`;
          btnClass = isLow || tier === 'cheap' || isDiscount ? 'btn-gold' : 'btn-primary';
        }
      } else if (quote.missingLiters >= 15) {
        btnText = formatTL(quote.fullCost);
      }

      return `
        <article class="fuel-card fuel-card-${ft} ${isLow ? 'is-low' : ''}" data-fuel="${ft}">
          <div class="fuel-card-main">
            <div class="fuel-card-head">
              <span class="fuel-card-name">
                <span class="fuel-dot fuel-dot-${ft}"></span>
                ${def.label}
              </span>
              <span class="market-badge market-${market.id}">
                ${iconSvg(trendIcon, 11)}
                ${market.label}
              </span>
            </div>
            <div class="fuel-card-stock-row">
              <div class="fuel-card-stock">
                <strong>${formatLiters(stock)}</strong>
                <span>/ ${maxFuel} L</span>
              </div>
              <span class="fuel-card-unit">${formatPriceDecimal(retailPrice)}/L</span>
            </div>
            <div class="fuel-bar-track fuel-card-track">
              <div class="fuel-mini-fill fill-${ft} ${isLow ? 'is-low' : ''}" style="width:${pct.toFixed(1)}%"></div>
            </div>
          </div>
          <button
            type="button"
            class="btn fuel-refill-btn ${btnClass}"
            data-action="call-tanker-fuel"
            data-fuel="${ft}"
            aria-label="${def.label} deposunu doldur"
            ${!canRefill ? 'disabled' : ''}
          >
            ${iconSvg('truck', 14)}
            <span>${btnText}</span>
          </button>
        </article>
      `;
    }).join('');

    const allCanRefill = !this.state.tankerActive && allQuote.affordableLiters > 0;
    const allBtnText = this.state.tankerActive
      ? this.state.tankerStage === 'refilling'
        ? 'Tanker Dolum Yapıyor...'
        : 'Tanker Yolda...'
      : allQuote.affordableLiters > 0
        ? allQuote.isEmergencyFree
          ? `Acil Tüm Depolar (+${allQuote.affordableLiters} L)`
          : `Tüm Depoları Doldur (+${allQuote.affordableLiters} L • ${formatTL(allQuote.actualCost)})`
        : allQuote.missingLiters < 15
          ? 'Tüm Depolar Dolu'
          : `Tüm Depolar • Yetersiz (${formatTL(allQuote.fullCost)})`;

    const activeContract = this.state.activeContract;
    const availableContracts = getAvailableContracts(this.state);
    const goalText = (metric: 'cars' | 'liters' | 'special', target: number) =>
      metric === 'cars' ? `${target} araç` : metric === 'liters' ? `${target} L yakıt` : `${target} özel hizmet`;

    const activeContractHtml = activeContract
      ? (() => {
          const cur = Math.min(activeContract.target, Math.floor(activeContract.progress));
          const unit = activeContract.metric === 'liters' ? ' L' : '';
          const pct = Math.max(0, Math.min(100, (activeContract.progress / Math.max(1, activeContract.target)) * 100));
          return `
            <div class="contract-active-card">
              <div class="contract-active-head">
                <div class="contract-active-title">
                  ${iconSvg('clipboard', 14)}
                  <strong>${escapeHtml(activeContract.title)}</strong>
                </div>
                <span class="contract-timer-tag" data-bind="active-contract-timer">${Math.ceil(activeContract.remainingSec)}sn</span>
              </div>
              <div class="contract-active-meta">
                ${busyRoute(this.state) ? '<span>Sefer bitene kadar süre ve ilerleme duraklatıldı.</span>' : ''}
                <span>Hedef: ${goalText(activeContract.metric, activeContract.target)}</span>
                <span class="contract-reward-group">
                  <strong class="contract-reward-cash">+${formatTL(activeContract.rewardCash)}</strong>
                  <span class="contract-buff-tag">+%25 Buff</span>
                </span>
              </div>
              <div class="contract-prog-row">
                <div class="fuel-bar-track contract-bar-track">
                  <div class="fuel-bar-fill tone-gold" data-bind="active-contract-bar-fill" style="width:${pct.toFixed(1)}%"></div>
                </div>
                <span class="contract-prog-count" data-bind="active-contract-count">${cur}/${activeContract.target}${unit}</span>
              </div>
            </div>
          `;
        })()
      : this.state.contractBuffSec > 0
        ? `
          <div class="contract-buff-banner">
            ${iconSvg('flame', 15)}
            <span>Kontrat Bonusu +%25 • <strong data-bind="contract-buff-timer">${Math.ceil(this.state.contractBuffSec)}sn</strong></span>
          </div>
        `
        : '';

    const contractCardsHtml = availableContracts
      .map((c) => {
        const isCurrent = activeContract?.id === c.id;
        return `
          <article class="contract-card ${isCurrent ? 'is-current' : ''}">
            <div class="contract-card-main">
              <div class="contract-card-top">
                <span class="contract-card-title">${escapeHtml(c.title)}</span>
                <span class="contract-card-meta">${goalText(c.metric, c.target)} • ${formatDuration(c.durationSec)}</span>
              </div>
              <div class="contract-card-reward">
                <strong>+${formatTL(c.rewardCash)}</strong>
                <span class="contract-buff-mini">+%25 / ${formatDuration(c.buffDurationSec)}</span>
              </div>
            </div>
            <button
              type="button"
              class="btn ${activeContract ? 'btn-secondary' : 'btn-gold'} contract-accept-btn"
              data-action="accept-contract"
              data-id="${c.id}"
              ${activeContract ? 'disabled' : ''}
            >
              ${isCurrent ? 'Aktif' : 'Kabul Et'}
            </button>
          </article>
        `;
      })
      .join('');

    return `
      <div id="policy-section" class="panel-section">
        <div class="section-row">
          <h2 class="section-title">Fiyat Politikası</h2>
          <span class="section-hint">Yol tabelası anında güncellenir</span>
        </div>
        <div class="policy-grid">${policiesHtml}</div>
      </div>

      <div id="fuel-market-section" class="panel-section">
        <div class="section-row">
          <h2 class="section-title">${iconSvg('drop', 15)} Yakıt Borsası &amp; 3 Depo</h2>
          <span class="section-hint">${isDiscount ? '%50 Tanker İndirimi Aktif!' : 'Ucuz dönemde depo doldur'}</span>
        </div>
        ${renderFuelMarketChartSvg(this.state.marketHistory)}
        <div class="fuel-market-grid">${fuelCardsHtml}</div>
        <button
          type="button"
          class="btn ${allCanRefill ? 'btn-gold' : 'btn-secondary'} fuel-refill-all-btn"
          data-action="call-tanker-fuel"
          data-fuel="all"
          ${!allCanRefill ? 'disabled' : ''}
        >
          ${iconSvg('truck', 15)}
          <span>${allBtnText}</span>
        </button>
      </div>

      <div id="contracts-section" class="panel-section">
        <div class="section-row">
          <h2 class="section-title">${iconSvg('clipboard', 15)} Filo Kontratları</h2>
          <span class="section-hint">Nakit + %25 gelir bonusu</span>
        </div>
        ${activeContractHtml}
        <div class="contracts-grid">${contractCardsHtml}</div>
      </div>
    `;
  }

  private buildStationGrowthSubTab(): string {
    const god = isGodMode(this.state);
    const officeLevel = Math.max(1, Math.min(OFFICE_MAX_LEVEL, Math.floor(this.state.officeLevel ?? 1)));
    const officeDef = getOfficeLevelDef(officeLevel);
    const officeCheck = canBuyOfficeUpgrade(this.state);
    const nextOfficeDef = officeCheck.next;
    const officeCost = getOfficeUpgradeCost(officeLevel);
    const officePct =
      nextOfficeDef && officeCost > 0
        ? god
          ? 100
          : Math.max(0, Math.min(100, (this.state.cash / officeCost) * 100))
        : 100;

    const officeStepperHtml = OFFICE_LEVEL_DEFS.map((lvlDef) => {
      const stateCls =
        lvlDef.level < officeLevel
          ? 'is-done'
          : lvlDef.level === officeLevel
            ? 'is-current'
            : nextOfficeDef && lvlDef.level === nextOfficeDef.level
              ? 'is-next'
              : '';
      return `
        <div class="exp-step ${stateCls}">
          <span class="exp-step-dot">${lvlDef.level}</span>
          <span class="exp-step-label">Sv.${lvlDef.level}</span>
        </div>
      `;
    }).join('');

    const officeSectionHtml = `
      <div id="office-section" class="panel-section">
        <div class="section-row">
          <h2 class="section-title">${iconSvg('building', 15)} Yönetim Ofisi</h2>
          <span class="section-hint">Sv.${officeLevel}/${OFFICE_MAX_LEVEL} • Ana Merkez</span>
        </div>
        <article class="office-hq-card ${officeCheck.ok ? 'is-ready' : ''} ${officeCheck.isMax ? 'is-maxed' : ''}" data-card-id="office-hq">
          <div class="office-hq-top">
            <div class="office-hq-title-wrap">
              <span class="office-hq-badge">${iconSvg('crown', 12)} Sv.${officeLevel}/${OFFICE_MAX_LEVEL} • ${escapeHtml(officeDef.name)}</span>
            </div>
            <div class="expansion-stepper office-stepper" aria-label="Yönetim Ofisi Sv.${officeLevel} / ${OFFICE_MAX_LEVEL}">
              ${officeStepperHtml}
            </div>
          </div>

          <button class="btn btn-secondary" data-action="set-station-subtab" data-subtab="ops">Operasyon Merkezi</button>
          <p class="card-desc office-hq-desc">${escapeHtml(officeDef.description)}</p>

          <div class="office-caps-row">
            <span class="office-cap-pill">Maks. Saha: <strong>T${officeDef.maxExpansionTier}</strong></span>
            <span class="office-cap-pill">Maks. Pompa: <strong>${officeDef.maxPumps}</strong></span>
            <span class="office-cap-pill">Maks. Dükkan: <strong>Sv.${officeDef.maxFacilityLevel}</strong></span>
            <span class="office-cap-pill">Personel: <strong>x${officeDef.staffCapMult}</strong></span>
          </div>

          ${
            officeLevel < OFFICE_MAX_LEVEL && nextOfficeDef
              ? `
            <div class="office-next-box">
              <div class="office-next-head">
                <strong>Sonraki Seviye: ${escapeHtml(nextOfficeDef.name)}</strong>
                <span class="expansion-next-cost">${formatTL(officeCost)}</span>
              </div>
              <div class="office-unlocks-list">
                ${nextOfficeDef.unlocks
                  .map((u) => `<span class="office-unlock-pill">${iconSvg('check', 11)} ${escapeHtml(u)}</span>`)
                  .join('')}
              </div>
              <div class="expansion-action-row">
                <div class="expansion-progress-wrap">
                  <div class="fuel-bar-track expansion-bar-track">
                    <div class="fuel-bar-fill ${officeCheck.ok ? 'tone-ok' : 'tone-gold'}" style="width:${officePct.toFixed(1)}%"></div>
                  </div>
                  <span class="expansion-progress-text">${formatTL(Math.min(this.state.cash, officeCost))} / ${formatTL(officeCost)}</span>
                </div>
                <button
                  type="button"
                  class="btn ${officeCheck.ok ? 'btn-gold' : 'btn-secondary'} office-upgrade-btn"
                  data-action="buy-office"
                  ${!officeCheck.ok ? 'disabled' : ''}
                >
                  ${iconSvg('building', 14)}
                  <span>Ofisi Yükselt (${formatTL(officeCost)})</span>
                </button>
              </div>
            </div>
          `
              : `
            <div class="office-max-row">
              <div class="expansion-max-banner office-max-banner">
                ${iconSvg('crown', 15)}
                <span>Genel Merkez Kulesi maksimum seviyede! Tüm tesis ve personel limitleri açık.</span>
              </div>
              <button
                type="button"
                class="btn btn-secondary office-upgrade-btn is-maxed"
                data-action="buy-office"
                disabled
              >
                ${iconSvg('check', 14)}
                <span>Maksimum</span>
              </button>
            </div>
          `
          }
        </article>
      </div>
    `;

    const expCheck = canExpandStation(this.state);
    const curExp = expCheck.current;
    const nextExp = expCheck.next;
    const expReqOffice = nextExp
      ? (expCheck.requiredOfficeLevel ?? getRequiredOfficeLevelForExpansion(nextExp.tier))
      : 1;
    const expOfficeLocked = !god && Boolean(nextExp && (expCheck.officeLocked || officeLevel < expReqOffice));
    const expPct = nextExp
      ? god
        ? 100
        : Math.max(0, Math.min(100, (this.state.cash / Math.max(1, nextExp.cost)) * 100))
      : 100;
    const curTrafficBonusPct = Math.round((curExp.trafficMult - 1) * 100);
    const curProfitBonusPct = Math.round((curExp.profitMult - 1) * 100);
    const expStepperHtml = STATION_EXPANSIONS.map((tierDef) => {
      const stateCls =
        tierDef.tier < curExp.tier
          ? 'is-done'
          : tierDef.tier === curExp.tier
            ? 'is-current'
            : nextExp && tierDef.tier === nextExp.tier
              ? 'is-next'
              : '';
      return `
        <div class="exp-step ${stateCls}">
          <span class="exp-step-dot">${tierDef.tier}</span>
          <span class="exp-step-label">Sv.${tierDef.tier}</span>
        </div>
      `;
    }).join('');

    const expansionSectionHtml = `
      <div id="expansion-section" class="panel-section">
        <div class="section-row">
          <h2 class="section-title">${iconSvg('expand', 15)} İstasyon Büyütme</h2>
          <span class="section-hint">${escapeHtml(curExp.shortLabel)} / 4</span>
        </div>
        <div class="expansion-card ${expCheck.canExpand ? 'is-ready' : ''} ${!nextExp ? 'is-maxed' : ''} ${expOfficeLocked ? 'is-office-locked' : ''}">
          <div class="expansion-top">
            <div class="expansion-title-wrap">
              <span class="expansion-tier-pill">${escapeHtml(curExp.shortLabel)}</span>
              <strong class="expansion-name">${escapeHtml(curExp.name)}</strong>
            </div>
            <div class="expansion-stepper" aria-label="Saha seviyesi ${curExp.tier} / 4">
              ${expStepperHtml}
            </div>
          </div>

          <div class="expansion-stats-row">
            <span>Pompa: <strong>${curExp.maxPumps}</strong></span>
            <span>Aktif Şerit: <strong>${getTotalActiveFuelingLanes(this.state)}</strong></span>
            <span>Trafik: <strong>+${curTrafficBonusPct}%</strong></span>
            <span>Gelir: <strong>+${curProfitBonusPct}%</strong></span>
            <span>EV: <strong>${curExp.evSlotCount}</strong></span>
            <span>Servis: <strong>${curExp.carWashSlotCount}x</strong></span>
          </div>

          ${
            nextExp
              ? `
            <div class="expansion-next-box">
              <div class="expansion-next-head">
                <strong>Sonraki: ${escapeHtml(nextExp.name)} (${escapeHtml(nextExp.shortLabel)})</strong>
                <span class="expansion-next-cost">${formatTL(nextExp.cost)}</span>
              </div>
              <div class="expansion-highlights">
                ${nextExp.highlights
                  .map((hl) => `<span class="expansion-hl-chip">${iconSvg('check', 11)} ${escapeHtml(hl)}</span>`)
                  .join('')}
              </div>
              ${
                expOfficeLocked
                  ? `<div class="office-gate-pill">${iconSvg('building', 12)} <span>Ofis Sv.${expReqOffice} Gerekli</span></div>`
                  : ''
              }
              <div class="expansion-action-row">
                <div class="expansion-progress-wrap">
                  <div class="fuel-bar-track expansion-bar-track">
                    <div class="fuel-bar-fill ${expCheck.canExpand ? 'tone-ok' : 'tone-gold'}" style="width:${expPct.toFixed(1)}%"></div>
                  </div>
                  <span class="expansion-progress-text">${formatTL(Math.min(this.state.cash, nextExp.cost))} / ${formatTL(nextExp.cost)}</span>
                </div>
                <button
                  type="button"
                  class="btn ${expCheck.canExpand ? 'btn-gold' : 'btn-secondary'} expansion-buy-btn"
                  data-action="expand-station"
                  ${!expCheck.canExpand ? 'disabled' : ''}
                >
                  ${iconSvg(expOfficeLocked ? 'building' : 'expand', 14)}
                  <span>${
                    expOfficeLocked
                      ? `Ofis Sv.${expReqOffice} Gerekli`
                      : expCheck.canExpand
                        ? `Büyüt • ${formatTL(nextExp.cost)}`
                        : formatTL(nextExp.cost)
                  }</span>
                </button>
              </div>
            </div>
          `
              : `
            <div class="expansion-max-banner">
              ${iconSvg('crown', 16)}
              <span>Maksimum saha büyüklüğüne ulaşıldı! ${escapeHtml(curExp.name)} tam kapasite çalışıyor.</span>
            </div>
          `
          }
        </div>
      </div>
    `;

    const dualSideUnlocked = isDualSideFuelingUnlocked(this.state);

    const expMaxPumps = curExp.maxPumps;
    const stationCardsHtml = STATION_UPGRADES.map((def) => {
      if (def.id === 'parkingLot') {
        return this.buildParkingLotCard('station');
      }
      if (def.id === 'airWater') {
        return this.buildAirWaterCard('station');
      }
      const lvl = this.state.upgrades[def.id];
      const nextLevel = lvl + 1;
      const maxed = lvl >= def.maxLevel;
      const reqOffice =
        def.id === 'pumps'
          ? getRequiredOfficeLevelForPump(nextLevel)
          : getRequiredOfficeLevelForStationUpgrade(def.id, nextLevel);
      const officeLocked = !god && !maxed && officeLevel < reqOffice;
      const cappedByExpansion = !god && def.id === 'pumps' && !maxed && !officeLocked && lvl >= expMaxPumps;
      const requiredTier = nextLevel <= 4 ? 1 : nextLevel === 5 ? 2 : 3;
      const cost = getUpgradeCost(def, lvl);
      const canBuy = !maxed && (god || (!officeLocked && !cappedByExpansion && this.state.cash >= cost));
      const effectLabel =
        def.id === 'pumps'
          ? `${lvl} / ${def.maxLevel} Pompa Adası${dualSideUnlocked ? ` (${lvl * 2} Dolum Şeridi)` : ''}`
          : def.effectText(lvl);
      return `
        <article class="upgrade-card ${cappedByExpansion || officeLocked ? 'is-expansion-capped' : ''}" data-card-id="station-${def.id}">
          <div class="card-icon">${iconSvg(def.icon, 20)}</div>
          <div class="card-info">
            <div class="card-head">
              <h3>${def.name}</h3>
              <span class="level-tag">Sv.${lvl}/${def.maxLevel}</span>
            </div>
            <p class="card-desc">${def.description}</p>
            <div class="card-effect">${effectLabel}</div>
            ${
              officeLocked
                ? `<div class="office-gate-pill">${iconSvg('building', 11)} <span>Ofis Sv.${reqOffice} Gerekli</span></div>`
                : cappedByExpansion
                  ? `<div class="pump-lock-hint">${iconSvg('expand', 11)} <span>${nextLevel}. pompa için Saha Sv.${requiredTier} gerekli</span></div>`
                  : ''
            }
          </div>
          <button
            type="button"
            class="buy-btn ${maxed ? 'is-maxed' : canBuy ? 'can-buy' : ''}"
            data-action="buy-station"
            data-id="${def.id}"
            ${!canBuy ? 'disabled' : ''}
          >
            ${
              maxed
                ? `${iconSvg('check', 15)} <span>MAKS</span>`
                : officeLocked
                  ? `<span>Ofis Sv.${reqOffice} Gerekli</span>`
                  : cappedByExpansion
                    ? `<span>Saha Sv.${requiredTier}</span>`
                    : `<span>${formatTL(cost)}</span>`
            }
          </button>
        </article>
      `;
    }).join('');

    const investmentCardsHtml = this.buildInvestmentCards();

    return `
      ${officeSectionHtml}

      ${expansionSectionHtml}

      <div class="panel-section">
        <div class="section-row">
          <h2 class="section-title">İstasyon Yükseltmeleri</h2>
          <span class="section-hint">Pompa ve depo kapasitesini büyüt</span>
        </div>
        <div class="cards-grid">${stationCardsHtml}</div>
      </div>

      <div id="investments-section" class="panel-section">
        <div class="section-row">
          <h2 class="section-title">${iconSvg('prestige', 15)} Büyük Yatırımlar</h2>
          <span class="section-hint">Kalıcı yüksek gelir &amp; prestij yatırımları</span>
        </div>
        <div class="cards-grid">${investmentCardsHtml}</div>
      </div>
    `;
  }

  private buildStationMarketSubTab(): string {
    const comp = this.state.competitor;
    const youShare = Math.max(15, Math.min(92, comp.marketShare));
    const rivalShare = Math.max(0, 100 - youShare);
    const rivalPolicyDef = PRICING_POLICIES[comp.rivalPolicy];
    const adPillsHtml = AD_BUDGET_TIERS.map((tier) => {
      const active = comp.adBudgetLevel === tier.level;
      const costText = tier.costPerSec > 0 ? `${formatRateTL(tier.costPerSec)}` : 'Ücretsiz';
      const boostText = tier.shareGainPerMin > 0 ? `+%${tier.shareGainPerMin.toFixed(1).replace('.', ',')}/dk` : 'Temel';
      return `
        <button
          type="button"
          class="ad-tier-btn ${active ? 'is-active' : ''}"
          data-action="set-ad-budget"
          data-level="${tier.level}"
          aria-pressed="${active ? 'true' : 'false'}"
          title="${escapeHtml(tier.desc)}"
        >
          <span class="ad-tier-name">${tier.label}</span>
          <span class="ad-tier-meta">${costText} • ${boostText}</span>
        </button>
      `;
    }).join('');

    const activeCamp = comp.activeCampaign;
    const campaignAreaHtml = activeCamp
      ? (() => {
          const campPct = Math.max(0, Math.min(100, (activeCamp.remainingSec / Math.max(1, activeCamp.durationSec)) * 100));
          return `
            <div class="campaign-active-box">
              <div class="campaign-active-head">
                <span class="campaign-active-title">${iconSvg('megaphone', 14)} <strong>${escapeHtml(activeCamp.title)}</strong></span>
                <span class="contract-timer-tag" data-bind="active-campaign-timer">${Math.ceil(activeCamp.remainingSec)}sn</span>
              </div>
              <div class="campaign-active-sub">
                <span>+${Math.round((activeCamp.trafficMult - 1) * 100)}% trafik • +${activeCamp.shareGainPerMin.toFixed(1).replace('.', ',')}%/dk pazar payı</span>
              </div>
              <div class="fuel-bar-track">
                <div class="fuel-bar-fill tone-gold" data-bind="active-campaign-bar-fill" style="width:${campPct.toFixed(1)}%"></div>
              </div>
            </div>
          `;
        })()
      : `
        <div class="campaigns-grid">
          ${CAMPAIGN_LIST.map((cp) => {
            const canLaunch = isGodMode(this.state) || this.state.cash >= cp.cost;
            const trafficPct = Math.round((cp.trafficMult - 1) * 100);
            const discPct = Math.round((1 - cp.discountMult) * 100);
            const effectBits = [
              `+%${trafficPct} trafik`,
              `+%${cp.shareGainPerMin.toFixed(1).replace('.', ',')}/dk`,
              discPct > 0 ? `-%${discPct} fiyat` : `${cp.durationSec}sn`,
            ];
            return `
              <article class="campaign-card ${cp.id === 'price_war_counter' && comp.priceWarActive ? 'is-recommended' : ''}">
                <div class="campaign-card-top">
                  <span class="campaign-card-icon">${iconSvg(cp.icon, 16)}</span>
                  <div class="campaign-card-info">
                    <div class="campaign-card-title">${escapeHtml(cp.title)}</div>
                    <div class="campaign-card-effect">${effectBits.join(' • ')}</div>
                  </div>
                </div>
                <button
                  type="button"
                  class="btn ${canLaunch ? 'btn-gold' : 'btn-secondary'} campaign-launch-btn"
                  data-action="launch-campaign"
                  data-id="${cp.id}"
                  ${!canLaunch ? 'disabled' : ''}
                >
                  <span>${formatTL(cp.cost)}</span>
                </button>
              </article>
            `;
          }).join('')}
        </div>
      `;

    const god = isGodMode(this.state);
    const loyaltyIdx = Math.max(0, Math.min(LOYALTY_TIERS.length - 1, Math.floor(this.state.loyalty.tier)));
    const curLoyalty = LOYALTY_TIERS[loyaltyIdx];
    const nextLoyalty = LOYALTY_TIERS[loyaltyIdx + 1] ?? null;
    const canUpgradeLoyalty = nextLoyalty !== null && (god || this.state.cash >= nextLoyalty.upgradeCost);

    return `
      <div id="competitor-section" class="panel-section">
        <div class="section-row">
          <h2 class="section-title">${iconSvg('megaphone', 15)} Rekabet ve Pazar Payı</h2>
          <span class="section-hint">Rakip: ${escapeHtml(comp.name)}</span>
        </div>
        <div class="competitor-card ${comp.priceWarActive ? 'is-war' : ''}">
          <div class="competitor-head">
            <div class="competitor-versus">
              <span class="competitor-you">${escapeHtml(this.state.stationName)} <strong data-bind="market-share-val">%${youShare.toFixed(1).replace('.', ',')}</strong></span>
              <span class="competitor-rival">${escapeHtml(comp.name)} <strong data-bind="rival-share-val">%${rivalShare.toFixed(1).replace('.', ',')}</strong></span>
            </div>
            <span class="rival-policy-badge policy-tone-${comp.rivalPolicy}">Rakip: ${rivalPolicyDef.label}</span>
          </div>

          <div class="share-split-bar" role="img" aria-label="Pazar payı: sizin %${Math.round(youShare)}, rakip %${Math.round(rivalShare)}">
            <div class="share-split-you" data-bind="market-share-bar-you" style="width:${youShare.toFixed(1)}%"></div>
          </div>

          ${
            comp.priceWarActive
              ? `
            <div class="price-war-strip" role="alert">
              <span class="price-war-left">
                ${iconSvg('siren', 15)}
                <strong>Fiyat Savaşı Aktif! Rakip fiyatları kırdı.</strong>
              </span>
              <span class="price-war-timer" data-bind="price-war-timer">${Math.ceil(comp.priceWarRemainingSec)}sn</span>
            </div>
          `
              : ''
          }

          <div class="competitor-subblock">
            <div class="competitor-subhead">
              <span>Reklam Bütçesi</span>
              <span class="section-hint">${escapeHtml(AD_BUDGET_TIERS[comp.adBudgetLevel]?.desc ?? '')}</span>
            </div>
            <div class="ad-tier-grid">${adPillsHtml}</div>
          </div>

          <div class="competitor-subblock">
            <div class="competitor-subhead">
              <span>${activeCamp ? 'Aktif Kampanya' : 'Kampanyalar'}</span>
              <span class="section-hint">${activeCamp ? 'Süreli trafik & pazar payı desteği' : 'Pazar payını hızla büyüt'}</span>
            </div>
            ${campaignAreaHtml}
          </div>
        </div>
      </div>

      <div id="loyalty-section" class="panel-section">
        <div class="section-row">
          <h2 class="section-title">${iconSvg('badgePercent', 15)} Sadakat Kulübü</h2>
          <span class="section-hint">${this.state.loyalty.members} kayıtlı üye</span>
        </div>
        <div class="loyalty-card">
          <div class="loyalty-main">
            <div class="loyalty-head">
              <span class="loyalty-tier-badge tier-${curLoyalty.tier}">${iconSvg('card', 13)} ${curLoyalty.label}</span>
              <span class="loyalty-members"><strong>${this.state.loyalty.members}</strong> Üye</span>
            </div>
            <p class="card-desc">${escapeHtml(curLoyalty.desc)}</p>
            <div class="loyalty-kpis">
              <span>İndirim: <strong>%${curLoyalty.discountPct}</strong></span>
              <span>Trafik: <strong>+%${Math.round(curLoyalty.trafficBonus * 100)}</strong></span>
              <span>Bahşiş: <strong>+%${Math.round(curLoyalty.tipBonus * 100)}</strong></span>
              <span>Kalkan: <strong>%${Math.round(curLoyalty.priceWarShield * 100)}</strong></span>
            </div>
          </div>
          ${
            nextLoyalty
              ? `
            <button
              type="button"
              class="btn ${canUpgradeLoyalty ? 'btn-primary' : 'btn-secondary'} loyalty-upgrade-btn"
              data-action="upgrade-loyalty"
              ${!canUpgradeLoyalty ? 'disabled' : ''}
            >
              <span>${nextLoyalty.label}</span>
              <strong>${formatTL(nextLoyalty.upgradeCost)}</strong>
            </button>
          `
              : `<div class="loyalty-max-badge">${iconSvg('check', 15)} <span>MAKS</span></div>`
          }
        </div>
      </div>
    `;
  }

  private buildStaffTab(): string {
    const ops = this.state.staffOps;
    const fatigue = Math.max(0, Math.min(100, ops.fatigue));
    const resting = ops.restingSec > 0;
    const effPct = Math.round(getStaffEfficiencyMultiplier(this.state) * 100);
    const statusLabel = resting
      ? `Molada (${Math.ceil(ops.restingSec)}sn)`
      : fatigue >= 70
        ? 'Yorgun'
        : fatigue >= 35
          ? 'Normal'
          : 'Dinç';
    const statusTone = resting ? 'is-resting' : fatigue >= 70 ? 'is-tired' : fatigue >= 35 ? 'is-normal' : 'is-fresh';
    const barTone = resting ? 'tone-ok' : fatigue >= 70 ? 'tone-danger' : fatigue >= 35 ? 'tone-warn' : 'tone-ok';
    const rotCost = getInstantRotationCost(this.state);
    const canPaidRot = (isGodMode(this.state) || this.state.cash >= rotCost) && fatigue > 0;

    const shiftModesHtml = (['standard', 'extended', 'double'] as ShiftMode[])
      .map((modeId) => {
        const def = SHIFT_MODES[modeId];
        const active = ops.shiftMode === modeId;
        const shortName =
          modeId === 'standard' ? 'Standart' : modeId === 'extended' ? 'Yoğun' : 'Çift';
        const wageLabel = def.wagePerSec > 0 ? '+' + formatRateTL(def.wagePerSec) : 'Ek ücret yok';
        const speedPct = Math.round(def.speedMult * 100);
        return `
          <button
            type="button"
            class="shift-mode-btn ${active ? 'is-active' : ''}"
            data-action="set-shift-mode"
            data-mode="${modeId}"
            aria-pressed="${active ? 'true' : 'false'}"
            title="${escapeHtml(def.desc)}"
          >
            <span class="shift-mode-name">${shortName}</span>
            <span class="shift-mode-meta">%${speedPct} • ${wageLabel}</span>
          </button>
        `;
      })
      .join('');

    const god = isGodMode(this.state);
    const officeLvl = Math.max(1, Math.min(OFFICE_MAX_LEVEL, Math.floor(this.state.officeLevel ?? 1)));
    const resolveStaffIcon = (icon: string): string => {
      if (icon === 'warehouse') return 'truck';
      if (icon === 'valet') return 'car';
      return icon;
    };
    const staffRoleLabelMap: Record<StaffId, string> = {
      attendant: 'Pompacı',
      cashier: 'Kasiyer',
      ledSign: 'Tabela Uzmanı',
      manager: 'İstasyon Müdürü',
      technician: 'Teknisyen',
      security: 'Güvenlik',
      detailer: 'Detay Uzmanı',
      barista: 'Barista',
      valet: 'Vale',
      warehouseClerk: 'Depo Görevlisi',
    };
    const cardsHtml = STAFF_UPGRADES.map((def) => {
      const training = this.groups.staff === 'training';
      const lvl = this.state.staff[def.id];
      if (training && !lvl) return '';
      const effectiveMax = god ? def.maxLevel : Math.min(def.maxLevel, getMaxStaffAllowed(this.state, def.id));
      const maxed = lvl >= def.maxLevel;
      const cappedByExpansion = !god && !maxed && lvl >= effectiveMax;
      const reqTier = cappedByExpansion ? getRequiredExpansionTierForStaff(def.id, lvl + 1) : null;
      const needsHigherOffice =
        cappedByExpansion &&
        (reqTier === null || reqTier <= this.state.stationExpansion) &&
        officeLvl < OFFICE_MAX_LEVEL;
      const nextOfficeForStaff = Math.min(OFFICE_MAX_LEVEL, officeLvl + 1);
      const cost = getUpgradeCost(def, lvl);
      const canBuy = !maxed && (god || (!cappedByExpansion && this.state.cash >= cost));

      const trainLvl = ops.training[def.id] ?? 0;
      const trainMaxed = trainLvl >= STAFF_TRAINING_MAX_LEVEL;
      const trainCost = getStaffTrainingCost(def.id, trainLvl);
      const canTrain = lvl >= 1 && !trainMaxed && (god || this.state.cash >= trainCost);

      return `
        <article class="upgrade-card staff-upgrade-card ${cappedByExpansion ? 'is-expansion-capped' : ''}" data-card-id="staff-${def.id}">
          <div class="staff-card-top">
            <div class="card-icon card-icon-gold">${iconSvg(resolveStaffIcon(def.icon), 19)}</div>
            <div class="card-info">
              <div class="card-head">
                <h3>${def.name}</h3>
                <div class="staff-tags">
                  <span class="level-tag">Sv.${lvl}/${def.maxLevel}</span>
                  <span class="train-tag ${trainLvl > 0 ? 'has-training' : ''}">${iconSvg('graduationCap', 11)} ${trainLvl}/${STAFF_TRAINING_MAX_LEVEL}</span>
                </div>
              </div>
              <p class="card-desc">${def.description}</p>
            </div>
          </div>
          <div class="staff-card-footer">
            <div class="staff-card-meta">
              <div class="card-effect">${def.effectText(lvl)} · Başlangıç maaşı ${formatTL(dailyWage({role:def.id, level:1}))}/gün</div>
              ${
                needsHigherOffice
                  ? `<div class="office-gate-pill">${iconSvg('building', 11)} <span>Ofis Sv.${nextOfficeForStaff} Gerekli</span></div>`
                  : cappedByExpansion && reqTier !== null
                    ? `<div class="pump-lock-hint staff-lock-hint">${iconSvg('expand', 11)} <span>Saha Sv.${reqTier} gerekli</span></div>`
                    : ''
              }
            </div>
            <div class="staff-card-actions">
              ${!training ? `<button
                type="button"
                class="buy-btn staff-hire-btn ${maxed ? 'is-maxed' : canBuy ? 'can-buy' : ''}"
                data-action="buy-staff"
                data-id="${def.id}"
                ${!canBuy ? 'disabled' : ''}
              >
                ${
                  maxed
                    ? `${iconSvg('check', 14)} <span>MAKS</span>`
                    : needsHigherOffice
                      ? `<span>Ofis Sv.${nextOfficeForStaff} Gerekli</span>`
                      : cappedByExpansion && reqTier !== null
                        ? `<span>Saha Sv.${reqTier}</span>`
                        : `<span>${formatTL(cost)}</span>`
                }
              </button>` : `<button
                type="button"
                class="train-btn ${trainMaxed ? 'is-maxed' : canTrain ? 'can-buy' : ''}"
                data-action="train-staff"
                data-id="${def.id}"
                aria-label="${def.name} personelini eğit"
                title="${lvl < 1 ? 'Önce işe al' : '+%12 verim'}"
                ${!canTrain ? 'disabled' : ''}
              >
                ${
                  trainMaxed
                    ? `${iconSvg('check', 13)} <span>Eğt. Maks</span>`
                    : `${iconSvg('graduationCap', 13)} <span>Eğit ${formatTL(trainCost)}</span>`
                }
              </button>`}
            </div>
          </div>
        </article>
      `;
    }).join('');

    const roster = Array.isArray(this.state.staffRoster) ? this.state.staffRoster : [];
    const rosterHtml =
      roster.length === 0
        ? `
          <div class="roster-empty-hint">
            Henüz işe alınmış personel yok. Yukarıdan personel işe aldığında isimli ekip kartları ve terfi seçenekleri burada görünür.
          </div>
        `
        : `
          <div class="roster-grid">
            ${roster
              .map((member) => {
                const lvl = Math.max(1, Math.min(5, Math.floor(member.level)));
                const maxed = lvl >= 5;
                const promCost = getStaffPromoteCost(member);
                const canPromote = !maxed && (god || this.state.cash >= promCost);
                const energy = Math.max(0, Math.min(100, Math.round(member.energy)));
                const energyTone = energy >= 50 ? 'tone-ok' : energy >= 22 ? 'tone-warn' : 'tone-danger';
                const isDay = member.shift !== 'night';
                const statusText =
                  member.status === 'resting'
                    ? 'Dinleniyor'
                    : member.status === 'swap'
                      ? 'Vardiya Değişimi'
                      : 'Görevde';
                const statusCls =
                  member.status === 'resting'
                    ? 'is-resting'
                    : member.status === 'swap'
                      ? 'is-swap'
                      : 'is-working';
                const starsHtml = Array.from({ length: 5 }, (_, idx) =>
                  `<span class="roster-star ${idx < lvl ? 'is-filled' : ''}">${iconSvg('star', 11)}</span>`
                ).join('');
                const roleLabel = staffRoleLabelMap[member.role] ?? member.role;
                return `
                  <article class="roster-card" data-member-id="${escapeHtml(member.id)}">
                    <div class="roster-card-head">
                      <div class="roster-name-wrap">
                        <strong class="roster-name">${escapeHtml(member.name)}</strong>
                        <span class="roster-role-badge">${escapeHtml(roleLabel)}</span>
                      </div>
                      <span class="level-tag roster-lvl-pill">Sv.${lvl}/5</span>
                    </div>

                    <div class="roster-meta-row">
                      <span class="roster-stars" aria-label="Seviye ${lvl} / 5">${starsHtml}</span>
                      <div class="roster-pills">
                        <span class="roster-shift-pill ${isDay ? 'is-day' : 'is-night'}">
                          ${iconSvg(isDay ? 'sun' : 'moon', 11)}
                          <span>${isDay ? 'Gündüz' : 'Gece'}</span>
                        </span>
                        <span class="roster-status-pill ${statusCls}">${statusText}</span>
                      </div>
                    </div>

                    <p class="ops-pay">${formatTL(dailyWage(member))}/gün · ${duties[member.role]} katkısı %${100 + (lvl - 1) * 10}
                    ${maxed ? '' : `<br>Terfi ile ${formatTL(dailyWage({...member, level: lvl + 1}))}/gün · %${100 + lvl * 10}`}</p>
                    <div class="roster-energy-row">
                      <span class="roster-energy-label">Enerji</span>
                      <div class="fuel-bar-track roster-energy-track">
                        <div class="fuel-bar-fill ${energyTone}" data-bind="roster-energy-bar-${escapeHtml(member.id)}" style="width:${energy}%"></div>
                      </div>
                      <span class="roster-energy-val" data-bind="roster-energy-val-${escapeHtml(member.id)}">%${energy}</span>
                    </div>

                    <button
                      type="button"
                      class="btn ${maxed ? 'btn-secondary' : canPromote ? 'btn-gold' : 'btn-secondary'} roster-promote-btn ${maxed ? 'is-maxed' : ''}"
                      data-action="promote-staff"
                      data-id="${escapeHtml(member.id)}"
                      ${!canPromote ? 'disabled' : ''}
                    >
                      ${
                        maxed
                          ? `${iconSvg('check', 13)} <span>MAKS</span>`
                          : `${iconSvg('award', 13)} <span>Terfi Et (${formatTL(promCost)})</span>`
                      }
                    </button>
                  </article>
                `;
              })
              .join('')}
          </div>
        `;

    const page = this.groups.staff;
    const nav = this.sections(page, { hire: 'İşe Alım', roster: 'Kadro ve Terfi', training: 'Eğitim', shift: 'Vardiya' });
    const onBreak = roster.filter(member => member.status === 'resting').length;
    const summary = `<section class="ops-panel staff-summary">
      <div><h3>${roster.length} çalışan · ${roster.length - onBreak} görevde · ${onBreak} molada</h3>
        <p>Günlük bordro · ${formatTL(payroll(this.state))}</p></div>
      <button type="button" data-action="visit-lounge">Dinlenme Ofisi ›</button>
    </section>`;
    if (page === 'shift') return nav + `
      <div id="shift-ops-section" class="panel-section">
        <div class="section-row">
          <h2 class="section-title">${iconSvg('coffeeBreak', 15)} Vardiya &amp; Dinlenme</h2>
          <span class="staff-eff-pill" data-bind="staff-eff-val">Verim %${effPct}</span>
        </div>
        <div class="shift-ops-card">
          <div class="fatigue-head">
            <div class="fatigue-meta">
              <span class="fatigue-title">Yorgunluk</span>
              <span class="fatigue-status-badge ${statusTone}" data-bind="staff-fatigue-status">${statusLabel}</span>
            </div>
            <strong class="fatigue-val" data-bind="staff-fatigue-val">%${Math.round(fatigue)}</strong>
          </div>
          <div class="fuel-bar-track fatigue-track">
            <div class="fuel-bar-fill ${barTone}" data-bind="staff-fatigue-bar" style="width:${fatigue.toFixed(1)}%"></div>
          </div>

          <div class="shift-controls-strip">
            <div class="shift-mode-grid">${shiftModesHtml}</div>
            <div class="break-actions-row">
              <button
                type="button"
                class="btn btn-secondary break-btn"
                data-action="staff-break-free"
                ${resting ? 'disabled' : ''}
              >
                ${iconSvg('coffeeBreak', 14)}
                <span data-bind="staff-rest-btn-label">${resting ? `Molada (${Math.ceil(ops.restingSec)}sn)` : 'Mola (12sn)'}</span>
              </button>
              <button
                type="button"
                class="btn ${canPaidRot ? 'btn-gold' : 'btn-secondary'} break-btn"
                data-action="staff-break-paid"
                ${!canPaidRot ? 'disabled' : ''}
              >
                ${iconSvg('sparkles', 14)}
                <span>Yedek ${formatTL(rotCost)}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

    `;
    if (page !== 'roster') return nav + summary + `
      <div class="panel-section">
        <div class="section-row">
          <h2 class="section-title">${page === 'training' ? 'Personel Eğitimi' : 'Personel Ekibi'}</h2>
          <span class="section-hint">${page === 'training' ? 'Her eğitim +%12 verim sağlar' : 'Saha büyüdükçe kadro limiti artar'}</span>
        </div>
        <div class="cards-grid staff-cards-grid">${cardsHtml || 'Eğitim için önce personel işe al.'}</div>
      </div>
    `;
    return nav + `
      <div class="panel-section" data-card-id="staff-roster-panel">
        <div class="section-row">
          <h2 class="section-title">${iconSvg('staff', 15)} Aktif Personel Kadrosu</h2>
          <span class="section-hint">${roster.length} İsimli Personel • Sv.1–5 Terfi</span>
        </div>
        ${promotionPanel(this.state, staffRoleLabelMap)}
        ${routeStaff(this.state)}
        ${rosterHtml}
      </div>
    `;
  }

  private formatPercentTr(pct: number): string {
    const rounded = Math.round(pct * 10) / 10;
    return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1).replace('.', ',');
  }

  private buildParkingLotCard(variant: 'station' | 'facility'): string {
    const def = STATION_UPGRADES.find((u) => u.id === 'parkingLot');
    if (!def) return '';
    const lvl = Math.max(0, Math.min(def.maxLevel, Math.floor(this.state.upgrades.parkingLot ?? 0)));
    const maxed = lvl >= def.maxLevel;
    const cost = getUpgradeCost(def, lvl);
    const canBuy = !maxed && (isGodMode(this.state) || this.state.cash >= cost);
    const isNew = lvl === 0;

    const curCap = getParkingCapacity(lvl);
    const nextCap = maxed ? curCap : getParkingCapacity(lvl + 1);
    const baseBonusPct = (getParkingMarketBonus(this.state, 0) - 1) * 100;
    const maxOccBonusPct = (getParkingMarketBonus(this.state, curCap) - 1) * 100;

    const capacityChip = isNew
      ? `Kapasite: 0 → ${nextCap} Araç`
      : maxed
        ? `Kapasite: ${curCap} Araç (Maks)`
        : `Kapasite: ${curCap} → ${nextCap} Araç`;

    const bonusChip = isNew
      ? 'Market/Kafe: +%10–%25'
      : `Market/Kafe: +%${this.formatPercentTr(baseBonusPct)} (dolu +%${this.formatPercentTr(maxOccBonusPct)})`;

    const iconClass = variant === 'facility' ? 'card-icon card-icon-cyan' : 'card-icon';
    const levelLabel = variant === 'facility' && isNew ? 'Kilitli' : `Sv.${lvl}/${def.maxLevel}`;

    const btnHtml =
      variant === 'facility'
        ? `
          <button
            type="button"
            class="buy-btn buy-btn-stacked ${maxed ? 'is-maxed' : canBuy ? 'can-buy' : ''}"
            data-action="buy-station"
            data-id="parkingLot"
            ${!canBuy ? 'disabled' : ''}
          >
            ${
              maxed
                ? `${iconSvg('check', 16)} <span>MAKS</span>`
                : `<span class="buy-btn-label">${isNew ? 'İnşa Et' : 'Yükselt'}</span><span class="buy-btn-cost">${formatTL(cost)}</span>`
            }
          </button>
        `
        : `
          <button
            type="button"
            class="buy-btn ${maxed ? 'is-maxed' : canBuy ? 'can-buy' : ''}"
            data-action="buy-station"
            data-id="parkingLot"
            ${!canBuy ? 'disabled' : ''}
          >
            ${maxed ? `${iconSvg('check', 15)} <span>MAKS</span>` : `<span>${formatTL(cost)}</span>`}
          </button>
        `;

    return `
      <article class="upgrade-card parking-upgrade-card ${lvl > 0 ? 'is-built' : ''}" data-card-id="upgrade-parkingLot">
        <div class="${iconClass}">${iconSvg(def.icon, variant === 'facility' ? 22 : 20)}</div>
        <div class="card-info">
          <div class="card-head">
            <h3>${def.name}</h3>
            <span class="level-tag">${levelLabel}</span>
          </div>
          <p class="card-desc">${def.description}</p>
          <div class="parking-live-stats">
            <span class="parking-stat-pill">${capacityChip}</span>
            <span class="parking-stat-pill is-bonus">${bonusChip}</span>
          </div>
        </div>
        ${btnHtml}
      </article>
    `;
  }

  private buildAirWaterCard(variant: 'station' | 'facility'): string {
    const def = STATION_UPGRADES.find((u) => u.id === 'airWater');
    if (!def) return '';
    const lvl = Math.max(0, Math.min(def.maxLevel, Math.floor(this.state.upgrades.airWater ?? 0)));
    const maxed = lvl >= def.maxLevel;
    const cost = getUpgradeCost(def, lvl);
    const canBuy = !maxed && (isGodMode(this.state) || this.state.cash >= cost);
    const isNew = lvl === 0;

    const curFee = getAirWaterFee(this.state);
    const curBonus = getAirWaterReputationBonus(this.state);
    const nextFee = maxed ? curFee : 5 * (lvl + 1);
    const nextBonus = maxed ? curBonus : Math.round(0.18 * (lvl + 1) * 100) / 100;

    const feeChip = isNew
      ? 'Sembolik Ücret: ₺5–₺15'
      : maxed
        ? `Ücret: ₺${curFee} (Maks)`
        : `Ücret: ₺${curFee} → ₺${nextFee}`;

    const repChip = isNew
      ? 'Memnuniyet: +0,18–+0,54 Yıldız'
      : maxed
        ? `Memnuniyet: +${curBonus.toFixed(2).replace('.', ',')} Yıldız`
        : `Memnuniyet: +${curBonus.toFixed(2).replace('.', ',')} → +${nextBonus.toFixed(2).replace('.', ',')} Yıldız`;

    const iconClass = variant === 'facility' ? 'card-icon card-icon-cyan' : 'card-icon';
    const levelLabel = variant === 'facility' && isNew ? 'Kilitli' : `Sv.${lvl}/${def.maxLevel}`;

    const btnHtml =
      variant === 'facility'
        ? `
          <button
            type="button"
            class="buy-btn buy-btn-stacked ${maxed ? 'is-maxed' : canBuy ? 'can-buy' : ''}"
            data-action="buy-station"
            data-id="airWater"
            ${!canBuy ? 'disabled' : ''}
          >
            ${
              maxed
                ? `${iconSvg('check', 16)} <span>MAKS</span>`
                : `<span class="buy-btn-label">${isNew ? 'İnşa Et' : 'Yükselt'}</span><span class="buy-btn-cost">${formatTL(cost)}</span>`
            }
          </button>
        `
        : `
          <button
            type="button"
            class="buy-btn ${maxed ? 'is-maxed' : canBuy ? 'can-buy' : ''}"
            data-action="buy-station"
            data-id="airWater"
            ${!canBuy ? 'disabled' : ''}
          >
            ${maxed ? `${iconSvg('check', 15)} <span>MAKS</span>` : `<span>${formatTL(cost)}</span>`}
          </button>
        `;

    return `
      <article class="upgrade-card parking-upgrade-card ${lvl > 0 ? 'is-built' : ''}" data-card-id="upgrade-airWater">
        <div class="${iconClass}">${iconSvg(def.icon, variant === 'facility' ? 22 : 20)}</div>
        <div class="card-info">
          <div class="card-head">
            <h3>${def.name}</h3>
            <span class="level-tag">${levelLabel}</span>
          </div>
          <p class="card-desc">${def.description}</p>
          <div class="parking-live-stats">
            <span class="parking-stat-pill">${feeChip}</span>
            <span class="parking-stat-pill is-bonus">${repChip}</span>
          </div>
        </div>
        ${btnHtml}
      </article>
    `;
  }

  private buildInvestmentCards(solarOnly = false): string {
    const god = isGodMode(this.state);
    const officeLevel = this.state.officeLevel;
    const dualSideUnlocked = isDualSideFuelingUnlocked(this.state);
    const heavyTruckUnlocked = isHeavyTruckBayUnlocked(this.state);
    return INVESTMENT_UPGRADES.filter(def => !solarOnly || def.id === 'solarFarm').map((def) => {
      const lvl = this.state.investments[def.id] ?? 0;
      const maxed = lvl >= def.maxLevel;
      const invCheck = canBuyInvestment(this.state, def.id);
      const reqOffice = invCheck.requiredOfficeLevel ?? getRequiredOfficeLevelForInvestment(def.id);
      const officeLocked = !god && !maxed && officeLevel < reqOffice;
      const tierLocked = !god && !maxed && !officeLocked && invCheck.requiredTier !== undefined;
      const cost = invCheck.cost;
      const canBuy = !maxed && invCheck.ok;
      const isFeatured =
        (def.id === 'dualSideFueling' && !dualSideUnlocked) ||
        (def.id === 'heavyTruckBay' && !heavyTruckUnlocked);
      return `
        <article class="upgrade-card investment-card ${lvl > 0 ? 'is-built' : ''} ${officeLocked || tierLocked ? 'is-expansion-capped' : ''} ${isFeatured ? 'is-featured-investment' : ''}" data-card-id="investment-${def.id}">
          <div class="card-icon card-icon-investment">${iconSvg(def.icon, 20)}</div>
          <div class="card-info">
            <div class="card-head">
              <h3>${def.name}</h3>
              <span class="level-tag">Sv.${lvl}/${def.maxLevel}</span>
            </div>
            <p class="card-desc">${def.description}</p>
            <div class="card-effect">${def.effectText(lvl)}</div>
            ${
              officeLocked
                ? `<div class="office-gate-pill">${iconSvg('building', 11)} <span>Ofis Sv.${reqOffice} Gerekli</span></div>`
                : tierLocked
                  ? `<div class="pump-lock-hint">${iconSvg('expand', 12)} <span>Saha Sv.${invCheck.requiredTier} gerekli</span></div>`
                  : ''
            }
          </div>
          <button
            type="button"
            class="buy-btn ${maxed ? 'is-maxed' : canBuy ? 'can-buy' : ''}"
            data-action="buy-investment"
            data-id="${def.id}"
            ${!canBuy ? 'disabled' : ''}
          >
            ${
              maxed
                ? `${iconSvg('check', 15)} <span>MAKS</span>`
                : officeLocked
                  ? `<span>Ofis Sv.${reqOffice} Gerekli</span>`
                  : tierLocked
                    ? `<span>Saha Sv.${invCheck.requiredTier}</span>`
                    : `<span>${formatTL(cost)}</span>`
            }
          </button>
        </article>
      `;
    }).join('');
  }

  private buildFacilitiesTab(): string {
    if (this.selectedShopId) {
      if ((this.state.facilities[this.selectedShopId] ?? 0) >= 1) {
        return this.buildShopDetailView(this.selectedShopId);
      }
      this.selectedShopId = null;
    }

    const officeLevel = Math.max(1, Math.min(OFFICE_MAX_LEVEL, Math.floor(this.state.officeLevel ?? 1)));

    const god = isGodMode(this.state);
    const page = this.groups.facilities;
    const nav = this.sections(page, {
      front: 'Ön Alan', rear: 'Arka Arazi', east: 'Konaklama', supply: 'Stok', decor: 'Dekorasyon',
    });
    if (page === 'decor') return nav + this.buildDecorShopSection();
    const cardsHtml = FACILITY_UPGRADES.filter(def => (def.id === 'evCharger') === (page === 'rear')).map((def) => {
      const lvl = Math.max(0, Math.floor(this.state.facilities[def.id] ?? 0));
      const maxed = lvl >= def.maxLevel;
      const cost = getUpgradeCost(def, lvl);
      const isNew = lvl === 0;
      const rearLandLocked = !god && def.id === 'evCharger' && isNew && !this.state.rearLandUnlocked;
      const reqOffice = !maxed ? getRequiredOfficeLevelForFacilityLevel(lvl + 1) : 1;
      const officeLocked = !god && !maxed && !rearLandLocked && officeLevel < reqOffice;
      const canBuy = !maxed && (god || (!rearLandLocked && !officeLocked && this.state.cash >= cost));

      if (isNew) {
        return `
          <article class="upgrade-card ${rearLandLocked || officeLocked ? 'is-expansion-capped' : ''}" data-card-id="facility-${def.id}">
            <div class="card-icon card-icon-cyan">${iconSvg(def.icon, 22)}</div>
            <div class="card-info">
              <div class="card-head">
                <h3>${def.name}</h3>
                <span class="level-tag">Kilitli</span>
              </div>
              <p class="card-desc">${def.description}</p>
              <div class="card-effect">${def.effectText(lvl)}</div>
              ${
                rearLandLocked
                  ? `<div class="office-gate-pill is-rear-lock">${iconSvg('expand', 11)} <span>Arka Arazi Gerekli</span></div>`
                  : officeLocked
                    ? `<div class="office-gate-pill">${iconSvg('building', 11)} <span>Ofis Sv.${reqOffice} Gerekli</span></div>`
                    : ''
              }
            </div>
            <button
              type="button"
              class="buy-btn buy-btn-stacked ${canBuy ? 'can-buy' : ''}"
              data-action="buy-facility"
              data-id="${def.id}"
              ${!canBuy ? 'disabled' : ''}
            >
              ${
                rearLandLocked
                  ? `<span class="buy-btn-label">Arka Arazi</span><span class="buy-btn-cost">Gerekli</span>`
                  : officeLocked
                    ? `<span class="buy-btn-label">Ofis Sv.${reqOffice}</span><span class="buy-btn-cost">Gerekli</span>`
                    : `<span class="buy-btn-label">İnşa Et</span><span class="buy-btn-cost">${formatTL(cost)}</span>`
              }
            </button>
          </article>
        `;
      }

      const perMin = getFacilityIncomePerMinute(this.state, def.id);
      const tier: FacilityPriceTier = this.state.facilityPricing?.[def.id] ?? 'normal';
      const policy = FACILITY_PRICE_POLICIES[tier] ?? FACILITY_PRICE_POLICIES.normal;
      const subDefs = getFacilitySubUpgradesFor(def.id);
      const subTotal = subDefs.reduce(
        (sum, sub) => sum + Math.max(0, Math.min(sub.maxLevel, Math.floor(this.state.facilitySubUpgrades?.[sub.id] ?? 0))),
        0
      );
      const subMaxTotal = subDefs.reduce((sum, sub) => sum + sub.maxLevel, 0);

      return `
        <article class="upgrade-card facility-built-card is-built ${officeLocked ? 'is-expansion-capped' : ''}" data-card-id="facility-${def.id}">
          <div class="facility-card-top">
            <div class="card-icon card-icon-cyan">${iconSvg(def.icon, 21)}</div>
            <div class="card-info">
              <div class="card-head">
                <h3>${def.name}</h3>
                <span class="level-tag">Sv.${lvl}/${def.maxLevel}</span>
              </div>
              <p class="card-desc">${def.description}</p>
              <div class="facility-live-pills">
                <span class="facility-pill is-income">${formatTL(perMin)}/dk</span>
                <span class="facility-pill is-price-${tier}">${policy.label}</span>
                <span class="facility-pill">Alt Ürün: ${subTotal}/${subMaxTotal}</span>
              </div>
              ${
                officeLocked
                  ? `<div class="office-gate-pill">${iconSvg('building', 11)} <span>Ofis Sv.${reqOffice} Gerekli</span></div>`
                  : ''
              }
            </div>
          </div>
          <div class="facility-card-actions">
            <button
              type="button"
              class="btn btn-secondary shop-manage-btn"
              data-action="open-shop-detail"
              data-id="${def.id}"
            >
              ${iconSvg('ops', 14)}
              <span>Dükkanı Yönet</span>
            </button>
            <button
              type="button"
              class="buy-btn facility-quick-upgrade-btn ${maxed ? 'is-maxed' : canBuy ? 'can-buy' : ''}"
              data-action="buy-facility"
              data-id="${def.id}"
              ${!canBuy ? 'disabled' : ''}
            >
              ${
                maxed
                  ? `${iconSvg('check', 15)} <span>MAKS</span>`
                  : officeLocked
                    ? `<span>Ofis Sv.${reqOffice} Gerekli</span>`
                    : `<span>Yükselt (${formatTL(cost)})</span>`
              }
            </button>
          </div>
        </article>
      `;
    }).join('');

    const parkingCardHtml = this.buildParkingLotCard('facility');
    const airWaterCardHtml = this.buildAirWaterCard('facility');

    const rearIconMap: Record<RearFacilityId, string> = {
      fuelSilo: 'reserve',
      driverRest: 'lounge',
      detailGarage: 'detailer',
      greenPark: 'sparkles',
    };

    let rearLandSectionContentHtml = '';
    if (!this.state.rearLandUnlocked) {
      const rearCheck = canBuyRearLand(this.state);
      const rearOfficeLocked = !god && officeLevel < REAR_LAND_REQUIRED_OFFICE;
      const rearPct = god ? 100 : Math.max(0, Math.min(100, (this.state.cash / Math.max(1, REAR_LAND_COST)) * 100));
      rearLandSectionContentHtml = `
        <article class="rear-land-banner ${rearCheck.ok ? 'is-ready' : ''} ${rearOfficeLocked ? 'is-office-locked' : ''}" data-card-id="rear-land-unlock">
          <div class="rear-land-head">
            <div class="rear-land-title-wrap">
              <span class="rear-land-icon">${iconSvg('expand', 18)}</span>
              <div>
                <h3 class="rear-land-title">Arka Arazi Satın Al</h3>
                <span class="rear-land-price-tag">${formatTL(REAR_LAND_COST)}</span>
              </div>
            </div>
            ${
              rearOfficeLocked
                ? `<span class="office-gate-pill">${iconSvg('building', 11)} Ofis Sv.${REAR_LAND_REQUIRED_OFFICE} Gerekli</span>`
                : `<span class="office-unlock-pill">${iconSvg('check', 11)} Ofis Sv.${REAR_LAND_REQUIRED_OFFICE} Hazır</span>`
            }
          </div>
          <p class="rear-land-desc">
            Dükkanların arkasındaki geniş araziyi satın al: EV Hızlı Şarj, Personel Dinlenme Ofisi, Güneş Çiftliği ve 4 yeni tesisin kilidini açar.
          </p>
          <div class="rear-land-highlights">
            <span class="expansion-hl-chip">${iconSvg('ev', 11)} EV Hızlı Şarj</span>
            <span class="expansion-hl-chip">${iconSvg('reserve', 11)} Ana Yakıt Silosu</span>
            <span class="expansion-hl-chip">${iconSvg('lounge', 11)} Şoför Dinlenme</span>
            <span class="expansion-hl-chip">${iconSvg('detailer', 11)} VIP Detay Garajı</span>
            <span class="expansion-hl-chip">${iconSvg('sparkles', 11)} Yeşil Park</span>
          </div>
          <div class="expansion-action-row">
            <div class="expansion-progress-wrap">
              <div class="fuel-bar-track expansion-bar-track">
                <div class="fuel-bar-fill ${rearCheck.ok ? 'tone-ok' : 'tone-gold'}" style="width:${rearPct.toFixed(1)}%"></div>
              </div>
              <span class="expansion-progress-text">${formatTL(Math.min(this.state.cash, REAR_LAND_COST))} / ${formatTL(REAR_LAND_COST)}</span>
            </div>
            <button
              type="button"
              class="btn ${rearCheck.ok ? 'btn-gold' : 'btn-secondary'} rear-land-buy-btn"
              data-action="buy-rear-land"
              ${!rearCheck.ok ? 'disabled' : ''}
            >
              ${iconSvg(rearOfficeLocked ? 'building' : 'expand', 14)}
              <span>${
                rearOfficeLocked
                  ? `Ofis Sv.${REAR_LAND_REQUIRED_OFFICE} Gerekli`
                  : `Satın Al (${formatTL(REAR_LAND_COST)})`
              }</span>
            </button>
          </div>
        </article>
      `;
    } else {
      const rearCardsHtml = REAR_FACILITY_IDS.map((rid) => {
        const def = REAR_FACILITY_UPGRADES.find((u) => u.id === rid);
        if (!def) return '';
        const check = canBuyRearFacilityUpgrade(this.state, rid);
        const lvl = check.level;
        const maxed = lvl >= def.maxLevel;
        const reqOffice = !maxed ? getRequiredOfficeLevelForRearFacilityLevel(lvl + 1) : 3;
        const officeLocked = !god && !maxed && officeLevel < reqOffice;
        const cost = getRearFacilityCost(rid, lvl);
        const canBuy = check.ok;
        const iconName = rearIconMap[rid] ?? 'building';
        return `
          <article class="upgrade-card rear-facility-card ${lvl > 0 ? 'is-built' : ''} ${officeLocked ? 'is-expansion-capped' : ''}" data-card-id="rear-${def.id}">
            <div class="card-icon card-icon-emerald">${iconSvg(iconName, 21)}</div>
            <div class="card-info">
              <div class="card-head">
                <h3>${escapeHtml(def.name)}</h3>
                <span class="level-tag">Sv.${lvl}/${def.maxLevel}</span>
              </div>
              <p class="card-desc">${escapeHtml(def.description)}</p>
              <div class="card-effect">${escapeHtml(def.effectText(lvl))}</div>
              ${
                officeLocked
                  ? `<div class="office-gate-pill">${iconSvg('building', 11)} <span>Ofis Sv.${reqOffice} Gerekli</span></div>`
                  : ''
              }
            </div>
            <button
              type="button"
              class="buy-btn buy-btn-stacked ${maxed ? 'is-maxed' : canBuy ? 'can-buy' : ''}"
              data-action="buy-rear-facility"
              data-id="${def.id}"
              ${!canBuy ? 'disabled' : ''}
            >
              ${
                maxed
                  ? `${iconSvg('check', 15)} <span>Maks</span>`
                  : officeLocked
                    ? `<span class="buy-btn-label">Ofis Sv.${reqOffice}</span><span class="buy-btn-cost">Gerekli</span>`
                    : `<span class="buy-btn-label">${lvl === 0 ? 'İnşa Et' : 'Yükselt'}</span><span class="buy-btn-cost">${formatTL(cost)}</span>`
              }
            </button>
          </article>
        `;
      }).join('');
      rearLandSectionContentHtml = `<div class="cards-grid">${rearCardsHtml}</div>`;
    }

    // v19.0 Live Supply Chain Panel
    const clerkLvl = Math.max(0, Math.floor(this.state.staff?.warehouseClerk ?? 0));
    const supplyRowsHtml = SUPPLY_IDS.map((sid) => {
      const sDef = SUPPLY_DEFS[sid];
      const pct = god ? 100 : Math.max(0, Math.min(100, Math.round(this.state.supplies?.[sid] ?? 100)));
      const tone = god || pct >= 50 ? 'tone-ok' : pct >= 20 ? 'tone-warn' : 'tone-danger';
      const quote = getSupplyOrderQuote(this.state, sid);
      const canOrder = !this.state.supplyTruckActive && !god && quote.missing >= 1 && this.state.cash >= quote.cost;
      const btnText = this.state.supplyTruckActive
        ? 'Yolda'
        : god
          ? 'GOD'
          : quote.missing < 1
            ? 'Dolu'
            : formatTL(quote.cost);
      const isBuilt =
        sid === 'marketStock'
          ? (this.state.facilities.market ?? 0) >= 1
          : sid === 'cafeStock'
            ? (this.state.facilities.highwayCafe ?? 0) >= 1
            : (this.state.hospitality?.diner ?? 0) >= 1;
      return `
        <div class="supply-bar-row ${!isBuilt ? 'is-unbuilt' : ''}">
          <div class="supply-bar-info">
            <div class="supply-bar-head">
              <strong class="supply-bar-name">${escapeHtml(sDef.facilityLabel)}</strong>
              <span class="supply-bar-pct ${tone}" data-bind="supply-pct-${sid}">${god ? '%100 GOD' : `%${pct}`}</span>
            </div>
            <div class="fuel-bar-track supply-bar-track">
              <div class="fuel-bar-fill ${tone}" data-bind="supply-bar-${sid}" style="width:${pct}%"></div>
            </div>
          </div>
          <button
            type="button"
            class="btn ${canOrder ? 'btn-gold' : 'btn-secondary'} supply-order-btn"
            data-action="order-supply"
            data-id="${sid}"
            ${!canOrder ? 'disabled' : ''}
          >
            ${iconSvg('truck', 13)}
            <span>${btnText}</span>
          </button>
        </div>
      `;
    }).join('');

    const allSupplyQuote = getSupplyOrderQuote(this.state, 'all');
    const canOrderAllSupply =
      !this.state.supplyTruckActive && !god && allSupplyQuote.missing >= 1 && this.state.cash >= allSupplyQuote.cost;
    const allSupplyBtnText = this.state.supplyTruckActive
      ? 'Tedarik Kamyoneti Yolda...'
      : god
        ? 'Tüm Stoklar %100 (God Mode)'
        : allSupplyQuote.missing < 1
          ? 'Tüm Stoklar Dolu'
          : `Tüm Stokları Doldur (${formatTL(allSupplyQuote.cost)})`;

    const supplySectionHtml = `
      <div id="supply-chain-section" class="panel-section">
        <div class="section-row">
          <h2 class="section-title">${iconSvg('truck', 15)} Canlı Raf &amp; Tedarik Zinciri</h2>
          <span class="section-hint">${this.state.supplyTruckActive ? 'Kamyonet yolda' : 'Market, Kafe & Lokanta stokları'}</span>
        </div>
        <article class="supply-chain-card" data-card-id="supply-chain-panel">
          ${
            clerkLvl >= 1
              ? `
            <div class="supply-clerk-badge">
              ${iconSvg('check', 13)}
              <span>Depo Görevlisi Sv.${clerkLvl} • Tüketime göre otomatik ikmal • -%${clerkLvl * 6} toptan indirim</span>
            </div>
          `
              : ''
          }
          <p class="ops-summary" data-bind="supply-status">${supplyStatus(this.state)}</p>
          ${routeShipping(this.state)}
          <div class="supply-rows-list">${supplyRowsHtml}</div>
          <button
            type="button"
            class="btn ${canOrderAllSupply ? 'btn-gold' : 'btn-secondary'} supply-order-all-btn"
            data-action="order-supply"
            data-id="all"
            ${!canOrderAllSupply ? 'disabled' : ''}
          >
            ${iconSvg('truck', 14)}
            <span>${allSupplyBtnText}</span>
          </button>
        </article>
      </div>
    `;

    // v19.0 East Wing & Hospitality Plaza Section
    const hospIconMap: Record<HospitalityFacilityId, string> = {
      motel: 'lounge',
      diner: 'cafe',
      helipad: 'crown',
    };

    let eastWingBannerHtml = '';
    if (!this.state.eastWingUnlocked) {
      const eastCheck = canBuyEastWing(this.state);
      const needsRear = !god && !this.state.rearLandUnlocked;
      const needsOffice = !god && officeLevel < EAST_WING_REQUIRED_OFFICE_LEVEL;
      const eastLocked = needsRear || needsOffice;
      const eastPct = god
        ? 100
        : Math.max(0, Math.min(100, (this.state.cash / Math.max(1, EAST_WING_UNLOCK_COST)) * 100));
      const lockBadgeHtml = needsRear
        ? `<span class="office-gate-pill is-rear-lock">${iconSvg('expand', 11)} Arka Arazi Gerekli</span>`
        : needsOffice
          ? `<span class="office-gate-pill">${iconSvg('building', 11)} Ofis Sv.${EAST_WING_REQUIRED_OFFICE_LEVEL} Gerekli</span>`
          : `<span class="office-unlock-pill">${iconSvg('check', 11)} Koşullar Hazır</span>`;
      const btnLabel = needsRear
        ? 'Arka Arazi Gerekli'
        : needsOffice
          ? `Ofis Sv.${EAST_WING_REQUIRED_OFFICE_LEVEL} Gerekli`
          : `Aç (${formatTL(EAST_WING_UNLOCK_COST)})`;

      eastWingBannerHtml = `
        <article class="rear-land-banner east-wing-banner ${eastCheck.ok ? 'is-ready' : ''} ${eastLocked ? 'is-office-locked' : ''}" data-card-id="east-wing-unlock">
          <div class="rear-land-head">
            <div class="rear-land-title-wrap">
              <span class="rear-land-icon">${iconSvg('crown', 18)}</span>
              <div>
                <h3 class="rear-land-title">Konaklama Plazası</h3>
                <span class="rear-land-price-tag">${formatTL(EAST_WING_UNLOCK_COST)}</span>
              </div>
            </div>
            ${lockBadgeHtml}
          </div>
          <p class="rear-land-desc">
            Doğu kanadında otoyolun en prestijli yaşam kompleksini aç: Mini Otel / Motel, 24 Saat Drive-Thru Lokanta ve VIP Helikopter Pisti inşa edilebilir.
          </p>
          <div class="rear-land-highlights">
            <span class="expansion-hl-chip">${iconSvg('lounge', 11)} Mini Otel / Motel</span>
            <span class="expansion-hl-chip">${iconSvg('cafe', 11)} 24 Saat Drive-Thru</span>
            <span class="expansion-hl-chip">${iconSvg('crown', 11)} VIP Helikopter Pisti</span>
          </div>
          <div class="expansion-action-row">
            <div class="expansion-progress-wrap">
              <div class="fuel-bar-track expansion-bar-track">
                <div class="fuel-bar-fill ${eastCheck.ok ? 'tone-ok' : 'tone-gold'}" style="width:${eastPct.toFixed(1)}%"></div>
              </div>
              <span class="expansion-progress-text">${formatTL(Math.min(this.state.cash, EAST_WING_UNLOCK_COST))} / ${formatTL(EAST_WING_UNLOCK_COST)}</span>
            </div>
            <button
              type="button"
              class="btn ${eastCheck.ok ? 'btn-gold' : 'btn-secondary'} rear-land-buy-btn"
              data-action="buy-east-wing"
              ${!eastCheck.ok ? 'disabled' : ''}
            >
              ${iconSvg(eastLocked ? 'building' : 'crown', 14)}
              <span>${btnLabel}</span>
            </button>
          </div>
        </article>
      `;
    }

    let hospitalityCardsHtml = '';
    if (this.state.eastWingUnlocked || god) {
      const hCards = HOSPITALITY_FACILITY_IDS.map((hid) => {
        const def = HOSPITALITY_FACILITY_DEFS[hid];
        const check = canBuyHospitalityUpgrade(this.state, hid);
        const lvl = check.level;
        const maxed = lvl >= def.maxLevel;
        const officeLocked = !god && !maxed && officeLevel < def.requiredOfficeLevel;
        const cost = getHospitalityUpgradeCost(hid, lvl);
        const canBuy = check.ok;
        const iconName = hospIconMap[hid] ?? 'building';

        let liveSummary = 'İnşa Edilmedi';
        if (hid === 'motel') {
          liveSummary =
            lvl === 0
              ? 'İnşa Edilmedi • Gece konaklama & şafak ödemesi'
              : `Oda: ${getMotelCapacity(this.state)} • Gece Ücreti: ${formatTL(getMotelNightlyRate(this.state))}`;
        } else if (hid === 'diner') {
          liveSummary =
            lvl === 0
              ? 'İnşa Edilmedi • 7/24 Drive-Thru sipariş geliri'
              : `Sipariş: ${formatTL(getDinerOrderPayout(this.state))} • +₺${lvl * 140}/sn`;
        } else if (hid === 'helipad') {
          liveSummary =
            lvl === 0
              ? 'İnşa Edilmedi • VIP helikopter inişleri'
              : `VIP İniş: ${formatTL(getHelipadVipPayout(this.state))} • +%${lvl * 22} Motel`;
        }

        return `
          <article class="upgrade-card hospitality-card ${lvl > 0 ? 'is-built' : ''} ${officeLocked ? 'is-expansion-capped' : ''}" data-card-id="hospitality-${hid}">
            <div class="card-icon card-icon-gold">${iconSvg(iconName, 21)}</div>
            <div class="card-info">
              <div class="card-head">
                <h3>${escapeHtml(def.name)}</h3>
                <span class="level-tag">Sv.${lvl}/${def.maxLevel}</span>
              </div>
              <p class="card-desc">${escapeHtml(def.description)}</p>
              <div class="card-effect">${escapeHtml(liveSummary)}</div>
              ${
                officeLocked
                  ? `<div class="office-gate-pill">${iconSvg('building', 11)} <span>Ofis Sv.${def.requiredOfficeLevel} Gerekli</span></div>`
                  : ''
              }
            </div>
            <button
              type="button"
              class="buy-btn buy-btn-stacked ${maxed ? 'is-maxed' : canBuy ? 'can-buy' : ''}"
              data-action="buy-hospitality"
              data-id="${hid}"
              ${!canBuy ? 'disabled' : ''}
            >
              ${
                maxed
                  ? `${iconSvg('check', 15)} <span>MAKS</span>`
                  : officeLocked
                    ? `<span class="buy-btn-label">Ofis Sv.${def.requiredOfficeLevel}</span><span class="buy-btn-cost">Gerekli</span>`
                    : `<span class="buy-btn-label">${lvl === 0 ? 'İnşa Et' : 'Yükselt'}</span><span class="buy-btn-cost">${formatTL(cost)}</span>`
              }
            </button>
          </article>
        `;
      }).join('');
      hospitalityCardsHtml = `<div class="cards-grid">${hCards}</div>`;
    }

    if (page === 'supply') return nav + supplySectionHtml;
    if (page === 'front') return nav + `
      <div class="panel-section">
        <div class="section-row">
          <h2 class="section-title">Yan Tesisler &amp; Kompleks</h2>
          <span class="section-hint">Açılan her tesis sahnede anında inşa edilir</span>
        </div>
        <div class="cards-grid">${cardsHtml}${parkingCardHtml}${airWaterCardHtml}</div>
        ${routeTerminal(this.state)}
      </div>

    `;
    if (page === 'rear') return nav + `
      <div id="rear-land-section" class="panel-section">
        <div class="section-row">
          <h2 class="section-title">${iconSvg('expand', 15)} Arka Arazi Kompleksi</h2>
          <span class="section-hint">${this.state.rearLandUnlocked ? 'Personel ve müşteri hizmetleri' : `Ofis Sv.${REAR_LAND_REQUIRED_OFFICE} ile açılır`}</span>
        </div>
        ${this.state.rearLandUnlocked ? '' : rearLandSectionContentHtml}
        <div class="cards-grid rear-services">
          ${cardsHtml}
          ${lounge(this.state, escapeHtml)}
          ${this.buildInvestmentCards(true)}
        </div>
      </div>
      ${this.state.rearLandUnlocked ? rearLandSectionContentHtml : ''}
    `;
    return nav + `
      <div id="east-wing-section" class="panel-section">
        <div class="section-row">
          <h2 class="section-title">${iconSvg('crown', 15)} Konaklama &amp; Yaşam Plazası</h2>
          <span class="section-hint">${this.state.eastWingUnlocked ? '3 Seviyeli Doğu Kanadı Tesisi' : `Arka Arazi + Ofis Sv.${EAST_WING_REQUIRED_OFFICE_LEVEL}`}</span>
        </div>
        ${eastWingBannerHtml}
        ${hospitalityCardsHtml}
        ${this.state.hospitality?.diner ? routeProducts(this.state, 'dinerStock') : ''}
      </div>
    `;
  }

  private buildDecorShopSection(): string {
    const god = isGodMode(this.state);
    const decorationsMap = this.state.decorations ?? {};
    const placedCount = DECOR_SLOT_IDS.filter((sid) => Boolean(decorationsMap[sid])).length;
    const starBonus = getDecorationStarBonus(this.state);
    const starBonusText = starBonus.toFixed(2).replace('.', ',');

    if (!DECOR_SLOT_DEFS[this.selectedDecorSlotId]) {
      this.selectedDecorSlotId = 'forecourt_sw_1';
    }
    const selectedSlot = DECOR_SLOT_DEFS[this.selectedDecorSlotId];
    const selectedSlotUnlocked = isDecorSlotUnlocked(this.state, selectedSlot.id);
    const placedInSelected = decorationsMap[selectedSlot.id] ?? null;

    const zoneGroups: Array<{ zone: DecorZone; title: string; lockHint: string }> = [
      { zone: 'forecourt', title: 'Ön Meydan (6)', lockHint: '' },
      { zone: 'rearLand', title: 'Arka Arazi (4)', lockHint: 'Arka Arazi kilitli' },
      { zone: 'plaza', title: 'Konaklama Plazası (4)', lockHint: 'Plaza kilitli' },
    ];

    const zonesHtml = zoneGroups
      .map(({ zone, title, lockHint }) => {
        const slotIds = DECOR_SLOT_IDS.filter((sid) => DECOR_SLOT_DEFS[sid].zone === zone);
        const zoneUnlocked = slotIds.length > 0 && isDecorSlotUnlocked(this.state, slotIds[0]);
        const chipsHtml = slotIds
          .map((sid) => {
            const slot = DECOR_SLOT_DEFS[sid];
            const isSelected = sid === selectedSlot.id;
            const unlocked = isDecorSlotUnlocked(this.state, sid);
            const placedId = decorationsMap[sid];
            const isOccupied = Boolean(placedId);
            const statusTagHtml = isOccupied
              ? `<span class="decor-slot-tag is-occupied">Dolu</span>`
              : !unlocked
                ? `<span class="decor-slot-tag is-locked">${zone === 'rearLand' ? 'Arka Arazi' : 'Plaza'}</span>`
                : '';
            return `
              <button
                type="button"
                class="decor-slot-chip ${isSelected ? 'is-active' : ''} ${isOccupied ? 'is-occupied' : ''} ${!unlocked ? 'is-locked' : ''}"
                data-action="select-decor-slot"
                data-id="${slot.id}"
                aria-pressed="${isSelected ? 'true' : 'false'}"
              >
                <span class="decor-slot-dot" aria-hidden="true"></span>
                <span class="decor-slot-name">${escapeHtml(slot.label)}</span>
                ${statusTagHtml}
              </button>
            `;
          })
          .join('');

        return `
          <div class="decor-zone-group ${!zoneUnlocked ? 'is-zone-locked' : ''}">
            <div class="decor-zone-head">
              <span class="decor-zone-name">${escapeHtml(title)}</span>
              ${!zoneUnlocked && lockHint ? `<span class="decor-zone-lock-pill">${escapeHtml(lockHint)}</span>` : ''}
            </div>
            <div class="decor-slot-chips" role="group" aria-label="${escapeHtml(title)}">
              ${chipsHtml}
            </div>
          </div>
        `;
      })
      .join('');

    const placedDef = placedInSelected ? DECORATION_DEFS[placedInSelected] : null;
    const activeSlotBarHtml = placedDef
      ? `
        <div class="decor-active-slot-bar has-decor">
          <div class="decor-active-slot-info">
            <span class="decor-active-slot-label">Seçili Alan: <strong>${escapeHtml(selectedSlot.label)}</strong></span>
            <span class="decor-active-slot-sep" aria-hidden="true">—</span>
            <span class="decor-active-slot-item">${escapeHtml(placedDef.name)}</span>
          </div>
          <button
            type="button"
            class="decor-remove-btn"
            data-action="remove-decor"
            data-id="${selectedSlot.id}"
          >
            ${iconSvg('broom', 13)}
            <span>Kaldır</span>
          </button>
        </div>
      `
      : `
        <div class="decor-active-slot-bar ${!selectedSlotUnlocked ? 'is-locked' : ''}">
          <div class="decor-active-slot-info">
            <span class="decor-active-slot-label">Seçili Alan: <strong>${escapeHtml(selectedSlot.label)}</strong></span>
            <span class="decor-active-slot-sep" aria-hidden="true">—</span>
            <span class="decor-active-slot-muted">${
              !selectedSlotUnlocked
                ? selectedSlot.zone === 'rearLand'
                  ? 'Bu alan için önce Arka Araziyi satın al'
                  : 'Bu alan için önce Konaklama Plazasını aç'
                : 'Boş alan — aşağıdan bir dekorasyon seç'
            }</span>
          </div>
        </div>
      `;

    const categoryLabels: Record<'landscape' | 'comfort' | 'prestige', string> = {
      landscape: 'Peyzaj',
      comfort: 'Konfor',
      prestige: 'Prestij',
    };

    const catalogHtml = DECORATION_IDS.map((decorId) => {
      const def = DECORATION_DEFS[decorId];
      const isPlacedHere = placedInSelected === def.id;
      const canAfford = god || this.state.cash >= def.cost;
      const catLabel = categoryLabels[def.category];
      const starStr = def.starBonus.toFixed(2).replace('.', ',');
      const priceLabel = god ? '₺0' : formatTL(def.cost);
      const isDisabled = isPlacedHere || !selectedSlotUnlocked || !canAfford;

      const btnClass = isPlacedHere
        ? 'decor-place-btn is-placed'
        : !selectedSlotUnlocked
          ? 'decor-place-btn is-locked'
          : canAfford
            ? 'decor-place-btn can-buy'
            : 'decor-place-btn';

      const btnLabel = isPlacedHere
        ? `${iconSvg('check', 13)}<span>Yerleştirildi</span>`
        : !selectedSlotUnlocked
          ? `<span>Alan Kilitli</span>`
          : `<span>Yerleştir (${priceLabel})</span>`;

      return `
        <article class="decor-item-card ${isPlacedHere ? 'is-placed' : ''} ${!selectedSlotUnlocked ? 'is-slot-locked' : ''}" data-decor-id="${def.id}">
          <div class="decor-img-wrap">
            <img
              class="decor-preview-img"
              src="${getDecorationPreviewDataUrl(def.id)}"
              alt="${escapeHtml(def.name)}"
            />
          </div>
          <div class="decor-item-body">
            <div class="decor-item-meta">
              <span class="decor-cat-tag is-cat-${def.category}">${catLabel}</span>
              <span class="decor-star-pill">${iconSvg('star', 10)}<span>+${starStr} Yıldız</span></span>
            </div>
            <h3 class="decor-item-name">${escapeHtml(def.name)}</h3>
            <button
              type="button"
              class="${btnClass}"
              data-action="place-decor"
              data-id="${def.id}"
              ${isDisabled ? 'disabled' : ''}
            >
              ${btnLabel}
            </button>
          </div>
        </article>
      `;
    }).join('');

    return `
      <div id="decor-shop-section" class="panel-section">
        <section class="decor-shop-card" data-card-id="decor-shop-panel">
          <div class="decor-shop-header">
            <div class="decor-shop-title-wrap">
              <span class="decor-shop-icon">${iconSvg('sparkles', 17)}</span>
              <div>
                <h2 class="decor-shop-title">Dekorasyon &amp; Peyzaj</h2>
                <p class="decor-shop-sub">İstasyonuna 2.5D peyzaj dekorları yerleştir, yıldız puanını yükselt</p>
              </div>
            </div>
            <span class="decor-summary-pill">
              ${iconSvg('star', 12)}
              <span>Yerleşik: ${placedCount} / ${DECOR_SLOT_IDS.length} • +${starBonusText} Yıldız</span>
            </span>
          </div>

          <div class="decor-step-block">
            <div class="decor-step-head">
              <span class="decor-step-badge">1</span>
              <span class="decor-step-title">Yerleştirme Alanı Seç (14 Alan)</span>
            </div>
            <div class="decor-zones-list">
              ${zonesHtml}
            </div>
            ${activeSlotBarHtml}
          </div>

          <div class="decor-step-block">
            <div class="decor-step-head">
              <span class="decor-step-badge">2</span>
              <span class="decor-step-title">2.5D Dekorasyon Kataloğu (12 Parça)</span>
            </div>
            <div class="decor-catalog-grid">
              ${catalogHtml}
            </div>
          </div>
        </section>
      </div>
    `;
  }

  private buildShopDetailView(facilityId: FacilityId): string {
    const def = FACILITY_UPGRADES.find((f) => f.id === facilityId);
    if (!def) {
      this.selectedShopId = null;
      return this.buildFacilitiesTab();
    }

    const god = isGodMode(this.state);
    const officeLevel = Math.max(1, Math.min(OFFICE_MAX_LEVEL, Math.floor(this.state.officeLevel ?? 1)));
    const lvl = Math.max(1, Math.min(def.maxLevel, Math.floor(this.state.facilities[facilityId] ?? 1)));
    const maxed = lvl >= def.maxLevel;
    const cost = getUpgradeCost(def, lvl);
    const reqOffice = !maxed ? getRequiredOfficeLevelForFacilityLevel(lvl + 1) : 1;
    const officeLocked = !god && !maxed && officeLevel < reqOffice;
    const canBuy = !maxed && (god || (!officeLocked && this.state.cash >= cost));

    const perMin = getFacilityIncomePerMinute(this.state, facilityId);
    const stats = this.state.facilityStats?.[facilityId] ?? { revenue: 0, customers: 0, combos: 0 };
    const activeTier: FacilityPriceTier = this.state.facilityPricing?.[facilityId] ?? 'normal';
    const activePolicy = FACILITY_PRICE_POLICIES[activeTier] ?? FACILITY_PRICE_POLICIES.normal;

    const priceButtonsHtml = (['budget', 'normal', 'premium'] as FacilityPriceTier[])
      .map((tier) => {
        const pol = FACILITY_PRICE_POLICIES[tier];
        const isActive = activeTier === tier;
        return `
          <button
            type="button"
            class="shop-price-btn ${isActive ? 'is-active' : ''}"
            data-action="set-facility-price"
            data-facility-id="${facilityId}"
            data-price-tier="${tier}"
            aria-pressed="${isActive ? 'true' : 'false'}"
          >
            ${pol.label}
          </button>
        `;
      })
      .join('');

    const subUpgrades = getFacilitySubUpgradesFor(facilityId);
    const subTotal = subUpgrades.reduce(
      (sum, sub) => sum + Math.max(0, Math.min(sub.maxLevel, Math.floor(this.state.facilitySubUpgrades?.[sub.id] ?? 0))),
      0
    );
    const subMaxTotal = subUpgrades.reduce((sum, sub) => sum + sub.maxLevel, 0);

    const subCardsHtml = subUpgrades
      .map((sub) => {
        const subLvl = Math.max(0, Math.min(sub.maxLevel, Math.floor(this.state.facilitySubUpgrades?.[sub.id] ?? 0)));
        const subMaxed = subLvl >= sub.maxLevel;
        const subCost = getFacilitySubUpgradeCost(sub.id, subLvl);
        const subCanBuy = !subMaxed && (god || this.state.cash >= subCost);
        return `
          <article class="sub-upgrade-card ${subLvl > 0 ? 'is-built' : ''}" data-card-id="sub-${sub.id}">
            <div class="sub-upgrade-head">
              <h3>${escapeHtml(sub.name)}</h3>
              <span class="level-tag">Sv.${subLvl}/${sub.maxLevel}</span>
            </div>
            <p class="card-desc">${escapeHtml(sub.description)}</p>
            <div class="sub-upgrade-footer">
              <div class="card-effect">${escapeHtml(sub.effectText(subLvl))}</div>
              <button
                type="button"
                class="buy-btn sub-upgrade-btn ${subMaxed ? 'is-maxed' : subCanBuy ? 'can-buy' : ''}"
                data-action="buy-facility-sub"
                data-sub-id="${sub.id}"
                ${!subCanBuy ? 'disabled' : ''}
              >
                ${
                  subMaxed
                    ? `${iconSvg('check', 14)} <span>Maks</span>`
                    : `<span>Geliştir (${formatTL(subCost)})</span>`
                }
              </button>
            </div>
          </article>
        `;
      })
      .join('');

    return `
      <div class="shop-detail-view">
        <div class="shop-detail-header">
          <button type="button" class="shop-back-btn" data-action="close-shop-detail">
            ← Geri
          </button>
          <div class="shop-detail-identity">
            <div class="card-icon card-icon-cyan shop-detail-icon">${iconSvg(def.icon, 20)}</div>
            <h2 class="shop-detail-title">${escapeHtml(def.name)}</h2>
          </div>
          <span class="level-tag shop-detail-level">Sv.${lvl}/${def.maxLevel}</span>
        </div>

        <div class="shop-stats-strip">
          <div class="shop-stat-chip is-income">
            <span>Tahmini Gelir: </span>
            <strong>${formatTL(perMin)}/dk</strong>
          </div>
          <div class="shop-stat-chip">
            <span>Toplam: </span>
            <strong>${formatTL(stats.revenue)}</strong>
          </div>
          <div class="shop-stat-chip">
            <span>Müşteri: </span>
            <strong>${stats.customers}</strong>
          </div>
          ${
            stats.combos > 0
              ? `
            <div class="shop-stat-chip is-combo">
              <span>Kombo: </span>
              <strong>${stats.combos}</strong>
            </div>
          `
              : ''
          }
        </div>

        ${facilityId === 'market' ? routeProducts(this.state, 'marketStock') :
          facilityId === 'highwayCafe' ? routeProducts(this.state, 'cafeStock') : ''}
        <section class="shop-detail-card" data-card-id="facility-${facilityId}">
          <div class="shop-card-head">
            <h3 class="shop-card-title">${iconSvg('building', 15)} Bina Seviyesi &amp; Görünüm</h3>
            <span class="level-tag">Sv.${lvl}/${def.maxLevel}</span>
          </div>
          <p class="card-desc">Her seviyede dükkan binası büyür ve yeni detaylar kazanır.</p>
          ${
            officeLocked
              ? `<div class="office-gate-pill">${iconSvg('building', 11)} <span>Ofis Sv.${reqOffice} Gerekli</span></div>`
              : ''
          }
          <div class="shop-level-row">
            <div class="card-effect">${escapeHtml(def.effectText(lvl))}</div>
            <button
              type="button"
              class="buy-btn shop-level-btn ${maxed ? 'is-maxed' : canBuy ? 'can-buy' : ''}"
              data-action="buy-facility"
              data-id="${facilityId}"
              ${!canBuy ? 'disabled' : ''}
            >
              ${
                maxed
                  ? `${iconSvg('check', 15)} <span>Maks</span>`
                  : officeLocked
                    ? `<span>Ofis Sv.${reqOffice} Gerekli</span>`
                    : `<span>Yükselt (${formatTL(cost)})</span>`
              }
            </button>
          </div>
        </section>

        <section class="shop-detail-card">
          <div class="shop-card-head">
            <h3 class="shop-card-title">${iconSvg('tag', 15)} Dükkan Fiyat Politikası</h3>
            <span class="facility-pill is-price-${activeTier}">${activePolicy.label}</span>
          </div>
          <div class="shop-price-seg" role="group" aria-label="Dükkan fiyat politikası">
            ${priceButtonsHtml}
          </div>
          <p class="shop-price-summary">${escapeHtml(activePolicy.summary)}</p>
        </section>

        <section class="shop-detail-card">
          <div class="shop-card-head">
            <h3 class="shop-card-title">${iconSvg('sparkles', 15)} Alt Ürünler &amp; Hizmet Paketleri</h3>
            <span class="section-hint">${subTotal}/${subMaxTotal} • ${subUpgrades.length} Ürün</span>
          </div>
          <div class="sub-upgrade-list">${subCardsHtml}</div>
        </section>
      </div>
    `;
  }

  private buildStatsTab(): string {
    const page = this.groups.stats;
    const nav = this.sections(page, {
      overview: 'Özet', finance: 'Finans', reports: 'Raporlar', reviews: 'Yorumlar', achievements: 'Başarımlar', catalog: 'Galeri',
    });
    if (page === 'catalog') return nav + this.buildVehicleCatalogSection();
    if (page === 'overview') {
      const today = this.state.dailyTracker;
      return nav + `
        <div class="panel-section">
          <h2 class="section-title">Bugünkü performans</h2>
          <div class="stats-grid">
            <div class="stat-box"><span>Gelir</span><strong>${formatTL(today.revenueTotal)}</strong></div>
            <div class="stat-box"><span>Gider</span><strong>${formatTL(today.expenseTotal)}</strong></div>
            <div class="stat-box"><span>Net sonuç</span><strong>${formatTL(today.revenueTotal - today.expenseTotal)}</strong></div>
            <div class="stat-box"><span>Hizmet verilen araç</span><strong>${today.carsServed}</strong></div>
            <div class="stat-box"><span>Satılan yakıt</span><strong>${formatLiters(today.litersSold)}</strong></div>
            <div class="stat-box"><span>En yüksek bahşiş</span><strong>${formatTL(today.highestTip)}</strong></div>
          </div>
        </div>
        <div class="panel-section">${renderIncomeChartSvg(this.state.stats.incomeHistory)}</div>
      `;
    }
    const branchMult = getBranchMultiplier(this.state);
    const achHtml = ACHIEVEMENTS.map((a) => {
      const claimed = this.state.claimedAchievements.includes(a.id);
      const unlocked = a.check(this.state);
      const reward = Math.round(a.reward * branchMult);
      return `
        <div class="ach-card ${claimed ? 'is-claimed' : unlocked ? 'is-ready' : ''}">
          <div class="ach-icon">${iconSvg(a.icon, 19)}</div>
          <div class="ach-body">
            <div class="ach-title">${a.title}</div>
            <div class="ach-desc">${a.description}</div>
          </div>
          ${
            claimed
              ? `<span class="ach-done">${iconSvg('check', 16)} Alındı</span>`
              : unlocked
                ? `<button type="button" class="btn btn-gold ach-btn" data-action="claim-achievement" data-id="${a.id}">+${formatTL(reward)}</button>`
                : `<span class="ach-locked">+${formatTL(reward)}</span>`
          }
        </div>
      `;
    }).join('');

    const shareFormatted = `%${this.state.competitor.marketShare.toFixed(1).replace('.', ',')}`;

    const shopPerfItems = FACILITY_ID_LIST.map((id) => {
      const def = FACILITY_UPGRADES.find((f) => f.id === id);
      const lvl = Math.max(0, Math.floor(this.state.facilities[id] ?? 0));
      const rec = this.state.facilityStats?.[id] ?? { revenue: 0, customers: 0, combos: 0 };
      return {
        id,
        name: def?.name ?? id,
        icon: def?.icon ?? 'building',
        lvl,
        revenue: Math.max(0, rec.revenue ?? 0),
        customers: Math.max(0, Math.floor(rec.customers ?? 0)),
        combos: Math.max(0, Math.floor(rec.combos ?? 0)),
      };
    });
    const totalShopRevenue = shopPerfItems.reduce((sum, item) => sum + item.revenue, 0);
    let topShopId: FacilityId | null = null;
    let topShopRevenue = 0;
    for (const item of shopPerfItems) {
      if (item.revenue > topShopRevenue) {
        topShopRevenue = item.revenue;
        topShopId = item.id;
      }
    }

    const shopPerfHtml = shopPerfItems
      .map((item) => {
        const isTop = topShopId !== null && item.id === topShopId;
        const sharePct = totalShopRevenue > 0 ? Math.min(100, Math.max(0, (item.revenue / totalShopRevenue) * 100)) : 0;
        const avgBasket = item.customers > 0 ? formatTL(Math.round(item.revenue / item.customers)) : formatTL(0);
        return `
          <div class="shop-perf-row ${item.lvl < 1 ? 'is-locked' : ''} ${isTop ? 'is-top' : ''}">
            <div class="shop-perf-head">
              <div class="shop-perf-name-wrap">
                <span class="shop-perf-icon">${iconSvg(item.icon, 15)}</span>
                <strong class="shop-perf-name">${escapeHtml(item.name)}</strong>
                <span class="level-tag">${item.lvl >= 1 ? `Sv.${item.lvl}` : 'Kilitli'}</span>
                ${isTop ? `<span class="shop-top-badge">${iconSvg('trophy', 11)} En Kârlı</span>` : ''}
              </div>
              <span class="shop-perf-share">%${Math.round(sharePct)}</span>
            </div>
            <div class="shop-perf-bar" aria-hidden="true">
              <div class="shop-perf-bar-fill ${isTop ? 'is-top' : ''}" style="width:${sharePct.toFixed(1)}%"></div>
            </div>
            <div class="shop-perf-metrics">
              <span>Kazanç: <strong>${formatTL(item.revenue)}</strong></span>
              <span>Müşteri: <strong>${item.customers}</strong></span>
              <span>Ort. Sepet: <strong>${avgBasket}</strong></span>
              ${item.combos > 0 ? `<span class="is-combo">Kombo: <strong>${item.combos}</strong></span>` : ''}
            </div>
          </div>
        `;
      })
      .join('');

    const finance = getFinanceSummary(this.state);
    const isProfitable = finance.netProfitPerMin >= 0;
    const netProfitStr = `${isProfitable ? '+' : '-'}${formatTL(Math.abs(finance.netProfitPerMin))}/dk`;
    const marginStr =
      finance.marginPct <= -100
        ? '%-100+'
        : `%${this.formatPercentTr(Math.min(100, finance.marginPct))}`;

    const loan = this.state.loan;
    const hasActiveLoan = Boolean(loan?.active && loan.remaining > 0.5);
    const loanBlockHtml = hasActiveLoan
      ? (() => {
          const activeOffer = LOAN_OFFERS.find((o) => o.id === loan.offerId);
          const remainingCeil = Math.ceil(loan.remaining);
          const paidRatio = Math.max(
            0,
            Math.min(100, ((loan.totalRepay - loan.remaining) / Math.max(1, loan.totalRepay)) * 100)
          );
          const canRepay = isGodMode(this.state) || this.state.cash >= remainingCeil;
          return `
            <div class="loan-active-box">
              <div class="loan-active-head">
                <strong>${escapeHtml(activeOffer?.name ?? 'Aktif Yatırım Kredisi')}</strong>
                <span class="loan-rate-pill">${formatTL(loan.paymentPerMin)}/dk taksit</span>
              </div>
              <div class="loan-active-meta">
                <span>Kalan Borç: <strong>${formatTL(remainingCeil)}</strong></span>
                <span>Ödenen: <strong>%${Math.round(paidRatio)}</strong></span>
              </div>
              <div class="fuel-bar-track loan-progress-track">
                <div class="fuel-bar-fill tone-gold" style="width:${paidRatio.toFixed(1)}%"></div>
              </div>
              <button
                type="button"
                class="btn ${canRepay ? 'btn-gold' : 'btn-secondary'} loan-repay-btn"
                data-action="repay-loan"
                ${!canRepay ? 'disabled' : ''}
              >
                ${iconSvg('check', 14)}
                <span>Erken Kapat (${formatTL(remainingCeil)})</span>
              </button>
            </div>
          `;
        })()
      : `
        <div class="loan-offers-list">
          ${LOAN_OFFERS.map(
            (offer) => `
              <div class="loan-offer-row">
                <div class="loan-offer-info">
                  <div class="loan-offer-title-row">
                    <strong>${escapeHtml(offer.name)}</strong>
                    <span class="loan-principal-pill">${formatTL(offer.principal)}</span>
                  </div>
                  <div class="loan-offer-meta">
                    <span>Geri Ödeme: <strong>${formatTL(offer.totalRepay)}</strong></span>
                    <span>•</span>
                    <span>Taksit: <strong>${formatTL(offer.paymentPerMin)}/dk</strong></span>
                  </div>
                </div>
                <button
                  type="button"
                  class="btn btn-gold loan-take-btn"
                  data-action="take-loan"
                  data-id="${offer.id}"
                >
                  <span>Kredi Çek</span>
                </button>
              </div>
            `
          ).join('')}
        </div>
      `;

    const reviews = getCustomerReviews(this.state);
    const reviewsHtml = reviews
      .map((r) => {
        const starsCount = Math.max(1, Math.min(5, Math.round(r.stars)));
        const starsSvg = Array.from({ length: 5 }, (_, idx) =>
          `<span class="review-star ${idx < starsCount ? 'is-filled' : ''}">${iconSvg('star', 12)}</span>`
        ).join('');
        return `
          <article class="review-card">
            <div class="review-head">
              <div class="review-author-wrap">
                <strong class="review-author">${escapeHtml(r.author)}</strong>
                <span class="review-tag-pill">${escapeHtml(r.tag)}</span>
              </div>
              <div class="review-rating" aria-label="${starsCount} / 5 yıldız">
                <span class="review-stars-icons">${starsSvg}</span>
                <span class="review-stars-num">${starsCount}/5</span>
              </div>
            </div>
            <p class="review-text">${escapeHtml(r.text)}</p>
          </article>
        `;
      })
      .join('');

    if (page === 'finance') return nav + `
      <div class="panel-section">
        <div class="section-row">
          <h2 class="section-title">${iconSvg('coin', 15)} Finans &amp; Net Kâr/Zarar</h2>
          <span class="section-hint">Canlı dakikalık bilanço</span>
        </div>
        <article class="finance-card" data-card-id="stats-finance">
          <div class="finance-summary-strip">
            <div class="finance-kpi ${isProfitable ? 'is-positive' : 'is-negative'}">
              <span>Net Kâr</span>
              <strong>${netProfitStr}</strong>
            </div>
            <div class="finance-kpi is-margin">
              <span>Kâr Marjı</span>
              <strong>${marginStr}</strong>
            </div>
          </div>

          <div class="finance-grid">
            <div class="finance-col is-income">
              <div class="finance-col-head">
                <span>Gelirler</span>
                <strong>${formatTL(finance.grossIncomePerMin)}/dk</strong>
              </div>
              <div class="finance-row"><span>Yakıt</span><strong>${formatTL(finance.fuelIncomePerMin)}</strong></div>
              <div class="finance-row"><span>Dükkanlar</span><strong>${formatTL(finance.shopIncomePerMin)}</strong></div>
              <div class="finance-row"><span>Otopark</span><strong>${formatTL(finance.parkingIncomePerMin)}</strong></div>
              <div class="finance-row"><span>Arka Tesisler</span><strong>${formatTL(finance.rearIncomePerMin)}</strong></div>
              <div class="finance-row"><span>Konaklama Plazası</span><strong>${formatTL(finance.hospitalityIncomePerMin)}</strong></div>
            </div>
            <div class="finance-col is-expense">
              <div class="finance-col-head">
                <span>Giderler</span>
                <strong>${formatTL(finance.totalExpensePerMin)}/dk</strong>
              </div>
              <div class="finance-row"><span>Yakıt maliyeti</span><strong>${formatTL(finance.fuelCostPerMin)}</strong></div>
              <div class="finance-row"><span>Ürün maliyeti</span><strong>${formatTL(finance.productCostPerMin)}</strong></div>
              <div class="finance-row"><span>Personel Maaşı</span><strong>${formatTL(finance.staffWagePerMin)}</strong></div>
              <div class="finance-row"><span>Reklam</span><strong>${formatTL(finance.adSpendPerMin)}</strong></div>
              <div class="finance-row"><span>Kredi Taksiti</span><strong>${formatTL(finance.loanPaymentPerMin)}</strong></div>
            </div>
          </div>

          <div class="finance-loan-section">
            <div class="finance-loan-head">
              <strong>${iconSvg('card', 14)} Opsiyonel Yatırım Kredisi</strong>
              <span class="section-hint">${hasActiveLoan ? 'Gelirden otomatik kesilir' : 'İsteğe bağlı sermaye'}</span>
            </div>
            ${loanBlockHtml}
          </div>
        </article>
      </div>
    `;
    if (page === 'reports') return nav + `
      ${routeReports(this.state)}
      <div class="panel-section">
        <h2 class="section-title">Genel İstatistikler</h2>
        <div class="stats-grid">
          <div class="stat-box"><span>Toplam Ciro</span><strong>${formatTL(this.state.stats.totalEarned)}</strong></div>
          <div class="stat-box"><span>Hizmet Edilen Araç</span><strong>${this.state.stats.carsServed}</strong></div>
          <div class="stat-box"><span>Satılan Yakıt</span><strong>${formatLiters(this.state.stats.litersSold)}</strong></div>
          <div class="stat-box"><span>Pazar Payı</span><strong>${shareFormatted}</strong></div>
          <div class="stat-box"><span>Sadakat Üyesi</span><strong>${this.state.loyalty.members}</strong></div>
          <div class="stat-box"><span>Özel Müşteri</span><strong>${this.state.stats.specialServed}</strong></div>
          <div class="stat-box"><span>Acil Öncelik</span><strong>${this.state.stats.emergencyServed}</strong></div>
          <div class="stat-box"><span>İnfluencer</span><strong>${this.state.stats.influencersServed}</strong></div>
          <div class="stat-box"><span>VIP Müşteri</span><strong>${this.state.stats.vipServed}</strong></div>
          <div class="stat-box"><span>En Yüksek Kombo</span><strong>x${this.state.stats.maxCombo}</strong></div>
          <div class="stat-box"><span>Pompa Tamiri</span><strong>${this.state.stats.pumpsRepaired}</strong></div>
          <div class="stat-box"><span>Tanker Sevki</span><strong>${this.state.stats.tankersCalled}</strong></div>
          <div class="stat-box"><span>Yıkanan Araç</span><strong>${this.state.stats.carsWashed}</strong></div>
          <div class="stat-box"><span>EV Şarj</span><strong>${this.state.stats.evCharged}</strong></div>
          <div class="stat-box"><span>Lastik Bakım</span><strong>${this.state.stats.tiresServiced}</strong></div>
          <div class="stat-box"><span>Temizlenen Leke</span><strong>${this.state.stats.spillsCleaned}</strong></div>
          <div class="stat-box"><span>Tamamlanan Kontrat</span><strong>${this.state.stats.contractsCompleted}</strong></div>
          <div class="stat-box"><span>Alınan Karar</span><strong>${this.state.stats.decisionsMade}</strong></div>
          <div class="stat-box"><span>Yıldız Puanı</span><strong class="stat-star-val">${iconSvg('star', 14)} ${getEffectiveStarRating(this.state).toFixed(1).replace('.', ',')}</strong></div>
          <div class="stat-box"><span>Oynama Süresi</span><strong>${formatDuration(this.state.stats.playTimeSec)}</strong></div>
        </div>
      </div>

      <div class="panel-section">
        <div class="section-row">
          <h2 class="section-title">${iconSvg('building', 15)} Dükkan Performansı</h2>
          <span class="section-hint">Toplam: ${formatTL(totalShopRevenue)}</span>
        </div>
        <div class="shop-perf-list">${shopPerfHtml}</div>
      </div>

      <div class="panel-section">
        <div class="export-stats-card">
          <div class="export-stats-head">
            <h2 class="section-title">${iconSvg('download', 17)} İstatistik Dışa Aktar</h2>
            <p class="card-desc">İstasyon performans verilerini JSON, CSV dosyası olarak indir veya metin özetini kopyala.</p>
          </div>
          <div class="export-actions-grid">
            <button type="button" class="btn btn-secondary export-btn" data-action="export-stats-json">
              ${iconSvg('download', 16)}
              <span>JSON İndir</span>
            </button>
            <button type="button" class="btn btn-secondary export-btn" data-action="export-stats-csv">
              ${iconSvg('download', 16)}
              <span>CSV İndir</span>
            </button>
            <button type="button" class="btn btn-gold export-btn" data-action="copy-stats-summary">
              ${iconSvg('copy', 16)}
              <span>Özeti Kopyala</span>
            </button>
          </div>
        </div>
      </div>
    `;
    if (page === 'reviews') return nav + `
      ${routeRegulars(this.state)}
      <div class="panel-section">
        <div class="section-row">
          <h2 class="section-title">${iconSvg('star', 15)} Canlı Müşteri Yorumları</h2>
          <span class="section-hint">${reviews.length} güncel değerlendirme</span>
        </div>
        <div class="review-list" data-card-id="stats-reviews">${reviewsHtml}</div>
      </div>
    `;
    return nav + `
      <div class="panel-section">
        <div class="section-row">
          <h2 class="section-title">${iconSvg('trophy', 17)} Başarımlar</h2>
          <span class="section-hint">${this.state.claimedAchievements.length}/${ACHIEVEMENTS.length} tamamlandı</span>
        </div>
        <div class="ach-list">${achHtml}</div>
      </div>
    `;
  }

  private buildVehicleCatalogSection(): string {
    const categoryLabelMap: Record<'standard' | 'rare' | 'service' | 'vip', string> = {
      standard: 'Standart',
      rare: 'Nadir',
      service: 'Servis',
      vip: 'VIP',
    };
    let unlockedCount = 0;
    const cardsHtml = VEHICLE_CATALOG_IDS.map((vid) => {
      const def = VEHICLE_CATALOG_DEFS[vid];
      const entry = this.state.vehicleCatalog?.[vid] ?? { unlocked: false, count: 0, firstSeenDay: -1 };
      if (entry.unlocked) unlockedCount += 1;
      if ((this.catalogFilter === 'open' && !entry.unlocked) || (this.catalogFilter === 'locked' && entry.unlocked)) return '';
      const imgSrc = getVehicleCatalogPreviewDataUrl(def.id, !entry.unlocked);
      const catLabel = categoryLabelMap[def.category] ?? 'Standart';
      return `
        <article class="catalog-card ${entry.unlocked ? 'is-unlocked' : 'is-locked'} is-cat-${def.category}" data-vehicle-id="${def.id}">
          <div class="catalog-img-wrap">
            <img class="catalog-veh-img" src="${imgSrc}" alt="${escapeHtml(def.name)}" loading="lazy" />
          </div>
          <div class="catalog-card-body">
            <div class="catalog-card-top">
              <span class="catalog-cat-pill is-cat-${def.category}">${catLabel}</span>
              ${
                entry.unlocked
                  ? `<span class="catalog-count-pill">${entry.count} kez</span>`
                  : `<span class="catalog-reward-pill">+${formatTL(def.discoveryReward)}</span>`
              }
            </div>
            <h3 class="catalog-veh-name">${escapeHtml(def.name)}</h3>
            <p class="catalog-veh-desc">${
              entry.unlocked
                ? escapeHtml(def.description) + " · İlk keşif günü " + entry.firstSeenDay
                : `${vid.startsWith('heavy_') ? 'Ağır vasıta peronunda hizmet ver.' : 'İlk ziyarette açılır.'}`
            }</p>
          </div>
        </article>
      `;
    }).join('');

    return `
      <div class="panel-section" data-card-id="stats-vehicle-catalog">
        <div class="section-row">
          <h2 class="section-title">${iconSvg('car', 15)} Araç Koleksiyonu &amp; Galeri</h2>
          <span class="catalog-progress-badge" title="Koleksiyon ilerlemesi">%${Math.round(100 * unlockedCount / VEHICLE_CATALOG_IDS.length)} · ${unlockedCount} / ${VEHICLE_CATALOG_IDS.length}</span>
        </div>
        <div class="ops-choices">
          ${[['all','Tümü'],['open','Keşfedilen'],['locked','Kilitli']].map(([id,label]) =>
            `<button data-action="catalog-filter" data-id="${id}" aria-pressed="${id === this.catalogFilter}">${label}</button>`).join('')}
        </div>
        <div class="catalog-grid">${cardsHtml || '<p>Bu grupta araç yok.</p>'}</div>
      </div>
    `;
  }

  private renderFlagPreviewSvg(style: FlagStyle, colorHex: string): string {
    const inner =
      style === 'star'
        ? `<rect x="4" y="2" width="22" height="13" rx="1.5" fill="${colorHex}"/><path d="M15 4.2l1.2 2.5 2.7.4-2 1.9.5 2.7-2.4-1.3-2.4 1.3.5-2.7-2-1.9 2.7-.4z" fill="#ffffff"/>`
        : style === 'wave'
          ? `<rect x="4" y="2" width="22" height="13" rx="1.5" fill="${colorHex}"/><path d="M4 7.5c4-2.5 7 2.5 11 0s7 2.5 11 0v3c-4 2.5-7-2.5-11 0s-7-2.5-11 0z" fill="#ffffff" fill-opacity="0.9"/>`
          : style === 'diamond'
            ? `<rect x="4" y="2" width="22" height="13" rx="1.5" fill="${colorHex}"/><polygon points="15,4 20,8.5 15,13 10,8.5" fill="#ffffff"/><polygon points="15,6 17.5,8.5 15,11 12.5,8.5" fill="${colorHex}"/>`
            : `<rect x="4" y="2" width="22" height="13" rx="1.5" fill="${colorHex}"/><rect x="4" y="6.8" width="22" height="3.4" fill="#ffffff"/><rect x="4" y="10.2" width="22" height="1.4" fill="#fbbf24"/>`;
    return `<svg class="flag-style-svg" viewBox="0 0 28 18" width="28" height="18" aria-hidden="true"><rect x="2" y="1.5" width="2" height="15" rx="1" fill="currentColor" fill-opacity="0.55"/>${inner}</svg>`;
  }

  private buildSettingsTab(): string {
    const st = this.state.settings;
    const god = isGodMode(this.state);
    const season = getCurrentSeason(this.state);
    const brandHex = getBrandColorTheme(this.state.brandColor).primaryHex;
    const activeFlagStyle: FlagStyle = st.flagStyle ?? 'classic';
    const volPct = Math.round(st.soundVolume * 100);
    const ambPct = Math.round(st.ambientVolume * 100);
    const osSchemeLabel = this.darkMediaQuery?.matches ? 'Karanlık' : 'Açık';

    const seg = <T extends string | number>(
      action: string,
      current: T,
      options: { val: T; label: string }[]
    ): string => `
      <div class="seg-group">
        ${options
          .map(
            (o) => `
          <button type="button" class="seg-btn ${current === o.val ? 'is-active' : ''}" data-action="${action}" data-val="${o.val}" aria-pressed="${current === o.val ? 'true' : 'false'}">
            ${o.label}
          </button>
        `
          )
          .join('')}
      </div>
    `;

    const unlockedBrands = Array.isArray(this.state.unlockedBrandColors)
      ? this.state.unlockedBrandColors
      : ['crimson'];
    const brandColorButtonsHtml = BRAND_COLOR_IDS.map((colorId) => {
      const theme = BRAND_COLOR_THEMES[colorId];
      const isActive = this.state.brandColor === colorId;
      const isUnlocked = unlockedBrands.includes(colorId) || theme.cost <= 0;
      const canAfford = isUnlocked || this.state.cash >= theme.cost;
      const statusText = isActive
        ? 'Aktif'
        : isUnlocked
          ? 'Seç'
          : formatTL(theme.cost);
      return `
        <button
          type="button"
          class="brand-swatch-btn ${isActive ? 'is-active' : ''} ${!canAfford ? 'is-locked' : ''}"
          data-action="select-brand-color"
          data-brand-color="${colorId}"
          aria-pressed="${isActive ? 'true' : 'false'}"
          ${!canAfford ? 'disabled' : ''}
          style="--swatch-color:${theme.primaryHex}"
        >
          <span class="brand-swatch-dot" style="background:${theme.primaryHex}" aria-hidden="true"></span>
          <span class="brand-swatch-meta">
            <span class="brand-swatch-name">${escapeHtml(theme.name)}</span>
            <span class="brand-swatch-status">${escapeHtml(statusText)}</span>
          </span>
        </button>
      `;
    }).join('');

    return `
      <div class="panel-section settings-list">
        <div class="setting-row god-mode-card ${god ? 'is-active' : ''}" data-card-id="settings-god-mode">
          <div class="setting-info">
            <h3 class="setting-heading-icon">
              ${iconSvg('crown', 17)}
              <span>God Mode (Test Modu)</span>
              ${god ? '<span class="god-mode-inline-pill">AKTİF</span>' : ''}
            </h3>
            <p>Sınırsız para, sınırsız yakıt ve tüm Ofis/Arka Arazi kilitlerini açar. Kapatınca normal ekonomi devam eder.</p>
          </div>
          <button type="button" class="toggle-btn god-toggle-btn ${god ? 'is-on' : ''}" data-action="toggle-god-mode" aria-pressed="${god ? 'true' : 'false'}">
            ${god ? 'Açık' : 'Kapalı'}
          </button>
        </div>

        <div class="setting-row setting-col" data-card-id="settings-gift-mode">
          <div class="setting-info">
            <h3 class="setting-heading-icon">${iconSvg('sparkles', 17)}<span>Hediye Paketi Sıklığı</span></h3>
            <p>İnşaat ve seviye yükseltmelerinde kurdeleli hediye kutusu açılışı</p>
          </div>
          ${seg('set-gift-mode', st.giftOnlyOnUnlock ? 'unlock' : 'all', [
            { val: 'all', label: 'Her Seviyede' },
            { val: 'unlock', label: 'Sadece Açılışta' },
          ])}
        </div>

        <div class="setting-row season-info-row" data-card-id="settings-season-info">
          <div class="setting-info">
            <h3 class="setting-heading-icon">${iconSvg('sun', 17)}<span>Aktif Mevsim</span></h3>
            <p>Gün döngüsüyle otomatik değişir; trafik ve kafe/market talebini etkiler</p>
          </div>
          <span class="season-status-pill">${escapeHtml(season.label)}</span>
        </div>

        <div class="setting-row" data-card-id="settings-daily-report">
          <div class="setting-info">
            <h3 class="setting-heading-icon">${iconSvg('clipboard', 17)}<span>Gün Sonu Z-Raporu</span></h3>
            <p>Her gece yarısı günlük ciro, gider, net kâr ve keşif özet kartını gösterir</p>
          </div>
          <button type="button" class="toggle-btn ${st.showDailyReport !== false ? 'is-on' : ''}" data-action="toggle-daily-report" aria-pressed="${st.showDailyReport !== false ? 'true' : 'false'}">
            ${st.showDailyReport !== false ? 'Açık' : 'Kapalı'}
          </button>
        </div>

        <div class="setting-row setting-col">
          <div class="setting-info">
            <h3 class="setting-heading-icon">${iconSvg('contrast', 17)}<span>Tema (Görünüm)</span></h3>
            <p>Göz yormayan açık veya karanlık tema seçimi (Sistem: ${osSchemeLabel})</p>
          </div>
          ${seg('set-theme', st.themeMode, [
            { val: 'light', label: 'Açık' },
            { val: 'dark', label: 'Karanlık' },
            { val: 'system', label: `Sistem (${osSchemeLabel})` },
          ])}
        </div>

        <div class="setting-row setting-col" data-card-id="settings-brand-color">
          <div class="setting-info">
            <h3 class="setting-heading-icon">${iconSvg('sparkle', 17)}<span>İstasyon Marka Rengi</span></h3>
            <p>Kanopi, totem ve üst marka logosu rengini özelleştir</p>
          </div>
          <div class="brand-color-grid" role="group" aria-label="İstasyon Marka Rengi">
            ${brandColorButtonsHtml}
          </div>
        </div>

        <div class="setting-row setting-col" data-card-id="settings-flag-style">
          <div class="setting-info">
            <h3 class="setting-heading-icon">${iconSvg('target', 17)}<span>Bayrak &amp; Logo Stili</span></h3>
            <p>İstasyon direk bayrakları ve kurumsal desen tercihini seç</p>
          </div>
          <div class="flag-style-grid" role="group" aria-label="Bayrak ve Logo Stili">
            ${FLAG_STYLES.map((f) => {
              const isActive = activeFlagStyle === f.id;
              return `
                <button
                  type="button"
                  class="flag-style-btn ${isActive ? 'is-active' : ''}"
                  data-action="set-flag-style"
                  data-val="${f.id}"
                  aria-pressed="${isActive ? 'true' : 'false'}"
                  title="${escapeHtml(f.desc)}"
                  style="--flag-accent:${brandHex}"
                >
                  ${this.renderFlagPreviewSvg(f.id, brandHex)}
                  <span class="flag-style-label">${escapeHtml(f.label)}</span>
                </button>
              `;
            }).join('')}
          </div>
        </div>

        ${(() => {
          const prefFestival: FestivalThemeId = st.festivalTheme ?? 'auto';
          const resolvedFestival = getActiveFestivalTheme(this.state);
          const shortLabels: Record<FestivalThemeId, string> = {
            auto: 'Otomatik',
            new_year: 'Yılbaşı Işıkları',
            spring_fest: 'Bahar Festivali',
            republic_fest: 'Bayram Süslemesi',
            none: 'Kapalı',
          };
          const resolvedLabel = shortLabels[resolvedFestival];
          const activeLabel =
            prefFestival === 'auto' ? `Otomatik (${resolvedLabel})` : shortLabels[prefFestival];
          return `
            <div class="setting-row setting-col" data-card-id="settings-festival-theme">
              <div class="setting-info">
                <h3 class="setting-heading-icon">${iconSvg('sparkles', 17)}<span>Özel Gün &amp; Festival Teması</span></h3>
                <p>Aktif: ${escapeHtml(activeLabel)} — İstasyon süsleme ışıkları ve bayram flamaları</p>
              </div>
              <div class="festival-grid" role="group" aria-label="Özel Gün ve Festival Teması">
                ${FESTIVAL_THEMES.map((t) => {
                  const isActive = prefFestival === t.id;
                  return `
                    <button
                      type="button"
                      class="festival-btn ${isActive ? 'is-active' : ''}"
                      data-action="set-festival-theme"
                      data-val="${t.id}"
                      aria-pressed="${isActive ? 'true' : 'false'}"
                      title="${escapeHtml(t.desc)}"
                    >
                      <span class="festival-btn-label">${escapeHtml(shortLabels[t.id])}</span>
                    </button>
                  `;
                }).join('')}
              </div>
            </div>
          `;
        })()}

        <div class="setting-row setting-col" data-card-id="settings-night-light-tone">
          <div class="setting-info">
            <h3 class="setting-heading-icon">${iconSvg('lightbulb', 17)}<span>Gece Aydınlatma Tonu</span></h3>
            <p>Sokak lambaları ve gece pompa ışıklarının rengini seç</p>
          </div>
          ${seg('night-brightness',st.nightBrightness??'normal',[{val:'dim',label:'Loş'},{val:'normal',label:'Dengeli'},{val:'bright',label:'Aydınlık'}])}
          ${seg('set-night-light-tone', st.nightLightTone ?? 'warm', [
            { val: 'warm', label: 'Sıcak Sarı' },
            { val: 'cool', label: 'Soğuk LED' },
          ])}
        </div>

        <div class="setting-row setting-col">
          <div class="setting-info">
            <h3 class="setting-heading-icon">${iconSvg('typeSize', 17)}<span>Yazı Boyutu</span></h3>
            <p>Okunabilirliği artırmak için arayüz metin ölçeğini büyüt</p>
          </div>
          ${seg('set-font-size', st.fontSize, [
            { val: 'normal', label: 'Normal' },
            { val: 'large', label: 'Büyük' },
          ])}
        </div>

        <div class="setting-row">
          <div class="setting-info">
            <h3 class="setting-heading-icon">${iconSvg('eye', 17)}<span>Renk Körü Güvenli Mod</span></h3>
            <p>Yakıt barları, borsa ve yorgunluk göstergelerine şekil ve etiket ekler</p>
          </div>
          <button type="button" class="toggle-btn ${st.colorBlindSafe ? 'is-on' : ''}" data-action="toggle-cb-safe" aria-pressed="${st.colorBlindSafe ? 'true' : 'false'}">
            ${st.colorBlindSafe ? 'Açık' : 'Kapalı'}
          </button>
        </div>

        <div class="setting-row">
          <div class="setting-info">
            <h3>Sarsıntı &amp; Hareketi Azalt</h3>
            <p>Kamera sarsıntısı ve sıçrama animasyonlarını kapatır</p>
          </div>
          <button type="button" class="toggle-btn ${st.reduceMotion ? 'is-on' : ''}" data-action="toggle-motion-setting" aria-pressed="${st.reduceMotion ? 'true' : 'false'}">
            ${st.reduceMotion ? 'Açık' : 'Kapalı'}
          </button>
        </div>

        <div class="setting-row">
          <div class="setting-info">
            <h3>Ses Efektleri</h3>
            <p>Yumuşak sentezlenmiş kasa, dolum ve tanker sesleri</p>
          </div>
          <button type="button" class="toggle-btn ${st.soundEnabled ? 'is-on' : ''}" data-action="toggle-sound-setting" aria-pressed="${st.soundEnabled ? 'true' : 'false'}">
            ${st.soundEnabled ? 'Açık' : 'Kapalı'}
          </button>
        </div>

        <div class="setting-row">
          <div class="setting-info">
            <h3>Efekt Sesi (SFX)</h3>
            <p id="settings-volume-val">%${volPct}</p>
          </div>
          <input
            id="settings-volume-slider"
            class="volume-slider"
            type="range"
            min="0"
            max="100"
            value="${volPct}"
            style="--attr-min:0;--attr-max:100;--control-value:${volPct}"
            aria-label="Efekt sesi (SFX)"
            aria-valuetext="%${volPct}"
          />
        </div>

        <div class="setting-row">
          <div class="setting-info">
            <h3>Ortam Ambiyansı</h3>
            <p id="settings-ambient-val">%${ambPct}</p>
          </div>
          <input
            id="settings-ambient-slider"
            class="volume-slider"
            type="range"
            min="0"
            max="100"
            value="${ambPct}"
            style="--attr-min:0;--attr-max:100;--control-value:${ambPct}"
            aria-label="Ortam ambiyansı seviyesi"
            aria-valuetext="%${ambPct}"
          />
        </div>

        <div class="setting-row">
          <div class="setting-info">
            <h3 class="setting-heading-icon">${iconSvg('vibrate', 17)}<span>Dokunsal Titreşim</span></h3>
            <p>Desteklenen cihazlarda dokunma ve etkileşim geri bildirimi</p>
          </div>
          <button type="button" class="toggle-btn ${st.hapticsEnabled ? 'is-on' : ''}" data-action="toggle-haptics-setting" aria-pressed="${st.hapticsEnabled ? 'true' : 'false'}">
            ${st.hapticsEnabled ? 'Açık' : 'Kapalı'}
          </button>
        </div>

        <div class="setting-row setting-col">
          <div class="setting-info">
            <h3 class="setting-heading-icon">${iconSvg('gauge', 17)}<span>Kare Hızı (FPS)</span></h3>
            <p>Ekran tazeleme hedefi ve akıcılık tercihi</p>
          </div>
          ${seg('set-fps-mode', st.fpsMode, [
            { val: 'auto', label: 'Otomatik' },
            { val: '60', label: '60 FPS' },
            { val: '120', label: '120 Hz' },
          ])}
        </div>

        <div class="setting-row">
          <div class="setting-info">
            <h3 class="setting-heading-icon">${iconSvg('battery', 17)}<span>Otomatik Kalite (Pil/Isı)</span></h3>
            <p>Kare hızı düşerse efekt yoğunluğunu otomatik dengeler</p>
          </div>
          <button type="button" class="toggle-btn ${st.autoQuality ? 'is-on' : ''}" data-action="toggle-auto-quality" aria-pressed="${st.autoQuality ? 'true' : 'false'}">
            ${st.autoQuality ? 'Açık' : 'Kapalı'}
          </button>
        </div>

        <div class="setting-row setting-col">
          <div class="setting-info">
            <h3>Görsel Kalite &amp; Pil Optimizasyonu</h3>
            <p>Tablet sıcaklığı ve pil ömrü için efekt yoğunluğu</p>
          </div>
          ${seg('set-quality', st.quality, [
            { val: 'high', label: 'Yüksek' },
            { val: 'balanced', label: 'Dengeli' },
            { val: 'battery', label: 'Pil Tasarrufu' },
          ])}
        </div>

        <div class="setting-row setting-col">
          <div class="setting-info">
            <h3>Gündüz / Gece Döngüsü</h3>
            <p>Otomatik 24 saat döngü veya sabit zaman kilidi</p>
          </div>
          ${seg('set-timelock', st.timeLock, [
            { val: 'auto', label: 'Otomatik' },
            { val: 'day', label: 'Gündüz' },
            { val: 'night', label: 'Gece' },
          ])}
        </div>

        <div class="setting-row setting-col">
          <div class="setting-info">
            <h3>Hava Durumu</h3>
            <p>Dinamik hava geçişi veya manuel yağmur/güneş seçimi</p>
          </div>
          ${seg('set-weather', st.weatherMode, [
            { val: 'auto', label: 'Otomatik' },
            { val: 'sunny', label: 'Güneşli' },
            { val: 'rain', label: 'Yağmurlu' },
          ])}
        </div>

        <div class="setting-row setting-col">
          <div class="setting-info">
            <h3>Oyun Hızı</h3>
            <p>Simülasyon ve trafik akış çarpanı</p>
          </div>
          ${seg('set-speed', st.gameSpeed, [
            { val: 1, label: '1x Normal' },
            { val: 1.5, label: '1.5x Hızlı' },
          ])}
        </div>

        <div class="setting-row setting-col">
          <div class="setting-info">
            <h3 class="setting-heading-icon">${iconSvg('phoneRotate', 16)}<span>Ekran Düzeni</span></h3>
            <p>Tablet yatay çift sütun görünümü veya dikey yerleşim kilidi</p>
          </div>
          ${seg('set-orientation', st.orientationMode, [
            { val: 'auto', label: 'Otomatik' },
            { val: 'portrait', label: 'Dikey Kilitle' },
          ])}
        </div>

        <div class="setting-row">
          <div class="setting-info">
            <h3 class="setting-heading-icon">${iconSvg('lightbulb', 16)}<span>Hızlı Başlangıç İpuçları</span></h3>
            <p>Sahnedeki 3 adımlı etkileşim rehberini yeniden başlat</p>
          </div>
          <button type="button" class="btn btn-secondary" data-action="replay-ftue">
            Tekrar Göster
          </button>
        </div>

        <div class="setting-row setting-col">
          <div class="setting-info">
            <h3>İstasyon Tabelası Adı</h3>
            <p>Sahnedeki ana kanopi tabelası anında değişir</p>
          </div>
          <div class="rename-row">
            <input
              id="settings-station-name"
              class="text-input"
              type="text"
              maxlength="24"
              value="${escapeHtml(this.state.stationName)}"
              aria-label="İstasyon adı"
            />
            <button type="button" class="btn btn-gold" data-action="save-station-name">Kaydet</button>
          </div>
        </div>

        <div class="setting-row setting-col">
          <div class="setting-info">
            <h3>Kayıt Yedekleme</h3>
            <p>İlerlemeni POT6 (POT5/POT4/POT3/POT2 uyumlu) kayıt koduyla kopyala veya başka cihazdan yükle</p>
          </div>
          <div class="backup-actions">
            <button type="button" class="btn btn-secondary" data-action="export-save-code">
              ${iconSvg('copy', 17)}
              <span>Kayıt Kodu Kopyala</span>
            </button>
            <button type="button" class="btn btn-secondary" data-action="open-import-dialog">
              ${iconSvg('upload', 17)}
              <span>Kayıt Kodu Yükle</span>
            </button>
          </div>
        </div>

        <div class="setting-actions">
          <button type="button" class="btn btn-secondary" data-action="manual-save">
            ${iconSvg('save', 17)}
            <span>Şimdi Kaydet</span>
          </button>
          <button type="button" class="btn btn-danger" data-action="reset-save">
            ${iconSvg('refresh', 17)}
            <span>Kaydı Sıfırla</span>
          </button>
        </div>
      </div>
    `;
  }

  public showToast(text: string, tone: 'info' | 'success' | 'warn' | 'gold' = 'info'): void {
    const el = document.createElement('div');
    el.className = `toast toast-${tone}`;
    const iconName = tone === 'gold' ? 'sparkle' : tone === 'warn' ? 'alert' : tone === 'success' ? 'check' : 'pump';
    el.innerHTML = `${iconSvg(iconName, 16)}<span>${escapeHtml(text)}</span>`;
    if (this.modalOpen) {
      document.getElementById('panel-feedback')!.replaceChildren(el);
    } else {
      this.toastContainerEl.appendChild(el);
      while (this.toastContainerEl.children.length > 3) {
        this.toastContainerEl.firstElementChild?.remove();
      }
    }
    window.setTimeout(() => {
      el.classList.add('is-leaving');
      window.setTimeout(() => el.remove(), 260);
    }, 3100);
  }
}
