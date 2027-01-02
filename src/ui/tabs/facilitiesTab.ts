import {
  westParcelCost,
} from "../../core/economy";
import {
  iconSvg,
} from '../../assets/svgIcons';
import {
  isBuyToPlaceEligible,
} from '../../game/three/buyPlacement';
import {
  getDecorationPreviewDataUrl,
} from '../../assets/decorPreviews';
import {
  DECORATION_DEFS,
  DECORATION_IDS,
  DECOR_SLOT_DEFS,
  DECOR_SLOT_IDS,
  EAST_WING_REQUIRED_OFFICE_LEVEL,
  EAST_WING_UNLOCK_COST,
  FACILITY_PRICE_POLICIES,
  FACILITY_UPGRADES,
  HOSPITALITY_FACILITY_DEFS,
  HOSPITALITY_FACILITY_IDS,
  OFFICE_MAX_LEVEL,
  REAR_FACILITY_IDS,
  REAR_FACILITY_UPGRADES,
  REAR_LAND_COST,
  REAR_LAND_REQUIRED_OFFICE,
  SUPPLY_DEFS,
  SUPPLY_IDS,
  getFacilitySubUpgradesFor,
} from '../../core/config';
import {
  canBuyEastWing,
  canBuyHospitalityUpgrade,
  canBuyRearFacilityUpgrade,
  canBuyRearLand,
  canUpgradeTruckPark,
  getDecorationStarBonus,
  getDinerOrderPayout,
  getFacilityIncomePerMinute,
  getFacilitySubUpgradeCost,
  getHelipadVipPayout,
  getHospitalityUpgradeCost,
  getMotelCapacity,
  getMotelNightlyRate,
  getRearFacilityCost,
  getRequiredOfficeLevelForFacilityLevel,
  getRequiredOfficeLevelForRearFacilityLevel,
  getSupplyOrderQuote,
  getTruckParkCapacity,
  getTruckParkNightMultiplier,
  getUpgradeCost,
  isDecorSlotUnlocked,
  isGodMode,
  isSupplyEmpty,
  isTruckParkUnlocked,
} from '../../core/economy';
import {
  escapeHtml,
  formatTL,
} from '../../core/format';
import type {
  DecorZone,
  FacilityId,
  FacilityPriceTier,
  HospitalityFacilityId,
  RearFacilityId,
} from '../../core/types';
import { type TabRenderContext, isSplitWest, buildParkingLotCard, buildAirWaterCard } from './shared';

