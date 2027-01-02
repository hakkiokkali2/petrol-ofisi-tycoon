// Distance-based (m/s) vehicle kinematics, metadata & curvature-aware speed profiles,
// arc-length route sampling, world-position route projection/splicing, and shared VehicleJourney state.

export const VEHICLE_PROFILES = {
  compact: {
    key: "compact",
    highwaySpeed: 14.8,
    yardSpeed: 5.2,
    gateSpeed: 4.1,
    approachSpeed: 2.1,
    turnSpeed: 3.6,
    minTurnSpeed: 2.1,
    accel: 4.6,
    brake: 6.0,
    lateralAccel: 3.6,
    turnRate: 5.5,
    halfLength: 2.25,
    halfWidth: 1.0,
    followGap: 2.2,
    lookAhead: 1.15,
  },
  bike: {
    key: "bike",
    highwaySpeed: 15.4,
    yardSpeed: 5.5,
    gateSpeed: 4.4,
    approachSpeed: 2.3,
    turnSpeed: 4.0,
    minTurnSpeed: 2.3,
    accel: 5.6,
    brake: 6.8,
    lateralAccel: 4.2,
    turnRate: 6.8,
    halfLength: 1.25,
    halfWidth: 0.62,
    followGap: 1.8,
    lookAhead: 0.9,
  },
  utility: {
    key: "utility",
    highwaySpeed: 13.6,
    yardSpeed: 4.8,
    gateSpeed: 3.7,
    approachSpeed: 1.95,
    turnSpeed: 3.3,
    minTurnSpeed: 1.95,
    accel: 3.8,
    brake: 5.2,
    lateralAccel: 3.1,
    turnRate: 4.4,
    halfLength: 2.55,
    halfWidth: 1.05,
    followGap: 2.5,
    lookAhead: 1.35,
  },
  bus: {
    key: "bus",
    highwaySpeed: 11.8,
    yardSpeed: 4.1,
    gateSpeed: 3.1,
    approachSpeed: 1.7,
    turnSpeed: 2.8,
    minTurnSpeed: 1.7,
    accel: 2.6,
    brake: 4.0,
    lateralAccel: 2.4,
    turnRate: 3.3,
    halfLength: 2.85,
    halfWidth: 1.12,
    followGap: 2.9,
    lookAhead: 1.65,
  },
  heavy: {
    key: "heavy",
    highwaySpeed: 10.5,
    yardSpeed: 3.6,
    gateSpeed: 2.7,
    approachSpeed: 1.5,
    turnSpeed: 2.4,
    minTurnSpeed: 1.5,
    accel: 2.0,
    brake: 3.2,
    lateralAccel: 2.0,
    turnRate: 2.6,
    halfLength: 3.65,
    halfWidth: 1.22,
    followGap: 3.2,
    lookAhead: 2.0,
  },
  walk: {
    key: "walk",
    highwaySpeed: 2.0,
    yardSpeed: 1.8,
    gateSpeed: 1.8,
    approachSpeed: 1.5,
    turnSpeed: 1.6,
    minTurnSpeed: 1.3,
    accel: 3.6,
    brake: 4.5,
    lateralAccel: 4.2,
    turnRate: 8.5,
    halfLength: 0.4,
    halfWidth: 0.4,
    followGap: 1.0,
    lookAhead: 0.45,
  },
};

const MODEL_TO_PROFILE = {
  motorcycle: "bike",
  sedan: "compact",
  taxi: "compact",
  beetle: "compact",
  supercar: "compact",
  rally: "compact",
  classic_club: "compact",
  police: "compact",
  influencer: "compact",
  vip: "compact",
  ev: "compact",
  ev_sedan: "compact",
  suv: "utility",
  ev_suv: "utility",
  van: "utility",
  courier: "utility",
  ambulance: "utility",
  limousine: "utility",
  minibus: "utility",
  camper: "utility",
  bus: "bus",
  tir: "heavy",
  truck: "heavy",
  supply_truck: "heavy",
  tanker: "heavy",
  walk: "walk",
};

