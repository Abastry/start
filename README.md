# Abastry – Fixkosten & Familienausgaben im Überblick

Abastry ist eine schlanke Web-App (React + TypeScript + Vite), mit der Familien und Haushalte alle laufenden Kosten
(Miete, Strom, Versicherungen, Streaming-Abos, …) an einem Ort erfassen und automatisch gebündelt als
**Monats- und Jahresausgaben** sehen.

## Funktionen

- **Kosten erfassen:** Bezeichnung, Betrag, Kategorie, Abrechnungsintervall (wöchentlich, monatlich,
  vierteljährlich, halbjährlich, jährlich), Fälligkeitstag/-monat, Notiz und Markierung als „gemeinsame
  Haushaltsausgabe“.
- **Automatische Bündelung:**
  - Durchschnitt pro Monat und Summe pro Jahr über alle Posten
  - Ausgaben nach Kategorie (Donut + Balken, mit Anteilen)
  - Monatlicher Verlauf: was in jedem Monat des Jahres tatsächlich fällig wird (inkl. einmaliger
    Jahres-/Quartalsbeträge)
  - 12-Monats-Vorschau als Diagramm mit erwarteten Zahlungen
- **Fixkostenquote:** optionales monatliches Nettoeinkommen → Anteil der Fixkosten, verbleibender Betrag
  und Warnhinweis bei über 50 %.
- **Zahlungskalender:** Monatsansicht mit allen Fälligkeiten, Tagesdetails und 12-Monats-Ausblick.
- **Kalender-Erinnerungen:** Export als `.ics`-Datei (Google/Apple/Outlook Kalender) mit Erinnerungen
  3 und 7 Tage vor jeder Zahlung.
- **Kostenliste:** Suche, Filter (Kategorie, Intervall), Sortierung, Duplizieren, Bearbeiten, Löschen und
  **CSV-Export** (Semikolon-getrennt, deutsches Zahlenformat – direkt für Excel).
- **Datenschutz:** Alle Daten werden ausschließlich lokal im Browser gespeichert (`localStorage`); kein
  Konto, kein Server, keine Übertragung. Sicherung & Umzug über **JSON-Export/-Import** in den
  Einstellungen.
- **Beispieldaten:** 20 realistische Haushaltskosten zum Ausprobieren (Übersicht → „Beispieldaten laden“).
- **Responsive:** Desktop-Sidebar, auf Smartphones Bottom-Navigation mit Schnell-Erfassungsbutton.

## Entwicklung

```bash
npm install
npm run dev        # Dev-Server auf http://localhost:5173
npm test           # Unit- und Oberflächentests (Vitest)
npm run build      # Typprüfung + Produktions-Build nach dist/
npm run preview    # Produktions-Build lokal servieren
```

## Projektstruktur

```
src/
  App.tsx               Navigation & Zustand der Ansichten
  calc.ts               Kernlogik: Monats-/Jahresberechnung, Fälligkeiten, Zusammenfassungen
  data.ts               Kategorien, Intervalle, Demo-Daten
  storage.ts            localStorage, Validierung, JSON-/CSV-Export
  reminders.ts          .ics-Kalender mit Erinnerungen (RFC 5545)
  format.ts             Deutsche Zahlen-/Währungsformatierung
  components/           Formular, Diagramme, Icons, UI-Bausteine
  views/                Übersicht, Kostenliste, Kalender, Einstellungen
  calc.test.ts          Tests der Berechnungs- und Exportlogik
  App.test.tsx          Oberflächentests zentraler Abläufe
```

## Hinweis zur Berechnung

- Wöchentliche Beträge werden als Monatsanteil geführt (Betrag × 52 ÷ 12).
- Vierteljährliche, halbjährliche und jährliche Beträge erscheinen in den Monaten, in denen sie
  tatsächlich fällig sind; der Monatsdurchschnitt verteilt sie rechnerisch auf alle 12 Monate.
- Fälligkeitstage werden auf die Monatslänge begrenzt (z. B. 31. → 28./29. Februar).