export function buildFacilitiesTab(ctx: TabRenderContext): string {
  const splitWest = isSplitWest(ctx.state);
  const parallel = ctx.state.westLayout === 'parallel';
  const rearName = parallel ? 'Yol Kenarı' : splitWest ? 'Kuzey parseli' : 'Arka Arazi';
  if (ctx.selectedShopId) {
    if ((ctx.state.facilities[ctx.selectedShopId] ?? 0) >= 1) {
      return buildShopDetailView(ctx, ctx.selectedShopId);
    }
    ctx.selectedShopId = null;
  }

  const officeLevel = Math.max(1, Math.min(OFFICE_MAX_LEVEL, Math.floor(ctx.state.officeLevel ?? 1)));

  const god = isGodMode(ctx.state);
  const cardsHtml = FACILITY_UPGRADES.map((def) => {
    const lvl = Math.max(0, Math.floor(ctx.state.facilities[def.id] ?? 0));
    const maxed = lvl >= def.maxLevel;
    const cost = getUpgradeCost(def, lvl);
    const isNew = lvl === 0;
    const rearLandLocked = !god && def.id === 'evCharger' && isNew && !ctx.state.rearLandUnlocked;
    const reqOffice = !maxed ? getRequiredOfficeLevelForFacilityLevel(lvl + 1) : 1;
    const officeLocked = !god && !maxed && !rearLandLocked && officeLevel < reqOffice;
    const canBuy = !maxed && (god || (!rearLandLocked && !officeLocked && ctx.state.cash >= cost));

    if (isNew) {
      return `
        <article class="upgrade-card ${rearLandLocked || officeLocked ? 'is-expansion-capped' : ''}" data-card-id="facility-${def.id}" data-max-level="${def.maxLevel}">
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
                ? `<div class="office-gate-pill is-rear-lock">${iconSvg('expand', 11)} <span>${rearName} Gerekli</span></div>`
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
                ? `<span class="buy-btn-label">${rearName}</span><span class="buy-btn-cost">Gerekli</span>`
                : officeLocked
                  ? `<span class="buy-btn-label">Ofis Sv.${reqOffice}</span><span class="buy-btn-cost">Gerekli</span>`
                  : `<span class="buy-btn-label">${isBuyToPlaceEligible(ctx.state, 'facility', def.id) ? 'Konum Seç' : 'İnşa Et'}</span><span class="buy-btn-cost">${formatTL(cost)}</span>`
            }
          </button>
        </article>
      `;
    }

    const perMin = getFacilityIncomePerMinute(ctx.state, def.id);
    const tier: FacilityPriceTier = ctx.state.facilityPricing?.[def.id] ?? 'normal';
    const policy = FACILITY_PRICE_POLICIES[tier] ?? FACILITY_PRICE_POLICIES.normal;
    const subDefs = getFacilitySubUpgradesFor(def.id);
    const subTotal = subDefs.reduce(
      (sum, sub) => sum + Math.max(0, Math.min(sub.maxLevel, Math.floor(ctx.state.facilitySubUpgrades?.[sub.id] ?? 0))),
      0
    );
    const subMaxTotal = subDefs.reduce((sum, sub) => sum + sub.maxLevel, 0);

    return `
      <article class="upgrade-card facility-built-card is-built ${officeLocked ? 'is-expansion-capped' : ''}" data-card-id="facility-${def.id}" data-max-level="${def.maxLevel}">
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

  const parkingCardHtml = buildParkingLotCard(ctx.state, 'facility');
  const airWaterCardHtml = buildAirWaterCard(ctx.state, 'facility');

  const rearIconMap: Record<RearFacilityId, string> = {
    fuelSilo: 'reserve',
    driverRest: 'lounge',
    detailGarage: 'detailer',
    greenPark: 'sparkles',
  };

  const parcelCard = (north: boolean) => {
    const cost = westParcelCost(ctx.state, north);
    const blocked = parallel && !north && !ctx.state.rearLandUnlocked;
    const owned = north ? ctx.state.rearLandUnlocked : ctx.state.westSouthUnlocked;
    if (owned) return '';
    return `<article class="rear-land-banner" data-card-id="${north ? 'rear-land-unlock' : 'south-land-unlock'}">
      <h3 class="rear-land-title">${parallel ? (north ? '1 · Yol Kenarı' : '2 · Arka') : north ? 'Kuzey' : 'Güney'} parseli · %50</h3>
      <p class="rear-land-desc">${blocked ? 'Önce Yol Kenarı parselini satın al.' : parallel ? (north ? 'Yol boyunca ilk inşaat alanını açar.' : 'Alanı arka sınıra kadar genişletir.') : north ? 'Arka araziyi açar. EV şarj ve arka tesisler için gereklidir.' : 'Yeni pompalar ve tesisler için bağımsız inşaat alanı.'}</p>
      <button class="btn btn-gold rear-land-buy-btn" data-action="buy-west-${north ? 'north' : 'south'}"
        ${!blocked && (god || ctx.state.cash >= cost) ? '' : 'disabled'}>Satın al · ${formatTL(cost)}</button>
    </article>`;
  };
  let rearLandSectionContentHtml = '';
  if (splitWest && !ctx.state.rearLandUnlocked) {
    rearLandSectionContentHtml = parcelCard(true);
  } else if (!ctx.state.rearLandUnlocked) {
    const rearCheck = canBuyRearLand(ctx.state);
    const rearOfficeLocked = !god && officeLevel < REAR_LAND_REQUIRED_OFFICE;
    const rearPct = god ? 100 : Math.max(0, Math.min(100, (ctx.state.cash / Math.max(1, REAR_LAND_COST)) * 100));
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
          Dükkanların arkasındaki geniş araziyi satın al: Gerçekçi yan yana EV Şarj İstasyonları, Güneş Çiftliği ve 4 yeni tesisin kilidini açar.
        </p>
        <div class="rear-land-highlights">
          <span class="expansion-hl-chip">${iconSvg('ev', 11)} EV Hızlı Şarj</span>
          <span class="expansion-hl-chip">${iconSvg('reserve', 11)} Ana Yakıt Silosu</span>
          <span class="expansion-hl-chip">${iconSvg('lounge', 11)} TIR Dinlenme</span>
          <span class="expansion-hl-chip">${iconSvg('detailer', 11)} VIP Detay Garajı</span>
          <span class="expansion-hl-chip">${iconSvg('sparkles', 11)} Yeşil Park</span>
        </div>
        <div class="expansion-action-row">
          <div class="expansion-progress-wrap">
            <div class="fuel-bar-track expansion-bar-track">
              <div class="fuel-bar-fill ${rearCheck.ok ? 'tone-ok' : 'tone-gold'}" style="width:${rearPct.toFixed(1)}%"></div>
            </div>
            <span class="expansion-progress-text">${formatTL(Math.min(ctx.state.cash, REAR_LAND_COST))} / ${formatTL(REAR_LAND_COST)}</span>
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
  }
  {
    const rearCardsHtml = REAR_FACILITY_IDS.map((rid) => {
      const def = REAR_FACILITY_UPGRADES.find((u) => u.id === rid);
      if (!def) return '';
      const check = canBuyRearFacilityUpgrade(ctx.state, rid);
      const lvl = check.level;
      const maxed = lvl >= def.maxLevel;
      const reqOffice = !maxed ? getRequiredOfficeLevelForRearFacilityLevel(lvl + 1) : 3;
      const officeLocked = !god && !maxed && officeLevel < reqOffice;
      const cost = getRearFacilityCost(rid, lvl);
      const canBuy = check.ok;
      const iconName = rearIconMap[rid] ?? 'building';
      return `
        <article class="upgrade-card rear-facility-card ${lvl > 0 ? 'is-built' : ''} ${officeLocked ? 'is-expansion-capped' : ''}" data-card-id="rear-${def.id}" data-max-level="${def.maxLevel}">
          <div class="card-icon card-icon-emerald">${iconSvg(iconName, 21)}</div>
          <div class="card-info">
            <div class="card-head">
              <h3>${escapeHtml(def.name)}</h3>
              <span class="level-tag">Sv.${lvl}/${def.maxLevel}</span>
            </div>
            ${def.id==="detailGarage"&&lvl>0?`<p class="card-desc" data-service-status="vip"></p><button type="button" class="open-service" data-action="service-center">Otomotiv · Servis Merkezi ↗</button>`:""}
            ${!god && !ctx.state.rearLandUnlocked ? `<div class="office-gate-pill">Kilitli · ${rearName} gerekli · ${formatTL(cost)}</div>` : ''}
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
                  : `<span class="buy-btn-label">${lvl === 0 ? 'Konum Seç' : 'Yükselt'}</span><span class="buy-btn-cost">${formatTL(cost)}</span>`
            }
          </button>
        </article>
      `;
    }).join('');
    rearLandSectionContentHtml += `<div class="cards-grid">${rearCardsHtml}</div>`;
  }

  // v19.0 Live Supply Chain Panel
  const clerkLvl = Math.max(0, Math.floor(ctx.state.staff?.warehouseClerk ?? 0));
  const supplyRowsHtml = SUPPLY_IDS.map((sid) => {
    const sDef = SUPPLY_DEFS[sid];
    const pct = god ? 100 : Math.max(0, Math.min(100, Math.round(ctx.state.supplies?.[sid] ?? 100)));
    const tone = god || pct >= 50 ? 'tone-ok' : pct >= 20 ? 'tone-warn' : 'tone-danger';
    const quote = getSupplyOrderQuote(ctx.state, sid);
    const canOrder = !ctx.state.supplyTruckActive && !god && quote.missing >= 1 && ctx.state.cash >= quote.cost;
    const btnText = ctx.state.supplyTruckActive
      ? 'Yolda'
      : god
        ? 'GOD'
        : quote.missing < 1
          ? 'Dolu'
          : formatTL(quote.cost);
    const isBuilt =
      sid === 'marketStock'
        ? (ctx.state.facilities.market ?? 0) >= 1
        : sid === 'cafeStock'
          ? (ctx.state.facilities.highwayCafe ?? 0) >= 1
          : (ctx.state.hospitality?.diner ?? 0) >= 1;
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

  const allSupplyQuote = getSupplyOrderQuote(ctx.state, 'all');
  const canOrderAllSupply =
    !ctx.state.supplyTruckActive && !god && allSupplyQuote.missing >= 1 && ctx.state.cash >= allSupplyQuote.cost;
  const allSupplyBtnText = ctx.state.supplyTruckActive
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
        <span class="section-hint">${ctx.state.supplyTruckActive ? 'Kamyonet yolda' : 'Market, Kafe & Lokanta stokları'}</span>
      </div>
      <article class="supply-chain-card" data-card-id="supply-chain-panel">
        ${
          clerkLvl >= 1
            ? `
          <div class="supply-clerk-badge">
            ${iconSvg('check', 13)}
            <span>Depo Görevlisi Sv.${clerkLvl} • %25 altında otomatik ikmal • -%${clerkLvl * 6} toptan indirim</span>
          </div>
        `
            : ''
        }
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
  if (!ctx.state.eastWingUnlocked) {
    const eastCheck = canBuyEastWing(ctx.state);
    const needsRear = !god && !ctx.state.rearLandUnlocked;
    const needsOffice = !god && officeLevel < EAST_WING_REQUIRED_OFFICE_LEVEL;
    const eastLocked = needsRear || needsOffice;
    const eastPct = god
      ? 100
      : Math.max(0, Math.min(100, (ctx.state.cash / Math.max(1, EAST_WING_UNLOCK_COST)) * 100));
    const lockBadgeHtml = needsRear
      ? `<span class="office-gate-pill is-rear-lock">${iconSvg('expand', 11)} ${rearName} Gerekli</span>`
      : needsOffice
        ? `<span class="office-gate-pill">${iconSvg('building', 11)} Ofis Sv.${EAST_WING_REQUIRED_OFFICE_LEVEL} Gerekli</span>`
        : `<span class="office-unlock-pill">${iconSvg('check', 11)} Koşullar Hazır</span>`;
    const btnLabel = needsRear
      ? rearName + ' Gerekli'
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
            <span class="expansion-progress-text">${formatTL(Math.min(ctx.state.cash, EAST_WING_UNLOCK_COST))} / ${formatTL(EAST_WING_UNLOCK_COST)}</span>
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
  {
    const hCards = HOSPITALITY_FACILITY_IDS.map((hid) => {
      const def = HOSPITALITY_FACILITY_DEFS[hid];
      const check = canBuyHospitalityUpgrade(ctx.state, hid);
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
            : `Oda: ${getMotelCapacity(ctx.state)} • Gece Ücreti: ${formatTL(getMotelNightlyRate(ctx.state))}`;
      } else if (hid === 'diner') {
        const dinerEmpty = isSupplyEmpty(ctx.state, 'dinerStock');
        liveSummary =
          lvl === 0
            ? 'İnşa Edilmedi • 7/24 Drive-Thru sipariş geliri'
            : dinerEmpty
              ? `Sipariş: ${formatTL(getDinerOrderPayout(ctx.state))} • Stok Yok`
              : `Sipariş: ${formatTL(getDinerOrderPayout(ctx.state))} • +₺${lvl * 185}/sn`;
      } else if (hid === 'helipad') {
        liveSummary =
          lvl === 0
            ? 'İnşa Edilmedi • VIP helikopter inişleri'
            : `VIP İniş: ${formatTL(getHelipadVipPayout(ctx.state))} • +%${lvl * 22} Motel`;
      }

      return `
        <article class="upgrade-card hospitality-card ${lvl > 0 ? 'is-built' : ''} ${officeLocked ? 'is-expansion-capped' : ''}" data-card-id="hospitality-${hid}" data-max-level="${def.maxLevel}">
          <div class="card-icon card-icon-gold">${iconSvg(iconName, 21)}</div>
          <div class="card-info">
            <div class="card-head">
              <h3>${escapeHtml(def.name)}</h3>
              <span class="level-tag">Sv.${lvl}/${def.maxLevel}</span>
            </div>
            ${!god && !ctx.state.eastWingUnlocked ? `<div class="office-gate-pill">Kilitli · Konaklama Plazası gerekli · ${formatTL(cost)}</div>` : ''}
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
                  : `<span class="buy-btn-label">${lvl === 0 ? 'Konum Seç' : 'Yükselt'}</span><span class="buy-btn-cost">${formatTL(cost)}</span>`
            }
          </button>
        </article>
      `;
    }).join('');
    hospitalityCardsHtml = `<div class="cards-grid">${hCards}</div>`;
  }

  const coreBuiltCount =
    FACILITY_UPGRADES.filter((u) => (ctx.state.facilities[u.id] ?? 0) >= 1).length +
    ((ctx.state.upgrades.parkingLot ?? 0) >= 1 ? 1 : 0) +
    ((ctx.state.upgrades.airWater ?? 0) >= 1 ? 1 : 0);
  const landBuiltCount =
    REAR_FACILITY_IDS.filter((id) => (ctx.state.rearFacilities[id] ?? 0) >= 1).length +
    HOSPITALITY_FACILITY_IDS.filter((id) => (ctx.state.hospitality?.[id] ?? 0) >= 1).length;
  const decorPlacedCount = DECOR_SLOT_IDS.filter((sid) => Boolean(ctx.state.decorations?.[sid])).length;
  const truckParkHtml = buildTruckParkSection(ctx);

  const groupTabs: Array<{ id: 'all' | 'core' | 'logistics' | 'land' | 'decor'; label: string }> = [
    { id: 'all', label: 'Tümü' },
    { id: 'core', label: `Yan Tesisler (${coreBuiltCount}/7)` },
    { id: 'logistics', label: 'Tedarik & Tır' },
    { id: 'land', label: `Arazi & Plaza (${landBuiltCount}/7)` },
    { id: 'decor', label: `Dekorasyon (${decorPlacedCount}/14)` },
  ];
  const groupBarHtml = `
    <div class="subtab-bar facilities-group-bar" role="tablist" aria-label="Tesis Grupları">
      ${groupTabs
        .map(
          (g) => `
        <button
          type="button"
          role="tab"
          class="subtab-btn ${ctx.facilitiesGroup === g.id ? 'is-active' : ''}"
          data-action="set-facilities-group"
          data-group="${g.id}"
          aria-selected="${ctx.facilitiesGroup === g.id ? 'true' : 'false'}"
        >${g.label}</button>
      `
        )
        .join('')}
    </div>
  `;

  const showCore = ctx.facilitiesGroup === 'all' || ctx.facilitiesGroup === 'core';
  const showLogistics = ctx.facilitiesGroup === 'all' || ctx.facilitiesGroup === 'logistics';
  const showLand = ctx.facilitiesGroup === 'all' || ctx.facilitiesGroup === 'land';
  const showDecor = ctx.facilitiesGroup === 'all' || ctx.facilitiesGroup === 'decor';

  return `
    ${groupBarHtml}
    ${
      showCore
        ? `
      <div class="panel-section facility-group-block" data-facility-group="core">
        <div class="section-row">
          <h2 class="section-title">Yan Tesisler &amp; Kompleks</h2>
          <span class="section-hint">Seviyeleri karşılaştırmak için bina görseline dokun</span>
        </div>
        <button type="button" class="open-service" data-action="service-center">Otomotiv · Servis Merkezi ↗</button>
        <div class="cards-grid">${cardsHtml}${parkingCardHtml}${airWaterCardHtml}</div>
      </div>
    `
        : ''
    }

    ${
      showLogistics
        ? `
      <div class="facility-group-block" data-facility-group="logistics">
        ${supplySectionHtml}
        ${truckParkHtml}
      </div>
    `
        : ''
    }

    ${
      showLand
        ? `
      <div class="facility-group-block" data-facility-group="land">
        <div id="rear-land-section" class="panel-section">
          <div class="section-row">
            <h2 class="section-title">${iconSvg('expand', 15)} ${splitWest ? 'Karşı Yaka' : 'Arka Arazi Kompleksi'}</h2>
            <span class="section-hint">${parallel ? 'Önce yol kenarı, ardından arka parsel' : splitWest ? 'İki bağımsız parsel' : ctx.state.rearLandUnlocked ? '4 tesis · 5 seviye' : `Ofis Sv.${REAR_LAND_REQUIRED_OFFICE} ile açılır`}</span>
          </div>
          ${splitWest && ctx.state.rearLandUnlocked ? parcelCard(false) : ''}
          ${rearLandSectionContentHtml}
          ${splitWest && !ctx.state.rearLandUnlocked ? parcelCard(false) : ''}
        </div>

        <div id="east-wing-section" class="panel-section">
          <div class="section-row">
            <h2 class="section-title">${iconSvg('crown', 15)} Konaklama &amp; Yaşam Plazası</h2>
            <span class="section-hint">${ctx.state.eastWingUnlocked ? '3 tesis · Otel ve lokanta 5, pist 3 seviye' : `${rearName} + Ofis Sv.${EAST_WING_REQUIRED_OFFICE_LEVEL}`}</span>
          </div>
          ${eastWingBannerHtml}
          ${hospitalityCardsHtml}
        </div>
      </div>
    `
        : ''
    }

    ${
      showDecor
        ? `
      <div class="facility-group-block" data-facility-group="decor">
        ${buildDecorShopSection(ctx)}
      </div>
    `
        : ''
    }
  `;
}

function buildTruckParkSection(ctx: TabRenderContext): string {
  const unlocked = isTruckParkUnlocked(ctx.state);
  const tp = ctx.state.truckPark;
  const check = canUpgradeTruckPark(ctx.state);
  const cap = getTruckParkCapacity(ctx.state);
  const nightMult = getTruckParkNightMultiplier(ctx.state);
  const isNight = ctx.state.dayTimeHours >= 20 || ctx.state.dayTimeHours < 6;
  const hasMeal =
    (ctx.state.eastWingUnlocked && (ctx.state.hospitality?.diner ?? 0) >= 1) ||
    (ctx.state.facilities?.highwayCafe ?? 0) >= 1;
  const hasService =
    (ctx.state.serviceCenter?.levels?.heavy ?? 0) >= 1 ||
    (ctx.state.facilities?.tireService ?? 0) >= 1;

  return `
    <div id="truck-park-section" class="panel-section">
      <div class="section-row">
        <h2 class="section-title">${iconSvg('truck', 15)} Tır Parkı &amp; Uzun Yol Lojistik Zinciri</h2>
        <span class="section-hint">${isNight ? `Gece Mola Bonusu (${nightMult.toFixed(2)}×)` : `Kapasite: ${cap} TIR`}</span>
      </div>
      <article class="truck-park-card ${unlocked ? 'is-unlocked' : 'is-locked'}" data-card-id="truck-park-panel">
        <div class="truck-park-top">
          <div>
            <strong>Uzun Yol Mola Kompleksi · Sv.${check.level}/${check.maxLevel}</strong>
            <p class="card-desc">
              ${
                unlocked
                  ? 'Gece ve gündüz gelen uzun yol TIR araçları dinlenme, sıcak yemek ve ağır vasıta kontrol zincirini birleştirerek kombo fatura bırakır.'
                  : 'Aktifleştirmek için Arazi & Plaza bölümünden TIR & Şoför Dinlenme tesisini veya Ağır Vasıta Peronunu aç.'
              }
            </p>
          </div>
          <span class="level-tag">${tp?.overnightActive ?? 0}/${cap} Molada</span>
        </div>
        <div class="truck-park-chains">
          <span class="truck-chain-chip ${unlocked ? 'is-on' : ''}">Park &amp; Duş</span>
          <span class="truck-chain-chip ${hasMeal ? 'is-on' : ''}">Lokanta / Kafe</span>
          <span class="truck-chain-chip ${hasService ? 'is-on' : ''}">Ağır Vasıta / Lastik</span>
          <span class="truck-chain-chip ${isNight ? 'is-night' : ''}">Gece ${nightMult.toFixed(2)}×</span>
        </div>
        <div class="truck-park-kpis">
          <span>Bugün: <strong>${tp?.todayTrucks ?? 0} TIR</strong></span>
          <span>Günlük Gelir: <strong>${formatTL(tp?.todayRevenue ?? 0)}</strong></span>
          <span>Toplam Kombo: <strong>${tp?.comboCompleted ?? 0}</strong></span>
        </div>
        ${
          check.nextDef
            ? `
          <div class="truck-park-upgrade-row">
            <div class="truck-park-next">
              <strong>Sonraki: ${escapeHtml(check.nextDef.name)}</strong>
              <span>${escapeHtml(check.nextDef.description)}</span>
            </div>
            <button
              type="button"
              class="btn ${check.ok ? 'btn-gold' : 'btn-secondary'}"
              data-action="upgrade-truck-park"
              ${!check.ok ? 'disabled' : ''}
            >
              ${check.ok ? `Yükselt (${formatTL(check.nextDef.cost)})` : escapeHtml(check.lockedReason ?? formatTL(check.nextDef.cost))}
            </button>
          </div>
        `
            : `<div class="supply-clerk-badge">${iconSvg('check', 13)} <span>Uluslararası Lojistik Merkezi Maksimum Seviyede</span></div>`
        }
      </article>
    </div>
  `;
}

function buildDecorShopSection(ctx: TabRenderContext): string {
  const god = isGodMode(ctx.state);
  const decorationsMap = ctx.state.decorations ?? {};
  const placedCount = DECOR_SLOT_IDS.filter((sid) => Boolean(decorationsMap[sid])).length;
  const starBonus = getDecorationStarBonus(ctx.state);
  const starBonusText = starBonus.toFixed(2).replace('.', ',');

  if (!DECOR_SLOT_DEFS[ctx.selectedDecorSlotId]) {
    ctx.selectedDecorSlotId = 'forecourt_sw_1';
  }
  const selectedSlot = DECOR_SLOT_DEFS[ctx.selectedDecorSlotId];
  const selectedSlotUnlocked = isDecorSlotUnlocked(ctx.state, selectedSlot.id);
  const placedInSelected = decorationsMap[selectedSlot.id] ?? null;

  const zoneGroups: Array<{ zone: DecorZone; title: string; lockHint: string }> = [
    { zone: 'forecourt', title: 'Ön Meydan (6)', lockHint: '' },
    { zone: 'rearLand', title: 'Arka Arazi (4)', lockHint: 'Arka Arazi kilitli' },
    { zone: 'plaza', title: 'Konaklama Plazası (4)', lockHint: 'Plaza kilitli' },
  ];

  const zonesHtml = zoneGroups
    .map(({ zone, title, lockHint }) => {
      const slotIds = DECOR_SLOT_IDS.filter((sid) => DECOR_SLOT_DEFS[sid].zone === zone);
      const zoneUnlocked = slotIds.some(id => isDecorSlotUnlocked(ctx.state, id));
      const chipsHtml = slotIds
        .map((sid) => {
          const slot = DECOR_SLOT_DEFS[sid];
          const isSelected = sid === selectedSlot.id;
          const unlocked = isDecorSlotUnlocked(ctx.state, sid);
          const placedId = decorationsMap[sid];
          const isOccupied = Boolean(placedId);
          const statusTagHtml = isOccupied
            ? `<span class="decor-slot-tag is-occupied">Dolu</span>`
            : !unlocked
              ? `<span class="decor-slot-tag is-locked">${zone === 'forecourt' ? (ctx.state.westLayout === 'parallel' ? 'Yol Kenarı' : sid === 'forecourt_sw_1' ? 'Güney' : 'Kuzey') : zone === 'rearLand' ? 'Arka Arazi' : 'Plaza'}</span>`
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
              ? selectedSlot.zone === 'forecourt' ? 'Önce ilgili karşı parseli satın al' : selectedSlot.zone === 'rearLand'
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
    const canAfford = god || ctx.state.cash >= def.cost;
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
              <p class="decor-shop-sub">İstasyonuna peyzaj dekorları yerleştir, yıldız puanını yükselt</p>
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
            <span class="decor-step-title">Dekorasyon Kataloğu (12 Parça)</span>
          </div>
          <div class="decor-catalog-grid">
            ${catalogHtml}
          </div>
        </div>
      </section>
    </div>
  `;
}

