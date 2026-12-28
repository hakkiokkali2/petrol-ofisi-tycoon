import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialSaveData, createRuntimeState, PATCH_NOTES } from '../src/core/config';
import { consumeSupply, finalizeDailyZReport, getSupplyOrderQuote, getFinanceSummary, stepEconomy } from '../src/core/economy';
import { advanceRoute, routeAction, routeQuote, ROUTES } from '../src/core/routes';
import { extractSaveData, importSaveCode, exportSaveCode } from '../src/core/saveSystem';
import { passengerModel, PEDESTRIAN_KEYS, TRAVELER_KEYS } from '../src/assets/v23CharactersTextures';
import { acceptContract, recordContractProgress, shouldAutoOrderSupply, tryResolveCrossSellCombo } from '../src/core/economy';
import type { RuntimeGameState as State } from '../src/core/types';
import { cameraPanLimit, terminalPan } from '../src/game/camera';
import { TripClock, coachPose } from '../src/game/routeVisitors';

test('terminal stays visible when watch mode changes from desktop to portrait and back',()=>{
  for (const width of [860,980,1100,1200]) {
    const total=width+250;
    for (const [w,h] of [[1366,700],[390,737],[844,320],[768,950],[1366,700]]) {
      const zoom=2.4*Math.min(w*.99/total,h*.98/1100);
      const xLimit=cameraPanLimit(total,w/zoom)+Math.min(112,width*.1);
      const yLimit=cameraPanLimit(1100,h/zoom)+Math.min(120,h*.14/zoom);
      const target=terminalPan(width,250,310,xLimit,yLimit);
      const center=total/2+target.x;
      assert.ok(center+w/(2*zoom)>=width+212);
      assert.ok(center-w/(2*zoom)<=width);
      assert.ok(Math.abs(target.x)<=xLimit && Math.abs(target.y)<=yLimit);
    }
  }
});

function ready(){
  const s=createRuntimeState(createInitialSaveData('V26'),false);
  Object.assign(s,{started:true,cash:2e6,officeLevel:5,stationExpansion:4,rearLandUnlocked:true,eastWingUnlocked:true});
  Object.assign(s.facilities,{market:1,highwayCafe:1});
  Object.assign(s.hospitality,{motel:3,diner:2});
  s.investments.heavyTruckBay=1;
  s.upgrades.pumps=4;
  s.routes.terminal=3;
  s.fuels.dizel=300;
  return s;
}
function resume(s:State){
  const parsed=importSaveCode(exportSaveCode(extractSaveData(s)));
  assert.ok(parsed.ok);
  const after=createRuntimeState(parsed.data,true);
  after.started=true;
  return after;
}
function run(s:State,seconds:number){
  for(let i=0;i<seconds*10;i++) advanceRoute(s,.1);
}

test('arrival advances between economy ticks, pauses and resumes without moving the save clock',()=>{
  const s=ready();
  routeAction(s,'start','6:full');
  routeAction(s,'depart','');
  advanceRoute(s,.1);
  const t=s.routes.active!;
  const clock=new TripClock();
  const before=clock.frame(t,.016,1);
  const next=clock.frame(t,.016,1);
  assert.ok(coachPose(next).x<coachPose(before).x);
  assert.equal(t.elapsed,0);
  assert.equal(clock.frame(t,0,1).elapsed,0);
  const restored=resume(s).routes.active!;
  assert.deepEqual(coachPose(restored),coachPose(before));
  run(s,10);
  assert.equal(clock.frame(t,.016,1).elapsed,t.elapsed);
  assert.equal(t.phase,'service');
});

test('pending reservation and completed trip survive a POT6 round trip without another payment',()=>{
  let s=ready();
  routeAction(s,'start','0:full');
  routeAction(s,'book','6');
  run(s,150);
  const paid=s.cash;
  s=resume(s);
  run(s,120);
  assert.equal(s.routes.active?.phase,'result');
  assert.equal(s.cash,paid);
  assert.equal(s.routes.reports.length,1);
  assert.equal(s.routes.booked,6);
  routeAction(s,'finish','');
  routeAction(s,'decline','6');
  assert.equal(s.routes.booked,-1);
});

test('a trip protects contract time and progress and defers new decisions',()=>{
  const s=ready();
  s.stats.carsServed=10;
  s.nextDecisionCooldownSec=0;
  assert.ok(acceptContract(s,'express_rush').ok);
  const before=s.activeContract!.remainingSec;
  routeAction(s,'start','0:full');
  stepEconomy(s,.2);
  recordContractProgress(s,'cars',1);
  assert.equal(s.activeContract!.progress,0);
  assert.equal(s.activeContract!.remainingSec,before);
  assert.equal(s.pendingDecision,null);
  run(s,180);
  stepEconomy(s,.2);
  recordContractProgress(s,'cars',1);
  assert.equal(s.activeContract!.progress,1);
  assert.ok(s.activeContract!.remainingSec<before);
});

