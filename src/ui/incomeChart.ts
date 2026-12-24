import { FUEL_TYPES, FUEL_TYPE_LIST } from '../core/config';
import { formatRateTL } from '../core/format';
import type { FuelType } from '../core/types';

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
            <stop offset="0%" stop-color="var(--amber)" stop-opacity="0.28" />
            <stop offset="100%" stop-color="var(--amber)" stop-opacity="0.02" />
          </linearGradient>
        </defs>
        <line x1="${padX}" y1="${padTop}" x2="${width - padX}" y2="${padTop}" stroke="var(--border-subtle)" stroke-dasharray="3 4" />
        <line x1="${padX}" y1="${padTop + innerH / 2}" x2="${width - padX}" y2="${padTop + innerH / 2}" stroke="var(--border-subtle)" stroke-dasharray="3 4" />
        <line x1="${padX}" y1="${padTop + innerH}" x2="${width - padX}" y2="${padTop + innerH}" stroke="var(--border-strong)" />
        <path d="${areaPath}" fill="url(#incomeAreaGrad)" />
        <path d="${linePath}" fill="none" stroke="var(--amber)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
        <circle cx="${last.x}" cy="${last.y}" r="3.8" fill="var(--bg-surface)" stroke="var(--crimson)" stroke-width="2.2" />
      </svg>
    </div>
  `;
}

/**
 * Renders a multi-series SVG trend chart for Benzin, Dizel, and LPG wholesale multipliers
 * over the last 16 samples (Y axis 0.55..1.48 with dashed 1.0 "Normal" reference line).
 */
export function renderFuelMarketChartSvg(marketHistory: Record<FuelType, number[]>): string {
  const width = 360;
  const height = 104;
  const padLeft = 54;
  const padRight = 10;
  const padTop = 10;
  const padBottom = 10;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const minY = 0.55;
  const maxY = 1.48;
  const range = maxY - minY;

  const toY = (val: number) => {
    const clamped = Math.min(maxY, Math.max(minY, Number.isFinite(val) ? val : 1.0));
    return padTop + innerH - ((clamped - minY) / range) * innerH;
  };

  const refY = Number(toY(1.0).toFixed(1));
  const cheapY = Number(toY(0.68).toFixed(1));
  const expensiveY = Number(toY(1.36).toFixed(1));

  const refPct = ((refY / height) * 100).toFixed(2);
  const cheapPct = ((cheapY / height) * 100).toFixed(2);
  const expensivePct = ((expensiveY / height) * 100).toFixed(2);

  const seriesMeta = FUEL_TYPE_LIST.map((ft) => {
    const raw = marketHistory[ft] ?? [];
    const trimmed = raw.slice(-16);
    const data =
      trimmed.length >= 2
        ? trimmed
        : trimmed.length === 1
          ? [trimmed[0], trimmed[0]]
          : [1.0, 1.0];

    const pts = data.map((val, i) => {
      const x = padLeft + (i / Math.max(1, data.length - 1)) * innerW;
      const y = toY(val);
      return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
    });

    const path = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ');
    const last = pts[pts.length - 1];
    return {
      ft,
      color: FUEL_TYPES[ft].color,
      label: FUEL_TYPES[ft].label,
      path,
      lastXPct: ((last.x / width) * 100).toFixed(2),
      lastYPct: ((last.y / height) * 100).toFixed(2),
    };
  });

  const pathsHtml = seriesMeta
    .map(
      (s) =>
        `<path d="${s.path}" fill="none" stroke="${s.color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" />`
    )
    .join('');

  const dotsHtml = seriesMeta
    .map(
      (s) =>
        `<span class="market-endpoint-dot" style="left:${s.lastXPct}%;top:${s.lastYPct}%;background:${s.color}" aria-hidden="true"></span>`
    )
    .join('');

  const legendHtml = seriesMeta
    .map(
      (s) =>
        `<span class="market-legend-item"><span class="fuel-dot fuel-dot-${s.ft}"></span>${s.label}</span>`
    )
    .join('');

  return `
    <div class="chart-card market-chart-card">
      <div class="chart-header market-chart-header">
        <span class="chart-title">Canlı Yakıt Borsası Trendi</span>
        <div class="market-legend" aria-label="Yakıt serileri">${legendHtml}</div>
      </div>
      <div class="market-chart-plot">
        <svg class="market-chart-svg" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" role="img" aria-label="Benzin, Dizel ve LPG yakıt borsası trend grafiği">
          <line x1="${padLeft}" y1="${expensiveY}" x2="${width - padRight}" y2="${expensiveY}" stroke="var(--chart-line-expensive)" stroke-dasharray="2 4" vector-effect="non-scaling-stroke" />
          <line x1="${padLeft}" y1="${refY}" x2="${width - padRight}" y2="${refY}" stroke="var(--chart-line-ref)" stroke-dasharray="4 4" stroke-width="1.2" vector-effect="non-scaling-stroke" />
          <line x1="${padLeft}" y1="${cheapY}" x2="${width - padRight}" y2="${cheapY}" stroke="var(--chart-line-cheap)" stroke-dasharray="2 4" vector-effect="non-scaling-stroke" />
          ${pathsHtml}
        </svg>
        ${dotsHtml}
        <span class="market-axis-tag is-expensive" style="top:${expensivePct}%" aria-hidden="true">Pahalı</span>
        <span class="market-ref-label" style="top:${refPct}%" aria-hidden="true">Normal</span>
        <span class="market-axis-tag is-cheap" style="top:${cheapPct}%" aria-hidden="true">Ucuz</span>
      </div>
    </div>
  `;
}
