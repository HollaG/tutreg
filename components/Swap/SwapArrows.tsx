import { Center, Text } from "@mantine/core";
import { TbArrowNarrowDown, TbArrowNarrowUp } from "react-icons/tb";

const SwapArrows = () => (
    <Center>
        <TbArrowNarrowUp fontSize="2em" />
        <Text fz="sm" ta="center">
            wants to swap the above for one of
        </Text>
        <TbArrowNarrowDown fontSize="2em" />
    </Center>
);

export default SwapArrows;
