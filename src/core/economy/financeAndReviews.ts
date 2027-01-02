import {
  AD_BUDGET_TIERS,
  LOAN_OFFERS,
  LOYALTY_TIERS,
  OFFICE_MAX_LEVEL,
  SHIFT_MODES,
  createInitialLoanState,
  getParkingCapacity,
} from '../config';
import {
  formatDuration,
  formatLiters,
  formatTL,
} from '../format';
import type {
  CustomerReviewItem,
  FinanceSummary,
  LoanOfferDef,
  RuntimeGameState,
} from '../types';
import {
  PASSIVE_SHARE,
  isGodMode,
  getV12RoleBonusMultiplier,
  spendCash,
  getCurrentSeason,
  getStationExpansionDef,
  isHeavyTruckBayUnlocked,
  getTotalActiveFuelingLanes,
  getRearParkTrafficMultiplier,
  getMotelCapacity,
  getMotelNightlyRate,
  getDinerOrderPayout,
  getHelipadVipPayout,
  isSupplyEmpty,
  getStaffPayrollSummary,
  getMaxFuelCapacity,
  getEffectiveStarRating,
  getStaffEfficiencyMultiplier,
  getGlobalProfitMultiplier,
  getValetTurnoverMultiplier,
  getParkingFee,
  getFuelRevenueForVehicle,
  getHeavyTruckRevenue,
  getFacilityIncomePerMinute,
  getBaseFillRatePerSec,
  getSpawnIntervalSec,
} from './core';

export function takeLoan(
  state: RuntimeGameState,
  offerId: string
): { ok: boolean; offer?: LoanOfferDef; reason?: string } {
  if (state.loan?.active && state.loan.remaining > 0.5) {
    return { ok: false, reason: 'Zaten aktif bir kredin bulunuyor.' };
  }
  const offer = LOAN_OFFERS.find((o) => o.id === offerId);
  if (!offer) {
    return { ok: false, reason: 'Geçersiz kredi paketi.' };
  }
  state.loan = {
    active: true,
    offerId: offer.id,
    principal: offer.principal,
    totalRepay: offer.totalRepay,
    remaining: offer.totalRepay,
    paymentPerMin: offer.paymentPerMin,
  };
  state.cash += offer.principal;
  return { ok: true, offer };
}

export function repayLoanEarly(state: RuntimeGameState): {
  ok: boolean;
  paid: number;
  reason?: string;
} {
  if (!state.loan?.active || state.loan.remaining <= 0.5) {
    return { ok: false, paid: 0, reason: 'Aktif kredi borcu yok.' };
  }
  const paid = Math.ceil(state.loan.remaining);
  if (!isGodMode(state) && state.cash < paid) {
    return { ok: false, paid, reason: 'Erken kapama için yeterli bakiye yok.' };
  }
  spendCash(state, paid, 'loan');
  state.loan = createInitialLoanState();
  return { ok: true, paid };
}

