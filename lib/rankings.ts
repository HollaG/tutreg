import type { ClassDemand } from "../types/api";
import { canBeBidFor } from "./functions";

// NUS allows at most 20 choices per round.
export const MAX_CHOICES = 20;
const MAX_RANKED = 500;

// Same names and values as the classlist table, e.g. "Laboratory" rather than "LAB".
export type RankedClass = {
  moduleCode: string;
  lessonType: string;
  classNo: string;
};

export type RankingChoice = RankedClass & {
  rank: number; // position across all courses, starting at 1
};

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export const isUuid = (value: unknown): value is string =>
  typeof value === "string" && UUID.test(value);

const MODULE_CODE = /^[A-Z0-9]{2,20}$/;
const LESSON_TYPE = /^[A-Za-z0-9 &/()-]{1,50}$/;
const CLASS_NO = /^[A-Za-z0-9-]{1,20}$/;

const matches = (pattern: RegExp, value: unknown): value is string =>
  typeof value === "string" && pattern.test(value);

const classKey = ({ moduleCode, lessonType, classNo }: RankedClass) =>
  `${moduleCode}:${lessonType}:${classNo}`;

/**
 * Checks a ranking sent by the browser, keeping its order and removing duplicates.
 *
 * @returns null if it is empty or malformed. One bad class rejects the whole ranking, as
 * dropping it would shift the rank of every class after it.
 */
export const parseRanking = (ranking: unknown): RankedClass[] | null => {
  if (!Array.isArray(ranking) || !ranking.length || ranking.length > MAX_RANKED)
    return null;

  const classes = new Map<string, RankedClass>();
  for (const item of ranking) {
    const { moduleCode, lessonType, classNo } = item ?? {};
    if (
      !matches(MODULE_CODE, moduleCode) ||
      !matches(LESSON_TYPE, lessonType) ||
      !matches(CLASS_NO, classNo)
    )
      return null;

    const class_ = { moduleCode, lessonType, classNo };
    if (!classes.has(classKey(class_))) classes.set(classKey(class_), class_);
  }
  return [...classes.values()];
};

/** Turns the ranked classes into what is stored: the first 20 that can be bid for. */
export const buildChoices = (ranked: RankedClass[]): RankingChoice[] =>
  ranked
    .filter(({ moduleCode, lessonType }) => canBeBidFor(moduleCode, lessonType))
    .slice(0, MAX_CHOICES)
    .map((class_, index) => ({ ...class_, rank: index + 1 }));

// The totals are public, so classes that only a few people ranked are left out.
export const MIN_PEOPLE = 3;

/** Totals the saved rankings for each class, most wanted first. */
export const summariseDemand = (rankings: RankingChoice[][]): ClassDemand[] => {
  const totals = new Map<string, ClassDemand & { rankSum: number }>();
  for (const { moduleCode, lessonType, classNo, rank } of rankings.flat()) {
    const key = classKey({ moduleCode, lessonType, classNo });
    const total = totals.get(key) ?? {
      moduleCode,
      lessonType,
      classNo,
      people: 0,
      inTop3: 0,
      averageRank: 0,
      rankSum: 0,
    };
    total.people += 1;
    total.inTop3 += rank <= 3 ? 1 : 0;
    total.rankSum += rank;
    totals.set(key, total);
  }

  return [...totals.values()]
    .filter(({ people }) => people >= MIN_PEOPLE)
    .map(({ rankSum, ...total }) => ({
      ...total,
      averageRank: Math.round((rankSum / total.people) * 10) / 10,
    }))
    .sort((a, b) => b.people - a.people || a.averageRank - b.averageRank);
};
