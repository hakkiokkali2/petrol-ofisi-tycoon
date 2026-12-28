import { addCash, spendCash, getMotelCapacity, getFuelRevenueForVehicle, inventoryCost,
  getRosterRoleSpeedMultiplier, getStaffEfficiencyMultiplier, isGodMode, recordDailyMetric,
  recordFacilityTransaction, recordLoyaltyVisit } from './economy';
import { PRODUCTS, REGULARS, ROUTES, TERMINAL_COSTS } from './routeData';
import type { RuntimeGameState as State, FuelType, StaffId, SupplyId } from './types';
import type { Trip, TripReport } from './routeTypes';
export { PRODUCTS, REGULARS, ROUTES, SHIPPING, TERMINAL_COSTS } from './routeData';

export function regularFor(chapter:number) {
  return [0,1,5,0,0,1,2,2,2,3,3,5,4,4,4][chapter] ?? 0;
}
function fuelSale(s:State,chapter:number,fuel:FuelType,liters:number){
  return getFuelRevenueForVehicle(s,chapter>=12?'truck':chapter>=6?'bus':'sedan',fuel,liters);
}
function requirements(s:State, chapter:number) {
  const r=s.routes;
  if (chapter%3 && !r.wins[chapter-1]) return 'Önce ' + ROUTES[chapter-1].title + ' bölümünü tamamla';
  const ready = [
    s.upgrades.pumps>=2 && s.facilities.market,
    s.officeLevel>=2 && s.facilities.market,
    s.facilities.highwayCafe && r.terminal>=1,
    s.hospitality.motel && s.hospitality.diner && r.terminal>=2,
    s.officeLevel>=5 && s.investments.heavyTruckBay && s.facilities.market && r.terminal>=3,
  ];
  return ready[Math.floor(chapter/3)] || isGodMode(s) ? '' : ROUTES[chapter].requirement + ' gerekli';
}
const roles = (id:SupplyId): StaffId[] => [id==='marketStock'?'cashier':'barista','attendant','warehouseClerk'];
export const groupDelay = (chapter:number) => [2,4,8,14].includes(chapter) ? 9 : 0;

export function routeQuote(s:State, chapter:number, small=false) {
  const city=Math.floor(chapter/3);
  const stock: SupplyId = city===2?'cafeStock':city===3?'dinerStock':'marketStock';
  const fuel: FuelType = city===1 || city===4 ? 'dizel':'benzin';
  const options=PRODUCTS.filter(p=>p.stock===stock && s.routes.products.includes(p.id));
  const product=options[small?0:options.length-1] ?? PRODUCTS.find(p=>p.stock===stock)!;
  const total=[4,6,8,5,7,9,6,8,12,5,8,10,7,9,12][chapter];
  const guests=small?Math.max(3,Math.ceil(total*0.65)):total;
  const rooms=city===3?(small || chapter===9 ? 1 : 2):0;
  const liters=guests*[3,8,4,5,16][city];
  const discounts=roles(stock).filter(role=>s.staff[role]>0 && s.routes.specialties[role]==='save').length;
  const units=Math.round(product.units*(1-discounts*0.08)*100)/100;
  const need=Math.round(guests*units*100)/100;
  const missing=isGodMode(s)?0:Math.max(0,Math.ceil(need-s.supplies[stock]));
  const price=Math.round(product.price*(1+city*0.08+(chapter%3)*0.05));
  const extraPerGuest=s.routes.preset==='group' ? Math.round(price*0.1) : 0;
  const cost=Math.round(need*inventoryCost(s,stock)+liters*inventoryCost(s,fuel))+guests*extraPerGuest;
  const profit=guests*(price+Math.round(fuelSale(s,chapter,fuel,liters)/guests))+rooms*280-cost;
  const previous=s.routes.reports.find(report=>report.regular===regularFor(chapter));
  const extraPrep=previous && !previous.success ? 15 : 0;
  const prep=(chapter===0?24:35+city*10)+extraPrep;
  const service=Math.ceil(total*(chapter%3===2?5:6.5))+10+groupDelay(chapter);
  return {lock:requirements(s,chapter),guests,stock,need,missing,price,cost,profit,fuel,liters,
    prep,extraPrep,service,product:product.name,productId:product.id,rooms,units};
}

