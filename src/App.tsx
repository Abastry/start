import { useCallback, useEffect, useMemo, useState } from 'react';
import { computeSummary } from './calc';
import { ItemForm } from './components/ItemForm';
import {
  CalendarIcon,
  LayoutIcon,
  ListIcon,
  PlusIcon,
  SlidersIcon,
} from './components/Icons';
import { newId } from './data';
import { formatEUR } from './format';
import { useAppState, type ItemInput } from './hooks/useAppState';
import type { CostItem, ViewId } from './types';
import { CalendarView } from './views/CalendarView';
import { CostList } from './views/CostList';
import { Dashboard } from './views/Dashboard';
import { Settings } from './views/Settings';

const NAV: { id: ViewId; label: string; icon: typeof LayoutIcon }[] = [
  { id: 'dashboard', label: 'Übersicht', icon: LayoutIcon },
  { id: 'list', label: 'Kosten', icon: ListIcon },
  { id: 'calendar', label: 'Kalender', icon: CalendarIcon },
  { id: 'settings', label: 'Einstellungen', icon: SlidersIcon },
];

type FormState = { mode: 'add' } | { mode: 'edit'; item: CostItem } | null;

export default function App() {
  const app = useAppState();
  const [view, setView] = useState<ViewId>('dashboard');
  const [form, setForm] = useState<FormState>(null);
  const [toast, setToast] = useState<string | null>(null);
  const summary = useMemo(() => computeSummary(app.items), [app.items]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showToast = useCallback((message: string) => setToast(message), []);

  const handleSave = useCallback(
    (input: ItemInput) => {
      if (form?.mode === 'edit') {
        app.updateItem(form.item.id, input);
        showToast(`„${input.name}“ wurde aktualisiert.`);
      } else {
        app.addItem(input);
        showToast(`„${input.name}“ wurde hinzugefügt.`);
      }
      setForm(null);
    },
    [app, form, showToast],
  );

  const handleDelete = useCallback(
    (id: string) => {
      const item = app.items.find((i) => i.id === id);
      app.removeItem(id);
      if (item) showToast(`„${item.name}“ wurde gelöscht.`);
    },
    [app, showToast],
  );

  const handleDuplicate = useCallback(
    (item: CostItem) => {
      const copy: CostItem = { ...item, id: newId(), name: `${item.name} (Kopie)`, createdAt: Date.now() };
      app.addItem(copy);
      showToast(`„${item.name}“ wurde dupliziert.`);
    },
    [app, showToast],
  );

  const handleLoadDemo = useCallback(() => {
    app.loadDemo();
    showToast('Beispieldaten wurden geladen.');
  }, [app, showToast]);

  const handleReset = useCallback(() => {
    app.resetAll();
    showToast('Alle Daten wurden zurückgesetzt.');
  }, [app, showToast]);

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            A
          </span>
          <div>
            <strong>Abastry</strong>
            <small>Fixkosten im Griff</small>
          </div>
        </div>

        <nav className="nav" aria-label="Hauptnavigation">
          {NAV.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className={`nav-item${view === id ? ' is-active' : ''}`}
              aria-current={view === id ? 'page' : undefined}
              onClick={() => setView(id)}
            >
              <Icon size={19} />
              <span>{label}</span>
              {id === 'list' && app.items.length > 0 && <span className="nav-count">{app.items.length}</span>}
            </button>
          ))}
        </nav>

        <button type="button" className="btn btn-primary sidebar-add" onClick={() => setForm({ mode: 'add' })}>
          <PlusIcon size={18} /> Kosten hinzufügen
        </button>

        <div className="sidebar-summary" aria-label="Kurzübersicht">
          <span>Monatlich</span>
          <strong>{formatEUR(summary.monthlyAverage)}</strong>
          <span>Jährlich</span>
          <strong>{formatEUR(summary.yearlyTotal)}</strong>
        </div>

        <p className="sidebar-foot">Lokal & privat – Ihre Daten verlassen diesen Browser nicht.</p>
      </aside>

      <div className="main-wrap">
        <main className="main" id="main">
          {view === 'dashboard' && (
            <Dashboard
              items={app.items}
              summary={summary}
              monthlyIncome={app.budget.monthlyIncome}
              onAdd={() => setForm({ mode: 'add' })}
              onLoadDemo={handleLoadDemo}
              onOpenCalendar={() => setView('calendar')}
              onOpenSettings={() => setView('settings')}
            />
          )}
          {view === 'list' && (
            <CostList
              items={app.items}
              onAdd={() => setForm({ mode: 'add' })}
              onEdit={(item) => setForm({ mode: 'edit', item })}
              onDelete={handleDelete}
              onDuplicate={handleDuplicate}
              onLoadDemo={handleLoadDemo}
            />
          )}
          {view === 'calendar' && (
            <CalendarView items={app.items} onAdd={() => setForm({ mode: 'add' })} onLoadDemo={handleLoadDemo} />
          )}
          {view === 'settings' && (
            <Settings
              items={app.items}
              monthlyIncome={app.budget.monthlyIncome}
              summaryMonthly={summary.monthlyAverage}
              onSetIncome={app.setIncome}
              onLoadDemo={handleLoadDemo}
              onReplaceState={(state) => {
                app.replaceState(state);
                showToast('Sicherung wurde übernommen.');
              }}
              onReset={handleReset}
              onExportState={() => ({ version: 1, items: app.items, budget: app.budget })}
            />
          )}
        </main>

        <nav className="bottom-nav" aria-label="Navigation (mobil)">
          {NAV.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className={`bottom-nav-item${view === id ? ' is-active' : ''}`}
              aria-current={view === id ? 'page' : undefined}
              onClick={() => setView(id)}
            >
              <Icon size={20} />
              <span>{label}</span>
            </button>
          ))}
        </nav>
      </div>

      <button
        type="button"
        className="fab"
        aria-label="Kosten hinzufügen"
        onClick={() => setForm({ mode: 'add' })}
      >
        <PlusIcon size={24} />
      </button>

      {form && (
        <ItemForm
          initial={form.mode === 'edit' ? form.item : undefined}
          onSave={handleSave}
          onClose={() => setForm(null)}
        />
      )}

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}
