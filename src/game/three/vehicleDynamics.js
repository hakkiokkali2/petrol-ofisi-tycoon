import {
  compileRoute,
  getVehicleProfile,
  normalizeAngle,
  sampleRouteAtDistance,
} from "./motion.js";
import { contact } from "./clearance.js";

// ============================================================================
// Paket 9A — Unified Vehicle Dynamics, Steering, Suspension, Smart Lights & Dirt
// - Strictly visual layer driven by authoritative VehicleJourney & world motion.
// - Zero per-frame allocations (all state mutates in-place on per-vehicle pose).
// - Zero Math.random() calls (deterministic FNV-1a dirt from immutable vehicle ID).
// - Zero changes to economy, routes, timings, or traffic clearance.
// ============================================================================

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

// Per-family physical & visual tuning parameters (radians & metres).
const FAMILY_SPECS = Object.freeze({
  bike: {
    wheelRadius: 0.3,
    wheelWidth: 0.2,
    wheelInset: 0,
    maxSteerRad: 0.48, // ~27.5 deg
    maxPitchRad: 0.024, // ~1.4 deg
    maxRollRad: 0.03, // ~1.72 deg
    maxHeave: 0.012,
    suspRate: 11.5,
    steerRate: 10.5,
    dirtMin: 0.04,
    dirtMax: 0.36,
    hasFuelCap: false,
    hasDoor: false,
    multiRearAxle: false,
  },
  sport: {
    wheelRadius: 0.34,
    wheelWidth: 0.28,
    wheelInset: 0.88,
    maxSteerRad: 0.48, // ~27.5 deg
    maxPitchRad: 0.022, // ~1.25 deg
    maxRollRad: 0.026, // ~1.5 deg
    maxHeave: 0.01,
    suspRate: 12.0,
    steerRate: 10.5,
    dirtMin: 0.02,
    dirtMax: 0.26,
    hasFuelCap: true,
    hasDoor: true,
    multiRearAxle: false,
  },
  saloon: {
    wheelRadius: 0.35,
    wheelWidth: 0.28,
    wheelInset: 0.88,
    maxSteerRad: 0.5, // ~28.6 deg
    maxPitchRad: 0.026, // ~1.5 deg
    maxRollRad: 0.03, // ~1.72 deg
    maxHeave: 0.013,
    suspRate: 10.5,
    steerRate: 9.8,
    dirtMin: 0.04,
    dirtMax: 0.42,
    hasFuelCap: true,
    hasDoor: true,
    multiRearAxle: false,
  },
  taxi: {
    wheelRadius: 0.35,
    wheelWidth: 0.28,
    wheelInset: 0.88,
    maxSteerRad: 0.5,
    maxPitchRad: 0.026,
    maxRollRad: 0.03,
    maxHeave: 0.013,
    suspRate: 10.2,
    steerRate: 9.8,
    dirtMin: 0.08,
    dirtMax: 0.46,
    hasFuelCap: true,
    hasDoor: true,
    multiRearAxle: false,
  },
  police: {
    wheelRadius: 0.35,
    wheelWidth: 0.28,
    wheelInset: 0.88,
    maxSteerRad: 0.5,
    maxPitchRad: 0.024,
    maxRollRad: 0.028,
    maxHeave: 0.012,
    suspRate: 11.2,
    steerRate: 10.2,
    dirtMin: 0.03,
    dirtMax: 0.28,
    hasFuelCap: true,
    hasDoor: true,
    multiRearAxle: false,
  },
  round: {
    wheelRadius: 0.34,
    wheelWidth: 0.27,
    wheelInset: 0.87,
    maxSteerRad: 0.5,
    maxPitchRad: 0.026,
    maxRollRad: 0.03,
    maxHeave: 0.013,
    suspRate: 10.0,
    steerRate: 9.8,
    dirtMin: 0.04,
    dirtMax: 0.38,
    hasFuelCap: true,
    hasDoor: true,
    multiRearAxle: false,
  },
  wagon: {
    wheelRadius: 0.38,
    wheelWidth: 0.3,
    wheelInset: 0.89,
    maxSteerRad: 0.45, // ~25.8 deg
    maxPitchRad: 0.033, // ~1.9 deg
    maxRollRad: 0.035, // ~2.0 deg
    maxHeave: 0.016,
    suspRate: 9.0,
    steerRate: 9.2,
    dirtMin: 0.14,
    dirtMax: 0.7,
    hasFuelCap: true,
    hasDoor: true,
    multiRearAxle: false,
  },
  van: {
    wheelRadius: 0.38,
    wheelWidth: 0.3,
    wheelInset: 0.89,
    maxSteerRad: 0.43, // ~24.6 deg
    maxPitchRad: 0.029, // ~1.65 deg
    maxRollRad: 0.032, // ~1.85 deg
    maxHeave: 0.015,
    suspRate: 8.5,
    steerRate: 8.8,
    dirtMin: 0.18,
    dirtMax: 0.68,
    hasFuelCap: true,
    hasDoor: true,
    multiRearAxle: false,
  },
  camper: {
    wheelRadius: 0.39,
    wheelWidth: 0.3,
    wheelInset: 0.89,
    maxSteerRad: 0.42, // ~24 deg
    maxPitchRad: 0.031,
    maxRollRad: 0.034,
    maxHeave: 0.016,
    suspRate: 7.8,
    steerRate: 8.4,
    dirtMin: 0.22,
    dirtMax: 0.74,
    hasFuelCap: true,
    hasDoor: true,
    multiRearAxle: false,
  },
  medical: {
    wheelRadius: 0.38,
    wheelWidth: 0.3,
    wheelInset: 0.89,
    maxSteerRad: 0.43,
    maxPitchRad: 0.028,
    maxRollRad: 0.031,
    maxHeave: 0.014,
    suspRate: 8.8,
    steerRate: 8.8,
    dirtMin: 0.04,
    dirtMax: 0.28,
    hasFuelCap: true,
    hasDoor: true,
    multiRearAxle: false,
  },
  bus: {
    wheelRadius: 0.43,
    wheelWidth: 0.32,
    wheelInset: 0.9,
    maxSteerRad: 0.38, // ~21.8 deg
    maxPitchRad: 0.023, // ~1.3 deg
    maxRollRad: 0.027, // ~1.55 deg
    maxHeave: 0.013,
    suspRate: 6.5,
    steerRate: 7.5,
    dirtMin: 0.2,
    dirtMax: 0.72,
    hasFuelCap: true,
    hasDoor: false,
    multiRearAxle: false,
  },
  cargo: {
    wheelRadius: 0.45,
    wheelWidth: 0.34,
    wheelInset: 0.91,
    maxSteerRad: 0.36, // ~20.6 deg
    maxPitchRad: 0.021, // ~1.2 deg
    maxRollRad: 0.024, // ~1.4 deg
    maxHeave: 0.012,
    suspRate: 5.5,
    steerRate: 7.0,
    dirtMin: 0.28,
    dirtMax: 0.84,
    hasFuelCap: true,
    hasDoor: false,
    multiRearAxle: true,
  },
});

