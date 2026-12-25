import Phaser from 'phaser';

export type RearFacilityKey = 'fuelSilo' | 'driverRest' | 'detailGarage' | 'greenPark';

export const OFFICE_TEX_W = 340;
export const OFFICE_TEX_H = 296;

export const REAR_EV_TEX_W = 420;
export const REAR_EV_TEX_H = 140;

export const REAR_SOLAR_TEX_W = 300;
export const REAR_SOLAR_TEX_H = 120;

export const REAR_FAC_TEX_W = 240;
export const REAR_FAC_TEX_H = 180;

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
  dx = 8,
  dy = 10,
  strength = 1
): void {
  ctx.save();
  // Broad directional daylight shadow (sun from top-left)
  ctx.fillStyle = `rgba(15, 23, 42, ${(0.13 * strength).toFixed(3)})`;
  rrect(ctx, x + dx, y + dy, w, h, r + 2);
  ctx.fill();
  // Tighter ambient occlusion contact shadow
  ctx.fillStyle = `rgba(15, 23, 42, ${(0.2 * strength).toFixed(3)})`;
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
    const size = 1 + rand() * 1.9;
    ctx.fillStyle = colors[Math.floor(rand() * colors.length)];
    ctx.fillRect(gx, gy, size, size * (0.7 + rand() * 0.5));
  }
  ctx.restore();
}

