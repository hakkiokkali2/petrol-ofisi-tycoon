import { transform, laneId } from "./layout";
import * as T from "three";
import { crew, person } from "./people.js";
import { vehicle, vehiclePose } from "./vehicles.js";
import { places, level } from "./operations";
import { LANES } from "./sites";
import { moveAlong } from "./routes.js";
const clamp = (x) => Math.min(1, Math.max(0, x));
const lotX = (p) => 23.4 + p.slot * 2.64;

function makeMover() {
  return {
    position: new T.Vector3(),
    rotation: { y: 0 },
    userData: {},
  };
}

export function animate() {
  const staff = crew(),
    poses = new Map();
  let paths = new WeakMap(),
    lastNet = null;

  return (k, op, jobs, visits, guests, net, dt, reduced, quality, width, move) => {
    // Only invalidate parking route pair cache when network changes; preserve active vehicle poses
    // so untouched vehicles never reset position, yaw, or wheel roll during instant edits.
    if (net !== lastNet) {
      lastNet = net;
      paths = new WeakMap();
    }

    const s = op.state,
      time = op.time,
      detail = width < 36 && quality !== "battery",
      pi = Math.PI;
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
    k.begin();

    function getCar(key, token) {
      activeKeys.add(key);
      let car = poses.get(key);
      if (!car || (token !== undefined && car.token !== token)) {
        car = { mover: makeMover(), token };
        poses.set(key, car);
      }
      return car;
    }

    function drive(key, id, x, z, yaw, y = 0.075, token) {
      const car = getCar(key, token);
      vehiclePose(car, x, z);
      vehicle(k, id, x, z, yaw, reduced ? 0 : car.roll, detail, y);
    }

    // 1. Pump bays (render directly from Bay journey state; fixed fill cars follow move.roots[id])
    for (const b of op.bays) {
      if (
        b.phase === "idle" ||
        (b.phase === "arrival" && b.progress <= 0.001 && op.traffic.blocked(b))
      ) {
        continue;
      }
      const l = LANES[b.index];
      if (op.parkingExit(b)) continue;
      const modelId = b.heavy ? "tir" : b.model;
      const token = b.txId || b.order;
      if (b.phase === "fill") {
        const [fx, fz, fyaw, fy] = pose(
          laneId(b.index),
          l.stop,
          l.z,
          l.direction < 0 ? pi : 0,
        );
        const car = getCar(b.index, token);
        car.mover.position.set(fx, 0, fz);
        car.mover.rotation.y = fyaw;
        car.mover.userData._yaw = fyaw;
        car.mover.userData._route = null;
        drive(b.index, modelId, fx, fz, fyaw, 0.075 + fy, token);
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
        drive(b.index, modelId, x, z, car.mover.rotation.y, 0.075, token);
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
        const [px, pz, pyaw, pLift] = pose("parkingLot", x, 16, 0);
        car.mover.position.set(px, 0, pz);
        car.mover.rotation.y = pyaw;
        car.mover.userData._yaw = pyaw;
        car.mover.userData._route = null;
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
        const lift =
          v.id === "tireService" && v.phase === "service"
            ? 0.39 * Math.sin(v.progress * pi)
            : 0;
        drive(
          v.id,
          v.id === "evCharger" ? v.model : v.id === "carWash" ? "suv" : "sedan",
          x,
          z,
          g.rotation.y,
          0.08 + lift + (v.phase === "service" ? y || 0 : 0),
          v.txId,
        );
        if (lift) {
          k.at(x, z, g.rotation.y, v.phase === "service" ? y || 0 : 0);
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
        if (v.phase === "arrival" || v.phase === "exit") {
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
          const stopZ = id === "airWater" ? oz : oz + 4.45;
          const baseYaw = id === "airWater" ? 0 : ox < 0 ? pi / 2 : -pi / 2;
          const [sx, sz, syaw, sLift] = pose(id, ox, stopZ, baseYaw);
          car.mover.position.set(sx, 0, sz);
          car.mover.rotation.y = syaw;
          car.mover.userData._yaw = syaw;
          car.mover.userData._route = null;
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
        drive("inn" + i, "sedan", mx, mz, myaw, 0.12 + my);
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

    k.end();
  };
}
