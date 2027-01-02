import { sidewalkLift as streetLift, sidewalkX } from "./sidewalkCrowd";
import { weatherDetails } from "./atmosphere.js";
import { getCurrentSeason } from "../../core/economy";
import { transform, laneId, slots } from "./layout";
import * as T from "three";
import { crew, customerPerson } from "./people.js";
import { models, vehicle } from "./vehicles.js";
import { makeAmbientLook, makeLook, nextVisitToken } from "./visitLook.js";
import { applyWashToTrim, trimFor } from "./vehicleTrim.js";
import { ACTIVE_PLATES, releasePlate, reservePlate, resetActivePlates } from "./plates.js";
import { gestureAt } from "./visitGestures.js";
import { getRareLookDef } from "./rareLooks.js";
import { getBodyVariant } from "./bodyVariants.js";
import { places, level } from "./operations";
import { LANES } from "./sites";
import { moveAlong } from "./routes.js";
import { dampAngle } from "./motion.js";
import {
  computeSafeDoorAngle,
  computeWashCleanFactor,
  createVehicleAnimState,
  isEvModel,
  normalizeVisualToken,
  stepVehicleDynamics,
} from "./vehicleDynamics.js";
import {
  MAX_PEDESTRIAN_YIELD_SEC,
  PEDESTRIAN_YIELD_COOLDOWN_SEC,
  checkVehicleYield,
  evaluateMicroBehavior,
  findPlacedBenches,
  resolveCarriedItems,
  resolveCustomerGroup,
  sampleGroupMemberPose,
} from "./customers.js";
const clamp = (x) => Math.min(1, Math.max(0, x));
const lotX = (p) => 23.4 + p.slot * 2.64;

function resolveVisitLook(entity, txToken, base, prefix) {
  const safeTx =
    typeof txToken === "string" && txToken.length > 0 ? txToken : "";
  if (
    entity.look &&
    entity.look.base === base &&
    (!safeTx || entity.look.token === safeTx)
  ) {
    return entity.look;
  }
  const token = safeTx || entity.look?.token || nextVisitToken(prefix);
  const next = makeLook(token, base);
  entity.look = next;
  return next;
}

function makeMover() {
  return {
    position: new T.Vector3(),
    rotation: { y: 0 },
    userData: {},
  };
}

// Shared zero-allocation FX & dynamics scratch objects (reused every draw call).
const _fx = {
  lod: 2,
  pitch: 0,
  rollTilt: 0,
  heave: 0,
  steer: 0,
  braking: false,
  reversing: false,
  signal: 0,
  blinkOn: false,
  night: false,
  raining: false,
  reduced: false,
  shadowY: 0.095,
  dirt: 0,
  cleanShine: 0,
  fuelCapOpen: 0,
  fuelCapSide: 1,
  evCharging: false,
  doorOpen: 0,
  doorSide: -1,
  doorMaxAngle: 0.58,
  paint: -1,
  bodyId: null,
  load: null,
  trim: null,
  plate: null,
  simTime: 0,
  riderVisible: true,
};

// Preallocated neighbor buffer for parked door clearance (max 6 parking slots, zero per-frame alloc).
const _doorNeighbors = Array.from({ length: 6 }, () => ({
  x: 0,
  z: 0,
  yaw: 0,
  halfW: 0.945,
  halfL: 2.2,
}));

const _stepParams = {
  modelId: "sedan",
  x: 0,
  z: 0,
  yaw: 0,
  dt: 0,
  time: 0,
  reduced: false,
  journey: null,
  layoutRevision: 0,
  movingPhase: false,
  parkedState: "driving",
  fuelCapTarget: 0,
  doorTarget: 0,
  skipRoll: false,
  wheelbase: 2.7,
  wheelRadius: 0,
};

const _lightsOut = {
  braking: false,
  signal: 0,
  blinkOn: false,
  reversing: false,
};

const BRAND_BAG_COLORS = Object.freeze({
  red: 0xc23c35,
  blue: 0x2f659c,
  green: 0x2f7556,
  amber: 0xc9832b,
  purple: 0x6b4782,
  teal: 0x2e7b7d,
  gold: 0xb88b2e,
  obsidian: 0x343a44,
});

// Preallocated scratch structures for zero-alloc customer group & rendering queue.
const MAX_CUSTOMER_CANDIDATES = 40;
const MAX_VISIBLE_CUSTOMERS = 16;
const _memberPoseScratch = { x: 0, z: 0, yaw: 0 };
const _carryScratch = { left: "none", right: "none", primary: "none" };
const _custDrawState = {
  y: 0,
  crouch: 0,
  work: 0,
  workWave: 0,
  micro: "none",
  microPhase: 0,
  reduced: false,
  leftItem: "none",
  rightItem: "none",
  brandHex: 0xc23c35,
};
const _custQueue = Array.from({ length: MAX_CUSTOMER_CANDIDATES }, () => ({
  id: "",
  token: "",
  priority: 3,
  order: 0,
  member: null,
  group: null,
  sourceKind: "parking",
  linkedVehicleKey: null,
  vehicleModel: "",
  vehicleColorHex: 0,
  plate: "",
  traitLabel: "",
  regularBadge: "",
  rareLabel: "",
  destination: null,
  activity: "",
  spentAmount: 0,
  purchaseSuccess: false,
  fuelLiters: 0,
  fuelType: "",
  fuelSpentAmount: 0,
  returning: false,
  outdoors: true,
  isBiker: false,
  evWaiting: false,
  x: 0,
  y: 0,
  z: 0,
  yaw: 0,
  moving: false,
  crouch: 0,
  work: 0,
  workWave: 0,
  nearCompanion: false,
  benchSlotId: null,
}));
const _custSorted = new Array(MAX_CUSTOMER_CANDIDATES);

function makeCustomerRecord() {
  return {
    id: "",
    token: "",
    name: "",
    profileId: "",
    profileLabel: "",
    ageGroup: "adult",
    isLeader: true,
    groupId: "",
    groupSize: 1,
    memberIndex: 0,
    sourceKind: "parking",
    linkedVehicleKey: null,
    vehicleModel: "",
    vehicleColorHex: 0,
    plate: "",
    traitLabel: "",
    regularBadge: "",
    rareLabel: "",
    destination: null,
    activity: "",
    spentAmount: 0,
    purchaseSuccess: false,
    fuelLiters: 0,
    fuelType: "",
    fuelSpentAmount: 0,
    carrying: "none",
    leftItem: "none",
    rightItem: "none",
    micro: "none",
    benchSlotId: null,
    x: 0,
    y: 0,
    z: 0,
    yaw: 0,
    height: 1.72,
  };
}

import { sampleRoadTraffic } from "./ambientTraffic.js";

