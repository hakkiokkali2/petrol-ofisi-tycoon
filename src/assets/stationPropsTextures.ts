import Phaser from 'phaser';

export const TANK_PAD_TEX_W = 196;
export const TANK_PAD_TEX_H = 296;
export const PUMP_TEX_W = 112;
export const PUMP_TEX_H = 224;
export const PUMP_HORIZ_TEX_W = 240;
export const PUMP_HORIZ_TEX_H = 68;
export const TIR_BAY_TEX_W = 280;
export const TIR_BAY_TEX_H = 72;
export const TOTEM_TEX_W = 220;
export const TOTEM_TEX_H = 160;
export const COMFORT_SIGN_TEX_W = 220;
export const COMFORT_SIGN_TEX_H = 104;
export const CANOPY_SIGN_TEX_W = 460;
export const CANOPY_SIGN_TEX_H = 56;
export const AIR_WATER_TEX_W = 112;
export const AIR_WATER_TEX_H = 92;
export const GIFT_BOX_TEX_W = 96;
export const GIFT_BOX_TEX_H = 96;

// Cozy Storybook Hay Day 2.5D Oblique Outline & Material Palette
const OUTLINE_DARK = '#27201c';
const OUTLINE_STEEL = '#1f2937';
const OUTLINE_WARM = '#3f2210';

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
  dx = 5,
  dy = 6,
  strength = 1
): void {
  ctx.save();
  ctx.fillStyle = `rgba(28, 22, 18, ${(0.14 * strength).toFixed(3)})`;
  rrect(ctx, x + dx, y + dy, w, h, r + 2);
  ctx.fill();
  ctx.fillStyle = `rgba(28, 22, 18, ${(0.22 * strength).toFixed(3)})`;
  rrect(ctx, x + Math.max(1.5, dx * 0.42), y + Math.max(2, dy * 0.45), w, h, r);
  ctx.fill();
  ctx.restore();
}

function drawConcreteAggregate(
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
  for (let i = 0; i < count; i++) {
    const gx = x + rand() * w;
    const gy = y + rand() * h;
    const size = 1 + rand() * 1.8;
    ctx.fillStyle = colors[Math.floor(rand() * colors.length)];
    ctx.fillRect(gx, gy, size, size * (0.7 + rand() * 0.5));
  }
  ctx.strokeStyle = 'rgba(255, 252, 245, 0.12)';
  ctx.lineWidth = 0.7;
  for (let sy = y + 4; sy < y + h - 3; sy += 6) {
    ctx.beginPath();
    ctx.moveTo(x + 2, sy);
    ctx.lineTo(x + w - 2, sy + (rand() - 0.5) * 1.1);
    ctx.stroke();
  }
  ctx.restore();
}

