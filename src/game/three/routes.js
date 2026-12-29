import { DEPOT_SHIFT, SERVICE_ROAD, frontage } from "./sites";
import * as T from "three";
import { LANES, SHOPS } from "./sites";
function path(points) {
  return new T.CatmullRomCurve3(points.map(([x, z]) => new T.Vector3(x, 0, z)));
}

export function createRoutes() {
  return LANES.map(({ direction: d, stop, z }) => {
    const x = Math.abs(stop);
    const local = (points) => path(points.map(([u, v]) => [d * u, z + d * v]));
    if (z === 19 && d === -1)
      return {
        arrival: local([
          [4.05, -27],
          [4.05, -14],
          [5.28, -9],
          [8, -6],
          [x, -4],
          [x, 0],
        ]),
        exit: local([
          [x, 0],
          [x, 4],
          [7, 7],
          [5.42, 9],
          [4.05, 14],
          [4.05, 29],
        ]),
      };
    return {
      arrival: local([
        [4.05, -28],
        [4.05, -10],
        [4.58, -8.5],
        [5.8, -7.1],
        [x - 1.65, -6.45],
        [x, -4.9],
        [x, -3.5],
        [x, 0],
      ]),
      exit: local([
        [x, 0],
        [x, 3.6],
        [x, 5],
        [x - 1.6, 6.7],
        [5.8, 6.7],
        [4.58, 8],
        [4.05, 11],
        [4.05, 28],
      ]),
    };
  });
}
export function createCustomerRoutes() {
  const result = {};
  for (const [id, { x, z }] of Object.entries(SHOPS)) {
    if (x > 0) {
      const points =
        id === "market"
          ? [[21, 8], [24, 4], [24, -4], frontage(id, 5.5), frontage(id)]
          : [[21, 9], [24, 6], [25, 3], frontage(id, 5), frontage(id)];
      result[id] = {
        arrival: path(points),
        exit: path(points.slice().reverse()),
        walk: true,
      };
    } else {
      result[id] = {
        arrival: path([
          [-4.05, -5],
          [-4.05, -7.7],
          [-4.87, -10],
          [-6, SERVICE_ROAD.entry],
          [x + 3, SERVICE_ROAD.entry],
          [x, SERVICE_ROAD.entry - 3],
          [x, z],
        ]),
        exit: path([
          [x, z],
          [x, SERVICE_ROAD.exit + 3],
          [x + 3, SERVICE_ROAD.exit],
          [-6, SERVICE_ROAD.exit],
          [-4.05, SERVICE_ROAD.exit - 3],
          [-4.05, -36],
        ]),
      };
    }
  }
  return result;
}

export function moveAlong(obj, route, t, departing = false) {
  const u = departing ? t * t * (1.5 - 0.5 * t) : t * (1.5 - 0.5 * t * t);
  const v = route
    .getPointAt(Math.min(1, u + 0.021))
    .sub(route.getPointAt(Math.max(0, u - 0.021)));
  obj.position.copy(route.getPointAt(u));
  obj.rotation.y = Math.atan2(v.x, v.z);
}

export function updateGuest(guest, visit, routes, reduced) {
  const visible = visit.phase !== "idle";
  const change =
    guest.visible !== visible || guest.userData.phase !== visit.phase;
  guest.visible = visible;
  guest.userData.phase = visit.phase;
  if (!visible) return change;
  if (visit.phase === "service") {
    if (change) moveAlong(guest, routes.arrival, 1);
    return change;
  }
  moveAlong(guest, routes[visit.phase], visit.progress, visit.phase === "exit");
  if (routes.walk && !reduced)
    guest.position.y = 0.04 * Math.abs(Math.sin(visit.progress * 10 * Math.PI));
  return true;
}

export function depotRoutes() {
  const depotPath = (points) =>
    path(points.map(([x, z]) => [x, z + DEPOT_SHIFT]));
  return {
    fuel: {
      arrival: depotPath([
        [4.05, -38],
        [4.05, -24],
        [5.76, -19],
        [8, -17.7],
        [14, -17.7],
      ]),
      exit: depotPath([
        [14, -17.7],
        [22, -17.7],
        [26, -19],
        [26, -24],
        [19, -26],
        [7, -26],
        [5.3, -23],
        [4.05, -18],
        [4.05, -6],
      ]),
    },
    supply: {
      arrival: depotPath([
        [4.05, -38],
        [4.42, -26],
        [6.2, -22],
        [10, -21.4],
        [22, -21.4],
      ]),
      exit: depotPath([
        [22, -21.4],
        [26, -21.4],
        [28, -24],
        [26, -28],
        [7, -28],
        [5.3, -25],
        [4.05, -19],
        [4.05, -5],
      ]),
    },
  };
}
export function moveTruck(truck, routes, order, seconds) {
  const visible = Boolean(order) && seconds >= 0;
  const changed = truck.visible !== visible;
  truck.visible = visible;
  if (!visible) {
    truck.userData.parked = false;
    return changed;
  }
  if (seconds < 4) moveAlong(truck, routes.arrival, seconds / 4);
  else if (seconds < 7) {
    if (truck.userData.parked) return false;
    moveAlong(truck, routes.arrival, 1);
  } else moveAlong(truck, routes.exit, (seconds - 7) / 4, true);
  truck.userData.parked = seconds >= 4 && seconds < 7;
  return true;
}

export function parkingRoutes(lane, slot) {
  const l = LANES[lane],
    x = 23.4 + slot * 2.64;
  return {
    arrival: path([
      [l.stop, l.z],
      [l.stop, 5],
      [l.stop, 6],
      [l.stop + 2, 8],
      [x - 2, 9],
      [x, 12],
      [x, 16],
    ]),
    exit: path(
      slot >= 3
        ? [
            [x, 16],
            [x, 23],
            [x, 44],
          ]
        : [
            [x, 16],
            [x, 20],
            [x, 21.35],
            [x + 0.53, 22.22],
            [x + 1.7, 22.65],
            [31.7, 22.85],
            [33, 24.1],
            [33.3, 27],
            [33.3, 44],
          ],
    ),
  };
}
