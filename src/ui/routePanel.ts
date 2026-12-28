import { regularPortrait } from '../assets/v23CharactersTextures';
import { iconSvg } from '../assets/svgIcons';
import { FUEL_TYPES, SUPPLY_DEFS } from '../core/config';
import { activeSupplies, getMotelCapacity, getSupplyOrderQuote, isGodMode } from '../core/economy';
import { escapeHtml, formatTL } from '../core/format';
import { PRODUCTS, REGULARS, ROUTES, SHIPPING, TERMINAL_COSTS, regularFor, nextService, routeAction, routeQuote } from '../core/routes';
import type { Shipping, Trip, TripReport } from '../core/routeTypes';
import type { FuelType, RuntimeGameState as State, SupplyId } from '../core/types';

const phases = { prep: 'Hazırlık', arrival: 'Geliş', service: 'Hizmet', departure: 'Çıkış', result: 'Sefer sonucu' };
const perCity = 3;
const percent = (value: number) => '%' + value.toLocaleString('tr-TR', { maximumFractionDigits: 2 });
const secondsLeft = (t: Trip) => Math.max(0, Math.ceil(t.duration - t.elapsed));
const eta = (mode: Shipping) => Math.ceil(22 / SHIPPING[mode].speed);

function button(command: string, text: string, id = '', pressed?: boolean, disabled = false) {
  return `<button type="button" data-action="route" data-command="${command}" data-id="${id}"
    ${pressed === undefined ? '' : `aria-pressed="${pressed}"`} ${disabled ? 'disabled' : ''}>${text}</button>`;
}

function metrics(items: Record<string, string | number>) {
  return '<div class="ops-metrics">' + Object.entries(items).map(([label, value]) =>
    `<span>${label}<b>${value}</b></span>`).join('') + '</div>';
}

function regularInfo(s: State, index: number) {
  const person = REGULARS[index];
  const last = s.routes.reports.find(r => r.regular === index);
  return `<p style="display:flex;align-items:center;gap:10px"><img src="${regularPortrait(index)}" width="38" height="48" alt=""><span><strong>${person.name}</strong> · ${s.routes.visits[index] || 0} ziyaret<br>${person.preference}</span></p>
    ${last ? `<p>Son ziyaret · ${escapeHtml(last.comment)}</p>` : ''}`;
}

function tripReport(t: TripReport) {
  return `<h3>${t.success ? 'Sefer tamamlandı' : 'Eksik hizmet'} · ${t.served}/${t.guests} sipariş</h3>
    <p>${REGULARS[t.regular].name} · ${escapeHtml(t.comment)}</p>
    ${metrics({ Satış: formatTL(t.revenue), 'Mal maliyeti': formatTL(t.materials), 'Ek mesai': formatTL(t.overtime),
      Prim: formatTL(t.bonus), Katkı: formatTL(t.profit), 'Bekleme': Math.round(t.wait) + ' sn' })}
    <p>${t.guests - t.served} kaçan sipariş · Sabit maaşlar günlük bordroda.</p>`;
}

function priority(s: State) {
  const active = s.routes.active && s.routes.active.phase !== 'result';
  if (!active && s.officeLevel < 4 && !isGodMode(s)) return '';
  const current = active ? s.routes.priority : s.routes.preset;
  return `<h4>Görev önceliği</h4>
    <div class="route-actions">${Object.entries({ balanced: 'Dengeli', group: 'Kafile', normal: 'Diğer müşteriler' })
      .map(([id, label]) => button('priority', label, id, id === current)).join('')}</div>
    <p>${current === 'group' ? 'Kafileye hızlı servis ek mesai gerektirir. ' : ''}${active ? 'Bu sefer boyunca geçerli.' :
      'Ofis Sv.4 · Yeni seferler bu öncelikle başlar.'}</p>`;
}

