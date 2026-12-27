import Phaser from 'phaser';
import { createHiDpiCanvasTexture } from './hiDpiTexture';

/**
 * Petrol Ofisi Tycoon — Hay Day / Cozy Tycoon 2.5D Front-Facing Oblique Diorama Art
 * Management Office (Sv.1-5), Rear EV Fast Charging (Sv.1-5), Solar Farm,
 * 4 Leveled Rear Facilities (fuelSilo, driverRest, detailGarage, greenPark) & Locked Parcel.
 *
 * Perspective: ~40 deg front-facing oblique elevation with tall architectural facades,
 * pitched terracotta/slate roofs, crisp warm storybook outlines (#2b241d / #1e293b),
 * bottom-right sunlit cast shadows, and warm golden interior night glow (ADD blend).
 */

export type RearFacilityKey = 'fuelSilo' | 'driverRest' | 'detailGarage' | 'greenPark';

export const OFFICE_TEX_W = 340;
export const OFFICE_TEX_H = 296;

export const REAR_EV_TEX_W = 420;
export const REAR_EV_TEX_H = 140;

export const REAR_SOLAR_TEX_W = 300;
export const REAR_SOLAR_TEX_H = 120;

export const REAR_FAC_TEX_W = 240;
export const REAR_FAC_TEX_H = 180;

const INK_WARM = '#2b241d';
const INK_COOL = '#1e293b';

function clampLevel(level: number, min = 1, max = 5): number {
  if (!Number.isFinite(level)) return min;
  return Math.max(min, Math.min(max, Math.round(level)));
}

function makeTex(
  scene: Phaser.Scene,
  key: string,
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
): void {
  createHiDpiCanvasTexture(scene, key, w, h, draw);
}

function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rrect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawSpeckle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  seed: number,
  count: number,
  colors: readonly string[]
): void {
  const rand = createRng(seed);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  for (let i = 0; i < count; i++) {
    const gx = x + rand() * w;
    const gy = y + rand() * h;
    const sz = 1 + rand() * 1.9;
    ctx.fillStyle = colors[Math.floor(rand() * colors.length)];
    ctx.fillRect(gx, gy, sz, sz * (0.7 + rand() * 0.5));
  }
  ctx.restore();
}

