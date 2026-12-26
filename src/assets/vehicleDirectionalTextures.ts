import Phaser from 'phaser';

/**
 * Petrol Ofisi Tycoon v22.0 — 3-Directional 2.5D Vehicle Textures Generator.
 *
 * Generates crisp Hay Day / Cozy Tycoon ~40 deg front-facing oblique diorama
 * `${key}_front` (driving DOWN / +Y toward viewer) and `${key}_back` (driving UP / -Y
 * away from viewer or parked nose-in) sprites for EVERY vehicle key in the game.
 *
 * Matches the exact paint palettes, liveries, roof details, sunlit top-left
 * highlights, warm 1.4-1.8px ink outlines (#2b241d / #1e293b), and soft ground
 * contact shadows of `textureGenerator.ts` and `v19ExpansionTextures.ts`.
 * ZERO Unicode emojis, ZERO harsh neon.
 */

export const DIR_VEH_W = 76;
export const DIR_VEH_H = 104;
export const DIR_VEH_LARGE_W = 86;
export const DIR_VEH_LARGE_H = 124;

export const DIRECTIONAL_VEHICLE_KEYS: readonly string[] = [
  // From textureGenerator.ts (22 keys)
  'car_sedan_0',
  'car_sedan_1',
  'car_sedan_2',
  'car_sedan_3',
  'car_suv_0',
  'car_suv_1',
  'car_suv_2',
  'car_minibus_0',
  'car_minibus_1',
  'car_vip',
  'veh_taxi',
  'car_taxi',
  'veh_courier',
  'car_van',
  'veh_influencer',
  'veh_ambulance',
  'veh_police',
  'tanker_truck',
  'car_bus',
  'car_truck',
  'car_ev_0',
  'car_ev_1',
  // From v19ExpansionTextures.ts (8 keys)
  'veh_camper',
  'veh_beetle',
  'veh_supercar',
  'veh_rally',
  'veh_limousine',
  'veh_motorcycle',
  'veh_supply_truck',
  'veh_classic_club',
] as const;

type FacingDir = 'front' | 'back';
type PlateCode = '34' | '06' | '35' | '07';

const INK_WARM = '#2b241d';
const INK_SLATE = '#1e293b';

// ============================================================================
// 1. SHARED 2.5D DIORAMA PRIMITIVES
// ============================================================================

function makeCanvasTexture(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
): void {
  if (scene.textures.exists(key)) return;
  const canvasTex = scene.textures.createCanvas(key, width, height);
  if (!canvasTex) return;
  const ctx = canvasTex.getContext();
  ctx.clearRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  draw(ctx, width, height);
  canvasTex.refresh();
}

function roundRect(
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

/** Soft layered ground contact shadow beneath vertical-facing 2.5D vehicles */
function drawGroundShadow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  alpha = 0.34
): void {
  ctx.save();
  ctx.fillStyle = `rgba(22, 26, 36, ${(alpha * 0.52).toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(cx + 1.5, cy + 2, rx * 1.07, ry * 1.08, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgba(18, 22, 32, ${alpha.toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 0.5, rx * 0.9, ry * 0.85, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Rubber tires peeking cleanly underneath left & right lower wheel arches */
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
    roundRect(ctx, x, topY, w, tireH, Math.min(3.5, w * 0.38));
    ctx.fill();

    // Subtle tread ribs
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.35, topY + 2);
    ctx.lineTo(x + w * 0.35, topY + tireH - 2);
    ctx.moveTo(x + w * 0.68, topY + 2);
    ctx.lineTo(x + w * 0.68, topY + tireH - 2);
    ctx.stroke();

    if (whitewall) {
      ctx.fillStyle = 'rgba(248, 250, 252, 0.78)';
      ctx.fillRect(x + 0.8, topY + 2, 1.5, tireH - 4);
      ctx.fillRect(x + w - 2.3, topY + 2, 1.5, tireH - 4);
    }

    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.3;
    roundRect(ctx, x, topY, w, tireH, Math.min(3.5, w * 0.38));
    ctx.stroke();
    ctx.restore();
  };

  if (dual) {
    const subW = tireW * 0.54;
    paintOne(cx - halfSpan - subW * 0.5, subW);
    paintOne(cx - halfSpan + subW * 0.42, subW);
    paintOne(cx + halfSpan - subW * 1.42, subW);
    paintOne(cx + halfSpan - subW * 0.5, subW);
  } else {
    paintOne(cx - halfSpan - tireW / 2, tireW);
    paintOne(cx + halfSpan - tireW / 2, tireW);
  }
}

/** Glossy 2.5D oblique windshield or rear window with sky reflection & optional wipers */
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
    roundedTop?: boolean;
    chromeFrame?: boolean;
  }
): void {
  const darkTint = opts?.darkTint ?? false;
  const roundedTop = opts?.roundedTop ?? false;
  const h = botY - topY;
  const maxW = Math.max(topW, botW);
  const x0 = cx - maxW / 2;

  const trace = () => {
    ctx.beginPath();
    if (roundedTop) {
      ctx.moveTo(cx - botW / 2, botY);
      ctx.quadraticCurveTo(cx - topW * 0.54, topY + h * 0.15, cx - topW * 0.34, topY);
      ctx.quadraticCurveTo(cx, topY - 2.5, cx + topW * 0.34, topY);
      ctx.quadraticCurveTo(cx + topW * 0.54, topY + h * 0.15, cx + botW / 2, botY);
      ctx.quadraticCurveTo(cx, botY + 2, cx - botW / 2, botY);
    } else {
      ctx.moveTo(cx - topW / 2, topY + 1.5);
      ctx.quadraticCurveTo(cx, topY - 1.2, cx + topW / 2, topY + 1.5);
      ctx.lineTo(cx + botW / 2, botY - 1);
      ctx.quadraticCurveTo(cx, botY + 1.8, cx - botW / 2, botY - 1);
    }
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
  // Sunlit top-left diagonal sky specular streaks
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

  // Glass rubber gasket or chrome frame
  ctx.save();
  trace();
  ctx.strokeStyle = opts?.chromeFrame ? '#e2e8f0' : INK_SLATE;
  ctx.lineWidth = opts?.chromeFrame ? 2.1 : 1.35;
  ctx.stroke();
  if (opts?.chromeFrame) {
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 0.75;
    ctx.stroke();
  }

  // Windshield wipers resting cleanly at bottom cowl
  if (opts?.wipers) {
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(cx - botW * 0.34, botY - 1.2);
    ctx.lineTo(cx - botW * 0.06, botY - 4.2);
    ctx.moveTo(cx + botW * 0.04, botY - 1.2);
    ctx.lineTo(cx + botW * 0.33, botY - 4.2);
    ctx.stroke();
  }
  if (opts?.rearWiper) {
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx, botY - 1);
    ctx.lineTo(cx + botW * 0.24, botY - 4.2);
    ctx.stroke();
  }
  ctx.restore();
}

/** Symmetric left & right wing mirrors */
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
    // Mirror stalk
    ctx.fillStyle = '#334155';
    ctx.fillRect(side < 0 ? mx + w - 1 : mx - 2, y + h * 0.35, 3, Math.max(2, h * 0.3));
    // Mirror housing
    ctx.fillStyle = color;
    roundRect(ctx, mx, y, w, h, Math.min(2.2, w * 0.35));
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }
  ctx.restore();
}

/** Warm-white halogen or pale-blue LED front headlight pair */
function drawHeadlightPair(
  ctx: CanvasRenderingContext2D,
  cx: number,
  y: number,
  halfSpan: number,
  w: number,
  h: number,
  style: 'halogen' | 'led' | 'round' = 'halogen'
): void {
  ctx.save();
  for (const side of [-1, 1] as const) {
    if (style === 'round') {
      const lx = cx + side * halfSpan;
      const r = Math.min(w, h) * 0.52;
      // Chrome bezel ring
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(lx, y, r + 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = INK_SLATE;
      ctx.lineWidth = 1.1;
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
      const g = ctx.createLinearGradient(lx, y, lx, y + h);
      if (style === 'led') {
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.55, '#e0f2fe');
        g.addColorStop(1, '#93c5fd');
      } else {
        g.addColorStop(0, '#fffbeb');
        g.addColorStop(0.55, '#fef08a');
        g.addColorStop(1, '#f59e0b');
      }
      ctx.fillStyle = g;
      roundRect(ctx, lx, y, w, h, Math.min(w, h) * 0.36);
      ctx.fill();
      ctx.strokeStyle = INK_SLATE;
      ctx.lineWidth = 1.05;
      ctx.stroke();

      // Specular bulb glint
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(lx + (side < 0 ? w * 0.62 : w * 0.38), y + h * 0.4, Math.max(1, h * 0.22), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Crisp ruby-red rear taillights with warm amber turn corner & inner highlight */
function drawTaillightPair(
  ctx: CanvasRenderingContext2D,
  cx: number,
  y: number,
  halfSpan: number,
  w: number,
  h: number,
  style: 'standard' | 'round' | 'vertical' | 'blade' = 'standard'
): void {
  ctx.save();
  for (const side of [-1, 1] as const) {
    if (style === 'round') {
      const lx = cx + side * halfSpan;
      const r = Math.min(w, h) * 0.5;
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(lx, y, r + 1.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = INK_WARM;
      ctx.lineWidth = 1;
      ctx.stroke();

      const g = ctx.createRadialGradient(lx - 0.8, y - 0.8, 0.4, lx, y, r);
      g.addColorStop(0, '#fca5a5');
      g.addColorStop(0.45, '#ef4444');
      g.addColorStop(1, '#991b1b');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(lx, y, r, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const lx = side < 0 ? cx - halfSpan - w / 2 : cx + halfSpan - w / 2;
      const g = ctx.createLinearGradient(lx, y, lx, y + h);
      g.addColorStop(0, '#ef4444');
      g.addColorStop(0.65, '#dc2626');
      g.addColorStop(1, '#991b1b');
      ctx.fillStyle = g;
      roundRect(ctx, lx, y, w, h, Math.min(w, h) * 0.3);
      ctx.fill();

      // Inner warm red glow core
      ctx.fillStyle = 'rgba(254, 202, 202, 0.7)';
      if (style === 'vertical') {
        ctx.fillRect(lx + w * 0.25, y + h * 0.35, w * 0.5, h * 0.38);
        // Amber upper turn lens
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(lx + 0.9, y + 1, w - 1.8, Math.max(2, h * 0.24));
      } else if (style === 'blade') {
        ctx.fillRect(lx + 1.4, y + h * 0.34, w - 2.8, Math.max(1.2, h * 0.28));
      } else {
        ctx.fillRect(lx + 1.5, y + h * 0.48, w - 3, Math.max(1.4, h * 0.24));
        // Outer amber turn signal corner
        ctx.fillStyle = '#f59e0b';
        const amberW = Math.max(2, w * 0.28);
        ctx.fillRect(side < 0 ? lx + 0.8 : lx + w - amberW - 0.8, y + 0.9, amberW, Math.max(1.6, h * 0.34));
      }

      ctx.strokeStyle = INK_WARM;
      ctx.lineWidth = 1.05;
      roundRect(ctx, lx, y, w, h, Math.min(w, h) * 0.3);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** Centered white Turkish license plate rectangle with mini royal-blue TR band on left */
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
  // Crisp white plate body
  ctx.fillStyle = '#f8fafc';
  roundRect(ctx, x, y, w, h, 1.1);
  ctx.fill();

  // Mini royal-blue TR strip on left edge
  const trW = Math.max(2.3, w * 0.17);
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(x + 0.5, y + 0.5, trW, h - 1);

  // Tiny registration ink marks (city code + plate characters)
  ctx.fillStyle = '#0f172a';
  if (w >= 14 && h >= 5) {
    ctx.font = `800 ${Math.max(3.6, h * 0.68).toFixed(1)}px system-ui, sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(code, x + trW + 1.1, cy + 0.4);
    ctx.fillRect(x + trW + 6.5, cy - 0.7, Math.max(2.5, w - trW - 8.2), 1.4);
  } else {
    ctx.fillRect(x + trW + 1.2, cy - 0.6, Math.max(2, w - trW - 2.6), 1.2);
  }

  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 0.85;
  roundRect(ctx, x, y, w, h, 1.1);
  ctx.stroke();
  ctx.restore();
}

/** Chrome exhaust tips peeking cleanly beneath rear bumper */
function drawExhaustTips(
  ctx: CanvasRenderingContext2D,
  cx: number,
  y: number,
  halfSpan: number,
  mode: 'single' | 'dual' | 'quad' | 'none'
): void {
  if (mode === 'none') return;
  ctx.save();
  const drawPipe = (px: number, r = 2.1) => {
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
    drawPipe(cx + halfSpan, 2.2);
  } else if (mode === 'dual') {
    drawPipe(cx - halfSpan, 2.2);
    drawPipe(cx + halfSpan, 2.2);
  } else if (mode === 'quad') {
    drawPipe(cx - halfSpan - 2.2, 1.9);
    drawPipe(cx - halfSpan + 2.2, 1.9);
    drawPipe(cx + halfSpan - 2.2, 1.9);
    drawPipe(cx + halfSpan + 2.2, 1.9);
  }
  ctx.restore();
}

/** Raised 2.5D emergency lightbar spanning roof width */
function drawRoofLightbar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  y: number,
  barW: number,
  barH: number,
  leftColor: string,
  rightColor: string
): void {
  const bx = cx - barW / 2;
  ctx.save();
  // Soft shadow cast onto roof
  ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
  roundRect(ctx, bx + 1, y + barH - 1, barW, 3.2, 1.5);
  ctx.fill();

  // Mounting feet
  ctx.fillStyle = '#334155';
  ctx.fillRect(bx + 2.5, y + barH - 1, 3, 2.8);
  ctx.fillRect(bx + barW - 5.5, y + barH - 1, 3, 2.8);

  // Dark housing
  ctx.fillStyle = '#1e293b';
  roundRect(ctx, bx, y, barW, barH, 2.4);
  ctx.fill();

  // Left & right colored lenses + crisp white center module
  ctx.fillStyle = leftColor;
  roundRect(ctx, bx + 1, y + 0.9, barW * 0.37, barH - 1.8, 1.6);
  ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(cx - barW * 0.14, y + 0.9, barW * 0.28, barH - 1.8);
  ctx.fillStyle = rightColor;
  roundRect(ctx, bx + barW * 0.63 - 1, y + 0.9, barW * 0.37, barH - 1.8, 1.6);
  ctx.fill();

  // Top specular glint
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.fillRect(bx + 2.2, y + 1.3, barW - 4.4, 1.2);

  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.15;
  roundRect(ctx, bx, y, barW, barH, 2.4);
  ctx.stroke();
  ctx.restore();
}

