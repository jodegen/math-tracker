import type { Problem, SolutionStep } from "../types";
import { randInt, registerSkill, numericMatch, pickDistractors } from "./util";

let counter = 0;
const uid = (s: string) => `${s}-${Date.now()}-${counter++}`;

/**
 * 2.3 Potenz- und Wurzelfunktionen (Aufwärmer).
 * Berechnet einen Potenz- oder Wurzelwert mit "schönen" Zahlen.
 */
registerSkill({
  id: "power-root-value",
  topic: "analysis",
  label: "Potenzen & Wurzeln",
  generate: (): Problem => {
    const mode = randInt(0, 2); // 0 Potenz, 1 Quadratwurzel, 2 Kubikwurzel
    let promptLatex: string;
    let value: number;
    let steps: SolutionStep[];

    if (mode === 0) {
      const a = randInt(2, 6);
      const n = randInt(2, 4);
      value = a ** n;
      promptLatex = `${a}^{${n}}`;
      steps = [
        { latex: `${a}^{${n}}`, explanation: "Potenz ausschreiben." },
        {
          latex: `${Array(n).fill(a).join(" \\cdot ")} = ${value}`,
          explanation: `${a} wird ${n}-mal mit sich selbst multipliziert.`,
        },
      ];
    } else if (mode === 1) {
      const r = randInt(2, 12);
      value = r;
      promptLatex = `\\sqrt{${r * r}}`;
      steps = [
        { latex: `\\sqrt{${r * r}}`, explanation: "Welche Zahl im Quadrat ergibt den Radikanden?" },
        { latex: `= ${r}`, explanation: `${r} mal ${r} ist ${r * r}, also ist die Wurzel ${r}.` },
      ];
    } else {
      const r = randInt(2, 5);
      value = r;
      promptLatex = `\\sqrt[3]{${r ** 3}}`;
      steps = [
        { latex: `\\sqrt[3]{${r ** 3}}`, explanation: "Welche Zahl hoch 3 ergibt den Radikanden?" },
        { latex: `= ${r}`, explanation: `${r} hoch 3 ist ${r ** 3}, also ist die dritte Wurzel ${r}.` },
      ];
    }

    const distractors = pickDistractors(`${value}`, [
      `${value + 1}`,
      `${value - 1}`,
      `${value * 2}`,
    ]);

    return {
      id: uid("power-root-value"),
      skillId: "power-root-value",
      topic: "analysis",
      prompt: "Berechne:",
      promptLatex,
      answer: `${value}`,
      steps,
      checkAnswer: (input) => numericMatch(input, value),
      distractors,
    };
  },
});

/**
 * 2.5 Exponential- & Logarithmusfunktionen.
 * Logarithmus zur Basis 2 (ld), 10 (lg) oder e (ln) mit ganzzahligem Ergebnis.
 */
registerSkill({
  id: "logarithm-value",
  topic: "analysis",
  label: "Logarithmen (ld, lg, ln)",
  generate: (): Problem => {
    const k = randInt(1, 5);
    const mode = randInt(0, 2);
    let promptLatex: string;
    let stepLatex: string;

    if (mode === 0) {
      promptLatex = `\\log_{2}(${2 ** k})`;
      stepLatex = `\\log_{2}(2^{${k}}) = ${k}`;
    } else if (mode === 1) {
      promptLatex = `\\log_{10}(${10 ** k})`;
      stepLatex = `\\log_{10}(10^{${k}}) = ${k}`;
    } else {
      promptLatex = `\\ln(e^{${k}})`;
      stepLatex = `\\ln(e^{${k}}) = ${k}`;
    }

    const steps: SolutionStep[] = [
      {
        latex: promptLatex,
        explanation: "Gesucht ist die Hochzahl, mit der die Basis das Argument ergibt.",
      },
      {
        latex: stepLatex,
        explanation: "Regel: Logarithmus der Basis hoch k ergibt k.",
      },
    ];

    const distractors = pickDistractors(`${k}`, [
      `${k + 1}`,
      `${k - 1}`,
      `${k + 2}`,
    ]);

    return {
      id: uid("logarithm-value"),
      skillId: "logarithm-value",
      topic: "analysis",
      prompt: "Berechne den Logarithmus:",
      promptLatex,
      answer: `${k}`,
      steps,
      checkAnswer: (input) => numericMatch(input, k),
      distractors,
    };
  },
});
