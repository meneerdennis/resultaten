jest.mock("./firebase", () => ({ db: {} }));

import {
  getActiveDraws,
  getHistoricalDraws,
  getPeriodDraws,
} from "./DrawsContext.jsx";

const draws = [
  { id: "2026-12-28" },
  { id: "2026-12-29" },
  { id: "2026-12-30" },
  { id: "2027-01-01" },
];

test("Lotto active results include the start date and exclude earlier draws", () => {
  expect(getActiveDraws(draws, "lotto").map((draw) => draw.id)).toEqual([
    "2026-12-30",
    "2027-01-01",
  ]);
  expect(getHistoricalDraws(draws, "lotto").map((draw) => draw.id)).toEqual([
    "2026-12-28",
    "2026-12-29",
  ]);
});

test("EuroMillions active results include the start date and exclude earlier draws", () => {
  expect(
    getActiveDraws(draws, "euromillions").map((draw) => draw.id)
  ).toEqual(["2026-12-29", "2026-12-30", "2027-01-01"]);
  expect(
    getHistoricalDraws(draws, "euromillions").map((draw) => draw.id)
  ).toEqual(["2026-12-28"]);
});

test("historical dashboard periods never include active draws", () => {
  expect(getPeriodDraws(draws, "lotto", "2026").map((draw) => draw.id)).toEqual([
    "2026-12-28",
    "2026-12-29",
  ]);
  expect(
    getPeriodDraws(draws, "euromillions", "history-all").map(
      (draw) => draw.id
    )
  ).toEqual(["2026-12-28"]);
});
