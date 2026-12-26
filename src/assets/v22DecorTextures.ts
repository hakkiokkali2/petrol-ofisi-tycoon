import Phaser from 'phaser';

/**
 * Petrol Ofisi Tycoon v22.0 — Hay Day / Cozy Tycoon 2.5D Decorations,
 * Empty Slot Marker, Wayfinding Signs & Shop Preview Renderer.
 *
 * Perspective: ~40 deg Front-Facing Oblique standing diorama with warm
 * sunlit top-left highlights, crisp 1.4-1.8px espresso/slate storybook
 * outlines (#2b241d / #1e293b), grounded soft contact shadows, and warm
 * golden practical night glows (#fde68a / #fbbf24, BlendModes.ADD).
 * ZERO Unicode emojis, ZERO harsh neon.
 */

export const DECOR_TEX_W = 128;
export const DECOR_TEX_H = 128;

export const DECOR_SLOT_EMPTY_W = 84;
export const DECOR_SLOT_EMPTY_H = 56;

export const WAYFINDING_SIGN_W = 124;
export const WAYFINDING_SIGN_H = 110;

export const DECOR_PREVIEW_SIZE = 144;

export type DecorArtId =
  | 'stone_fountain'
  | 'flower_bed'
  | 'park_bench'
  | 'olive_planter'
  | 'flag_trio'
  | 'clock_tower'
  | 'horse_statue'
  | 'gazebo_pergola'
  | 'lantern_post'
  | 'topiary_arch'
  | 'koi_pond'
  | 'cafe_cart';

const ALL_DECOR_IDS: readonly DecorArtId[] = [
  'stone_fountain',
  'flower_bed',
  'park_bench',
  'olive_planter',
  'flag_trio',
  'clock_tower',
  'horse_statue',
  'gazebo_pergola',
  'lantern_post',
  'topiary_arch',
  'koi_pond',
  'cafe_cart',
];

const INK_WARM = '#2b241d';
const INK_SLATE = '#1e293b';

export function getDecorTextureKey(id: DecorArtId, night = false): string {
  return `decor_${id}_${night ? 'night' : 'day'}`;
}

// ============================================================================
// 1. SHARED 2.5D HAY DAY DIORAMA PRIMITIVES
// ============================================================================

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

