import * as T from "three";
import { kit } from "./kit.js";
import { vehicle } from "./vehicles.js";
import { tasks, bays, duration, capacity } from "../../core/serviceOrders";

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
function car(k, j, x, z, y = 0) {
  const heavy = tasks[j.task].shop === "heavy";
  vehicle(
    k,
    heavy ? "tir" : models[j.model],
    x,
    z,
    Math.PI,
    z / 0.35,
    false,
    y + 0.06,
    { paint: colors[j.model] },
  );
  k.at();
}
function work(k, c, j, x, accent, time) {
  const b = k.box,
    p = Math.min(1, j.elapsed / duration(c, j)),
    t = tasks[j.task];
  const repairing = j.phase === 5,
    body = t.shop === "body";
  const z =
    j.phase === 4 ? (j.pickup ? 5 : 9) * (1 - p) : j.phase === 7 ? 9 * p : 0;
  const lift =
    repairing && [2, 3].includes(j.task) ? Math.min(1, p * 6, (1 - p) * 6) : 0;
  if (j.phase < 4) return;
  car(k, j, x, z, lift);
  if (!repairing) return;
  if (lift) b(x, lift + 0.1, 0, 2.8, 0.12, 3.5, yellow);
  if (t.shop === "mechanic" && !lift)
    b(x, 1.47, -1.64, 1.65, 0.09, 1.15, colors[j.model], 0.94);
  if (body && p < 0.7) b(x + 0.98, 0.9, 0.25, 0.08, 0.54 * (1 - p), 1.5, steel);
  const u = x + 1.64,
    w = Math.sin(time * 7);
  for (const dx of [-0.15, 0.15]) b(u + dx, 0.38, 0, 0.22, 0.72, 0.29, dark);
  k.soft(u, 1, 0, 0.6, 0.68, 0.42, accent);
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
function truck(k, c, time) {
  const j = c.jobs.find((j) => j.pickup && j.phase <= 3);
  const p = j ? Math.min(1, j.elapsed / duration(c, j)) : 0;
  const z = !j
    ? 0
    : j.phase === 1
      ? 9 * p
      : j.phase === 2
        ? 9
        : j.phase === 3
          ? 9 * (1 - p)
          : 0;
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
  if (j && j.phase >= 2) car(k, j, 0, z - 1 - slide * 3, 1 - slide * 0.9);
}
function draw(k, c, id, preview, time) {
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
  b(0, -0.33, 0, w + 3, 0.55, parking ? 23 : 16, wall);
  b(0, -0.09, 0, w + 2.8, 0.18, parking ? 22.8 : 15.8, 0x899ca5);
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
    b(x, 0.02, 0, 5.5, 0.04, 9.7, 0x52616e);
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
  if (id === "tow") truck(k, c, time);
  else if (!preview)
    for (const j of c.jobs)
      if (j.phase && tasks[j.task].shop === id)
        work(k, c, j, (j.bay - (n - 1) / 2) * 6, accent, time);
  k.end();
  return Math.max(w + 6, parking ? 27 : 19);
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
    camera.lookAt(0, 1, 0);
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
