import { Box, Button, Container, Flex, Text, Title } from "@mantine/core";
import NextImage from "next/image";
import { lightDark } from "../lib/colors";
import classes from "./Home/cta.module.css";
import { Blob } from "./Icons";

export { PlayIcon } from "./Icons";

export default function CTA_GENERAL({
    title,
    description,
    image,
    ButtonLeft,
    ButtonRight,
}: {
    title: string;
    description: string;
    ButtonLeft?: React.ReactNode;
    ButtonRight?: React.ReactNode;
    image: any; // import an image
}) {
    return (
        <Container size="80rem">
            <Flex align="center" gap={{ base: 32, md: 40 }} py={{ base: 80, md: 112 }}>
                <Flex direction="column" style={{ flex: 1 }} gap={{ base: 20, md: 40 }}>
                    <Title
                        order={1}
                        lh={1.1}
                        fw={600}
                        fz={{ base: "2.25rem", md: "1.875rem", lg: "2.25rem", xl: "3rem" }}
                    >
                        <span className={classes.highlight}>{title}</span>
                    </Title>
                    <Text c={lightDark("gray.6", "gray.4")} maw="85%">
                        {description}
                    </Text>
                    <Flex gap={{ base: 16, sm: 24 }} direction={{ base: "column", sm: "row" }}>
                        {ButtonLeft || <Button px={24}>Get started</Button>}
                        {ButtonRight}
                    </Flex>
                </Flex>
                <Flex
                    className={classes.graphic}
                    justify="center"
                    align="center"
                    pos="relative"
                    w="100%"
                    maw={350}
                    style={{ flex: 1, flexShrink: 1 }}
                >
                    <Blob
                        style={{
                            width: "150%",
                            height: "150%",
                            position: "absolute",
                            top: "-20%",
                            left: "-120px",
                            zIndex: -1,
                            color: lightDark("blue.0", "blue.4"),
                        }}
                    />
                    <Box pos="relative" h={250} w="100%" bdrs="xl" style={{ overflow: "hidden" }}>
                        <NextImage src={image} alt={title} />
                    </Box>
                </Flex>
            </Flex>
        </Container>
    );
}
