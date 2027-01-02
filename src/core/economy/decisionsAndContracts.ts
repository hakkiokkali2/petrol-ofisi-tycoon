import {
  CONTRACT_TEMPLATES,
  DECISION_POOL,
  DYNAMIC_EVENTS,
} from '../config';
import {
  formatTL,
} from '../format';
import type {
  DynamicEventId,
  FleetContractState,
  FuelMarketTier,
  ManagerDecisionState,
  RuntimeGameState,
} from '../types';
import {
  isGodMode,
  spendCash,
  getBranchMultiplier,
  getMaxFuelCapacity,
  adjustStarRating,
  addCash,
} from './core';

export function rollNextFuelMarket(current: FuelMarketTier, rng = Math.random): FuelMarketTier {
  const tiers: FuelMarketTier[] = ['cheap', 'normal', 'expensive'];
  const candidates = tiers.filter((t) => t !== current);
  // Slightly favor normal & cheap for fun buying windows
  const r = rng();
  if (current !== 'normal' && r < 0.45) return 'normal';
  return candidates[Math.floor(rng() * candidates.length)];
}

export function pickRandomDynamicEvent(rng = Math.random): DynamicEventId {
  const ids: DynamicEventId[] = [
    'holiday_traffic',
    'golden_hour',
    'vip_convoy',
    'tanker_discount',
    'classic_meetup',
    'biker_convoy',
  ];
  return ids[Math.floor(rng() * ids.length)];
}

const DECISION_BASE_CASH = {
  tourBusDecline: 120,
  spotFuelCost: 140,
  spotFuelPass: 90,
  inspectionCost: 90,
  inspectionSkip: 110,
  lpgHold: 180,
  evHost: 320,
  evStandard: 140,
  vipNormal: 150,
} as const;

function getScaledDecisionOptionSummary(
  decisionId: string,
  optionId: string,
  branchMult: number,
  fallback: string
): string {
  const tl = (base: number) => formatTL(Math.round(base * branchMult));
  switch (decisionId) {
    case 'tour_bus_deal':
      if (optionId === 'decline') return `+0.10★ prestij • kasaya +${tl(DECISION_BASE_CASH.tourBusDecline)}`;
      return fallback;
    case 'spot_fuel_offer':
      if (optionId === 'buy') return `${tl(DECISION_BASE_CASH.spotFuelCost)} öde • Dizel deposunu doldur`;
      if (optionId === 'pass') return `+${tl(DECISION_BASE_CASH.spotFuelPass)} danışmanlık komisyonu`;
      return fallback;
    case 'night_inspection':
      if (optionId === 'inspect') return `+0.30★ puan • ${tl(DECISION_BASE_CASH.inspectionCost)} bakım maliyeti`;
      if (optionId === 'skip') return `Ücretsiz • +${tl(DECISION_BASE_CASH.inspectionSkip)} tasarruf`;
      return fallback;
    case 'lpg_promo':
      if (optionId === 'hold') return `+${tl(DECISION_BASE_CASH.lpgHold)} nakit kâr`;
      return fallback;
    case 'ev_fleet_pilot':
      if (optionId === 'host') return `+0.25★ prestij • +${tl(DECISION_BASE_CASH.evHost)} sponsorluk`;
      if (optionId === 'standard') return `+${tl(DECISION_BASE_CASH.evStandard)} hızlı ödeme`;
      return fallback;
    case 'vip_detour':
      if (optionId === 'normal') return `+0.05★ puan • +${tl(DECISION_BASE_CASH.vipNormal)} bonus`;
      return fallback;
    default:
      return fallback;
  }
}

export function maybeSpawnDecision(state: RuntimeGameState, rng = Math.random): ManagerDecisionState | null {
  if (state.pendingDecision !== null) return null;
  if (DECISION_POOL.length === 0) return null;

  const tpl = DECISION_POOL[Math.min(DECISION_POOL.length - 1, Math.floor(rng() * DECISION_POOL.length))];
  const branchMult = getBranchMultiplier(state);
  const decision: ManagerDecisionState = {
    id: tpl.id,
    title: tpl.title,
    body: tpl.body,
    icon: tpl.icon,
    remainingSec: tpl.durationSec,
    durationSec: tpl.durationSec,
    options: [
      {
        id: tpl.options[0].id,
        label: tpl.options[0].label,
        effectSummary: getScaledDecisionOptionSummary(
          tpl.id,
          tpl.options[0].id,
          branchMult,
          tpl.options[0].effectSummary
        ),
      },
      {
        id: tpl.options[1].id,
        label: tpl.options[1].label,
        effectSummary: getScaledDecisionOptionSummary(
          tpl.id,
          tpl.options[1].id,
          branchMult,
          tpl.options[1].effectSummary
        ),
      },
    ],
  };

  state.pendingDecision = decision;
  return decision;
}

