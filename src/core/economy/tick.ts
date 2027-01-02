import {
  stepCenter,
  closeCenterDay,
} from "../serviceOrders";
import {
  policies,
} from "../stationPolicy";
import {
  AD_BUDGET_TIERS,
  DAILY_HISTORY_MAX_DAYS,
  DYNAMIC_EVENTS,
  FACILITY_ID_LIST,
  FACILITY_PRICE_POLICIES,
  FUEL_MARKET_TIERS,
  FUEL_TYPE_LIST,
  GAME_DAY_DURATION_SEC,
  SUPPLY_IDS,
  createInitialDailyTracker,
  createInitialLoanState,
  createInitialSupplyState,
  createInitialTruckParkState,
} from '../config';
import type {
  DailyZReport,
  DynamicEventId,
  FuelType,
  PricingPolicy,
  RuntimeGameState,
  SeasonId,
  SupplyId,
} from '../types';
import {
  getPassiveIncomeBreakdownPerSec,
  isGodMode,
  getV12RoleBonusMultiplier,
  recordExpenseBucket,
  getCurrentSeason,
  getBranchMultiplier,
  getMotelCapacity,
  settleMotelDawnCheckouts,
  shouldAutoOrderSupply,
  getStaffPayrollSummary,
  stepStaffRoster,
  getMaxFuelCapacity,
  getEffectiveStarRating,
  adjustMarketShare,
  getLoyaltyModifiers,
  getPassiveIncomePerSec,
  getUrgentTankTarget,
  getTankerRefillQuote,
  addCash,
} from './core';
import {
  rollNextFuelMarket,
  pickRandomDynamicEvent,
  maybeSpawnDecision,
} from './decisionsAndContracts';
import {
  tickCorporateFleetOutage,
  settleCorporateFleetDay,
} from './truckParkAndSla';

export function finalizeDailyZReport(state: RuntimeGameState): DailyZReport {
  if (!state.dailyTracker) {
    state.dailyTracker = createInitialDailyTracker();
  }
  const slaSettlement = settleCorporateFleetDay(state);
  const tp = state.truckPark ?? (state.truckPark = createInitialTruckParkState());
  const truckParkTrucks = Math.max(0, Math.floor(tp.todayTrucks ?? 0));
  const truckParkRevenue = Math.max(0, Math.round(tp.todayRevenue ?? 0));
  tp.todayTrucks = 0;
  tp.todayRevenue = 0;

  const t = state.dailyTracker;
  let topFacilityName = 'Akaryakıt Pompaları';
  let topFacilityRevenue = 0;
  for (const [name, rev] of Object.entries(t.facilityRevenue)) {
    if (Number.isFinite(rev) && rev > topFacilityRevenue) {
      topFacilityRevenue = rev;
      topFacilityName = name;
    }
  }
  const revenueTotal = Math.round(t.revenueTotal);
  const expenseTotal = Math.round(t.expenseTotal);
  const staffSalaryExpense = Math.round(t.staffSalaryExpense ?? 0);
  const shiftPremiumExpense = Math.round(t.shiftPremiumExpense ?? 0);
  const staffHireExpense = Math.round(t.staffHireExpense ?? 0);
  const staffUpgradeExpense = Math.round(t.staffUpgradeExpense ?? 0);
  const adExpense = Math.round(t.adExpense ?? 0);
  const loanExpense = Math.round(t.loanExpense ?? 0);
  const otherOperatingExpense = Math.max(
    0,
    Math.round(
      t.otherOperatingExpense ??
        expenseTotal -
          staffSalaryExpense -
          shiftPremiumExpense -
          staffHireExpense -
          staffUpgradeExpense -
          adExpense -
          loanExpense
    )
  );
  const report: DailyZReport = {
    dayNumber: Math.max(1, Math.floor(state.dayCount ?? 1)),
    carsServed: t.carsServed,
    evCharged: t.evCharged,
    litersSold: Math.round(t.litersSold),
    motelCheckouts: t.motelCheckouts,
    topFacilityName,
    topFacilityRevenue: Math.round(topFacilityRevenue),
    highestTip: Math.round(t.highestTip),
    revenueTotal,
    expenseTotal,
    netProfit: revenueTotal - expenseTotal,
    newVehiclesUnlocked: t.newVehiclesUnlocked,
    fuelRevenue: Math.round(t.fuelRevenue ?? 0),
    marketRevenue: Math.round(t.marketRevenue ?? 0),
    cafeRevenue: Math.round(t.cafeRevenue ?? 0),
    vehicleServiceRevenue: Math.round(t.vehicleServiceRevenue ?? 0),
    otherRevenue: Math.round(t.otherRevenue ?? 0),
    staffSalaryExpense,
    shiftPremiumExpense,
    staffHireExpense,
    staffUpgradeExpense,
    adExpense,
    loanExpense,
    otherOperatingExpense,
    ...(truckParkTrucks > 0 || truckParkRevenue > 0
      ? { truckParkTrucks, truckParkRevenue }
      : {}),
    ...(slaSettlement ? { corporateSla: slaSettlement } : {}),
  };
  state.lastDailyReport = report;
  if (!Array.isArray(state.dailyHistory)) {
    state.dailyHistory = [];
  }
  state.dailyHistory.push(report);
  while (state.dailyHistory.length > DAILY_HISTORY_MAX_DAYS) {
    state.dailyHistory.shift();
  }
  state.dailyTracker = createInitialDailyTracker();
  return report;
}


