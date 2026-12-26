import Phaser from 'phaser';
import type { FacilityId } from '../core/types';

export const FACILITY_TEX_W = 340;
export const FACILITY_TEX_H = 296;

// Cozy Hay Day 2.5D Storybook Outline Palette
const OUTLINE_WARM = '#2b241d';
const OUTLINE_SLATE = '#1e293b';

function clampFacilityLevel(level: number): number {
  const n = Math.floor(Number.isFinite(level) ? level : 1);
  return Math.max(1, Math.min(8, n));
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

function drawWarmGroundShadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r = 10,
  dx = 9,
  dy = 8,
  alpha = 1
): void {
  ctx.save();
  ctx.fillStyle = `rgba(38, 28, 18, ${(0.14 * alpha).toFixed(3)})`;
  rrect(ctx, x + dx, y + dy, w, h, r + 3);
  ctx.fill();
  ctx.fillStyle = `rgba(30, 22, 14, ${(0.22 * alpha).toFixed(3)})`;
  rrect(ctx, x + dx * 0.4, y + dy * 0.45, w, h, r);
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
  ctx.scale(1, ry / Math.max(1, rx));
  const g = ctx.createRadialGradient(0, 0, 1, 0, 0, rx);
  g.addColorStop(0, innerColor);
  g.addColorStop(0.52, midColor);
  g.addColorStop(1, 'rgba(254, 240, 180, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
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

  ctx.fillStyle = `rgba(255, 255, 255, ${(alpha * 0.52).toFixed(3)})`;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.44, y);
  ctx.lineTo(x + w * 0.53, y);
  ctx.lineTo(x + w * 0.27, y + h);
  ctx.lineTo(x + w * 0.19, y + h);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawTexturedWall(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  topCol: string,
  botCol: string,
  style: 'plaster' | 'brick' | 'timber' | 'steel',
  outline = OUTLINE_WARM
): void {
  ctx.save();
  const grad = ctx.createLinearGradient(x, y, x + w * 0.25, y + h);
  grad.addColorStop(0, topCol);
  grad.addColorStop(1, botCol);
  ctx.fillStyle = grad;
  rrect(ctx, x, y, w, h, 3);
  ctx.fill();

  ctx.save();
  rrect(ctx, x, y, w, h, 3);
  ctx.clip();

  if (style === 'brick') {
    const rowH = 8;
    const brickW = 18;
    const rand = createRng(Math.floor(x * 13 + y * 7));
    for (let row = 0; row * rowH < h; row++) {
      const by = y + row * rowH;
      const offset = (row % 2) * (brickW * 0.5);
      for (let bx = x - brickW; bx < x + w + brickW; bx += brickW) {
        const shade = rand();
        if (shade > 0.68) {
          ctx.fillStyle = 'rgba(255, 236, 210, 0.11)';
          ctx.fillRect(bx + offset + 1, by + 1, brickW - 2, rowH - 2);
        } else if (shade < 0.28) {
          ctx.fillStyle = 'rgba(67, 25, 10, 0.13)';
          ctx.fillRect(bx + offset + 1, by + 1, brickW - 2, rowH - 2);
        }
      }
      ctx.strokeStyle = 'rgba(255, 244, 228, 0.22)';
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(x, by);
      ctx.lineTo(x + w, by);
      ctx.stroke();
      for (let bx = x + offset; bx < x + w; bx += brickW) {
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx, by + rowH);
        ctx.stroke();
      }
    }
  } else if (style === 'timber') {
    const plankH = 9;
    for (let py = y; py < y + h; py += plankH) {
      ctx.fillStyle = (Math.floor((py - y) / plankH) % 2 === 0)
        ? 'rgba(255, 240, 210, 0.08)'
        : 'rgba(67, 32, 12, 0.09)';
      ctx.fillRect(x, py, w, plankH);
      ctx.strokeStyle = 'rgba(62, 32, 14, 0.34)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, py + plankH);
      ctx.lineTo(x + w, py + plankH);
      ctx.stroke();
    }
  } else if (style === 'steel') {
    for (let sx = x + 6; sx < x + w; sx += 9) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.fillRect(sx, y, 2.2, h);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.12)';
      ctx.fillRect(sx + 2.2, y, 2, h);
    }
  } else {
    // Subtle warm stucco speckles + left sun glow
    const sunGrad = ctx.createLinearGradient(x, y, x + w, y);
    sunGrad.addColorStop(0, 'rgba(255, 252, 240, 0.18)');
    sunGrad.addColorStop(0.6, 'rgba(255, 252, 240, 0)');
    sunGrad.addColorStop(1, 'rgba(67, 45, 24, 0.12)');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(x, y, w, h);
  }

  // Subtle right-side depth shading (sun from top-left)
  ctx.fillStyle = 'rgba(30, 20, 12, 0.08)';
  ctx.fillRect(x + w - 10, y, 10, h);
  ctx.restore();

  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.7;
  rrect(ctx, x, y, w, h, 3);
  ctx.stroke();
  ctx.restore();
}

function drawStonePlinth(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  colTop = '#cfc5b4',
  colBot = '#a89c88',
  outline = OUTLINE_WARM
): void {
  ctx.save();
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, colTop);
  g.addColorStop(1, colBot);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);

  // Stone masonry joints
  ctx.strokeStyle = 'rgba(55, 42, 30, 0.28)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x, y + h * 0.5);
  ctx.lineTo(x + w, y + h * 0.5);
  for (let sx = x + 16; sx < x + w - 6; sx += 20) {
    ctx.moveTo(sx, y);
    ctx.lineTo(sx, y + h * 0.5);
    ctx.moveTo(sx + 10, y + h * 0.5);
    ctx.lineTo(sx + 10, y + h);
  }
  ctx.stroke();

  // Sunlit top sill lip
  ctx.fillStyle = 'rgba(255, 252, 245, 0.55)';
  ctx.fillRect(x, y, w, 2);

  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.4;
  ctx.strokeRect(x, y, w, h);
  ctx.restore();
}

function drawPitchedRoof(
  ctx: CanvasRenderingContext2D,
  x: number,
  eaveY: number,
  w: number,
  roofH: number,
  insetTop: number,
  style: 'terracotta' | 'metalRed' | 'metalBlue' | 'metalSlate' | 'shingle',
  outline = OUTLINE_WARM
): void {
  const topY = eaveY - roofH;
  const tlX = x + insetTop;
  const trX = x + w - insetTop;

  ctx.save();
  // Crisp overhang shadow cast onto the front wall directly beneath the roof eave
  ctx.fillStyle = 'rgba(28, 20, 14, 0.30)';
  ctx.beginPath();
  ctx.moveTo(x + 4, eaveY + 1);
  ctx.lineTo(x + w - 4, eaveY + 1);
  ctx.lineTo(x + w - 4, eaveY + 11);
  ctx.lineTo(x + 4, eaveY + 11);
  ctx.closePath();
  ctx.fill();

  // Main trapezoidal pitched roof plane (40-deg front-facing oblique!)
  ctx.beginPath();
  ctx.moveTo(tlX, topY);
  ctx.lineTo(trX, topY);
  ctx.lineTo(x + w, eaveY);
  ctx.lineTo(x, eaveY);
  ctx.closePath();

  const grad = ctx.createLinearGradient(x, topY, x + w * 0.45, eaveY);
  if (style === 'terracotta') {
    grad.addColorStop(0, '#e37b4b');
    grad.addColorStop(0.45, '#cb5b32');
    grad.addColorStop(1, '#9f3f20');
  } else if (style === 'metalRed') {
    grad.addColorStop(0, '#dc4c3e');
    grad.addColorStop(0.5, '#b92d26');
    grad.addColorStop(1, '#8c1d18');
  } else if (style === 'metalBlue') {
    grad.addColorStop(0, '#3b82c4');
    grad.addColorStop(0.5, '#2563a6');
    grad.addColorStop(1, '#1a457a');
  } else if (style === 'metalSlate') {
    grad.addColorStop(0, '#64748b');
    grad.addColorStop(0.52, '#475569');
    grad.addColorStop(1, '#334155');
  } else {
    // cozy cedar shingle
    grad.addColorStop(0, '#a6653a');
    grad.addColorStop(0.5, '#854b27');
    grad.addColorStop(1, '#5f3318');
  }
  ctx.fillStyle = grad;
  ctx.fill();

  // Roof material detailing clipped to slope
  ctx.save();
  ctx.clip();

  if (style === 'terracotta') {
    const rows = Math.max(4, Math.round(roofH / 10));
    const rowH = roofH / rows;
    for (let r = 0; r < rows; r++) {
      const ry = topY + r * rowH;
      const t = (r + 1) / rows;
      const curLeft = tlX - insetTop * t;
      const curW = w - insetTop * 2 * (1 - t);
      const cols = Math.max(7, Math.round(curW / 14));
      const tileW = curW / cols;

      // Subtle dark course shadow line
      ctx.fillStyle = 'rgba(67, 20, 7, 0.24)';
      ctx.fillRect(curLeft - 4, ry + rowH - 2.4, curW + 8, 2.4);

      for (let c = 0; c < cols; c++) {
        const tx = curLeft + c * tileW;
        // Scalloped clay barrel tile highlight
        ctx.fillStyle = (c + r) % 2 === 0 ? 'rgba(255, 224, 190, 0.16)' : 'rgba(92, 28, 12, 0.11)';
        ctx.beginPath();
        ctx.arc(tx + tileW * 0.5, ry + rowH - 2, tileW * 0.46, 0, Math.PI);
        ctx.fill();

        // Crisp barrel ridge curve
        ctx.strokeStyle = 'rgba(72, 24, 10, 0.34)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(tx, ry);
        ctx.lineTo(tx, ry + rowH - 2);
        ctx.arc(tx + tileW * 0.5, ry + rowH - 2, tileW * 0.5, Math.PI, 0, true);
        ctx.stroke();
      }
    }
  } else if (style === 'shingle') {
    const rows = Math.max(4, Math.round(roofH / 9));
    const rowH = roofH / rows;
    for (let r = 0; r < rows; r++) {
      const ry = topY + r * rowH;
      const off = (r % 2) * 7;
      ctx.strokeStyle = 'rgba(42, 20, 8, 0.36)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(x, ry + rowH);
      ctx.lineTo(x + w, ry + rowH);
      ctx.stroke();
      for (let sx = x + off; sx < x + w; sx += 14) {
        ctx.fillStyle = ((sx + r * 3) % 28 === 0) ? 'rgba(255, 232, 200, 0.11)' : 'rgba(42, 18, 8, 0.09)';
        ctx.fillRect(sx + 1, ry + 1, 12, rowH - 2);
        ctx.beginPath();
        ctx.moveTo(sx, ry);
        ctx.lineTo(sx, ry + rowH);
        ctx.stroke();
      }
    }
  } else {
    // Architectural standing-seam metal panels radiating in 2.5D perspective
    const ribs = Math.max(8, Math.round(w / 16));
    for (let i = 1; i < ribs; i++) {
      const f = i / ribs;
      const bx = x + w * f;
      const tx = tlX + (trX - tlX) * f;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(tx - 1, topY);
      ctx.lineTo(bx - 1, eaveY);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.34)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(tx + 0.8, topY);
      ctx.lineTo(bx + 0.8, eaveY);
      ctx.stroke();
    }
    // Broad sunlit diagonal sheen on left half
    const sheen = ctx.createLinearGradient(x, topY, x + w * 0.65, eaveY);
    sheen.addColorStop(0, 'rgba(255, 255, 255, 0.18)');
    sheen.addColorStop(0.5, 'rgba(255, 255, 255, 0.03)');
    sheen.addColorStop(1, 'rgba(15, 23, 42, 0.14)');
    ctx.fillStyle = sheen;
    ctx.fillRect(x, topY, w, roofH);
  }

  // Right hip subtle depth shadow
  const rightShade = ctx.createLinearGradient(x + w - insetTop * 1.4, topY, x + w, eaveY);
  rightShade.addColorStop(0, 'rgba(20, 14, 10, 0)');
  rightShade.addColorStop(1, 'rgba(20, 14, 10, 0.20)');
  ctx.fillStyle = rightShade;
  ctx.fillRect(x + w - insetTop * 1.6, topY, insetTop * 1.6 + 4, roofH);
  ctx.restore();

  // Crisp roof outline
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(tlX, topY);
  ctx.lineTo(trX, topY);
  ctx.lineTo(x + w, eaveY);
  ctx.lineTo(x, eaveY);
  ctx.closePath();
  ctx.stroke();

  // Top ridge cap flashing beam
  const ridgeCol =
    style === 'terracotta' ? '#f29b6a' :
    style === 'shingle' ? '#c98856' :
    style === 'metalRed' ? '#f87171' :
    style === 'metalBlue' ? '#93c5fd' : '#cbd5e1';
  ctx.fillStyle = ridgeCol;
  rrect(ctx, tlX - 2, topY - 3, trX - tlX + 4, 6, 3);
  ctx.fill();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Crisp bottom eave fascia trim bar (gives crisp 3D roof thickness!)
  const trimCol =
    style === 'terracotta' || style === 'shingle' ? '#f5ead6' : '#e2e8f0';
  ctx.fillStyle = trimCol;
  rrect(ctx, x - 1, eaveY - 2, w + 2, 6.5, 2);
  ctx.fill();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.5;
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
  colB: string,
  stripes = 8,
  outline = OUTLINE_WARM
): void {
  ctx.save();
  // Soft shadow cast onto facade behind & below awning
  ctx.fillStyle = 'rgba(28, 18, 12, 0.28)';
  ctx.beginPath();
  ctx.moveTo(x + 2, y + h);
  ctx.lineTo(x + w + 2, y + h);
  ctx.lineTo(x + w + 2, y + h + 9);
  ctx.lineTo(x + 2, y + h + 9);
  ctx.closePath();
  ctx.fill();

  const sw = w / stripes;
  const valanceH = 5.5;
  const slopeH = h - valanceH;

  for (let i = 0; i < stripes; i++) {
    const sx = x + i * sw;
    const baseCol = i % 2 === 0 ? colA : colB;
    // Sloped top awning panel
    ctx.fillStyle = baseCol;
    ctx.beginPath();
    ctx.moveTo(sx + 2 * (1 - i / stripes) - 1, y);
    ctx.lineTo(sx + sw + 2 * (1 - (i + 1) / stripes) - 1, y);
    ctx.lineTo(sx + sw, y + slopeH);
    ctx.lineTo(sx, y + slopeH);
    ctx.closePath();
    ctx.fill();

    // Sunlit top sheen
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(sx, y, sw, slopeH * 0.42);

    // Scalloped hanging valance lobe
    ctx.fillStyle = baseCol;
    ctx.beginPath();
    ctx.moveTo(sx, y + slopeH);
    ctx.lineTo(sx + sw, y + slopeH);
    ctx.lineTo(sx + sw, y + slopeH + 1);
    ctx.arc(sx + sw * 0.5, y + slopeH + 1, sw * 0.5, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    // Slight darker shade on hanging valance
    ctx.fillStyle = 'rgba(20, 12, 8, 0.14)';
    ctx.fill();

    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.25;
    ctx.stroke();
  }

  // Top awning mounting rail
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x + 1, y);
  ctx.lineTo(x + w - 1, y);
  ctx.stroke();
  ctx.restore();
}

