import { Box } from "@mantine/core";

export const FullPage: React.FC<React.PropsWithChildren> = ({ children }) => {
  return (
    <Box px="6rem" pt={24} pb={48} h="calc(100% - 64px)" style={{ flexGrow: 1 }}>
      {children}
    </Box>
  );
};