export function routeAction(s:State, action:string, id:string):string {
  const r=s.routes, t=r.active;
  const [key,val]=id.split(':');
  const chapter=Number(key);
  switch(action){
    case 'auto':
      if(id==='off'){ r.autoEnabled=false; return 'Tarife durduruldu.'; }
      if(r.terminal<2 || !r.wins[chapter] || !Number.isInteger(chapter)) return 'Önce hattı başarıyla tamamla.';
      r.autoEnabled=true;
      r.autoChapter=chapter;
      r.remainingSec=0;
      return 'Otomatik tarife açık.';
    case 'start': {
      if(t) return 'Önce mevcut seferi kapat.';
      if(!Number.isInteger(chapter)||!ROUTES[chapter]||!['small','full'].includes(val)) return 'Teklif geçersiz.';
      const small=val==='small';
      const q=routeQuote(s,chapter,small);
      if(q.lock) return q.lock;
      r.declined=-1;
      if(r.booked===chapter) r.booked=-1;
      r.priority=r.preset;
      r.active={
        serial:++r.serial,chapter,phase:'prep',elapsed:0,duration:q.prep,service:q.service,
        guests:q.guests,stock:q.stock,product:q.productId,units:q.units,price:q.price,
        liters:q.liters,fuel:q.fuel,rooms:q.rooms,small,reserved:true,problem:'',delay:0,
        served:0,progress:0,revenue:0,materials:0,overtime:0,bonus:0,profit:0,wait:0,
        regular:regularFor(chapter),comment:'',success:false,
      };
      return ROUTES[chapter].company+' yola çıktı. Ürünler ayrıldı.';
    }
    case 'book':
      if(!t || r.terminal<3 || !ROUTES[chapter] || requirements(s,chapter)) return 'Bu hat ayrılamıyor.';
      r.booked=r.booked===chapter?-1:chapter;
      return r.booked<0?'Rezervasyon kaldırıldı.':'Sonraki sefer ayrıldı. Hazır olunca başlat.';
    case 'decline':
      if(!t && ROUTES[chapter]) r.declined=chapter;
      if(r.booked===chapter) r.booked=-1;
      return 'Teklif ertelendi. İstediğin zaman yeniden seçebilirsin.';
    case 'depart':
      if(t?.phase!=='prep') return 'Hazırlık sona erdi.';
      t.elapsed=t.duration;
      return 'Araç terminale yaklaşıyor.';
    case 'reserve':
      if(!t||t.phase==='result'||t.phase==='departure') return 'Aktif sipariş yok.';
      t.reserved=!t.reserved;
      return t.reserved?'Kalan ürünler gruba ayrıldı.':'Ürünler genel satışa açıldı.';
    case 'finish':
      if(t?.phase!=='result') return 'Sefer sürüyor.';
      r.active=null;
      if(r.autoEnabled) r.remainingSec=r.terminal===3?60:90;
      return 'Rapor kaydedildi.';
    case 'priority':
      if(id!=='group' && id!=='normal' && id!=='balanced') return 'Geçersiz görev.';
      if(t && t.phase!=='result') r.priority=id;
      else if(s.officeLevel>=4 || isGodMode(s)) r.priority=r.preset=id;
      else return 'Kalıcı talimatlar için Ofis Sv.4 gerekli.';
      return 'Görev önceliği güncellendi.';
    case 'specialty': {
      const role=key as StaffId;
      if(!['attendant','cashier','barista','warehouseClerk'].includes(key)||!['fast','save'].includes(val)) return 'Tanımsız uzmanlık.';
      if(!s.staff[role] || !(s.staffOps.training[role]>=1 || s.staffRoster.some(m=>m.role===role&&m.level>=2))) return 'Önce eğitim veya terfi gerekiyor.';
      r.specialties[role]=val==='fast'?'fast':'save';
      return 'Uzmanlık değişti. Malzeme tutarı yeni siparişlerde hesaplanır.';
    }
    case 'terminal': {
      const cost=TERMINAL_COSTS[r.terminal];
      if(id!=='' && Number(id)!==r.terminal) return 'Terminal seviyesi değişti.';
      if(!cost) return 'Terminal en üst seviyede.';
      if(!isGodMode(s) && s.officeLevel<r.terminal+2) return 'Ofis Sv.'+(r.terminal+2)+' gerekli.';
      if(!isGodMode(s) && s.cash<cost) return 'Bakiye yetersiz.';
      spendCash(s,cost);
      return 'Yolcu Terminali · Sv.'+(++r.terminal);
    }
    case 'product': {
      const p=PRODUCTS.find(x=>x.id===id);
      if(!p) return 'Ürün bulunamadı.';
      const displayed=PRODUCTS.filter(x=>x.stock===p.stock && r.products.includes(x.id));
      if(r.products.includes(p.id)){
        if(displayed.length===1) return 'En az bir ürün sergilenmeli.';
        r.products=r.products.filter(x=>x!==p.id);
      } else {
        if(displayed.length>=2) return 'Önce vitrinde bir yer aç.';
        r.products.push(p.id);
      }
      return 'Vitrin yenilendi. Mevcut siparişler korunuyor.';
    }
    case 'shipping':
      if(id==='standard'||id==='express'||id==='bulk') r.shipping=id;
      return 'Teslimat seçimi sonraki siparişlerde geçerli.';
    default: return 'İşlem kullanılamıyor.';
  }
}