function stockInfo(s: State, id: SupplyId, need: number, seconds: number) {
  const available = isGodMode(s) ? 100 : s.supplies[id];
  const shortage = need - available;
  const arrival = s.supplyTruckActive ? s.supplyEta : eta(s.routes.shipping);
  return `<div class="route-stock">
    <p>${SUPPLY_DEFS[id].facilityLabel} · Gereken ${percent(need)} · Stok ${percent(available)}</p>
    ${shortage > .001 ? `<p class="route-warning">${percent(shortage)} eksik. ${arrival ?
      `İkmal yaklaşık ${arrival} sn · ${arrival > seconds ? 'Gecikme riski' : 'Zamanında yetişebilir'}` : 'İkmal sürüyor.'}</p>
      <button type="button" data-action="ops-supply">Stokları yönet ›</button>` : ''}
    </div>`;
}

function requirements(s: State, fuel: FuelType, liters: number, rooms: number) {
  const missing = isGodMode(s) ? 0 : Math.ceil(liters - s.fuels[fuel]);
  const roomShortage = !isGodMode(s) && getMotelCapacity(s) - s.motelGuestsCheckedIn < rooms;
  return `<p>${FUEL_TYPES[fuel].label} · Gereken ${liters} L · Depoda ${isGodMode(s) ? 'sınırsız' : Math.floor(s.fuels[fuel]) + ' L'}${rooms ? ` · ${rooms} oda` : ''}</p>
    ${missing > 0 ? `<p class="route-warning">${missing} L yakıt eksik.</p><button type="button" data-action="ops-fuel">Yakıt yönetimi ›</button>` : ''}
    ${roomShortage ? '<p class="route-warning">Yeterli boş oda yok.</p>' : ''}`;
}

function cityStart(index: number) {
  return index - index % perCity;
}

function reputation(s: State, chapter: number) {
  const start = cityStart(chapter);
  const cleared = s.routes.wins.slice(start, start + perCity).filter(Boolean).length;
  return `<p>${cleared === 3 ? 'Düzenli Hat' : cleared ? 'Güvenilir Durak' : 'Deneme'} · ${cleared}/3 bölüm
    · ${cleared === 3 ? 'Kazanıldı' : 'Hat ödülü'} · ${ROUTES[chapter].reward}</p>`;
}

function nextChapter(s: State) {
  if (ROUTES[s.routes.booked] && !routeQuote(s, s.routes.booked).lock) return s.routes.booked;
  const first = ROUTES.findIndex((_, i) => !s.routes.wins[i] && i !== s.routes.declined && !routeQuote(s, i).lock);
  if (first >= 0) return first;
  const remaining = ROUTES.findIndex((_, i) => !s.routes.wins[i] && i !== s.routes.declined && i % perCity === 0);
  return remaining < 0 ? 0 : remaining;
}

function timetable(s:State, selected=-1){
  const r=s.routes;
  if(r.terminal<2) return '<p>Sv.2 ile otomatik seferler açılır.</p>';
  const i=r.wins[selected]?selected:r.wins.findIndex(Boolean);
  if(i<0 && !r.autoEnabled) return '<p>Tarife için bir seferi başarıyla tamamla.</p>';
  const next=nextService(s);
  const label=r.autoEnabled?'Tarifeyi durdur':(r.terminal===3?'Dönüşümlü tarife aç':'Tekrarla · '+ROUTES[i].title);
  const info=r.autoEnabled?(r.active?'Tarife açık':(next.reason||ROUTES[next.i]?.title)+' · '+Math.ceil(r.remainingSec)+' sn'):(r.terminal===3?'Önce rezervasyon, sonra tamamlanan hatlar · 60 sn':'Seçili başarılı hat · 90 sn');
  return '<div class="route-actions">'+button('auto',label,r.autoEnabled?'off':String(i),r.autoEnabled)+'<small>'+escapeHtml(info)+'</small></div>';
}

