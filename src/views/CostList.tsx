import { useMemo, useState } from 'react';
import { monthlyAverage, yearlyAmount } from '../calc';
import {
  DownloadIcon,
  PencilIcon,
  PlusIcon,
  RefreshIcon,
  SearchIcon,
  TrashIcon,
  XIcon,
} from '../components/Icons';
import { CategoryBadge, EmptyState, Modal } from '../components/ui';
import { CATEGORIES, INTERVAL_LABELS, INTERVAL_ORDER, categoryOf } from '../data';
import { downloadFile, fileStamp } from '../download';
import { MONTHS_SHORT_DE, formatEUR } from '../format';
import { itemsToCsv } from '../storage';
import type { BillingInterval, CostItem } from '../types';

interface Props {
  items: CostItem[];
  onAdd: () => void;
  onEdit: (item: CostItem) => void;
  onDelete: (id: string) => void;
  onDuplicate: (item: CostItem) => void;
  onLoadDemo: () => void;
}

type SortKey = 'name' | 'amount' | 'monthly' | 'day';

function dueText(item: CostItem): string {
  if (item.interval === 'monthly') return `${item.dueDay}. jeden Monat`;
  if (item.interval === 'weekly') return `wöchentlich (Monatsanteil)`;
  return `${item.dueDay}. ${MONTHS_SHORT_DE[(item.dueMonth ?? 1) - 1]}`;
}

