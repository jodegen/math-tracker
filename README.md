# Mathe-Trainer 📐

Spaced-Repetition-Mathetraining (Brückenkurs) als PWA. Läuft offline, Daten bleiben lokal im Browser (IndexedDB).

## Features
- **Aufgaben-Generator** – erzeugt unendlich viele Aufgaben mit "schönen" Zahlen
- **Spaced Repetition** – SM-2-Algorithmus wie bei Anki (Bewertung: Nochmal/Schwer/Gut/Einfach)
- **Schritt-für-Schritt-Lösungen** – mit LaTeX-Rendering (KaTeX)
- **Stats** – Streak, Trefferquote, 14-Tage-Aktivität
- **PWA** – installierbar, offline-fähig

## Aktuelle Aufgabentypen
| Thema | Skill | Status |
|-------|-------|--------|
| Algebra | Lineare Gleichungen (3.1) | ✅ voll inkl. Schritte |
| Algebra | Quadratische Gl. – pq-Formel (3.2) | ✅ voll inkl. Schritte |
| Algebra | Linearfaktorzerlegung (3.2) | ✅ voll inkl. Schritte |
| Algebra | Polynomgleichungen höherer Ordnung (3.3) | ✅ ausklammern + biquadratisch |
| Algebra | Wurzelgleichungen (3.4) | ✅ voll inkl. Schritte |
| Algebra | Exponentialgleichungen – Logarithmieren (3.4) | ✅ voll inkl. Schritte |
| Algebra | Ungleichungen – Vorzeichenwechsel (3.5) | ✅ voll inkl. Schritte |
| Analysis | Potenzen & Wurzeln (2.3) | ✅ voll inkl. Schritte |
| Analysis | Logarithmen ld/lg/ln (2.5) | ✅ voll inkl. Schritte |
| Analysis | Polynom-Ableitung | ✅ voll inkl. Schritte |
| Analysis | Kettenregel | ✅ voll inkl. Schritte |
| Lineare Algebra | 2×2-Determinante | ✅ voll inkl. Schritte |
| Lineare Algebra | Lineares Gleichungssystem (2×2) | ✅ voll inkl. Schritte |

## Start
```bash
npm install
npm run dev      # Dev-Server
npm run build    # Production-Build (inkl. Service Worker)
npm run preview  # Build lokal testen
```

## Neuen Aufgabentyp hinzufügen
1. In `src/lib/generators/` (z.B. `algebra.ts`) `registerSkill({...})` aufrufen
2. `generate()` muss ein `Problem` zurückgeben: `promptLatex`, `answer`, `steps[]`, `checkAnswer()`
3. Falls neue Datei: in `src/lib/generators/index.ts` importieren
4. Fertig – der Skill taucht automatisch im passenden Themen-Filter auf

## Architektur
```
src/
  lib/
    types.ts          # zentrale Typen
    srs.ts            # SM-2 Algorithmus (reine Funktionen)
    db.ts             # Dexie/IndexedDB + Stats
    generators/
      util.ts         # Registry + Helfer (randInt, numericMatch, ...)
      algebra.ts      # lineare + quadratische Gleichungen
      analysis.ts     # Ableitungen
      linalg.ts       # Determinanten
      index.ts        # registriert alle Skills
  hooks/
    usePractice.ts    # wählt fällige Skills, serviert Aufgaben
  components/
    PracticeCard.tsx  # Übungs-UI
    StatsPanel.tsx    # Dashboard
  App.tsx
```

## Nächste Ausbauschritte (Ideen)
- Mehr Generatoren: Bruchrechnung, Logarithmen, Kettenregel, Gauß-Verfahren, Vektoren
- Claude API für "erklär mir den Schritt nochmal anders"
- Spring-Boot-Backend für Geräte-Sync (statt nur IndexedDB)
- Aufgaben-Historie / falsch beantwortete gezielt wiederholen
