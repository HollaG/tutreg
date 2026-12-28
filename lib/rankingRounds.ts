// When rankings exported from /order are saved, and which round they count for.
//
// The API route uses this to decide the round. The browser only uses it to word the
// notice and to skip pointless requests; the server never trusts the browser's round.

export type RankingSchedule = {
  // The semester these dates belong to. If the site is configured for another
  // semester, nothing is saved, so rankings can't be filed under the wrong one.
  ay: string;
  sem: string;
  // ISO strings with an explicit +08:00 offset, e.g. "2027-01-31T12:00:00+08:00".
  // Nothing is saved until all three are set.
  collectionStart: string | null;
  round1End: string | null;
  round2End: string | null;
};

// Round 1 is open 12 Jan 0900-1700 and Round 2 is open 14 Jan 0900-1700. Saving starts
// earlier, as students plan their rankings before Round 1 opens. Rankings
// copied between the two count for Round 2. Update these each semester:
// https://www.nus.edu.sg/coursereg/docs/UGCPE_CourseRegSchedule.pdf
export const RANKING_SCHEDULE: RankingSchedule = {
  ay: "2026-2027",
  sem: "2",
  collectionStart: "2027-01-01T00:00:00+08:00",
  round1End: "2027-01-12T17:00:00+08:00",
  round2End: "2027-01-14T17:00:00+08:00",
};

export type CollectionStatus =
  | { phase: "unscheduled" }
  | { phase: "upcoming"; startsAt: Date }
  | { phase: "open"; round: 1 | 2 }
  | { phase: "ended" };

const SGT_TIMESTAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?\+08:00$/;

const parseTime = (value: string | null) =>
  value && SGT_TIMESTAMP.test(value) ? Date.parse(value) : NaN;

// Each boundary belongs to the period that it starts.
export const getCollectionStatus = (
  now: Date = new Date(),
  schedule: RankingSchedule = RANKING_SCHEDULE,
): CollectionStatus => {
  const start = parseTime(schedule.collectionStart);
  const round1End = parseTime(schedule.round1End);
  const round2End = parseTime(schedule.round2End);

  // Also false when any of the dates is missing or invalid (NaN).
  const isValid = start < round1End && round1End < round2End;
  if (
    !isValid ||
    schedule.ay !== process.env.NEXT_PUBLIC_AY ||
    schedule.sem !== process.env.NEXT_PUBLIC_SEM
  ) {
    return { phase: "unscheduled" };
  }

  const time = now.getTime();
  if (time < start) return { phase: "upcoming", startsAt: new Date(start) };
  if (time < round1End) return { phase: "open", round: 1 };
  if (time < round2End) return { phase: "open", round: 2 };
  return { phase: "ended" };
};
