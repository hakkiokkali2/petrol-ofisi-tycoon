import type { GameEvents } from '../core/eventBus';
import { FUEL_TYPE_LIST, FUEL_TYPES, SUPPLY_DEFS } from '../core/config';
import { activeSupplies, getFinanceSummary, getMaxFuelCapacity, getFuelUnitWholesaleCost, getSupplyOrderQuote, getStaffPromoteCost,
  isGodMode, loungeBonus, loungeCost, loungeSeats, payroll, supplyThreshold } from '../core/economy';
import { formatTL } from '../core/format';
import type { RuntimeGameState, StaffId, DailyZReport } from '../core/types';

export const duties: Record<StaffId, string> = {
  attendant: 'Dolum', cashier: 'Kasa geliri', ledSign: 'Müşteri çekimi', manager: 'İşletme geliri',
  technician: 'Bakım', security: 'Müşteri sabrı', detailer: 'Servis hızı',
  barista: 'Kafe geliri', valet: 'Otopark devri', warehouseClerk: 'Boşaltma hızı',
};

function options(action: string, selected: string, choices: Record<string, string>) {
  return '<div class="ops-choices">' + Object.entries(choices).map(([id, label]) =>
    `<button type="button" data-action="${action}" data-id="${id}" aria-pressed="${selected === id}">${label}</button>`
  ).join('') + '</div>';
}

export function supplyStatus(s: RuntimeGameState): string {
  if (s.settings.godMode) return 'Sınırsız stok';
  if (s.supplyTruckActive) return s.supplyEta ? 'Kamyon yolda · yaklaşık ' + s.supplyEta + ' sn' : 'Sevkiyat sürüyor';
  if (!s.staff.warehouseClerk) return 'Otomatik sipariş için depo görevlisi gerekli';
  const low = activeSupplies(s).filter(id => s.supplies[id] < supplyThreshold(s, id));
  if (low.length && low.every(id => getSupplyOrderQuote(s, id).cost > s.cash)) return 'Sipariş için bakiye yetersiz';
  return 'Otomatik ikmal açık';
}

export function operations(s: RuntimeGameState): string {
  const level = s.officeLevel;
  const budget = getFinanceSummary(s);
  const resting = s.staffRoster.filter(m => m.status === 'resting').length;
  const fuel = FUEL_TYPE_LIST.map(id => FUEL_TYPES[id].label + ' %' + Math.round(100 * s.fuels[id] / getMaxFuelCapacity(s)));
  const fuelSpend = FUEL_TYPE_LIST.reduce((sum, id) => sum + (s.fuelRates?.[id] ?? 0) * getFuelUnitWholesaleCost(s, id) * 180, 0);
  const supplySpend = activeSupplies(s).reduce((sum,id) => sum + (s.supplyRates?.[id] ?? 0) * SUPPLY_DEFS[id].wholesaleCostPer100 * 1.8, 0);
  const stocks = activeSupplies(s).map(id => SUPPLY_DEFS[id].facilityLabel + ' %' + Math.floor(s.supplies[id]));
  return `<section class="ops-panel" id="operations">
    <h3>Operasyon Merkezi</h3>
    <div class="ops-metrics">
      <span>Bekleyen araç <b>${s.waitingCars ?? 0}</b></span>
      <span>Görevde <b>${s.staffRoster.length - resting}</b></span>
      <span>Molada <b>${resting}</b></span>
    </div>
    <p>${fuel.join(' · ')}</p>
    <p>${stocks.join(' · ') || 'Stok kullanan tesis açılmadı.'}</p>
    <p>${supplyStatus(s)} · ${s.tankerActive ? 'Tanker görevde' : s.upgrades.autoTanker ? 'Otomatik tanker açık' : 'Manuel tanker'}</p>
    <div class="ops-choices"><button data-action="ops-fuel">Yakıt yönetimi</button>
    <button data-action="ops-supply">Stokları yönet</button></div>
    ${level >= 2 ? `<details id="mola"><summary>Mola planı</summary><p>Yedek çalışan varsa %22, %30 veya %40 enerjide mola başlar.</p>
    ${options('break-policy', s.breakPolicy ?? 'balanced', {peak:'Yoğun saat', balanced:'Dengeli', early:'Erken mola'})}</details>` : ''}
    ${level >= 3 ? `<details id="tedarik"><summary>Yol tüketimi için ek stok</summary>
    ${options('supply-policy', s.supplyPolicy ?? 'balanced', {economy:'Ekonomik +%10', balanced:'Dengeli +%25', safe:'Güvenli +%50'})}</details>` : ''}
    ${level >= 4 ? `<details id="butce"><summary>Günlük bütçe tahmini</summary>
    <p>Gelir ${formatTL(budget.grossIncomePerMin * 3)} · Bordro ${formatTL(payroll(s))}</p>
    <p>Son tüketime göre yakıt ${formatTL(fuelSpend)} · Ürün ${formatTL(supplySpend)}</p>
    <p>Tahmini net ${formatTL(budget.netProfitPerMin * 3 - fuelSpend - supplySpend)}</p>
    <p>Bugün gerçekleşen gider ${formatTL(s.dailyTracker.expenseTotal)}</p>
    <h4>Nakit uyarı eşiği</h4>${options('cash-reserve', String(s.cashReserve ?? 0), {'0':'Kapalı','5000':'5.000 TL','25000':'25.000 TL','100000':'100.000 TL'})}
    ${s.cash < (s.cashReserve ?? 0) ? '<strong>Kasa uyarı eşiğinin altında.</strong>' : ''}</details>` : ''}
    <p>${level < 5 ? 'Sonraki ofis seviyesinde açılır · ' + ['', 'Mola planı', 'Tedarik politikası', 'Bütçe', 'İşletme danışmanı'][level] :
      s.lastDailyReport ? advice(s.lastDailyReport) : 'Danışman ilk gün sonunda rapor verecek.'}</p>
  </section>`;
}