/** Rooftop white AC pod for minibuses, tour coaches, and campers */
function drawRoofAcPod(
  ctx: CanvasRenderingContext2D,
  cx: number,
  y: number,
  w: number,
  h: number
): void {
  const x = cx - w / 2;
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.2)';
  roundRect(ctx, x + 1, y + 2, w, h, 3);
  ctx.fill();

  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.7, '#e2e8f0');
  g.addColorStop(1, '#cbd5e1');
  ctx.fillStyle = g;
  roundRect(ctx, x, y, w, h, 3);
  ctx.fill();
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.fillStyle = '#64748b';
  roundRect(ctx, cx - w * 0.32, y + h * 0.34, w * 0.26, Math.max(2, h * 0.28), 1);
  ctx.fill();
  roundRect(ctx, cx + w * 0.06, y + h * 0.34, w * 0.26, Math.max(2, h * 0.28), 1);
  ctx.fill();
  ctx.restore();
}

/** Crisp checkered band for taxis and Turkish police cruisers */
function drawCheckeredBand(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  sqW: number,
  colA: string,
  colB: string
): void {
  const rowH = h / 2;
  const cols = Math.ceil(w / sqW);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  for (let i = 0; i < cols; i++) {
    const sx = x + i * sqW;
    ctx.fillStyle = i % 2 === 0 ? colA : colB;
    ctx.fillRect(sx, y, sqW, rowH);
    ctx.fillStyle = i % 2 === 0 ? colB : colA;
    ctx.fillRect(sx, y + rowH, sqW, rowH);
  }
  ctx.restore();
}

/** Crisp medical red cross emblem for Turkish 112 ambulance */
function drawRedCross(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number): void {
  const arm = size * 0.34;
  ctx.save();
  ctx.fillStyle = '#dc2626';
  roundRect(ctx, cx - arm / 2, cy - size / 2, arm, size, 1);
  ctx.fill();
  roundRect(ctx, cx - size / 2, cy - arm / 2, size, arm, 1);
  ctx.fill();
  ctx.restore();
}

/** Sculpted front radiator grille with horizontal chrome/dark slats */
function drawFrontGrille(
  ctx: CanvasRenderingContext2D,
  cx: number,
  y: number,
  w: number,
  h: number,
  opts?: { chromeRim?: boolean; slats?: number; vertical?: boolean }
): void {
  const x = cx - w / 2;
  const slats = opts?.slats ?? 2;
  ctx.save();
  ctx.fillStyle = '#1e293b';
  roundRect(ctx, x, y, w, h, 2.2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(203, 213, 225, 0.55)';
  ctx.lineWidth = 0.9;
  if (opts?.vertical) {
    for (let i = 1; i <= slats; i++) {
      const sx = x + (w * i) / (slats + 1);
      ctx.beginPath();
      ctx.moveTo(sx, y + 1.2);
      ctx.lineTo(sx, y + h - 1.2);
      ctx.stroke();
    }
  } else {
    for (let i = 1; i <= slats; i++) {
      const sy = y + (h * i) / (slats + 1);
      ctx.beginPath();
      ctx.moveTo(x + 2, sy);
      ctx.lineTo(x + w - 2, sy);
      ctx.stroke();
    }
  }

  ctx.strokeStyle = opts?.chromeRim ? '#e2e8f0' : INK_SLATE;
  ctx.lineWidth = opts?.chromeRim ? 1.3 : 1;
  roundRect(ctx, x, y, w, h, 2.2);
  ctx.stroke();
  ctx.restore();
}

// ============================================================================
// 2. PARAMETERIZED ARCHETYPE PAINTERS (FRONT & BACK)
// ============================================================================

/** 1. Cozy 2.5D Oblique Sedan (`car_sedan_0..3`) */
function drawSedanDir(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  dir: FacingDir,
  body: string,
  highlight: string,
  shade: string,
  plate: PlateCode
): void {
  const cx = w / 2;
  const bw = 48;
  const bx = cx - bw / 2;

  drawGroundShadow(ctx, cx, h - 14, 27, 10, 0.34);
  drawFrontBackTires(ctx, cx, 78, 17, 9.5, 13);
  if (dir === 'back') drawExhaustTips(ctx, cx, 88.5, 13, 'single');

  // Side mirrors positioned near cabin shoulders
  drawSideMirrors(ctx, cx, dir === 'front' ? 44 : 33, bw / 2 - 1, 6, 4.2, body, INK_WARM);

  // Sculpted main body silhouette
  const bodyG = ctx.createLinearGradient(bx, 14, bx + bw, 86);
  bodyG.addColorStop(0, highlight);
  bodyG.addColorStop(0.28, body);
  bodyG.addColorStop(0.76, body);
  bodyG.addColorStop(1, shade);

  ctx.fillStyle = bodyG;
  roundRect(ctx, bx, 15, bw, 71, 12);
  ctx.fill();

  ctx.save();
  roundRect(ctx, bx, 15, bw, 71, 12);
  ctx.clip();

  // Sunlit top-left roof & hood/trunk specular highlight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
  roundRect(ctx, bx + 5, 17, bw - 14, 15, 6);
  ctx.fill();

  // Sculpted shoulder shading along right edge & lower fascia
  ctx.fillStyle = 'rgba(15, 23, 42, 0.18)';
  ctx.fillRect(cx + bw * 0.34, 15, bw * 0.2, 72);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
  ctx.fillRect(bx, 79, bw, 8);
  ctx.restore();

  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.65;
  roundRect(ctx, bx, 15, bw, 71, 12);
  ctx.stroke();

  // Roof cap contour
  const roofW = 36;
  ctx.fillStyle = highlight;
  roundRect(ctx, cx - roofW / 2, 17, roofW, 18, 7);
  ctx.fill();
  ctx.fillStyle = body;
  roundRect(ctx, cx - roofW / 2 + 1.5, 18.5, roofW - 3, 15, 6);
  ctx.fill();
  ctx.strokeStyle = 'rgba(43, 36, 29, 0.35)';
  ctx.lineWidth = 1;
  roundRect(ctx, cx - roofW / 2, 17, roofW, 18, 7);
  ctx.stroke();

  if (dir === 'front') {
    // Tilted front windshield + wipers
    drawObliqueGlass(ctx, cx, 32, 51, 34, 41, { wipers: true });

    // Sculpted hood character creases
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(cx - 13, 52.5);
    ctx.lineTo(cx - 16, 67);
    ctx.moveTo(cx + 13, 52.5);
    ctx.lineTo(cx + 16, 67);
    ctx.stroke();

    // Front fascia divider crease
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(bx + 3, 68);
    ctx.quadraticCurveTo(cx, 70, bx + bw - 3, 68);
    ctx.stroke();

    // Front grille, bright headlights & lower bumper + plate
    drawFrontGrille(ctx, cx, 69.5, 20, 7.2, { chromeRim: true, slats: 2 });
    drawHeadlightPair(ctx, cx, 69.5, 17.5, 9.2, 6, 'halogen');

    // Lower bumper lip
    ctx.fillStyle = '#334155';
    roundRect(ctx, bx + 4, 79.5, bw - 8, 5, 2.2);
    ctx.fill();
    drawTurkishPlate(ctx, cx, 81.2, 15, 5, plate);
  } else {
    // Tilted rear window with defroster lines
    drawObliqueGlass(ctx, cx, 32, 49, 34, 40, { defroster: true });

    // Rear trunk deck crease
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.32)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(bx + 6, 62);
    ctx.quadraticCurveTo(cx, 63.5, bx + bw - 6, 62);
    ctx.stroke();
    // Subtle trunk lip highlight
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.beginPath();
    ctx.moveTo(bx + 8, 60.8);
    ctx.lineTo(bx + bw - 8, 60.8);
    ctx.stroke();

    // Glowing ruby taillights & centered Turkish TR license plate
    drawTaillightPair(ctx, cx, 64, 17.2, 10.5, 6.4, 'standard');
    drawTurkishPlate(ctx, cx, 72.5, 16.5, 5.6, plate);

    // Lower rear bumper skirt
    ctx.fillStyle = '#334155';
    roundRect(ctx, bx + 3, 80, bw - 6, 5.2, 2.2);
    ctx.fill();
  }
}

/** 2. Rugged 2.5D Oblique SUV (`car_suv_0..2`) */
function drawSuvDir(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  dir: FacingDir,
  body: string,
  accent: string,
  shade: string,
  plate: PlateCode
): void {
  const cx = w / 2;
  const bw = 52;
  const bx = cx - bw / 2;

  drawGroundShadow(ctx, cx, h - 13, 29, 10.5, 0.36);
  drawFrontBackTires(ctx, cx, 78, 18.5, 11, 14.5);
  if (dir === 'back') drawExhaustTips(ctx, cx, 89.5, 14, 'dual');

  drawSideMirrors(ctx, cx, dir === 'front' ? 43 : 32, bw / 2 - 1, 6.2, 5.2, '#334155', INK_WARM);

  const bodyG = ctx.createLinearGradient(bx, 11, bx + bw, 87);
  bodyG.addColorStop(0, accent);
  bodyG.addColorStop(0.24, body);
  bodyG.addColorStop(0.78, body);
  bodyG.addColorStop(1, shade);

  ctx.fillStyle = bodyG;
  roundRect(ctx, bx, 12, bw, 75, 9);
  ctx.fill();

  ctx.save();
  roundRect(ctx, bx, 12, bw, 75, 9);
  ctx.clip();
  // Sunlit roof top & dark rugged lower bumper cladding
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.fillRect(bx + 5, 13, bw - 14, 20);
  ctx.fillStyle = '#27303f';
  ctx.fillRect(bx, 76, bw, 12);
  ctx.restore();

  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.7;
  roundRect(ctx, bx, 12, bw, 75, 9);
  ctx.stroke();

  // Silver longitudinal roof luggage rails!
  ctx.fillStyle = '#cbd5e1';
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 0.95;
  for (const side of [-1, 1] as const) {
    const rx = side < 0 ? cx - 18 : cx + 15.2;
    roundRect(ctx, rx, 14, 2.8, 22, 1.2);
    ctx.fill();
    ctx.stroke();
  }

  if (dir === 'front') {
    drawObliqueGlass(ctx, cx, 32, 50, 38, 44, { wipers: true });

    // Muscular SUV hood ridges
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx - 15, 51.5);
    ctx.lineTo(cx - 17, 65);
    ctx.moveTo(cx + 15, 51.5);
    ctx.lineTo(cx + 17, 65);
    ctx.stroke();

    // Bold SUV grille + headlights + silver skid plate
    drawFrontGrille(ctx, cx, 66.5, 22, 9, { chromeRim: true, slats: 3 });
    drawHeadlightPair(ctx, cx, 67, 19, 9.5, 6.8, 'halogen');

    // Silver protective skid plate
    ctx.fillStyle = '#cbd5e1';
    roundRect(ctx, cx - 15, 81.5, 30, 4.5, 1.8);
    ctx.fill();
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 0.9;
    ctx.stroke();
    drawTurkishPlate(ctx, cx, 79.5, 15.5, 5.2, plate);
  } else {
    // Tall boxy SUV rear window with rear wiper
    drawObliqueGlass(ctx, cx, 34, 51, 38, 42, { rearWiper: true, defroster: true });

    // Vertical stacked SUV taillights
    drawTaillightPair(ctx, cx, 55, 20, 6.8, 15, 'vertical');

    // Tailgate center trim & license plate recess
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    roundRect(ctx, cx - 12, 60, 24, 11, 2.5);
    ctx.fill();
    drawTurkishPlate(ctx, cx, 66, 16.5, 5.6, plate);

    // Silver rear skid plate
    ctx.fillStyle = '#cbd5e1';
    roundRect(ctx, cx - 15, 81.5, 30, 4.5, 1.8);
    ctx.fill();
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 0.9;
    ctx.stroke();
  }
}

/** 3. Turkish Yellow Taxi (`veh_taxi`, `car_taxi`) */
function drawTaxiDir(ctx: CanvasRenderingContext2D, w: number, h: number, dir: FacingDir): void {
  const cx = w / 2;
  const bw = 48;
  const bx = cx - bw / 2;

  drawGroundShadow(ctx, cx, h - 14, 27, 10, 0.34);
  drawFrontBackTires(ctx, cx, 78, 17, 9.5, 13);
  if (dir === 'back') drawExhaustTips(ctx, cx, 88.5, 13, 'single');

  drawSideMirrors(ctx, cx, dir === 'front' ? 45 : 34, bw / 2 - 1, 5.8, 4, '#eab308', INK_WARM);

  const bodyG = ctx.createLinearGradient(bx, 15, bx + bw, 86);
  bodyG.addColorStop(0, '#fef08a');
  bodyG.addColorStop(0.28, '#facc15');
  bodyG.addColorStop(0.75, '#eab308');
  bodyG.addColorStop(1, '#b45309');

  ctx.fillStyle = bodyG;
  roundRect(ctx, bx, 16, bw, 70, 12);
  ctx.fill();

  ctx.save();
  roundRect(ctx, bx, 16, bw, 70, 12);
  ctx.clip();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
  roundRect(ctx, bx + 5, 18, bw - 14, 15, 6);
  ctx.fill();
  // Black & white checkered bumper trim!
  drawCheckeredBand(ctx, bx + 2, dir === 'front' ? 76.5 : 75.5, bw - 4, 4.4, 4.2, '#111827', '#ffffff');
  ctx.fillStyle = 'rgba(120, 53, 15, 0.25)';
  ctx.fillRect(bx, 81, bw, 6);
  ctx.restore();

  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.65;
  roundRect(ctx, bx, 16, bw, 70, 12);
  ctx.stroke();

  if (dir === 'front') {
    drawObliqueGlass(ctx, cx, 33, 52, 34, 41, { wipers: true });
    drawFrontGrille(ctx, cx, 68.5, 19, 6.8, { chromeRim: true, slats: 2 });
    drawHeadlightPair(ctx, cx, 68.5, 17.5, 9, 5.8, 'halogen');
    drawTurkishPlate(ctx, cx, 81.5, 15, 5, '34');
  } else {
    drawObliqueGlass(ctx, cx, 33, 49, 34, 40, { defroster: true });
    drawTaillightPair(ctx, cx, 62, 17.2, 10.5, 6.2, 'standard');
    drawTurkishPlate(ctx, cx, 69.5, 16.5, 5.6, '34');
  }

  // Iconic raised illuminated TAKSİ roof sign box!
  const sw = 24;
  const sh = 7.5;
  const sx = cx - sw / 2;
  const sy = 20;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.26)';
  roundRect(ctx, sx + 1, sy + sh - 1, sw, 2.8, 1.2);
  ctx.fill();
  ctx.fillStyle = '#1e293b';
  roundRect(ctx, sx, sy, sw, sh, 2.2);
  ctx.fill();
  ctx.fillStyle = '#fffbeb';
  roundRect(ctx, sx + 1.3, sy + 1.1, sw - 2.6, sh - 2.2, 1.3);
  ctx.fill();
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(sx + 1.3, sy + 1.1, 2.6, sh - 2.2);
  ctx.fillRect(sx + sw - 3.9, sy + 1.1, 2.6, sh - 2.2);
  ctx.fillStyle = '#0f172a';
  ctx.font = '900 4.6px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TAKSİ', cx, sy + sh * 0.54);
}