function booking(s: State, current: number) {
  if (s.routes.terminal < 3) return '';
  const booked = s.routes.booked;
  const options = ROUTES.map((_, i) => i)
    .filter(i => i !== current && !routeQuote(s, i).lock)
    .sort((a, b) => Number(Boolean(s.routes.wins[a])) - Number(Boolean(s.routes.wins[b])))
    .slice(0, 3);
  if (!options.length) return '';
  if (ROUTES[booked] && !options.includes(booked)) options.push(booked);
  return `<h4>Sonraki sefer · Terminal Sv.3</h4>
    <p>Bir kafileye yer ayır. Seferi hazır olduğunda sen başlatırsın.</p>
    <div class="route-actions">${options.map(i => button('book',
      `${i === booked ? '✓ ' : ''}${ROUTES[i].city}<small>${ROUTES[i].title}</small>`, String(i), booked === i)).join('')}</div>
    ${ROUTES[booked] ? '<p>İptal etmek için ayrılan kafileye tekrar dokun.</p>' : ''}`;
}

function compareOffers(s: State, current: number) {
  if (s.officeLevel < 3 && !isGodMode(s)) return '';
  const choices = ROUTES.map((_, i) => i)
    .filter(i => i !== s.routes.declined && !routeQuote(s, i).lock)
    .sort((a, b) => Number(Boolean(s.routes.wins[a])) - Number(Boolean(s.routes.wins[b])))
    .slice(0, 2);
  if (choices.length < 2) return '';
  return `<details id="route-comparison"><summary>İki teklifi karşılaştır · Tam paket</summary>
    <div class="route-actions">${choices.map(i => {
      const q = routeQuote(s, i);
      return button('compare', `${ROUTES[i].city} · ${ROUTES[i].title}
        <small>${q.guests} kişi · ${formatTL(q.profit)} tahmini katkı</small>
        <small>${q.missing ? percent(q.missing) + ' stok eksik' : 'Stok yeterli'}</small>`, String(i), current === i);
    }).join('')}</div></details>`;
}

export class RoutePanel {
  open = false;
  private chapter = 0;
  private small = false;
  private lastTerminalUpgrade = -Infinity;

  selectNext(s: State) {
    this.chapter = s.routes.active?.chapter ?? nextChapter(s);
    this.small = false;
  }

  page(s: State) {
    return 'routes/' + (s.routes.active?.phase === 'result' ? 'result' : s.routes.active ? 'live' : 'offers');
  }

  handle(s: State, command: string, id: string): string | null {
    switch (command) {
      case 'open':
        this.open = true;
        this.selectNext(s);
        return null;
      case 'terminal':
        if (Number(id) !== s.routes.terminal || performance.now() - this.lastTerminalUpgrade < 450) return null;
        this.lastTerminalUpgrade = performance.now();
        return routeAction(s, command, '');
      case 'compare':
      case 'city':
      case 'chapter':
        if (ROUTES[Number(id)]) this.chapter = Number(id);
        this.small = false;
        return null;
      case 'package':
        this.small = id === 'small';
        return null;
      case 'decline':
        this.open = false;
        break;
      case 'finish':
      case 'retry': {
        const last = s.routes.active;
        const message = routeAction(s, 'finish', '');
        this.selectNext(s);
        if (command === 'retry' && last) {
          this.chapter = last.chapter;
          this.small = last.small;
        }
        return message;
      }
    }
    return routeAction(s, command, id);
  }

  card(s: State) {
    const t = s.routes.active;
    const i = t?.chapter ?? nextChapter(s);
    const route = ROUTES[i];
    const status = t ? t.phase === 'result' ? `Sonuç · ${t.served}/${t.guests} sipariş` :
      `${phases[t.phase]} · ${secondsLeft(t)} sn · ${t.served}/${t.guests}` :
      s.routes.declined >= 0 ? 'Diğer tekliflere göz at' : routeQuote(s, i).lock || route.title;
    const booked = ROUTES[s.routes.booked];
    return `<button class="route-link" type="button" data-action="route" data-command="open">
      ${iconSvg('bus', 22)}<span><strong>Sefer masası · ${route.city}</strong><small>${status}</small>
      ${booked ? `<small>Rezervasyon · ${booked.city} · ${booked.title}</small>` : ''}</span>
      <b aria-hidden="true">›</b></button>`;
  }

