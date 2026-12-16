import { ActionIcon, Box, Flex, Stack, Text } from "@mantine/core";
import { TbGripVertical, TbTrash } from "react-icons/tb";
import ColorDot from "../../Indicators/ColorDot";

import { useEffect, useState } from "react";
import { arrayMove, arrayRemove, List } from "react-movable";
import { useDispatch, useSelector } from "react-redux";
import {
  getModuleColorWithShade,
  getVacanciesForAllLessons,
} from "../../../lib/functions";
import { classesActions } from "../../../store/classesReducer";
import { RootState } from "../../../types/types";
import Entry from "../Entry";

const ModuleSortContainer: React.FC<{ showAdditionalDetails: boolean }> = ({
  showAdditionalDetails,
}) => {
  const data = useSelector((state: RootState) => state.classesInfo);

  const dispatch = useDispatch();

  // const [modulesState, setModulesState] = useState<any[]>()

  const [modulesList, setModulesList] = useState<
    {
      id: number;
      name: string;
    }[]
  >([]);

  const [initialPop, setInitialPop] = useState<boolean>(false);
  useEffect(() => {
    if (!data.moduleOrder?.length) return setModulesList([]);
    const modulesList = (data.moduleOrder || []).map((selClass, index) => ({
      id: index,
      name: selClass,
    }));
    setModulesList(modulesList);

    if (!initialPop) {
      setInitialPop(true);
    }
  }, [data.moduleOrder, initialPop]);

  const dragHandler = ({
    oldIndex,
    newIndex,
  }: {
    oldIndex: number;
    newIndex: number;
  }) => {
    if (newIndex === -1) {
      // drag out of bounds, delete
      dispatch(classesActions.removeModule(data.moduleOrder[oldIndex]));
    } else {
      dispatch(
        classesActions.changeModuleCodeLessonTypeOrder(
          arrayMove(data.moduleOrder, oldIndex, newIndex)
        )
      );
    }
  };

  const deleteModule = (moduleCodeLessonType: string) => {
    dispatch(classesActions.removeModule(moduleCodeLessonType));
  };


  return (
    <Stack gap={12}>
      <List
        removableByMove
        values={modulesList.map((module) => module.name)}
        onChange={dragHandler}
        renderList={({ children, props, isDragged }) => (
          <Box {...props} className={isDragged ? "drag" : "static"}>
            {children}
          </Box>
        )}
        renderItem={({
          value,
          index,
          props,
          isDragged,
          isSelected,
          isOutOfBounds,
        }) => (
          <Box {...props} key={value} bdrs="md">
            <Entry
              key={value}
              // boxShadow={
              //     isSelected || isDragged
              //         ? "rgba(0, 0, 0, 0.2) 0px 4px 13px -3px"
              //         : ""
              // }
              // key={value}
              dragProps={{
                isSelected,
                isDragged,
                isOutOfBounds,
              }}
            >
              <Flex align="center">
                <Flex
                  align="center"
                  data-movable-handle
                  style={{ flex: 1, cursor: isDragged ? "grabbing" : "grab" }}
                >
                  <TbGripVertical tabIndex={-1} />
                  <Box mx={12}>
                    <Text fw={600} display="flex" style={{ alignItems: "center" }}>
                      <ColorDot color={getModuleColorWithShade(data.colorMap, value)} />
                      {/* {(index || 0) + 1}. */}
                      {value}
                    </Text>
                    {showAdditionalDetails && (
                      <Text>
                        {getVacanciesForAllLessons(
                          data.totalModuleCodeLessonTypeMap[
                            value
                          ]?.map((e) => e.size)
                        )}{" "}
                        vacancies / slot (Rd 1)
                      </Text>
                    )}
                  </Box>
                </Flex>

                <ActionIcon
                  variant="subtle"
                  color="red"
                  aria-label="Remove module"
                  onClick={() => deleteModule(value)}
                >
                  <TbTrash />
                </ActionIcon>
              </Flex>
            </Entry>{" "}
          </Box>
        )}
      />
    </Stack>
  );
};

export default ModuleSortContainer;
