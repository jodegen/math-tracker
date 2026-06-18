import type { Problem } from "../types";
import { randInt, randNonZero, signed, leadingXTerm, registerSkill, pickDistractors } from "./util";

let counter = 0;
const uid = (s: string) => `${s}-${Date.now()}-${counter++}`;

// Polynom-Term als LaTeX: koeff * x^exp
function termLatex(coeff: number, exp: number): string {
  if (exp === 0) return `${coeff}`;
  const c = coeff === 1 ? "" : coeff === -1 ? "-" : `${coeff}`;
  if (exp === 1) return `${c}x`;
  return `${c}x^{${exp}}`;
}

function polyLatex(terms: { coeff: number; exp: number }[]): string {
  return terms
    .map((t, i) => {
      const s = termLatex(Math.abs(t.coeff), t.exp);
      if (i === 0) return t.coeff < 0 ? `-${s}` : s;
      return t.coeff < 0 ? ` - ${s}` : ` + ${s}`;
    })
    .join("");
}

/**
 * Ableitung eines Polynoms 3. Grades.
 * f(x) = a x^3 + b x^2 + c x + d  ->  f'(x) = 3a x^2 + 2b x + c
 */
registerSkill({
  id: "polynomial-derivative",
  topic: "analysis",
  label: "Ableitung von Polynomen",
  generate: (): Problem => {
    const a = randNonZero(-4, 4);
    const b = randInt(-5, 5);
    const c = randInt(-7, 7);
    const d = randInt(-9, 9);

    const fTerms = [
      { coeff: a, exp: 3 },
      { coeff: b, exp: 2 },
      { coeff: c, exp: 1 },
      { coeff: d, exp: 0 },
    ].filter((t) => t.coeff !== 0);

    const dfTerms = [
      { coeff: 3 * a, exp: 2 },
      { coeff: 2 * b, exp: 1 },
      { coeff: c, exp: 0 },
    ].filter((t) => t.coeff !== 0);

    const fStr = polyLatex(fTerms);
    const dfStr = dfTerms.length ? polyLatex(dfTerms) : "0";

    const steps = [
      {
        latex: `f(x) = ${fStr}`,
        explanation: "Gegebene Funktion.",
      },
      {
        latex: `f'(x) = 3\\cdot${a}\\,x^{2} ${signed(2 * b)}x ${signed(c)}`,
        explanation:
          "Potenzregel termweise: Exponent als Faktor vorziehen, Exponent um 1 senken. Konstante fällt weg.",
      },
      {
        latex: `f'(x) = ${dfStr}`,
        explanation: "Zusammengefasst.",
      },
    ];

    // Antwortprüfung: normalisiert (Leerzeichen/*, ^ tolerant)
    const normalize = (s: string) =>
      s
        .toLowerCase()
        .replace(/\s+/g, "")
        .replace(/\*/g, "")
        .replace(/\^/g, "")
        .replace(/·/g, "");

    // erwartete Normalform aufbauen, z.B. "3x2-4x+5"
    const expected = normalize(
      dfTerms
        .map((t, i) => {
          const cval = t.coeff;
          const base =
            t.exp === 0
              ? `${Math.abs(cval)}`
              : t.exp === 1
              ? `${Math.abs(cval) === 1 ? "" : Math.abs(cval)}x`
              : `${Math.abs(cval) === 1 ? "" : Math.abs(cval)}x${t.exp}`;
          const sign = cval < 0 ? "-" : i === 0 ? "" : "+";
          return sign + base;
        })
        .join("")
    );

    const polyOrZero = (terms: { coeff: number; exp: number }[]) => {
      const nz = terms.filter((t) => t.coeff !== 0);
      return nz.length ? polyLatex(nz) : "0";
    };
    // Typische Fehler beim Ableiten.
    const distractors = pickDistractors(dfStr, [
      // Exponent als Faktor vorgezogen, aber nicht gesenkt
      polyOrZero([
        { coeff: 3 * a, exp: 3 },
        { coeff: 2 * b, exp: 2 },
        { coeff: c, exp: 1 },
      ]),
      // Konstante d nicht weggefallen (steht als Konstante mit drin)
      polyOrZero([
        { coeff: 3 * a, exp: 2 },
        { coeff: 2 * b, exp: 1 },
        { coeff: c + d, exp: 0 },
      ]),
      // Exponent gesenkt, aber nicht als Faktor vorgezogen
      polyOrZero([
        { coeff: a, exp: 2 },
        { coeff: b, exp: 1 },
        { coeff: c, exp: 0 },
      ]),
    ]);

    return {
      id: uid("polynomial-derivative"),
      skillId: "polynomial-derivative",
      topic: "analysis",
      prompt: "Bilde die Ableitung f'(x):",
      promptLatex: `f(x) = ${fStr}`,
      answer: dfStr,
      steps,
      checkAnswer: (input) => normalize(input) === expected,
      distractors,
    };
  },
});

