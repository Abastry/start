import { INTERVAL_FACTOR, INTERVAL_LABELS, INTERVAL_MONTH_STEP, categoryOf } from './data';
import type { BillingInterval, CostItem } from './types';

export interface MonthCharge {
  item: CostItem;
  day: number;
  date: Date;
  amount: number;
}

export interface CategoryShare {
  id: string;
  label: string;
  color: string;
  emoji: string;
  yearly: number;
  monthly: number;
  share: number;
  count: number;
}

export interface Summary {
  count: number;
  yearlyTotal: number;
  monthlyAverage: number;
  thisMonthTotal: number;
  thisMonth: number;
  monthlyTotals: number[]; // Index 0 = Januar … 11 = Dezember
  byCategory: CategoryShare[];
  byInterval: { interval: BillingInterval; label: string; count: number; yearly: number }[];
  mostExpensive: CostItem[];
}

export interface UpcomingPayment {
  item: CostItem;
  date: Date;
  amount: number;
  inDays: number;
}

/** Jahresbetrag eines Postens (exakt, abhängig vom Abrechnungsintervall). */
export function yearlyAmount(item: CostItem): number {
  return item.amount * INTERVAL_FACTOR[item.interval];
}

/** Durchschnittliche monatliche Belastung eines Postens. */
export function monthlyAverage(item: CostItem): number {
  return yearlyAmount(item) / 12;
}

/** Monat des Jahres (1–12), in dem der erste Betrag eines Intervalls fällig ist. */
function anchorMonth(item: CostItem): number {
  const m = item.dueMonth && item.dueMonth >= 1 && item.dueMonth <= 12 ? item.dueMonth : 1;
  return m;
}

/** Ist der Posten im angegebenen Monat (1–12) zahlungsrelevant? */
export function isChargedInMonth(item: CostItem, month: number): boolean {
  const step = INTERVAL_MONTH_STEP[item.interval];
  if (step === 0 || step === 1) return true; // wöchentlich (Monatsanteil) / monatlich
  const anchor = anchorMonth(item);
  return (month - anchor + 12) % step === 0;
}

/** Tatsächlich in einem Monat anfallender Betrag (bei wöchentlich: Monatsanteil). */
export function chargeInMonth(item: CostItem, month: number): number {
  if (!isChargedInMonth(item, month)) return 0;
  if (item.interval === 'weekly') return yearlyAmount(item) / 12;
  return item.amount;
}

export function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

/** Fälligkeitsdatum eines Postens in einem bestimmten Monat. */
export function dueDateInMonth(item: CostItem, year: number, month: number): Date {
  const max = daysInMonth(year, month);
  const day = Math.min(Math.max(Math.round(item.dueDay) || 1, 1), max);
  const date = new Date(year, month - 1, day);
  date.setHours(0, 0, 0, 0);
  return date;
}

/** Alle im Monat fälligen Posten inkl. Datum und Betrag, sortiert nach Tag. */
export function chargesInMonth(items: CostItem[], year: number, month: number): MonthCharge[] {
  return items
    .filter((item) => isChargedInMonth(item, month))
    .map((item) => ({
      item,
      day: Math.min(Math.max(Math.round(item.dueDay) || 1, 1), daysInMonth(year, month)),
      date: dueDateInMonth(item, year, month),
      amount: chargeInMonth(item, month),
    }))
    .sort((a, b) => a.day - b.day || a.item.name.localeCompare(b.item.name, 'de'));
}

function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

/** Nächstes Fälligkeitsdatum eines Postens ab einem Stichtag (inklusive Stichtag). */
export function nextDueDate(item: CostItem, from: Date): Date {
  const start = startOfDay(from);
  let year = start.getFullYear();
  let month = start.getMonth() + 1;
  for (let i = 0; i < 24; i += 1) {
    if (isChargedInMonth(item, month)) {
      const candidate = dueDateInMonth(item, year, month);
      if (candidate.getTime() >= start.getTime()) return candidate;
    }
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }
  return dueDateInMonth(item, year + 1, anchorMonth(item));
}

/** Kommende Zahlungen der nächsten `days` Tage, aufsteigend sortiert. */
export function upcomingPayments(items: CostItem[], from: Date, days = 45): UpcomingPayment[] {
  const start = startOfDay(from);
  const end = new Date(start);
  end.setDate(end.getDate() + days);
  const result: UpcomingPayment[] = [];
  for (const item of items) {
    let cursor = startOfDay(nextDueDate(item, start));
    // Auch mehrere Fälligkeiten im Zeitraum berücksichtigen (z. B. monatliche Posten)
    let guard = 0;
    while (cursor.getTime() <= end.getTime() && guard < 60) {
      const inDays = Math.round((cursor.getTime() - start.getTime()) / 86_400_000);
      result.push({ item, date: new Date(cursor), amount: chargeInMonth(item, cursor.getMonth() + 1), inDays });
      guard += 1;
      const nextMonth = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1);
      cursor = startOfDay(nextDueDate(item, nextMonth));
    }
  }
  return result.sort((a, b) => a.date.getTime() - b.date.getTime() || a.item.name.localeCompare(b.item.name, 'de'));
}

