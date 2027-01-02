import * as T from "three";
import { kit } from "./kit.js";
import { vehicle } from "./vehicles.js";
import { sampleRoadTraffic } from "./ambientTraffic.js";
import {
  shopIds,
  tasks,
  bays,
  duration,
  capacity,
} from "../../core/serviceOrders";

const MAX_MERGE_YIELD_SEC = 4.5;
const mergeForecast = [{}, {}];

function exitProgressMetrics(exit) {
  const { site, bayX } = exit;
  const age = exit.age ?? 0;
  const side = site.dir;
  const r = 3.2;
  const lane = 7.5 + side;
  const startX = site.x + side * bayX * site.scale;
  const straight = startX + r - 7;
  const worldZ = site.z + side * lane;
  if (age <= 3) {
    return {
      reversing: true,
      d: 0,
      straight,
      worldX: startX + r,
      worldZ,
      side,
    };
  }
  const t = age - 3;
  const d = t < 1 ? 4 * t * t : 8 * t - 4;
  return {
    reversing: false,
    d,
    straight,
    worldX: startX + r - d,
    worldZ,
    side,
  };
}

// Check shared main-road traffic, ambient highway lane, and sibling service exits
// before committing to the highway merge turn at x = 7 -> 4.
export function shouldYieldServiceMerge(exit, allExits, mergeCtx) {
  const m = exitProgressMetrics(exit);
  if (m.reversing) return false;
  if ((exit.yieldTime ?? 0) >= MAX_MERGE_YIELD_SEC) return false;

  // Keep safe convoy spacing behind another exiting vehicle on the same strip.
  if (allExits) {
    for (const other of allExits) {
      if (other === exit || other.site.dir !== m.side) continue;
      const om = exitProgressMetrics(other);
      if (om.reversing) continue;
      if (m.d <= m.straight + 0.35 && om.d <= om.straight + 0.35) {
        const gapX = m.worldX - om.worldX;
        if (gapX > 0 && gapX < 8.0) return true;
      }
      if (
        m.d >= m.straight - 3.6 &&
        m.d <= m.straight + 0.35 &&
        om.d > om.straight + 0.35 &&
        om.d < om.straight + 9.5
      ) {
        return true;
      }
    }
  }

  // Only check main highway traffic while approaching the highway merge threshold.
  if (m.d < m.straight - 3.6 || m.d > m.straight + 0.35) return false;

  if (mergeCtx?.traffic?.serviceMergeBlocked?.(m.worldX, m.worldZ, m.side)) {
    return true;
  }

  if (typeof mergeCtx?.simTime === "number") {
    const t0 = mergeCtx.simTime;
    for (const lookAhead of [0, 0.9]) {
      sampleRoadTraffic(t0 + lookAhead, mergeForecast);
      const eastLane = mergeForecast[1];
      if (eastLane && Math.abs(eastLane.z - m.worldZ) < 13) return true;
    }
  }

  return false;
}

const models = ["sedan", "suv", "taxi", "van"];
const colors = [0x307cd2, 0xd24f38, 0xfabe19, 0xf6f2e4];
const dark = 0x253649,
  steel = 0x688092,
  white = 0xe9f0ed,
  yellow = 0xffb333;