const MODEL_FAMILY_MAP = {
  sedan: "saloon",
  suv: "wagon",
  taxi: "taxi",
  van: "van",
  camper: "camper",
  beetle: "round",
  supercar: "sport",
  rally: "sport",
  limousine: "saloon",
  tir: "cargo",
  ev_sedan: "sport",
  ev_suv: "wagon",
  supply_truck: "cargo",
  tanker: "cargo",
  motorcycle: "bike",
  classic_club: "round",
  bus: "bus",
  minibus: "bus",
  police: "police",
  ambulance: "medical",
  courier: "van",
  influencer: "sport",
  vip: "sport",
  ev: "sport",
  truck: "cargo",
};

const EV_MODELS = new Set(["ev", "ev_sedan", "ev_suv"]);
const HEAVY_FAMILIES = new Set(["cargo", "camper", "bus"]);
const PREMIUM_CLEAN_MODELS = new Set([
  "vip",
  "supercar",
  "limousine",
  "influencer",
  "classic_club",
]);

// Precomputed frozen spec table per model ID: zero object allocations in hot render/step loops.
for (const familyKey of Object.keys(FAMILY_SPECS)) {
  Object.freeze(FAMILY_SPECS[familyKey]);
}
const RESOLVED_SPECS = Object.create(null);
for (const modelId of Object.keys(MODEL_FAMILY_MAP)) {
  const family = MODEL_FAMILY_MAP[modelId];
  const base = FAMILY_SPECS[family] ?? FAMILY_SPECS.saloon;
  let resolved = base;
  if (modelId === "supply_truck" || modelId === "truck") {
    resolved = Object.freeze({ ...base, wheelRadius: 0.42, multiRearAxle: false });
  } else if (modelId === "minibus") {
    resolved = Object.freeze({ ...base, wheelRadius: 0.39, maxSteerRad: 0.42 });
  } else if (modelId === "rally") {
    resolved = Object.freeze({ ...base, dirtMin: 0.25, dirtMax: 0.72 });
  } else if (PREMIUM_CLEAN_MODELS.has(modelId)) {
    resolved = Object.freeze({ ...base, dirtMin: 0.0, dirtMax: 0.16 });
  } else if (EV_MODELS.has(modelId)) {
    resolved = Object.freeze({ ...base, hasFuelCap: false });
  }
  RESOLVED_SPECS[modelId] = resolved;
}

