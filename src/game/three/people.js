import { transform } from "./layout";
import { LANES } from "./sites";
import { connection } from "./staff";
import { destination } from "./walkways";
import { dampAngle } from "./motion.js";

const ink = 0x223340,
  cream = 0xfff3de,
  skin = 0xd69769,
  steel = 0x9ba6b0,
  clothBlue = 0x6cb0c7,
  cardboard = 0xc1874a,
  spongeGold = 0xe9b949,
  trayBrown = 0x5c3c29;

const shirts = {
  attendant: 0xcd3b34,
  technician: 0xe68928,
  cashier: 0x2f8f78,
  security: 0x273c63,
  manager: 0x3b444d,
  detailer: 0x3684ab,
  barista: 0x8a583f,
  valet: 0x7d3650,
  warehouseClerk: 0x627c44,
};

export function person(
  k,
  role,
  x,
  z,
  yaw,
  stride = 0,
  work = 0,
  level = 1,
  detail = true,
  pose = null,
) {
  const { box: b, ball, tube: t } = k,
    c = (pose?.shirtColor ?? shirts[role]) ?? 0x5588a7;
  const liftY = pose?.y ?? 0;
  const crouch = Math.max(0, Math.min(1, pose?.crouch ?? 0));
  const lean = Math.max(0, Math.min(1, pose?.lean ?? 0));
  const tool = pose?.tool ?? "none";
  const wave = pose?.workWave ?? 0;
  const drop = crouch * 0.25;
  const torsoZ = lean * 0.09 + crouch * 0.06;

  k.at(x, z, yaw, 0.08 + liftY);
  // Shadow sits cleanly on the 0.095 shadow layer (0.08 + 0.015) — zero Z-fighting.
  t(0, 0.015, 0, 0.78, 0.016, 0.54, 0x666a60);

  // Legs & arms ALWAYS animate with stride (even in distant camera / battery mode; reduced is handled by caller).
  for (const s of [-1, 1]) {
    const legPitch = -stride * s * 0.49 + crouch * 0.42;
    const legZ = -stride * s * 0.17 - crouch * 0.08;
    b(s * 0.122, 0.43 - drop * 0.45, legZ, 0.194, 0.76 - drop * 0.5, 0.236, ink, legPitch);
    if (detail)
      b(
        s * 0.122,
        0.085,
        0.05 - stride * s * 0.34,
        0.205,
        0.143,
        0.36,
        0x232633,
      );
    const armWave = work > 0.05 ? wave * (s > 0 ? 0.38 : -0.22) : 0;
    const armPitch = -work * 1.08 + armWave - lean * 0.25 - stride * s * 0.44;
    const armZ = torsoZ + 0.22 * work + s * stride * 0.12;
    b(
      s * 0.316,
      1.128 - drop,
      armZ,
      0.145,
      0.573,
      0.21,
      c,
      armPitch,
    );
    if (detail)
      b(
        s * 0.316,
        0.841 - drop + work * 0.16,
        torsoZ + 0.44 * work + s * stride * 0.22,
        0.144,
        0.18,
        0.146,
        skin,
      );
  }

  // Torso with subtle work lean
  b(0, 1.093 - drop, torsoZ, 0.5, 0.69, 0.33, c, lean * 0.22 + crouch * 0.24);
  // Distinct role uniform stripe / apron / vest cues readable from isometric distance
  b(
    0,
    1.16 - drop,
    torsoZ,
    0.515,
    0.085,
    0.346,
    role === "attendant" || role === "technician"
      ? 0xf4c44e
      : role === "security"
        ? 0xc6d0d8
        : cream,
    lean * 0.22 + crouch * 0.24,
  );
  if (role === "cashier" || role === "barista" || role === "detailer") {
    b(
      0,
      0.88 - drop,
      torsoZ + 0.175,
      0.42,
      0.44,
      0.03,
      role === "barista" ? 0x4d3426 : cream,
    );
  }
  if (role === "manager") {
    b(0, 1.12 - drop, torsoZ + 0.176, 0.09, 0.42, 0.03, 0xbe3a32);
  }
  ball(0, 1.633 - drop, torsoZ * 1.1, 0.45, 0.48, 0.448, skin);
  t(0, 1.79 - drop, torsoZ * 1.1, 0.49, 0.158, 0.49, role ? c : ink);
  if (detail) {
    b(0, 1.745 - drop, torsoZ * 1.1 + 0.19, 0.412, 0.05, 0.28, role ? c : ink);
    b(
      0.126,
      1.31 - drop,
      torsoZ + 0.175,
      0.107,
      0.085,
      0.02,
      level > 1 ? 0xffcd47 : cream,
    );
    for (const s of [-1, 1])
      b(s * 0.089, 1.622 - drop, torsoZ * 1.1 + 0.207, 0.033, 0.048, 0.027, ink);
  }

  // Compact single-primitive role tools (reuses existing kit.js instanced boxes — zero extra geometries)
  const handY = 0.92 - drop + work * 0.16;
  const handZ = torsoZ + 0.46 * Math.max(0.45, work);
  if (tool === "box" || (role === "warehouseClerk" && tool === "none")) {
    b(0, 1.015 - drop, torsoZ + 0.49, 0.6, 0.44, 0.5, cardboard);
  } else if (tool === "wrench") {
    b(0.32, handY, handZ + 0.08, 0.07, 0.08, 0.42, steel, wave * 0.5);
  } else if (tool === "cloth") {
    b(0.3, handY, handZ + 0.06, 0.2, 0.05, 0.2, clothBlue, 0, wave * 0.6);
  } else if (tool === "sponge") {
    b(0.3, handY, handZ + 0.06, 0.22, 0.1, 0.18, spongeGold, 0, wave * 0.6);
  } else if (tool === "tray") {
    b(0.28, handY + 0.12, handZ, 0.34, 0.04, 0.26, trayBrown);
    if (detail) t(0.28, handY + 0.22, handZ, 0.12, 0.16, 0.12, cream);
  } else if (tool === "clipboard") {
    b(0.28, handY + 0.06, handZ, 0.24, 0.3, 0.03, cream, -0.45);
  } else if (tool === "scanner") {
    b(0.3, handY + 0.04, handZ + 0.06, 0.09, 0.14, 0.2, ink, -0.3 + wave * 0.35);
  } else if (role === "technician") {
    b(-0.39, 0.69 - drop, 0.36 * work, 0.24, 0.32, 0.49, 0xd44b32);
  }
}

