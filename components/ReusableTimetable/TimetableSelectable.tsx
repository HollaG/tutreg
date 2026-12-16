import { Center, Flex, Stack, Text, UnstyledButton } from "@mantine/core";
import React, { CSSProperties } from "react";
import {
  combineNumbersDatabase,
  encodeLessonTypeToShorthand,
} from "../../lib/functions";
import { TimetableLessonEntry } from "../../types/timetable";
import classes from "./slot.module.css";

/** CSS variables that color a slot with a Mantine palette color (e.g. "teal"). */
const slotColorVars = (color: string) =>
  ({
    "--slot-filled": `var(--mantine-color-${color}-filled)`,
    "--slot-filled-hover": `var(--mantine-color-${color}-filled-hover)`,
    "--slot-light": `var(--mantine-color-${color}-light)`,
    "--slot-light-hover": `var(--mantine-color-${color}-light-hover)`,
    "--slot-light-color": `var(--mantine-color-${color}-light-color)`,
    "--slot-outline": `var(--mantine-color-${color}-outline)`,
  }) as CSSProperties;

const cx = (...names: (string | false | undefined)[]) =>
  names.filter(Boolean).join(" ");

/** Module code / lesson type line, class number, and (optionally) venue + weeks. */
const SlotContent: React.FC<{
  class_: TimetableLessonEntry;
  tinyMode: boolean;
  showModuleCode: boolean;
  showLessonType: boolean;
  detailed: boolean;
  lightDetails?: boolean;
}> = ({ class_, tinyMode, showModuleCode, showLessonType, detailed, lightDetails }) => {
  const weeksDisplay = combineNumbersDatabase(class_.weeks);
  const moduleLabelParts: string[] = [];
  if (showModuleCode) moduleLabelParts.push(class_.moduleCode);
  if (showLessonType) {
    moduleLabelParts.push(encodeLessonTypeToShorthand(class_.lessonType));
  }
  const moduleLabel = moduleLabelParts.join(" ") + (class_.isTA && moduleLabelParts.length ? " (TA)" : "");
  const detailSize = { base: "0.65rem", md: tinyMode ? "0.65rem" : "xs" };
  return (
    <Stack gap={0}>
      {(showModuleCode || showLessonType) && (
        <Text fz={{ base: "xs", md: "sm" }} fw={600} c="inherit">
          {moduleLabel}
        </Text>
      )}
      <Flex wrap="wrap" align="center">
        <Text fz={{ base: "sm", md: tinyMode ? "sm" : "1.5rem" }} fw={600} mr={8} c="inherit">
          {class_.classNo}
        </Text>
        {detailed ? (
          <Stack gap={0}>
            <Text fz={detailSize} fw={lightDetails ? 300 : 600} c="inherit">
              {class_.venue}
            </Text>
            <Text fz={detailSize} fw={lightDetails ? 300 : 600} c="inherit">
              Wks {weeksDisplay}
            </Text>
          </Stack>
        ) : null}
      </Flex>
    </Stack>
  );
};

const TimetableSelectable: React.FC<{
  class_: TimetableLessonEntry;
  property?: "readonly" | "selected" | "static";
  onSelected: (class_: TimetableLessonEntry, selected: boolean) => void;
  tinyMode?: boolean;
  selectedColor?: string; // possibility to override
  showModuleCode?: boolean;
  showLessonType?: boolean;

  getClassNames?: (class_: TimetableLessonEntry) => string;

  getOverrideColor?: (class_: TimetableLessonEntry) => string;
  getFillMode?: (class_: TimetableLessonEntry) => "solid" | "outline" | "subtle";
  getDisplayMode?: (class_: TimetableLessonEntry) => "detailed" | "compact" | "hidden";
}> = ({
  class_,
  property,
  onSelected,
  tinyMode = false,
  selectedColor = "teal",
  getOverrideColor,
  getDisplayMode,
  getFillMode,
  showModuleCode = false,
  showLessonType = false,
  getClassNames,
}) => {
  const color = getOverrideColor ? getOverrideColor(class_) : selectedColor || "teal";
  const displayMode = getDisplayMode ? getDisplayMode(class_) : "detailed";
  const fillMode = getFillMode ? getFillMode(class_) : "solid";
  const sel = property === "selected";
  const extraClassName = getClassNames ? getClassNames(class_) : "";

  const toggleHandler = () => onSelected(class_, !sel);

  if (property === "readonly") {
    return (
      <Center w="100%" h="100%">
        <div className={classes.wrap}>
          <div
            className={cx(classes.slot, classes.solid, classes.readonly, extraClassName)}
            style={slotColorVars("orange")}
          >
            <SlotContent
              class_={class_}
              tinyMode={tinyMode}
              showModuleCode={showModuleCode}
              showLessonType={showLessonType}
              detailed
              lightDetails
            />
          </div>
        </div>
      </Center>
    );
  }

  // STATIC property: display ALL information, NO matter the extra params
  if (property === "static") {
    return (
      <Center w="100%" h="100%">
        <div className={classes.wrap}>
          {/* The overlay takes the click so the slot itself doesn't show a hover state */}
          <div className={classes.stripes} onClick={() => toggleHandler()} />
          <div className={cx(classes.slot, classes.static)}>
            <SlotContent
              class_={class_}
              tinyMode={tinyMode}
              showModuleCode={showModuleCode}
              showLessonType={showLessonType}
              detailed={displayMode === "detailed"}
            />
          </div>
        </div>
      </Center>
    );
  }

  return (
    <Center w="100%" h="100%">
      <div className={classes.wrap}>
        <UnstyledButton
          className={cx(classes.slot, sel ? classes[fillMode] : classes.unselected, extraClassName)}
          style={slotColorVars(color)}
          onClick={() => toggleHandler()}
        >
          <SlotContent
            class_={class_}
            tinyMode={tinyMode}
            showModuleCode={showModuleCode}
            showLessonType={showLessonType}
            detailed={displayMode === "detailed"}
          />
        </UnstyledButton>
      </div>
    </Center>
  );
};

export default React.memo(TimetableSelectable);

/** A blank "static" slot, used in the timetable legend. */
export const ExampleTimetableSelectableStatic: React.FC = () => {
  return (
    <div className={classes.wrap}>
      <div className={cx(classes.stripes, classes.stripesInert)} />
      <div className={cx(classes.slot, classes.outline)} style={slotColorVars("blue")} />
    </div>
  );
};
