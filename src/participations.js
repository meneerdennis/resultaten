import { collection, getDocs } from "firebase/firestore";
import { db } from "./firebase";

export const STAKE_PER_PARTICIPATION = {
  lotto: 1.5,
  euromillions: 2.5,
};

const countCache = new Map();

async function mapWithConcurrency(items, limit, mapper) {
  const results = new Array(items.length);
  let nextIndex = 0;

  const worker = async () => {
    while (true) {
      const index = nextIndex++;
      if (index >= items.length) return;
      results[index] = await mapper(items[index], index);
    }
  };

  const workerCount = Math.min(limit, items.length);
  await Promise.all(Array.from({ length: workerCount }, worker));
  return results;
}

export async function getParticipationCounts(draws, type) {
  const cacheKey = `${type}:${draws.map((draw) => draw.id).join("|")}`;
  if (countCache.has(cacheKey)) return countCache.get(cacheKey);

  const counts = new Map();

  await mapWithConcurrency(draws, 6, async (draw) => {
    const snapshot = await getDocs(
      collection(db, `${type}_draws`, draw.id, "tickets")
    );
    counts.set(draw.id, snapshot.size);
  });

  countCache.set(cacheKey, counts);
  return counts;
}

export function getParticipationCost(type, count) {
  return count * STAKE_PER_PARTICIPATION[type];
}

export function getNetProfit(type, win, count) {
  return Number(win || 0) - getParticipationCost(type, count);
}