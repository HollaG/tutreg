"use client";

import { Box, ChakraProvider, Flex } from "@chakra-ui/react";
import { Provider } from "react-redux";
import Footer from "../components/Footer";
import Helper from "../components/Helper";
import LogInModal from "../components/Modal/LogInModal";
import Nav from "../components/Navbar";
import store from "../store";
import theme from "../theme/theme";
import EmotionRegistry from "./EmotionRegistry";

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <EmotionRegistry>
      <ChakraProvider theme={theme}>
        <Provider store={store}>
          <Flex minHeight="100%" flexDirection="column" className="scrollable-root">
            <Nav />
            {children}
            <Box>
              <Footer />
            </Box>
            <Helper />
          </Flex>
          <LogInModal />
        </Provider>
      </ChakraProvider>
    </EmotionRegistry>
  );
}