function drawRadialLightPool(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  innerColor: string,
  midColor: string
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, 1, 0, 0, rx);
  g.addColorStop(0, innerColor);
  g.addColorStop(0.5, midColor);
  g.addColorStop(1, 'rgba(255, 245, 200, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCastShadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  skewX = 16,
  dropY = 12,
  alpha = 0.24
): void {
  ctx.save();
  ctx.fillStyle = `rgba(32, 24, 16, ${alpha})`;
  ctx.beginPath();
  ctx.moveTo(x + 4, y + h);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x + w + skewX, y + h + dropY);
  ctx.lineTo(x + skewX + 2, y + h + dropY);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawGrassApron(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  seed: number,
  paved = false
): void {
  ctx.save();
  // Soft perimeter drop shadow
  ctx.fillStyle = 'rgba(30, 24, 18, 0.16)';
  rrect(ctx, x + 3, y + 4, w, h, r);
  ctx.fill();

  const grad = ctx.createLinearGradient(x, y, x, y + h);
  if (paved) {
    grad.addColorStop(0, '#e8dfd1');
    grad.addColorStop(0.55, '#d8cdbc');
    grad.addColorStop(1, '#c3b6a2');
  } else {
    grad.addColorStop(0, '#8cc85a');
    grad.addColorStop(0.55, '#72b144');
    grad.addColorStop(1, '#589434');
  }
  ctx.fillStyle = grad;
  rrect(ctx, x, y, w, h, r);
  ctx.fill();

  ctx.save();
  rrect(ctx, x, y, w, h, r);
  ctx.clip();
  drawSpeckle(
    ctx,
    x,
    y,
    w,
    h,
    seed,
    Math.floor((w * h) / 210),
    paved
      ? ['rgba(255,255,255,0.24)', 'rgba(105,92,75,0.14)', 'rgba(180,165,142,0.18)']
      : ['rgba(217,249,157,0.28)', 'rgba(42,84,26,0.16)', 'rgba(134,200,76,0.22)']
  );
  if (!paved) {
    // Stylized Hay Day grass tuft arcs
    const rand = createRng(seed + 77);
    ctx.strokeStyle = 'rgba(44, 90, 28, 0.34)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 16; i++) {
      const tx = x + 12 + rand() * (w - 24);
      const ty = y + 10 + rand() * (h - 20);
      ctx.beginPath();
      ctx.moveTo(tx - 3, ty);
      ctx.quadraticCurveTo(tx - 1, ty - 4, tx, ty - 5);
      ctx.moveTo(tx + 2, ty);
      ctx.quadraticCurveTo(tx + 3, ty - 3.5, tx + 4, ty - 4.5);
      ctx.stroke();
    }
  } else {
    // Warm paving stone courses
    ctx.strokeStyle = 'rgba(92, 78, 62, 0.2)';
    ctx.lineWidth = 1;
    for (let py = y + 18; py < y + h - 8; py += 18) {
      ctx.beginPath();
      ctx.moveTo(x + 4, py);
      ctx.lineTo(x + w - 4, py);
      ctx.stroke();
    }
    for (let px = x + 28; px < x + w - 12; px += 30) {
      ctx.beginPath();
      ctx.moveTo(px, y + 4);
      ctx.lineTo(px, y + h - 4);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Warm curb rim
  ctx.strokeStyle = paved ? '#6e6050' : '#436e28';
  ctx.lineWidth = 1.6;
  rrect(ctx, x, y, w, h, r);
  ctx.stroke();

  // Sunlit top rim highlight
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(x + r, y + 1.5);
  ctx.lineTo(x + w - r, y + 1.5);
  ctx.stroke();
  ctx.restore();
}

function draw25DTree(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  scale = 1,
  seed = 101,
  warm = false
): void {
  const rand = createRng(seed);
  const s = scale;
  ctx.save();
  // Ground cast shadow SE
  ctx.fillStyle = 'rgba(30, 24, 16, 0.24)';
  ctx.beginPath();
  ctx.ellipse(bx + 7 * s, by + 2 * s, 14 * s, 5.5 * s, 0.12, 0, Math.PI * 2);
  ctx.fill();

  // Standing bark trunk
  const trunkW = 5.4 * s;
  const trunkH = 15 * s;
  const tg = ctx.createLinearGradient(bx - trunkW / 2, by - trunkH, bx + trunkW / 2, by);
  tg.addColorStop(0, '#8d5b34');
  tg.addColorStop(0.55, '#6b4223');
  tg.addColorStop(1, '#4c2d16');
  ctx.fillStyle = tg;
  ctx.beginPath();
  ctx.moveTo(bx - trunkW * 0.62, by + 1 * s);
  ctx.lineTo(bx - trunkW * 0.38, by - trunkH);
  ctx.lineTo(bx + trunkW * 0.38, by - trunkH);
  ctx.lineTo(bx + trunkW * 0.62, by + 1 * s);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.3;
  ctx.stroke();

  // Layered leafy canopy puffs
  const cy = by - trunkH - 8 * s;
  const puffs: [number, number, number, string][] = warm
    ? [
        [6 * s, 3 * s, 10.5 * s, '#3b6b2b'],
        [-7 * s, 3 * s, 10.2 * s, '#4c8432'],
        [0, 5 * s, 11 * s, '#40752d'],
        [5 * s, -4 * s, 9.5 * s, '#5c9a3a'],
        [-5 * s, -5 * s, 10 * s, '#74b347'],
        [0, -9 * s, 9.2 * s, '#8ac757'],
      ]
    : [
        [6 * s, 3 * s, 10.5 * s, '#2e5d2c'],
        [-7 * s, 3 * s, 10.2 * s, '#3d7736'],
        [0, 5 * s, 11 * s, '#346830'],
        [5 * s, -4 * s, 9.5 * s, '#4c8d3f'],
        [-5 * s, -5 * s, 10 * s, '#63a64b'],
        [0, -9 * s, 9.2 * s, '#7dc05c'],
      ];

  // Dark storybook outline behind whole crown silhouette
  ctx.fillStyle = INK_WARM;
  for (const [ox, oy, rad] of puffs) {
    ctx.beginPath();
    ctx.arc(bx + ox, cy + oy, rad + 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const [ox, oy, rad, col] of puffs) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(bx + ox, cy + oy, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sunlit top-left foliage highlight dots
  ctx.fillStyle = 'rgba(236, 252, 203, 0.58)';
  for (let i = 0; i < 5; i++) {
    const hx = bx - (2 + rand() * 8) * s;
    const hy = cy - (3 + rand() * 9) * s;
    ctx.beginPath();
    ctx.arc(hx, hy, (1.5 + rand() * 1.1) * s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function draw25DShrub(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  r = 9,
  blossoms = false
): void {
  ctx.save();
  ctx.fillStyle = 'rgba(30, 24, 16, 0.22)';
  ctx.beginPath();
  ctx.ellipse(bx + 3, by + 2, r * 1.05, r * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();

  const blobs: [number, number, number, string][] = [
    [r * 0.42, 0, r * 0.68, '#356a2c'],
    [-r * 0.44, 0.5, r * 0.66, '#488635'],
    [0, -r * 0.28, r * 0.78, '#62a445'],
    [-r * 0.22, -r * 0.46, r * 0.46, '#84c258'],
  ];
  ctx.fillStyle = INK_WARM;
  for (const [ox, oy, br] of blobs) {
    ctx.beginPath();
    ctx.arc(bx + ox, by - r * 0.35 + oy, br + 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const [ox, oy, br, col] of blobs) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(bx + ox, by - r * 0.35 + oy, br, 0, Math.PI * 2);
    ctx.fill();
  }
  if (blossoms) {
    const cols = ['#fef08a', '#fda4af', '#fed7aa'];
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = cols[i % cols.length];
      ctx.beginPath();
      ctx.arc(bx - r * 0.5 + i * r * 0.34, by - r * 0.55 + (i % 2) * 3, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function draw25DFlowerbox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number
): void {
  ctx.save();
  // Terracotta planter box
  ctx.fillStyle = '#a8502c';
  rrect(ctx, x, y, w, 5.5, 1.5);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // Green foliage & tiny warm blossoms
  const count = Math.max(3, Math.floor(w / 5));
  for (let i = 0; i < count; i++) {
    const fx = x + 2.5 + (i / (count - 1)) * (w - 5);
    ctx.fillStyle = i % 2 === 0 ? '#4d8b35' : '#6cb048';
    ctx.beginPath();
    ctx.arc(fx, y - 1, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i % 3 === 0 ? '#f87171' : i % 3 === 1 ? '#fde047' : '#fb923c';
    ctx.beginPath();
    ctx.arc(fx, y - 2.2, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function draw25DWindow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  opts?: {
    arched?: boolean;
    shutters?: string;
    flowerbox?: boolean;
    balcony?: boolean;
    frameColor?: string;
    mullions?: number;
  }
): void {
  const arched = opts?.arched ?? false;
  const frameCol = opts?.frameColor ?? '#f5efe6';
  const mullions = opts?.mullions ?? 2;

  ctx.save();
  // Optional wooden shutters flanking window
  if (opts?.shutters) {
    const sw = Math.max(4, Math.min(6, w * 0.28));
    ctx.fillStyle = opts.shutters;
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.1;
    rrect(ctx, x - sw - 1, y, sw, h, 1.2);
    ctx.fill();
    ctx.stroke();
    rrect(ctx, x + w + 1, y, sw, h, 1.2);
    ctx.fill();
    ctx.stroke();
  }

  // Outer window casing
  ctx.fillStyle = frameCol;
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.3;
  if (arched) {
    const r = w / 2;
    ctx.beginPath();
    ctx.arc(x + r, y + r, r, Math.PI, 0);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    rrect(ctx, x, y, w, h, 2);
    ctx.fill();
    ctx.stroke();
  }

  // Deep sky-blue reflective glass pane
  const pad = 2.2;
  const gx = x + pad;
  const gy = y + pad;
  const gw = Math.max(2, w - pad * 2);
  const gh = Math.max(2, h - pad * 2);

  const glassG = ctx.createLinearGradient(gx, gy, gx + gw, gy + gh);
  glassG.addColorStop(0, '#9bd4ee');
  glassG.addColorStop(0.45, '#5998be');
  glassG.addColorStop(1, '#2a5678');
  ctx.fillStyle = glassG;

  ctx.save();
  if (arched) {
    const r = gw / 2;
    ctx.beginPath();
    ctx.arc(gx + r, gy + r, r, Math.PI, 0);
    ctx.lineTo(gx + gw, gy + gh);
    ctx.lineTo(gx, gy + gh);
    ctx.closePath();
  } else {
    rrect(ctx, gx, gy, gw, gh, 1);
  }
  ctx.fill();
  ctx.clip();

  // Diagonal daylight sky specular streak
  ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
  ctx.beginPath();
  ctx.moveTo(gx + gw * 0.12, gy);
  ctx.lineTo(gx + gw * 0.42, gy);
  ctx.lineTo(gx + gw * 0.08, gy + gh);
  ctx.lineTo(gx - gw * 0.14, gy + gh);
  ctx.closePath();
  ctx.fill();

  // Subtle top interior shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
  ctx.fillRect(gx, gy, gw, 2.5);
  ctx.restore();

  // Mullions
  ctx.strokeStyle = frameCol;
  ctx.lineWidth = 1.2;
  if (mullions >= 2) {
    ctx.beginPath();
    ctx.moveTo(x + w * 0.5, gy);
    ctx.lineTo(x + w * 0.5, gy + gh);
    ctx.stroke();
  }
  if (h >= 16) {
    ctx.beginPath();
    ctx.moveTo(gx, y + h * 0.52);
    ctx.lineTo(gx + gw, y + h * 0.52);
    ctx.stroke();
  }

  // Protruding sill
  ctx.fillStyle = '#d6c8b6';
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.1;
  rrect(ctx, x - 2, y + h - 1, w + 4, 3.6, 1);
  ctx.fill();
  ctx.stroke();

  if (opts?.balcony) {
    const bx = x - 4;
    const bw = w + 8;
    const by = y + h - 7;
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.3;
    ctx.strokeRect(bx, by, bw, 8.5);
    for (let rx = bx + 4; rx < bx + bw - 2; rx += 4.5) {
      ctx.beginPath();
      ctx.moveTo(rx, by);
      ctx.lineTo(rx, by + 8.5);
      ctx.stroke();
    }
  }

  if (opts?.flowerbox) {
    draw25DFlowerbox(ctx, x - 1, y + h + 0.5, w + 2);
  }
  ctx.restore();
}

function drawPitchedTerracottaRoof(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  overhang = 8,
  taper = 16
): void {
  const lx = x - overhang;
  const rx = x + w + overhang;
  const topY = y;
  const botY = y + h;

  ctx.save();
  // Under-eave cast shadow on wall below
  ctx.fillStyle = 'rgba(30, 22, 14, 0.28)';
  ctx.fillRect(x, botY - 1, w, 6);

  // Main front-facing sloped terracotta plane
  const roofG = ctx.createLinearGradient(lx, topY, lx, botY);
  roofG.addColorStop(0, '#dc784c');
  roofG.addColorStop(0.5, '#c45b32');
  roofG.addColorStop(1, '#9e4120');
  ctx.fillStyle = roofG;
  ctx.beginPath();
  ctx.moveTo(lx + taper, topY);
  ctx.lineTo(rx - taper, topY);
  ctx.lineTo(rx, botY);
  ctx.lineTo(lx, botY);
  ctx.closePath();
  ctx.fill();

  // Clip tile courses inside trapezoid
  ctx.save();
  ctx.clip();
  // Vertical terracotta barrel tile ribs
  ctx.strokeStyle = 'rgba(78, 28, 12, 0.34)';
  ctx.lineWidth = 1.1;
  const steps = Math.max(8, Math.round((rx - lx) / 9));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const tx = lx + taper + (rx - lx - taper * 2) * t;
    const bx = lx + (rx - lx) * t;
    ctx.beginPath();
    ctx.moveTo(tx, topY);
    ctx.lineTo(bx, botY);
    ctx.stroke();
  }
  // Horizontal scalloped tile rows
  ctx.strokeStyle = 'rgba(255, 226, 198, 0.25)';
  ctx.lineWidth = 1;
  for (let ry = topY + 8; ry < botY - 3; ry += 8) {
    ctx.beginPath();
    ctx.moveTo(lx, ry);
    ctx.lineTo(rx, ry);
    ctx.stroke();
  }
  // Warm sunlit sheen on left slope
  const sheen = ctx.createLinearGradient(lx, topY, rx, topY);
  sheen.addColorStop(0, 'rgba(255, 240, 210, 0.22)');
  sheen.addColorStop(0.5, 'rgba(255, 240, 210, 0)');
  sheen.addColorStop(1, 'rgba(42, 18, 8, 0.18)');
  ctx.fillStyle = sheen;
  ctx.fillRect(lx, topY, rx - lx, h);
  ctx.restore();

  // Crisp roof outline
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(lx + taper, topY);
  ctx.lineTo(rx - taper, topY);
  ctx.lineTo(rx, botY);
  ctx.lineTo(lx, botY);
  ctx.closePath();
  ctx.stroke();

  // Ridge tile beam at top
  ctx.fillStyle = '#e7956a';
  rrect(ctx, lx + taper - 2, topY - 2.5, rx - lx - taper * 2 + 4, 5.5, 2.5);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Fascia lip along bottom eave
  ctx.fillStyle = '#7c2f15';
  ctx.fillRect(lx + 1, botY - 2.5, rx - lx - 2, 3.2);
  ctx.restore();
}

function drawPitchedSlateRoof(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  overhang = 8,
  taper = 16
): void {
  const lx = x - overhang;
  const rx = x + w + overhang;
  const topY = y;
  const botY = y + h;

  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.26)';
  ctx.fillRect(x, botY - 1, w, 6);

  const roofG = ctx.createLinearGradient(lx, topY, lx, botY);
  roofG.addColorStop(0, '#64788e');
  roofG.addColorStop(0.5, '#475a6f');
  roofG.addColorStop(1, '#314154');
  ctx.fillStyle = roofG;
  ctx.beginPath();
  ctx.moveTo(lx + taper, topY);
  ctx.lineTo(rx - taper, topY);
  ctx.lineTo(rx, botY);
  ctx.lineTo(lx, botY);
  ctx.closePath();
  ctx.fill();

  ctx.save();
  ctx.clip();
  // Standing seam ribs
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.2)';
  ctx.lineWidth = 1.1;
  const steps = Math.max(7, Math.round((rx - lx) / 14));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const tx = lx + taper + (rx - lx - taper * 2) * t;
    const bx = lx + (rx - lx) * t;
    ctx.beginPath();
    ctx.moveTo(tx, topY);
    ctx.lineTo(bx, botY);
    ctx.stroke();
  }
  ctx.restore();

  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(lx + taper, topY);
  ctx.lineTo(rx - taper, topY);
  ctx.lineTo(rx, botY);
  ctx.lineTo(lx, botY);
  ctx.closePath();
  ctx.stroke();

  // Metal ridge cap
  ctx.fillStyle = '#94a3b8';
  rrect(ctx, lx + taper - 2, topY - 2.2, rx - lx - taper * 2 + 4, 4.6, 2);
  ctx.fill();
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.3;
  ctx.stroke();
  ctx.restore();
}

function drawSignPlaque(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
  bgTop: string,
  bgBot: string,
  border: string,
  label: string,
  fontSize: number,
  textColor = '#fffbeb'
): void {
  const x = cx - w / 2;
  const y = cy - h / 2;
  ctx.save();
  ctx.fillStyle = 'rgba(20, 16, 12, 0.3)';
  rrect(ctx, x + 1.5, y + 2.2, w, h, 3.5);
  ctx.fill();

  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, bgTop);
  g.addColorStop(1, bgBot);
  ctx.fillStyle = g;
  rrect(ctx, x, y, w, h, 3.5);
  ctx.fill();
  ctx.strokeStyle = border;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.fillStyle = textColor;
  ctx.font = `800 ${fontSize}px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, cx, cy + 0.6);
  ctx.restore();
}

function drawAwning(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  colA: string,
  colB: string
): void {
  ctx.save();
  // Cast shadow beneath awning
  ctx.fillStyle = 'rgba(24, 18, 12, 0.24)';
  ctx.fillRect(x + 2, y + h - 1, w - 4, 5);

  const stripes = Math.max(5, Math.round(w / 9));
  const sw = w / stripes;
  for (let i = 0; i < stripes; i++) {
    const sx = x + i * sw;
    ctx.fillStyle = i % 2 === 0 ? colA : colB;
    ctx.beginPath();
    ctx.moveTo(sx, y);
    ctx.lineTo(sx + sw, y);
    ctx.lineTo(sx + sw, y + h - 2);
    ctx.quadraticCurveTo(sx + sw * 0.5, y + h + 2.5, sx, y + h - 2);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + h - 2);
  ctx.lineTo(x, y + h - 2);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

function drawWarmWindowGlow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  intensity = 0.85
): void {
  ctx.save();
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, `rgba(254, 243, 199, ${(0.95 * intensity).toFixed(2)})`);
  g.addColorStop(0.55, `rgba(253, 224, 138, ${(0.88 * intensity).toFixed(2)})`);
  g.addColorStop(1, `rgba(251, 191, 36, ${(0.76 * intensity).toFixed(2)})`);
  ctx.fillStyle = g;
  rrect(ctx, x, y, w, h, 2);
  ctx.fill();
  drawRadialLightPool(
    ctx,
    x + w * 0.5,
    y + h * 0.72,
    Math.max(16, w * 1.15),
    Math.max(14, h * 0.95),
    `rgba(253, 224, 138, ${(0.42 * intensity).toFixed(2)})`,
    `rgba(245, 158, 11, ${(0.14 * intensity).toFixed(2)})`
  );
  ctx.restore();
}

function drawLamppost(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  h = 26
): void {
  ctx.save();
  ctx.fillStyle = 'rgba(20, 16, 12, 0.22)';
  ctx.beginPath();
  ctx.ellipse(bx + 3, by + 1, 5, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(bx, by);
  ctx.lineTo(bx, by - h);
  ctx.stroke();

  // Lantern globe
  ctx.fillStyle = '#fef3c7';
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(bx, by - h - 2.5, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Little lantern cap
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.moveTo(bx - 4.5, by - h - 5);
  ctx.lineTo(bx + 4.5, by - h - 5);
  ctx.lineTo(bx, by - h - 8.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// ============================================================================
// 1. YÖNETİM OFİSİ (340 x 296) — Hay Day 2.5D Story-by-Story Rise (Sv.1 -> Sv.5)
// ============================================================================

export function getOfficeTextureKey(level: number, night: boolean): string {
  const lvl = clampLevel(level, 1, 5);
  return night ? `office_l${lvl}_night` : `office_l${lvl}`;
}

function drawOfficeCourtyard(ctx: CanvasRenderingContext2D, w: number, h: number, level: number): void {
  // Lush garden courtyard apron in front/around base
  drawGrassApron(ctx, 12, 206, w - 24, h - 216, 16, 1100 + level * 19, false);

  // Travertine walkway leading to front entrance
  const pathW = level >= 4 ? 76 : level >= 2 ? 58 : 44;
  const px = w / 2 - pathW / 2;
  ctx.save();
  const pg = ctx.createLinearGradient(px, 232, px, h - 12);
  pg.addColorStop(0, '#ebe2d4');
  pg.addColorStop(1, '#d6c8b3');
  ctx.fillStyle = pg;
  rrect(ctx, px, 232, pathW, h - 244, 6);
  ctx.fill();
  ctx.strokeStyle = '#7c6f5e';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Flagstone joints on walkway
  ctx.strokeStyle = 'rgba(110, 96, 78, 0.28)';
  ctx.lineWidth = 1;
  for (let sy = 244; sy < h - 16; sy += 11) {
    ctx.beginPath();
    ctx.moveTo(px + 2, sy);
    ctx.lineTo(px + pathW - 2, sy);
    ctx.stroke();
  }
  ctx.restore();

  // Level 5 executive crimson entrance carpet runner
  if (level === 5) {
    ctx.save();
    ctx.fillStyle = '#991b1b';
    rrect(ctx, w / 2 - 14, 236, 28, h - 250, 2);
    ctx.fill();
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(w / 2 - 11.5, 238);
    ctx.lineTo(w / 2 - 11.5, h - 16);
    ctx.moveTo(w / 2 + 11.5, 238);
    ctx.lineTo(w / 2 + 11.5, h - 16);
    ctx.stroke();
    ctx.restore();
  }
}

function drawOfficeDay(ctx: CanvasRenderingContext2D, w: number, h: number, level: number): void {
  drawOfficeCourtyard(ctx, w, h, level);
  const cx = w / 2;
  const baseY = 248;

  if (level === 1) {
    // Sv.1: Cozy 1-story cream-plaster & terracotta-roofed station office cabin
    const bw = 186;
    const bh = 86;
    const bx = cx - bw / 2;
    const by = baseY - bh;

    drawCastShadow(ctx, bx, by, bw, bh, 18, 12, 0.25);

    // Warm cream plaster facade
    const wg = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
    wg.addColorStop(0, '#fcf6ea');
    wg.addColorStop(0.7, '#efe2cc');
    wg.addColorStop(1, '#dfd0b6');
    ctx.fillStyle = wg;
    rrect(ctx, bx, by, bw, bh, 5);
    ctx.fill();
    drawSpeckle(ctx, bx + 2, by + 2, bw - 4, bh - 4, 1201, 55, [
      'rgba(166,138,104,0.14)',
      'rgba(255,255,255,0.22)',
    ]);
    // Stone plinth base course
    ctx.fillStyle = '#b9ab97';
    ctx.fillRect(bx + 1, baseY - 13, bw - 2, 12);
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.8;
    rrect(ctx, bx, by, bw, bh, 5);
    ctx.stroke();

    // Right-side oblique depth accent
    ctx.fillStyle = 'rgba(72, 54, 38, 0.12)';
    ctx.fillRect(bx + bw - 14, by + 2, 13, bh - 4);

    // Stone chimney peeking above left roof
    ctx.fillStyle = '#b48a6c';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.4;
    rrect(ctx, bx + 24, by - 46, 16, 28, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#8b5e3c';
    rrect(ctx, bx + 21, by - 49, 22, 5, 1.5);
    ctx.fill();
    ctx.stroke();

    // Pitched terracotta tile roof
    drawPitchedTerracottaRoof(ctx, bx, by - 40, bw, 46, 11, 20);

    // Center arched glass-panel timber door + welcome step
    ctx.fillStyle = '#d4c5b2';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.3;
    rrect(ctx, cx - 22, baseY - 4, 44, 7, 2);
    ctx.fill();
    ctx.stroke();

    const dx = cx - 16;
    const dy = baseY - 50;
    ctx.fillStyle = '#8c4f2b';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, dy + 14, 16, Math.PI, 0);
    ctx.lineTo(dx + 32, baseY);
    ctx.lineTo(dx, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glass upper door insert
    const dg = ctx.createLinearGradient(dx + 5, dy + 6, dx + 27, dy + 28);
    dg.addColorStop(0, '#a5dbf2');
    dg.addColorStop(1, '#3b7496');
    ctx.fillStyle = dg;
    ctx.beginPath();
    ctx.arc(cx, dy + 14, 11, Math.PI, 0);
    ctx.lineTo(dx + 27, dy + 28);
    ctx.lineTo(dx + 5, dy + 28);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#f5efe6';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Brass handle
    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.arc(dx + 25, dy + 34, 2, 0, Math.PI * 2);
    ctx.fill();

    // Hanging OFİS plaque above door
    drawSignPlaque(ctx, cx, by + 18, 66, 17, '#7c2d12', '#5b1f0b', '#e7b973', 'OFİS', 10, '#fffbeb');

    // Flanking shuttered windows with flowerboxes
    draw25DWindow(ctx, bx + 20, by + 30, 34, 28, {
      shutters: '#4f7a44',
      flowerbox: true,
    });
    draw25DWindow(ctx, bx + bw - 54, by + 30, 34, 28, {
      shutters: '#4f7a44',
      flowerbox: true,
    });

    // Flanking trees & blooming shrubs
    draw25DTree(ctx, 42, 244, 0.95, 1301, true);
    draw25DTree(ctx, w - 42, 246, 0.9, 1302, false);
    draw25DShrub(ctx, bx - 6, baseY + 2, 10, true);
    draw25DShrub(ctx, bx + bw + 6, baseY + 2, 10, true);
  } else if (level === 2) {
    // Sv.2: 2-story warm brick & limestone field office with upper balcony windows & awning
    const bw = 208;
    const bh = 132;
    const bx = cx - bw / 2;
    const by = baseY - bh;

    drawCastShadow(ctx, bx, by, bw, bh, 22, 14, 0.27);

    // 2-story warm terracotta-brick & cream plaster facade
    const wg = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
    wg.addColorStop(0, '#f3dec6');
    wg.addColorStop(0.55, '#e2be9c');
    wg.addColorStop(1, '#c99c78');
    ctx.fillStyle = wg;
    rrect(ctx, bx, by, bw, bh, 5);
    ctx.fill();

    // Subtle warm brick courses on lower story
    ctx.save();
    rrect(ctx, bx, by + 64, bw, bh - 64, 4);
    ctx.clip();
    ctx.fillStyle = '#c87754';
    ctx.fillRect(bx, by + 66, bw, bh - 66);
    ctx.strokeStyle = 'rgba(246, 232, 214, 0.24)';
    ctx.lineWidth = 0.9;
    for (let ry = by + 72; ry < baseY - 12; ry += 7) {
      ctx.beginPath();
      ctx.moveTo(bx, ry);
      ctx.lineTo(bx + bw, ry);
      ctx.stroke();
    }
    ctx.restore();

    // Limestone corner quoins & floor belt cornice
    ctx.fillStyle = '#ece3d5';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.3;
    ctx.fillRect(bx - 2, by + 61, bw + 4, 7);
    ctx.strokeRect(bx - 2, by + 61, bw + 4, 7);
    ctx.fillStyle = '#b9ad9c';
    ctx.fillRect(bx + 1, baseY - 11, bw - 2, 10);

    // Main outline
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.8;
    rrect(ctx, bx, by, bw, bh, 5);
    ctx.stroke();

    // Pitched hipped terracotta roof
    drawPitchedTerracottaRoof(ctx, bx, by - 44, bw, 48, 12, 24);

    // 2nd floor windows with wrought-iron Juliet balconies
    draw25DWindow(ctx, bx + 20, by + 16, 36, 32, { balcony: true, flowerbox: true });
    draw25DWindow(ctx, cx - 22, by + 14, 44, 34, { arched: true, balcony: true });
    draw25DWindow(ctx, bx + bw - 56, by + 16, 36, 32, { balcony: true, flowerbox: true });

    // Ground floor glazed double entrance + striped awning
    const dx = cx - 22;
    const dy = baseY - 46;
    ctx.fillStyle = '#334155';
    rrect(ctx, dx, dy, 44, 46, 3);
    ctx.fill();
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    draw25DWindow(ctx, dx + 3, dy + 4, 17, 38, { mullions: 1, frameColor: '#e2e8f0' });
    draw25DWindow(ctx, dx + 24, dy + 4, 17, 38, { mullions: 1, frameColor: '#e2e8f0' });
    drawAwning(ctx, cx - 32, dy - 10, 64, 14, '#b91c1c', '#fef3c7');

    // Ground floor side windows
    draw25DWindow(ctx, bx + 18, by + 79, 40, 30, { flowerbox: true });
    draw25DWindow(ctx, bx + bw - 58, by + 79, 40, 30, { flowerbox: true });

    // Fascia sign
    drawSignPlaque(ctx, cx, by + 64, 96, 17, '#1e3a5f', '#122642', '#eab308', 'SAHA OFİSİ', 9.5);

    draw25DTree(ctx, 36, 248, 1.05, 1311, false);
    draw25DTree(ctx, w - 36, 248, 1.0, 1312, true);
    draw25DShrub(ctx, bx - 6, baseY + 3, 10, true);
    draw25DShrub(ctx, bx + bw + 6, baseY + 3, 10, false);
  } else if (level === 3) {
    // Sv.3: 2-story modern corporate regional center with stone entrance portico & glass lobby
    const bw = 228;
    const bh = 148;
    const bx = cx - bw / 2;
    const by = baseY - bh;

    drawCastShadow(ctx, bx, by, bw, bh, 24, 15, 0.28);

    // Warm limestone architectural facade
    const wg = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
    wg.addColorStop(0, '#f5f0e6');
    wg.addColorStop(0.6, '#e5dccb');
    wg.addColorStop(1, '#cfc2ad');
    ctx.fillStyle = wg;
    rrect(ctx, bx, by, bw, bh, 5);
    ctx.fill();

    // Subtle limestone ashlar lines
    ctx.strokeStyle = 'rgba(110, 96, 78, 0.16)';
    ctx.lineWidth = 0.9;
    for (let ly = by + 16; ly < baseY - 12; ly += 14) {
      ctx.beginPath();
      ctx.moveTo(bx + 2, ly);
      ctx.lineTo(bx + bw - 2, ly);
      ctx.stroke();
    }

    // Floor cornice & plinth
    ctx.fillStyle = '#d6cab6';
    ctx.fillRect(bx - 2, by + 68, bw + 4, 8);
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.4;
    ctx.strokeRect(bx - 2, by + 68, bw + 4, 8);

    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.8;
    rrect(ctx, bx, by, bw, bh, 5);
    ctx.stroke();

    // Sloped architectural slate roof with central clerestory skylight
    drawPitchedSlateRoof(ctx, bx, by - 42, bw, 46, 12, 22);
    draw25DWindow(ctx, cx - 36, by - 32, 72, 16, { frameColor: '#cbd5e1', mullions: 3 });

    // 2nd floor corporate ribbon windows
    for (const wx of [bx + 18, bx + 68, bx + bw - 104, bx + bw - 54]) {
      draw25DWindow(ctx, wx, by + 18, 36, 36, { frameColor: '#475569', mullions: 2 });
    }
    // Center executive arched window
    draw25DWindow(ctx, cx - 22, by + 14, 44, 42, { arched: true, frameColor: '#334155', mullions: 2 });

    // Ground floor tall side windows
    draw25DWindow(ctx, bx + 18, by + 88, 52, 42, { frameColor: '#334155', mullions: 3 });
    draw25DWindow(ctx, bx + bw - 70, by + 88, 52, 42, { frameColor: '#334155', mullions: 3 });

    // Grand projecting stone entrance portico with twin columns & glass lobby
    const px = cx - 44;
    const py = by + 76;
    const pw = 88;
    const ph = baseY - py;
    ctx.fillStyle = 'rgba(20, 16, 12, 0.22)';
    ctx.fillRect(px + 4, py + 4, pw, ph);
    // Glass lobby behind columns
    draw25DWindow(ctx, px + 14, py + 14, pw - 28, ph - 14, { frameColor: '#1e293b', mullions: 3 });
    // Twin stone columns
    for (const colX of [px + 6, px + pw - 15]) {
      const cg = ctx.createLinearGradient(colX, py, colX + 9, py);
      cg.addColorStop(0, '#faf6ee');
      cg.addColorStop(0.6, '#dfd5c3');
      cg.addColorStop(1, '#b6a892');
      ctx.fillStyle = cg;
      ctx.fillRect(colX, py + 12, 9, ph - 12);
      ctx.strokeStyle = INK_WARM;
      ctx.lineWidth = 1.3;
      ctx.strokeRect(colX, py + 12, 9, ph - 12);
    }
    // Portico stone pediment header
    ctx.fillStyle = '#efe7d8';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.6;
    rrect(ctx, px - 4, py, pw + 8, 15, 2);
    ctx.fill();
    ctx.stroke();

    drawSignPlaque(ctx, cx, py + 7.5, 92, 16, '#1e3a5f', '#0f2340', '#f59e0b', 'BÖLGE OFİSİ', 9.5);

    // Manicured topiary shrubs & garden lampposts
    draw25DTree(ctx, 30, 248, 1.05, 1321, false);
    draw25DTree(ctx, w - 30, 248, 1.05, 1322, true);
    draw25DShrub(ctx, px - 12, baseY + 2, 10, true);
    draw25DShrub(ctx, px + pw + 12, baseY + 2, 10, true);
    drawLamppost(ctx, cx - 54, baseY + 14, 24);
    drawLamppost(ctx, cx + 54, baseY + 14, 24);
  } else if (level === 4) {
    // Sv.4: 3-story sleek travertine-and-glass regional HQ with tiered parapet
    const bw = 242;
    const bh = 180;
    const bx = cx - bw / 2;
    const by = baseY - bh;

    drawCastShadow(ctx, bx, by, bw, bh, 26, 16, 0.3);

    // Tiered upper rooftop penthouse setback (visible above main parapet)
    const pW = 162;
    const pX = cx - pW / 2;
    const pY = by - 26;
    ctx.fillStyle = '#d8cebd';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.6;
    rrect(ctx, pX, pY, pW, 28, 3);
    ctx.fill();
    ctx.stroke();
    // Penthouse glass clerestory + mini tilted solar cells
    draw25DWindow(ctx, pX + 14, pY + 6, pW - 28, 16, { frameColor: '#334155', mullions: 5 });

    // Main 3-story travertine facade
    const wg = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
    wg.addColorStop(0, '#f7f2e8');
    wg.addColorStop(0.58, '#e6dcc9');
    wg.addColorStop(1, '#cfc2ab');
    ctx.fillStyle = wg;
    rrect(ctx, bx, by, bw, bh, 4);
    ctx.fill();

    // Vertical travertine pilasters
    ctx.fillStyle = 'rgba(130, 114, 92, 0.16)';
    for (const pilX of [bx + 12, bx + 64, bx + bw - 74, bx + bw - 22]) {
      ctx.fillRect(pilX, by + 6, 10, bh - 12);
    }

    // 3 distinct floor slabs / spandrel ledges
    for (const fy of [by + 54, by + 112]) {
      ctx.fillStyle = '#d5c7b0';
      ctx.fillRect(bx - 3, fy, bw + 6, 7);
      ctx.strokeStyle = INK_WARM;
      ctx.lineWidth = 1.3;
      ctx.strokeRect(bx - 3, fy, bw + 6, 7);
    }

    // Parapet crown cornice
    ctx.fillStyle = '#ece3d2';
    rrect(ctx, bx - 5, by - 4, bw + 10, 10, 2);
    ctx.fill();
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Main building outline
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.8;
    rrect(ctx, bx, by, bw, bh, 4);
    ctx.stroke();

    // Floor 3 & Floor 2 sleek curtain-wall windows
    for (const rowY of [by + 14, by + 68]) {
      draw25DWindow(ctx, bx + 20, rowY, 44, 34, { frameColor: '#334155', mullions: 2 });
      draw25DWindow(ctx, cx - 48, rowY, 96, 34, { frameColor: '#1e293b', mullions: 4 });
      draw25DWindow(ctx, bx + bw - 64, rowY, 44, 34, { frameColor: '#334155', mullions: 2 });
    }

    // Ground floor glass storefronts + projecting executive canopy
    draw25DWindow(ctx, bx + 20, by + 128, 46, 42, { frameColor: '#334155', mullions: 2 });
    draw25DWindow(ctx, bx + bw - 66, by + 128, 46, 42, { frameColor: '#334155', mullions: 2 });

    // Central glass revolving-door lobby
    draw25DWindow(ctx, cx - 42, by + 128, 84, 52, { frameColor: '#1e293b', mullions: 3 });
    // Sleek steel-and-glass entrance canopy
    ctx.fillStyle = '#1e3a5f';
    ctx.strokeStyle = INK_COOL;
    ctx.lineWidth = 1.5;
    rrect(ctx, cx - 52, by + 120, 104, 11, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#eab308';
    ctx.fillRect(cx - 50, by + 128, 100, 2.2);

    // Crown corporate fascia sign
    drawSignPlaque(ctx, cx, by + 1, 128, 17, '#1e3a5f', '#0f2340', '#f59e0b', 'BÖLGE MERKEZİ', 9.5);

    // Flagpoles flanking courtyard
    for (const fx of [bx - 16, bx + bw + 16]) {
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(fx, baseY + 6);
      ctx.lineTo(fx, baseY - 64);
      ctx.stroke();
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(fx, baseY - 63);
      ctx.lineTo(fx + 14, baseY - 59);
      ctx.lineTo(fx, baseY - 53);
      ctx.closePath();
      ctx.fill();
    }

    draw25DTree(ctx, 26, 250, 1.0, 1331, false);
    draw25DTree(ctx, w - 26, 250, 1.0, 1332, true);
    draw25DShrub(ctx, cx - 64, baseY + 3, 9, true);
    draw25DShrub(ctx, cx + 64, baseY + 3, 9, true);
    drawLamppost(ctx, cx - 58, baseY + 18, 24);
    drawLamppost(ctx, cx + 58, baseY + 18, 24);
  } else {
    // Sv.5: Majestic 4-story flagship glass-and-travertine General HQ Tower
    const bw = 250;
    const bh = 204;
    const bx = cx - bw / 2;
    const by = baseY - bh;

    drawCastShadow(ctx, bx, by, bw, bh, 28, 16, 0.32);

    // Architectural spire & crown lantern at very top (y = 8..44)
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(cx, by - 36);
    ctx.lineTo(cx, by - 16);
    ctx.stroke();
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(cx, by - 37, 2.8, 0, Math.PI * 2);
    ctx.fill();

    // Rooftop crown pavilion & garden terrace (y = by - 22 .. by)
    const crownW = 176;
    const crownX = cx - crownW / 2;
    const crownY = by - 22;
    ctx.fillStyle = '#ece3d3';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.6;
    rrect(ctx, crownX, crownY, crownW, 24, 4);
    ctx.fill();
    ctx.stroke();
    draw25DWindow(ctx, crownX + 34, crownY + 5, crownW - 68, 14, { frameColor: '#1e293b', mullions: 5 });
    // Lush rooftop garden shrubs flanking crown pavilion
    draw25DShrub(ctx, bx + 18, by - 2, 9, true);
    draw25DShrub(ctx, bx + 32, by - 2, 7.5, false);
    draw25DShrub(ctx, bx + bw - 18, by - 2, 9, true);
    draw25DShrub(ctx, bx + bw - 32, by - 2, 7.5, false);

    // Main 4-story warm travertine & executive glass tower body
    const wg = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
    wg.addColorStop(0, '#faf5eb');
    wg.addColorStop(0.55, '#e8decb');
    wg.addColorStop(1, '#cfc0a7');
    ctx.fillStyle = wg;
    rrect(ctx, bx, by, bw, bh, 4);
    ctx.fill();

    // Central grand glass atrium tower spine
    const atW = 114;
    const atX = cx - atW / 2;
    const atG = ctx.createLinearGradient(atX, by + 10, atX + atW, by + 150);
    atG.addColorStop(0, '#8ccbe8');
    atG.addColorStop(0.45, '#4684ab');
    atG.addColorStop(1, '#1e4266');
    ctx.fillStyle = atG;
    ctx.fillRect(atX, by + 10, atW, 134);
    // Warm golden brass vertical mullions on glass atrium
    ctx.strokeStyle = '#d4a359';
    ctx.lineWidth = 1.5;
    for (let i = 1; i < 6; i++) {
      const mx = atX + (atW / 6) * i;
      ctx.beginPath();
      ctx.moveTo(mx, by + 10);
      ctx.lineTo(mx, by + 144);
      ctx.stroke();
    }
    ctx.strokeStyle = INK_COOL;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(atX, by + 10, atW, 134);

    // Floor slab ledges across all 4 stories
    for (const fy of [by + 48, by + 94, by + 142]) {
      ctx.fillStyle = '#ddd0ba';
      ctx.fillRect(bx - 4, fy, bw + 8, 6.5);
      ctx.strokeStyle = INK_WARM;
      ctx.lineWidth = 1.3;
      ctx.strokeRect(bx - 4, fy, bw + 8, 6.5);
    }

    // Parapet crown ledge
    ctx.fillStyle = '#f2eadc';
    rrect(ctx, bx - 6, by - 4, bw + 12, 9, 2);
    ctx.fill();
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Outer tower ink outline
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.9;
    rrect(ctx, bx, by, bw, bh, 4);
    ctx.stroke();

    // Left & right wing executive windows on floors 4, 3, 2
    for (const rowY of [by + 14, by + 60, by + 106]) {
      draw25DWindow(ctx, bx + 14, rowY, 44, 28, { frameColor: '#334155', mullions: 2 });
      draw25DWindow(ctx, bx + bw - 58, rowY, 44, 28, { frameColor: '#334155', mullions: 2 });
    }

    // Ground floor grand arched travertine lobby portico
    draw25DWindow(ctx, bx + 14, by + 156, 44, 38, { arched: true, frameColor: '#1e293b', mullions: 2 });
    draw25DWindow(ctx, bx + bw - 58, by + 156, 44, 38, { arched: true, frameColor: '#1e293b', mullions: 2 });

    // Grand double-arch lobby portal
    const lobW = 104;
    const lobX = cx - lobW / 2;
    const lobY = by + 148;
    ctx.fillStyle = '#f5eee2';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.6;
    rrect(ctx, lobX - 6, lobY, lobW + 12, baseY - lobY, 3);
    ctx.fill();
    ctx.stroke();

    draw25DWindow(ctx, cx - 28, lobY + 8, 56, baseY - lobY - 8, {
      arched: true,
      frameColor: '#d4a359',
      mullions: 2,
    });

    // Twin travertine pilasters flanking grand arch
    for (const colX of [lobX - 2, lobX + lobW - 8]) {
      ctx.fillStyle = '#e5d8c2';
      ctx.fillRect(colX, lobY + 6, 10, baseY - lobY - 6);
      ctx.strokeStyle = INK_WARM;
      ctx.lineWidth = 1.3;
      ctx.strokeRect(colX, lobY + 6, 10, baseY - lobY - 6);
    }

    // Flagship GENEL MERKEZ gold-trimmed plaque at crown
    drawSignPlaque(ctx, cx, by - 1, 136, 18, '#172554', '#0b1536', '#eab308', 'GENEL MERKEZ', 10, '#fef3c7');

    // Ceremonial flanking trees, shrubs & lamps
    draw25DTree(ctx, 22, 250, 1.0, 1341, false);
    draw25DTree(ctx, w - 22, 250, 1.0, 1342, true);
    draw25DShrub(ctx, lobX - 16, baseY + 2, 9.5, true);
    draw25DShrub(ctx, lobX + lobW + 16, baseY + 2, 9.5, true);
    drawLamppost(ctx, cx - 64, baseY + 18, 25);
    drawLamppost(ctx, cx + 64, baseY + 18, 25);
  }
}

function drawOfficeNight(ctx: CanvasRenderingContext2D, w: number, _h: number, level: number): void {
  const cx = w / 2;
  const baseY = 248;

  if (level === 1) {
    const bx = cx - 93;
    const by = baseY - 86;
    drawWarmWindowGlow(ctx, bx + 22, by + 32, 30, 24, 0.88);
    drawWarmWindowGlow(ctx, bx + 134, by + 32, 30, 24, 0.88);
    drawWarmWindowGlow(ctx, cx - 11, baseY - 44, 22, 22, 0.9);
    drawRadialLightPool(ctx, cx, baseY + 6, 46, 20, 'rgba(254, 240, 180, 0.55)', 'rgba(245, 158, 11, 0.14)');
  } else if (level === 2) {
    const bx = cx - 104;
    const by = baseY - 132;
    drawWarmWindowGlow(ctx, bx + 22, by + 18, 32, 28, 0.85);
    drawWarmWindowGlow(ctx, cx - 20, by + 16, 40, 30, 0.9);
    drawWarmWindowGlow(ctx, bx + 154, by + 18, 32, 28, 0.85);
    drawWarmWindowGlow(ctx, bx + 20, by + 81, 36, 26, 0.88);
    drawWarmWindowGlow(ctx, bx + 152, by + 81, 36, 26, 0.88);
    drawWarmWindowGlow(ctx, cx - 18, baseY - 42, 36, 36, 0.92);
    drawRadialLightPool(ctx, cx, baseY + 8, 60, 22, 'rgba(254, 240, 180, 0.58)', 'rgba(245, 158, 11, 0.16)');
  } else if (level === 3) {
    const bx = cx - 114;
    const by = baseY - 148;
    for (const wx of [bx + 20, bx + 70, bx + 126, bx + 176]) {
      drawWarmWindowGlow(ctx, wx, by + 20, 32, 32, 0.85);
    }
    drawWarmWindowGlow(ctx, cx - 20, by + 16, 40, 38, 0.9);
    drawWarmWindowGlow(ctx, bx + 20, by + 90, 48, 38, 0.85);
    drawWarmWindowGlow(ctx, bx + 160, by + 90, 48, 38, 0.85);
    drawWarmWindowGlow(ctx, cx - 28, by + 92, 56, 54, 0.95);
    drawWarmWindowGlow(ctx, cx - 34, by - 30, 68, 12, 0.65);
    for (const lx of [cx - 54, cx + 54]) {
      drawRadialLightPool(ctx, lx, baseY - 12, 24, 24, 'rgba(254, 243, 199, 0.78)', 'rgba(251, 191, 36, 0.16)');
    }
  } else if (level === 4) {
    const bx = cx - 121;
    const by = baseY - 180;
    drawWarmWindowGlow(ctx, cx - 65, by - 19, 130, 13, 0.72);
    for (const rowY of [by + 16, by + 70]) {
      drawWarmWindowGlow(ctx, bx + 22, rowY, 40, 30, 0.86);
      drawWarmWindowGlow(ctx, cx - 46, rowY, 92, 30, 0.92);
      drawWarmWindowGlow(ctx, bx + 180, rowY, 40, 30, 0.86);
    }
    drawWarmWindowGlow(ctx, bx + 22, by + 130, 42, 38, 0.85);
    drawWarmWindowGlow(ctx, bx + 178, by + 130, 42, 38, 0.85);
    drawWarmWindowGlow(ctx, cx - 40, by + 130, 80, 48, 0.96);
    drawRadialLightPool(ctx, cx, baseY + 10, 74, 26, 'rgba(254, 240, 180, 0.6)', 'rgba(245, 158, 11, 0.16)');
    for (const lx of [cx - 58, cx + 58]) {
      drawRadialLightPool(ctx, lx, baseY - 8, 24, 24, 'rgba(254, 243, 199, 0.8)', 'rgba(251, 191, 36, 0.18)');
    }
  } else {
    // Sv.5 General HQ Tower — cascading warm golden illuminated floors!
    const bx = cx - 125;
    const by = baseY - 204;
    // Crown spire beacon + penthouse lounge glow
    drawRadialLightPool(ctx, cx, by - 37, 14, 14, 'rgba(254, 240, 180, 0.85)', 'rgba(245, 158, 11, 0.24)');
    drawWarmWindowGlow(ctx, cx - 52, by - 16, 104, 12, 0.78);
    // Illuminated 3-story central atrium
    for (const rowY of [by + 14, by + 60, by + 106]) {
      drawWarmWindowGlow(ctx, cx - 54, rowY, 108, 30, 0.92);
      drawWarmWindowGlow(ctx, bx + 16, rowY, 40, 24, 0.86);
      drawWarmWindowGlow(ctx, bx + 194, rowY, 40, 24, 0.86);
    }
    // Grand arched lobby warm golden glow spilling over crimson carpet
    drawWarmWindowGlow(ctx, cx - 26, by + 158, 52, 42, 0.98);
    drawWarmWindowGlow(ctx, bx + 16, by + 158, 40, 34, 0.86);
    drawWarmWindowGlow(ctx, bx + 194, by + 158, 40, 34, 0.86);
    drawRadialLightPool(ctx, cx, baseY + 12, 86, 30, 'rgba(254, 240, 180, 0.68)', 'rgba(245, 158, 11, 0.2)');
    for (const lx of [cx - 64, cx + 64]) {
      drawRadialLightPool(ctx, lx, baseY - 8, 26, 26, 'rgba(254, 243, 199, 0.84)', 'rgba(251, 191, 36, 0.2)');
    }
  }
}

export function ensureOfficeTexture(
  scene: Phaser.Scene,
  level: number
): { dayKey: string; nightKey: string } {
  const lvl = clampLevel(level, 1, 5);
  const dayKey = getOfficeTextureKey(lvl, false);
  const nightKey = getOfficeTextureKey(lvl, true);

  if (!scene.textures.exists(dayKey)) {
    makeTex(scene, dayKey, OFFICE_TEX_W, OFFICE_TEX_H, (ctx, w, h) => drawOfficeDay(ctx, w, h, lvl));
  }
  if (!scene.textures.exists(nightKey)) {
    makeTex(scene, nightKey, OFFICE_TEX_W, OFFICE_TEX_H, (ctx, w, h) => drawOfficeNight(ctx, w, h, lvl));
  }

  return { dayKey, nightKey };
}

// ============================================================================
// 2. EV HIZLI ŞARJ (420 x 140) — 2.5D Standing White-and-Emerald DC Fast Chargers
// ============================================================================

export function getRearEvTextureKey(level: number, night: boolean): string {
  const lvl = clampLevel(level, 1, 5);
  return night ? `rear_ev_l${lvl}_night` : `rear_ev_l${lvl}`;
}

function getEvChargerXs(level: number, w: number): number[] {
  const count = clampLevel(level, 1, 5) + 1; // 2..6 standing DC pillars
  const span = Math.min(316, 120 + (count - 2) * 52);
  const startX = w / 2 - span / 2;
  const xs: number[] = [];
  for (let i = 0; i < count; i++) {
    xs.push(count === 1 ? w / 2 : startX + (span * i) / (count - 1));
  }
  return xs;
}

function drawStandingEvPillar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  level: number
): void {
  const pw = 22;
  const ph = level >= 4 ? 48 : 44;
  const px = cx - pw / 2;
  const py = baseY - ph;

  ctx.save();
  // Cast ground shadow to SE
  ctx.fillStyle = 'rgba(20, 26, 34, 0.28)';
  ctx.beginPath();
  ctx.moveTo(px + 2, baseY);
  ctx.lineTo(px + pw, baseY);
  ctx.lineTo(px + pw + 12, baseY + 7);
  ctx.lineTo(px + 10, baseY + 7);
  ctx.closePath();
  ctx.fill();

  // Pedestal base collar
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.4;
  rrect(ctx, px - 2, baseY - 6, pw + 4, 7, 2);
  ctx.fill();
  ctx.stroke();

  // Right oblique side face (3/4 thickness)
  ctx.fillStyle = '#cbd5e1';
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(px + pw - 2, py + 2);
  ctx.lineTo(px + pw + 5, py + 5);
  ctx.lineTo(px + pw + 5, baseY - 5);
  ctx.lineTo(px + pw - 2, baseY - 5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Curved black charging cable hanging on right side
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(px + pw + 3, py + 15);
  ctx.bezierCurveTo(px + pw + 11, py + 22, px + pw + 11, baseY - 12, px + pw + 3, baseY - 12);
  ctx.stroke();
  // Connector nozzle handle
  ctx.fillStyle = '#059669';
  rrect(ctx, px + pw + 1, py + 12, 5, 8, 1.5);
  ctx.fill();

  // Main upright white ceramic/steel charger body
  const bg = ctx.createLinearGradient(px, py, px + pw, py);
  bg.addColorStop(0, '#ffffff');
  bg.addColorStop(0.65, '#f1f5f9');
  bg.addColorStop(1, '#dbe4ee');
  ctx.fillStyle = bg;
  rrect(ctx, px, py, pw, ph - 5, 4);
  ctx.fill();

  // Emerald green accent header & left trim stripe
  ctx.fillStyle = '#059669';
  rrect(ctx, px + 1, py + 1, pw - 2, 7, 3);
  ctx.fill();
  ctx.fillRect(px + 1, py + 6, 3.5, ph - 12);

  // Dark recessed status screen
  ctx.fillStyle = '#0f172a';
  rrect(ctx, px + 6, py + 11, pw - 9, 13, 2);
  ctx.fill();
  // Clean emerald battery/charge progress bar
  ctx.fillStyle = '#34d399';
  ctx.fillRect(px + 8, py + 14, pw - 13, 3.2);
  ctx.fillStyle = '#a7f3d0';
  ctx.fillRect(px + 8, py + 19, (pw - 13) * 0.65, 2.2);

  // Crisp 2.5D ink outline
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.6;
  rrect(ctx, px, py, pw, ph - 5, 4);
  ctx.stroke();

  // Protective standing safety bollard in front-left
  const bolX = px - 7;
  const bolY = baseY + 2;
  ctx.fillStyle = '#eab308';
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.3;
  rrect(ctx, bolX - 2.6, bolY - 13, 5.2, 13, 2.2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(bolX - 2, bolY - 9, 4, 2.5);
  ctx.restore();
}

function drawRearEvDay(ctx: CanvasRenderingContext2D, w: number, h: number, level: number): void {
  const chargerXs = getEvChargerXs(level, w);

  // Clean slate asphalt charging bays in front (oblique apron)
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.18)';
  rrect(ctx, 12, 54, w - 24, h - 60, 10);
  ctx.fill();

  const aspG = ctx.createLinearGradient(0, 50, 0, h - 8);
  aspG.addColorStop(0, '#475569');
  aspG.addColorStop(0.55, '#3b485b');
  aspG.addColorStop(1, '#2f3a4a');
  ctx.fillStyle = aspG;
  rrect(ctx, 10, 50, w - 20, h - 58, 10);
  ctx.fill();
  drawSpeckle(ctx, 12, 52, w - 24, h - 62, 2200 + level * 11, 130, [
    'rgba(255,255,255,0.06)',
    'rgba(15,23,42,0.18)',
  ]);
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.6;
  rrect(ctx, 10, 50, w - 20, h - 58, 10);
  ctx.stroke();

  // Crisp emerald-painted oblique EV parking bays in front of pillars
  const bayW = Math.min(54, (w - 86) / chargerXs.length);
  for (const cx of chargerXs) {
    const bx = cx - bayW / 2 + 4;
    const bw = bayW - 8;
    ctx.fillStyle = 'rgba(16, 185, 129, 0.14)';
    ctx.fillRect(bx, 86, bw, 40);
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(bx, 86);
    ctx.lineTo(bx, 126);
    ctx.moveTo(bx + bw, 86);
    ctx.lineTo(bx + bw, 126);
    ctx.moveTo(bx, 126);
    ctx.lineTo(bx + bw, 126);
    ctx.stroke();

    // Stylized painted bolt glyph on bay asphalt
    ctx.fillStyle = 'rgba(167, 243, 208, 0.72)';
    ctx.beginPath();
    ctx.moveTo(cx + 2, 96);
    ctx.lineTo(cx - 5, 107);
    ctx.lineTo(cx, 107);
    ctx.lineTo(cx - 2, 117);
    ctx.lineTo(cx + 6, 105);
    ctx.lineTo(cx + 1, 105);
    ctx.closePath();
    ctx.fill();
  }

  // Raised concrete curb island behind bays (with visible front curb drop face)
  const islX = 24;
  const islW = w - 48;
  const islY = 62;
  const islH = 21;
  ctx.fillStyle = '#94a3b8';
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.5;
  rrect(ctx, islX, islY + 6, islW, islH, 5);
  ctx.fill();
  ctx.stroke();

  const topG = ctx.createLinearGradient(islX, islY, islX, islY + islH);
  topG.addColorStop(0, '#f1f5f9');
  topG.addColorStop(1, '#d8e1ea');
  ctx.fillStyle = topG;
  rrect(ctx, islX, islY, islW, islH - 2, 5);
  ctx.fill();
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Brushed steel supports and raised turquoise fascia.
  for (const x of [37, w - 37]) {
    ctx.fillStyle = '#134257';
    ctx.fillRect(x - 6, 24, 12, 56);
    ctx.fillStyle = '#c2e3de';
    ctx.fillRect(x - 4, 24, 6, 54);
    draw25DShrub(ctx, x, 83, 11, true);
  }
  for (const x of chargerXs) {
    drawStandingEvPillar(ctx, x, 76, level);
    ctx.strokeStyle = '#172937';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 9, 48);
    ctx.bezierCurveTo(x + 32, 88, x + 12, 85, x + 12, 59);
    ctx.stroke();
    ctx.fillStyle = '#71ffdd';
    ctx.fillRect(x - 6, 47, 12, 3);
    ctx.fillRect(x - 3, 90, 6, 9);
    ctx.fillRect(x - 6, 94, 12, 3);
  }
  const inset = 32 - level * 4;
  const roof = ctx.createLinearGradient(0, 1, 0, 31);
  roof.addColorStop(0, '#a0ffdb');
  roof.addColorStop(.45, '#25cbbb');
  roof.addColorStop(1, '#006871');
  ctx.fillStyle = roof;
  ctx.beginPath();
  ctx.moveTo(inset + 18, 3);
  ctx.lineTo(w - inset - 18, 3);
  ctx.lineTo(w - inset, 22);
  ctx.lineTo(inset, 22);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#07546a';
  rrect(ctx, inset, 19, w - inset * 2, 11, 4);
  ctx.fill();
  ctx.fillStyle = '#dcfffb';
  ctx.fillRect(inset + 3, 20, w - inset * 2 - 6, 2);
  if (level >= 3) {
    for (let x = 58; x < w - 65; x += 26) {
      ctx.fillStyle = '#145272';
      ctx.fillRect(x, 6, 23, 10);
      ctx.fillStyle = '#6095ac';
      ctx.fillRect(x, 10, 23, 1);
    }
  }
  ctx.fillStyle = '#12364a';
  rrect(ctx, w / 2 - 55, 8, 110, 21, 7);
  ctx.fill();
  ctx.fillStyle = '#c8fff1';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('EV  HIZLI ŞARJ', w / 2, 23);
  ctx.restore();
}

function drawRearEvNight(ctx: CanvasRenderingContext2D, w: number, _h: number, level: number): void {
  const chargerXs = getEvChargerXs(level, w);
  const ph = level >= 4 ? 48 : 44;
  for (const cx of chargerXs) {
    const py = 76 - ph;
    // Soft glowing status screen & header accent on each standing pillar
    ctx.fillStyle = 'rgba(167, 243, 208, 0.85)';
    rrect(ctx, cx - 5, py + 12, 11, 10, 1.5);
    ctx.fill();
    drawRadialLightPool(
      ctx,
      cx,
      py + 18,
      20,
      16,
      'rgba(167, 243, 208, 0.45)',
      'rgba(16, 185, 129, 0.12)'
    );
    // Warm practical ground pool on EV bay
    drawRadialLightPool(
      ctx,
      cx,
      96,
      30,
      18,
      'rgba(254, 243, 199, 0.36)',
      'rgba(245, 158, 11, 0.08)'
    );
  }
  if (level >= 4) {
    // Warm under-canopy downlights
    for (const cx of chargerXs) {
      drawRadialLightPool(
        ctx,
        cx,
        36,
        28,
        16,
        'rgba(254, 243, 199, 0.56)',
        'rgba(251, 191, 36, 0.14)'
      );
    }
  }
}

export function ensureRearEvTexture(
  scene: Phaser.Scene,
  level: number
): { dayKey: string; nightKey: string } {
  const lvl = clampLevel(level, 1, 5);
  const dayKey = getRearEvTextureKey(lvl, false);
  const nightKey = getRearEvTextureKey(lvl, true);

  if (!scene.textures.exists(dayKey)) {
    makeTex(scene, dayKey, REAR_EV_TEX_W, REAR_EV_TEX_H, (ctx, w, h) => drawRearEvDay(ctx, w, h, lvl));
  }
  if (!scene.textures.exists(nightKey)) {
    makeTex(scene, nightKey, REAR_EV_TEX_W, REAR_EV_TEX_H, (ctx, w, h) => drawRearEvNight(ctx, w, h, lvl));
  }

  return { dayKey, nightKey };
}

// ============================================================================
// 3. GÜNEŞ ÇİFTLİĞİ (300 x 120) — 3/4 Oblique Tilted PV Arrays + Inverter Shed
// ============================================================================

function drawTiltedPvRack(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  ctx.save();
  // Real diagonal shadow cast onto gravel/grass beneath tilted panel
  ctx.fillStyle = 'rgba(24, 30, 22, 0.28)';
  ctx.beginPath();
  ctx.moveTo(x + 4, y + h + 5);
  ctx.lineTo(x + w + 2, y + h + 5);
  ctx.lineTo(x + w + 10, y + h + 13);
  ctx.lineTo(x + 12, y + h + 13);
  ctx.closePath();
  ctx.fill();

  // Angled aluminum A-frame support legs underneath
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 2;
  for (const lx of [x + 12, x + w - 12]) {
    ctx.beginPath();
    ctx.moveTo(lx, y + h - 1);
    ctx.lineTo(lx - 2, y + h + 9);
    ctx.moveTo(lx + 4, y + h - 4);
    ctx.lineTo(lx + 7, y + h + 9);
    ctx.stroke();
  }

  // Tilted dark-blue glass photovoltaic panel trapezoid (3/4 oblique view)
  const pvG = ctx.createLinearGradient(x, y, x + w, y + h);
  pvG.addColorStop(0, '#234c7a');
  pvG.addColorStop(0.5, '#17375c');
  pvG.addColorStop(1, '#0e2440');
  ctx.fillStyle = pvG;
  ctx.beginPath();
  ctx.moveTo(x + 6, y);
  ctx.lineTo(x + w + 2, y);
  ctx.lineTo(x + w - 4, y + h);
  ctx.lineTo(x, y + h);
  ctx.closePath();
  ctx.fill();

  // Silicon cell grid lines & crisp sunlit reflection
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.36)';
  ctx.lineWidth = 0.85;
  const cols = 4;
  for (let i = 1; i < cols; i++) {
    const t = i / cols;
    ctx.beginPath();
    ctx.moveTo(x + 6 + (w - 4) * t, y);
    ctx.lineTo(x + (w - 4) * t, y + h);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(x, y + h * 0.5);
  ctx.lineTo(x + w + 2, y + h * 0.5);
  ctx.stroke();

  // Diagonal sky glint
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.beginPath();
  ctx.moveTo(x + 12, y);
  ctx.lineTo(x + 24, y);
  ctx.lineTo(x + 10, y + h);
  ctx.lineTo(x + 2, y + h);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Silver anodized perimeter frame & bottom depth lip
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x + 6, y);
  ctx.lineTo(x + w + 2, y);
  ctx.lineTo(x + w - 4, y + h);
  ctx.lineTo(x, y + h);
  ctx.closePath();
  ctx.stroke();

  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x, y + h + 1.5);
  ctx.lineTo(x + w - 4, y + h + 1.5);
  ctx.stroke();
  ctx.restore();
}

function drawRearSolarDay(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  // Sunlit meadow & gravel perimeter ground
  drawGrassApron(ctx, 6, 12, w - 12, h - 18, 12, 3101, false);

  // Compacted gravel bed under solar racks
  ctx.save();
  const grvG = ctx.createLinearGradient(16, 20, 16, h - 14);
  grvG.addColorStop(0, '#d9d2c5');
  grvG.addColorStop(1, '#c2b9a8');
  ctx.fillStyle = grvG;
  rrect(ctx, 16, 20, w - 32, h - 34, 8);
  ctx.fill();
  drawSpeckle(ctx, 18, 22, w - 36, h - 38, 3102, 110, [
    'rgba(100,90,75,0.2)',
    'rgba(255,255,255,0.28)',
  ]);
  ctx.strokeStyle = '#8b7f6c';
  ctx.lineWidth = 1.2;
  rrect(ctx, 16, 20, w - 32, h - 34, 8);
  ctx.stroke();
  ctx.restore();

  // Tilted photovoltaic tables with slim aluminium frames and diagonal reflections.
  for (const y of [17, 61]) {
    for (const x of [21, 88, 155]) {
      drawTiltedPvRack(ctx, x, y, 61, 32);
      ctx.fillStyle = 'rgba(162,232,255,.24)';
      ctx.beginPath();
      ctx.moveTo(x + 18, y + 3);
      ctx.lineTo(x + 33, y + 3);
      ctx.lineTo(x + 14, y + 29);
      ctx.lineTo(x + 5, y + 29);
      ctx.fill();
    }
  }
  for (const x of [12, 218, 290]) draw25DShrub(ctx, x, 20, 7, true);
  for (let x = 12; x < 288; x += 14) {
    if (x > 222 && x < 260) continue;
    ctx.fillStyle = '#845334';
    ctx.fillRect(x, 99, 4, 12);
    ctx.fillStyle = '#ffe2a3';
    ctx.fillRect(x, 102, 14, 3);
    ctx.fillStyle = x % 4 ? '#fffbc1' : '#ff9355';
    ctx.fillRect(x + 5, 108, 3, 3);
  }

  // Standing 2.5D inverter & battery control shed on right
  const sx = 228;
  const sy = 44;
  const sw = 50;
  const sh = 46;
  drawCastShadow(ctx, sx, sy, sw, sh, 12, 9, 0.26);

  // Cream metal shed wall
  const sg = ctx.createLinearGradient(sx, sy, sx + sw, sy + sh);
  sg.addColorStop(0, '#f8fafc');
  sg.addColorStop(0.7, '#e2e8f0');
  sg.addColorStop(1, '#cbd5e1');
  ctx.fillStyle = sg;
  rrect(ctx, sx, sy, sw, sh, 3);
  ctx.fill();
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Sloped slate metal roof
  drawPitchedSlateRoof(ctx, sx, sy - 16, sw, 18, 5, 8);

  // Steel door & cooling louver vent
  ctx.fillStyle = '#94a3b8';
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.2;
  rrect(ctx, sx + 7, sy + 12, 16, 33, 1.5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#475569';
  rrect(ctx, sx + 28, sy + 14, 15, 16, 1.5);
  ctx.fill();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 0.9;
  for (let ly = sy + 17; ly <= sy + 27; ly += 3.2) {
    ctx.beginPath();
    ctx.moveTo(sx + 30, ly);
    ctx.lineTo(sx + 41, ly);
    ctx.stroke();
  }
  // Small emerald operational LED
  ctx.fillStyle = '#10b981';
  ctx.beginPath();
  ctx.arc(sx + 35, sy + 36, 2.3, 0, Math.PI * 2);
  ctx.fill();

  draw25DShrub(ctx, w - 16, 94, 7, false);
  draw25DShrub(ctx, 18, 98, 7, true);
}

function drawRearSolarNight(ctx: CanvasRenderingContext2D, _w: number, _h: number): void {
  // Warm security porch lamp over inverter shed door
  drawRadialLightPool(ctx, 243, 66, 30, 22, 'rgba(254, 243, 199, 0.72)', 'rgba(251, 191, 36, 0.16)');
  // Soft emerald inverter status indicator
  drawRadialLightPool(ctx, 263, 80, 9, 9, 'rgba(110, 231, 183, 0.8)', 'rgba(16, 185, 129, 0.18)');
  // Subtle warm walkway bollard pools
  for (const [lx, ly] of [
    [22, 98],
    [150, 102],
  ] as const) {
    drawRadialLightPool(ctx, lx, ly, 18, 12, 'rgba(254, 240, 180, 0.36)', 'rgba(245, 158, 11, 0.08)');
  }
}

export function ensureLounge(scene: Phaser.Scene, level: number): string {
  const key = 'personel_ofisi_' + level;
  if (scene.textures.exists(key)) return key;
  makeTex(scene, key, 300, 140, (ctx, w, h) => {
    drawGrassApron(ctx, 3, 40, w - 6, h - 45, 14, 730, false);
    const rect = (x: number, y: number, width: number, height: number, color: string) => {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, width, height);
    };
    rect(24, 97, 252, 25, '#c78e58');
    for (let y = 98; y < 122; y += 5) rect(24, y, 252, 1, '#f7c98f');
    const left = level >= 6 ? 27 : 51;
    const width = w - left * 2;
    drawCastShadow(ctx, left, 49, width, 60, 15, 9, .31);
    rect(left, 38, width, 68, '#74442e');
    for (let y = 40; y < 105; y += 6) rect(left + 2, y, width - 4, 5, '#eaa85f');
    drawPitchedSlateRoof(ctx, left, 12, width, 34, 9, 13);
    for (const x of [left + 13, w - left - 75]) {
      const height = level >= 5 ? 42 : 26;
      rect(x, 55, 62, height + 6, '#fff1cb');
      for (let i = 0; i < 3; i++) {
        rect(x + 3 + i * 19, 58, 17, height, '#23536a');
        rect(x + 4 + i * 19, 60, 14, height / 2, '#78c3d2');
        rect(x + 4 + i * 19, 61, 3, height - 8, '#bae5ec');
      }
    }
    rect(130, 51, 40, 55, '#603420');
    rect(135, 54, 30, 50, '#0e5859');
    rect(139, 58, 22, 28, '#ffd58c');
    rect(158, 90, 4, 4, '#ffc445');
    rect(120, 106, 60, 6, '#ffe4ac');
    rect(115, 112, 70, 5, '#965035');
    if (level >= 2) for (const x of [23, 277]) draw25DShrub(ctx, x, 106, 14, true);
    if (level >= 3) {
      rect(202, 87, 24, 23, '#77462b');
      rect(200, 84, 28, 5, '#fff1cc');
      rect(211, 75, 11, 9, '#fff8ee');
    }
    if (level >= 4) {
      for (let x = left; x < w - left; x += 12) rect(x, 43, 12, 12, x % 8 < 4 ? '#e85c39' : '#fff0c0');
    }
    if (level >= 7) {
      rect(93, 9, 114, 22, '#6c4330');
      for (let x = 98; x < 200; x += 18) rect(x, 12, 14, 14, '#ffe09a');
    }
    if (level >= 8) for (const x of [50, 73, 227, 250]) draw25DShrub(ctx, x, 28, 11, true);
    if (level >= 9) for (const x of [16, 284]) draw25DTree(ctx, x, 91, .57, x, true);
    if (level >= 10) for (let x = 38; x < 270; x += 12) rect(x, 46, 4, 5, '#ffed8c');
    for (const x of [54, 232]) {
      rect(x, 102, 5, 14, '#664330');
      rect(x + 29, 102, 5, 14, '#664330');
      rect(x - 2, 100, 38, 6, '#ffd58f');
    }
    rect(94, 29, 112, 20, '#124948');
    ctx.fillStyle = '#fff4c6';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('MOLA EVİ', 150, 44);
  });
  return key;
}

export function ensureRearSolarTextures(scene: Phaser.Scene): { dayKey: string; nightKey: string } {
  const dayKey = 'rear_solar_farm_day';
  const nightKey = 'rear_solar_farm_night';
  if (!scene.textures.exists(dayKey)) {
    makeTex(scene, dayKey, REAR_SOLAR_TEX_W, REAR_SOLAR_TEX_H, drawRearSolarDay);
  }
  if (!scene.textures.exists(nightKey)) {
    makeTex(scene, nightKey, REAR_SOLAR_TEX_W, REAR_SOLAR_TEX_H, drawRearSolarNight);
  }
  return { dayKey, nightKey };
}

// ============================================================================
// 4. REAR LOCKED PAD & 4 LEVELED REAR FACILITIES (240 x 180, Sv.1 -> Sv.5)
// ============================================================================

export function getRearFacilityTextureKey(
  id: RearFacilityKey,
  level: number,
  night: boolean
): string {
  const lvl = clampLevel(level, 1, 5);
  return night ? `rear_${id}_l${lvl}_night` : `rear_${id}_l${lvl}`;
}

function drawRearLockedPad(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  // Warm Hay Day grassy parcel with wooden corner stakes & subtle rope boundary
  drawGrassApron(ctx, 10, 14, w - 20, h - 24, 16, 4001, false);

  // Soft wildflowers scattered on sunny meadow
  const rand = createRng(4002);
  const petalCols = ['#fef08a', '#fed7aa', '#fbcfe8', '#ffffff'];
  for (let i = 0; i < 18; i++) {
    const fx = 28 + rand() * (w - 56);
    const fy = 30 + rand() * (h - 56);
    ctx.fillStyle = petalCols[i % petalCols.length];
    ctx.beginPath();
    ctx.arc(fx, fy, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  const stakes: [number, number][] = [
    [32, 42],
    [w - 32, 42],
    [w - 32, h - 28],
    [32, h - 28],
  ];

  // Subtle sagging hemp rope between wooden stakes
  ctx.save();
  ctx.strokeStyle = '#c8a165';
  ctx.lineWidth = 2.1;
  for (let i = 0; i < 4; i++) {
    const [x1, y1] = stakes[i];
    const [x2, y2] = stakes[(i + 1) % 4];
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2 + (y1 === y2 ? 5 : 2);
    ctx.beginPath();
    ctx.moveTo(x1, y1 - 12);
    ctx.quadraticCurveTo(mx, my - 10, x2, y2 - 12);
    ctx.stroke();
  }

  // Four standing wooden corner stakes
  for (const [sx, sy] of stakes) {
    ctx.fillStyle = 'rgba(28, 22, 14, 0.25)';
    ctx.beginPath();
    ctx.ellipse(sx + 4, sy + 1, 6, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#9a6539';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.4;
    rrect(ctx, sx - 3.5, sy - 18, 7, 19, 1.5);
    ctx.fill();
    ctx.stroke();
    // Sunlit bevel top
    ctx.fillStyle = '#c8925a';
    ctx.fillRect(sx - 2.2, sy - 17, 4.4, 3);
  }

  // Charming wooden parcel sign in center
  const cx = w / 2;
  const cy = h / 2 + 8;
  ctx.fillStyle = 'rgba(28, 22, 14, 0.24)';
  ctx.beginPath();
  ctx.ellipse(cx + 4, cy + 16, 16, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7c4c27';
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.4;
  ctx.fillRect(cx - 3, cy - 2, 6, 18);
  ctx.strokeRect(cx - 3, cy - 2, 6, 18);

  drawSignPlaque(ctx, cx, cy - 8, 74, 22, '#b97b45', '#955d2f', INK_WARM, 'ARSA', 10, '#fffbeb');
  draw25DShrub(ctx, 48, h - 28, 7, true);
  draw25DShrub(ctx, w - 48, 44, 7.5, false);
  ctx.restore();
}

// --- 4A. FUEL SILO (Yakıt Deposu) — Tall Standing 3/4 White Cylindrical Towers ---

function drawStandingSiloTower(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  radius: number,
  height: number,
  showLadder = true
): void {
  const x = cx - radius;
  const topY = baseY - height;
  const rx = radius;
  const ry = Math.max(7, radius * 0.34);

  ctx.save();
  // Cast ground shadow to SE
  ctx.fillStyle = 'rgba(20, 26, 36, 0.26)';
  ctx.beginPath();
  ctx.ellipse(cx + 12, baseY + 3, rx * 1.12, ry * 0.95, 0.12, 0, Math.PI * 2);
  ctx.fill();

  // Main cylindrical steel body (lit left, cool shaded right)
  const cylG = ctx.createLinearGradient(x, topY, x + radius * 2, topY);
  cylG.addColorStop(0, '#ffffff');
  cylG.addColorStop(0.28, '#f4f7fa');
  cylG.addColorStop(0.68, '#d5dee8');
  cylG.addColorStop(1, '#9fb0c4');
  ctx.fillStyle = cylG;
  ctx.beginPath();
  ctx.moveTo(x, topY);
  ctx.lineTo(x, baseY);
  ctx.ellipse(cx, baseY, rx, ry, 0, Math.PI, 0, true);
  ctx.lineTo(x + rx * 2, topY);
  ctx.closePath();
  ctx.fill();

  // Signature Petrol Ofisi crimson & warm amber horizontal brand bands wrapping cylinder
  const bandY = topY + height * 0.24;
  ctx.fillStyle = '#c81e1e';
  ctx.beginPath();
  ctx.moveTo(x + 1, bandY);
  ctx.lineTo(x + 1, bandY + 11);
  ctx.ellipse(cx, bandY + 11, rx - 1, ry * 0.72, 0, Math.PI, 0, true);
  ctx.lineTo(x + rx * 2 - 1, bandY);
  ctx.ellipse(cx, bandY, rx - 1, ry * 0.72, 0, 0, Math.PI, false);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#eab308';
  ctx.beginPath();
  ctx.moveTo(x + 1, bandY + 12);
  ctx.lineTo(x + 1, bandY + 15.5);
  ctx.ellipse(cx, bandY + 15.5, rx - 1, ry * 0.72, 0, Math.PI, 0, true);
  ctx.lineTo(x + rx * 2 - 1, bandY + 12);
  ctx.ellipse(cx, bandY + 12, rx - 1, ry * 0.72, 0, 0, Math.PI, false);
  ctx.closePath();
  ctx.fill();

  // Subtle welded horizontal ring seams
  ctx.strokeStyle = 'rgba(71, 85, 105, 0.22)';
  ctx.lineWidth = 1;
  for (const frac of [0.58, 0.8]) {
    const sy = topY + height * frac;
    ctx.beginPath();
    ctx.ellipse(cx, sy, rx - 1, ry * 0.72, 0, 0.12, Math.PI - 0.12);
    ctx.stroke();
  }

  // Domed top cap
  const domeG = ctx.createRadialGradient(cx - rx * 0.3, topY - ry * 0.7, 2, cx, topY, rx * 1.15);
  domeG.addColorStop(0, '#ffffff');
  domeG.addColorStop(0.6, '#e2e8f0');
  domeG.addColorStop(1, '#94a3b8');
  ctx.fillStyle = domeG;
  ctx.beginPath();
  ctx.ellipse(cx, topY, rx, ry * 1.18, 0, Math.PI, 0);
  ctx.ellipse(cx, topY, rx, ry * 0.72, 0, 0, Math.PI);
  ctx.closePath();
  ctx.fill();

  // Crisp cylinder + dome outline
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(x, topY);
  ctx.lineTo(x, baseY);
  ctx.ellipse(cx, baseY, rx, ry, 0, Math.PI, 0, true);
  ctx.lineTo(x + rx * 2, topY);
  ctx.ellipse(cx, topY, rx, ry * 1.18, 0, 0, Math.PI, true);
  ctx.stroke();

  // Roof safety handrail ring & central breather vent
  ctx.fillStyle = '#475569';
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.2;
  rrect(ctx, cx - 4, topY - ry * 1.15 - 5, 8, 6, 1.5);
  ctx.fill();
  ctx.stroke();
  // Aviation dome beacon dot
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(cx, topY - ry * 1.15 - 6.5, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Steel spiral/vertical access ladder wrapping front-right
  if (showLadder) {
    const lx = cx + rx * 0.48;
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(lx - 3, topY + 2);
    ctx.lineTo(lx - 3, baseY + 2);
    ctx.moveTo(lx + 3, topY + 2);
    ctx.lineTo(lx + 3, baseY + 2);
    for (let ly = topY + 6; ly < baseY; ly += 6) {
      ctx.moveTo(lx - 3, ly);
      ctx.lineTo(lx + 3, ly);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawFuelSiloDay(ctx: CanvasRenderingContext2D, w: number, h: number, level: number): void {
  // Concrete industrial pad & bund wall
  drawGrassApron(ctx, 8, 86, w - 16, h - 94, 10, 4100 + level, true);

  const cx = w / 2;
  // Rear concrete containment bund wall
  ctx.fillStyle = '#cbd5e1';
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.6;
  rrect(ctx, 18, 98, w - 36, 48, 5);
  ctx.fill();
  ctx.stroke();

  // Standing cylindrical silos scaled & added by level
  const baseY = 128;
  if (level === 1) {
    drawStandingSiloTower(ctx, cx, baseY, 34, 78, true);
  } else if (level <= 3) {
    const hgt = level === 2 ? 82 : 92;
    drawStandingSiloTower(ctx, cx - 42, baseY, 30, hgt, true);
    drawStandingSiloTower(ctx, cx + 42, baseY, 30, hgt, true);
    // Overhead steel catwalk bridge linking twin domes
    const bridgeY = baseY - hgt - 6;
    ctx.fillStyle = '#64748b';
    ctx.strokeStyle = INK_COOL;
    ctx.lineWidth = 1.4;
    ctx.fillRect(cx - 42, bridgeY, 84, 4.5);
    ctx.strokeRect(cx - 42, bridgeY, 84, 4.5);
    // Handrail posts
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(cx - 42, bridgeY - 6);
    ctx.lineTo(cx + 42, bridgeY - 6);
    for (let px = cx - 36; px <= cx + 36; px += 12) {
      ctx.moveTo(px, bridgeY - 6);
      ctx.lineTo(px, bridgeY);
    }
    ctx.stroke();
  } else {
    // Sv.4-5: 3 majestic tall white storage silos linked by elevated steel catwalk!
    const hgt = level === 5 ? 98 : 90;
    drawStandingSiloTower(ctx, cx - 64, baseY - 2, 26, hgt - 6, false);
    drawStandingSiloTower(ctx, cx + 64, baseY - 2, 26, hgt - 6, true);
    drawStandingSiloTower(ctx, cx, baseY + 4, 30, hgt + 4, true);

    const bridgeY = baseY - hgt + 4;
    ctx.fillStyle = '#64748b';
    ctx.strokeStyle = INK_COOL;
    ctx.lineWidth = 1.4;
    ctx.fillRect(cx - 64, bridgeY, 128, 4.5);
    ctx.strokeRect(cx - 64, bridgeY, 128, 4.5);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(cx - 64, bridgeY - 6);
    ctx.lineTo(cx + 64, bridgeY - 6);
    for (let px = cx - 56; px <= cx + 56; px += 14) {
      ctx.moveTo(px, bridgeY - 6);
      ctx.lineTo(px, bridgeY);
    }
    ctx.stroke();
  }

  // Front 2.5D concrete bund wall face (in front of silo bases)
  const bundY = 136;
  const bundG = ctx.createLinearGradient(0, bundY, 0, bundY + 20);
  bundG.addColorStop(0, '#e2e8f0');
  bundG.addColorStop(1, '#94a3b8');
  ctx.fillStyle = bundG;
  rrect(ctx, 18, bundY, w - 36, 19, 3);
  ctx.fill();
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Safety yellow/black stripe along bund corner + red/amber pipeline manifold
  ctx.fillStyle = '#eab308';
  ctx.fillRect(22, bundY + 12, 34, 4);
  ctx.fillStyle = '#c81e1e';
  ctx.fillRect(w - 58, bundY + 5, 34, 4.5);
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1;
  ctx.strokeRect(w - 58, bundY + 5, 34, 4.5);

  drawSignPlaque(ctx, cx, bundY + 9.5, 68, 15, '#1e293b', '#0f172a', '#eab308', 'YAKIT DEPO', 7.5);
}

function drawFuelSiloNight(ctx: CanvasRenderingContext2D, w: number, _h: number, level: number): void {
  const cx = w / 2;
  const domes: [number, number][] =
    level === 1
      ? [[cx, 32]]
      : level <= 3
        ? [
            [cx - 42, level === 2 ? 32 : 22],
            [cx + 42, level === 2 ? 32 : 22],
          ]
        : [
            [cx - 64, level === 5 ? 24 : 30],
            [cx, level === 5 ? 16 : 22],
            [cx + 64, level === 5 ? 24 : 30],
          ];
  for (const [dx, dy] of domes) {
    // Red/amber aviation obstruction glow at dome crown
    drawRadialLightPool(ctx, dx, dy, 14, 14, 'rgba(252, 165, 165, 0.78)', 'rgba(239, 68, 68, 0.2)');
  }
  // Warm practical industrial floodlight washing front bund wall & manifold
  drawRadialLightPool(ctx, cx, 134, 78, 30, 'rgba(254, 240, 180, 0.56)', 'rgba(245, 158, 11, 0.14)');
}

// --- 4B. DRIVER REST (Şoför Dinlenme) — Turkish Timber-and-Brick Highway Lodge ---

function drawDriverRestDay(ctx: CanvasRenderingContext2D, w: number, h: number, level: number): void {
  drawGrassApron(ctx, 8, 92, w - 16, h - 100, 14, 4200 + level, false);

  const cx = w / 2;
  const baseY = 148;
  const bw = level >= 4 ? 174 : level >= 2 ? 156 : 132;
  const bh = level >= 4 ? 86 : level >= 2 ? 64 : 52;
  const bx = cx - bw / 2;
  const by = baseY - bh;

  // Front stone porch apron
  ctx.fillStyle = '#d7cab6';
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.4;
  rrect(ctx, bx - 8, baseY - 6, bw + 16, 20, 5);
  ctx.fill();
  ctx.stroke();

  drawCastShadow(ctx, bx, by, bw, bh, 16, 11, 0.26);

  // Stone hearth chimney with gentle rising white steam puffs
  const chimX = bx + bw - 26;
  const chimTop = by - 44;
  ctx.fillStyle = '#9c785c';
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.4;
  rrect(ctx, chimX, chimTop, 14, 28, 2);
  ctx.fill();
  ctx.stroke();
  // Soft cozy smoke curl puffs
  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.beginPath();
  ctx.arc(chimX + 8, chimTop - 5, 4.5, 0, Math.PI * 2);
  ctx.arc(chimX + 13, chimTop - 12, 6, 0, Math.PI * 2);
  ctx.arc(chimX + 18, chimTop - 18, 4.5, 0, Math.PI * 2);
  ctx.fill();

  // Warm brick & cream timber-framed Anatolian highway lodge walls
  const wallG = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
  wallG.addColorStop(0, '#f5e4cd');
  wallG.addColorStop(0.6, '#dfb68e');
  wallG.addColorStop(1, '#c59268');
  ctx.fillStyle = wallG;
  rrect(ctx, bx, by, bw, bh, 4);
  ctx.fill();

  // Warm brick lower wainscoting
  ctx.fillStyle = '#b45c3c';
  ctx.fillRect(bx + 1, baseY - 26, bw - 2, 25);
  // Half-timber cedar beams
  ctx.strokeStyle = '#6b3e1d';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(bx + 2, baseY - 26);
  ctx.lineTo(bx + bw - 2, baseY - 26);
  for (const tx of [bx + 22, bx + bw - 22]) {
    ctx.moveTo(tx, by + 2);
    ctx.lineTo(tx, baseY - 2);
  }
  ctx.stroke();

  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.8;
  rrect(ctx, bx, by, bw, bh, 4);
  ctx.stroke();

  // Pitched terracotta tile roof
  drawPitchedTerracottaRoof(ctx, bx, by - 34, bw, 38, 10, 18);

  // Upper wooden balcony & dormer windows for Sv.4-5
  if (level >= 4) {
    draw25DWindow(ctx, bx + 26, by + 10, 28, 22, { balcony: true, flowerbox: true });
    draw25DWindow(ctx, cx - 16, by + 10, 32, 22, { arched: true, balcony: true });
    draw25DWindow(ctx, bx + bw - 54, by + 10, 28, 22, { balcony: true, flowerbox: true });
  }

  // Welcoming front veranda roof & timber columns (Sv.2+)
  const porchY = baseY - 40;
  if (level >= 2) {
    drawAwning(ctx, bx - 6, porchY - 8, bw + 12, 12, '#a84726', '#7c2d12');
    ctx.fillStyle = '#7c4c27';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.2;
    for (const px of [bx - 2, bx + 38, bx + bw - 42, bx + bw - 2]) {
      ctx.fillRect(px, porchY + 3, 4.5, 38);
      ctx.strokeRect(px, porchY + 3, 4.5, 38);
    }
  }

  // Arched wooden lodge doorway & glowing warm dining windows
  const doorX = cx - 13;
  const doorY = baseY - 34;
  ctx.fillStyle = '#783c1a';
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, doorY + 12, 13, Math.PI, 0);
  ctx.lineTo(doorX + 26, baseY);
  ctx.lineTo(doorX, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  draw25DWindow(ctx, bx + 12, baseY - 32, 28, 20, { flowerbox: true });
  draw25DWindow(ctx, bx + bw - 40, baseY - 32, 28, 20, { flowerbox: true });

  // Outdoor wooden tea bench & cozy tree
  ctx.fillStyle = '#a1622e';
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.2;
  rrect(ctx, bx + 6, baseY + 4, 28, 7, 2);
  ctx.fill();
  ctx.stroke();

  draw25DTree(ctx, 22, 152, 0.78, 4211, true);
  draw25DShrub(ctx, w - 22, 154, 8.5, true);

  const label = level === 1 ? 'ÇAY OCAĞI' : 'ŞOFÖR DİNLENME';
  drawSignPlaque(
    ctx,
    cx,
    level >= 4 ? by + 39 : by + 8,
    level === 1 ? 68 : 98,
    15,
    '#7c2d12',
    '#4c1a09',
    '#eab308',
    label,
    7.5
  );
}

function drawDriverRestNight(ctx: CanvasRenderingContext2D, w: number, _h: number, level: number): void {
  const cx = w / 2;
  const baseY = 148;
  const bw = level >= 4 ? 174 : level >= 2 ? 156 : 132;
  const bh = level >= 4 ? 86 : level >= 2 ? 64 : 52;
  const bx = cx - bw / 2;
  const by = baseY - bh;

  // Warm amber dining windows
  drawWarmWindowGlow(ctx, bx + 14, baseY - 30, 24, 16, 0.92);
  drawWarmWindowGlow(ctx, bx + bw - 38, baseY - 30, 24, 16, 0.92);
  if (level >= 4) {
    drawWarmWindowGlow(ctx, bx + 28, by + 12, 24, 18, 0.85);
    drawWarmWindowGlow(ctx, cx - 14, by + 12, 28, 18, 0.88);
    drawWarmWindowGlow(ctx, bx + bw - 52, by + 12, 24, 18, 0.85);
  }
  // Welcoming porch veranda lantern pools
  drawRadialLightPool(ctx, cx, baseY - 4, 54, 24, 'rgba(254, 240, 180, 0.7)', 'rgba(245, 158, 11, 0.2)');
}

// --- 4C. DETAIL GARAGE (VIP Detay Garajı) — Architectural Glass-Bay Studio ---

function drawDetailGarageDay(ctx: CanvasRenderingContext2D, w: number, h: number, level: number): void {
  drawGrassApron(ctx, 8, 92, w - 16, h - 100, 12, 4300 + level, true);

  const cx = w / 2;
  const baseY = 146;
  const bw = level >= 4 ? 190 : level >= 2 ? 168 : 140;
  const bh = level >= 4 ? 76 : 64;
  const bx = cx - bw / 2;
  const by = baseY - bh;

  // Dark tire guide stripes on forecourt apron
  ctx.strokeStyle = 'rgba(51, 65, 85, 0.45)';
  ctx.lineWidth = 2;
  const bays = level === 1 ? 1 : level <= 3 ? 2 : 3;
  const baySpan = (bw - 24) / bays;
  for (let i = 0; i < bays; i++) {
    const bcx = bx + 12 + baySpan * (i + 0.5);
    ctx.beginPath();
    ctx.moveTo(bcx - 10, baseY + 3);
    ctx.lineTo(bcx - 10, baseY + 20);
    ctx.moveTo(bcx + 10, baseY + 3);
    ctx.lineTo(bcx + 10, baseY + 20);
    ctx.stroke();
  }

  drawCastShadow(ctx, bx, by, bw, bh, 18, 11, 0.28);

  // Sleek crisp off-white & charcoal studio facade
  const wg = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
  wg.addColorStop(0, '#f8fafc');
  wg.addColorStop(0.6, '#e2e8f0');
  wg.addColorStop(1, '#cbd5e1');
  ctx.fillStyle = wg;
  rrect(ctx, bx, by, bw, bh, 4);
  ctx.fill();

  // Dark charcoal architectural top fascia band
  ctx.fillStyle = '#1e293b';
  rrect(ctx, bx, by, bw, 18, 3);
  ctx.fill();
  // Warm gold accent pinstripe
  ctx.fillStyle = '#eab308';
  ctx.fillRect(bx + 2, by + 16, bw - 4, 2.5);

  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.8;
  rrect(ctx, bx, by, bw, bh, 4);
  ctx.stroke();

  // Pitched standing-seam slate roof with bright glass skylights
  drawPitchedSlateRoof(ctx, bx, by - 30, bw, 32, 9, 16);
  const skyCount = level >= 4 ? 3 : 2;
  const skyW = (bw - 44) / skyCount;
  for (let i = 0; i < skyCount; i++) {
    draw25DWindow(ctx, bx + 20 + i * (skyW + 4), by - 22, skyW - 4, 15, {
      frameColor: '#cbd5e1',
      mullions: 2,
    });
  }

  // Tall open glass-framed detailing garage bays showing warm studio interior
  const doorH = level >= 4 ? 46 : 40;
  const doorY = baseY - doorH;
  for (let i = 0; i < bays; i++) {
    const dx = bx + 12 + i * baySpan + 4;
    const dw = baySpan - 8;

    // Warm sunlit polished studio interior behind open bay
    const intG = ctx.createLinearGradient(dx, doorY, dx, baseY);
    intG.addColorStop(0, '#273449');
    intG.addColorStop(0.65, '#3b4d66');
    intG.addColorStop(1, '#64748b');
    ctx.fillStyle = intG;
    rrect(ctx, dx, doorY, dw, doorH, 2);
    ctx.fill();

    // Overhead studio showcase spotlight bar
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(dx + 5, doorY + 4, dw - 10, 3);

    // Partially raised glass-paneled sectional garage door at top
    ctx.fillStyle = 'rgba(147, 197, 253, 0.34)';
    ctx.fillRect(dx + 2, doorY + 1, dw - 4, 11);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(dx + 2, doorY + 1, dw - 4, 11);

    // Bay door frame
    ctx.strokeStyle = INK_COOL;
    ctx.lineWidth = 1.6;
    rrect(ctx, dx, doorY, dw, doorH, 2);
    ctx.stroke();
  }

  drawSignPlaque(ctx, cx, by + 9, 86, 14, '#0f172a', '#1e293b', '#eab308', 'VIP DETAY', 8);
  draw25DShrub(ctx, bx - 9, baseY + 2, 7.5, false);
  draw25DShrub(ctx, bx + bw + 9, baseY + 2, 7.5, true);
}

function drawDetailGarageNight(ctx: CanvasRenderingContext2D, w: number, _h: number, level: number): void {
  const cx = w / 2;
  const baseY = 146;
  const bw = level >= 4 ? 190 : level >= 2 ? 168 : 140;
  const bh = level >= 4 ? 76 : 64;
  const bx = cx - bw / 2;
  const by = baseY - bh;
  const bays = level === 1 ? 1 : level <= 3 ? 2 : 3;
  const baySpan = (bw - 24) / bays;
  const doorH = level >= 4 ? 46 : 40;
  const doorY = baseY - doorH;

  for (let i = 0; i < bays; i++) {
    const dx = bx + 12 + i * baySpan + 4;
    const dw = baySpan - 8;
    // Showcase warm golden studio light pouring out of each open bay!
    drawWarmWindowGlow(ctx, dx + 2, doorY + 2, dw - 4, doorH - 3, 0.88);
    drawRadialLightPool(
      ctx,
      dx + dw / 2,
      baseY + 8,
      dw * 0.9,
      20,
      'rgba(254, 243, 199, 0.58)',
      'rgba(245, 158, 11, 0.14)'
    );
  }
  // Glowing roof skylights
  drawRadialLightPool(ctx, cx, by - 14, bw * 0.42, 14, 'rgba(253, 224, 138, 0.48)', 'rgba(245, 158, 11, 0.1)');
}

// --- 4D. GREEN PARK (Yeşil Park) — Hay Day 2.5D Standing Trees, Fountain & Benches ---

function draw25DParkBench(ctx: CanvasRenderingContext2D, x: number, y: number, w = 28): void {
  ctx.save();
  ctx.fillStyle = 'rgba(24, 20, 14, 0.24)';
  ctx.beginPath();
  ctx.ellipse(x + w / 2 + 2, y + 6, w * 0.55, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cast-iron legs
  ctx.fillStyle = '#334155';
  ctx.fillRect(x + 3, y - 3, 2.5, 9);
  ctx.fillRect(x + w - 5.5, y - 3, 2.5, 9);

  // Backrest cedar plank
  ctx.fillStyle = '#c4894d';
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.2;
  rrect(ctx, x, y - 8, w, 5, 1.5);
  ctx.fill();
  ctx.stroke();

  // Seat cedar plank
  ctx.fillStyle = '#a86b35';
  rrect(ctx, x - 1, y - 2, w + 2, 4.5, 1.5);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function draw25DFountain(ctx: CanvasRenderingContext2D, cx: number, cy: number, grand: boolean): void {
  const rx = grand ? 32 : 24;
  const ry = grand ? 14 : 11;
  ctx.save();
  // Cast shadow
  ctx.fillStyle = 'rgba(24, 20, 14, 0.24)';
  ctx.beginPath();
  ctx.ellipse(cx + 5, cy + 7, rx + 2, ry + 1, 0, 0, Math.PI * 2);
  ctx.fill();

  // Outer carved limestone basin side wall (2.5D depth)
  const wallG = ctx.createLinearGradient(cx - rx, cy, cx + rx, cy);
  wallG.addColorStop(0, '#f3ece0');
  wallG.addColorStop(0.65, '#d8cdbc');
  wallG.addColorStop(1, '#b6a893');
  ctx.fillStyle = wallG;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 7, rx, ry, 0, 0, Math.PI);
  ctx.lineTo(cx - rx, cy);
  ctx.ellipse(cx, cy, rx, ry, 0, Math.PI, 0, true);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Top rim
  ctx.fillStyle = '#ece3d4';
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Shimmering turquoise-blue water pool
  const waterG = ctx.createRadialGradient(cx - 4, cy - 2, 2, cx, cy, rx - 4);
  waterG.addColorStop(0, '#7dd3fc');
  waterG.addColorStop(0.6, '#38bdf8');
  waterG.addColorStop(1, '#0284c7');
  ctx.fillStyle = waterG;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx - 5, ry - 3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Water ripple highlight
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx - 11, ry - 6, 0, 0.3, Math.PI * 0.9);
  ctx.stroke();

  // Center stone pedestal & tiered bowl
  ctx.fillStyle = '#e5dccb';
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.3;
  ctx.fillRect(cx - 4, cy - (grand ? 22 : 14), 8, grand ? 22 : 14);
  ctx.strokeRect(cx - 4, cy - (grand ? 22 : 14), 8, grand ? 22 : 14);

  // Upper bowl
  const bowlY = cy - (grand ? 16 : 11);
  ctx.fillStyle = '#efe7d8';
  ctx.beginPath();
  ctx.ellipse(cx, bowlY, grand ? 14 : 10, grand ? 5.5 : 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cascading water arcs
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.88)';
  ctx.lineWidth = 1.6;
  const spoutY = grand ? cy - 25 : cy - 16;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx, spoutY);
    ctx.quadraticCurveTo(cx + dir * 10, spoutY - 6, cx + dir * (grand ? 16 : 12), cy - 1);
    ctx.stroke();
  }
  ctx.restore();
}

function drawGreenParkDay(ctx: CanvasRenderingContext2D, w: number, h: number, level: number): void {
  drawGrassApron(ctx, 8, 16, w - 16, h - 24, 16, 4400 + level, false);

  const cx = w / 2;
  const cy = h / 2 + 16;

  // Warm winding cobblestone garden plaza & pathways
  ctx.save();
  ctx.fillStyle = '#dfd3be';
  ctx.strokeStyle = '#8b7b66';
  ctx.lineWidth = 1.4;
  // Cross cobblestone paths
  rrect(ctx, 20, cy - 8, w - 40, 16, 6);
  ctx.fill();
  ctx.stroke();
  rrect(ctx, cx - 10, 44, 20, h - 58, 6);
  ctx.fill();
  ctx.stroke();
  // Central cobblestone circle
  ctx.beginPath();
  ctx.ellipse(cx, cy, 44, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Optional wooden garden pergola arch at back for Sv.4-5
  if (level >= 4) {
    ctx.save();
    ctx.fillStyle = '#8c552b';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.4;
    ctx.fillRect(cx - 32, 34, 6, 36);
    ctx.strokeRect(cx - 32, 34, 6, 36);
    ctx.fillRect(cx + 26, 34, 6, 36);
    ctx.strokeRect(cx + 26, 34, 6, 36);
    // Pergola cross rafters
    ctx.fillStyle = '#b4743e';
    rrect(ctx, cx - 38, 28, 76, 9, 2);
    ctx.fill();
    ctx.stroke();
    // Climbing greenery on pergola top
    draw25DShrub(ctx, cx - 22, 31, 6.5, true);
    draw25DShrub(ctx, cx + 22, 31, 6.5, true);
    ctx.restore();
  }

  // Back standing Hay Day leafy trees
  draw25DTree(ctx, 44, 72, 0.92, 4411, false);
  draw25DTree(ctx, w - 44, 74, 0.95, 4412, true);
  if (level >= 3) {
    draw25DTree(ctx, 84, 58, 0.78, 4413, true);
    draw25DTree(ctx, w - 84, 58, 0.78, 4414, false);
  }

  // Centerpiece: blooming flower garden (Sv.1) -> tiered limestone fountain (Sv.2-5)
  if (level === 1) {
    draw25DShrub(ctx, cx - 10, cy + 2, 11, true);
    draw25DShrub(ctx, cx + 10, cy + 2, 11, true);
    draw25DShrub(ctx, cx, cy - 6, 10, true);
  } else {
    draw25DFountain(ctx, cx, cy + 2, level >= 4);
  }

  // Charming 2.5D wooden benches
  draw25DParkBench(ctx, 26, cy + 24, 28);
  draw25DParkBench(ctx, w - 54, cy + 24, 28);

  // Foreground trees & colorful flowerbeds
  draw25DTree(ctx, 32, 150, 0.85, 4421, true);
  draw25DTree(ctx, w - 32, 150, 0.85, 4422, false);
  draw25DShrub(ctx, 64, 156, 8, true);
  draw25DShrub(ctx, w - 64, 156, 8, true);

  // Classical cast-iron garden lampposts
  drawLamppost(ctx, 66, cy - 8, 24);
  drawLamppost(ctx, w - 66, cy - 8, 24);
  if (level >= 3) {
    drawLamppost(ctx, cx - 44, 146, 22);
    drawLamppost(ctx, cx + 44, 146, 22);
  }
}

function drawGreenParkNight(ctx: CanvasRenderingContext2D, w: number, h: number, level: number): void {
  const cx = w / 2;
  const cy = h / 2 + 16;

  // Warm glowing garden lampposts
  for (const [lx, ly] of [
    [66, cy - 34],
    [w - 66, cy - 34],
  ] as const) {
    drawRadialLightPool(ctx, lx, ly, 26, 24, 'rgba(254, 243, 199, 0.86)', 'rgba(251, 191, 36, 0.22)');
  }
  if (level >= 3) {
    for (const [lx, ly] of [
      [cx - 44, 122],
      [cx + 44, 122],
    ] as const) {
      drawRadialLightPool(ctx, lx, ly, 24, 22, 'rgba(254, 243, 199, 0.82)', 'rgba(251, 191, 36, 0.2)');
    }
  }
  // Soft warm underwater shimmer on fountain basin
  if (level >= 2) {
    drawRadialLightPool(ctx, cx, cy, 36, 18, 'rgba(224, 242, 254, 0.42)', 'rgba(253, 224, 138, 0.16)');
  }
}

const REAR_FACILITY_DRAWERS: Record<
  RearFacilityKey,
  {
    day: (ctx: CanvasRenderingContext2D, w: number, h: number, level: number) => void;
    night: (ctx: CanvasRenderingContext2D, w: number, h: number, level: number) => void;
  }
> = {
  fuelSilo: { day: drawFuelSiloDay, night: drawFuelSiloNight },
  driverRest: { day: drawDriverRestDay, night: drawDriverRestNight },
  detailGarage: { day: drawDetailGarageDay, night: drawDetailGarageNight },
  greenPark: { day: drawGreenParkDay, night: drawGreenParkNight },
};

export function ensureRearFacilityTexture(
  scene: Phaser.Scene,
  id: RearFacilityKey,
  level: number
): { dayKey: string; nightKey: string } {
  const lvl = clampLevel(level, 1, 5);
  const dayKey = getRearFacilityTextureKey(id, lvl, false);
  const nightKey = getRearFacilityTextureKey(id, lvl, true);
  const drawer = REAR_FACILITY_DRAWERS[id];

  if (!scene.textures.exists(dayKey)) {
    makeTex(scene, dayKey, REAR_FAC_TEX_W, REAR_FAC_TEX_H, (ctx, w, h) => drawer.day(ctx, w, h, lvl));
  }
  if (!scene.textures.exists(nightKey)) {
    makeTex(scene, nightKey, REAR_FAC_TEX_W, REAR_FAC_TEX_H, (ctx, w, h) => drawer.night(ctx, w, h, lvl));
  }

  return { dayKey, nightKey };
}

export function generateRearAndOfficeBaseTextures(scene: Phaser.Scene): void {
  makeTex(scene, 'rear_locked_pad', REAR_FAC_TEX_W, REAR_FAC_TEX_H, drawRearLockedPad);
  ensureOfficeTexture(scene, 1);
  ensureRearSolarTextures(scene);
  ensureRearEvTexture(scene, 1);
}