function serve(s:State,t:Trip){
  const fuel=t.liters/t.guests;
  const god=isGodMode(s);
  if(!god && s.supplies[t.stock]+0.0001<t.units) return 'Ürün stoğu yetersiz';
  if(!god && s.fuels[t.fuel]<fuel) return 'Yakıt yetersiz';
  if(!god && t.rooms && getMotelCapacity(s)-s.motelGuestsCheckedIn<t.rooms) return 'Boş oda yok';
  if(!god){
    s.supplies[t.stock]=Math.max(0,Math.round((s.supplies[t.stock]-t.units)*100)/100);
    s.fuels[t.fuel]-=fuel;
  }
  const amount=t.price+Math.round(fuelSale(s,t.chapter,t.fuel,t.liters)/t.guests);
  const extra=s.routes.priority==='group'?Math.min(s.cash,Math.round(t.price*0.1)):0;
  t.revenue+=amount;
  t.materials+=fuel*inventoryCost(s,t.fuel)+t.units*inventoryCost(s,t.stock);
  t.overtime+=extra;
  spendCash(s,extra);
  addCash(s,amount);
  s.stats.litersSold+=fuel;
  if(t.served===0) s.stats.carsServed++;
  recordDailyMetric(s,{litersSold:fuel,carsServed:t.served===0?1:0});
  if(t.stock!=='dinerStock') recordFacilityTransaction(s,t.stock==='marketStock'?'market':'highwayCafe',t.price);
  else recordDailyMetric(s,{facilityName:'Lokanta',facilityRevenue:t.price});
  recordLoyaltyVisit(s,fuel);
  const day=s.dailyTracker;
  day.routeOrders=(day.routeOrders??0)+1;
  day.routeRevenue=(day.routeRevenue??0)+amount;
  t.served++;
  if(t.served===t.guests && t.rooms){
    // A short stay is settled now, separately from ordinary overnight checkouts.
    const stay=t.rooms*280;
    addCash(s,stay);
    recordDailyMetric(s,{facilityName:'Motel',facilityRevenue:stay,motelCheckouts:t.rooms});
    t.revenue+=stay;
    day.routeRevenue+=stay;
  }
  t.profit=Math.round(t.revenue-t.materials-t.overtime);
  return '';
}

function finish(s:State,t:Trip){
  const r=s.routes;
  t.success=t.served===t.guests;
  s.dailyTracker.missedOrders=(s.dailyTracker.missedOrders??0)+t.guests-t.served;
  const preferred=[t.wait<=5,s.pricingPolicy==='economic',t.success,s.facilities.evCharger>0,
    s.rearFacilities.driverRest>0,s.facilities.tireService>0][t.regular];
  const repeat=r.visits[t.regular]>0;
  r.visits[t.regular]++;
  if(t.success){
    r.wins[t.chapter]++;
    t.bonus=r.wins[t.chapter]>1 ? 0 : Math.floor(t.revenue*(preferred ? 0.15 : 0.08));
    addCash(s,t.bonus);
  }
  t.materials=Math.round(t.materials);
  t.profit=t.revenue+t.bonus-t.materials-t.overtime;
  const praise=['Hiç beklemeden teslim aldım.','Fiyatlar tam bana göre.','Yolcularımın hepsi hazır!',
    'Şarj ünitesini açık buldum.','Yolda böyle bir mola iyi geldi.','Bakım atölyeniz çok iyi.'];
  t.comment=t.success ? (repeat?'Yine buradayım! ':'')+(preferred?praise[t.regular]:'Bir sonraki molada tercihim: '+REGULARS[t.regular].preference+'.')
    : (t.problem||'Servis süresi doldu')+' · '+(t.guests-t.served)+' sipariş yetişmedi.';
  const {chapter,serial,guests,served,revenue,materials,overtime,bonus,profit,wait,regular,comment,success}=t;
  const report:TripReport={chapter,serial,guests,served,revenue,materials,overtime,bonus,profit,wait,regular,comment,success};
  r.reports=[report,...r.reports].slice(0,20);
  r.priority=r.preset;
  t.phase='result';
  t.elapsed=0;
  t.duration=1;
}