/** Gebündelte Auswertung: Monatswerte, Jahreswerte und Kategorien. */
export function computeSummary(items: CostItem[], now: Date = new Date()): Summary {
  const thisMonth = now.getMonth() + 1;
  const monthlyTotals = Array.from({ length: 12 }, (_, i) =>
    items.reduce((sum, item) => sum + chargeInMonth(item, i + 1), 0),
  );
  const yearlyTotal = items.reduce((sum, item) => sum + yearlyAmount(item), 0);
  const monthlyAverage = yearlyTotal / 12;

  const catMap = new Map<string, CategoryShare>();
  for (const item of items) {
    const cat = categoryOf(item.category);
    const yearly = yearlyAmount(item);
    const existing = catMap.get(cat.id);
    if (existing) {
      existing.yearly += yearly;
      existing.monthly += yearly / 12;
      existing.count += 1;
    } else {
      catMap.set(cat.id, {
        id: cat.id,
        label: cat.label,
        color: cat.color,
        emoji: cat.emoji,
        yearly,
        monthly: yearly / 12,
        share: 0,
        count: 1,
      });
    }
  }
  const byCategory = [...catMap.values()]
    .map((entry) => ({ ...entry, share: yearlyTotal > 0 ? entry.yearly / yearlyTotal : 0 }))
    .sort((a, b) => b.yearly - a.yearly);

  const intervalMap = new Map<BillingInterval, { count: number; yearly: number }>();
  for (const item of items) {
    const entry = intervalMap.get(item.interval) ?? { count: 0, yearly: 0 };
    entry.count += 1;
    entry.yearly += yearlyAmount(item);
    intervalMap.set(item.interval, entry);
  }
  const byInterval = [...intervalMap.entries()]
    .map(([interval, entry]) => ({
      interval,
      label: INTERVAL_LABELS[interval],
      count: entry.count,
      yearly: entry.yearly,
    }))
    .sort((a, b) => b.yearly - a.yearly);

  const mostExpensive = [...items].sort((a, b) => yearlyAmount(b) - yearlyAmount(a)).slice(0, 5);

  return {
    count: items.length,
    yearlyTotal,
    monthlyAverage,
    thisMonthTotal: monthlyTotals[thisMonth - 1] ?? 0,
    thisMonth,
    monthlyTotals,
    byCategory,
    byInterval,
    mostExpensive,
  };
}

/** Summenserie für die nächsten `months` Monate inkl. kumulierter Summe. */
export function upcomingMonths(
  items: CostItem[],
  from: Date,
  months = 12,
): { year: number; month: number; total: number; cumulative: number }[] {
  const result: { year: number; month: number; total: number; cumulative: number }[] = [];
  let cumulative = 0;
  for (let i = 0; i < months; i += 1) {
    const d = new Date(from.getFullYear(), from.getMonth() + i, 1);
    const month = d.getMonth() + 1;
    const total = items.reduce((sum, item) => sum + chargeInMonth(item, month), 0);
    cumulative += total;
    result.push({ year: d.getFullYear(), month, total, cumulative });
  }
  return result;
}

export function sanitizeItem(raw: unknown): CostItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const name = typeof r.name === 'string' ? r.name.trim().slice(0, 80) : '';
  const amount = typeof r.amount === 'number' ? r.amount : Number(r.amount);
  if (!name || !Number.isFinite(amount) || amount < 0) return null;
  const intervals: BillingInterval[] = ['weekly', 'monthly', 'quarterly', 'halfyearly', 'yearly'];
  const interval = intervals.includes(r.interval as BillingInterval) ? (r.interval as BillingInterval) : 'monthly';
  const dueDay = typeof r.dueDay === 'number' && Number.isFinite(r.dueDay) ? Math.min(Math.max(Math.round(r.dueDay), 1), 31) : 1;
  let dueMonth: number | undefined;
  if (typeof r.dueMonth === 'number' && Number.isFinite(r.dueMonth)) {
    dueMonth = Math.min(Math.max(Math.round(r.dueMonth), 1), 12);
  }
  if (['quarterly', 'halfyearly', 'yearly'].includes(interval) && !dueMonth) dueMonth = 1;
  if (['weekly', 'monthly'].includes(interval)) dueMonth = undefined;
  return {
    id: typeof r.id === 'string' && r.id ? r.id : `c_${Math.random().toString(36).slice(2, 10)}`,
    name,
    category: typeof r.category === 'string' && r.category ? r.category : 'sonstiges',
    amount: Math.round(amount * 100) / 100,
    interval,
    dueDay,
    dueMonth,
    shared: r.shared === true,
    note: typeof r.note === 'string' && r.note.trim() ? r.note.trim().slice(0, 200) : undefined,
    createdAt: typeof r.createdAt === 'number' ? r.createdAt : Date.now(),
  };
}
