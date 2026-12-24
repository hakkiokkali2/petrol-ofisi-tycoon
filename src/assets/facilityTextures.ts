import Phaser from 'phaser';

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

function drawMarketDay(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  // 1. Sunlit paved front sidewalk apron
  const apX = 12;
  const apY = 222;
  const apW = w - 26;
  const apH = h - 236;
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

  // Crisp sidewalk paver grid lines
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

  // 2. Building main directional sunlight shadow
  drawMultiLayerShadow(ctx, 16, 16, 304, 234, 10, 10, 12, 1.0);

  // 3. Modern south glass storefront & warm timber slat facade
  const sfX = 18;
  const sfY = 218;
  const sfW = 300;
  const sfH = 34;

  // Base masonry plinth
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(sfX, sfY + sfH - 4, sfW, 4);

  // Warm vertical cedar timber slat walls flanking the entrance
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
  drawTimberPanel(sfX + 2, 82);
  drawTimberPanel(sfX + sfW - 84, 82);

  // Automatic sliding glass doors centered at x = 168
  const doorX = 102;
  const doorW = 132;
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(doorX - 2, sfY, doorW + 4, sfH);

  // Warm illuminated interior glimpse behind glass
  const intGrad = ctx.createLinearGradient(doorX, sfY, doorX, sfY + sfH);
  intGrad.addColorStop(0, '#b5d6ea');
  intGrad.addColorStop(0.55, '#d7ebf6');
  intGrad.addColorStop(1, '#f3e5c8');
  ctx.fillStyle = intGrad;
  ctx.fillRect(doorX + 2, sfY + 2, doorW - 4, sfH - 4);

  // Interior checkout & aisle hints
  ctx.fillStyle = 'rgba(71, 85, 105, 0.25)';
  ctx.fillRect(doorX + 10, sfY + 11, 24, 14);
  ctx.fillRect(doorX + doorW - 34, sfY + 11, 24, 14);
  drawGlassReflection(ctx, doorX + 2, sfY + 2, doorW - 4, sfH - 4, 0.42);

  // Anodized dark aluminum door mullions (sidelites + sliding center seam)
  ctx.fillStyle = '#334155';
  ctx.fillRect(doorX + 32, sfY, 3, sfH);
  ctx.fillRect(doorX + doorW - 35, sfY, 3, sfH);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(doorX + doorW / 2 - 1.2, sfY, 2.4, sfH);
  // Subtle white safety strip decals across sliding glass
  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.fillRect(doorX + 38, sfY + 21, 24, 2);
  ctx.fillRect(doorX + doorW / 2 + 4, sfY + 21, 24, 2);

  // Deep cast overhang shadow from awning onto top of storefront
  const overhangShadow = ctx.createLinearGradient(0, sfY + 4, 0, sfY + 18);
  overhangShadow.addColorStop(0, 'rgba(15, 23, 42, 0.48)');
  overhangShadow.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = overhangShadow;
  ctx.fillRect(sfX, sfY + 4, sfW, 14);

  // Ribbed dark charcoal welcome doormat outside sliding doors
  ctx.fillStyle = '#334155';
  rrect(ctx, 140, 253, 56, 11, 2);
  ctx.fill();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
  for (let my = 256; my <= 261; my += 2.5) {
    ctx.beginPath();
    ctx.moveTo(143, my);
    ctx.lineTo(193, my);
    ctx.stroke();
  }

  // 4. Multi-layered flat architectural roof with brushed-aluminum coping parapet
  const rx = 16;
  const ry = 16;
  const rw = 304;
  const rh = 178;

  // Outer parapet aluminum coping wall
  const copingGrad = ctx.createLinearGradient(rx, ry, rx + rw, ry + rh);
  copingGrad.addColorStop(0, '#f8fafc');
  copingGrad.addColorStop(0.5, '#dde5ee');
  copingGrad.addColorStop(1, '#a9b6c6');
  ctx.fillStyle = copingGrad;
  rrect(ctx, rx, ry, rw, rh, 10);
  ctx.fill();
  ctx.strokeStyle = '#7c8b9e';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Top-left sunlit coping edge highlight
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(rx + 4, ry + rh - 12);
  ctx.lineTo(rx + 4, ry + 8);
  ctx.quadraticCurveTo(rx + 4, ry + 3, rx + 10, ry + 3);
  ctx.lineTo(rx + rw - 10, ry + 3);
  ctx.stroke();

  // Mitered aluminum coping corner seams
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.45)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(rx + 2, ry + 2);
  ctx.lineTo(rx + 14, ry + 14);
  ctx.moveTo(rx + rw - 2, ry + 2);
  ctx.lineTo(rx + rw - 14, ry + 14);
  ctx.moveTo(rx + 2, ry + rh - 2);
  ctx.lineTo(rx + 14, ry + rh - 14);
  ctx.moveTo(rx + rw - 2, ry + rh - 2);
  ctx.lineTo(rx + rw - 14, ry + rh - 14);
  ctx.stroke();

  // Inner recessed stone-ballast roof deck
  const ix = rx + 14;
  const iy = ry + 14;
  const iw = rw - 28;
  const ih = rh - 28;
  const roofWellGrad = ctx.createLinearGradient(ix, iy, ix + iw, iy + ih);
  roofWellGrad.addColorStop(0, '#cfd8e3');
  roofWellGrad.addColorStop(1, '#bcc7d6');
  ctx.fillStyle = roofWellGrad;
  rrect(ctx, ix, iy, iw, ih, 4);
  ctx.fill();

  // Stone ballast aggregate speckles
  drawGravelTexture(ctx, ix + 2, iy + 2, iw - 4, ih - 4, 4108, 520, [
    'rgba(248, 250, 252, 0.5)',
    'rgba(148, 163, 184, 0.45)',
    'rgba(100, 116, 139, 0.34)',
    'rgba(216, 223, 232, 0.5)',
  ]);

  // Directional inner shadow cast by north & west raised parapet walls
  const northInner = ctx.createLinearGradient(0, iy, 0, iy + 13);
  northInner.addColorStop(0, 'rgba(15, 23, 42, 0.28)');
  northInner.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = northInner;
  ctx.fillRect(ix, iy, iw, 13);

  const westInner = ctx.createLinearGradient(ix, 0, ix + 12, 0);
  westInner.addColorStop(0, 'rgba(15, 23, 42, 0.24)');
  westInner.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = westInner;
  ctx.fillRect(ix, iy, 12, ih);

  // Recessed inner parapet border stroke
  ctx.strokeStyle = '#8b99ab';
  ctx.lineWidth = 1.4;
  rrect(ctx, ix, iy, iw, ih, 4);
  ctx.stroke();

  // 3 recessed architectural skylights across upper roof
  for (const sx of [46, 133, 220]) {
    drawSkylight(ctx, sx, 44, 70, 50, 2);
  }

  // Realistic rooftop HVAC condenser + ducting
  drawHvacUnit(ctx, 46, 114, 80, 48);

  // Twin stainless circular roof exhaust cowls
  for (const [vx, vy] of [
    [194, 130],
    [214, 152],
  ] as const) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
    ctx.beginPath();
    ctx.arc(vx + 2.5, vy + 3, 9, 0, Math.PI * 2);
    ctx.fill();
    const vg = ctx.createRadialGradient(vx - 2.5, vy - 2.5, 1, vx, vy, 9);
    vg.addColorStop(0, '#f8fafc');
    vg.addColorStop(0.65, '#cbd5e1');
    vg.addColorStop(1, '#64748b');
    ctx.fillStyle = vg;
    ctx.beginPath();
    ctx.arc(vx, vy, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.arc(vx, vy, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Brushed aluminum roof access hatch on lower-right deck
  const hx = 236;
  const hy = 118;
  const hw = 48;
  const hh = 38;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
  rrect(ctx, hx + 4, hy + 5, hw, hh, 4);
  ctx.fill();
  const hatchGrad = ctx.createLinearGradient(hx, hy, hx + hw, hy + hh);
  hatchGrad.addColorStop(0, '#e8eef5');
  hatchGrad.addColorStop(1, '#a9b6c7');
  ctx.fillStyle = hatchGrad;
  rrect(ctx, hx, hy, hw, hh, 4);
  ctx.fill();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(hx + 4, hy + 4, hw - 8, hh - 8);
  // Hinges & latch handle
  ctx.fillStyle = '#475569';
  ctx.fillRect(hx - 1, hy + 8, 4, 6);
  ctx.fillRect(hx - 1, hy + hh - 14, 4, 6);
  ctx.fillStyle = '#334155';
  rrect(ctx, hx + hw - 11, hy + hh / 2 - 5, 4, 10, 1.5);
  ctx.fill();

  // 5. Cantilevered Petrol Ofisi crimson-and-white canopy awning + gold trim
  // Thin architectural soffit underside ribbon below fascia
  ctx.fillStyle = '#7f1d1d';
  rrect(ctx, 14, 224, 308, 6, 3);
  ctx.fill();
  drawFasciaSign(ctx, 12, 186, 312, 41, 7, '#dc2626', '#b91c1c', '#f8fafc', '7/24 MARKET', 24, '#ffffff');
  // Petrol Ofisi refined warm gold architectural accent pinstripe
  ctx.fillStyle = '#f5c542';
  ctx.fillRect(15, 219, 306, 3);

  // 6. Front sidewalk apron props: shopping cart corral (left), cold-drink chest (right), planters
  // Shopping cart corral on left sidewalk
  const ccX = 22;
  const ccY = 253;
  ctx.fillStyle = 'rgba(100, 116, 139, 0.16)';
  rrect(ctx, ccX, ccY, 58, 22, 4);
  ctx.fill();
  // Tubular chrome U-rail corral
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(ccX + 56, ccY + 2);
  ctx.lineTo(ccX + 2, ccY + 2);
  ctx.lineTo(ccX + 2, ccY + 20);
  ctx.lineTo(ccX + 56, ccY + 20);
  ctx.stroke();
  // 3 neatly nested wire shopping carts seen top-down
  for (let i = 0; i < 3; i++) {
    const cx = ccX + 7 + i * 15;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.18)';
    ctx.fillRect(cx + 2, ccY + 6, 16, 12);
    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.1;
    ctx.fillRect(cx, ccY + 5, 16, 12);
    ctx.strokeRect(cx, ccY + 5, 16, 12);
    // Wire basket crosshatch
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.5)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(cx + 5, ccY + 5);
    ctx.lineTo(cx + 5, ccY + 17);
    ctx.moveTo(cx + 10, ccY + 5);
    ctx.lineTo(cx + 10, ccY + 17);
    ctx.moveTo(cx, ccY + 11);
    ctx.lineTo(cx + 16, ccY + 11);
    ctx.stroke();
    // Red push handle bar
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(cx + 13, ccY + 4.5, 3.2, 13);
  }

  // Commercial cold-drink / ice chest cabinet on right sidewalk
  const icX = 258;
  const icY = 251;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
  rrect(ctx, icX + 3, icY + 4, 54, 22, 4);
  ctx.fill();
  const iceGrad = ctx.createLinearGradient(icX, icY, icX, icY + 22);
  iceGrad.addColorStop(0, '#ffffff');
  iceGrad.addColorStop(1, '#dce5ef');
  ctx.fillStyle = iceGrad;
  rrect(ctx, icX, icY, 54, 22, 4);
  ctx.fill();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  // Blue cool-band accent & dual insulated lid seam
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(icX + 2, icY + 15, 50, 5);
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(icX + 27, icY + 2);
  ctx.lineTo(icX + 27, icY + 15);
  ctx.stroke();
  ctx.fillStyle = '#475569';
  ctx.fillRect(icX + 11, icY + 11, 8, 2.5);
  ctx.fillRect(icX + 35, icY + 11, 8, 2.5);

  // Two potted boxwood planters framing the sliding glass entrance
  for (const [px, seed] of [
    [92, 4301],
    [244, 4302],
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
}

function drawMarketNight(ctx: CanvasRenderingContext2D): void {
  // Warm interior glow from the 3 recessed skylights with crisp mullion silhouette
  for (const sx of [46, 133, 220]) {
    drawRadialLightPool(
      ctx,
      sx + 35,
      69,
      54,
      38,
      'rgba(254, 243, 199, 0.46)',
      'rgba(253, 224, 130, 0.14)'
    );
    ctx.save();
    rrect(ctx, sx + 4, 48, 62, 42, 2);
    ctx.fillStyle = 'rgba(255, 246, 206, 0.78)';
    ctx.fill();
    // Subtle dark aluminum center mullion & inner shelving silhouette
    ctx.fillStyle = 'rgba(51, 65, 85, 0.34)';
    ctx.fillRect(sx + 33.5, 48, 3, 42);
    ctx.fillStyle = 'rgba(120, 80, 30, 0.14)';
    ctx.fillRect(sx + 9, 57, 20, 3);
    ctx.fillRect(sx + 41, 57, 20, 3);
    ctx.fillRect(sx + 9, 70, 20, 3);
    ctx.fillRect(sx + 41, 70, 20, 3);
    ctx.restore();
  }

  // Warm golden doorway glow + inviting light spill onto front sidewalk apron
  drawRadialLightPool(
    ctx,
    168,
    256,
    112,
    52,
    'rgba(254, 240, 180, 0.72)',
    'rgba(253, 224, 130, 0.24)'
  );

  // Crisp luminous interior door glass panes
  ctx.save();
  ctx.fillStyle = 'rgba(255, 248, 214, 0.88)';
  ctx.fillRect(104, 226, 128, 24);
  ctx.fillStyle = 'rgba(30, 41, 59, 0.48)';
  ctx.fillRect(134, 226, 3, 24);
  ctx.fillRect(199, 226, 3, 24);
  ctx.fillRect(167, 226, 2.2, 24);
  ctx.restore();

  // Warm recessed soffit downlights under the red canopy awning
  for (const lx of [58, 168, 278]) {
    drawRadialLightPool(
      ctx,
      lx,
      238,
      40,
      20,
      'rgba(254, 243, 199, 0.52)',
      'rgba(253, 224, 130, 0.14)'
    );
  }

  // Subtle practical backlit warmth on fascia sign band
  const fasciaGlow = ctx.createLinearGradient(0, 186, 0, 224);
  fasciaGlow.addColorStop(0, 'rgba(254, 240, 180, 0.06)');
  fasciaGlow.addColorStop(0.5, 'rgba(254, 240, 180, 0.18)');
  fasciaGlow.addColorStop(1, 'rgba(254, 240, 180, 0.05)');
  ctx.fillStyle = fasciaGlow;
  rrect(ctx, 20, 188, 296, 36, 6);
  ctx.fill();
}

function drawCarWashDay(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const bx = 14;
  const by = 14;
  const bw = w - 28;
  const bh = h - 30;

  // 1. Grounded building & apron cast shadow
  drawMultiLayerShadow(ctx, bx, by, bw, bh, 12, 9, 11, 0.95);

  // Concrete wash bay pad perimeter
  const padGrad = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
  padGrad.addColorStop(0, '#e4eaf0');
  padGrad.addColorStop(1, '#ccd6e2');
  ctx.fillStyle = padGrad;
  rrect(ctx, bx, by, bw, bh, 12);
  ctx.fill();
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // 2. Wet dark-slate concrete drive-through tunnel floor
  const tx = 74;
  const tw = 192;
  const ty = 16;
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

  // Subtle wet aggregate texture & damp water sheen reflections
  drawGravelTexture(ctx, tx, ty, tw, th, 5120, 320, [
    'rgba(226, 232, 240, 0.14)',
    'rgba(15, 23, 42, 0.16)',
    'rgba(186, 230, 253, 0.12)',
  ]);

  // Natural sky water sheen along wet tunnel center
  const sheenGrad = ctx.createLinearGradient(tx + 35, ty, tx + tw - 35, ty + th);
  sheenGrad.addColorStop(0, 'rgba(186, 230, 253, 0.08)');
  sheenGrad.addColorStop(0.35, 'rgba(224, 242, 254, 0.22)');
  sheenGrad.addColorStop(0.65, 'rgba(186, 230, 253, 0.08)');
  sheenGrad.addColorStop(1, 'rgba(224, 242, 254, 0.2)');
  ctx.fillStyle = sheenGrad;
  ctx.fillRect(tx + 42, ty, tw - 84, th);

  // Subtle wet water runoff puddles near south exit apron
  ctx.fillStyle = 'rgba(148, 197, 224, 0.22)';
  ctx.beginPath();
  ctx.ellipse(146, 254, 24, 9, -0.1, 0, Math.PI * 2);
  ctx.ellipse(196, 260, 22, 8, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Twin stainless-steel floor drainage grates running through tunnel
  for (const gx of [90, 234]) {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(gx, 22, 16, 234);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(gx, 22, 16, 234);
    // Horizontal stainless steel grate bars
    ctx.fillStyle = '#cbd5e1';
    for (let gy = 26; gy < 254; gy += 6) {
      ctx.fillRect(gx + 1.5, gy, 13, 2.2);
    }
    // Wet specular streak on grate edge
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.fillRect(gx + 1, 22, 2, 234);
  }

  // Red & white painted floor guide rails leading cleanly into wash lane
  for (const rx of [114, 218]) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
    ctx.fillRect(rx + 2, 22, 8, 236);
    for (let segY = 22, idx = 0; segY < 256; segY += 16, idx++) {
      const segH = Math.min(16, 256 - segY);
      ctx.fillStyle = idx % 2 === 0 ? '#dc2626' : '#f8fafc';
      ctx.fillRect(rx, segY, 8, segH);
    }
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1;
    ctx.strokeRect(rx, 22, 8, 234);
    // Tubular steel inner wheel bumper highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.fillRect(rx + 1.5, 22, 1.5, 234);
  }

  // Painted directional floor guide chevron inside wash lane
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.45)';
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

  // 3. Structural white composite side pavilions + frosted glass bays + steel I-beams
  const drawSidePavilion = (sx: number, sw: number, isLeft: boolean) => {
    // Cast roof shadow into tunnel
    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    rrect(ctx, sx + (isLeft ? 8 : 4), 20, sw, 226, 8);
    ctx.fill();

    // Main white composite roof shell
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

    // Architectural sky-blue wave stripe along outer roof edge
    ctx.save();
    rrect(ctx, sx + 1, 17, sw - 2, 224, 7);
    ctx.clip();
    ctx.fillStyle = '#0284c7';
    ctx.beginPath();
    if (isLeft) {
      ctx.moveTo(sx, 16);
      ctx.lineTo(sx + 14, 16);
      ctx.bezierCurveTo(sx + 20, 88, sx + 6, 152, sx + 15, 242);
      ctx.lineTo(sx, 242);
    } else {
      ctx.moveTo(sx + sw, 16);
      ctx.lineTo(sx + sw - 14, 16);
      ctx.bezierCurveTo(sx + sw - 20, 88, sx + sw - 6, 152, sx + sw - 15, 242);
      ctx.lineTo(sx + sw, 242);
    }
    ctx.closePath();
    ctx.fill();

    // Soft sky-blue secondary wave accent line
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (isLeft) {
      ctx.moveTo(sx + 16, 16);
      ctx.bezierCurveTo(sx + 22, 88, sx + 8, 152, sx + 17, 242);
    } else {
      ctx.moveTo(sx + sw - 16, 16);
      ctx.bezierCurveTo(sx + sw - 22, 88, sx + sw - 8, 152, sx + sw - 17, 242);
    }
    ctx.stroke();
    ctx.restore();

    // Frosted glass side bay strips along the inner tunnel side
    const gx = isLeft ? sx + sw - 13 : sx + 3;
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(gx, 24, 10, 210);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.fillRect(gx + 1.5, 24, 3, 210);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1;
    ctx.strokeRect(gx, 24, 10, 210);

    // Steel I-beam structural columns along tunnel edge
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

  // Left roof utility: water recycling tank + chemical drum
  // Water recycling tank
  ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
  ctx.beginPath();
  ctx.arc(46, 56, 19, 0, Math.PI * 2);
  ctx.fill();
  const tankGrad = ctx.createRadialGradient(38, 47, 2, 43, 52, 19);
  tankGrad.addColorStop(0, '#ffffff');
  tankGrad.addColorStop(0.6, '#d8e6f3');
  tankGrad.addColorStop(1, '#7c93aa');
  ctx.fillStyle = tankGrad;
  ctx.beginPath();
  ctx.arc(43, 52, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0284c7';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  // Bolted top access ring & steel pipe
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(43, 52, 8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#0284c7';
  ctx.beginPath();
  ctx.arc(43, 52, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(60, 52);
  ctx.lineTo(74, 52);
  ctx.stroke();

  // Soap concentrate reservoir drum on lower-left roof
  ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
  ctx.beginPath();
  ctx.arc(45, 182, 12.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0369a1';
  ctx.beginPath();
  ctx.arc(43, 179, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(41, 177, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(43, 179, 3, 0, Math.PI * 2);
  ctx.fill();

  // Right roof utility: twin blower air-dryer turbine domes
  for (const byPos of [52, 180]) {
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
    // Dark turbine intake mesh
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
    // Duct connecting to tunnel blower slot
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(264, byPos - 4, 15, 8);
  }

  // 4. Overhead rotating bristle brush cylinders peeking under the wash gantry arch
  const drawBrushCylinder = (cx: number, cy: number, r: number) => {
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.beginPath();
    ctx.arc(cx + 3, cy + 4, r, 0, Math.PI * 2);
    ctx.fill();

    // Base blue bristle core
    const bg = ctx.createRadialGradient(cx - 4, cy - 4, 3, cx, cy, r);
    bg.addColorStop(0, '#0369a1');
    bg.addColorStop(0.55, '#0ea5e9');
    bg.addColorStop(1, '#bae6fd');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    // Layered radial soft bristles (cyan, sky-blue, white foam tips)
    const bristleCount = 24;
    for (let i = 0; i < bristleCount; i++) {
      const a = (i / bristleCount) * Math.PI * 2;
      ctx.strokeStyle = i % 3 === 0 ? '#f0f9ff' : i % 3 === 1 ? '#38bdf8' : '#0284c7';
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 5, cy + Math.sin(a) * 5);
      ctx.lineTo(cx + Math.cos(a) * (r + 1.5), cy + Math.sin(a) * (r + 1.5));
      ctx.stroke();
    }

    // Center stainless brush axle hub
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(cx, cy, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(cx - 1, cy - 1, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  // Horizontal top mop roller silhouette peeking slightly north of gantry
  ctx.fillStyle = 'rgba(56, 189, 248, 0.55)';
  rrect(ctx, 118, 82, 104, 14, 6);
  ctx.fill();
  ctx.strokeStyle = '#e0f2fe';
  ctx.lineWidth = 1.4;
  for (let mx = 126; mx <= 214; mx += 8) {
    ctx.beginPath();
    ctx.moveTo(mx, 83);
    ctx.lineTo(mx, 95);
    ctx.stroke();
  }

  // Twin side rotating bristle brushes aligned with StationScene animated brushes
  drawBrushCylinder(124, 142, 21);
  drawBrushCylinder(216, 142, 21);

  // 5. Iconic overhead blue-and-steel gantry wash arch spanning the tunnel
  const archX = 16;
  const archY = 90;
  const archW = 308;
  const archH = 52;
  drawMultiLayerShadow(ctx, archX, archY, archW, archH, 8, 5, 11, 0.9);

  // Main blue composite gantry bridge
  const archGrad = ctx.createLinearGradient(0, archY, 0, archY + archH);
  archGrad.addColorStop(0, '#38bdf8');
  archGrad.addColorStop(0.24, '#0284c7');
  archGrad.addColorStop(0.85, '#0369a1');
  archGrad.addColorStop(1, '#075985');
  ctx.fillStyle = archGrad;
  rrect(ctx, archX, archY, archW, archH, 8);
  ctx.fill();
  ctx.strokeStyle = '#e0f2fe';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Heavy brushed-steel side gantry carriage housings
  for (const cx of [archX, archX + archW - 34]) {
    const cg = ctx.createLinearGradient(cx, archY, cx + 34, archY + archH);
    cg.addColorStop(0, '#f1f5f9');
    cg.addColorStop(0.5, '#cbd5e1');
    cg.addColorStop(1, '#64748b');
    ctx.fillStyle = cg;
    rrect(ctx, cx, archY, 34, archH, 6);
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    // Carriage fasteners
    ctx.fillStyle = '#475569';
    for (const [bxOff, byOff] of [
      [8, 10],
      [26, 10],
      [8, archH - 10],
      [26, archH - 10],
    ]) {
      ctx.beginPath();
      ctx.arc(cx + bxOff, archY + byOff, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Crisp twin white architectural racing stripes across gantry bridge
  ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.fillRect(archX + 40, archY + 12, archW - 80, 4);
  ctx.fillRect(archX + 40, archY + archH - 16, archW - 80, 3);

  // Center gantry brushed-steel sensor housing
  ctx.fillStyle = '#e2e8f0';
  rrect(ctx, 148, archY + 19, 44, 14, 4);
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  rrect(ctx, 156, archY + 23, 28, 6, 2);
  ctx.fill();

  // Overhead stainless-steel water spray nozzle bar protruding on south gantry lip
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(96, archY + archH, 148, 5);
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1;
  ctx.strokeRect(96, archY + archH, 148, 5);
  for (let nx = 108; nx <= 232; nx += 20) {
    // Brass spray nozzle tip
    ctx.fillStyle = '#d97706';
    ctx.fillRect(nx - 2, archY + archH + 4, 4, 4);
    // Delicate clean water mist spray fan
    ctx.fillStyle = 'rgba(224, 242, 254, 0.36)';
    ctx.beginPath();
    ctx.moveTo(nx, archY + archH + 8);
    ctx.lineTo(nx - 7, archY + archH + 17);
    ctx.lineTo(nx + 7, archY + archH + 17);
    ctx.closePath();
    ctx.fill();
  }

  // 6. South architectural entrance fascia sign beam with deep archway underside shadow
  const archEntranceShadow = ctx.createLinearGradient(0, 242, 0, 256);
  archEntranceShadow.addColorStop(0, 'rgba(15, 23, 42, 0.45)');
  archEntranceShadow.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = archEntranceShadow;
  ctx.fillRect(74, 242, 192, 14);
  drawFasciaSign(ctx, 16, 206, 308, 38, 7, '#0284c7', '#0369a1', '#bae6fd', 'OTO YIKAMA', 23, '#ffffff');

  // 7. Front apron entry bollards & wash program payment kiosk
  drawBollard(ctx, 64, 260, '#f8fafc', '#0284c7', 5.2);
  drawBollard(ctx, 88, 260, '#0284c7', '#f8fafc', 5.2);
  drawBollard(ctx, 252, 260, '#0284c7', '#f8fafc', 5.2);
  drawBollard(ctx, 276, 260, '#f8fafc', '#0284c7', 5.2);

  // Compact stainless payment / wash-selection pedestal on left front apron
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

function drawCarWashNight(ctx: CanvasRenderingContext2D): void {
  // North tunnel wash light & back opening spill (clipped above the overhead gantry arch)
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
    'rgba(224, 242, 254, 0.6)',
    'rgba(186, 230, 253, 0.18)'
  );
  drawRadialLightPool(
    ctx,
    170,
    16,
    72,
    24,
    'rgba(224, 242, 254, 0.44)',
    'rgba(186, 230, 253, 0.12)'
  );
  // Frosted glass side gallery strips north of gantry
  ctx.fillStyle = 'rgba(224, 242, 254, 0.45)';
  ctx.fillRect(65, 25, 10, 62);
  ctx.fillRect(265, 25, 10, 62);
  ctx.restore();

  // South tunnel wet bay illumination between gantry arch and entrance fascia
  ctx.save();
  ctx.beginPath();
  ctx.rect(58, 144, 224, 62);
  ctx.clip();
  drawRadialLightPool(
    ctx,
    170,
    174,
    92,
    46,
    'rgba(240, 249, 255, 0.68)',
    'rgba(186, 230, 253, 0.24)'
  );
  // Wet specular water sheen down middle of lane
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.fillRect(136, 148, 68, 54);
  // Frosted glass side gallery strips south of gantry
  ctx.fillStyle = 'rgba(224, 242, 254, 0.45)';
  ctx.fillRect(65, 146, 10, 58);
  ctx.fillRect(265, 146, 10, 58);
  ctx.restore();

  // Warm-white + cool-white entrance spill pouring out of the south wash bay onto the apron
  drawRadialLightPool(
    ctx,
    170,
    258,
    96,
    40,
    'rgba(240, 249, 255, 0.64)',
    'rgba(254, 249, 224, 0.22)'
  );

  // Subtle practical backlit wash along OTO YIKAMA entrance beam
  ctx.fillStyle = 'rgba(224, 242, 254, 0.14)';
  rrect(ctx, 24, 208, 292, 32, 6);
  ctx.fill();

  // Subtle control kiosk display light
  ctx.fillStyle = 'rgba(186, 230, 253, 0.82)';
  rrect(ctx, 33, 259, 14, 6, 1.5);
  ctx.fill();
}

function drawTireDay(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  // 1. Concrete workshop service apron
  const apX = 12;
  const apY = 212;
  const apW = w - 26;
  const apH = h - 226;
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

  // Concrete apron expansion joints & aggregate micro-texture
  drawGravelTexture(ctx, apX + 4, apY + 4, apW - 8, apH - 8, 6101, 220, [
    'rgba(255, 255, 255, 0.22)',
    'rgba(100, 116, 139, 0.2)',
  ]);
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.35)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(140, apY + 34);
  ctx.lineTo(140, apY + apH - 2);
  ctx.moveTo(260, apY + 34);
  ctx.lineTo(260, apY + apH - 2);
  ctx.stroke();

  // 2. Main building directional sunlight shadow
  drawMultiLayerShadow(ctx, 16, 16, 304, 238, 9, 10, 11, 1.0);

  // 3. Two recessed south garage service bay openings with epoxy floor & hydraulic lifts
  const drawServiceBay = (bx: number, bw: number) => {
    const by = 216;
    const bh = 36;
    // Recessed concrete wall border
    ctx.fillStyle = '#334155';
    ctx.fillRect(bx - 3, by, bw + 6, bh);

    // Epoxy gray workshop interior floor
    const epoxyGrad = ctx.createLinearGradient(bx, by, bx, by + bh);
    epoxyGrad.addColorStop(0, '#3e4c5e');
    epoxyGrad.addColorStop(0.55, '#59697d');
    epoxyGrad.addColorStop(1, '#6b7c90');
    ctx.fillStyle = epoxyGrad;
    ctx.fillRect(bx, by, bw, bh);

    // Subtle epoxy grid lines
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(bx + bw * 0.5, by);
    ctx.lineTo(bx + bw * 0.5, by + bh);
    ctx.moveTo(bx, by + 20);
    ctx.lineTo(bx + bw, by + 20);
    ctx.stroke();

    // Hydraulic twin-post car lift columns & angled lift arms on epoxy floor
    const postLeft = bx + 11;
    const postRight = bx + bw - 17;
    // Left & right steel lift base plates
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(postLeft, by + 13, 6, 14);
    ctx.fillRect(postRight, by + 13, 6, 14);
    // Amber hydraulic cylinder accents
    ctx.fillStyle = '#d97706';
    ctx.fillRect(postLeft + 1, by + 15, 4, 10);
    ctx.fillRect(postRight + 1, by + 15, 4, 10);

    // Four angled hydraulic steel lift arms reaching toward bay center
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(postLeft + 6, by + 16);
    ctx.lineTo(bx + 34, by + 12);
    ctx.moveTo(postLeft + 6, by + 24);
    ctx.lineTo(bx + 34, by + 29);
    ctx.moveTo(postRight, by + 16);
    ctx.lineTo(bx + bw - 34, by + 12);
    ctx.moveTo(postRight, by + 24);
    ctx.lineTo(bx + bw - 34, by + 29);
    ctx.stroke();

    // Round rubber lift pads at arm tips
    ctx.fillStyle = '#0f172a';
    for (const [px, py] of [
      [bx + 34, by + 12],
      [bx + 34, by + 29],
      [bx + bw - 34, by + 12],
      [bx + bw - 34, by + 29],
    ]) {
      ctx.beginPath();
      ctx.arc(px, py, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Overhead garage lintel deep drop shadow
    const lintelShadow = ctx.createLinearGradient(0, by, 0, by + 14);
    lintelShadow.addColorStop(0, 'rgba(15, 23, 42, 0.62)');
    lintelShadow.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = lintelShadow;
    ctx.fillRect(bx, by, bw, 14);

    // Dark-yellow & black diagonal safety chevron threshold striping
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

  drawServiceBay(30, 100);
  drawServiceBay(148, 100);

  // Masonry bay pillars between & flanking garage openings
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(16, 216, 12, 36);
  ctx.fillRect(132, 216, 14, 36);
  ctx.fillRect(250, 216, 14, 36);

  // Yellow safety bollards flanking the service bay pillars
  drawBollard(ctx, 22, 265, '#eab308', '#1e293b', 5.2);
  drawBollard(ctx, 139, 265, '#eab308', '#1e293b', 5.2);
  drawBollard(ctx, 257, 265, '#eab308', '#1e293b', 5.2);

  // Workshop side personnel door frame behind the red tool cabinet
  ctx.fillStyle = '#475569';
  ctx.fillRect(274, 218, 34, 8);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(277, 220, 28, 4);

  // Red rolling mechanic tool cabinet beside the right side door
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
  // Dark rubber top work mat & chrome push handle
  ctx.fillStyle = '#1e293b';
  rrect(ctx, tcX + 3, tcY + 3, 28, 15, 2);
  ctx.fill();
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(tcX + 33, tcY + 4, 3, 17);
  // Subtle chrome wrench & socket tray on cabinet top
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(tcX + 8, tcY + 13);
  ctx.lineTo(tcX + 20, tcY + 7);
  ctx.stroke();
  // Front drawer handle lip
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(tcX + 5, tcY + 20.5, 24, 2);

  // 4. Covered outdoor side rack holding neatly stacked dark rubber tires with alloy rims
  const rackX = 268;
  const rackY = 20;
  const rackW = 52;
  const rackH = 166;
  // Concrete rack slab
  ctx.fillStyle = '#cfd7e2';
  rrect(ctx, rackX, rackY, rackW, rackH, 6);
  ctx.fill();
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Steel tire rack rails
  ctx.fillStyle = '#475569';
  ctx.fillRect(rackX + 10, rackY + 8, 3, rackH - 16);
  ctx.fillRect(rackX + rackW - 13, rackY + 8, 3, rackH - 16);

  // 5 neatly lined dark rubber tires with metallic 5-spoke alloy rims
  for (let i = 0; i < 5; i++) {
    const tcx = rackX + rackW / 2;
    const tcy = rackY + 23 + i * 30;
    // Tire cast shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.beginPath();
    ctx.arc(tcx + 2.5, tcy + 3, 13.5, 0, Math.PI * 2);
    ctx.fill();
    // Rubber tire sidewall
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(tcx, tcy, 13, 0, Math.PI * 2);
    ctx.fill();
    // Subtle tread shoulder ring
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(tcx, tcy, 11.2, 0, Math.PI * 2);
    ctx.stroke();
    // Metallic alloy rim well
    const rimGrad = ctx.createRadialGradient(tcx - 2, tcy - 2, 1, tcx, tcy, 7.6);
    rimGrad.addColorStop(0, '#f8fafc');
    rimGrad.addColorStop(0.65, '#cbd5e1');
    rimGrad.addColorStop(1, '#64748b');
    ctx.fillStyle = rimGrad;
    ctx.beginPath();
    ctx.arc(tcx, tcy, 7.2, 0, Math.PI * 2);
    ctx.fill();
    // 5-spoke lug cutouts
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.2;
    for (let s = 0; s < 5; s++) {
      const a = (s / 5) * Math.PI * 2 + i * 0.3;
      ctx.beginPath();
      ctx.moveTo(tcx + Math.cos(a) * 2.2, tcy + Math.sin(a) * 2.2);
      ctx.lineTo(tcx + Math.cos(a) * 6.5, tcy + Math.sin(a) * 6.5);
      ctx.stroke();
    }
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(tcx, tcy, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Open steel lean-to shelter purlins spanning over the side tire rack
  ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
  ctx.fillRect(rackX + 2, rackY + 2, 8, rackH - 4);
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 2.4;
  for (const py of [rackY + 8, rackY + 62, rackY + 116, rackY + rackH - 8]) {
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

  // 5. Standing-seam brushed zinc/steel workshop roof
  const rx = 16;
  const ry = 16;
  const rw = 256;
  const rh = 174;
  ctx.save();
  rrect(ctx, rx, ry, rw, rh, 8);
  ctx.clip();

  // North slope (sunlit brushed zinc)
  const northGrad = ctx.createLinearGradient(rx, ry, rx, ry + rh * 0.5);
  northGrad.addColorStop(0, '#eef3f8');
  northGrad.addColorStop(1, '#d3dde8');
  ctx.fillStyle = northGrad;
  ctx.fillRect(rx, ry, rw, rh * 0.5);

  // South slope (slightly deeper metallic steel pitch)
  const southGrad = ctx.createLinearGradient(rx, ry + rh * 0.5, rx, ry + rh);
  southGrad.addColorStop(0, '#cbd5e1');
  southGrad.addColorStop(1, '#aebac9');
  ctx.fillStyle = southGrad;
  ctx.fillRect(rx, ry + rh * 0.5, rw, rh * 0.5);

  // Realistic standing-seam alternating metallic panel ribs
  for (let sx = rx + 14; sx < rx + rw - 8; sx += 16) {
    // Subtle metallic panel shade gradient
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.fillRect(sx, ry, 5, rh);
    // Raised standing seam highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.fillRect(sx - 1, ry + 4, 1.5, rh - 8);
    // Standing seam shadow trough
    ctx.fillStyle = 'rgba(51, 65, 85, 0.34)';
    ctx.fillRect(sx + 0.5, ry + 4, 1.8, rh - 8);
  }

  // Horizontal brushed-steel central ridge cap beam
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

  // Perimeter galvanized flashing trim
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 2;
  rrect(ctx, rx, ry, rw, rh, 8);
  ctx.stroke();

  // Rooftop industrial skylight strip on north roof pitch (5 glass panes)
  drawSkylight(ctx, 42, 36, 204, 34, 5);

  // Twin galvanized rooftop exhaust vent stacks with rain caps
  for (const vx of [62, 102]) {
    const vy = 138;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.beginPath();
    ctx.arc(vx + 4, vy + 5, 12.5, 0, Math.PI * 2);
    ctx.fill();
    const capGrad = ctx.createRadialGradient(vx - 3, vy - 3, 1.5, vx, vy, 12);
    capGrad.addColorStop(0, '#f8fafc');
    capGrad.addColorStop(0.6, '#cbd5e1');
    capGrad.addColorStop(1, '#64748b');
    ctx.fillStyle = capGrad;
    ctx.beginPath();
    ctx.arc(vx, vy, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(vx, vy, 6.2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.arc(vx, vy, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rooftop pneumatic air compressor / extraction housing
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
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.4;
  for (let lx = cx + 10; lx < cx + 58; lx += 7) {
    ctx.beginPath();
    ctx.moveTo(lx, cy + 7);
    ctx.lineTo(lx, cy + 31);
    ctx.stroke();
  }

  // 6. Warm amber-ochre architectural fascia band across workshop front
  drawFasciaSign(
    ctx,
    14,
    182,
    308,
    38,
    7,
    '#f59e0b',
    '#d97706',
    '#1e293b',
    'LASTİK & BAKIM',
    22,
    '#ffffff'
  );
}

function drawTireNight(ctx: CanvasRenderingContext2D): void {
  // Warm amber-white workshop bay floodlights pouring from both service bays onto concrete apron
  for (const bx of [80, 198]) {
    drawRadialLightPool(
      ctx,
      bx,
      254,
      78,
      48,
      'rgba(255, 238, 192, 0.72)',
      'rgba(251, 191, 36, 0.22)'
    );
    // Warmly illuminated epoxy bay floor preserving crisp lift arm depth silhouettes
    const bayGrad = ctx.createLinearGradient(0, 218, 0, 252);
    bayGrad.addColorStop(0, 'rgba(255, 236, 185, 0.45)');
    bayGrad.addColorStop(0.4, 'rgba(255, 244, 208, 0.74)');
    bayGrad.addColorStop(1, 'rgba(255, 242, 200, 0.56)');
    ctx.fillStyle = bayGrad;
    ctx.fillRect(bx - 48, 220, 96, 32);

    // Subtle lift post & arm shadow silhouettes inside lit workshop bay
    ctx.fillStyle = 'rgba(30, 41, 59, 0.36)';
    ctx.fillRect(bx - 39, 229, 6, 14);
    ctx.fillRect(bx + 33, 229, 6, 14);
    ctx.strokeStyle = 'rgba(30, 41, 59, 0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bx - 33, 232);
    ctx.lineTo(bx - 16, 228);
    ctx.moveTo(bx - 33, 240);
    ctx.lineTo(bx - 16, 245);
    ctx.moveTo(bx + 33, 232);
    ctx.lineTo(bx + 16, 228);
    ctx.moveTo(bx + 33, 240);
    ctx.lineTo(bx + 16, 245);
    ctx.stroke();
  }

  // Subtle warm skylight strip glow on workshop roof preserving the 5-pane mullions
  drawRadialLightPool(
    ctx,
    144,
    53,
    114,
    26,
    'rgba(254, 240, 188, 0.42)',
    'rgba(251, 191, 36, 0.12)'
  );
  ctx.fillStyle = 'rgba(255, 243, 199, 0.72)';
  rrect(ctx, 46, 40, 196, 26, 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(51, 65, 85, 0.42)';
  for (let i = 1; i < 5; i++) {
    const mx = 46 + (196 / 5) * i;
    ctx.fillRect(mx - 1.5, 40, 3, 26);
  }

  // Subtle practical backlit wash on LASTİK & BAKIM amber fascia
  ctx.fillStyle = 'rgba(254, 243, 199, 0.14)';
  rrect(ctx, 22, 184, 292, 32, 6);
  ctx.fill();

  // Warm side worklamp spill near mechanic tool cabinet
  drawRadialLightPool(
    ctx,
    290,
    240,
    38,
    26,
    'rgba(254, 243, 199, 0.5)',
    'rgba(251, 191, 36, 0.14)'
  );
}

function drawEvDay(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const px = 12;
  const py = 14;
  const pw = w - 26;
  const ph = h - 30;

  // 1. Wide light-stone paved charging plaza with dark asphalt drive-in edge
  drawMultiLayerShadow(ctx, px, py, pw, ph, 12, 6, 7, 0.72);

  const plazaGrad = ctx.createLinearGradient(px, py, px + pw, py + ph);
  plazaGrad.addColorStop(0, '#eef2f6');
  plazaGrad.addColorStop(0.7, '#dce3ec');
  plazaGrad.addColorStop(1, '#cfd7e3');
  ctx.fillStyle = plazaGrad;
  rrect(ctx, px, py, pw, ph, 12);
  ctx.fill();

  ctx.save();
  rrect(ctx, px, py, pw, ph, 12);
  ctx.clip();

  // Architectural large-format stone paver grid
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.36)';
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

  // Dark asphalt drive-in threshold along the south apron edge
  const aspY = py + ph - 34;
  const aspGrad = ctx.createLinearGradient(0, aspY, 0, py + ph);
  aspGrad.addColorStop(0, '#4b5563');
  aspGrad.addColorStop(1, '#374151');
  ctx.fillStyle = aspGrad;
  ctx.fillRect(px, aspY, pw, 34);
  // Crisp stone transition curb lip between plaza & asphalt
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(px, aspY - 3, pw, 4);
  // Subtle white entry lane dashes on asphalt edge
  ctx.fillStyle = 'rgba(248, 250, 252, 0.72)';
  ctx.fillRect(166, aspY + 8, 6, 18);
  ctx.fillRect(62, aspY + 8, 4, 18);
  ctx.fillRect(274, aspY + 8, 4, 18);
  ctx.restore();

  // Crisp precast stone outer border
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.6;
  rrect(ctx, px, py, pw, ph, 12);
  ctx.stroke();

  // 2. Two high-contrast emerald-and-white EV charging bays aligned with evSlots (cx = 113 & 227)
  for (const cx of [113, 227]) {
    const bw = 92;
    const bh = 104;
    const bx = cx - bw / 2;
    const by = 140;

    // Refined architectural sage-emerald bay floor surface
    ctx.fillStyle = 'rgba(5, 150, 105, 0.15)';
    rrect(ctx, bx, by, bw, bh, 8);
    ctx.fill();

    // Crisp outer white parking bay boundary lines
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    rrect(ctx, bx, by, bw, bh, 8);
    ctx.stroke();

    // Inner emerald accent frame
    ctx.strokeStyle = '#059669';
    ctx.lineWidth = 1.6;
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
    ctx.strokeStyle = 'rgba(5, 150, 105, 0.72)';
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

  // 3. Landscaped corner planter islands on far left & right
  const drawSidePlanter = (ix: number, seedBase: number) => {
    const iy = 144;
    const iw = 34;
    const ih = 96;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.18)';
    rrect(ctx, ix + 3, iy + 4, iw, ih, 12);
    ctx.fill();
    // Precast stone curb rim
    ctx.fillStyle = '#e2e8f0';
    rrect(ctx, ix, iy, iw, ih, 12);
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    // Rich dark soil bed
    ctx.fillStyle = '#4c3b2e';
    rrect(ctx, ix + 4, iy + 4, iw - 8, ih - 8, 9);
    ctx.fill();
    // Sculpted ornamental green shrubs
    drawShrub(ctx, ix + iw / 2, iy + 27, 11.5, seedBase);
    drawShrub(ctx, ix + iw / 2, iy + 68, 12, seedBase + 1);
  };
  drawSidePlanter(20, 7101);
  drawSidePlanter(286, 7103);

  // 4. Two sleek white-and-emerald DC ultra-fast charging pedestals
  for (const cx of [113, 227]) {
    const pedW = 48;
    const pedH = 26;
    const pedX = cx - pedW / 2;
    const pedY = 132;

    // Protective brushed-steel crash hoops flanking pedestal
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(pedX - 7, pedY + 4);
    ctx.lineTo(pedX - 7, pedY + pedH - 2);
    ctx.moveTo(pedX + pedW + 7, pedY + 4);
    ctx.lineTo(pedX + pedW + 7, pedY + pedH - 2);
    ctx.stroke();

    // Pedestal grounded cast shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    rrect(ctx, pedX + 3, pedY + 5, pedW, pedH, 6);
    ctx.fill();

    // Curved black charging cable looping neatly into side holster
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pedX + pedW - 2, pedY + 12);
    ctx.bezierCurveTo(pedX + pedW + 10, pedY + 12, pedX + pedW + 11, pedY + 26, pedX + pedW - 4, pedY + 24);
    ctx.stroke();

    // Sleek matte-white aluminum pedestal chassis
    const pedGrad = ctx.createLinearGradient(pedX, pedY, pedX, pedY + pedH);
    pedGrad.addColorStop(0, '#ffffff');
    pedGrad.addColorStop(1, '#dce5ef');
    ctx.fillStyle = pedGrad;
    rrect(ctx, pedX, pedY, pedW, pedH, 6);
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Emerald architectural side accent bands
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

  // 5. Cantilevered architectural timber-and-steel solar canopy covering the northern charging hub
  const canX = 16;
  const canY = 16;
  const canW = 308;
  const canH = 118;
  drawMultiLayerShadow(ctx, canX, canY, canW, canH, 10, 8, 13, 0.92);

  // Outer sleek charcoal steel perimeter canopy frame
  const steelGrad = ctx.createLinearGradient(canX, canY, canX + canW, canY + canH);
  steelGrad.addColorStop(0, '#475569');
  steelGrad.addColorStop(0.5, '#334155');
  steelGrad.addColorStop(1, '#1e293b');
  ctx.fillStyle = steelGrad;
  rrect(ctx, canX, canY, canW, canH, 9);
  ctx.fill();

  // Warm glulam architectural cedar timber subframe trim visible inside steel frame
  ctx.strokeStyle = '#c08752';
  ctx.lineWidth = 3.2;
  rrect(ctx, canX + 4, canY + 4, canW - 8, canH - 36, 6);
  ctx.stroke();

  // Realistic dark photovoltaic solar panel grid (2 rows x 6 panels)
  const cols = 6;
  const rows = 2;
  const gridX = canX + 9;
  const gridY = canY + 9;
  const gap = 4;
  const modW = (canW - 18 - gap * (cols - 1)) / cols;
  const modH = 38;

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const mx = gridX + col * (modW + gap);
      const my = gridY + row * (modH + gap);

      // Deep realistic marine-indigo monocrystalline photovoltaic glass
      const pvGrad = ctx.createLinearGradient(mx, my, mx + modW, my + modH);
      pvGrad.addColorStop(0, '#1e3a5f');
      pvGrad.addColorStop(0.5, '#172c4a');
      pvGrad.addColorStop(1, '#112038');
      ctx.fillStyle = pvGrad;
      rrect(ctx, mx, my, modW, modH, 2);
      ctx.fill();

      // Brushed aluminum module perimeter frame
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Ultra-fine silver monocrystalline solar cell grid & busbar lines
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.25)';
      ctx.lineWidth = 0.75;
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

  // Subtle diagonal sunlight sky-gloss sweep across the entire PV glass array
  drawGlassReflection(ctx, gridX, gridY, canW - 18, rows * modH + gap, 0.14);

  // Warm architectural glulam cedar rafter ends peeking under left & right canopy soffits
  ctx.fillStyle = '#b8824e';
  for (const rxOff of [canX - 2, canX + canW - 4]) {
    for (const ryOff of [30, 56, 82]) {
      ctx.fillRect(rxOff, ryOff, 6, 8);
    }
  }

  // 6. Integrated architectural emerald canopy fascia with crisp EV HIZLI ŞARJ signage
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
    'EV HIZLI ŞARJ',
    22,
    '#ffffff'
  );
  // Subtle warm timber accent strip separating solar deck & emerald fascia
  ctx.fillStyle = '#c8925d';
  ctx.fillRect(canX + 4, 100, canW - 8, 3);
}

function drawEvNight(ctx: CanvasRenderingContext2D): void {
  // 4 soft warm architectural canopy LED downlights illuminating the charging plaza & bays
  for (const lx of [78, 138, 202, 262]) {
    drawRadialLightPool(
      ctx,
      lx,
      180,
      62,
      62,
      'rgba(255, 248, 224, 0.56)',
      'rgba(254, 243, 199, 0.18)'
    );
  }

  // Subtle crisp emerald LED charge status indicators on the two DC fast-charger pedestals
  for (const cx of [113, 227]) {
    drawRadialLightPool(
      ctx,
      cx,
      144,
      26,
      16,
      'rgba(16, 185, 129, 0.48)',
      'rgba(16, 185, 129, 0.1)'
    );
    ctx.fillStyle = 'rgba(52, 211, 153, 0.92)';
    rrect(ctx, cx - 11, 141, 22, 4.5, 2);
    ctx.fill();
    // Crisp emerald side trim accents on pedestals
    ctx.fillStyle = 'rgba(16, 185, 129, 0.55)';
    rrect(ctx, cx - 22, 136, 4.5, 18, 2);
    ctx.fill();
    rrect(ctx, cx + 17.5, 136, 4.5, 18, 2);
    ctx.fill();
  }

  // Gentle backlit sheen along canopy fascia sign
  ctx.fillStyle = 'rgba(236, 253, 245, 0.16)';
  rrect(ctx, 26, 105, 288, 26, 5);
  ctx.fill();
}

function drawCafeDay(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const tx = 12;
  const ty = 16;
  const tw = w - 26;
  const th = h - 32;

  // 1. Expansive sunlit warm cedar-wood plank outdoor terrace wrapping south & east front
  drawMultiLayerShadow(ctx, tx, ty, tw, th, 12, 8, 10, 0.9);

  // Outer darker timber deck fascia border
  ctx.fillStyle = '#9c6638';
  rrect(ctx, tx, ty, tw, th, 12);
  ctx.fill();

  // Individual horizontal sunlit cedar planks with grain variation
  ctx.save();
  rrect(ctx, tx + 4, ty + 4, tw - 8, th - 8, 9);
  ctx.clip();

  const plankPalette = ['#dba977', '#d29e6a', '#c9935f', '#e0b384', '#cf9a65'];
  const rand = createRng(8201);
  const plankH = 12;
  for (let py = ty + 4, row = 0; py < ty + th - 4; py += plankH, row++) {
    ctx.fillStyle = plankPalette[(row + Math.floor(rand() * 2)) % plankPalette.length];
    ctx.fillRect(tx + 4, py, tw - 8, plankH);

    // Subtle horizontal cedar woodgrain streaks
    ctx.strokeStyle = 'rgba(120, 62, 24, 0.14)';
    ctx.lineWidth = 0.9;
    for (let g = 0; g < 2; g++) {
      const gy = py + 3 + g * 5 + (rand() - 0.5) * 1.5;
      ctx.beginPath();
      ctx.moveTo(tx + 4, gy);
      ctx.lineTo(tx + tw - 4, gy);
      ctx.stroke();
    }

    // Crisp dark horizontal plank seam groove
    ctx.fillStyle = 'rgba(67, 25, 7, 0.28)';
    ctx.fillRect(tx + 4, py + plankH - 1.2, tw - 8, 1.2);
    // Warm top-edge plank bevel highlight
    ctx.fillStyle = 'rgba(255, 246, 230, 0.2)';
    ctx.fillRect(tx + 4, py, tw - 8, 1);

    // Staggered vertical plank end butt-joints + recessed nail heads
    const offset = (row % 3) * 44 + 34;
    for (let jx = tx + offset; jx < tx + tw - 18; jx += 116) {
      ctx.fillStyle = 'rgba(67, 25, 7, 0.34)';
      ctx.fillRect(jx, py, 1.3, plankH);
      ctx.fillStyle = 'rgba(67, 25, 7, 0.38)';
      ctx.fillRect(jx - 4, py + 3, 1.5, 1.5);
      ctx.fillRect(jx - 4, py + 8, 1.5, 1.5);
      ctx.fillRect(jx + 3, py + 3, 1.5, 1.5);
      ctx.fillRect(jx + 3, py + 8, 1.5, 1.5);
    }
  }
  ctx.restore();

  // Crisp mitered cedar border stroke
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

  // 2. Warm café south storefront window frontage beneath roof eaves
  const winX = 24;
  const winY = 144;
  const winW = 220;
  const winH = 22;
  // Dark espresso timber wall frame
  ctx.fillStyle = '#3f1d0b';
  ctx.fillRect(winX, winY, winW, winH);

  // Warm inviting glass panes with sunlit interior glimpse
  const panes: [number, number][] = [
    [winX + 5, 42],
    [winX + 52, 42],
    [winX + 100, 38],
    [winX + 144, 34],
    [winX + 183, 32],
  ];
  for (const [px, pw] of panes) {
    const wg = ctx.createLinearGradient(px, winY, px, winY + winH);
    wg.addColorStop(0, '#a38154');
    wg.addColorStop(0.5, '#e8c488');
    wg.addColorStop(1, '#f6dfb2');
    ctx.fillStyle = wg;
    ctx.fillRect(px, winY + 2, pw, winH - 4);
    drawGlassReflection(ctx, px, winY + 2, pw, winH - 4, 0.32);
  }
  // Eave overhang shadow cast onto upper glass windows
  const eaveShad = ctx.createLinearGradient(0, winY, 0, winY + 10);
  eaveShad.addColorStop(0, 'rgba(15, 23, 42, 0.52)');
  eaveShad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = eaveShad;
  ctx.fillRect(winX, winY, winW, 10);

  // 3. Mediterranean terracotta clay-tiled café roof pavilion
  const rx = 18;
  const ry = 18;
  const rw = 232;
  const rh = 114;

  // Deep roof eave shadow cast onto cedar terrace (south & east)
  drawMultiLayerShadow(ctx, rx, ry, rw, rh + 14, 8, 10, 12, 0.95);

  // Textured overlapping Mediterranean terracotta clay barrel tiles
  ctx.save();
  rrect(ctx, rx, ry, rw, rh, 8);
  ctx.clip();

  // Warm clay base underlay
  ctx.fillStyle = '#9a3412';
  ctx.fillRect(rx, ry, rw, rh);

  const tilePalette = ['#c2410c', '#b84a14', '#b45309', '#9a3412', '#cc5622', '#a83c10'];
  const tRand = createRng(9104);
  const tileW = 14.5;
  const tileRowH = 11.5;

  // Draw overlapping scalloped clay tile rows north-to-south
  for (let row = 0; row < 11; row++) {
    const rowY = ry + row * tileRowH - 2;
    const isSouthSlope = rowY > ry + rh * 0.48;
    for (let col = 0; col < 17; col++) {
      const colX = rx + col * tileW - (row % 2 === 0 ? 0 : 2);
      const baseCol = tilePalette[Math.floor(tRand() * tilePalette.length)];

      // Micro shadow under bottom scalloped lip of each barrel tile
      ctx.fillStyle = 'rgba(40, 14, 4, 0.36)';
      ctx.beginPath();
      ctx.moveTo(colX, rowY + 1);
      ctx.lineTo(colX + tileW, rowY + 1);
      ctx.lineTo(colX + tileW, rowY + tileRowH + 1);
      ctx.quadraticCurveTo(
        colX + tileW * 0.5,
        rowY + tileRowH + 5,
        colX,
        rowY + tileRowH + 1
      );
      ctx.closePath();
      ctx.fill();

      // Curved terracotta barrel tile body
      ctx.fillStyle = baseCol;
      ctx.beginPath();
      ctx.moveTo(colX, rowY);
      ctx.lineTo(colX + tileW - 0.8, rowY);
      ctx.lineTo(colX + tileW - 0.8, rowY + tileRowH - 0.5);
      ctx.quadraticCurveTo(
        colX + (tileW - 0.8) * 0.5,
        rowY + tileRowH + 3.2,
        colX,
        rowY + tileRowH - 0.5
      );
      ctx.closePath();
      ctx.fill();

      // Sunlit left barrel ridge highlight
      ctx.fillStyle = isSouthSlope ? 'rgba(255, 228, 196, 0.16)' : 'rgba(255, 237, 213, 0.28)';
      ctx.fillRect(colX + 2, rowY + 1, 3.2, tileRowH - 1);

      // Right barrel trough shadow
      ctx.fillStyle = 'rgba(67, 20, 7, 0.24)';
      ctx.fillRect(colX + tileW - 3.2, rowY, 2.4, tileRowH);
    }
  }

  // Subtle roof slope ambient gradient (brighter north-west slope, deeper south-east slope)
  const slopeShade = ctx.createLinearGradient(rx, ry, rx, ry + rh);
  slopeShade.addColorStop(0, 'rgba(255, 245, 225, 0.12)');
  slopeShade.addColorStop(0.49, 'rgba(255, 245, 225, 0)');
  slopeShade.addColorStop(0.51, 'rgba(30, 12, 4, 0.16)');
  slopeShade.addColorStop(1, 'rgba(30, 12, 4, 0.24)');
  ctx.fillStyle = slopeShade;
  ctx.fillRect(rx, ry, rw, rh);

  // Raised terracotta hip & ridge cap tiles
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

  // Warm cream plaster eave fascia edge around clay roof
  ctx.strokeStyle = '#f5e6cc';
  ctx.lineWidth = 2.2;
  rrect(ctx, rx, ry, rw, rh, 8);
  ctx.stroke();

  // Rustic natural limestone chimney / kitchen exhaust flue on NW roof slope
  const chX = 40;
  const chY = 34;
  ctx.fillStyle = 'rgba(25, 10, 4, 0.35)';
  rrect(ctx, chX + 5, chY + 6, 30, 26, 3);
  ctx.fill();
  ctx.fillStyle = '#d6cbb8';
  rrect(ctx, chX, chY, 30, 26, 3);
  ctx.fill();
  ctx.strokeStyle = '#8b7b65';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  // Stacked stone block seams
  ctx.fillStyle = '#e7dfd0';
  ctx.fillRect(chX + 2, chY + 2, 12, 8);
  ctx.fillRect(chX + 16, chY + 2, 12, 8);
  ctx.fillRect(chX + 2, chY + 14, 15, 9);
  ctx.fillRect(chX + 19, chY + 14, 9, 9);
  // Dark recessed flue opening & terracotta crown
  ctx.fillStyle = '#292524';
  rrect(ctx, chX + 7, chY + 6, 16, 14, 2);
  ctx.fill();
  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // 4. Deep espresso-brown architectural timber fascia sign
  drawFasciaSign(
    ctx,
    18,
    116,
    232,
    33,
    6,
    '#66290e',
    '#431907',
    '#fde68a',
    'OTOYOL KAFE',
    21,
    '#fffbeb'
  );

  // 5. Lush Mediterranean planter boxes lining the terrace railing
  const drawTerracePlanter = (px: number, py: number, pw: number, ph: number, seedBase: number) => {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
    rrect(ctx, px + 2, py + 3, pw, ph, 4);
    ctx.fill();
    ctx.fillStyle = '#5c240c';
    rrect(ctx, px, py, pw, ph, 4);
    ctx.fill();
    ctx.strokeStyle = '#3f1d0b';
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

  // 6. Sunlit uncovered corner bistro table with two tiny coffee cups on SE terrace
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
  // Two miniature ceramic espresso saucers & dark coffee cups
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

  // 7. Three stylish striped café patio umbrellas shading bistro tables & curved café chairs
  drawPatioUmbrella(ctx, 74, 212, 31, '#9f1239', '#fef3c7', 3, 0.2);
  drawPatioUmbrella(ctx, 184, 214, 31, '#4d7c0f', '#fef3c7', 3, 0.65);
  drawPatioUmbrella(ctx, 284, 110, 26, '#b91c1c', '#fef3c7', 2, 0.35);
}

function drawCafeNight(ctx: CanvasRenderingContext2D): void {
  // Cozy warm amber-gold interior window light spilling onto cedar deck
  drawRadialLightPool(
    ctx,
    134,
    168,
    122,
    42,
    'rgba(253, 224, 130, 0.68)',
    'rgba(245, 158, 11, 0.2)'
  );
  // Crisp glowing cafe windows
  ctx.fillStyle = 'rgba(254, 240, 180, 0.88)';
  for (const [px, pw] of [
    [29, 42],
    [76, 42],
    [124, 38],
    [168, 34],
    [207, 32],
  ] as const) {
    ctx.fillRect(px, 146, pw, 18);
  }

  // Subtle warm backlit wash along OTOYOL KAFE fascia sign
  ctx.fillStyle = 'rgba(254, 240, 180, 0.15)';
  rrect(ctx, 24, 119, 220, 26, 5);
  ctx.fill();

  // Physically realistic warm lantern light spilling OUT AROUND the umbrella rims onto the cedar deck,
  // with only a gentle warm fabric back-glow over the striped umbrella tops
  const drawUnderUmbrellaLantern = (cx: number, cy: number, r: number) => {
    ctx.save();
    // Outer warm ring spilling past umbrella valance onto chairs & wooden deck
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

  drawUnderUmbrellaLantern(74, 212, 31);
  drawUnderUmbrellaLantern(184, 214, 31);
  drawUnderUmbrellaLantern(284, 110, 26);

  // Warm tabletop bistro candle lantern glow on the open SE marble bistro table
  drawRadialLightPool(
    ctx,
    284,
    204,
    30,
    28,
    'rgba(254, 230, 155, 0.68)',
    'rgba(245, 158, 11, 0.2)'
  );
  ctx.fillStyle = '#fffbeb';
  ctx.beginPath();
  ctx.arc(284, 204, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Delicate warm Edison patio string light bulbs draped along terrace perimeter
  const edisonBulbs: [number, number][] = [
    [34, 162],
    [68, 166],
    [104, 164],
    [140, 166],
    [176, 164],
    [212, 166],
    [248, 164],
    [264, 52],
    [292, 62],
    [310, 86],
    [310, 138],
    [306, 174],
    [264, 176],
  ];
  for (const [bx, by] of edisonBulbs) {
    drawRadialLightPool(
      ctx,
      bx,
      by,
      11.5,
      11.5,
      'rgba(254, 240, 180, 0.76)',
      'rgba(245, 158, 11, 0.22)'
    );
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.arc(bx, by, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function generateFacilityTextures(scene: Phaser.Scene): void {
  const W = FACILITY_TEX_W;
  const H = FACILITY_TEX_H;

  // 0. Landscaped sunlit expansion parcel
  makeTex(scene, 'fac_locked', W, H, drawLockedParcel);

  // 1. 7/24 Ekspres Market + warm practical night interior glow
  makeTex(scene, 'fac_market', W, H, drawMarketDay);
  makeTex(scene, 'fac_market_night', W, H, (ctx) => drawMarketNight(ctx));

  // 2. Köpüklü Oto Yıkama + crisp wet bay worklight night glow
  makeTex(scene, 'fac_carwash', W, H, drawCarWashDay);
  makeTex(scene, 'fac_carwash_night', W, H, (ctx) => drawCarWashNight(ctx));

  // 3. Lastik & Bakım Atölyesi + warm garage floodlight night glow
  makeTex(scene, 'fac_tire', W, H, drawTireDay);
  makeTex(scene, 'fac_tire_night', W, H, (ctx) => drawTireNight(ctx));

  // 4. EV Hızlı Şarj İstasyonu + warm canopy downlights & emerald LED status bars
  makeTex(scene, 'fac_ev', W, H, drawEvDay);
  makeTex(scene, 'fac_ev_night', W, H, (ctx) => drawEvNight(ctx));

  // 5. Otoyol Kafe & Teras + warm cafe windows, patio lantern pools & Edison string lights
  makeTex(scene, 'fac_cafe', W, H, drawCafeDay);
  makeTex(scene, 'fac_cafe_night', W, H, (ctx) => drawCafeNight(ctx));
}
