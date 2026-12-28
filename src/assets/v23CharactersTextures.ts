import type Phaser from 'phaser';
import { createHiDpiCanvasTexture } from './hiDpiTexture';

/**
 * Petrol Ofisi Tycoon v23.0 -- Cozy Hay Day 2.5D Upright Storybook Human Characters
 *
 * Part A: 12 distinct realistic 2.5D human NPCs / pedestrians (38x48 logical).
 * Part B: 6 uniformed staff roles with multiple male/female human variations,
 *         role-specific hand props, aliases, and Senior Sv.4+ gold trim (42x52 logical).
 *
 * Aesthetic rules:
 * - Warm espresso (#2b241d) / slate (#1e293b) crisp storybook outlines.
 * - Sunlit top-left highlights with soft warm shadow gradients.
 * - Grounded contact shadow ellipse near y = h - 5, feet planted around y = h - 7
 *   so origin (0.5, 0.84) aligns cleanly on walkways and forecourt tiles.
 * - Pure type-only Phaser import so exported helpers/arrays run cleanly in Node tests.
 * - Zero Unicode emojis anywhere in code or comments.
 */

export const PEDESTRIAN_W = 38;
export const PEDESTRIAN_H = 48;
export const STAFF_W = 42;
export const STAFF_H = 52;

export const PEDESTRIAN_COUNT = 12;

export const PEDESTRIAN_KEYS: readonly string[] = [
  'pedestrian_0',
  'pedestrian_1',
  'pedestrian_2',
  'pedestrian_3',
  'pedestrian_4',
  'pedestrian_5',
  'pedestrian_6',
  'pedestrian_7',
  'pedestrian_8',
  'pedestrian_9',
  'pedestrian_10',
  'pedestrian_11',
];

export type StaffVisualRole =
  | 'attendant'
  | 'technician'
  | 'security'
  | 'detailer'
  | 'barista'
  | 'warehouseClerk';

export const STAFF_ROLE_VARIANT_COUNTS: Record<StaffVisualRole, number> = {
  attendant: 3,
  technician: 2,
  security: 2,
  detailer: 2,
  barista: 2,
  warehouseClerk: 2,
};

const STAFF_ROLE_PREFIX: Record<StaffVisualRole, string> = {
  attendant: 'attendant',
  technician: 'technician',
  security: 'security',
  detailer: 'detailer',
  barista: 'barista',
  warehouseClerk: 'warehouse',
};

/**
 * Returns the v23.0 staff texture key for a given role, human variant index, and staff level.
 * Staff at level >= 4 receive the Senior Sv.4+ uniform variant with gold collar piping & chest star pin.
 */
export function getStaffTextureKey(
  role: StaffVisualRole,
  variantIndex: number,
  level = 1
): string {
  const count = STAFF_ROLE_VARIANT_COUNTS[role] ?? 1;
  const normalized = Number.isFinite(variantIndex)
    ? ((Math.floor(variantIndex) % count) + count) % count
    : 0;
  const prefix = STAFF_ROLE_PREFIX[role] ?? 'attendant';
  const isSenior = Number.isFinite(level) && level >= 4;
  return isSenior
    ? `staff_${prefix}_senior_${normalized}`
    : `staff_${prefix}_${normalized}`;
}

/**
 * Selects a contextually matched pedestrian texture key based on the visiting vehicle's
 * texture key or semantic kind. Ordinary cars and walk-ins share the full cast.
 */
export function pickPedestrianKeyForVehicle(
  texKey?: string,
  kind?: string,
  rngValue?: number
): string {
  const rawRng = typeof rngValue === 'number' && Number.isFinite(rngValue)
    ? rngValue
    : Math.random();
  const r = Math.max(0, Math.min(0.999999, rawRng));

  const rawTex = (texKey ?? '').trim().toLowerCase();
  const baseTex = rawTex.replace(/_(ne|nw|se|sw|n|s|e|w)$/, '');
  const normKind = (kind ?? '').trim().toLowerCase();

  // Heavy / construction trucks -> construction driver (75%) or mature gentleman (25%)
  if (
    baseTex === 'heavy_dump_truck' ||
    baseTex === 'heavy_concrete_mixer' ||
    baseTex === 'heavy_lowbed' ||
    baseTex === 'car_truck' ||
    normKind === 'truck'
  ) {
    return r < 0.75 ? 'pedestrian_4' : 'pedestrian_9';
  }

  // Motorcycles & scooters
  if (
    baseTex === 'veh_motorcycle' ||
    baseTex.startsWith('moto_') ||
    normKind === 'motorcycle' ||
    normKind === 'moto'
  ) {
    if (baseTex === 'moto_scooter') {
      return 'pedestrian_8';
    }
    if (baseTex === 'moto_ev') {
      return r < 0.5 ? 'pedestrian_0' : 'pedestrian_2';
    }
    return 'pedestrian_5';
  }

  // VIP / limousine / supercar / armored / helicopter
  if (
    baseTex === 'car_vip' ||
    baseTex === 'veh_limousine' ||
    baseTex === 'veh_supercar' ||
    baseTex === 'veh_armored' ||
    normKind === 'vip' ||
    normKind === 'helicopter'
  ) {
    return r < 0.5 ? 'pedestrian_6' : 'pedestrian_7';
  }

  // Courier / delivery van / reefer
  if (
    baseTex === 'veh_courier' ||
    baseTex === 'veh_reefer' ||
    normKind === 'courier'
  ) {
    return 'pedestrian_8';
  }

  // Camper / tour bus -> tourist (50%), mature gentleman (25%), senior lady (25%)
  if (baseTex === 'veh_camper' || baseTex === 'car_bus') {
    if (r < 0.5) return 'pedestrian_3';
    if (r < 0.75) return 'pedestrian_9';
    return 'pedestrian_11';
  }

  return CUSTOMER_KEYS[Math.floor(r * CUSTOMER_KEYS.length)];
}

// ============================================================================
// SHARED COLOR PALETTES & 2.5D STORYBOOK PRIMITIVES
// ============================================================================

const INK_WARM = '#2b241d';
const INK_SLATE = '#1e293b';

interface SkinPalette {
  light: string;
  base: string;
  shadow: string;
  cheek: string;
}

const SKIN = {
  fair: {
    light: '#ffe8d6',
    base: '#f6cca9',
    shadow: '#db9f76',
    cheek: 'rgba(235, 118, 112, 0.34)',
  },
  warmPeach: {
    light: '#fde1c4',
    base: '#efc092',
    shadow: '#d19360',
    cheek: 'rgba(232, 110, 102, 0.32)',
  },
  olive: {
    light: '#f1cfa7',
    base: '#dfb17e',
    shadow: '#bc8652',
    cheek: 'rgba(214, 102, 92, 0.28)',
  },
  tan: {
    light: '#e4b889',
    base: '#cd9965',
    shadow: '#a46f3f',
    cheek: 'rgba(198, 92, 82, 0.25)',
  },
  caramel: {
    light: '#c99364',
    base: '#ae7647',
    shadow: '#85532c',
    cheek: 'rgba(176, 80, 70, 0.22)',
  },
  deepWarm: {
    light: '#9f6a46',
    base: '#845232',
    shadow: '#5e371f',
    cheek: 'rgba(148, 66, 56, 0.20)',
  },
} as const satisfies Record<string, SkinPalette>;

function makeCharTex(
  scene: Phaser.Scene,
  key: string,
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
): void {
  if (scene.textures.exists(key)) {
    scene.textures.remove(key);
  }
  createHiDpiCanvasTexture(scene, key, w, h, draw);
}

