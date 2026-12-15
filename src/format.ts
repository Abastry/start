const eur0 = new Intl.NumberFormat('de-DE', {
  style: 'currency',
  currency: 'EUR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const eur2 = new Intl.NumberFormat('de-DE', {
  style: 'currency',
  currency: 'EUR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const MONTHS_DE = [
  'Januar',
  'Februar',
  'März',
  'April',
  'Mai',
  'Juni',
  'Juli',
  'August',
  'September',
  'Oktober',
  'November',
  'Dezember',
];

export const MONTHS_SHORT_DE = [
  'Jan',
  'Feb',
  'Mär',
  'Apr',
  'Mai',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Okt',
  'Nov',
  'Dez',
];

/** Formatiert Euro-Beträge im deutschen Format (1.234,56 €). */
export function formatEUR(value: number, cents = true): string {
  if (!Number.isFinite(value)) return '–';
  return (cents ? eur2 : eur0).format(value);
}

/** Kompakte Darstellung für Diagramm-Beschriftungen (z. B. 1,2 Tsd.). */
export function formatCompactEUR(value: number): string {
  if (!Number.isFinite(value)) return '–';
  if (Math.abs(value) >= 1000) {
    return `${new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 }).format(value / 1000)} Tsd. €`;
  }
  return `${new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 }).format(value)} €`;
}

export function formatPercent(value: number): string {
  if (!Number.isFinite(value)) return '–';
  return `${new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 }).format(value)} %`;
}

export function formatNumber(value: number, maxDigits = 2): string {
  if (!Number.isFinite(value)) return '–';
  return new Intl.NumberFormat('de-DE', { maximumFractionDigits: maxDigits }).format(value);
}

/** Begrenzt einen Fälligkeitstag auf den gültigen Bereich eines Monats. */
export function clampDueDay(day: number, month?: number): number {
  const max = month && month >= 1 && month <= 12 ? daysInMonth(month, 2024) : 31;
  const rounded = Math.round(day);
  if (!Number.isFinite(rounded)) return 1;
  return Math.min(Math.max(rounded, 1), max);
}

export function daysInMonth(month: number, year: number): number {
  return new Date(year, month, 0).getDate();
}

export function formatMonthYear(year: number, month: number): string {
  return `${MONTHS_DE[month - 1]} ${year}`;
}
