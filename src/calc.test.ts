import { describe, expect, it } from 'vitest';
import {
  chargeInMonth,
  chargesInMonth,
  computeSummary,
  dueDateInMonth,
  isChargedInMonth,
  monthlyAverage,
  nextDueDate,
  sanitizeItem,
  upcomingMonths,
  upcomingPayments,
  yearlyAmount,
} from './calc';
import { parseAmountInput } from './download';
import { buildReminderCalendar } from './reminders';
import { itemsToCsv, sanitizeState } from './storage';
import type { CostItem } from './types';

function item(partial: Partial<CostItem>): CostItem {
  return {
    id: partial.id ?? 'x',
    name: partial.name ?? 'Test',
    category: partial.category ?? 'sonstiges',
    amount: partial.amount ?? 10,
    interval: partial.interval ?? 'monthly',
    dueDay: partial.dueDay ?? 1,
    dueMonth: partial.dueMonth,
    shared: partial.shared ?? false,
    note: partial.note,
    createdAt: 0,
  };
}

describe('Jahres- und Monatsbeträge', () => {
  it('rechnet Intervalle korrekt auf das Jahr hoch', () => {
    expect(yearlyAmount(item({ amount: 10, interval: 'monthly' }))).toBeCloseTo(120);
    expect(yearlyAmount(item({ amount: 55.08, interval: 'quarterly' }))).toBeCloseTo(220.32);
    expect(yearlyAmount(item({ amount: 96, interval: 'halfyearly' }))).toBeCloseTo(192);
    expect(yearlyAmount(item({ amount: 96, interval: 'yearly' }))).toBeCloseTo(96);
    expect(yearlyAmount(item({ amount: 10, interval: 'weekly' }))).toBeCloseTo((10 * 365) / 7);
    expect(monthlyAverage(item({ amount: 120, interval: 'yearly' }))).toBeCloseTo(10);
  });

  it('verteilt vierteljährliche Beträge auf die richtigen Monate', () => {
    const quarterly = item({ amount: 55.08, interval: 'quarterly', dueMonth: 1 });
    expect([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((m) => isChargedInMonth(quarterly, m))).toEqual([
      true, false, false, true, false, false, true, false, false, true, false, false,
    ]);
    const yearly = item({ amount: 100, interval: 'yearly', dueMonth: 8 });
    expect(isChargedInMonth(yearly, 8)).toBe(true);
    expect(isChargedInMonth(yearly, 7)).toBe(false);
    const half = item({ amount: 50, interval: 'halfyearly', dueMonth: 3 });
    expect([3, 9].every((m) => isChargedInMonth(half, m))).toBe(true);
    expect([1, 4].every((m) => !isChargedInMonth(half, m))).toBe(true);
  });

  it('summiert Jahresbeträge über alle Monate exakt', () => {
    const items = [
      item({ id: 'a', amount: 980, interval: 'monthly' }),
      item({ id: 'b', amount: 55.08, interval: 'quarterly', dueMonth: 2 }),
      item({ id: 'c', amount: 96, interval: 'yearly', dueMonth: 3 }),
      item({ id: 'd', amount: 15, interval: 'halfyearly', dueMonth: 4 }),
      item({ id: 'e', amount: 5, interval: 'weekly' }),
    ];
    const summary = computeSummary(items, new Date(2026, 0, 15));
    const sumOfMonths = summary.monthlyTotals.reduce((a, b) => a + b, 0);
    expect(sumOfMonths).toBeCloseTo(summary.yearlyTotal, 2);
    expect(summary.yearlyTotal).toBeCloseTo(980 * 12 + 55.08 * 4 + 96 + 30 + (5 * 365) / 7, 4);
    expect(summary.thisMonthTotal).toBeCloseTo(summary.monthlyTotals[0]);
    expect(summary.count).toBe(5);
  });

  it('gruppiert Kategorien mit korrektem Anteil', () => {
    const items = [
      item({ id: 'a', amount: 100, interval: 'monthly', category: 'abos' }),
      item({ id: 'b', amount: 100, interval: 'yearly', category: 'versicherungen' }),
    ];
    const summary = computeSummary(items);
    expect(summary.byCategory[0].id).toBe('abos');
    expect(summary.byCategory[0].yearly).toBeCloseTo(1200);
    expect(summary.byCategory[1].yearly).toBeCloseTo(100);
    expect(summary.byCategory[0].share).toBeCloseTo(1200 / 1300);
    const shareSum = summary.byCategory.reduce((s, c) => s + c.share, 0);
    expect(shareSum).toBeCloseTo(1);
  });

  it('behandelt leere Listen ohne Fehler', () => {
    const summary = computeSummary([], new Date(2026, 5, 1));
    expect(summary.count).toBe(0);
    expect(summary.yearlyTotal).toBe(0);
    expect(summary.monthlyAverage).toBe(0);
    expect(summary.byCategory).toEqual([]);
    expect(summary.mostExpensive).toEqual([]);
    expect(upcomingPayments([], new Date(), 30)).toEqual([]);
  });
});

describe('Fälligkeiten', () => {
  it('begrenzt Fälligkeitstage auf die Monatslänge', () => {
    const it31 = item({ dueDay: 31 });
    expect(dueDateInMonth(it31, 2026, 2).getDate()).toBe(28);
    expect(dueDateInMonth(it31, 2028, 2).getDate()).toBe(29);
    expect(dueDateInMonth(it31, 2026, 4).getDate()).toBe(30);
    expect(dueDateInMonth(it31, 2026, 1).getDate()).toBe(31);
  });

  it('findet das nächste Fälligkeitsdatum inklusive Stichtag', () => {
    const monthly = item({ dueDay: 15 });
    expect(nextDueDate(monthly, new Date(2026, 11, 15)).getMonth()).toBe(11);
    expect(nextDueDate(monthly, new Date(2026, 11, 16)).getMonth()).toBe(0); // Januar 2027
    expect(nextDueDate(monthly, new Date(2026, 11, 16)).getFullYear()).toBe(2027);

    const yearly = item({ dueDay: 10, interval: 'yearly', dueMonth: 3 });
    const next = nextDueDate(yearly, new Date(2026, 11, 1));
    expect(next.getFullYear()).toBe(2027);
    expect(next.getMonth()).toBe(2);
    expect(next.getDate()).toBe(10);
  });

  it('listet kommende Zahlungen chronologisch auf', () => {
    const items = [
      item({ id: 'm', name: 'Miete', amount: 500, dueDay: 1 }),
      item({ id: 'y', name: 'Versicherung', amount: 96, interval: 'yearly', dueDay: 20, dueMonth: 1 }),
    ];
    const upcoming = upcomingPayments(items, new Date(2026, 0, 10), 30);
    expect(upcoming[0].item.id).toBe('y');
    expect(upcoming[0].inDays).toBe(10);
    expect(upcoming[0].amount).toBe(96);
    expect(upcoming[1].item.id).toBe('m');
    expect(upcoming[1].date.getMonth()).toBe(1); // 1. Februar
  });

  it('berechnet Monatssummen inkl. kumulierter Werte', () => {
    const items = [item({ amount: 100, interval: 'yearly', dueMonth: 3 })];
    const series = upcomingMonths(items, new Date(2026, 0, 1), 6);
    expect(series.map((s) => s.total)).toEqual([0, 0, 100, 0, 0, 0]);
    expect(series.map((s) => s.cumulative)).toEqual([0, 0, 100, 100, 100, 100]);
    const charges = chargesInMonth(items, 2026, 3);
    expect(charges).toHaveLength(1);
    expect(chargeInMonth(items[0], 3)).toBe(100);
  });
});

describe('Datenhygiene und Export', () => {
  it('verwirft ungültige Einträge und repariert Felder', () => {
    expect(sanitizeItem(null)).toBeNull();
    expect(sanitizeItem({ name: '', amount: 10 })).toBeNull();
    expect(sanitizeItem({ name: 'X', amount: -5 })).toBeNull();
    const fixed = sanitizeItem({ name: ' Netflix ', amount: '12.345', interval: 'quarterly' });
    expect(fixed?.name).toBe('Netflix');
    expect(fixed?.amount).toBe(12.35);
    expect(fixed?.dueMonth).toBe(1);
    const state = sanitizeState({
      items: [{ name: 'A', amount: 5 }, { name: '', amount: 5 }],
      budget: { monthlyIncome: -3 },
    });
    expect(state.items).toHaveLength(1);
    expect(state.budget.monthlyIncome).toBe(0);
    expect(sanitizeState('kaputt').items).toEqual([]);
  });

  it('erzeugt eine gültige Kalenderdatei mit Erinnerungen', () => {
    const items = [item({ id: 'a', name: 'Netflix', amount: 13.99, dueDay: 3 })];
    const ics = buildReminderCalendar(items, new Date(2026, 0, 1), 2, [3, 7]);
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('END:VCALENDAR');
    expect(ics).toContain('DTSTART;VALUE=DATE:20260103');
    expect(ics).toContain('TRIGGER:-P7D');
    expect(ics).toContain('TRIGGER:-P3D');
    expect(ics.match(/BEGIN:VEVENT/g)?.length).toBe(2);
    expect(ics.split('\r\n').every((line) => new TextEncoder().encode(line).length <= 75)).toBe(true);
  });

  it('liest Betragseingaben im deutschen und englischen Format', () => {
    expect(parseAmountInput('12,99')).toBe(12.99);
    expect(parseAmountInput('1.234,56 €')).toBe(1234.56);
    expect(parseAmountInput('1,234.56')).toBe(1234.56);
    expect(parseAmountInput('980')).toBe(980);
    expect(parseAmountInput(' 39,90 € ')).toBe(39.9);
    expect(Number.isNaN(parseAmountInput('abc'))).toBe(true);
    expect(Number.isNaN(parseAmountInput(''))).toBe(true);
  });

  it('exportiert CSV mit deutschem Dezimalkomma', () => {
    const csv = itemsToCsv(
      [item({ name: 'Netflix; Standard', amount: 12.99, interval: 'monthly', dueDay: 3, note: 'Mit "Werbung"' })],
      (n) => n.toFixed(2).replace('.', ','),
    );
    const lines = csv.trim().split('\r\n');
    expect(lines[0]).toBe('Name;Kategorie;Betrag;Intervall;Fällig am;Fällig im Monat;Notiz');
    expect(lines[1]).toBe('"Netflix; Standard";sonstiges;12,99;monthly;3;;"Mit ""Werbung"""');
  });
});
