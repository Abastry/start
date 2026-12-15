export type BillingInterval = 'weekly' | 'monthly' | 'quarterly' | 'halfyearly' | 'yearly';

export interface CostItem {
  id: string;
  name: string;
  category: string;
  amount: number; // Betrag pro Abrechnungszeitraum in Euro
  interval: BillingInterval;
  /** Fälligkeitstag innerhalb des Abrechnungszeitraums (1–31) */
  dueDay: number;
  /** Monat (1–12), nur relevant bei vierteljährlich / halbjährlich / jährlich */
  dueMonth?: number;
  shared: boolean;
  note?: string;
  createdAt: number;
}

export interface CategoryDef {
  id: string;
  label: string;
  color: string;
  emoji: string;
}

export interface Budget {
  monthlyIncome: number;
}

export interface AppState {
  version: 1;
  items: CostItem[];
  budget: Budget;
}

export type ViewId = 'dashboard' | 'list' | 'calendar' | 'settings';
