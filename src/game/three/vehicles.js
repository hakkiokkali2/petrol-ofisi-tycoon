// paint, length, roof height, body family
export const models = {
  sedan: [0x357ac5, 4.24, 1.67, "saloon"],
  suv: [0x558265, 4.48, 1.94, "wagon"],
  taxi: [0xffbc18, 4.24, 1.68, "taxi"],
  van: [0xf4efe0, 4.66, 2.28, "van"],
  camper: [0xc8884d, 4.84, 2.44, "camper"],
  beetle: [0x83b6b6, 3.86, 1.77, "round"],
  supercar: [0xa93530, 4.3, 1.36, "sport"],
  rally: [0xe46935, 4.1, 1.6, "sport"],
  limousine: [0x353443, 5.25, 1.64, "saloon"],
  tir: [0x3b7480, 7.2, 2.85, "cargo"],
  ev_sedan: [0x62a6ac, 4.21, 1.58, "sport"],
  ev_suv: [0xaccaba, 4.58, 1.9, "wagon"],
  supply_truck: [0xcf8339, 5.2, 2.42, "cargo"],
  motorcycle: [0xc34939, 2.26, 1.12, "bike"],
  classic_club: [0x924137, 4.48, 1.64, "round"],
  helicopter: [0xf1aa3c, 5, 2, "air"],
  bus: [0x398094, 5.36, 2.53, "bus"],
  minibus: [0xe0e9ed, 4.93, 2.23, "bus"],
  police: [0xfaf9ed, 4.25, 1.72, "police"],
  ambulance: [0xfff6e5, 4.88, 2.36, "medical"],
  courier: [0xdb8037, 4.35, 2.14, "van"],
  influencer: [0xb87896, 4.12, 1.46, "sport"],
  vip: [0x9c282d, 4.28, 1.36, "sport"],
  ev: [0x8fc4bb, 4.2, 1.6, "sport"],
  truck: [0xa5654b, 5.02, 2.51, "cargo"],
};
export function vehiclePose(car, x, z) {
  const dist = Math.hypot(x - (car.x ?? x), z - (car.z ?? z));
  car.roll = (car.roll || 0) + (dist < 8 ? dist / 0.35 : 0);
  car.x = x;
  car.z = z;
}
const ink = 0x202b34,
  metal = 0xb2bfc5,
  glass = 0x314e61,
  white = 0xfff6dc,
  headlightGlow = 0xfffbe6,
  tailIdle = 0xcf3024,
  tailBrake = 0xff3b24,
  signalAmber = 0xffaa1a;
const clampTilt = (v, lim) => Math.max(-lim, Math.min(lim, v || 0));