export function isEvModel(modelId) {
  return EV_MODELS.has(modelId);
}

export function getVehicleClassSpec(modelId) {
  return RESOLVED_SPECS[modelId] ?? FAMILY_SPECS.saloon;
}

// Guard against passing raw JS objects (which stringify to "[object Object]") as visual tokens.
export function normalizeVisualToken(token, fallbackKey = "") {
  if (typeof token === "string" && token.length > 0) return token;
  if (typeof token === "number" && Number.isFinite(token)) return String(token);
  if (token && typeof token === "object") {
    if (typeof token.vehicleToken === "string" && token.vehicleToken.length > 0) {
      return token.vehicleToken;
    }
    if (typeof token.txId === "string" && token.txId.length > 0) {
      return token.txId;
    }
    if (typeof token.id === "string" && token.id.length > 0) {
      return token.id;
    }
  }
  return String(fallbackKey ?? "");
}

// Deterministic FNV-1a hash in [0, 1) — never touches Math.random().
export function deterministicUnit(seedKey) {
  const str = String(seedKey ?? "");
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10000) / 10000;
}

// Deterministic initial visual dirt level in [0, 1] by vehicle token & class.
export function computeInitialDirt(token, modelId, context = "default") {
  const safeToken = normalizeVisualToken(token, modelId);
  const u = deterministicUnit(safeToken + ":dirt");
  if (context === "carWash") {
    // Car wash customers arrive noticeably dirty so cleaning progress is unmistakable.
    return clamp(0.54 + u * 0.34, 0.48, 0.9);
  }
  const spec = getVehicleClassSpec(modelId);
  // Keep ~35% of city cars genuinely clean (< 0.15) so not every vehicle looks dirty.
  if (
    u < 0.35 &&
    !HEAVY_FAMILIES.has(MODEL_FAMILY_MAP[modelId] ?? "saloon")
  ) {
    return clamp(spec.dirtMin * 0.5 + u * 0.28, 0, 0.14);
  }
  return clamp(spec.dirtMin + u * (spec.dirtMax - spec.dirtMin), 0, 0.92);
}

// Staged monotonic cleaning curve synced to carWash progress [0..1]:
//  0.00-0.15 pre-wet (0 -> 0.08)
//  0.15-0.40 foam    (0.08 -> 0.30)
//  0.40-0.75 brushes (0.30 -> 0.82)
//  0.75-0.95 rinse   (0.82 -> 0.98)
//  0.95-1.00 finish  (0.98 -> 1.00)
export function computeWashCleanFactor(progress) {
  const p = clamp(progress || 0, 0, 1);
  if (p <= 0.15) return (p / 0.15) * 0.08;
  if (p <= 0.4) return 0.08 + ((p - 0.15) / 0.25) * 0.22;
  if (p <= 0.75) return 0.3 + ((p - 0.4) / 0.35) * 0.52;
  if (p <= 0.95) return 0.82 + ((p - 0.75) / 0.2) * 0.16;
  return 0.98 + ((p - 0.95) / 0.05) * 0.02;
}

