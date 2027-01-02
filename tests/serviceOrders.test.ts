import { ServiceVisit } from "../src/game/three/services.ts";
import { Scene } from "three";
import { mapYard, yardHit, departurePose } from "../src/game/three/serviceYard.js";
import assert from "node:assert/strict";
import test from "node:test";
import {
  createInitialSaveData,
  createRuntimeState,
} from "../src/core/config.ts";
import {
  exportSaveCode,
  importSaveCode,
  extractSaveData,
} from "../src/core/saveSystem.ts";
import {
  admit,
  cancelQueued,
  center,
  closeCenterDay,
  finish,
  hire,
  normalizeCenter,
  orderPart,
  stepCenter,
  tireOptions,
  tireQuote,
  plate,
  moveShop,
  upgradeShop,
} from "../src/core/serviceOrders.ts";

test("v1.4 • lastik hizmeti kayıt sonrası kalan sürede tamamlanır", () => {
  const s = game(),
    c = center(s);
  s.facilitySubUpgrades.tire_nitrogen = 1;
  c.tireCount = 2;
  const visit = new ServiceVisit("tireService");
  visit.phase = "service";
  visit.tick(s, 3);
  assert.equal(c.tire, 2);
  assert.equal(c.tireProgress, 0.5);
  const next = reload(s),
    restored = new ServiceVisit("tireService");
  const expected = tireQuote(next, 2);
  assert.equal(restored.tick(next, 3), expected);
  assert.equal(center(next).lastTire, expected);
  assert.equal(center(next).tireProgress, 0);
  assert.equal(restored.tick(next, 1), 0);
  assert.equal(center(next).today.count, 1);
});
test("v1.4 • ödenmiş seri numarasıyla tekrar tahsilat yapılamaz", () => {
  const c = normalizeCenter({
    levels: { mechanic: 1 },
    history: [{ id: 42, task: 0, price: 980 }],
    jobs: [{ id: 42, task: 0, phase: 6, elapsed: 2 }],
  });
  assert.equal(c.jobs.length, 0);
});
test("v1.4.1 • parça seçimi, tüketim ve plaka geçmişi POT6 ile korunur", () => {
  const s = game(),
    c = center(s);
  upgradeShop(s, "mechanic");
  c.manualParts = [0];
  c.yardSlots = [2, 1, 0, 3, 4, 5];
  c.timer = 60;
  assert.ok(admit(c, 1));
  stepCenter(s, 3);
  stepCenter(s, 24);
  stepCenter(s, 2);
  const d = center(reload(s));
  assert.equal(d.used[0], 1);
  assert.deepEqual(d.manualParts, [0]);
  assert.equal(d.yardSlots[0], 2);
  assert.equal(d.history[0].day, 1);
  assert.equal(plate(d.history[0]), plate(d.jobs[0]));
  assert.equal(plate(d.jobs[0]), plate({ task: 1, id: 25 }));
});
test("v1.4.1 • kayıt çakışması, stok önerisi ve gün kapanışı", () => {
  const s = game(),
    c = center(s);
  assert.deepEqual(
    normalizeCenter({ yardSlots: [1, 1, 1, 1, 1, 1] }).yardSlots,
    [0, 1, 2, 3, 4, 5],
  );
  upgradeShop(s, "mechanic");
  c.inventory[0] = 0;
  c.manualParts = [0];
  c.disabled = [0, 2, 3];
  stepCenter(s, 0.1);
  assert.equal(c.missed[0], 1);
  assert.equal(c.shipments[0], 0);
  closeCenterDay(s);
  assert.equal(c.missed[0], 0);
  assert.equal(c.yesterday.noStock, 1);
  c.manualParts = [];
  c.timer = 0;
  stepCenter(s, 0.1);
  assert.ok(c.shipments[0] > 0);
});
test("v1.4.1 • taşınma çıkış bitene kadar bekler ve kayıtla devam eder", () => {
  const s = game(),
    c = center(s);
  upgradeShop(s, "mechanic");
  c.timer = 60;
  admit(c, 0);
  assert.ok(moveShop(c, "mechanic", 3));
  assert.equal(c.yardSlots[0], 0);
  assert.equal(admit(c, 0), false);
  const next = reload(s),
    d = center(next);
  for (const dt of [3, 12, 2]) stepCenter(next, dt);
  assert.equal(d.yardSlots[0], 0);
  stepCenter(next, 3);
  assert.equal(d.yardSlots[0], 3);
  assert.equal(d.yardSlots[3], 0);
  assert.ok(!d.moving);
});
test("v1.4.1 • en yüksek seviyede altı birim ve on bekleyen araç çizilir", () => {
  const s = game(),
    c = center(s);
  for (const id of Object.keys(c.levels)) c.levels[id] = 5;
  c.inventory.fill(20);
  for (const task of [0, 1, 2, 7, 8, ...Array(10).fill(8)])
    assert.ok(admit(c, task));
  const scene = new Scene(),
    update = mapYard(scene);
  for (let i = 0; i < 70; i++) {
    stepCenter(s, 0.2);
    update(c, false, "balanced");
  }
  assert.equal(
    yardHit(c, (x, z) => x === 19 && z < 0),
    "mechanic",
  );
  assert.equal(scene.children.filter((g) => g.visible).length, 7);
  update(undefined, false, "balanced");
  assert.ok(scene.children.every((g) => !g.visible));
});
function game() {
  const s = createRuntimeState(createInitialSaveData(), false);
  s.cash = 10000000;
  s.officeLevel = 5;
  s.facilities.tireService = 2;
  return s;
}
function reload(s: ReturnType<typeof game>) {
  const result = importSaveCode(exportSaveCode(extractSaveData(s)));
  assert.ok(result.ok);
  return createRuntimeState(result.data, true);
}
test("v1.4 • eski kayıt ücretsiz, kilit ve bakiye denetlenir", () => {
  const s = game();
  assert.equal(reload(s).serviceCenter, undefined);
  assert.equal(upgradeShop(s, "body"), false);
  s.cash = 1;
  assert.equal(upgradeShop(s, "mechanic"), false);
  assert.equal(s.cash, 1);
  s.facilitySubUpgrades.tire_nitrogen = 1;
  assert.deepEqual(tireOptions(s), [0, 1, 2]);
});
test("v1.4 • POT6 iş ortasında ve çıkışta tahsilatı tekrarlamaz", () => {
  const s = game();
  upgradeShop(s, "mechanic");
  const c = center(s);
  c.timer = 60;
  c.auto = false;
  assert.ok(admit(c, 1));
  stepCenter(s, 3);
  stepCenter(s, 10);
  const next = reload(s),
    d = center(next);
  assert.equal(d.jobs[0].elapsed, 10);
  assert.equal(d.inventory[0], 2);
  const cash = next.cash;
  stepCenter(next, 14);
  stepCenter(next, 2);
  assert.equal(next.cash, cash + 2320);
  assert.equal(finish(next, d.jobs[0]), false);
  const back = reload(next);
  stepCenter(back, 3);
  assert.equal(back.cash, next.cash);
  assert.equal(center(back).today.count, 1);
  closeCenterDay(back);
  assert.equal(center(back).yesterday.materials, 900);
  assert.equal(center(back).today.sales, 0);
});
test("v1.4 • iki cep, eksik stok, iptal ve tek teslimat", () => {
  const s = game();
  upgradeShop(s, "parking");
  upgradeShop(s, "mechanic");
  const c = center(s);
  c.timer = 60;
  c.auto = false;
  c.inventory[0] = 0;
  assert.equal(admit(c, 1), false);
  assert.ok(admit(c, 0));
  assert.ok(admit(c, 3));
  assert.ok(admit(c, 2));
  assert.equal(admit(c, 0), false);
  assert.equal(c.today.noRoom, 1);
  assert.equal(c.today.noStock, 1);
  assert.ok(cancelQueued(c, 2));
  assert.equal(cancelQueued(c, 2), false);
  assert.equal(c.inventory[2], 3);
  const cash = s.cash;
  assert.ok(orderPart(s, 0));
  assert.equal(orderPart(s, 0), false);
  stepCenter(s, 15);
  stepCenter(s, 1);
  assert.equal(s.cash, cash - 2700);
  assert.equal(c.inventory[0], 3);
});
test("v1.4 • sıra önceliği ve aç kalma koruması", () => {
  const s = game(),
    c = center(s);
  c.levels.mechanic = 1;
  c.levels.parking = 2;
  c.policy = 1;
  c.timer = 60;
  c.inventory.fill(3);
  for (const id of [2, 3, 0, 1, 2]) admit(c, id);
  const expected = [0, 1, 3];
  for (const task of expected) {
    c.jobs.find((j) => j.phase)!.phase = 7;
    stepCenter(s, 3);
    assert.equal(c.jobs.find((j) => j.phase)?.task, task);
  }
});
test("v1.4 • çekici bölme ayırır, doluyken çıkmaz, tek ücret alır", () => {
  const s = game(),
    c = center(s);
  c.levels.mechanic = 3;
  upgradeShop(s, "tow");
  c.timer = 60;
  const cash = s.cash;
  assert.ok(admit(c, 0, true));
  assert.equal(admit(c, 0, true), false);
  assert.ok(admit(c, 0));
  c.call = 10;
  assert.equal(admit(c, 0, true), false);
  c.jobs.pop();
  for (const dt of [10, 4, 10, 3, 10, 2]) stepCenter(s, dt);
  assert.equal(c.today.count, 1);
  assert.equal(s.cash, cash + 7284);
});
test("v1.4 • personel ve uzun işte tek alışveriş", () => {
  const s = game(),
    c = center(s);
  s.facilities.market = 1;
  s.supplies.marketStock = 50;
  c.levels.mechanic = 1;
  c.inventory[2] = 1;
  c.timer = 60;
  hire(s, "mechanic");
  admit(c, 3);
  for (let i = 0; i < 50; i++) stepCenter(s, 1);
  assert.equal(c.today.visits, 1);
  assert.equal(s.supplies.marketStock, 48.2);
  assert.ok(Math.abs(c.today.wages - (850 * 50) / 180) < 0.01);
});
test("v1.4 • bozuk veya çakışan kayıtlar elenir", () => {
  const c = normalizeCenter({
    levels: { mechanic: 10 },
    jobs: [
      { id: 1, task: 0, phase: 4 },
      { id: 2, task: 2, phase: 5 },
      { task: 999 },
    ],
    inventory: [-1, Infinity],
  });
  assert.equal(c.jobs.length, 1);
  assert.equal(c.levels.mechanic, 5);
  assert.equal(c.inventory[1], 0);
});

test("Servis çıkışı her alanda kısa manevradan sonra ileri gider ve ana yola katılır", () => {
  for (const dir of [-1,1]) for (const x of [19,39,59]) {
    const site = {dir,x,scale:0.79};
    for (const bay of [-6,0,6]) {
      let [a,b] = departurePose(site,bay,0);
      assert.ok(Math.abs(a-bay)<1e-6 && Math.abs(b)<1e-6);
      for(let i=1;i<=640;i++) {
        const [u,v,yaw] = departurePose(site,bay,i/20);
        const forward = (u-a)*Math.sin(yaw)+(v-b)*Math.cos(yaw);
        assert.ok(i<=60 ? forward<=0 : forward>=0);
        assert.ok(Math.hypot(u-a,v-b)<1);
        a=u; b=v;
      }
      assert.ok(Math.abs(x+dir*a*site.scale-4)<1e-6);
      assert.ok(dir*(b*site.scale-62.5)>200);
    }
  }
});
