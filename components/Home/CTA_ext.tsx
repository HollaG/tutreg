import { Box, Button, Container, Flex, Image, Text, Title } from "@mantine/core";
import NextLink from "next/link";
import { TbDownload } from "react-icons/tb";
import { lightDark } from "../../lib/colors";
import { Blob, PlayIcon } from "../Icons";
import classes from "./cta.module.css";

export default function CallToActionWithVideo() {
    return (
        <Container size="80rem">
            <Flex
                align="center"
                gap={{ base: 32, md: 40 }}
                py={{ base: 80, md: 112 }}
                direction={{ base: "column", md: "row" }}
            >
                <Flex style={{ flex: 1 }} justify="center" align="center" pos="relative" w="100%">
                    <Blob
                        style={{
                            width: "100%",
                            height: "100%",
                            position: "absolute",
                            top: "-20%",
                            left: "-24px",
                            zIndex: -1,
                            color: lightDark("red.0", "red.4"),
                        }}
                    />
                    <Box
                        pos="relative"
                        h={300}
                        w="100%"
                        bdrs="xl"
                        display="flex"
                        style={{ overflow: "hidden", justifyContent: "center", alignItems: "center" }}
                    >
                        <Image
                            alt="Logo of extension"
                            fit="cover"
                            w={192}
                            h={192}
                            src="/icons/icon.png"
                        />
                    </Box>
                </Flex>
                <Flex direction="column" style={{ flex: 1 }} gap={{ base: 20, md: 40 }}>
                    <Title
                        order={2}
                        lh={1.1}
                        fw={600}
                        fz={{ base: "1.5rem", sm: "1.875rem", lg: "2.25rem" }}
                    >
                        <span className={`${classes.highlight} ${classes.highlightRed}`}>
                            Chrome extension
                        </span>
                        <br />
                        <Text component="span" inherit c="red.4">
                            now available!
                        </Text>
                    </Title>
                    <Text c={lightDark("gray.7", "gray.4")}>
                        With the Tutreg Companion Extension, you can import your
                        ranking and selected classes directly into Edurec with
                        just two button presses. Watch the video to find out
                        how!
                    </Text>
                    <Flex gap={{ base: 16, sm: 24 }} direction={{ base: "column", sm: "row" }}>
                        <Button
                            component="a"
                            href="https://chrome.google.com/webstore/detail/tutreg-companion-extensio/alklihigfndbjjihbglpfpadlmkcgdja?hl=en&authuser=0"
                            target="_blank"
                            rel="noopener noreferrer"
                            radius="xl"
                            size="lg"
                            fw={400}
                            px={24}
                            color="red.4"
                            leftSection={<TbDownload />}
                        >
                            Download
                        </Button>
                        <Button
                            component={NextLink}
                            href="/extension"
                            radius="xl"
                            size="lg"
                            fw={400}
                            px={24}
                            variant="default"
                            leftSection={<PlayIcon size={16} color="gray.3" />}
                        >
                            How It Works
                        </Button>
                    </Flex>
                </Flex>
            </Flex>
        </Container>
    );
}