export function advice(report: DailyZReport): string {
  if ((report.shortageSec ?? 0) > 0) return 'Stok tükendi. Depo görevlisini, bakiyeyi ve güvenli ikmal seçeneğini kontrol et.';
  if ((report.longestWait ?? 0) > 10) return 'Araçlar uzun süre bekledi. Dolum kapasitesini ve mola planını kontrol et.';
  if (report.netProfit < 0) return 'Giderler gelirden yüksek. Yeni işe alımdan önce bordroyu incele.';
  return 'Bugün belirgin bir darboğaz görülmedi.';
}

export function facilitySection({ selector, openDecorSlot, openEastWing, openRearLand, openShopId }: GameEvents['scene:focusUpgrade']) {
  if (openDecorSlot || selector.includes('decor-')) return 'decor';
  if (openEastWing || /east-wing|hospitality-/.test(selector)) return 'east';
  if (selector.includes('supply-')) return 'supply';
  if (openRearLand || /rear-|staff-lounge|evCharger|solarFarm/.test(selector) || openShopId === 'evCharger') return 'rear';
  return 'front';
}

export function loungeAffordable(s: RuntimeGameState): boolean {
  return isGodMode(s) || s.cash >= loungeCost[s.loungeLevel ?? 0];
}

export function lounge(s: RuntimeGameState, escape: (value: string) => string): string {
  const level = s.loungeLevel ?? 0;
  const rate = 8.5 * (1 + loungeBonus[level] / 100);
  const seats = s.loungeSeats ?? [];
  const resting = s.staffRoster.filter(m => m.status === 'resting').map(m => {
    const inside = seats.includes(m.id);
    const seconds = Math.max(s.staffOps.restingSec, (80 - m.energy) / (inside ? rate : 8.5), 0);
    return `<p>${escape(m.name)} · ${inside ? 'Ofiste' : 'Yerinde'} · %${Math.round(m.energy)} · ${Math.ceil(seconds)} sn</p>`;
  });
  const requirement = !s.rearLandUnlocked ? 'Önce arka araziyi aç' : level >= 10 ? 'Maksimum seviye'
    : level >= s.officeLevel * 2 ? 'Yönetim Ofisi Sv.' + (s.officeLevel + 1) + ' gerekli' : '';
  const tooExpensive = !loungeAffordable(s);
  return `<section class="ops-panel" id="staff-lounge">
    <h3>Personel Dinlenme Ofisi · ${level}/10</h3>
    <p>${seats.length}/${loungeSeats[level]} koltuk · Dinlenme +%${loungeBonus[level]} · Normal mola ${(62 / rate).toFixed(1)} sn</p>
    ${resting.join('')}
    ${requirement ? `<p>${requirement}</p>` : `<button type="button" data-action="lounge-upgrade" ${tooExpensive ? 'disabled' : ''}>${level ? 'Geliştir' : 'İnşa et'} · ${formatTL(loungeCost[level])}</button>
    ${tooExpensive ? '<p>Bakiye yetersiz</p>' : ''}
    <p>Sonraki seviye · ${loungeSeats[level+1]} koltuk · +%${loungeBonus[level+1]} dinlenme hızı</p>`}
  </section>`;
}

export function promotionPanel(s: RuntimeGameState, labels: Record<StaffId, string>): string {
  const eligible = s.staffRoster.filter(m => m.level < 5);
  const roles = [...new Set(eligible.map(m => m.role))];
  return `<section class="ops-panel">
    <h3>Günlük bordro · ${formatTL(payroll(s))}</h3>
    <p>Vardiya farkı dahil · ${eligible.length} uygun çalışan · ${s.staffRoster.length - eligible.length} en üst rütbede</p>
    ${eligible.length ? `<button data-action="bulk-promote" data-id="all">Toplu terfi · ${formatTL(eligible.reduce((sum,m) => sum + getStaffPromoteCost(m), 0))}</button>
    <div class="ops-choices">${roles.map(role => `<button data-action="bulk-promote" data-id="${role}">${labels[role]} (${eligible.filter(m => m.role === role).length})</button>`).join('')}</div>` : ''}
  </section>`;
}