// Pure integer RGB color blend (zero THREE.Color allocations per frame).
export function blendHex(baseHex, targetHex, amount) {
  const t = clamp(amount || 0, 0, 1);
  if (t <= 0.001) return baseHex;
  if (t >= 0.999) return targetHex;
  const br = (baseHex >> 16) & 255;
  const bg = (baseHex >> 8) & 255;
  const bb = baseHex & 255;
  const tr = (targetHex >> 16) & 255;
  const tg = (targetHex >> 8) & 255;
  const tb = targetHex & 255;
  const r = Math.round(br + (tr - br) * t);
  const g = Math.round(bg + (tg - bg) * t);
  const b = Math.round(bb + (tb - bb) * t);
  return (r << 16) | (g << 8) | b;
}

// Reusable scratch object for look-ahead route curvature sampling (zero alloc).
const _aheadPose = { x: 0, z: 0, yaw: 0, distance: 0 };

// Precomputed candidate door opening angles (descending from ~33 deg down to ~11.5 deg).
const DOOR_CANDIDATE_ANGLES = Object.freeze([0.58, 0.48, 0.38, 0.28, 0.2]);
const DOOR_LEN = 0.8;
const DOOR_HINGE_X = 0.94;
const DOOR_HINGE_Z = 0.52;

// Lightweight, zero-allocation clearance check for a hinged parked car door against
// station obstacles (`net.boxes`) and neighboring parked vehicles.
// Called ONLY when a door starts opening or layout/neighbor occupancy changes.
export function computeSafeDoorAngle(
  carX,
  carZ,
  carYaw,
  side,
  boxes = null,
  neighbors = null,
  neighborCount = 0,
) {
  const s = side >= 0 ? 1 : -1;
  const cosY = Math.cos(carYaw);
  const sinY = Math.sin(carYaw);
  const hx = s * DOOR_HINGE_X;
  const hz = DOOR_HINGE_Z;

  for (let ai = 0; ai < DOOR_CANDIDATE_ANGLES.length; ai++) {
    const angle = DOOR_CANDIDATE_ANGLES[ai];
    const sinA = Math.sin(angle);
    const cosA = Math.cos(angle);
    // Door center & outer tip in car-local coordinates
    const midLx = hx + s * (DOOR_LEN * 0.5) * sinA;
    const midLz = hz - (DOOR_LEN * 0.5) * cosA;
    const tipLx = hx + s * DOOR_LEN * sinA;
    const tipLz = hz - DOOR_LEN * cosA;
    // Transform into world XZ
    const midWx = carX + midLx * cosY + midLz * sinY;
    const midWz = carZ - midLx * sinY + midLz * cosY;
    const tipWx = carX + tipLx * cosY + tipLz * sinY;
    const tipWz = carZ - tipLx * sinY + tipLz * cosY;
    const doorYaw = carYaw - s * angle;

    let blocked = false;
    if (boxes) {
      if (
        contact(boxes, midWx, midWz, doorYaw, 0.12, DOOR_LEN * 0.5 + 0.05) ||
        contact(boxes, tipWx, tipWz, doorYaw, 0.08, 0.08)
      ) {
        blocked = true;
      }
    }
    if (!blocked && neighbors && neighborCount > 0) {
      for (let ni = 0; ni < neighborCount; ni++) {
        const nb = neighbors[ni];
        const nCos = Math.cos(nb.yaw);
        const nSin = Math.sin(nb.yaw);
        const halfW = nb.halfW + 0.09;
        const halfL = nb.halfL + 0.06;
        // Check mid-door & outer tip inside neighbor's oriented body rectangle
        const dmx = midWx - nb.x;
        const dmz = midWz - nb.z;
        const nMidX = dmx * nCos - dmz * nSin;
        const nMidZ = dmx * nSin + dmz * nCos;
        if (Math.abs(nMidX) < halfW && Math.abs(nMidZ) < halfL) {
          blocked = true;
          break;
        }
        const dtx = tipWx - nb.x;
        const dtz = tipWz - nb.z;
        const nTipX = dtx * nCos - dtz * nSin;
        const nTipZ = dtx * nSin + dtz * nCos;
        if (Math.abs(nTipX) < halfW && Math.abs(nTipZ) < halfL) {
          blocked = true;
          break;
        }
      }
    }
    if (!blocked) return angle;
  }
  return 0;
}

