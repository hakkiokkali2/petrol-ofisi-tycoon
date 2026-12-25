import Phaser from 'phaser';

/**
 * Procedural 2x supersampled top-down 2.5D vector sprite generator.
 * All vehicles face +X (East / 0 rad) so sprite.rotation = atan2(dy, dx) aligns cleanly.
 */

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
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawVehicleWheels(
  ctx: CanvasRenderingContext2D,
  frontX: number,
  rearX: number,
  halfH: number,
  cy: number,
  w = 18,
  h = 7
): void {
  ctx.fillStyle = '#0c1018';
  const ys = [cy - halfH - 2, cy + halfH - h + 2];
  for (const x of [rearX, frontX]) {
    for (const y of ys) {
      roundRect(ctx, x - w / 2, y, w, h, 3);
      ctx.fill();
    }
  }
}

function drawSedan(ctx: CanvasRenderingContext2D, w: number, h: number, body: string, roof: string): void {
  const cx = w / 2;
  const cy = h / 2;
  // Soft drop shadow
  ctx.fillStyle = 'rgba(3, 8, 18, 0.42)';
  roundRect(ctx, 12, 16, w - 20, h - 24, 18);
  ctx.fill();

  drawVehicleWheels(ctx, w - 34, 34, 24, cy);

  // Main body
  const grad = ctx.createLinearGradient(0, 12, 0, h - 12);
  grad.addColorStop(0, roof);
  grad.addColorStop(0.5, body);
  grad.addColorStop(1, '#0f172a');
  ctx.fillStyle = grad;
  roundRect(ctx, 10, 13, w - 20, h - 26, 17);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Side mirrors
  ctx.fillStyle = body;
  roundRect(ctx, cx + 12, 8, 8, 6, 2);
  ctx.fill();
  roundRect(ctx, cx + 12, h - 14, 8, 6, 2);
  ctx.fill();

  // Hood contour
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx + 22, 22);
  ctx.lineTo(w - 18, 24);
  ctx.moveTo(cx + 22, h - 22);
  ctx.lineTo(w - 18, h - 24);
  ctx.stroke();

  // Windshield (front = right)
  const glass = ctx.createLinearGradient(cx + 6, 16, cx + 26, h - 16);
  glass.addColorStop(0, '#38bdf8');
  glass.addColorStop(0.3, '#1e3a5f');
  glass.addColorStop(1, '#0b1528');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(cx + 8, 19);
  ctx.lineTo(cx + 25, 22);
  ctx.lineTo(cx + 25, h - 22);
  ctx.lineTo(cx + 8, h - 19);
  ctx.closePath();
  ctx.fill();

  // Rear window
  ctx.fillStyle = '#0f1e36';
  ctx.beginPath();
  ctx.moveTo(cx - 26, 21);
  ctx.lineTo(cx - 14, 19);
  ctx.lineTo(cx - 14, h - 19);
  ctx.lineTo(cx - 26, h - 21);
  ctx.closePath();
  ctx.fill();

  // Cabin roof
  ctx.fillStyle = roof;
  roundRect(ctx, cx - 15, 20, 25, h - 40, 7);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  roundRect(ctx, cx - 11, 23, 17, 6, 3);
  ctx.fill();

  // Headlights (front = right)
  ctx.fillStyle = '#fef9c3';
  roundRect(ctx, w - 16, 17, 6, 10, 3);
  ctx.fill();
  roundRect(ctx, w - 16, h - 27, 6, 10, 3);
  ctx.fill();

  // Taillights (rear = left)
  ctx.fillStyle = '#ef4444';
  roundRect(ctx, 10, 17, 5, 10, 2);
  ctx.fill();
  roundRect(ctx, 10, h - 27, 5, 10, 2);
  ctx.fill();
}