const themes = [
  [dark, 0x00c999],
  [0x993826, yellow],
  [0x355476, 0x5ac8ff],
  [0x38323e, 0xf2be5c],
];
function car(k, j, x, z, y = 0, yaw = Math.PI) {
  const heavy = tasks[j.task].shop === "heavy";
  vehicle(
    k,
    heavy ? "tir" : models[j.model],
    x,
    z,
    yaw,
    z / 0.35,
    false,
    y + 0.06,
    { paint: colors[j.model] },
  );
  k.at();
}
// Local coordinates, measured from the bay. Straight frontage and a quarter turn.
export function approachPose(site, x, f) {
  const radius = 3.1,
    side = site.dir,
    lane = (7.5 - side) / site.scale;
  const run = Math.max(0, (site.x - 6) / site.scale + side * x - radius);
  const arc = (Math.PI * radius) / 2;
  // Extend the approach from the distant road to the existing workshop
  // driveway. Use local coordinates so both rows share a continuous turn.
  const driveway = lane - radius + arc + run;
  const bend = 2 / site.scale;
  const curveLength = Math.PI * bend / 2;
  const straight = 56 / site.scale;
  const distance = f * (driveway + curveLength + straight);
  if (distance > driveway) {
    const extra = distance - driveway;
    const angle = Math.min(Math.PI / 2, extra / bend);
    return [
      side * ((6 - site.x) / site.scale - bend * Math.sin(angle)),
      lane - bend * (1 - Math.cos(angle)) - Math.max(0, extra - curveLength),
      Math.PI - side * (Math.PI / 2 + angle),
    ];
  }
  if (distance <= lane - radius) return [x, distance, Math.PI];
  const theta = Math.min(Math.PI / 2, (distance - lane + radius) / radius);
  const line = Math.max(0, distance - lane + radius - arc);
  return [
    x - side * (radius * (1 - Math.cos(theta)) + line),
    lane - radius + radius * Math.sin(theta),
    Math.PI - side * theta,
  ];
}
// Reverse just far enough to swing the nose toward the highway. Continue
// independently of the paid order so a free lift can accept another car.
export function departurePose(site, bayX, seconds) {
  const side = site.dir,
    scale = site.scale;
  const r = 3.2,
    lane = 7.5 + side;
  const startX = site.x + side * bayX * scale;
  const local = (x, z, yaw) => [((x - site.x) * side) / scale, z / scale, yaw];
  if (seconds <= 3) {
    const f = Math.max(0, seconds / 3);
    const d = (lane - r + (r * Math.PI) / 2) * f * f * (3 - 2 * f);
    const a = Math.max(0, d - lane + r) / r;
    return local(
      startX + r * (1 - Math.cos(a)),
      Math.min(d, lane - r) + r * Math.sin(a),
      Math.PI + side * a,
    );
  }
  const t = seconds - 3;
  const d = t < 1 ? 4 * t * t : 8 * t - 4;
  const straight = startX + r - 7;
  if (d <= straight) return local(startX + r - d, lane, (-side * Math.PI) / 2);
  const turn = Math.min(Math.PI / 2, (d - straight) / 3);
  const highway = Math.max(0, d - straight - (3 * Math.PI) / 2);
  return local(
    7 - 3 * Math.sin(turn),
    lane + side * (3 * (1 - Math.cos(turn)) + highway * 1.9),
    (-side * Math.PI) / 2 + turn,
  );
}
function work(k, c, j, x, accent, time, site) {
  const b = k.box,
    p = Math.min(
      1,
      Math.max(0, j.elapsed + (site?.offset ?? 0)) / duration(c, j),
    ),
    t = tasks[j.task];
  const repairing = j.phase === 5,
    body = t.shop === "body";
  const z =
    j.phase === 4 ? (j.pickup ? 5 : 9) * (1 - p) : j.phase === 7 ? 9 * p : 0;
  const lift =
    repairing && [2, 3].includes(j.task) ? Math.min(1, p * 6, (1 - p) * 6) : 0;
  if (j.phase < 4) return;
  if (site && j.phase === 7) {
    if (!site.exits.has(j.id)) {
      const { x: origin, z, dir, scale } = site;
      site.exits.set(j.id, {
        job: j,
        bayX: x,
        site: { x: origin, z, dir, scale },
        age: Math.max(0, j.elapsed),
        yieldTime: 0,
        yielding: false,
      });
    }
    return;
  }
  if (site && j.phase === 4) {
    const [cx, cz, yaw] = approachPose(site, x, 1 - p);
    if (Math.abs(site.x + site.dir * cx * site.scale - 7.8) < 4 && Math.abs(cz * site.scale) < 12)
      site.traffic?.markServiceCrossing?.(site.z + site.dir * cz * site.scale);
    car(k, j, cx, cz, 0, yaw);
    return;
  }
  car(k, j, x, z, lift);
  const damaged = j.phase === 4 || (repairing && p < 0.65);
  if (damaged) {
    const fade = repairing ? Math.min(1, (0.65 - p) * 6) : 1;
    if (body) {
      for (let i = 0; i < 3; i++)
        b(
          x + 1.015,
          0.86 + i * 0.09,
          z + 0.38,
          0.04,
          0.045,
          fade * (0.95 - i * 0.18),
          i === 1 ? dark : steel,
          0.15,
        );
      if (j.task === 6)
        b(x, 0.43, z + 2.17, 1.75, 0.23, 0.14, dark, 0, 0, fade * 0.14);
    }
    if (j.task === 0 || j.pickup)
      for (let i = 0; i < 4; i++) {
        const t = (time * 0.5 + i * 0.25) % 1,
          size = (0.17 + t * 0.4) * fade;
        k.ball(
          x + 0.16 * Math.sin(5 * t),
          1.25 + t * 1.6,
          z - 1.55,
          size,
          size,
          size,
          steel,
        );
      }
    if (j.task === 8 || j.task === 2)
      k.tube(x + 1.1, 0.29, z + 1.3, 0.61, 0.36, 0.67, dark, 0, 0, Math.PI / 2);
  }
  if (j.phase === 4 || j.phase === 6 || j.phase === 7) {
    const walk = j.phase === 6 ? p * 3 - 1.5 : 1.5;
    k.soft(
      x - 1.8,
      1,
      walk,
      0.55,
      0.76,
      0.4,
      j.phase === 6 ? 0x4099dd : yellow,
    );
    k.ball(x - 1.8, 1.62, walk, 0.46, 0.54, 0.46, 0xc98863);
    for (const sign of [-1, 1])
      b(
        x - 1.8 + sign * 0.14,
        0.36,
        walk,
        0.19,
        0.72,
        0.24,
        dark,
        sign * 0.28 * Math.sin(time * 9),
      );
    b(x - 1.52, 1.14, walk + 0.19, 0.33, 0.42, 0.05, white, 0.28);
  }
  if (!repairing) return;
  const trolleyZ = 2.8 - Math.min(1, p * 6, (1 - p) * 6) * 1.65;
  for (const a of [-1, 1])
    k.tube(
      x - 1.69,
      0.18,
      trolleyZ + a * 0.32,
      0.27,
      0.11,
      0.27,
      dark,
      0,
      0,
      Math.PI / 2,
    );
  b(x - 1.69, 0.57, trolleyZ, 0.7, 0.65, 0.94, 0xb93335);
  for (let i = 0; i < 3; i++)
    b(x - 1.69, 0.38 + i * 0.2, trolleyZ + 0.48, 0.47, 0.05, 0.04, steel);
  if (lift || j.task === 8)
    k.tube(x - 1.69, 1.08, trolleyZ, 0.75, 0.29, 0.75, dark);
  if (body)
    b(x + 1.17, 1 + 0.12 * Math.sin(time * 7), 0.16, 0.4, 0.16, 0.15, steel);
  if (lift) b(x, lift + 0.1, 0, 2.8, 0.12, 3.5, yellow);
  if (t.shop === "mechanic" && !lift)
    b(x, 1.47, -1.64, 1.65, 0.09, 1.15, colors[j.model], 0.94);
  if (body && p < 0.7) b(x + 0.98, 0.9, 0.25, 0.08, 0.54 * (1 - p), 1.5, steel);
  const u = x + 1.64,
    w = Math.sin(time * 7);
  for (const dx of [-0.15, 0.15]) b(u + dx, 0.38, 0, 0.22, 0.72, 0.29, dark);
  k.soft(
    u,
    1,
    0,
    0.6,
    0.68,
    0.42,
    c.crew[t.shop]
      ? body
        ? 0xed7141
        : t.shop === "heavy"
          ? yellow
          : 0x286bcb
      : accent,
  );
  k.ball(u, 1.52, 0, 0.47, 0.55, 0.47, 0xcf9168);
  k.tube(u, 1.75, 0, 0.56, 0.18, 0.56, yellow);
  b(u - 0.38, 1.1 + w * 0.12, 0.19, 0.75, 0.17, 0.2, accent, 0, 0, -0.35 * w);
  if (j.task === 7) {
    for (const side of [-1, 1]) {
      b(x + side * 2.2, 1.85, 0, 0.14, 3.7, 6, steel);
      b(x + side * 2.07, 2.7, 0, 0.15, 0.12, 5.6, white);
    }
    b(x, 3.75, 0, 4.54, 0.16, 6, white);
    for (let a = 0; a < 5; a++)
      b(x, 0.23 + a * 0.37, 3, 4.44, 0.34, 0.08, a % 2 ? dark : steel);
  }
  if (body)
    for (let a = 0; a < 7; a++)
      k.ball(u - 0.65, 1 + w * 0.2, a * 0.12, 0.09, 0.09, 0.09, white);
  if (j.visit) {
    const f = Math.min(
      1,
      Math.max(0, (p - 0.35) * 6),
      Math.max(0, (1 - p) * 6),
    );
    if (f < 1) {
      b(x - 1.95, 0.7, -4 * f, 0.44, 1.35, 0.33, 0x327ebc);
      k.ball(x - 1.95, 1.58, -4 * f, 0.45, 0.5, 0.45, 0xe5aa82);
    }
  }
}
function truck(k, c, time, site) {
  const j = c.jobs.find((j) => j.pickup && j.phase <= 3);
  const p = j
    ? Math.min(1, Math.max(0, j.elapsed + (site?.offset ?? 0)) / duration(c, j))
    : 0;
  let z = !j
    ? 0
    : j.phase === 1
      ? 9 * p
      : j.phase === 2
        ? 9
        : j.phase === 3
          ? 9 * (1 - p)
          : 0;
  if (site && j) {
    const [cx, cz, yaw] = approachPose(site, 0, z / 9);
    k.at(cx, cz, yaw - Math.PI);
    if (j.phase >= 2) {
      vehicle(
        k,
        models[j.model],
        cx - Math.sin(yaw),
        cz - Math.cos(yaw),
        yaw,
        0,
        false,
        1.06,
        { paint: colors[j.model] },
      );
      k.at(cx, cz, yaw - Math.PI);
    }
    z = 0;
  }
  const slide =
    j?.phase === 2 ? 1 - p : j?.phase === 3 ? Math.max(0, p * 4 - 3) : 0;
  const b = k.box;
  b(0, 0.61, z, 2.4, 0.35, 7, dark);
  k.soft(0, 1.55, z + 2.64, 2.38, 2.02, 1.82, yellow);
  b(0, 1.91, z + 3.56, 2.18, 0.76, 0.08, dark);
  b(
    0,
    2.65,
    z + 2.55,
    1.31,
    0.2,
    0.26,
    Math.sin(time * 9) > 0 ? yellow : 0xff5533,
  );
  b(
    0,
    0.92 - slide * 0.36,
    z - 1 - slide * 1.8,
    2.44,
    0.16,
    5.3,
    steel,
    -slide * 0.18,
  );
  for (const x of [-1.15, 1.15])
    for (const d of [2.4, -1.65, -2.65])
      k.tube(x, 0.5, z + d, 1, 0.41, 1, dark, 0, 0, Math.PI / 2);
  if (!site && j && j.phase >= 2)
    car(k, j, 0, z - 1 - slide * 3, 1 - slide * 0.9);
}
function draw(k, c, id, preview, time, site, part = "all") {
  k.begin();
  const b = k.box,
    l = preview || c.levels[id] || 1,
    [wall, accent] = themes[c.styles[id]];
  const parking = id === "parking",
    depot = id === "depot",
    heavy = id === "heavy";
  const n = parking
    ? Math.min(5, 2 * l)
    : id === "mechanic"
      ? bays({ ...c, levels: { ...c.levels, mechanic: l } }, id)
      : 1;
  const w = n * 6 + 2,
    h = heavy ? 6 : 4.4;
  if (part !== "moving") {
    b(0, -0.33, 0, w + 3, 0.55, parking ? 23 : 16, wall);
    b(0, -0.09, 0, w + 2.8, 0.18, parking ? 22.8 : 15.8, 0x50545c);
    b(0, h / 2, -5.4, w, h, 0.3, wall);
    for (const sign of [-1, 1]) {
      b((sign * w) / 2, h / 2, -2.3, 0.25, h, 6.4, wall);
      b((sign * w) / 2, h, -2.3, 0.34, 0.19, 6.6, accent);
      for (let i = 0; i < 7; i++)
        b(
          sign * (w / 2 + 0.65),
          0.1,
          i * 2 - 6,
          0.68,
          0.2,
          1.95,
          i % 2 ? white : dark,
        );
    }
    b(0, h, -4.4, w + 0.6, 0.48, 2.6, accent);
    b(0, h - 0.34, -3.18, w, 0.11, 0.16, white);
    if (!parking) {
      // Ribbed canopy, glazed fascia and protected door jambs.
      b(0, h, -1.4, w + 0.45, 0.18, 3.65, steel);
      for (let i = 0; i <= w; i++)
        b(i - w / 2, h + 0.12, -1.4, 0.07, 0.08, 3.6, wall);
      b(0, h, 0.46, w + 0.6, 0.68, 0.26, wall);
      b(0, h - 0.31, 0.62, w + 0.6, 0.09, 0.08, accent);
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * 6;
        b(x, h, 0.61, 4.7, 0.4, 0.04, 0x608aa0);
        for (const sign of [-1, 1]) {
          b(x + sign * 1.4, h, 0.65, 0.09, 0.43, 0.05, steel);
          b(x + sign * 2.55, h / 2, 0.36, 0.27, h, 0.4, wall);
          for (let j = 0; j < 4; j++)
            b(
              x + sign * 2.55,
              0.2 + j * 0.3,
              0.42,
              0.36,
              0.3,
              0.44,
              j % 2 ? dark : yellow,
            );
        }
        b(x, h - 0.47, 0.42, 3.85, 0.11, 0.2, 0xfff0bd);
        if (id === "body")
          for (const sign of [-1, 1])
            b(x + sign * 2.2, 1.9, -2, 0.12, 2.8, 0.22, white);
        if (id === "mechanic")
          for (const sign of [-1, 1])
            b(x + sign * 0.9, 0.08, 0, 0.48, 0.08, 5.4, accent);
      }
      if (l >= 2)
        for (const sign of [-1, 1]) {
          b(sign * (w / 2 - 0.9), h + 0.4, -1.4, 1.35, 0.58, 1.45, white);
          k.tube(sign * (w / 2 - 0.9), h + 0.72, -1.4, 1, 0.08, 1, dark);
        }
    }
    if (l >= 4) {
      b(0, h + 0.91, -4.4, w - 1, 1.56, 1.85, 0x49788c);
      for (let i = 0; i < n * 4; i++)
        b(i * 1.5 - 3 * n, h + 0.92, -3.42, 0.1, 1.7, 0.11, white);
      b(0, h + 1.8, -4.4, w, 0.2, 2.4, wall);
    }
    if (l >= 5)
      for (let i = -1; i <= 1; i++)
        k.tube(i * 1.72, h + 2.22, -4.5, 1.25, 0.55, 1.25, steel);
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * 6;
      b(x, 0.02, 0, 5.5, 0.04, 9.7, 0x50545c);
      for (const sign of [-1, 1]) {
        b(x + sign * 2.68, 0.05, 1, 0.09, 0.05, 11, white);
        if (!parking && !depot) {
          b(x + sign * 2.41, h * 0.42, -1, 0.28, h * 0.84, 0.4, accent);
          b(x + sign * 2.41, 0.15, -1, 0.68, 0.24, 1, dark);
        }
      }
      for (let a = -4; a <= 4; a++)
        b(x + a * 0.55, 0.065, 4.75, 0.46, 0.05, 0.4, a % 2 ? yellow : dark);
      if (heavy) b(x, 0.052, 0, 1.44, 0.02, 7, dark);
      if (l >= 2) {
        b(x, 2.66, -5.12, 2.8, 1.48, 0.22, dark);
        for (let a = 0; a < 4; a++)
          b(
            x - 0.55 + a * 0.14,
            3.08 - 0.26 * a,
            -4.99,
            1 + a * 0.28,
            0.1,
            0.06,
            a === 2 ? yellow : accent,
          );
      }
      if (l >= 3) b(x, h - 0.1, -1, 5.3, 0.14, 0.25, white);
      if (!heavy) {
        b(x, 0.71, -4.53, 3.3, 1.4, 1.1, 0xc94a33);
        for (let a = 0; a < 4; a++)
          b(x, 0.31 + a * 0.29, -3.95, 3, 0.07, 0.06, white);
      } else
        for (let a = 0; a < 4; a++)
          k.tube(x + 2.1, 0.38 + a * 0.69, -3.7, 1.4, 0.64, 1.4, dark);
    }
  }
  if (part !== "fixed") {
    if (depot)
      for (let i = 0; i < 8; i++) {
        const x = (i % 4) * 1.42 - 2.1,
          z = i < 4 ? -1.8 : 1.8;
        b(x, 0.12, z, 1.35, 0.24, 1.55, 0xb2875e);
        for (let a = 0; a < Math.min(5, Math.ceil(c.inventory[i] / 3)); a++) {
          b(x, 0.6 + a * 0.75, z, 1.2, 0.72, 1.26, 0xe2b77c);
          b(x, 0.6 + a * 0.75, z, 0.17, 0.74, 1.27, white);
        }
      }
    if (parking)
      for (
        let i = 0;
        i < capacity({ ...c, levels: { ...c.levels, parking: l } });
        i++
      ) {
        const x = ((i % n) - (n - 1) / 2) * 6,
          z = i < n ? 0 : 9;
        if (z) b(x, 0.025, z - 1, 5.4, 0.05, 6.4, steel);
        const j = c.jobs.find((j) => !j.phase && j.spot === i);
        if (j && !preview) car(k, j, x, z - 1);
      }
    if (id === "tow") truck(k, c, time, site);
    else if (!preview)
      for (const j of c.jobs)
        if (j.phase && tasks[j.task].shop === id)
          work(k, c, j, (j.bay - (n - 1) / 2) * 6, accent, time, site);
  }
  k.end();
  return Math.max(w + 6, parking ? 27 : 19);
}

