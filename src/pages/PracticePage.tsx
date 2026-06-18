import { useState } from "react";
import { Link, useOutletContext, useSearchParams } from "react-router-dom";
import {
  TOPIC_LABELS,
  type SettingsContextValue,
  type Topic,
} from "../lib/types";
import { usePractice } from "../hooks/usePractice";
import { getSkill } from "../lib/generators";
import { PracticeCard } from "../components/PracticeCard";

type Filter = Topic | "all";

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "Alles" },
  { id: "algebra", label: TOPIC_LABELS.algebra },
  { id: "analysis", label: TOPIC_LABELS.analysis },
  { id: "linalg", label: TOPIC_LABELS.linalg },
];

export function PracticePage() {
  const [filter, setFilter] = useState<Filter>("all");
  const [searchParams] = useSearchParams();
  const { answerMethod } = useOutletContext<SettingsContextValue>();

  // ?skill=<id> pinnt gezielt einen Skill (von der Themen-Seite verlinkt).
  // Nur gültige IDs pinnen, sonst normales Üben nach Thema.
  const pinnedSkill = getSkill(searchParams.get("skill") ?? "");
  const { problem, loading, nextProblem, submit } = usePractice(
    filter,
    pinnedSkill?.id ?? null
  );

  return (
    <>
      {pinnedSkill ? (
        <div className="pinned">
          <span>
            Gezieltes Üben: <strong>{pinnedSkill.label}</strong>
          </span>
          <Link to="/" className="pinned__clear">
            Alle Themen
          </Link>
        </div>
      ) : (
        <nav className="filters">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              className={`filter ${filter === f.id ? "filter--active" : ""}`}
              onClick={() => setFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
        </nav>
      )}

      <div className="app__main">
        {loading && <div className="placeholder">Lade Aufgabe…</div>}
        {!loading && !problem && (
          <div className="placeholder">Keine Aufgaben für diesen Filter.</div>
        )}
        {!loading && problem && (
          <PracticeCard
            problem={problem}
            answerMethod={answerMethod}
            onGraded={submit}
            onNext={nextProblem}
          />
        )}
      </div>
    </>
  );
}
