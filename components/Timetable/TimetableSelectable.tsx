import { Center, Flex, Stack, Text, UnstyledButton } from "@mantine/core";
import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { combineNumbersDatabase } from "../../lib/functions";
import { classesActions } from "../../store/classesReducer";
import { TimetableLessonEntry } from "../../types/timetable";
import { RootState } from "../../types/types";
import classes from "./slot.module.css";

const TimetableSelectable: React.FC<{
    class_: TimetableLessonEntry;
    selected: boolean;
}> = ({ class_, selected }) => {
    const [sel, setSel] = useState(selected);

    const weeksDisplay = combineNumbersDatabase(class_.weeks);
    const changedClasses: string[] = useSelector(
        (state: RootState) => state.classesInfo.changedClasses
    );

    const dispatch = useDispatch();

    const toggleHandler = () => {
        dispatch(
            classesActions.updateChangedClasses({
                class_: class_,
                selected: !sel,
            })
        );
        setSel((s) => !s);
    };

    // TODO: this piece of code causes EVERY SINGLE TimetableSelectable to re-render when the one is selected.
    // But, I don't think there's any better way to do this.
    // Maybe we only do it if there exists a class with multiple lessons?
    // We can check for the # of unique classNos vs the # of TimetableEntries
    useEffect(() => {
        setSel(changedClasses.includes(class_.classNo));
    }, [changedClasses]);

    return (
        <Center w="100%" h="100%">
            <Flex h="95%" justify="center" ta="center" w="100%" style={{ transform: "scale(0.95)" }}>
                <UnstyledButton
                    className={`${classes.slot} ${sel ? classes.selected : classes.unselected}`}
                    onClick={() => toggleHandler()}
                >
                    <Flex wrap="wrap" align="center">
                        <Text fz={{ base: "sm", md: "1.5rem" }} fw={600} mr={8}>
                            {class_.classNo}
                        </Text>
                        <Stack gap={0}>
                            <Text fz={{ base: "0.65rem", md: "sm" }}>{class_.venue}</Text>
                            <Text fz={{ base: "0.65rem", md: "sm" }}>Wks {weeksDisplay}</Text>
                        </Stack>
                    </Flex>
                </UnstyledButton>
            </Flex>
        </Center>
    );
};

export default React.memo(TimetableSelectable);
