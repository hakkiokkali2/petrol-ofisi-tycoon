import { transform, laneId } from "./layout";
import * as T from "three";
import { crew, person } from "./people";
import { vehicle, vehiclePose } from "./vehicles";
import { places, level } from "./operations";
import { LANES } from "./sites";
import { moveAlong } from "./routes";
const clamp = (x) => Math.min(1, Math.max(0, x));
const lotX = (p) => 23.4 + p.slot * 2.64;
export function animate() {
  const staff = crew(),
    poses = new Map(),
    paths = new WeakMap(),
    dummy = new T.Object3D();
  return (k, op, jobs, visits, guests, net, dt, reduced, quality, width) => {
    const s = op.state,
      time = op.time,
      detail = width < 36 && quality !== "battery",
      pi = Math.PI;
    const m = s.layout3d?.current.moves ?? {},
      routes = net.lanes;
    const pose = (id, x, z, yaw = 0) => transform(m, id, x, z, yaw);
    k.begin();
    function drive(key, id, x, z, yaw, y = 0.067) {
      const car = poses.get(key) ?? {};
      poses.set(key, car);
      vehiclePose(car, x, z);
      vehicle(k, id, x, z, yaw, reduced ? 0 : car.roll, detail, y);
    }
    for (const b of op.bays) {
      if (
        b.phase === "idle" ||
        (b.phase === "arrival" && op.traffic.blocked(b))
      )
        continue;
      const l = LANES[b.index];
      if (op.parkingExit(b)) continue;
      if (b.phase === "fill")
        drive(
          b.index,
          b.heavy ? "tir" : b.model,
          ...pose(laneId(b.index), l.stop, l.z, l.direction < 0 ? pi : 0),
        );
      else {
        moveAlong(
          dummy,
          routes[b.index][b.phase],
          b.progress,
          b.phase === "exit",
        );
        const { x, z } = dummy.position;
        drive(b.index, b.heavy ? "tir" : b.model, x, z, dummy.rotation.y);
        if (op.thief === b.index) {
          k.at(x, z);
          k.ball(0, 3.3, 0, 0.85, 0.85, 0.85, 0xea432b);
        }
      }
    }
    for (const p of op.parked) {
      const x = lotX(p);
      let route = paths.get(p);
      if (!route) {
        route = net.parking(p);
        paths.set(p, route);
      }
      if (p.time <= p.duration)
        moveAlong(dummy, route.arrival, clamp(p.time / 5));
      else moveAlong(dummy, route.exit, clamp((p.time - p.duration) / 4), true);
      drive(
        "park" + p.slot,
        p.model,
        dummy.position.x,
        dummy.position.z,
        dummy.rotation.y,
        0.125,
      );
      if (p.time > 5 && p.time < 15 && s.facilities[p.destination]) {
        const f = 1 - Math.abs(p.time - 10) / 5,
          cafe = p.destination === "highwayCafe";
        const a = pose("parkingLot", x, 12),
          end = pose(p.destination, 30, cafe ? 3 : -8);
        person(
          k,
          null,
          a[0] + (end[0] - a[0]) * f,
          a[1] + (end[1] - a[1]) * f,
          Math.atan2(end[0] - a[0], end[1] - a[1]) + (p.time > 10 ? pi : 0),
          reduced ? 0 : Math.sin(time * 11),
        );
      }
    }
    for (const v of visits) {
      const g = guests[v.id];
      if (!g.visible || (v.phase === "arrival" && op.traffic.blocked(v)))
        continue;
      const { x, z } = g.position;
      if (v.id === "market" || v.id === "highwayCafe")
        person(
          k,
          null,
          x,
          z,
          g.rotation.y,
          reduced || v.phase === "service" ? 0 : Math.sin(time * 11),
          v.phase === "service" ? 1 : 0,
          1,
          detail,
        );
      else {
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
          0.08 + lift,
        );
        if (lift) {
          k.at(x, z, g.rotation.y);
          for (const a of [-1, 1])
            k.box(a * 0.78, lift / 2 + 0.1, 0, 0.29, lift, 3, 0x42454a);
        }
        if (v.id === "carWash" && v.phase === "service" && !reduced) {
          k.at(x, z);
          for (let j = 0; j < 12; j++)
            k.ball(
              Math.sin(j * 14),
              1.1 + 0.83 * Math.sin(time * 4 + j),
              1.8 * Math.sin(j * 18),
              0.32,
              0.32,
              0.32,
              0xeaf8fb,
            );
        }
      }
    }
    for (const c of op.cycles) {
      const { id, time: t } = c;
      if (!level(s, id) || t < 0 || t >= 8 || id === "parkingLot") continue;
      const [x, z] = pose(id, ...places[id].slice(0, 2)),
        travel = clamp((3 - t) / 3) + clamp((t - 5) / 3);
      if (id === "helipad") {
        vehicle(
          k,
          "helicopter",
          x + travel * 17,
          z,
          pi * 0.72,
          reduced ? 0 : time * 18,
          detail,
          0.31 + travel * 13,
        );
        if (!travel) person(k, null, x - 2.2, z + 1, 0);
      } else if (id === "greenPark")
        person(
          k,
          null,
          x - 2 + t * 0.55,
          z + 2,
          pi / 2,
          reduced ? 0 : Math.sin(t * 9),
        );
      else {
        const model = {
          fuelSilo: "supply_truck",
          driverRest: "van",
          detailGarage: "supercar",
          motel: "camper",
          airWater: "sedan",
          diner: s.activeEvent?.id === "biker_convoy" ? "motorcycle" : "beetle",
        }[id];
        const path = net.extra[id];
        moveAlong(
          dummy,
          t > 5 ? path.exit : path.arrival,
          t > 5 ? travel : 1 - travel,
          t > 5,
        );
        drive(
          id,
          model,
          dummy.position.x,
          dummy.position.z,
          dummy.rotation.y,
          0.13,
        );
      }
    }
    if (s.motelGuestsCheckedIn) {
      for (let i = 0; i < Math.min(3, s.motelGuestsCheckedIn); i++)
        drive(
          "inn" + i,
          "sedan",
          ...pose("motel", 39.6, -21 + i * 3, pi * 0.5),
          0.12,
        );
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
      k.at(...pose("pump" + op.broken, p.x, p.z));
      k.box(0, 2.86, 0, 1.28, 1.1, 0.18, 0xd45030);
      k.box(0, 2.94, 0.12, 0.19, 0.51, 0.08, 0xfff4d9);
      k.box(0, 2.53, 0.12, 0.19, 0.14, 0.08, 0xfff4d9);
    }
    if (op.spill) {
      k.at(...pose("pump0", 13.5, 3));
      k.tube(0, 0.083, 0, 1.9, 0.025, 1.24, 0x343345);
      k.tube(0.62, 0.09, 0.28, 1.1, 0.02, 1, 0x343345);
    }
    staff(k, jobs, op, visits, dt, reduced, detail);
    if (!reduced && s.started) {
      for (const d of [-1, 1]) {
        const z = d * (((time * 8 + (d > 0 ? 0 : 48)) % 106) - 53);
        drive("road" + d, d > 0 ? "taxi" : "van", d * 1.14, z, d > 0 ? 0 : pi);
      }
    }
    k.end();
  };
}