  render(s: State) {
    const t = s.routes.active;
    return `<section id="route-desk" class="ops-panel route-panel">
      ${timetable(s,this.chapter)}
      ${t ? this.live(s, t) : this.offers(s)}
    </section>`;
  }

  private offers(s: State) {
    const i = this.chapter;
    const start = cityStart(i);
    const route = ROUTES[i];
    const q = routeQuote(s, i, this.small);
    const full = this.small ? routeQuote(s, i) : q;
    const small = this.small ? q : routeQuote(s, i, true);
    const cities = ROUTES.map((r, j) => {
      if (j % perCity) return '';
      const count = s.routes.wins.slice(j, j + perCity).filter(Boolean).length;
      const index = j + count % perCity;
      return button('city', `${r.city}<small>${count}/3</small>`, String(index), j === start);
    }).join('');
    const chapters = ROUTES.slice(start, start + perCity).map((r, j) => {
      const index = start + j;
      const state = s.routes.wins[index] ? '✓' : routeQuote(s, index).lock ? 'Kilitli' : 'Açık';
      return button('chapter', `<small>${j + 1} · ${state}</small>${r.title}`, String(index), i === index);
    }).join('');
    return `<div class="route-offers"><div class="route-map">
      <div class="route-heading"><h3>Yol Hikâyeleri</h3><b>${s.routes.wins.filter(Boolean).length}/${ROUTES.length} bölüm</b></div>
      <div class="route-actions route-cities" role="group" aria-label="Rotalar">${cities}</div>
      <div class="route-actions route-chapters" role="group" aria-label="Bölümler">${chapters}</div>
      ${compareOffers(s, i)}
      </div>
      <div class="route-ticket">
        <h3>${route.company} · ${route.title}</h3><p>${route.description}</p>
        ${reputation(s, i)}
        ${q.lock ? `<p class="route-warning">${q.lock}</p>
          ${i >= 6 ? button('terminal-link', 'Yolcu terminali ›') : ''}` : `
          <div class="route-actions">${button('package', `Küçük paket · ${small.guests} kişi`, 'small', this.small)}
            ${button('package', `Tam paket · ${full.guests} kişi`, 'full', !this.small)}</div>
          ${metrics({ Hazırlık: q.prep + ' sn', 'Hizmet süresi': q.service + ' sn', 'Tahmini katkı': formatTL(q.profit) })}
          ${q.extraPrep ? '<p>Son ziyarette eksik sipariş kaldı. Kafile bu kez 15 saniye daha erken haber verdi.</p>' : ''}
          <p>${q.guests} × ${q.product} · Kişi başı ${formatTL(q.price)} · Tahmini maliyet ${formatTL(q.cost)}</p>
          ${s.activeContract ? '<p>Sefer boyunca filo kontratının süresi ve ilerlemesi duraklar.</p>' : ''}
          ${requirements(s, q.fuel, q.liters, q.rooms)}
          ${stockInfo(s, q.stock, q.need, q.prep)}
          <div class="route-actions">
            ${button('start', s.routes.wins[i] ? 'Tekrar oyna' : 'Teklifi kabul et', i + (this.small ? ':small' : ':full'))}
            ${button('decline', 'Reddet', String(i))}
          </div>
          <p>${s.routes.wins[i] ? 'Tekrarda satışlar kasaya girer, prim yalnız ilk başarıda ödenir.' : 'Reddetmek itibarını etkilemez.'}</p>
          ${regularInfo(s, regularFor(i))}
          ${priority(s)}
        `}
      </div></div>`;
  }

