import React, { useEffect, useState } from "react";
import CombinedCharts from "./CombinedCharts.jsx";
import CombinedDrawsTable from "./CombinedDrawsTable.jsx";
import CombinedView from "./CombinedView.jsx";
import HomeLatest from "./HomeLatest.jsx";

export default function DashboardView({ period = "active" }) {
  const [windowWidth, setWindowWidth] = useState(window.innerWidth);

  useEffect(() => {
    const onResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const isMobile = windowWidth < 900;
  const isNarrow = windowWidth < 1100;

  return (
    <>
      <HomeLatest period={period} />

      <div
        style={{
          display: "grid",
          gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr",
          gap: isMobile ? 12 : 16,
          marginTop: 16,
          alignItems: "stretch",
        }}
      >
        <div
          style={{
            minWidth: 0,
            overflow: "hidden",
            display: "flex",
            flexDirection: "column",
          }}
        >
          <div style={{ ...cardStyle, padding: isNarrow ? 12 : 20, flex: 1 }}>
            <CombinedView period={period} />
          </div>
        </div>

        <div
          style={{
            minWidth: 0,
            overflow: "hidden",
            display: "flex",
            flexDirection: "column",
          }}
        >
          <div style={{ ...cardStyle, padding: isNarrow ? 12 : 20, flex: 1 }}>
            <CombinedCharts period={period} />
          </div>
        </div>
      </div>

      <div style={{ marginTop: 16, minWidth: 0, overflow: "hidden" }}>
        <div style={{ ...cardStyle, padding: isNarrow ? 12 : 20 }}>
          <CombinedDrawsTable period={period} />
        </div>
      </div>
    </>
  );
}

const cardStyle = {
  border: "1px solid rgba(102, 126, 234, 0.1)",
  borderRadius: 16,
  padding: 20,
  background: "rgba(255, 255, 255, 0.9)",
  boxShadow: "0 4px 20px rgba(102, 126, 234, 0.08)",
  backdropFilter: "blur(10px)",
  transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
  position: "relative",
  overflow: "hidden",
};
