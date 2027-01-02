import {
  AD_BUDGET_TIERS,
  CAMPAIGN_DEFS,
  LOYALTY_TIERS,
  STAFF_TRAINING_BASE_COST,
  STAFF_TRAINING_MAX_LEVEL,
  isSpecialCustomer,
} from '../config';
import {
  formatTL,
} from '../format';
import type {
  ActiveCampaignState,
  CampaignId,
  RuntimeGameState,
  ShiftMode,
  StaffId,
  VehicleKind,
} from '../types';
import {
  isGodMode,
  spendCash,
  getBranchMultiplier,
  adjustStarRating,
  adjustMarketShare,
  addCash,
} from './core';

export interface SpecialCustomerRewardResult {
  isSpecial: boolean;
  bonusCash: number;
  starDelta: number;
  marketShareDelta: number;
  loyaltyMembersAdded: number;
  toast: string;
}

export function handleSpecialCustomerServed(
  state: RuntimeGameState,
  kind: VehicleKind,
  fastServed: boolean
): SpecialCustomerRewardResult {
  if (!isSpecialCustomer(kind)) {
    return {
      isSpecial: false,
      bonusCash: 0,
      starDelta: 0,
      marketShareDelta: 0,
      loyaltyMembersAdded: 0,
      toast: '',
    };
  }

  const branchMult = getBranchMultiplier(state);
  let bonusCash = 0;
  let starDelta = 0;
  let marketShareDelta = 0;
  let loyaltyMembersAdded = 0;
  let toast = '';

  switch (kind) {
    case 'taxi': {
      bonusCash = Math.round((fastServed ? 65 : 42) * branchMult);
      addCash(state, bonusCash);
      state.stats.specialServed += 1;
      marketShareDelta = 0.25;
      adjustMarketShare(state, marketShareDelta);
      if (state.loyalty.tier > 0) {
        loyaltyMembersAdded = 1;
        state.loyalty.members = Math.min(999_999, state.loyalty.members + loyaltyMembersAdded);
      }
      toast = `Ticari taksi sürekli müşteri bonusu: +${formatTL(bonusCash)}.`;
      break;
    }
    case 'courier': {
      bonusCash = Math.round((fastServed ? 95 : 50) * branchMult);
      addCash(state, bonusCash);
      state.stats.specialServed += 1;
      marketShareDelta = fastServed ? 0.4 : 0.15;
      adjustMarketShare(state, marketShareDelta);
      toast = fastServed
        ? `Hızlı kurye teslimat bonusu: +${formatTL(bonusCash)}.`
        : `Kurye aracı yakıt ikmali tamamlandı: +${formatTL(bonusCash)}.`;
      break;
    }
    case 'influencer': {
      starDelta = 0.22;
      marketShareDelta = 1.8;
      bonusCash = Math.round((fastServed ? 190 : 135) * branchMult);
      adjustStarRating(state, starDelta);
      adjustMarketShare(state, marketShareDelta);
      addCash(state, bonusCash);
      state.stats.specialServed += 1;
      state.stats.influencersServed += 1;
      if (state.loyalty.tier > 0) {
        loyaltyMembersAdded = 3;
        state.loyalty.members = Math.min(999_999, state.loyalty.members + loyaltyMembersAdded);
      }
      toast = `Fenomen istasyonunu paylaştı! +0,22 yıldız, +%1,8 pazar payı ve +${formatTL(bonusCash)}.`;
      break;
    }
    case 'ambulance': {
      state.stats.specialServed += 1;
      state.stats.emergencyServed += 1;
      if (fastServed) {
        starDelta = 0.2;
        marketShareDelta = 1.5;
        bonusCash = Math.round(160 * branchMult);
        adjustStarRating(state, starDelta);
        adjustMarketShare(state, marketShareDelta);
        addCash(state, bonusCash);
        toast = `Acil ambulansa öncelikli ikmal! +0,20 yıldız, +%1,5 pazar payı ve +${formatTL(bonusCash)}.`;
      } else {
        starDelta = 0.06;
        marketShareDelta = 0.4;
        bonusCash = Math.round(60 * branchMult);
        adjustStarRating(state, starDelta);
        adjustMarketShare(state, marketShareDelta);
        addCash(state, bonusCash);
        toast = `Ambulans ikmali tamamlandı (+${formatTL(bonusCash)}).`;
      }
      break;
    }
    case 'police': {
      state.stats.specialServed += 1;
      state.stats.emergencyServed += 1;
      if (fastServed) {
        starDelta = 0.15;
        marketShareDelta = 1.2;
        bonusCash = Math.round(135 * branchMult);
        adjustStarRating(state, starDelta);
        adjustMarketShare(state, marketShareDelta);
        addCash(state, bonusCash);
        toast = `Polis devriyesine hızlı hizmet! +0,15 yıldız, +%1,2 pazar payı ve +${formatTL(bonusCash)}.`;
      } else {
        starDelta = 0.05;
        marketShareDelta = 0.35;
        bonusCash = Math.round(50 * branchMult);
        adjustStarRating(state, starDelta);
        adjustMarketShare(state, marketShareDelta);
        addCash(state, bonusCash);
        toast = `Polis devriyesi ikmali tamamlandı (+${formatTL(bonusCash)}).`;
      }
      break;
    }
  }

  return {
    isSpecial: true,
    bonusCash,
    starDelta,
    marketShareDelta,
    loyaltyMembersAdded,
    toast,
  };
}