// Two roadside strips outside the buildable station, with independent access lanes.
const yardPose = (slot) => ({
  x: 19 + (slot % 3) * 20,
  z: slot < 3 ? -62.5 : 62.5,
  dir: slot < 3 ? 1 : -1,
});
export function yardHit(c, hits) {
  if (!c) return;
  return shopIds.find((id, i) => {
    const { x, z } = yardPose(c.yardSlots[i]);
    return c.levels[id] && hits(x, z, 17, 6, 11);
  });
}
export function mapYard(scene) {
  const groups = new Map();
  let lane;
  function approach(c) {
    if (!c || !shopIds.some((id) => c.levels[id])) {
      if (lane) lane.visible = false;
      return;
    }
    if (!lane) {
      lane = new T.Group();
      scene.add(lane);
      const roads = kit(lane, true);
      roads.begin();
      for (const d of [-1, 1]) {
        roads.box(37, 0.025, 55 * d, 62, 0.08, 5, 0x50545c);
        roads.box(39, 0.035, 62.5 * d, 60, 0.06, 10, 0x50545c);
        for (let i = 0; i < 15; i++)
          roads.box(8 + i * 4, 0.065, 55 * d, 1.7, 0.02, 0.11, white);
        for (const x of [9, 29, 49, 69])
          roads.box(x, 0.09, 62.5 * d, 0.17, 0.06, 10, yellow);
        for (const x of [19, 39, 59])
          for (const a of [-1, 1])
            roads.box(
              x + a * 0.36,
              0.085,
              57 * d,
              0.16,
              0.03,
              1.15,
              white,
              0,
              a * d * 0.7,
            );
      }
      roads.end();
    }
    lane.visible = true;
  }
  const exits = new Map();
  let previous,
    lastClock = 0,
    visualClock = 0,
    prevVisualClock = 0,
    outbound;
  return (c, reduced, quality, dt = 0, speed = 1, mergeCtx = null) => {
    if (previous !== c) {
      exits.clear();
      visualClock = c?.clock ?? 0;
      prevVisualClock = visualClock;
      previous = c;
    }
    const clock = c?.clock ?? 0;
    // The economy ticks at 10 Hz. Render slightly behind the latest sample,
    // never extrapolating into another phase or advancing a paused job.
    if (!dt || reduced || quality === "battery") visualClock = clock;
    else
      visualClock = Math.min(
        clock,
        Math.max(clock - 0.12 * speed, visualClock + dt * speed),
      );
    const stepClock = Math.max(0, visualClock - prevVisualClock);
    prevVisualClock = visualClock;
    const changed = clock !== lastClock;
    lastClock = clock;
    approach(c);
    for (const [index, id] of shopIds.entries()) {
      let layer = groups.get(id);
      if (!c?.levels[id]) {
        if (layer) layer.group.visible = false;
        continue;
      }
      if (!layer) {
        const group = new T.Group();
        scene.add(group);
        layer = { group, fixed: kit(group, true), k: kit(group) };
        groups.set(id, layer);
      }
      const { group, k } = layer;
      group.visible = true;
      const { x, z, dir } = yardPose(c.yardSlots[index]);
      group.position.set(x, 0.14, z);
      group.rotation.y = dir === 1 ? 0 : Math.PI;
      const scale =
        id === "parking"
          ? 0.54
          : id === "mechanic" && c.levels[id] === 5
            ? 0.79
            : 0.84;
      group.scale.setScalar(scale);
      const key = c.levels[id] + ":" + c.styles[id] + ":" + c.yardSlots[index];
      const rebuild = key !== layer.key;
      if (rebuild) {
        draw(layer.fixed, c, id, 0, 0, null, "fixed");
        layer.key = key;
      }
      if (
        !changed &&
        !rebuild &&
        (id === "parking" || id === "depot" || quality === "battery")
      )
        continue;
      const site = { x, z, dir, scale, exits, traffic: mergeCtx?.traffic, offset: visualClock - clock };
      draw(k, c, id, 0, reduced ? 0 : visualClock, site, "moving");
    }
    if (lane && exits.size && !outbound) {
      const group = new T.Group();
      lane.add(group);
      group.scale.setScalar(0.84);
      group.position.y = 0.14;
      outbound = kit(group);
    }
    if (outbound) {
      outbound.begin();
      const activeExits = [...exits.values()];
      for (const [id, exit] of exits) {
        const blocked = shouldYieldServiceMerge(exit, activeExits, mergeCtx);
        if (blocked) {
          if (!exit.yieldTime && stepClock > 0) mergeCtx?.metrics?.wait(false);
          if (exit.yieldTime + stepClock >= MAX_MERGE_YIELD_SEC)
            mergeCtx?.metrics?.wait(true);
          exit.yielding = true;
          exit.yieldTime += stepClock;
        } else {
          exit.yielding = false;
          exit.age += stepClock;
        }
        const age = exit.age;
        if (age > 32) {
          exits.delete(id);
          continue;
        }
        const { site, job, bayX } = exit;
        const [x, z, yaw] = departurePose(site, bayX, age);
        const worldX = site.x + site.dir * x * site.scale;
        const worldZ = site.z + site.dir * z * site.scale;
        if (Math.abs(worldX - 7.8) < 4 && Math.abs(worldZ) < 60)
          mergeCtx?.traffic?.markServiceCrossing?.(worldZ);
        car(
          outbound,
          job,
          worldX / 0.84,
          worldZ / 0.84,
          0,
          yaw + (site.dir < 0 ? Math.PI : 0),
        );
      }
      outbound.end();
    }
  };
}

