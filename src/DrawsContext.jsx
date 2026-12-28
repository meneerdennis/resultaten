import React, { createContext, useContext, useEffect, useState } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "./firebase";

export const ACTIVE_FROM = {
  lotto: "2026-12-30",
  euromillions: "2026-12-29",
};

const DrawsContext = createContext({
  lotto: [],
  euromillions: [],
  loading: true,
  error: null,
});

export function DrawsProvider({ children }) {
  const [draws, setDraws] = useState({
    lotto: [],
    euromillions: [],
    loaded: { lotto: false, euromillions: false },
    error: null,
  });

  useEffect(() => {
    const unsubscribe = ["lotto", "euromillions"].map((type) => {
      const collectionName =
        type === "lotto" ? "lotto_draws" : "euromillions_draws";

      return onSnapshot(
        collection(db, collectionName),
        (snapshot) => {
          const rows = snapshot.docs.map((drawDoc) => ({
            ...drawDoc.data(),
            id: drawDoc.id,
          }));
          setDraws((current) => ({
            ...current,
            [type]: rows,
            loaded: { ...current.loaded, [type]: true },
          }));
        },
        (error) => {
          console.error(`Error loading ${collectionName}:`, error);
          setDraws((current) => ({
            ...current,
            loaded: { ...current.loaded, [type]: true },
            error: "De trekkingen konden niet worden geladen.",
          }));
        }
      );
    });

    return () => unsubscribe.forEach((stop) => stop());
  }, []);

  return (
    <DrawsContext.Provider
      value={{
        lotto: draws.lotto,
        euromillions: draws.euromillions,
        loading: !draws.loaded.lotto || !draws.loaded.euromillions,
        error: draws.error,
      }}
    >
      {children}
    </DrawsContext.Provider>
  );
}

export function useDraws() {
  return useContext(DrawsContext);
}

export function getActiveDraws(draws, type) {
  return draws.filter((draw) => draw.id >= ACTIVE_FROM[type]);
}

export function getHistoricalDraws(draws, type) {
  return draws.filter((draw) => draw.id < ACTIVE_FROM[type]);
}

export function getPeriodDraws(draws, type, period = "active") {
  if (period === "history-all") return getHistoricalDraws(draws, type);
  if (/^\d{4}$/.test(period)) {
    return getHistoricalDraws(draws, type).filter((draw) =>
      draw.id.startsWith(period)
    );
  }
  return getActiveDraws(draws, type);
}