function drawGlassReflection(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  alpha = 0.28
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

  ctx.fillStyle = `rgba(255, 255, 255, ${(alpha * 0.55).toFixed(3)})`;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.44, y);
  ctx.lineTo(x + w * 0.52, y);
  ctx.lineTo(x + w * 0.26, y + h);
  ctx.lineTo(x + w * 0.19, y + h);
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
  ctx.ellipse(cx + r * 0.24, cy + r * 0.28, r * 1.02, r * 0.92, 0.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#2d5a27';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  const lobes = 7;
  for (let i = 0; i < lobes; i++) {
    const a = (i / lobes) * Math.PI * 2 + rand() * 0.45;
    const dist = r * (0.28 + rand() * 0.26);
    const lr = r * (0.42 + rand() * 0.22);
    const lx = cx + Math.cos(a) * dist;
    const ly = cy + Math.sin(a) * dist;
    const sunSide = Math.cos(a + Math.PI * 0.75);
    ctx.fillStyle = sunSide > 0.2 ? '#4d8b3b' : sunSide > -0.35 ? '#3d7430' : '#2f5e28';
    ctx.beginPath();
    ctx.arc(lx, ly, lr, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 4; i++) {
    const lx = cx - r * (0.12 + rand() * 0.36);
    const ly = cy - r * (0.12 + rand() * 0.36);
    const lr = r * (0.22 + rand() * 0.16);
    ctx.fillStyle = i < 2 ? '#78b856' : '#63a346';
    ctx.beginPath();
    ctx.arc(lx, ly, lr, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = 'rgba(217, 249, 157, 0.62)';
  for (let i = 0; i < 4; i++) {
    const lx = cx - r * 0.42 + rand() * r * 0.68;
    const ly = cy - r * 0.42 + rand() * r * 0.62;
    ctx.beginPath();
    ctx.arc(lx, ly, 1.2 + rand() * 0.8, 0, Math.PI * 2);
    ctx.fill();
  }

  if (blossoms) {
    const bloomColors = ['#fef3c7', '#fed7aa', '#fca5a5'];
    for (let i = 0; i < 4; i++) {
      const a = rand() * Math.PI * 2;
      const d = rand() * r * 0.54;
      ctx.fillStyle = bloomColors[i % bloomColors.length];
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawParkTree(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  seed: number,
  warmTone = false
): void {
  const rand = createRng(seed);
  ctx.save();
  // Broad soft canopy drop shadow toward SE
  ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
  ctx.beginPath();
  ctx.ellipse(cx + r * 0.34, cy + r * 0.38, r * 1.06, r * 0.94, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // Deep canopy base
  ctx.fillStyle = warmTone ? '#2e5728' : '#244d26';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  const lobes = 9;
  for (let i = 0; i < lobes; i++) {
    const a = (i / lobes) * Math.PI * 2 + rand() * 0.35;
    const dist = r * (0.34 + rand() * 0.28);
    const lr = r * (0.38 + rand() * 0.2);
    const lx = cx + Math.cos(a) * dist;
    const ly = cy + Math.sin(a) * dist;
    const sunSide = Math.cos(a + Math.PI * 0.75);
    if (warmTone) {
      ctx.fillStyle = sunSide > 0.2 ? '#5a943c' : sunSide > -0.3 ? '#467a31' : '#2f5d27';
    } else {
      ctx.fillStyle = sunSide > 0.2 ? '#45823b' : sunSide > -0.3 ? '#346b30' : '#265326';
    }
    ctx.beginPath();
    ctx.arc(lx, ly, lr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sunlit crown clusters on NW side
  for (let i = 0; i < 5; i++) {
    const lx = cx - r * (0.1 + rand() * 0.42);
    const ly = cy - r * (0.1 + rand() * 0.42);
    const lr = r * (0.2 + rand() * 0.16);
    ctx.fillStyle = warmTone
      ? i < 2
        ? '#8ac25c'
        : '#6ca646'
      : i < 2
        ? '#6db357'
        : '#559644';
    ctx.beginPath();
    ctx.arc(lx, ly, lr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawBollard(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  bodyColor: string,
  bandColor: string,
  radius = 4.5
): void {
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.26)';
  ctx.beginPath();
  ctx.ellipse(cx + 2, cy + 2.4, radius * 1.05, radius * 0.85, 0.25, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 0.9, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = bandColor;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.58, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.beginPath();
  ctx.arc(cx - radius * 0.28, cy - radius * 0.28, radius * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSkylight(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  panes = 2
): void {
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
  rrect(ctx, x + 2.5, y + 3.5, w, h, 3.5);
  ctx.fill();

  const frameGrad = ctx.createLinearGradient(x, y, x + w, y + h);
  frameGrad.addColorStop(0, '#f1f5f9');
  frameGrad.addColorStop(0.5, '#cbd5e1');
  frameGrad.addColorStop(1, '#64748b');
  ctx.fillStyle = frameGrad;
  rrect(ctx, x, y, w, h, 3.5);
  ctx.fill();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  const ix = x + 3.5;
  const iy = y + 3.5;
  const iw = w - 7;
  const ih = h - 7;
  const glassGrad = ctx.createLinearGradient(ix, iy, ix + iw, iy + ih);
  glassGrad.addColorStop(0, '#a8d5ec');
  glassGrad.addColorStop(0.45, '#7cb9d8');
  glassGrad.addColorStop(1, '#4f86a8');
  ctx.fillStyle = glassGrad;
  rrect(ctx, ix, iy, iw, ih, 2);
  ctx.fill();

  ctx.save();
  rrect(ctx, ix, iy, iw, ih, 2);
  ctx.clip();
  ctx.fillStyle = 'rgba(254, 243, 199, 0.22)';
  ctx.fillRect(ix + 2, iy + 3, iw - 4, ih - 6);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.2)';
  ctx.fillRect(ix, iy, iw, 3);
  ctx.fillRect(ix, iy, 3, ih);
  drawGlassReflection(ctx, ix, iy, iw, ih, 0.34);
  ctx.restore();

  if (panes > 1) {
    const step = iw / panes;
    for (let i = 1; i < panes; i++) {
      const mx = ix + step * i;
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(mx - 1.2, iy, 2.4, ih);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
      ctx.fillRect(mx + 1.2, iy, 0.9, ih);
    }
  }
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
  ctx.fillStyle = 'rgba(15, 23, 42, 0.26)';
  rrect(ctx, x + 3.5, y + 4.5, w, h, 3);
  ctx.fill();

  const bodyGrad = ctx.createLinearGradient(x, y, x + w, y + h);
  bodyGrad.addColorStop(0, '#f1f5f9');
  bodyGrad.addColorStop(0.55, '#cbd5e1');
  bodyGrad.addColorStop(1, '#94a3b8');
  ctx.fillStyle = bodyGrad;
  rrect(ctx, x, y, w, h, 3);
  ctx.fill();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  const fx = x + Math.min(h * 0.52, w * 0.36);
  const fy = y + h * 0.5;
  const fr = Math.min(h, w) * 0.34;
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(fx, fy, fr, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#475569';
  for (let i = 0; i < 4; i++) {
    const a = i * (Math.PI / 2) + 0.35;
    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.ellipse(fr * 0.42, 0, fr * 0.4, fr * 0.18, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.strokeStyle = 'rgba(203, 213, 225, 0.55)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.arc(fx, fy, fr * 0.68, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#94a3b8';
  ctx.beginPath();
  ctx.arc(fx, fy, Math.max(1.8, fr * 0.22), 0, Math.PI * 2);
  ctx.fill();

  if (w > h * 1.25) {
    const lx = x + h + 2;
    const lw = w - h - 6;
    ctx.fillStyle = '#b4c0ce';
    rrect(ctx, lx, y + 4, lw, h - 8, 1.5);
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 0.9;
    for (let sy = y + 7.5; sy < y + h - 5; sy += 4) {
      ctx.beginPath();
      ctx.moveTo(lx + 2, sy);
      ctx.lineTo(lx + lw - 2, sy);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawFasciaSign(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  topCol: string,
  botCol: string,
  trimCol: string,
  label: string,
  fontSize: number,
  textColor = '#ffffff'
): void {
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  rrect(ctx, x + 1.5, y + 2.5, w, h, r);
  ctx.fill();

  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, topCol);
  grad.addColorStop(1, botCol);
  ctx.fillStyle = grad;
  rrect(ctx, x, y, w, h, r);
  ctx.fill();

  ctx.strokeStyle = trimCol;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
  rrect(ctx, x + 2, y + 1.5, w - 4, Math.max(2.5, h * 0.26), r * 0.5);
  ctx.fill();

  ctx.fillStyle = textColor;
  ctx.font = `800 ${fontSize}px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w * 0.5, y + h * 0.53);
  ctx.restore();
}

function drawSolarModuleGrid(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  cols: number,
  rows: number,
  gap = 3
): void {
  ctx.save();
  const cw = (w - gap * (cols - 1)) / cols;
  const ch = (h - gap * (rows - 1)) / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const px = x + c * (cw + gap);
      const py = y + r * (ch + gap);

      // Subtle tilt shadow on ground/roof under panel
      ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
      rrect(ctx, px + 1.5, py + 2.5, cw, ch, 1.5);
      ctx.fill();

      // Deep navy monocrystalline silicon fill
      const pvGrad = ctx.createLinearGradient(px, py, px + cw, py + ch);
      pvGrad.addColorStop(0, '#1e3a5f');
      pvGrad.addColorStop(0.5, '#152e4d');
      pvGrad.addColorStop(1, '#0f2942');
      ctx.fillStyle = pvGrad;
      rrect(ctx, px, py, cw, ch, 1.5);
      ctx.fill();

      // Crisp silver aluminum cell grid lines
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.34)';
      ctx.lineWidth = 0.7;
      const vDiv = Math.max(2, Math.round(cw / 12));
      for (let i = 1; i < vDiv; i++) {
        const vx = px + (cw / vDiv) * i;
        ctx.beginPath();
        ctx.moveTo(vx, py + 1);
        ctx.lineTo(vx, py + ch - 1);
        ctx.stroke();
      }
      const hDiv = Math.max(2, Math.round(ch / 9));
      for (let j = 1; j < hDiv; j++) {
        const hy = py + (ch / hDiv) * j;
        ctx.beginPath();
        ctx.moveTo(px + 1, hy);
        ctx.lineTo(px + cw - 1, hy);
        ctx.stroke();
      }

      // Subtle diagonal glass highlight
      drawGlassReflection(ctx, px, py, cw, ch, 0.14);

      // Silver anodized perimeter frame
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.05;
      rrect(ctx, px, py, cw, ch, 1.5);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawCedarBench(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  vertical = false
): void {
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
  rrect(ctx, x + 2, y + 2.5, w, h, 2);
  ctx.fill();

  // Dark cast-iron legs peeking under ends
  ctx.fillStyle = '#334155';
  if (!vertical) {
    ctx.fillRect(x + 3, y - 0.8, 3, h + 1.6);
    ctx.fillRect(x + w - 6, y - 0.8, 3, h + 1.6);
  } else {
    ctx.fillRect(x - 0.8, y + 3, w + 1.6, 3);
    ctx.fillRect(x - 0.8, y + h - 6, w + 1.6, 3);
  }

  // Warm cedar slats
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, '#d6a471');
  g.addColorStop(0.55, '#b8824c');
  g.addColorStop(1, '#8c582b');
  ctx.fillStyle = g;
  rrect(ctx, x, y, w, h, 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(69, 26, 3, 0.42)';
  ctx.lineWidth = 0.85;
  if (!vertical) {
    for (let sy = y + h * 0.34; sy < y + h - 1; sy += h * 0.33) {
      ctx.beginPath();
      ctx.moveTo(x + 1, sy);
      ctx.lineTo(x + w - 1, sy);
      ctx.stroke();
    }
  } else {
    for (let sx = x + w * 0.34; sx < x + w - 1; sx += w * 0.33) {
      ctx.beginPath();
      ctx.moveTo(sx, y + 1);
      ctx.lineTo(sx, y + h - 1);
      ctx.stroke();
    }
  }
  ctx.strokeStyle = '#5c3314';
  ctx.lineWidth = 0.9;
  rrect(ctx, x, y, w, h, 2);
  ctx.stroke();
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
  darkAsphalt = false
): void {
  drawMultiLayerShadow(ctx, x, y, w, h, r, 4, 5, 0.65);

  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  if (darkAsphalt) {
    grad.addColorStop(0, '#3e4c60');
    grad.addColorStop(0.5, '#334155');
    grad.addColorStop(1, '#253143');
  } else {
    grad.addColorStop(0, '#e6ecf2');
    grad.addColorStop(0.5, '#d5dde6');
    grad.addColorStop(1, '#c1ccd8');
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
    darkAsphalt ? 140 : 90,
    darkAsphalt
      ? ['rgba(255,255,255,0.06)', 'rgba(15,23,42,0.22)', 'rgba(148,163,184,0.08)']
      : ['rgba(100,116,139,0.14)', 'rgba(255,255,255,0.26)', 'rgba(71,85,105,0.1)']
  );
  if (!darkAsphalt) {
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.22)';
    ctx.lineWidth = 0.9;
    for (let gx = x + 44; gx < x + w - 20; gx += 46) {
      ctx.beginPath();
      ctx.moveTo(gx, y + 3);
      ctx.lineTo(gx, y + h - 3);
      ctx.stroke();
    }
    for (let gy = y + 44; gy < y + h - 20; gy += 46) {
      ctx.beginPath();
      ctx.moveTo(x + 3, gy);
      ctx.lineTo(x + w - 3, gy);
      ctx.stroke();
    }
  }
  ctx.restore();

  ctx.strokeStyle = darkAsphalt ? '#94a3b8' : '#94a3b8';
  ctx.lineWidth = 1.4;
  rrect(ctx, x, y, w, h, r);
  ctx.stroke();
}

// ============================================================================
// 1. YÖNETİM OFİSİ (340 x 296) — Lv.1 → Lv.5 Stepped Multi-Story Architecture
// ============================================================================

export function getOfficeTextureKey(level: number, night: boolean): string {
  const lvl = clampLevel(level, 1, 5);
  return night ? `office_l${lvl}_night` : `office_l${lvl}`;
}

function drawRoofSlab(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  topCol: string,
  botCol: string,
  parapetCol: string,
  seed: number,
  shadowDx: number,
  shadowDy: number,
  shadowStrength: number
): void {
  drawMultiLayerShadow(ctx, x, y, w, h, r, shadowDx, shadowDy, shadowStrength);

  // Outer raised architectural parapet coping
  const parGrad = ctx.createLinearGradient(x, y, x + w, y + h);
  parGrad.addColorStop(0, '#f1f5f9');
  parGrad.addColorStop(0.55, parapetCol);
  parGrad.addColorStop(1, '#64748b');
  ctx.fillStyle = parGrad;
  rrect(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Recessed flat roof membrane
  const m = 6.5;
  const rx = x + m;
  const ry = y + m;
  const rw = w - m * 2;
  const rh = h - m * 2;
  const roofGrad = ctx.createLinearGradient(rx, ry, rx + rw, ry + rh);
  roofGrad.addColorStop(0, topCol);
  roofGrad.addColorStop(1, botCol);
  ctx.fillStyle = roofGrad;
  rrect(ctx, rx, ry, rw, rh, Math.max(2, r - 3));
  ctx.fill();

  ctx.save();
  rrect(ctx, rx, ry, rw, rh, Math.max(2, r - 3));
  ctx.clip();
  drawSpeckleTexture(ctx, rx, ry, rw, rh, seed, 70, [
    'rgba(255,255,255,0.14)',
    'rgba(15,23,42,0.12)',
    'rgba(100,116,139,0.12)',
  ]);
  // Subtle roof seam joints
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.1)';
  ctx.lineWidth = 0.9;
  for (let sx = rx + 34; sx < rx + rw - 16; sx += 34) {
    ctx.beginPath();
    ctx.moveTo(sx, ry);
    ctx.lineTo(sx, ry + rh);
    ctx.stroke();
  }
  // Inner parapet lip shadow on NW edges
  ctx.fillStyle = 'rgba(15, 23, 42, 0.18)';
  ctx.fillRect(rx, ry, rw, 3);
  ctx.fillRect(rx, ry, 3, rh);
  ctx.restore();

  // Subtle sunlit highlight on NW parapet rim
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x + r, y + 1.2);
  ctx.lineTo(x + w - r, y + 1.2);
  ctx.stroke();
}

function drawGlassCurtainStrip(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  mullions: number
): void {
  ctx.save();
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, '#3b6e8c');
  g.addColorStop(0.45, '#7cb9d8');
  g.addColorStop(1, '#1e3a5f');
  ctx.fillStyle = g;
  rrect(ctx, x, y, w, h, 2);
  ctx.fill();

  drawGlassReflection(ctx, x, y, w, h, 0.34);

  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.2;
  for (let i = 1; i < mullions; i++) {
    const mx = x + (w / mullions) * i;
    ctx.beginPath();
    ctx.moveTo(mx, y);
    ctx.lineTo(mx, y + h);
    ctx.stroke();
  }
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.1;
  rrect(ctx, x, y, w, h, 2);
  ctx.stroke();
  ctx.restore();
}

function drawOfficeDay(ctx: CanvasRenderingContext2D, w: number, h: number, level: number): void {
  const lvl = clampLevel(level, 1, 5);

  if (lvl === 1) {
    // Lv.1 (Yönetim Kulübesi): Compact 1-story 190x150 cabin centered on concrete pad
    const padW = 234;
    const padH = 196;
    const padX = (w - padW) / 2;
    const padY = (h - padH) / 2 + 4;
    drawConcretePad(ctx, padX, padY, padW, padH, 10, 101);

    // Neat concrete entry apron step at south front
    ctx.fillStyle = '#cbd5e1';
    rrect(ctx, w / 2 - 36, padY + padH - 28, 72, 22, 4);
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1;
    ctx.stroke();
    // Dark entrance welcome mat
    ctx.fillStyle = '#334155';
    rrect(ctx, w / 2 - 17, padY + padH - 23, 34, 12, 2);
    ctx.fill();

    // Main 190x150 cabin footprint centered cleanly
    const bx = (w - 190) / 2; // 75
    const by = (h - 150) / 2 - 8; // 65
    const bw = 190;
    const bh = 150;

    // Front south wall reveal strip + glass entry door
    ctx.fillStyle = '#475569';
    rrect(ctx, bx + 4, by + bh - 6, bw - 8, 12, 3);
    ctx.fill();
    drawGlassCurtainStrip(ctx, w / 2 - 22, by + bh - 4, 44, 11, 2);

    // Flat-roof cabin slab
    drawRoofSlab(ctx, bx, by, bw, bh, 7, '#cfd8e3', '#b4c0cf', '#cbd5e1', 102, 7, 9, 0.85);

    // Subtle roof exhaust vent & skylight hatch
    drawSkylight(ctx, bx + 26, by + 26, 46, 28, 2);
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.arc(bx + bw - 34, by + 36, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.arc(bx + bw - 34, by + 36, 6, 0, Math.PI * 2);
    ctx.fill();

    // Small corporate "OFİS" fascia sign along south edge
    drawFasciaSign(
      ctx,
      w / 2 - 46,
      by + bh - 25,
      92,
      20,
      4,
      '#c81e1e',
      '#991b1b',
      '#f1f5f9',
      'OFİS',
      12,
      '#ffffff'
    );
    return;
  }

  if (lvl === 2) {
    // Lv.2 (Saha Yönetim Ofisi): Expanded 235x178 office + wooden veranda, side white HVAC, corner shrubs
    const padW = 286;
    const padH = 238;
    const padX = (w - padW) / 2;
    const padY = (h - padH) / 2 + 4;
    drawConcretePad(ctx, padX, padY, padW, padH, 11, 201);

    const bx = (w - 235) / 2 - 6; // 46.5 -> leave slight room on right for side HVAC condenser
    const by = 40;
    const bw = 235;
    const bh = 178;

    // Front warm wooden entrance veranda deck extending south
    const vx = bx + 44;
    const vy = by + bh - 4;
    const vw = 148;
    const vh = 34;
    drawMultiLayerShadow(ctx, vx, vy, vw, vh, 5, 4, 5, 0.55);
    const woodGrad = ctx.createLinearGradient(vx, vy, vx, vy + vh);
    woodGrad.addColorStop(0, '#c8925a');
    woodGrad.addColorStop(1, '#a06a38');
    ctx.fillStyle = woodGrad;
    rrect(ctx, vx, vy, vw, vh, 5);
    ctx.fill();
    ctx.strokeStyle = '#6f411e';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    // Wooden deck planks
    ctx.strokeStyle = 'rgba(69, 26, 3, 0.3)';
    ctx.lineWidth = 0.85;
    for (let py = vy + 6; py < vy + vh - 3; py += 6.5) {
      ctx.beginPath();
      ctx.moveTo(vx + 2, py);
      ctx.lineTo(vx + vw - 2, py);
      ctx.stroke();
    }

    // Side white HVAC condenser unit mounted on right concrete pad flank
    drawHvacUnit(ctx, bx + bw + 4, by + 62, 24, 42);

    // Main office building roof slab
    drawRoofSlab(ctx, bx, by, bw, bh, 8, '#cbd5e1', '#aebbc9', '#cbd5e1', 202, 9, 11, 0.92);

    // Slate corporate border band + subtle crimson fascia accent
    ctx.fillStyle = '#334155';
    rrect(ctx, bx + 4, by + bh - 26, bw - 8, 22, 4);
    ctx.fill();
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(bx + 8, by + bh - 26, bw - 16, 4);

    // Glass entrance facade under veranda awning
    drawGlassCurtainStrip(ctx, vx + 22, vy + 2, vw - 44, 10, 4);

    // Wooden slatted veranda entrance awning projecting over doorway
    drawMultiLayerShadow(ctx, vx + 16, vy - 2, vw - 32, 16, 3, 3, 4, 0.55);
    const awnGrad = ctx.createLinearGradient(vx + 16, vy - 2, vx + 16, vy + 14);
    awnGrad.addColorStop(0, '#b57b45');
    awnGrad.addColorStop(1, '#824f24');
    ctx.fillStyle = awnGrad;
    rrect(ctx, vx + 16, vy - 2, vw - 32, 16, 3);
    ctx.fill();
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 248, 230, 0.25)';
    for (let sx = vx + 24; sx < vx + vw - 20; sx += 10) {
      ctx.beginPath();
      ctx.moveTo(sx, vy - 1);
      ctx.lineTo(sx, vy + 13);
      ctx.stroke();
    }

    // Rooftop skylight & mechanical vent
    drawSkylight(ctx, bx + 30, by + 30, 76, 36, 3);
    drawHvacUnit(ctx, bx + bw - 68, by + 28, 44, 32);

    // Corporate fascia sign
    drawFasciaSign(
      ctx,
      bx + bw / 2 - 68,
      by + bh - 24,
      136,
      20,
      4,
      '#b91c1c',
      '#881313',
      '#e2e8f0',
      'YÖNETİM OFİSİ',
      11.5,
      '#ffffff'
    );

    // Corner planter boxes with lush shrubs
    for (const [sx, sy, seed] of [
      [padX + 18, padY + padH - 22, 211],
      [padX + padW - 18, padY + padH - 22, 212],
      [padX + 18, padY + 20, 213],
    ] as const) {
      ctx.fillStyle = '#94a3b8';
      rrect(ctx, sx - 12, sy - 12, 24, 24, 5);
      ctx.fill();
      drawShrub(ctx, sx, sy, 10.5, seed, seed === 212);
    }
    return;
  }

  if (lvl === 3) {
    // Lv.3 (2 Katlı İstasyon Ofisi): Distinct 2-story stepped architecture!
    const padW = 304;
    const padH = 258;
    const padX = (w - padW) / 2;
    const padY = (h - padH) / 2 + 2;
    drawConcretePad(ctx, padX, padY, padW, padH, 12, 301);

    // Ground Floor (1st Story) wide terrace podium
    const f1x = 34;
    const f1y = 40;
    const f1w = 270;
    const f1h = 198;
    drawRoofSlab(ctx, f1x, f1y, f1w, f1h, 9, '#d6dee8', '#bac6d4', '#cbd5e1', 302, 11, 13, 0.98);

    // Ground-floor glass lobby entrance & recessed timber terrace edge along south
    drawGlassCurtainStrip(ctx, f1x + 42, f1y + f1h - 14, f1w - 84, 12, 6);
    // Walkable terrace paver border on lower floor east & south deck
    ctx.fillStyle = '#b9895b';
    rrect(ctx, f1x + 14, f1y + f1h - 34, f1w - 28, 16, 3);
    ctx.fill();
    ctx.strokeStyle = 'rgba(69, 26, 3, 0.28)';
    ctx.lineWidth = 0.8;
    for (let tx = f1x + 28; tx < f1x + f1w - 18; tx += 16) {
      ctx.beginPath();
      ctx.moveTo(tx, f1y + f1h - 34);
      ctx.lineTo(tx, f1y + f1h - 18);
      ctx.stroke();
    }

    // UPPER 2ND FLOOR — recessed & shifted slightly NW with deep cast shadow onto 1st-floor terrace!
    const f2x = 60;
    const f2y = 50;
    const f2w = 206;
    const f2h = 136;

    // Deep multi-layer shadow cast from 2nd floor onto 1st-floor roof terrace (strong 2-story read!)
    drawMultiLayerShadow(ctx, f2x, f2y, f2w, f2h, 8, 13, 16, 1.22);

    // Visible south curtain-wall facade of 2nd story just under upper roof lip
    drawGlassCurtainStrip(ctx, f2x + 8, f2y + f2h - 9, f2w - 16, 12, 7);

    // 2nd floor roof slab with sleek aluminum parapet
    drawRoofSlab(ctx, f2x, f2y, f2w, f2h, 8, '#bcc8d6', '#9aa9bc', '#e2e8f0', 303, 5, 6, 0.72);

    // Crimson corporate accent edge on 2nd story south parapet
    ctx.fillStyle = '#b91c1c';
    rrect(ctx, f2x + 14, f2y + f2h - 7, f2w - 28, 4.5, 2);
    ctx.fill();

    // Rooftop skylight & compact HVAC on 2nd story
    drawSkylight(ctx, f2x + 24, f2y + 24, 88, 44, 3);
    drawHvacUnit(ctx, f2x + f2w - 64, f2y + 24, 46, 34);

    // Ground-level front corporate sign
    drawFasciaSign(
      ctx,
      w / 2 - 76,
      f1y + f1h - 24,
      152,
      20,
      4,
      '#1e293b',
      '#0f172a',
      '#dc2626',
      'İSTASYON OFİSİ',
      11.5,
      '#f8fafc'
    );

    // Landscaped entry shrubs
    drawShrub(ctx, f1x + 14, f1y + f1h + 14, 11, 311, false);
    drawShrub(ctx, f1x + f1w - 14, f1y + f1h + 14, 11, 312, true);
    drawShrub(ctx, padX + 16, padY + 22, 9.5, 313, false);
    return;
  }

  if (lvl === 4) {
    // Lv.4 (3 Katlı Bölge Merkezi): Distinct 3-story stepped corporate center with glass balconies + solar strip
    const padW = 316;
    const padH = 268;
    const padX = (w - padW) / 2;
    const padY = (h - padH) / 2 + 2;
    drawConcretePad(ctx, padX, padY, padW, padH, 13, 401);

    // TIER 1 (Ground Floor Podium) — long progressive 3-story ground shadow
    const t1x = 24;
    const t1y = 32;
    const t1w = 286;
    const t1h = 216;
    drawRoofSlab(ctx, t1x, t1y, t1w, t1h, 10, '#d8e0ea', '#becad8', '#cbd5e1', 402, 15, 18, 1.15);

    // Ground floor grand glass reception frontage
    drawGlassCurtainStrip(ctx, t1x + 36, t1y + t1h - 14, t1w - 72, 12, 8);

    // Corner glass balconies on Tier 1 terrace
    for (const bx of [t1x + 12, t1x + t1w - 58]) {
      ctx.fillStyle = '#c49464';
      rrect(ctx, bx, t1y + t1h - 52, 46, 32, 4);
      ctx.fill();
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 2;
      rrect(ctx, bx, t1y + t1h - 52, 46, 32, 4);
      ctx.stroke();
    }

    // TIER 2 (2nd Floor Setback)
    const t2x = 48;
    const t2y = 42;
    const t2w = 236;
    const t2h = 166;
    drawMultiLayerShadow(ctx, t2x, t2y, t2w, t2h, 9, 13, 15, 1.18);
    drawGlassCurtainStrip(ctx, t2x + 10, t2y + t2h - 9, t2w - 20, 12, 8);
    drawRoofSlab(ctx, t2x, t2y, t2w, t2h, 9, '#c3cedc', '#a3b2c4', '#e2e8f0', 403, 5, 6, 0.72);

    // Glass corner balcony deck on 2nd floor SE corner
    ctx.fillStyle = '#be8d5d';
    rrect(ctx, t2x + t2w - 48, t2y + t2h - 42, 38, 28, 3);
    ctx.fill();
    ctx.strokeStyle = '#93c5fd';
    ctx.lineWidth = 1.8;
    rrect(ctx, t2x + t2w - 48, t2y + t2h - 42, 38, 28, 3);
    ctx.stroke();

    // TIER 3 (3rd Floor Executive Crown)
    const t3x = 76;
    const t3y = 52;
    const t3w = 180;
    const t3h = 116;
    drawMultiLayerShadow(ctx, t3x, t3y, t3w, t3h, 8, 12, 15, 1.24);
    drawGlassCurtainStrip(ctx, t3x + 10, t3y + t3h - 8, t3w - 20, 11, 6);
    drawRoofSlab(ctx, t3x, t3y, t3w, t3h, 8, '#b0bece', '#8d9fb4', '#f1f5f9', 404, 4, 5, 0.65);

    // Brushed-aluminum & crimson corporate roof fascia trim on Tier 3
    ctx.fillStyle = '#b91c1c';
    rrect(ctx, t3x + 14, t3y + t3h - 7, t3w - 28, 4.5, 2);
    ctx.fill();

    // Dual rooftop HVAC units + sleek solar accent strip on 3rd floor roof
    drawSolarModuleGrid(ctx, t3x + 16, t3y + 16, 148, 34, 4, 1, 3);
    drawSkylight(ctx, t3x + 18, t3y + 58, 72, 36, 3);
    drawHvacUnit(ctx, t3x + 100, t3y + 58, 30, 34);
    drawHvacUnit(ctx, t3x + 135, t3y + 58, 30, 34);

    // Brushed aluminum & slate corporate fascia sign on front podium
    drawFasciaSign(
      ctx,
      w / 2 - 84,
      t1y + t1h - 24,
      168,
      20,
      4,
      '#334155',
      '#1e293b',
      '#e2e8f0',
      'BÖLGE MERKEZİ',
      11.5,
      '#ffffff'
    );
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(w / 2 - 78, t1y + t1h - 24, 156, 3);

    // Entry plaza planters & bollards
    drawShrub(ctx, t1x + 16, t1y + t1h + 12, 11, 411, true);
    drawShrub(ctx, t1x + t1w - 16, t1y + t1h + 12, 11, 412, true);
    drawBollard(ctx, w / 2 - 46, t1y + t1h + 10, '#cbd5e1', '#b91c1c', 3.8);
    drawBollard(ctx, w / 2 + 46, t1y + t1h + 10, '#cbd5e1', '#b91c1c', 3.8);
    return;
  }

  // Lv.5 (4 Katlı Genel Merkez Kulesi): Flagship 4-story stepped glass HQ tower!
  const padW = 324;
  const padH = 278;
  const padX = (w - padW) / 2;
  const padY = (h - padH) / 2;
  drawConcretePad(ctx, padX, padY, padW, padH, 14, 501);

  // Landscaped stone entry plaza along south edge
  const plazaY = padY + padH - 36;
  ctx.fillStyle = '#e2e8f0';
  rrect(ctx, w / 2 - 64, plazaY, 128, 30, 5);
  ctx.fill();
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1;
  ctx.stroke();
  // Subtle red architectural entry runner carpet/paver accent
  ctx.fillStyle = '#991b1b';
  rrect(ctx, w / 2 - 24, plazaY + 4, 48, 22, 3);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.strokeRect(w / 2 - 21, plazaY + 6, 42, 18);

  // Deep realistic multi-tier tower ground shadow cast SE
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
  rrect(ctx, 42, 46, 286, 226, 14);
  ctx.fill();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
  rrect(ctx, 34, 38, 286, 222, 12);
  ctx.fill();
  ctx.restore();

  // TIER 1 (Ground Podium)
  const t1x = 18;
  const t1y = 22;
  const t1w = 294;
  const t1h = 222;
  drawRoofSlab(ctx, t1x, t1y, t1w, t1h, 11, '#d6dfe9', '#b8c5d4', '#e2e8f0', 502, 14, 16, 1.05);
  drawGlassCurtainStrip(ctx, t1x + 28, t1y + t1h - 14, t1w - 56, 13, 10);

  // TIER 2 (2nd Story Glass Ring)
  const t2x = 38;
  const t2y = 32;
  const t2w = 252;
  const t2h = 180;
  drawMultiLayerShadow(ctx, t2x, t2y, t2w, t2h, 10, 12, 14, 1.15);
  drawGlassCurtainStrip(ctx, t2x + 8, t2y + t2h - 9, t2w - 16, 12, 9);
  drawRoofSlab(ctx, t2x, t2y, t2w, t2h, 10, '#c2cedc', '#9fb0c4', '#f1f5f9', 503, 5, 6, 0.72);
  // Subtle perimeter solar accents on Tier 2 west/east roof ledges
  drawSolarModuleGrid(ctx, t2x + 10, t2y + 24, 16, 124, 1, 4, 3);
  drawSolarModuleGrid(ctx, t2x + t2w - 26, t2y + 24, 16, 124, 1, 4, 3);

  // TIER 3 (3rd Story Executive Tower Midsection)
  const t3x = 62;
  const t3y = 42;
  const t3w = 204;
  const t3h = 136;
  drawMultiLayerShadow(ctx, t3x, t3y, t3w, t3h, 9, 12, 14, 1.22);
  drawGlassCurtainStrip(ctx, t3x + 8, t3y + t3h - 9, t3w - 16, 11, 7);
  drawRoofSlab(ctx, t3x, t3y, t3w, t3h, 9, '#b0c0d2', '#899cb4', '#f8fafc', 504, 4, 5, 0.65);

  // TIER 4 (4th Story Flagship Glass Crown & Executive Lounge)
  const t4x = 88;
  const t4y = 52;
  const t4w = 152;
  const t4h = 96;
  drawMultiLayerShadow(ctx, t4x, t4y, t4w, t4h, 8, 12, 15, 1.3);
  drawGlassCurtainStrip(ctx, t4x + 6, t4y + t4h - 8, t4w - 12, 10, 6);

  // Crown aluminum & dark-slate architectural parapet
  const crownGrad = ctx.createLinearGradient(t4x, t4y, t4x + t4w, t4y + t4h);
  crownGrad.addColorStop(0, '#f8fafc');
  crownGrad.addColorStop(0.5, '#cbd5e1');
  crownGrad.addColorStop(1, '#64748b');
  ctx.fillStyle = crownGrad;
  rrect(ctx, t4x, t4y, t4w, t4h, 8);
  ctx.fill();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Inner executive roof deck
  ctx.fillStyle = '#334155';
  rrect(ctx, t4x + 6, t4y + 6, t4w - 12, t4h - 12, 5);
  ctx.fill();

  // Crimson corporate crown trim stripe
  ctx.fillStyle = '#dc2626';
  rrect(ctx, t4x + 10, t4y + t4h - 7.5, t4w - 20, 4, 2);
  ctx.fill();

  // Executive glass atrium skylight spanning left/center of 4th floor roof
  drawSkylight(ctx, t4x + 12, t4y + 13, 84, 66, 3);

  // Sleek circular rooftop "HQ" architectural executive emblem on right half of 4th floor
  const hqCx = t4x + t4w - 30;
  const hqCy = t4y + 46;
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(hqCx, hqCy, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(hqCx, hqCy, 16, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 12px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('HQ', hqCx, hqCy + 0.5);

  // Flagship corporate fascia sign at podium front
  drawFasciaSign(
    ctx,
    w / 2 - 86,
    t1y + t1h - 23,
    172,
    19,
    4,
    '#0f172a',
    '#1e293b',
    '#f1f5f9',
    'GENEL MERKEZ',
    11,
    '#ffffff'
  );
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(w / 2 - 80, t1y + t1h - 23, 160, 2.8);

  // Landscaped symmetrical entry plaza shrubs & low architectural bollards
  for (const [sx, sy, seed] of [
    [padX + 22, plazaY + 14, 511],
    [padX + 46, plazaY + 18, 512],
    [padX + padW - 22, plazaY + 14, 513],
    [padX + padW - 46, plazaY + 18, 514],
  ] as const) {
    drawShrub(ctx, sx, sy, 10.5, seed, seed % 2 === 0);
  }
  drawBollard(ctx, w / 2 - 54, plazaY + 16, '#e2e8f0', '#b91c1c', 3.8);
  drawBollard(ctx, w / 2 + 54, plazaY + 16, '#e2e8f0', '#b91c1c', 3.8);
}

function drawOfficeNight(ctx: CanvasRenderingContext2D, w: number, h: number, level: number): void {
  const lvl = clampLevel(level, 1, 5);

  if (lvl === 1) {
    // Warm amber entry door spill + skylight glow + subtle fascia warmth
    drawRadialLightPool(ctx, w / 2, 224, 52, 34, 'rgba(254, 240, 180, 0.65)', 'rgba(245, 158, 11, 0.2)');
    ctx.fillStyle = 'rgba(255, 245, 200, 0.85)';
    rrect(ctx, w / 2 - 20, 211, 40, 9, 2);
    ctx.fill();

    // Skylight warm interior glow
    drawRadialLightPool(ctx, 124, 105, 36, 24, 'rgba(254, 240, 180, 0.44)', 'rgba(245, 158, 11, 0.12)');
    ctx.fillStyle = 'rgba(255, 246, 206, 0.72)';
    rrect(ctx, 105, 95, 38, 20, 2);
    ctx.fill();

    // Subtle backlit "OFİS" fascia sheen
    ctx.fillStyle = 'rgba(254, 226, 226, 0.2)';
    rrect(ctx, w / 2 - 44, 192, 88, 16, 3);
    ctx.fill();
    return;
  }

  if (lvl === 2) {
    // Veranda warm downlights & doorway window glow
    drawRadialLightPool(ctx, w / 2 - 6, 228, 76, 38, 'rgba(254, 240, 180, 0.68)', 'rgba(245, 158, 11, 0.22)');
    ctx.fillStyle = 'rgba(255, 246, 206, 0.86)';
    rrect(ctx, 114, 217, 100, 9, 2);
    ctx.fill();

    // Skylight warm interior glow
    drawRadialLightPool(ctx, 114, 88, 52, 30, 'rgba(254, 240, 180, 0.48)', 'rgba(245, 158, 11, 0.14)');
    ctx.fillStyle = 'rgba(255, 246, 206, 0.76)';
    rrect(ctx, 80, 74, 68, 28, 2);
    ctx.fill();

    // Fascia gentle backlit glow
    ctx.fillStyle = 'rgba(254, 240, 180, 0.18)';
    rrect(ctx, 98, 196, 132, 16, 3);
    ctx.fill();
    return;
  }

  if (lvl === 3) {
    // 1st-floor lobby warm glow
    drawRadialLightPool(ctx, w / 2, 236, 98, 36, 'rgba(254, 240, 180, 0.66)', 'rgba(245, 158, 11, 0.2)');
    ctx.fillStyle = 'rgba(255, 246, 206, 0.86)';
    rrect(ctx, 80, 225, 178, 9, 2);
    ctx.fill();

    // 2nd-floor curtain wall warm interior band
    drawRadialLightPool(ctx, 163, 184, 96, 26, 'rgba(254, 240, 180, 0.56)', 'rgba(245, 158, 11, 0.16)');
    ctx.fillStyle = 'rgba(255, 246, 206, 0.84)';
    rrect(ctx, 70, 178, 186, 9, 2);
    ctx.fill();

    // 2nd-floor skylight warm glow
    drawRadialLightPool(ctx, 128, 96, 58, 34, 'rgba(254, 240, 180, 0.5)', 'rgba(245, 158, 11, 0.14)');
    ctx.fillStyle = 'rgba(255, 246, 206, 0.78)';
    rrect(ctx, 88, 78, 80, 36, 2);
    ctx.fill();
    return;
  }

  if (lvl === 4) {
    // 3 stepped floors of warm architectural curtain-wall glow
    for (const [cx, cy, rx, ry, wx, wy, ww] of [
      [167, 246, 116, 34, 64, 236, 206],
      [166, 204, 106, 28, 60, 199, 212],
      [166, 164, 88, 24, 88, 160, 156],
    ] as const) {
      drawRadialLightPool(ctx, cx, cy, rx, ry, 'rgba(254, 240, 180, 0.54)', 'rgba(245, 158, 11, 0.16)');
      ctx.fillStyle = 'rgba(255, 246, 206, 0.84)';
      rrect(ctx, wx, wy, ww, 8.5, 2);
      ctx.fill();
    }

    // Top skylight glow
    drawRadialLightPool(ctx, 130, 128, 52, 28, 'rgba(254, 240, 180, 0.52)', 'rgba(245, 158, 11, 0.14)');
    ctx.fillStyle = 'rgba(255, 246, 206, 0.8)';
    rrect(ctx, 98, 114, 64, 28, 2);
    ctx.fill();

    // Entry bollard lights
    for (const bx of [w / 2 - 46, w / 2 + 46]) {
      drawRadialLightPool(ctx, bx, 258, 18, 18, 'rgba(254, 240, 180, 0.6)', 'rgba(245, 158, 11, 0.14)');
    }
    return;
  }

  // Lv.5 Flagship 4-Story HQ Tower: Gorgeous layered architectural lighting + glowing glass atrium + HQ badge!
  for (const [cx, cy, rx, ry, wx, wy, ww] of [
    [165, 242, 126, 36, 48, 232, 234],
    [164, 208, 112, 28, 48, 204, 232],
    [164, 174, 96, 24, 72, 170, 184],
    [164, 144, 78, 20, 96, 141, 136],
  ] as const) {
    drawRadialLightPool(ctx, cx, cy, rx, ry, 'rgba(254, 240, 180, 0.54)', 'rgba(245, 158, 11, 0.16)');
    ctx.fillStyle = 'rgba(255, 248, 214, 0.86)';
    rrect(ctx, wx, wy, ww, 8, 2);
    ctx.fill();
  }

  // Glowing executive rooftop glass atrium
  drawRadialLightPool(ctx, 142, 98, 66, 48, 'rgba(254, 243, 199, 0.64)', 'rgba(245, 158, 11, 0.18)');
  ctx.fillStyle = 'rgba(255, 248, 220, 0.86)';
  rrect(ctx, 104, 69, 76, 58, 2);
  ctx.fill();
  // Atrium mullion silhouettes
  ctx.fillStyle = 'rgba(30, 41, 59, 0.34)';
  ctx.fillRect(128, 69, 2.2, 58);
  ctx.fillRect(154, 69, 2.2, 58);

  // Softly backlit "HQ" rooftop ring
  const hqCx = 210;
  const hqCy = 98;
  drawRadialLightPool(ctx, hqCx, hqCy, 28, 28, 'rgba(254, 240, 180, 0.45)', 'rgba(245, 158, 11, 0.12)');
  ctx.strokeStyle = 'rgba(254, 243, 199, 0.82)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(hqCx, hqCy, 16, 0, Math.PI * 2);
  ctx.stroke();

  // Landscaped entry plaza bollards
  for (const bx of [w / 2 - 54, w / 2 + 54]) {
    drawRadialLightPool(ctx, bx, h - 24, 22, 20, 'rgba(254, 240, 180, 0.64)', 'rgba(245, 158, 11, 0.16)');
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
// 2. GERÇEKÇİ YAN YANA EV HIZLI ŞARJ İSTASYONLARI (420 x 140)
// ============================================================================

export function getRearEvTextureKey(level: number, night: boolean): string {
  const lvl = clampLevel(level, 1, 5);
  return night ? `rear_ev_l${lvl}_night` : `rear_ev_l${lvl}`;
}

function getEvBayCenters(level: number, w: number): number[] {
  const count = level === 1 ? 2 : level === 2 ? 3 : level === 3 ? 4 : 5;
  const usableLeft = level >= 5 ? 46 : level === 4 ? 52 : 44;
  const usableRight = level >= 5 ? w - 46 : w - 44;
  const span = usableRight - usableLeft;
  const step = span / count;
  const centers: number[] = [];
  for (let i = 0; i < count; i++) {
    centers.push(usableLeft + step * (i + 0.5));
  }
  return centers;
}

function drawEvChargerKiosk(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  ultraFast: boolean,
  withRetractor: boolean
): void {
  const kw = ultraFast ? 30 : 24;
  const kh = ultraFast ? 15 : 13;
  const kx = cx - kw / 2;
  const ky = cy - kh / 2;

  ctx.save();
  // Ground cast shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
  rrect(ctx, kx + 2.5, ky + 3.5, kw, kh, 3.5);
  ctx.fill();

  // Optional side cable holster / retractor arm
  if (withRetractor) {
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(kx + kw - 1, cy);
    ctx.quadraticCurveTo(kx + kw + 5, cy + 4, kx + kw + 2, cy + 9);
    ctx.stroke();
    if (ultraFast) {
      ctx.beginPath();
      ctx.moveTo(kx + 1, cy);
      ctx.quadraticCurveTo(kx - 5, cy + 4, kx - 2, cy + 9);
      ctx.stroke();
    }
  }

  // White brushed-enamel DC charger housing
  const bodyGrad = ctx.createLinearGradient(kx, ky, kx + kw, ky + kh);
  bodyGrad.addColorStop(0, '#f8fafc');
  bodyGrad.addColorStop(0.6, '#e2e8f0');
  bodyGrad.addColorStop(1, '#94a3b8');
  ctx.fillStyle = bodyGrad;
  rrect(ctx, kx, ky, kw, kh, 3.5);
  ctx.fill();
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // Side emerald corporate trim bars
  ctx.fillStyle = '#059669';
  rrect(ctx, kx + 1.5, ky + 2, 3.5, kh - 4, 1.2);
  ctx.fill();
  rrect(ctx, kx + kw - 5, ky + 2, 3.5, kh - 4, 1.2);
  ctx.fill();

  // Top dark status screen & emerald charge strip
  ctx.fillStyle = '#0f172a';
  rrect(ctx, kx + 7, ky + 3, kw - 14, kh - 6, 1.5);
  ctx.fill();
  ctx.fillStyle = '#10b981';
  ctx.fillRect(kx + 9, ky + 5, kw - 18, 2.5);
  ctx.restore();
}

function drawRearEvDay(ctx: CanvasRenderingContext2D, w: number, h: number, level: number): void {
  const lvl = clampLevel(level, 1, 5);

  // 1. Clean Dark Asphalt Pad with crisp concrete perimeter curb
  const padX = 8;
  const padY = 8;
  const padW = w - 16;
  const padH = h - 16;
  drawConcretePad(ctx, padX, padY, padW, padH, 9, 600 + lvl, true);

  // Top concrete equipment island / curb strip where charger pedestals sit
  const curbX = 14;
  const curbY = 14;
  const curbW = w - 28;
  const curbH = 30;
  const curbGrad = ctx.createLinearGradient(curbX, curbY, curbX, curbY + curbH);
  curbGrad.addColorStop(0, lvl === 5 ? '#e2e8f0' : '#dbe3ec');
  curbGrad.addColorStop(1, lvl === 5 ? '#94a3b8' : '#b2bfce');
  ctx.fillStyle = curbGrad;
  rrect(ctx, curbX, curbY, curbW, curbH, 6);
  ctx.fill();
  ctx.strokeStyle = lvl === 5 ? '#64748b' : '#94a3b8';
  ctx.lineWidth = 1.3;
  ctx.stroke();

  // Brushed steel curb nose trim at Lv.5
  if (lvl === 5) {
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(curbX + 6, curbY + curbH - 3, curbW - 12, 2.5);
  }

  // 2. Painted Emerald Parking Stall Outlines, Wheel Stops & Lightning Symbols
  const centers = getEvBayCenters(lvl, w);
  const bayW = lvl >= 4 ? 58 : lvl === 3 ? 68 : 74;
  const bayY = 48;
  const bayH = 74;

  for (const cx of centers) {
    const bx = cx - bayW / 2;

    // Subtle dark tire wear track inside bay
    ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
    ctx.fillRect(bx + 10, bayY + 14, 9, bayH - 18);
    ctx.fillRect(bx + bayW - 19, bayY + 14, 9, bayH - 18);

    // Crisp emerald-green painted stall lines
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.82)';
    ctx.lineWidth = 2;
    rrect(ctx, bx + 2, bayY, bayW - 4, bayH, 5);
    ctx.stroke();

    // Black-white rubber wheel stop near top of bay
    const wsW = Math.min(38, bayW - 16);
    const wsX = cx - wsW / 2;
    const wsY = bayY + 6;
    ctx.fillStyle = '#1e293b';
    rrect(ctx, wsX, wsY, wsW, 6, 2);
    ctx.fill();
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(wsX + 5, wsY + 1.2, 8, 3.6);
    ctx.fillRect(wsX + wsW - 13, wsY + 1.2, 8, 3.6);

    // Clean geometric emerald lightning bolt ground symbol
    const ly = bayY + 43;
    const sc = lvl >= 4 ? 0.84 : 0.96;
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.65)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, ly, 13.5 * sc, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.moveTo(cx + 2.5 * sc, ly - 9.5 * sc);
    ctx.lineTo(cx - 6.5 * sc, ly + 1.2 * sc);
    ctx.lineTo(cx - 0.5 * sc, ly + 1.2 * sc);
    ctx.lineTo(cx - 2.5 * sc, ly + 9.5 * sc);
    ctx.lineTo(cx + 6.5 * sc, ly - 1.2 * sc);
    ctx.lineTo(cx + 0.5 * sc, ly - 1.2 * sc);
    ctx.closePath();
    ctx.fill();

    // Standalone white-and-emerald DC charger kiosk along top curb
    drawEvChargerKiosk(ctx, cx, 31, lvl === 5, lvl >= 2);

    // Lv.2+: Steel safety crash bollards flanking each charger pedestal
    if (lvl >= 2) {
      const bOff = lvl === 5 ? 21 : 17;
      drawBollard(ctx, cx - bOff, 37, '#e2e8f0', '#059669', 3.1);
      drawBollard(ctx, cx + bOff, 37, '#e2e8f0', '#059669', 3.1);
    }
  }

  // Lv.4+: Slim charge-status screen pillar on left curb flank
  if (lvl >= 4) {
    const px = 20;
    const py = 22;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.3)';
    rrect(ctx, px + 2, py + 2.5, 14, 18, 3);
    ctx.fill();
    ctx.fillStyle = '#1e293b';
    rrect(ctx, px, py, 14, 18, 3);
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#10b981';
    ctx.fillRect(px + 3, py + 4, 8, 3);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(px + 3, py + 9.5, 6, 3);
  }

  // Lv.3: Slim minimalist rear steel rain overhang bar (NOT a building!)
  if (lvl === 3) {
    const barX = 36;
    const barY = 12;
    const barW = w - 72;
    const barH = 12;
    drawMultiLayerShadow(ctx, barX, barY, barW, barH, 3, 3, 5, 0.65);
    const barGrad = ctx.createLinearGradient(barX, barY, barX, barY + barH);
    barGrad.addColorStop(0, '#cbd5e1');
    barGrad.addColorStop(0.5, '#94a3b8');
    barGrad.addColorStop(1, '#475569');
    ctx.fillStyle = barGrad;
    rrect(ctx, barX, barY, barW, barH, 3);
    ctx.fill();
    ctx.fillStyle = '#059669';
    ctx.fillRect(barX + 4, barY + barH - 2.5, barW - 8, 2);
  }

  // Lv.4: Slim photovoltaic solar sunshade strip along rear curb
  if (lvl === 4) {
    const barX = 40;
    const barY = 10;
    const barW = w - 58;
    const barH = 15;
    drawMultiLayerShadow(ctx, barX, barY, barW, barH, 3, 3, 5, 0.72);
    ctx.fillStyle = '#334155';
    rrect(ctx, barX, barY, barW, barH, 3);
    ctx.fill();
    drawSolarModuleGrid(ctx, barX + 4, barY + 2, barW - 8, barH - 4, 6, 1, 2.5);
  }

  // Lv.5: Full sleek architectural linear solar bar + landscaped end planters
  if (lvl === 5) {
    const barX = 36;
    const barY = 9;
    const barW = w - 72;
    const barH = 17;
    drawMultiLayerShadow(ctx, barX, barY, barW, barH, 4, 3, 6, 0.8);
    ctx.fillStyle = '#1e293b';
    rrect(ctx, barX, barY, barW, barH, 4);
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    drawSolarModuleGrid(ctx, barX + 5, barY + 2.5, barW - 10, barH - 6.5, 7, 1, 2.5);
    // Clean emerald linear trim bar on front lip
    ctx.fillStyle = '#059669';
    ctx.fillRect(barX + 6, barY + barH - 2.5, barW - 12, 2);

    // Landscaped architectural end planters on left & right flanks
    for (const [px, seed] of [
      [14, 651],
      [w - 34, 652],
    ] as const) {
      ctx.fillStyle = '#cbd5e1';
      rrect(ctx, px, 48, 20, 74, 5);
      ctx.fill();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#4a3728';
      rrect(ctx, px + 3, 51, 14, 68, 3);
      ctx.fill();
      drawShrub(ctx, px + 10, 64, 7.5, seed, false);
      drawShrub(ctx, px + 10, 85, 8, seed + 10, true);
      drawShrub(ctx, px + 10, 106, 7.5, seed + 20, false);
    }
  }
}

function drawRearEvNight(ctx: CanvasRenderingContext2D, w: number, _h: number, level: number): void {
  const lvl = clampLevel(level, 1, 5);
  const centers = getEvBayCenters(lvl, w);

  for (const cx of centers) {
    // Calm warm architectural downlight over each charging stall
    drawRadialLightPool(
      ctx,
      cx,
      78,
      lvl >= 4 ? 36 : 42,
      44,
      lvl === 5 ? 'rgba(255, 248, 224, 0.56)' : 'rgba(255, 248, 224, 0.44)',
      'rgba(254, 243, 199, 0.14)'
    );

    // Subtle crisp emerald status LED on each DC charger pedestal
    drawRadialLightPool(ctx, cx, 31, 16, 11, 'rgba(16, 185, 129, 0.44)', 'rgba(16, 185, 129, 0.1)');
    ctx.fillStyle = 'rgba(52, 211, 153, 0.9)';
    rrect(ctx, cx - 5, 29.5, 10, 2.8, 1);
    ctx.fill();
  }

  // Status screen pillar subtle glow (Lv.4+)
  if (lvl >= 4) {
    drawRadialLightPool(ctx, 27, 31, 16, 16, 'rgba(16, 185, 129, 0.34)', 'rgba(56, 189, 248, 0.1)');
    ctx.fillStyle = 'rgba(52, 211, 153, 0.88)';
    ctx.fillRect(23, 26, 8, 3);
    ctx.fillStyle = 'rgba(125, 211, 252, 0.82)';
    ctx.fillRect(23, 31.5, 6, 3);
  }

  // Calm linear architectural underside downlight bar (Lv.5)
  if (lvl === 5) {
    ctx.fillStyle = 'rgba(255, 248, 224, 0.32)';
    rrect(ctx, 42, 24, w - 84, 3, 1.5);
    ctx.fill();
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
// 3. ARKA GÜNEŞ ENERJİSİ ÇİFTLİĞİ (300 x 120)
// ============================================================================

function drawRearSolarDay(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const px = 6;
  const py = 6;
  const pw = w - 12;
  const ph = h - 12;

  // Low security perimeter concrete curb
  drawMultiLayerShadow(ctx, px, py, pw, ph, 7, 4, 5, 0.65);
  const curbGrad = ctx.createLinearGradient(px, py, px + pw, py + ph);
  curbGrad.addColorStop(0, '#e2e8f0');
  curbGrad.addColorStop(1, '#b6c2d0');
  ctx.fillStyle = curbGrad;
  rrect(ctx, px, py, pw, ph, 7);
  ctx.fill();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Inner crushed-gravel ballast bed
  const gx = px + 6;
  const gy = py + 6;
  const gw = pw - 12;
  const gh = ph - 12;
  ctx.fillStyle = '#c4cbd4';
  rrect(ctx, gx, gy, gw, gh, 4);
  ctx.fill();
  drawSpeckleTexture(ctx, gx, gy, gw, gh, 701, 130, [
    'rgba(71,85,105,0.22)',
    'rgba(255,255,255,0.34)',
    'rgba(100,116,139,0.2)',
    'rgba(148,163,184,0.24)',
  ]);

  // 3 neat horizontal rows of ground-mounted monocrystalline photovoltaic panels
  const arrayX = gx + 6;
  const arrayW = gw - 52;
  const rowH = 24;
  const rowGap = 7;

  for (let r = 0; r < 3; r++) {
    const ry = gy + 6 + r * (rowH + rowGap);

    // Galvanized steel mounting rail & support feet visible beneath row
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(arrayX + 4, ry + rowH - 1, arrayW - 8, 3);
    ctx.fillStyle = '#64748b';
    for (let sx = arrayX + 16; sx < arrayX + arrayW - 10; sx += 44) {
      ctx.fillRect(sx, ry + rowH, 5, 3.5);
    }

    // Row of 5 monocrystalline panels
    drawSolarModuleGrid(ctx, arrayX, ry, arrayW, rowH, 5, 1, 3);
  }

  // Concrete inverter pad & electrical cabinet on right flank
  const invPadX = gx + gw - 40;
  const invPadY = gy + 18;
  ctx.fillStyle = '#dde4ec';
  rrect(ctx, invPadX, invPadY, 34, 60, 4);
  ctx.fill();
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Steel conduit pipe linking panels to inverter
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(arrayX + arrayW, invPadY + 14);
  ctx.lineTo(invPadX + 6, invPadY + 14);
  ctx.moveTo(arrayX + arrayW, invPadY + 44);
  ctx.lineTo(invPadX + 6, invPadY + 44);
  ctx.stroke();

  // Industrial white-grey inverter cabinet
  drawMultiLayerShadow(ctx, invPadX + 5, invPadY + 8, 24, 44, 3, 2.5, 3.5, 0.7);
  const cabGrad = ctx.createLinearGradient(invPadX + 5, invPadY + 8, invPadX + 29, invPadY + 52);
  cabGrad.addColorStop(0, '#f8fafc');
  cabGrad.addColorStop(1, '#cbd5e1');
  ctx.fillStyle = cabGrad;
  rrect(ctx, invPadX + 5, invPadY + 8, 24, 44, 3);
  ctx.fill();
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Cooling louver lines on cabinet
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 0.9;
  for (let ly = invPadY + 26; ly < invPadY + 46; ly += 4) {
    ctx.beginPath();
    ctx.moveTo(invPadX + 9, ly);
    ctx.lineTo(invPadX + 25, ly);
    ctx.stroke();
  }

  // Subtle green status indicator dot
  ctx.fillStyle = '#1e293b';
  rrect(ctx, invPadX + 9, invPadY + 13, 16, 8, 1.5);
  ctx.fill();
  ctx.fillStyle = '#10b981';
  ctx.beginPath();
  ctx.arc(invPadX + 14, invPadY + 17, 2.1, 0, Math.PI * 2);
  ctx.fill();

  // Small perimeter corner posts
  for (const [bx, by] of [
    [px + 4, py + 4],
    [px + pw - 4, py + 4],
    [px + 4, py + ph - 4],
    [px + pw - 4, py + ph - 4],
  ] as const) {
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.arc(bx, by, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawRearSolarNight(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  // Subtle green status glow on inverter cabinet
  const invDotX = w - 38;
  const invDotY = 47;
  drawRadialLightPool(ctx, invDotX, invDotY, 16, 16, 'rgba(16, 185, 129, 0.5)', 'rgba(16, 185, 129, 0.12)');
  ctx.fillStyle = '#34d399';
  ctx.beginPath();
  ctx.arc(invDotX, invDotY, 2.4, 0, Math.PI * 2);
  ctx.fill();

  // Calm low-glare warm corner perimeter marker glow
  for (const [lx, ly] of [
    [12, 12],
    [w - 12, 12],
    [12, h - 12],
    [w - 12, h - 12],
  ] as const) {
    drawRadialLightPool(ctx, lx, ly, 16, 16, 'rgba(254, 240, 180, 0.34)', 'rgba(245, 158, 11, 0.08)');
  }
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
// 4. REAR LOCKED PAD & 4 NEW REAR FACILITIES (240 x 180, Lv.1 → Lv.5 Day/Night)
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
  const px = 10;
  const py = 10;
  const pw = w - 20;
  const ph = h - 20;

  drawConcretePad(ctx, px, py, pw, ph, 10, 901);

  // Inner compacted gravel & neatly bordered expansion plot
  const ix = px + 10;
  const iy = py + 10;
  const iw = pw - 20;
  const ih = ph - 20;
  const innerGrad = ctx.createLinearGradient(ix, iy, ix + iw, iy + ih);
  innerGrad.addColorStop(0, '#c7d0da');
  innerGrad.addColorStop(1, '#b4bfcc');
  ctx.fillStyle = innerGrad;
  rrect(ctx, ix, iy, iw, ih, 6);
  ctx.fill();
  drawSpeckleTexture(ctx, ix, iy, iw, ih, 902, 95, [
    'rgba(71,85,105,0.18)',
    'rgba(255,255,255,0.28)',
    'rgba(100,116,139,0.16)',
  ]);

  // Crisp subtle architectural survey dashes
  ctx.strokeStyle = 'rgba(71, 85, 105, 0.36)';
  ctx.lineWidth = 1.4;
  ctx.setLineDash([7, 5]);
  rrect(ctx, ix + 10, iy + 10, iw - 20, ih - 20, 4);
  ctx.stroke();
  ctx.setLineDash([]);

  // Corner concrete survey blocks
  for (const [cx, cy] of [
    [ix + 12, iy + 12],
    [ix + iw - 12, iy + 12],
    [ix + 12, iy + ih - 12],
    [ix + iw - 12, iy + ih - 12],
  ] as const) {
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(cx - 3.5, cy - 3.5, 7, 7);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(cx - 1.5, cy - 1.5, 3, 3);
  }

  // Calm center architectural plus mark (minimalist blueprint marker)
  ctx.strokeStyle = 'rgba(71, 85, 105, 0.44)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 12, h / 2);
  ctx.lineTo(w / 2 + 12, h / 2);
  ctx.moveTo(w / 2, h / 2 - 12);
  ctx.lineTo(w / 2, h / 2 + 12);
  ctx.stroke();

  // Neat small corner shrubs along top border
  drawShrub(ctx, px + 12, py + 12, 8.5, 911, false);
  drawShrub(ctx, px + pw - 12, py + 12, 8.5, 912, false);
}

// ----------------------------------------------------------------------------
// 4A. fuelSilo (Ana Yakıt Silosu, 240 x 180)
// ----------------------------------------------------------------------------

function drawHorizontalTank(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  ctx.save();
  // Concrete support saddles underneath tank
  ctx.fillStyle = '#94a3b8';
  rrect(ctx, x + w * 0.16, y - 3, 10, h + 6, 2);
  ctx.fill();
  rrect(ctx, x + w * 0.78, y - 3, 10, h + 6, 2);
  ctx.fill();

  // Tank ground shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  rrect(ctx, x + 4, y + 5, w, h, h / 2);
  ctx.fill();

  // Cylindrical steel tank shading (top-lit 3D cylinder)
  const cylGrad = ctx.createLinearGradient(x, y, x, y + h);
  cylGrad.addColorStop(0, '#f8fafc');
  cylGrad.addColorStop(0.28, '#e2e8f0');
  cylGrad.addColorStop(0.68, '#b8c4d2');
  cylGrad.addColorStop(1, '#7c8b9e');
  ctx.fillStyle = cylGrad;
  rrect(ctx, x, y, w, h, h / 2);
  ctx.fill();

  // Petrol Ofisi crimson corporate stripe bands
  ctx.save();
  rrect(ctx, x, y, w, h, h / 2);
  ctx.clip();
  const bandGrad = ctx.createLinearGradient(x, y, x, y + h);
  bandGrad.addColorStop(0, '#ef4444');
  bandGrad.addColorStop(0.45, '#b91c1c');
  bandGrad.addColorStop(1, '#7f1d1d');
  ctx.fillStyle = bandGrad;
  ctx.fillRect(x + w * 0.12, y, w * 0.1, h);
  ctx.fillRect(x + w * 0.78, y, w * 0.1, h);

  // Specular top cylindrical ridge highlight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.fillRect(x + 8, y + h * 0.16, w - 16, Math.max(2, h * 0.14));
  ctx.restore();

  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.2;
  rrect(ctx, x, y, w, h, h / 2);
  ctx.stroke();

  // Top inspection manhole hatch & pressure valve
  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.arc(x + w * 0.5, y + h * 0.5, Math.min(5.5, h * 0.24), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.arc(x + w * 0.5, y + h * 0.5, Math.min(3.2, h * 0.14), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawVerticalSilo(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  ctx.save();
  // Tall vertical silo cast shadow toward SE
  ctx.fillStyle = 'rgba(15, 23, 42, 0.3)';
  ctx.beginPath();
  ctx.ellipse(cx + r * 0.34, cy + r * 0.4, r * 1.04, r * 0.96, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // Domed steel roof gradient
  const dome = ctx.createRadialGradient(cx - r * 0.32, cy - r * 0.32, r * 0.1, cx, cy, r);
  dome.addColorStop(0, '#ffffff');
  dome.addColorStop(0.45, '#e2e8f0');
  dome.addColorStop(0.82, '#94a3b8');
  dome.addColorStop(1, '#64748b');
  ctx.fillStyle = dome;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  // Corporate crimson perimeter ring
  ctx.strokeStyle = '#b91c1c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, r - 2.5, 0, Math.PI * 2);
  ctx.stroke();

  // Radial roof ribs
  ctx.strokeStyle = 'rgba(71, 85, 105, 0.32)';
  ctx.lineWidth = 0.9;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 5, cy + Math.sin(a) * 5);
    ctx.lineTo(cx + Math.cos(a) * (r - 4), cy + Math.sin(a) * (r - 4));
    ctx.stroke();
  }

  // Center top vent cap
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.arc(cx, cy, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawFuelSiloDay(ctx: CanvasRenderingContext2D, w: number, h: number, level: number): void {
  const lvl = clampLevel(level, 1, 5);
  drawConcretePad(ctx, 8, 8, w - 16, h - 16, 9, 1000 + lvl);

  // L4-L5: Reinforced concrete containment berm wall + front hazard stripe apron
  if (lvl >= 4) {
    ctx.fillStyle = '#b4c0ce';
    rrect(ctx, 16, 16, w - 32, h - 42, 6);
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Yellow/charcoal hazard stripe apron at south entrance (L5)
    if (lvl === 5) {
      const hx = 24;
      const hy = h - 22;
      const hw = w - 48;
      ctx.save();
      rrect(ctx, hx, hy, hw, 8, 2);
      ctx.clip();
      ctx.fillStyle = '#eab308';
      ctx.fillRect(hx, hy, hw, 8);
      ctx.fillStyle = '#1e293b';
      for (let sx = hx - 8; sx < hx + hw + 8; sx += 14) {
        ctx.beginPath();
        ctx.moveTo(sx, hy);
        ctx.lineTo(sx + 6, hy);
        ctx.lineTo(sx + 1, hy + 8);
        ctx.lineTo(sx - 5, hy + 8);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }

  if (lvl === 1) {
    drawHorizontalTank(ctx, 42, 64, 156, 48);
    return;
  }

  if (lvl === 2) {
    drawHorizontalTank(ctx, 32, 36, 146, 40);
    drawHorizontalTank(ctx, 32, 96, 146, 40);

    // Overhead steel manifold piping linking twin tanks to pressure gauge box
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(105, 56);
    ctx.lineTo(105, 116);
    ctx.moveTo(105, 86);
    ctx.lineTo(192, 86);
    ctx.stroke();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // Pressure gauge box on right
    ctx.fillStyle = '#334155';
    rrect(ctx, 188, 70, 26, 32, 3);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(201, 80, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(201, 93, 4.5, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (lvl === 3) {
    drawHorizontalTank(ctx, 26, 26, 162, 32);
    drawHorizontalTank(ctx, 26, 72, 162, 32);
    drawHorizontalTank(ctx, 26, 118, 162, 32);

    // Galvanized steel inspection catwalk bridge spanning across all 3 tanks
    ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
    ctx.fillRect(102, 22, 22, 134);
    ctx.fillStyle = '#94a3b8';
    rrect(ctx, 98, 20, 22, 136, 2);
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    // Grate rungs
    ctx.strokeStyle = 'rgba(30, 41, 59, 0.35)';
    ctx.lineWidth = 0.9;
    for (let gy = 26; gy < 152; gy += 6) {
      ctx.beginPath();
      ctx.moveTo(100, gy);
      ctx.lineTo(118, gy);
      ctx.stroke();
    }
    // Side handrails
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(99, 20);
    ctx.lineTo(99, 156);
    ctx.moveTo(119, 20);
    ctx.lineTo(119, 156);
    ctx.stroke();

    // Access ladder on right edge
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(196, 36);
    ctx.lineTo(196, 140);
    ctx.moveTo(206, 36);
    ctx.lineTo(206, 140);
    ctx.stroke();
    for (let ly = 42; ly < 138; ly += 8) {
      ctx.beginPath();
      ctx.moveTo(196, ly);
      ctx.lineTo(206, ly);
      ctx.stroke();
    }
    return;
  }

  if (lvl === 4) {
    // 4 high-capacity horizontal storage tanks inside berm + pump house skid + bollards
    drawHorizontalTank(ctx, 26, 24, 136, 25);
    drawHorizontalTank(ctx, 26, 54, 136, 25);
    drawHorizontalTank(ctx, 26, 84, 136, 25);
    drawHorizontalTank(ctx, 26, 114, 136, 25);

    // Overhead galvanized inspection catwalk
    ctx.fillStyle = '#94a3b8';
    rrect(ctx, 84, 22, 18, 120, 2);
    ctx.fill();
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Compact industrial pump house skid on right inside berm
    drawMultiLayerShadow(ctx, 174, 34, 40, 92, 4, 3, 4, 0.75);
    ctx.fillStyle = '#cbd5e1';
    rrect(ctx, 174, 34, 40, 92, 4);
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(178, 42, 32, 6);
    // Pump pipes
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2.6;
    for (const py of [36, 66, 96, 126]) {
      ctx.beginPath();
      ctx.moveTo(162, py);
      ctx.lineTo(174, Math.min(118, Math.max(44, py)));
      ctx.stroke();
    }

    // Safety bollards along south apron
    for (const bx of [36, 78, 120, 162, 204]) {
      drawBollard(ctx, bx, 158, '#facc15', '#1e293b', 3.4);
    }
    return;
  }

  // Lv.5 Flagship Corporate Fuel Terminal: 4 large vertical domed silos + twin catwalks + foam monitor!
  drawVerticalSilo(ctx, 64, 52, 27);
  drawVerticalSilo(ctx, 130, 52, 27);
  drawVerticalSilo(ctx, 64, 114, 27);
  drawVerticalSilo(ctx, 130, 114, 27);

  // Twin galvanized steel catwalk bridges joining all 4 silos
  ctx.fillStyle = '#94a3b8';
  rrect(ctx, 58, 76, 78, 13, 2);
  ctx.fill();
  rrect(ctx, 91, 46, 13, 74, 2);
  ctx.fill();
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 1.3;
  ctx.strokeRect(58, 76, 78, 13);
  ctx.strokeRect(91, 46, 13, 74);

  // Right terminal control/pump manifold house
  drawMultiLayerShadow(ctx, 172, 28, 44, 72, 4, 4, 5, 0.8);
  ctx.fillStyle = '#e2e8f0';
  rrect(ctx, 172, 28, 44, 72, 4);
  ctx.fill();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(175, 31, 38, 6);
  drawHvacUnit(ctx, 178, 44, 32, 22);

  // Bright red fire-suppression foam monitor turret on SE concrete pedestal
  ctx.fillStyle = '#64748b';
  ctx.beginPath();
  ctx.arc(194, 124, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.arc(194, 124, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(194, 124);
  ctx.lineTo(182, 114);
  ctx.stroke();

  // Safety bollards
  for (const bx of [32, 208]) {
    drawBollard(ctx, bx, 154, '#facc15', '#1e293b', 3.4);
  }
}

function drawFuelSiloNight(ctx: CanvasRenderingContext2D, w: number, h: number, level: number): void {
  const lvl = clampLevel(level, 1, 5);
  // Practical warm industrial safety bulkhead lights (calm amber)
  const lamps: [number, number][] =
    lvl <= 2
      ? [
          [120, 88],
          [198, 86],
        ]
      : lvl <= 4
        ? [
            [42, 42],
            [184, 82],
            [108, 138],
          ]
        : [
            [64, 52],
            [130, 52],
            [64, 114],
            [130, 114],
            [194, 66],
            [w / 2, h - 22],
          ];

  for (const [lx, ly] of lamps) {
    drawRadialLightPool(ctx, lx, ly, 30, 28, 'rgba(254, 240, 180, 0.45)', 'rgba(245, 158, 11, 0.14)');
  }
  if (lvl >= 4) {
    // Subtle green pressure OK indicator on pump house
    ctx.fillStyle = '#34d399';
    ctx.beginPath();
    ctx.arc(190, 82, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ----------------------------------------------------------------------------
// 4B. driverRest (TIR & Şoför Dinlenme Tesisi, 240 x 180)
// ----------------------------------------------------------------------------

function drawDriverRestDay(ctx: CanvasRenderingContext2D, w: number, h: number, level: number): void {
  const lvl = clampLevel(level, 1, 5);
  drawConcretePad(ctx, 8, 8, w - 16, h - 16, 9, 2000 + lvl);

  if (lvl === 1) {
    // Compact wooden/slate rest cabin + front cedar bench
    const bx = 54;
    const by = 32;
    const bw = 132;
    const bh = 88;
    drawMultiLayerShadow(ctx, bx, by, bw, bh, 6, 6, 8, 0.85);
    const roofGrad = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
    roofGrad.addColorStop(0, '#64748b');
    roofGrad.addColorStop(0.5, '#475569');
    roofGrad.addColorStop(1, '#334155');
    ctx.fillStyle = roofGrad;
    rrect(ctx, bx, by, bw, bh, 6);
    ctx.fill();
    // Center ridge line
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bx + 8, by + bh / 2);
    ctx.lineTo(bx + bw - 8, by + bh / 2);
    ctx.stroke();
    // Timber wall trim lip at south
    ctx.fillStyle = '#b8824c';
    ctx.fillRect(bx + 10, by + bh - 4, bw - 20, 4);
    // Front bench
    drawCedarBench(ctx, w / 2 - 26, 134, 52, 13, false);
    drawShrub(ctx, 34, 136, 9, 2011, false);
    return;
  }

  if (lvl === 2) {
    // Expanded cabin + separate shower/WC wing + roof skylight vents
    // Main rest wing (left)
    drawRoofSlab(ctx, 26, 28, 114, 96, 6, '#7c8b9e', '#58677a', '#b8824c', 2021, 7, 9, 0.88);
    // Shower/WC wing (right)
    drawRoofSlab(ctx, 144, 36, 70, 82, 5, '#cbd5e1', '#94a3b8', '#e2e8f0', 2022, 6, 8, 0.82);
    // Two shower exhaust vents + skylight
    for (const vy of [56, 92]) {
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.arc(179, vy, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(179, vy, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    drawSkylight(ctx, 48, 52, 56, 30, 2);
    drawCedarBench(ctx, 56, 138, 56, 13, false);
    drawShrub(ctx, 198, 140, 10, 2025, true);
    return;
  }

  if (lvl === 3) {
    // Main rest building + front shaded veranda deck with awning & outdoor seating tables
    drawRoofSlab(ctx, 24, 22, 192, 82, 7, '#64748b', '#475569', '#cbd5e1', 2031, 7, 9, 0.9);
    drawSkylight(ctx, 42, 38, 66, 32, 3);
    drawHvacUnit(ctx, 152, 36, 44, 30);

    // Timber veranda deck extending forward
    const vx = 26;
    const vy = 104;
    const vw = 188;
    const vh = 54;
    const wood = ctx.createLinearGradient(vx, vy, vx, vy + vh);
    wood.addColorStop(0, '#c8925a');
    wood.addColorStop(1, '#9e6836');
    ctx.fillStyle = wood;
    rrect(ctx, vx, vy, vw, vh, 5);
    ctx.fill();
    ctx.strokeStyle = 'rgba(69, 26, 3, 0.28)';
    ctx.lineWidth = 0.8;
    for (let py = vy + 7; py < vy + vh - 3; py += 7) {
      ctx.beginPath();
      ctx.moveTo(vx + 2, py);
      ctx.lineTo(vx + vw - 2, py);
      ctx.stroke();
    }

    // Striped terracotta/cream fabric veranda awning strip
    drawMultiLayerShadow(ctx, 32, 98, 176, 18, 3, 3, 5, 0.65);
    for (let i = 0; i < 11; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#b45309' : '#f5efe6';
      ctx.fillRect(32 + i * 16, 98, 16, 18);
    }
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1;
    ctx.strokeRect(32, 98, 176, 18);

    // 2 outdoor cedar seating tables with benches on deck
    for (const tx of [68, 162]) {
      drawCedarBench(ctx, tx - 20, 122, 40, 8, false);
      drawCedarBench(ctx, tx - 20, 146, 40, 8, false);
      ctx.fillStyle = '#7c471f';
      rrect(ctx, tx - 22, 132, 44, 12, 2);
      ctx.fill();
    }
    return;
  }

  if (lvl === 4) {
    // Wide two-wing highway rest house + laundry/shower roof vents + vending alcove + planters
    // Left lounge wing
    drawRoofSlab(ctx, 20, 20, 128, 94, 7, '#58677a', '#3f4d60', '#cbd5e1', 2041, 8, 10, 0.92);
    // Right shower & laundry wing
    drawRoofSlab(ctx, 146, 26, 74, 88, 6, '#94a3b8', '#708094', '#e2e8f0', 2042, 7, 9, 0.88);

    drawSkylight(ctx, 34, 34, 68, 34, 3);
    drawHvacUnit(ctx, 110, 34, 28, 30);

    // Shower/laundry vents + solar water heater strip on right wing
    drawSolarModuleGrid(ctx, 156, 36, 54, 24, 2, 1, 3);
    for (const vx of [168, 198]) {
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.arc(vx, 82, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(vx, 82, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Recessed vending machine alcove on front right
    ctx.fillStyle = '#1e293b';
    rrect(ctx, 154, 114, 54, 16, 3);
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(158, 117, 14, 10);
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(175, 117, 14, 10);
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(192, 117, 12, 10);

    // Timber seating terrace on front left
    ctx.fillStyle = '#b9834e';
    rrect(ctx, 24, 116, 120, 44, 5);
    ctx.fill();
    drawGlassCurtainStrip(ctx, 34, 112, 98, 9, 4);
    drawCedarBench(ctx, 36, 134, 42, 11, false);
    drawCedarBench(ctx, 90, 134, 42, 11, false);

    drawFasciaSign(ctx, 42, 94, 84, 16, 3, '#78350f', '#451a03', '#fed7aa', 'DİNLENME', 9.5, '#fffbeb');
    drawShrub(ctx, 24, 158, 9.5, 2048, true);
    drawShrub(ctx, 214, 156, 9.5, 2049, false);
    return;
  }

  // Lv.5 Grand Modern Highway Driver Lounge Complex with timber pergola terrace & warm glass windows!
  drawRoofSlab(ctx, 18, 16, 204, 92, 8, '#475569', '#334155', '#e2e8f0', 2051, 9, 11, 0.96);
  // Warm architectural cedar accent trim on roof
  ctx.fillStyle = '#b8824c';
  rrect(ctx, 24, 98, 192, 7, 2);
  ctx.fill();

  drawSkylight(ctx, 32, 28, 98, 42, 4);
  drawHvacUnit(ctx, 144, 28, 42, 32);
  drawSolarModuleGrid(ctx, 144, 66, 66, 22, 3, 1, 2.5);

  // Wide warm glass lounge facade
  drawGlassCurtainStrip(ctx, 30, 104, 180, 11, 7);

  // Slatted timber pergola terrace extending across front
  const px = 22;
  const py = 115;
  const pw = 196;
  const ph = 48;
  const deckGrad = ctx.createLinearGradient(px, py, px, py + ph);
  deckGrad.addColorStop(0, '#c8945e');
  deckGrad.addColorStop(1, '#9a6332');
  ctx.fillStyle = deckGrad;
  rrect(ctx, px, py, pw, ph, 5);
  ctx.fill();

  // Lounge tables & chairs under pergola
  for (const tx of [62, 120, 178]) {
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.arc(tx, 140, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  // Overhead architectural cedar pergola slats (semi-open shadow strips!)
  ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
  for (let rx = px + 10; rx < px + pw - 6; rx += 14) {
    ctx.fillRect(rx + 3, py + 3, 4.5, ph - 8);
  }
  ctx.fillStyle = '#854d27';
  for (let rx = px + 8; rx < px + pw - 6; rx += 14) {
    ctx.fillRect(rx, py, 4.5, ph - 8);
  }
  ctx.strokeStyle = '#5c3314';
  ctx.lineWidth = 2;
  ctx.strokeRect(px + 2, py + 1, pw - 4, ph - 9);

  drawFasciaSign(
    ctx,
    w / 2 - 58,
    88,
    116,
    17,
    3.5,
    '#1e293b',
    '#0f172a',
    '#d97706',
    'ŞOFÖR LOUNGE',
    9.8,
    '#fef3c7'
  );

  drawShrub(ctx, 20, 160, 9.5, 2058, true);
  drawShrub(ctx, 220, 160, 9.5, 2059, true);
}

function drawDriverRestNight(ctx: CanvasRenderingContext2D, w: number, _h: number, level: number): void {
  const lvl = clampLevel(level, 1, 5);
  if (lvl <= 2) {
    drawRadialLightPool(ctx, 104, 128, 48, 30, 'rgba(254, 240, 180, 0.58)', 'rgba(245, 158, 11, 0.18)');
    if (lvl === 2) {
      drawRadialLightPool(ctx, 76, 68, 36, 24, 'rgba(254, 240, 180, 0.45)', 'rgba(245, 158, 11, 0.12)');
    }
    return;
  }

  // Inviting warm amber terrace & window glow (Lv.3-5)
  drawRadialLightPool(ctx, w / 2, 134, 96, 40, 'rgba(253, 224, 130, 0.65)', 'rgba(245, 158, 11, 0.22)');
  ctx.fillStyle = 'rgba(255, 246, 206, 0.85)';
  rrect(ctx, 36, 106, lvl === 5 ? 168 : 112, 8.5, 2);
  ctx.fill();

  // Skylight warm interior glow
  drawRadialLightPool(ctx, 78, 50, 48, 28, 'rgba(254, 240, 180, 0.5)', 'rgba(245, 158, 11, 0.14)');
  ctx.fillStyle = 'rgba(255, 246, 206, 0.76)';
  rrect(ctx, 38, 34, lvl === 5 ? 86 : 58, 30, 2);
  ctx.fill();

  if (lvl === 4) {
    // Vending alcove glow
    drawRadialLightPool(ctx, 181, 122, 26, 18, 'rgba(254, 243, 199, 0.56)', 'rgba(56, 189, 248, 0.12)');
  }
  if (lvl === 5) {
    // Warm pergola table lantern pools
    for (const tx of [62, 120, 178]) {
      drawRadialLightPool(ctx, tx, 140, 24, 22, 'rgba(254, 230, 155, 0.62)', 'rgba(245, 158, 11, 0.18)');
    }
  }
}

// ----------------------------------------------------------------------------
// 4C. detailGarage (VIP Detay & Kaplama Garajı, 240 x 180)
// ----------------------------------------------------------------------------

function drawDetailGarageDay(ctx: CanvasRenderingContext2D, w: number, h: number, level: number): void {
  const lvl = clampLevel(level, 1, 5);
  drawConcretePad(ctx, 8, 8, w - 16, h - 16, 9, 3000 + lvl, lvl <= 2);

  if (lvl === 1) {
    // Open-front matte steel detailing canopy over dark concrete bay + floor drain
    const bx = 46;
    const by = 28;
    const bw = 148;
    const bh = 122;

    // Dark bay drainage grate & wheel guide lines visible in front
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.5)';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(bx + 18, by + 18, bw - 36, bh - 12);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(w / 2 - 22, by + bh - 12, 44, 6);

    // Matte charcoal steel canopy over upper 72% of bay
    drawMultiLayerShadow(ctx, bx, by, bw, 92, 6, 7, 9, 0.9);
    const canGrad = ctx.createLinearGradient(bx, by, bx + bw, by + 92);
    canGrad.addColorStop(0, '#475569');
    canGrad.addColorStop(0.5, '#334155');
    canGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = canGrad;
    rrect(ctx, bx, by, bw, 92, 6);
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Ribbed steel roof seams
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 1;
    for (let sx = bx + 16; sx < bx + bw - 10; sx += 16) {
      ctx.beginPath();
      ctx.moveTo(sx, by + 4);
      ctx.lineTo(sx, by + 88);
      ctx.stroke();
    }
    return;
  }

  if (lvl === 2) {
    // Enclosed sleek charcoal-and-silver single studio garage with wide front door apron
    const bx = 34;
    const by = 22;
    const bw = 172;
    const bh = 114;

    // Front concrete apron with crisp door threshold
    ctx.fillStyle = '#cbd5e1';
    rrect(ctx, bx + 26, by + bh - 2, bw - 52, 26, 4);
    ctx.fill();
    ctx.fillStyle = '#334155';
    ctx.fillRect(bx + 36, by + bh - 2, bw - 72, 6);

    drawRoofSlab(ctx, bx, by, bw, bh, 7, '#334155', '#1e293b', '#e2e8f0', 3021, 8, 10, 0.95);
    // Silver metallic accent bar along front edge
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(bx + 14, by + bh - 9, bw - 28, 3.5);
    drawSkylight(ctx, bx + 44, by + 30, 84, 34, 3);
    return;
  }

  if (lvl === 3) {
    // Glossy light-gray epoxy floor cutaway + crisp architectural white light arch + polishing cart!
    const bx = 26;
    const by = 18;
    const bw = 188;
    const bh = 142;

    drawMultiLayerShadow(ctx, bx, by, bw, bh, 8, 8, 10, 0.94);

    // Charcoal & brushed-aluminum outer studio walls framing open skylight cutaway
    ctx.fillStyle = '#1e293b';
    rrect(ctx, bx, by, bw, bh, 8);
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Glossy light-gray epoxy studio floor visible inside
    const fx = bx + 14;
    const fy = by + 16;
    const fw = bw - 28;
    const fh = bh - 26;
    const epoxyGrad = ctx.createLinearGradient(fx, fy, fx + fw, fy + fh);
    epoxyGrad.addColorStop(0, '#eef2f6');
    epoxyGrad.addColorStop(0.5, '#dbe3ec');
    epoxyGrad.addColorStop(1, '#c5d0dc');
    ctx.fillStyle = epoxyGrad;
    rrect(ctx, fx, fy, fw, fh, 4);
    ctx.fill();
    drawGlassReflection(ctx, fx, fy, fw, fh, 0.36);

    // Subtle bay alignment guides
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(fx + 20, fy + 16, fw - 56, fh - 26);

    // Bright linear architectural white overhead inspection light arch (non-neon crisp white!)
    for (const ly of [fy + 26, fy + 62, fy + 94]) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
      rrect(ctx, fx + 12, ly + 3, fw - 40, 7, 3);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      rrect(ctx, fx + 10, ly, fw - 40, 6.5, 3);
      ctx.fill();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }

    // Compact rolling red-and-silver polishing cart parked on right side of bay
    ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
    rrect(ctx, fx + fw - 26, fy + 44, 18, 28, 3);
    ctx.fill();
    ctx.fillStyle = '#b91c1c';
    rrect(ctx, fx + fw - 28, fy + 42, 18, 28, 3);
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(fx + fw - 25, fy + 46, 12, 8);
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(fx + fw - 19, fy + 61, 4.5, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (lvl === 4) {
    // Twin-bay VIP detailing studio + ceramic curing heat-lamp arches + side glass reception
    const bx = 18;
    const by = 16;
    const bw = 204;
    const bh = 146;
    drawMultiLayerShadow(ctx, bx, by, bw, bh, 8, 9, 11, 0.96);

    ctx.fillStyle = '#1e293b';
    rrect(ctx, bx, by, bw, bh, 8);
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Twin glossy epoxy detailing bays (left & center)
    for (const bayX of [bx + 12, bx + 84]) {
      const bayY = by + 18;
      const bayW = 64;
      const bayH = 114;
      const ep = ctx.createLinearGradient(bayX, bayY, bayX + bayW, bayY + bayH);
      ep.addColorStop(0, '#f1f5f9');
      ep.addColorStop(1, '#cbd5e1');
      ctx.fillStyle = ep;
      rrect(ctx, bayX, bayY, bayW, bayH, 4);
      ctx.fill();
      drawGlassReflection(ctx, bayX, bayY, bayW, bayH, 0.34);

      // Ceramic curing overhead arches
      for (const ay of [bayY + 22, bayY + 56, bayY + 90]) {
        ctx.fillStyle = '#ffffff';
        rrect(ctx, bayX + 6, ay, bayW - 12, 5.5, 2.5);
        ctx.fill();
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 0.7;
        ctx.stroke();
      }
      // Subtle amber curing lamp accents on bay sides
      ctx.fillStyle = '#d97706';
      ctx.fillRect(bayX + 2, bayY + 34, 3, 40);
      ctx.fillRect(bayX + bayW - 5, bayY + 34, 3, 40);
    }

    // Side glass reception wing on right
    drawGlassCurtainStrip(ctx, bx + 156, by + 20, 38, 110, 2);

    drawFasciaSign(
      ctx,
      bx + 14,
      by + 2,
      132,
      15,
      3,
      '#334155',
      '#0f172a',
      '#e2e8f0',
      'VIP DETAY',
      9.5,
      '#f8fafc'
    );
    return;
  }

  // Lv.5 Flagship Luxury Ceramic & PPF Auto Studio: Twin panoramic bays + brushed aluminum fascia + glass lounge
  const bx = 14;
  const by = 14;
  const bw = 212;
  const bh = 148;
  drawMultiLayerShadow(ctx, bx, by, bw, bh, 9, 10, 12, 1.02);

  // Brushed aluminum & obsidian outer shell
  const shellGrad = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
  shellGrad.addColorStop(0, '#334155');
  shellGrad.addColorStop(0.5, '#1e293b');
  shellGrad.addColorStop(1, '#0f172a');
  ctx.fillStyle = shellGrad;
  rrect(ctx, bx, by, bw, bh, 9);
  ctx.fill();
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Twin glossy panoramic epoxy studio bays
  for (const bayX of [bx + 12, bx + 86]) {
    const bayY = by + 22;
    const bayW = 66;
    const bayH = 112;
    const ep = ctx.createLinearGradient(bayX, bayY, bayX + bayW, bayY + bayH);
    ep.addColorStop(0, '#f8fafc');
    ep.addColorStop(0.5, '#e2e8f0');
    ep.addColorStop(1, '#cbd5e1');
    ctx.fillStyle = ep;
    rrect(ctx, bayX, bayY, bayW, bayH, 4);
    ctx.fill();
    drawGlassReflection(ctx, bayX, bayY, bayW, bayH, 0.42);

    // Architectural crisp-white hexagonal/linear studio skylight strips
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.6;
    for (const ly of [bayY + 20, bayY + 46, bayY + 72, bayY + 96]) {
      ctx.beginPath();
      ctx.moveTo(bayX + 7, ly);
      ctx.lineTo(bayX + bayW - 7, ly);
      ctx.stroke();
    }
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1;
    ctx.strokeRect(bayX + 6, bayY + 12, bayW - 12, bayH - 22);
  }

  // Flagship client glass reception lounge on right
  drawGlassCurtainStrip(ctx, bx + 160, by + 24, 42, 108, 2);
  // Subtle warm interior lounge seating hint through glass
  ctx.fillStyle = 'rgba(217, 119, 6, 0.32)';
  rrect(ctx, bx + 168, by + 56, 26, 36, 4);
  ctx.fill();

  // Brushed aluminum flagship fascia
  drawFasciaSign(
    ctx,
    bx + 12,
    by + 3,
    188,
    16,
    3.5,
    '#e2e8f0',
    '#94a3b8',
    '#f8fafc',
    'VIP DETAY & PPF',
    9.8,
    '#0f172a'
  );

  // Subtle crimson architectural accent bar
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(bx + 18, by + bh - 5, bw - 36, 2.5);

  drawShrub(ctx, 18, 166, 7.5, 3051, false);
  drawShrub(ctx, 222, 166, 7.5, 3052, true);
}

function drawDetailGarageNight(ctx: CanvasRenderingContext2D, w: number, _h: number, level: number): void {
  const lvl = clampLevel(level, 1, 5);
  if (lvl <= 2) {
    drawRadialLightPool(ctx, w / 2, 116, 62, 42, 'rgba(255, 250, 235, 0.56)', 'rgba(254, 243, 199, 0.16)');
    if (lvl === 2) {
      drawRadialLightPool(ctx, w / 2, 69, 44, 22, 'rgba(255, 250, 235, 0.48)', 'rgba(254, 243, 199, 0.14)');
    }
    return;
  }

  if (lvl === 3) {
    // Crisp architectural white studio inspection light strips glowing warmly on epoxy floor
    drawRadialLightPool(ctx, 112, 92, 74, 58, 'rgba(255, 252, 240, 0.68)', 'rgba(254, 243, 199, 0.2)');
    ctx.fillStyle = 'rgba(255, 253, 245, 0.92)';
    for (const ly of [60, 96, 128]) {
      rrect(ctx, 50, ly, 120, 6.5, 3);
      ctx.fill();
    }
    return;
  }

  // Lv.4-5: Twin bright architectural white studio bays + warm amber client reception glass glow
  for (const cx of [60, 134]) {
    drawRadialLightPool(ctx, cx, 92, 42, 60, 'rgba(255, 252, 242, 0.68)', 'rgba(254, 243, 199, 0.2)');
    ctx.fillStyle = 'rgba(255, 253, 245, 0.9)';
    for (const ly of [56, 84, 112]) {
      rrect(ctx, cx - 26, ly, 52, 4.5, 2);
      ctx.fill();
    }
  }
  // Warm client reception lounge glow on right
  drawRadialLightPool(ctx, 194, 92, 30, 52, 'rgba(254, 240, 180, 0.58)', 'rgba(245, 158, 11, 0.18)');
  ctx.fillStyle = 'rgba(255, 246, 206, 0.78)';
  rrect(ctx, 178, 42, 34, 98, 3);
  ctx.fill();
}

// ----------------------------------------------------------------------------
// 4D. greenPark (Yeşil Park & Oturma Alanı, 240 x 180)
// ----------------------------------------------------------------------------

function drawReflectionPond(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  tiered = false
): void {
  ctx.save();
  // Natural stone perimeter rim
  const stones = 18;
  for (let i = 0; i < stones; i++) {
    const a = (i / stones) * Math.PI * 2;
    const sx = cx + Math.cos(a) * (rx + 2.5);
    const sy = cy + Math.sin(a) * (ry + 2.5);
    ctx.fillStyle = i % 3 === 0 ? '#cbd5e1' : i % 3 === 1 ? '#94a3b8' : '#b4bfcc';
    ctx.beginPath();
    ctx.ellipse(sx, sy, 6.2, 4.6, a, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(51, 65, 85, 0.45)';
    ctx.lineWidth = 0.7;
    ctx.stroke();
  }

  // Deep tranquil reflection pond water gradient
  const wg = ctx.createRadialGradient(cx - rx * 0.2, cy - ry * 0.2, 2, cx, cy, Math.max(rx, ry));
  wg.addColorStop(0, '#5ea9c4');
  wg.addColorStop(0.55, '#3b829e');
  wg.addColorStop(1, '#1e4e68');
  ctx.fillStyle = wg;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  // Subtle concentric water ripples
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.36)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.ellipse(cx - rx * 0.14, cy - ry * 0.1, rx * 0.45, ry * 0.42, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(cx + rx * 0.2, cy + ry * 0.15, rx * 0.26, ry * 0.24, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Tiered upper stone waterfall basin & delicate foam ripple (Lv.5)
  if (tiered) {
    const ux = cx - rx * 0.48;
    const uy = cy - ry * 0.56;
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.ellipse(ux, uy, 16, 11, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3884a3';
    ctx.beginPath();
    ctx.ellipse(ux, uy, 11, 7, -0.2, 0, Math.PI * 2);
    ctx.fill();
    // White cascade splash stream
    ctx.strokeStyle = 'rgba(240, 249, 255, 0.85)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(ux + 5, uy + 4);
    ctx.lineTo(ux + 12, uy + 14);
    ctx.stroke();
    ctx.fillStyle = 'rgba(240, 249, 255, 0.55)';
    ctx.beginPath();
    ctx.arc(ux + 13, uy + 15, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tiny floating lily pad accents
  ctx.fillStyle = '#3d7430';
  ctx.beginPath();
  ctx.arc(cx + rx * 0.38, cy - ry * 0.22, 3.6, 0.2, Math.PI * 1.85);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx - rx * 0.34, cy + ry * 0.3, 3.1, 0.6, Math.PI * 2.2);
  ctx.fill();
  ctx.restore();
}

function drawOctagonalGazebo(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  ctx.save();
  // Soft offset roof shadow on grass
  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const px = cx + 6 + Math.cos(a) * r;
    const py = cy + 7 + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  // 8 pitched cedar-shingle triangular roof facets
  for (let i = 0; i < 8; i++) {
    const a0 = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const a1 = ((i + 1) / 8) * Math.PI * 2 + Math.PI / 8;
    const mid = (a0 + a1) / 2;
    const sunDot = Math.cos(mid + Math.PI * 0.75);

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a0) * r, cy + Math.sin(a0) * r);
    ctx.lineTo(cx + Math.cos(a1) * r, cy + Math.sin(a1) * r);
    ctx.closePath();

    ctx.fillStyle =
      sunDot > 0.35 ? '#c68952' : sunDot > -0.15 ? '#a86b38' : sunDot > -0.55 ? '#8a5226' : '#6c3e1b';
    ctx.fill();
    ctx.strokeStyle = 'rgba(69, 26, 3, 0.45)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Turned brass/cedar center cupola finial
  ctx.fillStyle = '#5c3314';
  ctx.beginPath();
  ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#eab308';
  ctx.beginPath();
  ctx.arc(cx, cy, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGreenParkDay(ctx: CanvasRenderingContext2D, w: number, h: number, level: number): void {
  const lvl = clampLevel(level, 1, 5);

  // Precast concrete garden curb framing manicured lawn
  const px = 8;
  const py = 8;
  const pw = w - 16;
  const ph = h - 16;
  drawMultiLayerShadow(ctx, px, py, pw, ph, 10, 4, 5, 0.65);

  const curbGrad = ctx.createLinearGradient(px, py, px + pw, py + ph);
  curbGrad.addColorStop(0, '#eef2f6');
  curbGrad.addColorStop(1, '#c2ccd8');
  ctx.fillStyle = curbGrad;
  rrect(ctx, px, py, pw, ph, 10);
  ctx.fill();
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Manicured sunlit grass lawn interior
  const lx = px + 6;
  const ly = py + 6;
  const lw = pw - 12;
  const lh = ph - 12;
  ctx.save();
  rrect(ctx, lx, ly, lw, lh, 7);
  const grassGrad = ctx.createLinearGradient(lx, ly, lx + lw, ly + lh);
  grassGrad.addColorStop(0, '#78b367');
  grassGrad.addColorStop(0.55, '#649e56');
  grassGrad.addColorStop(1, '#508946');
  ctx.fillStyle = grassGrad;
  ctx.fill();
  ctx.clip();

  // Subtle mowed lawn stripes
  ctx.fillStyle = 'rgba(255, 255, 255, 0.055)';
  for (let sy = ly; sy < ly + lh; sy += 16) {
    ctx.fillRect(lx, sy, lw, 8);
  }

  // Curved light-gravel walking path (Lv.2+)
  if (lvl >= 2) {
    ctx.strokeStyle = '#d9d3c7';
    ctx.lineWidth = lvl >= 4 ? 18 : 16;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(lx + 24, ly + lh + 4);
    ctx.bezierCurveTo(lx + 46, ly + lh * 0.55, lx + lw * 0.68, ly + lh * 0.72, lx + lw - 24, ly - 4);
    ctx.stroke();

    // Soft stone path edging
    ctx.strokeStyle = 'rgba(120, 113, 108, 0.34)';
    ctx.lineWidth = 1;
    ctx.stroke();

    if (lvl >= 4) {
      // Secondary garden spur toward gazebo
      ctx.strokeStyle = '#d9d3c7';
      ctx.lineWidth = 13;
      ctx.beginPath();
      ctx.moveTo(lx + lw * 0.52, ly + lh * 0.56);
      ctx.lineTo(lx + lw * 0.76, ly + lh * 0.68);
      ctx.stroke();
    }
  }
  ctx.restore();

  if (lvl === 1) {
    // Stepping stones + 1 warm cedar park bench + corner shrubs
    ctx.fillStyle = '#cbd5e1';
    for (const [sx, sy] of [
      [108, 140],
      [120, 128],
      [120, 114],
    ] as const) {
      ctx.beginPath();
      ctx.ellipse(sx, sy, 7, 5, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    drawCedarBench(ctx, w / 2 - 26, 86, 52, 13, false);
    drawShrub(ctx, 42, 42, 13, 4011, false);
    drawShrub(ctx, 198, 44, 12, 4012, true);
    drawShrub(ctx, 46, 138, 10, 4013, false);
    return;
  }

  if (lvl === 2) {
    drawCedarBench(ctx, 52, 62, 44, 11, false);
    drawCedarBench(ctx, 146, 120, 44, 11, false);
    drawParkTree(ctx, 42, 40, 19, 4021, false);
    drawParkTree(ctx, 196, 136, 20, 4022, true);
    drawParkTree(ctx, 182, 44, 16, 4023, false);
    drawShrub(ctx, 114, 42, 10, 4024, true);
    drawShrub(ctx, 46, 136, 11, 4025, false);
    return;
  }

  if (lvl === 3) {
    // Stone-rimmed reflection pond on left-center + benches + shade trees
    drawReflectionPond(ctx, 84, 72, 38, 28, false);
    drawCedarBench(ctx, 146, 118, 44, 11, false);
    drawCedarBench(ctx, 146, 42, 42, 11, false);
    drawParkTree(ctx, 38, 36, 18, 4031, false);
    drawParkTree(ctx, 200, 140, 19, 4032, true);
    drawParkTree(ctx, 200, 42, 16, 4033, false);
    drawShrub(ctx, 38, 134, 12, 4034, true);
    drawShrub(ctx, 124, 144, 10, 4035, true);
    return;
  }

  if (lvl === 4) {
    // Stone reflection pond + octagonal wooden gazebo (kamelya) + pathway bollards + flowering shrubs
    drawReflectionPond(ctx, 74, 68, 36, 27, false);
    drawOctagonalGazebo(ctx, 174, 112, 28);
    drawCedarBench(ctx, 46, 122, 42, 11, false);
    drawCedarBench(ctx, 138, 34, 40, 11, false);

    drawParkTree(ctx, 36, 32, 17, 4041, false);
    drawParkTree(ctx, 202, 40, 17, 4042, true);
    drawShrub(ctx, 124, 148, 10.5, 4043, true);
    drawShrub(ctx, 34, 146, 11, 4044, true);

    // Warm garden pathway bollard lamps
    for (const [bx, by] of [
      [56, 148],
      [112, 104],
      [150, 62],
      [194, 74],
    ] as const) {
      drawBollard(ctx, bx, by, '#475569', '#fef08a', 3);
    }
    return;
  }

  // Lv.5 Lush Flagship Highway Rest Park: Tiered waterfall pond + wooden bridge + gazebo + 4 benches + lush canopy!
  drawReflectionPond(ctx, 78, 76, 46, 36, true);

  // Arched warm cedar wooden footbridge spanning across the pond
  ctx.save();
  ctx.translate(82, 82);
  ctx.rotate(-0.42);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  rrect(ctx, -25, -7, 50, 18, 3);
  ctx.fill();
  const brGrad = ctx.createLinearGradient(-25, 0, 25, 0);
  brGrad.addColorStop(0, '#9a6234');
  brGrad.addColorStop(0.5, '#d4a373');
  brGrad.addColorStop(1, '#9a6234');
  ctx.fillStyle = brGrad;
  rrect(ctx, -26, -8, 52, 16, 2.5);
  ctx.fill();
  ctx.strokeStyle = '#5c3314';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-26, -8);
  ctx.lineTo(26, -8);
  ctx.moveTo(-26, 8);
  ctx.lineTo(26, 8);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(69, 26, 3, 0.36)';
  ctx.lineWidth = 0.85;
  for (let bx = -20; bx <= 20; bx += 5) {
    ctx.beginPath();
    ctx.moveTo(bx, -7);
    ctx.lineTo(bx, 7);
    ctx.stroke();
  }
  ctx.restore();

  // Octagonal cedar gazebo (kamelya) on SE lawn
  drawOctagonalGazebo(ctx, 178, 114, 29);

  // 4 warm cedar park benches
  drawCedarBench(ctx, 40, 134, 38, 10, false);
  drawCedarBench(ctx, 104, 144, 38, 10, false);
  drawCedarBench(ctx, 138, 30, 38, 10, false);
  drawCedarBench(ctx, 208, 62, 10, 34, true);

  // Lush multi-tone shade trees & flowering shrubs
  drawParkTree(ctx, 32, 32, 18, 4051, false);
  drawParkTree(ctx, 204, 34, 18, 4052, true);
  drawParkTree(ctx, 28, 148, 15, 4053, true);
  drawShrub(ctx, 128, 126, 10, 4054, true);
  drawShrub(ctx, 142, 68, 9.5, 4055, true);
  drawShrub(ctx, 212, 148, 11, 4056, true);

  // Garden pathway lanterns
  for (const [bx, by] of [
    [52, 154],
    [118, 106],
    [152, 58],
    [198, 78],
    [146, 142],
  ] as const) {
    drawBollard(ctx, bx, by, '#334155', '#fde68a', 3.1);
  }
}

function drawGreenParkNight(ctx: CanvasRenderingContext2D, _w: number, _h: number, level: number): void {
  const lvl = clampLevel(level, 1, 5);
  if (lvl <= 2) {
    drawRadialLightPool(ctx, 120, 92, 34, 28, 'rgba(254, 240, 180, 0.36)', 'rgba(245, 158, 11, 0.1)');
    return;
  }

  if (lvl === 3) {
    // Gentle warm light near pond & benches
    drawRadialLightPool(ctx, 84, 72, 46, 36, 'rgba(254, 243, 199, 0.34)', 'rgba(56, 189, 248, 0.08)');
    drawRadialLightPool(ctx, 168, 122, 30, 24, 'rgba(254, 240, 180, 0.44)', 'rgba(245, 158, 11, 0.12)');
    return;
  }

  // Lv.4-5: Warm golden evening garden bollard lanterns + warm gazebo interior glow!
  const lanterns: [number, number][] =
    lvl === 4
      ? [
          [56, 148],
          [112, 104],
          [150, 62],
          [194, 74],
        ]
      : [
          [52, 154],
          [118, 106],
          [152, 58],
          [198, 78],
          [146, 142],
        ];

  for (const [lx, ly] of lanterns) {
    drawRadialLightPool(ctx, lx, ly, 22, 22, 'rgba(254, 240, 180, 0.68)', 'rgba(245, 158, 11, 0.18)');
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.arc(lx, ly, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Warm lantern glow spilling softly from beneath gazebo eaves
  const gx = lvl === 5 ? 178 : 174;
  const gy = lvl === 5 ? 114 : 112;
  drawRadialLightPool(ctx, gx, gy, 44, 44, 'rgba(253, 224, 130, 0.56)', 'rgba(245, 158, 11, 0.2)');

  if (lvl === 5) {
    // Soft underwater reflection shimmer near wooden bridge
    drawRadialLightPool(ctx, 82, 82, 40, 30, 'rgba(254, 240, 180, 0.4)', 'rgba(245, 158, 11, 0.1)');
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
