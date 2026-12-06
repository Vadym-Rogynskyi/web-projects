import { useEffect, useState } from "react";
import { DailyFact, OceanHero, OceanQuiz, OceanTour, SiteFooter, SiteHeader, Sources } from "./components/OceanSections";
import { getDailyFactIndex, getTodayKey, type OceanContent } from "./content";

export default function App() {
  const [content, setContent] = useState<OceanContent | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [dayKey, setDayKey] = useState(() => getTodayKey());

  useEffect(() => {
    const controller = new AbortController();
    fetch("/data/ocean-content.json", { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`Content request failed: ${response.status}`);
        return response.json() as Promise<OceanContent>;
      })
      .then(setContent)
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setLoadError(true);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    let timeoutId = 0;
    const updateAtMidnight = () => {
      const now = new Date();
      const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1);
      timeoutId = window.setTimeout(() => {
        setDayKey(getTodayKey());
        updateAtMidnight();
      }, midnight.getTime() - now.getTime());
    };
    updateAtMidnight();
    return () => window.clearTimeout(timeoutId);
  }, []);

  if (!content) {
    return (
      <main className="loading-screen" aria-live="polite">
        <img src="/ocean-mark.svg" alt="" width="48" height="48" />
        <p>{loadError ? "The expedition notes could not be loaded. Please refresh to try again." : "Preparing the descent…"}</p>
      </main>
    );
  }

  const factIndex = getDailyFactIndex(dayKey, content.dailyFacts.length);
  const todayFact = content.dailyFacts[factIndex];

  return (
    <main>
      <SiteHeader />
      <OceanHero zones={content.zones} />
      <OceanTour zones={content.zones} sources={content.sources} />
      {todayFact && <DailyFact fact={todayFact} sources={content.sources} dayKey={dayKey} />}
      <OceanQuiz questions={content.quiz} sources={content.sources} />
      <Sources sources={content.sources} />
      <SiteFooter contact={content.contact} />
    </main>
  );
}