  private live(s: State, t: Trip) {
    const route = ROUTES[t.chapter];
    const product = PRODUCTS.find(p => p.id === t.product)!;
    const title = `<div class="route-heading"><h3>${route.city} · ${route.title}</h3><b>#${t.serial}</b></div>`;
    if (t.phase === 'result') {
      const next = ROUTES[s.routes.booked];
      return `${title}${tripReport(t)}${reputation(s, t.chapter)}
        <div class="route-actions">${button('finish', next ? 'Rezervasyonu gör · ' + next.title : 'Rotalara dön')}${button('retry', 'Tekrar dene')}</div>`;
    }
    const left = secondsLeft(t);
    return `${title}
      ${metrics({ [phases[t.phase]]: left + ' sn', Sipariş: t.served + '/' + t.guests, Satış: formatTL(t.revenue) })}
      <progress max="${t.guests}" value="${t.served}" aria-label="Tamamlanan siparişler"></progress>
      <p>${route.company} · ${product.name} · ${t.small ? 'Küçük paket' : 'Tam paket'}</p>
      ${t.problem ? `<p class="route-warning">${escapeHtml(t.problem)}</p>` : ''}
      ${t.phase !== 'departure' ? `
        ${requirements(s, t.fuel, Math.round(t.liters * (t.guests - t.served) / t.guests), t.rooms)}
        ${stockInfo(s, t.stock, t.units * (t.guests - t.served), left)}
        <div class="route-actions">
          ${button('reserve', t.reserved ? 'Ayırmayı kaldır' : 'Stok ayır', '', t.reserved)}
          ${t.phase === 'prep' ? button('depart', 'Hazırım · Şimdi çağır') : ''}
        </div>
        <p>${t.reserved ? 'Ayrılan stok sefer sonunda serbest kalır.' : 'Diğer müşteriler bu stoktan alabilir.'}</p>
        ${priority(s)}
      ` : ''}
      <div class="route-actions">${button('watch', 'Sahada izle ›')}</div>
      ${booking(s, t.chapter)}
      ${regularInfo(s, t.regular)}`;
  }
}

export function routeTerminal(s: State) {
  const level = s.routes.terminal;
  const stages = ['Çizgili durak', 'Tenteli bekleme alanı', 'Aydınlatmalı terminal'];
  const benefits = ['İzmir tur otobüsleri', 'Antalya kafileleri ve otomatik tekrar', 'Avrupa filoları ve dönüşümlü tarife'];
  const cost = TERMINAL_COSTS[level];
  const locked = !isGodMode(s) && s.officeLevel < level + 2;
  const poor = !isGodMode(s) && s.cash < cost;
  return `<section class="ops-panel route-panel" id="route-terminal">
    <div class="route-heading"><h3>${iconSvg('bus', 16)} Yolcu terminali</h3><b>Sv.${level}/3</b></div>
    <p>${level ? stages[level - 1] : 'Kafilelere ayrı bir durak aç.'} · Otopark kapasitesi değişmez.</p>
    ${cost ? `<p>${stages[level]} · ${benefits[level]}</p>
      ${button('terminal', (level ? 'Geliştir' : 'İnşa et') + ' · ' + formatTL(cost), String(level), undefined, locked || poor)}
      ${locked ? `<p>Ofis Sv.${level + 2} gerekli</p>` : poor ? '<p>Bakiye yetersiz</p>' : ''}` : ''}
    ${timetable(s)}
    ${button('desk-link', 'Sefer masası ›')}
  </section>`;
}

export function routeProducts(s: State, stock: SupplyId) {
  const products = PRODUCTS.filter(p => p.stock === stock);
  const count = products.filter(p => s.routes.products.includes(p.id)).length;
  const max = Math.min(2, products.length);
  return `<section class="ops-panel route-panel">
    <div class="route-heading"><h3>Sefer vitrini</h3><b>${count}/${max} ürün</b></div>
    <p>${SUPPLY_DEFS[stock].facilityLabel} · ${max === 1 ? 'Sabit menü' : 'Ürünü değiştirmek için önce birini kaldır. En az bir ürün kalsın.'}</p>
    <div class="route-actions">${products.map(p => {
      const selected = s.routes.products.includes(p.id);
      return button('product', `${selected ? '✓ ' : ''}${p.name}<small>${formatTL(p.price)} · ${p.seconds} sn · %${p.units} stok</small>`,
        p.id, selected, selected ? count <= 1 : count >= max);
    }).join('')}</div>
    ${button('desk-link', 'Teklifleri gör ›')}
  </section>`;
}