export function getVehicleProfile(modelOrKey) {
  if (modelOrKey && VEHICLE_PROFILES[modelOrKey]) {
    return VEHICLE_PROFILES[modelOrKey];
  }
  const key = MODEL_TO_PROFILE[modelOrKey] || "compact";
  return VEHICLE_PROFILES[key];
}

export function normalizeAngle(a) {
  let r = a;
  while (r > Math.PI) r -= Math.PI * 2;
  while (r < -Math.PI) r += Math.PI * 2;
  return r;
}

export function lerpAngle(a, b, t) {
  return a + normalizeAngle(b - a) * t;
}

export function dampAngle(current, target, turnRate, dt) {
  if (!Number.isFinite(current)) return target;
  const diff = normalizeAngle(target - current);
  if (Math.abs(diff) < 1e-4) return target;
  const maxStep = Math.max(0.01, turnRate * Math.max(0, dt));
  if (Math.abs(diff) <= maxStep) return target;
  return normalizeAngle(current + Math.sign(diff) * maxStep);
}

const routeCache = new WeakMap();

export function compileRoute(curve) {
  let cached = routeCache.get(curve);
  if (cached) return cached;

  const meta = curve.routeMeta || null;
  const length = Math.max(0.01, curve.getLength());
  const count = Math.max(16, Math.min(480, Math.ceil(length / 0.5) + 1));
  const ds = length / (count - 1);

  const s = new Float32Array(count);
  const x = new Float32Array(count);
  const z = new Float32Array(count);
  const yaw = new Float32Array(count);
  const curvature = new Float32Array(count);
  const zone = new Uint8Array(count); // 0=yard, 1=gate, 2=highway

  for (let i = 0; i < count; i++) {
    const u = i / (count - 1);
    const pt = curve.getPointAt(u);
    s[i] = i * ds;
    x[i] = pt.x;
    z[i] = pt.z;
  }

  let gateIdx = -1;
  let gateS = -1;
  let gateX = 0;
  let gateZ = 0;
  let side = 0;

  const hasHighway = meta
    ? meta.hasHighway !== false && !meta.walk
    : Math.abs(x[0]) < 5.6 || Math.abs(x[count - 1]) < 5.6;

  if (hasHighway) {
    if (meta && Array.isArray(meta.gatePoint)) {
      gateX = meta.gatePoint[0];
      gateZ = meta.gatePoint[1];
      side = meta.side || Math.sign(gateX);
      let bestDist = Infinity;
      for (let i = 0; i < count; i++) {
        const d2 = (x[i] - gateX) ** 2 + (z[i] - gateZ) ** 2;
        if (d2 < bestDist) {
          bestDist = d2;
          gateIdx = i;
        }
      }
      gateS = gateIdx >= 0 ? s[gateIdx] : -1;
    } else {
      let bestCross = Infinity;
      for (let i = 0; i < count; i++) {
        const diff = Math.abs(Math.abs(x[i]) - 7.6);
        if (diff < bestCross) {
          bestCross = diff;
          gateIdx = i;
        }
      }
      if (gateIdx >= 0 && bestCross < 2.6) {
        gateS = s[gateIdx];
        gateX = x[gateIdx];
        gateZ = z[gateIdx];
        side = Math.sign(x[gateIdx]) || Math.sign(x[count - 1] || x[0]);
      } else {
        gateIdx = -1;
      }
    }

    const highwayAtStart =
      meta?.mode === "arrival"
        ? true
        : meta?.mode === "exit"
          ? false
          : Math.abs(x[0]) < Math.abs(x[count - 1]);

    for (let i = 0; i < count; i++) {
      const ax = Math.abs(x[i]);
      if (gateIdx >= 0) {
        const dg = Math.abs(s[i] - gateS);
        const onHighwaySide = highwayAtStart ? i < gateIdx : i > gateIdx;
        if (onHighwaySide && ax < 6.4 && dg > 3.0) {
          zone[i] = 2;
        } else if (dg <= 4.5 || (onHighwaySide && ax <= 9.2)) {
          zone[i] = 1;
        } else {
          zone[i] = 0;
        }
      } else {
        zone[i] = ax < 5.6 ? 2 : ax <= 9.6 ? 1 : 0;
      }
    }
  } else {
    zone.fill(0);
    side = meta?.side || Math.sign(x[count - 1] || x[0]);
  }

  for (let i = 0; i < count; i++) {
    const i0 = Math.max(0, i - 1);
    const i1 = Math.min(count - 1, i + 1);
    const dx = x[i1] - x[i0];
    const dz = z[i1] - z[i0];
    yaw[i] =
      Math.hypot(dx, dz) > 1e-5 ? Math.atan2(dx, dz) : i > 0 ? yaw[i - 1] : 0;
  }

  // Smooth curvature estimate over a ~2-sample window so discrete vertices do not spike.
  for (let i = 1; i < count - 1; i++) {
    const i0 = Math.max(0, i - 2);
    const i1 = Math.min(count - 1, i + 2);
    const span = Math.max(0.1, s[i1] - s[i0]);
    curvature[i] = Math.abs(normalizeAngle(yaw[i1] - yaw[i0])) / span;
  }
  curvature[0] = curvature[1];
  curvature[count - 1] = curvature[count - 2];

  cached = {
    length,
    count,
    ds,
    s,
    x,
    z,
    yaw,
    curvature,
    zone,
    meta,
    hasHighway,
    gateS,
    gateX,
    gateZ,
    side,
    profiles: new Map(),
  };
  routeCache.set(curve, cached);
  return cached;
}

