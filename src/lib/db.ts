import Dexie, { type EntityTable } from "dexie";
import type {
  SkillProgress,
  ReviewLog,
  Grade,
  Topic,
  AnswerMethod,
  SolutionStep,
  TestRecord,
  TestProblem,
} from "./types";
import { applyReview, initialProgress } from "./srs";

// Generischer Key-Value-Eintrag für App-Einstellungen.
interface SettingRow {
  key: string;
  value: string;
}

const db = new Dexie("MatheTrainerDB") as Dexie & {
  progress: EntityTable<SkillProgress, "skillId">;
  reviews: EntityTable<ReviewLog, "id">;
  settings: EntityTable<SettingRow, "key">;
  tests: EntityTable<TestRecord, "id">;
  testProblems: EntityTable<TestProblem, "id">;
};

db.version(1).stores({
  progress: "skillId, topic, dueDate",
  reviews: "++id, skillId, topic, timestamp",
});
// v2: Settings-Tabelle ergänzt (bestehende Tabellen bleiben unverändert).
db.version(2).stores({
  settings: "key",
});
// v3: Übungstests.
db.version(3).stores({
  tests: "++id, erstelltAm, status",
  testProblems: "++id, testId",
});

export { db };

const ANSWER_METHOD_KEY = "answerMethod";

/** Antwortmethode laden; Standard ist "reveal" (Aufdecken-Modus). */
export async function getAnswerMethod(): Promise<AnswerMethod> {
  const v = (await db.settings.get(ANSWER_METHOD_KEY))?.value;
  return v === "input" || v === "choice" ? v : "reveal";
}

/** Antwortmethode persistieren. */
export async function setAnswerMethod(method: AnswerMethod): Promise<void> {
  await db.settings.put({ key: ANSWER_METHOD_KEY, value: method });
}

const TEST_SRS_KEY = "testAffectsSrs";

/** Sollen Test-Ergebnisse das SM-2-SRS beeinflussen? Standard: nein. */
export async function getTestAffectsSrs(): Promise<boolean> {
  return (await db.settings.get(TEST_SRS_KEY))?.value === "true";
}
export async function setTestAffectsSrs(on: boolean): Promise<void> {
  await db.settings.put({ key: TEST_SRS_KEY, value: on ? "true" : "false" });
}

// ---- Übungstests ----

/** Serialisiertes Problem beim Anlegen eines Tests (ohne Lauf-Felder). */
export interface NewTestProblem {
  skillId: string;
  topic: Topic;
  prompt: string;
  promptLatex: string;
  answer: string;
  steps: SolutionStep[];
}

/** Legt einen Test an und speichert die Probleme EINMAL serialisiert. */
export async function createTest(
  themen: Topic[],
  anzahl: number,
  problems: NewTestProblem[]
): Promise<number> {
  const testId = (await db.tests.add({
    erstelltAm: Date.now(),
    themen,
    anzahlAufgaben: anzahl,
    status: "offen",
    abgeschlossenAm: null,
    scoreCorrect: 0,
    scoreTotal: anzahl,
  })) as number;

  await db.testProblems.bulkAdd(
    problems.map((p, i) => ({
      testId,
      order: i,
      skillId: p.skillId,
      topic: p.topic,
      prompt: p.prompt,
      promptLatex: p.promptLatex,
      answer: p.answer,
      steps: p.steps,
      userAnswer: "",
      correct: false,
    }))
  );
  return testId;
}

/** Alle Tests, neueste zuerst. */
export async function getTests(): Promise<TestRecord[]> {
  return db.tests.orderBy("erstelltAm").reverse().toArray();
}

export async function getTest(id: number): Promise<TestRecord | undefined> {
  return db.tests.get(id);
}

/** Probleme eines Tests in Aufgaben-Reihenfolge. */
export async function getTestProblems(testId: number): Promise<TestProblem[]> {
  return db.testProblems.where("testId").equals(testId).sortBy("order");
}

/** Test abschließen: Antworten/Ergebnis speichern, Score berechnen. */
export async function completeTest(
  testId: number,
  results: { id: number; userAnswer: string; correct: boolean }[]
): Promise<void> {
  await db.transaction("rw", db.tests, db.testProblems, async () => {
    for (const r of results) {
      await db.testProblems.update(r.id, {
        userAnswer: r.userAnswer,
        correct: r.correct,
      });
    }
    const correct = results.filter((r) => r.correct).length;
    await db.tests.update(testId, {
      status: "abgeschlossen",
      abgeschlossenAm: Date.now(),
      scoreCorrect: correct,
      scoreTotal: results.length,
    });
  });

  // Optional (Einstellung): Ergebnis ins SM-2-SRS einfließen lassen.
  if (await getTestAffectsSrs()) {
    const probs = await db.testProblems.where("testId").equals(testId).toArray();
    for (const p of probs) {
      await recordReview(
        p.skillId,
        p.topic,
        p.correct ? "good" : "again",
        p.correct
      );
    }
  }
}