export function crew() {
  const fallbackPeople = new Map();
  let lastTime = 0;

  return function draw(k, jobs, op, visits, dt, reduced, detail, move) {
    if (op.time < lastTime) fallbackPeople.clear();
    lastTime = op.time;
    const m = op.state.layout3d?.current.moves ?? {};
    const poseAt = (id, x, z, yaw = 0) =>
      move?.transformPoint
        ? move.transformPoint(m, id, x, z, yaw)
        : [...transform(m, id, x, z, yaw), 0];

    const engine = op.staffTasks;
    const useEngine = Boolean(engine && engine.workers.size > 0);

    if (useEngine) {
      for (const job of jobs) {
        const w = engine.get(job.id);
        if (!w) continue;
        const [wx, wz, wyaw, wy] = w.worldSpace
          ? [w.x, w.z, w.yaw, 0]
          : poseAt(w.targetId, w.x, w.z, w.yaw);
        const stride = w.moving && !reduced ? Math.sin(w.stepDist * 5.2) : 0;
        const isActiveWork =
          !w.moving &&
          (w.phase === "working" || w.phase === "prepare" || w.phase === "finish");
        const workAmt = isActiveWork ? Math.max(0.35, w.workIntensity) : 0;
        const workWave =
          isActiveWork && !reduced
            ? Math.sin(op.time * 6.8 + w.phaseOffset)
            : 0;

        person(k, w.role, wx, wz, wyaw, stride, workAmt, w.level, detail, {
          y: wy,
          crouch: w.crouch,
          lean: w.lean,
          tool: w.tool,
          workWave,
        });

        // Vehicle-aware adaptive-LOD fueling hose + low-cost pump-side progress gauge
        if (
          w.role === "attendant" &&
          w.lane !== undefined &&
          w.hoseAttach > 0.03
        ) {
          const b = op.bays[w.lane];
          if (b && b.phase === "fill") {
            const attach = reduced ? 1 : w.hoseAttach;
            const pumpId = "pump" + b.pump;
            const q = connection(w.lane, b.vehicleModel);
            const tipX = q.pumpX + (q.capX - q.pumpX) * attach;
            const tipZ = q.pumpZ + (q.z - q.pumpZ) * attach;

            const [tx, tz, tyaw, ty] = poseAt(pumpId, tipX, tipZ, 0);
            k.at(tx, tz, tyaw, ty);
            k.box(0, 0.94, 0, 0.26, 0.13, 0.11, ink);
            k.box(-q.side * 0.14, 0.85, 0, 0.11, 0.21, 0.11, 0xc73c30);

            const run = Math.hypot(tipX - q.pumpX, tipZ - q.pumpZ);
            const hoseYaw = Math.atan2(tipX - q.pumpX, tipZ - q.pumpZ);
            const [px, pz, pyaw, py] = poseAt(pumpId, q.pumpX, q.pumpZ, hoseYaw);
            k.at(px, pz, pyaw, py);
            // Adaptive LOD: 5 smooth catenary segments close-up, 3 lightweight segments distant/battery.
            const segs = detail ? 5 : 3;
            let h = 1.34;
            for (let i = 1; i <= segs; i++) {
              const f = i / segs;
              const nextH = 1.34 - 0.51 * f - 0.44 * Math.sin(Math.PI * f);
              k.box(
                0,
                (h + nextH) / 2,
                (run * (i - 0.5)) / segs,
                0.068,
                0.068,
                Math.hypot(run / segs, nextH - h) + 0.02,
                ink,
                Math.atan2(h - nextH, run / segs),
              );
              h = nextH;
            }

            // Compact pump-side fill progress indicator (1 single box on dispenser meter face)
            const [gx, gz, gyaw, gy] = poseAt(pumpId, q.pumpX + q.side * 0.05, q.pumpZ, 0);
            k.at(gx, gz, gyaw, gy);
            const fillW = Math.max(0.08, 0.52 * b.progress);
            k.box(0, 1.88, 0, 0.04, 0.1, fillW, b.boosted ? 0xf5be41 : 0x2ec47b);
          }
        }
      }
      return;
    }

    // Legacy fallback when animate() is invoked in isolated tests without stepping StaffTaskEngine.
    for (const id of fallbackPeople.keys())
      if (!jobs.some((j) => j.id === id)) fallbackPeople.delete(id);
    for (const job of jobs) {
      const target = destination(job, op, visits);
      const p = fallbackPeople.get(job.id) ?? { ...target, step: 0 };
      fallbackPeople.set(job.id, p);
      let { x, z } = target;
      if (job.role === "attendant") {
        const site = LANES[job.island ?? job.slot],
          front = site.z + 1.82 * site.direction;
        if ((x - site.x) * (p.x - site.x) < 0 && Math.abs(p.z - front) > 0.05) {
          x = p.x;
          z = front;
        } else if (Math.abs(x - p.x) > 0.25 && Math.abs(p.z - front) <= 0.05)
          z = front;
      }
      const dx = x - p.x,
        dz = z - p.z,
        d = Math.hypot(dx, dz),
        moveStep = Math.min(dt * (job.role === "attendant" ? 3.4 : 2.4), d);
      if (d > 0.001) {
        p.x += (moveStep * dx) / d;
        p.z += (moveStep * dz) / d;
        p.step += moveStep * 5.2;
      }
      const walking = d > 0.07;
      const targetYaw = walking ? Math.atan2(dx, dz) : target.yaw;
      p.yaw = dampAngle(p.yaw, targetYaw, 9.5, Math.max(0.016, dt || 0.016));
      const working = target.work && !walking;
      const id = {
        attendant: "pump" + job.island,
        technician:
          op.broken >= 0
            ? "pump" + op.broken
            : op.spill
              ? "pump0"
              : op.state.facilities.tireService &&
                  visits.some((v) => v.id === "tireService" && v.phase === "service")
                ? "tireService"
                : "office",
        security: op.thief >= 0 ? "pump" + op.bays[op.thief].pump : "market",
        valet: "parkingLot",
        cashier: "market",
        detailer:
          op.state.rearFacilities.detailGarage &&
          (job.slot || !op.state.facilities.carWash)
            ? "detailGarage"
            : "carWash",
        warehouseClerk: "depot",
        barista: op.state.facilities.highwayCafe ? "highwayCafe" : "market",
        manager: "office",
      }[job.role];
      const [wx, wz, wyaw, wy] = poseAt(id, p.x, p.z, p.yaw);
      person(
        k,
        job.role,
        wx,
        wz,
        wyaw,
        walking && !reduced ? Math.sin(p.step) : 0,
        working ? 0.9 : 0,
        job.level,
        detail,
        { y: wy, workWave: working && !reduced ? Math.sin(op.time * 6.5) : 0 },
      );
    }
  };
}