export function compileSpeedProfile(
  curve,
  modelOrKey = "compact",
  mode = "arrival",
  initialSpeed,
) {
  const data = compileRoute(curve);
  const profile = getVehicleProfile(modelOrKey);
  const hasInitial =
    typeof initialSpeed === "number" && Number.isFinite(initialSpeed) && initialSpeed >= 0;
  const qInit = hasInitial ? Math.round(initialSpeed * 10) / 10 : null;
  const cacheKey =
    profile.key + ":" + mode + (qInit !== null ? ":v" + qInit : "");
  const existing = data.profiles.get(cacheKey);
  if (existing) return existing;

  const { count, ds, s, length, curvature, zone, meta } = data;
  const speed = new Float32Array(count);
  const isWalk = profile.key === "walk" || Boolean(meta?.walk);
  const approachDist =
    meta?.approachDist ?? (profile.key === "heavy" ? 6.5 : 5.0);
  const leaveDist = meta?.leaveDist ?? (profile.key === "heavy" ? 5.0 : 4.0);

  // 1. Local speed ceiling from route metadata zones, remaining service distance, and curvature.
  for (let i = 0; i < count; i++) {
    let limit =
      zone[i] === 2
        ? profile.highwaySpeed
        : zone[i] === 1
          ? profile.gateSpeed
          : profile.yardSpeed;

    if (!isWalk) {
      if (mode === "arrival" || mode === "transfer") {
        const distToEnd = length - s[i];
        if (distToEnd < approachDist) {
          const blend = Math.max(
            0,
            Math.min(1, (distToEnd - approachDist * 0.4) / (approachDist * 0.6)),
          );
          const approachLimit =
            profile.approachSpeed +
            (profile.yardSpeed - profile.approachSpeed) * blend;
          if (approachLimit < limit) limit = approachLimit;
        }
      }
      if (!hasInitial && (mode === "exit" || mode === "transfer")) {
        const distFromStart = s[i];
        if (distFromStart < leaveDist) {
          const blend = Math.max(
            0,
            Math.min(1, (distFromStart - leaveDist * 0.35) / (leaveDist * 0.65)),
          );
          const leaveLimit =
            profile.approachSpeed +
            (profile.yardSpeed - profile.approachSpeed) * blend;
          if (leaveLimit < limit) limit = leaveLimit;
        }
      }
    }

    if (!isWalk && zone[i] !== 2) {
      limit *= mode === "transfer" ? 1.15 : mode === "exit" ? 1.35 : 1.25;
    }
    const k = curvature[i];
    if (k > 0.015) {
      const curveLimit = Math.sqrt(profile.lateralAccel / k) * (isWalk ? 1 : 1.1);
      limit = Math.min(limit, Math.max(profile.minTurnSpeed, curveLimit));
    }
    speed[i] = limit;
  }

  // 2. Endpoint boundary speeds (splice routes inherit live initialSpeed instead of forcing 0).
  if (hasInitial) {
    speed[0] = Math.min(speed[0], qInit);
    if (mode === "arrival" || mode === "transfer") {
      speed[count - 1] = 0;
    }
  } else if (mode === "arrival") {
    speed[count - 1] = 0;
  } else if (mode === "exit") {
    speed[0] = 0;
  } else if (mode === "transfer") {
    speed[0] = 0;
    speed[count - 1] = 0;
  }

  // 3. Forward pass: respect finite acceleration.
  for (let i = 1; i < count; i++) {
    const prev = speed[i - 1];
    const maxReachable = Math.sqrt(prev * prev + 2 * profile.accel * ds);
    if (speed[i] > maxReachable) speed[i] = maxReachable;
  }

  // 4. Backward pass: respect finite braking deceleration.
  for (let i = count - 2; i >= 0; i--) {
    const next = speed[i + 1];
    const maxBrakable = Math.sqrt(next * next + 2 * profile.brake * ds);
    if (speed[i] > maxBrakable) speed[i] = maxBrakable;
  }

  // 5. Integrate exact travel time along arc length (constant acceleration per segment).
  const times = new Float32Array(count);
  times[0] = 0;
  for (let i = 1; i < count; i++) {
    const avg = Math.max(0.15, 0.5 * (speed[i - 1] + speed[i]));
    times[i] = times[i - 1] + ds / avg;
  }

  const result = {
    data,
    profile,
    mode,
    speed,
    times,
    totalTime: Math.max(0.25, times[count - 1]),
    length: data.length,
  };
  data.profiles.set(cacheKey, result);
  return result;
}

