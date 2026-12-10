import { ActionIcon, Box, Flex, Text } from "@mantine/core";
import { TbGripVertical, TbTrash } from "react-icons/tb";
import { useCallback, useEffect } from "react";
import { arrayMove, arrayRemove, List } from "react-movable";
import { useDispatch, useSelector } from "react-redux";
import {
  getAlphabet,
  encodeLessonTypeToShorthand,
} from "../../../lib/functions";
import { classesActions } from "../../../store/classesReducer";
import { ClassOverview, RootState } from "../../../types/types";
import Entry from "../Entry";
import { FullInfo } from "../../../types/swap";
import { miscActions } from "../../../store/misc";

const ClassList: React.FC<{
  moduleCodeLessonType: string;
  showAdd: boolean;
}> = ({ moduleCodeLessonType, showAdd }) => {
  const data = useSelector((state: RootState) => state.classesInfo);
  const dispatch = useDispatch();
  const dragHandler = ({
    oldIndex,
    newIndex,
  }: {
    oldIndex: number;
    newIndex: number;
  }) => {
    if (newIndex === -1) {
      // drag out of bounds, delete
      dispatch(
        classesActions.removeSelectedClass({
          moduleCodeLessonType,
          classNo:
            data.selectedClasses[moduleCodeLessonType][oldIndex]
              .classNo,
        })
      );
    } else {
      dispatch(
        classesActions.changeClassOrder({
          newOrder: arrayMove(
            data.selectedClasses[moduleCodeLessonType],
            oldIndex,
            newIndex
          ),
          moduleCodeLessonType,
        })
      );
    }
  };

  const deleteHandler = (moduleData: ClassOverview) => {
    dispatch(
      classesActions.removeSelectedClass({
        classNo: moduleData.classNo,
        moduleCodeLessonType,
      })
    );
  };

  // const currentlyHoveredClass = useSelector((state: RootState) => state.misc.currentlyHoveredClassInTimetable);
  // function isHoveredInTimetable(class_: FullInfo) {
  //   return currentlyHoveredClass?.moduleCode === class_.moduleCode &&
  //     currentlyHoveredClass?.lessonType === class_.lessonType &&
  //     currentlyHoveredClass?.classNo === class_.classNo;
  // }

  return (
    <List
      removableByMove
      values={data.selectedClasses[moduleCodeLessonType] || []}
      onChange={dragHandler}
      renderList={({ children, props, isDragged }) => (
        <Box {...props} className={isDragged ? "drag" : "static"}>
          {children}
        </Box>
      )}
      renderItem={({
        value: moduleData,
        index,
        props,
        isDragged,
        isSelected,
        isOutOfBounds,
      }) => (
        <Box {...props} key={index} bdrs="md"
          // KNOWN ISSUE: spamming mouseclicks cause issues with react-movable.
          onMouseDown={() => dispatch(miscActions.setCurrentlyHoveredClassInMain(moduleData))}
          onMouseUp={() => dispatch(miscActions.setCurrentlyHoveredClassInMain(null))}

        >
          <Entry
            // bgColor={
            //     isSelected || isDragged
            //         ? isOutOfBounds
            //             ? deleteColor
            //             : dragColor
            //         : undefined
            // }
            // key={index}
            // {...props}
            dragProps={{
              isSelected: isSelected,
              // || isHoveredInTimetable(moduleData), // potential to have bugs here because of mouseLeave not being called
              isDragged,
              isOutOfBounds,
            }}
          >
            <Flex align="center">
              <Flex
                data-movable-handle
                align="center"
                style={{ flex: 1, cursor: isDragged ? "grabbing" : "grab" }}
              >
                <TbGripVertical tabIndex={-1} />
                <Box
                  mx={12}
                  data-movable-handle
                  style={{ flex: 1, cursor: isDragged ? "grabbing" : "grab" }}
                >
                  <Text fw={600}>
                    {/* {getAlphabet(index || 0)}.{" "} */}
                    {/* {(index || 0) + 1}.{" "} */}
                    {encodeLessonTypeToShorthand(
                      moduleData?.lessonType || ""
                    )}{" "}
                    [{moduleData?.classNo}]
                  </Text>
                  {(moduleData?.classes || []).map(
                    (classSel, index) => (
                      <Box key={index}>
                        <Text>
                          {classSel.day}{" "}
                          {classSel.startTime}-
                          {classSel.endTime}{" "}
                          {showAdd &&
                            `@ ${classSel.venue}`}
                        </Text>
                      </Box>
                    )
                  )}
                </Box>
              </Flex>
              <ActionIcon
                variant="subtle"
                color="red"
                aria-label="Remove class"
                onClick={(e) => {
                  e.stopPropagation();
                  deleteHandler(moduleData);
                }}
              >
                <TbTrash />
              </ActionIcon>
            </Flex>
          </Entry>
        </Box>
      )}
    />
  );
};

export default ClassList;
