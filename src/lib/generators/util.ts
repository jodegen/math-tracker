import type { Problem, Topic } from "../types";

// Zufallszahl im Bereich [min, max]
export function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// Zufälliger Wert ungleich 0
export function randNonZero(min: number, max: number): number {
  let v = 0;
  while (v === 0) v = randInt(min, max);
  return v;
}

// Vorzeichen-Helfer für saubere LaTeX-Ausgabe ("+ 3" / "- 3")
export function signed(n: number): string {
  return n >= 0 ? `+ ${n}` : `- ${Math.abs(n)}`;
}

// x-Term hübsch als erstes Glied: 1x->x, -1x->-x, 0x->"", 3x->3x
export function leadingXTerm(coeff: number): string {
  if (coeff === 0) return "";
  if (coeff === 1) return "x";
  if (coeff === -1) return "-x";
  return `${coeff}x`;
}

// x-Term hübsch als folgendes Glied (mit Vorzeichen): +x, -x, + 3x, ""
export function followingXTerm(coeff: number): string {
  if (coeff === 0) return "";
  if (coeff === 1) return "+ x";
  if (coeff === -1) return "- x";
  return `${signed(coeff)}x`;
}

// Tolerante numerische Prüfung (akzeptiert Komma, Brüche, kleine Rundung)
export function numericMatch(input: string, expected: number): boolean {
  const cleaned = input.trim().replace(",", ".");
  if (cleaned === "") return false;
  // Bruch "a/b" erlauben
  if (cleaned.includes("/")) {
    const [a, b] = cleaned.split("/").map((s) => parseFloat(s));
    if (!isNaN(a) && !isNaN(b) && b !== 0) {
      return Math.abs(a / b - expected) < 1e-6;
    }
  }
  const val = parseFloat(cleaned);
  if (isNaN(val)) return false;
  return Math.abs(val - expected) < 1e-6;
}

// Prüft eine Eingabe gegen eine gespeicherte Antwort-Zeichenkette.
// Ersetzt checkAnswer() im Test (das ist nicht serialisierbar):
//   - Einzelzahl  -> tolerante Prüfung via numericMatch (inkl. Brüche/Komma)
//   - Zahlenliste -> reihenfolge-unabhängiger Zahlenvergleich
//   - mit Variablen (z.B. Ableitung) -> normalisierter Stringvergleich
export function matchesAnswer(input: string, answer: string): boolean {
  const ans = answer.trim();
  const norm = (s: string) =>
    s.toLowerCase().replace(/\s+/g, "").replace(/[*^{}·]/g, "");

  if (/[a-z]/i.test(ans)) return norm(input) === norm(ans);

  const nums = (s: string) =>
    s
      .replace(/[()=a-z_]/gi, "")
      .split(/[,;]/)
      .map((t) => parseFloat(t.replace(",", ".")))
      .filter((n) => !isNaN(n));

  const expected = nums(ans);
  if (expected.length <= 1) {
    return expected.length === 1
      ? numericMatch(input, expected[0])
      : norm(input) === norm(ans);
  }
  const got = nums(input);
  if (got.length !== expected.length) return false;
  const e = [...expected].sort((a, b) => a - b);
  const g = [...got].sort((a, b) => a - b);
  return e.every((v, i) => Math.abs(v - g[i]) < 1e-6);
}

// Wählt bis zu `count` eindeutige Distraktoren, die sich von der Antwort
// (und untereinander) unterscheiden. Kandidaten in Prioritätsreihenfolge übergeben.
export function pickDistractors(
  answer: string,
  candidates: string[],
  count = 3
): string[] {
  const seen = new Set([answer]);
  const out: string[] = [];
  for (const c of candidates) {
    if (seen.has(c)) continue;
    seen.add(c);
    out.push(c);
    if (out.length === count) break;
  }
  return out;
}

// Ein Generator erzeugt aus dem Nichts eine frische Aufgabe
export interface Skill {
  id: string;
  topic: Topic;
  label: string;
  generate: () => Problem;
}

// Registry aller Skills
const registry = new Map<string, Skill>();

export function registerSkill(skill: Skill): void {
  registry.set(skill.id, skill);
}

export function getSkill(id: string): Skill | undefined {
  return registry.get(id);
}

export function allSkills(): Skill[] {
  return [...registry.values()];
}

export function skillsByTopic(topic: Topic): Skill[] {
  return allSkills().filter((s) => s.topic === topic);
}