export function routeDuration(
  curve,
  modelOrKey = "compact",
  mode = "arrival",
  initialSpeed,
) {
  if (!curve) return 5;
  return compileSpeedProfile(curve, modelOrKey, mode, initialSpeed).totalTime;
}

export function sampleRouteAtDistance(data, dist, lookAhead = 1.1, out = {}) {
  const { count, ds, x, z, yaw, length } = data;
  const clamped = Math.max(0, Math.min(length, dist));
  const raw = clamped / ds;
  const i0 = Math.min(count - 2, Math.floor(raw));
  const frac = Math.max(0, Math.min(1, raw - i0));

  const px = x[i0] + (x[i0 + 1] - x[i0]) * frac;
  const pz = z[i0] + (z[i0 + 1] - z[i0]) * frac;

  const half = Math.max(0.25, lookAhead * 0.5);
  const dBack = Math.max(0, clamped - half);
  const dFwd = Math.min(length, clamped + half);
  const bRaw = dBack / ds;
  const b0 = Math.min(count - 2, Math.floor(bRaw));
  const bf = Math.max(0, Math.min(1, bRaw - b0));
  const bx = x[b0] + (x[b0 + 1] - x[b0]) * bf;
  const bz = z[b0] + (z[b0 + 1] - z[b0]) * bf;

  const fRaw = dFwd / ds;
  const f0 = Math.min(count - 2, Math.floor(fRaw));
  const ff = Math.max(0, Math.min(1, fRaw - f0));
  const fx = x[f0] + (x[f0 + 1] - x[f0]) * ff;
  const fz = z[f0] + (z[f0 + 1] - z[f0]) * ff;

  const dx = fx - bx;
  const dz = fz - bz;
  const heading =
    Math.hypot(dx, dz) > 1e-4
      ? Math.atan2(dx, dz)
      : lerpAngle(yaw[i0], yaw[i0 + 1], frac);

  out.x = px;
  out.z = pz;
  out.yaw = heading;
  out.distance = clamped;
  out.u = length > 0 ? clamped / length : 0;
  return out;
}

