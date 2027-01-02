import { iconSvg } from '../../assets/svgIcons';
import { BRAND_COLOR_THEMES, STATION_UPGRADES } from '../../core/config';
import {
  getAirWaterFee,
  getAirWaterReputationBonus,
  getParkingCapacity,
  getParkingMarketBonus,
  getUpgradeCost,
  isGodMode,
} from '../../core/economy';
import { formatTL } from '../../core/format';
import type {
  BrandColorId,
  DecorSlotId,
  FacilityId,
  FlagStyle,
  RuntimeGameState,
  StaffId,
} from '../../core/types';
import type { VehicleGallery } from '../vehicleGallery';

export interface TabRenderContext {
  state: RuntimeGameState;
  gallery: VehicleGallery;
  darkMediaQuery: MediaQueryList | null;
  faultyPump: number;
  stationSubTab: 'ops' | 'growth' | 'market';
  facilitiesGroup: 'all' | 'core' | 'logistics' | 'land' | 'decor';
  staffSubTab: 'hire' | 'team' | 'training';
  staffRoleFilter: StaffId | 'all';
  statsSubTab: 'overview' | 'finance' | 'operations';
  selectedHistoryDay: number | null;
  achFilter: 'all' | 'earned' | 'locked';
  selectedShopId: FacilityId | null;
  selectedDecorSlotId: DecorSlotId;
  appearanceDraft?: { color: BrandColorId; flag: FlagStyle };
}

export function isSplitWest(state: RuntimeGameState): boolean {
  return state.westSouthUnlocked !== undefined;
}

export function formatSalaryTL(val: number): string {
  const safe = Number.isFinite(val) ? val : 0;
  const rounded = Math.round(safe * 100) / 100;
  if (Number.isInteger(rounded)) return formatTL(rounded);
  return `₺${rounded.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatPercentTr(pct: number): string {
  const rounded = Math.round(pct * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1).replace('.', ',');
}

export function getAppearanceCost(state: RuntimeGameState, color: BrandColorId): number {
  return isGodMode(state) || state.unlockedBrandColors?.includes(color)
    ? 0
    : BRAND_COLOR_THEMES[color].cost;
}

export function renderFlagPreviewSvg(style: FlagStyle, colorHex: string): string {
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

export function buildParkingLotCard(state: RuntimeGameState, variant: 'station' | 'facility'): string {
  const def = STATION_UPGRADES.find((u) => u.id === 'parkingLot');
  if (!def) return '';
  const lvl = Math.max(0, Math.min(def.maxLevel, Math.floor(state.upgrades.parkingLot ?? 0)));
  const maxed = lvl >= def.maxLevel;
  const cost = getUpgradeCost(def, lvl);
  const canBuy = !maxed && (isGodMode(state) || state.cash >= cost);
  const isNew = lvl === 0;

  const curCap = getParkingCapacity(lvl);
  const nextCap = maxed ? curCap : getParkingCapacity(lvl + 1);
  const baseBonusPct = (getParkingMarketBonus(state, 0) - 1) * 100;
  const maxOccBonusPct = (getParkingMarketBonus(state, curCap) - 1) * 100;

  const capacityChip = isNew
    ? `Kapasite: 0 → ${nextCap} Araç`
    : maxed
      ? `Kapasite: ${curCap} Araç (Maks)`
      : `Kapasite: ${curCap} → ${nextCap} Araç`;

  const bonusChip = isNew
    ? 'Market/Kafe: +%10–%25'
    : `Market/Kafe: +%${formatPercentTr(baseBonusPct)} (dolu +%${formatPercentTr(maxOccBonusPct)})`;

  const iconClass = variant === 'facility' ? 'card-icon card-icon-cyan' : 'card-icon';
  const levelLabel = variant === 'facility' && isNew ? 'Kilitli' : `Sv.${lvl}/${def.maxLevel}`;

  const parkingPlaceLabel = isNew ? 'Konum Seç' : 'Yükselt';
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
              : `<span class="buy-btn-label">${parkingPlaceLabel}</span><span class="buy-btn-cost">${formatTL(cost)}</span>`
          }
        </button>
      `
      : `
        <button
          type="button"
          class="buy-btn ${isNew ? 'buy-btn-stacked ' : ''}${maxed ? 'is-maxed' : canBuy ? 'can-buy' : ''}"
          data-action="buy-station"
          data-id="parkingLot"
          ${!canBuy ? 'disabled' : ''}
        >
          ${
            maxed
              ? `${iconSvg('check', 15)} <span>MAKS</span>`
              : isNew
                ? `<span class="buy-btn-label">Konum Seç</span><span class="buy-btn-cost">${formatTL(cost)}</span>`
                : `<span>${formatTL(cost)}</span>`
          }
        </button>
      `;

  return `
    <article class="upgrade-card parking-upgrade-card ${lvl > 0 ? 'is-built' : ''}" data-card-id="upgrade-parkingLot" data-max-level="5">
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


export function buildAirWaterCard(state: RuntimeGameState, variant: 'station' | 'facility'): string {
  const def = STATION_UPGRADES.find((u) => u.id === 'airWater');
  if (!def) return '';
  const lvl = Math.max(0, Math.min(def.maxLevel, Math.floor(state.upgrades.airWater ?? 0)));
  const maxed = lvl >= def.maxLevel;
  const cost = getUpgradeCost(def, lvl);
  const canBuy = !maxed && (isGodMode(state) || state.cash >= cost);
  const isNew = lvl === 0;

  const curFee = getAirWaterFee(state);
  const curBonus = getAirWaterReputationBonus(state);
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

  const airWaterPlaceLabel = isNew ? 'Konum Seç' : 'Yükselt';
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
              : `<span class="buy-btn-label">${airWaterPlaceLabel}</span><span class="buy-btn-cost">${formatTL(cost)}</span>`
          }
        </button>
      `
      : `
        <button
          type="button"
          class="buy-btn ${isNew ? 'buy-btn-stacked ' : ''}${maxed ? 'is-maxed' : canBuy ? 'can-buy' : ''}"
          data-action="buy-station"
          data-id="airWater"
          ${!canBuy ? 'disabled' : ''}
        >
          ${
            maxed
              ? `${iconSvg('check', 15)} <span>MAKS</span>`
              : isNew
                ? `<span class="buy-btn-label">Konum Seç</span><span class="buy-btn-cost">${formatTL(cost)}</span>`
                : `<span>${formatTL(cost)}</span>`
          }
        </button>
      `;

  return `
    <article class="upgrade-card parking-upgrade-card ${lvl > 0 ? 'is-built' : ''}" data-card-id="upgrade-airWater" data-max-level="3">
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