export function getFinanceSummary(state: RuntimeGameState): FinanceSummary {
  const lanes = getTotalActiveFuelingLanes(state);
  const spawnInterval = Math.max(0.55, getSpawnIntervalSec(state));
  const carsPerMinBySpawn = 60 / spawnInterval;
  const fillRate = getBaseFillRatePerSec(state, state.staff.attendant > 0);
  const carsPerMinByLanes = lanes * Math.max(2.5, fillRate * 60 * 0.55);
  const effectiveCarsPerMin = Math.min(carsPerMinBySpawn, carsPerMinByLanes);
  const avgLiters = state.upgrades.pumps >= 2 ? 34 : 26;
  const avgFuelRev = getFuelRevenueForVehicle(state, 'sedan', 'benzin', avgLiters);
  const heavyBayPerMin = isHeavyTruckBayUnlocked(state)
    ? getHeavyTruckRevenue(state, 200) * 0.85
    : 0;
  const fuelIncomePerMin = Math.max(0, Math.round(effectiveCarsPerMin * avgFuelRev + heavyBayPerMin));

  const globalMult = getGlobalProfitMultiplier(state);
  const marketIncomePerMin = getFacilityIncomePerMinute(state, 'market');
  const cafeFacilityPerMin = getFacilityIncomePerMinute(state, 'highwayCafe');
  const vehicleServiceIncomePerMin =
    getFacilityIncomePerMinute(state, 'carWash') +
    getFacilityIncomePerMinute(state, 'tireService') +
    getFacilityIncomePerMinute(state, 'evCharger');
  const staffEff = getStaffEfficiencyMultiplier(state);
  const cashierTrainingMult = 1 + (state.staffOps?.training?.cashier ?? 0) * 0.12;
  const baristaTrainingMult = 1 + (state.staffOps?.training?.barista ?? 0) * 0.12;
  const cashierLevelMult = getV12RoleBonusMultiplier(state, 'cashier');
  const baristaLevelMult = getV12RoleBonusMultiplier(state, 'barista');
  const baristaPassivePerMin =
    state.staff.barista * 14 * baristaTrainingMult * baristaLevelMult * staffEff * globalMult * PASSIVE_SHARE * 60;
  const cafeRawPerMin = cafeFacilityPerMin + baristaPassivePerMin;
  const cafeIncomePerMin = Math.max(0, Math.round(cafeRawPerMin));
  const otherShopPassivePerMin =
    (state.staff.cashier * 6 * cashierTrainingMult * cashierLevelMult * staffEff +
      state.upgrades.solarRoof * 8 +
      (state.investments?.solarFarm ?? 0) * 120) *
    globalMult * PASSIVE_SHARE *
    60;
  const shopIncomePerMin = Math.max(
    0,
    Math.round(marketIncomePerMin + cafeRawPerMin + vehicleServiceIncomePerMin + otherShopPassivePerMin)
  );

  const parkingCap = getParkingCapacity(state.upgrades.parkingLot ?? 0);
  const parkingIncomePerMin =
    parkingCap > 0
      ? Math.max(
          0,
          Math.round(
            parkingCap *
              getParkingFee(state) *
              (60 / 32) *
              getValetTurnoverMultiplier(state) *
              getRearParkTrafficMultiplier(state)
          )
        )
      : 0;

  const driverRestLvl = Math.max(0, Math.min(5, Math.floor(state.rearFacilities?.driverRest ?? 0)));
  const detailGarageLvl = Math.max(0, Math.min(5, Math.floor(state.rearFacilities?.detailGarage ?? 0)));
  const rearIncomePerMin = Math.max(
    0,
    Math.round((driverRestLvl * 240 + detailGarageLvl * 360) * globalMult * PASSIVE_SHARE * 60)
  );

  const motelLvl = Math.max(0, Math.min(5, Math.floor(state.hospitality?.motel ?? 0)));
  const dinerLvl = Math.max(0, Math.min(5, Math.floor(state.hospitality?.diner ?? 0)));
  const helipadLvl = Math.max(0, Math.min(3, Math.floor(state.hospitality?.helipad ?? 0)));
  const seasonCafeMult = getCurrentSeason(state).cafeMarketMult;
  const bikerMult = state.activeEvent?.id === 'biker_convoy' ? 1.5 : 1.0;
  const motelCheckoutsPerMin = motelLvl > 0 ? (getMotelCapacity(state) * getMotelNightlyRate(state)) / 3 : 0;
  const dinerOrdersPerMin =
    dinerLvl > 0 && !isSupplyEmpty(state, 'dinerStock') ? getDinerOrderPayout(state) * 2.2 : 0;
  const helipadLandingsPerMin = helipadLvl > 0 ? getHelipadVipPayout(state) * 0.65 : 0;
  const hospitalityPassivePerMin =
    (motelLvl * 110 +
      (dinerLvl > 0 && !isSupplyEmpty(state, 'dinerStock')
        ? dinerLvl * 185 * bikerMult * seasonCafeMult
        : 0) +
      helipadLvl * 320) *
    globalMult * PASSIVE_SHARE *
    60;
  const hospitalityIncomePerMin = Math.max(
    0,
    Math.round(hospitalityPassivePerMin + motelCheckoutsPerMin + dinerOrdersPerMin + helipadLandingsPerMin)
  );

  const grossIncomePerMin =
    fuelIncomePerMin +
    shopIncomePerMin +
    parkingIncomePerMin +
    rearIncomePerMin +
    hospitalityIncomePerMin;

  let staffBaseSalaryPerMin = 0;
  let shiftPremiumPerMin = 0;
  let staffWagePerMin = 0;
  {
    const payroll = getStaffPayrollSummary(state);
    staffBaseSalaryPerMin = Math.max(0, Math.round(payroll.baseSalaryPerMin));
    shiftPremiumPerMin = Math.max(0, Math.round(payroll.shiftPremiumPerMin));
    staffWagePerMin = staffBaseSalaryPerMin + shiftPremiumPerMin;
  }

  const adTier =
    AD_BUDGET_TIERS[Math.max(0, Math.min(AD_BUDGET_TIERS.length - 1, state.competitor.adBudgetLevel))];
  const adSpendPerMin = Math.max(0, Math.round(adTier.costPerSec * 60));

  const loanPaymentPerMin =
    state.loan?.active && state.loan.remaining > 0.5 ? Math.max(0, Math.round(state.loan.paymentPerMin)) : 0;

  const totalExpensePerMin = staffWagePerMin + adSpendPerMin + loanPaymentPerMin;
  const netProfitPerMin = grossIncomePerMin - totalExpensePerMin;
  const marginPct =
    grossIncomePerMin > 0 ? Math.round((netProfitPerMin / grossIncomePerMin) * 1000) / 10 : 0;

  return {
    fuelIncomePerMin,
    marketIncomePerMin,
    cafeIncomePerMin,
    vehicleServiceIncomePerMin,
    shopIncomePerMin,
    parkingIncomePerMin,
    rearIncomePerMin,
    hospitalityIncomePerMin,
    grossIncomePerMin,
    staffBaseSalaryPerMin,
    shiftPremiumPerMin,
    staffWagePerMin,
    adSpendPerMin,
    loanPaymentPerMin,
    totalExpensePerMin,
    netProfitPerMin,
    marginPct,
  };
}

