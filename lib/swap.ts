// Server-only swap data helpers, shared by the /api/swap route handlers and
// the /swap server components.
import "server-only";
import { doc, getDoc } from "firebase/firestore";
import type { TelegramUser } from "telegram-login-button";
import { COLLECTION_NAME, fireDb, signIn, SwapReplies } from "../firebase";
import executeQuery from "./db";
import { convertToTimetableList } from "./functions";
import type { GetSwapClassesData, GroupedByClassNo } from "../types/api";
import type { ModuleWithClassDB } from "../types/db";
import type { FullInfo, HalfInfo } from "../types/swap";
import type {
  ClassOverview,
  ClassSwapFor,
  ClassSwapRequest,
} from "../types/types";

/**
 * Gets the swap data (with formatted classes for timetables etc) from a swap request
 */
export const getSwapData = async (
  swapId: number,
  _swap?: ClassSwapRequest
): Promise<GetSwapClassesData> => {
  let swap = _swap;
  if (!swap) {
    const swapDb: ClassSwapRequest[] = await executeQuery({
      query:
        "SELECT * FROM swaps LEFT JOIN users ON swaps.from_t_id = users.id WHERE swapId = ?",
      values: [swapId],
    });

    // error handling
    if (!swapDb.length)
      throw {
        error: "Swap not found",
        success: false,
        status: 404,
      };

    swap = swapDb[0];
  }

  // 2) get the requested classes
  const requestedClassesDb: ClassSwapFor[] = await executeQuery({
    query: `SELECT * FROM swaps_list WHERE swapId IN (?)`,
    values: [swap.swapId],
  });

  const desiredClasses = requestedClassesDb.map((requestedClass) => ({
    moduleCode: requestedClass.wantedModuleCode,
    lessonType: requestedClass.wantedLessonType,
    classNo: requestedClass.wantedClassNo,
  })) as FullInfo[];

  // for every moduleCode and lessonType in both the current class and the desired classes, get the list of available classes
  // TODO: see if we can optimize this by doing a single query using the `IN` operator
  const moduleCodeLessonTypes = [
    {
      moduleCode: swap.moduleCode,
      lessonType: swap.lessonType,
      classNo: swap.classNo,
    },
    ...desiredClasses,
  ];

  const drawnClasses: ClassOverview[] = [];

  const uniqueDesiredModules = new Set<string>();
  for (const moduleCodeLessonType of moduleCodeLessonTypes) {
    // only add it to desiredModules if it's not the class that they have
    if (
      !(
        moduleCodeLessonType.moduleCode === swap.moduleCode &&
        moduleCodeLessonType.lessonType === swap.lessonType &&
        moduleCodeLessonType.classNo === swap.classNo
      )
    ) {
      uniqueDesiredModules.add(
        `${moduleCodeLessonType.moduleCode}: ${moduleCodeLessonType.lessonType}`
      );
    }
    const { moduleCode, lessonType, classNo } = moduleCodeLessonType;

    const possiblyDrawnClassesForThisModule: ModuleWithClassDB[] =
      await executeQuery({
        query: `SELECT * FROM classlist LEFT JOIN modulelist ON classlist.moduleCode = modulelist.moduleCode WHERE classlist.moduleCode = ? AND classlist.lessonType = ? AND classlist.classNo = ? AND ay = ? AND semester = ?`,
        values: [moduleCode, lessonType, classNo, swap.ay, swap.semester],
      });

    // might be more than 1: see linked classes.
    // group them by classNumber
    const groupedByClassNo: GroupedByClassNo = {
      [classNo]: possiblyDrawnClassesForThisModule,
    };

    // convert to a timetable format
    const drawnClassesForThis = convertToTimetableList(groupedByClassNo);

    if (drawnClassesForThis.length) {
      drawnClasses.push(...drawnClassesForThis);
    }
  }

  if (!drawnClasses.length) {
    throw {
      error: "Class data not found",
      success: false,
      status: 404,
    };
  }

  const desiredModules = [...uniqueDesiredModules].map((m) => ({
    moduleCode: m.split(":")[0].trim(),
    lessonType: m.split(":")[1].trim(),
  })) as HalfInfo[];

  return {
    drawnClasses,
    swap,
    currentClassInfo: {
      moduleCode: swap.moduleCode,
      lessonType: swap.lessonType,
      classNo: swap.classNo,
    } as FullInfo,
    desiredClasses,
    desiredModules,
    isInternalSwap:
      desiredModules.length === 1 &&
      desiredModules[0].moduleCode === swap.moduleCode &&
      desiredModules[0].lessonType === swap.lessonType,
  };
};

/**
 * Gets all open swaps for the current AY and semester.
 */
export const getOpenSwaps = async (): Promise<GetSwapClassesData[]> => {
  const swaps: ClassSwapRequest[] = await executeQuery({
    query: `SELECT * FROM swaps LEFT JOIN users ON swaps.from_t_id = users.id WHERE ay = ? AND semester = ? AND status = 'Open' ORDER BY swaps.status DESC, swaps.createdAt DESC`,
    values: [process.env.NEXT_PUBLIC_AY, process.env.NEXT_PUBLIC_SEM],
  });

  if (!swaps.length) return [];

  return Promise.all(swaps.map((swap) => getSwapData(swap.swapId, swap)));
};

/**
 * Gets the users who have requested a swap, with their hash and auth date removed.
 */
export const getSwapRequestors = async (
  swapId: string
): Promise<TelegramUser[]> => {
  await signIn();

  const docRef = doc(fireDb, COLLECTION_NAME, swapId.toString());
  const data = await getDoc(docRef);

  // instead of returning 404, return that there are no users.
  if (!data.exists()) return [];

  const docData = data.data() as SwapReplies;
  const userIds = docData.requests.map((req) => req.requestorId);
  if (!userIds.length) return [];

  const users: TelegramUser[] = await executeQuery({
    query: `SELECT * FROM users WHERE id IN (?)`,
    values: [userIds],
  });

  // remove other's hash and auth date
  return users.map((user) => ({ ...user, hash: "", auth_date: 0 }));
};