export function setAdBudgetLevel(state: RuntimeGameState, level: number): { ok: boolean; level: number } {
  if (!Number.isFinite(level)) {
    return { ok: false, level: state.competitor.adBudgetLevel };
  }
  const clamped = Math.max(0, Math.min(AD_BUDGET_TIERS.length - 1, Math.floor(level)));
  state.competitor.adBudgetLevel = clamped;
  return { ok: true, level: clamped };
}

export function launchCampaign(
  state: RuntimeGameState,
  id: CampaignId
): { ok: boolean; cost: number; campaign: ActiveCampaignState | null; reason?: string } {
  const def = CAMPAIGN_DEFS[id];
  if (!def) {
    return { ok: false, cost: 0, campaign: null, reason: 'Geçersiz kampanya.' };
  }
  if (state.competitor.activeCampaign !== null) {
    return { ok: false, cost: def.cost, campaign: null, reason: 'Zaten aktif bir kampanya sürüyor.' };
  }
  if (!isGodMode(state) && state.cash < def.cost) {
    return { ok: false, cost: def.cost, campaign: null, reason: 'Kampanya başlatmak için yeterli bakiye yok.' };
  }

  spendCash(state, def.cost, 'ad');
  const campaign: ActiveCampaignState = {
    id: def.id,
    title: def.title,
    remainingSec: def.durationSec,
    durationSec: def.durationSec,
    discountMult: def.discountMult,
    trafficMult: def.trafficMult,
    shareGainPerMin: def.shareGainPerMin,
  };
  state.competitor.activeCampaign = campaign;

  if (id === 'price_war_counter' && state.competitor.priceWarActive) {
    state.competitor.priceWarRemainingSec = Math.max(5, Math.round(state.competitor.priceWarRemainingSec * 0.5));
  }

  return { ok: true, cost: def.cost, campaign };
}

export function upgradeLoyaltyTier(
  state: RuntimeGameState
): { ok: boolean; tier: number; cost: number; label: string } {
  const current = Math.max(0, Math.min(LOYALTY_TIERS.length - 1, Math.floor(state.loyalty.tier)));
  const next = current + 1;
  if (next >= LOYALTY_TIERS.length) {
    return { ok: false, tier: current, cost: 0, label: LOYALTY_TIERS[current].label };
  }
  const nextDef = LOYALTY_TIERS[next];
  if (!isGodMode(state) && state.cash < nextDef.upgradeCost) {
    return { ok: false, tier: current, cost: nextDef.upgradeCost, label: nextDef.label };
  }
  spendCash(state, nextDef.upgradeCost);
  state.loyalty.tier = next;
  if (state.loyalty.members < 5) {
    state.loyalty.members = 5;
  }
  return { ok: true, tier: next, cost: nextDef.upgradeCost, label: nextDef.label };
}

export function recordLoyaltyVisit(
  state: RuntimeGameState,
  liters: number,
  rng = Math.random
): { memberAdded: boolean; pointsAdded: number } {
  if (state.loyalty.tier <= 0) {
    return { memberAdded: false, pointsAdded: 0 };
  }
  const safeLiters = Number.isFinite(liters) && liters > 0 ? liters : 0;
  const pointsAdded = Math.max(1, Math.round(safeLiters * (0.5 + state.loyalty.tier * 0.25)));
  state.loyalty.pointsIssued = Math.min(999_999_999, state.loyalty.pointsIssued + pointsAdded);

  const enrollChance = state.loyalty.members < 10 ? 0.65 : Math.min(0.75, 0.22 + state.loyalty.tier * 0.12);
  let memberAdded = false;
  if (rng() < enrollChance && state.loyalty.members < 999_999) {
    state.loyalty.members += 1;
    memberAdded = true;
  }

  return { memberAdded, pointsAdded };
}

export function setShiftMode(state: RuntimeGameState, mode: ShiftMode): { ok: boolean; mode: ShiftMode } {
  if (mode !== 'standard' && mode !== 'extended' && mode !== 'double') {
    return { ok: false, mode: state.staffOps.shiftMode };
  }
  state.staffOps.shiftMode = mode;
  return { ok: true, mode };
}

export function getStaffTrainingCost(id: StaffId, level: number): number {
  const base = STAFF_TRAINING_BASE_COST[id] ?? 450;
  return Math.round(base * Math.pow(1.9, Math.max(0, Math.floor(level))));
}

export function trainStaffRole(
  state: RuntimeGameState,
  id: StaffId
): { ok: boolean; cost: number; level: number } {
  if (!(id in state.staffOps.training)) {
    return { ok: false, cost: 0, level: 0 };
  }
  const current = state.staffOps.training[id];
  if (current >= STAFF_TRAINING_MAX_LEVEL) {
    return { ok: false, cost: 0, level: current };
  }
  const cost = getStaffTrainingCost(id, current);
  if (!isGodMode(state) && state.cash < cost) {
    return { ok: false, cost, level: current };
  }
  spendCash(state, cost, 'staffUpgrade');
  state.staffOps.training[id] = current + 1;
  return { ok: true, cost, level: state.staffOps.training[id] };
}

