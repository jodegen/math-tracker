import type { Problem, SolutionStep } from "../types";
import {
  randInt,
  randNonZero,
  signed,
  leadingXTerm,
  registerSkill,
  numericMatch,
  pickDistractors,
} from "./util";

let counter = 0;
const uid = (s: string) => `${s}-${Date.now()}-${counter++}`;

// Koeffizient·Term hübsch (1·x -> "+ x", -1·x -> "- x", 0 -> "", sonst "+ 3x").
// Für Konstanten (v = "") wird die Zahl gezeigt: "+ 1" / "- 1".
function coefTerm(c: number, v: string): string {
  if (c === 0) return "";
  if (v !== "" && c === 1) return `+ ${v}`;
  if (v !== "" && c === -1) return `- ${v}`;
  return `${signed(c)}${v}`;
}

// Sortierte Zahlenliste als Antwort-String, z.B. "-2, 0, 3".
const setStr = (arr: number[]) =>
  [...arr].sort((a, b) => a - b).join(", ");

// Tolerantes Parsen mehrerer Lösungen (Reihenfolge egal, "x_1=2" etc.).
function parseRoots(input: string): number[] {
  return input
    .split(/[,;]/)
    .map((seg) => {
      const part = seg.includes("=") ? seg.split("=").pop() ?? "" : seg;
      return parseFloat(part.replace(",", ".").replace(/[^\d.-]/g, ""));
    })
    .filter((n) => !isNaN(n))
    .sort((a, b) => a - b);
}

function rootsMatch(input: string, roots: number[]): boolean {
  const want = [...roots].sort((a, b) => a - b);
  const got = parseRoots(input);
  if (got.length !== want.length) return false;
  return want.every((w, i) => Math.abs(w - got[i]) < 1e-6);
}

/**
 * 3.2 Linearfaktorzerlegung: x^2 + px + q  ->  (x - x1)(x - x2).
 */
registerSkill({
  id: "linear-factorization",
  topic: "algebra",
  label: "Linearfaktorzerlegung",
  generate: (): Problem => {
    const x1 = randNonZero(-6, 6);
    const x2 = randNonZero(-6, 6);
    const p = -(x1 + x2);
    const q = x1 * x2;

    const promptLatex = `x^2 ${coefTerm(p, "x")} ${coefTerm(q, "")} = 0`
      .replace(/\s+/g, " ")
      .trim();

    const factor = (r: number) => (r < 0 ? `(x + ${-r})` : `(x - ${r})`);
    const wrong = (r: number) => (r < 0 ? `(x - ${-r})` : `(x + ${r})`);
    const lo = Math.min(x1, x2);
    const hi = Math.max(x1, x2);
    const answer =
      x1 === x2 ? `${factor(x1)}^2` : `${factor(lo)}${factor(hi)}`;

    const steps: SolutionStep[] = [
      { latex: promptLatex, explanation: "Nullstellen bestimmen (z.B. mit der p-q-Formel oder Satz von Vieta)." },
      {
        latex: `x_1 = ${x1}, \\quad x_2 = ${x2}`,
        explanation: "Nullstellen: Summe ergibt -p, Produkt ergibt q.",
      },
      {
        latex: `${answer}`,
        explanation: "Für jede Nullstelle r entsteht der Linearfaktor (x - r).",
      },
    ];

    const distractors =
      x1 === x2
        ? pickDistractors(answer, [`${wrong(x1)}^2`, `${factor(x1)}${wrong(x1)}`])
        : pickDistractors(answer, [
            `${wrong(lo)}${wrong(hi)}`,
            `${factor(lo)}${wrong(hi)}`,
            `${wrong(lo)}${factor(hi)}`,
          ]);

    return {
      id: uid("linear-factorization"),
      skillId: "linear-factorization",
      topic: "algebra",
      prompt: "Zerlege in Linearfaktoren:",
      promptLatex,
      answer,
      steps,
      checkAnswer: (input) => {
        const got = [...input.matchAll(/x\s*([+-])\s*(\d+)/g)].map((m) =>
          m[1] === "-" ? parseInt(m[2], 10) : -parseInt(m[2], 10)
        );
        const want = [x1, x2].sort((a, b) => a - b);
        let g = got.sort((a, b) => a - b);
        if (g.length === 1 && want[0] === want[1]) g = [g[0], g[0]];
        return (
          g.length === want.length && g.every((v, i) => v === want[i])
        );
      },
      distractors,
    };
  },
});

/**
 * 3.3 Polynomgleichungen höherer Ordnung.
 * Variante A: x ausklammern (kubisch).  Variante B: biquadratisch (Substitution).
 */
