import { useEffect, useState } from "react";
import { allSkills } from "../lib/generators";
import {
  createTest,
  deleteTest,
  getTests,
  type NewTestProblem,
} from "../lib/db";
import { TOPIC_LABELS, type TestRecord, type Topic } from "../lib/types";
import { TestRunner } from "../components/TestRunner";
import { TestResult } from "../components/TestResult";

const TOPICS: Topic[] = ["algebra", "analysis", "linalg"];

type Mode =
  | { kind: "home" }
  | { kind: "running"; testId: number }
  | { kind: "result"; testId: number };

export function TestsPage() {
  const [mode, setMode] = useState<Mode>({ kind: "home" });
  const [selected, setSelected] = useState<Topic[]>([...TOPICS]);
  const [anzahl, setAnzahl] = useState(10);
  const [tests, setTests] = useState<TestRecord[] | null>(null);

  useEffect(() => {
    if (mode.kind === "home") getTests().then(setTests);
  }, [mode]);

  const toggleTopic = (t: Topic) =>
    setSelected((prev) =>
      prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]
    );

  const start = async () => {
    const pool = allSkills().filter((s) => selected.includes(s.topic));
    if (pool.length === 0 || anzahl < 1) return;
    const problems: NewTestProblem[] = [];
    for (let i = 0; i < anzahl; i++) {
      const skill = pool[Math.floor(Math.random() * pool.length)];
      const p = skill.generate();
      problems.push({
        skillId: p.skillId,
        topic: p.topic,
        prompt: p.prompt,
        promptLatex: p.promptLatex,
        answer: p.answer,
        steps: p.steps,
      });
    }
    const id = await createTest(selected, anzahl, problems);
    setMode({ kind: "running", testId: id });
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Diesen Test löschen?")) return;
    await deleteTest(id);
    setTests(await getTests());
  };

  if (mode.kind === "running") {
    return (
      <div className="tests-page">
        <h2 className="page__title">Test läuft</h2>
        <TestRunner
          testId={mode.testId}
          onComplete={() => setMode({ kind: "result", testId: mode.testId })}
        />
      </div>
    );
  }

  if (mode.kind === "result") {
    return (
      <div className="tests-page">
        <div className="tests-head">
          <h2 className="page__title">Auswertung</h2>
          <button
            className="btn btn--ghost"
            onClick={() => setMode({ kind: "home" })}
          >
            Fertig
          </button>
        </div>
        <TestResult testId={mode.testId} />
      </div>
    );
  }

  return (
    <div className="tests-page">
      <h2 className="page__title">Übungstests</h2>

      <section className="settings__section">
        <h3 className="settings__heading">Neuen Test erstellen</h3>
        <div className="test-gen__topics">
          {TOPICS.map((t) => (
            <label key={t} className="check">
              <input
                type="checkbox"
                checked={selected.includes(t)}
                onChange={() => toggleTopic(t)}
              />
              {TOPIC_LABELS[t]}
            </label>
          ))}
        </div>
        <label className="test-gen__count">
          Aufgaben:
          <input
            type="number"
            min={1}
            max={50}
            value={anzahl}
            onChange={(e) =>
              setAnzahl(Math.max(1, Math.min(50, Number(e.target.value) || 1)))
            }
          />
        </label>
        <button
          className="btn btn--primary"
          onClick={start}
          disabled={selected.length === 0}
        >
          Test starten
        </button>
      </section>

      <section className="settings__section">
        <h3 className="settings__heading">Frühere Tests</h3>
        {tests === null ? (
          <p className="settings__desc">Lade…</p>
        ) : tests.length === 0 ? (
          <p className="settings__desc">Noch keine Tests durchgeführt.</p>
        ) : (
          <ul className="test-list">
            {tests.map((t) => (
              <li key={t.id} className="test-list__item">
                <button
                  className="test-list__main"
                  onClick={() =>
                    setMode(
                      t.status === "abgeschlossen"
                        ? { kind: "result", testId: t.id as number }
                        : { kind: "running", testId: t.id as number }
                    )
                  }
                >
                  <span className="test-list__date">
                    {new Date(t.erstelltAm).toLocaleString("de-DE", {
                      dateStyle: "short",
                      timeStyle: "short",
                    })}
                  </span>
                  <span className="test-list__meta">
                    {t.anzahlAufgaben} Aufgaben ·{" "}
                    {t.themen.map((x) => TOPIC_LABELS[x]).join(", ")}
                  </span>
                </button>
                <span className="test-list__score">
                  {t.status === "abgeschlossen"
                    ? `${t.scoreCorrect}/${t.scoreTotal}`
                    : "offen"}
                </span>
                <button
                  className="test-list__del"
                  title="Test löschen"
                  onClick={() => handleDelete(t.id as number)}
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
