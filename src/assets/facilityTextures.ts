import Phaser from 'phaser';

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

function rrect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function generateFacilityTextures(scene: Phaser.Scene): void {
  // Base size: 272 x 236 (drawn at 0.5 scale => 136 x 118 logical pixels)
  const W = 272;
  const H = 236;

  // 0. Locked expansion pad
  makeTex(scene, 'fac_locked', W, H, (ctx, w, h) => {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.5)';
    rrect(ctx, 10, 10, w - 20, h - 20, 16);
    ctx.fill();
    ctx.setLineDash([12, 10]);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.setLineDash([]);

    // Corner L-brackets
    ctx.strokeStyle = 'rgba(245, 184, 65, 0.45)';
    ctx.lineWidth = 4;
    const m = 24;
    const s = 18;
    const corners: [number, number, number, number][] = [
      [m, m, 1, 1],
      [w - m, m, -1, 1],
      [m, h - m, 1, -1],
      [w - m, h - m, -1, -1],
    ];
    for (const [cx, cy, dx, dy] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx, cy + dy * s);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx + dx * s, cy);
      ctx.stroke();
    }
  });

  // 1. 7/24 Ekspres Market
  makeTex(scene, 'fac_market', W, H, (ctx, w, h) => {
    // Shadow
    ctx.fillStyle = 'rgba(2, 6, 23, 0.45)';
    rrect(ctx, 14, 18, w - 22, h - 22, 16);
    ctx.fill();

    // Main dark slate roof
    const roof = ctx.createLinearGradient(0, 12, 0, h - 28);
    roof.addColorStop(0, '#1e293b');
    roof.addColorStop(1, '#0f172a');
    ctx.fillStyle = roof;
    rrect(ctx, 10, 12, w - 20, h - 32, 14);
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Inner roof architectural skylight & HVAC
    ctx.fillStyle = '#0b1324';
    rrect(ctx, 26, 28, w - 52, h - 98, 10);
    ctx.fill();

    // Skylight glass panels
    ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
    for (let i = 0; i < 3; i++) {
      rrect(ctx, 38 + i * 66, 40, 56, 44, 6);
      ctx.fill();
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.35)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // HVAC unit
    ctx.fillStyle = '#475569';
    rrect(ctx, 44, 98, 54, 34, 6);
    ctx.fill();
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(71, 115, 11, 0, Math.PI * 2);
    ctx.fill();

    // Crimson & Gold storefront awning at bottom (facing forecourt)
    const awning = ctx.createLinearGradient(0, h - 66, 0, h - 20);
    awning.addColorStop(0, '#ef4444');
    awning.addColorStop(1, '#b91c1c');
    ctx.fillStyle = awning;
    rrect(ctx, 10, h - 66, w - 20, 44, 8);
    ctx.fill();
    // Gold fascia stripe
    ctx.fillStyle = '#f5b841';
    ctx.fillRect(10, h - 26, w - 20, 6);

    // Warm glowing glass entrance strip
    ctx.fillStyle = '#fef3c7';
    rrect(ctx, 56, h - 20, w - 112, 10, 4);
    ctx.fill();

    // Clean typographic facade label
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 24px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('7/24 MARKET', w / 2, h - 44);
  });

  // 2. Köpüklü Oto Yıkama
  makeTex(scene, 'fac_carwash', W, H, (ctx, w, h) => {
    ctx.fillStyle = 'rgba(2, 6, 23, 0.45)';
    rrect(ctx, 14, 18, w - 22, h - 22, 16);
    ctx.fill();

    // Wet concrete wash floor pad
    ctx.fillStyle = '#162844';
    rrect(ctx, 12, 14, w - 24, h - 24, 14);
    ctx.fill();

    // Side structural walls of wash tunnel
    ctx.fillStyle = '#1e3a5f';
    rrect(ctx, 12, 14, 34, h - 28, 10);
    ctx.fill();
    rrect(ctx, w - 46, 14, 34, h - 28, 10);
    ctx.fill();

    // Translucent cyan water-drain rails on floor
    ctx.fillStyle = '#0ea5e9';
    ctx.globalAlpha = 0.35;
    ctx.fillRect(62, 24, 14, h - 48);
    ctx.fillRect(w - 76, 24, 14, h - 48);
    ctx.globalAlpha = 1;

    // Overhead modern glass-and-blue wash gantry arch
    const arch = ctx.createLinearGradient(0, 56, 0, 118);
    arch.addColorStop(0, '#0284c7');
    arch.addColorStop(1, '#0369a1');
    ctx.fillStyle = arch;
    rrect(ctx, 10, 56, w - 20, 62, 10);
    ctx.fill();
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Bottom crimson-cyan header beam
    ctx.fillStyle = '#0ea5e9';
    rrect(ctx, 12, h - 50, w - 24, 32, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 22px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('OTO YIKAMA', w / 2, h - 34);
  });

  // 3. Lastik & Bakım Atölyesi
  makeTex(scene, 'fac_tire', W, H, (ctx, w, h) => {
    ctx.fillStyle = 'rgba(2, 6, 23, 0.45)';
    rrect(ctx, 14, 18, w - 22, h - 22, 16);
    ctx.fill();

    // Industrial steel roof
    ctx.fillStyle = '#1e293b';
    rrect(ctx, 10, 12, w - 20, h - 30, 14);
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Corrugated roof ribs
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 4;
    for (let rx = 28; rx < w - 24; rx += 20) {
      ctx.beginPath();
      ctx.moveTo(rx, 20);
      ctx.lineTo(rx, h - 74);
      ctx.stroke();
    }

    // Tire stack rack on top right corner
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(w - 46 - i * 26, 48, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    // Service bay garage apron & yellow hazard stripes
    ctx.fillStyle = '#334155';
    rrect(ctx, 30, h - 68, w - 60, 48, 6);
    ctx.fill();

    // Amber header beam
    const beam = ctx.createLinearGradient(0, h - 66, 0, h - 24);
    beam.addColorStop(0, '#f59e0b');
    beam.addColorStop(1, '#b45309');
    ctx.fillStyle = beam;
    rrect(ctx, 10, h - 66, w - 20, 40, 8);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.font = '800 21px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('LASTİK & BAKIM', w / 2, h - 46);
  });

  // 4. EV Hızlı Şarj Ünitesi
  makeTex(scene, 'fac_ev', W, H, (ctx, w, h) => {
    ctx.fillStyle = 'rgba(2, 6, 23, 0.42)';
    rrect(ctx, 14, 18, w - 22, h - 22, 16);
    ctx.fill();

    // Dark EV bay asphalt with glowing green/cyan parking stripes
    ctx.fillStyle = '#0b192c';
    rrect(ctx, 10, 12, w - 20, h - 24, 14);
    ctx.fill();
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 3;
    ctx.stroke();

    // 2 EV charging parking pads
    for (const bx of [32, 146]) {
      ctx.fillStyle = 'rgba(16, 185, 129, 0.14)';
      rrect(ctx, bx, 64, 94, 120, 10);
      ctx.fill();
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Lightning bolt floor paint
      ctx.fillStyle = '#34d399';
      const cx = bx + 47;
      const cy = 124;
      ctx.beginPath();
      ctx.moveTo(cx + 4, cy - 22);
      ctx.lineTo(cx - 12, cy + 2);
      ctx.lineTo(cx, cy + 2);
      ctx.lineTo(cx - 4, cy + 22);
      ctx.lineTo(cx + 12, cy - 2);
      ctx.lineTo(cx, cy - 2);
      ctx.closePath();
      ctx.fill();

      // Fast charger pedestal at top of bay
      ctx.fillStyle = '#e2e8f0';
      rrect(ctx, bx + 20, 26, 54, 28, 7);
      ctx.fill();
      ctx.fillStyle = '#06b6d4';
      rrect(ctx, bx + 30, 32, 34, 12, 4);
      ctx.fill();
    }

    // Sleek EV top banner
    ctx.fillStyle = '#0891b2';
    rrect(ctx, 18, h - 46, w - 36, 30, 8);
    ctx.fill();
    ctx.fillStyle = '#ecfeff';
    ctx.font = '800 21px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('EV HIZLI ŞARJ', w / 2, h - 31);
  });

  // 5. Otoyol Kafe & Teras
  makeTex(scene, 'fac_cafe', W, H, (ctx, w, h) => {
    ctx.fillStyle = 'rgba(2, 6, 23, 0.45)';
    rrect(ctx, 14, 18, w - 22, h - 22, 16);
    ctx.fill();

    // Warm timber terrace deck
    ctx.fillStyle = '#451a03';
    rrect(ctx, 10, 12, w - 20, h - 24, 14);
    ctx.fill();
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Cafe roof section (top half)
    const roof = ctx.createLinearGradient(0, 14, 0, 118);
    roof.addColorStop(0, '#7c2d12');
    roof.addColorStop(1, '#431407');
    ctx.fillStyle = roof;
    rrect(ctx, 16, 16, w - 32, 98, 10);
    ctx.fill();
    ctx.strokeStyle = '#f5b841';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Two modern patio umbrellas on deck
    for (const ux of [68, 204]) {
      const uy = 148;
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.arc(ux + 3, uy + 4, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(ux, uy, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef3c7';
      for (let s = 0; s < 4; s++) {
        ctx.beginPath();
        ctx.moveTo(ux, uy);
        ctx.arc(ux, uy, 26, s * (Math.PI / 2), s * (Math.PI / 2) + Math.PI / 4);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#f5b841';
      ctx.beginPath();
      ctx.arc(ux, uy, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Cafe label ribbon
    ctx.fillStyle = '#92400e';
    rrect(ctx, 20, h - 46, w - 40, 32, 8);
    ctx.fill();
    ctx.strokeStyle = '#f5b841';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#fef3c7';
    ctx.font = '800 21px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('OTOYOL KAFE', w / 2, h - 30);
  });
}