function drawSuv(ctx: CanvasRenderingContext2D, w: number, h: number, body: string, accent: string): void {
  const cx = w / 2;
  const cy = h / 2;
  ctx.fillStyle = 'rgba(3, 8, 18, 0.44)';
  roundRect(ctx, 11, 15, w - 18, h - 22, 16);
  ctx.fill();

  drawVehicleWheels(ctx, w - 34, 34, 27, cy, 20, 8);

  const grad = ctx.createLinearGradient(0, 12, 0, h - 12);
  grad.addColorStop(0, accent);
  grad.addColorStop(0.55, body);
  grad.addColorStop(1, '#0d1526');
  ctx.fillStyle = grad;
  roundRect(ctx, 10, 12, w - 20, h - 24, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Windshield
  ctx.fillStyle = '#193253';
  roundRect(ctx, cx + 10, 18, 18, h - 36, 5);
  ctx.fill();

  // Long SUV cabin roof + silver roof rails
  ctx.fillStyle = accent;
  roundRect(ctx, 22, 18, cx - 10, h - 36, 7);
  ctx.fill();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(26, 22);
  ctx.lineTo(cx + 8, 22);
  ctx.moveTo(26, h - 22);
  ctx.lineTo(cx + 8, h - 22);
  ctx.stroke();

  // Sunroof glass
  ctx.fillStyle = '#0f1f3a';
  roundRect(ctx, cx - 14, 25, 18, h - 50, 4);
  ctx.fill();

  // Lights
  ctx.fillStyle = '#fef9c3';
  roundRect(ctx, w - 15, 16, 6, 11, 2);
  ctx.fill();
  roundRect(ctx, w - 15, h - 27, 6, 11, 2);
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  roundRect(ctx, 10, 16, 5, 11, 2);
  ctx.fill();
  roundRect(ctx, 10, h - 27, 5, 11, 2);
  ctx.fill();
}

function drawMinibus(ctx: CanvasRenderingContext2D, w: number, h: number, body: string, stripe: string): void {
  const cy = h / 2;
  ctx.fillStyle = 'rgba(3, 8, 18, 0.46)';
  roundRect(ctx, 10, 15, w - 16, h - 22, 14);
  ctx.fill();

  drawVehicleWheels(ctx, w - 34, 34, 28, cy, 20, 8);

  ctx.fillStyle = body;
  roundRect(ctx, 10, 12, w - 20, h - 24, 13);
  ctx.fill();
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Accent band along sides
  ctx.fillStyle = stripe;
  ctx.fillRect(16, 15, w - 36, 5);
  ctx.fillRect(16, h - 20, w - 36, 5);

  // Broad windshield
  ctx.fillStyle = '#1e3a5f';
  roundRect(ctx, w - 36, 17, 16, h - 34, 5);
  ctx.fill();

  // Roof AC unit & ribs
  ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
  roundRect(ctx, 26, 22, w - 70, h - 44, 6);
  ctx.fill();
  ctx.fillStyle = '#cbd5e1';
  roundRect(ctx, w * 0.42, cy - 11, 22, 22, 5);
  ctx.fill();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Headlights & Taillights
  ctx.fillStyle = '#fef9c3';
  roundRect(ctx, w - 14, 16, 5, 11, 2);
  ctx.fill();
  roundRect(ctx, w - 14, h - 27, 5, 11, 2);
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  roundRect(ctx, 10, 16, 5, 11, 2);
  ctx.fill();
  roundRect(ctx, 10, h - 27, 5, 11, 2);
  ctx.fill();
}

function drawVipSportsCar(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const cx = w / 2;
  const cy = h / 2;
  // Subtle golden ambient shadow
  ctx.fillStyle = 'rgba(245, 184, 65, 0.16)';
  roundRect(ctx, 8, 9, w - 12, h - 18, 22);
  ctx.fill();

  ctx.fillStyle = 'rgba(3, 8, 18, 0.5)';
  roundRect(ctx, 12, 16, w - 20, h - 24, 18);
  ctx.fill();

  drawVehicleWheels(ctx, w - 32, 34, 25, cy, 20, 7);

  // Sleek obsidian sports chassis
  const bodyGrad = ctx.createLinearGradient(0, 12, 0, h - 12);
  bodyGrad.addColorStop(0, '#273449');
  bodyGrad.addColorStop(0.5, '#0f172a');
  bodyGrad.addColorStop(1, '#060a14');
  ctx.fillStyle = bodyGrad;
  roundRect(ctx, 10, 13, w - 20, h - 26, 20);
  ctx.fill();
  ctx.strokeStyle = '#f5b841';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Twin gold racing stripes!
  ctx.fillStyle = '#f5b841';
  ctx.fillRect(14, cy - 6, w - 28, 4);
  ctx.fillRect(14, cy + 2, w - 28, 4);

  // Aerodynamic rear spoiler
  ctx.fillStyle = '#f5b841';
  roundRect(ctx, 12, 15, 7, h - 30, 3);
  ctx.fill();

  // Swept cockpit glass
  const cockpit = ctx.createLinearGradient(cx - 16, 18, cx + 28, h - 18);
  cockpit.addColorStop(0, '#0b1322');
  cockpit.addColorStop(0.55, '#1e3a5f');
  cockpit.addColorStop(1, '#38bdf8');
  ctx.fillStyle = cockpit;
  ctx.beginPath();
  ctx.moveTo(cx - 18, 21);
  ctx.lineTo(cx + 26, 20);
  ctx.quadraticCurveTo(cx + 34, cy, cx + 26, h - 20);
  ctx.lineTo(cx - 18, h - 21);
  ctx.quadraticCurveTo(cx - 26, cy, cx - 18, 21);
  ctx.closePath();
  ctx.fill();

  // Sharp LED DRL headlights
  ctx.fillStyle = '#fef08a';
  roundRect(ctx, w - 18, 16, 8, 9, 3);
  ctx.fill();
  roundRect(ctx, w - 18, h - 25, 8, 9, 3);
  ctx.fill();

  // Full-width crimson LED taillight strip
  ctx.fillStyle = '#ef4444';
  roundRect(ctx, 10, 19, 4, h - 38, 2);
  ctx.fill();
}

function drawTankerTruck(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const cy = h / 2;
  // Drop shadow
  ctx.fillStyle = 'rgba(3, 8, 18, 0.48)';
  roundRect(ctx, 10, 16, w - 16, h - 22, 14);
  ctx.fill();

  // 3 axles of heavy wheels
  drawVehicleWheels(ctx, w - 28, 36, 30, cy, 20, 8);
  drawVehicleWheels(ctx, 74, 74, 30, cy, 20, 8);

  // Trailer coupling
  ctx.fillStyle = '#334155';
  ctx.fillRect(w - 64, cy - 10, 18, 20);

  // Metallic cylindrical fuel tank body
  const tankGrad = ctx.createLinearGradient(0, 12, 0, h - 12);
  tankGrad.addColorStop(0, '#f8fafc');
  tankGrad.addColorStop(0.35, '#e2e8f0');
  tankGrad.addColorStop(0.75, '#94a3b8');
  tankGrad.addColorStop(1, '#475569');
  ctx.fillStyle = tankGrad;
  roundRect(ctx, 12, 12, w - 72, h - 24, 18);
  ctx.fill();
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Crimson & Gold Petrol Ofisi tanker stripes
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(24, cy - 9, w - 96, 10);
  ctx.fillStyle = '#f5b841';
  ctx.fillRect(24, cy + 2, w - 96, 5);

  // 3 Top safety hatches
  for (const hx of [42, 76, 110]) {
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(hx, cy, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  // Crimson Truck Cab (front = right)
  const cabGrad = ctx.createLinearGradient(0, 14, 0, h - 14);
  cabGrad.addColorStop(0, '#ef4444');
  cabGrad.addColorStop(0.6, '#b91c1c');
  cabGrad.addColorStop(1, '#7f1d1d');
  ctx.fillStyle = cabGrad;
  roundRect(ctx, w - 54, 14, 44, h - 28, 10);
  ctx.fill();
  ctx.strokeStyle = '#f5b841';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Cab windshield
  ctx.fillStyle = '#1e3a5f';
  roundRect(ctx, w - 28, 19, 13, h - 38, 4);
  ctx.fill();

  // Amber beacon lights on cab roof
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.arc(w - 38, cy - 11, 4, 0, Math.PI * 2);
  ctx.arc(w - 38, cy + 11, 4, 0, Math.PI * 2);
  ctx.fill();

  // Bright headlights
  ctx.fillStyle = '#fef9c3';
  roundRect(ctx, w - 13, 18, 5, 11, 2);
  ctx.fill();
  roundRect(ctx, w - 13, h - 29, 5, 11, 2);
  ctx.fill();
}

function drawTourBus(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const cy = h / 2;
  // Soft drop shadow
  ctx.fillStyle = 'rgba(3, 8, 18, 0.48)';
  roundRect(ctx, 10, 15, w - 16, h - 22, 13);
  ctx.fill();

  // Rear twin axles + front steering axle
  drawVehicleWheels(ctx, w - 30, 30, 29, cy, 19, 7);
  drawVehicleWheels(ctx, 54, 54, 29, cy, 17, 7);

  // Main coach shell (pearl white roof with deep navy flanks)
  const bodyGrad = ctx.createLinearGradient(0, 10, 0, h - 10);
  bodyGrad.addColorStop(0, '#0f2547');
  bodyGrad.addColorStop(0.18, '#f8fafc');
  bodyGrad.addColorStop(0.82, '#e2e8f0');
  bodyGrad.addColorStop(1, '#0b1930');
  ctx.fillStyle = bodyGrad;
  roundRect(ctx, 8, 10, w - 16, h - 20, 12);
  ctx.fill();
  ctx.strokeStyle = '#1e3a5f';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Navy window perimeter strip
  ctx.fillStyle = '#10264a';
  ctx.fillRect(14, 13, w - 36, 5);
  ctx.fillRect(14, h - 18, w - 36, 5);

  // Crimson & gold dynamic livery stripes
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(16, 20, w - 42, 4);
  ctx.fillRect(16, h - 24, w - 42, 4);
  ctx.fillStyle = '#f5b841';
  ctx.fillRect(24, 25, w - 58, 2.5);
  ctx.fillRect(24, h - 27.5, w - 58, 2.5);

  // Panoramic front windshield (right = +X)
  const glass = ctx.createLinearGradient(w - 30, 14, w - 10, h - 14);
  glass.addColorStop(0, '#38bdf8');
  glass.addColorStop(0.45, '#1e3a5f');
  glass.addColorStop(1, '#0b1528');
  ctx.fillStyle = glass;
  roundRect(ctx, w - 28, 13, 19, h - 26, 6);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Extended coach side mirrors
  ctx.fillStyle = '#0f172a';
  roundRect(ctx, w - 20, 5, 9, 5, 2);
  ctx.fill();
  roundRect(ctx, w - 20, h - 10, 9, 5, 2);
  ctx.fill();

  // Dual roof AC pods + emergency skylights
  ctx.fillStyle = '#cbd5e1';
  roundRect(ctx, 32, cy - 11, 28, 22, 5);
  ctx.fill();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  roundRect(ctx, w - 66, cy - 11, 24, 22, 5);
  ctx.fill();
  ctx.stroke();

  // AC fan grilles
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.arc(41, cy, 5.5, 0, Math.PI * 2);
  ctx.arc(52, cy, 5.5, 0, Math.PI * 2);
  ctx.arc(w - 54, cy, 5.5, 0, Math.PI * 2);
  ctx.fill();

  // Dark sunroof hatch in middle
  ctx.fillStyle = '#1e293b';
  roundRect(ctx, 72, cy - 8, 14, 16, 3);
  ctx.fill();

  // LED headlights & rear taillights
  ctx.fillStyle = '#fef9c3';
  roundRect(ctx, w - 12, 15, 5, 10, 2);
  ctx.fill();
  roundRect(ctx, w - 12, h - 25, 5, 10, 2);
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  roundRect(ctx, 8, 14, 4, 11, 2);
  ctx.fill();
  roundRect(ctx, 8, h - 25, 4, 11, 2);
  ctx.fill();
}

function drawHeavyTruck(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const cy = h / 2;
  // Soft drop shadow
  ctx.fillStyle = 'rgba(3, 8, 18, 0.5)';
  roundRect(ctx, 9, 15, w - 15, h - 22, 10);
  ctx.fill();

  // 3-axle trailer wheels + cab axles
  drawVehicleWheels(ctx, w - 24, 26, 30, cy, 18, 7.5);
  drawVehicleWheels(ctx, 48, 48, 30, cy, 18, 7.5);
  drawVehicleWheels(ctx, w - 58, 70, 30, cy, 17, 7.5);

  // Fifth-wheel coupling hitch
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(w - 60, cy - 11, 18, 22);

  // Long freight cargo trailer (rear = left)
  const trGrad = ctx.createLinearGradient(0, 10, 0, h - 10);
  trGrad.addColorStop(0, '#f8fafc');
  trGrad.addColorStop(0.5, '#e2e8f0');
  trGrad.addColorStop(0.88, '#cbd5e1');
  trGrad.addColorStop(1, '#94a3b8');
  ctx.fillStyle = trGrad;
  roundRect(ctx, 8, 11, w - 64, h - 22, 6);
  ctx.fill();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Subtle ribbed roof reinforcement lines
  ctx.strokeStyle = 'rgba(51, 65, 85, 0.14)';
  ctx.lineWidth = 2;
  for (let rx = 22; rx < w - 64; rx += 14) {
    ctx.beginPath();
    ctx.moveTo(rx, 14);
    ctx.lineTo(rx, h - 14);
    ctx.stroke();
  }

  // Crimson & gold freight livery stripes along trailer
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(14, 15, w - 76, 6);
  ctx.fillRect(14, h - 21, w - 76, 6);
  ctx.fillStyle = '#f5b841';
  ctx.fillRect(14, 22, w - 76, 3.5);
  ctx.fillRect(14, h - 25.5, w - 76, 3.5);

  // Center metallic stripe logo bar
  ctx.fillStyle = '#0f2547';
  roundRect(ctx, 32, cy - 5, 58, 10, 3);
  ctx.fill();
  ctx.fillStyle = '#f5b841';
  ctx.fillRect(38, cy - 1.5, 46, 3);

  // Metallic silver/slate semi-truck cab (front = right)
  const cabGrad = ctx.createLinearGradient(0, 14, 0, h - 14);
  cabGrad.addColorStop(0, '#94a3b8');
  cabGrad.addColorStop(0.35, '#64748b');
  cabGrad.addColorStop(0.8, '#334155');
  cabGrad.addColorStop(1, '#1e293b');
  ctx.fillStyle = cabGrad;
  roundRect(ctx, w - 48, 14, 40, h - 28, 9);
  ctx.fill();
  ctx.strokeStyle = '#f5b841';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Cab roof fairing trim
  ctx.fillStyle = '#dc2626';
  roundRect(ctx, w - 46, 17, 10, h - 34, 4);
  ctx.fill();

  // Wide cab windshield
  const glass = ctx.createLinearGradient(w - 28, 18, w - 12, h - 18);
  glass.addColorStop(0, '#38bdf8');
  glass.addColorStop(0.4, '#1e3a5f');
  glass.addColorStop(1, '#0b1528');
  ctx.fillStyle = glass;
  roundRect(ctx, w - 26, 19, 13, h - 38, 4);
  ctx.fill();

  // Dual heavy side mirrors
  ctx.fillStyle = '#0f172a';
  roundRect(ctx, w - 20, 8, 7, 5, 2);
  ctx.fill();
  roundRect(ctx, w - 20, h - 13, 7, 5, 2);
  ctx.fill();

  // Amber marker lights
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.arc(w - 30, 19, 2.6, 0, Math.PI * 2);
  ctx.arc(w - 30, h - 19, 2.6, 0, Math.PI * 2);
  ctx.fill();

  // Headlights & trailer taillights
  ctx.fillStyle = '#fef9c3';
  roundRect(ctx, w - 12, 18, 5, 11, 2);
  ctx.fill();
  roundRect(ctx, w - 12, h - 29, 5, 11, 2);
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  roundRect(ctx, 8, 15, 4, 11, 2);
  ctx.fill();
  roundRect(ctx, 8, h - 26, 4, 11, 2);
  ctx.fill();
}

function drawEvSedan(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  body: string,
  roof: string,
  accent: string
): void {
  const cx = w / 2;
  const cy = h / 2;
  // Subtle electric glow halo
  ctx.fillStyle = accent === '#22d3ee' ? 'rgba(34, 211, 238, 0.14)' : 'rgba(16, 185, 129, 0.14)';
  roundRect(ctx, 8, 10, w - 14, h - 20, 20);
  ctx.fill();

  // Soft drop shadow
  ctx.fillStyle = 'rgba(3, 8, 18, 0.42)';
  roundRect(ctx, 12, 16, w - 20, h - 24, 18);
  ctx.fill();

  drawVehicleWheels(ctx, w - 34, 34, 24, cy, 18, 6.5);

  // Sleek aerodynamic body
  const grad = ctx.createLinearGradient(0, 12, 0, h - 12);
  grad.addColorStop(0, roof);
  grad.addColorStop(0.55, body);
  grad.addColorStop(1, '#1e293b');
  ctx.fillStyle = grad;
  roundRect(ctx, 10, 13, w - 20, h - 26, 19);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Flush side mirrors
  ctx.fillStyle = body;
  roundRect(ctx, cx + 12, 9, 8, 5, 2);
  ctx.fill();
  roundRect(ctx, cx + 12, h - 14, 8, 5, 2);
  ctx.fill();

  // Full panoramic glass canopy roof
  const glass = ctx.createLinearGradient(cx - 28, 18, cx + 26, h - 18);
  glass.addColorStop(0, '#0f172a');
  glass.addColorStop(0.5, '#1e3a5f');
  glass.addColorStop(1, '#38bdf8');
  ctx.fillStyle = glass;
  roundRect(ctx, cx - 26, 18, 52, h - 36, 10);
  ctx.fill();

  // Glossy roof specular highlight
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  roundRect(ctx, cx - 10, 21, 20, 6, 3);
  ctx.fill();

  // Subtle accent side trim strips
  ctx.fillStyle = accent;
  ctx.fillRect(cx - 16, 14, 32, 2.5);
  ctx.fillRect(cx - 16, h - 16.5, 32, 2.5);

  // Full-width glowing front EV LED lightbar (front = right)
  ctx.fillStyle = '#e0f2fe';
  roundRect(ctx, w - 15, 18, 4.5, h - 36, 2);
  ctx.fill();
  ctx.fillStyle = '#22d3ee';
  roundRect(ctx, w - 17, 20, 3, h - 40, 1.5);
  ctx.fill();

  // Sleek rear LED taillight bar (rear = left)
  ctx.fillStyle = '#ef4444';
  roundRect(ctx, 11, 19, 3.5, h - 38, 1.8);
  ctx.fill();
}

function drawTurkishTaxi(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const cx = w / 2;
  const cy = h / 2;

  // Soft ground drop shadow
  ctx.fillStyle = 'rgba(3, 8, 18, 0.42)';
  roundRect(ctx, 12, 16, w - 20, h - 24, 18);
  ctx.fill();

  drawVehicleWheels(ctx, w - 34, 34, 24, cy);

  // Authentic Turkish yellow taxi body with realistic metallic highlight gradient
  const bodyGrad = ctx.createLinearGradient(0, 12, 0, h - 12);
  bodyGrad.addColorStop(0, '#fef08a');
  bodyGrad.addColorStop(0.22, '#facc15');
  bodyGrad.addColorStop(0.68, '#eab308');
  bodyGrad.addColorStop(1, '#ca8a04');
  ctx.fillStyle = bodyGrad;
  roundRect(ctx, 10, 13, w - 20, h - 26, 17);
  ctx.fill();
  ctx.strokeStyle = '#a16207';
  ctx.lineWidth = 1.9;
  ctx.stroke();

  // Subtle top metallic edge sheen
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
  ctx.lineWidth = 1.2;
  roundRect(ctx, 11.5, 14.5, w - 23, h - 29, 15.5);
  ctx.stroke();

  // Subtle black-and-white checkered stripe along upper & lower side door trim
  const checkerStart = 26;
  const checkerEnd = w - 28;
  const sq = 4;
  for (let x = checkerStart, idx = 0; x < checkerEnd; x += sq, idx++) {
    const first = idx % 2 === 0 ? '#0f172a' : '#f8fafc';
    const second = idx % 2 === 0 ? '#f8fafc' : '#0f172a';
    // Upper door trim
    ctx.fillStyle = first;
    ctx.fillRect(x, 14.8, sq, 2.2);
    ctx.fillStyle = second;
    ctx.fillRect(x, 17, sq, 2.1);
    // Lower door trim
    ctx.fillStyle = second;
    ctx.fillRect(x, h - 19.1, sq, 2.1);
    ctx.fillStyle = first;
    ctx.fillRect(x, h - 17, sq, 2.2);
  }

  // Side mirrors (front-offset matching sedan geometry)
  ctx.fillStyle = '#eab308';
  ctx.strokeStyle = '#a16207';
  ctx.lineWidth = 1.1;
  roundRect(ctx, cx + 12, 8, 8, 6, 2);
  ctx.fill();
  ctx.stroke();
  roundRect(ctx, cx + 12, h - 14, 8, 6, 2);
  ctx.fill();
  ctx.stroke();

  // Subtle hood & trunk body contour lines
  ctx.strokeStyle = 'rgba(161, 98, 7, 0.35)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(cx + 22, 22);
  ctx.lineTo(w - 17, 24);
  ctx.moveTo(cx + 22, h - 22);
  ctx.lineTo(w - 17, h - 24);
  ctx.moveTo(20, 21);
  ctx.lineTo(20, h - 21);
  ctx.stroke();

  // Dark tinted front windshield (front = +X)
  const frontGlass = ctx.createLinearGradient(cx + 6, 18, cx + 26, h - 18);
  frontGlass.addColorStop(0, '#334155');
  frontGlass.addColorStop(0.32, '#1e293b');
  frontGlass.addColorStop(1, '#090f1d');
  ctx.fillStyle = frontGlass;
  ctx.beginPath();
  ctx.moveTo(cx + 8, 19.5);
  ctx.lineTo(cx + 25, 22.5);
  ctx.lineTo(cx + 25, h - 22.5);
  ctx.lineTo(cx + 8, h - 19.5);
  ctx.closePath();
  ctx.fill();
  // Crisp glass reflection streak
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.24)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(cx + 12, 22);
  ctx.lineTo(cx + 21, 24.5);
  ctx.stroke();

  // Dark tinted rear windshield (rear = -X)
  const rearGlass = ctx.createLinearGradient(cx - 26, 20, cx - 14, h - 20);
  rearGlass.addColorStop(0, '#0b1220');
  rearGlass.addColorStop(0.55, '#1e293b');
  rearGlass.addColorStop(1, '#0f172a');
  ctx.fillStyle = rearGlass;
  ctx.beginPath();
  ctx.moveTo(cx - 26, 21.5);
  ctx.lineTo(cx - 14, 19.5);
  ctx.lineTo(cx - 14, h - 19.5);
  ctx.lineTo(cx - 26, h - 21.5);
  ctx.closePath();
  ctx.fill();

  // Cabin roof panel with subtle metallic sheen
  const roofGrad = ctx.createLinearGradient(0, 20, 0, h - 20);
  roofGrad.addColorStop(0, '#fde047');
  roofGrad.addColorStop(0.5, '#facc15');
  roofGrad.addColorStop(1, '#eab308');
  ctx.fillStyle = roofGrad;
  roundRect(ctx, cx - 15, 20, 25, h - 40, 7);
  ctx.fill();
  ctx.strokeStyle = 'rgba(161, 98, 7, 0.42)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  roundRect(ctx, cx - 12, 22, 18, 4.5, 2);
  ctx.fill();

  // Roof-mounted rectangular white/amber taxi sign box ("TAKSİ")
  const signCx = cx - 2.5;
  // Subtle roof cast shadow under sign box
  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  roundRect(ctx, signCx - 4, cy - 10.5, 10, 23, 3);
  ctx.fill();
  // Sign housing bezel
  ctx.fillStyle = '#1e293b';
  roundRect(ctx, signCx - 5, cy - 11.5, 10, 23, 2.8);
  ctx.fill();
  // Illuminated white center & warm amber end trim
  ctx.fillStyle = '#f59e0b';
  roundRect(ctx, signCx - 3.6, cy - 10.2, 7.2, 20.4, 2);
  ctx.fill();
  ctx.fillStyle = '#fffbeb';
  roundRect(ctx, signCx - 3.6, cy - 7.8, 7.2, 15.6, 1.4);
  ctx.fill();

  // Crisp micro-marking "TAKSİ"
  ctx.save();
  ctx.translate(signCx, cy);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = '#0f172a';
  ctx.font = '800 4.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TAKSİ', 0, 0.35);
  ctx.restore();

  // Crisp headlights (right / front +X)
  ctx.fillStyle = '#fef9c3';
  ctx.strokeStyle = 'rgba(161, 98, 7, 0.55)';
  ctx.lineWidth = 0.9;
  roundRect(ctx, w - 16, 17, 6, 10, 3);
  ctx.fill();
  ctx.stroke();
  roundRect(ctx, w - 16, h - 27, 6, 10, 3);
  ctx.fill();
  ctx.stroke();

  // Crisp red taillights (left / rear -X)
  ctx.fillStyle = '#dc2626';
  roundRect(ctx, 10, 17, 5, 10, 2);
  ctx.fill();
  roundRect(ctx, 10, h - 27, 5, 10, 2);
  ctx.fill();
  ctx.fillStyle = '#f87171';
  ctx.fillRect(11.2, 19, 2.2, 6);
  ctx.fillRect(11.2, h - 25, 2.2, 6);
}

function drawDeliveryVan(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const cy = h / 2;

  // Soft ground drop shadow
  ctx.fillStyle = 'rgba(3, 8, 18, 0.44)';
  roundRect(ctx, 11, 15, w - 17, h - 22, 11);
  ctx.fill();

  drawVehicleWheels(ctx, w - 30, 32, 26, cy, 19, 7.5);

  // Subtle dark gray front (+X) and rear (-X) bumper trim
  ctx.fillStyle = '#334155';
  roundRect(ctx, 8.5, 14, 7, h - 28, 3);
  ctx.fill();
  roundRect(ctx, w - 15.5, 14.5, 7, h - 29, 4);
  ctx.fill();

  // Commercial white panel van unibody shell
  const bodyGrad = ctx.createLinearGradient(0, 11, 0, h - 11);
  bodyGrad.addColorStop(0, '#ffffff');
  bodyGrad.addColorStop(0.32, '#f8fafc');
  bodyGrad.addColorStop(0.78, '#e2e8f0');
  bodyGrad.addColorStop(1, '#cbd5e1');
  ctx.fillStyle = bodyGrad;
  roundRect(ctx, 11, 12, w - 22, h - 24, 10);
  ctx.fill();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Subtle dark gray side rub-strip along flanks
  ctx.fillStyle = 'rgba(71, 85, 105, 0.32)';
  ctx.fillRect(16, 13.5, w - 36, 2.2);
  ctx.fillRect(16, h - 15.7, w - 36, 2.2);

  // Side mirrors near front cab A-pillar
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1;
  roundRect(ctx, w - 35, 7, 7.5, 5.5, 2);
  ctx.fill();
  ctx.stroke();
  roundRect(ctx, w - 35, h - 12.5, 7.5, 5.5, 2);
  ctx.fill();
  ctx.stroke();

  // Long enclosed white cargo roof panel (no rear passenger window)
  const roofX = 16;
  const roofW = w - 58;
  ctx.fillStyle = '#f8fafc';
  roundRect(ctx, roofX, 17, roofW, h - 34, 4);
  ctx.fill();
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.34)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Subtle stamped longitudinal roof ribbing lines across cargo roof
  const ribYs = [22, 28, cy, h - 28, h - 22];
  for (const ry of ribYs) {
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.24)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(roofX + 5, ry);
    ctx.lineTo(roofX + roofW - 5, ry);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(roofX + 5, ry - 1.2);
    ctx.lineTo(roofX + roofW - 5, ry - 1.2);
    ctx.stroke();
  }

  // Transverse structural roof panel seam between cab bulkhead and cargo bay
  ctx.strokeStyle = 'rgba(71, 85, 105, 0.35)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(w - 41, 14);
  ctx.lineTo(w - 41, h - 14);
  ctx.stroke();

  // Subtle rear double-door seam & hinge/latch hardware at -X
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(10.5, cy);
  ctx.lineTo(16, cy);
  ctx.stroke();
  // Small rear door hinges & handle recess
  ctx.fillStyle = '#475569';
  ctx.fillRect(10.5, 21, 2.5, 3.5);
  ctx.fillRect(10.5, h - 24.5, 2.5, 3.5);
  ctx.fillRect(11.5, cy - 3.5, 2, 2);
  ctx.fillRect(11.5, cy + 1.5, 2, 2);

  // Compact cab windshield near the front (+X)
  const cabGlass = ctx.createLinearGradient(w - 37, 17, w - 20, h - 17);
  cabGlass.addColorStop(0, '#334155');
  cabGlass.addColorStop(0.35, '#1e293b');
  cabGlass.addColorStop(1, '#0b1220');
  ctx.fillStyle = cabGlass;
  ctx.beginPath();
  ctx.moveTo(w - 37, 17.5);
  ctx.lineTo(w - 22, 19.5);
  ctx.lineTo(w - 22, h - 19.5);
  ctx.lineTo(w - 37, h - 17.5);
  ctx.closePath();
  ctx.fill();
  // Subtle glass reflection
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.25)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(w - 33, 20.5);
  ctx.lineTo(w - 25, 22);
  ctx.stroke();

  // Dark gray wiper cowl & short front hood contour
  ctx.fillStyle = '#334155';
  ctx.fillRect(w - 22, 21, 2.4, h - 42);
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.35)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(w - 19, 22);
  ctx.lineTo(w - 13, 23);
  ctx.moveTo(w - 19, h - 22);
  ctx.lineTo(w - 13, h - 23);
  ctx.stroke();

  // Crisp headlights (front = +X)
  ctx.fillStyle = '#fef9c3';
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 0.9;
  roundRect(ctx, w - 15.5, 16, 5.5, 10.5, 2.5);
  ctx.fill();
  ctx.stroke();
  roundRect(ctx, w - 15.5, h - 26.5, 5.5, 10.5, 2.5);
  ctx.fill();
  ctx.stroke();

  // Crisp red taillights (rear = -X)
  ctx.fillStyle = '#dc2626';
  roundRect(ctx, 10.5, 15.5, 4.5, 10, 2);
  ctx.fill();
  roundRect(ctx, 10.5, h - 25.5, 4.5, 10, 2);
  ctx.fill();
  ctx.fillStyle = '#f87171';
  ctx.fillRect(11.5, 17.5, 2, 6);
  ctx.fillRect(11.5, h - 23.5, 2, 6);
}

