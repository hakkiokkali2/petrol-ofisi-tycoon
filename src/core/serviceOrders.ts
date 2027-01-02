import type { RuntimeGameState as State } from "./types";
import {
  getTireServicePayout,
  getFacilityFlowMultiplier,
  getStationExpansionDef,
  getFacilityServiceSpeedMultiplier,
  addCash,
  consumeSupply,
  getPedestrianShopPayout,
  isGodMode,
  recordDailyMetric,
  recordFacilityTransaction,
  spendCash,
} from "./economy/core";

export const shops = {
  mechanic: {
    name: "Mekanik servis",
    office: 2,
    price: 125000,
    role: "Mekanik ustası",
    wage: 850,
  },
  body: {
    name: "Kaporta ve boya",
    office: 3,
    price: 320000,
    role: "Kaporta ve boya ustası",
    wage: 1250,
  },
  heavy: {
    name: "Ağır vasıta",
    office: 4,
    price: 950000,
    role: "Ağır vasıta ustası",
    wage: 1800,
  },
  tow: {
    name: "Yol yardım",
    office: 4,
    price: 650000,
    role: "Çekici operatörü",
    wage: 1400,
  },
  parking: {
    name: "Servis otoparkı",
    office: 2,
    price: 45000,
    role: "Servis danışmanı",
    wage: 600,
  },
  depot: { name: "Parça deposu", office: 3, price: 185000, role: "", wage: 0 },
} as const;
export type Shop = keyof typeof shops;
export const shopIds = Object.keys(shops) as Shop[];
export const workshops = ["mechanic", "body", "heavy"] as const;
export type Workshop = (typeof workshops)[number];
export const parts = [
  "Akü",
  "Fren seti",
  "Bakım seti",
  "Boya seti",
  "Panel",
  "Ağır bakım",
  "Lastik",
  "Kaplama",
] as const;
export const costs = [900, 650, 480, 780, 1350, 2200, 1650, 180];
export const tasks = [
  {
    shop: "mechanic",
    name: "Arıza tespiti",
    seconds: 12,
    price: 784,
    part: -1,
  },
  { shop: "mechanic", name: "Akü değişimi", seconds: 24, price: 2320, part: 0 },
  { shop: "mechanic", name: "Fren bakımı", seconds: 32, price: 2920, part: 1 },
  {
    shop: "mechanic",
    name: "Periyodik bakım",
    seconds: 45,
    price: 3960,
    part: 2,
  },
  { shop: "body", name: "Çizik giderme", seconds: 26, price: 4160, part: 3 },
  { shop: "body", name: "Göçük düzeltme", seconds: 40, price: 5840, part: 4 },
  { shop: "body", name: "Tampon onarımı", seconds: 52, price: 7680, part: 4 },
  { shop: "body", name: "Boya kabini", seconds: 75, price: 10560, part: 3 },
  { shop: "heavy", name: "Tır lastiği", seconds: 45, price: 12480, part: 6 },
  {
    shop: "heavy",
    name: "Dorse ve aks kontrolü",
    seconds: 65,
    price: 16880,
    part: 5,
  },
  {
    shop: "heavy",
    name: "Uzun yol bakımı",
    seconds: 90,
    price: 24640,
    part: 5,
  },
] as const;
export const tireTasks = [
  ["Basınç kontrolü", 5],
  ["Lastik tamiri", 10],
  ["Nitrojen dolumu", 6],
  ["Balans ayarı", 14],
  ["Yağ ve filtre", 20],
  ["Lastik takımı", 30],
  ["Mevsimlik lastik", 35],
] as const;
export const vipSeconds = [2, 9, 60, 45];
export const vipTasks = [
  "Dış bakım",
  "Pasta ve cila",
  "Seramik kaplama",
  "Koruyucu kaplama",
];
export const priorities = ["Sıra", "Hızlı", "Kazanç", "Otomatik"];
export const phases = [
  "Bekliyor",
  "Yola çıktı",
  "Yükleniyor",
  "Dönüş",
  "Giriş",
  "Bakım",
  "Kontrol",
  "Çıkış",
];
export type Job = {
  id: number;
  task: number;
  bay: number;
  phase: number;
  elapsed: number;
  wait: number;
  skips: number;
  pickup: boolean;
  visit: number;
  model: number;
  spot: number;
};
const emptyReport = () => ({
  count: 0,
  sales: 0,
  materials: 0,
  wages: 0,
  noRoom: 0,
  noStock: 0,
  wait: 0,
  visits: 0,
});
type Summary = ReturnType<typeof emptyReport>;
export type Center = {
  styles: Record<Shop, number>;
  vip: number;
  vipProgress: number;
  levels: Record<Shop, number>;
  crew: Record<Shop, number>;
  inventory: number[];
  shipments: number[];
  auto: boolean;
  manualParts: number[];
  used: number[];
  missed: number[];
  busy: number[];
  yardSlots: number[];
  moving?: { shop: Shop; slot: number };
  dispatch: boolean;
  policy: number;
  disabled: number[];
  jobs: Job[];
  serial: number;
  timer: number;
  call: number;
  cooldown: number;
  clock: number;
  today: Summary;
  yesterday: Summary;
  demandDays: (Summary & { missed: number[] })[];
  investment?: {
    shop: Shop;
    estimate: number;
    baseline: number;
    days: number;
    total: number;
  };
  tire: number;
  tireProgress: number;
  tireCount: number;
  lastTire: number;
  lastVip: number;
  vipCount: number;
  history: { day: number; id: number; task: number; price: number }[];
};
const num = (v: unknown, max: number) =>
  typeof v === "number" && Number.isFinite(v)
    ? Math.min(max, Math.max(0, v))
    : 0;
