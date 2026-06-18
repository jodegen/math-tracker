import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { allSkills } from "../lib/generators";
import { getAllProgress } from "../lib/db";
import { isDue } from "../lib/srs";
import { TOPIC_LABELS, type SkillProgress, type Topic } from "../lib/types";

const TOPICS: Topic[] = ["algebra", "analysis", "linalg"];

// Fälligkeit als kurzer, lesbarer Text.
function dueLabel(
  p: SkillProgress | undefined,
  due: boolean,
  isNew: boolean
): string {
  if (isNew) return "neu";
  if (due) return "jetzt fällig";
  return new Date(p!.dueDate).toLocaleString("de-DE", {
    dateStyle: "short",
    timeStyle: "short",
  });
}

export function TopicsPage() {
  const [progress, setProgress] = useState<Record<string, SkillProgress> | null>(
    null
  );
  const [now, setNow] = useState(0);

  useEffect(() => {
    const t = Date.now();
    getAllProgress().then((map) => {
      setProgress(map);
      setNow(t);
    });
  }, []);

  if (!progress) {
    return (
      <div className="topics-page">
        <h2 className="page__title">Themen</h2>
        <div className="placeholder">Lade Fortschritt…</div>
      </div>
    );
  }

  const skills = allSkills();

  return (
    <div className="topics-page">
      <h2 className="page__title">Themen</h2>

      {TOPICS.map((topic) => {
        const group = skills.filter((s) => s.topic === topic);
        if (group.length === 0) return null;

        return (
          <section className="topic-group" key={topic}>
            <h3 className="topic-group__title">{TOPIC_LABELS[topic]}</h3>
            <ul className="skill-list">
              {group.map((s) => {
                const p = progress[s.id];
                const isNew = !p || p.lastReviewed === null;
                const due = p ? isDue(p, now) : true;
                const ease = p?.easeFactor ?? 2.5;
                const reps = p?.repetitions ?? 0;

                return (
                  <li key={s.id}>
                    <Link to={`/?skill=${s.id}`} className="skill-row">
                      <div className="skill-row__main">
                        <span className="skill-row__label">{s.label}</span>
                        <span
                          className={`skill-row__due ${
                            isNew
                              ? "skill-row__due--new"
                              : due
                              ? "skill-row__due--now"
                              : ""
                          }`}
                        >
                          {dueLabel(p, due, isNew)}
                        </span>
                      </div>
                      <div className="skill-row__meta">
                        <span className="skill-row__progress" title="Ease-Faktor · Wiederholungen">
                          EF {ease.toFixed(2)} · {reps}×
                        </span>
                        <span className="skill-row__chevron" aria-hidden="true">
                          ›
                        </span>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
