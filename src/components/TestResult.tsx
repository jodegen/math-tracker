import { useEffect, useState } from "react";
import { Math as Formula } from "./Math";
import { getTest, getTestProblems } from "../lib/db";
import {
  TOPIC_LABELS,
  type TestProblem,
  type TestRecord,
  type Topic,
} from "../lib/types";

const TOPIC_ORDER: Topic[] = ["algebra", "analysis", "linalg"];

export function TestResult({ testId }: { testId: number }) {
  const [test, setTest] = useState<TestRecord | null>(null);
  const [problems, setProblems] = useState<TestProblem[] | null>(null);
  const [open, setOpen] = useState<Record<string, boolean>>({});

  useEffect(() => {
    getTest(testId).then((t) => setTest(t ?? null));
    getTestProblems(testId).then(setProblems);
  }, [testId]);

  if (!test || !problems)
    return <div className="placeholder">Lade Auswertung…</div>;

  const pct = test.scoreTotal
    ? Math.round((test.scoreCorrect / test.scoreTotal) * 100)
    : 0;

  // Nach Thema gruppieren (feste Reihenfolge, nur vorhandene Themen).
  const groups = TOPIC_ORDER.map((topic) => ({
    topic,
    items: problems.filter((p) => p.topic === topic),
  })).filter((g) => g.items.length > 0);

  const toggle = (t: string) => setOpen((o) => ({ ...o, [t]: !o[t] }));

  return (
    <div className="test-result">
      <div className="test-result__score">
        <span className="test-result__score-big">
          {test.scoreCorrect} / {test.scoreTotal}
        </span>
        <span className="test-result__score-pct">{pct}% richtig</span>
      </div>

      <div className="topic-results">
        {groups.map((g) => {
          const correct = g.items.filter((p) => p.correct).length;
          const gpct = Math.round((correct / g.items.length) * 100);
          const isOpen = !!open[g.topic];
          return (
            <section className="topic-result" key={g.topic}>
              <button
                className="topic-result__head"
                onClick={() => toggle(g.topic)}
                aria-expanded={isOpen}
              >
                <span className="topic-result__chevron">
                  {isOpen ? "▾" : "▸"}
                </span>
                <span className="topic-result__name">
                  {TOPIC_LABELS[g.topic]}
                </span>
                <span className="topic-result__bar">
                  <span
                    className="topic-result__fill"
                    style={{ width: `${gpct}%` }}
                  />
                </span>
                <span className="topic-result__score">
                  {correct}/{g.items.length}
                </span>
              </button>

              {isOpen && (
                <ol className="test-result__list">
                  {g.items.map((p) => (
                    <li
                      key={p.id}
                      className={`test-item ${
                        p.correct ? "test-item--ok" : "test-item--no"
                      }`}
                    >
                      <div className="test-item__head">
                        <span className="test-item__mark">
                          {p.correct ? "✓" : "✗"}
                        </span>
                        <Formula math={p.promptLatex} />
                      </div>

                      <div className="test-item__answers">
                        <span>
                          Deine Antwort:{" "}
                          <strong>{p.userAnswer.trim() || "—"}</strong>
                        </span>
                        {!p.correct && (
                          <span>
                            Lösung: <strong>{p.answer}</strong>
                          </span>
                        )}
                      </div>

                      <ol className="steps">
                        {p.steps.map((s, i) => (
                          <li key={i} className="step">
                            <div className="step__math">
                              <Formula math={s.latex} block />
                            </div>
                            <div className="step__text">{s.explanation}</div>
                          </li>
                        ))}
                      </ol>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