const int = (v: unknown, max: number) => Math.floor(num(v, max));
const validTask = (v: unknown): v is number =>
  typeof v === "number" && Number.isInteger(v) && v >= 0 && v < tasks.length;
const record = (x: unknown) =>
  x && typeof x === "object" ? (x as Record<string, unknown>) : {};
function summary(x: unknown) {
  const out = emptyReport();
  for (const k of Object.keys(out) as (keyof Summary)[])
    out[k] = num(record(x)[k], 1e10);
  return out;
}
export function normalizeCenter(input: unknown): Center {
  const v = record(input);
  const styles = {} as Center["styles"];
  const levels = {} as Center["levels"],
    crew = {} as Center["crew"];
  for (const id of shopIds) {
    styles[id] = int(record(v.styles)[id], 3);
    levels[id] = int(record(v.levels)[id], 5);
    crew[id] = levels[id] && shops[id].role ? int(record(v.crew)[id], 5) : 0;
  }
  const inventory = parts.map((_, i) => int(record(v.inventory)[i], 100));
  const shipments = parts.map((_, i) => num(record(v.shipments)[i], 18));
  const tracking = record(v.investment);
  const tracked = shopIds.find(id => id === tracking.shop);
  const signed = (n: unknown) => typeof n === "number" && Number.isFinite(n)
    ? Math.max(-1e11, Math.min(1e11, n)) : 0;
  const data: Center = {
    investment: tracked ? {
      shop: tracked, estimate: num(tracking.estimate, 1e10),
      baseline: signed(tracking.baseline), total: signed(tracking.total),
      days: int(tracking.days, 8),
    } : undefined,
    styles,
    vip: int(v.vip, 3),
    vipProgress: num(v.vipProgress, 0.999999),
    levels,
    crew,
    inventory,
    shipments,
    auto: v.auto !== false,
    manualParts: parts
      .map((_, i) => i)
      .filter((i) => Array.isArray(v.manualParts) && v.manualParts.includes(i)),
    used: parts.map((_, i) => int(record(v.used)[i], 1e6)),
    missed: parts.map((_, i) => int(record(v.missed)[i], 1e6)),
    busy: workshops.map((_, i) => num(record(v.busy)[i], 1e8)),
    yardSlots: shopIds.map((_, i) => i),
    dispatch: v.dispatch === true,
    policy: int(v.policy, 3),
    disabled: tasks
      .map((_, i) => i)
      .filter((i) => Array.isArray(v.disabled) && v.disabled.includes(i)),
    jobs: [],
    serial: int(v.serial, 1e9),
    timer: num(v.timer, 60),
    call: num(v.call, 45),
    cooldown: num(v.cooldown, 180),
    clock: num(v.clock, 1e9),
    today: summary(v.today),
    yesterday: summary(v.yesterday),
    demandDays: (Array.isArray(v.demandDays) ? v.demandDays.slice(-6)
      : Object.values(summary(v.yesterday)).some(Boolean) ? [v.yesterday] : [])
      .map(day => ({
        ...summary(day),
        missed: parts.map((_, i) => int(record(record(day).missed)[i], 1e6)),
      })),
    tire: int(v.tire, 6),
    tireProgress: num(v.tireProgress, 0.999999),
    tireCount: int(v.tireCount, 1e9),
    lastTire: int(v.lastTire, 1e9),
    lastVip: int(v.lastVip, 1e9),
    vipCount: int(v.vipCount, 1e9),
    history: [],
  };
  if (
    Array.isArray(v.yardSlots) &&
    v.yardSlots.length === shopIds.length &&
    shopIds.every((_, i) => (v.yardSlots as unknown[]).includes(i))
  )
    data.yardSlots = [...v.yardSlots];
  const move = record(v.moving);
  const shop = shopIds.find((id) => move.shop === id);
  if (
    shop &&
    levels[shop] &&
    typeof move.slot === "number" &&
    Number.isInteger(move.slot) &&
    move.slot >= 0 &&
    move.slot < shopIds.length
  )
    data.moving = { shop, slot: move.slot };
  if (Array.isArray(v.history))
    for (const entry of v.history.slice(0, 96)) {
      const h = record(entry);
      if (validTask(h.task))
        data.history.push({
          day: int(h.day, 1e8),
          task: h.task,
          id: int(h.id, 1e9),
          price: int(h.price, 1e6),
        });
    }
  for (const h of data.history) data.serial = Math.max(data.serial, h.id);
  if (Array.isArray(v.jobs))
    for (const entry of v.jobs.slice(0, 16)) {
      const j = record(entry);
      if (!validTask(j.task)) continue;
      const shop = tasks[j.task].shop,
        id = int(j.id, 1e9),
        phase = int(j.phase, 7),
        bay = int(j.bay, 2),
        spot = int(j.spot, 9);
      if (
        !levels[shop] ||
        !id ||
        (phase !== 7 && data.history.some((h) => h.id === id)) ||
        data.jobs.some((job) => job.id === id)
      )
        continue;
      if (phase === 0) {
        if (
          spot >= capacity(data) ||
          data.jobs.some((job) => !job.phase && job.spot === spot)
        )
          continue;
      } else if (
        bay >= bays(data, shop) ||
        data.jobs.some(
          (job) =>
            job.phase && tasks[job.task].shop === shop && job.bay === bay,
        )
      )
        continue;
      const pickup =
        j.pickup === true &&
        j.task === 0 &&
        phase > 0 &&
        shop === "mechanic" &&
        levels.tow > 0;
      if (
        phase > 0 &&
        phase < 4 &&
        (!pickup || data.jobs.some((job) => job.pickup && job.phase < 5))
      )
        continue;
      data.jobs.push({
        task: j.task,
        id,
        phase,
        bay,
        spot,
        pickup,
        elapsed: num(j.elapsed, 90),
        wait: num(j.wait, 1e8),
        skips: int(j.skips, 2),
        visit: int(j.visit, 2),
        model: int(j.model, 3),
      });
      data.serial = Math.max(data.serial, id);
    }
  return data;
}
export function center(s: State) {
  return (s.serviceCenter ??= normalizeCenter(null));
}
export const capacity = (c: Center) => 2 * c.levels.parking;
export const bays = (c: Center, id: Workshop) =>
  !c.levels[id]
    ? 0
    : id === "mechanic"
      ? 1 + Number(c.levels[id] >= 3) + Number(c.levels[id] >= 5)
      : 1;