/** 4. Turkish Traffic Police Cruiser (`veh_police`) */
function drawPoliceDir(ctx: CanvasRenderingContext2D, w: number, h: number, dir: FacingDir): void {
  const cx = w / 2;
  const bw = 50;
  const bx = cx - bw / 2;

  drawGroundShadow(ctx, cx, h - 14, 28, 10, 0.35);
  drawFrontBackTires(ctx, cx, 78, 17.5, 9.8, 13.5);
  if (dir === 'back') drawExhaustTips(ctx, cx, 88.5, 13.5, 'dual');

  drawSideMirrors(ctx, cx, dir === 'front' ? 45 : 34, bw / 2 - 1, 6, 4.2, '#1d4ed8', INK_SLATE);

  // Crisp white cabin base
  ctx.fillStyle = '#f8fafc';
  roundRect(ctx, bx, 16, bw, 70, 11);
  ctx.fill();

  ctx.save();
  roundRect(ctx, bx, 16, bw, 70, 11);
  ctx.clip();
  // Iconic Turkish royal-blue hood / trunk & lower bumper livery
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(bx, dir === 'front' ? 52 : 50, bw, 37);
  // Blue & white battenberg checkered band
  drawCheckeredBand(ctx, bx + 1, dir === 'front' ? 63 : 56, bw - 2, 4.6, 4.4, '#1d4ed8', '#ffffff');
  // Sunlit roof top highlight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.fillRect(bx + 6, 17, bw - 16, 14);
  ctx.restore();

  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.65;
  roundRect(ctx, bx, 16, bw, 70, 11);
  ctx.stroke();

  if (dir === 'front') {
    drawObliqueGlass(ctx, cx, 33, 52, 35, 42, { wipers: true });
    // Subtle white police emblem star/chevron on blue hood
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(cx, 54.5);
    ctx.lineTo(cx + 4.5, 59.5);
    ctx.lineTo(cx, 61.5);
    ctx.lineTo(cx - 4.5, 59.5);
    ctx.closePath();
    ctx.fill();

    drawFrontGrille(ctx, cx, 69, 19, 7, { chromeRim: true, slats: 2 });
    drawHeadlightPair(ctx, cx, 69.2, 18, 9.2, 5.6, 'led');

    // Heavy matte-dark police push bumper (bull bar)
    ctx.fillStyle = '#1e293b';
    roundRect(ctx, cx - 12, 74, 24, 12.5, 2.5);
    ctx.fill();
    ctx.fillStyle = '#334155';
    ctx.fillRect(cx - 9, 76.5, 18, 2);
    ctx.fillRect(cx - 9, 81.5, 18, 2);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.1;
    roundRect(ctx, cx - 12, 74, 24, 12.5, 2.5);
    ctx.stroke();

    drawTurkishPlate(ctx, cx, 80, 14, 4.8, '34');
  } else {
    drawObliqueGlass(ctx, cx, 33, 49, 35, 41, { defroster: true });
    drawTaillightPair(ctx, cx, 63.5, 17.8, 10.5, 6.2, 'standard');
    drawTurkishPlate(ctx, cx, 72.5, 16.5, 5.6, '34');

    ctx.fillStyle = '#1e293b';
    roundRect(ctx, bx + 4, 80.5, bw - 8, 5, 2);
    ctx.fill();
  }

  // Raised Blue / White / Red Turkish police roof lightbar!
  drawRoofLightbar(ctx, cx, 21, 28, 6.5, '#2563eb', '#ef4444');
}

/** 5. Turkish Minibus / Dolmuş Shuttle (`car_minibus_0..1`) */
function drawMinibusDir(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  dir: FacingDir,
  body: string,
  stripe: string
): void {
  const cx = w / 2;
  const bw = 54;
  const bx = cx - bw / 2;

  drawGroundShadow(ctx, cx, h - 12, 30, 10.5, 0.36);
  drawFrontBackTires(ctx, cx, 79, 19, 10.5, 14);
  if (dir === 'back') drawExhaustTips(ctx, cx, 90, 14, 'single');

  drawSideMirrors(ctx, cx, dir === 'front' ? 44 : 36, bw / 2 - 0.5, 5.2, 8.5, '#1e293b', INK_SLATE);

  const bodyG = ctx.createLinearGradient(bx, 11, bx + bw, 88);
  bodyG.addColorStop(0, '#ffffff');
  bodyG.addColorStop(0.32, body);
  bodyG.addColorStop(0.8, '#d5dde8');
  bodyG.addColorStop(1, '#94a3b8');

  ctx.fillStyle = bodyG;
  roundRect(ctx, bx, 11, bw, 77, 8);
  ctx.fill();

  ctx.save();
  roundRect(ctx, bx, 11, bw, 77, 8);
  ctx.clip();
  // Bold Turkish minibus livery stripe + warm gold trim
  ctx.fillStyle = stripe;
  ctx.fillRect(bx, dir === 'front' ? 62 : 59, bw, 6.5);
  ctx.fillStyle = '#f5b841';
  ctx.fillRect(bx, dir === 'front' ? 68.5 : 65.5, bw, 2.4);
  // Dark lower bumper
  ctx.fillStyle = '#334155';
  ctx.fillRect(bx, 79, bw, 10);
  ctx.restore();

  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.65;
  roundRect(ctx, bx, 11, bw, 77, 8);
  ctx.stroke();

  // Rooftop AC pod
  drawRoofAcPod(ctx, cx, 14.5, 28, 11);

  if (dir === 'front') {
    // Tall wide commercial windshield + wipers
    drawObliqueGlass(ctx, cx, 29, 53, 44, 48, { wipers: true });
    drawFrontGrille(ctx, cx, 71, 22, 7.2, { chromeRim: false, slats: 2 });
    drawHeadlightPair(ctx, cx, 71, 20, 8.5, 6.2, 'halogen');
    drawTurkishPlate(ctx, cx, 82.8, 16, 5.2, '34');
  } else {
    // Twin rear passenger door windows
    drawObliqueGlass(ctx, cx - 11.5, 31, 49, 19, 20, { defroster: true });
    drawObliqueGlass(ctx, cx + 11.5, 31, 49, 19, 20, { defroster: true });
    // Center rear door split seam & handle
    ctx.strokeStyle = 'rgba(30, 41, 59, 0.5)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(cx, 28);
    ctx.lineTo(cx, 79);
    ctx.stroke();
    ctx.fillStyle = '#1e293b';
    roundRect(ctx, cx + 2.5, 53, 3.8, 4.2, 1);
    ctx.fill();

    drawTaillightPair(ctx, cx, 55, 22.5, 5.5, 16.5, 'vertical');
    drawTurkishPlate(ctx, cx, 73, 16.5, 5.6, '34');
  }
}

/** 6. Turkish 112 Emergency Ambulance Van (`veh_ambulance`) */
function drawAmbulanceDir(ctx: CanvasRenderingContext2D, w: number, h: number, dir: FacingDir): void {
  const cx = w / 2;
  const bw = 54;
  const bx = cx - bw / 2;

  drawGroundShadow(ctx, cx, h - 12, 30, 10.5, 0.36);
  drawFrontBackTires(ctx, cx, 79, 19, 10.5, 14);
  if (dir === 'back') drawExhaustTips(ctx, cx, 90, 14, 'single');

  drawSideMirrors(ctx, cx, dir === 'front' ? 44 : 36, bw / 2 - 0.5, 5.2, 8.5, '#1e293b', INK_SLATE);

  const bodyG = ctx.createLinearGradient(bx, 11, bx + bw, 88);
  bodyG.addColorStop(0, '#ffffff');
  bodyG.addColorStop(0.35, '#f8fafc');
  bodyG.addColorStop(0.82, '#e2e8f0');
  bodyG.addColorStop(1, '#cbd5e1');

  ctx.fillStyle = bodyG;
  roundRect(ctx, bx, 11, bw, 77, 8);
  ctx.fill();

  ctx.save();
  roundRect(ctx, bx, 11, bw, 77, 8);
  ctx.clip();
  // Bold red emergency stripe across front/rear
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(bx, dir === 'front' ? 63 : 66, bw, 6);
  ctx.fillStyle = '#991b1b';
  ctx.fillRect(bx, dir === 'front' ? 69 : 72, bw, 1.8);
  // Dark lower bumper
  ctx.fillStyle = '#334155';
  ctx.fillRect(bx, 79, bw, 10);
  ctx.restore();

  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.65;
  roundRect(ctx, bx, 11, bw, 77, 8);
  ctx.stroke();

  // Crisp roof medical cross
  drawRedCross(ctx, cx, dir === 'front' ? 16.5 : 20, 9.5);

  if (dir === 'front') {
    // Raised Red / White / Blue emergency lightbar
    drawRoofLightbar(ctx, cx, 22, 32, 6.5, '#ef4444', '#2563eb');
    drawObliqueGlass(ctx, cx, 31, 53, 44, 48, { wipers: true });
    // Mini red cross on nose header
    drawRedCross(ctx, cx, 58, 7.5);
    drawFrontGrille(ctx, cx, 71.5, 22, 7, { chromeRim: false, slats: 2 });
    drawHeadlightPair(ctx, cx, 71.2, 20, 8.5, 6.2, 'led');
    drawTurkishPlate(ctx, cx, 82.8, 16, 5.2, '34');
  } else {
    // Rear red warning beacons flanking roof
    ctx.fillStyle = '#ef4444';
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1;
    roundRect(ctx, cx - 20, 12.5, 8.5, 4.5, 1.5);
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, cx + 11.5, 12.5, 8.5, 4.5, 1.5);
    ctx.fill();
    ctx.stroke();

    // Twin frosted rear medical windows
    drawObliqueGlass(ctx, cx - 11, 29, 44, 17, 17.5);
    drawObliqueGlass(ctx, cx + 11, 29, 44, 17, 17.5);

    // Rear door split seam
    ctx.strokeStyle = 'rgba(30, 41, 59, 0.45)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(cx, 27);
    ctx.lineTo(cx, 79);
    ctx.stroke();

    // Prominent crimson medical cross across rear doors!
    drawRedCross(ctx, cx, 55.5, 16.5);

    drawTaillightPair(ctx, cx, 55, 22.5, 5.5, 16, 'vertical');
    drawTurkishPlate(ctx, cx, 75, 16, 5.2, '34');
  }
}

/** 7. Commercial White Delivery Panel Van (`car_van`) */
function drawPanelVanDir(ctx: CanvasRenderingContext2D, w: number, h: number, dir: FacingDir): void {
  const cx = w / 2;
  const bw = 53;
  const bx = cx - bw / 2;

  drawGroundShadow(ctx, cx, h - 12, 29, 10, 0.35);
  drawFrontBackTires(ctx, cx, 79, 18.5, 10, 14);
  if (dir === 'back') drawExhaustTips(ctx, cx, 90, 14, 'single');

  drawSideMirrors(ctx, cx, dir === 'front' ? 44 : 36, bw / 2 - 0.5, 5, 8, '#334155', INK_SLATE);

  const bodyG = ctx.createLinearGradient(bx, 12, bx + bw, 88);
  bodyG.addColorStop(0, '#ffffff');
  bodyG.addColorStop(0.32, '#f8fafc');
  bodyG.addColorStop(0.8, '#e2e8f0');
  bodyG.addColorStop(1, '#cbd5e1');

  ctx.fillStyle = bodyG;
  roundRect(ctx, bx, 12, bw, 76, 8.5);
  ctx.fill();

  ctx.save();
  roundRect(ctx, bx, 12, bw, 76, 8.5);
  ctx.clip();
  // Protective gray side rub strip & dark lower bumper
  ctx.fillStyle = '#475569';
  ctx.fillRect(bx, 73, bw, 3.8);
  ctx.fillStyle = '#334155';
  ctx.fillRect(bx, 79, bw, 10);
  ctx.restore();

  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.6;
  roundRect(ctx, bx, 12, bw, 76, 8.5);
  ctx.stroke();

  if (dir === 'front') {
    // Subtle roof ribs
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.28)';
    ctx.lineWidth = 1.1;
    for (const rx of [cx - 12, cx, cx + 12]) {
      ctx.beginPath();
      ctx.moveTo(rx, 14);
      ctx.lineTo(rx, 27);
      ctx.stroke();
    }
    drawObliqueGlass(ctx, cx, 29, 52, 42, 46, { wipers: true });
    drawFrontGrille(ctx, cx, 69, 22, 8.2, { chromeRim: false, slats: 2 });
    drawHeadlightPair(ctx, cx, 69.5, 19.5, 8.8, 6, 'halogen');
    drawTurkishPlate(ctx, cx, 82.8, 16, 5.2, '06');
  } else {
    // True panel van — solid stamped twin rear cargo doors (no glass!)
    ctx.strokeStyle = 'rgba(71, 85, 105, 0.42)';
    ctx.lineWidth = 1.25;
    roundRect(ctx, bx + 5, 29, bw / 2 - 6.5, 42, 2.5);
    ctx.stroke();
    roundRect(ctx, cx + 1.5, 29, bw / 2 - 6.5, 42, 2.5);
    ctx.stroke();

    // Upper recessed stamped panel rectangles
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.28)';
    roundRect(ctx, bx + 8.5, 33, bw / 2 - 13, 18, 2);
    ctx.stroke();
    roundRect(ctx, cx + 4.5, 33, bw / 2 - 13, 18, 2);
    ctx.stroke();

    // Door latch & hinges
    ctx.fillStyle = '#1e293b';
    roundRect(ctx, cx + 3, 55, 3.6, 5.5, 1);
    ctx.fill();
    ctx.fillRect(bx + 3, 35, 2.5, 4);
    ctx.fillRect(bx + 3, 61, 2.5, 4);
    ctx.fillRect(bx + bw - 5.5, 35, 2.5, 4);
    ctx.fillRect(bx + bw - 5.5, 61, 2.5, 4);

    drawTaillightPair(ctx, cx, 55, 22, 5.4, 15.5, 'vertical');
    drawTurkishPlate(ctx, cx, 66, 16, 5.4, '06');
  }
}

