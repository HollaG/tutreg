import type { LessonTypeAbbrevMap } from "../types/modules";
import { canBeBidFor, encodeLessonTypeToShorthand } from "./functions";

// NUS allows at most 20 choices per round.
export const MAX_CHOICES = 20;
const MAX_LINK_LENGTH = 8192;

export type RankedClass = { course: string; type: string; classNo: string };

export type RankingChoice = RankedClass & {
  rank: number; // position across all courses, starting at 1
  size: number | null; // null if the class was not in the database
};

export type ClassSizeRow = {
  moduleCode: string;
  lessonType: string;
  classNo: string;
  size: number;
};

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export const isUuid = (value: unknown): value is string =>
  typeof value === "string" && UUID.test(value);

const COURSE = /^[A-Z0-9]{2,20}$/;
const LESSON_TYPE = /^[A-Z0-9-]{1,5}$/;
const CLASS_NO = /^[A-Za-z0-9-]{1,20}$/;

const classKey = ({ course, type, classNo }: RankedClass) =>
  `${course}:${type}:${classNo}`;

/**
 * Reads the ranked classes out of a tutreg share link, in order and without duplicates.
 *
 * Uses `share=` because `classes=` doesn't change when the ranking is dragged in
 * unlocked mode.
 *
 * @returns null if the link, or any class in it, is malformed. One bad class rejects
 * the whole link, as dropping it would shift the rank of every class after it.
 */
export const parseShareLink = (shareLink: unknown): RankedClass[] | null => {
  if (typeof shareLink !== "string" || shareLink.length > MAX_LINK_LENGTH)
    return null;

  let url: URL;
  try {
    url = new URL(shareLink);
  } catch {
    return null;
  }
  if (
    url.protocol !== "https:" ||
    url.host !== "tutreg.com" ||
    url.pathname !== "/order"
  )
    return null;

  const share = url.searchParams.get("share");
  if (!share) return null;

  const classes = new Map<string, RankedClass>();
  for (const entry of share.split(",")) {
    const parts = entry.split(":");
    if (parts.length !== 3) return null;

    const course = parts[0].toUpperCase();
    const type = parts[1].toUpperCase();
    const classNo = parts[2];
    if (
      !COURSE.test(course) ||
      !LESSON_TYPE.test(type) ||
      !CLASS_NO.test(classNo)
    )
      return null;

    const class_ = { course, type, classNo };
    if (!classes.has(classKey(class_))) classes.set(classKey(class_), class_);
  }
  return [...classes.values()];
};

/**
 * Turns the ranked classes into what is stored: the first 20 that can be bid for.
 *
 * Classes missing from `rows` are kept with a null size, as a course's rows briefly
 * disappear whenever it is re-imported.
 */
export const buildChoices = (
  ranked: RankedClass[],
  rows: ClassSizeRow[],
): RankingChoice[] => {
  // Compare abbreviations, since those of unknown lesson types can't be decoded.
  // A class has one row per weekly session, each with the same size.
  const known = new Map<string, ClassSizeRow>();
  for (const row of rows) {
    const key = classKey({
      course: row.moduleCode.toUpperCase(),
      type: encodeLessonTypeToShorthand(
        row.lessonType as keyof LessonTypeAbbrevMap,
      ),
      classNo: row.classNo,
    });
    if (!known.has(key)) known.set(key, row);
  }

  return ranked
    .map((class_) => ({ class_, row: known.get(classKey(class_)) }))
    .filter(({ class_, row }) =>
      canBeBidFor(class_.course, row?.lessonType ?? class_.type),
    )
    .slice(0, MAX_CHOICES)
    .map(({ class_, row }, index) => ({
      ...class_,
      rank: index + 1,
      size: row?.size ?? null,
    }));
};
