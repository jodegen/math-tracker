import { StatsPanel } from "../components/StatsPanel";
import { TopicAccuracy } from "../components/TopicAccuracy";
import { HistoryPanel } from "../components/HistoryPanel";

export function StatsPage() {
  return (
    <div className="stats-page">
      <h2 className="page__title">Statistik</h2>

      <StatsPanel refreshKey={0} />
      <TopicAccuracy refreshKey={0} />
      <HistoryPanel refreshKey={0} defaultOpen limit={30} />
    </div>
  );
}
