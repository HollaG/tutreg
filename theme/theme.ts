// 1. import `extendTheme` function
import {
  defineStyleConfig,
  extendTheme,
  withDefaultColorScheme,
} from "@chakra-ui/react";
import { components } from "react-select";
import { Button } from "./components/button";
import config from "./config";

// 2. Color mode config lives in ./config

// 3. extend the theme
const theme = extendTheme({
  config,

  fonts: {
    heading: `'Lexend', sans-serif`,
    body: `'Inter', sans-serif`,
  },

  components: {
    Button,
  },
});

export default extendTheme(
  theme
  // withDefaultColorScheme({ colorScheme: "purple" })
);
