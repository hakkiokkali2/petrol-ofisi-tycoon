import type Phaser from 'phaser';
import { createHiDpiCanvasTexture } from './hiDpiTexture';

/**
 * Petrol Ofisi Tycoon v23.0 - 15 New 3-Directional 2.5D Vehicle Textures.
 *
 * Generates Hay Day / Cozy Tycoon ~40 deg front-facing oblique diorama sprites
 * for 7 passenger/commercial vehicles, 4 motorcycles with helmeted riders, and
 * 4 heavy construction/excavation/emergency trucks.
 *
 * Every vehicle registers 3 HiDPI textures via createHiDpiCanvasTexture:
 *   1. `${key}`       - 3/4 side profile facing +X (East / Right), centered
 *   2. `${key}_front` - driving DOWN (+Y) toward viewer
 *   3. `${key}_back`  - driving UP (-Y) away from viewer
 *
 * Art direction: warm espresso/slate ink outlines (#2b241d / #1e293b), sunlit
 * top-left paint & metallic highlights, shaded lower rockers, glossy sky-reflecting
 * cabin glass with diagonal specular streaks, sculpted wheels with recessed arches,
 * soft grounded contact shadows, and Turkish license plates (34, 06, 35, 07, 16, 41).
 */

export const V23_CAR_KEYS = [
  'car_hatch_0',
  'car_hatch_1',
  'veh_pickup',
  'veh_retro_sedan',
  'veh_shuttle',
  'veh_armored',
  'veh_reefer',
] as const;

export const V23_MOTO_KEYS = [
  'moto_scooter',
  'moto_cruiser',
  'moto_adventure',
  'moto_ev',
] as const;

export const V23_HEAVY_KEYS = [
  'heavy_dump_truck',
  'heavy_concrete_mixer',
  'heavy_lowbed',
  'heavy_fire_truck',
] as const;

export const V23_ALL_VEHICLE_KEYS: readonly string[] = [
  ...V23_CAR_KEYS,
  ...V23_MOTO_KEYS,
  ...V23_HEAVY_KEYS,
];

const V23_MOTO_SET: ReadonlySet<string> = new Set<string>(V23_MOTO_KEYS);
const V23_HEAVY_SET: ReadonlySet<string> = new Set<string>(V23_HEAVY_KEYS);

export function isV23MotoKey(key: string): boolean {
  return V23_MOTO_SET.has(key);
}

export function isV23HeavyKey(key: string): boolean {
  return V23_HEAVY_SET.has(key);
}

const DIR_W = 76;
const DIR_H = 104;
const DIR_HEAVY_W = 86;
const DIR_HEAVY_H = 124;

const MOTO_SIDE_W = 100;
const MOTO_SIDE_H = 64;
const HEAVY_SIDE_W = 184;
const HEAVY_SIDE_H = 84;

const INK_WARM = '#2b241d';
const INK_SLATE = '#1e293b';

type FacingDir = 'front' | 'back';
type PlateCode = '34' | '06' | '35' | '07' | '16' | '41';
type WheelStyle = 'alloy' | 'sport' | 'offroad' | 'classic' | 'heavy' | 'steel' | 'moto' | 'scooter';

// ============================================================================
// 1. SHARED 2.5D DIORAMA PRIMITIVES
// ============================================================================

function makeTex(
  scene: Phaser.Scene,
  key: string,
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
): void {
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
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawGroundShadow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  alpha = 0.34
): void {
  ctx.save();
  ctx.fillStyle = `rgba(22, 26, 36, ${(alpha * 0.5).toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(cx + 1.5, cy + 1.8, rx * 1.07, ry * 1.1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgba(18, 22, 32, ${alpha.toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 0.4, rx * 0.9, ry * 0.84, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Sculpted 2.5D side wheel with recessed arch well, rubber tread, rim spokes, and outline */
function drawSideWheel(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  style: WheelStyle = 'alloy',
  drawArch = true
): void {
  ctx.save();
  if (drawArch) {
    // Dark recessed wheel well behind top half of tire
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(cx, cy - 0.8, radius + 2.4, Math.PI * 0.96, Math.PI * 2.04);
    ctx.closePath();
    ctx.fill();
  }

  // Outer rubber tire
  const tg = ctx.createRadialGradient(cx - radius * 0.28, cy - radius * 0.3, radius * 0.2, cx, cy, radius);
  tg.addColorStop(0, '#475569');
  tg.addColorStop(0.55, '#1e293b');
  tg.addColorStop(1, '#0b0f19');
  ctx.fillStyle = tg;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();

  // Chunky off-road / heavy tread lugs around tire perimeter
  if (style === 'offroad' || style === 'heavy') {
    const lugCount = style === 'offroad' ? 10 : 12;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = style === 'offroad' ? 1.5 : 1.1;
    for (let i = 0; i < lugCount; i++) {
      const a = (i / lugCount) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (radius - 1.4), cy + Math.sin(a) * (radius - 1.4));
      ctx.lineTo(cx + Math.cos(a) * (radius + 0.5), cy + Math.sin(a) * (radius + 0.5));
      ctx.stroke();
    }
  }

  // Classic whitewall ring
  if (style === 'classic') {
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = Math.max(1.2, radius * 0.16);
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.72, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Inner metallic rim
  const rimR = radius * (style === 'offroad' ? 0.54 : style === 'moto' ? 0.66 : 0.6);
  const rg = ctx.createLinearGradient(cx - rimR, cy - rimR, cx + rimR, cy + rimR);
  if (style === 'sport') {
    rg.addColorStop(0, '#94a3b8');
    rg.addColorStop(0.5, '#334155');
    rg.addColorStop(1, '#0f172a');
  } else if (style === 'steel') {
    rg.addColorStop(0, '#cbd5e1');
    rg.addColorStop(0.55, '#64748b');
    rg.addColorStop(1, '#334155');
  } else if (style === 'classic') {
    rg.addColorStop(0, '#ffffff');
    rg.addColorStop(0.5, '#e2e8f0');
    rg.addColorStop(1, '#94a3b8');
  } else {
    rg.addColorStop(0, '#f8fafc');
    rg.addColorStop(0.5, '#cbd5e1');
    rg.addColorStop(1, '#64748b');
  }
  ctx.fillStyle = rg;
  ctx.beginPath();
  ctx.arc(cx, cy, rimR, 0, Math.PI * 2);
  ctx.fill();

  // Spokes / hub detailing
  if (style === 'alloy' || style === 'sport' || style === 'moto') {
    const spokes = style === 'moto' ? 8 : 5;
    ctx.strokeStyle = style === 'sport' ? '#e2e8f0' : '#475569';
    ctx.lineWidth = style === 'moto' ? 0.85 : 1.15;
    for (let i = 0; i < spokes; i++) {
      const a = (i / spokes) * Math.PI * 2 - Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * (rimR - 0.6), cy + Math.sin(a) * (rimR - 0.6));
      ctx.stroke();
    }
  } else if (style === 'heavy' || style === 'steel' || style === 'offroad') {
    // Lug bolt ring
    ctx.fillStyle = '#1e293b';
    const bolts = 6;
    for (let i = 0; i < bolts; i++) {
      const a = (i / bolts) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * rimR * 0.62, cy + Math.sin(a) * rimR * 0.62, 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Center hubcap
  ctx.fillStyle = style === 'sport' ? '#ef4444' : style === 'classic' ? '#f8fafc' : '#334155';
  ctx.beginPath();
  ctx.arc(cx, cy, Math.max(1.5, rimR * 0.34), 0, Math.PI * 2);
  ctx.fill();

  // Specular glint on rim
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.beginPath();
  ctx.arc(cx - rimR * 0.32, cy - rimR * 0.32, Math.max(0.9, rimR * 0.2), 0, Math.PI * 2);
  ctx.fill();

  // Crisp ink outline
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.35;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/** Side-profile glossy sky-reflecting cabin glass with diagonal streaks */
function drawSideGlass(
  ctx: CanvasRenderingContext2D,
  tracePath: () => void,
  x0: number,
  y0: number,
  w: number,
  h: number,
  darkTint = false
): void {
  ctx.save();
  tracePath();
  const g = ctx.createLinearGradient(x0, y0, x0 + w * 0.35, y0 + h);
  if (darkTint) {
    g.addColorStop(0, '#5a7ea3');
    g.addColorStop(0.45, '#1e354d');
    g.addColorStop(1, '#0b1526');
  } else {
    g.addColorStop(0, '#bae6fd');
    g.addColorStop(0.35, '#5a99c4');
    g.addColorStop(0.75, '#274d73');
    g.addColorStop(1, '#152a45');
  }
  ctx.fillStyle = g;
  ctx.fill();

  ctx.clip();
  // Diagonal sunlit specular streaks
  ctx.fillStyle = darkTint ? 'rgba(224, 242, 254, 0.22)' : 'rgba(255, 255, 255, 0.38)';
  ctx.beginPath();
  ctx.moveTo(x0 + w * 0.14, y0 - 2);
  ctx.lineTo(x0 + w * 0.3, y0 - 2);
  ctx.lineTo(x0 + w * 0.1, y0 + h + 2);
  ctx.lineTo(x0 - w * 0.04, y0 + h + 2);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = darkTint ? 'rgba(224, 242, 254, 0.12)' : 'rgba(255, 255, 255, 0.22)';
  ctx.beginPath();
  ctx.moveTo(x0 + w * 0.52, y0 - 2);
  ctx.lineTo(x0 + w * 0.62, y0 - 2);
  ctx.lineTo(x0 + w * 0.44, y0 + h + 2);
  ctx.lineTo(x0 + w * 0.34, y0 + h + 2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.save();
  tracePath();
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.25;
  ctx.stroke();
  ctx.restore();
}

/** Rubber tires peeking cleanly underneath front & back oblique views */
function drawFrontBackTires(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topY: number,
  halfSpan: number,
  tireW: number,
  tireH: number,
  opts?: { dual?: boolean; whitewall?: boolean }
): void {
  const dual = opts?.dual ?? false;
  const whitewall = opts?.whitewall ?? false;

  const paintOne = (x: number, w: number) => {
    ctx.save();
    const g = ctx.createLinearGradient(x, topY, x + w, topY + tireH);
    g.addColorStop(0, '#374151');
    g.addColorStop(0.5, '#1f242d');
    g.addColorStop(1, '#0f131a');
    ctx.fillStyle = g;
    rrect(ctx, x, topY, w, tireH, Math.min(3.5, w * 0.38));
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.35, topY + 2);
    ctx.lineTo(x + w * 0.35, topY + tireH - 2);
    ctx.moveTo(x + w * 0.68, topY + 2);
    ctx.lineTo(x + w * 0.68, topY + tireH - 2);
    ctx.stroke();

    if (whitewall) {
      ctx.fillStyle = 'rgba(248, 250, 252, 0.8)';
      ctx.fillRect(x + 0.8, topY + 2, 1.4, tireH - 4);
      ctx.fillRect(x + w - 2.2, topY + 2, 1.4, tireH - 4);
    }

    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.25;
    rrect(ctx, x, topY, w, tireH, Math.min(3.5, w * 0.38));
    ctx.stroke();
    ctx.restore();
  };

  if (dual) {
    const subW = tireW * 0.54;
    paintOne(cx - halfSpan - subW * 0.52, subW);
    paintOne(cx - halfSpan + subW * 0.42, subW);
    paintOne(cx + halfSpan - subW * 1.42, subW);
    paintOne(cx + halfSpan - subW * 0.48, subW);
  } else {
    paintOne(cx - halfSpan - tireW / 2, tireW);
    paintOne(cx + halfSpan - tireW / 2, tireW);
  }
}

/** Glossy front windshield or rear window for front/back oblique views */
function drawObliqueGlass(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topY: number,
  botY: number,
  topW: number,
  botW: number,
  opts?: {
    darkTint?: boolean;
    wipers?: boolean;
    rearWiper?: boolean;
    defroster?: boolean;
    chromeFrame?: boolean;
  }
): void {
  const darkTint = opts?.darkTint ?? false;
  const maxW = Math.max(topW, botW);
  const x0 = cx - maxW / 2;

  const trace = () => {
    ctx.beginPath();
    ctx.moveTo(cx - topW / 2, topY + 1.4);
    ctx.quadraticCurveTo(cx, topY - 1.2, cx + topW / 2, topY + 1.4);
    ctx.lineTo(cx + botW / 2, botY - 1);
    ctx.quadraticCurveTo(cx, botY + 1.8, cx - botW / 2, botY - 1);
    ctx.closePath();
  };

  ctx.save();
  trace();
  const g = ctx.createLinearGradient(cx - maxW * 0.3, topY, cx + maxW * 0.25, botY);
  if (darkTint) {
    g.addColorStop(0, '#5a7ea3');
    g.addColorStop(0.35, '#1e354d');
    g.addColorStop(1, '#0b1526');
  } else {
    g.addColorStop(0, '#bae6fd');
    g.addColorStop(0.3, '#5a99c4');
    g.addColorStop(0.72, '#274d73');
    g.addColorStop(1, '#152a45');
  }
  ctx.fillStyle = g;
  ctx.fill();

  ctx.clip();
  ctx.fillStyle = darkTint ? 'rgba(224, 242, 254, 0.22)' : 'rgba(255, 255, 255, 0.38)';
  ctx.beginPath();
  ctx.moveTo(x0 + maxW * 0.12, topY - 3);
  ctx.lineTo(x0 + maxW * 0.32, topY - 3);
  ctx.lineTo(x0 + maxW * 0.08, botY + 3);
  ctx.lineTo(x0 - maxW * 0.08, botY + 3);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = darkTint ? 'rgba(224, 242, 254, 0.12)' : 'rgba(255, 255, 255, 0.2)';
  ctx.beginPath();
  ctx.moveTo(x0 + maxW * 0.44, topY - 3);
  ctx.lineTo(x0 + maxW * 0.54, topY - 3);
  ctx.lineTo(x0 + maxW * 0.34, botY + 3);
  ctx.lineTo(x0 + maxW * 0.24, botY + 3);
  ctx.closePath();
  ctx.fill();

  if (opts?.defroster) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.13)';
    ctx.lineWidth = 0.7;
    for (let ry = topY + 4; ry < botY - 3; ry += 3.2) {
      ctx.beginPath();
      ctx.moveTo(cx - botW * 0.4, ry);
      ctx.lineTo(cx + botW * 0.4, ry);
      ctx.stroke();
    }
  }
  ctx.restore();

  ctx.save();
  trace();
  ctx.strokeStyle = opts?.chromeFrame ? '#e2e8f0' : INK_SLATE;
  ctx.lineWidth = opts?.chromeFrame ? 2.0 : 1.3;
  ctx.stroke();
  if (opts?.chromeFrame) {
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 0.75;
    ctx.stroke();
  }

  if (opts?.wipers) {
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx - botW * 0.34, botY - 1.2);
    ctx.lineTo(cx - botW * 0.06, botY - 4.2);
    ctx.moveTo(cx + botW * 0.04, botY - 1.2);
    ctx.lineTo(cx + botW * 0.33, botY - 4.2);
    ctx.stroke();
  }
  if (opts?.rearWiper) {
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(cx, botY - 1);
    ctx.lineTo(cx + botW * 0.24, botY - 4.2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSideMirrors(
  ctx: CanvasRenderingContext2D,
  cx: number,
  y: number,
  halfSpan: number,
  w: number,
  h: number,
  color: string,
  ink = INK_WARM
): void {
  ctx.save();
  for (const side of [-1, 1] as const) {
    const mx = side < 0 ? cx - halfSpan - w + 1 : cx + halfSpan - 1;
    ctx.fillStyle = '#334155';
    ctx.fillRect(side < 0 ? mx + w - 1 : mx - 2, y + h * 0.35, 3, Math.max(2, h * 0.3));
    ctx.fillStyle = color;
    rrect(ctx, mx, y, w, h, Math.min(2.2, w * 0.35));
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.05;
    ctx.stroke();
  }
  ctx.restore();
}

function drawHeadlightPair(
  ctx: CanvasRenderingContext2D,
  cx: number,
  y: number,
  halfSpan: number,
  w: number,
  h: number,
  style: 'halogen' | 'led' | 'round' | 'rect' = 'halogen'
): void {
  ctx.save();
  for (const side of [-1, 1] as const) {
    if (style === 'round') {
      const lx = cx + side * halfSpan;
      const r = Math.min(w, h) * 0.52;
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(lx, y, r + 1.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = INK_SLATE;
      ctx.lineWidth = 1.05;
      ctx.stroke();

      const g = ctx.createRadialGradient(lx - r * 0.25, y - r * 0.25, 0.5, lx, y, r);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.55, '#fef9c3');
      g.addColorStop(1, '#f59e0b');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(lx, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = INK_SLATE;
      ctx.lineWidth = 0.85;
      ctx.stroke();
    } else {
      const lx = side < 0 ? cx - halfSpan - w / 2 : cx + halfSpan - w / 2;
      const rad = style === 'rect' ? 1.4 : Math.min(w, h) * 0.36;
      const g = ctx.createLinearGradient(lx, y, lx, y + h);
      if (style === 'led') {
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.55, '#e0f2fe');
        g.addColorStop(1, '#38bdf8');
      } else {
        g.addColorStop(0, '#fffbeb');
        g.addColorStop(0.55, '#fef08a');
        g.addColorStop(1, '#f59e0b');
      }
      ctx.fillStyle = g;
      rrect(ctx, lx, y, w, h, rad);
      ctx.fill();
      ctx.strokeStyle = INK_SLATE;
      ctx.lineWidth = 1.05;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(lx + (side < 0 ? w * 0.62 : w * 0.38), y + h * 0.4, Math.max(1, h * 0.22), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawTaillightPair(
  ctx: CanvasRenderingContext2D,
  cx: number,
  y: number,
  halfSpan: number,
  w: number,
  h: number,
  style: 'standard' | 'vertical' | 'blade' = 'standard'
): void {
  ctx.save();
  for (const side of [-1, 1] as const) {
    const lx = side < 0 ? cx - halfSpan - w / 2 : cx + halfSpan - w / 2;
    const g = ctx.createLinearGradient(lx, y, lx, y + h);
    g.addColorStop(0, '#ef4444');
    g.addColorStop(0.65, '#dc2626');
    g.addColorStop(1, '#991b1b');
    ctx.fillStyle = g;
    rrect(ctx, lx, y, w, h, Math.min(w, h) * 0.28);
    ctx.fill();

    ctx.fillStyle = 'rgba(254, 202, 202, 0.72)';
    if (style === 'vertical') {
      ctx.fillRect(lx + w * 0.25, y + h * 0.36, w * 0.5, h * 0.36);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(lx + 0.9, y + 1, w - 1.8, Math.max(2, h * 0.24));
    } else if (style === 'blade') {
      ctx.fillRect(lx + 1.4, y + h * 0.34, w - 2.8, Math.max(1.2, h * 0.28));
    } else {
      ctx.fillRect(lx + 1.4, y + h * 0.48, w - 2.8, Math.max(1.3, h * 0.24));
      ctx.fillStyle = '#f59e0b';
      const amberW = Math.max(2, w * 0.28);
      ctx.fillRect(
        side < 0 ? lx + 0.8 : lx + w - amberW - 0.8,
        y + 0.9,
        amberW,
        Math.max(1.5, h * 0.34)
      );
    }

    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.05;
    rrect(ctx, lx, y, w, h, Math.min(w, h) * 0.28);
    ctx.stroke();
  }
  ctx.restore();
}

/** Turkish license plate with blue TR band and city code (34, 06, 35, 07, 16, 41) */
function drawTurkishPlate(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w = 16,
  h = 5.4,
  code: PlateCode = '34'
): void {
  const x = cx - w / 2;
  const y = cy - h / 2;
  ctx.save();
  ctx.fillStyle = '#f8fafc';
  rrect(ctx, x, y, w, h, 1.1);
  ctx.fill();

  const trW = Math.max(2.3, w * 0.17);
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(x + 0.5, y + 0.5, trW, h - 1);

  ctx.fillStyle = '#0f172a';
  if (w >= 13 && h >= 4.8) {
    ctx.font = `800 ${Math.max(3.5, h * 0.66).toFixed(1)}px system-ui, sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(code, x + trW + 1.0, cy + 0.35);
    ctx.fillRect(x + trW + 6.4, cy - 0.7, Math.max(2.2, w - trW - 8.0), 1.35);
  } else {
    ctx.fillRect(x + trW + 1.1, cy - 0.6, Math.max(2, w - trW - 2.4), 1.2);
  }

  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 0.85;
  rrect(ctx, x, y, w, h, 1.1);
  ctx.stroke();
  ctx.restore();
}