function buildShopDetailView(ctx: TabRenderContext, facilityId: FacilityId): string {
  const def = FACILITY_UPGRADES.find((f) => f.id === facilityId);
  if (!def) {
    ctx.selectedShopId = null;
    return buildFacilitiesTab(ctx);
  }

  const god = isGodMode(ctx.state);
  const officeLevel = Math.max(1, Math.min(OFFICE_MAX_LEVEL, Math.floor(ctx.state.officeLevel ?? 1)));
  const lvl = Math.max(1, Math.min(def.maxLevel, Math.floor(ctx.state.facilities[facilityId] ?? 1)));
  const maxed = lvl >= def.maxLevel;
  const cost = getUpgradeCost(def, lvl);
  const reqOffice = !maxed ? getRequiredOfficeLevelForFacilityLevel(lvl + 1) : 1;
  const officeLocked = !god && !maxed && officeLevel < reqOffice;
  const canBuy = !maxed && (god || (!officeLocked && ctx.state.cash >= cost));

  const perMin = getFacilityIncomePerMinute(ctx.state, facilityId);
  const stats = ctx.state.facilityStats?.[facilityId] ?? { revenue: 0, customers: 0, combos: 0 };
  const activeTier: FacilityPriceTier = ctx.state.facilityPricing?.[facilityId] ?? 'normal';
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
    (sum, sub) => sum + Math.max(0, Math.min(sub.maxLevel, Math.floor(ctx.state.facilitySubUpgrades?.[sub.id] ?? 0))),
    0
  );
  const subMaxTotal = subUpgrades.reduce((sum, sub) => sum + sub.maxLevel, 0);

  const subCardsHtml = subUpgrades
    .map((sub) => {
      const subLvl = Math.max(0, Math.min(sub.maxLevel, Math.floor(ctx.state.facilitySubUpgrades?.[sub.id] ?? 0)));
      const subMaxed = subLvl >= sub.maxLevel;
      const subCost = getFacilitySubUpgradeCost(sub.id, subLvl);
      const subCanBuy = !subMaxed && (god || ctx.state.cash >= subCost);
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

      <section class="shop-detail-card" data-card-id="facility-${facilityId}">
        ${facilityId==="tireService"?`<p class="card-desc" data-service-status="tire"></p><button type="button" class="open-service" data-action="service-center">Otomotiv · Servis Merkezi ↗</button>`:""}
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
