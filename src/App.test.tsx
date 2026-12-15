// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { ItemForm } from './components/ItemForm';

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
});

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 5, 15, 10, 0, 0)); // 15. Juni 2026
});

function click(el: Element | null) {
  if (!el) throw new Error('Element nicht gefunden');
  fireEvent.click(el);
}

function button(name: string | RegExp) {
  // Desktop-Sidebar und mobile Navigation enthalten teils identische Buttons –
  // im Test wird jeweils der erste Treffer verwendet.
  return screen.getAllByRole('button', { name })[0];
}

describe('App-Abläufe', () => {
  it('zeigt den Einstieg und lädt Beispieldaten', () => {
    render(<App />);
    expect(screen.getByText(/Alle laufenden Kosten Ihrer Familie/)).toBeTruthy();
    click(button(/Beispieldaten laden/i));
    expect(screen.getByText('Ihre laufenden Kosten')).toBeTruthy();
    // 20 Demo-Posten mit Jahreskosten 20.401,32 € → Monatsdurchschnitt 1.700,11 €
    expect(screen.getAllByText(/1\.700,11 €/).length).toBeGreaterThan(0);
    expect(screen.getByText(/2[01] Posten erfasst/)).toBeTruthy();
  });

  it('legt Kosten über das Formular an und validiert Eingaben', () => {
    render(<App />);
    click(button(/Erste Kosten eintragen/i));
    const dialog = screen.getByRole('dialog');
    click(within(dialog).getByRole('button', { name: /Kosten hinzufügen/i }));
    expect(within(dialog).getByText(/Bitte geben Sie einen Namen ein/)).toBeTruthy();
    expect(within(dialog).getByText(/Bitte geben Sie einen Betrag ein/)).toBeTruthy();

    fireEvent.change(within(dialog).getByLabelText('Bezeichnung'), { target: { value: 'Netflix' } });
    fireEvent.change(within(dialog).getByLabelText('Betrag'), { target: { value: '12,99' } });
    fireEvent.change(within(dialog).getByLabelText('Fällig am (Tag)'), { target: { value: '3' } });
    // Vorschau: 12,99 € / Monat und 155,88 € / Jahr
    expect(within(dialog).getByText('12,99 € pro Monat')).toBeTruthy();
    expect(within(dialog).getByText(/155,88 € pro Jahr/)).toBeTruthy();

    click(within(dialog).getByRole('button', { name: /Kosten hinzufügen/i }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByText('Ihre laufenden Kosten')).toBeTruthy();
    expect(screen.getAllByText(/12,99 €/).length).toBeGreaterThan(0);
    expect(screen.getByText(/1 Posten erfasst/)).toBeTruthy();
  });

  it('berechnet jährliche Posten auf Monatswerte herunter', () => {
    const onSave = vi.fn();
    render(<ItemForm onSave={onSave} onClose={() => {}} />);
    fireEvent.change(screen.getByLabelText('Bezeichnung'), { target: { value: 'Kfz-Versicherung' } });
    fireEvent.change(screen.getByLabelText('Betrag'), { target: { value: '1200' } });
    click(screen.getByRole('button', { name: 'Jährlich' }));
    expect(screen.getByText(/wir verteilen den Betrag rechnerisch auf alle 12 Monate/)).toBeTruthy();
    expect(screen.getByText('100,00 € pro Monat')).toBeTruthy();
    const monthSelect = screen.getByLabelText('Fällig im Monat') as HTMLSelectElement;
    fireEvent.change(monthSelect, { target: { value: '11' } });
    click(screen.getByRole('button', { name: /Kosten hinzufügen/i }));
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave.mock.calls[0][0]).toMatchObject({
      name: 'Kfz-Versicherung',
      amount: 1200,
      interval: 'yearly',
      dueMonth: 11,
      dueDay: 15,
    });
  });

  it('filtert, dupliziert und löscht Kosten', () => {
    render(<App />);
    click(button(/Beispieldaten laden/i));
    click(button(/^Kosten$/));
    expect(screen.getByText('Alle laufenden Kosten')).toBeTruthy();
    expect(screen.getByText('Netflix Standard')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Kosten durchsuchen'), { target: { value: 'netflix' } });
    expect(screen.getByText('Netflix Standard')).toBeTruthy();
    expect(screen.queryByText('Kaltmiete')).toBeNull();
    expect(screen.getByText(/1 von 20 Posten angezeigt/)).toBeTruthy();

    click(screen.getByRole('button', { name: 'Netflix Standard duplizieren' }));
    expect(screen.getByText('Netflix Standard (Kopie)')).toBeTruthy();
    expect(screen.getByText(/2 von 21 Posten angezeigt/)).toBeTruthy();

    click(screen.getByRole('button', { name: 'Netflix Standard (Kopie) löschen' }));
    const dialog = screen.getByRole('dialog');
    click(within(dialog).getByRole('button', { name: /Endgültig löschen/i }));
    expect(screen.queryByText('Netflix Standard (Kopie)')).toBeNull();
    expect(screen.getByText(/1 von 20 Posten angezeigt/)).toBeTruthy();
  });

  it('speichert Daten dauerhaft und lädt sie beim nächsten Start', () => {
    const first = render(<App />);
    click(button(/Beispieldaten laden/i));
    first.unmount();
    render(<App />);
    expect(screen.getByText('Ihre laufenden Kosten')).toBeTruthy();
    expect(screen.getByText(/20 Posten erfasst/)).toBeTruthy();
  });

  it('zeigt den Fälligkeitskalender mit Monatssumme', () => {
    render(<App />);
    click(button(/Beispieldaten laden/i));
    click(button(/^Kalender$/));
    expect(screen.getByText('Wann wird was fällig?')).toBeTruthy();
    // Juni 2026: Kaltmiete 980, Strom 118, Gas 74, DSL 44,99, Mobilfunk 39,99, Netflix 13,99, Spotify 19,99, Disney+ 9,99, Zeitung 39,90, Fitness 29,90, Zahnzusatz 32, Musikschule 60, Schulessen 80
    expect(screen.getByRole('heading', { name: 'Juni 2026' })).toBeTruthy();
    expect(screen.getByText(/13 Zahlungen/)).toBeTruthy();
    expect(screen.getAllByText('1.542,75 €').length).toBeGreaterThan(0);
  });

  it('übernimmt das Einkommen und zeigt die Fixkostenquote', () => {
    render(<App />);
    click(button(/Beispieldaten laden/i));
    click(button(/^Einstellungen$/));
    fireEvent.change(screen.getByLabelText('Monatliches Nettoeinkommen in Euro'), { target: { value: '4.000' } });
    click(button(/^Speichern$/));
    expect(screen.getByText('Fixkostenquote')).toBeTruthy();
    expect(screen.getAllByText(/%$/).length).toBeGreaterThan(0);
  });

  it('setzt alle Daten nach Bestätigung zurück', () => {
    render(<App />);
    click(button(/Beispieldaten laden/i));
    click(button(/^Einstellungen$/));
    click(button(/Alle Daten zurücksetzen/i));
    const dialog = screen.getByRole('dialog');
    click(within(dialog).getByRole('button', { name: /Alles zurücksetzen/i }));
    expect(screen.queryByRole('dialog')).toBeNull();
    click(button(/^Übersicht$/));
    expect(screen.getByText(/Alle laufenden Kosten Ihrer Familie/)).toBeTruthy();
  });

  it('exportiert CSV und ICS ohne Fehler', () => {
    const createObjectURL = vi.fn(() => 'blob:test');
    Object.defineProperty(URL, 'createObjectURL', { value: createObjectURL, configurable: true });
    Object.defineProperty(URL, 'revokeObjectURL', { value: vi.fn(), configurable: true });
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    render(<App />);
    click(button(/Beispieldaten laden/i));
    click(button(/^Kosten$/));
    click(button(/CSV-Export/i));
    expect(createObjectURL).toHaveBeenCalled();
    clickSpy.mockClear();

    click(button(/^Kalender$/));
    act(() => {
      click(button(/Kalender \(\.ics\) exportieren/i));
    });
    expect(clickSpy).toHaveBeenCalled();
  });

  it('übernimmt gespeicherte Daten aus dem alten Schlüssel (Umbenennung auf Abastry)', () => {
    localStorage.setItem(
      'fixkosten-haushalt:v1',
      JSON.stringify({ version: 1, items: [{ name: 'Miete', amount: 900, interval: 'monthly', dueDay: 1 }], budget: { monthlyIncome: 0 } }),
    );
    render(<App />);
    expect(screen.getByText('Ihre laufenden Kosten')).toBeTruthy();
    expect(screen.getByText(/1 Posten erfasst/)).toBeTruthy();
    expect(localStorage.getItem('abastry:v1')).toContain('Miete');
    expect(localStorage.getItem('fixkosten-haushalt:v1')).toBeNull();
  });

  it('importiert eine JSON-Sicherung und verwirft kaputte Dateien', async () => {
    Object.defineProperty(URL, 'createObjectURL', { value: vi.fn(() => 'blob:test'), configurable: true });
    Object.defineProperty(URL, 'revokeObjectURL', { value: vi.fn(), configurable: true });
    render(<App />);
    click(button(/^Einstellungen$/));
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;

    const backup = {
      version: 1,
      items: [
        { name: 'Miete', amount: 900, interval: 'monthly', dueDay: 1, category: 'wohnen' },
        { name: 'Versicherung', amount: 120, interval: 'yearly', dueDay: 5, dueMonth: 4, category: 'versicherungen' },
      ],
      budget: { monthlyIncome: 3000 },
    };
    const file = new File([JSON.stringify(backup)], 'backup.json', { type: 'application/json' });
    fireEvent.change(input, { target: { files: [file] } });
    const dialog = await screen.findByRole('dialog');
    expect(dialog.textContent).toMatch(/Die Datei enthält 2 Kostenposten/);
    expect(within(dialog).getByText(/3\.000,00 €/)).toBeTruthy();
    click(within(dialog).getByRole('button', { name: /Daten übernehmen/ }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByText(/2 Posten aktuell gespeichert/)).toBeTruthy();

    const broken = new File(['{ kaputt'], 'broken.json', { type: 'application/json' });
    fireEvent.change(input, { target: { files: [broken] } });
    const error = await screen.findByRole('alert');
    expect(error.textContent).toMatch(/konnte nicht gelesen werden/);

    const empty = new File([JSON.stringify({ version: 1, items: [], budget: { monthlyIncome: 0 } })], 'leer.json');
    fireEvent.change(input, { target: { files: [empty] } });
    expect(await screen.findByText(/keine verwertbaren Kostenposten/)).toBeTruthy();
  });
});
