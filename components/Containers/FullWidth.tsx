import { Box } from "@mantine/core";
import { ReactNode } from "react";

const FullWidth: React.FC<{
    children: ReactNode;
}> = ({ children }) => {
    return (
        <Box
            w="100vw"
            pos="relative"
            left="50%"
            right="50%"
            ml="-50vw"
            mr="-50vw"
        >
            {children}
        </Box>
    );
};
export default FullWidth;