export function resolveDecision(
  state: RuntimeGameState,
  optionId: string,
  rng = Math.random
): { ok: boolean; toast: string; spawnBuses?: number; triggeredEvent?: DynamicEventId } {
  const decision = state.pendingDecision;
  if (!decision) {
    return { ok: false, toast: 'Bekleyen yönetici kararı yok.' };
  }

  const branchMult = getBranchMultiplier(state);
  const scaled = (base: number) => Math.round(base * branchMult);
  let toast = '';
  let spawnBuses: number | undefined;
  let triggeredEvent: DynamicEventId | undefined;

  switch (decision.id) {
    case 'tour_bus_deal': {
      if (optionId === 'accept') {
        spawnBuses = 3;
        toast = 'Tur anlaşması imzalandı! 3 tur otobüsü yolda.';
      } else if (optionId === 'decline') {
        const cash = scaled(DECISION_BASE_CASH.tourBusDecline);
        adjustStarRating(state, 0.1);
        addCash(state, cash);
        toast = `Standart tarife korundu: +0.10★ ve +${formatTL(cash)}.`;
      } else {
        return { ok: false, toast: 'Geçersiz karar seçeneği.' };
      }
      break;
    }
    case 'spot_fuel_offer': {
      if (optionId === 'buy') {
        const cost = scaled(DECISION_BASE_CASH.spotFuelCost);
        if (!isGodMode(state) && state.cash < cost) {
          return { ok: false, toast: 'Yetersiz bakiye! Teklifi geçerek komisyon alabilirsin.' };
        }
        const cap = getMaxFuelCapacity(state);
        const space = Math.max(0, cap - state.fuels.dizel);
        if (space < 1) {
          return { ok: false, toast: 'Dizel deposu zaten dolu! Teklifi geçebilirsin.' };
        }
        const added = Math.min(120, space);
        spendCash(state, cost);
        state.fuels.dizel = Math.min(cap, state.fuels.dizel + added);
        toast = `Spot Dizel alındı: +${Math.round(added)} L Dizel (-${formatTL(cost)}).`;
      } else if (optionId === 'pass') {
        const cash = scaled(DECISION_BASE_CASH.spotFuelPass);
        addCash(state, cash);
        toast = `Teklif geçildi: +${formatTL(cash)} danışmanlık komisyonu.`;
      } else {
        return { ok: false, toast: 'Geçersiz karar seçeneği.' };
      }
      break;
    }
    case 'night_inspection': {
      if (optionId === 'inspect') {
        const cost = scaled(DECISION_BASE_CASH.inspectionCost);
        if (!isGodMode(state) && state.cash < cost) {
          return { ok: false, toast: 'Yetersiz bakiye! Evrak onayını seçebilirsin.' };
        }
        spendCash(state, cost);
        adjustStarRating(state, 0.3);
        toast = `Kalite denetimi tam not aldı! +0.30★ (-${formatTL(cost)}).`;
      } else if (optionId === 'skip') {
        const cash = scaled(DECISION_BASE_CASH.inspectionSkip);
        addCash(state, cash);
        toast = `Evrak onayı tamamlandı: +${formatTL(cash)} tasarruf.`;
      } else {
        return { ok: false, toast: 'Geçersiz karar seçeneği.' };
      }
      break;
    }
    case 'lpg_promo': {
      if (optionId === 'promo') {
        const cap = getMaxFuelCapacity(state);
        const added = Math.min(100, Math.max(0, cap - state.fuels.lpg));
        state.fuels.lpg = Math.min(cap, state.fuels.lpg + added);
        adjustStarRating(state, 0.15);
        toast =
          added > 0
            ? `LPG kampanyası başladı! +${Math.round(added)} L LPG ve +0.15★.`
            : 'LPG kampanyası başladı! +0.15★ müşteri puanı.';
      } else if (optionId === 'hold') {
        const cash = scaled(DECISION_BASE_CASH.lpgHold);
        addCash(state, cash);
        toast = `Mevcut fiyatlar korundu: +${formatTL(cash)}.`;
      } else {
        return { ok: false, toast: 'Geçersiz karar seçeneği.' };
      }
      break;
    }
    case 'ev_fleet_pilot': {
      if (optionId === 'host') {
        const cash = scaled(DECISION_BASE_CASH.evHost);
        adjustStarRating(state, 0.25);
        addCash(state, cash);
        toast = `EV filo testi tamamlandı: +0.25★ ve +${formatTL(cash)} sponsorluk.`;
      } else if (optionId === 'standard') {
        const cash = scaled(DECISION_BASE_CASH.evStandard);
        addCash(state, cash);
        toast = `Kısa destek ödemesi alındı: +${formatTL(cash)}.`;
      } else {
        return { ok: false, toast: 'Geçersiz karar seçeneği.' };
      }
      break;
    }
    case 'vip_detour': {
      if (optionId === 'priority') {
        adjustStarRating(state, 0.2);
        const evDef = DYNAMIC_EVENTS.golden_hour;
        state.activeEvent = {
          id: 'golden_hour',
          remainingSec: evDef.durationSec,
          durationSec: evDef.durationSec,
        };
        triggeredEvent = 'golden_hour';
        toast = 'VIP konvoy ağırlandı! Altın Saat başladı (+0.20★).';
      } else if (optionId === 'normal') {
        const cash = scaled(DECISION_BASE_CASH.vipNormal);
        adjustStarRating(state, 0.05);
        addCash(state, cash);
        toast = `Sıra korundu: +0.05★ ve +${formatTL(cash)} bonus.`;
      } else {
        return { ok: false, toast: 'Geçersiz karar seçeneği.' };
      }
      break;
    }
    default:
      return { ok: false, toast: 'Bilinmeyen yönetici kararı.' };
  }

  state.stats.decisionsMade += 1;
  state.pendingDecision = null;
  state.nextDecisionCooldownSec = 55 + rng() * 25;

  return { ok: true, toast, spawnBuses, triggeredEvent };
}

