import { Box, Container, Flex, Kbd, Stack, Text } from "@mantine/core";
import { useEffect, useState } from "react";
import { isMobile } from "react-device-detect";
import { lightDark } from "../lib/colors";
import WebsiteCredits from "./Description/WebsiteCredits";

const Footer = () => {
    const [showShortcuts, setShowShortcuts] = useState(false);

    useEffect(() => {
        setShowShortcuts(!isMobile);
    }, []);
    return (
        <Box bg={lightDark("gray.0", "blue.9")} py={20}>
            <Container size="lg">
                <Flex justify="space-between" align="center" wrap="wrap">
                    <WebsiteCredits />

                    {showShortcuts && (
                        <Stack gap={0} ta="right">
                            <Text ta="center" fw={600} td="underline" fz="sm">
                                Shortcuts
                            </Text>
                            <Text fz="xs">
                                <Kbd>x</Kbd> : Night mode
                            </Text>
                            <Text fz="xs">
                                <Kbd>o</Kbd> or <Kbd>r</Kbd> : Order page
                            </Text>
                            <Text fz="xs">
                                <Kbd>s</Kbd> : Swap page
                            </Text>
                            <Text fz="xs">
                                <Kbd>c</Kbd> : Create swap
                            </Text>
                        </Stack>
                    )}
                </Flex>
            </Container>
        </Box>
    );
};

export default Footer;
