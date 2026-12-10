import { Box, Button, Center, Flex, Stack, Text } from "@mantine/core";
import React, { useRef, useState } from "react";

import { keepAndCapFirstThree } from "../../lib/functions";
import { Day } from "../../types/modules";
import { DayRows, TimetableLessonEntry } from "../../types/timetable";
import { ClassOverview } from "../../types/types";

import TimetableSelectable, { ExampleTimetableSelectableStatic } from "./TimetableSelectable";
import { toJpeg, toPng } from "html-to-image";
import { TbDownload } from "react-icons/tb";
import { lightDark } from "../../lib/colors";
import { useDispatch } from "react-redux";
import { miscActions } from "../../store/misc";

const order = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  // "Saturday",
  // "Sunday",
];

const GRID_ITEM_HEIGHT_BIG = 85;
const GRID_ITEM_HEIGHT_SMALL = 75;

const ALTERNATE_EVEN_GRID_COLOR = lightDark("gray.1", "dark.8");
const ALTERNATE_ODD_GRID_COLOR = lightDark("gray.0", "dark.7");
const HEADER_COLOR = lightDark("gray.2", "dark.5");
const TEXT_HEADER_COLOR = lightDark("gray.7", "gray.2");
const BORDER = `1px solid ${lightDark("gray.4", "gray.6")}`;
const BORDER_RADIUS = "5px";
// Solid page background, so downloaded screenshots are not transparent
const BG_COLOR = "var(--mantine-color-body)";

/**
 * 
 * @param classesToDraw Classes that are selectable and editable by user
 * @param staticClasses Classes that are static and not editable by user
 * @param property Called on each class to determine whether it is:
 *  "readonly" - cannot be selected nor unselected but should be displayed as selected (used in swap)
 *  "selected" - can be unselected
 *  "static" - cannot be selected nor unselected, used to denote non-tutorial classes the user already has
 *  Static classes display all information by default.
 * 
 * @param tinyMode Whether to render in tiny mode (for smaller screens)
 * @param onSelected Callback when a class is selected
 * @param selectedColor Optional color to override selected color. Will apply to the WHOLE timetable
 * 
 * @param overrideColor Optional function to override color of each class block. Takes priority OVER selectedColor.
 * @param fillMode Optional function to determine fill mode of each class block when selected.
 * @param displayMode Optional function to determine display mode of each class block. Used to show ranking.
 * @returns 
 */