export function sampleSpeedProfile(
  curve,
  t,
  modelOrKey = "compact",
  mode = "arrival",
  out = {},
  initialSpeed,
) {
  const compiled = compileSpeedProfile(curve, modelOrKey, mode, initialSpeed);
  const { data, times, speed, totalTime, profile } = compiled;
  const clampedT = Math.max(0, Math.min(1, t));
  const targetTime = clampedT * totalTime;

  let lo = 0;
  let hi = times.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (times[mid] <= targetTime) lo = mid;
    else hi = mid;
  }

  const span = Math.max(1e-6, times[hi] - times[lo]);
  const frac = Math.max(0, Math.min(1, (targetTime - times[lo]) / span));
  const v0 = speed[lo];
  const v1 = speed[hi];
  const sumV = v0 + v1;
  const weight =
    sumV > 1e-4 ? (2 * v0 * frac + (v1 - v0) * frac * frac) / sumV : frac;
  const dist = data.s[lo] + (data.s[hi] - data.s[lo]) * weight;

  sampleRouteAtDistance(data, dist, profile.lookAhead, out);
  out.speed = v0 + (v1 - v0) * frac;
  out.zone = data.zone[lo];
  out.totalTime = totalTime;
  out.totalLength = data.length;
  return out;
}

export function routesEquivalent(a, b) {
  if (a === b) return true;
  if (!a || !b) return false;
  const pa = a.points;
  const pb = b.points;
  if (!Array.isArray(pa) || !Array.isArray(pb) || pa.length !== pb.length) {
    return false;
  }
  if (
    Boolean(a.routeMeta?.walk) !== Boolean(b.routeMeta?.walk) ||
    a.routeMeta?.mode !== b.routeMeta?.mode
  ) {
    return false;
  }
  for (let i = 0; i < pa.length; i++) {
    if (
      Math.abs(pa[i].x - pb[i].x) > 1e-3 ||
      Math.abs(pa[i].z - pb[i].z) > 1e-3
    ) {
      return false;
    }
  }
  return true;
}

export function projectOntoRoute(
  curve,
  px,
  pz,
  pyaw,
  modelOrKey = "compact",
  mode = "arrival",
  minIndex = 0,
) {
  const compiled = compileSpeedProfile(curve, modelOrKey, mode);
  const { data, times, totalTime } = compiled;
  const start = Math.max(0, Math.min(data.count - 1, minIndex));
  let bestIdx = start;
  let bestDist2 = Infinity;
  for (let i = start; i < data.count; i++) {
    const dx = data.x[i] - px;
    const dz = data.z[i] - pz;
    const d2 = dx * dx + dz * dz;
    if (d2 < bestDist2) {
      bestDist2 = d2;
      bestIdx = i;
    }
  }
  const time = times[bestIdx];
  const progress = totalTime > 0 ? Math.max(0, Math.min(1, time / totalTime)) : 0;
  const headingAlign = Number.isFinite(pyaw)
    ? Math.cos(normalizeAngle(pyaw - data.yaw[bestIdx]))
    : 1;
  return {
    index: bestIdx,
    distance: data.s[bestIdx],
    time,
    progress,
    totalTime,
    distToCurve: Math.sqrt(bestDist2),
    headingAlign,
    x: data.x[bestIdx],
    z: data.z[bestIdx],
    yaw: data.yaw[bestIdx],
    speed: compiled.speed[bestIdx],
  };
}

let nextJourneySeq = 1;
export function nextJourneyId(prefix = "veh") {
  return prefix + "-" + nextJourneySeq++;
}

const _jSample = {};