function drawPedestrian(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  jacket: string,
  hair: string
): void {
  const cx = w / 2;
  const cy = h / 2;
  // Drop shadow
  ctx.fillStyle = 'rgba(2, 6, 23, 0.36)';
  ctx.beginPath();
  ctx.arc(cx + 1, cy + 2, 9.5, 0, Math.PI * 2);
  ctx.fill();

  // Shoulders / jacket (facing +X)
  ctx.fillStyle = jacket;
  roundRect(ctx, cx - 5.5, cy - 10, 11, 20, 5.5);
  ctx.fill();
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Head
  ctx.fillStyle = '#f1c27d';
  ctx.beginPath();
  ctx.arc(cx + 1.2, cy, 5.4, 0, Math.PI * 2);
  ctx.fill();

  // Hair / cap covering rear half
  ctx.fillStyle = hair;
  ctx.beginPath();
  ctx.arc(cx - 0.3, cy, 5.2, Math.PI * 0.45, Math.PI * 1.55);
  ctx.closePath();
  ctx.fill();
}

function drawMudOverlay(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const splatters: [number, number, number, number, number][] = [
    [22, 18, 14, 7, 0.48],
    [34, 52, 16, 8, 0.52],
    [52, 15, 11, 6, 0.42],
    [68, 56, 13, 6.5, 0.44],
    [88, 22, 12, 6, 0.38],
    [94, 48, 14, 7, 0.46],
    [26, 36, 10, 5, 0.34],
    [62, 34, 9, 4.5, 0.3],
    [45, 23, 6, 3, 0.4],
    [79, 42, 8, 4, 0.35],
    [104, 34, 5, 3, 0.38],
  ];
  for (const [x, y, rx, ry, alpha] of splatters) {
    ctx.fillStyle = `rgba(92, 58, 33, ${alpha})`;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, ((x * 7 + y * 3) % 10) * 0.1 - 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Tiny speck droplets
  ctx.fillStyle = 'rgba(69, 41, 20, 0.52)';
  const dots: [number, number, number][] = [
    [18, 28, 2.5], [40, 14, 2.2], [58, 50, 2.8], [76, 16, 2.1],
    [98, 26, 2.4], [84, 58, 2.6], [30, 60, 2], [48, 44, 2.1],
    [70, 26, 1.9], [106, 46, 2.2],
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
  // Dark organic multi-lobed spill base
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

  // Subtle iridescent rainbow sheen
  const sheen = ctx.createRadialGradient(cx - 4, cy - 3, 2, cx, cy, 22);
  sheen.addColorStop(0, 'rgba(56, 189, 248, 0.34)');
  sheen.addColorStop(0.35, 'rgba(168, 85, 247, 0.26)');
  sheen.addColorStop(0.68, 'rgba(16, 185, 129, 0.18)');
  sheen.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = sheen;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 18, 12, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // Glossy liquid specular streak
  ctx.fillStyle = 'rgba(226, 232, 240, 0.28)';
  ctx.beginPath();
  ctx.ellipse(cx - 6, cy - 5, 6, 2.2, -0.35, 0, Math.PI * 2);
  ctx.fill();
}

function drawTaxi(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const cx = w / 2;
  const cy = h / 2;
  // Soft drop shadow
  ctx.fillStyle = 'rgba(3, 8, 18, 0.42)';
  roundRect(ctx, 12, 16, w - 20, h - 24, 18);
  ctx.fill();

  drawVehicleWheels(ctx, w - 34, 34, 24, cy);

  // Classic Turkish yellow taxi body
  const grad = ctx.createLinearGradient(0, 12, 0, h - 12);
  grad.addColorStop(0, '#fde047');
  grad.addColorStop(0.45, '#facc15');
  grad.addColorStop(0.85, '#eab308');
  grad.addColorStop(1, '#a16207');
  ctx.fillStyle = grad;
  roundRect(ctx, 10, 13, w - 20, h - 26, 17);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120, 53, 15, 0.45)';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Black-and-white checkered taxi side accent strips along both flanks
  const checkerStart = 24;
  const checkerEnd = w - 26;
  const sq = 4;
  for (let x = checkerStart, idx = 0; x < checkerEnd; x += sq, idx++) {
    const fillA = idx % 2 === 0 ? '#0f172a' : '#f8fafc';
    const fillB = idx % 2 === 0 ? '#f8fafc' : '#0f172a';
    // Top flank
    ctx.fillStyle = fillA;
    ctx.fillRect(x, 14.5, sq, 2.5);
    ctx.fillStyle = fillB;
    ctx.fillRect(x, 17, sq, 2.2);
    // Bottom flank
    ctx.fillStyle = fillB;
    ctx.fillRect(x, h - 19.2, sq, 2.2);
    ctx.fillStyle = fillA;
    ctx.fillRect(x, h - 17, sq, 2.5);
  }

  // Side mirrors
  ctx.fillStyle = '#eab308';
  roundRect(ctx, cx + 12, 8, 8, 6, 2);
  ctx.fill();
  roundRect(ctx, cx + 12, h - 14, 8, 6, 2);
  ctx.fill();

  // Hood contour
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(cx + 22, 23);
  ctx.lineTo(w - 18, 25);
  ctx.moveTo(cx + 22, h - 23);
  ctx.lineTo(w - 18, h - 25);
  ctx.stroke();

  // Windshield (front = right)
  const glass = ctx.createLinearGradient(cx + 6, 18, cx + 26, h - 18);
  glass.addColorStop(0, '#38bdf8');
  glass.addColorStop(0.35, '#1e3a5f');
  glass.addColorStop(1, '#0b1528');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(cx + 8, 20);
  ctx.lineTo(cx + 25, 23);
  ctx.lineTo(cx + 25, h - 23);
  ctx.lineTo(cx + 8, h - 20);
  ctx.closePath();
  ctx.fill();

  // Rear window
  ctx.fillStyle = '#0f1e36';
  ctx.beginPath();
  ctx.moveTo(cx - 26, 22);
  ctx.lineTo(cx - 14, 20);
  ctx.lineTo(cx - 14, h - 20);
  ctx.lineTo(cx - 26, h - 22);
  ctx.closePath();
  ctx.fill();

  // Cabin roof
  ctx.fillStyle = '#facc15';
  roundRect(ctx, cx - 15, 20, 25, h - 40, 7);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  roundRect(ctx, cx - 12, 22, 18, 5, 2.5);
  ctx.fill();

  // Subtle roof "TAKSİ" light box (mounted perpendicular to travel direction)
  ctx.fillStyle = '#0f172a';
  roundRect(ctx, cx - 5, cy - 11, 10, 22, 3);
  ctx.fill();
  ctx.fillStyle = '#fffbeb';
  roundRect(ctx, cx - 3.5, cy - 9.5, 7, 19, 2);
  ctx.fill();
  ctx.fillStyle = '#d97706';
  ctx.fillRect(cx - 2.5, cy - 8, 5, 2);
  ctx.fillRect(cx - 2.5, cy + 6, 5, 2);
  // Crisp rotated mini TAKSİ lettering on light box
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = '#0f172a';
  ctx.font = '800 4.6px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TAKSİ', 0, 0.3);
  ctx.restore();

  // Headlights & Taillights
  ctx.fillStyle = '#fef9c3';
  roundRect(ctx, w - 16, 17, 6, 10, 3);
  ctx.fill();
  roundRect(ctx, w - 16, h - 27, 6, 10, 3);
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  roundRect(ctx, 10, 17, 5, 10, 2);
  ctx.fill();
  roundRect(ctx, 10, h - 27, 5, 10, 2);
  ctx.fill();
}

