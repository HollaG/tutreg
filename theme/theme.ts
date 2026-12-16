import { Container, createTheme, rem } from "@mantine/core";

const theme = createTheme({
  fontFamily: "'Inter', sans-serif",
  headings: {
    fontFamily: "'Lexend', sans-serif",
  },
  primaryColor: "blue",
  defaultRadius: "md",
  components: {
    // Keep the page width used before the Mantine migration (Chakra's container.lg = 1024px)
    Container: Container.extend({
      vars: (_, { size }) => ({
        root: size === "lg" ? { "--container-size": rem(1024) } : {},
      }),
    }),
  },
});

export default theme;