export function createJourney({
  id = nextJourneyId(),
  model = "sedan",
  phase = "arrival",
  route = null,
  mode = "arrival",
  layoutRevision = 0,
  fallbackDuration = 5,
  initialSpeed,
} = {}) {
  const hasInit =
    typeof initialSpeed === "number" && Number.isFinite(initialSpeed) && initialSpeed >= 0;
  const duration = route
    ? routeDuration(route, model, mode, hasInit ? initialSpeed : undefined)
    : Math.max(0.25, fallbackDuration);
  const journey = {
    id,
    model,
    phase,
    route,
    mode,
    elapsed: 0,
    duration,
    distance: 0,
    progress: 0,
    profileSpeed: 0,
    actualSpeed: 0,
    trafficFactor: 1,
    layoutRevision,
    x: 0,
    z: 0,
    yaw: 0,
    initialSpeed: hasInit ? initialSpeed : undefined,
  };
  if (route) {
    sampleSpeedProfile(
      route,
      0,
      model,
      mode,
      _jSample,
      journey.initialSpeed,
    );
    journey.distance = _jSample.distance;
    journey.profileSpeed = _jSample.speed;
    journey.actualSpeed = _jSample.speed;
    journey.x = _jSample.x;
    journey.z = _jSample.z;
    journey.yaw = _jSample.yaw;
  }
  return journey;
}