const Timetable: React.FC<{
  minWidth?: string; //px
  classesToDraw: ClassOverview[];
  staticClasses?: ClassOverview[];
  property: (class_: TimetableLessonEntry) => "readonly" | "selected" | "static" | undefined;
  onSelected: (class_: TimetableLessonEntry, selected: boolean) => void;
  tinyMode?: boolean;
  selectedColor?: string; // possibility to override
  showModuleCode?: boolean;
  showLessonType?: boolean;
  getClassNames?: (class_: TimetableLessonEntry) => string;

  getOverrideColor?: (class_: TimetableLessonEntry) => string;
  getFillMode?: (class_: TimetableLessonEntry) => "solid" | "outline" | "subtle";
  getDisplayMode?: (class_: TimetableLessonEntry) => "detailed" | "compact" | "hidden"
  getTag?: (class_: TimetableLessonEntry) => React.ReactNode | string | undefined;
  canDownload?: boolean;

  children?: React.ReactNode | React.ReactNode[];

} & React.PropsWithChildren> = ({
  minWidth,
  classesToDraw,
  staticClasses,
  property,
  onSelected,
  tinyMode = false,
  selectedColor,
  showModuleCode,
  showLessonType,
  getClassNames,
  getOverrideColor,
  getDisplayMode,
  getFillMode,
  getTag,
  canDownload = false,

  children
}) => {
    const dispatch = useDispatch();

    const GRID_ITEM_HEIGHT_RESPONSIVE = {
      base: GRID_ITEM_HEIGHT_SMALL,
      md: tinyMode ? GRID_ITEM_HEIGHT_SMALL : GRID_ITEM_HEIGHT_BIG,
    };

    const DEFAULT_FONT_SIZE = tinyMode ? "sm" : "md";
    const COLUMN_WIDTH_START = tinyMode ? "40px" : "50px";

    const screenshotRef = useRef<HTMLDivElement>(null);
    const [isTakingScreenshot, setIsTakingScreenshot] = useState(false);



    let timetableList: TimetableLessonEntry[] = [];

    let earliestTiming = "2400";
    let latestTiming = "0000";

    const totalDayRowsToDraw: DayRows = {
      Monday: 1,
      Tuesday: 1,
      Wednesday: 1,
      Thursday: 1,
      Friday: 1,
      Saturday: 0,
      Sunday: 0,
    };

    const allClassesToDraw: (ClassOverview & { unselectable?: boolean })[] = [...classesToDraw, ...(staticClasses || []).map((c) => ({ ...c, unselectable: true }))];

    allClassesToDraw.forEach((lesson) => {
      // Check how many overlapping lessons there are in final
      // If there are none, pushDown = 0

      const classes = lesson.classes;

      classes.forEach((class_) => {
        let pushDown = 0;
        const overlaps = timetableList.filter(
          (entry: TimetableLessonEntry) => {
            return (
              class_.day === entry.day &&
              Number(class_.startTime) < Number(entry.endTime) &&
              Number(class_.endTime) > Number(entry.startTime)
            );
          }
        );

        if (overlaps.length) {
          // there are overlaps.
          // set pushDown to: starting from zero, check if this pushdown value has alr been set in overlaps.
          // if not, set it, if so, continue counting until pushDown = overlaps.length

          // set pushdown to the highest value of pushdown in overlaps + 1
          pushDown =
            Math.max(...overlaps.map((overlap) => overlap.pushDown)) +
            1;

          // But, there are cases where the pushdown value is not consecutive
          for (let i = 0; i <= overlaps.length; i++) {
            if (!overlaps.find((overlap) => overlap.pushDown === i)) {
              pushDown = i;
              break;
            }

            // if (overlaps.find((overlap) => overlap.pushDown === i)) {
            //     break;
            // }
            // pushDown = i + 1;
          }
          // pushDown = overlaps.length
        }

        timetableList.push({
          ...class_,
          isTA: lesson.isTA || false,
          pushDown,
          minutesUntilPrevClass: 0,
          id: `${class_.moduleCode}-${class_.lessonType}-${class_.classNo}`,

          overlaps: overlaps.map((overlap) => overlap.id),

          unselectable: lesson.unselectable || false,
        });

        // update totalDayRowsToDraw
        if (pushDown + 1 > totalDayRowsToDraw[class_.day as Day]) {
          totalDayRowsToDraw[class_.day as Day] = pushDown + 1;
        }

        // update the timings
        if (Number(class_.startTime) < Number(earliestTiming)) {
          earliestTiming = class_.startTime;
        }
        if (Number(class_.endTime) > Number(latestTiming)) {
          latestTiming = class_.endTime;
        }
      });
    });


    // we need to ensure that the end_time and the start time differ by a whole number of hours.
    // start: 1000, end: 1800 --> OK
    // start: 0930, end: 1800 --> NOT ok (add 30)
    // start: 0945, end: 1715 --> NOT ok (add 30)
    // start: 1000, end: 1715 --> NOT ok (add 45)
    // in this case we need to add 30 minutes to the end time
    const minutesDifference =
      convertToMinutes(latestTiming) - convertToMinutes(earliestTiming);
    if (minutesDifference % 60 !== 0) {
      const minutesToAdd = 60 - (minutesDifference % 60);
      // TODO
      latestTiming = convertToHours(
        convertToMinutes(latestTiming) + minutesToAdd
      );
    }

    // sort the timetableList
    timetableList = timetableList.sort(
      (c1, c2) => Number(c1.startTime) - Number(c2.startTime)
    );

    const rowMappingForDays = order.map((day) => ({
      day: day as Day,
      rowStart: 0,
      rowEnd: 0,
    }));

    order.forEach((dayObj, pos) => {
      let day = dayObj as Day;
      if (pos === 0) {
        rowMappingForDays[pos].rowStart = 0;
        rowMappingForDays[pos].rowEnd =
          rowMappingForDays[pos].rowStart + totalDayRowsToDraw[day] - 1;
      } else {
        rowMappingForDays[pos].rowStart =
          rowMappingForDays[pos - 1].rowEnd + 1;
        rowMappingForDays[pos].rowEnd =
          rowMappingForDays[pos].rowStart + totalDayRowsToDraw[day] - 1;
      }
    });

    const totalRowsToDraw =
      Object.values(totalDayRowsToDraw).reduce((a, b) => a + b, 0) + 1; // 1 for the timing row

    if (!timetableList.length) {
      // default values
      earliestTiming = "0800";
      latestTiming = "1800";
    }

    const totalColumnsToDraw =
      Math.ceil(
        (convertToMinutes(latestTiming) -
          convertToMinutes(earliestTiming)) /
        60
      ) + 1; // # of hours in timetable + 1

    if (totalDayRowsToDraw.Saturday === 0) {
      // remove saturday from rowMappingForDays
      rowMappingForDays.splice(5, 1);
    }
    if (totalDayRowsToDraw.Sunday === 0) {
      // remove sunday from rowMappingForDays
      rowMappingForDays.splice(5, 1);
    }

    const takeScreenshot = () => {
      if (!screenshotRef.current) return;
      setIsTakingScreenshot(true);

      toPng(screenshotRef.current, { cacheBust: true, pixelRatio: 5 }).then((dataUrl) => {
        // Create a link to download the image
        const link = document.createElement('a');
        link.download = 'tutreg-order.png';
        link.href = dataUrl;
        link.click();
      })
        .catch((err) => {
          console.error('oops, something went wrong!', err);
        }).finally(() => {
          setIsTakingScreenshot(false);
        });
    }


    return (
      <Stack>
        <Box style={{ overflowX: "auto" }}>
          <Box
            ref={screenshotRef}
            miw={minWidth ? minWidth : `${(totalColumnsToDraw - 1) * 125 + 50}px`} // the minimum width of a a column must be 125px
            m="auto"
            style={{
              display: "grid",
              gridTemplateRows: "auto 25px 1fr",
              gridTemplateColumns: `${COLUMN_WIDTH_START} repeat(${totalColumnsToDraw - 1}, 1fr)`,
            }}
          >
            <Box
              id="live-timetable-legend"
              bg={BG_COLOR}
              style={{ gridColumn: `span ${totalColumnsToDraw}` }}
            />
            {/* Headers for timing */}
            {Array.from({ length: totalColumnsToDraw }).map((_, c) => {
              return (
                <Box key={c}>
                  <Flex align="flex-end" h="100%" ml={-18} bg={BG_COLOR}>
                    {c !== 0 ? (
                      <Text c={TEXT_HEADER_COLOR} fz={DEFAULT_FONT_SIZE}>
                        {convertColumnToTime(c, earliestTiming)}
                      </Text>
                    ) : (
                      <></>
                    )}
                  </Flex>
                </Box>
              );
            })}

            {/* Create the day headers */}
            <Box>
              <Box
                h="100%"
                style={{
                  display: "grid",
                  gridTemplateRows: rowMappingForDays
                    .map((dayObj) => `${dayObj.rowEnd - dayObj.rowStart + 1}fr`)
                    .join(" "),
                  borderRadius: "10px",
                }}
              >
                {rowMappingForDays.map((dayObj, r) => (
                  <Box
                    key={r}
                    bg={HEADER_COLOR}
                    mih={GRID_ITEM_HEIGHT_RESPONSIVE}
                    style={{
                      borderTop: r === 0 ? 0 : BORDER,
                      borderRight: BORDER,
                      ...(r === 0 && { borderTopLeftRadius: BORDER_RADIUS }),
                      ...(r === rowMappingForDays.length - 1 && {
                        borderBottomLeftRadius: BORDER_RADIUS,
                      }),
                    }}
                  >
                    <Center h="100%" c={TEXT_HEADER_COLOR} fz={DEFAULT_FONT_SIZE} fw={600}>
                      {keepAndCapFirstThree(dayObj.day)}
                    </Center>
                  </Box>
                ))}
              </Box>
            </Box>

            {/* Create the table for the items */}
            <Box style={{ gridColumn: `span ${totalColumnsToDraw - 1}` }}>
              <Box pos="relative">
                {/* Table to hold the TimetableSelectables */}
                <Box
                  style={{
                    display: "grid",
                    gridTemplateRows: `repeat(${totalRowsToDraw - 1}, 1fr)`,
                    gridTemplateColumns: `repeat(${totalColumnsToDraw - 1}, 1fr)`,
                  }}
                >
                  {Array.from({ length: totalRowsToDraw - 1 }).map((_, r) => {
                    const { day, pushDown } = convertRowToDay(r, totalDayRowsToDraw);
                    return (
                      <Box
                        key={r}
                        h={GRID_ITEM_HEIGHT_RESPONSIVE}
                        style={{ gridColumn: `span ${totalColumnsToDraw - 1}` }}
                      >
                        <Flex h="100%" w="100%">
                          {timetableList
                            .filter(
                              (class_) => class_.day === day && class_.pushDown === pushDown
                            )
                            .map((class_, i) => {
                              return (
                                <Box
                                  key={i * 1000}
                                  h="100%"
                                  pos="relative"
                                  w={`${calculateWidthPercent(
                                    class_.startTime,
                                    class_.endTime,
                                    earliestTiming,
                                    latestTiming
                                  )}%`}
                                  ml={`${calculateMarginLeftPercent(
                                    calculateMinutesBeforeThePreviousClass(
                                      class_,
                                      timetableList,
                                      earliestTiming
                                    ),
                                    earliestTiming,
                                    latestTiming
                                  )}%`}
                                >
                                  <TimetableSelectable
                                    class_={class_}
                                    property={class_.unselectable ? "static" : property(class_)}
                                    onSelected={onSelected}
                                    tinyMode={tinyMode}
                                    selectedColor={selectedColor}
                                    showLessonType={showLessonType}
                                    showModuleCode={showModuleCode}
                                    getClassNames={getClassNames}
                                    getOverrideColor={getOverrideColor}
                                    getDisplayMode={getDisplayMode}
                                    getFillMode={getFillMode}
                                  />
                                  {getTag ? getTag(class_) : <></>}
                                </Box>
                              );
                            })}
                        </Flex>
                      </Box>
                    );
                  })}
                </Box>

                {/* Table to draw the background */}
                <Box
                  pos="absolute"
                  top={0}
                  left={0}
                  w="100%"
                  style={{
                    zIndex: -1,
                    display: "grid",
                    gridTemplateRows: `repeat(${totalRowsToDraw - 1}, 1fr)`,
                    gridTemplateColumns: `repeat(${totalColumnsToDraw - 1}, 1fr)`,
                    borderTopRightRadius: BORDER_RADIUS,
                    borderBottomRightRadius: BORDER_RADIUS,
                  }}
                >
                  {Array.from({ length: totalRowsToDraw - 1 }).map((_, r) =>
                    Array.from({ length: totalColumnsToDraw - 1 }).map((__, c) => (
                      <Box
                        key={`${r}${c}`}
                        h={GRID_ITEM_HEIGHT_RESPONSIVE}
                        bg={c % 2 === 1 ? ALTERNATE_EVEN_GRID_COLOR : ALTERNATE_ODD_GRID_COLOR}
                        style={{
                          ...(doDrawTopBorder(r, totalDayRowsToDraw) && { borderTop: BORDER }),
                          ...(c === totalColumnsToDraw - 2 &&
                            r === 0 && { borderTopRightRadius: BORDER_RADIUS }),
                          ...(c === totalColumnsToDraw - 2 &&
                            r === totalRowsToDraw - 2 && {
                              borderBottomRightRadius: BORDER_RADIUS,
                            }),
                        }}
                      />
                    ))
                  )}
                </Box>
              </Box>
            </Box>
          </Box>
        </Box>
        <Flex justify="flex-end" mt={16} gap="1rem">
          {children}
          {canDownload && (
            <Button
              leftSection={<TbDownload />}
              loading={isTakingScreenshot}
              onClick={() => takeScreenshot()}
              size="sm"
            >
              Download as image
            </Button>
          )}
        </Flex>
      </Stack>
    );
  };

