import Phaser from 'phaser';

/**
 * Petrol Ofisi Tycoon v19.0 — 2.5D Hospitality Complex, New Rare Vehicles
 * & Illustrated 16-Vehicle Showroom Gallery Renderer.
 *
 * Architectural language: grounded Turkish highway realism (warm travertine,
 * brushed steel, terracotta & slate roofs, cedar timber, soft multi-layer AO
 * shadows from top-left sun, warm practical golden interior glow at night).
 * All top-down vehicles face +X (East / 0 rad) to align cleanly with Phaser paths.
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

// ============================================================================
// 1. SHARED CANVAS & ARCHITECTURAL PRIMITIVES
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
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, w, h);
  if (!tex) return;
  const ctx = tex.getContext();
  ctx.clearRect(0, 0, w, h);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  draw(ctx, w, h);
  tex.refresh();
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

function drawMultiLayerShadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  dx = 7,
  dy = 9,
  strength = 1
): void {
  ctx.save();
  // Broad directional daylight shadow (sun from top-left)
  ctx.fillStyle = `rgba(15, 23, 42, ${(0.13 * strength).toFixed(3)})`;
  rrect(ctx, x + dx, y + dy, w, h, r + 2);
  ctx.fill();
  // Tighter ambient occlusion contact shadow
  ctx.fillStyle = `rgba(15, 23, 42, ${(0.21 * strength).toFixed(3)})`;
  rrect(ctx, x + Math.max(2, dx * 0.36), y + Math.max(2.5, dy * 0.38), w, h, r);
  ctx.fill();
  ctx.restore();
}

function drawSpeckleTexture(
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
    const size = 1 + rand() * 1.8;
    ctx.fillStyle = colors[Math.floor(rand() * colors.length)];
    ctx.fillRect(gx, gy, size, size * (0.7 + rand() * 0.5));
  }
  ctx.restore();
}

function drawConcretePad(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  seed: number,
  warm = true
): void {
  ctx.save();
  // Subtle perimeter shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
  rrect(ctx, x + 2, y + 3, w, h, r);
  ctx.fill();

  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  if (warm) {
    grad.addColorStop(0, '#ddd6cb');
    grad.addColorStop(0.55, '#cfc7ba');
    grad.addColorStop(1, '#beb5a7');
  } else {
    grad.addColorStop(0, '#d6dce3');
    grad.addColorStop(0.55, '#c5cdd7');
    grad.addColorStop(1, '#b3bcc8');
  }
  ctx.fillStyle = grad;
  rrect(ctx, x, y, w, h, r);
  ctx.fill();

  ctx.save();
  rrect(ctx, x, y, w, h, r);
  ctx.clip();
  drawSpeckleTexture(
    ctx,
    x,
    y,
    w,
    h,
    seed,
    Math.floor((w * h) / 220),
    ['rgba(255,255,255,0.22)', 'rgba(71,85,105,0.12)', 'rgba(120,113,108,0.12)']
  );

  // Concrete slab expansion joints
  ctx.strokeStyle = 'rgba(71, 85, 105, 0.18)';
  ctx.lineWidth = 1;
  const cols = Math.max(2, Math.round(w / 56));
  const rows = Math.max(2, Math.round(h / 54));
  for (let i = 1; i < cols; i++) {
    const sx = x + (w * i) / cols;
    ctx.beginPath();
    ctx.moveTo(sx, y + 2);
    ctx.lineTo(sx, y + h - 2);
    ctx.stroke();
  }
  for (let j = 1; j < rows; j++) {
    const sy = y + (h * j) / rows;
    ctx.beginPath();
    ctx.moveTo(x + 2, sy);
    ctx.lineTo(x + w - 2, sy);
    ctx.stroke();
  }
  ctx.restore();

  // Curb edge & sunlit top-left bevel
  ctx.strokeStyle = 'rgba(71, 85, 105, 0.36)';
  ctx.lineWidth = 1.4;
  rrect(ctx, x + 0.7, y + 0.7, w - 1.4, h - 1.4, r);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + r, y + 1.4);
  ctx.lineTo(x + w - r, y + 1.4);
  ctx.stroke();
  ctx.restore();
}

function drawRoofSlab(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  topColor: string,
  bottomColor: string,
  parapetColor: string,
  seed: number,
  dx = 7,
  dy = 9,
  strength = 0.9
): void {
  drawMultiLayerShadow(ctx, x, y, w, h, r, dx, dy, strength);
  ctx.save();
  // Outer parapet casing
  ctx.fillStyle = parapetColor;
  rrect(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.34)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Inner roof field
  const inset = 4;
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, topColor);
  g.addColorStop(1, bottomColor);
  ctx.fillStyle = g;
  rrect(ctx, x + inset, y + inset, w - inset * 2, h - inset * 2, Math.max(2, r - 2));
  ctx.fill();

  drawSpeckleTexture(
    ctx,
    x + inset,
    y + inset,
    w - inset * 2,
    h - inset * 2,
    seed,
    Math.floor((w * h) / 260),
    ['rgba(255,255,255,0.12)', 'rgba(15,23,42,0.11)']
  );

  // Top-left sunlit parapet lip
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(x + r, y + 1.2);
  ctx.lineTo(x + w - r, y + 1.2);
  ctx.stroke();
  ctx.restore();
}

function drawTerracottaRoof(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  dx = 7,
  dy = 9
): void {
  drawMultiLayerShadow(ctx, x, y, w, h, r, dx, dy, 0.92);
  ctx.save();
  const midY = y + h * 0.48;

  // North sunlit slope
  const northG = ctx.createLinearGradient(x, y, x, midY);
  northG.addColorStop(0, '#c2653b');
  northG.addColorStop(1, '#a94f2a');
  ctx.fillStyle = northG;
  rrect(ctx, x, y, w, h, r);
  ctx.fill();

  // South shaded slope
  ctx.save();
  rrect(ctx, x, y, w, h, r);
  ctx.clip();
  const southG = ctx.createLinearGradient(x, midY, x, y + h);
  southG.addColorStop(0, '#9a4321');
  southG.addColorStop(1, '#7c3216');
  ctx.fillStyle = southG;
  ctx.fillRect(x, midY, w, y + h - midY);

  // Subtle terracotta tile rib lines
  ctx.strokeStyle = 'rgba(67, 20, 7, 0.24)';
  ctx.lineWidth = 1;
  for (let tx = x + 7; tx < x + w - 4; tx += 7) {
    ctx.beginPath();
    ctx.moveTo(tx, y + 2);
    ctx.lineTo(tx, y + h - 2);
    ctx.stroke();
  }
  // Horizontal course hints
  ctx.strokeStyle = 'rgba(254, 215, 170, 0.14)';
  for (let ty = y + 9; ty < y + h - 5; ty += 9) {
    ctx.beginPath();
    ctx.moveTo(x + 2, ty);
    ctx.lineTo(x + w - 2, ty);
    ctx.stroke();
  }
  ctx.restore();

  // Ridge cap
  ctx.fillStyle = '#d98254';
  rrect(ctx, x + 6, midY - 2.6, w - 12, 5.2, 2.5);
  ctx.fill();
  ctx.strokeStyle = 'rgba(67, 20, 7, 0.35)';
  ctx.lineWidth = 0.9;
  ctx.stroke();

  // Eave outline
  ctx.strokeStyle = 'rgba(67, 20, 7, 0.48)';
  ctx.lineWidth = 1.3;
  rrect(ctx, x, y, w, h, r);
  ctx.stroke();
  ctx.restore();
}

function drawGlassReflection(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  alpha = 0.26
): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.14, y);
  ctx.lineTo(x + w * 0.34, y);
  ctx.lineTo(x + w * 0.08, y + h);
  ctx.lineTo(x - w * 0.08, y + h);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = `rgba(255, 255, 255, ${(alpha * 0.52).toFixed(3)})`;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.45, y);
  ctx.lineTo(x + w * 0.54, y);
  ctx.lineTo(x + w * 0.28, y + h);
  ctx.lineTo(x + w * 0.2, y + h);
  ctx.closePath();
  ctx.fill();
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

function drawShrub(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  seed: number,
  blossoms = false
): void {
  const rand = createRng(seed);
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
  ctx.beginPath();
  ctx.ellipse(cx + r * 0.24, cy + r * 0.28, r * 1.02, r * 0.9, 0.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#2d5a27';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + rand() * 0.45;
    const dist = r * (0.28 + rand() * 0.24);
    const lr = r * (0.4 + rand() * 0.2);
    const sunSide = Math.cos(a + Math.PI * 0.75);
    ctx.fillStyle = sunSide > 0.2 ? '#4d8b3b' : sunSide > -0.35 ? '#3d7430' : '#2f5e28';
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * dist, cy + Math.sin(a) * dist, lr, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i === 0 ? '#78b856' : '#63a346';
    ctx.beginPath();
    ctx.arc(
      cx - r * (0.14 + rand() * 0.32),
      cy - r * (0.14 + rand() * 0.32),
      r * (0.22 + rand() * 0.14),
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  if (blossoms) {
    const colors = ['#fef3c7', '#fed7aa', '#fca5a5'];
    for (let i = 0; i < 4; i++) {
      const a = rand() * Math.PI * 2;
      const d = rand() * r * 0.52;
      ctx.fillStyle = colors[i % colors.length];
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawCedarBench(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
  rrect(ctx, x + 2, y + 3, w, h, 2);
  ctx.fill();

  ctx.fillStyle = '#334155';
  ctx.fillRect(x + 4, y + 1, 3, h - 2);
  ctx.fillRect(x + w - 7, y + 1, 3, h - 2);

  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, '#d2995f');
  g.addColorStop(1, '#9f6632');
  ctx.fillStyle = g;
  rrect(ctx, x, y, w, h, 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(69, 26, 3, 0.35)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(x + 1, y + h * 0.36);
  ctx.lineTo(x + w - 1, y + h * 0.36);
  ctx.moveTo(x + 1, y + h * 0.68);
  ctx.lineTo(x + w - 1, y + h * 0.68);
  ctx.stroke();
  ctx.restore();
}

function drawHvacUnit(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
  rrect(ctx, x + 2.5, y + 3, w, h, 3);
  ctx.fill();

  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, '#e2e8f0');
  g.addColorStop(1, '#94a3b8');
  ctx.fillStyle = g;
  rrect(ctx, x, y, w, h, 3);
  ctx.fill();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1;
  ctx.stroke();

  const fanR = Math.min(w, h) * 0.3;
  const cx = x + w * 0.5;
  const cy = y + h * 0.5;
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.arc(cx, cy, fanR, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(cx - Math.cos(a) * fanR * 0.85, cy - Math.sin(a) * fanR * 0.85);
    ctx.lineTo(cx + Math.cos(a) * fanR * 0.85, cy + Math.sin(a) * fanR * 0.85);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSkylight(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  panes = 3
): void {
  ctx.save();
  ctx.fillStyle = '#475569';
  rrect(ctx, x - 2, y - 2, w + 4, h + 4, 3);
  ctx.fill();

  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, '#7dd3fc');
  g.addColorStop(0.45, '#3b82f6');
  g.addColorStop(1, '#1e3a5f');
  ctx.fillStyle = g;
  rrect(ctx, x, y, w, h, 2);
  ctx.fill();

  drawGlassReflection(ctx, x, y, w, h, 0.28);

  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.2;
  for (let i = 1; i < panes; i++) {
    const px = x + (w * i) / panes;
    ctx.beginPath();
    ctx.moveTo(px, y);
    ctx.lineTo(px, y + h);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPatioUmbrella(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  primary: string,
  stripe: string
): void {
  ctx.save();
  // Cast shadow SE
  ctx.fillStyle = 'rgba(15, 23, 42, 0.26)';
  ctx.beginPath();
  ctx.arc(cx + 3.5, cy + 4.5, r, 0, Math.PI * 2);
  ctx.fill();

  // 8-wedge octagonal canopy
  for (let i = 0; i < 8; i++) {
    const a0 = (i * Math.PI) / 4;
    const a1 = ((i + 1) * Math.PI) / 4;
    ctx.fillStyle = i % 2 === 0 ? primary : stripe;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a0) * r, cy + Math.sin(a0) * r);
    ctx.lineTo(cx + Math.cos(a1) * r, cy + Math.sin(a1) * r);
    ctx.closePath();
    ctx.fill();
  }
  // Subtle shading gradient over canopy
  const shade = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  shade.addColorStop(0, 'rgba(255, 255, 255, 0.2)');
  shade.addColorStop(1, 'rgba(15, 23, 42, 0.24)');
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  // Center cap finial
  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.arc(cx, cy, 2.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSignPlate(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
  bg: string,
  border: string,
  label: string,
  textColor: string,
  fontSize = 9
): void {
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  rrect(ctx, cx - w / 2 + 1.5, cy - h / 2 + 2, w, h, 3);
  ctx.fill();

  ctx.fillStyle = bg;
  rrect(ctx, cx - w / 2, cy - h / 2, w, h, 3);
  ctx.fill();
  ctx.strokeStyle = border;
  ctx.lineWidth = 1.1;
  ctx.stroke();

  ctx.fillStyle = textColor;
  ctx.font = `700 ${fontSize}px system-ui, -apple-system, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, cx, cy + 0.5);
  ctx.restore();
}

// ============================================================================
// 2. V19 BASE STRUCTURES (Locked Pad, Supply Ramp, Staff Lounge, Helicopter)
// ============================================================================

function drawV19LockedPad(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  drawConcretePad(ctx, 10, 10, w - 20, h - 20, 10, 19001, false);

  ctx.save();
  // Surveyed inner dashed construction perimeter
  ctx.strokeStyle = 'rgba(71, 85, 105, 0.46)';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([8, 6]);
  rrect(ctx, 24, 22, w - 48, h - 44, 6);
  ctx.stroke();
  ctx.setLineDash([]);

  // Subtle architectural diagonal hatch in center zone
  ctx.save();
  rrect(ctx, 30, 28, w - 60, h - 56, 4);
  ctx.clip();
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.11)';
  ctx.lineWidth = 1.2;
  for (let i = -h; i < w + h; i += 18) {
    ctx.beginPath();
    ctx.moveTo(i, 24);
    ctx.lineTo(i - h, h - 24);
    ctx.stroke();
  }
  ctx.restore();

  // Four corner L-brackets (architectural survey pins)
  const corners: [number, number, number, number][] = [
    [22, 20, 1, 1],
    [w - 22, 20, -1, 1],
    [22, h - 20, 1, -1],
    [w - 22, h - 20, -1, -1],
  ];
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2.4;
  for (const [cx, cy, dx, dy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx + dx * 14, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, cy + dy * 14);
    ctx.stroke();

    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.arc(cx, cy, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle center datum cross
  const midX = w / 2;
  const midY = h / 2;
  ctx.strokeStyle = 'rgba(71, 85, 105, 0.42)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(midX, midY, 16, 0, Math.PI * 2);
  ctx.moveTo(midX - 24, midY);
  ctx.lineTo(midX + 24, midY);
  ctx.moveTo(midX, midY - 24);
  ctx.lineTo(midX, midY + 24);
  ctx.stroke();
  ctx.restore();
}

function drawSupplyRampDay(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  // Apron concrete slab
  drawConcretePad(ctx, 6, 6, w - 12, h - 12, 7, 19101, false);

  // Yellow-black dock apron alignment markings (south loading bay zone)
  ctx.save();
  ctx.fillStyle = 'rgba(217, 119, 6, 0.16)';
  ctx.fillRect(22, 62, w - 44, 28);
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(22, 62);
  ctx.lineTo(22, 90);
  ctx.moveTo(w - 22, 62);
  ctx.lineTo(w - 22, 90);
  ctx.stroke();

  // Hazard warning strip along dock lip
  const lipY = 54;
  ctx.save();
  ctx.beginPath();
  ctx.rect(18, lipY, w - 36, 7);
  ctx.clip();
  ctx.fillStyle = '#eab308';
  ctx.fillRect(18, lipY, w - 36, 7);
  ctx.fillStyle = '#1e293b';
  for (let hx = 10; hx < w; hx += 12) {
    ctx.beginPath();
    ctx.moveTo(hx, lipY);
    ctx.lineTo(hx + 6, lipY);
    ctx.lineTo(hx + 2, lipY + 7);
    ctx.lineTo(hx - 4, lipY + 7);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Raised steel-edged dock platform
  drawRoofSlab(ctx, 16, 14, w - 32, 42, 5, '#94a3b8', '#78869a', '#cbd5e1', 19102, 5, 6, 0.85);

  // Corrugated steel canopy awning over dock bay
  drawMultiLayerShadow(ctx, 32, 10, 116, 26, 4, 4, 6, 0.72);
  const awG = ctx.createLinearGradient(32, 10, 32, 36);
  awG.addColorStop(0, '#475569');
  awG.addColorStop(0.5, '#334155');
  awG.addColorStop(1, '#1e293b');
  ctx.fillStyle = awG;
  rrect(ctx, 32, 10, 116, 26, 4);
  ctx.fill();
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.25)';
  ctx.lineWidth = 1;
  for (let rx = 40; rx < 144; rx += 8) {
    ctx.beginPath();
    ctx.moveTo(rx, 11);
    ctx.lineTo(rx, 35);
    ctx.stroke();
  }
  // Amber trim stripe on canopy fascia
  ctx.fillStyle = '#d97706';
  ctx.fillRect(34, 33, 112, 3);

  // Heavy rubber dock bumpers along lip
  for (const bx of [36, 74, 104, 140]) {
    ctx.fillStyle = '#1e293b';
    rrect(ctx, bx, 57, 14, 6, 2);
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }

  // Stacked wooden Euro-pallets with cargo boxes on dock platform
  const pallets: [number, number, string][] = [
    [24, 36, '#b45309'],
    [126, 36, '#0f766e'],
    [146, 37, '#9a3412'],
  ];
  for (const [px, py, boxColor] of pallets) {
    // Wood pallet base
    ctx.fillStyle = '#a16207';
    rrect(ctx, px, py, 16, 15, 2);
    ctx.fill();
    ctx.strokeStyle = '#713f12';
    ctx.lineWidth = 0.8;
    ctx.stroke();
    // Stacked freight carton
    ctx.fillStyle = boxColor;
    rrect(ctx, px + 2, py + 2, 12, 10, 1.5);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.fillRect(px + 3, py + 3, 10, 2);
    // Tape cross
    ctx.fillStyle = '#e7d5b5';
    ctx.fillRect(px + 7, py + 2, 2, 10);
  }

  // Yellow steel safety bollards
  for (const [bx, by] of [
    [18, 63],
    [w - 18, 63],
    [18, 88],
    [w - 18, 88],
  ]) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.3)';
    ctx.beginPath();
    ctx.arc(bx + 1.5, by + 2, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.arc(bx, by, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(bx, by, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSupplyRampNight(ctx: CanvasRenderingContext2D, w: number, _h: number): void {
  // Overhead dock floodlight spilling warm practical illumination onto apron & pallets
  drawRadialLightPool(
    ctx,
    w * 0.5,
    56,
    74,
    38,
    'rgba(254, 240, 180, 0.62)',
    'rgba(245, 158, 11, 0.18)'
  );
  // Two bright floodlight fixtures under awning edge
  for (const lx of [64, 116]) {
    ctx.fillStyle = '#fffbeb';
    rrect(ctx, lx - 6, 33, 12, 3, 1.5);
    ctx.fill();
    drawRadialLightPool(
      ctx,
      lx,
      40,
      26,
      18,
      'rgba(254, 249, 195, 0.72)',
      'rgba(251, 191, 36, 0.16)'
    );
  }
  // Subtle amber safety beacon dots at outer bollards
  for (const bx of [18, w - 18]) {
    drawRadialLightPool(ctx, bx, 63, 12, 12, 'rgba(251, 191, 36, 0.55)', 'rgba(245, 158, 11, 0.12)');
  }
}

function drawStaffLoungeDay(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  drawConcretePad(ctx, 6, 6, w - 12, h - 12, 8, 19201, true);

  // Front stone patio walkway strip
  ctx.save();
  ctx.fillStyle = '#b9ab96';
  rrect(ctx, 18, 68, w - 36, 22, 4);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120, 113, 108, 0.3)';
  ctx.lineWidth = 0.9;
  for (let px = 34; px < w - 24; px += 18) {
    ctx.beginPath();
    ctx.moveTo(px, 68);
    ctx.lineTo(px, 90);
    ctx.stroke();
  }

  // Cozy staff break pavilion roof (slate + warm timber trim)
  drawRoofSlab(ctx, 20, 14, w - 40, 52, 6, '#58677a', '#3f4d60', '#c8925a', 19202, 6, 8, 0.88);

  // Architectural skylight over coffee corner
  drawSkylight(ctx, 34, 24, 48, 22, 2);

  // Compact AC unit on right roof
  drawHvacUnit(ctx, 102, 25, 22, 18);

  // South recessed coffee service window ledge + locker door trim
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(32, 63, 44, 4);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(34, 63.5, 40, 2.5);
  // Warm timber counter sill
  ctx.fillStyle = '#b45309';
  ctx.fillRect(30, 66, 48, 3);

  // Steel locker entrance door mat on right
  ctx.fillStyle = '#334155';
  rrect(ctx, 96, 64, 24, 5, 1.5);
  ctx.fill();
  ctx.fillStyle = '#475569';
  rrect(ctx, 98, 70, 20, 7, 2);
  ctx.fill();

  // Outdoor slatted cedar break bench & small round coffee table
  drawCedarBench(ctx, 26, 75, 44, 11);

  // Bistro table with two tiny coffee cups
  ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
  ctx.beginPath();
  ctx.arc(82.5, 81.5, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e7dfd3';
  ctx.beginPath();
  ctx.arc(81, 80, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 0.9;
  ctx.stroke();
  // Two white mugs with dark coffee
  for (const [mx, my] of [
    [78.5, 78.5],
    [83.5, 81.5],
  ]) {
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(mx, my, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#451a03';
    ctx.beginPath();
    ctx.arc(mx, my, 1.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // Potted Mediterranean shrubs flanking corners
  drawShrub(ctx, 18, 78, 8.5, 19211, true);
  drawShrub(ctx, w - 18, 78, 8.5, 19212, false);
  ctx.restore();
}

function drawStaffLoungeNight(ctx: CanvasRenderingContext2D, _w: number, _h: number): void {
  // Warm golden interior glow from skylight
  drawRadialLightPool(
    ctx,
    58,
    35,
    34,
    22,
    'rgba(253, 224, 130, 0.62)',
    'rgba(245, 158, 11, 0.16)'
  );
  // Warm glow spilling out of coffee service window over bench & table
  drawRadialLightPool(
    ctx,
    56,
    72,
    46,
    26,
    'rgba(254, 240, 180, 0.7)',
    'rgba(245, 158, 11, 0.2)'
  );
  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(34, 63, 40, 3);
  // Soft porch light above locker door
  drawRadialLightPool(
    ctx,
    108,
    70,
    22,
    16,
    'rgba(254, 243, 199, 0.52)',
    'rgba(245, 158, 11, 0.14)'
  );
}

function drawHelicopterBodyDay(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const cy = h / 2;
  ctx.save();

  // Soft ground contact shadow (offset slightly SE)
  ctx.fillStyle = 'rgba(15, 23, 42, 0.30)';
  ctx.beginPath();
  ctx.ellipse(w * 0.56 + 4, cy + 7, 52, 23, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(w * 0.25 + 4, cy + 7, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Landing skids (dark titanium tubes protruding slightly on port/starboard)
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(64, cy - 23);
  ctx.lineTo(132, cy - 23);
  ctx.quadraticCurveTo(138, cy - 23, 141, cy - 19);
  ctx.moveTo(64, cy + 23);
  ctx.lineTo(132, cy + 23);
  ctx.quadraticCurveTo(138, cy + 23, 141, cy + 19);
  ctx.stroke();

  // Skid highlight & cross struts
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(68, cy - 24);
  ctx.lineTo(130, cy - 24);
  ctx.moveTo(68, cy + 22);
  ctx.lineTo(130, cy + 22);
  ctx.stroke();

  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2.4;
  for (const sx of [80, 116]) {
    ctx.beginPath();
    ctx.moveTo(sx, cy - 23);
    ctx.lineTo(sx, cy - 14);
    ctx.moveTo(sx, cy + 23);
    ctx.lineTo(sx, cy + 14);
    ctx.stroke();
  }

  // Horizontal tail stabilizers with endplate winglets
  const stabG = ctx.createLinearGradient(0, cy - 19, 0, cy + 19);
  stabG.addColorStop(0, '#f8fafc');
  stabG.addColorStop(0.5, '#cbd5e1');
  stabG.addColorStop(1, '#1e3a5f');
  ctx.fillStyle = stabG;
  ctx.beginPath();
  ctx.moveTo(26, cy - 18);
  ctx.lineTo(36, cy - 17);
  ctx.lineTo(38, cy + 17);
  ctx.lineTo(26, cy + 18);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Vertical tail fin edge & anti-torque tail rotor fairing (rear left)
  ctx.fillStyle = '#1e3a5f';
  rrect(ctx, 8, cy - 4, 24, 8, 3);
  ctx.fill();
  // Tail rotor disc blur on port side
  ctx.fillStyle = 'rgba(203, 213, 225, 0.55)';
  rrect(ctx, 9, cy - 14, 5, 11, 2);
  ctx.fill();
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(11.5, cy - 14);
  ctx.lineTo(11.5, cy - 4);
  ctx.stroke();

  // Tapered tail boom
  const boomG = ctx.createLinearGradient(0, cy - 9, 0, cy + 9);
  boomG.addColorStop(0, '#f8fafc');
  boomG.addColorStop(0.55, '#e2e8f0');
  boomG.addColorStop(1, '#1e3a5f');
  ctx.fillStyle = boomG;
  ctx.beginPath();
  ctx.moveTo(14, cy - 3.5);
  ctx.lineTo(74, cy - 10);
  ctx.lineTo(74, cy + 10);
  ctx.lineTo(14, cy + 3.5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Sculpted VIP Fuselage (Pearl White + Executive Navy lower flank)
  const hullG = ctx.createLinearGradient(0, cy - 20, 0, cy + 20);
  hullG.addColorStop(0, '#ffffff');
  hullG.addColorStop(0.42, '#f1f5f9');
  hullG.addColorStop(0.74, '#cbd5e1');
  hullG.addColorStop(1, '#1e3a5f');
  ctx.fillStyle = hullG;
  ctx.beginPath();
  ctx.moveTo(64, cy - 11);
  ctx.bezierCurveTo(78, cy - 20, 118, cy - 21, 138, cy - 11);
  ctx.quadraticCurveTo(148, cy - 5, 148, cy);
  ctx.quadraticCurveTo(148, cy + 5, 138, cy + 11);
  ctx.bezierCurveTo(118, cy + 21, 78, cy + 20, 64, cy + 11);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.42)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Deep executive navy sweeping cheatline + champagne gold pinstripe
  ctx.strokeStyle = '#1e3a5f';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(22, cy - 3);
  ctx.quadraticCurveTo(76, cy - 14, 126, cy - 12);
  ctx.moveTo(22, cy + 3);
  ctx.quadraticCurveTo(76, cy + 14, 126, cy + 12);
  ctx.stroke();

  ctx.strokeStyle = '#d4a359';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(26, cy - 1.2);
  ctx.quadraticCurveTo(76, cy - 11.5, 122, cy - 10);
  ctx.moveTo(26, cy + 1.2);
  ctx.quadraticCurveTo(76, cy + 11.5, 122, cy + 10);
  ctx.stroke();

  // Wrap-around dark tinted cockpit canopy (facing right / east)
  const glassG = ctx.createLinearGradient(118, cy - 14, 144, cy + 14);
  glassG.addColorStop(0, '#7dd3fc');
  glassG.addColorStop(0.32, '#1e3a5f');
  glassG.addColorStop(1, '#0b1528');
  ctx.fillStyle = glassG;
  ctx.beginPath();
  ctx.moveTo(116, cy - 13);
  ctx.quadraticCurveTo(136, cy - 13, 143, cy - 4);
  ctx.quadraticCurveTo(145, cy, 143, cy + 4);
  ctx.quadraticCurveTo(136, cy + 13, 116, cy + 13);
  ctx.quadraticCurveTo(122, cy, 116, cy - 13);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Center cockpit mullion bar
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(120, cy);
  ctx.lineTo(144, cy);
  ctx.stroke();

  // Twin-turbine upper cowling & exhaust shrouds
  const cowlG = ctx.createLinearGradient(72, cy - 10, 72, cy + 10);
  cowlG.addColorStop(0, '#f8fafc');
  cowlG.addColorStop(0.5, '#cbd5e1');
  cowlG.addColorStop(1, '#64748b');
  ctx.fillStyle = cowlG;
  rrect(ctx, 72, cy - 9.5, 42, 19, 8);
  ctx.fill();
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Dual steel exhaust outlets facing slightly rear-outboard
  for (const ey of [cy - 6.5, cy + 3.5]) {
    ctx.fillStyle = '#334155';
    rrect(ctx, 68, ey, 8, 3.2, 1.4);
    ctx.fill();
  }

  // Central rotor mast mount ring
  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.arc(96, cy, 6.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.arc(96, cy, 3.2, 0, Math.PI * 2);
  ctx.fill();

  // Aviation position nav lights (port red, starboard green, tail white)
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(32, cy - 17, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#22c55e';
  ctx.beginPath();
  ctx.arc(32, cy + 17, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(10, cy, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHelicopterBodyNight(ctx: CanvasRenderingContext2D, _w: number, h: number): void {
  const cy = h / 2;
  // Soft warm executive cabin cockpit glow
  drawRadialLightPool(
    ctx,
    126,
    cy,
    22,
    14,
    'rgba(254, 240, 180, 0.55)',
    'rgba(251, 191, 36, 0.14)'
  );
  // Subtle nose landing searchlight cone facing east
  ctx.save();
  const beam = ctx.createLinearGradient(142, cy, 156, cy);
  beam.addColorStop(0, 'rgba(254, 249, 195, 0.72)');
  beam.addColorStop(1, 'rgba(254, 249, 195, 0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(143, cy - 3);
  ctx.lineTo(156, cy - 14);
  ctx.lineTo(156, cy + 14);
  ctx.lineTo(143, cy + 3);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Nav light subtle halos
  drawRadialLightPool(ctx, 32, cy - 17, 10, 10, 'rgba(239, 68, 68, 0.7)', 'rgba(239, 68, 68, 0.15)');
  drawRadialLightPool(ctx, 32, cy + 17, 10, 10, 'rgba(34, 197, 94, 0.7)', 'rgba(34, 197, 94, 0.15)');
  drawRadialLightPool(ctx, 10, cy, 9, 9, 'rgba(255, 255, 255, 0.75)', 'rgba(226, 232, 240, 0.15)');
}

function drawHelicopterRotor(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const cx = w / 2;
  const cy = h / 2;
  const maxR = Math.min(w, h) * 0.47;

  ctx.save();
  // Subtle aerodynamic sweep disc ring
  const discG = ctx.createRadialGradient(cx, cy, maxR * 0.25, cx, cy, maxR);
  discG.addColorStop(0, 'rgba(15, 23, 42, 0.02)');
  discG.addColorStop(0.78, 'rgba(15, 23, 42, 0.09)');
  discG.addColorStop(0.95, 'rgba(226, 232, 240, 0.18)');
  discG.addColorStop(1, 'rgba(226, 232, 240, 0)');
  ctx.fillStyle = discG;
  ctx.beginPath();
  ctx.arc(cx, cy, maxR, 0, Math.PI * 2);
  ctx.fill();

  // 4 carbon-fiber blades with faint motion trail wedges
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a);

    // Subtle swept motion-blur trail behind blade
    const trailG = ctx.createLinearGradient(0, -14, 0, 0);
    trailG.addColorStop(0, 'rgba(30, 41, 59, 0)');
    trailG.addColorStop(1, 'rgba(30, 41, 59, 0.18)');
    ctx.fillStyle = trailG;
    ctx.beginPath();
    ctx.moveTo(10, -2);
    ctx.lineTo(maxR - 2, -12);
    ctx.lineTo(maxR - 2, 0);
    ctx.lineTo(10, 0);
    ctx.closePath();
    ctx.fill();

    // Main dark carbon blade
    const bladeG = ctx.createLinearGradient(0, -3.2, 0, 3.2);
    bladeG.addColorStop(0, '#475569');
    bladeG.addColorStop(0.45, '#1e293b');
    bladeG.addColorStop(1, '#0f172a');
    ctx.fillStyle = bladeG;
    rrect(ctx, 7, -3.2, maxR - 8, 6.4, 2.2);
    ctx.fill();

    // Leading edge highlight
    ctx.fillStyle = 'rgba(226, 232, 240, 0.32)';
    ctx.fillRect(10, 1.5, maxR - 14, 1.1);

    // Aviation yellow safety tip band
    ctx.fillStyle = '#eab308';
    ctx.fillRect(maxR - 9, -3.1, 5.5, 6.2);
    ctx.restore();
  }

  // Brushed steel central rotor hub & pitch links
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(cx, cy, 9.5, 0, Math.PI * 2);
  ctx.fill();

  const hubG = ctx.createRadialGradient(cx - 2, cy - 2, 1, cx, cy, 8);
  hubG.addColorStop(0, '#e2e8f0');
  hubG.addColorStop(0.6, '#94a3b8');
  hubG.addColorStop(1, '#334155');
  ctx.fillStyle = hubG;
  ctx.beginPath();
  ctx.arc(cx, cy, 7.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#0f172a';
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * 4.4, cy + Math.sin(a) * 4.4, 1.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ============================================================================
// 3. 8 BRAND-NEW EAST-FACING TOP-DOWN 2.5D VEHICLES (128 x 68)
// ============================================================================

function drawTopDownWheels(
  ctx: CanvasRenderingContext2D,
  frontX: number,
  rearX: number,
  halfH: number,
  cy: number,
  w = 18,
  h = 7
): void {
  ctx.fillStyle = '#0c1018';
  const ys = [cy - halfH - 2, cy + halfH - h + 2];
  for (const x of [rearX, frontX]) {
    for (const y of ys) {
      rrect(ctx, x - w / 2, y, w, h, 3);
      ctx.fill();
    }
  }
}

function drawTopDownCamper(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const cy = h / 2;
  // Drop shadow
  ctx.fillStyle = 'rgba(3, 8, 18, 0.44)';
  rrect(ctx, 10, 14, w - 16, h - 22, 14);
  ctx.fill();

  drawTopDownWheels(ctx, w - 30, 32, 26, cy, 19, 7.5);

  // Cream/warm-sand RV body
  const bodyG = ctx.createLinearGradient(0, 10, 0, h - 10);
  bodyG.addColorStop(0, '#fcfaf4');
  bodyG.addColorStop(0.5, '#ede4d3');
  bodyG.addColorStop(1, '#b8ac96');
  ctx.fillStyle = bodyG;
  rrect(ctx, 8, 11, w - 18, h - 22, 13);
  ctx.fill();
  ctx.strokeStyle = 'rgba(71, 85, 105, 0.45)';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Coastal teal stripe along both flanks
  ctx.fillStyle = '#0d9488';
  ctx.fillRect(14, 14, w - 40, 4.5);
  ctx.fillRect(14, h - 18.5, w - 40, 4.5);
  ctx.fillStyle = '#d97706';
  ctx.fillRect(14, 19, w - 44, 1.8);
  ctx.fillRect(14, h - 20.8, w - 44, 1.8);

  // Rolled side awning tube on starboard flank
  ctx.fillStyle = '#cbd5e1';
  rrect(ctx, 20, h - 13, 66, 3.6, 1.5);
  ctx.fill();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 0.8;
  ctx.stroke();

  // Cab windshield (front = right)
  const glassG = ctx.createLinearGradient(w - 36, 16, w - 18, h - 16);
  glassG.addColorStop(0, '#7dd3fc');
  glassG.addColorStop(0.35, '#1e3a5f');
  glassG.addColorStop(1, '#0b1528');
  ctx.fillStyle = glassG;
  rrect(ctx, w - 34, 17, 15, h - 34, 5);
  ctx.fill();

  // Side cab mirrors
  ctx.fillStyle = '#334155';
  rrect(ctx, w - 26, 7, 7, 5, 2);
  ctx.fill();
  rrect(ctx, w - 26, h - 12, 7, 5, 2);
  ctx.fill();

  // Roof AC unit
  ctx.fillStyle = '#f8fafc';
  rrect(ctx, 56, cy - 11, 20, 22, 5);
  ctx.fill();
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.3;
  ctx.stroke();
  ctx.fillStyle = '#64748b';
  rrect(ctx, 61, cy - 6, 10, 12, 2);
  ctx.fill();

  // Translucent skylight hatch toward rear
  ctx.fillStyle = '#cbd5e1';
  rrect(ctx, 26, cy - 9, 18, 18, 4);
  ctx.fill();
  ctx.fillStyle = '#38bdf8';
  rrect(ctx, 29, cy - 6, 12, 12, 2.5);
  ctx.fill();
  drawGlassReflection(ctx, 29, cy - 6, 12, 12, 0.32);

  // Rear ladder & chrome bumper bar
  ctx.fillStyle = '#94a3b8';
  rrect(ctx, 6, cy - 11, 4, 22, 1.5);
  ctx.fill();

  // Headlights & Taillights
  ctx.fillStyle = '#fef9c3';
  rrect(ctx, w - 14, 16, 5, 10, 2);
  ctx.fill();
  rrect(ctx, w - 14, h - 26, 5, 10, 2);
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  rrect(ctx, 8, 15, 4.5, 10, 2);
  ctx.fill();
  rrect(ctx, 8, h - 25, 4.5, 10, 2);
  ctx.fill();
}

function drawTopDownBeetle(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const cx = w / 2;
  const cy = h / 2;
  // Soft rounded shadow
  ctx.fillStyle = 'rgba(3, 8, 18, 0.42)';
  ctx.beginPath();
  ctx.ellipse(cx + 2, cy + 4, 48, 25, 0, 0, Math.PI * 2);
  ctx.fill();

  drawTopDownWheels(ctx, w - 34, 34, 24, cy, 16, 6.5);

  // Prominent classic bulbous fenders (4 corners)
  const fenderG = ctx.createLinearGradient(0, 10, 0, h - 10);
  fenderG.addColorStop(0, '#93c5fd');
  fenderG.addColorStop(0.5, '#3b82f6');
  fenderG.addColorStop(1, '#1d4ed8');
  ctx.fillStyle = fenderG;
  for (const fx of [33, w - 33]) {
    for (const fy of [16, h - 16]) {
      ctx.beginPath();
      ctx.ellipse(fx, fy, 17, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Dark narrow running boards between fenders
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(46, 11.5, 36, 4);
  ctx.fillRect(46, h - 15.5, 36, 4);

  // Curvy iconic Beetle main body
  const bodyG = ctx.createLinearGradient(0, 13, 0, h - 13);
  bodyG.addColorStop(0, '#bfdbfe');
  bodyG.addColorStop(0.42, '#60a5fa');
  bodyG.addColorStop(0.82, '#2563eb');
  bodyG.addColorStop(1, '#1e3a8a');
  ctx.fillStyle = bodyG;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 48, 21, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Warm cream vintage side accents
  ctx.fillStyle = '#fef3c7';
  rrect(ctx, 42, 16.5, 44, 3.2, 1.5);
  ctx.fill();
  rrect(ctx, 42, h - 19.7, 44, 3.2, 1.5);
  ctx.fill();

  // Curved front windshield
  const glassG = ctx.createLinearGradient(cx + 8, 18, cx + 22, h - 18);
  glassG.addColorStop(0, '#bae6fd');
  glassG.addColorStop(0.4, '#1e3a5f');
  glassG.addColorStop(1, '#0b1528');
  ctx.fillStyle = glassG;
  ctx.beginPath();
  ctx.ellipse(cx + 14, cy, 11, 14, 0, -Math.PI * 0.45, Math.PI * 0.45);
  ctx.quadraticCurveTo(cx + 8, cy, cx + 14, cy - 14);
  ctx.closePath();
  ctx.fill();

  // Domed rounded Beetle roof
  const roofG = ctx.createRadialGradient(cx - 4, cy - 4, 2, cx - 2, cy, 22);
  roofG.addColorStop(0, '#dbeafe');
  roofG.addColorStop(0.6, '#60a5fa');
  roofG.addColorStop(1, '#2563eb');
  ctx.fillStyle = roofG;
  ctx.beginPath();
  ctx.ellipse(cx - 4, cy, 18, 13.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Small oval rear window + split cooling louvers
  ctx.fillStyle = '#0f1e36';
  ctx.beginPath();
  ctx.ellipse(cx - 24, cy, 5, 8.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
  ctx.lineWidth = 1.2;
  for (let ly = cy - 7; ly <= cy + 7; ly += 3.5) {
    ctx.beginPath();
    ctx.moveTo(22, ly);
    ctx.lineTo(31, ly);
    ctx.stroke();
  }

  // Chrome bumpers (front & rear)
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(w - 22, cy, 17, -0.58, 0.58);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(22, cy, 17, Math.PI - 0.58, Math.PI + 0.58);
  ctx.stroke();

  // Iconic round vintage headlamps on front fenders
  for (const hy of [17, h - 17]) {
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(w - 20, hy, 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.arc(w - 19, hy, 3.1, 0, Math.PI * 2);
    ctx.fill();
  }
  // Small teardrop taillights
  ctx.fillStyle = '#ef4444';
  for (const ty of [18, h - 18]) {
    rrect(ctx, 18, ty - 2.5, 5, 5, 2);
    ctx.fill();
  }
}

function drawTopDownSupercar(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const cx = w / 2;
  const cy = h / 2;

  // Low aggressive drop shadow
  ctx.fillStyle = 'rgba(3, 8, 18, 0.48)';
  rrect(ctx, 10, 14, w - 16, h - 22, 18);
  ctx.fill();

  drawTopDownWheels(ctx, w - 31, 32, 25, cy, 20, 7.5);

  // Aerodynamic crimson metallic wedge body
  const bodyG = ctx.createLinearGradient(0, 10, 0, h - 10);
  bodyG.addColorStop(0, '#f87171');
  bodyG.addColorStop(0.28, '#dc2626');
  bodyG.addColorStop(0.75, '#991b1b');
  bodyG.addColorStop(1, '#450a0a');
  ctx.fillStyle = bodyG;
  ctx.beginPath();
  ctx.moveTo(12, 16);
  ctx.quadraticCurveTo(46, 10, 96, 12);
  ctx.quadraticCurveTo(118, 14, 121, cy);
  ctx.quadraticCurveTo(118, h - 14, 96, h - 12);
  ctx.quadraticCurveTo(46, h - 10, 12, h - 16);
  ctx.quadraticCurveTo(8, cy, 12, 16);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Sculpted dark carbon side air intakes
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.moveTo(46, 13);
  ctx.lineTo(66, 16);
  ctx.lineTo(58, 20);
  ctx.lineTo(42, 18);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(46, h - 13);
  ctx.lineTo(66, h - 16);
  ctx.lineTo(58, h - 20);
  ctx.lineTo(42, h - 18);
  ctx.closePath();
  ctx.fill();

  // Raked teardrop cockpit windshield
  const glassG = ctx.createLinearGradient(cx + 4, 18, cx + 28, h - 18);
  glassG.addColorStop(0, '#7dd3fc');
  glassG.addColorStop(0.35, '#1e293b');
  glassG.addColorStop(1, '#020617');
  ctx.fillStyle = glassG;
  ctx.beginPath();
  ctx.moveTo(cx + 2, 20);
  ctx.quadraticCurveTo(cx + 22, 19, cx + 31, cy);
  ctx.quadraticCurveTo(cx + 22, h - 19, cx + 2, h - 20);
  ctx.closePath();
  ctx.fill();

  // Low dark cabin roof
  ctx.fillStyle = '#0f172a';
  rrect(ctx, cx - 10, 21, 18, h - 42, 6);
  ctx.fill();

  // Glass mid-engine bay cover with twin intake plenums
  ctx.fillStyle = '#1e293b';
  rrect(ctx, 24, 21, 28, h - 42, 5);
  ctx.fill();
  ctx.fillStyle = '#991b1b';
  ctx.fillRect(28, 25, 20, 4.5);
  ctx.fillRect(28, h - 29.5, 20, 4.5);
  // Slatted engine louvers
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.34)';
  ctx.lineWidth = 1.2;
  for (let lx = 28; lx <= 48; lx += 5) {
    ctx.beginPath();
    ctx.moveTo(lx, 23);
    ctx.lineTo(lx, h - 23);
    ctx.stroke();
  }

  // Carbon-fiber rear GT wing with endplates
  ctx.fillStyle = '#0f172a';
  rrect(ctx, 9, 13, 8, h - 26, 2);
  ctx.fill();
  ctx.fillStyle = '#334155';
  ctx.fillRect(10, 14, 2.2, h - 28);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(8, 12, 10, 2.5);
  ctx.fillRect(8, h - 14.5, 10, 2.5);

  // Sharp swept LED headlights & crimson rear light blade
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.moveTo(w - 22, 15);
  ctx.lineTo(w - 11, 19);
  ctx.lineTo(w - 14, 23);
  ctx.lineTo(w - 24, 18);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(w - 22, h - 15);
  ctx.lineTo(w - 11, h - 19);
  ctx.lineTo(w - 14, h - 23);
  ctx.lineTo(w - 24, h - 18);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ef4444';
  ctx.fillRect(10, 20, 2.8, h - 40);
}

function drawTopDownRally(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const cx = w / 2;
  const cy = h / 2;

  ctx.fillStyle = 'rgba(3, 8, 18, 0.44)';
  rrect(ctx, 12, 15, w - 20, h - 24, 14);
  ctx.fill();

  drawTopDownWheels(ctx, w - 33, 33, 25, cy, 19, 8);

  // Cobalt blue wide-body motorsport hatch
  const bodyG = ctx.createLinearGradient(0, 11, 0, h - 11);
  bodyG.addColorStop(0, '#60a5fa');
  bodyG.addColorStop(0.45, '#1d4ed8');
  bodyG.addColorStop(1, '#1e3a8a');
  ctx.fillStyle = bodyG;
  rrect(ctx, 11, 12, w - 22, h - 24, 13);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // White & championship gold motorsport livery stripes
  ctx.save();
  rrect(ctx, 11, 12, w - 22, h - 24, 13);
  ctx.clip();
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(14, 14, 34, 6);
  ctx.fillRect(14, h - 20, 34, 6);
  ctx.fillStyle = '#eab308';
  ctx.beginPath();
  ctx.moveTo(44, 12);
  ctx.lineTo(58, 12);
  ctx.lineTo(48, 22);
  ctx.lineTo(36, 22);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(44, h - 12);
  ctx.lineTo(58, h - 12);
  ctx.lineTo(48, h - 22);
  ctx.lineTo(36, h - 22);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Hood intercooler air scoop
  ctx.fillStyle = '#0f172a';
  rrect(ctx, cx + 26, cy - 8, 14, 16, 3);
  ctx.fill();
  ctx.strokeStyle = '#93c5fd';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Windshield
  const glassG = ctx.createLinearGradient(cx + 6, 17, cx + 22, h - 17);
  glassG.addColorStop(0, '#7dd3fc');
  glassG.addColorStop(0.4, '#1e3a5f');
  glassG.addColorStop(1, '#0b1528');
  ctx.fillStyle = glassG;
  rrect(ctx, cx + 7, 18, 16, h - 36, 4);
  ctx.fill();

  // White rally roof panel + roof vent scoop
  ctx.fillStyle = '#f1f5f9';
  rrect(ctx, 26, 19, 44, h - 38, 6);
  ctx.fill();
  ctx.fillStyle = '#1e293b';
  rrect(ctx, cx - 2, cy - 5, 10, 10, 2);
  ctx.fill();

  // Rear hatchback rally wing
  ctx.fillStyle = '#1e3a8a';
  rrect(ctx, 11, 14, 10, h - 28, 2.5);
  ctx.fill();
  ctx.fillStyle = '#eab308';
  ctx.fillRect(11, 14, 10, 3);
  ctx.fillRect(11, h - 17, 10, 3);

  // 4 signature front rally pod spotlights mounted on the nose!
  for (const py of [cy - 10, cy - 3.5, cy + 3.5, cy + 10]) {
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(w - 11, py, 3.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.arc(w - 10.4, py, 2.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // Headlights & Taillights
  ctx.fillStyle = '#fef9c3';
  rrect(ctx, w - 15, 15, 5, 8, 2);
  ctx.fill();
  rrect(ctx, w - 15, h - 23, 5, 8, 2);
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  rrect(ctx, 11, 16, 4.5, 9, 2);
  ctx.fill();
  rrect(ctx, 11, h - 25, 4.5, 9, 2);
  ctx.fill();
}

function drawTopDownLimousine(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const cy = h / 2;

  // Extra-long stretched drop shadow
  ctx.fillStyle = 'rgba(2, 6, 23, 0.5)';
  rrect(ctx, 5, 15, w - 8, h - 24, 14);
  ctx.fill();

  drawTopDownWheels(ctx, w - 24, 24, 24, cy, 18, 7);

  // Sleek obsidian-black stretch body
  const bodyG = ctx.createLinearGradient(0, 12, 0, h - 12);
  bodyG.addColorStop(0, '#475569');
  bodyG.addColorStop(0.28, '#1e293b');
  bodyG.addColorStop(0.7, '#0f172a');
  bodyG.addColorStop(1, '#020617');
  ctx.fillStyle = bodyG;
  rrect(ctx, 4, 13, w - 8, h - 26, 13);
  ctx.fill();
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.34)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Brushed chrome grille nose & trim lines
  ctx.fillStyle = '#cbd5e1';
  rrect(ctx, w - 7, cy - 11, 3.2, 22, 1.5);
  ctx.fill();

  // Front windshield
  const glassG = ctx.createLinearGradient(w - 40, 18, w - 24, h - 18);
  glassG.addColorStop(0, '#64748b');
  glassG.addColorStop(0.45, '#1e293b');
  glassG.addColorStop(1, '#020617');
  ctx.fillStyle = glassG;
  rrect(ctx, w - 40, 18, 14, h - 36, 4);
  ctx.fill();

  // Rear window
  ctx.fillStyle = '#0f172a';
  rrect(ctx, 18, 19, 11, h - 38, 3);
  ctx.fill();

  // Stretched glossy roof with silver pillar accents & rear executive sunroof
  const roofG = ctx.createLinearGradient(0, 18, 0, h - 18);
  roofG.addColorStop(0, '#334155');
  roofG.addColorStop(0.5, '#1e293b');
  roofG.addColorStop(1, '#0f172a');
  ctx.fillStyle = roofG;
  rrect(ctx, 29, 18, w - 68, h - 36, 5);
  ctx.fill();

  // Silver chrome B & C pillar roof-rail accents
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(31, 18.5);
  ctx.lineTo(w - 41, 18.5);
  ctx.moveTo(31, h - 18.5);
  ctx.lineTo(w - 41, h - 18.5);
  ctx.stroke();

  // Subtle executive sunroof
  ctx.fillStyle = '#020617';
  rrect(ctx, 42, 23, 22, h - 46, 3.5);
  ctx.fill();
  drawGlassReflection(ctx, 42, 23, 22, h - 46, 0.22);

  // Crisp LED headlights & sleek taillights
  ctx.fillStyle = '#f8fafc';
  rrect(ctx, w - 10, 16, 4.5, 9, 2);
  ctx.fill();
  rrect(ctx, w - 10, h - 25, 4.5, 9, 2);
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  rrect(ctx, 4.5, 16, 4, 9.5, 1.5);
  ctx.fill();
  rrect(ctx, 4.5, h - 25.5, 4, 9.5, 1.5);
  ctx.fill();
}

function drawTopDownMotorcycle(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const cx = w / 2;
  const cy = h / 2;

  // Compact drop shadow
  ctx.fillStyle = 'rgba(3, 8, 18, 0.42)';
  ctx.beginPath();
  ctx.ellipse(cx + 2, cy + 4, 38, 15, 0, 0, Math.PI * 2);
  ctx.fill();

  // Front & rear tires
  ctx.fillStyle = '#0f172a';
  rrect(ctx, 22, cy - 5.5, 22, 11, 5);
  ctx.fill();
  rrect(ctx, 84, cy - 4.5, 22, 9, 4.5);
  ctx.fill();

  // Twin gleaming chrome exhaust pipes flanking rear tire
  ctx.fillStyle = '#cbd5e1';
  rrect(ctx, 24, cy - 11.5, 34, 4.2, 2);
  ctx.fill();
  rrect(ctx, 24, cy + 7.3, 34, 4.2, 2);
  ctx.fill();
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 0.8;
  ctx.strokeRect(24, cy - 11.5, 34, 4.2);
  ctx.strokeRect(24, cy + 7.3, 34, 4.2);

  // Dark touring saddlebags
  ctx.fillStyle = '#1e293b';
  rrect(ctx, 30, cy - 13, 20, 6.5, 2.5);
  ctx.fill();
  rrect(ctx, 30, cy + 6.5, 20, 6.5, 2.5);
  ctx.fill();

  // Sculpted burgundy/gunmetal teardrop fuel tank & front fairing
  const tankG = ctx.createLinearGradient(0, cy - 11, 0, cy + 11);
  tankG.addColorStop(0, '#f87171');
  tankG.addColorStop(0.5, '#991b1b');
  tankG.addColorStop(1, '#450a0a');
  ctx.fillStyle = tankG;
  ctx.beginPath();
  ctx.ellipse(72, cy, 18, 9.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Smoked touring windshield fairing
  const fairG = ctx.createLinearGradient(82, cy - 10, 96, cy + 10);
  fairG.addColorStop(0, '#93c5fd');
  fairG.addColorStop(0.5, '#1e3a5f');
  fairG.addColorStop(1, '#0f172a');
  ctx.fillStyle = fairG;
  ctx.beginPath();
  ctx.moveTo(82, cy - 11);
  ctx.quadraticCurveTo(96, cy - 8, 98, cy);
  ctx.quadraticCurveTo(96, cy + 8, 82, cy + 11);
  ctx.closePath();
  ctx.fill();

  // Wide cruiser handlebars
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(77, cy - 18);
  ctx.quadraticCurveTo(84, cy - 8, 84, cy);
  ctx.quadraticCurveTo(84, cy + 8, 77, cy + 18);
  ctx.stroke();

  // Rider seen from top-down (dark armored jacket, arms gripping bars, pearl-white helmet)
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.ellipse(58, cy, 13, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  // Rider arms extending to grips
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.moveTo(62, cy - 10);
  ctx.lineTo(78, cy - 16);
  ctx.moveTo(62, cy + 10);
  ctx.lineTo(78, cy + 16);
  ctx.stroke();
  // Glossy pearl-white helmet with dark visor facing east
  const helmG = ctx.createRadialGradient(60, cy - 3, 2, 62, cy, 9.5);
  helmG.addColorStop(0, '#ffffff');
  helmG.addColorStop(0.7, '#cbd5e1');
  helmG.addColorStop(1, '#475569');
  ctx.fillStyle = helmG;
  ctx.beginPath();
  ctx.ellipse(62, cy, 9.5, 8.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(67, cy, 5.2, -0.85, 0.85);
  ctx.fill();

  // Bright single headlamp & ruby taillight
  ctx.fillStyle = '#fef9c3';
  ctx.beginPath();
  ctx.ellipse(104, cy, 3.2, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  rrect(ctx, 21, cy - 3, 3.5, 6, 1.5);
  ctx.fill();
}

function drawTopDownSupplyTruck(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const cy = h / 2;

  ctx.fillStyle = 'rgba(3, 8, 18, 0.45)';
  rrect(ctx, 9, 14, w - 14, h - 22, 10);
  ctx.fill();

  drawTopDownWheels(ctx, w - 26, 30, 26, cy, 19, 7.5);

  // Crisp white corrugated logistics cargo box (rear/center)
  const boxG = ctx.createLinearGradient(0, 10, 0, h - 10);
  boxG.addColorStop(0, '#ffffff');
  boxG.addColorStop(0.65, '#e2e8f0');
  boxG.addColorStop(1, '#94a3b8');
  ctx.fillStyle = boxG;
  rrect(ctx, 10, 10, 74, h - 20, 5);
  ctx.fill();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Corrugated cargo roof ribs
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.25)';
  ctx.lineWidth = 1.4;
  for (let rx = 18; rx < 80; rx += 9) {
    ctx.beginPath();
    ctx.moveTo(rx, 13);
    ctx.lineTo(rx, h - 13);
    ctx.stroke();
  }

  // Amber & navy logistics roof stripe
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(14, 13, 66, 4.5);
  ctx.fillRect(14, h - 17.5, 66, 4.5);
  ctx.fillStyle = '#1e3a5f';
  ctx.fillRect(14, 18, 66, 2.2);
  ctx.fillRect(14, h - 20.2, 66, 2.2);

  // Rear steel roll-up bumper step
  ctx.fillStyle = '#475569';
  rrect(ctx, 6, 14, 5, h - 28, 2);
  ctx.fill();

  // Cab chassis gap connector
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(83, 18, 5, h - 36);

  // Forward cab (white + amber accent)
  const cabG = ctx.createLinearGradient(0, 13, 0, h - 13);
  cabG.addColorStop(0, '#f8fafc');
  cabG.addColorStop(0.6, '#e2e8f0');
  cabG.addColorStop(1, '#94a3b8');
  ctx.fillStyle = cabG;
  rrect(ctx, 87, 13, 33, h - 26, 8);
  ctx.fill();
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Amber roof air fairing on cab
  ctx.fillStyle = '#f59e0b';
  rrect(ctx, 89, 17, 10, h - 34, 4);
  ctx.fill();

  // Broad curved cab windshield
  const glassG = ctx.createLinearGradient(102, 17, 116, h - 17);
  glassG.addColorStop(0, '#7dd3fc');
  glassG.addColorStop(0.4, '#1e3a5f');
  glassG.addColorStop(1, '#0b1528');
  ctx.fillStyle = glassG;
  rrect(ctx, 103, 17, 12, h - 34, 4);
  ctx.fill();

  // Extended commercial side mirrors
  ctx.fillStyle = '#1e293b';
  rrect(ctx, 104, 6, 7, 5.5, 2);
  ctx.fill();
  rrect(ctx, 104, h - 11.5, 7, 5.5, 2);
  ctx.fill();

  // Headlights & Taillights
  ctx.fillStyle = '#fef9c3';
  rrect(ctx, 116, 16, 4.5, 10, 2);
  ctx.fill();
  rrect(ctx, 116, h - 26, 4.5, 10, 2);
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  rrect(ctx, 9, 15, 4, 10, 1.5);
  ctx.fill();
  rrect(ctx, 9, h - 25, 4, 10, 1.5);
  ctx.fill();
}

function drawTopDownClassicClub(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const cx = w / 2;
  const cy = h / 2;

  ctx.fillStyle = 'rgba(3, 8, 18, 0.42)';
  rrect(ctx, 12, 16, w - 20, h - 24, 16);
  ctx.fill();

  drawTopDownWheels(ctx, w - 32, 32, 23, cy, 17, 6.5);

  // Pastel mint/turquoise 1960s roadster body
  const bodyG = ctx.createLinearGradient(0, 13, 0, h - 13);
  bodyG.addColorStop(0, '#99f6e4');
  bodyG.addColorStop(0.45, '#2dd4bf');
  bodyG.addColorStop(0.85, '#0d9488');
  bodyG.addColorStop(1, '#115e59');
  ctx.fillStyle = bodyG;
  rrect(ctx, 10, 14, w - 20, h - 28, 15);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
  ctx.lineWidth = 1.7;
  ctx.stroke();

  // Cream vintage hood accent & side spear
  ctx.fillStyle = '#fefce8';
  rrect(ctx, cx + 18, cy - 8, 30, 16, 5);
  ctx.fill();

  // Open-top convertible cockpit tub
  ctx.fillStyle = '#5c3a21';
  rrect(ctx, 34, 19, 44, h - 38, 7);
  ctx.fill();

  // Twin quilted tan-leather bucket seats
  const seatG = ctx.createLinearGradient(44, 22, 62, 22);
  seatG.addColorStop(0, '#d69e66');
  seatG.addColorStop(1, '#a96b38');
  ctx.fillStyle = seatG;
  rrect(ctx, 42, 22, 18, 10, 4);
  ctx.fill();
  rrect(ctx, 42, h - 32, 18, 10, 4);
  ctx.fill();

  // Folded cream convertible soft-top boot behind seats
  ctx.fillStyle = '#f5f0e1';
  rrect(ctx, 31, 20, 10, h - 40, 4);
  ctx.fill();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Walnut dashboard & thin wood-rim steering wheel (port/left seat)
  ctx.fillStyle = '#78350f';
  ctx.fillRect(72, 20, 5, h - 40);
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(67, 27, 4.8, 0, Math.PI * 2);
  ctx.stroke();

  // Swept chrome-framed windshield
  ctx.strokeStyle = '#f1f5f9';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(74, 19);
  ctx.quadraticCurveTo(84, cy, 74, h - 19);
  ctx.stroke();
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(75.5, 20);
  ctx.quadraticCurveTo(85, cy, 75.5, h - 20);
  ctx.stroke();

  // Chrome bumpers
  ctx.fillStyle = '#e2e8f0';
  rrect(ctx, w - 12, 16, 4, h - 32, 2);
  ctx.fill();
  rrect(ctx, 8, 16, 4, h - 32, 2);
  ctx.fill();

  // Classic round headlights & chrome-bezel taillights
  for (const hy of [19, h - 19]) {
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.arc(w - 13, hy, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ef4444';
  rrect(ctx, 10, 17, 4, 7, 2);
  ctx.fill();
  rrect(ctx, 10, h - 24, 4, 7, 2);
  ctx.fill();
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
// 4. HOSPITALITY COMPLEX PROGRESSIVE TEXTURES (Motel, Diner, Helipad)
// ============================================================================

// --- 4A. MOTEL (280 x 200, Sv.1..Sv.5) ---

function drawMotelDay(ctx: CanvasRenderingContext2D, w: number, h: number, level: number): void {
  const lvl = clampLevel(level, 1, 5);
  drawConcretePad(ctx, 8, 8, w - 16, h - 16, 10, 19300 + lvl, true);

  // Painted guest parking bays along south apron
  ctx.save();
  ctx.fillStyle = '#475569';
  rrect(ctx, 18, 146, w - 36, 38, 5);
  ctx.fill();
  ctx.strokeStyle = 'rgba(241, 245, 249, 0.72)';
  ctx.lineWidth = 1.6;
  const stalls = lvl <= 2 ? 4 : 5;
  for (let i = 1; i < stalls; i++) {
    const sx = 24 + ((w - 48) * i) / stalls;
    ctx.beginPath();
    ctx.moveTo(sx, 150);
    ctx.lineTo(sx, 180);
    ctx.stroke();
  }
  ctx.restore();

  if (lvl === 1) {
    // 4-room single-story roadside motel with terracotta roof & walkway overhang
    // Covered room walkway strip
    ctx.fillStyle = '#e7dfd3';
    rrect(ctx, 32, 114, w - 64, 18, 3);
    ctx.fill();
    for (let i = 0; i < 4; i++) {
      const rx = 44 + i * 48;
      // Room door & small window sill
      ctx.fillStyle = '#78350f';
      ctx.fillRect(rx, 114, 12, 4);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(rx + 16, 114, 18, 3.5);
    }

    drawTerracottaRoof(ctx, 28, 32, w - 56, 84, 7, 7, 9);
    drawSignPlate(ctx, w / 2, 118, 66, 15, '#1e293b', '#d97706', 'MOTEL', '#fef3c7', 9.5);
    drawShrub(ctx, 24, 132, 9.5, 19311, false);
    drawShrub(ctx, w - 24, 132, 9.5, 19312, true);
    return;
  }

  if (lvl === 2) {
    // 6-room upgraded wing + covered reception portico & brick accents
    // Main 6-room wing
    drawTerracottaRoof(ctx, 24, 24, w - 48, 76, 7, 7, 9);
    // Brick parapet accent bands
    ctx.fillStyle = '#9a3412';
    ctx.fillRect(28, 97, w - 56, 4);

    // Walkway strip with 6 room bays
    ctx.fillStyle = '#e7dfd3';
    rrect(ctx, 28, 100, w - 56, 18, 3);
    ctx.fill();
    for (let i = 0; i < 6; i++) {
      const rx = 34 + i * 35;
      ctx.fillStyle = '#78350f';
      ctx.fillRect(rx, 100, 9, 4);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(rx + 12, 100, 14, 3.5);
    }

    // Covered travertine reception portico extending forward on left
    drawRoofSlab(ctx, 26, 100, 74, 42, 5, '#e7dfd3', '#cfc5b4', '#9a3412', 19321, 5, 7, 0.85);
    drawSignPlate(ctx, 63, 121, 56, 14, '#1e293b', '#d97706', 'MOTEL', '#fef3c7', 9);
    drawCedarBench(ctx, 128, 126, 48, 11);
    drawShrub(ctx, 196, 130, 10, 19322, true);
    drawShrub(ctx, 236, 130, 10, 19323, false);
    return;
  }

  if (lvl === 3) {
    // 2-story travertine-and-glass highway hotel with balconies & landscaped entryway
    // Lower ground floor podium & balcony terrace
    drawRoofSlab(ctx, 22, 24, w - 44, 106, 8, '#e6ded0', '#cfc4b2', '#b8aa95', 19331, 6, 8, 0.85);
    // 5 guest balcony bays along south facade
    for (let i = 0; i < 5; i++) {
      const bx = 34 + i * 44;
      ctx.fillStyle = '#1e3a5f';
      rrect(ctx, bx, 110, 34, 14, 2);
      ctx.fill();
      drawGlassReflection(ctx, bx, 110, 34, 14, 0.25);
      // Balcony balustrade
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(bx - 1, 125);
      ctx.lineTo(bx + 35, 125);
      ctx.stroke();
    }

    // Elevated 2nd-story slate roof volume
    drawRoofSlab(ctx, 28, 22, w - 56, 84, 7, '#64748b', '#475569', '#e6ded0', 19332, 9, 12, 0.96);
    drawSkylight(ctx, 46, 38, 76, 30, 3);
    drawHvacUnit(ctx, 152, 36, 36, 26);
    drawHvacUnit(ctx, 196, 36, 36, 26);

    // Reception arrival canopy
    drawRoofSlab(ctx, w / 2 - 42, 118, 84, 26, 5, '#475569', '#334155', '#e2e8f0', 19333, 4, 6, 0.8);
    drawSignPlate(ctx, w / 2, 131, 62, 14, '#0f172a', '#d97706', 'MOTEL', '#fef3c7', 9);
    drawShrub(ctx, 36, 136, 9, 19334, true);
    drawShrub(ctx, w - 36, 136, 9, 19335, true);
    return;
  }

  if (lvl === 4) {
    // 2-story boutique hotel with glowing courtyard terrace & canopy entrance
    // Warm stone courtyard terrace in center-south
    ctx.fillStyle = '#d6c8b4';
    rrect(ctx, 88, 92, 104, 52, 5);
    ctx.fill();
    // Timber pergola slats over courtyard
    ctx.strokeStyle = '#9a5b2d';
    ctx.lineWidth = 2.6;
    for (let px = 96; px <= 184; px += 11) {
      ctx.beginPath();
      ctx.moveTo(px, 96);
      ctx.lineTo(px, 124);
      ctx.stroke();
    }

    // U-shaped boutique hotel wings (north main + west & east wings)
    drawRoofSlab(ctx, 20, 18, w - 40, 76, 7, '#58677a', '#3f4d60', '#e7dfd3', 19341, 8, 11, 0.95);
    drawRoofSlab(ctx, 20, 82, 66, 56, 6, '#64748b', '#475569', '#e7dfd3', 19342, 6, 8, 0.88);
    drawRoofSlab(ctx, w - 86, 82, 66, 56, 6, '#64748b', '#475569', '#e7dfd3', 19343, 6, 8, 0.88);

    // Roof details
    drawSkylight(ctx, 42, 32, 72, 28, 3);
    drawSkylight(ctx, 166, 32, 72, 28, 3);
    drawHvacUnit(ctx, 124, 34, 32, 24);

    // Courtyard patio umbrellas & manicured planters
    drawPatioUmbrella(ctx, 114, 116, 13, '#fef3c7', '#b45309');
    drawPatioUmbrella(ctx, 166, 116, 13, '#fef3c7', '#b45309');

    // Architectural porte-cochère entrance canopy
    drawRoofSlab(ctx, w / 2 - 44, 126, 88, 22, 5, '#334155', '#1e293b', '#d4a359', 19344, 4, 6, 0.85);
    drawSignPlate(ctx, w / 2, 137, 64, 14, '#0f172a', '#d4a359', 'MOTEL', '#fef3c7', 9.5);

    drawShrub(ctx, 32, 142, 8.5, 19345, true);
    drawShrub(ctx, w - 32, 142, 8.5, 19346, true);
    return;
  }

  // Lv.5: 3-story flagship modern Turkish highway hotel with glass facade, rooftop lounge deck & OTEL sign!
  // Ground lobby podium & landscaped arrival plaza
  drawRoofSlab(ctx, 16, 18, w - 32, 118, 9, '#d6cec0', '#bfb5a4', '#f1ece3', 19351, 7, 9, 0.88);

  // Second-floor glass curtain-wall mid-volume
  drawRoofSlab(ctx, 24, 16, w - 48, 98, 8, '#3b5169', '#243547', '#e2e8f0', 19352, 10, 13, 0.96);

  // South glass facade balcony bands
  for (let i = 0; i < 6; i++) {
    const gx = 32 + i * 36;
    ctx.fillStyle = '#0ea5e9';
    rrect(ctx, gx, 104, 28, 12, 2);
    ctx.fill();
    drawGlassReflection(ctx, gx, 104, 28, 12, 0.34);
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(gx, 104, 28, 12);
  }

  // 3rd-story penthouse crown + rooftop timber lounge deck
  drawRoofSlab(ctx, 38, 14, w - 76, 78, 7, '#475569', '#334155', '#f8fafc', 19353, 10, 14, 1.0);

  // Timber rooftop lounge deck on east side of crown
  const deckG = ctx.createLinearGradient(132, 22, 232, 84);
  deckG.addColorStop(0, '#c8925a');
  deckG.addColorStop(1, '#9a6434');
  ctx.fillStyle = deckG;
  rrect(ctx, 134, 22, 98, 62, 5);
  ctx.fill();
  ctx.strokeStyle = 'rgba(69, 26, 3, 0.25)';
  ctx.lineWidth = 0.8;
  for (let dy = 28; dy < 82; dy += 6) {
    ctx.beginPath();
    ctx.moveTo(136, dy);
    ctx.lineTo(230, dy);
    ctx.stroke();
  }
  // Rooftop lounge parasols
  drawPatioUmbrella(ctx, 160, 42, 12.5, '#f8fafc', '#1e3a5f');
  drawPatioUmbrella(ctx, 204, 42, 12.5, '#f8fafc', '#1e3a5f');
  drawPatioUmbrella(ctx, 182, 68, 12.5, '#fef3c7', '#b45309');

  // West penthouse glass atrium skylight
  drawSkylight(ctx, 48, 24, 74, 38, 3);
  drawHvacUnit(ctx, 50, 66, 26, 18);

  // Grand flagship glass-and-steel arrival canopy
  drawRoofSlab(ctx, w / 2 - 52, 120, 104, 26, 6, '#1e293b', '#0f172a', '#d4a359', 19354, 5, 7, 0.9);
  drawGlassReflection(ctx, w / 2 - 46, 124, 92, 18, 0.2);

  // Crisp architectural OTEL roof sign
  drawSignPlate(ctx, 88, 80, 62, 16, '#0f172a', '#d4a359', 'OTEL', '#fef3c7', 10.5);

  // Lush corner planters
  drawShrub(ctx, 26, 136, 10, 19355, true);
  drawShrub(ctx, w - 26, 136, 10, 19356, true);
}

function drawMotelNight(ctx: CanvasRenderingContext2D, w: number, _h: number, level: number): void {
  const lvl = clampLevel(level, 1, 5);

  if (lvl === 1) {
    // 4 cozy room window glows + fascia light
    for (let i = 0; i < 4; i++) {
      const rx = 56 + i * 48;
      ctx.fillStyle = i % 2 === 0 ? '#fde68a' : '#fbbf24';
      ctx.fillRect(rx, 114, 18, 4);
      drawRadialLightPool(
        ctx,
        rx + 9,
        122,
        24,
        16,
        'rgba(253, 224, 130, 0.52)',
        'rgba(245, 158, 11, 0.14)'
      );
    }
    drawRadialLightPool(ctx, w / 2, 118, 40, 14, 'rgba(254, 243, 199, 0.56)', 'rgba(251, 191, 36, 0.14)');
    return;
  }

  if (lvl === 2) {
    for (let i = 0; i < 6; i++) {
      const rx = 46 + i * 35;
      ctx.fillStyle = i % 2 === 0 ? '#fde68a' : '#fbbf24';
      ctx.fillRect(rx, 100, 14, 4);
      drawRadialLightPool(
        ctx,
        rx + 7,
        108,
        18,
        14,
        'rgba(253, 224, 130, 0.48)',
        'rgba(245, 158, 11, 0.12)'
      );
    }
    drawRadialLightPool(ctx, 63, 128, 44, 24, 'rgba(254, 240, 180, 0.66)', 'rgba(245, 158, 11, 0.18)');
    return;
  }

  if (lvl === 3) {
    // 5 glowing balcony suites + skylight + reception canopy downlights
    for (let i = 0; i < 5; i++) {
      const bx = 34 + i * 44;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(253, 224, 130, 0.9)' : 'rgba(251, 191, 36, 0.85)';
      rrect(ctx, bx + 2, 112, 30, 10, 2);
      ctx.fill();
      drawRadialLightPool(
        ctx,
        bx + 17,
        122,
        26,
        18,
        'rgba(253, 224, 130, 0.52)',
        'rgba(245, 158, 11, 0.14)'
      );
    }
    drawRadialLightPool(ctx, 84, 53, 44, 24, 'rgba(253, 224, 130, 0.45)', 'rgba(245, 158, 11, 0.12)');
    drawRadialLightPool(ctx, w / 2, 136, 54, 24, 'rgba(254, 243, 199, 0.68)', 'rgba(245, 158, 11, 0.18)');
    return;
  }

  if (lvl === 4) {
    // Glowing courtyard terrace + skylights + entrance canopy
    drawRadialLightPool(ctx, w / 2, 112, 64, 38, 'rgba(253, 224, 130, 0.62)', 'rgba(245, 158, 11, 0.18)');
    for (const sx of [78, 202]) {
      drawRadialLightPool(ctx, sx, 46, 44, 24, 'rgba(253, 224, 130, 0.48)', 'rgba(245, 158, 11, 0.12)');
    }
    for (const wx of [48, w - 48]) {
      drawRadialLightPool(ctx, wx, 136, 28, 16, 'rgba(254, 240, 180, 0.54)', 'rgba(245, 158, 11, 0.14)');
    }
    drawRadialLightPool(ctx, w / 2, 140, 56, 22, 'rgba(254, 249, 195, 0.72)', 'rgba(251, 191, 36, 0.18)');
    return;
  }

  // Lv.5: Flagship hotel warm illuminated suites, rooftop lounge lanterns, atrium glow & OTEL sign wash
  for (let i = 0; i < 6; i++) {
    const gx = 32 + i * 36;
    ctx.fillStyle = i % 3 === 1 ? 'rgba(251, 191, 36, 0.88)' : 'rgba(254, 240, 180, 0.92)';
    rrect(ctx, gx + 2, 105, 24, 10, 2);
    ctx.fill();
    drawRadialLightPool(
      ctx,
      gx + 14,
      114,
      24,
      18,
      'rgba(253, 224, 130, 0.56)',
      'rgba(245, 158, 11, 0.14)'
    );
  }
  // West atrium skylight golden glow
  drawRadialLightPool(ctx, 85, 43, 48, 30, 'rgba(253, 224, 130, 0.56)', 'rgba(245, 158, 11, 0.14)');
  // Rooftop lounge warm bistro pools
  for (const [lx, ly] of [
    [160, 42],
    [204, 42],
    [182, 68],
  ]) {
    drawRadialLightPool(ctx, lx, ly, 26, 22, 'rgba(254, 240, 180, 0.58)', 'rgba(245, 158, 11, 0.16)');
  }
  // Grand porte-cochère entrance downlight pool + OTEL sign highlight
  drawRadialLightPool(ctx, w / 2, 136, 68, 28, 'rgba(254, 249, 195, 0.74)', 'rgba(251, 191, 36, 0.2)');
  drawRadialLightPool(ctx, 88, 80, 38, 14, 'rgba(254, 243, 199, 0.6)', 'rgba(245, 158, 11, 0.14)');
}

// --- 4B. DINER / 24 SAAT LOKANTA (280 x 200, Sv.1..Sv.5) ---

function drawDinerDay(ctx: CanvasRenderingContext2D, w: number, h: number, level: number): void {
  const lvl = clampLevel(level, 1, 5);
  drawConcretePad(ctx, 8, 8, w - 16, h - 16, 10, 19400 + lvl, true);

  if (lvl === 1) {
    // Cozy roadside köfte/çorba pavilion with striped awning & pickup window
    drawRoofSlab(ctx, 48, 30, 184, 88, 7, '#64748b', '#475569', '#d6c8b4', 19411, 7, 9, 0.9);
    // Stainless kitchen exhaust flue
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.arc(82, 54, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.arc(82, 54, 6, 0, Math.PI * 2);
    ctx.fill();

    // Terracotta & cream striped pickup awning
    drawMultiLayerShadow(ctx, 64, 112, 152, 20, 3, 3, 5, 0.7);
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#b45309' : '#f8f4ec';
      ctx.fillRect(64 + i * 12.66, 112, 12.8, 20);
    }
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1;
    ctx.strokeRect(64, 112, 152, 20);

    drawCedarBench(ctx, 66, 146, 56, 13);
    drawCedarBench(ctx, 158, 146, 56, 13);
    drawSignPlate(ctx, w / 2, 74, 78, 16, '#1e293b', '#d97706', 'LOKANTA', '#fef3c7', 9.5);
    drawShrub(ctx, 30, 148, 10, 19412, true);
    drawShrub(ctx, w - 30, 148, 10, 19413, false);
    return;
  }

  if (lvl === 2) {
    // Expanded timber-and-glass lokanta + outdoor picnic tables + Drive-Thru lane markings
    // Drive-Thru asphalt lane along right flank
    ctx.save();
    ctx.fillStyle = '#475569';
    rrect(ctx, 204, 16, 54, h - 32, 8);
    ctx.fill();
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(231, 26);
    ctx.lineTo(231, h - 26);
    ctx.stroke();
    ctx.setLineDash([]);
    // Lane directional arrow
    ctx.fillStyle = 'rgba(248, 250, 252, 0.85)';
    ctx.beginPath();
    ctx.moveTo(231, 154);
    ctx.lineTo(223, 142);
    ctx.lineTo(239, 142);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Main lokanta building
    drawRoofSlab(ctx, 22, 22, 174, 92, 7, '#58677a', '#3f4d60', '#c8925a', 19421, 7, 9, 0.92);
    drawSkylight(ctx, 42, 38, 68, 28, 3);
    drawHvacUnit(ctx, 144, 38, 34, 26);

    // Timber outdoor deck with 2 picnic tables
    ctx.fillStyle = '#c28d57';
    rrect(ctx, 24, 118, 168, 56, 5);
    ctx.fill();
    for (const tx of [68, 148]) {
      drawCedarBench(ctx, tx - 22, 128, 44, 8);
      drawCedarBench(ctx, tx - 22, 156, 44, 8);
      ctx.fillStyle = '#7c471f';
      rrect(ctx, tx - 24, 139, 48, 14, 2);
      ctx.fill();
    }

    drawSignPlate(ctx, 108, 96, 78, 16, '#1e293b', '#d97706', 'LOKANTA', '#fef3c7', 9.5);
    return;
  }

  if (lvl === 3) {
    // Modern 24h highway restaurant with curved Drive-Thru lane, order menu board & service window
    // Curved Drive-Thru asphalt lane wrapping east & north
    ctx.save();
    ctx.strokeStyle = '#3f4959';
    ctx.lineWidth = 42;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(238, 176);
    ctx.lineTo(238, 44);
    ctx.quadraticCurveTo(238, 24, 212, 24);
    ctx.lineTo(36, 24);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(248, 250, 252, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([7, 7]);
    ctx.beginPath();
    ctx.moveTo(238, 174);
    ctx.lineTo(238, 44);
    ctx.quadraticCurveTo(238, 24, 212, 24);
    ctx.lineTo(42, 24);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Order menu board stand on upper-east turn
    ctx.fillStyle = '#1e293b';
    rrect(ctx, 206, 46, 12, 24, 2.5);
    ctx.fill();
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(214, 49, 3, 18);

    // Modern highway restaurant slab
    drawRoofSlab(ctx, 20, 48, 188, 94, 8, '#58677a', '#3f4d60', '#e7dfd3', 19431, 8, 10, 0.94);
    drawSkylight(ctx, 36, 62, 80, 32, 3);
    drawHvacUnit(ctx, 146, 62, 36, 26);

    // Protruding Drive-Thru service window canopy on east wall
    drawRoofSlab(ctx, 202, 92, 22, 38, 4, '#b45309', '#92400e', '#fef3c7', 19432, 3, 5, 0.78);

    // Front glass dining veranda
    ctx.fillStyle = '#d6c8b4';
    rrect(ctx, 26, 142, 174, 34, 5);
    ctx.fill();
    drawPatioUmbrella(ctx, 64, 160, 12.5, '#f8f4ec', '#b45309');
    drawPatioUmbrella(ctx, 114, 160, 12.5, '#f8f4ec', '#b45309');
    drawPatioUmbrella(ctx, 164, 160, 12.5, '#f8f4ec', '#b45309');

    drawSignPlate(ctx, 108, 122, 86, 16, '#0f172a', '#d97706', '24 SAAT', '#fef3c7', 9.5);
    return;
  }

  if (lvl === 4) {
    // Full-scale brick & glass bistro with patio umbrellas, double Drive-Thru & skylight roof
    // Drive-Thru lane on east side
    ctx.save();
    ctx.fillStyle = '#3f4959';
    rrect(ctx, 206, 14, 56, h - 28, 9);
    ctx.fill();
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.65)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(212, 22);
    ctx.lineTo(212, h - 22);
    ctx.stroke();
    ctx.restore();

    // Brick-parapet bistro building
    drawRoofSlab(ctx, 18, 18, 184, 106, 8, '#475569', '#334155', '#9a3412', 19441, 8, 11, 0.95);
    drawSkylight(ctx, 34, 32, 96, 40, 4);
    drawHvacUnit(ctx, 148, 34, 36, 26);
    drawHvacUnit(ctx, 148, 70, 36, 24);

    // Double Drive-Thru window canopies along east side
    drawRoofSlab(ctx, 198, 34, 24, 30, 4, '#b45309', '#92400e', '#f8fafc', 19442, 3, 5, 0.8);
    drawRoofSlab(ctx, 198, 82, 24, 30, 4, '#b45309', '#92400e', '#f8fafc', 19443, 3, 5, 0.8);

    // Travertine patio terrace on south with 3 parasols & planters
    ctx.fillStyle = '#dfd5c6';
    rrect(ctx, 22, 126, 178, 52, 6);
    ctx.fill();
    drawPatioUmbrella(ctx, 56, 152, 14.5, '#fef3c7', '#9a3412');
    drawPatioUmbrella(ctx, 110, 152, 14.5, '#fef3c7', '#9a3412');
    drawPatioUmbrella(ctx, 164, 152, 14.5, '#fef3c7', '#9a3412');

    drawSignPlate(ctx, 108, 104, 88, 16, '#0f172a', '#d97706', 'LOKANTA', '#fef3c7', 10);
    drawShrub(ctx, 26, 174, 8.5, 19444, true);
    drawShrub(ctx, 194, 174, 8.5, 19445, true);
    return;
  }

  // Lv.5: Flagship 24h Highway Gourmet Restaurant with timber slats, warm glass atrium, full Drive-Thru canopy & bustling terrace!
  // Drive-Thru lane on east side
  ctx.save();
  ctx.fillStyle = '#334155';
  rrect(ctx, 204, 12, 58, h - 24, 9);
  ctx.fill();
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.6)';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([7, 7]);
  ctx.beginPath();
  ctx.moveTo(234, 20);
  ctx.lineTo(234, h - 20);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Main architectural gourmet hall with warm timber-slat surround
  drawRoofSlab(ctx, 16, 16, 184, 108, 9, '#3f4d60', '#273446', '#c8925a', 19451, 9, 12, 0.98);

  // Expansive glass conservatory atrium roof
  drawSkylight(ctx, 30, 28, 114, 52, 5);
  // Warm timber architectural roof slats framing right side
  ctx.strokeStyle = '#c8925a';
  ctx.lineWidth = 2.4;
  for (let sy = 30; sy <= 78; sy += 8) {
    ctx.beginPath();
    ctx.moveTo(152, sy);
    ctx.lineTo(188, sy);
    ctx.stroke();
  }

  // Full-length steel-and-glass Drive-Thru canopy spanning the lane!
  drawRoofSlab(ctx, 196, 26, 62, 92, 6, '#334155', '#1e293b', '#d4a359', 19452, 5, 7, 0.88);
  drawGlassReflection(ctx, 204, 34, 46, 76, 0.22);
  drawSignPlate(ctx, 227, 72, 48, 13, '#0f172a', '#d4a359', 'DRIVE', '#fef3c7', 7.5);

  // Bustling travertine gourmet terrace along south front
  ctx.fillStyle = '#e6ddd0';
  rrect(ctx, 18, 124, 182, 56, 7);
  ctx.fill();
  drawPatioUmbrella(ctx, 44, 152, 13.5, '#fef3c7', '#b45309');
  drawPatioUmbrella(ctx, 88, 152, 13.5, '#f8fafc', '#1e3a5f');
  drawPatioUmbrella(ctx, 132, 152, 13.5, '#fef3c7', '#b45309');
  drawPatioUmbrella(ctx, 174, 152, 13.5, '#f8fafc', '#1e3a5f');

  // Flagship fascia signage
  drawSignPlate(ctx, 108, 104, 96, 17, '#0f172a', '#d4a359', 'LOKANTA 24H', '#fef3c7', 9.5);
  drawShrub(ctx, 24, 174, 9, 19453, true);
  drawShrub(ctx, 194, 174, 9, 19454, true);
}

function drawDinerNight(ctx: CanvasRenderingContext2D, w: number, _h: number, level: number): void {
  const lvl = clampLevel(level, 1, 5);

  if (lvl === 1) {
    drawRadialLightPool(ctx, w / 2, 132, 72, 28, 'rgba(254, 240, 180, 0.68)', 'rgba(245, 158, 11, 0.2)');
    drawRadialLightPool(ctx, w / 2, 74, 42, 16, 'rgba(254, 243, 199, 0.5)', 'rgba(245, 158, 11, 0.12)');
    return;
  }

  if (lvl === 2) {
    drawRadialLightPool(ctx, 76, 52, 42, 24, 'rgba(253, 224, 130, 0.5)', 'rgba(245, 158, 11, 0.14)');
    drawRadialLightPool(ctx, 108, 138, 72, 32, 'rgba(254, 240, 180, 0.62)', 'rgba(245, 158, 11, 0.18)');
    drawRadialLightPool(ctx, 224, 96, 26, 40, 'rgba(254, 243, 199, 0.4)', 'rgba(245, 158, 11, 0.1)');
    return;
  }

  if (lvl === 3) {
    drawRadialLightPool(ctx, 76, 78, 48, 26, 'rgba(253, 224, 130, 0.52)', 'rgba(245, 158, 11, 0.14)');
    // Order menu board backlight & drive-thru service window pool
    drawRadialLightPool(ctx, 218, 58, 22, 18, 'rgba(254, 249, 195, 0.72)', 'rgba(251, 191, 36, 0.18)');
    drawRadialLightPool(ctx, 222, 110, 28, 24, 'rgba(254, 240, 180, 0.64)', 'rgba(245, 158, 11, 0.18)');
    for (const ux of [64, 114, 164]) {
      drawRadialLightPool(ctx, ux, 160, 24, 20, 'rgba(253, 224, 130, 0.52)', 'rgba(245, 158, 11, 0.14)');
    }
    return;
  }

  if (lvl === 4) {
    drawRadialLightPool(ctx, 82, 52, 58, 30, 'rgba(253, 224, 130, 0.58)', 'rgba(245, 158, 11, 0.16)');
    for (const wy of [49, 97]) {
      drawRadialLightPool(ctx, 220, wy, 28, 22, 'rgba(254, 240, 180, 0.66)', 'rgba(245, 158, 11, 0.18)');
    }
    for (const ux of [56, 110, 164]) {
      drawRadialLightPool(ctx, ux, 152, 28, 22, 'rgba(254, 240, 180, 0.56)', 'rgba(245, 158, 11, 0.16)');
    }
    return;
  }

  // Lv.5: Warm glowing glass atrium, Drive-Thru canopy downlights & festive outdoor dining lanterns
  drawRadialLightPool(ctx, 87, 54, 68, 36, 'rgba(253, 224, 130, 0.68)', 'rgba(245, 158, 11, 0.2)');
  drawRadialLightPool(ctx, 228, 72, 40, 56, 'rgba(254, 249, 195, 0.66)', 'rgba(251, 191, 36, 0.18)');
  drawRadialLightPool(ctx, 108, 104, 52, 16, 'rgba(254, 243, 199, 0.62)', 'rgba(245, 158, 11, 0.16)');
  for (const ux of [44, 88, 132, 174]) {
    drawRadialLightPool(ctx, ux, 152, 26, 22, 'rgba(254, 240, 180, 0.6)', 'rgba(245, 158, 11, 0.16)');
  }
}

// --- 4C. HELIPAD (220 x 180, Sv.1..Sv.3) ---

function traceOctagon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number
): void {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    const px = cx + Math.cos(a) * rx;
    const py = cy + Math.sin(a) * ry;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawHelipadDay(ctx: CanvasRenderingContext2D, w: number, h: number, level: number): void {
  const lvl = clampLevel(level, 1, 3);
  const cx = lvl === 3 ? w * 0.54 : w * 0.5;
  const cy = lvl === 3 ? h * 0.52 : h * 0.5;
  const rx = lvl === 3 ? 74 : 78;
  const ry = lvl === 3 ? 64 : 68;

  // Base gravel/asphalt shoulder pad
  drawConcretePad(ctx, 8, 8, w - 16, h - 16, 12, 19500 + lvl, false);

  // Lv.3: Plush crimson VIP carpet walkway leading south/east toward hospitality complex
  if (lvl === 3) {
    ctx.save();
    ctx.fillStyle = '#991b1b';
    rrect(ctx, cx - 16, cy + ry - 8, 32, h - (cy + ry) + 2, 2);
    ctx.fill();
    ctx.strokeStyle = '#d4a359';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - 13, cy + ry - 6);
    ctx.lineTo(cx - 13, h - 8);
    ctx.moveTo(cx + 13, cy + ry - 6);
    ctx.lineTo(cx + 13, h - 8);
    ctx.stroke();
    // Brushed brass stanchion posts
    for (const py of [cy + ry + 2, h - 12]) {
      for (const px of [cx - 18, cx + 18]) {
        ctx.fillStyle = '#d4a359';
        ctx.beginPath();
        ctx.arc(px, py, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // Octagonal concrete landing pad shadow
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
  traceOctagon(ctx, cx + 4, cy + 5, rx + 2, ry + 2);
  ctx.fill();

  // Reinforced concrete octagon slab
  const padG = ctx.createLinearGradient(cx - rx, cy - ry, cx + rx, cy + ry);
  padG.addColorStop(0, '#788496');
  padG.addColorStop(0.5, '#64748b');
  padG.addColorStop(1, '#475569');
  ctx.fillStyle = padG;
  traceOctagon(ctx, cx, cy, rx, ry);
  ctx.fill();

  ctx.save();
  traceOctagon(ctx, cx, cy, rx, ry);
  ctx.clip();
  drawSpeckleTexture(
    ctx,
    cx - rx,
    cy - ry,
    rx * 2,
    ry * 2,
    19510 + lvl,
    180,
    ['rgba(255,255,255,0.12)', 'rgba(15,23,42,0.16)']
  );
  // Subtle concrete joint cross
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.18)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx - rx, cy);
  ctx.lineTo(cx + rx, cy);
  ctx.moveTo(cx, cy - ry);
  ctx.lineTo(cx, cy + ry);
  ctx.stroke();
  ctx.restore();

  // Beveled concrete safety curb outline
  ctx.strokeStyle = lvl >= 2 ? '#e2e8f0' : '#cbd5e1';
  ctx.lineWidth = 2.4;
  traceOctagon(ctx, cx, cy, rx, ry);
  ctx.stroke();

  // Crisp aviation yellow touchdown circle (double ring on Lv.3)
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = lvl === 3 ? 5.5 : 5;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx * 0.64, ry * 0.64, 0, 0, Math.PI * 2);
  ctx.stroke();

  if (lvl === 3) {
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx * 0.76, ry * 0.76, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Bold high-contrast white aviation 'H'
  ctx.fillStyle = '#f8fafc';
  const hw = 30;
  const hh = 36;
  const bar = 8;
  ctx.fillRect(cx - hw / 2, cy - hh / 2, bar, hh);
  ctx.fillRect(cx + hw / 2 - bar, cy - hh / 2, bar, hh);
  ctx.fillRect(cx - hw / 2, cy - bar / 2, hw, bar);

  // Corner tie-down rings (Lv.1+)
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.4;
  for (const [dx, dy] of [
    [-34, -28],
    [34, -28],
    [-34, 28],
    [34, 28],
  ]) {
    ctx.beginPath();
    ctx.arc(cx + dx, cy + dy, 2.4, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Lv.2+: Perimeter approach light housings, steel safety railing & striped windsock pole!
  if (lvl >= 2) {
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + Math.PI / 8;
      const lx = cx + Math.cos(a) * (rx - 4);
      const ly = cy + Math.sin(a) * (ry - 4);
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(lx, ly, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = lvl === 3 ? '#d4a359' : '#eab308';
      ctx.beginPath();
      ctx.arc(lx, ly, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Steel safety railing along upper edge
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx - 34, cy - ry - 5);
    ctx.lineTo(cx + 34, cy - ry - 5);
    ctx.stroke();

    // Orange-and-white striped windsock on pole (top-right corner)
    const wx = w - 26;
    const wy = 28;
    // Windsock shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
    ctx.beginPath();
    ctx.moveTo(wx + 3, wy + 5);
    ctx.lineTo(wx - 15, wy + 13);
    ctx.lineTo(wx - 13, wy + 18);
    ctx.lineTo(wx + 5, wy + 8);
    ctx.closePath();
    ctx.fill();
    // Pole mast
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(wx, wy, 3.2, 0, Math.PI * 2);
    ctx.fill();
    // Striped conical windsock streaming SW
    const segs = 4;
    for (let s = 0; s < segs; s++) {
      const t0 = s / segs;
      const t1 = (s + 1) / segs;
      const x0 = wx - t0 * 18;
      const y0 = wy + t0 * 9;
      const x1 = wx - t1 * 18;
      const y1 = wy + t1 * 9;
      const r0 = 4.2 - t0 * 2.2;
      const r1 = 4.2 - t1 * 2.2;
      ctx.fillStyle = s % 2 === 0 ? '#ea580c' : '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(x0, y0 - r0);
      ctx.lineTo(x1, y1 - r1);
      ctx.lineTo(x1, y1 + r1);
      ctx.lineTo(x0, y0 + r0);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Lv.3: Sleek glass VIP reception shelter in top-left corner
  if (lvl === 3) {
    drawRoofSlab(ctx, 14, 14, 52, 44, 6, '#334155', '#1e293b', '#d4a359', 19531, 4, 6, 0.88);
    drawSkylight(ctx, 20, 20, 40, 22, 2);
    drawSignPlate(ctx, 40, 49, 32, 11, '#0f172a', '#d4a359', 'VIP', '#fef3c7', 7.5);
  }
  ctx.restore();
}

function drawHelipadNight(ctx: CanvasRenderingContext2D, w: number, h: number, level: number): void {
  const lvl = clampLevel(level, 1, 3);
  const cx = lvl === 3 ? w * 0.54 : w * 0.5;
  const cy = lvl === 3 ? h * 0.52 : h * 0.5;
  const rx = lvl === 3 ? 74 : 78;
  const ry = lvl === 3 ? 64 : 68;

  // Soft pad floodlight wash over central H
  drawRadialLightPool(
    ctx,
    cx,
    cy,
    54,
    46,
    'rgba(254, 249, 195, 0.36)',
    'rgba(251, 191, 36, 0.1)'
  );

  if (lvl >= 2) {
    // 8 perimeter aviation guidance beacons (soft emerald & warm amber aviation spec)
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + Math.PI / 8;
      const lx = cx + Math.cos(a) * (rx - 4);
      const ly = cy + Math.sin(a) * (ry - 4);
      const isAmber = i % 2 === 0;
      drawRadialLightPool(
        ctx,
        lx,
        ly,
        14,
        14,
        isAmber ? 'rgba(253, 224, 130, 0.78)' : 'rgba(134, 239, 172, 0.72)',
        isAmber ? 'rgba(245, 158, 11, 0.18)' : 'rgba(16, 185, 129, 0.14)'
      );
      ctx.fillStyle = '#fffbeb';
      ctx.beginPath();
      ctx.arc(lx, ly, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    // Windsock top spotlight
    drawRadialLightPool(ctx, w - 30, 32, 18, 16, 'rgba(254, 243, 199, 0.54)', 'rgba(245, 158, 11, 0.12)');
  }

  if (lvl === 3) {
    // VIP reception shelter warm golden glow
    drawRadialLightPool(ctx, 40, 36, 36, 30, 'rgba(253, 224, 130, 0.66)', 'rgba(245, 158, 11, 0.18)');
    // VIP crimson carpet walkway bollard pools
    for (const px of [cx - 18, cx + 18]) {
      drawRadialLightPool(ctx, px, h - 12, 16, 14, 'rgba(254, 240, 180, 0.62)', 'rgba(245, 158, 11, 0.14)');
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

export function getVehicleCatalogPreviewDataUrl(id: GalleryVehicleId, locked: boolean): string {
  const cacheKey = `${id}:${locked ? '1' : '0'}`;
  const cached = catalogPreviewCache.get(cacheKey);
  if (cached !== undefined) return cached;

  if (typeof document === 'undefined') return '';

  const outCanvas = document.createElement('canvas');
  outCanvas.width = GALLERY_W;
  outCanvas.height = GALLERY_H;
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) return '';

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

  const painter = GALLERY_PAINTERS[id];

  if (!locked) {
    painter(outCtx);
  } else {
    // Render exact vehicle onto offscreen scratch layer, then silhouette-fill in cool dark slate
    const scratch = document.createElement('canvas');
    scratch.width = GALLERY_W;
    scratch.height = GALLERY_H;
    const sCtx = scratch.getContext('2d');
    if (sCtx) {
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

      outCtx.drawImage(scratch, 0, 0);
    }
  }

  const dataUrl = outCanvas.toDataURL('image/png');
  catalogPreviewCache.set(cacheKey, dataUrl);
  return dataUrl;
}
