import type { Problem } from "../types";
import { randInt, randNonZero, numericMatch, registerSkill, pickDistractors } from "./util";

let counter = 0;
const uid = (s: string) => `${s}-${Date.now()}-${counter++}`;

// Eine Gleichung "ca·x + cb·y = c" als LaTeX mit sauberen Vorzeichen.
function eqLatex(ca: number, cb: number, c: number): string {
  const xPart = ca === 0 ? "" : ca === 1 ? "x" : ca === -1 ? "-x" : `${ca}x`;
  let yPart = "";
  if (cb !== 0) {
    const mag = Math.abs(cb) === 1 ? "" : `${Math.abs(cb)}`;
    if (xPart === "") {
      yPart = cb < 0 ? `-${mag}y` : `${mag}y`;
    } else {
      yPart = cb < 0 ? ` - ${mag}y` : ` + ${mag}y`;
    }
  }
  return `${xPart}${yPart} = ${c}`;
}

/**
 * Determinante einer 2x2-Matrix:
 * det = a*d - b*c
 */
registerSkill({
  id: "matrix-determinant-2x2",
  topic: "linalg",
  label: "2×2-Determinante",
  generate: (): Problem => {
    const a = randInt(-6, 6);
    const b = randInt(-6, 6);
    const c = randInt(-6, 6);
    const d = randInt(-6, 6);
    const det = a * d - b * c;

    const matrixLatex = `\\begin{pmatrix} ${a} & ${b} \\\\ ${c} & ${d} \\end{pmatrix}`;

    const steps = [
      {
        latex: `A = ${matrixLatex}`,
        explanation: "Gegebene Matrix.",
      },
      {
        latex: `\\det(A) = a\\cdot d - b\\cdot c`,
        explanation: "Formel für die 2×2-Determinante (Hauptdiagonale minus Nebendiagonale).",
      },
      {
        latex: `\\det(A) = (${a})(${d}) - (${b})(${c})`,
        explanation: "Werte einsetzen.",
      },
      {
        latex: `\\det(A) = ${a * d} - ${b * c} = ${det}`,
        explanation: "Ausrechnen.",
      },
    ];

    // Typische Fehler: Plus statt Minus, Vorzeichen vertauscht, falsche Diagonalen.
    const distractors = pickDistractors(`${det}`, [
      `${a * d + b * c}`, // Plus statt Minus
      `${b * c - a * d}`, // Diagonalen vertauscht (= -det)
      `${a * c - b * d}`, // falsche Elemente multipliziert
      `${a * d}`, // zweites Produkt vergessen (Reserve)
    ]);

    return {
      id: uid("matrix-determinant-2x2"),
      skillId: "matrix-determinant-2x2",
      topic: "linalg",
      prompt: "Berechne die Determinante det(A):",
      promptLatex: `A = ${matrixLatex}`,
      answer: `${det}`,
      steps,
      checkAnswer: (input) => numericMatch(input, det),
      distractors,
    };
  },
});

/**
 * Lineares 2x2-Gleichungssystem:
 *   a1·x + b1·y = c1
 *   a2·x + b2·y = c2
 * Rückwärts aus ganzzahligen Lösungen (x, y) konstruiert -> schöne Zahlen.
 * Schritte zeigen das Additionsverfahren (x eliminieren).
 */
registerSkill({
  id: "linear-system-2x2",
  topic: "linalg",
  label: "Lineares Gleichungssystem (2×2)",
  generate: (): Problem => {
    const x = randInt(-5, 5);
    const y = randInt(-5, 5);

    // Koeffizienten ungleich 0; eindeutige Lösung sicherstellen (det != 0).
    let a1 = randNonZero(-5, 5);
    let b1 = randNonZero(-5, 5);
    let a2 = randNonZero(-5, 5);
    let b2 = randNonZero(-5, 5);
    while (a1 * b2 - a2 * b1 === 0) {
      a1 = randNonZero(-5, 5);
      b1 = randNonZero(-5, 5);
      a2 = randNonZero(-5, 5);
      b2 = randNonZero(-5, 5);
    }

    // Rechte Seiten aus der gewählten Lösung -> garantiert ganzzahlig.
    const c1 = a1 * x + b1 * y;
    const c2 = a2 * x + b2 * y;

    // Additionsverfahren: Gl.1·a2 - Gl.2·a1 eliminiert x.
    const yCoeff = a2 * b1 - a1 * b2; // != 0, da det != 0
    const yRhs = a2 * c1 - a1 * c2;

    const promptLatex = `\\begin{cases} ${eqLatex(a1, b1, c1)} \\\\ ${eqLatex(
      a2,
      b2,
      c2
    )} \\end{cases}`;

    const steps = [
      {
        latex: promptLatex,
        explanation: "Gegebenes Gleichungssystem.",
      },
      {
        latex: `\\begin{cases} ${eqLatex(a1 * a2, b1 * a2, c1 * a2)} \\\\ ${eqLatex(
          a1 * a2,
          b2 * a1,
          c2 * a1
        )} \\end{cases}`,
        explanation: `Multipliziere Gleichung 1 mit ${a2} und Gleichung 2 mit ${a1}, damit die x-Koeffizienten übereinstimmen.`,
      },
      {
        latex: `${eqLatex(0, yCoeff, yRhs)}`,
        explanation: "Subtrahiere die Gleichungen voneinander – x fällt weg.",
      },
      {
        latex: `y = \\frac{${yRhs}}{${yCoeff}} = ${y}`,
        explanation: `Nach y auflösen (durch ${yCoeff} teilen).`,
      },
      {
        latex: `x = \\frac{${c1} - (${b1})(${y})}{${a1}} = ${x}`,
        explanation: "y in Gleichung 1 einsetzen und nach x auflösen.",
      },
    ];

    // Tolerantes Parsen: "x=2, y=-1" (Reihenfolge egal) oder "2, -1".
    const parse = (input: string): { x: number; y: number } | null => {
      const text = input.toLowerCase().replace(/\s+/g, "");
      const num = "(-?\\d+(?:[.,]\\d+)?)";
      const xm = text.match(new RegExp(`x=${num}`));
      const ym = text.match(new RegExp(`y=${num}`));
      if (xm && ym) {
        return {
          x: parseFloat(xm[1].replace(",", ".")),
          y: parseFloat(ym[1].replace(",", ".")),
        };
      }
      // Fallback: zwei Zahlen in Reihenfolge x, y
      const nums = text
        .replace(/[()]/g, "")
        .split(/[,;]/)
        .map((s) => parseFloat(s.replace(",", ".")))
        .filter((n) => !isNaN(n));
      if (nums.length >= 2) return { x: nums[0], y: nums[1] };
      return null;
    };

    return {
      id: uid("linear-system-2x2"),
      skillId: "linear-system-2x2",
      topic: "linalg",
      prompt: "Löse das Gleichungssystem nach x und y:",
      promptLatex,
      answer: `x = ${x}, y = ${y}`,
      steps,
      checkAnswer: (input) => {
        const p = parse(input);
        return (
          p !== null &&
          Math.abs(p.x - x) < 1e-6 &&
          Math.abs(p.y - y) < 1e-6
        );
      },
    };
  },
});
