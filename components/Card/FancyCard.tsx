import { Center, Flex, Image, Paper, Stack, Text, Title } from "@mantine/core";
import { ReactNode } from "react";

export default function FancyCard({
    src,
    header,
    content,
    children,
}: {
    src?: string;
    header?: string;
    content?: string;
    children?: ReactNode;
}) {
    return (
        <Center py={24}>
            <Paper withBorder radius="lg" shadow="xl" p={16} w="100%">
                {children ? (
                    children
                ) : (
                    <Flex direction={{ base: "column", md: "row" }} gap={8}>
                        <Flex style={{ flex: 5 }}>
                            <Image fit="contain" w="100%" h="100%" src={src} alt={header} />
                        </Flex>

                        <Stack
                            style={{ flex: 1 }}
                            justify="center"
                            align="center"
                            p={4}
                            pt={8}
                        >
                            <Title order={3} fz="1.5rem" ff="text">
                                {header}
                            </Title>

                            <Text ta="center" c="dimmed" px={12}>
                                {content}
                            </Text>
                        </Stack>
                    </Flex>
                )}
            </Paper>
        </Center>
    );
}