// function to determine if we should draw a top border
// We draw a bottom border when this cell is the last row before the day changes.
const doDrawTopBorder = (r: number, totalDayRowsToDraw: DayRows) => {
  if (r === 0) {
    return false; // never draw border for the first row
  } else {
    const rowCurDay = convertRowToDay(r, totalDayRowsToDraw).day;
    const prevRowDay = convertRowToDay(r - 1, totalDayRowsToDraw).day;

    return rowCurDay !== prevRowDay;
  }
};

const doDrawBottomBorder = (
  r: number,
  totalDayRowsToDraw: DayRows,
  totalRowsToDraw: number
) => {
  if (r === totalRowsToDraw) {
    return false; // never draw border for the last row
  } else {
    const rowCurDay = convertRowToDay(r, totalDayRowsToDraw).day;
    const nextRowDay = convertRowToDay(r + 1, totalDayRowsToDraw).day;

    return rowCurDay !== nextRowDay;
  }
};

// function to convert # of minutes to 24hour timing
const convertToHours = (minutes: number) => {
  const hours = Math.floor(minutes / 60);
  const hoursString = hours < 10 ? `0${hours}` : hours;
  const minutesLeft = minutes % 60;
  const minutesString = minutesLeft < 10 ? `0${minutesLeft}` : minutesLeft;
  return `${hoursString}${minutesString}`;
};