export const price = (c: Center, id: Shop) =>
  Math.round(shops[id].price * 1.65 ** c.levels[id]);
export const hirePrice = (c: Center, id: Shop) =>
  shops[id].wage * (5 + c.crew[id] * 3);
export const dailyWage = (c: Center, id: Shop) =>
  c.crew[id] ? Math.round(shops[id].wage * (1 + 0.2 * (c.crew[id] - 1))) : 0;
export const stockLimit = (c: Center) => 6 + 4 * c.levels.depot;
export const partCost = (i: number) => costs[i] ?? 0;
export const payout = (j: Job) => tasks[j.task].price + (j.pickup ? 6500 : 0);
export const tireOptions = (s: State) => [
  0,
  1,
  ...(s.facilitySubUpgrades.tire_nitrogen ? [2] : []),
  ...(s.facilitySubUpgrades.tire_balancing ? [3] : []),
  ...(s.facilitySubUpgrades.tire_oilChange ? [4] : []),
  ...(s.facilities.tireService >= 4 ? [5, 6] : []),
];
export function tireInterval(s: State) {
  const slots = getStationExpansionDef(s.stationExpansion).tireSlotCount;
  return (
    60 /
    (1.5 *
      slots *
      getFacilityFlowMultiplier(s, "tireService") *
      getFacilityServiceSpeedMultiplier(s))
  );
}
// Preserve the old five-second job's return per occupied cycle at standard travel time.
export function tireQuote(s: State, task: number) {
  const speed = getFacilityServiceSpeedMultiplier(s);
  const cycle = (seconds: number) =>
    Math.max(tireInterval(s), 2 * 5.2 + seconds / speed);
  return Math.round(
    (getTireServicePayout(s) * cycle(tireTasks[task][1])) / cycle(5),
  );
}
export function requirement(s: State, id: Shop) {
  const c = center(s);
  if (c.levels[id] >= 5) return "En yüksek seviye";
  if (s.officeLevel < shops[id].office) return "Ofis Sv. " + shops[id].office;
  if (id === "mechanic" && s.facilities.tireService < 2)
    return "Lastik atölyesi Sv. 2";
  if (id === "body" && c.levels.mechanic < 2) return "Mekanik servis Sv. 2";
  if (id === "tow" && c.levels.mechanic < 3) return "Mekanik servis Sv. 3";
  return "";
}
function pay(s: State, n: number) {
  if (!isGodMode(s) && s.cash < n) return false;
  spendCash(s, n);
  return true;
}
export function upgradeShop(s: State, id: Shop) {
  const c = center(s);
  if (requirement(s, id) || !pay(s, price(c, id))) return false;
  const offer = getServiceRecommendations(s).find(r => r.id === "upgrade-" + id);
  if (offer && c.demandDays.length) {
    c.investment = {
      shop: id, estimate: offer.dailyGain, days: 0, total: 0,
      baseline: c.demandDays.reduce((sum, d) => sum + d.sales - d.materials, 0) / c.demandDays.length,
    };
  }
  if (++c.levels[id] === 1) {
    if (id === "tow") c.call = 40;
    for (const t of tasks)
      if (t.shop === id && t.part >= 0)
        c.inventory[t.part] = Math.max(3, c.inventory[t.part]);
    if (!c.jobs.length) c.timer = 0;
  }
  return true;
}
export function hire(s: State, id: Shop) {
  const c = center(s);
  if (
    !shops[id].role ||
    !c.levels[id] ||
    c.crew[id] >= 5 ||
    !pay(s, hirePrice(c, id))
  )
    return false;
  c.crew[id]++;
  return true;
}
export function reserved(c: Center, i: number) {
  return c.jobs.filter((j) => j.phase < 5 && tasks[j.task].part === i).length;
}
export function orderPart(s: State, i: number) {
  const c = center(s);
  if (
    !shopIds.some((id) => c.levels[id]) ||
    !Number.isInteger(i) ||
    !costs[i] ||
    c.shipments[i] ||
    c.inventory[i] + reserved(c, i) + 3 > stockLimit(c) ||
    !pay(s, 3 * costs[i])
  )
    return false;
  c.shipments[i] = Math.max(
    4,
    15 - 2 * c.levels.depot - s.staff.warehouseClerk,
  );
  return true;
}
function freeBay(c: Center, id: Workshop) {
  for (let i = 0; i < bays(c, id); i++)
    if (
      !c.jobs.some(
        (j) => j.phase > 0 && tasks[j.task].shop === id && j.bay === i,
      )
    )
      return i;
  return -1;
}
export function moveShop(c: Center, shop: Shop, slot: number) {
  if (
    !c.levels[shop] ||
    !Number.isInteger(slot) ||
    slot < 0 ||
    slot >= shopIds.length
  )
    return false;
  const a = shopIds.indexOf(shop),
    b = c.yardSlots.indexOf(slot);
  if (a === b) return false;
  if (c.jobs.length) {
    c.moving = { shop, slot };
    return true;
  }
  [c.yardSlots[a], c.yardSlots[b]] = [c.yardSlots[b], c.yardSlots[a]];
  c.moving = undefined;
  return true;
}
export function admit(c: Center, task: number, pickup = false) {
  if (c.moving) return false;
  if (!validTask(task)) return false;
  const t = tasks[task];
  if (!c.levels[t.shop] || c.disabled.includes(task)) return false;
  const bay = freeBay(c, t.shop);
  if (
    pickup &&
    (!c.call ||
      !c.levels.tow ||
      task !== 0 ||
      bay < 0 ||
      c.jobs.some((j) => j.pickup && j.phase < 5))
  )
    return false;
  let spot = 0;
  while (c.jobs.some((j) => !j.phase && j.spot === spot)) spot++;
  if (bay < 0 && spot >= capacity(c)) {
    c.today.noRoom++;
    return false;
  }
  if (t.part >= 0 && c.inventory[t.part] < 1) {
    c.today.noStock++;
    c.missed[t.part]++;
    return false;
  }
  if (t.part >= 0) c.inventory[t.part]--;
  if (pickup) {
    c.call = 0;
    c.cooldown = 90;
  }
  const id = ++c.serial;
  c.jobs.push({
    id,
    task,
    bay: Math.max(0, bay),
    phase: pickup ? 1 : bay < 0 ? 0 : 4,
    elapsed: 0,
    wait: 0,
    skips: 0,
    pickup,
    visit: 0,
    model: id % 4,
    spot,
  });
  return true;
}
export function cancelQueued(c: Center, id: number) {
  const j = c.jobs.find((j) => j.id === id && !j.phase);
  if (!j) return false;
  const part = tasks[j.task].part;
  if (part >= 0) c.inventory[part]++;
  c.jobs.splice(c.jobs.indexOf(j), 1);
  return true;
}
function dispatchQueue(c: Center, id: Workshop) {
  let bay = freeBay(c, id);
  while (bay >= 0) {
    const queue = c.jobs.filter((j) => !j.phase && tasks[j.task].shop === id);
    if (!queue.length) break;
    const rank = (j: Job) => {
      const t = tasks[j.task],
        margin = t.price - partCost(t.part);
      return j.skips >= 2
        ? 1e8 + j.wait
        : [j.wait, -t.seconds, margin, margin / t.seconds + j.wait * 3][
            c.policy
          ];
    };
    queue.sort((a, b) => rank(b) - rank(a));
    const first = queue.shift()!;
    for (const j of queue) j.skips = Math.min(2, j.skips + 1);
    first.bay = bay;
    first.phase = 4;
    first.elapsed = 0;
    bay = freeBay(c, id);
  }
}
export function plate(j: { task: number; id: number }) {
  return (
    (tasks[j.task].shop === "heavy" ? "06 TR " : "34 SV ") + (100 + (j.id % 24))
  );
}
export function duration(c: Center, j: Job) {
  const t = tasks[j.task];
  const work =
    t.seconds / (1 + 0.1 * (c.levels[t.shop] - 1) + 0.12 * c.crew[t.shop]);
  const trip = 10 / (1 + 0.15 * (c.levels.tow - 1) + 0.1 * c.crew.tow);
  return [Infinity, trip, 4, trip, 3, work, 2, 3][j.phase];
}
export function finish(s: State, j: Job) {
  const c = center(s);
  if (!c.jobs.includes(j) || j.phase !== 6 || j.elapsed < duration(c, j))
    return false;
  j.phase = 7;
  j.elapsed = 0;
  const amount = payout(j),
    t = tasks[j.task];
  addCash(s, amount, "vehicleService");
  recordDailyMetric(s, {
    facilityName: shops[t.shop].name,
    facilityRevenue: amount,
    carsServed: 1,
  });
  c.today.count++;
  c.today.sales += amount;
  c.today.materials += partCost(t.part);
  c.today.wait += j.wait;
  c.history.unshift({
    day: s.dayCount + 1,
    id: j.id,
    task: j.task,
    price: amount,
  });
  c.history.length = Math.min(96, c.history.length);
  return true;
}
function visitShop(s: State, j: Job) {
  const id =
    s.facilities.highwayCafe && s.supplies.cafeStock >= 2
      ? "highwayCafe"
      : "market";
  if (
    !s.facilities[id] ||
    !consumeSupply(
      s,
      id === "market" ? "marketStock" : "cafeStock",
      id === "market" ? 1.8 : 2,
    )
  )
    return;
  const amount = getPedestrianShopPayout(s, id);
  addCash(s, amount, id === "market" ? "market" : "cafe");
  recordFacilityTransaction(s, id, amount);
  j.visit = id === "market" ? 1 : 2;
  center(s).today.visits++;
}
export function closeCenterDay(s: State) {
  if (s.serviceCenter) {
    const c = s.serviceCenter;
    const track = c.investment;
    // Skip the purchase day, then compare seven full days of service margin.
    if (track && track.days < 8) {
      if (track.days > 0) track.total += c.today.sales - c.today.materials;
      track.days++;
    }
    c.demandDays.push({ ...c.today, missed: [...c.missed] });
    if (c.demandDays.length > 6) c.demandDays.shift();
    s.serviceCenter.yesterday = s.serviceCenter.today;
    s.serviceCenter.today = emptyReport();
    s.serviceCenter.used.fill(0);
    s.serviceCenter.missed.fill(0);
    s.serviceCenter.busy.fill(0);
  }
}
export interface ServiceRecommendation {
  id: string;
  title: string;
  reason: string;
  cost: number;
  dailyGain: number;
  paybackDays: number;
  actionKey: string;
  actionLabel: string;
  partIndex?: number;
}

