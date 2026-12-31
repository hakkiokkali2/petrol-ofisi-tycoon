import { FUEL_TYPES, FUEL_TYPE_LIST } from '../core/config';
import { formatRateTL, formatTL } from '../core/format';
import type { DailyZReport, FuelType } from '../core/types';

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

/**
 * Renders a responsive 7-day realized Income vs Expense bar chart (pure SVG + CSS).
 * Only displays real completed days from dailyHistory — never fabricates missing days.
 */
export function renderDailyHistoryChartSvg(
  history: readonly DailyZReport[],
  selectedDayNumber?: number | null
): string {
  const days = history.slice(-7);
  if (days.length === 0) {
    return `
      <div class="chart-card daily-history-card" data-card-id="stats-7day-chart">
        <div class="chart-header">
          <span class="chart-title">Son 7 Oyun Günü Performansı</span>
          <div class="daily-chart-legend" aria-label="Grafik göstergesi">
            <span class="daily-legend-item"><span class="daily-legend-dot is-income"></span>Gelir</span>
            <span class="daily-legend-item"><span class="daily-legend-dot is-expense"></span>Gider</span>
          </div>
        </div>
        <div class="daily-history-empty">
          Henüz tamamlanmış oyun günü yok. İlk gün gece yarısı tamamlandığında son 7 günün gerçek gelir ve gider grafiği burada görünür.
        </div>
      </div>
    `;
  }

  const maxVal = Math.max(
    100,
    ...days.map((d) => Math.max(d.revenueTotal, d.expenseTotal))
  );
  const selected =
    days.find((d) => d.dayNumber === selectedDayNumber) ?? days[days.length - 1];

  const width = 420;
  const height = 148;
  const padLeft = 10;
  const padRight = 10;
  const padTop = 14;
  const padBottom = 26;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;
  const slotW = innerW / Math.max(1, days.length);
  const barGap = 4;
  const barW = Math.min(22, Math.max(9, (slotW - 14 - barGap) / 2));

  const barsSvg = days
    .map((d, idx) => {
      const cx = padLeft + slotW * idx + slotW / 2;
      const revH = Math.max(d.revenueTotal > 0 ? 4 : 1, (d.revenueTotal / maxVal) * innerH);
      const expH = Math.max(d.expenseTotal > 0 ? 4 : 1, (d.expenseTotal / maxVal) * innerH);
      const revX = Number((cx - barW - barGap / 2).toFixed(1));
      const expX = Number((cx + barGap / 2).toFixed(1));
      const revY = Number((padTop + innerH - revH).toFixed(1));
      const expY = Number((padTop + innerH - expH).toFixed(1));
      const isSelected = d.dayNumber === selected.dayNumber;
      return `
        <g class="daily-bar-group ${isSelected ? 'is-selected' : ''}">
          ${
            isSelected
              ? `<rect x="${(cx - barW - barGap - 4).toFixed(1)}" y="${padTop - 4}" width="${(barW * 2 + barGap * 2 + 8).toFixed(1)}" height="${innerH + 8}" rx="6" fill="var(--bg-subtle)" />`
              : ''
          }
          <rect x="${revX}" y="${revY}" width="${barW.toFixed(1)}" height="${revH.toFixed(1)}" rx="3.5" fill="var(--emerald)" />
          <rect x="${expX}" y="${expY}" width="${barW.toFixed(1)}" height="${expH.toFixed(1)}" rx="3.5" fill="var(--crimson)" fill-opacity="0.86" />
          <text x="${cx.toFixed(1)}" y="${height - 8}" text-anchor="middle" font-size="10.5" font-weight="${isSelected ? '800' : '600'}" fill="${isSelected ? 'var(--text-main)' : 'var(--text-muted)'}">Gün ${d.dayNumber}</text>
        </g>
      `;
    })
    .join('');

  const dayButtonsHtml = days
    .map((d) => {
      const isSel = d.dayNumber === selected.dayNumber;
      return `
        <button
          type="button"
          class="daily-day-chip ${isSel ? 'is-active' : ''}"
          data-action="select-history-day"
          data-day="${d.dayNumber}"
          aria-pressed="${isSel ? 'true' : 'false'}"
        >Gün ${d.dayNumber}</button>
      `;
    })
    .join('');

  const selNet = selected.netProfit;
  const selNetText = `${selNet >= 0 ? '+' : '-'}${formatTL(Math.abs(selNet))}`;
  const selSalary = (selected.staffSalaryExpense ?? 0) + (selected.shiftPremiumExpense ?? 0);

  return `
    <div class="chart-card daily-history-card" data-card-id="stats-7day-chart">
      <div class="chart-header">
        <span class="chart-title">Son ${days.length} Oyun Günü Performansı</span>
        <div class="daily-chart-legend" aria-label="Grafik göstergesi">
          <span class="daily-legend-item"><span class="daily-legend-dot is-income"></span>Gelir</span>
          <span class="daily-legend-item"><span class="daily-legend-dot is-expense"></span>Gider</span>
        </div>
      </div>
      <svg class="daily-history-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Son ${days.length} oyun günü gelir ve gider karşılaştırması">
        <line x1="${padLeft}" y1="${padTop}" x2="${width - padRight}" y2="${padTop}" stroke="var(--border-subtle)" stroke-dasharray="3 4" />
        <line x1="${padLeft}" y1="${padTop + innerH / 2}" x2="${width - padRight}" y2="${padTop + innerH / 2}" stroke="var(--border-subtle)" stroke-dasharray="3 4" />
        <line x1="${padLeft}" y1="${padTop + innerH}" x2="${width - padRight}" y2="${padTop + innerH}" stroke="var(--border-strong)" />
        ${barsSvg}
      </svg>
      <div class="daily-day-chips" role="group" aria-label="Gün detayı seç">${dayButtonsHtml}</div>
      <div class="daily-day-detail">
        <div class="daily-detail-item"><span>Seçili Gün</span><strong>Gün #${selected.dayNumber}</strong></div>
        <div class="daily-detail-item is-income"><span>Gelir</span><strong>${formatTL(selected.revenueTotal)}</strong></div>
        <div class="daily-detail-item is-expense"><span>Gider</span><strong>${formatTL(selected.expenseTotal)}</strong></div>
        <div class="daily-detail-item ${selNet >= 0 ? 'is-income' : 'is-expense'}"><span>Net Kâr</span><strong>${selNetText}</strong></div>
        <div class="daily-detail-item"><span>Müşteri</span><strong>${selected.carsServed}</strong></div>
        ${selSalary > 0 ? `<div class="daily-detail-item"><span>Maaş Gideri</span><strong>${formatTL(selSalary)}</strong></div>` : ''}
      </div>
    </div>
  `;
}
