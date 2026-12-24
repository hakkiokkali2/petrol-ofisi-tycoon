import { iconSvg } from '../assets/svgIcons';
import { soundEngine } from '../core/audio';
import {
  ACHIEVEMENTS,
  BRANCHES,
  DYNAMIC_EVENTS,
  FACILITY_UPGRADES,
  FUEL_MARKET_TIERS,
  FUEL_TYPES,
  FUEL_TYPE_LIST,
  PRICING_POLICIES,
  STAFF_UPGRADES,
  STATION_UPGRADES,
} from '../core/config';
import {
  acceptContract,
  buyFacilityUpgrade,
  buyStaffUpgrade,
  buyStationUpgrade,
  canExpandToNextBranch,
  claimAchievement,
  claimActiveMission,
  expandToNextBranch,
  getActiveMission,
  getAvailableContracts,
  getFuelRetailPrice,
  getMaxFuelCapacity,
  getPassiveIncomePerSec,
  getTankerRefillQuote,
  getUnclaimedAchievementCount,
  getUpgradeCost,
  getUrgentTankTarget,
  resolveDecision,
  setPricingPolicy,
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
  FacilityId,
  FuelType,
  GameSpeed,
  PricingPolicy,
  QualityPreset,
  RuntimeGameState,
  SaveDataV2,
  StaffId,
  StationUpgradeId,
  TabId,
  TimeLockMode,
  WeatherMode,
} from '../core/types';
import { renderFuelMarketChartSvg, renderIncomeChartSvg } from './incomeChart';

export interface UiCallbacks {
  onManualSave: () => void;
  onHardReset: () => void;
  onImportSave: (data: SaveDataV2, migratedFromV1: boolean) => void;
  onDispatchTanker: (target: FuelType | 'all', auto: boolean) => void;
  onStartGame: (stationName: string) => void;
}

const TABS: { id: TabId; label: string; icon: string }[] = [
  { id: 'station', label: 'İstasyon', icon: 'station' },
  { id: 'staff', label: 'Personel', icon: 'staff' },
  { id: 'facilities', label: 'Tesisler', icon: 'building' },
  { id: 'stats', label: 'İstatistik', icon: 'chart' },
  { id: 'settings', label: 'Ayarlar', icon: 'settings' },
];

export class UIManager {
  private topHudEl: HTMLElement;
  private stageOverlayEl: HTMLElement;
  private decisionCardEl: HTMLElement;
  private tabContentEl: HTMLElement;
  private tabBarEl: HTMLElement;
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

  private pendingConfirmAction: (() => void) | null = null;
  private focusPulseTimer: number | null = null;
  private focusedEl: HTMLElement | null = null;
  private lastTabSignature = '';
  private lastStartVisible = true;
  private lastSoundIconState: boolean | null = null;
  private lastWeatherIconName = '';
  private lastEventIconName = '';
  private lastDecisionIconName = '';
  private lastComboIconName = '';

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

