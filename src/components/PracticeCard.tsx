import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Math } from "./Math";
import type { Problem, Grade, AnswerMethod } from "../lib/types";
import { getSkill } from "../lib/generators";

type Phase = "answering" | "revealed";

interface Props {
  problem: Problem;
  answerMethod: AnswerMethod;
  onGraded: (grade: Grade, correct: boolean, userAnswer: string) => void;
  onNext: () => void;
}

// Bewertungs-Buttons in fester Reihenfolge + zugehörige Zifferntaste.
const GRADES: { grade: Grade; label: string; key: string; className: string }[] = [
  { grade: "again", label: "Nochmal", key: "1", className: "grade--again" },
  { grade: "hard", label: "Schwer", key: "2", className: "grade--hard" },
  { grade: "good", label: "Gut", key: "3", className: "grade--good" },
  { grade: "easy", label: "Einfach", key: "4", className: "grade--easy" },
];

// Deterministisches Mischen anhand eines Seeds (problem.id) – stabil über
// Re-Renders und ohne Math.random im Render.
function shuffleSeeded<T>(arr: T[], seedStr: string): T[] {
  let seed = 0;
  for (let i = 0; i < seedStr.length; i++) {
    seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function PracticeCard({ problem, answerMethod, onGraded, onNext }: Props) {
  const [input, setInput] = useState("");
  const [phase, setPhase] = useState<Phase>("answering");
  const [correct, setCorrect] = useState(false);
  const [showSteps, setShowSteps] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Fallback: "choice" ohne Distraktoren -> "reveal", damit nichts kaputtgeht.
  const hasChoices = (problem.distractors?.length ?? 0) > 0;
  const method: AnswerMethod =
    answerMethod === "choice" && !hasChoices ? "reveal" : answerMethod;

  // Antwortoptionen (richtige + Distraktoren) stabil gemischt pro Aufgabe.
  const options = useMemo(
    () => shuffleSeeded([problem.answer, ...(problem.distractors ?? [])], problem.id),
    [problem.id, problem.answer, problem.distractors]
  );

  // Reset bei neuer Aufgabe – setzt auch Aufdeck-/Auswahl-State zurück.
  useEffect(() => {
    setInput("");
    setPhase("answering");
    setCorrect(false);
    setShowSteps(false);
    setSelected(null);
    inputRef.current?.focus();
  }, [problem.id]);

  // input-Modus: getippte Antwort prüfen.
  const check = () => {
    if (input.trim() === "") return;
    setCorrect(problem.checkAnswer(input));
    setPhase("revealed");
    setShowSteps(true);
  };

  // reveal-Modus: Lösung aufdecken (ohne Prüfung).
  const reveal = useCallback(() => {
    setPhase("revealed");
    setShowSteps(true);
  }, []);

  // choice-Modus: Option wählen -> sofort prüfen.
  const pick = (opt: string) => {
    if (phase === "revealed") return;
    setSelected(opt);
    setCorrect(opt === problem.answer);
    setPhase("revealed");
    setShowSteps(true);
  };

  const grade = useCallback(
    (g: Grade) => {
      // reveal: kein correct-Flag -> aus Bewertung ableiten. Sonst echtes Ergebnis.
      const isCorrect =
        method === "reveal" ? g === "good" || g === "easy" : correct;
      onGraded(g, isCorrect, method === "input" ? input : selected ?? "");
      onNext();
    },
    [method, correct, input, selected, onGraded, onNext]
  );

  // Tastatursteuerung:
  //   answering + reveal: Enter/Leertaste deckt auf.
  //   revealed: 1/2/3/4 bewerten; bei input/choice zusätzlich Enter/Leertaste = "Gut".
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (phase === "answering") {
        if (method === "reveal" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          reveal();
        }
        return; // input/choice: Eingabefeld bzw. Buttons behandeln das selbst
      }
      const hit = GRADES.find((g) => g.key === e.key);
      if (hit) {
        e.preventDefault();
        grade(hit.grade);
      } else if (method !== "reveal" && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        grade("good");
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [phase, method, grade, reveal]);

  return (
    <div className="card">
      <div className="card__topic">
        {getSkill(problem.skillId)?.label ?? problem.skillId}
      </div>

      <div className="card__prompt">
        <p className="card__instruction">{problem.prompt}</p>
        <Math math={problem.promptLatex} block />
      </div>

      {/* Multiple-Choice: in beiden Phasen sichtbar, nach Wahl hervorgehoben. */}
      {method === "choice" && (
        <div className="choices">
          {options.map((opt) => {
            const revealed = phase === "revealed";
            const isAnswer = opt === problem.answer;
            const cls = !revealed
              ? "choice"
              : isAnswer
              ? "choice choice--correct"
              : opt === selected
              ? "choice choice--wrong"
              : "choice choice--muted";
            return (
              <button
                key={opt}
                className={cls}
                disabled={revealed}
                onClick={() => pick(opt)}
              >
                <Math math={opt} />
              </button>
            );
          })}
        </div>
      )}

      {phase === "answering" && method === "input" && (
        <div className="answer-row">
          <input
            ref={inputRef}
            className="answer-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && check()}
            placeholder="Deine Antwort…"
            autoComplete="off"
            spellCheck={false}
          />
          <button className="btn btn--primary" onClick={check}>
            <span className="grade__key grade__key--on-accent">↵</span>
            Prüfen
          </button>
        </div>
      )}

      {phase === "answering" && method === "reveal" && (
        <button className="btn btn--primary btn--reveal" onClick={reveal}>
          <span className="grade__key grade__key--on-accent">↵</span>
          Aufdecken
        </button>
      )}

      {phase === "revealed" && (
        <>
          {method === "input" && (
            <div className={`verdict ${correct ? "verdict--ok" : "verdict--no"}`}>
              <span className="verdict__mark">{correct ? "✓" : "✗"}</span>
              <span>
                {correct ? "Richtig!" : "Nicht ganz."} Lösung:{" "}
                <strong>{problem.answer}</strong>
              </span>
            </div>
          )}

          {method === "reveal" && (
            <div className="solution">
              <span className="solution__label">Lösung</span>
              <strong className="solution__value">{problem.answer}</strong>
            </div>
          )}

          {showSteps && (
            <ol className="steps">
              {problem.steps.map((s, i) => (
                <li key={i} className="step">
                  <div className="step__math">
                    <Math math={s.latex} block />
                  </div>
                  <div className="step__text">{s.explanation}</div>
                </li>
              ))}
            </ol>
          )}

          <div className="grade-bar">
            <span className="grade-bar__label">
              {method === "reveal" ? "Wie gut wusstest du es?" : "Wie lief's?"}{" "}
              <span className="grade-bar__hint">
                {method === "reveal"
                  ? "1–4 zum Bewerten"
                  : "1–4 zum Bewerten · Enter/Leertaste = Gut & weiter"}
              </span>
            </span>
            <div className="grade-buttons">
              {GRADES.map((g) => (
                <button
                  key={g.grade}
                  className={`grade ${g.className}`}
                  onClick={() => grade(g.grade)}
                >
                  <span className="grade__key">{g.key}</span>
                  {g.label}
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
