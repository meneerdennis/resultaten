import React, { useEffect, useState } from "react";
import LottoView from "./LottoView.jsx";
import EuroMillionsView from "./EuroMillionsView.jsx";
import EuroMillionsDetail from "./EuroMillionsDetail.jsx";
import LottoDetail from "./LottoDetail.jsx";
import DashboardView from "./DashboardView.jsx";
import CombinedView from "./CombinedView.jsx";
import CombinedCharts from "./CombinedCharts.jsx";
import HistoryView from "./HistoryView.jsx";
import { DrawsProvider } from "./DrawsContext.jsx";

function parseRoute() {
  const hash = window.location.hash.replace(/^#\/?/, "");
  if (!hash) return { section: "home" };
  const [section, part2, part3] = hash.split("/");
  return { section, part2, part3 };
}

export default function App() {
  return (
    <DrawsProvider>
      <AppContent />
    </DrawsProvider>
  );
}

function AppContent() {
  const [route, setRoute] = useState(parseRoute());
  const [windowWidth, setWindowWidth] = useState(window.innerWidth);

  useEffect(() => {
    const onHash = () => setRoute(parseRoute());
    window.addEventListener("hashchange", onHash);

    const onResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener("resize", onResize);

    return () => {
      window.removeEventListener("hashchange", onHash);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  const isHome = route.section === "home" || !route.section;
  const isMobile = windowWidth < 900;

  return (
    <div
      style={{
        fontFamily:
          "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif",
        minHeight: "100vh",
        background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
        padding: isMobile ? 12 : 32,
      }}
    >
      <div
        style={{
          maxWidth: 1400,
          margin: "0 auto",
          background: "rgba(255, 255, 255, 0.95)",
          borderRadius: 24,
          padding: isMobile ? 16 : 32,
          boxShadow: "0 20px 60px rgba(0, 0, 0, 0.1)",
          backdropFilter: "blur(10px)",
          border: "1px solid rgba(255, 255, 255, 0.2)",
        }}
      >
        <h1
          style={{
            margin: "0 0 32px 0",
            fontSize: isMobile ? 24 : 36,
            fontWeight: 700,
            background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            backgroundClip: "text",
            letterSpacing: "-0.02em",
          }}
        >
          Lotto & EuroMillions resultaten
        </h1>

        <nav
          aria-label="Hoofdnavigatie"
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "8px 12px",
            marginBottom: 24,
          }}
        >
          <a
            href="#/"
            aria-current={isHome ? "page" : undefined}
            style={{
              display: "inline-flex",
              alignItems: "center",
              minHeight: isMobile ? 44 : 32,
              padding: isMobile ? "8px 12px" : 0,
              borderRadius: 8,
              fontWeight: isHome ? 700 : 400,
              color: isHome ? "#667eea" : "inherit",
              textDecoration: "none",
            }}
          >
            Dashboard / Resultaten
          </a>
          <a
            href="#/history"
            aria-current={route.section === "history" ? "page" : undefined}
            style={{
              display: "inline-flex",
              alignItems: "center",
              minHeight: isMobile ? 44 : 32,
              padding: isMobile ? "8px 12px" : 0,
              borderRadius: 8,
              fontWeight: route.section === "history" ? 700 : 400,
              color: route.section === "history" ? "#667eea" : "inherit",
              textDecoration: "none",
            }}
          >
            Vroegere resultaten
          </a>
        </nav>

        {/* Startpagina: recentste resultaten + 2 kolommen */}
        {isHome && <DashboardView />}

        {/* Lotto overzicht pagina */}
        {route.section === "lotto" && !route.part2 && <LottoView />}

        {/* Lotto detail pagina */}
        {route.section === "lotto" &&
          route.part2 &&
          route.part2 !== "charts" && <LottoDetail date={route.part2} />}

        {/* EuroMillions overzicht pagina */}
        {route.section === "euromillions" && !route.part2 && (
          <EuroMillionsView />
        )}

        {/* EuroMillions detail pagina */}
        {route.section === "euromillions" &&
          route.part2 &&
          route.part2 !== "charts" && <EuroMillionsDetail date={route.part2} />}

        {/* Combined view pagina */}
        {route.section === "combined" && <CombinedView />}

        {/* Combined charts pagina */}
        {route.section === "combined-charts" && <CombinedCharts />}

        {route.section === "history" && !route.part2 && <HistoryView />}
        {route.section === "history" &&
          route.part2 === "lotto" &&
          route.part3 && (
            <LottoDetail date={route.part3} backHref="#/history" />
          )}
        {route.section === "history" &&
          route.part2 === "euromillions" &&
          route.part3 && (
            <EuroMillionsDetail date={route.part3} backHref="#/history" />
          )}
      </div>
    </div>
  );
}