// function to convert 24 hour timing to minutes since 00:00
const convertToMinutes = (time: string) => {
  const hours = Number(time.slice(0, 2));
  const minutes = Number(time.slice(2, 4));
  return hours * 60 + minutes;
};

// convert column number to beginning of timeslot, given the earliest timeslot
const convertColumnToTime = (column: number, earliestTiming: string) => {
  const earliestMinutes = convertToMinutes(earliestTiming);
  const minutes = earliestMinutes + (column - 1) * 60;
  const hours = Math.floor(minutes / 60);
  const hoursString = hours < 10 ? `0${hours}` : hours;
  const minutesLeft = minutes % 60;
  const minutesString = minutesLeft < 10 ? `0${minutesLeft}` : minutesLeft;
  return `${hoursString}${minutesString}`;
};

// convert row number to day, given the number of rows per day
const convertRowToDay = (row: number, totalDayRowsToDraw: DayRows) => {
  // row starts from 0 (header row ignored already before we passed in variable)

  let rowT = row;

  // starting from Monday, subtract the rowT until rowT <= 0

  for (let day of order) {
    rowT = rowT - totalDayRowsToDraw[day as Day];
    if (rowT < 0) {
      // <= results in Sunday not showing
      return {
        day,
        pushDown: totalDayRowsToDraw[day as Day] - Math.abs(rowT),
      };
    }
  }

  return {
    day: "Monday",
    pushDown: 0,
  };
};

