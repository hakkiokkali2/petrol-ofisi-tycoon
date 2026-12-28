import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialSaveData, createRuntimeState } from '../src/core/config';
import { queueTanker, queueSupply, refillTanker, unloadSupply, normalizeDeliveries } from '../src/core/delivery';
import { exportSaveCode, extractSaveData, importSaveCode } from '../src/core/saveSystem';
import type { RuntimeGameState } from '../src/core/types';
import {
  findRoadBlocker, getBayExitPathForLayout, getParkingEntryPathForLayout,
  getParkingExitPathForLayout, getStationLayout, getSupplyTruckEntryPathForLayout,
  getSupplyTruckExitPathForLayout, getTankerEntryPathForLayout, getTankerExitPathForLayout,
  samplePathAtDistance, type RoadOccupant, type SampledPath,
} from '../src/game/layout';

function reload(state: RuntimeGameState) {
  const loaded = importSaveCode(exportSaveCode(extractSaveData(state)));
  assert.ok(loaded.ok);
  return createRuntimeState(loaded.data, true);
}

test('POT6 carries both paid orders through the entrance queue, travel, partial unload and departure', () => {
  let s = reload(createRuntimeState(createInitialSaveData(), false));
  assert.equal(s.tankerActive || s.supplyTruckActive, false);
  s.fuels.benzin = 10;
  s.fuels.dizel = 25;
  s.supplies.marketStock = 12.12;
  s.supplies.cafeStock = 2;
  s.cash = 50;
  queueTanker(s, 'all', { benzin: 200, dizel: 100 }, 170);
  queueSupply(s, 'all', { marketStock: 87.88, cafeStock: 98 }, 130, 1.5);
  const ids = [s.deliveries!.tanker!.id, s.deliveries!.supply!.id];
  s = reload(s);
  assert.ok(s.tankerActive && s.supplyTruckActive);
  assert.equal(s.deliveries!.supply!.speedFactor, 1.5);
  assert.equal(queueSupply(s, 'cafeStock', { cafeStock: 12 }, 0), false);
  assert.equal(queueTanker(s, 'dizel', { dizel: 66 }, 0), false);
  assert.equal(refillTanker(s, 1), false);
  assert.equal(unloadSupply(s, 1), false);
  s.deliveries!.tanker!.pathProgress = 0.7;
  s.deliveries!.supply!.pathProgress = 0.1;
  s = reload(s);
  assert.equal(s.deliveries!.tanker!.pathProgress, 0.7);
  assert.equal(s.deliveries!.supply!.pathProgress, 0.1);
  s.deliveries!.tanker!.stage = 'refilling';
  s.deliveries!.supply!.stage = 'unloading';
  refillTanker(s, 0.5);
  unloadSupply(s, 0.5);
  assert.equal(s.fuels.benzin, 110);
  assert.equal(s.supplies.marketStock, 56.06);
  s.fuels.benzin -= 9;
  s.supplies.marketStock -= 10;
  s = reload(s);
  assert.equal(s.deliveries!.tanker!.remaining.benzin, 100);
  assert.equal(s.deliveries!.supply!.remaining.marketStock, 43.94);
  refillTanker(s, 0.5);
  unloadSupply(s, 0.5);
  for (let i = 51; i <= 100; i++) {
    assert.equal(refillTanker(s, i / 100), i === 100);
    assert.equal(unloadSupply(s, i / 100), i === 100);
  }
  s = reload(s);
  assert.deepEqual([s.deliveries!.tanker!.id, s.deliveries!.supply!.id], ids);
  assert.equal(s.deliveries!.tanker!.paid, 170);
  assert.equal(s.deliveries!.supply!.paid, 130);
  assert.equal(s.tankerStage, 'leaving');
  assert.equal(s.deliveries!.supply!.stage, 'leaving');
  assert.equal(refillTanker(s, 1), false);
  assert.equal(unloadSupply(s, 1), false);
  assert.equal(s.stats.tankersCalled, 1);
  assert.equal(s.cash, 50);
  assert.ok(Math.abs(s.fuels.benzin - 201) < 1e-8);
  assert.ok(Math.abs(s.fuels.dizel - 125) < 1e-8);
  assert.equal(s.supplies.marketStock, 90);
  assert.equal(s.supplies.cafeStock, 100);
});