function drawContactShadow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  alpha = 0.24
): void {
  ctx.save();
  // Outer soft sunlit cast shadow shifted slightly bottom-right
  ctx.fillStyle = `rgba(28, 21, 14, ${(alpha * 0.58).toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(cx + 4, cy + 3, rx * 1.08, ry * 1.08, 0.04, 0, Math.PI * 2);
  ctx.fill();
  // Inner crisp contact occlusion
  ctx.fillStyle = `rgba(26, 19, 13, ${alpha.toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(cx + 1, cy + 1, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawWarmGlow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  coreAlpha = 0.85,
  midAlpha = 0.34,
  tint: 'gold' | 'amber' | 'aqua' = 'gold'
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, ry / Math.max(1, rx));
  const g = ctx.createRadialGradient(0, 0, 0.8, 0, 0, rx);
  if (tint === 'aqua') {
    g.addColorStop(0, `rgba(254, 243, 199, ${coreAlpha.toFixed(3)})`);
    g.addColorStop(0.35, `rgba(125, 211, 252, ${midAlpha.toFixed(3)})`);
    g.addColorStop(0.75, `rgba(251, 191, 36, ${(midAlpha * 0.32).toFixed(3)})`);
    g.addColorStop(1, 'rgba(251, 191, 36, 0)');
  } else if (tint === 'amber') {
    g.addColorStop(0, `rgba(254, 240, 178, ${coreAlpha.toFixed(3)})`);
    g.addColorStop(0.42, `rgba(251, 191, 36, ${midAlpha.toFixed(3)})`);
    g.addColorStop(0.76, `rgba(245, 158, 11, ${(midAlpha * 0.35).toFixed(3)})`);
    g.addColorStop(1, 'rgba(245, 158, 11, 0)');
  } else {
    g.addColorStop(0, `rgba(255, 251, 224, ${coreAlpha.toFixed(3)})`);
    g.addColorStop(0.38, `rgba(253, 230, 138, ${midAlpha.toFixed(3)})`);
    g.addColorStop(0.74, `rgba(251, 191, 36, ${(midAlpha * 0.35).toFixed(3)})`);
    g.addColorStop(1, 'rgba(251, 191, 36, 0)');
  }
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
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
    const sz = 0.9 + rand() * 1.5;
    ctx.fillStyle = colors[Math.floor(rand() * colors.length)];
    ctx.fillRect(gx, gy, sz, sz * (0.7 + rand() * 0.5));
  }
  ctx.restore();
}

function drawShrubCluster(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  palette: readonly [string, string, string, string] = [
    '#2a5d2a',
    '#3d7f36',
    '#5aa346',
    '#7dc25b',
  ]
): void {
  const s = scale;
  const puffs: readonly [number, number, number, string][] = [
    [-7 * s, 2 * s, 6.2 * s, palette[0]],
    [7 * s, 2.2 * s, 6 * s, palette[0]],
    [0, 3 * s, 7 * s, palette[1]],
    [-4.5 * s, -2.2 * s, 5.8 * s, palette[2]],
    [4.5 * s, -1.8 * s, 5.4 * s, palette[1]],
    [-1 * s, -4.5 * s, 5.2 * s, palette[3]],
  ];
  ctx.save();
  ctx.fillStyle = INK_WARM;
  for (const [ox, oy, r] of puffs) {
    ctx.beginPath();
    ctx.arc(cx + ox, cy + oy, r + 1.35, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const [ox, oy, r, col] of puffs) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(cx + ox, cy + oy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Tiny sunlit highlight dots
  ctx.fillStyle = 'rgba(247, 254, 231, 0.45)';
  ctx.beginPath();
  ctx.arc(cx - 2.6 * s, cy - 5.2 * s, 1.8 * s, 0, Math.PI * 2);
  ctx.arc(cx - 5.8 * s, cy - 2.8 * s, 1.3 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBlossom(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  petalColor: string,
  centerColor: string
): void {
  ctx.save();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 0.9;
  ctx.fillStyle = petalColor;
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
    const px = x + Math.cos(a) * r * 0.72;
    const py = y + Math.sin(a) * r * 0.65;
    ctx.beginPath();
    ctx.arc(px, py, r * 0.56, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = centerColor;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGrassTuft(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s = 1
): void {
  ctx.save();
  ctx.strokeStyle = '#3a722d';
  ctx.lineWidth = 1.4 * s;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x - 3 * s, y - 5 * s, x - 5 * s, y - 7 * s);
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + 0.5 * s, y - 6 * s, x + 0.5 * s, y - 8.5 * s);
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + 3.5 * s, y - 4.5 * s, x + 5 * s, y - 6.5 * s);
  ctx.stroke();
  ctx.restore();
}

function drawCobbleApron(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  seed: number
): void {
  const rand = createRng(seed);
  ctx.save();
  drawContactShadow(ctx, cx, cy, rx + 2, ry + 2, 0.22);

  const g = ctx.createLinearGradient(cx, cy - ry, cx, cy + ry);
  g.addColorStop(0, '#e5dccb');
  g.addColorStop(0.6, '#d2c5ae');
  g.addColorStop(1, '#b8a88e');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx - 1, ry - 1, 0, 0, Math.PI * 2);
  ctx.clip();
  // Radial stone joint rings
  ctx.strokeStyle = 'rgba(92, 78, 61, 0.32)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx * 0.68, ry * 0.68, 0, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI * 2) / 12 + 0.14;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * rx * 0.45, cy + Math.sin(a) * ry * 0.45);
    ctx.lineTo(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry);
    ctx.stroke();
  }
  for (let i = 0; i < 24; i++) {
    const px = cx + (rand() - 0.5) * rx * 1.7;
    const py = cy + (rand() - 0.5) * ry * 1.7;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,252,244,0.28)' : 'rgba(96,82,66,0.16)';
    ctx.fillRect(px, py, 2, 1.4);
  }
  ctx.restore();

  ctx.strokeStyle = '#6f6150';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

// ============================================================================
// 2. ALL 12 BESPOKE HAY DAY 2.5D DECORATIONS (128 x 128)
// ============================================================================

// --- 1. STONE FOUNTAIN ---

function drawStoneFountainDay(ctx: CanvasRenderingContext2D): void {
  const cx = 64;
  drawCobbleApron(ctx, cx, 98, 50, 19, 2201);

  // Lower carved limestone basin exterior wall (2.5D oblique cylinder)
  ctx.save();
  const wallG = ctx.createLinearGradient(20, 82, 108, 82);
  wallG.addColorStop(0, '#f3ece0');
  wallG.addColorStop(0.28, '#e6dbc8');
  wallG.addColorStop(0.7, '#cfc0a7');
  wallG.addColorStop(1, '#ae9e85');
  ctx.fillStyle = wallG;
  ctx.beginPath();
  ctx.ellipse(cx, 94, 42, 15.5, 0, 0, Math.PI);
  ctx.lineTo(cx - 42, 79);
  ctx.ellipse(cx, 79, 42, 15.5, 0, Math.PI, 0, true);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Carved stone panel ribs along front wall
  ctx.strokeStyle = 'rgba(96, 82, 66, 0.45)';
  ctx.lineWidth = 1.1;
  for (const ang of [0.35, 0.85, 1.57, 2.29, 2.79]) {
    const px = cx + Math.cos(ang) * 42;
    const pyTop = 79 + Math.sin(ang) * 15.5;
    const pyBot = 94 + Math.sin(ang) * 15.5;
    ctx.beginPath();
    ctx.moveTo(px, pyTop + 1);
    ctx.lineTo(px, pyBot - 1);
    ctx.stroke();
  }

  // Moulded base plinth lip
  ctx.strokeStyle = '#756654';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.ellipse(cx, 94, 43.2, 16.2, 0, 0.08, Math.PI - 0.08);
  ctx.stroke();

  // Upper flat limestone rim
  const rimG = ctx.createLinearGradient(22, 64, 106, 94);
  rimG.addColorStop(0, '#faf5eb');
  rimG.addColorStop(0.55, '#e5dac7');
  rimG.addColorStop(1, '#c8b89f');
  ctx.fillStyle = rimG;
  ctx.beginPath();
  ctx.ellipse(cx, 79, 43, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Recessed sparkling turquoise water basin
  const waterG = ctx.createRadialGradient(cx - 8, 76, 4, cx, 79, 38);
  waterG.addColorStop(0, '#67e8f9');
  waterG.addColorStop(0.45, '#22d3ee');
  waterG.addColorStop(0.82, '#0284c7');
  waterG.addColorStop(1, '#075985');
  ctx.fillStyle = waterG;
  ctx.beginPath();
  ctx.ellipse(cx, 79, 36.5, 12.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#6f6150';
  ctx.lineWidth = 1.3;
  ctx.stroke();

  // Concentric water ripples
  ctx.strokeStyle = 'rgba(236, 254, 255, 0.58)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.ellipse(cx, 79.5, 28, 8.6, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(236, 254, 255, 0.42)';
  ctx.beginPath();
  ctx.ellipse(cx, 79.5, 19, 5.8, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Central carved stone pedestal column
  const colG = ctx.createLinearGradient(54, 54, 74, 54);
  colG.addColorStop(0, '#f5efe3');
  colG.addColorStop(0.5, '#dfd3be');
  colG.addColorStop(1, '#b4a38a');
  ctx.fillStyle = colG;
  ctx.beginPath();
  ctx.moveTo(54, 80);
  ctx.quadraticCurveTo(58, 69, 58, 59);
  ctx.lineTo(70, 59);
  ctx.quadraticCurveTo(70, 69, 74, 80);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Pedestal base ring in water
  ctx.fillStyle = '#e2d7c3';
  ctx.beginPath();
  ctx.ellipse(cx, 80, 12.5, 4.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.3;
  ctx.stroke();

  // Upper tiered scalloped stone bowl
  const bowlG = ctx.createLinearGradient(40, 50, 88, 64);
  bowlG.addColorStop(0, '#f8f2e7');
  bowlG.addColorStop(0.5, '#e2d5bf');
  bowlG.addColorStop(1, '#b8a78e');
  ctx.fillStyle = bowlG;
  ctx.beginPath();
  ctx.moveTo(41, 53);
  ctx.quadraticCurveTo(44, 65, cx, 66);
  ctx.quadraticCurveTo(84, 65, 87, 53);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Upper bowl rim + turquoise water pool
  ctx.fillStyle = '#f4ede0';
  ctx.beginPath();
  ctx.ellipse(cx, 53, 23, 7.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.ellipse(cx, 53, 19.2, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Top finial spire & carved stone urn
  ctx.fillStyle = colG;
  ctx.beginPath();
  ctx.moveTo(59, 53);
  ctx.quadraticCurveTo(60, 44, 59.5, 38);
  ctx.quadraticCurveTo(64, 31, 68.5, 38);
  ctx.quadraticCurveTo(68, 44, 69, 53);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.45;
  ctx.stroke();

  // Brass nozzle tip
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.arc(cx, 33, 2.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // Arching sparkling water jets — top crown sprays
  const drawWaterArc = (
    x0: number,
    y0: number,
    cx1: number,
    cy1: number,
    x1: number,
    y1: number,
    w: number
  ): void => {
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
    ctx.lineWidth = w + 1.5;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cx1, cy1, x1, y1);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(240, 253, 255, 0.92)';
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cx1, cy1, x1, y1);
    ctx.stroke();
  };

  // Crown sprays into upper bowl
  drawWaterArc(cx, 31, cx - 10, 16, cx - 15, 51, 1.5);
  drawWaterArc(cx, 31, cx + 10, 16, cx + 15, 51, 1.5);
  drawWaterArc(cx, 30, cx - 4, 13, cx - 7, 50, 1.2);
  drawWaterArc(cx, 30, cx + 4, 13, cx + 7, 50, 1.2);

  // Cascading spill arcs from upper bowl to lower basin
  drawWaterArc(cx - 21, 55, cx - 28, 63, cx - 26, 78, 1.6);
  drawWaterArc(cx + 21, 55, cx + 28, 63, cx + 26, 78, 1.6);
  drawWaterArc(cx - 12, 58, cx - 15, 67, cx - 14, 81, 1.4);
  drawWaterArc(cx + 12, 58, cx + 15, 67, cx + 14, 81, 1.4);

  // Sparkling splash droplets
  ctx.fillStyle = '#f0fdff';
  const splashes: readonly [number, number, number][] = [
    [cx - 26, 78, 2.2],
    [cx + 26, 78, 2.2],
    [cx - 14, 81, 1.8],
    [cx + 14, 81, 1.8],
    [cx - 15, 51, 1.6],
    [cx + 15, 51, 1.6],
    [cx, 23, 1.8],
  ];
  for (const [sx, sy, sr] of splashes) {
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tiny mossy tufts at stone base
  drawGrassTuft(ctx, 26, 98, 0.72);
  drawGrassTuft(ctx, 102, 97, 0.72);
  ctx.restore();
}

function drawStoneFountainNight(ctx: CanvasRenderingContext2D): void {
  // Subtle warm underwater glow + turquoise-gold basin reflection
  drawWarmGlow(ctx, 64, 79, 44, 18, 0.56, 0.28, 'aqua');
  drawWarmGlow(ctx, 64, 53, 25, 11, 0.52, 0.24, 'aqua');
  drawWarmGlow(ctx, 64, 33, 12, 12, 0.42, 0.16, 'gold');

  // Delicate illuminated water droplets
  ctx.save();
  ctx.fillStyle = 'rgba(254, 243, 199, 0.72)';
  for (const [sx, sy, r] of [
    [38, 78, 2.4],
    [90, 78, 2.4],
    [50, 81, 2],
    [78, 81, 2],
    [64, 25, 1.8],
  ] as const) {
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// --- 2. FLOWER BED ---

function drawFlowerBedDay(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  drawContactShadow(ctx, 64, 98, 49, 17, 0.25);

  // Raised cedar planter box — front face
  const woodFront = ctx.createLinearGradient(18, 75, 110, 102);
  woodFront.addColorStop(0, '#c68247');
  woodFront.addColorStop(0.5, '#a86531');
  woodFront.addColorStop(1, '#854b21');
  ctx.fillStyle = woodFront;
  rrect(ctx, 18, 74, 92, 26, 5);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Horizontal cedar plank grooves on front face
  ctx.strokeStyle = 'rgba(62, 33, 14, 0.55)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(20, 83);
  ctx.lineTo(108, 83);
  ctx.moveTo(20, 91.5);
  ctx.lineTo(108, 91.5);
  ctx.stroke();

  // Vertical mitered corner timber posts & iron corner studs
  for (const px of [18, 101]) {
    const postG = ctx.createLinearGradient(px, 66, px + 9, 66);
    postG.addColorStop(0, '#d39053');
    postG.addColorStop(1, '#8d5125');
    ctx.fillStyle = postG;
    rrect(ctx, px, 64, 9, 37, 2.5);
    ctx.fill();
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Iron bracket accents
    ctx.fillStyle = '#334155';
    ctx.fillRect(px + 2, 75, 5, 2.5);
    ctx.fillRect(px + 2, 92, 5, 2.5);
  }

  // Oblique top cedar rim frame (trapezoid perspective)
  const rimG = ctx.createLinearGradient(16, 52, 112, 76);
  rimG.addColorStop(0, '#dfa062');
  rimG.addColorStop(0.55, '#c48045');
  rimG.addColorStop(1, '#9d5e2d');
  ctx.fillStyle = rimG;
  ctx.beginPath();
  ctx.moveTo(24, 54);
  ctx.lineTo(104, 54);
  ctx.lineTo(112, 75);
  ctx.lineTo(16, 75);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Recessed rich dark garden soil bed
  ctx.fillStyle = '#4a3121';
  ctx.beginPath();
  ctx.moveTo(29, 58);
  ctx.lineTo(99, 58);
  ctx.lineTo(105, 71);
  ctx.lineTo(23, 71);
  ctx.closePath();
  ctx.fill();
  drawSpeckle(ctx, 25, 58, 78, 13, 2202, 48, [
    'rgba(104,70,45,0.45)',
    'rgba(38,23,14,0.5)',
    'rgba(130,92,62,0.3)',
  ]);

  // Lush layered green foliage mounds bursting out of planter
  const leafMounds: readonly [number, number, number, string][] = [
    [35, 62, 11, '#2a5f2a'],
    [51, 59, 13, '#32702f'],
    [66, 58, 13.5, '#3b8034'],
    [82, 60, 12.5, '#2e682c'],
    [94, 63, 10.5, '#275927'],
    [42, 65, 11, '#48933c'],
    [60, 65, 12, '#53a043'],
    [77, 65, 11.5, '#468f3a'],
    [90, 67, 9.5, '#3e8335'],
  ];
  ctx.fillStyle = INK_WARM;
  for (const [lx, ly, lr] of leafMounds) {
    ctx.beginPath();
    ctx.arc(lx, ly, lr + 1.3, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const [lx, ly, lr, col] of leafMounds) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(lx, ly, lr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tulips (tall stemmed cup blossoms in red, gold, and cream)
  const drawTulip = (x: number, y: number, col1: string, col2: string): void => {
    ctx.strokeStyle = '#2d6a2d';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(x, y + 11);
    ctx.quadraticCurveTo(x - 1.5, y + 5, x, y + 1);
    ctx.stroke();

    // Tulip cup
    ctx.fillStyle = col1;
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x - 4.4, y - 3.5);
    ctx.quadraticCurveTo(x - 5, y + 3.5, x, y + 3.8);
    ctx.quadraticCurveTo(x + 5, y + 3.5, x + 4.4, y - 3.5);
    ctx.lineTo(x + 2, y - 1);
    ctx.lineTo(x, y - 5);
    ctx.lineTo(x - 2, y - 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sunlit inner petal highlight
    ctx.fillStyle = col2;
    ctx.beginPath();
    ctx.ellipse(x - 1.1, y - 0.5, 1.5, 2.2, -0.2, 0, Math.PI * 2);
    ctx.fill();
  };

  drawTulip(37, 47, '#dc2626', '#fca5a5');
  drawTulip(48, 43, '#f59e0b', '#fef08a');
  drawTulip(60, 41, '#e11d48', '#fda4af');
  drawTulip(72, 43, '#fef3c7', '#ffffff');
  drawTulip(84, 46, '#dc2626', '#fca5a5');
  drawTulip(54, 51, '#fef9c3', '#ffffff');
  drawTulip(67, 50, '#f59e0b', '#fde047');

  // Marigolds & daisies nestled along front rim
  drawBlossom(ctx, 32, 62, 4.4, '#f59e0b', '#92400e');
  drawBlossom(ctx, 45, 65, 4.6, '#fef9c3', '#f59e0b');
  drawBlossom(ctx, 59, 64, 4.8, '#ef4444', '#fde047');
  drawBlossom(ctx, 74, 65, 4.5, '#fbbf24', '#92400e');
  drawBlossom(ctx, 88, 63, 4.4, '#fef9c3', '#eab308');

  // Trailing ivy draping gracefully over the front cedar rim
  ctx.fillStyle = '#4c963d';
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.1;
  for (const [ix, iy] of [
    [34, 77],
    [37, 81],
    [79, 77],
    [82, 82],
    [85, 78],
  ] as const) {
    ctx.beginPath();
    ctx.ellipse(ix, iy, 3.2, 2.2, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Tiny vintage brass solar garden stake lamp at right corner
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(99, 65);
  ctx.lineTo(99, 49);
  ctx.stroke();
  ctx.fillStyle = '#fef3c7';
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.2;
  rrect(ctx, 95.5, 42, 7, 7, 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.moveTo(94, 42.5);
  ctx.lineTo(99, 38.5);
  ctx.lineTo(104, 42.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  drawGrassTuft(ctx, 16, 101, 0.8);
  drawGrassTuft(ctx, 113, 100, 0.8);
  ctx.restore();
}

function drawFlowerBedNight(ctx: CanvasRenderingContext2D): void {
  drawWarmGlow(ctx, 99, 45, 22, 22, 0.84, 0.34, 'gold');
  drawWarmGlow(ctx, 84, 62, 34, 18, 0.3, 0.14, 'amber');
}

// --- 3. PARK BENCH ---

function drawParkBenchDay(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  // Cozy stone stepping-path pad beneath bench
  drawContactShadow(ctx, 64, 99, 51, 17, 0.22);
  const padG = ctx.createLinearGradient(16, 86, 112, 110);
  padG.addColorStop(0, '#e5ddce');
  padG.addColorStop(1, '#c3b6a0');
  ctx.fillStyle = padG;
  ctx.beginPath();
  ctx.ellipse(64, 98, 49, 15.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#756857';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Flagstone seams on path
  ctx.strokeStyle = 'rgba(100, 88, 72, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(32, 92);
  ctx.lineTo(44, 111);
  ctx.moveTo(64, 83);
  ctx.lineTo(62, 113);
  ctx.moveTo(86, 88);
  ctx.lineTo(96, 108);
  ctx.moveTo(22, 99);
  ctx.lineTo(106, 98);
  ctx.stroke();

  // Cozy little shrub tucked behind left end of bench
  drawShrubCluster(ctx, 25, 86, 0.85);
  drawBlossom(ctx, 22, 83, 2.8, '#fbbf24', '#92400e');

  // Cozy side wrought-iron post lamp standing on right (x=99)
  ctx.fillStyle = '#2d3748';
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.4;
  // Base collar
  ctx.beginPath();
  ctx.moveTo(94, 97);
  ctx.lineTo(96.5, 86);
  ctx.lineTo(101.5, 86);
  ctx.lineTo(104, 97);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Vertical lamp shaft
  ctx.fillStyle = '#334155';
  ctx.fillRect(97.3, 44, 3.4, 43);
  ctx.strokeRect(97.3, 44, 3.4, 43);
  // Decorative ring collar
  ctx.fillStyle = '#475569';
  rrect(ctx, 95.5, 45, 7, 3.2, 1.5);
  ctx.fill();
  ctx.stroke();
  // Hexagonal glass lantern head
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.moveTo(92.5, 31);
  ctx.lineTo(105.5, 31);
  ctx.lineTo(103.5, 44.5);
  ctx.lineTo(94.5, 44.5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  // Inner glass glazing bars
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(99, 31);
  ctx.lineTo(99, 44.5);
  ctx.stroke();
  // Lantern pagoda cap & brass finial
  ctx.fillStyle = '#1f2937';
  ctx.beginPath();
  ctx.moveTo(90.5, 31.5);
  ctx.lineTo(99, 23);
  ctx.lineTo(107.5, 31.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#eab308';
  ctx.beginPath();
  ctx.arc(99, 21.5, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Park Bench — Back wrought-iron frame legs
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(31, 61);
  ctx.lineTo(29, 95);
  ctx.moveTo(85, 61);
  ctx.lineTo(87, 95);
  ctx.stroke();

  // Warm honey-cedar backrest slats (3 horizontal slats)
  for (let i = 0; i < 3; i++) {
    const sy = 59 + i * 7.2;
    const g = ctx.createLinearGradient(28, sy, 88, sy + 5.5);
    g.addColorStop(0, '#dc9b5c');
    g.addColorStop(0.55, '#bd783d');
    g.addColorStop(1, '#9c5d2c');
    ctx.fillStyle = g;
    rrect(ctx, 27, sy, 62, 5.6, 2);
    ctx.fill();
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.35;
    ctx.stroke();
    // Brass carriage bolts
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.arc(32, sy + 2.8, 1, 0, Math.PI * 2);
    ctx.arc(84, sy + 2.8, 1, 0, Math.PI * 2);
    ctx.fill();
  }

  // Warm cedar seat slats (2.5D angled depth)
  const seatG = ctx.createLinearGradient(24, 80, 92, 91);
  seatG.addColorStop(0, '#e4a768');
  seatG.addColorStop(0.6, '#c58043');
  seatG.addColorStop(1, '#9c5b2b');
  ctx.fillStyle = seatG;
  ctx.beginPath();
  ctx.moveTo(27, 81);
  ctx.lineTo(89, 81);
  ctx.lineTo(92, 90);
  ctx.lineTo(24, 90);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Seat slat division lines
  ctx.strokeStyle = 'rgba(62, 32, 12, 0.55)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(25.8, 84.5);
  ctx.lineTo(90.2, 84.5);
  ctx.moveTo(24.8, 87.6);
  ctx.lineTo(91.2, 87.6);
  ctx.stroke();

  // Front bench lip thickness
  ctx.fillStyle = '#8b4e23';
  ctx.fillRect(24, 90, 68, 3.2);
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.3;
  ctx.strokeRect(24, 90, 68, 3.2);

  // Ornate scrolled wrought-iron armrests & cabriole front legs
  const drawBenchArm = (x: number, dir: number): void => {
    ctx.save();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    // Armrest scroll
    ctx.moveTo(x, 68);
    ctx.quadraticCurveTo(x + dir * 2, 74, x + dir * 2, 80);
    ctx.lineTo(x + dir * 4, 86);
    // Front leg
    ctx.lineTo(x + dir * 5, 99);
    ctx.stroke();

    // Inner grey steel highlight
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, 68);
    ctx.quadraticCurveTo(x + dir * 2, 74, x + dir * 2, 80);
    ctx.stroke();

    // Decorative iron scroll curl under seat
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.arc(x + dir * 1.5, 93, 3.4, 0, Math.PI * 1.6);
    ctx.stroke();
    ctx.restore();
  };
  drawBenchArm(28, -1);
  drawBenchArm(88, 1);

  drawGrassTuft(ctx, 109, 100, 0.78);
  ctx.restore();
}

function drawParkBenchNight(ctx: CanvasRenderingContext2D): void {
  // Glowing lantern glass core
  drawWarmGlow(ctx, 99, 37, 26, 26, 0.92, 0.42, 'gold');
  // Soft warm light wash onto bench slats and stone path
  drawWarmGlow(ctx, 74, 86, 44, 22, 0.36, 0.16, 'amber');
}

// --- 4. OLIVE PLANTER ---

function drawOlivePlanterDay(ctx: CanvasRenderingContext2D): void {
  const cx = 64;
  ctx.save();
  drawContactShadow(ctx, cx, 106, 36, 12, 0.26);

  // Stepped travertine plinth base
  const stoneG = ctx.createLinearGradient(36, 76, 92, 106);
  stoneG.addColorStop(0, '#f4ede1');
  stoneG.addColorStop(0.5, '#dfd3be');
  stoneG.addColorStop(1, '#b6a58c');
  ctx.fillStyle = stoneG;
  rrect(ctx, 36, 99, 56, 9, 2.5);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.55;
  ctx.stroke();

  // Tapered sculpted travertine pedestal planter body
  ctx.fillStyle = stoneG;
  ctx.beginPath();
  ctx.moveTo(39, 77);
  ctx.lineTo(89, 77);
  ctx.lineTo(85, 100);
  ctx.lineTo(43, 100);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Carved recessed architectural panel on front of planter
  ctx.fillStyle = 'rgba(130, 114, 94, 0.22)';
  rrect(ctx, 47, 82, 34, 13, 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(92, 78, 62, 0.55)';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // Wide flared cornice rim at planter top
  const rimG = ctx.createLinearGradient(34, 71, 94, 79);
  rimG.addColorStop(0, '#faf5eb');
  rimG.addColorStop(0.6, '#e5dac6');
  rimG.addColorStop(1, '#c0b097');
  ctx.fillStyle = rimG;
  rrect(ctx, 35, 71, 58, 7.5, 2.5);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.55;
  ctx.stroke();

  // Dark Mediterranean soil & rosemary/moss tufts inside rim
  ctx.fillStyle = '#4e3726';
  ctx.beginPath();
  ctx.ellipse(cx, 72.5, 24, 4.4, 0, 0, Math.PI * 2);
  ctx.fill();
  drawShrubCluster(ctx, 49, 71, 0.45, ['#395d36', '#517a48', '#6e9762', '#8db37f']);
  drawShrubCluster(ctx, 79, 71, 0.42, ['#395d36', '#517a48', '#6e9762', '#8db37f']);

  // Picturesque gnarled twisting Mediterranean olive trunk
  const barkG = ctx.createLinearGradient(52, 46, 76, 74);
  barkG.addColorStop(0, '#96806c');
  barkG.addColorStop(0.5, '#715c4a');
  barkG.addColorStop(1, '#4c3c2f');
  ctx.fillStyle = barkG;
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(57, 73);
  ctx.quadraticCurveTo(55, 62, 60, 54);
  ctx.quadraticCurveTo(54, 47, 48, 43);
  ctx.lineTo(52, 40);
  ctx.quadraticCurveTo(59, 45, 63, 49);
  ctx.quadraticCurveTo(66, 43, 74, 39);
  ctx.lineTo(77, 43);
  ctx.quadraticCurveTo(70, 48, 68, 55);
  ctx.quadraticCurveTo(73, 63, 71, 73);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Gnarled bark twist groove lines
  ctx.strokeStyle = 'rgba(42, 31, 22, 0.55)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(61, 71);
  ctx.quadraticCurveTo(64, 62, 62, 53);
  ctx.moveTo(66, 70);
  ctx.quadraticCurveTo(68, 63, 65, 55);
  ctx.stroke();

  // Silvery-green leafy olive tree crown (rich multi-puff Mediterranean canopy)
  const canopyPuffs: readonly [number, number, number, string][] = [
    [40, 39, 13, '#4c6744'],
    [88, 38, 12.5, '#476140'],
    [64, 44, 15, '#537049'],
    [47, 29, 13.5, '#648358'],
    [80, 29, 13, '#5d7c52'],
    [64, 33, 15, '#6e8f60'],
    [54, 21, 12, '#83a474'],
    [73, 22, 11.5, '#7a9b6c'],
    [63, 18, 11, '#9ab88a'],
    [46, 36, 9, '#85a577'],
    [79, 36, 9, '#79996b'],
  ];

  ctx.fillStyle = INK_WARM;
  for (const [ox, oy, r] of canopyPuffs) {
    ctx.beginPath();
    ctx.arc(ox, oy, r + 1.45, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const [ox, oy, r, col] of canopyPuffs) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(ox, oy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Silvery sunlit olive leaf strokes
  ctx.fillStyle = 'rgba(220, 236, 206, 0.52)';
  for (const [lx, ly, ang] of [
    [55, 17, -0.4],
    [65, 15, 0.2],
    [46, 27, -0.6],
    [74, 21, 0.5],
    [58, 28, -0.2],
    [81, 31, 0.4],
  ] as const) {
    ctx.beginPath();
    ctx.ellipse(lx, ly, 4.2, 1.7, ang, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tiny dark-purple and green olives tucked in the foliage
  for (const [ox, oy, col] of [
    [45, 36, '#3f304d'],
    [58, 39, '#65a30d'],
    [71, 34, '#3f304d'],
    [82, 39, '#4d7c0f'],
    [52, 26, '#3f304d'],
    [67, 25, '#65a30d'],
  ] as const) {
    ctx.fillStyle = col;
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.ellipse(ox, oy, 2.1, 2.7, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawOlivePlanterNight(ctx: CanvasRenderingContext2D): void {
  // Subtle warm uplight grazing the travertine planter and lower olive canopy
  drawWarmGlow(ctx, 64, 96, 30, 14, 0.45, 0.18, 'amber');
  drawWarmGlow(ctx, 64, 52, 26, 22, 0.34, 0.14, 'gold');
}

// --- 5. FLAG TRIO ---

function drawFlagTrioDay(ctx: CanvasRenderingContext2D): void {
  const cx = 64;
  ctx.save();
  drawContactShadow(ctx, cx, 103, 44, 15, 0.25);

  // Two-tier octagonal/elliptical travertine ceremonial plinth
  const plinthG = ctx.createLinearGradient(24, 86, 104, 108);
  plinthG.addColorStop(0, '#f4ede0');
  plinthG.addColorStop(0.55, '#ddd1bc');
  plinthG.addColorStop(1, '#b4a38a');

  // Lower step wall
  ctx.fillStyle = plinthG;
  ctx.beginPath();
  ctx.ellipse(cx, 102, 41, 13, 0, 0, Math.PI);
  ctx.lineTo(cx - 41, 95);
  ctx.ellipse(cx, 95, 41, 13, 0, Math.PI, 0, true);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.55;
  ctx.stroke();

  // Lower step top
  ctx.fillStyle = '#efe7d8';
  ctx.beginPath();
  ctx.ellipse(cx, 95, 41, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Upper pedestal step
  ctx.fillStyle = plinthG;
  ctx.beginPath();
  ctx.ellipse(cx, 94, 30, 9.5, 0, 0, Math.PI);
  ctx.lineTo(cx - 30, 86);
  ctx.ellipse(cx, 86, 30, 9.5, 0, Math.PI, 0, true);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#f8f2e6';
  ctx.beginPath();
  ctx.ellipse(cx, 86, 30, 9.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Trim hedge accents flanking plinth
  drawShrubCluster(ctx, 25, 95, 0.62);
  drawShrubCluster(ctx, 103, 95, 0.62);

  // Helper to paint a ceremonial flagpole + gracefully waving cloth flag
  const drawPoleAndFlag = (
    px: number,
    baseY: number,
    topY: number,
    flagW: number,
    flagH: number,
    style: 'crimson' | 'gold' | 'ivory'
  ): void => {
    // Brass socket collar
    ctx.fillStyle = '#ca8a04';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(px, baseY, 4.2, 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Brushed steel tapered flagpole
    const poleG = ctx.createLinearGradient(px - 2, topY, px + 2, topY);
    poleG.addColorStop(0, '#f8fafc');
    poleG.addColorStop(0.55, '#cbd5e1');
    poleG.addColorStop(1, '#64748b');
    ctx.fillStyle = poleG;
    ctx.beginPath();
    ctx.moveTo(px - 2, baseY);
    ctx.lineTo(px - 1.3, topY);
    ctx.lineTo(px + 1.3, topY);
    ctx.lineTo(px + 2, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Golden orb finial
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(px, topY - 2, 2.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Waving flag cloth (sinusoidal billowing curve to the right)
    const fy = topY + 2;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(px + 1.4, fy);
    ctx.bezierCurveTo(
      px + flagW * 0.35,
      fy - 4.5,
      px + flagW * 0.7,
      fy + 4.5,
      px + flagW,
      fy - 1
    );
    ctx.lineTo(px + flagW - 1, fy + flagH - 1);
    ctx.bezierCurveTo(
      px + flagW * 0.7,
      fy + flagH + 4.5,
      px + flagW * 0.35,
      fy + flagH - 4.5,
      px + 1.4,
      fy + flagH
    );
    ctx.closePath();

    const clothG = ctx.createLinearGradient(px, fy, px + flagW, fy);
    if (style === 'crimson') {
      clothG.addColorStop(0, '#dc2626');
      clothG.addColorStop(0.35, '#ef4444');
      clothG.addColorStop(0.68, '#b91c1c');
      clothG.addColorStop(1, '#dc2626');
    } else if (style === 'gold') {
      clothG.addColorStop(0, '#eab308');
      clothG.addColorStop(0.35, '#fde047');
      clothG.addColorStop(0.68, '#ca8a04');
      clothG.addColorStop(1, '#facc15');
    } else {
      clothG.addColorStop(0, '#f8fafc');
      clothG.addColorStop(0.38, '#ffffff');
      clothG.addColorStop(0.7, '#e2e8f0');
      clothG.addColorStop(1, '#f8fafc');
    }
    ctx.fillStyle = clothG;
    ctx.fill();

    // Clip emblem details inside waving flag
    ctx.save();
    ctx.clip();
    if (style === 'crimson') {
      // Clean geometric white crescent & diamond emblem
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(px + flagW * 0.42, fy + flagH * 0.5, 4.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(px + flagW * 0.465, fy + flagH * 0.5, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(px + flagW * 0.62, fy + flagH * 0.5, 1.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (style === 'gold') {
      ctx.fillStyle = '#b91c1c';
      ctx.fillRect(px, fy + flagH * 0.36, flagW + 4, flagH * 0.28);
    } else {
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(px, fy + flagH * 0.2, flagW + 4, flagH * 0.2);
      ctx.fillStyle = '#eab308';
      ctx.fillRect(px, fy + flagH * 0.6, flagW + 4, flagH * 0.2);
    }
    ctx.restore();

    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.35;
    ctx.stroke();
    ctx.restore();
  };

  // Left (gold), Right (ivory), Center tallest (crimson)
  drawPoleAndFlag(42, 87, 29, 25, 15, 'gold');
  drawPoleAndFlag(84, 87, 29, 25, 15, 'ivory');
  drawPoleAndFlag(63, 84, 15, 29, 17, 'crimson');
  ctx.restore();
}

function drawFlagTrioNight(ctx: CanvasRenderingContext2D): void {
  // Ceremonial warm stone-plinth uplights
  drawWarmGlow(ctx, 42, 86, 15, 10, 0.46, 0.2, 'gold');
  drawWarmGlow(ctx, 63, 84, 18, 12, 0.54, 0.24, 'gold');
  drawWarmGlow(ctx, 84, 86, 15, 10, 0.46, 0.2, 'gold');
  drawWarmGlow(ctx, 68, 36, 30, 22, 0.24, 0.1, 'amber');
}

// --- 6. CLOCK TOWER ---

function drawClockTowerDay(ctx: CanvasRenderingContext2D): void {
  const cx = 64;
  ctx.save();
  drawContactShadow(ctx, cx, 108, 36, 12, 0.26);

  // Warm cut-stone gradient
  const stoneBody = ctx.createLinearGradient(42, 48, 86, 48);
  stoneBody.addColorStop(0, '#f5eee1');
  stoneBody.addColorStop(0.52, '#e2d5bf');
  stoneBody.addColorStop(1, '#baa88f');

  // Stepped square limestone base plinth
  ctx.fillStyle = stoneBody;
  rrect(ctx, 35, 101, 58, 9, 2);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.fillStyle = stoneBody;
  rrect(ctx, 40, 88, 48, 14, 2);
  ctx.fill();
  ctx.stroke();

  // Arched wooden entrance doorway on lower plinth
  ctx.fillStyle = '#5c341b';
  ctx.beginPath();
  ctx.moveTo(57, 102);
  ctx.lineTo(57, 94);
  ctx.arc(cx, 94, 7, Math.PI, 0);
  ctx.lineTo(71, 102);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Warm stone arch voussoir ring
  ctx.strokeStyle = '#f8f2e6';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(cx, 94, 8.2, Math.PI, 0);
  ctx.stroke();

  // Tapered cut-stone clock tower shaft
  ctx.fillStyle = stoneBody;
  ctx.beginPath();
  ctx.moveTo(43, 88);
  ctx.lineTo(46, 51);
  ctx.lineTo(82, 51);
  ctx.lineTo(85, 88);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Ashlar stone course lines & corner quoins
  ctx.strokeStyle = 'rgba(104, 90, 72, 0.34)';
  ctx.lineWidth = 0.95;
  for (const sy of [60, 69, 78]) {
    ctx.beginPath();
    ctx.moveTo(45, sy);
    ctx.lineTo(83, sy);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255, 250, 240, 0.45)';
  for (let i = 0; i < 4; i++) {
    const qy = 54 + i * 8.5;
    ctx.fillRect(46, qy, 4.5, 4);
    ctx.fillRect(77.5, qy + 3, 4.5, 4);
  }

  // Narrow arched stone window slit on tower mid-shaft
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.moveTo(61, 77);
  ctx.lineTo(61, 66);
  ctx.arc(cx, 66, 3, Math.PI, 0);
  ctx.lineTo(67, 77);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Carved stone cornice balcony ledge below clock chamber
  ctx.fillStyle = '#efe7d9';
  rrect(ctx, 41, 47.5, 46, 4.5, 1.5);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.45;
  ctx.stroke();

  // Clock chamber pavilion
  ctx.fillStyle = stoneBody;
  rrect(ctx, 44, 29, 40, 19.5, 2);
  ctx.fill();
  ctx.stroke();

  // Ornate brass clock bezel & glowing cream clock dial
  ctx.fillStyle = '#b47d2a';
  ctx.beginPath();
  ctx.arc(cx, 38.8, 10.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  const dialG = ctx.createRadialGradient(cx - 2, 36.5, 1, cx, 38.8, 8.6);
  dialG.addColorStop(0, '#fffef7');
  dialG.addColorStop(0.75, '#fef3c7');
  dialG.addColorStop(1, '#e7d5a8');
  ctx.fillStyle = dialG;
  ctx.beginPath();
  ctx.arc(cx, 38.8, 8.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#78511b';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Hour tick marks
  ctx.strokeStyle = '#2b241d';
  ctx.lineWidth = 1;
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI * 2) / 12;
    const r0 = i % 3 === 0 ? 5.6 : 6.4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, 38.8 + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * 7.5, 38.8 + Math.sin(a) * 7.5);
    ctx.stroke();
  }

  // Clock hands (~10:10 charming display angle)
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1.55;
  ctx.beginPath();
  ctx.moveTo(cx, 38.8);
  ctx.lineTo(cx - 4.2, 36.2); // hour hand
  ctx.moveTo(cx, 38.8);
  ctx.lineTo(cx + 4.8, 35.1); // minute hand
  ctx.stroke();
  ctx.fillStyle = '#b45309';
  ctx.beginPath();
  ctx.arc(cx, 38.8, 1.3, 0, Math.PI * 2);
  ctx.fill();

  // Copper patina spire / Ottoman-inspired ribbed ogee roof
  const copperG = ctx.createLinearGradient(42, 12, 86, 30);
  copperG.addColorStop(0, '#72bba4');
  copperG.addColorStop(0.45, '#4c947f');
  copperG.addColorStop(1, '#2d6355');
  ctx.fillStyle = copperG;
  ctx.beginPath();
  ctx.moveTo(39, 30);
  ctx.quadraticCurveTo(50, 24, 56, 17);
  ctx.quadraticCurveTo(61, 13, cx, 9.5);
  ctx.quadraticCurveTo(67, 13, 72, 17);
  ctx.quadraticCurveTo(78, 24, 89, 30);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Roof ridge ribs
  ctx.strokeStyle = 'rgba(22, 58, 48, 0.5)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx, 10);
  ctx.lineTo(cx, 29.5);
  ctx.moveTo(cx, 11);
  ctx.quadraticCurveTo(54, 22, 48, 29.5);
  ctx.moveTo(cx, 11);
  ctx.quadraticCurveTo(74, 22, 80, 29.5);
  ctx.stroke();

  // Golden finial alem atop copper spire
  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(cx, 10);
  ctx.lineTo(cx, 4.5);
  ctx.stroke();
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(cx, 6.2, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 0.9;
  ctx.stroke();

  // Tiny manicured hedges flanking base
  drawShrubCluster(ctx, 35, 103, 0.55);
  drawShrubCluster(ctx, 93, 103, 0.55);
  ctx.restore();
}

function drawClockTowerNight(ctx: CanvasRenderingContext2D): void {
  // Warm backlit cream clock dial glow
  drawWarmGlow(ctx, 64, 38.8, 22, 22, 0.9, 0.38, 'gold');
  // Subtle warm slit window & doorway glow
  drawWarmGlow(ctx, 64, 71, 10, 12, 0.52, 0.2, 'amber');
  drawWarmGlow(ctx, 64, 96, 16, 13, 0.62, 0.25, 'amber');
}

// --- 7. HORSE STATUE ---

function drawHorseStatueDay(ctx: CanvasRenderingContext2D): void {
  const cx = 64;
  ctx.save();
  drawContactShadow(ctx, cx, 107, 41, 14, 0.27);

  // Stepped travertine & marble monument pedestal
  const marbleG = ctx.createLinearGradient(28, 76, 100, 108);
  marbleG.addColorStop(0, '#f7f3eb');
  marbleG.addColorStop(0.45, '#e5dccd');
  marbleG.addColorStop(0.85, '#c7b9a2');
  marbleG.addColorStop(1, '#a99982');

  // Bottom marble step
  ctx.fillStyle = marbleG;
  rrect(ctx, 27, 99, 74, 10, 2.5);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Middle carved travertine block
  ctx.fillStyle = marbleG;
  rrect(ctx, 35, 81, 58, 19, 2);
  ctx.fill();
  ctx.stroke();

  // Subtle marble veining lines
  ctx.strokeStyle = 'rgba(128, 114, 96, 0.28)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(39, 85);
  ctx.quadraticCurveTo(48, 92, 43, 98);
  ctx.moveTo(85, 83);
  ctx.quadraticCurveTo(79, 91, 88, 97);
  ctx.stroke();

  // Beveled top marble cap
  ctx.fillStyle = '#faf6ee';
  rrect(ctx, 32, 75.5, 64, 6.5, 2);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Recessed polished brass dedication plaque on pedestal front
  const plaqueG = ctx.createLinearGradient(49, 86, 79, 96);
  plaqueG.addColorStop(0, '#f3ce6f');
  plaqueG.addColorStop(0.55, '#c99330');
  plaqueG.addColorStop(1, '#8c6018');
  ctx.fillStyle = plaqueG;
  rrect(ctx, 49, 86, 30, 9.5, 1.8);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  // Etched inscription lines
  ctx.strokeStyle = 'rgba(62, 38, 10, 0.65)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(54, 89.5);
  ctx.lineTo(74, 89.5);
  ctx.moveTo(57, 92.5);
  ctx.lineTo(71, 92.5);
  ctx.stroke();

  // Tiny brass ground uplight pods flanking lower step
  for (const ux of [32, 96]) {
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1.1;
    rrect(ctx, ux - 3, 96, 6, 4, 1.2);
    ctx.fill();
    ctx.stroke();
  }

  // Sculpted bronze rocky plinth plate
  const bronzeG = ctx.createLinearGradient(36, 22, 90, 74);
  bronzeG.addColorStop(0, '#8d6c4d');
  bronzeG.addColorStop(0.38, '#5f4632');
  bronzeG.addColorStop(0.76, '#3d2c1f');
  bronzeG.addColorStop(1, '#2c1f16');

  ctx.fillStyle = '#473426';
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(41, 76);
  ctx.quadraticCurveTo(50, 69, 64, 71);
  ctx.quadraticCurveTo(78, 70, 84, 76);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Noble Dark-Bronze Rearing Horse Sculpture (facing right, rearing upward)
  ctx.save();
  // Flowing bronze tail sweeping behind hindquarters
  ctx.fillStyle = '#493526';
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.55;
  ctx.beginPath();
  ctx.moveTo(47, 52);
  ctx.bezierCurveTo(36, 53, 32, 65, 38, 73);
  ctx.bezierCurveTo(42, 68, 43, 62, 48, 57);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Far hind leg (planted back)
  ctx.fillStyle = '#3b2b1e';
  ctx.beginPath();
  ctx.moveTo(50, 56);
  ctx.lineTo(44, 66);
  ctx.lineTo(46, 74);
  ctx.lineTo(50, 74);
  ctx.lineTo(50, 66);
  ctx.lineTo(55, 58);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Far raised foreleg
  ctx.fillStyle = '#3b2b1e';
  ctx.beginPath();
  ctx.moveTo(70, 42);
  ctx.lineTo(82, 37);
  ctx.lineTo(87, 45);
  ctx.lineTo(83, 47);
  ctx.lineTo(79, 42);
  ctx.lineTo(70, 47);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Main muscular rearing torso, arched neck, head & ears
  ctx.fillStyle = bronzeG;
  ctx.beginPath();
  // Start at croup/hindquarters
  ctx.moveTo(46, 54);
  // Sweeping back rising up to withers
  ctx.quadraticCurveTo(54, 46, 61, 39);
  // Proud arched neck crest
  ctx.bezierCurveTo(63, 29, 69, 21, 75, 20);
  // Sculpted ears
  ctx.lineTo(77, 15.5);
  ctx.lineTo(79.5, 20.5);
  // Noble forehead & tapered muzzle facing right
  ctx.lineTo(87.5, 26.5);
  ctx.quadraticCurveTo(88, 30, 84.5, 30.8);
  ctx.lineTo(77.5, 28.5);
  // Throat latch down to proud chest
  ctx.quadraticCurveTo(75, 35, 76, 44);
  // Deep ribcage / belly sweeping back to flank
  ctx.quadraticCurveTo(68, 55, 58, 59);
  // Near hind thigh down to planted hoof
  ctx.lineTo(56, 67);
  ctx.lineTo(59, 74);
  ctx.lineTo(53.5, 74);
  ctx.lineTo(50.5, 65);
  ctx.quadraticCurveTo(45, 60, 46, 54);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Near dynamic raised foreleg folded proudly
  ctx.fillStyle = '#6c5039';
  ctx.beginPath();
  ctx.moveTo(71, 43);
  ctx.lineTo(84, 44);
  ctx.lineTo(82, 54);
  ctx.lineTo(78, 53);
  ctx.lineTo(79, 47.5);
  ctx.lineTo(68, 49);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Flowing sculpted bronze mane along neck crest
  ctx.strokeStyle = '#2b1e14';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(73, 20.5);
  ctx.quadraticCurveTo(63, 25, 58, 37);
  ctx.stroke();

  // Warm metallic bronze rim highlights (sunlit top-left edge)
  ctx.strokeStyle = 'rgba(229, 198, 147, 0.72)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(49, 52);
  ctx.quadraticCurveTo(56, 45, 62, 39);
  ctx.quadraticCurveTo(65, 28, 74, 21.5);
  ctx.moveTo(74, 44.5);
  ctx.lineTo(82, 45.2);
  ctx.stroke();

  // Subtle antique verdigris patina hints in recessed joints
  ctx.fillStyle = 'rgba(84, 148, 128, 0.34)';
  ctx.beginPath();
  ctx.ellipse(59, 51, 4, 2.2, -0.4, 0, Math.PI * 2);
  ctx.ellipse(69, 36, 2.8, 3.8, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

function drawHorseStatueNight(ctx: CanvasRenderingContext2D): void {
  // Twin warm ground uplight pools grazing pedestal & rearing bronze horse
  drawWarmGlow(ctx, 32, 95, 16, 12, 0.78, 0.32, 'gold');
  drawWarmGlow(ctx, 96, 95, 16, 12, 0.78, 0.32, 'gold');
  drawWarmGlow(ctx, 64, 70, 32, 36, 0.34, 0.16, 'amber');
}

// --- 8. GAZEBO PERGOLA ---

function drawGazeboPergolaDay(ctx: CanvasRenderingContext2D): void {
  const cx = 64;
  ctx.save();
  drawContactShadow(ctx, cx, 102, 48, 17, 0.25);

  // Flagstone patio basepad
  const stoneG = ctx.createLinearGradient(18, 86, 110, 112);
  stoneG.addColorStop(0, '#ebe2d3');
  stoneG.addColorStop(0.55, '#d7cab5');
  stoneG.addColorStop(1, '#bdaea0');
  ctx.fillStyle = stoneG;
  rrect(ctx, 18, 86, 92, 24, 9);
  ctx.fill();
  ctx.strokeStyle = '#736554';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Patio tile joints
  ctx.strokeStyle = 'rgba(100, 88, 72, 0.32)';
  ctx.lineWidth = 1;
  for (const tx of [38, 64, 90]) {
    ctx.beginPath();
    ctx.moveTo(tx, 87);
    ctx.lineTo(tx, 109);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(20, 98);
  ctx.lineTo(108, 98);
  ctx.stroke();

  // Rear timber posts (slightly darker for 2.5D depth)
  ctx.fillStyle = '#7b4722';
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.4;
  ctx.fillRect(34, 38, 6.5, 52);
  ctx.strokeRect(34, 38, 6.5, 52);
  ctx.fillRect(87.5, 38, 6.5, 52);
  ctx.strokeRect(87.5, 38, 6.5, 52);

  // Cozy wooden cafe chairs flanking round bistro table
  const drawChair = (x: number, dir: number): void => {
    ctx.fillStyle = '#a36131';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.25;
    // Backrest
    rrect(ctx, x - 5, 72, 10, 11, 2);
    ctx.fill();
    ctx.stroke();
    // Seat
    rrect(ctx, x - 6 + dir * 1, 82, 12, 4, 1.5);
    ctx.fill();
    ctx.stroke();
    // Legs
    ctx.beginPath();
    ctx.moveTo(x - 4, 86);
    ctx.lineTo(x - 4, 95);
    ctx.moveTo(x + 4, 86);
    ctx.lineTo(x + 4, 95);
    ctx.stroke();
  };
  drawChair(46, 1);
  drawChair(82, -1);

  // Cozy round wooden bistro table in center
  ctx.fillStyle = '#6f3e1d';
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.3;
  ctx.fillRect(62, 83, 4, 13);
  ctx.strokeRect(62, 83, 4, 13);
  ctx.beginPath();
  ctx.ellipse(cx, 96, 8, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const tblG = ctx.createLinearGradient(51, 78, 77, 86);
  tblG.addColorStop(0, '#e3a86b');
  tblG.addColorStop(1, '#b37039');
  ctx.fillStyle = tblG;
  ctx.beginPath();
  ctx.ellipse(cx, 82, 13.5, 5.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Tiny ceramic cup & saucer on table
  ctx.fillStyle = '#fef9c3';
  ctx.beginPath();
  ctx.ellipse(cx - 2, 81, 3.2, 1.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 0.85;
  ctx.stroke();

  // Front sturdy cedar posts with stone footing blocks
  for (const px of [24, 96]) {
    // Stone base block
    ctx.fillStyle = '#dfd4c1';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.4;
    rrect(ctx, px - 1.5, 95, 11, 8, 1.5);
    ctx.fill();
    ctx.stroke();

    // Cedar post
    const pG = ctx.createLinearGradient(px, 38, px + 8, 38);
    pG.addColorStop(0, '#d08c4e');
    pG.addColorStop(0.55, '#ad6832');
    pG.addColorStop(1, '#844b21');
    ctx.fillStyle = pG;
    ctx.fillRect(px, 38, 8, 58);
    ctx.strokeRect(px, 38, 8, 58);

    // Timber diagonal knee braces at top
    ctx.fillStyle = '#9c5b2c';
    ctx.beginPath();
    if (px < 60) {
      ctx.moveTo(px + 8, 51);
      ctx.lineTo(px + 20, 41);
      ctx.lineTo(px + 15, 41);
      ctx.lineTo(px + 8, 46.5);
    } else {
      ctx.moveTo(px, 51);
      ctx.lineTo(px - 12, 41);
      ctx.lineTo(px - 7, 41);
      ctx.lineTo(px, 46.5);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Hanging brass garden lantern suspended from pergola center beam
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(cx, 38);
  ctx.lineTo(cx, 48);
  ctx.stroke();
  ctx.fillStyle = '#fef3c7';
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.3;
  rrect(ctx, cx - 4.5, 49, 9, 10, 2.5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.moveTo(cx - 6, 49.5);
  ctx.lineTo(cx, 45);
  ctx.lineTo(cx + 6, 49.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 2.5D Open-slat Timber & Terracotta-stained Pergola Roof
  // Back main fascia beam
  ctx.fillStyle = '#9a4726';
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.45;
  rrect(ctx, 22, 23, 84, 5.5, 1.5);
  ctx.fill();
  ctx.stroke();

  // Rhythmic sunlit crossbeams (7 angled pergola rafters)
  for (let i = 0; i < 7; i++) {
    const rx = 21 + i * 13.5;
    const rafG = ctx.createLinearGradient(rx, 20, rx + 7, 38);
    rafG.addColorStop(0, '#de824c');
    rafG.addColorStop(0.55, '#bd6132');
    rafG.addColorStop(1, '#8f4420');
    ctx.fillStyle = rafG;
    ctx.beginPath();
    ctx.moveTo(rx + 2, 20);
    ctx.lineTo(rx + 7.5, 20);
    ctx.lineTo(rx + 5.5, 38.5);
    ctx.lineTo(rx, 38.5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.3;
    ctx.stroke();
  }

  // Front bold cedar header beam
  const beamG = ctx.createLinearGradient(14, 34, 114, 42);
  beamG.addColorStop(0, '#d89151');
  beamG.addColorStop(0.55, '#b66d34');
  beamG.addColorStop(1, '#8d4f22');
  ctx.fillStyle = beamG;
  rrect(ctx, 14, 34.5, 100, 7, 2);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Climbing green vines & tiny cream blossoms draping over left post & upper pergola roof
  const vinePuffs: readonly [number, number, number, string][] = [
    [26, 46, 5.5, '#2f6a2e'],
    [29, 36, 7, '#3f8336'],
    [40, 29, 6.5, '#4d963d'],
    [52, 26, 6, '#3f8336'],
    [82, 28, 6.2, '#4d963d'],
    [94, 33, 6.8, '#3a7c33'],
    [100, 44, 5.2, '#2f6a2e'],
    [25, 58, 4.4, '#448a39'],
    [35, 34, 5.5, '#68b24c'],
    [90, 32, 5, '#68b24c'],
  ];
  ctx.fillStyle = INK_WARM;
  for (const [vx, vy, vr] of vinePuffs) {
    ctx.beginPath();
    ctx.arc(vx, vy, vr + 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const [vx, vy, vr, col] of vinePuffs) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(vx, vy, vr, 0, Math.PI * 2);
    ctx.fill();
  }
  drawBlossom(ctx, 32, 34, 2.7, '#fef9c3', '#f59e0b');
  drawBlossom(ctx, 46, 27, 2.5, '#fbcfe8', '#f472b6');
  drawBlossom(ctx, 91, 31, 2.6, '#fef9c3', '#f59e0b');
  drawBlossom(ctx, 26, 55, 2.4, '#fbcfe8', '#f472b6');
  ctx.restore();
}

function drawGazeboPergolaNight(ctx: CanvasRenderingContext2D): void {
  // Warm golden hanging lantern core & halo
  drawWarmGlow(ctx, 64, 54, 26, 26, 0.9, 0.42, 'gold');
  // Cozy warm pool over bistro table, chairs & flagstone floor
  drawWarmGlow(ctx, 64, 88, 42, 20, 0.44, 0.18, 'amber');
}

// --- 9. LANTERN POST ---

function drawLanternPostDay(ctx: CanvasRenderingContext2D): void {
  const cx = 64;
  ctx.save();
  drawCobbleApron(ctx, cx, 106, 28, 10, 2209);

  // Miniature boxwood foliage flanking post base
  drawShrubCluster(ctx, 47, 103, 0.56);
  drawShrubCluster(ctx, 81, 103, 0.56);

  // Vintage fluted cast-iron base plinth
  const ironG = ctx.createLinearGradient(54, 84, 74, 106);
  ironG.addColorStop(0, '#475569');
  ironG.addColorStop(0.5, '#2b3544');
  ironG.addColorStop(1, '#1a222d');
  ctx.fillStyle = ironG;
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(54, 106);
  ctx.lineTo(57.5, 88);
  ctx.lineTo(70.5, 88);
  ctx.lineTo(74, 106);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Moulded base collar ring
  ctx.fillStyle = '#3b4758';
  rrect(ctx, 55, 84.5, 18, 4.5, 2);
  ctx.fill();
  ctx.stroke();

  // Slender tapered wrought-iron shaft
  ctx.fillStyle = ironG;
  ctx.beginPath();
  ctx.moveTo(60.6, 85);
  ctx.lineTo(61.6, 27);
  ctx.lineTo(66.4, 27);
  ctx.lineTo(67.4, 85);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Decorative cast-iron mid-post collar
  ctx.fillStyle = '#475569';
  rrect(ctx, 59, 55, 10, 4, 1.8);
  ctx.fill();
  ctx.stroke();

  // Side wrought-iron scroll bracket + hanging geranium flower basket (mid-right)
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.moveTo(67, 56);
  ctx.quadraticCurveTo(79, 50, 84, 57);
  ctx.stroke();
  // Basket chains
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(83, 57);
  ctx.lineTo(77, 67);
  ctx.moveTo(83, 57);
  ctx.lineTo(89, 67);
  ctx.stroke();
  // Woven terracotta/wicker basket bowl
  ctx.fillStyle = '#a86531';
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(75.5, 67);
  ctx.quadraticCurveTo(83, 78, 90.5, 67);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Lush trailing foliage & pink geraniums in hanging basket
  drawShrubCluster(ctx, 83, 65, 0.56);
  drawBlossom(ctx, 79, 63, 2.9, '#fb7185', '#fef08a');
  drawBlossom(ctx, 86, 62, 2.9, '#f472b6', '#fef08a');
  drawBlossom(ctx, 83, 66, 2.6, '#fda4af', '#fef08a');

  // Symmetrical vintage wrought-iron S-scroll double arms at top
  const drawScrollArm = (dir: -1 | 1): void => {
    const gx = cx + dir * 26;
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(cx + dir * 2, 41);
    ctx.bezierCurveTo(
      cx + dir * 13,
      41,
      cx + dir * 16,
      27,
      gx,
      36
    );
    ctx.stroke();

    // Inner decorative filigree curl
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx + dir * 2, 47);
    ctx.quadraticCurveTo(cx + dir * 14, 45, cx + dir * 16, 37);
    ctx.stroke();

    // Brass globe socket cup
    ctx.fillStyle = '#b47d2a';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(gx - 5, 37);
    ctx.lineTo(gx + 5, 37);
    ctx.lineTo(gx + 3.2, 42);
    ctx.lineTo(gx - 3.2, 42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Ribbed vintage milk-glass street globe
    const globeG = ctx.createRadialGradient(gx - 2.5, 25.5, 1.5, gx, 28, 10);
    globeG.addColorStop(0, '#fffef7');
    globeG.addColorStop(0.65, '#fef3c7');
    globeG.addColorStop(1, '#e7cfa0');
    ctx.fillStyle = globeG;
    ctx.beginPath();
    ctx.arc(gx, 28.5, 9.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1.45;
    ctx.stroke();

    // Delicate iron crown band & brass cap on globe
    ctx.fillStyle = '#2b3544';
    ctx.beginPath();
    ctx.ellipse(gx, 19.6, 5.2, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.arc(gx, 17, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  };

  drawScrollArm(-1);
  drawScrollArm(1);

  // Central decorative post finial spire
  ctx.fillStyle = '#2b3544';
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(60, 28);
  ctx.lineTo(cx, 13);
  ctx.lineTo(68, 28);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#eab308';
  ctx.beginPath();
  ctx.arc(cx, 12.5, 2.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawLanternPostNight(ctx: CanvasRenderingContext2D): void {
  // Vivid double golden street-globe halos
  drawWarmGlow(ctx, 38, 28.5, 29, 29, 0.94, 0.45, 'gold');
  drawWarmGlow(ctx, 90, 28.5, 29, 29, 0.94, 0.45, 'gold');
  // Warm golden pool falling onto cobblestone collar below
  drawWarmGlow(ctx, 64, 102, 42, 16, 0.42, 0.18, 'amber');
}

// --- 10. TOPIARY ARCH ---

function drawTopiaryArchDay(ctx: CanvasRenderingContext2D): void {
  const cx = 64;
  ctx.save();
  drawContactShadow(ctx, cx, 102, 49, 16, 0.25);

  // Curving stepping-stone path running through the arch
  const stones: readonly [number, number, number, number][] = [
    [64, 88, 12, 4.5],
    [62, 98, 15, 5.5],
    [65, 108, 17, 5.5],
  ];
  for (const [sx, sy, rx, ry] of stones) {
    ctx.fillStyle = '#dfd5c3';
    ctx.strokeStyle = '#746655';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(sx, sy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Inner dark recessed arch soffit (gives deep 2.5D thickness)
  ctx.fillStyle = '#1b4523';
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(31, 98);
  ctx.lineTo(31, 58);
  ctx.arc(cx, 58, 33, Math.PI, 0);
  ctx.lineTo(97, 98);
  ctx.lineTo(86, 98);
  ctx.lineTo(86, 60);
  ctx.arc(cx, 60, 22, 0, Math.PI, true);
  ctx.lineTo(42, 98);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Sculpted rounded emerald hedge arch made of layered botanical leaf puffs
  const archPuffs: { x: number; y: number; r: number; col: string }[] = [];
  // Base left & right pillar puffs
  for (let i = 0; i < 4; i++) {
    const py = 93 - i * 10;
    archPuffs.push({ x: 25, y: py, r: 10.5, col: i % 2 === 0 ? '#2b642e' : '#397b36' });
    archPuffs.push({ x: 34, y: py - 2, r: 9.5, col: '#4a913e' });
    archPuffs.push({ x: 103, y: py, r: 10.5, col: i % 2 === 0 ? '#275b2b' : '#347133' });
    archPuffs.push({ x: 94, y: py - 2, r: 9.5, col: '#3e8438' });
  }
  // Curved upper archway puffs
  const steps = 11;
  for (let i = 0; i <= steps; i++) {
    const a = Math.PI + (i * Math.PI) / steps;
    const ox = cx + Math.cos(a) * 39;
    const oy = 59 + Math.sin(a) * 38;
    const shade =
      i < 4 ? '#559e44' : i < 7 ? '#6cb64e' : i < 9 ? '#48903d' : '#367834';
    archPuffs.push({ x: ox, y: oy, r: 11.2, col: shade });
    // Inner sunlit crown layer
    const ix = cx + Math.cos(a) * 31;
    const iy = 58 + Math.sin(a) * 30;
    archPuffs.push({ x: ix, y: iy, r: 8.6, col: i < 6 ? '#76bf56' : '#539c43' });
  }

  // Storybook espresso silhouette backing
  ctx.fillStyle = INK_WARM;
  for (const p of archPuffs) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r + 1.45, 0, Math.PI * 2);
    ctx.fill();
  }
  // Layered green fills
  for (const p of archPuffs) {
    ctx.fillStyle = p.col;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sunlit emerald rim highlights along top-left arch curve
  ctx.fillStyle = 'rgba(217, 249, 157, 0.42)';
  for (const [hx, hy, hr] of [
    [39, 31, 4.2],
    [51, 22, 4.5],
    [64, 19, 4.2],
    [29, 46, 3.6],
  ] as const) {
    ctx.beginPath();
    ctx.arc(hx, hy, hr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft pink & cream climbing roses blooming across the emerald arch
  const roses: readonly [number, number, number, string, string][] = [
    [27, 84, 3.8, '#f472b6', '#fef08a'],
    [33, 68, 3.6, '#fef3c7', '#f59e0b'],
    [28, 52, 4.0, '#fb7185', '#fef9c3'],
    [39, 35, 4.1, '#fbcfe8', '#f472b6'],
    [52, 25, 4.2, '#f472b6', '#fef3c7'],
    [65, 22, 4.3, '#fef9c3', '#f59e0b'],
    [78, 26, 4.0, '#fb7185', '#fef9c3'],
    [90, 37, 4.0, '#fbcfe8', '#f472b6'],
    [98, 54, 3.8, '#fef3c7', '#f59e0b'],
    [95, 72, 3.8, '#f472b6', '#fef08a'],
    [101, 86, 3.6, '#fb7185', '#fef9c3'],
    [45, 29, 3.2, '#fef9c3', '#eab308'],
    [83, 31, 3.2, '#f472b6', '#fef08a'],
  ];
  for (const [rx, ry, rr, pCol, cCol] of roses) {
    drawBlossom(ctx, rx, ry, rr, pCol, cCol);
  }

  // Ground meadow tufts at base pillars
  drawGrassTuft(ctx, 18, 100, 0.85);
  drawGrassTuft(ctx, 110, 100, 0.85);
  ctx.restore();
}

function drawTopiaryArchNight(ctx: CanvasRenderingContext2D): void {
  // Warm golden fairy-light twinkles woven along the archway
  const lights: readonly [number, number][] = [
    [31, 76],
    [30, 56],
    [38, 38],
    [51, 26],
    [64, 22],
    [77, 26],
    [90, 38],
    [98, 56],
    [97, 76],
  ];
  for (const [lx, ly] of lights) {
    drawWarmGlow(ctx, lx, ly, 10, 10, 0.78, 0.3, 'gold');
  }
  drawWarmGlow(ctx, 64, 96, 26, 12, 0.28, 0.12, 'amber');
}

// --- 11. KOI POND ---

function drawKoiPondDay(ctx: CanvasRenderingContext2D): void {
  const cx = 64;
  ctx.save();
  drawContactShadow(ctx, cx, 86, 54, 27, 0.24);

  // Tranquil ornamental pond water basin (kidney-oval)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(16, 78);
  ctx.bezierCurveTo(15, 56, 44, 48, 66, 52);
  ctx.bezierCurveTo(92, 50, 114, 62, 112, 82);
  ctx.bezierCurveTo(110, 104, 82, 112, 58, 108);
  ctx.bezierCurveTo(32, 110, 16, 98, 16, 78);
  ctx.closePath();

  const waterG = ctx.createRadialGradient(54, 76, 6, 62, 80, 52);
  waterG.addColorStop(0, '#38bdf8');
  waterG.addColorStop(0.5, '#0284c7');
  waterG.addColorStop(0.88, '#0e7490');
  waterG.addColorStop(1, '#164e63');
  ctx.fillStyle = waterG;
  ctx.fill();

  ctx.save();
  ctx.clip();

  // Soft underwater stone-edge shadow
  ctx.strokeStyle = 'rgba(15, 45, 62, 0.45)';
  ctx.lineWidth = 6;
  ctx.stroke();

  // Gentle water ripple rings
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.38)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.ellipse(42, 84, 15, 5.5, -0.1, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(72, 92, 12, 4.5, 0.1, 0, Math.PI * 2);
  ctx.stroke();

  // 3 graceful orange-and-white koi silhouettes swimming beneath surface
  const drawKoi = (kx: number, ky: number, ang: number, scale: number): void => {
    ctx.save();
    ctx.translate(kx, ky);
    ctx.rotate(ang);
    ctx.scale(scale, scale);
    // Tail fin
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.lineTo(-12, -3.8);
    ctx.quadraticCurveTo(-9.5, 0, -12, 3.8);
    ctx.closePath();
    ctx.fill();
    // Pectoral fins
    ctx.fillStyle = 'rgba(255, 247, 237, 0.78)';
    ctx.beginPath();
    ctx.ellipse(1, -3.5, 2.8, 1.3, -0.6, 0, Math.PI * 2);
    ctx.ellipse(1, 3.5, 2.8, 1.3, 0.6, 0, Math.PI * 2);
    ctx.fill();
    // Sleek koi body
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.ellipse(0, 0, 7.2, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
    // White calico patch
    ctx.fillStyle = '#fff7ed';
    ctx.beginPath();
    ctx.ellipse(2.2, -0.4, 2.6, 1.6, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  drawKoi(43, 84, -0.35, 1.05);
  drawKoi(71, 93, 2.55, 0.95);
  drawKoi(54, 69, 0.42, 0.85);

  // Floating notched emerald lily pads + pale pink water lotus
  const drawLilyPad = (lx: number, ly: number, rx: number, ry: number, notchAng: number): void => {
    ctx.fillStyle = '#38853a';
    ctx.strokeStyle = '#1b4320';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.ellipse(lx, ly, rx, ry, 0, notchAng + 0.35, notchAng + Math.PI * 2 - 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(163, 230, 53, 0.28)';
    ctx.beginPath();
    ctx.ellipse(lx - rx * 0.2, ly - ry * 0.2, rx * 0.45, ry * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
  };

  drawLilyPad(30, 76, 8.5, 4.8, 0.4);
  drawLilyPad(39, 96, 7.2, 4.2, 2.1);
  drawLilyPad(88, 92, 8.2, 4.6, 3.6);
  drawLilyPad(27, 89, 6.2, 3.6, -0.5);
  // Blooming water lotus on front-left lily pad
  drawBlossom(ctx, 30, 74.5, 3.6, '#fbcfe8', '#fde047');
  ctx.restore();
  ctx.restore();

  // Natural smooth river-stone border encircling the pond
  const stones: readonly [number, number, number, number, string][] = [
    [22, 65, 8.5, 5.8, '#b5a894'],
    [35, 56, 9.5, 6, '#c7bba7'],
    [51, 52, 9.5, 5.5, '#a89b87'],
    [66, 51, 8.5, 5.2, '#bfb39f'],
    [16, 78, 8, 6.2, '#a39683'],
    [18, 92, 8.8, 6, '#c5b8a4'],
    [31, 104, 10, 5.8, '#b3a591'],
    [48, 108, 10.5, 5.8, '#cbc0ac'],
    [66, 109, 10, 5.6, '#a99c89'],
    [84, 106, 10, 5.8, '#c2b5a1'],
    [100, 99, 9.5, 5.8, '#b2a490'],
    [110, 86, 8.2, 6, '#c7bba7'],
    [107, 72, 8.5, 5.6, '#a69986'],
  ];
  for (const [sx, sy, rx, ry, col] of stones) {
    ctx.fillStyle = col;
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.ellipse(sx, sy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Sunlit pebble highlight
    ctx.fillStyle = 'rgba(255, 251, 240, 0.38)';
    ctx.beginPath();
    ctx.ellipse(sx - rx * 0.25, sy - ry * 0.28, rx * 0.45, ry * 0.35, -0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ornamental marsh reeds & tiny moss tuft on upper-left pond bank
  ctx.strokeStyle = '#366e2f';
  ctx.lineWidth = 1.7;
  for (const [rx, ry, h] of [
    [21, 62, 18],
    [25, 60, 22],
    [29, 59, 16],
  ] as const) {
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.quadraticCurveTo(rx - 2, ry - h * 0.55, rx + 1, ry - h);
    ctx.stroke();
    // Cattail head
    ctx.fillStyle = '#6b4226';
    rrect(ctx, rx - 0.8, ry - h - 2, 3, 6, 1.4);
    ctx.fill();
  }

  // Charming Arched Cedar Wooden Footbridge spanning upper-right of pond
  ctx.save();
  // Bridge shadow on water
  ctx.fillStyle = 'rgba(12, 42, 58, 0.34)';
  ctx.beginPath();
  ctx.ellipse(78, 76, 26, 7.5, 0.14, 0, Math.PI * 2);
  ctx.fill();

  // Rear bridge handrail
  ctx.strokeStyle = '#7c431f';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(51, 56);
  ctx.quadraticCurveTo(79, 36, 102, 62);
  ctx.stroke();

  // Arched cedar bridge deck
  const deckG = ctx.createLinearGradient(50, 50, 104, 72);
  deckG.addColorStop(0, '#d89251');
  deckG.addColorStop(0.55, '#b66d35');
  deckG.addColorStop(1, '#8c4c21');
  ctx.fillStyle = deckG;
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(49, 64);
  ctx.quadraticCurveTo(78, 44, 103, 71);
  ctx.lineTo(97, 77);
  ctx.quadraticCurveTo(75, 53, 55, 70);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Individual slatted cedar deck plank seams
  ctx.strokeStyle = 'rgba(60, 30, 12, 0.55)';
  ctx.lineWidth = 1;
  for (let i = 1; i <= 7; i++) {
    const t = i / 8;
    const xTop = (1 - t) * (1 - t) * 49 + 2 * (1 - t) * t * 78 + t * t * 103;
    const yTop = (1 - t) * (1 - t) * 64 + 2 * (1 - t) * t * 44 + t * t * 71;
    const xBot = (1 - t) * (1 - t) * 55 + 2 * (1 - t) * t * 75 + t * t * 97;
    const yBot = (1 - t) * (1 - t) * 70 + 2 * (1 - t) * t * 53 + t * t * 77;
    ctx.beginPath();
    ctx.moveTo(xTop, yTop);
    ctx.lineTo(xBot, yBot);
    ctx.stroke();
  }

  // Front vertical bridge balusters & posts
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.8;
  for (const [bx, by0, by1] of [
    [54, 71, 58],
    [66, 62, 49],
    [79, 59, 46],
    [91, 66, 53],
    [98, 76, 62],
  ] as const) {
    ctx.beginPath();
    ctx.moveTo(bx, by0);
    ctx.lineTo(bx, by1);
    ctx.stroke();
  }

  // Front curved cedar handrail
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.moveTo(52, 59);
  ctx.quadraticCurveTo(76, 40, 100, 63);
  ctx.stroke();
  ctx.strokeStyle = '#cf8646';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Cozy Japanese-style wooden post lantern at bridgehead (x=99, y=54)
  ctx.fillStyle = '#fef3c7';
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.2;
  rrect(ctx, 94.5, 51, 8, 8.5, 1.5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#6f3e1d';
  ctx.beginPath();
  ctx.moveTo(92, 51.5);
  ctx.lineTo(98.5, 46);
  ctx.lineTo(105, 51.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.restore();
}

function drawKoiPondNight(ctx: CanvasRenderingContext2D): void {
  // Warm golden bridgehead post lantern glow
  drawWarmGlow(ctx, 98.5, 55, 24, 24, 0.9, 0.4, 'gold');
  // Gentle golden lantern reflection dancing on the pond water
  drawWarmGlow(ctx, 84, 86, 30, 14, 0.44, 0.2, 'amber');
  drawWarmGlow(ctx, 50, 82, 22, 10, 0.22, 0.1, 'aqua');
}

// --- 12. CAFE CART ---

function drawCafeCartDay(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  drawContactShadow(ctx, 64, 106, 47, 14, 0.26);

  // Rear wheel glimpse & metal kickstand on right
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(86, 92);
  ctx.lineTo(90, 106);
  ctx.moveTo(86, 106);
  ctx.lineTo(94, 106);
  ctx.stroke();

  // Vintage curved wooden push-handle on left
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 4.4;
  ctx.beginPath();
  ctx.moveTo(28, 72);
  ctx.quadraticCurveTo(18, 71, 15, 63);
  ctx.stroke();
  ctx.strokeStyle = '#c47c41';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.fillStyle = '#7c431f';
  ctx.beginPath();
  ctx.arc(14.5, 62.5, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // Canopy support posts (rear left & right, then front)
  ctx.fillStyle = '#e7decb';
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.3;
  ctx.fillRect(30, 44, 3.6, 24);
  ctx.strokeRect(30, 44, 3.6, 24);
  ctx.fillRect(92, 44, 3.6, 24);
  ctx.strokeRect(92, 44, 3.6, 24);

  // Countertop treats: Glass lemonade dispenser jar & ice-cream tubs
  // Lemonade dispenser jar (left-center)
  ctx.fillStyle = '#fde047';
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.25;
  rrect(ctx, 41, 51, 12, 14, 3.5);
  ctx.fill();
  ctx.stroke();
  // Citrus slice inside jar + glass shine
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.arc(46.5, 59, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.fillRect(43, 53, 2.2, 9);
  // Jar lid
  ctx.fillStyle = '#b45309';
  rrect(ctx, 43, 49, 8, 2.8, 1);
  ctx.fill();
  ctx.stroke();

  // Vintage pastel ice-cream scoop tubs & cone rack (right-center)
  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.2;
  rrect(ctx, 60, 56, 24, 9, 2);
  ctx.fill();
  ctx.stroke();
  // Strawberry, vanilla & pistachio scoop domes peeking out
  const scoops: readonly [number, string][] = [
    [65, '#f472b6'],
    [72, '#fef9c3'],
    [79, '#86efac'],
  ];
  for (const [sx, sCol] of scoops) {
    ctx.fillStyle = sCol;
    ctx.beginPath();
    ctx.arc(sx, 56, 3.6, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
  }

  // Hanging Edison bulb under canopy center
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(64, 42);
  ctx.lineTo(64, 49);
  ctx.stroke();
  ctx.fillStyle = '#fef3c7';
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(64, 51, 3.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Vintage Cream & Honey-Oak Cart Body
  const bodyG = ctx.createLinearGradient(28, 65, 98, 96);
  bodyG.addColorStop(0, '#fcf6ea');
  bodyG.addColorStop(0.6, '#efe3ce');
  bodyG.addColorStop(1, '#d8c6a8');
  ctx.fillStyle = bodyG;
  rrect(ctx, 28, 65, 70, 29, 3.5);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Vertical beadboard wainscot grooves
  ctx.strokeStyle = 'rgba(128, 108, 84, 0.38)';
  ctx.lineWidth = 0.95;
  for (let bx = 36; bx < 94; bx += 7) {
    ctx.beginPath();
    ctx.moveTo(bx, 68);
    ctx.lineTo(bx, 91);
    ctx.stroke();
  }

  // Warm honey-oak countertop overhang & lower skirt trim
  const oakG = ctx.createLinearGradient(24, 62, 102, 68);
  oakG.addColorStop(0, '#d89452');
  oakG.addColorStop(1, '#9e5d2a');
  ctx.fillStyle = oakG;
  rrect(ctx, 24, 62.5, 78, 5.5, 2);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#9c5b2b';
  rrect(ctx, 27, 90, 72, 4.5, 1.5);
  ctx.fill();
  ctx.stroke();

  // Little slate menu chalkboard plaque on front right of cart
  ctx.fillStyle = '#24303e';
  rrect(ctx, 64, 71, 27, 15, 2);
  ctx.fill();
  ctx.strokeStyle = '#a46431';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 7.5px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('KAFE', 77.5, 78.8);

  // Scalloped Crimson-and-Cream Striped Fabric Awning Canopy
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(27, 25);
  ctx.lineTo(100, 25);
  ctx.lineTo(107, 42);
  ctx.lineTo(20, 42);
  ctx.closePath();
  ctx.fillStyle = '#fef9ec';
  ctx.fill();

  // Clip 7 alternating crimson & cream stripes inside awning roof
  ctx.save();
  ctx.clip();
  const stripeCount = 7;
  const sw = 87 / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    if (i % 2 === 0) {
      ctx.fillStyle = '#c81e1e';
      ctx.beginPath();
      ctx.moveTo(27 + i * (73 / stripeCount), 24);
      ctx.lineTo(27 + (i + 1) * (73 / stripeCount), 24);
      ctx.lineTo(20 + (i + 1) * sw, 43);
      ctx.lineTo(20 + i * sw, 43);
      ctx.closePath();
      ctx.fill();
    }
  }
  // Warm sunlit sheen along awning ridge
  const sheenG = ctx.createLinearGradient(0, 25, 0, 42);
  sheenG.addColorStop(0, 'rgba(255, 252, 240, 0.3)');
  sheenG.addColorStop(1, 'rgba(30, 15, 10, 0.14)');
  ctx.fillStyle = sheenG;
  ctx.fillRect(18, 24, 92, 19);
  ctx.restore();

  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Scalloped hanging valance flaps along front awning edge
  for (let i = 0; i < stripeCount; i++) {
    const vx = 20 + i * sw;
    ctx.fillStyle = i % 2 === 0 ? '#b91c1c' : '#fef3c7';
    ctx.beginPath();
    ctx.moveTo(vx, 42);
    ctx.lineTo(vx + sw, 42);
    ctx.arc(vx + sw * 0.5, 42.5, sw * 0.5, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.3;
    ctx.stroke();
  }
  ctx.restore();

  // Vintage Large Spoked Wooden Carriage Wheel (foreground left)
  const wx = 44;
  const wy = 95;
  const wr = 14.5;
  ctx.save();
  // Dark iron outer tire & warm oak rim
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.arc(wx, wy, wr, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#b9783e';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(wx, wy, wr - 1.5, 0, Math.PI * 2);
  ctx.stroke();

  // 8 wooden wheel spokes
  ctx.strokeStyle = '#7c431f';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI * 2) / 8;
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.lineTo(wx + Math.cos(a) * (wr - 2), wy + Math.sin(a) * (wr - 2));
    ctx.stroke();
  }
  // Brass axle hubcap
  ctx.fillStyle = '#eab308';
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.arc(wx, wy, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.restore();
}

function drawCafeCartNight(ctx: CanvasRenderingContext2D): void {
  // Warm Edison hanging bulb under striped canopy
  drawWarmGlow(ctx, 64, 51, 25, 22, 0.92, 0.42, 'gold');
  // Inviting warm counter & cart-front glow
  drawWarmGlow(ctx, 64, 68, 34, 18, 0.38, 0.16, 'amber');
}

// ============================================================================
// 3. EMPTY DECOR PLOT MARKER (84 x 56) & WAYFINDING ROAD SIGNS (124 x 110)
// ============================================================================

function drawDecorSlotEmpty(ctx: CanvasRenderingContext2D, w: number, _h: number): void {
  const cx = w / 2;
  const cy = 35;
  ctx.save();

  // Soft sunlit meadow pad tint
  const padG = ctx.createRadialGradient(cx, cy, 4, cx, cy, 36);
  padG.addColorStop(0, 'rgba(254, 249, 195, 0.24)');
  padG.addColorStop(0.75, 'rgba(134, 200, 76, 0.14)');
  padG.addColorStop(1, 'rgba(134, 200, 76, 0)');
  ctx.fillStyle = padG;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 36, 15.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Dashed inviting meadow ring (crisp shadow + warm ivory-sage dashes)
  ctx.save();
  ctx.setLineDash([6, 4.5]);
  ctx.strokeStyle = 'rgba(43, 36, 29, 0.34)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 1, 33.5, 13.5, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(254, 249, 215, 0.85)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 33.5, 13.5, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Contact shadow under wooden garden stake
  ctx.fillStyle = 'rgba(28, 21, 14, 0.26)';
  ctx.beginPath();
  ctx.ellipse(cx + 2, cy + 1, 8.5, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Charming 2.5D wooden plot stake post
  const postG = ctx.createLinearGradient(cx - 2.5, 16, cx + 2.5, 36);
  postG.addColorStop(0, '#cf8a4c');
  postG.addColorStop(1, '#8c5124');
  ctx.fillStyle = postG;
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.4;
  rrect(ctx, cx - 2.5, 19, 5, 16.5, 1.5);
  ctx.fill();
  ctx.stroke();

  // Small slanted wooden plaque tag at top of stake
  const tagG = ctx.createLinearGradient(cx - 11, 10, cx + 11, 23);
  tagG.addColorStop(0, '#f5e6cc');
  tagG.addColorStop(1, '#d9ba8c');
  ctx.fillStyle = tagG;
  rrect(ctx, cx - 10.5, 11, 21, 12, 3);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.45;
  ctx.stroke();

  // Crisp subtle '+' symbol carved in warm espresso ink
  ctx.strokeStyle = '#6f4221';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 3.6, 17);
  ctx.lineTo(cx + 3.6, 17);
  ctx.moveTo(cx, 13.4);
  ctx.lineTo(cx, 20.6);
  ctx.stroke();

  // Tiny meadow grass blades around base of stake
  drawGrassTuft(ctx, cx - 7, cy + 2, 0.65);
  drawGrassTuft(ctx, cx + 7.5, cy + 1.5, 0.6);
  ctx.restore();
}

function drawDirectionalPlaque(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  dir: 'left' | 'right',
  fillTop: string,
  fillBot: string,
  borderCol: string,
  text: string,
  textCol: string
): void {
  const tip = 10;
  ctx.save();

  const buildArrowPath = (oy: number): void => {
    ctx.beginPath();
    if (dir === 'right') {
      ctx.moveTo(x + 2, y + oy);
      ctx.lineTo(x + w - tip, y + oy);
      ctx.lineTo(x + w, y + oy + h / 2);
      ctx.lineTo(x + w - tip, y + oy + h);
      ctx.lineTo(x + 2, y + oy + h);
      ctx.quadraticCurveTo(x, y + oy + h, x, y + oy + h - 2);
      ctx.lineTo(x, y + oy + 2);
      ctx.quadraticCurveTo(x, y + oy, x + 2, y + oy);
    } else {
      ctx.moveTo(x + tip, y + oy);
      ctx.lineTo(x + w - 2, y + oy);
      ctx.quadraticCurveTo(x + w, y + oy, x + w, y + oy + 2);
      ctx.lineTo(x + w, y + oy + h - 2);
      ctx.quadraticCurveTo(x + w, y + oy + h, x + w - 2, y + oy + h);
      ctx.lineTo(x + tip, y + oy + h);
      ctx.lineTo(x, y + oy + h / 2);
    }
    ctx.closePath();
  };

  // Subtle drop shadow + 2.5D bottom edge thickness
  ctx.fillStyle = 'rgba(26, 20, 14, 0.28)';
  buildArrowPath(3.2);
  ctx.fill();

  ctx.fillStyle = '#3b2b1d';
  buildArrowPath(2.1);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Main arrow face
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, fillTop);
  g.addColorStop(1, fillBot);
  ctx.fillStyle = g;
  buildArrowPath(0);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Inner crisp decorative trim line
  ctx.save();
  ctx.strokeStyle = borderCol;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  if (dir === 'right') {
    ctx.moveTo(x + 3.5, y + 3);
    ctx.lineTo(x + w - tip - 1, y + 3);
    ctx.lineTo(x + w - 4, y + h / 2);
    ctx.lineTo(x + w - tip - 1, y + h - 3);
    ctx.lineTo(x + 3.5, y + h - 3);
    ctx.closePath();
  } else {
    ctx.moveTo(x + tip + 1, y + 3);
    ctx.lineTo(x + w - 3.5, y + 3);
    ctx.lineTo(x + w - 3.5, y + h - 3);
    ctx.lineTo(x + tip + 1, y + h - 3);
    ctx.lineTo(x + 4, y + h / 2);
    ctx.closePath();
  }
  ctx.stroke();
  ctx.restore();

  // Clean legible wayfinding label
  ctx.fillStyle = textCol;
  ctx.font = 'bold 10.5px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const textCx = dir === 'right' ? x + (w - tip) * 0.5 + 1.5 : x + tip + (w - tip) * 0.5 - 1.5;
  ctx.fillText(text, textCx, y + h * 0.52);

  // Small iron mounting bolts near center post
  ctx.fillStyle = '#334155';
  const boltX = dir === 'right' ? x + 8 : x + w - 8;
  ctx.beginPath();
  ctx.arc(boltX, y + 5.2, 1.2, 0, Math.PI * 2);
  ctx.arc(boltX, y + h - 5.2, 1.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawWayfindingEntrance(ctx: CanvasRenderingContext2D, w: number, _h: number): void {
  const cx = w / 2;
  ctx.save();
  drawContactShadow(ctx, cx, 98, 30, 10, 0.25);

  // Small cobblestone-and-grass collar at post base
  ctx.fillStyle = '#d8ccb7';
  ctx.strokeStyle = '#736554';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.ellipse(cx, 97, 22, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Steel footing collar & sturdy square cedar timber highway post
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.4;
  rrect(ctx, cx - 7, 87, 14, 11, 2);
  ctx.fill();
  ctx.stroke();

  const postG = ctx.createLinearGradient(cx - 5, 14, cx + 5, 14);
  postG.addColorStop(0, '#d59152');
  postG.addColorStop(0.55, '#ad6832');
  postG.addColorStop(1, '#82491f');
  ctx.fillStyle = postG;
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.55;
  ctx.fillRect(cx - 5, 15, 10, 74);
  ctx.strokeRect(cx - 5, 15, 10, 74);

  // Chamfered steel-and-copper weather cap at post top
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.moveTo(cx - 7.5, 16);
  ctx.lineTo(cx, 9);
  ctx.lineTo(cx + 7.5, 16);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.45;
  ctx.stroke();

  // Stacked 2.5D directional arrow plaques: OTOYOL, YIKAMA, MARKET
  drawDirectionalPlaque(
    ctx,
    38,
    21,
    78,
    18,
    'right',
    '#16a34a',
    '#15803d',
    'rgba(240, 253, 244, 0.72)',
    'OTOYOL',
    '#ffffff'
  );
  drawDirectionalPlaque(
    ctx,
    8,
    43,
    78,
    18,
    'left',
    '#e08a24',
    '#b86214',
    'rgba(254, 243, 199, 0.75)',
    'YIKAMA',
    '#fffef5'
  );
  drawDirectionalPlaque(
    ctx,
    36,
    65,
    78,
    18,
    'right',
    '#dc2626',
    '#991b1b',
    'rgba(254, 242, 242, 0.75)',
    'MARKET',
    '#ffffff'
  );

  // Charming tiny shrub & golden wildflowers at base
  drawShrubCluster(ctx, cx - 15, 95, 0.68);
  drawBlossom(ctx, cx - 18, 92, 2.5, '#fbbf24', '#92400e');
  drawBlossom(ctx, cx - 12, 95, 2.3, '#fef3c7', '#f59e0b');
  drawGrassTuft(ctx, cx + 17, 99, 0.78);
  ctx.restore();
}

function drawWayfindingPlaza(ctx: CanvasRenderingContext2D, w: number, _h: number): void {
  const cx = w / 2;
  ctx.save();
  drawContactShadow(ctx, cx, 99, 32, 10, 0.26);

  // Carved travertine stone base pedestal
  const stoneG = ctx.createLinearGradient(cx - 22, 84, cx + 22, 102);
  stoneG.addColorStop(0, '#f5eee1');
  stoneG.addColorStop(0.55, '#dfd2bc');
  stoneG.addColorStop(1, '#b8a78e');
  ctx.fillStyle = stoneG;
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.5;
  rrect(ctx, cx - 22, 93, 44, 8.5, 2.5);
  ctx.fill();
  ctx.stroke();

  rrect(ctx, cx - 15, 84, 30, 10, 2);
  ctx.fill();
  ctx.stroke();

  // Warm walnut & stone composite sign pillar
  const pillarG = ctx.createLinearGradient(cx - 6, 16, cx + 6, 16);
  pillarG.addColorStop(0, '#9a5b2c');
  pillarG.addColorStop(0.55, '#78421d');
  pillarG.addColorStop(1, '#582f14');
  ctx.fillStyle = pillarG;
  ctx.fillRect(cx - 5.5, 16, 11, 69);
  ctx.strokeRect(cx - 5.5, 16, 11, 69);

  // Warm terracotta-and-brass architectural top cap
  const capG = ctx.createLinearGradient(cx - 10, 8, cx + 10, 18);
  capG.addColorStop(0, '#e37b4b');
  capG.addColorStop(0.6, '#c2572e');
  capG.addColorStop(1, '#8f391b');
  ctx.fillStyle = capG;
  ctx.beginPath();
  ctx.moveTo(cx - 10.5, 18);
  ctx.lineTo(cx, 8.5);
  ctx.lineTo(cx + 10.5, 18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Brass top finial bead
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(cx, 7.2, 2.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // Stacked refined plaza directional plaques: MOTEL, DİNER, HELİPORT
  drawDirectionalPlaque(
    ctx,
    9,
    22,
    78,
    18,
    'left',
    '#924c22',
    '#6d3515',
    'rgba(254, 243, 199, 0.72)',
    'MOTEL',
    '#fef3c7'
  );
  drawDirectionalPlaque(
    ctx,
    37,
    44,
    78,
    18,
    'right',
    '#c82828',
    '#991b1b',
    'rgba(254, 243, 199, 0.76)',
    'D\u0130NER',
    '#ffffff'
  );
  drawDirectionalPlaque(
    ctx,
    8,
    66,
    80,
    18,
    'left',
    '#25476f',
    '#1b3352',
    'rgba(253, 230, 138, 0.72)',
    'HEL\u0130PORT',
    '#fef9c3'
  );

  // Manicured boxwood shrubs flanking travertine base
  drawShrubCluster(ctx, cx - 21, 95, 0.56);
  drawShrubCluster(ctx, cx + 21, 95, 0.56);
  ctx.restore();
}

// ============================================================================
// 4. PAINTER DISPATCH MAP, TEXTURE GENERATOR & MEMOIZED SHOP PREVIEW RENDERER
// ============================================================================

const DECOR_DAY_PAINTERS: Record<DecorArtId, (ctx: CanvasRenderingContext2D) => void> = {
  stone_fountain: drawStoneFountainDay,
  flower_bed: drawFlowerBedDay,
  park_bench: drawParkBenchDay,
  olive_planter: drawOlivePlanterDay,
  flag_trio: drawFlagTrioDay,
  clock_tower: drawClockTowerDay,
  horse_statue: drawHorseStatueDay,
  gazebo_pergola: drawGazeboPergolaDay,
  lantern_post: drawLanternPostDay,
  topiary_arch: drawTopiaryArchDay,
  koi_pond: drawKoiPondDay,
  cafe_cart: drawCafeCartDay,
};

const DECOR_NIGHT_PAINTERS: Record<DecorArtId, (ctx: CanvasRenderingContext2D) => void> = {
  stone_fountain: drawStoneFountainNight,
  flower_bed: drawFlowerBedNight,
  park_bench: drawParkBenchNight,
  olive_planter: drawOlivePlanterNight,
  flag_trio: drawFlagTrioNight,
  clock_tower: drawClockTowerNight,
  horse_statue: drawHorseStatueNight,
  gazebo_pergola: drawGazeboPergolaNight,
  lantern_post: drawLanternPostNight,
  topiary_arch: drawTopiaryArchNight,
  koi_pond: drawKoiPondNight,
  cafe_cart: drawCafeCartNight,
};

export function generateV22DecorTextures(scene: Phaser.Scene): void {
  for (const id of ALL_DECOR_IDS) {
    makeTex(scene, getDecorTextureKey(id, false), DECOR_TEX_W, DECOR_TEX_H, (ctx) => {
      DECOR_DAY_PAINTERS[id](ctx);
    });
    makeTex(scene, getDecorTextureKey(id, true), DECOR_TEX_W, DECOR_TEX_H, (ctx) => {
      DECOR_NIGHT_PAINTERS[id](ctx);
    });
  }

  makeTex(
    scene,
    'decor_slot_empty',
    DECOR_SLOT_EMPTY_W,
    DECOR_SLOT_EMPTY_H,
    drawDecorSlotEmpty
  );

  makeTex(
    scene,
    'sign_wayfinding_entrance',
    WAYFINDING_SIGN_W,
    WAYFINDING_SIGN_H,
    drawWayfindingEntrance
  );

  makeTex(
    scene,
    'sign_wayfinding_plaza',
    WAYFINDING_SIGN_W,
    WAYFINDING_SIGN_H,
    drawWayfindingPlaza
  );
}

const previewDataUrlCache = new Map<DecorArtId, string>();

export function getDecorationPreviewDataUrl(id: DecorArtId): string {
  const cached = previewDataUrlCache.get(id);
  if (cached !== undefined) return cached;

  if (typeof document === 'undefined') return '';

  const canvas = document.createElement('canvas');
  canvas.width = DECOR_PREVIEW_SIZE;
  canvas.height = DECOR_PREVIEW_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Soft sunlit studio meadow pedestal backdrop
  const meadowG = ctx.createRadialGradient(72, 112, 8, 72, 112, 58);
  meadowG.addColorStop(0, 'rgba(134, 196, 82, 0.34)');
  meadowG.addColorStop(0.55, 'rgba(104, 166, 62, 0.16)');
  meadowG.addColorStop(1, 'rgba(104, 166, 62, 0)');
  ctx.fillStyle = meadowG;
  ctx.beginPath();
  ctx.ellipse(72, 112, 58, 22, 0, 0, Math.PI * 2);
  ctx.fill();

  // Warm soft sunlit top backdrop aura
  const auraG = ctx.createRadialGradient(72, 64, 6, 72, 64, 62);
  auraG.addColorStop(0, 'rgba(255, 251, 235, 0.45)');
  auraG.addColorStop(1, 'rgba(255, 251, 235, 0)');
  ctx.fillStyle = auraG;
  ctx.beginPath();
  ctx.arc(72, 64, 62, 0, Math.PI * 2);
  ctx.fill();

  // Render the exact 128x128 hand-painted 2.5D decoration centered cleanly
  ctx.save();
  ctx.translate(8, 8);
  DECOR_DAY_PAINTERS[id](ctx);
  ctx.restore();

  const dataUrl = canvas.toDataURL('image/png');
  previewDataUrlCache.set(id, dataUrl);
  return dataUrl;
}
