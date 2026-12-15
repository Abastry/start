import { useEffect, useRef, useState, type FormEvent } from 'react';
import { monthlyAverage, yearlyAmount } from '../calc';
import {
  CATEGORIES,
  INTERVAL_LABELS,
  INTERVAL_ORDER,
  categoryOf,
} from '../data';
import { parseAmountInput } from '../download';
import { MONTHS_DE, clampDueDay, formatEUR, formatMonthYear } from '../format';
import type { ItemInput } from '../hooks/useAppState';
import type { BillingInterval, CostItem } from '../types';
import { Modal } from './ui';

const NUMERIC_INTERVALS: BillingInterval[] = ['quarterly', 'halfyearly', 'yearly'];

function amountToInput(amount: number): string {
  return amount.toFixed(2).replace('.', ',');
}

interface Props {
  initial?: CostItem;
  onSave: (input: ItemInput) => void;
  onClose: () => void;
}

export function ItemForm({ initial, onSave, onClose }: Props) {
  const now = new Date();
  const [name, setName] = useState(initial?.name ?? '');
  const [amountText, setAmountText] = useState(initial ? amountToInput(initial.amount) : '');
  const [category, setCategory] = useState(initial?.category ?? 'abos');
  const [interval, setInterval] = useState<BillingInterval>(initial?.interval ?? 'monthly');
  const [dueDayText, setDueDayText] = useState(String(initial?.dueDay ?? now.getDate()));
  const [dueMonth, setDueMonth] = useState(initial?.dueMonth ?? now.getMonth() + 1);
  const [shared, setShared] = useState(initial?.shared ?? false);
  const [note, setNote] = useState(initial?.note ?? '');
  const [errors, setErrors] = useState<{ name?: string; amount?: string; dueDay?: string }>({});
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    nameRef.current?.focus();
  }, []);

  const amount = parseAmountInput(amountText);
  const needsMonth = NUMERIC_INTERVALS.includes(interval);
  const dueDayNum = Number.parseInt(dueDayText, 10);
  const validDay = Number.isFinite(dueDayNum) && dueDayNum >= 1 && dueDayNum <= 31;

  const previewItem: CostItem | null =
    Number.isFinite(amount) && amount >= 0
      ? {
          id: 'preview',
          name: name || 'Vorschau',
          category,
          amount,
          interval,
          dueDay: validDay ? clampDueDay(dueDayNum, needsMonth ? dueMonth : undefined) : 1,
          dueMonth: needsMonth ? dueMonth : undefined,
          shared,
          createdAt: 0,
        }
      : null;

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const nextErrors: typeof errors = {};
    const trimmed = name.trim();
    if (!trimmed) nextErrors.name = 'Bitte geben Sie einen Namen ein, z. B. „Netflix“.';
    const parsedAmount = parseAmountInput(amountText);
    if (!Number.isFinite(parsedAmount)) {
      nextErrors.amount = 'Bitte geben Sie einen Betrag ein, z. B. 12,99.';
    } else if (parsedAmount < 0) {
      nextErrors.amount = 'Der Betrag darf nicht negativ sein.';
    } else if (parsedAmount > 1_000_000) {
      nextErrors.amount = 'Der Betrag ist zu groß.';
    }
    const maxDay = interval === 'weekly' ? 7 : 31;
    if (!Number.isFinite(dueDayNum) || dueDayNum < 1 || dueDayNum > maxDay) {
      nextErrors.dueDay = `Bitte einen Tag zwischen 1 und ${maxDay} angeben.`;
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    onSave({
      name: trimmed.slice(0, 80),
      category,
      amount: Math.round(parsedAmount * 100) / 100,
      interval,
      dueDay: clampDueDay(dueDayNum, needsMonth ? dueMonth : undefined),
      dueMonth: needsMonth ? dueMonth : undefined,
      shared,
      note: note.trim() ? note.trim().slice(0, 200) : undefined,
    });
  }

  const activeCat = categoryOf(category);
  const monthName = (offset: number) => MONTHS_DE[(dueMonth - 1 + offset) % 12];
  const clampedDay = clampDueDay(Number.isFinite(dueDayNum) ? dueDayNum : 1, dueMonth);

  return (
    <Modal
      title={initial ? 'Kosten bearbeiten' : 'Neue laufende Kosten'}
      subtitle={
        initial
          ? 'Passen Sie Betrag, Intervall oder Fälligkeit an.'
          : 'Einmal eintragen – Monats- und Jahresausgaben werden automatisch berechnet.'
      }
      onClose={onClose}
    >
      <form className="item-form" onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor="item-name">Bezeichnung</label>
          <input
            id="item-name"
            ref={nameRef}
            type="text"
            value={name}
            maxLength={80}
            placeholder="z. B. Netflix, Stromabschlag, Kfz-Versicherung"
            autoComplete="off"
            aria-invalid={Boolean(errors.name)}
            onChange={(e) => setName(e.target.value)}
          />
          {errors.name && <span className="field-error">{errors.name}</span>}
        </div>

        <div className="form-row">
          <div className="field">
            <label htmlFor="item-amount">Betrag</label>
            <div className={`input-suffix${errors.amount ? ' has-error' : ''}`}>
              <input
                id="item-amount"
                type="text"
                inputMode="decimal"
                value={amountText}
                placeholder="0,00"
                autoComplete="off"
                aria-invalid={Boolean(errors.amount)}
                onChange={(e) => setAmountText(e.target.value)}
              />
              <span aria-hidden="true">€</span>
            </div>
            {errors.amount && <span className="field-error">{errors.amount}</span>}
          </div>

          <div className="field">
            <label htmlFor="item-day">Fällig am (Tag)</label>
            <input
              id="item-day"
              type="number"
              inputMode="numeric"
              min={1}
              max={interval === 'weekly' ? 7 : 31}
              value={dueDayText}
              aria-invalid={Boolean(errors.dueDay)}
              onChange={(e) => setDueDayText(e.target.value)}
            />
            {errors.dueDay && <span className="field-error">{errors.dueDay}</span>}
          </div>
        </div>

        <div className="field">
          <span className="field-label" id="interval-label">
            Abrechnung
          </span>
          <div className="segmented segmented--wrap" role="group" aria-labelledby="interval-label">
            {INTERVAL_ORDER.map((option) => (
              <button
                key={option}
                type="button"
                className={`segmented-btn${interval === option ? ' is-active' : ''}`}
                aria-pressed={interval === option}
                onClick={() => setInterval(option)}
              >
                {INTERVAL_LABELS[option]}
              </button>
            ))}
          </div>
        </div>

        {interval === 'weekly' && (
          <p className="field-hint">
            Wöchentliche Beträge werden als Monatsanteil berücksichtigt (Betrag × 52 ÷ 12) und im Kalender
            einmal im Monat als Monatsanteil geführt.
          </p>
        )}

        {needsMonth && (
          <div className="field">
            <label htmlFor="item-month">Fällig im Monat</label>
            <select
              id="item-month"
              value={dueMonth}
              onChange={(e) => setDueMonth(Number(e.target.value))}
            >
              {MONTHS_DE.map((label, index) => (
                <option key={label} value={index + 1}>
                  {label}
                </option>
              ))}
            </select>
            <span className="field-hint">
              {interval === 'yearly' &&
                `Einmal im Jahr am ${clampedDay}. ${monthName(0)} – wir verteilen den Betrag rechnerisch auf alle 12 Monate.`}
              {interval === 'quarterly' &&
                `Alle 3 Monate am ${clampedDay}.: ${monthName(0)}, ${monthName(3)}, ${monthName(6)}, ${monthName(9)}.`}
              {interval === 'halfyearly' &&
                `Alle 6 Monate am ${clampedDay}.: ${monthName(0)} und ${monthName(6)}.`}
            </span>
          </div>
        )}

        <div className="field">
          <span className="field-label" id="category-label">
            Kategorie
          </span>
          <div className="category-grid" role="group" aria-labelledby="category-label">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={`category-chip${category === cat.id ? ' is-active' : ''}`}
                style={
                  category === cat.id
                    ? { backgroundColor: `${cat.color}1c`, borderColor: cat.color, color: '#1f2a24' }
                    : undefined
                }
                aria-pressed={category === cat.id}
                onClick={() => setCategory(cat.id)}
              >
                <span aria-hidden="true">{cat.emoji}</span>
                <span>{cat.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <label htmlFor="item-note">Notiz (optional)</label>
          <input
            id="item-note"
            type="text"
            value={note}
            maxLength={200}
            placeholder="z. B. Kündbar zum Jahresende, Vertragsnummer …"
            onChange={(e) => setNote(e.target.value)}
          />
        </div>

        <label className="checkbox-row">
          <input type="checkbox" checked={shared} onChange={(e) => setShared(e.target.checked)} />
          <span>
            <strong>Gemeinsame Haushaltsausgabe</strong>
            <small>Wird von mehreren Familienmitgliedern getragen (z. B. Miete, Strom).</small>
          </span>
        </label>

        {previewItem && (
          <div className="form-preview" style={{ borderColor: `${activeCat.color}55` }}>
            <span className="form-preview-icon" aria-hidden="true">
              {activeCat.emoji}
            </span>
            <div>
              <strong>{formatEUR(monthlyAverage(previewItem))} pro Monat</strong>
              <span>
                {formatEUR(yearlyAmount(previewItem))} pro Jahr · {INTERVAL_LABELS[interval]}{' '}
                {formatEUR(amount)}
                {interval === 'weekly' ? ' pro Woche' : ''}
              </span>
            </div>
          </div>
        )}

        <div className="form-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Abbrechen
          </button>
          <button type="submit" className="btn btn-primary">
            {initial ? 'Änderungen speichern' : 'Kosten hinzufügen'}
          </button>
        </div>
      </form>
      <p className="form-footnote">
        Beispiel: {formatMonthYear(now.getFullYear(), now.getMonth() + 1)} – Beträge werden erst nach dem
        Speichern übernommen.
      </p>
    </Modal>
  );
}
