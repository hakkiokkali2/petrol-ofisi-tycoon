import { queueSupply, queueTanker } from './core/delivery';
import { advanceRoute, SHIPPING } from './core/routes';
import './style.css';
import { soundEngine } from './core/audio';
import {
  DYNAMIC_EVENTS,
  FUEL_TYPES,
  SEASON_DEFS,
  SUPPLY_DEFS,
  createInitialSaveData,
  createRuntimeState,
} from './core/config';
import {
  addCash,
  computeOfflineEarnings,
  getCurrentSeason,
  getSupplyOrderQuote,
  getTankerRefillQuote,
  isGodMode,
  recordIncomeSecondSample,
  spendCash,
  stepEconomy,
} from './core/economy';
import { EventBus } from './core/eventBus';
import { formatTL } from './core/format';
import {
  clearSavedGame,
  extractSaveData,
  loadGameSafe,
  saveGameAtomic,
} from './core/saveSystem';
import type { FuelType, SupplyId } from './core/types';
import { createStationGame } from './game/createGame';
import { UIManager } from './ui/uiManager';

function computeNightFactor(hours: number): number {
  if (hours >= 20.5 || hours < 5.2) return 1.0;
  if (hours >= 17.5 && hours < 20.5) return (hours - 17.5) / 3.0;
  if (hours >= 5.2 && hours < 7.8) return 1.0 - (hours - 5.2) / 2.6;
  return 0;
}

