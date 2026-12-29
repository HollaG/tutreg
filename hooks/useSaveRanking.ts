import { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { hasSavedRanking, queueRankingSave } from "../lib/rankingClient";
import { ClassOverview, RootState } from "../types/types";

/** Saves the ranking whenever the user changes it, including by dragging or removing classes. */
export const useSaveRanking = (ranking: ClassOverview[]) => {
  const classesInfo = useSelector((state: RootState) => state.classesInfo);

  // The page opens with the user's previous ranking, which isn't a change. It is only
  // saved if it's from this semester and hasn't been saved yet. Otherwise it could be
  // last semester's, or undo a dragged order, which the page forgets when reloaded.
  const [ignoreFirst] = useState(() => {
    const openedWithRanking = Object.values(classesInfo.selectedClasses).some(
      (classes) => classes.length > 0,
    );
    const isCurrentSemester =
      classesInfo.AY === process.env.NEXT_PUBLIC_AY &&
      classesInfo.SEM === process.env.NEXT_PUBLIC_SEM;
    return openedWithRanking && (!isCurrentSemester || hasSavedRanking());
  });
  const isFirst = useRef(true);

  // A string, so that it only differs when the ranking itself does.
  const serialised = JSON.stringify(
    ranking.map(({ moduleCode, lessonType, classNo }) => ({
      moduleCode,
      lessonType,
      classNo,
    })),
  );

  useEffect(() => {
    // The ranking is always empty until the page has worked it out. After that, empty
    // means the user removed every class, so the saved ranking should go too.
    if (isFirst.current && serialised === "[]") return;

    const ignore = isFirst.current && ignoreFirst;
    isFirst.current = false;
    if (!ignore) queueRankingSave(serialised);
  }, [serialised, ignoreFirst]);
};
