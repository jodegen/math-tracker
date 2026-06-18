import { BrowserRouter, Routes, Route } from "react-router-dom";
import "katex/dist/katex.min.css";
import "./App.css";
import { Layout } from "./components/Layout";
import { PracticePage } from "./pages/PracticePage";
import { StatsPage } from "./pages/StatsPage";
import { TopicsPage } from "./pages/TopicsPage";
import { TestsPage } from "./pages/TestsPage";
import { SettingsPage } from "./pages/SettingsPage";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<PracticePage />} />
          <Route path="stats" element={<StatsPage />} />
          <Route path="topics" element={<TopicsPage />} />
          <Route path="tests" element={<TestsPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