export function syncJourneyRoute(
  journey,
  route,
  layoutRevision = journey.layoutRevision,
  fallbackDuration = journey.duration,
  net = null,
) {
  if (!journey) return journey;
  if (journey.route === route && journey.layoutRevision === layoutRevision) {
    return journey;
  }
  if (!route) {
    const prevProgress = Math.max(0, Math.min(1, journey.progress));
    journey.route = null;
    journey.layoutRevision = layoutRevision;
    journey.initialSpeed = undefined;
    journey.duration = Math.max(0.25, fallbackDuration || 5);
    journey.elapsed = prevProgress * journey.duration;
    journey.progress = prevProgress;
    return journey;
  }

  // 1. If the new route is geometrically identical to the old route (e.g. unrelated edit/paint),
  // preserve exact elapsed time, distance, speed, and pose with zero discontinuity.
  if (routesEquivalent(journey.route, route)) {
    journey.route = route;
    journey.layoutRevision = layoutRevision;
    return journey;
  }

  // 2. If the vehicle hasn't entered the road yet (still off-camera at elapsed <= 0),
  // simply attach the new route cleanly at start.
  if (!journey.route || (journey.elapsed <= 1e-4 && journey.mode === "arrival")) {
    journey.route = route;
    journey.layoutRevision = layoutRevision;
    journey.initialSpeed = undefined;
    journey.duration = routeDuration(route, journey.model, journey.mode);
    journey.elapsed = 0;
    journey.progress = 0;
    sampleSpeedProfile(route, 0, journey.model, journey.mode, _jSample);
    journey.distance = _jSample.distance;
    journey.profileSpeed = _jSample.speed;
    journey.actualSpeed = _jSample.speed * journey.trafficFactor;
    journey.x = _jSample.x;
    journey.z = _jSample.z;
    journey.yaw = _jSample.yaw;
    return journey;
  }

  // Snapshot live world state before transition.
  const curX = journey.x;
  const curZ = journey.z;
  const curYaw = journey.yaw;
  const curSpeed = Math.max(0, Number.isFinite(journey.actualSpeed) ? journey.actualSpeed : 0);
  const compiledNew = compileRoute(route);
  const isWalk = journey.model === "walk" || Boolean(compiledNew.meta?.walk);
  const oldSide = Math.abs(curX) >= 4.5 ? Math.sign(curX) : (compileRoute(journey.route).side || compiledNew.side);
  const newSide = compiledNew.side || oldSide;

  if (isWalk) {
    const proj = projectOntoRoute(route, curX, curZ, curYaw, journey.model, journey.mode);
    journey.route = route;
    journey.layoutRevision = layoutRevision;
    journey.initialSpeed = undefined;
    journey.duration = proj.totalTime;
    journey.elapsed = proj.time;
    journey.progress = proj.progress;
    sampleSpeedProfile(route, journey.progress, journey.model, journey.mode, _jSample);
    journey.distance = _jSample.distance;
    journey.profileSpeed = _jSample.speed;
    journey.actualSpeed = _jSample.speed * journey.trafficFactor;
    journey.x = _jSample.x;
    journey.z = _jSample.z;
    journey.yaw = _jSample.yaw;
    return journey;
  }

  // 3. Cross-highway protection: never cut horizontally across the center highway!
  const crossedHighway =
    oldSide !== 0 && newSide !== 0 && oldSide !== newSide && Math.abs(curX) >= 5.2;

  if (crossedHighway) {
    if (journey.mode === "exit" && net?.spliceExit) {
      // Exiting vehicles keep leaving on their current side instead of crossing or turning back.
      const exitSplice = net.spliceExit(curX, curZ, curYaw, oldSide, journey.model);
      if (exitSplice) {
        return applySplice(journey, exitSplice, layoutRevision, curSpeed);
      }
    }
    // Arrival or cross-side transfer: safe off-camera / clean-side re-entry on new route.
    journey.route = route;
    journey.layoutRevision = layoutRevision;
    journey.initialSpeed = undefined;
    journey.duration = routeDuration(route, journey.model, journey.mode);
    journey.elapsed = 0;
    journey.progress = 0;
    sampleSpeedProfile(route, 0, journey.model, journey.mode, _jSample);
    journey.distance = _jSample.distance;
    journey.profileSpeed = _jSample.speed;
    journey.actualSpeed = _jSample.speed * journey.trafficFactor;
    journey.x = _jSample.x;
    journey.z = _jSample.z;
    journey.yaw = _jSample.yaw;
    return journey;
  }

  // 4. Same-side transition: try direct projection if already on/near the new route and clear.
  const clearHere = !net?.isClear || net.isClear(curX, curZ);
  const proj = projectOntoRoute(route, curX, curZ, curYaw, journey.model, journey.mode);
  const closeEnough = proj.distToCurve <= 2.4 && proj.headingAlign > 0.35;
  // For exit mode, never pull an exiting vehicle backward toward a relocated building.
  const exitSafe =
    journey.mode !== "exit" ||
    proj.progress >= Math.max(0.05, journey.progress - 0.15) ||
    proj.distToCurve <= 1.2;

  if (clearHere && closeEnough && exitSafe &&
      (!net?.clearLink || net.clearLink(curX,curZ,curYaw,proj,journey.model))) {
    journey.route = route;
    journey.layoutRevision = layoutRevision;
    journey.initialSpeed = undefined;
    journey.duration = proj.totalTime;
    journey.elapsed = proj.time;
    journey.progress = proj.progress;
    sampleSpeedProfile(route, journey.progress, journey.model, journey.mode, _jSample);
    journey.distance = _jSample.distance;
    journey.profileSpeed = _jSample.speed;
    journey.actualSpeed = _jSample.speed * journey.trafficFactor;
    journey.x = _jSample.x;
    journey.z = _jSample.z;
    journey.yaw = _jSample.yaw;
    return journey;
  }

  // 5. Same-side BFS splice from live world position (x, z) inheriting live actualSpeed.
  if (net) {
    let splice = null;
    if (journey.mode === "exit" && net.spliceExit) {
      splice = net.spliceExit(curX, curZ, curYaw, oldSide || newSide, journey.model);
    } else if (net.spliceArrival) {
      // If vehicle is still on the highway approaching the entry gate, project onto new highway entry.
      if (Math.abs(curX) < 6.4 && compiledNew.hasHighway) {
        const hwProj = projectOntoRoute(route, curX, curZ, curYaw, journey.model, journey.mode);
        if (hwProj.distToCurve <= 4.5 && hwProj.headingAlign > 0.2 &&
            (!net.clearLink || net.clearLink(curX,curZ,curYaw,hwProj,journey.model))) {
          journey.route = route;
          journey.layoutRevision = layoutRevision;
          journey.initialSpeed = undefined;
          journey.duration = hwProj.totalTime;
          journey.elapsed = hwProj.time;
          journey.progress = hwProj.progress;
          sampleSpeedProfile(route, journey.progress, journey.model, journey.mode, _jSample);
          journey.distance = _jSample.distance;
          journey.profileSpeed = _jSample.speed;
          journey.actualSpeed = _jSample.speed * journey.trafficFactor;
          journey.x = _jSample.x;
          journey.z = _jSample.z;
          journey.yaw = _jSample.yaw;
          return journey;
        }
      }
      splice = net.spliceArrival(curX, curZ, curYaw, route, newSide, journey.mode, journey.model);
    }
    if (splice) {
      return applySplice(journey, splice, layoutRevision, curSpeed);
    }
  }

  // 6. Controlled safe fallback: nearest unobstructed sample on new route (never NaN, never inside building).
  let fallbackIdx = proj.index;
  if (net?.isClear && !net.isClear(compiledNew.x[fallbackIdx], compiledNew.z[fallbackIdx])) {
    for (let offset = 1; offset < compiledNew.count; offset++) {
      const hi = Math.min(compiledNew.count - 1, fallbackIdx + offset);
      if (net.isClear(compiledNew.x[hi], compiledNew.z[hi])) {
        fallbackIdx = hi;
        break;
      }
      const lo = Math.max(0, fallbackIdx - offset);
      if (net.isClear(compiledNew.x[lo], compiledNew.z[lo])) {
        fallbackIdx = lo;
        break;
      }
    }
  }
  const compiledProf = compileSpeedProfile(route, journey.model, journey.mode);
  const tSafe = compiledProf.times[fallbackIdx];
  journey.route = route;
  journey.layoutRevision = layoutRevision;
  journey.initialSpeed = undefined;
  journey.duration = compiledProf.totalTime;
  journey.elapsed = tSafe;
  journey.progress = compiledProf.totalTime > 0 ? tSafe / compiledProf.totalTime : 0;
  sampleSpeedProfile(route, journey.progress, journey.model, journey.mode, _jSample);
  journey.distance = _jSample.distance;
  journey.profileSpeed = _jSample.speed;
  journey.actualSpeed = _jSample.speed * journey.trafficFactor;
  journey.x = _jSample.x;
  journey.z = _jSample.z;
  journey.yaw = _jSample.yaw;
  return journey;
}

