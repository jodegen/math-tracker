import type { Grade, SkillProgress } from "./types";

const DAY_MS = 24 * 60 * 60 * 1000;
// Lapse: "again" macht den Skill kurzfristig (10 min) wieder fällig statt erst morgen.
export const LAPSE_MS = 10 * 60 * 1000;

// Mapping Grade -> SM-2 Qualität (0..5)
const GRADE_QUALITY: Record<Grade, number> = {
  again: 1,
  hard: 3,
  good: 4,
  easy: 5,
};

export function initialProgress(
  skillId: string,
  topic: SkillProgress["topic"]
): SkillProgress {
  return {
    skillId,
    topic,
    easeFactor: 2.5,
    intervalDays: 0,
    repetitions: 0,
    dueDate: Date.now(), // sofort fällig
    lastReviewed: null,
    lapsed: false,
  };
}

/**
 * SM-2 Algorithmus (wie Anki). Berechnet den neuen Lernzustand
 * nach einer Bewertung. Reine Funktion -> leicht testbar.
 */
export function applyReview(
  progress: SkillProgress,
  grade: Grade,
  now: number = Date.now()
): SkillProgress {
  const q = GRADE_QUALITY[grade];
  const isLapse = q < 3; // "again": kurzfristig wieder fällig (Relearning)
  let { easeFactor, intervalDays, repetitions } = progress;

  if (isLapse) {
    // Falsch / "Again": zurück auf Anfang
    repetitions = 0;
    intervalDays = 0;
  } else {
    repetitions += 1;
    if (repetitions === 1) {
      intervalDays = 1;
    } else if (repetitions === 2) {
      intervalDays = 6;
    } else {
      intervalDays = Math.round(intervalDays * easeFactor);
    }
  }

  // Ease Factor anpassen (Standard-SM-2-Formel), Untergrenze 1.3
  easeFactor = Math.max(
    1.3,
    easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
  );

  // "Hard" leicht abbremsen
  if (grade === "hard") intervalDays = Math.max(1, Math.round(intervalDays * 0.8));

  return {
    ...progress,
    easeFactor,
    intervalDays,
    repetitions,
    lastReviewed: now,
    // Lapse -> in 10 min wieder fällig; sonst normales Tages-Intervall.
    dueDate: isLapse ? now + LAPSE_MS : now + intervalDays * DAY_MS,
    lapsed: isLapse,
  };
}

export function isDue(progress: SkillProgress, now: number = Date.now()): boolean {
  return progress.dueDate <= now;
}

// Skill ist im kurzfristigen Relearning (zuletzt "again" bewertet).
export function isLapsed(progress: SkillProgress): boolean {
  return progress.lapsed === true;
}
