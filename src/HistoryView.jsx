import React, { useState } from "react";
import DashboardView from "./DashboardView.jsx";
import { getHistoricalDraws, useDraws } from "./DrawsContext.jsx";

export default function HistoryView() {
  const { lotto, euromillions, loading, error } = useDraws();
  const [year, setYear] = useState("all");

  const years = Array.from(
    new Set(
      [
        ...getHistoricalDraws(lotto, "lotto"),
        ...getHistoricalDraws(euromillions, "euromillions"),
      ].map((draw) => draw.id.slice(0, 4))
    )
  ).sort((a, b) => b.localeCompare(a));

  if (loading) return <div>Historiek laden…</div>;
  if (error) return <div role="alert">{error}</div>;

  return (
    <section>
      <h2>Historiek</h2>
      <p>
        Selecteer een jaar om de historische resultaten in de dashboardweergave
        te bekijken. Historiek heeft geen invloed op de actieve resultaten.
      </p>
      <label>
        Periode{" "}
        <select value={year} onChange={(event) => setYear(event.target.value)}>
          <option value="all">Alle historische jaren</option>
          {years.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </label>
      <div style={{ marginTop: 16 }}>
        <DashboardView period={year === "all" ? "history-all" : year} />
      </div>
    </section>
  );
}