function bootstrap(): void {
  const loaded = loadGameSafe();
  const state = createRuntimeState(loaded.data, loaded.found);
  const bus = new EventBus();

  // Compute offline earnings if returning to an existing save after >= 30s
  if (loaded.found && loaded.data.savedAt > 0) {
    const awaySec = Math.max(0, (Date.now() - loaded.data.savedAt) / 1000);
    const offlineEarned = computeOfflineEarnings(state, awaySec);
    if (offlineEarned > 0) {
      state.offlineAwaySec = awaySec;
      state.offlineEarnedPending = offlineEarned;
    }
  }

  soundEngine.configure(
    state.settings.soundEnabled,
    state.settings.soundVolume,
    state.settings.ambientVolume,
    state.settings.hapticsEnabled
  );

  const syncOrientation = (forceResize = false) => {
    const prevLocked = document.body.classList.contains('lock-portrait');
    const nextLocked = state.settings.orientationMode === 'portrait';
    document.body.classList.toggle('lock-portrait', nextLocked);
    if (forceResize || prevLocked !== nextLocked) {
      window.dispatchEvent(new Event('resize'));
    }
  };
  document.body.classList.toggle('lock-portrait', state.settings.orientationMode === 'portrait');

  let lastWarning = -Infinity;
  const performSave = (): boolean => {
    const ok = saveGameAtomic(extractSaveData(state));
    if (!ok && performance.now() - lastWarning > 4000) {
      lastWarning = performance.now();
      bus.emit('toast', {text:'Kayıt yapılamadı. Depolama alanını kontrol et ve kayıt kodunu yedekle.', tone:'warn'});
    }
    return ok;
  };
  bus.on('game:checkpoint', () => { if (state.started) performSave(); });

  // Debit and cargo must survive as one checkpoint, even before the first scene frame.
  const purchase = (cost:number, enqueue:()=>boolean) => {
    const before = { cash:state.cash, expenses:state.dailyTracker.expenseTotal,
      deliveries:{...state.deliveries}, tankerActive:state.tankerActive, tankerStage:state.tankerStage,
      tankerFuelTarget:state.tankerFuelTarget, supplyTruckActive:state.supplyTruckActive };
    if (!enqueue()) return false;
    spendCash(state,cost);
    if (performSave()) return true;
    const {expenses,...snapshot}=before;
    Object.assign(state,snapshot);
    state.dailyTracker.expenseTotal=expenses;
    return false;
  };

  const dispatchTanker = (target: FuelType | 'all', auto: boolean) => {
    if (state.tankerActive) return;
    const quote = getTankerRefillQuote(state, target);
    const fuelLabel = target === 'all' ? 'Tüm depolar' : FUEL_TYPES[target].label;

    if (quote.affordableLiters <= 0) {
      if (!auto) {
        soundEngine.playError();
        bus.emit('toast', {
          text:
            quote.missingLiters < 15
              ? target === 'all'
                ? 'Tüm yakıt depoları zaten dolu.'
                : `${fuelLabel} deposu zaten dolu.`
              : 'Tanker çağırmak için yeterli bakiye yok.',
          tone: 'warn',
        });
      }
      return;
    }

    if (!purchase(quote.actualCost, () => queueTanker(state,target,quote.deliveries,quote.actualCost))) return;
    bus.emit('tanker:dispatch', {
      target,
      deliveries: quote.deliveries,
      liters: quote.affordableLiters,
      cost: quote.actualCost,
      auto,
    });

    const toastText = quote.isEmergencyFree
      ? target === 'all'
        ? `Acil tüm depolar tankeri yola çıktı (+${quote.affordableLiters} L)`
        : `Acil ${fuelLabel} tankeri yola çıktı (+${quote.affordableLiters} L)`
      : auto
        ? target === 'all'
          ? `Otomatik tanker tüm depolar için sevk edildi (+${quote.affordableLiters} L)`
          : `Otomatik ${fuelLabel} tankeri sevk edildi (+${quote.affordableLiters} L)`
        : target === 'all'
          ? `Tüm depolar için tanker yola çıktı (+${quote.affordableLiters} L)`
          : `${fuelLabel} tankeri sevk edildi (+${quote.affordableLiters} L)`;

    if (!state.settings.ftueCompleted && state.settings.ftueStep === 1) {
      state.settings.ftueStep = 2;
      bus.emit('ftue:advance', { step: 2, completed: false });
    }

    bus.emit('toast', { text: toastText, tone: 'info' });
    bus.emit('state:changed');
  };

  const dispatchSupplyTruck = (target: SupplyId | 'all', auto: boolean) => {
    if (state.supplyTruckActive) return;
    const quote = getSupplyOrderQuote(state, target);
    const label = target === 'all' ? 'Tüm dükkanlar' : SUPPLY_DEFS[target].facilityLabel;

    if (quote.missing <= 0.01) {
      if (!auto) {
        soundEngine.playError();
        bus.emit('toast', {
          text: target === 'all' ? 'Tüm dükkan stokları zaten dolu.' : `${label} stoğu zaten dolu.`,
          tone: 'warn',
        });
      }
      return;
    }

    if (!isGodMode(state) && state.cash < quote.cost) {
      if (!auto) {
        soundEngine.playError();
        bus.emit('toast', {
          text: `Tedarik siparişi için ${formatTL(quote.cost)} gerekiyor.`,
          tone: 'warn',
        });
      }
      return;
    }

    if (auto && !isGodMode(state) && state.cash-quote.cost < (state.cashReserve ?? 0)) return;
    const speedFactor=SHIPPING[state.routes.shipping].speed;
    if (!purchase(quote.cost, () => queueSupply(state,target,quote.deliveries,quote.cost,speedFactor))) return;
    bus.emit('supply:dispatch', {
      speedFactor,
      target,
      deliveries: quote.deliveries,
      cost: quote.cost,
      auto,
    });

    bus.emit('toast', {
      text: auto
        ? `Depo görevlisi otomatik tedarik sevk etti: ${label} (${formatTL(quote.cost)})`
        : `Tedarik kamyoneti yola çıktı: ${label} (${formatTL(quote.cost)})`,
      tone: 'info',
    });
    bus.emit('state:changed');
  };

  const ui = new UIManager(state, bus, {
    onManualSave: performSave,
    onDispatchTanker: dispatchTanker,
    onDispatchSupply: dispatchSupplyTruck,
    onStartGame: (stationName: string) => {
      state.stationName = stationName;
      state.started = true;
      state.hasExistingSave = true;
      if (state.offlineEarnedPending > 0) {
        const bonus = state.offlineEarnedPending;
        state.offlineEarnedPending = 0;
        addCash(state, bonus);
        bus.emit('toast', { text: `Hoş geldin! Çevrimdışı kazanç +${formatTL(bonus)} kasaya eklendi.`, tone: 'gold' });
      }
      bus.emit('station:nameChanged', stationName);
      bus.emit('game:started');
      performSave();
    },
    onImportSave: (data, migratedFromV1) => {
      if (!saveGameAtomic(data)) {
        bus.emit('toast', {text:'Kayıt yüklenemedi. Mevcut oyunun korundu.',tone:'warn'});
        return;
      }
      Object.assign(state, createRuntimeState(data, true));
      state.started = true;
      syncOrientation(true);
      soundEngine.configure(
        state.settings.soundEnabled,
        state.settings.soundVolume,
        state.settings.ambientVolume,
        state.settings.hapticsEnabled
      );
      bus.emit('station:nameChanged', state.stationName);
      bus.emit('policy:changed', state.pricingPolicy);
      bus.emit('game:reset');
      bus.emit('toast', {
        text: migratedFromV1
          ? 'Eski v1 kayıt kodu 3 depolu yeni sürüme aktarılarak yüklendi!'
          : 'Kayıt kodu başarıyla yüklendi!',
        tone: 'success',
      });
    },
    onHardReset: () => {
      const preservedSettings = { ...state.settings };
      clearSavedGame();
      const fresh = createInitialSaveData('Yıldız Petrol');
      fresh.settings = {
        ...fresh.settings,
        ...preservedSettings,
        ftueStep: 0,
        ftueCompleted: false,
      };
      Object.assign(state, createRuntimeState(fresh, false));
      performSave();
      syncOrientation(true);
      soundEngine.configure(
        state.settings.soundEnabled,
        state.settings.soundVolume,
        state.settings.ambientVolume,
        state.settings.hapticsEnabled
      );
      bus.emit('game:reset');
      bus.emit('settings:changed');
      bus.emit('toast', { text: 'Kayıt sıfırlandı. Yeni bir başlangıç hazır!', tone: 'info' });
    },
  });

  bus.on('overdrive:started', () => {
    bus.emit('toast', {
      text: 'Altın Akış aktif! 10 sn boyunca 2x dolum ve +%35 gelir!',
      tone: 'gold',
    });
  });

  bus.on('station:expanded', (tier) => {
    performSave();
    bus.emit('toast', {
      text: `İstasyon sahası Seviye ${tier} seviyesine büyütüldü! Daha ferah yerleşim ve yüksek trafik aktif.`,
      tone: 'gold',
    });
  });

  bus.on('upgrade:bought', (ev) => {
    if (ev.category === 'investment') {
      performSave();
    }
  });

  bus.on('security:theftCaught', ({ amount, autoCaught }) => {
    bus.emit('toast', {
      text: autoCaught
        ? `Güvenlik kaçak aracı yakaladı! +${formatTL(amount)}`
        : `Kaçak araç yakalandı! +${formatTL(amount)}`,
      tone: 'success',
    });
  });

  bus.on('catalog:unlocked', ({ name, reward }) => {
    bus.emit('toast', {
      text: `Yeni araç keşfedildi: ${name} (+${formatTL(reward)})!`,
      tone: 'gold',
    });
  });

  bus.on('eastWing:unlocked', () => {
    performSave();
    bus.emit('toast', {
      text: 'Konaklama & Yaşam Plazası açıldı! Mini Otel, Drive-Thru Lokanta ve VIP Helikopter Pisti artık hazır.',
      tone: 'gold',
    });
  });

  bus.on('hospitality:bought', () => {
    performSave();
  });

  if (loaded.recoveredFromBackup) {
    ui.showToast('Kayıt yedeğinden başarıyla kurtarıldı.', 'warn');
  } else if (loaded.refusedNewerVersion) {
    ui.showToast('Daha yeni bir sürüm kaydı algılandı; yeni istasyon açıldı.', 'warn');
  }
  if (loaded.migratedFromV1) {
    ui.showToast('Eski v1 kaydınız 3 depolu (Benzin, Dizel, LPG) yeni sürüme aktarıldı!', 'success');
  } else if (loaded.migratedFromLegacy) {
    ui.showToast('Kayıt v5.0 sürümüne (Yatırımlar, Geniş Personel Ekibi ve Yenilenen İstasyon) sorunsuz aktarıldı!', 'success');
  }

  const { game, scene } = createStationGame('game-container', state, bus);

  // Main lightweight simulation ticker (10 Hz economy tick, 1 Hz chart sample, 5s atomic autosave)
  let lastTickMs = performance.now();
  let sampleAccumSec = 0;
  let hudAccumSec = 0;
  let autosaveAccumSec = 0;

  window.setInterval(() => {
    const now = performance.now();
    const dt = Math.min(0.5, (now - lastTickMs) / 1000);
    lastTickMs = now;

    if (document.hidden) return;

    if (!state.started) return;
    const events = stepEconomy(state, dt);
    const routeMessage = advanceRoute(state, Math.min(0.25,dt)*state.settings.gameSpeed);
    if (routeMessage) {
      performSave();
      bus.emit('toast', {text:routeMessage,tone:'info'});
      bus.emit('state:changed');
    }
    const nightFactor = computeNightFactor(state.dayTimeHours);
    soundEngine.updateAmbience(nightFactor, state.activeWeather === 'rain' && !(getCurrentSeason(state).snow && state.settings.weatherMode==='auto'), state.started);

    if (events.marketChanged.length > 0) {
      const cheapFuels = events.marketChanged.filter((ft) => state.marketTiers[ft] === 'cheap');
      if (cheapFuels.length > 0) {
        const names = cheapFuels.map((ft) => FUEL_TYPES[ft].label).join(', ');
        bus.emit('toast', {
          text: `${names} Borsası düştü (Ucuz)! Tanker için harika fırsat.`,
          tone: 'success',
        });
      }
    }

    if (events.eventStarted) {
      const def = DYNAMIC_EVENTS[events.eventStarted];
      soundEngine.playEventStart();
      bus.emit('toast', { text: `${def.title}: ${def.subtitle}`, tone: 'gold' });
    }

    if (events.decisionSpawned) {
      bus.emit('toast', { text: 'Yeni yönetici kararı bekliyor!', tone: 'gold' });
    }

    if (events.decisionExpired) {
      bus.emit('toast', { text: 'Yönetici kararının süresi doldu.', tone: 'info' });
    }

    if (events.contractExpired) {
      bus.emit('toast', { text: 'Filo kontratının süresi doldu.', tone: 'warn' });
    }

    if (events.priceWarStarted) {
      soundEngine.playError();
      bus.emit('competitor:priceWar', {
        active: true,
        remainingSec: state.competitor.priceWarRemainingSec,
      });
      bus.emit('toast', {
        text: 'Rakip Petrol fiyat savaşı başlattı! İndirim veya kampanya ile karşılık ver.',
        tone: 'warn',
      });
    }

    if (events.priceWarEnded) {
      bus.emit('competitor:priceWar', { active: false, remainingSec: 0 });
      bus.emit('toast', {
        text: 'Fiyat savaşı sona erdi, piyasa dengeleniyor.',
        tone: 'info',
      });
    }

    if (events.campaignEnded) {
      bus.emit('toast', {
        text: 'Aktif reklam/indirim kampanyası tamamlandı.',
        tone: 'info',
      });
    }

    if (events.staffBreakEnded) {
      bus.emit('toast', {
        text: 'Personel molası bitti, ekip dinç şekilde iş başında!',
        tone: 'success',
      });
    }

    if (events.seasonChanged) {
      const seasonLabel = SEASON_DEFS[events.seasonChanged].label;
      bus.emit('season:changed', { season: events.seasonChanged, label: seasonLabel });
      bus.emit('toast', {
        text: `Mevsim değişti: ${seasonLabel}!`,
        tone: 'info',
      });
    }

    if (events.shouldAutoDispatchTanker) {
      dispatchTanker(events.autoTankerTarget, true);
    }

    if (events.autoSupplyOrder) {
      dispatchSupplyTruck(events.autoSupplyOrder, true);
    }

    if (events.motelDawnCheckout && events.motelDawnCheckout.guests > 0) {
      bus.emit('motel:dawnCheckout', events.motelDawnCheckout);
      bus.emit('toast', {
        text: `Otel sabah çıkışı: ${events.motelDawnCheckout.guests} oda (+${formatTL(events.motelDawnCheckout.revenue)})!`,
        tone: 'gold',
      });
    }

    if (events.dailyReportGenerated) {
      bus.emit('day:zReport', events.dailyReportGenerated);
      performSave();
    }

    sampleAccumSec += dt;
    if (sampleAccumSec >= 1.0) {
      sampleAccumSec -= 1.0;
      if (state.started) {
        recordIncomeSecondSample(state);
      }
    }

    hudAccumSec += dt;
    if (hudAccumSec >= 0.25) {
      hudAccumSec = 0;
      bus.emit('hud:tick');
    }

    autosaveAccumSec += dt;
    if (autosaveAccumSec >= 5.0) {
      autosaveAccumSec = 0;
      if (state.started) {
        performSave();
      }
    }
  }, 100);

  // Mobile lifecycle handling: save, pause audio & sleep Phaser loop on backgrounding (mobile-game-dev)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (state.started) performSave();
      soundEngine.setBackgroundPaused(true);
      if (game.loop && game.loop.running) {
        game.loop.sleep();
      }
    } else {
      lastTickMs = performance.now();
      scene.resetAdaptiveQualityWarmup();
      if (game.loop && !game.loop.running) {
        game.loop.wake();
      }
      soundEngine.setBackgroundPaused(false);
    }
  });

  window.addEventListener('pagehide', () => {
    if (state.started) performSave();
  });

  // Expose read-only diagnostic hook for automated playtest verification in dev/test builds
  if (import.meta.env.DEV || new URLSearchParams(window.location.search).has('playtest')) {
    (window as unknown as Record<string, unknown>).__POT_DEBUG__ = {
      getState: () => state,
      getSceneSnapshot: () => scene.getDebugSnapshot(),
      isGameRunning: () => game.isRunning,
    };
  }
}

bootstrap();