test('Legacy and malformed cargo cannot create a truck or over-credit stock', () => {
  const s = createRuntimeState(createInitialSaveData(), false);
  queueSupply(s, 'marketStock', { marketStock: 50 }, 90, 0.75);
  assert.equal(normalizeDeliveries(s.deliveries).supply?.speedFactor, 0.75);
  s.deliveries!.supply!.remaining.marketStock = 51;
  assert.equal(normalizeDeliveries(s.deliveries).supply, undefined);
  assert.equal(normalizeDeliveries(undefined).tanker, undefined);
});

for (const tier of [1, 2, 3, 4]) {
  test(`Tier ${tier} shared exit clears 30 simulation minutes of parking, pump and delivery traffic`, (t) => {
    const L = getStationLayout(tier);
    type Vehicle = RoadOccupant & { exit?: SampledPath; speed: number; pause: number };
    const cars: Vehicle[] = [];
    let completed = 0, tankers = 0, trucks = 0, longest = 0;
    function spawn(uid: string, path: SampledPath, length: number, speed: number, exit?: SampledPath) {
      const pose = samplePathAtDistance(path, 0);
      if (cars.some(c => c.uid === uid || Math.hypot(c.x - pose.x, c.y - pose.y) < 115)) return;
      cars.push({ uid, path, exit, length, speed, pause: 0, dist: 0, waitTimer: 0, stuckSec: 0,
        moving: true, stage: exit ? 'entering' : 'exiting', ...pose });
    }
    const dt = 1 / 20;
    for (let step = 0; step < 1800 / dt; step++) {
      if (step < 1740 / dt) {
        if (step % 640 === 0) spawn('tanker', getTankerEntryPathForLayout(L), 102, 108, getTankerExitPathForLayout(L));
        if (step % 640 === 90) spawn('supply_truck', getSupplyTruckEntryPathForLayout(L), 62, 145, getSupplyTruckExitPathForLayout(L));
        if (step % 88 === 12) {
          const slot = Math.floor(step / 88) % L.parkingSlots.length;
          spawn('p_' + slot, getParkingEntryPathForLayout(L, slot), 54, 114, getParkingExitPathForLayout(L, slot));
        }
        if (step % 39 === 0) {
          const bay = (step / 39) % L.pumpBays.length;
          spawn('c_' + step, getBayExitPathForLayout(L, bay), 56, 118);
        }
      }
      for (let n = cars.length - 1; n >= 0; n--) {
        const car = cars[n];
        if (car.pause > 0) { car.pause -= dt; continue; }
        if (findRoadBlocker(L, car, cars)) {
          car.waitTimer += dt;
          longest = Math.max(car.waitTimer, longest);
          if (car.waitTimer > 35) {
            assert.fail(JSON.stringify(cars.map(c => [c.uid, Math.round(c.x), Math.round(c.y), findRoadBlocker(L, c, cars)?.uid])));
          }
          continue;
        }
        car.waitTimer = 0;
        car.moving = true;
        car.dist += car.speed * dt;
        Object.assign(car, samplePathAtDistance(car.path, car.dist));
        if (car.dist < car.path.totalLength) continue;
        if (car.exit) {
          car.path = car.exit;
          car.exit = undefined;
          car.stage = 'exiting';
          car.dist = 0;
          car.pause = 2.6;
          car.moving = false;
          Object.assign(car, samplePathAtDistance(car.path, 0));
        } else {
          completed++;
          if (car.uid === 'tanker') tankers++;
          if (car.uid === 'supply_truck') trucks++;
          cars.splice(n, 1);
        }
      }
    }
    t.diagnostic(`${completed} departures, ${tankers} tankers, ${trucks} trucks, longest wait ${longest.toFixed(1)} s`);
    assert.equal(cars.length, 0);
    assert.ok(completed > 1000 && tankers > 25 && trucks > 25);
  });
}
