import { useEffect, useState } from "react";
import { getTopicStats } from "../lib/db";
import { TOPIC_LABELS, type Topic } from "../lib/types";

interface Row {
  topic: Topic;
  total: number;
  correct: number;
  accuracy: number;
}

export function TopicAccuracy({ refreshKey }: { refreshKey: number }) {
  const [rows, setRows] = useState<Row[] | null>(null);

  useEffect(() => {
    getTopicStats().then(setRows);
  }, [refreshKey]);

  if (!rows) return null;

  return (
    <div className="topic-acc">
      <div className="topic-acc__label">Trefferquote pro Thema</div>
      <ul className="topic-acc__list">
        {rows.map((r) => {
          const pct = Math.round(r.accuracy * 100);
          return (
            <li key={r.topic} className="topic-acc__item">
              <span className="topic-acc__name">{TOPIC_LABELS[r.topic]}</span>
              <div className="topic-acc__bar">
                <div
                  className="topic-acc__fill"
                  style={{ width: `${r.total > 0 ? pct : 0}%` }}
                />
              </div>
              <span className="topic-acc__val">
                {r.total > 0 ? `${pct}%` : "–"}
                <span className="topic-acc__count">
                  {" "}
                  ({r.correct}/{r.total})
                </span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
