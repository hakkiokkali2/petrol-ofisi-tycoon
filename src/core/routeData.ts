import type { ProductId, RouteState, Shipping, Trip, TripReport } from './routeTypes';
import type { SupplyId, RuntimeGameState } from './types';

export const PRODUCTS: {id:ProductId; name:string; stock:SupplyId; price:number; units:number; seconds:number}[] = [
  {id:'water', name:'Su', stock:'marketStock', price:45, units:2, seconds:3},
  {id:'sandwich', name:'Sandviç', stock:'marketStock', price:110, units:5, seconds:5},
  {id:'pack', name:'Yol paketi', stock:'marketStock', price:185, units:8, seconds:7},
  {id:'coffee', name:'Kahve', stock:'cafeStock', price:125, units:4, seconds:5},
  {id:'simit', name:'Simit', stock:'cafeStock', price:85, units:3, seconds:4},
  {id:'meal', name:'Sıcak menü', stock:'dinerStock', price:265, units:7, seconds:8},
];
export const SHIPPING: Record<Shipping,{label:string;price:number;speed:number}> = {
  standard:{label:'Standart',price:1,speed:1},
  express:{label:'Ekspres',price:1.25,speed:1.5},
  bulk:{label:'Toplu',price:0.88,speed:0.75},
};
export const TERMINAL_COSTS = [12000,42000,135000];
export const REGULARS = [
  {name:'Kurye Deniz', preference:'Hızlı teslim'},
  {name:'Taksici Murat', preference:'Ekonomik yakıt'},
  {name:'Kaptan Selin', preference:'Tüm yolculara servis'},
  {name:'Gezgin Ece', preference:'Açık şarj ünitesi'},
  {name:'Şoför Fikret', preference:'Şoför dinlenme tesisi'},
  {name:'Klasikçi Kemal', preference:'Özenli araç bakımı'},
];

const cityData = [
  ['İstanbul','Boğaz Servis','2 pompa ve market','İstanbul hat levhası'],
  ['Ankara','Başkent Posta','Ofis Sv.2 ve market','Posta aracı kaplaması'],
  ['İzmir','Ege Tur','Kafe ve terminal','Ege otobüs deseni'],
  ['Antalya','Toros Tatil','Motel, lokanta ve terminal Sv.2','Işıklı motel tabelası'],
  ['Avrupa','Atlas Lojistik','Ofis Sv.5, TIR peronu, market ve terminal Sv.3','Uluslararası giriş kemeri'],
];
export const ROUTES = [
  ['İlk servis','Minibüs için ilk yol paketlerini hazırla.'],
  ['İşe yetişenler','Sabah trafiğinde hızlı bir kahvaltı servisi yap.'],
  ['Vardiya devri','İki dalgada gelen yolcuları yola çıkar.'],
  ['Gece postası','Dizel depolarını ve rafları gece ekibi için doldur.'],
  ['Çift dağıtım','İkinci ekip gelmeden ilk teslimatı tamamla.'],
  ['Kesintisiz hat','Yoğun kargo vardiyasında yakıtı tükenmeden yetiştir.'],
  ['Kıyı seferi','İlk tur grubuna kafede mola verdir.'],
  ['Kahvaltı molası','Tur otobüsünü kahve ve taze simitle karşıla.'],
  ['İki kafile','İkinci grup için stok ayır, ilk grubu bekletme.'],
  ['Aile yolculuğu','Yolculara sıcak yemek ve oda hazırla.'],
  ['Sahil odaları','İki oda ayır ve akşam yemeğini yetiştir.'],
  ['Dönüş sabahı','Konukların dönüş yoluna hazır çıkmasını sağla.'],
  ['Soğuk zincir','Dizel ve hızlı market servisiyle yola devam ettir.'],
  ['Uzun yol ekibi','Dinlenme alanını ve kasa ekibini hazırla.'],
  ['Sınır ötesi','İki dalgalı son filoya eksiksiz hizmet ver.'],
].map(([title,description],i)=>{
  const [city,company,requirement,reward] = cityData[Math.floor(i/3)];
  return {city,company,requirement,reward,title,description};
});

