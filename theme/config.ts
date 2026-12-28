import type { ThemeConfig } from "@chakra-ui/react";

// Color mode config. Kept apart from theme.ts so server components (the root
// layout's ColorModeScript) can read it without calling extendTheme().
const config: ThemeConfig = {
  initialColorMode: "system",
  useSystemColorMode: true,
};

export default config;