export function getCustomerReviews(state: RuntimeGameState): CustomerReviewItem[] {
  const reviews: CustomerReviewItem[] = [];
  const effectiveRating = getEffectiveStarRating(state);
  const maxCap = Math.max(1, getMaxFuelCapacity(state));
  const minFuelRatio = Math.min(
    state.fuels.benzin / maxCap,
    state.fuels.dizel / maxCap,
    state.fuels.lpg / maxCap
  );

  // 1. Pricing policy reaction
  if (state.pricingPolicy === 'economic') {
    reviews.push({
      id: 'rev_pricing_eco',
      author: 'Mert K.',
      stars: 5,
      text: 'Otoyoldaki en uygun akaryakıt fiyatları burada, depoyu düşünmeden fulledim.',
      tag: 'Fiyat',
    });
  } else if (state.pricingPolicy === 'premium') {
    const highQuality = state.upgrades.fuelQuality >= 3 || effectiveRating >= 4.2;
    reviews.push({
      id: 'rev_pricing_prem',
      author: 'Selin A.',
      stars: highQuality ? 4 : 3,
      text: highQuality
        ? 'Fiyatlar biraz yüksek ama yakıt katkısı ve saha hizmeti gerçekten üst seviye.'
        : 'Pompa fiyatları çevre istasyonlara göre yüksek, kalite katkısı artarsa daha iyi olur.',
      tag: 'Fiyat',
    });
  } else {
    reviews.push({
      id: 'rev_pricing_bal',
      author: 'Burak Y.',
      stars: effectiveRating >= 4.0 ? 5 : 4,
      text: 'Fiyatlar dengeli ve şeffaf, tabeladaki tarife ile pompa birebir tutuyor.',
      tag: 'Fiyat',
    });
  }

  // 2. Fuel stock & supply reaction
  if (minFuelRatio < 0.2) {
    reviews.push({
      id: 'rev_fuel_low',
      author: 'Kamil U.',
      stars: 2,
      text: 'Depolardan biri bitmek üzereydi, tanker zamanında yetişmese yolda kalacaktık.',
      tag: 'Yakıt Stoku',
    });
  } else if ((state.rearFacilities?.fuelSilo ?? 0) >= 1) {
    reviews.push({
      id: 'rev_fuel_silo',
      author: 'Hakan D.',
      stars: 5,
      text: 'Arka arazideki dev yakıt silosu sayesinde en yoğun saatte bile yakıt kesintisi yaşanmıyor.',
      tag: 'Yakıt',
    });
  } else {
    reviews.push({
      id: 'rev_fuel_ok',
      author: 'Emre T.',
      stars: 4,
      text: 'Benzin, dizel ve LPG sürekli dolu; ikmal sırası hızlı ilerliyor.',
      tag: 'Yakıt',
    });
  }

  // 3. Facilities (Cafe / Market / CarWash) reaction
  if (state.facilities.highwayCafe >= 1) {
    reviews.push({
      id: 'rev_cafe',
      author: 'Zeynep T.',
      stars: 5,
      text: 'Otoyol kafedeki taze kahve ve teras molası uzun yolculuğu çok keyifli hale getirdi.',
      tag: 'Kafe',
    });
  } else if (state.facilities.carWash >= 1) {
    reviews.push({
      id: 'rev_carwash',
      author: 'Onur S.',
      stars: 5,
      text: 'Köpüklü oto yıkama tüneli aracı pırıl pırıl çıkardı, tekrar uğrayacağım.',
      tag: 'Oto Yıkama',
    });
  } else if (state.facilities.market >= 1) {
    reviews.push({
      id: 'rev_market',
      author: 'Elif N.',
      stars: 4,
      text: '7/24 ekspres market çok düzenli, yol üstünde her ihtiyacımızı hızlıca aldık.',
      tag: 'Market',
    });
  } else {
    reviews.push({
      id: 'rev_no_shop',
      author: 'Deniz C.',
      stars: 3,
      text: 'Yakıt hizmeti temiz ama market veya kahve molası verecek bir alan açılırsa harika olur.',
      tag: 'Tesis',
    });
  }

  // 4. Parking & Rear facilities reaction
  if ((state.rearFacilities?.greenPark ?? 0) >= 1) {
    reviews.push({
      id: 'rev_greenpark',
      author: 'Ayşe G.',
      stars: 5,
      text: 'Arka alandaki yeşil park ve oturma bankları çocuklarla nefes almak için mükemmel olmuş.',
      tag: 'Yeşil Park',
    });
  } else if ((state.rearFacilities?.driverRest ?? 0) >= 1) {
    reviews.push({
      id: 'rev_driverrest',
      author: 'Mustafa B.',
      stars: 5,
      text: 'TIR şoförleri için dinlenme ve duş tesisi büyük nimet, her seferde burada mola veriyorum.',
      tag: 'Şoför Dinlenme',
    });
  } else if ((state.upgrades.parkingLot ?? 0) >= 1) {
    reviews.push({
      id: 'rev_parking',
      author: 'Cem P.',
      stars: (state.staff.valet ?? 0) >= 1 ? 5 : 4,
      text:
        (state.staff.valet ?? 0) >= 1
          ? 'Otopark alanı geniş ve vale ekibi aracımızı saniyeler içinde yönlendirdi.'
          : 'Ücretli otopark sayesinde istasyon içi sıkışmıyor, rahatça park edip mola verdik.',
      tag: 'Otopark',
    });
  } else {
    reviews.push({
      id: 'rev_no_parking',
      author: 'Serkan Ö.',
      stars: 3,
      text: 'Kısa mola için ayrı bir otopark alanı olsa saha çok daha ferah olur.',
      tag: 'Otopark',
    });
  }

  // 5. Office & Overall rating reaction
  const officeLvl = Math.max(1, Math.min(OFFICE_MAX_LEVEL, Math.floor(state.officeLevel ?? 1)));
  if (officeLvl >= 4) {
    reviews.push({
      id: 'rev_office_hq',
      author: 'Gökhan V.',
      stars: 5,
      text: 'Bölge merkezi kalitesinde işletiliyor; saha düzeni, aydınlatma ve ekip koordinasyonu kusursuz.',
      tag: 'Yönetim',
    });
  } else if (effectiveRating >= 4.4) {
    reviews.push({
      id: 'rev_rating_high',
      author: 'Nihan R.',
      stars: 5,
      text: 'Temizlik, güler yüzlü ekip ve hız açısından bölgenin açık ara en iyi istasyonu.',
      tag: 'Genel Puan',
    });
  } else if (effectiveRating < 2.8) {
    reviews.push({
      id: 'rev_rating_low',
      author: 'Tolga M.',
      stars: 2,
      text: 'Bekleme süreleri uzamış, bakım ve temizlik konusunda daha fazla özen gerekiyor.',
      tag: 'Genel Puan',
    });
  } else {
    reviews.push({
      id: 'rev_office_std',
      author: 'Derya L.',
      stars: 4,
      text: 'Yönetim ofisi ve saha ekibi düzenli çalışıyor; yeni tesislerle daha da büyüyeceğe benziyor.',
      tag: 'Hizmet',
    });
  }

  return reviews.slice(0, 5);
}



