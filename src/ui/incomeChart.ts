import { formatRateTL } from '../core/format';

/**
 * Generates a crisp responsive SVG area/sparkline chart for real-time ₺/sn income history.
 */
export function renderIncomeChartSvg(history: number[]): string {
  const data = history.length >= 2 ? history.slice(-45) : [0, 0];
  const width = 360;
  const height = 104;
  const padX = 8;
  const padTop = 12;
  const padBottom = 14;
  const innerW = width - padX * 2;
  const innerH = height - padTop - padBottom;

  const maxVal = Math.max(10, ...data);
  const current = data[data.length - 1] ?? 0;
  const peak = Math.max(...data, 0);
  const avg = data.reduce((a, b) => a + b, 0) / Math.max(1, data.length);

  const pts = data.map((v, i) => {
    const x = padX + (i / Math.max(1, data.length - 1)) * innerW;
    const y = padTop + innerH - (Math.max(0, v) / maxVal) * innerH;
    return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
  });

  const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ');
  const last = pts[pts.length - 1];
  const first = pts[0];
  const areaPath = `${linePath} L${last.x},${padTop + innerH} L${first.x},${padTop + innerH} Z`;

  return `
    <div class="chart-card">
      <div class="chart-header">
        <span class="chart-title">Canlı Gelir Grafiği (₺/sn)</span>
        <div class="chart-metrics">
          <span>Anlık: <strong>${formatRateTL(current)}</strong></span>
          <span>Ort: <strong>${formatRateTL(avg)}</strong></span>
          <span>Zirve: <strong>${formatRateTL(peak)}</strong></span>
        </div>
      </div>
      <svg class="income-chart-svg" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" role="img" aria-label="Canlı gelir grafiği">
        <defs>
          <linearGradient id="incomeAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#f5b841" stop-opacity="0.45" />
            <stop offset="100%" stop-color="#f5b841" stop-opacity="0.02" />
          </linearGradient>
        </defs>
        <line x1="${padX}" y1="${padTop}" x2="${width - padX}" y2="${padTop}" stroke="rgba(148,163,184,0.16)" stroke-dasharray="3 4" />
        <line x1="${padX}" y1="${padTop + innerH / 2}" x2="${width - padX}" y2="${padTop + innerH / 2}" stroke="rgba(148,163,184,0.14)" stroke-dasharray="3 4" />
        <line x1="${padX}" y1="${padTop + innerH}" x2="${width - padX}" y2="${padTop + innerH}" stroke="rgba(148,163,184,0.22)" />
        <path d="${areaPath}" fill="url(#incomeAreaGrad)" />
        <path d="${linePath}" fill="none" stroke="#f5b841" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
        <circle cx="${last.x}" cy="${last.y}" r="3.8" fill="#fef08a" stroke="#dc2626" stroke-width="1.8" />
      </svg>
    </div>
  `;
}
