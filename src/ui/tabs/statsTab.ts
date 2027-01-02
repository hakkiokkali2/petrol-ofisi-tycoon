import { loyaltyLevel, visitLabel } from "../../core/regularLoyalty.js";
import {
  iconSvg,
} from '../../assets/svgIcons';
import {
  RARE_LOOKS,
} from '../../game/three/rareLooks.js';
import {
  MAX_REGULARS,
} from '../../game/three/regulars.js';
import {
  ACHIEVEMENTS,
  FACILITY_ID_LIST,
  FACILITY_UPGRADES,
  FUEL_TYPES,
  FUEL_TYPE_LIST,
  LOAN_OFFERS,
  OFFICE_MAX_LEVEL,
  STATION_EXPANSIONS,
} from '../../core/config';
import {
  getBranchMultiplier,
  getCustomerReviews,
  getEffectiveStarRating,
  getFinanceSummary,
  getStaffEfficiencyMultiplier,
  getStaffPayrollSummary,
  isGodMode,
} from '../../core/economy';
import {
  escapeHtml,
  formatDuration,
  formatLiters,
  formatTL,
} from '../../core/format';
import type {
  FacilityId,
} from '../../core/types';
import {
  renderDailyHistoryChartSvg,
  renderIncomeChartSvg,
} from '../incomeChart';
import { type TabRenderContext, formatPercentTr } from './shared';