export function mountYard(canvas, s, view) {
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-10, 10, 10, -10, 0.1, 120);
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: s.settings.quality === "high",
  });
  const sun = new T.DirectionalLight(0xffeaca, 2.2),
    sky = new T.HemisphereLight(0xe7f5ff, 0xc6b395, 1.92);
  sun.position.set(4, 12, 7);
  scene.add(sky, sun);
  const k = kit(scene),
    reduced =
      s.settings.reduceMotion ||
      matchMedia("(prefers-reduced-motion: reduce)").matches;
  let angle = 0.42,
    last = 0,
    zoom = 1,
    frame = 0;
  canvas.onpointerdown = (e) => canvas.setPointerCapture(e.pointerId);
  canvas.onpointermove = (e) => {
    if (canvas.hasPointerCapture(e.pointerId)) angle += e.movementX * 0.009;
  };
  canvas.onwheel = (e) => {
    e.preventDefault();
    zoom = T.MathUtils.clamp(zoom - e.deltaY * 0.001, 0.75, 1.65);
  };
  function loop(now) {
    frame = requestAnimationFrame(loop);
    if (
      now - last < (s.settings.quality === "battery" ? 85 : 44) ||
      !s.serviceCenter
    )
      return;
    last = now;
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    if (canvas.width !== w || canvas.height !== h)
      renderer.setSize(w, h, false);
    const span = draw(
      k,
      s.serviceCenter,
      view.shop,
      view.preview,
      reduced ? 0 : s.serviceCenter.clock,
    );
    const a = w / h,
      r = (span * 0.59) / zoom;
    camera.left = -r * Math.max(1, a * 0.82);
    camera.right = -camera.left;
    camera.top = camera.right / a;
    camera.bottom = -camera.top;
    camera.position.set(22 * Math.sin(angle), 16, 22 * Math.cos(angle));
    const focus = s.serviceCenter.jobs.find((j) => j.id === view.watch);
    const fx =
      focus?.phase >= 4 && view.shop === "mechanic"
        ? (focus.bay - (bays(s.serviceCenter, "mechanic") - 1) / 2) * 6
        : 0;
    camera.position.x += fx;
    camera.zoom = focus ? 1.4 : 1;
    camera.lookAt(fx, 1, 0);
    camera.updateProjectionMatrix();
    sun.intensity = s.dayTimeHours < 6 || s.dayTimeHours >= 20 ? 0.6 : 2.2;
    renderer.render(scene, camera);
  }
  frame = requestAnimationFrame(loop);
  return () => {
    cancelAnimationFrame(frame);
    scene.traverse((o) => {
      if (o.isMesh) {
        o.dispose?.();
        o.geometry.dispose();
        o.material.dispose();
      }
    });
    renderer.dispose();
    renderer.forceContextLoss();
  };
}