// function to calculate the width of a timetable block, given the start and end time, and the total time in the timetable (in percent)
const calculateWidthPercent = (
  startTime: string,
  endTime: string,
  earliestTiming: string,
  latestTiming: string
) => {
  const startMinutes = convertToMinutes(startTime);
  const endMinutes = convertToMinutes(endTime);
  const earliestMinutes = convertToMinutes(earliestTiming);
  const latestMinutes = convertToMinutes(latestTiming);
  const totalMinutes = latestMinutes - earliestMinutes;
  const minutes = endMinutes - startMinutes;
  return (minutes / totalMinutes) * 100;
};

const calculateMarginLeftPercent = (
  minutes: number,
  earliestTiming: string,
  latestTiming: string
) => {
  const earliestMinutes = convertToMinutes(earliestTiming);
  const latestMinutes = convertToMinutes(latestTiming);
  const totalMinutes = latestMinutes - earliestMinutes;
  return (minutes / totalMinutes) * 100;
};

const calculateMinutesBeforeThePreviousClass = (
  class_: TimetableLessonEntry,
  timetableList: TimetableLessonEntry[],
  earliestTiming: string
) => {
  const inTheSameRow = timetableList.filter(
    (class_2) =>
      class_2.day === class_.day && class_2.pushDown === class_.pushDown
  );

  // find the index of our class
  // note: we need the last two conditions because there are some classes that are the same.
  // this would mean that the index of the supposed current class we are checking for is incorrect
  const index = inTheSameRow.findIndex(
    (class_2) =>
      class_2.classNo === class_.classNo &&
      class_2.startTime === class_.startTime &&
      class_2.endTime === class_.endTime
  );

  // if index is 0, then we are the first class in the row, so we return the difference between our start time and the earliest timing
  if (index === 0) {
    return (
      convertToMinutes(class_.startTime) -
      convertToMinutes(earliestTiming)
    );
  } else {
    // return the different between index - 1 and us
    const diff =
      convertToMinutes(class_.startTime) -
      convertToMinutes(inTheSameRow[index - 1].endTime);

    return diff;
  }
};
export default React.memo(Timetable);
