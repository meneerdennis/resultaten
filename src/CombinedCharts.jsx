import React, { useEffect, useState } from "react";
import { getPeriodDraws, useDraws } from "./DrawsContext.jsx";
import {
  STAKE_PER_PARTICIPATION,
  getParticipationCounts,
} from "./participations.js";
import ChartCard from "./ChartCard.jsx";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
  ReferenceArea,
  ReferenceLine,
} from "recharts";

function euroFmt(v) {
  return (v ?? 0).toLocaleString(undefined, {
    style: "currency",
    currency: "EUR",
  });
}

function formatChartLabel(label) {
  if (label == null) return "";
  const value = String(label);
  const match = value.match(/^(\d{4})-(\d{2})(?:-(\d{2}))?$/);
  if (match) {
    const date = new Date(Number(match[1]), Number(match[2]) - 1, 1);
    return date.toLocaleDateString("nl-BE", {
      month: "short",
      year: "numeric",
    });
  }
  return value;
}

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div
      style={{
        background: "#fff",
        border: "1px solid rgba(102, 126, 234, 0.25)",
        borderRadius: 8,
        padding: "10px 12px",
        boxShadow: "0 4px 16px rgba(0, 0, 0, 0.12)",
        fontSize: 13,
        minWidth: 200,
      }}
    >
      <div style={{ fontWeight: 700, marginBottom: 6 }}>
        {formatChartLabel(label)}
      </div>
      {payload.map((entry) => (
        <div
          key={entry.dataKey}
          style={{
            display: "flex",
            justifyContent: "space-between",
            gap: 16,
          }}
        >
          <span>{entry.name}</span>
          <strong>{euroFmt(entry.value)}</strong>
        </div>
      ))}
    </div>
  );
}

