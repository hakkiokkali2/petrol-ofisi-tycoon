import Phaser from 'phaser';
import { createHiDpiCanvasTexture } from './hiDpiTexture';

/**
 * Petrol Ofisi Tycoon v19.0 — Hay Day / Cozy Tycoon 2.5D Front-Facing Oblique
 * Hospitality Plaza (Motel, 24h Drive-Thru Diner, Raised Octagonal Helipad),
 * 2.5D 3/4 Side-Profile VIP Helicopter & 8 Scene Vehicles, plus the preserved
 * Illustrated 16-Vehicle Showroom Gallery Renderer.
 *
 * Perspective: ~40 deg front-facing oblique architectural diorama with crisp
 * 1.4-1.9px storybook outlines (#2b241d / #1e293b), warm wood/travertine/brick/
 * terracotta materials, sunlit bottom-right cast shadows, and warm golden
 * interior night glow (ADD blend). ZERO emojis, ZERO neon!
 */

export const MOTEL_TEX_W = 280;
export const MOTEL_TEX_H = 200;

export const DINER_TEX_W = 280;
export const DINER_TEX_H = 200;

export const HELIPAD_TEX_W = 220;
export const HELIPAD_TEX_H = 180;

export const HELI_BODY_W = 156;
export const HELI_BODY_H = 104;
export const HELI_ROTOR_SIZE = 144;

export const SUPPLY_RAMP_W = 180;
export const SUPPLY_RAMP_H = 104;

export const STAFF_LOUNGE_W = 156;
export const STAFF_LOUNGE_H = 104;

export const V19_VEHICLE_W = 128;
export const V19_VEHICLE_H = 68;

export type HospitalityFacilityKey = 'motel' | 'diner' | 'helipad';

export type GalleryVehicleId =
  | 'sedan'
  | 'taxi'
  | 'suv'
  | 'camper'
  | 'beetle'
  | 'supercar'
  | 'rally'
  | 'limousine'
  | 'van'
  | 'tir'
  | 'ev_sedan'
  | 'ev_suv'
  | 'supply_truck'
  | 'motorcycle'
  | 'classic_club'
  | 'helicopter';

const INK_WARM = '#2b241d';
const INK_COOL = '#1e293b';

// ============================================================================
// 1. SHARED 2.5D HAY DAY DIORAMA PRIMITIVES
// ============================================================================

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
    const sz = 1 + rand() * 1.8;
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
  dropY = 11,
  alpha = 0.25
): void {
  ctx.save();
  ctx.fillStyle = `rgba(30, 22, 14, ${alpha})`;
  ctx.beginPath();
  ctx.moveTo(x + 4, y + h);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x + w + skewX, y + h + dropY);
  ctx.lineTo(x + skewX + 2, y + h + dropY);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawGroundPad(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  seed: number,
  mode: 'grass' | 'stone' | 'asphalt'
): void {
  ctx.save();
  ctx.fillStyle = 'rgba(28, 22, 14, 0.16)';
  rrect(ctx, x + 3, y + 4, w, h, r);
  ctx.fill();

  const g = ctx.createLinearGradient(x, y, x, y + h);
  if (mode === 'grass') {
    g.addColorStop(0, '#8cc85a');
    g.addColorStop(0.55, '#72b044');
    g.addColorStop(1, '#589333');
  } else if (mode === 'stone') {
    g.addColorStop(0, '#ebe2d3');
    g.addColorStop(0.55, '#dad0be');
    g.addColorStop(1, '#c5b8a3');
  } else {
    g.addColorStop(0, '#475569');
    g.addColorStop(0.55, '#3b485b');
    g.addColorStop(1, '#2f3a4a');
  }
  ctx.fillStyle = g;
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
    Math.floor((w * h) / 220),
    mode === 'grass'
      ? ['rgba(217,249,157,0.26)', 'rgba(42,84,26,0.16)', 'rgba(134,200,76,0.22)']
      : mode === 'stone'
        ? ['rgba(255,255,255,0.26)', 'rgba(110,96,78,0.14)', 'rgba(180,165,142,0.18)']
        : ['rgba(255,255,255,0.06)', 'rgba(15,23,42,0.2)']
  );
  if (mode === 'stone') {
    ctx.strokeStyle = 'rgba(100, 88, 72, 0.18)';
    ctx.lineWidth = 1;
    for (let sy = y + 16; sy < y + h - 6; sy += 16) {
      ctx.beginPath();
      ctx.moveTo(x + 4, sy);
      ctx.lineTo(x + w - 4, sy);
      ctx.stroke();
    }
    for (let sx = x + 28; sx < x + w - 12; sx += 28) {
      ctx.beginPath();
      ctx.moveTo(sx, y + 4);
      ctx.lineTo(sx, y + h - 4);
      ctx.stroke();
    }
  }
  ctx.restore();

  ctx.strokeStyle = mode === 'grass' ? '#436e28' : mode === 'stone' ? '#7a6c5a' : '#64748b';
  ctx.lineWidth = 1.6;
  rrect(ctx, x, y, w, h, r);
  ctx.stroke();
  ctx.restore();
}

