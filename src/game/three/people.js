import { isInLockedLand } from "./landParcels.js";
import { roadConflict } from "./ambientTraffic.js";
import { StaffPresence } from "./staffPresence";
import { checkVehicleYield } from "./customers.js";
import { staffRecord } from "./staffCard";
import { transform, slots } from "./layout";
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

// Connect hip, knee and ankle in the character's local YZ plane.
function walkingLeg(box, x, hip, ankle, reach, lift, width, depth, color) {
  const kneeY = (hip + ankle) / 2;
  const kneeZ = reach * 0.5 + lift * 1.35 + 0.026;
  const segment = (y, z, dy, dz) => box(x, y - dy / 2, z + dz / 2,
    width, Math.hypot(dy, dz) + 0.025, depth, color, -Math.atan2(dz, dy));
  segment(hip, 0, hip - kneeY, kneeZ);
  segment(kneeY, kneeZ, kneeY - ankle, reach - kneeZ);
}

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
  const drop = pose?.seated ? 0.34 : crouch * 0.25;
  const torsoZ = lean * 0.09 + crouch * 0.06;

  k.at(x, z, yaw, 0.08 + liftY);
  // Shadow sits cleanly on the 0.095 shadow layer (0.08 + 0.015) — zero Z-fighting.
  t(0, 0.015, 0, 0.78, 0.016, 0.54, 0x666a60);

  // Legs & arms ALWAYS animate with stride (even in distant camera / battery mode; reduced is handled by caller).
  for (const s of [-1, 1]) {
    const reach = !stride ? 0 : stride * s * (role === 'attendant' ? 0.255 : 0.3);
    const lift = Math.max(0, s * (pose?.swing ?? 0)) * 0.105;
    const legPitch = pose?.seated ? -1.25 : Math.atan2(reach, 0.73 - lift) + crouch * 0.42;
    const legZ = pose?.seated ? 0.24 : -reach * 0.5 - crouch * 0.08;
    if (detail && !pose?.seated && (stride || lift))
      walkingLeg(b, s * 0.122, 0.81 - drop, 0.1 + lift, -reach, lift, 0.194, 0.22, ink);
    else b(s * 0.122, 0.43 - drop * 0.45 + lift * 0.5, legZ, 0.194, Math.hypot(0.76 - drop * 0.5 - lift, reach), 0.236, ink, legPitch);
    if (detail)
      b(
        s * 0.122,
        0.085 + lift,
        0.05 - reach,
        0.205,
        0.143,
        0.36,
        0x232633,
      );
    const carryingBox = !pose?.offDuty && tool === "box";
    const armWave = work > 0.05 && !carryingBox ? wave * (s > 0 ? 0.38 : -0.22) : 0;
    const armPitch = carryingBox
      ? -1.16 - lean * 0.22
      : -work * 1.08 + armWave - lean * 0.25 - stride * s * 0.29;
    const armZ = carryingBox
      ? torsoZ + 0.24
      : torsoZ + 0.22 * work + s * stride * 0.085;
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
        carryingBox
          ? 0.99 - drop - (pose?.lowerBox ?? 0)
          : 0.841 - drop + work * 0.16,
        carryingBox
          ? torsoZ + 0.45
          : torsoZ + 0.44 * work + s * stride * 0.16,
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
    const glance = pose?.glance ?? 0;
    b(Math.sin(glance)*0.19, 1.745 - drop, torsoZ * 1.1 + Math.cos(glance)*0.19, 0.412, 0.05, 0.28, role ? c : ink, 0, glance);
    b(
      0.126,
      1.31 - drop,
      torsoZ + 0.175,
      0.107,
      0.085,
      0.02,
      level >= 3 ? 0xffcd47 : level === 2 ? 0xb7c9d8 : cream,
    );
    for (const s of [-1, 1])
      b(s * 0.089, 1.622 - drop, torsoZ * 1.1 + 0.207, 0.033, 0.048, 0.027, ink);
  }

  // Compact single-primitive role tools (reuses existing kit.js instanced boxes — zero extra geometries)
  if (pose?.offDuty) return;
  const handY = 0.92 - drop + work * 0.16;
  const handZ = torsoZ + 0.46 * Math.max(0.45, work);
  if (tool === "box") {
    b(0, 1.015 - drop - (pose?.lowerBox ?? 0), torsoZ + 0.49, 0.56, 0.4, 0.46, cardboard);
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

const CUST_PAIR = Object.freeze([-1, 1]);

// Upgraded stylized low-poly customer renderer (Paket 9B.1):
// - ZERO k.soft() calls (protects kit.js soft headroom completely).
// - True adult/senior/child body proportions, natural daily wardrobe, 3-tier LOD,
//   distance-driven walking, sparse micro-behaviors, bench sitting, and real settle() accessories.
export function customerPerson(
  k,
  x,
  z,
  yaw,
  stride = 0,
  lod = 2,
  profile,
  state = null,
) {
  const { box: b, ball, tube: t } = k;
  const hs = (profile?.height ?? 1.72) / 1.72;
  const ws = profile?.width ?? 1.0;
  const headSc = profile?.headScale ?? 1.0;
  const legSc = profile?.legScale ?? 1.0;
  const liftY = state?.y ?? 0;
  const crouch = Math.max(0, Math.min(1, state?.crouch ?? 0));
  const work = Math.max(0, Math.min(1, state?.work ?? 0));
  const wave = state?.workWave ?? 0;
  const micro = state?.micro ?? "none";
  const seated = micro === "sit_bench";
  const reduced = Boolean(state?.reduced);
  const leftItem = state?.leftItem ?? "none";
  const rightItem = state?.rightItem ?? "none";
  const brandHex = state?.brandHex ?? 0xc83c35;

  const skinCol = profile?.skin ?? skin;
  const topCol = profile?.topColor ?? 0x4b6a78;
  const botCol = profile?.bottomColor ?? ink;
  const shoeCol = profile?.shoeColor ?? 0x262932;
  const hairCol = profile?.hairColor ?? 0x2c241f;
  const hairStyle = profile?.hairStyle ?? "short";
  const outfit = profile?.outfit ?? "tshirt";

  const effStride = seated || reduced ? 0 : stride;
  const drop = seated ? 0.34 * hs : crouch * 0.24 * hs;
  const torsoZ = crouch * 0.06 * hs;
  const hipY = (0.76 * legSc - 0.035 * effStride ** 2) * hs - drop * 0.65;
  const legLen = (0.74 * legSc) * hs - drop * 0.45;
  const torsoH = 0.64 * hs;
  const torsoY = hipY + torsoH * 0.52;
  const shoulderY = hipY + torsoH * 0.92;
  const headR = 0.22 * hs * headSc;
  const headY = shoulderY + headR * 1.18 + 0.05 * hs;

  // Micro-animation head turn & torso twist (0 when walking or reduced)
  const microPhase = state?.microPhase ?? 0;
  let headYaw = 0;
  let torsoYaw = effStride * 0.07;
  if (!reduced && !seated) {
    if (micro === "look_around") headYaw = Math.sin(microPhase * 2.1) * 0.42;
    else if (micro === "chat") headYaw = Math.sin(microPhase * 3.0) * 0.24;
    else if (micro === "greet_staff") headYaw = 0.18;
  } else if (seated && !reduced) {
    headYaw = Math.sin(microPhase * 1.1) * 0.22;
  }

  k.at(x, z, yaw, 0.08 + liftY);
  // Contact shadow strictly on world y = 0.095 layer (0.08 + 0.015)
  t(0, 0.015, 0, 0.72 * ws * hs, 0.016, 0.5 * hs, 0x62665e);

  // 1. Legs & shoes (ALWAYS animate with stride even in LOD 0 / battery)
  for (let si = 0; si < 2; si++) {
    const s = CUST_PAIR[si];
    const legX = s * 0.118 * ws * hs;
    if (seated) {
      // Upper thigh forward on bench seat + lower shin vertical to ground
      b(legX, hipY - 0.05 * hs, 0.2 * hs, 0.175 * ws * hs, 0.16 * hs, 0.42 * hs, botCol);
      b(legX, 0.21 * hs, 0.36 * hs, 0.165 * ws * hs, 0.38 * hs, 0.18 * hs, botCol);
      if (lod >= 1) {
        b(legX, 0.06 * hs, 0.42 * hs, 0.18 * ws * hs, 0.11 * hs, 0.28 * hs, shoeCol);
      }
    } else {
      const lift = Math.max(0, s * (state?.swing ?? 0)) * 0.115 * hs;
      const reach = -effStride * s * 0.31 * hs;
      if (lod && (lift || effStride)) {
        walkingLeg(b, legX, hipY, 0.09 * hs + lift, reach, lift, 0.175 * ws * hs, 0.19 * hs, botCol);
      } else {
        b(legX, legLen * 0.52, reach / 2 - crouch * 0.07 * hs, 0.175 * ws * hs,
          legLen, 0.21 * hs, botCol, -Math.atan2(reach, legLen) + crouch * 0.4);
      }
      if (lod >= 1) {
        b(legX, 0.068 * hs + lift, 0.04 * hs + reach, 0.185 * ws * hs,
          0.125 * hs, 0.32 * hs, shoeCol, lift * 1.3);
      }
    }
  }

  // 2. Torso & natural daily clothing silhouettes (0 soft primitives)
  const torsoPitch = crouch * 0.22;
  b(
    0,
    torsoY,
    torsoZ,
    0.47 * ws * hs,
    torsoH,
    0.3 * hs,
    topCol,
    torsoPitch,
    torsoYaw,
  );
  if (lod >= 1) {
    if (outfit === "dress") {
      b(0, hipY - 0.06 * hs, torsoZ, 0.49 * ws * hs, 0.38 * hs, 0.32 * hs, topCol, torsoPitch * 0.5);
    } else if (profile?.hasVest) {
      b(0, torsoY + 0.02 * hs, torsoZ, 0.49 * ws * hs, torsoH * 0.78, 0.315 * hs, 0x3f4c3a, torsoPitch, torsoYaw);
    } else if (outfit === "blazer" || outfit === "coat" || outfit === "jacket") {
      b(0, torsoY + 0.04 * hs, torsoZ + 0.14 * hs, 0.16 * ws * hs, torsoH * 0.8, 0.04 * hs, cream, torsoPitch, torsoYaw);
      if (lod === 2 && profile?.hasTie) {
        b(0, torsoY + 0.02 * hs, torsoZ + 0.165 * hs, 0.065 * hs, torsoH * 0.55, 0.025 * hs, 0x8d2b2b, torsoPitch, torsoYaw);
      }
    } else if (lod === 2) {
      // Subtle collar / hem trim for shirts & polos
      b(0, hipY + 0.02 * hs, torsoZ, 0.48 * ws * hs, 0.08 * hs, 0.31 * hs, botCol, torsoPitch, torsoYaw);
    }
  }

  // 3. Arms + synchronized hand accessories (strictly <= 1 item per hand)
  const armLen = 0.54 * hs;
  for (let si = 0; si < 2; si++) {
    const s = CUST_PAIR[si]; // -1 = right hand (in +Z forward frame), +1 = left hand
    const isLeft = s > 0;
    const item = isLeft ? leftItem : rightItem;
    let armPitch = -effStride * s * 0.42 - work * 1.02 + (work > 0.05 ? wave * (isLeft ? 0.32 : -0.22) : 0);
    let armZ = torsoZ + s * effStride * 0.11 * hs + 0.2 * work * hs;
    let armRoll = 0;

    if (seated) {
      armPitch = -0.58;
      armZ = 0.16 * hs;
    } else if (!reduced && work <= 0.05) {
      if (!isLeft && micro === "discard") {
        armPitch=-1.1;armZ=.23*hs;
      } else if (!isLeft && micro === "watch") {
        armPitch = -1.05;
        armZ = 0.18 * hs;
      } else if (!isLeft && micro === "phone_look") {
        armPitch = -0.95;
        armZ = 0.2 * hs;
      } else if (!isLeft && micro === "phone_call") {
        armPitch = -2.05;
        armZ = 0.14 * hs;
        armRoll = 0.25;
      } else if (!isLeft && micro === "sip_coffee") {
        const sip = Math.max(0, Math.sin(microPhase * 2.4));
        armPitch = -0.8 - sip * 0.95;
        armZ = 0.18 * hs;
      } else if (!isLeft && micro === "greet_staff") {
        armPitch = -1.65;
        armRoll = -0.22 - Math.sin(microPhase * 6.5) * 0.16;
      } else if (micro === "stretch") {
        armPitch = -0.35;
        armRoll = s * 0.26;
      } else if (micro === "chat" && !isLeft) {
        armPitch = -0.62 - Math.sin(microPhase * 4.5) * 0.22;
        armZ = 0.15 * hs;
      } else if (micro === "clasp_hands") {
        armPitch = -0.45;
        armRoll = -s * 0.18;
      } else if (item === "umbrella") {
        armPitch = -1.15;
        armZ = 0.2 * hs;
      } else if (item === "coffee_cup") {
        armPitch = -0.78;
        armZ = 0.18 * hs;
      } else if (item === "market_bag" || item === "helmet" || item === "handbag") {
        armPitch = -effStride * s * 0.18;
      }
    }

    const armX = s * 0.305 * ws * hs;
    const armY = shoulderY - armLen * 0.42;
    const sleeveCol =
      outfit === "tshirt" || outfit === "polo" || outfit === "dress"
        ? topCol
        : topCol;
    b(armX, armY, armZ, 0.135 * ws * hs, armLen, 0.175 * hs, sleeveCol, armPitch, 0, armRoll);

    const handY = shoulderY - armLen * Math.cos(armPitch) * 0.85;
    const handZ = armZ - armLen * Math.sin(armPitch) * 0.72;
    if (lod === 2) {
      b(armX, handY, handZ, 0.115 * hs, 0.135 * hs, 0.115 * hs, skinCol);
    }

    // Hand accessories (lod >= 1 for clear silhouette; zero soft primitives)
    if (lod >= 1 && item !== "none") {
      if (item === "market_bag") {
        const bagSwing = effStride * 0.14;
        b(armX + s * 0.05 * hs, handY - 0.2 * hs, handZ, 0.16 * hs, 0.34 * hs, 0.28 * hs, brandHex, bagSwing);
        if (lod === 2) {
          b(armX + s * 0.05 * hs, handY - 0.04 * hs, handZ, 0.04 * hs, 0.09 * hs, 0.18 * hs, cream);
        }
      } else if (item === "coffee_cup") {
        t(armX, handY + 0.07 * hs, handZ + 0.06 * hs, 0.11 * hs, 0.16 * hs, 0.11 * hs, 0xc99c6e);
        if (lod === 2) {
          t(armX, handY + 0.155 * hs, handZ + 0.06 * hs, 0.12 * hs, 0.03 * hs, 0.12 * hs, cream);
        }
      } else if (item === "phone" && lod === 2) {
        b(armX - s * 0.03 * hs, handY + 0.05 * hs, handZ + 0.07 * hs, 0.07 * hs, 0.13 * hs, 0.025 * hs, 0x1d232b, -0.4);
      } else if (item === "helmet") {
        ball(armX + s * 0.08 * hs, handY - 0.05 * hs, handZ + 0.04 * hs, 0.3 * hs, 0.28 * hs, 0.32 * hs, 0x262c34);
      } else if (item === "handbag" && lod === 2) {
        b(armX + s * 0.05 * hs, handY - 0.14 * hs, handZ, 0.12 * hs, 0.22 * hs, 0.26 * hs, 0x5c3e2e);
      } else if (item === "umbrella") {
        const canopyY = headY + headR + 0.26 * hs;
        t(armX * 0.45, (handY + canopyY) * 0.5, torsoZ + 0.05 * hs, 0.035 * hs, canopyY - handY, 0.035 * hs, 0x2d3238);
        t(0, canopyY, torsoZ + 0.02 * hs, 1.06 * hs, 0.14 * hs, 1.06 * hs, profile?.umbrellaColor ?? 0x2c4a6b);
      }
    }
  }

  // 4. Backpack (tourists & select casual/children)
  if (lod >= 1 && profile?.hasBackpack) {
    b(0, torsoY + 0.04 * hs, torsoZ - 0.21 * hs, 0.34 * ws * hs, 0.44 * hs, 0.17 * hs, 0x5e4a38, torsoPitch);
  }

  // 5. Head, hair & optional sunglasses (proportionally accurate for adults & children)
  ball(0, headY, torsoZ * 1.1, headR * 2, headR * 2.1, headR * 1.98, skinCol);
  if (hairStyle === "cap") {
    t(0, headY + headR * 0.72, torsoZ * 1.1, headR * 2.15, headR * 0.72, headR * 2.15, topCol);
    if (lod >= 1) {
      b(0, headY + headR * 0.52, torsoZ * 1.1 + headR * 0.9, headR * 1.75, 0.045 * hs, headR * 1.1, topCol, 0, headYaw);
    }
  } else if (hairStyle === "beanie") {
    t(0, headY + headR * 0.76, torsoZ * 1.1, headR * 2.12, headR * 0.88, headR * 2.12, topCol);
  } else if (hairStyle === "balding") {
    t(0, headY + headR * 0.35, torsoZ * 1.1 - headR * 0.18, headR * 2.02, headR * 0.52, headR * 1.85, hairCol);
  } else {
    t(0, headY + headR * 0.72, torsoZ * 1.1 - headR * 0.06, headR * 2.08, headR * 0.68, headR * 2.08, hairCol);
    if (lod === 2) {
      if (hairStyle === "long") {
        b(0, headY - headR * 0.35, torsoZ * 1.1 - headR * 0.78, headR * 1.85, headR * 2.1, headR * 0.62, hairCol, 0, headYaw);
      } else if (hairStyle === "bob") {
        b(0, headY - headR * 0.05, torsoZ * 1.1 - headR * 0.62, headR * 2.02, headR * 1.3, headR * 0.85, hairCol, 0, headYaw);
      } else if (hairStyle === "ponytail") {
        b(0, headY - headR * 0.15, torsoZ * 1.1 - headR * 1.05, headR * 0.72, headR * 1.35, headR * 0.58, hairCol, 0.25, headYaw);
      }
    }
  }
  if (lod === 2 && profile?.hasSunglasses) {
    b(0, headY + headR * 0.08, torsoZ * 1.1 + headR * 0.94, headR * 1.4, headR * 0.38, 0.04 * hs, 0x1b2028, 0, headYaw);
  }
}

export function crew() {
  let presence = new StaffPresence();
  const fallbackPeople = new Map();
  let lastTime = 0;

  return function draw(k, jobs, op, visits, dt, reduced, detail, move, net, benches, occupied, poses, records = []) {
    records.length = 0;
    if (op.time < lastTime) {
      fallbackPeople.clear();
      presence = new StaffPresence();
    }
    lastTime = op.time;
    const m = op.state.layout3d?.current.moves ?? {};
    const poseAt = (id, x, z, yaw = 0) =>
      move?.transformPoint
        ? move.transformPoint(m, id, x, z, yaw)
        : [...transform(m, id, x, z, yaw), 0];

    const engine = op.staffTasks;
    if (engine && net && op.state.staffRoster) {
      const roster = op.state.staffRoster;
      presence.begin(op.state.lastShiftPeriod);
      for (const id of presence.tracks.keys())
        if (!roster.some(m => m.id === id)) presence.tracks.delete(id);
      const [ox,oz,oyaw] = poseAt("office",-30,5.2,Math.PI);
      const office = {x:ox,z:oz,yaw:oyaw};
      for (const member of roster) {
        if (member.role === "ledSign") continue;
        const w = engine.get(member.id);
        const rest = false;
        if (!w && !presence.tracks.has(member.id)) continue;
        const [wx,wz,wyaw,wy] = !w ? [] : w.worldSpace
          ? [w.x,w.z,w.yaw,0] : poseAt(w.targetId,w.x,w.z,w.yaw);
        const prev = presence.tracks.get(member.id);
        const bench = rest && benches.find(b => !occupied.has(b.slotId) &&
          Math.sign(b.x) === Math.sign(prev?.x ?? ox));
        if (bench) occupied.add(bench.slotId);
        let benchY = 0;
        let goal = office;
        if (bench) {
          const baseSlot = slots[bench.slotId];
          if (baseSlot) {
            const [bx, bz, byaw, by] = poseAt(bench.slotId, baseSlot[0], baseSlot[1] + 0.14, 0);
            goal = { x: bx, z: bz, yaw: byaw };
            benchY = by || 0;
          } else {
            goal = { x: bench.x, z: bench.z, yaw: bench.r * Math.PI / 2 };
          }
        }
        if (prev && prev.rev !== net.revision) prev.path = undefined;
        const p = presence.step(member.id,w && {x:wx,z:wz,yaw:wyaw},rest,
          w?.phase === "idle" && !w.moving && !reduced,goal,dt,
          (a,b)=>net.pedestrianPath(null,[a.x,a.z],[b.x,b.z]),
          (x,z)=> isInLockedLand(x,z,op.state) ||
            roadConflict(op.time,x,z,x - (prev?.x ?? x),2.2) ||
            op.traffic?.pedestrianMustWait?.(x,z) ||
            checkVehicleYield(x,z,poses),
          Boolean(rest && !bench));
        p.rev = net.revision;
        if (p.mode || !w || rest) {
          if (rest && !bench && p.arrived) continue;
          const seated = Boolean(rest && bench && p.arrived);
          const stride = p.walking && !reduced ? Math.sin(p.distance*5.2) : 0;
          const restY = seated ? benchY : 0;
          person(k,member.role,p.x,p.z,p.yaw,stride,0,member.level,detail,{y:restY,offDuty:true,seated});
          records.push(staffRecord(member,p,restY,seated ? "Bankta dinleniyor" :
            rest ? (bench ? "Banka gidiyor" : "Ofise gidiyor") :
            p.mode === "return" ? "Göreve dönüyor" : "Vardiya değişimi"));
          continue;
        }
        records.push(staffRecord(member,p,wy,null,w));
        const phase = w.stepDist * (w.role === "attendant" ? 4.15 : 4.6);
        const gait = w.moving && !reduced;
        const stride = gait ? Math.sin(phase) : 0;
        const isActiveWork =
          !w.moving &&
          (w.phase === "working" || w.phase === "prepare" || w.phase === "finish");
        const workAmt = isActiveWork ? Math.max(0.35, w.workIntensity) : 0;
        const workWave =
          isActiveWork && !reduced
            ? Math.sin(op.time * 6.8 + w.phaseOffset) * (w.tool === 'tray' ? 0.15 : w.phase === 'finish' ? 0.35 : 1)
            : 0;

        person(k, w.role, wx, wz, wyaw, stride, workAmt, w.level, detail, {
          y: wy,
          glance: !reduced && !gait && w.phase === "idle" ? 0.45*Math.sin(op.time*1.1+w.phaseOffset) : 0,
          swing: gait ? -Math.cos(phase) : 0,
          crouch: w.crouch,
          lean: w.lean,
          tool: w.tool,
          lowerBox:
            !reduced &&
            w.tool === "box" &&
            !w.moving &&
            (w.phase === "finish" || (w.task === "clerk_unload" && w.phase === "working"))
              ? 0.14
              : 0,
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
            k.box(0, 1.88, 0, 0.04, 0.1, fillW, 0x2ec47b);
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