function drawCourierVan(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const cy = h / 2;
  // Soft drop shadow
  ctx.fillStyle = 'rgba(3, 8, 18, 0.44)';
  roundRect(ctx, 10, 15, w - 16, h - 22, 13);
  ctx.fill();

  drawVehicleWheels(ctx, w - 30, 32, 26, cy, 19, 7.5);

  // Rear white cargo box (left)
  const cargoGrad = ctx.createLinearGradient(0, 12, 0, h - 12);
  cargoGrad.addColorStop(0, '#ffffff');
  cargoGrad.addColorStop(0.6, '#f8fafc');
  cargoGrad.addColorStop(1, '#cbd5e1');
  ctx.fillStyle = cargoGrad;
  roundRect(ctx, 10, 12, w - 52, h - 24, 8);
  ctx.fill();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Subtle cargo roof ribs
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.22)';
  ctx.lineWidth = 1.6;
  for (let rx = 24; rx < w - 50; rx += 14) {
    ctx.beginPath();
    ctx.moveTo(rx, 16);
    ctx.lineTo(rx, h - 16);
    ctx.stroke();
  }

  // Subtle red courier accent stripes on rear cargo box
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(14, 15, w - 60, 4);
  ctx.fillRect(14, h - 19, w - 60, 4);
  ctx.fillStyle = '#dc2626';
  roundRect(ctx, 26, cy - 6, 32, 12, 3);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(31, cy - 1.5, 22, 3);

  // Front nimble crimson cab (right)
  const cabGrad = ctx.createLinearGradient(0, 14, 0, h - 14);
  cabGrad.addColorStop(0, '#f87171');
  cabGrad.addColorStop(0.45, '#ef4444');
  cabGrad.addColorStop(1, '#991b1b');
  ctx.fillStyle = cabGrad;
  roundRect(ctx, w - 45, 14, 35, h - 28, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(127, 29, 29, 0.5)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Side mirrors
  ctx.fillStyle = '#1e293b';
  roundRect(ctx, w - 34, 8, 7, 5, 2);
  ctx.fill();
  roundRect(ctx, w - 34, h - 13, 7, 5, 2);
  ctx.fill();

  // Cab windshield
  const glass = ctx.createLinearGradient(w - 30, 17, w - 16, h - 17);
  glass.addColorStop(0, '#38bdf8');
  glass.addColorStop(0.4, '#1e3a5f');
  glass.addColorStop(1, '#0b1528');
  ctx.fillStyle = glass;
  roundRect(ctx, w - 31, 18, 14, h - 36, 4);
  ctx.fill();

  // Headlights & Taillights
  ctx.fillStyle = '#fef9c3';
  roundRect(ctx, w - 14, 18, 5, 10, 2);
  ctx.fill();
  roundRect(ctx, w - 14, h - 28, 5, 10, 2);
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  roundRect(ctx, 10, 16, 4.5, 10, 2);
  ctx.fill();
  roundRect(ctx, 10, h - 26, 4.5, 10, 2);
  ctx.fill();
}

