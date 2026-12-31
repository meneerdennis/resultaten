import React, { useEffect, useState } from "react";
import { getActiveDraws, useDraws } from "./DrawsContext.jsx";
import {
  getParticipationCounts,
  getNetProfit,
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
} from "recharts";

function euroFmt(v) {
  return (v ?? 0).toLocaleString(undefined, {
    style: "currency",
    currency: "EUR",
  });
}

export default function LottoCharts() {
  const { lotto, loading: drawsLoading, error } = useDraws();
  const [cumData, setCumData] = useState([]);
  const [monthData, setMonthData] = useState([]);
  const [monthTicks, setMonthTicks] = useState([]); // enkel 1 tick per maand
  const [year, setYear] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (drawsLoading) return;

    (async () => {
      const rows = getActiveDraws(lotto, "lotto");
      if (!rows.length) {
        setCumData([]);
        setMonthData([]);
        setMonthTicks([]);
        setYear("vanaf 30-12-2026");
        setLoading(false);
        return;
      }
      rows.sort((a, b) => a.id.localeCompare(b.id));
      setYear("vanaf 30-12-2026");

      const counts = await getParticipationCounts(rows, "lotto");

      // 3) cumulatieve netto winst + maandticks bepalen
      let running = 0;
      const cum = [];
      const ticks = [];
      let lastMonth = "";

      for (const r of rows) {
        const net = getNetProfit(
          "lotto",
          r.total_win,
          counts.get(r.id) || 0
        );
        running += net;

        const monthKey = r.id.slice(0, 7); // "YYYY-MM"
        if (monthKey !== lastMonth) {
          ticks.push(r.id); // eerste dag van de maand als tick
          lastMonth = monthKey;
        }

        cum.push({ date: r.id, cum_net: running });
      }

      // 4) netto winst per maand (YYYY-MM)
      const byMonth = new Map();
      for (const r of rows) {
        const key = r.id.slice(0, 7);
        const net = getNetProfit(
          "lotto",
          r.total_win,
          counts.get(r.id) || 0
        );
        byMonth.set(key, (byMonth.get(key) || 0) + net);
      }
      const months = Array.from(byMonth.entries())
        .map(([month, net]) => ({ month, net }))
        .sort((a, b) => a.month.localeCompare(b.month));

      setCumData(cum);
      setMonthData(months);
      setMonthTicks(ticks);
      setLoading(false);
    })();
  }, [drawsLoading, lotto]);

  if (loading) return <div>Grafieken laden…</div>;
  if (error) return <div role="alert">{error}</div>;

  return (
    <div>
      <h2 style={{ marginBottom: 8 }}>Lotto – Grafieken ({year})</h2>

      <ChartCard title="Cumulatieve netto winst doorheen het jaar">
        <ResponsiveContainer>
          <LineChart data={cumData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis
              dataKey="date"
              ticks={monthTicks}
              tickFormatter={(d) => {
                const dt = new Date(d); // "YYYY-MM-DD"
                return dt.toLocaleDateString("nl-BE", { month: "short" });
              }}
            />
            <YAxis />
            <Tooltip formatter={(v) => euroFmt(v)} />
            <Line
              type="monotone"
              dataKey="cum_net"
              stroke="#0ea5e9"
              dot={false}
              name="Lotto Netto Cumulatief"
            />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>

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
        Netto = winst minus kosten: €1,50 per Lotto-deelname.
      </div>

      <ChartCard title="Netto winst per maand">
        <ResponsiveContainer>
          <BarChart data={monthData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis
              dataKey="month"
              tickFormatter={(m) => {
                const d = new Date(m + "-01"); // "YYYY-MM-01"
                return d.toLocaleDateString("nl-BE", { month: "short" });
              }}
            />
            <YAxis />
            <Tooltip formatter={(v) => euroFmt(v)} />
            <Bar dataKey="net" name="Maandnetto" fill="#10b981" />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  );
}
