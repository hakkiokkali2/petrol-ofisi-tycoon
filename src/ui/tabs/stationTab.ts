import {
  iconSvg,
} from '../../assets/svgIcons';
import {
  isBuyToPlaceEligible,
} from '../../game/three/buyPlacement';
import {
  AD_BUDGET_TIERS,
  CAMPAIGN_LIST,
  FUEL_MARKET_TIERS,
  FUEL_TYPES,
  FUEL_TYPE_LIST,
  INVESTMENT_UPGRADES,
  LOYALTY_TIERS,
  OFFICE_LEVEL_DEFS,
  OFFICE_MAX_LEVEL,
  PRICING_POLICIES,
  STATION_EXPANSIONS,
  STATION_UPGRADES,
  getOfficeLevelDef,
} from '../../core/config';
import {
  canBuyInvestment,
  canBuyOfficeUpgrade,
  canExpandStation,
  getAvailableContracts,
  getCorporateFleetOffers,
  getFuelRetailPrice,
  getMaxFuelCapacity,
  getOfficeUpgradeCost,
  getRequiredOfficeLevelForExpansion,
  getRequiredOfficeLevelForInvestment,
  getRequiredOfficeLevelForPump,
  getRequiredOfficeLevelForStationUpgrade,
  getTankerRefillQuote,
  getTotalActiveFuelingLanes,
  getUpgradeCost,
  isDualSideFuelingUnlocked,
  isGodMode,
  isHeavyTruckBayUnlocked,
} from '../../core/economy';
import {
  escapeHtml,
  formatDuration,
  formatLiters,
  formatPriceDecimal,
  formatRateTL,
  formatTL,
} from '../../core/format';
import type {
  FuelType,
  PricingPolicy,
} from '../../core/types';
import {
  renderFuelMarketChartSvg,
} from '../incomeChart';
import { type TabRenderContext, isSplitWest, buildParkingLotCard, buildAirWaterCard } from './shared';

export function buildStationTab(ctx: TabRenderContext): string {
  const expCheck = canExpandStation(ctx.state);
  const officeCheck = canBuyOfficeUpgrade(ctx.state);
  const comp = ctx.state.competitor;

  const subTabBarHtml = `
    <div class="subtab-bar" role="tablist" aria-label="İstasyon alt sekmeleri">
      <button
        type="button"
        class="subtab-btn ${ctx.stationSubTab === 'ops' ? 'is-active' : ''}"
        role="tab"
        aria-selected="${ctx.stationSubTab === 'ops' ? 'true' : 'false'}"
        data-action="set-station-subtab"
        data-subtab="ops"
      >
        ${iconSvg('ops', 14)}
        <span>Operasyon</span>
      </button>
      <button
        type="button"
        class="subtab-btn ${ctx.stationSubTab === 'growth' ? 'is-active' : ''}"
        role="tab"
        aria-selected="${ctx.stationSubTab === 'growth' ? 'true' : 'false'}"
        data-action="set-station-subtab"
        data-subtab="growth"
      >
        ${iconSvg('growth', 14)}
        <span>Gelişim</span>
        ${expCheck.canExpand || officeCheck.ok ? '<span class="subtab-dot is-gold" aria-hidden="true"></span>' : ''}
      </button>
      <button
        type="button"
        class="subtab-btn ${ctx.stationSubTab === 'market' ? 'is-active' : ''}"
        role="tab"
        aria-selected="${ctx.stationSubTab === 'market' ? 'true' : 'false'}"
        data-action="set-station-subtab"
        data-subtab="market"
      >
        ${iconSvg('marketTab', 14)}
        <span>Pazar</span>
        ${comp.priceWarActive ? '<span class="subtab-dot is-alert" aria-hidden="true"></span>' : ''}
      </button>
    </div>
  `;

  if (ctx.stationSubTab === 'ops') {
    return `${subTabBarHtml}${buildStationOpsSubTab(ctx)}`;
  }
  if (ctx.stationSubTab === 'growth') {
    return `${subTabBarHtml}${buildStationGrowthSubTab(ctx)}`;
  }
  return `${subTabBarHtml}${buildStationMarketSubTab(ctx)}`;
}

