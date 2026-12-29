// Browser side of saving rankings: who has opted out, this browser's ID, and requests.
// Anything here that touches localStorage throws if the browser blocks it.
import type { RankingResponse } from "../types/api";
import { getCollectionStatus } from "./rankingRounds";

// No semester in this key, so the choice carries over to later semesters.
const OPT_OUT_KEY = "rankingOptOut";
// One random ID per semester, so rankings can't be linked across semesters.
const ID_PREFIX = "rankingBrowserId:";
const ID_KEY = `${ID_PREFIX}${process.env.NEXT_PUBLIC_AY}:${process.env.NEXT_PUBLIC_SEM}`;

const LAST_SAVED_KEY = `rankingLastSaved:${process.env.NEXT_PUBLIC_AY}:${process.env.NEXT_PUBLIC_SEM}`;

const SAVE_DELAY_MS = 10000;
const TIMEOUT_MS = 10000;

export const isOptedOut = () => localStorage.getItem(OPT_OUT_KEY) !== null;

const getIdKeys = () =>
  Object.keys(localStorage).filter((key) => key.startsWith(ID_PREFIX));

// An ID is only removed once its rankings are deleted, so one that is left behind
// after opting out means the deletion still has to be retried.
export const mayHaveSavedRankings = () => getIdKeys().length > 0;

// Requests run one at a time. Otherwise a save still in progress could finish after a
// newer save, or after the user opts out, and bring back what was just deleted.
let queue: Promise<unknown> = Promise.resolve();
const enqueue = <T>(task: () => Promise<T>) => {
  const result = queue.then(task);
  queue = result.catch(() => {});
  return result;
};

const send = async (method: "POST" | "DELETE", body: object) => {
  const res = await fetch("/api/rankings", {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    keepalive: true, // still sent if the user is leaving the page
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const result: RankingResponse = await res.json();
  if (!result.success) throw new Error(result.error);
  return result;
};

export const hasSavedRanking = () => {
  try {
    return localStorage.getItem(LAST_SAVED_KEY) !== null;
  } catch {
    return false;
  }
};

/** Saves the ranking in the background. Never throws or reports a failure. */
const saveRanking = (ranking: string) => {
  enqueue(async () => {
    if (getCollectionStatus().phase !== "open" || isOptedOut()) return;
    if (localStorage.getItem(LAST_SAVED_KEY) === ranking) return;

    let browserId = localStorage.getItem(ID_KEY);
    if (!browserId) {
      if (ranking === "[]") return; // nothing was ever saved, so nothing to remove
      browserId = crypto.randomUUID();
      localStorage.setItem(ID_KEY, browserId);
    }

    const result = await send("POST", {
      browserId,
      ranking: JSON.parse(ranking),
    });
    if (result.data?.saved) localStorage.setItem(LAST_SAVED_KEY, ranking);
  }).catch(() => {});
};

let pendingRanking: string | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;

const savePending = () => {
  clearTimeout(timer);
  if (pendingRanking) saveRanking(pendingRanking);
  pendingRanking = null;
};

/**
 * Saves the ranking once it has stayed the same for a while, or when the user leaves the
 * page. Replaces any ranking still waiting to be saved.
 *
 * @param ranking JSON array of RankedClass. An empty array removes this round's ranking.
 */
export const queueRankingSave = (ranking: string) => {
  clearTimeout(timer);
  pendingRanking = ranking;
  timer = setTimeout(savePending, SAVE_DELAY_MS);
  // Adding the same listener again has no effect.
  window.addEventListener("pagehide", savePending);
};

/** Deletes everything this browser has saved. Rejects if any of it might remain. */
export const deleteSavedRankings = () =>
  enqueue(async () => {
    localStorage.removeItem(LAST_SAVED_KEY);
    for (const key of getIdKeys()) {
      await send("DELETE", { browserId: localStorage.getItem(key) });
      localStorage.removeItem(key);
    }
  });

export const optOut = async () => {
  localStorage.setItem(OPT_OUT_KEY, "true");
  await deleteSavedRankings();
};

export const optIn = () => localStorage.removeItem(OPT_OUT_KEY);