function applySplice(journey, spliceCurve, layoutRevision, initialSpeed) {
  const initV = Math.max(0, Number.isFinite(initialSpeed) ? initialSpeed : 0);
  journey.route = spliceCurve;
  journey.layoutRevision = layoutRevision;
  journey.initialSpeed = initV;
  journey.duration = routeDuration(spliceCurve, journey.model, journey.mode, initV);
  journey.elapsed = 0;
  journey.progress = 0;
  sampleSpeedProfile(
    spliceCurve,
    0,
    journey.model,
    journey.mode,
    _jSample,
    initV,
  );
  journey.distance = _jSample.distance;
  journey.profileSpeed = _jSample.speed;
  journey.actualSpeed = _jSample.speed * journey.trafficFactor;
  journey.x = _jSample.x;
  journey.z = _jSample.z;
  journey.yaw = _jSample.yaw;
  return journey;
}

export function stepJourney(journey, dt, trafficFactor = 1) {
  const tf = Math.max(
    0,
    Math.min(1, Number.isFinite(trafficFactor) ? trafficFactor : 1),
  );
  const stepDt = Math.max(0, Number.isFinite(dt) ? dt : 0);
  journey.trafficFactor = tf;
  const dur = Math.max(0.25, journey.duration);
  journey.elapsed = Math.min(dur, journey.elapsed + stepDt * tf);
  journey.progress = Math.max(0, Math.min(1, journey.elapsed / dur));
  if (journey.route) {
    sampleSpeedProfile(
      journey.route,
      journey.progress,
      journey.model,
      journey.mode,
      _jSample,
      journey.initialSpeed,
    );
    journey.distance = _jSample.distance;
    journey.profileSpeed = _jSample.speed;
    journey.actualSpeed = _jSample.speed * tf;
    journey.x = _jSample.x;
    journey.z = _jSample.z;
    journey.yaw = _jSample.yaw;
  } else {
    journey.profileSpeed = 0;
    journey.actualSpeed = 0;
  }
  return journey.elapsed >= dur - 1e-9;
}
