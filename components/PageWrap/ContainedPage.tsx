import { Container } from "@mantine/core";

export const ContainedPage: React.FC<React.PropsWithChildren> = ({ children }) => {
  return (
    <Container
      size="lg"
      w="100%"
      pt={24}
      pb={48}
      h="calc(100% - 64px)"
      style={{ flexGrow: 1 }}
    >
      {children}
    </Container>
  );
};
