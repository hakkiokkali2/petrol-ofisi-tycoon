import { transform } from "./layout";
import { LANES } from "./sites";
import { connection } from "./staff";
import { destination } from "./walkways";
import { dampAngle } from "./motion.js";
const ink = 0x223340,
  cream = 0xfff3de,
  skin = 0xd69769;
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
) {
  const { box: b, ball, tube: t } = k,
    c = shirts[role] ?? 0x5588a7;
  k.at(x, z, yaw, 0.08);
  // Shadow sits cleanly on the 0.095 shadow layer (0.08 + 0.015) — zero Z-fighting.
  t(0, 0.015, 0, 0.78, 0.016, 0.54, 0x666a60);
  for (const s of [-1, 1]) {
    b(
      s * 0.122,
      0.43,
      -stride * s * 0.17,
      0.194,
      0.76,
      0.236,
      ink,
      -stride * s * 0.49,
    );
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
    b(
      s * 0.316,
      1.128,
      0.19 * work + s * stride * 0.12,
      0.145,
      0.573,
      0.21,
      c,
      -work * 1.06 - stride * s * 0.43,
    );
    if (detail)
      b(
        s * 0.316,
        0.841 + work * 0.14,
        0.42 * work + s * stride * 0.22,
        0.144,
        0.18,
        0.146,
        skin,
      );
  }
  b(0, 1.093, 0, 0.5, 0.69, 0.33, c);
  // Distinct role uniform stripe / apron / vest cues readable from isometric distance
  b(
    0,
    1.16,
    0,
    0.515,
    0.085,
    0.346,
    role === "attendant" || role === "technician"
      ? 0xf4c44e
      : role === "security"
        ? 0xc6d0d8
        : cream,
  );
  if (role === "cashier" || role === "barista" || role === "detailer") {
    b(0, 0.88, 0.175, 0.42, 0.44, 0.03, role === "barista" ? 0x4d3426 : cream);
  }
  if (role === "manager") {
    b(0, 1.12, 0.176, 0.09, 0.42, 0.03, 0xbe3a32);
  }
  ball(0, 1.633, 0, 0.45, 0.48, 0.448, skin);
  t(0, 1.79, 0, 0.49, 0.158, 0.49, role ? c : ink);
  if (detail) {
    b(0, 1.745, 0.19, 0.412, 0.05, 0.28, role ? c : ink);
    b(0.126, 1.31, 0.175, 0.107, 0.085, 0.02, level > 1 ? 0xffcd47 : cream);
    for (const s of [-1, 1])
      b(s * 0.089, 1.622, 0.207, 0.033, 0.048, 0.027, ink);
  }
  if (role === "technician")
    b(-0.39, 0.69, 0.36 * work, 0.24, 0.32, 0.49, 0xd44b32);
  if (role === "warehouseClerk") b(0, 1.015, 0.494, 0.65, 0.47, 0.55, 0xc1874a);
  if (role === "barista" && work) t(0.32, 1.12, 0.45, 0.17, 0.225, 0.17, cream);
}
export function crew() {
  const people = new Map();
  let lastTime = 0;
  return function draw(k, jobs, op, visits, dt, reduced, detail) {
    if (op.time < lastTime) people.clear();
    lastTime = op.time;
    for (const id of people.keys())
      if (!jobs.some((j) => j.id === id)) people.delete(id);
    for (const job of jobs) {
      const target = destination(job, op, visits);
      const p = people.get(job.id) ?? { ...target, step: 0 };
      people.set(job.id, p);
      let { x, z } = target;
      // Route around the pump body and its rear column.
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
        move = Math.min(dt * (job.role === "attendant" ? 3.4 : 2.4), d);
      if (d > 0.001) {
        p.x += (move * dx) / d;
        p.z += (move * dz) / d;
        p.step += move * 5.2;
      }
      const walking = d > 0.07;
      const targetYaw = walking ? Math.atan2(dx, dz) : target.yaw;
      p.yaw = dampAngle(p.yaw, targetYaw, 9.5, Math.max(0.016, dt || 0.016));
      const yaw = p.yaw;
      const working = target.work && !walking;
      const id = {
        attendant: "pump" + job.island,
        technician:
          op.broken >= 0 ? "pump" + op.broken : op.spill ? "pump0" : "office",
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
      const m = op.state.layout3d?.current.moves ?? {};
      person(
        k,
        job.role,
        ...transform(m, id, p.x, p.z, yaw),
        walking && !reduced && detail ? Math.sin(p.step) : 0,
        working ? (reduced ? 1 : 0.91 + 0.09 * Math.sin(op.time * 5)) : 0,
        job.level,
        detail,
      );
      if (!op.state.editing3d && working && job.lane !== undefined) {
        const amount = op.bays[job.lane].progress;
        const attach = reduced
          ? 1
          : Math.min(1, 0.12 + amount * 12, (1 - amount) * 13);
        const q = connection(job.lane);
        q.capX = q.pumpX + (q.capX - q.pumpX) * attach;
        q.z = q.pumpZ + (q.z - q.pumpZ) * attach;
        k.at(...transform(m, id, 0, 0));
        k.box(q.capX, 0.94, q.z, 0.26, 0.13, 0.11, ink);
        k.box(q.capX - q.side * 0.14, 0.85, q.z, 0.11, 0.21, 0.11, 0xc73c30);
        // Sagging hose, in pump-local coordinates.
        const run = Math.hypot(q.capX - q.pumpX, q.z - q.pumpZ);
        k.at(
          ...transform(
            m,
            id,
            q.pumpX,
            q.pumpZ,
            Math.atan2(q.capX - q.pumpX, q.z - q.pumpZ),
          ),
        );
        let h = 1.34;
        for (let i = 1; i <= 6; i++) {
          const f = i / 6,
            next = 1.34 - 0.51 * f - 0.47 * Math.sin(Math.PI * f);
          k.box(
            0,
            (h + next) / 2,
            (run * (i - 0.5)) / 6,
            0.07,
            0.07,
            Math.hypot(run / 6, next - h) + 0.02,
            ink,
            Math.atan2(h - next, run / 6),
          );
          h = next;
        }
      }
    }
  };
}
