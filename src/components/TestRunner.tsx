import { useEffect, useState } from "react";
import { Math as Formula } from "./Math";
import { completeTest, getTestProblems } from "../lib/db";
import { matchesAnswer } from "../lib/generators";
import type { TestProblem } from "../lib/types";

export function TestRunner({
  testId,
  onComplete,
}: {
  testId: number;
  onComplete: () => void;
}) {
  const [problems, setProblems] = useState<TestProblem[] | null>(null);
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<string[]>([]);
  const [flagged, setFlagged] = useState<boolean[]>([]);
  const [confirming, setConfirming] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    getTestProblems(testId).then((ps) => {
      setProblems(ps);
      setAnswers(new Array(ps.length).fill(""));
      setFlagged(new Array(ps.length).fill(false));
    });
  }, [testId]);

  if (!problems) return <div className="placeholder">Lade Test…</div>;
  if (problems.length === 0)
    return <div className="placeholder">Dieser Test hat keine Aufgaben.</div>;

  const current = problems[idx];
  const unanswered = answers.filter((a) => !a.trim()).length;
  const go = (i: number) => {
    setConfirming(false);
    setIdx(Math.max(0, Math.min(problems.length - 1, i)));
  };
  const setAnswer = (v: string) =>
    setAnswers((prev) => {
      const n = [...prev];
      n[idx] = v;
      return n;
    });
  const toggleFlag = () =>
    setFlagged((prev) => {
      const n = [...prev];
      n[idx] = !n[idx];
      return n;
    });

  const submit = async () => {
    if (submitting) return;
    setSubmitting(true);
    const results = problems.map((p, i) => ({
      id: p.id as number,
      userAnswer: answers[i] ?? "",
      correct: matchesAnswer(answers[i] ?? "", p.answer),
    }));
    await completeTest(testId, results);
    onComplete();
  };

  const handleSubmitClick = () => {
    if (unanswered > 0) setConfirming(true);
    else submit();
  };

  return (
    <div className="test-runner">
      <div className="test-main">
        <div className="card">
          <div className="test-card-head">
            <span className="card__topic">
              Aufgabe {idx + 1} / {problems.length}
            </span>
            <button
              className={`flag-btn ${flagged[idx] ? "flag-btn--on" : ""}`}
              onClick={toggleFlag}
            >
              {flagged[idx] ? "⚑ Markiert" : "⚐ Markieren"}
            </button>
          </div>

          <div className="card__prompt">
            <p className="card__instruction">{current.prompt}</p>
            <Formula math={current.promptLatex} block />
          </div>

          <div className="answer-row">
            <input
              className="answer-input"
              value={answers[idx] ?? ""}
              autoFocus
              onChange={(e) => setAnswer(e.target.value)}
              onKeyDown={(e) =>
                e.key === "Enter" && idx < problems.length - 1 && go(idx + 1)
              }
              placeholder="Deine Antwort…"
              autoComplete="off"
              spellCheck={false}
            />
          </div>

          <div className="test-nav">
            {idx > 0 && (
              <button className="btn btn--ghost" onClick={() => go(idx - 1)}>
                Zurück
              </button>
            )}
            {idx < problems.length - 1 && (
              <button className="btn btn--ghost" onClick={() => go(idx + 1)}>
                Weiter
              </button>
            )}
            <button
              className="btn btn--primary"
              onClick={handleSubmitClick}
              disabled={submitting}
            >
              Test abgeben
            </button>
          </div>
        </div>

        {confirming && (
          <div className="confirm">
            <p>
              {unanswered} von {problems.length} Aufgaben sind noch nicht
              beantwortet. Trotzdem abgeben?
            </p>
            <div className="confirm__actions">
              <button
                className="btn btn--danger"
                onClick={submit}
                disabled={submitting}
              >
                Trotzdem abgeben
              </button>
              <button
                className="btn btn--ghost"
                onClick={() => setConfirming(false)}
              >
                Weiter bearbeiten
              </button>
            </div>
          </div>
        )}
      </div>

      <aside className="test-overview">
        <div className="test-overview__title">Übersicht</div>
        <div className="test-overview__grid">
          {problems.map((_, i) => {
            const cls = [
              "qbtn",
              answers[i]?.trim() ? "is-answered" : "",
              flagged[i] ? "is-flagged" : "",
              i === idx ? "is-current" : "",
            ]
              .filter(Boolean)
              .join(" ");
            return (
              <button key={i} className={cls} onClick={() => go(i)}>
                {i + 1}
                {flagged[i] && <span className="qbtn__flag">⚑</span>}
              </button>
            );
          })}
        </div>
        <div className="test-overview__legend">
          <span>
            <i className="dot dot--answered" /> beantwortet
          </span>
          <span>
            <i className="dot dot--flagged" /> markiert
          </span>
        </div>
      </aside>
    </div>
  );
}
