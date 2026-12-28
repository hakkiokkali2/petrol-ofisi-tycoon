import { FUEL_TYPE_LIST, SUPPLY_IDS } from './config';
import { SUPPLY_DEFS } from './config';
import { applySupplyDelivery, getMaxFuelCapacity, inventoryCost } from './economy';
import type { FuelType, RuntimeGameState, SupplyId } from './types';

type Cargo<K extends string> = Partial<Record<K, number>>;
interface Order<K extends string, Stop extends string> {
  id: string;
  target: K | 'all';
  paid: number;
  stage: 'arriving' | Stop | 'leaving';
  // Fractions stay valid when a station expansion changes the path length.
  pathProgress: number;
  unloadProgress: number;
  cargo: Cargo<K>;
  remaining: Cargo<K>;
  speedFactor: number;
}

export type TankerOrder = Order<FuelType, 'refilling'>;
export type SupplyOrder = Order<SupplyId, 'unloading'>;
export interface DeliveryState {
  tanker?: TankerOrder;
  supply?: SupplyOrder;
}

function fraction(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
}

function parseOrder<K extends string, Stop extends string>(
  raw: unknown, keys: readonly K[], stop: Stop, limit: number
): Order<K, Stop> | undefined {
  if (!raw || typeof raw !== 'object') return;
  const o = raw as Order<K, Stop>;
  if (typeof o.id !== 'string' || !o.id.length || o.id.length > 80 ||
      (o.target !== 'all' && !keys.includes(o.target)) ||
      !['arriving', stop, 'leaving'].includes(o.stage) ||
      !Number.isFinite(o.paid) || o.paid < 0) return;
  const cargo: Cargo<K> = {};
  const remaining: Cargo<K> = {};
  for (const k of keys) {
    if (o.target !== 'all' && o.target !== k) continue;
    const total = o.cargo?.[k];
    if (typeof total !== 'number' || !Number.isFinite(total) || total <= 0 || total > limit) continue;
    const left = o.remaining?.[k];
    if (typeof left !== 'number' || !Number.isFinite(left) || left < 0 || left > total) return;
    cargo[k] = total;
    remaining[k] = o.stage === 'leaving' ? 0 : left;
  }
  if (!Object.keys(cargo).length) return;
  return {
    id: o.id, target: o.target, stage: o.stage, paid: o.paid, cargo, remaining,
    speedFactor: o.speedFactor === 1.5 || o.speedFactor === 0.75 ? o.speedFactor : 1,
    pathProgress: fraction(o.pathProgress),
    unloadProgress: o.stage === 'leaving' ? 1 : fraction(o.unloadProgress),
  };
}

export function normalizeDeliveries(raw: unknown): DeliveryState {
  const orders = raw as DeliveryState | undefined;
  return {
    tanker: parseOrder(orders?.tanker, FUEL_TYPE_LIST, 'refilling', 1e6),
    supply: parseOrder(orders?.supply, SUPPLY_IDS, 'unloading', 100),
  };
}

function order<K extends string>(target: K | 'all', cargo: Cargo<K>, paid: number, speedFactor = 1) {
  return {
    id: Date.now().toString(36) + '-' + Math.random().toString(36).slice(2),
    target, cargo: { ...cargo }, remaining: { ...cargo }, paid, speedFactor,
    stage: 'arriving' as const, pathProgress: 0, unloadProgress: 0,
  };
}

// The caller pays once and checkpoints both the purchase and its cargo together.
export function queueTanker(state: RuntimeGameState, target: TankerOrder['target'], cargo: Cargo<FuelType>, paid: number) {
  const orders = state.deliveries ??= {};
  if (orders.tanker) return false;
  orders.tanker = order<FuelType>(target, cargo, paid);
  state.tankerActive = true;
  state.tankerStage = 'arriving';
  state.tankerFuelTarget = target;
  return true;
}

export function queueSupply(state: RuntimeGameState, target: SupplyOrder['target'], cargo: Cargo<SupplyId>, paid: number, speedFactor = 1) {
  const orders = state.deliveries ??= {};
  if (orders.supply) return false;
  orders.supply = order<SupplyId>(target, cargo, paid, speedFactor);
  state.supplyTruckActive = true;
  return true;
}

// Transfer only the difference from the previous cumulative checkpoint, even
// if the same frame is replayed after loading. Shop stock uses hundredths.
function transfer<K extends string, Stop extends string>(
  o: Order<K, Stop>, keys: readonly K[], progress: number, hundredths: boolean
): Cargo<K> {
  o.unloadProgress = Math.max(o.unloadProgress, fraction(progress));
  const delta: Cargo<K> = {};
  for (const k of keys) {
    const left = o.remaining[k] ?? 0;
    if (!left) continue;
    const next = (o.cargo[k] ?? 0) * (1 - o.unloadProgress);
    const rest = Math.min(left, hundredths ? Math.round(next * 100) / 100 : next);
    delta[k] = left - rest;
    o.remaining[k] = rest;
  }
  if (o.unloadProgress === 1) {
    o.stage = 'leaving';
    o.pathProgress = 0;
  }
  return delta;
}

// Allocate the actual invoice proportionally to the cargo. Only value the
// increment that entered inventory, including after a partial delivery reload.
function revalue(s:RuntimeGameState, id:FuelType|SupplyId, old:number, added:number, unit:number){
  if(added>0) s.routes.unitCosts[id]=(old*inventoryCost(s,id)+added*unit)/(old+added);
}

export function refillTanker(state: RuntimeGameState, progress: number): boolean {
  const o = state.deliveries?.tanker;
  if (o?.stage !== 'refilling') return false;
  const delta = transfer(o, FUEL_TYPE_LIST, progress, false);
  const cap = getMaxFuelCapacity(state);
  for (const ft of FUEL_TYPE_LIST) {
    const qty=delta[ft]??0;
    if(qty>0){
      const added=Math.min(cap-state.fuels[ft],qty);
      const total=FUEL_TYPE_LIST.reduce((sum,id)=>sum+(o.cargo[id]??0),0);
      revalue(state,ft,state.fuels[ft],added,o.paid/Math.max(1,total));
      state.fuels[ft]+=added;
    }
  }
  if (o.unloadProgress < 1) return false;
  state.tankerStage = 'leaving';
  state.stats.tankersCalled++;
  return true;
}

export function unloadSupply(state: RuntimeGameState, progress: number): boolean {
  const o = state.deliveries?.supply;
  if (o?.stage !== 'unloading') return false;
  const delta=transfer(o,SUPPLY_IDS,progress,true);
  const weight=SUPPLY_IDS.reduce((sum,id)=>sum+(o.cargo[id]??0)*SUPPLY_DEFS[id].wholesaleCostPer100,0);
  for(const id of SUPPLY_IDS){
    const qty=Math.min(100-state.supplies[id],delta[id]??0);
    if(qty>0 && weight>0) revalue(state,id,state.supplies[id],qty,o.paid*SUPPLY_DEFS[id].wholesaleCostPer100/weight);
  }
  applySupplyDelivery(state,delta);
  return o.unloadProgress === 1;
}
