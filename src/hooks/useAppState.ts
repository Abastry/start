import { useCallback, useEffect, useState } from 'react';
import { demoItems, newId } from '../data';
import { emptyState, loadState, saveState } from '../storage';
import type { AppState, CostItem } from '../types';

export type ItemInput = Omit<CostItem, 'id' | 'createdAt'>;

export function useAppState() {
  const [state, setState] = useState<AppState>(() => loadState() ?? emptyState());

  useEffect(() => {
    saveState(state);
  }, [state]);

  const addItem = useCallback((input: ItemInput) => {
    const item: CostItem = { ...input, id: newId(), createdAt: Date.now() };
    setState((s) => ({ ...s, items: [...s.items, item] }));
  }, []);

  const updateItem = useCallback((id: string, input: ItemInput) => {
    setState((s) => ({
      ...s,
      items: s.items.map((it) => (it.id === id ? { ...it, ...input, id: it.id, createdAt: it.createdAt } : it)),
    }));
  }, []);

  const removeItem = useCallback((id: string) => {
    setState((s) => ({ ...s, items: s.items.filter((it) => it.id !== id) }));
  }, []);

  const setIncome = useCallback((monthlyIncome: number) => {
    setState((s) => ({
      ...s,
      budget: { ...s.budget, monthlyIncome: Number.isFinite(monthlyIncome) ? Math.max(0, monthlyIncome) : 0 },
    }));
  }, []);

  const loadDemo = useCallback(() => {
    setState((s) => ({ ...s, items: demoItems() }));
  }, []);

  const replaceState = useCallback((next: AppState) => {
    setState(next);
  }, []);

  const resetAll = useCallback(() => {
    setState(emptyState());
  }, []);

  return {
    items: state.items,
    budget: state.budget,
    addItem,
    updateItem,
    removeItem,
    setIncome,
    loadDemo,
    replaceState,
    resetAll,
  };
}