function rrect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.max(0, Math.min(r, w * 0.5, h * 0.5));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawContactShadow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  alpha = 0.34
): void {
  ctx.save();
  // Soft sunlit cast shadow shifted slightly bottom-right
  ctx.fillStyle = `rgba(28, 21, 14, ${(alpha * 0.52).toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(cx + 1.6, cy + 0.9, rx * 1.12, ry * 1.08, 0.04, 0, Math.PI * 2);
  ctx.fill();
  // Crisp contact shadow right under feet
  ctx.fillStyle = `rgba(24, 18, 12, ${alpha.toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFivePointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number
): void {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? outerR : innerR;
    const x = cx + Math.cos(angle) * rad;
    const y = cy + Math.sin(angle) * rad;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

type FacialHairStyle = 'none' | 'mustache' | 'silverMustache' | 'neatBeard' | 'shortBeard';

interface HeadOptions {
  skin: SkinPalette;
  browColor: string;
  eyeColor?: string;
  sunglasses?: boolean;
  sunglassesTint?: string;
  facialHair?: FacialHairStyle;
  facialHairColor?: string;
  smileWidth?: number;
  lipTint?: string;
  outline?: string;
}

/**
 * Draws a warm, realistic 2.5D storybook human head with neck, chin shadow,
 * ears, sunlit skin gradient, expressive eyes with catchlights, eyebrows,
 * subtle nose shadow, cheeks, and optional sunglasses or facial hair.
 */
function drawHumanHead(
  ctx: CanvasRenderingContext2D,
  cx: number,
  headY: number,
  rx: number,
  ry: number,
  opts: HeadOptions
): void {
  const outline = opts.outline ?? INK_WARM;
  const { skin } = opts;

  // Neck connecting head cleanly to collar
  ctx.fillStyle = skin.shadow;
  rrect(ctx, cx - rx * 0.34, headY + ry * 0.68, rx * 0.68, ry * 0.72, 1.4);
  ctx.fill();
  ctx.fillStyle = skin.base;
  rrect(ctx, cx - rx * 0.30, headY + ry * 0.74, rx * 0.56, ry * 0.62, 1.2);
  ctx.fill();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 0.95;
  ctx.beginPath();
  ctx.moveTo(cx - rx * 0.34, headY + ry * 0.85);
  ctx.lineTo(cx - rx * 0.34, headY + ry * 1.32);
  ctx.moveTo(cx + rx * 0.34, headY + ry * 0.85);
  ctx.lineTo(cx + rx * 0.34, headY + ry * 1.32);
  ctx.stroke();

  // Left and right ears
  const earY = headY + ry * 0.08;
  ctx.fillStyle = skin.base;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  ctx.ellipse(cx - rx * 0.95, earY, rx * 0.23, ry * 0.28, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(cx + rx * 0.95, earY, rx * 0.23, ry * 0.28, 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Inner ear crease
  ctx.fillStyle = skin.shadow;
  ctx.beginPath();
  ctx.ellipse(cx - rx * 0.92, earY + 0.15, rx * 0.1, ry * 0.14, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + rx * 0.92, earY + 0.15, rx * 0.1, ry * 0.14, 0, 0, Math.PI * 2);
  ctx.fill();

  // Main head oval with sunlit top-left radial gradient
  const grad = ctx.createRadialGradient(
    cx - rx * 0.32,
    headY - ry * 0.32,
    rx * 0.16,
    cx + rx * 0.08,
    headY + ry * 0.1,
    ry * 1.18
  );
  grad.addColorStop(0, skin.light);
  grad.addColorStop(0.62, skin.base);
  grad.addColorStop(1, skin.shadow);

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(cx, headY, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.25;
  ctx.stroke();

  // Optional neat beard (drawn on lower jaw before mouth/mustache)
  if (opts.facialHair === 'neatBeard' || opts.facialHair === 'shortBeard') {
    const bColor = opts.facialHairColor ?? opts.browColor;
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, headY, rx - 0.15, ry - 0.15, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = bColor;
    ctx.globalAlpha = opts.facialHair === 'shortBeard' ? 0.72 : 0.92;
    ctx.beginPath();
    ctx.moveTo(cx - rx, headY + ry * 0.15);
    ctx.quadraticCurveTo(cx - rx * 0.55, headY + ry * 0.56, cx, headY + ry * 0.48);
    ctx.quadraticCurveTo(cx + rx * 0.55, headY + ry * 0.56, cx + rx, headY + ry * 0.15);
    ctx.lineTo(cx + rx, headY + ry * 1.15);
    ctx.lineTo(cx - rx, headY + ry * 1.15);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Soft warm cheeks
  ctx.fillStyle = skin.cheek;
  ctx.beginPath();
  ctx.ellipse(cx - rx * 0.54, headY + ry * 0.25, rx * 0.22, ry * 0.13, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + rx * 0.54, headY + ry * 0.25, rx * 0.22, ry * 0.13, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eyebrows
  ctx.strokeStyle = opts.browColor;
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  ctx.moveTo(cx - rx * 0.52, headY - ry * 0.14);
  ctx.quadraticCurveTo(cx - rx * 0.34, headY - ry * 0.24, cx - rx * 0.15, headY - ry * 0.16);
  ctx.moveTo(cx + rx * 0.15, headY - ry * 0.16);
  ctx.quadraticCurveTo(cx + rx * 0.34, headY - ry * 0.24, cx + rx * 0.52, headY - ry * 0.14);
  ctx.stroke();

  // Eyes or sunglasses
  const eyeY = headY + ry * 0.04;
  const eyeDx = rx * 0.34;
  if (opts.sunglasses) {
    // Sleek dark sunglasses with warm sky reflection
    const lensW = rx * 0.62;
    const lensH = ry * 0.38;
    ctx.fillStyle = opts.sunglassesTint ?? '#1e293b';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 0.9;
    rrect(ctx, cx - eyeDx - lensW * 0.55, eyeY - lensH * 0.5, lensW, lensH, 1.3);
    ctx.fill();
    ctx.stroke();
    rrect(ctx, cx + eyeDx - lensW * 0.45, eyeY - lensH * 0.5, lensW, lensH, 1.3);
    ctx.fill();
    ctx.stroke();
    // Bridge & temples
    ctx.beginPath();
    ctx.moveTo(cx - rx * 0.08, eyeY - 0.3);
    ctx.lineTo(cx + rx * 0.08, eyeY - 0.3);
    ctx.stroke();
    // Glint
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.fillRect(cx - eyeDx - lensW * 0.3, eyeY - lensH * 0.3, 1.4, 0.85);
    ctx.fillRect(cx + eyeDx - lensW * 0.2, eyeY - lensH * 0.3, 1.4, 0.85);
  } else {
    // Subtle white sclera halo for crisp readability
    ctx.fillStyle = '#fffdf8';
    ctx.beginPath();
    ctx.ellipse(cx - eyeDx, eyeY, 1.25, 1.05, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + eyeDx, eyeY, 1.25, 1.05, 0, 0, Math.PI * 2);
    ctx.fill();
    // Iris / pupil
    ctx.fillStyle = opts.eyeColor ?? '#261c15';
    ctx.beginPath();
    ctx.arc(cx - eyeDx, eyeY + 0.05, 0.9, 0, Math.PI * 2);
    ctx.arc(cx + eyeDx, eyeY + 0.05, 0.9, 0, Math.PI * 2);
    ctx.fill();
    // Sunlit catchlight
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx - eyeDx - 0.28, eyeY - 0.28, 0.34, 0, Math.PI * 2);
    ctx.arc(cx + eyeDx - 0.28, eyeY - 0.28, 0.34, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle nose bridge/tip shadow
  ctx.fillStyle = skin.shadow;
  ctx.beginPath();
  ctx.ellipse(cx, headY + ry * 0.24, 0.65, 0.45, 0, 0, Math.PI * 2);
  ctx.fill();

  // Gentle smile
  const sw = opts.smileWidth ?? rx * 0.34;
  ctx.strokeStyle = opts.lipTint ?? '#7c442d';
  ctx.lineWidth = 0.95;
  ctx.beginPath();
  ctx.moveTo(cx - sw, headY + ry * 0.47);
  ctx.quadraticCurveTo(cx, headY + ry * 0.64, cx + sw, headY + ry * 0.47);
  ctx.stroke();

  // Mustache (drawn cleanly above upper lip)
  if (
    opts.facialHair === 'mustache' ||
    opts.facialHair === 'silverMustache' ||
    opts.facialHair === 'neatBeard'
  ) {
    const mColor =
      opts.facialHair === 'silverMustache'
        ? '#cbd5e1'
        : (opts.facialHairColor ?? opts.browColor);
    ctx.fillStyle = mColor;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.moveTo(cx, headY + ry * 0.36);
    ctx.quadraticCurveTo(cx - rx * 0.32, headY + ry * 0.30, cx - rx * 0.48, headY + ry * 0.47);
    ctx.quadraticCurveTo(cx - rx * 0.22, headY + ry * 0.50, cx, headY + ry * 0.44);
    ctx.quadraticCurveTo(cx + rx * 0.22, headY + ry * 0.50, cx + rx * 0.48, headY + ry * 0.47);
    ctx.quadraticCurveTo(cx + rx * 0.32, headY + ry * 0.30, cx, headY + ry * 0.36);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

type HairStyle =
  | 'shortNeat'
  | 'shortSidePart'
  | 'longWavy'
  | 'curlyFull'
  | 'ponytailRight'
  | 'highBun'
  | 'saltPepper'
  | 'silverWavy'
  | 'athleticShort'
  | 'capTuckedMale'
  | 'capPonytailFemale'
  | 'capBunFemale'
  | 'visorWavyFemale';

function drawBackHair(
  ctx: CanvasRenderingContext2D,
  cx: number,
  headY: number,
  rx: number,
  ry: number,
  style: HairStyle,
  color: string,
  highlight: string
): void {
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.15;

  if (style === 'longWavy' || style === 'visorWavyFemale') {
    const drop = style === 'longWavy' ? ry * 1.95 : ry * 1.45;
    ctx.beginPath();
    ctx.moveTo(cx - rx * 1.18, headY - ry * 0.25);
    ctx.quadraticCurveTo(cx - rx * 1.36, headY + drop * 0.55, cx - rx * 0.96, headY + drop);
    ctx.quadraticCurveTo(cx, headY + drop + 1.8, cx + rx * 0.96, headY + drop);
    ctx.quadraticCurveTo(cx + rx * 1.36, headY + drop * 0.55, cx + rx * 1.18, headY - ry * 0.25);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Subtle wave sheen
    ctx.strokeStyle = highlight;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(cx - rx * 0.95, headY + ry * 0.4);
    ctx.quadraticCurveTo(cx - rx * 1.1, headY + drop * 0.6, cx - rx * 0.85, headY + drop * 0.86);
    ctx.stroke();
  } else if (style === 'silverWavy') {
    ctx.beginPath();
    ctx.ellipse(cx, headY + ry * 0.1, rx * 1.24, ry * 1.05, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (style === 'curlyFull') {
    const puffs: [number, number, number][] = [
      [-rx * 0.95, -ry * 0.35, 3.1],
      [rx * 0.95, -ry * 0.35, 3.1],
      [-rx * 1.05, ry * 0.12, 2.7],
      [rx * 1.05, ry * 0.12, 2.7],
      [-rx * 0.55, -ry * 0.9, 3.2],
      [rx * 0.55, -ry * 0.9, 3.2],
      [0, -ry * 1.05, 3.4],
    ];
    for (const [dx, dy, rad] of puffs) {
      ctx.beginPath();
      ctx.arc(cx + dx, headY + dy, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (style === 'highBun') {
    // Neat chignon / bun at top-back of head
    ctx.beginPath();
    ctx.arc(cx + rx * 0.12, headY - ry * 1.12, rx * 0.54, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = highlight;
    ctx.beginPath();
    ctx.ellipse(cx - rx * 0.04, headY - ry * 1.24, rx * 0.22, ry * 0.12, -0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (style === 'ponytailRight' || style === 'capPonytailFemale') {
    // Flowing ponytail sticking cleanly out to the right side behind head/cap
    ctx.beginPath();
    ctx.moveTo(cx + rx * 0.72, headY - ry * 0.18);
    ctx.quadraticCurveTo(cx + rx * 1.72, headY - ry * 0.15, cx + rx * 1.56, headY + ry * 0.98);
    ctx.quadraticCurveTo(cx + rx * 1.12, headY + ry * 1.18, cx + rx * 0.96, headY + ry * 0.62);
    ctx.quadraticCurveTo(cx + rx * 1.08, headY + ry * 0.18, cx + rx * 0.65, headY + ry * 0.12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Hair tie band
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(cx + rx * 0.78, headY - ry * 0.16, 1.8, 2.6);
  } else if (style === 'capBunFemale') {
    // Low neat bun peeking out behind security/staff cap
    ctx.beginPath();
    ctx.arc(cx + rx * 0.96, headY + ry * 0.22, rx * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawFrontHair(
  ctx: CanvasRenderingContext2D,
  cx: number,
  headY: number,
  rx: number,
  ry: number,
  style: HairStyle,
  color: string,
  highlight: string
): void {
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.1;

  if (style === 'shortNeat' || style === 'shortSidePart' || style === 'athleticShort') {
    ctx.beginPath();
    ctx.arc(cx, headY - ry * 0.12, rx * 1.06, Math.PI * 0.96, Math.PI * 2.04);
    if (style === 'shortSidePart') {
      ctx.quadraticCurveTo(cx + rx * 0.45, headY - ry * 0.26, cx + rx * 0.15, headY - ry * 0.56);
      ctx.quadraticCurveTo(cx - rx * 0.42, headY - ry * 0.30, cx - rx * 1.04, headY - ry * 0.12);
    } else {
      ctx.quadraticCurveTo(cx + rx * 0.45, headY - ry * 0.46, cx, headY - ry * 0.42);
      ctx.quadraticCurveTo(cx - rx * 0.5, headY - ry * 0.44, cx - rx * 1.04, headY - ry * 0.12);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sunlit crown highlight
    ctx.fillStyle = highlight;
    ctx.beginPath();
    ctx.ellipse(cx - rx * 0.28, headY - ry * 0.72, rx * 0.38, ry * 0.16, -0.25, 0, Math.PI * 2);
    ctx.fill();
  } else if (style === 'saltPepper') {
    ctx.beginPath();
    ctx.arc(cx, headY - ry * 0.14, rx * 1.05, Math.PI * 0.95, Math.PI * 2.05);
    ctx.quadraticCurveTo(cx + rx * 0.45, headY - ry * 0.38, cx, headY - ry * 0.54);
    ctx.quadraticCurveTo(cx - rx * 0.45, headY - ry * 0.38, cx - rx * 1.03, headY - ry * 0.14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Silver temple streaks
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(cx - rx * 0.98, headY - ry * 0.24, 1.5, 2.2);
    ctx.fillRect(cx + rx * 0.83, headY - ry * 0.24, 1.5, 2.2);
    ctx.fillStyle = highlight;
    ctx.beginPath();
    ctx.ellipse(cx - rx * 0.25, headY - ry * 0.74, rx * 0.34, ry * 0.14, -0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (style === 'longWavy' || style === 'highBun' || style === 'ponytailRight') {
    // Parted front bangs framing face
    ctx.beginPath();
    ctx.arc(cx, headY - ry * 0.10, rx * 1.07, Math.PI * 0.98, Math.PI * 2.02);
    ctx.quadraticCurveTo(cx + rx * 0.58, headY - ry * 0.18, cx + rx * 0.12, headY - ry * 0.56);
    ctx.quadraticCurveTo(cx - rx * 0.36, headY - ry * 0.24, cx - rx * 1.06, headY - ry * 0.08);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = highlight;
    ctx.beginPath();
    ctx.ellipse(cx - rx * 0.28, headY - ry * 0.70, rx * 0.36, ry * 0.15, -0.22, 0, Math.PI * 2);
    ctx.fill();
  } else if (style === 'silverWavy') {
    // Soft scalloped silver-white waves framing face
    ctx.beginPath();
    ctx.arc(cx, headY - ry * 0.10, rx * 1.10, Math.PI * 0.95, Math.PI * 2.05);
    ctx.quadraticCurveTo(cx + rx * 0.62, headY - ry * 0.24, cx + rx * 0.18, headY - ry * 0.48);
    ctx.quadraticCurveTo(cx - rx * 0.22, headY - ry * 0.28, cx - rx * 0.64, headY - ry * 0.36);
    ctx.quadraticCurveTo(cx - rx * 0.92, headY - ry * 0.20, cx - rx * 1.08, headY - ry * 0.05);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = highlight;
    ctx.beginPath();
    ctx.ellipse(cx - rx * 0.26, headY - ry * 0.72, rx * 0.42, ry * 0.16, -0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (style === 'curlyFull') {
    const frontCurls: [number, number, number][] = [
      [-rx * 0.76, -ry * 0.66, 2.3],
      [-rx * 0.28, -ry * 0.82, 2.5],
      [rx * 0.26, -ry * 0.80, 2.4],
      [rx * 0.74, -ry * 0.62, 2.2],
    ];
    for (const [dx, dy, rad] of frontCurls) {
      ctx.beginPath();
      ctx.arc(cx + dx, headY + dy, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = highlight;
    ctx.beginPath();
    ctx.arc(cx - rx * 0.35, headY - ry * 0.86, 1.0, 0, Math.PI * 2);
    ctx.arc(cx + rx * 0.18, headY - ry * 0.86, 0.9, 0, Math.PI * 2);
    ctx.fill();
  } else if (
    style === 'capTuckedMale' ||
    style === 'capPonytailFemale' ||
    style === 'capBunFemale' ||
    style === 'visorWavyFemale'
  ) {
    // Natural side hair tufts peeking under cap/visor brim
    ctx.beginPath();
    ctx.ellipse(cx - rx * 0.84, headY - ry * 0.18, 1.35, 1.85, 0.18, 0, Math.PI * 2);
    ctx.ellipse(cx + rx * 0.84, headY - ry * 0.18, 1.35, 1.85, -0.18, 0, Math.PI * 2);
    ctx.fill();
    if (style === 'visorWavyFemale' || style === 'capPonytailFemale') {
      // Soft side-swept fringe under visor/cap
      ctx.beginPath();
      ctx.moveTo(cx - rx * 0.88, headY - ry * 0.38);
      ctx.quadraticCurveTo(cx - rx * 0.22, headY - ry * 0.24, cx + rx * 0.34, headY - ry * 0.44);
      ctx.lineTo(cx + rx * 0.34, headY - ry * 0.56);
      ctx.lineTo(cx - rx * 0.88, headY - ry * 0.54);
      ctx.closePath();
      ctx.fill();
    }
  }

  ctx.restore();
}

interface LowerBodyOptions {
  stride?: number;
  legTopY: number;
  footY: number;
  trouserColor: string;
  trouserHighlight: string;
  shoeColor: string;
  shoeSoleColor?: string;
  shoeStyle?: 'sneaker' | 'boot' | 'dress' | 'loafer';
  skirt?: {
    color: string;
    highlight: string;
    calfSkin: SkinPalette;
    hemY: number;
  };
  stripeColor?: string;
  outline?: string;
}

function drawLowerBody(
  ctx: CanvasRenderingContext2D,
  cx: number,
  opts: LowerBodyOptions
): void {
  const outline = opts.outline ?? INK_WARM;
  const footY = opts.footY;
  const legTopY = opts.legTopY;
  const legH = Math.max(6, footY - legTopY - 0.8);

  // Shoes / Boots planted cleanly around y = h - 7
  const drawShoe = (sx: number, sy: number, tilt: number) => {
    ctx.save();
    // Sole
    ctx.fillStyle = opts.shoeSoleColor ?? '#1c1917';
    ctx.beginPath();
    ctx.ellipse(sx, sy + 1.15, 3.35, 1.55, tilt, 0, Math.PI * 2);
    ctx.fill();

    // Shoe upper
    ctx.fillStyle = opts.shoeColor;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(sx, sy + 0.1, 3.2, 1.85, tilt, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Sneaker toe cap or boot shine
    if (opts.shoeStyle === 'sneaker') {
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.ellipse(sx + (tilt < 0 ? -0.9 : 0.9), sy + 0.7, 1.35, 0.7, tilt, 0, Math.PI * 2);
      ctx.fill();
    } else if (opts.shoeStyle === 'boot' || opts.shoeStyle === 'dress') {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.26)';
      ctx.beginPath();
      ctx.ellipse(sx - 0.5, sy - 0.55, 1.15, 0.45, -0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  const stride = opts.stride ?? 0;
  drawShoe(cx - 3.6 - stride * .4, footY - Math.max(0, stride), -0.09);
  drawShoe(cx + 3.6 - stride * .4, footY + 0.45 + Math.min(0, stride), 0.09);

  if (opts.skirt) {
    // Calves below skirt hem
    const { calfSkin, color, highlight, hemY } = opts.skirt;
    ctx.fillStyle = calfSkin.base;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.05;
    rrect(ctx, cx - 4.7, hemY - 1.2, 3.0, footY - hemY + 0.9, 1.2);
    ctx.fill();
    ctx.stroke();
    rrect(ctx, cx + 1.7, hemY - 1.2, 3.0, footY - hemY + 1.3, 1.2);
    ctx.fill();
    ctx.stroke();

    // Flowing A-line skirt
    const sGrad = ctx.createLinearGradient(cx - 6, legTopY, cx + 6, hemY);
    sGrad.addColorStop(0, highlight);
    sGrad.addColorStop(0.65, color);
    sGrad.addColorStop(1, color);
    ctx.fillStyle = sGrad;
    ctx.beginPath();
    ctx.moveTo(cx - 5.2, legTopY);
    ctx.lineTo(cx + 5.2, legTopY);
    ctx.lineTo(cx + 7.2, hemY);
    ctx.quadraticCurveTo(cx, hemY + 1.2, cx - 7.2, hemY);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    return;
  }

  // Trousers (left & right legs with sunlit front crease highlight)
  const drawLeg = (lx: number, hLen: number) => {
    const grad = ctx.createLinearGradient(lx, legTopY, lx + 4.8, legTopY);
    grad.addColorStop(0, opts.trouserHighlight);
    grad.addColorStop(0.55, opts.trouserColor);
    grad.addColorStop(1, opts.trouserColor);
    ctx.fillStyle = grad;
    rrect(ctx, lx, legTopY, 4.7, hLen, 1.9);
    ctx.fill();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.15;
    ctx.stroke();

    if (opts.stripeColor) {
      ctx.fillStyle = opts.stripeColor;
      ctx.fillRect(lx < cx ? lx + 0.5 : lx + 3.4, legTopY + 1.2, 0.9, hLen - 2.4);
    }
  };

  drawLeg(cx - 5.4, legH);
  drawLeg(cx + 0.7, legH + 0.5);
}

function drawArm(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  width: number,
  sleeveColor: string,
  sleeveHighlight: string,
  skin: SkinPalette,
  cuffColor?: string,
  outline = INK_WARM
): void {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  const angle = Math.atan2(dy, dx);

  ctx.save();
  ctx.translate(x1, y1);
  ctx.rotate(angle);

  // Sleeve capsule
  const grad = ctx.createLinearGradient(0, -width * 0.5, 0, width * 0.5);
  grad.addColorStop(0, sleeveHighlight);
  grad.addColorStop(0.6, sleeveColor);
  grad.addColorStop(1, sleeveColor);
  ctx.fillStyle = grad;
  rrect(ctx, -width * 0.35, -width * 0.5, len + width * 0.35, width, width * 0.48);
  ctx.fill();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.15;
  ctx.stroke();

  // Optional cuff band
  if (cuffColor) {
    ctx.fillStyle = cuffColor;
    ctx.fillRect(len - 2.1, -width * 0.45, 1.6, width * 0.9);
  }

  // Hand at end of sleeve
  ctx.fillStyle = skin.base;
  ctx.beginPath();
  ctx.arc(len + 0.6, 0, width * 0.44, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 0.95;
  ctx.stroke();

  ctx.restore();
}

function drawBaseTorso(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topY: number,
  w: number,
  h: number,
  color: string,
  highlight: string,
  outline = INK_WARM
): void {
  const grad = ctx.createLinearGradient(cx - w * 0.5, topY, cx + w * 0.5, topY + h);
  grad.addColorStop(0, highlight);
  grad.addColorStop(0.55, color);
  grad.addColorStop(1, color);
  ctx.fillStyle = grad;
  rrect(ctx, cx - w * 0.5, topY, w, h, 4.2);
  ctx.fill();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.25;
  ctx.stroke();
}

function drawBaseballCap(
  ctx: CanvasRenderingContext2D,
  cx: number,
  headY: number,
  rx: number,
  ry: number,
  capColor: string,
  capHighlight: string,
  visorColor: string,
  emblemColor?: string,
  goldVisorTrim = false
): void {
  ctx.save();
  // Cap crown
  const grad = ctx.createLinearGradient(cx - rx, headY - ry, cx + rx, headY - ry * 0.2);
  grad.addColorStop(0, capHighlight);
  grad.addColorStop(0.65, capColor);
  grad.addColorStop(1, capColor);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, headY - ry * 0.22, rx * 1.07, Math.PI, Math.PI * 2);
  ctx.lineTo(cx + rx * 1.07, headY - ry * 0.26);
  ctx.quadraticCurveTo(cx, headY - ry * 0.44, cx - rx * 1.07, headY - ry * 0.26);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.15;
  ctx.stroke();

  // Top button
  ctx.fillStyle = capHighlight;
  ctx.beginPath();
  ctx.arc(cx, headY - ry * 1.26, 0.9, 0, Math.PI * 2);
  ctx.fill();

  // Small front emblem patch
  if (emblemColor) {
    ctx.fillStyle = emblemColor;
    rrect(ctx, cx - 1.7, headY - ry * 0.92, 3.4, 2.2, 0.7);
    ctx.fill();
  }

  // Curved front visor
  ctx.fillStyle = visorColor;
  ctx.beginPath();
  ctx.ellipse(cx + 0.5, headY - ry * 0.34, rx * 1.18, ry * 0.24, 0.03, Math.PI * 0.94, Math.PI * 2.06);
  ctx.quadraticCurveTo(cx + 0.5, headY - ry * 0.14, cx - rx * 1.12, headY - ry * 0.34);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.05;
  ctx.stroke();

  if (goldVisorTrim) {
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(cx - rx * 0.92, headY - ry * 0.30);
    ctx.quadraticCurveTo(cx + 0.5, headY - ry * 0.19, cx + rx * 0.95, headY - ry * 0.30);
    ctx.stroke();
  }
  ctx.restore();
}

function drawHardHat(
  ctx: CanvasRenderingContext2D,
  cx: number,
  headY: number,
  rx: number,
  ry: number,
  color: string,
  highlight: string
): void {
  ctx.save();
  const grad = ctx.createLinearGradient(cx - rx, headY - ry * 1.2, cx + rx, headY - ry * 0.2);
  grad.addColorStop(0, highlight);
  grad.addColorStop(0.65, color);
  grad.addColorStop(1, color);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, headY - ry * 0.26, rx * 1.14, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.15;
  ctx.stroke();

  // Center structural ridge
  ctx.fillStyle = highlight;
  rrect(ctx, cx - 1.35, headY - ry * 1.44, 2.7, ry * 0.85, 1.1);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 0.85;
  ctx.stroke();

  // Hard hat brim
  ctx.fillStyle = color;
  rrect(ctx, cx - rx * 1.28, headY - ry * 0.40, rx * 2.56, 2.2, 1.0);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.05;
  ctx.stroke();
  ctx.restore();
}

// ============================================================================
// PART A: 12 DISTINCT REALISTIC 2.5D HUMAN NPCs / PEDESTRIANS (38x48)
// ============================================================================

/** pedestrian_0: Casual young man (denim jacket over white tee, brown short hair, sneakers) */
function drawPedestrian0(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const cx = w / 2;
  const footY = h - 7;
  const headY = 12.6;
  drawContactShadow(ctx, cx, h - 5, 9.6, 3.6);

  drawLowerBody(ctx, cx, {
    legTopY: 30.5,
    footY,
    trouserColor: '#475569',
    trouserHighlight: '#64748b',
    shoeColor: '#dc2626',
    shoeSoleColor: '#f8fafc',
    shoeStyle: 'sneaker',
  });

  drawArm(ctx, cx - 6.6, 21.2, cx - 9.0, 29.8, 3.4, '#2563eb', '#60a5fa', SKIN.warmPeach, '#1d4ed8');
  drawArm(ctx, cx + 6.6, 21.2, cx + 9.0, 29.5, 3.4, '#2563eb', '#60a5fa', SKIN.warmPeach, '#1d4ed8');

  // Denim jacket torso
  drawBaseTorso(ctx, cx, 19.2, 13.4, 12.6, '#2563eb', '#60a5fa');

  // White crewneck tee underneath open denim front
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(cx - 2.3, 19.8, 4.6, 11.4);
  ctx.strokeStyle = '#1e3a8a';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(cx - 2.4, 19.8);
  ctx.lineTo(cx - 2.4, 31.2);
  ctx.moveTo(cx + 2.4, 19.8);
  ctx.lineTo(cx + 2.4, 31.2);
  ctx.stroke();

  // Denim collar lapels & pocket flaps
  ctx.fillStyle = '#3b82f6';
  ctx.fillRect(cx - 5.4, 23.8, 2.2, 1.5);
  ctx.fillRect(cx + 3.2, 23.8, 2.2, 1.5);
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(cx - 4.4, 24.3, 0.7, 0.7);
  ctx.fillRect(cx + 3.9, 24.3, 0.7, 0.7);

  drawHumanHead(ctx, cx, headY, 5.3, 5.8, {
    skin: SKIN.warmPeach,
    browColor: '#4a2e1a',
  });
  drawFrontHair(ctx, cx, headY, 5.3, 5.8, 'shortSidePart', '#5c3a21', '#8b5e3c');
}

/** pedestrian_1: Casual woman (burgundy cardigan, long dark hair, shoulder tote bag) */
function drawPedestrian1(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const cx = w / 2;
  const footY = h - 7;
  const headY = 12.6;
  drawContactShadow(ctx, cx, h - 5, 9.6, 3.6);

  drawBackHair(ctx, cx, headY, 5.1, 5.6, 'longWavy', '#261b16', '#4a372e');

  drawLowerBody(ctx, cx, {
    legTopY: 30.5,
    footY,
    trouserColor: '#1e3a5f',
    trouserHighlight: '#33598a',
    shoeColor: '#5c3a21',
    shoeStyle: 'loafer',
  });

  drawArm(ctx, cx - 6.0, 21.2, cx - 8.4, 29.8, 3.0, '#881337', '#be123c', SKIN.olive);
  drawArm(ctx, cx + 6.0, 21.2, cx + 8.6, 29.5, 3.0, '#881337', '#be123c', SKIN.olive);

  // Burgundy cardigan over cream blouse
  drawBaseTorso(ctx, cx, 19.3, 12.4, 12.4, '#881337', '#be123c');
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.moveTo(cx - 2.4, 19.6);
  ctx.lineTo(cx + 2.4, 19.6);
  ctx.lineTo(cx + 1.5, 31.2);
  ctx.lineTo(cx - 1.5, 31.2);
  ctx.closePath();
  ctx.fill();

  // Cardigan buttons
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.arc(cx - 2.2, 23.2, 0.55, 0, Math.PI * 2);
  ctx.arc(cx - 2.2, 26.2, 0.55, 0, Math.PI * 2);
  ctx.arc(cx - 2.2, 29.2, 0.55, 0, Math.PI * 2);
  ctx.fill();

  // Canvas shoulder tote bag hanging on right side
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(cx + 4.4, 20.0);
  ctx.lineTo(cx + 9.2, 28.0);
  ctx.stroke();

  ctx.fillStyle = '#e7d5b8';
  rrect(ctx, cx + 6.8, 27.2, 6.8, 7.2, 1.6);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.05;
  ctx.stroke();
  ctx.fillStyle = '#b45309';
  ctx.fillRect(cx + 7.2, 29.4, 6.0, 1.3);

  drawHumanHead(ctx, cx, headY, 5.1, 5.6, {
    skin: SKIN.olive,
    browColor: '#261b16',
    lipTint: '#9f3b4a',
  });
  drawFrontHair(ctx, cx, headY, 5.1, 5.6, 'longWavy', '#261b16', '#574136');
}

/** pedestrian_2: Student (mustard hoodie, backpack straps, curly dark hair) */
function drawPedestrian2(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const cx = w / 2;
  const footY = h - 7;
  const headY = 12.8;
  drawContactShadow(ctx, cx, h - 5, 9.6, 3.6);

  // Backpack peeking behind shoulders
  ctx.fillStyle = '#1e3a5f';
  rrect(ctx, cx - 8.2, 19.6, 16.4, 11.4, 3.4);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.1;
  ctx.stroke();

  drawBackHair(ctx, cx, headY, 5.2, 5.6, 'curlyFull', '#1c1917', '#44403c');

  drawLowerBody(ctx, cx, {
    legTopY: 30.5,
    footY,
    trouserColor: '#1e293b',
    trouserHighlight: '#334155',
    shoeColor: '#e2e8f0',
    shoeSoleColor: '#334155',
    shoeStyle: 'sneaker',
  });

  drawArm(ctx, cx - 6.6, 21.2, cx - 8.8, 29.8, 3.4, '#d97706', '#f59e0b', SKIN.tan, '#b45309');
  drawArm(ctx, cx + 6.6, 21.2, cx + 8.8, 29.8, 3.4, '#d97706', '#f59e0b', SKIN.tan, '#b45309');

  // Mustard hoodie torso
  drawBaseTorso(ctx, cx, 19.2, 13.4, 12.6, '#d97706', '#fbbf24');

  // Hoodie kangaroo pocket
  ctx.fillStyle = '#b45309';
  rrect(ctx, cx - 4.4, 26.8, 8.8, 3.8, 1.4);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 0.85;
  ctx.stroke();

  // Cream drawstrings
  ctx.strokeStyle = '#fffbeb';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(cx - 1.5, 20.0);
  ctx.lineTo(cx - 1.7, 24.4);
  ctx.moveTo(cx + 1.5, 20.0);
  ctx.lineTo(cx + 1.7, 24.4);
  ctx.stroke();

  // Dark navy backpack shoulder straps across chest
  ctx.fillStyle = '#1e3a5f';
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 0.8;
  rrect(ctx, cx - 5.6, 19.4, 2.0, 10.6, 0.7);
  ctx.fill();
  ctx.stroke();
  rrect(ctx, cx + 3.6, 19.4, 2.0, 10.6, 0.7);
  ctx.fill();
  ctx.stroke();

  drawHumanHead(ctx, cx, headY, 5.2, 5.6, {
    skin: SKIN.tan,
    browColor: '#1c1917',
  });
  drawFrontHair(ctx, cx, headY, 5.2, 5.6, 'curlyFull', '#1c1917', '#57534e');
}

/** pedestrian_3: Tourist / traveler (straw sun hat, light aqua shirt, sunglasses, small travel bag) */
function drawPedestrian3(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const cx = w / 2;
  const footY = h - 7;
  const headY = 13.0;
  drawContactShadow(ctx, cx, h - 5, 9.8, 3.6);

  drawLowerBody(ctx, cx, {
    legTopY: 30.5,
    footY,
    trouserColor: '#c2a67d',
    trouserHighlight: '#dcc49e',
    shoeColor: '#92400e',
    shoeStyle: 'loafer',
  });

  drawArm(ctx, cx - 6.5, 21.2, cx - 8.6, 29.8, 3.2, '#38bdf8', '#7dd3fc', SKIN.fair);
  drawArm(ctx, cx + 6.5, 21.2, cx + 8.8, 29.2, 3.2, '#38bdf8', '#7dd3fc', SKIN.fair);

  // Light aqua resort shirt
  drawBaseTorso(ctx, cx, 19.4, 13.2, 12.2, '#38bdf8', '#7dd3fc');
  // Shirt collar & crisp white resort button placket
  ctx.fillStyle = '#e0f2fe';
  ctx.beginPath();
  ctx.moveTo(cx - 3.2, 19.6);
  ctx.lineTo(cx, 22.4);
  ctx.lineTo(cx + 3.2, 19.6);
  ctx.closePath();
  ctx.fill();

  // Crossbody strap + compact camera/travel bag
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(cx - 4.4, 19.8);
  ctx.lineTo(cx + 6.8, 29.2);
  ctx.stroke();

  ctx.fillStyle = '#b45309';
  rrect(ctx, cx + 5.6, 28.0, 6.4, 5.4, 1.4);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.05;
  ctx.stroke();
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(cx + 8.0, 29.4, 1.6, 1.3);

  drawHumanHead(ctx, cx, headY, 5.2, 5.6, {
    skin: SKIN.fair,
    browColor: '#854d0e',
    sunglasses: true,
    sunglassesTint: '#0f172a',
  });
  drawFrontHair(ctx, cx, headY, 5.2, 5.6, 'capTuckedMale', '#a16207', '#ca8a04');

  // Woven straw sun hat with teal ribbon band
  ctx.save();
  // Wide straw brim
  ctx.fillStyle = '#eab308';
  ctx.beginPath();
  ctx.ellipse(cx, headY - 2.3, 9.2, 2.7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.1;
  ctx.stroke();
  // Hat crown
  const hGrad = ctx.createLinearGradient(cx - 5, headY - 8.5, cx + 5, headY - 2.5);
  hGrad.addColorStop(0, '#fef08a');
  hGrad.addColorStop(0.65, '#eab308');
  hGrad.addColorStop(1, '#ca8a04');
  ctx.fillStyle = hGrad;
  rrect(ctx, cx - 5.2, headY - 7.8, 10.4, 5.6, 2.6);
  ctx.fill();
  ctx.stroke();
  // Aqua ribbon band
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(cx - 5.0, headY - 4.1, 10.0, 1.5);
  ctx.restore();
}

/** pedestrian_4: Construction / dump-truck driver (yellow hard hat, high-vis orange-yellow reflective safety vest over grey shirt, rugged work boots) */
function drawPedestrian4(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const cx = w / 2;
  const footY = h - 7;
  const headY = 13.0;
  drawContactShadow(ctx, cx, h - 5, 10.2, 3.7);

  drawLowerBody(ctx, cx, {
    legTopY: 30.5,
    footY,
    trouserColor: '#334155',
    trouserHighlight: '#475569',
    shoeColor: '#92400e',
    shoeSoleColor: '#1c1917',
    shoeStyle: 'boot',
  });

  // Grey work shirt sleeves
  drawArm(ctx, cx - 7.0, 21.2, cx - 9.4, 29.8, 3.6, '#64748b', '#94a3b8', SKIN.tan);
  drawArm(ctx, cx + 7.0, 21.2, cx + 9.4, 29.8, 3.6, '#64748b', '#94a3b8', SKIN.tan);

  // Grey base work shirt
  drawBaseTorso(ctx, cx, 19.2, 14.2, 12.6, '#64748b', '#94a3b8');

  // High-vis orange-yellow safety vest
  ctx.save();
  rrect(ctx, cx - 6.8, 19.4, 13.6, 12.2, 3.6);
  ctx.clip();
  const vestGrad = ctx.createLinearGradient(cx - 7, 19, cx + 7, 31);
  vestGrad.addColorStop(0, '#facc15');
  vestGrad.addColorStop(0.5, '#f97316');
  vestGrad.addColorStop(1, '#ea580c');
  ctx.fillStyle = vestGrad;
  ctx.fillRect(cx - 7, 19.4, 14, 12.4);

  // Grey collar V opening
  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.moveTo(cx - 2.6, 19.4);
  ctx.lineTo(cx + 2.6, 19.4);
  ctx.lineTo(cx, 23.0);
  ctx.closePath();
  ctx.fill();

  // Silver reflective stripes (2 vertical + 1 horizontal)
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(cx - 4.8, 19.5, 1.5, 12.0);
  ctx.fillRect(cx + 3.3, 19.5, 1.5, 12.0);
  ctx.fillRect(cx - 7.0, 27.6, 14.0, 1.6);
  ctx.restore();

  // Re-stroke torso outline cleanly
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.25;
  rrect(ctx, cx - 7.1, 19.2, 14.2, 12.6, 4.2);
  ctx.stroke();

  drawHumanHead(ctx, cx, headY, 5.4, 5.7, {
    skin: SKIN.tan,
    browColor: '#3f2a1d',
    facialHair: 'shortBeard',
    facialHairColor: '#4a3222',
  });
  drawFrontHair(ctx, cx, headY, 5.4, 5.7, 'capTuckedMale', '#3f2a1d', '#6b4c35');
  drawHardHat(ctx, cx, headY, 5.4, 5.7, '#f59e0b', '#fef08a');
}

/** pedestrian_5: Motorcycle rider (black leather biker jacket, holding helmet under arm, boots) */
function drawPedestrian5(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const cx = w / 2;
  const footY = h - 7;
  const headY = 12.6;
  drawContactShadow(ctx, cx, h - 5, 10.0, 3.7);

  drawLowerBody(ctx, cx, {
    legTopY: 30.5,
    footY,
    trouserColor: '#1e293b',
    trouserHighlight: '#334155',
    shoeColor: '#18181b',
    shoeStyle: 'boot',
  });

  // Left arm relaxed, right arm tucked around motorcycle helmet
  drawArm(ctx, cx - 6.8, 21.2, cx - 9.0, 29.8, 3.5, '#18181b', '#3f3f46', SKIN.olive, '#52525b');
  drawArm(ctx, cx + 6.8, 21.2, cx + 9.4, 28.6, 3.5, '#18181b', '#3f3f46', SKIN.olive, '#52525b');

  // Black leather biker jacket
  drawBaseTorso(ctx, cx, 19.2, 13.8, 12.4, '#18181b', '#3f3f46', INK_SLATE);

  // Red stripe accent & diagonal silver zipper
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(cx - 6.2, 23.0, 12.4, 1.5);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  ctx.moveTo(cx + 1.8, 19.8);
  ctx.lineTo(cx - 0.6, 30.8);
  ctx.stroke();

  // Dark charcoal tee at collar
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.moveTo(cx - 2.6, 19.5);
  ctx.lineTo(cx + 2.6, 19.5);
  ctx.lineTo(cx, 22.4);
  ctx.closePath();
  ctx.fill();

  // Glossy full-face motorcycle helmet held under right arm
  ctx.save();
  const hx = cx + 10.2;
  const hy = 27.6;
  const helGrad = ctx.createRadialGradient(hx - 1.5, hy - 1.6, 0.8, hx, hy, 5.2);
  helGrad.addColorStop(0, '#f87171');
  helGrad.addColorStop(0.55, '#dc2626');
  helGrad.addColorStop(1, '#7f1d1d');
  ctx.fillStyle = helGrad;
  ctx.beginPath();
  ctx.arc(hx, hy, 4.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.15;
  ctx.stroke();
  // Tinted helmet visor
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.ellipse(hx + 1.5, hy + 0.2, 2.7, 1.8, 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.beginPath();
  ctx.ellipse(hx + 1.0, hy - 0.4, 1.2, 0.45, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  drawHumanHead(ctx, cx, headY, 5.3, 5.7, {
    skin: SKIN.olive,
    browColor: '#1c1917',
    facialHair: 'shortBeard',
    facialHairColor: '#292524',
  });
  drawFrontHair(ctx, cx, headY, 5.3, 5.7, 'shortNeat', '#1c1917', '#52525b');
}

/** pedestrian_6: Business executive / VIP passenger (navy tailored suit, crimson tie, brown leather briefcase) */
function drawPedestrian6(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const cx = w / 2;
  const footY = h - 7;
  const headY = 12.5;
  drawContactShadow(ctx, cx, h - 5, 9.8, 3.6);

  drawLowerBody(ctx, cx, {
    legTopY: 30.5,
    footY,
    trouserColor: '#172554',
    trouserHighlight: '#1e3a8a',
    shoeColor: '#291d16',
    shoeStyle: 'dress',
  });

  drawArm(ctx, cx - 6.6, 21.2, cx - 8.6, 29.8, 3.3, '#172554', '#1e3a8a', SKIN.fair, '#ffffff');
  drawArm(ctx, cx + 6.6, 21.2, cx + 9.0, 29.8, 3.3, '#172554', '#1e3a8a', SKIN.fair, '#ffffff');

  // Navy tailored suit jacket
  drawBaseTorso(ctx, cx, 19.2, 13.6, 12.8, '#172554', '#1e3a8a', INK_SLATE);

  // Crisp white dress shirt V + crimson silk tie
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(cx - 2.9, 19.5);
  ctx.lineTo(cx + 2.9, 19.5);
  ctx.lineTo(cx, 25.8);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.moveTo(cx - 0.9, 19.8);
  ctx.lineTo(cx + 0.9, 19.8);
  ctx.lineTo(cx + 1.2, 24.4);
  ctx.lineTo(cx, 26.2);
  ctx.lineTo(cx - 1.2, 24.4);
  ctx.closePath();
  ctx.fill();

  // Suit pocket square
  ctx.fillStyle = '#fef2f2';
  ctx.fillRect(cx + 2.8, 22.8, 2.0, 1.0);

  // Brown leather briefcase held in right hand
  ctx.save();
  const bx = cx + 7.4;
  const by = 30.6;
  // Handle
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(bx + 3.6, by, 1.6, Math.PI, Math.PI * 2);
  ctx.stroke();
  // Case body
  const bGrad = ctx.createLinearGradient(bx, by, bx + 7.4, by + 6.4);
  bGrad.addColorStop(0, '#a16207');
  bGrad.addColorStop(0.55, '#78350f');
  bGrad.addColorStop(1, '#451a03');
  ctx.fillStyle = bGrad;
  rrect(ctx, bx, by, 7.4, 5.8, 1.2);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.05;
  ctx.stroke();
  // Brass clasps
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(bx + 1.5, by + 1.4, 1.0, 1.0);
  ctx.fillRect(bx + 4.9, by + 1.4, 1.0, 1.0);
  ctx.restore();

  drawHumanHead(ctx, cx, headY, 5.2, 5.7, {
    skin: SKIN.fair,
    browColor: '#33241a',
  });
  drawFrontHair(ctx, cx, headY, 5.2, 5.7, 'shortSidePart', '#2b211a', '#574438');
}

/** pedestrian_7: Businesswoman / VIP passenger (warm beige trench coat/blazer, neat bun hairstyle, structured handbag) */
function drawPedestrian7(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const cx = w / 2;
  const footY = h - 7;
  const headY = 12.6;
  drawContactShadow(ctx, cx, h - 5, 9.6, 3.6);

  drawBackHair(ctx, cx, headY, 5.1, 5.6, 'highBun', '#3b2414', '#6b4226');

  // Pencil skirt & calves below warm beige trench coat
  drawLowerBody(ctx, cx, {
    legTopY: 30.2,
    footY,
    trouserColor: '#334155',
    trouserHighlight: '#475569',
    shoeColor: '#451a03',
    shoeStyle: 'dress',
    skirt: {
      color: '#c29b6e',
      highlight: '#e5caa3',
      calfSkin: SKIN.warmPeach,
      hemY: 36.2,
    },
  });

  drawArm(ctx, cx - 6.0, 21.2, cx - 8.2, 29.6, 3.0, '#d6b48a', '#ecd5b5', SKIN.warmPeach);
  drawArm(ctx, cx + 6.0, 21.2, cx + 8.6, 29.5, 3.0, '#d6b48a', '#ecd5b5', SKIN.warmPeach);

  // Warm beige trench blazer torso
  drawBaseTorso(ctx, cx, 19.2, 12.6, 12.8, '#d6b48a', '#f0dec2');

  // Crisp ivory inner blouse & belted waist
  ctx.fillStyle = '#fffbeb';
  ctx.beginPath();
  ctx.moveTo(cx - 2.3, 19.6);
  ctx.lineTo(cx + 2.3, 19.6);
  ctx.lineTo(cx, 24.0);
  ctx.closePath();
  ctx.fill();

  // Trench belt & double-breasted buttons
  ctx.fillStyle = '#9a7144';
  ctx.fillRect(cx - 5.9, 28.0, 11.8, 1.8);
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(cx - 0.9, 27.9, 1.8, 2.0);
  ctx.fillStyle = '#5c3a21';
  ctx.beginPath();
  ctx.arc(cx - 2.1, 24.8, 0.55, 0, Math.PI * 2);
  ctx.arc(cx + 2.1, 24.8, 0.55, 0, Math.PI * 2);
  ctx.fill();

  // Structured burgundy leather handbag held on right
  ctx.save();
  const hx = cx + 6.8;
  const hy = 29.8;
  ctx.strokeStyle = '#4c0519';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(hx + 3.2, hy, 1.6, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#881337';
  rrect(ctx, hx, hy, 6.4, 5.4, 1.3);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.05;
  ctx.stroke();
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(hx + 2.5, hy + 1.8, 1.4, 1.0);
  ctx.restore();

  drawHumanHead(ctx, cx, headY, 5.1, 5.6, {
    skin: SKIN.warmPeach,
    browColor: '#3b2414',
    lipTint: '#b91c1c',
  });
  drawFrontHair(ctx, cx, headY, 5.1, 5.6, 'highBun', '#3b2414', '#7c4d2c');
}

/** pedestrian_8: Delivery courier customer (orange-charcoal windbreaker, cap, holding small parcel box) */
function drawPedestrian8(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const cx = w / 2;
  const footY = h - 7;
  const headY = 12.8;
  drawContactShadow(ctx, cx, h - 5, 9.8, 3.6);

  drawLowerBody(ctx, cx, {
    legTopY: 30.5,
    footY,
    trouserColor: '#27272a',
    trouserHighlight: '#3f3f46',
    shoeColor: '#18181b',
    shoeSoleColor: '#f97316',
    shoeStyle: 'sneaker',
  });

  drawArm(ctx, cx - 6.6, 21.2, cx - 8.2, 29.2, 3.3, '#ea580c', '#fb923c', SKIN.caramel, '#27272a');
  drawArm(ctx, cx + 6.6, 21.2, cx + 7.6, 28.4, 3.3, '#ea580c', '#fb923c', SKIN.caramel, '#27272a');

  // Orange-charcoal courier windbreaker
  drawBaseTorso(ctx, cx, 19.2, 13.4, 12.6, '#ea580c', '#fb923c');
  ctx.save();
  rrect(ctx, cx - 6.7, 19.2, 13.4, 12.6, 4.2);
  ctx.clip();
  ctx.fillStyle = '#27272a';
  ctx.fillRect(cx - 7, 26.2, 14, 6);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(cx - 7, 25.0, 14, 1.3);
  ctx.restore();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.2;
  rrect(ctx, cx - 6.7, 19.2, 13.4, 12.6, 4.2);
  ctx.stroke();

  // Small cardboard parcel box carried at front-right
  ctx.save();
  const px = cx + 1.6;
  const py = 25.2;
  ctx.fillStyle = '#d4a373';
  rrect(ctx, px, py, 8.8, 6.4, 1.0);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.05;
  ctx.stroke();
  // Packing tape + shipping label
  ctx.fillStyle = '#a97449';
  ctx.fillRect(px + 3.6, py + 0.4, 1.6, 5.6);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(px + 1.0, py + 1.4, 2.2, 2.0);
  ctx.restore();

  drawHumanHead(ctx, cx, headY, 5.2, 5.6, {
    skin: SKIN.caramel,
    browColor: '#1c1917',
  });
  drawFrontHair(ctx, cx, headY, 5.2, 5.6, 'capTuckedMale', '#1c1917', '#44403c');
  drawBaseballCap(ctx, cx, headY, 5.2, 5.6, '#ea580c', '#fb923c', '#27272a', '#ffffff');
}

/** pedestrian_9: Mature gentleman (salt-and-pepper hair & neat mustache, olive quilted vest over plaid shirt) */
function drawPedestrian9(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const cx = w / 2;
  const footY = h - 7;
  const headY = 12.7;
  drawContactShadow(ctx, cx, h - 5, 10.0, 3.7);

  drawLowerBody(ctx, cx, {
    legTopY: 30.5,
    footY,
    trouserColor: '#57534e',
    trouserHighlight: '#78716c',
    shoeColor: '#451a03',
    shoeStyle: 'loafer',
  });

  // Warm plaid shirt sleeves
  drawArm(ctx, cx - 6.8, 21.2, cx - 9.0, 29.8, 3.5, '#991b1b', '#dc2626', SKIN.warmPeach, '#7f1d1d');
  drawArm(ctx, cx + 6.8, 21.2, cx + 9.0, 29.8, 3.5, '#991b1b', '#dc2626', SKIN.warmPeach, '#7f1d1d');

  // Olive quilted vest over plaid shirt
  drawBaseTorso(ctx, cx, 19.2, 14.0, 12.6, '#4d7c0f', '#65a30d');

  // Subtle quilted diamond/horizontal baffle stitching on vest
  ctx.strokeStyle = 'rgba(30, 41, 15, 0.35)';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(cx - 6.0, 23.4);
  ctx.lineTo(cx + 6.0, 23.4);
  ctx.moveTo(cx - 6.0, 26.8);
  ctx.lineTo(cx + 6.0, 26.8);
  ctx.moveTo(cx, 20.6);
  ctx.lineTo(cx, 31.2);
  ctx.stroke();

  // Plaid shirt collar peeking at neck
  ctx.fillStyle = '#b91c1c';
  ctx.beginPath();
  ctx.moveTo(cx - 3.0, 19.4);
  ctx.lineTo(cx + 3.0, 19.4);
  ctx.lineTo(cx, 22.8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.moveTo(cx, 19.5);
  ctx.lineTo(cx, 22.3);
  ctx.stroke();

  drawHumanHead(ctx, cx, headY, 5.3, 5.7, {
    skin: SKIN.warmPeach,
    browColor: '#64748b',
    facialHair: 'silverMustache',
  });
  drawFrontHair(ctx, cx, headY, 5.3, 5.7, 'saltPepper', '#64748b', '#e2e8f0');
}

/** pedestrian_10: Jogger / athletic visitor (teal tracksuit jacket, headband, water bottle in hand) */
function drawPedestrian10(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const cx = w / 2;
  const footY = h - 7;
  const headY = 12.6;
  drawContactShadow(ctx, cx, h - 5, 9.6, 3.6);

  drawLowerBody(ctx, cx, {
    legTopY: 30.5,
    footY,
    trouserColor: '#0f172a',
    trouserHighlight: '#1e293b',
    shoeColor: '#14b8a6',
    shoeSoleColor: '#f8fafc',
    shoeStyle: 'sneaker',
    stripeColor: '#2dd4bf',
  });

  drawArm(ctx, cx - 6.4, 21.2, cx - 8.8, 29.4, 3.2, '#0d9488', '#2dd4bf', SKIN.deepWarm, '#f8fafc');
  drawArm(ctx, cx + 6.4, 21.2, cx + 9.2, 28.4, 3.2, '#0d9488', '#2dd4bf', SKIN.deepWarm, '#f8fafc');

  // Teal athletic tracksuit jacket
  drawBaseTorso(ctx, cx, 19.2, 13.0, 12.4, '#0d9488', '#2dd4bf', INK_SLATE);

  // Crisp white athletic chevron & zip line
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(cx - 5.6, 23.2);
  ctx.lineTo(cx, 25.0);
  ctx.lineTo(cx + 5.6, 23.2);
  ctx.stroke();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(cx, 19.6);
  ctx.lineTo(cx, 31.2);
  ctx.stroke();

  // Translucent blue sport water bottle in right hand
  ctx.save();
  const wx = cx + 9.2;
  const wy = 26.6;
  ctx.fillStyle = '#38bdf8';
  rrect(ctx, wx - 1.6, wy, 3.4, 5.4, 1.1);
  ctx.fill();
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 0.95;
  ctx.stroke();
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(wx - 1.0, wy - 1.2, 2.2, 1.3);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.fillRect(wx - 0.8, wy + 0.9, 0.8, 3.2);
  ctx.restore();

  drawHumanHead(ctx, cx, headY, 5.2, 5.6, {
    skin: SKIN.deepWarm,
    browColor: '#1c1917',
  });
  drawFrontHair(ctx, cx, headY, 5.2, 5.6, 'athleticShort', '#1c1917', '#44403c');

  // Crisp white-and-coral sweat headband
  ctx.fillStyle = '#f8fafc';
  rrect(ctx, cx - 5.3, headY - 3.6, 10.6, 1.9, 0.8);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 0.8;
  ctx.stroke();
  ctx.fillStyle = '#f43f5e';
  ctx.fillRect(cx - 4.8, headY - 2.9, 9.6, 0.55);
}

/** pedestrian_11: Senior lady (silver-white wavy hair, soft lavender knit cardigan, cloth shopping bag) */
function drawPedestrian11(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const cx = w / 2;
  const footY = h - 7;
  const headY = 12.8;
  drawContactShadow(ctx, cx, h - 5, 9.6, 3.6);

  drawBackHair(ctx, cx, headY, 5.1, 5.5, 'silverWavy', '#cbd5e1', '#f8fafc');

  drawLowerBody(ctx, cx, {
    legTopY: 30.2,
    footY,
    trouserColor: '#475569',
    trouserHighlight: '#64748b',
    shoeColor: '#52525b',
    shoeStyle: 'loafer',
    skirt: {
      color: '#475569',
      highlight: '#64748b',
      calfSkin: SKIN.fair,
      hemY: 36.8,
    },
  });

  drawArm(ctx, cx - 6.1, 21.4, cx - 8.2, 29.8, 3.1, '#a78bfa', '#c4b5fd', SKIN.fair);
  drawArm(ctx, cx + 6.1, 21.4, cx + 8.6, 29.4, 3.1, '#a78bfa', '#c4b5fd', SKIN.fair);

  // Soft lavender knit cardigan
  drawBaseTorso(ctx, cx, 19.4, 12.6, 12.2, '#a78bfa', '#ddd6fe');

  // Cream blouse & pearl necklace hint
  ctx.fillStyle = '#fffbeb';
  ctx.beginPath();
  ctx.moveTo(cx - 2.4, 19.6);
  ctx.lineTo(cx + 2.4, 19.6);
  ctx.lineTo(cx, 23.6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.arc(cx + i * 0.95, 20.4 + Math.abs(i) * 0.15, 0.45, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft cloth shopping bag with sage stripe in right hand
  ctx.save();
  const bx = cx + 6.8;
  const by = 29.0;
  ctx.strokeStyle = '#65a30d';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(bx + 3.1, by, 1.5, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#f5f0e1';
  rrect(ctx, bx, by, 6.4, 6.8, 1.5);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.0;
  ctx.stroke();
  ctx.fillStyle = '#65a30d';
  ctx.fillRect(bx + 0.5, by + 2.2, 5.4, 1.3);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(bx + 0.5, by + 4.0, 5.4, 1.0);
  ctx.restore();

  drawHumanHead(ctx, cx, headY, 5.1, 5.5, {
    skin: SKIN.fair,
    browColor: '#94a3b8',
    lipTint: '#b4536b',
  });
  drawFrontHair(ctx, cx, headY, 5.1, 5.5, 'silverWavy', '#cbd5e1', '#ffffff');
}

// ============================================================================
// PART B: REALISTIC HUMAN UNIFORMED STAFF (42x52) + SENIOR Sv.4+ TRIM
// ============================================================================

function drawNameBadge(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.fillStyle = '#ffffff';
  rrect(ctx, x, y, 4.4, 2.3, 0.6);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 0.65;
  ctx.stroke();
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(x + 0.6, y + 0.6, 1.0, 1.1);
  ctx.fillStyle = '#475569';
  ctx.fillRect(x + 2.0, y + 0.9, 1.8, 0.55);
}

/**
 * Adds Senior Sv.4+ golden collar piping and a gleaming 5-point chest star pin.
 */
function drawSeniorRankTrim(
  ctx: CanvasRenderingContext2D,
  cx: number,
  collarY: number,
  starX: number,
  starY: number
): void {
  ctx.save();
  // Subtle gold collar piping
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(cx - 3.9, collarY + 0.4);
  ctx.lineTo(cx, collarY + 3.6);
  ctx.lineTo(cx + 3.9, collarY + 0.4);
  ctx.stroke();

  // Gleaming golden chest star pin
  ctx.fillStyle = '#facc15';
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 0.75;
  drawFivePointStar(ctx, starX, starY, 2.25, 1.0);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fef9c3';
  ctx.beginPath();
  ctx.arc(starX - 0.35, starY - 0.35, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ----------------------------------------------------------------------------
// 1. FUEL ATTENDANT (attendant): 3 human variants + Senior Sv.4+
// ----------------------------------------------------------------------------

function drawFuelNozzleProp(ctx: CanvasRenderingContext2D, hx: number, hy: number): void {
  ctx.save();
  // Flexible black hose curve
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(hx - 0.5, hy + 1.8);
  ctx.quadraticCurveTo(hx + 2.8, hy + 5.8, hx - 1.0, hy + 7.2);
  ctx.stroke();

  // Red Petrol Ofisi nozzle body
  ctx.fillStyle = '#dc2626';
  rrect(ctx, hx - 1.2, hy - 2.6, 5.2, 3.6, 1.1);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 0.95;
  ctx.stroke();

  // Chrome fuel spout angled slightly upward
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.moveTo(hx + 3.6, hy - 1.4);
  ctx.lineTo(hx + 7.4, hy - 3.8);
  ctx.stroke();
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 0.65;
  ctx.beginPath();
  ctx.moveTo(hx + 3.6, hy - 2.2);
  ctx.lineTo(hx + 7.4, hy - 4.6);
  ctx.stroke();
  ctx.restore();
}

function drawPosTerminalProp(ctx: CanvasRenderingContext2D, hx: number, hy: number): void {
  ctx.save();
  // Compact handheld POS terminal
  ctx.fillStyle = '#1e293b';
  rrect(ctx, hx - 1.2, hy - 3.8, 5.2, 7.2, 1.2);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 0.95;
  ctx.stroke();
  // Illuminated receipt screen
  ctx.fillStyle = '#bae6fd';
  ctx.fillRect(hx - 0.4, hy - 2.9, 3.6, 2.6);
  // Keypad dots
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(hx - 0.3, hy + 0.3, 3.4, 1.8);
  // Crisp paper receipt tip peeking out top
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(hx + 0.2, hy - 5.1, 2.4, 1.4);
  ctx.restore();
}

function drawStaffAttendant(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  variant: 0 | 1 | 2,
  senior: boolean
): void {
  const cx = w / 2;
  const footY = h - 7;
  const headY = 13.8;
  drawContactShadow(ctx, cx, h - 5, 11.2, 4.0);

  const skin = variant === 0 ? SKIN.warmPeach : variant === 1 ? SKIN.olive : SKIN.fair;
  const hairColor = variant === 0 ? '#4a2e1a' : variant === 1 ? '#292524' : '#6b3e26';
  const hairHi = variant === 0 ? '#784e30' : variant === 1 ? '#57534e' : '#9a5b39';

  if (variant === 2) {
    drawBackHair(ctx, cx, headY, 5.6, 6.0, 'capPonytailFemale', hairColor, hairHi);
  }

  // Navy corporate uniform trousers & dark work boots
  drawLowerBody(ctx, cx, {
    legTopY: 33.2,
    footY,
    trouserColor: '#1e3a8a',
    trouserHighlight: '#2563eb',
    shoeColor: '#1f242d',
    shoeStyle: 'boot',
  });

  // Crimson corporate polo sleeves
  drawArm(ctx, cx - 7.4, 22.6, cx - 10.0, 31.8, 3.8, '#dc2626', '#ef4444', skin, '#1e3a8a');
  drawArm(ctx, cx + 7.4, 22.6, cx + 10.6, 30.8, 3.8, '#dc2626', '#ef4444', skin, '#1e3a8a');

  // Petrol Ofisi crimson-red & navy corporate polo/coveralls torso
  drawBaseTorso(ctx, cx, 20.6, 15.2, 13.6, '#dc2626', '#ef4444');

  ctx.save();
  rrect(ctx, cx - 7.6, 20.6, 15.2, 13.6, 4.2);
  ctx.clip();
  // Navy lower waist & corporate yoke
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(cx - 8, 29.0, 16, 6);
  // Silver reflective chest & waist stripes
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(cx - 8, 27.2, 16, 1.8);
  ctx.fillRect(cx - 8, 24.4, 16, 1.0);
  // Crisp white polo collar
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(cx - 3.6, 20.8);
  ctx.lineTo(cx + 3.6, 20.8);
  ctx.lineTo(cx, 24.6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Re-stroke torso outline cleanly
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.3;
  rrect(ctx, cx - 7.6, 20.6, 15.2, 13.6, 4.2);
  ctx.stroke();

  // Belt with silver buckle
  ctx.fillStyle = '#1c1917';
  ctx.fillRect(cx - 7.0, 32.0, 14.0, 1.8);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(cx - 1.3, 31.9, 2.6, 2.0);

  // White corporate name badge
  drawNameBadge(ctx, cx + 1.8, 22.6);

  if (senior) {
    drawSeniorRankTrim(ctx, cx, 20.8, cx - 4.2, 23.6);
  }

  // Hand prop: realistic fuel nozzle (variants 0 & 1) or handheld POS terminal (variant 2)
  if (variant === 2) {
    drawPosTerminalProp(ctx, cx + 11.4, 30.8);
  } else {
    drawFuelNozzleProp(ctx, cx + 10.8, 31.0);
  }

  // Human head with distinct variant personality
  drawHumanHead(ctx, cx, headY, 5.6, 6.0, {
    skin,
    browColor: hairColor,
    facialHair: variant === 1 ? 'mustache' : 'none',
    facialHairColor: hairColor,
    lipTint: variant === 2 ? '#b4485a' : undefined,
  });
  drawFrontHair(
    ctx,
    cx,
    headY,
    5.6,
    6.0,
    variant === 2 ? 'capPonytailFemale' : 'capTuckedMale',
    hairColor,
    hairHi
  );

  // Crisp Petrol Ofisi red branded cap with navy visor & white emblem
  drawBaseballCap(ctx, cx, headY, 5.6, 6.0, '#dc2626', '#f87171', '#1e3a8a', '#ffffff', senior);
}

// ----------------------------------------------------------------------------
// 2. TECHNICIAN / MECHANIC (technician): 2 human variants + Senior Sv.4+
// ----------------------------------------------------------------------------

function drawWrenchProp(ctx: CanvasRenderingContext2D, hx: number, hy: number): void {
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(-0.55);
  // Wrench shaft
  ctx.fillStyle = '#e2e8f0';
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 0.95;
  rrect(ctx, -1.2, -7.8, 2.4, 9.2, 0.8);
  ctx.fill();
  ctx.stroke();
  // Open-end C-jaw at top
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(0, -8.2, 3.0, 0.45, Math.PI * 2 - 0.45);
  ctx.lineTo(1.1, -7.6);
  ctx.arc(0, -8.2, 1.35, Math.PI * 2 - 0.45, 0.45, true);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawStaffTechnician(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  variant: 0 | 1,
  senior: boolean
): void {
  const cx = w / 2;
  const footY = h - 7;
  const headY = 13.8;
  drawContactShadow(ctx, cx, h - 5, 11.4, 4.0);

  const skin = variant === 0 ? SKIN.tan : SKIN.warmPeach;
  const hairColor = variant === 0 ? '#2b1e16' : '#5c3a21';
  const hairHi = variant === 0 ? '#574032' : '#8b5e3c';

  if (variant === 1) {
    drawBackHair(ctx, cx, headY, 5.5, 6.0, 'capPonytailFemale', hairColor, hairHi);
  }

  // Deep royal-blue heavy coveralls legs & oil-resistant boots
  drawLowerBody(ctx, cx, {
    legTopY: 33.2,
    footY,
    trouserColor: '#1d4ed8',
    trouserHighlight: '#3b82f6',
    shoeColor: '#27272a',
    shoeSoleColor: '#78350f',
    shoeStyle: 'boot',
  });

  // Coverall sleeves
  drawArm(ctx, cx - 7.4, 22.6, cx - 10.0, 31.8, 3.8, '#1d4ed8', '#3b82f6', skin, '#1e3a8a');
  drawArm(ctx, cx + 7.4, 22.6, cx + 10.6, 30.2, 3.8, '#1d4ed8', '#3b82f6', skin, '#1e3a8a');

  // Deep royal-blue heavy coveralls torso
  drawBaseTorso(ctx, cx, 20.6, 15.2, 13.6, '#1d4ed8', '#3b82f6', INK_SLATE);

  // Center zip placket + collar
  ctx.fillStyle = '#dbeafe';
  ctx.beginPath();
  ctx.moveTo(cx - 3.4, 20.8);
  ctx.lineTo(cx + 3.4, 20.8);
  ctx.lineTo(cx, 24.4);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#1e3a8a';
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  ctx.moveTo(cx, 24.2);
  ctx.lineTo(cx, 33.6);
  ctx.stroke();

  // Utility tool belt with leather pouches & screwdriver
  ctx.fillStyle = '#451a03';
  ctx.fillRect(cx - 7.3, 30.8, 14.6, 2.4);
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 0.85;
  ctx.strokeRect(cx - 7.3, 30.8, 14.6, 2.4);
  // Tool pouches
  ctx.fillStyle = '#78350f';
  rrect(ctx, cx - 6.6, 30.4, 3.4, 3.4, 0.7);
  ctx.fill();
  ctx.stroke();
  rrect(ctx, cx + 3.2, 30.4, 3.4, 3.4, 0.7);
  ctx.fill();
  ctx.stroke();
  // Brass buckle
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(cx - 1.2, 31.0, 2.4, 2.0);
  // Red screwdriver handle tucked in left pouch
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(cx - 5.6, 28.6, 1.3, 2.0);

  // Name badge
  drawNameBadge(ctx, cx + 1.8, 22.8);

  if (senior) {
    drawSeniorRankTrim(ctx, cx, 20.8, cx - 4.2, 23.8);
  }

  // Gleaming silver wrench held in right hand
  drawWrenchProp(ctx, cx + 11.4, 30.4);

  drawHumanHead(ctx, cx, headY, 5.6, 6.0, {
    skin,
    browColor: hairColor,
    facialHair: variant === 0 ? 'neatBeard' : 'none',
    facialHairColor: hairColor,
  });
  drawFrontHair(
    ctx,
    cx,
    headY,
    5.6,
    6.0,
    variant === 1 ? 'capPonytailFemale' : 'capTuckedMale',
    hairColor,
    hairHi
  );

  // Royal-blue mechanic cap with safety goggles resting cleanly on forehead/crown
  drawBaseballCap(ctx, cx, headY, 5.6, 6.0, '#1e40af', '#3b82f6', '#1e293b', undefined, senior);

  // Safety goggles resting on cap front
  ctx.save();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  ctx.moveTo(cx - 5.8, headY - 3.6);
  ctx.lineTo(cx + 5.8, headY - 3.6);
  ctx.stroke();
  ctx.fillStyle = '#bae6fd';
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 0.95;
  rrect(ctx, cx - 4.4, headY - 5.1, 3.8, 2.5, 1.0);
  ctx.fill();
  ctx.stroke();
  rrect(ctx, cx + 0.6, headY - 5.1, 3.8, 2.5, 1.0);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.fillRect(cx - 3.6, headY - 4.5, 1.4, 0.7);
  ctx.fillRect(cx + 1.4, headY - 4.5, 1.4, 0.7);
  ctx.restore();
}

// ----------------------------------------------------------------------------
// 3. SECURITY OFFICER (security): 2 human variants + Senior Sv.4+
// ----------------------------------------------------------------------------

function drawRadioProp(ctx: CanvasRenderingContext2D, hx: number, hy: number): void {
  ctx.save();
  // Tall whip antenna
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.moveTo(hx + 2.2, hy - 3.4);
  ctx.lineTo(hx + 2.8, hy - 10.2);
  ctx.stroke();
  // Radio body
  ctx.fillStyle = '#1e293b';
  rrect(ctx, hx - 1.1, hy - 3.6, 4.4, 6.8, 1.0);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 0.95;
  ctx.stroke();
  // Speaker grille lines
  ctx.fillStyle = '#64748b';
  ctx.fillRect(hx - 0.3, hy - 2.3, 2.8, 0.6);
  ctx.fillRect(hx - 0.3, hy - 1.1, 2.8, 0.6);
  // Active green LED dot
  ctx.fillStyle = '#22c55e';
  ctx.beginPath();
  ctx.arc(hx + 2.2, hy + 1.4, 0.65, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPeakedSecurityCap(
  ctx: CanvasRenderingContext2D,
  cx: number,
  headY: number,
  rx: number,
  ry: number,
  senior: boolean
): void {
  ctx.save();
  // Structured dark navy peaked crown
  const grad = ctx.createLinearGradient(cx - rx, headY - ry * 1.4, cx + rx, headY - ry * 0.2);
  grad.addColorStop(0, '#334155');
  grad.addColorStop(0.55, '#1e293b');
  grad.addColorStop(1, '#0f172a');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(cx - rx * 1.04, headY - ry * 0.32);
  ctx.lineTo(cx - rx * 1.18, headY - ry * 0.96);
  ctx.quadraticCurveTo(cx, headY - ry * 1.46, cx + rx * 1.18, headY - ry * 0.96);
  ctx.lineTo(cx + rx * 1.04, headY - ry * 0.32);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // Hat band (gold braid for senior, silver for standard)
  ctx.fillStyle = senior ? '#f59e0b' : '#94a3b8';
  ctx.fillRect(cx - rx * 1.0, headY - ry * 0.56, rx * 2.0, 1.25);

  // Glossy black peaked visor
  ctx.fillStyle = '#090d16';
  ctx.beginPath();
  ctx.ellipse(cx, headY - ry * 0.30, rx * 1.16, ry * 0.25, 0, 0, Math.PI);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 0.9;
  ctx.stroke();

  // Metallic cap shield badge
  ctx.fillStyle = senior ? '#fde047' : '#e2e8f0';
  ctx.beginPath();
  ctx.arc(cx, headY - ry * 0.92, 1.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawStaffSecurity(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  variant: 0 | 1,
  senior: boolean
): void {
  const cx = w / 2;
  const footY = h - 7;
  const headY = 13.8;
  drawContactShadow(ctx, cx, h - 5, 11.4, 4.0);

  const skin = variant === 0 ? SKIN.deepWarm : SKIN.olive;
  const hairColor = '#1c1917';
  const hairHi = '#44403c';

  if (variant === 1) {
    drawBackHair(ctx, cx, headY, 5.5, 6.0, 'capBunFemale', hairColor, hairHi);
  }

  // Dark tactical trousers & polished black boots
  drawLowerBody(ctx, cx, {
    legTopY: 33.2,
    footY,
    trouserColor: '#0f172a',
    trouserHighlight: '#1e293b',
    shoeColor: '#090d16',
    shoeStyle: 'boot',
    stripeColor: '#3b82f6',
  });

  // Dark navy security shirt sleeves
  drawArm(ctx, cx - 7.5, 22.6, cx - 10.0, 31.8, 3.8, '#1e293b', '#334155', skin, '#0f172a');
  drawArm(ctx, cx + 7.5, 22.6, cx + 10.4, 30.2, 3.8, '#1e293b', '#334155', skin, '#0f172a');

  // Tailored dark navy security uniform shirt
  drawBaseTorso(ctx, cx, 20.6, 15.4, 13.6, '#1e293b', '#334155', INK_SLATE);

  // Shoulder epaulets
  ctx.fillStyle = senior ? '#f59e0b' : '#38bdf8';
  rrect(ctx, cx - 7.4, 20.5, 3.4, 1.5, 0.5);
  ctx.fill();
  rrect(ctx, cx + 4.0, 20.5, 3.4, 1.5, 0.5);
  ctx.fill();

  // Crisp collar & black security tie
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.moveTo(cx - 3.4, 20.8);
  ctx.lineTo(cx + 3.4, 20.8);
  ctx.lineTo(cx, 24.4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#090d16';
  ctx.beginPath();
  ctx.moveTo(cx - 0.85, 21.0);
  ctx.lineTo(cx + 0.85, 21.0);
  ctx.lineTo(cx + 1.0, 28.0);
  ctx.lineTo(cx, 29.4);
  ctx.lineTo(cx - 1.0, 28.0);
  ctx.closePath();
  ctx.fill();

  // Metallic shield chest badge (left chest) + name badge (right chest)
  ctx.fillStyle = '#facc15';
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(cx - 5.4, 23.0);
  ctx.lineTo(cx - 2.6, 23.0);
  ctx.lineTo(cx - 2.6, 25.0);
  ctx.lineTo(cx - 4.0, 26.2);
  ctx.lineTo(cx - 5.4, 25.0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  drawNameBadge(ctx, cx + 1.8, 23.2);

  // Tactical belt with pouches
  ctx.fillStyle = '#090d16';
  ctx.fillRect(cx - 7.4, 31.2, 14.8, 2.3);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(cx - 1.4, 31.4, 2.8, 1.9);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(cx - 6.2, 30.8, 2.4, 2.8);
  ctx.fillRect(cx + 3.8, 30.8, 2.4, 2.8);

  if (senior) {
    drawSeniorRankTrim(ctx, cx, 20.8, cx - 4.0, 28.2);
  }

  // Walkie-talkie radio with antenna in right hand
  drawRadioProp(ctx, cx + 11.2, 30.4);

  drawHumanHead(ctx, cx, headY, 5.6, 6.0, {
    skin,
    browColor: hairColor,
    facialHair: variant === 0 ? 'mustache' : 'none',
    facialHairColor: hairColor,
    lipTint: variant === 1 ? '#9f3b4a' : undefined,
  });
  drawFrontHair(
    ctx,
    cx,
    headY,
    5.6,
    6.0,
    variant === 1 ? 'capBunFemale' : 'capTuckedMale',
    hairColor,
    hairHi
  );
  drawPeakedSecurityCap(ctx, cx, headY, 5.6, 6.0, senior);
}

// ----------------------------------------------------------------------------
// 4. CAR WASH / DETAILER (detailer): 2 human variants + Senior Sv.4+
// ----------------------------------------------------------------------------

function drawPressureWandProp(ctx: CanvasRenderingContext2D, hx: number, hy: number): void {
  ctx.save();
  // Pistol grip handle
  ctx.fillStyle = '#0f172a';
  rrect(ctx, hx - 1.4, hy - 2.2, 3.8, 3.0, 0.8);
  ctx.fill();
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 0.85;
  ctx.stroke();
  // Chrome pressure lance angled up-right
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(hx + 1.8, hy - 1.2);
  ctx.lineTo(hx + 7.2, hy - 8.2);
  ctx.stroke();
  ctx.strokeStyle = '#0284c7';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(hx + 6.4, hy - 7.1);
  ctx.lineTo(hx + 7.8, hy - 8.9);
  ctx.stroke();
  // Tiny foam mist sparkle at nozzle tip
  ctx.fillStyle = 'rgba(224, 242, 254, 0.9)';
  ctx.beginPath();
  ctx.arc(hx + 8.6, hy - 10.0, 1.35, 0, Math.PI * 2);
  ctx.arc(hx + 7.1, hy - 10.6, 0.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFoamSpongeProp(ctx: CanvasRenderingContext2D, hx: number, hy: number): void {
  ctx.save();
  // Bright yellow sculpted detailing sponge
  ctx.fillStyle = '#facc15';
  rrect(ctx, hx - 3.6, hy - 2.2, 5.4, 3.6, 1.2);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 0.9;
  ctx.stroke();
  // Sponge pores & soapy foam bubbles
  ctx.fillStyle = '#ca8a04';
  ctx.beginPath();
  ctx.arc(hx - 2.0, hy - 0.5, 0.45, 0, Math.PI * 2);
  ctx.arc(hx - 0.2, hy + 0.2, 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(hx - 2.6, hy - 2.1, 1.15, 0, Math.PI * 2);
  ctx.arc(hx - 0.8, hy - 2.4, 0.95, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawStaffDetailer(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  variant: 0 | 1,
  senior: boolean
): void {
  const cx = w / 2;
  const footY = h - 7;
  const headY = 13.8;
  drawContactShadow(ctx, cx, h - 5, 11.2, 4.0);

  const skin = variant === 0 ? SKIN.fair : SKIN.caramel;
  const hairColor = variant === 0 ? '#5c3a21' : '#1c1917';
  const hairHi = variant === 0 ? '#8b5e3c' : '#44403c';

  if (variant === 1) {
    drawBackHair(ctx, cx, headY, 5.5, 6.0, 'capPonytailFemale', hairColor, hairHi);
  }

  // Navy work trousers & waterproof teal-soled rubber boots
  drawLowerBody(ctx, cx, {
    legTopY: 33.2,
    footY,
    trouserColor: '#1e3a5f',
    trouserHighlight: '#33598a',
    shoeColor: '#0f766e',
    shoeSoleColor: '#0f172a',
    shoeStyle: 'boot',
  });

  // Polo shirt sleeves
  drawArm(ctx, cx - 7.4, 22.6, cx - 10.2, 31.2, 3.6, '#0284c7', '#38bdf8', skin);
  drawArm(ctx, cx + 7.4, 22.6, cx + 10.4, 30.8, 3.6, '#0284c7', '#38bdf8', skin);

  // Sky-blue polo under waterproof apron
  drawBaseTorso(ctx, cx, 20.6, 15.0, 13.4, '#0284c7', '#38bdf8', INK_SLATE);

  // Polo collar
  ctx.fillStyle = '#e0f2fe';
  ctx.beginPath();
  ctx.moveTo(cx - 3.4, 20.8);
  ctx.lineTo(cx + 3.4, 20.8);
  ctx.lineTo(cx, 24.0);
  ctx.closePath();
  ctx.fill();

  // Waterproof teal-and-navy rubberized detailing apron extending down over upper legs
  const aGrad = ctx.createLinearGradient(cx - 6, 23, cx + 6, 37);
  aGrad.addColorStop(0, '#14b8a6');
  aGrad.addColorStop(0.55, '#0d9488');
  aGrad.addColorStop(1, '#115e59');
  ctx.fillStyle = aGrad;
  rrect(ctx, cx - 5.6, 23.0, 11.2, 14.2, 2.0);
  ctx.fill();
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.15;
  ctx.stroke();

  // Navy waterproof apron straps & lower pocket
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(cx - 3.6, 20.8);
  ctx.lineTo(cx - 3.6, 23.4);
  ctx.moveTo(cx + 3.6, 20.8);
  ctx.lineTo(cx + 3.6, 23.4);
  ctx.stroke();

  ctx.fillStyle = '#1e3a5f';
  rrect(ctx, cx - 3.8, 30.4, 7.6, 3.6, 1.0);
  ctx.fill();

  // Name badge on apron bib
  drawNameBadge(ctx, cx + 0.6, 24.4);

  if (senior) {
    drawSeniorRankTrim(ctx, cx, 20.8, cx - 3.2, 25.5);
  }

  // Iconic detailing tools: pressure wash wand + bright yellow foam sponge
  drawFoamSpongeProp(ctx, cx - 10.6, 31.4);
  drawPressureWandProp(ctx, cx + 10.8, 30.8);

  drawHumanHead(ctx, cx, headY, 5.6, 6.0, {
    skin,
    browColor: hairColor,
    lipTint: variant === 1 ? '#a84456' : undefined,
  });
  drawFrontHair(
    ctx,
    cx,
    headY,
    5.6,
    6.0,
    variant === 1 ? 'capPonytailFemale' : 'capTuckedMale',
    hairColor,
    hairHi
  );
  drawBaseballCap(ctx, cx, headY, 5.6, 6.0, '#0d9488', '#2dd4bf', '#0f172a', '#e0f2fe', senior);
}

// ----------------------------------------------------------------------------
// 5. BARISTA / MARKET CLERK (barista): 2 human variants + Senior Sv.4+
// ----------------------------------------------------------------------------

function drawTakeawayCoffeeProp(ctx: CanvasRenderingContext2D, hx: number, hy: number): void {
  ctx.save();
  // Cup body
  ctx.fillStyle = '#fffbeb';
  ctx.beginPath();
  ctx.moveTo(hx - 2.2, hy - 3.2);
  ctx.lineTo(hx + 2.6, hy - 3.2);
  ctx.lineTo(hx + 2.0, hy + 2.2);
  ctx.lineTo(hx - 1.6, hy + 2.2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 0.9;
  ctx.stroke();
  // Warm kraft coffee sleeve
  ctx.fillStyle = '#b45309';
  ctx.fillRect(hx - 1.8, hy - 1.4, 4.0, 2.2);
  // Domed cafe lid
  ctx.fillStyle = '#292524';
  rrect(ctx, hx - 2.6, hy - 4.5, 5.6, 1.5, 0.6);
  ctx.fill();
  ctx.restore();
}

function drawServingTrayProp(ctx: CanvasRenderingContext2D, hx: number, hy: number): void {
  ctx.save();
  // Dark espresso serving tray
  ctx.fillStyle = '#3f2a1d';
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 0.95;
  ctx.beginPath();
  ctx.ellipse(hx + 1.2, hy + 0.6, 5.4, 2.0, -0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Coffee cup sitting on tray
  ctx.fillStyle = '#fffbeb';
  rrect(ctx, hx - 1.2, hy - 4.0, 3.6, 4.4, 0.8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#92400e';
  ctx.fillRect(hx - 1.0, hy - 2.2, 3.2, 1.5);
  // Golden croissant / pastry next to cup
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.ellipse(hx + 3.6, hy - 0.8, 1.8, 1.1, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawStaffBarista(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  variant: 0 | 1,
  senior: boolean
): void {
  const cx = w / 2;
  const footY = h - 7;
  const headY = 13.8;
  drawContactShadow(ctx, cx, h - 5, 11.0, 3.9);

  const skin = variant === 0 ? SKIN.warmPeach : SKIN.tan;
  const hairColor = variant === 0 ? '#5c3317' : '#261c15';
  const hairHi = variant === 0 ? '#8c532c' : '#523e30';

  if (variant === 0) {
    drawBackHair(ctx, cx, headY, 5.5, 6.0, 'visorWavyFemale', hairColor, hairHi);
  }

  // Dark espresso trousers & comfortable cafe shoes
  drawLowerBody(ctx, cx, {
    legTopY: 33.2,
    footY,
    trouserColor: '#292524',
    trouserHighlight: '#44403c',
    shoeColor: '#1c1917',
    shoeStyle: 'loafer',
  });

  // Crisp white collared shirt sleeves (rolled neatly to forearm)
  drawArm(ctx, cx - 7.2, 22.6, cx - 9.8, 31.4, 3.5, '#f8fafc', '#ffffff', skin, '#e2e8f0');
  drawArm(ctx, cx + 7.2, 22.6, cx + 10.2, 30.4, 3.5, '#f8fafc', '#ffffff', skin, '#e2e8f0');

  // Crisp white collared shirt torso
  drawBaseTorso(ctx, cx, 20.6, 14.8, 13.4, '#f1f5f9', '#ffffff');

  // Warm espresso-brown full barista apron with cream trim & front pocket
  const aGrad = ctx.createLinearGradient(cx - 6, 23, cx + 6, 37);
  aGrad.addColorStop(0, '#6b4226');
  aGrad.addColorStop(0.55, '#4a2c18');
  aGrad.addColorStop(1, '#361f10');
  ctx.fillStyle = aGrad;
  rrect(ctx, cx - 5.6, 22.8, 11.2, 14.6, 1.8);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.15;
  ctx.stroke();

  // Apron neck straps
  ctx.strokeStyle = '#4a2c18';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(cx - 3.6, 20.8);
  ctx.lineTo(cx - 3.6, 23.2);
  ctx.moveTo(cx + 3.6, 20.8);
  ctx.lineTo(cx + 3.6, 23.2);
  ctx.stroke();

  // Cream trim along apron hem & pocket top
  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(cx - 5.2, 35.8, 10.4, 1.1);
  // Front barista pocket with cream trim
  ctx.fillStyle = '#3b2111';
  rrect(ctx, cx - 4.0, 29.8, 8.0, 4.2, 0.9);
  ctx.fill();
  ctx.strokeStyle = '#fef3c7';
  ctx.lineWidth = 0.75;
  ctx.beginPath();
  ctx.moveTo(cx - 3.8, 30.2);
  ctx.lineTo(cx + 3.8, 30.2);
  ctx.stroke();

  // Name badge on apron chest
  drawNameBadge(ctx, cx + 0.6, 24.4);

  if (senior) {
    drawSeniorRankTrim(ctx, cx, 20.8, cx - 3.2, 25.5);
  }

  // Hand prop: takeaway coffee cup (variant 0) or serving tray with coffee & pastry (variant 1)
  if (variant === 0) {
    drawTakeawayCoffeeProp(ctx, cx + 11.4, 30.4);
  } else {
    drawServingTrayProp(ctx, cx + 11.2, 30.4);
  }

  drawHumanHead(ctx, cx, headY, 5.5, 6.0, {
    skin,
    browColor: hairColor,
    facialHair: variant === 1 ? 'neatBeard' : 'none',
    facialHairColor: hairColor,
    lipTint: variant === 0 ? '#b4485a' : undefined,
  });
  drawFrontHair(
    ctx,
    cx,
    headY,
    5.5,
    6.0,
    variant === 0 ? 'visorWavyFemale' : 'capTuckedMale',
    hairColor,
    hairHi
  );

  if (variant === 0) {
    // Neat espresso cafe visor showing crown hair above band
    ctx.save();
    ctx.fillStyle = hairColor;
    ctx.beginPath();
    ctx.arc(cx, headY - 1.2, 5.7, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.05;
    ctx.stroke();

    // Visor headband
    ctx.fillStyle = '#4a2c18';
    rrect(ctx, cx - 5.9, headY - 4.2, 11.8, 2.2, 0.9);
    ctx.fill();
    ctx.stroke();
    // Cream or gold trim stripe
    ctx.fillStyle = senior ? '#fbbf24' : '#fef3c7';
    ctx.fillRect(cx - 5.2, headY - 3.2, 10.4, 0.7);
    // Curved front visor brim
    ctx.fillStyle = '#361f10';
    ctx.beginPath();
    ctx.ellipse(cx, headY - 2.1, 6.4, 1.35, 0, 0, Math.PI);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else {
    // Neat espresso cafe cap with cream emblem
    drawBaseballCap(ctx, cx, headY, 5.5, 6.0, '#4a2c18', '#784829', '#29170b', '#fef3c7', senior);
  }
}

// ----------------------------------------------------------------------------
// 6. WAREHOUSE & SUPPLY CLERK (warehouseClerk): 2 human variants + Senior Sv.4+
// ----------------------------------------------------------------------------

function drawSupplyBoxProp(ctx: CanvasRenderingContext2D, hx: number, hy: number): void {
  ctx.save();
  const bx = hx - 4.6;
  const by = hy - 3.6;
  // Compact brown corrugated supply box
  const grad = ctx.createLinearGradient(bx, by, bx + 9.4, by + 7.2);
  grad.addColorStop(0, '#ddb892');
  grad.addColorStop(0.55, '#c69363');
  grad.addColorStop(1, '#9c6644');
  ctx.fillStyle = grad;
  rrect(ctx, bx, by, 9.4, 6.8, 1.1);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.05;
  ctx.stroke();
  // Tape strip + white barcode sticker
  ctx.fillStyle = '#7f5539';
  ctx.fillRect(bx + 3.8, by + 0.4, 1.8, 6.0);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(bx + 1.0, by + 1.4, 2.3, 2.2);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(bx + 1.3, by + 2.0, 1.7, 0.5);
  ctx.fillRect(bx + 1.3, by + 2.8, 1.2, 0.5);
  ctx.restore();
}

function drawScannerProp(ctx: CanvasRenderingContext2D, hx: number, hy: number): void {
  ctx.save();
  // Handheld barcode scanner
  ctx.fillStyle = '#1e293b';
  rrect(ctx, hx - 1.2, hy - 3.4, 3.6, 5.8, 0.9);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 0.9;
  ctx.stroke();
  // Yellow grip bumper & red scan emitter window
  ctx.fillStyle = '#facc15';
  ctx.fillRect(hx - 1.0, hy - 0.6, 3.2, 2.2);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(hx - 0.4, hy - 3.2, 2.0, 1.1);
  ctx.restore();
}

function drawStaffWarehouse(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  variant: 0 | 1,
  senior: boolean
): void {
  const cx = w / 2;
  const footY = h - 7;
  const headY = 13.8;
  drawContactShadow(ctx, cx, h - 5, 11.4, 4.0);

  const skin = variant === 0 ? SKIN.olive : SKIN.fair;
  const hairColor = variant === 0 ? '#2b241d' : '#4a2e1a';
  const hairHi = variant === 0 ? '#574c41' : '#7c4e2e';

  if (variant === 1) {
    drawBackHair(ctx, cx, headY, 5.5, 6.0, 'capPonytailFemale', hairColor, hairHi);
  }

  // Charcoal work trousers & rugged safety boots
  drawLowerBody(ctx, cx, {
    legTopY: 33.2,
    footY,
    trouserColor: '#334155',
    trouserHighlight: '#475569',
    shoeColor: '#292524',
    shoeSoleColor: '#52525b',
    shoeStyle: 'boot',
  });

  // Navy tee sleeves
  drawArm(ctx, cx - 7.4, 22.6, cx - 9.8, 31.4, 3.7, '#1e3a5f', '#33598a', skin);
  drawArm(ctx, cx + 7.4, 22.6, cx + 10.2, 30.6, 3.7, '#1e3a5f', '#33598a', skin);

  // Navy work tee base
  drawBaseTorso(ctx, cx, 20.6, 15.2, 13.6, '#1e3a5f', '#33598a', INK_SLATE);

  // High-vis safety yellow-and-grey reflective logistics vest
  ctx.save();
  rrect(ctx, cx - 7.4, 20.8, 14.8, 13.0, 3.8);
  ctx.clip();
  const vGrad = ctx.createLinearGradient(cx - 7, 20, cx + 7, 34);
  vGrad.addColorStop(0, '#fde047');
  vGrad.addColorStop(0.6, '#eab308');
  vGrad.addColorStop(1, '#ca8a04');
  ctx.fillStyle = vGrad;
  ctx.fillRect(cx - 7.4, 20.8, 14.8, 13.2);

  // Navy V-neck opening
  ctx.fillStyle = '#1e3a5f';
  ctx.beginPath();
  ctx.moveTo(cx - 3.2, 20.8);
  ctx.lineTo(cx + 3.2, 20.8);
  ctx.lineTo(cx, 25.0);
  ctx.closePath();
  ctx.fill();

  // Grey-silver reflective vertical & horizontal logistics stripes
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(cx - 5.2, 20.8, 1.6, 13.0);
  ctx.fillRect(cx + 3.6, 20.8, 1.6, 13.0);
  ctx.fillRect(cx - 7.4, 29.0, 14.8, 1.8);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(cx - 7.4, 29.5, 14.8, 0.7);
  ctx.restore();

  // Re-stroke vest/torso outline
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.25;
  rrect(ctx, cx - 7.6, 20.6, 15.2, 13.6, 4.2);
  ctx.stroke();

  // Name badge
  drawNameBadge(ctx, cx + 1.6, 23.0);

  if (senior) {
    drawSeniorRankTrim(ctx, cx, 20.8, cx - 4.2, 24.0);
  }

  // Hand props: compact supply box (variant 0) or supply box + handheld scanner (variant 1)
  if (variant === 0) {
    drawSupplyBoxProp(ctx, cx + 8.6, 30.8);
  } else {
    drawScannerProp(ctx, cx - 10.6, 30.8);
    drawSupplyBoxProp(ctx, cx + 8.8, 31.2);
  }

  drawHumanHead(ctx, cx, headY, 5.6, 6.0, {
    skin,
    browColor: hairColor,
    facialHair: variant === 0 ? 'shortBeard' : 'none',
    facialHairColor: hairColor,
    lipTint: variant === 1 ? '#a84456' : undefined,
  });
  drawFrontHair(
    ctx,
    cx,
    headY,
    5.6,
    6.0,
    variant === 1 ? 'capPonytailFemale' : 'capTuckedMale',
    hairColor,
    hairHi
  );

  // Blue logistics work cap (variant 0) or blue hard hat (variant 1)
  if (variant === 0) {
    drawBaseballCap(ctx, cx, headY, 5.6, 6.0, '#1d4ed8', '#3b82f6', '#0f172a', '#fde047', senior);
  } else {
    drawHardHat(ctx, cx, headY, 5.6, 6.0, '#2563eb', '#93c5fd');
  }
}

// ============================================================================
// PUBLIC TEXTURE GENERATION ENTRY POINT
// ============================================================================

const PEDESTRIAN_DRAWERS: readonly ((ctx: CanvasRenderingContext2D, w: number, h: number) => void)[] = [
  drawPedestrian0,
  drawPedestrian1,
  drawPedestrian2,
  drawPedestrian3,
  drawPedestrian4,
  drawPedestrian5,
  drawPedestrian6,
  drawPedestrian7,
  drawPedestrian8,
  drawPedestrian9,
  drawPedestrian10,
  drawPedestrian11,
];

type Outfit = 'stripe' | 'scarf' | 'dress' | 'jacket' | 'tie' | 'sport';
type Item = 'case' | 'camera' | 'satchel' | 'phones' | 'knit' | 'cap' | 'shades' | 'beret';
type Traveler = [HairStyle, keyof typeof SKIN, string, string, string, Outfit, Item, FacialHairStyle?];

// Hair, complexion, hair colour, clothes, accent, tailoring, personal item, facial hair.
const TRAVELERS: Traveler[] = [
  ['ponytailRight','olive','#412827','#c3384d','#ffcb52','stripe','camera'],
  ['curlyFull','deepWarm','#20191c','#03978b','#83fee9','jacket','phones'],
  ['saltPepper','fair','#51474b','#385681','#ffbc51','tie','case','silverMustache'],
  ['longWavy','tan','#2b1715','#ce5430','#ffba60','dress','shades'],
  ['shortSidePart','warmPeach','#a04c28','#573798','#d8a1ff','scarf','knit','shortBeard'],
  ['highBun','caramel','#261a22','#127ab2','#82e8ff','sport','satchel'],
  ['shortNeat','olive','#2d1e21','#bf3f79','#ffb9dc','jacket','beret','mustache'],
  ['silverWavy','fair','#c8b7a7','#5e8b23','#dfef96','dress','case'],
  ['capTuckedMale','tan','#352025','#ce660a','#ffd559','sport','cap','neatBeard'],
  ['longWavy','warmPeach','#bd562d','#4364b0','#a0deff','stripe','satchel'],
  ['athleticShort','deepWarm','#302528','#ab2f27','#fe9368','scarf','shades'],
  ['curlyFull','olive','#48271a','#14746a','#94ebbe','dress','beret'],
  ['shortSidePart','fair','#c38e4f','#285985','#f9f9f7','stripe','phones'],
  ['capPonytailFemale','caramel','#311820','#9c326b','#ff9280','sport','cap'],
  ['saltPepper','tan','#514839','#67583c','#fff3ba','jacket','camera','neatBeard'],
  ['longWavy','deepWarm','#20181a','#bb6b0f','#ffdc61','scarf','case'],
  ['curlyFull','warmPeach','#9d4c27','#304e85','#77cdf6','tie','shades','mustache'],
  ['highBun','olive','#63391c','#95432c','#fff1b8','dress','camera'],
  ['athleticShort','caramel','#302123','#6a3db2','#f3bdff','stripe','knit'],
  ['silverWavy','tan','#d0cbc1','#a22045','#ff9e99','scarf','satchel'],
  ['shortNeat','warmPeach','#543422','#168897','#ffcf45','sport','case','shortBeard'],
  ['ponytailRight','fair','#d59f46','#5242ae','#ffbecb','dress','phones'],
  ['shortSidePart','deepWarm','#25151c','#415225','#c2d466','jacket','satchel','mustache'],
  ['capBunFemale','olive','#4e2323','#1981b6','#ffcd43','jacket','cap'],
];
export const TRAVELER_KEYS = TRAVELERS.map((_, i) => 'traveler_' + i);
const CUSTOMER_KEYS = [...PEDESTRIAN_KEYS, ...TRAVELER_KEYS];

// Recurring customers keep their face between visits. The other passengers
// rotate through the remaining designs without replacement.
const regularModels = [18, 4, 13, 0, 14, 2];
export function passengerModel(regular:number, serial:number, seat:number) {
  const lead = regularModels[regular] ?? 0;
  if (!seat) return lead;
  const index = (serial*7 + seat*5) % (TRAVELER_KEYS.length - 1);
  return index >= lead ? index+1 : index;
}

const portraits = new Map<number,string>();
export function regularPortrait(regular:number) {
  const existing=portraits.get(regular);
  if (existing) return existing;
  if(typeof document==='undefined') return '';
  const canvas=document.createElement('canvas');
  canvas.width=114;
  canvas.height=144;
  const ctx=canvas.getContext('2d');
  if(!ctx) return '';
  ctx.scale(3,3);
  drawTraveler(ctx,passengerModel(regular,0,0),0);
  const src=canvas.toDataURL();
  portraits.set(regular,src);
  return src;
}

function drawTraveler(c: CanvasRenderingContext2D, i: number, stride: number, seated=false) {
  const [hair, complexion, ink, coat, trim, outfit, item, beard] = TRAVELERS[i];
  const skin = SKIN[complexion];
  const width = 12 + (i * 7 % 5) * .7;
  const light = '#fff4d5';
  const dark = '#232638';
  const pants = ['#393852','#4b5c75','#623f3b','#355066'][i % 4];
  function block(x: number, y: number, w: number, h: number, color: string, border = false) {
    rrect(c,x,y,w,h,Math.min(1.3,w/2,h/2));
    c.fillStyle = color;
    c.fill();
    if (border) { c.strokeStyle = INK_WARM; c.lineWidth = .9; c.stroke(); }
  }
  c.save();
  drawContactShadow(c,19,43,10,3);
  c.translate(19,41);
  c.scale(1, .91 + (i * 5 % 7) * .018);
  c.translate(0,-41);
  drawBackHair(c,0,12.6,5.3,5.8,hair,ink,'#ffffff40');
  if(seated) {
    c.translate(0,4);
    // Foreshortened thighs, knees forward and feet tucked under the bench.
    for(const leg of [-1,1]) {
      const x=leg*4;
      block(x-2,32,4,5,outfit==='dress'?skin.base:pants,true);
      block(x-3,35.8,6,3,'#483629',true);
      block(x-3,29,6,5,outfit==='dress'?coat:pants,true);
      block(x-2,31,4,1,'#ffffff40');
    }
  } else drawLowerBody(c,0,{
    stride, legTopY:30,footY:41,trouserColor:pants,trouserHighlight:'#808da5',
    shoeColor:outfit === 'sport' ? trim : '#4c3029',shoeStyle:outfit === 'sport' ? 'sneaker' : 'boot',
    skirt:outfit === 'dress' ? { color:coat,highlight:trim,calfSkin:skin,hemY:36 } : undefined,
    stripeColor:outfit === 'sport' ? light : undefined,
  });
  for (const side of [-1,1]) {
    const bent=seated||(!stride&&side===(i%3)-1);
    drawArm(c,side*(width/2-.5),21,bent?side*4:side*9+stride*.75,bent?28:29+side*stride*.45,3.5,coat,trim,skin,trim);
  }
  drawBaseTorso(c,0,19,width,13,coat,trim);
  switch (outfit) {
    case 'dress': block(-6,27,12,2,trim); block(-1,27,2,2,light); break;
    case 'sport': block(-.5,20,1,11,light); block(2,23,2,2,trim); break;
    case 'stripe': for (const y of [22,25,28]) block(-5.8,y,11.6,1.5,light); break;
    case 'scarf': block(-4,20,3,9,trim,true); block(-6,18,12,4,trim,true); break;
    case 'tie': block(-2,19,4,11,light); block(-1,20,2,9,trim,true); break;
    case 'jacket': block(-2,20,4,11,light); block(3,24,2,1,trim); break;
  }
  drawHumanHead(c,0,12.6,5.3,5.8,{skin,browColor:ink,facialHair:beard,facialHairColor:ink,sunglasses:item === 'shades'});
  drawFrontHair(c,0,12.6,5.3,5.8,hair,ink,'#ffffff47');
  switch (item) {
    case 'cap': drawBaseballCap(c,0,12.6,5.3,5.8,coat,trim,dark,light); break;
    case 'beret':
    case 'knit':
      c.translate(0,8);
      c.rotate(item === 'beret' ? -.3 : 0);
      block(-1.5,-6,3,3,light,true);
      block(-6.5,-4,13,5,trim,true);
      block(-6,0,12,2,coat,true);
      break;
    case 'phones':
      c.strokeStyle = dark; c.lineWidth = 1.8; c.beginPath(); c.arc(0,12,7,Math.PI,2*Math.PI); c.stroke();
      for (const x of [-8,5]) block(x,10,3,6,trim,true);
      break;
    case 'camera':
    case 'satchel': {
      const x = item === 'camera' ? 0 : 7;
      c.strokeStyle = dark; c.lineWidth = 1.3; c.beginPath(); c.moveTo(-4,20); c.lineTo(x,28); c.lineTo(4,20); c.stroke();
      block(x-4,26,8,x?8:5,x?'#ad5927':dark,true);
      if (x) block(x-3,29,6,1,light);
      else { block(-2,26.5,4,4,'#8ad8fa'); block(-1,27.5,2,2,dark); }
      break;
    }
    case 'case':
      block(-12,29,3,6,light,true); block(-14,33,8,9,trim,true); block(-12,34,1,6,light);
      for (const x of [-13,-9]) block(x,42,2,1.7,dark);
  }
  c.restore();
}

// Generate only the walk frames used by this trip.
export function travelerStep(scene: Phaser.Scene, index: number, leg: number) {
  const key = TRAVELER_KEYS[index] + (leg === 0 ? '_seat' : leg < 0 ? '_l' : '_r');
  createHiDpiCanvasTexture(scene,key,38,48,c => drawTraveler(c,index,leg * 1.6,leg===0));
  return key;
}

export function generateV23CharacterTextures(scene: Phaser.Scene): void {
  TRAVELER_KEYS.forEach((key, i) => makeCharTex(scene,key,38,48,c => drawTraveler(c,i,0)));
  // Part A: 12 distinct realistic 2.5D human pedestrians (38x48)
  for (let i = 0; i < PEDESTRIAN_DRAWERS.length; i++) {
    makeCharTex(scene, PEDESTRIAN_KEYS[i], PEDESTRIAN_W, PEDESTRIAN_H, PEDESTRIAN_DRAWERS[i]);
  }

  // Part B: 6 uniformed staff roles x variants x (standard + senior Sv.4+) + legacy aliases (42x52)

  // 1. Fuel Attendant (3 variants + alias 'attendant')
  for (const v of [0, 1, 2] as const) {
    makeCharTex(scene, `staff_attendant_${v}`, STAFF_W, STAFF_H, (ctx, w, h) =>
      drawStaffAttendant(ctx, w, h, v, false)
    );
    makeCharTex(scene, `staff_attendant_senior_${v}`, STAFF_W, STAFF_H, (ctx, w, h) =>
      drawStaffAttendant(ctx, w, h, v, true)
    );
  }
  makeCharTex(scene, 'attendant', STAFF_W, STAFF_H, (ctx, w, h) =>
    drawStaffAttendant(ctx, w, h, 0, false)
  );

  // 2. Technician / Mechanic (2 variants + alias 'staff_technician')
  for (const v of [0, 1] as const) {
    makeCharTex(scene, `staff_technician_${v}`, STAFF_W, STAFF_H, (ctx, w, h) =>
      drawStaffTechnician(ctx, w, h, v, false)
    );
    makeCharTex(scene, `staff_technician_senior_${v}`, STAFF_W, STAFF_H, (ctx, w, h) =>
      drawStaffTechnician(ctx, w, h, v, true)
    );
  }
  makeCharTex(scene, 'staff_technician', STAFF_W, STAFF_H, (ctx, w, h) =>
    drawStaffTechnician(ctx, w, h, 0, false)
  );

  // 3. Security Officer (2 variants + alias 'staff_security')
  for (const v of [0, 1] as const) {
    makeCharTex(scene, `staff_security_${v}`, STAFF_W, STAFF_H, (ctx, w, h) =>
      drawStaffSecurity(ctx, w, h, v, false)
    );
    makeCharTex(scene, `staff_security_senior_${v}`, STAFF_W, STAFF_H, (ctx, w, h) =>
      drawStaffSecurity(ctx, w, h, v, true)
    );
  }
  makeCharTex(scene, 'staff_security', STAFF_W, STAFF_H, (ctx, w, h) =>
    drawStaffSecurity(ctx, w, h, 0, false)
  );

  // 4. Car Wash / Detailer (2 variants + alias 'staff_detailer')
  for (const v of [0, 1] as const) {
    makeCharTex(scene, `staff_detailer_${v}`, STAFF_W, STAFF_H, (ctx, w, h) =>
      drawStaffDetailer(ctx, w, h, v, false)
    );
    makeCharTex(scene, `staff_detailer_senior_${v}`, STAFF_W, STAFF_H, (ctx, w, h) =>
      drawStaffDetailer(ctx, w, h, v, true)
    );
  }
  makeCharTex(scene, 'staff_detailer', STAFF_W, STAFF_H, (ctx, w, h) =>
    drawStaffDetailer(ctx, w, h, 0, false)
  );

  // 5. Barista / Market Clerk (2 variants + alias 'staff_barista')
  for (const v of [0, 1] as const) {
    makeCharTex(scene, `staff_barista_${v}`, STAFF_W, STAFF_H, (ctx, w, h) =>
      drawStaffBarista(ctx, w, h, v, false)
    );
    makeCharTex(scene, `staff_barista_senior_${v}`, STAFF_W, STAFF_H, (ctx, w, h) =>
      drawStaffBarista(ctx, w, h, v, true)
    );
  }
  makeCharTex(scene, 'staff_barista', STAFF_W, STAFF_H, (ctx, w, h) =>
    drawStaffBarista(ctx, w, h, 0, false)
  );

  // 6. Warehouse & Supply Clerk (2 variants + alias 'staff_warehouse')
  for (const v of [0, 1] as const) {
    makeCharTex(scene, `staff_warehouse_${v}`, STAFF_W, STAFF_H, (ctx, w, h) =>
      drawStaffWarehouse(ctx, w, h, v, false)
    );
    makeCharTex(scene, `staff_warehouse_senior_${v}`, STAFF_W, STAFF_H, (ctx, w, h) =>
      drawStaffWarehouse(ctx, w, h, v, true)
    );
  }
  makeCharTex(scene, 'staff_warehouse', STAFF_W, STAFF_H, (ctx, w, h) =>
    drawStaffWarehouse(ctx, w, h, 0, false)
  );
}
