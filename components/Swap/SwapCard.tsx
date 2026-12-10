import { Anchor, Box, Flex, Text, Title } from "@mantine/core";
import NextLink from "next/link";
import { useEffect, useState } from "react";
import { TelegramUser } from "telegram-login-button";
import { formatTimeElapsed } from "../../lib/functions";
import { GetSwapClassesData } from "../../types/api";
import { FullInfo } from "../../types/swap";
import { ClassSwapRequest } from "../../types/types";
import UserDisplay from "../User/UserDisplay";
import SwapCodeIndicator from "./SwapModuleCodeIndicator";

const SwapCard: React.FC<{
    swap: ClassSwapRequest;
    user: TelegramUser | null | undefined;
    swapData: GetSwapClassesData;

    RequestButton?: React.ReactElement;
    onRequest?: (class_: FullInfo) => void;
}> = ({ swap, swapData, RequestButton, onRequest }) => {
    const [timeAgoString, setTimeAgoString] = useState("");
    useEffect(() => {
        if (swap) setTimeAgoString(formatTimeElapsed(swap.createdAt.toString()));
    }, [swap?.createdAt]);
    if (!swapData) return null;

    return (
        <Anchor
            component={NextLink}
            href={`/swap/${swap.swapId}`}
            underline="never"
            c="inherit"
            display="block"
        >
            <Flex justify="space-between">
                <Flex align="center">
                    <UserDisplay user={swap} />
                    {RequestButton && <Box ml={12}>{RequestButton}</Box>}
                </Flex>
                <Text fz="sm" fw={600}>
                    {timeAgoString}
                </Text>
            </Flex>
            <Box p={16}>
                <SwapCodeIndicator
                    currentClassInfo={swapData.currentClassInfo}
                    desiredClassesInfo={swapData.desiredClasses}
                    desiredModulesInfo={swapData.desiredModules}
                    drawnClasses={swapData.drawnClasses}
                    onRequest={onRequest}
                />
                {swap.comments && (
                    <Box mt={8}>
                        <Title order={2} fz="lg">Comments</Title>
                        <Text>{swap.comments}</Text>
                    </Box>
                )}
            </Box>
        </Anchor>
    );
};

export default SwapCard;