function drawStorefrontWindow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  kind: 'market' | 'cafe' | 'workshop' | 'frosted',
  arched = false,
  frameCol = '#473628'
): void {
  ctx.save();
  const buildPath = (px: number, py: number, pw: number, ph: number) => {
    if (arched) {
      const archR = Math.min(pw * 0.48, ph * 0.38);
      ctx.beginPath();
      ctx.moveTo(px, py + ph);
      ctx.lineTo(px, py + archR);
      ctx.quadraticCurveTo(px, py, px + pw * 0.5, py);
      ctx.quadraticCurveTo(px + pw, py, px + pw, py + archR);
      ctx.lineTo(px + pw, py + ph);
      ctx.closePath();
    } else {
      rrect(ctx, px, py, pw, ph, 3);
    }
  };

  // Outer window casing
  ctx.fillStyle = frameCol;
  buildPath(x - 2, y - 2, w + 4, h + 4);
  ctx.fill();
  ctx.strokeStyle = OUTLINE_WARM;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Clip interior
  ctx.save();
  buildPath(x, y, w, h);
  ctx.clip();

  if (kind === 'frosted') {
    const fg = ctx.createLinearGradient(x, y, x + w, y + h);
    fg.addColorStop(0, '#c8e4f4');
    fg.addColorStop(0.55, '#9cc4dc');
    fg.addColorStop(1, '#719cb8');
    ctx.fillStyle = fg;
    ctx.fillRect(x, y, w, h);
    // Frosted glass horizontal ribs
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    for (let fy = y + 4; fy < y + h; fy += 6) {
      ctx.fillRect(x, fy, w, 2);
    }
    drawGlassReflection(ctx, x, y, w, h, 0.25);
  } else if (kind === 'market') {
    // Cozy warm-lit supermarket interior behind glass
    const bg = ctx.createLinearGradient(0, y, 0, y + h);
    bg.addColorStop(0, '#3e4e5c');
    bg.addColorStop(0.35, '#596b75');
    bg.addColorStop(1, '#374151');
    ctx.fillStyle = bg;
    ctx.fillRect(x, y, w, h);

    // Warm ceiling glow strip inside store
    ctx.fillStyle = 'rgba(254, 243, 199, 0.55)';
    ctx.fillRect(x + 3, y + 3, w - 6, 4);

    // Colorful stocked product shelves visible through storefront glass!
    const shelfCols = ['#ef4444', '#f59e0b', '#22c55e', '#38bdf8', '#fb923c', '#facc15', '#ec4899'];
    const rows = h > 34 ? 3 : 2;
    const rowStep = (h - 11) / rows;
    for (let r = 0; r < rows; r++) {
      const sy = y + 10 + r * rowStep;
      // Shelf plank
      ctx.fillStyle = '#e5e7eb';
      ctx.fillRect(x + 2, sy + rowStep - 4, w - 4, 2.6);
      // Colorful product boxes & bottles
      let px = x + 4;
      let idx = r * 3;
      while (px < x + w - 7) {
        const bw = 4 + (idx % 3) * 2;
        const bh = Math.max(4, rowStep - 6 - (idx % 2) * 2);
        ctx.fillStyle = shelfCols[idx % shelfCols.length];
        ctx.fillRect(px, sy + rowStep - 4 - bh, bw, bh);
        px += bw + 1.8;
        idx++;
      }
    }
    // Slight cool sky tint glass overlay + diagonal specular reflection
    ctx.fillStyle = 'rgba(186, 230, 253, 0.20)';
    ctx.fillRect(x, y, w, h);
    drawGlassReflection(ctx, x, y, w, h, 0.30);
  } else if (kind === 'cafe') {
    // Warm cozy espresso bar & bakery interior
    const bg = ctx.createLinearGradient(0, y, 0, y + h);
    bg.addColorStop(0, '#59331e');
    bg.addColorStop(0.5, '#7c4828');
    bg.addColorStop(1, '#462614');
    ctx.fillStyle = bg;
    ctx.fillRect(x, y, w, h);

    // Hanging warm pendant lamp silhouette inside cafe
    ctx.fillStyle = 'rgba(254, 240, 175, 0.78)';
    ctx.beginPath();
    ctx.arc(x + w * 0.5, y + 8, 5, 0, Math.PI * 2);
    ctx.fill();

    // Wooden café counter & shiny brass espresso machine + pastry dome
    const counterY = y + h * 0.64;
    ctx.fillStyle = '#b97b4b';
    ctx.fillRect(x, counterY, w, h - (counterY - y));
    ctx.fillStyle = '#e2b07e';
    ctx.fillRect(x, counterY, w, 3);

    // Brass espresso machine on left
    ctx.fillStyle = '#d97706';
    rrect(ctx, x + 5, counterY - 12, Math.min(14, w * 0.35), 12, 2);
    ctx.fill();
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(x + 7, counterY - 10, 4, 4);

    // Warm pastry display / mugs on right
    if (w > 24) {
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(x + w - 10, counterY - 3, 5, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#d97706';
      ctx.fillRect(x + w - 13, counterY - 4, 6, 3);
    }

    ctx.fillStyle = 'rgba(255, 244, 214, 0.14)';
    ctx.fillRect(x, y, w, h);
    drawGlassReflection(ctx, x, y, w, h, 0.26);
  } else {
    // Auto workshop interior showing iconic red mechanic tool chest & pegboard
    const bg = ctx.createLinearGradient(0, y, 0, y + h);
    bg.addColorStop(0, '#334155');
    bg.addColorStop(1, '#1e293b');
    ctx.fillStyle = bg;
    ctx.fillRect(x, y, w, h);

    // Warm fluorescent shop tube top
    ctx.fillStyle = 'rgba(254, 249, 195, 0.65)';
    ctx.fillRect(x + 3, y + 3, w - 6, 3);

    // Bright red mechanic tool chest with chrome drawer pulls
    const chestW = Math.max(12, w - 8);
    const chestH = Math.min(18, h * 0.56);
    const chestX = x + (w - chestW) * 0.5;
    const chestY = y + h - chestH - 2;
    ctx.fillStyle = '#dc2626';
    rrect(ctx, chestX, chestY, chestW, chestH, 1.5);
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    for (let dy = chestY + 3.5; dy < chestY + chestH - 2; dy += 4.2) {
      ctx.fillRect(chestX + 2.5, dy, chestW - 5, 1.3);
    }
    ctx.fillStyle = 'rgba(186, 230, 253, 0.18)';
    ctx.fillRect(x, y, w, h);
    drawGlassReflection(ctx, x, y, w, h, 0.28);
  }
  ctx.restore();

  // Crisp mullions
  if (w >= 46 && kind !== 'frosted') {
    ctx.fillStyle = frameCol;
    ctx.fillRect(x + w * 0.5 - 1.2, y, 2.4, h);
  }
  if (arched) {
    ctx.fillStyle = frameCol;
    ctx.fillRect(x, y + h * 0.42, w, 2);
  }

  // Bottom window sill ledge with shadow
  ctx.fillStyle = 'rgba(25, 18, 12, 0.24)';
  ctx.fillRect(x - 3, y + h + 3, w + 6, 3);
  ctx.fillStyle = '#efe5d6';
  rrect(ctx, x - 3.5, y + h, w + 7, 4.5, 1.5);
  ctx.fill();
  ctx.strokeStyle = OUTLINE_WARM;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.restore();
}

function drawShopDoor(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  doubleDoor: boolean,
  frameCol: string,
  glassTint = 'rgba(186, 230, 253, 0.55)'
): void {
  ctx.save();
  // Door threshold step
  ctx.fillStyle = '#d6cfc2';
  rrect(ctx, x - 4, y + h - 1, w + 8, 6, 2);
  ctx.fill();
  ctx.strokeStyle = OUTLINE_WARM;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Outer door frame
  ctx.fillStyle = frameCol;
  rrect(ctx, x, y, w, h, 2.5);
  ctx.fill();
  ctx.strokeStyle = OUTLINE_WARM;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Warm interior behind glass
  const gx = x + 3;
  const gy = y + 3;
  const gw = w - 6;
  const gh = h - 9;
  const bg = ctx.createLinearGradient(0, gy, 0, gy + gh);
  bg.addColorStop(0, '#574231');
  bg.addColorStop(1, '#2f2218');
  ctx.fillStyle = bg;
  ctx.fillRect(gx, gy, gw, gh);
  ctx.fillStyle = glassTint;
  ctx.fillRect(gx, gy, gw, gh);
  drawGlassReflection(ctx, gx, gy, gw, gh, 0.28);

  if (doubleDoor) {
    ctx.fillStyle = frameCol;
    ctx.fillRect(x + w * 0.5 - 1.5, y, 3, h);
    // Brass push bars
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(x + w * 0.5 - 5.5, y + h * 0.52, 2.5, 7);
    ctx.fillRect(x + w * 0.5 + 3, y + h * 0.52, 2.5, 7);
  } else {
    // Kickplate + brass handle
    ctx.fillStyle = frameCol;
    ctx.fillRect(x + 2, y + h - 8, w - 4, 7);
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(x + w - 5.5, y + h * 0.55, 1.8, 0, Math.PI * 2);
    ctx.fill();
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
  // Cast shadow beneath sign
  ctx.fillStyle = 'rgba(20, 15, 10, 0.30)';
  rrect(ctx, x + 2, y + 4.5, w, h, r);
  ctx.fill();

  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, topCol);
  grad.addColorStop(1, botCol);
  ctx.fillStyle = grad;
  rrect(ctx, x, y, w, h, r);
  ctx.fill();

  // Top sunlit edge
  ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.fillRect(x + r, y + 1, w - r * 2, 2);

  // Bottom trim band
  ctx.fillStyle = trimCol;
  ctx.fillRect(x + 2, y + h - 4, w - 4, 3);

  ctx.strokeStyle = OUTLINE_WARM;
  ctx.lineWidth = 1.6;
  rrect(ctx, x, y, w, h, r);
  ctx.stroke();

  ctx.font = `800 ${fontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const tx = x + w * 0.5;
  const ty = y + (h - 2) * 0.5 + 0.5;
  ctx.fillStyle = 'rgba(15, 10, 5, 0.42)';
  ctx.fillText(label, tx, ty + 1.3);
  ctx.fillStyle = textColor;
  ctx.fillText(label, tx, ty);
  ctx.restore();
}

function drawPottedPlant(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  scale = 1,
  variant: 'shrub' | 'olive' | 'cypress' = 'shrub',
  blossoms = false
): void {
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.scale(scale, scale);

  // Ground shadow
  ctx.fillStyle = 'rgba(30, 22, 14, 0.26)';
  ctx.beginPath();
  ctx.ellipse(3, 1.5, 10, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2.5D Terracotta or Stone Pot
  const potCol1 = variant === 'cypress' ? '#d6cfc2' : '#d97546';
  const potCol2 = variant === 'cypress' ? '#9e9585' : '#a84c27';
  const pg = ctx.createLinearGradient(-8, -11, 8, 0);
  pg.addColorStop(0, potCol1);
  pg.addColorStop(1, potCol2);
  ctx.fillStyle = pg;
  ctx.beginPath();
  ctx.moveTo(-7.5, -11);
  ctx.lineTo(7.5, -11);
  ctx.lineTo(5.5, 0);
  ctx.lineTo(-5.5, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = OUTLINE_WARM;
  ctx.lineWidth = 1.35;
  ctx.stroke();

  // Pot rim
  ctx.fillStyle = potCol1;
  rrect(ctx, -8.5, -13.5, 17, 3.6, 1.4);
  ctx.fill();
  ctx.stroke();

  if (variant === 'cypress') {
    // Tall slender Mediterranean cypress sapling
    ctx.fillStyle = '#2d5a2e';
    ctx.beginPath();
    ctx.moveTo(0, -40);
    ctx.quadraticCurveTo(9, -24, 6, -12);
    ctx.lineTo(-6, -12);
    ctx.quadraticCurveTo(-9, -24, 0, -40);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = OUTLINE_WARM;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Sunlit left foliage highlights
    ctx.fillStyle = '#538e46';
    ctx.beginPath();
    ctx.moveTo(-1, -37);
    ctx.quadraticCurveTo(-5.5, -24, -4, -14);
    ctx.lineTo(1, -14);
    ctx.quadraticCurveTo(-1, -24, -1, -37);
    ctx.closePath();
    ctx.fill();
  } else if (variant === 'olive') {
    // Little woody trunk + silvery-olive leafy crown
    ctx.fillStyle = '#6b4226';
    ctx.fillRect(-1.8, -21, 3.6, 10);
    ctx.strokeStyle = OUTLINE_WARM;
    ctx.lineWidth = 1;
    ctx.strokeRect(-1.8, -21, 3.6, 10);

    const lobes: [number, number, number, string][] = [
      [0, -24, 9.5, '#4c7744'],
      [-5, -22, 6.5, '#629457'],
      [5, -21, 6.2, '#3d6338'],
      [-2, -28, 6.2, '#7db06d'],
      [3, -27, 5.5, '#59874f'],
    ];
    for (const [lx, ly, lr, col] of lobes) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(lx, ly, lr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = OUTLINE_WARM;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.arc(0, -24.5, 10, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    // Lush cozy Hay Day flowering bush in pot
    const lobes: [number, number, number, string][] = [
      [0, -17, 9, '#326b2d'],
      [-5.5, -16, 6.2, '#4b923d'],
      [5.5, -15.5, 6, '#2a5a26'],
      [-2.5, -21, 5.8, '#6bb34f'],
      [2.8, -20, 5.2, '#478b3b'],
    ];
    for (const [lx, ly, lr, col] of lobes) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(lx, ly, lr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = OUTLINE_WARM;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(0, -17.5, 9.4, Math.PI * 0.9, Math.PI * 2.1);
    ctx.stroke();

    if (blossoms) {
      const bCols = ['#fef3c7', '#fca5a5', '#fdba74'];
      const pts: [number, number][] = [[-4, -20], [1, -22], [4.5, -17], [-1.5, -15.5]];
      pts.forEach(([bx, by], i) => {
        ctx.fillStyle = bCols[i % bCols.length];
        ctx.beginPath();
        ctx.arc(bx, by, 1.9, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  }
  ctx.restore();
}

function drawFlowerBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  blossomCol = '#f87171'
): void {
  ctx.save();
  // Foliage mound
  for (let fx = x + 4; fx <= x + w - 4; fx += 7) {
    ctx.fillStyle = '#3d7d34';
    ctx.beginPath();
    ctx.arc(fx, y - 2, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6bb34f';
    ctx.beginPath();
    ctx.arc(fx - 1, y - 3.5, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = blossomCol;
    ctx.beginPath();
    ctx.arc(fx + 0.5, y - 4, 1.7, 0, Math.PI * 2);
    ctx.fill();
  }
  // Wooden planter trough
  ctx.fillStyle = '#8b532b';
  rrect(ctx, x, y, w, 6.5, 1.5);
  ctx.fill();
  ctx.strokeStyle = OUTLINE_WARM;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();
}

function drawChimney(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  steam = false
): void {
  ctx.save();
  // Brick shaft
  const g = ctx.createLinearGradient(x, y, x + w, y);
  g.addColorStop(0, '#c25b3f');
  g.addColorStop(0.65, '#9d422c');
  g.addColorStop(1, '#7a311f');
  ctx.fillStyle = g;
  rrect(ctx, x, y, w, h, 1.5);
  ctx.fill();
  ctx.strokeStyle = OUTLINE_WARM;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Brick mortar lines
  ctx.strokeStyle = 'rgba(255, 240, 220, 0.25)';
  ctx.lineWidth = 0.8;
  for (let by = y + 5; by < y + h; by += 5) {
    ctx.beginPath();
    ctx.moveTo(x + 1, by);
    ctx.lineTo(x + w - 1, by);
    ctx.stroke();
  }

  // Carved stone cap
  ctx.fillStyle = '#e5ddd0';
  rrect(ctx, x - 2.5, y - 4, w + 5, 5, 1.5);
  ctx.fill();
  ctx.strokeStyle = OUTLINE_WARM;
  ctx.lineWidth = 1.3;
  ctx.stroke();

  if (steam) {
    // Cozy warm coffee-roast steam puffs
    ctx.fillStyle = 'rgba(255, 250, 240, 0.65)';
    ctx.beginPath();
    ctx.arc(x + w * 0.5, y - 9, 4.2, 0, Math.PI * 2);
    ctx.arc(x + w * 0.5 + 4, y - 15, 5.4, 0, Math.PI * 2);
    ctx.arc(x + w * 0.5 + 9, y - 21, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawRoofSkylight25D(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  panes = 3
): void {
  ctx.save();
  // Curb shadow
  ctx.fillStyle = 'rgba(20, 14, 10, 0.28)';
  rrect(ctx, x + 2, y + 3, w, h, 3);
  ctx.fill();

  // Metallic frame
  ctx.fillStyle = '#e2e8f0';
  rrect(ctx, x, y, w, h, 3);
  ctx.fill();
  ctx.strokeStyle = OUTLINE_SLATE;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Sky-reflecting glass
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, '#bae6fd');
  g.addColorStop(0.5, '#7dd3fc');
  g.addColorStop(1, '#38bdf8');
  ctx.fillStyle = g;
  rrect(ctx, x + 3, y + 3, w - 6, h - 6, 1.5);
  ctx.fill();
  drawGlassReflection(ctx, x + 3, y + 3, w - 6, h - 6, 0.34);

  // Mullions
  const step = (w - 6) / panes;
  ctx.fillStyle = '#cbd5e1';
  for (let i = 1; i < panes; i++) {
    ctx.fillRect(x + 3 + i * step - 1, y + 3, 2, h - 6);
  }
  ctx.restore();
}

function drawRooftopAC(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  rrect(ctx, x + 2.5, y + 3, w, h, 2.5);
  ctx.fill();

  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, '#f1f5f9');
  g.addColorStop(0.55, '#cbd5e1');
  g.addColorStop(1, '#94a3b8');
  ctx.fillStyle = g;
  rrect(ctx, x, y, w, h, 2.5);
  ctx.fill();
  ctx.strokeStyle = OUTLINE_SLATE;
  ctx.lineWidth = 1.3;
  ctx.stroke();

  // Fan grille on top face
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.ellipse(x + w * 0.35, y + h * 0.48, h * 0.28, h * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();
  // Side vents
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1;
  for (let vy = y + 4; vy < y + h - 3; vy += 3.5) {
    ctx.beginPath();
    ctx.moveTo(x + w * 0.65, vy);
    ctx.lineTo(x + w - 3, vy);
    ctx.stroke();
  }
  ctx.restore();
}

function drawOutdoorCooler(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  accentCol = '#dc2626'
): void {
  ctx.save();
  ctx.fillStyle = 'rgba(20, 15, 10, 0.25)';
  rrect(ctx, x + 2.5, y + 3, w, h, 2.5);
  ctx.fill();

  // White appliance cabinet
  ctx.fillStyle = '#f8fafc';
  rrect(ctx, x, y, w, h, 2.5);
  ctx.fill();
  ctx.strokeStyle = OUTLINE_SLATE;
  ctx.lineWidth = 1.35;
  ctx.stroke();

  // Top brand header
  ctx.fillStyle = accentCol;
  ctx.fillRect(x + 1, y + 1, w - 2, 5.5);

  // Glass front showing drink rows
  ctx.fillStyle = '#93c5fd';
  ctx.fillRect(x + 2.5, y + 8, w - 5, h - 12);
  const cols = ['#ef4444', '#f59e0b', '#22c55e', '#38bdf8'];
  for (let r = 0; r < 2; r++) {
    const ry = y + 11 + r * 7.5;
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(x + 3, ry + 4, w - 6, 1.3);
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = cols[(i + r) % cols.length];
      ctx.fillRect(x + 4 + i * ((w - 9) / 3), ry, 2.6, 4);
    }
  }
  drawGlassReflection(ctx, x + 2.5, y + 8, w - 5, h - 12, 0.35);
  ctx.restore();
}

function drawObliqueUmbrellaTable(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  colA: string,
  colB: string,
  scale = 1
): void {
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.scale(scale, scale);

  // Ground shadow
  ctx.fillStyle = 'rgba(30, 20, 12, 0.24)';
  ctx.beginPath();
  ctx.ellipse(5, 1, 24, 9.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Two cute wooden bistro chairs left & right
  for (const dir of [-1, 1]) {
    const chX = dir * 17;
    // Chair legs
    ctx.strokeStyle = '#5c3317';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(chX - 3, -6);
    ctx.lineTo(chX - 4, 2);
    ctx.moveTo(chX + 3, -6);
    ctx.lineTo(chX + 4, 2);
    ctx.stroke();
    // Seat
    ctx.fillStyle = '#d9a46c';
    ctx.beginPath();
    ctx.ellipse(chX, -6.5, 5.5, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = OUTLINE_WARM;
    ctx.lineWidth = 1.1;
    ctx.stroke();
    // Backrest
    ctx.fillStyle = '#7c431e';
    rrect(ctx, chX + dir * 2.5 - 2, -14, 4, 8, 1.5);
    ctx.fill();
    ctx.stroke();
  }

  // Pedestal table base + round tabletop
  ctx.fillStyle = '#472a16';
  ctx.fillRect(-1.8, -12, 3.6, 13);
  ctx.beginPath();
  ctx.ellipse(0, 1, 6, 2.4, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#f5ead6';
  ctx.beginPath();
  ctx.ellipse(0, -12, 11.5, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = OUTLINE_WARM;
  ctx.lineWidth = 1.3;
  ctx.stroke();

  // Tiny coffee cups on table
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-5, -15, 3, 2.6);
  ctx.fillRect(2.5, -14.5, 3, 2.6);

  // Wooden umbrella pole
  ctx.fillStyle = '#7c4820';
  ctx.fillRect(-1.4, -38, 2.8, 26);

  // 2.5D Front-Oblique Umbrella Dome (curved conical profile with scalloped edge!)
  const panels = 6;
  const rx = 25;
  const domeTopY = -43;
  const domeRimY = -28;
  for (let i = 0; i < panels; i++) {
    const t0 = i / panels;
    const t1 = (i + 1) / panels;
    const x0 = -rx + t0 * rx * 2;
    const x1 = -rx + t1 * rx * 2;
    const xm = (x0 + x1) * 0.5;
    const y0 = domeRimY + Math.sin(t0 * Math.PI) * 5;
    const y1 = domeRimY + Math.sin(t1 * Math.PI) * 5;
    const ym = domeRimY + Math.sin(((t0 + t1) * 0.5) * Math.PI) * 7;

    ctx.fillStyle = i % 2 === 0 ? colA : colB;
    ctx.beginPath();
    ctx.moveTo(0, domeTopY);
    ctx.quadraticCurveTo(x0 * 0.72, domeTopY + 5, x0, y0);
    ctx.quadraticCurveTo(xm, ym + 2.5, x1, y1);
    ctx.quadraticCurveTo(x1 * 0.72, domeTopY + 5, 0, domeTopY);
    ctx.closePath();
    ctx.fill();

    // Right side shading
    if (i >= 4) {
      ctx.fillStyle = 'rgba(20, 12, 8, 0.14)';
      ctx.fill();
    } else if (i <= 1) {
      ctx.fillStyle = 'rgba(255, 252, 235, 0.14)';
      ctx.fill();
    }
    ctx.strokeStyle = OUTLINE_WARM;
    ctx.lineWidth = 1.15;
    ctx.stroke();
  }

  // Brass finial
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.arc(0, domeTopY - 1.5, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = OUTLINE_WARM;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.restore();
}

function drawTireStack25D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  count: number,
  scale = 1
): void {
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.scale(scale, scale);

  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  ctx.beginPath();
  ctx.ellipse(2.5, 1, 12.5, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < count; i++) {
    const ty = -i * 6.5;
    // Rubber tire sidewall cylinder
    const g = ctx.createLinearGradient(-11, ty, 11, ty);
    g.addColorStop(0, '#475569');
    g.addColorStop(0.35, '#1e293b');
    g.addColorStop(1, '#0f172a');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, ty, 11, 4.4, 0, 0, Math.PI);
    ctx.lineTo(-11, ty - 5.5);
    ctx.ellipse(0, ty - 5.5, 11, 4.4, 0, Math.PI, 0, true);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.25;
    ctx.stroke();

    // Tire tread ridges
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.lineWidth = 1;
    for (let tx = -7; tx <= 7; tx += 3.5) {
      ctx.beginPath();
      ctx.moveTo(tx, ty - 4);
      ctx.lineTo(tx, ty + 1.5);
      ctx.stroke();
    }

    // Top rubber ring face
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.ellipse(0, ty - 5.5, 11, 4.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Inner rim hole on top tire
    if (i === count - 1) {
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.ellipse(0, ty - 5.5, 5.2, 2.1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 0.9;
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawAirCompressor25D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  scale = 1
): void {
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.scale(scale, scale);

  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  ctx.beginPath();
  ctx.ellipse(2, 1, 10, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(-6, -4, 3, 5);
  ctx.fillRect(3, -4, 3, 5);

  // Vertical blue pressurized steel tank
  const tg = ctx.createLinearGradient(-8, -32, 8, -32);
  tg.addColorStop(0, '#60a5fa');
  tg.addColorStop(0.45, '#2563eb');
  tg.addColorStop(1, '#1e3a8a');
  ctx.fillStyle = tg;
  rrect(ctx, -8, -32, 16, 29, 7);
  ctx.fill();
  ctx.strokeStyle = OUTLINE_SLATE;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Specular highlight stripe
  ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
  rrect(ctx, -5, -28, 3, 21, 1.5);
  ctx.fill();

  // Top motor head & pressure gauge
  ctx.fillStyle = '#334155';
  rrect(ctx, -6, -38, 12, 7, 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(0, -34.5, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(0, -34.5);
  ctx.lineTo(1.5, -36);
  ctx.stroke();

  // Coiled orange air hose on side
  ctx.strokeStyle = '#f97316';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(7, -24);
  ctx.bezierCurveTo(13, -22, 13, -15, 7, -14);
  ctx.bezierCurveTo(13, -12, 13, -6, 7, -6);
  ctx.stroke();

  ctx.restore();
}

function drawBollard25D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  bodyCol = '#f59e0b',
  stripeCol = '#1e293b'
): void {
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
  ctx.beginPath();
  ctx.ellipse(cx + 2, baseY + 1, 5, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = bodyCol;
  rrect(ctx, cx - 3.2, baseY - 14, 6.4, 14.5, 3);
  ctx.fill();
  ctx.fillStyle = stripeCol;
  ctx.fillRect(cx - 3, baseY - 9.5, 6, 3);
  ctx.strokeStyle = OUTLINE_SLATE;
  ctx.lineWidth = 1.2;
  rrect(ctx, cx - 3.2, baseY - 14, 6.4, 14.5, 3);
  ctx.stroke();
  ctx.restore();
}

// ============================================================================
// 0. LOCKED PARCEL — Cozy Hay Day Sunlit Grassy Plot with Wooden Post Fence
// ============================================================================
function drawLockedParcel(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const px = 14;
  const py = 18;
  const pw = w - 28;
  const ph = h - 34;

  // Ground shadow under sunlit earthen grass mound
  drawWarmGroundShadow(ctx, px, py, pw, ph, 16, 6, 7, 0.72);

  // Soft warm sandstone curb edge
  const edgeGrad = ctx.createLinearGradient(px, py, px, py + ph);
  edgeGrad.addColorStop(0, '#dfd4bf');
  edgeGrad.addColorStop(1, '#baa98d');
  ctx.fillStyle = edgeGrad;
  rrect(ctx, px, py, pw, ph, 16);
  ctx.fill();
  ctx.strokeStyle = '#6c5a46';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Lush sunlit Hay Day meadow lawn
  const lx = px + 6;
  const ly = py + 6;
  const lw = pw - 12;
  const lh = ph - 12;
  ctx.save();
  rrect(ctx, lx, ly, lw, lh, 12);
  const grassGrad = ctx.createLinearGradient(lx, ly, lx + lw * 0.35, ly + lh);
  grassGrad.addColorStop(0, '#92c96c');
  grassGrad.addColorStop(0.55, '#76b355');
  grassGrad.addColorStop(1, '#5d9641');
  ctx.fillStyle = grassGrad;
  ctx.fill();
  ctx.clip();

  // Warm mowed pasture stripes
  ctx.fillStyle = 'rgba(255, 252, 225, 0.08)';
  for (let sx = lx - 40; sx < lx + lw + 40; sx += 36) {
    ctx.beginPath();
    ctx.moveTo(sx, ly);
    ctx.lineTo(sx + 18, ly);
    ctx.lineTo(sx + 38, ly + lh);
    ctx.lineTo(sx + 20, ly + lh);
    ctx.closePath();
    ctx.fill();
  }

  // Organic grass tufts & tiny daisies
  const rand = createRng(6024);
  for (let i = 0; i < 65; i++) {
    const gx = lx + 10 + rand() * (lw - 20);
    const gy = ly + 10 + rand() * (lh - 20);
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(46, 86, 30, 0.38)' : 'rgba(220, 252, 180, 0.42)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(gx, gy + 2);
    ctx.lineTo(gx - 2, gy - 2.5);
    ctx.moveTo(gx, gy + 2);
    ctx.lineTo(gx + 2, gy - 2);
    ctx.stroke();
  }
  for (let i = 0; i < 14; i++) {
    const fx = lx + 14 + rand() * (lw - 28);
    const fy = ly + 14 + rand() * (lh - 28);
    ctx.fillStyle = i % 3 === 0 ? '#fef3c7' : '#ffffff';
    ctx.beginPath();
    ctx.arc(fx, fy, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Inner compacted sandy-gravel building pad
  const gx = lx + 30;
  const gy = ly + 36;
  const gw = lw - 60;
  const gh = lh - 68;
  const padGrad = ctx.createLinearGradient(gx, gy, gx, gy + gh);
  padGrad.addColorStop(0, '#ebe0c9');
  padGrad.addColorStop(0.55, '#dfd0b4');
  padGrad.addColorStop(1, '#ccb997');
  ctx.fillStyle = padGrad;
  rrect(ctx, gx, gy, gw, gh, 9);
  ctx.fill();
  ctx.strokeStyle = '#9b8361';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Fine warm gravel speckles
  const gRand = createRng(9912);
  ctx.save();
  rrect(ctx, gx + 2, gy + 2, gw - 4, gh - 4, 7);
  ctx.clip();
  for (let i = 0; i < 240; i++) {
    ctx.fillStyle =
      i % 3 === 0 ? 'rgba(255, 250, 238, 0.55)' :
      i % 3 === 1 ? 'rgba(155, 130, 96, 0.34)' : 'rgba(120, 98, 70, 0.25)';
    ctx.fillRect(gx + 3 + gRand() * (gw - 6), gy + 3 + gRand() * (gh - 6), 2, 1.6);
  }
  ctx.restore();

  // Tidy carved stone corner markers on gravel pad
  const stoneCorners: [number, number][] = [
    [gx + 4, gy + 4],
    [gx + gw - 4, gy + 4],
    [gx + 4, gy + gh - 4],
    [gx + gw - 4, gy + gh - 4],
  ];
  for (const [cx, cy] of stoneCorners) {
    ctx.fillStyle = 'rgba(30, 22, 14, 0.22)';
    rrect(ctx, cx - 5, cy - 3, 12, 10, 2);
    ctx.fill();
    ctx.fillStyle = '#efe8db';
    rrect(ctx, cx - 6, cy - 6, 12, 10, 2);
    ctx.fill();
    ctx.strokeStyle = '#6c5a46';
    ctx.lineWidth = 1.25;
    ctx.stroke();
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.arc(cx, cy - 1, 1.7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Neat stack of sunlit timber beams in upper-left corner of pad (storybook construction charm!)
  ctx.save();
  ctx.fillStyle = 'rgba(30, 20, 12, 0.22)';
  rrect(ctx, gx + 18, gy + 16, 48, 16, 2);
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    const by = gy + 12 + i * 4.5;
    ctx.fillStyle = i % 2 === 0 ? '#d89b5b' : '#c08245';
    rrect(ctx, gx + 15, by, 46, 5, 1.2);
    ctx.fill();
    ctx.strokeStyle = OUTLINE_WARM;
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }
  ctx.restore();

  // 2.5D Wooden Fence Posts + Natural Rope / Wood Rails bordering the parcel!
  const drawWoodPost = (x: number, y: number) => {
    ctx.save();
    ctx.fillStyle = 'rgba(30, 20, 10, 0.25)';
    ctx.beginPath();
    ctx.ellipse(x + 4, y + 2, 7.5, 3.2, 0.15, 0, Math.PI * 2);
    ctx.fill();

    const g = ctx.createLinearGradient(x - 4, y - 22, x + 4, y - 22);
    g.addColorStop(0, '#c98a50');
    g.addColorStop(0.6, '#9c6230');
    g.addColorStop(1, '#72441e');
    ctx.fillStyle = g;
    rrect(ctx, x - 4.5, y - 22, 9, 23, 2);
    ctx.fill();
    ctx.strokeStyle = OUTLINE_WARM;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Sunlit bevel top cap
    ctx.fillStyle = '#e5b37c';
    ctx.beginPath();
    ctx.ellipse(x, y - 22, 4.6, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  const drawRopeSpan = (x1: number, y1: number, x2: number, y2: number, sag = 6) => {
    ctx.save();
    ctx.strokeStyle = OUTLINE_WARM;
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo((x1 + x2) * 0.5, (y1 + y2) * 0.5 + sag, x2, y2);
    ctx.stroke();

    ctx.strokeStyle = '#e2c590';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.restore();
  };

  const fL = lx + 16;
  const fR = lx + lw - 16;
  const fT = ly + 24;
  const fB = ly + lh - 12;
  const midX = w * 0.5;

  // Back fence rail & posts
  drawRopeSpan(fL, fT - 13, midX, fT - 13, 5);
  drawRopeSpan(midX, fT - 13, fR, fT - 13, 5);
  drawWoodPost(fL, fT);
  drawWoodPost(midX, fT);
  drawWoodPost(fR, fT);

  // Side rope spans
  drawRopeSpan(fL, fT - 12, fL, fB - 12, 4);
  drawRopeSpan(fR, fT - 12, fR, fB - 12, 4);

  // Front partial fence leaving welcoming central entry gap
  drawRopeSpan(fL, fB - 13, midX - 46, fB - 13, 5);
  drawRopeSpan(midX + 46, fB - 13, fR, fB - 13, 5);
  drawWoodPost(fL, fB);
  drawWoodPost(midX - 46, fB);
  drawWoodPost(midX + 46, fB);
  drawWoodPost(fR, fB);

  // Two tiny lush corner shrubs outside back posts
  drawPottedPlant(ctx, fL + 16, fB - 2, 0.72, 'shrub', true);
  drawPottedPlant(ctx, fR - 16, fB - 2, 0.72, 'shrub', true);
}

// ============================================================================
// 1. MARKET (7/24 Market) — Sv.1 -> Sv.8 Hay Day 2.5D Front-Facing Diorama
// ============================================================================
function getMarketDims(level: number) {
  const lvl = clampFacilityLevel(level);
  const widths = [176, 198, 226, 246, 266, 286, 298, 308];
  const wallHs = [82, 88, 96, 102, 108, 114, 118, 122];
  const roofHs = [56, 60, 64, 68, 72, 76, 80, 84];
  const bw = widths[lvl - 1];
  const wallH = wallHs[lvl - 1];
  const roofH = roofHs[lvl - 1];
  const bx = Math.round((FACILITY_TEX_W - bw) * 0.5);
  const groundY = lvl >= 6 ? 248 : 244;
  const eaveY = groundY - wallH;
  return { lvl, bx, bw, wallH, roofH, groundY, eaveY };
}

function drawMarketDay(ctx: CanvasRenderingContext2D, w: number, h: number, level: number): void {
  const { lvl, bx, bw, wallH, roofH, groundY, eaveY } = getMarketDims(level);
  const cx = w * 0.5;

  // 1. Warm stone flagstone forecourt pad
  const padX = Math.max(12, bx - 16);
  const padW = Math.min(w - 24, bw + 32);
  const padY = groundY - 26;
  const padH = Math.min(h - padY - 10, 64);

  drawWarmGroundShadow(ctx, padX, padY, padW, padH, 12, 5, 6, 0.65);
  const padGrad = ctx.createLinearGradient(0, padY, 0, padY + padH);
  padGrad.addColorStop(0, '#ebe3d5');
  padGrad.addColorStop(1, '#d2c7b4');
  ctx.fillStyle = padGrad;
  rrect(ctx, padX, padY, padW, padH, 12);
  ctx.fill();
  ctx.strokeStyle = '#8b7b66';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Warm paving tile lines on apron
  ctx.save();
  rrect(ctx, padX + 2, padY + 2, padW - 4, padH - 4, 10);
  ctx.clip();
  ctx.strokeStyle = 'rgba(110, 92, 70, 0.22)';
  ctx.lineWidth = 1;
  for (let px = padX + 24; px < padX + padW; px += 28) {
    ctx.beginPath();
    ctx.moveTo(px, groundY);
    ctx.lineTo(px, padY + padH);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(padX, groundY + 18);
  ctx.lineTo(padX + padW, groundY + 18);
  ctx.stroke();
  ctx.restore();

  // Ground shadow directly under building mass
  drawWarmGroundShadow(ctx, bx, eaveY + 10, bw, wallH - 10, 5, 10, 9, 1.0);

  // 2. Main 2.5D Front Facade Wall
  const wallTop = lvl <= 2 ? '#fdf6e7' : lvl <= 5 ? '#faf3e4' : '#f8f2e6';
  const wallBot = lvl <= 2 ? '#e9dcc4' : lvl <= 5 ? '#e4d8c3' : '#dfd2bc';
  drawTexturedWall(ctx, bx, eaveY, bw, wallH, wallTop, wallBot, 'plaster');

  // Stone wainscoting plinth across bottom of facade
  const plinthH = lvl <= 2 ? 16 : lvl <= 5 ? 20 : 22;
  drawStonePlinth(
    ctx,
    bx + 1,
    groundY - plinthH,
    bw - 2,
    plinthH,
    lvl >= 6 ? '#dcd3c2' : '#d2c6b2',
    lvl >= 6 ? '#b2a690' : '#a89a84'
  );

  // Architectural limestone pilasters on Sv.5-8
  if (lvl >= 5) {
    const pilW = lvl >= 7 ? 12 : 9;
    const pilPositions =
      lvl >= 6
        ? [bx + 3, bx + bw * 0.32 - pilW * 0.5, bx + bw * 0.68 - pilW * 0.5, bx + bw - pilW - 3]
        : [bx + 3, bx + bw - pilW - 3];
    for (const px of pilPositions) {
      const pg = ctx.createLinearGradient(px, eaveY, px + pilW, eaveY);
      pg.addColorStop(0, '#f5efe2');
      pg.addColorStop(1, '#d3c7b2');
      ctx.fillStyle = pg;
      ctx.fillRect(px, eaveY + 4, pilW, wallH - 4);
      ctx.strokeStyle = OUTLINE_WARM;
      ctx.lineWidth = 1.25;
      ctx.strokeRect(px, eaveY + 4, pilW, wallH - 4);
    }
  }

  // 3. Storefront Windows, Entry Doors & Striped Awnings per Evolution Tier
  if (lvl <= 2) {
    // Sv.1-2: Cozy single-story cream-plaster roadside kiosk
    const winX = bx + 16;
    const winW = lvl === 1 ? 84 : 100;
    const winY = eaveY + 34;
    const winH = wallH - 48;
    drawStorefrontWindow(ctx, winX, winY, winW, winH, 'market', false, '#6b3a22');

    // Red-and-white striped fabric awning over display window
    drawStripedAwning(ctx, winX - 6, eaveY + 20, winW + 12, 18, '#dc2626', '#fff8eb', lvl === 1 ? 7 : 9);

    // Cozy timber-and-glass entry door on right
    const doorW = 36;
    const doorH = wallH - 28;
    drawShopDoor(ctx, bx + bw - doorW - 14, groundY - doorH, doorW, doorH, false, '#7c3f21');

    if (lvl === 2) {
      drawFlowerBox(ctx, winX + 8, winY + winH + 4, winW - 16, '#f87171');
    }
  } else if (lvl <= 5) {
    // Sv.3-5: Expanded stone-and-glass neighborhood mini-market
    const doorW = lvl >= 4 ? 54 : 44;
    const doorH = wallH - 32;
    const doorX = lvl === 3 ? bx + bw - doorW - 16 : cx - doorW * 0.5;

    if (lvl === 3) {
      // Wide panoramic left storefront window + right sliding entrance
      const winX = bx + 16;
      const winW = bw - doorW - 44;
      const winY = eaveY + 36;
      const winH = wallH - 50;
      drawStorefrontWindow(ctx, winX, winY, winW, winH, 'market', false, '#473628');
      drawStripedAwning(ctx, winX - 5, eaveY + 24, winW + 10, 15, '#dc2626', '#fff8eb', 9);
      drawFlowerBox(ctx, winX + 10, winY + winH + 4, winW - 20, '#fb923c');
    } else {
      // Dual panoramic storefront windows flanking central sliding doors!
      const sidePad = lvl === 5 ? 18 : 14;
      const wingW = doorX - bx - sidePad - 10;
      const winY = eaveY + 38;
      const winH = wallH - 52;
      drawStorefrontWindow(ctx, bx + sidePad, winY, wingW, winH, 'market', false, '#3b2d22');
      drawStorefrontWindow(ctx, doorX + doorW + 10, winY, wingW, winH, 'market', false, '#3b2d22');
      drawStripedAwning(ctx, bx + sidePad - 4, eaveY + 25, wingW + 8, 15, '#dc2626', '#fff8eb', 6);
      drawStripedAwning(ctx, doorX + doorW + 6, eaveY + 25, wingW + 8, 15, '#dc2626', '#fff8eb', 6);
      drawFlowerBox(ctx, bx + sidePad + 4, winY + winH + 4, wingW - 8, '#f87171');
      drawFlowerBox(ctx, doorX + doorW + 14, winY + winH + 4, wingW - 8, '#f87171');
    }

    drawShopDoor(ctx, doorX, groundY - doorH, doorW, doorH, lvl >= 4, '#334155', 'rgba(186, 230, 253, 0.45)');
  } else {
    // Sv.6-8: Flagship Turkish Highway Supermarket with tall panoramic wing windows + sweeping central glass atrium!
    const atriumW = lvl === 6 ? 78 : lvl === 7 ? 84 : 90;
    const atriumX = cx - atriumW * 0.5;
    const sidePad = 18;
    const wingW = atriumX - bx - sidePad - 8;
    const winY = eaveY + 34;
    const winH = wallH - 48;

    drawStorefrontWindow(ctx, bx + sidePad, winY, wingW, winH, 'market', false, '#334155');
    drawStorefrontWindow(ctx, atriumX + atriumW + 8, winY, wingW, winH, 'market', false, '#334155');

    // Boutique striped awnings over side supermarket windows
    drawStripedAwning(ctx, bx + sidePad - 4, eaveY + 22, wingW + 8, 14, '#c81e1e', '#fff7ed', 6);
    drawStripedAwning(ctx, atriumX + atriumW + 4, eaveY + 22, wingW + 8, 14, '#c81e1e', '#fff7ed', 6);

    // Sweeping central curved glass entrance atrium frame
    const atriumTopY = eaveY + 8;
    const atriumH = groundY - atriumTopY;
    ctx.save();
    ctx.fillStyle = '#e5ddd0';
    rrect(ctx, atriumX - 4, atriumTopY, atriumW + 8, atriumH, 6);
    ctx.fill();
    ctx.strokeStyle = OUTLINE_WARM;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Tall curved glazed atrium transom above double sliding doors
    const transH = 26;
    ctx.fillStyle = '#7dd3fc';
    ctx.beginPath();
    ctx.moveTo(atriumX + 3, atriumTopY + transH);
    ctx.lineTo(atriumX + 3, atriumTopY + 12);
    ctx.quadraticCurveTo(cx, atriumTopY - 2, atriumX + atriumW - 3, atriumTopY + 12);
    ctx.lineTo(atriumX + atriumW - 3, atriumTopY + transH);
    ctx.closePath();
    ctx.fill();
    drawGlassReflection(ctx, atriumX + 3, atriumTopY + 2, atriumW - 6, transH, 0.34);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.restore();

    drawShopDoor(
      ctx,
      atriumX + 6,
      groundY - (atriumH - transH - 4),
      atriumW - 12,
      atriumH - transH - 4,
      true,
      '#1e293b',
      'rgba(186, 230, 253, 0.5)'
    );
  }

  // 4. 3D Pitched Roof (terracotta tiles on Sv.1-4, architectural metal+terracotta flagship on Sv.5-8)
  const roofOver = 10;
  const roofStyle = lvl <= 4 ? 'terracotta' : lvl <= 6 ? 'metalRed' : 'terracotta';
  drawPitchedRoof(ctx, bx - roofOver, eaveY + 2, bw + roofOver * 2, roofH, 24 + lvl * 1.5, roofStyle);

  // Rooftop architectural features per level
  if (lvl === 2 || lvl === 3) {
    drawChimney(ctx, bx + bw - 34, eaveY - roofH + 8, 15, 22, false);
  }
  if (lvl >= 4) {
    // Pitched glass skylight glowing over aisles
    const skyW = lvl >= 7 ? 108 : lvl >= 6 ? 88 : 66;
    const skyH = lvl >= 7 ? 24 : 20;
    drawRoofSkylight25D(ctx, cx - skyW * 0.5, eaveY - roofH + 14, skyW, skyH, lvl >= 7 ? 4 : 3);
  }
  if (lvl >= 5) {
    drawRooftopAC(ctx, bx + 28, eaveY - roofH + 14, 28, 18);
  }
  if (lvl >= 7) {
    drawRooftopAC(ctx, bx + bw - 56, eaveY - roofH + 14, 28, 18);
  }

  // Sweeping arched architectural atrium roof hood breaking eave on Sv.6-8!
  if (lvl >= 6) {
    const hoodW = lvl === 6 ? 90 : lvl === 7 ? 98 : 106;
    const hoodX = cx - hoodW * 0.5;
    const hoodTopY = eaveY - 24;
    ctx.save();
    ctx.fillStyle = 'rgba(28, 18, 12, 0.28)';
    ctx.beginPath();
    ctx.ellipse(cx, eaveY + 12, hoodW * 0.48, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    const hg = ctx.createLinearGradient(0, hoodTopY, 0, eaveY + 10);
    hg.addColorStop(0, lvl === 8 ? '#dc2626' : '#c81e1e');
    hg.addColorStop(1, '#8c1d18');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.moveTo(hoodX, eaveY + 10);
    ctx.quadraticCurveTo(cx, hoodTopY - 12, hoodX + hoodW, eaveY + 10);
    ctx.lineTo(hoodX + hoodW, eaveY + 16);
    ctx.quadraticCurveTo(cx, hoodTopY - 4, hoodX, eaveY + 16);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = OUTLINE_WARM;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Golden architectural trim arch on Sv.8
    if (lvl === 8) {
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(hoodX + 4, eaveY + 12);
      ctx.quadraticCurveTo(cx, hoodTopY - 7, hoodX + hoodW - 4, eaveY + 12);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 5. Crisp Architectural Fascia Sign
  const signW = Math.min(bw - 18, lvl <= 2 ? 124 : lvl <= 5 ? 168 : 186);
  const signH = lvl <= 2 ? 20 : 23;
  const signY = lvl >= 6 ? eaveY - 6 : eaveY + 1;
  drawFasciaSign(
    ctx,
    cx - signW * 0.5,
    signY,
    signW,
    signH,
    5,
    '#dc2626',
    '#991b1b',
    '#fbbf24',
    lvl >= 6 ? '7/24 SÜPERMARKET' : '7/24 MARKET',
    lvl <= 2 ? 10 : 11.5
  );

  // 6. Outdoor Diorama Props (Coolers & Potted Olive/Flower Shrubs)
  if (lvl === 2) {
    drawOutdoorCooler(ctx, bx + bw + 2, groundY - 26, 18, 28, '#dc2626');
  } else if (lvl >= 4) {
    drawOutdoorCooler(ctx, bx + 4, groundY - 26, 19, 28, '#dc2626');
    if (lvl >= 6) {
      drawOutdoorCooler(ctx, bx + bw - 23, groundY - 26, 19, 28, '#0284c7');
    }
  }

  // Flanking potted plants
  const plantY = groundY + 10;
  if (lvl <= 2) {
    drawPottedPlant(ctx, bx - 6, plantY, 0.85, 'shrub', true);
    drawPottedPlant(ctx, bx + bw + 6, plantY, 0.85, 'shrub', true);
  } else if (lvl <= 5) {
    drawPottedPlant(ctx, bx - 7, plantY, 0.95, 'olive', false);
    drawPottedPlant(ctx, bx + bw + 7, plantY, 0.95, 'olive', false);
  } else {
    drawPottedPlant(ctx, bx - 7, plantY + 2, 1.0, 'olive', false);
    drawPottedPlant(ctx, bx + bw + 7, plantY + 2, 1.0, 'olive', false);
    drawPottedPlant(ctx, cx - 50, plantY + 5, 0.78, 'shrub', true);
    drawPottedPlant(ctx, cx + 50, plantY + 5, 0.78, 'shrub', true);
  }
}

function drawMarketNight(ctx: CanvasRenderingContext2D, w: number, _h: number, level: number): void {
  const { lvl, bx, bw, wallH, roofH, groundY, eaveY } = getMarketDims(level);
  const cx = w * 0.5;

  // 1. Warm golden interior storefront window glow + soft sidewalk spill
  const spillW = bw * 0.56;
  drawRadialLightPool(
    ctx,
    cx,
    groundY + 4,
    spillW,
    38,
    'rgba(253, 224, 130, 0.58)',
    'rgba(245, 158, 11, 0.18)'
  );

  ctx.fillStyle = 'rgba(254, 240, 175, 0.86)';
  if (lvl <= 2) {
    const winW = lvl === 1 ? 84 : 100;
    rrect(ctx, bx + 16, eaveY + 34, winW, wallH - 48, 3);
    ctx.fill();
    rrect(ctx, bx + bw - 47, groundY - (wallH - 31), 30, wallH - 37, 2);
    ctx.fill();
  } else if (lvl <= 5) {
    const doorW = lvl >= 4 ? 54 : 44;
    const doorX = lvl === 3 ? bx + bw - doorW - 16 : cx - doorW * 0.5;
    if (lvl === 3) {
      rrect(ctx, bx + 16, eaveY + 36, bw - doorW - 44, wallH - 50, 3);
      ctx.fill();
    } else {
      const sidePad = lvl === 5 ? 18 : 14;
      const wingW = doorX - bx - sidePad - 10;
      rrect(ctx, bx + sidePad, eaveY + 38, wingW, wallH - 52, 3);
      ctx.fill();
      rrect(ctx, doorX + doorW + 10, eaveY + 38, wingW, wallH - 52, 3);
      ctx.fill();
    }
    rrect(ctx, doorX + 4, groundY - (wallH - 36), doorW - 8, wallH - 42, 2);
    ctx.fill();
  } else {
    const atriumW = lvl === 6 ? 78 : lvl === 7 ? 84 : 90;
    const atriumX = cx - atriumW * 0.5;
    const wingW = atriumX - bx - 26;
    rrect(ctx, bx + 18, eaveY + 34, wingW, wallH - 48, 3);
    ctx.fill();
    rrect(ctx, atriumX + atriumW + 8, eaveY + 34, wingW, wallH - 48, 3);
    ctx.fill();
    rrect(ctx, atriumX + 6, eaveY + 14, atriumW - 12, groundY - eaveY - 18, 4);
    ctx.fill();
  }

  // 2. Warm backlit fascia sign halo
  const signW = Math.min(bw - 18, lvl <= 2 ? 124 : lvl <= 5 ? 168 : 186);
  const signY = lvl >= 6 ? eaveY - 6 : eaveY + 1;
  drawRadialLightPool(ctx, cx, signY + 11, signW * 0.62, 22, 'rgba(254, 215, 130, 0.44)', 'rgba(245, 158, 11, 0.12)');
  ctx.fillStyle = 'rgba(255, 245, 210, 0.34)';
  rrect(ctx, cx - signW * 0.5 + 4, signY + 3, signW - 8, 15, 3);
  ctx.fill();

  // 3. Skylight warm glow from inside supermarket (Sv.4+)
  if (lvl >= 4) {
    const skyW = lvl >= 7 ? 108 : lvl >= 6 ? 88 : 66;
    const skyH = lvl >= 7 ? 24 : 20;
    drawRadialLightPool(ctx, cx, eaveY - roofH + 24, skyW * 0.68, 22, 'rgba(254, 240, 175, 0.52)', 'rgba(245, 158, 11, 0.14)');
    ctx.fillStyle = 'rgba(254, 243, 199, 0.78)';
    rrect(ctx, cx - skyW * 0.5 + 3, eaveY - roofH + 17, skyW - 6, skyH - 6, 2);
    ctx.fill();
  }
}

// ============================================================================
// 2. HIGHWAY CAFE (Otoyol Kafe) — Sv.1 -> Sv.8 Hay Day 2.5D Bistro & Terrace
// ============================================================================
function getCafeDims(level: number) {
  const lvl = clampFacilityLevel(level);
  const widths = [166, 188, 216, 236, 256, 274, 288, 298];
  const wallHs = [78, 84, 92, 96, 100, 106, 110, 112];
  const roofHs = [52, 56, 60, 64, 66, 70, 74, 76];
  const bw = widths[lvl - 1];
  const wallH = wallHs[lvl - 1];
  const roofH = roofHs[lvl - 1];
  const bx = Math.round((FACILITY_TEX_W - bw) * 0.5);
  const groundY = lvl <= 2 ? 226 : 216;
  const eaveY = groundY - wallH;
  return { lvl, bx, bw, wallH, roofH, groundY, eaveY };
}

function drawCafeDay(ctx: CanvasRenderingContext2D, w: number, h: number, level: number): void {
  const { lvl, bx, bw, wallH, roofH, groundY, eaveY } = getCafeDims(level);
  const cx = w * 0.5;

  // 1. Cozy Timber Deck Terrace (grows generously from Sv.2 -> Sv.8!)
  const deckX = Math.max(12, bx - (lvl >= 6 ? 14 : 18));
  const deckW = Math.min(w - 24, bw + (lvl >= 6 ? 28 : 36));
  const deckY = groundY - 12;
  const deckH = Math.min(h - deckY - 10, lvl <= 2 ? 62 : 76);

  drawWarmGroundShadow(ctx, deckX, deckY, deckW, deckH, 10, 6, 6, 0.72);
  const deckGrad = ctx.createLinearGradient(0, deckY, 0, deckY + deckH);
  deckGrad.addColorStop(0, '#c89056');
  deckGrad.addColorStop(0.55, '#b0763f');
  deckGrad.addColorStop(1, '#8e5a2c');
  ctx.fillStyle = deckGrad;
  rrect(ctx, deckX, deckY, deckW, deckH, 10);
  ctx.fill();

  // Horizontal wooden terrace planks
  ctx.save();
  rrect(ctx, deckX + 2, deckY + 2, deckW - 4, deckH - 4, 8);
  ctx.clip();
  for (let py = deckY + 8; py < deckY + deckH; py += 9) {
    ctx.strokeStyle = 'rgba(67, 32, 12, 0.30)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(deckX, py);
    ctx.lineTo(deckX + deckW, py);
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = OUTLINE_WARM;
  ctx.lineWidth = 1.6;
  rrect(ctx, deckX, deckY, deckW, deckH, 10);
  ctx.stroke();

  // Ground shadow directly behind deck from cafe facade
  drawWarmGroundShadow(ctx, bx, eaveY + 10, bw, wallH - 10, 4, 8, 8, 0.9);

  // 2. Main 2.5D Front Facade Wall (Cedar wood Sv.1-2, Warm Brick & Timber Sv.3-8)
  if (lvl <= 2) {
    drawTexturedWall(ctx, bx, eaveY, bw, wallH, '#c9884c', '#985d2d', 'timber');
  } else {
    drawTexturedWall(ctx, bx, eaveY, bw, wallH, '#cc6a4a', '#a1482e', 'brick');
    // Warm cream timbered upper band on Sv.3-5
    if (lvl <= 5) {
      drawTexturedWall(ctx, bx, eaveY, bw, 28, '#faf0dc', '#e7d7bc', 'plaster');
      // Timber half-beam studs
      ctx.fillStyle = '#5c3317';
      ctx.fillRect(bx, eaveY + 25, bw, 3.5);
      for (let tx = bx + 26; tx < bx + bw - 12; tx += 36) {
        ctx.fillRect(tx, eaveY, 4, 27);
      }
    }
  }

  // Stone base plinth
  drawStonePlinth(ctx, bx + 1, groundY - 15, bw - 2, 15, '#d5c7b2', '#aa9b84');

  // 3. Cafe Windows, Espresso Counter & Doors
  if (lvl <= 2) {
    // Sv.1-2: Espresso counter serving window + 2 cute bistro stools!
    const winW = lvl === 1 ? 82 : 98;
    const winX = lvl === 1 ? cx - winW * 0.5 : bx + 18;
    const winY = eaveY + 26;
    const winH = 38;
    drawStorefrontWindow(ctx, winX, winY, winW, winH, 'cafe', false, '#472a16');

    // Warm wooden serving shelf ledge
    ctx.fillStyle = '#e2b07e';
    rrect(ctx, winX - 6, winY + winH, winW + 12, 6, 2);
    ctx.fill();
    ctx.strokeStyle = OUTLINE_WARM;
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // Warm terracotta-and-cream striped fabric awning
    drawStripedAwning(ctx, winX - 8, eaveY + 12, winW + 16, 17, '#c2410c', '#fff7ed', lvl === 1 ? 7 : 9);

    if (lvl === 2) {
      drawShopDoor(ctx, bx + bw - 48, groundY - 56, 34, 56, false, '#5c3317', 'rgba(254, 240, 180, 0.32)');
    }

    // Two tiny bistro stools right in front of the coffee counter!
    for (const sx of [winX + winW * 0.3, winX + winW * 0.7]) {
      const sy = groundY + 15;
      ctx.fillStyle = 'rgba(30, 18, 10, 0.25)';
      ctx.beginPath();
      ctx.ellipse(sx + 2, sy + 2, 7, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#3f2210';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(sx - 3, sy - 9);
      ctx.lineTo(sx - 4.5, sy + 1);
      ctx.moveTo(sx + 3, sy - 9);
      ctx.lineTo(sx + 4.5, sy + 1);
      ctx.stroke();
      ctx.fillStyle = '#e5b37c';
      ctx.beginPath();
      ctx.ellipse(sx, sy - 9.5, 6.5, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = OUTLINE_WARM;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  } else {
    // Sv.3-8: Arched cozy cafe windows + welcoming central/side wood-glass doors!
    const doubleDoor = lvl >= 6;
    const doorW = doubleDoor ? 54 : 38;
    const doorH = wallH - 34;
    const doorX = cx - doorW * 0.5;

    const sidePad = 16;
    const winW = doorX - bx - sidePad - 10;
    const winY = eaveY + 32;
    const winH = wallH - 46;

    drawStorefrontWindow(ctx, bx + sidePad, winY, winW, winH, 'cafe', true, '#472a16');
    drawStorefrontWindow(ctx, doorX + doorW + 10, winY, winW, winH, 'cafe', true, '#472a16');

    if (lvl >= 4) {
      drawFlowerBox(ctx, bx + sidePad + 3, winY + winH + 4, winW - 6, '#fbbf24');
      drawFlowerBox(ctx, doorX + doorW + 13, winY + winH + 4, winW - 6, '#fbbf24');
    }

    drawShopDoor(
      ctx,
      doorX,
      groundY - doorH,
      doorW,
      doorH,
      doubleDoor,
      '#5c3317',
      'rgba(254, 240, 180, 0.36)'
    );

    // Striped awning over door / wings on Sv.4-5
    if (lvl === 4 || lvl === 5) {
      drawStripedAwning(ctx, doorX - 8, eaveY + 20, doorW + 16, 15, '#b45309', '#fffbeb', 6);
    }
  }

  // 4. 3D Pitched Roof + Cozy Steaming Chimney
  const roofOver = 10;
  drawPitchedRoof(
    ctx,
    bx - roofOver,
    eaveY + 2,
    bw + roofOver * 2,
    roofH,
    24 + lvl * 1.4,
    lvl <= 2 ? 'shingle' : 'terracotta'
  );

  // Steaming brick chimney (Sv.2+)
  if (lvl >= 2) {
    drawChimney(ctx, bx + bw - 40, eaveY - roofH + 2, 16, 26, lvl >= 3);
  }
  // Rooftop glass roastery skylight on Sv.6-8
  if (lvl >= 6) {
    const skyW = lvl === 8 ? 96 : 74;
    drawRoofSkylight25D(ctx, cx - skyW * 0.5, eaveY - roofH + 14, skyW, 20, 3);
  }

  // 5. Warm Timber & Brass Fascia Sign
  const signW = Math.min(bw - 18, lvl <= 2 ? 116 : lvl <= 5 ? 156 : 182);
  drawFasciaSign(
    ctx,
    cx - signW * 0.5,
    eaveY - 4,
    signW,
    21,
    5,
    '#7c3f1e',
    '#4c230e',
    '#f59e0b',
    lvl >= 6 ? 'OTOYOL BISTRO & KAFE' : 'OTOYOL KAFE',
    lvl <= 2 ? 10 : 11,
    '#fef3c7'
  );

  // 6. Outdoor Terrace Seating, Striped Cafe Umbrellas & Sv.6-8 Timber Pergola!
  const patioY = deckY + deckH - 14;

  if (lvl === 2) {
    drawObliqueUmbrellaTable(ctx, bx + bw - 34, patioY, '#c2410c', '#fff7ed', 0.78);
  } else if (lvl === 3) {
    drawObliqueUmbrellaTable(ctx, cx - 54, patioY, '#c2410c', '#fff7ed', 0.85);
    drawPottedPlant(ctx, cx + 62, patioY, 0.9, 'olive', false);
  } else if (lvl === 4 || lvl === 5) {
    drawObliqueUmbrellaTable(ctx, deckX + 58, patioY, '#c2410c', '#fff7ed', 0.88);
    drawObliqueUmbrellaTable(ctx, deckX + deckW - 58, patioY, '#0f766e', '#fff7ed', 0.88);
  } else if (lvl >= 6) {
    // 2.5D Grand Timber Pergola framing the front bistro terrace!
    const pLeft = deckX + 12;
    const pRight = deckX + deckW - 12;
    const pTopY = groundY + 4;
    const pFootY = deckY + deckH - 6;

    // Bistro tables & umbrellas tucked cozy on terrace
    drawObliqueUmbrellaTable(ctx, deckX + 64, patioY, '#b45309', '#fffbeb', 0.84);
    drawObliqueUmbrellaTable(ctx, deckX + deckW - 64, patioY, '#b45309', '#fffbeb', 0.84);
    if (lvl >= 7) {
      drawObliqueUmbrellaTable(ctx, cx, patioY + 2, '#9a3412', '#fffbeb', 0.78);
    }

    // Timber pergola posts
    const postXs = [pLeft, pLeft + (pRight - pLeft) * 0.34, pLeft + (pRight - pLeft) * 0.66, pRight];
    for (const px of postXs) {
      ctx.fillStyle = '#6b3a1d';
      ctx.fillRect(px - 3, pTopY, 6, pFootY - pTopY);
      ctx.strokeStyle = OUTLINE_WARM;
      ctx.lineWidth = 1.25;
      ctx.strokeRect(px - 3, pTopY, 6, pFootY - pTopY);
    }

    // Overhead pergola cross-beam & sunlit rafters
    ctx.fillStyle = '#854b27';
    rrect(ctx, pLeft - 5, pTopY - 4, pRight - pLeft + 10, 7, 2);
    ctx.fill();
    ctx.strokeStyle = OUTLINE_WARM;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Lush trailing green vine accents on pergola beam (Sv.7-8)
    if (lvl >= 7) {
      for (let vx = pLeft + 10; vx < pRight - 10; vx += 24) {
        ctx.fillStyle = '#3f7d32';
        ctx.beginPath();
        ctx.arc(vx, pTopY + 1, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#6db34f';
        ctx.beginPath();
        ctx.arc(vx - 1.5, pTopY - 0.5, 3, 0, Math.PI * 2);
        ctx.fill();
        if (lvl === 8) {
          ctx.fillStyle = '#fda4af';
          ctx.beginPath();
          ctx.arc(vx + 1, pTopY + 1.5, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Festive Edison string-light cord hanging gently across pergola
    ctx.strokeStyle = '#3b2414';
    ctx.lineWidth = 1.1;
    for (let i = 0; i < postXs.length - 1; i++) {
      const x1 = postXs[i];
      const x2 = postXs[i + 1];
      ctx.beginPath();
      ctx.moveTo(x1, pTopY + 3);
      ctx.quadraticCurveTo((x1 + x2) * 0.5, pTopY + 12, x2, pTopY + 3);
      ctx.stroke();
      for (let b = 1; b <= 3; b++) {
        const t = b / 4;
        const bxPos = x1 + (x2 - x1) * t;
        const byPos = pTopY + 3 + Math.sin(t * Math.PI) * 5.2;
        ctx.fillStyle = '#fef3c7';
        ctx.beginPath();
        ctx.arc(bxPos, byPos + 1.5, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Flanking Mediterranean cypress & olive stone planters
  drawPottedPlant(ctx, deckX + 4, deckY + deckH - 8, lvl >= 6 ? 0.96 : 0.82, lvl >= 6 ? 'cypress' : 'shrub', true);
  drawPottedPlant(ctx, deckX + deckW - 4, deckY + deckH - 8, lvl >= 6 ? 0.96 : 0.82, lvl >= 6 ? 'cypress' : 'shrub', true);
}

function drawCafeNight(ctx: CanvasRenderingContext2D, w: number, h: number, level: number): void {
  const { lvl, bx, bw, wallH, roofH, groundY, eaveY } = getCafeDims(level);
  const cx = w * 0.5;
  const deckX = Math.max(12, bx - (lvl >= 6 ? 14 : 18));
  const deckW = Math.min(w - 24, bw + (lvl >= 6 ? 28 : 36));
  const deckY = groundY - 12;
  const deckH = Math.min(h - deckY - 10, lvl <= 2 ? 62 : 76);

  // 1. Cozy amber-gold cafe window & doorway glow
  drawRadialLightPool(ctx, cx, groundY + 6, bw * 0.54, 42, 'rgba(253, 224, 130, 0.62)', 'rgba(245, 158, 11, 0.20)');

  ctx.fillStyle = 'rgba(254, 236, 165, 0.88)';
  if (lvl <= 2) {
    const winW = lvl === 1 ? 82 : 98;
    const winX = lvl === 1 ? cx - winW * 0.5 : bx + 18;
    rrect(ctx, winX, eaveY + 26, winW, 38, 3);
    ctx.fill();
  } else {
    const doorW = lvl >= 6 ? 54 : 38;
    const doorX = cx - doorW * 0.5;
    const winW = doorX - bx - 26;
    const winY = eaveY + 32;
    const winH = wallH - 46;
    rrect(ctx, bx + 16, winY + 4, winW, winH - 4, 8);
    ctx.fill();
    rrect(ctx, doorX + doorW + 10, winY + 4, winW, winH - 4, 8);
    ctx.fill();
    rrect(ctx, doorX + 4, groundY - (wallH - 38), doorW - 8, wallH - 44, 2);
    ctx.fill();
  }

  // 2. Warm backlit OTOYOL KAFE fascia glow
  const signW = Math.min(bw - 18, lvl <= 2 ? 116 : lvl <= 5 ? 156 : 182);
  drawRadialLightPool(ctx, cx, eaveY + 7, signW * 0.58, 20, 'rgba(253, 224, 130, 0.42)', 'rgba(245, 158, 11, 0.12)');

  // 3. Under-umbrella warm lantern pools on terrace
  const patioY = deckY + deckH - 22;
  if (lvl === 2) {
    drawRadialLightPool(ctx, bx + bw - 34, patioY, 28, 18, 'rgba(254, 230, 150, 0.56)', 'rgba(245, 158, 11, 0.16)');
  } else if (lvl === 3) {
    drawRadialLightPool(ctx, cx - 54, patioY, 32, 20, 'rgba(254, 230, 150, 0.58)', 'rgba(245, 158, 11, 0.16)');
  } else if (lvl >= 4) {
    drawRadialLightPool(ctx, deckX + 62, patioY, 34, 22, 'rgba(254, 230, 150, 0.56)', 'rgba(245, 158, 11, 0.16)');
    drawRadialLightPool(ctx, deckX + deckW - 62, patioY, 34, 22, 'rgba(254, 230, 150, 0.56)', 'rgba(245, 158, 11, 0.16)');
  }

  // 4. Sv.6-8 Glowing Pergola Edison String-Light Bulbs + Roastery Skylight
  if (lvl >= 6) {
    const skyW = lvl === 8 ? 96 : 74;
    drawRadialLightPool(ctx, cx, eaveY - roofH + 24, skyW * 0.65, 20, 'rgba(254, 240, 175, 0.50)', 'rgba(245, 158, 11, 0.14)');
    ctx.fillStyle = 'rgba(254, 243, 199, 0.78)';
    rrect(ctx, cx - skyW * 0.5 + 3, eaveY - roofH + 17, skyW - 6, 14, 2);
    ctx.fill();

    const pLeft = deckX + 12;
    const pRight = deckX + deckW - 12;
    const pTopY = groundY + 4;
    const postXs = [pLeft, pLeft + (pRight - pLeft) * 0.34, pLeft + (pRight - pLeft) * 0.66, pRight];
    for (let i = 0; i < postXs.length - 1; i++) {
      const x1 = postXs[i];
      const x2 = postXs[i + 1];
      for (let b = 1; b <= 3; b++) {
        const t = b / 4;
        const bxPos = x1 + (x2 - x1) * t;
        const byPos = pTopY + 4.5 + Math.sin(t * Math.PI) * 5.2;
        drawRadialLightPool(ctx, bxPos, byPos, 11, 11, 'rgba(254, 240, 175, 0.82)', 'rgba(245, 158, 11, 0.24)');
        ctx.fillStyle = '#fffbeb';
        ctx.beginPath();
        ctx.arc(bxPos, byPos, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

// ============================================================================
// 3. CAR WASH (Oto Yikama) — Sv.1 -> Sv.8 2.5D Sculptural Open Drive-In Tunnel
//    CRITICAL: Preserves open central drive-in bay (x=64..276, y=126..270)
//    so cars cleanly drive right inside at bayTexY=196!
// ============================================================================
function drawCarWashDay(ctx: CanvasRenderingContext2D, w: number, _h: number, level: number): void {
  const lvl = clampFacilityLevel(level);
  const cx = w * 0.5;
  const bayL = 62;
  const bayR = 278;
  const bayW = bayR - bayL; // 216px open tunnel bay
  const bayTop = 122;
  const bayBot = 274;
  const wingL = lvl <= 2 ? 22 : 14;
  const wingR = lvl <= 2 ? w - 22 : w - 14;
  const eaveY = 104;
  const roofH = lvl <= 2 ? 64 : lvl <= 5 ? 72 : 78;

  // 1. Ground shadow around entire 2.5D building footprint
  drawWarmGroundShadow(ctx, wingL, eaveY + 6, wingR - wingL, bayBot - eaveY - 4, 8, 8, 8, 0.85);

  // 2. Clean Dark Wet-Look Drive-In Tunnel Asphalt Floor (open south for vehicles!)
  const floorGrad = ctx.createLinearGradient(0, bayTop, 0, bayBot);
  floorGrad.addColorStop(0, '#273444');
  floorGrad.addColorStop(0.28, '#364657');
  floorGrad.addColorStop(0.82, '#435568');
  floorGrad.addColorStop(1, '#4f6275');
  ctx.fillStyle = floorGrad;
  rrect(ctx, bayL - 4, bayTop - 6, bayW + 8, bayBot - bayTop + 12, 6);
  ctx.fill();

  // Subtle tiled inner side tunnel wall perspective strips (inside portal edges)
  for (const side of ['left', 'right'] as const) {
    const sx = side === 'left' ? bayL : bayR - 10;
    const wg = ctx.createLinearGradient(sx, 0, sx + 10, 0);
    wg.addColorStop(0, side === 'left' ? '#cbd5e1' : '#64748b');
    wg.addColorStop(1, side === 'left' ? '#64748b' : '#cbd5e1');
    ctx.fillStyle = wg;
    ctx.fillRect(sx, bayTop + 4, 10, bayBot - bayTop - 8);
    // Ceramic tile lines
    ctx.strokeStyle = 'rgba(30, 58, 138, 0.25)';
    ctx.lineWidth = 0.8;
    for (let ty = bayTop + 14; ty < bayBot - 6; ty += 12) {
      ctx.beginPath();
      ctx.moveTo(sx, ty);
      ctx.lineTo(sx + 10, ty);
      ctx.stroke();
    }
  }

  // Bay lanes & recessed stainless floor drain grates (1 lane Sv.1-2, 2 lanes Sv.3-5, 3 lanes Sv.6-8)
  const laneCount = lvl <= 2 ? 1 : lvl <= 5 ? 2 : 3;
  const laneW = (bayW - 24) / laneCount;
  for (let i = 0; i < laneCount; i++) {
    const lx = bayL + 12 + i * laneW;
    const lcx = lx + laneW * 0.5;

    // Subtle water-sheen wet highlight along wash track
    const sheen = ctx.createLinearGradient(lcx - 20, bayTop + 16, lcx + 20, bayBot - 16);
    sheen.addColorStop(0, 'rgba(186, 230, 253, 0.04)');
    sheen.addColorStop(0.5, 'rgba(186, 230, 253, 0.13)');
    sheen.addColorStop(1, 'rgba(186, 230, 253, 0.05)');
    ctx.fillStyle = sheen;
    ctx.fillRect(lx + 6, bayTop + 16, laneW - 12, bayBot - bayTop - 26);

    // Recessed center stainless floor drain grate
    ctx.fillStyle = '#1e293b';
    rrect(ctx, lcx - 8, bayTop + 26, 16, bayBot - bayTop - 44, 3);
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1;
    for (let gy = bayTop + 31; gy < bayBot - 22; gy += 6) {
      ctx.beginPath();
      ctx.moveTo(lcx - 6.5, gy);
      ctx.lineTo(lcx + 6.5, gy);
      ctx.stroke();
    }

    // Crisp blue-white painted entry guide chevrons at front apron
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.65)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(lcx - 10, bayBot - 6);
    ctx.lineTo(lcx, bayBot - 14);
    ctx.lineTo(lcx + 10, bayBot - 6);
    ctx.stroke();

    // Divider paint stripe between multi-lanes
    if (i > 0) {
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.58)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.moveTo(lx, bayTop + 18);
      ctx.lineTo(lx, bayBot - 8);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  // Deep recessed portal top shadow giving true 3D tunnel depth
  const depthShadow = ctx.createLinearGradient(0, bayTop - 2, 0, bayTop + 26);
  depthShadow.addColorStop(0, 'rgba(15, 23, 42, 0.72)');
  depthShadow.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = depthShadow;
  ctx.fillRect(bayL, bayTop - 2, bayW, 28);

  // 3. Left & Right 2.5D Utility Room Wings flanking the open drive-in portal!
  const leftW = bayL - wingL;
  const rightW = wingR - bayR;
  const wingH = bayBot - eaveY - 4;

  drawTexturedWall(ctx, wingL, eaveY, leftW, wingH, '#f1f5f9', '#cbd5e1', 'plaster', OUTLINE_SLATE);
  drawTexturedWall(ctx, bayR, eaveY, rightW, wingH, '#f1f5f9', '#cbd5e1', 'plaster', OUTLINE_SLATE);

  // Ceramic aqua-blue architectural base plinth on side wings
  drawStonePlinth(ctx, wingL + 1, bayBot - 26, leftW - 2, 22, '#60a5fa', '#2563eb', OUTLINE_SLATE);
  drawStonePlinth(ctx, bayR + 1, bayBot - 26, rightW - 2, 22, '#60a5fa', '#2563eb', OUTLINE_SLATE);

  // Frosted utility room windows + blue wash equipment details on wings
  if (lvl >= 3) {
    drawStorefrontWindow(ctx, wingL + 8, eaveY + 34, leftW - 16, 36, 'frosted', false, '#1e3a8a');
    drawStorefrontWindow(ctx, bayR + 8, eaveY + 34, rightW - 16, 36, 'frosted', false, '#1e3a8a');
  } else {
    // Cozy side hose cabinet & tile trim for Sv.1-2
    ctx.fillStyle = '#0284c7';
    rrect(ctx, wingL + 8, eaveY + 42, leftW - 16, 32, 3);
    ctx.fill();
    ctx.strokeStyle = OUTLINE_SLATE;
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.fillStyle = '#0284c7';
    rrect(ctx, bayR + 8, eaveY + 42, rightW - 16, 32, 3);
    ctx.fill();
    ctx.stroke();
  }

  // Water-recycling cylindrical tanks & chrome piping on Sv.5-8!
  if (lvl >= 5) {
    const drawWaterTank = (tx: number, ty: number) => {
      const tg = ctx.createLinearGradient(tx - 9, ty, tx + 9, ty);
      tg.addColorStop(0, '#bae6fd');
      tg.addColorStop(0.45, '#38bdf8');
      tg.addColorStop(1, '#0369a1');
      ctx.fillStyle = tg;
      rrect(ctx, tx - 9, ty - 42, 18, 42, 6);
      ctx.fill();
      ctx.strokeStyle = OUTLINE_SLATE;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      // Stainless steel straps
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(tx - 9, ty - 31, 18, 3);
      ctx.fillRect(tx - 9, ty - 16, 18, 3);
      // Connecting return pipe into wall
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(tx, ty - 42);
      ctx.lineTo(tx, ty - 48);
      ctx.lineTo(tx + (tx < cx ? 14 : -14), ty - 48);
      ctx.stroke();
    };
    drawWaterTank(wingL + leftW * 0.5, bayBot - 28);
    if (lvl >= 6) {
      drawWaterTank(bayR + rightW * 0.5, bayBot - 28);
    }
  }

  // 4. Sculptural 2.5D Arched Front Tunnel Portal Header Beam (above open drive-in bay)
  ctx.save();
  const portalH = 28;
  const headerG = ctx.createLinearGradient(0, eaveY, 0, eaveY + portalH);
  headerG.addColorStop(0, '#f8fafc');
  headerG.addColorStop(1, '#cbd5e1');
  ctx.fillStyle = headerG;
  ctx.beginPath();
  ctx.moveTo(bayL - 3, eaveY);
  ctx.lineTo(bayR + 3, eaveY);
  ctx.lineTo(bayR + 3, eaveY + portalH + 10);
  // Graceful shallow architectural arch over the open tunnel bay!
  ctx.quadraticCurveTo(cx, eaveY + portalH - 14, bayL - 3, eaveY + portalH + 10);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = OUTLINE_SLATE;
  ctx.lineWidth = 1.7;
  ctx.stroke();

  // Crisp blue architectural arch accent rib
  ctx.strokeStyle = '#0284c7';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(bayL, eaveY + portalH + 8);
  ctx.quadraticCurveTo(cx, eaveY + portalH - 14, bayR, eaveY + portalH + 8);
  ctx.stroke();

  // Recessed warm bay downlight housings along the arch
  const lightCount = lvl <= 2 ? 3 : lvl <= 5 ? 4 : 5;
  for (let i = 0; i < lightCount; i++) {
    const t = (i + 0.5) / lightCount;
    const lx = bayL + 14 + t * (bayW - 28);
    const ly = eaveY + portalH - 1 - Math.sin(t * Math.PI) * 5;
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.ellipse(lx, ly, 4.5, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 0.9;
    ctx.stroke();
  }
  ctx.restore();

  // 5. Tall Pitched Blue-and-Steel 2.5D Architectural Roof
  drawPitchedRoof(
    ctx,
    wingL - 8,
    eaveY + 2,
    wingR - wingL + 16,
    roofH,
    26,
    'metalBlue',
    OUTLINE_SLATE
  );

  // Rooftop skylights & reclamation equipment on higher levels
  if (lvl >= 4) {
    const skyW = lvl >= 7 ? 124 : 90;
    drawRoofSkylight25D(ctx, cx - skyW * 0.5, eaveY - roofH + 16, skyW, 20, lvl >= 7 ? 4 : 3);
  }
  if (lvl >= 7) {
    drawRooftopAC(ctx, wingL + 36, eaveY - roofH + 15, 28, 17);
    drawRooftopAC(ctx, wingR - 64, eaveY - roofH + 15, 28, 17);
  }

  // 6. Overhead OTO YIKAMA Frieze Sign
  const signW = lvl <= 2 ? 154 : lvl <= 5 ? 186 : 210;
  drawFasciaSign(
    ctx,
    cx - signW * 0.5,
    eaveY - 8,
    signW,
    23,
    5,
    '#0284c7',
    '#0c4a6e',
    '#38bdf8',
    lvl >= 6 ? 'OTO YIKAMA TÜNEL' : 'OTO YIKAMA',
    lvl <= 2 ? 11 : 12
  );

  // 7. Safety bollards & tidy shrubs flanking the outer apron (never blocking bay!)
  drawBollard25D(ctx, bayL - 7, bayBot - 2, '#38bdf8', '#0f172a');
  drawBollard25D(ctx, bayR + 7, bayBot - 2, '#38bdf8', '#0f172a');
  if (lvl >= 4) {
    drawPottedPlant(ctx, wingL + 12, bayBot + 4, 0.82, 'shrub', false);
    drawPottedPlant(ctx, wingR - 12, bayBot + 4, 0.82, 'shrub', false);
  }
}

function drawCarWashNight(ctx: CanvasRenderingContext2D, w: number, _h: number, level: number): void {
  const lvl = clampFacilityLevel(level);
  const cx = w * 0.5;
  const bayL = 62;
  const bayR = 278;
  const bayW = bayR - bayL;
  const eaveY = 104;
  const roofH = lvl <= 2 ? 64 : lvl <= 5 ? 72 : 78;
  const wingL = lvl <= 2 ? 22 : 14;
  const wingR = lvl <= 2 ? w - 22 : w - 14;
  const leftW = bayL - wingL;
  const rightW = wingR - bayR;

  // 1. Warm interior bay downlights illuminating the open tunnel floor
  drawRadialLightPool(ctx, cx, 178, 108, 66, 'rgba(254, 243, 199, 0.44)', 'rgba(186, 230, 253, 0.16)');

  const lightCount = lvl <= 2 ? 3 : lvl <= 5 ? 4 : 5;
  for (let i = 0; i < lightCount; i++) {
    const t = (i + 0.5) / lightCount;
    const lx = bayL + 14 + t * (bayW - 28);
    const ly = eaveY + 27 - Math.sin(t * Math.PI) * 5;
    drawRadialLightPool(ctx, lx, ly + 14, 26, 30, 'rgba(255, 248, 220, 0.56)', 'rgba(253, 224, 130, 0.14)');
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.ellipse(lx, ly, 4.5, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. Frosted side utility room windows glowing softly at night
  if (lvl >= 3) {
    ctx.fillStyle = 'rgba(254, 243, 199, 0.72)';
    rrect(ctx, wingL + 8, eaveY + 34, leftW - 16, 36, 2);
    ctx.fill();
    rrect(ctx, bayR + 8, eaveY + 34, rightW - 16, 36, 2);
    ctx.fill();
  }

  // 3. Overhead OTO YIKAMA sign practical backlight
  const signW = lvl <= 2 ? 154 : lvl <= 5 ? 186 : 210;
  drawRadialLightPool(ctx, cx, eaveY + 3, signW * 0.58, 22, 'rgba(224, 242, 254, 0.42)', 'rgba(56, 189, 248, 0.12)');

  // 4. Rooftop skylight glow on Sv.4+
  if (lvl >= 4) {
    const skyW = lvl >= 7 ? 124 : 90;
    ctx.fillStyle = 'rgba(254, 243, 199, 0.74)';
    rrect(ctx, cx - skyW * 0.5 + 3, eaveY - roofH + 19, skyW - 6, 14, 2);
    ctx.fill();
  }
}

// ============================================================================
// 4. TIRE SERVICE (Lastik & Bakim) — Sv.1 -> Sv.8 2.5D Auto Workshop & Lift Bay
//    CRITICAL: Preserves open central drive-in garage bay (x=62..278, y=130..272)
//    so cars visibly drive right onto the yellow hydraulic floor lift rails!
// ============================================================================
function drawTireDay(ctx: CanvasRenderingContext2D, w: number, _h: number, level: number): void {
  const lvl = clampFacilityLevel(level);
  const cx = w * 0.5;
  const bayL = 62;
  const bayR = 278;
  const bayW = bayR - bayL; // 216px open service garage bay
  const bayTop = 128;
  const bayBot = 272;
  const wingL = lvl <= 2 ? 20 : 12;
  const wingR = lvl <= 2 ? w - 20 : w - 12;
  const eaveY = 104;
  const roofH = lvl <= 2 ? 62 : lvl <= 5 ? 70 : 76;

  // 1. Ground shadow around workshop
  drawWarmGroundShadow(ctx, wingL, eaveY + 6, wingR - wingL, bayBot - eaveY - 2, 7, 8, 8, 0.88);

  // 2. Clean Epoxy Workshop Garage Floor (open south for vehicles!)
  const floorGrad = ctx.createLinearGradient(0, bayTop, 0, bayBot);
  floorGrad.addColorStop(0, '#3a424d');
  floorGrad.addColorStop(0.3, '#525c69');
  floorGrad.addColorStop(0.85, '#646f7d');
  floorGrad.addColorStop(1, '#75818f');
  ctx.fillStyle = floorGrad;
  rrect(ctx, bayL - 4, bayTop - 4, bayW + 8, bayBot - bayTop + 10, 5);
  ctx.fill();

  // Subtle garage concrete expansion grid
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.24)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(bayL, bayTop + 48);
  ctx.lineTo(bayR, bayTop + 48);
  ctx.moveTo(bayL, bayTop + 98);
  ctx.lineTo(bayR, bayTop + 98);
  ctx.stroke();

  // Yellow Hydraulic Floor Lift Rails inside the open garage bay!
  const liftCount = lvl <= 2 ? 1 : lvl <= 5 ? 2 : 3;
  const laneW = (bayW - 18) / liftCount;
  for (let i = 0; i < liftCount; i++) {
    const lx = bayL + 9 + i * laneW;
    const lcx = lx + laneW * 0.5;
    const railSpan = Math.min(20, laneW * 0.27);
    const railTop = bayTop + 26;
    const railH = bayBot - bayTop - 42;

    // Recessed hydraulic lift pit outline
    ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
    rrect(ctx, lcx - railSpan - 6, railTop - 4, (railSpan + 6) * 2, railH + 8, 3);
    ctx.fill();

    // Twin heavy-duty safety-yellow hydraulic floor lift rails
    for (const dir of [-1, 1]) {
      const rx = lcx + dir * railSpan - 4;
      const rg = ctx.createLinearGradient(rx, railTop, rx + 8, railTop);
      rg.addColorStop(0, '#fde047');
      rg.addColorStop(0.55, '#eab308');
      rg.addColorStop(1, '#a16207');
      ctx.fillStyle = rg;
      rrect(ctx, rx, railTop, 8, railH, 2);
      ctx.fill();
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.1;
      ctx.stroke();

      // Anti-slip rubber lift pads
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(rx + 1.5, railTop + 10, 5, 11);
      ctx.fillRect(rx + 1.5, railTop + railH - 21, 5, 11);
    }

    // Center hydraulic scissor crossbar
    ctx.fillStyle = '#334155';
    ctx.fillRect(lcx - railSpan + 4, railTop + railH * 0.48, (railSpan - 4) * 2, 5);

    // Subtle yellow entry apron stop line
    ctx.fillStyle = 'rgba(250, 204, 21, 0.72)';
    ctx.fillRect(lcx - railSpan - 2, bayBot - 7, (railSpan + 2) * 2, 2.5);
  }

  // Deep interior overhang shadow inside tall open bay
  const bayShadow = ctx.createLinearGradient(0, bayTop, 0, bayTop + 24);
  bayShadow.addColorStop(0, 'rgba(15, 23, 42, 0.72)');
  bayShadow.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = bayShadow;
  ctx.fillRect(bayL, bayTop, bayW, 24);

  // 3. Left & Right 2.5D Workshop Wing Rooms (Warm brick + steel workshop facade!)
  const leftW = bayL - wingL;
  const rightW = wingR - bayR;
  const wingH = bayBot - eaveY - 4;
  const wingStyle = lvl <= 3 ? 'brick' : 'plaster';
  const wTop = lvl <= 3 ? '#c9714b' : '#ece7dc';
  const wBot = lvl <= 3 ? '#9f4e2e' : '#cfc6b5';

  drawTexturedWall(ctx, wingL, eaveY, leftW, wingH, wTop, wBot, wingStyle, OUTLINE_SLATE);
  drawTexturedWall(ctx, bayR, eaveY, rightW, wingH, wTop, wBot, wingStyle, OUTLINE_SLATE);

  // Dark charcoal workshop concrete plinth
  drawStonePlinth(ctx, wingL + 1, bayBot - 24, leftW - 2, 20, '#64748b', '#334155', OUTLINE_SLATE);
  drawStonePlinth(ctx, bayR + 1, bayBot - 24, rightW - 2, 20, '#64748b', '#334155', OUTLINE_SLATE);

  // Side workshop window clearly revealing the RED MECHANIC TOOL CHEST inside!
  drawStorefrontWindow(ctx, wingL + 6, eaveY + 32, leftW - 12, 42, 'workshop', false, '#1e293b');
  if (lvl >= 5) {
    drawStorefrontWindow(ctx, bayR + 6, eaveY + 32, rightW - 12, 42, 'workshop', false, '#1e293b');
  } else {
    // Parts room louvered steel service panel on right wing
    ctx.fillStyle = '#475569';
    rrect(ctx, bayR + 8, eaveY + 38, rightW - 16, 34, 2);
    ctx.fill();
    ctx.strokeStyle = OUTLINE_SLATE;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.strokeStyle = '#94a3b8';
    for (let ly = eaveY + 44; ly < eaveY + 68; ly += 5) {
      ctx.beginPath();
      ctx.moveTo(bayR + 11, ly);
      ctx.lineTo(wingR - 11, ly);
      ctx.stroke();
    }
  }

  // Yellow-and-black industrial safety hazard jamb strips flanking open bay doorway
  for (const jx of [bayL - 5, bayR]) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(jx, bayTop + 2, 5, bayBot - bayTop - 10);
    ctx.clip();
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(jx, bayTop + 2, 5, bayBot - bayTop - 10);
    ctx.fillStyle = '#1e293b';
    for (let sy = bayTop; sy < bayBot; sy += 10) {
      ctx.beginPath();
      ctx.moveTo(jx, sy);
      ctx.lineTo(jx + 5, sy + 4);
      ctx.lineTo(jx + 5, sy + 8);
      ctx.lineTo(jx, sy + 4);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = OUTLINE_SLATE;
    ctx.lineWidth = 1;
    ctx.strokeRect(jx, bayTop + 2, 5, bayBot - bayTop - 10);
  }

  // 4. Tall Open Roll-Up Garage Door Header (tucked slatted shutter at top of bay!)
  ctx.save();
  const shutterY = eaveY + 13;
  const shutterH = 19;
  const sg = ctx.createLinearGradient(0, shutterY, 0, shutterY + shutterH);
  sg.addColorStop(0, '#cbd5e1');
  sg.addColorStop(0.65, '#94a3b8');
  sg.addColorStop(1, '#475569');
  ctx.fillStyle = sg;
  ctx.fillRect(bayL, shutterY, bayW, shutterH);
  // Corrugated roll-up slats
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.45)';
  ctx.lineWidth = 1.1;
  for (let sy = shutterY + 4; sy < shutterY + shutterH; sy += 4.2) {
    ctx.beginPath();
    ctx.moveTo(bayL, sy);
    ctx.lineTo(bayR, sy);
    ctx.stroke();
  }
  // Yellow bottom rubber seal bar on lifted garage door
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(bayL, shutterY + shutterH - 3.5, bayW, 3.5);
  ctx.strokeStyle = OUTLINE_SLATE;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(bayL, shutterY, bayW, shutterH);
  ctx.restore();

  // 5. Pitched Ribbed-Metal 2.5D Garage Roof
  drawPitchedRoof(
    ctx,
    wingL - 8,
    eaveY + 2,
    wingR - wingL + 16,
    roofH,
    24,
    'metalSlate',
    OUTLINE_SLATE
  );

  // Industrial skylights & rooftop exhaust vents on higher levels
  if (lvl >= 5) {
    const skyW = lvl >= 7 ? 116 : 86;
    drawRoofSkylight25D(ctx, cx - skyW * 0.5, eaveY - roofH + 16, skyW, 19, lvl >= 7 ? 4 : 3);
  }
  if (lvl >= 4) {
    // Rotary silver turbine roof vents
    const ventXs = lvl >= 6 ? [wingL + 46, wingR - 46] : [wingR - 54];
    for (const vx of ventXs) {
      const vy = eaveY - roofH + 22;
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.ellipse(vx, vy, 9, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = OUTLINE_SLATE;
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.fillStyle = '#64748b';
      ctx.fillRect(vx - 5, vy - 2, 10, 3);
    }
  }

  // 6. Amber & Navy Workshop Fascia Sign
  const signW = lvl <= 2 ? 156 : lvl <= 5 ? 190 : 214;
  drawFasciaSign(
    ctx,
    cx - signW * 0.5,
    eaveY - 8,
    signW,
    23,
    5,
    '#1e3a5f',
    '#0f172a',
    '#f59e0b',
    lvl >= 6 ? 'LASTİK & OTO BAKIM' : 'LASTİK & BAKIM',
    lvl <= 2 ? 11 : 11.8,
    '#fef3c7'
  );

  // 7. Stacked Rubber Tires flanking doorway + Blue Air Compressor Tank (Sv.3-8)
  drawTireStack25D(ctx, wingL + 16, bayBot + 2, lvl >= 5 ? 4 : 3, 0.92);
  drawTireStack25D(ctx, wingR - 16, bayBot + 2, lvl >= 6 ? 4 : 3, 0.92);

  if (lvl >= 3) {
    drawAirCompressor25D(ctx, bayR + rightW * 0.52, bayBot - 22, lvl >= 6 ? 0.92 : 0.82);
  }
  if (lvl >= 7) {
    drawTireStack25D(ctx, wingL + 38, bayBot + 5, 2, 0.82);
    drawTireStack25D(ctx, wingR - 38, bayBot + 5, 2, 0.82);
  }
}

function drawTireNight(ctx: CanvasRenderingContext2D, w: number, _h: number, level: number): void {
  const lvl = clampFacilityLevel(level);
  const cx = w * 0.5;
  const bayL = 62;
  const bayR = 278;
  const wingL = lvl <= 2 ? 20 : 12;
  const wingR = lvl <= 2 ? w - 20 : w - 12;
  const leftW = bayL - wingL;
  const rightW = wingR - bayR;
  const eaveY = 104;
  const roofH = lvl <= 2 ? 62 : lvl <= 5 ? 70 : 76;

  // 1. Warm workshop bay overhead illumination spilling across hydraulic lifts
  drawRadialLightPool(ctx, cx, 184, 108, 66, 'rgba(254, 240, 175, 0.46)', 'rgba(245, 158, 11, 0.14)');

  // Recessed warm work lamps inside bay header
  const lampCount = lvl <= 2 ? 2 : 3;
  for (let i = 0; i < lampCount; i++) {
    const lx = bayL + ((i + 0.5) / lampCount) * (bayR - bayL);
    drawRadialLightPool(ctx, lx, 146, 34, 28, 'rgba(254, 243, 199, 0.62)', 'rgba(245, 158, 11, 0.16)');
    ctx.fillStyle = '#fffbeb';
    rrect(ctx, lx - 10, 132, 20, 3.5, 1.5);
    ctx.fill();
  }

  // 2. Side tool-room windows glowing warmly golden!
  ctx.fillStyle = 'rgba(254, 236, 165, 0.82)';
  rrect(ctx, wingL + 6, eaveY + 32, leftW - 12, 42, 2);
  ctx.fill();
  if (lvl >= 5) {
    rrect(ctx, bayR + 6, eaveY + 32, rightW - 12, 42, 2);
    ctx.fill();
  }

  // 3. Amber backlit workshop sign
  const signW = lvl <= 2 ? 156 : lvl <= 5 ? 190 : 214;
  drawRadialLightPool(ctx, cx, eaveY + 3, signW * 0.58, 22, 'rgba(253, 224, 130, 0.44)', 'rgba(245, 158, 11, 0.12)');

  // 4. Rooftop skylight glow on Sv.5+
  if (lvl >= 5) {
    const skyW = lvl >= 7 ? 116 : 86;
    ctx.fillStyle = 'rgba(254, 243, 199, 0.74)';
    rrect(ctx, cx - skyW * 0.5 + 3, eaveY - roofH + 19, skyW - 6, 13, 2);
    ctx.fill();
  }
}

// ============================================================================
// 5. EV CHARGER (Legacy Fallback Sv.1 -> Sv.8) — Cozy 2.5D Solar EV Pavilion
// ============================================================================
function drawEvDay(ctx: CanvasRenderingContext2D, w: number, h: number, level: number): void {
  const lvl = clampFacilityLevel(level);
  const cx = w * 0.5;
  const bw = Math.min(300, 196 + lvl * 13);
  const bx = cx - bw * 0.5;
  const eaveY = 104;
  const roofH = 58 + lvl * 2;
  const padBot = h - 22;

  // Clean sunlit paving pad
  drawWarmGroundShadow(ctx, bx - 10, eaveY + 12, bw + 20, padBot - eaveY - 8, 12, 6, 7, 0.72);
  const padGrad = ctx.createLinearGradient(0, eaveY + 20, 0, padBot);
  padGrad.addColorStop(0, '#dde6e3');
  padGrad.addColorStop(1, '#c5d3ce');
  ctx.fillStyle = padGrad;
  rrect(ctx, bx - 10, eaveY + 18, bw + 20, padBot - eaveY - 18, 12);
  ctx.fill();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Warm timber-and-steel pavilion support columns
  const cols = [bx + 12, bx + bw - 18];
  for (const colX of cols) {
    ctx.fillStyle = '#8b5a2b';
    rrect(ctx, colX, eaveY, 10, padBot - eaveY - 26, 2);
    ctx.fill();
    ctx.strokeStyle = OUTLINE_WARM;
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  // Sleek 2.5D white-and-emerald fast-charger pedestals facing forward
  const chargerCount = lvl <= 2 ? 2 : lvl <= 5 ? 3 : 4;
  const span = bw - 62;
  for (let i = 0; i < chargerCount; i++) {
    const px = bx + 31 + (i / (chargerCount - 1)) * span;
    const py = 186;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
    rrect(ctx, px - 9, py + 4, 20, 36, 3);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    rrect(ctx, px - 10, py, 20, 38, 3);
    ctx.fill();
    ctx.strokeStyle = OUTLINE_SLATE;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#10b981';
    ctx.fillRect(px - 8, py + 2, 16, 4.5);
    ctx.fillStyle = '#1e293b';
    rrect(ctx, px - 6, py + 9, 12, 9, 1.5);
    ctx.fill();
  }

  // Sloped Photovoltaic Solar Canopy Roof
  drawPitchedRoof(ctx, bx - 10, eaveY + 4, bw + 20, roofH, 20, 'metalSlate', OUTLINE_SLATE);

  // Subtle solar cell grid lines across pitched roof
  ctx.save();
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.34)';
  ctx.lineWidth = 1;
  for (let sy = eaveY - roofH + 14; sy < eaveY - 4; sy += 13) {
    ctx.beginPath();
    ctx.moveTo(bx + 12, sy);
    ctx.lineTo(bx + bw - 12, sy);
    ctx.stroke();
  }
  ctx.restore();

  // Crisp Emerald Architectural Fascia Sign
  drawFasciaSign(
    ctx,
    cx - 88,
    eaveY - 6,
    176,
    22,
    5,
    '#059669',
    '#065f46',
    '#a7f3d0',
    'EV HIZLI ŞARJ',
    11.5
  );

  // Flanking olive planters
  drawPottedPlant(ctx, bx - 4, padBot - 6, 0.85, 'olive', false);
  drawPottedPlant(ctx, bx + bw + 4, padBot - 6, 0.85, 'olive', false);
}

function drawEvNight(ctx: CanvasRenderingContext2D, w: number, _h: number, level: number): void {
  const lvl = clampFacilityLevel(level);
  const cx = w * 0.5;
  const bw = Math.min(300, 196 + lvl * 13);
  const bx = cx - bw * 0.5;

  drawRadialLightPool(ctx, cx, 196, bw * 0.52, 54, 'rgba(254, 243, 199, 0.44)', 'rgba(167, 243, 208, 0.16)');
  drawRadialLightPool(ctx, cx, 105, 96, 20, 'rgba(167, 243, 208, 0.42)', 'rgba(16, 185, 129, 0.12)');

  const chargerCount = lvl <= 2 ? 2 : lvl <= 5 ? 3 : 4;
  const span = bw - 62;
  for (let i = 0; i < chargerCount; i++) {
    const px = bx + 31 + (i / (chargerCount - 1)) * span;
    drawRadialLightPool(ctx, px, 194, 16, 16, 'rgba(167, 243, 208, 0.65)', 'rgba(16, 185, 129, 0.16)');
    ctx.fillStyle = '#d1fae5';
    ctx.fillRect(px - 7, 188, 14, 4);
  }
}

// ============================================================================
// REGISTRY & EXPORTS (100% Backward Compatible)
// ============================================================================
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

  // 0. Hay Day sunlit grassy construction parcel with wooden fence posts & rope rails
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
