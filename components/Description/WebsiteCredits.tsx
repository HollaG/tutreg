import { Anchor, Stack, Text } from "@mantine/core";

const WebsiteCredits = () => {
    return (
        <Stack gap={12} mb={8}>
            <Text>
                This website was made by{" "}
                <Anchor href="https://marcussoh.com" target="_blank" underline="always" c="inherit">
                    Marcus Soh
                </Anchor>
                , and is open-source. View the{" "}
                <Anchor
                    href="https://github.com/HollaG/tutreg"
                    target="_blank"
                    underline="always"
                    c="inherit"
                >
                    GitHub Repository
                </Anchor>{" "}
            </Text>
            <Text>
                Data sourced from{" "}
                <Anchor href="https://nusmods.com" target="_blank" underline="always" c="inherit">
                    NUSMods.com
                </Anchor>
                . Thank you!
            </Text>
        </Stack>
    );
};

export default WebsiteCredits;