/** Test samt Problemen löschen. */
export async function deleteTest(testId: number): Promise<void> {
  await db.transaction("rw", db.tests, db.testProblems, async () => {
    await db.testProblems.where("testId").equals(testId).delete();
    await db.tests.delete(testId);
  });
}

/** Holt den Fortschritt eines Skills oder legt ihn an. */
export async function getOrCreateProgress(
  skillId: string,
  topic: Topic
): Promise<SkillProgress> {
  const existing = await db.progress.get(skillId);
  if (existing) return existing;
  const fresh = initialProgress(skillId, topic);
  await db.progress.put(fresh);
  return fresh;
}

/** Snapshot der Aufgabe, der im Verlauf angezeigt werden soll. */
export interface ReviewSnapshot {
  promptLatex?: string;
  answer?: string;
  userAnswer?: string;
}

/** Verarbeitet eine Bewertung: aktualisiert SRS-Zustand + schreibt Log. */
export async function recordReview(
  skillId: string,
  topic: Topic,
  grade: Grade,
  correct: boolean,
  snapshot: ReviewSnapshot = {}
): Promise<void> {
  const current = await getOrCreateProgress(skillId, topic);
  const updated = applyReview(current, grade);
  await db.transaction("rw", db.progress, db.reviews, async () => {
    await db.progress.put(updated);
    await db.reviews.add({
      skillId,
      topic,
      grade,
      correct,
      timestamp: Date.now(),
      ...snapshot,
    });
  });
}

/** Die letzten n Reviews (neueste zuerst) für die Verlaufs-Ansicht. */
export async function getRecentReviews(limit = 20): Promise<ReviewLog[]> {
  return db.reviews.orderBy("timestamp").reverse().limit(limit).toArray();
}

/**
 * Alle gespeicherten Fortschritte als Lookup (skillId -> SkillProgress).
 * Liest nur, legt nichts an – für reine Übersichten wie die Themen-Seite.
 */
export async function getAllProgress(): Promise<Record<string, SkillProgress>> {
  const all = await db.progress.toArray();
  const map: Record<string, SkillProgress> = {};
  for (const p of all) map[p.skillId] = p;
  return map;
}

/** Trefferquote je Themenbereich (algebra/analysis/linalg). */
export async function getTopicStats(): Promise<
  { topic: Topic; total: number; correct: number; accuracy: number }[]
> {
  const reviews = await db.reviews.toArray();
  const topics: Topic[] = ["algebra", "analysis", "linalg"];
  return topics.map((topic) => {
    const rows = reviews.filter((r) => r.topic === topic);
    const total = rows.length;
    const correct = rows.filter((r) => r.correct).length;
    return { topic, total, correct, accuracy: total > 0 ? correct / total : 0 };
  });
}

/** Aggregierte Stats fürs Dashboard. */
export async function getStats() {
  const reviews = await db.reviews.toArray();
  const total = reviews.length;
  const correct = reviews.filter((r) => r.correct).length;
  const accuracy = total > 0 ? correct / total : 0;

  // Streak: aufeinanderfolgende Tage mit mindestens 1 Review
  const days = new Set(
    reviews.map((r) => new Date(r.timestamp).toISOString().slice(0, 10))
  );
  let streak = 0;
  const cursor = new Date();
  while (days.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  // Reviews pro Tag (letzte 14 Tage)
  const perDay: { date: string; count: number }[] = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    perDay.push({
      date: key,
      count: reviews.filter(
        (r) => new Date(r.timestamp).toISOString().slice(0, 10) === key
      ).length,
    });
  }

  return { total, correct, accuracy, streak, perDay };
}

/** Gesamtzahl gespeicherter Reviews. */
export async function getReviewCount(): Promise<number> {
  return db.reviews.count();
}

/** Löscht ALLE Lerndaten (Fortschritte + Reviews). Nicht umkehrbar. */
export async function clearAllData(): Promise<void> {
  await db.transaction("rw", db.progress, db.reviews, async () => {
    await db.progress.clear();
    await db.reviews.clear();
  });
}

/** Struktur des Export-/Import-Backups. */
export interface ExportBundle {
  version: number;
  exportedAt: number;
  progress: SkillProgress[];
  reviews: ReviewLog[];
}

/** Sämtliche Lerndaten als serialisierbares Bundle. */
export async function exportData(): Promise<ExportBundle> {
  const [progress, reviews] = await Promise.all([
    db.progress.toArray(),
    db.reviews.toArray(),
  ]);
  return { version: 1, exportedAt: Date.now(), progress, reviews };
}

/** Ersetzt alle Lerndaten durch das importierte Bundle (vorher leeren). */
export async function importData(bundle: ExportBundle): Promise<void> {
  await db.transaction("rw", db.progress, db.reviews, async () => {
    await db.progress.clear();
    await db.reviews.clear();
    if (bundle.progress.length) await db.progress.bulkPut(bundle.progress);
    if (bundle.reviews.length) await db.reviews.bulkPut(bundle.reviews);
  });
}
