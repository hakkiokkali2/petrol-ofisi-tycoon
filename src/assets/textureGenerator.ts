import Phaser from 'phaser';

/**
 * Procedural 2.5D Front-Facing Oblique Diorama sprite generator (~40 deg elevation).
 * Warm storybook/cozy tycoon style with crisp warm ink outlines, sunlit top-left
 * highlights, shaded undersides, and soft grounded contact shadows.
 * All vehicles face +X (East / Right) with origin (0.5, 0.5) centered on body mass.
 */

const INK_WARM = '#2b241d';
const INK_SLATE = '#1e293b';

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

/** Soft layered ground contact shadow ellipse beneath vehicles, characters, and trees */
function drawGroundShadow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  alpha = 0.34
): void {
  ctx.save();
  ctx.fillStyle = `rgba(22, 26, 36, ${(alpha * 0.55).toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(cx + 1.5, cy + 1, rx * 1.05, ry * 1.15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgba(18, 22, 32, ${alpha.toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx * 0.88, ry * 0.78, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Sculpted 2.5D side-profile wheel with dark rubber tire, arch recess, and alloy rim */
function drawSideWheel(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  rimTint = '#e2e8f0',
  spokes = 5
): void {
  ctx.save();
  // Recessed wheel-well shadow arc behind upper tire
  ctx.fillStyle = '#141821';
  ctx.beginPath();
  ctx.arc(cx, cy - 0.8, r + 2.3, Math.PI * 1.02, Math.PI * 1.98);
  ctx.closePath();
  ctx.fill();

  // Tire rubber body (slightly flattened at ground contact)
  const tireGrad = ctx.createRadialGradient(cx - r * 0.25, cy - r * 0.3, r * 0.15, cx, cy, r);
  tireGrad.addColorStop(0, '#374151');
  tireGrad.addColorStop(0.55, '#1f242d');
  tireGrad.addColorStop(1, '#11141a');
  ctx.fillStyle = tireGrad;
  ctx.beginPath();
  ctx.ellipse(cx, cy, r, r * 0.96, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.3;
  ctx.stroke();

  // Subtle tire sidewall highlight arc
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.78, Math.PI * 1.15, Math.PI * 1.75);
  ctx.stroke();

  // Metallic alloy rim
  const rimR = r * 0.56;
  const rimGrad = ctx.createLinearGradient(cx - rimR, cy - rimR, cx + rimR, cy + rimR);
  rimGrad.addColorStop(0, '#ffffff');
  rimGrad.addColorStop(0.45, rimTint);
  rimGrad.addColorStop(1, '#64748b');
  ctx.fillStyle = rimGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, rimR, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 0.9;
  ctx.stroke();

  // Alloy spokes
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = Math.max(0.8, r * 0.11);
  for (let i = 0; i < spokes; i++) {
    const a = (i * Math.PI * 2) / spokes - Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (rimR * 0.25), cy + Math.sin(a) * (rimR * 0.25));
    ctx.lineTo(cx + Math.cos(a) * (rimR * 0.86), cy + Math.sin(a) * (rimR * 0.86));
    ctx.stroke();
  }

  // Center lug cap
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.arc(cx, cy, Math.max(1.4, r * 0.2), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(cx - 0.5, cy - 0.5, Math.max(0.7, r * 0.08), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Glossy 2.5D cabin window with sunlit sky reflection and subtle interior depth */
function fillCabinGlass(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  tracePath: () => void,
  darkTint = false
): void {
  ctx.save();
  tracePath();
  const g = ctx.createLinearGradient(x, y, x + w * 0.35, y + h);
  if (darkTint) {
    g.addColorStop(0, '#47688a');
    g.addColorStop(0.35, '#1e354d');
    g.addColorStop(1, '#0f1c2e');
  } else {
    g.addColorStop(0, '#bae6fd');
    g.addColorStop(0.28, '#5a99c4');
    g.addColorStop(0.7, '#274d73');
    g.addColorStop(1, '#152a45');
  }
  ctx.fillStyle = g;
  ctx.fill();

  // Clip diagonal sky specular streaks inside the glass
  ctx.clip();
  ctx.fillStyle = darkTint ? 'rgba(224, 242, 254, 0.24)' : 'rgba(255, 255, 255, 0.38)';
  ctx.beginPath();
  ctx.moveTo(x + w * 0.14, y - 2);
  ctx.lineTo(x + w * 0.32, y - 2);
  ctx.lineTo(x + w * 0.12, y + h + 2);
  ctx.lineTo(x - w * 0.04, y + h + 2);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = darkTint ? 'rgba(224, 242, 254, 0.14)' : 'rgba(255, 255, 255, 0.22)';
  ctx.beginPath();
  ctx.moveTo(x + w * 0.44, y - 2);
  ctx.lineTo(x + w * 0.54, y - 2);
  ctx.lineTo(x + w * 0.36, y + h + 2);
  ctx.lineTo(x + w * 0.26, y + h + 2);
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

/** Warm front headlight lens (right nose) */
function drawHeadlight(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  led = false
): void {
  ctx.save();
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  if (led) {
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.6, '#e0f2fe');
    g.addColorStop(1, '#93c5fd');
  } else {
    g.addColorStop(0, '#fffbeb');
    g.addColorStop(0.55, '#fef08a');
    g.addColorStop(1, '#f59e0b');
  }
  ctx.fillStyle = g;
  roundRect(ctx, x, y, w, h, Math.min(w, h) * 0.4);
  ctx.fill();
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.1;
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x + w * 0.38, y + h * 0.35, Math.max(0.9, Math.min(w, h) * 0.18), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Ruby rear taillight lens (left tail) */
function drawTaillight(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  ctx.save();
  ctx.fillStyle = '#dc2626';
  roundRect(ctx, x, y, w, h, Math.min(w, h) * 0.35);
  ctx.fill();
  // Warm amber turn indicator upper sliver
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(x + 0.8, y + 0.9, Math.max(1.5, w - 1.6), Math.max(1.5, h * 0.28));
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.05;
  roundRect(ctx, x, y, w, h, Math.min(w, h) * 0.35);
  ctx.stroke();
  ctx.restore();
}

/** Raised 2.5D emergency lightbar on roof stanchions */
function drawRoofLightbar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  roofY: number,
  barW: number,
  leftColor: string,
  rightColor: string
): void {
  ctx.save();
  // Small mounting feet
  ctx.fillStyle = '#334155';
  ctx.fillRect(cx - barW * 0.36, roofY - 2, 2.6, 3);
  ctx.fillRect(cx + barW * 0.36 - 2.6, roofY - 2, 2.6, 3);

  const bx = cx - barW / 2;
  const by = roofY - 7.5;
  const bh = 6;
  // Base housing
  ctx.fillStyle = '#1e293b';
  roundRect(ctx, bx, by, barW, bh, 2.5);
  ctx.fill();

  // Left & right colored lenses + crisp white center
  ctx.fillStyle = leftColor;
  roundRect(ctx, bx + 1, by + 0.9, barW * 0.38, bh - 1.8, 1.8);
  ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(cx - barW * 0.14, by + 0.9, barW * 0.28, bh - 1.8);
  ctx.fillStyle = rightColor;
  roundRect(ctx, bx + barW * 0.62 - 1, by + 0.9, barW * 0.38, bh - 1.8, 1.8);
  ctx.fill();

  // Top specular glint
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.fillRect(bx + 2, by + 1.3, barW - 4, 1.2);

  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.1;
  roundRect(ctx, bx, by, barW, bh, 2.5);
  ctx.stroke();
  ctx.restore();
}

/** 1. Cozy 2.5D 3/4 Side-Profile Sedan (facing +X) */
function drawSedan(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  body: string,
  highlight: string,
  shade: string
): void {
  drawGroundShadow(ctx, w * 0.5, h - 10.5, w * 0.43, 7.2, 0.34);

  // Far-side rear/front wheel hint peeking softly under chassis
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.ellipse(27, h - 15.5, 7, 3.2, 0, 0, Math.PI * 2);
  ctx.ellipse(w - 28, h - 15.5, 7, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Main sculpted 3/4 sedan body silhouette
  const bodyGrad = ctx.createLinearGradient(0, 14, 0, h - 15);
  bodyGrad.addColorStop(0, highlight);
  bodyGrad.addColorStop(0.28, body);
  bodyGrad.addColorStop(0.75, body);
  bodyGrad.addColorStop(1, shade);

  const traceBody = () => {
    ctx.beginPath();
    // Rear bumper bottom-left
    ctx.moveTo(11, 46);
    ctx.quadraticCurveTo(8.5, 43, 9.5, 36);
    // Trunk deck
    ctx.quadraticCurveTo(10.5, 30, 17, 29);
    ctx.lineTo(25, 28.5);
    // Rear C-pillar sloping up to cabin roof
    ctx.quadraticCurveTo(32, 16, 42, 14.5);
    // Slightly arched roof top
    ctx.lineTo(68, 14.5);
    // Front A-pillar & windshield slope
    ctx.quadraticCurveTo(79, 15.5, 86, 27.5);
    // Sleek sculpted hood curving to front nose
    ctx.quadraticCurveTo(102, 28.5, 106.5, 34.5);
    ctx.quadraticCurveTo(108.5, 40, 106, 46.5);
    // Rocker / underbody line
    ctx.lineTo(13, 47.5);
    ctx.closePath();
  };

  ctx.fillStyle = bodyGrad;
  traceBody();
  ctx.fill();

  // 3/4 Oblique top roof & sunlit hood top sheen (gives 40-deg diorama elevation!)
  ctx.save();
  traceBody();
  ctx.clip();

  // Roof top specular plane
  ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
  ctx.beginPath();
  ctx.moveTo(39, 14.5);
  ctx.lineTo(69, 14.5);
  ctx.lineTo(72, 19);
  ctx.lineTo(36, 19);
  ctx.closePath();
  ctx.fill();

  // Sunlit hood top ridge & shoulder crease
  ctx.fillStyle = 'rgba(255, 255, 255, 0.26)';
  ctx.beginPath();
  ctx.moveTo(14, 30.5);
  ctx.lineTo(104, 31);
  ctx.lineTo(104, 34);
  ctx.lineTo(14, 33.5);
  ctx.closePath();
  ctx.fill();

  // Lower rocker shaded skirt
  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  ctx.fillRect(9, 43.5, w - 18, 5);
  ctx.restore();

  // Crisp warm ink outer contour
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.6;
  traceBody();
  ctx.stroke();

  // Side greenhouse windows (rear + front passenger) & oblique front windshield edge
  fillCabinGlass(ctx, 29, 17, 56, 14, () => {
    ctx.beginPath();
    ctx.moveTo(31, 28.5);
    ctx.quadraticCurveTo(37, 19, 44, 18.2);
    ctx.lineTo(67, 18.2);
    ctx.quadraticCurveTo(75, 19, 82, 28.5);
    ctx.closePath();
  });

  // B-pillar divider & rear quarter pillar
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(56, 18.2);
  ctx.lineTo(54.5, 28.6);
  ctx.stroke();
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(39, 19.6);
  ctx.lineTo(37.5, 28.5);
  ctx.stroke();

  // Front 3/4 oblique windshield wrap hint at right A-pillar
  ctx.fillStyle = 'rgba(186, 230, 253, 0.55)';
  ctx.beginPath();
  ctx.moveTo(69, 16.5);
  ctx.quadraticCurveTo(78, 17.5, 84.5, 27.5);
  ctx.lineTo(81.5, 28);
  ctx.quadraticCurveTo(75.5, 19, 68, 18);
  ctx.closePath();
  ctx.fill();

  // Sculpted side door seams & chrome door handles
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.34)';
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  ctx.moveTo(54.5, 29.5);
  ctx.lineTo(53.5, 44);
  ctx.moveTo(77, 29.5);
  ctx.lineTo(76, 44);
  ctx.stroke();

  // Chrome handles
  ctx.fillStyle = '#e2e8f0';
  roundRect(ctx, 43, 33, 5.5, 2.2, 1);
  ctx.fill();
  roundRect(ctx, 62, 33, 5.5, 2.2, 1);
  ctx.fill();

  // Side wing mirror
  ctx.fillStyle = body;
  roundRect(ctx, 74.5, 26.5, 5.2, 3.6, 1.4);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // Front chrome/dark bumper trim & subtle grille slats
  ctx.fillStyle = '#334155';
  roundRect(ctx, 102.5, 39.5, 5, 6.2, 2);
  ctx.fill();
  ctx.fillStyle = '#334155';
  roundRect(ctx, 8.8, 40.5, 4.5, 5.2, 1.8);
  ctx.fill();

  // Headlight (right) & Taillight (left)
  drawHeadlight(ctx, 98.5, 32.5, 7.2, 5.2);
  drawTaillight(ctx, 9.5, 32.5, 5.2, 5.8);

  // Two detailed alloy wheels
  drawSideWheel(ctx, 29, 47.5, 9.4, '#f1f5f9', 5);
  drawSideWheel(ctx, 86.5, 47.5, 9.4, '#f1f5f9', 5);
}

/** 2. Cozy 2.5D 3/4 Side-Profile Rugged SUV (facing +X) */
function drawSuv(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  body: string,
  accent: string,
  shade: string
): void {
  drawGroundShadow(ctx, w * 0.5, h - 10, w * 0.44, 7.8, 0.36);

  // Far-side tire hint
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.ellipse(29, h - 16, 8, 3.4, 0, 0, Math.PI * 2);
  ctx.ellipse(w - 30, h - 16, 8, 3.4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Silver roof luggage rails (visible on top!)
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(22, 12.5);
  ctx.lineTo(74, 12.5);
  ctx.stroke();
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1;
  ctx.strokeRect(23, 11.4, 50, 2.2);

  // Main boxy SUV silhouette
  const bodyGrad = ctx.createLinearGradient(0, 12, 0, h - 14);
  bodyGrad.addColorStop(0, accent);
  bodyGrad.addColorStop(0.28, body);
  bodyGrad.addColorStop(0.76, body);
  bodyGrad.addColorStop(1, shade);

  const traceBody = () => {
    ctx.beginPath();
    ctx.moveTo(11, 51);
    ctx.quadraticCurveTo(9, 46, 10, 34);
    ctx.lineTo(13, 18.5);
    ctx.quadraticCurveTo(15, 14, 21, 14);
    ctx.lineTo(75, 14);
    ctx.quadraticCurveTo(83, 14.5, 90, 28);
    // Tall muscular SUV hood
    ctx.lineTo(110, 29.5);
    ctx.quadraticCurveTo(116, 31.5, 116.5, 39);
    ctx.quadraticCurveTo(116.5, 48, 113, 51);
    ctx.lineTo(12, 51.5);
    ctx.closePath();
  };

  ctx.fillStyle = bodyGrad;
  traceBody();
  ctx.fill();

  // Oblique sunlit roof & lower protective charcoal cladding
  ctx.save();
  traceBody();
  ctx.clip();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.fillRect(16, 14, 64, 4.5);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.fillRect(12, 31, w - 22, 3);
  // Dark rugged rocker cladding
  ctx.fillStyle = '#27303f';
  ctx.fillRect(9, 45.5, w - 18, 7);
  ctx.restore();

  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.65;
  traceBody();
  ctx.stroke();

  // 3-pane SUV greenhouse windows (cargo + rear + front)
  fillCabinGlass(ctx, 16, 17, 72, 13.5, () => {
    ctx.beginPath();
    ctx.moveTo(17, 29.5);
    ctx.lineTo(19, 18.5);
    ctx.lineTo(74, 18.5);
    ctx.quadraticCurveTo(81, 19, 86, 29.5);
    ctx.closePath();
  });

  // Pillars
  ctx.strokeStyle = body;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(39, 18);
  ctx.lineTo(38, 30);
  ctx.moveTo(61, 18);
  ctx.lineTo(60, 30);
  ctx.stroke();
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(39, 18);
  ctx.lineTo(38, 30);
  ctx.moveTo(61, 18);
  ctx.lineTo(60, 30);
  ctx.stroke();

  // Side doors & silver handles
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.34)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(60, 30.5);
  ctx.lineTo(59.5, 45.5);
  ctx.moveTo(84, 30.5);
  ctx.lineTo(83, 45.5);
  ctx.stroke();
  ctx.fillStyle = '#cbd5e1';
  roundRect(ctx, 47, 34, 6, 2.4, 1);
  ctx.fill();
  roundRect(ctx, 68, 34, 6, 2.4, 1);
  ctx.fill();

  // Rugged side mirror
  ctx.fillStyle = '#334155';
  roundRect(ctx, 81, 27, 5.5, 4.2, 1.4);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1;
  ctx.stroke();

  // Front grille & silver skid plate
  ctx.fillStyle = '#1e293b';
  roundRect(ctx, 111.5, 38, 5, 11, 2);
  ctx.fill();
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(112, 47.5, 4.5, 2.5);

  // Rear spare-tire mount / bumper cap
  ctx.fillStyle = '#1f2937';
  roundRect(ctx, 7.5, 34, 4.5, 13, 2);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1;
  ctx.stroke();

  // Lights
  drawHeadlight(ctx, 108, 32.5, 7.5, 5.5);
  drawTaillight(ctx, 10.5, 31.5, 4.8, 7.5);

  // Flared dark wheel arches + chunky SUV wheels
  drawSideWheel(ctx, 31, 51, 10.6, '#e2e8f0', 6);
  drawSideWheel(ctx, 94.5, 51, 10.6, '#e2e8f0', 6);
}

/** 3. Cozy 2.5D 3/4 Side-Profile Minibus / Dolmus Shuttle (facing +X) */
function drawMinibus(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  body: string,
  stripe: string
): void {
  drawGroundShadow(ctx, w * 0.5, h - 9.5, w * 0.45, 7.8, 0.36);

  // Rooftop AC unit
  ctx.fillStyle = '#e2e8f0';
  roundRect(ctx, 48, 8.5, 34, 7, 3);
  ctx.fill();
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.25;
  ctx.stroke();
  ctx.fillStyle = '#64748b';
  ctx.fillRect(54, 11, 8, 2);
  ctx.fillRect(68, 11, 8, 2);

  const bodyGrad = ctx.createLinearGradient(0, 14, 0, h - 14);
  bodyGrad.addColorStop(0, '#ffffff');
  bodyGrad.addColorStop(0.25, body);
  bodyGrad.addColorStop(0.8, '#d5dde8');
  bodyGrad.addColorStop(1, '#94a3b8');

  const traceBody = () => {
    ctx.beginPath();
    ctx.moveTo(10, 53);
    ctx.lineTo(10, 20);
    ctx.quadraticCurveTo(10.5, 14, 17, 14);
    ctx.lineTo(104, 14);
    ctx.quadraticCurveTo(114, 14.5, 121, 29);
    ctx.quadraticCurveTo(131, 31, 132.5, 40);
    ctx.lineTo(132.5, 51.5);
    ctx.quadraticCurveTo(132, 54, 128, 54);
    ctx.lineTo(13, 54);
    ctx.closePath();
  };

  ctx.fillStyle = bodyGrad;
  traceBody();
  ctx.fill();

  ctx.save();
  traceBody();
  ctx.clip();
  // Sunlit oblique roof strip
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.fillRect(12, 14, 96, 4.2);

  // Bold Turkish minibus livery stripe along flank
  ctx.fillStyle = stripe;
  ctx.fillRect(10, 37.5, w - 20, 5.2);
  ctx.fillStyle = '#f5b841';
  ctx.fillRect(10, 42.7, w - 20, 2);

  // Lower rocker bumper trim
  ctx.fillStyle = '#334155';
  ctx.fillRect(9, 49.5, w - 18, 5);
  ctx.restore();

  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.6;
  traceBody();
  ctx.stroke();

  // Passenger windows + large sloped cab windshield
  fillCabinGlass(ctx, 16, 18.5, 104, 14.5, () => {
    ctx.beginPath();
    ctx.moveTo(16, 32);
    ctx.lineTo(16, 19.5);
    ctx.lineTo(104, 19.5);
    ctx.quadraticCurveTo(112, 20, 118, 32);
    ctx.closePath();
  });

  // Window mullions (3 passenger bays + cab door)
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2.6;
  for (const px of [40, 64, 88]) {
    ctx.beginPath();
    ctx.moveTo(px, 19.2);
    ctx.lineTo(px, 32.5);
    ctx.stroke();
  }
  // Sliding passenger door seam & handle
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.38)';
  ctx.lineWidth = 1.15;
  ctx.strokeRect(64, 19, 25, 31);
  ctx.fillStyle = '#1e293b';
  roundRect(ctx, 67, 35, 5.5, 2.2, 1);
  ctx.fill();

  // Tall van side mirror
  ctx.fillStyle = '#1e293b';
  roundRect(ctx, 111, 27, 4.5, 6.2, 1.4);
  ctx.fill();

  // Headlight & vertical taillight
  drawHeadlight(ctx, 124.5, 37, 7, 5.5);
  drawTaillight(ctx, 10.5, 34, 4.2, 9.5);

  // Wheels
  drawSideWheel(ctx, 32, 53.5, 10, '#e2e8f0', 5);
  drawSideWheel(ctx, 108, 53.5, 10, '#e2e8f0', 5);
}

/** 4. Prestige Obsidian & Warm Gold VIP Sports Car (facing +X) */
function drawVipSportsCar(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  drawGroundShadow(ctx, w * 0.5, h - 10.5, w * 0.45, 7, 0.38);

  // Rear aerodynamic spoiler wing on struts
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(14, 24, 3, 7);
  ctx.fillStyle = '#f5b841';
  ctx.beginPath();
  ctx.moveTo(9.5, 21.5);
  ctx.lineTo(22, 23);
  ctx.lineTo(20, 26);
  ctx.lineTo(9, 24.5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Sleek low-slung supercar profile
  const bodyGrad = ctx.createLinearGradient(0, 17, 0, h - 15);
  bodyGrad.addColorStop(0, '#475569');
  bodyGrad.addColorStop(0.28, '#1e293b');
  bodyGrad.addColorStop(0.75, '#0f172a');
  bodyGrad.addColorStop(1, '#060a12');

  const traceBody = () => {
    ctx.beginPath();
    ctx.moveTo(11, 47.5);
    ctx.quadraticCurveTo(9, 42, 11.5, 33.5);
    ctx.lineTo(22, 29.5);
    // Fastback greenhouse sweep
    ctx.quadraticCurveTo(36, 17, 54, 17);
    ctx.lineTo(72, 17.5);
    ctx.quadraticCurveTo(85, 19.5, 92, 29);
    // Low aggressive nose
    ctx.quadraticCurveTo(109, 30.5, 114.5, 37.5);
    ctx.quadraticCurveTo(116, 43, 113, 47.5);
    ctx.lineTo(12, 48.5);
    ctx.closePath();
  };

  ctx.fillStyle = bodyGrad;
  traceBody();
  ctx.fill();

  ctx.save();
  traceBody();
  ctx.clip();
  // Specular metallic ridge
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.fillRect(14, 31.5, w - 24, 2.5);
  // Warm gold VIP rocker skirt & top stripe accent
  ctx.fillStyle = '#f5b841';
  ctx.fillRect(10, 44.8, w - 20, 2.8);
  ctx.fillRect(46, 17, 26, 2.2);
  ctx.restore();

  ctx.strokeStyle = '#f5b841';
  ctx.lineWidth = 1.5;
  traceBody();
  ctx.stroke();

  // Swept dark tinted cockpit glass
  fillCabinGlass(
    ctx,
    30,
    19,
    60,
    12,
    () => {
      ctx.beginPath();
      ctx.moveTo(32, 29.5);
      ctx.quadraticCurveTo(44, 19.5, 58, 19.5);
      ctx.lineTo(72, 20);
      ctx.quadraticCurveTo(82, 21.5, 88, 29.5);
      ctx.closePath();
    },
    true
  );

  // Sculpted side aero intake scoop with gold rim
  ctx.fillStyle = '#090d16';
  ctx.beginPath();
  ctx.moveTo(46, 36);
  ctx.lineTo(59, 34);
  ctx.lineTo(57, 42);
  ctx.lineTo(44, 42);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#f5b841';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // Sharp LED headlight & crimson taillight
  drawHeadlight(ctx, 105, 34.5, 8.2, 4.4, true);
  drawTaillight(ctx, 10.5, 34.5, 5.5, 4.5);

  // Gold-rimmed multi-spoke supercar wheels
  drawSideWheel(ctx, 31, 48, 9.6, '#fde68a', 6);
  drawSideWheel(ctx, 93, 48, 9.6, '#fde68a', 6);
}

/** 5. Authentic Turkish Yellow Taxi (Sari Taksi, facing +X) */
function drawTurkishTaxiBody(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  drawGroundShadow(ctx, w * 0.5, h - 10, w * 0.43, 7.2, 0.34);

  // Roof TAKSİ illuminated sign box on black mount
  const signCx = w * 0.47;
  ctx.fillStyle = '#1e293b';
  roundRect(ctx, signCx - 11.5, 8.5, 23, 7.5, 2.2);
  ctx.fill();
  ctx.fillStyle = '#fffbeb';
  roundRect(ctx, signCx - 10, 9.6, 20, 5.2, 1.4);
  ctx.fill();
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(signCx - 10, 9.6, 2.8, 5.2);
  ctx.fillRect(signCx + 7.2, 9.6, 2.8, 5.2);
  ctx.fillStyle = '#0f172a';
  ctx.font = '900 4.3px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TAKSİ', signCx, 12.4);

  // Classic warm taxi yellow sedan body
  const bodyGrad = ctx.createLinearGradient(0, 15, 0, h - 14);
  bodyGrad.addColorStop(0, '#fef08a');
  bodyGrad.addColorStop(0.26, '#facc15');
  bodyGrad.addColorStop(0.74, '#eab308');
  bodyGrad.addColorStop(1, '#b45309');

  const scaleX = w / 116;
  const sx = (v: number) => v * scaleX;

  const traceBody = () => {
    ctx.beginPath();
    ctx.moveTo(sx(11), 47);
    ctx.quadraticCurveTo(sx(8.5), 43, sx(9.5), 36);
    ctx.quadraticCurveTo(sx(10.5), 30, sx(17), 29.5);
    ctx.lineTo(sx(25), 29);
    ctx.quadraticCurveTo(sx(32), 16.5, sx(42), 15.2);
    ctx.lineTo(sx(68), 15.2);
    ctx.quadraticCurveTo(sx(79), 16, sx(86), 28);
    ctx.quadraticCurveTo(sx(102), 29, sx(106.5), 35);
    ctx.quadraticCurveTo(sx(108.5), 40.5, sx(106), 47);
    ctx.lineTo(sx(13), 48);
    ctx.closePath();
  };

  ctx.fillStyle = bodyGrad;
  traceBody();
  ctx.fill();

  ctx.save();
  traceBody();
  ctx.clip();
  // Oblique sunlit roof highlight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.fillRect(sx(38), 15.2, sx(32), 3.8);

  // Iconic black & white checkered taxi strip along side doors
  const sq = 4;
  for (let x = sx(22), idx = 0; x < sx(92); x += sq, idx++) {
    ctx.fillStyle = idx % 2 === 0 ? '#111827' : '#ffffff';
    ctx.fillRect(x, 36.2, sq, 2.4);
    ctx.fillStyle = idx % 2 === 0 ? '#ffffff' : '#111827';
    ctx.fillRect(x, 38.6, sq, 2.4);
  }
  // Shaded rocker
  ctx.fillStyle = 'rgba(120, 53, 15, 0.28)';
  ctx.fillRect(sx(9), 44.2, w - 18, 4.5);
  ctx.restore();

  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.6;
  traceBody();
  ctx.stroke();

  // Windows
  fillCabinGlass(ctx, sx(30), 18, sx(55), 12.5, () => {
    ctx.beginPath();
    ctx.moveTo(sx(31), 29);
    ctx.quadraticCurveTo(sx(37), 19.5, sx(44), 19);
    ctx.lineTo(sx(67), 19);
    ctx.quadraticCurveTo(sx(75), 19.8, sx(82), 29);
    ctx.closePath();
  });

  // B-pillar
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 2.3;
  ctx.beginPath();
  ctx.moveTo(sx(56), 19);
  ctx.lineTo(sx(54.5), 29.2);
  ctx.stroke();

  // Door handles & mirror
  ctx.fillStyle = '#1e293b';
  roundRect(ctx, sx(44), 32.8, 5, 2, 1);
  ctx.fill();
  roundRect(ctx, sx(62), 32.8, 5, 2, 1);
  ctx.fill();
  ctx.fillStyle = '#eab308';
  roundRect(ctx, sx(74.5), 27, 5, 3.5, 1.3);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1;
  ctx.stroke();

  drawHeadlight(ctx, sx(98.5), 33, 7, 5.2);
  drawTaillight(ctx, sx(9.5), 33, 5, 5.6);

  drawSideWheel(ctx, sx(29), 48, 9.3, '#f1f5f9', 5);
  drawSideWheel(ctx, sx(86.5), 48, 9.3, '#f1f5f9', 5);
}

/** 6. Express Courier Box Van (White Cargo Box + Crimson Cab, facing +X) */
function drawCourierVan(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  drawGroundShadow(ctx, w * 0.5, h - 9.5, w * 0.44, 7.4, 0.35);

  // Rear tall white cargo box
  const boxGrad = ctx.createLinearGradient(0, 11, 0, 51);
  boxGrad.addColorStop(0, '#ffffff');
  boxGrad.addColorStop(0.25, '#f8fafc');
  boxGrad.addColorStop(0.82, '#e2e8f0');
  boxGrad.addColorStop(1, '#cbd5e1');
  ctx.fillStyle = boxGrad;
  roundRect(ctx, 10, 12, 74, 39, 4.5);
  ctx.fill();

  // Subtle vertical box panel ribs & bold crimson courier stripe
  ctx.save();
  roundRect(ctx, 10, 12, 74, 39, 4.5);
  ctx.clip();
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.2)';
  ctx.lineWidth = 1.2;
  for (let rx = 22; rx < 82; rx += 12) {
    ctx.beginPath();
    ctx.moveTo(rx, 13);
    ctx.lineTo(rx, 50);
    ctx.stroke();
  }
  // Crimson courier chevron/stripe
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(10, 34, 74, 6);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(10, 40, 74, 2.2);
  // Crisp express diamond emblem
  ctx.fillStyle = '#dc2626';
  roundRect(ctx, 26, 20, 34, 10, 3);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(32, 24, 22, 2.4);
  ctx.restore();

  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.6;
  roundRect(ctx, 10, 12, 74, 39, 4.5);
  ctx.stroke();

  // Front nimble crimson cab
  const cabGrad = ctx.createLinearGradient(0, 18, 0, 52);
  cabGrad.addColorStop(0, '#f87171');
  cabGrad.addColorStop(0.35, '#dc2626');
  cabGrad.addColorStop(1, '#991b1b');

  const traceCab = () => {
    ctx.beginPath();
    ctx.moveTo(84, 51);
    ctx.lineTo(84, 19);
    ctx.lineTo(101, 19);
    ctx.quadraticCurveTo(109, 20, 114, 32);
    ctx.quadraticCurveTo(119, 35, 119.5, 43);
    ctx.lineTo(118.5, 51);
    ctx.closePath();
  };

  ctx.fillStyle = cabGrad;
  traceCab();
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.6;
  traceCab();
  ctx.stroke();

  // Cab window
  fillCabinGlass(ctx, 88, 22, 24, 12.5, () => {
    ctx.beginPath();
    ctx.moveTo(88, 33.5);
    ctx.lineTo(88, 22.5);
    ctx.lineTo(100, 22.5);
    ctx.quadraticCurveTo(107, 23.5, 111.5, 33.5);
    ctx.closePath();
  });

  // Dark step bumper & mirror
  ctx.fillStyle = '#334155';
  roundRect(ctx, 114, 45.5, 6.5, 5.5, 2);
  ctx.fill();
  ctx.fillStyle = '#1e293b';
  roundRect(ctx, 104, 28, 4, 5.5, 1.2);
  ctx.fill();

  drawHeadlight(ctx, 113, 38.5, 6, 5);
  drawTaillight(ctx, 10.5, 39, 4, 8);

  drawSideWheel(ctx, 30, 51.5, 9.8, '#e2e8f0', 5);
  drawSideWheel(ctx, 100, 51.5, 9.8, '#e2e8f0', 5);
}

/** 7. Commercial White Delivery Panel Van (facing +X) */
function drawDeliveryVan(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  drawGroundShadow(ctx, w * 0.5, h - 9.5, w * 0.44, 7.4, 0.35);

  const bodyGrad = ctx.createLinearGradient(0, 13, 0, 52);
  bodyGrad.addColorStop(0, '#ffffff');
  bodyGrad.addColorStop(0.28, '#f8fafc');
  bodyGrad.addColorStop(0.78, '#e2e8f0');
  bodyGrad.addColorStop(1, '#cbd5e1');

  const traceBody = () => {
    ctx.beginPath();
    ctx.moveTo(10, 51);
    ctx.lineTo(10, 19);
    ctx.quadraticCurveTo(11, 13.5, 17, 13.5);
    ctx.lineTo(90, 13.5);
    ctx.quadraticCurveTo(99, 14.5, 106, 29);
    ctx.quadraticCurveTo(117, 31, 118.5, 40);
    ctx.lineTo(118.5, 50.5);
    ctx.quadraticCurveTo(118, 52.5, 114, 52.5);
    ctx.lineTo(12, 52.5);
    ctx.closePath();
  };

  ctx.fillStyle = bodyGrad;
  traceBody();
  ctx.fill();

  ctx.save();
  traceBody();
  ctx.clip();
  // Oblique roof specular top
  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.fillRect(14, 13.5, 78, 4);
  // Stamped horizontal panel crease & sliding door rail
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.36)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(14, 34);
  ctx.lineTo(80, 34);
  ctx.stroke();
  // Dark gray protective side rub strip & lower bumper trim
  ctx.fillStyle = '#475569';
  ctx.fillRect(9, 43.5, w - 18, 3.2);
  ctx.fillStyle = '#334155';
  ctx.fillRect(9, 48.5, w - 18, 4.5);
  ctx.restore();

  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.6;
  traceBody();
  ctx.stroke();

  // Rear cargo panel stamped indents (no rear passenger glass — true panel van!)
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.32)';
  ctx.lineWidth = 1.2;
  roundRect(ctx, 18, 19.5, 28, 13, 2.5);
  ctx.stroke();
  roundRect(ctx, 50, 19.5, 28, 13, 2.5);
  ctx.stroke();
  // Sliding door outline & handle
  ctx.strokeStyle = 'rgba(51, 65, 85, 0.36)';
  ctx.strokeRect(48, 18, 33, 30.5);
  ctx.fillStyle = '#1e293b';
  roundRect(ctx, 51, 35.5, 5.5, 2.2, 1);
  ctx.fill();

  // Forward cab window & sloped windshield
  fillCabinGlass(ctx, 84, 18.5, 22, 13.5, () => {
    ctx.beginPath();
    ctx.moveTo(85, 31.5);
    ctx.lineTo(85, 19);
    ctx.lineTo(94, 19);
    ctx.quadraticCurveTo(100, 20, 105, 31.5);
    ctx.closePath();
  });

  // Side mirror
  ctx.fillStyle = '#334155';
  roundRect(ctx, 98.5, 27, 4.5, 5.5, 1.3);
  ctx.fill();

  drawHeadlight(ctx, 111.5, 36.5, 6.5, 5.2);
  drawTaillight(ctx, 10.5, 33, 4.2, 9.5);

  drawSideWheel(ctx, 31, 51.5, 9.8, '#cbd5e1', 5);
  drawSideWheel(ctx, 98, 51.5, 9.8, '#cbd5e1', 5);
}

/** 8. Stylish Satin Coral/Plum Influencer Coupe with 360 Camera Rig (facing +X) */
function drawInfluencerCoupe(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  drawGroundShadow(ctx, w * 0.5, h - 10, w * 0.44, 7.2, 0.34);

  // Cute anodized roof-mounted 360 camera rig
  const camX = 59;
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(camX - 3, 18);
  ctx.lineTo(camX, 12);
  ctx.lineTo(camX + 3, 18);
  ctx.stroke();
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(camX, 10.2, 3.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(camX + 1.2, 10.2, 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(camX - 1.6, 9, 0.9, 0, Math.PI * 2);
  ctx.fill();

  // Satin rose-coral to warm plum metallic fastback body
  const bodyGrad = ctx.createLinearGradient(10, 16, w - 10, 49);
  bodyGrad.addColorStop(0, '#f9a8d4');
  bodyGrad.addColorStop(0.32, '#ec4899');
  bodyGrad.addColorStop(0.75, '#a855f7');
  bodyGrad.addColorStop(1, '#6b21a8');

  const traceBody = () => {
    ctx.beginPath();
    ctx.moveTo(11, 47.5);
    ctx.quadraticCurveTo(9, 42, 11, 34);
    ctx.lineTo(22, 30);
    ctx.quadraticCurveTo(36, 17.5, 53, 17);
    ctx.lineTo(73, 17.5);
    ctx.quadraticCurveTo(85, 19.5, 92, 29.5);
    ctx.quadraticCurveTo(109, 31, 114, 37.5);
    ctx.quadraticCurveTo(116, 43, 113, 47.5);
    ctx.lineTo(13, 48.5);
    ctx.closePath();
  };

  ctx.fillStyle = bodyGrad;
  traceBody();
  ctx.fill();

  ctx.save();
  traceBody();
  ctx.clip();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
  ctx.fillRect(42, 17, 34, 3.2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.fillRect(14, 32, w - 24, 2.5);
  ctx.fillStyle = 'rgba(59, 7, 100, 0.32)';
  ctx.fillRect(9, 44.5, w - 18, 4.5);
  ctx.restore();

  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.6;
  traceBody();
  ctx.stroke();

  // Subtle rear lip spoiler
  ctx.fillStyle = '#3b0764';
  roundRect(ctx, 10, 29, 7, 3.2, 1.2);
  ctx.fill();

  // Sleek coupe greenhouse
  fillCabinGlass(
    ctx,
    30,
    19.5,
    59,
    11.5,
    () => {
      ctx.beginPath();
      ctx.moveTo(32, 29.8);
      ctx.quadraticCurveTo(44, 19.8, 56, 19.8);
      ctx.lineTo(72, 20.2);
      ctx.quadraticCurveTo(82, 21.8, 88, 29.8);
      ctx.closePath();
    },
    true
  );

  // Side mirror & flush handle
  ctx.fillStyle = '#f472b6';
  roundRect(ctx, 79, 27.5, 5, 3.4, 1.3);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#f8fafc';
  roundRect(ctx, 60, 34.2, 5.5, 1.8, 0.9);
  ctx.fill();

  drawHeadlight(ctx, 105, 34.5, 7.8, 4.6, true);
  drawTaillight(ctx, 10.5, 34.5, 5.2, 4.8);

  drawSideWheel(ctx, 31, 48, 9.5, '#f8fafc', 6);
  drawSideWheel(ctx, 93, 48, 9.5, '#f8fafc', 6);
}

/** 9. Turkish 112 Emergency Ambulance Van (facing +X) */
function drawAmbulance(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  drawGroundShadow(ctx, w * 0.5, h - 9.5, w * 0.45, 7.8, 0.36);

  // Raised Red/White/Blue emergency roof lightbar above cab
  drawRoofLightbar(ctx, 102, 15.5, 18, '#ef4444', '#2563eb');
  // Rear small red beacon
  ctx.fillStyle = '#ef4444';
  roundRect(ctx, 14, 10.8, 7, 4.2, 1.5);
  ctx.fill();
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1;
  ctx.stroke();

  const bodyGrad = ctx.createLinearGradient(0, 14, 0, 54);
  bodyGrad.addColorStop(0, '#ffffff');
  bodyGrad.addColorStop(0.32, '#f8fafc');
  bodyGrad.addColorStop(0.82, '#e2e8f0');
  bodyGrad.addColorStop(1, '#cbd5e1');

  const traceBody = () => {
    ctx.beginPath();
    ctx.moveTo(10, 53);
    ctx.lineTo(10, 18);
    ctx.quadraticCurveTo(11, 14, 16, 14);
    ctx.lineTo(104, 14);
    ctx.quadraticCurveTo(113, 15, 119, 29);
    ctx.quadraticCurveTo(129, 31.5, 130.5, 40.5);
    ctx.lineTo(130.5, 52);
    ctx.quadraticCurveTo(130, 54, 126, 54);
    ctx.lineTo(13, 54);
    ctx.closePath();
  };

  ctx.fillStyle = bodyGrad;
  traceBody();
  ctx.fill();

  ctx.save();
  traceBody();
  ctx.clip();
  // Bold red emergency stripe along full flank
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(10, 38.5, w - 19, 5.5);
  ctx.fillStyle = '#991b1b';
  ctx.fillRect(10, 44, w - 19, 1.6);
  // Lower dark bumper trim
  ctx.fillStyle = '#334155';
  ctx.fillRect(9, 49.5, w - 18, 5);
  ctx.restore();

  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.6;
  traceBody();
  ctx.stroke();

  // Crisp red cross medical emblem on side medical box
  const ex = 49;
  const ey = 26.5;
  ctx.fillStyle = '#dc2626';
  roundRect(ctx, ex - 2.6, ey - 7.5, 5.2, 15, 1.2);
  ctx.fill();
  roundRect(ctx, ex - 7.5, ey - 2.6, 15, 5.2, 1.2);
  ctx.fill();

  // Small frosted side medical window
  fillCabinGlass(ctx, 20, 20, 18, 10, () => {
    roundRect(ctx, 20, 20.5, 17, 10, 2);
  });

  // Forward cab door window & windshield
  fillCabinGlass(ctx, 94, 18.5, 24, 14, () => {
    ctx.beginPath();
    ctx.moveTo(95, 32);
    ctx.lineTo(95, 19);
    ctx.lineTo(105, 19);
    ctx.quadraticCurveTo(112, 20, 117.5, 32);
    ctx.closePath();
  });

  // Side mirror & door seam
  ctx.fillStyle = '#1e293b';
  roundRect(ctx, 110, 27.5, 4.5, 5.5, 1.3);
  ctx.fill();
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.34)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(91, 15);
  ctx.lineTo(91, 49);
  ctx.stroke();

  drawHeadlight(ctx, 123, 37, 6.8, 5.2);
  drawTaillight(ctx, 10.5, 33, 4.2, 9.5);

  drawSideWheel(ctx, 32, 53.5, 10, '#e2e8f0', 5);
  drawSideWheel(ctx, 107, 53.5, 10, '#e2e8f0', 5);
}

/** 10. Turkish Traffic Police Cruiser (facing +X) */
function drawPoliceCruiser(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  drawGroundShadow(ctx, w * 0.5, h - 10, w * 0.44, 7.2, 0.35);

  // Raised Blue/White/Red police roof lightbar
  drawRoofLightbar(ctx, w * 0.48, 16, 17, '#2563eb', '#ef4444');

  const sx = (v: number) => (v * w) / 122;

  const traceBody = () => {
    ctx.beginPath();
    ctx.moveTo(sx(11), 48);
    ctx.quadraticCurveTo(sx(8.5), 44, sx(9.5), 37);
    ctx.quadraticCurveTo(sx(10.5), 31, sx(17.5), 30.2);
    ctx.lineTo(sx(26), 29.8);
    ctx.quadraticCurveTo(sx(33), 17, sx(44), 15.8);
    ctx.lineTo(sx(71), 15.8);
    ctx.quadraticCurveTo(sx(82), 16.5, sx(90), 28.8);
    ctx.quadraticCurveTo(sx(107), 29.8, sx(112), 36);
    ctx.quadraticCurveTo(sx(114), 41.5, sx(111.5), 48);
    ctx.lineTo(sx(13), 49);
    ctx.closePath();
  };

  // White cabin base
  ctx.fillStyle = '#f8fafc';
  traceBody();
  ctx.fill();

  ctx.save();
  traceBody();
  ctx.clip();
  // Iconic Turkish royal-blue police front/rear & lower livery
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(0, 31, sx(36), 20);
  ctx.fillRect(sx(84), 28, sx(40), 22);
  ctx.fillRect(0, 42.5, w, 8);

  // Crisp blue/white checkered police battenberg band along doors
  const sq = 4.2;
  for (let x = sx(22), idx = 0; x < sx(102); x += sq, idx++) {
    ctx.fillStyle = idx % 2 === 0 ? '#1d4ed8' : '#ffffff';
    ctx.fillRect(x, 36.8, sq, 2.5);
    ctx.fillStyle = idx % 2 === 0 ? '#ffffff' : '#1d4ed8';
    ctx.fillRect(x, 39.3, sq, 2.5);
  }
  // Roof highlight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.fillRect(sx(40), 15.8, sx(32), 3.2);
  ctx.restore();

  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.6;
  traceBody();
  ctx.stroke();

  // Windows
  fillCabinGlass(ctx, sx(31), 18.5, sx(57), 12.5, () => {
    ctx.beginPath();
    ctx.moveTo(sx(32), 29.8);
    ctx.quadraticCurveTo(sx(38), 20, sx(46), 19.5);
    ctx.lineTo(sx(70), 19.5);
    ctx.quadraticCurveTo(sx(79), 20.5, sx(86), 29.8);
    ctx.closePath();
  });

  // B-pillar
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(sx(58), 19.5);
  ctx.lineTo(sx(56.5), 30);
  ctx.stroke();

  // Side mirror & push bumper
  ctx.fillStyle = '#1d4ed8';
  roundRect(ctx, sx(78), 27.5, 5, 3.5, 1.3);
  ctx.fill();
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#1e293b';
  roundRect(ctx, sx(110), 39, 4.5, 8.5, 1.5);
  ctx.fill();

  drawHeadlight(ctx, sx(103), 33.5, 7, 5, true);
  drawTaillight(ctx, sx(9.5), 33.5, 5, 5.6);

  drawSideWheel(ctx, sx(30), 49, 9.5, '#cbd5e1', 5);
  drawSideWheel(ctx, sx(91), 49, 9.5, '#cbd5e1', 5);
}

/** 11. Gleaming Cylindrical Steel Fuel Tanker Semi-Truck (facing +X) */
function drawTankerTruck(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  drawGroundShadow(ctx, w * 0.5, h - 9.5, w * 0.47, 8.2, 0.38);

  // Heavy dark steel trailer chassis frame & fifth-wheel hitch
  ctx.fillStyle = '#334155';
  roundRect(ctx, 14, 49, w - 34, 8, 2.5);
  ctx.fill();
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.3;
  ctx.stroke();

  // Side valve/hose cabinet under tanker belly
  ctx.fillStyle = '#475569';
  roundRect(ctx, 72, 48, 32, 9.5, 2);
  ctx.fill();
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(76, 51, 6, 3.5);
  ctx.fillStyle = '#f5b841';
  ctx.fillRect(85, 51, 6, 3.5);

  // Top safety dome hatches & catwalk rail on tanker barrel
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(22, 13.5);
  ctx.lineTo(128, 13.5);
  ctx.stroke();
  for (const hx of [38, 74, 110]) {
    ctx.fillStyle = '#475569';
    roundRect(ctx, hx - 6, 11.5, 12, 5.5, 2);
    ctx.fill();
    ctx.strokeStyle = INK_SLATE;
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }

  // Gleaming cylindrical brushed-steel fuel tank barrel
  const tankGrad = ctx.createLinearGradient(0, 15, 0, 50);
  tankGrad.addColorStop(0, '#cbd5e1');
  tankGrad.addColorStop(0.22, '#ffffff');
  tankGrad.addColorStop(0.45, '#e2e8f0');
  tankGrad.addColorStop(0.78, '#94a3b8');
  tankGrad.addColorStop(1, '#475569');
  ctx.fillStyle = tankGrad;
  roundRect(ctx, 11, 15.5, 126, 34, 15);
  ctx.fill();

  // Petrol Ofisi crimson & warm gold tanker livery bands
  ctx.save();
  roundRect(ctx, 11, 15.5, 126, 34, 15);
  ctx.clip();
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(18, 28.5, 112, 8.5);
  ctx.fillStyle = '#f5b841';
  ctx.fillRect(18, 37, 112, 3.8);
  // Subtle metallic tank compartment baffle rings
  ctx.strokeStyle = 'rgba(51, 65, 85, 0.25)';
  ctx.lineWidth = 1.4;
  for (const bx of [54, 92]) {
    ctx.beginPath();
    ctx.moveTo(bx, 15.5);
    ctx.lineTo(bx, 49.5);
    ctx.stroke();
  }
  ctx.restore();

  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.65;
  roundRect(ctx, 11, 15.5, 126, 34, 15);
  ctx.stroke();

  // Rear red reflector & ladder rail
  drawTaillight(ctx, 10.5, 47, 4.2, 7.5);

  // Crimson European flat-nose tractor cab (right)
  const cabGrad = ctx.createLinearGradient(0, 14, 0, 56);
  cabGrad.addColorStop(0, '#f87171');
  cabGrad.addColorStop(0.28, '#dc2626');
  cabGrad.addColorStop(0.8, '#b91c1c');
  cabGrad.addColorStop(1, '#7f1d1d');

  const traceCab = () => {
    ctx.beginPath();
    ctx.moveTo(145, 56);
    ctx.lineTo(145, 19);
    ctx.quadraticCurveTo(146, 15, 152, 15);
    ctx.lineTo(181, 15);
    ctx.quadraticCurveTo(190, 16, 192.5, 29);
    ctx.lineTo(194, 52);
    ctx.quadraticCurveTo(193.5, 56, 189, 56);
    ctx.closePath();
  };

  ctx.fillStyle = cabGrad;
  traceCab();
  ctx.fill();

  ctx.save();
  traceCab();
  ctx.clip();
  // Gold tractor accent stripe
  ctx.fillStyle = '#f5b841';
  ctx.fillRect(145, 36.5, 50, 3.6);
  // Chrome front grille slats
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(187, 36, 8, 15);
  ctx.fillStyle = '#cbd5e1';
  for (let gy = 38.5; gy <= 48.5; gy += 3) {
    ctx.fillRect(188, gy, 6, 1.4);
  }
  ctx.restore();

  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.65;
  traceCab();
  ctx.stroke();

  // Amber safety beacon on cab roof
  ctx.fillStyle = '#fbbf24';
  roundRect(ctx, 164, 11.2, 8, 4.2, 1.8);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.05;
  ctx.stroke();

  // Cab window & tall windshield
  fillCabinGlass(ctx, 158, 19, 31, 14, () => {
    ctx.beginPath();
    ctx.moveTo(159, 32.5);
    ctx.lineTo(159, 19.5);
    ctx.lineTo(182, 19.5);
    ctx.quadraticCurveTo(187, 20.5, 189.5, 32.5);
    ctx.closePath();
  });

  // Heavy side mirror & chrome vertical exhaust stack behind cab
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(140.5, 14, 3.2, 34);
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1;
  ctx.strokeRect(140.5, 14, 3.2, 34);
  ctx.fillStyle = '#1e293b';
  roundRect(ctx, 180, 24, 4.2, 8.5, 1.2);
  ctx.fill();

  drawHeadlight(ctx, 187, 46, 6.5, 5.2);

  // Heavy multi-axle truck wheels (2 rear tanker axles, 1 drive axle, 1 front steering)
  drawSideWheel(ctx, 29, 57.5, 10.2, '#e2e8f0', 6);
  drawSideWheel(ctx, 52, 57.5, 10.2, '#e2e8f0', 6);
  drawSideWheel(ctx, 134, 57.5, 10.2, '#e2e8f0', 6);
  drawSideWheel(ctx, 174, 57.5, 10.2, '#e2e8f0', 6);
}

/** 12. Luxury Intercity Turkish Tour Coach Bus (facing +X) */
function drawTourBus(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  drawGroundShadow(ctx, w * 0.5, h - 9.5, w * 0.46, 7.8, 0.38);

  // Dual rooftop AC pods
  ctx.fillStyle = '#e2e8f0';
  roundRect(ctx, 32, 9, 30, 6.2, 2.6);
  ctx.fill();
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  roundRect(ctx, 90, 9, 26, 6.2, 2.6);
  ctx.fill();
  ctx.stroke();

  // Tall streamlined coach body
  const bodyGrad = ctx.createLinearGradient(0, 14, 0, 56);
  bodyGrad.addColorStop(0, '#ffffff');
  bodyGrad.addColorStop(0.3, '#f8fafc');
  bodyGrad.addColorStop(0.68, '#e2e8f0');
  bodyGrad.addColorStop(1, '#1e3a5f');

  const traceBody = () => {
    ctx.beginPath();
    ctx.moveTo(10, 53.5);
    ctx.lineTo(10, 18.5);
    ctx.quadraticCurveTo(10.5, 14, 17, 14);
    ctx.lineTo(132, 14);
    ctx.quadraticCurveTo(143, 15, 145.5, 29);
    ctx.lineTo(146, 51);
    ctx.quadraticCurveTo(145.5, 54.5, 140, 54.5);
    ctx.lineTo(14, 54.5);
    ctx.closePath();
  };

  ctx.fillStyle = bodyGrad;
  traceBody();
  ctx.fill();

  ctx.save();
  traceBody();
  ctx.clip();
  // Deep navy lower luggage skirt
  ctx.fillStyle = '#0f2547';
  ctx.fillRect(9, 41.5, w - 18, 14);

  // Sweeping crimson & gold coach livery stripes
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(10, 35.5, w - 20, 4.8);
  ctx.fillStyle = '#f5b841';
  ctx.fillRect(10, 40.3, w - 20, 2);

  // Luggage bay seams
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.25)';
  ctx.lineWidth = 1.1;
  for (let lx = 58; lx <= 108; lx += 16) {
    ctx.beginPath();
    ctx.moveTo(lx, 43);
    ctx.lineTo(lx, 54);
    ctx.stroke();
  }
  ctx.restore();

  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.6;
  traceBody();
  ctx.stroke();

  // Continuous panoramic tinted passenger windows + curved front coach windshield
  fillCabinGlass(
    ctx,
    15,
    17.5,
    129,
    16,
    () => {
      ctx.beginPath();
      ctx.moveTo(15, 32.5);
      ctx.lineTo(15, 18.5);
      ctx.lineTo(134, 18.5);
      ctx.quadraticCurveTo(141, 19.5, 143.5, 32.5);
      ctx.closePath();
    },
    true
  );

  // Subtle dark window dividers
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
  ctx.lineWidth = 1.6;
  for (let wx = 34; wx <= 122; wx += 18) {
    ctx.beginPath();
    ctx.moveTo(wx, 18.5);
    ctx.lineTo(wx, 32.5);
    ctx.stroke();
  }

  // Extended coach antenna mirror at front right
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(140, 21);
  ctx.lineTo(149, 22);
  ctx.lineTo(149, 28);
  ctx.stroke();

  drawHeadlight(ctx, 138.5, 43.5, 6.8, 4.8, true);
  drawTaillight(ctx, 10.5, 36, 4.2, 9.5);

  // 3 Coach axles (twin rear + front steering)
  drawSideWheel(ctx, 26, 54.5, 9.6, '#f1f5f9', 6);
  drawSideWheel(ctx, 47, 54.5, 9.6, '#f1f5f9', 6);
  drawSideWheel(ctx, 122, 54.5, 9.6, '#f1f5f9', 6);
}

/** 13. Heavy Highway TIR Freight Semi-Truck (facing +X) */
function drawHeavyTruck(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  drawGroundShadow(ctx, w * 0.5, h - 9.5, w * 0.47, 8.2, 0.38);

  // Trailer chassis beam & side safety guard
  ctx.fillStyle = '#334155';
  roundRect(ctx, 11, 50, w - 28, 7.5, 2);
  ctx.fill();
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(66, 51.5, 36, 4.2);

  // Long high-cube freight cargo trailer (left)
  const trGrad = ctx.createLinearGradient(0, 12, 0, 51);
  trGrad.addColorStop(0, '#ffffff');
  trGrad.addColorStop(0.24, '#f8fafc');
  trGrad.addColorStop(0.8, '#e2e8f0');
  trGrad.addColorStop(1, '#cbd5e1');
  ctx.fillStyle = trGrad;
  roundRect(ctx, 9, 12, 114, 39, 3.5);
  ctx.fill();

  ctx.save();
  roundRect(ctx, 9, 12, 114, 39, 3.5);
  ctx.clip();
  // Vertical corrugated panel ribs
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.2)';
  ctx.lineWidth = 1.2;
  for (let rx = 20; rx < 120; rx += 11) {
    ctx.beginPath();
    ctx.moveTo(rx, 13);
    ctx.lineTo(rx, 50);
    ctx.stroke();
  }
  // Crimson & gold highway freight stripes + navy emblem bar
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(9, 36, 114, 6);
  ctx.fillStyle = '#f5b841';
  ctx.fillRect(9, 42, 114, 2.5);
  ctx.fillStyle = '#0f2547';
  roundRect(ctx, 26, 21, 54, 10, 2.5);
  ctx.fill();
  ctx.fillStyle = '#f5b841';
  ctx.fillRect(32, 25, 42, 2.4);
  ctx.restore();

  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.6;
  roundRect(ctx, 9, 12, 114, 39, 3.5);
  ctx.stroke();

  // Metallic slate-silver semi-truck cab with crimson aero fairing (right)
  const cabGrad = ctx.createLinearGradient(0, 13, 0, 56);
  cabGrad.addColorStop(0, '#cbd5e1');
  cabGrad.addColorStop(0.32, '#94a3b8');
  cabGrad.addColorStop(0.75, '#475569');
  cabGrad.addColorStop(1, '#1e293b');

  const traceCab = () => {
    ctx.beginPath();
    ctx.moveTo(127, 56);
    ctx.lineTo(127, 15);
    // Crimson aerodynamic roof deflector slope
    ctx.lineTo(142, 15);
    ctx.lineTo(155, 19);
    ctx.quadraticCurveTo(164, 21, 166.5, 33);
    ctx.lineTo(167.5, 52.5);
    ctx.quadraticCurveTo(167, 56, 163, 56);
    ctx.closePath();
  };

  ctx.fillStyle = cabGrad;
  traceCab();
  ctx.fill();

  ctx.save();
  traceCab();
  ctx.clip();
  // Crimson roof fairing & gold cab belt stripe
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.moveTo(127, 15);
  ctx.lineTo(143, 15);
  ctx.lineTo(156, 21);
  ctx.lineTo(127, 21);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f5b841';
  ctx.fillRect(127, 36.5, 42, 3.2);
  // Front chrome grille
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(161, 36, 7, 14);
  ctx.fillStyle = '#cbd5e1';
  for (let gy = 38; gy <= 47; gy += 3) {
    ctx.fillRect(162, gy, 5, 1.3);
  }
  ctx.restore();

  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.6;
  traceCab();
  ctx.stroke();

  // Cab window
  fillCabinGlass(ctx, 138, 22, 26, 12.5, () => {
    ctx.beginPath();
    ctx.moveTo(139, 34);
    ctx.lineTo(139, 22.5);
    ctx.lineTo(156, 22.5);
    ctx.quadraticCurveTo(161.5, 23.5, 164, 34);
    ctx.closePath();
  });

  // Heavy side mirror
  ctx.fillStyle = '#1e293b';
  roundRect(ctx, 155, 26, 4, 8, 1.2);
  ctx.fill();

  drawHeadlight(ctx, 161, 46.5, 6, 4.8);
  drawTaillight(ctx, 9.5, 46.5, 4, 7.5);

  // 3-axle trailer wheels + tractor drive & front wheels
  drawSideWheel(ctx, 21, 57.5, 9.5, '#cbd5e1', 6);
  drawSideWheel(ctx, 41, 57.5, 9.5, '#cbd5e1', 6);
  drawSideWheel(ctx, 61, 57.5, 9.5, '#cbd5e1', 6);
  drawSideWheel(ctx, 116, 57.5, 9.8, '#e2e8f0', 6);
  drawSideWheel(ctx, 150, 57.5, 9.8, '#e2e8f0', 6);
}

/** 14. Sleek Modern Electric Vehicle Sedan (facing +X) */
function drawEvSedan(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  body: string,
  roof: string,
  accent: string
): void {
  drawGroundShadow(ctx, w * 0.5, h - 10, w * 0.44, 7.2, 0.34);

  const isDark = body === '#334155';
  const bodyGrad = ctx.createLinearGradient(0, 15, 0, 49);
  bodyGrad.addColorStop(0, roof);
  bodyGrad.addColorStop(0.32, body);
  bodyGrad.addColorStop(0.8, isDark ? '#1e293b' : '#cbd5e1');
  bodyGrad.addColorStop(1, isDark ? '#0f172a' : '#94a3b8');

  const traceBody = () => {
    ctx.beginPath();
    ctx.moveTo(11, 47);
    ctx.quadraticCurveTo(8.5, 42, 10.5, 34);
    // Smooth teardrop aerodynamic fastback
    ctx.quadraticCurveTo(18, 25, 38, 16);
    ctx.lineTo(66, 15.5);
    ctx.quadraticCurveTo(80, 17, 89, 28);
    ctx.quadraticCurveTo(104, 29.5, 107.5, 36.5);
    ctx.quadraticCurveTo(108.5, 42.5, 105.5, 47);
    ctx.lineTo(13, 48);
    ctx.closePath();
  };

  ctx.fillStyle = bodyGrad;
  traceBody();
  ctx.fill();

  ctx.save();
  traceBody();
  ctx.clip();
  // Clean emerald/sky-teal eco accent stripe along rocker skirt
  ctx.fillStyle = accent;
  ctx.fillRect(10, 43.2, w - 20, 3);
  // Subtle sculpted upper shoulder sheen
  ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
  ctx.fillRect(16, 30.5, w - 26, 2.5);
  ctx.restore();

  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.55;
  traceBody();
  ctx.stroke();

  // Sweeping panoramic dark glass canopy curving into windshield & hatch
  fillCabinGlass(
    ctx,
    24,
    17,
    63,
    13,
    () => {
      ctx.beginPath();
      ctx.moveTo(25, 29);
      ctx.quadraticCurveTo(37, 17.5, 56, 17.5);
      ctx.lineTo(69, 17.8);
      ctx.quadraticCurveTo(79, 19.5, 86, 29);
      ctx.closePath();
    },
    true
  );

  // Subtle eco leaf/bolt accent badge on front fender
  ctx.fillStyle = accent;
  roundRect(ctx, 68, 33.5, 7, 2.2, 1);
  ctx.fill();

  // Flush mirror
  ctx.fillStyle = body;
  roundRect(ctx, 76, 26.8, 4.8, 3.2, 1.3);
  ctx.fill();
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1;
  ctx.stroke();

  drawHeadlight(ctx, 99.5, 34, 7.2, 4.4, true);
  drawTaillight(ctx, 10, 34, 5, 4.6);

  // Modern aerodynamic alloy wheels
  drawSideWheel(ctx, 29.5, 47.5, 9.4, '#e2e8f0', 4);
  drawSideWheel(ctx, 87, 47.5, 9.4, '#e2e8f0', 4);
}

/** 15. Adorable Upright 2.5D Hay Day Mini-Character (Pedestrian) */
function drawPedestrian(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  jacket: string,
  jacketLight: string,
  trousers: string,
  hair: string
): void {
  const cx = w / 2;

  // Soft grounded oval shadow at feet
  drawGroundShadow(ctx, cx, h - 5, 9.5, 3.8, 0.36);

  // Little shoes (friendly mid-step stance)
  ctx.fillStyle = '#2b241d';
  ctx.beginPath();
  ctx.ellipse(cx - 3.6, h - 5.8, 3.2, 2.1, -0.1, 0, Math.PI * 2);
  ctx.ellipse(cx + 3.6, h - 5.2, 3.2, 2.1, 0.1, 0, Math.PI * 2);
  ctx.fill();

  // Trousers / legs
  ctx.fillStyle = trousers;
  roundRect(ctx, cx - 5.6, h - 15.5, 4.8, 9.5, 2.2);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  roundRect(ctx, cx + 0.8, h - 15.5, 4.8, 10, 2.2);
  ctx.fill();
  ctx.stroke();

  // Arms slightly swung at sides
  ctx.fillStyle = jacket;
  roundRect(ctx, cx - 9.2, h - 25, 4, 10.5, 2);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  roundRect(ctx, cx + 5.2, h - 25, 4, 10.5, 2);
  ctx.fill();
  ctx.stroke();

  // Tiny warm hands
  ctx.fillStyle = '#f3c192';
  ctx.beginPath();
  ctx.arc(cx - 7.2, h - 14.5, 1.8, 0, Math.PI * 2);
  ctx.arc(cx + 7.2, h - 14.5, 1.8, 0, Math.PI * 2);
  ctx.fill();

  // Cozy sweater / jacket torso
  const torsoGrad = ctx.createLinearGradient(cx - 6, h - 27, cx + 6, h - 13);
  torsoGrad.addColorStop(0, jacketLight);
  torsoGrad.addColorStop(0.55, jacket);
  torsoGrad.addColorStop(1, jacket);
  ctx.fillStyle = torsoGrad;
  roundRect(ctx, cx - 6.8, h - 26.5, 13.6, 13.5, 4.5);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.35;
  ctx.stroke();

  // Cozy cream collar / scarf V-neck hint
  ctx.fillStyle = '#fffbeb';
  ctx.beginPath();
  ctx.moveTo(cx - 3.2, h - 26);
  ctx.lineTo(cx + 3.2, h - 26);
  ctx.lineTo(cx, h - 22.5);
  ctx.closePath();
  ctx.fill();

  // Adorable round head with warm skin tone
  const headY = h - 32.2;
  const skinGrad = ctx.createRadialGradient(cx - 2, headY - 2, 1.2, cx, headY, 6.8);
  skinGrad.addColorStop(0, '#fde0c2');
  skinGrad.addColorStop(0.7, '#f2bc8d');
  skinGrad.addColorStop(1, '#d99864');
  ctx.fillStyle = skinGrad;
  ctx.beginPath();
  ctx.arc(cx, headY, 6.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.35;
  ctx.stroke();

  // Neat cozy hair cap
  ctx.fillStyle = hair;
  ctx.beginPath();
  ctx.arc(cx, headY - 1, 6.6, Math.PI * 0.98, Math.PI * 2.04);
  ctx.quadraticCurveTo(cx + 4, headY - 2.5, cx + 0.5, headY - 4);
  ctx.quadraticCurveTo(cx - 3.5, headY - 3, cx - 6.4, headY - 0.8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Sunlit hair sheen
  ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
  ctx.beginPath();
  ctx.ellipse(cx - 2, headY - 4.8, 2.5, 1.1, -0.25, 0, Math.PI * 2);
  ctx.fill();

  // Subtle cute eyes & warm rosy cheek hint
  ctx.fillStyle = '#2b241d';
  ctx.beginPath();
  ctx.arc(cx - 2.1, headY + 0.4, 0.95, 0, Math.PI * 2);
  ctx.arc(cx + 2.1, headY + 0.4, 0.95, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(239, 108, 108, 0.34)';
  ctx.beginPath();
  ctx.arc(cx - 3.5, headY + 1.8, 1.1, 0, Math.PI * 2);
  ctx.arc(cx + 3.5, headY + 1.8, 1.1, 0, Math.PI * 2);
  ctx.fill();

  // Friendly little smile
  ctx.strokeStyle = '#6b3e26';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.arc(cx, headY + 1.7, 1.8, 0.2, Math.PI - 0.2);
  ctx.stroke();
}

/** 16. Adorable Upright 2.5D Petrol Ofisi Uniformed Attendant (Pompacı) */
function drawAttendant(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const cx = w / 2;

  // Ground contact shadow
  drawGroundShadow(ctx, cx, h - 5.5, 11.5, 4.4, 0.38);

  // Dark work boots
  ctx.fillStyle = '#1f242d';
  ctx.beginPath();
  ctx.ellipse(cx - 4.2, h - 6.2, 3.7, 2.3, -0.08, 0, Math.PI * 2);
  ctx.ellipse(cx + 4.2, h - 5.8, 3.7, 2.3, 0.08, 0, Math.PI * 2);
  ctx.fill();

  // Navy uniform trousers
  ctx.fillStyle = '#1e3a8a';
  roundRect(ctx, cx - 6.5, h - 17.5, 5.5, 11, 2.4);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.3;
  ctx.stroke();
  roundRect(ctx, cx + 1, h - 17.5, 5.5, 11, 2.4);
  ctx.fill();
  ctx.stroke();

  // Uniform arms
  ctx.fillStyle = '#dc2626';
  roundRect(ctx, cx - 10.8, h - 29, 4.6, 12, 2.2);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.3;
  ctx.stroke();
  roundRect(ctx, cx + 6.2, h - 29, 4.6, 12, 2.2);
  ctx.fill();
  ctx.stroke();

  // Warm hands
  ctx.fillStyle = '#f3c192';
  ctx.beginPath();
  ctx.arc(cx - 8.5, h - 16.8, 2, 0, Math.PI * 2);
  ctx.arc(cx + 8.5, h - 16.8, 2, 0, Math.PI * 2);
  ctx.fill();

  // Petrol Ofisi Crimson & Navy Uniform Jacket
  const jGrad = ctx.createLinearGradient(cx - 8, h - 30, cx + 8, h - 15);
  jGrad.addColorStop(0, '#ef4444');
  jGrad.addColorStop(0.55, '#dc2626');
  jGrad.addColorStop(1, '#991b1b');
  ctx.fillStyle = jGrad;
  roundRect(ctx, cx - 7.8, h - 30, 15.6, 14.5, 4.8);
  ctx.fill();

  // Navy lower waist band & high-vis warm gold safety stripes
  ctx.save();
  roundRect(ctx, cx - 7.8, h - 30, 15.6, 14.5, 4.8);
  ctx.clip();
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(cx - 8, h - 21, 16, 6);
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(cx - 8, h - 22.8, 16, 2.4);
  // Crisp white polo collar
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(cx - 3.8, h - 29.8);
  ctx.lineTo(cx + 3.8, h - 29.8);
  ctx.lineTo(cx, h - 25.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.4;
  roundRect(ctx, cx - 7.8, h - 30, 15.6, 14.5, 4.8);
  ctx.stroke();

  // Head
  const headY = h - 36.2;
  const skinGrad = ctx.createRadialGradient(cx - 2.2, headY - 2, 1.4, cx, headY, 7.4);
  skinGrad.addColorStop(0, '#fde0c2');
  skinGrad.addColorStop(0.7, '#f2bc8d');
  skinGrad.addColorStop(1, '#d99864');
  ctx.fillStyle = skinGrad;
  ctx.beginPath();
  ctx.arc(cx, headY, 6.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Cheerful eyes & smile
  ctx.fillStyle = '#2b241d';
  ctx.beginPath();
  ctx.arc(cx - 2.3, headY + 0.8, 1.05, 0, Math.PI * 2);
  ctx.arc(cx + 2.3, headY + 0.8, 1.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#6b3e26';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx, headY + 2.3, 2.1, 0.2, Math.PI - 0.2);
  ctx.stroke();

  // Iconic Crimson Petrol Ofisi Baseball Cap with Gold Badge
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.arc(cx, headY - 1.4, 7.2, Math.PI * 0.96, Math.PI * 2.04);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.3;
  ctx.stroke();

  // Cap bill/visor jutting slightly forward-right
  ctx.fillStyle = '#b91c1c';
  ctx.beginPath();
  ctx.ellipse(cx + 2.4, headY - 1.5, 6.2, 2.1, 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.15;
  ctx.stroke();

  // Gold PO cap emblem dot
  ctx.fillStyle = '#f5b841';
  ctx.beginPath();
  ctx.arc(cx, headY - 4.8, 1.9, 0, Math.PI * 2);
  ctx.fill();
}

/** Mud overlay sized & positioned along the lower wheel-well & side flank of 3/4 cars */
function drawMudOverlay(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const splatters: [number, number, number, number, number][] = [
    [22, 43, 12, 5.5, 0.56],
    [38, 45, 13, 5, 0.52],
    [56, 44, 15, 5.5, 0.48],
    [74, 45, 12, 5, 0.54],
    [94, 44, 11, 5, 0.5],
    [32, 35, 9, 4.2, 0.36],
    [66, 35, 10, 4.5, 0.34],
    [86, 36, 8, 4, 0.38],
    [48, 39, 10, 4, 0.42],
  ];
  for (const [x, y, rx, ry, alpha] of splatters) {
    ctx.fillStyle = `rgba(92, 58, 33, ${alpha})`;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, ((x * 7 + y * 3) % 10) * 0.08 - 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(69, 41, 20, 0.58)';
  const dots: [number, number, number][] = [
    [18, 38, 2.2],
    [35, 31, 2],
    [52, 34, 2.4],
    [72, 32, 1.9],
    [96, 38, 2.3],
    [82, 47, 2.4],
    [28, 48, 2.2],
    [62, 47, 2],
    [102, 42, 2],
  ];
  for (const [dx, dy, r] of dots) {
    ctx.beginPath();
    ctx.arc(dx, dy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  void w;
  void h;
}

function drawOilSpill(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const cx = w / 2;
  const cy = h / 2;
  ctx.fillStyle = 'rgba(10, 14, 22, 0.88)';
  ctx.beginPath();
  ctx.ellipse(cx, cy, 20, 14, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(cx - 12, cy + 5, 11, 8, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(cx + 13, cy - 5, 10, 7, 0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(cx + 6, cy + 10, 9, 6, -0.2, 0, Math.PI * 2);
  ctx.fill();

  const sheen = ctx.createRadialGradient(cx - 4, cy - 3, 2, cx, cy, 22);
  sheen.addColorStop(0, 'rgba(56, 189, 248, 0.34)');
  sheen.addColorStop(0.35, 'rgba(168, 85, 247, 0.26)');
  sheen.addColorStop(0.68, 'rgba(16, 185, 129, 0.18)');
  sheen.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = sheen;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 18, 12, 0.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(226, 232, 240, 0.28)';
  ctx.beginPath();
  ctx.ellipse(cx - 6, cy - 5, 6, 2.2, -0.35, 0, Math.PI * 2);
  ctx.fill();
}

/** Tiny meadow blossom helper for cozy bushes & planters */
function drawTinyFlower(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  petalColor: string,
  r = 2.2
): void {
  ctx.fillStyle = petalColor;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + 0.4;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * (r * 0.65), y + Math.sin(a) * (r * 0.65), r * 0.65, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(x, y, r * 0.48, 0, Math.PI * 2);
  ctx.fill();
}

/** 17. Lush Upright 2.5D Storybook Oak Tree (`tree_round`) */
function drawOakTree(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const cx = w / 2;
  const footY = h - 10;

  // Grounded cast shadow offset bottom-right (sun from top-left)
  drawGroundShadow(ctx, cx + 8, footY + 1, 24, 8.5, 0.3);

  // Textured warm-brown trunk with flared roots
  const trunkGrad = ctx.createLinearGradient(cx - 7, 0, cx + 8, 0);
  trunkGrad.addColorStop(0, '#9c6838');
  trunkGrad.addColorStop(0.55, '#6b4423');
  trunkGrad.addColorStop(1, '#4a2d15');
  ctx.fillStyle = trunkGrad;
  ctx.beginPath();
  ctx.moveTo(cx - 10, footY + 1);
  ctx.quadraticCurveTo(cx - 5.5, footY - 8, cx - 5, footY - 29);
  ctx.lineTo(cx + 5, footY - 29);
  ctx.quadraticCurveTo(cx + 5.5, footY - 8, cx + 10.5, footY + 1);
  ctx.quadraticCurveTo(cx, footY + 3.5, cx - 10, footY + 1);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Subtle bark grain lines
  ctx.strokeStyle = 'rgba(54, 30, 12, 0.42)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx - 1.5, footY - 22);
  ctx.lineTo(cx - 2, footY - 5);
  ctx.moveTo(cx + 2, footY - 17);
  ctx.lineTo(cx + 2.8, footY - 3);
  ctx.stroke();

  // Multi-puff layered leafy crown (deep underside -> rich mid emerald -> sunlit lime top-left)
  const puffs: [number, number, number][] = [
    [cx - 16, 44, 14.5],
    [cx + 16, 45, 14],
    [cx, 48, 17],
    [cx - 12, 30, 15.5],
    [cx + 12, 31, 15],
    [cx, 22, 16],
  ];

  // Outer warm ink silhouette + deep forest underside base
  ctx.fillStyle = '#22543d';
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 2.8;
  for (const [px, py, pr] of puffs) {
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const [px, py, pr] of puffs) {
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rich storybook mid-green foliage volume
  ctx.fillStyle = '#3f7d20';
  for (const [px, py, pr] of puffs) {
    ctx.beginPath();
    ctx.arc(px - 1.5, py - 2.6, pr * 0.86, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sunlit warm lime-emerald top-left canopy highlights
  ctx.fillStyle = '#65a30d';
  const hiPuffs: [number, number, number][] = [
    [cx - 14, 27, 10.5],
    [cx - 2, 18.5, 11.5],
    [cx + 10, 27, 8.5],
    [cx - 16, 40, 8],
  ];
  for (const [hx, hy, hr] of hiPuffs) {
    ctx.beginPath();
    ctx.arc(hx, hy, hr, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#84cc16';
  for (const [hx, hy, hr] of [
    [cx - 15, 24.5, 5.5],
    [cx - 4, 15.5, 6.5],
    [cx + 7, 24, 4.2],
  ] as [number, number, number][]) {
    ctx.beginPath();
    ctx.arc(hx, hy, hr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Dappled warm cream-lime sunleaf flecks
  ctx.fillStyle = 'rgba(217, 249, 157, 0.55)';
  for (const [lx, ly, lr] of [
    [cx - 7, 13.5, 2.3],
    [cx - 17, 23, 2],
    [cx - 1, 21, 1.9],
    [cx + 6, 22, 1.8],
  ] as [number, number, number][]) {
    ctx.beginPath();
    ctx.arc(lx, ly, lr, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** 18. Upright 2.5D Mediterranean Cypress Trio & Flowering Shrub (`tree_cypress`) */
function drawCypressTree(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const cx = w / 2;
  const footY = h - 10;

  drawGroundShadow(ctx, cx + 7, footY + 1, 20, 7.5, 0.3);

  const drawSpire = (sx: number, baseY: number, spireW: number, spireH: number) => {
    // Warm brown trunk at base
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(sx - 3, baseY - 12, 6, 13);
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.25;
    ctx.strokeRect(sx - 3, baseY - 12, 6, 13);

    const topY = baseY - spireH;
    const traceSpire = () => {
      ctx.beginPath();
      ctx.moveTo(sx, topY);
      ctx.bezierCurveTo(
        sx + spireW * 0.55,
        topY + spireH * 0.24,
        sx + spireW * 0.62,
        baseY - spireH * 0.22,
        sx + spireW * 0.32,
        baseY - 9
      );
      ctx.quadraticCurveTo(sx, baseY - 5, sx - spireW * 0.32, baseY - 9);
      ctx.bezierCurveTo(
        sx - spireW * 0.62,
        baseY - spireH * 0.22,
        sx - spireW * 0.55,
        topY + spireH * 0.24,
        sx,
        topY
      );
      ctx.closePath();
    };

    const g = ctx.createLinearGradient(sx - spireW * 0.5, topY, sx + spireW * 0.5, baseY);
    g.addColorStop(0, '#65a30d');
    g.addColorStop(0.28, '#3f6e27');
    g.addColorStop(0.7, '#274d24');
    g.addColorStop(1, '#1a361d');
    ctx.fillStyle = g;
    traceSpire();
    ctx.fill();

    // Sunlit Anatolian left foliage tufts
    ctx.save();
    traceSpire();
    ctx.clip();
    ctx.fillStyle = '#84a944';
    for (let i = 0; i < 4; i++) {
      const ty = topY + spireH * (0.18 + i * 0.19);
      ctx.beginPath();
      ctx.ellipse(sx - spireW * 0.2, ty, spireW * 0.22, spireH * 0.085, -0.35, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.5;
    traceSpire();
    ctx.stroke();
  };

  // Back companion cypress + main tall cypress spire
  drawSpire(cx + 12, footY - 1, 21, 56);
  drawSpire(cx - 4, footY, 27, 74);

  // Cozy flowering sage bush tucked at the roots
  ctx.fillStyle = '#2f6a2e';
  ctx.beginPath();
  ctx.arc(cx - 11, footY - 5, 8.5, 0, Math.PI * 2);
  ctx.arc(cx - 3, footY - 4, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.3;
  ctx.stroke();
  ctx.fillStyle = '#65a30d';
  ctx.beginPath();
  ctx.arc(cx - 12.5, footY - 7, 4.5, 0, Math.PI * 2);
  ctx.fill();
  drawTinyFlower(ctx, cx - 13, footY - 6, '#fde047', 2);
  drawTinyFlower(ctx, cx - 5, footY - 5.5, '#fb923c', 1.9);
}

/** 19. Upright 2.5D Coastal Mediterranean Palm Tree (`tree_palm`) */
function drawPalmTree(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const cx = w / 2;
  const footY = h - 10;

  drawGroundShadow(ctx, cx + 8, footY + 1, 25, 8, 0.28);

  // Curved segmented warm-tan palm trunk
  const crownX = cx + 2;
  const crownY = 30;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx - 8, footY + 1);
  ctx.quadraticCurveTo(cx - 8.5, footY - 26, crownX - 3.6, crownY);
  ctx.lineTo(crownX + 3.6, crownY);
  ctx.quadraticCurveTo(cx - 0.5, footY - 26, cx + 5.5, footY + 1);
  ctx.quadraticCurveTo(cx - 1, footY + 3.5, cx - 8, footY + 1);
  ctx.closePath();

  const trunkGrad = ctx.createLinearGradient(cx - 8, 0, cx + 6, 0);
  trunkGrad.addColorStop(0, '#c28f56');
  trunkGrad.addColorStop(0.55, '#8b5a2b');
  trunkGrad.addColorStop(1, '#5c3a1b');
  ctx.fillStyle = trunkGrad;
  ctx.fill();
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.45;
  ctx.stroke();

  // Ringed palm bark notches
  ctx.strokeStyle = 'rgba(54, 30, 12, 0.42)';
  ctx.lineWidth = 1.1;
  for (let i = 1; i <= 6; i++) {
    const t = i / 7;
    const ry = footY - t * (footY - crownY);
    const rx = cx - 2 + t * 3.5;
    ctx.beginPath();
    ctx.moveTo(rx - 4.5, ry);
    ctx.quadraticCurveTo(rx, ry + 1.8, rx + 4.2, ry - 0.4);
    ctx.stroke();
  }
  ctx.restore();

  // Small grass tuft at trunk base
  ctx.fillStyle = '#4d8b26';
  ctx.beginPath();
  ctx.ellipse(cx - 1, footY + 0.5, 9, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cluster of warm brown coconuts tucked beneath fronds
  for (const [kx, ky] of [
    [crownX - 3.5, crownY + 3],
    [crownX + 3.2, crownY + 3.2],
    [crownX, crownY + 5],
  ] as [number, number][]) {
    ctx.fillStyle = '#6b3e1d';
    ctx.beginPath();
    ctx.arc(kx, ky, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // 7 gracefully arching 2.5D palm fronds
  const fronds: { ang: number; len: number; droop: number; shade: string; hi: string }[] = [
    { ang: -2.75, len: 29, droop: 12, shade: '#1f6a37', hi: '#65a30d' },
    { ang: -2.15, len: 27, droop: 6, shade: '#2a7b3b', hi: '#84cc16' },
    { ang: -1.45, len: 24, droop: 3, shade: '#3f8f29', hi: '#a3e635' },
    { ang: -0.65, len: 28, droop: 9, shade: '#2a7b3b', hi: '#84cc16' },
    { ang: -0.1, len: 30, droop: 15, shade: '#1e6334', hi: '#65a30d' },
    { ang: 0.45, len: 23, droop: 16, shade: '#18542e', hi: '#4d8b26' },
    { ang: 2.65, len: 24, droop: 15, shade: '#18542e', hi: '#4d8b26' },
  ];

  for (const f of fronds) {
    const tipX = crownX + Math.cos(f.ang) * f.len;
    const tipY = crownY + Math.sin(f.ang) * f.len * 0.72 + f.droop;
    const ctrlX = crownX + Math.cos(f.ang) * (f.len * 0.52);
    const ctrlY = crownY + Math.sin(f.ang) * (f.len * 0.55) - 5;

    const grad = ctx.createLinearGradient(crownX, crownY, tipX, tipY);
    grad.addColorStop(0, f.shade);
    grad.addColorStop(0.55, f.hi);
    grad.addColorStop(1, '#a3e635');
    ctx.fillStyle = grad;

    const perpX = -(tipY - crownY) * 0.18;
    const perpY = (tipX - crownX) * 0.18;
    ctx.beginPath();
    ctx.moveTo(crownX, crownY);
    ctx.quadraticCurveTo(ctrlX + perpX, ctrlY + perpY, tipX, tipY);
    ctx.quadraticCurveTo(ctrlX - perpX * 0.6, ctrlY - perpY * 0.6, crownX, crownY);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Sunlit frond center rib
    ctx.strokeStyle = 'rgba(236, 252, 203, 0.62)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(crownX, crownY);
    ctx.quadraticCurveTo(ctrlX, ctrlY + 1, tipX, tipY);
    ctx.stroke();
  }
}

/** 20. Upright 2.5D Oblique Architectural Courtyard Planter with Flowering Bush (`planter_modern`) */
function drawModernPlanter(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const cx = w / 2;
  const footY = h - 10;

  drawGroundShadow(ctx, cx + 4, footY + 1, 25, 8, 0.3);

  // 3/4 Oblique stone/slate planter box (front wall + top rim + soil bed)
  const boxGrad = ctx.createLinearGradient(cx - 22, footY - 22, cx + 22, footY);
  boxGrad.addColorStop(0, '#cbd5e1');
  boxGrad.addColorStop(0.45, '#94a3b8');
  boxGrad.addColorStop(1, '#475569');
  ctx.fillStyle = boxGrad;
  roundRect(ctx, cx - 22, footY - 21, 44, 21, 5);
  ctx.fill();
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Warm architectural brass accent strip along planter face
  ctx.fillStyle = '#d99b38';
  ctx.fillRect(cx - 20, footY - 12, 40, 2.4);

  // Beveled sunlit top rim & rich potting soil oval
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.ellipse(cx, footY - 20, 22, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK_SLATE;
  ctx.lineWidth = 1.3;
  ctx.stroke();

  ctx.fillStyle = '#4a3222';
  ctx.beginPath();
  ctx.ellipse(cx, footY - 20, 18.5, 5.4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Lush sculpted rounded flowering shrub rising from planter
  const puffs: [number, number, number][] = [
    [cx - 12, footY - 27, 11],
    [cx + 12, footY - 27, 10.5],
    [cx, footY - 24, 12.5],
    [cx - 6, footY - 36, 11.5],
    [cx + 7, footY - 35, 11],
    [cx, footY - 41, 10.5],
  ];

  ctx.fillStyle = '#1f5438';
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 2.6;
  for (const [px, py, pr] of puffs) {
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const [px, py, pr] of puffs) {
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#3f7d20';
  for (const [px, py, pr] of puffs) {
    ctx.beginPath();
    ctx.arc(px - 1.2, py - 2.2, pr * 0.85, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#84cc16';
  for (const [hx, hy, hr] of [
    [cx - 7, footY - 38, 6.2],
    [cx - 1, footY - 43, 5.8],
    [cx - 13, footY - 29, 5],
  ] as [number, number, number][]) {
    ctx.beginPath();
    ctx.arc(hx, hy, hr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Warm cozy meadow blossoms on the planter shrub
  drawTinyFlower(ctx, cx - 10, footY - 31, '#fef08a', 2.4);
  drawTinyFlower(ctx, cx + 6, footY - 36, '#fb923c', 2.3);
  drawTinyFlower(ctx, cx - 1, footY - 27, '#fffbeb', 2.2);
  drawTinyFlower(ctx, cx + 11, footY - 26, '#fde047', 2.1);
}

/** Cozy 2.5D Standalone Flowering Meadow Bush (`bush_round`, `bush_flower`) */
function drawCozyBush(ctx: CanvasRenderingContext2D, w: number, h: number, withFlowers: boolean): void {
  const cx = w / 2;
  const footY = h - 7;

  drawGroundShadow(ctx, cx + 3, footY + 1, 20, 6.5, 0.28);

  const puffs: [number, number, number][] = [
    [cx - 11, footY - 9, 10.5],
    [cx + 11, footY - 9, 10],
    [cx, footY - 8, 12],
    [cx - 5, footY - 17, 10.5],
    [cx + 6, footY - 16, 10],
  ];

  ctx.fillStyle = '#22543d';
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 2.5;
  for (const [px, py, pr] of puffs) {
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const [px, py, pr] of puffs) {
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#3f7d20';
  for (const [px, py, pr] of puffs) {
    ctx.beginPath();
    ctx.arc(px - 1, py - 2, pr * 0.86, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#84cc16';
  ctx.beginPath();
  ctx.arc(cx - 7, footY - 19, 5.5, 0, Math.PI * 2);
  ctx.arc(cx + 4, footY - 18, 4.5, 0, Math.PI * 2);
  ctx.fill();

  if (withFlowers) {
    drawTinyFlower(ctx, cx - 10, footY - 12, '#fffbeb', 2.4);
    drawTinyFlower(ctx, cx + 1, footY - 17, '#fde047', 2.4);
    drawTinyFlower(ctx, cx + 10, footY - 10, '#fb923c', 2.3);
    drawTinyFlower(ctx, cx - 2, footY - 8, '#f472b6', 2.1);
  }
}

function drawFuelBadge(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  color: string,
  letter: string
): void {
  const cx = w / 2;
  const cy = h / 2;
  ctx.fillStyle = 'rgba(20, 24, 34, 0.85)';
  ctx.beginPath();
  ctx.arc(cx, cy, 16.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(cx, cy, 14, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.86)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#07101d';
  ctx.font = '800 18px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter, cx, cy + 1);
}

function drawColorBlindFuelBadge(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  shape: 'circle' | 'square' | 'diamond',
  color: string,
  letter: string
): void {
  const cx = w / 2;
  const cy = h / 2;

  const traceShape = (r: number) => {
    ctx.beginPath();
    if (shape === 'circle') {
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
    } else if (shape === 'square') {
      roundRect(ctx, cx - r * 0.92, cy - r * 0.92, r * 1.84, r * 1.84, 5);
    } else {
      ctx.moveTo(cx, cy - r * 1.08);
      ctx.lineTo(cx + r * 1.08, cy);
      ctx.lineTo(cx, cy + r * 1.08);
      ctx.lineTo(cx - r * 1.08, cy);
      ctx.closePath();
    }
  };

  ctx.fillStyle = '#070d19';
  traceShape(18.5);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  traceShape(16.2);
  ctx.fill();

  ctx.fillStyle = color;
  traceShape(13.6);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 17px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(7, 13, 25, 0.88)';
  ctx.strokeText(letter, cx, cy + 1);
  ctx.fillText(letter, cx, cy + 1);
}

function drawPriorityBadge(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  kind: 'ambulance' | 'police'
): void {
  const cx = w / 2;
  const cy = h / 2;

  ctx.fillStyle = 'rgba(20, 24, 34, 0.88)';
  ctx.beginPath();
  ctx.arc(cx, cy, 16, 0, Math.PI * 2);
  ctx.fill();

  if (kind === 'ambulance') {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, cy, 13.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    ctx.fillStyle = '#dc2626';
    roundRect(ctx, cx - 3, cy - 8.5, 6, 17, 1.5);
    ctx.fill();
    roundRect(ctx, cx - 8.5, cy - 3, 17, 6, 1.5);
    ctx.fill();
  } else {
    ctx.fillStyle = '#1d4ed8';
    ctx.beginPath();
    ctx.arc(cx, cy, 13.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 8.5);
    ctx.lineTo(cx + 7, cy - 5.5);
    ctx.lineTo(cx + 6, cy + 2);
    ctx.quadraticCurveTo(cx, cy + 8.5, cx, cy + 9);
    ctx.quadraticCurveTo(cx, cy + 8.5, cx - 6, cy + 2);
    ctx.lineTo(cx - 7, cy - 5.5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#1d4ed8';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 4.5);
    ctx.lineTo(cx + 3.6, cy - 2.8);
    ctx.lineTo(cx + 3, cy + 1.2);
    ctx.lineTo(cx, cy + 4.8);
    ctx.lineTo(cx - 3, cy + 1.2);
    ctx.lineTo(cx - 3.6, cy - 2.8);
    ctx.closePath();
    ctx.fill();
  }
}

export function generateStationTextures(scene: Phaser.Scene): void {
  // 1. Sedans (4 cozy refined 2.5D side-profile colorways)
  const sedanPalettes: [string, string, string][] = [
    ['#dc2626', '#fca5a5', '#991b1b'], // Crimson
    ['#2563eb', '#93c5fd', '#1e40af'], // Sapphire
    ['#e2e8f0', '#ffffff', '#94a3b8'], // Warm Pearl
    ['#0d9488', '#5eead4', '#115e59'], // Coastal Teal
  ];
  sedanPalettes.forEach(([body, hi, shade], i) => {
    makeCanvasTexture(scene, `car_sedan_${i}`, 116, 68, (ctx, w, h) =>
      drawSedan(ctx, w, h, body, hi, shade)
    );
  });

  // 2. SUVs (3 rugged 2.5D side-profile colorways)
  const suvPalettes: [string, string, string][] = [
    ['#1e3a5f', '#60a5fa', '#0f1f38'],
    ['#15803d', '#4ade80', '#14532d'],
    ['#b45309', '#fbbf24', '#78350f'],
  ];
  suvPalettes.forEach(([body, accent, shade], i) => {
    makeCanvasTexture(scene, `car_suv_${i}`, 126, 74, (ctx, w, h) =>
      drawSuv(ctx, w, h, body, accent, shade)
    );
  });

  // 3. Minibuses (2 Turkish shuttle liveries)
  makeCanvasTexture(scene, 'car_minibus_0', 142, 76, (ctx, w, h) =>
    drawMinibus(ctx, w, h, '#f8fafc', '#dc2626')
  );
  makeCanvasTexture(scene, 'car_minibus_1', 142, 76, (ctx, w, h) =>
    drawMinibus(ctx, w, h, '#f1f5f9', '#2563eb')
  );

  // 4. Gold-trimmed VIP Sports Car
  makeCanvasTexture(scene, 'car_vip', 124, 70, (ctx, w, h) => drawVipSportsCar(ctx, w, h));

  // 4b. Special Customer Vehicles (Phase 2)
  makeCanvasTexture(scene, 'veh_taxi', 118, 68, (ctx, w, h) => drawTurkishTaxiBody(ctx, w, h));
  makeCanvasTexture(scene, 'veh_courier', 128, 72, (ctx, w, h) => drawCourierVan(ctx, w, h));
  makeCanvasTexture(scene, 'veh_influencer', 124, 70, (ctx, w, h) =>
    drawInfluencerCoupe(ctx, w, h)
  );
  makeCanvasTexture(scene, 'veh_ambulance', 140, 76, (ctx, w, h) => drawAmbulance(ctx, w, h));
  makeCanvasTexture(scene, 'veh_police', 122, 70, (ctx, w, h) => drawPoliceCruiser(ctx, w, h));

  // 5. Gleaming Steel Fuel Tanker Semi-Truck
  makeCanvasTexture(scene, 'tanker_truck', 204, 80, (ctx, w, h) => drawTankerTruck(ctx, w, h));

  // 5b. Tour Coach Bus, Heavy Semi-Truck (TIR), EV Sedans, Turkish Taxi & Delivery Van
  makeCanvasTexture(scene, 'car_bus', 156, 76, (ctx, w, h) => drawTourBus(ctx, w, h));
  makeCanvasTexture(scene, 'car_truck', 176, 80, (ctx, w, h) => drawHeavyTruck(ctx, w, h));
  makeCanvasTexture(scene, 'car_ev_0', 116, 68, (ctx, w, h) =>
    drawEvSedan(ctx, w, h, '#e2e8f0', '#ffffff', '#0ea5e9')
  );
  makeCanvasTexture(scene, 'car_ev_1', 116, 68, (ctx, w, h) =>
    drawEvSedan(ctx, w, h, '#334155', '#64748b', '#10b981')
  );
  makeCanvasTexture(scene, 'car_taxi', 116, 68, (ctx, w, h) => drawTurkishTaxiBody(ctx, w, h));
  makeCanvasTexture(scene, 'car_van', 128, 72, (ctx, w, h) => drawDeliveryVan(ctx, w, h));

  // 5c. Adorable Upright 2.5D Walking Pedestrians
  const pedPalettes: [string, string, string, string][] = [
    ['#dc2626', '#f87171', '#1e3a5f', '#3b2414'], // Cozy crimson parka + denim + chestnut hair
    ['#0284c7', '#38bdf8', '#78624a', '#6b4226'], // Sky cardigan + khaki + warm brown hair
    ['#15803d', '#4ade80', '#334155', '#a16207'], // Forest sweater + slate pants + golden-auburn hair
  ];
  pedPalettes.forEach(([jacket, jacketLight, trousers, hair], i) => {
    makeCanvasTexture(scene, `pedestrian_${i}`, 34, 42, (ctx, w, h) =>
      drawPedestrian(ctx, w, h, jacket, jacketLight, trousers, hair)
    );
  });

  // 5d. Dirty Car Mud Overlay & Phase 2 Oil Spill Puddle
  makeCanvasTexture(scene, 'mud_overlay', 120, 70, (ctx, w, h) => drawMudOverlay(ctx, w, h));
  makeCanvasTexture(scene, 'oil_spill', 64, 64, (ctx, w, h) => drawOilSpill(ctx, w, h));

  // 5e. Crisp Fuel Type Badges (Standard & Color-Blind Geometric High-Contrast)
  makeCanvasTexture(scene, 'fuel_badge_benzin', 36, 36, (ctx, w, h) =>
    drawFuelBadge(ctx, w, h, '#22c55e', 'B')
  );
  makeCanvasTexture(scene, 'fuel_badge_dizel', 36, 36, (ctx, w, h) =>
    drawFuelBadge(ctx, w, h, '#f59e0b', 'D')
  );
  makeCanvasTexture(scene, 'fuel_badge_lpg', 36, 36, (ctx, w, h) =>
    drawFuelBadge(ctx, w, h, '#38bdf8', 'L')
  );
  makeCanvasTexture(scene, 'fuel_badge_cb_benzin', 40, 40, (ctx, w, h) =>
    drawColorBlindFuelBadge(ctx, w, h, 'circle', '#15803d', 'B')
  );
  makeCanvasTexture(scene, 'fuel_badge_cb_dizel', 40, 40, (ctx, w, h) =>
    drawColorBlindFuelBadge(ctx, w, h, 'square', '#b45309', 'D')
  );
  makeCanvasTexture(scene, 'fuel_badge_cb_lpg', 40, 40, (ctx, w, h) =>
    drawColorBlindFuelBadge(ctx, w, h, 'diamond', '#0369a1', 'L')
  );

  // 5f. Crisp Vector Priority Vehicle Badges (Zero Emojis)
  makeCanvasTexture(scene, 'badge_priority_ambulance', 36, 36, (ctx, w, h) =>
    drawPriorityBadge(ctx, w, h, 'ambulance')
  );
  makeCanvasTexture(scene, 'badge_priority_police', 36, 36, (ctx, w, h) =>
    drawPriorityBadge(ctx, w, h, 'police')
  );

  // 6. Soft Warm Headlight Beam Cone (pointing +X)
  makeCanvasTexture(scene, 'headlight_cone', 150, 84, (ctx, w, h) => {
    const grad = ctx.createRadialGradient(4, h / 2, 4, 24, h / 2, w - 8);
    grad.addColorStop(0, 'rgba(254, 249, 195, 0.52)');
    grad.addColorStop(0.45, 'rgba(254, 243, 199, 0.2)');
    grad.addColorStop(1, 'rgba(254, 243, 199, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.34);
    ctx.lineTo(w, 2);
    ctx.lineTo(w, h - 2);
    ctx.lineTo(0, h * 0.66);
    ctx.closePath();
    ctx.fill();
  });

  // 7. Active Fuel Pump Island (2.5D Oblique Cozy Diorama)
  makeCanvasTexture(scene, 'pump_active', 56, 128, (ctx, w, h) => {
    ctx.fillStyle = 'rgba(22, 26, 36, 0.34)';
    roundRect(ctx, 8, 10, w - 12, h - 12, 14);
    ctx.fill();

    // Raised warm concrete safety island
    ctx.fillStyle = '#94a3b8';
    roundRect(ctx, 6, 6, w - 12, h - 14, 14);
    ctx.fill();
    ctx.fillStyle = '#cbd5e1';
    roundRect(ctx, 6, 4, w - 12, h - 20, 14);
    ctx.fill();
    ctx.strokeStyle = '#d99b38';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Yellow safety bollards
    ctx.fillStyle = '#f59e0b';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(w / 2, 16, 5.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(w / 2, h - 22, 5.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Upright 2.5D crimson dispenser housing with sunlit cap
    ctx.fillStyle = '#dc2626';
    roundRect(ctx, 13, 30, w - 26, h - 66, 7);
    ctx.fill();
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#1e293b';
    roundRect(ctx, 17, 36, w - 34, h - 78, 4);
    ctx.fill();

    // Warm readable digital meter screens
    ctx.fillStyle = '#e0f2fe';
    roundRect(ctx, 20, 44, w - 40, 14, 3);
    ctx.fill();
    ctx.fillStyle = '#fde68a';
    roundRect(ctx, 20, 64, w - 40, 10, 3);
    ctx.fill();
  });

  // 8. Locked Pump Island (construction barricade)
  makeCanvasTexture(scene, 'pump_locked', 56, 128, (ctx, w, h) => {
    ctx.fillStyle = 'rgba(71, 85, 105, 0.55)';
    roundRect(ctx, 6, 6, w - 12, h - 12, 14);
    ctx.fill();
    ctx.setLineDash([7, 6]);
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.58)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#334155';
    roundRect(ctx, 14, 48, w - 28, 30, 6);
    ctx.fill();
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(16, 56, w - 32, 6);
    ctx.fillRect(16, 66, w - 32, 5);
  });

  // 9. Attendant (adorable upright 2.5D uniformed pompacı)
  makeCanvasTexture(scene, 'attendant', 40, 48, (ctx, w, h) => drawAttendant(ctx, w, h));

  // 10. Crisp Repair Wrench Alert Badge (for broken pump)
  makeCanvasTexture(scene, 'repair_badge', 64, 64, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    ctx.fillStyle = 'rgba(220, 38, 38, 0.94)';
    ctx.beginPath();
    ctx.arc(cx, cy, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 9, cy + 9);
    ctx.lineTo(cx + 7, cy - 7);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx + 8, cy - 8, 6.5, 0.3, Math.PI * 1.7);
    ctx.fill();
  });

  // 11. Lush Upright 2.5D Trees, Planters & Flowering Bushes
  makeCanvasTexture(scene, 'tree_round', 72, 86, (ctx, w, h) => drawOakTree(ctx, w, h));
  makeCanvasTexture(scene, 'tree_cypress', 64, 94, (ctx, w, h) => drawCypressTree(ctx, w, h));
  makeCanvasTexture(scene, 'tree_palm', 78, 90, (ctx, w, h) => drawPalmTree(ctx, w, h));
  makeCanvasTexture(scene, 'planter_modern', 68, 74, (ctx, w, h) => drawModernPlanter(ctx, w, h));
  makeCanvasTexture(scene, 'bush_round', 54, 44, (ctx, w, h) => drawCozyBush(ctx, w, h, false));
  makeCanvasTexture(scene, 'bush_flower', 54, 44, (ctx, w, h) => drawCozyBush(ctx, w, h, true));

  // 12. Particle textures (spark, smoke, foam, glow)
  makeCanvasTexture(scene, 'p_spark', 20, 20, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 1, w / 2, h / 2, w / 2);
    g.addColorStop(0, '#fffbeb');
    g.addColorStop(0.45, '#f5b841');
    g.addColorStop(1, 'rgba(245, 184, 65, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });

  makeCanvasTexture(scene, 'p_smoke', 32, 32, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(100, 116, 139, 0.85)');
    g.addColorStop(0.6, 'rgba(51, 65, 85, 0.45)');
    g.addColorStop(1, 'rgba(30, 41, 59, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });

  makeCanvasTexture(scene, 'p_foam', 24, 24, (ctx, w, h) => {
    ctx.fillStyle = 'rgba(224, 242, 254, 0.85)';
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(w / 2 - 3, h / 2 - 3, 3, 0, Math.PI * 2);
    ctx.fill();
  });

  makeCanvasTexture(scene, 'p_glow', 96, 96, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255, 232, 163, 0.55)');
    g.addColorStop(0.5, 'rgba(255, 200, 90, 0.16)');
    g.addColorStop(1, 'rgba(255, 180, 60, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}
