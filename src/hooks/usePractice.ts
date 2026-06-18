import { useCallback, useEffect, useState } from "react";
import type { Problem, Topic, Grade } from "../lib/types";
import { allSkills, skillsByTopic, getSkill, type Skill } from "../lib/generators";
import { db, getOrCreateProgress, recordReview } from "../lib/db";
import { isDue, isLapsed } from "../lib/srs";

/**
 * Wählt den nächsten Skill nach Priorität:
 *   1. Lernschlange – kurzfristig wieder fällige Lapses ("again"), die heute
 *      erneut dran sind. Diese haben Vorrang vor allem anderen.
 *   2. Sonstige fällige Skills (inkl. neue/unbearbeitete).
 *   3. Fallback: der am frühesten wieder fällige Skill.
 * Innerhalb der gewählten Gruppe wird leicht randomisiert (Top 3 nach dueDate),
 * damit nicht stur immer derselbe Skill kommt.
 */
async function pickSkill(pool: Skill[]): Promise<Skill> {
  const now = Date.now();
  const withProgress = await Promise.all(
    pool.map(async (s) => ({
      skill: s,
      progress: await getOrCreateProgress(s.id, s.topic),
    }))
  );

  const due = withProgress.filter((w) => isDue(w.progress, now));
  const lapsedDue = due.filter((w) => isLapsed(w.progress));

  // Lernschlange (Lapses) zuerst, dann normale fällige, sonst alle (Fallback).
  const group =
    lapsedDue.length > 0 ? lapsedDue : due.length > 0 ? due : withProgress;

  // frühestes dueDate zuerst
  group.sort((a, b) => a.progress.dueDate - b.progress.dueDate);
  const topN = group.slice(0, Math.min(3, group.length));
  return topN[Math.floor(Math.random() * topN.length)].skill;
}

export function usePractice(topic: Topic | "all", skillId?: string | null) {
  const [problem, setProblem] = useState<Problem | null>(null);
  const [loading, setLoading] = useState(true);

  const nextProblem = useCallback(async () => {
    setLoading(true);
    // skillId pinnt gezielt auf genau einen Skill; sonst nach Thema filtern.
    let pool: Skill[];
    if (skillId) {
      const s = getSkill(skillId);
      pool = s ? [s] : [];
    } else {
      pool = topic === "all" ? allSkills() : skillsByTopic(topic);
    }
    if (pool.length === 0) {
      setProblem(null);
      setLoading(false);
      return;
    }
    const skill = await pickSkill(pool);
    setProblem(skill.generate());
    setLoading(false);
  }, [topic, skillId]);

  useEffect(() => {
    nextProblem();
  }, [nextProblem]);

  const submit = useCallback(
    async (grade: Grade, correct: boolean, userAnswer: string) => {
      if (!problem) return;
      await recordReview(problem.skillId, problem.topic, grade, correct, {
        promptLatex: problem.promptLatex,
        answer: problem.answer,
        userAnswer,
      });
    },
    [problem]
  );

  return { problem, loading, nextProblem, submit };
}

// Anzahl aktuell fälliger Skills (für Badge)
export async function countDue(): Promise<number> {
  const skills = allSkills();
  let n = 0;
  for (const s of skills) {
    const p = await getOrCreateProgress(s.id, s.topic);
    if (isDue(p)) n++;
  }
  return n;
}

export { getSkill, db };