function draw25DTree(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  scale = 1,
  seed = 1901,
  warm = false
): void {
  const rand = createRng(seed);
  const s = scale;
  ctx.save();
  ctx.fillStyle = 'rgba(28, 22, 14, 0.24)';
  ctx.beginPath();
  ctx.ellipse(bx + 6 * s, by + 2 * s, 13 * s, 5 * s, 0.12, 0, Math.PI * 2);
  ctx.fill();

  const tw = 5 * s;
  const th = 14 * s;
  ctx.fillStyle = '#6f4524';
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(bx - tw * 0.6, by + 1 * s);
  ctx.lineTo(bx - tw * 0.36, by - th);
  ctx.lineTo(bx + tw * 0.36, by - th);
  ctx.lineTo(bx + tw * 0.6, by + 1 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const cy = by - th - 7 * s;
  const puffs: [number, number, number, string][] = warm
    ? [
        [5.5 * s, 2.5 * s, 9.5 * s, '#3b6b2b'],
        [-6 * s, 2.5 * s, 9.2 * s, '#4d8633'],
        [0, 4 * s, 10 * s, '#41762d'],
        [4.5 * s, -4 * s, 8.8 * s, '#5f9e3c'],
        [-4.5 * s, -4.5 * s, 9 * s, '#76b648'],
        [0, -8 * s, 8.4 * s, '#8dc95a'],
      ]
    : [
        [5.5 * s, 2.5 * s, 9.5 * s, '#2e5d2c'],
        [-6 * s, 2.5 * s, 9.2 * s, '#3d7736'],
        [0, 4 * s, 10 * s, '#346830'],
        [4.5 * s, -4 * s, 8.8 * s, '#4c8d3f'],
        [-4.5 * s, -4.5 * s, 9 * s, '#63a64b'],
        [0, -8 * s, 8.4 * s, '#7dc05c'],
      ];

  ctx.fillStyle = INK_WARM;
  for (const [ox, oy, rad] of puffs) {
    ctx.beginPath();
    ctx.arc(bx + ox, cy + oy, rad + 1.3, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const [ox, oy, rad, col] of puffs) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(bx + ox, cy + oy, rad, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(236, 252, 203, 0.56)';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(bx - (2 + rand() * 7) * s, cy - (2 + rand() * 8) * s, (1.4 + rand() * 0.9) * s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function draw25DShrub(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  r = 8,
  blossoms = false
): void {
  ctx.save();
  ctx.fillStyle = 'rgba(28, 22, 14, 0.22)';
  ctx.beginPath();
  ctx.ellipse(bx + 2.5, by + 2, r * 1.05, r * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();

  const blobs: [number, number, number, string][] = [
    [r * 0.4, 0, r * 0.65, '#356a2c'],
    [-r * 0.42, 0.4, r * 0.64, '#488635'],
    [0, -r * 0.26, r * 0.74, '#62a445'],
    [-r * 0.2, -r * 0.44, r * 0.44, '#84c258'],
  ];
  ctx.fillStyle = INK_WARM;
  for (const [ox, oy, br] of blobs) {
    ctx.beginPath();
    ctx.arc(bx + ox, by - r * 0.34 + oy, br + 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const [ox, oy, br, col] of blobs) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(bx + ox, by - r * 0.34 + oy, br, 0, Math.PI * 2);
    ctx.fill();
  }
  if (blossoms) {
    const cols = ['#fef08a', '#fda4af', '#fed7aa'];
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = cols[i % cols.length];
      ctx.beginPath();
      ctx.arc(bx - r * 0.45 + i * r * 0.3, by - r * 0.5 + (i % 2) * 2.5, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawFlowerbox(ctx: CanvasRenderingContext2D, x: number, y: number, w: number): void {
  ctx.save();
  ctx.fillStyle = '#a64d2b';
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.1;
  rrect(ctx, x, y, w, 5, 1.3);
  ctx.fill();
  ctx.stroke();

  const count = Math.max(3, Math.floor(w / 5));
  for (let i = 0; i < count; i++) {
    const fx = x + 2.2 + (i / (count - 1)) * (w - 4.4);
    ctx.fillStyle = i % 2 === 0 ? '#4d8b35' : '#6cb048';
    ctx.beginPath();
    ctx.arc(fx, y - 0.8, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i % 3 === 0 ? '#f87171' : i % 3 === 1 ? '#fde047' : '#fb923c';
    ctx.beginPath();
    ctx.arc(fx, y - 1.8, 1.3, 0, Math.PI * 2);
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
    flowerbox?: boolean;
    balcony?: boolean;
    frameColor?: string;
    mullions?: number;
  }
): void {
  const arched = opts?.arched ?? false;
  const frameCol = opts?.frameColor ?? '#f6efe4';
  const mullions = opts?.mullions ?? 2;

  ctx.save();
  ctx.fillStyle = frameCol;
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.25;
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
    rrect(ctx, x, y, w, h, 1.8);
    ctx.fill();
    ctx.stroke();
  }

  const pad = 2;
  const gx = x + pad;
  const gy = y + pad;
  const gw = Math.max(2, w - pad * 2);
  const gh = Math.max(2, h - pad * 2);

  const glassG = ctx.createLinearGradient(gx, gy, gx + gw, gy + gh);
  glassG.addColorStop(0, '#9ad4ee');
  glassG.addColorStop(0.5, '#5594ba');
  glassG.addColorStop(1, '#285476');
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

  ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
  ctx.beginPath();
  ctx.moveTo(gx + gw * 0.14, gy);
  ctx.lineTo(gx + gw * 0.42, gy);
  ctx.lineTo(gx + gw * 0.08, gy + gh);
  ctx.lineTo(gx - gw * 0.14, gy + gh);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = frameCol;
  ctx.lineWidth = 1.1;
  if (mullions >= 2) {
    for (let i = 1; i < mullions; i++) {
      const mx = gx + (gw * i) / mullions;
      ctx.beginPath();
      ctx.moveTo(mx, gy);
      ctx.lineTo(mx, gy + gh);
      ctx.stroke();
    }
  }
  if (h >= 15) {
    ctx.beginPath();
    ctx.moveTo(gx, y + h * 0.52);
    ctx.lineTo(gx + gw, y + h * 0.52);
    ctx.stroke();
  }

  // Sill
  ctx.fillStyle = '#d4c5b2';
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1;
  rrect(ctx, x - 1.5, y + h - 1, w + 3, 3.2, 1);
  ctx.fill();
  ctx.stroke();

  if (opts?.balcony) {
    // Warm wooden balcony railing
    const bx = x - 3.5;
    const bw = w + 7;
    const by = y + h - 6;
    ctx.fillStyle = '#9a6132';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.1;
    ctx.fillRect(bx, by, bw, 2.4);
    ctx.strokeRect(bx, by, bw, 2.4);
    ctx.fillRect(bx, by + 6, bw, 2.2);
    ctx.strokeRect(bx, by + 6, bw, 2.2);
    for (let rx = bx + 3.5; rx < bx + bw - 2; rx += 4.5) {
      ctx.beginPath();
      ctx.moveTo(rx, by + 2);
      ctx.lineTo(rx, by + 6);
      ctx.stroke();
    }
  }

  if (opts?.flowerbox) {
    drawFlowerbox(ctx, x - 1, y + h + 0.5, w + 2);
  }
  ctx.restore();
}

function drawPitchedRoof(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  style: 'terracotta' | 'slate',
  overhang = 8,
  taper = 16
): void {
  const lx = x - overhang;
  const rx = x + w + overhang;
  const topY = y;
  const botY = y + h;

  ctx.save();
  ctx.fillStyle = 'rgba(28, 20, 14, 0.28)';
  ctx.fillRect(x, botY - 1, w, 5.5);

  const rg = ctx.createLinearGradient(lx, topY, lx, botY);
  if (style === 'terracotta') {
    rg.addColorStop(0, '#dd7a4e');
    rg.addColorStop(0.5, '#c25830');
    rg.addColorStop(1, '#9c3e1e');
  } else {
    rg.addColorStop(0, '#62768c');
    rg.addColorStop(0.5, '#46596e');
    rg.addColorStop(1, '#2f3f52');
  }
  ctx.fillStyle = rg;
  ctx.beginPath();
  ctx.moveTo(lx + taper, topY);
  ctx.lineTo(rx - taper, topY);
  ctx.lineTo(rx, botY);
  ctx.lineTo(lx, botY);
  ctx.closePath();
  ctx.fill();

  ctx.save();
  ctx.clip();
  ctx.strokeStyle = style === 'terracotta' ? 'rgba(78, 28, 12, 0.34)' : 'rgba(226, 232, 240, 0.2)';
  ctx.lineWidth = 1.05;
  const step = style === 'terracotta' ? 9 : 13;
  const n = Math.max(7, Math.round((rx - lx) / step));
  for (let i = 1; i < n; i++) {
    const t = i / n;
    const tx = lx + taper + (rx - lx - taper * 2) * t;
    const bx = lx + (rx - lx) * t;
    ctx.beginPath();
    ctx.moveTo(tx, topY);
    ctx.lineTo(bx, botY);
    ctx.stroke();
  }
  if (style === 'terracotta') {
    ctx.strokeStyle = 'rgba(255, 226, 198, 0.24)';
    for (let ry = topY + 7; ry < botY - 2; ry += 7) {
      ctx.beginPath();
      ctx.moveTo(lx, ry);
      ctx.lineTo(rx, ry);
      ctx.stroke();
    }
  }
  ctx.restore();

  ctx.strokeStyle = style === 'terracotta' ? INK_WARM : INK_COOL;
  ctx.lineWidth = 1.75;
  ctx.beginPath();
  ctx.moveTo(lx + taper, topY);
  ctx.lineTo(rx - taper, topY);
  ctx.lineTo(rx, botY);
  ctx.lineTo(lx, botY);
  ctx.closePath();
  ctx.stroke();

  // Ridge cap
  ctx.fillStyle = style === 'terracotta' ? '#e8966b' : '#94a3b8';
  rrect(ctx, lx + taper - 2, topY - 2.3, rx - lx - taper * 2 + 4, 4.8, 2);
  ctx.fill();
  ctx.strokeStyle = style === 'terracotta' ? INK_WARM : INK_COOL;
  ctx.lineWidth = 1.3;
  ctx.stroke();
  ctx.restore();
}

function drawStripedAwning(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  colA: string,
  colB: string
): void {
  ctx.save();
  ctx.fillStyle = 'rgba(24, 18, 12, 0.24)';
  ctx.fillRect(x + 2, y + h - 1, w - 4, 4.5);

  const stripes = Math.max(5, Math.round(w / 9));
  const sw = w / stripes;
  for (let i = 0; i < stripes; i++) {
    const sx = x + i * sw;
    ctx.fillStyle = i % 2 === 0 ? colA : colB;
    ctx.beginPath();
    ctx.moveTo(sx, y);
    ctx.lineTo(sx + sw, y);
    ctx.lineTo(sx + sw, y + h - 2);
    ctx.quadraticCurveTo(sx + sw * 0.5, y + h + 2.2, sx, y + h - 2);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.3;
  ctx.strokeRect(x, y, w, h - 1.5);
  ctx.restore();
}

function drawPatioUmbrella25D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  r: number,
  colA: string,
  colB: string
): void {
  ctx.save();
  // Cast ground shadow
  ctx.fillStyle = 'rgba(28, 22, 14, 0.24)';
  ctx.beginPath();
  ctx.ellipse(cx + 5, baseY + 2, r * 0.95, r * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();

  // Small round bistro table & pole
  ctx.fillStyle = '#8c552b';
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.2;
  ctx.fillRect(cx - 1.5, baseY - 14, 3, 15);
  ctx.fillStyle = '#e7dfd2';
  ctx.beginPath();
  ctx.ellipse(cx, baseY - 4, r * 0.55, r * 0.25, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 2.5D sloped conical striped umbrella canopy
  const topY = baseY - 22;
  const eaveY = baseY - 13;
  const wedges = 6;
  for (let i = 0; i < wedges; i++) {
    const x0 = cx - r + (2 * r * i) / wedges;
    const x1 = cx - r + (2 * r * (i + 1)) / wedges;
    ctx.fillStyle = i % 2 === 0 ? colA : colB;
    ctx.beginPath();
    ctx.moveTo(cx, topY);
    ctx.lineTo(x1, eaveY);
    ctx.quadraticCurveTo((x0 + x1) / 2, eaveY + 3, x0, eaveY);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(cx, topY);
  ctx.lineTo(cx + r, eaveY);
  ctx.quadraticCurveTo(cx, eaveY + 4, cx - r, eaveY);
  ctx.closePath();
  ctx.stroke();

  // Finial knob
  ctx.fillStyle = '#eab308';
  ctx.beginPath();
  ctx.arc(cx, topY - 1, 1.8, 0, Math.PI * 2);
  ctx.fill();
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
  fontSize = 9,
  textColor = '#fffbeb'
): void {
  const x = cx - w / 2;
  const y = cy - h / 2;
  ctx.save();
  ctx.fillStyle = 'rgba(20, 16, 12, 0.28)';
  rrect(ctx, x + 1.5, y + 2, w, h, 3);
  ctx.fill();

  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, bgTop);
  g.addColorStop(1, bgBot);
  ctx.fillStyle = g;
  rrect(ctx, x, y, w, h, 3);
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

function drawWarmWindowGlow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  intensity = 0.88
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
    Math.max(15, w * 1.15),
    Math.max(13, h * 0.95),
    `rgba(253, 224, 138, ${(0.42 * intensity).toFixed(2)})`,
    `rgba(245, 158, 11, ${(0.14 * intensity).toFixed(2)})`
  );
  ctx.restore();
}

// ============================================================================
// 2. V19 BASE STRUCTURES (Locked Pad, Supply Ramp, Staff Lounge)
// ============================================================================

function drawV19LockedPad(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  drawGroundPad(ctx, 10, 12, w - 20, h - 22, 16, 19001, 'grass');

  const rand = createRng(19002);
  const cols = ['#fef08a', '#fed7aa', '#fbcfe8', '#ffffff'];
  for (let i = 0; i < 20; i++) {
    ctx.fillStyle = cols[i % cols.length];
    ctx.beginPath();
    ctx.arc(28 + rand() * (w - 56), 28 + rand() * (h - 54), 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  const stakes: [number, number][] = [
    [34, 40],
    [w - 34, 40],
    [w - 34, h - 26],
    [34, h - 26],
  ];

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
  }

  const cx = w / 2;
  const cy = h / 2 + 8;
  ctx.fillStyle = '#7c4c27';
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.4;
  ctx.fillRect(cx - 3, cy - 2, 6, 18);
  ctx.strokeRect(cx - 3, cy - 2, 6, 18);
  drawSignPlaque(ctx, cx, cy - 8, 96, 22, '#b97b45', '#955d2f', INK_WARM, 'TESİS ARSASI', 9.5, '#fffbeb');
  draw25DShrub(ctx, 50, h - 26, 7.5, true);
  draw25DShrub(ctx, w - 50, 42, 7.5, false);
  ctx.restore();
}

function drawSupplyRampDay(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  drawGroundPad(ctx, 6, 46, w - 12, h - 52, 8, 19101, 'stone');

  const bx = 22;
  const bw = w - 44;
  const by = 24;
  const bh = 46;
  drawCastShadow(ctx, bx, by, bw, bh, 12, 8, 0.24);

  // Standing steel & cream loading dock shed
  const wg = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
  wg.addColorStop(0, '#f1f5f9');
  wg.addColorStop(1, '#cbd5e1');
  ctx.fillStyle = wg;
  rrect(ctx, bx, by, bw, bh, 3);
  ctx.fill();
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  drawPitchedRoof(ctx, bx, by - 16, bw, 18, 'slate', 6, 10);

  // Rolled steel cargo bay door
  ctx.fillStyle = '#475569';
  rrect(ctx, bx + 28, by + 10, bw - 56, 35, 2);
  ctx.fill();
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.3;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.28)';
  for (let ly = by + 15; ly < by + 42; ly += 5) {
    ctx.beginPath();
    ctx.moveTo(bx + 30, ly);
    ctx.lineTo(bx + bw - 30, ly);
    ctx.stroke();
  }

  // Raised concrete loading ledge with yellow hazard stripes
  ctx.fillStyle = '#eab308';
  ctx.fillRect(bx - 4, by + bh - 3, bw + 8, 6);
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.2;
  ctx.strokeRect(bx - 4, by + bh - 3, bw + 8, 6);

  // Stacked wooden freight crates on dock apron
  for (const [cx, cy, col] of [
    [28, 72, '#b45309'],
    [136, 72, '#9a3412'],
  ] as const) {
    ctx.fillStyle = col;
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.2;
    rrect(ctx, cx, cy, 16, 14, 1.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e7d5b5';
    ctx.fillRect(cx + 6.5, cy + 1, 3, 12);
  }
}

function drawSupplyRampNight(ctx: CanvasRenderingContext2D, w: number, _h: number): void {
  drawRadialLightPool(ctx, w * 0.5, 58, 66, 32, 'rgba(254, 240, 180, 0.6)', 'rgba(245, 158, 11, 0.16)');
  for (const lx of [60, w - 60]) {
    drawRadialLightPool(ctx, lx, 36, 22, 16, 'rgba(254, 249, 195, 0.72)', 'rgba(251, 191, 36, 0.16)');
  }
}

function drawStaffLoungeDay(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  drawGroundPad(ctx, 6, 48, w - 12, h - 54, 10, 19201, 'grass');

  const bx = 24;
  const bw = w - 48;
  const by = 30;
  const bh = 44;
  drawCastShadow(ctx, bx, by, bw, bh, 12, 8, 0.24);

  const wg = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
  wg.addColorStop(0, '#fcf5e8');
  wg.addColorStop(1, '#e2d2ba');
  ctx.fillStyle = wg;
  rrect(ctx, bx, by, bw, bh, 4);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  drawPitchedRoof(ctx, bx, by - 20, bw, 22, 'terracotta', 7, 12);
  draw25DWindow(ctx, bx + 12, by + 12, 34, 22, { flowerbox: true });
  // Wooden door
  ctx.fillStyle = '#8c4f2b';
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.3;
  rrect(ctx, bx + bw - 34, by + 12, 20, 32, 2);
  ctx.fill();
  ctx.stroke();

  // Outdoor wooden bench
  ctx.fillStyle = '#b4743e';
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.2;
  rrect(ctx, bx + 10, by + bh + 6, 36, 8, 2);
  ctx.fill();
  ctx.stroke();
  draw25DShrub(ctx, 18, 78, 7.5, true);
  draw25DShrub(ctx, w - 18, 78, 7.5, false);
}

function drawStaffLoungeNight(ctx: CanvasRenderingContext2D, _w: number, _h: number): void {
  drawWarmWindowGlow(ctx, 38, 44, 30, 18, 0.9);
  drawRadialLightPool(ctx, 84, 72, 46, 22, 'rgba(254, 240, 180, 0.62)', 'rgba(245, 158, 11, 0.16)');
}

// ============================================================================
// 3. 2.5D 3/4 SIDE-PROFILE VIP HELICOPTER & 8 SCENE VEHICLES (Facing +X)
// ============================================================================

function drawVehicleShadow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number
): void {
  ctx.save();
  ctx.fillStyle = 'rgba(20, 24, 30, 0.28)';
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSceneWheel(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  style: 'alloy' | 'whitewall' | 'gold' | 'heavy' | 'spoke' = 'alloy'
): void {
  ctx.save();
  // Dark rubber tire
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.3;
  ctx.stroke();

  if (style === 'whitewall') {
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.72, 0, Math.PI * 2);
    ctx.fill();
  }

  const rimR = style === 'heavy' ? r * 0.56 : r * 0.58;
  ctx.fillStyle =
    style === 'gold' ? '#eab308' : style === 'heavy' ? '#94a3b8' : style === 'spoke' ? '#cbd5e1' : '#e2e8f0';
  ctx.beginPath();
  ctx.arc(cx, cy, rimR, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 0.9;
  ctx.stroke();

  // Spokes
  ctx.strokeStyle = style === 'gold' ? '#854d0e' : '#475569';
  ctx.lineWidth = style === 'spoke' ? 0.85 : 1.1;
  const spokes = style === 'spoke' ? 6 : 5;
  for (let i = 0; i < spokes; i++) {
    const a = (i * Math.PI * 2) / spokes;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * rimR * 0.88, cy + Math.sin(a) * rimR * 0.88);
    ctx.stroke();
  }
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHelicopterBodyDay(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  // 2.5D 3/4 side-profile VIP helicopter facing RIGHT (+X), rotor mast near (78, 46)
  ctx.save();
  // Soft ground shadow ellipse
  drawVehicleShadow(ctx, 84, 88, 52, 9);

  // Far & near angled titanium landing skids with twin diagonal struts
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(56, 84);
  ctx.lineTo(124, 84);
  ctx.quadraticCurveTo(132, 84, 136, 78);
  ctx.stroke();
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(58, 82.8);
  ctx.lineTo(123, 82.8);
  ctx.stroke();

  // Diagonal skid struts into lower fuselage
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(72, 83);
  ctx.lineTo(78, 70);
  ctx.moveTo(110, 83);
  ctx.lineTo(114, 70);
  ctx.stroke();

  // Tapered tail boom extending left to swept vertical tail fin & shrouded Fenestron tail rotor
  const boomG = ctx.createLinearGradient(12, 46, 12, 66);
  boomG.addColorStop(0, '#ffffff');
  boomG.addColorStop(0.55, '#e2e8f0');
  boomG.addColorStop(1, '#1e3a5f');
  ctx.fillStyle = boomG;
  ctx.beginPath();
  ctx.moveTo(20, 52);
  ctx.lineTo(66, 48);
  ctx.lineTo(66, 65);
  ctx.lineTo(22, 60);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Swept vertical tail fin with shrouded circular Fenestron rotor
  const finG = ctx.createLinearGradient(8, 30, 26, 64);
  finG.addColorStop(0, '#1e3a5f');
  finG.addColorStop(0.55, '#2b4f7c');
  finG.addColorStop(1, '#0f2340');
  ctx.fillStyle = finG;
  ctx.beginPath();
  ctx.moveTo(11, 31);
  ctx.lineTo(22, 31);
  ctx.lineTo(28, 56);
  ctx.lineTo(18, 63);
  ctx.lineTo(12, 57);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Shrouded tail rotor ring + cross blades
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(19, 53, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(19, 53, 5.8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(15, 53);
  ctx.lineTo(23, 53);
  ctx.moveTo(19, 49);
  ctx.lineTo(19, 57);
  ctx.stroke();

  // Small horizontal tail stabilizer fin
  ctx.fillStyle = '#cbd5e1';
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.2;
  rrect(ctx, 32, 53, 12, 4.2, 1.5);
  ctx.fill();
  ctx.stroke();

  // Sculpted VIP executive fuselage (Pearl White top + Executive Navy belly)
  const hullG = ctx.createLinearGradient(58, 38, 58, 76);
  hullG.addColorStop(0, '#ffffff');
  hullG.addColorStop(0.45, '#f1f5f9');
  hullG.addColorStop(0.68, '#1e3a5f');
  hullG.addColorStop(1, '#0f2340');
  ctx.fillStyle = hullG;
  ctx.beginPath();
  ctx.moveTo(60, 49);
  ctx.bezierCurveTo(72, 37, 114, 37, 134, 49);
  ctx.quadraticCurveTo(148, 57, 146, 66);
  ctx.quadraticCurveTo(143, 75, 122, 75);
  ctx.lineTo(74, 75);
  ctx.quadraticCurveTo(59, 74, 58, 62);
  ctx.closePath();
  ctx.fill();

  // Champagne-gold sweeping luxury cheatline
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.moveTo(24, 56.5);
  ctx.quadraticCurveTo(86, 62, 140, 62);
  ctx.stroke();

  // Crisp fuselage ink outline
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(60, 49);
  ctx.bezierCurveTo(72, 37, 114, 37, 134, 49);
  ctx.quadraticCurveTo(148, 57, 146, 66);
  ctx.quadraticCurveTo(143, 75, 122, 75);
  ctx.lineTo(74, 75);
  ctx.quadraticCurveTo(59, 74, 58, 62);
  ctx.closePath();
  ctx.stroke();

  // Panoramic wrap-around dark-tinted cockpit canopy
  const glassG = ctx.createLinearGradient(112, 41, 144, 62);
  glassG.addColorStop(0, '#93c5fd');
  glassG.addColorStop(0.35, '#1e3a5f');
  glassG.addColorStop(1, '#0b1528');
  ctx.fillStyle = glassG;
  ctx.beginPath();
  ctx.moveTo(114, 43);
  ctx.quadraticCurveTo(134, 45, 142, 57);
  ctx.lineTo(140, 60);
  ctx.lineTo(114, 59);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.3;
  ctx.stroke();

  // Two executive passenger cabin windows
  for (const wx of [76, 95]) {
    const wg = ctx.createLinearGradient(wx, 45, wx, 58);
    wg.addColorStop(0, '#93c5fd');
    wg.addColorStop(1, '#1e3a5f');
    ctx.fillStyle = wg;
    rrect(ctx, wx, 46, 15, 12, 3.5);
    ctx.fill();
    ctx.strokeStyle = INK_COOL;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    // Crisp window glint
    ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
    ctx.fillRect(wx + 2.5, 48, 4, 8);
  }

  // Twin-turbine upper cowling & exhaust port
  ctx.fillStyle = '#cbd5e1';
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.4;
  rrect(ctx, 68, 34, 34, 10, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#334155';
  rrect(ctx, 64, 36.5, 7, 4.5, 1.5);
  ctx.fill();

  // Central rotor mast hub aligned cleanly near (78, 48) -> rotor spins smoothly above cabin!
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.4;
  ctx.fillRect(75.5, 28, 5, 10);
  ctx.strokeRect(75.5, 28, 5, 10);
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.arc(78, 28, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Aviation nav lights (nose landing lamp + tail red beacon)
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.arc(143, 66, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(14, 32, 2.2, 0, Math.PI * 2);
  ctx.fill();

  void w;
  void h;
  ctx.restore();
}

function drawHelicopterBodyNight(ctx: CanvasRenderingContext2D, _w: number, _h: number): void {
  // Warm golden executive cockpit & cabin window glow
  drawWarmWindowGlow(ctx, 115, 45, 24, 14, 0.85);
  drawWarmWindowGlow(ctx, 77, 47, 13, 10, 0.82);
  drawWarmWindowGlow(ctx, 96, 47, 13, 10, 0.82);

  // Soft forward warm landing searchlight cone
  ctx.save();
  const beamG = ctx.createLinearGradient(142, 66, 156, 76);
  beamG.addColorStop(0, 'rgba(254, 249, 195, 0.72)');
  beamG.addColorStop(1, 'rgba(254, 249, 195, 0)');
  ctx.fillStyle = beamG;
  ctx.beginPath();
  ctx.moveTo(143, 64);
  ctx.lineTo(156, 56);
  ctx.lineTo(156, 82);
  ctx.lineTo(143, 68);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Tail red anti-collision beacon glow
  drawRadialLightPool(ctx, 14, 32, 11, 11, 'rgba(252, 165, 165, 0.8)', 'rgba(239, 68, 68, 0.22)');
}

function drawHelicopterRotor(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const cx = w / 2;
  const cy = h / 2;
  const r = w * 0.45;
  ctx.save();
  // Subtle motion blur rotor disc ring
  const discG = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, r);
  discG.addColorStop(0, 'rgba(203, 213, 225, 0.04)');
  discG.addColorStop(0.75, 'rgba(148, 163, 184, 0.14)');
  discG.addColorStop(0.95, 'rgba(234, 179, 8, 0.16)');
  discG.addColorStop(1, 'rgba(148, 163, 184, 0)');
  ctx.fillStyle = discG;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  // 4 sculpted carbon-composite rotor blades with yellow safety tips
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((i * Math.PI) / 2);
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1;
    rrect(ctx, 4, -3.2, r - 6, 6.4, 2);
    ctx.fill();
    ctx.stroke();

    // High-vis amber blade tip
    ctx.fillStyle = '#eab308';
    ctx.fillRect(r - 12, -2.6, 8, 5.2);
    ctx.restore();
  }

  // Central machined titanium rotor hub cap
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(cx, cy, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.arc(cx, cy, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// --- 8 Scene Vehicles (128 x 68, Crisp 2.5D 3/4 Side-Profile Facing RIGHT +X) ---

function drawTopDownCamper(ctx: CanvasRenderingContext2D, _w: number, _h: number): void {
  // Cozy 2.5D retro cream & sage-teal RV campervan facing +X
  ctx.save();
  drawVehicleShadow(ctx, 64, 57, 50, 7.5);

  // Rear spare wheel mounted on back door
  ctx.fillStyle = '#1e293b';
  rrect(ctx, 9, 32, 6, 15, 2);
  ctx.fill();

  // Main RV camper body with cab-over sleeping alcove
  const bg = ctx.createLinearGradient(0, 14, 0, 54);
  bg.addColorStop(0, '#fffdf7');
  bg.addColorStop(0.55, '#f2e8d5');
  bg.addColorStop(0.56, '#2d7a73');
  bg.addColorStop(1, '#1d5a55');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.moveTo(15, 22);
  ctx.quadraticCurveTo(15, 15, 24, 15);
  ctx.lineTo(94, 15);
  ctx.quadraticCurveTo(106, 15, 108, 24);
  ctx.lineTo(102, 27);
  ctx.lineTo(114, 34);
  ctx.quadraticCurveTo(118, 38, 118, 49);
  ctx.lineTo(115, 53);
  ctx.lineTo(16, 53);
  ctx.quadraticCurveTo(14, 53, 14, 48);
  ctx.closePath();
  ctx.fill();

  // Warm terracotta retro side stripe
  ctx.fillStyle = '#d97706';
  ctx.fillRect(15, 36, 98, 3.5);

  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Rolled striped awning cylinder along roofline
  ctx.fillStyle = '#b91c1c';
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.2;
  rrect(ctx, 22, 13, 64, 4.5, 2);
  ctx.fill();
  ctx.stroke();

  // Windshield & cab window
  const glG = ctx.createLinearGradient(88, 24, 110, 38);
  glG.addColorStop(0, '#bae6fd');
  glG.addColorStop(1, '#2a5a7c');
  ctx.fillStyle = glG;
  ctx.beginPath();
  ctx.moveTo(90, 26);
  ctx.lineTo(103, 26);
  ctx.lineTo(111, 35);
  ctx.lineTo(90, 35);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Cozy camper side windows + door seam
  for (const wx of [24, 52]) {
    ctx.fillStyle = glG;
    rrect(ctx, wx, 22, 20, 11, 2.5);
    ctx.fill();
    ctx.strokeStyle = INK_COOL;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  // Alcove tiny window
  ctx.fillStyle = glG;
  rrect(ctx, 84, 18, 13, 6, 2);
  ctx.fill();
  ctx.stroke();

  // Headlight & taillight
  ctx.fillStyle = '#fef3c7';
  rrect(ctx, 113, 41, 4.5, 6, 1.5);
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  rrect(ctx, 14, 41, 3.5, 7, 1);
  ctx.fill();

  drawSceneWheel(ctx, 35, 53, 9.5, 'alloy');
  drawSceneWheel(ctx, 97, 53, 9.5, 'alloy');
  ctx.restore();
}

function drawTopDownBeetle(ctx: CanvasRenderingContext2D, _w: number, _h: number): void {
  // Iconic sunny warm mustard-gold & cream classic Beetle facing +X
  ctx.save();
  drawVehicleShadow(ctx, 64, 56, 44, 7.5);

  const bg = ctx.createLinearGradient(0, 16, 0, 54);
  bg.addColorStop(0, '#fcd34d');
  bg.addColorStop(0.55, '#eab308');
  bg.addColorStop(1, '#b45309');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.moveTo(18, 49);
  ctx.quadraticCurveTo(18, 34, 34, 29);
  ctx.bezierCurveTo(44, 15, 78, 15, 90, 29);
  ctx.quadraticCurveTo(108, 31, 112, 46);
  ctx.lineTo(110, 52);
  ctx.lineTo(20, 52);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.65;
  ctx.stroke();

  // Rounded arched classic glass windows
  const glG = ctx.createLinearGradient(40, 20, 88, 34);
  glG.addColorStop(0, '#bae6fd');
  glG.addColorStop(1, '#2a5a7c');
  ctx.fillStyle = glG;
  ctx.beginPath();
  ctx.moveTo(41, 31);
  ctx.quadraticCurveTo(64, 18, 86, 31);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.3;
  ctx.stroke();
  // Window pillar divider
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(64, 21);
  ctx.lineTo(64, 32);
  ctx.stroke();

  // Cream lower fender sweep & chrome trim bar
  ctx.strokeStyle = '#fef3c7';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(26, 39);
  ctx.lineTo(104, 39);
  ctx.stroke();

  // Chrome front & rear bumpers
  ctx.fillStyle = '#e2e8f0';
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.1;
  rrect(ctx, 108, 45, 7, 4.5, 2);
  ctx.fill();
  ctx.stroke();
  rrect(ctx, 14, 45, 7, 4.5, 2);
  ctx.fill();
  ctx.stroke();

  // Iconic round frog-eye headlight
  ctx.fillStyle = '#fef9c3';
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(107, 38, 3.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  drawSceneWheel(ctx, 37, 52, 9.5, 'whitewall');
  drawSceneWheel(ctx, 92, 52, 9.5, 'whitewall');
  ctx.restore();
}

function drawTopDownSupercar(ctx: CanvasRenderingContext2D, _w: number, _h: number): void {
  // Low-slung crimson-red exotic supercar facing +X with rear spoiler & gold rims
  ctx.save();
  drawVehicleShadow(ctx, 64, 56, 51, 7);

  // Carbon rear wing spoiler
  ctx.fillStyle = '#1e293b';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(14, 26);
  ctx.lineTo(28, 28);
  ctx.lineTo(25, 32);
  ctx.lineTo(12, 30);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillRect(20, 30, 3, 7);

  // Sculpted low wedge crimson chassis
  const bg = ctx.createLinearGradient(0, 22, 0, 54);
  bg.addColorStop(0, '#f87171');
  bg.addColorStop(0.35, '#dc2626');
  bg.addColorStop(1, '#881337');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.moveTo(15, 48);
  ctx.lineTo(17, 34);
  ctx.lineTo(44, 31);
  ctx.quadraticCurveTo(64, 21, 88, 31);
  ctx.lineTo(112, 38);
  ctx.quadraticCurveTo(118, 42, 117, 49);
  ctx.lineTo(112, 53);
  ctx.lineTo(18, 53);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Sleek jet-fighter dark canopy glass
  const glG = ctx.createLinearGradient(52, 24, 92, 36);
  glG.addColorStop(0, '#93c5fd');
  glG.addColorStop(0.45, '#1e3a5f');
  glG.addColorStop(1, '#0f172a');
  ctx.fillStyle = glG;
  ctx.beginPath();
  ctx.moveTo(46, 33);
  ctx.quadraticCurveTo(66, 23, 91, 34);
  ctx.lineTo(86, 36);
  ctx.lineTo(48, 36);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Sculpted carbon side air intake scoop
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.moveTo(46, 40);
  ctx.lineTo(64, 41);
  ctx.lineTo(60, 48);
  ctx.lineTo(48, 48);
  ctx.closePath();
  ctx.fill();

  // Sharp LED blade headlight & red taillight
  ctx.fillStyle = '#fef9c3';
  ctx.beginPath();
  ctx.moveTo(106, 40);
  ctx.lineTo(115, 42);
  ctx.lineTo(113, 45);
  ctx.lineTo(104, 43);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fb7185';
  ctx.fillRect(15, 37, 3.5, 5);

  drawSceneWheel(ctx, 35, 52, 9.2, 'gold');
  drawSceneWheel(ctx, 94, 52, 9.2, 'gold');
  ctx.restore();
}

function drawTopDownRally(ctx: CanvasRenderingContext2D, _w: number, _h: number): void {
  // Championship cobalt-blue & gold rally car facing +X with big wing, roof scoop & mudflaps
  ctx.save();
  drawVehicleShadow(ctx, 64, 56, 46, 7.5);

  // Rear rally wing
  ctx.fillStyle = '#1d4ed8';
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.3;
  rrect(ctx, 16, 20, 14, 5, 1.5);
  ctx.fill();
  ctx.stroke();

  // Muscular hatchback rally body
  const bg = ctx.createLinearGradient(0, 20, 0, 54);
  bg.addColorStop(0, '#3b82f6');
  bg.addColorStop(0.5, '#1d4ed8');
  bg.addColorStop(1, '#1e3a8a');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.moveTo(19, 49);
  ctx.lineTo(22, 24);
  ctx.lineTo(72, 22);
  ctx.lineTo(90, 33);
  ctx.lineTo(110, 36);
  ctx.quadraticCurveTo(115, 40, 114, 51);
  ctx.lineTo(19, 52);
  ctx.closePath();
  ctx.fill();

  // Gold championship livery slash
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.moveTo(22, 42);
  ctx.lineTo(112, 42);
  ctx.lineTo(112, 46);
  ctx.lineTo(20, 46);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(19, 49);
  ctx.lineTo(22, 24);
  ctx.lineTo(72, 22);
  ctx.lineTo(90, 33);
  ctx.lineTo(110, 36);
  ctx.quadraticCurveTo(115, 40, 114, 51);
  ctx.lineTo(19, 52);
  ctx.closePath();
  ctx.stroke();

  // Roof air scoop
  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.1;
  rrect(ctx, 56, 18.5, 12, 4, 1.5);
  ctx.fill();
  ctx.stroke();

  // Side windows & windshield
  const glG = ctx.createLinearGradient(32, 24, 86, 36);
  glG.addColorStop(0, '#bae6fd');
  glG.addColorStop(1, '#1e3a5f');
  ctx.fillStyle = glG;
  ctx.beginPath();
  ctx.moveTo(31, 26);
  ctx.lineTo(71, 25);
  ctx.lineTo(85, 34);
  ctx.lineTo(31, 34);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // White racing door number plate "07"
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1;
  rrect(ctx, 54, 36, 18, 12, 1.5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#0f172a';
  ctx.font = '800 8px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('07', 63, 42.5);

  // Quad rally fog lights on nose
  ctx.fillStyle = '#fef9c3';
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(113, 42, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // White rally mudflaps
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(24, 49, 4, 6);
  ctx.fillRect(80, 49, 4, 6);

  drawSceneWheel(ctx, 36, 52, 9.5, 'gold');
  drawSceneWheel(ctx, 92, 52, 9.5, 'gold');
  ctx.restore();
}

function drawTopDownLimousine(ctx: CanvasRenderingContext2D, _w: number, _h: number): void {
  // Ultra-long obsidian-black VIP stretch limousine facing +X with chrome trim
  ctx.save();
  drawVehicleShadow(ctx, 64, 56, 56, 7);

  const bg = ctx.createLinearGradient(0, 22, 0, 54);
  bg.addColorStop(0, '#475569');
  bg.addColorStop(0.28, '#1e293b');
  bg.addColorStop(0.65, '#0f172a');
  bg.addColorStop(1, '#020617');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.moveTo(8, 49);
  ctx.lineTo(10, 35);
  ctx.lineTo(24, 33);
  ctx.lineTo(34, 24);
  ctx.lineTo(90, 24);
  ctx.lineTo(102, 33);
  ctx.lineTo(118, 36);
  ctx.quadraticCurveTo(122, 39, 121, 50);
  ctx.lineTo(118, 53);
  ctx.lineTo(10, 53);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Glossy roof specular line & chrome beltline
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(14, 39);
  ctx.lineTo(116, 39);
  ctx.stroke();

  // Privacy-tinted long executive window bank with chrome dividers
  const glG = ctx.createLinearGradient(30, 26, 98, 36);
  glG.addColorStop(0, '#64748b');
  glG.addColorStop(0.45, '#1e293b');
  glG.addColorStop(1, '#0b1120');
  ctx.fillStyle = glG;
  ctx.beginPath();
  ctx.moveTo(28, 34);
  ctx.lineTo(36, 26);
  ctx.lineTo(88, 26);
  ctx.lineTo(99, 34);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.1;
  ctx.stroke();
  for (const px of [50, 68, 84]) {
    ctx.beginPath();
    ctx.moveTo(px, 26);
    ctx.lineTo(px, 34);
    ctx.stroke();
  }

  // Headlight, chrome grille & taillight
  ctx.fillStyle = '#fef9c3';
  rrect(ctx, 115, 39, 5, 5, 1.5);
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  rrect(ctx, 9, 39, 4, 6, 1);
  ctx.fill();

  drawSceneWheel(ctx, 28, 53, 8.8, 'alloy');
  drawSceneWheel(ctx, 100, 53, 8.8, 'alloy');
  ctx.restore();
}

function drawTopDownMotorcycle(ctx: CanvasRenderingContext2D, _w: number, _h: number): void {
  // Crisp burnt-crimson & chrome sport-tourer motorcycle facing +X with rider
  ctx.save();
  drawVehicleShadow(ctx, 64, 57, 36, 6.5);

  // Rear & front spoked wheels
  drawSceneWheel(ctx, 37, 50, 10.5, 'spoke');
  drawSceneWheel(ctx, 91, 50, 10.5, 'spoke');

  // Chrome dual exhaust muffler & engine block
  ctx.fillStyle = '#cbd5e1';
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.2;
  rrect(ctx, 34, 46, 28, 5, 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#475569';
  rrect(ctx, 56, 38, 18, 12, 2);
  ctx.fill();
  ctx.stroke();

  // Front telescopic fork
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(78, 25);
  ctx.lineTo(91, 50);
  ctx.stroke();
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1;
  ctx.stroke();

  // Sculpted crimson fairing, teardrop fuel tank & tail cowl
  const bg = ctx.createLinearGradient(0, 24, 0, 44);
  bg.addColorStop(0, '#ef4444');
  bg.addColorStop(0.5, '#b91c1c');
  bg.addColorStop(1, '#7f1d1d');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.moveTo(28, 35);
  ctx.lineTo(48, 36);
  ctx.quadraticCurveTo(64, 27, 82, 30);
  ctx.lineTo(94, 37);
  ctx.lineTo(84, 43);
  ctx.lineTo(54, 42);
  ctx.lineTo(30, 39);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Tinted sport windscreen & bright round headlight
  ctx.fillStyle = 'rgba(186, 230, 253, 0.72)';
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(78, 27);
  ctx.quadraticCurveTo(87, 22, 92, 31);
  ctx.lineTo(82, 31);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fef9c3';
  ctx.beginPath();
  ctx.arc(92, 36, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Stylized leather rider jacket & glossy touring helmet
  ctx.fillStyle = '#1e293b';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(58, 28, 12, 7.5, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Rider helmet + dark visor
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(67, 17, 6.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(70, 17, 4.2, -0.6, 0.6);
  ctx.fill();
  ctx.restore();
}

function drawTopDownSupplyTruck(ctx: CanvasRenderingContext2D, _w: number, _h: number): void {
  // Sturdy white-and-navy Petrol Ofisi logistics cargo box truck facing +X
  ctx.save();
  drawVehicleShadow(ctx, 64, 57, 54, 7.5);

  // Rear corrugated freight box
  const boxG = ctx.createLinearGradient(0, 12, 0, 48);
  boxG.addColorStop(0, '#ffffff');
  boxG.addColorStop(0.7, '#f1f5f9');
  boxG.addColorStop(1, '#cbd5e1');
  ctx.fillStyle = boxG;
  rrect(ctx, 10, 13, 74, 36, 3);
  ctx.fill();

  // Petrol Ofisi crimson & warm amber logistics stripe along box
  ctx.fillStyle = '#c81e1e';
  ctx.fillRect(11, 31, 72, 7);
  ctx.fillStyle = '#eab308';
  ctx.fillRect(11, 38, 72, 3);

  // Subtle vertical box panel ribs
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.25)';
  ctx.lineWidth = 0.9;
  for (let rx = 24; rx < 80; rx += 14) {
    ctx.beginPath();
    ctx.moveTo(rx, 14);
    ctx.lineTo(rx, 48);
    ctx.stroke();
  }
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.6;
  rrect(ctx, 10, 13, 74, 36, 3);
  ctx.stroke();

  // Dark steel chassis frame rail connecting box & cab
  ctx.fillStyle = '#334155';
  ctx.fillRect(14, 48, 96, 5);

  // Forward cab-over truck cabin
  const cabG = ctx.createLinearGradient(86, 18, 86, 52);
  cabG.addColorStop(0, '#f8fafc');
  cabG.addColorStop(0.6, '#e2e8f0');
  cabG.addColorStop(1, '#1e3a5f');
  ctx.fillStyle = cabG;
  ctx.beginPath();
  ctx.moveTo(86, 20);
  ctx.lineTo(106, 20);
  ctx.quadraticCurveTo(116, 22, 118, 35);
  ctx.lineTo(118, 51);
  ctx.lineTo(86, 51);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Cab windshield & door window
  const glG = ctx.createLinearGradient(92, 22, 114, 36);
  glG.addColorStop(0, '#bae6fd');
  glG.addColorStop(1, '#2a5a7c');
  ctx.fillStyle = glG;
  ctx.beginPath();
  ctx.moveTo(92, 23);
  ctx.lineTo(108, 23);
  ctx.lineTo(114, 34);
  ctx.lineTo(92, 34);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Chrome bumper & bright headlight
  ctx.fillStyle = '#fef9c3';
  rrect(ctx, 114, 41, 4.5, 5.5, 1);
  ctx.fill();
  ctx.fillStyle = '#cbd5e1';
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.1;
  rrect(ctx, 114, 47, 6, 4.5, 1.5);
  ctx.fill();
  ctx.stroke();

  drawSceneWheel(ctx, 30, 53, 9.8, 'heavy');
  drawSceneWheel(ctx, 51, 53, 9.8, 'heavy');
  drawSceneWheel(ctx, 100, 53, 9.8, 'heavy');
  ctx.restore();
}

function drawTopDownClassicClub(ctx: CanvasRenderingContext2D, _w: number, _h: number): void {
  // Vintage British-racing-emerald & cream 1960s grand tourer coupe facing +X
  ctx.save();
  drawVehicleShadow(ctx, 64, 56, 48, 7.2);

  // Cream hardtop cabin roof
  ctx.fillStyle = '#f8f2e4';
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(30, 35);
  ctx.quadraticCurveTo(42, 21, 74, 23);
  ctx.lineTo(86, 35);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Long sculpted emerald-green classic coupe body
  const bg = ctx.createLinearGradient(0, 30, 0, 54);
  bg.addColorStop(0, '#10b981');
  bg.addColorStop(0.45, '#047857');
  bg.addColorStop(1, '#064e3b');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.moveTo(14, 49);
  ctx.quadraticCurveTo(14, 34, 28, 34);
  ctx.lineTo(106, 34);
  ctx.quadraticCurveTo(116, 36, 116, 48);
  ctx.lineTo(113, 52);
  ctx.lineTo(16, 52);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Cabin glass window
  const glG = ctx.createLinearGradient(36, 24, 80, 35);
  glG.addColorStop(0, '#bae6fd');
  glG.addColorStop(1, '#1e3a5f');
  ctx.fillStyle = glG;
  ctx.beginPath();
  ctx.moveTo(36, 34);
  ctx.quadraticCurveTo(46, 24, 72, 25);
  ctx.lineTo(82, 34);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Gleaming chrome side spear & bumpers
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(20, 41);
  ctx.lineTo(109, 41);
  ctx.stroke();
  ctx.fillStyle = '#e2e8f0';
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.1;
  rrect(ctx, 112, 45, 7, 4.5, 2);
  ctx.fill();
  ctx.stroke();
  rrect(ctx, 10, 45, 7, 4.5, 2);
  ctx.fill();
  ctx.stroke();

  // Round chrome-rimmed headlight
  ctx.fillStyle = '#fef9c3';
  ctx.beginPath();
  ctx.arc(112, 39, 3.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  drawSceneWheel(ctx, 35, 52, 9.2, 'whitewall');
  drawSceneWheel(ctx, 94, 52, 9.2, 'whitewall');
  ctx.restore();
}

export function generateV19BaseTextures(scene: Phaser.Scene): void {
  makeTex(scene, 'v19_locked_pad', 260, 180, drawV19LockedPad);

  makeTex(scene, 'supply_ramp_day', SUPPLY_RAMP_W, SUPPLY_RAMP_H, drawSupplyRampDay);
  makeTex(scene, 'supply_ramp_night', SUPPLY_RAMP_W, SUPPLY_RAMP_H, drawSupplyRampNight);

  makeTex(scene, 'staff_lounge_day', STAFF_LOUNGE_W, STAFF_LOUNGE_H, drawStaffLoungeDay);
  makeTex(scene, 'staff_lounge_night', STAFF_LOUNGE_W, STAFF_LOUNGE_H, drawStaffLoungeNight);

  makeTex(scene, 'helicopter_body_day', HELI_BODY_W, HELI_BODY_H, drawHelicopterBodyDay);
  makeTex(scene, 'helicopter_body_night', HELI_BODY_W, HELI_BODY_H, drawHelicopterBodyNight);
  makeTex(scene, 'helicopter_rotor', HELI_ROTOR_SIZE, HELI_ROTOR_SIZE, drawHelicopterRotor);

  makeTex(scene, 'veh_camper', V19_VEHICLE_W, V19_VEHICLE_H, drawTopDownCamper);
  makeTex(scene, 'veh_beetle', V19_VEHICLE_W, V19_VEHICLE_H, drawTopDownBeetle);
  makeTex(scene, 'veh_supercar', V19_VEHICLE_W, V19_VEHICLE_H, drawTopDownSupercar);
  makeTex(scene, 'veh_rally', V19_VEHICLE_W, V19_VEHICLE_H, drawTopDownRally);
  makeTex(scene, 'veh_limousine', V19_VEHICLE_W, V19_VEHICLE_H, drawTopDownLimousine);
  makeTex(scene, 'veh_motorcycle', V19_VEHICLE_W, V19_VEHICLE_H, drawTopDownMotorcycle);
  makeTex(scene, 'veh_supply_truck', V19_VEHICLE_W, V19_VEHICLE_H, drawTopDownSupplyTruck);
  makeTex(scene, 'veh_classic_club', V19_VEHICLE_W, V19_VEHICLE_H, drawTopDownClassicClub);
}

// ============================================================================
// 4. HOSPITALITY PLAZA (Motel Lv.1-5, Diner Lv.1-5, Helipad Lv.1-3)
// ============================================================================

// --- 4A. MOTEL / BOUTIQUE HIGHWAY HOTEL (280 x 200) ---

function drawMotelDay(ctx: CanvasRenderingContext2D, w: number, h: number, level: number): void {
  drawGroundPad(ctx, 8, 122, w - 16, h - 130, 14, 19300 + level, 'grass');

  const cx = w / 2;
  const baseY = 166;

  // Stone arrival forecourt walkway
  ctx.fillStyle = '#e5dac8';
  ctx.strokeStyle = '#7a6c5a';
  ctx.lineWidth = 1.4;
  rrect(ctx, 36, baseY - 4, w - 72, 24, 6);
  ctx.fill();
  ctx.stroke();

  if (level <= 2) {
    // Sv.1-2: Cozy 1-story terracotta roadside motel cabin with arched guest doors & flowerboxes
    const bw = level === 1 ? 182 : 202;
    const bh = level === 1 ? 66 : 74;
    const bx = cx - bw / 2;
    const by = baseY - bh;

    drawCastShadow(ctx, bx, by, bw, bh, 18, 11, 0.25);

    const wg = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
    wg.addColorStop(0, '#fcf6ea');
    wg.addColorStop(0.65, '#ede0ca');
    wg.addColorStop(1, '#d8c5a8');
    ctx.fillStyle = wg;
    rrect(ctx, bx, by, bw, bh, 4);
    ctx.fill();
    ctx.fillStyle = '#c1b29c';
    ctx.fillRect(bx + 1, baseY - 10, bw - 2, 9);
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.8;
    rrect(ctx, bx, by, bw, bh, 4);
    ctx.stroke();

    drawPitchedRoof(ctx, bx, by - 36, bw, 40, 'terracotta', 10, 18);

    // 3 cozy guest rooms with doors & shuttered windows
    const roomStep = (bw - 24) / 3;
    for (let i = 0; i < 3; i++) {
      const rx = bx + 12 + i * roomStep;
      // Arched timber door
      ctx.fillStyle = '#8c4f2b';
      ctx.strokeStyle = INK_WARM;
      ctx.lineWidth = 1.3;
      rrect(ctx, rx + 4, baseY - 34, 16, 34, 3);
      ctx.fill();
      ctx.stroke();
      // Guest window with flowerbox
      draw25DWindow(ctx, rx + 25, baseY - 34, 24, 22, { flowerbox: true });
    }
    if (level === 2) {
      drawStripedAwning(ctx, bx + 4, by + 16, bw - 8, 11, '#b91c1c', '#fef3c7');
    }

    drawSignPlaque(ctx, cx, by - 12, 76, 17, '#991b1b', '#6b1212', '#f59e0b', 'MOTEL', 9.5);
    draw25DTree(ctx, 24, 168, 0.85, 19311, true);
    draw25DTree(ctx, w - 24, 168, 0.85, 19312, false);
    draw25DShrub(ctx, bx - 6, baseY + 2, 8.5, true);
    draw25DShrub(ctx, bx + bw + 6, baseY + 2, 8.5, true);
  } else if (level <= 4) {
    // Sv.3-4: 2-story warm limestone & cedar highway motel/hotel with wooden balconies
    const bw = level === 3 ? 210 : 222;
    const bh = level === 3 ? 102 : 112;
    const bx = cx - bw / 2;
    const by = baseY - bh;

    drawCastShadow(ctx, bx, by, bw, bh, 20, 12, 0.27);

    const wg = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
    wg.addColorStop(0, '#fbf5e9');
    wg.addColorStop(0.6, '#eadcc6');
    wg.addColorStop(1, '#d3c0a2');
    ctx.fillStyle = wg;
    rrect(ctx, bx, by, bw, bh, 4);
    ctx.fill();

    // Story ledge cornice
    ctx.fillStyle = '#c8925a';
    ctx.fillRect(bx - 3, by + 50, bw + 6, 5.5);
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.3;
    ctx.strokeRect(bx - 3, by + 50, bw + 6, 5.5);

    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.8;
    rrect(ctx, bx, by, bw, bh, 4);
    ctx.stroke();

    drawPitchedRoof(ctx, bx, by - 34, bw, 38, 'terracotta', 10, 20);

    // 2nd floor guest rooms with warm wooden balconies & flowerboxes
    const cols = 4;
    const span = (bw - 26) / cols;
    for (let i = 0; i < cols; i++) {
      const wx = bx + 13 + i * span + 5;
      draw25DWindow(ctx, wx, by + 13, span - 12, 30, { balcony: true, flowerbox: true });
    }

    // Ground floor side guest windows + central glazed lobby portico
    draw25DWindow(ctx, bx + 16, by + 66, 38, 28, { flowerbox: true });
    draw25DWindow(ctx, bx + bw - 54, by + 66, 38, 28, { flowerbox: true });
    draw25DWindow(ctx, cx - 32, by + 64, 64, baseY - (by + 64), {
      arched: true,
      frameColor: '#d4a359',
      mullions: 3,
    });
    drawStripedAwning(ctx, cx - 38, by + 56, 76, 12, '#991b1b', '#fef3c7');

    drawSignPlaque(
      ctx,
      cx,
      by - 12,
      level === 3 ? 98 : 82,
      17,
      '#1e3a5f',
      '#0f2340',
      '#eab308',
      level === 3 ? 'OTOYOL MOTEL' : 'OTEL',
      9.5
    );
    draw25DTree(ctx, 20, 170, 0.9, 19321, false);
    draw25DTree(ctx, w - 20, 170, 0.9, 19322, true);
    draw25DShrub(ctx, cx - 48, baseY + 3, 8, true);
    draw25DShrub(ctx, cx + 48, baseY + 3, 8, true);
  } else {
    // Sv.5: Majestic 3-story sunlit boutique highway hotel with wooden balconies,
    // rooftop lounge terrace, grand glass lobby portico & OTEL roof sign!
    const bw = 228;
    const bh = 128;
    const bx = cx - bw / 2;
    const by = baseY - bh;

    drawCastShadow(ctx, bx, by, bw, bh, 22, 13, 0.3);

    // Rooftop lounge terrace visible atop 3rd floor (sun umbrellas + greenery + OTEL crest sign!)
    ctx.fillStyle = '#e6dac6';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.5;
    rrect(ctx, bx + 6, by - 12, bw - 12, 14, 3);
    ctx.fill();
    ctx.stroke();

    drawPatioUmbrella25D(ctx, bx + 42, by - 4, 15, '#c2410c', '#fef3c7');
    drawPatioUmbrella25D(ctx, bx + bw - 42, by - 4, 15, '#0f766e', '#fef3c7');
    draw25DShrub(ctx, bx + 18, by - 4, 6.5, true);
    draw25DShrub(ctx, bx + bw - 18, by - 4, 6.5, true);

    // Main 3-story cream travertine & warm timber hotel body
    const wg = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
    wg.addColorStop(0, '#fdf8ee');
    wg.addColorStop(0.55, '#ece0cb');
    wg.addColorStop(1, '#d3c1a4');
    ctx.fillStyle = wg;
    rrect(ctx, bx, by, bw, bh, 4);
    ctx.fill();

    // Warm timber vertical framing pilasters
    ctx.fillStyle = '#a16230';
    for (const px of [bx + 6, bx + bw - 12]) {
      ctx.fillRect(px, by + 2, 6, bh - 4);
    }

    // 3 story floor ledges
    for (const fy of [by + 40, by + 80]) {
      ctx.fillStyle = '#c8925a';
      ctx.fillRect(bx - 3, fy, bw + 6, 5);
      ctx.strokeStyle = INK_WARM;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(bx - 3, fy, bw + 6, 5);
    }

    // Rooftop parapet trim
    ctx.fillStyle = '#f2e8d6';
    rrect(ctx, bx - 4, by - 3, bw + 8, 7, 2);
    ctx.fill();
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.85;
    rrect(ctx, bx, by, bw, bh, 4);
    ctx.stroke();

    // Floor 3 & Floor 2: 4 boutique suites per story with wooden balconies & flowerboxes
    const cols = 4;
    const span = (bw - 28) / cols;
    for (const rowY of [by + 9, by + 48]) {
      for (let i = 0; i < cols; i++) {
        const wx = bx + 14 + i * span + 4;
        draw25DWindow(ctx, wx, rowY, span - 10, 24, { balcony: true, flowerbox: true });
      }
    }

    // Ground floor grand glass-and-brass arched lobby portico + crimson welcome runner
    ctx.fillStyle = '#991b1b';
    rrect(ctx, cx - 12, baseY - 2, 24, 22, 2);
    ctx.fill();
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 1;
    ctx.strokeRect(cx - 10, baseY, 20, 18);

    draw25DWindow(ctx, bx + 16, by + 92, 42, 26, { arched: true, flowerbox: true });
    draw25DWindow(ctx, bx + bw - 58, by + 92, 42, 26, { arched: true, flowerbox: true });

    // Projecting lobby stone portico
    ctx.fillStyle = '#f4ecde';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.5;
    rrect(ctx, cx - 40, by + 84, 80, baseY - (by + 84), 3);
    ctx.fill();
    ctx.stroke();
    draw25DWindow(ctx, cx - 28, by + 90, 56, baseY - (by + 90), {
      arched: true,
      frameColor: '#d4a359',
      mullions: 3,
    });
    // Brass hotel canopy trim
    ctx.fillStyle = '#1e3a5f';
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 1.3;
    rrect(ctx, cx - 44, by + 81, 88, 9, 2);
    ctx.fill();
    ctx.stroke();

    // Bold rooftop OTEL emblem sign
    drawSignPlaque(ctx, cx, by - 14, 84, 18, '#172554', '#0b1536', '#eab308', 'OTEL', 10.5, '#fef3c7');

    draw25DTree(ctx, 18, 170, 0.92, 19331, true);
    draw25DTree(ctx, w - 18, 170, 0.92, 19332, false);
    draw25DShrub(ctx, cx - 50, baseY + 3, 8, true);
    draw25DShrub(ctx, cx + 50, baseY + 3, 8, true);
  }
}

function drawMotelNight(ctx: CanvasRenderingContext2D, w: number, _h: number, level: number): void {
  const cx = w / 2;
  const baseY = 166;
  if (level <= 2) {
    const bw = level === 1 ? 182 : 202;
    const bx = cx - bw / 2;
    const roomStep = (bw - 24) / 3;
    for (let i = 0; i < 3; i++) {
      const rx = bx + 12 + i * roomStep;
      drawWarmWindowGlow(ctx, rx + 27, baseY - 32, 20, 18, 0.9);
    }
    drawRadialLightPool(ctx, cx, baseY + 6, 70, 22, 'rgba(254, 240, 180, 0.56)', 'rgba(245, 158, 11, 0.14)');
  } else if (level <= 4) {
    const bw = level === 3 ? 210 : 222;
    const bh = level === 3 ? 102 : 112;
    const bx = cx - bw / 2;
    const by = baseY - bh;
    const span = (bw - 26) / 4;
    for (let i = 0; i < 4; i++) {
      const wx = bx + 13 + i * span + 7;
      drawWarmWindowGlow(ctx, wx, by + 15, span - 16, 26, 0.88);
    }
    drawWarmWindowGlow(ctx, bx + 18, by + 68, 34, 24, 0.85);
    drawWarmWindowGlow(ctx, bx + bw - 52, by + 68, 34, 24, 0.85);
    drawWarmWindowGlow(ctx, cx - 28, by + 68, 56, 38, 0.95);
    drawRadialLightPool(ctx, cx, baseY + 8, 76, 24, 'rgba(254, 240, 180, 0.62)', 'rgba(245, 158, 11, 0.16)');
  } else {
    const bw = 228;
    const bh = 128;
    const bx = cx - bw / 2;
    const by = baseY - bh;
    const span = (bw - 28) / 4;
    // Glowing warm guest suites across upper 2 stories
    for (const rowY of [by + 11, by + 50]) {
      for (let i = 0; i < 4; i++) {
        const wx = bx + 14 + i * span + 6;
        drawWarmWindowGlow(ctx, wx, rowY, span - 14, 20, 0.9);
      }
    }
    // Ground floor grand lobby + flanking arches
    drawWarmWindowGlow(ctx, bx + 18, by + 94, 38, 22, 0.88);
    drawWarmWindowGlow(ctx, bx + bw - 56, by + 94, 38, 22, 0.88);
    drawWarmWindowGlow(ctx, cx - 26, by + 92, 52, 34, 0.98);
    // Warm rooftop OTEL terrace glow
    drawRadialLightPool(ctx, cx, by - 14, 52, 16, 'rgba(254, 243, 199, 0.64)', 'rgba(245, 158, 11, 0.16)');
    drawRadialLightPool(ctx, cx, baseY + 10, 82, 26, 'rgba(254, 240, 180, 0.68)', 'rgba(245, 158, 11, 0.18)');
  }
}

// --- 4B. 24H DRIVE-THRU HIGHWAY DINER (280 x 200) ---

function drawDinerDay(ctx: CanvasRenderingContext2D, w: number, h: number, level: number): void {
  drawGroundPad(ctx, 8, 118, w - 16, h - 126, 14, 19400 + level, 'stone');

  const baseY = 154;
  // Drive-Thru lane on right side for Sv.4-5
  const hasDriveThru = level >= 4;
  if (hasDriveThru) {
    ctx.save();
    ctx.fillStyle = '#3b485b';
    rrect(ctx, w - 66, 98, 52, 90, 8);
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    // Crisp white Drive-Thru directional lane arrow
    ctx.strokeStyle = 'rgba(254, 243, 199, 0.78)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w - 40, 176);
    ctx.lineTo(w - 40, 154);
    ctx.moveTo(w - 46, 161);
    ctx.lineTo(w - 40, 153);
    ctx.lineTo(w - 34, 161);
    ctx.stroke();
    ctx.restore();
  }

  const bw = hasDriveThru ? 168 : level >= 2 ? 188 : 146;
  const bh = level >= 4 ? 86 : level >= 2 ? 74 : 62;
  const bx = hasDriveThru ? 26 : (w - bw) / 2;
  const by = baseY - bh;
  const bCx = bx + bw / 2;

  drawCastShadow(ctx, bx, by, bw, bh, 16, 11, 0.26);

  // Cozy brick kitchen chimney on left with subtle rising steam curl
  ctx.fillStyle = '#a15337';
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.4;
  rrect(ctx, bx + 16, by - 46, 15, 28, 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.beginPath();
  ctx.arc(bx + 24, by - 51, 4, 0, Math.PI * 2);
  ctx.arc(bx + 29, by - 57, 5.5, 0, Math.PI * 2);
  ctx.fill();

  // Warm cedar-timber & cream plaster restaurant walls
  const wg = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
  wg.addColorStop(0, '#fcf3e3');
  wg.addColorStop(0.55, '#e8cfa9');
  wg.addColorStop(1, '#c89e6d');
  ctx.fillStyle = wg;
  rrect(ctx, bx, by, bw, bh, 4);
  ctx.fill();

  // Horizontal warm wood siding strips on upper wall
  ctx.strokeStyle = 'rgba(110, 62, 24, 0.24)';
  ctx.lineWidth = 1;
  for (let sy = by + 10; sy < baseY - 20; sy += 8) {
    ctx.beginPath();
    ctx.moveTo(bx + 2, sy);
    ctx.lineTo(bx + bw - 2, sy);
    ctx.stroke();
  }
  // Brick wainscoting base
  ctx.fillStyle = '#a85134';
  ctx.fillRect(bx + 1, baseY - 18, bw - 2, 17);

  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.8;
  rrect(ctx, bx, by, bw, bh, 4);
  ctx.stroke();

  // Pitched roof (terracotta for Sv.1-3, warm cedar-trimmed slate with clerestory skylight for Sv.4-5)
  if (level <= 3) {
    drawPitchedRoof(ctx, bx, by - 36, bw, 40, 'terracotta', 10, 18);
  } else {
    drawPitchedRoof(ctx, bx, by - 38, bw, 42, 'terracotta', 10, 18);
    // Clerestory roof skylight window on upper dining gable
    draw25DWindow(ctx, bCx - 34, by - 28, 68, 16, { frameColor: '#f5efe6', mullions: 4 });
  }

  // Wide glowing glass dining hall windows + entrance door
  if (level === 1) {
    draw25DWindow(ctx, bx + 16, baseY - 40, 52, 26, { flowerbox: true, mullions: 3 });
    drawStripedAwning(ctx, bx + 12, baseY - 48, 60, 11, '#b91c1c', '#fef3c7');
    ctx.fillStyle = '#7c4422';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.4;
    rrect(ctx, bx + bw - 44, baseY - 38, 24, 38, 3);
    ctx.fill();
    ctx.stroke();
  } else {
    // Tall panoramic dining hall windows flanking glass door
    const sideW = Math.min(48, (bw - 56) / 2);
    draw25DWindow(ctx, bx + 12, by + 30, sideW, 38, { mullions: 2, flowerbox: true });
    draw25DWindow(ctx, bx + bw - 12 - sideW, by + 30, sideW, 38, { mullions: 2, flowerbox: true });
    // Center glazed restaurant entrance
    draw25DWindow(ctx, bCx - 16, baseY - 46, 32, 46, { frameColor: '#7c4422', mullions: 2 });
    drawStripedAwning(ctx, bx + 8, by + 18, bw - 16, 13, '#b91c1c', '#fef3c7');
  }

  // Sv.4-5: Drive-Thru canopy & glowing pickup window projecting over right lane!
  if (hasDriveThru) {
    const dtX = bx + bw - 2;
    const dtY = by + 34;
    const dtW = 54;
    // Steel support pillar on far right of Drive-Thru lane
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = INK_COOL;
    ctx.lineWidth = 1.4;
    ctx.fillRect(dtX + dtW - 8, dtY + 8, 5, baseY - (dtY + 8) + 2);
    ctx.strokeRect(dtX + dtW - 8, dtY + 8, 5, baseY - (dtY + 8) + 2);

    // Drive-Thru pickup service window jutting on right wall
    draw25DWindow(ctx, dtX - 8, dtY + 14, 18, 22, { frameColor: '#fef3c7', mullions: 1 });
    // Drive-Thru overhang canopy roof
    const canG = ctx.createLinearGradient(dtX, dtY, dtX, dtY + 14);
    canG.addColorStop(0, '#c25830');
    canG.addColorStop(1, '#8c3518');
    ctx.fillStyle = canG;
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(dtX, dtY);
    ctx.lineTo(dtX + dtW - 4, dtY + 3);
    ctx.lineTo(dtX + dtW, dtY + 13);
    ctx.lineTo(dtX, dtY + 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    drawSignPlaque(ctx, dtX + dtW * 0.5, dtY + 7, 46, 11, '#0f766e', '#115e59', '#fef3c7', 'AL-GÖTÜR', 6.2);
  }

  // Sunlit front patio dining terrace with striped umbrellas!
  if (level >= 2) {
    const umbCount = level >= 5 ? 3 : level >= 3 ? 2 : 1;
    const startX = bx + 26;
    const step = umbCount === 1 ? 0 : (bw - 52) / (umbCount - 1);
    for (let i = 0; i < umbCount; i++) {
      drawPatioUmbrella25D(
        ctx,
        startX + i * step,
        baseY + 28,
        14.5,
        i % 2 === 0 ? '#b91c1c' : '#d97706',
        '#fef3c7'
      );
    }
  } else {
    // Picnic bench at Sv.1
    ctx.fillStyle = '#a16230';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.2;
    rrect(ctx, bCx - 24, baseY + 16, 48, 9, 2);
    ctx.fill();
    ctx.stroke();
  }

  const label =
    level === 1 ? 'KÖFTECİ' : level === 2 ? 'LOKANTA' : level <= 4 ? 'OTOYOL DİNER' : '24 SAAT DİNER';
  drawSignPlaque(ctx, bCx, by - 12, level >= 4 ? 104 : 84, 17, '#991b1b', '#6b1212', '#eab308', label, 9);

  draw25DShrub(ctx, 16, 158, 8, true);
  if (!hasDriveThru) draw25DShrub(ctx, w - 16, 158, 8, true);
}

function drawDinerNight(ctx: CanvasRenderingContext2D, w: number, _h: number, level: number): void {
  const baseY = 154;
  const hasDriveThru = level >= 4;
  const bw = hasDriveThru ? 168 : level >= 2 ? 188 : 146;
  const bh = level >= 4 ? 86 : level >= 2 ? 74 : 62;
  const bx = hasDriveThru ? 26 : (w - bw) / 2;
  const by = baseY - bh;
  const bCx = bx + bw / 2;

  if (level === 1) {
    drawWarmWindowGlow(ctx, bx + 18, baseY - 38, 48, 22, 0.92);
  } else {
    const sideW = Math.min(48, (bw - 56) / 2);
    drawWarmWindowGlow(ctx, bx + 14, by + 32, sideW - 4, 34, 0.92);
    drawWarmWindowGlow(ctx, bx + bw - 10 - sideW, by + 32, sideW - 4, 34, 0.92);
    drawWarmWindowGlow(ctx, bCx - 14, baseY - 44, 28, 42, 0.95);
  }
  if (hasDriveThru) {
    // Glowing Drive-Thru pickup window + warm under-canopy light pool over right lane!
    const dtX = bx + bw - 2;
    drawWarmWindowGlow(ctx, dtX - 6, by + 50, 14, 18, 0.95);
    drawRadialLightPool(ctx, dtX + 26, by + 62, 34, 22, 'rgba(254, 243, 199, 0.72)', 'rgba(245, 158, 11, 0.18)');
    drawWarmWindowGlow(ctx, bCx - 32, by - 26, 64, 12, 0.72);
  }
  // Cozy golden dining terrace glow
  drawRadialLightPool(ctx, bCx, baseY + 14, 72, 26, 'rgba(254, 240, 180, 0.6)', 'rgba(245, 158, 11, 0.16)');
}

// --- 4C. RAISED OCTAGONAL 2.5D HELIPAD (220 x 180, Lv.1-3) ---

function traceOctagon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number
): [number, number][] {
  const pts: [number, number][] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
  }
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < 8; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  return pts;
}

function drawHelipadDay(ctx: CanvasRenderingContext2D, w: number, h: number, level: number): void {
  // Lush Hay Day lawn surrounding raised helipad platform
  drawGroundPad(ctx, 8, 16, w - 16, h - 24, 16, 19500 + level, 'grass');

  const cx = w / 2 + 4;
  const cy = h / 2 + 8;
  const rx = 74;
  const ry = 46;
  const dropH = 16;

  ctx.save();
  // Cast ground shadow beneath raised octagonal platform
  ctx.fillStyle = 'rgba(24, 30, 20, 0.28)';
  traceOctagon(ctx, cx + 6, cy + dropH + 5, rx + 2, ry + 2);
  ctx.fill();

  // Extruded 2.5D front stone/concrete drop wall (bevel edge of octagon!)
  const wallG = ctx.createLinearGradient(cx - rx, cy, cx + rx, cy + dropH);
  wallG.addColorStop(0, '#cbd5e1');
  wallG.addColorStop(0.55, '#94a3b8');
  wallG.addColorStop(1, '#64748b');
  ctx.fillStyle = wallG;
  traceOctagon(ctx, cx, cy + dropH, rx, ry);
  ctx.fill();
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.7;
  ctx.stroke();

  // Vertical bevel seam lines on front stone drop wall
  const topPts = traceOctagon(ctx, cx, cy, rx, ry);
  // Top brushed concrete octagonal landing deck
  const deckG = ctx.createLinearGradient(cx - rx, cy - ry, cx + rx, cy + ry);
  deckG.addColorStop(0, '#64748b');
  deckG.addColorStop(0.5, '#4c5c70');
  deckG.addColorStop(1, '#394657');
  ctx.fillStyle = deckG;
  ctx.fill();

  ctx.save();
  ctx.clip();
  drawSpeckle(ctx, cx - rx, cy - ry, rx * 2, ry * 2, 19510 + level, 120, [
    'rgba(255,255,255,0.08)',
    'rgba(15,23,42,0.18)',
  ]);
  ctx.restore();

  // Outer stone curb bezel around deck
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 3.2;
  traceOctagon(ctx, cx, cy, rx - 2, ry - 1.5);
  ctx.stroke();
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.7;
  traceOctagon(ctx, cx, cy, rx, ry);
  ctx.stroke();

  // Connect front octagon corners downward onto extruded drop wall
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.55)';
  ctx.lineWidth = 1.2;
  for (const idx of [0, 1, 2, 3]) {
    const [px, py] = topPts[idx];
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px, py + dropH);
    ctx.stroke();
  }

  // Crisp oblique yellow landing circle & bold painted H
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 46, 28, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(cx - 17, cy - 16, 7.5, 32);
  ctx.fillRect(cx + 9.5, cy - 16, 7.5, 32);
  ctx.fillRect(cx - 14, cy - 3.5, 28, 7);

  // Corner approach beacons on mini pedestals
  for (const [bx, by] of topPts) {
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(bx, by, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(bx, by - 1, 2.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // Front stairs ascending the extruded octagonal bevel wall (Sv.2 concrete, Sv.3 red carpet!)
  const stX = cx - 18;
  const stY = cy + ry - 3;
  const stW = 36;
  const stH = dropH + 10;
  ctx.fillStyle = '#cbd5e1';
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.5;
  rrect(ctx, stX, stY, stW, stH, 2);
  ctx.fill();
  ctx.stroke();
  for (let sy = stY + 5; sy < stY + stH - 2; sy += 5) {
    ctx.beginPath();
    ctx.moveTo(stX + 1, sy);
    ctx.lineTo(stX + stW - 1, sy);
    ctx.stroke();
  }
  if (level >= 3) {
    // VIP crimson carpet runner down the front stairs with gold brass rails!
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(stX + 8, stY - 2, stW - 16, stH + 3);
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(stX + 6, stY - 4);
    ctx.lineTo(stX + 6, stY + stH);
    ctx.moveTo(stX + stW - 6, stY - 4);
    ctx.lineTo(stX + stW - 6, stY + stH);
    ctx.stroke();
  }

  // Standing striped orange-and-white windsock on tall pole (left edge)
  const wx = 26;
  const wy = 98;
  ctx.fillStyle = 'rgba(20, 24, 18, 0.24)';
  ctx.beginPath();
  ctx.ellipse(wx + 4, wy + 2, 6, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(wx, wy);
  ctx.lineTo(wx, wy - 44);
  ctx.stroke();
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 0.8;
  ctx.stroke();
  // Fluttering orange/white windsock cone
  for (let i = 0; i < 4; i++) {
    const sx = wx + 2 + i * 5;
    const h0 = 7 - i * 1.1;
    const h1 = 7 - (i + 1) * 1.1;
    ctx.fillStyle = i % 2 === 0 ? '#ea580c' : '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(sx, wy - 44 - h0 / 2 + i * 0.6);
    ctx.lineTo(sx + 5, wy - 44 - h1 / 2 + (i + 1) * 0.6);
    ctx.lineTo(sx + 5, wy - 44 + h1 / 2 + (i + 1) * 0.6);
    ctx.lineTo(sx, wy - 44 + h0 / 2 + i * 0.6);
    ctx.closePath();
    ctx.fill();
  }

  // Sv.2-3: VIP glass-and-steel shelter pavilion at top edge behind helipad
  if (level >= 2) {
    const px = cx - 44;
    const py = 12;
    const pw = 88;
    const ph = 28;
    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = INK_COOL;
    ctx.lineWidth = 1.5;
    rrect(ctx, px, py + 8, pw, ph - 6, 3);
    ctx.fill();
    ctx.stroke();
    draw25DWindow(ctx, px + 8, py + 11, pw - 16, ph - 11, { frameColor: '#334155', mullions: 4 });
    drawPitchedRoof(ctx, px, py - 2, pw, 12, 'slate', 5, 8);
    if (level >= 3) {
      drawSignPlaque(ctx, cx, py + 5, 76, 12, '#172554', '#0b1536', '#eab308', 'VIP HELİPORT', 7);
    }
  }

  // Ornamental greenery framing lawn corners
  draw25DShrub(ctx, 26, h - 24, 8, true);
  draw25DShrub(ctx, w - 26, h - 24, 8, true);
  if (level >= 3) {
    draw25DTree(ctx, w - 22, 66, 0.72, 19531, false);
  }
  ctx.restore();
}

function drawHelipadNight(ctx: CanvasRenderingContext2D, w: number, h: number, level: number): void {
  const cx = w / 2 + 4;
  const cy = h / 2 + 8;
  const rx = 74;
  const ry = 46;

  // Radiant golden-amber perimeter approach beacons around octagonal deck
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    const bx = cx + Math.cos(a) * rx;
    const by = cy + Math.sin(a) * ry;
    drawRadialLightPool(ctx, bx, by, 14, 12, 'rgba(254, 240, 138, 0.88)', 'rgba(245, 158, 11, 0.22)');
  }
  // Soft warm deck flood wash over yellow H
  drawRadialLightPool(ctx, cx, cy, 52, 30, 'rgba(254, 243, 199, 0.32)', 'rgba(251, 191, 36, 0.08)');
  if (level >= 2) {
    drawWarmWindowGlow(ctx, cx - 34, 24, 68, 14, 0.85);
  }
  if (level >= 3) {
    // Warm walkway pools flanking red-carpeted grand stairs
    for (const sx of [cx - 18, cx + 18]) {
      drawRadialLightPool(ctx, sx, cy + ry + 14, 16, 14, 'rgba(254, 240, 180, 0.72)', 'rgba(245, 158, 11, 0.18)');
    }
  }
}

const HOSPITALITY_META: Record<
  HospitalityFacilityKey,
  {
    w: number;
    h: number;
    maxLevel: number;
    day: (ctx: CanvasRenderingContext2D, w: number, h: number, level: number) => void;
    night: (ctx: CanvasRenderingContext2D, w: number, h: number, level: number) => void;
  }
> = {
  motel: { w: MOTEL_TEX_W, h: MOTEL_TEX_H, maxLevel: 5, day: drawMotelDay, night: drawMotelNight },
  diner: { w: DINER_TEX_W, h: DINER_TEX_H, maxLevel: 5, day: drawDinerDay, night: drawDinerNight },
  helipad: {
    w: HELIPAD_TEX_W,
    h: HELIPAD_TEX_H,
    maxLevel: 3,
    day: drawHelipadDay,
    night: drawHelipadNight,
  },
};

export function ensureHospitalityTexture(
  scene: Phaser.Scene,
  id: HospitalityFacilityKey,
  level: number
): { dayKey: string; nightKey: string } {
  const meta = HOSPITALITY_META[id];
  const lvl = clampLevel(level, 1, meta.maxLevel);
  const dayKey = `v19_hosp_${id}_lv${lvl}_day`;
  const nightKey = `v19_hosp_${id}_lv${lvl}_night`;

  if (!scene.textures.exists(dayKey)) {
    makeTex(scene, dayKey, meta.w, meta.h, (ctx, w, h) => meta.day(ctx, w, h, lvl));
  }
  if (!scene.textures.exists(nightKey)) {
    makeTex(scene, nightKey, meta.w, meta.h, (ctx, w, h) => meta.night(ctx, w, h, lvl));
  }
  return { dayKey, nightKey };
}

// ============================================================================
// 5. HIGH-CRAFT 16-VEHICLE ILLUSTRATED SHOWROOM GALLERY RENDERER (240 x 132)
// ============================================================================

const GALLERY_W = 240;
const GALLERY_H = 132;
const catalogPreviewCache = new Map<string, string>();

type WheelStyle = 'alloy' | 'whitewall' | 'gold' | 'aero' | 'heavy' | 'spoke';

function drawShowroomWheel(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  style: WheelStyle = 'alloy'
): void {
  ctx.save();
  // Rubber tire
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  // Tire sidewall highlight
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(cx, cy, r - 1.5, 0, Math.PI * 2);
  ctx.stroke();

  if (style === 'whitewall') {
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = Math.max(2.2, r * 0.18);
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.72, 0, Math.PI * 2);
    ctx.stroke();

    const capG = ctx.createRadialGradient(cx - 2, cy - 2, 1, cx, cy, r * 0.52);
    capG.addColorStop(0, '#ffffff');
    capG.addColorStop(0.7, '#cbd5e1');
    capG.addColorStop(1, '#64748b');
    ctx.fillStyle = capG;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // Inner brake disc dark recess
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.65, 0, Math.PI * 2);
  ctx.fill();

  // Rim outer ring & spokes
  const rimColor =
    style === 'gold'
      ? '#eab308'
      : style === 'aero'
        ? '#e2e8f0'
        : style === 'heavy'
          ? '#94a3b8'
          : '#cbd5e1';

  ctx.strokeStyle = rimColor;
  ctx.lineWidth = style === 'heavy' ? 2.2 : 1.7;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.62, 0, Math.PI * 2);
  ctx.stroke();

  const spokes = style === 'spoke' ? 8 : style === 'gold' ? 6 : style === 'aero' ? 5 : 5;
  ctx.lineWidth = style === 'spoke' ? 1.1 : style === 'aero' ? 2.3 : 1.6;
  for (let i = 0; i < spokes; i++) {
    const a = (i * Math.PI * 2) / spokes;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * r * 0.58, cy + Math.sin(a) * r * 0.58);
    ctx.stroke();
  }

  // Center lug cap
  ctx.fillStyle = style === 'gold' ? '#fef08a' : '#f8fafc';
  ctx.beginPath();
  ctx.arc(cx, cy, Math.max(2, r * 0.2), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawShowroomWindowPath(ctx: CanvasRenderingContext2D, drawPath: () => void): void {
  ctx.save();
  drawPath();
  const g = ctx.createLinearGradient(0, 34, 0, 74);
  g.addColorStop(0, '#64748b');
  g.addColorStop(0.28, '#1e3a5f');
  g.addColorStop(1, '#0b1528');
  ctx.fillStyle = g;
  ctx.fill();

  ctx.clip();
  // Diagonal crisp studio skylight reflection across windows
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.beginPath();
  ctx.moveTo(76, 20);
  ctx.lineTo(106, 20);
  ctx.lineTo(74, 96);
  ctx.lineTo(48, 96);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.beginPath();
  ctx.moveTo(126, 20);
  ctx.lineTo(140, 20);
  ctx.lineTo(108, 96);
  ctx.lineTo(96, 96);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawShowroomShadow(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number): void {
  ctx.save();
  const g = ctx.createRadialGradient(cx, cy, rx * 0.15, cx, cy, rx);
  g.addColorStop(0, 'rgba(15, 23, 42, 0.42)');
  g.addColorStop(0.65, 'rgba(15, 23, 42, 0.18)');
  g.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.translate(cx, cy);
  ctx.scale(1, ry / rx);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// --- 16 Individual Showroom Side-Profile Vehicle Painters ---

function drawGallerySedan(ctx: CanvasRenderingContext2D): void {
  // Modern metallic silver-blue family sedan
  const bodyG = ctx.createLinearGradient(0, 44, 0, 102);
  bodyG.addColorStop(0, '#dbeafe');
  bodyG.addColorStop(0.32, '#93c5fd');
  bodyG.addColorStop(0.62, '#475569');
  bodyG.addColorStop(1, '#1e293b');
  ctx.fillStyle = bodyG;

  ctx.beginPath();
  ctx.moveTo(28, 86);
  ctx.lineTo(28, 70);
  ctx.quadraticCurveTo(32, 62, 54, 60);
  ctx.lineTo(76, 42);
  ctx.quadraticCurveTo(108, 38, 138, 42);
  ctx.lineTo(166, 61);
  ctx.lineTo(202, 66);
  ctx.quadraticCurveTo(214, 70, 214, 84);
  ctx.lineTo(212, 95);
  ctx.lineTo(30, 95);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.5)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Greenhouse glass
  drawShowroomWindowPath(ctx, () => {
    ctx.beginPath();
    ctx.moveTo(64, 61);
    ctx.lineTo(80, 46);
    ctx.lineTo(134, 46);
    ctx.lineTo(158, 62);
    ctx.closePath();
  });

  // B-pillar & door seam
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(108, 45);
  ctx.lineTo(108, 63);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(15, 23, 42, 0.28)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(108, 63);
  ctx.lineTo(108, 92);
  ctx.moveTo(42, 74);
  ctx.lineTo(196, 74);
  ctx.stroke();

  // Door handles & mirror
  ctx.fillStyle = '#e2e8f0';
  rrect(ctx, 84, 68, 9, 2.5, 1);
  ctx.fill();
  rrect(ctx, 120, 68, 9, 2.5, 1);
  ctx.fill();
  ctx.fillStyle = '#60a5fa';
  rrect(ctx, 152, 56, 8, 5, 2);
  ctx.fill();

  // Headlight & taillight
  ctx.fillStyle = '#fef9c3';
  rrect(ctx, 200, 70, 12, 7, 3);
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  rrect(ctx, 28, 69, 9, 8, 2);
  ctx.fill();

  // Wheel wells & alloy wheels
  ctx.fillStyle = '#0b1120';
  ctx.beginPath();
  ctx.arc(64, 96, 19, Math.PI, 0);
  ctx.arc(178, 96, 19, Math.PI, 0);
  ctx.fill();
  drawShowroomWheel(ctx, 64, 96, 16, 'alloy');
  drawShowroomWheel(ctx, 178, 96, 16, 'alloy');
}

function drawGalleryTaxi(ctx: CanvasRenderingContext2D): void {
  // Iconic Istanbul yellow taxi
  // Roof TAKSI sign box
  ctx.fillStyle = '#f8fafc';
  rrect(ctx, 96, 31, 34, 11, 3);
  ctx.fill();
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = '#0f172a';
  ctx.font = '800 7.5px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TAKSİ', 113, 37);

  const bodyG = ctx.createLinearGradient(0, 42, 0, 100);
  bodyG.addColorStop(0, '#fef08a');
  bodyG.addColorStop(0.35, '#facc15');
  bodyG.addColorStop(0.75, '#eab308');
  bodyG.addColorStop(1, '#a16207');
  ctx.fillStyle = bodyG;

  ctx.beginPath();
  ctx.moveTo(28, 86);
  ctx.lineTo(29, 68);
  ctx.quadraticCurveTo(34, 62, 54, 60);
  ctx.lineTo(75, 42);
  ctx.lineTo(138, 42);
  ctx.lineTo(166, 61);
  ctx.lineTo(203, 66);
  ctx.quadraticCurveTo(214, 70, 214, 84);
  ctx.lineTo(212, 95);
  ctx.lineTo(30, 95);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(113, 63, 18, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Side black/white taxi checkerboard band
  for (let i = 0; i < 16; i++) {
    const cx = 46 + i * 9;
    ctx.fillStyle = i % 2 === 0 ? '#0f172a' : '#f8fafc';
    ctx.fillRect(cx, 74, 4.5, 4);
    ctx.fillStyle = i % 2 === 0 ? '#f8fafc' : '#0f172a';
    ctx.fillRect(cx + 4.5, 74, 4.5, 4);
  }

  drawShowroomWindowPath(ctx, () => {
    ctx.beginPath();
    ctx.moveTo(64, 61);
    ctx.lineTo(79, 46);
    ctx.lineTo(134, 46);
    ctx.lineTo(158, 62);
    ctx.closePath();
  });

  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(108, 45);
  ctx.lineTo(108, 63);
  ctx.stroke();

  // Lights
  ctx.fillStyle = '#fef9c3';
  rrect(ctx, 200, 70, 12, 7, 3);
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  rrect(ctx, 28, 69, 9, 8, 2);
  ctx.fill();

  ctx.fillStyle = '#0b1120';
  ctx.beginPath();
  ctx.arc(64, 96, 19, Math.PI, 0);
  ctx.arc(178, 96, 19, Math.PI, 0);
  ctx.fill();
  drawShowroomWheel(ctx, 64, 96, 16, 'alloy');
  drawShowroomWheel(ctx, 178, 96, 16, 'alloy');
}

function drawGallerySuv(ctx: CanvasRenderingContext2D): void {
  // Deep forest-green & graphite modern SUV with roof rails & muscular arches
  // Silver roof rails
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(48, 34);
  ctx.lineTo(140, 34);
  ctx.moveTo(54, 34);
  ctx.lineTo(54, 39);
  ctx.moveTo(132, 34);
  ctx.lineTo(132, 39);
  ctx.stroke();

  const bodyG = ctx.createLinearGradient(0, 36, 0, 96);
  bodyG.addColorStop(0, '#4ade80');
  bodyG.addColorStop(0.26, '#15803d');
  bodyG.addColorStop(0.68, '#166534');
  bodyG.addColorStop(1, '#14532d');
  ctx.fillStyle = bodyG;

  ctx.beginPath();
  ctx.moveTo(28, 88);
  ctx.lineTo(31, 48);
  ctx.quadraticCurveTo(36, 38, 52, 38);
  ctx.lineTo(142, 38);
  ctx.lineTo(166, 58);
  ctx.lineTo(205, 61);
  ctx.quadraticCurveTo(216, 65, 216, 82);
  ctx.lineTo(214, 94);
  ctx.lineTo(28, 94);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Graphite lower body cladding
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(30, 86, 184, 8);

  // Tall 3-pane SUV greenhouse
  drawShowroomWindowPath(ctx, () => {
    ctx.beginPath();
    ctx.moveTo(42, 60);
    ctx.lineTo(48, 43);
    ctx.lineTo(139, 43);
    ctx.lineTo(159, 60);
    ctx.closePath();
  });

  // Pillars
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(76, 42);
  ctx.lineTo(74, 61);
  ctx.moveTo(114, 42);
  ctx.lineTo(114, 61);
  ctx.stroke();

  // Headlight & vertical SUV taillight
  ctx.fillStyle = '#fef9c3';
  rrect(ctx, 202, 65, 12, 8, 3);
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  rrect(ctx, 29, 62, 8, 12, 2);
  ctx.fill();

  // Big wheel arches & SUV tires
  ctx.fillStyle = '#0b1120';
  ctx.beginPath();
  ctx.arc(64, 95, 21.5, Math.PI, 0);
  ctx.arc(178, 95, 21.5, Math.PI, 0);
  ctx.fill();
  drawShowroomWheel(ctx, 64, 95, 18, 'alloy');
  drawShowroomWheel(ctx, 178, 95, 18, 'alloy');
}

function drawGalleryCamper(ctx: CanvasRenderingContext2D): void {
  // Cream & turquoise family camper RV with unmistakable cab-over bunk & awning
  // Roof AC unit
  ctx.fillStyle = '#e2e8f0';
  rrect(ctx, 74, 24, 28, 9, 3);
  ctx.fill();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Main fiberglass RV body + cab-over bunk bulge
  const bodyG = ctx.createLinearGradient(0, 30, 0, 96);
  bodyG.addColorStop(0, '#fcfaf4');
  bodyG.addColorStop(0.55, '#ede4d3');
  bodyG.addColorStop(1, '#c7bca8');
  ctx.fillStyle = bodyG;

  ctx.beginPath();
  ctx.moveTo(24, 92);
  ctx.lineTo(24, 38);
  ctx.quadraticCurveTo(24, 31, 34, 31);
  ctx.lineTo(176, 31);
  ctx.quadraticCurveTo(192, 31, 192, 43);
  ctx.quadraticCurveTo(192, 51, 174, 52);
  ctx.lineTo(194, 64);
  ctx.lineTo(212, 68);
  ctx.quadraticCurveTo(218, 72, 218, 84);
  ctx.lineTo(216, 94);
  ctx.lineTo(24, 94);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(71, 85, 105, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Coastal teal & warm amber camper side graphics
  ctx.fillStyle = '#0d9488';
  ctx.fillRect(26, 70, 146, 10);
  ctx.fillStyle = '#d97706';
  ctx.fillRect(26, 81, 140, 3.5);

  // Rolled awning cassette near roofline
  ctx.fillStyle = '#94a3b8';
  rrect(ctx, 36, 35, 114, 5, 2);
  ctx.fill();

  // Camper side windows + cab windshield
  drawShowroomWindowPath(ctx, () => {
    rrect(ctx, 42, 46, 38, 18, 3);
  });
  drawShowroomWindowPath(ctx, () => {
    rrect(ctx, 92, 46, 32, 18, 3);
  });
  // Camper entry door outline
  ctx.strokeStyle = 'rgba(71, 85, 105, 0.5)';
  ctx.lineWidth = 1.2;
  rrect(ctx, 132, 45, 22, 46, 2);
  ctx.stroke();
  drawShowroomWindowPath(ctx, () => {
    rrect(ctx, 136, 49, 14, 14, 2);
  });
  // Cab window
  drawShowroomWindowPath(ctx, () => {
    ctx.beginPath();
    ctx.moveTo(164, 67);
    ctx.lineTo(164, 52);
    ctx.lineTo(178, 52);
    ctx.lineTo(192, 66);
    ctx.closePath();
  });

  // Rear ladder & chrome bumper
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(21, 38);
  ctx.lineTo(21, 88);
  ctx.stroke();

  // Lights
  ctx.fillStyle = '#fef9c3';
  rrect(ctx, 206, 72, 10, 7, 2);
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  rrect(ctx, 24, 72, 6, 10, 1.5);
  ctx.fill();

  ctx.fillStyle = '#0b1120';
  ctx.beginPath();
  ctx.arc(64, 96, 18.5, Math.PI, 0);
  ctx.arc(182, 96, 18.5, Math.PI, 0);
  ctx.fill();
  drawShowroomWheel(ctx, 64, 96, 15.5, 'alloy');
  drawShowroomWheel(ctx, 182, 96, 15.5, 'alloy');
}

function drawGalleryBeetle(ctx: CanvasRenderingContext2D): void {
  // Iconic rounded sky-blue classic Vosvos with curved fenders & whitewalls!
  const bodyG = ctx.createLinearGradient(0, 36, 0, 96);
  bodyG.addColorStop(0, '#bfdbfe');
  bodyG.addColorStop(0.35, '#60a5fa');
  bodyG.addColorStop(0.78, '#2563eb');
  bodyG.addColorStop(1, '#1e40af');
  ctx.fillStyle = bodyG;

  // Classic continuous domed roof & sloping nose/tail
  ctx.beginPath();
  ctx.moveTo(34, 88);
  ctx.bezierCurveTo(36, 62, 62, 38, 112, 36);
  ctx.bezierCurveTo(146, 36, 162, 54, 174, 62);
  ctx.bezierCurveTo(194, 64, 206, 72, 206, 88);
  ctx.lineTo(204, 94);
  ctx.lineTo(36, 94);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.5)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Iconic rounded windows
  drawShowroomWindowPath(ctx, () => {
    ctx.beginPath();
    ctx.moveTo(64, 64);
    ctx.bezierCurveTo(74, 46, 102, 42, 126, 43);
    ctx.quadraticCurveTo(144, 45, 154, 64);
    ctx.closePath();
  });
  // Door B-pillar
  ctx.strokeStyle = '#3b82f6';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(106, 42);
  ctx.lineTo(106, 65);
  ctx.stroke();

  // Chrome waist trim strip
  ctx.strokeStyle = '#f1f5f9';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(56, 70);
  ctx.lineTo(176, 70);
  ctx.stroke();

  // Prominent curved fenders (rear & front)
  ctx.fillStyle = '#3b82f6';
  ctx.strokeStyle = '#1e3a8a';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(68, 96, 23, Math.PI * 1.02, -0.05);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(174, 96, 23, Math.PI * 1.05, -0.02);
  ctx.fill();
  ctx.stroke();

  // Running board between fenders
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(88, 91, 66, 5);

  // Gleaming chrome bumpers (front & rear)
  ctx.fillStyle = '#e2e8f0';
  rrect(ctx, 200, 82, 14, 7, 3.5);
  ctx.fill();
  rrect(ctx, 26, 82, 14, 7, 3.5);
  ctx.fill();

  // Protruding vintage round chrome headlamp
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.arc(196, 72, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fef9c3';
  ctx.beginPath();
  ctx.arc(198, 72, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  rrect(ctx, 37, 74, 6, 7, 2.5);
  ctx.fill();

  // Classic whitewall tires with chrome hubcaps
  ctx.fillStyle = '#0b1120';
  ctx.beginPath();
  ctx.arc(68, 96, 18.5, Math.PI, 0);
  ctx.arc(174, 96, 18.5, Math.PI, 0);
  ctx.fill();
  drawShowroomWheel(ctx, 68, 96, 16, 'whitewall');
  drawShowroomWheel(ctx, 174, 96, 16, 'whitewall');
}

function drawGallerySupercar(ctx: CanvasRenderingContext2D): void {
  // Low-slung crimson aerodynamic sports supercar with rear carbon wing & side vent
  // Rear carbon GT wing
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(30, 50, 18, 4.5);
  ctx.fillRect(36, 54, 4, 12);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(27, 48, 5, 9);

  // Sculpted low crimson body
  const bodyG = ctx.createLinearGradient(0, 52, 0, 98);
  bodyG.addColorStop(0, '#f87171');
  bodyG.addColorStop(0.32, '#dc2626');
  bodyG.addColorStop(0.75, '#991b1b');
  bodyG.addColorStop(1, '#450a0a');
  ctx.fillStyle = bodyG;

  ctx.beginPath();
  ctx.moveTo(24, 90);
  ctx.lineTo(27, 68);
  ctx.lineTo(66, 62);
  ctx.quadraticCurveTo(96, 48, 126, 49);
  ctx.lineTo(166, 64);
  ctx.quadraticCurveTo(206, 68, 220, 82);
  ctx.lineTo(218, 95);
  ctx.lineTo(24, 95);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(69, 10, 10, 0.7)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Carbon lower splitter & side skirt
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(26, 91, 192, 5);

  // Aerodynamic teardrop side glass
  drawShowroomWindowPath(ctx, () => {
    ctx.beginPath();
    ctx.moveTo(86, 65);
    ctx.quadraticCurveTo(106, 51, 128, 53);
    ctx.lineTo(156, 66);
    ctx.closePath();
  });

  // Dramatic dark carbon side intake scoop
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.moveTo(82, 70);
  ctx.lineTo(108, 70);
  ctx.lineTo(96, 86);
  ctx.lineTo(78, 84);
  ctx.closePath();
  ctx.fill();

  // Sharp swept LED headlamp & crimson tail
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.moveTo(192, 73);
  ctx.lineTo(212, 77);
  ctx.lineTo(204, 81);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  rrect(ctx, 25, 70, 10, 5, 2);
  ctx.fill();

  // Low-profile forged dark rims
  ctx.fillStyle = '#020617';
  ctx.beginPath();
  ctx.arc(62, 95, 19.5, Math.PI, 0);
  ctx.arc(182, 95, 19.5, Math.PI, 0);
  ctx.fill();
  drawShowroomWheel(ctx, 62, 95, 16.5, 'alloy');
  drawShowroomWheel(ctx, 182, 95, 16.5, 'alloy');
}

function drawGalleryRally(ctx: CanvasRenderingContext2D): void {
  // Cobalt-blue & white racing rally hatchback with gold wheels, light pod & spoiler
  // Big rear hatchback rally wing
  ctx.fillStyle = '#1e3a8a';
  ctx.beginPath();
  ctx.moveTo(28, 42);
  ctx.lineTo(48, 40);
  ctx.lineTo(44, 52);
  ctx.lineTo(30, 50);
  ctx.closePath();
  ctx.fill();

  const bodyG = ctx.createLinearGradient(0, 42, 0, 96);
  bodyG.addColorStop(0, '#60a5fa');
  bodyG.addColorStop(0.35, '#2563eb');
  bodyG.addColorStop(0.8, '#1d4ed8');
  bodyG.addColorStop(1, '#1e3a8a');
  ctx.fillStyle = bodyG;

  ctx.beginPath();
  ctx.moveTo(30, 92);
  ctx.lineTo(34, 56);
  ctx.lineTo(54, 42);
  ctx.lineTo(132, 42);
  ctx.lineTo(160, 60);
  ctx.lineTo(204, 65);
  ctx.quadraticCurveTo(214, 70, 214, 84);
  ctx.lineTo(212, 95);
  ctx.lineTo(30, 95);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // White & championship gold diagonal rally livery flash
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(30, 92);
  ctx.lineTo(34, 56);
  ctx.lineTo(160, 60);
  ctx.lineTo(212, 95);
  ctx.lineTo(30, 95);
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.moveTo(46, 95);
  ctx.lineTo(86, 62);
  ctx.lineTo(106, 62);
  ctx.lineTo(66, 95);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#eab308';
  ctx.beginPath();
  ctx.moveTo(68, 95);
  ctx.lineTo(108, 62);
  ctx.lineTo(120, 62);
  ctx.lineTo(80, 95);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Hood scoop & roof air vent
  ctx.fillStyle = '#0f172a';
  rrect(ctx, 168, 58, 16, 4.5, 2);
  ctx.fill();
  ctx.fillStyle = '#f8fafc';
  rrect(ctx, 108, 39, 14, 4, 2);
  ctx.fill();

  drawShowroomWindowPath(ctx, () => {
    ctx.beginPath();
    ctx.moveTo(48, 61);
    ctx.lineTo(58, 46);
    ctx.lineTo(128, 46);
    ctx.lineTo(152, 62);
    ctx.closePath();
  });

  // Front rally spotlight pod cluster
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.arc(210, 66, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fef9c3';
  ctx.beginPath();
  ctx.arc(212, 66, 3.2, 0, Math.PI * 2);
  ctx.fill();

  // Red mudflaps behind wheels
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(42, 90, 5, 11);
  ctx.fillRect(156, 90, 5, 11);

  // Gold rally alloy wheels!
  ctx.fillStyle = '#0b1120';
  ctx.beginPath();
  ctx.arc(64, 96, 19.5, Math.PI, 0);
  ctx.arc(178, 96, 19.5, Math.PI, 0);
  ctx.fill();
  drawShowroomWheel(ctx, 64, 96, 16.5, 'gold');
  drawShowroomWheel(ctx, 178, 96, 16.5, 'gold');
}

function drawGalleryLimousine(ctx: CanvasRenderingContext2D): void {
  // Sleek stretched obsidian-black executive limousine spanning wide wheelbase
  const bodyG = ctx.createLinearGradient(0, 44, 0, 98);
  bodyG.addColorStop(0, '#64748b');
  bodyG.addColorStop(0.24, '#334155');
  bodyG.addColorStop(0.55, '#0f172a');
  bodyG.addColorStop(1, '#020617');
  ctx.fillStyle = bodyG;

  ctx.beginPath();
  ctx.moveTo(12, 88);
  ctx.lineTo(14, 70);
  ctx.quadraticCurveTo(18, 63, 38, 62);
  ctx.lineTo(56, 46);
  ctx.lineTo(164, 46);
  ctx.lineTo(188, 63);
  ctx.lineTo(220, 67);
  ctx.quadraticCurveTo(228, 70, 228, 84);
  ctx.lineTo(226, 95);
  ctx.lineTo(14, 95);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Chrome waist & lower rocker trim strips
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(22, 91);
  ctx.lineTo(220, 91);
  ctx.stroke();

  // Stretched dark privacy greenhouse
  drawShowroomWindowPath(ctx, () => {
    ctx.beginPath();
    ctx.moveTo(46, 63);
    ctx.lineTo(60, 49.5);
    ctx.lineTo(160, 49.5);
    ctx.lineTo(180, 63);
    ctx.closePath();
  });

  // Brushed chrome B & C executive pillar dividers
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(88, 49, 5, 15);
  ctx.fillRect(132, 49, 5, 15);

  // Subtle specular roofline shine
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(58, 47.5);
  ctx.lineTo(162, 47.5);
  ctx.stroke();

  // Headlight & taillight
  ctx.fillStyle = '#f8fafc';
  rrect(ctx, 215, 70, 11, 6, 2.5);
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  rrect(ctx, 13, 70, 9, 6.5, 2);
  ctx.fill();

  // Stretched executive wheelbase wheels
  ctx.fillStyle = '#020617';
  ctx.beginPath();
  ctx.arc(48, 96, 17.5, Math.PI, 0);
  ctx.arc(194, 96, 17.5, Math.PI, 0);
  ctx.fill();
  drawShowroomWheel(ctx, 48, 96, 14.5, 'alloy');
  drawShowroomWheel(ctx, 194, 96, 14.5, 'alloy');
}

function drawGalleryVan(ctx: CanvasRenderingContext2D): void {
  // Clean white & navy commercial cargo van with roof rack & sliding door seam
  // Roof utility rack
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(34, 29);
  ctx.lineTo(154, 29);
  for (const rx of [44, 86, 128, 148]) {
    ctx.moveTo(rx, 29);
    ctx.lineTo(rx, 35);
  }
  ctx.stroke();

  const bodyG = ctx.createLinearGradient(0, 34, 0, 96);
  bodyG.addColorStop(0, '#ffffff');
  bodyG.addColorStop(0.55, '#e2e8f0');
  bodyG.addColorStop(1, '#94a3b8');
  ctx.fillStyle = bodyG;

  ctx.beginPath();
  ctx.moveTo(26, 93);
  ctx.lineTo(26, 40);
  ctx.quadraticCurveTo(26, 34, 34, 34);
  ctx.lineTo(160, 34);
  ctx.lineTo(186, 58);
  ctx.lineTo(210, 64);
  ctx.quadraticCurveTo(216, 68, 216, 84);
  ctx.lineTo(214, 95);
  ctx.lineTo(26, 95);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(51, 65, 85, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Navy lower commercial stripe
  ctx.fillStyle = '#1e3a5f';
  ctx.fillRect(28, 76, 186, 9);

  // Front cab window
  drawShowroomWindowPath(ctx, () => {
    ctx.beginPath();
    ctx.moveTo(148, 62);
    ctx.lineTo(148, 40);
    ctx.lineTo(158, 40);
    ctx.lineTo(180, 60);
    ctx.closePath();
  });

  // Sliding cargo door seam & rail track
  ctx.strokeStyle = 'rgba(51, 65, 85, 0.45)';
  ctx.lineWidth = 1.3;
  ctx.strokeRect(86, 40, 56, 50);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(42, 65);
  ctx.lineTo(86, 65);
  ctx.stroke();

  // Lights
  ctx.fillStyle = '#fef9c3';
  rrect(ctx, 204, 68, 10, 8, 2);
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  rrect(ctx, 26, 64, 6, 14, 2);
  ctx.fill();

  ctx.fillStyle = '#0b1120';
  ctx.beginPath();
  ctx.arc(64, 96, 19, Math.PI, 0);
  ctx.arc(182, 96, 19, Math.PI, 0);
  ctx.fill();
  drawShowroomWheel(ctx, 64, 96, 16, 'heavy');
  drawShowroomWheel(ctx, 182, 96, 16, 'heavy');
}

function drawGalleryTir(ctx: CanvasRenderingContext2D): void {
  // Full Turkish highway semi-truck tractor + gleaming white/red logistics trailer!
  // Hitch chassis beam connecting trailer & tractor
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(16, 86, 208, 9);

  // Gleaming white logistics semi-trailer (left)
  const trlG = ctx.createLinearGradient(0, 22, 0, 88);
  trlG.addColorStop(0, '#ffffff');
  trlG.addColorStop(0.65, '#e2e8f0');
  trlG.addColorStop(1, '#cbd5e1');
  ctx.fillStyle = trlG;
  rrect(ctx, 12, 24, 148, 63, 3);
  ctx.fill();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Vertical trailer panel seams
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.22)';
  ctx.lineWidth = 1;
  for (let px = 34; px < 156; px += 22) {
    ctx.beginPath();
    ctx.moveTo(px, 26);
    ctx.lineTo(px, 85);
    ctx.stroke();
  }

  // Signature red/navy/gold Turkish logistics freight livery
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(14, 56, 144, 11);
  ctx.fillStyle = '#1e3a5f';
  ctx.fillRect(14, 68, 144, 6);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(14, 53, 144, 2.5);

  // Trailer under-guard & landing gear
  ctx.fillStyle = '#475569';
  ctx.fillRect(88, 86, 40, 6);

  // Semi-truck tractor cab (right)
  const cabG = ctx.createLinearGradient(166, 28, 226, 92);
  cabG.addColorStop(0, '#f8fafc');
  cabG.addColorStop(0.35, '#94a3b8');
  cabG.addColorStop(0.8, '#475569');
  cabG.addColorStop(1, '#1e293b');
  ctx.fillStyle = cabG;

  ctx.beginPath();
  ctx.moveTo(166, 89);
  ctx.lineTo(166, 36);
  ctx.quadraticCurveTo(176, 26, 204, 34);
  ctx.lineTo(222, 42);
  ctx.quadraticCurveTo(228, 52, 228, 72);
  ctx.lineTo(226, 92);
  ctx.lineTo(166, 92);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Crimson cab roof wind deflector trim
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.moveTo(166, 36);
  ctx.quadraticCurveTo(178, 26, 202, 34);
  ctx.lineTo(200, 41);
  ctx.lineTo(166, 41);
  ctx.closePath();
  ctx.fill();

  // Cab side & front windshield glass
  drawShowroomWindowPath(ctx, () => {
    ctx.beginPath();
    ctx.moveTo(186, 62);
    ctx.lineTo(186, 43);
    ctx.lineTo(214, 43);
    ctx.lineTo(222, 62);
    ctx.closePath();
  });

  // Chrome vertical exhaust stack & fuel tank
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(161, 30, 3.5, 50);
  rrect(ctx, 168, 84, 18, 9, 2);
  ctx.fill();

  // Front grille bars & headlight
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(218, 66, 8, 14);
  ctx.fillStyle = '#fef9c3';
  rrect(ctx, 218, 82, 8, 5, 1.5);
  ctx.fill();

  // Multi-axle heavy TIR wheels (3 trailer tandem + tractor drive + steer!)
  for (const wx of [34, 58, 82, 174, 210]) {
    drawShowroomWheel(ctx, wx, 98, 12.5, 'heavy');
  }
}

function drawGalleryEvSedan(ctx: CanvasRenderingContext2D): void {
  // Pearl-white aerodynamic electric fastback sedan with subtle emerald trim & aero wheels
  const bodyG = ctx.createLinearGradient(0, 44, 0, 96);
  bodyG.addColorStop(0, '#ffffff');
  bodyG.addColorStop(0.45, '#f1f5f9');
  bodyG.addColorStop(0.85, '#cbd5e1');
  bodyG.addColorStop(1, '#64748b');
  ctx.fillStyle = bodyG;

  ctx.beginPath();
  ctx.moveTo(26, 88);
  ctx.lineTo(27, 70);
  ctx.quadraticCurveTo(46, 56, 78, 43);
  ctx.quadraticCurveTo(116, 38, 144, 46);
  ctx.lineTo(172, 62);
  ctx.quadraticCurveTo(206, 66, 216, 79);
  ctx.lineTo(214, 95);
  ctx.lineTo(28, 95);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(71, 85, 105, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Subtle emerald EV lower rocker accent stripe
  ctx.fillStyle = '#10b981';
  ctx.fillRect(82, 89, 76, 3.2);

  // Sweeping aerodynamic fastback glass
  drawShowroomWindowPath(ctx, () => {
    ctx.beginPath();
    ctx.moveTo(56, 63);
    ctx.quadraticCurveTo(84, 44, 138, 48);
    ctx.lineTo(164, 63);
    ctx.closePath();
  });

  // Flush door handles
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(86, 69, 8, 2);
  ctx.fillRect(122, 69, 8, 2);

  // Sleek LED light bar headlamp & tail
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.moveTo(196, 71);
  ctx.lineTo(213, 75);
  ctx.lineTo(207, 78);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  rrect(ctx, 27, 68, 11, 5, 2);
  ctx.fill();

  ctx.fillStyle = '#0b1120';
  ctx.beginPath();
  ctx.arc(64, 96, 19, Math.PI, 0);
  ctx.arc(178, 96, 19, Math.PI, 0);
  ctx.fill();
  drawShowroomWheel(ctx, 64, 96, 16, 'aero');
  drawShowroomWheel(ctx, 178, 96, 16, 'aero');
}

function drawGalleryEvSuv(ctx: CanvasRenderingContext2D): void {
  // Ice-blue modern electric crossover SUV with panoramic black roof & emerald charge badge
  const bodyG = ctx.createLinearGradient(0, 38, 0, 96);
  bodyG.addColorStop(0, '#e0f2fe');
  bodyG.addColorStop(0.35, '#7dd3fc');
  bodyG.addColorStop(0.75, '#0284c7');
  bodyG.addColorStop(1, '#0c4a6e');
  ctx.fillStyle = bodyG;

  ctx.beginPath();
  ctx.moveTo(28, 90);
  ctx.lineTo(31, 54);
  ctx.quadraticCurveTo(40, 39, 58, 39);
  ctx.lineTo(142, 39);
  ctx.lineTo(168, 58);
  ctx.quadraticCurveTo(206, 61, 216, 74);
  ctx.lineTo(214, 94);
  ctx.lineTo(28, 94);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(12, 74, 110, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Contrasting dark panoramic glass roof cap
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.moveTo(50, 42);
  ctx.lineTo(144, 42);
  ctx.lineTo(148, 46);
  ctx.lineTo(46, 46);
  ctx.closePath();
  ctx.fill();

  // Crossover greenhouse
  drawShowroomWindowPath(ctx, () => {
    ctx.beginPath();
    ctx.moveTo(46, 61);
    ctx.lineTo(56, 46);
    ctx.lineTo(140, 46);
    ctx.lineTo(160, 61);
    ctx.closePath();
  });

  // Subtle emerald EV charge port badge & lower trim
  ctx.fillStyle = '#10b981';
  rrect(ctx, 152, 68, 10, 5, 2);
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(30, 88, 182, 6);

  // Lights
  ctx.fillStyle = '#f8fafc';
  rrect(ctx, 200, 66, 13, 6, 3);
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  rrect(ctx, 29, 63, 9, 8, 2);
  ctx.fill();

  ctx.fillStyle = '#0b1120';
  ctx.beginPath();
  ctx.arc(64, 95, 21, Math.PI, 0);
  ctx.arc(178, 95, 21, Math.PI, 0);
  ctx.fill();
  drawShowroomWheel(ctx, 64, 95, 17.5, 'aero');
  drawShowroomWheel(ctx, 178, 95, 17.5, 'aero');
}

function drawGallerySupplyTruck(ctx: CanvasRenderingContext2D): void {
  // White & amber box logistics delivery truck with refrigeration unit
  // Chassis bar
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(22, 86, 194, 8);

  // Tall insulated white cargo box
  const boxG = ctx.createLinearGradient(0, 22, 0, 88);
  boxG.addColorStop(0, '#ffffff');
  boxG.addColorStop(0.6, '#e2e8f0');
  boxG.addColorStop(1, '#cbd5e1');
  ctx.fillStyle = boxG;
  rrect(ctx, 22, 24, 132, 64, 3);
  ctx.fill();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Top-front refrigeration unit pod
  ctx.fillStyle = '#e2e8f0';
  rrect(ctx, 146, 26, 14, 18, 3);
  ctx.fill();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Amber & navy logistics side livery
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(24, 58, 128, 12);
  ctx.fillStyle = '#1e3a5f';
  ctx.fillRect(24, 71, 128, 5);

  // Rear steel liftgate step
  ctx.fillStyle = '#475569';
  ctx.fillRect(16, 82, 8, 9);

  // Forward-control agile delivery cab
  const cabG = ctx.createLinearGradient(160, 42, 220, 92);
  cabG.addColorStop(0, '#ffffff');
  cabG.addColorStop(0.65, '#e2e8f0');
  cabG.addColorStop(1, '#94a3b8');
  ctx.fillStyle = cabG;

  ctx.beginPath();
  ctx.moveTo(160, 90);
  ctx.lineTo(160, 42);
  ctx.lineTo(194, 42);
  ctx.quadraticCurveTo(212, 46, 218, 68);
  ctx.lineTo(218, 92);
  ctx.lineTo(160, 92);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Amber front bumper accent
  ctx.fillStyle = '#f59e0b';
  rrect(ctx, 206, 82, 13, 9, 2);
  ctx.fill();

  // Cab window
  drawShowroomWindowPath(ctx, () => {
    ctx.beginPath();
    ctx.moveTo(172, 68);
    ctx.lineTo(172, 47);
    ctx.lineTo(196, 47);
    ctx.lineTo(210, 68);
    ctx.closePath();
  });

  // Headlight
  ctx.fillStyle = '#fef9c3';
  rrect(ctx, 210, 72, 8, 6, 2);
  ctx.fill();

  ctx.fillStyle = '#0b1120';
  ctx.beginPath();
  ctx.arc(62, 95, 19, Math.PI, 0);
  ctx.arc(186, 95, 19, Math.PI, 0);
  ctx.fill();
  drawShowroomWheel(ctx, 62, 95, 16, 'heavy');
  drawShowroomWheel(ctx, 186, 95, 16, 'heavy');
}

function drawGalleryMotorcycle(ctx: CanvasRenderingContext2D): void {
  // Detailed touring cruiser motorcycle in side profile!
  // Rear & front spoked wheels
  drawShowroomWheel(ctx, 60, 92, 22, 'spoke');
  drawShowroomWheel(ctx, 182, 92, 22, 'spoke');

  // Swingarm & frame chassis
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(60, 92);
  ctx.lineTo(106, 84);
  ctx.lineTo(148, 52);
  ctx.lineTo(142, 86);
  ctx.lineTo(106, 84);
  ctx.stroke();

  // Silver air-cooled V-twin engine block with cooling fins
  ctx.fillStyle = '#94a3b8';
  rrect(ctx, 102, 66, 36, 24, 5);
  ctx.fill();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.2;
  for (let fy = 70; fy <= 86; fy += 4) {
    ctx.beginPath();
    ctx.moveTo(105, fy);
    ctx.lineTo(135, fy);
    ctx.stroke();
  }

  // Twin gleaming chrome exhaust pipes
  const exG = ctx.createLinearGradient(0, 84, 0, 98);
  exG.addColorStop(0, '#ffffff');
  exG.addColorStop(0.5, '#cbd5e1');
  exG.addColorStop(1, '#64748b');
  ctx.fillStyle = exG;
  rrect(ctx, 56, 85, 62, 7.5, 3.5);
  ctx.fill();
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Sloped chrome telescopic front fork
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(150, 44);
  ctx.lineTo(182, 92);
  ctx.stroke();
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(152, 43);
  ctx.lineTo(184, 91);
  ctx.stroke();

  // Curved fenders over wheels
  ctx.strokeStyle = '#991b1b';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(60, 92, 24, Math.PI * 1.15, Math.PI * 1.82);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(182, 92, 24, Math.PI * 1.12, Math.PI * 1.72);
  ctx.stroke();

  // Rear dark leather saddlebag
  ctx.fillStyle = '#1e293b';
  rrect(ctx, 44, 65, 30, 19, 4);
  ctx.fill();
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Stepped leather cruiser seat
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.moveTo(58, 63);
  ctx.quadraticCurveTo(84, 63, 98, 70);
  ctx.lineTo(114, 68);
  ctx.lineTo(110, 74);
  ctx.lineTo(62, 71);
  ctx.closePath();
  ctx.fill();

  // Sculpted metallic crimson teardrop fuel tank
  const tankG = ctx.createLinearGradient(0, 48, 0, 70);
  tankG.addColorStop(0, '#f87171');
  tankG.addColorStop(0.45, '#b91c1c');
  tankG.addColorStop(1, '#450a0a');
  ctx.fillStyle = tankG;
  ctx.beginPath();
  ctx.moveTo(106, 66);
  ctx.quadraticCurveTo(122, 46, 152, 52);
  ctx.quadraticCurveTo(154, 65, 134, 69);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Touring windshield fairing, handlebars & round chrome headlamp
  ctx.fillStyle = 'rgba(147, 197, 253, 0.55)';
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(154, 48);
  ctx.quadraticCurveTo(164, 30, 174, 30);
  ctx.lineTo(170, 52);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Handlebars
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(148, 44);
  ctx.lineTo(136, 40);
  ctx.stroke();

  // Round headlamp
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.arc(169, 55, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fef9c3';
  ctx.beginPath();
  ctx.arc(171.5, 55, 4.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawGalleryClassicClub(ctx: CanvasRenderingContext2D): void {
  // Vintage 1960s pastel-turquoise convertible roadster with tan seats, chrome & whitewalls!
  // Open cockpit tan-leather seats peeking above waist
  ctx.fillStyle = '#b45309';
  rrect(ctx, 84, 54, 24, 18, 6);
  ctx.fill();
  ctx.fillStyle = '#d97706';
  rrect(ctx, 88, 56, 16, 14, 4);
  ctx.fill();
  // Steering wheel rim peeking above dashboard
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(132, 66);
  ctx.lineTo(124, 54);
  ctx.stroke();

  // Folded cream convertible soft-top boot behind cockpit
  ctx.fillStyle = '#f5f0e1';
  rrect(ctx, 64, 57, 22, 11, 5);
  ctx.fill();
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Raked chrome-framed vintage windshield
  ctx.fillStyle = 'rgba(186, 230, 253, 0.58)';
  ctx.strokeStyle = '#f1f5f9';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(136, 65);
  ctx.lineTo(124, 45);
  ctx.lineTo(132, 45);
  ctx.lineTo(148, 65);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Sculpted 1960s roadster body (pastel mint/turquoise)
  const bodyG = ctx.createLinearGradient(0, 62, 0, 96);
  bodyG.addColorStop(0, '#99f6e4');
  bodyG.addColorStop(0.4, '#2dd4bf');
  bodyG.addColorStop(0.82, '#0d9488');
  bodyG.addColorStop(1, '#115e59');
  ctx.fillStyle = bodyG;

  ctx.beginPath();
  ctx.moveTo(26, 88);
  ctx.lineTo(28, 66);
  ctx.quadraticCurveTo(46, 62, 74, 64);
  ctx.lineTo(144, 65);
  ctx.quadraticCurveTo(184, 62, 206, 67);
  ctx.quadraticCurveTo(214, 72, 214, 86);
  ctx.lineTo(212, 95);
  ctx.lineTo(28, 95);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(17, 94, 89, 0.6)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Cream vintage side cove accent with chrome spear
  ctx.fillStyle = '#fefce8';
  rrect(ctx, 108, 72, 62, 12, 5);
  ctx.fill();
  ctx.strokeStyle = '#f1f5f9';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(32, 74);
  ctx.lineTo(206, 74);
  ctx.stroke();

  // Chrome bumpers
  ctx.fillStyle = '#e2e8f0';
  rrect(ctx, 205, 83, 14, 7.5, 3.5);
  ctx.fill();
  rrect(ctx, 21, 83, 14, 7.5, 3.5);
  ctx.fill();

  // Round vintage headlamp & finned taillight
  ctx.fillStyle = '#fef9c3';
  ctx.beginPath();
  ctx.arc(209, 72, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  rrect(ctx, 27, 68, 7, 8, 2);
  ctx.fill();

  // Classic whitewall tires with chrome dish hubcaps!
  ctx.fillStyle = '#0b1120';
  ctx.beginPath();
  ctx.arc(64, 96, 19, Math.PI, 0);
  ctx.arc(178, 96, 19, Math.PI, 0);
  ctx.fill();
  drawShowroomWheel(ctx, 64, 96, 16, 'whitewall');
  drawShowroomWheel(ctx, 178, 96, 16, 'whitewall');
}

function drawGalleryHelicopter(ctx: CanvasRenderingContext2D): void {
  // Sleek pearl-white & executive-navy VIP twin-turbine helicopter in side showroom profile!
  // Wide swept dark-carbon main rotor blades with yellow tips
  ctx.fillStyle = '#1e293b';
  rrect(ctx, 42, 22, 176, 4.5, 2);
  ctx.fill();
  ctx.fillStyle = '#eab308';
  ctx.fillRect(42, 22, 9, 4.5);
  ctx.fillRect(209, 22, 9, 4.5);

  // Rotor mast & swashplate
  ctx.fillStyle = '#475569';
  ctx.fillRect(126, 26, 8, 14);
  ctx.fillStyle = '#cbd5e1';
  rrect(ctx, 121, 20, 18, 7, 2.5);
  ctx.fill();

  // Tubular dark-titanium landing skids & struts
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.moveTo(92, 102);
  ctx.lineTo(188, 102);
  ctx.quadraticCurveTo(197, 102, 201, 95);
  ctx.moveTo(116, 84);
  ctx.lineTo(110, 102);
  ctx.moveTo(164, 84);
  ctx.lineTo(170, 102);
  ctx.stroke();

  // Swept tail fin & anti-torque tail rotor (left)
  ctx.fillStyle = '#1e3a5f';
  ctx.beginPath();
  ctx.moveTo(22, 58);
  ctx.lineTo(36, 30);
  ctx.lineTo(48, 32);
  ctx.lineTo(42, 62);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d4a359';
  ctx.fillRect(33, 36, 10, 3);

  // Tapered tail boom
  const boomG = ctx.createLinearGradient(0, 50, 0, 68);
  boomG.addColorStop(0, '#ffffff');
  boomG.addColorStop(0.6, '#e2e8f0');
  boomG.addColorStop(1, '#1e3a5f');
  ctx.fillStyle = boomG;
  ctx.beginPath();
  ctx.moveTo(30, 54);
  ctx.lineTo(106, 48);
  ctx.lineTo(106, 68);
  ctx.lineTo(30, 61);
  ctx.closePath();
  ctx.fill();

  // Tail rotor disc & blades
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.65)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(28, 48, 11, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(28, 38);
  ctx.lineTo(28, 58);
  ctx.moveTo(18, 48);
  ctx.lineTo(38, 48);
  ctx.stroke();

  // Twin-turbine top engine cowling & steel exhaust nozzle
  ctx.fillStyle = '#cbd5e1';
  rrect(ctx, 102, 37, 56, 14, 6);
  ctx.fill();
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = '#334155';
  rrect(ctx, 94, 41, 10, 6, 2);
  ctx.fill();

  // Sculpted VIP Pearl-White & Executive Navy Fuselage
  const hullG = ctx.createLinearGradient(0, 44, 0, 88);
  hullG.addColorStop(0, '#ffffff');
  hullG.addColorStop(0.55, '#f1f5f9');
  hullG.addColorStop(0.76, '#1e3a5f');
  hullG.addColorStop(1, '#0f172a');
  ctx.fillStyle = hullG;

  ctx.beginPath();
  ctx.moveTo(96, 64);
  ctx.bezierCurveTo(96, 46, 134, 42, 166, 46);
  ctx.bezierCurveTo(196, 50, 214, 64, 214, 76);
  ctx.quadraticCurveTo(214, 88, 190, 88);
  ctx.lineTo(116, 88);
  ctx.quadraticCurveTo(96, 88, 96, 64);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Champagne-gold executive cheatline stripe
  ctx.strokeStyle = '#d4a359';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(36, 58);
  ctx.lineTo(100, 72);
  ctx.lineTo(206, 72);
  ctx.stroke();

  // Tinted panoramic cockpit & VIP cabin windows
  drawShowroomWindowPath(ctx, () => {
    ctx.beginPath();
    ctx.moveTo(166, 68);
    ctx.lineTo(166, 49);
    ctx.quadraticCurveTo(192, 51, 206, 68);
    ctx.closePath();
  });
  drawShowroomWindowPath(ctx, () => {
    rrect(ctx, 134, 51, 26, 16, 3);
  });
  drawShowroomWindowPath(ctx, () => {
    rrect(ctx, 110, 52, 19, 15, 3);
  });
}

const GALLERY_PAINTERS: Record<GalleryVehicleId, (ctx: CanvasRenderingContext2D) => void> = {
  sedan: drawGallerySedan,
  taxi: drawGalleryTaxi,
  suv: drawGallerySuv,
  camper: drawGalleryCamper,
  beetle: drawGalleryBeetle,
  supercar: drawGallerySupercar,
  rally: drawGalleryRally,
  limousine: drawGalleryLimousine,
  van: drawGalleryVan,
  tir: drawGalleryTir,
  ev_sedan: drawGalleryEvSedan,
  ev_suv: drawGalleryEvSuv,
  supply_truck: drawGallerySupplyTruck,
  motorcycle: drawGalleryMotorcycle,
  classic_club: drawGalleryClassicClub,
  helicopter: drawGalleryHelicopter,
};

const modelImages = new Map<string, HTMLCanvasElement>();
export function registerCatalogModel(id: string, source: HTMLCanvasElement): void {
  modelImages.set(id, source);
  catalogPreviewCache.delete(id + ':1');
  catalogPreviewCache.delete(id + ':0');
}

export function getVehicleCatalogPreviewDataUrl(id: string, locked: boolean): string {
  const cacheKey = `${id}:${locked ? '1' : '0'}`;
  const cached = catalogPreviewCache.get(cacheKey);
  if (cached !== undefined) return cached;

  if (typeof document === 'undefined') return '';

  const PREVIEW_SCALE = 2;
  const outCanvas = document.createElement('canvas');
  outCanvas.width = GALLERY_W * PREVIEW_SCALE;
  outCanvas.height = GALLERY_H * PREVIEW_SCALE;
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) return '';

  outCtx.scale(PREVIEW_SCALE, PREVIEW_SCALE);
  outCtx.imageSmoothingEnabled = true;
  outCtx.imageSmoothingQuality = 'high';
  outCtx.lineJoin = 'round';
  outCtx.lineCap = 'round';

  // Soft studio ground pedestal shadow
  if (id === 'helicopter') {
    drawShowroomShadow(outCtx, 136, 108, 78, 12);
  } else if (id === 'tir') {
    drawShowroomShadow(outCtx, 120, 111, 104, 12);
  } else if (id === 'limousine') {
    drawShowroomShadow(outCtx, 120, 111, 102, 11);
  } else if (id === 'motorcycle') {
    drawShowroomShadow(outCtx, 120, 114, 78, 10);
  } else {
    drawShowroomShadow(outCtx, 120, 112, 92, 11);
  }

  const model = modelImages.get(id);
  const painter = GALLERY_PAINTERS[id as GalleryVehicleId] ?? ((ctx: CanvasRenderingContext2D) => {
    if (!model) return;
    const ratio = Number(model.width) / Number(model.height);
    const width = Math.min(210, 100 * ratio);
    ctx.drawImage(model, (GALLERY_W - width) / 2, 110 - width / ratio, width, width / ratio);
  });

  if (!locked) {
    painter(outCtx);
  } else {
    // Render exact vehicle onto offscreen scratch layer, then silhouette-fill in cool dark slate
    const scratch = document.createElement('canvas');
    scratch.width = GALLERY_W * PREVIEW_SCALE;
    scratch.height = GALLERY_H * PREVIEW_SCALE;
    const sCtx = scratch.getContext('2d');
    if (sCtx) {
      sCtx.scale(PREVIEW_SCALE, PREVIEW_SCALE);
      sCtx.imageSmoothingEnabled = true;
      sCtx.imageSmoothingQuality = 'high';
      sCtx.lineJoin = 'round';
      sCtx.lineCap = 'round';

      painter(sCtx);

      // Replace vehicle pixels cleanly with refined cool dark slate vertical gradient
      sCtx.globalCompositeOperation = 'source-in';
      const silG = sCtx.createLinearGradient(0, 20, 0, 112);
      silG.addColorStop(0, '#475569');
      silG.addColorStop(0.45, '#334155');
      silG.addColorStop(1, '#1e293b');
      sCtx.fillStyle = silG;
      sCtx.fillRect(0, 0, GALLERY_W, GALLERY_H);

      // Soft top-left studio rim sheen clipped inside silhouette
      sCtx.globalCompositeOperation = 'source-atop';
      const rimG = sCtx.createLinearGradient(0, 18, 0, 62);
      rimG.addColorStop(0, 'rgba(203, 213, 225, 0.28)');
      rimG.addColorStop(1, 'rgba(203, 213, 225, 0)');
      sCtx.fillStyle = rimG;
      sCtx.fillRect(0, 0, GALLERY_W, 66);

      outCtx.drawImage(scratch, 0, 0, GALLERY_W, GALLERY_H);
    }
  }

  const dataUrl = outCanvas.toDataURL('image/png');
  catalogPreviewCache.set(cacheKey, dataUrl);
  return dataUrl;
}
