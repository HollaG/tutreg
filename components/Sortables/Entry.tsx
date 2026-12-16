import { Box } from "@mantine/core";
import React from "react";
import { lightDark } from "../../lib/colors";

interface Props {
    children: React.ReactNode | React.ReactNode[];

    dragProps: {
        isSelected?: boolean;
        isDragged?: boolean;
        isOutOfBounds?: boolean;
    };
}

const dragColor = lightDark("gray.1", "dark.6");
const deleteColor = lightDark("red.3", "red.6");

// See `.entry` in styles/globals.css for the shadow pseudo-element
const Entry = React.forwardRef<HTMLDivElement, Props>((props, ref) => {
    const { isSelected, isDragged, isOutOfBounds } = props.dragProps;
    return (
        <Box
            ref={ref}
            p={12}
            bg={isSelected || isDragged ? (isOutOfBounds ? deleteColor : dragColor) : undefined}
            bdrs="md"
            w="100%"
            h="100%"
            pos="relative"
            className="entry"
        >
            {props.children}
        </Box>
    );
});
Entry.displayName = "Entry";
export default Entry;
