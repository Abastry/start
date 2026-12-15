import { chargesInMonth } from './calc';
import type { CostItem } from './types';

export interface ReminderChoice {
  days: number;
  label: string;
}

export const REMINDER_CHOICES: ReminderChoice[] = [
  { days: 0, label: 'Am Fälligkeitstag' },
  { days: 3, label: '3 Tage vorher' },
  { days: 7, label: '7 Tage vorher' },
  { days: 14, label: '14 Tage vorher' },
];

export const DEFAULT_REMINDERS = [3, 7];

function pad(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

function icsDate(date: Date): string {
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}`;
}

function icsDateTimeUtc(date: Date): string {
  return (
    `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}` +
    `T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`
  );
}

function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

/** Faltet lange ICS-Zeilen gemäß RFC 5545 (max. 75 Oktette). */
function foldLine(line: string): string {
  const bytes = new TextEncoder().encode(line);
  if (bytes.length <= 75) return line;
  let out = '';
  let current = '';
  let currentBytes = 0;
  const encoder = new TextEncoder();
  for (const char of line) {
    const charBytes = encoder.encode(char).length;
    const limit = out === '' ? 75 : 74;
    if (currentBytes + charBytes > limit) {
      out += (out === '' ? '' : '\r\n ') + current;
      current = char;
      currentBytes = charBytes;
    } else {
      current += char;
      currentBytes += charBytes;
    }
  }
  out += (out === '' ? '' : '\r\n ') + current;
  return out;
}

export function formatEuroForIcs(amount: number): string {
  return new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(amount);
}

/** Erstellt eine Kalenderdatei (.ics) mit allen Zahlungen der nächsten `months` Monate. */
export function buildReminderCalendar(
  items: CostItem[],
  from: Date = new Date(),
  months = 12,
  reminderDays: number[] = DEFAULT_REMINDERS,
): string {
  const stamp = icsDateTimeUtc(new Date());
  const offsets = [...new Set(reminderDays.filter((d) => Number.isFinite(d) && d >= 0 && d <= 60))].sort((a, b) => b - a);
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Abastry//Familienausgaben//DE',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Abastry – Fixkosten & laufende Kosten',
  ];

  const first = new Date(from.getFullYear(), from.getMonth(), 1);
  for (let i = 0; i < months; i += 1) {
    const monthDate = new Date(first.getFullYear(), first.getMonth() + i, 1);
    const year = monthDate.getFullYear();
    const month = monthDate.getMonth() + 1;
    for (const charge of chargesInMonth(items, year, month)) {
      if (charge.date.getTime() < new Date(from.getFullYear(), from.getMonth(), from.getDate()).getTime()) continue;
      const start = charge.date;
      const end = new Date(start);
      end.setDate(end.getDate() + 1);
      const summary = `💶 ${charge.item.name} – ${formatEuroForIcs(charge.amount)}`;
      lines.push('BEGIN:VEVENT');
      lines.push(`UID:abastry-${charge.item.id}-${icsDate(start)}@abastry.local`);
      lines.push(`DTSTAMP:${stamp}`);
      lines.push(`DTSTART;VALUE=DATE:${icsDate(start)}`);
      lines.push(`DTEND;VALUE=DATE:${icsDate(end)}`);
      lines.push(foldLine(`SUMMARY:${escapeIcsText(summary)}`));
      if (charge.item.note) lines.push(foldLine(`DESCRIPTION:${escapeIcsText(charge.item.note)}`));
      if (charge.item.shared) lines.push('CATEGORIES:Gemeinsame Ausgabe');
      for (const offset of offsets) {
        lines.push('BEGIN:VALARM');
        lines.push('ACTION:DISPLAY');
        lines.push(foldLine(`DESCRIPTION:${escapeIcsText(`${charge.item.name}: ${formatEuroForIcs(charge.amount)} wird fällig`)}`));
        lines.push(offset === 0 ? 'TRIGGER:PT0S' : `TRIGGER:-P${offset}D`);
        lines.push('END:VALARM');
      }
      lines.push('END:VEVENT');
    }
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n') + '\r\n';
}
