import { useEffect, useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import {
  getAnswerMethod,
  setAnswerMethod as persistAnswerMethod,
} from "../lib/db";
import type { AnswerMethod, SettingsContextValue } from "../lib/types";

// Navigations-Einträge. `end` nur bei "/", damit der Üben-Link nicht bei
// jeder Unterroute aktiv bleibt.
const NAV = [
  { to: "/", label: "Üben", icon: "✎", end: true },
  { to: "/stats", label: "Statistik", icon: "📊", end: false },
  { to: "/topics", label: "Themen", icon: "📚", end: false },
  { to: "/tests", label: "Tests", icon: "📝", end: false },
  { to: "/settings", label: "Einstellungen", icon: "⚙", end: false },
];

export function Layout() {
  // Einstellung einmalig beim App-Start laden und an die Seiten durchreichen.
  const [answerMethod, setMethod] = useState<AnswerMethod>("reveal");

  useEffect(() => {
    getAnswerMethod().then(setMethod);
  }, []);

  const settings: SettingsContextValue = {
    answerMethod,
    setAnswerMethod: async (m) => {
      setMethod(m);
      await persistAnswerMethod(m);
    },
  };

  return (
    <div className="layout">
      <nav className="nav" aria-label="Hauptnavigation">
        {NAV.map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            end={n.end}
            className={({ isActive }) =>
              `nav__link ${isActive ? "nav__link--active" : ""}`
            }
          >
            <span className="nav__icon" aria-hidden="true">
              {n.icon}
            </span>
            <span className="nav__label">{n.label}</span>
          </NavLink>
        ))}
      </nav>

      <main className="app">
        <header className="app__header">
          <div className="brand">
            <span className="brand__mark">∑</span>
            <div>
              <h1 className="brand__title">Mathe-Trainer</h1>
              <p className="brand__sub">Brückenkurs · Spaced Repetition</p>
            </div>
          </div>
        </header>

        <Outlet context={settings} />

        <footer className="app__footer">
          Offline-fähig · Daten bleiben auf deinem Gerät
        </footer>
      </main>
    </div>
  );
}
