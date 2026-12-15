import { sanitizeItem } from './calc';
import type { AppState, CostItem } from './types';

export const STORAGE_KEY = 'abastry:v1';
/** Alter Schlüssel aus der Zeit vor der Umbenennung – wird beim ersten Laden übernommen. */
export const LEGACY_STORAGE_KEY = 'fixkosten-haushalt:v1';

export function emptyState(): AppState {
  return { version: 1, items: [], budget: { monthlyIncome: 0 } };
}

export function sanitizeState(raw: unknown): AppState {
  if (!raw || typeof raw !== 'object') return emptyState();
  const r = raw as Record<string, unknown>;
  const items = Array.isArray(r.items)
    ? r.items.map(sanitizeItem).filter((x): x is CostItem => x !== null)
    : [];
  const budgetRaw = (r.budget ?? {}) as Record<string, unknown>;
  const income = typeof budgetRaw.monthlyIncome === 'number' ? budgetRaw.monthlyIncome : 0;
  return {
    version: 1,
    items,
    budget: { monthlyIncome: Number.isFinite(income) && income > 0 ? income : 0 },
  };
}

export function loadState(): AppState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return null;
    const state = sanitizeState(JSON.parse(raw));
    if (!localStorage.getItem(STORAGE_KEY)) {
      // Daten aus der früheren App-Version unter dem neuen Namen weiterführen
      saveState(state);
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    }
    return state;
  } catch {
    return null;
  }
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Speicher voll oder blockiert – die App funktioniert weiterhin im Arbeitsspeicher
  }
}

export function serializeState(state: AppState): string {
  return JSON.stringify(state, null, 2);
}

export function parseStateFile(text: string): AppState {
  return sanitizeState(JSON.parse(text));
}

/** CSV-Export der Kostenliste (Semikolon-getrennt, für deutsches Excel). */
export function itemsToCsv(items: CostItem[], toCsvNumber: (n: number) => string): string {
  const header = ['Name', 'Kategorie', 'Betrag', 'Intervall', 'Fällig am', 'Fällig im Monat', 'Notiz'];
  const rows = [...items]
    .sort((a, b) => a.name.localeCompare(b.name, 'de'))
    .map((item) => [
      item.name,
      item.category,
      toCsvNumber(item.amount),
      item.interval,
      String(item.dueDay),
      item.dueMonth ? String(item.dueMonth) : '',
      item.note ?? '',
    ]);
  const escape = (cell: string) => (/[";\n\r]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell);
  return [header, ...rows].map((row) => row.map(escape).join(';')).join('\r\n') + '\r\n';
}