function escapeCsvCell(value: string | number): string {
  const text = String(value);
  if (text.includes(',') || text.includes('"') || text.includes('\n')) {
    return `"${text.replaceAll('"', '""')}"`;
  }
  return text;
}

export function buildStatsExportJson(state: RuntimeGameState): string {
  const loyaltyDef =
    LOYALTY_TIERS[Math.max(0, Math.min(LOYALTY_TIERS.length - 1, Math.floor(state.loyalty.tier)))];
  const shiftDef = SHIFT_MODES[state.staffOps.shiftMode] ?? SHIFT_MODES.standard;
  const expansionDef = getStationExpansionDef(state.stationExpansion);
  const payroll = getStaffPayrollSummary(state);
  const payload = {
    exportedAt: new Date().toISOString(),
    stationName: state.stationName,
    stationExpansion: expansionDef.tier,
    stationExpansionName: expansionDef.name,
    cash: Math.round(state.cash),
    totalEarned: Math.round(state.stats.totalEarned),
    starRating: state.starRating,
    marketShare: state.competitor.marketShare,
    rivalName: state.competitor.name,
    loyaltyTier: loyaltyDef.label,
    loyaltyMembers: state.loyalty.members,
    loyaltyPointsIssued: state.loyalty.pointsIssued,
    shiftMode: shiftDef.label,
    staffCount: payroll.totalStaff,
    staffDailySalary: payroll.baseDailySalary,
    staffShiftPremiumDaily: payroll.shiftPremiumDaily,
    staffEfficiency: getStaffEfficiencyMultiplier(state),
    carsServed: state.stats.carsServed,
    vipServed: state.stats.vipServed,
    specialServed: state.stats.specialServed,
    influencersServed: state.stats.influencersServed,
    emergencyServed: state.stats.emergencyServed,
    litersSold: Math.round(state.stats.litersSold),
    fuelLitersByType: state.stats.fuelLitersByType ?? { benzin: 0, dizel: 0, lpg: 0 },
    evCharged: state.stats.evCharged,
    carsWashed: state.stats.carsWashed,
    tiresServiced: state.stats.tiresServiced,
    contractsCompleted: state.stats.contractsCompleted,
    decisionsMade: state.stats.decisionsMade,
    playTimeSec: Math.round(state.stats.playTimeSec),
    dailyHistory: state.dailyHistory ?? [],
  };
  return JSON.stringify(payload, null, 2);
}

