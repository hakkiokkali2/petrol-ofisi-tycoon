import Phaser from 'phaser';

export const TANK_PAD_TEX_W = 196;
export const TANK_PAD_TEX_H = 296;
export const PUMP_TEX_W = 112;
export const PUMP_TEX_H = 224;
export const PUMP_HORIZ_TEX_W = 240;
export const PUMP_HORIZ_TEX_H = 68;
export const TIR_BAY_TEX_W = 280;
export const TIR_BAY_TEX_H = 72;
export const TOTEM_TEX_W = 200;
export const TOTEM_TEX_H = 144;
export const CANOPY_SIGN_TEX_W = 460;
export const CANOPY_SIGN_TEX_H = 56;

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
  dx = 6,
  dy = 8,
  strength = 1
): void {
  ctx.save();
  ctx.fillStyle = `rgba(15, 23, 42, ${(0.14 * strength).toFixed(3)})`;
  rrect(ctx, x + dx, y + dy, w, h, r + 2);
  ctx.fill();
  ctx.fillStyle = `rgba(15, 23, 42, ${(0.22 * strength).toFixed(3)})`;
  rrect(ctx, x + Math.max(2, dx * 0.38), y + Math.max(2.5, dy * 0.4), w, h, r);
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
    const size = 1 + rand() * 1.9;
    ctx.fillStyle = colors[Math.floor(rand() * colors.length)];
    ctx.fillRect(gx, gy, size, size * (0.7 + rand() * 0.55));
  }
  // Subtle horizontal broom-finish micro streaks
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 0.7;
  for (let sy = y + 4; sy < y + h - 3; sy += 5.5) {
    ctx.beginPath();
    ctx.moveTo(x + 2, sy);
    ctx.lineTo(x + w - 2, sy + (rand() - 0.5) * 1.2);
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
  ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.12, y);
  ctx.lineTo(x + w * 0.3, y);
  ctx.lineTo(x + w * 0.06, y + h);
  ctx.lineTo(x - w * 0.08, y + h);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = `rgba(255, 255, 255, ${(alpha * 0.5).toFixed(3)})`;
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
  g.addColorStop(1, 'rgba(255, 245, 210, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSafetyBollard(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius = 6.2
): void {
  ctx.save();
  // Square bolted steel mounting baseplate
  const bp = radius * 1.38;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.26)';
  rrect(ctx, cx - bp + 2.4, cy - bp + 3, bp * 2, bp * 2, 2.5);
  ctx.fill();

  const plateGrad = ctx.createLinearGradient(cx - bp, cy - bp, cx + bp, cy + bp);
  plateGrad.addColorStop(0, '#94a3b8');
  plateGrad.addColorStop(1, '#475569');
  ctx.fillStyle = plateGrad;
  rrect(ctx, cx - bp, cy - bp, bp * 2, bp * 2, 2.2);
  ctx.fill();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 0.9;
  ctx.stroke();

  // 4 corner anchor bolts
  const bo = bp - 2.2;
  ctx.fillStyle = '#e2e8f0';
  for (const [bx, by] of [
    [cx - bo, cy - bo],
    [cx + bo, cy - bo],
    [cx - bo, cy + bo],
    [cx + bo, cy + bo],
  ]) {
    ctx.beginPath();
    ctx.arc(bx, by, 1.05, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cast shadow of cylindrical steel post toward SE
  ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
  ctx.beginPath();
  ctx.ellipse(cx + 3.2, cy + 3.8, radius * 1.08, radius * 0.9, 0.35, 0, Math.PI * 2);
  ctx.fill();

  // Outer black rubber/steel base collar
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 1.1, 0, Math.PI * 2);
  ctx.fill();

  // Safety hazard yellow post cap
  const capGrad = ctx.createRadialGradient(
    cx - radius * 0.35,
    cy - radius * 0.35,
    0.8,
    cx,
    cy,
    radius
  );
  capGrad.addColorStop(0, '#fef08a');
  capGrad.addColorStop(0.55, '#eab308');
  capGrad.addColorStop(1, '#a16207');
  ctx.fillStyle = capGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();

  // Black high-contrast warning collar ring
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.62, 0, Math.PI * 2);
  ctx.stroke();

  // Sunlit specular glint on dome top-left
  ctx.fillStyle = 'rgba(255, 255, 255, 0.62)';
  ctx.beginPath();
  ctx.arc(cx - radius * 0.3, cy - radius * 0.3, radius * 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHexBolt(ctx: CanvasRenderingContext2D, x: number, y: number, r = 1.9): void {
  ctx.save();
  // Recessed washer shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
  ctx.beginPath();
  ctx.arc(x + 0.5, y + 0.6, r + 0.5, 0, Math.PI * 2);
  ctx.fill();

  // Hex bolt head
  ctx.fillStyle = '#cbd5e1';
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 0.65;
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

  // Specular top-left glint
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.beginPath();
  ctx.arc(x - r * 0.28, y - r * 0.28, r * 0.36, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawTankManholeHatch(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  collarColor: string,
  collarDark: string,
  letter: string
): void {
  ctx.save();
  const outerR = 23.5;

  // Recessed concrete sump bezel shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
  ctx.beginPath();
  ctx.arc(cx + 1.8, cy + 2.2, outerR + 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Cast iron outer concrete-embedded collar ring
  const rimGrad = ctx.createLinearGradient(cx - outerR, cy - outerR, cx + outerR, cy + outerR);
  rimGrad.addColorStop(0, '#94a3b8');
  rimGrad.addColorStop(0.5, '#64748b');
  rimGrad.addColorStop(1, '#334155');
  ctx.fillStyle = rimGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, outerR + 1.2, 0, Math.PI * 2);
  ctx.fill();

  // Heavy steel hinge knuckle on left edge
  ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
  rrect(ctx, cx - outerR - 3.5, cy - 5.5, 7.5, 12.5, 2);
  ctx.fill();
  const hingeGrad = ctx.createLinearGradient(cx - outerR - 4, cy - 6, cx - outerR + 3, cy + 6);
  hingeGrad.addColorStop(0, '#cbd5e1');
  hingeGrad.addColorStop(0.5, '#64748b');
  hingeGrad.addColorStop(1, '#334155');
  ctx.fillStyle = hingeGrad;
  rrect(ctx, cx - outerR - 4.2, cy - 6, 7.2, 12, 1.8);
  ctx.fill();
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 0.8;
  ctx.stroke();
  // Hinge pin line
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx - outerR - 1.5, cy - 4.5);
  ctx.lineTo(cx - outerR - 1.5, cy + 4.5);
  ctx.stroke();

  // Color-coded fuel grade collar ring (matte industrial enamel)
  const collarGrad = ctx.createLinearGradient(cx - outerR, cy - outerR, cx + outerR, cy + outerR);
  collarGrad.addColorStop(0, collarColor);
  collarGrad.addColorStop(1, collarDark);
  ctx.fillStyle = collarGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, outerR - 1, 0, Math.PI * 2);
  ctx.fill();

  // Sunlit top-left edge highlight on collar
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(cx, cy, outerR - 1.8, Math.PI * 0.82, Math.PI * 1.68);
  ctx.stroke();

  // Recessed dark gasket seam between collar and steel lid
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(cx, cy, 17.6, 0, Math.PI * 2);
  ctx.fill();

  // Brushed galvanized steel manhole lid
  const lidGrad = ctx.createLinearGradient(cx - 16, cy - 16, cx + 16, cy + 16);
  lidGrad.addColorStop(0, '#eef2f6');
  lidGrad.addColorStop(0.48, '#cbd5e1');
  lidGrad.addColorStop(1, '#8594a6');
  ctx.fillStyle = lidGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 16.5, 0, Math.PI * 2);
  ctx.fill();

  // Concentric machined groove + subtle tread ticks on steel lid
  ctx.strokeStyle = 'rgba(51, 65, 85, 0.35)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.arc(cx, cy, 13.8, 0, Math.PI * 2);
  ctx.stroke();

  // 8 hex flange bolts evenly spaced around the collar flange
  const boltCircleR = 20.1;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    drawHexBolt(ctx, cx + Math.cos(a) * boltCircleR, cy + Math.sin(a) * boltCircleR, 1.75);
  }

  // Recessed stainless lifting handle bar on right side of lid
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.38)';
  rrect(ctx, cx + 10.6, cy - 5.2, 4.4, 10.4, 1.6);
  ctx.fill();
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx + 12.6, cy - 4);
  ctx.lineTo(cx + 12.6, cy + 4);
  ctx.stroke();
  ctx.restore();

  // Center stamped fuel medallion with crisp metallic rim
  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  ctx.beginPath();
  ctx.arc(cx + 0.6, cy + 0.8, 9.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(cx, cy, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = collarColor;
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.lineWidth = 0.75;
  ctx.beginPath();
  ctx.arc(cx, cy, 10.6, 0, Math.PI * 2);
  ctx.stroke();

  // Crisp center letter (B / D / L)
  ctx.font = '800 12.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(15, 23, 42, 0.18)';
  ctx.fillText(letter, cx, cy + 1.2);
  ctx.fillStyle = collarDark;
  ctx.fillText(letter, cx, cy + 0.5);

  ctx.restore();
}

function drawPressureGaugeBox(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.save();
  // Cast shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  rrect(ctx, x + 2, y + 2.5, 22, 26, 3);
  ctx.fill();

  // Weatherproof galvanized steel instrument box
  const boxGrad = ctx.createLinearGradient(x, y, x + 22, y + 26);
  boxGrad.addColorStop(0, '#e2e8f0');
  boxGrad.addColorStop(0.55, '#b8c4d2');
  boxGrad.addColorStop(1, '#64748b');
  ctx.fillStyle = boxGrad;
  rrect(ctx, x, y, 22, 26, 3);
  ctx.fill();
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Brass bottom compression fitting
  ctx.fillStyle = '#b45309';
  ctx.fillRect(x + 9, y + 25.5, 4, 3.5);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(x + 9.5, y + 25.8, 1.5, 2.8);

  // Circular steel pressure dial bezel
  const gx = x + 11;
  const gy = y + 11;
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.arc(gx, gy, 7.2, 0, Math.PI * 2);
  ctx.fill();

  // Crisp white instrument dial face
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(gx, gy, 5.8, 0, Math.PI * 2);
  ctx.fill();

  // Subtle dial scale arc & red danger zone
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.arc(gx, gy, 4.3, Math.PI * 0.75, Math.PI * 2.05);
  ctx.stroke();
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(gx, gy, 4.3, Math.PI * 2.05, Math.PI * 2.28);
  ctx.stroke();

  // Gauge needle
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(gx, gy);
  ctx.lineTo(gx + 3.4, gy - 2.3);
  ctx.stroke();
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.arc(gx, gy, 1.1, 0, Math.PI * 2);
  ctx.fill();

  // Tiny recessed status indicator lamp below dial
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(x + 5, y + 20.5, 12, 3);
  ctx.fillStyle = '#16a34a';
  ctx.beginPath();
  ctx.arc(x + 8.5, y + 22, 1.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d97706';
  ctx.beginPath();
  ctx.arc(x + 13.5, y + 22, 1.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// ============================================================================
// (a) UNDERGROUND FUEL TANK PAD (196 x 296)
// ============================================================================
function drawTankPadDay(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const padX = 12;
  const padY = 12;
  const padW = w - 28; // 168
  const padH = h - 28; // 268

  // 1. Multi-layer directional daylight shadow onto forecourt asphalt
  drawMultiLayerShadow(ctx, padX, padY, padW, padH, 12, 6, 8, 1.0);

  // 2. Outer bevelled concrete containment curb apron
  const curbGrad = ctx.createLinearGradient(padX, padY, padX + padW, padY + padH);
  curbGrad.addColorStop(0, '#dfe5ec');
  curbGrad.addColorStop(0.5, '#bfc8d4');
  curbGrad.addColorStop(1, '#8c99aa');
  ctx.fillStyle = curbGrad;
  rrect(ctx, padX, padY, padW, padH, 12);
  ctx.fill();

  // Sunlit top-left outer chamfer highlight & shaded bottom-right lip
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 1.6;
  rrect(ctx, padX + 1, padY + 1, padW - 2, padH - 2, 11);
  ctx.stroke();

  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.5;
  rrect(ctx, padX, padY, padW, padH, 12);
  ctx.stroke();

  // 3. Inner brushed concrete containment deck
  const deckX = padX + 7;
  const deckY = padY + 7;
  const deckW = padW - 14; // 154
  const deckH = padH - 14; // 254

  const deckGrad = ctx.createLinearGradient(deckX, deckY, deckX + deckW, deckY + deckH);
  deckGrad.addColorStop(0, '#d7dee7');
  deckGrad.addColorStop(0.55, '#c8d1dc');
  deckGrad.addColorStop(1, '#b3becb');
  ctx.fillStyle = deckGrad;
  rrect(ctx, deckX, deckY, deckW, deckH, 8);
  ctx.fill();

  ctx.save();
  rrect(ctx, deckX, deckY, deckW, deckH, 8);
  ctx.clip();

  // Realistic brushed concrete aggregate speckle
  drawConcreteAggregate(ctx, deckX, deckY, deckW, deckH, 7731, 420, [
    'rgba(100, 116, 139, 0.16)',
    'rgba(71, 85, 105, 0.12)',
    'rgba(248, 250, 252, 0.22)',
    'rgba(148, 163, 184, 0.18)',
  ]);

  // Subtle top-left inset curb shadow around recessed containment slab
  ctx.fillStyle = 'rgba(15, 23, 42, 0.12)';
  ctx.fillRect(deckX, deckY, deckW, 3.5);
  ctx.fillRect(deckX, deckY, 3.5, deckH);

  // Saw-cut concrete expansion control joints separating the 3 fuel bay sections
  const jointYs = [h / 2 - 30, h / 2 + 30];
  for (const jy of jointYs) {
    ctx.strokeStyle = 'rgba(51, 65, 85, 0.34)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(deckX + 2, jy);
    ctx.lineTo(deckX + deckW - 2, jy);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(deckX + 2, jy + 1.3);
    ctx.lineTo(deckX + deckW - 2, jy + 1.3);
    ctx.stroke();
  }

  // Painted yellow-and-black tanker loading apron safety edge strip on right border
  const stripeX = deckX + deckW - 7;
  ctx.fillStyle = '#eab308';
  ctx.fillRect(stripeX, deckY + 26, 5, deckH - 52);
  ctx.fillStyle = '#1e293b';
  for (let sy = deckY + 28; sy < deckY + deckH - 30; sy += 14) {
    ctx.fillRect(stripeX, sy, 5, 6);
  }

  ctx.restore();

  // Inner curb perimeter line
  ctx.strokeStyle = 'rgba(71, 85, 105, 0.45)';
  ctx.lineWidth = 1.1;
  rrect(ctx, deckX, deckY, deckW, deckH, 8);
  ctx.stroke();

  // 4. Recessed stainless steel linear drainage grate strip on right half
  const drainX = 140;
  const drainY = 44;
  const drainW = 16;
  const drainH = h - 88; // 208
  ctx.save();
  // Dark concrete channel surround
  ctx.fillStyle = '#475569';
  rrect(ctx, drainX - 1.5, drainY - 1.5, drainW + 3, drainH + 3, 2.5);
  ctx.fill();
  // Dark recessed sump trench underneath grate
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(drainX, drainY, drainW, drainH);

  // Crisp stainless longitudinal side rails
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(drainX, drainY, 2, drainH);
  ctx.fillRect(drainX + drainW - 2, drainY, 2, drainH);

  // Repeating transverse steel grate slats with top catchlight
  for (let gy = drainY + 3; gy < drainY + drainH - 2; gy += 6) {
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(drainX + 1.5, gy, drainW - 3, 2.6);
    ctx.fillStyle = 'rgba(241, 245, 249, 0.65)';
    ctx.fillRect(drainX + 1.5, gy, drainW - 3, 0.9);
  }
  // Center reinforcing spine bar
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(drainX + drainW / 2 - 0.9, drainY, 1.8, drainH);
  ctx.restore();

  // 5. Stainless steel vent pipe manifold & pressure gauge boxes on left edge
  const pipeX = 32;
  const pipeTop = 48;
  const pipeBot = h - 48;
  const hatchXs = w / 2; // 98
  const hatchYs = [h / 2 - 60, h / 2, h / 2 + 60]; // 88, 148, 208

  ctx.save();
  // Steel mounting stanchion plates bolted to concrete
  for (const sy of [60, 118, 178, 236]) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
    rrect(ctx, pipeX - 7, sy - 4, 17, 10, 2);
    ctx.fill();
    ctx.fillStyle = '#64748b';
    rrect(ctx, pipeX - 8, sy - 5, 16, 10, 2);
    ctx.fill();
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(pipeX - 6.5, sy - 3.5, 2, 2);
    ctx.fillRect(pipeX + 4.5, sy - 3.5, 2, 2);
  }

  // 3 horizontal feeder stubs connecting manifold into each underground hatch vault
  for (const hy of hatchYs) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
    ctx.fillRect(pipeX + 2, hy - 1.5, 36, 7);

    const stubGrad = ctx.createLinearGradient(0, hy - 3.5, 0, hy + 3.5);
    stubGrad.addColorStop(0, '#f1f5f9');
    stubGrad.addColorStop(0.45, '#cbd5e1');
    stubGrad.addColorStop(1, '#475569');
    ctx.fillStyle = stubGrad;
    ctx.fillRect(pipeX + 2, hy - 3.5, 34, 7);

    // Flanged coupling collar mid-pipe
    ctx.fillStyle = '#475569';
    ctx.fillRect(pipeX + 18, hy - 5, 4.5, 10);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(pipeX + 19, hy - 4.5, 1.5, 9);
  }

  // Cast shadow of main vertical stainless collector header pipe
  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  rrect(ctx, pipeX - 2, pipeTop + 2, 10.5, pipeBot - pipeTop, 5);
  ctx.fill();

  // Main vertical stainless steel vapor-recovery manifold header pipe
  const mainPipeGrad = ctx.createLinearGradient(pipeX - 4.5, 0, pipeX + 4.5, 0);
  mainPipeGrad.addColorStop(0, '#94a3b8');
  mainPipeGrad.addColorStop(0.32, '#f8fafc');
  mainPipeGrad.addColorStop(0.68, '#cbd5e1');
  mainPipeGrad.addColorStop(1, '#475569');
  ctx.fillStyle = mainPipeGrad;
  rrect(ctx, pipeX - 4.5, pipeTop, 9, pipeBot - pipeTop, 4.5);
  ctx.fill();
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 0.85;
  ctx.stroke();

  // Brushed stainless gooseneck vent caps at top and bottom of manifold
  for (const vy of [pipeTop + 2, pipeBot - 2]) {
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(pipeX, vy, 5.8, 0, Math.PI * 2);
    ctx.fill();
    const capGrad = ctx.createRadialGradient(pipeX - 1.8, vy - 1.8, 0.5, pipeX, vy, 5.2);
    capGrad.addColorStop(0, '#f8fafc');
    capGrad.addColorStop(0.6, '#cbd5e1');
    capGrad.addColorStop(1, '#475569');
    ctx.fillStyle = capGrad;
    ctx.beginPath();
    ctx.arc(pipeX, vy, 4.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Two industrial pressure gauge dial boxes mounted along the manifold
  drawPressureGaugeBox(ctx, 41, 105);
  drawPressureGaugeBox(ctx, 41, 165);
  ctx.restore();

  // 6. Three hyper-detailed bolted circular steel fuel manhole hatches
  // Vertically aligned at y = 296/2 - 60 (88), 296/2 (148), 296/2 + 60 (208)
  drawTankManholeHatch(ctx, hatchXs, hatchYs[0], '#16a34a', '#14532d', 'B');
  drawTankManholeHatch(ctx, hatchXs, hatchYs[1], '#d97706', '#78350f', 'D');
  drawTankManholeHatch(ctx, hatchXs, hatchYs[2], '#0284c7', '#0c4a6e', 'L');

  // 7. Four corner yellow-and-black steel safety bollards
  drawSafetyBollard(ctx, 27, 27, 6.2);
  drawSafetyBollard(ctx, w - 31, 27, 6.2);
  drawSafetyBollard(ctx, 27, h - 31, 6.2);
  drawSafetyBollard(ctx, w - 31, h - 31, 6.2);
}

function drawTankPadNight(ctx: CanvasRenderingContext2D, _w: number, h: number): void {
  // Subtle warm industrial safety-lamp pool illuminating the left manifold & gauges
  drawRadialLightPool(
    ctx,
    46,
    118,
    58,
    68,
    'rgba(254, 232, 168, 0.52)',
    'rgba(245, 158, 11, 0.14)'
  );
  drawRadialLightPool(
    ctx,
    46,
    178,
    54,
    64,
    'rgba(254, 232, 168, 0.46)',
    'rgba(245, 158, 11, 0.12)'
  );

  // Soft warm safety bulkhead lamp core on manifold stanchion
  for (const ly of [118, 178]) {
    ctx.fillStyle = 'rgba(255, 248, 220, 0.85)';
    ctx.beginPath();
    ctx.arc(32, ly, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft illuminated gauge dial faces
  for (const gy of [116, 176]) {
    drawRadialLightPool(
      ctx,
      52,
      gy,
      11,
      11,
      'rgba(254, 243, 199, 0.65)',
      'rgba(253, 224, 130, 0.18)'
    );
    // Tiny soft status indicator dots beneath each gauge (non-neon practical LEDs)
    drawRadialLightPool(
      ctx,
      49.5,
      gy + 11,
      5,
      5,
      'rgba(134, 239, 172, 0.62)',
      'rgba(34, 197, 94, 0.14)'
    );
    drawRadialLightPool(
      ctx,
      54.5,
      gy + 11,
      4.5,
      4.5,
      'rgba(253, 224, 130, 0.52)',
      'rgba(245, 158, 11, 0.12)'
    );
  }

  // Gentle warm rim catchlight spilling across the 3 manhole collars
  for (const hy of [h / 2 - 60, h / 2, h / 2 + 60]) {
    drawRadialLightPool(
      ctx,
      86,
      hy,
      24,
      20,
      'rgba(254, 236, 185, 0.2)',
      'rgba(245, 158, 11, 0.05)'
    );
  }
}

// ============================================================================
// (b) FORECOURT FUEL DISPENSER ISLAND (112 x 224)
// ============================================================================
function drawCrashHoop(
  ctx: CanvasRenderingContext2D,
  cx: number,
  yBase: number,
  width: number,
  height: number,
  direction: 'north' | 'south'
): void {
  ctx.save();
  const halfW = width / 2;
  const dir = direction === 'north' ? -1 : 1;
  const tipY = yBase + dir * height;

  // Steel mounting floor flanges
  for (const fx of [cx - halfW, cx + halfW]) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.3)';
    ctx.beginPath();
    ctx.arc(fx + 1.5, yBase + 2, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.arc(fx, yBase, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.arc(fx - 0.8, yBase - 0.8, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cast shadow of stainless tubular U-hoop onto concrete nose
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.32)';
  ctx.lineWidth = 5.4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - halfW + 2.5, yBase + 3);
  ctx.quadraticCurveTo(cx - halfW + 2.5, tipY + 3, cx + 2.5, tipY + 3);
  ctx.quadraticCurveTo(cx + halfW + 2.5, tipY + 3, cx + halfW + 2.5, yBase + 3);
  ctx.stroke();

  // Outer dark metallic contour of tubular crash rail
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 5.2;
  ctx.beginPath();
  ctx.moveTo(cx - halfW, yBase);
  ctx.quadraticCurveTo(cx - halfW, tipY, cx, tipY);
  ctx.quadraticCurveTo(cx + halfW, tipY, cx + halfW, yBase);
  ctx.stroke();

  // Brushed stainless steel core stroke
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 3.2;
  ctx.stroke();

  // Crisp top-left specular chrome highlight along tube
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(cx - halfW - 0.5, yBase);
  ctx.quadraticCurveTo(cx - halfW - 0.5, tipY - 0.5, cx, tipY - 0.5);
  ctx.quadraticCurveTo(cx + halfW - 0.5, tipY - 0.5, cx + halfW - 0.5, yBase);
  ctx.stroke();

  ctx.restore();
}

function drawPumpIslandBase(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  seed: number,
  yellowBumperEnds: boolean
): void {
  const rad = w / 2 - 2;

  // Multi-layer daylight shadow onto forecourt asphalt
  drawMultiLayerShadow(ctx, x, y, w, h, rad, 6, 8, 1.05);

  // Raised concrete curb outer body
  const curbGrad = ctx.createLinearGradient(x, y, x + w, y + h);
  curbGrad.addColorStop(0, '#dde4ec');
  curbGrad.addColorStop(0.5, '#bcc6d4');
  curbGrad.addColorStop(1, '#8593a6');
  ctx.fillStyle = curbGrad;
  rrect(ctx, x, y, w, h, rad);
  ctx.fill();

  // Yellow-and-black bumper guards painted onto north & south curved curb noses
  if (yellowBumperEnds) {
    ctx.save();
    rrect(ctx, x, y, w, h, rad);
    ctx.clip();

    // North curved nose hazard band
    ctx.fillStyle = '#eab308';
    ctx.fillRect(x, y, w, 28);
    // South curved nose hazard band
    ctx.fillRect(x, y + h - 28, w, 28);

    // Angled black hazard chevrons along both curved noses
    ctx.fillStyle = '#1e293b';
    for (let sx = x - 20; sx < x + w + 20; sx += 15) {
      ctx.beginPath();
      ctx.moveTo(sx, y);
      ctx.lineTo(sx + 7, y);
      ctx.lineTo(sx - 5, y + 28);
      ctx.lineTo(sx - 12, y + 28);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(sx, y + h - 28);
      ctx.lineTo(sx + 7, y + h - 28);
      ctx.lineTo(sx - 5, y + h);
      ctx.lineTo(sx - 12, y + h);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Recessed inner brushed concrete island deck
  const inX = x + 6;
  const inY = y + 6;
  const inW = w - 12;
  const inH = h - 12;
  const inR = rad - 5;

  const deckGrad = ctx.createLinearGradient(inX, inY, inX + inW, inY + inH);
  deckGrad.addColorStop(0, '#d5dde6');
  deckGrad.addColorStop(0.55, '#c2cbd7');
  deckGrad.addColorStop(1, '#a9b5c5');
  ctx.fillStyle = deckGrad;
  rrect(ctx, inX, inY, inW, inH, inR);
  ctx.fill();

  ctx.save();
  rrect(ctx, inX, inY, inW, inH, inR);
  ctx.clip();
  drawConcreteAggregate(ctx, inX, inY, inW, inH, seed, 240, [
    'rgba(71, 85, 105, 0.14)',
    'rgba(100, 116, 139, 0.16)',
    'rgba(248, 250, 252, 0.22)',
  ]);
  ctx.restore();

  // Crisp inner curb bevel & outer architectural border
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 1.1;
  rrect(ctx, inX, inY, inW, inH, inR);
  ctx.stroke();

  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.4;
  rrect(ctx, x, y, w, h, rad);
  ctx.stroke();
}

function drawPumpActiveDay(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const cx = w / 2 - 2; // 54 (shifted slightly left to leave clean space for SE shadow)
  const islandW = 80;
  const islandH = 200;
  const islandX = cx - islandW / 2; // 14
  const islandY = 10;

  // 1. Raised concrete island curb with rounded yellow-and-black bumper noses
  drawPumpIslandBase(ctx, islandX, islandY, islandW, islandH, 4129, true);

  // 2. Stainless steel crash hoop rails at north & south ends
  drawCrashHoop(ctx, cx, islandY + 34, 34, 15, 'north');
  drawCrashHoop(ctx, cx, islandY + islandH - 34, 34, 15, 'south');

  // 3. Forecourt service accessories on north nose (compact waste bin + blue squeegee bucket)
  ctx.save();
  // Waste bin (left of north center)
  const binX = cx - 18;
  const binY = islandY + 37;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  rrect(ctx, binX + 2, binY + 2.5, 15, 13, 3);
  ctx.fill();
  const binGrad = ctx.createLinearGradient(binX, binY, binX + 15, binY + 13);
  binGrad.addColorStop(0, '#475569');
  binGrad.addColorStop(1, '#1e293b');
  ctx.fillStyle = binGrad;
  rrect(ctx, binX, binY, 15, 13, 3);
  ctx.fill();
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 0.9;
  ctx.stroke();
  // Waste slot opening
  ctx.fillStyle = '#090d16';
  rrect(ctx, binX + 3.5, binY + 4.5, 8, 4, 1.2);
  ctx.fill();

  // Blue windshield squeegee washer bucket (right of north center)
  const sqX = cx + 9;
  const sqY = islandY + 43;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.26)';
  ctx.beginPath();
  ctx.arc(sqX + 2, sqY + 2.5, 6.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1d4ed8';
  ctx.beginPath();
  ctx.arc(sqX, sqY, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#93c5fd';
  ctx.beginPath();
  ctx.arc(sqX, sqY, 4.6, 0, Math.PI * 2);
  ctx.fill();
  // Squeegee handle sticking diagonally across water rim
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2.1;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(sqX - 3, sqY + 2);
  ctx.lineTo(sqX + 5.5, sqY - 4.5);
  ctx.stroke();
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(sqX + 3.5, sqY - 2.8);
  ctx.lineTo(sqX + 6, sqY - 4.8);
  ctx.stroke();

  // Compact fire extinguisher / paper towel service box on south nose
  const extX = cx - 15;
  const extY = islandY + islandH - 50;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.26)';
  rrect(ctx, extX + 2, extY + 2.5, 16, 12, 2.5);
  ctx.fill();
  ctx.fillStyle = '#cbd5e1';
  rrect(ctx, extX, extY, 16, 12, 2.5);
  ctx.fill();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 0.85;
  ctx.stroke();
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(extX + 3, extY + 3, 10, 6);

  // Red cylindrical safety fire extinguisher beside towel box
  const fcX = cx + 10;
  const fcY = islandY + islandH - 44;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  ctx.beginPath();
  ctx.arc(fcX + 2, fcY + 2.2, 5.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b91c1c';
  ctx.beginPath();
  ctx.arc(fcX, fcY, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(fcX - 1.2, fcY - 1.2, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(fcX, fcY, 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 4. Double-sided brushed metallic fuel dispenser cabinet
  const cabW = 54;
  const cabH = 104;
  const cabX = cx - cabW / 2; // 27
  const cabY = Math.round(h / 2 - cabH / 2 - 2); // 58

  // Strong cabinet contact shadow onto island concrete
  drawMultiLayerShadow(ctx, cabX, cabY, cabW, cabH, 8, 5, 6, 1.15);

  // Coiled black rubber hoses + 3 color-coded fuel nozzle holsters flanking both sides
  const nozzles: readonly { yOff: number; color: string; dark: string }[] = [
    { yOff: 27, color: '#16a34a', dark: '#14532d' }, // Benzin (Green)
    { yOff: 52, color: '#d97706', dark: '#78350f' }, // Dizel (Amber)
    { yOff: 77, color: '#0284c7', dark: '#0c4a6e' }, // LPG (Blue)
  ];

  for (const side of [-1, 1] as const) {
    const flankX = side === -1 ? cabX : cabX + cabW;
    for (const n of nozzles) {
      const ny = cabY + n.yOff;
      // Curved coiled matte black rubber hose loop hanging beside cabinet
      ctx.save();
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.32)';
      ctx.lineWidth = 3.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(flankX + side * 2, ny - 9);
      ctx.bezierCurveTo(
        flankX + side * 12,
        ny - 7,
        flankX + side * 12.5,
        ny + 9,
        flankX + side * 2.5,
        ny + 8
      );
      ctx.stroke();

      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(flankX + side * 1.5, ny - 10);
      ctx.bezierCurveTo(
        flankX + side * 11,
        ny - 8,
        flankX + side * 11.5,
        ny + 8,
        flankX + side * 2,
        ny + 7
      );
      ctx.stroke();

      // Subtle rubber tube highlight
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.42)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(flankX + side * 2, ny - 9.5);
      ctx.bezierCurveTo(
        flankX + side * 10,
        ny - 7.5,
        flankX + side * 10.5,
        ny + 6.5,
        flankX + side * 2.5,
        ny + 6
      );
      ctx.stroke();

      // Color-coded nozzle holster boot & grip handle
      const hx = side === -1 ? flankX - 6.5 : flankX - 1;
      ctx.fillStyle = '#334155';
      rrect(ctx, hx, ny - 6.5, 7.5, 13, 2.2);
      ctx.fill();

      const gripGrad = ctx.createLinearGradient(hx, ny - 5, hx + 7, ny + 5);
      gripGrad.addColorStop(0, n.color);
      gripGrad.addColorStop(1, n.dark);
      ctx.fillStyle = gripGrad;
      rrect(ctx, hx + 1, ny - 5.2, 5.5, 10.4, 1.8);
      ctx.fill();

      // Tiny metallic nozzle spout tip
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(hx + 2.6, ny - 7.2, 2.2, 2.4);
      ctx.restore();
    }
  }

  // Brushed aluminum/stainless steel dispenser main housing
  const cabGrad = ctx.createLinearGradient(cabX, cabY, cabX + cabW, cabY + cabH);
  cabGrad.addColorStop(0, '#eef2f6');
  cabGrad.addColorStop(0.45, '#cbd5e1');
  cabGrad.addColorStop(1, '#7c8ba1');
  ctx.fillStyle = cabGrad;
  rrect(ctx, cabX, cabY, cabW, cabH, 7);
  ctx.fill();
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Side recessed metallic panel seam channels
  ctx.fillStyle = 'rgba(51, 65, 85, 0.25)';
  ctx.fillRect(cabX + 4, cabY + 6, 1.4, cabH - 12);
  ctx.fillRect(cabX + cabW - 5.4, cabY + 6, 1.4, cabH - 12);

  // Signature crimson top canopy header band across north & south crowns of dispenser
  const drawCrimsonHeader = (hy: number, hh: number) => {
    const hGrad = ctx.createLinearGradient(cabX, hy, cabX, hy + hh);
    hGrad.addColorStop(0, '#ef4444');
    hGrad.addColorStop(0.45, '#dc2626');
    hGrad.addColorStop(1, '#991b1b');
    ctx.fillStyle = hGrad;
    rrect(ctx, cabX + 2, hy, cabW - 4, hh, 4.5);
    ctx.fill();

    // Sleek white architectural pinstripe
    ctx.fillStyle = 'rgba(248, 250, 252, 0.92)';
    ctx.fillRect(cabX + 6, hy + hh - 3.6, cabW - 12, 1.6);

    // Subtle top sunlit bevel
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.fillRect(cabX + 6, hy + 1.2, cabW - 12, 1.3);
  };

  drawCrimsonHeader(cabY + 2, 17);
  drawCrimsonHeader(cabY + cabH - 19, 17);

  // Center brushed aluminum roof bridge housing dual dark-glass digital LCD displays
  const midY = cabY + 21;
  const midH = cabH - 42; // 62
  const innerGrad = ctx.createLinearGradient(cabX + 6, midY, cabX + cabW - 6, midY + midH);
  innerGrad.addColorStop(0, '#334155');
  innerGrad.addColorStop(0.5, '#1e293b');
  innerGrad.addColorStop(1, '#0f172a');
  ctx.fillStyle = innerGrad;
  rrect(ctx, cabX + 7, midY, cabW - 14, midH, 4);
  ctx.fill();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Dual dark-glass digital LCD meter display windows (upper & lower faces of double-sided pump)
  const drawLcdWindow = (wy: number, wh: number) => {
    const wx = cabX + 10.5;
    const ww = cabW - 21; // 33

    ctx.fillStyle = '#070c16';
    rrect(ctx, wx, wy, ww, wh, 2.5);
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 0.85;
    ctx.stroke();

    // Crisp backlit digital price / liter readout bars (realistic warm-white LCD segments)
    ctx.fillStyle = '#fef3c7';
    ctx.font = '800 7.5px "JetBrains Mono", ui-monospace, monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText('842.5', wx + ww - 3.5, wy + wh * 0.34);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 6px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText('18.4L', wx + ww - 3.5, wy + wh * 0.72);

    // Subtle fuel grade color indicator dots along left of LCD bezel
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(wx + 2.5, wy + 3.5, 2.4, 2.4);
    ctx.fillStyle = '#d97706';
    ctx.fillRect(wx + 2.5, wy + 7.5, 2.4, 2.4);
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(wx + 2.5, wy + 11.5, 2.4, 2.4);

    drawGlassReflection(ctx, wx, wy, ww, wh, 0.16);
  };

  drawLcdWindow(midY + 4.5, 22);
  drawLcdWindow(midY + midH - 26.5, 22);

  // Center brushed steel divider ridge with contactless terminal pad icon
  const divY = midY + midH / 2;
  ctx.fillStyle = '#64748b';
  ctx.fillRect(cabX + 9, divY - 2, cabW - 18, 4);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(cabX + 11, divY - 1.2, cabW - 22, 1.3);
}

function drawPumpActiveNight(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const cx = w / 2 - 2; // 54
  const cy = h / 2 - 2; // 110

  // 1. Subtle warm island halo for BlendModes.ADD at night
  drawRadialLightPool(
    ctx,
    cx,
    cy,
    50,
    92,
    'rgba(254, 240, 200, 0.28)',
    'rgba(253, 224, 150, 0.08)'
  );

  // 2. Soft white dispenser canopy rim downlight strips along north & south headers
  const cabW = 54;
  const cabH = 104;
  const cabX = cx - cabW / 2;
  const cabY = Math.round(h / 2 - cabH / 2 - 2);

  for (const rimY of [cabY + 18, cabY + cabH - 20]) {
    drawRadialLightPool(
      ctx,
      cx,
      rimY,
      26,
      11,
      'rgba(255, 249, 232, 0.45)',
      'rgba(254, 235, 185, 0.12)'
    );
    ctx.fillStyle = 'rgba(255, 251, 238, 0.72)';
    rrect(ctx, cabX + 7, rimY - 1, cabW - 14, 2.2, 1);
    ctx.fill();
  }

  // 3. Warm backlit LCD screen glow over dual digital meter panels
  const midY = cabY + 21;
  const midH = cabH - 42;
  const wx = cabX + 10.5;
  const ww = cabW - 21;
  for (const wy of [midY + 4.5, midY + midH - 26.5]) {
    drawRadialLightPool(
      ctx,
      wx + ww / 2,
      wy + 11,
      22,
      16,
      'rgba(254, 243, 199, 0.56)',
      'rgba(253, 224, 130, 0.14)'
    );
    ctx.fillStyle = 'rgba(254, 249, 220, 0.42)';
    rrect(ctx, wx + 1, wy + 1, ww - 2, 20, 2);
    ctx.fill();
  }
}

function drawTrafficCone(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  ctx.save();
  // Cast ground shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.3)';
  rrect(ctx, cx - 6.5 + 2.5, cy - 6.5 + 3, 13, 13, 2.5);
  ctx.fill();

  // Weighted square black rubber base
  ctx.fillStyle = '#1e293b';
  rrect(ctx, cx - 6.5, cy - 6.5, 13, 13, 2.2);
  ctx.fill();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 0.8;
  ctx.stroke();

  // Matte safety-orange cone body (top-down concentric taper)
  const coneGrad = ctx.createRadialGradient(cx - 1.5, cy - 1.5, 0.5, cx, cy, 5.5);
  coneGrad.addColorStop(0, '#fb923c');
  coneGrad.addColorStop(0.6, '#ea580c');
  coneGrad.addColorStop(1, '#9a3412');
  ctx.fillStyle = coneGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 5.4, 0, Math.PI * 2);
  ctx.fill();

  // White high-visibility reflective collar ring
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy, 3.2, 0, Math.PI * 2);
  ctx.stroke();

  // Top cone hole aperture
  ctx.fillStyle = '#7c2d12';
  ctx.beginPath();
  ctx.arc(cx, cy, 1.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSteelBarricade(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w = 50
): void {
  ctx.save();
  const x = cx - w / 2;
  const h = 10;

  // A-frame steel legs shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.3)';
  rrect(ctx, x + 2.5, cy - h / 2 + 3.2, w, h, 2.5);
  ctx.fill();

  // Galvanized steel side leg stanchions protruding slightly N/S
  ctx.fillStyle = '#475569';
  ctx.fillRect(x + 6, cy - 8, 3.5, 16);
  ctx.fillRect(x + w - 9.5, cy - 8, 3.5, 16);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(x + 6.5, cy - 7.5, 1.4, 15);
  ctx.fillRect(x + w - 9, cy - 7.5, 1.4, 15);

  // Top reflective caution rail plank
  ctx.save();
  rrect(ctx, x, cy - h / 2, w, h, 2.2);
  ctx.clip();
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(x, cy - h / 2, w, h);
  ctx.fillStyle = '#dc2626';
  for (let sx = x - 8; sx < x + w + 8; sx += 12) {
    ctx.beginPath();
    ctx.moveTo(sx, cy - h / 2);
    ctx.lineTo(sx + 6, cy - h / 2);
    ctx.lineTo(sx + 1, cy + h / 2);
    ctx.lineTo(sx - 5, cy + h / 2);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.1;
  rrect(ctx, x, cy - h / 2, w, h, 2.2);
  ctx.stroke();

  // Top specular bevel
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.fillRect(x + 2, cy - h / 2 + 0.8, w - 4, 1.4);
  ctx.restore();
}

function drawPumpLockedDay(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const cx = w / 2 - 2; // 54
  const islandW = 80;
  const islandH = 200;
  const islandX = cx - islandW / 2; // 14
  const islandY = 10;
  const rad = islandW / 2 - 2;

  // 1. Clean concrete island pad (raw unfinished slab awaiting dispenser installation)
  drawPumpIslandBase(ctx, islandX, islandY, islandW, islandH, 6821, false);

  // 2. Realistic painted yellow-and-black hazard perimeter stripe border inside curb
  ctx.save();
  rrect(ctx, islandX + 8.5, islandY + 8.5, islandW - 17, islandH - 17, rad - 7.5);
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 4.2;
  ctx.stroke();

  ctx.setLineDash([7, 7]);
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 4.2;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // 3. Capped underground utility conduit stub plate in slab center-upper/lower
  const midY = h / 2 - 2;
  ctx.save();
  ctx.fillStyle = '#94a3b8';
  rrect(ctx, cx - 22, midY - 29, 44, 58, 4);
  ctx.fill();
  ctx.strokeStyle = 'rgba(51, 65, 85, 0.55)';
  ctx.lineWidth = 1.3;
  ctx.setLineDash([5, 3]);
  ctx.stroke();
  ctx.setLineDash([]);

  // Subtle matte stencil frame & "PERON KİLİTLİ" industrial concrete paint
  ctx.fillStyle = 'rgba(30, 41, 59, 0.08)';
  rrect(ctx, cx - 20, midY - 26, 40, 52, 3);
  ctx.fill();

  // Four corner anchor stub bolts waiting for pump cabinet
  for (const [bx, by] of [
    [cx - 16, midY - 22],
    [cx + 16, midY - 22],
    [cx - 16, midY + 22],
    [cx + 16, midY + 22],
  ]) {
    drawHexBolt(ctx, bx, by, 1.6);
  }

  ctx.font = '800 8.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
  ctx.fillText('PERON', cx, midY - 6);
  ctx.fillText('KİLİTLİ', cx, midY + 7);
  ctx.restore();

  // 4. Steel construction barricades framing north & south of stencil bay
  drawSteelBarricade(ctx, cx, midY - 46, 46);
  drawSteelBarricade(ctx, cx, midY + 46, 46);

  // 5. High-visibility traffic cones guarding the curved island tips
  drawTrafficCone(ctx, cx, islandY + 26);
  drawTrafficCone(ctx, cx, islandY + islandH - 26);
}

// ============================================================================
// (c) HIGHWAY PETROL PRICE TOTEM PYLON (200 x 144)
// ============================================================================
function drawTotemDay(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const frameX = 12;
  const frameY = 8;
  const frameW = w - 24; // 176
  const frameH = h - 20; // 124 (y = 8..132)

  // 1. Directional ground shadow beneath plinth and pylon housing
  drawMultiLayerShadow(ctx, frameX, frameY, frameW, frameH + 4, 10, 5, 6, 1.05);

  // 2. Heavy architectural steel & concrete base mounting plinth
  const plinthX = 30;
  const plinthW = w - 60; // 140
  const plinthY = frameY + frameH - 4; // 128
  const plinthH = 10;
  const plinthGrad = ctx.createLinearGradient(plinthX, plinthY, plinthX, plinthY + plinthH);
  plinthGrad.addColorStop(0, '#64748b');
  plinthGrad.addColorStop(0.5, '#475569');
  plinthGrad.addColorStop(1, '#1e293b');
  ctx.fillStyle = plinthGrad;
  rrect(ctx, plinthX, plinthY, plinthW, plinthH, 3);
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Baseplate anchor bolts
  for (const bx of [plinthX + 10, plinthX + 26, plinthX + plinthW - 26, plinthX + plinthW - 10]) {
    drawHexBolt(ctx, bx, plinthY + 5.5, 1.5);
  }

  // 3. Outer brushed aluminum & charcoal slate architectural pylon casing
  const casingGrad = ctx.createLinearGradient(frameX, frameY, frameX + frameW, frameY + frameH);
  casingGrad.addColorStop(0, '#475569');
  casingGrad.addColorStop(0.45, '#334155');
  casingGrad.addColorStop(1, '#1e293b');
  ctx.fillStyle = casingGrad;
  rrect(ctx, frameX, frameY, frameW, frameH, 9);
  ctx.fill();

  // Brushed stainless steel vertical side trim columns (left & right architectural extrusions)
  const drawSideTrim = (sx: number, sw: number, isLeft: boolean) => {
    const sg = ctx.createLinearGradient(sx, 0, sx + sw, 0);
    if (isLeft) {
      sg.addColorStop(0, '#f1f5f9');
      sg.addColorStop(0.45, '#cbd5e1');
      sg.addColorStop(1, '#64748b');
    } else {
      sg.addColorStop(0, '#64748b');
      sg.addColorStop(0.55, '#cbd5e1');
      sg.addColorStop(1, '#94a3b8');
    }
    ctx.fillStyle = sg;
    rrect(ctx, sx, frameY + 2, sw, frameH - 4, 4);
    ctx.fill();

    // Subtle panel seam grooves & rivets along side trim
    ctx.fillStyle = 'rgba(30, 41, 59, 0.35)';
    for (const ry of [frameY + 24, frameY + frameH - 22]) {
      ctx.fillRect(sx + 1, ry, sw - 2, 1);
    }
    ctx.fillStyle = '#475569';
    for (const ry of [frameY + 10, frameY + frameH - 10]) {
      ctx.beginPath();
      ctx.arc(sx + sw / 2, ry, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  drawSideTrim(frameX + 2, 9, true);
  drawSideTrim(frameX + frameW - 11, 9, false);

  // Outer pylon frame border & top specular catchlight
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.4;
  rrect(ctx, frameX, frameY, frameW, frameH, 9);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(frameX + 12, frameY + 1.5);
  ctx.lineTo(frameX + frameW - 12, frameY + 1.5);
  ctx.stroke();

  const innerX = frameX + 13; // 25
  const innerW = frameW - 26; // 150

  // 4. Crimson top brand header bar (y = 11..24, above policy text at y = 36)
  const headY = frameY + 3; // 11
  const headH = 13;
  const headGrad = ctx.createLinearGradient(0, headY, 0, headY + headH);
  headGrad.addColorStop(0, '#ef4444');
  headGrad.addColorStop(0.5, '#dc2626');
  headGrad.addColorStop(1, '#991b1b');
  ctx.fillStyle = headGrad;
  rrect(ctx, innerX, headY, innerW, headH, 4);
  ctx.fill();

  // Metallic top sheen & crisp silver accent pinstripe beneath crimson header
  ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
  ctx.fillRect(innerX + 4, headY + 1.2, innerW - 8, 1.6);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(innerX + 2, headY + headH - 2, innerW - 4, 1.4);

  // Subtle decorative architectural side bars on crimson header
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  rrect(ctx, innerX + 7, headY + 4.5, 16, 3.2, 1.5);
  ctx.fill();
  rrect(ctx, innerX + innerW - 23, headY + 4.5, 16, 3.2, 1.5);
  ctx.fill();

  // 5. Matte charcoal policy badge recess (y = 26..47, centered on y = 36 for totemPolicyText)
  const polY = 26;
  const polH = 21;
  ctx.fillStyle = '#151f30';
  rrect(ctx, innerX, polY, innerW, polH, 3);
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.24)';
  ctx.lineWidth = 0.9;
  ctx.stroke();

  // Brushed aluminum horizontal divider bar separating policy header & price display glass
  ctx.fillStyle = '#64748b';
  ctx.fillRect(innerX, 48.5, innerW, 1.8);
  ctx.fillStyle = 'rgba(226, 232, 240, 0.45)';
  ctx.fillRect(innerX, 48.5, innerW, 0.7);

  // 6. Recessed dark glass digital price display window (y = 52..124)
  // Carefully spaced to frame live totemFuelTexts at y = 64 (Benzin), y = 88 (Dizel), y = 112 (LPG)
  const winX = innerX;
  const winY = 52;
  const winW = innerW;
  const winH = 72;

  const glassGrad = ctx.createLinearGradient(winX, winY, winX, winY + winH);
  glassGrad.addColorStop(0, '#090f1c');
  glassGrad.addColorStop(0.5, '#0f172a');
  glassGrad.addColorStop(1, '#0b1220');
  ctx.fillStyle = glassGrad;
  rrect(ctx, winX, winY, winW, winH, 4);
  ctx.fill();

  // Recessed inner shadow along top & left bezel edge
  ctx.save();
  rrect(ctx, winX, winY, winW, winH, 4);
  ctx.clip();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.fillRect(winX, winY, winW, 3);
  ctx.fillRect(winX, winY, 3, winH);

  // 3 clean horizontal display row slots + subtle matte fuel grade tabs on far left
  const rowDivYs = [76, 100];
  for (const dy of rowDivYs) {
    ctx.fillStyle = 'rgba(71, 85, 105, 0.55)';
    ctx.fillRect(winX + 5, dy, winW - 10, 1.2);
    ctx.fillStyle = 'rgba(226, 232, 240, 0.12)';
    ctx.fillRect(winX + 5, dy + 1.2, winW - 10, 0.7);
  }

  // Subtle matte color-coded fuel grade markers flush at left & right edges (clear of centered text)
  const gradeTabs: readonly { y: number; color: string }[] = [
    { y: 64, color: '#16a34a' }, // Benzin
    { y: 88, color: '#d97706' }, // Dizel
    { y: 112, color: '#0284c7' }, // LPG
  ];
  for (const tab of gradeTabs) {
    ctx.fillStyle = tab.color;
    rrect(ctx, winX + 4.5, tab.y - 6, 3.6, 12, 1.5);
    ctx.fill();
    ctx.fillStyle = 'rgba(148, 163, 184, 0.18)';
    rrect(ctx, winX + winW - 8, tab.y - 4.5, 3, 9, 1.2);
    ctx.fill();
  }

  // Low-opacity realistic anti-glare glass reflection (keeps live Phaser digits 100% legible)
  drawGlassReflection(ctx, winX, winY, winW, winH, 0.085);
  ctx.restore();

  // Crisp metallic glass retaining frame
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.2;
  rrect(ctx, winX, winY, winW, winH, 4);
  ctx.stroke();
}

function drawTotemNight(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  // 1. Warm practical backlit header illumination (NO neon!)
  drawRadialLightPool(
    ctx,
    w / 2,
    18,
    84,
    24,
    'rgba(255, 236, 204, 0.44)',
    'rgba(251, 191, 36, 0.12)'
  );

  // Subtle illuminated crimson header bar face wash
  ctx.fillStyle = 'rgba(255, 240, 214, 0.24)';
  rrect(ctx, 25, 11, 150, 13, 4);
  ctx.fill();

  // 2. Soft backlit glass edge glow around digital price display window
  ctx.save();
  ctx.strokeStyle = 'rgba(254, 243, 199, 0.36)';
  ctx.lineWidth = 2.6;
  rrect(ctx, 25, 52, 150, 72, 4);
  ctx.stroke();

  // Gentle warm ambient interior display wash
  drawRadialLightPool(
    ctx,
    w / 2,
    88,
    78,
    46,
    'rgba(254, 244, 214, 0.18)',
    'rgba(253, 224, 150, 0.05)'
  );

  // Subtle practical warm ground spill at mounting plinth base
  drawRadialLightPool(
    ctx,
    w / 2,
    h - 10,
    66,
    14,
    'rgba(254, 235, 185, 0.22)',
    'rgba(245, 158, 11, 0.05)'
  );
  ctx.restore();
}

// ============================================================================
// (d) ARCHITECTURAL CANOPY FASCIA SIGN PLAQUES (460 x 56)
// ============================================================================
function drawCanopyPlaqueBase(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  goldPrestige: boolean
): void {
  const x = 10;
  const y = 6;
  const pw = w - 20; // 440
  const ph = h - 14; // 42

  // 1. Soft overhang drop shadow below cantilevered fascia plaque
  drawMultiLayerShadow(ctx, x, y, pw, ph, 9, 3, 5, 0.95);

  // 2. Outer architectural brushed metal composite frame
  const frameGrad = ctx.createLinearGradient(x, y, x, y + ph);
  if (goldPrestige) {
    frameGrad.addColorStop(0, '#fef08a');
    frameGrad.addColorStop(0.28, '#f59e0b');
    frameGrad.addColorStop(0.55, '#d97706');
    frameGrad.addColorStop(0.82, '#b45309');
    frameGrad.addColorStop(1, '#78350f');
  } else {
    frameGrad.addColorStop(0, '#f8fafc');
    frameGrad.addColorStop(0.32, '#cbd5e1');
    frameGrad.addColorStop(0.7, '#94a3b8');
    frameGrad.addColorStop(1, '#475569');
  }
  ctx.fillStyle = frameGrad;
  rrect(ctx, x, y, pw, ph, 9);
  ctx.fill();

  // Top specular bevel edge along aluminum/gold composite extrusion
  ctx.fillStyle = goldPrestige ? 'rgba(254, 249, 195, 0.72)' : 'rgba(255, 255, 255, 0.65)';
  ctx.fillRect(x + 12, y + 1, pw - 24, 1.8);

  // Subtle outer architectural outline
  ctx.strokeStyle = goldPrestige ? '#713f12' : '#334155';
  ctx.lineWidth = 1.4;
  rrect(ctx, x, y, pw, ph, 9);
  ctx.stroke();

  // 3. Recessed enamel fascia face (clean wide center for live Station Name text)
  const fx = x + 6;
  const fy = y + 4.5;
  const fw = pw - 12; // 428
  const fh = ph - 9; // 33

  const faceGrad = ctx.createLinearGradient(0, fy, 0, fy + fh);
  if (goldPrestige) {
    faceGrad.addColorStop(0, '#991b1b');
    faceGrad.addColorStop(0.45, '#7f1d1d');
    faceGrad.addColorStop(1, '#450a0a');
  } else {
    faceGrad.addColorStop(0, '#dc2626');
    faceGrad.addColorStop(0.52, '#b91c1c');
    faceGrad.addColorStop(1, '#881337');
  }
  ctx.fillStyle = faceGrad;
  rrect(ctx, fx, fy, fw, fh, 6);
  ctx.fill();

  // Inner enamel bevel & low-opacity satin sheen (preserves 100% text contrast)
  ctx.save();
  rrect(ctx, fx, fy, fw, fh, 6);
  ctx.clip();

  // Top recessed lip shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
  ctx.fillRect(fx, fy, fw, 2.2);

  // Subtle satin diagonal architectural sheen
  drawGlassReflection(ctx, fx, fy, fw, fh, goldPrestige ? 0.09 : 0.065);

  // Crisp inner pinstripe trim
  ctx.strokeStyle = goldPrestige ? 'rgba(253, 224, 71, 0.68)' : 'rgba(248, 250, 252, 0.35)';
  ctx.lineWidth = goldPrestige ? 1.5 : 1.1;
  rrect(ctx, fx + 2.5, fy + 2.2, fw - 5, fh - 4.4, 4.5);
  ctx.stroke();

  // Architectural end-cap fluted accent fins on far left & far right (well clear of title text)
  const accentColor = goldPrestige ? '#fde047' : 'rgba(248, 250, 252, 0.82)';
  const accentDim = goldPrestige ? 'rgba(245, 158, 11, 0.55)' : 'rgba(226, 232, 240, 0.4)';

  for (const isLeft of [true, false]) {
    const ax = isLeft ? fx + 12 : fx + fw - 30;
    ctx.fillStyle = accentColor;
    rrect(ctx, ax, fy + 8.5, 18, 3.2, 1.5);
    ctx.fill();
    ctx.fillStyle = accentDim;
    rrect(ctx, isLeft ? ax : ax + 5, fy + 15, 13, 2.6, 1.2);
    ctx.fill();
    rrect(ctx, isLeft ? ax : ax + 9, fy + 21, 9, 2.4, 1.1);
    ctx.fill();
  }

  // Prestige gold diamond-cut corner emblems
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

  // Four stainless / brass architectural mounting clamps on outer frame corners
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
  const y = 6;
  const pw = w - 20;
  const ph = h - 14;

  // 1. Soft warm architectural cove backlit edge halo around the plaque perimeter
  ctx.save();
  ctx.strokeStyle = 'rgba(254, 240, 199, 0.22)';
  ctx.lineWidth = 9;
  rrect(ctx, x, y, pw, ph, 9);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 246, 218, 0.36)';
  ctx.lineWidth = 4.2;
  rrect(ctx, x, y, pw, ph, 9);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 251, 235, 0.62)';
  ctx.lineWidth = 1.6;
  rrect(ctx, x + 2, y + 2, pw - 4, ph - 4, 8);
  ctx.stroke();

  // 2. Gentle warm backlit face illumination wash (no neon, realistic LED acrylic fascia)
  const faceGrad = ctx.createLinearGradient(0, y + 5, 0, y + ph - 5);
  faceGrad.addColorStop(0, 'rgba(255, 247, 224, 0.18)');
  faceGrad.addColorStop(0.5, 'rgba(254, 240, 199, 0.12)');
  faceGrad.addColorStop(1, 'rgba(253, 224, 150, 0.16)');
  ctx.fillStyle = faceGrad;
  rrect(ctx, x + 6, y + 5, pw - 12, ph - 10, 6);
  ctx.fill();

  // Subtle horizontal warm glow pool centered along plaque fascia
  drawRadialLightPool(
    ctx,
    w / 2,
    y + ph / 2,
    pw * 0.48,
    ph * 0.65,
    'rgba(255, 248, 226, 0.2)',
    'rgba(254, 232, 175, 0.06)'
  );
  ctx.restore();
}

// ============================================================================
// (e) HORIZONTAL DUAL-SIDE FUEL DISPENSER ISLAND (240 x 68)
// ============================================================================
function drawCrashHoopHoriz(
  ctx: CanvasRenderingContext2D,
  xBase: number,
  cy: number,
  height: number,
  depth: number,
  direction: 'west' | 'east'
): void {
  ctx.save();
  const halfH = height / 2;
  const dir = direction === 'west' ? -1 : 1;
  const tipX = xBase + dir * depth;

  // Steel mounting floor flanges
  for (const fy of [cy - halfH, cy + halfH]) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.3)';
    ctx.beginPath();
    ctx.arc(xBase + 1.5, fy + 2, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.arc(xBase, fy, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.arc(xBase - 0.7, fy - 0.7, 1.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cast shadow of stainless tubular U-hoop onto concrete nose
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.32)';
  ctx.lineWidth = 4.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(xBase + 2.2, cy - halfH + 2.6);
  ctx.quadraticCurveTo(tipX + 2.2, cy - halfH + 2.6, tipX + 2.2, cy + 2.6);
  ctx.quadraticCurveTo(tipX + 2.2, cy + halfH + 2.6, xBase + 2.2, cy + halfH + 2.6);
  ctx.stroke();

  // Outer dark metallic contour
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 4.4;
  ctx.beginPath();
  ctx.moveTo(xBase, cy - halfH);
  ctx.quadraticCurveTo(tipX, cy - halfH, tipX, cy);
  ctx.quadraticCurveTo(tipX, cy + halfH, xBase, cy + halfH);
  ctx.stroke();

  // Brushed stainless steel core
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2.7;
  ctx.stroke();

  // Top-left specular chrome highlight
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(xBase - 0.4, cy - halfH - 0.4);
  ctx.quadraticCurveTo(tipX - 0.4, cy - halfH - 0.4, tipX - 0.4, cy - 0.4);
  ctx.quadraticCurveTo(tipX - 0.4, cy + halfH - 0.4, xBase - 0.4, cy + halfH - 0.4);
  ctx.stroke();

  ctx.restore();
}

function drawPumpIslandHorizBase(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  seed: number,
  bumperColor: string | null
): void {
  const rad = h / 2 - 1;

  // Multi-layer daylight shadow onto forecourt asphalt
  drawMultiLayerShadow(ctx, x, y, w, h, rad, 5, 6, 1.05);

  // Raised concrete curb outer body
  const curbGrad = ctx.createLinearGradient(x, y, x + w * 0.35, y + h);
  curbGrad.addColorStop(0, '#dde4ec');
  curbGrad.addColorStop(0.5, '#bcc6d4');
  curbGrad.addColorStop(1, '#8593a6');
  ctx.fillStyle = curbGrad;
  rrect(ctx, x, y, w, h, rad);
  ctx.fill();

  // Yellow-and-black (or amber-and-black) bumper guards on west & east curved noses
  if (bumperColor) {
    ctx.save();
    rrect(ctx, x, y, w, h, rad);
    ctx.clip();

    const bandW = 28;
    ctx.fillStyle = bumperColor;
    ctx.fillRect(x, y, bandW, h);
    ctx.fillRect(x + w - bandW, y, bandW, h);

    // Angled black hazard chevrons along both curved noses
    ctx.fillStyle = '#1e293b';
    for (let sy = y - 20; sy < y + h + 20; sy += 13) {
      ctx.beginPath();
      ctx.moveTo(x, sy);
      ctx.lineTo(x + bandW, sy - 9);
      ctx.lineTo(x + bandW, sy - 3);
      ctx.lineTo(x, sy + 6);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(x + w - bandW, sy);
      ctx.lineTo(x + w, sy - 9);
      ctx.lineTo(x + w, sy - 3);
      ctx.lineTo(x + w - bandW, sy + 6);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Recessed inner brushed concrete island deck
  const inX = x + 5;
  const inY = y + 5;
  const inW = w - 10;
  const inH = h - 10;
  const inR = rad - 4;

  const deckGrad = ctx.createLinearGradient(inX, inY, inX + inW * 0.4, inY + inH);
  deckGrad.addColorStop(0, '#d5dde6');
  deckGrad.addColorStop(0.55, '#c2cbd7');
  deckGrad.addColorStop(1, '#a9b5c5');
  ctx.fillStyle = deckGrad;
  rrect(ctx, inX, inY, inW, inH, inR);
  ctx.fill();

  ctx.save();
  rrect(ctx, inX, inY, inW, inH, inR);
  ctx.clip();
  drawConcreteAggregate(ctx, inX, inY, inW, inH, seed, 240, [
    'rgba(71, 85, 105, 0.14)',
    'rgba(100, 116, 139, 0.16)',
    'rgba(248, 250, 252, 0.22)',
  ]);
  ctx.restore();

  // Crisp inner curb bevel & outer architectural border
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 1.1;
  rrect(ctx, inX, inY, inW, inH, inR);
  ctx.stroke();

  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.4;
  rrect(ctx, x, y, w, h, rad);
  ctx.stroke();
}

function drawPumpHorizActiveDay(ctx: CanvasRenderingContext2D, w: number, _h: number): void {
  const islandX = 8;
  const islandY = 7;
  const islandW = 220;
  const islandH = 48;
  const cy = islandY + islandH / 2; // 31
  const cx = Math.round(w / 2 - 2); // 118

  // 1. Horizontal concrete island curb with yellow-and-black bumper noses at left & right ends
  drawPumpIslandHorizBase(ctx, islandX, islandY, islandW, islandH, 5219, '#eab308');

  // 2. Stainless steel protective crash hoops on left & right ends
  drawCrashHoopHoriz(ctx, islandX + 34, cy, 24, 14, 'west');
  drawCrashHoopHoriz(ctx, islandX + islandW - 34, cy, 24, 14, 'east');

  // 3. Forecourt service accessories on left & right concrete aprons
  ctx.save();
  // Left apron: compact charcoal waste bin (top) + blue windshield squeegee bucket (bottom)
  const binX = islandX + 39;
  const binY = cy - 14.5;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  rrect(ctx, binX + 1.8, binY + 2.2, 13, 12, 2.5);
  ctx.fill();
  const binGrad = ctx.createLinearGradient(binX, binY, binX + 13, binY + 12);
  binGrad.addColorStop(0, '#475569');
  binGrad.addColorStop(1, '#1e293b');
  ctx.fillStyle = binGrad;
  rrect(ctx, binX, binY, 13, 12, 2.5);
  ctx.fill();
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 0.85;
  ctx.stroke();
  ctx.fillStyle = '#090d16';
  rrect(ctx, binX + 3, binY + 4, 7, 3.6, 1);
  ctx.fill();

  const sqX = islandX + 46;
  const sqY = cy + 8.5;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.26)';
  ctx.beginPath();
  ctx.arc(sqX + 1.8, sqY + 2.2, 5.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1d4ed8';
  ctx.beginPath();
  ctx.arc(sqX, sqY, 5.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#93c5fd';
  ctx.beginPath();
  ctx.arc(sqX, sqY, 3.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(sqX - 2.6, sqY + 1.8);
  ctx.lineTo(sqX + 4.8, sqY - 3.8);
  ctx.stroke();
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(sqX + 3, sqY - 2.4);
  ctx.lineTo(sqX + 5.2, sqY - 4.1);
  ctx.stroke();

  // Right apron: paper towel service box (top) + red cylindrical fire extinguisher (bottom)
  const boxX = islandX + islandW - 52;
  const boxY = cy - 14;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.26)';
  rrect(ctx, boxX + 1.8, boxY + 2.2, 13, 11, 2.2);
  ctx.fill();
  ctx.fillStyle = '#cbd5e1';
  rrect(ctx, boxX, boxY, 13, 11, 2.2);
  ctx.fill();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 0.8;
  ctx.stroke();
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(boxX + 2.5, boxY + 2.5, 8, 5.5);

  const fcX = islandX + islandW - 45;
  const fcY = cy + 8.5;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  ctx.beginPath();
  ctx.arc(fcX + 1.8, fcY + 2, 4.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b91c1c';
  ctx.beginPath();
  ctx.arc(fcX, fcY, 4.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(fcX - 1.1, fcY - 1.1, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(fcX, fcY, 1.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 4. Center horizontal brushed-aluminum dual-side fuel dispenser cabinet
  const cabW = 104;
  const cabH = 38;
  const cabX = cx - cabW / 2; // 66
  const cabY = cy - cabH / 2; // 12

  drawMultiLayerShadow(ctx, cabX, cabY, cabW, cabH, 6, 4, 5, 1.15);

  // Coiled black rubber hoses + 3 color-coded nozzle holsters on BOTH top (Side A) & bottom (Side B)
  const nozzles: readonly { xOff: number; color: string; dark: string }[] = [
    { xOff: 29, color: '#16a34a', dark: '#14532d' }, // Benzin (Green)
    { xOff: 52, color: '#d97706', dark: '#78350f' }, // Dizel (Amber)
    { xOff: 75, color: '#0284c7', dark: '#0c4a6e' }, // LPG (Blue)
  ];

  for (const side of [-1, 1] as const) {
    const edgeY = side === -1 ? cabY : cabY + cabH;
    for (const n of nozzles) {
      const nx = cabX + n.xOff;
      ctx.save();
      // Coiled hose cast shadow
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.32)';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(nx - 7.5, edgeY + side * 1.6);
      ctx.bezierCurveTo(
        nx - 6,
        edgeY + side * 9.5,
        nx + 6.5,
        edgeY + side * 10,
        nx + 7,
        edgeY + side * 2
      );
      ctx.stroke();

      // Matte black rubber fuel hose
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(nx - 8, edgeY + side * 1.2);
      ctx.bezierCurveTo(
        nx - 6.5,
        edgeY + side * 8.6,
        nx + 6,
        edgeY + side * 9,
        nx + 6.5,
        edgeY + side * 1.6
      );
      ctx.stroke();

      // Subtle rubber catchlight
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.42)';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(nx - 7.5, edgeY + side * 1.4);
      ctx.bezierCurveTo(
        nx - 6,
        edgeY + side * 7.8,
        nx + 5.5,
        edgeY + side * 8.2,
        nx + 6,
        edgeY + side * 1.8
      );
      ctx.stroke();

      // Color-coded nozzle holster boot & crisp grip handle silhouette
      const hy = side === -1 ? edgeY - 5.4 : edgeY - 0.8;
      ctx.fillStyle = '#1e293b';
      rrect(ctx, nx - 5.8, hy, 11.6, 6.2, 1.8);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 0.85;
      ctx.stroke();

      const gripGrad = ctx.createLinearGradient(nx - 4.5, hy, nx + 4.5, hy + 5.5);
      gripGrad.addColorStop(0, n.color);
      gripGrad.addColorStop(1, n.dark);
      ctx.fillStyle = gripGrad;
      rrect(ctx, nx - 4.5, hy + 0.8, 9, 4.6, 1.4);
      ctx.fill();

      // Crisp specular highlight stripe on nozzle grip
      ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.fillRect(nx - 3.6, hy + 1.2, 7.2, 1);

      // Metallic stainless nozzle spout tip & trigger guard
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(nx - 6.6, hy + 1.9, 2.4, 2.2);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(nx - 6.6, hy + 3.4, 2.4, 0.7);
      ctx.restore();
    }
  }

  // Brushed aluminum/stainless steel dispenser main housing with crisp metallic bevels
  const cabGrad = ctx.createLinearGradient(cabX, cabY, cabX + cabW * 0.4, cabY + cabH);
  cabGrad.addColorStop(0, '#f8fafc');
  cabGrad.addColorStop(0.42, '#cbd5e1');
  cabGrad.addColorStop(1, '#64748b');
  ctx.fillStyle = cabGrad;
  rrect(ctx, cabX, cabY, cabW, cabH, 6);
  ctx.fill();
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Crisp sunlit inner top-left metallic highlight bezel
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.lineWidth = 1;
  rrect(ctx, cabX + 1.2, cabY + 1.2, cabW - 2.4, cabH - 2.4, 5);
  ctx.stroke();

  // Horizontal recessed metallic panel seam channels
  ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
  ctx.fillRect(cabX + 5, cabY + 3, cabW - 10, 1.3);
  ctx.fillRect(cabX + 5, cabY + cabH - 4.3, cabW - 10, 1.3);

  // Signature crimson architectural header stripes + white pinstripe on left & right crowns
  const drawCrimsonEndCap = (hx: number, hw: number, isLeft: boolean) => {
    const hGrad = ctx.createLinearGradient(hx, cabY, hx + hw, cabY);
    hGrad.addColorStop(0, '#ef4444');
    hGrad.addColorStop(0.48, '#dc2626');
    hGrad.addColorStop(1, '#991b1b');
    ctx.fillStyle = hGrad;
    rrect(ctx, hx, cabY + 2, hw, cabH - 4, 4);
    ctx.fill();

    // Crisp white architectural pinstripe
    ctx.fillStyle = 'rgba(248, 250, 252, 0.92)';
    const pinX = isLeft ? hx + hw - 3.2 : hx + 1.6;
    ctx.fillRect(pinX, cabY + 5, 1.6, cabH - 10);

    // Subtle sunlit top bevel
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.fillRect(hx + 2, cabY + 3.2, hw - 4, 1.2);
  };

  drawCrimsonEndCap(cabX + 2, 16, true);
  drawCrimsonEndCap(cabX + cabW - 18, 16, false);

  // Center brushed-aluminum & charcoal meter bridge housing top-facing AND bottom-facing LCDs
  const midX = cabX + 20;
  const midW = cabW - 40; // 64
  const midY = cabY + 4.5;
  const midH = cabH - 9; // 29

  const innerGrad = ctx.createLinearGradient(midX, midY, midX, midY + midH);
  innerGrad.addColorStop(0, '#334155');
  innerGrad.addColorStop(0.5, '#1e293b');
  innerGrad.addColorStop(1, '#0f172a');
  ctx.fillStyle = innerGrad;
  rrect(ctx, midX, midY, midW, midH, 3.5);
  ctx.fill();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 0.95;
  ctx.stroke();

  const drawHorizLcd = (wy: number, wh: number) => {
    const wx = midX + 3;
    const ww = midW - 6; // 58
    ctx.fillStyle = '#020617';
    rrect(ctx, wx, wy, ww, wh, 2);
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 0.9;
    ctx.stroke();

    // Crisp high-contrast fuel grade color bands along left of bezel
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(wx + 2, wy + 1.8, 2.6, 2.2);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(wx + 2, wy + 4.5, 2.6, 2.2);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(wx + 2, wy + 7.2, 2.6, 2.2);

    // Crisp warm-white digital price & liter readout
    ctx.textBaseline = 'middle';
    ctx.font = '800 6.8px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillStyle = '#fef08a';
    ctx.textAlign = 'left';
    ctx.fillText('842.5', wx + 7, wy + wh / 2 + 0.3);

    ctx.font = '700 5.6px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillStyle = '#e2e8f0';
    ctx.textAlign = 'right';
    ctx.fillText('18.4L', wx + ww - 2.4, wy + wh / 2 + 0.3);

    drawGlassReflection(ctx, wx, wy, ww, wh, 0.16);
  };

  // Top-facing LCD (Side A) & Bottom-facing LCD (Side B)
  drawHorizLcd(midY + 2, 11);
  drawHorizLcd(midY + midH - 13, 11);

  // Center brushed steel divider ridge separating Side A & Side B displays
  const divY = midY + midH / 2;
  ctx.fillStyle = '#64748b';
  ctx.fillRect(midX + 2, divY - 1.3, midW - 4, 2.6);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(midX + 4, divY - 0.8, midW - 8, 0.9);
}

function drawPumpHorizActiveNight(ctx: CanvasRenderingContext2D, w: number, _h: number): void {
  const cx = Math.round(w / 2 - 2); // 118
  const cy = 31;
  const cabW = 104;
  const cabH = 38;
  const cabX = cx - cabW / 2; // 66
  const cabY = cy - cabH / 2; // 12

  // 1. Soft warm island edge halo (BlendModes.ADD, zero neon)
  drawRadialLightPool(
    ctx,
    cx,
    cy,
    102,
    29,
    'rgba(254, 240, 200, 0.28)',
    'rgba(253, 224, 150, 0.08)'
  );

  // 2. Warm white dispenser rim downlights along left & right crimson headers
  for (const rimX of [cabX + 18, cabX + cabW - 18]) {
    drawRadialLightPool(
      ctx,
      rimX,
      cy,
      11,
      20,
      'rgba(255, 249, 232, 0.44)',
      'rgba(254, 235, 185, 0.12)'
    );
    ctx.fillStyle = 'rgba(255, 251, 238, 0.7)';
    rrect(ctx, rimX - 1.1, cabY + 5, 2.2, cabH - 10, 1);
    ctx.fill();
  }

  // 3. Backlit top & bottom LCD screen glow
  const midX = cabX + 20;
  const midW = cabW - 40;
  const midY = cabY + 4.5;
  const midH = cabH - 9;
  const wx = midX + 3;
  const ww = midW - 6;

  for (const wy of [midY + 2, midY + midH - 13]) {
    drawRadialLightPool(
      ctx,
      wx + ww / 2,
      wy + 5.5,
      32,
      12,
      'rgba(254, 243, 199, 0.56)',
      'rgba(253, 224, 130, 0.14)'
    );
    ctx.fillStyle = 'rgba(254, 249, 220, 0.42)';
    rrect(ctx, wx + 1, wy + 1, ww - 2, 9, 1.5);
    ctx.fill();
  }
}

function drawSteelBarricadeVert(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  h = 30
): void {
  ctx.save();
  const y = cy - h / 2;
  const w = 9;

  // Cast shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.3)';
  rrect(ctx, cx - w / 2 + 2.5, y + 2.8, w, h, 2);
  ctx.fill();

  // Galvanized steel side leg stanchions protruding slightly W/E
  ctx.fillStyle = '#475569';
  ctx.fillRect(cx - 7, y + 4.5, 14, 3);
  ctx.fillRect(cx - 7, y + h - 7.5, 14, 3);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(cx - 6.5, y + 5, 13, 1.2);
  ctx.fillRect(cx - 6.5, y + h - 7, 13, 1.2);

  // Reflective red & white caution plank
  ctx.save();
  rrect(ctx, cx - w / 2, y, w, h, 2);
  ctx.clip();
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(cx - w / 2, y, w, h);
  ctx.fillStyle = '#dc2626';
  for (let sy = y - 8; sy < y + h + 8; sy += 10) {
    ctx.beginPath();
    ctx.moveTo(cx - w / 2, sy);
    ctx.lineTo(cx + w / 2, sy - 5);
    ctx.lineTo(cx + w / 2, sy);
    ctx.lineTo(cx - w / 2, sy + 5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1;
  rrect(ctx, cx - w / 2, y, w, h, 2);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.fillRect(cx - w / 2 + 0.8, y + 2, 1.3, h - 4);
  ctx.restore();
}

function drawPumpHorizLockedDay(ctx: CanvasRenderingContext2D, w: number, _h: number): void {
  const islandX = 8;
  const islandY = 7;
  const islandW = 220;
  const islandH = 48;
  const rad = islandH / 2 - 1;
  const cy = islandY + islandH / 2; // 31
  const cx = Math.round(w / 2 - 2); // 118

  // 1. Clean horizontal concrete slab
  drawPumpIslandHorizBase(ctx, islandX, islandY, islandW, islandH, 6891, null);

  // 2. Yellow-and-black hazard perimeter stripes inside curb
  ctx.save();
  rrect(ctx, islandX + 7.5, islandY + 7.5, islandW - 15, islandH - 15, rad - 6.5);
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 3.6;
  ctx.stroke();

  ctx.setLineDash([7, 7]);
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 3.6;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // 3. Center matte PERON KİLİTLİ stencil box & capped utility stub plate
  ctx.save();
  const boxW = 92;
  const boxH = 26;
  const boxX = cx - boxW / 2;
  const boxY = cy - boxH / 2;

  ctx.fillStyle = '#94a3b8';
  rrect(ctx, boxX, boxY, boxW, boxH, 3.5);
  ctx.fill();
  ctx.strokeStyle = 'rgba(51, 65, 85, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.setLineDash([5, 3]);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = 'rgba(30, 41, 59, 0.08)';
  rrect(ctx, boxX + 2.5, boxY + 2.5, boxW - 5, boxH - 5, 2.5);
  ctx.fill();

  for (const [bx, by] of [
    [boxX + 6, boxY + 5.5],
    [boxX + boxW - 6, boxY + 5.5],
    [boxX + 6, boxY + boxH - 5.5],
    [boxX + boxW - 6, boxY + boxH - 5.5],
  ]) {
    drawHexBolt(ctx, bx, by, 1.45);
  }

  ctx.font = '800 8.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(15, 23, 42, 0.76)';
  ctx.fillText('PERON KİLİTLİ', cx, cy + 0.5);
  ctx.restore();

  // 4. Steel construction barricades framing left & right of stencil bay
  drawSteelBarricadeVert(ctx, cx - 58, cy, 28);
  drawSteelBarricadeVert(ctx, cx + 58, cy, 28);

  // 5. High-visibility safety cones guarding left & right curved island tips
  drawTrafficCone(ctx, islandX + 26, cy);
  drawTrafficCone(ctx, islandX + islandW - 26, cy);
}

// ============================================================================
// (f) DEDICATED TIR / TRUCK FAST-DIESEL FUELING BAY (280 x 72)
// ============================================================================
function drawStainlessBollard(ctx: CanvasRenderingContext2D, cx: number, cy: number, r = 4.6): void {
  ctx.save();
  // Square steel floor baseplate + shadow
  const bp = r * 1.35;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  rrect(ctx, cx - bp + 2, cy - bp + 2.4, bp * 2, bp * 2, 2);
  ctx.fill();
  ctx.fillStyle = '#475569';
  rrect(ctx, cx - bp, cy - bp, bp * 2, bp * 2, 1.8);
  ctx.fill();

  // Cylindrical post shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
  ctx.beginPath();
  ctx.ellipse(cx + 2.4, cy + 2.8, r * 1.05, r * 0.88, 0.35, 0, Math.PI * 2);
  ctx.fill();

  // Outer dark rim
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(cx, cy, r + 0.9, 0, Math.PI * 2);
  ctx.fill();

  // Brushed stainless steel dome cap
  const grad = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.35, 0.6, cx, cy, r);
  grad.addColorStop(0, '#f8fafc');
  grad.addColorStop(0.55, '#cbd5e1');
  grad.addColorStop(1, '#475569');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  // High-visibility amber industrial safety collar ring
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.62, 0, Math.PI * 2);
  ctx.stroke();

  // Specular glint
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.beginPath();
  ctx.arc(cx - r * 0.28, cy - r * 0.28, r * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawTirBayDay(ctx: CanvasRenderingContext2D, _w: number, _h: number): void {
  const islandX = 8;
  const islandY = 7;
  const islandW = 260;
  const islandH = 52;
  const cy = islandY + islandH / 2; // 33

  // 1. Extra-long reinforced concrete island with amber-and-black industrial hazard bumpers
  drawPumpIslandHorizBase(ctx, islandX, islandY, islandW, islandH, 9143, '#d97706');

  // Saw-cut reinforced concrete expansion joints across the long TIR slab
  ctx.save();
  for (const jx of [islandX + 42, islandX + 166, islandX + islandW - 42]) {
    ctx.strokeStyle = 'rgba(51, 65, 85, 0.32)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(jx, islandY + 6);
    ctx.lineTo(jx, islandY + islandH - 6);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(jx + 1.2, islandY + 6);
    ctx.lineTo(jx + 1.2, islandY + islandH - 6);
    ctx.stroke();
  }
  ctx.restore();

  // 2. Four stainless steel safety bollards guarding the commercial island ends
  drawStainlessBollard(ctx, islandX + 26, cy - 11, 4.6);
  drawStainlessBollard(ctx, islandX + 26, cy + 11, 4.6);
  drawStainlessBollard(ctx, islandX + islandW - 26, cy - 11, 4.6);
  drawStainlessBollard(ctx, islandX + islandW - 26, cy + 11, 4.6);

  // 3. Heavy dual-hose high-flow yellow/amber diesel dispenser unit
  const cabX = 52;
  const cabW = 108;
  const cabH = 40;
  const cabY = cy - cabH / 2; // 13

  drawMultiLayerShadow(ctx, cabX, cabY, cabW, cabH, 5.5, 4.5, 5.5, 1.2);

  // Heavy-duty dual high-flow diesel hoses on BOTH top and bottom sides
  const hoseOffsets = [32, 76];
  for (const side of [-1, 1] as const) {
    const edgeY = side === -1 ? cabY : cabY + cabH;
    for (const xOff of hoseOffsets) {
      const nx = cabX + xOff;
      ctx.save();
      // Wide-bore hose shadow
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.34)';
      ctx.lineWidth = 4.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(nx - 10, edgeY + side * 1.5);
      ctx.bezierCurveTo(
        nx - 8,
        edgeY + side * 10,
        nx + 8,
        edgeY + side * 10.5,
        nx + 9,
        edgeY + side * 1.8
      );
      ctx.stroke();

      // Thick industrial black high-flow hose
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(nx - 10.5, edgeY + side * 1.2);
      ctx.bezierCurveTo(
        nx - 8.5,
        edgeY + side * 9,
        nx + 7.5,
        edgeY + side * 9.5,
        nx + 8.5,
        edgeY + side * 1.5
      );
      ctx.stroke();

      // Hose highlight
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.42)';
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(nx - 10, edgeY + side * 1.4);
      ctx.bezierCurveTo(
        nx - 8,
        edgeY + side * 8.2,
        nx + 7,
        edgeY + side * 8.6,
        nx + 8,
        edgeY + side * 1.7
      );
      ctx.stroke();

      // High-flow amber nozzle holster with crisp dark housing & metallic spout
      const hy = side === -1 ? edgeY - 5.6 : edgeY - 1;
      ctx.fillStyle = '#1e293b';
      rrect(ctx, nx - 6.8, hy, 13.6, 6.6, 1.8);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 0.9;
      ctx.stroke();
      const gGrad = ctx.createLinearGradient(nx - 5, hy, nx + 5, hy + 6);
      gGrad.addColorStop(0, '#fbbf24');
      gGrad.addColorStop(1, '#b45309');
      ctx.fillStyle = gGrad;
      rrect(ctx, nx - 5.3, hy + 0.9, 10.6, 4.8, 1.4);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.fillRect(nx - 4.2, hy + 1.3, 8.4, 1);
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(nx - 7.8, hy + 2.1, 2.6, 2.2);
      ctx.restore();
    }
  }

  // Heavy industrial brushed-steel & amber diesel dispenser body with crisp metallic bevel
  const cabGrad = ctx.createLinearGradient(cabX, cabY, cabX + cabW * 0.35, cabY + cabH);
  cabGrad.addColorStop(0, '#f1f5f9');
  cabGrad.addColorStop(0.48, '#94a3b8');
  cabGrad.addColorStop(1, '#475569');
  ctx.fillStyle = cabGrad;
  rrect(ctx, cabX, cabY, cabW, cabH, 5.5);
  ctx.fill();
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.lineWidth = 1;
  rrect(ctx, cabX + 1.2, cabY + 1.2, cabW - 2.4, cabH - 2.4, 4.5);
  ctx.stroke();

  // Industrial high-flow amber end crowns (#d97706) with dark charcoal trim
  const drawAmberCrown = (hx: number, hw: number, isLeft: boolean) => {
    const aGrad = ctx.createLinearGradient(hx, cabY, hx + hw, cabY);
    aGrad.addColorStop(0, '#f59e0b');
    aGrad.addColorStop(0.5, '#d97706');
    aGrad.addColorStop(1, '#92400e');
    ctx.fillStyle = aGrad;
    rrect(ctx, hx, cabY + 2, hw, cabH - 4, 3.5);
    ctx.fill();

    // High-contrast dark charcoal industrial accent stripe
    ctx.fillStyle = '#1e293b';
    const stripeX = isLeft ? hx + hw - 3 : hx + 1.5;
    ctx.fillRect(stripeX, cabY + 4.5, 1.6, cabH - 9);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
    ctx.fillRect(hx + 2, cabY + 3, hw - 4, 1.2);
  };

  drawAmberCrown(cabX + 2, 13, true);
  drawAmberCrown(cabX + cabW - 15, 13, false);

  // Center recessed industrial meter & signage console
  const conX = cabX + 17;
  const conW = cabW - 34; // 74
  const conY = cabY + 3;
  const conH = cabH - 6; // 34

  ctx.fillStyle = '#1e293b';
  rrect(ctx, conX, conY, conW, conH, 3);
  ctx.fill();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 0.9;
  ctx.stroke();

  // Top & bottom high-flow digital diesel LCD meters
  const drawTirLcd = (wy: number, wh: number) => {
    const wx = conX + 3;
    const ww = conW - 6; // 68
    ctx.fillStyle = '#070c16';
    rrect(ctx, wx, wy, ww, wh, 1.8);
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 0.7;
    ctx.stroke();

    ctx.fillStyle = '#d97706';
    ctx.fillRect(wx + 2, wy + 2, 2.4, wh - 4);

    ctx.textBaseline = 'middle';
    ctx.font = '800 6px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillStyle = '#fde68a';
    ctx.textAlign = 'left';
    ctx.fillText('1840', wx + 6.5, wy + wh / 2 + 0.3);

    ctx.font = '700 5.5px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillStyle = '#cbd5e1';
    ctx.textAlign = 'right';
    ctx.fillText('42.5L', wx + ww - 2.5, wy + wh / 2 + 0.3);

    drawGlassReflection(ctx, wx, wy, ww, wh, 0.14);
  };

  drawTirLcd(conY + 2, 9.5);
  drawTirLcd(conY + conH - 11.5, 9.5);

  // Crisp "TIR HIZLI DİZEL" signage plate mounted across center console bridge
  const plateX = conX + 2;
  const plateY = conY + 12.5;
  const plateW = conW - 4; // 70
  const plateH = 9;
  ctx.fillStyle = '#020617';
  rrect(ctx, plateX, plateY, plateW, plateH, 1.6);
  ctx.fill();
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  ctx.font = '800 6.3px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fef08a';
  ctx.fillText('TIR HIZLI DİZEL', plateX + plateW / 2, plateY + plateH / 2 + 0.35);

  // 4. AdBlue blue micro-dispenser side cabinet
  const abX = 172;
  const abW = 42;
  const abH = 34;
  const abY = cy - abH / 2; // 16

  drawMultiLayerShadow(ctx, abX, abY, abW, abH, 4.5, 3.5, 4.5, 1.1);

  // Compact AdBlue hoses & blue nozzles on top & bottom edges
  for (const side of [-1, 1] as const) {
    const edgeY = side === -1 ? abY : abY + abH;
    const nx = abX + abW / 2;
    ctx.save();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(nx - 6, edgeY + side * 1);
    ctx.bezierCurveTo(
      nx - 4.5,
      edgeY + side * 6.5,
      nx + 4.5,
      edgeY + side * 6.5,
      nx + 5.5,
      edgeY + side * 1.2
    );
    ctx.stroke();

    const hy = side === -1 ? edgeY - 4.5 : edgeY - 0.5;
    ctx.fillStyle = '#0c4a6e';
    rrect(ctx, nx - 4.5, hy, 9, 5, 1.5);
    ctx.fill();
    ctx.fillStyle = '#0284c7';
    rrect(ctx, nx - 3.6, hy + 0.7, 7.2, 3.6, 1.2);
    ctx.fill();
    ctx.restore();
  }

  // AdBlue blue & brushed aluminum cabinet body
  const abGrad = ctx.createLinearGradient(abX, abY, abX, abY + abH);
  abGrad.addColorStop(0, '#0ea5e9');
  abGrad.addColorStop(0.5, '#0284c7');
  abGrad.addColorStop(1, '#0369a1');
  ctx.fillStyle = abGrad;
  rrect(ctx, abX, abY, abW, abH, 4.5);
  ctx.fill();
  ctx.strokeStyle = '#0c4a6e';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Crisp white top trim & AdBlue badge plate
  ctx.fillStyle = 'rgba(248, 250, 252, 0.9)';
  rrect(ctx, abX + 4, abY + 4, abW - 8, 9.5, 2);
  ctx.fill();
  ctx.font = '800 6.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#0369a1';
  ctx.fillText('AdBlue', abX + abW / 2, abY + 9);

  // Compact dark-glass AdBlue digital liter meter
  ctx.fillStyle = '#070c16';
  rrect(ctx, abX + 5, abY + 16.5, abW - 10, 12, 2);
  ctx.fill();
  ctx.strokeStyle = '#7dd3fc';
  ctx.lineWidth = 0.7;
  ctx.stroke();
  ctx.font = '700 6px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillStyle = '#e0f2fe';
  ctx.fillText('12.0L', abX + abW / 2, abY + 22.8);

  // 5. Commercial heavy-duty fire extinguisher & spill kit box on right apron
  ctx.save();
  const kitX = 220;
  const kitY = cy - 13;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
  rrect(ctx, kitX + 1.8, kitY + 2, 12, 11, 2);
  ctx.fill();
  ctx.fillStyle = '#eab308';
  rrect(ctx, kitX, kitY, 12, 11, 2);
  ctx.fill();
  ctx.strokeStyle = '#854d0e';
  ctx.lineWidth = 0.8;
  ctx.stroke();
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(kitX + 2.5, kitY + 4.5, 7, 2);

  const extX = 226;
  const extY = cy + 9;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  ctx.beginPath();
  ctx.arc(extX + 1.8, extY + 2, 5.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b91c1c';
  ctx.beginPath();
  ctx.arc(extX, extY, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(extX - 1.1, extY - 1.1, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(extX, extY, 1.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawTirBayNight(ctx: CanvasRenderingContext2D, _w: number, _h: number): void {
  const cy = 33;

  // 1. Warm amber-white industrial worklight pools across the TIR bay island
  drawRadialLightPool(
    ctx,
    106,
    cy,
    88,
    30,
    'rgba(254, 236, 186, 0.34)',
    'rgba(245, 158, 11, 0.09)'
  );
  drawRadialLightPool(
    ctx,
    193,
    cy,
    46,
    24,
    'rgba(240, 249, 255, 0.28)',
    'rgba(254, 240, 200, 0.07)'
  );

  // 2. Backlit high-flow diesel top & bottom LCD meters
  const conX = 69;
  const conW = 74;
  const conY = 16;
  const conH = 34;
  for (const wy of [conY + 2, conY + conH - 11.5]) {
    drawRadialLightPool(
      ctx,
      conX + conW / 2,
      wy + 4.75,
      36,
      11,
      'rgba(254, 243, 199, 0.54)',
      'rgba(245, 158, 11, 0.14)'
    );
    ctx.fillStyle = 'rgba(254, 245, 208, 0.42)';
    rrect(ctx, conX + 4, wy + 1, conW - 8, 7.5, 1.4);
    ctx.fill();
  }

  // Soft backlit glow on the "TIR HIZLI DİZEL" center signage plate
  ctx.fillStyle = 'rgba(254, 240, 199, 0.28)';
  rrect(ctx, conX + 3, conY + 13, conW - 6, 8, 1.4);
  ctx.fill();

  // 3. Industrial worklight rim strips along amber dispenser crowns
  for (const rx of [67, 145]) {
    ctx.fillStyle = 'rgba(255, 248, 224, 0.68)';
    rrect(ctx, rx - 1, 18, 2, 30, 1);
    ctx.fill();
  }

  // 4. Practical backlit AdBlue micro-meter glow
  drawRadialLightPool(
    ctx,
    193,
    38.5,
    22,
    12,
    'rgba(224, 242, 254, 0.48)',
    'rgba(186, 230, 253, 0.12)'
  );
  ctx.fillStyle = 'rgba(224, 242, 254, 0.36)';
  rrect(ctx, 178, 33.5, 30, 10, 1.6);
  ctx.fill();
}

export function generateStationPropsTextures(scene: Phaser.Scene): void {
  // (a) Underground Fuel Tank Containment Pad + practical safety-lamp night overlay
  makeTex(scene, 'prop_tank_pad', TANK_PAD_TEX_W, TANK_PAD_TEX_H, drawTankPadDay);
  makeTex(scene, 'prop_tank_pad_night', TANK_PAD_TEX_W, TANK_PAD_TEX_H, drawTankPadNight);

  // (b) Double-Sided Forecourt Fuel Dispenser Island (Active, Night Glow, Locked Bay)
  makeTex(scene, 'prop_pump_active', PUMP_TEX_W, PUMP_TEX_H, drawPumpActiveDay);
  makeTex(scene, 'prop_pump_active_night', PUMP_TEX_W, PUMP_TEX_H, drawPumpActiveNight);
  makeTex(scene, 'prop_pump_locked', PUMP_TEX_W, PUMP_TEX_H, drawPumpLockedDay);

  // (c) Highway Petrol Price Totem Pylon + warm backlit night overlay
  makeTex(scene, 'prop_totem_day', TOTEM_TEX_W, TOTEM_TEX_H, drawTotemDay);
  makeTex(scene, 'prop_totem_night', TOTEM_TEX_W, TOTEM_TEX_H, drawTotemNight);

  // (d) Architectural Canopy Fascia Sign Plaques (Standard, Prestige Gold, Backlit Night)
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

  // (e) Horizontal Dual-Side Fuel Dispenser Island (Active, Night Glow, Locked Bay)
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

  // (f) Dedicated TIR / Truck Fast-Diesel Fueling Bay (Day + Industrial Worklight Night)
  makeTex(scene, 'prop_tir_bay', TIR_BAY_TEX_W, TIR_BAY_TEX_H, drawTirBayDay);
  makeTex(scene, 'prop_tir_bay_night', TIR_BAY_TEX_W, TIR_BAY_TEX_H, drawTirBayNight);
}
