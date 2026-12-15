import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { monthlyAverage } from '../calc';
import {
  CheckIcon,
  DatabaseIcon,
  DownloadIcon,
  InfoIcon,
  RefreshIcon,
  ShieldIcon,
  SparklesIcon,
  UploadIcon,
  WalletIcon,
} from '../components/Icons';
import { Modal } from '../components/ui';
import { downloadFile, fileStamp, parseAmountInput } from '../download';
import { formatEUR, formatPercent } from '../format';
import type { AppState, CostItem } from '../types';
import { itemsToCsv, parseStateFile, serializeState } from '../storage';

interface Props {
  items: CostItem[];
  monthlyIncome: number;
  summaryMonthly: number;
  onSetIncome: (value: number) => void;
  onLoadDemo: () => void;
  onReplaceState: (state: AppState) => void;
  onReset: () => void;
  onExportState: () => AppState;
}

export function Settings({
  items,
  monthlyIncome,
  summaryMonthly,
  onSetIncome,
  onLoadDemo,
  onReplaceState,
  onReset,
  onExportState,
}: Props) {
  const [incomeText, setIncomeText] = useState(monthlyIncome > 0 ? String(monthlyIncome).replace('.', ',') : '');
  const [savedFlash, setSavedFlash] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [importPreview, setImportPreview] = useState<AppState | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmDemo, setConfirmDemo] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  function saveIncome(e: FormEvent) {
    e.preventDefault();
    const value = parseAmountInput(incomeText);
    onSetIncome(Number.isFinite(value) ? value : 0);
    setSavedFlash(true);
    window.setTimeout(() => setSavedFlash(false), 1800);
  }

  function exportJson() {
    downloadFile(
      `abastry-backup-${fileStamp(new Date())}.json`,
      serializeState(onExportState()),
      'application/json;charset=utf-8',
    );
  }

  function exportCsv() {
    const csv = itemsToCsv(items, (n) => n.toFixed(2).replace('.', ','));
    downloadFile(`abastry-kosten-${fileStamp(new Date())}.csv`, '\uFEFF' + csv, 'text/csv;charset=utf-8');
  }

  async function handleFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    try {
      const text = await file.text();
      const parsed = parseStateFile(text);
      if (parsed.items.length === 0 && parsed.budget.monthlyIncome === 0) {
        setImportError('Die Datei enthält keine verwertbaren Kostenposten.');
        return;
      }
      setImportPreview(parsed);
    } catch {
      setImportError('Die Datei konnte nicht gelesen werden. Bitte eine gültige JSON-Sicherung wählen.');
    } finally {
      e.target.value = '';
    }
  }

  const quote = monthlyIncome > 0 ? summaryMonthly / monthlyIncome : 0;

  return (
    <div className="settings-view">
      <header className="page-head">
        <div>
          <span className="eyebrow">Einstellungen</span>
          <h1>Haushalt & Daten</h1>
          <p className="page-sub">
            Einkommen für die Fixkostenquote hinterlegen und Ihre Daten sichern oder übertragen.
          </p>
        </div>
      </header>

      <div className="settings-grid">
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Monatliches Nettoeinkommen</h2>
              <p className="panel-sub">Optional – daraus berechnen wir Ihre Fixkostenquote.</p>
            </div>
            <span className="kpi-icon kpi-icon--green">
              <WalletIcon size={18} />
            </span>
          </div>
          <form className="income-form" onSubmit={saveIncome}>
            <div className="input-suffix input-suffix--lg">
              <input
                type="text"
                inputMode="decimal"
                aria-label="Monatliches Nettoeinkommen in Euro"
                placeholder="z. B. 3.200"
                value={incomeText}
                onChange={(e) => setIncomeText(e.target.value)}
              />
              <span aria-hidden="true">€ / Monat</span>
            </div>
            <button type="submit" className="btn btn-primary">
              {savedFlash ? (
                <>
                  <CheckIcon size={17} /> Gespeichert
                </>
              ) : (
                'Speichern'
              )}
            </button>
          </form>
          {monthlyIncome > 0 && (
            <div className="income-summary">
              <div>
                <span>Fixkosten im Monat</span>
                <strong>{formatEUR(summaryMonthly)}</strong>
              </div>
              <div>
                <span>Fixkostenquote</span>
                <strong>{formatPercent(quote * 100)}</strong>
              </div>
              <div>
                <span>Verbleibt monatlich</span>
                <strong className={monthlyIncome - summaryMonthly < 0 ? 'neg' : ''}>
                  {formatEUR(monthlyIncome - summaryMonthly)}
                </strong>
              </div>
            </div>
          )}
          <p className="panel-note">
            <InfoIcon size={14} /> Das Einkommen wird nur lokal in Ihrem Browser gespeichert und niemals
            übertragen. Als Orientierung gilt: Fixkosten unter 40–50 % des Nettoeinkommens gelten als solide.
          </p>
        </section>

        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Datenschutz auf einen Blick</h2>
              <p className="panel-sub">Ihre Finanzdaten bleiben bei Ihnen.</p>
            </div>
            <span className="kpi-icon kpi-icon--blue">
              <ShieldIcon size={18} />
            </span>
          </div>
          <ul className="check-list">
            <li>
              <CheckIcon size={16} /> Alle Eingaben werden ausschließlich lokal in diesem Browser gespeichert
              (localStorage).
            </li>
            <li>
              <CheckIcon size={16} /> Kein Konto, kein Server, keine Übertragung an Dritte.
            </li>
            <li>
              <CheckIcon size={16} /> Sicherung und Umzug auf ein anderes Gerät über JSON-Export/Import.
            </li>
            <li>
              <CheckIcon size={16} /> Löschen Sie den Browser-Speicher, sind auch die Daten entfernt – bewahren
              Sie daher regelmäßig eine Sicherung auf.
            </li>
          </ul>
        </section>

        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Daten sichern & exportieren</h2>
              <p className="panel-sub">{items.length} Posten aktuell gespeichert</p>
            </div>
            <span className="kpi-icon kpi-icon--gold">
              <DatabaseIcon size={18} />
            </span>
          </div>
          <div className="settings-actions">
            <button type="button" className="btn btn-outline" onClick={exportJson}>
              <DownloadIcon size={17} /> JSON-Sicherung herunterladen
            </button>
            <button type="button" className="btn btn-outline" onClick={exportCsv} disabled={items.length === 0}>
              <DownloadIcon size={17} /> Kostenliste als CSV (Excel)
            </button>
          </div>
          <div className="import-box">
            <h3>Sicherung wiederherstellen</h3>
            <p className="panel-note">
              Wählen Sie eine zuvor exportierte JSON-Datei. Die aktuellen Daten werden dabei ersetzt.
            </p>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="visually-hidden"
              onChange={handleFile}
            />
            <button type="button" className="btn btn-outline" onClick={() => fileRef.current?.click()}>
              <UploadIcon size={17} /> JSON-Datei auswählen
            </button>
            {importError && (
              <p className="field-error" role="alert">
                {importError}
              </p>
            )}
          </div>
        </section>

        <section className="panel panel--danger">
          <div className="panel-head">
            <div>
              <h2>Beispieldaten & Zurücksetzen</h2>
              <p className="panel-sub">Zum Ausprobieren oder für einen Neustart.</p>
            </div>
            <span className="kpi-icon kpi-icon--red">
              <SparklesIcon size={18} />
            </span>
          </div>
          <div className="settings-actions">
            <button type="button" className="btn btn-outline" onClick={() => setConfirmDemo(true)}>
              <SparklesIcon size={17} /> Beispieldaten laden
            </button>
            <button type="button" className="btn btn-danger-outline" onClick={() => setConfirmReset(true)}>
              <RefreshIcon size={17} /> Alle Daten zurücksetzen
            </button>
          </div>
          <p className="panel-note">
            Beispieldaten ersetzen Ihre aktuellen Posten durch 20 typische Haushaltskosten. Ein Zurücksetzen
            entfernt alle Posten und das hinterlegte Einkommen.
          </p>
        </section>
      </div>

      {importPreview && (
        <Modal
          title="Sicherung importieren?"
          subtitle="Die aktuellen Daten werden durch den Inhalt der Datei ersetzt."
          onClose={() => setImportPreview(null)}
        >
          <p className="confirm-text">
            Die Datei enthält <strong>{importPreview.items.length}</strong>{' '}
            {importPreview.items.length === 1 ? 'Kostenposten' : 'Kostenposten'}
            {importPreview.budget.monthlyIncome > 0
              ? ` und ein hinterlegtes Einkommen von ${formatEUR(importPreview.budget.monthlyIncome)}.`
              : '.'}
            {importPreview.items.length > 0 && (
              <>
                {' '}
                Monatlich entspricht das etwa{' '}
                <strong>{formatEUR(importPreview.items.reduce((s, i) => s + monthlyAverage(i), 0))}</strong>.
              </>
            )}
          </p>
          <div className="form-actions">
            <button type="button" className="btn btn-ghost" onClick={() => setImportPreview(null)}>
              Abbrechen
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                onReplaceState(importPreview);
                setImportPreview(null);
                setIncomeText(
                  importPreview.budget.monthlyIncome > 0
                    ? String(importPreview.budget.monthlyIncome).replace('.', ',')
                    : '',
                );
              }}
            >
              <UploadIcon size={17} /> Daten übernehmen
            </button>
          </div>
        </Modal>
      )}

      {confirmDemo && (
        <Modal
          title="Beispieldaten laden?"
          subtitle="20 typische Haushaltskosten ersetzen Ihre aktuellen Posten."
          onClose={() => setConfirmDemo(false)}
        >
          <p className="confirm-text">
            Ihre derzeit {items.length} {items.length === 1 ? 'eingetragene Posten wird' : 'eingetragenen Posten werden'} dabei
            ersetzt. Möchten Sie vorher eine Sicherung erstellen?
          </p>
          <div className="form-actions">
            <button type="button" className="btn btn-ghost" onClick={() => setConfirmDemo(false)}>
              Abbrechen
            </button>
            <button type="button" className="btn btn-outline" onClick={exportJson}>
              <DownloadIcon size={17} /> Sicherung erstellen
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                onLoadDemo();
                setConfirmDemo(false);
              }}
            >
              Beispieldaten laden
            </button>
          </div>
        </Modal>
      )}

      {confirmReset && (
        <Modal
          title="Wirklich alle Daten zurücksetzen?"
          subtitle="Alle Kostenposten und das Einkommen werden gelöscht."
          onClose={() => setConfirmReset(false)}
        >
          <p className="confirm-text">
            Dieser Schritt kann nicht rückgängig gemacht werden. Erstellen Sie ggf. zuerst eine JSON-Sicherung
            Ihrer Daten.
          </p>
          <div className="form-actions">
            <button type="button" className="btn btn-ghost" onClick={() => setConfirmReset(false)}>
              Abbrechen
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => {
                onReset();
                setIncomeText('');
                setConfirmReset(false);
              }}
            >
              <RefreshIcon size={17} /> Alles zurücksetzen
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