export function nextService(s:State){
  const r=s.routes;
  const first=r.terminal===3 && r.booked>=0?r.booked:r.autoChapter;
  let reason='Önce bir hat tamamla.';
  for(let offset=0;offset<(r.terminal===3 && r.booked<0?ROUTES.length:1);offset++){
    const i=(Math.max(first,0)+offset)%ROUTES.length;
    if(!r.wins[i] && i!==r.booked) continue;
    for(const size of ['full','small']){
      const q=routeQuote(s,i,size==='small');
      reason=q.lock || (q.missing?'Ürün bekleniyor':!isGodMode(s) && s.fuels[q.fuel]<q.liters?'Yakıt bekleniyor':
        !isGodMode(s) && q.rooms>getMotelCapacity(s)-s.motelGuestsCheckedIn?'Oda bekleniyor':'');
      if(!reason) return {i,size,reason};
    }
  }
  return {i:first,size:'',reason};
}

// Called once by the economy clock. Phaser only draws this state, never pays rewards.
export function advanceRoute(s:State,dt:number):string {
  const t=s.routes.active;
  const r=s.routes;
  if(s.started && dt>0 && r.autoEnabled && r.terminal>=2){
    if(t?.phase==='result'){
      t.elapsed+=dt;
      if(t.elapsed>=5) routeAction(s,'finish','');
      return '';
    }
    if(!t){
      r.remainingSec=Math.max(0,r.remainingSec-dt);
      if(r.remainingSec>0) return '';
      const {i,size,reason}=nextService(s);
      if(reason){ r.remainingSec=15; return ''; }
      const message=routeAction(s,'start',i+':'+size);
      if(r.terminal===3) r.autoChapter=(i+1)%ROUTES.length;
      return message;
    }
  }
  if(!s.started || !t || t.phase==='result'||dt<=0) return '';
  t.elapsed+=dt;
  if(t.phase==='service' && t.served<t.guests){
    const product=PRODUCTS.find(p=>p.id===t.product)!;
    const team=roles(t.stock);
    const fast=team.filter(role=>s.staff[role]>0 && s.routes.specialties[role]==='fast').length;
    const speed=getStaffEfficiencyMultiplier(s)*getRosterRoleSpeedMultiplier(s,team[0])*
      (1+fast*0.12+(s.routes.terminal>=2?0.16:0))*
      (s.routes.priority==='group'?1.35:s.routes.priority==='normal'?0.8:1);
    if(t.delay>0) t.delay=Math.max(0,t.delay-dt);
    else t.progress+=dt*speed;
    if(t.progress>=product.seconds){
      t.problem=serve(s,t);
      if(t.problem){t.wait+=dt;t.progress=product.seconds;}
      else {
        t.progress=0;
        if(t.served===Math.ceil(t.guests/2)) t.delay=groupDelay(t.chapter);
      }
    }
  }
  if(t.elapsed<t.duration && !(t.phase==='service' && t.served===t.guests)) return '';
  t.elapsed=0;
  switch(t.phase){
    case 'prep': t.phase='arrival';t.duration=9;return 'Sefer aracı istasyona giriyor.';
    case 'arrival': t.phase='service';t.duration=t.service;return 'Yolcular geldi. Servis başladı.';
    case 'service': t.phase='departure';t.duration=9;t.reserved=false;return 'Servis bitti. Yolcular araca dönüyor.';
    case 'departure': finish(s,t);return (t.success?'Sefer tamamlandı':'Sefer sona erdi')+' · '+t.served+'/'+t.guests+' sipariş';
  }
}

export function routeSignature(s:State){
  const r=s.routes, t=r.active;
  return [r.autoEnabled,r.autoChapter,Math.ceil(r.remainingSec),r.terminal,r.booked,r.serial,r.wins.join(),r.priority,r.shipping,r.products.join(),Object.values(r.specialties).join(),
    r.declined,t?.phase,t?.served,t?.reserved,t?.problem,Math.floor(t?.elapsed??0),
    s.cash>=(TERMINAL_COSTS[r.terminal]??Infinity)].join('|');
}