export function CostList({ items, onAdd, onEdit, onDelete, onDuplicate, onLoadDemo }: Props) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string>('alle');
  const [interval, setInterval] = useState<BillingInterval | 'alle'>('alle');
  const [sort, setSort] = useState<SortKey>('name');
  const [confirmDelete, setConfirmDelete] = useState<CostItem | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = items.filter((item) => {
      if (category !== 'alle' && item.category !== category) return false;
      if (interval !== 'alle' && item.interval !== interval) return false;
      if (q && !`${item.name} ${item.note ?? ''} ${categoryOf(item.category).label}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
    const sorted = [...list];
    sorted.sort((a, b) => {
      switch (sort) {
        case 'amount':
          return b.amount - a.amount;
        case 'monthly':
          return monthlyAverage(b) - monthlyAverage(a);
        case 'day':
          return a.dueDay - b.dueDay || a.name.localeCompare(b.name, 'de');
        default:
          return a.name.localeCompare(b.name, 'de');
      }
    });
    return sorted;
  }, [items, query, category, interval, sort]);

  const filteredMonthly = filtered.reduce((sum, item) => sum + monthlyAverage(item), 0);
  const filteredYearly = filtered.reduce((sum, item) => sum + yearlyAmount(item), 0);
  const hasFilter = query.trim() !== '' || category !== 'alle' || interval !== 'alle';
  const usedCategories = CATEGORIES.filter((c) => items.some((i) => i.category === c.id));
  const usedIntervals = INTERVAL_ORDER.filter((i) => items.some((it) => it.interval === i));

  function exportCsv() {
    const csv = itemsToCsv(filtered, (n) => n.toFixed(2).replace('.', ','));
    downloadFile(`abastry-kosten-${fileStamp(new Date())}.csv`, '\uFEFF' + csv, 'text/csv;charset=utf-8');
  }

  return (
    <div className="cost-list-view">
      <header className="page-head page-head--row">
        <div>
          <span className="eyebrow">Kostenverwaltung</span>
          <h1>Alle laufenden Kosten</h1>
          <p className="page-sub">
            {hasFilter
              ? `${filtered.length} von ${items.length} Posten angezeigt · ${formatEUR(filteredMonthly)} / Monat · ${formatEUR(filteredYearly)} / Jahr`
              : `${items.length} Posten · ${formatEUR(filteredMonthly)} / Monat · ${formatEUR(filteredYearly)} / Jahr`}
          </p>
        </div>
        <div className="page-head-actions">
          <button type="button" className="btn btn-outline" onClick={exportCsv} disabled={filtered.length === 0}>
            <DownloadIcon size={17} /> CSV-Export
          </button>
          <button type="button" className="btn btn-primary" onClick={onAdd}>
            <PlusIcon size={17} /> Kosten hinzufügen
          </button>
        </div>
      </header>

      {items.length === 0 ? (
        <div className="panel">
          <EmptyState
            icon={<span aria-hidden="true">🧾</span>}
            title="Noch keine Kosten eingetragen"
            text="Legen Sie mit Miete, Strom oder Netflix los – oder laden Sie Beispieldaten, um sich einen Überblick zu verschaffen."
            action={
              <div className="empty-actions">
                <button type="button" className="btn btn-primary" onClick={onAdd}>
                  <PlusIcon size={17} /> Erste Kosten eintragen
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
          <section className="filter-bar" aria-label="Filter und Sortierung">
            <div className="search-field">
              <SearchIcon size={18} />
              <input
                type="search"
                value={query}
                placeholder="Suchen (z. B. Netflix, Strom) …"
                aria-label="Kosten durchsuchen"
                onChange={(e) => setQuery(e.target.value)}
              />
              {query && (
                <button type="button" className="search-clear" aria-label="Suche löschen" onClick={() => setQuery('')}>
                  <XIcon size={16} />
                </button>
              )}
            </div>
            <label className="filter-select">
              <span>Kategorie</span>
              <select value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="alle">Alle Kategorien</option>
                {usedCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.emoji} {c.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="filter-select">
              <span>Abrechnung</span>
              <select value={interval} onChange={(e) => setInterval(e.target.value as BillingInterval | 'alle')}>
                <option value="alle">Alle Intervalle</option>
                {usedIntervals.map((i) => (
                  <option key={i} value={i}>
                    {INTERVAL_LABELS[i]}
                  </option>
                ))}
              </select>
            </label>
            <label className="filter-select">
              <span>Sortierung</span>
              <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
                <option value="name">Name (A–Z)</option>
                <option value="monthly">Monatsbetrag (hoch → niedrig)</option>
                <option value="amount">Betrag (hoch → niedrig)</option>
                <option value="day">Fälligkeitstag</option>
              </select>
            </label>
            {hasFilter && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setQuery('');
                  setCategory('alle');
                  setInterval('alle');
                }}
              >
                Filter zurücksetzen
              </button>
            )}
          </section>

          {filtered.length === 0 ? (
            <div className="panel">
              <EmptyState
                icon={<SearchIcon size={28} />}
                title="Keine Treffer"
                text="Für diese Suche oder Filterkombination wurden keine Kosten gefunden."
                action={
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => {
                      setQuery('');
                      setCategory('alle');
                      setInterval('alle');
                    }}
                  >
                    Filter zurücksetzen
                  </button>
                }
              />
            </div>
          ) : (
            <div className="panel table-panel">
              <div className="table-scroll">
                <table className="cost-table">
                  <thead>
                    <tr>
                      <th scope="col">Kosten</th>
                      <th scope="col">Kategorie</th>
                      <th scope="col">Abrechnung</th>
                      <th scope="col" className="num">
                        Betrag
                      </th>
                      <th scope="col" className="num">
                        Pro Monat
                      </th>
                      <th scope="col" className="num">
                        Pro Jahr
                      </th>
                      <th scope="col">Fällig</th>
                      <th scope="col" aria-label="Aktionen" />
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((item) => {
                      const cat = categoryOf(item.category);
                      return (
                        <tr key={item.id}>
                          <td>
                            <div className="cost-name">
                              <CategoryBadge category={item.category} size="sm" />
                              <div>
                                <strong>{item.name}</strong>
                                {item.shared && <span className="tag tag--shared">gemeinsam</span>}
                                {item.note && <small className="cost-note">{item.note}</small>}
                              </div>
                            </div>
                          </td>
                          <td data-label="Kategorie">
                            <span className="cat-pill" style={{ backgroundColor: `${cat.color}18`, color: cat.color }}>
                              {cat.label}
                            </span>
                          </td>
                          <td data-label="Abrechnung">{INTERVAL_LABELS[item.interval]}</td>
                          <td data-label="Betrag" className="num">
                            {formatEUR(item.amount)}
                          </td>
                          <td data-label="Pro Monat" className="num strong">
                            {formatEUR(monthlyAverage(item))}
                          </td>
                          <td data-label="Pro Jahr" className="num">
                            {formatEUR(yearlyAmount(item))}
                          </td>
                          <td data-label="Fällig">{dueText(item)}</td>
                          <td className="row-actions">
                            <button
                              type="button"
                              className="icon-btn"
                              title="Duplizieren"
                              aria-label={`${item.name} duplizieren`}
                              onClick={() => onDuplicate(item)}
                            >
                              <RefreshIcon size={17} />
                            </button>
                            <button
                              type="button"
                              className="icon-btn"
                              title="Bearbeiten"
                              aria-label={`${item.name} bearbeiten`}
                              onClick={() => onEdit(item)}
                            >
                              <PencilIcon size={17} />
                            </button>
                            <button
                              type="button"
                              className="icon-btn icon-btn--danger"
                              title="Löschen"
                              aria-label={`${item.name} löschen`}
                              onClick={() => setConfirmDelete(item)}
                            >
                              <TrashIcon size={17} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td colSpan={4}>
                        <strong>Summe{hasFilter ? ' (gefiltert)' : ''}</strong>
                      </td>
                      <td className="num strong">{formatEUR(filteredMonthly)}</td>
                      <td className="num strong">{formatEUR(filteredYearly)}</td>
                      <td colSpan={2} />
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {confirmDelete && (
        <Modal
          title="Kosten wirklich löschen?"
          subtitle="Dieser Posten wird aus Ihrer Kostenübersicht entfernt."
          onClose={() => setConfirmDelete(null)}
        >
          <p className="confirm-text">
            <strong>{confirmDelete.name}</strong> ({formatEUR(confirmDelete.amount)}{' '}
            {INTERVAL_LABELS[confirmDelete.interval].toLowerCase()}) wird dauerhaft gelöscht.
          </p>
          <div className="form-actions">
            <button type="button" className="btn btn-ghost" onClick={() => setConfirmDelete(null)}>
              Abbrechen
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => {
                onDelete(confirmDelete.id);
                setConfirmDelete(null);
              }}
            >
              <TrashIcon size={17} /> Endgültig löschen
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
