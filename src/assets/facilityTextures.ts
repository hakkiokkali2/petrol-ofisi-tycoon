import Phaser from 'phaser';
import type { FacilityId } from '../core/types';

export const FACILITY_TEX_W = 340;
export const FACILITY_TEX_H = 296;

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
  dx = 9,
  dy = 11,
  strength = 1
): void {
  ctx.save();
  // Broad directional daylight shadow (sun from top-left)
  ctx.fillStyle = `rgba(15, 23, 42, ${(0.13 * strength).toFixed(3)})`;
  rrect(ctx, x + dx, y + dy, w, h, r + 2);
  ctx.fill();
  // Tighter ambient occlusion contact shadow
  ctx.fillStyle = `rgba(15, 23, 42, ${(0.19 * strength).toFixed(3)})`;
  rrect(ctx, x + Math.max(2, dx * 0.35), y + Math.max(3, dy * 0.38), w, h, r);
  ctx.fill();
  ctx.restore();
}

function drawGravelTexture(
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
    const size = 1.2 + rand() * 2.1;
    ctx.fillStyle = colors[Math.floor(rand() * colors.length)];
    ctx.fillRect(gx, gy, size, size * (0.75 + rand() * 0.5));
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
  // Cast foliage shadow toward SE
  ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
  ctx.beginPath();
  ctx.ellipse(cx + r * 0.24, cy + r * 0.28, r * 1.02, r * 0.92, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // Deep forest base crown
  ctx.fillStyle = '#2d5a27';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  // Mid-tone botanical leaf lobes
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

  // Sunlit top-left foliage highlight clusters
  for (let i = 0; i < 4; i++) {
    const lx = cx - r * (0.12 + rand() * 0.36);
    const ly = cy - r * (0.12 + rand() * 0.36);
    const lr = r * (0.22 + rand() * 0.16);
    ctx.fillStyle = i < 2 ? '#78b856' : '#63a346';
    ctx.beginPath();
    ctx.arc(lx, ly, lr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp tiny sunlit leaf dots
  ctx.fillStyle = 'rgba(217, 249, 157, 0.65)';
  for (let i = 0; i < 5; i++) {
    const lx = cx - r * 0.45 + rand() * r * 0.7;
    const ly = cy - r * 0.45 + rand() * r * 0.65;
    ctx.beginPath();
    ctx.arc(lx, ly, 1.3 + rand() * 0.9, 0, Math.PI * 2);
    ctx.fill();
  }

  if (blossoms) {
    const bloomColors = ['#fef3c7', '#fed7aa', '#fca5a5'];
    for (let i = 0; i < 4; i++) {
      const a = rand() * Math.PI * 2;
      const d = rand() * r * 0.55;
      ctx.fillStyle = bloomColors[i % bloomColors.length];
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawBollard(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  bodyColor: string,
  bandColor: string,
  radius = 5.2
): void {
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  ctx.beginPath();
  ctx.ellipse(cx + 2.4, cy + 2.8, radius * 1.05, radius * 0.85, 0.25, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 1.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = bandColor;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.6, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.beginPath();
  ctx.arc(cx - radius * 0.3, cy - radius * 0.3, radius * 0.28, 0, Math.PI * 2);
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
  // Subtle roof curb cast shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
  rrect(ctx, x + 3, y + 4, w, h, 4);
  ctx.fill();

  // Outer brushed aluminum frame
  const frameGrad = ctx.createLinearGradient(x, y, x + w, y + h);
  frameGrad.addColorStop(0, '#f1f5f9');
  frameGrad.addColorStop(0.5, '#cbd5e1');
  frameGrad.addColorStop(1, '#64748b');
  ctx.fillStyle = frameGrad;
  rrect(ctx, x, y, w, h, 4);
  ctx.fill();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Recessed interior glimpse under skylight
  const ix = x + 4;
  const iy = y + 4;
  const iw = w - 8;
  const ih = h - 8;
  const glassGrad = ctx.createLinearGradient(ix, iy, ix + iw, iy + ih);
  glassGrad.addColorStop(0, '#a8d5ec');
  glassGrad.addColorStop(0.45, '#7cb9d8');
  glassGrad.addColorStop(1, '#4f86a8');
  ctx.fillStyle = glassGrad;
  rrect(ctx, ix, iy, iw, ih, 2);
  ctx.fill();

  // Subtle warm interior shelving hint beneath glass
  ctx.save();
  rrect(ctx, ix, iy, iw, ih, 2);
  ctx.clip();
  ctx.fillStyle = 'rgba(254, 243, 199, 0.22)';
  ctx.fillRect(ix + 3, iy + 5, iw - 6, ih - 10);
  ctx.fillStyle = 'rgba(30, 41, 59, 0.16)';
  for (let sy = iy + 9; sy < iy + ih - 5; sy += 11) {
    ctx.fillRect(ix + 5, sy, iw - 10, 4);
  }
  // Recessed inner top-left lip shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
  ctx.fillRect(ix, iy, iw, 3.5);
  ctx.fillRect(ix, iy, 3.5, ih);
  drawGlassReflection(ctx, ix, iy, iw, ih, 0.32);
  ctx.restore();

  // Brushed aluminum mullions
  if (panes > 1) {
    const step = iw / panes;
    for (let i = 1; i < panes; i++) {
      const mx = ix + step * i;
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(mx - 1.5, iy, 3, ih);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
      ctx.fillRect(mx + 1.5, iy, 1, ih);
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
  // Cast roof shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  rrect(ctx, x + 5, y + 6, w, h, 4);
  ctx.fill();

  // Galvanized insulated duct pipe leading to roof curb boot on right
  const ductY = y + h * 0.5;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
  ctx.fillRect(x + w - 2, ductY - 3, 34, 12);
  const ductGrad = ctx.createLinearGradient(0, ductY - 6, 0, ductY + 6);
  ductGrad.addColorStop(0, '#e2e8f0');
  ductGrad.addColorStop(0.5, '#cbd5e1');
  ductGrad.addColorStop(1, '#64748b');
  ctx.fillStyle = ductGrad;
  rrect(ctx, x + w - 2, ductY - 6, 32, 12, 2);
  ctx.fill();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Copper refrigerant return line parallel to duct
  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(x + w, ductY + 9);
  ctx.lineTo(x + w + 24, ductY + 9);
  ctx.lineTo(x + w + 24, ductY + 3);
  ctx.stroke();

  // Sealed roof curb boot
  ctx.fillStyle = '#475569';
  rrect(ctx, x + w + 22, ductY - 10, 18, 20, 3);
  ctx.fill();
  ctx.fillStyle = '#94a3b8';
  rrect(ctx, x + w + 25, ductY - 7, 12, 14, 2);
  ctx.fill();

  // Main sheet-metal HVAC cabinet
  const bodyGrad = ctx.createLinearGradient(x, y, x + w, y + h);
  bodyGrad.addColorStop(0, '#e5ebf2');
  bodyGrad.addColorStop(0.55, '#c5cfd9');
  bodyGrad.addColorStop(1, '#8d9baa');
  ctx.fillStyle = bodyGrad;
  rrect(ctx, x, y, w, h, 4);
  ctx.fill();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Top-left specular bezel highlight
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x + 3, y + h - 3);
  ctx.lineTo(x + 3, y + 2);
  ctx.lineTo(x + w - 3, y + 2);
  ctx.stroke();

  // Recessed circular fan well on left half
  const fx = x + h * 0.52;
  const fy = y + h * 0.5;
  const fr = h * 0.35;
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(fx, fy, fr, 0, Math.PI * 2);
  ctx.fill();

  // 4 angled fan blade silhouettes
  ctx.fillStyle = '#475569';
  for (let i = 0; i < 4; i++) {
    const a = i * (Math.PI / 2) + 0.38;
    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.ellipse(fr * 0.44, 0, fr * 0.42, fr * 0.2, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Concentric chrome wire guard rings & crossbars
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.55)';
  ctx.lineWidth = 0.9;
  for (const frac of [0.42, 0.72, 0.98]) {
    ctx.beginPath();
    ctx.arc(fx, fy, fr * frac, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(fx - fr, fy);
  ctx.lineTo(fx + fr, fy);
  ctx.moveTo(fx, fy - fr);
  ctx.lineTo(fx, fy + fr);
  ctx.stroke();

  // Center motor hub
  ctx.fillStyle = '#94a3b8';
  ctx.beginPath();
  ctx.arc(fx, fy, 3.6, 0, Math.PI * 2);
  ctx.fill();

  // Right-side louvered service panel
  const lx = x + h + 4;
  const lw = w - h - 10;
  ctx.fillStyle = '#b4c0ce';
  rrect(ctx, lx, y + 6, lw, h - 12, 2);
  ctx.fill();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.2;
  for (let sy = y + 11; sy < y + h - 8; sy += 5) {
    ctx.beginPath();
    ctx.moveTo(lx + 3, sy);
    ctx.lineTo(lx + lw - 3, sy);
    ctx.stroke();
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
  // Cast overhang shadow below fascia
  ctx.fillStyle = 'rgba(15, 23, 42, 0.3)';
  rrect(ctx, x + 2, y + 6, w, h, r);
  ctx.fill();

  // Main cantilevered architectural fascia box
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, topCol);
  grad.addColorStop(1, botCol);
  ctx.fillStyle = grad;
  rrect(ctx, x, y, w, h, r);
  ctx.fill();

  // Top sunlit specular bevel
  ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.fillRect(x + r, y + 1, w - r * 2, 2.2);

  // Clean bottom architectural trim band
  ctx.fillStyle = trimCol;
  ctx.fillRect(x + 2, y + h - 4.5, w - 4, 3.5);

  // Subtle architectural outline
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.32)';
  ctx.lineWidth = 1.4;
  rrect(ctx, x, y, w, h, r);
  ctx.stroke();

  // Crisp legible architectural typography
  ctx.font = `800 ${fontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const tx = x + w / 2;
  const ty = y + (h - 3) / 2 + 0.5;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
  ctx.fillText(label, tx, ty + 1.5);
  ctx.fillStyle = textColor;
  ctx.fillText(label, tx, ty);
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

function drawPatioUmbrella(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  primaryCol: string,
  secondaryCol: string,
  chairCount: number,
  rotOffset: number
): void {
  ctx.save();
  // Tiny curved café bistro chairs tucked neatly around table perimeter
  for (let i = 0; i < chairCount; i++) {
    const angle = rotOffset + (i / chairCount) * Math.PI * 2 + 0.45;
    const chX = cx + Math.cos(angle) * (r * 0.88);
    const chY = cy + Math.sin(angle) * (r * 0.88);
    ctx.save();
    ctx.translate(chX, chY);
    ctx.rotate(angle);
    // Chair shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
    ctx.beginPath();
    ctx.ellipse(2, 2.5, 8.5, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    // Woven rattan seat
    ctx.fillStyle = '#e7c9a0';
    ctx.strokeStyle = '#5c2c16';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 7.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Curved dark bentwood chair backrest arc
    ctx.strokeStyle = '#3f1d0b';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 0, 8, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();
    ctx.restore();
  }

  // Soft offset umbrella drop shadow on wooden deck
  ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
  ctx.beginPath();
  ctx.arc(cx + 6.5, cy + 7.5, r * 1.01, 0, Math.PI * 2);
  ctx.fill();

  // 8 alternating fabric canopy wedges (octagonal scalloped silhouette)
  const wedges = 8;
  const step = (Math.PI * 2) / wedges;
  for (let i = 0; i < wedges; i++) {
    const a0 = rotOffset + i * step;
    const a1 = a0 + step;
    const mid = (a0 + a1) * 0.5;
    const isPrimary = i % 2 === 0;

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a0) * r, cy + Math.sin(a0) * r);
    // Slight curved outer valance edge
    ctx.quadraticCurveTo(
      cx + Math.cos(mid) * (r * 1.04),
      cy + Math.sin(mid) * (r * 1.04),
      cx + Math.cos(a1) * r,
      cy + Math.sin(a1) * r
    );
    ctx.closePath();

    ctx.fillStyle = isPrimary ? primaryCol : secondaryCol;
    ctx.fill();

    // Directional sun shading on SE wedges vs bright NW wedges
    const sunDot = Math.cos(mid + Math.PI * 0.75);
    if (sunDot > 0.15) {
      ctx.fillStyle = `rgba(255, 252, 240, ${(sunDot * 0.16).toFixed(3)})`;
      ctx.fill();
    } else if (sunDot < -0.1) {
      ctx.fillStyle = `rgba(15, 23, 42, ${(Math.abs(sunDot) * 0.18).toFixed(3)})`;
      ctx.fill();
    }

    // Crisp radial umbrella rib seam
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a0) * r, cy + Math.sin(a0) * r);
    ctx.stroke();
  }

  // Outer canopy edge stitching ring
  ctx.strokeStyle = 'rgba(67, 25, 7, 0.32)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let i = 0; i <= wedges; i++) {
    const a = rotOffset + i * step;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else {
      const prevA = rotOffset + (i - 1) * step;
      const mid = (prevA + a) * 0.5;
      ctx.quadraticCurveTo(
        cx + Math.cos(mid) * (r * 1.04),
        cy + Math.sin(mid) * (r * 1.04),
        px,
        py
      );
    }
  }
  ctx.stroke();

  // Center vent ring & turned brass finial
  ctx.fillStyle = 'rgba(15, 23, 42, 0.26)';
  ctx.beginPath();
  ctx.arc(cx + 0.8, cy + 1, 6.2, 0, Math.PI * 2);
  ctx.fill();

  const finialGrad = ctx.createRadialGradient(cx - 1.5, cy - 1.5, 0.5, cx, cy, 5);
  finialGrad.addColorStop(0, '#fef08a');
  finialGrad.addColorStop(0.55, '#ca8a04');
  finialGrad.addColorStop(1, '#713f12');
  ctx.fillStyle = finialGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 4.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawLockedParcel(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const px = 12;
  const py = 14;
  const pw = w - 28;
  const ph = h - 30;

  // Grounded concrete curb shadow
  drawMultiLayerShadow(ctx, px, py, pw, ph, 12, 4, 5, 0.72);

  // Clean beveled concrete perimeter curb
  const curbGrad = ctx.createLinearGradient(px, py, px + pw, py + ph);
  curbGrad.addColorStop(0, '#eef2f6');
  curbGrad.addColorStop(0.5, '#d5dde6');
  curbGrad.addColorStop(1, '#b6c2d0');
  ctx.fillStyle = curbGrad;
  rrect(ctx, px, py, pw, ph, 12);
  ctx.fill();
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Precast curb expansion joints along outer concrete edging
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.36)';
  ctx.lineWidth = 1.1;
  for (let x = px + 36; x < px + pw - 24; x += 38) {
    ctx.beginPath();
    ctx.moveTo(x, py + 1);
    ctx.lineTo(x, py + 9);
    ctx.moveTo(x, py + ph - 9);
    ctx.lineTo(x, py + ph - 1);
    ctx.stroke();
  }
  for (let y = py + 36; y < py + ph - 24; y += 38) {
    ctx.beginPath();
    ctx.moveTo(px + 1, y);
    ctx.lineTo(px + 9, y);
    ctx.moveTo(px + pw - 9, y);
    ctx.lineTo(px + pw - 1, y);
    ctx.stroke();
  }

  // Manicured sunlit lawn area inside curb
  const lx = px + 9;
  const ly = py + 9;
  const lw = pw - 18;
  const lh = ph - 46;
  ctx.save();
  rrect(ctx, lx, ly, lw, lh, 8);
  const grassGrad = ctx.createLinearGradient(lx, ly, lx + lw, ly + lh);
  grassGrad.addColorStop(0, '#78b16c');
  grassGrad.addColorStop(0.55, '#68a25d');
  grassGrad.addColorStop(1, '#588f4f');
  ctx.fillStyle = grassGrad;
  ctx.fill();
  ctx.clip();

  // Subtle mowed lawn stripes
  ctx.fillStyle = 'rgba(255, 255, 255, 0.055)';
  for (let sx = lx - lh; sx < lx + lw; sx += 34) {
    ctx.beginPath();
    ctx.moveTo(sx, ly);
    ctx.lineTo(sx + 17, ly);
    ctx.lineTo(sx + 17 + lh * 0.45, ly + lh);
    ctx.lineTo(sx + lh * 0.45, ly + lh);
    ctx.closePath();
    ctx.fill();
  }

  // Organic fine grass tufts across manicured turf
  const rand = createRng(1042);
  for (let i = 0; i < 85; i++) {
    const tx = lx + 6 + rand() * (lw - 12);
    const ty = ly + 6 + rand() * (lh - 12);
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(42, 82, 38, 0.34)' : 'rgba(187, 247, 168, 0.28)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(tx, ty + 2);
    ctx.lineTo(tx - 1.5, ty - 2);
    ctx.moveTo(tx, ty + 2);
    ctx.lineTo(tx + 1.5, ty - 1.8);
    ctx.stroke();
  }
  ctx.restore();

  // Inner compacted sunlit gravel expansion pad
  const gx = lx + 26;
  const gy = ly + 22;
  const gw = lw - 52;
  const gh = lh - 40;
  // Recessed stone edging around gravel pad
  ctx.fillStyle = '#c4cdd6';
  rrect(ctx, gx - 4, gy - 4, gw + 8, gh + 8, 7);
  ctx.fill();
  ctx.strokeStyle = '#9aa7b6';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  const gravelGrad = ctx.createLinearGradient(gx, gy, gx + gw, gy + gh);
  gravelGrad.addColorStop(0, '#e6dfd3');
  gravelGrad.addColorStop(0.5, '#dad2c4');
  gravelGrad.addColorStop(1, '#ccc3b3');
  ctx.fillStyle = gravelGrad;
  rrect(ctx, gx, gy, gw, gh, 4);
  ctx.fill();

  // Fine compacted limestone/sandstone gravel texture
  drawGravelTexture(ctx, gx + 2, gy + 2, gw - 4, gh - 4, 2077, 420, [
    'rgba(255, 252, 245, 0.55)',
    'rgba(180, 170, 152, 0.45)',
    'rgba(148, 138, 122, 0.38)',
    'rgba(218, 210, 194, 0.52)',
  ]);

  // Subtle top-left inner gravel rim shadow
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.24)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(gx + 2, gy + gh - 2);
  ctx.lineTo(gx + 2, gy + 2);
  ctx.lineTo(gx + gw - 2, gy + 2);
  ctx.stroke();

  // Crisp subtle architectural survey alignment hairlines & center datum
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.28)';
  ctx.lineWidth = 1;
  ctx.strokeRect(gx + 10, gy + 10, gw - 20, gh - 20);

  const midX = gx + gw / 2;
  const midY = gy + gh / 2;
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.36)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(midX - 10, midY);
  ctx.lineTo(midX + 10, midY);
  ctx.moveTo(midX, midY - 10);
  ctx.lineTo(midX, midY + 10);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(midX, midY, 5, 0, Math.PI * 2);
  ctx.stroke();

  // Four tidy carved architectural surveyor corner stones with brass benchmarks
  const corners: [number, number][] = [
    [gx, gy],
    [gx + gw, gy],
    [gx, gy + gh],
    [gx + gw, gy + gh],
  ];
  for (const [cx, cy] of corners) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
    rrect(ctx, cx - 5, cy - 4, 13, 13, 2);
    ctx.fill();
    ctx.fillStyle = '#f1f5f9';
    rrect(ctx, cx - 6, cy - 6, 12, 12, 2);
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.arc(cx, cy, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(cx - 0.6, cy - 0.6, 1, 0, Math.PI * 2);
    ctx.fill();
  }

  // Front tiled concrete footpath along the south side
  const fx = lx;
  const fy = ly + lh + 4;
  const fw = lw;
  const fh = 33;
  const footGrad = ctx.createLinearGradient(fx, fy, fx, fy + fh);
  footGrad.addColorStop(0, '#eef2f6');
  footGrad.addColorStop(1, '#d8e0e9');
  ctx.fillStyle = footGrad;
  rrect(ctx, fx, fy, fw, fh, 5);
  ctx.fill();
  ctx.strokeStyle = '#aeb9c7';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Paver stone grid on front footpath
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(fx + 2, fy + fh * 0.5);
  ctx.lineTo(fx + fw - 2, fy + fh * 0.5);
  for (let tx = fx + 36; tx < fx + fw - 12; tx += 36) {
    ctx.moveTo(tx, fy + 1);
    ctx.lineTo(tx, fy + fh - 1);
  }
  ctx.stroke();

  // Stepping stones linking the south footpath cleanly onto the landscaped gravel parcel
  for (const [sx, sy] of [
    [154, 228],
    [172, 228],
  ] as const) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
    rrect(ctx, sx + 1.5, sy + 2, 14, 11, 3);
    ctx.fill();
    ctx.fillStyle = '#e8edf2';
    rrect(ctx, sx, sy, 14, 11, 3);
    ctx.fill();
    ctx.strokeStyle = '#9aa7b6';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Two tiny ornamental manicured hedge shrubs in the top corners
  drawShrub(ctx, lx + 17, ly + 17, 13.5, 3101);
  drawShrub(ctx, lx + lw - 17, ly + 17, 13.5, 3102);

  // Subtle decorative pebble accent tufts at bottom-left & bottom-right lawn corners
  drawShrub(ctx, lx + 15, ly + lh - 14, 8.5, 3103);
  drawShrub(ctx, lx + lw - 15, ly + lh - 14, 8.5, 3104);
}

function clampFacilityLevel(level: number): number {
  if (!Number.isFinite(level)) return 1;
  return Math.max(1, Math.min(8, Math.round(level)));
}

function drawStripedAwning(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  colA: string,
  colB: string,
  stripeW = 11
): void {
  ctx.save();
  // Cast drop shadow beneath projecting awning
  ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
  rrect(ctx, x + 2, y + 5, w, h + 2, 4);
  ctx.fill();

  // Clip main sloped fabric canopy
  ctx.save();
  rrect(ctx, x, y, w, h, 3);
  ctx.clip();

  for (let sx = x, idx = 0; sx < x + w; sx += stripeW, idx++) {
    ctx.fillStyle = idx % 2 === 0 ? colA : colB;
    ctx.fillRect(sx, y, Math.min(stripeW + 0.5, x + w - sx), h);
  }

  // Sunlit top fold highlight & lower slope shading
  const slopeGrad = ctx.createLinearGradient(0, y, 0, y + h);
  slopeGrad.addColorStop(0, 'rgba(255, 255, 255, 0.24)');
  slopeGrad.addColorStop(0.68, 'rgba(255, 255, 255, 0)');
  slopeGrad.addColorStop(0.76, 'rgba(15, 23, 42, 0.2)');
  slopeGrad.addColorStop(1, 'rgba(15, 23, 42, 0.32)');
  ctx.fillStyle = slopeGrad;
  ctx.fillRect(x, y, w, h);
  ctx.restore();

  // Crisp scalloped front valance along bottom edge
  const scallopR = stripeW * 0.5;
  for (let sx = x + scallopR, idx = 0; sx < x + w - 1; sx += stripeW, idx++) {
    ctx.fillStyle = idx % 2 === 0 ? colA : colB;
    ctx.beginPath();
    ctx.arc(sx, y + h - 0.5, scallopR, 0, Math.PI);
    ctx.fill();
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.25)';
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }

  // Subtle aluminum top mounting bar
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(x, y, w, 2.2);
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.28)';
  ctx.lineWidth = 1;
  rrect(ctx, x, y, w, h, 3);
  ctx.stroke();
  ctx.restore();
}

function drawChillerCabinet(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  accentCol = '#0284c7'
): void {
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
  rrect(ctx, x + 3, y + 4, w, h, 4);
  ctx.fill();
  const bodyGrad = ctx.createLinearGradient(x, y, x, y + h);
  bodyGrad.addColorStop(0, '#ffffff');
  bodyGrad.addColorStop(1, '#dce5ef');
  ctx.fillStyle = bodyGrad;
  rrect(ctx, x, y, w, h, 4);
  ctx.fill();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.3;
  ctx.stroke();
  // Cool accent fascia stripe
  ctx.fillStyle = accentCol;
  ctx.fillRect(x + 2, y + h - 7, w - 4, 5);
  // Dual insulated lid seam & chrome handles
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.5, y + 2);
  ctx.lineTo(x + w * 0.5, y + h - 7);
  ctx.stroke();
  ctx.fillStyle = '#475569';
  ctx.fillRect(x + w * 0.2 - 3, y + h - 11, 7, 2.4);
  ctx.fillRect(x + w * 0.72 - 3, y + h - 11, 7, 2.4);
  ctx.restore();
}

function drawPromoBoard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  rrect(ctx, x + 3, y + 4, w, h, 4);
  ctx.fill();
  // Anodized dark steel standing frame
  ctx.fillStyle = '#1e293b';
  rrect(ctx, x, y, w, h, 4);
  ctx.fill();
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.3;
  ctx.stroke();
  // Crimson header bar + crisp backlit menu graphic panel
  ctx.fillStyle = '#dc2626';
  rrect(ctx, x + 3, y + 3, w - 6, 6, 1.5);
  ctx.fill();
  ctx.fillStyle = '#f8fafc';
  rrect(ctx, x + 3, y + 10.5, w - 6, h - 14, 1.5);
  ctx.fill();
  // Tiny menu text rows & accent bullet dots
  ctx.fillStyle = '#334155';
  ctx.fillRect(x + 6, y + 13, w - 16, 2);
  ctx.fillRect(x + 6, y + 17, w - 12, 2);
  ctx.fillStyle = '#d97706';
  ctx.fillRect(x + 6, y + 21, w - 18, 2);
  drawGlassReflection(ctx, x + 3, y + 3, w - 6, h - 6, 0.25);
  ctx.restore();
}

function drawSolarArray(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  cols: number,
  rows: number,
  gap = 4
): void {
  ctx.save();
  const modW = (w - gap * (cols - 1)) / cols;
  const modH = (h - gap * (rows - 1)) / rows;
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const mx = x + col * (modW + gap);
      const my = y + row * (modH + gap);
      const pvGrad = ctx.createLinearGradient(mx, my, mx + modW, my + modH);
      pvGrad.addColorStop(0, '#1e3a5f');
      pvGrad.addColorStop(0.5, '#172c4a');
      pvGrad.addColorStop(1, '#112038');
      ctx.fillStyle = pvGrad;
      rrect(ctx, mx, my, modW, modH, 2);
      ctx.fill();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.1;
      ctx.stroke();

      ctx.strokeStyle = 'rgba(203, 213, 225, 0.25)';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      for (let v = 1; v < 3; v++) {
        const vx = mx + (modW / 3) * v;
        ctx.moveTo(vx, my + 1);
        ctx.lineTo(vx, my + modH - 1);
      }
      for (let hz = 1; hz < 4; hz++) {
        const hy = my + (modH / 4) * hz;
        ctx.moveTo(mx + 1, hy);
        ctx.lineTo(mx + modW - 1, hy);
      }
      ctx.stroke();
    }
  }
  drawGlassReflection(ctx, x, y, w, h, 0.14);
  ctx.restore();
}

function drawAirCompressor(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  ctx.save();
  // Concrete utility pad underneath
  ctx.fillStyle = '#cbd5e1';
  rrect(ctx, x, y, w, h, 4);
  ctx.fill();
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Horizontal blue steel pressure tank
  const tx = x + 5;
  const ty = y + 8;
  const tw = w - 10;
  const th = h * 0.48;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
  rrect(ctx, tx + 2.5, ty + 3, tw, th, 8);
  ctx.fill();

  const tankGrad = ctx.createLinearGradient(tx, ty, tx + tw, ty);
  tankGrad.addColorStop(0, '#0369a1');
  tankGrad.addColorStop(0.35, '#0284c7');
  tankGrad.addColorStop(0.65, '#38bdf8');
  tankGrad.addColorStop(1, '#075985');
  ctx.fillStyle = tankGrad;
  rrect(ctx, tx, ty, tw, th, 8);
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // Motor head & pressure gauge dial
  ctx.fillStyle = '#334155';
  rrect(ctx, tx + 4, ty + th * 0.24, tw - 8, 12, 2);
  ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(tx + tw * 0.5, ty + th * 0.76, 3.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Hose cabinet + coiled pneumatic yellow hose below tank
  const hy = ty + th + 6;
  const hh = y + h - hy - 6;
  ctx.fillStyle = '#475569';
  rrect(ctx, tx + 1, hy, tw - 2, hh, 3);
  ctx.fill();
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(tx + tw * 0.5, hy + hh * 0.5, Math.min(tw, hh) * 0.32, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(tx + tw * 0.5, hy + hh * 0.5, Math.min(tw, hh) * 0.16, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawDiagnosticsSign(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.3)';
  rrect(ctx, x + 2, y + 3, w, h, 4);
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  rrect(ctx, x, y, w, h, 4);
  ctx.fill();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Subtle alignment axis cross & wheel readout bars (calm, non-neon)
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 6, y + h * 0.5);
  ctx.lineTo(x + w - 6, y + h * 0.5);
  ctx.moveTo(x + w * 0.5, y + 5);
  ctx.lineTo(x + w * 0.5, y + h - 5);
  ctx.stroke();

  ctx.fillStyle = '#10b981';
  rrect(ctx, x + 7, y + 6, w * 0.34, 4, 1.5);
  ctx.fill();
  rrect(ctx, x + w * 0.56, y + 6, w * 0.34, 4, 1.5);
  ctx.fill();
  ctx.fillStyle = '#f59e0b';
  rrect(ctx, x + 7, y + h - 10, w * 0.28, 4, 1.5);
  ctx.fill();
  ctx.fillStyle = '#10b981';
  rrect(ctx, x + w * 0.56, y + h - 10, w * 0.34, 4, 1.5);
  ctx.fill();
  ctx.restore();
}

function drawPatioHeater(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  ctx.save();
  // Offset ground shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  ctx.beginPath();
  ctx.arc(cx + 4, cy + 5, 11, 0, Math.PI * 2);
  ctx.fill();
  // Brushed bronze-aluminum mushroom reflector hood
  const hoodGrad = ctx.createRadialGradient(cx - 3, cy - 3, 1, cx, cy, 10.5);
  hoodGrad.addColorStop(0, '#f8fafc');
  hoodGrad.addColorStop(0.5, '#cbd5e1');
  hoodGrad.addColorStop(0.85, '#78716c');
  hoodGrad.addColorStop(1, '#44403c');
  ctx.fillStyle = hoodGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 10.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#57534e';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  // Center finial cap & subtle warm emitter ring hint
  ctx.strokeStyle = 'rgba(217, 119, 6, 0.55)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(cx, cy, 5.2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#44403c';
  ctx.beginPath();
  ctx.arc(cx, cy, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPergolaBeams(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  horizontal: boolean,
  spacing = 15
): void {
  ctx.save();
  // Striped diagonal shadow cast by pergola slats onto deck below
  ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
  if (horizontal) {
    for (let sy = y + 4; sy < y + h - 2; sy += spacing) {
      ctx.fillRect(x + 5, sy + 6, w, 5);
    }
  } else {
    for (let sx = x + 4; sx < x + w - 2; sx += spacing) {
      ctx.fillRect(sx + 5, y + 6, 5, h);
    }
  }

  // Outer perimeter cedar ledger beams
  ctx.strokeStyle = '#6b3a17';
  ctx.lineWidth = 4.5;
  ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);
  ctx.strokeStyle = '#b77b45';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);

  // Parallel sunlit cedar rafter slats
  if (horizontal) {
    for (let sy = y + 6; sy < y + h - 4; sy += spacing) {
      ctx.fillStyle = '#9c6230';
      ctx.fillRect(x + 2, sy, w - 4, 4.5);
      ctx.fillStyle = 'rgba(254, 243, 199, 0.25)';
      ctx.fillRect(x + 2, sy, w - 4, 1.3);
    }
  } else {
    for (let sx = x + 6; sx < x + w - 4; sx += spacing) {
      ctx.fillStyle = '#9c6230';
      ctx.fillRect(sx, y + 2, 4.5, h - 4);
      ctx.fillStyle = 'rgba(254, 243, 199, 0.25)';
      ctx.fillRect(sx, y + 2, 1.3, h - 4);
    }
  }

  // Four corner structural timber posts
  for (const [px, py] of [
    [x, y],
    [x + w - 7, y],
    [x, y + h - 7],
    [x + w - 7, y + h - 7],
  ]) {
    ctx.fillStyle = '#431907';
    rrect(ctx, px, py, 7, 7, 1.5);
    ctx.fill();
    ctx.fillStyle = '#b77b45';
    ctx.fillRect(px + 1.5, py + 1.5, 4, 4);
  }
  ctx.restore();
}

function drawMarketDay(ctx: CanvasRenderingContext2D, w: number, h: number, level = 4): void {
  const lvl = clampFacilityLevel(level);

  // 1. Concrete / Paved front sidewalk apron (expands & refines with level)
  const apX = lvl <= 2 ? 36 : lvl === 3 ? 22 : 12;
  const apY = lvl <= 2 ? 186 : lvl <= 4 ? 210 : 222;
  const apW = w - apX * 2 - 2;
  const apH = h - apY - 14;

  // Compact concrete ground pad under early kiosk (L1-L3) so parcel stays grounded
  if (lvl <= 3) {
    const padX = lvl === 1 ? 46 : lvl === 2 ? 36 : 24;
    const padY = lvl === 1 ? 32 : 24;
    const padW = w - padX * 2 - 2;
    const padH = h - padY - 14;
    drawMultiLayerShadow(ctx, padX, padY, padW, padH, 10, 4, 5, 0.55);
    const baseGrad = ctx.createLinearGradient(padX, padY, padX, padY + padH);
    baseGrad.addColorStop(0, '#dde3ea');
    baseGrad.addColorStop(1, '#c8d1dc');
    ctx.fillStyle = baseGrad;
    rrect(ctx, padX, padY, padW, padH, 10);
    ctx.fill();
    ctx.strokeStyle = '#9aa7b8';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    drawGravelTexture(ctx, padX + 4, padY + 4, padW - 8, padH - 8, 4010 + lvl, 180, [
      'rgba(255, 255, 255, 0.24)',
      'rgba(100, 116, 139, 0.2)',
    ]);
  }

  // Front paved sidewalk apron (L3+ gets crisp paver grid, L1-L2 bare concrete apron)
  if (lvl >= 3) {
    drawMultiLayerShadow(ctx, apX, apY, apW, apH, 10, 4, 5, 0.65);
    const apGrad = ctx.createLinearGradient(apX, apY, apX, apY + apH);
    apGrad.addColorStop(0, '#eaeff5');
    apGrad.addColorStop(1, '#d5dde7');
    ctx.fillStyle = apGrad;
    rrect(ctx, apX, apY, apW, apH, 10);
    ctx.fill();
    ctx.strokeStyle = '#9aa7b8';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.save();
    rrect(ctx, apX + 1, apY + 1, apW - 2, apH - 2, 9);
    ctx.clip();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.44)';
    ctx.lineWidth = 1;
    for (let px = apX + 28; px < apX + apW; px += 28) {
      ctx.beginPath();
      ctx.moveTo(px, apY);
      ctx.lineTo(px, apY + apH);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(apX, apY + 34);
    ctx.lineTo(apX + apW, apY + 34);
    ctx.stroke();
    ctx.restore();
  } else {
    // Simple bare concrete expansion joints at L1-L2
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.32)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(116, apY + 14);
    ctx.lineTo(116, h - 18);
    ctx.moveTo(222, apY + 14);
    ctx.lineTo(222, h - 18);
    ctx.stroke();
  }

  // 2. Building footprint grows cleanly from humble L1 büfe to L8 flagship supermarket
  const roofLayout: Record<number, { rx: number; ry: number; rw: number; rh: number; sfY: number; sfH: number }> = {
    1: { rx: 86, ry: 48, rw: 168, rh: 130, sfY: 178, sfH: 32 },
    2: { rx: 76, ry: 42, rw: 188, rh: 136, sfY: 178, sfH: 34 },
    3: { rx: 56, ry: 34, rw: 228, rh: 146, sfY: 182, sfH: 36 },
    4: { rx: 46, ry: 28, rw: 248, rh: 156, sfY: 190, sfH: 36 },
    5: { rx: 28, ry: 22, rw: 284, rh: 166, sfY: 204, sfH: 36 },
    6: { rx: 22, ry: 18, rw: 296, rh: 174, sfY: 216, sfH: 34 },
    7: { rx: 16, ry: 16, rw: 246, rh: 178, sfY: 218, sfH: 34 }, // + east stockroom wing
    8: { rx: 14, ry: 14, rw: 312, rh: 178, sfY: 218, sfH: 34 },
  };
  const { rx, ry, rw, rh, sfY, sfH } = roofLayout[lvl];

  // L7 side stockroom wing on east flank
  if (lvl === 7) {
    const wx = rx + rw - 4;
    const wy = 32;
    const ww = 64;
    const wh = 160;
    drawMultiLayerShadow(ctx, wx, wy, ww, wh, 6, 8, 10, 0.85);
    const wingGrad = ctx.createLinearGradient(wx, wy, wx + ww, wy + wh);
    wingGrad.addColorStop(0, '#dfe7f0');
    wingGrad.addColorStop(1, '#b6c4d4');
    ctx.fillStyle = wingGrad;
    rrect(ctx, wx, wy, ww, wh, 6);
    ctx.fill();
    ctx.strokeStyle = '#7c8b9e';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // Standing seams on stockroom wing roof
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.35)';
    ctx.lineWidth = 1.1;
    for (let sx = wx + 12; sx < wx + ww - 6; sx += 12) {
      ctx.beginPath();
      ctx.moveTo(sx, wy + 5);
      ctx.lineTo(sx, wy + wh - 5);
      ctx.stroke();
    }
    // Small roof access hatch on stockroom wing
    ctx.fillStyle = '#94a3b8';
    rrect(ctx, wx + 18, wy + 24, 28, 24, 3);
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    // Stockroom south service door wall
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(wx + 2, wy + wh, ww - 4, 26);
    ctx.fillStyle = '#475569';
    ctx.fillRect(wx + 18, wy + wh + 4, 26, 20);
  }

  // Main building directional shadow
  drawMultiLayerShadow(ctx, rx, ry, rw, rh + sfH + 14, 10, 9, 11, lvl >= 6 ? 1.0 : 0.88);

  // 3. South Storefront Facade
  const sfX = rx + 2;
  const sfW = rw - 4;

  // Base masonry plinth
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(sfX, sfY + sfH - 4, sfW, 4);

  if (lvl <= 2) {
    // Humble cream-gray stucco kiosk front wall with single compact service window/door
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(sfX, sfY, sfW, sfH - 4);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(sfX, sfY, sfW, sfH - 4);

    const doorW = lvl === 1 ? 68 : 88;
    const doorX = Math.round(sfX + (sfW - doorW) / 2);
    ctx.fillStyle = '#334155';
    ctx.fillRect(doorX - 2, sfY + 2, doorW + 4, sfH - 2);
    const winGrad = ctx.createLinearGradient(doorX, sfY, doorX, sfY + sfH);
    winGrad.addColorStop(0, '#a8cee6');
    winGrad.addColorStop(0.55, '#d6eaf6');
    winGrad.addColorStop(1, '#f3e5c8');
    ctx.fillStyle = winGrad;
    ctx.fillRect(doorX + 2, sfY + 4, doorW - 4, sfH - 6);
    drawGlassReflection(ctx, doorX + 2, sfY + 4, doorW - 4, sfH - 6, 0.38);
    ctx.fillStyle = '#334155';
    ctx.fillRect(doorX + doorW * 0.5 - 1, sfY + 2, 2, sfH - 2);
  } else if (lvl <= 5) {
    // Wider multi-pane glass storefront showcase flanked by warm masonry/timber pilasters
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(sfX, sfY, sfW, sfH - 4);
    const timberW = lvl >= 4 ? 42 : 28;
    for (const tx of [sfX + 2, sfX + sfW - timberW - 2]) {
      const tGrad = ctx.createLinearGradient(tx, sfY, tx, sfY + sfH - 4);
      tGrad.addColorStop(0, '#a66d3c');
      tGrad.addColorStop(0.5, '#c98e58');
      tGrad.addColorStop(1, '#b67943');
      ctx.fillStyle = tGrad;
      ctx.fillRect(tx, sfY, timberW, sfH - 4);
      ctx.strokeStyle = 'rgba(67, 25, 7, 0.38)';
      ctx.lineWidth = 1.1;
      for (let sx = tx + 5; sx < tx + timberW; sx += 6) {
        ctx.beginPath();
        ctx.moveTo(sx, sfY);
        ctx.lineTo(sx, sfY + sfH - 4);
        ctx.stroke();
      }
    }
    const doorX = sfX + timberW + 6;
    const doorW = sfW - (timberW + 6) * 2;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(doorX - 2, sfY, doorW + 4, sfH);
    const intGrad = ctx.createLinearGradient(doorX, sfY, doorX, sfY + sfH);
    intGrad.addColorStop(0, '#b5d6ea');
    intGrad.addColorStop(0.55, '#d7ebf6');
    intGrad.addColorStop(1, '#f3e5c8');
    ctx.fillStyle = intGrad;
    ctx.fillRect(doorX + 2, sfY + 2, doorW - 4, sfH - 4);
    // Shelving display hints inside showcase glass
    ctx.fillStyle = 'rgba(71, 85, 105, 0.24)';
    ctx.fillRect(doorX + 10, sfY + 12, 22, 13);
    ctx.fillRect(doorX + doorW - 32, sfY + 12, 22, 13);
    drawGlassReflection(ctx, doorX + 2, sfY + 2, doorW - 4, sfH - 4, 0.42);
    // Aluminum mullions
    ctx.fillStyle = '#334155';
    const panes = 3;
    for (let i = 1; i < panes; i++) {
      ctx.fillRect(doorX + (doorW / panes) * i - 1.5, sfY, 3, sfH);
    }
  } else {
    // L6-L8: Full modern warm cedar timber slat facade + double sliding automatic glass doors
    const drawTimberPanel = (tx: number, tw: number) => {
      const tGrad = ctx.createLinearGradient(tx, sfY, tx, sfY + sfH - 4);
      tGrad.addColorStop(0, '#a66d3c');
      tGrad.addColorStop(0.45, '#c98e58');
      tGrad.addColorStop(1, '#b67943');
      ctx.fillStyle = tGrad;
      ctx.fillRect(tx, sfY, tw, sfH - 4);
      ctx.strokeStyle = 'rgba(67, 25, 7, 0.42)';
      ctx.lineWidth = 1.2;
      for (let sx = tx + 5; sx < tx + tw; sx += 6) {
        ctx.beginPath();
        ctx.moveTo(sx, sfY);
        ctx.lineTo(sx, sfY + sfH - 4);
        ctx.stroke();
      }
    };
    const doorW = lvl === 7 ? 120 : 136;
    const doorX = Math.round(sfX + (sfW - doorW) / 2);
    drawTimberPanel(sfX + 2, Math.max(18, doorX - sfX - 4));
    drawTimberPanel(doorX + doorW + 2, Math.max(18, sfX + sfW - (doorX + doorW + 4)));

    // Double sliding automatic glass entrance doors
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(doorX - 2, sfY, doorW + 4, sfH);
    const intGrad = ctx.createLinearGradient(doorX, sfY, doorX, sfY + sfH);
    intGrad.addColorStop(0, '#b5d6ea');
    intGrad.addColorStop(0.55, '#d7ebf6');
    intGrad.addColorStop(1, '#f3e5c8');
    ctx.fillStyle = intGrad;
    ctx.fillRect(doorX + 2, sfY + 2, doorW - 4, sfH - 4);
    ctx.fillStyle = 'rgba(71, 85, 105, 0.25)';
    ctx.fillRect(doorX + 10, sfY + 11, 24, 14);
    ctx.fillRect(doorX + doorW - 34, sfY + 11, 24, 14);
    drawGlassReflection(ctx, doorX + 2, sfY + 2, doorW - 4, sfH - 4, 0.42);
    // Sidelite mullions + sliding center seam + white safety stripes
    ctx.fillStyle = '#334155';
    ctx.fillRect(doorX + 30, sfY, 3, sfH);
    ctx.fillRect(doorX + doorW - 33, sfY, 3, sfH);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(doorX + doorW / 2 - 1.2, sfY, 2.4, sfH);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.fillRect(doorX + 36, sfY + 20, doorW / 2 - 42, 2);
    ctx.fillRect(doorX + doorW / 2 + 5, sfY + 20, doorW / 2 - 42, 2);

    // Ribbed dark charcoal welcome doormat
    const matX = Math.round(doorX + doorW / 2 - 28);
    ctx.fillStyle = '#334155';
    rrect(ctx, matX, sfY + sfH + 1, 56, 11, 2);
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    for (let my = sfY + sfH + 4; my <= sfY + sfH + 9; my += 2.5) {
      ctx.beginPath();
      ctx.moveTo(matX + 3, my);
      ctx.lineTo(matX + 53, my);
      ctx.stroke();
    }
  }

  // Deep cast overhang shadow onto top of storefront
  const overhangShadow = ctx.createLinearGradient(0, sfY + 2, 0, sfY + 16);
  overhangShadow.addColorStop(0, 'rgba(15, 23, 42, 0.46)');
  overhangShadow.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = overhangShadow;
  ctx.fillRect(sfX, sfY + 2, sfW, 14);

  // 4. Architectural Roof Deck
  const copingGrad = ctx.createLinearGradient(rx, ry, rx + rw, ry + rh);
  copingGrad.addColorStop(0, '#f8fafc');
  copingGrad.addColorStop(0.5, '#dde5ee');
  copingGrad.addColorStop(1, '#a9b6c6');
  ctx.fillStyle = copingGrad;
  rrect(ctx, rx, ry, rw, rh, lvl >= 5 ? 10 : 7);
  ctx.fill();
  ctx.strokeStyle = '#7c8b9e';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Sunlit top-left coping highlight
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(rx + 4, ry + rh - 12);
  ctx.lineTo(rx + 4, ry + 8);
  ctx.quadraticCurveTo(rx + 4, ry + 3, rx + 10, ry + 3);
  ctx.lineTo(rx + rw - 10, ry + 3);
  ctx.stroke();

  // Inner recessed stone-ballast roof deck
  const inset = lvl >= 5 ? 14 : 9;
  const ix = rx + inset;
  const iy = ry + inset;
  const iw = rw - inset * 2;
  const ih = rh - inset * 2;
  const roofWellGrad = ctx.createLinearGradient(ix, iy, ix + iw, iy + ih);
  roofWellGrad.addColorStop(0, '#cfd8e3');
  roofWellGrad.addColorStop(1, '#bcc7d6');
  ctx.fillStyle = roofWellGrad;
  rrect(ctx, ix, iy, iw, ih, 4);
  ctx.fill();

  drawGravelTexture(ctx, ix + 2, iy + 2, iw - 4, ih - 4, 4100 + lvl, 240 + lvl * 35, [
    'rgba(248, 250, 252, 0.5)',
    'rgba(148, 163, 184, 0.45)',
    'rgba(100, 116, 139, 0.34)',
    'rgba(216, 223, 232, 0.5)',
  ]);

  const northInner = ctx.createLinearGradient(0, iy, 0, iy + 12);
  northInner.addColorStop(0, 'rgba(15, 23, 42, 0.26)');
  northInner.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = northInner;
  ctx.fillRect(ix, iy, iw, 12);
  ctx.strokeStyle = '#8b99ab';
  ctx.lineWidth = 1.3;
  rrect(ctx, ix, iy, iw, ih, 4);
  ctx.stroke();

  // Mitered coping seams on architectural parapet (L5+)
  if (lvl >= 5) {
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(rx + 2, ry + 2);
    ctx.lineTo(ix, iy);
    ctx.moveTo(rx + rw - 2, ry + 2);
    ctx.lineTo(ix + iw, iy);
    ctx.moveTo(rx + 2, ry + rh - 2);
    ctx.lineTo(ix, iy + ih);
    ctx.moveTo(rx + rw - 2, ry + rh - 2);
    ctx.lineTo(ix + iw, iy + ih);
    ctx.stroke();
  }

  // Rooftop mechanical & skylight progression
  if (lvl <= 4) {
    // Simple small galvanized rooftop exhaust vent cowl
    const vx = rx + rw * 0.72;
    const vy = ry + rh * 0.36;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.beginPath();
    ctx.arc(vx + 2.5, vy + 3, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.arc(vx, vy, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.arc(vx, vy, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }

  if (lvl === 5 || lvl === 6) {
    // L5-L6: Central skylight strip + single rooftop HVAC unit
    drawSkylight(ctx, 74, 42, 192, 42, 4);
    drawHvacUnit(ctx, 50, 108, 76, 44);
    // Roof access hatch on right
    const hx = 224;
    const hy = 114;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
    rrect(ctx, hx + 3, hy + 4, 42, 34, 4);
    ctx.fill();
    ctx.fillStyle = '#d5e0ec';
    rrect(ctx, hx, hy, 42, 34, 4);
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  } else if (lvl === 7) {
    // L7: Dual skylights + HVAC + exhaust cowls on main roof (plus stockroom wing on east)
    drawSkylight(ctx, 40, 38, 92, 46, 2);
    drawSkylight(ctx, 146, 38, 92, 46, 2);
    drawHvacUnit(ctx, 42, 108, 76, 46);
    for (const [vx, vy] of [
      [188, 124],
      [212, 144],
    ] as const) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
      ctx.beginPath();
      ctx.arc(vx + 2.5, vy + 3, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#dbe4ee';
      ctx.beginPath();
      ctx.arc(vx, vy, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  } else if (lvl === 8) {
    // L8 Flagship: Dual wide architectural skylights + Twin HVAC condenser units + stainless cowls
    drawSkylight(ctx, 38, 36, 122, 48, 3);
    drawSkylight(ctx, 180, 36, 122, 48, 3);
    drawHvacUnit(ctx, 38, 108, 72, 44);
    drawHvacUnit(ctx, 180, 108, 72, 44);
    // Stainless exhaust cowls neatly centered
    for (const vy of [118, 142]) {
      const vx = 164;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
      ctx.beginPath();
      ctx.arc(vx + 2.5, vy + 3, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(vx, vy, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  // 5. Fascia Signage & Striped Awning Progression
  if (lvl === 1) {
    drawFasciaSign(ctx, rx - 2, 156, rw + 4, 28, 6, '#dc2626', '#b91c1c', '#f8fafc', 'MARKET', 18, '#ffffff');
  } else if (lvl === 2) {
    // L2: Add iconic striped red-white front awning/tente over entrance
    drawStripedAwning(ctx, rx + 8, 182, rw - 16, 20, '#dc2626', '#f8fafc', 12);
    drawFasciaSign(ctx, rx - 2, 156, rw + 4, 28, 6, '#dc2626', '#b91c1c', '#f8fafc', 'MARKET', 18, '#ffffff');
  } else if (lvl === 3) {
    drawStripedAwning(ctx, rx + 8, 182, rw - 16, 19, '#dc2626', '#f8fafc', 12);
    drawFasciaSign(ctx, rx - 2, 156, rw + 4, 30, 6, '#dc2626', '#b91c1c', '#f8fafc', 'EKSPRES MARKET', 17, '#ffffff');
  } else if (lvl === 4) {
    drawStripedAwning(ctx, rx + 8, 188, rw - 16, 19, '#dc2626', '#f8fafc', 12);
    drawFasciaSign(ctx, rx - 2, 160, rw + 4, 32, 6, '#dc2626', '#b91c1c', '#f8fafc', 'EKSPRES MARKET', 19, '#ffffff');
  } else if (lvl === 5) {
    drawStripedAwning(ctx, rx + 12, 200, rw - 24, 17, '#dc2626', '#f8fafc', 12);
    drawFasciaSign(ctx, rx - 4, 168, rw + 8, 36, 7, '#dc2626', '#b91c1c', '#f8fafc', '7/24 MARKET', 22, '#ffffff');
    ctx.fillStyle = '#f5c542';
    ctx.fillRect(rx, 198, rw, 2.5);
  } else if (lvl === 6 || lvl === 7) {
    // L6-L7: Extended Petrol Ofisi cantilevered crimson-and-white fascia canopy
    const fX = lvl === 7 ? 14 : 16;
    const fW = lvl === 7 ? 310 : 308;
    ctx.fillStyle = '#7f1d1d';
    rrect(ctx, fX + 2, 222, fW - 4, 6, 3);
    ctx.fill();
    drawFasciaSign(ctx, fX, 184, fW, 40, 7, '#dc2626', '#b91c1c', '#f8fafc', '7/24 MARKET', 24, '#ffffff');
    ctx.fillStyle = '#f5c542';
    ctx.fillRect(fX + 3, 217, fW - 6, 3);
  } else {
    // L8: Full-width brushed-aluminum crowned flagship canopy fascia
    ctx.fillStyle = '#7f1d1d';
    rrect(ctx, 12, 224, 316, 6, 3);
    ctx.fill();
    // Brushed-aluminum architectural upper crown fascia frame
    const aluGrad = ctx.createLinearGradient(10, 178, 10, 192);
    aluGrad.addColorStop(0, '#f8fafc');
    aluGrad.addColorStop(0.55, '#cbd5e1');
    aluGrad.addColorStop(1, '#94a3b8');
    ctx.fillStyle = aluGrad;
    rrect(ctx, 10, 179, 320, 12, 5);
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    drawFasciaSign(ctx, 10, 186, 320, 40, 7, '#dc2626', '#991b1b', '#f8fafc', '7/24 EKSPRES MARKET', 21, '#ffffff');
    ctx.fillStyle = '#f5c542';
    ctx.fillRect(14, 219, 312, 3.2);
  }

  // 6. Exterior Forecourt Props Progression
  // L3+: Side landscaped planter box
  if (lvl >= 3 && lvl <= 5) {
    const px = 278;
    const py = 228;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    rrect(ctx, px + 2, py + 3, 26, 36, 4);
    ctx.fill();
    ctx.fillStyle = '#cbd5e1';
    rrect(ctx, px, py, 26, 36, 4);
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#4b3b2c';
    ctx.fillRect(px + 3, py + 3, 20, 30);
    drawShrub(ctx, px + 13, py + 12, 8.2, 4310);
    drawShrub(ctx, px + 13, py + 25, 8.2, 4311);
  }

  // L4+: Outdoor cold-drink chiller cabinets along front-left facade + safety bollard posts
  if (lvl >= 4) {
    drawChillerCabinet(ctx, 18, lvl >= 6 ? 250 : 238, lvl >= 7 ? 46 : 52, 22, '#0284c7');
    if (lvl === 4 || lvl === 5) {
      drawChillerCabinet(ctx, 74, 238, 36, 22, '#dc2626');
    }
    const bollardXs = lvl === 7 ? [74, 266] : lvl === 8 ? [74, 268] : [118, 224, 266];
    for (const bx of bollardXs) {
      drawBollard(ctx, bx, 270, '#f8fafc', '#dc2626', 4.8);
    }
  }

  // L6+: Shopping cart corral (nested wire carts) & L7-L8 illuminated vertical menu/promo board
  if (lvl >= 6) {
    if (lvl === 6) {
      // L6: Second cold-drink chiller on right & cart corral tucked left-center
      drawChillerCabinet(ctx, 256, 250, 54, 22, '#0284c7');
    } else {
      // L7-L8: Illuminated vertical menu/promo board on front-right sidewalk
      drawPromoBoard(ctx, 276, 246, 38, 28);
    }

    const cartX = lvl === 6 ? 76 : lvl === 7 ? 222 : 202;
    const cartY = 253;
    const cartW = lvl === 8 ? 36 : 40;
    ctx.fillStyle = 'rgba(100, 116, 139, 0.16)';
    rrect(ctx, cartX, cartY, cartW, 20, 4);
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cartX + cartW - 2, cartY + 2);
    ctx.lineTo(cartX + 2, cartY + 2);
    ctx.lineTo(cartX + 2, cartY + 18);
    ctx.lineTo(cartX + cartW - 2, cartY + 18);
    ctx.stroke();
    for (let i = 0; i < 2; i++) {
      const cx = cartX + 5 + i * 13;
      ctx.fillStyle = '#e2e8f0';
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1;
      ctx.fillRect(cx, cartY + 4, 13, 11);
      ctx.strokeRect(cx, cartY + 4, 13, 11);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(cx + 10, cartY + 4, 3, 11);
    }
  }

  // L7-L8: Lush landscaped shrubs & twin potted boxwood planters flanking entrance
  if (lvl >= 7) {
    const pLeft = lvl === 7 ? 94 : 95;
    const pRight = lvl === 7 ? 208 : 252;
    for (const [px, seed] of [
      [pLeft, 4301],
      [pRight, 4302],
    ] as const) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
      rrect(ctx, px - 8, 255, 19, 19, 3);
      ctx.fill();
      ctx.fillStyle = '#cbd5e1';
      rrect(ctx, px - 9, 253, 18, 18, 3);
      ctx.fill();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#4b3b2c';
      ctx.fillRect(px - 6, 256, 12, 12);
      drawShrub(ctx, px, 262, 8.2, seed);
    }
    // Ornamental corner greenery accents
    drawShrub(ctx, 24, 232, 9.5, 4351, true);
    drawShrub(ctx, 316, 232, 9.5, 4352, true);
  }
}

function drawMarketNight(ctx: CanvasRenderingContext2D, _w: number, _h: number, level = 4): void {
  const lvl = clampFacilityLevel(level);

  // 1. Rooftop skylight interior warm glow (L5+)
  if (lvl === 5 || lvl === 6) {
    drawRadialLightPool(ctx, 170, 63, 110, 34, 'rgba(254, 243, 199, 0.44)', 'rgba(253, 224, 130, 0.14)');
    ctx.fillStyle = 'rgba(255, 246, 206, 0.78)';
    rrect(ctx, 78, 46, 184, 34, 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(51, 65, 85, 0.36)';
    for (let i = 1; i < 4; i++) {
      ctx.fillRect(78 + (184 / 4) * i - 1.5, 46, 3, 34);
    }
  } else if (lvl === 7) {
    for (const sx of [40, 146]) {
      drawRadialLightPool(ctx, sx + 46, 61, 64, 36, 'rgba(254, 243, 199, 0.48)', 'rgba(253, 224, 130, 0.14)');
      ctx.fillStyle = 'rgba(255, 246, 206, 0.8)';
      rrect(ctx, sx + 4, 42, 84, 38, 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(51, 65, 85, 0.36)';
      ctx.fillRect(sx + 44.5, 42, 3, 38);
    }
  } else if (lvl === 8) {
    for (const sx of [38, 180]) {
      drawRadialLightPool(ctx, sx + 61, 60, 78, 38, 'rgba(254, 243, 199, 0.54)', 'rgba(253, 224, 130, 0.16)');
      ctx.fillStyle = 'rgba(255, 246, 206, 0.84)';
      rrect(ctx, sx + 4, 40, 114, 40, 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(51, 65, 85, 0.36)';
      for (let i = 1; i < 3; i++) {
        ctx.fillRect(sx + 4 + (114 / 3) * i - 1.5, 40, 3, 40);
      }
    }
  }

  // 2. Storefront doorway / window light spill onto apron
  const spillRx = 54 + lvl * 10;
  const spillY = lvl <= 3 ? 216 : lvl <= 5 ? 236 : 254;
  drawRadialLightPool(
    ctx,
    170,
    spillY,
    spillRx,
    34 + lvl * 2.5,
    `rgba(254, 240, 180, ${(0.52 + lvl * 0.032).toFixed(2)})`,
    'rgba(253, 224, 130, 0.22)'
  );

  // Illuminated window / glass door panes
  if (lvl <= 2) {
    const dw = lvl === 1 ? 64 : 84;
    ctx.fillStyle = 'rgba(255, 248, 214, 0.84)';
    ctx.fillRect(170 - dw / 2, 184, dw, 22);
  } else if (lvl <= 5) {
    const dw = lvl === 3 ? 156 : lvl === 4 ? 148 : 184;
    const dy = lvl === 3 ? 196 : lvl === 4 ? 204 : 214;
    ctx.fillStyle = 'rgba(255, 248, 214, 0.84)';
    ctx.fillRect(170 - dw / 2, dy, dw, 20);
  } else {
    const dw = lvl === 7 ? 116 : 132;
    const dx = Math.round((lvl === 7 ? 139 : 170) - dw / 2);
    ctx.fillStyle = 'rgba(255, 248, 214, 0.9)';
    ctx.fillRect(dx, 224, dw, 24);
    ctx.fillStyle = 'rgba(30, 41, 59, 0.45)';
    ctx.fillRect(dx + 28, 224, 3, 24);
    ctx.fillRect(dx + dw - 31, 224, 3, 24);
    ctx.fillRect(dx + dw / 2 - 1.2, 224, 2.4, 24);
  }

  // 3. Cold-drink chiller soft cool-white cabinet glow (L4+)
  if (lvl >= 4) {
    const cy = lvl >= 6 ? 260 : 248;
    drawRadialLightPool(ctx, 46, cy, 32, 18, 'rgba(224, 242, 254, 0.48)', 'rgba(186, 230, 253, 0.14)');
  }

  // 4. Recessed soffit downlights under canopy (L5-L8)
  if (lvl >= 5) {
    const downlights = lvl === 8 ? [40, 105, 170, 235, 300] : [58, 170, 282];
    for (const lx of downlights) {
      drawRadialLightPool(
        ctx,
        lx,
        lvl === 5 ? 222 : 238,
        lvl === 8 ? 44 : 38,
        20,
        'rgba(254, 243, 199, 0.54)',
        'rgba(253, 224, 130, 0.15)'
      );
    }
  }

  // 5. Illuminated vertical menu/promo board glow (L7-L8)
  if (lvl >= 7) {
    drawRadialLightPool(ctx, 293, 260, 28, 22, 'rgba(255, 248, 220, 0.62)', 'rgba(253, 224, 130, 0.18)');
    ctx.fillStyle = 'rgba(255, 250, 230, 0.85)';
    rrect(ctx, 278, 256, 30, 14, 1.5);
    ctx.fill();
  }

  // 6. Practical backlit warmth on fascia sign (grows & gains architectural accent lighting at L8)
  const fY = lvl <= 3 ? 158 : lvl === 4 ? 162 : lvl === 5 ? 170 : 186;
  const fW = lvl === 1 ? 160 : lvl === 2 ? 180 : lvl === 3 ? 220 : lvl === 4 ? 240 : lvl === 5 ? 276 : 304;
  const fX = Math.round(170 - fW / 2);
  const fasciaGlow = ctx.createLinearGradient(0, fY, 0, fY + 34);
  fasciaGlow.addColorStop(0, 'rgba(254, 240, 180, 0.06)');
  fasciaGlow.addColorStop(0.5, `rgba(254, 240, 180, ${(0.12 + lvl * 0.014).toFixed(3)})`);
  fasciaGlow.addColorStop(1, 'rgba(254, 240, 180, 0.05)');
  ctx.fillStyle = fasciaGlow;
  rrect(ctx, fX, fY, fW, lvl >= 6 ? 36 : 26, 5);
  ctx.fill();

  if (lvl === 8) {
    // Flagship warm exterior architectural roofline & cornice cove accent light
    const coveGrad = ctx.createLinearGradient(0, 174, 0, 190);
    coveGrad.addColorStop(0, 'rgba(254, 243, 199, 0.34)');
    coveGrad.addColorStop(1, 'rgba(254, 243, 199, 0)');
    ctx.fillStyle = coveGrad;
    ctx.fillRect(14, 176, 312, 14);
  }
}

function drawCarWashDay(ctx: CanvasRenderingContext2D, w: number, h: number, level = 4): void {
  const lvl = clampFacilityLevel(level);
  const bx = lvl === 1 ? 46 : lvl === 2 ? 28 : 14;
  const by = lvl === 1 ? 26 : lvl === 2 ? 18 : 14;
  const bw = w - bx * 2;
  const bh = h - by - 16;

  // 1. Grounded building & wash bay pad cast shadow
  drawMultiLayerShadow(ctx, bx, by, bw, bh, 12, 8, 10, lvl >= 5 ? 0.95 : 0.78);

  const padGrad = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
  padGrad.addColorStop(0, '#e4eaf0');
  padGrad.addColorStop(1, '#ccd6e2');
  ctx.fillStyle = padGrad;
  rrect(ctx, bx, by, bw, bh, 12);
  ctx.fill();
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // 2. Wet dark-slate concrete drive-through wash floor (centered at x = 170)
  const tx = lvl === 1 ? 94 : 74;
  const tw = lvl === 1 ? 152 : 192;
  const ty = by + 2;
  const th = bh - 4;
  ctx.save();
  rrect(ctx, tx, ty, tw, th, 4);
  const wetGrad = ctx.createLinearGradient(tx, ty, tx + tw, ty);
  wetGrad.addColorStop(0, '#3e4c5c');
  wetGrad.addColorStop(0.22, '#516173');
  wetGrad.addColorStop(0.5, '#607184');
  wetGrad.addColorStop(0.78, '#4e5d6f');
  wetGrad.addColorStop(1, '#3b4858');
  ctx.fillStyle = wetGrad;
  ctx.fill();
  ctx.clip();

  drawGravelTexture(ctx, tx, ty, tw, th, 5120 + lvl, 280, [
    'rgba(226, 232, 240, 0.14)',
    'rgba(15, 23, 42, 0.16)',
    'rgba(186, 230, 253, 0.12)',
  ]);

  const sheenGrad = ctx.createLinearGradient(tx + 30, ty, tx + tw - 30, ty + th);
  sheenGrad.addColorStop(0, 'rgba(186, 230, 253, 0.08)');
  sheenGrad.addColorStop(0.35, 'rgba(224, 242, 254, 0.22)');
  sheenGrad.addColorStop(0.65, 'rgba(186, 230, 253, 0.08)');
  sheenGrad.addColorStop(1, 'rgba(224, 242, 254, 0.2)');
  ctx.fillStyle = sheenGrad;
  ctx.fillRect(tx + 36, ty, tw - 72, th);

  // Damp runoff puddles near exit
  ctx.fillStyle = 'rgba(148, 197, 224, 0.24)';
  ctx.beginPath();
  ctx.ellipse(146, 248, 22, 8, -0.1, 0, Math.PI * 2);
  ctx.ellipse(196, 256, 20, 7, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Floor drain grate(s): L1 single central stainless grate, L2+ twin side grates
  const drawDrainGrate = (gx: number, gy: number, gw: number, gh: number) => {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(gx, gy, gw, gh);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(gx, gy, gw, gh);
    ctx.fillStyle = '#cbd5e1';
    for (let y = gy + 4; y < gy + gh - 2; y += 6) {
      ctx.fillRect(gx + 1.5, y, gw - 3, 2.1);
    }
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.fillRect(gx + 1, gy, 2, gh);
  };

  if (lvl === 1) {
    drawDrainGrate(158, 46, 24, 194);
    // L1 High-pressure hose reel & brass spray lance mounted on left concrete post
    ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
    rrect(ctx, 56, 114, 28, 44, 5);
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    rrect(ctx, 54, 111, 28, 44, 5);
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.fillStyle = '#0284c7';
    rrect(ctx, 56, 113, 24, 10, 2);
    ctx.fill();
    // Coiled high-pressure black hose reel
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(68, 138, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(68, 138, 6, 0, Math.PI * 2);
    ctx.stroke();
    // Curved pressure hose & brass wand resting on apron
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(77, 142);
    ctx.bezierCurveTo(96, 148, 86, 174, 104, 180);
    ctx.stroke();
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(104, 180);
    ctx.lineTo(122, 184);
    ctx.stroke();

    // Compact L1 wash bay sign board on bottom
    drawFasciaSign(ctx, 94, 238, 152, 26, 5, '#0284c7', '#0369a1', '#bae6fd', 'OTO YIKAMA', 15, '#ffffff');
    return;
  }

  // L2+: Twin stainless-steel drainage grates & red-and-white safety stripe wheel guide curbs
  for (const gx of [90, 234]) {
    drawDrainGrate(gx, 24, 16, 230);
  }
  for (const rx of [114, 218]) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
    ctx.fillRect(rx + 2, 24, 8, 232);
    for (let segY = 24, idx = 0; segY < 254; segY += 16, idx++) {
      const segH = Math.min(16, 254 - segY);
      ctx.fillStyle = idx % 2 === 0 ? '#dc2626' : '#f8fafc';
      ctx.fillRect(rx, segY, 8, segH);
    }
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1;
    ctx.strokeRect(rx, 24, 8, 230);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.fillRect(rx + 1.5, 24, 1.5, 230);
  }

  // L4+: Realistic white soap suds & foam clusters pooling naturally on wet bay floor
  if (lvl >= 4) {
    const foamRand = createRng(5400 + lvl);
    const sudClusters: [number, number, number][] = [
      [134, 168, 12],
      [172, 158, 14],
      [204, 174, 11],
      [152, 190, 10],
      [194, 196, 12],
      [142, 74, 10],
      [198, 76, 11],
    ];
    for (const [fx, fy, fr] of sudClusters) {
      for (let b = 0; b < 7; b++) {
        const a = foamRand() * Math.PI * 2;
        const d = foamRand() * fr * 0.75;
        const br = 3.2 + foamRand() * 4.2;
        ctx.fillStyle = b % 2 === 0 ? 'rgba(248, 250, 252, 0.72)' : 'rgba(224, 242, 254, 0.58)';
        ctx.beginPath();
        ctx.arc(fx + Math.cos(a) * d, fy + Math.sin(a) * d, br, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Painted directional floor guide chevrons (L7+)
  if (lvl >= 7) {
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.48)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const cy of [184, 198]) {
      ctx.beginPath();
      ctx.moveTo(154, cy + 7);
      ctx.lineTo(170, cy - 3);
      ctx.lineTo(186, cy + 7);
      ctx.stroke();
    }
  }

  // 3. Side Walls (L2-L4 concrete splash-guard walls) -> Enclosed Corrugated Steel Roof Pavilions (L5-L8)
  if (lvl <= 4) {
    for (const isLeft of [true, false]) {
      const wx = isLeft ? 42 : 268;
      const ww = 30;
      const wy = 24;
      const wh = 224;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.26)';
      rrect(ctx, wx + (isLeft ? 5 : 3), wy + 4, ww, wh, 5);
      ctx.fill();
      const wallGrad = ctx.createLinearGradient(wx, wy, wx + ww, wy);
      wallGrad.addColorStop(0, '#f1f5f9');
      wallGrad.addColorStop(0.55, '#d5dde7');
      wallGrad.addColorStop(1, '#94a3b8');
      ctx.fillStyle = wallGrad;
      rrect(ctx, wx, wy, ww, wh, 5);
      ctx.fill();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      // Crisp sky-blue splash-guard trim strip along outer coping
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(isLeft ? wx + 3 : wx + ww - 8, wy + 6, 5, wh - 12);
      // Precast concrete coping expansion joints
      ctx.strokeStyle = 'rgba(100, 116, 139, 0.45)';
      ctx.lineWidth = 1;
      for (let jy = wy + 38; jy < wy + wh - 18; jy += 44) {
        ctx.beginPath();
        ctx.moveTo(wx + 1, jy);
        ctx.lineTo(wx + ww - 1, jy);
        ctx.stroke();
      }
    }
    // Keep high-pressure hose reel tucked on left splash wall at L2
    if (lvl === 2) {
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(57, 134, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(57, 134, 4.5, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else {
    // L5-L8: Enclosed corrugated/steel tunnel roof pavilions + frosted glass inspection windows + steel I-beams
    const drawSidePavilion = (sx: number, sw: number, isLeft: boolean) => {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
      rrect(ctx, sx + (isLeft ? 8 : 4), 20, sw, 226, 8);
      ctx.fill();

      const roofGrad = ctx.createLinearGradient(sx, 16, sx + sw, 240);
      roofGrad.addColorStop(0, '#ffffff');
      roofGrad.addColorStop(0.6, '#edf2f7');
      roofGrad.addColorStop(1, '#d3dde8');
      ctx.fillStyle = roofGrad;
      rrect(ctx, sx, 16, sw, 226, 8);
      ctx.fill();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Subtle corrugated steel roof panel seams
      ctx.save();
      rrect(ctx, sx + 1, 17, sw - 2, 224, 7);
      ctx.clip();
      ctx.strokeStyle = 'rgba(100, 116, 139, 0.22)';
      ctx.lineWidth = 1;
      for (let cy = 28; cy < 238; cy += 14) {
        ctx.beginPath();
        ctx.moveTo(sx, cy);
        ctx.lineTo(sx + sw, cy);
        ctx.stroke();
      }
      // Architectural sky-blue wave stripe along outer roof edge
      ctx.fillStyle = '#0284c7';
      ctx.beginPath();
      if (isLeft) {
        ctx.moveTo(sx, 16);
        ctx.lineTo(sx + 13, 16);
        ctx.bezierCurveTo(sx + 19, 88, sx + 6, 152, sx + 14, 242);
        ctx.lineTo(sx, 242);
      } else {
        ctx.moveTo(sx + sw, 16);
        ctx.lineTo(sx + sw - 13, 16);
        ctx.bezierCurveTo(sx + sw - 19, 88, sx + sw - 6, 152, sx + sw - 14, 242);
        ctx.lineTo(sx + sw, 242);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Frosted glass side inspection window strips along inner tunnel side
      const gx = isLeft ? sx + sw - 13 : sx + 3;
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(gx, 24, 10, 210);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.fillRect(gx + 1.5, 24, 3, 210);
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1;
      ctx.strokeRect(gx, 24, 10, 210);

      // Steel I-beam structural columns
      const colX = isLeft ? sx + sw - 11 : sx + 2;
      for (const cy of [32, 78, 152, 198, 228]) {
        ctx.fillStyle = '#334155';
        ctx.fillRect(colX, cy - 4, 9, 8);
        ctx.fillStyle = '#64748b';
        ctx.fillRect(colX + 1, cy - 3, 7, 2);
        ctx.fillRect(colX + 3.5, cy - 3, 2, 6);
        ctx.fillRect(colX + 1, cy + 1, 7, 2);
      }
    };
    drawSidePavilion(16, 62, true);
    drawSidePavilion(262, 62, false);

    // Water recycling tank on north-left roof (L5+)
    ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
    ctx.beginPath();
    ctx.arc(46, 54, 18, 0, Math.PI * 2);
    ctx.fill();
    const tankGrad = ctx.createRadialGradient(38, 46, 2, 43, 51, 18);
    tankGrad.addColorStop(0, '#ffffff');
    tankGrad.addColorStop(0.6, '#d8e6f3');
    tankGrad.addColorStop(1, '#7c93aa');
    ctx.fillStyle = tankGrad;
    ctx.beginPath();
    ctx.arc(43, 51, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.fillStyle = '#0284c7';
    ctx.beginPath();
    ctx.arc(43, 51, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(59, 51);
    ctx.lineTo(74, 51);
    ctx.stroke();

    // L8: Photovoltaic solar strip integrated on west roof pavilion
    if (lvl === 8) {
      drawSolarArray(ctx, 24, 78, 36, 78, 1, 3, 3);
    }

    // L7-L8: Side chemical & wax storage dosing tanks on lower-west roof
    if (lvl >= 7) {
      const chemTanks: [number, string, string][] =
        lvl === 8
          ? [
              [174, '#0369a1', '#38bdf8'],
              [194, '#d97706', '#fde047'],
            ]
          : [
              [154, '#0369a1', '#38bdf8'],
              [178, '#d97706', '#fde047'],
              [200, '#059669', '#6ee7b7'],
            ];
      for (const [tyPos, outerCol, innerCol] of chemTanks) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
        ctx.beginPath();
        ctx.arc(45, tyPos + 2, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = outerCol;
        ctx.beginPath();
        ctx.arc(43, tyPos, 9.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = innerCol;
        ctx.beginPath();
        ctx.arc(41.5, tyPos - 1.5, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(52, tyPos);
        ctx.lineTo(66, tyPos);
        ctx.stroke();
      }
    }

    // L6-L8: Twin high-power air-dryer turbine domes + galvanized blower ducts on right roof
    if (lvl >= 6) {
      for (const byPos of [52, 178]) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
        ctx.beginPath();
        ctx.arc(297, byPos + 3, 16, 0, Math.PI * 2);
        ctx.fill();
        const blGrad = ctx.createRadialGradient(289, byPos - 4, 2, 294, byPos, 16);
        blGrad.addColorStop(0, '#f1f5f9');
        blGrad.addColorStop(0.65, '#cbd5e1');
        blGrad.addColorStop(1, '#64748b');
        ctx.fillStyle = blGrad;
        ctx.beginPath();
        ctx.arc(294, byPos, 15.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.arc(294, byPos, 8.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(203, 213, 225, 0.55)';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.arc(294, byPos, 4.6, 0, Math.PI * 2);
        ctx.moveTo(286, byPos);
        ctx.lineTo(302, byPos);
        ctx.moveTo(294, byPos - 8);
        ctx.lineTo(294, byPos + 8);
        ctx.stroke();
        // Galvanized blower duct feeding into tunnel
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(262, byPos - 5, 17, 10);
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1;
        ctx.strokeRect(262, byPos - 5, 17, 10);
      }
    }
  }

  // 4. Overhead Rotating Brushes & Gantry Arch(es) (L3+)
  const drawBrushCylinder = (cx: number, cy: number, r: number) => {
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.beginPath();
    ctx.arc(cx + 3, cy + 4, r, 0, Math.PI * 2);
    ctx.fill();
    const bg = ctx.createRadialGradient(cx - 4, cy - 4, 3, cx, cy, r);
    bg.addColorStop(0, '#0369a1');
    bg.addColorStop(0.55, '#0ea5e9');
    bg.addColorStop(1, '#bae6fd');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      ctx.strokeStyle = i % 3 === 0 ? '#f0f9ff' : i % 3 === 1 ? '#38bdf8' : '#0284c7';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 5, cy + Math.sin(a) * 5);
      ctx.lineTo(cx + Math.cos(a) * (r + 1.5), cy + Math.sin(a) * (r + 1.5));
      ctx.stroke();
    }
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(cx - 1, cy - 1, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  const drawGantryArch = (archX: number, archY: number, archW: number, archH: number) => {
    drawMultiLayerShadow(ctx, archX, archY, archW, archH, 8, 5, 10, 0.88);
    const archGrad = ctx.createLinearGradient(0, archY, 0, archY + archH);
    archGrad.addColorStop(0, '#38bdf8');
    archGrad.addColorStop(0.24, '#0284c7');
    archGrad.addColorStop(0.85, '#0369a1');
    archGrad.addColorStop(1, '#075985');
    ctx.fillStyle = archGrad;
    rrect(ctx, archX, archY, archW, archH, 8);
    ctx.fill();
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Brushed-steel side carriage housings
    const cw = Math.min(34, archW * 0.12);
    for (const cx of [archX, archX + archW - cw]) {
      const cg = ctx.createLinearGradient(cx, archY, cx + cw, archY + archH);
      cg.addColorStop(0, '#f1f5f9');
      cg.addColorStop(0.5, '#cbd5e1');
      cg.addColorStop(1, '#64748b');
      ctx.fillStyle = cg;
      rrect(ctx, cx, archY, cw, archH, 6);
      ctx.fill();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.3;
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.fillRect(archX + cw + 6, archY + 9, archW - (cw + 6) * 2, 3.5);
    ctx.fillRect(archX + cw + 6, archY + archH - 12, archW - (cw + 6) * 2, 2.5);
    // Center sensor housing
    ctx.fillStyle = '#e2e8f0';
    rrect(ctx, 148, archY + archH * 0.34, 44, archH * 0.32, 4);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    rrect(ctx, 156, archY + archH * 0.42, 28, archH * 0.16, 2);
    ctx.fill();
  };

  if (lvl >= 3) {
    // Horizontal top mop roller silhouette
    ctx.fillStyle = 'rgba(56, 189, 248, 0.55)';
    rrect(ctx, 118, 82, 104, 14, 6);
    ctx.fill();
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 1.3;
    for (let mx = 126; mx <= 214; mx += 8) {
      ctx.beginPath();
      ctx.moveTo(mx, 83);
      ctx.lineTo(mx, 95);
      ctx.stroke();
    }

    // Twin side rotating bristle brushes aligned with StationScene
    drawBrushCylinder(124, 142, 20);
    drawBrushCylinder(216, 142, 20);

    // L8 Flagship: Central architectural glass skylight roof deck spanning over wash tunnel
    if (lvl === 8) {
      ctx.save();
      ctx.fillStyle = 'rgba(186, 230, 253, 0.28)';
      rrect(ctx, 76, 22, 188, 184, 4);
      ctx.fill();
      // Brushed-aluminum glass roof skylight purlins
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2.6;
      for (const py of [24, 66, 108, 150, 192]) {
        ctx.beginPath();
        ctx.moveTo(76, py);
        ctx.lineTo(264, py);
        ctx.stroke();
      }
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(138, 22);
      ctx.lineTo(138, 204);
      ctx.moveTo(202, 22);
      ctx.lineTo(202, 204);
      ctx.stroke();
      drawGlassReflection(ctx, 76, 22, 188, 184, 0.18);
      ctx.restore();

      // North secondary pre-wash foam gantry arch (Twin-Arch Flagship)
      drawGantryArch(16, 36, 308, 34);
    }

    // Main blue-and-steel gantry brush arch
    const mainArchX = lvl >= 5 ? 16 : 38;
    const mainArchW = lvl >= 5 ? 308 : 264;
    drawGantryArch(mainArchX, 90, mainArchW, 50);
  }

  // L4+: Overhead stainless foam cannon sprayer pipe arch & mist nozzles
  if (lvl >= 4) {
    const pipeY = 140;
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(92, pipeY, 156, 5.5);
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1;
    ctx.strokeRect(92, pipeY, 156, 5.5);
    for (let nx = 104; nx <= 236; nx += 22) {
      ctx.fillStyle = '#d97706';
      ctx.fillRect(nx - 2, pipeY + 4.5, 4, 4);
      ctx.fillStyle = 'rgba(240, 249, 255, 0.44)';
      ctx.beginPath();
      ctx.moveTo(nx, pipeY + 8.5);
      ctx.lineTo(nx - 8, pipeY + 19);
      ctx.lineTo(nx + 8, pipeY + 19);
      ctx.closePath();
      ctx.fill();
    }
  }

  // L6+: High-power overhead air-dryer turbine nozzle bridge across tunnel exit
  if (lvl >= 6) {
    const drY = 170;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.3)';
    rrect(ctx, 76, drY + 4, 188, 18, 4);
    ctx.fill();
    const drGrad = ctx.createLinearGradient(0, drY, 0, drY + 18);
    drGrad.addColorStop(0, '#e2e8f0');
    drGrad.addColorStop(0.55, '#94a3b8');
    drGrad.addColorStop(1, '#475569');
    ctx.fillStyle = drGrad;
    rrect(ctx, 76, drY, 188, 18, 4);
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    // Three overhead turbine air-knife blower nozzles
    for (const nx of [116, 170, 224]) {
      ctx.fillStyle = '#1e293b';
      rrect(ctx, nx - 16, drY + 4, 32, 10, 3);
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(nx - 12, drY + 7.5, 24, 2.5);
    }
  }

  // 5. Entrance / Exit Portal Fascia Sign Progression
  if (lvl === 2) {
    drawFasciaSign(ctx, 72, 220, 196, 28, 6, '#0284c7', '#0369a1', '#bae6fd', 'OTO YIKAMA', 17, '#ffffff');
  } else if (lvl >= 3 && lvl <= 6) {
    const fX = lvl >= 5 ? 18 : 38;
    const fW = lvl >= 5 ? 304 : 264;
    const archEntranceShadow = ctx.createLinearGradient(0, 240, 0, 252);
    archEntranceShadow.addColorStop(0, 'rgba(15, 23, 42, 0.42)');
    archEntranceShadow.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = archEntranceShadow;
    ctx.fillRect(74, 240, 192, 12);
    drawFasciaSign(ctx, fX, 208, fW, 34, 7, '#0284c7', '#0369a1', '#bae6fd', 'OTO YIKAMA', 21, '#ffffff');
  } else {
    // L7-L8: Wide brushed-steel & sky-blue architectural exit portal arch
    const archEntranceShadow = ctx.createLinearGradient(0, 242, 0, 258);
    archEntranceShadow.addColorStop(0, 'rgba(15, 23, 42, 0.48)');
    archEntranceShadow.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = archEntranceShadow;
    ctx.fillRect(74, 242, 192, 16);
    // Steel portal header crown
    ctx.fillStyle = '#cbd5e1';
    rrect(ctx, 14, 202, 312, 10, 5);
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    drawFasciaSign(
      ctx,
      14,
      206,
      312,
      38,
      7,
      '#0284c7',
      '#0369a1',
      '#e0f2fe',
      lvl === 8 ? 'KÖPÜKLÜ OTO YIKAMA' : 'OTO YIKAMA',
      lvl === 8 ? 20 : 23,
      '#ffffff'
    );
  }

  // 6. Payment Kiosk (L4+) & Entry Safety Bollards (L7+)
  if (lvl >= 4) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.26)';
    rrect(ctx, 30, 253, 24, 19, 4);
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    rrect(ctx, 28, 250, 24, 19, 4);
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(30, 252, 20, 4);
    ctx.fillStyle = '#0f172a';
    rrect(ctx, 32, 258, 16, 8, 2);
    ctx.fill();
  }
  if (lvl >= 7) {
    drawBollard(ctx, 64, 260, '#f8fafc', '#0284c7', 5.2);
    drawBollard(ctx, 88, 260, '#0284c7', '#f8fafc', 5.2);
    drawBollard(ctx, 252, 260, '#0284c7', '#f8fafc', 5.2);
    drawBollard(ctx, 276, 260, '#f8fafc', '#0284c7', 5.2);
  }
}

function drawCarWashNight(ctx: CanvasRenderingContext2D, _w: number, _h: number, level = 4): void {
  const lvl = clampFacilityLevel(level);

  if (lvl === 1) {
    // Single practical pole worklight illuminating the open bay & hose reel
    drawRadialLightPool(ctx, 148, 144, 82, 68, 'rgba(240, 249, 255, 0.56)', 'rgba(186, 230, 253, 0.16)');
    drawRadialLightPool(ctx, 68, 134, 28, 24, 'rgba(254, 243, 199, 0.48)', 'rgba(253, 224, 130, 0.12)');
    return;
  }

  if (lvl === 2) {
    // Dual bulkhead wall lamps illuminating the splash-walled wet bay
    for (const wy of [90, 186]) {
      drawRadialLightPool(ctx, 170, wy, 92, 46, 'rgba(224, 242, 254, 0.56)', 'rgba(186, 230, 253, 0.18)');
    }
    return;
  }

  // L3-L8: North & South tunnel bay illumination clipped cleanly around overhead gantry arch
  ctx.save();
  ctx.beginPath();
  ctx.rect(58, 0, 224, 89);
  ctx.clip();
  drawRadialLightPool(
    ctx,
    170,
    54,
    84,
    46,
    lvl === 8 ? 'rgba(254, 243, 199, 0.58)' : 'rgba(224, 242, 254, 0.58)',
    'rgba(186, 230, 253, 0.18)'
  );
  if (lvl >= 5) {
    ctx.fillStyle = lvl === 8 ? 'rgba(254, 243, 199, 0.52)' : 'rgba(224, 242, 254, 0.45)';
    ctx.fillRect(65, 25, 10, 62);
    ctx.fillRect(265, 25, 10, 62);
  }
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.rect(58, 142, 224, 66);
  ctx.clip();
  drawRadialLightPool(
    ctx,
    170,
    174,
    92,
    46,
    lvl === 8 ? 'rgba(254, 243, 199, 0.66)' : 'rgba(240, 249, 255, 0.66)',
    'rgba(186, 230, 253, 0.22)'
  );
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.fillRect(136, 146, 68, 56);
  if (lvl >= 5) {
    ctx.fillStyle = lvl === 8 ? 'rgba(254, 243, 199, 0.52)' : 'rgba(224, 242, 254, 0.45)';
    ctx.fillRect(65, 146, 10, 58);
    ctx.fillRect(265, 146, 10, 58);
  }
  ctx.restore();

  // L8 Flagship: Warm interior architectural tunnel glow shining up through glass skylight roof
  if (lvl === 8) {
    drawRadialLightPool(ctx, 170, 118, 96, 86, 'rgba(254, 240, 188, 0.46)', 'rgba(253, 224, 130, 0.14)');
    ctx.fillStyle = 'rgba(254, 243, 199, 0.24)';
    rrect(ctx, 78, 72, 184, 18, 2);
    ctx.fill();
    rrect(ctx, 78, 144, 184, 26, 2);
    ctx.fill();
  }

  // South exit bay light spill pouring onto apron
  drawRadialLightPool(
    ctx,
    170,
    258,
    78 + lvl * 3.5,
    38,
    lvl === 8 ? 'rgba(254, 243, 199, 0.68)' : 'rgba(240, 249, 255, 0.62)',
    'rgba(254, 249, 224, 0.22)'
  );

  // Backlit fascia beam wash
  ctx.fillStyle = lvl === 8 ? 'rgba(254, 243, 199, 0.2)' : 'rgba(224, 242, 254, 0.15)';
  rrect(ctx, lvl >= 5 ? 24 : 44, 208, lvl >= 5 ? 292 : 252, 32, 6);
  ctx.fill();

  // Payment kiosk screen glow (L4+)
  if (lvl >= 4) {
    ctx.fillStyle = 'rgba(186, 230, 253, 0.84)';
    rrect(ctx, 33, 259, 14, 6, 1.5);
    ctx.fill();
  }
}

function drawTireDay(ctx: CanvasRenderingContext2D, w: number, h: number, level = 4): void {
  const lvl = clampFacilityLevel(level);

  // 1. Concrete workshop service apron (expands with workshop scale)
  const apX = lvl <= 2 ? 32 : lvl <= 4 ? 18 : 12;
  const apY = lvl <= 4 ? 196 : 212;
  const apW = w - apX * 2 - 2;
  const apH = h - apY - 14;

  // Ground pad beneath early small garage (L1-L4) so parcel stays neat & architectural
  if (lvl <= 4) {
    const padX = lvl === 1 ? 42 : lvl === 2 ? 26 : 16;
    const padY = 26;
    const padW = w - padX * 2 - 2;
    const padH = h - padY - 14;
    drawMultiLayerShadow(ctx, padX, padY, padW, padH, 10, 4, 5, 0.58);
    const baseGrad = ctx.createLinearGradient(padX, padY, padX, padY + padH);
    baseGrad.addColorStop(0, '#dde3ea');
    baseGrad.addColorStop(1, '#c7d0dc');
    ctx.fillStyle = baseGrad;
    rrect(ctx, padX, padY, padW, padH, 10);
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    drawGravelTexture(ctx, padX + 4, padY + 4, padW - 8, padH - 8, 6100 + lvl, 200, [
      'rgba(255, 255, 255, 0.22)',
      'rgba(100, 116, 139, 0.2)',
    ]);
  } else {
    drawMultiLayerShadow(ctx, apX, apY, apW, apH, 10, 4, 5, 0.65);
    const apGrad = ctx.createLinearGradient(apX, apY, apX, apY + apH);
    apGrad.addColorStop(0, '#dde3ea');
    apGrad.addColorStop(1, '#c7d0dc');
    ctx.fillStyle = apGrad;
    rrect(ctx, apX, apY, apW, apH, 10);
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    drawGravelTexture(ctx, apX + 4, apY + 4, apW - 8, apH - 8, 6100 + lvl, 220, [
      'rgba(255, 255, 255, 0.22)',
      'rgba(100, 116, 139, 0.2)',
    ]);
  }

  // Concrete apron expansion joints
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.35)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(140, apY + 30);
  ctx.lineTo(140, h - 16);
  ctx.moveTo(256, apY + 30);
  ctx.lineTo(256, h - 16);
  ctx.stroke();

  // 2. Workshop roof bounds per level
  const rx = lvl === 1 ? 74 : lvl <= 3 ? 46 : lvl === 4 ? 50 : 16;
  const ry = lvl <= 2 ? 38 : lvl <= 4 ? 32 : 16;
  const rw = lvl === 1 ? 192 : lvl <= 3 ? 210 : lvl === 4 ? 208 : 256;
  const rh = lvl <= 2 ? 136 : lvl <= 4 ? 148 : 174;
  const bayY = lvl <= 4 ? 196 : 216;
  const bayH = lvl <= 4 ? 34 : 36;

  // Main building directional shadow
  drawMultiLayerShadow(ctx, rx, ry, rw, rh + bayH + 16, 9, 9, 11, lvl >= 5 ? 1.0 : 0.85);

  // L4: External blue/steel air-compressor tank & hose cabinet on left side utility pad
  if (lvl === 4) {
    drawAirCompressor(ctx, 16, 92, 30, 100);
  }

  // Helper to draw an open service bay with epoxy floor & hydraulic twin-post lift
  const drawServiceBay = (bx: number, bw: number, by: number, bh: number, yellowPosts: boolean) => {
    ctx.fillStyle = '#334155';
    ctx.fillRect(bx - 3, by, bw + 6, bh);

    const epoxyGrad = ctx.createLinearGradient(bx, by, bx, by + bh);
    epoxyGrad.addColorStop(0, '#3e4c5e');
    epoxyGrad.addColorStop(0.55, '#59697d');
    epoxyGrad.addColorStop(1, '#6b7c90');
    ctx.fillStyle = epoxyGrad;
    ctx.fillRect(bx, by, bw, bh);

    ctx.strokeStyle = 'rgba(203, 213, 225, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(bx + bw * 0.5, by);
    ctx.lineTo(bx + bw * 0.5, by + bh);
    ctx.moveTo(bx, by + bh * 0.55);
    ctx.lineTo(bx + bw, by + bh * 0.55);
    ctx.stroke();

    // Hydraulic twin-post lift columns & angled arms
    const postLeft = bx + 11;
    const postRight = bx + bw - 17;
    ctx.fillStyle = yellowPosts ? '#ca8a04' : '#1e293b';
    ctx.fillRect(postLeft, by + 11, 6, 15);
    ctx.fillRect(postRight, by + 11, 6, 15);
    ctx.fillStyle = yellowPosts ? '#facc15' : '#d97706';
    ctx.fillRect(postLeft + 1, by + 13, 4, 11);
    ctx.fillRect(postRight + 1, by + 13, 4, 11);

    ctx.strokeStyle = yellowPosts ? '#fde047' : '#cbd5e1';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(postLeft + 6, by + 15);
    ctx.lineTo(bx + 34, by + 11);
    ctx.moveTo(postLeft + 6, by + 23);
    ctx.lineTo(bx + 34, by + 28);
    ctx.moveTo(postRight, by + 15);
    ctx.lineTo(bx + bw - 34, by + 11);
    ctx.moveTo(postRight, by + 23);
    ctx.lineTo(bx + bw - 34, by + 28);
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    for (const [px, py] of [
      [bx + 34, by + 11],
      [bx + 34, by + 28],
      [bx + bw - 34, by + 11],
      [bx + bw - 34, by + 28],
    ]) {
      ctx.beginPath();
      ctx.arc(px, py, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    const lintelShadow = ctx.createLinearGradient(0, by, 0, by + 14);
    lintelShadow.addColorStop(0, 'rgba(15, 23, 42, 0.62)');
    lintelShadow.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = lintelShadow;
    ctx.fillRect(bx, by, bw, 14);

    // Yellow & black diagonal safety chevron threshold striping
    const chY = by + bh;
    const chH = 8;
    ctx.save();
    ctx.beginPath();
    ctx.rect(bx - 1, chY, bw + 2, chH);
    ctx.clip();
    ctx.fillStyle = '#eab308';
    ctx.fillRect(bx - 1, chY, bw + 2, chH);
    ctx.fillStyle = '#1e293b';
    for (let sx = bx - 10; sx < bx + bw + 12; sx += 14) {
      ctx.beginPath();
      ctx.moveTo(sx, chY);
      ctx.lineTo(sx + 7, chY);
      ctx.lineTo(sx + 1, chY + chH);
      ctx.lineTo(sx - 6, chY + chH);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx - 1, chY, bw + 2, chH);
  };

  // 3. Service Bay Door / Lift Progression
  if (lvl <= 2) {
    // L1-L2: Small single-bay garage cabin with dark ribbed roll-up door
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(rx, bayY, rw, bayH);
    const doorW = 104;
    const doorX = Math.round(rx + (rw - doorW) / 2);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(doorX - 3, bayY, doorW + 6, bayH);
    const rollGrad = ctx.createLinearGradient(doorX, bayY, doorX, bayY + bayH);
    rollGrad.addColorStop(0, '#334155');
    rollGrad.addColorStop(0.5, '#475569');
    rollGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = rollGrad;
    ctx.fillRect(doorX, bayY + 2, doorW, bayH - 4);
    // Horizontal roll-up shutter slats
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.lineWidth = 1.2;
    for (let sy = bayY + 7; sy < bayY + bayH - 3; sy += 5) {
      ctx.beginPath();
      ctx.moveTo(doorX, sy);
      ctx.lineTo(doorX + doorW, sy);
      ctx.stroke();
    }
    // Bottom rubber door weatherstrip & metal pull handle
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(doorX + doorW / 2 - 8, bayY + bayH - 8, 16, 2.5);
  } else if (lvl <= 5) {
    // L3-L5: Open single bay with yellow-steel hydraulic lift + yellow/black jack bay apron markings
    const bayW = lvl === 5 ? 142 : 120;
    const bayX = Math.round(rx + (rw - bayW) / 2);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(rx, bayY, rw, bayH);
    drawServiceBay(bayX, bayW, bayY, bayH, true);

    // Crisp yellow/black painted jack-bay alignment lines extending onto concrete apron
    const markY = bayY + bayH + 10;
    const markH = Math.min(34, h - markY - 22);
    if (markH > 10) {
      ctx.strokeStyle = '#eab308';
      ctx.lineWidth = 2.6;
      ctx.setLineDash([7, 4]);
      ctx.strokeRect(bayX + 6, markY, bayW - 12, markH);
      ctx.setLineDash([]);
      // Center lift alignment cross
      const cx = bayX + bayW * 0.5;
      const cy = markY + markH * 0.5;
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - 10, cy);
      ctx.lineTo(cx + 10, cy);
      ctx.moveTo(cx, cy - 6);
      ctx.lineTo(cx, cy + 6);
      ctx.stroke();
    }
  } else {
    // L6-L8: Twin parallel hydraulic service bays + apron parallel alignment markings
    drawServiceBay(30, 100, bayY, bayH, false);
    drawServiceBay(148, 100, bayY, bayH, false);

    // Parallel bay alignment guide stripes on concrete apron
    ctx.strokeStyle = 'rgba(234, 179, 8, 0.72)';
    ctx.lineWidth = 2.2;
    for (const bx of [30, 148]) {
      ctx.beginPath();
      ctx.moveTo(bx + 8, bayY + bayH + 10);
      ctx.lineTo(bx + 8, bayY + bayH + 22);
      ctx.moveTo(bx + 92, bayY + bayH + 10);
      ctx.lineTo(bx + 92, bayY + bayH + 22);
      ctx.stroke();
    }

    // Masonry bay pillars
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(16, bayY, 12, bayH);
    ctx.fillRect(132, bayY, 14, bayH);
    ctx.fillRect(250, bayY, 14, bayH);

    // Side personnel door + red rolling mechanic tool chest station (L6+)
    ctx.fillStyle = '#475569';
    ctx.fillRect(274, 218, 34, 8);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(277, 220, 28, 4);

    const tcX = 272;
    const tcY = 229;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.26)';
    rrect(ctx, tcX + 3, tcY + 4, 38, 25, 3);
    ctx.fill();
    const cabGrad = ctx.createLinearGradient(tcX, tcY, tcX, tcY + 25);
    cabGrad.addColorStop(0, '#ef4444');
    cabGrad.addColorStop(1, '#b91c1c');
    ctx.fillStyle = cabGrad;
    rrect(ctx, tcX, tcY, 38, 25, 3);
    ctx.fill();
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.fillStyle = '#1e293b';
    rrect(ctx, tcX + 3, tcY + 3, 28, 15, 2);
    ctx.fill();
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(tcX + 33, tcY + 4, 3, 17);
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(tcX + 8, tcY + 13);
    ctx.lineTo(tcX + 20, tcY + 7);
    ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(tcX + 5, tcY + 20.5, 24, 2);
  }

  // L7-L8: Yellow safety bollards flanking all 3 service bay pillars
  if (lvl >= 7) {
    drawBollard(ctx, 22, 265, '#eab308', '#1e293b', 5.2);
    drawBollard(ctx, 139, 265, '#eab308', '#1e293b', 5.2);
    drawBollard(ctx, 257, 265, '#eab308', '#1e293b', 5.2);
  }

  // 4. Outdoor Stacked Black Rubber Tire Rack along east side wall (L2+)
  if (lvl >= 2) {
    const rackX = lvl <= 4 ? 260 : 268;
    const rackY = lvl <= 4 ? 36 : 20;
    const rackW = 52;
    const rackH = lvl <= 4 ? 142 : 166;
    ctx.fillStyle = '#cfd7e2';
    rrect(ctx, rackX, rackY, rackW, rackH, 6);
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = '#475569';
    ctx.fillRect(rackX + 10, rackY + 8, 3, rackH - 16);
    ctx.fillRect(rackX + rackW - 13, rackY + 8, 3, rackH - 16);

    const tireCount = lvl <= 4 ? 4 : 5;
    for (let i = 0; i < tireCount; i++) {
      const tcx = rackX + rackW / 2;
      const tcy = rackY + 23 + i * 30;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
      ctx.beginPath();
      ctx.arc(tcx + 2.5, tcy + 3, 13.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(tcx, tcy, 12.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(tcx, tcy, 11, 0, Math.PI * 2);
      ctx.stroke();
      const rimGrad = ctx.createRadialGradient(tcx - 2, tcy - 2, 1, tcx, tcy, 7.4);
      rimGrad.addColorStop(0, '#f8fafc');
      rimGrad.addColorStop(0.65, '#cbd5e1');
      rimGrad.addColorStop(1, '#64748b');
      ctx.fillStyle = rimGrad;
      ctx.beginPath();
      ctx.arc(tcx, tcy, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.2;
      for (let s = 0; s < 5; s++) {
        const a = (s / 5) * Math.PI * 2 + i * 0.3;
        ctx.beginPath();
        ctx.moveTo(tcx + Math.cos(a) * 2, tcy + Math.sin(a) * 2);
        ctx.lineTo(tcx + Math.cos(a) * 6.4, tcy + Math.sin(a) * 6.4);
        ctx.stroke();
      }
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.arc(tcx, tcy, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Covered steel lean-to shelter purlins over tire rack (L4+)
    if (lvl >= 4) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
      ctx.fillRect(rackX + 2, rackY + 2, 8, rackH - 4);
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2.4;
      for (const py of [rackY + 8, rackY + rackH * 0.38, rackY + rackH * 0.68, rackY + rackH - 8]) {
        ctx.beginPath();
        ctx.moveTo(rackX - 2, py);
        ctx.lineTo(rackX + rackW, py);
        ctx.stroke();
      }
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(rackX + rackW - 2, rackY + 4);
      ctx.lineTo(rackX + rackW - 2, rackY + rackH - 4);
      ctx.stroke();
    }
  }

  // 5. Standing-Seam Brushed Zinc/Steel Workshop Roof
  ctx.save();
  rrect(ctx, rx, ry, rw, rh, 8);
  ctx.clip();

  const northGrad = ctx.createLinearGradient(rx, ry, rx, ry + rh * 0.5);
  northGrad.addColorStop(0, '#eef3f8');
  northGrad.addColorStop(1, '#d3dde8');
  ctx.fillStyle = northGrad;
  ctx.fillRect(rx, ry, rw, rh * 0.5);

  const southGrad = ctx.createLinearGradient(rx, ry + rh * 0.5, rx, ry + rh);
  southGrad.addColorStop(0, '#cbd5e1');
  southGrad.addColorStop(1, '#aebac9');
  ctx.fillStyle = southGrad;
  ctx.fillRect(rx, ry + rh * 0.5, rw, rh * 0.5);

  for (let sx = rx + 14; sx < rx + rw - 8; sx += 16) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.fillRect(sx, ry, 5, rh);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.fillRect(sx - 1, ry + 4, 1.5, rh - 8);
    ctx.fillStyle = 'rgba(51, 65, 85, 0.34)';
    ctx.fillRect(sx + 0.5, ry + 4, 1.8, rh - 8);
  }

  const ridgeY = ry + rh * 0.5;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
  ctx.fillRect(rx, ridgeY + 3, rw, 5);
  const ridgeGrad = ctx.createLinearGradient(0, ridgeY - 4, 0, ridgeY + 4);
  ridgeGrad.addColorStop(0, '#f8fafc');
  ridgeGrad.addColorStop(0.5, '#dbe3ec');
  ridgeGrad.addColorStop(1, '#94a3b8');
  ctx.fillStyle = ridgeGrad;
  ctx.fillRect(rx, ridgeY - 4, rw, 8);
  ctx.restore();

  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 2;
  rrect(ctx, rx, ry, rw, rh, 8);
  ctx.stroke();

  // Rooftop Mechanicals & Skylights Progression
  if (lvl >= 5) {
    // Twin galvanized rooftop exhaust vent stacks with rain caps (L5-L7) or central twin vents (L8)
    const ventPositions: [number, number][] =
      lvl === 8
        ? [
            [132, 118],
            [132, 146],
          ]
        : [
            [62, 138],
            [102, 138],
          ];
    for (const [vx, vy] of ventPositions) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
      ctx.beginPath();
      ctx.arc(vx + 3.5, vy + 4.5, 11.5, 0, Math.PI * 2);
      ctx.fill();
      const capGrad = ctx.createRadialGradient(vx - 3, vy - 3, 1.5, vx, vy, 11);
      capGrad.addColorStop(0, '#f8fafc');
      capGrad.addColorStop(0.6, '#cbd5e1');
      capGrad.addColorStop(1, '#64748b');
      ctx.fillStyle = capGrad;
      ctx.beginPath();
      ctx.arc(vx, vy, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.arc(vx, vy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Pneumatic compressor extraction housing on roof (L5-L7)
  if (lvl >= 5 && lvl <= 7) {
    const cx = 176;
    const cy = 122;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.26)';
    rrect(ctx, cx + 4, cy + 5, 66, 38, 4);
    ctx.fill();
    const compGrad = ctx.createLinearGradient(cx, cy, cx + 66, cy + 38);
    compGrad.addColorStop(0, '#e2e8f0');
    compGrad.addColorStop(1, '#94a3b8');
    ctx.fillStyle = compGrad;
    rrect(ctx, cx, cy, 66, 38, 4);
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    // Blue compressor accent cylinder peeking inside louver housing
    ctx.fillStyle = '#0284c7';
    rrect(ctx, cx + 6, cy + 8, 16, 22, 4);
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.3;
    for (let lx = cx + 28; lx < cx + 60; lx += 7) {
      ctx.beginPath();
      ctx.moveTo(lx, cy + 7);
      ctx.lineTo(lx, cy + 31);
      ctx.stroke();
    }
  }

  // L7: North industrial 5-pane skylight strip
  if (lvl === 7) {
    drawSkylight(ctx, 42, 34, 204, 34, 5);
  }

  // L8 Flagship: Twin industrial skylights + Rooftop HVAC condenser unit
  if (lvl === 8) {
    drawSkylight(ctx, 36, 32, 214, 34, 5);
    drawHvacUnit(ctx, 32, 114, 70, 42);
    drawSkylight(ctx, 154, 116, 100, 38, 3);
  }

  // 6. Architectural Fascia Sign + L7/L8 Digital Alignment/Diagnostics Signboard
  if (lvl <= 4) {
    drawFasciaSign(
      ctx,
      rx - 2,
      166,
      rw + 4,
      32,
      6,
      '#f59e0b',
      '#d97706',
      '#1e293b',
      lvl === 1 ? 'LASTİK' : 'LASTİK & BAKIM',
      lvl === 1 ? 19 : 18,
      '#ffffff'
    );
  } else if (lvl <= 7) {
    const fW = lvl >= 7 ? 248 : 308;
    drawFasciaSign(
      ctx,
      14,
      182,
      fW,
      38,
      7,
      '#f59e0b',
      '#d97706',
      '#1e293b',
      'LASTİK & BAKIM',
      lvl >= 7 ? 20 : 22,
      '#ffffff'
    );
    if (lvl === 7) {
      // Digital alignment/diagnostics signboard integrated cleanly on right facade
      drawDiagnosticsSign(ctx, 266, 184, 56, 34);
    }
  } else {
    // L8 Flagship: Crisp brushed-steel crowned fascia + digital alignment diagnostics signboard
    const steelCrown = ctx.createLinearGradient(12, 175, 12, 188);
    steelCrown.addColorStop(0, '#f8fafc');
    steelCrown.addColorStop(0.55, '#cbd5e1');
    steelCrown.addColorStop(1, '#64748b');
    ctx.fillStyle = steelCrown;
    rrect(ctx, 12, 176, 314, 12, 5);
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    drawFasciaSign(ctx, 12, 182, 250, 38, 7, '#f59e0b', '#b45309', '#0f172a', 'LASTİK & OTO BAKIM', 19, '#ffffff');
    drawDiagnosticsSign(ctx, 266, 184, 58, 34);
  }
}

function drawTireNight(ctx: CanvasRenderingContext2D, _w: number, _h: number, level = 4): void {
  const lvl = clampFacilityLevel(level);

  if (lvl <= 2) {
    // Modest warm lamp over dark roll-up garage door + narrow slit glow under door
    const cx = lvl === 1 ? 170 : 151;
    drawRadialLightPool(ctx, cx, 214, 62, 34, 'rgba(255, 238, 192, 0.54)', 'rgba(251, 191, 36, 0.16)');
    ctx.fillStyle = 'rgba(255, 243, 199, 0.72)';
    ctx.fillRect(cx - 48, 228, 96, 3);
    if (lvl === 2) {
      drawRadialLightPool(ctx, 286, 110, 36, 52, 'rgba(254, 243, 199, 0.34)', 'rgba(251, 191, 36, 0.1)');
    }
    return;
  }

  if (lvl <= 5) {
    // Single open hydraulic bay warm amber floodlight
    const cx = lvl === 5 ? 144 : lvl === 4 ? 154 : 151;
    const bw = lvl === 5 ? 136 : 114;
    const by = lvl === 5 ? 220 : 200;
    drawRadialLightPool(ctx, cx, by + 34, 86, 48, 'rgba(255, 238, 192, 0.72)', 'rgba(251, 191, 36, 0.22)');
    const bayGrad = ctx.createLinearGradient(0, by, 0, by + 32);
    bayGrad.addColorStop(0, 'rgba(255, 236, 185, 0.45)');
    bayGrad.addColorStop(0.5, 'rgba(255, 244, 208, 0.76)');
    bayGrad.addColorStop(1, 'rgba(255, 242, 200, 0.52)');
    ctx.fillStyle = bayGrad;
    ctx.fillRect(cx - bw / 2, by, bw, 30);
    // Backlit fascia warmth
    ctx.fillStyle = 'rgba(254, 243, 199, 0.14)';
    rrect(ctx, lvl === 5 ? 20 : 52, lvl === 5 ? 184 : 168, lvl === 5 ? 292 : 196, 28, 5);
    ctx.fill();
    return;
  }

  // L6-L8: Dual warm amber-white workshop bay floodlights pouring onto apron
  for (const bx of [80, 198]) {
    drawRadialLightPool(
      ctx,
      bx,
      254,
      lvl === 8 ? 86 : 78,
      lvl === 8 ? 52 : 48,
      lvl === 8 ? 'rgba(255, 242, 198, 0.8)' : 'rgba(255, 238, 192, 0.72)',
      'rgba(251, 191, 36, 0.24)'
    );
    const bayGrad = ctx.createLinearGradient(0, 218, 0, 252);
    bayGrad.addColorStop(0, 'rgba(255, 236, 185, 0.48)');
    bayGrad.addColorStop(0.4, 'rgba(255, 244, 208, 0.78)');
    bayGrad.addColorStop(1, 'rgba(255, 242, 200, 0.58)');
    ctx.fillStyle = bayGrad;
    ctx.fillRect(bx - 48, 220, 96, 32);

    ctx.fillStyle = 'rgba(30, 41, 59, 0.36)';
    ctx.fillRect(bx - 39, 229, 6, 14);
    ctx.fillRect(bx + 33, 229, 6, 14);
  }

  // Rooftop skylight glow(s) (L7 single north skylight, L8 twin skylights)
  if (lvl === 7) {
    drawRadialLightPool(ctx, 144, 51, 114, 26, 'rgba(254, 240, 188, 0.42)', 'rgba(251, 191, 36, 0.12)');
    ctx.fillStyle = 'rgba(255, 243, 199, 0.74)';
    rrect(ctx, 46, 38, 196, 26, 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(51, 65, 85, 0.42)';
    for (let i = 1; i < 5; i++) {
      ctx.fillRect(46 + (196 / 5) * i - 1.5, 38, 3, 26);
    }
  } else if (lvl === 8) {
    drawRadialLightPool(ctx, 143, 49, 120, 28, 'rgba(254, 240, 188, 0.48)', 'rgba(251, 191, 36, 0.14)');
    ctx.fillStyle = 'rgba(255, 243, 199, 0.78)';
    rrect(ctx, 40, 36, 206, 26, 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(51, 65, 85, 0.42)';
    for (let i = 1; i < 5; i++) {
      ctx.fillRect(40 + (206 / 5) * i - 1.5, 36, 3, 26);
    }
    // Second south roof skylight glow
    drawRadialLightPool(ctx, 204, 135, 64, 26, 'rgba(254, 240, 188, 0.46)', 'rgba(251, 191, 36, 0.14)');
    ctx.fillStyle = 'rgba(255, 243, 199, 0.76)';
    rrect(ctx, 158, 120, 92, 30, 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(51, 65, 85, 0.42)';
    for (let i = 1; i < 3; i++) {
      ctx.fillRect(158 + (92 / 3) * i - 1.5, 120, 3, 30);
    }
  }

  // Digital alignment/diagnostics board crisp readout glow (L7-L8)
  if (lvl >= 7) {
    drawRadialLightPool(ctx, 294, 201, 32, 22, 'rgba(16, 185, 129, 0.34)', 'rgba(251, 191, 36, 0.1)');
    ctx.fillStyle = 'rgba(52, 211, 153, 0.82)';
    rrect(ctx, 273, 190, 18, 4, 1.5);
    ctx.fill();
    rrect(ctx, 298, 190, 18, 4, 1.5);
    ctx.fill();
    ctx.fillStyle = 'rgba(251, 191, 36, 0.85)';
    rrect(ctx, 273, 208, 16, 4, 1.5);
    ctx.fill();
  }

  // Subtle practical backlit wash on amber fascia
  ctx.fillStyle = lvl === 8 ? 'rgba(254, 243, 199, 0.2)' : 'rgba(254, 243, 199, 0.14)';
  rrect(ctx, 18, 184, lvl >= 7 ? 240 : 292, 32, 6);
  ctx.fill();

  // Warm side worklamp spill near red mechanic tool chest
  drawRadialLightPool(ctx, 290, 240, 38, 26, 'rgba(254, 243, 199, 0.5)', 'rgba(251, 191, 36, 0.14)');
}

function drawEvDay(ctx: CanvasRenderingContext2D, w: number, h: number, level = 4): void {
  const lvl = clampFacilityLevel(level);
  const px = lvl <= 2 ? 22 : 12;
  const py = lvl <= 2 ? 22 : 14;
  const pw = w - px * 2 - 2;
  const ph = h - py - 16;

  // 1. Concrete pad (L1-L5) evolving into large-format stone paver charging plaza (L6-L8)
  drawMultiLayerShadow(ctx, px, py, pw, ph, 12, 6, 7, 0.72);
  const plazaGrad = ctx.createLinearGradient(px, py, px + pw, py + ph);
  if (lvl <= 2) {
    plazaGrad.addColorStop(0, '#e3e8ee');
    plazaGrad.addColorStop(1, '#ccd4df');
  } else {
    plazaGrad.addColorStop(0, '#eef2f6');
    plazaGrad.addColorStop(0.7, '#dce3ec');
    plazaGrad.addColorStop(1, '#cfd7e3');
  }
  ctx.fillStyle = plazaGrad;
  rrect(ctx, px, py, pw, ph, 12);
  ctx.fill();

  ctx.save();
  rrect(ctx, px, py, pw, ph, 12);
  ctx.clip();

  if (lvl <= 2) {
    // Bare concrete expansion joints & fine aggregate texture
    drawGravelTexture(ctx, px + 4, py + 4, pw - 8, ph - 40, 7010 + lvl, 220, [
      'rgba(255, 255, 255, 0.24)',
      'rgba(100, 116, 139, 0.2)',
    ]);
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.34)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(170, py);
    ctx.lineTo(170, py + ph - 34);
    ctx.moveTo(px, 134);
    ctx.lineTo(px + pw, 134);
    ctx.stroke();
  } else {
    // Architectural stone paver grid
    ctx.strokeStyle = lvl >= 6 ? 'rgba(148, 163, 184, 0.42)' : 'rgba(148, 163, 184, 0.32)';
    ctx.lineWidth = 1;
    for (let gx = px + 28; gx < px + pw; gx += 28) {
      ctx.beginPath();
      ctx.moveTo(gx, py);
      ctx.lineTo(gx, py + ph - 32);
      ctx.stroke();
    }
    for (let gy = py + 28; gy < py + ph - 30; gy += 28) {
      ctx.beginPath();
      ctx.moveTo(px, gy);
      ctx.lineTo(px + pw, gy);
      ctx.stroke();
    }
  }

  // Dark asphalt drive-in threshold along south apron edge
  const aspY = py + ph - 34;
  const aspGrad = ctx.createLinearGradient(0, aspY, 0, py + ph);
  aspGrad.addColorStop(0, '#4b5563');
  aspGrad.addColorStop(1, '#374151');
  ctx.fillStyle = aspGrad;
  ctx.fillRect(px, aspY, pw, 34);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(px, aspY - 3, pw, 4);
  ctx.fillStyle = 'rgba(248, 250, 252, 0.72)';
  ctx.fillRect(166, aspY + 8, 6, 18);
  ctx.fillRect(62, aspY + 8, 4, 18);
  ctx.fillRect(274, aspY + 8, 4, 18);
  ctx.restore();

  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.6;
  rrect(ctx, px, py, pw, ph, 12);
  ctx.stroke();

  // 2. EV Charging Bays aligned with evSlots (cx = 113 & 227)
  if (lvl === 1) {
    // L1: Bare concrete bay outline only (no painted emerald stripes or wheel stops yet)
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([6, 4]);
    rrect(ctx, 113 - 46, 144, 92, 98, 6);
    ctx.stroke();
    ctx.setLineDash([]);
  } else {
    // L2+: Crisp emerald-green painted EV bay ground stripes, wheel stops & EV lightning marks
    const bays = lvl >= 4 ? [113, 227] : [113];
    for (const cx of bays) {
      const bw = 92;
      const bh = 104;
      const bx = cx - bw / 2;
      const by = 140;

      ctx.fillStyle = 'rgba(5, 150, 105, 0.16)';
      rrect(ctx, bx, by, bw, bh, 8);
      ctx.fill();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      rrect(ctx, bx, by, bw, bh, 8);
      ctx.stroke();

      ctx.strokeStyle = '#059669';
      ctx.lineWidth = 1.8;
      rrect(ctx, bx + 4, by + 4, bw - 8, bh - 8, 5);
      ctx.stroke();

      // Beveled rubber & white-striped wheel stop
      const wsX = cx - 28;
      const wsY = 166;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
      rrect(ctx, wsX + 2, wsY + 2.5, 56, 8, 3);
      ctx.fill();
      ctx.fillStyle = '#1e293b';
      rrect(ctx, wsX, wsY, 56, 8, 3);
      ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(wsX + 8, wsY + 1.5, 12, 5);
      ctx.fillRect(wsX + 36, wsY + 1.5, 12, 5);

      // Clean geometric EV lightning-plug pavement marking
      const ey = 210;
      ctx.strokeStyle = 'rgba(5, 150, 105, 0.74)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(cx, ey, 19, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#059669';
      ctx.beginPath();
      ctx.moveTo(cx + 3, ey - 13);
      ctx.lineTo(cx - 9, ey + 1.5);
      ctx.lineTo(cx - 0.5, ey + 1.5);
      ctx.lineTo(cx - 3, ey + 13);
      ctx.lineTo(cx + 9, ey - 1.5);
      ctx.lineTo(cx + 0.5, ey - 1.5);
      ctx.closePath();
      ctx.fill();
    }

    // L2-L3: Subtle dashed future-expansion bay on right half
    if (lvl <= 3) {
      ctx.strokeStyle = 'rgba(100, 116, 139, 0.35)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([6, 4]);
      rrect(ctx, 227 - 44, 144, 88, 96, 6);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  // 3. L7-L8: Landscaped planter box, warm cedar wooden-slat driver waiting bench & bollards
  if (lvl >= 7) {
    // Left landscaped stone planter island with sculpted green shrubs
    const ix = 20;
    const iy = 144;
    const iw = 34;
    const ih = 96;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.18)';
    rrect(ctx, ix + 3, iy + 4, iw, ih, 12);
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    rrect(ctx, ix, iy, iw, ih, 12);
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#4c3b2e';
    rrect(ctx, ix + 4, iy + 4, iw - 8, ih - 8, 9);
    ctx.fill();
    drawShrub(ctx, ix + iw / 2, iy + 27, 11.5, 7101);
    drawShrub(ctx, ix + iw / 2, iy + 68, 12, 7102);

    // Right side: compact planter + warm cedar wooden-slat driver waiting bench
    const bx = 288;
    const by = 144;
    const bw = 28;
    const bh = 58;
    // Bench shadow & steel legs
    ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
    rrect(ctx, bx + 3, by + 4, bw, bh, 4);
    ctx.fill();
    ctx.fillStyle = '#334155';
    ctx.fillRect(bx + 2, by + 6, bw - 4, 4);
    ctx.fillRect(bx + 2, by + bh - 10, bw - 4, 4);
    // Warm cedar timber slats
    const slatW = 5.5;
    for (let sx = bx + 2; sx < bx + bw - 3; sx += slatW + 1.5) {
      ctx.fillStyle = '#c48a52';
      rrect(ctx, sx, by, slatW, bh, 1.5);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 246, 224, 0.28)';
      ctx.fillRect(sx + 0.8, by + 1, 1.4, bh - 2);
      ctx.strokeStyle = '#7c4a21';
      ctx.lineWidth = 0.8;
      ctx.strokeRect(sx, by, slatW, bh);
    }

    // Small landscaped shrub planter below bench
    ctx.fillStyle = '#e2e8f0';
    rrect(ctx, 286, 208, 32, 32, 8);
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#4c3b2e';
    rrect(ctx, 290, 212, 24, 24, 6);
    ctx.fill();
    drawShrub(ctx, 302, 224, 10.5, 7103);

    // Entry safety bollards flanking the plaza
    drawBollard(ctx, 56, 248, '#f8fafc', '#059669', 4.8);
    drawBollard(ctx, 284, 248, '#f8fafc', '#059669', 4.8);
  }

  // L8 Flagship: Architectural tempered-glass windbreak screens framing outer plaza flanks
  if (lvl === 8) {
    for (const gx of [16, 319]) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
      ctx.fillRect(gx + 3, 140, 6, 102);
      ctx.fillStyle = 'rgba(186, 230, 253, 0.62)';
      rrect(ctx, gx, 138, 6, 102, 2);
      ctx.fill();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      // Steel glass clamp posts
      ctx.fillStyle = '#1e293b';
      for (const pyPost of [140, 174, 208, 236]) {
        ctx.fillRect(gx - 1, pyPost, 8, 4);
      }
    }
  }

  // 4. Sleek White-and-Emerald DC Ultra-Fast Charging Pedestal(s)
  // L1-L3: 1 pedestal at cx=113; L4-L8: 2 pedestals at cx=113 & cx=227 + coiled heavy charging cables
  const pedCenters = lvl >= 4 ? [113, 227] : [113];
  for (const cx of pedCenters) {
    const pedW = 48;
    const pedH = 26;
    const pedX = cx - pedW / 2;
    const pedY = 132;

    // Protective brushed-steel crash hoops
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(pedX - 7, pedY + 4);
    ctx.lineTo(pedX - 7, pedY + pedH - 2);
    ctx.moveTo(pedX + pedW + 7, pedY + 4);
    ctx.lineTo(pedX + pedW + 7, pedY + pedH - 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    rrect(ctx, pedX + 3, pedY + 5, pedW, pedH, 6);
    ctx.fill();

    // Heavy black DC charging cable(s) — L4+ shows thick coiled double-loop cable assembly
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = lvl >= 4 ? 3.4 : 2.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pedX + pedW - 2, pedY + 11);
    ctx.bezierCurveTo(pedX + pedW + 10, pedY + 11, pedX + pedW + 11, pedY + 26, pedX + pedW - 4, pedY + 24);
    ctx.stroke();
    if (lvl >= 4) {
      ctx.beginPath();
      ctx.moveTo(pedX + 2, pedY + 11);
      ctx.bezierCurveTo(pedX - 10, pedY + 11, pedX - 11, pedY + 26, pedX + 4, pedY + 24);
      ctx.stroke();
      // Coiled cable loop ring on side
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(pedX + pedW + 7, pedY + 19, 4.2, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Matte-white aluminum pedestal chassis
    const pedGrad = ctx.createLinearGradient(pedX, pedY, pedX, pedY + pedH);
    pedGrad.addColorStop(0, '#ffffff');
    pedGrad.addColorStop(1, '#dce5ef');
    ctx.fillStyle = pedGrad;
    rrect(ctx, pedX, pedY, pedW, pedH, 6);
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Emerald architectural side bands
    ctx.fillStyle = '#059669';
    rrect(ctx, pedX + 2, pedY + 4, 5, pedH - 8, 2);
    ctx.fill();
    rrect(ctx, pedX + pedW - 7, pedY + 4, 5, pedH - 8, 2);
    ctx.fill();

    // Dark recessed glass status screen & crisp emerald charge bar
    ctx.fillStyle = '#0f172a';
    rrect(ctx, pedX + 10, pedY + 5, pedW - 20, 14, 3);
    ctx.fill();
    ctx.fillStyle = '#10b981';
    rrect(ctx, pedX + 13, pedY + 9, pedW - 26, 4.5, 2);
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(pedX + 13, pedY + 15.5, 10, 1.5);
  }

  // L6+: Digital charge-status totem pillar centered between the two charging bays
  if (lvl >= 6) {
    const tx = 158;
    const ty = 136;
    const tw = 24;
    const th = 32;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    rrect(ctx, tx + 3, ty + 4, tw, th, 4);
    ctx.fill();
    const totGrad = ctx.createLinearGradient(tx, ty, tx + tw, ty + th);
    totGrad.addColorStop(0, '#334155');
    totGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = totGrad;
    rrect(ctx, tx, ty, tw, th, 4);
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    // Subtle emerald top architectural cap & dual charge status LED bars (non-neon)
    ctx.fillStyle = '#059669';
    rrect(ctx, tx + 2, ty + 2, tw - 4, 5, 1.5);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    rrect(ctx, tx + 3, ty + 9, tw - 6, 19, 2);
    ctx.fill();
    ctx.fillStyle = '#10b981';
    rrect(ctx, tx + 5, ty + 12, 12, 3.2, 1);
    ctx.fill();
    ctx.fillStyle = '#38bdf8';
    rrect(ctx, tx + 5, ty + 18, 9, 3.2, 1);
    ctx.fill();
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(tx + 5, ty + 23.5, 14, 1.6);
  }

  // 5. Overhead Shade Canopy & Rooftop Photovoltaic Solar Array Progression (L3+)
  if (lvl <= 2) {
    // Simple compact ground-mounted EV totem header sign on north pad
    drawFasciaSign(ctx, 74, 48, 192, 30, 6, '#059669', '#047857', '#f8fafc', 'EV ŞARJ', 19, '#ffffff');
    return;
  }

  const canX = lvl <= 4 ? 26 : lvl <= 7 ? 18 : 14;
  const canY = lvl <= 4 ? 26 : lvl <= 7 ? 18 : 14;
  const canW = w - canX * 2;
  const canH = lvl <= 4 ? 104 : lvl <= 7 ? 114 : 120;
  drawMultiLayerShadow(ctx, canX, canY, canW, canH, 10, 7, 12, lvl >= 5 ? 0.92 : 0.8);

  const steelGrad = ctx.createLinearGradient(canX, canY, canX + canW, canY + canH);
  steelGrad.addColorStop(0, '#475569');
  steelGrad.addColorStop(0.5, '#334155');
  steelGrad.addColorStop(1, '#1e293b');
  ctx.fillStyle = steelGrad;
  rrect(ctx, canX, canY, canW, canH, 9);
  ctx.fill();

  if (lvl <= 4) {
    // L3-L4: Slim cantilevered brushed-steel overhead shade canopy (clean matte aluminum panels)
    const deckX = canX + 8;
    const deckY = canY + 8;
    const deckW = canW - 16;
    const deckH = canH - 42;
    const aluGrad = ctx.createLinearGradient(deckX, deckY, deckX, deckY + deckH);
    aluGrad.addColorStop(0, '#e2e8f0');
    aluGrad.addColorStop(1, '#b8c4d4');
    ctx.fillStyle = aluGrad;
    rrect(ctx, deckX, deckY, deckW, deckH, 4);
    ctx.fill();
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.45)';
    ctx.lineWidth = 1.2;
    for (let sx = deckX + 26; sx < deckX + deckW - 12; sx += 26) {
      ctx.beginPath();
      ctx.moveTo(sx, deckY + 2);
      ctx.lineTo(sx, deckY + deckH - 2);
      ctx.stroke();
    }
  } else {
    // L5-L8: Glulam architectural cedar subframe + monocrystalline photovoltaic solar array
    ctx.strokeStyle = '#c08752';
    ctx.lineWidth = 3.2;
    rrect(ctx, canX + 4, canY + 4, canW - 8, canH - 36, 6);
    ctx.stroke();

    const cols = lvl === 8 ? 6 : 5;
    drawSolarArray(ctx, canX + 9, canY + 9, canW - 18, canH - 44, cols, 2, 4);

    // Warm architectural glulam cedar rafter ends peeking under canopy sides (L7-L8)
    if (lvl >= 7) {
      ctx.fillStyle = '#b8824e';
      for (const rxOff of [canX - 2, canX + canW - 4]) {
        for (const ryOff of [30, 56, 82]) {
          ctx.fillRect(rxOff, ryOff, 6, 8);
        }
      }
    }
  }

  // 6. Integrated Emerald Canopy Fascia Sign
  drawFasciaSign(
    ctx,
    canX,
    102,
    canW,
    34,
    7,
    '#059669',
    '#047857',
    '#f8fafc',
    lvl <= 4 ? 'EV ŞARJ' : lvl === 8 ? 'EV ULTRA HIZLI ŞARJ' : 'EV HIZLI ŞARJ',
    lvl === 8 ? 19 : 21,
    '#ffffff'
  );
  if (lvl >= 5) {
    ctx.fillStyle = '#c8925d';
    ctx.fillRect(canX + 4, 100, canW - 8, 3);
  }
}

function drawEvNight(ctx: CanvasRenderingContext2D, _w: number, _h: number, level = 4): void {
  const lvl = clampFacilityLevel(level);

  // 1. Warm architectural canopy downlights (L3+) or modest pole light (L1-L2)
  if (lvl <= 2) {
    drawRadialLightPool(ctx, 113, 176, 56, 52, 'rgba(255, 248, 224, 0.44)', 'rgba(254, 243, 199, 0.14)');
  } else {
    const lamps =
      lvl === 3
        ? [113, 227]
        : lvl === 4
          ? [86, 170, 254]
          : lvl <= 7
            ? [78, 138, 202, 262]
            : [56, 113, 170, 227, 284];
    for (const lx of lamps) {
      drawRadialLightPool(
        ctx,
        lx,
        182,
        lvl === 8 ? 64 : 58,
        lvl === 8 ? 64 : 58,
        lvl === 8 ? 'rgba(255, 248, 224, 0.62)' : 'rgba(255, 248, 224, 0.54)',
        'rgba(254, 243, 199, 0.18)'
      );
    }
  }

  // 2. Subtle crisp emerald status indicators on active DC charger pedestal(s)
  const pedCenters = lvl >= 4 ? [113, 227] : [113];
  for (const cx of pedCenters) {
    drawRadialLightPool(ctx, cx, 144, 24, 15, 'rgba(16, 185, 129, 0.46)', 'rgba(16, 185, 129, 0.1)');
    ctx.fillStyle = 'rgba(52, 211, 153, 0.9)';
    rrect(ctx, cx - 11, 141, 22, 4.5, 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(16, 185, 129, 0.52)';
    rrect(ctx, cx - 22, 136, 4.5, 18, 2);
    ctx.fill();
    rrect(ctx, cx + 17.5, 136, 4.5, 18, 2);
    ctx.fill();
  }

  // 3. Digital charge-status totem pillar subtle glow (L6-L8)
  if (lvl >= 6) {
    drawRadialLightPool(ctx, 170, 152, 24, 20, 'rgba(16, 185, 129, 0.36)', 'rgba(56, 189, 248, 0.1)');
    ctx.fillStyle = 'rgba(52, 211, 153, 0.88)';
    rrect(ctx, 163, 148, 12, 3.2, 1);
    ctx.fill();
    ctx.fillStyle = 'rgba(125, 211, 252, 0.84)';
    rrect(ctx, 163, 154, 9, 3.2, 1);
    ctx.fill();
  }

  // 4. Gentle warm accent light near waiting bench & planters (L7-L8)
  if (lvl >= 7) {
    drawRadialLightPool(ctx, 298, 176, 30, 38, 'rgba(254, 243, 199, 0.38)', 'rgba(253, 224, 130, 0.1)');
  }

  // 5. Gentle backlit sheen along canopy fascia sign (L3+)
  if (lvl >= 3) {
    ctx.fillStyle = lvl === 8 ? 'rgba(236, 253, 245, 0.22)' : 'rgba(236, 253, 245, 0.15)';
    rrect(ctx, lvl >= 5 ? 24 : 32, 105, lvl >= 5 ? 292 : 276, 26, 5);
    ctx.fill();
  }
}

function drawCafeDay(ctx: CanvasRenderingContext2D, w: number, h: number, level = 4): void {
  const lvl = clampFacilityLevel(level);

  // 1. Base Pad (L1-L2 compact sunlit stone pad) -> Expansive Warm Cedar Plank Terrace (L3-L8)
  if (lvl <= 2) {
    const px = lvl === 1 ? 46 : 30;
    const py = 24;
    const pw = w - px * 2 - 2;
    const ph = h - py - 16;
    drawMultiLayerShadow(ctx, px, py, pw, ph, 10, 5, 6, 0.68);
    const stoneGrad = ctx.createLinearGradient(px, py, px + pw, py + ph);
    stoneGrad.addColorStop(0, '#ebe5da');
    stoneGrad.addColorStop(1, '#d8cfc0');
    ctx.fillStyle = stoneGrad;
    rrect(ctx, px, py, pw, ph, 10);
    ctx.fill();
    ctx.strokeStyle = '#a89f91';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    drawGravelTexture(ctx, px + 4, py + 4, pw - 8, ph - 8, 8010 + lvl, 210, [
      'rgba(255, 252, 245, 0.35)',
      'rgba(140, 128, 110, 0.22)',
    ]);
  } else {
    const tx = lvl === 3 ? 16 : 12;
    const ty = 16;
    const tw = w - tx * 2 - 2;
    const th = h - 32;

    drawMultiLayerShadow(ctx, tx, ty, tw, th, 12, 8, 10, 0.9);
    ctx.fillStyle = '#9c6638';
    rrect(ctx, tx, ty, tw, th, 12);
    ctx.fill();

    // Individual sunlit horizontal cedar planks with woodgrain & butt-joints
    ctx.save();
    rrect(ctx, tx + 4, ty + 4, tw - 8, th - 8, 9);
    ctx.clip();
    const plankPalette = ['#dba977', '#d29e6a', '#c9935f', '#e0b384', '#cf9a65'];
    const rand = createRng(8201);
    const plankH = 12;
    for (let py = ty + 4, row = 0; py < ty + th - 4; py += plankH, row++) {
      ctx.fillStyle = plankPalette[(row + Math.floor(rand() * 2)) % plankPalette.length];
      ctx.fillRect(tx + 4, py, tw - 8, plankH);

      ctx.strokeStyle = 'rgba(120, 62, 24, 0.14)';
      ctx.lineWidth = 0.9;
      for (let g = 0; g < 2; g++) {
        const gy = py + 3 + g * 5 + (rand() - 0.5) * 1.5;
        ctx.beginPath();
        ctx.moveTo(tx + 4, gy);
        ctx.lineTo(tx + tw - 4, gy);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(67, 25, 7, 0.28)';
      ctx.fillRect(tx + 4, py + plankH - 1.2, tw - 8, 1.2);
      ctx.fillStyle = 'rgba(255, 246, 230, 0.2)';
      ctx.fillRect(tx + 4, py, tw - 8, 1);

      const offset = (row % 3) * 44 + 34;
      for (let jx = tx + offset; jx < tx + tw - 18; jx += 116) {
        ctx.fillStyle = 'rgba(67, 25, 7, 0.34)';
        ctx.fillRect(jx, py, 1.3, plankH);
      }
    }
    ctx.restore();

    ctx.strokeStyle = '#7c4a21';
    ctx.lineWidth = 1.6;
    rrect(ctx, tx, ty, tw, th, 12);
    ctx.stroke();

    // Welcoming south cedar entrance steps centered at x = 169
    const stX = 132;
    const stY = 264;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
    rrect(ctx, stX + 2, stY + 4, 74, 18, 3);
    ctx.fill();
    ctx.fillStyle = '#cfa06c';
    rrect(ctx, stX, stY, 74, 16, 3);
    ctx.fill();
    ctx.strokeStyle = '#7c4a21';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = 'rgba(67, 25, 7, 0.35)';
    ctx.fillRect(stX + 2, stY + 8, 70, 1.8);
  }

  // 2. Cafe Building Footprint & Storefront Window / Counter Hatch
  const rx = lvl === 1 ? 84 : lvl === 2 ? 64 : lvl <= 4 ? 26 : 18;
  const ry = lvl <= 2 ? 32 : 18;
  const rw = lvl === 1 ? 168 : lvl === 2 ? 190 : lvl <= 4 ? 212 : 232;
  const rh = lvl === 1 ? 94 : lvl === 2 ? 100 : lvl <= 4 ? 108 : 114;

  // Storefront / counter hatch frontage beneath south roof eave
  const winX = rx + 6;
  const winY = ry + rh + 10;
  const winW = rw - 12;
  const winH = 22;
  ctx.fillStyle = '#3f1d0b';
  ctx.fillRect(winX, winY, winW, winH);

  if (lvl <= 2) {
    // Cozy small coffee serving counter hatch with wooden shelf ledge
    const hatchW = lvl === 1 ? 76 : 96;
    const hatchX = Math.round(winX + (winW - hatchW) / 2);
    const wg = ctx.createLinearGradient(hatchX, winY, hatchX, winY + winH);
    wg.addColorStop(0, '#9a784c');
    wg.addColorStop(0.55, '#e8c488');
    wg.addColorStop(1, '#f6dfb2');
    ctx.fillStyle = wg;
    ctx.fillRect(hatchX, winY + 2, hatchW, winH - 5);
    drawGlassReflection(ctx, hatchX, winY + 2, hatchW, winH - 5, 0.3);
    // Warm timber serving counter ledge protruding slightly south
    ctx.fillStyle = '#c8925d';
    rrect(ctx, hatchX - 4, winY + winH - 4, hatchW + 8, 6, 2);
    ctx.fill();
    ctx.strokeStyle = '#5c2c16';
    ctx.lineWidth = 1;
    ctx.stroke();
  } else {
    // Full glass storefront & L5+ wide coffee bar window panes
    const paneCount = lvl <= 4 ? 4 : 5;
    const paneGap = 4;
    const paneW = (winW - paneGap * (paneCount + 1)) / paneCount;
    for (let i = 0; i < paneCount; i++) {
      const px = winX + paneGap + i * (paneW + paneGap);
      const wg = ctx.createLinearGradient(px, winY, px, winY + winH);
      wg.addColorStop(0, '#a38154');
      wg.addColorStop(0.5, '#e8c488');
      wg.addColorStop(1, '#f6dfb2');
      ctx.fillStyle = wg;
      ctx.fillRect(px, winY + 2, paneW, winH - 4);
      drawGlassReflection(ctx, px, winY + 2, paneW, winH - 4, 0.32);
    }
    // L5+: Extended timber coffee bar pass-through counter shelf on east end of window
    if (lvl >= 5) {
      ctx.fillStyle = '#b77b45';
      rrect(ctx, winX + winW - 72, winY + winH - 3, 70, 6, 2);
      ctx.fill();
      ctx.strokeStyle = '#431907';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  const eaveShad = ctx.createLinearGradient(0, winY, 0, winY + 10);
  eaveShad.addColorStop(0, 'rgba(15, 23, 42, 0.5)');
  eaveShad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = eaveShad;
  ctx.fillRect(winX, winY, winW, 10);

  // L4+: Striped warm-terracotta & cream retractable café awning over cafe front
  if (lvl >= 4) {
    drawStripedAwning(ctx, winX, winY - 2, winW, 18, '#c2410c', '#fef3c7', 12);
  }

  // 3. Roof Pavilion: L1-L2 Cozy Dark Slate/Timber Kiosk Roof -> L3-L8 Mediterranean Terracotta Clay-Tiled Roof
  drawMultiLayerShadow(ctx, rx, ry, rw, rh + 14, 8, 9, 11, 0.92);

  if (lvl <= 2) {
    // Cozy dark architectural slate shingle roof with warm timber ridge & eaves
    ctx.save();
    rrect(ctx, rx, ry, rw, rh, 7);
    ctx.clip();
    const slateGrad = ctx.createLinearGradient(rx, ry, rx, ry + rh);
    slateGrad.addColorStop(0, '#475569');
    slateGrad.addColorStop(0.5, '#334155');
    slateGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = slateGrad;
    ctx.fillRect(rx, ry, rw, rh);
    // Overlapping slate shingle courses
    for (let sy = ry + 10, row = 0; sy < ry + rh; sy += 11, row++) {
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(rx, sy);
      ctx.lineTo(rx + rw, sy);
      ctx.stroke();
      for (let sx = rx + (row % 2) * 9; sx < rx + rw; sx += 18) {
        ctx.beginPath();
        ctx.moveTo(sx, sy - 11);
        ctx.lineTo(sx, sy);
        ctx.stroke();
      }
    }
    // Warm cedar timber central ridge beam
    ctx.fillStyle = '#9c6230';
    ctx.fillRect(rx + 6, ry + rh * 0.48 - 3.5, rw - 12, 7);
    ctx.fillStyle = 'rgba(254, 243, 199, 0.26)';
    ctx.fillRect(rx + 6, ry + rh * 0.48 - 3.5, rw - 12, 1.8);
    ctx.restore();

    ctx.strokeStyle = '#c8925d';
    ctx.lineWidth = 2.4;
    rrect(ctx, rx, ry, rw, rh, 7);
    ctx.stroke();
  } else {
    // Mediterranean terracotta clay barrel-tile hipped roof
    ctx.save();
    rrect(ctx, rx, ry, rw, rh, 8);
    ctx.clip();
    ctx.fillStyle = '#9a3412';
    ctx.fillRect(rx, ry, rw, rh);

    const tilePalette = ['#c2410c', '#b84a14', '#b45309', '#9a3412', '#cc5622', '#a83c10'];
    const tRand = createRng(9104);
    const tileW = 14.5;
    const tileRowH = 11.5;

    for (let row = 0; row < 11; row++) {
      const rowY = ry + row * tileRowH - 2;
      const isSouthSlope = rowY > ry + rh * 0.48;
      for (let col = 0; col < 17; col++) {
        const colX = rx + col * tileW - (row % 2 === 0 ? 0 : 2);
        const baseCol = tilePalette[Math.floor(tRand() * tilePalette.length)];
        ctx.fillStyle = 'rgba(40, 14, 4, 0.36)';
        ctx.beginPath();
        ctx.moveTo(colX, rowY + 1);
        ctx.lineTo(colX + tileW, rowY + 1);
        ctx.lineTo(colX + tileW, rowY + tileRowH + 1);
        ctx.quadraticCurveTo(colX + tileW * 0.5, rowY + tileRowH + 5, colX, rowY + tileRowH + 1);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = baseCol;
        ctx.beginPath();
        ctx.moveTo(colX, rowY);
        ctx.lineTo(colX + tileW - 0.8, rowY);
        ctx.lineTo(colX + tileW - 0.8, rowY + tileRowH - 0.5);
        ctx.quadraticCurveTo(colX + (tileW - 0.8) * 0.5, rowY + tileRowH + 3.2, colX, rowY + tileRowH - 0.5);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = isSouthSlope ? 'rgba(255, 228, 196, 0.16)' : 'rgba(255, 237, 213, 0.28)';
        ctx.fillRect(colX + 2, rowY + 1, 3.2, tileRowH - 1);
        ctx.fillStyle = 'rgba(67, 20, 7, 0.24)';
        ctx.fillRect(colX + tileW - 3.2, rowY, 2.4, tileRowH);
      }
    }

    const slopeShade = ctx.createLinearGradient(rx, ry, rx, ry + rh);
    slopeShade.addColorStop(0, 'rgba(255, 245, 225, 0.12)');
    slopeShade.addColorStop(0.49, 'rgba(255, 245, 225, 0)');
    slopeShade.addColorStop(0.51, 'rgba(30, 12, 4, 0.16)');
    slopeShade.addColorStop(1, 'rgba(30, 12, 4, 0.24)');
    ctx.fillStyle = slopeShade;
    ctx.fillRect(rx, ry, rw, rh);

    const ridgeY = ry + rh * 0.48;
    const ridgeLeft = rx + 42;
    const ridgeRight = rx + rw - 42;
    const drawRidgeCap = (x0: number, y0: number, x1: number, y1: number) => {
      ctx.strokeStyle = 'rgba(40, 14, 4, 0.42)';
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x0 + 1.5, y0 + 2);
      ctx.lineTo(x1 + 1.5, y1 + 2);
      ctx.stroke();
      ctx.strokeStyle = '#c8521f';
      ctx.lineWidth = 7.5;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(254, 243, 199, 0.42)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x0 - 0.5, y0 - 1.5);
      ctx.lineTo(x1 - 0.5, y1 - 1.5);
      ctx.stroke();
    };
    drawRidgeCap(rx + 4, ry + 4, ridgeLeft, ridgeY);
    drawRidgeCap(rx + rw - 4, ry + 4, ridgeRight, ridgeY);
    drawRidgeCap(rx + 4, ry + rh - 4, ridgeLeft, ridgeY);
    drawRidgeCap(rx + rw - 4, ry + rh - 4, ridgeRight, ridgeY);
    drawRidgeCap(ridgeLeft, ridgeY, ridgeRight, ridgeY);
    ctx.restore();

    ctx.strokeStyle = '#f5e6cc';
    ctx.lineWidth = 2.2;
    rrect(ctx, rx, ry, rw, rh, 8);
    ctx.stroke();
  }

  // Limestone chimney / espresso roaster exhaust flue (L2+)
  if (lvl >= 2) {
    const chX = rx + 22;
    const chY = ry + 16;
    ctx.fillStyle = 'rgba(25, 10, 4, 0.35)';
    rrect(ctx, chX + 5, chY + 6, 28, 24, 3);
    ctx.fill();
    ctx.fillStyle = '#d6cbb8';
    rrect(ctx, chX, chY, 28, 24, 3);
    ctx.fill();
    ctx.strokeStyle = '#8b7b65';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#292524';
    rrect(ctx, chX + 6, chY + 5, 16, 14, 2);
    ctx.fill();
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  // L8 Flagship: Architectural glass skylight set cleanly into the terracotta lounge roof
  if (lvl === 8) {
    drawSkylight(ctx, 106, 36, 98, 36, 3);
  }

  // 4. Deep Espresso-Brown Architectural Timber Fascia Sign
  drawFasciaSign(
    ctx,
    rx,
    ry + rh - 18,
    rw,
    lvl <= 2 ? 28 : 33,
    6,
    '#66290e',
    '#431907',
    '#fde68a',
    lvl <= 2 ? 'KAFE' : lvl === 8 ? 'OTOYOL KAFE & TERAS' : 'OTOYOL KAFE',
    lvl <= 2 ? 17 : lvl === 8 ? 16 : 20,
    '#fffbeb'
  );

  // 5. L6+: Terracotta & dark-timber planter boxes with lush Mediterranean green shrubs
  if (lvl >= 6) {
    const drawTerracePlanter = (px: number, py: number, pw: number, ph: number, seedBase: number) => {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
      rrect(ctx, px + 2, py + 3, pw, ph, 4);
      ctx.fill();
      ctx.fillStyle = '#9a3412';
      rrect(ctx, px, py, pw, ph, 4);
      ctx.fill();
      ctx.strokeStyle = '#5c240c';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.fillStyle = '#3b281c';
      rrect(ctx, px + 3, py + 3, pw - 6, ph - 6, 2);
      ctx.fill();

      const count = Math.max(2, Math.floor(pw / 22));
      for (let i = 0; i < count; i++) {
        const sx = px + 11 + (i * (pw - 22)) / Math.max(1, count - 1);
        drawShrub(ctx, sx, py + ph / 2, ph * 0.56, seedBase + i, i % 2 === 0);
      }
    };
    drawTerracePlanter(20, 256, 102, 16, 9401);
    drawTerracePlanter(214, 256, 102, 16, 9411);
    drawTerracePlanter(258, 22, 56, 16, 9421);
  }

  // 6. L7-L8: Warm cedar timber pergola beams over east lounge terrace (and front corner pergola at L8)
  if (lvl >= 7) {
    drawPergolaBeams(ctx, 256, 46, 58, 134, true, 16);
    if (lvl === 8) {
      drawPergolaBeams(ctx, 22, 168, 226, 22, false, 18);
    }
  }

  // 7. L6+: Sunlit uncovered SE corner marble bistro table with two tiny ceramic espresso cups
  if (lvl >= 6) {
    const btX = 284;
    const btY = 204;
    for (const chA of [-Math.PI * 0.5, Math.PI * 0.5]) {
      const cx = btX + Math.cos(chA) * 16;
      const cy = btY + Math.sin(chA) * 16;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
      ctx.beginPath();
      ctx.arc(cx + 2, cy + 2.5, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e7c9a0';
      ctx.strokeStyle = '#431907';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx, cy, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
    ctx.beginPath();
    ctx.arc(btX + 2.5, btY + 3, 12.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#faf7f0';
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(btX, btY, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    for (const [cx, cy] of [
      [btX - 3.5, btY - 3],
      [btX + 3.5, btY + 3.5],
    ]) {
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(cx, cy, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#451a03';
      ctx.beginPath();
      ctx.arc(cx, cy, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 8. Outdoor Patio Umbrellas Progression: L2-L4 (1 umbrella), L5-L7 (2 umbrellas), L8 (3 umbrellas)
  if (lvl >= 2 && lvl <= 4) {
    drawPatioUmbrella(ctx, lvl === 2 ? 158 : 112, 210, 29, '#78350f', '#fef3c7', 3, 0.22);
  } else if (lvl >= 5) {
    drawPatioUmbrella(ctx, 74, 212, 30, '#9f1239', '#fef3c7', 3, 0.2);
    drawPatioUmbrella(ctx, 184, 214, 30, '#4d7c0f', '#fef3c7', 3, 0.65);
    if (lvl === 8) {
      drawPatioUmbrella(ctx, 284, 110, 25, '#b91c1c', '#fef3c7', 2, 0.35);
    }
  }

  // 9. L7-L8: Architectural standing outdoor patio heaters
  if (lvl >= 7) {
    drawPatioHeater(ctx, 32, 186);
    drawPatioHeater(ctx, 240, 188);
  }
}

function drawCafeNight(ctx: CanvasRenderingContext2D, _w: number, _h: number, level = 4): void {
  const lvl = clampFacilityLevel(level);

  const drawUnderUmbrellaLantern = (cx: number, cy: number, r: number) => {
    ctx.save();
    const ringGrad = ctx.createRadialGradient(cx, cy, r * 0.55, cx, cy, r + 18);
    ringGrad.addColorStop(0, 'rgba(254, 215, 130, 0.18)');
    ringGrad.addColorStop(0.55, 'rgba(253, 224, 130, 0.52)');
    ringGrad.addColorStop(0.8, 'rgba(245, 158, 11, 0.26)');
    ringGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = ringGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  // 1. Cozy warm amber-gold interior window / hatch glow
  const winCx = lvl === 1 ? 168 : lvl === 2 ? 159 : 134;
  const winY = lvl <= 2 ? 148 : 162;
  drawRadialLightPool(
    ctx,
    winCx,
    winY,
    lvl <= 2 ? 68 : 118,
    38,
    'rgba(253, 224, 130, 0.68)',
    'rgba(245, 158, 11, 0.2)'
  );

  ctx.fillStyle = 'rgba(254, 240, 180, 0.88)';
  if (lvl <= 2) {
    const hw = lvl === 1 ? 74 : 94;
    ctx.fillRect(winCx - hw / 2, lvl === 1 ? 138 : 144, hw, 15);
  } else {
    ctx.fillRect(lvl <= 4 ? 34 : 28, lvl <= 4 ? 140 : 146, lvl <= 4 ? 196 : 212, 16);
  }

  // Subtle backlit fascia warmth
  ctx.fillStyle = 'rgba(254, 240, 180, 0.15)';
  rrect(ctx, lvl <= 2 ? 78 : 24, lvl <= 2 ? 110 : 119, lvl <= 2 ? 168 : 220, 24, 5);
  ctx.fill();

  // 2. Under-umbrella warm lantern pools
  if (lvl >= 2 && lvl <= 4) {
    drawUnderUmbrellaLantern(lvl === 2 ? 158 : 112, 210, 29);
  } else if (lvl >= 5) {
    drawUnderUmbrellaLantern(74, 212, 30);
    drawUnderUmbrellaLantern(184, 214, 30);
    if (lvl === 8) {
      drawUnderUmbrellaLantern(284, 110, 25);
    }
  }

  // 3. SE tabletop bistro candle lantern (L6+)
  if (lvl >= 6) {
    drawRadialLightPool(ctx, 284, 204, 30, 28, 'rgba(254, 230, 155, 0.68)', 'rgba(245, 158, 11, 0.2)');
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.arc(284, 204, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. Warm radiant amber glow from standing patio heaters (L7-L8)
  if (lvl >= 7) {
    for (const [hx, hy] of [
      [32, 186],
      [240, 188],
    ] as const) {
      drawRadialLightPool(ctx, hx, hy, 34, 34, 'rgba(251, 146, 60, 0.52)', 'rgba(245, 158, 11, 0.18)');
      ctx.fillStyle = 'rgba(254, 215, 170, 0.78)';
      ctx.beginPath();
      ctx.arc(hx, hy, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 5. L8 Flagship: Roof skylight warm interior glow + delicate warm Edison patio string lights
  if (lvl === 8) {
    drawRadialLightPool(ctx, 155, 54, 66, 30, 'rgba(254, 240, 180, 0.5)', 'rgba(245, 158, 11, 0.14)');
    ctx.fillStyle = 'rgba(255, 246, 206, 0.8)';
    rrect(ctx, 110, 40, 90, 28, 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(67, 25, 7, 0.36)';
    ctx.fillRect(139, 40, 2.5, 28);
    ctx.fillRect(169, 40, 2.5, 28);

    const edisonBulbs: [number, number][] = [
      [34, 174],
      [68, 178],
      [104, 176],
      [140, 178],
      [176, 176],
      [212, 178],
      [248, 176],
      [264, 52],
      [292, 62],
      [310, 86],
      [310, 138],
      [306, 174],
      [264, 176],
    ];
    for (const [bx, by] of edisonBulbs) {
      drawRadialLightPool(ctx, bx, by, 11.5, 11.5, 'rgba(254, 240, 180, 0.76)', 'rgba(245, 158, 11, 0.22)');
      ctx.fillStyle = '#fffbeb';
      ctx.beginPath();
      ctx.arc(bx, by, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

const FACILITY_DRAWERS: Record<
  FacilityId,
  {
    day: (ctx: CanvasRenderingContext2D, w: number, h: number, level: number) => void;
    night: (ctx: CanvasRenderingContext2D, w: number, h: number, level: number) => void;
  }
> = {
  market: { day: drawMarketDay, night: drawMarketNight },
  carWash: { day: drawCarWashDay, night: drawCarWashNight },
  tireService: { day: drawTireDay, night: drawTireNight },
  evCharger: { day: drawEvDay, night: drawEvNight },
  highwayCafe: { day: drawCafeDay, night: drawCafeNight },
};

const ALL_FACILITY_IDS: readonly FacilityId[] = [
  'market',
  'carWash',
  'tireService',
  'evCharger',
  'highwayCafe',
];

export function getFacilityTextureKey(id: FacilityId, level: number, night: boolean): string {
  const lvl = clampFacilityLevel(level);
  return night ? `fac_${id}_l${lvl}_night` : `fac_${id}_l${lvl}`;
}

export function ensureFacilityLevelTexture(
  scene: Phaser.Scene,
  id: FacilityId,
  level: number
): { dayKey: string; nightKey: string } {
  const lvl = clampFacilityLevel(level);
  const dayKey = getFacilityTextureKey(id, lvl, false);
  const nightKey = getFacilityTextureKey(id, lvl, true);
  const drawer = FACILITY_DRAWERS[id];

  if (!scene.textures.exists(dayKey)) {
    makeTex(scene, dayKey, FACILITY_TEX_W, FACILITY_TEX_H, (ctx, w, h) => drawer.day(ctx, w, h, lvl));
  }
  if (!scene.textures.exists(nightKey)) {
    makeTex(scene, nightKey, FACILITY_TEX_W, FACILITY_TEX_H, (ctx, w, h) => drawer.night(ctx, w, h, lvl));
  }

  return { dayKey, nightKey };
}

export function generateFacilityTextures(scene: Phaser.Scene): void {
  const W = FACILITY_TEX_W;
  const H = FACILITY_TEX_H;

  // 0. Landscaped sunlit expansion parcel
  makeTex(scene, 'fac_locked', W, H, drawLockedParcel);

  // Pre-generate Level 1 textures for all 5 facilities so initial unlocking is instant
  for (const id of ALL_FACILITY_IDS) {
    ensureFacilityLevelTexture(scene, id, 1);
  }

  // Legacy base aliases mapped to Level 4 so any existing references keep working seamlessly
  makeTex(scene, 'fac_market', W, H, (ctx, w, h) => drawMarketDay(ctx, w, h, 4));
  makeTex(scene, 'fac_market_night', W, H, (ctx, w, h) => drawMarketNight(ctx, w, h, 4));

  makeTex(scene, 'fac_carwash', W, H, (ctx, w, h) => drawCarWashDay(ctx, w, h, 4));
  makeTex(scene, 'fac_carwash_night', W, H, (ctx, w, h) => drawCarWashNight(ctx, w, h, 4));

  makeTex(scene, 'fac_tire', W, H, (ctx, w, h) => drawTireDay(ctx, w, h, 4));
  makeTex(scene, 'fac_tire_night', W, H, (ctx, w, h) => drawTireNight(ctx, w, h, 4));

  makeTex(scene, 'fac_ev', W, H, (ctx, w, h) => drawEvDay(ctx, w, h, 4));
  makeTex(scene, 'fac_ev_night', W, H, (ctx, w, h) => drawEvNight(ctx, w, h, 4));

  makeTex(scene, 'fac_cafe', W, H, (ctx, w, h) => drawCafeDay(ctx, w, h, 4));
  makeTex(scene, 'fac_cafe_night', W, H, (ctx, w, h) => drawCafeNight(ctx, w, h, 4));
}
