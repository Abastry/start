import type { Summary } from '../calc';
import { upcomingMonths, upcomingPayments } from '../calc';
import { DonutChart, ForecastChart, PillBars, YearBars } from '../components/Charts';
import {
  AlertIcon,
  CalendarIcon,
  ClockIcon,
  PieIcon,
  PlusIcon,
  SparklesIcon,
  TrendUpIcon,
  WalletIcon,
} from '../components/Icons';
import { categoryOf } from '../data';
import { MONTHS_SHORT_DE, formatEUR, formatNumber, formatPercent } from '../format';
import type { CostItem } from '../types';

interface Props {
  items: CostItem[];
  summary: Summary;
  monthlyIncome: number;
  onAdd: () => void;
  onLoadDemo: () => void;
  onOpenCalendar: () => void;
  onOpenSettings: () => void;
}

export function Dashboard({
  items,
  summary,
  monthlyIncome,
  onAdd,
  onLoadDemo,
  onOpenCalendar,
  onOpenSettings,
}: Props) {
  const now = new Date();

  if (items.length === 0) {
    return (
      <section className="empty-hero">
        <div className="empty-hero-art" aria-hidden="true">
          <div className="empty-hero-card">
            <span>🏠</span>
            <div>
              <strong>Wohnen</strong>
              <small>980,00 € / Monat</small>
            </div>
          </div>
          <div className="empty-hero-card empty-hero-card--offset">
            <span>🎬</span>
            <div>
              <strong>Streaming</strong>
              <small>33,97 € / Monat</small>
            </div>
          </div>
          <div className="empty-hero-card empty-hero-card--offset2">
            <span>🛡️</span>
            <div>
              <strong>Versicherungen</strong>
              <small>48,67 € / Monat</small>
            </div>
          </div>
        </div>
        <div className="empty-hero-text">
          <span className="eyebrow">Abastry · Fixkosten im Griff</span>
          <h1>Alle laufenden Kosten Ihrer Familie – gebündelt an einem Ort.</h1>
          <p>
            Tragen Sie Miete, Strom, Versicherungen, Abos und alles Weitere einmal ein. Die App rechnet
            automatisch aus, was pro Monat und pro Jahr auf Sie zukommt – inklusive Fälligkeitskalender.
          </p>
          <div className="empty-hero-actions">
            <button type="button" className="btn btn-primary btn-lg" onClick={onAdd}>
              <PlusIcon size={18} /> Erste Kosten eintragen
            </button>
            <button type="button" className="btn btn-outline btn-lg" onClick={onLoadDemo}>
              <SparklesIcon size={18} /> Beispieldaten laden
            </button>
          </div>
          <ul className="empty-hero-points">
            <li>✔ Monats- und Jahresausgaben automatisch berechnet</li>
            <li>✔ Fälligkeiten im Kalender im Blick behalten</li>
            <li>✔ Alle Daten bleiben lokal in Ihrem Browser</li>
          </ul>
        </div>
      </section>
    );
  }

  const budgetShare = monthlyIncome > 0 ? summary.monthlyAverage / monthlyIncome : 0;
  const budgetLeft = monthlyIncome > 0 ? monthlyIncome - summary.monthlyAverage : 0;
  const forecast = upcomingMonths(items, now, 12);
  const upcoming = upcomingPayments(items, now, 45).slice(0, 6);

  return (
    <div className="dashboard">
      <header className="page-head">
        <div>
          <span className="eyebrow">
            {formatNumber(summary.count, 0)} {summary.count === 1 ? 'Posten' : 'Posten'} erfasst
          </span>
          <h1>Ihre laufenden Kosten</h1>
          <p className="page-sub">
            {MONTHS_SHORT_DE[now.getMonth()]} {now.getFullYear()} · Alle Beträge auf Monat und Jahr gebündelt
          </p>
        </div>
      </header>

      <section className="hero-strip" aria-label="Zusammenfassung">
        <div className="hero-main">
          <span className="hero-label">Durchschnitt pro Monat</span>
          <strong className="hero-value">{formatEUR(summary.monthlyAverage)}</strong>
          <span className="hero-meta">
            <TrendUpIcon size={16} /> {formatEUR(summary.yearlyTotal)} pro Jahr
          </span>
        </div>
        <div className="hero-side">
          <div className="hero-side-item">
            <span>Diesen Monat ({MONTHS_SHORT_DE[summary.thisMonth - 1]})</span>
            <strong>{formatEUR(summary.thisMonthTotal)}</strong>
          </div>
          <div className="hero-side-item">
            <span>Höchster Monat im Jahr</span>
            <strong>{formatEUR(Math.max(...summary.monthlyTotals))}</strong>
          </div>
          <div className="hero-side-item">
            <span>Niedrigster Monat im Jahr</span>
            <strong>{formatEUR(Math.min(...summary.monthlyTotals))}</strong>
          </div>
        </div>
      </section>

      <div className="kpi-grid">
        <article className="kpi-card">
          <span className="kpi-icon kpi-icon--green"><WalletIcon size={18} /></span>
          <span className="kpi-label">Jahresausgaben</span>
          <strong className="kpi-value">{formatEUR(summary.yearlyTotal)}</strong>
          <small>alle {formatNumber(summary.count, 0)} Posten zusammengerechnet</small>
        </article>
        <article className="kpi-card">
          <span className="kpi-icon kpi-icon--gold"><PieIcon size={18} /></span>
          <span className="kpi-label">Größte Kategorie</span>
          <strong className="kpi-value">
            {summary.byCategory[0] ? `${summary.byCategory[0].emoji} ${formatPercent(summary.byCategory[0].share * 100)}` : '–'}
          </strong>
          <small>{summary.byCategory[0] ? summary.byCategory[0].label : 'noch keine Daten'}</small>
        </article>
        <article className="kpi-card">
          <span className="kpi-icon kpi-icon--blue"><CalendarIcon size={18} /></span>
          <span className="kpi-label">Nächste Zahlung</span>
          <strong className="kpi-value">
            {upcoming[0]
              ? upcoming[0].inDays === 0
                ? 'Heute'
                : upcoming[0].inDays === 1
                  ? 'Morgen'
                  : `in ${upcoming[0].inDays} Tagen`
              : '–'}
          </strong>
          <small>
            {upcoming[0]
              ? `${upcoming[0].item.name} · ${formatEUR(upcoming[0].amount)}`
              : 'keine anstehenden Zahlungen'}
          </small>
        </article>
      </div>

      <section className="panel budget-panel">
        <div className="panel-head">
          <div>
            <h2>Fixkosten im Verhältnis zum Einkommen</h2>
            <p className="panel-sub">
              {monthlyIncome > 0
                ? `${formatPercent(budgetShare * 100)} Ihres monatlichen Nettoeinkommens sind fest gebunden.`
                : 'Hinterlegen Sie Ihr monatliches Nettoeinkommen, um die Fixkostenquote zu sehen.'}
            </p>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onOpenSettings}>
            {monthlyIncome > 0 ? 'Einkommen anpassen' : 'Einkommen hinterlegen'}
          </button>
        </div>
        {monthlyIncome > 0 && (
          <>
            <div className="budget-bar" role="img" aria-label={`Fixkostenquote ${formatPercent(budgetShare * 100)}`}>
              <div
                className={`budget-bar-fill${budgetShare > 0.6 ? ' is-high' : budgetShare > 0.4 ? ' is-mid' : ''}`}
                style={{ width: `${Math.min(budgetShare * 100, 100)}%` }}
              />
            </div>
            <div className="budget-legend">
              <span>
                Fixkosten <strong>{formatEUR(summary.monthlyAverage)}</strong>
              </span>
              <span>
                Einkommen <strong>{formatEUR(monthlyIncome)}</strong>
              </span>
              <span>
                {budgetLeft >= 0 ? 'Bleibt übrig' : 'Über dem Einkommen'}{' '}
                <strong className={budgetLeft < 0 ? 'neg' : ''}>{formatEUR(Math.abs(budgetLeft))}</strong>
              </span>
            </div>
            {budgetShare > 0.5 && (
              <p className="budget-hint">
                <AlertIcon size={16} />
                Über die Hälfte Ihres Einkommens ist durch laufende Kosten gebunden. Prüfen Sie, welche
                Verträge oder Abos Sie kündigen oder wechseln können.
              </p>
            )}
          </>
        )}
      </section>

      <div className="dash-grid">
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Ausgaben nach Kategorie</h2>
              <p className="panel-sub">Anteil an den gesamten Jahresausgaben</p>
            </div>
          </div>
          <div className="category-chart">
            <DonutChart
              data={summary.byCategory.map((c) => ({
                id: c.id,
                label: c.label,
                color: c.color,
                emoji: c.emoji,
                value: c.yearly,
                share: c.share,
              }))}
              centerLabel="Gesamt / Jahr"
              centerValue={formatEUR(summary.yearlyTotal, false)}
            />
            <PillBars
              data={summary.byCategory.map((c) => ({
                id: c.id,
                label: c.label,
                color: c.color,
                emoji: c.emoji,
                yearly: c.yearly,
                monthly: c.monthly,
                share: c.share,
              }))}
            />
          </div>
        </section>

        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Monatlicher Verlauf</h2>
              <p className="panel-sub">Was in jedem Monat des Jahres tatsächlich fällig wird</p>
            </div>
          </div>
          <YearBars monthlyTotals={summary.monthlyTotals} />
          <p className="panel-note">
            Einmalige Jahres- und Quartalsbeträge (z. B. Versicherungen) lassen einzelne Monate höher
            ausfallen – der Monatsdurchschnitt oben gleicht das aus.
          </p>
        </section>
      </div>

      <div className="dash-grid">
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Vorschau: die nächsten 12 Monate</h2>
              <p className="panel-sub">Erwartete Zahlungen inkl. einmaliger Posten</p>
            </div>
          </div>
          <ForecastChart data={forecast} />
        </section>

        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Nächste Zahlungen</h2>
              <p className="panel-sub">Fälligkeiten der kommenden 45 Tage</p>
            </div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={onOpenCalendar}>
              <CalendarIcon size={16} /> Kalender
            </button>
          </div>
          {upcoming.length === 0 ? (
            <p className="panel-note">In den nächsten 45 Tagen stehen keine Zahlungen an.</p>
          ) : (
            <ul className="upcoming-list">
              {upcoming.map((p) => {
                const cat = categoryOf(p.item.category);
                return (
                  <li key={`${p.item.id}-${p.date.toISOString().slice(0, 10)}`}>
                    <span className="upcoming-date" aria-hidden="true">
                      <strong>{p.date.getDate()}</strong>
                      <small>{MONTHS_SHORT_DE[p.date.getMonth()]}</small>
                    </span>
                    <span className="upcoming-dot" style={{ backgroundColor: cat.color }} aria-hidden="true">
                      {cat.emoji}
                    </span>
                    <span className="upcoming-text">
                      <strong>{p.item.name}</strong>
                      <small>
                        {p.inDays === 0
                          ? 'heute fällig'
                          : p.inDays === 1
                            ? 'morgen fällig'
                            : `in ${p.inDays} Tagen`}
                        {p.item.shared ? ' · gemeinsame Ausgabe' : ''}
                      </small>
                    </span>
                    <span className="upcoming-amount">{formatEUR(p.amount)}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <p className="dash-footnote">
        <ClockIcon size={14} /> Berechnung: {summary.count} Posten · Stand {now.toLocaleDateString('de-DE')} ·{' '}
        {summary.byInterval.map((b) => `${b.count}× ${b.label.toLowerCase()}`).join(', ')}
      </p>
    </div>
  );
}
