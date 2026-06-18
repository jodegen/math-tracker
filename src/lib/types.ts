// Themenbereiche (Brückenkurs-Fokus)
export type Topic = "algebra" | "analysis" | "linalg";

export const TOPIC_LABELS: Record<Topic, string> = {
  algebra: "Algebra & Gleichungen",
  analysis: "Analysis & Ableitungen",
  linalg: "Lineare Algebra",
};

// Ein einzelner Lösungsschritt (LaTeX + Erklärung)
export interface SolutionStep {
  latex: string; // z.B. "2x + 4 = 10"
  explanation: string; // z.B. "Subtrahiere 4 auf beiden Seiten"
}

// Eine generierte Aufgabe
export interface Problem {
  id: string; // eindeutig (skill + seed)
  skillId: string; // welcher Generator (z.B. "linear-equation")
  topic: Topic;
  prompt: string; // Aufgaben-Anweisung als normaler Text (Umlaute ok)
  promptLatex: string; // nur die reine Formel als LaTeX
  answer: string; // normalisierte korrekte Antwort als String
  steps: SolutionStep[]; // Schritt-für-Schritt-Lösung
  checkAnswer: (input: string) => boolean; // tolerante Antwortprüfung
  distractors?: string[]; // optionale plausible Falschantworten (für "choice")
}

// Bewertung wie in Anki
export type Grade = "again" | "hard" | "good" | "easy";

// Antwortmethode: "reveal" = Aufdecken + Selbsteinschätzung (Anki-Stil),
// "input" = Textfeld mit automatischer Prüfung,
// "choice" = Multiple-Choice aus richtiger Antwort + Distraktoren.
export type AnswerMethod = "reveal" | "input" | "choice";

// Wird über den Router-Outlet an alle Seiten durchgereicht.
export interface SettingsContextValue {
  answerMethod: AnswerMethod;
  setAnswerMethod: (m: AnswerMethod) => Promise<void>;
}

// SM-2 Lernzustand pro Skill (in IndexedDB persistiert)
export interface SkillProgress {
  skillId: string;
  topic: Topic;
  easeFactor: number; // Standard 2.5
  intervalDays: number; // aktuelles Intervall
  repetitions: number; // erfolgreiche Wiederholungen in Folge
  dueDate: number; // Timestamp, wann wieder fällig
  lastReviewed: number | null;
  lapsed?: boolean; // true = "again" -> kurzfristig im Relearning (heute nochmal)
}

// ---- Übungstests ----
export type TestStatus = "offen" | "abgeschlossen";

// Ein gespeicherter Test (Metadaten + Score).
export interface TestRecord {
  id?: number; // auto-increment
  erstelltAm: number;
  themen: Topic[];
  anzahlAufgaben: number;
  status: TestStatus;
  abgeschlossenAm: number | null;
  scoreCorrect: number; // richtige
  scoreTotal: number; // gesamt
}

// Ein serialisiertes Test-Problem (reproduzierbar, ohne checkAnswer-Funktion).
export interface TestProblem {
  id?: number; // auto-increment
  testId: number;
  order: number;
  skillId: string;
  topic: Topic;
  prompt: string;
  promptLatex: string;
  answer: string; // korrekte Antwort als String (gegen diese wird geprüft)
  steps: SolutionStep[];
  userAnswer: string; // gegebene Antwort
  correct: boolean;
}

// Log jeder beantworteten Aufgabe (für Stats + Verlauf)
export interface ReviewLog {
  id?: number; // auto-increment
  skillId: string;
  topic: Topic;
  grade: Grade;
  correct: boolean;
  timestamp: number;
  // Snapshot der konkreten Aufgabe für die Verlaufs-Ansicht.
  // Optional, weil alte Logs (vor diesem Feature) sie nicht haben.
  promptLatex?: string; // die gestellte Formel
  answer?: string; // korrekte Lösung
  userAnswer?: string; // was der Nutzer eingegeben hat
}