function drawInfluencerCoupe(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const cx = w / 2;
  const cy = h / 2;
  // Soft drop shadow
  ctx.fillStyle = 'rgba(3, 8, 18, 0.45)';
  roundRect(ctx, 12, 16, w - 20, h - 24, 19);
  ctx.fill();

  drawVehicleWheels(ctx, w - 32, 34, 24, cy, 19, 7);

  // Tasteful satin coral-to-lavender metallic finish
  const bodyGrad = ctx.createLinearGradient(10, 12, w - 10, h - 12);
  bodyGrad.addColorStop(0, '#f472b6');
  bodyGrad.addColorStop(0.45, '#ec4899');
  bodyGrad.addColorStop(0.85, '#a855f7');
  bodyGrad.addColorStop(1, '#6b21a8');
  ctx.fillStyle = bodyGrad;
  roundRect(ctx, 10, 13, w - 20, h - 26, 20);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Sculpted hood highlight lines
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(cx + 22, 22);
  ctx.lineTo(w - 17, 25);
  ctx.moveTo(cx + 22, h - 22);
  ctx.lineTo(w - 17, h - 25);
  ctx.stroke();

  // Sleek side mirrors
  ctx.fillStyle = '#ec4899';
  roundRect(ctx, cx + 10, 8, 8, 5, 2);
  ctx.fill();
  roundRect(ctx, cx + 10, h - 13, 8, 5, 2);
  ctx.fill();

  // Subtle rear aerodynamic spoiler lip
  ctx.fillStyle = '#3b0764';
  roundRect(ctx, 12, 17, 6, h - 34, 3);
  ctx.fill();

  // Dark tinted swept panoramic glass roof
  const glass = ctx.createLinearGradient(cx - 22, 18, cx + 28, h - 18);
  glass.addColorStop(0, '#090d16');
  glass.addColorStop(0.5, '#1e293b');
  glass.addColorStop(1, '#334155');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(cx - 22, 20);
  ctx.lineTo(cx + 24, 19);
  ctx.quadraticCurveTo(cx + 33, cy, cx + 24, h - 19);
  ctx.lineTo(cx - 22, h - 20);
  ctx.quadraticCurveTo(cx - 29, cy, cx - 22, 20);
  ctx.closePath();
  ctx.fill();

  // Crisp glass highlight streak
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  roundRect(ctx, cx - 12, 22, 24, 4, 2);
  ctx.fill();

  // Small anodized roof camera mount / 360 rig
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(cx - 2, cy, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(cx + 0.5, cy, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(cx - 3.5, cy - 2, 1.2, 0, Math.PI * 2);
  ctx.fill();

  // Crisp LED headlights & rear taillight bar
  ctx.fillStyle = '#fef9c3';
  roundRect(ctx, w - 17, 16, 7, 9, 3);
  ctx.fill();
  roundRect(ctx, w - 17, h - 25, 7, 9, 3);
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  roundRect(ctx, 10, 19, 4, h - 38, 2);
  ctx.fill();
}

function drawAmbulance(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const cy = h / 2;
  // Soft drop shadow
  ctx.fillStyle = 'rgba(3, 8, 18, 0.45)';
  roundRect(ctx, 10, 15, w - 16, h - 22, 13);
  ctx.fill();

  drawVehicleWheels(ctx, w - 32, 34, 27, cy, 20, 8);

  // Crisp white emergency van shell
  const bodyGrad = ctx.createLinearGradient(0, 11, 0, h - 11);
  bodyGrad.addColorStop(0, '#ffffff');
  bodyGrad.addColorStop(0.65, '#f8fafc');
  bodyGrad.addColorStop(1, '#cbd5e1');
  ctx.fillStyle = bodyGrad;
  roundRect(ctx, 10, 12, w - 20, h - 24, 13);
  ctx.fill();
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.9;
  ctx.stroke();

  // Bold red emergency side stripes along both flanks
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(16, 14.5, w - 38, 5);
  ctx.fillRect(16, h - 19.5, w - 38, 5);

  // Side mirrors
  ctx.fillStyle = '#1e293b';
  roundRect(ctx, w - 34, 7, 7, 5, 2);
  ctx.fill();
  roundRect(ctx, w - 34, h - 12, 7, 5, 2);
  ctx.fill();

  // Broad cab windshield (front = right)
  const glass = ctx.createLinearGradient(w - 36, 17, w - 18, h - 17);
  glass.addColorStop(0, '#38bdf8');
  glass.addColorStop(0.45, '#1e3a5f');
  glass.addColorStop(1, '#0b1528');
  ctx.fillStyle = glass;
  roundRect(ctx, w - 35, 17, 16, h - 34, 5);
  ctx.fill();

  // Roof cargo panel outline
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.28)';
  ctx.lineWidth = 1.4;
  roundRect(ctx, 20, 22, w - 68, h - 44, 5);
  ctx.stroke();

  // Crisp red cross roof emblem centered on medical box
  const emblemX = 52;
  ctx.fillStyle = '#dc2626';
  roundRect(ctx, emblemX - 4, cy - 12, 8, 24, 1.5);
  ctx.fill();
  roundRect(ctx, emblemX - 12, cy - 4, 24, 8, 1.5);
  ctx.fill();

  // Red/blue emergency roof lightbar behind windshield
  const barX = w - 45;
  ctx.fillStyle = '#0f172a';
  roundRect(ctx, barX - 1, cy - 16, 9, 32, 3);
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  roundRect(ctx, barX + 0.5, cy - 14.5, 6, 12, 2);
  ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(barX + 0.5, cy - 2.5, 6, 5);
  ctx.fillStyle = '#2563eb';
  roundRect(ctx, barX + 0.5, cy + 2.5, 6, 12, 2);
  ctx.fill();

  // Rear red beacon dots
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(17, cy - 12, 2.5, 0, Math.PI * 2);
  ctx.arc(17, cy + 12, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Headlights & Taillights
  ctx.fillStyle = '#fef9c3';
  roundRect(ctx, w - 14, 16, 5, 11, 2);
  ctx.fill();
  roundRect(ctx, w - 14, h - 27, 5, 11, 2);
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  roundRect(ctx, 10, 16, 5, 11, 2);
  ctx.fill();
  roundRect(ctx, 10, h - 27, 5, 11, 2);
  ctx.fill();
}

function drawPoliceCruiser(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const cx = w / 2;
  const cy = h / 2;
  // Soft drop shadow
  ctx.fillStyle = 'rgba(3, 8, 18, 0.44)';
  roundRect(ctx, 12, 16, w - 20, h - 24, 18);
  ctx.fill();

  drawVehicleWheels(ctx, w - 34, 34, 24, cy);

  // Deep navy-blue Turkish police cruiser base
  const navyGrad = ctx.createLinearGradient(0, 12, 0, h - 12);
  navyGrad.addColorStop(0, '#2563eb');
  navyGrad.addColorStop(0.5, '#1d4ed8');
  navyGrad.addColorStop(1, '#1e3a8a');
  ctx.fillStyle = navyGrad;
  roundRect(ctx, 10, 13, w - 20, h - 26, 17);
  ctx.fill();

  // Crisp white center cabin/hood/trunk livery
  ctx.fillStyle = '#ffffff';
  roundRect(ctx, 22, 16, w - 46, h - 32, 11);
  ctx.fill();

  // Outer outline
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
  ctx.lineWidth = 1.8;
  roundRect(ctx, 10, 13, w - 20, h - 26, 17);
  ctx.stroke();

  // Checkered blue/white police trim along both flanks
  const sq = 4.5;
  for (let x = 26, idx = 0; x < w - 28; x += sq, idx++) {
    ctx.fillStyle = idx % 2 === 0 ? '#1d4ed8' : '#ffffff';
    ctx.fillRect(x, 14.5, sq, 3);
    ctx.fillStyle = idx % 2 === 0 ? '#ffffff' : '#1d4ed8';
    ctx.fillRect(x, h - 17.5, sq, 3);
  }

  // Side mirrors
  ctx.fillStyle = '#1d4ed8';
  roundRect(ctx, cx + 12, 8, 8, 6, 2);
  ctx.fill();
  roundRect(ctx, cx + 12, h - 14, 8, 6, 2);
  ctx.fill();

  // Windshield & rear window
  const glass = ctx.createLinearGradient(cx + 6, 18, cx + 26, h - 18);
  glass.addColorStop(0, '#38bdf8');
  glass.addColorStop(0.35, '#1e3a5f');
  glass.addColorStop(1, '#0b1528');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(cx + 8, 20);
  ctx.lineTo(cx + 25, 23);
  ctx.lineTo(cx + 25, h - 23);
  ctx.lineTo(cx + 8, h - 20);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#0f1e36';
  ctx.beginPath();
  ctx.moveTo(cx - 26, 22);
  ctx.lineTo(cx - 14, 20);
  ctx.lineTo(cx - 14, h - 20);
  ctx.lineTo(cx - 26, h - 22);
  ctx.closePath();
  ctx.fill();

  // White cabin roof
  ctx.fillStyle = '#f8fafc';
  roundRect(ctx, cx - 15, 20, 25, h - 40, 7);
  ctx.fill();
  ctx.strokeStyle = 'rgba(29, 78, 216, 0.35)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Blue/red police roof lightbar
  ctx.fillStyle = '#0f172a';
  roundRect(ctx, cx - 4.5, cy - 14, 9, 28, 3);
  ctx.fill();
  ctx.fillStyle = '#2563eb';
  roundRect(ctx, cx - 3, cy - 12.5, 6, 10, 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(cx - 3, cy - 2.5, 6, 5);
  ctx.fillStyle = '#ef4444';
  roundRect(ctx, cx - 3, cy + 2.5, 6, 10, 2);
  ctx.fill();

  // Headlights & Taillights
  ctx.fillStyle = '#fef9c3';
  roundRect(ctx, w - 16, 17, 6, 10, 3);
  ctx.fill();
  roundRect(ctx, w - 16, h - 27, 6, 10, 3);
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  roundRect(ctx, 10, 17, 5, 10, 2);
  ctx.fill();
  roundRect(ctx, 10, h - 27, 5, 10, 2);
  ctx.fill();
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
  // Subtle dark outer halo for legibility over asphalt & vehicles
  ctx.fillStyle = 'rgba(7, 13, 25, 0.85)';
  ctx.beginPath();
  ctx.arc(cx, cy, 16.5, 0, Math.PI * 2);
  ctx.fill();

  // Vivid fuel circle
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(cx, cy, 14, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.82)';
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

  // High-contrast dark outer silhouette
  ctx.fillStyle = '#070d19';
  traceShape(18.5);
  ctx.fill();

  // Crisp white contrast ring
  ctx.fillStyle = '#ffffff';
  traceShape(16.2);
  ctx.fill();

  // High-contrast interior fill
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

  // Dark contrast halo
  ctx.fillStyle = 'rgba(7, 13, 25, 0.88)';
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

    // Crisp vector medical cross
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

    // Crisp vector police shield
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

    // Navy inner chevron accent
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
  // 1. Sedans (4 refined colors)
  const sedanPalettes: [string, string][] = [
    ['#dc2626', '#f87171'], // Crimson
    ['#2563eb', '#60a5fa'], // Sapphire
    ['#cbd5e1', '#f8fafc'], // Pearl
    ['#0d9488', '#2dd4bf'], // Teal
  ];
  sedanPalettes.forEach(([body, roof], i) => {
    makeCanvasTexture(scene, `car_sedan_${i}`, 116, 68, (ctx, w, h) => drawSedan(ctx, w, h, body, roof));
  });

  // 2. SUVs (3 colors)
  const suvPalettes: [string, string][] = [
    ['#1e3a5f', '#3b82f6'],
    ['#15803d', '#22c55e'],
    ['#78350f', '#d97706'],
  ];
  suvPalettes.forEach(([body, accent], i) => {
    makeCanvasTexture(scene, `car_suv_${i}`, 126, 74, (ctx, w, h) => drawSuv(ctx, w, h, body, accent));
  });

  // 3. Minibuses (2 colors)
  makeCanvasTexture(scene, 'car_minibus_0', 142, 76, (ctx, w, h) => drawMinibus(ctx, w, h, '#f1f5f9', '#dc2626'));
  makeCanvasTexture(scene, 'car_minibus_1', 142, 76, (ctx, w, h) => drawMinibus(ctx, w, h, '#e2e8f0', '#2563eb'));

  // 4. Gold-striped VIP Sports Car
  makeCanvasTexture(scene, 'car_vip', 124, 70, (ctx, w, h) => drawVipSportsCar(ctx, w, h));

  // 4b. Special Customer Vehicles (Phase 2)
  makeCanvasTexture(scene, 'veh_taxi', 118, 68, (ctx, w, h) => drawTaxi(ctx, w, h));
  makeCanvasTexture(scene, 'veh_courier', 128, 72, (ctx, w, h) => drawCourierVan(ctx, w, h));
  makeCanvasTexture(scene, 'veh_influencer', 124, 70, (ctx, w, h) => drawInfluencerCoupe(ctx, w, h));
  makeCanvasTexture(scene, 'veh_ambulance', 140, 76, (ctx, w, h) => drawAmbulance(ctx, w, h));
  makeCanvasTexture(scene, 'veh_police', 122, 70, (ctx, w, h) => drawPoliceCruiser(ctx, w, h));

  // 5. Fuel Tanker Truck
  makeCanvasTexture(scene, 'tanker_truck', 204, 80, (ctx, w, h) => drawTankerTruck(ctx, w, h));

  // 5b. Tour Coach Bus, Heavy Semi-Truck (TIR), and EV Sedans
  makeCanvasTexture(scene, 'car_bus', 156, 76, (ctx, w, h) => drawTourBus(ctx, w, h));
  makeCanvasTexture(scene, 'car_truck', 176, 80, (ctx, w, h) => drawHeavyTruck(ctx, w, h));
  makeCanvasTexture(scene, 'car_ev_0', 116, 68, (ctx, w, h) =>
    drawEvSedan(ctx, w, h, '#e2e8f0', '#f8fafc', '#22d3ee')
  );
  makeCanvasTexture(scene, 'car_ev_1', 116, 68, (ctx, w, h) =>
    drawEvSedan(ctx, w, h, '#334155', '#64748b', '#10b981')
  );
  makeCanvasTexture(scene, 'car_taxi', 116, 68, (ctx, w, h) => drawTurkishTaxi(ctx, w, h));
  makeCanvasTexture(scene, 'car_van', 128, 72, (ctx, w, h) => drawDeliveryVan(ctx, w, h));

  // 5c. Stylized Top-Down Walking Pedestrians
  const pedPalettes: [string, string][] = [
    ['#dc2626', '#1e293b'],
    ['#0284c7', '#78350f'],
    ['#16a34a', '#334155'],
  ];
  pedPalettes.forEach(([jacket, hair], i) => {
    makeCanvasTexture(scene, `pedestrian_${i}`, 28, 28, (ctx, w, h) => drawPedestrian(ctx, w, h, jacket, hair));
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

  // 6. Soft Headlight Beam Cone (pointing +X)
  makeCanvasTexture(scene, 'headlight_cone', 150, 84, (ctx, w, h) => {
    const grad = ctx.createRadialGradient(4, h / 2, 4, 24, h / 2, w - 8);
    grad.addColorStop(0, 'rgba(254, 249, 195, 0.55)');
    grad.addColorStop(0.45, 'rgba(254, 243, 199, 0.22)');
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

  // 7. Active Fuel Pump Island (top-down 2.5D)
  makeCanvasTexture(scene, 'pump_active', 56, 128, (ctx, w, h) => {
    // Concrete safety island
    ctx.fillStyle = 'rgba(2, 6, 23, 0.45)';
    roundRect(ctx, 8, 8, w - 12, h - 10, 14);
    ctx.fill();
    ctx.fillStyle = '#475569';
    roundRect(ctx, 6, 4, w - 12, h - 12, 14);
    ctx.fill();
    ctx.strokeStyle = '#f5b841';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Bumper bollards top & bottom
    ctx.fillStyle = '#f5b841';
    ctx.beginPath();
    ctx.arc(w / 2, 16, 6, 0, Math.PI * 2);
    ctx.arc(w / 2, h - 20, 6, 0, Math.PI * 2);
    ctx.fill();

    // Dispenser housing (crimson & navy)
    ctx.fillStyle = '#dc2626';
    roundRect(ctx, 13, 30, w - 26, h - 64, 7);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    roundRect(ctx, 17, 36, w - 34, h - 76, 4);
    ctx.fill();

    // Digital LED meter glow
    ctx.fillStyle = '#38bdf8';
    roundRect(ctx, 20, 44, w - 40, 14, 3);
    ctx.fill();
    ctx.fillStyle = '#f5b841';
    roundRect(ctx, 20, 64, w - 40, 10, 3);
    ctx.fill();
  });

  // 8. Locked Pump Island (construction cones)
  makeCanvasTexture(scene, 'pump_locked', 56, 128, (ctx, w, h) => {
    ctx.fillStyle = 'rgba(30, 41, 59, 0.65)';
    roundRect(ctx, 6, 6, w - 12, h - 12, 14);
    ctx.fill();
    ctx.setLineDash([7, 6]);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);

    // Striped safety barricade in center
    ctx.fillStyle = '#334155';
    roundRect(ctx, 14, 48, w - 28, 30, 6);
    ctx.fill();
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(16, 56, w - 32, 6);
    ctx.fillRect(16, 66, w - 32, 5);
  });

  // 9. Attendant (uniformed pompacı)
  makeCanvasTexture(scene, 'attendant', 36, 36, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    ctx.fillStyle = 'rgba(2, 6, 23, 0.4)';
    ctx.beginPath();
    ctx.arc(cx + 1, cy + 2, 12, 0, Math.PI * 2);
    ctx.fill();

    // Navy uniform shoulders
    ctx.fillStyle = '#1e3a8a';
    roundRect(ctx, cx - 12, cy - 8, 24, 16, 7);
    ctx.fill();
    // High-vis gold safety stripes
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(cx - 10, cy - 4, 4, 8);
    ctx.fillRect(cx + 6, cy - 4, 4, 8);

    // Head + Crimson Cap
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(cx, cy, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f5b841';
    ctx.beginPath();
    ctx.arc(cx + 3, cy, 3, 0, Math.PI * 2);
    ctx.fill();
  });

  // 10. Crisp Repair Wrench Alert Badge (for broken pump!)
  makeCanvasTexture(scene, 'repair_badge', 64, 64, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    ctx.fillStyle = 'rgba(220, 38, 38, 0.92)';
    ctx.beginPath();
    ctx.arc(cx, cy, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Wrench vector inside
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

  // 11. Landscaped Tree / Shrub
  makeCanvasTexture(scene, 'tree_round', 54, 54, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    ctx.fillStyle = 'rgba(2, 6, 23, 0.38)';
    ctx.beginPath();
    ctx.arc(cx + 3, cy + 4, 21, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#14532d';
    ctx.beginPath();
    ctx.arc(cx, cy, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#166534';
    ctx.beginPath();
    ctx.arc(cx - 4, cy - 4, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#22c55e';
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.arc(cx - 7, cy - 7, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  });

  // 11b. Mediterranean Cypress Cluster (Ankara / Steppe)
  makeCanvasTexture(scene, 'tree_cypress', 54, 54, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    const crowns: [number, number, number][] = [
      [cx - 8, cy + 6, 10.5],
      [cx + 8, cy + 5, 10],
      [cx, cy - 5, 13.5],
    ];

    // Soft cast shadow cluster
    ctx.fillStyle = 'rgba(2, 6, 23, 0.44)';
    for (const [x, y, r] of crowns) {
      ctx.beginPath();
      ctx.ellipse(x + 4, y + 5, r * 1.04, r * 0.96, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Tight dark-olive foliage spires with crisp tufted edge
    for (const [x, y, r] of crowns) {
      ctx.fillStyle = '#1f331c';
      ctx.beginPath();
      const lobes = 10;
      for (let i = 0; i < lobes * 2; i++) {
        const ang = (i * Math.PI) / lobes;
        const rad = i % 2 === 0 ? r * 1.02 : r * 0.84;
        const px = x + Math.cos(ang) * rad;
        const py = y + Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();

      // Inner deep-olive body
      ctx.fillStyle = '#334d23';
      ctx.beginPath();
      ctx.arc(x - 1, y - 1, r * 0.72, 0, Math.PI * 2);
      ctx.fill();

      // Warm Anatolian rim highlight on NW crown face
      ctx.fillStyle = 'rgba(180, 198, 86, 0.42)';
      ctx.beginPath();
      ctx.arc(x - r * 0.28, y - r * 0.28, r * 0.42, 0, Math.PI * 2);
      ctx.fill();

      // Tight apical point dot
      ctx.fillStyle = 'rgba(234, 214, 132, 0.36)';
      ctx.beginPath();
      ctx.arc(x - r * 0.14, y - r * 0.16, Math.max(1.8, r * 0.18), 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // 11c. Coastal Palm Tree (Izmir / Antalya)
  makeCanvasTexture(scene, 'tree_palm', 54, 54, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    const frondCount = 7;

    // Soft offset radiating shadow
    ctx.fillStyle = 'rgba(2, 6, 23, 0.34)';
    for (let i = 0; i < frondCount; i++) {
      const a = (i * Math.PI * 2) / frondCount + 0.18;
      ctx.save();
      ctx.translate(cx + 3, cy + 4);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(10, -5, 21, -0.5);
      ctx.quadraticCurveTo(10, 5, 0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Radiating emerald/sage arched fronds
    for (let i = 0; i < frondCount; i++) {
      const a = (i * Math.PI * 2) / frondCount + 0.18;
      const isHighlight = i % 2 === 0;
      const baseColor = isHighlight ? '#15803d' : '#0f766e';
      const tipColor = isHighlight ? '#34d399' : '#2dd4bf';
      const len = isHighlight ? 22 : 19.5;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);

      const frondGrad = ctx.createLinearGradient(0, 0, len, 0);
      frondGrad.addColorStop(0, '#064e3b');
      frondGrad.addColorStop(0.55, baseColor);
      frondGrad.addColorStop(1, tipColor);
      ctx.fillStyle = frondGrad;

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(len * 0.42, -5.8, len, -0.4);
      ctx.quadraticCurveTo(len * 0.42, 5.8, 0, 0);
      ctx.closePath();
      ctx.fill();

      // Subtle sunlit spine vein
      ctx.strokeStyle = 'rgba(167, 243, 208, 0.55)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(2, 0);
      ctx.quadraticCurveTo(len * 0.5, -0.8, len - 2, -0.3);
      ctx.stroke();

      ctx.restore();
    }

    // Warm bark crown & small sunlit coconuts
    ctx.fillStyle = '#451a03';
    ctx.beginPath();
    ctx.arc(cx, cy, 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#92400e';
    ctx.beginPath();
    ctx.arc(cx - 1.2, cy - 1.2, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(254, 243, 199, 0.45)';
    ctx.beginPath();
    ctx.arc(cx - 1.5, cy - 1.5, 1.1, 0, Math.PI * 2);
    ctx.fill();
  });

  // 11d. Geometric Hexagonal Modern Planter (Avrupa Hub)
  makeCanvasTexture(scene, 'planter_modern', 54, 54, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    const drawHex = (ox: number, oy: number, r: number) => {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 - Math.PI / 6;
        const px = ox + Math.cos(a) * r;
        const py = oy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    };

    // Cast shadow
    ctx.fillStyle = 'rgba(2, 6, 23, 0.46)';
    drawHex(cx + 3, cy + 4, 21.5);
    ctx.fill();

    // Brushed steel/glass outer hexagon bezel
    const metalGrad = ctx.createLinearGradient(cx - 20, cy - 20, cx + 20, cy + 20);
    metalGrad.addColorStop(0, '#64748b');
    metalGrad.addColorStop(0.5, '#334155');
    metalGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = metalGrad;
    drawHex(cx, cy, 21);
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.72)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Dark glass recess
    ctx.fillStyle = '#0f172a';
    drawHex(cx, cy, 17);
    ctx.fill();

    // Subtle cyan LED corner accents
    ctx.fillStyle = '#22d3ee';
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 - Math.PI / 6;
      const lx = cx + Math.cos(a) * 18.8;
      const ly = cy + Math.sin(a) * 18.8;
      ctx.beginPath();
      ctx.arc(lx, ly, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Manicured cool-green geometric shrub inside planter
    ctx.fillStyle = '#065f46';
    drawHex(cx, cy, 14.5);
    ctx.fill();
    ctx.fillStyle = '#059669';
    drawHex(cx - 1.2, cy - 1.2, 11);
    ctx.fill();
    ctx.fillStyle = 'rgba(110, 231, 183, 0.44)';
    drawHex(cx - 2.6, cy - 2.6, 6.4);
    ctx.fill();

    // Inner thin glass rim highlight
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.lineWidth = 1;
    drawHex(cx, cy, 14.5);
    ctx.stroke();
  });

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