export interface TickEvents {
  marketChanged: FuelType[];
  weatherChanged: boolean;
  eventStarted: DynamicEventId | null;
  eventEnded: DynamicEventId | null;
  shouldAutoDispatchTanker: boolean;
  autoTankerTarget: FuelType | 'all';
  sampleRecorded: boolean;
  decisionSpawned: boolean;
  decisionExpired: boolean;
  contractExpired: boolean;
  priceWarStarted: boolean;
  priceWarEnded: boolean;
  campaignEnded: boolean;
  rivalPolicyChanged: boolean;
  staffBreakEnded: boolean;
  loanPaidOff: boolean;
  seasonChanged: SeasonId | null;
  dailyReportGenerated: DailyZReport | null;
  motelDawnCheckout: { guests: number; revenue: number } | null;
  autoSupplyOrder: SupplyId | 'all' | null;
  shiftSwapped: boolean;
}

export type EconomyTickResult = TickEvents;

function chargeStaffPayrollStep(state: RuntimeGameState, stepSimDt: number, god: boolean): void {
  if (!(stepSimDt > 0)) return;

  state.staffOps.fatigue = 0;
  state.staffOps.restingSec = 0;
  const payroll = getStaffPayrollSummary(state);
  if (!god && payroll.totalSalaryPerSec > 0 && state.cash > 0) {
    const baseDue = payroll.baseSalaryPerSec * stepSimDt;
    const premiumDue = payroll.shiftPremiumPerSec * stepSimDt;
    const totalDue = baseDue + premiumDue;
    if (totalDue > 0) {
      const paidTotal = Math.min(state.cash, totalDue);
      state.cash = Math.max(0, state.cash - paidTotal);
      if (paidTotal >= totalDue) {
        if (baseDue > 0) recordExpenseBucket(state, baseDue, 'staffSalary');
        if (premiumDue > 0) recordExpenseBucket(state, premiumDue, 'shiftPremium');
      } else {
        const ratio = paidTotal / totalDue;
        const paidBase = baseDue * ratio;
        const paidPrem = paidTotal - paidBase;
        if (paidBase > 0) recordExpenseBucket(state, paidBase, 'staffSalary');
        if (paidPrem > 0) recordExpenseBucket(state, paidPrem, 'shiftPremium');
      }
    }
  }
}