function averageNetPerJob(c: Center, shop?: Workshop): number {
  if (!shop) {
    const days = [...c.demandDays, c.today];
    const completed = days.reduce((sum, d) => sum + d.count, 0);
    if (completed > 0) {
      const net = days.reduce((sum, d) => sum + d.sales - d.materials, 0);
      if (net > 0) return net / completed;
    }
  }
  const relevant = tasks.filter(
    (t) =>
      (shop ? t.shop === shop : c.levels[t.shop] > 0) &&
      !c.disabled.includes(tasks.indexOf(t)),
  );
  const pool = relevant.length ? relevant : tasks;
  let totalNet = 0;
  for (const t of pool) {
    totalNet += Math.max(200, t.price - partCost(t.part));
  }
  return totalNet / pool.length;
}

export function getServiceRecommendations(s: State): ServiceRecommendation[] {
  const c = s.serviceCenter;
  if (!c) return [];

  const days = [...c.demandDays, { ...c.today, missed: c.missed }];
  const totalNoRoom = days.reduce((sum, d) => sum + d.noRoom, 0);
  const totalNoStock = days.reduce((sum, d) => sum + d.noStock, 0);

  let topPart = -1;
  let topPartMissed = 0;
  let totalPartMissed = 0;
  for (let i = 0; i < c.missed.length; i++) {
    const m = days.reduce((sum, d) => sum + (d.missed[i] || 0), 0);
    totalPartMissed += m;
    if (m > topPartMissed) {
      topPartMissed = m;
      topPart = i;
    }
  }

  if (totalNoRoom <= 0 && totalNoStock <= 0 && totalPartMissed <= 0) {
    return [];
  }

  const recs: ServiceRecommendation[] = [];
  const avgNet = averageNetPerJob(c);

  if (totalNoRoom > 0) {
    const missedRoomPerDay = totalNoRoom / days.length;

    if (c.levels.parking < 5 && !requirement(s, "parking")) {
      const cost = price(c, "parking");
      const recoveredJobsPerDay = missedRoomPerDay * 0.65;
      const dailyGain = Math.round(recoveredJobsPerDay * avgNet);
      const paybackDays =
        dailyGain > 0 ? Math.max(0.1, Math.round((cost / dailyGain) * 10) / 10) : 0;
      const nextLv = c.levels.parking + 1;
      recs.push({
        id: "upgrade-parking",
        title:
          c.levels.parking === 0
            ? "Servis otoparkı kur"
            : "Servis otoparkı Sv. " + nextLv,
        reason:
          "Yer yetersizliği nedeniyle " +
          totalNoRoom +
          " iş kaçtı (+2 bekleme cebi).",
        cost,
        dailyGain,
        paybackDays,
        actionKey: "go-parking",
        actionLabel: "Otoparka git",
      });
    }

    const upgradableWorkshops = workshops.filter(
      (w) => c.levels[w] > 0 && c.levels[w] < 5 && !requirement(s, w),
    );
    if (upgradableWorkshops.length > 0) {
      let busiest: Workshop = upgradableWorkshops[0];
      let maxBusy = -1;
      for (const w of upgradableWorkshops) {
        const score = c.busy[workshops.indexOf(w)] ?? 0;
        if (score > maxBusy) {
          maxBusy = score;
          busiest = w;
        }
      }
      const cost = price(c, busiest);
      const shopNet = averageNetPerJob(c, busiest);
      const nextLv = c.levels[busiest] + 1;
      const addsBay = bays({ ...c, levels: { ...c.levels, [busiest]: nextLv } }, busiest) > bays(c, busiest);
      const captureRate = addsBay ? 0.8 : 0.45;
      const dailyGain = Math.round(
        missedRoomPerDay * captureRate * shopNet,
      );
      const paybackDays =
        dailyGain > 0 ? Math.max(0.1, Math.round((cost / dailyGain) * 10) / 10) : 0;
      recs.push({
        id: "upgrade-" + busiest,
        title: shops[busiest].name + " Sv. " + nextLv,
        reason:
          "Yoğunluk nedeniyle " +
          totalNoRoom +
          " iş kaçtı (" +
          (addsBay ? "+1 çalışma bölmesi" : "+%10 işlem hızı") +
          ").",
        cost,
        dailyGain,
        paybackDays,
        actionKey: "go-" + busiest,
        actionLabel: "Atölyeye git",
      });
    } else if (c.levels.parking >= 5) {
      recs.push({
        id: "tune-services",
        title: "Hizmet karmasını sadeleştir",
        reason:
          "Tüm kapasite dolu ve " +
          totalNoRoom +
          " iş kaçtı; düşük marjlı işleri geçici kapat.",
        cost: 0,
        dailyGain: Math.round(missedRoomPerDay * avgNet * 0.35),
        paybackDays: 0,
        actionKey: "tab-2",
        actionLabel: "Hizmetlere git",
      });
    }
  }

  if (totalNoStock > 0 || totalPartMissed > 0) {
    const missedStockCount = Math.max(totalPartMissed, totalNoStock);
    const missedStockPerDay = (topPartMissed || missedStockCount) / days.length;

    let partNet = avgNet;
    if (topPart >= 0) {
      const partTasks = tasks.filter((t) => t.part === topPart);
      if (partTasks.length > 0) {
        let sumNet = 0;
        for (const t of partTasks) {
          sumNet += Math.max(200, t.price - partCost(topPart));
        }
        partNet = sumNet / partTasks.length;
      }
    }
    const dailyGain = Math.round(missedStockPerDay * partNet);
    const partLabel = topPart >= 0 ? parts[topPart] : "Parça";

    if (c.levels.depot < 5 && !requirement(s, "depot")) {
      const cost = price(c, "depot");
      const paybackDays =
        dailyGain > 0 ? Math.max(0.1, Math.round((cost / dailyGain) * 10) / 10) : 0;
      const nextLv = c.levels.depot + 1;
      recs.push({
        id: "upgrade-depot",
        partIndex: topPart,
        title:
          c.levels.depot === 0
            ? "Parça deposu kur"
            : "Parça deposu Sv. " + nextLv,
        reason:
          partLabel +
          " eksikliği nedeniyle " +
          (topPartMissed || missedStockCount) +
          " iş kaçtı (+4 raf kapasitesi, -2 sn teslimat).",
        cost,
        dailyGain,
        paybackDays,
        actionKey: "go-depot",
        actionLabel: "Depoya git",
      });
    }

    if (
      !c.auto ||
      (topPart >= 0 && c.manualParts.includes(topPart)) ||
      c.levels.depot >= 5 ||
      Boolean(requirement(s, "depot"))
    ) {
      const packCost = topPart >= 0 ? 3 * partCost(topPart) : 0;
      const paybackDays =
        packCost > 0 && dailyGain > 0
          ? Math.max(0.1, Math.round((packCost / dailyGain) * 10) / 10)
          : 0;
      recs.push({
        id: "restock-parts",
        partIndex: topPart,
        title:
          !c.auto || (topPart >= 0 && c.manualParts.includes(topPart))
            ? partLabel + " otomatik ikmalini aç"
            : partLabel + " stoğunu yenile",
        reason:
          partLabel +
          " stokta kalmadığı için " +
          (topPartMissed || missedStockCount) +
          " iş kaçtı.",
        cost: packCost,
        dailyGain,
        paybackDays,
        actionKey: "link-3",
        actionLabel: "Stoklara git",
      });
    }
  }

  recs.sort((a, b) => a.paybackDays - b.paybackDays || a.cost - b.cost);
  return recs.slice(0, 3);
}