test('cross-selling respects reserved products and cash reserve allows a single urgent order',()=>{
  const s=ready();
  s.supplies.marketStock=20;
  s.supplies.cafeStock=12;
  s.staff.warehouseClerk=1;
  s.cash=5500;
  s.cashReserve=5000;
  routeAction(s,'start','0:full');
  assert.equal(tryResolveCrossSellCombo(s,'evCharger',0)?.triggered,false);
  assert.equal(s.supplies.marketStock,20);
  assert.equal(shouldAutoOrderSupply(s),'marketStock');
  routeAction(s,'reserve','');
  assert.equal(tryResolveCrossSellCombo(s,'evCharger',0)?.triggered,true);
  assert.equal(s.supplies.marketStock,18.2);
});

test('V26 legacy station retains its levels and archive',()=>{
  const old=createInitialSaveData();
  delete old.routes;
  old.upgrades.pumps=3;
  const s=resume(createRuntimeState(old,true));
  assert.equal(s.upgrades.pumps,3);
  assert.equal(s.routes.wins.length,15);
  assert.equal(s.routes.active,null);
  assert.ok(routeQuote(s,0).lock);
  assert.equal(PATCH_NOTES[0].version,'v28.0');
});

test('all 15 chapters are reachable, each transaction and completion only settles once',()=>{
  let s=ready();
  for(let i=0;i<ROUTES.length;i++){
    Object.assign(s.supplies,{marketStock:100,cafeStock:100,dinerStock:100});
    s.fuels.benzin=s.fuels.dizel=300;
    const q=routeQuote(s,i);
    assert.equal(q.lock,'');
    routeAction(s,'start',i+':full');
    routeAction(s,'priority','group');
    routeAction(s,'depart','');
    run(s,17);
    s=resume(s);
    const t=s.routes.active!;
    assert.equal(t.chapter,i);
    run(s,160);
    assert.equal(t.phase,'result');
    assert.ok(t.success,ROUTES[i].title+' '+t.served+'/'+t.guests);
    assert.equal(t.profit,t.revenue+t.bonus-t.materials-t.overtime);
    assert.ok(t.bonus<=.15*t.revenue);
    assert.equal(s.routes.priority,'balanced');
    const cash=s.cash;
    run(s,25);
    assert.equal(s.cash,cash);
    assert.equal(s.routes.wins[i],1);
    routeAction(s,'finish','');
  }
  assert.equal(s.routes.reports.length,15);
  assert.equal(s.routes.visits.filter(Boolean).length,6);
  s.supplies.marketStock=100;
  routeAction(s,'start','0:small');
  run(s,180);
  assert.equal(s.routes.active?.bonus,0);
  assert.equal(s.routes.wins[0],2);
});

test('product reservation, shortage, missed orders and daily cash survive a partial trip',()=>{
  let s=ready();
  s.supplies.marketStock=10;
  routeAction(s,'start','0:full');
  assert.equal(consumeSupply(s,'marketStock',2),false);
  routeAction(s,'reserve','');
  assert.equal(consumeSupply(s,'marketStock',1),true);
  routeAction(s,'reserve','');
  routeAction(s,'depart','');
  run(s,16);
  s=resume(s);
  assert.equal(s.routes.active?.served,1);
  const cash=s.cash;
  run(s,100);
  const t=s.routes.active!;
  assert.equal(t.success,false);
  assert.equal(s.cash,cash);
  assert.equal(t.bonus,0);
  assert.ok(t.wait>0);
  assert.equal(s.supplies.marketStock,4);
  const z=finalizeDailyZReport(s);
  assert.equal(z.missedOrders,3);
  assert.equal(z.routeOrders,1);
  assert.equal(z.routeRevenue,t.revenue);
  routeAction(s,'finish','');
  assert.equal(routeQuote(s,0).extraPrep,15);
  assert.equal(routeQuote(s,6).extraPrep,0);
});

test('quoted contribution includes the office priority and excludes the first-win bonus',()=>{
  const s=ready();
  routeAction(s,'priority','group');
  const quote=routeQuote(s,0);
  routeAction(s,'start','0:full');
  run(s,140);
  const t=s.routes.active!;
  assert.ok(t.overtime>0 && t.bonus>0);
  assert.equal(t.profit-t.bonus,quote.profit);
});

test('gates, specialist training, terminal stale clicks and booking',()=>{
  const s=ready();
  s.routes.terminal=0;
  assert.ok(routeQuote(s,6).lock);
  routeAction(s,'terminal','0');
  routeAction(s,'terminal','0');
  assert.equal(s.routes.terminal,1);
  assert.equal(routeQuote(s,6).lock,'');
  routeAction(s,'specialty','cashier:save');
  assert.equal(s.routes.specialties.cashier,undefined);
  s.staff.cashier=1;
  s.staffOps.training.cashier=1;
  const units=routeQuote(s,0).units;
  routeAction(s,'specialty','cashier:save');
  assert.ok(routeQuote(s,0).units<units);
  routeAction(s,'start','0:small');
  routeAction(s,'book','6');
  assert.equal(s.routes.booked,-1);
  s.routes.terminal=3;
  routeAction(s,'book','6');
  assert.equal(resume(s).routes.booked,6);
  routeAction(s,'start','6:small');
  assert.equal(s.routes.active?.chapter,0);
});