export function stepEconomy(state: RuntimeGameState, dtSec: number, rng = Math.random): TickEvents {
  const out: TickEvents = {
    marketChanged: [],
    weatherChanged: false,
    eventStarted: null,
    eventEnded: null,
    shouldAutoDispatchTanker: false,
    autoTankerTarget: 'all',
    sampleRecorded: false,
    decisionSpawned: false,
    decisionExpired: false,
    contractExpired: false,
    priceWarStarted: false,
    priceWarEnded: false,
    campaignEnded: false,
    rivalPolicyChanged: false,
    staffBreakEnded: false,
    loanPaidOff: false,
    seasonChanged: null,
    dailyReportGenerated: null,
    motelDawnCheckout: null,
    autoSupplyOrder: null,
    shiftSwapped: false,
  };

  const simDt = Math.min(0.25, Math.max(0, dtSec)) * state.settings.gameSpeed;
  const god = isGodMode(state);
  const prevDayTimeHours = state.dayTimeHours;
  let didWrapDay = false;

  // Before gameplay starts (welcome screen / paused), honor explicit visual locks only;
  // never advance dayCount, season, weather timers, or economic state.
  if (!state.started) {
    if (state.settings.timeLock === 'day') {
      state.dayTimeHours = 13.0;
    } else if (state.settings.timeLock === 'night') {
      state.dayTimeHours = 22.5;
    }
    if (state.settings.weatherMode === 'sunny' && state.activeWeather !== 'sunny') {
      state.activeWeather = 'sunny';
      out.weatherChanged = true;
    } else if (state.settings.weatherMode === 'rain' && state.activeWeather !== 'rain') {
      state.activeWeather = 'rain';
      out.weatherChanged = true;
    }
    return out;
  }

  // Time of day & season progression (1 full 24h day = GAME_DAY_DURATION_SEC sim seconds)
  const hoursPerSimSec = 24 / GAME_DAY_DURATION_SEC;
  const BOUNDARY_EPS = 1e-9;
  let dtBeforeMidnight = simDt;
  let dtAfterMidnight = 0;
  if (state.settings.timeLock === 'day') {
    state.dayTimeHours = 13.0;
  } else if (state.settings.timeLock === 'night') {
    state.dayTimeHours = 22.5;
  } else {
    const prevSeason = getCurrentSeason(state).id;
    const nextHours = state.dayTimeHours + simDt * hoursPerSimSec;
    if (nextHours >= 24 - BOUNDARY_EPS) {
      const secToMidnight = Math.max(0, (24 - prevDayTimeHours) / hoursPerSimSec);
      dtBeforeMidnight = Math.min(simDt, secToMidnight);
      dtAfterMidnight = simDt - dtBeforeMidnight;
      if (dtAfterMidnight <= BOUNDARY_EPS) {
        dtAfterMidnight = 0;
      }
      const dayAdvance = Math.max(1, Math.floor((nextHours + BOUNDARY_EPS) / 24));
      state.dayCount = Math.max(0, Math.floor(state.dayCount ?? 0)) + dayAdvance;
      state.dayTimeHours = dtAfterMidnight > 0 ? nextHours % 24 : 0;
      didWrapDay = true;
      const nextSeason = getCurrentSeason(state).id;
      if (nextSeason !== prevSeason) {
        out.seasonChanged = nextSeason;
      }
    } else {
      state.dayTimeHours = nextHours;
    }
  }

  // Weather progression
  if (state.settings.weatherMode === 'sunny') {
    if (state.activeWeather !== 'sunny') {
      state.activeWeather = 'sunny';
      out.weatherChanged = true;
    }
  } else if (state.settings.weatherMode === 'rain') {
    if (state.activeWeather !== 'rain') {
      state.activeWeather = 'rain';
      out.weatherChanged = true;
    }
  } else {
    state.weatherTimerSec -= simDt;
    if (state.weatherTimerSec <= 0) {
      const nextWeather = state.activeWeather === 'sunny' ? (rng() < 0.4 ? 'rain' : 'sunny') : 'sunny';
      state.weatherTimerSec = nextWeather === 'rain' ? 35 + rng() * 25 : 65 + rng() * 45;
      if (nextWeather !== state.activeWeather) {
        state.activeWeather = nextWeather;
        out.weatherChanged = true;
      }
    }
  }

  state.stats.playTimeSec += dtSec;

  // Staff payroll & shift premium split cleanly across midnight before/after closing the Z-Report
  if (didWrapDay) {
    if (dtBeforeMidnight > 0) {
      chargeStaffPayrollStep(state, dtBeforeMidnight, god);
      stepCenter(state, dtBeforeMidnight);
      tickCorporateFleetOutage(state, dtBeforeMidnight);
    }
    closeCenterDay(state);
    out.dailyReportGenerated = finalizeDailyZReport(state);
    if (dtAfterMidnight > 0) {
      chargeStaffPayrollStep(state, dtAfterMidnight, god);
      stepCenter(state, dtAfterMidnight);
      tickCorporateFleetOutage(state, dtAfterMidnight);
    }
  } else if (simDt > 0) {
    chargeStaffPayrollStep(state, simDt, god);
    stepCenter(state, simDt);
    tickCorporateFleetOutage(state, simDt);
  }

  // God Mode keeps all 3 fuel tanks topped off and all 3 shop supply stocks at 100%
  if (god) {
    const cap = getMaxFuelCapacity(state);
    for (const ft of FUEL_TYPE_LIST) {
      state.fuels[ft] = cap;
    }
    if (!state.supplies) {
      state.supplies = createInitialSupplyState();
    }
    for (const sid of SUPPLY_IDS) {
      state.supplies[sid] = 100;
    }
  }

  // Motel dawn checkout once per morning when crossing 06:30
  const currentDay = Math.max(0, Math.floor(state.dayCount ?? 0));
  const crossedDawn =
    state.settings.timeLock === 'auto' &&
    state.dayTimeHours >= 6.5 &&
    (prevDayTimeHours < 6.5 || didWrapDay) &&
    (state.lastDawnCheckoutDay ?? -1) < currentDay;
  if (crossedDawn) {
    state.lastDawnCheckoutDay = currentDay;
    if ((state.motelGuestsCheckedIn ?? 0) > 0 && getMotelCapacity(state) > 0) {
      out.motelDawnCheckout = settleMotelDawnCheckouts(state);
    }
  }

  // Buff & overdrive timers
  if (state.contractBuffSec > 0) {
    state.contractBuffSec = Math.max(0, state.contractBuffSec - simDt);
  }
  if (state.overdriveTimerSec > 0) {
    state.overdriveTimerSec = Math.max(0, state.overdriveTimerSec - simDt);
  }

  // Passive income tick (categorized accurately without double-counting)
  const passive = getPassiveIncomeBreakdownPerSec(state);
  if (passive.total > 0 && simDt > 0) {
    if (passive.market > 0) addCash(state, passive.market * simDt, 'market');
    if (passive.cafe > 0) addCash(state, passive.cafe * simDt, 'cafe');
    if (passive.vehicleService > 0) addCash(state, passive.vehicleService * simDt, 'vehicleService');
    if (passive.other > 0) addCash(state, passive.other * simDt, 'other');
  }

  // Combo & overdrive charge decay
  if (state.comboTimerSec > 0) {
    state.comboTimerSec -= dtSec;
    if (state.comboTimerSec <= 0) {
      state.comboTimerSec = 0;
      state.comboCount = 0;
    }
  }
  if (state.comboTimerSec <= 0 && state.overdriveTimerSec <= 0 && state.overdriveCharge > 0) {
    state.overdriveCharge = Math.max(0, state.overdriveCharge - 10 * Math.max(0, dtSec));
  }

  // 3-fuel market oscillation & sparkline history
  state.marketTimerSec -= simDt;
  if (state.marketTimerSec <= 0) {
    const rotateCount = rng() < 0.55 ? 2 : 1;
    const pool: FuelType[] = [...FUEL_TYPE_LIST];
    for (let i = 0; i < rotateCount && pool.length > 0; i++) {
      const idx = Math.floor(rng() * pool.length);
      const [ft] = pool.splice(idx, 1);
      state.marketTiers[ft] = rollNextFuelMarket(state.marketTiers[ft], rng);
      out.marketChanged.push(ft);
    }

    for (const ft of FUEL_TYPE_LIST) {
      const baseMult = FUEL_MARKET_TIERS[state.marketTiers[ft]].costMult;
      const jitter = (rng() * 2 - 1) * 0.06;
      const sample = Math.round(Math.min(1.44, Math.max(0.62, baseMult + jitter)) * 1000) / 1000;
      const hist = state.marketHistory[ft];
      hist.push(sample);
      while (hist.length > 16) {
        hist.shift();
      }
    }

    state.marketTimerSec = 24 + rng() * 12;
  }

  // Dynamic events
  if (state.activeEvent) {
    state.activeEvent.remainingSec -= simDt;
    if (state.activeEvent.remainingSec <= 0) {
      out.eventEnded = state.activeEvent.id;
      state.activeEvent = null;
      state.nextEventCooldownSec = 48 + rng() * 32;
    }
  } else {
    state.nextEventCooldownSec -= simDt;
    if (state.nextEventCooldownSec <= 0) {
      const evId = pickRandomDynamicEvent(rng);
      const def = DYNAMIC_EVENTS[evId];
      state.activeEvent = {
        id: evId,
        remainingSec: def.durationSec,
        durationSec: def.durationSec,
      };
      out.eventStarted = evId;
    }
  }

  // Manager decisions
  if (state.pendingDecision) {
    state.pendingDecision.remainingSec -= simDt;
    if (state.pendingDecision.remainingSec <= 0) {
      state.pendingDecision = null;
      state.nextDecisionCooldownSec = 52 + rng() * 25;
      out.decisionExpired = true;
    }
  } else if (state.stats.carsServed >= 2) {
    state.nextDecisionCooldownSec -= simDt;
    if (state.nextDecisionCooldownSec <= 0) {
      const spawned = maybeSpawnDecision(state, rng);
      if (spawned) {
        out.decisionSpawned = true;
      }
    }
  }

  // Fleet contract timer
  if (state.activeContract) {
    state.activeContract.remainingSec -= simDt;
    if (state.activeContract.remainingSec <= 0) {
      state.activeContract = null;
      out.contractExpired = true;
    }
  }

  // Competitor station: ad budget, campaigns, rival policy, price war, and market share drift
  const adTier = AD_BUDGET_TIERS[Math.max(0, Math.min(AD_BUDGET_TIERS.length - 1, state.competitor.adBudgetLevel))];
  let adBoostActive = false;
  if (adTier.costPerSec > 0) {
    if (god) {
      adBoostActive = true;
    } else {
      const adCost = adTier.costPerSec * simDt;
      if (state.cash >= adCost) {
        state.cash = Math.max(0, state.cash - adCost);
        recordExpenseBucket(state, adCost, 'ad');
        adBoostActive = true;
      }
    }
  }

  let campaignShareGainPerMin = 0;
  let hasPriceWarCounter = false;
  if (state.competitor.activeCampaign) {
    campaignShareGainPerMin = state.competitor.activeCampaign.shareGainPerMin;
    hasPriceWarCounter = state.competitor.activeCampaign.id === 'price_war_counter';
    state.competitor.activeCampaign.remainingSec -= simDt;
    if (state.competitor.activeCampaign.remainingSec <= 0) {
      state.competitor.activeCampaign = null;
      out.campaignEnded = true;
    }
  }

  if (state.competitor.priceWarActive) {
    state.competitor.priceWarRemainingSec -= simDt;
    if (state.competitor.priceWarRemainingSec <= 0) {
      state.competitor.priceWarActive = false;
      state.competitor.priceWarRemainingSec = 0;
      out.priceWarEnded = true;
    }
  }

  state.competitor.rivalTimerSec -= simDt;
  if (state.competitor.rivalTimerSec <= 0) {
    const policies: PricingPolicy[] = ['economic', 'balanced', 'premium'];
    const nextPolicy = policies[Math.min(policies.length - 1, Math.floor(rng() * policies.length))];
    if (nextPolicy !== state.competitor.rivalPolicy) {
      state.competitor.rivalPolicy = nextPolicy;
      out.rivalPolicyChanged = true;
    }

    const canStartWar = !state.competitor.priceWarActive && state.stats.carsServed >= 3;
    const warChance = state.competitor.marketShare >= 54 ? 0.42 : 0.18;
    if (canStartWar && rng() < warChance) {
      state.competitor.priceWarActive = true;
      state.competitor.priceWarRemainingSec = 45;
      state.competitor.rivalPolicy = 'economic';
      out.priceWarStarted = true;
    }

    state.competitor.rivalTimerSec = 45 + rng() * 35;
  }

  const policyRank = (p: PricingPolicy): number => (p === 'economic' ? 0 : p === 'balanced' ? 1 : 2);
  const priceAdvantagePerMin = (policyRank(state.competitor.rivalPolicy) - policyRank(state.pricingPolicy)) * 2.2;
  let facilityPricingStarDrift = 0;
  for (const fid of FACILITY_ID_LIST) {
    if ((state.facilities[fid] ?? 0) >= 1) {
      const tier = state.facilityPricing?.[fid] ?? 'normal';
      const starMult = (FACILITY_PRICE_POLICIES[tier] ?? FACILITY_PRICE_POLICIES.normal).starMult;
      facilityPricingStarDrift += (starMult - 1) * 0.6;
    }
  }
  const starDriftPerMin = (getEffectiveStarRating(state) - 3.2) * 1.4 + facilityPricingStarDrift;
  const adSharePerMin = adBoostActive ? adTier.shareGainPerMin : 0;
  const loyaltyMods = getLoyaltyModifiers(state);
  const loyaltySharePerMin = loyaltyMods.tier * 0.55;

  let priceWarDragPerMin = 0;
  if (state.competitor.priceWarActive) {
    const baseDrag = 5.2 * (1 - loyaltyMods.priceWarShield);
    const policyFactor = state.pricingPolicy === 'economic' ? 0.45 : state.pricingPolicy === 'balanced' ? 0.85 : 1.15;
    const counterFactor = hasPriceWarCounter ? 0.2 : 1.0;
    priceWarDragPerMin = baseDrag * policyFactor * counterFactor;
  }

  const netSharePerMin =
    priceAdvantagePerMin +
    starDriftPerMin +
    adSharePerMin +
    campaignShareGainPerMin +
    loyaltySharePerMin -
    priceWarDragPerMin;
  adjustMarketShare(state, (netSharePerMin * simDt) / 60);

  // Named staff roster XP and day/night shift swap updates
  const rosterStep = stepStaffRoster(state, simDt);
  out.shiftSwapped = rosterStep.shiftSwapped;

  // Active investment loan smooth deduction
  if (!god && state.loan?.active && state.loan.remaining > 0) {
    const due = Math.min(state.loan.remaining, (state.loan.paymentPerMin / 60) * simDt);
    const pay = Math.min(state.cash, due);
    if (pay > 0) {
      state.cash = Math.max(0, state.cash - pay);
      state.loan.remaining = Math.max(0, state.loan.remaining - pay);
      recordExpenseBucket(state, pay, 'loan');
    }
    if (state.loan.remaining <= 0.5) {
      state.loan = createInitialLoanState();
      out.loanPaidOff = true;
    }
  }

  // Auto-tanker check across all 3 fuel tanks
  if (!policies.has(state) && state.upgrades.autoTanker > 0 && !state.tankerActive) {
    const maxCap = Math.max(1, getMaxFuelCapacity(state));
    const anyLow = FUEL_TYPE_LIST.some((ft) => state.fuels[ft] / maxCap < 0.28);
    if (anyLow) {
      const target = getUrgentTankTarget(state);
      const quote = getTankerRefillQuote(state, target);
      if (quote.affordableLiters > 0) {
        out.shouldAutoDispatchTanker = true;
        out.autoTankerTarget = target;
      }
    }
  }

  // Auto-supply check via warehouseClerk
  if (!policies.has(state)) out.autoSupplyOrder = shouldAutoOrderSupply(state);

  return out;
}

export function recordIncomeSecondSample(state: RuntimeGameState): void {
  const val = Math.round(state.recentRevenueBucket * 10) / 10;
  state.recentRevenueBucket = 0;
  state.stats.incomeHistory.push(val);
  if (state.stats.incomeHistory.length > 60) {
    state.stats.incomeHistory.shift();
  }
  const tail = state.stats.incomeHistory.slice(-5);
  const avg = tail.reduce((acc, n) => acc + n, 0) / Math.max(1, tail.length);
  const passive = getPassiveIncomePerSec(state);
  state.currentIncomePerSec = Math.max(passive, Math.round(avg * 10) / 10);
}

export function computeOfflineEarnings(state: RuntimeGameState, awaySec: number): number {
  if (awaySec < 30) return 0;
  const capped = Math.min(awaySec, 4 * 3600); // max 4 hours
  const passive = getPassiveIncomePerSec(state);
  const baseStationRate = Math.max(2, state.upgrades.pumps * 4 * getBranchMultiplier(state));
  const managerEff =
    0.35 + state.staff.manager * 0.12 * getV12RoleBonusMultiplier(state, 'manager');
  return Math.round((passive + baseStationRate) * capped * Math.min(0.95, managerEff));
}
