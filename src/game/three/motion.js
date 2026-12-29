// Distance-based (m/s) vehicle kinematics, curvature-aware speed profiles,
// and arc-length route sampling for smooth, realistic station traffic.

export const VEHICLE_PROFILES = {
  compact: {
    key: "compact",
    highwaySpeed: 15.5,
    yardSpeed: 7.0,
    turnSpeed: 4.3,
    minTurnSpeed: 2.6,
    accel: 5.4,
    brake: 6.8,
    lateralAccel: 4.2,
    turnRate: 5.8,
    halfLength: 2.25,
    halfWidth: 1.0,
    followGap: 2.8,
    lookAhead: 1.15,
  },
  bike: {
    key: "bike",
    highwaySpeed: 16.5,
    yardSpeed: 7.6,
    turnSpeed: 4.9,
    minTurnSpeed: 3.0,
    accel: 6.5,
    brake: 7.8,
    lateralAccel: 5.2,
    turnRate: 7.2,
    halfLength: 1.25,
    halfWidth: 0.62,
    followGap: 2.2,
    lookAhead: 0.9,
  },
  utility: {
    key: "utility",
    highwaySpeed: 14.0,
    yardSpeed: 6.2,
    turnSpeed: 3.8,
    minTurnSpeed: 2.3,
    accel: 4.4,
    brake: 5.8,
    lateralAccel: 3.5,
    turnRate: 4.6,
    halfLength: 2.55,
    halfWidth: 1.05,
    followGap: 3.2,
    lookAhead: 1.35,
  },
  bus: {
    key: "bus",
    highwaySpeed: 12.6,
    yardSpeed: 5.3,
    turnSpeed: 3.2,
    minTurnSpeed: 2.0,
    accel: 3.2,
    brake: 4.6,
    lateralAccel: 2.8,
    turnRate: 3.5,
    halfLength: 2.85,
    halfWidth: 1.12,
    followGap: 3.8,
    lookAhead: 1.65,
  },
  heavy: {
    key: "heavy",
    highwaySpeed: 11.4,
    yardSpeed: 4.5,
    turnSpeed: 2.7,
    minTurnSpeed: 1.75,
    accel: 2.3,
    brake: 3.6,
    lateralAccel: 2.2,
    turnRate: 2.7,
    halfLength: 3.65,
    halfWidth: 1.22,
    followGap: 4.6,
    lookAhead: 2.0,
  },
  walk: {
    key: "walk",
    highwaySpeed: 2.1,
    yardSpeed: 1.9,
    turnSpeed: 1.7,
    minTurnSpeed: 1.4,
    accel: 3.8,
    brake: 4.8,
    lateralAccel: 4.5,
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

  const length = Math.max(0.01, curve.getLength());
  const count = Math.max(12, Math.min(260, Math.ceil(length / 0.65) + 1));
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
    const ax = Math.abs(pt.x);
    zone[i] = ax < 5.6 ? 2 : ax <= 9.6 ? 1 : 0;
  }

  for (let i = 0; i < count; i++) {
    const i0 = Math.max(0, i - 1);
    const i1 = Math.min(count - 1, i + 1);
    const dx = x[i1] - x[i0];
    const dz = z[i1] - z[i0];
    yaw[i] = Math.hypot(dx, dz) > 1e-5 ? Math.atan2(dx, dz) : i > 0 ? yaw[i - 1] : 0;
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
    profiles: new Map(),
  };
  routeCache.set(curve, cached);
  return cached;
}

export function compileSpeedProfile(curve, modelOrKey = "compact", mode = "arrival") {
  const data = compileRoute(curve);
  const profile = getVehicleProfile(modelOrKey);
  const cacheKey = profile.key + ":" + mode;
  const existing = data.profiles.get(cacheKey);
  if (existing) return existing;

  const { count, ds, curvature, zone } = data;
  const speed = new Float32Array(count);

  // 1. Local speed ceiling from road zone + curve radius.
  for (let i = 0; i < count; i++) {
    let limit =
      zone[i] === 2
        ? profile.highwaySpeed
        : zone[i] === 1
          ? Math.min(profile.yardSpeed, profile.turnSpeed * 1.32)
          : profile.yardSpeed;
    const k = curvature[i];
    if (k > 0.015) {
      const curveLimit = Math.sqrt(profile.lateralAccel / k);
      limit = Math.min(limit, Math.max(profile.minTurnSpeed, curveLimit));
    }
    speed[i] = limit;
  }

  // 2. Endpoint boundary speeds.
  if (mode === "arrival") {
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

  // 5. Integrate exact travel time along arc length.
  const times = new Float32Array(count);
  times[0] = 0;
  for (let i = 1; i < count; i++) {
    const avg = Math.max(0.45, 0.5 * (speed[i - 1] + speed[i]));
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

export function routeDuration(curve, modelOrKey = "compact", mode = "arrival") {
  if (!curve) return 5;
  return compileSpeedProfile(curve, modelOrKey, mode).totalTime;
}

export function sampleRouteAtDistance(data, dist, lookAhead = 1.1, out = {}) {
  const { count, ds, x, z, yaw, length } = data;
  const clamped = Math.max(0, Math.min(length, dist));
  const raw = clamped / ds;
  const i0 = Math.min(count - 2, Math.floor(raw));
  const frac = Math.max(0, Math.min(1, raw - i0));

  const px = x[i0] + (x[i0 + 1] - x[i0]) * frac;
  const pz = z[i0] + (z[i0 + 1] - z[i0]) * frac;

  // Constant-world-distance chord look-ahead prevents corner drift and length scaling bugs.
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
    Math.hypot(dx, dz) > 1e-4 ? Math.atan2(dx, dz) : lerpAngle(yaw[i0], yaw[i0 + 1], frac);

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
) {
  const compiled = compileSpeedProfile(curve, modelOrKey, mode);
  const { data, times, speed, totalTime, profile } = compiled;
  const clampedT = Math.max(0, Math.min(1, t));
  const targetTime = clampedT * totalTime;

  // Binary search in monotonic times array
  let lo = 0;
  let hi = times.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (times[mid] <= targetTime) lo = mid;
    else hi = mid;
  }

  const span = Math.max(1e-6, times[hi] - times[lo]);
  const frac = Math.max(0, Math.min(1, (targetTime - times[lo]) / span));
  const dist = data.s[lo] + (data.s[hi] - data.s[lo]) * frac;

  sampleRouteAtDistance(data, dist, profile.lookAhead, out);
  out.speed = speed[lo] + (speed[hi] - speed[lo]) * frac;
  out.totalTime = totalTime;
  out.totalLength = data.length;
  return out;
}