function drawGlassReflection(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  alpha = 0.2
): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = `rgba(255, 253, 245, ${alpha})`;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.12, y);
  ctx.lineTo(x + w * 0.3, y);
  ctx.lineTo(x + w * 0.06, y + h);
  ctx.lineTo(x - w * 0.08, y + h);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = `rgba(255, 253, 245, ${(alpha * 0.5).toFixed(3)})`;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.4, y);
  ctx.lineTo(x + w * 0.47, y);
  ctx.lineTo(x + w * 0.23, y + h);
  ctx.lineTo(x + w * 0.16, y + h);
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
  g.addColorStop(0.52, midColor);
  g.addColorStop(1, 'rgba(255, 244, 204, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHexBolt(ctx: CanvasRenderingContext2D, x: number, y: number, r = 1.8): void {
  ctx.save();
  ctx.fillStyle = 'rgba(28, 22, 18, 0.42)';
  ctx.beginPath();
  ctx.arc(x + 0.5, y + 0.6, r + 0.45, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#d6dde6';
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 - Math.PI / 6;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.beginPath();
  ctx.arc(x - r * 0.25, y - r * 0.25, r * 0.34, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Draws a raised 3/4 front-facing oblique sunlit concrete island / plinth slab
 * with a visible front vertical skirt wall, soft SE cast shadow, aggregate grain,
 * and crisp storybook espresso/slate outline.
 */
function drawObliqueConcreteSlab(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  topH: number,
  skirtH: number,
  r: number,
  seed: number,
  options?: {
    muted?: boolean;
    hazardEnds?: 'none' | 'horizontal' | 'vertical';
    hazardColor?: string;
    insetDeck?: boolean;
  }
): void {
  const muted = options?.muted ?? false;
  const hazardEnds = options?.hazardEnds ?? 'none';
  const hazardColor = options?.hazardColor ?? '#eab308';
  const insetDeck = options?.insetDeck ?? true;
  const totalH = topH + skirtH;

  // 1. Soft directional bottom-right ground shadow
  drawMultiLayerShadow(ctx, x, y + 2, w, totalH - 1, r, 5, 6, muted ? 0.75 : 1.0);

  // 2. Front vertical 3D curb skirt face (warm shaded limestone concrete)
  const skirtGrad = ctx.createLinearGradient(x, y + topH - r, x, y + totalH);
  if (muted) {
    skirtGrad.addColorStop(0, '#a39c92');
    skirtGrad.addColorStop(1, '#7c756c');
  } else {
    skirtGrad.addColorStop(0, '#b9b0a1');
    skirtGrad.addColorStop(0.55, '#9b9182');
    skirtGrad.addColorStop(1, '#7e7568');
  }
  ctx.fillStyle = skirtGrad;
  rrect(ctx, x, y + 2, w, totalH - 2, r);
  ctx.fill();

  // Optional yellow/amber & charcoal hazard stripe painted along visible front/end curb skirt
  if (hazardEnds !== 'none') {
    ctx.save();
    rrect(ctx, x, y + 2, w, totalH - 2, r);
    ctx.clip();
    ctx.fillStyle = hazardColor;
    if (hazardEnds === 'horizontal') {
      const bandW = Math.min(28, w * 0.14);
      ctx.fillRect(x, y, bandW, totalH);
      ctx.fillRect(x + w - bandW, y, bandW, totalH);
      ctx.fillStyle = '#262320';
      for (let sx = x - 14; sx < x + bandW + 10; sx += 11) {
        ctx.beginPath();
        ctx.moveTo(sx, y);
        ctx.lineTo(sx + 5.5, y);
        ctx.lineTo(sx - 3, y + totalH);
        ctx.lineTo(sx - 8.5, y + totalH);
        ctx.closePath();
        ctx.fill();
      }
      for (let sx = x + w - bandW - 8; sx < x + w + 14; sx += 11) {
        ctx.beginPath();
        ctx.moveTo(sx, y);
        ctx.lineTo(sx + 5.5, y);
        ctx.lineTo(sx - 3, y + totalH);
        ctx.lineTo(sx - 8.5, y + totalH);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      const bandH = Math.min(24, topH * 0.16);
      ctx.fillRect(x, y, w, bandH);
      ctx.fillRect(x, y + totalH - bandH - skirtH * 0.4, w, bandH + skirtH);
      ctx.fillStyle = '#262320';
      for (let sx = x - 18; sx < x + w + 18; sx += 13) {
        ctx.beginPath();
        ctx.moveTo(sx, y);
        ctx.lineTo(sx + 6, y);
        ctx.lineTo(sx - 4, y + bandH);
        ctx.lineTo(sx - 10, y + bandH);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(sx, y + totalH - bandH - skirtH * 0.4);
        ctx.lineTo(sx + 6, y + totalH - bandH - skirtH * 0.4);
        ctx.lineTo(sx - 4, y + totalH);
        ctx.lineTo(sx - 10, y + totalH);
        ctx.closePath();
        ctx.fill();
      }
    }
    // Shade the front vertical wall slightly over the hazard stripes for 3D depth
    ctx.fillStyle = 'rgba(28, 22, 18, 0.22)';
    ctx.fillRect(x, y + topH - 2, w, skirtH + 4);
    ctx.restore();
  }

  // 3. Sunlit top concrete deck face
  const topGrad = ctx.createLinearGradient(x, y, x + w * 0.3, y + topH);
  if (muted) {
    topGrad.addColorStop(0, '#dcd6cc');
    topGrad.addColorStop(0.6, '#cbc3b7');
    topGrad.addColorStop(1, '#b8afa2');
  } else {
    topGrad.addColorStop(0, '#f0ebe2');
    topGrad.addColorStop(0.55, '#dfd7ca');
    topGrad.addColorStop(1, '#ccc3b4');
  }
  ctx.fillStyle = topGrad;
  rrect(ctx, x, y, w, topH, r);
  ctx.fill();

  // Inner brushed concrete deck recess
  if (insetDeck && w > 24 && topH > 18) {
    const pad = 4.5;
    const inX = x + pad;
    const inY = y + pad;
    const inW = w - pad * 2;
    const inH = topH - pad * 2;
    const inR = Math.max(2, r - 3);

    const deckGrad = ctx.createLinearGradient(inX, inY, inX, inY + inH);
    if (muted) {
      deckGrad.addColorStop(0, '#d2cbc0');
      deckGrad.addColorStop(1, '#beb6aa');
    } else {
      deckGrad.addColorStop(0, '#e6dfd4');
      deckGrad.addColorStop(0.55, '#d8d0c2');
      deckGrad.addColorStop(1, '#c7beb0');
    }
    ctx.fillStyle = deckGrad;
    rrect(ctx, inX, inY, inW, inH, inR);
    ctx.fill();

    ctx.save();
    rrect(ctx, inX, inY, inW, inH, inR);
    ctx.clip();
    drawConcreteAggregate(ctx, inX, inY, inW, inH, seed, Math.min(340, Math.round((inW * inH) / 95)), [
      'rgba(104, 94, 80, 0.14)',
      'rgba(74, 65, 56, 0.1)',
      'rgba(255, 252, 245, 0.28)',
      'rgba(148, 138, 124, 0.15)',
    ]);
    // Subtle top inset bevel shadow
    ctx.fillStyle = 'rgba(42, 34, 26, 0.08)';
    ctx.fillRect(inX, inY, inW, 2.2);
    ctx.restore();

    ctx.strokeStyle = 'rgba(92, 82, 70, 0.34)';
    ctx.lineWidth = 0.9;
    rrect(ctx, inX, inY, inW, inH, inR);
    ctx.stroke();
  }

  // Crisp top-edge sunlit rim catchlight separating top deck from front skirt
  ctx.strokeStyle = 'rgba(255, 252, 245, 0.72)';
  ctx.lineWidth = 1.2;
  rrect(ctx, x + 1, y + 1, w - 2, topH - 2, Math.max(1, r - 1));
  ctx.stroke();

  // Subtle crease along front lip of top deck
  ctx.strokeStyle = 'rgba(68, 58, 48, 0.38)';
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.moveTo(x + r * 0.6, y + topH);
  ctx.lineTo(x + w - r * 0.6, y + topH);
  ctx.stroke();

  // Storybook dark espresso-slate outer silhouette outline
  ctx.strokeStyle = OUTLINE_DARK;
  ctx.lineWidth = 1.5;
  rrect(ctx, x, y, w, totalH, r);
  ctx.stroke();
}

/**
 * Draws a charming standing 3/4 front-facing oblique cylindrical safety bollard post
 * anchored on a steel baseplate with real vertical height & diagonal SE shadow.
 */
function drawUprightBollard(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  radius = 4.2,
  height = 13,
  variant: 'yellow' | 'steel' = 'yellow'
): void {
  ctx.save();

  // Diagonal ground cast shadow toward SE
  ctx.fillStyle = 'rgba(28, 22, 18, 0.3)';
  ctx.beginPath();
  ctx.moveTo(cx - radius * 0.7, baseY);
  ctx.lineTo(cx + radius * 0.8, baseY - 1.5);
  ctx.lineTo(cx + radius * 1.9 + height * 0.35, baseY + height * 0.28);
  ctx.lineTo(cx + radius * 0.5 + height * 0.3, baseY + height * 0.36);
  ctx.closePath();
  ctx.fill();

  // Bolted steel floor collar plate
  ctx.fillStyle = '#475569';
  ctx.strokeStyle = OUTLINE_STEEL;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.ellipse(cx, baseY, radius + 2.2, radius * 0.62 + 1.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const topY = baseY - height;

  // Vertical shaded cylindrical shaft
  const shaftGrad = ctx.createLinearGradient(cx - radius, 0, cx + radius, 0);
  if (variant === 'yellow') {
    shaftGrad.addColorStop(0, '#fef08a');
    shaftGrad.addColorStop(0.35, '#facc15');
    shaftGrad.addColorStop(0.75, '#ca8a04');
    shaftGrad.addColorStop(1, '#854d0e');
  } else {
    shaftGrad.addColorStop(0, '#f8fafc');
    shaftGrad.addColorStop(0.35, '#cbd5e1');
    shaftGrad.addColorStop(0.75, '#94a3b8');
    shaftGrad.addColorStop(1, '#475569');
  }

  ctx.beginPath();
  ctx.moveTo(cx - radius, topY);
  ctx.lineTo(cx - radius, baseY - 0.5);
  ctx.ellipse(cx, baseY - 0.5, radius, radius * 0.52, 0, Math.PI, 0, true);
  ctx.lineTo(cx + radius, topY);
  ctx.ellipse(cx, topY, radius, radius * 0.52, 0, 0, Math.PI * 2);
  ctx.closePath();
  ctx.fillStyle = shaftGrad;
  ctx.fill();

  // High-contrast warning stripe band around shaft
  ctx.save();
  ctx.clip();
  ctx.fillStyle = variant === 'yellow' ? '#1e293b' : '#d97706';
  ctx.fillRect(cx - radius - 1, topY + height * 0.26, radius * 2 + 2, Math.max(2.6, height * 0.22));
  if (variant === 'yellow' && height >= 11) {
    ctx.fillRect(cx - radius - 1, topY + height * 0.62, radius * 2 + 2, Math.max(2.2, height * 0.18));
  }
  // Vertical specular highlight along left side of post
  ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
  ctx.fillRect(cx - radius * 0.65, topY, radius * 0.42, height);
  ctx.restore();

  // Domed top cap
  const capGrad = ctx.createRadialGradient(
    cx - radius * 0.3,
    topY - radius * 0.2,
    0.5,
    cx,
    topY,
    radius * 1.15
  );
  if (variant === 'yellow') {
    capGrad.addColorStop(0, '#fef9c3');
    capGrad.addColorStop(0.6, '#facc15');
    capGrad.addColorStop(1, '#a16207');
  } else {
    capGrad.addColorStop(0, '#ffffff');
    capGrad.addColorStop(0.6, '#cbd5e1');
    capGrad.addColorStop(1, '#64748b');
  }
  ctx.fillStyle = capGrad;
  ctx.beginPath();
  ctx.ellipse(cx, topY, radius, radius * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();

  // Crisp storybook outline around upright bollard silhouette
  ctx.strokeStyle = OUTLINE_STEEL;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(cx - radius, topY);
  ctx.lineTo(cx - radius, baseY - 0.5);
  ctx.ellipse(cx, baseY - 0.5, radius, radius * 0.52, 0, Math.PI, 0, true);
  ctx.lineTo(cx + radius, topY);
  ctx.ellipse(cx, topY, radius, radius * 0.55, 0, 0, Math.PI, true);
  ctx.closePath();
  ctx.stroke();

  ctx.restore();
}

/**
 * Draws a charming upright 3/4 standing traffic cone.
 */
function drawUprightTrafficCone(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  scale = 1
): void {
  ctx.save();
  const bw = 13 * scale;
  const bh = 6.5 * scale;
  const h = 15 * scale;

  // Cast ground shadow
  ctx.fillStyle = 'rgba(28, 22, 18, 0.28)';
  ctx.beginPath();
  ctx.ellipse(cx + 3 * scale, baseY + 1.5 * scale, bw * 0.65, bh * 0.55, 0.15, 0, Math.PI * 2);
  ctx.fill();

  // Weighted dark rubber square base (3/4 oblique)
  ctx.fillStyle = '#334155';
  rrect(ctx, cx - bw / 2, baseY - bh / 2, bw, bh, 2 * scale);
  ctx.fill();
  ctx.strokeStyle = OUTLINE_STEEL;
  ctx.lineWidth = 1.15;
  ctx.stroke();

  // Tapered orange cone body
  const coneGrad = ctx.createLinearGradient(cx - 5 * scale, baseY - h, cx + 5 * scale, baseY);
  coneGrad.addColorStop(0, '#fdba74');
  coneGrad.addColorStop(0.35, '#f97316');
  coneGrad.addColorStop(0.85, '#ea580c');
  coneGrad.addColorStop(1, '#9a3412');

  ctx.beginPath();
  ctx.moveTo(cx - 5.2 * scale, baseY - 1 * scale);
  ctx.lineTo(cx - 1.6 * scale, baseY - h);
  ctx.lineTo(cx + 1.6 * scale, baseY - h);
  ctx.lineTo(cx + 5.2 * scale, baseY - 1 * scale);
  ctx.closePath();
  ctx.fillStyle = coneGrad;
  ctx.fill();

  // White reflective collar stripe clipped to cone
  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(cx - 6 * scale, baseY - h * 0.62, 12 * scale, h * 0.24);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.fillRect(cx - 4.5 * scale, baseY - h, 2.2 * scale, h);
  ctx.restore();

  // Crisp storybook outline
  ctx.strokeStyle = OUTLINE_DARK;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(cx - 5.2 * scale, baseY - 1 * scale);
  ctx.lineTo(cx - 1.6 * scale, baseY - h);
  ctx.lineTo(cx + 1.6 * scale, baseY - h);
  ctx.lineTo(cx + 5.2 * scale, baseY - 1 * scale);
  ctx.closePath();
  ctx.stroke();

  ctx.restore();
}

/**
 * Draws a tidy 3/4 oblique standing wooden & orange construction sawhorse barrier
 * (cozy storybook style, neat and inviting on locked islands).
 */
function drawWoodenBarrier(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  w = 42,
  h = 19
): void {
  ctx.save();
  const x = cx - w / 2;
  const topY = baseY - h;

  // Ground shadow under sawhorse legs
  ctx.fillStyle = 'rgba(28, 22, 18, 0.24)';
  rrect(ctx, x + 3, baseY - 2, w, 5, 2.5);
  ctx.fill();

  // Back & front wooden A-frame legs
  const legXs = [x + 6, x + w - 9];
  for (const lx of legXs) {
    // Back angled leg
    ctx.strokeStyle = '#6b3e1e';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(lx + 1.5, topY + 2);
    ctx.lineTo(lx + 4.5, baseY - 1);
    ctx.stroke();

    // Front sunlit timber leg
    const legGrad = ctx.createLinearGradient(lx, topY, lx + 3.5, baseY);
    legGrad.addColorStop(0, '#d99d66');
    legGrad.addColorStop(0.5, '#b4733c');
    legGrad.addColorStop(1, '#7c4720');
    ctx.fillStyle = legGrad;
    rrect(ctx, lx - 0.5, topY + 1, 4.2, h - 1, 1.2);
    ctx.fill();
    ctx.strokeStyle = OUTLINE_WARM;
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }

  // Lower horizontal wooden stabilizer rail
  ctx.fillStyle = '#a36431';
  ctx.fillRect(x + 6, baseY - 6.5, w - 12, 2.8);
  ctx.strokeStyle = OUTLINE_WARM;
  ctx.lineWidth = 0.9;
  ctx.strokeRect(x + 6, baseY - 6.5, w - 12, 2.8);

  // Main upper beveled caution plank (warm orange & cream diagonal stripes)
  const plankH = Math.max(7.5, h * 0.42);
  ctx.save();
  rrect(ctx, x, topY, w, plankH, 2.2);
  ctx.clip();

  ctx.fillStyle = '#fffbeb';
  ctx.fillRect(x, topY, w, plankH);

  ctx.fillStyle = '#ea580c';
  for (let sx = x - 8; sx < x + w + 8; sx += 11) {
    ctx.beginPath();
    ctx.moveTo(sx, topY);
    ctx.lineTo(sx + 5.5, topY);
    ctx.lineTo(sx + 1, topY + plankH);
    ctx.lineTo(sx - 4.5, topY + plankH);
    ctx.closePath();
    ctx.fill();
  }
  // Sunlit top bevel highlight on plank
  ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.fillRect(x, topY, w, 1.6);
  ctx.restore();

  ctx.strokeStyle = OUTLINE_WARM;
  ctx.lineWidth = 1.3;
  rrect(ctx, x, topY, w, plankH, 2.2);
  ctx.stroke();

  // Rivet dots securing plank to legs
  ctx.fillStyle = '#e2e8f0';
  for (const lx of legXs) {
    ctx.beginPath();
    ctx.arc(lx + 1.6, topY + plankH / 2, 1.1, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Draws a standing 3/4 front-facing oblique Turkish modern fuel dispenser tower
 * with real vertical height, beveled top canopy cap, right-side 3D extrusion,
 * glossy crimson brand header, dark-glass digital LCD TL/L readout,
 * green/amber/blue fuel grade buttons, and curved hanging black fuel hoses.
 */
function drawStandingFuelTower(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  compact = false
): void {
  ctx.save();
  const sideD = compact ? 5 : 7;
  const capH = compact ? 6 : 8;
  const bodyX = x;
  const bodyY = y + capH - 1;
  const bodyW = w - sideD;
  const bodyH = h - capH + 1;

  // 1. Contact shadow cast onto concrete island deck toward SE
  ctx.fillStyle = 'rgba(28, 22, 18, 0.3)';
  ctx.beginPath();
  ctx.moveTo(bodyX + 3, y + h);
  ctx.lineTo(x + w + 5, y + h + 1);
  ctx.lineTo(x + w + 8, y + h + 6);
  ctx.lineTo(bodyX + 6, y + h + 5);
  ctx.closePath();
  ctx.fill();

  // 2. Curved hanging matte-black rubber fuel hoses + color-coded nozzles on BOTH flanks
  const hoseLeftX = bodyX;
  const hoseRightX = x + w - 1;
  const nozzleSpecs = [
    { side: -1, color: '#16a34a', dark: '#14532d', drop: 0.72 }, // Benzin (Green)
    { side: 1, color: '#d97706', dark: '#78350f', drop: 0.72 }, // Dizel (Amber)
  ] as const;

  for (const n of nozzleSpecs) {
    const anchorX = n.side === -1 ? hoseLeftX + 1 : hoseRightX - 1;
    const topAttachY = bodyY + (compact ? 6 : 10);
    const holsterY = bodyY + bodyH * 0.44;
    const loopBottomY = bodyY + bodyH * n.drop;
    const reach = (compact ? 7.5 : 10.5) * n.side;

    // Soft hose shadow
    ctx.strokeStyle = 'rgba(24, 20, 18, 0.25)';
    ctx.lineWidth = compact ? 3.2 : 3.8;
    ctx.beginPath();
    ctx.moveTo(anchorX + 1, topAttachY + 1.5);
    ctx.bezierCurveTo(
      anchorX + reach * 1.15 + 1,
      topAttachY + 4,
      anchorX + reach * 1.1 + 1,
      loopBottomY + 2,
      anchorX + n.side * 2 + 1,
      holsterY + 3
    );
    ctx.stroke();

    // Matte black rubber fuel hose curve
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = compact ? 2.6 : 3.2;
    ctx.beginPath();
    ctx.moveTo(anchorX, topAttachY);
    ctx.bezierCurveTo(
      anchorX + reach * 1.12,
      topAttachY + 3,
      anchorX + reach * 1.05,
      loopBottomY,
      anchorX + n.side * 2,
      holsterY + 2
    );
    ctx.stroke();

    // Subtle rubber rim catchlight
    ctx.strokeStyle = 'rgba(161, 161, 170, 0.45)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(anchorX + n.side * 0.5, topAttachY + 0.5);
    ctx.bezierCurveTo(
      anchorX + reach * 0.96,
      topAttachY + 3,
      anchorX + reach * 0.9,
      loopBottomY - 2,
      anchorX + n.side * 2,
      holsterY + 1
    );
    ctx.stroke();

    // Color-coded nozzle holster boot & metallic spout
    const hx = n.side === -1 ? anchorX - (compact ? 5.5 : 6.8) : anchorX + (compact ? 0.5 : 0.8);
    const hw = compact ? 5 : 6;
    const hh = compact ? 9 : 12;
    ctx.fillStyle = n.color;
    rrect(ctx, hx, holsterY - hh * 0.5, hw, hh, 1.8);
    ctx.fill();
    ctx.strokeStyle = OUTLINE_STEEL;
    ctx.lineWidth = 1.0;
    ctx.stroke();
    // Brushed metal nozzle spout
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(hx + hw * 0.3, holsterY - hh * 0.5 - 2.6, 2, 2.8);
  }

  // 3. 3D Extruded Right Side Depth Face of Dispenser Tower
  const sideGrad = ctx.createLinearGradient(bodyX + bodyW, bodyY, x + w, bodyY + bodyH);
  sideGrad.addColorStop(0, '#94a3b8');
  sideGrad.addColorStop(0.5, '#64748b');
  sideGrad.addColorStop(1, '#475569');
  ctx.fillStyle = sideGrad;
  ctx.beginPath();
  ctx.moveTo(bodyX + bodyW - 1, bodyY);
  ctx.lineTo(x + w, bodyY - 2.5);
  ctx.lineTo(x + w, y + h - 2.5);
  ctx.lineTo(bodyX + bodyW - 1, y + h);
  ctx.closePath();
  ctx.fill();

  // Crimson side wrap-around band at top of right side depth face
  ctx.fillStyle = '#991b1b';
  ctx.beginPath();
  ctx.moveTo(bodyX + bodyW - 1, bodyY);
  ctx.lineTo(x + w, bodyY - 2.5);
  ctx.lineTo(x + w, bodyY + (compact ? 8 : 11) - 2.5);
  ctx.lineTo(bodyX + bodyW - 1, bodyY + (compact ? 8 : 11));
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = OUTLINE_STEEL;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(bodyX + bodyW - 1, bodyY);
  ctx.lineTo(x + w, bodyY - 2.5);
  ctx.lineTo(x + w, y + h - 2.5);
  ctx.lineTo(bodyX + bodyW - 1, y + h);
  ctx.closePath();
  ctx.stroke();

  // 4. Main Standing Front Face of Modern Turkish Fuel Dispenser
  // Brushed white-silver lower & column body
  const frontGrad = ctx.createLinearGradient(bodyX, bodyY, bodyX + bodyW, bodyY + bodyH);
  frontGrad.addColorStop(0, '#ffffff');
  frontGrad.addColorStop(0.45, '#f1f5f9');
  frontGrad.addColorStop(1, '#cbd5e1');
  ctx.fillStyle = frontGrad;
  rrect(ctx, bodyX, bodyY, bodyW, bodyH, 3);
  ctx.fill();

  // Side crimson & brushed-steel architectural side columns
  const colW = compact ? 5 : 6.5;
  const colGrad = ctx.createLinearGradient(bodyX, bodyY, bodyX, bodyY + bodyH);
  colGrad.addColorStop(0, '#ef4444');
  colGrad.addColorStop(0.55, '#dc2626');
  colGrad.addColorStop(1, '#991b1b');
  ctx.fillStyle = colGrad;
  ctx.fillRect(bodyX + 1, bodyY + 2, colW, bodyH - 5);
  ctx.fillRect(bodyX + bodyW - colW - 1, bodyY + 2, colW, bodyH - 5);

  // Subtle metallic highlight stripe inside columns
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.fillRect(bodyX + 2, bodyY + 3, 1.3, bodyH - 7);
  ctx.fillRect(bodyX + bodyW - colW, bodyY + 3, 1.3, bodyH - 7);

  // Top Glossy Crimson Brand Header Bar across front crown
  const hdrH = compact ? 8.5 : 12;
  const hdrGrad = ctx.createLinearGradient(bodyX, bodyY, bodyX, bodyY + hdrH);
  hdrGrad.addColorStop(0, '#ef4444');
  hdrGrad.addColorStop(0.5, '#dc2626');
  hdrGrad.addColorStop(1, '#991b1b');
  ctx.fillStyle = hdrGrad;
  rrect(ctx, bodyX + 1, bodyY + 1, bodyW - 2, hdrH, 2.2);
  ctx.fill();

  // Crisp white architectural brand pinstripe under header
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(bodyX + 3, bodyY + hdrH - 1.5, bodyW - 6, 1.4);

  // Dark steel mounting plinth foot at bottom of front face
  const footH = compact ? 4.5 : 6;
  ctx.fillStyle = '#334155';
  ctx.fillRect(bodyX + 1, bodyY + bodyH - footH, bodyW - 2, footH);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.fillRect(bodyX + 2, bodyY + bodyH - footH, bodyW - 4, 1);

  // 5. Recessed Dark-Glass Digital LCD TL / L Readout Screen
  const innerX = bodyX + colW + 2.5;
  const innerW = bodyW - (colW + 2.5) * 2;
  const lcdY = bodyY + hdrH + (compact ? 2.5 : 4);
  const lcdH = compact ? 13 : 20;

  ctx.fillStyle = '#0b1324';
  rrect(ctx, innerX, lcdY, innerW, lcdH, 2);
  ctx.fill();
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 0.9;
  ctx.stroke();

  // Crisp warm-ivory backlit digital LCD price & liter numbers
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fef3c7';
  ctx.font = compact
    ? '800 6px "JetBrains Mono", ui-monospace, monospace'
    : '800 8px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('842.5', innerX + innerW - 2.5, lcdY + lcdH * 0.34);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = compact
    ? '700 5px "JetBrains Mono", ui-monospace, monospace'
    : '700 6.5px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('18.4L', innerX + innerW - 2.5, lcdY + lcdH * 0.74);

  // Tiny TL/L accent dot on left of LCD
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(innerX + 2, lcdY + 2.5, 2, lcdH * 0.25);

  drawGlassReflection(ctx, innerX, lcdY, innerW, lcdH, 0.16);

  // 6. Tactile Fuel Grade Color Buttons (Green Benzin, Amber Dizel, Blue LPG)
  const btnY = lcdY + lcdH + (compact ? 2.2 : 4);
  const btnH = compact ? 4.5 : 7;
  const gap = 1.6;
  const btnW = (innerW - gap * 2) / 3;
  const grades = ['#16a34a', '#d97706', '#0284c7'] as const;

  for (let i = 0; i < 3; i++) {
    const bx = innerX + i * (btnW + gap);
    ctx.fillStyle = grades[i];
    rrect(ctx, bx, btnY, btnW, btnH, 1.2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.fillRect(bx + 1, btnY + 0.8, btnW - 2, 1.2);
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.lineWidth = 0.65;
    rrect(ctx, bx, btnY, btnW, btnH, 1.2);
    ctx.stroke();
  }

  // Lower brushed-steel service cabinet panel below grade buttons (if tall enough)
  const panelY = btnY + btnH + (compact ? 1.8 : 3.5);
  const panelH = bodyY + bodyH - footH - panelY - 1.5;
  if (panelH >= 4) {
    const pGrad = ctx.createLinearGradient(innerX, panelY, innerX, panelY + panelH);
    pGrad.addColorStop(0, '#e2e8f0');
    pGrad.addColorStop(1, '#94a3b8');
    ctx.fillStyle = pGrad;
    rrect(ctx, innerX, panelY, innerW, panelH, 1.5);
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 0.7;
    ctx.stroke();
    // Subtle contactless card reader pad / louver lines
    if (panelH >= 9) {
      ctx.fillStyle = '#1e293b';
      rrect(ctx, innerX + innerW * 0.25, panelY + 2.5, innerW * 0.5, 4.5, 1);
      ctx.fill();
    }
  }

  // Front face perimeter storybook outline
  ctx.strokeStyle = OUTLINE_STEEL;
  ctx.lineWidth = 1.45;
  rrect(ctx, bodyX, bodyY, bodyW, bodyH, 3);
  ctx.stroke();

  // 7. Sculpted 3D Beveled Roof Cap Overhanging Top of Tower
  const capGrad = ctx.createLinearGradient(x, y, x + w, y + capH);
  capGrad.addColorStop(0, '#f8fafc');
  capGrad.addColorStop(0.55, '#dbe3ec');
  capGrad.addColorStop(1, '#94a3b8');
  ctx.fillStyle = capGrad;
  ctx.beginPath();
  ctx.moveTo(bodyX - 1.5, bodyY + 0.5);
  ctx.lineTo(bodyX + 2.5, y);
  ctx.lineTo(x + w + 1.5, y);
  ctx.lineTo(x + w + 1.5, bodyY - 2);
  ctx.lineTo(bodyX + bodyW + 0.5, bodyY + 0.5);
  ctx.closePath();
  ctx.fill();

  // Sunlit top specular highlight on roof cap
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(bodyX + 2.5, y + 1);
  ctx.lineTo(x + w, y + 1);
  ctx.stroke();

  ctx.strokeStyle = OUTLINE_STEEL;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(bodyX - 1.5, bodyY + 0.5);
  ctx.lineTo(bodyX + 2.5, y);
  ctx.lineTo(x + w + 1.5, y);
  ctx.lineTo(x + w + 1.5, bodyY - 2);
  ctx.lineTo(bodyX + bodyW + 0.5, bodyY + 0.5);
  ctx.closePath();
  ctx.stroke();

  ctx.restore();
}

/**
 * Draws a cute 3/4 oblique standing forecourt trash bin.
 */
function drawStandingTrashBin(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  ctx.save();
  // Ground shadow
  ctx.fillStyle = 'rgba(28, 22, 18, 0.25)';
  rrect(ctx, x + 2.5, y + h - 3, w + 2, 5, 2);
  ctx.fill();

  // Body
  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  grad.addColorStop(0, '#64748b');
  grad.addColorStop(0.5, '#334155');
  grad.addColorStop(1, '#1e293b');
  ctx.fillStyle = grad;
  rrect(ctx, x, y + 3, w, h - 3, 2.2);
  ctx.fill();

  // Hooded top cap with trash opening slot
  ctx.fillStyle = '#475569';
  rrect(ctx, x - 0.8, y, w + 1.6, 5.5, 2);
  ctx.fill();
  ctx.fillStyle = '#090d16';
  rrect(ctx, x + 2.5, y + 6.5, w - 5, 3.8, 1);
  ctx.fill();

  // Top highlight & outline
  ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
  ctx.fillRect(x + 1.5, y + 1, w - 3, 1.2);
  ctx.strokeStyle = OUTLINE_STEEL;
  ctx.lineWidth = 1.2;
  rrect(ctx, x, y + 2, w, h - 2, 2.2);
  ctx.stroke();
  ctx.restore();
}

/**
 * Draws a standing 3/4 oblique windshield squeegee bucket & paper towel stand.
 */
function drawStandingSqueegeeStand(ctx: CanvasRenderingContext2D, cx: number, baseY: number): void {
  ctx.save();
  // Ground shadow
  ctx.fillStyle = 'rgba(28, 22, 18, 0.25)';
  ctx.beginPath();
  ctx.ellipse(cx + 2, baseY + 1, 7.5, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cobalt-blue standing water bucket cylinder
  const bw = 11;
  const bh = 12;
  const bGrad = ctx.createLinearGradient(cx - bw / 2, baseY - bh, cx + bw / 2, baseY);
  bGrad.addColorStop(0, '#3b82f6');
  bGrad.addColorStop(0.55, '#1d4ed8');
  bGrad.addColorStop(1, '#1e3a8a');
  ctx.fillStyle = bGrad;
  rrect(ctx, cx - bw / 2, baseY - bh, bw, bh, 2.2);
  ctx.fill();
  ctx.strokeStyle = OUTLINE_STEEL;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Water rim ellipse
  ctx.fillStyle = '#93c5fd';
  ctx.beginPath();
  ctx.ellipse(cx, baseY - bh + 1.2, bw / 2 - 1, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Angled squeegee handle + red sponge head sticking out
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(cx - 1, baseY - bh + 1);
  ctx.lineTo(cx + 5.5, baseY - bh - 7.5);
  ctx.stroke();
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(cx + 2.5, baseY - bh - 9.2);
  ctx.lineTo(cx + 8, baseY - bh - 5.5);
  ctx.stroke();
  ctx.restore();
}

/**
 * Draws a raised 3D circular steel fuel manhole hatch with front vertical collar lip,
 * color-coded pressure valve wheel, and crisp B/D/L medallion.
 */
function drawRaised3DTankHatch(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  collarColor: string,
  collarDark: string,
  letter: string
): void {
  ctx.save();
  const outerR = 23;
  const liftH = 4.8;

  // Ground cast shadow under raised circular steel hatch rim
  ctx.fillStyle = 'rgba(28, 22, 18, 0.28)';
  ctx.beginPath();
  ctx.ellipse(cx + 3, cy + liftH + 2.5, outerR + 2, outerR * 0.9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Raised 3D cylindrical steel outer rim skirt (visible front height!)
  const skirtGrad = ctx.createLinearGradient(cx - outerR, cy, cx + outerR, cy);
  skirtGrad.addColorStop(0, '#64748b');
  skirtGrad.addColorStop(0.35, '#94a3b8');
  skirtGrad.addColorStop(0.8, '#475569');
  skirtGrad.addColorStop(1, '#334155');
  ctx.fillStyle = skirtGrad;
  ctx.beginPath();
  ctx.arc(cx, cy + liftH, outerR + 1, 0, Math.PI, false);
  ctx.lineTo(cx - outerR - 1, cy);
  ctx.arc(cx, cy, outerR + 1, Math.PI, 0, true);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = OUTLINE_STEEL;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Cast iron top collar ring
  const rimGrad = ctx.createLinearGradient(cx - outerR, cy - outerR, cx + outerR, cy + outerR);
  rimGrad.addColorStop(0, '#cbd5e1');
  rimGrad.addColorStop(0.5, '#7c8ba1');
  rimGrad.addColorStop(1, '#475569');
  ctx.fillStyle = rimGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, outerR + 0.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = OUTLINE_STEEL;
  ctx.lineWidth = 1.3;
  ctx.stroke();

  // Color-coded industrial enamel collar ring
  const collarGrad = ctx.createLinearGradient(cx - outerR, cy - outerR, cx + outerR, cy + outerR);
  collarGrad.addColorStop(0, collarColor);
  collarGrad.addColorStop(1, collarDark);
  ctx.fillStyle = collarGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, outerR - 1.5, 0, Math.PI * 2);
  ctx.fill();

  // Sunlit top-left edge catchlight on collar
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.44)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(cx, cy, outerR - 2.3, Math.PI * 0.85, Math.PI * 1.68);
  ctx.stroke();

  // Recessed gasket seam
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(cx, cy, 17.2, 0, Math.PI * 2);
  ctx.fill();

  // Brushed galvanized steel manhole lid
  const lidGrad = ctx.createLinearGradient(cx - 16, cy - 16, cx + 16, cy + 16);
  lidGrad.addColorStop(0, '#f8fafc');
  lidGrad.addColorStop(0.5, '#cbd5e1');
  lidGrad.addColorStop(1, '#8594a6');
  ctx.fillStyle = lidGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 16, 0, Math.PI * 2);
  ctx.fill();

  // 8 hex flange bolts around collar
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    drawHexBolt(ctx, cx + Math.cos(a) * 19.6, cy + Math.sin(a) * 19.6, 1.65);
  }

  // Raised 3D color-coded pressure valve handwheel mounted on top-right rim of hatch
  const vx = cx + 19;
  const vy = cy - 15;
  ctx.fillStyle = 'rgba(28, 22, 18, 0.3)';
  ctx.beginPath();
  ctx.ellipse(vx + 2, vy + 5, 6.2, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();
  // Brass stem post
  ctx.fillStyle = '#b45309';
  ctx.fillRect(vx - 1.8, vy, 3.6, 5.5);
  ctx.strokeStyle = OUTLINE_WARM;
  ctx.lineWidth = 0.9;
  ctx.strokeRect(vx - 1.8, vy, 3.6, 5.5);
  // Handwheel ring
  ctx.strokeStyle = OUTLINE_STEEL;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.ellipse(vx, vy, 5.6, 3.8, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = collarColor;
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.ellipse(vx, vy, 5.6, 3.8, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Wheel spokes + brass center nut
  ctx.strokeStyle = collarColor;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(vx - 4.5, vy);
  ctx.lineTo(vx + 4.5, vy);
  ctx.moveTo(vx, vy - 3);
  ctx.lineTo(vx, vy + 3);
  ctx.stroke();
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.arc(vx, vy, 1.5, 0, Math.PI * 2);
  ctx.fill();

  // Center stamped fuel medallion
  ctx.fillStyle = '#fffbeb';
  ctx.beginPath();
  ctx.arc(cx, cy, 9.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = collarColor;
  ctx.lineWidth = 2.3;
  ctx.stroke();

  ctx.font = '800 12.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = collarDark;
  ctx.fillText(letter, cx, cy + 0.6);

  ctx.restore();
}

/**
 * Draws an upright 3/4 oblique steel fuel-gauge monitoring cabinet on the tank pad.
 */
function drawStandingGaugeCabinet(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.save();
  const w = 28;
  const h = 58;
  const sideD = 5;

  // Cast shadow onto tank pad
  ctx.fillStyle = 'rgba(28, 22, 18, 0.28)';
  rrect(ctx, x + 3, y + 6, w + sideD + 2, h - 2, 3);
  ctx.fill();

  // Steel mounting legs
  ctx.fillStyle = '#475569';
  ctx.fillRect(x + 3, y + h - 4, 4, 8);
  ctx.fillRect(x + w - 7, y + h - 4, 4, 8);
  ctx.strokeStyle = OUTLINE_STEEL;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 3, y + h - 4, 4, 8);
  ctx.strokeRect(x + w - 7, y + h - 4, 4, 8);

  // Right 3D extruded depth wall
  ctx.fillStyle = '#64748b';
  ctx.beginPath();
  ctx.moveTo(x + w, y + 3);
  ctx.lineTo(x + w + sideD, y);
  ctx.lineTo(x + w + sideD, y + h - 6);
  ctx.lineTo(x + w, y + h - 3);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = OUTLINE_STEEL;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Front brushed galvanized steel cabinet body
  const boxGrad = ctx.createLinearGradient(x, y, x + w, y + h);
  boxGrad.addColorStop(0, '#f1f5f9');
  boxGrad.addColorStop(0.55, '#cbd5e1');
  boxGrad.addColorStop(1, '#94a3b8');
  ctx.fillStyle = boxGrad;
  rrect(ctx, x, y + 3, w, h - 6, 3);
  ctx.fill();
  ctx.strokeStyle = OUTLINE_STEEL;
  ctx.lineWidth = 1.35;
  ctx.stroke();

  // Sloped weatherproof steel rain hood cap
  const capGrad = ctx.createLinearGradient(x, y, x + w + sideD, y + 5);
  capGrad.addColorStop(0, '#f8fafc');
  capGrad.addColorStop(1, '#94a3b8');
  ctx.fillStyle = capGrad;
  ctx.beginPath();
  ctx.moveTo(x - 1.5, y + 4.5);
  ctx.lineTo(x + 2, y);
  ctx.lineTo(x + w + sideD + 1, y);
  ctx.lineTo(x + w + 1, y + 4.5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = OUTLINE_STEEL;
  ctx.lineWidth = 1.25;
  ctx.stroke();

  // Twin circular analog pressure gauge dials
  for (const [idx, dy] of [y + 17, y + 36].entries()) {
    const gx = x + w / 2;
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(gx, dy, 7.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.arc(gx, dy, 6.1, 0, Math.PI * 2);
    ctx.fill();

    // Scale arcs
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.arc(gx, dy, 4.5, Math.PI * 0.78, Math.PI * 2.02);
    ctx.stroke();
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(gx, dy, 4.5, Math.PI * 2.02, Math.PI * 2.28);
    ctx.stroke();

    // Needle
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(gx, dy);
    ctx.lineTo(gx + (idx === 0 ? 3.5 : -2.6), dy - (idx === 0 ? 2.4 : 3.2));
    ctx.stroke();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(gx, dy, 1.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // Recessed status indicator strip near bottom
  ctx.fillStyle = '#1e293b';
  rrect(ctx, x + 5, y + 47, w - 10, 4.5, 1.2);
  ctx.fill();
  const dots = ['#16a34a', '#f59e0b', '#38bdf8'];
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = dots[i];
    ctx.beginPath();
    ctx.arc(x + 8.5 + i * 5.5, y + 49.2, 1.25, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

// ============================================================================
// (a) STANDING 3D UNDERGROUND FUEL TANK DEPOT (196 x 296)
//     Hatch centers locked at x=98, y=88, 148, 208 for StationScene hoses/badges
// ============================================================================
function drawTankPadDay(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const padX = 12;
  const padY = 14;
  const padW = w - 28; // 168
  const topH = h - 38; // 258
  const skirtH = 11;

  // 1. 3/4 Raised sunlit concrete tank apron with visible front foundation skirt
  drawObliqueConcreteSlab(ctx, padX, padY, padW, topH, skirtH, 11, 7731, {
    insetDeck: true,
  });

  const deckX = padX + 5;
  const deckY = padY + 5;
  const deckW = padW - 10;
  const deckH = topH - 10;

  // Saw-cut concrete expansion joints separating the 3 underground tank bays
  ctx.save();
  for (const jy of [h / 2 - 30, h / 2 + 30]) {
    ctx.strokeStyle = 'rgba(72, 62, 52, 0.32)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(deckX + 2, jy);
    ctx.lineTo(deckX + deckW - 2, jy);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 252, 245, 0.45)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(deckX + 2, jy + 1.2);
    ctx.lineTo(deckX + deckW - 2, jy + 1.2);
    ctx.stroke();
  }

  // Painted yellow-and-black tanker loading safety edge along right apron border
  const stripeX = deckX + deckW - 7;
  ctx.fillStyle = '#eab308';
  ctx.fillRect(stripeX, deckY + 22, 5, deckH - 44);
  ctx.fillStyle = '#1e293b';
  for (let sy = deckY + 24; sy < deckY + deckH - 26; sy += 13) {
    ctx.fillRect(stripeX, sy, 5, 5.5);
  }
  ctx.restore();

  // 2. Recessed stainless linear drainage grate on right half
  const drainX = 144;
  const drainY = 46;
  const drainW = 15;
  const drainH = h - 98;
  ctx.save();
  ctx.fillStyle = '#475569';
  rrect(ctx, drainX - 1.5, drainY - 1.5, drainW + 3, drainH + 3, 2.5);
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(drainX, drainY, drainW, drainH);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(drainX, drainY, 1.8, drainH);
  ctx.fillRect(drainX + drainW - 1.8, drainY, 1.8, drainH);
  for (let gy = drainY + 3; gy < drainY + drainH - 2; gy += 6) {
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(drainX + 1.5, gy, drainW - 3, 2.5);
    ctx.fillStyle = 'rgba(248, 250, 252, 0.65)';
    ctx.fillRect(drainX + 1.5, gy, drainW - 3, 0.9);
  }
  ctx.restore();

  // 3. Back-edge low safety guardrail (two standing posts + horizontal yellow-steel rail)
  const railY = padY + 14;
  ctx.save();
  // Cast rail shadow onto concrete
  ctx.strokeStyle = 'rgba(28, 22, 18, 0.24)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(32, railY + 3);
  ctx.lineTo(w - 34, railY + 3);
  ctx.stroke();

  // Horizontal brushed steel & yellow guardrail bar
  const railGrad = ctx.createLinearGradient(0, railY - 11, 0, railY - 7);
  railGrad.addColorStop(0, '#fef08a');
  railGrad.addColorStop(0.5, '#eab308');
  railGrad.addColorStop(1, '#a16207');
  ctx.fillStyle = railGrad;
  rrect(ctx, 29, railY - 11, w - 62, 4.2, 2);
  ctx.fill();
  ctx.strokeStyle = OUTLINE_STEEL;
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // Lower secondary rail bar
  ctx.fillStyle = '#cbd5e1';
  rrect(ctx, 29, railY - 5.5, w - 62, 2.6, 1.2);
  ctx.fill();
  ctx.strokeStyle = OUTLINE_STEEL;
  ctx.lineWidth = 0.9;
  ctx.stroke();
  ctx.restore();

  // Standing guardrail corner posts along back edge
  drawUprightBollard(ctx, 29, railY + 2, 4.3, 14, 'yellow');
  drawUprightBollard(ctx, w / 2 - 2, railY + 2, 3.6, 13, 'steel');
  drawUprightBollard(ctx, w - 33, railY + 2, 4.3, 14, 'yellow');

  // 4. Stainless steel vapor-recovery pipes feeding each underground hatch vault
  const pipeX = 32;
  const hatchX = w / 2; // 98
  const hatchYs = [h / 2 - 60, h / 2, h / 2 + 60]; // 88, 148, 208

  ctx.save();
  for (const hy of hatchYs) {
    // Feeder pipe shadow
    ctx.fillStyle = 'rgba(28, 22, 18, 0.22)';
    ctx.fillRect(pipeX + 2, hy - 1, 44, 7);

    // Brushed steel horizontal pipe stub
    const stubGrad = ctx.createLinearGradient(0, hy - 3.5, 0, hy + 3.5);
    stubGrad.addColorStop(0, '#f8fafc');
    stubGrad.addColorStop(0.45, '#cbd5e1');
    stubGrad.addColorStop(1, '#64748b');
    ctx.fillStyle = stubGrad;
    ctx.fillRect(pipeX + 2, hy - 3.5, 42, 7);
    ctx.strokeStyle = OUTLINE_STEEL;
    ctx.lineWidth = 0.95;
    ctx.strokeRect(pipeX + 2, hy - 3.5, 42, 7);

    // Flanged coupling collar
    ctx.fillStyle = '#475569';
    ctx.fillRect(pipeX + 24, hy - 5, 4.5, 10);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(pipeX + 25, hy - 4.4, 1.4, 8.8);
  }

  // Main vertical collector pipe running along left edge
  ctx.fillStyle = 'rgba(28, 22, 18, 0.25)';
  rrect(ctx, pipeX - 2, 46, 10, h - 98, 4.5);
  ctx.fill();

  const mainPipeGrad = ctx.createLinearGradient(pipeX - 4.5, 0, pipeX + 4.5, 0);
  mainPipeGrad.addColorStop(0, '#94a3b8');
  mainPipeGrad.addColorStop(0.32, '#f8fafc');
  mainPipeGrad.addColorStop(0.7, '#cbd5e1');
  mainPipeGrad.addColorStop(1, '#475569');
  ctx.fillStyle = mainPipeGrad;
  rrect(ctx, pipeX - 4.5, 44, 9, h - 98, 4.5);
  ctx.fill();
  ctx.strokeStyle = OUTLINE_STEEL;
  ctx.lineWidth = 1.15;
  ctx.stroke();

  // Upright stainless vent mushroom cap at top of manifold
  ctx.fillStyle = '#cbd5e1';
  ctx.strokeStyle = OUTLINE_STEEL;
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.arc(pipeX, 44, 6.2, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 5. Three raised 3D circular steel fuel hatches with color-coded pressure valves
  // Pixel-locked to y = 88, 148, 208!
  drawRaised3DTankHatch(ctx, hatchX, hatchYs[0], '#16a34a', '#14532d', 'B');
  drawRaised3DTankHatch(ctx, hatchX, hatchYs[1], '#d97706', '#78350f', 'D');
  drawRaised3DTankHatch(ctx, hatchX, hatchYs[2], '#0284c7', '#0c4a6e', 'L');

  // 6. Standing 3/4 upright metal fuel-gauge cabinet mounted along left side
  drawStandingGaugeCabinet(ctx, 26, 118);

  // 7. Front corner standing yellow-and-black safety bollards
  drawUprightBollard(ctx, 29, padY + topH - 8, 4.6, 15, 'yellow');
  drawUprightBollard(ctx, w - 33, padY + topH - 8, 4.6, 15, 'yellow');
}

function drawTankPadNight(ctx: CanvasRenderingContext2D, _w: number, h: number): void {
  // Warm golden bulkhead safety-lamp glow from upright gauge cabinet
  drawRadialLightPool(
    ctx,
    42,
    134,
    58,
    70,
    'rgba(254, 236, 176, 0.5)',
    'rgba(251, 191, 36, 0.14)'
  );
  drawRadialLightPool(
    ctx,
    42,
    162,
    48,
    56,
    'rgba(254, 232, 168, 0.36)',
    'rgba(245, 158, 11, 0.09)'
  );

  // Warm backlit cabinet top lamp & twin gauge dial glows
  ctx.fillStyle = 'rgba(255, 250, 224, 0.85)';
  rrect(ctx, 30, 121, 20, 2.4, 1);
  ctx.fill();

  for (const dy of [135, 154]) {
    drawRadialLightPool(
      ctx,
      40,
      dy,
      11,
      11,
      'rgba(254, 243, 199, 0.65)',
      'rgba(253, 224, 130, 0.18)'
    );
  }

  // Soft warm golden catchlight spilling across the 3 raised hatches
  for (const hy of [h / 2 - 60, h / 2, h / 2 + 60]) {
    drawRadialLightPool(
      ctx,
      88,
      hy,
      26,
      22,
      'rgba(254, 236, 185, 0.22)',
      'rgba(245, 158, 11, 0.05)'
    );
  }
}

// ============================================================================
// (b) STANDING 3D FORECOURT FUEL PUMP ISLAND (112 x 224)
//     Vertical Dual-Tower 3/4 Front-Facing Oblique Diorama Island
// ============================================================================
function drawPumpActiveDay(ctx: CanvasRenderingContext2D, w: number, _h: number): void {
  const cx = w / 2 - 2; // 54
  const islandW = 84;
  const islandX = cx - islandW / 2; // 12
  const islandY = 16;
  const topH = 184;
  const skirtH = 10;

  // 1. Raised 3/4 sunlit concrete island curb with visible front skirt & hazard noses
  drawObliqueConcreteSlab(ctx, islandX, islandY, islandW, topH, skirtH, 16, 4129, {
    hazardEnds: 'vertical',
    hazardColor: '#eab308',
    insetDeck: true,
  });

  // 2. Back-end standing corner yellow-black bollards
  drawUprightBollard(ctx, islandX + 16, islandY + 20, 4.1, 13, 'yellow');
  drawUprightBollard(ctx, islandX + islandW - 16, islandY + 20, 4.1, 13, 'yellow');

  // 3. Cute standing service bin & squeegee bucket at upper apron
  drawStandingTrashBin(ctx, cx - 22, islandY + 14, 14, 16);
  drawStandingSqueegeeStand(ctx, cx + 14, islandY + 30);

  // 4. Two upright standing modern Turkish fuel dispenser towers (upper & lower)
  const towerW = 60;
  const towerH = 66;
  const towerX = cx - towerW / 2 + 1;
  drawStandingFuelTower(ctx, towerX, islandY + 28, towerW, towerH, false);
  drawStandingFuelTower(ctx, towerX, islandY + 102, towerW, towerH, false);

  // 5. Front-end standing corner yellow-black bollards guarding approach
  drawUprightBollard(ctx, islandX + 16, islandY + topH - 8, 4.4, 14, 'yellow');
  drawUprightBollard(ctx, islandX + islandW - 16, islandY + topH - 8, 4.4, 14, 'yellow');
}

function drawPumpActiveNight(ctx: CanvasRenderingContext2D, w: number, _h: number): void {
  const cx = w / 2 - 2; // 54

  // Soft warm golden overhead canopy downlight glow pooling on the island
  drawRadialLightPool(
    ctx,
    cx,
    110,
    50,
    92,
    'rgba(254, 238, 190, 0.28)',
    'rgba(251, 191, 36, 0.08)'
  );

  // Warm backlit LCD screens & header rim downlights for both standing towers
  for (const ty of [44, 118]) {
    // Roof canopy underside glow
    drawRadialLightPool(
      ctx,
      cx,
      ty + 10,
      28,
      12,
      'rgba(255, 248, 220, 0.48)',
      'rgba(253, 224, 130, 0.12)'
    );
    ctx.fillStyle = 'rgba(255, 250, 228, 0.72)';
    rrect(ctx, cx - 20, ty + 8, 38, 2.2, 1);
    ctx.fill();

    // Warm backlit LCD screen glow
    const lcdY = ty + 23;
    drawRadialLightPool(
      ctx,
      cx - 2,
      lcdY + 10,
      22,
      15,
      'rgba(254, 243, 199, 0.56)',
      'rgba(251, 191, 36, 0.14)'
    );
    ctx.fillStyle = 'rgba(254, 245, 206, 0.44)';
    rrect(ctx, cx - 18, lcdY, 31, 19, 2);
    ctx.fill();
  }
}

function drawPumpLockedDay(ctx: CanvasRenderingContext2D, w: number, _h: number): void {
  const cx = w / 2 - 2; // 54
  const islandW = 84;
  const islandX = cx - islandW / 2; // 12
  const islandY = 16;
  const topH = 184;
  const skirtH = 10;
  const midY = islandY + topH / 2;

  // 1. Clean 3/4 raised sunlit concrete island pad
  drawObliqueConcreteSlab(ctx, islandX, islandY, islandW, topH, skirtH, 16, 6821, {
    muted: true,
    insetDeck: true,
  });

  // 2. Subtle painted warm-amber perimeter guide dashes on slab
  ctx.save();
  rrect(ctx, islandX + 10, islandY + 12, islandW - 20, topH - 24, 10);
  ctx.strokeStyle = 'rgba(217, 119, 6, 0.55)';
  ctx.lineWidth = 2.4;
  ctx.setLineDash([7, 6]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // 3. Tidy standing wooden-and-orange construction barriers at north & south
  drawWoodenBarrier(ctx, cx, midY - 38, 48, 19);

  // 4. Clean beveled stone/slate locked plaque in island center
  ctx.save();
  const pw = 56;
  const ph = 42;
  const px = cx - pw / 2;
  const py = midY - ph / 2;

  drawMultiLayerShadow(ctx, px, py, pw, ph, 5, 3, 4, 0.85);
  const plaqueGrad = ctx.createLinearGradient(px, py, px, py + ph);
  plaqueGrad.addColorStop(0, '#475569');
  plaqueGrad.addColorStop(1, '#334155');
  ctx.fillStyle = plaqueGrad;
  rrect(ctx, px, py, pw, ph, 5);
  ctx.fill();
  ctx.strokeStyle = OUTLINE_DARK;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Warm brass inner trim
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
  ctx.lineWidth = 1;
  rrect(ctx, px + 3, py + 3, pw - 6, ph - 6, 3);
  ctx.stroke();

  for (const [bx, by] of [
    [px + 6, py + 6],
    [px + pw - 6, py + 6],
    [px + 6, py + ph - 6],
    [px + pw - 6, py + ph - 6],
  ]) {
    drawHexBolt(ctx, bx, by, 1.3);
  }

  ctx.font = '800 8.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fef3c7';
  ctx.fillText('PERON', cx, midY - 6);
  ctx.fillText('KİLİTLİ', cx, midY + 7);
  ctx.restore();

  drawWoodenBarrier(ctx, cx, midY + 56, 48, 19);

  // 5. Two neat upright 3D traffic cones at the ends
  drawUprightTrafficCone(ctx, cx, islandY + 26, 0.92);
  drawUprightTrafficCone(ctx, cx, islandY + topH - 12, 0.96);
}

// ============================================================================
// (c) STANDING 3D HIGHWAY PRICE TOTEM PYLON (220 x 160)
//     Header & 3 price rows pixel-aligned to StationScene totemNameText / totemFuelTexts
// ============================================================================
function drawTotemDay(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const frameX = 10;
  const frameY = 6;
  const frameW = w - 26; // 194 (front face spans 10..204, leaving x=204..214 for 3D right extrusion!)
  const frameH = h - 22; // 138 (y = 6..144)
  const sideD = 9;

  // 1. Soft directional ground shadow beneath stone plinth & tall monument
  drawMultiLayerShadow(ctx, frameX + 4, frameY + 6, frameW + sideD, frameH + 6, 8, 5, 6, 1.0);

  // 2. 3/4 Oblique Stone-Paved Base Plinth (y = 136..155)
  const plinthX = 14;
  const plinthW = w - 28; // 192
  const plinthY = 139;
  const plinthTopH = 8;
  const plinthSkirtH = 9;

  // Front stone riser face
  const stoneSkirt = ctx.createLinearGradient(0, plinthY + plinthTopH - 2, 0, plinthY + plinthTopH + plinthSkirtH);
  stoneSkirt.addColorStop(0, '#a89f91');
  stoneSkirt.addColorStop(1, '#7a7164');
  ctx.fillStyle = stoneSkirt;
  rrect(ctx, plinthX, plinthY + 2, plinthW, plinthTopH + plinthSkirtH - 2, 4);
  ctx.fill();

  // Top sunlit sandstone paving ledge
  const stoneTop = ctx.createLinearGradient(plinthX, plinthY, plinthX + plinthW, plinthY + plinthTopH);
  stoneTop.addColorStop(0, '#f0e9dd');
  stoneTop.addColorStop(0.55, '#dfd6c7');
  stoneTop.addColorStop(1, '#c5bba9');
  ctx.fillStyle = stoneTop;
  rrect(ctx, plinthX, plinthY, plinthW, plinthTopH, 3.5);
  ctx.fill();

  // Warm stone paver joint lines across plinth
  ctx.strokeStyle = 'rgba(84, 74, 62, 0.35)';
  ctx.lineWidth = 1;
  for (let sx = plinthX + 24; sx < plinthX + plinthW - 12; sx += 24) {
    ctx.beginPath();
    ctx.moveTo(sx, plinthY + 1);
    ctx.lineTo(sx, plinthY + plinthTopH + plinthSkirtH - 1);
    ctx.stroke();
  }
  ctx.strokeStyle = OUTLINE_DARK;
  ctx.lineWidth = 1.5;
  rrect(ctx, plinthX, plinthY, plinthW, plinthTopH + plinthSkirtH, 4);
  ctx.stroke();

  // 3. 3D Extruded Brushed-Aluminum Right Side Wall (real architectural thickness!)
  const sideGrad = ctx.createLinearGradient(frameX + frameW, frameY, frameX + frameW + sideD, frameY + frameH);
  sideGrad.addColorStop(0, '#cbd5e1');
  sideGrad.addColorStop(0.45, '#94a3b8');
  sideGrad.addColorStop(1, '#475569');
  ctx.fillStyle = sideGrad;
  ctx.beginPath();
  ctx.moveTo(frameX + frameW - 2, frameY + 2);
  ctx.lineTo(frameX + frameW + sideD, frameY - 2);
  ctx.lineTo(frameX + frameW + sideD, frameY + frameH - 4);
  ctx.lineTo(frameX + frameW - 2, frameY + frameH);
  ctx.closePath();
  ctx.fill();

  // Side crimson wrap accent aligned with top brand header
  ctx.fillStyle = '#881337';
  ctx.beginPath();
  ctx.moveTo(frameX + frameW - 2, frameY + 4);
  ctx.lineTo(frameX + frameW + sideD, frameY + 1);
  ctx.lineTo(frameX + frameW + sideD, frameY + 49);
  ctx.lineTo(frameX + frameW - 2, frameY + 52);
  ctx.closePath();
  ctx.fill();

  // Side metallic panel seam & outline
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(frameX + frameW + 1.5, frameY + 1);
  ctx.lineTo(frameX + frameW + 1.5, frameY + frameH - 3);
  ctx.stroke();

  ctx.strokeStyle = OUTLINE_STEEL;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(frameX + frameW - 2, frameY + 2);
  ctx.lineTo(frameX + frameW + sideD, frameY - 2);
  ctx.lineTo(frameX + frameW + sideD, frameY + frameH - 4);
  ctx.lineTo(frameX + frameW - 2, frameY + frameH);
  ctx.closePath();
  ctx.stroke();

  // 4. Sculpted 3D Beveled Top Architectural Crown Cap
  const capGrad = ctx.createLinearGradient(frameX, 2, frameX + frameW + sideD, 7);
  capGrad.addColorStop(0, '#f8fafc');
  capGrad.addColorStop(0.6, '#cbd5e1');
  capGrad.addColorStop(1, '#94a3b8');
  ctx.fillStyle = capGrad;
  ctx.beginPath();
  ctx.moveTo(frameX + 2, frameY + 2);
  ctx.lineTo(frameX + 8, 2);
  ctx.lineTo(frameX + frameW + sideD, 2);
  ctx.lineTo(frameX + frameW + sideD, frameY - 1);
  ctx.lineTo(frameX + frameW - 1, frameY + 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = OUTLINE_STEEL;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // 5. Front Brushed-Steel Architectural Monument Casing
  const casingGrad = ctx.createLinearGradient(frameX, frameY, frameX + frameW, frameY + frameH);
  casingGrad.addColorStop(0, '#64748b');
  casingGrad.addColorStop(0.5, '#334155');
  casingGrad.addColorStop(1, '#1e293b');
  ctx.fillStyle = casingGrad;
  rrect(ctx, frameX, frameY, frameW, frameH, 6);
  ctx.fill();

  // Brushed aluminum vertical side trim pillars
  const drawSidePillar = (sx: number, sw: number, isLeft: boolean) => {
    const sg = ctx.createLinearGradient(sx, 0, sx + sw, 0);
    if (isLeft) {
      sg.addColorStop(0, '#f8fafc');
      sg.addColorStop(0.5, '#cbd5e1');
      sg.addColorStop(1, '#64748b');
    } else {
      sg.addColorStop(0, '#64748b');
      sg.addColorStop(0.5, '#e2e8f0');
      sg.addColorStop(1, '#94a3b8');
    }
    ctx.fillStyle = sg;
    rrect(ctx, sx, frameY + 2, sw, frameH - 4, 2.5);
    ctx.fill();
    ctx.fillStyle = 'rgba(30, 41, 59, 0.32)';
    ctx.fillRect(sx + 1, frameY + 53, sw - 2, 1.3);
  };
  drawSidePillar(frameX + 2, 8, true);
  drawSidePillar(frameX + frameW - 10, 8, false);

  // Outer monument border & sunlit top catchlight
  ctx.strokeStyle = OUTLINE_STEEL;
  ctx.lineWidth = 1.6;
  rrect(ctx, frameX, frameY, frameW, frameH, 6);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(frameX + 8, frameY + 1.4);
  ctx.lineTo(frameX + frameW - 8, frameY + 1.4);
  ctx.stroke();

  // Keep inner header & price panel aligned dead-center with StationScene overlays!
  // StationScene: totemNameText at (126, 33.5), totemBrandDropGfx at (39, 33.5),
  // totemFuelTexts at x=120, y = 75.8, 101.0, 126.1
  const innerX = 22;
  const innerW = 172; // 22..194 (centered cleanly inside front face)

  // 6. TOP BRAND HEADER PANEL (y = 10..58, cy = 34)
  const headY = 10;
  const headH = 48;
  const headGrad = ctx.createLinearGradient(0, headY, 0, headY + headH);
  headGrad.addColorStop(0, '#ef4444');
  headGrad.addColorStop(0.45, '#dc2626');
  headGrad.addColorStop(1, '#991b1b');
  ctx.fillStyle = headGrad;
  rrect(ctx, innerX, headY, innerW, headH, 4);
  ctx.fill();

  ctx.save();
  rrect(ctx, innerX, headY, innerW, headH, 4);
  ctx.clip();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.fillRect(innerX + 2, headY + 1, innerW - 4, 1.8);
  drawGlassReflection(ctx, innerX, headY, innerW, headH, 0.075);

  // Crisp white fuel-drop brand emblem on left (x = 38, cy = 34)
  const embX = 38;
  const embY = headY + headH / 2;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(embX, embY, 11.2, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(embX, embY - 7.8);
  ctx.bezierCurveTo(embX + 5.6, embY - 0.8, embX + 6.4, embY + 3.2, embX + 5.6, embY + 5.2);
  ctx.bezierCurveTo(embX + 4.4, embY + 7.8, embX - 4.4, embY + 7.8, embX - 5.6, embY + 5.2);
  ctx.bezierCurveTo(embX - 6.4, embY + 3.2, embX - 5.6, embY - 0.8, embX, embY - 7.8);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#b91c1c';
  ctx.beginPath();
  ctx.ellipse(embX - 1.6, embY + 2.5, 1.3, 2.5, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = 'rgba(15, 23, 42, 0.4)';
  ctx.lineWidth = 1;
  rrect(ctx, innerX, headY, innerW, headH, 4);
  ctx.stroke();

  // Brushed metallic horizontal divider bar
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(innerX, 59.5, innerW, 2.3);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.fillRect(innerX, 59.5, innerW, 0.9);

  // 7. CRISP DARK LED PRICE PANEL FRAME (y = 63..139, h = 76)
  const winX = innerX;
  const winY = 63;
  const winW = innerW;
  const winH = 76;

  const boardGrad = ctx.createLinearGradient(winX, winY, winX, winY + winH);
  boardGrad.addColorStop(0, '#0a101d');
  boardGrad.addColorStop(0.5, '#111b2e');
  boardGrad.addColorStop(1, '#0b1220');
  ctx.fillStyle = boardGrad;
  rrect(ctx, winX, winY, winW, winH, 4);
  ctx.fill();

  ctx.save();
  rrect(ctx, winX, winY, winW, winH, 4);
  ctx.clip();

  // Recessed inner bezel shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.fillRect(winX, winY, winW, 3);
  ctx.fillRect(winX, winY, 3, winH);

  // 3 equal horizontal price slots (centers: 75.7, 101.0, 126.3)
  const rowH = winH / 3;
  for (let i = 1; i <= 2; i++) {
    const ry = Math.round(winY + rowH * i);
    ctx.fillStyle = 'rgba(71, 85, 105, 0.55)';
    ctx.fillRect(winX + 6, ry, winW - 12, 1.2);
    ctx.fillStyle = 'rgba(226, 232, 240, 0.1)';
    ctx.fillRect(winX + 6, ry + 1.2, winW - 12, 0.7);
  }

  // Color-coded fuel grade indicator dots on left of each price row
  const gradeDots: readonly { rowIdx: number; color: string }[] = [
    { rowIdx: 0, color: '#22c55e' }, // Benzin
    { rowIdx: 1, color: '#f59e0b' }, // Dizel
    { rowIdx: 2, color: '#38bdf8' }, // LPG
  ];
  for (const dot of gradeDots) {
    const dy = winY + rowH * (dot.rowIdx + 0.5);
    ctx.fillStyle = dot.color;
    ctx.beginPath();
    ctx.arc(winX + 11.5, dy, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.beginPath();
    ctx.arc(winX + 10.4, dy - 1.1, 1.3, 0, Math.PI * 2);
    ctx.fill();
  }

  drawGlassReflection(ctx, winX, winY, winW, winH, 0.06);
  ctx.restore();

  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.25;
  rrect(ctx, winX, winY, winW, winH, 4);
  ctx.stroke();

  // 8. Tiny cozy greenery shrub puffs flanking base corners of stone plinth
  const drawBaseShrub = (sx: number, sy: number) => {
    ctx.save();
    ctx.fillStyle = '#2f6528';
    ctx.beginPath();
    ctx.arc(sx, sy, 6.2, 0, Math.PI * 2);
    ctx.arc(sx - 4.5, sy + 1.5, 4.5, 0, Math.PI * 2);
    ctx.arc(sx + 4.5, sy + 1.5, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5ba144';
    ctx.beginPath();
    ctx.arc(sx - 1.5, sy - 1.5, 3.8, 0, Math.PI * 2);
    ctx.arc(sx + 2.5, sy - 0.5, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(sx - 2, sy - 1.5, 1.3, 0, Math.PI * 2);
    ctx.arc(sx + 3, sy + 0.8, 1.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = OUTLINE_DARK;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(sx, sy, 6.2, Math.PI * 0.9, Math.PI * 2.1);
    ctx.stroke();
    ctx.restore();
  };
  drawBaseShrub(20, 146);
  drawBaseShrub(198, 146);
}

function drawTotemNight(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const innerX = 22;
  const innerW = 172;

  // 1. Warm backlit crimson acrylic lightbox wash (practical golden-warm, ZERO neon)
  drawRadialLightPool(
    ctx,
    innerX + innerW / 2,
    34,
    88,
    30,
    'rgba(255, 240, 206, 0.36)',
    'rgba(251, 191, 36, 0.1)'
  );
  ctx.fillStyle = 'rgba(255, 243, 218, 0.22)';
  rrect(ctx, innerX + 1, 11, innerW - 2, 46, 3.5);
  ctx.fill();

  // 2. Warm golden-framed LED price board illumination
  ctx.save();
  ctx.strokeStyle = 'rgba(254, 243, 199, 0.34)';
  ctx.lineWidth = 2.2;
  rrect(ctx, innerX, 63, innerW, 76, 4);
  ctx.stroke();

  drawRadialLightPool(
    ctx,
    innerX + innerW / 2,
    101,
    82,
    46,
    'rgba(254, 244, 210, 0.18)',
    'rgba(251, 191, 36, 0.05)'
  );

  // 3. Cozy warm ground spill onto stone-paved base plinth
  drawRadialLightPool(
    ctx,
    w / 2,
    h - 10,
    78,
    15,
    'rgba(254, 236, 182, 0.24)',
    'rgba(245, 158, 11, 0.05)'
  );
  ctx.restore();
}

// ============================================================================
// (c2) STANDING 3D COZY COMFORT WELCOME SIGNBOARD (220 x 104)
//      Aligned to StationScene: comfortSignBrandTrim (y~20.5),
//      ledBillboardText (y~48.8), ledSignLevelText (y~79.4)
// ============================================================================
function drawComfortSignDay(ctx: CanvasRenderingContext2D, _w: number, h: number): void {
  const boardX = 11;
  const boardY = 12;
  const boardW = 194; // 11..205, leaving right side for 3D wood extrusion
  const boardH = 64; // 12..76
  const sideD = 6;

  // 1. Twin sturdy timber-and-steel vertical support legs with stone base footings
  const postXs = [38, 178];
  for (const px of postXs) {
    // Ground shadow
    ctx.fillStyle = 'rgba(28, 22, 18, 0.26)';
    rrect(ctx, px - 9, h - 11, 22, 7.5, 2.5);
    ctx.fill();

    // Stone base footing collar
    const footGrad = ctx.createLinearGradient(px - 9, h - 14, px + 9, h - 5);
    footGrad.addColorStop(0, '#dcd4c6');
    footGrad.addColorStop(1, '#93897a');
    ctx.fillStyle = footGrad;
    rrect(ctx, px - 9, h - 14, 18, 8.5, 2.2);
    ctx.fill();
    ctx.strokeStyle = OUTLINE_DARK;
    ctx.lineWidth = 1.25;
    ctx.stroke();

    // Warm timber vertical leg post
    const postGrad = ctx.createLinearGradient(px - 5.5, 0, px + 5.5, 0);
    postGrad.addColorStop(0, '#d99d66');
    postGrad.addColorStop(0.45, '#b4733c');
    postGrad.addColorStop(1, '#6f3e19');
    ctx.fillStyle = postGrad;
    ctx.fillRect(px - 5.5, boardY + boardH - 3, 11, h - (boardY + boardH) - 10);
    ctx.strokeStyle = OUTLINE_WARM;
    ctx.lineWidth = 1.3;
    ctx.strokeRect(px - 5.5, boardY + boardH - 3, 11, h - (boardY + boardH) - 10);

    // Steel collar bracket clamping timber leg to stone footing
    ctx.fillStyle = '#475569';
    ctx.fillRect(px - 6.5, h - 16, 13, 3.2);
    ctx.strokeStyle = OUTLINE_STEEL;
    ctx.lineWidth = 0.9;
    ctx.strokeRect(px - 6.5, h - 16, 13, 3.2);
  }

  // 2. Charming Mini Wooden Planter Box with Flowers nestled at the base (y = 75..99)
  const plX = 50;
  const plW = 116;
  const plY = 75;
  const plH = 22;

  ctx.save();
  // Planter shadow
  ctx.fillStyle = 'rgba(28, 22, 18, 0.24)';
  rrect(ctx, plX + 3, plY + plH - 4, plW + 2, 7, 3);
  ctx.fill();

  // Planter wooden box body (dark rich walnut center so golden ledSignLevelText at y=79.4 pops!)
  const woodBoxGrad = ctx.createLinearGradient(plX, plY, plX, plY + plH);
  woodBoxGrad.addColorStop(0, '#5a3218');
  woodBoxGrad.addColorStop(0.48, '#7c4521');
  woodBoxGrad.addColorStop(1, '#4a2812');
  ctx.fillStyle = woodBoxGrad;
  rrect(ctx, plX, plY + 2, plW, plH - 2, 3);
  ctx.fill();

  // Horizontal wood plank seam & steel corner bands
  ctx.strokeStyle = 'rgba(35, 18, 8, 0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(plX + 2, plY + 12);
  ctx.lineTo(plX + plW - 2, plY + 12);
  ctx.stroke();

  ctx.strokeStyle = OUTLINE_WARM;
  ctx.lineWidth = 1.4;
  rrect(ctx, plX, plY + 2, plW, plH - 2, 3);
  ctx.stroke();

  // Lush foliage & cozy storybook flowers framing left & right ends of planter box
  const drawFlowerCluster = (fx: number, fy: number) => {
    // Leaf puffs
    ctx.fillStyle = '#2f6528';
    ctx.beginPath();
    ctx.arc(fx - 7, fy + 1, 5.5, 0, Math.PI * 2);
    ctx.arc(fx, fy - 1, 6.2, 0, Math.PI * 2);
    ctx.arc(fx + 7, fy + 1, 5.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#5ba144';
    ctx.beginPath();
    ctx.arc(fx - 5, fy - 1, 3.6, 0, Math.PI * 2);
    ctx.arc(fx + 2, fy - 2.2, 3.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = OUTLINE_DARK;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(fx, fy - 1, 6.2, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();

    // Warm storybook flower blossoms (buttercup, coral, ivory)
    const blooms = [
      { dx: -6, dy: -1.5, c: '#fef08a' },
      { dx: 0.5, dy: -3, c: '#fca5a5' },
      { dx: 6.5, dy: -0.5, c: '#fffbeb' },
      { dx: -1.5, dy: 2, c: '#fde68a' },
    ];
    for (const b of blooms) {
      ctx.fillStyle = b.c;
      ctx.beginPath();
      ctx.arc(fx + b.dx, fy + b.dy, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.arc(fx + b.dx, fy + b.dy, 0.85, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  drawFlowerCluster(52, 77);
  drawFlowerCluster(164, 77);
  ctx.restore();

  // 3. Multi-layer directional drop shadow behind signboard
  drawMultiLayerShadow(ctx, boardX + 2, boardY + 2, boardW + sideD, boardH, 6, 4.5, 5.5, 0.95);

  // 4. 3D Extruded Right Side Wood/Stone Edge of Signboard
  const sideGrad = ctx.createLinearGradient(boardX + boardW, boardY, boardX + boardW + sideD, boardY + boardH);
  sideGrad.addColorStop(0, '#9a5f30');
  sideGrad.addColorStop(1, '#5e3518');
  ctx.fillStyle = sideGrad;
  ctx.beginPath();
  ctx.moveTo(boardX + boardW - 1, boardY + 2);
  ctx.lineTo(boardX + boardW + sideD, boardY - 1);
  ctx.lineTo(boardX + boardW + sideD, boardY + boardH - 3);
  ctx.lineTo(boardX + boardW - 1, boardY + boardH);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = OUTLINE_WARM;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // 5. Beveled Timber & Warm-Stone Outer Architectural Signboard Frame
  const frameGrad = ctx.createLinearGradient(boardX, boardY, boardX, boardY + boardH);
  frameGrad.addColorStop(0, '#e3b07a');
  frameGrad.addColorStop(0.25, '#c48347');
  frameGrad.addColorStop(0.75, '#9d5f2b');
  frameGrad.addColorStop(1, '#71411b');
  ctx.fillStyle = frameGrad;
  rrect(ctx, boardX, boardY, boardW, boardH, 6);
  ctx.fill();

  // Sunlit top bevel highlight along wooden frame
  ctx.fillStyle = 'rgba(255, 248, 230, 0.55)';
  ctx.fillRect(boardX + 8, boardY + 1.2, boardW - 16, 1.8);

  // Decorative wrought-iron corner braces
  ctx.fillStyle = '#334155';
  for (const [cx, cy] of [
    [boardX + 1.5, boardY + 1.5],
    [boardX + boardW - 8.5, boardY + 1.5],
    [boardX + 1.5, boardY + boardH - 8.5],
    [boardX + boardW - 8.5, boardY + boardH - 8.5],
  ]) {
    rrect(ctx, cx, cy, 7, 7, 1.5);
    ctx.fill();
  }

  ctx.strokeStyle = OUTLINE_WARM;
  ctx.lineWidth = 1.6;
  rrect(ctx, boardX, boardY, boardW, boardH, 6);
  ctx.stroke();

  // 6. Recessed Matte Deep-Slate Signboard Face (leaves center wide open for text!)
  const faceX = boardX + 6; // 17
  const faceY = boardY + 5; // 17
  const faceW = boardW - 12; // 182
  const faceH = boardH - 10; // 54

  const faceGrad = ctx.createLinearGradient(faceX, faceY, faceX, faceY + faceH);
  faceGrad.addColorStop(0, '#1e293b');
  faceGrad.addColorStop(0.55, '#162032');
  faceGrad.addColorStop(1, '#0f172a');
  ctx.fillStyle = faceGrad;
  rrect(ctx, faceX, faceY, faceW, faceH, 3.5);
  ctx.fill();

  ctx.save();
  rrect(ctx, faceX, faceY, faceW, faceH, 3.5);
  ctx.clip();

  // Signature crimson accent bar at top of face (y = 17..23.5, matching comfortSignBrandTrim)
  const stripGrad = ctx.createLinearGradient(0, faceY, 0, faceY + 6.5);
  stripGrad.addColorStop(0, '#ef4444');
  stripGrad.addColorStop(1, '#b91c1c');
  ctx.fillStyle = stripGrad;
  ctx.fillRect(faceX, faceY, faceW, 6.5);

  // Warm antique-gold inner hairline border
  ctx.fillStyle = 'rgba(253, 224, 130, 0.72)';
  ctx.fillRect(faceX, faceY + 6.5, faceW, 1.1);

  ctx.strokeStyle = 'rgba(253, 224, 130, 0.25)';
  ctx.lineWidth = 0.9;
  rrect(ctx, faceX + 3.5, faceY + 10.5, faceW - 7, faceH - 14, 2.5);
  ctx.stroke();

  drawGlassReflection(ctx, faceX, faceY, faceW, faceH, 0.05);
  ctx.restore();

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.1;
  rrect(ctx, faceX, faceY, faceW, faceH, 3.5);
  ctx.stroke();

  // 7. Twin Cozy Angled Overhead Spotlights mounted along top cornice
  for (const sx of [68, 148]) {
    // Gooseneck mounting arm
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(sx, boardY + 1);
    ctx.quadraticCurveTo(sx, boardY - 6, sx, boardY - 5);
    ctx.stroke();

    // Rounded bronze/steel lamp hood dome
    const hoodGrad = ctx.createLinearGradient(sx - 10, boardY - 8, sx + 10, boardY - 2);
    hoodGrad.addColorStop(0, '#94a3b8');
    hoodGrad.addColorStop(0.5, '#475569');
    hoodGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = hoodGrad;
    rrect(ctx, sx - 11, boardY - 7.5, 22, 5.5, 2.5);
    ctx.fill();
    ctx.strokeStyle = OUTLINE_STEEL;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Warm glass lens edge peeking underneath hood
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(sx - 7, boardY - 2.4, 14, 1.4);
  }
}

function drawComfortSignNight(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const boardX = 11;
  const boardY = 12;
  const boardW = 194;
  const boardH = 64;

  // 1. Twin warm golden overhead spotlight cores & downward grazing light cones
  for (const sx of [68, 148]) {
    ctx.fillStyle = 'rgba(255, 250, 220, 0.9)';
    rrect(ctx, sx - 8, boardY - 3, 16, 2.5, 1);
    ctx.fill();

    drawRadialLightPool(
      ctx,
      sx,
      boardY + 16,
      58,
      36,
      'rgba(254, 240, 192, 0.34)',
      'rgba(251, 191, 36, 0.08)'
    );
  }

  // 2. Soft warm golden wash across the slate signboard face
  const washGrad = ctx.createLinearGradient(0, boardY + 4, 0, boardY + boardH - 4);
  washGrad.addColorStop(0, 'rgba(255, 244, 210, 0.34)');
  washGrad.addColorStop(0.4, 'rgba(254, 234, 180, 0.16)');
  washGrad.addColorStop(1, 'rgba(251, 191, 36, 0.03)');
  ctx.fillStyle = washGrad;
  rrect(ctx, boardX + 6, boardY + 5, boardW - 12, boardH - 10, 3.5);
  ctx.fill();

  // 3. Cozy warm spill kissing the flower planter & twin legs at ground level
  drawRadialLightPool(
    ctx,
    w / 2 - 2,
    h - 16,
    66,
    14,
    'rgba(254, 235, 180, 0.18)',
    'rgba(245, 158, 11, 0.04)'
  );
}

// ============================================================================
// (d) 3D OBLIQUE CANOPY FASCIA SIGN PLAQUES (460 x 56)
// ============================================================================
function drawCanopyPlaqueBase(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  goldPrestige: boolean
): void {
  const x = 10;
  const y = 5;
  const pw = w - 20; // 440
  const ph = h - 15; // 41
  const lipH = 4;

  // 1. Soft overhang drop shadow below cantilevered 3D plaque
  drawMultiLayerShadow(ctx, x, y + 2, pw, ph + lipH - 1, 8, 3, 5, 0.95);

  // 2. Extruded 3D bottom edge thickness lip
  ctx.fillStyle = goldPrestige ? '#713f12' : '#334155';
  rrect(ctx, x, y + 3, pw, ph + lipH - 3, 8);
  ctx.fill();

  // 3. Outer beveled brushed-metal / prestige honey-gold frame
  const frameGrad = ctx.createLinearGradient(x, y, x, y + ph);
  if (goldPrestige) {
    frameGrad.addColorStop(0, '#fef08a');
    frameGrad.addColorStop(0.28, '#f59e0b');
    frameGrad.addColorStop(0.62, '#d97706');
    frameGrad.addColorStop(1, '#92400e');
  } else {
    frameGrad.addColorStop(0, '#f8fafc');
    frameGrad.addColorStop(0.32, '#d6dfe9');
    frameGrad.addColorStop(0.75, '#94a3b8');
    frameGrad.addColorStop(1, '#64748b');
  }
  ctx.fillStyle = frameGrad;
  rrect(ctx, x, y, pw, ph, 8);
  ctx.fill();

  // Crisp sunlit top bevel highlight
  ctx.fillStyle = goldPrestige ? 'rgba(254, 249, 195, 0.78)' : 'rgba(255, 255, 255, 0.75)';
  ctx.fillRect(x + 10, y + 1.2, pw - 20, 1.8);

  // Storybook espresso/slate perimeter outline
  ctx.strokeStyle = goldPrestige ? OUTLINE_WARM : OUTLINE_STEEL;
  ctx.lineWidth = 1.5;
  rrect(ctx, x, y, pw, ph + lipH, 8);
  ctx.stroke();

  // 4. Recessed Enamel Fascia Face (wide high-contrast center for live Station Name)
  const fx = x + 6;
  const fy = y + 4.5;
  const fw = pw - 12;
  const fh = ph - 9;

  const faceGrad = ctx.createLinearGradient(0, fy, 0, fy + fh);
  if (goldPrestige) {
    faceGrad.addColorStop(0, '#991b1b');
    faceGrad.addColorStop(0.45, '#7f1d1d');
    faceGrad.addColorStop(1, '#450a0a');
  } else {
    faceGrad.addColorStop(0, '#ef4444');
    faceGrad.addColorStop(0.5, '#dc2626');
    faceGrad.addColorStop(1, '#991b1b');
  }
  ctx.fillStyle = faceGrad;
  rrect(ctx, fx, fy, fw, fh, 5.5);
  ctx.fill();

  ctx.save();
  rrect(ctx, fx, fy, fw, fh, 5.5);
  ctx.clip();

  // Recessed upper bezel shadow
  ctx.fillStyle = 'rgba(20, 15, 12, 0.24)';
  ctx.fillRect(fx, fy, fw, 2.2);

  drawGlassReflection(ctx, fx, fy, fw, fh, goldPrestige ? 0.09 : 0.065);

  // Crisp inner pinstripe trim
  ctx.strokeStyle = goldPrestige ? 'rgba(253, 224, 71, 0.72)' : 'rgba(255, 255, 255, 0.42)';
  ctx.lineWidth = goldPrestige ? 1.5 : 1.1;
  rrect(ctx, fx + 2.5, fy + 2.2, fw - 5, fh - 4.4, 4);
  ctx.stroke();

  // Architectural end-cap fluted accent fins on far left & far right
  const accentColor = goldPrestige ? '#fde047' : 'rgba(248, 250, 252, 0.85)';
  const accentDim = goldPrestige ? 'rgba(245, 158, 11, 0.58)' : 'rgba(226, 232, 240, 0.42)';
  for (const isLeft of [true, false]) {
    const ax = isLeft ? fx + 12 : fx + fw - 30;
    ctx.fillStyle = accentColor;
    rrect(ctx, ax, fy + 8, 18, 3.2, 1.5);
    ctx.fill();
    ctx.fillStyle = accentDim;
    rrect(ctx, isLeft ? ax : ax + 5, fy + 14.5, 13, 2.5, 1.2);
    ctx.fill();
    rrect(ctx, isLeft ? ax : ax + 9, fy + 20.5, 9, 2.3, 1.1);
    ctx.fill();
  }

  if (goldPrestige) {
    for (const dx of [fx + 38, fx + fw - 38]) {
      const dy = fy + fh / 2;
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(dx, dy - 4.5);
      ctx.lineTo(dx + 4.5, dy);
      ctx.lineTo(dx, dy + 4.5);
      ctx.lineTo(dx - 4.5, dy);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();

  // Corner mounting rivets
  const rivetCol = goldPrestige ? '#fef08a' : '#e2e8f0';
  for (const [rx, ry] of [
    [x + 4, y + 4.5],
    [x + pw - 4, y + 4.5],
    [x + 4, y + ph - 4.5],
    [x + pw - 4, y + ph - 4.5],
  ]) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.beginPath();
    ctx.arc(rx + 0.5, ry + 0.6, 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = rivetCol;
    ctx.beginPath();
    ctx.arc(rx, ry, 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCanopyPlaqueNight(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const x = 10;
  const y = 5;
  const pw = w - 20;
  const ph = h - 15;

  ctx.save();
  ctx.strokeStyle = 'rgba(254, 240, 199, 0.22)';
  ctx.lineWidth = 8.5;
  rrect(ctx, x, y, pw, ph, 8);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 246, 214, 0.36)';
  ctx.lineWidth = 4;
  rrect(ctx, x, y, pw, ph, 8);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 251, 232, 0.64)';
  ctx.lineWidth = 1.6;
  rrect(ctx, x + 2, y + 2, pw - 4, ph - 4, 7);
  ctx.stroke();

  const faceGrad = ctx.createLinearGradient(0, y + 5, 0, y + ph - 5);
  faceGrad.addColorStop(0, 'rgba(255, 247, 224, 0.19)');
  faceGrad.addColorStop(0.5, 'rgba(254, 240, 199, 0.13)');
  faceGrad.addColorStop(1, 'rgba(251, 191, 36, 0.15)');
  ctx.fillStyle = faceGrad;
  rrect(ctx, x + 6, y + 5, pw - 12, ph - 10, 5.5);
  ctx.fill();

  drawRadialLightPool(
    ctx,
    w / 2,
    y + ph / 2,
    pw * 0.48,
    ph * 0.65,
    'rgba(255, 248, 224, 0.22)',
    'rgba(253, 224, 150, 0.06)'
  );
  ctx.restore();
}

// ============================================================================
// (e) STANDING 3D HORIZONTAL DUAL-SIDE FUEL PUMP ISLAND (240 x 68)
//     Primary forecourt dispenser island rendered by StationScene!
// ============================================================================
function drawPumpHorizActiveDay(ctx: CanvasRenderingContext2D, _w: number, _h: number): void {
  const islandX = 10;
  const islandY = 26;
  const islandW = 216;
  const topH = 26;
  const skirtH = 8;

  // 1. Raised 3/4 sunlit concrete island curb with visible front curb skirt & hazard noses
  drawObliqueConcreteSlab(ctx, islandX, islandY, islandW, topH, skirtH, 7, 5219, {
    hazardEnds: 'horizontal',
    hazardColor: '#eab308',
    insetDeck: true,
  });

  // Saw-cut concrete expansion joints across island deck
  ctx.save();
  for (const jx of [islandX + 46, islandX + islandW / 2, islandX + islandW - 46]) {
    ctx.strokeStyle = 'rgba(72, 62, 52, 0.26)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(jx, islandY + 4.5);
    ctx.lineTo(jx, islandY + topH - 4.5);
    ctx.stroke();
  }
  ctx.restore();

  // 2. Back corner standing yellow-black bollards
  drawUprightBollard(ctx, islandX + 12, islandY + 11, 3.3, 10.5, 'yellow');
  drawUprightBollard(ctx, islandX + islandW - 12, islandY + 11, 3.3, 10.5, 'yellow');

  // 3. Cute standing 3D forecourt service accessories on left & right aprons
  drawStandingTrashBin(ctx, islandX + 22, 23, 13, 19);
  drawStandingSqueegeeStand(ctx, islandX + islandW - 28, 43);

  // 4. TWO upright standing 3D modern Turkish fuel dispenser towers (left & right!)
  // Rising from y=3..46 with real 3/4 oblique height, LCD TL/L screen, grade buttons & hoses
  drawStandingFuelTower(ctx, 56, 3, 54, 43, true);
  drawStandingFuelTower(ctx, 126, 3, 54, 43, true);

  // 5. Front corner standing yellow-black bollards
  drawUprightBollard(ctx, islandX + 12, islandY + topH - 4, 3.6, 11.5, 'yellow');
  drawUprightBollard(ctx, islandX + islandW - 12, islandY + topH - 4, 3.6, 11.5, 'yellow');
}

function drawPumpHorizActiveNight(ctx: CanvasRenderingContext2D, _w: number, _h: number): void {
  // Soft warm golden overhead canopy downlight glow pooling on the island & both towers
  for (const tx of [56, 126]) {
    const cx = tx + 24;
    drawRadialLightPool(
      ctx,
      cx,
      28,
      38,
      24,
      'rgba(254, 240, 194, 0.34)',
      'rgba(251, 191, 36, 0.08)'
    );

    // Subtle warm canopy header rim glow
    ctx.fillStyle = 'rgba(255, 250, 226, 0.68)';
    rrect(ctx, tx + 6, 15, 36, 2, 1);
    ctx.fill();

    // Warm backlit digital LCD screen panel glow
    drawRadialLightPool(
      ctx,
      cx,
      25,
      18,
      11,
      'rgba(254, 243, 199, 0.56)',
      'rgba(251, 191, 36, 0.14)'
    );
    ctx.fillStyle = 'rgba(254, 246, 212, 0.46)';
    rrect(ctx, tx + 9, 19, 30, 12, 1.8);
    ctx.fill();
  }
}

function drawPumpHorizLockedDay(ctx: CanvasRenderingContext2D, _w: number, _h: number): void {
  const islandX = 10;
  const islandY = 26;
  const islandW = 216;
  const topH = 26;
  const skirtH = 8;
  const cx = islandX + islandW / 2; // 118

  // 1. Clean 3/4 sunlit concrete island pad
  drawObliqueConcreteSlab(ctx, islandX, islandY, islandW, topH, skirtH, 7, 6891, {
    muted: true,
    insetDeck: true,
  });

  // 2. Subtle amber dashed perimeter guide on concrete top
  ctx.save();
  rrect(ctx, islandX + 8, islandY + 6.5, islandW - 16, topH - 13, 3.5);
  ctx.strokeStyle = 'rgba(217, 119, 6, 0.52)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 5]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // 3. Tidy standing 3/4 wooden-and-orange construction sawhorses flanking center
  drawWoodenBarrier(ctx, islandX + 46, 44, 38, 18);
  drawWoodenBarrier(ctx, islandX + islandW - 46, 44, 38, 18);

  // 4. Clean subtle standing locked plaque in center (tidy, storybook polish)
  ctx.save();
  const pw = 66;
  const ph = 22;
  const px = cx - pw / 2;
  const py = 21;

  // Tiny support feet
  ctx.fillStyle = '#475569';
  ctx.fillRect(px + 10, py + ph - 1, 3.5, 6);
  ctx.fillRect(px + pw - 13.5, py + ph - 1, 3.5, 6);

  drawMultiLayerShadow(ctx, px, py, pw, ph, 4, 2.5, 3.5, 0.8);
  const bg = ctx.createLinearGradient(px, py, px, py + ph);
  bg.addColorStop(0, '#475569');
  bg.addColorStop(1, '#334155');
  ctx.fillStyle = bg;
  rrect(ctx, px, py, pw, ph, 4);
  ctx.fill();
  ctx.strokeStyle = OUTLINE_DARK;
  ctx.lineWidth = 1.35;
  ctx.stroke();

  ctx.strokeStyle = 'rgba(251, 191, 36, 0.52)';
  ctx.lineWidth = 0.9;
  rrect(ctx, px + 2.5, py + 2.5, pw - 5, ph - 5, 2.5);
  ctx.stroke();

  ctx.font = '800 8.8px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fef3c7';
  ctx.fillText('KİLİTLİ', cx, py + ph / 2 + 0.5);
  ctx.restore();

  // 5. Neat upright 3D traffic cones at both island ends
  drawUprightTrafficCone(ctx, islandX + 18, 43, 0.85);
  drawUprightTrafficCone(ctx, islandX + islandW - 18, 43, 0.85);
}

// ============================================================================
// (f) STANDING 3D TIR HIGH-FLOW DIESEL BAY (280 x 72)
// ============================================================================
function drawTirBayDay(ctx: CanvasRenderingContext2D, _w: number, _h: number): void {
  const islandX = 8;
  const islandY = 27;
  const islandW = 260;
  const topH = 28;
  const skirtH = 9;

  // 1. Sturdy heavy-duty 3/4 reinforced concrete island with amber-black hazard ends
  drawObliqueConcreteSlab(ctx, islandX, islandY, islandW, topH, skirtH, 8, 9143, {
    hazardEnds: 'horizontal',
    hazardColor: '#d97706',
    insetDeck: true,
  });

  // Concrete expansion joints
  ctx.save();
  for (const jx of [islandX + 44, islandX + 162, islandX + islandW - 44]) {
    ctx.strokeStyle = 'rgba(72, 62, 52, 0.28)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(jx, islandY + 4.5);
    ctx.lineTo(jx, islandY + topH - 4.5);
    ctx.stroke();
  }
  ctx.restore();

  // 2. Back-side heavy brushed-steel crash bollards with amber collar bands
  drawUprightBollard(ctx, islandX + 24, islandY + 12, 3.8, 12, 'steel');
  drawUprightBollard(ctx, islandX + islandW - 24, islandY + 12, 3.8, 12, 'steel');

  // 3. Tall Industrial Standing 3D High-Flow Diesel Dispenser Tower (x=50..154, y=3..49)
  const cabX = 50;
  const cabY = 3;
  const cabW = 98;
  const cabH = 46;
  const sideD = 6;
  const capH = 7;
  const bodyY = cabY + capH - 1;
  const bodyH = cabH - capH + 1;

  ctx.save();
  // Cast tower shadow onto concrete island
  ctx.fillStyle = 'rgba(28, 22, 18, 0.3)';
  ctx.beginPath();
  ctx.moveTo(cabX + 3, cabY + cabH);
  ctx.lineTo(cabX + cabW + sideD + 5, cabY + cabH + 1);
  ctx.lineTo(cabX + cabW + sideD + 8, cabY + cabH + 6);
  ctx.lineTo(cabX + 6, cabY + cabH + 5);
  ctx.closePath();
  ctx.fill();

  // Thick coiled high-flow matte black diesel hoses hanging on BOTH sides!
  for (const side of [-1, 1] as const) {
    const anchorX = side === -1 ? cabX + 1 : cabX + cabW + sideD - 1;
    const reach = 11.5 * side;

    // Shadow loop
    ctx.strokeStyle = 'rgba(24, 20, 18, 0.28)';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(anchorX + 1, bodyY + 7);
    ctx.bezierCurveTo(
      anchorX + reach * 1.25 + 1,
      bodyY + 10,
      anchorX + reach * 1.15 + 1,
      bodyY + bodyH - 2,
      anchorX + side * 2 + 1,
      bodyY + 23
    );
    ctx.stroke();

    // Thick industrial black high-flow rubber hose
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.moveTo(anchorX, bodyY + 6);
    ctx.bezierCurveTo(
      anchorX + reach * 1.22,
      bodyY + 9,
      anchorX + reach * 1.1,
      bodyY + bodyH - 4,
      anchorX + side * 2,
      bodyY + 22
    );
    ctx.stroke();

    // Subtle specular highlight on thick rubber hose
    ctx.strokeStyle = 'rgba(161, 161, 170, 0.44)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(anchorX + side * 0.5, bodyY + 6.5);
    ctx.bezierCurveTo(
      anchorX + reach * 1.05,
      bodyY + 9.5,
      anchorX + reach * 0.96,
      bodyY + bodyH - 6,
      anchorX + side * 2,
      bodyY + 21
    );
    ctx.stroke();

    // Oversized amber heavy-duty truck diesel nozzle holster
    const hx = side === -1 ? anchorX - 6.5 : anchorX + 0.5;
    ctx.fillStyle = '#f59e0b';
    rrect(ctx, hx, bodyY + 15, 6, 11, 1.8);
    ctx.fill();
    ctx.strokeStyle = OUTLINE_STEEL;
    ctx.lineWidth = 1.05;
    ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(hx + 2, bodyY + 12, 2.2, 3.2);
  }

  // Right 3D extruded depth wall of heavy diesel tower
  ctx.fillStyle = '#64748b';
  ctx.beginPath();
  ctx.moveTo(cabX + cabW - 1, bodyY);
  ctx.lineTo(cabX + cabW + sideD, bodyY - 2.5);
  ctx.lineTo(cabX + cabW + sideD, cabY + cabH - 2.5);
  ctx.lineTo(cabX + cabW - 1, cabY + cabH);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#b45309';
  ctx.beginPath();
  ctx.moveTo(cabX + cabW - 1, bodyY);
  ctx.lineTo(cabX + cabW + sideD, bodyY - 2.5);
  ctx.lineTo(cabX + cabW + sideD, bodyY + 9);
  ctx.lineTo(cabX + cabW - 1, bodyY + 11.5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = OUTLINE_STEEL;
  ctx.lineWidth = 1.35;
  ctx.beginPath();
  ctx.moveTo(cabX + cabW - 1, bodyY);
  ctx.lineTo(cabX + cabW + sideD, bodyY - 2.5);
  ctx.lineTo(cabX + cabW + sideD, cabY + cabH - 2.5);
  ctx.lineTo(cabX + cabW - 1, cabY + cabH);
  ctx.closePath();
  ctx.stroke();

  // Main front industrial brushed-steel & amber body
  const bodyGrad = ctx.createLinearGradient(cabX, bodyY, cabX + cabW, bodyY + bodyH);
  bodyGrad.addColorStop(0, '#f1f5f9');
  bodyGrad.addColorStop(0.55, '#cbd5e1');
  bodyGrad.addColorStop(1, '#94a3b8');
  ctx.fillStyle = bodyGrad;
  rrect(ctx, cabX, bodyY, cabW, bodyH, 3);
  ctx.fill();

  // Industrial amber heavy side columns
  const colGrad = ctx.createLinearGradient(cabX, bodyY, cabX, bodyY + bodyH);
  colGrad.addColorStop(0, '#fbbf24');
  colGrad.addColorStop(0.5, '#d97706');
  colGrad.addColorStop(1, '#92400e');
  ctx.fillStyle = colGrad;
  ctx.fillRect(cabX + 1.5, bodyY + 2, 9, bodyH - 6);
  ctx.fillRect(cabX + cabW - 10.5, bodyY + 2, 9, bodyH - 6);

  // Dark slate base skirt
  ctx.fillStyle = '#334155';
  ctx.fillRect(cabX + 1, cabY + cabH - 5, cabW - 2, 5);

  // Crisp "TIR HIZLI DİZEL" high-contrast header sign plaque
  const conX = cabX + 12.5;
  const conW = cabW - 25; // 73
  ctx.fillStyle = '#111827';
  rrect(ctx, conX, bodyY + 2.5, conW, 9.5, 2);
  ctx.fill();
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 1.05;
  ctx.stroke();

  ctx.font = '800 6.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fef08a';
  ctx.fillText('TIR HIZLI DİZEL', conX + conW / 2, bodyY + 7.5);

  // Dual high-flow digital diesel LCD meters side-by-side
  const lcdY = bodyY + 14.5;
  const lcdH = 12.5;
  const lcdW = (conW - 4) / 2;
  for (let i = 0; i < 2; i++) {
    const lx = conX + i * (lcdW + 4);
    ctx.fillStyle = '#070c16';
    rrect(ctx, lx, lcdY, lcdW, lcdH, 1.8);
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 0.8;
    ctx.stroke();

    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(lx + 1.8, lcdY + 2, 2, lcdH - 4);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.font = '800 5.5px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillStyle = '#fde68a';
    ctx.fillText(i === 0 ? '1840' : '42.5L', lx + lcdW - 2.5, lcdY + lcdH / 2 + 0.3);
    drawGlassReflection(ctx, lx, lcdY, lcdW, lcdH, 0.14);
  }

  // Heavy lower steel cabinet doors with vent louvers
  const doorY = lcdY + lcdH + 2.5;
  const doorH = cabY + cabH - 6.5 - doorY;
  ctx.fillStyle = '#64748b';
  rrect(ctx, conX + 1, doorY, conW - 2, doorH, 1.5);
  ctx.fill();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 0.8;
  ctx.stroke();
  ctx.fillStyle = '#334155';
  for (let ly = doorY + 2.2; ly < doorY + doorH - 1.5; ly += 2.6) {
    ctx.fillRect(conX + 8, ly, conW - 16, 1.1);
  }

  // Front outline
  ctx.strokeStyle = OUTLINE_STEEL;
  ctx.lineWidth = 1.5;
  rrect(ctx, cabX, bodyY, cabW, bodyH, 3);
  ctx.stroke();

  // Sculpted 3D Industrial Overhanging Roof Hood + Night Floodlight Bar
  const hoodGrad = ctx.createLinearGradient(cabX, cabY, cabX + cabW + sideD, cabY + capH);
  hoodGrad.addColorStop(0, '#fde68a');
  hoodGrad.addColorStop(0.55, '#d97706');
  hoodGrad.addColorStop(1, '#92400e');
  ctx.fillStyle = hoodGrad;
  ctx.beginPath();
  ctx.moveTo(cabX - 2, bodyY + 0.5);
  ctx.lineTo(cabX + 3, cabY);
  ctx.lineTo(cabX + cabW + sideD + 2, cabY);
  ctx.lineTo(cabX + cabW + sideD + 2, bodyY - 2);
  ctx.lineTo(cabX + cabW + 1, bodyY + 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = OUTLINE_WARM;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Floodlight bar recessed under front lip of roof hood
  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(conX + 10, bodyY - 1.2, conW - 20, 2.2);
  ctx.restore();

  // 4. Standing 3D AdBlue Cobalt-Blue Dispenser Tower (x=172..216, y=10..49)
  const abX = 172;
  const abY = 10;
  const abW = 38;
  const abH = 39;
  const abSide = 5;

  ctx.save();
  // Ground shadow
  ctx.fillStyle = 'rgba(28, 22, 18, 0.26)';
  rrect(ctx, abX + 3, abY + abH - 3, abW + abSide + 3, 6, 2);
  ctx.fill();

  // Coiled blue AdBlue hose on right flank
  ctx.strokeStyle = '#1e3a8a';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(abX + abW + abSide - 1, abY + 12);
  ctx.bezierCurveTo(
    abX + abW + abSide + 8,
    abY + 14,
    abX + abW + abSide + 7,
    abY + 34,
    abX + abW + abSide,
    abY + 26
  );
  ctx.stroke();

  // Right 3D extrusion
  ctx.fillStyle = '#0369a1';
  ctx.beginPath();
  ctx.moveTo(abX + abW - 1, abY + 5);
  ctx.lineTo(abX + abW + abSide, abY + 2.5);
  ctx.lineTo(abX + abW + abSide, abY + abH - 2.5);
  ctx.lineTo(abX + abW - 1, abY + abH);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = OUTLINE_STEEL;
  ctx.lineWidth = 1.25;
  ctx.stroke();

  // Front blue cabinet body
  const abGrad = ctx.createLinearGradient(abX, abY + 5, abX + abW, abY + abH);
  abGrad.addColorStop(0, '#38bdf8');
  abGrad.addColorStop(0.45, '#0284c7');
  abGrad.addColorStop(1, '#0369a1');
  ctx.fillStyle = abGrad;
  rrect(ctx, abX, abY + 5, abW, abH - 5, 2.5);
  ctx.fill();
  ctx.strokeStyle = OUTLINE_STEEL;
  ctx.lineWidth = 1.35;
  ctx.stroke();

  // Beveled top cap
  ctx.fillStyle = '#e0f2fe';
  ctx.beginPath();
  ctx.moveTo(abX - 1, abY + 5.5);
  ctx.lineTo(abX + 2.5, abY + 1.5);
  ctx.lineTo(abX + abW + abSide + 1, abY + 1.5);
  ctx.lineTo(abX + abW + abSide + 1, abY + 3);
  ctx.lineTo(abX + abW, abY + 5.5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = OUTLINE_STEEL;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Crisp white AdBlue badge + liter LCD
  ctx.fillStyle = '#ffffff';
  rrect(ctx, abX + 4, abY + 8.5, abW - 8, 9, 1.8);
  ctx.fill();
  ctx.font = '800 6.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#0369a1';
  ctx.fillText('AdBlue', abX + abW / 2, abY + 13.2);

  ctx.fillStyle = '#070c16';
  rrect(ctx, abX + 5, abY + 20, abW - 10, 10, 1.6);
  ctx.fill();
  ctx.strokeStyle = '#7dd3fc';
  ctx.lineWidth = 0.7;
  ctx.stroke();
  ctx.font = '700 5.6px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillStyle = '#e0f2fe';
  ctx.fillText('12.0L', abX + abW / 2, abY + 25.3);
  ctx.restore();

  // 5. Standing 3D yellow spill-kit chest & red fire extinguisher on right apron
  ctx.save();
  // Yellow spill kit box
  const kx = 225;
  const ky = 26;
  ctx.fillStyle = 'rgba(28, 22, 18, 0.24)';
  rrect(ctx, kx + 2, ky + 13, 14, 5, 2);
  ctx.fill();
  ctx.fillStyle = '#facc15';
  rrect(ctx, kx, ky, 13, 15, 2);
  ctx.fill();
  ctx.strokeStyle = OUTLINE_WARM;
  ctx.lineWidth = 1.15;
  ctx.stroke();
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(kx + 2.5, ky + 4.5, 8, 2);

  // Upright red fire extinguisher cylinder
  const fx = 232;
  const fy = 47;
  ctx.fillStyle = 'rgba(28, 22, 18, 0.25)';
  ctx.beginPath();
  ctx.ellipse(fx + 1.5, fy + 1, 5.5, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#dc2626';
  rrect(ctx, fx - 3.8, fy - 13, 7.6, 13, 2.5);
  ctx.fill();
  ctx.strokeStyle = OUTLINE_DARK;
  ctx.lineWidth = 1.1;
  ctx.stroke();
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(fx - 2.2, fy - 15.5, 4.4, 2.8);
  ctx.restore();

  // 6. Front heavy brushed-steel crash bollards guarding island approach
  drawUprightBollard(ctx, islandX + 24, islandY + topH - 4, 4.2, 13.5, 'steel');
  drawUprightBollard(ctx, islandX + islandW - 24, islandY + topH - 4, 4.2, 13.5, 'steel');
}

function drawTirBayNight(ctx: CanvasRenderingContext2D, _w: number, _h: number): void {
  // 1. Warm golden floodlight pool from tall diesel tower hood onto concrete deck
  drawRadialLightPool(
    ctx,
    102,
    24,
    82,
    34,
    'rgba(254, 238, 184, 0.44)',
    'rgba(251, 191, 36, 0.11)'
  );
  // Floodlight bar core
  ctx.fillStyle = 'rgba(255, 250, 224, 0.88)';
  rrect(ctx, 72, 8, 54, 2.6, 1.2);
  ctx.fill();

  // 2. Illuminated "TIR HIZLI DİZEL" header & dual backlit diesel LCD screens
  ctx.fillStyle = 'rgba(254, 240, 199, 0.34)';
  rrect(ctx, 64, 12, 70, 8.5, 1.5);
  ctx.fill();

  for (const lx of [63, 101]) {
    drawRadialLightPool(
      ctx,
      lx + 17,
      30,
      20,
      11,
      'rgba(254, 243, 199, 0.56)',
      'rgba(245, 158, 11, 0.14)'
    );
    ctx.fillStyle = 'rgba(254, 246, 208, 0.44)';
    rrect(ctx, lx + 1, 24.5, 32, 10.5, 1.5);
    ctx.fill();
  }

  // 3. Soft warm-white practical illumination on AdBlue tower
  drawRadialLightPool(
    ctx,
    191,
    32,
    38,
    22,
    'rgba(240, 249, 255, 0.3)',
    'rgba(254, 240, 200, 0.08)'
  );
  ctx.fillStyle = 'rgba(224, 242, 254, 0.44)';
  rrect(ctx, 178, 30.5, 26, 9, 1.4);
  ctx.fill();
}

// ============================================================================
// (g) STANDING 3D HAVA & SU — AIR & WATER PEDESTAL STATION (112 x 92)
// ============================================================================
function drawAirWaterDay(ctx: CanvasRenderingContext2D, w: number, _h: number): void {
  const padX = 10;
  const padY = 44;
  const padW = w - 24; // 88
  const topH = 30;
  const skirtH = 8;
  const cx = padX + padW / 2; // 54

  // 1. Small raised 3/4 sunlit concrete plinth
  drawObliqueConcreteSlab(ctx, padX, padY, padW, topH, skirtH, 8, 4409, {
    insetDeck: true,
  });

  // 2. Charming Upright Standing Blue-and-Steel Air & Water Pedestal Tower (x=34..74, y=6..64)
  const cabW = 38;
  const cabH = 56;
  const sideD = 6;
  const cabX = cx - cabW / 2 - 2; // 33
  const cabY = 8;

  ctx.save();
  // Cast tower shadow onto concrete plinth
  ctx.fillStyle = 'rgba(28, 22, 18, 0.28)';
  ctx.beginPath();
  ctx.moveTo(cabX + 3, cabY + cabH);
  ctx.lineTo(cabX + cabW + sideD + 5, cabY + cabH + 1);
  ctx.lineTo(cabX + cabW + sideD + 9, cabY + cabH + 7);
  ctx.lineTo(cabX + 7, cabY + cabH + 6);
  ctx.closePath();
  ctx.fill();

  // 3. Coiled YELLOW AIR HOSE hanging on left side of pedestal!
  ctx.save();
  // Hose hanger hook
  ctx.fillStyle = '#64748b';
  rrect(ctx, cabX - 5, cabY + 18, 5.5, 4, 1.2);
  ctx.fill();
  ctx.strokeStyle = OUTLINE_STEEL;
  ctx.lineWidth = 0.9;
  ctx.stroke();

  // Shadow of yellow hose loops
  ctx.strokeStyle = 'rgba(28, 22, 18, 0.22)';
  ctx.lineWidth = 3.2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(cabX - 7.5 + 1.5, cabY + 31 + i * 5.2 + 2, 7.2, 4.2, -0.1, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Feed stem into coil
  ctx.strokeStyle = '#ca8a04';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(cabX, cabY + 21);
  ctx.quadraticCurveTo(cabX - 9, cabY + 21, cabX - 9, cabY + 29);
  ctx.stroke();

  // Coiled warm yellow air hose loops
  for (let i = 2; i >= 0; i--) {
    const ly = cabY + 30 + i * 5.2;
    ctx.strokeStyle = OUTLINE_WARM;
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.ellipse(cabX - 7.5, ly, 7.2, 4.2, -0.1, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(cabX - 7.5, ly, 7.2, 4.2, -0.1, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(254, 249, 195, 0.72)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.ellipse(cabX - 7.8, ly - 0.7, 6.2, 3.1, -0.1, Math.PI * 0.95, Math.PI * 1.9);
    ctx.stroke();
  }

  // Metal tire-chuck air nozzle docked on left
  ctx.fillStyle = '#cbd5e1';
  rrect(ctx, cabX - 5.5, cabY + 42, 4.5, 7, 1.2);
  ctx.fill();
  ctx.strokeStyle = OUTLINE_STEEL;
  ctx.lineWidth = 0.9;
  ctx.stroke();
  ctx.restore();

  // 4. Coiled BLUE WATER HOSE + Brass Faucet on right side of pedestal!
  const rightWall = cabX + cabW + sideD; // 77
  ctx.save();
  // Brass water spigot/faucet
  const brassGrad = ctx.createLinearGradient(rightWall - 1, cabY + 17, rightWall + 7, cabY + 22);
  brassGrad.addColorStop(0, '#fde68a');
  brassGrad.addColorStop(0.5, '#d97706');
  brassGrad.addColorStop(1, '#92400e');
  ctx.fillStyle = brassGrad;
  rrect(ctx, rightWall - 1, cabY + 18, 7.5, 4, 1.2);
  ctx.fill();
  ctx.strokeStyle = OUTLINE_WARM;
  ctx.lineWidth = 0.85;
  ctx.stroke();
  // Cobalt T-valve handle
  ctx.fillStyle = '#1d4ed8';
  rrect(ctx, rightWall + 1.5, cabY + 15.8, 5, 2.4, 0.8);
  ctx.fill();

  // Shadow of blue water hose loops
  ctx.strokeStyle = 'rgba(28, 22, 18, 0.22)';
  ctx.lineWidth = 3.2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(rightWall + 7.5 + 1.5, cabY + 31 + i * 5.2 + 2, 7.2, 4.2, 0.1, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Coiled cobalt-blue water hose loops
  for (let i = 2; i >= 0; i--) {
    const ly = cabY + 30 + i * 5.2;
    ctx.strokeStyle = OUTLINE_STEEL;
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.ellipse(rightWall + 7.5, ly, 7.2, 4.2, 0.1, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(rightWall + 7.5, ly, 7.2, 4.2, 0.1, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(219, 234, 254, 0.65)';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.ellipse(rightWall + 7.2, ly - 0.7, 6.2, 3.1, 0.1, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
  }

  // Brass spray nozzle on lower right
  ctx.fillStyle = '#f59e0b';
  rrect(ctx, rightWall + 1.5, cabY + 42, 4.5, 7, 1.2);
  ctx.fill();
  ctx.strokeStyle = OUTLINE_WARM;
  ctx.lineWidth = 0.9;
  ctx.stroke();
  ctx.restore();

  // 5. Right 3D Extruded Side Wall of Pedestal
  ctx.fillStyle = '#1e3a8a';
  ctx.beginPath();
  ctx.moveTo(cabX + cabW - 1, cabY + 6);
  ctx.lineTo(cabX + cabW + sideD, cabY + 3.5);
  ctx.lineTo(cabX + cabW + sideD, cabY + cabH - 2.5);
  ctx.lineTo(cabX + cabW - 1, cabY + cabH);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = OUTLINE_STEEL;
  ctx.lineWidth = 1.3;
  ctx.stroke();

  // 6. Main Standing Cobalt-Blue & Brushed-Steel Pedestal Body
  const blueGrad = ctx.createLinearGradient(cabX, cabY + 6, cabX + cabW, cabY + cabH);
  blueGrad.addColorStop(0, '#3b82f6');
  blueGrad.addColorStop(0.45, '#1d4ed8');
  blueGrad.addColorStop(1, '#1e3a8a');
  ctx.fillStyle = blueGrad;
  rrect(ctx, cabX, cabY + 6, cabW, cabH - 6, 3.5);
  ctx.fill();

  // Dark steel mounting foot skirt
  ctx.fillStyle = '#334155';
  ctx.fillRect(cabX + 1, cabY + cabH - 5.5, cabW - 2, 5.5);

  // Crisp ivory-white steel front instrument panel
  const faceX = cabX + 3.5;
  const faceY = cabY + 9.5;
  const faceW = cabW - 7; // 31
  const faceH = cabH - 17; // 39
  const whiteGrad = ctx.createLinearGradient(faceX, faceY, faceX + faceW, faceY + faceH);
  whiteGrad.addColorStop(0, '#ffffff');
  whiteGrad.addColorStop(0.6, '#f8fafc');
  whiteGrad.addColorStop(1, '#dce4ee');
  ctx.fillStyle = whiteGrad;
  rrect(ctx, faceX, faceY, faceW, faceH, 2.5);
  ctx.fill();
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 0.8;
  ctx.stroke();

  // Crimson "HAVA & SU" crown bar
  const hdrH = 8.5;
  const redGrad = ctx.createLinearGradient(faceX, faceY, faceX, faceY + hdrH);
  redGrad.addColorStop(0, '#ef4444');
  redGrad.addColorStop(1, '#b91c1c');
  ctx.fillStyle = redGrad;
  rrect(ctx, faceX + 1, faceY + 1, faceW - 2, hdrH, 1.8);
  ctx.fill();

  ctx.font = '800 5.3px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('HAVA & SU', cabX + cabW / 2, faceY + hdrH / 2 + 1.2);

  // Classic Round White Analog Tire Pressure Dial Face
  const dialCx = cabX + cabW / 2;
  const dialCy = faceY + 19.5;
  const dialR = 7.8;

  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(dialCx, dialCy, dialR + 1.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fffbeb';
  ctx.beginPath();
  ctx.arc(dialCx, dialCy, dialR, 0, Math.PI * 2);
  ctx.fill();

  // Pressure scale arc
  ctx.strokeStyle = '#1d4ed8';
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.arc(dialCx, dialCy, dialR - 1.8, Math.PI * 0.78, Math.PI * 1.95);
  ctx.stroke();
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.arc(dialCx, dialCy, dialR - 1.8, Math.PI * 1.95, Math.PI * 2.24);
  ctx.stroke();

  // Red gauge needle pointing to 2.2 BAR
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(dialCx - 1, dialCy + 1);
  ctx.lineTo(dialCx + 3.8, dialCy - 3.4);
  ctx.stroke();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(dialCx, dialCy, 1.35, 0, Math.PI * 2);
  ctx.fill();

  // Curved glass glint
  ctx.fillStyle = 'rgba(255, 255, 255, 0.48)';
  ctx.beginPath();
  ctx.arc(dialCx - 2.3, dialCy - 2.3, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Compact digital BAR screen below dial
  const lcdX = faceX + 3;
  const lcdY = faceY + 29.8;
  const lcdW = faceW - 6;
  const lcdH = 7;
  ctx.fillStyle = '#0f172a';
  rrect(ctx, lcdX, lcdY, lcdW, lcdH, 1.5);
  ctx.fill();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 0.7;
  ctx.stroke();
  ctx.font = '700 4.9px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillStyle = '#fef3c7';
  ctx.fillText('2.2 BAR', dialCx, lcdY + lcdH / 2 + 0.3);

  // Pedestal front perimeter outline
  ctx.strokeStyle = OUTLINE_STEEL;
  ctx.lineWidth = 1.45;
  rrect(ctx, cabX, cabY + 6, cabW, cabH - 6, 3.5);
  ctx.stroke();

  // Sculpted 3D Brushed-Steel Top Hood Cap
  const capGrad = ctx.createLinearGradient(cabX, cabY, cabX + cabW + sideD, cabY + 7);
  capGrad.addColorStop(0, '#f8fafc');
  capGrad.addColorStop(0.55, '#cbd5e1');
  capGrad.addColorStop(1, '#94a3b8');
  ctx.fillStyle = capGrad;
  ctx.beginPath();
  ctx.moveTo(cabX - 1.5, cabY + 6.5);
  ctx.lineTo(cabX + 2.5, cabY + 1.5);
  ctx.lineTo(cabX + cabW + sideD + 1.5, cabY + 1.5);
  ctx.lineTo(cabX + cabW + sideD + 1.5, cabY + 4);
  ctx.lineTo(cabX + cabW + 0.5, cabY + 6.5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = OUTLINE_STEEL;
  ctx.lineWidth = 1.35;
  ctx.stroke();
  ctx.restore();

  // 7. Two cute standing yellow-black mini corner bollards at front of concrete plinth
  drawUprightBollard(ctx, padX + 12, padY + topH - 5, 3.4, 10.5, 'yellow');
  drawUprightBollard(ctx, padX + padW - 12, padY + topH - 5, 3.4, 10.5, 'yellow');
}

function drawAirWaterNight(ctx: CanvasRenderingContext2D, w: number, _h: number): void {
  const cx = 10 + (w - 24) / 2 - 2; // 52

  // 1. Warm golden overhead hood lamp pouring light down over tower & plinth
  drawRadialLightPool(
    ctx,
    cx,
    30,
    46,
    40,
    'rgba(254, 240, 192, 0.48)',
    'rgba(251, 191, 36, 0.12)'
  );
  drawRadialLightPool(
    ctx,
    cx,
    58,
    44,
    24,
    'rgba(254, 236, 180, 0.24)',
    'rgba(245, 158, 11, 0.05)'
  );

  // Warm hood lamp core bar
  ctx.fillStyle = 'rgba(255, 250, 224, 0.88)';
  rrect(ctx, cx - 13, 14, 26, 2.4, 1.1);
  ctx.fill();

  // Warm backlit analog dial glow
  drawRadialLightPool(
    ctx,
    cx,
    37,
    12,
    12,
    'rgba(254, 246, 208, 0.64)',
    'rgba(253, 224, 130, 0.16)'
  );

  // Backlit BAR digital readout
  ctx.fillStyle = 'rgba(254, 243, 199, 0.48)';
  rrect(ctx, cx - 12, 47.5, 24, 6, 1.2);
  ctx.fill();
}

function drawAirWaterLocked(ctx: CanvasRenderingContext2D, w: number, _h: number): void {
  const padX = 10;
  const padY = 30;
  const padW = w - 24; // 88
  const topH = 44;
  const skirtH = 8;
  const cx = padX + padW / 2; // 54
  const cy = padY + topH / 2; // 52

  // Clean 3/4 concrete plinth awaiting installation
  drawObliqueConcreteSlab(ctx, padX, padY, padW, topH, skirtH, 8, 4421, {
    muted: true,
    insetDeck: true,
  });

  // Reserved steel mounting plate with 4 anchor bolts
  const boxW = 58;
  const boxH = 26;
  const boxX = cx - boxW / 2;
  const boxY = cy - boxH / 2;

  ctx.save();
  ctx.fillStyle = 'rgba(51, 65, 85, 0.12)';
  rrect(ctx, boxX, boxY, boxW, boxH, 4);
  ctx.fill();
  ctx.strokeStyle = 'rgba(71, 85, 105, 0.55)';
  ctx.lineWidth = 1.3;
  ctx.setLineDash([4.5, 3.5]);
  ctx.stroke();
  ctx.setLineDash([]);

  for (const [bx, by] of [
    [boxX + 5, boxY + 5],
    [boxX + boxW - 5, boxY + 5],
    [boxX + 5, boxY + boxH - 5],
    [boxX + boxW - 5, boxY + boxH - 5],
  ]) {
    drawHexBolt(ctx, bx, by, 1.3);
  }

  ctx.font = '800 8.8px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(42, 34, 28, 0.78)';
  ctx.fillText('HAVA & SU', cx, cy + 0.4);
  ctx.restore();

  // Two cute upright mini orange cones guarding front corners
  drawUprightTrafficCone(ctx, padX + 14, padY + topH - 6, 0.82);
  drawUprightTrafficCone(ctx, padX + padW - 14, padY + topH - 6, 0.82);
}

// ============================================================================
// (h) CHUNKY 3D HAY DAY SURPRISE GIFT BOX (96 x 96)
//     3/4 Oblique Wooden-Gold Gift Box with Lush Red Satin Cross-Ribbons & Puffy Bow
// ============================================================================
function drawGiftBox(ctx: CanvasRenderingContext2D, w: number, _h: number): void {
  const cx = w / 2 - 2; // 46 (shifted slightly left to accommodate 3D right side depth)

  // 1. Soft multi-layer warm ground shadow under chunky 3D box
  ctx.save();
  ctx.fillStyle = 'rgba(42, 24, 12, 0.16)';
  ctx.beginPath();
  ctx.ellipse(cx + 5, 82, 36, 11.5, -0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(42, 24, 12, 0.26)';
  ctx.beginPath();
  ctx.ellipse(cx + 2.5, 80, 30, 8.5, -0.04, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Box 3/4 Oblique Coordinates
  const frontX = 16;
  const frontW = 50; // 16..66
  const bodyTopY = 44;
  const bodyBotY = 80;
  const sideDX = 12; // right 3D side wall spans x=66..78
  const sideDY = -7; // upward oblique recession

  // 2. LOWER BOX BODY — Front Wall (warm lacquered honey-gold / cream-wood finish)
  const frontGrad = ctx.createLinearGradient(frontX, bodyTopY, frontX, bodyBotY);
  frontGrad.addColorStop(0, '#fef3c7');
  frontGrad.addColorStop(0.45, '#fde68a');
  frontGrad.addColorStop(0.85, '#f5c65d');
  frontGrad.addColorStop(1, '#e1a73b');
  ctx.fillStyle = frontGrad;
  rrect(ctx, frontX, bodyTopY, frontW, bodyBotY - bodyTopY, 4.5);
  ctx.fill();

  // Subtle decorative warm wood-gold vertical panels & gold trim border on front wall
  ctx.save();
  rrect(ctx, frontX, bodyTopY, frontW, bodyBotY - bodyTopY, 4.5);
  ctx.clip();

  // Subtle glossy diagonal sheen across front face
  ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.beginPath();
  ctx.moveTo(frontX + 4, bodyTopY);
  ctx.lineTo(frontX + 18, bodyTopY);
  ctx.lineTo(frontX + 2, bodyBotY);
  ctx.lineTo(frontX - 10, bodyBotY);
  ctx.closePath();
  ctx.fill();

  // Lush crimson satin VERTICAL ribbon wrapping down front wall
  const ribW = 13;
  const fRibX = frontX + frontW / 2 - ribW / 2;
  const fRibGrad = ctx.createLinearGradient(fRibX, 0, fRibX + ribW, 0);
  fRibGrad.addColorStop(0, '#991b1b');
  fRibGrad.addColorStop(0.35, '#ef4444');
  fRibGrad.addColorStop(0.65, '#dc2626');
  fRibGrad.addColorStop(1, '#7f1d1d');
  ctx.fillStyle = fRibGrad;
  ctx.fillRect(fRibX, bodyTopY, ribW, bodyBotY - bodyTopY);

  // Gleaming gold ribbon piping edges
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(fRibX + 0.8, bodyTopY, 1.5, bodyBotY - bodyTopY);
  ctx.fillRect(fRibX + ribW - 2.3, bodyTopY, 1.5, bodyBotY - bodyTopY);

  // Rich warm contact shadow cast by chunky overhanging lid onto front body
  ctx.fillStyle = 'rgba(92, 38, 12, 0.34)';
  ctx.fillRect(frontX, bodyTopY, frontW, 6.5);
  ctx.restore();

  // 3. LOWER BOX BODY — Right 3D Oblique Side Wall (shaded honey-amber)
  const sideGrad = ctx.createLinearGradient(
    frontX + frontW,
    bodyTopY,
    frontX + frontW + sideDX,
    bodyBotY + sideDY
  );
  sideGrad.addColorStop(0, '#eab347');
  sideGrad.addColorStop(0.55, '#d1922b');
  sideGrad.addColorStop(1, '#b3721d');
  ctx.fillStyle = sideGrad;
  ctx.beginPath();
  ctx.moveTo(frontX + frontW - 1, bodyTopY);
  ctx.lineTo(frontX + frontW + sideDX, bodyTopY + sideDY);
  ctx.lineTo(frontX + frontW + sideDX, bodyBotY + sideDY);
  ctx.lineTo(frontX + frontW - 1, bodyBotY);
  ctx.closePath();
  ctx.fill();

  // Side crimson satin ribbon wrapping down the 3D right wall
  ctx.save();
  ctx.clip();
  const sRibX1 = frontX + frontW + sideDX * 0.25;
  const sRibX2 = frontX + frontW + sideDX * 0.72;
  ctx.fillStyle = '#991b1b';
  ctx.beginPath();
  ctx.moveTo(sRibX1, bodyTopY - 6);
  ctx.lineTo(sRibX2, bodyTopY - 8);
  ctx.lineTo(sRibX2, bodyBotY);
  ctx.lineTo(sRibX1, bodyBotY + 2);
  ctx.closePath();
  ctx.fill();

  // Gold edge on side ribbon
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // Lid overhang shadow onto right side wall
  ctx.fillStyle = 'rgba(78, 32, 10, 0.38)';
  ctx.beginPath();
  ctx.moveTo(frontX + frontW - 1, bodyTopY);
  ctx.lineTo(frontX + frontW + sideDX, bodyTopY + sideDY);
  ctx.lineTo(frontX + frontW + sideDX, bodyTopY + sideDY + 6.5);
  ctx.lineTo(frontX + frontW - 1, bodyTopY + 6.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Crisp storybook outline around lower box body
  ctx.strokeStyle = OUTLINE_WARM;
  ctx.lineWidth = 1.75;
  rrect(ctx, frontX, bodyTopY, frontW, bodyBotY - bodyTopY, 4.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(frontX + frontW - 1, bodyTopY);
  ctx.lineTo(frontX + frontW + sideDX, bodyTopY + sideDY);
  ctx.lineTo(frontX + frontW + sideDX, bodyBotY + sideDY);
  ctx.lineTo(frontX + frontW - 1, bodyBotY);
  ctx.closePath();
  ctx.stroke();

  // 4. CHUNKY OVERHANGING 3D LID (Front rim + Right side rim + Sunlit oblique top face!)
  const lidX = 12;
  const lidW = 58; // 12..70 (overhangs body cleanly!)
  const lidRimY = 34;
  const lidRimH = 12; // 34..46
  const lidSideDX = 13;
  const lidSideDY = -7.5;
  const lidTopBackY = 23; // oblique receding top face y=23..34

  // 4a. Lid front vertical rim
  const lidFrontGrad = ctx.createLinearGradient(lidX, lidRimY, lidX, lidRimY + lidRimH);
  lidFrontGrad.addColorStop(0, '#fffbeb');
  lidFrontGrad.addColorStop(0.5, '#fde68a');
  lidFrontGrad.addColorStop(1, '#eab347');
  ctx.fillStyle = lidFrontGrad;
  rrect(ctx, lidX, lidRimY, lidW, lidRimH, 3.2);
  ctx.fill();

  // Red satin ribbon band across front lid rim
  ctx.save();
  rrect(ctx, lidX, lidRimY, lidW, lidRimH, 3.2);
  ctx.clip();
  ctx.fillStyle = fRibGrad;
  ctx.fillRect(fRibX, lidRimY, ribW, lidRimH);
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(fRibX + 0.8, lidRimY, 1.5, lidRimH);
  ctx.fillRect(fRibX + ribW - 2.3, lidRimY, 1.5, lidRimH);
  ctx.restore();

  // 4b. Lid right 3D oblique rim
  ctx.fillStyle = '#d99b32';
  ctx.beginPath();
  ctx.moveTo(lidX + lidW - 1, lidRimY);
  ctx.lineTo(lidX + lidW + lidSideDX, lidRimY + lidSideDY);
  ctx.lineTo(lidX + lidW + lidSideDX, lidRimY + lidRimH + lidSideDY);
  ctx.lineTo(lidX + lidW - 1, lidRimY + lidRimH);
  ctx.closePath();
  ctx.fill();

  // Ribbon band across right lid rim
  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#b91c1c';
  ctx.beginPath();
  ctx.moveTo(lidX + lidW + lidSideDX * 0.24, lidRimY - 8);
  ctx.lineTo(lidX + lidW + lidSideDX * 0.72, lidRimY - 10);
  ctx.lineTo(lidX + lidW + lidSideDX * 0.72, lidRimY + lidRimH);
  ctx.lineTo(lidX + lidW + lidSideDX * 0.24, lidRimY + lidRimH + 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();

  // 4c. Sunlit Oblique Top Face of Lid
  const topGrad = ctx.createLinearGradient(lidX, lidTopBackY, lidX + lidW + lidSideDX, lidRimY + 4);
  topGrad.addColorStop(0, '#fffef7');
  topGrad.addColorStop(0.5, '#fef3c7');
  topGrad.addColorStop(1, '#fde68a');
  ctx.fillStyle = topGrad;
  ctx.beginPath();
  ctx.moveTo(lidX + 1.5, lidRimY + 0.5);
  ctx.lineTo(lidX + lidSideDX + 1.5, lidTopBackY);
  ctx.lineTo(lidX + lidW + lidSideDX - 0.5, lidTopBackY);
  ctx.lineTo(lidX + lidW - 0.5, lidRimY + 0.5);
  ctx.closePath();
  ctx.fill();

  // Crossed crimson satin ribbons clipped to the sunlit top lid face!
  ctx.save();
  ctx.clip();
  // Horizontal cross ribbon (parallel to front edge)
  const hMidY = (lidTopBackY + lidRimY) / 2;
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(lidX, hMidY - 3.2, lidW + lidSideDX + 4, 6.4);
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(lidX, hMidY - 2.8, lidW + lidSideDX + 4, 1.1);
  ctx.fillRect(lidX, hMidY + 1.7, lidW + lidSideDX + 4, 1.1);

  // Depth-receding vertical ribbon across top lid
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.moveTo(fRibX, lidRimY + 2);
  ctx.lineTo(fRibX + lidSideDX, lidTopBackY - 1);
  ctx.lineTo(fRibX + ribW + lidSideDX, lidTopBackY - 1);
  ctx.lineTo(fRibX + ribW, lidRimY + 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 1.25;
  ctx.stroke();

  // Sunlit glossy paper edge catchlight along front lip of lid
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(lidX + 3, lidRimY - 0.5);
  ctx.lineTo(lidX + lidW - 2, lidRimY - 0.5);
  ctx.stroke();
  ctx.restore();

  // Crisp storybook outlines for all 3 faces of lid
  ctx.strokeStyle = OUTLINE_WARM;
  ctx.lineWidth = 1.7;
  rrect(ctx, lidX, lidRimY, lidW, lidRimH, 3.2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(lidX + lidW - 1, lidRimY);
  ctx.lineTo(lidX + lidW + lidSideDX, lidRimY + lidSideDY);
  ctx.lineTo(lidX + lidW + lidSideDX, lidRimY + lidRimH + lidSideDY);
  ctx.lineTo(lidX + lidW - 1, lidRimY + lidRimH);
  ctx.closePath();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(lidX + 1.5, lidRimY + 0.5);
  ctx.lineTo(lidX + lidSideDX + 1.5, lidTopBackY);
  ctx.lineTo(lidX + lidW + lidSideDX - 0.5, lidTopBackY);
  ctx.lineTo(lidX + lidW - 0.5, lidRimY + 0.5);
  ctx.closePath();
  ctx.stroke();

  // 5. PUFFY SCULPTED 3D HAY DAY SATIN TOP BOW + TRAILING NOTCHED RIBBONS
  const bowX = 47;
  const bowY = 26;

  ctx.save();
  // Soft bow shadow onto lid top
  ctx.fillStyle = 'rgba(120, 48, 12, 0.26)';
  ctx.beginPath();
  ctx.ellipse(bowX + 1.5, bowY + 4, 20, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Two playful V-notched ribbon tails curling down over the front rim of the lid
  for (const dir of [-1, 1] as const) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(bowX + dir * 2, bowY + 2);
    ctx.quadraticCurveTo(bowX + dir * 13, bowY + 10, bowX + dir * 18, bowY + 23);
    ctx.lineTo(bowX + dir * 13, bowY + 21);
    ctx.lineTo(bowX + dir * 10.5, bowY + 25.5);
    ctx.quadraticCurveTo(bowX + dir * 6, bowY + 14, bowX + dir * 1, bowY + 6);
    ctx.closePath();

    const tailGrad = ctx.createLinearGradient(bowX, bowY, bowX + dir * 18, bowY + 24);
    tailGrad.addColorStop(0, '#991b1b');
    tailGrad.addColorStop(0.5, '#ef4444');
    tailGrad.addColorStop(1, '#b91c1c');
    ctx.fillStyle = tailGrad;
    ctx.fill();

    ctx.strokeStyle = OUTLINE_WARM;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Inner gold thread trim on ribbon tail
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(bowX + dir * 3, bowY + 4.5);
    ctx.quadraticCurveTo(bowX + dir * 11, bowY + 12, bowX + dir * 14.5, bowY + 20.5);
    ctx.stroke();
    ctx.restore();
  }

  // Helper for plump puffy storybook satin bow loops
  const drawPuffyBowLoop = (
    angle: number,
    len: number,
    wid: number,
    topCol: string,
    midCol: string,
    deepCol: string
  ): void => {
    ctx.save();
    ctx.translate(bowX, bowY);
    ctx.rotate(angle);

    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(len * 0.25, -wid * 1.1, len * 1.08, -wid * 0.95, len, 0);
    ctx.bezierCurveTo(len * 1.05, wid * 0.92, len * 0.25, wid * 1.02, 0, 0);
    ctx.closePath();

    const g = ctx.createLinearGradient(0, -wid, len, wid);
    g.addColorStop(0, deepCol);
    g.addColorStop(0.38, topCol);
    g.addColorStop(0.75, midCol);
    g.addColorStop(1, deepCol);
    ctx.fillStyle = g;
    ctx.fill();

    // Crisp espresso storybook outline
    ctx.strokeStyle = OUTLINE_WARM;
    ctx.lineWidth = 1.65;
    ctx.stroke();

    // Deep velvet inner crease shadow
    ctx.beginPath();
    ctx.moveTo(len * 0.14, 0.5);
    ctx.quadraticCurveTo(len * 0.54, -wid * 0.28, len * 0.76, 0.5);
    ctx.quadraticCurveTo(len * 0.54, wid * 0.3, len * 0.14, 0.5);
    ctx.closePath();
    ctx.fillStyle = 'rgba(105, 16, 16, 0.58)';
    ctx.fill();

    // Glossy sunlit satin rim highlight
    ctx.strokeStyle = 'rgba(255, 236, 236, 0.72)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(len * 0.24, -wid * 0.5);
    ctx.quadraticCurveTo(len * 0.62, -wid * 0.65, len * 0.84, -wid * 0.26);
    ctx.stroke();

    ctx.restore();
  };

  // Upper back puffy loops (rising generously above lid!)
  drawPuffyBowLoop(-Math.PI * 0.68, 21, 11.5, '#f87171', '#dc2626', '#991b1b');
  drawPuffyBowLoop(-Math.PI * 0.32, 21, 11.5, '#f87171', '#dc2626', '#991b1b');

  // Wide front main puffy loops
  drawPuffyBowLoop(Math.PI * 0.95, 25, 12.5, '#fca5a5', '#ef4444', '#991b1b');
  drawPuffyBowLoop(Math.PI * 0.05, 25, 12.5, '#fca5a5', '#ef4444', '#991b1b');

  // Plump sculpted center satin knot with crisp outline & highlight
  const knotGrad = ctx.createRadialGradient(bowX - 2.4, bowY - 2.4, 1, bowX, bowY, 8.2);
  knotGrad.addColorStop(0, '#fca5a5');
  knotGrad.addColorStop(0.42, '#ef4444');
  knotGrad.addColorStop(1, '#991b1b');
  ctx.fillStyle = knotGrad;
  ctx.beginPath();
  ctx.ellipse(bowX, bowY, 7.8, 6.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = OUTLINE_WARM;
  ctx.lineWidth = 1.65;
  ctx.stroke();

  // Warm gold ring detail & sunlit specular glint on center knot
  ctx.strokeStyle = 'rgba(253, 224, 71, 0.68)';
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.ellipse(bowX, bowY, 6.2, 5.2, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.68)';
  ctx.beginPath();
  ctx.ellipse(bowX - 2.4, bowY - 2.2, 2.6, 1.5, -0.45, 0, Math.PI * 2);
  ctx.fill();

  // Subtle warm storybook star glint on upper-left lid corner (non-neon!)
  const drawStarGlint = (sx: number, sy: number, r: number) => {
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.moveTo(sx, sy - r);
    ctx.quadraticCurveTo(sx + r * 0.18, sy - r * 0.18, sx + r, sy);
    ctx.quadraticCurveTo(sx + r * 0.18, sy + r * 0.18, sx, sy + r);
    ctx.quadraticCurveTo(sx - r * 0.18, sy + r * 0.18, sx - r, sy);
    ctx.quadraticCurveTo(sx - r * 0.18, sy - r * 0.18, sx, sy - r);
    ctx.closePath();
    ctx.fill();
  };
  drawStarGlint(22, 18, 4.2);
  drawStarGlint(76, 16, 3.2);

  ctx.restore();
}

export function generateStationPropsTextures(scene: Phaser.Scene): void {
  // (a) Standing 3D Underground Fuel Tank Depot + practical safety-lamp night overlay
  makeTex(scene, 'prop_tank_pad', TANK_PAD_TEX_W, TANK_PAD_TEX_H, drawTankPadDay);
  makeTex(scene, 'prop_tank_pad_night', TANK_PAD_TEX_W, TANK_PAD_TEX_H, drawTankPadNight);

  // (b) Standing 3D Forecourt Fuel Dispenser Island (Active, Night Glow, Locked Bay)
  makeTex(scene, 'prop_pump_active', PUMP_TEX_W, PUMP_TEX_H, drawPumpActiveDay);
  makeTex(scene, 'prop_pump_active_night', PUMP_TEX_W, PUMP_TEX_H, drawPumpActiveNight);
  makeTex(scene, 'prop_pump_locked', PUMP_TEX_W, PUMP_TEX_H, drawPumpLockedDay);

  // (c) Standing 3D Highway Price Totem Pylon + warm backlit night overlay
  makeTex(scene, 'prop_totem_day', TOTEM_TEX_W, TOTEM_TEX_H, drawTotemDay);
  makeTex(scene, 'prop_totem_night', TOTEM_TEX_W, TOTEM_TEX_H, drawTotemNight);

  // (c2) Standing 3D Cozy Welcome Signboard (Day + Warm Top Spotlight Night)
  makeTex(
    scene,
    'prop_comfort_sign_day',
    COMFORT_SIGN_TEX_W,
    COMFORT_SIGN_TEX_H,
    drawComfortSignDay
  );
  makeTex(
    scene,
    'prop_comfort_sign_night',
    COMFORT_SIGN_TEX_W,
    COMFORT_SIGN_TEX_H,
    drawComfortSignNight
  );

  // (d) 3D Oblique Canopy Fascia Sign Plaques (Standard, Prestige Gold, Backlit Night)
  makeTex(scene, 'prop_canopy_plaque', CANOPY_SIGN_TEX_W, CANOPY_SIGN_TEX_H, (ctx, w, h) =>
    drawCanopyPlaqueBase(ctx, w, h, false)
  );
  makeTex(scene, 'prop_canopy_plaque_gold', CANOPY_SIGN_TEX_W, CANOPY_SIGN_TEX_H, (ctx, w, h) =>
    drawCanopyPlaqueBase(ctx, w, h, true)
  );
  makeTex(
    scene,
    'prop_canopy_plaque_night',
    CANOPY_SIGN_TEX_W,
    CANOPY_SIGN_TEX_H,
    drawCanopyPlaqueNight
  );

  // (e) Standing 3D Horizontal Dual-Side Fuel Dispenser Island (Active, Night Glow, Locked Bay)
  makeTex(
    scene,
    'prop_pump_horiz_active',
    PUMP_HORIZ_TEX_W,
    PUMP_HORIZ_TEX_H,
    drawPumpHorizActiveDay
  );
  makeTex(
    scene,
    'prop_pump_horiz_active_night',
    PUMP_HORIZ_TEX_W,
    PUMP_HORIZ_TEX_H,
    drawPumpHorizActiveNight
  );
  makeTex(
    scene,
    'prop_pump_horiz_locked',
    PUMP_HORIZ_TEX_W,
    PUMP_HORIZ_TEX_H,
    drawPumpHorizLockedDay
  );

  // (f) Standing 3D TIR / Truck Fast-Diesel Fueling Bay (Day + Warm Floodlight Night)
  makeTex(scene, 'prop_tir_bay', TIR_BAY_TEX_W, TIR_BAY_TEX_H, drawTirBayDay);
  makeTex(scene, 'prop_tir_bay_night', TIR_BAY_TEX_W, TIR_BAY_TEX_H, drawTirBayNight);

  // (g) Standing 3D Hava & Su — Air & Water Pedestal Station (Day, Night Lamp, Locked Plinth)
  makeTex(scene, 'prop_air_water_day', AIR_WATER_TEX_W, AIR_WATER_TEX_H, drawAirWaterDay);
  makeTex(scene, 'prop_air_water_night', AIR_WATER_TEX_W, AIR_WATER_TEX_H, drawAirWaterNight);
  makeTex(scene, 'prop_air_water_locked', AIR_WATER_TEX_W, AIR_WATER_TEX_H, drawAirWaterLocked);

  // (h) Chunky 3D Hay Day Surprise Gift Box
  makeTex(scene, 'prop_gift_box', GIFT_BOX_TEX_W, GIFT_BOX_TEX_H, drawGiftBox);
}
