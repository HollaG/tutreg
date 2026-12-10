import { Badge, Box, Button, Container, Flex, Text, Title } from "@mantine/core";
import NextLink from "next/link";
import { TbGripVertical, TbRepeat } from "react-icons/tb";
import { lightDark } from "../../lib/colors";
import classes from "./cta.module.css";

export default function CallToAction() {
    const iconColor = lightDark("gray.3", "gray.8");
    return (
        <Container size="80rem">
            <Flex
                align="center"
                gap={{ base: 32, md: 40 }}
                py={{ base: 80, md: 112 }}
                direction={{ base: "column", md: "row" }}
            >
                <Flex direction="column" style={{ flex: 1 }} gap={{ base: 20, md: 40 }}>
                    <Title order={1} lh={1.1} fw={600}>
                        <Text
                            component="span"
                            inherit
                            className={`${classes.highlight} ${classes.highlightThin}`}
                            fz={{ base: "1.875rem", sm: "2.25rem", lg: "3.75rem" }}
                        >
                            Rank & swap your classes,
                        </Text>
                        <br />
                        <Text
                            component="span"
                            inherit
                            c="blue.4"
                            fz={{ base: "1.5rem", sm: "1.875rem", lg: "3rem" }}
                        >
                            easily and painlessly 🤟
                        </Text>
                    </Title>
                    <Box>
                        <Text c={lightDark("gray.7", "gray.4")}>
                            This website helps you easily rank & order the
                            tutorial / lab classes of each course, giving you an
                            ordered list that you can copy into CourseReg.
                        </Text>
                        <Text c="gray.6" mt={8}>
                            This website is not affiliated with NUSMods or NUS.
                        </Text>
                    </Box>
                    <Flex gap={{ base: 16, sm: 24 }} direction={{ base: "column", sm: "row" }}>
                        <Button
                            component={NextLink}
                            href="/order"
                            radius="xl"
                            size="lg"
                            fw={400}
                            px={24}
                            leftSection={<TbGripVertical size={16} color={iconColor} />}
                        >
                            Rank Classes
                        </Button>

                        <Button
                            component={NextLink}
                            href="/swap"
                            radius="xl"
                            size="lg"
                            fw={400}
                            px={24}
                            color="teal"
                            leftSection={<TbRepeat size={16} color={iconColor} />}
                            rightSection={
                                <Badge
                                    style={{
                                        background:
                                            "linear-gradient(135deg, #ffd6e7 0%, #ffe7c7 18%, #fff6bf 36%, #d9ffd6 54%, #d6f0ff 72%, #ead6ff 90%, #ffd6e7 100%)",
                                        color: "#111",
                                    }}
                                >
                                    NEW
                                </Badge>
                            }
                        >
                            Swap Classes
                        </Button>
                    </Flex>
                </Flex>
            </Flex>
        </Container>
    );
}