export function animate() {
  const roadCars = [{}, {}];
  const staff = crew(),
    poses = new Map(),
    customerAnim = new Map(),
    yieldingGroups = new Set(),
    recordPool = Array.from({ length: MAX_VISIBLE_CUSTOMERS }, makeCustomerRecord),
    activeCustomerRecords = [];
  let paths = new WeakMap(),
    lastNet = null,
    lastBenchKey = "",
    cachedBenches = [],
    selectedCustomerId = null;
  const bayPrevPhase = new Array(LANES.length).fill("idle");
  const bayCompleteFlash = new Float32Array(LANES.length);
  const motelLooks = [null, null, null];
  let lastMotelCheckoutDay = undefined;

  const render = (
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
    // so untouched vehicles never reset position, yaw, dirt, or wheel roll during instant edits.
    if (net !== lastNet) {
      lastNet = net;
      paths = new WeakMap();
    }

    const s = op.state,
      time = op.time,
      // 3-tier camera LOD: 2 = close, 1 = mid, 0 = distant / battery
      lod = quality === "battery" || width >= 40 ? 0 : width < 28 ? 2 : 1,
      detail = lod >= 1,
      pi = Math.PI,
      isNight = Boolean(nightFx?.isNight?.()),
      raining = s.activeWeather === "rain",
      layoutRevision = net?.revision ?? 0;
    const m = s.layout3d?.current.moves ?? {},
      routes = net.lanes;
    const pose = (id, x, z, yaw = 0) =>
      move?.transformPoint
        ? move.transformPoint(m, id, x, z, yaw)
        : [...transform(m, id, x, z, yaw), 0];
    const hasVisualOverride = (id) => Boolean(move?.visualPoses?.has(id));
    // Small cup bin on the pedestrian side of the first parking space.
    const bin = s.upgrades.parkingLot && !net.pendingPlacement?.has("parkingLot")
      ? pose("parkingLot",21.65,15.7) : null;
    const activeKeys = new Set();
    const activeCustomerIds = new Set();
    const occupiedBenchSlots = new Set();
    const stepDt = Math.max(0, Math.min(0.2, dt || 0));
    const brandHex = BRAND_BAG_COLORS[s.brandColor] ?? 0xc23c35;
    const hasLoyalty =
      (s.loyalty?.level ?? 0) > 0 || (s.stats?.carsServed ?? 0) >= 8;
    const season = getCurrentSeason(s).id;
    const weather = s.activeWeather || "clear";

    // Cache placed movable `park_bench` decorations only on layoutRevision / decoration change
    const benchKey =
      layoutRevision +
      ":" +
      (s.decorations
        ? Object.entries(s.decorations)
            .filter(([, v]) => v === "park_bench")
            .map(([k]) => k)
            .join(",")
        : "");
    if (benchKey !== lastBenchKey) {
      lastBenchKey = benchKey;
      cachedBenches = findPlacedBenches(s, m);
    }

    let custCount = 0;
    function queueCustomer(
      id,
      token,
      priority,
      member,
      group,
      sourceKind,
      linkedVehicleKey,
      destination,
      activity,
      spentAmount,
      purchaseSuccess,
      returning,
      outdoors,
      isBiker,
      evWaiting,
      x,
      y,
      z,
      yaw,
      moving,
      crouch,
      work,
      workWave,
      nearCompanion,
      benchSlotId = null,
      vehicleModel = "",
      fuelLiters = 0,
      fuelType = "",
      fuelSpentAmount = 0,
      vehicleColorHex = -1,
      plate = "",
      traitLabel = "",
      regularBadge = "",
      rareLabel = "",
    ) {
      if (custCount >= MAX_CUSTOMER_CANDIDATES) return;
      activeCustomerIds.add(id);
      const slot = _custQueue[custCount];
      slot.id = id;
      slot.token = token;
      slot.priority =
        selectedCustomerId &&
        (selectedCustomerId === id || selectedCustomerId === group.groupId)
          ? Math.min(priority, 2)
          : priority;
      slot.order = custCount;
      slot.member = member;
      slot.group = group;
      slot.sourceKind = sourceKind;
      slot.linkedVehicleKey = linkedVehicleKey;
      slot.vehicleModel = vehicleModel || "";
      slot.vehicleColorHex =
        Number.isInteger(vehicleColorHex) &&
        vehicleColorHex >= 0 &&
        vehicleColorHex <= 0xffffff
          ? vehicleColorHex
          : vehicleModel
            ? (Object.hasOwn(models, vehicleModel)
                ? models[vehicleModel]
                : models.sedan)[0]
            : 0;
      slot.destination = destination;
      slot.activity = activity;
      slot.spentAmount = spentAmount;
      slot.purchaseSuccess = Boolean(purchaseSuccess);
      slot.fuelLiters = fuelLiters || 0;
      slot.fuelType = fuelType || "";
      slot.fuelSpentAmount = fuelSpentAmount || 0;
      slot.plate = plate || "";
      slot.traitLabel = traitLabel || "";
      slot.regularBadge = regularBadge || "";
      slot.rareLabel = rareLabel || "";
      slot.returning = Boolean(returning);
      slot.outdoors = Boolean(outdoors);
      slot.isBiker = Boolean(isBiker);
      slot.evWaiting = Boolean(evWaiting);
      slot.x = x;
      slot.y = y;
      slot.z = z;
      slot.yaw = yaw;
      slot.moving = Boolean(moving);
      slot.crouch = crouch;
      slot.work = work;
      slot.workWave = workWave;
      slot.nearCompanion = Boolean(nearCompanion);
      slot.benchSlotId = benchSlotId;
      custCount++;
    }

    k.begin();
    if (nightFx) nightFx.beginHeadlights();

    function getCar(
      key,
      token,
      modelId = "sedan",
      context = "default",
      handoffFromKey = undefined,
      look = undefined,
    ) {
      activeKeys.add(key);
      const resolvedToken = look?.token ?? token;
      const safeToken =
        resolvedToken !== undefined
          ? normalizeVisualToken(resolvedToken, key)
          : undefined;
      let car = poses.get(key);
      if (!car || (safeToken !== undefined && car.token !== safeToken)) {
        // Seamless pump -> parking visual handoff: move the live pump pose so dirt,
        // wheel roll, and vehicle identity persist continuously with zero orphan Map keys.
        if (handoffFromKey !== undefined && safeToken !== undefined) {
          const prevCar = poses.get(handoffFromKey);
          if (prevCar && prevCar.token === safeToken) {
            poses.delete(handoffFromKey);
            activeKeys.delete(handoffFromKey);
            if (look) {
              prevCar.look = look;
              prevCar.paint = look.paint;
              prevCar.bodyId = look.bodyId ?? null;
            }
            prevCar.modelId = modelId;
            poses.set(key, prevCar);
            return prevCar;
          }
        }
        car = createVehicleAnimState(key, safeToken ?? key, modelId, context);
        const initialLook = look ?? makeLook(car.token, modelId, undefined, false, { season });
        car.look = initialLook;
        car.paint = initialLook.paint;
        car.bodyId = initialLook.bodyId ?? null;
        car.load = initialLook.load ?? null;
        car.trim = initialLook.trim ?? trimFor(initialLook, season);
        car.plate =
          initialLook.plate !== null
            ? reservePlate(car.token, ACTIVE_PLATES, initialLook.plate ?? null)
            : null;
        if (car.trim && typeof car.trim.dirt === "number") {
          car.baseDirt = Math.max(car.baseDirt, car.trim.dirt);
          car.dirt = car.baseDirt;
        }
        car.modelId = modelId;
        car.mover = makeMover();
        poses.set(key, car);
      } else {
        if (look && car.look !== look) {
          car.look = look;
          car.paint = look.paint;
          car.bodyId = look.bodyId ?? null;
          car.load = look.load ?? null;
          if (look.trim) car.trim = look.trim;
          if (look.plate !== undefined) car.plate = look.plate;
        }
        car.modelId = modelId;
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
      token = undefined,
      journey = null,
      headlightsOn = true,
      editLift = 0,
      movingPhase = true,
      parkedState = "driving",
      context = "default",
      fuelCapTarget = 0,
      fuelCapSide = 1,
      evCharging = false,
      doorTarget = 0,
      doorSide = -1,
      washProgress = -1,
      washComplete = false,
      handoffFromKey = undefined,
      doorMaxAngle = 0.58,
      look = undefined,
      riderVisible = true,
    ) {
      const car = getCar(key, token, id, context, handoffFromKey, look);
      car.riderVisible = riderVisible;
      const specModel = Object.hasOwn(models, id) ? models[id] : models.sedan;
      const body = getBodyVariant(car.bodyId);

      // Monotonic car wash dirt cleaning & post-wash persistence
      if (washComplete) {
        car.dirt = 0;
        car.wasWashed = true;
        car.cleanShine = Math.max(car.cleanShine, 0.72);
        if (car.trim) car.trim = applyWashToTrim(car.trim, true);
      } else if (washProgress >= 0) {
        const cleanFactor = computeWashCleanFactor(washProgress);
        const targetDirt = car.baseDirt * (1 - cleanFactor);
        if (targetDirt < car.dirt) car.dirt = targetDirt;
        if (washProgress > 0.75) {
          car.cleanShine = Math.min(1, (washProgress - 0.75) / 0.2);
        }
        if (washProgress >= 0.98) {
          car.dirt = 0;
          car.wasWashed = true;
          if (car.trim) car.trim = applyWashToTrim(car.trim, true);
        }
      } else if (car.wasWashed) {
        car.dirt = 0;
      }

      _stepParams.modelId = id;
      _stepParams.x = x;
      _stepParams.z = z;
      _stepParams.yaw = yaw;
      _stepParams.dt = stepDt;
      _stepParams.time = time;
      _stepParams.reduced = reduced;
      _stepParams.journey = journey;
      _stepParams.layoutRevision = layoutRevision;
      _stepParams.movingPhase = movingPhase;
      _stepParams.parkedState = parkedState;
      _stepParams.fuelCapTarget = fuelCapTarget;
      _stepParams.doorTarget = doorTarget;
      _stepParams.skipRoll = stepDt <= 0 || editLift > 0.001;
      _stepParams.wheelbase = body
        ? body.axles[0] - body.axles[1]
        : specModel[1] * 0.64;
      _stepParams.wheelRadius = body ? body.wheelRadius : 0;

      const lights = stepVehicleDynamics(car, _stepParams, _lightsOut);

      _fx.lod = lod;
      _fx.pitch = car.pitch;
      _fx.rollTilt = car.rollTilt;
      _fx.heave = car.heave;
      _fx.steer = car.steer;
      _fx.braking = lights.braking;
      _fx.reversing = lights.reversing;
      _fx.signal = lights.signal;
      _fx.blinkOn = lights.blinkOn;
      _fx.night = isNight && headlightsOn;
      _fx.raining = raining;
      _fx.reduced = reduced;
      _fx.shadowY = 0.095 + editLift;
      _fx.dirt = car.dirt;
      _fx.cleanShine = car.cleanShine;
      _fx.fuelCapOpen = car.fuelCapOpen;
      _fx.fuelCapSide = fuelCapSide;
      _fx.evCharging = evCharging;
      _fx.doorOpen = car.doorOpen;
      _fx.doorSide = doorSide;
      _fx.doorMaxAngle = doorMaxAngle;
      _fx.paint = car.paint;
      _fx.bodyId = car.bodyId ?? null;
      _fx.load = car.load ?? null;
      _fx.trim = car.trim ?? null;
      _fx.plate = car.plate ?? null;
      _fx.simTime = time;
      _fx.riderVisible = riderVisible;

      vehicle(k, id, x, z, yaw, reduced ? 0 : car.roll, detail, y, _fx);

      if (isNight && headlightsOn && nightFx) {
        if (specModel[3] !== "air") {
          nightFx.addHeadlight(
            x,
            z,
            yaw,
            body ? body.length : specModel[1],
            specModel[3] === "bike",
          );
        }
      }
    }

    // 1. Pump bays (render directly from Bay journey state; fixed fill cars follow move.roots[id])
    for (const b of [...op.bays, ...(op.departures ?? [])]) {
      const detached = op.bays[b.index] !== b;
      // Detect fill -> exit completion for subtle zero-toast pump confirmation beacon
      if (!detached && bayPrevPhase[b.index] === "fill" && b.phase === "exit") {
        bayCompleteFlash[b.index] = 0.85;
      }
      if (!detached) bayPrevPhase[b.index] = b.phase;
      if (!detached && bayCompleteFlash[b.index] > 0) {
        bayCompleteFlash[b.index] = Math.max(
          0,
          bayCompleteFlash[b.index] - stepDt,
        );
      }

      const l = LANES[b.index];
      const pid = laneId(b.index);

      // Subtle completion pulse on dispenser top after sale finishes (1 box, no toast spam)
      if (!detached && bayCompleteFlash[b.index] > 0 && b.enabled(s)) {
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
      const modelId = b.vehicleModel;
      const bayLook = resolveVisitLook(b, b.txId, modelId, "bay");
      const token = bayLook.token;
      const evCar = isEvModel(modelId);
      if (b.phase === "fill") {
        const [fx, fz, fyaw, fy] = pose(
          pid,
          l.stop,
          l.z,
          l.direction < 0 ? pi : 0,
        );
        const car = getCar(b.index, token, modelId, "default", undefined, bayLook);
        car.mover.position.set(fx, 0, fz);
        car.mover.rotation.y = fyaw;
        car.mover.userData._yaw = fyaw;
        car.mover.userData._route = null;
        const capSide = (l.x - l.stop) * (l.direction < 0 ? -1 : 1) >= 0 ? 1 : -1;
        const capTarget = !evCar && b.progress > 0.03 && b.progress < 0.9 ? 1 : 0;
        drive(
          b.index,
          modelId,
          fx,
          fz,
          fyaw,
          0.075 + fy,
          token,
          null,
          false, // Headlights off while stopped for fueling; turn back on at exit
          fy,
          false,
          "fill",
          "default",
          capTarget,
          capSide,
          evCar,
          0,
          -1,
          -1,
          false,
          undefined,
          0.58,
          bayLook,
        );

        // Low-cost dispenser fill progress indicator bar (1 box per actively filling bay)
        const [px, pz, pyaw, py] = pose(pid, l.x, l.z);
        const fillW = Math.max(0.08, 0.86 * clamp(b.progress));
        const fillCol = b.progress > 0.82 ? 0x3cd47e : 0xf0b83a;
        k.at(px, pz, pyaw, py);
        k.box(-0.43 + fillW * 0.5, 2.22, 0, fillW, 0.1, 0.14, fillCol);
      } else {
        const driveKey = detached ? "depart-" + b.txId : b.index;
        const car = getCar(driveKey, token, modelId, "default", detached ? b.index : undefined, bayLook);
        moveAlong(
          car.mover,
          routes[b.index][b.phase],
          b.progress,
          b.phase === "exit",
          { model: modelId, dt, journey: b.journey },
        );
        const { x, z } = car.mover.position;
        drive(
          driveKey,
          modelId,
          x,
          z,
          car.mover.rotation.y,
          0.075,
          token,
          b.journey,
          true, // Headlights stay ON during approach, temporary traffic wait, and exit
          0,
          true,
          "driving",
          "default",
          0,
          1,
          false,
          0,
          -1,
          -1,
          false,
          undefined,
          0.58,
          bayLook,
        );
        if (op.thief === b.index) {
          k.at(x, z);
          k.ball(0, 3.3, 0, 0.85, 0.85, 0.85, 0xea432b);
        }
      }
    }

    // 2. Parking lot vehicles (render directly from Operations.parked; stationary cars follow parkingLot root)
    // Bitmask of stationary parked slots so door clearance recomputes only on slot/layout change.
    let parkedSlotMask = 0;
    for (let i = 0; i < op.parked.length; i++) {
      const pk = op.parked[i];
      if (pk.stage !== "transfer" && pk.stage !== "exit") {
        parkedSlotMask |= 1 << (pk.slot & 7);
      }
    }
    for (const p of op.parked) {
      const x = lotX(p);
      let route = paths.get(p);
      if (!route) {
        route = net.parking(p);
        paths.set(p, route);
      }
      const parkLook = resolveVisitLook(
        p,
        p.vehicleToken || p.id,
        p.model,
        "park",
      );
      const key = "park:" + (p.id || parkLook.token);
      const parkToken = parkLook.token;
      const car = getCar(key, parkToken, p.model, "default", p.lane, parkLook);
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
        const [px, pz, pyaw, liftVal] = pose("parkingLot", x, 16, Math.PI);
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
      // Sync hinged driver door with Paket 6A pedestrian exit/boarding:
      // 1) Lock door side on open start so it NEVER flips while closing or when pedestrian hides.
      // 2) Compute safe environment/neighbor opening angle ONLY when opening or layout/neighbors change.
      const doorExiting =
        p.stage === "walkOut" && (p.stageTime ?? 0) < 1.05;
      const doorBoarding =
        (p.stage === "walkBack" && (p.walkProgress ?? 1) < 0.18) ||
        (p.stage === "parked" && p.shopped && (p.stageTime ?? 0) < 0.72);
      const rawDoorTarget =
        !isMoving && !reduced && (doorExiting || doorBoarding) ? 1 : 0;

      if (isMoving || reduced) {
        car.doorSideLocked = 0;
        car.doorMaxAngle = 0;
      } else {
        if (rawDoorTarget > 0 && car.doorSideLocked === 0) {
          const cy = car.mover.rotation.y;
          let sideRefX;
          let sideRefZ;
          if (p.pedestrianVisible && Number.isFinite(p.pedX) && Number.isFinite(p.pedZ)) {
            sideRefX = p.pedX;
            sideRefZ = p.pedZ;
          } else {
            const [dxRef, dzRef] = pose("parkingLot", x - 1.12, 16, 0);
            sideRefX = dxRef;
            sideRefZ = dzRef;
          }
          const relX = sideRefX - car.mover.position.x;
          const relZ = sideRefZ - car.mover.position.z;
          const sideDot = relX * Math.cos(cy) - relZ * Math.sin(cy);
          car.doorSideLocked = Math.abs(sideDot) > 0.05 ? (sideDot >= 0 ? 1 : -1) : -1;
          car.doorCheckRev = -1; // Force initial clearance check on open
        }
        const doorActiveOrClosing = rawDoorTarget > 0 || car.doorOpen > 0.001;
        if (
          doorActiveOrClosing &&
          car.doorSideLocked !== 0 &&
          (car.doorCheckRev !== layoutRevision || car.doorCheckMask !== parkedSlotMask)
        ) {
          let nCount = 0;
          for (let oi = 0; oi < op.parked.length && nCount < _doorNeighbors.length; oi++) {
            const other = op.parked[oi];
            if (other === p || other.stage === "transfer" || other.stage === "exit") {
              continue;
            }
            const oKey = "park:" + (other.id || other.slot);
            const oPose = poses.get(oKey);
            let ox;
            let oz;
            let oyaw;
            if (oPose && oPose.x !== undefined && oPose.z !== undefined) {
              ox = oPose.x;
              oz = oPose.z;
              oyaw = oPose.mover?.rotation?.y ?? oPose.prevYaw ?? 0;
            } else {
              const [pxo, pzo, pyawo] = pose("parkingLot", lotX(other), 16, 0);
              ox = pxo;
              oz = pzo;
              oyaw = pyawo;
            }
            const oSpec = Object.hasOwn(models, other.model)
              ? models[other.model]
              : models.sedan;
            const oBody = getBodyVariant(other.look?.bodyId);
            const nb = _doorNeighbors[nCount++];
            nb.x = ox;
            nb.z = oz;
            nb.yaw = oyaw;
            nb.halfW = oBody ? oBody.width * 0.5 : 0.945;
            nb.halfL = (oBody ? oBody.length : oSpec[1]) * 0.5;
          }
          car.doorMaxAngle = computeSafeDoorAngle(
            car.mover.position.x,
            car.mover.position.z,
            car.mover.rotation.y,
            car.doorSideLocked,
            net.boxes ?? null,
            _doorNeighbors,
            nCount,
          );
          car.doorCheckRev = layoutRevision;
          car.doorCheckMask = parkedSlotMask;
        }
        if (rawDoorTarget <= 0 && car.doorOpen <= 0.001) {
          car.doorSideLocked = 0;
        }
      }

      const safeDoorTarget =
        rawDoorTarget > 0 && car.doorMaxAngle >= 0.18 ? 1 : 0;
      const lockedSide = car.doorSideLocked !== 0 ? car.doorSideLocked : -1;

      const riderOnBike = !(
        p.pedestrianVisible ||
        p.stage === "walkOut" ||
        p.stage === "shopping" ||
        p.stage === "walkBack"
      );

      drive(
        key,
        p.model,
        car.mover.position.x,
        car.mover.position.z,
        car.mover.rotation.y,
        py,
        parkToken,
        isMoving ? p.journey : null,
        isMoving, // Headlights OFF during long-term parking, ON during transfer & exit
        pLift,
        isMoving,
        isMoving ? "driving" : "parked",
        "default",
        0,
        1,
        false,
        safeDoorTarget,
        lockedSide,
        -1,
        false,
        p.lane,
        car.doorMaxAngle,
        parkLook,
        riderOnBike,
      );
      if (p.pedestrianVisible && s.facilities[p.destination]) {
        const displayModel = parkLook.bodyId || p.model;
        const group = resolveCustomerGroup(parkToken, p.model, {
          sourceKind: "parking",
          bodyId: parkLook.bodyId,
          season,
          weather,
          hasLoyalty,
          fallbackKey: key,
        });
        const returning = p.stage === "walkBack";
        const shopSuccess = Boolean(p.shopPurchaseSuccess);
        const spent = p.shopSpentAmount || 0;
        const destLabel = p.destination === "highwayCafe" ? "Kafeye" : "Markete";
        const activity = returning
          ? shopSuccess
            ? "Alışveriş sonrası aracına dönüyor"
            : "Aracına dönüyor"
          : `${destLabel} yürüyor`;
        const isBiker = p.model === "motorcycle";

        // Leader (priority 1)
        const leader = group.members[0];
        queueCustomer(
          key + ":m0",
          parkToken,
          1,
          leader,
          group,
          "parking",
          key,
          p.destination,
          activity,
          spent,
          shopSuccess,
          returning,
          true,
          isBiker,
          false,
          p.pedX,
          0,
          p.pedZ,
          p.pedYaw,
          true,
          0,
          0,
          0,
          group.size > 1,
          null,
          displayModel,
          p.fuelLiters || 0,
          p.fuelType || "",
          p.fuelSpentAmount || 0,
          parkLook.paint,
          parkLook.plate || "",
          leader.traitLabel || "",
          parkLook.regularVisits > 0 ? `Müdavim (${parkLook.regularVisits}. ziyaret)` : "",
          parkLook.rareId ? (getRareLookDef(parkLook.rareId)?.name ?? "") : "",
        );

        // Secondary family / companion group members (priority 3) follow leader's SAME cached path
        // (zero per-frame BFS!), staggered cleanly after door open, single-file in tight spaces.
        if (group.size > 1 && (p.stage === "walkOut" || p.stage === "walkBack")) {
          const pedPath = op.getParkingPedPath ? op.getParkingPedPath(p) : null;
          const leaderDist =
            p.stage === "walkOut"
              ? (p.walkProgress ?? 0) * (p.pedPathLength || pedPath?.length || 1)
              : (1 - (p.walkProgress ?? 0)) * (p.pedPathLength || pedPath?.length || 1);
          for (let mi = 1; mi < group.size; mi++) {
            const member = group.members[mi];
            if (p.stage === "walkOut" && (p.stageTime ?? 0) < member.exitDelay) {
              continue;
            }
            sampleGroupMemberPose(
              member,
              p.pedX,
              p.pedZ,
              p.pedYaw,
              pedPath,
              leaderDist,
              returning,
              net.boxes ?? null,
              _memberPoseScratch,
            );
            queueCustomer(
              key + ":m" + mi,
              parkToken,
              3,
              member,
              group,
              "parking",
              key,
              p.destination,
              member.ageGroup === "child"
                ? returning
                  ? "Ailesiyle araca dönüyor"
                  : "Ailesiyle yürüyor"
                : activity,
              spent,
              shopSuccess,
              returning,
              true,
              false,
              false,
              _memberPoseScratch.x,
              0,
              _memberPoseScratch.z,
              _memberPoseScratch.yaw,
              true,
              0,
              0,
              0,
              true,
              null,
              displayModel,
              p.fuelLiters || 0,
              p.fuelType || "",
              p.fuelSpentAmount || 0,
              parkLook.paint,
              parkLook.plate || "",
              member.traitLabel || "",
              parkLook.regularVisits > 0 ? `Müdavim (${parkLook.regularVisits}. ziyaret)` : "",
              parkLook.rareId ? (getRareLookDef(parkLook.rareId)?.name ?? "") : "",
            );
          }
        }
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
      const g = guests[v.guestKey ?? v.id];
      if (
        !g.visible ||
        v.phase === "idle" ||
        (v.phase === "arrival" && v.progress <= 0.001 && op.traffic.blocked(v))
      ) {
        continue;
      }
      const { x, y, z } = g.position;
      if (v.id === "market" || v.id === "highwayCafe") {
        const svcToken = v.txId || ("visit:" + v.id);
        const group = resolveCustomerGroup(svcToken, "sedan", {
          sourceKind: "shop",
          allowGroup: false,
          season,
          weather,
          hasLoyalty,
          fallbackKey: "svc:" + v.id,
        });
        const member = group.members[0];
        const returning = v.phase === "exit";
        const shopSuccess = Boolean(v.purchaseSuccess);
        const spent = v.settledAmount || 0;
        const moving = v.phase !== "service";
        const activity =
          v.phase === "service"
            ? v.id === "highwayCafe"
              ? "Kafede sipariş veriyor"
              : "Markette alışveriş yapıyor"
            : returning
              ? v.id === "highwayCafe" && shopSuccess
                ? "Kahvesiyle ayrılıyor"
                : shopSuccess
                  ? "Alışveriş poşetiyle ayrılıyor"
                  : "İstasyondan ayrılıyor"
              : v.id === "highwayCafe"
                ? "Kafeye yürüyor"
                : "Markete yürüyor";
        queueCustomer(
          "svc:" + v.id + ":" + svcToken,
          svcToken,
          1,
          member,
          group,
          "shop",
          null,
          v.id,
          activity,
          spent,
          shopSuccess,
          returning,
          true,
          false,
          false,
          x,
          Math.abs(x) <= 8.45 ? streetLift(z) : 0,
          z,
          g.rotation.y,
          moving && v.trafficFactor !== 0,
          0,
          v.phase === "service" ? 0.55 : 0,
          0,
          false,
          null,
        );
      } else {
        let lift = 0;
        if (v.id === "tireService" && v.phase === "service" && v.serviceTask !== 0 && v.serviceTask !== 2) {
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
        const shopModel =
          v.look?.base ||
          v.vehicleModel ||
          (v.id === "evCharger" ? v.model : v.id === "carWash" ? "suv" : "sedan");
        const isCarWash = v.id === "carWash";
        const isEvCharge = v.id === "evCharger" && v.phase === "service";
        const washProg = isCarWash && v.phase === "service" ? v.progress : -1;
        const washDone = isCarWash && v.phase === "exit";
        // Notice: shadow stays at 0.095 + editLift (NEVER lifts with hydraulic tire lift!)
        const visitLook = resolveVisitLook(v, v.txId, shopModel, "svc");
        const visitToken = visitLook.token;
        drive(
          v.id,
          shopModel,
          x,
          z,
          g.rotation.y,
          0.08 + lift + editLift,
          visitToken,
          moving ? v.journey : null,
          moving, // Headlights ON while approaching/exiting, OFF during bay service
          editLift,
          moving,
          moving ? "driving" : "service",
          isCarWash ? "carWash" : "default",
          0,
          1,
          isEvCharge,
          0,
          -1,
          washProg,
          washDone,
          undefined,
          0.58,
          visitLook,
        );
        if (v.id === "tireService" && v.phase === "service") {
          k.at(x, z, g.rotation.y, editLift);
          if (v.serviceTask === 0 || v.serviceTask === 2) {
            for (let i=0;i<8;i++) {
              const f=i/7;
              k.ball(1+0.78*f,0.35+0.37*f-0.32*Math.sin(pi*f),1.34,0.14,0.085,0.085,v.serviceTask===2?0x34cc90:0xffa739);
            }
          } else if (v.serviceTask !== 4) {
            k.tube(1.55,0.51,1.15,0.79,0.29,0.79,0x212b38,0,0,pi/2);
            k.tube(1.55,0.51,1.15,0.46,0.31,0.46,0xbecbd5,0,0,pi/2);
          }
        }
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
        const heliLook = resolveVisitLook(v, v.id, "helicopter", "extra");
        _fx.paint = heliLook.paint;
        vehicle(
          k,
          "helicopter",
          x + travel * 17,
          z,
          pi * 0.72,
          reduced ? 0 : time * 18,
          detail,
          0.31 + hy + travel * 13,
          _fx,
        );
        if (v.phase === "service" || v.phase === "queued") {
          const heliGroup = resolveCustomerGroup(v.id, "vip", {
            sourceKind: "helipad",
            siteId: "helipad",
            allowGroup: false,
            season,
            weather,
            hasLoyalty,
          });
          queueCustomer(
            "extra:" + v.id + ":vip",
            v.id,
            1,
            heliGroup.members[0],
            heliGroup,
            "helipad",
            null,
            "helipad",
            "VIP helikopter yolcusu",
            0,
            false,
            false,
            true,
            false,
            false,
            x - 2.2,
            hy,
            z + 1,
            0,
            false,
            0,
            0,
            0,
            false,
            null,
            v.model,
            0,
            "",
            0,
            heliLook.paint,
          );
        }
      } else if (id === "greenPark") {
        const [x, z] = pose(id, ...places[id].slice(0, 2));
        const t = v.specialTime;
        const parkGroup = resolveCustomerGroup(v.id, "sedan", {
          sourceKind: "greenPark",
          siteId: "greenPark",
          allowGroup: false,
          season,
          weather,
          hasLoyalty,
        });
        const member = parkGroup.members[0];
        const custId = "extra:" + v.id + ":walk";
        let wx = x - 2 + t * 0.55;
        let wy = 0;
        let wz = z + 2;
        let wyaw = pi / 2;
        let moving = true;
        let benchSlotId = null;
        let activity = "Parkta yürüyüş yapıyor";

        // Optional real bench sitting on placed movable `park_bench` decorations:
        // tracks move.visualPoses & stands up cleanly if bench is moved/removed!
        if (!reduced && cachedBenches.length > 0 && t >= 2.2 && t <= 5.8) {
          const prevAnim = customerAnim.get(custId);
          let chosenBench = null;
          if (
            prevAnim?.benchSlotId &&
            prevAnim.benchRev === layoutRevision
          ) {
            chosenBench = cachedBenches.find(
              (b) => b.slotId === prevAnim.benchSlotId,
            );
          } else if (!prevAnim?.benchSlotId) {
            for (let bi = 0; bi < cachedBenches.length; bi++) {
              const cand = cachedBenches[bi];
              if (occupiedBenchSlots.has(cand.slotId)) continue;
              if (Math.hypot(cand.x - x, cand.z - z) <= 18) {
                chosenBench = cand;
                break;
              }
            }
          }
          if (chosenBench && !occupiedBenchSlots.has(chosenBench.slotId)) {
            occupiedBenchSlots.add(chosenBench.slotId);
            const baseSlot = slots[chosenBench.slotId];
            if (baseSlot) {
              const [bx, bz, byaw, by] = pose(
                chosenBench.slotId,
                baseSlot[0],
                baseSlot[1] + 0.14,
                0,
              );
              wx = bx;
              wy = by;
              wz = bz;
              wyaw = byaw;
              moving = false;
              benchSlotId = chosenBench.slotId;
              activity = "Bankta dinleniyor";
            }
          }
        }
        queueCustomer(
          custId,
          v.id,
          1,
          member,
          parkGroup,
          "greenPark",
          null,
          "greenPark",
          activity,
          0,
          false,
          false,
          true,
          false,
          false,
          wx,
          wy,
          wz,
          wyaw,
          moving,
          0,
          0,
          0,
          false,
          benchSlotId,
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
        const extraLook = resolveVisitLook(v, v.id, v.model, "extra");
        const key = "extra:" + v.id;
        const car = getCar(
          key,
          extraLook.token,
          v.model,
          "default",
          undefined,
          extraLook,
        );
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
        const extraRiderVisible =
          moving || (id !== "diner" && id !== "motel" && id !== "driverRest");
        drive(
          key,
          v.model,
          car.mover.position.x,
          car.mover.position.z,
          car.mover.rotation.y,
          vy,
          extraLook.token,
          moving ? v.journey : null,
          moving || id === "airWater",
          sLift,
          moving,
          moving ? "driving" : id === "motel" || id === "driverRest" ? "parked" : "service",
          "default",
          0,
          1,
          false,
          0,
          -1,
          -1,
          false,
          undefined,
          0.58,
          extraLook,
          extraRiderVisible,
        );
        if (id === "detailGarage" && v.phase === "service") {
          k.at(car.mover.position.x,car.mover.position.z,car.mover.rotation.y,vy);
          const sweep=s.settings.reduceMotion?0:Math.sin((s.serviceCenter?.vipProgress||0)*pi*4);
          for(const side of [-1,1]){
            k.box(side*1.4,1.14,0,0.07,0.09,3.6,0xb9fafa);
            k.box(side*1.4,1.58,0,0.07,0.09,3.6,0xfff8c0);
          }
          k.tube(1.02,0.91,sweep,0.42,0.15,0.42,0xf3f0d1,0,0,pi/2);
          k.box(1.18,0.91,sweep,0.25,0.24,0.36,0xee7845);
        }
        // Real Air & Water customer exiting car, checking unit & tire, and returning to car.
        if (id === "airWater" && v.phase === "service" && v.customer?.visible) {
          const c = v.customer;
          const [ox, oz] = places.airWater;
          const [cx, cz, cyaw, cy] = pose(
            "airWater",
            ox + c.localX,
            oz + c.localZ,
            c.localYaw,
          );
          const awGroup = resolveCustomerGroup(v.id, v.model, {
            sourceKind: "airWater",
            siteId: "airWater",
            bodyId: extraLook.bodyId,
            allowGroup: false,
            season,
            weather,
            hasLoyalty,
          });
          queueCustomer(
            "extra:" + v.id + ":aw",
            v.id,
            1,
            awGroup.members[0],
            awGroup,
            "airWater",
            "extra:" + v.id,
            "airWater",
            c.subPhase === "checkTire"
              ? "Lastik basıncını kontrol ediyor"
              : c.subPhase === "checkUnit"
                ? "Hava-Su ünitesini kullanıyor"
                : "Hava-Su istasyonunda",
            0,
            false,
            c.subPhase === "returnCar",
            true,
            v.model === "motorcycle",
            false,
            cx,
            cy,
            cz,
            cyaw,
            c.moving,
            c.crouch,
            c.work,
            c.work > 0.05 && !reduced ? Math.sin(time * 7.2) : 0,
            false,
            null,
            extraLook.bodyId || v.model,
            0,
            "",
            0,
            extraLook.paint,
          );
        }
      }
    }

    const checkoutDay = s.lastDawnCheckoutDay ?? -1;
    if (lastMotelCheckoutDay !== undefined && checkoutDay !== lastMotelCheckoutDay) {
      motelLooks.fill(null);
    }
    lastMotelCheckoutDay = checkoutDay;
    const motelSlotsActive =
      s.motelGuestsCheckedIn && !net?.pendingPlacement?.has("motel")
        ? Math.min(3, Math.max(0, Math.floor(s.motelGuestsCheckedIn)))
        : 0;
    for (let i = motelSlotsActive; i < motelLooks.length; i++) {
      motelLooks[i] = null;
    }
    for (let i = 0; i < motelSlotsActive; i++) {
      let innLook = motelLooks[i];
      if (!innLook) {
        innLook = makeLook(nextVisitToken("inn"), "sedan");
        motelLooks[i] = innLook;
      }
      const [mx, mz, myaw, my] = pose("motel", 39.6, -21 + i * 3, pi * 0.5);
      drive(
        "inn" + i,
        "sedan",
        mx,
        mz,
        myaw,
        0.12 + my,
        innLook.token,
        null,
        false,
        my,
        false,
        "parked",
        "default",
        0,
        1,
        false,
        0,
        -1,
        -1,
        false,
        undefined,
        0.58,
        innLook,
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
    staff(k, jobs, op, visits, dt, reduced, detail, move, net, cachedBenches, occupiedBenchSlots, poses, render.staff);
    if (!reduced && s.started) {
      sampleRoadTraffic(time, roadCars);
      for (const car of roadCars) {
        const d = car.direction;
        const roadKey = "road" + d;
        const prevPose = poses.get(roadKey);
        const ambLook =
          prevPose?.look &&
          prevPose.token === normalizeVisualToken(car.token) &&
          prevPose.modelId === car.model
            ? prevPose.look
            : makeAmbientLook(car.token, car.model);
        drive(
          roadKey,
          car.model,
          d * 1.26,
          car.z,
          d > 0 ? 0 : pi,
          0.075,
          car.token,
          null,
          true,
          0,
          true,
          "driving",
          "default",
          0,
          1,
          false,
          0,
          -1,
          -1,
          false,
          undefined,
          0.58,
          ambLook,
          true,
        );
      }
    }

    // Prune stale vehicle poses BEFORE customer yield checks so departed vehicles never trigger a 1-frame ghost yield.
    for (const [key, car] of poses.entries()) {
      if (!activeKeys.has(key)) {
        if (car?.plate) releasePlate(car.plate);
        poses.delete(key);
      }
    }

    // Render prioritized living customers up to strict MAX_VISIBLE_CUSTOMERS = 16 cap
    // (deterministic order: priority 1 leaders -> priority 2 selected -> priority 3 companions).
    activeCustomerRecords.length = 0;
    if (custCount > 0) {
      for (let i = 0; i < custCount; i++) _custSorted[i] = _custQueue[i];
      for (let i = 1; i < custCount; i++) {
        const cur = _custSorted[i];
        let j = i - 1;
        while (
          j >= 0 &&
          (_custSorted[j].priority > cur.priority ||
            (_custSorted[j].priority === cur.priority &&
              _custSorted[j].order > cur.order))
        ) {
          _custSorted[j + 1] = _custSorted[j];
          j--;
        }
        _custSorted[j + 1] = cur;
      }

      const drawLimit = Math.min(custCount, MAX_VISIBLE_CUSTOMERS);
      const staffWorkers = op.staffTasks?.workers;
      yieldingGroups.clear();

      for (let i = 0; i < drawLimit; i++) {
        const item = _custSorted[i];
        let cs = customerAnim.get(item.id);
        if (!cs) {
          cs = {
            x: item.x,
            z: item.z,
            yaw: item.yaw,
            stepDist: 0,
            lastLayoutRev: layoutRevision,
            benchSlotId: item.benchSlotId,
            benchRev: item.benchSlotId ? layoutRevision : -1,
            yieldElapsed: 0,
            yieldCooldown: 0,
            init: false,
          };
          customerAnim.set(item.id, cs);
        }

        const layoutJumped = cs.init && cs.lastLayoutRev !== layoutRevision;
        cs.lastLayoutRev = layoutRevision;

        if (item.benchSlotId) {
          cs.benchSlotId = item.benchSlotId;
          cs.benchRev = layoutRevision;
        } else {
          cs.benchSlotId = null;
          cs.benchRev = -1;
        }

        if (cs.yieldCooldown > 0 && stepDt > 0) {
          cs.yieldCooldown = Math.max(0, cs.yieldCooldown - stepDt);
        }

        const checkX = cs.init && !layoutJumped ? cs.x : item.x;
        const checkZ = cs.init && !layoutJumped ? cs.z : item.z;
        const leaderYielding =
          !item.member.isLeader && yieldingGroups.has(item.group.groupId);
        let yielding =
          !item.benchSlotId &&
          !layoutJumped &&
          cs.yieldCooldown <= 0 &&
          (leaderYielding ||
            (item.moving && checkVehicleYield(checkX, checkZ, poses)));

        if (yielding) {
          if (stepDt > 0) cs.yieldElapsed += stepDt;
          if (cs.yieldElapsed >= MAX_PEDESTRIAN_YIELD_SEC) {
            // Deadlock protection: release yield cleanly after max wait with cooldown.
            yielding = false;
            cs.yieldElapsed = 0;
            cs.yieldCooldown = PEDESTRIAN_YIELD_COOLDOWN_SEC;
          } else if (item.member.isLeader) {
            yieldingGroups.add(item.group.groupId);
          }
        } else {
          cs.yieldElapsed = 0;
        }

        let actuallyMoving = false;
        if (!cs.init || layoutJumped || item.benchSlotId) {
          cs.x = item.x;
          cs.z = item.z;
          cs.yaw = item.yaw;
        } else if (yielding) {
          // Hold actual world position strictly fixed while yielding to approaching vehicle.
          if (stepDt > 0) {
            cs.yaw = dampAngle(cs.yaw, item.yaw, 7.0, stepDt);
          }
        } else {
          const dx = item.x - cs.x;
          const dz = item.z - cs.z;
          const dist = Math.hypot(dx, dz);
          if (stepDt > 0 && dist > 0.0005) {
            // Smooth bounded walk/catch-up after yielding (zero forward teleport jump).
            const maxStep = Math.max(0.04, stepDt * 2.55);
            const step = Math.min(dist, maxStep);
            if (step >= dist - 1e-5) {
              cs.x = item.x;
              cs.z = item.z;
            } else {
              const frac = step / dist;
              cs.x += dx * frac;
              cs.z += dz * frac;
            }
            if (item.moving || dist > 0.04) {
              actuallyMoving = true;
              cs.stepDist += step;
              const dirYaw = Math.atan2(dx, dz);
              cs.yaw = dampAngle(cs.yaw, dirYaw, 10.5, stepDt);
            } else {
              cs.yaw = dampAngle(cs.yaw, item.yaw, 9.0, stepDt);
            }
          } else if (stepDt > 0) {
            cs.yaw = dampAngle(cs.yaw, item.yaw, 9.0, stepDt);
          }
        }
        cs.init = true;

        const drawX = cs.x;
        const drawZ = cs.z;

        let nearStaff = false;
        if (
          !actuallyMoving &&
          !item.benchSlotId &&
          item.member.profileId === "regular" &&
          staffWorkers &&
          staffWorkers.size > 0
        ) {
          for (const w of staffWorkers.values()) {
            const [swx, swz] = w.worldSpace
              ? [w.x, w.z]
              : pose(w.targetId, w.x, w.z, w.yaw);
            const sdx = swx - drawX;
            const sdz = swz - drawZ;
            if (sdx * sdx + sdz * sdz < 12.25) {
              nearStaff = true;
              break;
            }
          }
        }

        const hasCoffee =
          item.returning &&
          item.purchaseSuccess &&
          item.destination === "highwayCafe" &&
          item.member.isLeader &&
          item.member.ageGroup !== "child";

        let micro = evaluateMicroBehavior(item.member, {
          moving: actuallyMoving,
          reduced,
          time,
          hasCoffee,
          nearCompanion: item.nearCompanion,
          nearStaff,
          seated: Boolean(item.benchSlotId),
          evWaiting: item.evWaiting,
        });
        if (micro === "none" && lod >= 1 && !reduced) {
          micro = gestureAt(
            actuallyMoving ? (item.returning ? "walkBack" : "walkOut") : "idle",
            { profile: item.member.profileId, id: item.member.traitId },
            time + item.member.phaseSeed * 12,
            reduced,
            { lod, vehicleStopped: !actuallyMoving, sideClear: true, season },
          );
        }

        resolveCarriedItems(
          item.member,
          {
            destination: item.destination,
            purchaseSuccess: item.purchaseSuccess,
            returning: item.returning,
            raining,
            outdoors: item.outdoors,
            isBiker: item.isBiker,
            microAction: micro,
          },
          _carryScratch,
        );

        const gaitTarget = actuallyMoving && !reduced ? 1 : 0;
        cs.gait = reduced || layoutJumped || item.benchSlotId ? 0 :
          (cs.gait ?? 0) + (gaitTarget - (cs.gait ?? 0)) * (1 - Math.exp(-14 * stepDt));
        const phase = cs.stepDist * item.member.strideFreq + item.member.phaseSeed * 6.28;
        const stride = Math.sin(phase) * item.member.strideAmp * cs.gait;
        _custDrawState.swing = -Math.cos(phase) * cs.gait;

        if (bin && _carryScratch.right === "coffee_cup") {
          const distance=Math.hypot(drawX-bin[0],drawZ-bin[1]);
          if(!cs.discarded && distance<1.05){
            cs.discarded=true;
            cs.discardTime=time;
          }
          if(cs.discarded){
            if(!reduced && time-cs.discardTime<.28) micro="discard";
            else {
              _carryScratch.right="none";
              _carryScratch.primary=_carryScratch.left;
              if(micro==="sip_coffee")micro="none";
            }
          }
        }
        _custDrawState.y = item.y;
        _custDrawState.crouch = item.crouch;
        _custDrawState.work = item.work;
        _custDrawState.workWave = item.workWave;
        _custDrawState.micro = micro;
        _custDrawState.microPhase = time + item.member.phaseSeed * 6.28;
        _custDrawState.reduced = reduced;
        _custDrawState.leftItem = _carryScratch.left;
        _custDrawState.rightItem = _carryScratch.right;
        _custDrawState.brandHex = brandHex;

        customerPerson(
          k,
          drawX,
          drawZ,
          cs.yaw,
          stride,
          lod,
          item.member,
          _custDrawState,
        );

        // Zero-alloc reusable runtime metadata record for Paket 9B.2 Inspection Card & hit-testing
        const rec = recordPool[i];
        rec.id = item.id;
        rec.token = item.token;
        rec.name = item.member.name;
        rec.profileId = item.member.profileId;
        rec.profileLabel = item.member.profileLabel;
        rec.ageGroup = item.member.ageGroup;
        rec.isLeader = item.member.isLeader;
        rec.groupId = item.group.groupId;
        rec.groupSize = item.group.size;
        rec.memberIndex = item.member.memberIndex;
        rec.sourceKind = item.sourceKind;
        rec.linkedVehicleKey = item.linkedVehicleKey;
        rec.vehicleModel = item.vehicleModel;
        rec.vehicleColorHex = item.vehicleColorHex;
        rec.plate = item.plate;
        rec.traitLabel = item.traitLabel;
        rec.regularBadge = item.regularBadge;
        rec.rareLabel = item.rareLabel;
        rec.destination = item.destination;
        rec.activity = yielding ? "Araca yol veriyor" : item.activity;
        rec.spentAmount = item.spentAmount;
        rec.purchaseSuccess = item.purchaseSuccess;
        rec.fuelLiters = item.fuelLiters;
        rec.fuelType = item.fuelType;
        rec.fuelSpentAmount = item.fuelSpentAmount;
        rec.carrying = _carryScratch.primary;
        rec.leftItem = _carryScratch.left;
        rec.rightItem = _carryScratch.right;
        rec.micro = micro;
        rec.benchSlotId = item.benchSlotId;
        rec.x = drawX;
        rec.y = item.y;
        rec.z = drawZ;
        rec.yaw = cs.yaw;
        rec.height = item.member.height;
        activeCustomerRecords.push(rec);
      }
    }

    // Prune stale customer runtime entries for actors that left the scene (zero leaks).
    for (const cid of customerAnim.keys()) {
      if (!activeCustomerIds.has(cid)) customerAnim.delete(cid);
    }

    if (nightFx) nightFx.endHeadlights();
    if(bin && detail){
      k.at(...bin);
      k.tube(0,.5,0,.45,.84,.45,0x35574f);
      k.tube(0,.935,0,.49,.08,.49,0x192e30);
    }
    if (detail) weatherDetails(k,poses,s,season,raining,time,reduced,pose,isNight);
    // Keep overflow shop visitors visible with the low-detail rig, even when
    // all interactive customer slots are occupied by nearer customers.
    if (custCount > MAX_VISIBLE_CUSTOMERS) {
      const counts = k.counts?.();
      const room = counts ? Math.min(Math.floor((3200 - counts[0]) / 20),
        900 - counts[2], Math.floor((420 - counts[3]) / 5)) : 0;
      let drawn = 0;
      for (let i = MAX_VISIBLE_CUSTOMERS; i < custCount && drawn < room; i++) {
        const item = _custSorted[i];
        if (item.sourceKind !== "shop") continue;
        const stride = item.moving && !reduced ? Math.sin(time * 8 + i) * 0.36 : 0;
        customerPerson(k, item.x, item.z, item.yaw, stride, 0, item.member, { y: item.y, reduced });
        drawn++;
      }
    }
    // Passing pedestrians use the existing instanced geometry and never enter the shop queue.
    if (op.streetGroups) {
      const counts = k.counts?.();
      let budget = counts ? Math.min(Math.floor((3200 - counts[0]) / 28),
        900 - counts[2], Math.floor((420 - counts[3]) / 6)) : 12;
      for (const g of op.streetGroups) {
        if (Math.abs(g.z) > 145 || g.members.length > budget) continue;
        budget -= g.members.length;
        for (let i = 0; i < g.members.length; i++) {
          const m = g.members[i];
          const z = g.z - g.dir * i * 0.86;
          const phase = g.distance * m.strideFreq + m.phaseSeed * 6.28;
          const walking = g.moving && !reduced;
          const x = sidewalkX(g.side, z, op.streetBoard);
          const dx = sidewalkX(g.side, z + 0.3 * g.dir, op.streetBoard) - x;
          customerPerson(k, x + g.dir * 0.29, z, Math.atan2(dx, 0.3 * g.dir),
            walking ? Math.sin(phase) * m.strideAmp : 0, Math.min(lod, 1), m, {
              y: streetLift(z), swing: walking ? -Math.cos(phase) : 0, reduced,
            });
        }
      }
    }
    k.end();
  };
  render.staff = [];
  render.poses = poses;
  render.customers = activeCustomerRecords;
  render.customerStates = customerAnim;
  render.setSelectedCustomerId = (id) => {
    selectedCustomerId = id ?? null;
  };
  render.clearTransient = () => {
    poses.clear();
    customerAnim.clear();
    motelLooks.fill(null);
    lastMotelCheckoutDay = undefined;
    resetActivePlates();
  };
  return render;
}