export function getAvailableContracts(state: RuntimeGameState): FleetContractState[] {
  const mult = getBranchMultiplier(state);
  const hasSpecialFacility =
    state.facilities.carWash >= 1 || state.facilities.tireService >= 1 || state.facilities.evCharger >= 1;

  const picked = hasSpecialFacility
    ? [
        CONTRACT_TEMPLATES[state.stats.contractsCompleted % CONTRACT_TEMPLATES.length],
        CONTRACT_TEMPLATES[(state.stats.contractsCompleted + 1) % CONTRACT_TEMPLATES.length],
        CONTRACT_TEMPLATES.find((t) => t.id === 'service_pro')!,
      ]
    : [CONTRACT_TEMPLATES[0], CONTRACT_TEMPLATES[1], CONTRACT_TEMPLATES[2]];

  const unique = picked.filter((tpl, idx, arr) => arr.findIndex((x) => x.id === tpl.id) === idx);
  if (unique.length < 3) {
    const extra = CONTRACT_TEMPLATES.find((t) => !unique.some((u) => u.id === t.id));
    if (extra) unique.push(extra);
  }

  return unique.map((tpl) => ({
    id: tpl.id,
    title: tpl.title,
    metric: tpl.metric,
    target: tpl.target,
    progress: 0,
    remainingSec: tpl.durationSec,
    durationSec: tpl.durationSec,
    rewardCash: Math.round(tpl.rewardBase * mult),
    buffDurationSec: tpl.buffDurationSec,
  }));
}

export function acceptContract(
  state: RuntimeGameState,
  templateId: string
): { ok: boolean; contract: FleetContractState | null } {
  if (state.activeContract !== null) {
    return { ok: false, contract: null };
  }
  const tpl = CONTRACT_TEMPLATES.find((c) => c.id === templateId);
  if (!tpl) {
    return { ok: false, contract: null };
  }
  const contract: FleetContractState = {
    id: tpl.id,
    title: tpl.title,
    metric: tpl.metric,
    target: tpl.target,
    progress: 0,
    remainingSec: tpl.durationSec,
    durationSec: tpl.durationSec,
    rewardCash: Math.round(tpl.rewardBase * getBranchMultiplier(state)),
    buffDurationSec: tpl.buffDurationSec,
  };
  state.activeContract = contract;
  return { ok: true, contract };
}

export function recordContractProgress(
  state: RuntimeGameState,
  metric: 'cars' | 'liters' | 'special',
  delta: number
): { completed: boolean; reward: number; title: string } {
  const c = state.activeContract;
  if (!c || c.metric !== metric || !Number.isFinite(delta) || delta <= 0) {
    return { completed: false, reward: 0, title: '' };
  }
  const nextProgress = Math.round((c.progress + delta) * 100) / 100;
  c.progress = Math.min(c.target, nextProgress);
  if (c.progress >= c.target) {
    const reward = c.rewardCash;
    const title = c.title;
    addCash(state, reward);
    state.contractBuffSec = Math.max(state.contractBuffSec, c.buffDurationSec);
    state.stats.contractsCompleted += 1;
    state.activeContract = null;
    return { completed: true, reward, title };
  }
  return { completed: false, reward: 0, title: '' };
}

// ============================================================================
// Truck Park & Long-Haul Logistics Chain
// ============================================================================

