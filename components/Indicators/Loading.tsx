import { Progress, Stack } from "@mantine/core";

const Loading: React.FC = () => {
    return (
        <Stack>
            <Progress size="xs" value={100} animated />
        </Stack>
    );
};
export default Loading;
