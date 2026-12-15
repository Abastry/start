import { useMemo, useState } from 'react';
import { chargesInMonth, daysInMonth, upcomingMonths } from '../calc';
import { BellIcon, CalendarIcon, DownloadIcon } from '../components/Icons';
import { CategoryBadge, EmptyState } from '../components/ui';
import { INTERVAL_LABELS, categoryOf } from '../data';
import { downloadFile, fileStamp } from '../download';
import {
  MONTHS_DE,
  MONTHS_SHORT_DE,
  formatEUR,
  formatMonthYear,
} from '../format';
import { DEFAULT_REMINDERS } from '../reminders';
import { REMINDER_CHOICES, buildReminderCalendar } from '../reminders';
import type { CostItem } from '../types';

interface Props {
  items: CostItem[];
  onAdd: () => void;
  onLoadDemo: () => void;
}

const WEEKDAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

function monthMatrix(year: number, month: number): (number | null)[] {
  const first = new Date(year, month - 1, 1);
  const offset = (first.getDay() + 6) % 7; // Montag = 0
  const total = daysInMonth(year, month);
  const cells: (number | null)[] = Array.from({ length: offset }, () => null);
  for (let d = 1; d <= total; d += 1) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

export function CalendarView({ items, onAdd, onLoadDemo }: Props) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [selectedDay, setSelectedDay] = useState<number | null>(null);

  const charges = useMemo(() => chargesInMonth(items, year, month), [items, year, month]);
  const monthTotal = charges.reduce((sum, c) => sum + c.amount, 0);
  const byDay = useMemo(() => {
    const map = new Map<number, typeof charges>();
    for (const charge of charges) {
      const list = map.get(charge.day) ?? [];
      list.push(charge);
      map.set(charge.day, list);
    }
    return map;
  }, [charges]);
  const cells = monthMatrix(year, month);
  const todayKey = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
  const forecast = useMemo(() => upcomingMonths(items, new Date(year, month - 1, 1), 12), [items, year, month]);

  function shift(delta: number) {
    const d = new Date(year, month - 1 + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth() + 1);
    setSelectedDay(null);
  }

  function goToday() {
    setYear(now.getFullYear());
    setMonth(now.getMonth() + 1);
    setSelectedDay(now.getDate());
  }

  const selectedCharges = selectedDay ? byDay.get(selectedDay) ?? [] : [];
  const peak = forecast.reduce((best, entry) => (entry.total > best.total ? entry : best), forecast[0]);

  return (
    <div className="calendar-view">
      <header className="page-head page-head--row">
        <div>
          <span className="eyebrow">Zahlungskalender</span>
          <h1>Wann wird was fällig?</h1>
          <p className="page-sub">
            Alle Fälligkeiten im Monatsüberblick – inklusive Export als Kalenderdatei mit Erinnerungen.
          </p>
        </div>
        <div className="page-head-actions">
          <button type="button" className="btn btn-outline" onClick={goToday}>
            <CalendarIcon size={17} /> Heute
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={items.length === 0}
            onClick={() =>
              downloadFile(
                `abastry-erinnerungen-${fileStamp(new Date())}.ics`,
                buildReminderCalendar(items, now, 12, DEFAULT_REMINDERS),
                'text/calendar;charset=utf-8',
              )
            }
          >
            <DownloadIcon size={17} /> Kalender (.ics) exportieren
          </button>
        </div>
      </header>

      {items.length === 0 ? (
        <div className="panel">
          <EmptyState
            icon={<CalendarIcon size={28} />}
            title="Noch keine Fälligkeiten"
            text="Sobald Sie laufende Kosten eingetragen haben, sehen Sie hier jeden Monat, welche Zahlungen wann fällig werden."
            action={
              <div className="empty-actions">
                <button type="button" className="btn btn-primary" onClick={onAdd}>
                  Kosten hinzufügen
                </button>
                <button type="button" className="btn btn-ghost" onClick={onLoadDemo}>
                  Beispieldaten laden
                </button>
              </div>
            }
          />
        </div>
      ) : (
        <>
          <div className="calendar-layout">
            <section className="panel calendar-panel">
              <div className="calendar-head">
                <button type="button" className="icon-btn" onClick={() => shift(-1)} aria-label="Vorheriger Monat">
                  ‹
                </button>
                <div className="calendar-title">
                  <h2>{formatMonthYear(year, month)}</h2>
                  <span>
                    {charges.length} {charges.length === 1 ? 'Zahlung' : 'Zahlungen'} ·{' '}
                    <strong>{formatEUR(monthTotal)}</strong>
                  </span>
                </div>
                <button type="button" className="icon-btn" onClick={() => shift(1)} aria-label="Nächster Monat">
                  ›
                </button>
              </div>

              <div className="calendar-grid" role="grid" aria-label={`Kalender ${formatMonthYear(year, month)}`}>
                {WEEKDAYS.map((day) => (
                  <div key={day} className="calendar-weekday" role="columnheader">
                    {day}
                  </div>
                ))}
                {cells.map((day, index) => {
                  if (day === null) return <div key={`empty-${index}`} className="calendar-cell calendar-cell--empty" />;
                  const dayCharges = byDay.get(day) ?? [];
                  const isToday = `${year}-${month}-${day}` === todayKey;
                  const isSelected = selectedDay === day;
                  const dayTotal = dayCharges.reduce((s, c) => s + c.amount, 0);
                  return (
                    <button
                      key={day}
                      type="button"
                      className={`calendar-cell${isToday ? ' is-today' : ''}${isSelected ? ' is-selected' : ''}${dayCharges.length ? ' has-charges' : ''}`}
                      onClick={() => setSelectedDay(day === selectedDay ? null : day)}
                      aria-pressed={isSelected}
                      aria-label={`${day}. ${MONTHS_DE[month - 1]}: ${dayCharges.length ? `${formatEUR(dayTotal)} fällig` : 'keine Zahlungen'}`}
                    >
                      <span className="calendar-daynum">{day}</span>
                      {dayCharges.length > 0 && (
                        <span className="calendar-dots">
                          {dayCharges.slice(0, 4).map((c) => (
                            <span key={c.item.id} className="calendar-dot" style={{ backgroundColor: categoryOf(c.item.category).color }} />
                          ))}
                          {dayCharges.length > 4 && <span className="calendar-more">+{dayCharges.length - 4}</span>}
                        </span>
                      )}
                      {dayCharges.length > 0 && <span className="calendar-amount">{formatEUR(dayTotal, false)}</span>}
                    </button>
                  );
                })}
              </div>

              {selectedDay && (
                <div className="calendar-day-detail">
                  <h3>
                    {selectedDay}. {formatMonthYear(year, month)}
                  </h3>
                  {selectedCharges.length === 0 ? (
                    <p className="panel-note">An diesem Tag ist keine Zahlung fällig.</p>
                  ) : (
                    <ul className="day-charge-list">
                      {selectedCharges.map((c) => (
                        <li key={c.item.id}>
                          <CategoryBadge category={c.item.category} size="sm" />
                          <span className="day-charge-name">
                            <strong>{c.item.name}</strong>
                            <small>{c.item.note ?? INTERVAL_LABELS[c.item.interval]}</small>
                          </span>
                          <strong>{formatEUR(c.amount)}</strong>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </section>

            <aside className="calendar-side">
              <section className="panel">
                <div className="panel-head">
                  <div>
                    <h2>Diesen Monat</h2>
                    <p className="panel-sub">Alle fälligen Posten</p>
                  </div>
                </div>
                {charges.length === 0 ? (
                  <p className="panel-note">In diesem Monat sind keine Zahlungen fällig.</p>
                ) : (
                  <ul className="month-charge-list">
                    {charges.map((c) => (
                      <li key={c.item.id}>
                        <span className="month-charge-day">{c.day}.</span>
                        <CategoryBadge category={c.item.category} size="sm" />
                        <span className="month-charge-name">{c.item.name}</span>
                        <strong>{formatEUR(c.amount)}</strong>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="month-total">
                  <span>Summe {MONTHS_SHORT_DE[month - 1]}</span>
                  <strong>{formatEUR(monthTotal)}</strong>
                </div>
              </section>

              <section className="panel">
                <div className="panel-head">
                  <div>
                    <h2>Erinnerungen</h2>
                    <p className="panel-sub">Für den Kalender-Import</p>
                  </div>
                  <span className="kpi-icon kpi-icon--gold">
                    <BellIcon size={18} />
                  </span>
                </div>
                <p className="panel-note">
                  Die exportierte .ics-Datei enthält jeden Zahlungstermin der nächsten 12 Monate. Importieren
                  Sie sie in Google Kalender, Apple Kalender oder Outlook – standardmäßig mit Erinnerung 3 und
                  7 Tage vorher.
                </p>
                <ul className="reminder-list">
                  {REMINDER_CHOICES.map((choice) => (
                    <li key={choice.days}>{choice.label}</li>
                  ))}
                </ul>
                <p className="panel-note">
                  Der Export enthält immer die Erinnerungen {DEFAULT_REMINDERS.join(' und ')} Tage vorher.
                </p>
              </section>

              <section className="panel">
                <div className="panel-head">
                  <div>
                    <h2>Ausblick</h2>
                    <p className="panel-sub">12-Monats-Vorschau ab {MONTHS_SHORT_DE[month - 1]} {year}</p>
                  </div>
                </div>
                <ul className="forecast-mini">
                  {forecast.map((entry) => (
                    <li key={`${entry.year}-${entry.month}`} className={entry === peak ? 'is-peak' : ''}>
                      <span>
                        {MONTHS_SHORT_DE[entry.month - 1]} {String(entry.year).slice(2)}
                      </span>
                      <span className="forecast-mini-bar" aria-hidden="true">
                        <span style={{ width: `${peak && peak.total > 0 ? (entry.total / peak.total) * 100 : 0}%` }} />
                      </span>
                      <strong>{formatEUR(entry.total, false)}</strong>
                    </li>
                  ))}
                </ul>
                <p className="panel-note">
                  Höchster Monat: <strong>{MONTHS_DE[(peak?.month ?? 1) - 1]} {peak?.year}</strong> mit{' '}
                  {formatEUR(peak?.total ?? 0)}.
                </p>
              </section>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
