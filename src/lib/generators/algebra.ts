import type { Problem } from "../types";
import { randInt, randNonZero, signed, numericMatch, registerSkill, leadingXTerm, followingXTerm, pickDistractors } from "./util";

let counter = 0;
const uid = (skillId: string) => `${skillId}-${Date.now()}-${counter++}`;

/**
 * Lineare Gleichung der Form: a*x + b = c*x + d
 * Voll ausgebaut mit Schritt-für-Schritt-Lösung.
 */
registerSkill({
  id: "linear-equation",
  topic: "algebra",
  label: "Lineare Gleichungen",
  generate: (): Problem => {
    // a != c, damit eindeutig lösbar
    const a = randNonZero(-9, 9);
    let c = randInt(-9, 9);
    while (a === c) c = randInt(-9, 9);
    const b = randInt(-15, 15);
    const d = randInt(-15, 15);

    // a*x + b = c*x + d  ->  x = (d - b) / (a - c)
    const x = (d - b) / (a - c);

    const bTerm = b === 0 ? "" : signed(b);
    const rhs = c === 0 ? `${d}` : `${followingXTerm(c)} ${signed(d)}`.replace(/^\+ /, "");
    const promptLatex = `${leadingXTerm(a)} ${bTerm} = ${rhs}`
      .replace(/\s+/g, " ")
      .trim();

    const steps = [
      {
        latex: `${a}x ${signed(b)} = ${c}x ${signed(d)}`,
        explanation: "Ausgangsgleichung.",
      },
      {
        latex: `${a - c}x ${signed(b)} = ${d}`,
        explanation: `Subtrahiere ${c}x auf beiden Seiten, um alle x links zu sammeln.`,
      },
      {
        latex: `${a - c}x = ${d - b}`,
        explanation: `Subtrahiere ${b} auf beiden Seiten.`,
      },
      {
        latex: `x = \\frac{${d - b}}{${a - c}} = ${formatNum(x)}`,
        explanation: `Teile durch ${a - c}.`,
      },
    ];

    const answer = formatNum(x);
    // Typische Fehler: Vorzeichenfehler, Division/Faktor vergessen.
    const distractors = pickDistractors(answer, [
      formatNum(-x), // Vorzeichenfehler
      formatNum(d - b), // Division durch (a-c) vergessen
      formatNum((d + b) / (a - c)), // Vorzeichen beim Zusammenfassen falsch
      formatNum(d / (a - c)), // b nicht berücksichtigt
    ]);

    return {
      id: uid("linear-equation"),
      skillId: "linear-equation",
      topic: "algebra",
      prompt: "Löse nach x:",
      promptLatex: promptLatex,
      answer,
      steps,
      checkAnswer: (input) => numericMatch(input, x),
      distractors,
    };
  },
});

/**
 * Quadratische Gleichung x^2 + px + q = 0 mit ganzzahligen Lösungen.
 * Wir konstruieren rückwärts aus zwei Nullstellen -> immer "schöne" Werte.
 */
registerSkill({
  id: "quadratic-equation",
  topic: "algebra",
  label: "Quadratische Gleichungen (pq-Formel)",
  generate: (): Problem => {
    const x1 = randInt(-6, 6);
    const x2 = randInt(-6, 6);
    // (x - x1)(x - x2) = x^2 - (x1+x2)x + x1*x2
    const p = -(x1 + x2);
    const q = x1 * x2;

    // px-Term hübsch: 1x -> x, -1x -> -x, 0 weglassen
    const pxTerm =
      p === 0 ? "" : p === 1 ? "+ x" : p === -1 ? "- x" : signed(p) + "x";
    const qTerm = q === 0 ? "" : signed(q);
    const promptLatex = `x^2 ${pxTerm} ${qTerm} = 0`.replace(/\s+/g, " ").trim();
    const disc = p * p - 4 * q;
    const sqrtDisc = Math.sqrt(disc);

    const steps = [
      {
        latex: promptLatex,
        explanation: "Ausgangsgleichung in Normalform.",
      },
      {
        latex: `x_{1,2} = -\\frac{${p}}{2} \\pm \\sqrt{\\left(\\frac{${p}}{2}\\right)^2 - (${q})}`,
        explanation: "pq-Formel anwenden.",
      },
      {
        latex: `x_{1,2} = ${formatNum(-p / 2)} \\pm \\sqrt{${formatNum(disc / 4)}}`,
        explanation: "Unter der Wurzel zusammenfassen (Diskriminante).",
      },
      {
        latex: `x_1 = ${Math.min(x1, x2)}, \\quad x_2 = ${Math.max(x1, x2)}`,
        explanation: `Wurzel ziehen (√Diskriminante = ${formatNum(
          sqrtDisc
        )}) und beide Lösungen berechnen.`,
      },
    ];

    const lo = Math.min(x1, x2);
    const hi = Math.max(x1, x2);

    // Lösungspaar einheitlich formatieren (Doppellösung -> ein Wert).
    const fmtPair = (r1: number, r2: number) => {
      const a = Math.min(r1, r2);
      const b = Math.max(r1, r2);
      return a === b ? `${a}` : `${a}, ${b}`;
    };
    const answer = fmtPair(x1, x2);
    // Typische Fehler: Vorzeichenfehler, p/q direkt als Lösungen, halber Wert.
    const distractors = pickDistractors(answer, [
      fmtPair(-x1, -x2), // beide Vorzeichen falsch
      fmtPair(x1, -x2), // ein Vorzeichen falsch
      fmtPair(p, q), // p und q fälschlich als Lösungen
      fmtPair(-x1, x2), // anderes Vorzeichen falsch (Reserve)
      fmtPair(x1 + 1, x2 + 1), // Rechenfehler (Reserve)
    ]);

    return {
      id: uid("quadratic-equation"),
      skillId: "quadratic-equation",
      topic: "algebra",
      prompt: "Löse:",
      promptLatex: promptLatex,
      answer,
      steps,
      // Akzeptiert "x1, x2" in beliebiger Reihenfolge oder eine Lösung bei Doppel
      checkAnswer: (input) => {
        const nums = input
          .replace(/x_?\d*\s*=/g, "")
          .split(/[,;]/)
          .map((s) => s.trim())
          .filter(Boolean);
        const parsed = nums.map((n) => parseFloat(n.replace(",", ".")));
        if (x1 === x2) {
          return parsed.some((n) => Math.abs(n - x1) < 1e-6);
        }
        const hasLo = parsed.some((n) => Math.abs(n - lo) < 1e-6);
        const hasHi = parsed.some((n) => Math.abs(n - hi) < 1e-6);
        return hasLo && hasHi;
      },
      distractors,
    };
  },
});

// Zahl hübsch formatieren (ganzzahlig ohne Nachkomma, sonst 2 Stellen)
function formatNum(n: number): string {
  if (Number.isInteger(n)) return `${n}`;
  return n.toFixed(2).replace(/\.?0+$/, "");
}