export function buildStatsExportCsv(state: RuntimeGameState): string {
  const loyaltyDef =
    LOYALTY_TIERS[Math.max(0, Math.min(LOYALTY_TIERS.length - 1, Math.floor(state.loyalty.tier)))];
  const expansionDef = getStationExpansionDef(state.stationExpansion);
  const payroll = getStaffPayrollSummary(state);
  const rows: Array<[string, string | number]> = [
    ['Metrik', 'Değer'],
    ['İstasyon Adı', state.stationName],
    ['İstasyon Seviyesi', `${expansionDef.shortLabel} — ${expansionDef.name}`],
    ['Nakit (₺)', Math.round(state.cash)],
    ['Toplam Ciro (₺)', Math.round(state.stats.totalEarned)],
    ['Personel Sayısı', payroll.totalStaff],
    ['Günlük Personel Maaşı (₺)', payroll.baseDailySalary],
    ['Günlük Vardiya Primi (₺)', payroll.shiftPremiumDaily],
    ['Yıldız Puanı', state.starRating.toFixed(2)],
    ['Pazar Payı (%)', state.competitor.marketShare.toFixed(1)],
    ['Sadakat Seviyesi', loyaltyDef.label],
    ['Sadakat Üyesi', state.loyalty.members],
    ['Toplam Hizmet Verilen Araç', state.stats.carsServed],
    ['VIP Araç', state.stats.vipServed],
    ['Özel Müşteri', state.stats.specialServed],
    ['Fenomen Ziyareti', state.stats.influencersServed],
    ['Acil Durum Aracı', state.stats.emergencyServed],
    ['Satılan Yakıt (L)', Math.round(state.stats.litersSold)],
    ['EV Şarj', state.stats.evCharged],
    ['Oto Yıkama', state.stats.carsWashed],
    ['Lastik & Bakım', state.stats.tiresServiced],
    ['Tamamlanan Filo Kontratı', state.stats.contractsCompleted],
    ['Oynama Süresi (sn)', Math.round(state.stats.playTimeSec)],
  ];
  return rows.map(([k, v]) => `${escapeCsvCell(k)},${escapeCsvCell(v)}`).join('\n');
}

export function buildStatsSummaryText(state: RuntimeGameState): string {
  const loyaltyDef =
    LOYALTY_TIERS[Math.max(0, Math.min(LOYALTY_TIERS.length - 1, Math.floor(state.loyalty.tier)))];
  const expansionDef = getStationExpansionDef(state.stationExpansion);
  return [
    `Petrol Ofisi Tycoon — ${state.stationName}`,
    `İstasyon Seviyesi: ${expansionDef.shortLabel} (${expansionDef.name})`,
    `Nakit: ${formatTL(state.cash)} | Toplam Ciro: ${formatTL(state.stats.totalEarned)}`,
    `Hizmet Verilen Araç: ${state.stats.carsServed} (Özel: ${state.stats.specialServed}, Acil: ${state.stats.emergencyServed})`,
    `Pazar Payı: %${state.competitor.marketShare.toFixed(1)} | Yıldız Puanı: ${state.starRating.toFixed(2)}/5,00`,
    `Sadakat Programı: ${loyaltyDef.label} (${state.loyalty.members} üye)`,
    `Satılan Yakıt: ${formatLiters(state.stats.litersSold)} | Oynama Süresi: ${formatDuration(state.stats.playTimeSec)}`,
  ].join('\n');
}