/** 8. Express Courier Box Van (`veh_courier`) */
function drawCourierDir(ctx: CanvasRenderingContext2D, w: number, h: number, dir: FacingDir): void {
  const cx = w / 2;

  drawGroundShadow(ctx, cx, h - 12, 30, 10.5, 0.36);
  drawFrontBackTires(ctx, cx, 79, 19, 10.5, 14);
  if (dir === 'back') drawExhaustTips(ctx, cx, 90, 15, 'single');

  if (dir === 'front') {
    // Tall white cargo box rising clearly behind the nimble crimson cab!
    const boxW = 56;
    const boxX = cx - boxW / 2;
    const boxG = ctx.createLinearGradient(boxX, 10, boxX + boxW, 56);
    boxG.addColorStop(0, '#ffffff');
    boxG.addColorStop(0.65, '#f1f5f9');
    boxG.addColorStop(1, '#cbd5e1');
    ctx.fillStyle = boxG;
    roundRect(ctx, boxX, 10, boxW, 50, 4.5);
    ctx.fill();
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Express red header emblem on upper box face
    ctx.fillStyle = '#dc2626';
    roundRect(ctx, cx - 16, 14, 32, 6.5, 2);
    ctx.fill();
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(cx - 14, 20.5, 28, 2);

    // Nimble crimson cab protruding forward in front of the box
    const cabW = 48;
    const cabX = cx - cabW / 2;
    drawSideMirrors(ctx, cx, 44, cabW / 2 - 0.5, 5.2, 8.2, '#1e293b', INK_SLATE);

    const cabG = ctx.createLinearGradient(cabX, 26, cabX + cabW, 88);
    cabG.addColorStop(0, '#f87171');
    cabG.addColorStop(0.32, '#dc2626');
    cabG.addColorStop(0.85, '#b91c1c');
    cabG.addColorStop(1, '#7f1d1d');
    ctx.fillStyle = cabG;
    roundRect(ctx, cabX, 26, cabW, 61, 7.5);
    ctx.fill();

    ctx.save();
    roundRect(ctx, cabX, 26, cabW, 61, 7.5);
    ctx.clip();
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(cabX, 62.5, cabW, 2.8);
    ctx.fillStyle = '#334155';
    ctx.fillRect(cabX, 78.5, cabW, 9);
    ctx.restore();

    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.65;
    roundRect(ctx, cabX, 26, cabW, 61, 7.5);
    ctx.stroke();

    drawObliqueGlass(ctx, cx, 32, 54, 38, 42, { wipers: true });
    drawFrontGrille(ctx, cx, 67.5, 21, 8, { chromeRim: false, slats: 2 });
    drawHeadlightPair(ctx, cx, 68.5, 18.2, 8.2, 5.8, 'halogen');
    drawTurkishPlate(ctx, cx, 82.5, 15.5, 5, '34');
  } else {
    // Rear view: full-height white cargo box with corrugated roll-up door + crimson/amber stripe
    const boxW = 56;
    const boxX = cx - boxW / 2;
    const boxG = ctx.createLinearGradient(boxX, 11, boxX + boxW, 82);
    boxG.addColorStop(0, '#ffffff');
    boxG.addColorStop(0.65, '#f8fafc');
    boxG.addColorStop(1, '#cbd5e1');
    ctx.fillStyle = boxG;
    roundRect(ctx, boxX, 11, boxW, 71, 4.5);
    ctx.fill();

    ctx.save();
    roundRect(ctx, boxX, 11, boxW, 71, 4.5);
    ctx.clip();
    // Express crimson & amber side/header frame stripes
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(boxX, 11, boxW, 8.5);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(boxX, 19.5, boxW, 2.6);
    ctx.restore();

    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.65;
    roundRect(ctx, boxX, 11, boxW, 71, 4.5);
    ctx.stroke();

    // Recessed corrugated roll-up cargo door
    const doorW = 42;
    const doorX = cx - doorW / 2;
    ctx.fillStyle = '#e2e8f0';
    roundRect(ctx, doorX, 25, doorW, 51, 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(71, 85, 105, 0.45)';
    ctx.lineWidth = 1;
    for (let sy = 30; sy < 74; sy += 5) {
      ctx.beginPath();
      ctx.moveTo(doorX + 1, sy);
      ctx.lineTo(doorX + doorW - 1, sy);
      ctx.stroke();
    }
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1.2;
    roundRect(ctx, doorX, 25, doorW, 51, 2);
    ctx.stroke();

    // Roll-up handle & lock latch
    ctx.fillStyle = '#334155';
    roundRect(ctx, cx - 5, 71, 10, 2.8, 1);
    ctx.fill();

    // Steel rear step bumper + lights + TR plate
    ctx.fillStyle = '#334155';
    roundRect(ctx, boxX - 1, 79, boxW + 2, 8.5, 2.5);
    ctx.fill();
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1.3;
    ctx.stroke();
    drawTaillightPair(ctx, cx, 80.5, 21.5, 8.5, 5.2, 'standard');
    drawTurkishPlate(ctx, cx, 83.2, 15.5, 5, '34');
  }
}

/** 9. Prestige Obsidian & Warm Gold VIP Sports Car (`car_vip`) */
function drawVipDir(ctx: CanvasRenderingContext2D, w: number, h: number, dir: FacingDir): void {
  const cx = w / 2;
  const bw = 54;
  const bx = cx - bw / 2;

  drawGroundShadow(ctx, cx, h - 14, 30, 9.5, 0.38);
  drawFrontBackTires(ctx, cx, 78, 19.5, 10.5, 12.5);
  if (dir === 'back') drawExhaustTips(ctx, cx, 87.5, 13.5, 'quad');

  drawSideMirrors(ctx, cx, dir === 'front' ? 46 : 36, bw / 2 - 1.5, 5.8, 3.6, '#1e293b', '#f5b841');

  const bodyG = ctx.createLinearGradient(bx, 18, bx + bw, 86);
  bodyG.addColorStop(0, '#475569');
  bodyG.addColorStop(0.3, '#1e293b');
  bodyG.addColorStop(0.75, '#0f172a');
  bodyG.addColorStop(1, '#060a12');

  ctx.fillStyle = bodyG;
  roundRect(ctx, bx, 18, bw, 67, 11);
  ctx.fill();

  ctx.save();
  roundRect(ctx, bx, 18, bw, 67, 11);
  ctx.clip();
  // Warm gold VIP center racing stripe along roof/hood
  ctx.fillStyle = '#f5b841';
  ctx.fillRect(cx - 2.4, 18, 4.8, 67);
  // Subtle metallic specular shoulder
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.fillRect(bx + 3, 20, 12, 62);
  ctx.restore();

  ctx.strokeStyle = '#f5b841';
  ctx.lineWidth = 1.6;
  roundRect(ctx, bx, 18, bw, 67, 11);
  ctx.stroke();

  if (dir === 'front') {
    drawObliqueGlass(ctx, cx, 34, 52, 34, 42, { darkTint: true, wipers: true });
    // Wide low intake + gold splitter lip
    drawFrontGrille(ctx, cx, 71, 24, 6.2, { chromeRim: false, slats: 1 });
    drawHeadlightPair(ctx, cx, 69, 19.5, 10.5, 4.4, 'led');
    ctx.fillStyle = '#f5b841';
    roundRect(ctx, bx + 4, 81.5, bw - 8, 3.2, 1.4);
    ctx.fill();
    drawTurkishPlate(ctx, cx, 79, 14.5, 4.6, '34');
  } else {
    drawObliqueGlass(ctx, cx, 34, 49, 34, 40, { darkTint: true, defroster: true });

    // Aggressive rear diffuser with vertical fins
    ctx.fillStyle = '#060a12';
    roundRect(ctx, bx + 5, 77, bw - 10, 8.5, 2);
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    for (const fx of [cx - 8, cx - 3, cx + 3, cx + 8]) {
      ctx.beginPath();
      ctx.moveTo(fx, 78);
      ctx.lineTo(fx, 85);
      ctx.stroke();
    }

    drawTaillightPair(ctx, cx, 65.5, 18.5, 12, 4.6, 'blade');
    drawTurkishPlate(ctx, cx, 73, 15, 5, '34');

    // Prominent warm gold aerodynamic rear spoiler wing on dark struts!
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(cx - 15, 56, 3.2, 7);
    ctx.fillRect(cx + 11.8, 56, 3.2, 7);
    ctx.fillStyle = '#f5b841';
    roundRect(ctx, bx - 1.5, 52, bw + 3, 5.2, 2);
    ctx.fill();
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1.25;
    ctx.stroke();
  }
}

/** 10. Exotic Low Crimson Supercar (`veh_supercar`) */
function drawSupercarDir(ctx: CanvasRenderingContext2D, w: number, h: number, dir: FacingDir): void {
  const cx = w / 2;
  const bw = 54;
  const bx = cx - bw / 2;

  drawGroundShadow(ctx, cx, h - 14, 30, 9.5, 0.38);
  drawFrontBackTires(ctx, cx, 78, 20, 11, 12.5);
  if (dir === 'back') drawExhaustTips(ctx, cx, 87.5, 13, 'quad');

  drawSideMirrors(ctx, cx, dir === 'front' ? 46 : 36, bw / 2 - 1.5, 5.6, 3.4, '#dc2626', INK_SLATE);

  const bodyG = ctx.createLinearGradient(bx, 18, bx + bw, 86);
  bodyG.addColorStop(0, '#f87171');
  bodyG.addColorStop(0.32, '#dc2626');
  bodyG.addColorStop(0.78, '#991b1b');
  bodyG.addColorStop(1, '#450a0a');

  ctx.fillStyle = bodyG;
  roundRect(ctx, bx, 18, bw, 67, 11);
  ctx.fill();

  ctx.save();
  roundRect(ctx, bx, 18, bw, 67, 11);
  ctx.clip();
  // Sculpted fender specular ridges
  ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.fillRect(bx + 4, 20, 9, 60);
  ctx.fillStyle = 'rgba(69, 10, 10, 0.3)';
  ctx.fillRect(bx + bw - 10, 20, 10, 62);
  ctx.restore();

  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.65;
  roundRect(ctx, bx, 18, bw, 67, 11);
  ctx.stroke();

  if (dir === 'front') {
    // Sleek dark jet-fighter canopy windshield
    drawObliqueGlass(ctx, cx, 32, 51, 32, 41, { darkTint: true, wipers: true });
    // Carbon hood aero extractor duct
    ctx.fillStyle = '#0f172a';
    roundRect(ctx, cx - 7, 56, 14, 5.5, 2);
    ctx.fill();
    // Sharp swept LED blades + wide carbon front splitter
    drawHeadlightPair(ctx, cx, 68, 19.5, 10.5, 4.2, 'led');
    ctx.fillStyle = '#0f172a';
    roundRect(ctx, bx + 3, 76, bw - 6, 8.5, 2.5);
    ctx.fill();
    ctx.fillStyle = '#334155';
    ctx.fillRect(bx + 8, 79, bw - 16, 2);
    drawTurkishPlate(ctx, cx, 80.5, 14, 4.6, '34');
  } else {
    // Mid-engine louvered glass cover
    drawObliqueGlass(ctx, cx, 31, 48, 30, 38, { darkTint: true });
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.6;
    for (let ly = 36; ly <= 44; ly += 4) {
      ctx.beginPath();
      ctx.moveTo(cx - 12, ly);
      ctx.lineTo(cx + 12, ly);
      ctx.stroke();
    }

    // Wide aggressive carbon rear diffuser with vertical fins!
    ctx.fillStyle = '#0f172a';
    roundRect(ctx, bx + 3, 75, bw - 6, 10.5, 2.5);
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.1;
    for (const fx of [cx - 14, cx - 8, cx - 2.5, cx + 2.5, cx + 8, cx + 14]) {
      ctx.beginPath();
      ctx.moveTo(fx, 76.5);
      ctx.lineTo(fx, 85);
      ctx.stroke();
    }

    drawTaillightPair(ctx, cx, 65, 18.5, 12.5, 4.8, 'blade');
    drawTurkishPlate(ctx, cx, 71.5, 15, 4.8, '34');

    // Prominent carbon fiber GT rear wing with crimson endplates!
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(cx - 14, 55, 3, 7);
    ctx.fillRect(cx + 11, 55, 3, 7);
    ctx.fillStyle = '#0f172a';
    roundRect(ctx, bx - 2.5, 50.5, bw + 5, 5.6, 1.8);
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1;
    ctx.stroke();
    // Crimson endplates
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(bx - 3, 49.5, 3.2, 7.6);
    ctx.fillRect(bx + bw - 0.2, 49.5, 3.2, 7.6);
  }
}

/** 11. Satin Coral-Plum Influencer Coupe with Roof 360 Camera Rig (`veh_influencer`) */
function drawInfluencerDir(ctx: CanvasRenderingContext2D, w: number, h: number, dir: FacingDir): void {
  const cx = w / 2;
  const bw = 50;
  const bx = cx - bw / 2;

  drawGroundShadow(ctx, cx, h - 14, 28, 9.8, 0.35);
  drawFrontBackTires(ctx, cx, 78, 18, 9.8, 13);
  if (dir === 'back') drawExhaustTips(ctx, cx, 88, 13.5, 'dual');

  drawSideMirrors(ctx, cx, dir === 'front' ? 45 : 35, bw / 2 - 1, 5.6, 3.8, '#f472b6', INK_WARM);

  // Satin coral-pink to warm plum metallic gradient
  const bodyG = ctx.createLinearGradient(bx, 17, bx + bw, 86);
  bodyG.addColorStop(0, '#f9a8d4');
  bodyG.addColorStop(0.32, '#ec4899');
  bodyG.addColorStop(0.75, '#a855f7');
  bodyG.addColorStop(1, '#6b21a8');

  ctx.fillStyle = bodyG;
  roundRect(ctx, bx, 17, bw, 69, 12);
  ctx.fill();

  ctx.save();
  roundRect(ctx, bx, 17, bw, 69, 12);
  ctx.clip();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
  roundRect(ctx, bx + 5, 19, bw - 14, 15, 6);
  ctx.fill();
  ctx.fillStyle = 'rgba(59, 7, 100, 0.28)';
  ctx.fillRect(bx, 79, bw, 8);
  ctx.restore();

  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.6;
  roundRect(ctx, bx, 17, bw, 69, 12);
  ctx.stroke();

  if (dir === 'front') {
    drawObliqueGlass(ctx, cx, 33, 52, 34, 41, { darkTint: true, wipers: true });
    drawFrontGrille(ctx, cx, 70, 20, 6.5, { chromeRim: true, slats: 1 });
    drawHeadlightPair(ctx, cx, 69, 18, 9.5, 4.8, 'led');
    drawTurkishPlate(ctx, cx, 80.5, 14.5, 4.8, '34');
  } else {
    drawObliqueGlass(ctx, cx, 33, 49, 34, 40, { darkTint: true, defroster: true });
    // Subtle dark plum rear lip spoiler
    ctx.fillStyle = '#3b0764';
    roundRect(ctx, bx + 4, 57, bw - 8, 3.8, 1.5);
    ctx.fill();
    drawTaillightPair(ctx, cx, 64, 17.5, 11, 5.2, 'blade');
    drawTurkishPlate(ctx, cx, 72.5, 15.5, 5.2, '34');
  }

  // Signature anodized roof-mounted 360 camera rig!
  ctx.save();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx - 5, 27);
  ctx.lineTo(cx, 19);
  ctx.lineTo(cx + 5, 27);
  ctx.stroke();
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(cx, 16.8, 4.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1.1;
  ctx.stroke();
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(cx, 16.8, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(cx + 2.4, 14.8, 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** 12. Sleek Modern Electric Vehicle (`car_ev_0`, `car_ev_1`) */
function drawEvDir(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  dir: FacingDir,
  body: string,
  roof: string,
  accent: string,
  plate: PlateCode
): void {
  const cx = w / 2;
  const bw = 50;
  const bx = cx - bw / 2;
  const isDark = body === '#334155';

  drawGroundShadow(ctx, cx, h - 14, 28, 9.8, 0.34);
  drawFrontBackTires(ctx, cx, 78, 18, 9.8, 13);
  // Zero exhaust tips — pure zero-emission EV!

  drawSideMirrors(ctx, cx, dir === 'front' ? 45 : 35, bw / 2 - 1, 5.4, 3.6, body, INK_SLATE);

  const bodyG = ctx.createLinearGradient(bx, 16, bx + bw, 86);
  bodyG.addColorStop(0, roof);
  bodyG.addColorStop(0.32, body);
  bodyG.addColorStop(0.8, isDark ? '#1e293b' : '#cbd5e1');
  bodyG.addColorStop(1, isDark ? '#0f172a' : '#94a3b8');

  ctx.fillStyle = bodyG;
  roundRect(ctx, bx, 16, bw, 70, 13);
  ctx.fill();

  ctx.save();
  roundRect(ctx, bx, 16, bw, 70, 13);
  ctx.clip();
  // Smooth panoramic dark glass roof blending into windshield/hatch
  ctx.fillStyle = '#152a45';
  roundRect(ctx, cx - 17, 19, 34, 16, 6);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.fillRect(cx - 14, 20, 10, 14);
  ctx.restore();

  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.6;
  roundRect(ctx, bx, 16, bw, 70, 13);
  ctx.stroke();

  if (dir === 'front') {
    drawObliqueGlass(ctx, cx, 32, 52, 34, 42, { darkTint: true, wipers: true });

    // Clean smooth CLOSED aero front fascia (no radiator grille!) + subtle emerald accent strip
    ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.18)' : 'rgba(51, 65, 85, 0.22)';
    ctx.lineWidth = 1;
    roundRect(ctx, cx - 15, 67, 30, 8, 3.5);
    ctx.stroke();

    // Subtle emerald EV accent strip (plus subtle model color trim)
    ctx.fillStyle = '#10b981';
    roundRect(ctx, cx - 14, 72.5, 28, 2.6, 1.2);
    ctx.fill();
    if (accent !== '#10b981') {
      ctx.fillStyle = accent;
      roundRect(ctx, cx - 10, 75.5, 20, 1.8, 0.9);
      ctx.fill();
    }

    drawHeadlightPair(ctx, cx, 67, 18.5, 9.6, 4.4, 'led');
    drawTurkishPlate(ctx, cx, 81, 14.5, 4.8, plate);
  } else {
    drawObliqueGlass(ctx, cx, 32, 50, 34, 41, { darkTint: true, defroster: true });

    // Crisp full-width connected EV ruby light bar
    ctx.fillStyle = '#dc2626';
    roundRect(ctx, bx + 4, 62.5, bw - 8, 4.8, 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(254, 202, 202, 0.72)';
    ctx.fillRect(bx + 7, 64.2, bw - 14, 1.4);
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1;
    roundRect(ctx, bx + 4, 62.5, bw - 8, 4.8, 2);
    ctx.stroke();

    drawTurkishPlate(ctx, cx, 72.5, 16, 5.4, plate);

    // Clean lower aero diffuser with subtle emerald eco accent
    ctx.fillStyle = '#1e293b';
    roundRect(ctx, bx + 5, 79.5, bw - 10, 5.2, 2.2);
    ctx.fill();
    ctx.fillStyle = '#10b981';
    roundRect(ctx, cx - 13, 81.2, 26, 2, 1);
    ctx.fill();
  }
}

/** 13. Adorable Rounded Classic Beetle / Vosvos (`veh_beetle`) */
function drawBeetleDir(ctx: CanvasRenderingContext2D, w: number, h: number, dir: FacingDir): void {
  const cx = w / 2;

  drawGroundShadow(ctx, cx, h - 14, 27, 10, 0.34);
  drawFrontBackTires(ctx, cx, 77, 18, 9.5, 13.5, { whitewall: true });
  if (dir === 'back') drawExhaustTips(ctx, cx, 87.5, 9.5, 'dual');

  // Protruding curved side fenders (left & right!)
  const fenderG = ctx.createLinearGradient(0, 48, 0, 84);
  fenderG.addColorStop(0, '#fcd34d');
  fenderG.addColorStop(0.55, '#eab308');
  fenderG.addColorStop(1, '#b45309');
  ctx.fillStyle = fenderG;
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.6;
  for (const side of [-1, 1] as const) {
    const fx = side < 0 ? cx - 25 : cx + 12;
    roundRect(ctx, fx, 50, 13, 33, 6.5);
    ctx.fill();
    ctx.stroke();
  }

  // Main rounded egg-dome central body & bonnet
  const bodyG = ctx.createLinearGradient(cx - 20, 16, cx + 20, 84);
  bodyG.addColorStop(0, '#fde68a');
  bodyG.addColorStop(0.32, '#facc15');
  bodyG.addColorStop(0.75, '#eab308');
  bodyG.addColorStop(1, '#b45309');

  ctx.fillStyle = bodyG;
  ctx.beginPath();
  ctx.moveTo(cx - 18, 82);
  ctx.quadraticCurveTo(cx - 21, 52, cx - 18, 34);
  ctx.bezierCurveTo(cx - 16, 15, cx + 16, 15, cx + 18, 34);
  ctx.quadraticCurveTo(cx + 21, 52, cx + 18, 82);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.65;
  ctx.stroke();

  // Sunlit rounded roof dome highlight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
  ctx.beginPath();
  ctx.ellipse(cx - 4, 24, 9, 4.8, -0.15, 0, Math.PI * 2);
  ctx.fill();

  drawSideMirrors(ctx, cx, dir === 'front' ? 43 : 35, 19, 4.5, 3.6, '#e2e8f0', INK_WARM);

  if (dir === 'front') {
    // Classic rounded Beetle windshield + wipers
    drawObliqueGlass(ctx, cx, 32, 49, 28, 34, { roundedTop: true, wipers: true });

    // Chrome center bonnet spear strip
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx, 51);
    ctx.lineTo(cx, 73);
    ctx.stroke();

    // Iconic round chrome frog-eye headlights nestled on protruding fenders!
    drawHeadlightPair(ctx, cx, 63, 18.5, 9, 9, 'round');

    // Gleaming curved chrome front bumper
    ctx.fillStyle = '#e2e8f0';
    roundRect(ctx, cx - 24, 78, 48, 5.5, 2.7);
    ctx.fill();
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1.25;
    ctx.stroke();
    drawTurkishPlate(ctx, cx, 80.5, 14.5, 4.8, '35');
  } else {
    // Iconic rounded oval rear Beetle window
    drawObliqueGlass(ctx, cx, 33, 47, 25, 29, { roundedTop: true });

    // Classic rear engine deck air louvers
    ctx.strokeStyle = 'rgba(120, 53, 15, 0.55)';
    ctx.lineWidth = 1.1;
    for (let ly = 52; ly <= 58; ly += 3) {
      ctx.beginPath();
      ctx.moveTo(cx - 9, ly);
      ctx.lineTo(cx + 9, ly);
      ctx.stroke();
    }

    // Adorable round vintage ruby tail lamps on protruding rear fenders!
    drawTaillightPair(ctx, cx, 64, 18.5, 7.6, 7.6, 'round');
    drawTurkishPlate(ctx, cx, 68, 15, 5.2, '35');

    // Gleaming chrome rear bumper
    ctx.fillStyle = '#e2e8f0';
    roundRect(ctx, cx - 24, 78, 48, 5.5, 2.7);
    ctx.fill();
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1.25;
    ctx.stroke();
  }
}

/** 14. Championship Cobalt-Blue & Gold Rally Car (`veh_rally`) */
function drawRallyDir(ctx: CanvasRenderingContext2D, w: number, h: number, dir: FacingDir): void {
  const cx = w / 2;
  const bw = 52;
  const bx = cx - bw / 2;

  drawGroundShadow(ctx, cx, h - 13, 29, 10, 0.36);

  // Iconic bright RED rally mudflaps peeking beside tires!
  ctx.fillStyle = '#dc2626';
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1;
  roundRect(ctx, bx + 1, 82, 10, 9, 1.5);
  ctx.fill();
  ctx.stroke();
  roundRect(ctx, bx + bw - 11, 82, 10, 9, 1.5);
  ctx.fill();
  ctx.stroke();

  drawFrontBackTires(ctx, cx, 78, 18, 10, 13.5);
  if (dir === 'back') drawExhaustTips(ctx, cx, 88, 13, 'single');

  drawSideMirrors(ctx, cx, dir === 'front' ? 44 : 34, bw / 2 - 1, 5.8, 4, '#f8fafc', INK_SLATE);

  const bodyG = ctx.createLinearGradient(bx, 14, bx + bw, 86);
  bodyG.addColorStop(0, '#60a5fa');
  bodyG.addColorStop(0.35, '#2563eb');
  bodyG.addColorStop(0.78, '#1d4ed8');
  bodyG.addColorStop(1, '#1e3a8a');

  ctx.fillStyle = bodyG;
  roundRect(ctx, bx, 14, bw, 72, 10);
  ctx.fill();

  ctx.save();
  roundRect(ctx, bx, 14, bw, 72, 10);
  ctx.clip();
  // Championship white & gold motorsport livery stripes!
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(cx - 11, 14, 5.5, 72);
  ctx.fillRect(cx + 5.5, 14, 5.5, 72);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(cx - 5.5, 14, 11, 72);
  ctx.restore();

  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.65;
  roundRect(ctx, bx, 14, bw, 72, 10);
  ctx.stroke();

  if (dir === 'front') {
    // White roof rally air scoop
    ctx.fillStyle = '#f8fafc';
    roundRect(ctx, cx - 7, 17, 14, 8, 2.5);
    ctx.fill();
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(cx - 4.5, 22, 9, 2.2);

    drawObliqueGlass(ctx, cx, 31, 50, 36, 43, { wipers: true });
    // Motorsport windshield sunstrip banner
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(cx - 17, 31.5, 34, 3.6);
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(cx - 8, 32.3, 16, 2);

    // Dark turbo hood vent scoop
    ctx.fillStyle = '#0f172a';
    roundRect(ctx, cx - 8, 53, 16, 5.5, 1.8);
    ctx.fill();

    // Standard rally headlights
    drawHeadlightPair(ctx, cx, 66.5, 19.5, 8.8, 5.4, 'halogen');
    drawFrontGrille(ctx, cx, 71, 22, 7, { chromeRim: false, slats: 2 });

    // Iconic 4 FRONT RALLY POD LAMPS mounted across the nose!
    for (const px of [cx - 11.5, cx - 4, cx + 4, cx + 11.5]) {
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(px, 65.2, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = INK_SLATE;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#fef9c3';
      ctx.beginPath();
      ctx.arc(px, 65.2, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    drawTurkishPlate(ctx, cx, 81, 14.5, 4.8, '07');
  } else {
    // Chunky elevated rally roof wing spanning top of rear hatch!
    ctx.fillStyle = '#1e3a8a';
    roundRect(ctx, bx - 1, 20, bw + 2, 7.5, 2.2);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(bx + 3, 22.5, bw - 6, 2.5);
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1.3;
    roundRect(ctx, bx - 1, 20, bw + 2, 7.5, 2.2);
    ctx.stroke();

    drawObliqueGlass(ctx, cx, 31, 49, 36, 42, { defroster: true });
    drawTaillightPair(ctx, cx, 61, 18.5, 10, 6.8, 'standard');
    drawTurkishPlate(ctx, cx, 71, 16, 5.4, '07');

    // Rally rear diffuser
    ctx.fillStyle = '#1e293b';
    roundRect(ctx, bx + 5, 79, bw - 10, 6.2, 2);
    ctx.fill();
  }
}

/** 15. Vintage 1960s Open Convertible Classic Club Roadster (`veh_classic_club`) */
function drawClassicClubDir(ctx: CanvasRenderingContext2D, w: number, h: number, dir: FacingDir): void {
  const cx = w / 2;
  const bw = 48;
  const bx = cx - bw / 2;

  drawGroundShadow(ctx, cx, h - 14, 27, 9.8, 0.34);
  drawFrontBackTires(ctx, cx, 78, 17, 9.5, 13, { whitewall: true });
  if (dir === 'back') drawExhaustTips(ctx, cx, 88, 13, 'dual');

  drawSideMirrors(ctx, cx, dir === 'front' ? 48 : 37, bw / 2 - 1, 4.6, 3.4, '#e2e8f0', INK_WARM);

  // Sculpted British-racing-emerald classic roadster body
  const bodyG = ctx.createLinearGradient(bx, 17, bx + bw, 86);
  bodyG.addColorStop(0, '#34d399');
  bodyG.addColorStop(0.3, '#10b981');
  bodyG.addColorStop(0.75, '#047857');
  bodyG.addColorStop(1, '#064e3b');

  ctx.fillStyle = bodyG;
  roundRect(ctx, bx, 17, bw, 69, 12);
  ctx.fill();

  ctx.save();
  roundRect(ctx, bx, 17, bw, 69, 12);
  ctx.clip();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.fillRect(bx + 4, 19, 10, 64);
  ctx.restore();

  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.6;
  roundRect(ctx, bx, 17, bw, 69, 12);
  ctx.stroke();

  // Open convertible cockpit tub!
  const drawOpenCockpit = (topY: number, botY: number) => {
    ctx.save();
    // Dark cockpit recess
    ctx.fillStyle = '#3b2414';
    roundRect(ctx, cx - 18, topY, 36, botY - topY, 6);
    ctx.fill();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Folded cream soft-top boot along rear edge of cockpit
    const bootY = dir === 'front' ? topY + 1.5 : botY - 8;
    ctx.fillStyle = '#f5f0e1';
    roundRect(ctx, cx - 17, bootY, 34, 7, 3.2);
    ctx.fill();
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1;
    ctx.stroke();

    // Twin warm tan-leather convertible bucket seats!
    const seatY = dir === 'front' ? topY + 8.5 : topY + 6;
    for (const side of [-1, 1] as const) {
      const sx = side < 0 ? cx - 14.5 : cx + 2.5;
      ctx.fillStyle = '#b45309';
      roundRect(ctx, sx, seatY, 12, 13, 3.5);
      ctx.fill();
      ctx.fillStyle = '#d97706';
      roundRect(ctx, sx + 1.5, seatY + 1.5, 9, 9.5, 2.5);
      ctx.fill();
      ctx.strokeStyle = INK_WARM;
      ctx.lineWidth = 1;
      roundRect(ctx, sx, seatY, 12, 13, 3.5);
      ctx.stroke();
    }

    // Wooden classic steering wheel peeking on left (driver) side
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(cx - 8.5, dir === 'front' ? botY - 3.5 : topY + 4.5, 4.2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  };

  if (dir === 'front') {
    // Open tan leather seats clearly visible behind raked chrome-framed windshield!
    drawOpenCockpit(21, 46);
    drawObliqueGlass(ctx, cx, 42, 54, 34, 38, { chromeFrame: true, wipers: true });

    // Chrome hood center spear
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx, 56);
    ctx.lineTo(cx, 69);
    ctx.stroke();

    // Classic chrome vertical-slat grille & round chrome headlights
    drawFrontGrille(ctx, cx, 70, 18, 7.2, { chromeRim: true, slats: 4, vertical: true });
    drawHeadlightPair(ctx, cx, 72, 17.5, 8.2, 8.2, 'round');

    // Full-width chrome bumper
    ctx.fillStyle = '#e2e8f0';
    roundRect(ctx, bx - 1, 80, bw + 2, 5.2, 2.6);
    ctx.fill();
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    drawTurkishPlate(ctx, cx, 82.5, 14.5, 4.8, '34');
  } else {
    // Chrome windshield header visible ahead of open tan leather seats & folded cream boot!
    drawObliqueGlass(ctx, cx, 22, 31, 35, 34, { chromeFrame: true });
    drawOpenCockpit(28, 53);

    // Classic emerald trunk lid with chrome luggage strip
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - 12, 58);
    ctx.lineTo(cx + 12, 58);
    ctx.stroke();

    drawTaillightPair(ctx, cx, 64, 18, 6.2, 10.5, 'vertical');
    drawTurkishPlate(ctx, cx, 69.5, 16, 5.2, '34');

    // Chrome rear bumper
    ctx.fillStyle = '#e2e8f0';
    roundRect(ctx, bx - 1, 79.5, bw + 2, 5.2, 2.6);
    ctx.fill();
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
}

/** 16. Narrow Sleek Crimson & Chrome Touring Motorcycle with Rider (`veh_motorcycle`) */
function drawMotorcycleDir(ctx: CanvasRenderingContext2D, w: number, h: number, dir: FacingDir): void {
  const cx = w / 2;

  // Compact narrow ground contact shadow
  drawGroundShadow(ctx, cx, h - 14, 15, 11, 0.36);

  if (dir === 'front') {
    // Centered front rubber tire
    const tw = 11.5;
    ctx.fillStyle = '#1f242d';
    roundRect(ctx, cx - tw / 2, 72, tw, 20, 4.5);
    ctx.fill();
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Twin gleaming chrome telescopic front fork tubes
    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1.05;
    for (const side of [-1, 1] as const) {
      roundRect(ctx, cx + side * 6.5 - 1.8, 50, 3.6, 28, 1.4);
      ctx.fill();
      ctx.stroke();
    }

    // Crimson curved front mudguard
    ctx.fillStyle = '#b91c1c';
    roundRect(ctx, cx - 7, 68, 14, 9, 4);
    ctx.fill();
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Wide chrome handlebars with dark grips & tiny round mirrors
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(cx - 19, 45);
    ctx.quadraticCurveTo(cx, 48, cx + 19, 45);
    ctx.stroke();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx - 21, 44.5);
    ctx.lineTo(cx - 14, 45.8);
    ctx.moveTo(cx + 14, 45.8);
    ctx.lineTo(cx + 21, 44.5);
    ctx.stroke();

    // Tiny chrome handlebar mirrors
    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1;
    for (const side of [-1, 1] as const) {
      ctx.beginPath();
      ctx.arc(cx + side * 16, 38.5, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Rider in dark leather touring jacket & glossy white helmet + dark visor
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.4;
    roundRect(ctx, cx - 12.5, 29, 25, 20, 8);
    ctx.fill();
    ctx.stroke();

    // Rider helmet
    const helmG = ctx.createRadialGradient(cx - 2.5, 20, 1.5, cx, 23, 9.5);
    helmG.addColorStop(0, '#ffffff');
    helmG.addColorStop(0.7, '#e2e8f0');
    helmG.addColorStop(1, '#94a3b8');
    ctx.fillStyle = helmG;
    ctx.beginPath();
    ctx.arc(cx, 23, 8.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    // Dark touring visor
    ctx.fillStyle = '#0f172a';
    roundRect(ctx, cx - 6.8, 22, 13.6, 5.2, 2.4);
    ctx.fill();
    ctx.fillStyle = 'rgba(186, 230, 253, 0.35)';
    ctx.fillRect(cx - 4.8, 23, 4.5, 1.6);

    // Sculpted crimson front fairing & tinted sport windscreen
    const fairG = ctx.createLinearGradient(cx - 11, 47, cx + 11, 68);
    fairG.addColorStop(0, '#ef4444');
    fairG.addColorStop(0.5, '#b91c1c');
    fairG.addColorStop(1, '#7f1d1d');
    ctx.fillStyle = fairG;
    roundRect(ctx, cx - 10, 47, 20, 21, 7);
    ctx.fill();
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Tinted windscreen
    ctx.fillStyle = 'rgba(186, 230, 253, 0.65)';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(cx - 7.5, 49);
    ctx.quadraticCurveTo(cx, 35, cx + 7.5, 49);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bright centered round chrome headlight!
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(cx, 58, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    const lampG = ctx.createRadialGradient(cx - 1.5, 56.5, 0.8, cx, 58, 4.8);
    lampG.addColorStop(0, '#ffffff');
    lampG.addColorStop(0.6, '#fef9c3');
    lampG.addColorStop(1, '#f59e0b');
    ctx.fillStyle = lampG;
    ctx.beginPath();
    ctx.arc(cx, 58, 4.8, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Rear view: fat centered rear tire + twin gleaming chrome exhausts + saddlebags + red tail lamp + rider
    const tw = 13.5;
    ctx.fillStyle = '#1f242d';
    roundRect(ctx, cx - tw / 2, 70, tw, 22, 4.5);
    ctx.fill();
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Twin gleaming chrome exhaust pipes flanking rear tire!
    for (const side of [-1, 1] as const) {
      const ex = cx + side * 10.5;
      ctx.fillStyle = '#cbd5e1';
      roundRect(ctx, ex - 2.6, 66, 5.2, 16, 2.2);
      ctx.fill();
      ctx.strokeStyle = INK_SLATE;
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(ex, 80, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Dark leather side saddlebags
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.25;
    roundRect(ctx, cx - 15.5, 51, 8.5, 18, 3);
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, cx + 7, 51, 8.5, 18, 3);
    ctx.fill();
    ctx.stroke();

    // Handlebar tips peeking ahead of rider
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(cx - 19, 34);
    ctx.lineTo(cx + 19, 34);
    ctx.stroke();

    // Rider back in dark leather jacket + white helmet back
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.4;
    roundRect(ctx, cx - 12, 29, 24, 24, 7.5);
    ctx.fill();
    ctx.stroke();
    // Subtle jacket reflective back stripe
    ctx.fillStyle = 'rgba(226, 232, 240, 0.45)';
    ctx.fillRect(cx - 7, 36, 14, 1.8);

    const helmG = ctx.createRadialGradient(cx - 2.5, 18, 1.5, cx, 22, 9.5);
    helmG.addColorStop(0, '#ffffff');
    helmG.addColorStop(0.7, '#e2e8f0');
    helmG.addColorStop(1, '#94a3b8');
    ctx.fillStyle = helmG;
    ctx.beginPath();
    ctx.arc(cx, 22, 8.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Sculpted crimson rear tail cowl
    const cowlG = ctx.createLinearGradient(cx - 9, 50, cx + 9, 68);
    cowlG.addColorStop(0, '#ef4444');
    cowlG.addColorStop(0.5, '#b91c1c');
    cowlG.addColorStop(1, '#7f1d1d');
    ctx.fillStyle = cowlG;
    roundRect(ctx, cx - 8.5, 50, 17, 17, 6);
    ctx.fill();
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Glowing ruby motorcycle tail lamp + tiny TR plate
    ctx.fillStyle = '#ef4444';
    roundRect(ctx, cx - 4.8, 57, 9.6, 4.8, 2);
    ctx.fill();
    ctx.fillStyle = '#fca5a5';
    ctx.fillRect(cx - 2.6, 58.6, 5.2, 1.5);
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1;
    roundRect(ctx, cx - 4.8, 57, 9.6, 4.8, 2);
    ctx.stroke();

    drawTurkishPlate(ctx, cx, 67.5, 10, 5.2, '34');
  }
}

// ============================================================================
// 3. LARGE VEHICLE ARCHETYPE PAINTERS (86 x 124)
// ============================================================================

/** 17. Retro Cream & Sage-Teal Camper RV (`veh_camper`, LARGE) */
function drawCamperDir(ctx: CanvasRenderingContext2D, w: number, h: number, dir: FacingDir): void {
  const cx = w / 2;
  const bw = 60;
  const bx = cx - bw / 2;

  drawGroundShadow(ctx, cx, h - 14, 34, 12, 0.36);
  drawFrontBackTires(ctx, cx, 95, 22, 11.5, 16);
  if (dir === 'back') drawExhaustTips(ctx, cx, 108, 16, 'single');

  drawSideMirrors(ctx, cx, dir === 'front' ? 56 : 44, bw / 2 - 0.5, 5.8, 9.5, '#1e293b', INK_WARM);

  // Main RV camper body (warm cream upper + sage-teal lower + terracotta stripe)
  const bodyG = ctx.createLinearGradient(0, 12, 0, 104);
  bodyG.addColorStop(0, '#fffdf7');
  bodyG.addColorStop(0.62, '#f2e8d5');
  bodyG.addColorStop(0.63, '#2d7a73');
  bodyG.addColorStop(1, '#1d5a55');

  ctx.fillStyle = bodyG;
  roundRect(ctx, bx, 12, bw, 92, 10);
  ctx.fill();

  ctx.save();
  roundRect(ctx, bx, 12, bw, 92, 10);
  ctx.clip();
  // Warm terracotta retro belt stripe
  ctx.fillStyle = '#d97706';
  ctx.fillRect(bx, 68, bw, 4.8);
  // Rolled red awning edge on right side of roof
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(bx + bw - 4, 14, 4, 30);
  // Dark lower bumper
  ctx.fillStyle = '#334155';
  ctx.fillRect(bx, 95, bw, 10);
  ctx.restore();

  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.75;
  roundRect(ctx, bx, 12, bw, 92, 10);
  ctx.stroke();

  // Rooftop AC pod
  drawRoofAcPod(ctx, cx, 16, 28, 12);

  if (dir === 'front') {
    // Unmistakable bulging cab-over sleeping alcove roof!
    const alcG = ctx.createLinearGradient(bx + 2, 26, bx + 2, 46);
    alcG.addColorStop(0, '#fffdf7');
    alcG.addColorStop(1, '#e7dcc7');
    ctx.fillStyle = alcG;
    roundRect(ctx, bx + 2, 27, bw - 4, 19, 8);
    ctx.fill();
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Tiny alcove bunk window + amber roof clearance markers
    drawObliqueGlass(ctx, cx, 32, 42, 26, 28);
    ctx.fillStyle = '#f59e0b';
    for (const mx of [cx - 21, cx, cx + 21]) {
      ctx.beginPath();
      ctx.arc(mx, 29.5, 1.7, 0, Math.PI * 2);
      ctx.fill();
    }

    // Cab windshield + wipers
    drawObliqueGlass(ctx, cx, 47, 68, 44, 50, { wipers: true });
    drawFrontGrille(ctx, cx, 81, 24, 9, { chromeRim: true, slats: 2 });
    drawHeadlightPair(ctx, cx, 81.5, 21.5, 9.5, 6.8, 'halogen');
    drawTurkishPlate(ctx, cx, 99, 17, 5.5, '35');
  } else {
    // Rear camper window
    drawObliqueGlass(ctx, cx, 35, 53, 34, 35);

    // Chrome roof access ladder running up left rear side
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.8;
    const lx = bx + 8;
    ctx.beginPath();
    ctx.moveTo(lx, 20);
    ctx.lineTo(lx, 93);
    ctx.moveTo(lx + 7, 20);
    ctx.lineTo(lx + 7, 93);
    for (let ry = 27; ry <= 88; ry += 9) {
      ctx.moveTo(lx, ry);
      ctx.lineTo(lx + 7, ry);
    }
    ctx.stroke();

    // Rear-mounted spare tire with dark cover!
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(cx + 6, 74, 11.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx + 6, 74, 7.2, 0, Math.PI * 2);
    ctx.stroke();

    drawTaillightPair(ctx, cx, 77, 24.5, 6, 15, 'vertical');
    drawTurkishPlate(ctx, cx - 8, 99, 16, 5.4, '35');
  }
}

/** 18. Stretched Obsidian Executive Limousine (`veh_limousine`, LARGE) */
function drawLimousineDir(ctx: CanvasRenderingContext2D, w: number, h: number, dir: FacingDir): void {
  const cx = w / 2;
  const bw = 54;
  const bx = cx - bw / 2;

  drawGroundShadow(ctx, cx, h - 14, 31, 11, 0.38);
  drawFrontBackTires(ctx, cx, 96, 19.5, 10.5, 14.5);
  if (dir === 'back') drawExhaustTips(ctx, cx, 107.5, 14.5, 'dual');

  drawSideMirrors(ctx, cx, dir === 'front' ? 58 : 44, bw / 2 - 1, 6, 4.2, '#1e293b', '#cbd5e1');

  const bodyG = ctx.createLinearGradient(bx, 11, bx + bw, 105);
  bodyG.addColorStop(0, '#475569');
  bodyG.addColorStop(0.24, '#1e293b');
  bodyG.addColorStop(0.68, '#0f172a');
  bodyG.addColorStop(1, '#020617');

  ctx.fillStyle = bodyG;
  roundRect(ctx, bx, 11, bw, 94, 12);
  ctx.fill();

  ctx.save();
  roundRect(ctx, bx, 11, bw, 94, 12);
  ctx.clip();
  // Long stretched specular roofline shine
  ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
  roundRect(ctx, bx + 6, 14, bw - 18, 34, 6);
  ctx.fill();
  // Brushed chrome longitudinal roof trim rails
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.6)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(cx - 18, 15);
  ctx.lineTo(cx - 18, 46);
  ctx.moveTo(cx + 18, 15);
  ctx.lineTo(cx + 18, 46);
  ctx.stroke();
  ctx.restore();

  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.5;
  roundRect(ctx, bx, 11, bw, 94, 12);
  ctx.stroke();

  if (dir === 'front') {
    drawObliqueGlass(ctx, cx, 44, 64, 38, 45, { darkTint: true, wipers: true, chromeFrame: true });

    // Executive chrome hood ornament
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(cx, 79, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Tall stately chrome vertical-slat grille!
    drawFrontGrille(ctx, cx, 83, 20, 11.5, { chromeRim: true, slats: 5, vertical: true });
    drawHeadlightPair(ctx, cx, 85, 19.5, 10.5, 5.4, 'led');

    // Chrome bumper strip + TR plate
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(bx + 5, 98.5, bw - 10, 2.2);
    drawTurkishPlate(ctx, cx, 99.5, 16, 5.2, '34');
  } else {
    // Sleek roof antenna
    ctx.fillStyle = '#334155';
    roundRect(ctx, cx - 1.8, 18, 3.6, 7, 1.5);
    ctx.fill();

    drawObliqueGlass(ctx, cx, 42, 61, 38, 44, { darkTint: true, defroster: true, chromeFrame: true });

    // Brushed chrome executive trunk bar
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(bx + 8, 76, bw - 16, 2.2);

    drawTaillightPair(ctx, cx, 78, 19, 12, 6.2, 'blade');
    drawTurkishPlate(ctx, cx, 88, 17, 5.6, '34');

    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(bx + 5, 99, bw - 10, 2.4);
  }
}

/** 19. Petrol Ofisi Logistics Supply Box Truck (`veh_supply_truck`, LARGE) */
function drawSupplyTruckDir(ctx: CanvasRenderingContext2D, w: number, h: number, dir: FacingDir): void {
  const cx = w / 2;

  drawGroundShadow(ctx, cx, h - 13, 35, 12, 0.38);
  drawFrontBackTires(ctx, cx, 96, 22, 12, 16, { dual: dir === 'back' });
  if (dir === 'back') drawExhaustTips(ctx, cx, 109, 16, 'single');

  if (dir === 'front') {
    // Tall insulated white cargo box behind cab with top refrigeration pod!
    const boxW = 64;
    const boxX = cx - boxW / 2;
    const boxG = ctx.createLinearGradient(boxX, 10, boxX + boxW, 66);
    boxG.addColorStop(0, '#ffffff');
    boxG.addColorStop(0.7, '#f1f5f9');
    boxG.addColorStop(1, '#cbd5e1');
    ctx.fillStyle = boxG;
    roundRect(ctx, boxX, 10, boxW, 60, 4.5);
    ctx.fill();
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1.65;
    ctx.stroke();

    // Front refrigeration unit pod mounted high on box nose
    ctx.fillStyle = '#e2e8f0';
    roundRect(ctx, cx - 17, 15, 34, 15, 3.5);
    ctx.fill();
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.fillStyle = '#334155';
    roundRect(ctx, cx - 12, 19.5, 24, 6, 1.5);
    ctx.fill();
    // Amber clearance lights
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(boxX + 6, 14, 2, 0, Math.PI * 2);
    ctx.arc(boxX + boxW - 6, 14, 2, 0, Math.PI * 2);
    ctx.fill();

    // Forward white-and-navy delivery cab
    const cabW = 54;
    const cabX = cx - cabW / 2;
    drawSideMirrors(ctx, cx, 53, cabW / 2 - 0.5, 6, 10.5, '#1e293b', INK_SLATE);

    const cabG = ctx.createLinearGradient(0, 34, 0, 104);
    cabG.addColorStop(0, '#f8fafc');
    cabG.addColorStop(0.55, '#e2e8f0');
    cabG.addColorStop(0.56, '#1e3a5f');
    cabG.addColorStop(1, '#0f2547');
    ctx.fillStyle = cabG;
    roundRect(ctx, cabX, 34, cabW, 70, 7.5);
    ctx.fill();

    ctx.save();
    roundRect(ctx, cabX, 34, cabW, 70, 7.5);
    ctx.clip();
    ctx.fillStyle = '#c81e1e';
    ctx.fillRect(cabX, 68, cabW, 4.5);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(cabX, 72.5, cabW, 2.5);
    ctx.restore();

    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1.65;
    roundRect(ctx, cabX, 34, cabW, 70, 7.5);
    ctx.stroke();

    drawObliqueGlass(ctx, cx, 41, 65, 44, 48, { wipers: true });
    drawFrontGrille(ctx, cx, 78, 24, 10.5, { chromeRim: false, slats: 3 });
    drawHeadlightPair(ctx, cx, 81, 20.5, 9, 6.2, 'halogen');

    // Chrome/amber front bumper
    ctx.fillStyle = '#cbd5e1';
    roundRect(ctx, cabX - 1, 95, cabW + 2, 9.5, 2.5);
    ctx.fill();
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(cabX + 2, 97, 8, 5);
    ctx.fillRect(cabX + cabW - 10, 97, 8, 5);
    drawTurkishPlate(ctx, cx, 99.8, 16.5, 5.4, '34');
  } else {
    // Tall insulated white cargo box rear with roll-up door, crimson/amber bands & steel liftgate!
    const boxW = 64;
    const boxX = cx - boxW / 2;
    const boxG = ctx.createLinearGradient(boxX, 11, boxX + boxW, 96);
    boxG.addColorStop(0, '#ffffff');
    boxG.addColorStop(0.68, '#f1f5f9');
    boxG.addColorStop(1, '#cbd5e1');
    ctx.fillStyle = boxG;
    roundRect(ctx, boxX, 11, boxW, 87, 4.5);
    ctx.fill();

    ctx.save();
    roundRect(ctx, boxX, 11, boxW, 87, 4.5);
    ctx.clip();
    // Petrol Ofisi crimson & amber header livery stripe
    ctx.fillStyle = '#c81e1e';
    ctx.fillRect(boxX, 11, boxW, 10);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(boxX, 21, boxW, 3.2);
    ctx.restore();

    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1.7;
    roundRect(ctx, boxX, 11, boxW, 87, 4.5);
    ctx.stroke();

    // Recessed roll-up cargo shutter door
    const doorW = 48;
    const doorX = cx - doorW / 2;
    ctx.fillStyle = '#e2e8f0';
    roundRect(ctx, doorX, 28, doorW, 62, 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(71, 85, 105, 0.42)';
    ctx.lineWidth = 1;
    for (let sy = 34; sy < 88; sy += 5.5) {
      ctx.beginPath();
      ctx.moveTo(doorX + 1, sy);
      ctx.lineTo(doorX + doorW - 1, sy);
      ctx.stroke();
    }
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1.25;
    roundRect(ctx, doorX, 28, doorW, 62, 2);
    ctx.stroke();

    // Roll-up handle
    ctx.fillStyle = '#334155';
    roundRect(ctx, cx - 6, 84, 12, 3, 1);
    ctx.fill();

    // Heavy steel liftgate underrun bumper + lights + reflectors
    ctx.fillStyle = '#334155';
    roundRect(ctx, boxX - 1.5, 95, boxW + 3, 10, 2.5);
    ctx.fill();
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    drawTaillightPair(ctx, cx, 97, 24.5, 9.5, 5.8, 'standard');
    drawTurkishPlate(ctx, cx, 100, 17, 5.4, '34');
  }
}

/** 20. Heavy Highway TIR Freight Semi-Truck (`car_truck`, LARGE) */
function drawHeavyTruckDir(ctx: CanvasRenderingContext2D, w: number, h: number, dir: FacingDir): void {
  const cx = w / 2;

  drawGroundShadow(ctx, cx, h - 12, 36, 12.5, 0.38);
  drawFrontBackTires(ctx, cx, 97, 23, 12.5, 16.5, { dual: dir === 'back' });

  if (dir === 'front') {
    // Tall white high-cube trailer peeking behind the cab roof deflector
    ctx.fillStyle = '#e2e8f0';
    roundRect(ctx, cx - 32, 9, 64, 24, 3.5);
    ctx.fill();
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Heavy extended TIR side mirrors
    const cabW = 58;
    const cabX = cx - cabW / 2;
    drawSideMirrors(ctx, cx, 49, cabW / 2, 6.2, 13.5, '#1e293b', INK_SLATE);

    // Metallic slate-silver semi-truck tractor cab
    const cabG = ctx.createLinearGradient(cabX, 20, cabX + cabW, 106);
    cabG.addColorStop(0, '#cbd5e1');
    cabG.addColorStop(0.32, '#94a3b8');
    cabG.addColorStop(0.75, '#475569');
    cabG.addColorStop(1, '#1e293b');
    ctx.fillStyle = cabG;
    roundRect(ctx, cabX, 20, cabW, 85, 7);
    ctx.fill();

    ctx.save();
    roundRect(ctx, cabX, 20, cabW, 85, 7);
    ctx.clip();
    // Signature crimson aerodynamic roof wind deflector!
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.moveTo(cabX + 4, 20);
    ctx.lineTo(cabX + cabW - 4, 20);
    ctx.lineTo(cabX + cabW, 38);
    ctx.lineTo(cabX, 38);
    ctx.closePath();
    ctx.fill();
    // Gold cab beltline stripe
    ctx.fillStyle = '#f5b841';
    ctx.fillRect(cabX, 68, cabW, 4);
    ctx.restore();

    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1.75;
    roundRect(ctx, cabX, 20, cabW, 85, 7);
    ctx.stroke();

    // Amber cab roof clearance markers
    ctx.fillStyle = '#fbbf24';
    for (const mx of [cx - 19, cx, cx + 19]) {
      ctx.beginPath();
      ctx.arc(mx, 34, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Tall panoramic TIR cab windshield + heavy wipers
    drawObliqueGlass(ctx, cx, 39, 64, 48, 52, { wipers: true });

    // Bold stacked metallic/dark European TIR radiator grille!
    drawFrontGrille(ctx, cx, 74, 34, 17, { chromeRim: true, slats: 4 });

    // Heavy front steel bumper with bright headlights + TR plate
    ctx.fillStyle = '#1e293b';
    roundRect(ctx, cabX - 1, 93, cabW + 2, 12, 3);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    drawHeadlightPair(ctx, cx, 95.5, 22.5, 10, 6.4, 'halogen');
    drawTurkishPlate(ctx, cx, 99, 17, 5.4, '34');
  } else {
    // Tall white corrugated TIR cargo trailer rear doors with reflectors & lock bars!
    const trW = 64;
    const trX = cx - trW / 2;
    const trG = ctx.createLinearGradient(trX, 10, trX + trW, 98);
    trG.addColorStop(0, '#ffffff');
    trG.addColorStop(0.55, '#f8fafc');
    trG.addColorStop(0.85, '#e2e8f0');
    trG.addColorStop(1, '#cbd5e1');
    ctx.fillStyle = trG;
    roundRect(ctx, trX, 10, trW, 88, 3.5);
    ctx.fill();

    ctx.save();
    roundRect(ctx, trX, 10, trW, 88, 3.5);
    ctx.clip();
    // Freight livery bands across rear doors
    ctx.fillStyle = '#0f2547';
    roundRect(ctx, cx - 22, 22, 44, 10, 2);
    ctx.fill();
    ctx.fillStyle = '#f5b841';
    ctx.fillRect(cx - 17, 26, 34, 2.4);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(trX, 66, trW, 8);
    ctx.fillStyle = '#f5b841';
    ctx.fillRect(trX, 74, trW, 3.2);
    ctx.restore();

    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1.75;
    roundRect(ctx, trX, 10, trW, 88, 3.5);
    ctx.stroke();

    // Twin hinged cargo rear door center seam & vertical steel locking rods!
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx, 12);
    ctx.lineTo(cx, 96);
    ctx.stroke();

    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    for (const rx of [cx - 11, cx - 4.5, cx + 4.5, cx + 11]) {
      ctx.beginPath();
      ctx.moveTo(rx, 14);
      ctx.lineTo(rx, 94);
      ctx.stroke();
    }

    // Yellow & red reflective European TIR rear safety marker plaques
    for (const side of [-1, 1] as const) {
      const px = side < 0 ? trX + 5 : trX + trW - 19;
      ctx.fillStyle = '#facc15';
      ctx.fillRect(px, 84, 14, 5.5);
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(px, 84, 14, 5.5);
    }

    // Heavy rear underrun bumper + ruby taillights + TR plate
    ctx.fillStyle = '#334155';
    roundRect(ctx, trX - 1, 95, trW + 2, 11, 2.5);
    ctx.fill();
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    drawTaillightPair(ctx, cx, 97.5, 24.5, 10.5, 5.8, 'standard');
    drawTurkishPlate(ctx, cx, 100.5, 17, 5.4, '34');
  }
}

/** 21. Gleaming Cylindrical Steel Fuel Tanker Semi-Truck (`tanker_truck`, LARGE) */
function drawTankerDir(ctx: CanvasRenderingContext2D, w: number, h: number, dir: FacingDir): void {
  const cx = w / 2;

  drawGroundShadow(ctx, cx, h - 12, 36, 12.5, 0.38);
  drawFrontBackTires(ctx, cx, 97, 23, 12.5, 16.5, { dual: dir === 'back' });

  if (dir === 'front') {
    // Gleaming metallic brushed-steel oval fuel tank dome rising behind crimson cab!
    const tankG = ctx.createLinearGradient(cx - 32, 10, cx + 32, 48);
    tankG.addColorStop(0, '#94a3b8');
    tankG.addColorStop(0.28, '#ffffff');
    tankG.addColorStop(0.52, '#e2e8f0');
    tankG.addColorStop(0.82, '#94a3b8');
    tankG.addColorStop(1, '#475569');
    ctx.fillStyle = tankG;
    roundRect(ctx, cx - 32, 10, 64, 42, 21);
    ctx.fill();
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.65;
    ctx.stroke();

    // Top catwalk & dome hatch silhouette atop steel tank
    ctx.fillStyle = '#475569';
    roundRect(ctx, cx - 10, 7.5, 20, 5.5, 2);
    ctx.fill();
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // Twin vertical chrome exhaust stacks peeking behind cab shoulders
    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1.1;
    roundRect(ctx, cx - 32.5, 22, 4, 34, 1.5);
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, cx + 28.5, 22, 4, 34, 1.5);
    ctx.fill();
    ctx.stroke();

    // Crimson European flat-nose tractor cab
    const cabW = 56;
    const cabX = cx - cabW / 2;
    drawSideMirrors(ctx, cx, 50, cabW / 2, 6, 13, '#1e293b', INK_SLATE);

    const cabG = ctx.createLinearGradient(cabX, 27, cabX + cabW, 106);
    cabG.addColorStop(0, '#f87171');
    cabG.addColorStop(0.28, '#dc2626');
    cabG.addColorStop(0.8, '#b91c1c');
    cabG.addColorStop(1, '#7f1d1d');
    ctx.fillStyle = cabG;
    roundRect(ctx, cabX, 27, cabW, 78, 7.5);
    ctx.fill();

    ctx.save();
    roundRect(ctx, cabX, 27, cabW, 78, 7.5);
    ctx.clip();
    // Petrol Ofisi warm gold tractor belt stripe
    ctx.fillStyle = '#f5b841';
    ctx.fillRect(cabX, 67, cabW, 4.5);
    ctx.restore();

    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.75;
    roundRect(ctx, cabX, 27, cabW, 78, 7.5);
    ctx.stroke();

    // Amber safety beacon on cab roof
    ctx.fillStyle = '#fbbf24';
    roundRect(ctx, cx - 7, 23, 14, 5, 2);
    ctx.fill();
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.1;
    ctx.stroke();

    drawObliqueGlass(ctx, cx, 38, 63, 46, 50, { wipers: true });
    drawFrontGrille(ctx, cx, 74, 32, 16, { chromeRim: true, slats: 4 });

    // Heavy front bumper + headlights + TR plate
    ctx.fillStyle = '#1e293b';
    roundRect(ctx, cabX - 1, 93, cabW + 2, 12, 3);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    drawHeadlightPair(ctx, cx, 95.5, 21.5, 10, 6.2, 'halogen');
    drawTurkishPlate(ctx, cx, 99, 17, 5.4, '34');
  } else {
    // Rear view: gleaming circular/oval brushed-steel fuel tank dome with crimson/gold bands, ladder & hazard stripes!
    // Dark steel trailer cradle frame underneath tank
    ctx.fillStyle = '#334155';
    roundRect(ctx, cx - 32, 68, 64, 36, 4);
    ctx.fill();
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Top catwalk guard rails & hatch
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(cx - 18, 9, 36, 9);
    ctx.fillStyle = '#475569';
    roundRect(ctx, cx - 9, 8, 18, 6, 2);
    ctx.fill();
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // Gleaming brushed-steel cylindrical tank rear dome (elliptical barrel cross-section!)
    const tankRX = 31;
    const tankRY = 34;
    const tankCY = 52;
    const domeG = ctx.createRadialGradient(cx - 10, tankCY - 12, 4, cx, tankCY, tankRY * 1.15);
    domeG.addColorStop(0, '#ffffff');
    domeG.addColorStop(0.32, '#e2e8f0');
    domeG.addColorStop(0.68, '#94a3b8');
    domeG.addColorStop(1, '#475569');
    ctx.fillStyle = domeG;
    ctx.beginPath();
    ctx.ellipse(cx, tankCY, tankRX, tankRY, 0, 0, Math.PI * 2);
    ctx.fill();

    // Clipped Petrol Ofisi crimson & warm gold horizontal bands curving across tank dome
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, tankCY, tankRX, tankRY, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(cx - tankRX, tankCY - 5, tankRX * 2, 11);
    ctx.fillStyle = '#f5b841';
    ctx.fillRect(cx - tankRX, tankCY + 6, tankRX * 2, 4.5);
    // Subtle inner bevel ring of domed steel end-cap
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(cx, tankCY, tankRX - 5, tankRY - 5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.75;
    ctx.beginPath();
    ctx.ellipse(cx, tankCY, tankRX, tankRY, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Chrome rear access ladder climbing right side of steel tank dome!
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.8;
    const lx = cx + 15;
    ctx.beginPath();
    ctx.moveTo(lx, 18);
    ctx.lineTo(lx, 88);
    ctx.moveTo(lx + 7.5, 18);
    ctx.lineTo(lx + 7.5, 88);
    for (let ry = 25; ry <= 83; ry += 8.5) {
      ctx.moveTo(lx, ry);
      ctx.lineTo(lx + 7.5, ry);
    }
    ctx.stroke();

    // Red/white diagonal hazard stripe bar & ADR orange fuel placard
    ctx.save();
    roundRect(ctx, cx - 28, 86, 56, 7.5, 1.5);
    ctx.fillStyle = '#f8fafc';
    ctx.fill();
    ctx.clip();
    ctx.fillStyle = '#dc2626';
    for (let sx = cx - 34; sx < cx + 34; sx += 9) {
      ctx.beginPath();
      ctx.moveTo(sx, 86);
      ctx.lineTo(sx + 4.5, 86);
      ctx.lineTo(sx + 1, 93.5);
      ctx.lineTo(sx - 3.5, 93.5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1.1;
    roundRect(ctx, cx - 28, 86, 56, 7.5, 1.5);
    ctx.stroke();

    // Orange ADR fuel placard on lower-left tank skirt
    ctx.fillStyle = '#f97316';
    roundRect(ctx, cx - 18, 69, 13, 9.5, 1.5);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 18, 73.8);
    ctx.lineTo(cx - 5, 73.8);
    ctx.stroke();

    // Heavy rear bumper + ruby taillights + TR plate
    ctx.fillStyle = '#1e293b';
    roundRect(ctx, cx - 33, 95, 66, 11, 2.5);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    drawTaillightPair(ctx, cx, 97.5, 24.5, 10.5, 5.8, 'standard');
    drawTurkishPlate(ctx, cx, 100.5, 17, 5.4, '34');
  }
}

/** 22. Luxury Intercity Turkish Tour Coach Bus (`car_bus`, LARGE) */
function drawTourBusDir(ctx: CanvasRenderingContext2D, w: number, h: number, dir: FacingDir): void {
  const cx = w / 2;
  const bw = 62;
  const bx = cx - bw / 2;

  drawGroundShadow(ctx, cx, h - 12, 35, 12, 0.38);
  drawFrontBackTires(ctx, cx, 97, 22.5, 12, 16, { dual: dir === 'back' });
  if (dir === 'back') drawExhaustTips(ctx, cx, 109, 17, 'dual');

  // Extended rabbit-ear coach wing mirrors on front
  if (dir === 'front') {
    ctx.save();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2.2;
    for (const side of [-1, 1] as const) {
      const sx = cx + side * (bw / 2 - 1);
      ctx.beginPath();
      ctx.moveTo(sx, 36);
      ctx.lineTo(sx + side * 7.5, 38);
      ctx.lineTo(sx + side * 7.5, 50);
      ctx.stroke();
      ctx.fillStyle = '#1e293b';
      roundRect(ctx, sx + (side < 0 ? -9.5 : 5.5), 46, 4.2, 10, 1.5);
      ctx.fill();
    }
    ctx.restore();
  }

  // Tall streamlined coach body (pearl white upper + deep navy lower skirt)
  const bodyG = ctx.createLinearGradient(0, 10, 0, 106);
  bodyG.addColorStop(0, '#ffffff');
  bodyG.addColorStop(0.55, '#f8fafc');
  bodyG.addColorStop(0.78, '#e2e8f0');
  bodyG.addColorStop(0.79, '#0f2547');
  bodyG.addColorStop(1, '#09172e');
  ctx.fillStyle = bodyG;
  roundRect(ctx, bx, 10, bw, 96, 9);
  ctx.fill();

  ctx.save();
  roundRect(ctx, bx, 10, bw, 96, 9);
  ctx.clip();
  // Sweeping crimson & warm gold coach stripes
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(bx, 76, bw, 6.2);
  ctx.fillStyle = '#f5b841';
  ctx.fillRect(bx, 82.2, bw, 2.6);
  ctx.restore();

  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.75;
  roundRect(ctx, bx, 10, bw, 96, 9);
  ctx.stroke();

  // Dual rooftop AC pods!
  drawRoofAcPod(ctx, cx, 13, 30, 8.5);
  drawRoofAcPod(ctx, cx, 23.5, 26, 7.5);

  if (dir === 'front') {
    // Huge curved panoramic tinted coach windshield + big wipers
    drawObliqueGlass(ctx, cx, 35, 73, 52, 56, { darkTint: true, wipers: true });
    // Warm amber destination display strip inside upper windshield
    ctx.fillStyle = '#0f172a';
    roundRect(ctx, cx - 18, 37.5, 36, 5.5, 1.5);
    ctx.fill();
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(cx - 13, 39.5, 26, 1.6);

    // Coach headlights & deep navy front bumper
    drawHeadlightPair(ctx, cx, 88, 22, 11, 5.5, 'led');
    drawFrontGrille(ctx, cx, 89.5, 18, 5, { chromeRim: true, slats: 1 });
    drawTurkishPlate(ctx, cx, 99, 17, 5.4, '34');
  } else {
    // High panoramic rear coach glass
    drawObliqueGlass(ctx, cx, 35, 53, 50, 52, { darkTint: true, defroster: true });

    // Engine bay service louvers on rear deck
    ctx.strokeStyle = 'rgba(71, 85, 105, 0.45)';
    ctx.lineWidth = 1.2;
    for (let ly = 59; ly <= 71; ly += 3.5) {
      ctx.beginPath();
      ctx.moveTo(cx - 16, ly);
      ctx.lineTo(cx + 16, ly);
      ctx.stroke();
    }

    drawTaillightPair(ctx, cx, 67, 25, 6.2, 22, 'vertical');
    drawTurkishPlate(ctx, cx, 94.5, 17, 5.4, '34');
  }
}

// ============================================================================
// 4. REGISTRY & PUBLIC API
// ============================================================================

interface VehicleDirSpec {
  large?: boolean;
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number, dir: FacingDir) => void;
}

const VEHICLE_SPECS: Record<string, VehicleDirSpec> = {
  // 4 Sedans (matching textureGenerator.ts exact palettes)
  car_sedan_0: {
    draw: (ctx, w, h, dir) => drawSedanDir(ctx, w, h, dir, '#dc2626', '#fca5a5', '#991b1b', '34'),
  },
  car_sedan_1: {
    draw: (ctx, w, h, dir) => drawSedanDir(ctx, w, h, dir, '#2563eb', '#93c5fd', '#1e40af', '06'),
  },
  car_sedan_2: {
    draw: (ctx, w, h, dir) => drawSedanDir(ctx, w, h, dir, '#e2e8f0', '#ffffff', '#94a3b8', '35'),
  },
  car_sedan_3: {
    draw: (ctx, w, h, dir) => drawSedanDir(ctx, w, h, dir, '#0d9488', '#5eead4', '#115e59', '34'),
  },

  // 3 SUVs (matching textureGenerator.ts exact palettes)
  car_suv_0: {
    draw: (ctx, w, h, dir) => drawSuvDir(ctx, w, h, dir, '#1e3a5f', '#60a5fa', '#0f1f38', '34'),
  },
  car_suv_1: {
    draw: (ctx, w, h, dir) => drawSuvDir(ctx, w, h, dir, '#15803d', '#4ade80', '#14532d', '06'),
  },
  car_suv_2: {
    draw: (ctx, w, h, dir) => drawSuvDir(ctx, w, h, dir, '#b45309', '#fbbf24', '#78350f', '35'),
  },

  // 2 Turkish Minibuses
  car_minibus_0: {
    draw: (ctx, w, h, dir) => drawMinibusDir(ctx, w, h, dir, '#f8fafc', '#dc2626'),
  },
  car_minibus_1: {
    draw: (ctx, w, h, dir) => drawMinibusDir(ctx, w, h, dir, '#f1f5f9', '#2563eb'),
  },

  // VIP, Taxis, Courier, Delivery Van, Influencer, Emergency Vehicles
  car_vip: { draw: drawVipDir },
  veh_taxi: { draw: drawTaxiDir },
  car_taxi: { draw: drawTaxiDir },
  veh_courier: { draw: drawCourierDir },
  car_van: { draw: drawPanelVanDir },
  veh_influencer: { draw: drawInfluencerDir },
  veh_ambulance: { draw: drawAmbulanceDir },
  veh_police: { draw: drawPoliceDir },

  // Heavy Large Commercial Vehicles
  tanker_truck: { large: true, draw: drawTankerDir },
  car_bus: { large: true, draw: drawTourBusDir },
  car_truck: { large: true, draw: drawHeavyTruckDir },

  // 2 Electric Vehicles
  car_ev_0: {
    draw: (ctx, w, h, dir) => drawEvDir(ctx, w, h, dir, '#e2e8f0', '#ffffff', '#0ea5e9', '34'),
  },
  car_ev_1: {
    draw: (ctx, w, h, dir) => drawEvDir(ctx, w, h, dir, '#334155', '#64748b', '#10b981', '06'),
  },

  // 8 Rare / Expansion Vehicles from v19ExpansionTextures.ts
  veh_camper: { large: true, draw: drawCamperDir },
  veh_beetle: { draw: drawBeetleDir },
  veh_supercar: { draw: drawSupercarDir },
  veh_rally: { draw: drawRallyDir },
  veh_limousine: { large: true, draw: drawLimousineDir },
  veh_motorcycle: { draw: drawMotorcycleDir },
  veh_supply_truck: { large: true, draw: drawSupplyTruckDir },
  veh_classic_club: { draw: drawClassicClubDir },
};

export function generateDirectionalVehicleTextures(scene: Phaser.Scene): void {
  for (const key of DIRECTIONAL_VEHICLE_KEYS) {
    const spec = VEHICLE_SPECS[key];
    if (!spec) continue;
    const w = spec.large ? DIR_VEH_LARGE_W : DIR_VEH_W;
    const h = spec.large ? DIR_VEH_LARGE_H : DIR_VEH_H;
    makeCanvasTexture(scene, `${key}_front`, w, h, (ctx, cw, ch) => spec.draw(ctx, cw, ch, 'front'));
    makeCanvasTexture(scene, `${key}_back`, w, h, (ctx, cw, ch) => spec.draw(ctx, cw, ch, 'back'));
  }
}

export function hasDirectionalVehicleTextures(scene: Phaser.Scene, baseKey: string): boolean {
  return scene.textures.exists(`${baseKey}_front`) && scene.textures.exists(`${baseKey}_back`);
}
