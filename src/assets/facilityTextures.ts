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

  // 0. Locked expansion pad — clean light concrete pad with architectural corner marks
  makeTex(scene, 'fac_locked', W, H, (ctx, w, h) => {
    ctx.fillStyle = 'rgba(241, 245, 249, 0.72)';
    rrect(ctx, 10, 10, w - 20, h - 20, 14);
    ctx.fill();
    ctx.setLineDash([12, 10]);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.setLineDash([]);

    // Corner L-brackets
    ctx.strokeStyle = '#64748b';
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

  // 1. 7/24 Ekspres Market — bright modern off-white roof with Petrol Ofisi red awning
  makeTex(scene, 'fac_market', W, H, (ctx, w, h) => {
    // Natural sunlight cast shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    rrect(ctx, 16, 18, w - 22, h - 22, 14);
    ctx.fill();

    // Clean sunlit light-gray concrete roof
    const roof = ctx.createLinearGradient(0, 12, 0, h - 28);
    roof.addColorStop(0, '#f8fafc');
    roof.addColorStop(1, '#dce3ec');
    ctx.fillStyle = roof;
    rrect(ctx, 10, 12, w - 20, h - 32, 14);
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Inner recessed roof deck
    ctx.fillStyle = '#cbd5e1';
    rrect(ctx, 26, 28, w - 52, h - 98, 10);
    ctx.fill();

    // Natural daylight skylight glass panels
    ctx.fillStyle = '#bae6fd';
    for (let i = 0; i < 3; i++) {
      rrect(ctx, 38 + i * 66, 40, 56, 44, 6);
      ctx.fill();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Metallic HVAC unit
    ctx.fillStyle = '#94a3b8';
    rrect(ctx, 44, 98, 54, 34, 6);
    ctx.fill();
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.arc(71, 115, 11, 0, Math.PI * 2);
    ctx.fill();

    // Classic red storefront awning at bottom
    const awning = ctx.createLinearGradient(0, h - 66, 0, h - 20);
    awning.addColorStop(0, '#dc2626');
    awning.addColorStop(1, '#b91c1c');
    ctx.fillStyle = awning;
    rrect(ctx, 10, h - 66, w - 20, 44, 8);
    ctx.fill();
    // Clean white fascia stripe
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(10, h - 26, w - 20, 5);

    // Bright glass doorway
    ctx.fillStyle = '#e0f2fe';
    rrect(ctx, 56, h - 20, w - 112, 10, 4);
    ctx.fill();

    // Clean typographic facade label
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 24px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('7/24 MARKET', w / 2, h - 44);
  });

  // 2. Köpüklü Oto Yıkama — bright white & sky-blue modern car wash bay
  makeTex(scene, 'fac_carwash', W, H, (ctx, w, h) => {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    rrect(ctx, 16, 18, w - 22, h - 22, 14);
    ctx.fill();

    // Clean concrete wash floor pad
    ctx.fillStyle = '#cbd5e1';
    rrect(ctx, 12, 14, w - 24, h - 24, 14);
    ctx.fill();

    // Bright white structural walls of wash tunnel
    ctx.fillStyle = '#f8fafc';
    rrect(ctx, 12, 14, 34, h - 28, 10);
    ctx.fill();
    rrect(ctx, w - 46, 14, 34, h - 28, 10);
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Subtle water-drain grates on floor
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(62, 24, 14, h - 48);
    ctx.fillRect(w - 76, 24, 14, h - 48);

    // Overhead modern blue wash gantry arch
    const arch = ctx.createLinearGradient(0, 56, 0, 118);
    arch.addColorStop(0, '#0284c7');
    arch.addColorStop(1, '#0369a1');
    ctx.fillStyle = arch;
    rrect(ctx, 10, 56, w - 20, 62, 10);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Bottom clean blue header beam
    ctx.fillStyle = '#0284c7';
    rrect(ctx, 12, h - 50, w - 24, 32, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 22px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('OTO YIKAMA', w / 2, h - 34);
  });

  // 3. Lastik & Bakım Atölyesi — light industrial zinc roof & warm amber fascia
  makeTex(scene, 'fac_tire', W, H, (ctx, w, h) => {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    rrect(ctx, 16, 18, w - 22, h - 22, 14);
    ctx.fill();

    // Sunlit corrugated steel roof
    const roof = ctx.createLinearGradient(0, 12, 0, h - 30);
    roof.addColorStop(0, '#e2e8f0');
    roof.addColorStop(1, '#cbd5e1');
    ctx.fillStyle = roof;
    rrect(ctx, 10, 12, w - 20, h - 30, 14);
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Corrugated roof ribs
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.24)';
    ctx.lineWidth = 4;
    for (let rx = 28; rx < w - 24; rx += 20) {
      ctx.beginPath();
      ctx.moveTo(rx, 20);
      ctx.lineTo(rx, h - 74);
      ctx.stroke();
    }

    // Tire stack rack on top right corner
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(w - 46 - i * 26, 48, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    // Service bay garage apron
    ctx.fillStyle = '#64748b';
    rrect(ctx, 30, h - 68, w - 60, 48, 6);
    ctx.fill();

    // Warm amber header beam
    const beam = ctx.createLinearGradient(0, h - 66, 0, h - 24);
    beam.addColorStop(0, '#f59e0b');
    beam.addColorStop(1, '#d97706');
    ctx.fillStyle = beam;
    rrect(ctx, 10, h - 66, w - 20, 40, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 21px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('LASTİK & BAKIM', w / 2, h - 46);
  });

  // 4. EV Hızlı Şarj Ünitesi — clean light concrete pad & eco green markings (no neon!)
  makeTex(scene, 'fac_ev', W, H, (ctx, w, h) => {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.2)';
    rrect(ctx, 16, 18, w - 22, h - 22, 14);
    ctx.fill();

    // Clean light-gray concrete EV bay
    ctx.fillStyle = '#e2e8f0';
    rrect(ctx, 10, 12, w - 20, h - 24, 14);
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 3;
    ctx.stroke();

    // 2 EV charging parking pads
    for (const bx of [32, 146]) {
      ctx.fillStyle = 'rgba(22, 163, 74, 0.14)';
      rrect(ctx, bx, 64, 94, 120, 10);
      ctx.fill();
      ctx.strokeStyle = '#16a34a';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Clean eco lightning bolt floor paint
      ctx.fillStyle = '#16a34a';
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

      // White fast charger pedestal at top of bay
      ctx.fillStyle = '#ffffff';
      rrect(ctx, bx + 20, 26, 54, 28, 7);
      ctx.fill();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#16a34a';
      rrect(ctx, bx + 30, 32, 34, 12, 4);
      ctx.fill();
    }

    // Clean green/blue EV top banner
    ctx.fillStyle = '#15803d';
    rrect(ctx, 18, h - 46, w - 36, 30, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 21px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('EV HIZLI ŞARJ', w / 2, h - 31);
  });

  // 5. Otoyol Kafe & Teras — sunlit warm cedar wood terrace & terracotta roof
  makeTex(scene, 'fac_cafe', W, H, (ctx, w, h) => {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    rrect(ctx, 16, 18, w - 22, h - 22, 14);
    ctx.fill();

    // Sunlit warm cedar terrace deck
    ctx.fillStyle = '#d4a373';
    rrect(ctx, 10, 12, w - 20, h - 24, 14);
    ctx.fill();
    ctx.strokeStyle = '#a97142';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Terracotta cafe roof section (top half)
    const roof = ctx.createLinearGradient(0, 14, 0, 118);
    roof.addColorStop(0, '#c2410c');
    roof.addColorStop(1, '#9a3412');
    ctx.fillStyle = roof;
    rrect(ctx, 16, 16, w - 32, 98, 10);
    ctx.fill();
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Two modern patio umbrellas on sunlit deck
    for (const ux of [68, 204]) {
      const uy = 148;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
      ctx.beginPath();
      ctx.arc(ux + 3, uy + 4, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(ux, uy, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      for (let s = 0; s < 4; s++) {
        ctx.beginPath();
        ctx.moveTo(ux, uy);
        ctx.arc(ux, uy, 26, s * (Math.PI / 2), s * (Math.PI / 2) + Math.PI / 4);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.arc(ux, uy, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Cafe label ribbon
    ctx.fillStyle = '#7c2d12';
    rrect(ctx, 20, h - 46, w - 40, 32, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 21px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('OTOYOL KAFE', w / 2, h - 30);
  });
}
