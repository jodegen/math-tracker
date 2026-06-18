import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { useOutletContext } from "react-router-dom";
import {
  clearAllData,
  exportData,
  getReviewCount,
  getTestAffectsSrs,
  importData,
  setTestAffectsSrs,
  type ExportBundle,
} from "../lib/db";
import type { SettingsContextValue } from "../lib/types";

export function SettingsPage() {
  const [count, setCount] = useState<number | null>(null);
  const [confirming, setConfirming] = useState(false); // zweite Stufe der Lösch-Abfrage
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [testSrs, setTestSrs] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const { answerMethod, setAnswerMethod } =
    useOutletContext<SettingsContextValue>();

  useEffect(() => {
    getReviewCount().then(setCount);
    getTestAffectsSrs().then(setTestSrs);
  }, []);

  const toggleTestSrs = async () => {
    const v = !testSrs;
    setTestSrs(v);
    await setTestAffectsSrs(v);
  };

  const reset = (msg: string | null) => {
    setStatus(msg);
    setError(null);
  };

  const handleReset = async () => {
    await clearAllData();
    setConfirming(false);
    setCount(0);
    reset("Alle Lerndaten wurden gelöscht.");
  };

  const handleExport = async () => {
    const bundle = await exportData();
    const blob = new Blob([JSON.stringify(bundle, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mathe-trainer-backup-${new Date(bundle.exportedAt)
      .toISOString()
      .slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    reset(
      `Export erstellt: ${bundle.reviews.length} Reviews, ${bundle.progress.length} Fortschritte.`
    );
  };

  const handleImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // erlaubt erneuten Import derselben Datei
    if (!file) return;
    try {
      const bundle = JSON.parse(await file.text()) as ExportBundle;
      if (!Array.isArray(bundle?.progress) || !Array.isArray(bundle?.reviews)) {
        throw new Error("unerwartetes Dateiformat");
      }
      if (
        !window.confirm(
          "Der Import ersetzt alle aktuellen Lerndaten. Fortfahren?"
        )
      ) {
        return;
      }
      await importData(bundle);
      setCount(await getReviewCount());
      reset(
        `Import erfolgreich: ${bundle.reviews.length} Reviews, ${bundle.progress.length} Fortschritte.`
      );
    } catch (err) {
      setError(
        `Import fehlgeschlagen: ${
          err instanceof Error ? err.message : "unbekannter Fehler"
        }`
      );
      setStatus(null);
    }
  };

  return (
    <div className="settings">
      <h2 className="page__title">Einstellungen</h2>

      <section className="settings__section">
        <div className="settings__count-label">Gespeicherte Reviews</div>
        <div className="settings__count">{count ?? "…"}</div>
      </section>

      <section className="settings__section">
        <h3 className="settings__heading">Antwortmethode</h3>
        <p className="settings__desc">
          „Aufdecken" zeigt Lösung und Erklärung, du bewertest dich selbst
          (Anki-Stil). „Auswahl" bietet die richtige Antwort plus plausible
          Alternativen zum Anklicken. „Eingabe" prüft deine getippte Antwort
          automatisch.
        </p>
        <div className="seg" role="group" aria-label="Antwortmethode">
          <button
            className={`seg__opt ${
              answerMethod === "reveal" ? "seg__opt--active" : ""
            }`}
            aria-pressed={answerMethod === "reveal"}
            onClick={() => setAnswerMethod("reveal")}
          >
            Aufdecken
          </button>
          <button
            className={`seg__opt ${
              answerMethod === "choice" ? "seg__opt--active" : ""
            }`}
            aria-pressed={answerMethod === "choice"}
            onClick={() => setAnswerMethod("choice")}
          >
            Auswahl
          </button>
          <button
            className={`seg__opt ${
              answerMethod === "input" ? "seg__opt--active" : ""
            }`}
            aria-pressed={answerMethod === "input"}
            onClick={() => setAnswerMethod("input")}
          >
            Eingabe
          </button>
        </div>
      </section>

      <section className="settings__section">
        <h3 className="settings__heading">Tests &amp; Spaced Repetition</h3>
        <p className="settings__desc">
          Übungstests sind standardmäßig vom normalen Lernplan getrennt.
          Aktiviere dies, damit Test-Ergebnisse den SM-2-Lernstand beeinflussen
          (richtig = „Gut", falsch = „Nochmal").
        </p>
        <label className="check">
          <input
            type="checkbox"
            checked={testSrs}
            onChange={toggleTestSrs}
          />
          Test-Ergebnisse ins Spaced-Repetition einfließen lassen
        </label>
      </section>

      <section className="settings__section">
        <h3 className="settings__heading">Daten sichern</h3>
        <p className="settings__desc">
          Exportiere deine Lerndaten als JSON-Datei oder spiele ein früheres
          Backup wieder ein. Der Import überschreibt die aktuellen Daten.
        </p>
        <div className="settings__actions">
          <button className="btn btn--ghost" onClick={handleExport}>
            Als JSON exportieren
          </button>
          <button
            className="btn btn--ghost"
            onClick={() => fileRef.current?.click()}
          >
            Aus Datei importieren
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImport}
            style={{ display: "none" }}
          />
        </div>
      </section>

      <section className="settings__section">
        <h3 className="settings__heading">Zurücksetzen</h3>
        <p className="settings__desc">
          Löscht endgültig alle Fortschritte und den gesamten Verlauf. Diese
          Aktion kann nicht rückgängig gemacht werden.
        </p>
        {!confirming ? (
          <button
            className="btn btn--danger"
            onClick={() => {
              reset(null);
              setConfirming(true);
            }}
          >
            Alle Lerndaten zurücksetzen
          </button>
        ) : (
          <div className="confirm">
            <p>Wirklich alle Lerndaten unwiderruflich löschen?</p>
            <div className="confirm__actions">
              <button className="btn btn--danger" onClick={handleReset}>
                Ja, alles löschen
              </button>
              <button
                className="btn btn--ghost"
                onClick={() => setConfirming(false)}
              >
                Abbrechen
              </button>
            </div>
          </div>
        )}
      </section>

      {status && <p className="settings__status">{status}</p>}
      {error && <p className="settings__error">{error}</p>}
    </div>
  );
}
