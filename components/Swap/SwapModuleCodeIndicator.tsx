import {
    Box,
    Button,
    Flex,
    Group,
    Popover,
    Stack,
    Text,
    Title,
    Tooltip,
} from "@mantine/core";
import { TbChevronDownLeft } from "react-icons/tb";
import { convertDayToAbbrev } from "../../lib/functions";
import { HalfInfo, FullInfo } from "../../types/swap";
import { ClassOverview } from "../../types/types";
import ColorDot from "../Indicators/ColorDot";
import SwapArrows from "./SwapArrows";

// This component can sit inside a link (SwapCard): opening a popover should not navigate
const stopLinkClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
};

const dottedUnderline = {
    borderBottom: "1px dotted var(--mantine-color-text)",
    cursor: "help",
} as const;

/** Lists the lesson times of a class. */
const ClassTimes: React.FC<{ classInfo?: ClassOverview }> = ({ classInfo }) => (
    <Stack gap={4}>
        {classInfo?.classes.map((c, i) => (
            <Text key={i} fz="sm">
                {convertDayToAbbrev(c.day)} {c.startTime} - {c.endTime} @ {c.venue}
            </Text>
        ))}
    </Stack>
);

/**
 * Lists the modules that the user has selected to swap with
 *
 * @param desiredModulesInfo The desired modules to swap to
 * @param currentClassInfo The current class that the user is in
 * @returns React component
 */
const SwapCodeIndicator = ({
    desiredModulesInfo,
    currentClassInfo,
    desiredClassesInfo,

    onHover,
    drawnClasses,
    onRequest,
}: {
    desiredModulesInfo?: HalfInfo[];
    desiredClassesInfo?: FullInfo[];
    currentClassInfo: FullInfo;

    // hovering over each class
    onHover?: (class_: FullInfo | null) => void;

    // if supplied, will show additional info in the popup
    drawnClasses?: ClassOverview[];

    // if supplied, will show a 'request' button
    onRequest?: (class_: FullInfo) => void;
}) => {
    const findDrawn = (info: FullInfo) =>
        drawnClasses?.find(
            (c) =>
                c.moduleCode === info.moduleCode &&
                c.lessonType === info.lessonType &&
                c.classNo === info.classNo
        );

    if (!desiredModulesInfo) {
        return (
            <Title order={3} fz="1.5rem" display="flex" style={{ alignItems: "center" }}>
                <ColorDot color="orange.5" mr={4} />
                {currentClassInfo.moduleCode &&
                    `${currentClassInfo.moduleCode}: ${currentClassInfo.lessonType}`}
            </Title>
        );
    }

    return (
        <Flex justify="flex-start">
            <Stack>
                <Flex align="center" wrap="wrap">
                    <Box fz="1.5rem" display="flex">
                        <ColorDot color="orange.5" mr={4} />
                    </Box>
                    <Title order={3} fz="1.5rem" m={0}>
                        {currentClassInfo.moduleCode}: {currentClassInfo.lessonType}{" "}
                    </Title>

                    <Popover withArrow shadow="md">
                        <Popover.Target>
                            <Text
                                onClick={stopLinkClick}
                                ml={8}
                                onMouseEnter={() => onHover && onHover(currentClassInfo)}
                                onMouseLeave={() => onHover && onHover(null)}
                                style={dottedUnderline}
                                fz="1.5rem"
                            >
                                [{currentClassInfo.classNo}]
                            </Text>
                        </Popover.Target>
                        <Popover.Dropdown>
                            <ClassTimes classInfo={findDrawn(currentClassInfo)} />
                        </Popover.Dropdown>
                    </Popover>
                </Flex>

                <Flex>
                    <SwapArrows />
                </Flex>
                <Flex wrap="wrap">
                    {desiredModulesInfo.map((desiredModule, i) => {
                        const desiredClasses = desiredClassesInfo?.filter(
                            (desiredClass) =>
                                desiredClass.lessonType === desiredModule.lessonType &&
                                desiredClass.moduleCode === desiredModule.moduleCode
                        );
                        return (
                            <Box mb={8} mr={12} key={i}>
                                <Text display="flex" style={{ alignItems: "center" }}>
                                    <ColorDot color="teal.5" mr={4} />
                                    {desiredModule.moduleCode}: {desiredModule.lessonType}
                                </Text>
                                <Flex ml={2} align="center" wrap="wrap">
                                    <TbChevronDownLeft />

                                    {desiredClasses?.map((dc, j) => (
                                        <Popover key={j} withArrow shadow="md">
                                            <Popover.Target>
                                                <Text
                                                    onClick={stopLinkClick}
                                                    mr={4}
                                                    onMouseEnter={() => onHover && onHover(dc)}
                                                    onMouseLeave={() => onHover && onHover(null)}
                                                    style={dottedUnderline}
                                                >
                                                    {dc.classNo}
                                                    {desiredClasses?.length === j + 1 ? "" : ", "}
                                                </Text>
                                            </Popover.Target>
                                            <Popover.Dropdown>
                                                <ClassTimes classInfo={findDrawn(dc)} />
                                                {onRequest && (
                                                    <Group justify="flex-end" mt={8}>
                                                        <Tooltip label="Click me if you want to swap this class for the swap creator's!">
                                                            <Button
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    onRequest(dc);
                                                                }}
                                                                size="xs"
                                                            >
                                                                I have this class
                                                            </Button>
                                                        </Tooltip>
                                                    </Group>
                                                )}
                                            </Popover.Dropdown>
                                        </Popover>
                                    ))}
                                </Flex>
                            </Box>
                        );
                    })}
                </Flex>
            </Stack>
        </Flex>
    );
};

export default SwapCodeIndicator;
