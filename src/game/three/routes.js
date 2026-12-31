import { DEPOT_SHIFT, SERVICE_ROAD, frontage } from "./sites";
import {
  dampAngle,
  getVehicleProfile,
  sampleSpeedProfile,
} from "./motion.js";
import * as T from "three";
import { LANES, SHOPS } from "./sites";
function path(points, routeMeta) {
  const curve = new T.CatmullRomCurve3(
    points.map(([x, z]) => new T.Vector3(x, 0, z)),
  );
  if (routeMeta) curve.routeMeta = routeMeta;
  return curve;
}

export function createRoutes() {
  return LANES.map(({ direction: d, stop, z }, idx) => {
    const x = Math.abs(stop);
    const local = (points, meta) =>
      path(
        points.map(([u, v]) => [d * u, z + d * v]),
        meta,
      );
    const heavyApproach = idx === 12;
    const common = {
      kind: "lane",
      walk: false,
      hasHighway: true,
      servicePoint: [stop, z],
      side: d,
      approachDist: heavyApproach ? 6.5 : 5.0,
      leaveDist: heavyApproach ? 5.2 : 4.0,
    };
    if (z === 19 && d === -1)
      return {
        arrival: local(
          [
            [4.05, -27],
            [4.05, -14],
            [5.28, -9],
            [8, -6],
            [x, -4],
            [x, 0],
          ],
          { ...common, mode: "arrival" },
        ),
        exit: local(
          [
            [x, 0],
            [x, 4],
            [7, 7],
            [5.42, 9],
            [4.05, 14],
            [4.05, 29],
          ],
          { ...common, mode: "exit" },
        ),
      };
    return {
      arrival: local(
        [
          [4.05, -28],
          [4.05, -10],
          [4.58, -8.5],
          [5.8, -7.1],
          [x - 1.65, -6.45],
          [x, -4.9],
          [x, -3.5],
          [x, 0],
        ],
        { ...common, mode: "arrival" },
      ),
      exit: local(
        [
          [x, 0],
          [x, 3.6],
          [x, 5],
          [x - 1.6, 6.7],
          [5.8, 6.7],
          [4.58, 8],
          [4.05, 11],
          [4.05, 28],
        ],
        { ...common, mode: "exit" },
      ),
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
        arrival: path(points, {
          kind: "shop",
          mode: "arrival",
          walk: true,
          hasHighway: false,
          gatePoint: null,
          servicePoint: points[points.length - 1],
          side: 1,
        }),
        exit: path(points.slice().reverse(), {
          kind: "shop",
          mode: "exit",
          walk: true,
          hasHighway: false,
          gatePoint: null,
          servicePoint: points[points.length - 1],
          side: 1,
        }),
        walk: true,
      };
    } else {
      result[id] = {
        arrival: path(
          [
            [-4.05, -5],
            [-4.05, -7.7],
            [-4.87, -10],
            [-6, SERVICE_ROAD.entry],
            [x + 3, SERVICE_ROAD.entry],
            [x, SERVICE_ROAD.entry - 3],
            [x, z],
          ],
          {
            kind: "shop",
            mode: "arrival",
            walk: false,
            hasHighway: true,
            servicePoint: [x, z],
            side: -1,
          },
        ),
        exit: path(
          [
            [x, z],
            [x, SERVICE_ROAD.exit + 3],
            [x + 3, SERVICE_ROAD.exit],
            [-6, SERVICE_ROAD.exit],
            [-4.05, SERVICE_ROAD.exit - 3],
            [-4.05, -36],
          ],
          {
            kind: "shop",
            mode: "exit",
            walk: false,
            hasHighway: true,
            servicePoint: [x, z],
            side: -1,
          },
        ),
      };
    }
  }
  return result;
}

const _sample = {};