export function stepCenter(s: State, dt: number) {
  const c = s.serviceCenter;
  if (
    !c ||
    dt <= 0 ||
    !Number.isFinite(dt) ||
    !shopIds.some((id) => c.levels[id])
  )
    return;
  c.clock += dt;
  workshops.forEach((id, i) => {
    if (c.levels[id])
      c.busy[i] +=
        (dt *
          c.jobs.filter((j) => j.phase && tasks[j.task].shop === id).length) /
        bays(c, id);
  });
  const wage =
    (shopIds.reduce((sum, id) => sum + dailyWage(c, id), 0) * dt) / 180;
  if (wage && !isGodMode(s)) {
    const paid = Math.min(s.cash, wage);
    spendCash(s, paid, "staffSalary");
    c.today.wages += paid;
  }
  for (let i = 0; i < parts.length; i++) {
    if (c.shipments[i] > 0) {
      c.shipments[i] = Math.max(0, c.shipments[i] - dt);
      if (!c.shipments[i]) c.inventory[i] += 3;
    }
  }
  if (c.levels.tow) {
    if (c.call > 0) {
      c.call = Math.max(0, c.call - dt);
      if (!c.call) c.cooldown = 90;
    } else if ((c.cooldown -= dt) <= 0) c.call = 40;
  }
  for (const j of [...c.jobs]) {
    if (!j.phase) {
      j.wait += dt;
      continue;
    }
    j.elapsed += dt;
    if (
      j.phase === 5 &&
      !j.visit &&
      tasks[j.task].seconds >= 30 &&
      j.elapsed > duration(c, j) * 0.35 &&
      j.elapsed <= duration(c, j) * 0.35 + dt
    )
      visitShop(s, j);
    if (j.elapsed < duration(c, j)) continue;
    if (j.phase === 7) c.jobs.splice(c.jobs.indexOf(j), 1);
    else if (j.phase === 6) finish(s, j);
    else {
      if (j.phase === 4 && tasks[j.task].part >= 0)
        c.used[tasks[j.task].part]++;
      j.phase++;
      j.elapsed = 0;
    }
  }
  if (c.moving && !c.jobs.length) moveShop(c, c.moving.shop, c.moving.slot);
  if (c.dispatch && c.call) admit(c, 0, true);
  for (const id of workshops) dispatchQueue(c, id);
  if (c.moving) return;
  c.timer -= dt;
  if (c.timer > 0) return;
  c.timer = 10 / (1 + c.crew.parking * 0.05);
  for (const id of workshops) {
    if (!c.levels[id]) continue;
    const options = tasks
      .map((_, i) => i)
      .filter((i) => tasks[i].shop === id && !c.disabled.includes(i));
    if (!options.length) continue;
    const task = options[Math.floor(c.clock / 10) % options.length];
    const part = tasks[task].part;
    if (
      c.auto &&
      !c.manualParts.includes(part) &&
      part >= 0 &&
      c.inventory[part] <= 1
    )
      orderPart(s, part);
    if (freeBay(c, id) >= 0 || capacity(c) > 0) admit(c, task);
    else c.today.noRoom++;
  }
}
