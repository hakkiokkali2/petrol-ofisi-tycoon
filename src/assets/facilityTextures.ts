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
  const bx = lvl === 1 ? 38 : lvl === 2 ? 24 : 14;
  const by = lvl === 1 ? 22 : lvl === 2 ? 16 : 14;
  const bw = w - bx * 2;
  const bh = h - by - 2; // Extends cleanly to y = 294 for seamless drive-in from y = 296

  // 1. Grounded concrete facility slab & shadow
  drawMultiLayerShadow(ctx, bx, by, bw, bh, 10, 6, 8, lvl >= 5 ? 0.9 : 0.72);

  const padGrad = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
  padGrad.addColorStop(0, '#e4eaf0');
  padGrad.addColorStop(0.65, '#d5dee8');
  padGrad.addColorStop(1, '#c5d0dc');
  ctx.fillStyle = padGrad;
  rrect(ctx, bx, by, bw, bh, 10);
  ctx.fill();
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // 2. Wide-open drive-in wet concrete / epoxy wash bay floor (x = 58..282, y = 104..294)
  const bayX = lvl === 1 ? 74 : 58;
  const bayW = w - bayX * 2;
  const bayY = 104;
  const bayH = h - bayY - 4;

  ctx.save();
  rrect(ctx, bayX, bayY, bayW, bayH, 4);
  const wetGrad = ctx.createLinearGradient(bayX, bayY, bayX + bayW, bayY);
  if (lvl >= 5) {
    // Sleek industrial wet-epoxy wash bay floor (L5-L8)
    wetGrad.addColorStop(0, '#3a4a5c');
    wetGrad.addColorStop(0.18, '#4e6175');
    wetGrad.addColorStop(0.5, '#5d7186');
    wetGrad.addColorStop(0.82, '#4c5f73');
    wetGrad.addColorStop(1, '#374657');
  } else {
    // Damp brushed dark-slate concrete wash bay floor (L1-L4)
    wetGrad.addColorStop(0, '#445262');
    wetGrad.addColorStop(0.25, '#586779');
    wetGrad.addColorStop(0.5, '#667688');
    wetGrad.addColorStop(0.75, '#556476');
    wetGrad.addColorStop(1, '#414f5f');
  }
  ctx.fillStyle = wetGrad;
  ctx.fill();
  ctx.clip();

  // Fine wet aggregate texture
  drawGravelTexture(ctx, bayX, bayY, bayW, bayH, 5120 + lvl, 320, [
    'rgba(226, 232, 240, 0.13)',
    'rgba(15, 23, 42, 0.16)',
    'rgba(186, 230, 253, 0.12)',
  ]);

  // Subtle wet specular sheen bands along the drive-in rails
  const sheenGrad = ctx.createLinearGradient(bayX + 20, bayY, bayX + bayW - 20, bayY + bayH);
  sheenGrad.addColorStop(0, 'rgba(186, 230, 253, 0.06)');
  sheenGrad.addColorStop(0.32, 'rgba(224, 242, 254, 0.2)');
  sheenGrad.addColorStop(0.62, 'rgba(186, 230, 253, 0.06)');
  sheenGrad.addColorStop(1, 'rgba(224, 242, 254, 0.18)');
  ctx.fillStyle = sheenGrad;
  ctx.fillRect(bayX + 12, bayY + 8, bayW - 24, bayH - 18);

  // Subtle concrete floor expansion seams
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.2)';
  ctx.lineWidth = 1;
  for (const sy of [146, 206, 266]) {
    ctx.beginPath();
    ctx.moveTo(bayX, sy);
    ctx.lineTo(bayX + bayW, sy);
    ctx.stroke();
  }

  // Soft natural damp water-sheen puddles near entry/exit
  ctx.fillStyle = 'rgba(148, 197, 224, 0.22)';
  ctx.beginPath();
  ctx.ellipse(134, 254, 24, 8, -0.08, 0, Math.PI * 2);
  ctx.ellipse(208, 264, 22, 7, 0.12, 0, Math.PI * 2);
  ctx.fill();

  // Beveled concrete drive-in apron threshold at very bottom (y = 280..292)
  const rampGrad = ctx.createLinearGradient(0, 278, 0, 294);
  rampGrad.addColorStop(0, '#64748b');
  rampGrad.addColorStop(0.4, '#94a3b8');
  rampGrad.addColorStop(1, '#cbd5e1');
  ctx.fillStyle = rampGrad;
  ctx.fillRect(bayX, 280, bayW, 14);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
  ctx.fillRect(bayX, 279, bayW, 2);

  // Left-wall cast interior shadow onto floor for 2.5D depth
  const leftCast = ctx.createLinearGradient(bayX, 0, bayX + 16, 0);
  leftCast.addColorStop(0, 'rgba(15, 23, 42, 0.34)');
  leftCast.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = leftCast;
  ctx.fillRect(bayX, bayY, 16, bayH - 12);

  ctx.restore();

  // Helper: stainless-steel slotted floor drain grate
  const drawDrainGrate = (gx: number, gy: number, gw: number, gh: number) => {
    ctx.fillStyle = '#1e293b';
    rrect(ctx, gx, gy, gw, gh, 2);
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#cbd5e1';
    for (let y = gy + 4; y < gy + gh - 3; y += 6) {
      ctx.fillRect(gx + 2, y, gw - 4, 2);
    }
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.fillRect(gx + 1.5, gy + 1, 1.8, gh - 2);
  };

  // Helper: subtle brushed-steel water-sheen wheel guide rail
  const drawWheelRail = (rx: number, ry: number, rh: number) => {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.fillRect(rx + 1.5, ry + 1, 5, rh);
    const rg = ctx.createLinearGradient(rx, ry, rx + 5, ry);
    rg.addColorStop(0, '#94a3b8');
    rg.addColorStop(0.5, '#e2e8f0');
    rg.addColorStop(1, '#64748b');
    ctx.fillStyle = rg;
    ctx.fillRect(rx, ry, 5, rh);
  };

  // Helper: striped safety guide curb flanking bay sides
  const drawGuideCurb = (cx: number, cy: number, cw: number, ch: number, accentCol: string) => {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
    ctx.fillRect(cx + 2, cy + 2, cw, ch);
    for (let segY = cy, idx = 0; segY < cy + ch; segY += 16, idx++) {
      const segH = Math.min(16, cy + ch - segY);
      ctx.fillStyle = idx % 2 === 0 ? accentCol : '#f8fafc';
      ctx.fillRect(cx, segY, cw, segH);
    }
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1;
    ctx.strokeRect(cx, cy, cw, ch);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.fillRect(cx + 1, cy, 1.5, ch);
  };

  // 3. Floor Drain Grates, Wheel Rails, Guide Curbs & Twin-Bay Markings
  if (lvl <= 4) {
    // L1-L4: Single wide central drive-in wash bay (cx = 170)
    drawDrainGrate(158, 132, 24, 140);

    // Subtle metallic wheel-track sheen rails flanking the drain
    if (lvl >= 2) {
      drawWheelRail(122, 134, 138);
      drawWheelRail(213, 134, 138);
    }

    // Left & right safety wheel guide curbs tucked cleanly along outer bay edges
    if (lvl === 1) {
      drawGuideCurb(78, 128, 7, 146, '#0284c7');
      drawGuideCurb(255, 128, 7, 146, '#0284c7');
    } else {
      drawGuideCurb(62, 124, 8, 150, '#dc2626');
      drawGuideCurb(270, 124, 8, 150, '#dc2626');
    }

    // Subtle painted bay framing rectangle on floor (L3-L4)
    if (lvl >= 3) {
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.36)';
      ctx.lineWidth = 2;
      rrect(ctx, 94, 132, 152, 138, 6);
      ctx.stroke();
    }
  } else {
    // L5-L8: Twin parallel open drive-in wash bays (cx = 114 & cx = 226)
    for (const laneCx of [114, 226]) {
      // Subtle bay lane highlight frame
      ctx.fillStyle = 'rgba(186, 230, 253, 0.05)';
      rrect(ctx, laneCx - 44, 130, 88, 142, 5);
      ctx.fill();
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.34)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Central stainless metal floor drain grate per bay
      drawDrainGrate(laneCx - 9, 134, 18, 134);

      // Subtle water-sheen guide rails flanking each lane's drain
      drawWheelRail(laneCx - 31, 136, 132);
      drawWheelRail(laneCx + 26, 136, 132);
    }

    // Flush painted center lane divider stripe at x = 170 (flat on floor, never blocks vehicles)
    ctx.fillStyle = 'rgba(248, 250, 252, 0.45)';
    ctx.fillRect(168.5, 134, 3, 136);
    ctx.fillStyle = 'rgba(2, 132, 199, 0.55)';
    for (let dy = 140; dy < 262; dy += 20) {
      ctx.fillRect(168.5, dy, 3, 10);
    }

    // Outer left & right safety guide curbs hugging the side wings
    drawGuideCurb(60, 122, 7, 152, '#0284c7');
    drawGuideCurb(273, 122, 7, 152, '#0284c7');
  }

  // Subtle north-pointing drive-in floor chevrons near bottom entrance (L3+)
  if (lvl >= 3) {
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.44)';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const chevronXs = lvl >= 5 ? [114, 226] : [170];
    for (const cx of chevronXs) {
      for (const cy of [252, 265]) {
        ctx.beginPath();
        ctx.moveTo(cx - 12, cy + 5);
        ctx.lineTo(cx, cy - 3);
        ctx.lineTo(cx + 12, cy + 5);
        ctx.stroke();
      }
    }
  }

  // L4+: Realistic white soap suds & foam clusters pooling naturally along drains & curb edges
  if (lvl >= 4) {
    const foamRand = createRng(5400 + lvl);
    const sudClusters: [number, number, number][] =
      lvl >= 5
        ? [
            [82, 168, 9],
            [144, 184, 8],
            [114, 232, 9],
            [196, 174, 8],
            [258, 196, 9],
            [226, 236, 9],
          ]
        : [
            [102, 176, 11],
            [236, 186, 11],
            [142, 226, 10],
            [198, 234, 10],
            [126, 150, 9],
            [214, 152, 9],
          ];
    for (const [fx, fy, fr] of sudClusters) {
      for (let b = 0; b < 6; b++) {
        const a = foamRand() * Math.PI * 2;
        const d = foamRand() * fr * 0.72;
        const br = 2.6 + foamRand() * 3.6;
        ctx.fillStyle = b % 2 === 0 ? 'rgba(248, 250, 252, 0.68)' : 'rgba(224, 242, 254, 0.52)';
        ctx.beginPath();
        ctx.arc(fx + Math.cos(a) * d, fy + Math.sin(a) * d, br, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // 4. Back Equipment Strip tucked at y = 108..126 (cleanly north of parked vehicle zone y = 155..220)
  // Soft overhang shadow cast by north architectural roof/fascia onto back floor
  const backShadow = ctx.createLinearGradient(0, 106, 0, 126);
  backShadow.addColorStop(0, 'rgba(15, 23, 42, 0.44)');
  backShadow.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = backShadow;
  ctx.fillRect(bayX, 106, bayW, 20);

  // Back recessed stainless foam-sprayer / blower manifold bar (L3+)
  if (lvl >= 3) {
    const barX = bayX + 10;
    const barW = bayW - 20;
    ctx.fillStyle = '#cbd5e1';
    rrect(ctx, barX, 110, barW, 6, 2);
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Brass pressure spray nozzles + subtle mist fan cones (L4+)
    if (lvl >= 4) {
      const step = lvl >= 5 ? 24 : 26;
      for (let nx = barX + 14; nx <= barX + barW - 14; nx += step) {
        ctx.fillStyle = '#d97706';
        ctx.fillRect(nx - 2, 115, 4, 3.5);
        ctx.fillStyle = 'rgba(240, 249, 255, 0.34)';
        ctx.beginPath();
        ctx.moveTo(nx, 118.5);
        ctx.lineTo(nx - 7, 129);
        ctx.lineTo(nx + 7, 129);
        ctx.closePath();
        ctx.fill();
      }
    }

    // L6+: Overhead air-dryer turbine nozzle louver housing tucked flush under north header
    if (lvl >= 6) {
      const nozzleCenters = [114, 226];
      for (const ncx of nozzleCenters) {
        ctx.fillStyle = '#334155';
        rrect(ctx, ncx - 26, 108, 52, 9, 2.5);
        ctx.fill();
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(ncx - 20, 111.5, 40, 2.2);
      }
    }
  }

  // 5. Left & Right Side Walls / Equipment Wings (strictly x = 14..58 and x = 282..326)
  if (lvl === 1) {
    // L1: High-pressure hose reel cabinet & brass spray wand mounted on left concrete curb
    ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
    rrect(ctx, 44, 134, 24, 46, 5);
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    rrect(ctx, 42, 131, 24, 46, 5);
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.fillStyle = '#0284c7';
    rrect(ctx, 44, 133, 20, 9, 2);
    ctx.fill();
    // Coiled high-pressure black hose reel
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(54, 158, 8.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(54, 158, 5, 0, Math.PI * 2);
    ctx.stroke();
    // Curved pressure wand resting along curb
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(61, 162);
    ctx.bezierCurveTo(72, 168, 66, 190, 74, 196);
    ctx.stroke();
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(74, 196);
    ctx.lineTo(76, 210);
    ctx.stroke();
  } else if (lvl <= 4) {
    // L2-L4: Precast concrete splash-guard side walls along x = 24..56 and x = 284..316
    for (const isLeft of [true, false]) {
      const wx = isLeft ? (lvl === 2 ? 28 : 18) : (lvl === 2 ? 284 : 284);
      const ww = lvl === 2 ? 28 : 38;
      const wy = 98;
      const wh = lvl >= 4 ? 148 : 172;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
      rrect(ctx, wx + (isLeft ? 4 : 3), wy + 4, ww, wh, 5);
      ctx.fill();

      const wallGrad = ctx.createLinearGradient(wx, wy, wx + ww, wy);
      wallGrad.addColorStop(0, '#f1f5f9');
      wallGrad.addColorStop(0.55, '#d5dde7');
      wallGrad.addColorStop(1, '#94a3b8');
      ctx.fillStyle = wallGrad;
      rrect(ctx, wx, wy, ww, wh, 5);
      ctx.fill();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Sky-blue splash-guard trim strip along outer coping
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(isLeft ? wx + 3 : wx + ww - 8, wy + 6, 5, wh - 12);

      // Precast coping expansion joints
      ctx.strokeStyle = 'rgba(100, 116, 139, 0.42)';
      ctx.lineWidth = 1;
      for (let jy = wy + 34; jy < wy + wh - 14; jy += 38) {
        ctx.beginPath();
        ctx.moveTo(wx + 1, jy);
        ctx.lineTo(wx + ww - 1, jy);
        ctx.stroke();
      }

      // L3-L4: Brushed-steel gantry track rails & side brush carriage mounts on inner wall edge
      if (lvl >= 3) {
        const railX = isLeft ? wx + ww - 7 : wx + 2;
        ctx.fillStyle = '#334155';
        ctx.fillRect(railX, wy + 8, 5, wh - 16);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(railX + 1.5, wy + 8, 2, wh - 16);
        for (const cy of [wy + 26, wy + 82, wy + 132]) {
          ctx.fillStyle = '#475569';
          ctx.fillRect(railX - 1, cy - 4, 7, 8);
        }
      }
    }

    // L2: Compact hose reel tucked on left splash wall
    if (lvl === 2) {
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(43, 174, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(43, 174, 4.5, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else {
    // L5-L8: Full architectural side equipment & pump wings strictly within x = 14..58 & x = 282..326
    const drawSideWing = (sx: number, sw: number, isLeft: boolean) => {
      const sy = 96;
      const sh = 176;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.26)';
      rrect(ctx, sx + (isLeft ? 6 : 4), sy + 4, sw, sh, 7);
      ctx.fill();

      const wingGrad = ctx.createLinearGradient(sx, sy, sx + sw, sy + sh);
      wingGrad.addColorStop(0, '#ffffff');
      wingGrad.addColorStop(0.6, '#edf2f7');
      wingGrad.addColorStop(1, '#cfd9e5');
      ctx.fillStyle = wingGrad;
      rrect(ctx, sx, sy, sw, sh, 7);
      ctx.fill();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Subtle corrugated roof panel seams
      ctx.save();
      rrect(ctx, sx + 1, sy + 1, sw - 2, sh - 2, 6);
      ctx.clip();
      ctx.strokeStyle = 'rgba(100, 116, 139, 0.22)';
      ctx.lineWidth = 1;
      for (let cy = sy + 12; cy < sy + sh - 4; cy += 14) {
        ctx.beginPath();
        ctx.moveTo(sx, cy);
        ctx.lineTo(sx + sw, cy);
        ctx.stroke();
      }
      // Architectural sky-blue stripe along outer wing edge
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(isLeft ? sx : sx + sw - 7, sy, 7, sh);
      ctx.restore();

      // Frosted glass side inspection strip facing the wash bay
      const gx = isLeft ? sx + sw - 10 : sx + 3;
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(gx, sy + 14, 7, sh - 28);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.48)';
      ctx.fillRect(gx + 1, sy + 14, 2.2, sh - 28);
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 0.9;
      ctx.strokeRect(gx, sy + 14, 7, sh - 28);

      // Steel structural I-beam columns along inner bay edge
      const colX = isLeft ? sx + sw - 8 : sx + 1;
      for (const cy of [sy + 18, sy + 72, sy + 126, sy + 162]) {
        ctx.fillStyle = '#334155';
        ctx.fillRect(colX, cy - 3.5, 7, 7);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(colX + 1.5, cy - 2, 4, 4);
      }
    };

    drawSideWing(14, 44, true);
    drawSideWing(282, 44, false);

    // West wing equipment: Water recycling tank (L5-L7) or Solar strip + tanks (L8)
    if (lvl <= 7) {
      // Circular water recycling tank on west wing
      const tcx = 34;
      const tcy = 132;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
      ctx.beginPath();
      ctx.arc(tcx + 2.5, tcy + 3, 13.5, 0, Math.PI * 2);
      ctx.fill();
      const tankGrad = ctx.createRadialGradient(tcx - 4, tcy - 4, 1.5, tcx, tcy, 13.5);
      tankGrad.addColorStop(0, '#ffffff');
      tankGrad.addColorStop(0.6, '#d8e6f3');
      tankGrad.addColorStop(1, '#7c93aa');
      ctx.fillStyle = tankGrad;
      ctx.beginPath();
      ctx.arc(tcx, tcy, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#0284c7';
      ctx.beginPath();
      ctx.arc(tcx, tcy, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(tcx + 12, tcy);
      ctx.lineTo(54, tcy);
      ctx.stroke();
    } else {
      // L8 Flagship: Photovoltaic solar strip integrated along upper west wing
      drawSolarArray(ctx, 21, 110, 26, 68, 1, 3, 3);
    }

    // L7-L8: Color-coded chemical, wax & rinse dosing pods on lower-west wing
    if (lvl >= 7) {
      const chemTanks: [number, string, string][] =
        lvl === 8
          ? [
              [194, '#0369a1', '#38bdf8'],
              [216, '#d97706', '#fde047'],
              [238, '#059669', '#6ee7b7'],
            ]
          : [
              [172, '#0369a1', '#38bdf8'],
              [196, '#d97706', '#fde047'],
              [220, '#059669', '#6ee7b7'],
            ];
      for (const [tyPos, outerCol, innerCol] of chemTanks) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.2)';
        ctx.beginPath();
        ctx.arc(36, tyPos + 2, 8.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = outerCol;
        ctx.beginPath();
        ctx.arc(34, tyPos, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = innerCol;
        ctx.beginPath();
        ctx.arc(32.5, tyPos - 1.5, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(42, tyPos);
        ctx.lineTo(54, tyPos);
        ctx.stroke();
      }
    }

    // L6-L8: Twin high-power air-dryer turbine domes + lateral ducts on east wing
    if (lvl >= 6) {
      for (const byPos of [138, 216]) {
        const bxPos = 304;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
        ctx.beginPath();
        ctx.arc(bxPos + 2.5, byPos + 3, 13, 0, Math.PI * 2);
        ctx.fill();
        const blGrad = ctx.createRadialGradient(bxPos - 4, byPos - 4, 1.5, bxPos, byPos, 13);
        blGrad.addColorStop(0, '#f1f5f9');
        blGrad.addColorStop(0.65, '#cbd5e1');
        blGrad.addColorStop(1, '#64748b');
        ctx.fillStyle = blGrad;
        ctx.beginPath();
        ctx.arc(bxPos, byPos, 12.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1.3;
        ctx.stroke();
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.arc(bxPos, byPos, 6.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(203, 213, 225, 0.55)';
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.arc(bxPos, byPos, 3.6, 0, Math.PI * 2);
        ctx.moveTo(bxPos - 6.5, byPos);
        ctx.lineTo(bxPos + 6.5, byPos);
        ctx.moveTo(bxPos, byPos - 6.5);
        ctx.lineTo(bxPos, byPos + 6.5);
        ctx.stroke();
        // Short galvanized duct feeding bay
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(282, byPos - 4, 11, 8);
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1;
        ctx.strokeRect(282, byPos - 4, 11, 8);
      }
    }
  }

  // 6. Top Back Architectural Roof, Pump House & Signage Fascia (strictly y = 14..108)
  const rx = lvl === 1 ? 56 : lvl === 2 ? 28 : lvl <= 4 ? 18 : 14;
  const ry = lvl === 1 ? 22 : lvl === 2 ? 16 : 14;
  const rw = w - rx * 2;
  const rh = lvl <= 2 ? 64 : 66;

  drawMultiLayerShadow(ctx, rx, ry, rw, rh + 24, 8, 6, 9, lvl >= 5 ? 0.94 : 0.82);

  // Main brushed-metal & parapet roof deck along top back edge
  const roofGrad = ctx.createLinearGradient(rx, ry, rx, ry + rh);
  roofGrad.addColorStop(0, '#f8fafc');
  roofGrad.addColorStop(0.55, '#dfe7f0');
  roofGrad.addColorStop(1, '#bac8d8');
  ctx.fillStyle = roofGrad;
  rrect(ctx, rx, ry, rw, rh, 8);
  ctx.fill();
  ctx.strokeStyle = '#7c8b9e';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Recessed inner standing-seam roof well
  const inX = rx + 8;
  const inY = ry + 7;
  const inW = rw - 16;
  const inH = rh - 14;
  const wellGrad = ctx.createLinearGradient(inX, inY, inX, inY + inH);
  wellGrad.addColorStop(0, '#cfd9e5');
  wellGrad.addColorStop(1, '#b8c5d6');
  ctx.fillStyle = wellGrad;
  rrect(ctx, inX, inY, inW, inH, 4);
  ctx.fill();
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.36)';
  ctx.lineWidth = 1;
  for (let sx = inX + 16; sx < inX + inW - 8; sx += 18) {
    ctx.beginPath();
    ctx.moveTo(sx, inY + 2);
    ctx.lineTo(sx, inY + inH - 2);
    ctx.stroke();
  }
  ctx.strokeStyle = '#8b99ab';
  ctx.lineWidth = 1.2;
  rrect(ctx, inX, inY, inW, inH, 4);
  ctx.stroke();

  // Rooftop mechanicals & skylights along the north header roof (y = 20..70)
  if (lvl <= 3) {
    // Compact galvanized exhaust cowl(s)
    const ventXs = lvl === 1 ? [170] : [118, 222];
    for (const vx of ventXs) {
      const vy = ry + rh * 0.45;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
      ctx.beginPath();
      ctx.arc(vx + 2, vy + 2.5, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(vx, vy, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.arc(vx, vy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (lvl <= 6) {
    // L4-L6: Central brushed-steel equipment gantry housing + water-pump manifold
    const eqX = lvl >= 5 ? 74 : 96;
    const eqW = w - eqX * 2;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    rrect(ctx, eqX + 3, ry + 14, eqW, 38, 5);
    ctx.fill();
    const eqGrad = ctx.createLinearGradient(0, ry + 11, 0, ry + 49);
    eqGrad.addColorStop(0, '#38bdf8');
    eqGrad.addColorStop(0.28, '#0284c7');
    eqGrad.addColorStop(1, '#075985');
    ctx.fillStyle = eqGrad;
    rrect(ctx, eqX, ry + 11, eqW, 38, 5);
    ctx.fill();
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    // Brushed-steel end caps & center sensor module
    for (const cx of [eqX, eqX + eqW - 22]) {
      ctx.fillStyle = '#cbd5e1';
      rrect(ctx, cx, ry + 11, 22, 38, 4);
      ctx.fill();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
    ctx.fillStyle = '#e2e8f0';
    rrect(ctx, 148, ry + 20, 44, 20, 3);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    rrect(ctx, 156, ry + 25, 28, 10, 2);
    ctx.fill();
  } else if (lvl === 7) {
    // L7: Wide architectural 4-pane glass skylight strip on north roof
    drawSkylight(ctx, 74, 22, 192, 42, 4);
    for (const vx of [42, 298]) {
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(vx, 43, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.arc(vx, 43, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // L8 Flagship: Dual wide architectural skylights + central brushed-steel crown pod
    drawSkylight(ctx, 36, 22, 118, 40, 3);
    drawSkylight(ctx, 186, 22, 118, 40, 3);
    ctx.fillStyle = '#334155';
    rrect(ctx, 160, 24, 20, 36, 3);
    ctx.fill();
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(166, 28, 8, 28);
  }

  // Architectural Sky-Blue Signage Fascia positioned cleanly on the north header (y = 72..108)
  if (lvl === 8) {
    // Brushed-aluminum upper fascia crown bar
    const crownGrad = ctx.createLinearGradient(12, 66, 12, 76);
    crownGrad.addColorStop(0, '#f8fafc');
    crownGrad.addColorStop(0.55, '#cbd5e1');
    crownGrad.addColorStop(1, '#94a3b8');
    ctx.fillStyle = crownGrad;
    rrect(ctx, 12, 67, 316, 10, 4);
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    drawFasciaSign(ctx, 12, 72, 316, 36, 7, '#0284c7', '#0369a1', '#e0f2fe', 'KÖPÜKLÜ OTO YIKAMA', 19, '#ffffff');
  } else if (lvl >= 5) {
    drawFasciaSign(ctx, 14, 74, 312, 34, 7, '#0284c7', '#0369a1', '#bae6fd', 'OTO YIKAMA', 22, '#ffffff');
  } else {
    drawFasciaSign(
      ctx,
      rx - 2,
      lvl === 1 ? 76 : 74,
      rw + 4,
      lvl === 1 ? 28 : 32,
      6,
      '#0284c7',
      '#0369a1',
      '#bae6fd',
      'OTO YIKAMA',
      lvl === 1 ? 17 : 20,
      '#ffffff'
    );
  }

  // 7. Payment Kiosk (L4+, tucked neatly on lower-left flank outside the bay) & Entry Bollards (L7+)
  if (lvl >= 4) {
    const kx = 18;
    const ky = lvl >= 5 ? 250 : 254;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
    rrect(ctx, kx + 2, ky + 3, 28, 22, 4);
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    rrect(ctx, kx, ky, 28, 22, 4);
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(kx + 2, ky + 2, 24, 4.5);
    ctx.fillStyle = '#0f172a';
    rrect(ctx, kx + 4, ky + 9, 20, 9, 2);
    ctx.fill();
  }

  if (lvl >= 7) {
    drawBollard(ctx, 54, 279, '#f8fafc', '#0284c7', 5);
    drawBollard(ctx, 286, 279, '#f8fafc', '#0284c7', 5);
    if (lvl === 8) {
      drawBollard(ctx, 34, 279, '#0284c7', '#f8fafc', 4.6);
      drawBollard(ctx, 306, 279, '#0284c7', '#f8fafc', 4.6);
    }
  }
}

function drawCarWashNight(ctx: CanvasRenderingContext2D, _w: number, _h: number, level = 4): void {
  const lvl = clampFacilityLevel(level);

  // 1. Warm/crisp architectural bay worklights illuminating the wide-open drive-in floor (y = 130..278)
  if (lvl <= 2) {
    drawRadialLightPool(ctx, 170, 178, 92, 66, 'rgba(240, 249, 255, 0.54)', 'rgba(186, 230, 253, 0.16)');
    drawRadialLightPool(ctx, 170, 248, 72, 34, 'rgba(254, 243, 199, 0.44)', 'rgba(253, 224, 130, 0.12)');
    if (lvl === 1) {
      drawRadialLightPool(ctx, 54, 156, 26, 24, 'rgba(254, 243, 199, 0.45)', 'rgba(253, 224, 130, 0.12)');
    }
  } else if (lvl <= 4) {
    // Practical overhead north soffit wash + side bulkhead bay lamps
    drawRadialLightPool(ctx, 170, 148, 96, 48, 'rgba(240, 249, 255, 0.62)', 'rgba(186, 230, 253, 0.2)');
    drawRadialLightPool(ctx, 170, 224, 92, 54, 'rgba(254, 243, 199, 0.56)', 'rgba(253, 224, 130, 0.16)');
    drawRadialLightPool(ctx, 170, 278, 78, 24, 'rgba(254, 243, 199, 0.42)', 'rgba(253, 224, 130, 0.1)');
  } else {
    // L5-L8: Twin-bay warm-architectural wash floor illumination + inner wing window glow
    const warmMode = lvl === 8;
    const innerPool = warmMode ? 'rgba(254, 243, 199, 0.64)' : 'rgba(240, 249, 255, 0.62)';
    const midPool = warmMode ? 'rgba(253, 224, 130, 0.2)' : 'rgba(186, 230, 253, 0.2)';
    for (const laneCx of [114, 226]) {
      drawRadialLightPool(ctx, laneCx, 156, 62, 48, innerPool, midPool);
      drawRadialLightPool(ctx, laneCx, 226, 60, 48, 'rgba(254, 243, 199, 0.58)', 'rgba(253, 224, 130, 0.16)');
      drawRadialLightPool(ctx, laneCx, 278, 54, 22, 'rgba(254, 243, 199, 0.44)', 'rgba(253, 224, 130, 0.12)');
    }

    // Soft backlit frosted glass side inspection windows along inner wings
    ctx.fillStyle = warmMode ? 'rgba(254, 243, 199, 0.56)' : 'rgba(224, 242, 254, 0.5)';
    ctx.fillRect(48, 110, 7, 148);
    ctx.fillRect(285, 110, 7, 148);
  }

  // 2. North roof skylight warm interior glow (L7-L8)
  if (lvl === 7) {
    drawRadialLightPool(ctx, 170, 43, 108, 32, 'rgba(254, 243, 199, 0.46)', 'rgba(253, 224, 130, 0.14)');
    ctx.fillStyle = 'rgba(255, 246, 206, 0.78)';
    rrect(ctx, 78, 26, 184, 34, 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(51, 65, 85, 0.36)';
    for (let i = 1; i < 4; i++) {
      ctx.fillRect(78 + (184 / 4) * i - 1.5, 26, 3, 34);
    }
  } else if (lvl === 8) {
    for (const sx of [36, 186]) {
      drawRadialLightPool(ctx, sx + 59, 42, 72, 32, 'rgba(254, 243, 199, 0.52)', 'rgba(253, 224, 130, 0.16)');
      ctx.fillStyle = 'rgba(255, 246, 206, 0.82)';
      rrect(ctx, sx + 4, 26, 110, 32, 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(51, 65, 85, 0.36)';
      for (let i = 1; i < 3; i++) {
        ctx.fillRect(sx + 4 + (110 / 3) * i - 1.5, 26, 3, 32);
      }
    }
  }

  // 3. Practical backlit sheen along north signage fascia (y = 74..106)
  const fX = lvl === 1 ? 58 : lvl === 2 ? 30 : lvl <= 4 ? 20 : 16;
  const fW = 340 - fX * 2;
  ctx.fillStyle = lvl === 8 ? 'rgba(254, 243, 199, 0.2)' : 'rgba(224, 242, 254, 0.15)';
  rrect(ctx, fX, 76, fW, 28, 5);
  ctx.fill();

  // 4. Payment kiosk subtle display glow (L4+)
  if (lvl >= 4) {
    const ky = lvl >= 5 ? 250 : 254;
    drawRadialLightPool(ctx, 32, ky + 13, 22, 18, 'rgba(224, 242, 254, 0.42)', 'rgba(186, 230, 253, 0.12)');
    ctx.fillStyle = 'rgba(186, 230, 253, 0.86)';
    rrect(ctx, 22, ky + 9, 20, 9, 2);
    ctx.fill();
  }
}

function drawTireDay(ctx: CanvasRenderingContext2D, w: number, h: number, level = 4): void {
  const lvl = clampFacilityLevel(level);
  const padX = lvl === 1 ? 36 : lvl === 2 ? 22 : 14;
  const padY = lvl <= 2 ? 20 : 14;
  const padW = w - padX * 2;
  const padH = h - padY - 2; // Extends cleanly to y = 294 for seamless drive-in from y = 296

  // 1. Grounded concrete workshop base slab & directional shadow
  drawMultiLayerShadow(ctx, padX, padY, padW, padH, 10, 6, 8, lvl >= 5 ? 0.92 : 0.74);

  const baseGrad = ctx.createLinearGradient(padX, padY, padX, padY + padH);
  baseGrad.addColorStop(0, '#dde4ec');
  baseGrad.addColorStop(1, '#c5cfd9');
  ctx.fillStyle = baseGrad;
  rrect(ctx, padX, padY, padW, padH, 10);
  ctx.fill();
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // 2. Open-Roof / Cutaway-Front Light-Gray Epoxy Workshop Floor (x = 54..286, y = 106..294)
  const flX = 54;
  const flW = w - flX * 2; // 232px wide completely open bay
  const flY = 106;
  const flH = h - flY - 4;

  ctx.save();
  rrect(ctx, flX, flY, flW, flH, 4);
  const epoxyGrad = ctx.createLinearGradient(flX, flY, flX, flY + flH);
  if (lvl >= 5) {
    // Premium satin light-gray industrial epoxy coating (L5-L8)
    epoxyGrad.addColorStop(0, '#cfd8e3');
    epoxyGrad.addColorStop(0.35, '#e2e8f0');
    epoxyGrad.addColorStop(0.75, '#dce3ec');
    epoxyGrad.addColorStop(1, '#cbd5e1');
  } else {
    // Clean sealed light-gray garage concrete/epoxy floor (L1-L4)
    epoxyGrad.addColorStop(0, '#c8d2de');
    epoxyGrad.addColorStop(0.5, '#dae1ea');
    epoxyGrad.addColorStop(1, '#c5cfd9');
  }
  ctx.fillStyle = epoxyGrad;
  ctx.fill();
  ctx.clip();

  // Fine industrial epoxy aggregate speckle
  drawGravelTexture(ctx, flX + 2, flY + 2, flW - 4, flH - 16, 6220 + lvl, 280, [
    'rgba(255, 255, 255, 0.34)',
    'rgba(100, 116, 139, 0.16)',
    'rgba(51, 65, 85, 0.1)',
  ]);

  // Crisp light-gray workshop floor tile expansion joints
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.24)';
  ctx.lineWidth = 1;
  for (let gx = flX + 38; gx < flX + flW - 10; gx += 38) {
    ctx.beginPath();
    ctx.moveTo(gx, flY);
    ctx.lineTo(gx, 274);
    ctx.stroke();
  }
  for (let gy = 146; gy <= 266; gy += 40) {
    ctx.beginPath();
    ctx.moveTo(flX, gy);
    ctx.lineTo(flX + flW, gy);
    ctx.stroke();
  }

  // Subtle satin diagonal light sheen across epoxy floor
  const sheen = ctx.createLinearGradient(flX + 24, flY, flX + flW - 24, 274);
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0)');
  sheen.addColorStop(0.45, 'rgba(255, 255, 255, 0.2)');
  sheen.addColorStop(0.55, 'rgba(255, 255, 255, 0.04)');
  sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(flX, flY, flW, 170);

  // Subtle rubber tire roll-in wear trails leading from south apron onto lift ramps
  const laneCenters = lvl >= 5 ? [114, 226] : [170];
  const trackHalf = lvl >= 5 ? 19 : 24;
  ctx.fillStyle = 'rgba(51, 65, 85, 0.09)';
  for (const cx of laneCenters) {
    ctx.fillRect(cx - trackHalf - 5, 232, 10, 44);
    ctx.fillRect(cx + trackHalf - 5, 232, 10, 44);
  }

  // Soft interior shadow cast by left cutaway wall & north header onto workshop floor
  const westCast = ctx.createLinearGradient(flX, 0, flX + 14, 0);
  westCast.addColorStop(0, 'rgba(15, 23, 42, 0.28)');
  westCast.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = westCast;
  ctx.fillRect(flX, flY, 14, flH - 18);

  const northCast = ctx.createLinearGradient(0, 106, 0, 128);
  northCast.addColorStop(0, 'rgba(15, 23, 42, 0.36)');
  northCast.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = northCast;
  ctx.fillRect(flX, 106, flW, 22);

  // Beveled concrete drive-in apron lip at very bottom (y = 282..294)
  const rampGrad = ctx.createLinearGradient(0, 281, 0, 294);
  rampGrad.addColorStop(0, '#94a3b8');
  rampGrad.addColorStop(0.5, '#cbd5e1');
  rampGrad.addColorStop(1, '#dde4ec');
  ctx.fillStyle = rampGrad;
  ctx.fillRect(flX, 282, flW, 12);

  ctx.restore();

  // Yellow & black diagonal safety chevron garage entrance threshold strip (y = 274..282)
  const chX = flX + 2;
  const chW = flW - 4;
  const chY = 274;
  const chH = 8;
  ctx.save();
  ctx.beginPath();
  ctx.rect(chX, chY, chW, chH);
  ctx.clip();
  ctx.fillStyle = '#eab308';
  ctx.fillRect(chX, chY, chW, chH);
  ctx.fillStyle = '#1e293b';
  for (let sx = chX - 12; sx < chX + chW + 14; sx += 16) {
    ctx.beginPath();
    ctx.moveTo(sx, chY);
    ctx.lineTo(sx + 8, chY);
    ctx.lineTo(sx + 2, chY + chH);
    ctx.lineTo(sx - 6, chY + chH);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1;
  ctx.strokeRect(chX, chY, chW, chH);

  // 3. Crisp Yellow-and-Black Hydraulic Floor Lift(s) squarely at y = 148..235
  const drawHydraulicLift = (cx: number, compact: boolean, deluxe: boolean) => {
    const bayW = compact ? 98 : 136;
    const bayX = cx - bayW / 2;
    const bayY = 136;
    const bayH = 122;

    // Painted yellow-and-charcoal workshop lift zone border on light-gray epoxy
    ctx.save();
    ctx.fillStyle = 'rgba(234, 179, 8, 0.06)';
    rrect(ctx, bayX, bayY, bayW, bayH, 5);
    ctx.fill();
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 2.2;
    rrect(ctx, bayX, bayY, bayW, bayH, 5);
    ctx.stroke();
    // Corner black safety tick brackets
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2.2;
    for (const [kx, ky, dx, dy] of [
      [bayX, bayY, 10, 10],
      [bayX + bayW, bayY, -10, 10],
      [bayX, bayY + bayH, 10, -10],
      [bayX + bayW, bayY + bayH, -10, -10],
    ]) {
      ctx.beginPath();
      ctx.moveTo(kx, ky + dy);
      ctx.lineTo(kx, ky);
      ctx.lineTo(kx + dx, ky);
      ctx.stroke();
    }
    ctx.restore();

    // Recessed central dark-steel hydraulic cross-channel & oil drain pit
    const pitW = compact ? 52 : 66;
    const pitX = cx - pitW / 2;
    ctx.fillStyle = '#334155';
    rrect(ctx, pitX, 166, pitW, 52, 3);
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1;
    ctx.stroke();
    // Hydraulic cylinder piston rods inside central recessed bay
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(pitX + 4, 178, pitW - 8, 5);
    ctx.fillRect(pitX + 4, 201, pitW - 8, 5);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(cx - 10, 175, 20, 11);
    ctx.fillRect(cx - 10, 198, 20, 11);

    // Parallel yellow-and-black hydraulic floor lift ramps (y = 148..235)
    const rampW = compact ? 15 : 18;
    const rampOffset = compact ? 20 : 25;
    const rampY = 148;
    const rampH = 87;

    for (const rxPos of [cx - rampOffset - rampW / 2, cx + rampOffset - rampW / 2]) {
      // Ramp drop shadow on epoxy floor
      ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
      rrect(ctx, rxPos + 2.5, rampY + 3, rampW, rampH, 3);
      ctx.fill();

      // Main heavy safety-yellow hydraulic steel lift platform
      const rGrad = ctx.createLinearGradient(rxPos, rampY, rxPos + rampW, rampY);
      rGrad.addColorStop(0, '#fde047');
      rGrad.addColorStop(0.5, '#eab308');
      rGrad.addColorStop(1, '#ca8a04');
      ctx.fillStyle = rGrad;
      rrect(ctx, rxPos, rampY, rampW, rampH, 3);
      ctx.fill();
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.3;
      ctx.stroke();

      // Black anti-slip diamond-plate tread strip down center of ramp
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(rxPos + 3.5, rampY + 10, rampW - 7, rampH - 22);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.38)';
      ctx.lineWidth = 1;
      for (let ty = rampY + 15; ty < rampY + rampH - 14; ty += 8) {
        ctx.beginPath();
        ctx.moveTo(rxPos + 4.5, ty);
        ctx.lineTo(rxPos + rampW - 4.5, ty);
        ctx.stroke();
      }

      // North front wheel-stop chock bar on ramp
      ctx.fillStyle = '#0f172a';
      rrect(ctx, rxPos + 1.5, rampY + 2, rampW - 3, 6, 1.5);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.fillRect(rxPos + 3, rampY + 3.5, rampW - 6, 2);

      // South beveled drive-on approach lip with black-and-yellow hazard stripe
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(rxPos + 1, rampY + rampH - 10, rampW - 2, 9);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(rxPos + 3, rampY + rampH - 8, 4, 5);
      ctx.fillRect(rxPos + rampW - 7, rampY + rampH - 8, 4, 5);
    }

    // Twin hydraulic side lift columns + swing-out steel lift arms with black rubber pads (visible outside car!)
    const postW = compact ? 8 : 10;
    const postH = 18;
    const postY = 183;
    const leftPostX = bayX + 4;
    const rightPostX = bayX + bayW - postW - 4;

    // Angled heavy yellow/black lift arms extending inward from columns
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 4.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(leftPostX + postW, postY + 4);
    ctx.lineTo(cx - rampOffset, 168);
    ctx.moveTo(leftPostX + postW, postY + postH - 4);
    ctx.lineTo(cx - rampOffset, 214);
    ctx.moveTo(rightPostX, postY + 4);
    ctx.lineTo(cx + rampOffset, 168);
    ctx.moveTo(rightPostX, postY + postH - 4);
    ctx.lineTo(cx + rampOffset, 214);
    ctx.stroke();

    ctx.strokeStyle = deluxe ? '#facc15' : '#eab308';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(leftPostX + postW, postY + 4);
    ctx.lineTo(cx - rampOffset, 168);
    ctx.moveTo(leftPostX + postW, postY + postH - 4);
    ctx.lineTo(cx - rampOffset, 214);
    ctx.moveTo(rightPostX, postY + 4);
    ctx.lineTo(cx + rampOffset, 168);
    ctx.moveTo(rightPostX, postY + postH - 4);
    ctx.lineTo(cx + rampOffset, 214);
    ctx.stroke();

    // Rubber lift pads at arm tips
    ctx.fillStyle = '#0f172a';
    for (const [px, py] of [
      [cx - rampOffset, 168],
      [cx - rampOffset, 214],
      [cx + rampOffset, 168],
      [cx + rampOffset, 214],
    ]) {
      ctx.beginPath();
      ctx.arc(px, py, 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 0.9;
      ctx.stroke();
    }

    // Left & right hydraulic lift columns
    for (const px of [leftPostX, rightPostX]) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
      rrect(ctx, px + 2, postY + 2.5, postW, postH, 2);
      ctx.fill();
      ctx.fillStyle = '#1e293b';
      rrect(ctx, px, postY, postW, postH, 2);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      rrect(ctx, px + 1.5, postY + 2, postW - 3, postH - 4, 1.2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(px + 2.5, postY + postH * 0.5 - 1.5, postW - 5, 3);
    }

    // Subtle north-pointing entry arrow at south edge of bay
    ctx.strokeStyle = 'rgba(180, 83, 9, 0.55)';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 10, 250);
    ctx.lineTo(cx, 243);
    ctx.lineTo(cx + 10, 250);
    ctx.stroke();
  };

  if (lvl <= 4) {
    // L1-L4: Single wide centered yellow-and-black hydraulic floor lift bay
    drawHydraulicLift(170, false, lvl >= 3);
  } else {
    // L5-L8: Twin parallel yellow-and-black hydraulic floor lift bays (cx = 114 & cx = 226)
    drawHydraulicLift(114, true, lvl >= 7);
    drawHydraulicLift(226, true, lvl >= 7);

    // Flush yellow/black center aisle lane stripe between the two lift bays
    ctx.fillStyle = '#334155';
    ctx.fillRect(168.5, 138, 3, 122);
    ctx.fillStyle = '#eab308';
    for (let dy = 142; dy < 252; dy += 16) {
      ctx.fillRect(168.5, dy, 3, 8);
    }
  }

  // 4. Interior Back Mechanic Workbench Strip (y = 108..126, cleanly north of car bay y = 128..296)
  ctx.fillStyle = '#475569';
  rrect(ctx, flX + 6, 109, flW - 12, 16, 2);
  ctx.fill();
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1.1;
  ctx.stroke();
  // Brushed stainless workbench counter top + tool drawers + wheel balancer silhouette
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(flX + 9, 111, flW - 18, 10);
  ctx.fillStyle = '#d97706';
  ctx.fillRect(flX + 14, 113, 30, 6);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(flX + flW - 48, 112.5, 32, 7);
  if (lvl >= 4) {
    // Compact red wheel-balancer & diagnostic laptop on center back bench
    ctx.fillStyle = '#dc2626';
    rrect(ctx, 152, 112, 22, 8, 1.5);
    ctx.fill();
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(180, 113, 14, 6);
  }

  // 5. Left & Right Cutaway Side Walls + Side Workshop Props (strictly x = 14..54 and x = 286..326)
  // Left wall base structure
  const lwX = lvl === 1 ? 36 : lvl === 2 ? 24 : 14;
  const lwW = 54 - lwX;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
  rrect(ctx, lwX + 3, 102, lwW, 174, 5);
  ctx.fill();
  const lwGrad = ctx.createLinearGradient(lwX, 100, lwX + lwW, 100);
  lwGrad.addColorStop(0, '#cbd5e1');
  lwGrad.addColorStop(0.65, '#e2e8f0');
  lwGrad.addColorStop(1, '#94a3b8');
  ctx.fillStyle = lwGrad;
  rrect(ctx, lwX, 100, lwW, 174, 5);
  ctx.fill();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.3;
  ctx.stroke();
  // Amber safety trim along cutaway left parapet
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(lwX + 2, 106, 4, 162);

  // Right wall base structure
  const rwW = lvl === 1 ? 18 : 40;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
  rrect(ctx, 288, 102, rwW, 174, 5);
  ctx.fill();
  const rwGrad = ctx.createLinearGradient(286, 100, 286 + rwW, 100);
  rwGrad.addColorStop(0, '#94a3b8');
  rwGrad.addColorStop(0.35, '#e2e8f0');
  rwGrad.addColorStop(1, '#cbd5e1');
  ctx.fillStyle = rwGrad;
  rrect(ctx, 286, 100, rwW, 174, 5);
  ctx.fill();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.3;
  ctx.stroke();
  if (lvl === 1) {
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(286 + rwW - 6, 106, 4, 162);
  }

  // L3+: External blue/steel air-compressor tank & coiled yellow hose on west flank (x = 18..50)
  if (lvl >= 3) {
    drawAirCompressor(ctx, 18, 114, 32, 92);
  }

  // L6+: Red rolling mechanic tool chest station tucked on lower-west cutaway wall (x = 17..51)
  if (lvl >= 6) {
    const tcX = 17;
    const tcY = 216;
    const tcW = 34;
    const tcH = 48;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
    rrect(ctx, tcX + 2.5, tcY + 3, tcW, tcH, 3);
    ctx.fill();
    const cabGrad = ctx.createLinearGradient(tcX, tcY, tcX, tcY + tcH);
    cabGrad.addColorStop(0, '#ef4444');
    cabGrad.addColorStop(1, '#b91c1c');
    ctx.fillStyle = cabGrad;
    rrect(ctx, tcX, tcY, tcW, tcH, 3);
    ctx.fill();
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    // Dark rubber top work mat + silver wrench silhouette + brushed drawer pulls
    ctx.fillStyle = '#1e293b';
    rrect(ctx, tcX + 3, tcY + 4, tcW - 6, 26, 2);
    ctx.fill();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(tcX + 8, tcY + 20);
    ctx.lineTo(tcX + 24, tcY + 11);
    ctx.stroke();
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(tcX + 5, tcY + 34, tcW - 10, 2.5);
    ctx.fillRect(tcX + 5, tcY + 40, tcW - 10, 2.5);
  }

  // L2+: Stacked Black Rubber Tire Rack with 5-spoke silver alloy rims along east side wall (x = 287..325)
  if (lvl >= 2) {
    const rackX = 287;
    const rackY = 110;
    const rackW = 38;
    const rackH = 158;
    ctx.fillStyle = '#cfd7e2';
    rrect(ctx, rackX, rackY, rackW, rackH, 5);
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = '#475569';
    ctx.fillRect(rackX + 6, rackY + 6, 2.5, rackH - 12);
    ctx.fillRect(rackX + rackW - 8.5, rackY + 6, 2.5, rackH - 12);

    const tireCount = lvl <= 4 ? 4 : 5;
    const stepY = lvl <= 4 ? 36 : 29;
    const startY = rackY + (lvl <= 4 ? 24 : 20);
    for (let i = 0; i < tireCount; i++) {
      const tcx = rackX + rackW / 2;
      const tcy = startY + i * stepY;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
      ctx.beginPath();
      ctx.arc(tcx + 2, tcy + 2.5, 12.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(tcx, tcy, 11.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(tcx, tcy, 10, 0, Math.PI * 2);
      ctx.stroke();
      const rimGrad = ctx.createRadialGradient(tcx - 2, tcy - 2, 1, tcx, tcy, 6.8);
      rimGrad.addColorStop(0, '#f8fafc');
      rimGrad.addColorStop(0.65, '#cbd5e1');
      rimGrad.addColorStop(1, '#64748b');
      ctx.fillStyle = rimGrad;
      ctx.beginPath();
      ctx.arc(tcx, tcy, 6.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.1;
      for (let s = 0; s < 5; s++) {
        const a = (s / 5) * Math.PI * 2 + i * 0.3;
        ctx.beginPath();
        ctx.moveTo(tcx + Math.cos(a) * 1.8, tcy + Math.sin(a) * 1.8);
        ctx.lineTo(tcx + Math.cos(a) * 5.8, tcy + Math.sin(a) * 5.8);
        ctx.stroke();
      }
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.arc(tcx, tcy, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Covered steel lean-to shelter purlins over tire rack (L4+)
    if (lvl >= 4) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.12)';
      ctx.fillRect(rackX + 2, rackY + 2, 6, rackH - 4);
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2.2;
      for (const py of [rackY + 8, rackY + rackH * 0.38, rackY + rackH * 0.68, rackY + rackH - 8]) {
        ctx.beginPath();
        ctx.moveTo(rackX - 1, py);
        ctx.lineTo(rackX + rackW, py);
        ctx.stroke();
      }
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(rackX + rackW - 2, rackY + 4);
      ctx.lineTo(rackX + rackW - 2, rackY + rackH - 4);
      ctx.stroke();
    }
  }

  // 6. Standing-Seam Brushed Zinc/Steel Back Workshop Roof & Fascia Sign (strictly y = 14..108)
  const rx = lvl === 1 ? 36 : lvl === 2 ? 22 : 14;
  const ry = lvl <= 2 ? 20 : 14;
  const rw = w - rx * 2;
  const rh = lvl <= 2 ? 62 : 66;

  drawMultiLayerShadow(ctx, rx, ry, rw, rh + 24, 8, 6, 9, lvl >= 5 ? 0.94 : 0.82);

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
    ctx.fillRect(sx - 1, ry + 3, 1.4, rh - 6);
    ctx.fillStyle = 'rgba(51, 65, 85, 0.32)';
    ctx.fillRect(sx + 0.5, ry + 3, 1.6, rh - 6);
  }

  const ridgeY = ry + rh * 0.48;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.2)';
  ctx.fillRect(rx, ridgeY + 2.5, rw, 4);
  const ridgeGrad = ctx.createLinearGradient(0, ridgeY - 3, 0, ridgeY + 3);
  ridgeGrad.addColorStop(0, '#f8fafc');
  ridgeGrad.addColorStop(0.5, '#dbe3ec');
  ridgeGrad.addColorStop(1, '#94a3b8');
  ctx.fillStyle = ridgeGrad;
  ctx.fillRect(rx, ridgeY - 3, rw, 6);
  ctx.restore();

  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.8;
  rrect(ctx, rx, ry, rw, rh, 8);
  ctx.stroke();

  // Rooftop Mechanicals & Skylights Progression along back roof (y = 20..70)
  if (lvl >= 4 && lvl <= 6) {
    // Galvanized rooftop exhaust vent stacks with rain caps
    const ventPositions: [number, number][] =
      lvl === 4
        ? [[256, 44]]
        : [
            [62, 44],
            [102, 44],
          ];
    for (const [vx, vy] of ventPositions) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.26)';
      ctx.beginPath();
      ctx.arc(vx + 3, vy + 3.5, 10.5, 0, Math.PI * 2);
      ctx.fill();
      const capGrad = ctx.createRadialGradient(vx - 3, vy - 3, 1.5, vx, vy, 10);
      capGrad.addColorStop(0, '#f8fafc');
      capGrad.addColorStop(0.6, '#cbd5e1');
      capGrad.addColorStop(1, '#64748b');
      ctx.fillStyle = capGrad;
      ctx.beginPath();
      ctx.arc(vx, vy, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.arc(vx, vy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Pneumatic compressor extraction louver housing on north roof (L5-L6)
  if (lvl === 5 || lvl === 6) {
    const cx = 216;
    const cy = 26;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
    rrect(ctx, cx + 3, cy + 4, 72, 34, 4);
    ctx.fill();
    const compGrad = ctx.createLinearGradient(cx, cy, cx + 72, cy + 34);
    compGrad.addColorStop(0, '#e2e8f0');
    compGrad.addColorStop(1, '#94a3b8');
    ctx.fillStyle = compGrad;
    rrect(ctx, cx, cy, 72, 34, 4);
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.fillStyle = '#0284c7';
    rrect(ctx, cx + 6, cy + 7, 16, 20, 4);
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.2;
    for (let lx = cx + 28; lx < cx + 66; lx += 7) {
      ctx.beginPath();
      ctx.moveTo(lx, cy + 6);
      ctx.lineTo(lx, cy + 28);
      ctx.stroke();
    }
  }

  // L7: North industrial 5-pane glass skylight strip + exhaust cowl
  if (lvl === 7) {
    drawSkylight(ctx, 36, 24, 214, 36, 5);
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.arc(286, 42, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.arc(286, 42, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // L8 Flagship: Rooftop HVAC condenser unit + Dual architectural workshop skylights
  if (lvl === 8) {
    drawHvacUnit(ctx, 26, 22, 62, 38);
    drawSkylight(ctx, 134, 22, 180, 38, 4);
  }

  // Architectural Amber Fascia Sign + L7/L8 Digital Alignment Diagnostics Board (strictly y = 72..108)
  if (lvl <= 4) {
    drawFasciaSign(
      ctx,
      rx - 2,
      74,
      rw + 4,
      32,
      6,
      '#f59e0b',
      '#d97706',
      '#1e293b',
      lvl === 1 ? 'LASTİK' : 'LASTİK & BAKIM',
      lvl === 1 ? 18 : 19,
      '#ffffff'
    );
  } else if (lvl <= 6) {
    drawFasciaSign(ctx, 14, 74, 312, 34, 7, '#f59e0b', '#d97706', '#1e293b', 'LASTİK & BAKIM', 22, '#ffffff');
  } else if (lvl === 7) {
    drawFasciaSign(ctx, 14, 74, 246, 34, 7, '#f59e0b', '#d97706', '#1e293b', 'LASTİK & BAKIM', 20, '#ffffff');
    drawDiagnosticsSign(ctx, 264, 74, 62, 34);
  } else {
    // L8 Flagship: Brushed-steel architectural crown + flagship fascia + digital diagnostics board
    const steelCrown = ctx.createLinearGradient(12, 66, 12, 76);
    steelCrown.addColorStop(0, '#f8fafc');
    steelCrown.addColorStop(0.55, '#cbd5e1');
    steelCrown.addColorStop(1, '#64748b');
    ctx.fillStyle = steelCrown;
    rrect(ctx, 12, 67, 316, 10, 4);
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    drawFasciaSign(ctx, 12, 72, 248, 36, 7, '#f59e0b', '#b45309', '#0f172a', 'LASTİK & OTO BAKIM', 18, '#ffffff');
    drawDiagnosticsSign(ctx, 264, 74, 64, 34);
  }

  // 7. L7-L8: Yellow-and-black safety bollards flanking outer garage entrance corners
  if (lvl >= 7) {
    drawBollard(ctx, 48, 280, '#eab308', '#1e293b', 5);
    drawBollard(ctx, 292, 280, '#eab308', '#1e293b', 5);
  }
}

function drawTireNight(ctx: CanvasRenderingContext2D, _w: number, _h: number, level = 4): void {
  const lvl = clampFacilityLevel(level);

  // 1. Warm amber-white industrial bay lighting illuminating the cutaway epoxy floor & hydraulic lifts
  if (lvl <= 4) {
    // Single centered hydraulic lift bay illumination
    drawRadialLightPool(ctx, 170, 174, 96, 56, 'rgba(255, 242, 198, 0.68)', 'rgba(251, 191, 36, 0.2)');
    drawRadialLightPool(ctx, 170, 244, 86, 40, 'rgba(255, 238, 192, 0.56)', 'rgba(251, 191, 36, 0.16)');
    if (lvl >= 2) {
      // Soft side sconce illuminating east stacked tire rack
      drawRadialLightPool(ctx, 304, 186, 30, 56, 'rgba(254, 243, 199, 0.34)', 'rgba(251, 191, 36, 0.1)');
    }
    if (lvl >= 3) {
      // Soft worklamp near west air compressor
      drawRadialLightPool(ctx, 34, 162, 28, 36, 'rgba(254, 243, 199, 0.36)', 'rgba(251, 191, 36, 0.1)');
    }
  } else {
    // L5-L8: Dual high-bay warm amber-white workshop floodlights over both hydraulic lift bays
    for (const cx of [114, 226]) {
      drawRadialLightPool(
        ctx,
        cx,
        168,
        lvl === 8 ? 72 : 66,
        52,
        lvl === 8 ? 'rgba(255, 244, 204, 0.74)' : 'rgba(255, 240, 196, 0.68)',
        'rgba(251, 191, 36, 0.2)'
      );
      drawRadialLightPool(
        ctx,
        cx,
        244,
        64,
        36,
        'rgba(255, 238, 192, 0.58)',
        'rgba(251, 191, 36, 0.16)'
      );
    }

    // Soft side sconce on east tire rack & west compressor / red tool chest
    drawRadialLightPool(ctx, 304, 188, 32, 60, 'rgba(254, 243, 199, 0.36)', 'rgba(251, 191, 36, 0.1)');
    if (lvl >= 6) {
      drawRadialLightPool(ctx, 34, 238, 30, 30, 'rgba(254, 243, 199, 0.48)', 'rgba(251, 191, 36, 0.14)');
    }
  }

  // 2. North roof skylight warm interior glow (L7-L8)
  if (lvl === 7) {
    drawRadialLightPool(ctx, 143, 42, 118, 28, 'rgba(254, 240, 188, 0.46)', 'rgba(251, 191, 36, 0.14)');
    ctx.fillStyle = 'rgba(255, 243, 199, 0.78)';
    rrect(ctx, 40, 28, 206, 28, 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(51, 65, 85, 0.42)';
    for (let i = 1; i < 5; i++) {
      ctx.fillRect(40 + (206 / 5) * i - 1.5, 28, 3, 28);
    }
  } else if (lvl === 8) {
    drawRadialLightPool(ctx, 224, 41, 102, 28, 'rgba(254, 240, 188, 0.5)', 'rgba(251, 191, 36, 0.15)');
    ctx.fillStyle = 'rgba(255, 243, 199, 0.8)';
    rrect(ctx, 138, 26, 172, 30, 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(51, 65, 85, 0.42)';
    for (let i = 1; i < 4; i++) {
      ctx.fillRect(138 + (172 / 4) * i - 1.5, 26, 3, 30);
    }
  }

  // 3. Digital alignment/diagnostics board crisp readout glow (L7-L8)
  if (lvl >= 7) {
    drawRadialLightPool(ctx, 295, 91, 34, 22, 'rgba(16, 185, 129, 0.34)', 'rgba(251, 191, 36, 0.1)');
    ctx.fillStyle = 'rgba(52, 211, 153, 0.84)';
    rrect(ctx, 271, 80, 20, 4, 1.5);
    ctx.fill();
    rrect(ctx, 299, 80, 20, 4, 1.5);
    ctx.fill();
    ctx.fillStyle = 'rgba(251, 191, 36, 0.86)';
    rrect(ctx, 271, 98, 17, 4, 1.5);
    ctx.fill();
  }

  // 4. Subtle practical backlit wash along north amber fascia (y = 74..106)
  const fX = lvl === 1 ? 38 : lvl === 2 ? 24 : 18;
  const fW = lvl >= 7 ? 240 : 340 - fX * 2;
  ctx.fillStyle = lvl === 8 ? 'rgba(254, 243, 199, 0.2)' : 'rgba(254, 243, 199, 0.14)';
  rrect(ctx, fX, 76, fW, 28, 5);
  ctx.fill();
}

function drawEvDay(ctx: CanvasRenderingContext2D, w: number, h: number, level = 4): void {
  const lvl = clampFacilityLevel(level);
  const px = lvl <= 2 ? 20 : 12;
  const py = lvl <= 2 ? 18 : 14;
  const pw = w - px * 2;
  const ph = h - py - 2; // Extends cleanly to y = 294 for seamless drive-in from y = 296

  // 1. Concrete pad (L1-L2) evolving into large-format architectural stone paver plaza (L3-L8)
  drawMultiLayerShadow(ctx, px, py, pw, ph, 10, 6, 7, 0.72);
  const plazaGrad = ctx.createLinearGradient(px, py, px + pw, py + ph);
  if (lvl <= 2) {
    plazaGrad.addColorStop(0, '#e3e8ee');
    plazaGrad.addColorStop(1, '#ccd4df');
  } else {
    plazaGrad.addColorStop(0, '#eef2f6');
    plazaGrad.addColorStop(0.68, '#dce3ec');
    plazaGrad.addColorStop(1, '#cfd7e3');
  }
  ctx.fillStyle = plazaGrad;
  rrect(ctx, px, py, pw, ph, 10);
  ctx.fill();

  ctx.save();
  rrect(ctx, px, py, pw, ph, 10);
  ctx.clip();

  if (lvl <= 2) {
    // Bare concrete aggregate texture & expansion joints
    drawGravelTexture(ctx, px + 4, py + 4, pw - 8, ph - 34, 7010 + lvl, 220, [
      'rgba(255, 255, 255, 0.24)',
      'rgba(100, 116, 139, 0.2)',
    ]);
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.34)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(170, py);
    ctx.lineTo(170, 264);
    ctx.moveTo(px, 192);
    ctx.lineTo(px + pw, 192);
    ctx.stroke();
  } else {
    // Architectural stone paver grid across the charging apron
    ctx.strokeStyle = lvl >= 6 ? 'rgba(148, 163, 184, 0.42)' : 'rgba(148, 163, 184, 0.32)';
    ctx.lineWidth = 1;
    for (let gx = px + 28; gx < px + pw; gx += 28) {
      ctx.beginPath();
      ctx.moveTo(gx, py);
      ctx.lineTo(gx, 264);
      ctx.stroke();
    }
    for (let gy = py + 28; gy < 264; gy += 28) {
      ctx.beginPath();
      ctx.moveTo(px, gy);
      ctx.lineTo(px + pw, gy);
      ctx.stroke();
    }
  }

  // Dark asphalt drive-in approach apron along south entrance edge (y = 262..294)
  const aspY = 262;
  const aspH = py + ph - aspY;
  const aspGrad = ctx.createLinearGradient(0, aspY, 0, py + ph);
  aspGrad.addColorStop(0, '#4b5563');
  aspGrad.addColorStop(1, '#374151');
  ctx.fillStyle = aspGrad;
  ctx.fillRect(px, aspY, pw, aspH);
  // Crisp light concrete transition curb strip
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(px, aspY - 2.5, pw, 3.5);

  // Subtle white drive-in lane ticks along south asphalt edge
  ctx.fillStyle = 'rgba(248, 250, 252, 0.68)';
  if (lvl >= 5) {
    for (const lx of [58, 132, 208, 282]) {
      ctx.fillRect(lx - 2, aspY + 7, 4, 18);
    }
  } else {
    ctx.fillRect(168, aspY + 7, 4, 18);
    ctx.fillRect(62, aspY + 7, 4, 18);
    ctx.fillRect(274, aspY + 7, 4, 18);
  }
  ctx.restore();

  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.5;
  rrect(ctx, px, py, pw, ph, 10);
  ctx.stroke();

  // 2. Raised Back Charger Island Curb (y = 86..124, cleanly behind the y = 126..296 drive-in zone)
  const curbX = lvl <= 2 ? 32 : 18;
  const curbW = w - curbX * 2;
  const curbY = 86;
  const curbH = 38;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.18)';
  rrect(ctx, curbX + 2, curbY + 4, curbW, curbH, 6);
  ctx.fill();
  const curbGrad = ctx.createLinearGradient(curbX, curbY, curbX, curbY + curbH);
  curbGrad.addColorStop(0, '#e2e8f0');
  curbGrad.addColorStop(0.75, '#cbd5e1');
  curbGrad.addColorStop(1, '#94a3b8');
  ctx.fillStyle = curbGrad;
  rrect(ctx, curbX, curbY, curbW, curbH, 6);
  ctx.fill();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  // Clean emerald accent edge line along front face of charger curb
  ctx.fillStyle = '#059669';
  ctx.fillRect(curbX + 6, curbY + curbH - 3.5, curbW - 12, 2.5);

  // 3. Open Drive-In EV Charging Bays (y = 128..256) with rubber wheel stops near y = 134
  const bayCenters = lvl >= 5 ? [96, 170, 244] : lvl >= 4 ? [113, 227] : [113];
  const bayW = lvl >= 5 ? 68 : 92;
  const bayY = 129;
  const bayH = 126;

  if (lvl === 1) {
    // L1: Bare concrete single bay outline + rubber wheel stop at y = 134
    const cx = 113;
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.5)';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([6, 4]);
    rrect(ctx, cx - bayW / 2, bayY, bayW, bayH, 6);
    ctx.stroke();
    ctx.setLineDash([]);

    // Rubber wheel stop at y = 134
    const wsX = cx - 26;
    const wsY = 133;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    rrect(ctx, wsX + 2, wsY + 2, 52, 7, 2.5);
    ctx.fill();
    ctx.fillStyle = '#1e293b';
    rrect(ctx, wsX, wsY, 52, 7, 2.5);
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(wsX + 7, wsY + 1.5, 11, 4);
    ctx.fillRect(wsX + 34, wsY + 1.5, 11, 4);
  } else {
    // L2+: Crisp emerald-green painted EV parking bay frames, rubber wheel stops near y = 134 & EV lightning emblems
    for (const cx of bayCenters) {
      const bx = cx - bayW / 2;

      ctx.fillStyle = 'rgba(5, 150, 105, 0.14)';
      rrect(ctx, bx, bayY, bayW, bayH, 7);
      ctx.fill();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.8;
      rrect(ctx, bx, bayY, bayW, bayH, 7);
      ctx.stroke();

      ctx.strokeStyle = '#059669';
      ctx.lineWidth = 1.8;
      rrect(ctx, bx + 3.5, bayY + 3.5, bayW - 7, bayH - 7, 4.5);
      ctx.stroke();

      // Beveled black rubber & white-striped wheel stop squarely near y = 134
      const wsW = lvl >= 5 ? 44 : 56;
      const wsX = cx - wsW / 2;
      const wsY = 133;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
      rrect(ctx, wsX + 1.8, wsY + 2, wsW, 7.5, 2.8);
      ctx.fill();
      ctx.fillStyle = '#1e293b';
      rrect(ctx, wsX, wsY, wsW, 7.5, 2.8);
      ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(wsX + 6, wsY + 1.5, 10, 4.5);
      ctx.fillRect(wsX + wsW - 16, wsY + 1.5, 10, 4.5);

      // Clean geometric EV lightning-plug pavement marking (centered around y = 204)
      const ey = 204;
      const er = lvl >= 5 ? 16 : 19;
      ctx.strokeStyle = 'rgba(5, 150, 105, 0.72)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(cx, ey, er, 0, Math.PI * 2);
      ctx.stroke();

      const scale = lvl >= 5 ? 0.84 : 1;
      ctx.fillStyle = '#059669';
      ctx.beginPath();
      ctx.moveTo(cx + 3 * scale, ey - 13 * scale);
      ctx.lineTo(cx - 9 * scale, ey + 1.5 * scale);
      ctx.lineTo(cx - 0.5 * scale, ey + 1.5 * scale);
      ctx.lineTo(cx - 3 * scale, ey + 13 * scale);
      ctx.lineTo(cx + 9 * scale, ey - 1.5 * scale);
      ctx.lineTo(cx + 0.5 * scale, ey - 1.5 * scale);
      ctx.closePath();
      ctx.fill();

      // L8 Flagship: Subtle north-pointing entry arrow on south asphalt apron
      if (lvl === 8) {
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.65)';
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(cx - 9, 281);
        ctx.lineTo(cx, 273);
        ctx.lineTo(cx + 9, 281);
        ctx.stroke();
      }
    }

    // L2-L3: Subtle dashed future-expansion bay on right half
    if (lvl <= 3) {
      ctx.strokeStyle = 'rgba(100, 116, 139, 0.36)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([6, 4]);
      rrect(ctx, 227 - 44, bayY + 2, 88, bayH - 4, 6);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  // 4. L7-L8: Landscaped Side Planters, Warm Cedar Driver Waiting Bench & Entry Bollards
  if (lvl >= 7) {
    // Left landscaped stone planter island tucked safely on outer west flank (x = 18..50)
    const ix = 20;
    const iy = 140;
    const iw = 30;
    const ih = 104;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.18)';
    rrect(ctx, ix + 2.5, iy + 3.5, iw, ih, 10);
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    rrect(ctx, ix, iy, iw, ih, 10);
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.fillStyle = '#4c3b2e';
    rrect(ctx, ix + 3.5, iy + 3.5, iw - 7, ih - 7, 8);
    ctx.fill();
    drawShrub(ctx, ix + iw / 2, iy + 28, 10.5, 7101);
    drawShrub(ctx, ix + iw / 2, iy + 74, 11, 7102);

    // Right flank: Warm cedar wooden-slat driver waiting bench (x = 290..318, y = 140..198)
    const bx = 290;
    const by = 140;
    const bw = 27;
    const bh = 58;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
    rrect(ctx, bx + 2.5, by + 3.5, bw, bh, 4);
    ctx.fill();
    ctx.fillStyle = '#334155';
    ctx.fillRect(bx + 2, by + 6, bw - 4, 4);
    ctx.fillRect(bx + 2, by + bh - 10, bw - 4, 4);
    const slatW = 5.2;
    for (let sx = bx + 2; sx < bx + bw - 3; sx += slatW + 1.4) {
      ctx.fillStyle = '#c48a52';
      rrect(ctx, sx, by, slatW, bh, 1.5);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 246, 224, 0.28)';
      ctx.fillRect(sx + 0.8, by + 1, 1.4, bh - 2);
      ctx.strokeStyle = '#7c4a21';
      ctx.lineWidth = 0.8;
      ctx.strokeRect(sx, by, slatW, bh);
    }

    // Small landscaped shrub planter below bench on east flank
    ctx.fillStyle = '#e2e8f0';
    rrect(ctx, 289, 206, 29, 36, 8);
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#4c3b2e';
    rrect(ctx, 292.5, 209.5, 22, 29, 6);
    ctx.fill();
    drawShrub(ctx, 303.5, 224, 9.5, 7103);

    // White-and-emerald entry safety bollards flanking outer plaza corners
    drawBollard(ctx, 54, 256, '#f8fafc', '#059669', 4.6);
    drawBollard(ctx, 286, 256, '#f8fafc', '#059669', 4.6);
  }

  // L8 Flagship: Architectural tempered-glass windbreak screens framing outer plaza flanks
  if (lvl === 8) {
    for (const gx of [14, 320]) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.2)';
      ctx.fillRect(gx + 2.5, 138, 6, 108);
      ctx.fillStyle = 'rgba(186, 230, 253, 0.62)';
      rrect(ctx, gx, 136, 6, 108, 2);
      ctx.fill();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#1e293b';
      for (const pyPost of [138, 172, 206, 240]) {
        ctx.fillRect(gx - 1, pyPost, 8, 3.8);
      }
    }
  }

  // 5. Sleek White-and-Emerald DC Fast Charger Pedestal(s) cleanly along Back Curb (y = 92..120)
  for (const cx of bayCenters) {
    const pedW = lvl >= 5 ? 40 : 46;
    const pedH = 26;
    const pedX = cx - pedW / 2;
    const pedY = 93;

    // Protective brushed-steel crash hoops flanking pedestal
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(pedX - 6, pedY + 4);
    ctx.lineTo(pedX - 6, pedY + pedH - 2);
    ctx.moveTo(pedX + pedW + 6, pedY + 4);
    ctx.lineTo(pedX + pedW + 6, pedY + pedH - 2);
    ctx.stroke();

    // Grounded drop shadow on curb
    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    rrect(ctx, pedX + 2.5, pedY + 4, pedW, pedH, 5);
    ctx.fill();

    // Heavy black DC charging cable(s) holstered on pedestal sides (ready for StationScene live cable!)
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = lvl >= 4 ? 3.2 : 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pedX + pedW - 2, pedY + 11);
    ctx.bezierCurveTo(pedX + pedW + 9, pedY + 11, pedX + pedW + 10, pedY + 25, pedX + pedW - 4, pedY + 23);
    ctx.stroke();
    if (lvl >= 4) {
      ctx.beginPath();
      ctx.moveTo(pedX + 2, pedY + 11);
      ctx.bezierCurveTo(pedX - 9, pedY + 11, pedX - 10, pedY + 25, pedX + 4, pedY + 23);
      ctx.stroke();
      // Coiled liquid-cooled DC cable loop ring
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(pedX + pedW + 6, pedY + 18, 3.8, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Matte-white aluminum pedestal chassis
    const pedGrad = ctx.createLinearGradient(pedX, pedY, pedX, pedY + pedH);
    pedGrad.addColorStop(0, '#ffffff');
    pedGrad.addColorStop(1, '#dce5ef');
    ctx.fillStyle = pedGrad;
    rrect(ctx, pedX, pedY, pedW, pedH, 5);
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // Emerald architectural side bands
    ctx.fillStyle = '#059669';
    rrect(ctx, pedX + 2, pedY + 3.5, 4.5, pedH - 7, 1.8);
    ctx.fill();
    rrect(ctx, pedX + pedW - 6.5, pedY + 3.5, 4.5, pedH - 7, 1.8);
    ctx.fill();

    // Dark recessed glass status screen & crisp emerald charge bar
    ctx.fillStyle = '#0f172a';
    rrect(ctx, pedX + 9, pedY + 5, pedW - 18, 14, 2.5);
    ctx.fill();
    ctx.fillStyle = '#10b981';
    rrect(ctx, pedX + 11.5, pedY + 8.5, pedW - 23, 4.2, 1.8);
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(pedX + 11.5, pedY + 15, 9, 1.5);
  }

  // L6+: Digital charge-status totem pillar neatly mounted on left back curb flank (x = 22..46, y = 92..124)
  if (lvl >= 6) {
    const tx = 22;
    const ty = 92;
    const tw = 24;
    const th = 31;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.26)';
    rrect(ctx, tx + 2.5, ty + 3.5, tw, th, 4);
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
    ctx.fillStyle = '#059669';
    rrect(ctx, tx + 2, ty + 2, tw - 4, 4.5, 1.5);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    rrect(ctx, tx + 3, ty + 8.5, tw - 6, 18.5, 2);
    ctx.fill();
    ctx.fillStyle = '#10b981';
    rrect(ctx, tx + 5, ty + 11, 13, 3.2, 1);
    ctx.fill();
    ctx.fillStyle = '#38bdf8';
    rrect(ctx, tx + 5, ty + 17, 10, 3.2, 1);
    ctx.fill();
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(tx + 5, ty + 22.5, 14, 1.6);
  }

  // 6. Top Overhead Canopy & Photovoltaic Solar Array Strip (strictly within y = 14..96)
  if (lvl <= 2) {
    // L1-L2: Compact ground-mounted north EV sign header on back pad (no full canopy yet)
    drawFasciaSign(ctx, 74, 34, 192, 30, 6, '#059669', '#047857', '#f8fafc', 'EV ŞARJ', 19, '#ffffff');
    return;
  }

  const canX = lvl <= 4 ? 22 : lvl <= 7 ? 16 : 14;
  const canY = lvl <= 4 ? 18 : 14;
  const canW = w - canX * 2;
  const canH = lvl <= 4 ? 72 : 76; // Bottom at y = 90 (cleanly above pedestals y = 93..119!)

  drawMultiLayerShadow(ctx, canX, canY, canW, canH, 9, 6, 9, lvl >= 5 ? 0.9 : 0.78);

  const steelGrad = ctx.createLinearGradient(canX, canY, canX + canW, canY + canH);
  steelGrad.addColorStop(0, '#475569');
  steelGrad.addColorStop(0.5, '#334155');
  steelGrad.addColorStop(1, '#1e293b');
  ctx.fillStyle = steelGrad;
  rrect(ctx, canX, canY, canW, canH, 8);
  ctx.fill();

  if (lvl <= 4) {
    // L3-L4: Slim cantilevered brushed-aluminum overhead shade canopy
    const deckX = canX + 7;
    const deckY = canY + 6;
    const deckW = canW - 14;
    const deckH = 38;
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
    ctx.lineWidth = 3;
    rrect(ctx, canX + 4, canY + 4, canW - 8, 44, 5);
    ctx.stroke();

    const cols = lvl === 8 ? 6 : 5;
    drawSolarArray(ctx, canX + 8, canY + 7, canW - 16, 38, cols, 2, 3.5);

    // Warm architectural glulam cedar rafter ends peeking under canopy sides (L7-L8)
    if (lvl >= 7) {
      ctx.fillStyle = '#b8824e';
      for (const rxOff of [canX - 2, canX + canW - 4]) {
        for (const ryOff of [24, 40, 56]) {
          ctx.fillRect(rxOff, ryOff, 6, 6);
        }
      }
    }
  }

  // Integrated Emerald Canopy Fascia Sign along south lip of top canopy (y = 60..92, strictly inside y = 14..96)
  if (lvl === 8) {
    // Brushed-aluminum architectural crown above flagship fascia
    const crownGrad = ctx.createLinearGradient(canX, 55, canX, 64);
    crownGrad.addColorStop(0, '#f8fafc');
    crownGrad.addColorStop(0.55, '#cbd5e1');
    crownGrad.addColorStop(1, '#94a3b8');
    ctx.fillStyle = crownGrad;
    rrect(ctx, canX, 56, canW, 8, 3);
    ctx.fill();
  }

  drawFasciaSign(
    ctx,
    canX,
    lvl <= 4 ? 60 : 62,
    canW,
    30,
    6,
    '#059669',
    '#047857',
    '#f8fafc',
    lvl <= 4 ? 'EV ŞARJ' : lvl === 8 ? 'EV ULTRA HIZLI ŞARJ' : 'EV HIZLI ŞARJ',
    lvl === 8 ? 18 : 20,
    '#ffffff'
  );
  if (lvl >= 5) {
    ctx.fillStyle = '#c8925d';
    ctx.fillRect(canX + 4, 60, canW - 8, 2.5);
  }
}

function drawEvNight(ctx: CanvasRenderingContext2D, _w: number, _h: number, level = 4): void {
  const lvl = clampFacilityLevel(level);
  const bayCenters = lvl >= 5 ? [96, 170, 244] : lvl >= 4 ? [113, 227] : [113];

  // 1. Warm architectural canopy downlights illuminating the open drive-in EV charging bays (y = 135..268)
  if (lvl <= 2) {
    drawRadialLightPool(ctx, 113, 186, 62, 58, 'rgba(255, 248, 224, 0.48)', 'rgba(254, 243, 199, 0.14)');
  } else {
    const lamps =
      lvl === 3
        ? [113, 227]
        : lvl === 4
          ? [113, 170, 227]
          : lvl <= 7
            ? [96, 170, 244]
            : [64, 116, 170, 224, 276];
    for (const lx of lamps) {
      drawRadialLightPool(
        ctx,
        lx,
        186,
        lvl === 8 ? 64 : 60,
        lvl === 8 ? 68 : 62,
        lvl === 8 ? 'rgba(255, 248, 224, 0.62)' : 'rgba(255, 248, 224, 0.54)',
        'rgba(254, 243, 199, 0.18)'
      );
    }
  }

  // 2. Subtle crisp emerald status indicators on active DC fast charger pedestal(s) along back curb (y = 93..119)
  const pedW = lvl >= 5 ? 40 : 46;
  for (const cx of bayCenters) {
    drawRadialLightPool(ctx, cx, 106, 22, 14, 'rgba(16, 185, 129, 0.46)', 'rgba(16, 185, 129, 0.1)');
    ctx.fillStyle = 'rgba(52, 211, 153, 0.9)';
    rrect(ctx, cx - (pedW - 23) / 2, 101.5, pedW - 23, 4.2, 1.8);
    ctx.fill();
    ctx.fillStyle = 'rgba(16, 185, 129, 0.5)';
    rrect(ctx, cx - pedW / 2 + 2, 96.5, 4.5, 19, 1.8);
    ctx.fill();
    rrect(ctx, cx + pedW / 2 - 6.5, 96.5, 4.5, 19, 1.8);
    ctx.fill();
  }

  // 3. Digital charge-status totem pillar subtle glow on left curb flank (L6-L8)
  if (lvl >= 6) {
    drawRadialLightPool(ctx, 34, 108, 22, 18, 'rgba(16, 185, 129, 0.36)', 'rgba(56, 189, 248, 0.1)');
    ctx.fillStyle = 'rgba(52, 211, 153, 0.88)';
    rrect(ctx, 27, 103, 13, 3.2, 1);
    ctx.fill();
    ctx.fillStyle = 'rgba(125, 211, 252, 0.84)';
    rrect(ctx, 27, 109, 10, 3.2, 1);
    ctx.fill();
  }

  // 4. Gentle warm accent light near cedar waiting bench & planters (L7-L8)
  if (lvl >= 7) {
    drawRadialLightPool(ctx, 304, 174, 28, 38, 'rgba(254, 243, 199, 0.4)', 'rgba(253, 224, 130, 0.1)');
  }

  // 5. Practical backlit sheen along top canopy fascia sign (y = 62..90, L3+)
  if (lvl >= 3) {
    const fX = lvl <= 4 ? 26 : 18;
    const fW = 340 - fX * 2;
    ctx.fillStyle = lvl === 8 ? 'rgba(236, 253, 245, 0.22)' : 'rgba(236, 253, 245, 0.15)';
    rrect(ctx, fX, 64, fW, 24, 5);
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
