// Which round a ranking made on /order counts for. Set in .env to when each round opens
// and closes on EduRec, as "start,end" in Singapore time. Each is "YYYY-MM-DD HH:MM:SS",
// or just "YYYY-MM-DD" for the start (0000) or end (2359) of that day. For example:
//   NEXT_PUBLIC_ROUND_1="2027-01-12 09:00:00,2027-01-12 17:00:00"
//
// Students plan ahead, so rankings count for the earliest round that hasn't ended, even
// if it hasn't started. Nothing is saved after the last round, or if no times are set.
//
// The API route uses this to decide the round. The browser only uses it to word the
// notice and to skip pointless requests.

// Written out in full, as Next.js can't fill in NEXT_PUBLIC_ names built at runtime.
const ROUNDS = [
  process.env.NEXT_PUBLIC_ROUND_1,
  process.env.NEXT_PUBLIC_ROUND_2,
];

export type CollectionStatus =
  | { phase: "unscheduled" }
  | { phase: "open"; round: number }
  | { phase: "ended" };

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const DATE_TIME = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/;

const parseTime = (value: string, defaultTime: string) => {
  if (DATE.test(value)) return Date.parse(`${value}T${defaultTime}+08:00`);
  if (DATE_TIME.test(value))
    return Date.parse(`${value.replace(" ", "T")}+08:00`);
  return NaN;
};

const parseRound = (value: string, round: number) => {
  const [start = "", end = "", ...rest] = value.split(",").map((x) => x.trim());
  const startsAt = parseTime(start, "00:00:00");
  const endsAt = parseTime(end, "23:59:59.999");
  if (rest.length || !(startsAt < endsAt)) {
    console.error(`NEXT_PUBLIC_ROUND_${round} is invalid: "${value}"`);
    return null;
  }
  return { round, startsAt, endsAt };
};

// The scheduled rounds, earliest first. Empty if none are set or any is invalid.
export const getRounds = (roundTimes: (string | undefined)[] = ROUNDS) => {
  const rounds = roundTimes.flatMap((value, index) =>
    value ? [parseRound(value, index + 1)] : [],
  );
  // One invalid round stops everything, or its rankings would count for the next one.
  if (rounds.includes(null)) return [];
  return rounds.filter((r) => r !== null).sort((a, b) => a.endsAt - b.endsAt);
};

export const getCollectionStatus = (
  now: Date = new Date(),
  roundTimes: (string | undefined)[] = ROUNDS,
): CollectionStatus => {
  const rounds = getRounds(roundTimes);
  if (!rounds.length) return { phase: "unscheduled" };

  const next = rounds.find((r) => now.getTime() < r.endsAt);
  return next ? { phase: "open", round: next.round } : { phase: "ended" };
};