export default function CombinedCharts({ period = "active" }) {
  const { lotto, euromillions, loading: drawsLoading, error } = useDraws();
  const [combinedData, setCombinedData] = useState([]);
  const [monthCombinedData, setMonthCombinedData] = useState([]);
  const [monthTicks, setMonthTicks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [includeCosts, setIncludeCosts] = useState(false);
  const metricLabel = includeCosts ? "Netto winst" : "Winst";

  useEffect(() => {
    if (drawsLoading) return;
    setLoading(true);

    (async () => {
      try {
        const lottoRows = getPeriodDraws(lotto, "lotto", period).map((draw) => ({
          ...draw,
          type: "lotto",
        }));
        const euromillionsRows = getPeriodDraws(
          euromillions,
          "euromillions",
          period
        ).map((draw) => ({
          ...draw,
          type: "euromillions",
        }));

        if (!lottoRows.length && !euromillionsRows.length) {
          setCombinedData([]);
          setMonthCombinedData([]);
          setMonthTicks([]);
          setLoading(false);
          return;
        }

        // Keep the entire reset period in the charts, including across years.
        lottoRows.sort((a, b) => a.id.localeCompare(b.id));
        euromillionsRows.sort((a, b) => a.id.localeCompare(b.id));

        let lottoCounts = new Map();
        let euroCounts = new Map();

        if (includeCosts) {
          [lottoCounts, euroCounts] = await Promise.all([
            getParticipationCounts(lottoRows, "lotto"),
            getParticipationCounts(euromillionsRows, "euromillions"),
          ]);
        }

        // Process lotto data
        const lottoCum = [];
        const lottoTicks = [];
        let lastMonth = "";
        let lottoRunning = 0;

        for (const r of lottoRows) {
          const win = Number(r.total_win || 0);
          const cost = includeCosts
            ? (lottoCounts.get(r.id) || 0) * STAKE_PER_PARTICIPATION.lotto
            : 0;
          lottoRunning += win - cost;

          const monthKey = r.id.slice(0, 7);
          if (monthKey !== lastMonth) {
            lottoTicks.push(r.id);
            lastMonth = monthKey;
          }

          lottoCum.push({
            date: r.id,
            lotto_net_cum: lottoRunning,
          });
        }

        // Process euromillions data
        const euroCum = [];
        let euroRunning = 0;

        for (const r of euromillionsRows) {
          const win = Number(r.total_win || 0);
          const cost = includeCosts
            ? (euroCounts.get(r.id) || 0) * STAKE_PER_PARTICIPATION.euromillions
            : 0;
          euroRunning += win - cost;

          euroCum.push({
            date: r.id,
            euro_net_cum: euroRunning,
          });
        }

        // Combine cumulative data for line chart
        const combinedCum = [];
        const lottoCumMap = new Map(
          lottoCum.map((item) => [item.date, item.lotto_net_cum])
        );
        const euroCumMap = new Map(
          euroCum.map((item) => [item.date, item.euro_net_cum])
        );

        // Get all unique dates
        const allDates = new Set([...lottoCumMap.keys(), ...euroCumMap.keys()]);
        const sortedDates = Array.from(allDates).sort();

        // Process combined cumulative data maintaining proper cumulative flow
        let runningLotto = 0;
        let runningEuro = 0;

        for (const date of sortedDates) {
          const lottoValue = lottoCumMap.get(date);
          const euroValue = euroCumMap.get(date);

          // Only update running totals if there's actual data for this date
          if (lottoValue !== undefined) {
            runningLotto = lottoValue;
          }
          if (euroValue !== undefined) {
            runningEuro = euroValue;
          }

          combinedCum.push({
            date,
            lotto_net: runningLotto,
            euro_net: runningEuro,
            total_net: runningLotto + runningEuro,
          });
        }

        // Process monthly data for bar chart
        const lottoByMonth = new Map();
        for (const r of lottoRows) {
          const key = r.id.slice(0, 7);
          const cost = includeCosts
            ? (lottoCounts.get(r.id) || 0) * STAKE_PER_PARTICIPATION.lotto
            : 0;
          const net = Number(r.total_win || 0) - cost;
          lottoByMonth.set(key, (lottoByMonth.get(key) || 0) + net);
        }

        const euroByMonth = new Map();
        for (const r of euromillionsRows) {
          const key = r.id.slice(0, 7);
          const cost = includeCosts
            ? (euroCounts.get(r.id) || 0) *
              STAKE_PER_PARTICIPATION.euromillions
            : 0;
          const net = Number(r.total_win || 0) - cost;
          euroByMonth.set(key, (euroByMonth.get(key) || 0) + net);
        }

        // Combine monthly data
        const allMonths = new Set([
          ...lottoByMonth.keys(),
          ...euroByMonth.keys(),
        ]);
        const sortedMonths = Array.from(allMonths).sort();

        const monthData = sortedMonths.map((month) => ({
          month,
          lotto_net: lottoByMonth.get(month) || 0,
          euro_net: euroByMonth.get(month) || 0,
          total_net:
            (lottoByMonth.get(month) || 0) + (euroByMonth.get(month) || 0),
        }));

        setCombinedData(combinedCum);
        setMonthCombinedData(monthData);
        setMonthTicks(lottoTicks); // Use lotto ticks as reference
        setLoading(false);
      } catch (error) {
        console.error("Error fetching data:", error);
        setLoading(false);
      }
    })();
  }, [drawsLoading, euromillions, lotto, period, includeCosts]);

  if (loading) return <div>Grafieken laden…</div>;
  if (error) return <div role="alert">{error}</div>;

  const netBounds = (() => {
    if (!includeCosts || !combinedData.length) return null;

    const values = combinedData.flatMap((d) => [
      d.lotto_net,
      d.euro_net,
      d.total_net,
    ]);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const lower = Math.min(min, 0);
    const pad = Math.max((max - lower) * 0.05, 1);

    return {
      x1: combinedData[0].date,
      x2: combinedData[combinedData.length - 1].date,
      y1: lower - pad,
      y2: 0,
    };
  })();

  const monthBounds = (() => {
    if (!includeCosts || !monthCombinedData.length) return null;

    const values = monthCombinedData.flatMap((d) => [
      d.lotto_net,
      d.euro_net,
      d.total_net,
    ]);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const lower = Math.min(min, 0);
    const pad = Math.max((max - lower) * 0.05, 1);

    return {
      x1: monthCombinedData[0].month,
      x2: monthCombinedData[monthCombinedData.length - 1].month,
      y1: lower - pad,
      y2: 0,
    };
  })();

  const tabStyle = (active) => ({
    flex: "1 1 180px",
    padding: "10px 12px",
    border: `1px solid ${active ? "#667eea" : "#d0d0d0"}`,
    borderRadius: 8,
    background: active ? "rgba(102, 126, 234, 0.12)" : "#fff",
    color: active ? "#667eea" : "#333",
    fontWeight: active ? 700 : 500,
    cursor: "pointer",
    fontSize: 14,
  });

  return (
    <div>
      <div
        role="group"
        aria-label="Grafiek opties"
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 8,
          marginBottom: 12,
        }}
      >
        <button
          type="button"
          aria-pressed={!includeCosts}
          onClick={() => setIncludeCosts(false)}
          style={tabStyle(!includeCosts)}
        >
          Winst
        </button>
        <button
          type="button"
          aria-pressed={includeCosts}
          onClick={() => setIncludeCosts(true)}
          style={tabStyle(includeCosts)}
        >
          Netto winst (met kosten)
        </button>
      </div>
      <ChartCard
        title={
          period === "active"
            ? `${metricLabel} sinds de start van de actieve periode`
            : `${metricLabel} in de geselecteerde historische periode`
        }
      >
        <ResponsiveContainer>
          <LineChart data={combinedData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis
              dataKey="date"
              ticks={monthTicks}
              tickFormatter={(d) => {
                const dt = new Date(d);
                return dt.toLocaleDateString("nl-BE", { month: "short" });
              }}
            />
            <YAxis />
            {includeCosts && netBounds && (
            <>
              <ReferenceArea
                x1={netBounds.x1}
                x2={netBounds.x2}
                y1={netBounds.y1}
                y2={netBounds.y2}
                fill="#f44336"
                fillOpacity={0.3}
                stroke="none"
                ifOverflow="hidden" pointerEvents="none"
              />
              <ReferenceLine y={0} stroke="#f44336" strokeWidth={2} pointerEvents="none" />
            </>
          )}
          <Tooltip content={<ChartTooltip />} />
          <Line
            type="monotone"
            dataKey="lotto_net"
            stroke="#f44336"
            strokeWidth={2}
            dot={false}
            name={`${includeCosts ? "Lotto Netto" : "Lotto"}`}
          />
          <Line
            type="monotone"
            dataKey="euro_net"
            stroke="#2196f3"
            strokeWidth={2}
            dot={false}
            name={`${includeCosts ? "EuroMillions Netto" : "EuroMillions"}`}
          />
          <Line
            type="monotone"
            dataKey="total_net"
            stroke="#00ff15ff"
            strokeWidth={3}
            dot={false}
            name={`${includeCosts ? "Totaal Netto" : "Totaal"}`}
            strokeDasharray="5 5"
          />
        </LineChart>
        </ResponsiveContainer>
      </ChartCard>

      {includeCosts && (
        <div
          style={{
            marginBottom: "12px",
            padding: "10px 12px",
            background: "rgba(102, 126, 234, 0.06)",
            borderRadius: "8px",
            fontSize: "13px",
            color: "#333",
          }}
        >
          Netto = winst minus kosten: €1,50 per Lotto-deelname en €2,50 per
          EuroMillions-deelname.
        </div>
      )}

      <div style={{ marginBottom: "8px", fontWeight: "600" }}>Legenda:</div>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "16px",
          marginBottom: "16px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
<div
              style={{ width: "20px", height: "3px", background: "#f44336" }}
            ></div>
            <span>{includeCosts ? "Lotto Netto" : "Lotto"}</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <div
              style={{ width: "20px", height: "3px", background: "#2196f3" }}
            ></div>
            <span>{includeCosts ? "EuroMillions Netto" : "EuroMillions"}</span>
          </div>
        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <div
            style={{
              width: "20px",
              height: "3px",
              background: "#00ff15ff",
              borderStyle: "dashed",
              borderWidth: "1px",
            }}
          ></div>
          <span>{includeCosts ? "Totaal Netto" : "Totaal"}</span>
        </div>
      </div>

      <ChartCard title={`${includeCosts ? "Netto " : ""}winst per maand`}>
        <ResponsiveContainer>
          <BarChart data={monthCombinedData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis
              dataKey="month"
              tickFormatter={(m) => {
                const d = new Date(m + "-01");
                return d.toLocaleDateString("nl-BE", { month: "short" });
              }}
            />
            <YAxis />
            {includeCosts && monthBounds && (
              <>
                <ReferenceArea
                  x1={monthBounds.x1}
                  x2={monthBounds.x2}
                  y1={monthBounds.y1}
                  y2={monthBounds.y2}
                  fill="#f44336"
                  fillOpacity={0.3}
                  stroke="none"
                  ifOverflow="hidden" pointerEvents="none"
                />
                <ReferenceLine y={0} stroke="#f44336" strokeWidth={2} pointerEvents="none" />
              </>
            )}
            <Tooltip content={<ChartTooltip />} />
            <Bar
              dataKey="lotto_net"
              name={includeCosts ? "Lotto Netto" : "Lotto"}
              fill="#f44336"
            />
            <Bar
              dataKey="euro_net"
              name={includeCosts ? "EuroMillions Netto" : "EuroMillions"}
              fill="#2196f3"
            />
            <Bar
              dataKey="total_net"
              name={includeCosts ? "Totaal Netto" : "Totaal"}
              fill="#00ff15ff"
            />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <div
        style={{
          marginTop: "16px",
          padding: "12px",
          background: "rgba(102, 126, 234, 0.05)",
          borderRadius: "8px",
          fontSize: "14px",
        }}
      >
        <div style={{ marginBottom: "8px", fontWeight: "600" }}>Legenda:</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "16px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <div
              style={{ width: "20px", height: "3px", background: "#f44336" }}
            ></div>
<span>{includeCosts ? "Lotto Netto" : "Lotto"}</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <div
              style={{ width: "20px", height: "3px", background: "#2196f3" }}
            ></div>
            <span>{includeCosts ? "EuroMillions Netto" : "EuroMillions"}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