export function moveAlong(obj, route, t, departing = false, options) {
  const journey = options?.journey;
  const mode = journey?.mode ?? options?.mode ?? (departing ? "exit" : "arrival");
  const model = journey?.model ?? options?.model ?? "compact";
  const activeRoute = journey?.route ?? route;
  const progress = journey ? journey.progress : t;
  sampleSpeedProfile(
    activeRoute,
    progress,
    model,
    mode,
    _sample,
    journey?.initialSpeed,
  );
  // Back out of the stall before steering into the departure aisle.
  const reverse = activeRoute?.routeMeta?.reverseDistance;
  if (reverse && _sample.distance < reverse) _sample.yaw += Math.PI;
  obj.position.set(_sample.x, 0, _sample.z);

  const dt = options?.dt;
  const smooth = options?.smooth !== false;
  if (
    smooth &&
    dt > 0 &&
    obj.userData &&
    obj.userData._route === activeRoute &&
    Number.isFinite(obj.userData._yaw)
  ) {
    const profile = getVehicleProfile(model);
    obj.rotation.y = dampAngle(
      obj.userData._yaw,
      _sample.yaw,
      profile.turnRate * 1.4,
      dt,
    );
  } else {
    obj.rotation.y = _sample.yaw;
  }

  if (obj.userData) {
    obj.userData._route = activeRoute;
    obj.userData._yaw = obj.rotation.y;
    obj.userData._speed = journey ? journey.actualSpeed : _sample.speed;
  }
  return _sample;
}

export function updateGuest(guest, visit, routes, reduced, dt = 0, options) {
  const visible = visit.phase !== "idle";
  const change =
    guest.visible !== visible || guest.userData.phase !== visit.phase;
  guest.visible = visible;
  guest.userData.phase = visit.phase;
  if (!visible) {
    guest.userData._route = null;
    return change;
  }
  const model = routes.walk
    ? "walk"
    : visit.look?.base ||
      visit.vehicleModel ||
      (visit.id === "evCharger"
        ? visit.model
        : visit.id === "carWash"
          ? "suv"
          : "sedan");
  if (visit.phase === "service") {
    const rev = visit.layoutRevision ?? 0;
    const visualPose = options?.visualPose;
    if (
      change ||
      guest.userData._route !== routes.arrival ||
      guest.userData._rev !== rev ||
      visualPose
    ) {
      if (visualPose) {
        guest.position.set(visualPose.x, visualPose.y ?? 0, visualPose.z);
        guest.rotation.y = visualPose.yaw;
        guest.userData._route = routes.arrival;
        guest.userData._rev = rev;
        guest.userData._yaw = visualPose.yaw;
      } else {
        moveAlong(guest, routes.arrival, 1, false, { model, smooth: false });
        guest.userData._rev = rev;
      }
      return true;
    }
    return false;
  }
  moveAlong(guest, routes[visit.phase], visit.progress, visit.phase === "exit", {
    model,
    dt,
    journey: visit.journey,
  });
  if (routes.walk && !reduced)
    guest.position.y = 0.04 * Math.abs(Math.sin(visit.progress * 10 * Math.PI));
  return true;
}

