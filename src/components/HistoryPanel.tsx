import { useEffect, useState } from "react";
import { Math as Formula } from "./Math";
import { getRecentReviews } from "../lib/db";
import { getSkill } from "../lib/generators";
import type { Grade, ReviewLog } from "../lib/types";

// Bewertung als kurzes Label für den Verlauf.
const GRADE_LABELS: Record<Grade, string> = {
  again: "Nochmal",
  hard: "Schwer",
  good: "Gut",
  easy: "Einfach",
};

// Relativer Zeitstempel, z.B. "vor 3 Min".
function relativeTime(ts: number, now: number): string {
  const sec = Math.max(0, Math.floor((now - ts) / 1000));
  if (sec < 60) return `vor ${sec} Sek`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `vor ${min} Min`;
  const std = Math.floor(min / 60);
  if (std < 24) return `vor ${std} Std`;
  const tage = Math.floor(std / 24);
  return `vor ${tage} ${tage === 1 ? "Tag" : "Tagen"}`;
}

export function HistoryPanel({
  refreshKey,
  defaultOpen = false,
  limit = 20,
}: {
  refreshKey: number;
  defaultOpen?: boolean;
  limit?: number;
}) {
  const [reviews, setReviews] = useState<ReviewLog[] | null>(null);
  // Bezugszeit als State (nicht Date.now() im Render): wird beim Laden gesetzt
  // und per Intervall aktualisiert, damit "vor X Min" mitläuft.
  const [now, setNow] = useState(0);
  const [open, setOpen] = useState(defaultOpen);

  useEffect(() => {
    const t = Date.now();
    getRecentReviews(limit).then((rows) => {
      setReviews(rows);
      setNow(t);
    });
  }, [refreshKey, limit]);

  // Live-Tick: aktualisiert die Bezugszeit alle 30 s. setState nur im
  // (asynchronen) Intervall-Callback; Cleanup räumt das Intervall auf.
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);

  const count = reviews?.length ?? 0;

  return (
    <section className="history">
      <button
        className="history__toggle"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
      >
        <span>Verlauf{count > 0 ? ` · letzte ${count}` : ""}</span>
        <span className="history__chevron">{open ? "▾" : "▸"}</span>
      </button>

      {open && (
        <div className="history__body">
          {count === 0 ? (
            <p className="history__empty">Noch keine Aufgaben beantwortet.</p>
          ) : (
            <ul className="history__list">
              {reviews!.map((r) => (
                <li key={r.id} className="history__item">
                  <div className="history__head">
                    <span
                      className={`history__mark ${
                        r.correct ? "history__mark--ok" : "history__mark--no"
                      }`}
                    >
                      {r.correct ? "✓" : "✗"}
                    </span>
                    <span className="history__label">
                      {getSkill(r.skillId)?.label ?? r.skillId}
                    </span>
                    <span className={`history__grade history__grade--${r.grade}`}>
                      {GRADE_LABELS[r.grade]}
                    </span>
                    <span className="history__time">
                      {relativeTime(r.timestamp, now)}
                    </span>
                  </div>

                  {r.promptLatex && (
                    <div className="history__task">
                      <Formula math={r.promptLatex} />
                    </div>
                  )}

                  {(r.userAnswer !== undefined || r.answer !== undefined) && (
                    <div className="history__answers">
                      <span>
                        Deine Antwort:{" "}
                        <strong
                          className={
                            r.correct ? "history__ans--ok" : "history__ans--no"
                          }
                        >
                          {r.userAnswer?.trim() ? r.userAnswer : "—"}
                        </strong>
                      </span>
                      {!r.correct && r.answer !== undefined && (
                        <span>
                          Lösung: <strong>{r.answer}</strong>
                        </span>
                      )}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