export function vehicle(k, id, x, z, yaw, roll, detail = true, y = 0.06, fx = null) {
  const [c, l, h, type] = models[id] ?? models.sedan;
  const { box: b, soft: r, tube: t, ball } = k;
  if (type === "air") {
    k.at(x, z, yaw, y);
    r(0, 1.18, 0, 2, 1.85, 3.92, c);
    r(0, 1.37, 0.86, 2.03, 1.34, 2.38, glass);
    b(0, 1.36, -2.95, 0.41, 0.48, 4, c, 0.12);
    b(0, 1.89, -4.67, 0.18, 1.75, 0.65, c);
    t(0, 2.27, 0, 0.21, 0.77, 0.21, ink);
    for (const s of [-1, 1]) {
      b(s * 0.87, 0.1, 0, 0.14, 0.13, 3.44, ink);
      b(s * 0.74, 0.39, 0, 0.14, 0.69, 0.15, metal, 0, 0, s * 0.34);
      b(0, 2.64, 0, 8.7, 0.07, 0.19, ink, 0, roll + s * 0.785);
    }
    return;
  }
  const bike = type === "bike",
    long = ["wagon", "bus", "camper", "van", "medical", "cargo"].includes(type),
    a = l / 2;
  const reduced = Boolean(fx?.reduced);
  const braking = Boolean(fx?.braking);
  const night = Boolean(fx?.night);
  const signal = !reduced && fx?.blinkOn ? (fx?.signal || 0) : 0;
  const pitch = reduced ? 0 : clampTilt(fx?.pitch, 0.026);
  const rollTilt = reduced ? 0 : clampTilt(fx?.rollTilt, 0.03);
  const heave = reduced ? 0 : clampTilt(fx?.heave, 0.015);
  const shadowWorldY = fx?.shadowY ?? 0.095;

  // 1. Ground contact shadow is ALWAYS decoupled from lift & suspension (world y = 0.095).
  k.at(x, z, yaw, 0);
  t(0.06, shadowWorldY, 0.03, bike ? 0.85 : 2.2, 0.018, l, 0x565956);

  // 2. Wheels remain firmly planted at vehicle ground contact height y (zero pitch/roll lift).
  k.at(x, z, yaw, y);
  for (const j of [-1, 1])
    for (const s of bike ? [0] : [-1, 1]) {
      const p = j * l * 0.32;
      t(s * 0.88, 0.36, p, 0.72, 0.29, 0.72, ink, 0, 0, Math.PI / 2);
      if (detail || bike) {
        t(s * 1.034, 0.36, p, 0.43, 0.033, 0.43, metal, 0, 0, Math.PI / 2);
        b(s * 1.054, 0.36, p, 0.021, 0.35, 0.083, ink, roll);
      }
    }

  // 3. Vehicle body with subtle suspension pitch/roll/heave & conditional brake/signal lights.
  k.at(x, z, yaw, y + heave, pitch, rollTilt);
  if (bike) {
    r(0, 0.74, 0, 0.56, 0.56, 1.55, c);
    b(0, 1, 0.75, 0.88, 0.09, 0.1, metal);
    b(0, 1.3, -0.16, 0.55, 0.76, 0.37, ink, 0.25);
    ball(0, 1.85, 0.02, 0.56, 0.55, 0.56, c);
    b(0, 1.84, 0.25, 0.46, 0.21, 0.16, glass);
    for (const s of [-1, 1])
      b(s * 0.28, 1.28, 0.32, 0.15, 0.16, 0.93, ink, 0.45);
    if (braking) b(0, 0.86, -0.82, 0.24, 0.12, 0.07, tailBrake);
    if (signal !== 0 && detail) b(signal * 0.32, 0.9, 0.65, 0.12, 0.1, 0.1, signalAmber);
  } else {
    r(0, 0.73, 0, 1.89, 0.81, l, c);
    const len = long ? l - 0.41 : l * 0.65;
    r(0, 1.06 + (h - 1.06) / 2, -0.09, 1.72, h - 1, len, glass);
    r(0, h, -0.15, 1.63, 0.13, len - 0.34, c);
    if (type === "round")
      ball(0, 1.32, 0, 1.8, h - 1 + 0.22, len + 0.13, glass);
    if (type === "cargo" || type === "van" || type === "medical")
      r(
        0,
        h * 0.59,
        -0.85,
        1.91,
        h * 0.85,
        l - 1.64,
        type === "cargo" ? 0xe4dece : c,
      );
    if (type === "bus" || type === "camper")
      for (let j = -2; j <= 2; j++)
        b(0, (1.08 + h) / 2, j * 0.71, 1.76, h - 1, 0.09, c);
    if (type === "camper") b(0, h + 0.14, -0.58, 1.4, 0.24, 1.85, white);
    if (type === "sport") b(0, 1.19, -a + 0.22, 1.72, 0.1, 0.29, ink);
    if (type === "taxi") b(0, h + 0.17, 0, 0.74, 0.27, 0.31, white);
    if (type === "police" || type === "medical") {
      for (const s of [-1, 1])
        b(
          s * 0.34,
          h + 0.14,
          0.45,
          0.67,
          0.22,
          0.28,
          s < 0 ? 0xd73e38 : 0x3876ca,
        );
      b(
        0,
        0.93,
        0,
        1.93,
        0.23,
        l * 0.95,
        type === "police" ? 0x275583 : 0xd74534,
      );
    }
    b(0, 0.61, a, 0.93, 0.23, 0.05, ink);
    const frontCol = night ? headlightGlow : white;
    const rearCol = braking ? tailBrake : tailIdle;
    for (const s of [-1, 1]) {
      b(0.64 * s, 0.87, a, 0.41, 0.16, 0.06, frontCol);
      b(0.65 * s, 0.86, -a, 0.4, 0.18, 0.06, rearCol);
      if (detail) {
        b(0.94 * s, 0.88, -0.76, 0.04, 0.24, 0.26, metal);
        b(0.87 * s, (h + 1.06) / 2, 0, 0.08, h - 1, 0.1, ink);
        b(0.97 * s, 1.14, 0.87, 0.23, 0.14, 0.21, c);
      }
    }
    // Conditional high-mount center brake strip (0 extra parts when not braking!)
    if (braking && detail) {
      b(0, Math.min(h - 0.1, 1.38), -a + 0.04, 0.62, 0.08, 0.07, tailBrake);
    }
    // Conditional amber turn signals (0 extra parts when off; max 1-2 boxes when blinking!)
    if (signal !== 0) {
      const side = signal > 0 ? 1 : -1;
      b(0.86 * side, 0.85, a - 0.02, 0.16, 0.14, 0.09, signalAmber);
      if (detail) {
        b(0.86 * side, 0.85, -a + 0.02, 0.16, 0.14, 0.09, signalAmber);
      }
    }
  }
}
