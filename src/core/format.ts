const trNumber = new Intl.NumberFormat('tr-TR', {
  maximumFractionDigits: 0,
});

const trDecimal1 = new Intl.NumberFormat('tr-TR', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

const trDecimal2 = new Intl.NumberFormat('tr-TR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatTL(value: number): string {
  if (!Number.isFinite(value)) return '₺0';
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1_000_000_000) {
    return `${sign}₺${trDecimal2.format(abs / 1_000_000_000)} Mr`;
  }
  if (abs >= 1_000_000) {
    return `${sign}₺${trDecimal2.format(abs / 1_000_000)} Mn`;
  }
  if (abs >= 100_000) {
    return `${sign}₺${trDecimal1.format(abs / 1_000)} B`;
  }
  return `${sign}₺${trNumber.format(Math.floor(abs))}`;
}

export function formatRateTL(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '₺0/sn';
  if (value >= 1000) {
    return `${formatTL(value)}/sn`;
  }
  if (value >= 10) {
    return `₺${trNumber.format(Math.round(value))}/sn`;
  }
  return `₺${trDecimal1.format(value)}/sn`;
}

export function formatPriceDecimal(value: number): string {
  return `₺${trDecimal2.format(value)}`;
}

export function formatLiters(value: number): string {
  return `${trNumber.format(Math.max(0, Math.round(value)))} L`;
}

export function formatClock(hours: number): string {
  const norm = ((hours % 24) + 24) % 24;
  const h = Math.floor(norm);
  const m = Math.floor((norm - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (h > 0) return `${h}s ${m}dk`;
  if (m > 0) return `${m}dk ${rem}sn`;
  return `${rem}sn`;
}

export function escapeHtml(str: string): string {
  return str
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
