import { ActionIcon, Tooltip } from "@mantine/core";
import { TbClock } from "react-icons/tb";

const Timer = () => {
    // calculate minutes and seconds until the next 15 minute interval
    const now = new Date();

    let nextInterval: number | string =
        Math.ceil(now.getMinutes() / 15) * 15 === 60
            ? "00"
            : Math.ceil(now.getMinutes() / 15) * 15;
    let nextIntervalHour: number | string =
        nextInterval === "00" ? now.getHours() + 1 : now.getHours();

    if (nextIntervalHour === 0) nextIntervalHour = "00";
    const label = `Next notification wave at ${nextIntervalHour}:${nextInterval}`;
    return (
        <Tooltip label={label}>
            <ActionIcon variant="subtle" color="gray" size="lg" aria-label={label}>
                <TbClock />
            </ActionIcon>
        </Tooltip>
    );
};

export default Timer;