export function buildStatsTab(ctx: TabRenderContext): string {
  const dt = ctx.state.dailyTracker;
  const history = Array.isArray(ctx.state.dailyHistory) ? ctx.state.dailyHistory : [];
  const prevDay =
    history.length > 0 ? history[history.length - 1] : ctx.state.lastDailyReport ?? null;

  const subTabsHtml = `
    <div class="subtab-bar stats-subtab-bar" role="tablist" aria-label="İstatistik sekmeleri">
      <button
        type="button"
        role="tab"
        class="subtab-btn ${ctx.statsSubTab === 'overview' ? 'is-active' : ''}"
        data-action="set-stats-subtab"
        data-subtab="overview"
        aria-selected="${ctx.statsSubTab === 'overview' ? 'true' : 'false'}"
      >
        ${iconSvg('chart', 14)}
        <span>Genel</span>
      </button>
      <button
        type="button"
        role="tab"
        class="subtab-btn ${ctx.statsSubTab === 'finance' ? 'is-active' : ''}"
        data-action="set-stats-subtab"
        data-subtab="finance"
        aria-selected="${ctx.statsSubTab === 'finance' ? 'true' : 'false'}"
      >
        ${iconSvg('coin', 14)}
        <span>Finans</span>
      </button>
      <button
        type="button"
        role="tab"
        class="subtab-btn ${ctx.statsSubTab === 'operations' ? 'is-active' : ''}"
        data-action="set-stats-subtab"
        data-subtab="operations"
        aria-selected="${ctx.statsSubTab === 'operations' ? 'true' : 'false'}"
      >
        ${iconSvg('building', 14)}
        <span>İşletme</span>
      </button>
    </div>
  `;

  const currentDayNum = Math.max(1, Math.floor(ctx.state.dayCount ?? 0) + 1);
  const todayRev = Math.round(dt?.revenueTotal ?? 0);
  const todayExp = Math.round(dt?.expenseTotal ?? 0);
  const todayNet = todayRev - todayExp;
  const todayCars = Math.max(0, Math.floor(dt?.carsServed ?? 0));

  let bodyHtml = '';

  if (ctx.statsSubTab === 'overview') {
    const renderDelta = (cur: number, prev: number | null, invertGood = false): string => {
      if (prev === null || prev <= 0) return '';
      const diffPct = Math.round(((cur - prev) / prev) * 100);
      const sign = diffPct > 0 ? '+' : diffPct < 0 ? '-' : '';
      const isGood = invertGood ? diffPct <= 0 : diffPct >= 0;
      return `<span class="kpi-delta ${isGood ? 'is-good' : 'is-bad'}">Önceki gün: <span class="kpi-delta-val">${sign}%${Math.abs(diffPct)}</span></span>`;
    };

    const netDeltaHtml =
      prevDay !== null
        ? `<span class="kpi-delta ${todayNet >= prevDay.netProfit ? 'is-good' : 'is-bad'}">Önceki gün: <span class="kpi-delta-val">${prevDay.netProfit >= 0 ? '+' : '-'}${formatTL(Math.abs(prevDay.netProfit))}</span></span>`
        : '';

    bodyHtml = `
      <div class="panel-section" data-card-id="stats-overview-kpis">
        <div class="section-row">
          <h2 class="section-title">${iconSvg('chart', 15)} Günlük Özet</h2>
          <span class="section-hint">Gün #${currentDayNum} (Canlı gerçekleşen)</span>
        </div>
        <div class="stats-kpi-grid">
          <article class="stats-kpi-card is-income">
            <div class="stats-kpi-top">
              <span class="stats-kpi-icon">${iconSvg('trendUp', 16)}</span>
              <span class="stats-kpi-label">Günlük Gelir</span>
            </div>
            <strong class="stats-kpi-value">${formatTL(todayRev)}</strong>
            ${renderDelta(todayRev, prevDay ? prevDay.revenueTotal : null)}
          </article>
          <article class="stats-kpi-card is-expense">
            <div class="stats-kpi-top">
              <span class="stats-kpi-icon">${iconSvg('trendDown', 16)}</span>
              <span class="stats-kpi-label">Günlük Gider</span>
            </div>
            <strong class="stats-kpi-value">${formatTL(todayExp)}</strong>
            ${renderDelta(todayExp, prevDay ? prevDay.expenseTotal : null, true)}
          </article>
          <article class="stats-kpi-card ${todayNet >= 0 ? 'is-profit' : 'is-loss'}">
            <div class="stats-kpi-top">
              <span class="stats-kpi-icon">${iconSvg('coin', 16)}</span>
              <span class="stats-kpi-label">Net Kâr</span>
            </div>
            <strong class="stats-kpi-value">${todayNet >= 0 ? '+' : '-'}${formatTL(Math.abs(todayNet))}</strong>
            ${netDeltaHtml}
          </article>
          <article class="stats-kpi-card is-neutral">
            <div class="stats-kpi-top">
              <span class="stats-kpi-icon">${iconSvg('car', 16)}</span>
              <span class="stats-kpi-label">Müşteri Sayısı</span>
            </div>
            <strong class="stats-kpi-value">${todayCars}</strong>
            ${renderDelta(todayCars, prevDay ? prevDay.carsServed : null)}
          </article>
        </div>
      </div>

      <div class="panel-section">
        ${renderDailyHistoryChartSvg(history, ctx.selectedHistoryDay)}
      </div>

      <div class="panel-section">
        ${renderIncomeChartSvg(ctx.state.stats.incomeHistory)}
      </div>

      ${buildVehicleCatalogSection(ctx)}
    `;
  } else if (ctx.statsSubTab === 'finance') {
    const todayFuelRev = Math.round(dt?.fuelRevenue ?? 0);
    const todayMarketRev = Math.round(dt?.marketRevenue ?? 0);
    const todayCafeRev = Math.round(dt?.cafeRevenue ?? 0);
    const todayServiceRev = Math.round(dt?.vehicleServiceRevenue ?? 0);
    const todayOtherRev = Math.max(
      0,
      todayRev - todayFuelRev - todayMarketRev - todayCafeRev - todayServiceRev
    );

    const todaySalaryExp = Math.round(dt?.staffSalaryExpense ?? 0);
    const todayShiftExp = Math.round(dt?.shiftPremiumExpense ?? 0);
    const todayAdExp = Math.round(dt?.adExpense ?? 0);
    const todayLoanExp = Math.round(dt?.loanExpense ?? 0);
    const todayStaffCapEx = Math.round((dt?.staffHireExpense ?? 0) + (dt?.staffUpgradeExpense ?? 0));
    const todayOtherExp = Math.max(
      0,
      todayExp - todaySalaryExp - todayShiftExp - todayAdExp - todayLoanExp - todayStaffCapEx
    );

    const todayMarginPct =
      todayRev > 0 ? Math.round((todayNet / todayRev) * 1000) / 10 : 0;
    const todayMarginStr =
      todayRev <= 0
        ? '—'
        : todayMarginPct <= -100
          ? '%-100+'
          : `%${formatPercentTr(Math.min(100, todayMarginPct))}`;

    const renderBarRows = (
      items: Array<{ label: string; value: number; tone: string }>,
      total: number
    ) =>
      items
        .map((item) => {
          const pct = total > 0 ? Math.min(100, Math.max(0, (item.value / total) * 100)) : 0;
          return `
            <div class="fin-bar-row">
              <div class="fin-bar-head">
                <span>${escapeHtml(item.label)}</span>
                <strong>${formatTL(item.value)} <small>(%${Math.round(pct)})</small></strong>
              </div>
              <div class="fin-bar-track" aria-hidden="true">
                <div class="fin-bar-fill ${item.tone}" style="width:${pct.toFixed(1)}%"></div>
              </div>
            </div>
          `;
        })
        .join('');

    const realizedIncomeRows = renderBarRows(
      [
        { label: 'Yakıt Satışları', value: todayFuelRev, tone: 'is-income' },
        { label: 'Market Gelirleri', value: todayMarketRev, tone: 'is-income' },
        { label: 'Kafe Gelirleri', value: todayCafeRev, tone: 'is-income' },
        { label: 'Araç Hizmetleri', value: todayServiceRev, tone: 'is-income' },
        { label: 'Diğer Gelirler', value: todayOtherRev, tone: 'is-income' },
      ],
      todayRev
    );

    const realizedExpenseRows = renderBarRows(
      [
        { label: 'Personel Maaşları', value: todaySalaryExp, tone: 'is-expense' },
        { label: 'Vardiya Primleri', value: todayShiftExp, tone: 'is-expense' },
        { label: 'Reklam Giderleri', value: todayAdExp, tone: 'is-expense' },
        { label: 'Kredi Ödemeleri', value: todayLoanExp, tone: 'is-expense' },
        { label: 'İşe Alım & Geliştirme', value: todayStaffCapEx, tone: 'is-warn' },
        { label: 'Diğer İşletme Giderleri', value: todayOtherExp, tone: 'is-expense' },
      ],
      todayExp
    );

    const finance = getFinanceSummary(ctx.state);
    const isProfitable = finance.netProfitPerMin >= 0;
    const netProfitStr = `${isProfitable ? '+' : '-'}${formatTL(Math.abs(finance.netProfitPerMin))}/dk`;
    const marginStr =
      finance.marginPct <= -100
        ? '%-100+'
        : `%${formatPercentTr(Math.min(100, finance.marginPct))}`;

    const loan = ctx.state.loan;
    const hasActiveLoan = Boolean(loan?.active && loan.remaining > 0.5);
    const loanBlockHtml = hasActiveLoan
      ? (() => {
          const activeOffer = LOAN_OFFERS.find((o) => o.id === loan.offerId);
          const remainingCeil = Math.ceil(loan.remaining);
          const paidRatio = Math.max(
            0,
            Math.min(100, ((loan.totalRepay - loan.remaining) / Math.max(1, loan.totalRepay)) * 100)
          );
          const canRepay = isGodMode(ctx.state) || ctx.state.cash >= remainingCeil;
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

    bodyHtml = `
      <div class="panel-section">
        <div class="section-row">
          <h2 class="section-title">${iconSvg('clipboard', 15)} Gerçekleşen Günlük Bilanço</h2>
          <span class="section-hint">Gün #${currentDayNum} kasa hareketleri</span>
        </div>
        <article class="finance-card" data-card-id="stats-finance-realized">
          <div class="finance-summary-strip finance-summary-quad">
            <div class="finance-kpi is-positive">
              <span>Toplam Gelir</span>
              <strong>${formatTL(todayRev)}</strong>
            </div>
            <div class="finance-kpi is-negative">
              <span>Toplam Gider</span>
              <strong>${formatTL(todayExp)}</strong>
            </div>
            <div class="finance-kpi ${todayNet >= 0 ? 'is-positive' : 'is-negative'}">
              <span>Net Kâr</span>
              <strong>${todayNet >= 0 ? '+' : '-'}${formatTL(Math.abs(todayNet))}</strong>
            </div>
            <div class="finance-kpi is-margin">
              <span>Kâr Marjı</span>
              <strong>${todayMarginStr}</strong>
            </div>
          </div>
          <div class="finance-grid">
            <div class="finance-col is-income">
              <div class="finance-col-head">
                <span>Gelir Kaynakları</span>
                <strong>${formatTL(todayRev)}</strong>
              </div>
              ${realizedIncomeRows}
            </div>
            <div class="finance-col is-expense">
              <div class="finance-col-head">
                <span>Gider Kalemleri</span>
                <strong>${formatTL(todayExp)}</strong>
              </div>
              ${realizedExpenseRows}
            </div>
          </div>
        </article>
      </div>

      <div class="panel-section">
        <div class="section-row">
          <h2 class="section-title">${iconSvg('coin', 15)} Canlı Dakikalık Tahmini Akış</h2>
          <span class="section-hint">Gerçekleşen kasadan ayrı tahmini hız</span>
        </div>
        <article class="finance-card" data-card-id="stats-finance">
          <div class="finance-summary-strip">
            <div class="finance-kpi ${isProfitable ? 'is-positive' : 'is-negative'}">
              <span>Tahmini Net Kâr</span>
              <strong>${netProfitStr}</strong>
            </div>
            <div class="finance-kpi is-margin">
              <span>Tahmini Marj</span>
              <strong>${marginStr}</strong>
            </div>
          </div>
          <div class="finance-grid">
            <div class="finance-col is-income">
              <div class="finance-col-head">
                <span>Tahmini Gelir</span>
                <strong>${formatTL(finance.grossIncomePerMin)}/dk</strong>
              </div>
              <div class="finance-row"><span>Yakıt Satışları</span><strong>${formatTL(finance.fuelIncomePerMin)}</strong></div>
              <div class="finance-row"><span>Market</span><strong>${formatTL(finance.marketIncomePerMin)}</strong></div>
              <div class="finance-row"><span>Kafe</span><strong>${formatTL(finance.cafeIncomePerMin)}</strong></div>
              <div class="finance-row"><span>Araç Hizmetleri</span><strong>${formatTL(finance.vehicleServiceIncomePerMin)}</strong></div>
              <div class="finance-row"><span>Otopark &amp; Arka &amp; Plaza</span><strong>${formatTL(finance.parkingIncomePerMin + finance.rearIncomePerMin + finance.hospitalityIncomePerMin + Math.max(0, finance.shopIncomePerMin - finance.marketIncomePerMin - finance.cafeIncomePerMin - finance.vehicleServiceIncomePerMin))}</strong></div>
            </div>
            <div class="finance-col is-expense">
              <div class="finance-col-head">
                <span>Tahmini Gider</span>
                <strong>${formatTL(finance.totalExpensePerMin)}/dk</strong>
              </div>
              <div class="finance-row"><span>Personel Maaşları</span><strong>${formatTL(finance.staffBaseSalaryPerMin)}</strong></div>
              <div class="finance-row"><span>Vardiya Primleri</span><strong>${formatTL(finance.shiftPremiumPerMin)}</strong></div>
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
  } else {
    const shareFormatted = `%${ctx.state.competitor.marketShare.toFixed(1).replace('.', ',')}`;
    const payroll = getStaffPayrollSummary(ctx.state);
    const effPct = Math.round(getStaffEfficiencyMultiplier(ctx.state) * 100);
    const expDef = STATION_EXPANSIONS.find((e) => e.tier === ctx.state.stationExpansion) ?? STATION_EXPANSIONS[0];
    const officeLvl = Math.max(1, Math.min(OFFICE_MAX_LEVEL, Math.floor(ctx.state.officeLevel ?? 1)));

    const fuelByType = ctx.state.stats.fuelLitersByType ?? { benzin: 0, dizel: 0, lpg: 0 };
    const totalTypedLiters =
      (fuelByType.benzin ?? 0) + (fuelByType.dizel ?? 0) + (fuelByType.lpg ?? 0);
    const fuelTypeBarsHtml = FUEL_TYPE_LIST.map((ft) => {
      const liters = Math.round(fuelByType[ft] ?? 0);
      const pct = totalTypedLiters > 0 ? Math.min(100, (liters / totalTypedLiters) * 100) : 0;
      return `
        <div class="fin-bar-row">
          <div class="fin-bar-head">
            <span class="fuel-type-label"><span class="fuel-dot fuel-dot-${ft}"></span>${FUEL_TYPES[ft].label}</span>
            <strong>${formatLiters(liters)} <small>(%${Math.round(pct)})</small></strong>
          </div>
          <div class="fin-bar-track" aria-hidden="true">
            <div class="fin-bar-fill" style="width:${pct.toFixed(1)}%;background:${FUEL_TYPES[ft].color}"></div>
          </div>
        </div>
      `;
    }).join('');

    const shopPerfItems = FACILITY_ID_LIST.map((id) => {
      const def = FACILITY_UPGRADES.find((f) => f.id === id);
      const lvl = Math.max(0, Math.floor(ctx.state.facilities[id] ?? 0));
      const rec = ctx.state.facilityStats?.[id] ?? { revenue: 0, customers: 0, combos: 0 };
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
        const sharePct =
          totalShopRevenue > 0 ? Math.min(100, Math.max(0, (item.revenue / totalShopRevenue) * 100)) : 0;
        const avgBasket =
          item.customers > 0 ? formatTL(Math.round(item.revenue / item.customers)) : formatTL(0);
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

    const reviews = getCustomerReviews(ctx.state);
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

    bodyHtml = `
      <div class="panel-section" data-card-id="stats-operations-summary">
        <h2 class="section-title">${iconSvg('station', 15)} İşletme ve İstasyon Gelişimi</h2>
        <div class="stats-grid">
          <div class="stat-box"><span>Toplam Ciro</span><strong>${formatTL(ctx.state.stats.totalEarned)}</strong></div>
          <div class="stat-box"><span>Hizmet Edilen Araç</span><strong>${ctx.state.stats.carsServed}</strong></div>
          <div class="stat-box"><span>Satılan Yakıt</span><strong>${formatLiters(ctx.state.stats.litersSold)}</strong></div>
          <div class="stat-box"><span>Personel Sayısı</span><strong>${payroll.totalStaff} çalışan</strong></div>
          <div class="stat-box"><span>Ekip Verimliliği</span><strong>%${effPct}</strong></div>
          <div class="stat-box"><span>İstasyon Gelişimi</span><strong>${expDef.shortLabel} · Ofis Sv.${officeLvl}</strong></div>
          <div class="stat-box"><span>Pazar Payı</span><strong>${shareFormatted}</strong></div>
          <div class="stat-box"><span>Sadakat Üyesi</span><strong>${ctx.state.loyalty.members}</strong></div>
          <div class="stat-box"><span>Yıldız Puanı</span><strong class="stat-star-val">${iconSvg('star', 14)} ${getEffectiveStarRating(ctx.state).toFixed(1).replace('.', ',')}</strong></div>
          <div class="stat-box"><span>Özel Müşteri</span><strong>${ctx.state.stats.specialServed}</strong></div>
          <div class="stat-box"><span>Acil Öncelik</span><strong>${ctx.state.stats.emergencyServed}</strong></div>
          <div class="stat-box"><span>İnfluencer</span><strong>${ctx.state.stats.influencersServed}</strong></div>
          <div class="stat-box"><span>VIP Müşteri</span><strong>${ctx.state.stats.vipServed}</strong></div>
          <div class="stat-box"><span>Pompa Tamiri</span><strong>${ctx.state.stats.pumpsRepaired}</strong></div>
          <div class="stat-box"><span>Tanker Sevki</span><strong>${ctx.state.stats.tankersCalled}</strong></div>
          <div class="stat-box"><span>Yıkanan Araç</span><strong>${ctx.state.stats.carsWashed}</strong></div>
          <div class="stat-box"><span>EV Şarj</span><strong>${ctx.state.stats.evCharged}</strong></div>
          <div class="stat-box"><span>Lastik Bakım</span><strong>${ctx.state.stats.tiresServiced}</strong></div>
          <div class="stat-box"><span>Temizlenen Leke</span><strong>${ctx.state.stats.spillsCleaned}</strong></div>
          <div class="stat-box"><span>Tamamlanan Kontrat</span><strong>${ctx.state.stats.contractsCompleted}</strong></div>
          <div class="stat-box"><span>Alınan Karar</span><strong>${ctx.state.stats.decisionsMade}</strong></div>
          <div class="stat-box"><span>Oynama Süresi</span><strong>${formatDuration(ctx.state.stats.playTimeSec)}</strong></div>
        </div>
      </div>

      <div class="panel-section">
        <div class="section-row">
          <h2 class="section-title">${iconSvg('drop', 15)} Yakıt Türlerine Göre Satışlar</h2>
          <span class="section-hint">${totalTypedLiters > 0 ? `${formatLiters(totalTypedLiters)} kayıtlı` : 'Yeni satışlar burada birikir'}</span>
        </div>
        <div class="fuel-sales-card" data-card-id="stats-fuel-breakdown">
          ${fuelTypeBarsHtml}
        </div>
      </div>

      <div class="panel-section">
        <div class="section-row">
          <h2 class="section-title">${iconSvg('building', 15)} Tesis Performansı</h2>
          <span class="section-hint">Toplam: ${formatTL(totalShopRevenue)}</span>
        </div>
        <div class="shop-perf-list">${shopPerfHtml}</div>
      </div>

      <div class="panel-section">
        <div class="section-row">
          <h2 class="section-title">${iconSvg('star', 15)} Canlı Müşteri Yorumları</h2>
          <span class="section-hint">${reviews.length} güncel değerlendirme</span>
        </div>
        <div class="review-list" data-card-id="stats-reviews">${reviewsHtml}</div>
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
  }

  return `
    ${subTabsHtml}
    ${bodyHtml}
  `;
}

export function buildAchievementsTab(ctx: TabRenderContext): string {
  const branchMult = getBranchMultiplier(ctx.state);
  const totalCount = ACHIEVEMENTS.length;
  const items = ACHIEVEMENTS.map((a) => {
    const claimed = ctx.state.claimedAchievements.includes(a.id);
    const unlocked = claimed || a.check(ctx.state);
    const ready = !claimed && unlocked;
    const reward = Math.round(a.reward * branchMult);
    const prog = a.progress ? a.progress(ctx.state) : null;
    const unlockedAt = ctx.state.achievementUnlockedAt?.[a.id] ?? '';
    return { def: a, claimed, unlocked, ready, reward, prog, unlockedAt };
  });

  const earnedCount = items.filter((i) => i.unlocked).length;
  const lockedCount = totalCount - earnedCount;
  const readyCount = items.filter((i) => i.ready).length;
  const pct = totalCount > 0 ? Math.round((earnedCount / totalCount) * 100) : 0;

  const filtered = items.filter((item) => {
    if (ctx.achFilter === 'earned') return item.unlocked;
    if (ctx.achFilter === 'locked') return !item.unlocked;
    return true;
  });

  // Ready-to-claim first, then claimed, then locked
  const sorted = [...filtered].sort((a, b) => {
    const rank = (x: typeof a) => (x.ready ? 0 : x.claimed ? 1 : 2);
    return rank(a) - rank(b);
  });

  const cardsHtml =
    sorted.length === 0
      ? `
        <div class="ach-empty-hint">
          ${
            ctx.achFilter === 'earned'
              ? 'Henüz kazanılmış başarım yok. İstasyonda hizmet vererek ilk başarımını aç!'
              : 'Tüm başarımlar kazanıldı! Tebrikler!'
          }
        </div>
      `
      : sorted
          .map(({ def: a, claimed, ready, unlocked, reward, prog, unlockedAt }) => {
            const progPct =
              prog && prog.target > 0
                ? Math.min(100, Math.max(0, (prog.current / prog.target) * 100))
                : 0;
            const formatProgVal = (v: number, unit?: string) => {
              if (unit === '₺') return formatTL(v);
              if (unit === 'L') return formatLiters(v);
              if (unit === '%') return `%${formatPercentTr(v)}`;
              if (unit === 'yıldız') return v.toFixed(1).replace('.', ',');
              return String(v);
            };
            const progressHtml =
              !claimed && prog
                ? `
                  <div class="ach-progress-wrap">
                    <div class="ach-progress-track" aria-hidden="true">
                      <div class="ach-progress-fill ${ready ? 'is-ready' : ''}" style="width:${progPct.toFixed(1)}%"></div>
                    </div>
                    <span class="ach-progress-text">${formatProgVal(Math.min(prog.current, prog.target), prog.unit)} / ${formatProgVal(prog.target, prog.unit)}${prog.unit && !['₺', 'L', '%', 'yıldız', 'x'].includes(prog.unit) ? ` ${prog.unit}` : ''}</span>
                  </div>
                `
                : '';

            return `
              <article class="ach-card ${claimed ? 'is-claimed' : ready ? 'is-ready' : 'is-locked'}" data-achievement-id="${a.id}">
                <div class="ach-icon ${claimed ? 'is-gold' : ready ? 'is-ready' : 'is-locked'}">
                  ${iconSvg(unlocked ? a.icon : 'lock', 19)}
                </div>
                <div class="ach-body">
                  <div class="ach-title-row">
                    <div class="ach-title">${escapeHtml(a.title)}</div>
                    ${
                      claimed
                        ? `<span class="ach-status-pill is-claimed">${iconSvg('check', 11)} Kazanıldı</span>`
                        : ready
                          ? `<span class="ach-status-pill is-ready">Ödül Hazır</span>`
                          : `<span class="ach-status-pill is-locked">${iconSvg('lock', 10)} Kilitli</span>`
                    }
                  </div>
                  <div class="ach-desc">${escapeHtml(a.description)}</div>
                  ${progressHtml}
                  <div class="ach-footer-meta">
                    <span class="ach-reward-pill">Ödül: +${formatTL(reward)}</span>
                    ${claimed && unlockedAt ? `<span class="ach-date-pill">${escapeHtml(unlockedAt)}</span>` : ''}
                  </div>
                </div>
                <div class="ach-action-col">
                  ${
                    claimed
                      ? `<span class="ach-done" aria-label="Tamamlandı">${iconSvg('check', 16)}</span>`
                      : ready
                        ? `<button type="button" class="btn btn-gold ach-btn" data-action="claim-achievement" data-id="${a.id}">Al +${formatTL(reward)}</button>`
                        : `<span class="ach-locked-icon" aria-hidden="true">${iconSvg('lock', 15)}</span>`
                  }
                </div>
              </article>
            `;
          })
          .join('');

  return `
    <div class="panel-section" data-card-id="achievements-header">
      <div class="ach-hero-card">
        <div class="ach-hero-top">
          <div class="ach-hero-title-wrap">
            <span class="ach-hero-icon">${iconSvg('trophy', 22)}</span>
            <div>
              <h2 class="ach-hero-title">Başarımlar</h2>
              <p class="ach-hero-sub">${
                readyCount > 0
                  ? `${readyCount} başarım ödülü alınmayı bekliyor`
                  : `${earnedCount} / ${totalCount} başarım tamamlandı`
              }</p>
            </div>
          </div>
          <div class="ach-hero-metrics">
            <strong class="ach-hero-count">${earnedCount} / ${totalCount}</strong>
            <span class="ach-hero-pct">%${pct}</span>
          </div>
        </div>
        <div class="ach-hero-progress" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Başarım ilerlemesi %${pct}">
          <div class="ach-hero-progress-fill" style="width:${pct}%"></div>
        </div>
      </div>
    </div>

    <div class="panel-section">
      <div class="ach-filter-bar" role="group" aria-label="Başarım filtresi">
        <button
          type="button"
          class="ach-filter-btn ${ctx.achFilter === 'all' ? 'is-active' : ''}"
          data-action="set-ach-filter"
          data-filter="all"
          aria-pressed="${ctx.achFilter === 'all' ? 'true' : 'false'}"
        >Tümü (${totalCount})</button>
        <button
          type="button"
          class="ach-filter-btn ${ctx.achFilter === 'earned' ? 'is-active' : ''}"
          data-action="set-ach-filter"
          data-filter="earned"
          aria-pressed="${ctx.achFilter === 'earned' ? 'true' : 'false'}"
        >Kazanılan (${earnedCount})</button>
        <button
          type="button"
          class="ach-filter-btn ${ctx.achFilter === 'locked' ? 'is-active' : ''}"
          data-action="set-ach-filter"
          data-filter="locked"
          aria-pressed="${ctx.achFilter === 'locked' ? 'true' : 'false'}"
        >Kilitli (${lockedCount})</button>
      </div>
      <div class="ach-list" data-card-id="achievements-list">${cardsHtml}</div>
    </div>
  `;
}

function buildVehicleCatalogSection(ctx: TabRenderContext): string {
  const discovered = new Set(ctx.state.rareLooks3d ?? []);
  const regs = Array.isArray(ctx.state.regulars3d) ? ctx.state.regulars3d : [];
  const rareChips = RARE_LOOKS.map((r) => {
    const unlocked = discovered.has(r.id);
    return `
      <div class="rare-look-chip ${unlocked ? 'is-unlocked' : 'is-locked'}" data-rare-id="${r.id}">
        <span class="rare-look-swatch" style="background:#${r.paint.toString(16).padStart(6, '0')}"></span>
        <div class="rare-look-info">
          <strong>${unlocked ? escapeHtml(r.name) : '???'}</strong>
          <span>${unlocked ? escapeHtml(r.description) : '3D istasyonda nadir keşif (%2)'}</span>
        </div>
      </div>
    `;
  }).join('');
  const regRows = regs.map((r) => `
    <details class="regular-pill">
      <summary>${escapeHtml(r.name)} · ${escapeHtml(r.plate)} · ${loyaltyLevel(r.loyalty)} (${r.loyalty}/100)</summary>
      <p>${r.visits} ziyaret · Son geliş ${r.lastDay}. gün · v1.8 sonrası yakıt harcaması ${Math.round(r.spent).toLocaleString('tr-TR')} TL</p>
      ${r.recent.slice().reverse().map(v => '<p>' + v.day + '. gün · ' + visitLabel(v) + '</p>').join('') || '<p>Yeni ziyaret bekleniyor.</p>'}
    </details>
  `).join('');

  return `
    ${ctx.gallery.render(ctx.state)}
    <div class="panel-section rare-3d-section" data-card-id="rare-looks-3d">
      <div class="section-row">
        <h2 class="section-title">${iconSvg('sparkles', 15)} 3D Nadir Keşifler (${discovered.size}/${RARE_LOOKS.length})</h2>
        <span class="section-hint">Gerçek istasyon ziyaretlerinde açılır</span>
      </div>
      <div class="rare-look-grid">${rareChips}</div>
      ${
        regs.length > 0
          ? `
        <div class="regulars-3d-strip">
          <span class="section-hint">Kalıcı Müdavimler (${regs.length}/${MAX_REGULARS}):</span>
          <p class="section-hint">Tam dolum +5, yardımlı dolum +8, uzun bekleme −5, eksik yakıt −8. Sadık müşterilerin tekrar seçilme şansı artar.</p>
          <div class="regulars-pills">${regRows}</div>
        </div>
      `
          : ''
      }
    </div>
  `;
}
