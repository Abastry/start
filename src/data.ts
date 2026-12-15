import type { BillingInterval, CategoryDef, CostItem } from './types';

export const CATEGORIES: CategoryDef[] = [
  { id: 'wohnen', label: 'Wohnen & Nebenkosten', color: '#2f6b4f', emoji: '🏠' },
  { id: 'energie', label: 'Strom, Gas & Wasser', color: '#d9a13b', emoji: '⚡' },
  { id: 'kommunikation', label: 'Internet & Telefon', color: '#3b6ea8', emoji: '📶' },
  { id: 'versicherungen', label: 'Versicherungen', color: '#7a5aa6', emoji: '🛡️' },
  { id: 'abos', label: 'Streaming & Abos', color: '#c8553d', emoji: '🎬' },
  { id: 'mobilitaet', label: 'Auto & Mobilität', color: '#4a7c8c', emoji: '🚗' },
  { id: 'gesundheit', label: 'Gesundheit & Vorsorge', color: '#b5651d', emoji: '💊' },
  { id: 'kinder', label: 'Kinder & Bildung', color: '#d17a9c', emoji: '🎒' },
  { id: 'haushalt', label: 'Haushalt & Mitgliedschaften', color: '#6b7280', emoji: '🛒' },
  { id: 'sonstiges', label: 'Sonstiges', color: '#9ca3af', emoji: '📦' },
];

export const CATEGORY_MAP: Record<string, CategoryDef> = Object.fromEntries(
  CATEGORIES.map((c) => [c.id, c]),
);

export const FALLBACK_CATEGORY: CategoryDef = {
  id: 'sonstiges',
  label: 'Sonstiges',
  color: '#9ca3af',
  emoji: '📦',
};

export function categoryOf(id: string): CategoryDef {
  return CATEGORY_MAP[id] ?? FALLBACK_CATEGORY;
}

export const INTERVAL_LABELS: Record<BillingInterval, string> = {
  weekly: 'Wöchentlich',
  monthly: 'Monatlich',
  quarterly: 'Vierteljährlich',
  halfyearly: 'Halbjährlich',
  yearly: 'Jährlich',
};

/** Anzahl Abrechnungen pro Jahr je Intervall */
export const INTERVAL_FACTOR: Record<BillingInterval, number> = {
  weekly: 365 / 7,
  monthly: 12,
  quarterly: 4,
  halfyearly: 2,
  yearly: 1,
};

/** Anzahl Monate zwischen zwei Abrechnungen */
export const INTERVAL_MONTH_STEP: Record<BillingInterval, number> = {
  weekly: 0,
  monthly: 1,
  quarterly: 3,
  halfyearly: 6,
  yearly: 12,
};

export const INTERVAL_ORDER: BillingInterval[] = [
  'weekly',
  'monthly',
  'quarterly',
  'halfyearly',
  'yearly',
];

let idCounter = 0;
export function newId(): string {
  idCounter += 1;
  return `c_${Date.now().toString(36)}_${idCounter.toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 6)}`;
}

export interface DemoItemInput {
  name: string;
  category: string;
  amount: number;
  interval: BillingInterval;
  dueDay: number;
  dueMonth?: number;
  shared?: boolean;
}

export function demoItems(): CostItem[] {
  const now = Date.now();
  const inputs: DemoItemInput[] = [
    { name: 'Kaltmiete', category: 'wohnen', amount: 980, interval: 'monthly', dueDay: 1, shared: true },
    { name: 'Hausratversicherung', category: 'versicherungen', amount: 96, interval: 'yearly', dueDay: 15, dueMonth: 3, shared: true },
    { name: 'Strom (Stadtwerke)', category: 'energie', amount: 118, interval: 'monthly', dueDay: 5, shared: true },
    { name: 'Gas & Fernwärme', category: 'energie', amount: 74, interval: 'monthly', dueDay: 5, shared: true },
    { name: 'Grundsteuer', category: 'wohnen', amount: 310, interval: 'yearly', dueDay: 15, dueMonth: 8, shared: true },
    { name: 'DSL 250 – Internet & Festnetz', category: 'kommunikation', amount: 44.99, interval: 'monthly', dueDay: 12 },
    { name: 'Mobilfunk-Familientarif', category: 'kommunikation', amount: 39.99, interval: 'monthly', dueDay: 18, shared: true },
    { name: 'Rundfunkbeitrag', category: 'kommunikation', amount: 55.08, interval: 'quarterly', dueDay: 15, dueMonth: 1, shared: true },
    { name: 'Kfz-Versicherung', category: 'versicherungen', amount: 420, interval: 'yearly', dueDay: 1, dueMonth: 11 },
    { name: 'Privathaftpflicht', category: 'versicherungen', amount: 68, interval: 'yearly', dueDay: 10, dueMonth: 5, shared: true },
    { name: 'Netflix Standard', category: 'abos', amount: 13.99, interval: 'monthly', dueDay: 3 },
    { name: 'Spotify Family', category: 'abos', amount: 19.99, interval: 'monthly', dueDay: 8, shared: true },
    { name: 'Disney+', category: 'abos', amount: 9.99, interval: 'monthly', dueDay: 21 },
    { name: 'Zeitung digital', category: 'abos', amount: 39.9, interval: 'monthly', dueDay: 2 },
    { name: 'Fitnessstudio', category: 'gesundheit', amount: 29.9, interval: 'monthly', dueDay: 1 },
    { name: 'Zahnzusatzversicherung', category: 'gesundheit', amount: 32, interval: 'monthly', dueDay: 15, shared: true },
    { name: 'ADAC Mitgliedschaft', category: 'mobilitaet', amount: 54, interval: 'yearly', dueDay: 20, dueMonth: 4 },
    { name: 'Musikschule Kind', category: 'kinder', amount: 60, interval: 'monthly', dueDay: 10 },
    { name: 'Schulessen', category: 'kinder', amount: 80, interval: 'monthly', dueDay: 1 },
    { name: 'Hausmeister & Gartenpflege', category: 'wohnen', amount: 180, interval: 'quarterly', dueDay: 15, dueMonth: 2, shared: true },
  ];
  const sorted = [...inputs].sort((a, b) => a.name.localeCompare(b.name, 'de'));
  return sorted.map((input, index) => ({
    id: newId(),
    shared: false,
    ...input,
    createdAt: now + index,
  }));
}