test('shipping costs, inventory valuation, route timer and event overlap',()=>{
  const s=ready();
  s.supplies.marketStock=0;
  const quote=()=>getSupplyOrderQuote(s,'marketStock').cost;
  const normal=quote();
  routeAction(s,'shipping','express');
  assert.ok(quote()>normal);
  routeAction(s,'shipping','bulk');
  assert.ok(quote()<normal);
  s.routes.unitCosts.marketStock=4;
  s.supplyRates={marketStock:1};
  assert.equal(getFinanceSummary(s).productCostPerMin,240);
  s.settings.timeLock='night';
  s.nextEventCooldownSec=0;
  routeAction(s,'start','0:small');
  s.started=false;
  run(s,200);
  assert.equal(s.routes.active?.elapsed,0);
  s.started=true;
  assert.equal(stepEconomy(s,.1).eventStarted,null);
  run(s,200);
  assert.equal(s.routes.active?.phase,'result');
});

test('36 distinct customer sprites, stable lead and no duplicate models for 12 seats',()=>{
  assert.equal(new Set([...PEDESTRIAN_KEYS,...TRAVELER_KEYS]).size,36);
  for(let regular=0;regular<6;regular++){
    for(let serial=1;serial<=50;serial++){
      const party=Array.from({length:12},(_,i)=>TRAVELER_KEYS[passengerModel(regular,serial,i)]);
      assert.ok(party.every(Boolean));
      assert.equal(new Set(party).size,12);
      assert.equal(party[0],TRAVELER_KEYS[passengerModel(regular,1,0)]);
    }
  }
});

test('timetable respects locks, shortages, resume and ten autonomous cycles',()=>{
  let s=ready();
  s.routes.terminal=1;
  routeAction(s,'auto','0');
  assert.ok(!s.routes.autoEnabled);
  s.routes.terminal=2;
  s.routes.wins[0]=1;
  routeAction(s,'auto','0');
  s.fuels.benzin=0;
  run(s,100);
  assert.equal(s.routes.serial,0);
  for(let i=1;i<=10;i++){
    s.fuels.benzin=300;
    s.supplies.marketStock=100;
    for(let j=0;j<250 && s.routes.active?.phase!=='result';j++) run(s,1);
    assert.equal(s.routes.active?.phase,'result');
    const cash=s.cash;
    s=resume(s);
    run(s,7);
    assert.equal(s.routes.active,null);
    assert.equal(s.cash,cash);
    assert.equal(s.routes.reports.length,i);
    assert.equal(s.routes.serial,i);
  }
  routeAction(s,'auto','off');
  run(s,240);
  assert.equal(s.routes.serial,10);
});

import { pickFuelVehicleAndType } from '../src/core/economy';
import { vehicleLength,precipitation } from '../src/core/living';

test('night traffic has more buses and trucks and never loses cars',()=>{
  const s=ready();
  function mix(hour:number){
    s.dayTimeHours=hour;
    const pool=Array.from({length:1000},(_,i)=>pickFuelVehicleAndType(s,()=>i/1000).kind);
    assert.ok(pool.filter(k=>k==='sedan').length>=159);
    return pool.filter(k=>k==='truck'||k==='bus').length;
  }
  assert.ok(mix(23)>mix(12));
  for(let hour=0;hour<24;hour++) mix(hour);
  assert.ok(vehicleLength('moto_ev')<vehicleLength('car_sedan_0'));
  assert.ok(vehicleLength('heavy_dump_truck')>vehicleLength('car_suv_1'));
  assert.ok(precipitation('summer',12,false)<precipitation('autumn',12,false));
});

test('reserved line first, auto waits during pause and respects active trips',()=>{
  const s=ready();
  s.routes.wins[0]=1;
  s.routes.booked=3;
  s.supplies.marketStock=100;
  s.fuels.dizel=300;
  routeAction(s,'auto','0');
  advanceRoute(s,0);
  assert.equal(s.routes.serial,0);
  advanceRoute(s,.1);
  assert.equal(s.routes.active?.chapter,3);
  assert.equal(s.routes.booked,-1);
  routeAction(s,'auto','off');
  run(s,1);
  assert.equal(s.routes.serial,1);
});

import { chooseSubject,nightShade } from '../src/game/filmDirector';
test('film avoids recent subjects and handles an empty station',()=>{
 assert.equal(chooseSubject([],[],0),undefined);
 assert.equal(chooseSubject([{id:1},{id:2}],[1],0)?.id,2);
 assert.equal(chooseSubject([{id:1}],[1],0)?.id,1);
 assert.equal(nightShade(1,'normal'),.43);
 assert.ok(nightShade(1,'bright')<nightShade(1,'dim'));
});

test('night brightness survives export and old settings default safely',()=>{
 const s=ready();
 s.settings.nightBrightness='bright';
 assert.equal(resume(s).settings.nightBrightness,'bright');
 delete s.settings.nightBrightness;
 assert.equal(resume(s).settings.nightBrightness,'normal');
});