/**
 * Kettenregel: f(x) = (a x + b)^n  ->  f'(x) = n·a·(a x + b)^{n-1}.
 * Kleine ganzzahlige a, b, n -> "schöne" Werte. Volle Schritt-für-Schritt-
 * Lösung mit äußerer mal innerer Ableitung.
 */
registerSkill({
  id: "chain-rule",
  topic: "analysis",
  label: "Kettenregel ((ax+b)^n)",
  generate: (): Problem => {
    const a = randNonZero(-3, 3);
    const b = randInt(-6, 6);
    const n = randInt(2, 4);

    // Innere Funktion hübsch: "2x + 3", "-x", "x - 5"
    const inner = `${leadingXTerm(a)}${b === 0 ? "" : ` ${signed(b)}`}`.trim();
    const coeff = n * a; // n·a, der zusammengefasste Vorfaktor
    const outerExp = n - 1; // Exponent nach Ableiten

    // (inner)^exp hübsch (Exponent 1 weglassen)
    const power = (exp: number) =>
      `(${inner})${exp === 1 ? "" : `^{${exp}}`}`;

    const promptLatex = `f(x) = ${power(n)}`;
    const answerLatex = `${coeff}${power(outerExp)}`;

    const steps = [
      {
        latex: promptLatex,
        explanation: "Gegebene Funktion.",
      },
      {
        latex: `u = ${inner}, \\quad f = u^{${n}}`,
        explanation:
          "Substituiere die innere Funktion u = ax + b. Damit ist f = u^n.",
      },
      {
        latex: `\\frac{df}{du} = ${n}\\,u^{${outerExp}}, \\quad u' = ${a}`,
        explanation:
          "Äußere Ableitung (Potenzregel) und innere Ableitung u' = a getrennt bilden.",
      },
      {
        latex: `f'(x) = ${n}${power(outerExp)} \\cdot ${a}`,
        explanation: "Kettenregel: äußere Ableitung mal innere Ableitung.",
      },
      {
        latex: `f'(x) = ${answerLatex}`,
        explanation: `Vorfaktor zusammenfassen (${n}\\cdot${a} = ${coeff}).`,
      },
    ];

    // Tolerante Prüfung: Leerzeichen/*/^/· egal, Klammern bleiben.
    const normalize = (s: string) =>
      s
        .toLowerCase()
        .replace(/\s+/g, "")
        .replace(/\*/g, "")
        .replace(/\^/g, "")
        .replace(/[{}]/g, "")
        .replace(/·/g, "");

    const expected = normalize(
      `${coeff}(${inner})${outerExp === 1 ? "" : `^${outerExp}`}`
    );

    return {
      id: uid("chain-rule"),
      skillId: "chain-rule",
      topic: "analysis",
      prompt: "Bilde die Ableitung f'(x) mit der Kettenregel:",
      promptLatex,
      answer: answerLatex,
      steps,
      checkAnswer: (input) => normalize(input) === expected,
    };
  },
});