function drawExhaustTips(
  ctx: CanvasRenderingContext2D,
  cx: number,
  y: number,
  halfSpan: number,
  mode: 'single' | 'dual' | 'none'
): void {
  if (mode === 'none') return;
  ctx.save();
  const pipe = (px: number, r = 2.0) => {
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.ellipse(px, y, r, r * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 0.9;
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(px, y, r * 0.55, r * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  if (mode === 'single') {
    pipe(cx + halfSpan, 2.1);
  } else {
    pipe(cx - halfSpan, 2.1);
    pipe(cx + halfSpan, 2.1);
  }
  ctx.restore();
}

function drawHazardStripes(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  stripeW = 4.5,
  colorA = '#facc15',
  colorB = '#1e293b'
): void {
  ctx.save();
  rrect(ctx, x, y, w, h, Math.min(2, h * 0.3));
  ctx.clip();
  ctx.fillStyle = colorA;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = colorB;
  for (let sx = x - h; sx < x + w + h; sx += stripeW * 2) {
    ctx.beginPath();
    ctx.moveTo(sx, y + h);
    ctx.lineTo(sx + stripeW, y + h);
    ctx.lineTo(sx + stripeW + h * 0.65, y);
    ctx.lineTo(sx + h * 0.65, y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.05;
  rrect(ctx, x, y, w, h, Math.min(2, h * 0.3));
  ctx.stroke();
  ctx.restore();
}

function drawRoofBeacon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
  color: 'amber' | 'blue' | 'red'
): void {
  ctx.save();
  // Base mount
  ctx.fillStyle = '#334155';
  rrect(ctx, cx - w * 0.58, cy + h * 0.15, w * 1.16, h * 0.45, 1.2);
  ctx.fill();

  const g = ctx.createRadialGradient(cx - w * 0.16, cy - h * 0.18, 0.4, cx, cy, Math.max(w, h) * 0.7);
  if (color === 'amber') {
    g.addColorStop(0, '#fef9c3');
    g.addColorStop(0.5, '#f59e0b');
    g.addColorStop(1, '#b45309');
  } else if (color === 'blue') {
    g.addColorStop(0, '#e0f2fe');
    g.addColorStop(0.5, '#2563eb');
    g.addColorStop(1, '#1e3a8a');
  } else {
    g.addColorStop(0, '#fee2e2');
    g.addColorStop(0.5, '#ef4444');
    g.addColorStop(1, '#991b1b');
  }
  ctx.fillStyle = g;
  rrect(ctx, cx - w / 2, cy - h / 2, w, h * 0.85, Math.min(w, h) * 0.42);
  ctx.fill();
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.0;
  ctx.stroke();
  ctx.restore();
}

function drawEmergencyLightbar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  y: number,
  w: number,
  h: number
): void {
  ctx.save();
  const x0 = cx - w / 2;
  // Left blue lens
  ctx.fillStyle = '#2563eb';
  rrect(ctx, x0, y, w * 0.42, h, 2);
  ctx.fill();
  // Center white housing
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(x0 + w * 0.4, y + 0.4, w * 0.2, h - 0.8);
  // Right red lens
  ctx.fillStyle = '#dc2626';
  rrect(ctx, x0 + w * 0.58, y, w * 0.42, h, 2);
  ctx.fill();
  // Top highlight strip
  ctx.fillStyle = 'rgba(255, 255, 255, 0.48)';
  ctx.fillRect(x0 + 2, y + 0.9, w - 4, Math.max(1.1, h * 0.28));
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.05;
  rrect(ctx, x0, y, w, h, 2);
  ctx.stroke();
  ctx.restore();
}

// ============================================================================
// SECTION A: 7 NEW PASSENGER / COMMERCIAL VEHICLES
// ============================================================================

// --- A1 & A2: Compact Modern Hatchbacks (car_hatch_0, car_hatch_1) 110x66 ---

interface HatchConfig {
  body: string;
  hi: string;
  shade: string;
  sporty: boolean;
  plate: PlateCode;
}

function drawHatchSide(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cfg: HatchConfig
): void {
  drawGroundShadow(ctx, w * 0.5, h - 9.5, w * 0.42, 6.8, 0.34);

  // Far-side wheel peeks
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.ellipse(27, h - 14.5, 6.2, 2.8, 0, 0, Math.PI * 2);
  ctx.ellipse(w - 25, h - 14.5, 6.2, 2.8, 0, 0, Math.PI * 2);
  ctx.fill();

  const traceBody = () => {
    ctx.beginPath();
    // Rear compact bumper
    ctx.moveTo(13, 47.5);
    ctx.quadraticCurveTo(10, 44, 11.5, 34);
    // Upright sporty hatchback tailgate sloping into roof
    ctx.quadraticCurveTo(15, 19, 25, 15.5);
    ctx.lineTo(63, 15);
    // Windshield A-pillar
    ctx.quadraticCurveTo(75, 16, 84, 28);
    // Short stubby modern hood
    ctx.quadraticCurveTo(96, 29.5, 99.5, 36.5);
    ctx.quadraticCurveTo(101, 42.5, 98, 47.5);
    ctx.lineTo(13, 47.5);
    ctx.closePath();
  };

  const bg = ctx.createLinearGradient(0, 14, 0, 49);
  bg.addColorStop(0, cfg.hi);
  bg.addColorStop(0.32, cfg.body);
  bg.addColorStop(0.76, cfg.body);
  bg.addColorStop(1, cfg.shade);
  ctx.fillStyle = bg;
  traceBody();
  ctx.fill();

  // Sunlit roof plane, shoulder highlight, lower rocker shade
  ctx.save();
  traceBody();
  ctx.clip();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
  ctx.beginPath();
  ctx.moveTo(23, 15);
  ctx.lineTo(65, 15);
  ctx.lineTo(68, 19.5);
  ctx.lineTo(20, 19.5);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
  ctx.fillRect(12, 31, 88, 2.6);

  ctx.fillStyle = 'rgba(15, 23, 42, 0.3)';
  ctx.fillRect(10, 43.5, 92, 5);
  if (cfg.sporty) {
    // Black sporty lower side skirt + subtle dark roof panel
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(20, 14.5, 46, 3.2);
    ctx.fillRect(10, 45, 90, 3.4);
  }
  ctx.restore();

  // Outer silhouette ink
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.6;
  traceBody();
  ctx.stroke();

  // Black rear roof spoiler on sporty coral-crimson hatchback
  if (cfg.sporty) {
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(14.5, 15.5);
    ctx.lineTo(27.5, 14.5);
    ctx.lineTo(26, 18.5);
    ctx.lineTo(13, 18.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Cabin greenhouse side glass (2 windows + C-pillar quarter glass)
  drawSideGlass(
    ctx,
    () => {
      ctx.beginPath();
      ctx.moveTo(24.5, 29.5);
      ctx.lineTo(30, 19);
      ctx.lineTo(62.5, 18.8);
      ctx.lineTo(79.5, 29.5);
      ctx.closePath();
    },
    24,
    18.5,
    56,
    11.5,
    cfg.sporty
  );

  // B-pillar and C-pillar vertical trim bars
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(52, 18.8);
  ctx.lineTo(50.5, 29.8);
  ctx.moveTo(35.5, 19);
  ctx.lineTo(33.5, 29.6);
  ctx.stroke();

  // Door seam & handles
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.42)';
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.moveTo(50.5, 30);
  ctx.lineTo(50.5, 44.5);
  ctx.moveTo(76, 30.5);
  ctx.lineTo(75.5, 44);
  ctx.stroke();
  ctx.fillStyle = cfg.sporty ? '#1e293b' : '#f8fafc';
  rrect(ctx, 56, 33.5, 5.2, 1.8, 0.8);
  ctx.fill();
  rrect(ctx, 37, 33.5, 4.8, 1.8, 0.8);
  ctx.fill();

  // Side mirror
  ctx.fillStyle = cfg.sporty ? '#1e293b' : cfg.hi;
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.1;
  rrect(ctx, 73, 27.2, 5.5, 3.6, 1.4);
  ctx.fill();
  ctx.stroke();

  // Front LED headlight & rear taillight
  ctx.fillStyle = '#fef9c3';
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.moveTo(91, 33.5);
  ctx.lineTo(98.5, 35.2);
  ctx.lineTo(97.5, 39.2);
  ctx.lineTo(89.5, 37.2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#dc2626';
  rrect(ctx, 11, 32, 4.5, 6.2, 1.4);
  ctx.fill();
  ctx.stroke();

  // Lower grille intake on nose
  ctx.fillStyle = '#1e293b';
  rrect(ctx, 94.5, 41.2, 4.8, 3.5, 1.0);
  ctx.fill();

  // Sculpted wheels
  const wheelStyle: WheelStyle = cfg.sporty ? 'sport' : 'alloy';
  drawSideWheel(ctx, 29, 48, 9.6, wheelStyle);
  drawSideWheel(ctx, 82, 48, 9.6, wheelStyle);
}

function drawHatchVertical(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  dir: FacingDir,
  cfg: HatchConfig
): void {
  const cx = w / 2;
  drawGroundShadow(ctx, cx, h - 13, 27, 9.5, 0.34);
  drawFrontBackTires(ctx, cx, h - 22, 18.5, 9.5, 13);

  const bx = 13;
  const bw = w - 26;
  const by = 18;
  const bh = 68;

  // Main hatchback body shell
  const bg = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
  bg.addColorStop(0, cfg.hi);
  bg.addColorStop(0.45, cfg.body);
  bg.addColorStop(1, cfg.shade);
  ctx.fillStyle = bg;
  rrect(ctx, bx, by, bw, bh, 12);
  ctx.fill();

  // Roof cap
  const roofY = dir === 'front' ? 20 : 22;
  const roofH = dir === 'front' ? 24 : 22;
  ctx.fillStyle = cfg.sporty ? '#1e293b' : cfg.hi;
  rrect(ctx, cx - 19, roofY, 38, roofH, 8);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
  rrect(ctx, cx - 15, roofY + 2, 14, roofH - 6, 4);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.2;
  rrect(ctx, cx - 19, roofY, 38, roofH, 8);
  ctx.stroke();

  if (cfg.sporty && dir === 'back') {
    // Black rear roof spoiler lip
    ctx.fillStyle = '#0f172a';
    rrect(ctx, cx - 21, 40, 42, 4.5, 2);
    ctx.fill();
  }

  // Outer silhouette outline
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.65;
  rrect(ctx, bx, by, bw, bh, 12);
  ctx.stroke();

  drawSideMirrors(ctx, cx, 44, bw / 2 - 1, 6.5, 4.4, cfg.sporty ? '#1e293b' : cfg.body);

  if (dir === 'front') {
    drawObliqueGlass(ctx, cx, 42, 60, 34, 42, { darkTint: cfg.sporty, wipers: true });
    // Compact hood crease
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    rrect(ctx, cx - 15, 62, 30, 5, 2.5);
    ctx.fill();
    // Grille
    ctx.fillStyle = '#1e293b';
    rrect(ctx, cx - 13, 72.5, 26, 6.8, 3);
    ctx.fill();
    ctx.strokeStyle = cfg.sporty ? '#ef4444' : '#cbd5e1';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(cx - 10, 75.8);
    ctx.lineTo(cx + 10, 75.8);
    ctx.stroke();
    drawHeadlightPair(ctx, cx, 67, 17, 10, 5.2, 'led');
    drawTurkishPlate(ctx, cx, 81.5, 16, 5.2, cfg.plate);
  } else {
    drawObliqueGlass(ctx, cx, 44, 60, 36, 40, {
      darkTint: cfg.sporty,
      rearWiper: true,
      defroster: true,
    });
    // Hatch tailgate seam
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.lineWidth = 1.1;
    rrect(ctx, cx - 17, 62, 34, 15, 3);
    ctx.stroke();
    drawTaillightPair(ctx, cx, 63.5, 18.5, 9.5, 6, 'blade');
    // Rear diffuser / bumper
    ctx.fillStyle = '#1e293b';
    rrect(ctx, cx - 21, 79, 42, 6.5, 2.5);
    ctx.fill();
    drawTurkishPlate(ctx, cx, 73.5, 16, 5.2, cfg.plate);
    drawExhaustTips(ctx, cx, 86, cfg.sporty ? 12 : 11, cfg.sporty ? 'dual' : 'single');
  }
}

// --- A3: Double-Cab 4x4 Pickup Truck (veh_pickup) 134x74 ---

function drawPickupSide(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  drawGroundShadow(ctx, w * 0.5, h - 10, w * 0.44, 7.6, 0.36);

  // Far-side tires
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.ellipse(32, h - 16, 7.5, 3.2, 0, 0, Math.PI * 2);
  ctx.ellipse(w - 28, h - 16, 7.5, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wooden cargo crates stacked inside open rear pickup bed (drawn before bed outer wall)
  const drawCrate = (x: number, y: number, cw: number, ch: number) => {
    const cg = ctx.createLinearGradient(x, y, x, y + ch);
    cg.addColorStop(0, '#e3b376');
    cg.addColorStop(1, '#a9713b');
    ctx.fillStyle = cg;
    rrect(ctx, x, y, cw, ch, 1.5);
    ctx.fill();
    ctx.strokeStyle = '#6b4220';
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.moveTo(x + 2, y + ch * 0.5);
    ctx.lineTo(x + cw - 2, y + ch * 0.5);
    ctx.moveTo(x + 3, y + 2);
    ctx.lineTo(x + cw - 3, y + ch - 2);
    ctx.stroke();
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.25;
    rrect(ctx, x, y, cw, ch, 1.5);
    ctx.stroke();
  };
  drawCrate(18, 22, 18, 16);
  drawCrate(35, 24.5, 16, 13.5);

  // Black tubular steel roll-bar behind cab + twin roof spotlights
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(52, 34);
  ctx.lineTo(52, 16);
  ctx.lineTo(44, 16);
  ctx.lineTo(35, 34);
  ctx.stroke();
  ctx.fillStyle = '#fef08a';
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.arc(54.5, 14.5, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Main sculpted 4x4 double-cab body (olive/bronze #65a30d / #4d7c0f)
  const traceBody = () => {
    ctx.beginPath();
    // Rear tailgate & bed rail
    ctx.moveTo(12, 51);
    ctx.lineTo(11, 35);
    ctx.lineTo(54, 34.5);
    // Double-cab rear wall rising to roof
    ctx.lineTo(56, 17);
    ctx.quadraticCurveTo(57.5, 14.5, 62, 14.5);
    ctx.lineTo(86, 14.5);
    // Windshield A-pillar
    ctx.lineTo(95, 31.5);
    // Long rugged squared hood
    ctx.lineTo(118, 32.5);
    ctx.quadraticCurveTo(123, 34, 123.5, 42);
    ctx.lineTo(122, 51.5);
    ctx.lineTo(12, 51.5);
    ctx.closePath();
  };

  const bg = ctx.createLinearGradient(0, 14, 0, 53);
  bg.addColorStop(0, '#84cc16');
  bg.addColorStop(0.28, '#65a30d');
  bg.addColorStop(0.72, '#4d7c0f');
  bg.addColorStop(1, '#365314');
  ctx.fillStyle = bg;
  traceBody();
  ctx.fill();

  ctx.save();
  traceBody();
  ctx.clip();
  // Sunlit roof & hood top sheen
  ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
  ctx.fillRect(56, 14.5, 32, 4);
  ctx.fillRect(11, 34.5, 112, 3);
  // Shaded lower bronze/slate skid rocker
  ctx.fillStyle = 'rgba(20, 28, 18, 0.38)';
  ctx.fillRect(10, 46.5, 115, 6);
  ctx.restore();

  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.65;
  traceBody();
  ctx.stroke();

  // Matte black bed liner lip & side step bar
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(11.5, 33.5, 43, 2.8);
  rrect(ctx, 48, 51, 46, 3.4, 1.5);
  ctx.fill();

  // Double-cab side windows
  drawSideGlass(
    ctx,
    () => {
      ctx.beginPath();
      ctx.moveTo(59, 31);
      ctx.lineTo(60, 18.5);
      ctx.lineTo(84.5, 18.5);
      ctx.lineTo(92, 31);
      ctx.closePath();
    },
    59,
    18.5,
    33,
    12.5
  );
  // B-pillar
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(73.5, 18.5);
  ctx.lineTo(73.5, 31.2);
  ctx.stroke();

  // Door handles & seam
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.moveTo(73.5, 31.5);
  ctx.lineTo(73.5, 48);
  ctx.moveTo(57.5, 33);
  ctx.lineTo(57.5, 48);
  ctx.stroke();
  ctx.fillStyle = '#1e293b';
  rrect(ctx, 62, 36, 4.5, 1.8, 0.7);
  ctx.fill();
  rrect(ctx, 78, 36, 4.5, 1.8, 0.7);
  ctx.fill();

  // Rugged dark fender flares over wheels
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(34, 52.5, 13, Math.PI * 1.05, Math.PI * 1.95);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(105, 52.5, 13, Math.PI * 1.05, Math.PI * 1.95);
  ctx.stroke();

  // Front steel bullbar bumper, headlight & taillight
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.1;
  rrect(ctx, 120, 44.5, 6, 7, 1.5);
  ctx.fill();
  ctx.stroke();
  rrect(ctx, 9, 45.5, 4.5, 6, 1.2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fef9c3';
  rrect(ctx, 117.5, 36.5, 5.2, 5.2, 1.2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#dc2626';
  rrect(ctx, 11, 36.5, 3.8, 7, 1.2);
  ctx.fill();
  ctx.stroke();

  // Chunky off-road 4x4 wheels
  drawSideWheel(ctx, 34, 53, 11.4, 'offroad');
  drawSideWheel(ctx, 105, 53, 11.4, 'offroad');
}

function drawPickupVertical(ctx: CanvasRenderingContext2D, w: number, h: number, dir: FacingDir): void {
  const cx = w / 2;
  drawGroundShadow(ctx, cx, h - 12, 29, 10, 0.36);
  drawFrontBackTires(ctx, cx, h - 23, 20, 11, 15);

  const bx = 11;
  const bw = w - 22;

  if (dir === 'front') {
    // Tall 4x4 body
    const bg = ctx.createLinearGradient(bx, 16, bx + bw, 88);
    bg.addColorStop(0, '#84cc16');
    bg.addColorStop(0.45, '#65a30d');
    bg.addColorStop(1, '#365314');
    ctx.fillStyle = bg;
    rrect(ctx, bx, 18, bw, 68, 9);
    ctx.fill();

    // Cab roof & black roll-bar spotlight rail
    ctx.fillStyle = '#7cb518';
    rrect(ctx, cx - 20, 18, 40, 20, 6);
    ctx.fill();
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // Roll-bar & twin amber roof lights behind roof edge
    ctx.fillStyle = '#1e293b';
    rrect(ctx, cx - 18, 13.5, 36, 4.5, 2);
    ctx.fill();
    for (const sx of [-10, 10]) {
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(cx + sx, 15.5, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = INK_SLATE;
      ctx.lineWidth = 0.9;
      ctx.stroke();
    }

    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.65;
    rrect(ctx, bx, 18, bw, 68, 9);
    ctx.stroke();

    drawSideMirrors(ctx, cx, 40, bw / 2 - 1, 7, 5, '#1e293b');
    drawObliqueGlass(ctx, cx, 36, 54, 38, 44, { wipers: true });

    // Rugged matte-black grille + chrome slats
    ctx.fillStyle = '#1e293b';
    rrect(ctx, cx - 16, 63, 32, 11, 2.5);
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.2;
    for (let gy = 66; gy <= 71; gy += 2.5) {
      ctx.beginPath();
      ctx.moveTo(cx - 13, gy);
      ctx.lineTo(cx + 13, gy);
      ctx.stroke();
    }
    drawHeadlightPair(ctx, cx, 63.5, 20, 8.5, 6.5, 'rect');

    // Steel off-road bumper & skid plate
    ctx.fillStyle = '#334155';
    rrect(ctx, bx - 1, 76, bw + 2, 10, 3);
    ctx.fill();
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1.3;
    ctx.stroke();
    drawTurkishPlate(ctx, cx, 81, 16, 5.2, '07');
  } else {
    // Rear view showing cab back, roll-bar, wooden crates in bed, and tailgate
    const bg = ctx.createLinearGradient(bx, 18, bx + bw, 88);
    bg.addColorStop(0, '#84cc16');
    bg.addColorStop(0.5, '#65a30d');
    bg.addColorStop(1, '#365314');
    ctx.fillStyle = bg;
    rrect(ctx, bx, 18, bw, 68, 8);
    ctx.fill();

    // Cab roof + rear cab window
    ctx.fillStyle = '#7cb518';
    rrect(ctx, cx - 20, 18, 40, 15, 5);
    ctx.fill();
    drawObliqueGlass(ctx, cx, 32, 43, 36, 38, { darkTint: true });

    // Black roll-bar hoop over bed
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.moveTo(cx - 21, 52);
    ctx.lineTo(cx - 18, 22);
    ctx.lineTo(cx + 18, 22);
    ctx.lineTo(cx + 21, 52);
    ctx.stroke();

    // Open pickup bed interior with wooden crates
    ctx.fillStyle = '#1f2937';
    rrect(ctx, bx + 4, 43, bw - 8, 17, 2);
    ctx.fill();
    const crateG = ctx.createLinearGradient(0, 44, 0, 59);
    crateG.addColorStop(0, '#e3b376');
    crateG.addColorStop(1, '#a9713b');
    ctx.fillStyle = crateG;
    rrect(ctx, bx + 7, 45, 20, 14, 1.5);
    ctx.fill();
    rrect(ctx, bx + 29, 46.5, 18, 12.5, 1.5);
    ctx.fill();
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.1;
    rrect(ctx, bx + 7, 45, 20, 14, 1.5);
    ctx.stroke();
    rrect(ctx, bx + 29, 46.5, 18, 12.5, 1.5);
    ctx.stroke();

    // Olive tailgate panel
    const tg = ctx.createLinearGradient(0, 58, 0, 78);
    tg.addColorStop(0, '#65a30d');
    tg.addColorStop(1, '#3f6212');
    ctx.fillStyle = tg;
    rrect(ctx, bx + 1, 58, bw - 2, 20, 3);
    ctx.fill();
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Tailgate handle
    ctx.fillStyle = '#1e293b';
    rrect(ctx, cx - 5, 61.5, 10, 2.5, 1);
    ctx.fill();

    drawTaillightPair(ctx, cx, 61, 21.5, 6.2, 13, 'vertical');

    // Steel rear step bumper
    ctx.fillStyle = '#334155';
    rrect(ctx, bx - 1, 78, bw + 2, 8.5, 2.5);
    ctx.fill();
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1.3;
    ctx.stroke();
    drawTurkishPlate(ctx, cx, 71, 16, 5.2, '07');
    drawExhaustTips(ctx, cx, 87, 15, 'single');

    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.65;
    rrect(ctx, bx, 18, bw, 68, 8);
    ctx.stroke();
  }
}

// --- A4: Nostalgic Turkish Boxy Sedan (veh_retro_sedan) 118x66 ---

function drawRetroSedanSide(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  drawGroundShadow(ctx, w * 0.5, h - 9.5, w * 0.44, 6.8, 0.34);

  // Retro chrome roof rack + vintage leather suitcase
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(39, 15.5);
  ctx.lineTo(39, 11.5);
  ctx.lineTo(74, 11.5);
  ctx.lineTo(74, 15.5);
  ctx.stroke();
  const bagG = ctx.createLinearGradient(0, 7.5, 0, 14.5);
  bagG.addColorStop(0, '#c07a43');
  bagG.addColorStop(1, '#7c441c');
  ctx.fillStyle = bagG;
  rrect(ctx, 45, 7.5, 22, 6.8, 1.8);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.1;
  ctx.stroke();
  // Leather luggage straps
  ctx.fillStyle = '#fde68a';
  ctx.fillRect(50, 7.8, 2.2, 6.2);
  ctx.fillRect(60, 7.8, 2.2, 6.2);

  // Boxy classic 3-box silhouette (warm ivory-cream #f5f0e1)
  const traceBody = () => {
    ctx.beginPath();
    ctx.moveTo(12, 47.5);
    ctx.lineTo(11, 32.5);
    ctx.lineTo(13, 30.5);
    // Flat boxy trunk deck
    ctx.lineTo(31, 30.5);
    // Crisp angled C-pillar
    ctx.lineTo(37, 16);
    ctx.lineTo(76, 16);
    // Crisp A-pillar
    ctx.lineTo(83, 30.5);
    // Flat boxy hood
    ctx.lineTo(104, 31.5);
    ctx.lineTo(106.5, 34);
    ctx.lineTo(106.5, 47.5);
    ctx.closePath();
  };

  const bg = ctx.createLinearGradient(0, 15, 0, 49);
  bg.addColorStop(0, '#fffdf7');
  bg.addColorStop(0.35, '#f5f0e1');
  bg.addColorStop(0.78, '#e7dec8');
  bg.addColorStop(1, '#cbbda0');
  ctx.fillStyle = bg;
  traceBody();
  ctx.fill();

  ctx.save();
  traceBody();
  ctx.clip();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.fillRect(36, 16, 42, 3.2);
  ctx.fillRect(12, 31, 94, 2.4);
  ctx.fillStyle = 'rgba(68, 56, 40, 0.2)';
  ctx.fillRect(10, 43.5, 98, 5);
  ctx.restore();

  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.6;
  traceBody();
  ctx.stroke();

  // Boxy cabin glass with chrome trim & thin pillars
  drawSideGlass(
    ctx,
    () => {
      ctx.beginPath();
      ctx.moveTo(35, 29.8);
      ctx.lineTo(39.5, 18.8);
      ctx.lineTo(74.5, 18.8);
      ctx.lineTo(80.5, 29.8);
      ctx.closePath();
    },
    35,
    18.5,
    46,
    11.5
  );
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(57.5, 18.8);
  ctx.lineTo(57.5, 30);
  ctx.stroke();

  // Iconic chrome side beltline trim strip
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(12, 36.5);
  ctx.lineTo(105.5, 36.5);
  ctx.stroke();
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(12, 37.6);
  ctx.lineTo(105.5, 37.6);
  ctx.stroke();

  // Door seams & chrome push-button handles
  ctx.strokeStyle = 'rgba(43, 36, 29, 0.35)';
  ctx.lineWidth = 0.95;
  ctx.beginPath();
  ctx.moveTo(57.5, 30.5);
  ctx.lineTo(57.5, 45);
  ctx.moveTo(39, 31);
  ctx.lineTo(39, 44.5);
  ctx.moveTo(78, 31);
  ctx.lineTo(78, 44.5);
  ctx.stroke();
  ctx.fillStyle = '#e2e8f0';
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 0.8;
  rrect(ctx, 44, 33, 4.4, 1.8, 0.6);
  ctx.fill();
  ctx.stroke();
  rrect(ctx, 62, 33, 4.4, 1.8, 0.6);
  ctx.fill();
  ctx.stroke();

  // Rectangular headlight + amber turn corner + rear square taillight
  ctx.fillStyle = '#fef9c3';
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.0;
  rrect(ctx, 102.5, 34, 4.2, 5.8, 0.8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(99.5, 35.5, 2.6, 3.2);

  ctx.fillStyle = '#dc2626';
  rrect(ctx, 11, 33.5, 3.8, 6.2, 0.8);
  ctx.fill();
  ctx.stroke();

  // Gleaming chrome bumpers front & rear with black rubber over-riders
  ctx.fillStyle = '#e2e8f0';
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.1;
  rrect(ctx, 103, 43.2, 6.5, 4.5, 1.2);
  ctx.fill();
  ctx.stroke();
  rrect(ctx, 8.5, 43.2, 6.5, 4.5, 1.2);
  ctx.fill();
  ctx.stroke();

  // Classic whitewall chrome-hubcap wheels
  drawSideWheel(ctx, 29, 48, 9.4, 'classic');
  drawSideWheel(ctx, 88, 48, 9.4, 'classic');
}

function drawRetroSedanVertical(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  dir: FacingDir
): void {
  const cx = w / 2;
  drawGroundShadow(ctx, cx, h - 13, 27, 9.2, 0.34);
  drawFrontBackTires(ctx, cx, h - 22, 18.5, 9, 13, { whitewall: true });

  const bx = 13;
  const bw = w - 26;
  const bg = ctx.createLinearGradient(bx, 18, bx + bw, 86);
  bg.addColorStop(0, '#fffdf7');
  bg.addColorStop(0.5, '#f5f0e1');
  bg.addColorStop(1, '#d6c8ac');
  ctx.fillStyle = bg;
  rrect(ctx, bx, 20, bw, 65, 6);
  ctx.fill();

  // Boxy ivory roof + chrome roof rack + suitcase
  ctx.fillStyle = '#faf6ea';
  rrect(ctx, cx - 19, 20, 38, 22, 4);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.25;
  ctx.stroke();

  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.4;
  rrect(ctx, cx - 15, 22, 30, 15, 2);
  ctx.stroke();
  ctx.fillStyle = '#b46b37';
  rrect(ctx, cx - 11, 24, 22, 11, 2);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.0;
  ctx.stroke();
  ctx.fillStyle = '#fde68a';
  ctx.fillRect(cx - 6, 24.3, 2.2, 10.4);
  ctx.fillRect(cx + 4, 24.3, 2.2, 10.4);

  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.6;
  rrect(ctx, bx, 20, bw, 65, 6);
  ctx.stroke();

  drawSideMirrors(ctx, cx, 44, bw / 2 - 1, 6, 3.8, '#e2e8f0');

  if (dir === 'front') {
    drawObliqueGlass(ctx, cx, 42, 58, 36, 42, { chromeFrame: true, wipers: true });
    // Iconic horizontal chrome grille + rectangular headlights
    ctx.fillStyle = '#1e293b';
    rrect(ctx, cx - 14, 66.5, 28, 9, 1.5);
    ctx.fill();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.1;
    for (let gy = 69; gy <= 73.5; gy += 2.2) {
      ctx.beginPath();
      ctx.moveTo(cx - 12.5, gy);
      ctx.lineTo(cx + 12.5, gy);
      ctx.stroke();
    }
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.4;
    rrect(ctx, cx - 14, 66.5, 28, 9, 1.5);
    ctx.stroke();

    drawHeadlightPair(ctx, cx, 67, 19, 8.2, 7.2, 'rect');

    // Chrome front bumper with rubber over-riders
    ctx.fillStyle = '#e2e8f0';
    rrect(ctx, bx - 1.5, 78, bw + 3, 6.2, 2);
    ctx.fill();
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1.15;
    ctx.stroke();
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(cx - 13, 77.5, 3, 7);
    ctx.fillRect(cx + 10, 77.5, 3, 7);
    drawTurkishPlate(ctx, cx, 81, 16, 5.2, '06');
  } else {
    drawObliqueGlass(ctx, cx, 42, 57, 36, 40, { chromeFrame: true, defroster: true });
    // Boxy trunk deck & rectangular taillights
    ctx.strokeStyle = 'rgba(43, 36, 29, 0.35)';
    ctx.lineWidth = 1.0;
    ctx.strokeRect(cx - 15, 62, 30, 14);
    drawTaillightPair(ctx, cx, 66.5, 19, 9.5, 6.4, 'standard');

    // Chrome rear bumper
    ctx.fillStyle = '#e2e8f0';
    rrect(ctx, bx - 1.5, 78, bw + 3, 6.2, 2);
    ctx.fill();
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1.15;
    ctx.stroke();
    drawTurkishPlate(ctx, cx, 71.5, 16, 5.2, '06');
    drawExhaustTips(ctx, cx, 86, 13, 'single');
  }
}

// --- A5: Factory / School Service Shuttle Minibus (veh_shuttle) 146x76 ---

function drawShuttleSide(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  drawGroundShadow(ctx, w * 0.5, h - 10, w * 0.45, 7.6, 0.36);

  // Far-side wheel peeks
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.ellipse(34, h - 16, 7, 3, 0, 0, Math.PI * 2);
  ctx.ellipse(w - 30, h - 16, 7, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Roof "SERVIS" illuminated signboard
  ctx.fillStyle = '#fbbf24';
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.3;
  rrect(ctx, 56, 7.5, 38, 9, 2.2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#1e293b';
  ctx.font = '900 6.5px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SERVIS', 75, 12.4);

  // High-roof minibus silhouette (clean pearl white + warm amber-yellow service stripe)
  const traceBody = () => {
    ctx.beginPath();
    ctx.moveTo(12, 54);
    ctx.lineTo(11, 21);
    ctx.quadraticCurveTo(11.5, 15.5, 17, 15.5);
    ctx.lineTo(106, 15.5);
    // Sloped forward minibus windshield
    ctx.quadraticCurveTo(116, 16, 122, 31);
    // Short rounded van nose
    ctx.quadraticCurveTo(132, 33, 134, 41);
    ctx.lineTo(134, 54);
    ctx.closePath();
  };

  const bg = ctx.createLinearGradient(0, 15, 0, 56);
  bg.addColorStop(0, '#ffffff');
  bg.addColorStop(0.5, '#f8fafc');
  bg.addColorStop(0.85, '#e2e8f0');
  bg.addColorStop(1, '#cbd5e1');
  ctx.fillStyle = bg;
  traceBody();
  ctx.fill();

  ctx.save();
  traceBody();
  ctx.clip();
  // Warm amber-yellow horizontal service livery stripe + thin navy pinstripe
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(10, 38.5, 126, 7.5);
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(10, 37, 126, 1.6);
  ctx.fillRect(10, 46, 126, 1.6);
  // Roof highlight & shaded lower skirt
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.fillRect(14, 15.5, 96, 3.8);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
  ctx.fillRect(10, 50, 126, 5);
  ctx.restore();

  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.65;
  traceBody();
  ctx.stroke();

  // Panoramic passenger side windows + cab window
  drawSideGlass(
    ctx,
    () => {
      ctx.beginPath();
      rrect(ctx, 18, 21, 78, 13.5, 2.5);
    },
    18,
    21,
    78,
    13.5
  );
  // Window pillar dividers
  ctx.fillStyle = '#1e293b';
  for (const px of [37, 57, 77]) {
    ctx.fillRect(px, 20.5, 2.6, 14.5);
  }
  // Cab front door window
  drawSideGlass(
    ctx,
    () => {
      ctx.beginPath();
      ctx.moveTo(100, 34.5);
      ctx.lineTo(100, 20.5);
      ctx.lineTo(114, 20.5);
      ctx.lineTo(120, 34.5);
      ctx.closePath();
    },
    100,
    20.5,
    20,
    14
  );

  // Sliding passenger door rail & seam
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(59, 36.2);
  ctx.lineTo(97, 36.2);
  ctx.moveTo(97.5, 21);
  ctx.lineTo(97.5, 52.5);
  ctx.moveTo(76, 35.5);
  ctx.lineTo(76, 52.5);
  ctx.stroke();

  // Black bumpers, headlight, taillight, side mirror
  ctx.fillStyle = '#334155';
  rrect(ctx, 131, 47.5, 5.5, 6.5, 1.5);
  ctx.fill();
  rrect(ctx, 9, 48, 4.5, 6, 1.2);
  ctx.fill();

  ctx.fillStyle = '#fef9c3';
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.0;
  rrect(ctx, 128, 39.5, 5.5, 5.2, 1.2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#dc2626';
  rrect(ctx, 11, 38, 3.8, 8, 1.0);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#1e293b';
  rrect(ctx, 116, 30, 5.5, 4.2, 1.2);
  ctx.fill();

  drawSideWheel(ctx, 35, 55, 10.6, 'steel');
  drawSideWheel(ctx, 113, 55, 10.6, 'steel');
}

function drawShuttleVertical(ctx: CanvasRenderingContext2D, w: number, h: number, dir: FacingDir): void {
  const cx = w / 2;
  drawGroundShadow(ctx, cx, h - 11.5, 29, 9.5, 0.35);
  drawFrontBackTires(ctx, cx, h - 22, 19.5, 10, 14);

  const bx = 11;
  const bw = w - 22;
  const bg = ctx.createLinearGradient(bx, 12, bx + bw, 88);
  bg.addColorStop(0, '#ffffff');
  bg.addColorStop(0.55, '#f1f5f9');
  bg.addColorStop(1, '#cbd5e1');
  ctx.fillStyle = bg;
  rrect(ctx, bx, 14, bw, 73, 9);
  ctx.fill();

  // Roof "SERVIS" sign box
  ctx.fillStyle = '#fbbf24';
  rrect(ctx, cx - 16, 15.5, 32, 9.5, 2.5);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.15;
  ctx.stroke();
  ctx.fillStyle = '#1e293b';
  ctx.font = '900 6.2px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SERVIS', cx, 20.6);

  // Amber & navy beltline stripe across body
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(bx + 1, 56, bw - 2, 7.5);
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(bx + 1, 54.5, bw - 2, 1.6);
  ctx.fillRect(bx + 1, 63.5, bw - 2, 1.6);

  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.65;
  rrect(ctx, bx, 14, bw, 73, 9);
  ctx.stroke();

  drawSideMirrors(ctx, cx, 42, bw / 2 - 1, 6.5, 7, '#1e293b');

  if (dir === 'front') {
    drawObliqueGlass(ctx, cx, 30, 52, 42, 46, { wipers: true });
    // Front grille + headlights
    ctx.fillStyle = '#1e293b';
    rrect(ctx, cx - 13, 66.5, 26, 8, 2);
    ctx.fill();
    drawHeadlightPair(ctx, cx, 66, 19.5, 8.5, 6.2, 'halogen');
    // Matte dark bumper
    ctx.fillStyle = '#334155';
    rrect(ctx, bx + 1, 77.5, bw - 2, 9, 3);
    ctx.fill();
    drawTurkishPlate(ctx, cx, 82, 16, 5.2, '16');
  } else {
    // Split rear minibus doors & windows
    drawObliqueGlass(ctx, cx - 11, 31, 50, 19, 20, { defroster: true });
    drawObliqueGlass(ctx, cx + 11, 31, 50, 19, 20, { defroster: true });
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(cx, 30);
    ctx.lineTo(cx, 78);
    ctx.stroke();

    // Red/white rear school/service caution sticker band
    drawHazardStripes(ctx, cx - 15, 66, 30, 4.5, 4, '#ef4444', '#f8fafc');
    drawTaillightPair(ctx, cx, 61, 21.5, 6, 13, 'vertical');

    ctx.fillStyle = '#334155';
    rrect(ctx, bx + 1, 78, bw - 2, 8.5, 3);
    ctx.fill();
    drawTurkishPlate(ctx, cx, 74, 16, 5.2, '16');
    drawExhaustTips(ctx, cx, 87.5, 14, 'single');
  }
}

// --- A6: Armored Bank Security Van (veh_armored) 136x74 ---

function drawGoldShield(ctx: CanvasRenderingContext2D, cx: number, cy: number, s = 1): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  const g = ctx.createLinearGradient(-5, -6, 5, 7);
  g.addColorStop(0, '#fef08a');
  g.addColorStop(0.5, '#eab308');
  g.addColorStop(1, '#a16207');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, -6.5);
  ctx.lineTo(5.5, -4);
  ctx.lineTo(5, 1.5);
  ctx.quadraticCurveTo(4.2, 5.5, 0, 7.2);
  ctx.quadraticCurveTo(-4.2, 5.5, -5, 1.5);
  ctx.lineTo(-5.5, -4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#422006';
  ctx.lineWidth = 1.05;
  ctx.stroke();
  // Inner vertical emblem bar
  ctx.fillStyle = '#fef9c3';
  ctx.fillRect(-1, -3.8, 2, 7.5);
  ctx.restore();
}

function drawArmoredSide(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  drawGroundShadow(ctx, w * 0.5, h - 10, w * 0.44, 7.5, 0.38);

  // Roof blue security beacon
  drawRoofBeacon(ctx, 94, 12.5, 8, 5.5, 'blue');

  // Heavy anthracite steel angular silhouette (#334155 / #1e293b)
  const traceBody = () => {
    ctx.beginPath();
    ctx.moveTo(12, 52.5);
    ctx.lineTo(12, 18.5);
    ctx.lineTo(16, 15.5);
    ctx.lineTo(100, 15.5);
    // Steep armored windshield slope
    ctx.lineTo(109, 29.5);
    // Heavy squared nose hood
    ctx.lineTo(123, 31);
    ctx.lineTo(125.5, 35.5);
    ctx.lineTo(125.5, 52.5);
    ctx.closePath();
  };

  const bg = ctx.createLinearGradient(0, 15, 0, 54);
  bg.addColorStop(0, '#64748b');
  bg.addColorStop(0.26, '#334155');
  bg.addColorStop(0.75, '#1e293b');
  bg.addColorStop(1, '#0f172a');
  ctx.fillStyle = bg;
  traceBody();
  ctx.fill();

  ctx.save();
  traceBody();
  ctx.clip();
  // Top metallic chamfer highlight
  ctx.fillStyle = 'rgba(226, 232, 240, 0.24)';
  ctx.fillRect(14, 15.5, 88, 3.6);
  // Subtle gold security accent stripe
  ctx.fillStyle = '#eab308';
  ctx.fillRect(12, 39.5, 114, 2.4);
  // Lower armored plate skirt
  ctx.fillStyle = 'rgba(2, 6, 23, 0.36)';
  ctx.fillRect(12, 47.5, 114, 6);
  ctx.restore();

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.75;
  traceBody();
  ctx.stroke();

  // Steel armor panel seams & rivets along vault side
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.moveTo(46, 16.5);
  ctx.lineTo(46, 51.5);
  ctx.moveTo(78, 16.5);
  ctx.lineTo(78, 51.5);
  ctx.stroke();

  ctx.fillStyle = '#94a3b8';
  for (const rx of [18, 30, 42, 52, 64, 74]) {
    ctx.beginPath();
    ctx.arc(rx, 20.5, 0.9, 0, Math.PI * 2);
    ctx.arc(rx, 45.5, 0.9, 0, Math.PI * 2);
    ctx.fill();
  }

  // Small narrow armored viewport slits with steel bolt frames
  const drawSlit = (sx: number, sy: number, sw: number, sh: number) => {
    ctx.fillStyle = '#475569';
    rrect(ctx, sx - 1.5, sy - 1.5, sw + 3, sh + 3, 1.5);
    ctx.fill();
    drawSideGlass(
      ctx,
      () => {
        ctx.beginPath();
        rrect(ctx, sx, sy, sw, sh, 1);
      },
      sx,
      sy,
      sw,
      sh,
      true
    );
  };
  drawSlit(24, 24.5, 15, 5.2);
  drawSlit(55, 24.5, 15, 5.2);
  // Armored cab window slit
  drawSideGlass(
    ctx,
    () => {
      ctx.beginPath();
      ctx.moveTo(83, 30.5);
      ctx.lineTo(83, 21);
      ctx.lineTo(100, 21);
      ctx.lineTo(105, 30.5);
      ctx.closePath();
    },
    83,
    21,
    22,
    9.5,
    true
  );

  // Gold security shield emblem on mid vault door
  drawGoldShield(ctx, 62, 36.5, 0.95);

  // Heavy reinforced steel ram bumpers, headlight & taillight
  ctx.fillStyle = '#475569';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.2;
  rrect(ctx, 123, 44.5, 6.5, 7.5, 1.2);
  ctx.fill();
  ctx.stroke();
  rrect(ctx, 9, 45.5, 4.8, 6.8, 1.2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#e0f2fe';
  rrect(ctx, 121, 35.5, 4.5, 4.8, 1);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#dc2626';
  rrect(ctx, 12, 35, 3.4, 7.2, 1);
  ctx.fill();
  ctx.stroke();

  // Heavy steel security wheels
  drawSideWheel(ctx, 35, 53.5, 10.6, 'steel');
  drawSideWheel(ctx, 105, 53.5, 10.6, 'steel');
}

function drawArmoredVertical(ctx: CanvasRenderingContext2D, w: number, h: number, dir: FacingDir): void {
  const cx = w / 2;
  drawGroundShadow(ctx, cx, h - 12, 29, 9.8, 0.38);
  drawFrontBackTires(ctx, cx, h - 22, 19.5, 10.5, 14);

  const bx = 11;
  const bw = w - 22;
  const bg = ctx.createLinearGradient(bx, 15, bx + bw, 87);
  bg.addColorStop(0, '#64748b');
  bg.addColorStop(0.42, '#334155');
  bg.addColorStop(1, '#0f172a');
  ctx.fillStyle = bg;
  rrect(ctx, bx, 16, bw, 70, 6);
  ctx.fill();

  // Roof steel hatch & blue security beacon
  ctx.fillStyle = '#475569';
  rrect(ctx, cx - 18, 18, 36, 15, 3);
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.1;
  ctx.stroke();
  drawRoofBeacon(ctx, cx, 15.5, 10, 6, 'blue');

  // Gold security stripe
  ctx.fillStyle = '#eab308';
  ctx.fillRect(bx + 1, 58, bw - 2, 2.8);

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.75;
  rrect(ctx, bx, 16, bw, 70, 6);
  ctx.stroke();

  drawSideMirrors(ctx, cx, 41, bw / 2 - 1, 6, 6.5, '#1e293b', '#0f172a');

  if (dir === 'front') {
    // Split armored windshield slits with heavy center mullion
    drawObliqueGlass(ctx, cx - 10.5, 35, 49, 17, 19, { darkTint: true });
    drawObliqueGlass(ctx, cx + 10.5, 35, 49, 17, 19, { darkTint: true });
    // Armored radiator grille with vertical steel bars
    ctx.fillStyle = '#0f172a';
    rrect(ctx, cx - 15, 63, 30, 10.5, 1.5);
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.3;
    for (let gx = cx - 11; gx <= cx + 11; gx += 4.4) {
      ctx.beginPath();
      ctx.moveTo(gx, 64);
      ctx.lineTo(gx, 72.5);
      ctx.stroke();
    }
    drawGoldShield(ctx, cx, 68, 0.72);
    drawHeadlightPair(ctx, cx, 64.5, 20, 7.5, 5.8, 'led');

    // Reinforced ram bumper
    ctx.fillStyle = '#475569';
    rrect(ctx, bx - 1.5, 77, bw + 3, 9.5, 2);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.35;
    ctx.stroke();
    drawTurkishPlate(ctx, cx, 81.8, 16, 5.2, '34');
  } else {
    // Vault rear double doors with heavy lock bar, small gun-port slit, gold shield
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx, 32);
    ctx.lineTo(cx, 78);
    ctx.stroke();
    // Small armored rear slit windows
    drawObliqueGlass(ctx, cx - 11, 36, 44, 13, 13, { darkTint: true });
    drawObliqueGlass(ctx, cx + 11, 36, 44, 13, 13, { darkTint: true });
    // Steel lock bar & shield
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(cx - 2.5, 48, 5, 14);
    drawGoldShield(ctx, cx, 55, 0.9);
    // Rivets
    ctx.fillStyle = '#94a3b8';
    for (const ry of [35, 50, 68]) {
      ctx.beginPath();
      ctx.arc(bx + 4.5, ry, 0.9, 0, Math.PI * 2);
      ctx.arc(bx + bw - 4.5, ry, 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
    drawTaillightPair(ctx, cx, 63, 21.5, 5.5, 11.5, 'vertical');

    ctx.fillStyle = '#475569';
    rrect(ctx, bx - 1, 78, bw + 2, 8.5, 2);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    drawTurkishPlate(ctx, cx, 71.5, 16, 5.2, '34');
  }
}

// --- A7: Cold-Chain Refrigerated Box Delivery Truck (veh_reefer) 142x76 ---

function drawReeferSide(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  drawGroundShadow(ctx, w * 0.5, h - 10, w * 0.45, 7.6, 0.35);

  // Far-side wheels
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.ellipse(34, h - 16, 7.2, 3, 0, 0, Math.PI * 2);
  ctx.ellipse(w - 28, h - 16, 7.2, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Dark steel chassis rail connecting box and cab
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(14, 49, 114, 6.5);

  // Insulated white refrigerated cargo box (rear/left)
  const boxG = ctx.createLinearGradient(0, 12, 0, 51);
  boxG.addColorStop(0, '#ffffff');
  boxG.addColorStop(0.55, '#f8fafc');
  boxG.addColorStop(1, '#dbeafe');
  ctx.fillStyle = boxG;
  rrect(ctx, 11, 13, 82, 38, 3.2);
  ctx.fill();

  // Crisp ice-blue cold-chain wave stripe & frost diamond motif inside box
  ctx.save();
  rrect(ctx, 11, 13, 82, 38, 3.2);
  ctx.clip();
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.moveTo(11, 37);
  ctx.bezierCurveTo(32, 30, 54, 44, 93, 33);
  ctx.lineTo(93, 41);
  ctx.bezierCurveTo(54, 50, 32, 37, 11, 44);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#0284c7';
  ctx.beginPath();
  ctx.moveTo(11, 43);
  ctx.bezierCurveTo(34, 37, 56, 48, 93, 40);
  ctx.lineTo(93, 44);
  ctx.bezierCurveTo(56, 52, 34, 41, 11, 47);
  ctx.closePath();
  ctx.fill();
  // Top sunlit edge
  ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.fillRect(11, 13, 82, 3.5);
  ctx.restore();

  // Crisp geometric ice-crystal / frost star emblem (pure vector, zero emoji)
  ctx.save();
  ctx.translate(48, 25.5);
  ctx.strokeStyle = '#0284c7';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 3);
    ctx.beginPath();
    ctx.moveTo(0, -6.5);
    ctx.lineTo(0, 6.5);
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = '#bae6fd';
  ctx.beginPath();
  ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Insulated box frame & aluminum corner trim
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.65;
  rrect(ctx, 11, 13, 82, 38, 3.2);
  ctx.stroke();

  // Roof chiller / compressor unit mounted at top front of box overhanging cab
  const chillG = ctx.createLinearGradient(0, 14, 0, 24);
  chillG.addColorStop(0, '#f1f5f9');
  chillG.addColorStop(1, '#94a3b8');
  ctx.fillStyle = chillG;
  rrect(ctx, 93, 14.5, 16, 10, 2.5);
  ctx.fill();
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.25;
  ctx.stroke();
  // Chiller vent louvers + ice-blue indicator bar
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(96, 17, 10, 2.2);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 0.9;
  for (let vx = 97; vx <= 105; vx += 2.6) {
    ctx.beginPath();
    ctx.moveTo(vx, 20.5);
    ctx.lineTo(vx, 23);
    ctx.stroke();
  }

  // Forward cab-over delivery cabin (right / +X)
  const cabG = ctx.createLinearGradient(96, 24, 96, 55);
  cabG.addColorStop(0, '#ffffff');
  cabG.addColorStop(0.55, '#e2e8f0');
  cabG.addColorStop(1, '#94a3b8');
  ctx.fillStyle = cabG;
  ctx.beginPath();
  ctx.moveTo(96, 25.5);
  ctx.lineTo(118, 25.5);
  ctx.quadraticCurveTo(128, 27, 131, 40);
  ctx.lineTo(131, 54);
  ctx.lineTo(96, 54);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Ice-blue cab accent stripe
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(96.8, 41.5, 33.4, 3);

  // Cab windshield & door window
  drawSideGlass(
    ctx,
    () => {
      ctx.beginPath();
      ctx.moveTo(102, 38.5);
      ctx.lineTo(102, 28);
      ctx.lineTo(119, 28);
      ctx.lineTo(126, 38.5);
      ctx.closePath();
    },
    102,
    28,
    24,
    10.5
  );

  // Headlight, bumper, side guard rail
  ctx.fillStyle = '#fef9c3';
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.0;
  rrect(ctx, 126.5, 45.5, 4.5, 4.8, 1);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#334155';
  rrect(ctx, 125.5, 50.5, 7, 4.5, 1.2);
  ctx.fill();
  ctx.stroke();

  // Aluminum side underrun bars between axles
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(52, 51, 42, 2.2);
  ctx.fillRect(52, 54.2, 42, 2.2);

  drawSideWheel(ctx, 35, 55.5, 10.6, 'heavy');
  drawSideWheel(ctx, 112, 55.5, 10.6, 'heavy');
}

function drawReeferVertical(ctx: CanvasRenderingContext2D, w: number, h: number, dir: FacingDir): void {
  const cx = w / 2;
  drawGroundShadow(ctx, cx, h - 11.5, 30, 9.8, 0.35);
  drawFrontBackTires(ctx, cx, h - 22, 20.5, 10.5, 14, { dual: dir === 'back' });

  const bx = 10;
  const bw = w - 20;

  if (dir === 'front') {
    // Tall insulated box rising behind cab
    ctx.fillStyle = '#f8fafc';
    rrect(ctx, bx, 10, bw, 36, 4);
    ctx.fill();
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Roof chiller unit centered on box forehead
    const chG = ctx.createLinearGradient(0, 14, 0, 29);
    chG.addColorStop(0, '#e0f2fe');
    chG.addColorStop(1, '#94a3b8');
    ctx.fillStyle = chG;
    rrect(ctx, cx - 17, 14, 34, 13.5, 3);
    ctx.fill();
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#0284c7';
    rrect(ctx, cx - 12, 16.8, 24, 3.2, 1);
    ctx.fill();
    // Chiller fan grilles
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(cx - 7, 23.5, 2.6, 0, Math.PI * 2);
    ctx.arc(cx + 7, 23.5, 2.6, 0, Math.PI * 2);
    ctx.fill();

    // Forward cab below box
    const cabG = ctx.createLinearGradient(bx + 2, 32, bx + bw - 2, 87);
    cabG.addColorStop(0, '#ffffff');
    cabG.addColorStop(0.55, '#e2e8f0');
    cabG.addColorStop(1, '#cbd5e1');
    ctx.fillStyle = cabG;
    rrect(ctx, bx + 2, 32, bw - 4, 54, 7);
    ctx.fill();
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(bx + 3, 57, bw - 6, 3.6);
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1.65;
    rrect(ctx, bx + 2, 32, bw - 4, 54, 7);
    ctx.stroke();

    drawSideMirrors(ctx, cx, 42, bw / 2, 5.8, 9, '#1e293b');
    drawObliqueGlass(ctx, cx, 36, 55, 42, 44, { wipers: true });

    // Cab grille & headlights
    ctx.fillStyle = '#1e293b';
    rrect(ctx, cx - 14, 63.5, 28, 9.5, 2);
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.0;
    for (let gy = 66; gy <= 70.5; gy += 2.2) {
      ctx.beginPath();
      ctx.moveTo(cx - 11, gy);
      ctx.lineTo(cx + 11, gy);
      ctx.stroke();
    }
    drawHeadlightPair(ctx, cx, 65.5, 19.5, 8, 6.2, 'halogen');

    ctx.fillStyle = '#334155';
    rrect(ctx, bx + 1, 77, bw - 2, 9.5, 2.5);
    ctx.fill();
    drawTurkishPlate(ctx, cx, 81.8, 16, 5.2, '41');
  } else {
    // Tall insulated refrigerated box rear doors + stainless vertical locking rods
    const boxG = ctx.createLinearGradient(bx, 12, bx + bw, 76);
    boxG.addColorStop(0, '#ffffff');
    boxG.addColorStop(0.65, '#f1f5f9');
    boxG.addColorStop(1, '#dbeafe');
    ctx.fillStyle = boxG;
    rrect(ctx, bx, 12, bw, 63, 4);
    ctx.fill();

    // Ice-blue wave banner across rear doors
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(bx + 1.5, 50, bw - 3, 6.5);
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(bx + 1.5, 56.5, bw - 3, 2.8);

    // Center door seam & twin vertical chrome locking bars
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(cx, 13);
    ctx.lineTo(cx, 74);
    ctx.stroke();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.8;
    for (const lx of [cx - 9, cx + 9]) {
      ctx.beginPath();
      ctx.moveTo(lx, 17);
      ctx.lineTo(lx, 71);
      ctx.stroke();
    }

    // Top marker lights
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(bx + 4, 14, 4, 2.2);
    ctx.fillRect(bx + bw - 8, 14, 4, 2.2);

    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1.65;
    rrect(ctx, bx, 12, bw, 63, 4);
    ctx.stroke();

    // Rear bumper bar with taillights & plate
    ctx.fillStyle = '#334155';
    rrect(ctx, bx + 1, 75, bw - 2, 11, 2);
    ctx.fill();
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1.3;
    ctx.stroke();
    drawTaillightPair(ctx, cx, 77.5, 19.5, 9.5, 5.2, 'standard');
    drawTurkishPlate(ctx, cx, 80.5, 15, 4.8, '41');
  }
}

// ============================================================================
// SECTION B: 4 NEW MOTORCYCLES WITH HELMETED RIDERS (Side: 100x64, Dir: 76x104)
// ============================================================================

interface MotoRiderPalette {
  helmet: string;
  helmetHi: string;
  jacket: string;
  jacketShade: string;
  pants: string;
  visor: string;
  peak?: boolean;
}

/** Side-profile seated helmeted rider facing +X */
function drawSideRider(
  ctx: CanvasRenderingContext2D,
  seatX: number,
  seatY: number,
  handleX: number,
  handleY: number,
  pal: MotoRiderPalette,
  lean = 0
): void {
  ctx.save();
  // Rider leg & boot
  ctx.strokeStyle = pal.pants;
  ctx.lineWidth = 5.4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(seatX, seatY);
  ctx.lineTo(seatX + 10, seatY + 4);
  ctx.lineTo(seatX + 7.5, seatY + 13.5);
  ctx.stroke();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.1;
  ctx.stroke();
  // Boot
  ctx.fillStyle = '#1e293b';
  rrect(ctx, seatX + 5.5, seatY + 12, 7.5, 3.8, 1.5);
  ctx.fill();

  // Rider torso jacket
  const shoulderX = seatX + 2 + lean;
  const shoulderY = seatY - 14;
  const jg = ctx.createLinearGradient(seatX - 6, shoulderY, seatX + 8, seatY + 2);
  jg.addColorStop(0, pal.jacket);
  jg.addColorStop(1, pal.jacketShade);
  ctx.fillStyle = jg;
  ctx.beginPath();
  ctx.moveTo(seatX - 5, seatY + 1);
  ctx.quadraticCurveTo(seatX - 6, shoulderY + 3, shoulderX - 3, shoulderY);
  ctx.lineTo(shoulderX + 6, shoulderY + 1);
  ctx.quadraticCurveTo(seatX + 8, seatY - 4, seatX + 5, seatY + 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.35;
  ctx.stroke();

  // Rider arm reaching to handlebars
  ctx.strokeStyle = pal.jacket;
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(shoulderX + 2, shoulderY + 3);
  ctx.lineTo((shoulderX + handleX) * 0.5 + 1, (shoulderY + handleY) * 0.5 + 3);
  ctx.lineTo(handleX, handleY);
  ctx.stroke();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.05;
  ctx.stroke();
  // Glove
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(handleX, handleY, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Glossy helmet facing +X
  const hx = shoulderX + 2.5;
  const hy = shoulderY - 6.5;
  const hg = ctx.createRadialGradient(hx - 2.5, hy - 3, 1, hx, hy, 7.5);
  hg.addColorStop(0, pal.helmetHi);
  hg.addColorStop(0.55, pal.helmet);
  hg.addColorStop(1, '#1e293b');
  ctx.fillStyle = hg;
  ctx.beginPath();
  ctx.arc(hx, hy, 7.2, 0, Math.PI * 2);
  ctx.fill();

  // Tinted visor on +X face
  ctx.fillStyle = pal.visor;
  ctx.beginPath();
  ctx.moveTo(hx + 1.5, hy - 3.6);
  ctx.quadraticCurveTo(hx + 7.5, hy - 2.4, hx + 6.8, hy + 2.4);
  ctx.lineTo(hx + 1.2, hy + 2.2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 0.9;
  ctx.stroke();

  // Adventure helmet sun peak
  if (pal.peak) {
    ctx.fillStyle = pal.helmet;
    ctx.beginPath();
    ctx.moveTo(hx + 1, hy - 6.2);
    ctx.lineTo(hx + 10.5, hy - 4.4);
    ctx.lineTo(hx + 5.5, hy - 2.8);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.0;
    ctx.stroke();
  }

  // Helmet specular highlight & outline
  ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
  ctx.beginPath();
  ctx.ellipse(hx - 2.2, hy - 3.2, 2.6, 1.3, -0.45, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.35;
  ctx.beginPath();
  ctx.arc(hx, hy, 7.2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/** Shared vertical (front/back) upright motorcycle + helmeted rider shell */
function drawMotoVertical(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  dir: FacingDir,
  opts: {
    body: string;
    bodyHi: string;
    bodyShade: string;
    plate: PlateCode;
    rider: MotoRiderPalette;
    style: 'scooter' | 'cruiser' | 'adventure' | 'ev';
  }
): void {
  const cx = w / 2;
  drawGroundShadow(ctx, cx, h - 14, 16, 8.2, 0.34);

  // Center tire touching ground
  ctx.fillStyle = '#1e293b';
  rrect(ctx, cx - 5.2, 68, 10.4, 24, 4.5);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.3;
  ctx.stroke();

  // Chrome dual exhausts on cruiser
  if (opts.style === 'cruiser') {
    for (const side of [-1, 1] as const) {
      ctx.fillStyle = '#e2e8f0';
      ctx.strokeStyle = INK_SLATE;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(cx + side * 12, 78, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(cx + side * 12, 78, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Silver aluminum side panniers on adventure bike
  if (opts.style === 'adventure') {
    for (const side of [-1, 1] as const) {
      const px = side < 0 ? cx - 23 : cx + 11;
      const pg = ctx.createLinearGradient(px, 50, px + 12, 74);
      pg.addColorStop(0, '#f1f5f9');
      pg.addColorStop(0.5, '#cbd5e1');
      pg.addColorStop(1, '#64748b');
      ctx.fillStyle = pg;
      rrect(ctx, px, 50, 12, 23, 2);
      ctx.fill();
      ctx.strokeStyle = INK_SLATE;
      ctx.lineWidth = 1.3;
      ctx.stroke();
      // Corner bumper guards
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(px + 1, 51, 10, 2.2);
      ctx.fillRect(px + 1, 70, 10, 2.2);
    }
  }

  // Main fairing / leg shield / tail body
  const fairW = opts.style === 'scooter' ? 24 : opts.style === 'ev' ? 21 : 22;
  const fg = ctx.createLinearGradient(cx - fairW / 2, 42, cx + fairW / 2, 76);
  fg.addColorStop(0, opts.bodyHi);
  fg.addColorStop(0.5, opts.body);
  fg.addColorStop(1, opts.bodyShade);
  ctx.fillStyle = fg;
  rrect(ctx, cx - fairW / 2, 46, fairW, 30, 8);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Wide handlebars & mirrors
  const barHalf = opts.style === 'cruiser' ? 23 : opts.style === 'adventure' ? 21 : 17;
  ctx.strokeStyle = opts.style === 'cruiser' ? '#e2e8f0' : '#334155';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(cx - barHalf, 41);
  ctx.quadraticCurveTo(cx, 45, cx + barHalf, 41);
  ctx.stroke();
  // Handlebar grips
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.moveTo(cx - barHalf, 41);
  ctx.lineTo(cx - barHalf + 5, 41.5);
  ctx.moveTo(cx + barHalf, 41);
  ctx.lineTo(cx + barHalf - 5, 41.5);
  ctx.stroke();
  // Round stalk mirrors
  for (const side of [-1, 1] as const) {
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx + side * (barHalf - 6), 41);
    ctx.lineTo(cx + side * (barHalf - 4), 33);
    ctx.stroke();
    ctx.fillStyle = opts.style === 'cruiser' ? '#e2e8f0' : '#1e293b';
    ctx.beginPath();
    ctx.ellipse(cx + side * (barHalf - 4), 32.5, 3.6, 2.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 0.9;
    ctx.stroke();
  }

  // Rider torso + helmet centered on bike
  const jg = ctx.createLinearGradient(cx - 12, 24, cx + 12, 50);
  jg.addColorStop(0, opts.rider.jacket);
  jg.addColorStop(1, opts.rider.jacketShade);
  ctx.fillStyle = jg;
  rrect(ctx, cx - 12, 27, 24, 22, 8);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Rider arms gripping bars
  ctx.strokeStyle = opts.rider.jacket;
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.moveTo(cx - 10, 32);
  ctx.lineTo(cx - barHalf + 3, 41);
  ctx.moveTo(cx + 10, 32);
  ctx.lineTo(cx + barHalf - 3, 41);
  ctx.stroke();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // Rider helmet
  const hg = ctx.createRadialGradient(cx - 3, 15, 1, cx, 19, 10);
  hg.addColorStop(0, opts.rider.helmetHi);
  hg.addColorStop(0.55, opts.rider.helmet);
  hg.addColorStop(1, '#1e293b');
  ctx.fillStyle = hg;
  ctx.beginPath();
  ctx.arc(cx, 19.5, 9.2, 0, Math.PI * 2);
  ctx.fill();

  if (dir === 'front') {
    // Front helmet visor facing viewer
    ctx.fillStyle = opts.rider.visor;
    rrect(ctx, cx - 6.8, 17.5, 13.6, 5.5, 2.5);
    ctx.fill();
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 0.9;
    ctx.stroke();
  } else {
    // Rear helmet vent/stripe
    ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
    rrect(ctx, cx - 3, 13, 6, 3.2, 1.5);
    ctx.fill();
  }
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.45;
  ctx.beginPath();
  ctx.arc(cx, 19.5, 9.2, 0, Math.PI * 2);
  ctx.stroke();

  if (dir === 'front') {
    // Tall windscreen on adventure bike
    if (opts.style === 'adventure') {
      ctx.fillStyle = 'rgba(186, 230, 253, 0.52)';
      ctx.strokeStyle = INK_SLATE;
      ctx.lineWidth = 1.1;
      rrect(ctx, cx - 9, 31, 18, 16, 5);
      ctx.fill();
      ctx.stroke();
    }
    // Front headlight
    if (opts.style === 'ev') {
      // Crisp cyan LED lightbar
      ctx.fillStyle = '#e0f2fe';
      rrect(ctx, cx - 7, 49, 14, 4.8, 2.4);
      ctx.fill();
      ctx.strokeStyle = '#06b6d4';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    } else if (opts.style === 'cruiser') {
      // Big classic round chrome headlight
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(cx, 50, 6.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = INK_SLATE;
      ctx.lineWidth = 1.1;
      ctx.stroke();
      const lg = ctx.createRadialGradient(cx - 1.5, 48.5, 0.5, cx, 50, 5.4);
      lg.addColorStop(0, '#ffffff');
      lg.addColorStop(0.6, '#fef08a');
      lg.addColorStop(1, '#f59e0b');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(cx, 50, 5.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#fef9c3';
      ctx.strokeStyle = INK_SLATE;
      ctx.lineWidth = 1.1;
      rrect(ctx, cx - 6, 49, 12, 6.2, 2.5);
      ctx.fill();
      ctx.stroke();
    }
    // Front amber blinkers
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(cx - 10, 51, 2.1, 0, Math.PI * 2);
    ctx.arc(cx + 10, 51, 2.1, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Rear courier delivery box on scooter
    if (opts.style === 'scooter') {
      const boxG = ctx.createLinearGradient(cx - 13, 35, cx + 13, 57);
      boxG.addColorStop(0, '#fb923c');
      boxG.addColorStop(0.55, '#ea580c');
      boxG.addColorStop(1, '#9a3412');
      ctx.fillStyle = boxG;
      rrect(ctx, cx - 13, 35, 26, 22, 3.5);
      ctx.fill();
      ctx.strokeStyle = INK_WARM;
      ctx.lineWidth = 1.45;
      ctx.stroke();
      // Reflective safety band across delivery box
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(cx - 11.5, 49.5, 23, 3.2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx - 7, 40, 14, 3);
    }
    // Rear ruby taillight
    ctx.fillStyle = '#ef4444';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.05;
    rrect(ctx, cx - 6.5, 60, 13, 4.4, 2);
    ctx.fill();
    ctx.stroke();
    // Turkish motorcycle rear license plate
    drawTurkishPlate(ctx, cx, 71, 13, 5.2, opts.plate);
  }
}

// --- B1: Agile Courier Delivery Scooter (moto_scooter) ---

function drawMotoScooterSide(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  drawGroundShadow(ctx, w * 0.5, h - 8.5, 36, 5.5, 0.34);

  // Compact scooter wheels
  drawSideWheel(ctx, 27, 49, 7.6, 'scooter', false);
  drawSideWheel(ctx, 76, 49, 7.6, 'scooter', false);

  // Rear exhaust muffler
  ctx.fillStyle = '#334155';
  rrect(ctx, 18, 46, 16, 4.2, 2);
  ctx.fill();

  // Warm yellow/orange step-through scooter body fairing
  const bg = ctx.createLinearGradient(0, 26, 0, 50);
  bg.addColorStop(0, '#fde047');
  bg.addColorStop(0.45, '#f59e0b');
  bg.addColorStop(1, '#c2410c');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.moveTo(20, 44);
  ctx.quadraticCurveTo(22, 33, 36, 33);
  ctx.lineTo(50, 33);
  ctx.lineTo(55, 44.5);
  ctx.lineTo(66, 44.5);
  ctx.lineTo(71, 27);
  ctx.lineTo(77, 28.5);
  ctx.quadraticCurveTo(83, 35, 80, 47);
  ctx.lineTo(65, 49);
  ctx.lineTo(44, 49);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.45;
  ctx.stroke();

  // Seat cushion
  ctx.fillStyle = '#1e293b';
  rrect(ctx, 35, 30.5, 20, 4.5, 2.2);
  ctx.fill();

  // Rear insulated orange courier delivery box on luggage rack
  const boxG = ctx.createLinearGradient(12, 16, 12, 34);
  boxG.addColorStop(0, '#fb923c');
  boxG.addColorStop(0.6, '#ea580c');
  boxG.addColorStop(1, '#9a3412');
  ctx.fillStyle = boxG;
  rrect(ctx, 12, 16.5, 21, 17, 3);
  ctx.fill();
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(13, 27.5, 19, 2.8);
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.4;
  rrect(ctx, 12, 16.5, 21, 17, 3);
  ctx.stroke();

  // Front handlebar cowl & halogen headlight
  ctx.fillStyle = '#f59e0b';
  rrect(ctx, 68, 22, 9.5, 6.2, 2.5);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.25;
  ctx.stroke();
  ctx.fillStyle = '#fef9c3';
  ctx.beginPath();
  ctx.arc(77.5, 25, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Rider with helmet & bright orange-accent courier jacket
  drawSideRider(
    ctx,
    46,
    31,
    70,
    24.5,
    {
      helmet: '#f59e0b',
      helmetHi: '#fef08a',
      jacket: '#334155',
      jacketShade: '#0f172a',
      pants: '#1e293b',
      visor: '#0f172a',
    },
    1
  );
}

// --- B2: Classic Chopper / Cruiser Motorcycle (moto_cruiser) ---

function drawMotoCruiserSide(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  drawGroundShadow(ctx, w * 0.5, h - 8.5, 40, 5.8, 0.36);

  // Fat rear & raked front spoked wheels
  drawSideWheel(ctx, 22, 48, 9.2, 'moto', false);
  drawSideWheel(ctx, 81, 48, 9.2, 'moto', false);

  // Raked chrome front telescopic forks
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(67, 24);
  ctx.lineTo(81, 48);
  ctx.stroke();
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 0.8;
  ctx.stroke();

  // V-Twin chrome & dark steel engine block
  ctx.fillStyle = '#475569';
  rrect(ctx, 44, 37, 17, 13, 2.5);
  ctx.fill();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.0;
  for (let fy = 39.5; fy <= 47; fy += 2.5) {
    ctx.beginPath();
    ctx.moveTo(46, fy);
    ctx.lineTo(59, fy);
    ctx.stroke();
  }
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.2;
  rrect(ctx, 44, 37, 17, 13, 2.5);
  ctx.stroke();

  // Gleaming chrome dual shotgun exhaust pipes
  ctx.fillStyle = '#e2e8f0';
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.1;
  rrect(ctx, 18, 46, 36, 3.2, 1.5);
  ctx.fill();
  ctx.stroke();
  rrect(ctx, 21, 49.5, 32, 3.0, 1.4);
  ctx.fill();
  ctx.stroke();

  // Deep burgundy-black teardrop fuel tank & rear bobber fender
  const tankG = ctx.createLinearGradient(0, 26, 0, 38);
  tankG.addColorStop(0, '#be123c');
  tankG.addColorStop(0.45, '#7f1d1d');
  tankG.addColorStop(1, '#1c1917');
  ctx.fillStyle = tankG;
  ctx.beginPath();
  ctx.moveTo(47, 36);
  ctx.quadraticCurveTo(56, 26, 68, 28);
  ctx.quadraticCurveTo(70, 34, 62, 37.5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  // Tank specular glint
  ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.beginPath();
  ctx.ellipse(58, 30.5, 5, 1.4, -0.15, 0, Math.PI * 2);
  ctx.fill();

  // Rear burgundy fender & low leather saddle
  ctx.fillStyle = '#7f1d1d';
  ctx.beginPath();
  ctx.arc(22, 47, 11.5, Math.PI * 1.1, Math.PI * 1.88);
  ctx.lineTo(31, 43);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.3;
  ctx.stroke();

  ctx.fillStyle = '#1c1917';
  ctx.beginPath();
  ctx.moveTo(31, 36);
  ctx.quadraticCurveTo(39, 39, 48, 36);
  ctx.lineTo(46, 40.5);
  ctx.lineTo(31, 40);
  ctx.closePath();
  ctx.fill();

  // Chrome round headlight & swept handlebars
  ctx.fillStyle = '#fef9c3';
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.arc(74, 29, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Leather-jacket cruiser rider leaning slightly back
  drawSideRider(
    ctx,
    39,
    35.5,
    64,
    24.5,
    {
      helmet: '#1c1917',
      helmetHi: '#57534e',
      jacket: '#292524',
      jacketShade: '#0c0a09',
      pants: '#1e3a8a',
      visor: '#fbbf24',
    },
    -2
  );
}

// --- B3: Dual-Sport Touring Adventure Bike (moto_adventure) ---

function drawMotoAdventureSide(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  drawGroundShadow(ctx, w * 0.5, h - 8.5, 39, 5.6, 0.35);

  // Knobby adventure wheels
  drawSideWheel(ctx, 24, 48.5, 9.2, 'offroad', false);
  drawSideWheel(ctx, 79, 48.5, 9.2, 'offroad', false);

  // Tall travel front fork + high mudguard beak
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(66, 22);
  ctx.lineTo(79, 48.5);
  ctx.stroke();

  // Dark slate frame & engine bash plate
  ctx.fillStyle = '#334155';
  rrect(ctx, 42, 36, 18, 12, 2);
  ctx.fill();
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(46, 47, 15, 2.8);

  // Desert ochre & dark slate adventure fairing + beak
  const bg = ctx.createLinearGradient(0, 23, 0, 42);
  bg.addColorStop(0, '#f59e0b');
  bg.addColorStop(0.55, '#b45309');
  bg.addColorStop(1, '#334155');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.moveTo(32, 34);
  ctx.lineTo(54, 33);
  ctx.lineTo(62, 24.5);
  ctx.lineTo(74, 26);
  ctx.lineTo(82, 32.5);
  ctx.lineTo(74, 34);
  ctx.lineTo(66, 41);
  ctx.lineTo(36, 40);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.45;
  ctx.stroke();

  // Tall clear touring windscreen
  ctx.fillStyle = 'rgba(186, 230, 253, 0.62)';
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(69, 25);
  ctx.lineTo(74, 15);
  ctx.lineTo(78, 17);
  ctx.lineTo(75, 27);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Silver aluminum rear side pannier box with dark corner bumpers
  const panG = ctx.createLinearGradient(14, 30, 34, 46);
  panG.addColorStop(0, '#f8fafc');
  panG.addColorStop(0.55, '#cbd5e1');
  panG.addColorStop(1, '#64748b');
  ctx.fillStyle = panG;
  rrect(ctx, 14, 30.5, 19.5, 14.5, 2);
  ctx.fill();
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.3;
  ctx.stroke();
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(14.5, 31, 18.5, 2.2);
  ctx.fillRect(14.5, 42.5, 18.5, 2.2);

  // Adventure rider with peaked helmet & touring jacket
  drawSideRider(
    ctx,
    45,
    31.5,
    67,
    23.5,
    {
      helmet: '#d97706',
      helmetHi: '#fde68a',
      jacket: '#475569',
      jacketShade: '#1e293b',
      pants: '#334155',
      visor: '#1e293b',
      peak: true,
    },
    1.5
  );
}

// --- B4: Sleek Urban Electric Moped / Scooter (moto_ev) ---

function drawMotoEvSide(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  drawGroundShadow(ctx, w * 0.5, h - 8.5, 35, 5.4, 0.32);

  // Minimalist hub-motor wheels
  drawSideWheel(ctx, 25, 49, 7.8, 'alloy', false);
  drawSideWheel(ctx, 76, 49, 7.8, 'alloy', false);

  // Pearl white & mint-teal sleek modern EV body shell
  const bg = ctx.createLinearGradient(0, 26, 0, 50);
  bg.addColorStop(0, '#ffffff');
  bg.addColorStop(0.42, '#f1f5f9');
  bg.addColorStop(0.75, '#2dd4bf');
  bg.addColorStop(1, '#0d9488');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.moveTo(19, 41);
  ctx.quadraticCurveTo(22, 31, 35, 31.5);
  ctx.lineTo(50, 32);
  ctx.lineTo(54, 43.5);
  ctx.lineTo(65, 43.5);
  ctx.lineTo(71, 25.5);
  ctx.quadraticCurveTo(78, 26, 81, 35);
  ctx.quadraticCurveTo(82, 43, 76, 48);
  ctx.lineTo(44, 48.5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.45;
  ctx.stroke();

  // Mint-teal under-battery accent strip
  ctx.fillStyle = '#14b8a6';
  rrect(ctx, 43, 44.5, 22, 3.2, 1.5);
  ctx.fill();

  // Sleek grey saddle
  ctx.fillStyle = '#334155';
  rrect(ctx, 31, 29.5, 21, 4.2, 2);
  ctx.fill();

  // Crisp cyan LED headlight & rear LED bar
  ctx.fillStyle = '#e0f2fe';
  ctx.strokeStyle = '#06b6d4';
  ctx.lineWidth = 1.25;
  rrect(ctx, 76.5, 28, 4.5, 5.2, 1.5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ef4444';
  ctx.fillRect(19, 34, 3, 4.2);

  // Urban helmeted rider
  drawSideRider(
    ctx,
    43,
    30,
    70,
    23.5,
    {
      helmet: '#f8fafc',
      helmetHi: '#ffffff',
      jacket: '#0d9488',
      jacketShade: '#115e59',
      pants: '#334155',
      visor: '#0284c7',
    },
    1
  );
}

// ============================================================================
// SECTION C: 4 HEAVY CONSTRUCTION / EXCAVATION / EMERGENCY TRUCKS
// Side: 184x84 | Front/Back: 86x124
// ============================================================================

// --- C1: Massive Construction Dump Truck (heavy_dump_truck) ---

function drawDumpTruckSide(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  drawGroundShadow(ctx, w * 0.5, h - 10, w * 0.46, 8.2, 0.38);

  // Far-side heavy tires peeking underneath
  ctx.fillStyle = '#111827';
  for (const fx of [36, 62, 148]) {
    ctx.beginPath();
    ctx.ellipse(fx, h - 16, 8, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sculpted brown earth & gravel mound loaded inside tipper bed
  const moundG = ctx.createLinearGradient(0, 8, 0, 28);
  moundG.addColorStop(0, '#a16207');
  moundG.addColorStop(0.5, '#78350f');
  moundG.addColorStop(1, '#451a03');
  ctx.fillStyle = moundG;
  ctx.beginPath();
  ctx.moveTo(22, 24);
  ctx.quadraticCurveTo(42, 8.5, 68, 10.5);
  ctx.quadraticCurveTo(92, 12, 114, 24);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  // Gravel pebbles & sunlit dirt highlights on mound
  ctx.fillStyle = '#d97706';
  for (const [px, py, pr] of [
    [45, 16, 2.2],
    [58, 13.5, 2.6],
    [72, 15.5, 2.4],
    [86, 18, 2.1],
    [64, 19, 1.9],
  ] as const) {
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Heavy steel chassis rail & fuel tank
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(18, 54, 150, 7.5);
  ctx.fillStyle = '#475569';
  rrect(ctx, 90, 54.5, 26, 9, 2);
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Massive yellow steel dump tipper bed with cab-guard overhang + diagonal ribs
  const bedG = ctx.createLinearGradient(0, 19, 0, 56);
  bedG.addColorStop(0, '#fde047');
  bedG.addColorStop(0.35, '#facc15');
  bedG.addColorStop(0.78, '#eab308');
  bedG.addColorStop(1, '#a16207');
  ctx.fillStyle = bedG;
  ctx.beginPath();
  ctx.moveTo(14, 22);
  ctx.lineTo(136, 22);
  ctx.lineTo(136, 26.5);
  ctx.lineTo(124, 26.5);
  ctx.lineTo(124, 54);
  ctx.lineTo(18, 54);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.7;
  ctx.stroke();

  // Heavy structural steel vertical ribs on tipper side
  ctx.fillStyle = '#ca8a04';
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.1;
  for (const rx of [28, 50, 72, 94, 114]) {
    rrect(ctx, rx, 24.5, 6.2, 28, 1);
    ctx.fill();
    ctx.stroke();
  }
  // Black hazard stripe along lower bed rail
  drawHazardStripes(ctx, 18, 49.5, 105, 4.5, 5);

  // Amber roof beacon on dump cab
  drawRoofBeacon(ctx, 147, 23, 8, 5.2, 'amber');

  // Heavy yellow-and-black forward dump cab (facing +X)
  const cabG = ctx.createLinearGradient(128, 25, 128, 60);
  cabG.addColorStop(0, '#fde047');
  cabG.addColorStop(0.45, '#eab308');
  cabG.addColorStop(1, '#a16207');
  ctx.fillStyle = cabG;
  ctx.beginPath();
  ctx.moveTo(128, 26.5);
  ctx.lineTo(156, 26.5);
  ctx.quadraticCurveTo(166, 28, 170, 42);
  ctx.lineTo(170, 58.5);
  ctx.lineTo(128, 58.5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.7;
  ctx.stroke();

  // Cab window
  drawSideGlass(
    ctx,
    () => {
      ctx.beginPath();
      ctx.moveTo(134, 41.5);
      ctx.lineTo(134, 29.5);
      ctx.lineTo(155, 29.5);
      ctx.lineTo(163, 41.5);
      ctx.closePath();
    },
    134,
    29.5,
    29,
    12
  );

  // Black heavy radiator intake & yellow/black hazard front bumper
  ctx.fillStyle = '#1e293b';
  rrect(ctx, 162, 45, 7.5, 7, 1);
  ctx.fill();
  ctx.fillStyle = '#fef08a';
  rrect(ctx, 166, 46, 4.2, 4.8, 1);
  ctx.fill();
  drawHazardStripes(ctx, 164, 53.5, 9, 6.2, 3.2);

  // Chrome vertical exhaust stack behind cab
  ctx.fillStyle = '#cbd5e1';
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.05;
  rrect(ctx, 124.5, 16, 3.4, 34, 1.2);
  ctx.fill();
  ctx.stroke();

  // 3 heavy axles (dual tandem rear + heavy steer front)
  drawSideWheel(ctx, 35, 61, 12.2, 'heavy');
  drawSideWheel(ctx, 64, 61, 12.2, 'heavy');
  drawSideWheel(ctx, 148, 61, 12.2, 'heavy');
}

function drawDumpTruckVertical(ctx: CanvasRenderingContext2D, w: number, h: number, dir: FacingDir): void {
  const cx = w / 2;
  drawGroundShadow(ctx, cx, h - 13, 35, 11, 0.38);
  drawFrontBackTires(ctx, cx, h - 25, 24, 13, 17, { dual: dir === 'back' });

  const bx = 11;
  const bw = w - 22;

  if (dir === 'front') {
    // Sculpted earth mound + steel cab-guard peeking above cab
    ctx.fillStyle = '#78350f';
    ctx.beginPath();
    ctx.moveTo(bx + 6, 22);
    ctx.quadraticCurveTo(cx, 7, bx + bw - 6, 22);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.3;
    ctx.stroke();

    ctx.fillStyle = '#eab308';
    rrect(ctx, bx + 1, 18, bw - 2, 12, 3);
    ctx.fill();
    ctx.stroke();

    // Amber roof beacon
    drawRoofBeacon(ctx, cx, 24, 11, 6.2, 'amber');

    // Heavy yellow cab
    const cabG = ctx.createLinearGradient(bx + 2, 28, bx + bw - 2, 102);
    cabG.addColorStop(0, '#fde047');
    cabG.addColorStop(0.5, '#eab308');
    cabG.addColorStop(1, '#a16207');
    ctx.fillStyle = cabG;
    rrect(ctx, bx + 2, 29, bw - 4, 72, 7);
    ctx.fill();
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.75;
    ctx.stroke();

    drawSideMirrors(ctx, cx, 42, bw / 2, 6.2, 11, '#1e293b');
    drawObliqueGlass(ctx, cx, 36, 58, 48, 52, { wipers: true });

    // Rugged matte-black grille
    ctx.fillStyle = '#1e293b';
    rrect(ctx, cx - 21, 64, 42, 18, 2.5);
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.4;
    for (let gy = 68; gy <= 79; gy += 3.5) {
      ctx.beginPath();
      ctx.moveTo(cx - 17, gy);
      ctx.lineTo(cx + 17, gy);
      ctx.stroke();
    }
    drawHeadlightPair(ctx, cx, 85, 22.5, 9.5, 5.8, 'rect');

    // Yellow & black hazard heavy front bumper
    drawHazardStripes(ctx, bx - 1, 93, bw + 2, 10, 5.5);
    drawTurkishPlate(ctx, cx, 98, 18, 5.6, '41');
  } else {
    // Rear dump tailgate with earth mound rising on top
    ctx.fillStyle = '#78350f';
    ctx.beginPath();
    ctx.moveTo(bx + 5, 25);
    ctx.quadraticCurveTo(cx, 8, bx + bw - 5, 25);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.3;
    ctx.stroke();

    const bedG = ctx.createLinearGradient(bx, 22, bx + bw, 92);
    bedG.addColorStop(0, '#fde047');
    bedG.addColorStop(0.5, '#eab308');
    bedG.addColorStop(1, '#a16207');
    ctx.fillStyle = bedG;
    rrect(ctx, bx, 22, bw, 68, 4);
    ctx.fill();
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.75;
    ctx.stroke();

    // Ribbed steel rear tailgate braces
    ctx.strokeStyle = '#854d0e';
    ctx.lineWidth = 2.4;
    ctx.strokeRect(bx + 6, 28, bw - 12, 56);
    ctx.beginPath();
    ctx.moveTo(cx, 28);
    ctx.lineTo(cx, 84);
    ctx.moveTo(bx + 6, 56);
    ctx.lineTo(bx + bw - 6, 56);
    ctx.stroke();

    // Rear hazard bar, taillights & plate
    drawHazardStripes(ctx, bx + 1, 90, bw - 2, 10.5, 5.5);
    drawTaillightPair(ctx, cx, 92.5, 23, 9.5, 5.5, 'standard');
    drawTurkishPlate(ctx, cx, 95.5, 17, 5.4, '41');
  }
}

// --- C2: Heavy Concrete Transit Mixer Truck (heavy_concrete_mixer) ---

function drawConcreteMixerSide(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  drawGroundShadow(ctx, w * 0.5, h - 10, w * 0.46, 8.2, 0.37);

  // Far-side wheels
  ctx.fillStyle = '#111827';
  for (const fx of [36, 62, 148]) {
    ctx.beginPath();
    ctx.ellipse(fx, h - 16, 8, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Chassis frame & drum pedestal supports
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(16, 54, 152, 7.2);
  ctx.fillStyle = '#475569';
  ctx.fillRect(28, 44, 12, 11);
  ctx.fillRect(108, 32, 14, 24);

  // Rear discharge hopper & angled folding chute (far left)
  ctx.fillStyle = '#64748b';
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(12, 18);
  ctx.lineTo(29, 18);
  ctx.lineTo(25, 31);
  ctx.lineTo(17, 31);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Discharge chute trough
  ctx.fillStyle = '#94a3b8';
  ctx.beginPath();
  ctx.moveTo(22, 33);
  ctx.lineTo(8, 45);
  ctx.lineTo(11, 49);
  ctx.lineTo(26, 38);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Large tilted rotating concrete mixer drum with warm amber/white spiral stripes!
  const traceDrum = () => {
    ctx.beginPath();
    ctx.moveTo(24, 30);
    ctx.quadraticCurveTo(46, 14, 78, 12);
    ctx.quadraticCurveTo(106, 13, 118, 28);
    ctx.lineTo(116, 44);
    ctx.quadraticCurveTo(96, 53, 66, 51);
    ctx.quadraticCurveTo(38, 47, 23, 39);
    ctx.closePath();
  };

  ctx.save();
  traceDrum();
  const drumG = ctx.createLinearGradient(0, 12, 0, 52);
  drumG.addColorStop(0, '#ffffff');
  drumG.addColorStop(0.55, '#f1f5f9');
  drumG.addColorStop(1, '#94a3b8');
  ctx.fillStyle = drumG;
  ctx.fill();
  ctx.clip();

  // Diagonal warm amber/orange spiral mixer stripes wrapping drum
  ctx.fillStyle = '#f97316';
  for (const sx of [28, 58, 88]) {
    ctx.beginPath();
    ctx.moveTo(sx, 10);
    ctx.lineTo(sx + 14, 10);
    ctx.lineTo(sx + 2, 54);
    ctx.lineTo(sx - 12, 54);
    ctx.closePath();
    ctx.fill();
  }
  // Cylindrical top highlight & bottom shade over stripes
  const sheenG = ctx.createLinearGradient(0, 12, 0, 52);
  sheenG.addColorStop(0, 'rgba(255, 255, 255, 0.45)');
  sheenG.addColorStop(0.35, 'rgba(255, 255, 255, 0)');
  sheenG.addColorStop(0.75, 'rgba(15, 23, 42, 0.08)');
  sheenG.addColorStop(1, 'rgba(15, 23, 42, 0.36)');
  ctx.fillStyle = sheenG;
  ctx.fillRect(20, 10, 102, 44);
  ctx.restore();

  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.7;
  traceDrum();
  ctx.stroke();

  // Drum roller track ring
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(41, 20);
  ctx.quadraticCurveTo(36, 33, 39, 45);
  ctx.stroke();

  // Water tank cylinder behind cab
  ctx.fillStyle = '#e2e8f0';
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.15;
  rrect(ctx, 114, 16, 11, 14, 4);
  ctx.fill();
  ctx.stroke();

  // White & warm orange cab-over truck cabin (facing +X)
  const cabG = ctx.createLinearGradient(127, 22, 127, 58);
  cabG.addColorStop(0, '#ffffff');
  cabG.addColorStop(0.52, '#f8fafc');
  cabG.addColorStop(0.55, '#f97316');
  cabG.addColorStop(1, '#c2410c');
  ctx.fillStyle = cabG;
  ctx.beginPath();
  ctx.moveTo(127, 23.5);
  ctx.lineTo(156, 23.5);
  ctx.quadraticCurveTo(167, 25, 171, 40);
  ctx.lineTo(171, 58);
  ctx.lineTo(127, 58);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.7;
  ctx.stroke();

  // Cab window
  drawSideGlass(
    ctx,
    () => {
      ctx.beginPath();
      ctx.moveTo(133, 39.5);
      ctx.lineTo(133, 27);
      ctx.lineTo(155, 27);
      ctx.lineTo(164, 39.5);
      ctx.closePath();
    },
    133,
    27,
    31,
    12.5
  );

  // Amber roof beacon + headlight + bumper
  drawRoofBeacon(ctx, 145, 20.5, 7.5, 5, 'amber');
  ctx.fillStyle = '#fef9c3';
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.0;
  rrect(ctx, 166, 46.5, 5, 4.8, 1);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#334155';
  rrect(ctx, 164, 53, 9, 5.5, 1.5);
  ctx.fill();
  ctx.stroke();

  // 3 heavy axles
  drawSideWheel(ctx, 36, 61, 12.0, 'heavy');
  drawSideWheel(ctx, 64, 61, 12.0, 'heavy');
  drawSideWheel(ctx, 148, 61, 12.0, 'heavy');
}

function drawConcreteMixerVertical(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  dir: FacingDir
): void {
  const cx = w / 2;
  drawGroundShadow(ctx, cx, h - 13, 35, 11, 0.37);
  drawFrontBackTires(ctx, cx, h - 25, 24, 13, 17, { dual: dir === 'back' });

  const bx = 11;
  const bw = w - 22;

  if (dir === 'front') {
    // Rotating striped concrete drum peeking prominently above white/orange cab
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, 26, 26, 17, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#f8fafc';
    ctx.fill();
    ctx.clip();
    ctx.fillStyle = '#f97316';
    ctx.fillRect(cx - 28, 12, 14, 28);
    ctx.fillRect(cx + 4, 12, 14, 28);
    ctx.restore();
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(cx, 26, 26, 17, 0, 0, Math.PI * 2);
    ctx.stroke();

    // White & orange cab
    const cabG = ctx.createLinearGradient(bx + 2, 30, bx + bw - 2, 102);
    cabG.addColorStop(0, '#ffffff');
    cabG.addColorStop(0.5, '#f1f5f9');
    cabG.addColorStop(0.53, '#f97316');
    cabG.addColorStop(1, '#c2410c');
    ctx.fillStyle = cabG;
    rrect(ctx, bx + 2, 30, bw - 4, 71, 7);
    ctx.fill();
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.7;
    ctx.stroke();

    drawRoofBeacon(ctx, cx, 28, 10, 5.5, 'amber');
    drawSideMirrors(ctx, cx, 43, bw / 2, 6, 10.5, '#1e293b');
    drawObliqueGlass(ctx, cx, 37, 58, 48, 52, { wipers: true });

    ctx.fillStyle = '#1e293b';
    rrect(ctx, cx - 20, 66, 40, 16, 2.5);
    ctx.fill();
    drawHeadlightPair(ctx, cx, 85, 22, 9.5, 5.5, 'halogen');

    ctx.fillStyle = '#334155';
    rrect(ctx, bx, 93, bw, 9.5, 2.5);
    ctx.fill();
    drawTurkishPlate(ctx, cx, 97.8, 18, 5.5, '16');
  } else {
    // Rear view of mixer drum opening, hopper, spiral stripes & discharge chute
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, 48, 28, 0, Math.PI * 2);
    ctx.fillStyle = '#f8fafc';
    ctx.fill();
    ctx.clip();
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(cx - 30, 26);
    ctx.lineTo(cx - 6, 20);
    ctx.lineTo(cx + 12, 78);
    ctx.lineTo(cx - 12, 82);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx + 10, 18);
    ctx.lineTo(cx + 30, 24);
    ctx.lineTo(cx + 32, 54);
    ctx.lineTo(cx + 18, 54);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.arc(cx, 48, 28, 0, Math.PI * 2);
    ctx.stroke();

    // Rear loading hopper funnel + discharge chute
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(cx - 14, 15);
    ctx.lineTo(cx + 14, 15);
    ctx.lineTo(cx + 9, 32);
    ctx.lineTo(cx - 9, 32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Center dark drum opening & folding steel chute
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(cx, 48, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#94a3b8';
    rrect(ctx, cx - 5.5, 52, 11, 28, 2);
    ctx.fill();
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1.25;
    ctx.stroke();

    // Rear chassis & bumper bar
    ctx.fillStyle = '#334155';
    rrect(ctx, bx, 84, bw, 15, 2.5);
    ctx.fill();
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    drawTaillightPair(ctx, cx, 88.5, 22.5, 9.5, 5.5, 'standard');
    drawTurkishPlate(ctx, cx, 92, 17, 5.2, '16');
  }
}

// --- C3: Heavy Tractor Lowbed Trailer with Yellow Mini Tracked Excavator (heavy_lowbed) ---

function drawMiniExcavatorSide(ctx: CanvasRenderingContext2D, ox: number, oy: number): void {
  ctx.save();
  ctx.translate(ox, oy);

  // Rubber caterpillar tracks + bogie rollers
  ctx.fillStyle = '#1e293b';
  rrect(ctx, 4, 34, 42, 9.5, 4.5);
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.3;
  ctx.stroke();
  ctx.fillStyle = '#64748b';
  for (const rx of [9.5, 17, 25, 33, 40.5]) {
    ctx.beginPath();
    ctx.arc(rx, 38.7, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Yellow excavator counterweight & rotating house
  const bodyG = ctx.createLinearGradient(0, 14, 0, 35);
  bodyG.addColorStop(0, '#fde047');
  bodyG.addColorStop(0.5, '#facc15');
  bodyG.addColorStop(1, '#ca8a04');
  ctx.fillStyle = bodyG;
  rrect(ctx, 6, 20, 34, 14.5, 3);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.35;
  ctx.stroke();
  // Rear dark engine grille stripe on counterweight
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(7.5, 24, 8, 6.5);

  // Glass excavator operator cab
  ctx.fillStyle = '#facc15';
  rrect(ctx, 18, 6, 18, 16, 2.5);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.35;
  ctx.stroke();
  drawSideGlass(
    ctx,
    () => {
      ctx.beginPath();
      rrect(ctx, 21, 8.5, 13, 10.5, 1.5);
    },
    21,
    8.5,
    13,
    10.5
  );

  // Articulated yellow boom + hydraulic cylinder + stick + steel digging bucket (folded forward)
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 5.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(37, 24);
  ctx.lineTo(54, 10);
  ctx.lineTo(68, 26);
  ctx.stroke();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.25;
  ctx.stroke();

  // Hydraulic chrome piston rod
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(41, 28);
  ctx.lineTo(50, 16);
  ctx.stroke();

  // Curved steel excavator bucket with digging teeth resting cleanly on flatbed
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(65, 25);
  ctx.lineTo(75, 28);
  ctx.quadraticCurveTo(78, 36, 70, 41);
  ctx.lineTo(62, 38);
  ctx.quadraticCurveTo(64, 32, 65, 25);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawLowbedSide(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  drawGroundShadow(ctx, w * 0.5, h - 9.5, w * 0.47, 8.0, 0.38);

  // Heavy lowboy flatbed trailer deck (rear ramp + dropped deck + gooseneck)
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  // Folded rear loading ramp
  ctx.moveTo(8, 37);
  ctx.lineTo(13, 37);
  ctx.lineTo(15, 53);
  // Dropped lowboy flatbed deck
  ctx.lineTo(106, 53);
  // Gooseneck step up to tractor fifth wheel
  ctx.lineTo(116, 44);
  ctx.lineTo(130, 44);
  ctx.lineTo(130, 50);
  ctx.lineTo(118, 50);
  ctx.lineTo(109, 60);
  ctx.lineTo(12, 60);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Hazard safety edge along lowboy deck
  drawHazardStripes(ctx, 16, 55.5, 90, 3.6, 5);

  // Detailed yellow mini tracked excavator loaded cleanly on the lowboy flatbed!
  drawMiniExcavatorSide(ctx, 20, 11);

  // Heavy cobalt-slate tractor cab pulling the lowboy (facing +X)
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(118, 54, 56, 7);

  // Chrome vertical exhaust stack behind tractor cab
  ctx.fillStyle = '#e2e8f0';
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.1;
  rrect(ctx, 128, 16, 3.6, 36, 1.4);
  ctx.fill();
  ctx.stroke();

  const cabG = ctx.createLinearGradient(132, 20, 132, 58);
  cabG.addColorStop(0, '#3b82f6');
  cabG.addColorStop(0.45, '#1d4ed8');
  cabG.addColorStop(1, '#1e3a8a');
  ctx.fillStyle = cabG;
  ctx.beginPath();
  ctx.moveTo(132, 21.5);
  ctx.lineTo(160, 21.5);
  ctx.quadraticCurveTo(170, 23, 174, 39);
  ctx.lineTo(174, 58);
  ctx.lineTo(132, 58);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.7;
  ctx.stroke();

  // Crisp white/amber tractor stripe
  ctx.fillStyle = '#facc15';
  ctx.fillRect(132.8, 43, 40.2, 2.8);

  // Cab window
  drawSideGlass(
    ctx,
    () => {
      ctx.beginPath();
      ctx.moveTo(138, 38);
      ctx.lineTo(138, 25);
      ctx.lineTo(159, 25);
      ctx.lineTo(167, 38);
      ctx.closePath();
    },
    138,
    25,
    29,
    13
  );

  // Amber wide-load roof beacon + headlight + chrome bumper
  drawRoofBeacon(ctx, 148, 18.5, 8, 5, 'amber');
  ctx.fillStyle = '#fef9c3';
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.0;
  rrect(ctx, 169, 46, 5, 5, 1);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#cbd5e1';
  rrect(ctx, 167, 53, 9.5, 5.5, 1.5);
  ctx.fill();
  ctx.stroke();

  // Lowboy smaller heavy trailer tires + tractor drive & steer wheels
  drawSideWheel(ctx, 25, 62.5, 9.6, 'heavy');
  drawSideWheel(ctx, 47, 62.5, 9.6, 'heavy');
  drawSideWheel(ctx, 122, 61.5, 11.4, 'heavy');
  drawSideWheel(ctx, 157, 61.5, 11.4, 'heavy');
}

function drawLowbedVertical(ctx: CanvasRenderingContext2D, w: number, h: number, dir: FacingDir): void {
  const cx = w / 2;
  drawGroundShadow(ctx, cx, h - 13, 35, 11, 0.38);
  drawFrontBackTires(ctx, cx, h - 25, 24, 13, 17, { dual: dir === 'back' });

  const bx = 11;
  const bw = w - 22;

  if (dir === 'front') {
    // Yellow mini excavator cab & boom peeking clearly behind the tractor cab roof!
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.3;
    rrect(ctx, cx - 18, 9, 22, 20, 3);
    ctx.fill();
    ctx.stroke();
    drawObliqueGlass(ctx, cx - 7, 12, 22, 14, 15);
    // Yellow excavator boom arm rising on right side
    ctx.fillStyle = '#eab308';
    rrect(ctx, cx + 8, 7, 8, 22, 2);
    ctx.fill();
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Heavy cobalt-blue tractor cab
    const cabG = ctx.createLinearGradient(bx + 2, 26, bx + bw - 2, 102);
    cabG.addColorStop(0, '#3b82f6');
    cabG.addColorStop(0.5, '#1d4ed8');
    cabG.addColorStop(1, '#1e3a8a');
    ctx.fillStyle = cabG;
    rrect(ctx, bx + 2, 27, bw - 4, 74, 7);
    ctx.fill();
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1.75;
    ctx.stroke();

    drawRoofBeacon(ctx, cx - 13, 25, 8, 5, 'amber');
    drawRoofBeacon(ctx, cx + 13, 25, 8, 5, 'amber');
    drawSideMirrors(ctx, cx, 42, bw / 2, 6, 11, '#1e293b');
    drawObliqueGlass(ctx, cx, 35, 56, 48, 52, { wipers: true });

    // Wide chrome-slatted heavy tractor grille
    ctx.fillStyle = '#0f172a';
    rrect(ctx, cx - 20, 62, 40, 20, 2.5);
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.5;
    for (let gy = 66; gy <= 78; gy += 4) {
      ctx.beginPath();
      ctx.moveTo(cx - 16, gy);
      ctx.lineTo(cx + 16, gy);
      ctx.stroke();
    }
    drawHeadlightPair(ctx, cx, 85, 22, 9.5, 5.5, 'led');

    // Chrome heavy bumper + wide-load hazard corners
    ctx.fillStyle = '#cbd5e1';
    rrect(ctx, bx, 93, bw, 9.5, 2.5);
    ctx.fill();
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1.3;
    ctx.stroke();
    drawTurkishPlate(ctx, cx, 97.8, 18, 5.5, '06');
  } else {
    // Rear view: Yellow mini tracked excavator sitting on lowboy deck with dual upright rear loading ramps!
    // Excavator tracks resting on deck
    ctx.fillStyle = '#1e293b';
    rrect(ctx, cx - 24, 62, 11, 18, 3);
    ctx.fill();
    rrect(ctx, cx + 13, 62, 11, 18, 3);
    ctx.fill();

    // Excavator counterweight & cab rear
    const exG = ctx.createLinearGradient(0, 22, 0, 66);
    exG.addColorStop(0, '#fde047');
    exG.addColorStop(0.5, '#facc15');
    exG.addColorStop(1, '#ca8a04');
    ctx.fillStyle = exG;
    rrect(ctx, cx - 22, 42, 44, 24, 4);
    ctx.fill();
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Cab glass + boom above
    rrect(ctx, cx - 18, 22, 22, 21, 3);
    ctx.fill();
    ctx.stroke();
    drawObliqueGlass(ctx, cx - 7, 25, 38, 15, 16);
    ctx.fillStyle = '#eab308';
    rrect(ctx, cx + 7, 16, 9, 27, 2);
    ctx.fill();
    ctx.stroke();

    // Dual steel folded lowboy rear ramps framing left & right
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1.35;
    rrect(ctx, bx + 2, 54, 15, 34, 2);
    ctx.fill();
    ctx.stroke();
    rrect(ctx, bx + bw - 17, 54, 15, 34, 2);
    ctx.fill();
    ctx.stroke();
    // Ramp steel rungs
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.2;
    for (let ry = 60; ry <= 82; ry += 5.5) {
      ctx.beginPath();
      ctx.moveTo(bx + 4, ry);
      ctx.lineTo(bx + 15, ry);
      ctx.moveTo(bx + bw - 15, ry);
      ctx.lineTo(bx + bw - 4, ry);
      ctx.stroke();
    }

    // Lowboy rear bumper beam with hazard stripes, taillights & plate
    drawHazardStripes(ctx, bx - 1, 86, bw + 2, 13, 5.5);
    drawTaillightPair(ctx, cx, 89.5, 22.5, 9.5, 5.5, 'standard');
    drawTurkishPlate(ctx, cx, 93, 17, 5.2, '06');
  }
}

// --- C4: Crisp Turkish Emergency Fire Engine (heavy_fire_truck) ---

function drawFireTruckSide(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  drawGroundShadow(ctx, w * 0.5, h - 10, w * 0.46, 8.2, 0.37);

  // Far-side wheels
  ctx.fillStyle = '#111827';
  for (const fx of [42, 146]) {
    ctx.beginPath();
    ctx.ellipse(fx, h - 16, 8.2, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Extendable silver aluminum roof ladder mounted on top of equipment body
  const ladG = ctx.createLinearGradient(0, 8, 0, 18);
  ladG.addColorStop(0, '#f8fafc');
  ladG.addColorStop(1, '#94a3b8');
  ctx.fillStyle = ladG;
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.2;
  rrect(ctx, 18, 9, 108, 7.5, 1.5);
  ctx.fill();
  ctx.stroke();
  // Ladder rungs
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.1;
  for (let rx = 25; rx <= 120; rx += 8.5) {
    ctx.beginPath();
    ctx.moveTo(rx, 9.5);
    ctx.lineTo(rx, 16);
    ctx.stroke();
  }

  // Blue/red roof emergency lightbar above cab
  drawEmergencyLightbar(ctx, 147, 13, 18, 5.5);

  // Full crimson Turkish fire engine body (#dc2626) + crew cab
  const traceBody = () => {
    ctx.beginPath();
    ctx.moveTo(13, 58);
    ctx.lineTo(13, 18);
    ctx.lineTo(160, 18);
    ctx.quadraticCurveTo(170, 20, 173, 35);
    ctx.lineTo(173, 58);
    ctx.closePath();
  };

  const bg = ctx.createLinearGradient(0, 18, 0, 60);
  bg.addColorStop(0, '#f87171');
  bg.addColorStop(0.22, '#dc2626');
  bg.addColorStop(0.75, '#b91c1c');
  bg.addColorStop(1, '#7f1d1d');
  ctx.fillStyle = bg;
  traceBody();
  ctx.fill();

  ctx.save();
  traceBody();
  ctx.clip();
  // Sunlit roof top edge
  ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
  ctx.fillRect(13, 18, 152, 3.8);
  // Crisp white reflective horizontal emergency stripe
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(13, 44.5, 160, 4.8);
  // Shaded lower rocker
  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  ctx.fillRect(13, 54, 160, 5);
  ctx.restore();

  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.7;
  traceBody();
  ctx.stroke();

  // 3 silver side equipment roller shutters with crisp horizontal aluminum slats
  const drawShutter = (sx: number, sy: number, sw: number, sh: number) => {
    const sg = ctx.createLinearGradient(sx, sy, sx, sy + sh);
    sg.addColorStop(0, '#f1f5f9');
    sg.addColorStop(0.5, '#cbd5e1');
    sg.addColorStop(1, '#94a3b8');
    ctx.fillStyle = sg;
    rrect(ctx, sx, sy, sw, sh, 1.5);
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 0.85;
    for (let ly = sy + 3.2; ly < sy + sh - 1.5; ly += 3.2) {
      ctx.beginPath();
      ctx.moveTo(sx + 1, ly);
      ctx.lineTo(sx + sw - 1, ly);
      ctx.stroke();
    }
    // Bottom handle bar
    ctx.fillStyle = '#334155';
    ctx.fillRect(sx + sw * 0.25, sy + sh - 3.2, sw * 0.5, 1.8);
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1.2;
    rrect(ctx, sx, sy, sw, sh, 1.5);
    ctx.stroke();
  };
  drawShutter(20, 24, 24, 20);
  drawShutter(50, 24, 28, 28);
  drawShutter(84, 24, 26, 28);

  // Crew cab windows (rear crew + front driver)
  drawSideGlass(
    ctx,
    () => {
      ctx.beginPath();
      rrect(ctx, 117, 23, 16, 14, 1.8);
    },
    117,
    23,
    16,
    14
  );
  drawSideGlass(
    ctx,
    () => {
      ctx.beginPath();
      ctx.moveTo(137, 37);
      ctx.lineTo(137, 23);
      ctx.lineTo(158, 23);
      ctx.lineTo(166, 37);
      ctx.closePath();
    },
    137,
    23,
    29,
    14
  );

  // "112" crisp emergency number on crew cab door
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 7.2px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('112', 125, 42);

  // Chrome front bumper, headlights & rear flashing amber/red marker
  ctx.fillStyle = '#fef9c3';
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.0;
  rrect(ctx, 168, 45.5, 5, 5, 1);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#e2e8f0';
  rrect(ctx, 166, 52.5, 10, 5.8, 1.5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ef4444';
  rrect(ctx, 11, 46, 3.5, 7, 1);
  ctx.fill();
  ctx.stroke();

  // Heavy fire engine wheels (rear + front)
  drawSideWheel(ctx, 43, 61, 12.2, 'heavy');
  drawSideWheel(ctx, 148, 61, 12.2, 'heavy');
}

function drawFireTruckVertical(ctx: CanvasRenderingContext2D, w: number, h: number, dir: FacingDir): void {
  const cx = w / 2;
  drawGroundShadow(ctx, cx, h - 13, 35, 11, 0.37);
  drawFrontBackTires(ctx, cx, h - 25, 24, 13, 17, { dual: dir === 'back' });

  const bx = 11;
  const bw = w - 22;

  const bg = ctx.createLinearGradient(bx, 18, bx + bw, 102);
  bg.addColorStop(0, '#f87171');
  bg.addColorStop(0.28, '#dc2626');
  bg.addColorStop(1, '#991b1b');
  ctx.fillStyle = bg;
  rrect(ctx, bx, 20, bw, 80, 6);
  ctx.fill();

  // Silver roof ladder profile visible at top
  ctx.fillStyle = '#cbd5e1';
  rrect(ctx, cx - 10, 12, 20, 9.5, 2);
  ctx.fill();
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.15;
  ctx.stroke();
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.moveTo(cx - 7, 16.5);
  ctx.lineTo(cx + 7, 16.5);
  ctx.stroke();

  // Blue/red emergency lightbar across cab roof
  drawEmergencyLightbar(ctx, cx, 21.5, 42, 6.2);

  // White reflective stripe across width
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(bx + 1, 61, bw - 2, 5.5);

  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.75;
  rrect(ctx, bx, 20, bw, 80, 6);
  ctx.stroke();

  if (dir === 'front') {
    drawSideMirrors(ctx, cx, 42, bw / 2, 6, 11, '#1e293b');
    drawObliqueGlass(ctx, cx, 32, 55, 48, 52, { wipers: true });

    // "ITFAIYE" crisp white header band above windshield
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 5.8px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ITFAIYE', cx, 63.8);

    // Chrome front grille & blue grille strobes
    ctx.fillStyle = '#1e293b';
    rrect(ctx, cx - 20, 70, 40, 14, 2.5);
    ctx.fill();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.4;
    for (let gy = 73.5; gy <= 81; gy += 3.5) {
      ctx.beginPath();
      ctx.moveTo(cx - 16, gy);
      ctx.lineTo(cx + 16, gy);
      ctx.stroke();
    }
    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(cx - 15, 71, 6, 2.5);
    ctx.fillRect(cx + 9, 71, 6, 2.5);

    drawHeadlightPair(ctx, cx, 85.5, 22, 9.5, 5.5, 'led');

    // Heavy chrome front bumper
    ctx.fillStyle = '#e2e8f0';
    rrect(ctx, bx - 1, 93, bw + 2, 9.5, 2.5);
    ctx.fill();
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1.3;
    ctx.stroke();
    drawTurkishPlate(ctx, cx, 97.8, 18, 5.5, '34');
  } else {
    // Rear silver equipment roller shutter + rear access ladder on right + red/white chevrons
    const sg = ctx.createLinearGradient(cx - 18, 32, cx - 18, 74);
    sg.addColorStop(0, '#f8fafc');
    sg.addColorStop(0.5, '#cbd5e1');
    sg.addColorStop(1, '#94a3b8');
    ctx.fillStyle = sg;
    rrect(ctx, cx - 20, 32, 32, 42, 2);
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 0.9;
    for (let ly = 36; ly <= 70; ly += 3.5) {
      ctx.beginPath();
      ctx.moveTo(cx - 19, ly);
      ctx.lineTo(cx + 11, ly);
      ctx.stroke();
    }
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1.25;
    rrect(ctx, cx - 20, 32, 32, 42, 2);
    ctx.stroke();

    // Vertical aluminum rear climbing ladder on right side
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx + 16, 26);
    ctx.lineTo(cx + 16, 86);
    ctx.moveTo(cx + 24, 26);
    ctx.lineTo(cx + 24, 86);
    ctx.stroke();
    for (let ry = 31; ry <= 82; ry += 6.5) {
      ctx.beginPath();
      ctx.moveTo(cx + 16, ry);
      ctx.lineTo(cx + 24, ry);
      ctx.stroke();
    }

    // Red & white reflective safety stripes + taillights + plate
    drawHazardStripes(ctx, bx + 2, 77.5, bw - 4, 7, 5, '#ef4444', '#f8fafc');
    ctx.fillStyle = '#334155';
    rrect(ctx, bx, 87, bw, 13.5, 2.5);
    ctx.fill();
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1.3;
    ctx.stroke();
    drawTaillightPair(ctx, cx, 90, 22.5, 9.5, 5.5, 'standard');
    drawTurkishPlate(ctx, cx, 94, 17, 5.2, '34');
  }
}

// ============================================================================
// PUBLIC TEXTURE REGISTRATION ENTRYPOINT (15 Vehicles x 3 Views = 45 Textures)
// ============================================================================

export function generateV23VehicleTextures(scene: Phaser.Scene): void {
  // --- A. 7 Passenger / Commercial Vehicles ---
  const hatch0: HatchConfig = {
    body: '#0ea5e9',
    hi: '#7dd3fc',
    shade: '#0369a1',
    sporty: false,
    plate: '34',
  };
  makeTex(scene, 'car_hatch_0', 110, 66, (ctx, w, h) => drawHatchSide(ctx, w, h, hatch0));
  makeTex(scene, 'car_hatch_0_front', DIR_W, DIR_H, (ctx, w, h) =>
    drawHatchVertical(ctx, w, h, 'front', hatch0)
  );
  makeTex(scene, 'car_hatch_0_back', DIR_W, DIR_H, (ctx, w, h) =>
    drawHatchVertical(ctx, w, h, 'back', hatch0)
  );

  const hatch1: HatchConfig = {
    body: '#ef4444',
    hi: '#fca5a5',
    shade: '#991b1b',
    sporty: true,
    plate: '35',
  };
  makeTex(scene, 'car_hatch_1', 110, 66, (ctx, w, h) => drawHatchSide(ctx, w, h, hatch1));
  makeTex(scene, 'car_hatch_1_front', DIR_W, DIR_H, (ctx, w, h) =>
    drawHatchVertical(ctx, w, h, 'front', hatch1)
  );
  makeTex(scene, 'car_hatch_1_back', DIR_W, DIR_H, (ctx, w, h) =>
    drawHatchVertical(ctx, w, h, 'back', hatch1)
  );

  makeTex(scene, 'veh_pickup', 134, 74, drawPickupSide);
  makeTex(scene, 'veh_pickup_front', DIR_W, DIR_H, (ctx, w, h) =>
    drawPickupVertical(ctx, w, h, 'front')
  );
  makeTex(scene, 'veh_pickup_back', DIR_W, DIR_H, (ctx, w, h) =>
    drawPickupVertical(ctx, w, h, 'back')
  );

  makeTex(scene, 'veh_retro_sedan', 118, 66, drawRetroSedanSide);
  makeTex(scene, 'veh_retro_sedan_front', DIR_W, DIR_H, (ctx, w, h) =>
    drawRetroSedanVertical(ctx, w, h, 'front')
  );
  makeTex(scene, 'veh_retro_sedan_back', DIR_W, DIR_H, (ctx, w, h) =>
    drawRetroSedanVertical(ctx, w, h, 'back')
  );

  makeTex(scene, 'veh_shuttle', 146, 76, drawShuttleSide);
  makeTex(scene, 'veh_shuttle_front', DIR_W, DIR_H, (ctx, w, h) =>
    drawShuttleVertical(ctx, w, h, 'front')
  );
  makeTex(scene, 'veh_shuttle_back', DIR_W, DIR_H, (ctx, w, h) =>
    drawShuttleVertical(ctx, w, h, 'back')
  );

  makeTex(scene, 'veh_armored', 136, 74, drawArmoredSide);
  makeTex(scene, 'veh_armored_front', DIR_W, DIR_H, (ctx, w, h) =>
    drawArmoredVertical(ctx, w, h, 'front')
  );
  makeTex(scene, 'veh_armored_back', DIR_W, DIR_H, (ctx, w, h) =>
    drawArmoredVertical(ctx, w, h, 'back')
  );

  makeTex(scene, 'veh_reefer', 142, 76, drawReeferSide);
  makeTex(scene, 'veh_reefer_front', DIR_W, DIR_H, (ctx, w, h) =>
    drawReeferVertical(ctx, w, h, 'front')
  );
  makeTex(scene, 'veh_reefer_back', DIR_W, DIR_H, (ctx, w, h) =>
    drawReeferVertical(ctx, w, h, 'back')
  );

  // --- B. 4 Motorcycles with Helmeted Riders ---
  const scooterVert = {
    body: '#f59e0b',
    bodyHi: '#fde047',
    bodyShade: '#c2410c',
    plate: '34' as PlateCode,
    style: 'scooter' as const,
    rider: {
      helmet: '#f59e0b',
      helmetHi: '#fef08a',
      jacket: '#334155',
      jacketShade: '#0f172a',
      pants: '#1e293b',
      visor: '#0f172a',
    },
  };
  makeTex(scene, 'moto_scooter', MOTO_SIDE_W, MOTO_SIDE_H, drawMotoScooterSide);
  makeTex(scene, 'moto_scooter_front', DIR_W, DIR_H, (ctx, w, h) =>
    drawMotoVertical(ctx, w, h, 'front', scooterVert)
  );
  makeTex(scene, 'moto_scooter_back', DIR_W, DIR_H, (ctx, w, h) =>
    drawMotoVertical(ctx, w, h, 'back', scooterVert)
  );

  const cruiserVert = {
    body: '#7f1d1d',
    bodyHi: '#be123c',
    bodyShade: '#1c1917',
    plate: '35' as PlateCode,
    style: 'cruiser' as const,
    rider: {
      helmet: '#1c1917',
      helmetHi: '#57534e',
      jacket: '#292524',
      jacketShade: '#0c0a09',
      pants: '#1e3a8a',
      visor: '#fbbf24',
    },
  };
  makeTex(scene, 'moto_cruiser', MOTO_SIDE_W, MOTO_SIDE_H, drawMotoCruiserSide);
  makeTex(scene, 'moto_cruiser_front', DIR_W, DIR_H, (ctx, w, h) =>
    drawMotoVertical(ctx, w, h, 'front', cruiserVert)
  );
  makeTex(scene, 'moto_cruiser_back', DIR_W, DIR_H, (ctx, w, h) =>
    drawMotoVertical(ctx, w, h, 'back', cruiserVert)
  );

  const adventureVert = {
    body: '#b45309',
    bodyHi: '#f59e0b',
    bodyShade: '#334155',
    plate: '07' as PlateCode,
    style: 'adventure' as const,
    rider: {
      helmet: '#d97706',
      helmetHi: '#fde68a',
      jacket: '#475569',
      jacketShade: '#1e293b',
      pants: '#334155',
      visor: '#1e293b',
      peak: true,
    },
  };
  makeTex(scene, 'moto_adventure', MOTO_SIDE_W, MOTO_SIDE_H, drawMotoAdventureSide);
  makeTex(scene, 'moto_adventure_front', DIR_W, DIR_H, (ctx, w, h) =>
    drawMotoVertical(ctx, w, h, 'front', adventureVert)
  );
  makeTex(scene, 'moto_adventure_back', DIR_W, DIR_H, (ctx, w, h) =>
    drawMotoVertical(ctx, w, h, 'back', adventureVert)
  );

  const evVert = {
    body: '#2dd4bf',
    bodyHi: '#ffffff',
    bodyShade: '#0d9488',
    plate: '06' as PlateCode,
    style: 'ev' as const,
    rider: {
      helmet: '#f8fafc',
      helmetHi: '#ffffff',
      jacket: '#0d9488',
      jacketShade: '#115e59',
      pants: '#334155',
      visor: '#0284c7',
    },
  };
  makeTex(scene, 'moto_ev', MOTO_SIDE_W, MOTO_SIDE_H, drawMotoEvSide);
  makeTex(scene, 'moto_ev_front', DIR_W, DIR_H, (ctx, w, h) =>
    drawMotoVertical(ctx, w, h, 'front', evVert)
  );
  makeTex(scene, 'moto_ev_back', DIR_W, DIR_H, (ctx, w, h) =>
    drawMotoVertical(ctx, w, h, 'back', evVert)
  );

  // --- C. 4 Heavy Construction / Excavation / Emergency Trucks ---
  makeTex(scene, 'heavy_dump_truck', HEAVY_SIDE_W, HEAVY_SIDE_H, drawDumpTruckSide);
  makeTex(scene, 'heavy_dump_truck_front', DIR_HEAVY_W, DIR_HEAVY_H, (ctx, w, h) =>
    drawDumpTruckVertical(ctx, w, h, 'front')
  );
  makeTex(scene, 'heavy_dump_truck_back', DIR_HEAVY_W, DIR_HEAVY_H, (ctx, w, h) =>
    drawDumpTruckVertical(ctx, w, h, 'back')
  );

  makeTex(scene, 'heavy_concrete_mixer', HEAVY_SIDE_W, HEAVY_SIDE_H, drawConcreteMixerSide);
  makeTex(scene, 'heavy_concrete_mixer_front', DIR_HEAVY_W, DIR_HEAVY_H, (ctx, w, h) =>
    drawConcreteMixerVertical(ctx, w, h, 'front')
  );
  makeTex(scene, 'heavy_concrete_mixer_back', DIR_HEAVY_W, DIR_HEAVY_H, (ctx, w, h) =>
    drawConcreteMixerVertical(ctx, w, h, 'back')
  );

  makeTex(scene, 'heavy_lowbed', HEAVY_SIDE_W, HEAVY_SIDE_H, drawLowbedSide);
  makeTex(scene, 'heavy_lowbed_front', DIR_HEAVY_W, DIR_HEAVY_H, (ctx, w, h) =>
    drawLowbedVertical(ctx, w, h, 'front')
  );
  makeTex(scene, 'heavy_lowbed_back', DIR_HEAVY_W, DIR_HEAVY_H, (ctx, w, h) =>
    drawLowbedVertical(ctx, w, h, 'back')
  );

  makeTex(scene, 'heavy_fire_truck', HEAVY_SIDE_W, HEAVY_SIDE_H, drawFireTruckSide);
  makeTex(scene, 'heavy_fire_truck_front', DIR_HEAVY_W, DIR_HEAVY_H, (ctx, w, h) =>
    drawFireTruckVertical(ctx, w, h, 'front')
  );
  makeTex(scene, 'heavy_fire_truck_back', DIR_HEAVY_W, DIR_HEAVY_H, (ctx, w, h) =>
    drawFireTruckVertical(ctx, w, h, 'back')
  );
}