    this.mountPersistentChrome();
    this.setupDialogHandlers();
    this.setupDelegatedListeners();
    this.subscribeEvents();
    this.renderAll(true);
  }

  /**
   * Mounts stable DOM trees for Top HUD, Stage Overlay, and 5-Tab Bar ONCE
   * so rapid HUD ticks NEVER detach buttons mid-tap on mobile touchscreens.
   */
  private mountPersistentChrome(): void {
    this.topHudEl.innerHTML = `
      <div class="hud-left">
        <div class="hud-brand-row">
          <span class="hud-brand-icon">${iconSvg('pump', 17)}</span>
          <div class="hud-brand-meta">
            <div class="hud-station-name" data-bind="station-name"></div>
            <div class="hud-brand-sub">
              <div class="hud-branch-badge" data-bind="branch-badge"></div>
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
          <div class="hud-cash" data-testid="hud-cash" data-bind="cash"></div>
          <div class="hud-rate">
            ${iconSvg('sparkle', 12)}
            <span data-bind="passive-rate"></span>
          </div>
        </div>

        <div class="fuel-tri-group" role="group" aria-label="Yakıt depoları">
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

        <div class="combo-pill" data-bind="combo-pill" hidden>
          <div class="combo-pill-head">
            <span class="combo-icon" data-bind="combo-icon"></span>
            <span class="combo-text" data-bind="combo-text"></span>
          </div>
          <div class="combo-bar" aria-hidden="true">
            <div class="combo-bar-fill" data-bind="combo-bar-fill" style="width:0%"></div>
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
        <button type="button" class="tab-btn" data-tab="${t.id}" aria-pressed="false">
          <span class="tab-badge" data-bind="badge-${t.id}" hidden></span>
          ${iconSvg(t.icon, 20)}
          <span>${t.label}</span>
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
    });

    this.importDialog.addEventListener('close', () => {
      this.importDialog.returnValue = '';
      this.importErrorEl.hidden = true;
      this.importErrorEl.textContent = '';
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

    this.bus.on('scene:focusUpgrade', ({ tab, selector }) => {
      if (!this.state.started) return;
      soundEngine.playUiClick();
      soundEngine.triggerHaptic(10);
      this.state.activeTab = tab;
      this.renderTabBar();
      this.renderActiveTab(true);

      requestAnimationFrame(() => {
        const target = this.tabContentEl.querySelector<HTMLElement>(selector);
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

    this.bus.on('game:branchExpanded', () => {
      this.renderAll(true);
    });

    this.bus.on('game:reset', () => {
      this.renderAll(true);
    });
  }

  private setupDelegatedListeners(): void {
    // Top HUD button actions
    this.topHudEl.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-action]');
      if (!btn || btn.disabled) return;
      soundEngine.unlock();
      const action = btn.dataset.action;
      if (action === 'call-tanker') {
        soundEngine.triggerHaptic(10);
        this.callbacks.onDispatchTanker(getUrgentTankTarget(this.state), false);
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
        this.state.started = false;
        this.renderStartOverlay();
      }
    });

    // Stage Overlay actions (claim mission)
    this.stageOverlayEl.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-action]');
      if (!btn) return;
      soundEngine.unlock();
      if (btn.dataset.action === 'claim-mission') {
        const res = claimActiveMission(this.state);
        if (res.ok) {
          soundEngine.playUpgradeBuy();
          soundEngine.triggerHaptic(10);
          this.showToast(`Görev tamamlandı! +${formatTL(res.reward)}`, 'gold');
          this.bus.emit('state:changed');
        }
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

    // Bottom Tab Bar navigation
    this.tabBarEl.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-tab]');
      if (!btn) return;
      soundEngine.unlock();
      const tab = btn.dataset.tab as TabId;
      if (tab && tab !== this.state.activeTab) {
        soundEngine.playUiClick();
        soundEngine.triggerHaptic(10);
        this.state.activeTab = tab;
        this.tabContentEl.scrollTop = 0;
        this.renderTabBar();
        this.renderActiveTab(true);
      }
    });

    // Tab Content button clicks
    this.tabContentEl.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-action]');
      if (!btn || btn.disabled) return;
      soundEngine.unlock();
      const action = btn.dataset.action;

      if (action === 'set-policy') {
        const policy = btn.dataset.policy as PricingPolicy;
        if (policy && policy !== this.state.pricingPolicy) {
          setPricingPolicy(this.state, policy);
          soundEngine.playUiClick();
          soundEngine.triggerHaptic(10);
          this.bus.emit('policy:changed', policy);
          this.bus.emit('state:changed');
        }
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
        const res = buyStationUpgrade(this.state, id);
        if (res.ok) {
          soundEngine.playUpgradeBuy();
          soundEngine.triggerHaptic(10);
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
        const res = buyFacilityUpgrade(this.state, id);
        if (res.ok) {
          soundEngine.playUpgradeBuy();
          soundEngine.triggerHaptic(10);
          this.bus.emit('upgrade:bought', { category: 'facility', id, level: res.level });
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
      } else if (action === 'expand-branch') {
        const check = canExpandToNextBranch(this.state);
        if (!check.canExpand || !check.nextBranch) return;
        const next = check.nextBranch;
        soundEngine.triggerHaptic(10);
        this.openConfirmDialog(
          `${next.city} Şubesini Aç`,
          `Yeni şubeye geçildiğinde kalıcı ${next.multiplier.toFixed(1)}x gelir çarpanı kazanırsın. Mevcut şube yükseltmeleri sıfırlanır; başarımlar, toplam istatistikler ve ayarlar korunur.`,
          `${next.city} Şubesine Geç`,
          false,
          () => {
            const exp = expandToNextBranch(this.state);
            if (exp.ok) {
              soundEngine.playEventStart();
              soundEngine.triggerHaptic(10);
              this.showToast(`${next.city} Şubesi açıldı! Kalıcı ${next.multiplier.toFixed(1)}x gelir!`, 'gold');
              this.bus.emit('game:branchExpanded', exp.newBranchIndex);
              this.callbacks.onManualSave();
            }
          }
        );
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
          document.body.classList.toggle('lock-portrait', mode === 'portrait');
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
        soundEngine.playUiClick();
        soundEngine.triggerHaptic(10);
        this.bus.emit('settings:changed');
        this.renderActiveTab(true);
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
        this.callbacks.onManualSave();
        this.showToast('Oyun ilerlemesi güvenle kaydedildi.', 'success');
      } else if (action === 'reset-save') {
        soundEngine.triggerHaptic(10);
        this.openConfirmDialog(
          'Kaydı Sıfırla',
          'Tüm şubeler, yükseltmeler, başarımlar ve istatistikler kalıcı olarak silinecek ve oyun baştan başlayacak. Emin misin?',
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
    this.renderActiveTab(forceTab);
    this.renderStationLiveTimers();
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

    const branch = BRANCHES[Math.min(this.state.branchIndex, BRANCHES.length - 1)];
    const hasProgress = this.state.hasExistingSave || this.state.stats.carsServed > 0 || this.state.stats.totalEarned > 0;
    const unlockedFacs = Object.values(this.state.facilities).filter((lvl) => lvl > 0).length;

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
            <div class="start-resume-head">
              <span class="badge badge-gold">${escapeHtml(branch.city)} Şubesi • ${branch.multiplier.toFixed(1)}x</span>
              <span class="start-resume-cash">${formatTL(this.state.cash)}</span>
            </div>
            <div class="start-resume-grid">
              <div><span>Araç</span><strong>${this.state.stats.carsServed}</strong></div>
              <div><span>Pompa</span><strong>${this.state.upgrades.pumps}/4</strong></div>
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
            Tek bir pompa ile başla; market, köpüklü oto yıkama, EV hızlı şarj ve kafe kurarak Türkiye'den Avrupa'ya uzanan akaryakıt zincirini yönet.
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
    const branch = BRANCHES[Math.min(this.state.branchIndex, BRANCHES.length - 1)];
    const maxFuel = Math.max(1, getMaxFuelCapacity(this.state));
    const urgentTarget = getUrgentTankTarget(this.state);
    const quote = getTankerRefillQuote(this.state, urgentTarget);
    const passive = getPassiveIncomePerSec(this.state);

    const anyLow = FUEL_TYPE_LIST.some((ft) => this.state.fuels[ft] / maxFuel < 0.28);
    const anyCheap = FUEL_TYPE_LIST.some((ft) => this.state.marketTiers[ft] === 'cheap');
    const targetShort = urgentTarget === 'all' ? 'Tümü' : FUEL_TYPES[urgentTarget].short;
    const targetFull = urgentTarget === 'all' ? 'Tüm depolar' : FUEL_TYPES[urgentTarget].label;

    let tankerLabel = 'Dolu';
    let tankerAria = 'Tüm yakıt depoları dolu';
    let tankerDisabled = true;
    let tankerClass = 'tanker-btn';
    if (this.state.tankerActive) {
      tankerLabel = this.state.tankerStage === 'refilling' ? 'Doluyor' : 'Yolda';
      tankerAria = this.state.tankerStage === 'refilling' ? 'Tanker dolum yapıyor' : 'Tanker yolda';
      tankerDisabled = true;
      tankerClass = 'tanker-btn is-active';
    } else if (quote.affordableLiters > 0) {
      tankerDisabled = false;
      if (quote.isEmergencyFree) {
        tankerLabel = `Acil ${targetShort}`;
        tankerAria = `Acil ücretsiz ${targetFull} tankeri çağır`;
      } else {
        tankerLabel = `${targetShort} ${formatTL(quote.actualCost)}`;
        tankerAria = `${targetFull} tankeri çağır (${formatTL(quote.actualCost)})`;
      }
      if (anyLow || anyCheap || this.state.activeEvent?.id === 'tanker_discount') {
        tankerClass = 'tanker-btn is-highlight';
      }
    } else if (quote.missingLiters >= 15) {
      tankerLabel = `${targetShort} ${formatTL(quote.fullCost)}`;
      tankerAria = `${targetFull} tankeri için yetersiz bakiye (${formatTL(quote.fullCost)})`;
      tankerDisabled = true;
    }

    const q = <T extends HTMLElement>(bind: string) => this.topHudEl.querySelector<T>(`[data-bind="${bind}"]`);
    const nameEl = q('station-name');
    if (nameEl) nameEl.textContent = this.state.stationName;
    const branchEl = q('branch-badge');
    if (branchEl) branchEl.textContent = `${branch.city} • ${branch.multiplier.toFixed(1)}x`;
    const starVal = Number.isFinite(this.state.starRating) ? this.state.starRating : 3.5;
    const starFormatted = starVal.toFixed(1).replace('.', ',');
    const starTextEl = q('star-rating');
    if (starTextEl) starTextEl.textContent = starFormatted;
    const starPillEl = q('star-pill');
    if (starPillEl) {
      const tone = starVal >= 4.0 ? 'is-gold' : starVal >= 3.0 ? 'is-neutral' : 'is-low';
      starPillEl.className = `hud-star-pill ${tone}`;
      const label = `İstasyon yıldız puanı ${starFormatted}`;
      starPillEl.title = label;
      starPillEl.setAttribute('aria-label', label);
    }
    const cashEl = q('cash');
    if (cashEl) cashEl.textContent = formatTL(this.state.cash);
    const rateEl = q('passive-rate');
    if (rateEl) rateEl.textContent = formatRateTL(passive);

    for (const ft of FUEL_TYPE_LIST) {
      const stock = this.state.fuels[ft];
      const pct = Math.max(0, Math.min(100, (stock / maxFuel) * 100));
      const isLow = pct < 22;
      const miniEl = q(`fuel-mini-${ft}`);
      if (miniEl) {
        miniEl.classList.toggle('is-low', isLow);
        const label = `${FUEL_TYPES[ft].label}: ${formatLiters(stock)} / ${maxFuel} L`;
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
    const cwEl = q('clock-weather');
    if (cwEl) cwEl.textContent = `${formatClock(this.state.dayTimeHours)} • ${weatherLabel}`;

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
            const reward = Math.round(mission.def.reward * BRANCHES[this.state.branchIndex].multiplier);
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
    if (this.state.activeTab !== 'station') return;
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
  }

  private renderTabBar(): void {
    const unclaimedAch = getUnclaimedAchievementCount(this.state);
    const branchReady = canExpandToNextBranch(this.state).canExpand;
    const statsBadgeCount = unclaimedAch + (branchReady ? 1 : 0);

    for (const t of TABS) {
      const btn = this.tabBarEl.querySelector<HTMLButtonElement>(`button[data-tab="${t.id}"]`);
      if (!btn) continue;
      const active = this.state.activeTab === t.id;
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
    if (s.activeTab === 'station') {
      const afford = STATION_UPGRADES.map((u) => {
        const lvl = s.upgrades[u.id];
        return lvl >= u.maxLevel ? 'M' : s.cash >= getUpgradeCost(u, lvl) ? '1' : '0';
      }).join('');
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
      const starTenths = Math.round(s.starRating * 10);
      return `st|${afford}|${s.pricingPolicy}|${fuelsSig}|h:${histSig}|all:${allAff}|${s.tankerActive}|${s.tankerStage}|${s.tankerFuelTarget}|${s.activeEvent?.id ?? ''}|c:${contractSig}|b:${buffActive}|sr:${starTenths}|cc:${s.stats.contractsCompleted}|${Object.values(s.upgrades).join(',')}`;
    }
    if (s.activeTab === 'staff') {
      const afford = STAFF_UPGRADES.map((u) => {
        const lvl = s.staff[u.id];
        return lvl >= u.maxLevel ? 'M' : s.cash >= getUpgradeCost(u, lvl) ? '1' : '0';
      }).join('');
      return `sf|${afford}|${Object.values(s.staff).join(',')}`;
    }
    if (s.activeTab === 'facilities') {
      const afford = FACILITY_UPGRADES.map((u) => {
        const lvl = s.facilities[u.id];
        return lvl >= u.maxLevel ? 'M' : s.cash >= getUpgradeCost(u, lvl) ? '1' : '0';
      }).join('');
      return `fc|${afford}|${Object.values(s.facilities).join(',')}`;
    }
    if (s.activeTab === 'stats') {
      const starTenths = Math.round(s.starRating * 10);
      return `stat|${s.stats.carsServed}|${s.stats.carsWashed}|${s.stats.evCharged}|${s.stats.tiresServiced}|${s.stats.spillsCleaned}|${s.stats.contractsCompleted}|${s.stats.decisionsMade}|sr:${starTenths}|${Math.floor(s.stats.totalEarned / 25)}|${s.stats.incomeHistory.length}|${s.stats.incomeHistory[s.stats.incomeHistory.length - 1] ?? 0}|${s.claimedAchievements.length}|${s.branchIndex}|${getUnclaimedAchievementCount(s)}`;
    }
    return `set|${s.settings.soundEnabled}|${Math.round(s.settings.soundVolume * 100)}|${Math.round(s.settings.ambientVolume * 100)}|${s.settings.hapticsEnabled}|${s.settings.quality}|${s.settings.timeLock}|${s.settings.weatherMode}|${s.settings.gameSpeed}|${s.settings.reduceMotion}|${s.settings.orientationMode}|${s.stationName}`;
  }

  private renderActiveTabIfNeeded(force: boolean): void {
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
    if (forceResetSig) {
      this.lastTabSignature = this.computeTabSignature();
    }
    switch (this.state.activeTab) {
      case 'station':
        this.tabContentEl.innerHTML = this.buildStationTab();
        break;
      case 'staff':
        this.tabContentEl.innerHTML = this.buildStaffTab();
        break;
      case 'facilities':
        this.tabContentEl.innerHTML = this.buildFacilitiesTab();
        break;
      case 'stats':
        this.tabContentEl.innerHTML = this.buildStatsTab();
        break;
      case 'settings':
        this.tabContentEl.innerHTML = this.buildSettingsTab();
        break;
    }
  }

  private buildStationTab(): string {
    const maxFuel = Math.max(1, getMaxFuelCapacity(this.state));
    const isDiscount = this.state.activeEvent?.id === 'tanker_discount';
    const allQuote = getTankerRefillQuote(this.state, 'all');

    const policiesHtml = (['economic', 'balanced', 'premium'] as PricingPolicy[])
      .map((pid) => {
        const p = PRICING_POLICIES[pid];
        const active = this.state.pricingPolicy === pid;
        const descHtml =
          pid === 'premium'
            ? '+%28 kâr • <span class="nowrap">2.2x&nbsp;VIP</span>'
            : escapeHtml(p.shortDesc);
        return `
          <button type="button" class="policy-btn ${active ? 'is-active' : ''}" data-action="set-policy" data-policy="${pid}">
            <span class="policy-name">${p.label}</span>
            <span class="policy-price">${formatPriceDecimal(p.totemPrice)}</span>
            <span class="policy-desc">${descHtml}</span>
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
        btnText = this.state.tankerStage === 'refilling' ? 'Doluyor...' : 'Yolda...';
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
                ${iconSvg(trendIcon, 12)}
                ${market.label}
              </span>
            </div>
            <div class="fuel-card-stock">
              <strong>${formatLiters(stock)}</strong>
              <span>/ ${maxFuel} L</span>
            </div>
            <div class="fuel-bar-track fuel-card-track">
              <div class="fuel-mini-fill fill-${ft} ${isLow ? 'is-low' : ''}" style="width:${pct.toFixed(1)}%"></div>
            </div>
            <div class="fuel-card-price">
              <span>Satış Fiyatı</span>
              <strong>${formatPriceDecimal(retailPrice)}/L</strong>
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
            ${iconSvg('truck', 15)}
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
          ? `Acil Tüm Depoları Doldur (+${allQuote.affordableLiters} L)`
          : `Tüm Depoları Doldur (+${allQuote.affordableLiters} L • ${formatTL(allQuote.actualCost)})`
        : allQuote.missingLiters < 15
          ? 'Tüm Depolar Dolu'
          : `Yetersiz Bakiye (${formatTL(allQuote.fullCost)})`;

    const cardsHtml = STATION_UPGRADES.map((def) => {
      const lvl = this.state.upgrades[def.id];
      const maxed = lvl >= def.maxLevel;
      const cost = getUpgradeCost(def, lvl);
      const canBuy = !maxed && this.state.cash >= cost;
      return `
        <article class="upgrade-card" data-card-id="station-${def.id}">
          <div class="card-icon">${iconSvg(def.icon, 22)}</div>
          <div class="card-info">
            <div class="card-head">
              <h3>${def.name}</h3>
              <span class="level-tag">Sv.${lvl}/${def.maxLevel}</span>
            </div>
            <p class="card-desc">${def.description}</p>
            <div class="card-effect">${def.effectText(lvl)}</div>
          </div>
          <button
            type="button"
            class="buy-btn ${maxed ? 'is-maxed' : canBuy ? 'can-buy' : ''}"
            data-action="buy-station"
            data-id="${def.id}"
            ${!canBuy ? 'disabled' : ''}
          >
            ${maxed ? `${iconSvg('check', 16)} <span>MAKS</span>` : `<span>${formatTL(cost)}</span>`}
          </button>
        </article>
      `;
    }).join('');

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
                  ${iconSvg('clipboard', 15)}
                  <strong>${escapeHtml(activeContract.title)}</strong>
                </div>
                <span class="contract-timer-tag" data-bind="active-contract-timer">${Math.ceil(activeContract.remainingSec)}sn</span>
              </div>
              <div class="contract-active-meta">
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
            ${iconSvg('flame', 16)}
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
              <div class="contract-card-title">${escapeHtml(c.title)}</div>
              <div class="contract-card-meta">
                <span>${goalText(c.metric, c.target)}</span>
                <span class="contract-dot-sep">•</span>
                <span>${formatDuration(c.durationSec)}</span>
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
          <h2 class="section-title">${iconSvg('drop', 16)} Yakıt Borsası &amp; 3 Depo Yönetimi</h2>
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
          ${iconSvg('truck', 18)}
          <span>${allBtnText}</span>
        </button>
      </div>

      <div id="contracts-section" class="panel-section">
        <div class="section-row">
          <h2 class="section-title">${iconSvg('clipboard', 16)} Filo Kontratları</h2>
          <span class="section-hint">Tamamla: Nakit + %25 gelir bonusu</span>
        </div>
        ${activeContractHtml}
        <div class="contracts-grid">${contractCardsHtml}</div>
      </div>

      <div class="panel-section">
        <div class="section-row">
          <h2 class="section-title">İstasyon Yükseltmeleri</h2>
          <span class="section-hint">Dolum yapan araçlara dokunarak turbo hızlandır</span>
        </div>
        <div class="cards-grid">${cardsHtml}</div>
      </div>
    `;
  }

  private buildStaffTab(): string {
    const cardsHtml = STAFF_UPGRADES.map((def) => {
      const lvl = this.state.staff[def.id];
      const maxed = lvl >= def.maxLevel;
      const cost = getUpgradeCost(def, lvl);
      const canBuy = !maxed && this.state.cash >= cost;
      return `
        <article class="upgrade-card" data-card-id="staff-${def.id}">
          <div class="card-icon card-icon-gold">${iconSvg(def.icon, 22)}</div>
          <div class="card-info">
            <div class="card-head">
              <h3>${def.name}</h3>
              <span class="level-tag">Sv.${lvl}/${def.maxLevel}</span>
            </div>
            <p class="card-desc">${def.description}</p>
            <div class="card-effect">${def.effectText(lvl)}</div>
          </div>
          <button
            type="button"
            class="buy-btn ${maxed ? 'is-maxed' : canBuy ? 'can-buy' : ''}"
            data-action="buy-staff"
            data-id="${def.id}"
            ${!canBuy ? 'disabled' : ''}
          >
            ${maxed ? `${iconSvg('check', 16)} <span>MAKS</span>` : `<span>${formatTL(cost)}</span>`}
          </button>
        </article>
      `;
    }).join('');

    return `
      <div class="panel-section">
        <div class="section-row">
          <h2 class="section-title">Personel & Pazarlama</h2>
          <span class="section-hint">Pompacılar sahada araçlara koşar</span>
        </div>
        <div class="cards-grid">${cardsHtml}</div>
      </div>
    `;
  }

  private buildFacilitiesTab(): string {
    const cardsHtml = FACILITY_UPGRADES.map((def) => {
      const lvl = this.state.facilities[def.id];
      const maxed = lvl >= def.maxLevel;
      const cost = getUpgradeCost(def, lvl);
      const canBuy = !maxed && this.state.cash >= cost;
      const isNew = lvl === 0;
      return `
        <article class="upgrade-card ${lvl > 0 ? 'is-built' : ''}" data-card-id="facility-${def.id}">
          <div class="card-icon card-icon-cyan">${iconSvg(def.icon, 22)}</div>
          <div class="card-info">
            <div class="card-head">
              <h3>${def.name}</h3>
              <span class="level-tag">${isNew ? 'Kilitli' : `Sv.${lvl}/${def.maxLevel}`}</span>
            </div>
            <p class="card-desc">${def.description}</p>
            <div class="card-effect">${def.effectText(lvl)}</div>
          </div>
          <button
            type="button"
            class="buy-btn buy-btn-stacked ${maxed ? 'is-maxed' : canBuy ? 'can-buy' : ''}"
            data-action="buy-facility"
            data-id="${def.id}"
            ${!canBuy ? 'disabled' : ''}
          >
            ${
              maxed
                ? `${iconSvg('check', 16)} <span>MAKS</span>`
                : `<span class="buy-btn-label">${isNew ? 'İnşa Et' : 'Yükselt'}</span><span class="buy-btn-cost">${formatTL(cost)}</span>`
            }
          </button>
        </article>
      `;
    }).join('');

    return `
      <div class="panel-section">
        <div class="section-row">
          <h2 class="section-title">Yan Tesisler & Kompleks</h2>
          <span class="section-hint">Açılan her tesis sahnede anında inşa edilir</span>
        </div>
        <div class="cards-grid">${cardsHtml}</div>
      </div>
    `;
  }

  private buildStatsTab(): string {
    const branch = BRANCHES[Math.min(this.state.branchIndex, BRANCHES.length - 1)];
    const exp = canExpandToNextBranch(this.state);
    const branchStepsHtml = BRANCHES.map((b, idx) => {
      const stateCls = idx < this.state.branchIndex ? 'done' : idx === this.state.branchIndex ? 'current' : 'locked';
      return `<span class="branch-chip is-${stateCls}">${b.city} (${b.multiplier.toFixed(1)}x)</span>`;
    }).join('');

    const achHtml = ACHIEVEMENTS.map((a) => {
      const claimed = this.state.claimedAchievements.includes(a.id);
      const unlocked = a.check(this.state);
      const reward = Math.round(a.reward * branch.multiplier);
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

    return `
      <div class="panel-section">
        ${renderIncomeChartSvg(this.state.stats.incomeHistory)}
      </div>

      <div class="panel-section">
        <h2 class="section-title">Genel İstatistikler</h2>
        <div class="stats-grid">
          <div class="stat-box"><span>Toplam Ciro</span><strong>${formatTL(this.state.stats.totalEarned)}</strong></div>
          <div class="stat-box"><span>Hizmet Edilen Araç</span><strong>${this.state.stats.carsServed}</strong></div>
          <div class="stat-box"><span>Satılan Yakıt</span><strong>${formatLiters(this.state.stats.litersSold)}</strong></div>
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
          <div class="stat-box"><span>Yıldız Puanı</span><strong class="stat-star-val">${iconSvg('star', 14)} ${this.state.starRating.toFixed(1).replace('.', ',')}</strong></div>
          <div class="stat-box"><span>Oynama Süresi</span><strong>${formatDuration(this.state.stats.playTimeSec)}</strong></div>
        </div>
      </div>

      <div class="panel-section">
        <div class="prestige-card">
          <div class="prestige-head">
            <div>
              <h2 class="section-title">${iconSvg('globe', 17)} Şube Genişletme (Prestij)</h2>
              <p class="card-desc">Aktif Şube: <strong>${branch.city}</strong> (${branch.multiplier.toFixed(1)}x gelir çarpanı)</p>
            </div>
          </div>
          <div class="branch-chain">${branchStepsHtml}</div>
          ${
            exp.nextBranch
              ? `
            <div class="prestige-progress">
              <div class="prestige-bar-head">
                <span>Sonraki Hedef: ${exp.nextBranch.city} (${exp.nextBranch.multiplier.toFixed(1)}x)</span>
                <span>${formatTL(this.state.stats.totalEarned)} / ${formatTL(exp.nextBranch.unlockTotalEarned)}</span>
              </div>
              <div class="fuel-bar-track">
                <div class="fuel-bar-fill tone-gold" style="width:${(exp.progressRatio * 100).toFixed(1)}%"></div>
              </div>
              <button
                type="button"
                class="btn ${exp.canExpand ? 'btn-primary' : 'btn-secondary'} prestige-btn"
                data-action="expand-branch"
                ${!exp.canExpand ? 'disabled' : ''}
              >
                ${iconSvg('crown', 18)}
                <span>${exp.canExpand ? `${exp.nextBranch.city} Şubesini Aç (${exp.nextBranch.multiplier.toFixed(1)}x)` : `${exp.nextBranch.city} için Ciro Biriktir`}</span>
              </button>
            </div>
          `
              : `<div class="badge badge-gold">Tüm Şubeler Açıldı — Avrupa Lideri!</div>`
          }
        </div>
      </div>

      <div class="panel-section">
        <div class="section-row">
          <h2 class="section-title">${iconSvg('trophy', 17)} Başarımlar</h2>
          <span class="section-hint">${this.state.claimedAchievements.length}/${ACHIEVEMENTS.length} tamamlandı</span>
        </div>
        <div class="ach-list">${achHtml}</div>
      </div>
    `;
  }

  private buildSettingsTab(): string {
    const st = this.state.settings;
    const volPct = Math.round(st.soundVolume * 100);
    const ambPct = Math.round(st.ambientVolume * 100);

    const seg = <T extends string | number>(
      action: string,
      current: T,
      options: { val: T; label: string }[]
    ): string => `
      <div class="seg-group">
        ${options
          .map(
            (o) => `
          <button type="button" class="seg-btn ${current === o.val ? 'is-active' : ''}" data-action="${action}" data-val="${o.val}">
            ${o.label}
          </button>
        `
          )
          .join('')}
      </div>
    `;

    return `
      <div class="panel-section settings-list">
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
            <h3>Görsel Kalite & Pil Optimizasyonu</h3>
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
            <h3>Sarsıntı & Hareketi Azalt</h3>
            <p>Kamera sarsıntısı ve sıçrama efektlerini kapatır</p>
          </div>
          <button type="button" class="toggle-btn ${st.reduceMotion ? 'is-on' : ''}" data-action="toggle-motion-setting">
            ${st.reduceMotion ? 'Açık' : 'Kapalı'}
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
            <p>İlerlemeni POT2 kayıt koduyla kopyala veya başka cihazdan yükle</p>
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
