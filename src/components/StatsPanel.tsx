import { useEffect, useState } from "react";
import { getStats } from "../lib/db";

interface StatsData {
  total: number;
  correct: number;
  accuracy: number;
  streak: number;
  perDay: { date: string; count: number }[];
}

export function StatsPanel({ refreshKey }: { refreshKey: number }) {
  const [stats, setStats] = useState<StatsData | null>(null);

  useEffect(() => {
    getStats().then(setStats);
  }, [refreshKey]);

  if (!stats) return null;

  const maxCount = Math.max(1, ...stats.perDay.map((d) => d.count));

  return (
    <div className="stats">
      <div className="stat-tiles">
        <Tile label="Tage-Streak" value={`${stats.streak}`} accent="amber" suffix="🔥" />
        <Tile label="Aufgaben gesamt" value={`${stats.total}`} />
        <Tile
          label="Trefferquote"
          value={`${Math.round(stats.accuracy * 100)}%`}
          accent="green"
        />
      </div>

      <div className="sparkline">
        <div className="sparkline__label">Letzte 14 Tage</div>
        <div className="sparkline__bars">
          {stats.perDay.map((d) => (
            <div className="sparkline__col" key={d.date} title={`${d.date}: ${d.count}`}>
              <div
                className="sparkline__bar"
                style={{ height: `${(d.count / maxCount) * 100}%` }}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Tile({
  label,
  value,
  accent,
  suffix,
}: {
  label: string;
  value: string;
  accent?: "amber" | "green";
  suffix?: string;
}) {
  return (
    <div className="tile">
      <div className={`tile__value ${accent ? `tile__value--${accent}` : ""}`}>
        {value}
        {suffix && <span className="tile__suffix">{suffix}</span>}
      </div>
      <div className="tile__label">{label}</div>
    </div>
  );
}