export function depotRoutes() {
  const depotPath = (points, meta) =>
    path(
      points.map(([x, z]) => [x, z + DEPOT_SHIFT]),
      meta,
    );
  return {
    fuel: {
      arrival: depotPath(
        [
          [4.05, -38],
          [4.05, -24],
          [5.76, -19],
          [8, -17.7],
          [14, -17.7],
        ],
        {
          kind: "depot",
          mode: "arrival",
          walk: false,
          hasHighway: true,
          side: 1,
          approachDist: 6.5,
          leaveDist: 5.2,
        },
      ),
      exit: depotPath(
        [
          [14, -17.7],
          [22, -17.7],
          [26, -19],
          [26, -24],
          [19, -26],
          [7, -26],
          [5.3, -23],
          [4.05, -18],
          [4.05, -6],
        ],
        {
          kind: "depot",
          mode: "exit",
          walk: false,
          hasHighway: true,
          side: 1,
          approachDist: 6.5,
          leaveDist: 5.2,
        },
      ),
    },
    supply: {
      arrival: depotPath(
        [
          [4.05, -38],
          [4.42, -26],
          [6.2, -22],
          [10, -21.4],
          [22, -21.4],
        ],
        {
          kind: "depot",
          mode: "arrival",
          walk: false,
          hasHighway: true,
          side: 1,
          approachDist: 6.5,
          leaveDist: 5.2,
        },
      ),
      exit: depotPath(
        [
          [22, -21.4],
          [26, -21.4],
          [28, -24],
          [26, -28],
          [7, -28],
          [5.3, -25],
          [4.05, -19],
          [4.05, -5],
        ],
        {
          kind: "depot",
          mode: "exit",
          walk: false,
          hasHighway: true,
          side: 1,
          approachDist: 6.5,
          leaveDist: 5.2,
        },
      ),
    },
  };
}
export function moveTruck(
  truck,
  routes,
  order,
  seconds,
  arrivalSec = 4,
  unloadSec = 3,
  exitSec = 4,
  dt = 0,
  model = "heavy",
  journey = null,
  visualPose = null,
) {
  const visible = Boolean(order) && seconds >= 0;
  const changed = truck.visible !== visible;
  truck.visible = visible;
  if (!visible) {
    truck.userData.parked = false;
    truck.userData._route = null;
    return changed;
  }
  const unloadEnd = arrivalSec + unloadSec;
  if (seconds < arrivalSec) {
    const activeRoute = journey?.phase === "arrival" && journey.route ? journey.route : routes.arrival;
    moveAlong(
      truck,
      activeRoute,
      Math.max(0, Math.min(1, seconds / Math.max(0.25, arrivalSec))),
      false,
      {
        model,
        dt,
        journey: journey?.phase === "arrival" ? journey : undefined,
      },
    );
  } else if (seconds < unloadEnd) {
    if (visualPose) {
      truck.position.set(visualPose.x, visualPose.y ?? 0, visualPose.z);
      truck.rotation.y = visualPose.yaw;
      truck.userData._yaw = visualPose.yaw;
      truck.userData._route = routes.arrival;
      truck.userData.parked = true;
      truck.userData._fromVisualPose = true;
      return true;
    }
    if (
      truck.userData.parked &&
      truck.userData._route === routes.arrival &&
      !truck.userData._fromVisualPose
    ) {
      return false;
    }
    truck.userData._fromVisualPose = false;
    moveAlong(truck, routes.arrival, 1, false, { model, smooth: false });
    truck.position.y = 0;
  } else {
    truck.userData._fromVisualPose = false;
    const activeRoute = journey?.phase === "exit" && journey.route ? journey.route : routes.exit;
    moveAlong(
      truck,
      activeRoute,
      Math.max(0, Math.min(1, (seconds - unloadEnd) / Math.max(0.25, exitSec))),
      true,
      {
        model,
        dt,
        journey: journey?.phase === "exit" ? journey : undefined,
      },
    );
  }
  truck.userData.parked = seconds >= arrivalSec && seconds < unloadEnd;
  return true;
}

export function parkingRoutes(lane, slot) {
  const l = LANES[lane],
    x = 23.4 + slot * 2.64;
  return {
    arrival: path(
      [
        [l.stop, l.z],
        [l.stop, 5],
        [l.stop, 6],
        [l.stop + 2, 8],
        [x - 2, 9],
        [x, 12],
        [x, 16],
      ],
      {
        kind: "parking",
        mode: "transfer",
        walk: false,
        hasHighway: false,
        gatePoint: null,
        servicePoint: [x, 16],
        side: 1,
      },
    ),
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
      {
        kind: "parking",
        mode: "exit",
        walk: false,
        hasHighway: true,
        servicePoint: [x, 16],
        side: 1,
      },
    ),
  };
}