const num = (n:unknown, max=1e9) => typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.min(n,max)) : 0;
const int = (n:unknown,max=1e9) => Math.floor(num(n,max));
const priority = (p:unknown) => p === 'normal' || p === 'group' ? p : 'balanced';
function cleanReport(v:Partial<TripReport>): TripReport {
  const guests = Math.max(1,int(v.guests,12));
  return {
    serial:int(v.serial), chapter:int(v.chapter,14), guests, served:int(v.served,guests),
    revenue:num(v.revenue),materials:num(v.materials),overtime:num(v.overtime),bonus:num(v.bonus),
    profit:typeof v.profit==='number' && Number.isFinite(v.profit) ? Math.max(-1e9,Math.min(1e9,v.profit)) : 0,
    wait:num(v.wait,600), regular:int(v.regular,5),
    comment:typeof v.comment === 'string'?v.comment.replace(/[<>&"']/g,'').slice(0,180):'',
    success:v.success===true,
  };
}
function cleanTrip(t?:Trip|null): Trip|null {
  if (!t || !Number.isInteger(t.chapter) || !ROUTES[t.chapter] ||
      !['prep','arrival','service','departure','result'].includes(t.phase)) return null;
  const product = PRODUCTS.find(p=>p.id===t.product);
  if (!product) return null;
  const duration=Math.max(1,num(t.duration,300));
  return {...cleanReport(t), phase:t.phase, elapsed:num(t.elapsed,duration), duration,
    service:Math.max(1,num(t.service,240)), reserved:t.reserved===true, stock:product.stock,
    product:product.id, units:Math.max(1,num(t.units,8)),price:num(t.price,500),
    fuel:t.fuel==='dizel'?'dizel':'benzin',liters:int(t.liters,360),rooms:int(t.rooms,3),
    progress:num(t.progress,20),problem:typeof t.problem==='string'?t.problem.replace(/[<>&"']/g,'').slice(0,90):'',
    small:t.small===true, delay:num(t.delay,30)};
}
export function normalizeRoutes(raw?:unknown): RouteState {
  const v = (raw ?? {}) as Partial<RouteState>;
  const products:ProductId[]=[];
  for(const stock of ['marketStock','cafeStock','dinerStock']){
    const options=PRODUCTS.filter(p=>p.stock===stock);
    const ids=options.filter(p=>Array.isArray(v.products)&&v.products.includes(p.id));
    products.push(...(ids.length?ids:options).slice(0,2).map(p=>p.id));
  }
  const specialties:RouteState['specialties']={};
  for(const role of ['attendant','cashier','warehouseClerk','barista'] as const){
    const value=v.specialties?.[role];
    if(value==='fast'||value==='save') specialties[role]=value;
  }
  const unitCosts:RouteState['unitCosts']={};
  for(const key of ['benzin','dizel','lpg','marketStock','dinerStock','cafeStock'] as const){
    const cost=v.unitCosts?.[key];
    if(typeof cost==='number' && Number.isFinite(cost) && cost>=0 && cost<=100) unitCosts[key]=cost;
  }
  const chapterIndex = (n:unknown) => typeof n==='number' && Number.isInteger(n) && ROUTES[n] ? n : -1;
  const active = cleanTrip(v.active);
  return {unitCosts,autoEnabled:int(v.terminal,3)>=2 && v.autoEnabled===true,
    autoChapter:chapterIndex(v.autoChapter),remainingSec:Math.max(0,Math.min(90,Number(v.remainingSec)||0)),booked:chapterIndex(v.booked),
    terminal:int(v.terminal,3),serial:Math.max(int(v.serial),active?.serial??0),declined:chapterIndex(v.declined),
    wins:ROUTES.map((_,i)=>int(v.wins?.[i])),visits:REGULARS.map((_,i)=>int(v.visits?.[i])),
    reports:Array.isArray(v.reports)?v.reports.filter(x=>x&&typeof x==='object').slice(0,20).map(cleanReport):[],
    active,products,specialties,priority:active && active.phase!=='result'?priority(v.priority):priority(v.preset),preset:priority(v.preset),
    shipping:v.shipping==='express'||v.shipping==='bulk'?v.shipping:'standard'};
}
export function reservedStock(s:RuntimeGameState,id:SupplyId){
  const t=s.routes?.active;
  return t?.reserved && t.stock===id && t.phase!=='result' && t.phase!=='departure' ? (t.guests-t.served)*t.units : 0;
}
export function busyRoute(s:RuntimeGameState) {
  return !!s.routes?.active && s.routes.active.phase!=='result';
}