registerSkill({
  id: "polynomial-equation",
  topic: "algebra",
  label: "Polynomgleichungen höherer Ordnung",
  generate: (): Problem => {
    if (randInt(0, 1) === 0) {
      // ---- Variante A: a x^3 + b x^2 + c x = 0 -> x ausklammern ----
      const r1 = randNonZero(-5, 5);
      let r2 = randNonZero(-5, 5);
      while (r2 === r1) r2 = randNonZero(-5, 5);
      const p = -(r1 + r2);
      const q = r1 * r2;
      const roots = [0, r1, r2];

      const promptLatex = `x^3 ${coefTerm(p, "x^2")} ${coefTerm(q, "x")} = 0`
        .replace(/\s+/g, " ")
        .trim();

      const steps: SolutionStep[] = [
        { latex: promptLatex, explanation: "x ausklammern." },
        {
          latex: `x \\cdot (x^2 ${coefTerm(p, "x")} ${coefTerm(q, "")}) = 0`
            .replace(/\s+/g, " ")
            .trim(),
          explanation: "Ein Produkt ist 0, wenn ein Faktor 0 ist: x = 0 oder die Klammer = 0.",
        },
        {
          latex: `x_1 = 0, \\quad x_2 = ${r1}, \\quad x_3 = ${r2}`,
          explanation: "Quadratische Gleichung in der Klammer lösen (p-q-Formel).",
        },
      ];

      const distractors = pickDistractors(setStr(roots), [
        setStr([r1, r2]), // x = 0 vergessen
        setStr([0, -r1, -r2]), // Vorzeichenfehler
      ]);

      return {
        id: uid("polynomial-equation"),
        skillId: "polynomial-equation",
        topic: "algebra",
        prompt: "Löse:",
        promptLatex,
        answer: setStr(roots),
        steps,
        checkAnswer: (input) => rootsMatch(input, roots),
        distractors,
      };
    }

    // ---- Variante B: x^4 + B x^2 + C = 0 -> Substitution u = x^2 ----
    const a = randInt(1, 4);
    let b = randInt(1, 4);
    while (b === a) b = randInt(1, 4);
    const B = -(a * a + b * b);
    const C = a * a * b * b;
    const roots = [a, -a, b, -b];

    const promptLatex = `x^4 ${coefTerm(B, "x^2")} ${signed(C)} = 0`
      .replace(/\s+/g, " ")
      .trim();

    const steps: SolutionStep[] = [
      { latex: promptLatex, explanation: "Substituiere u = x², es entsteht eine quadratische Gleichung." },
      {
        latex: `u^2 ${coefTerm(B, "u")} ${signed(C)} = 0`.replace(/\s+/g, " ").trim(),
        explanation: "Quadratische Gleichung in u lösen.",
      },
      {
        latex: `u_1 = ${a * a}, \\quad u_2 = ${b * b}`,
        explanation: "Rücksubstitution: x = ±√u für jede positive Lösung.",
      },
      {
        latex: `x = \\pm ${a}, \\quad x = \\pm ${b}`,
        explanation: "Vier reelle Lösungen.",
      },
    ];

    const distractors = pickDistractors(setStr(roots), [
      setStr([a, b]), // nur positive Wurzeln
      setStr([a * a, b * b]), // u nicht zurücksubstituiert
    ]);

    return {
      id: uid("polynomial-equation"),
      skillId: "polynomial-equation",
      topic: "algebra",
      prompt: "Löse:",
      promptLatex,
      answer: setStr(roots),
      steps,
      checkAnswer: (input) => rootsMatch(input, roots),
      distractors,
    };
  },
});

/**
 * 3.4 Wurzelgleichung: √(x + b) = c  ->  x = c² - b.
 */
registerSkill({
  id: "root-equation",
  topic: "algebra",
  label: "Wurzelgleichungen",
  generate: (): Problem => {
    const c = randInt(2, 7);
    const b = randInt(-5, 10);
    const value = c * c - b;
    const bPart = b === 0 ? "" : ` ${signed(b)}`;
    const promptLatex = `\\sqrt{x${bPart}} = ${c}`;

    const steps: SolutionStep[] = [
      { latex: promptLatex, explanation: "Ausgangsgleichung." },
      {
        latex: `x${bPart} = ${c * c}`,
        explanation: "Beide Seiten quadrieren (Wurzel verschwindet).",
      },
      {
        latex: `x = ${value}`,
        explanation: `Nach x auflösen: ${c * c} minus (${b}) ergibt ${value}.`,
      },
    ];

    const distractors = pickDistractors(`${value}`, [
      `${c * c}`, // b nicht berücksichtigt
      `${c}`, // nicht quadriert
      `${c * c + b}`, // Vorzeichen falsch
    ]);

    return {
      id: uid("root-equation"),
      skillId: "root-equation",
      topic: "algebra",
      prompt: "Löse nach x:",
      promptLatex,
      answer: `${value}`,
      steps,
      checkAnswer: (input) => numericMatch(input, value),
      distractors,
    };
  },
});