export function routeStaff(s: State) {
  const roles = ['attendant', 'cashier', 'barista', 'warehouseClerk'] as const;
  const labels = { attendant: 'Pompacı', cashier: 'Kasiyer', barista: 'Barista', warehouseClerk: 'Depo görevlisi' };
  return `<section class="ops-panel route-panel">
    <h3>Sefer uzmanlığı</h3>
    <p>Eğitim Sv.1 veya aynı görevde Sv.2 çalışan gerekir. Hız servisi hızlandırır. Tasarruf daha az stok kullanır.</p>
    ${roles.map(role => {
      const eligible = s.staffOps.training[role] >= 1 || s.staffRoster.some(m => m.role === role && m.level >= 2);
      if (!s.staff[role]) return '';
      const current = s.routes.specialties[role];
      return `<div class="route-actions"><strong>${labels[role]}</strong>
        ${eligible ? button('specialty', 'Hız', role + ':fast', current === 'fast') +
          button('specialty', 'Tasarruf', role + ':save', current === 'save') : '<small>Henüz açılmadı</small>'}</div>`;
    }).join('')}
    ${priority(s)}
  </section>`;
}

export function routeShipping(s: State) {
  if (isGodMode(s) || !activeSupplies(s).length) return '';
  const mode = s.routes.shipping;
  const options = (Object.keys(SHIPPING) as Shipping[]).map(id => {
    const quote = getSupplyOrderQuote({ ...s, routes: { ...s.routes, shipping: id } }, 'all');
    return button('shipping', `${SHIPPING[id].label}<small>≈ ${eta(id)} sn · ${formatTL(quote.cost)}</small>`,
      id, mode === id, s.supplyTruckActive);
  });
  const forecast = activeSupplies(s).map(id => {
    const remaining = Math.max(0, s.supplies[id] - (s.supplyRates?.[id] ?? 0) * (s.supplyEta || eta(mode)));
    return SUPPLY_DEFS[id].facilityLabel + ' ' + percent(Math.floor(remaining));
  });
  const all = getSupplyOrderQuote(s, 'all');
  const warning = !s.supplyTruckActive && s.cash - all.cost < (s.cashReserve ?? 0);
  return `<section class="ops-panel route-panel">
    <h3>Tedarik seçimi</h3><p>Tüm stokları doldurma bedeli · Süre trafiğe göre değişir.</p>
    <div class="route-actions">${options.join('')}</div>
    <p>Varış öncesi tahmini stok · ${forecast.join(' · ')}</p>
    ${warning ? `<p class="route-warning">${s.cash < all.cost ? 'Bakiye yetersiz.' : 'Tam ikmal kasayı uyarı eşiğinin altına düşürür.'}</p>` : ''}
  </section>`;
}

export function routeReports(s: State) {
  const reports = s.routes.reports;
  if (!reports.length) return '';
  const total = reports.reduce((sum, r) => sum + r.profit, 0);
  return `<section class="ops-panel route-panel">
    <div class="route-heading"><h3>Sefer raporları</h3><b>Son ${reports.length} sefer · ${formatTL(total)} katkı</b></div>
    ${reports.map((r, i) => `<details id="trip-report-${i}"><summary>
      #${r.serial} · ${ROUTES[r.chapter].city} · ${ROUTES[r.chapter].title} · ${formatTL(r.profit)}
      </summary>${tripReport(r)}</details>`).join('')}
  </section>`;
}

export function routeRegulars(s: State) {
  return `<section class="ops-panel route-panel">
    <h3>Müdavimler · ${s.routes.visits.filter(Boolean).length}/${REGULARS.length}</h3>
    <div class="route-regulars">${REGULARS.map((_, i) => '<div>' + regularInfo(s, i) + '</div>').join('')}</div>
  </section>`;
}
