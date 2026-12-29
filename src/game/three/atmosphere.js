import { marketMeta } from "./market.js";
import { models } from "./vehicles.js";
import { soundEngine } from "../../core/audio";
import { resolve } from "./layout";
import { CAMERA_DISTANCE } from "./camera";

// Sample the closest visible sources at 10 Hz, independently of the rendering rate.
export function createSoundField() {
  let wait = 0,
    lastSpeed = 0;
  return (dt, cam, draw, bays, visits, trucks, state, active) => {
    wait -= dt;
    if (wait > 0 && active) return;
    wait = 0.1;
    const z = cam.matrixWorld.elements;
    const x0 = cam.position.x - z[8] * CAMERA_DISTANCE,
      z0 = cam.position.z - z[10] * CAMERA_DISTANCE;
    const scale = Math.min(1, 26 / cam.right);
    const near = (x, z) => scale / (1 + ((x - x0) ** 2 + (z - z0) ** 2) / 230);
    let motor = 0,
      heavy = 0,
      speed = 0,
      pump = 0,
      wash = 0;
    for (const [key, c] of draw.poses) {
      if (!c.init) continue;
      const weight = near(c.x, c.z);
      if (typeof key === "number" && bays[key]?.phase === "fill")
        pump = Math.max(pump, weight);
      if (c.modelId === "tir" || c.modelId === "bus")
        heavy = Math.max(heavy, weight);
      if (weight > motor) {
        motor = weight;
        speed = c.prevSpeed || 0;
      }
    }
    for (const truck of [trucks.fuel, trucks.supply]) {
      if (truck.visible)
        heavy = Math.max(heavy, near(truck.position.x, truck.position.z));
    }
    if (visits.some((v) => v.id === "carWash" && v.phase === "service")) {
      const p = resolve(state.layout3d?.current.moves ?? {}, "carWash");
      wash = near(p.x, p.z);
    }
    const brake = motor * Math.min(1, Math.max(0, lastSpeed - speed) / 4);
    lastSpeed = speed;
    soundEngine.updateField({
      motor,
      heavy,
      speed,
      brake,
      pump,
      wash,
      active,
      day: state.dayTimeHours,
      rain: state.activeWeather === "rain",
    });
  };
}

// Decorative parts are submitted last; never displace gameplay geometry.
export function weatherDetails(
  k,
  poses,
  s,
  season,
  rain,
  time,
  reduced,
  pose,
  night,
) {
  const counts = k.counts?.();
  if (!counts) return;
  let boxes = Math.min(54, 3200 - counts[0]),
    tubes = Math.min(12, 900 - counts[2]),
    balls = Math.min(10, 420 - counts[3]);
  const winter = season === "winter";
  if (winter && boxes >= 2) {
    const [x, z, yaw, y] = pose("market", 30, -12);
    const m = marketMeta(s.facilities.market);
    k.at(x, z, yaw, y || 0);
    for (const side of [-1, 1])
      k.box(
        side * m.flagX * 0.54,
        m.roofY + 0.055,
        m.flagZ,
        m.flagX * 0.86,
        0.1,
        0.42,
        0xe9eff5,
      );
    boxes -= 2;
  }
  k.at();
  if (season === "autumn") {
    for (let i = 0; i < Math.min(24, boxes); i++) {
      const drift = reduced ? 0 : time * 0.8;
      const fall =
        i % 4 === 0 && !reduced ? 1 - ((drift * 0.39 + i * 0.73) % 1) : 0;
      k.box(
        (i % 2 ? 1 : -1) * (6.25 + 0.48 * Math.sin(i + drift * fall)),
        0.101 + fall * 2.5,
        -44 + i * 3.8 + fall * 0.5,
        0.16,
        0.014,
        0.09,
        i % 3 ? 0xbe702e : 0xd59d45,
        fall,
        i * 1.76,
        fall * 0.8,
      );
    }
    boxes -= 24;
  }
  if (rain) {
    for (let i = 0; i < 8 && tubes > 0; i++, tubes--) {
      k.tube(
        (i % 2 ? 1 : -1) * (4.6 - (i % 3)),
        0.076,
        -42 + i * 11,
        1.1,
        0.006,
        2.8,
        night ? 0x384655 : 0x687883,
        0,
        0.22,
      );
    }
  }
  if (reduced || (!winter && !rain)) return;
  for (const c of poses.values()) {
    if (!c.init || !Number.isFinite(c.x)) continue;
    const spec = models[c.modelId];
    if (!spec || spec[3] === "air") continue;
    const back = -spec[1] / 2;
    k.at(c.x, c.z, c.prevYaw || 0);
    if (rain && c.prevSpeed > 3 && boxes >= 4) {
      for (const side of [-1, 1])
        for (let j = 0; j < 2; j++) {
          const f = (time * 3.8 + j * 0.5 + side * 0.14 + 1) % 1;
          k.box(
            side * (0.82 + 0.29 * f),
            0.13 + 0.18 * Math.sin(f * Math.PI),
            back + 0.42 - f,
            0.045,
            0.043,
            0.21,
            0x93a7b3,
            0.22,
            0,
            0,
          );
        }
      boxes -= 4;
    }
    if (
      winter &&
      balls > 0 &&
      c.prevSpeed < 2 &&
      !/ev|electric/i.test(c.modelId)
    ) {
      const f = (time * 1.1 + Math.abs(c.x)) % 1;
      k.ball(
        0.52,
        0.29 + 0.42 * f,
        back - 0.12 - f * 0.61,
        0.13 + f * 0.13,
        0.12 + f * 0.1,
        0.23,
        0xbfcad0,
      );
      balls--;
    }
    if (night && rain && boxes >= 2) {
      for (const side of [-1, 1])
        k.box(side * 0.57, 0.099, -back + 1.13, 0.25, 0.006, 1.6, 0xaba389);
      boxes -= 2;
    }
  }
}
