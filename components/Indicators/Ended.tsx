import { Alert, Button, Center, Stack, Text } from "@mantine/core";
import { RefObject } from "react";
import { TbInfoCircle } from "react-icons/tb";

const Ended: React.FC<{ scrollTo: RefObject<HTMLDivElement | null> }> = ({
    scrollTo,
}) => {
    return (
        <Alert color="blue" variant="light">
            <Stack align="center" gap={8} ta="center">
                <TbInfoCircle size={40} />
                <Text fz="lg" fw={700}>
                    You&apos;ve reached the end!
                </Text>
                <Text fz="sm">There are no more requests to show.</Text>
                <Center>
                    <Button
                        size="xs"
                        onClick={() =>
                            scrollTo.current?.scrollIntoView({
                                behavior: "smooth",
                            })
                        }
                    >
                        Back to top
                    </Button>
                </Center>
            </Stack>
        </Alert>
    );
};

export default Ended;
