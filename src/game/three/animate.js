import { transform, laneId } from "./layout";
import * as T from "three";
import { crew, person } from "./people.js";
import { models, vehicle, vehiclePose } from "./vehicles.js";
import { places, level } from "./operations";
import { LANES } from "./sites";
import { moveAlong } from "./routes.js";
import { getVehicleProfile, normalizeAngle } from "./motion.js";
const clamp = (x) => Math.min(1, Math.max(0, x));
const clampRange = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const lotX = (p) => 23.4 + p.slot * 2.64;

function hashPhase(key) {
  const str = String(key);
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 1000) / 1000;
}

function makeMover() {
  return {
    position: new T.Vector3(),
    rotation: { y: 0 },
    userData: {},
  };
}

// Shared zero-allocation FX descriptor passed into vehicle() each draw call.
const _fx = {
  pitch: 0,
  rollTilt: 0,
  heave: 0,
  braking: false,
  signal: 0,
  blinkOn: false,
  night: false,
  reduced: false,
  shadowY: 0.095,
};

export function animate() {
  const staff = crew(),
    poses = new Map();
  let paths = new WeakMap(),
    lastNet = null;
  const bayPrevPhase = new Array(LANES.length).fill("idle");
  const bayCompleteFlash = new Float32Array(LANES.length);

  return (
    k,
    op,
    jobs,
    visits,
    guests,
    net,
    dt,
    reduced,
    quality,
    width,
    move,
    nightFx = null,
  ) => {
    // Only invalidate parking route pair cache when network changes; preserve active vehicle poses
    // so untouched vehicles never reset position, yaw, or wheel roll during instant edits.
    if (net !== lastNet) {
      lastNet = net;
      paths = new WeakMap();
    }

    const s = op.state,
      time = op.time,
      detail = width < 36 && quality !== "battery",
      pi = Math.PI,
      isNight = Boolean(nightFx?.isNight?.());
    const m = s.layout3d?.current.moves ?? {},
      routes = net.lanes;
    const pose = (id, x, z, yaw = 0) =>
      move?.transformPoint
        ? move.transformPoint(m, id, x, z, yaw)
        : [...transform(m, id, x, z, yaw), 0];
    const hasVisualOverride = (id) => Boolean(move?.visualPoses?.has(id));
    const activeKeys = new Set();
    let visibleCustomers = 0;
    const MAX_VISIBLE_CUSTOMERS = 16;
    const stepDt = Math.max(0, Math.min(0.2, dt || 0));

    k.begin();
    if (nightFx) nightFx.beginHeadlights();

    function getCar(key, token) {
      activeKeys.add(key);
      let car = poses.get(key);
      if (!car || (token !== undefined && car.token !== token)) {
        car = {
          mover: makeMover(),
          token,
          prevSpeed: 0,
          prevYaw: 0,
          pitch: 0,
          rollTilt: 0,
          heave: 0,
          brakeHold: 0,
          signalDir: 0,
          signalHold: 0,
          phaseSeed: hashPhase(key),
          init: false,
        };
        poses.set(key, car);
      }
      return car;
    }

    function drive(
      key,
      id,
      x,
      z,
      yaw,
      y = 0.075,
      token,
      journey = null,
      headlightsOn = true,
      editLift = 0,
    ) {
      const car = getCar(key, token);
      const prevX = car.x ?? x;
      const prevZ = car.z ?? z;
      vehiclePose(car, x, z);

      const moveDist = Math.hypot(x - prevX, z - prevZ);
      const speed = journey
        ? journey.actualSpeed
        : stepDt > 0.001
          ? Math.min(18, moveDist / stepDt)
          : 0;

      let accel = 0;
      let yawRate = 0;
      if (car.init && stepDt > 0.001) {
        accel = (speed - car.prevSpeed) / stepDt;
        yawRate = normalizeAngle(yaw - car.prevYaw) / stepDt;
      }
      car.prevSpeed = speed;
      car.prevYaw = yaw;
      car.init = true;

      const prof = getVehicleProfile(id);
      const brakingNow =
        speed > 0.12 &&
        (accel < -Math.max(1.0, prof.brake * 0.16) ||
          Boolean(
            journey &&
              journey.trafficFactor < 0.72 &&
              speed < journey.profileSpeed - 0.55,
          ) ||
          Boolean(
            journey &&
              journey.mode === "arrival" &&
              journey.progress > 0.86 &&
              accel < -0.35,
          ));
      if (brakingNow) car.brakeHold = 0.18;
      else car.brakeHold = Math.max(0, car.brakeHold - stepDt);

      // Turn signal: only on real turns (ignore slight curve jitter), held smoothly
      if (!reduced && speed > 0.9 && Math.abs(yawRate) > 0.42) {
        car.signalDir = yawRate > 0 ? 1 : -1;
        car.signalHold = 0.45;
      } else {
        car.signalHold = Math.max(0, car.signalHold - stepDt);
        if (car.signalHold <= 0) car.signalDir = 0;
      }

      // Subtle critically-damped pitch/roll/heave suspension (disabled on reduceMotion)
      if (reduced) {
        car.pitch = 0;
        car.rollTilt = 0;
        car.heave = 0;
      } else {
        const targetPitch = clampRange(-accel * 0.0042, -0.026, 0.026);
        const targetRoll = clampRange(yawRate * speed * 0.0038, -0.03, 0.03);
        const targetHeave = clampRange(-Math.abs(accel) * 0.0016, -0.014, 0.014);
        const alpha = stepDt > 0 ? 1 - Math.exp(-stepDt * 11) : 1;
        car.pitch += (targetPitch - car.pitch) * alpha;
        car.rollTilt += (targetRoll - car.rollTilt) * alpha;
        car.heave += (targetHeave - car.heave) * alpha;
      }

      const blinkOn =
        car.signalDir !== 0 &&
        Math.sin((time * 1.85 + car.phaseSeed) * pi * 2) > 0;

      _fx.pitch = car.pitch;
      _fx.rollTilt = car.rollTilt;
      _fx.heave = car.heave;
      _fx.braking = car.brakeHold > 0;
      _fx.signal = car.signalDir;
      _fx.blinkOn = blinkOn;
      _fx.night = isNight && headlightsOn;
      _fx.reduced = reduced;
      _fx.shadowY = 0.095 + editLift;

      vehicle(k, id, x, z, yaw, reduced ? 0 : car.roll, detail, y, _fx);

      if (isNight && headlightsOn && nightFx) {
        const spec = models[id] ?? models.sedan;
        if (spec[3] !== "air") {
          nightFx.addHeadlight(x, z, yaw, spec[1], spec[3] === "bike");
        }
      }
    }

    // 1. Pump bays (render directly from Bay journey state; fixed fill cars follow move.roots[id])
    for (const b of op.bays) {
      // Detect fill -> exit completion for subtle zero-toast pump confirmation beacon
      if (bayPrevPhase[b.index] === "fill" && b.phase === "exit") {
        bayCompleteFlash[b.index] = 0.85;
      }
      bayPrevPhase[b.index] = b.phase;
      if (bayCompleteFlash[b.index] > 0) {
        bayCompleteFlash[b.index] = Math.max(
          0,
          bayCompleteFlash[b.index] - stepDt,
        );
      }

      const l = LANES[b.index];
      const pid = laneId(b.index);

      // Subtle completion pulse on dispenser top after sale finishes (1 box, no toast spam)
      if (bayCompleteFlash[b.index] > 0 && b.enabled(s)) {
        const [px, pz, pyaw, py] = pose(pid, l.x, l.z);
        const pulse = reduced
          ? 1
          : 0.72 + 0.28 * Math.sin(bayCompleteFlash[b.index] * 14);
        k.at(px, pz, pyaw, py);
        k.box(0, 2.38, 0, 0.56 * pulse, 0.12, 0.24, 0x3cd47e);
      }

      if (
        b.phase === "idle" ||
        (b.phase === "arrival" && b.progress <= 0.001 && op.traffic.blocked(b))
      ) {
        continue;
      }
      if (op.parkingExit(b)) continue;
      const modelId = b.heavy ? "tir" : b.model;
      const token = b.txId || b.order;
      if (b.phase === "fill") {
        const [fx, fz, fyaw, fy] = pose(
          pid,
          l.stop,
          l.z,
          l.direction < 0 ? pi : 0,
        );
        const car = getCar(b.index, token);
        car.mover.position.set(fx, 0, fz);
        car.mover.rotation.y = fyaw;
        car.mover.userData._yaw = fyaw;
        car.mover.userData._route = null;
        drive(b.index, modelId, fx, fz, fyaw, 0.075 + fy, token, null, true, fy);

        // Low-cost dispenser fill progress indicator bar (1 box per actively filling bay)
        const [px, pz, pyaw, py] = pose(pid, l.x, l.z);
        const fillW = Math.max(0.08, 0.86 * clamp(b.progress));
        const fillCol = b.progress > 0.82 ? 0x3cd47e : 0xf0b83a;
        k.at(px, pz, pyaw, py);
        k.box(-0.43 + fillW * 0.5, 2.22, 0, fillW, 0.1, 0.14, fillCol);
      } else {
        const car = getCar(b.index, token);
        moveAlong(
          car.mover,
          routes[b.index][b.phase],
          b.progress,
          b.phase === "exit",
          { model: modelId, dt, journey: b.journey },
        );
        const { x, z } = car.mover.position;
        drive(
          b.index,
          modelId,
          x,
          z,
          car.mover.rotation.y,
          0.075,
          token,
          b.journey,
          true,
          0,
        );
        if (op.thief === b.index) {
          k.at(x, z);
          k.ball(0, 3.3, 0, 0.85, 0.85, 0.85, 0xea432b);
        }
      }
    }

    // 2. Parking lot vehicles (render directly from Operations.parked; stationary cars follow parkingLot root)
    for (const p of op.parked) {
      const x = lotX(p);
      let route = paths.get(p);
      if (!route) {
        route = net.parking(p);
        paths.set(p, route);
      }
      const key = "park:" + (p.id || p.slot);
      const car = getCar(key, p);
      let py = 0.125;
      let pLift = 0;
      const isMoving = p.stage === "transfer" || p.stage === "exit";
      if (p.stage === "transfer") {
        moveAlong(
          car.mover,
          route.arrival,
          p.journey?.progress ?? 0,
          false,
          { model: p.model, mode: "transfer", dt, journey: p.journey },
        );
      } else if (p.stage === "exit") {
        moveAlong(
          car.mover,
          route.exit,
          p.journey?.progress ?? 0,
          true,
          { model: p.model, mode: "exit", dt, journey: p.journey },
        );
      } else if (hasVisualOverride("parkingLot")) {
        const [px, pz, pyaw, liftVal] = pose("parkingLot", x, 16, 0);
        car.mover.position.set(px, 0, pz);
        car.mover.rotation.y = pyaw;
        car.mover.userData._yaw = pyaw;
        car.mover.userData._route = null;
        pLift = liftVal;
        py = 0.125 + pLift;
      } else {
        moveAlong(car.mover, route.arrival, 1, false, {
          model: p.model,
          mode: "transfer",
          smooth: false,
        });
      }
      drive(
        key,
        p.model,
        car.mover.position.x,
        car.mover.position.z,
        car.mover.rotation.y,
        py,
        p,
        isMoving ? p.journey : null,
        isMoving,
        pLift,
      );
      if (
        p.pedestrianVisible &&
        s.facilities[p.destination] &&
        visibleCustomers < MAX_VISIBLE_CUSTOMERS
      ) {
        visibleCustomers++;
        const pedStride = reduced ? 0 : Math.sin((p.pedStepDist ?? 0) * 5.2);
        person(
          k,
          null,
          p.pedX,
          p.pedZ,
          p.pedYaw,
          pedStride,
          0,
          1,
          detail,
        );
      }
    }

    // Check active technician task on tireService for synchronized hydraulic lift
    let tireTechPhase = null;
    if (op.staffTasks?.workers) {
      for (const w of op.staffTasks.workers.values()) {
        if (w.role === "technician" && w.task === "tech_tire") {
          tireTechPhase = w.phase;
          break;
        }
      }
    }

    // 3. Core shop & drive-in service visitors
    for (const v of visits) {
      const g = guests[v.id];
      if (
        !g.visible ||
        (v.phase === "arrival" && v.progress <= 0.001 && op.traffic.blocked(v))
      ) {
        continue;
      }
      const { x, y, z } = g.position;
      if (v.id === "market" || v.id === "highwayCafe") {
        if (visibleCustomers < MAX_VISIBLE_CUSTOMERS) {
          visibleCustomers++;
          const distStride = v.journey
            ? Math.sin(v.journey.distance * 5.2)
            : Math.sin(time * 11);
          person(
            k,
            null,
            x,
            z,
            g.rotation.y,
            reduced || v.phase === "service" ? 0 : distStride,
            v.phase === "service" ? 1 : 0,
            1,
            detail,
          );
        }
      } else {
        let lift = 0;
        if (v.id === "tireService" && v.phase === "service") {
          const edgeRamp =
            Math.min(1, v.progress / 0.14) *
            Math.min(1, (1 - v.progress) / 0.14);
          if (tireTechPhase === "working" || tireTechPhase === "prepare") {
            lift = 0.39 * edgeRamp;
          } else if (tireTechPhase === "walking") {
            lift = 0.16 * edgeRamp;
          } else {
            lift = 0.39 * Math.sin(v.progress * pi);
          }
        }
        const editLift = v.phase === "service" ? y || 0 : 0;
        const moving = v.phase === "arrival" || v.phase === "exit";
        // Notice: shadow stays at 0.095 + editLift (NEVER lifts with hydraulic tire lift!)
        drive(
          v.id,
          v.id === "evCharger" ? v.model : v.id === "carWash" ? "suv" : "sedan",
          x,
          z,
          g.rotation.y,
          0.08 + lift + editLift,
          v.txId,
          moving ? v.journey : null,
          moving || v.id !== "carWash",
          editLift,
        );
        if (lift > 0.005) {
          k.at(x, z, g.rotation.y, editLift);
          for (const a of [-1, 1])
            k.box(a * 0.78, lift / 2 + 0.1, 0, 0.29, lift, 3, 0x42454a);
        }
      }
    }

    // 4. Extra facilities (stationary queued/service vehicles follow live move.roots[id] during edit/settle)
    for (const v of op.extraVisits ?? []) {
      const id = v.siteId;
      if (!level(s, id) || id === "parkingLot" || v.phase === "complete") {
        continue;
      }
      if (id === "helipad") {
        const [x, z, , hy] = pose(id, ...places[id].slice(0, 2));
        const t = v.specialTime;
        const travel = clamp((3 - t) / 3) + clamp((t - 5) / 3);
        vehicle(
          k,
          "helicopter",
          x + travel * 17,
          z,
          pi * 0.72,
          reduced ? 0 : time * 18,
          detail,
          0.31 + hy + travel * 13,
        );
        if (v.phase === "service" || v.phase === "queued")
          person(k, null, x - 2.2, z + 1, 0);
      } else if (id === "greenPark") {
        const [x, z] = pose(id, ...places[id].slice(0, 2));
        const t = v.specialTime;
        person(
          k,
          null,
          x - 2 + t * 0.55,
          z + 2,
          pi / 2,
          reduced ? 0 : Math.sin(t * 9),
        );
      } else {
        if (
          v.phase === "arrival" &&
          (v.journey?.elapsed ?? 0) <= 0 &&
          op.traffic.blocked(v)
        ) {
          continue;
        }
        const pair = net.extra[id];
        if (!pair) continue;
        const key = "extra:" + v.id;
        const car = getCar(key, v.id);
        let vy = 0.13;
        let sLift = 0;
        const moving = v.phase === "arrival" || v.phase === "exit";
        if (moving) {
          const departing = v.phase === "exit";
          moveAlong(
            car.mover,
            departing ? pair.exit : pair.arrival,
            v.journey?.progress ?? 0,
            departing,
            { model: v.model, dt, journey: v.journey },
          );
        } else if (hasVisualOverride(id)) {
          const [ox, oz] = places[id];
          const stopZ = id === "airWater" ? oz : oz + (id === "fuelSilo" ? 7.5 : 4.45);
          const baseYaw = id === "airWater" ? 0 : ox < 0 ? pi / 2 : -pi / 2;
          const [sx, sz, syaw, liftVal] = pose(id, ox, stopZ, baseYaw);
          car.mover.position.set(sx, 0, sz);
          car.mover.rotation.y = syaw;
          car.mover.userData._yaw = syaw;
          car.mover.userData._route = null;
          sLift = liftVal;
          vy = 0.13 + sLift;
        } else {
          moveAlong(car.mover, pair.arrival, 1, false, {
            model: v.model,
            smooth: false,
          });
        }
        drive(
          key,
          v.model,
          car.mover.position.x,
          car.mover.position.z,
          car.mover.rotation.y,
          vy,
          v.id,
          moving ? v.journey : null,
          moving || id === "airWater",
          sLift,
        );
        // Real Air & Water customer exiting car, checking unit & tire, and returning to car.
        if (
          id === "airWater" &&
          v.phase === "service" &&
          v.customer?.visible &&
          visibleCustomers < MAX_VISIBLE_CUSTOMERS
        ) {
          visibleCustomers++;
          const c = v.customer;
          const [ox, oz] = places.airWater;
          const [cx, cz, cyaw, cy] = pose(
            "airWater",
            ox + c.localX,
            oz + c.localZ,
            c.localYaw,
          );
          person(
            k,
            null,
            cx,
            cz,
            cyaw,
            c.moving && !reduced ? Math.sin(c.stepDist * 5.2) : 0,
            c.work,
            1,
            detail,
            {
              y: cy,
              crouch: c.crouch,
              workWave: c.work > 0.05 && !reduced ? Math.sin(time * 7.2) : 0,
            },
          );
        }
      }
    }

    if (s.motelGuestsCheckedIn) {
      for (let i = 0; i < Math.min(3, s.motelGuestsCheckedIn); i++) {
        const [mx, mz, myaw, my] = pose("motel", 39.6, -21 + i * 3, pi * 0.5);
        drive("inn" + i, "sedan", mx, mz, myaw, 0.12 + my, undefined, null, false, my);
      }
    }
    if (op.reveal) {
      const { x, y, z } = op.reveal;
      k.at(
        x,
        z,
        reduced ? 0 : time * 1.4,
        y + (reduced ? 0 : Math.sin(time * 4) * 0.18),
      );
      k.soft(0, 0, 0, 1.39, 1.22, 1.39, 0xbf4937);
      k.box(0, 0.38, 0, 1.52, 0.27, 1.52, 0xeead35);
      k.box(0, 0, 0, 0.22, 1.27, 1.55, 0xffdb72);
      for (const a of [-1, 1])
        k.ball(a * 0.26, 0.75, 0, 0.64, 0.39, 0.36, 0xffdb72);
    }
    if (op.broken >= 0) {
      const p = LANES[op.broken];
      const [bx, bz, byaw, by] = pose("pump" + op.broken, p.x, p.z);
      k.at(bx, bz, byaw, by);
      k.box(0, 2.86, 0, 1.28, 1.1, 0.18, 0xd45030);
      k.box(0, 2.94, 0.12, 0.19, 0.51, 0.08, 0xfff4d9);
      k.box(0, 2.53, 0.12, 0.19, 0.14, 0.08, 0xfff4d9);
    }
    if (op.spill) {
      const [sx, sz, syaw, sy] = pose("pump0", 13.5, 3);
      k.at(sx, sz, syaw, sy);
      k.tube(0, 0.083, 0, 1.9, 0.025, 1.24, 0x343345);
      k.tube(0.62, 0.09, 0.28, 1.1, 0.02, 1, 0x343345);
    }
    staff(k, jobs, op, visits, dt, reduced, detail, move);
    if (!reduced && s.started) {
      // Through-highway ambient cars move by world distance outside the camera frame.
      for (const d of [-1, 1]) {
        const z = d * (((time * 13.5 + (d > 0 ? 0 : 62)) % 136) - 68);
        drive("road" + d, d > 0 ? "taxi" : "van", d * 1.14, z, d > 0 ? 0 : pi);
      }
    }

    // Prune stale pose entries for vehicles that finished and left the scene.
    for (const key of poses.keys()) {
      if (!activeKeys.has(key)) poses.delete(key);
    }

    if (nightFx) nightFx.endHeadlights();
    k.end();
  };
}