// Creates an in-place dynamic state record stored inside animate.js poses Map.
export function createVehicleAnimState(key, token, modelId, context = "default") {
  const safeToken = normalizeVisualToken(token, key);
  const baseDirt = computeInitialDirt(safeToken, modelId, context);
  return {
    token: safeToken,
    x: undefined,
    z: undefined,
    roll: 0,
    steer: 0,
    prevSpeed: 0,
    prevYaw: 0,
    pitch: 0,
    rollTilt: 0,
    heave: 0,
    brakeHold: 0,
    signalDir: 0,
    signalHold: 0,
    reversing: false,
    fuelCapOpen: 0,
    doorOpen: 0,
    doorSideLocked: 0,
    doorMaxAngle: 0,
    doorCheckRev: -1,
    doorCheckMask: -1,
    braking: false,
    blinkOn: false,
    baseDirt,
    dirt: baseDirt,
    cleanShine: 0,
    wasWashed: false,
    phaseSeed: deterministicUnit(safeToken || key),
    lastLayoutRev: -1,
    init: false,
  };
}

// Steps wheel rotation, front steering, weight-transfer suspension, smart brake/signal lights,
// fuel flap, and door animation in-place on `car` with zero allocations when `out` is supplied.
export function stepVehicleDynamics(car, params, out = null) {
  const {
    modelId,
    x,
    z,
    yaw,
    dt,
    time = 0,
    reduced = false,
    journey = null,
    layoutRevision = 0,
    movingPhase = false,
    parkedState = "driving", // "driving" | "trafficWait" | "fill" | "service" | "parked"
    fuelCapTarget = 0,
    doorTarget = 0,
    skipRoll = false,
    wheelbase = 2.7,
    wheelRadius = 0,
  } = params;

  const spec = getVehicleClassSpec(modelId);
  const effWheelRadius = wheelRadius > 0 ? wheelRadius : spec.wheelRadius;
  const prof = getVehicleProfile(modelId);
  // Clamp dt safely so pause/resume or frame-drop spikes never launch suspension or wheels,
  // while preserving frame-rate independence across 15-120 Hz and variable gameSpeed.
  const rawDt = dt || 0;
  const stepDt = rawDt <= 0 ? 0 : Math.min(0.1, rawDt);
  const sampleDt = rawDt <= 0 ? 0 : Math.min(0.2, rawDt);

  const layoutJumped =
    car.lastLayoutRev >= 0 &&
    layoutRevision !== car.lastLayoutRev &&
    layoutRevision > 0;
  car.lastLayoutRev = layoutRevision;

  // 1. Signed wheel roll: rotationDelta = signedTravelDistance / wheelRadius
  // Immune to spawn, teleport, instant layout move, pause (dt=0), or save load.
  const prevX = car.x ?? x;
  const prevZ = car.z ?? z;
  const dx = x - prevX;
  const dz = z - prevZ;
  const dist = Math.hypot(dx, dz);
  const maxPlausibleDist = Math.max(
    2.8,
    (prof.highwaySpeed + 6) * Math.max(0.05, sampleDt) * 2.2,
  );
  const isJump =
    !car.init ||
    skipRoll ||
    layoutJumped ||
    stepDt <= 0 ||
    dist > maxPlausibleDist;

  let signedDist = 0;
  if (!isJump && dist > 1e-5) {
    const fx = Math.sin(yaw);
    const fz = Math.cos(yaw);
    signedDist = dx * fx + dz * fz;
    car.roll += signedDist / effWheelRadius;
  }
  car.x = x;
  car.z = z;

  const measuredSpeed =
    sampleDt > 0.0005 && !isJump ? Math.abs(signedDist) / sampleDt : 0;
  const speed = journey
    ? journey.actualSpeed
    : movingPhase
      ? Math.min(prof.highwaySpeed + 2, measuredSpeed)
      : 0;
  car.reversing = !isJump && signedDist < -0.004 && measuredSpeed > 0.15;

  // 2. Acceleration & yaw rate (guarded against jumps & pause)
  let accel = 0;
  let yawRate = 0;
  if (car.init && !isJump && sampleDt > 0.0005) {
    accel = clamp((speed - car.prevSpeed) / sampleDt, -14, 10);
    yawRate = clamp(normalizeAngle(yaw - car.prevYaw) / sampleDt, -4.5, 4.5);
  }
  car.prevSpeed = speed;
  car.prevYaw = yaw;
  car.init = true;

  // 3. Look-ahead route yaw for anticipatory turn signals & smooth front steering
  let aheadDelta = 0;
  if (journey?.route && movingPhase && speed > 0.35) {
    const compiled = compileRoute(journey.route);
    const lookDist = Math.min(compiled.length, (journey.distance || 0) + 3.6);
    if (lookDist > (journey.distance || 0) + 0.4) {
      sampleRouteAtDistance(compiled, lookDist, prof.lookAhead, _aheadPose);
      aheadDelta = normalizeAngle(_aheadPose.yaw - yaw);
    }
  }

  // 4. Front wheel steering angle (Ackermann curvature + smooth return to center)
  if (reduced) {
    car.steer = 0;
  } else {
    let targetSteer = 0;
    if (movingPhase && speed > 0.25) {
      // Blend live Ackermann steering with subtle look-ahead curvature (zero jitter at stop)
      const ackermann = Math.atan2(wheelbase * yawRate, Math.max(1.4, speed));
      const previewSteer = clamp(aheadDelta * 0.45, -spec.maxSteerRad, spec.maxSteerRad);
      const combined = Math.abs(ackermann) > 0.04 ? ackermann * 0.8 + previewSteer * 0.2 : previewSteer * 0.5;
      targetSteer = clamp(combined, -spec.maxSteerRad, spec.maxSteerRad);
      if (Math.abs(targetSteer) < 0.025) targetSteer = 0;
    }
    if (stepDt > 0) {
      const steerAlpha = 1 - Math.exp(-stepDt * spec.steerRate);
      car.steer += (targetSteer - car.steer) * steerAlpha;
      if (targetSteer === 0 && Math.abs(car.steer) < 0.002) car.steer = 0;
    }
  }

  // 5. Realistic weight-transfer suspension (squat on accel, dive on brake, roll on turn)
  if (reduced) {
    car.pitch = 0;
    car.rollTilt = 0;
    car.heave = 0;
  } else if (stepDt > 0) {
    const isStopped = speed < 0.08 && !movingPhase;
    let targetPitch = 0;
    let targetRoll = 0;
    let targetHeave = 0;
    if (!isStopped) {
      // Braking (accel < 0) -> positive pitch (nose dives down);
      // Acceleration (accel > 0) -> negative pitch (weight shifts back).
      targetPitch = clamp(-accel * 0.0044, -spec.maxPitchRad, spec.maxPitchRad);
      targetRoll = clamp(
        yawRate * Math.min(speed, 11) * 0.0038,
        -spec.maxRollRad,
        spec.maxRollRad,
      );
      targetHeave = clamp(-Math.abs(accel) * 0.0014, -spec.maxHeave, spec.maxHeave);
    }
    const alpha = 1 - Math.exp(-stepDt * spec.suspRate);
    car.pitch += (targetPitch - car.pitch) * alpha;
    car.rollTilt += (targetRoll - car.rollTilt) * alpha;
    car.heave += (targetHeave - car.heave) * alpha;
    // Eliminate micro-jitter on stationary cars
    if (isStopped) {
      if (Math.abs(car.pitch) < 0.0004) car.pitch = 0;
      if (Math.abs(car.rollTilt) < 0.0004) car.rollTilt = 0;
      if (Math.abs(car.heave) < 0.0003) car.heave = 0;
    }
  }

  // 6. Smart brake lights (real deceleration or temporary traffic hold, NEVER permanent on parked)
  const isParked =
    parkedState === "parked" ||
    parkedState === "fill" ||
    parkedState === "service";
  const trafficHold =
    movingPhase &&
    Boolean(journey) &&
    journey.trafficFactor < 0.28 &&
    speed < 0.8;
  const decelBrake =
    movingPhase &&
    speed > 0.12 &&
    (accel < -Math.max(0.85, prof.brake * 0.14) ||
      Boolean(
        journey &&
          journey.trafficFactor < 0.72 &&
          speed < journey.profileSpeed - 0.55,
      ) ||
      Boolean(
        journey &&
          (journey.mode === "arrival" || journey.mode === "transfer") &&
          journey.progress > 0.85 &&
          accel < -0.3,
      ));

  if (isParked) {
    car.brakeHold = 0;
  } else if (decelBrake || trafficHold) {
    car.brakeHold = 0.22;
  } else if (stepDt > 0) {
    car.brakeHold = Math.max(0, car.brakeHold - stepDt);
  }

  // 7. Smart anticipatory turn signals (~1.45 Hz, vehicle-ID phase offset, left=+1 / right=-1)
  if (reduced || !movingPhase) {
    car.signalDir = 0;
    car.signalHold = 0;
  } else {
    // Anticipate upcoming maneuver ~3.6m ahead OR active significant turn
    const turnCue =
      Math.abs(aheadDelta) > 0.28
        ? aheadDelta
        : Math.abs(yawRate) > 0.38
          ? yawRate
          : 0;
    if (speed > 0.55 && turnCue !== 0) {
      car.signalDir = turnCue > 0 ? 1 : -1;
      car.signalHold = 0.5;
    } else if (stepDt > 0) {
      // Cancel cleanly once straightened out
      const straight = Math.abs(aheadDelta) < 0.1 && Math.abs(yawRate) < 0.14;
      car.signalHold = Math.max(0, car.signalHold - stepDt * (straight ? 1.8 : 1));
      if (car.signalHold <= 0) car.signalDir = 0;
    }
  }

  // 8. Fuel cap flap (0.35s open/close) & parked driver door (0.35s open/close)
  if (reduced) {
    car.fuelCapOpen = fuelCapTarget > 0.5 ? 1 : 0;
    car.doorOpen = 0;
  } else if (stepDt > 0) {
    const capRate = stepDt / 0.32;
    if (car.fuelCapOpen < fuelCapTarget)
      car.fuelCapOpen = Math.min(fuelCapTarget, car.fuelCapOpen + capRate);
    else if (car.fuelCapOpen > fuelCapTarget)
      car.fuelCapOpen = Math.max(fuelCapTarget, car.fuelCapOpen - capRate);

    const doorRate = stepDt / 0.34;
    if (car.doorOpen < doorTarget)
      car.doorOpen = Math.min(doorTarget, car.doorOpen + doorRate);
    else if (car.doorOpen > doorTarget)
      car.doorOpen = Math.max(doorTarget, car.doorOpen - doorRate);
  }

  // ~1.45 Hz blink rate (within 1.3–1.6 full cycles/sec), staggered per vehicle ID.
  const blinkOn =
    car.signalDir !== 0 &&
    Math.sin((time * 1.45 + car.phaseSeed) * Math.PI * 2) > 0;
  const braking = car.brakeHold > 0;
  car.braking = braking;
  car.blinkOn = blinkOn;

  if (out) {
    out.braking = braking;
    out.signal = car.signalDir;
    out.blinkOn = blinkOn;
    out.reversing = car.reversing;
    return out;
  }
  return {
    braking,
    signal: car.signalDir,
    blinkOn,
    reversing: car.reversing,
  };
}