/**
 * 3.4 Exponentialgleichung: b^x = c  ->  Logarithmieren als Lösetrick.
 */
registerSkill({
  id: "exponential-equation",
  topic: "algebra",
  label: "Exponentialgleichungen",
  generate: (): Problem => {
    const base = [2, 3, 5, 10][randInt(0, 3)];
    const k = randInt(2, 4);
    const c = base ** k;

    const promptLatex = `${base}^{x} = ${c}`;
    const steps: SolutionStep[] = [
      { latex: promptLatex, explanation: "Ausgangsgleichung." },
      {
        latex: `x = \\log_{${base}}(${c})`,
        explanation: "Beide Seiten logarithmieren (Logarithmus zur Basis der Potenz).",
      },
      {
        latex: `x = ${k}`,
        explanation: `${base} hoch ${k} ergibt ${c}, also ist x = ${k}.`,
      },
    ];

    const distractors = pickDistractors(`${k}`, [
      `${c}`, // Argument statt Hochzahl
      `${k + 1}`,
      `${c / base}`,
    ]);

    return {
      id: uid("exponential-equation"),
      skillId: "exponential-equation",
      topic: "algebra",
      prompt: "Löse nach x:",
      promptLatex,
      answer: `${k}`,
      steps,
      checkAnswer: (input) => numericMatch(input, k),
      distractors,
    };
  },
});

/**
 * 3.5 Lineare Ungleichungen mit Vorzeichenwechsel bei Division durch < 0.
 * Kein Distraktor-Satz -> "choice"-Modus fällt für diesen Skill auf "reveal" zurück.
 */
const OPS = [
  { sym: "<", flip: ">", latex: "<", flipLatex: ">" },
  { sym: ">", flip: "<", latex: ">", flipLatex: "<" },
  { sym: "≤", flip: "≥", latex: "\\leq", flipLatex: "\\geq" },
  { sym: "≥", flip: "≤", latex: "\\geq", flipLatex: "\\leq" },
];

registerSkill({
  id: "linear-inequality",
  topic: "algebra",
  label: "Ungleichungen",
  generate: (): Problem => {
    const op = OPS[randInt(0, 3)];
    const a = randNonZero(-6, 6);
    const bnd = randInt(-6, 6);
    const b = randInt(-10, 10);
    const c = a * bnd + b; // a*x + b OP c  <=>  x OP' bnd

    const resultSym = a > 0 ? op.sym : op.flip;
    const resultLatex = a > 0 ? op.latex : op.flipLatex;
    const bPart = b === 0 ? "" : ` ${signed(b)}`;
    const promptLatex = `${leadingXTerm(a)}${bPart} ${op.latex} ${c}`;
    const answer = `x ${resultSym} ${bnd}`;

    const steps: SolutionStep[] = [
      { latex: promptLatex, explanation: "Ausgangsungleichung." },
    ];
    if (b !== 0) {
      steps.push({
        latex: `${leadingXTerm(a)} ${op.latex} ${c - b}`,
        explanation: b < 0 ? `Addiere ${-b} auf beiden Seiten.` : `Subtrahiere ${b} auf beiden Seiten.`,
      });
    }
    steps.push({
      latex: `x ${resultLatex} ${bnd}`,
      explanation:
        a > 0
          ? `Teile durch ${a}.`
          : `Teile durch ${a} – bei Division durch eine negative Zahl dreht sich das Ungleichheitszeichen um!`,
    });

    return {
      id: uid("linear-inequality"),
      skillId: "linear-inequality",
      topic: "algebra",
      prompt: "Löse die Ungleichung:",
      promptLatex,
      answer,
      steps,
      checkAnswer: (input) => {
        const t = input
          .replace(/\s+/g, "")
          .replace("<=", "≤")
          .replace(">=", "≥")
          .toLowerCase()
          .replace("x", "");
        const m = t.match(/([<>≤≥])(-?\d+(?:[.,]\d+)?)/);
        if (!m) return false;
        return m[1] === resultSym && Math.abs(parseFloat(m[2].replace(",", ".")) - bnd) < 1e-6;
      },
    };
  },
});
