// Browser side of saving rankings: who has opted out, this browser's ID, and requests.
// Anything here that touches localStorage throws if the browser blocks it.
import type { RankingResponse } from "../types/api";
import { getCollectionStatus } from "./rankingRounds";

// No semester in this key, so the choice carries over to later semesters.
const OPT_OUT_KEY = "rankingOptOut";
// One random ID per semester, so rankings can't be linked across semesters.
const ID_PREFIX = "rankingBrowserId:";
const ID_KEY = `${ID_PREFIX}${process.env.NEXT_PUBLIC_AY}:${process.env.NEXT_PUBLIC_SEM}`;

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
    keepalive: true, // still sent if the user leaves for EduRec right after copying
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const result: RankingResponse = await res.json();
  if (!result.success) throw new Error(result.error);
  return result;
};

let lastSaved: string | null = null;

/** Saves the ranking in the background. Never throws or reports a failure. */
export const saveRanking = (shareLink: string) => {
  enqueue(async () => {
    const status = getCollectionStatus();
    if (status.phase !== "open" || isOptedOut()) return;
    if (!new URL(shareLink).searchParams.get("share")) return;

    // Includes the round, as an unchanged ranking must be saved again in Round 2.
    const submission = `${status.round}|${shareLink}`;
    if (submission === lastSaved) return;

    let browserId = localStorage.getItem(ID_KEY);
    if (!browserId) {
      browserId = crypto.randomUUID();
      localStorage.setItem(ID_KEY, browserId);
    }

    const result = await send("POST", { browserId, shareLink });
    if (result.data?.saved) lastSaved = submission;
  }).catch(() => {});
};

/** Deletes everything this browser has saved. Rejects if any of it might remain. */
export const deleteSavedRankings = () =>
  enqueue(async () => {
    lastSaved = null;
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