function buildStationOpsSubTab(ctx: TabRenderContext): string {
  const maxFuel = Math.max(1, getMaxFuelCapacity(ctx.state));
  const isDiscount = ctx.state.activeEvent?.id === 'tanker_discount';
  const allQuote = getTankerRefillQuote(ctx.state, 'all');

  const policiesHtml = (['economic', 'balanced', 'premium'] as PricingPolicy[])
    .map((pid) => {
      const p = PRICING_POLICIES[pid];
      const active = ctx.state.pricingPolicy === pid;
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
    const stock = ctx.state.fuels[ft];
    const pct = Math.max(0, Math.min(100, (stock / maxFuel) * 100));
    const isLow = pct < 22;
    const tier = ctx.state.marketTiers[ft];
    const market = FUEL_MARKET_TIERS[tier];
    const trendIcon = market.trend === 'down' ? 'trendDown' : market.trend === 'up' ? 'trendUp' : 'trendFlat';
    const retailPrice = getFuelRetailPrice(ctx.state, ft);
    const quote = getTankerRefillQuote(ctx.state, ft);
    const canRefill = !ctx.state.tankerActive && quote.affordableLiters > 0;
    const isTargetActive =
      ctx.state.tankerActive && (ctx.state.tankerFuelTarget === ft || ctx.state.tankerFuelTarget === 'all');

    let btnText = 'Dolu';
    let btnClass = 'btn-secondary';
    if (isTargetActive) {
      btnText = ctx.state.tankerStage === 'refilling' ? 'Doluyor' : 'Yolda';
      btnClass = 'is-active';
    } else if (ctx.state.tankerActive) {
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

  const allCanRefill = !ctx.state.tankerActive && allQuote.affordableLiters > 0;
  const allBtnText = ctx.state.tankerActive
    ? ctx.state.tankerStage === 'refilling'
      ? 'Tanker Dolum Yapıyor...'
      : 'Tanker Yolda...'
    : allQuote.affordableLiters > 0
      ? allQuote.isEmergencyFree
        ? `Acil Tüm Depolar (+${allQuote.affordableLiters} L)`
        : `Tüm Depoları Doldur (+${allQuote.affordableLiters} L • ${formatTL(allQuote.actualCost)})`
      : allQuote.missingLiters < 15
        ? 'Tüm Depolar Dolu'
        : `Tüm Depolar • Yetersiz (${formatTL(allQuote.fullCost)})`;

  const activeContract = ctx.state.activeContract;
  const availableContracts = getAvailableContracts(ctx.state);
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
    : ctx.state.contractBuffSec > 0
      ? `
        <div class="contract-buff-banner">
          ${iconSvg('flame', 15)}
          <span>Kontrat Bonusu +%25 • <strong data-bind="contract-buff-timer">${Math.ceil(ctx.state.contractBuffSec)}sn</strong></span>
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
      ${renderFuelMarketChartSvg(ctx.state.marketHistory)}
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

function buildStationGrowthSubTab(ctx: TabRenderContext): string {
  const god = isGodMode(ctx.state);
  const officeLevel = Math.max(1, Math.min(OFFICE_MAX_LEVEL, Math.floor(ctx.state.officeLevel ?? 1)));
  const officeDef = getOfficeLevelDef(officeLevel);
  const officeCheck = canBuyOfficeUpgrade(ctx.state);
  const nextOfficeDef = officeCheck.next;
  const officeCost = getOfficeUpgradeCost(officeLevel);
  const officePct =
    nextOfficeDef && officeCost > 0
      ? god
        ? 100
        : Math.max(0, Math.min(100, (ctx.state.cash / officeCost) * 100))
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

  const expCheck = canExpandStation(ctx.state);
  const curExp = expCheck.current;
  const nextExp = expCheck.next;
  const expReqOffice = nextExp
    ? (expCheck.requiredOfficeLevel ?? getRequiredOfficeLevelForExpansion(nextExp.tier))
    : 1;
  const expOfficeLocked = !god && Boolean(nextExp && (expCheck.officeLocked || officeLevel < expReqOffice));
  const expPct = nextExp
    ? god
      ? 100
      : Math.max(0, Math.min(100, (ctx.state.cash / Math.max(1, nextExp.cost)) * 100))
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
    ${`<details id="expansion-section" class="capacity-details">
      <summary>Saha Kapasitesi · Sv.${curExp.tier}/4</summary>` }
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
          <span>Aktif Şerit: <strong>${getTotalActiveFuelingLanes(ctx.state)}</strong></span>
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
                <span class="expansion-progress-text">${formatTL(Math.min(ctx.state.cash, nextExp.cost))} / ${formatTL(nextExp.cost)}</span>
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
    ${"</details>"}
  `;

  const officeSectionHtml = `
    <div id="office-section" class="panel-section">
      <div class="section-row">
        <h2 class="section-title">${iconSvg('building', 15)} Yönetim Ofisi</h2>
        <span class="section-hint">Sv.${officeLevel}/${OFFICE_MAX_LEVEL} • Ana Merkez</span>
      </div>
      <article class="office-hq-card ${officeCheck.ok ? 'is-ready' : ''} ${officeCheck.isMax ? 'is-maxed' : ''}" data-card-id="office-hq" data-max-level="5">
        <p class="card-desc" data-service-status="office"></p>
        <button type="button" class="open-service" data-action="service-center">Otomotiv · Servis Merkezi ↗</button>
        <div class="office-hq-top">
          <div class="office-hq-title-wrap">
            <span class="office-hq-badge">${iconSvg('crown', 12)} Sv.${officeLevel}/${OFFICE_MAX_LEVEL} • ${escapeHtml(officeDef.name)}</span>
          </div>
          <div class="expansion-stepper office-stepper" aria-label="Yönetim Ofisi Sv.${officeLevel} / ${OFFICE_MAX_LEVEL}">
            ${officeStepperHtml}
          </div>
        </div>

        <p class="card-desc office-hq-desc">${escapeHtml(isSplitWest(ctx.state) && officeLevel === 3 ? 'Bölgesel tesis büyümesini yöneten iki katlı yönetim binası.' : officeDef.description)}</p>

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
                .filter(u => !isSplitWest(ctx.state) || u !== "Arka Arazi Satın Alma Kilidi")
                .map((u) => `<span class="office-unlock-pill">${iconSvg('check', 11)} ${escapeHtml(u)}</span>`)
                .join('')}
            </div>
            <div class="expansion-action-row">
              <div class="expansion-progress-wrap">
                <div class="fuel-bar-track expansion-bar-track">
                  <div class="fuel-bar-fill ${officeCheck.ok ? 'tone-ok' : 'tone-gold'}" style="width:${officePct.toFixed(1)}%"></div>
                </div>
                <span class="expansion-progress-text">${formatTL(Math.min(ctx.state.cash, officeCost))} / ${formatTL(officeCost)}</span>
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
        ${expansionSectionHtml}
      </article>
    </div>
  `;

  const dualSideUnlocked = isDualSideFuelingUnlocked(ctx.state);
  const heavyTruckUnlocked = isHeavyTruckBayUnlocked(ctx.state);
  const expMaxPumps = curExp.maxPumps;
  const stationCardsHtml = STATION_UPGRADES.map((def) => {
    if (def.id === 'parkingLot') {
      return buildParkingLotCard(ctx.state, 'station');
    }
    if (def.id === 'airWater') {
      return buildAirWaterCard(ctx.state, 'station');
    }
    const lvl = ctx.state.upgrades[def.id];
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
    const canBuy = !maxed && (god || (!officeLocked && !cappedByExpansion && ctx.state.cash >= cost));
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
          ${def.id === 'pumps' && ctx.faultyPump >= 0
            ? '<button type="button" class="buy-btn can-buy" data-action="repair-pump">Pompa ' + (ctx.faultyPump + 1) + ' · Onar</button>' : ''}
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
          class="buy-btn ${!maxed && !officeLocked && !cappedByExpansion && isBuyToPlaceEligible(ctx.state, 'station', def.id) ? 'buy-btn-stacked ' : ''}${maxed ? 'is-maxed' : canBuy ? 'can-buy' : ''}"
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
                  : isBuyToPlaceEligible(ctx.state, 'station', def.id)
                    ? `<span class="buy-btn-label">Konum Seç</span><span class="buy-btn-cost">${formatTL(cost)}</span>`
                    : `<span>${formatTL(cost)}</span>`
          }
        </button>
      </article>
    `;
  }).join('');

  const investmentCardsHtml = INVESTMENT_UPGRADES.map((def) => {
    const lvl = ctx.state.investments[def.id] ?? 0;
    const maxed = lvl >= def.maxLevel;
    const invCheck = canBuyInvestment(ctx.state, def.id);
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
          class="buy-btn ${!maxed && !officeLocked && !tierLocked && isBuyToPlaceEligible(ctx.state, 'investment', def.id) ? 'buy-btn-stacked ' : ''}${maxed ? 'is-maxed' : canBuy ? 'can-buy' : ''}"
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
                  : isBuyToPlaceEligible(ctx.state, 'investment', def.id)
                    ? `<span class="buy-btn-label">Konum Seç</span><span class="buy-btn-cost">${formatTL(cost)}</span>`
                    : `<span>${formatTL(cost)}</span>`
          }
        </button>
      </article>
    `;
  }).join('');

  return `
    ${officeSectionHtml}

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

function buildStationMarketSubTab(ctx: TabRenderContext): string {
  const comp = ctx.state.competitor;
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
          const canLaunch = isGodMode(ctx.state) || ctx.state.cash >= cp.cost;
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

  const god = isGodMode(ctx.state);
  const loyaltyIdx = Math.max(0, Math.min(LOYALTY_TIERS.length - 1, Math.floor(ctx.state.loyalty.tier)));
  const curLoyalty = LOYALTY_TIERS[loyaltyIdx];
  const nextLoyalty = LOYALTY_TIERS[loyaltyIdx + 1] ?? null;
  const canUpgradeLoyalty = nextLoyalty !== null && (god || ctx.state.cash >= nextLoyalty.upgradeCost);

  return `
    <div id="competitor-section" class="panel-section">
      <div class="section-row">
        <h2 class="section-title">${iconSvg('megaphone', 15)} Rekabet ve Pazar Payı</h2>
        <span class="section-hint">Rakip: ${escapeHtml(comp.name)}</span>
      </div>
      <div class="competitor-card ${comp.priceWarActive ? 'is-war' : ''}">
        <div class="competitor-head">
          <div class="competitor-versus">
            <span class="competitor-you">${escapeHtml(ctx.state.stationName)} <strong data-bind="market-share-val">%${youShare.toFixed(1).replace('.', ',')}</strong></span>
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
        <span class="section-hint">${ctx.state.loyalty.members} kayıtlı üye</span>
      </div>
      <div class="loyalty-card">
        <div class="loyalty-main">
          <div class="loyalty-head">
            <span class="loyalty-tier-badge tier-${curLoyalty.tier}">${iconSvg('card', 13)} ${curLoyalty.label}</span>
            <span class="loyalty-members"><strong>${ctx.state.loyalty.members}</strong> Üye</span>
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

    ${buildCorporateSlaSection(ctx)}
  `;
}

function buildCorporateSlaSection(ctx: TabRenderContext): string {
  const sla = ctx.state.corporateSla;
  const active = sla?.active ?? null;
  const god = isGodMode(ctx.state);
  const officeLevel = Math.max(1, Math.min(OFFICE_MAX_LEVEL, Math.floor(ctx.state.officeLevel ?? 1)));
  const fuelNames: Record<FuelType, string> = { benzin: 'Benzin', dizel: 'Dizel', lpg: 'LPG' };

  let bodyHtml = '';
  if (active) {
    const pct = Math.min(100, Math.round((active.servedToday / Math.max(1, active.dailyQuota)) * 100));
    const outageWarn = active.fuelOutageSecToday > active.maxFuelOutageSec * 0.6;
    bodyHtml = `
      <article class="corp-sla-active-card" data-card-id="corporate-sla-active">
        <div class="corp-sla-head">
          <div>
            <strong>${escapeHtml(active.partnerName)}</strong>
            <span class="corp-sla-meta">Kalan: ${active.daysRemaining}/${active.daysTotal} gün · Yakıt: ${fuelNames[active.fuelType]}</span>
          </div>
          <span class="corp-sla-badge ${active.servedToday >= active.dailyQuota ? 'is-ok' : ''}">
            ${active.servedToday}/${active.dailyQuota} Araç
          </span>
        </div>
        <div class="fuel-bar-track">
          <div class="fuel-bar-fill ${active.servedToday >= active.dailyQuota ? 'tone-ok' : 'tone-gold'}" style="width:${pct}%"></div>
        </div>
        <div class="corp-sla-kpis">
          <span>Günlük Prim: <strong>+${formatTL(active.rewardPerDay)}</strong></span>
          <span>Final Bonusu: <strong>+${formatTL(active.completionBonus)}</strong></span>
          <span class="${outageWarn ? 'is-warn' : ''}">Kesinti: <strong>${Math.round(active.fuelOutageSecToday)}/${active.maxFuelOutageSec}sn</strong></span>
          <span>İhlal: <strong>${active.slaViolations}/2</strong></span>
        </div>
        <div class="corp-sla-foot">
          <span class="section-hint">Sözleşmeli araçlar düzenli gelir ve +%12 kart primi bırakır.</span>
          <button type="button" class="btn btn-secondary corp-sla-cancel-btn" data-action="cancel-corporate-sla">Feshet</button>
        </div>
      </article>
    `;
  } else {
    const offers = getCorporateFleetOffers(ctx.state);
    const cardsHtml = offers
      .map((offer) => {
        const locked = !god && officeLevel < offer.requiredOfficeLevel;
        return `
          <article class="corp-offer-card ${locked ? 'is-locked' : ''}" data-card-id="corp-offer-${offer.id}">
            <div class="corp-offer-top">
              <span class="card-icon card-icon-cyan">${iconSvg(offer.icon, 18)}</span>
              <div class="corp-offer-info">
                <div class="card-head">
                  <h3>${escapeHtml(offer.partnerName)}</h3>
                  <span class="level-tag">${offer.daysTotal} Gün</span>
                </div>
                <p class="card-desc">${escapeHtml(offer.tagline)}</p>
              </div>
            </div>
            <div class="corp-offer-stats">
              <span>Kota: <strong>${offer.dailyQuota}/gün</strong> (${fuelNames[offer.fuelType]})</span>
              <span>Prim: <strong>+${formatTL(offer.rewardPerDay)}/gün</strong></span>
              <span>Final: <strong>+${formatTL(offer.completionBonus)}</strong></span>
              <span>Ceza: <strong>-${formatTL(offer.penaltyPerDay)}</strong></span>
            </div>
            <button
              type="button"
              class="btn ${locked ? 'btn-secondary' : 'btn-primary'} corp-sign-btn"
              data-action="sign-corporate-sla"
              data-id="${offer.id}"
              ${locked ? 'disabled' : ''}
            >
              ${locked ? `Ofis Sv.${offer.requiredOfficeLevel} Gerekli` : 'Sözleşme İmzala'}
            </button>
          </article>
        `;
      })
      .join('');
    bodyHtml = `<div class="corp-offer-grid">${cardsHtml}</div>`;
  }

  const lastS = sla?.lastSettlement;
  const lastHtml = lastS
    ? `<div class="corp-last-settlement ${lastS.passed ? 'is-pass' : 'is-fail'}">Son Z-Raporu (Gün ${lastS.dayNumber}): ${escapeHtml(lastS.partnerName)} · ${lastS.passed ? `Başarılı (+${formatTL(lastS.cashDelta)})` : `İhlal (${lastS.cashDelta < 0 ? '-' : ''}${formatTL(Math.abs(lastS.cashDelta))})`}</div>`
    : '';

  return `
    <div id="corporate-sla-section" class="panel-section">
      <div class="section-row">
        <h2 class="section-title">${iconSvg('clipboard', 15)} Kurumsal Filo &amp; Yakıt Kartı (SLA)</h2>
        <span class="section-hint">Tamamlanan: ${sla?.completedCount ?? 0}</span>
      </div>
      ${lastHtml}
      ${bodyHtml}
    </div>
  `;
}
