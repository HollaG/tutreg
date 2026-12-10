"use client";

import { Box, Flex, MantineProvider } from "@mantine/core";
import { Notifications } from "@mantine/notifications";
import { Provider } from "react-redux";
import Footer from "../components/Footer";
import Helper from "../components/Helper";
import LogInModal from "../components/Modal/LogInModal";
import Nav from "../components/Navbar";
import store from "../store";
import theme from "../theme/theme";

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <MantineProvider theme={theme} defaultColorScheme="auto">
      <Notifications position="bottom-center" />
      <Provider store={store}>
        <Flex mih="100%" direction="column" className="scrollable-root">
          <Nav />
          {children}
          <Box>
            <Footer />
          </Box>
          <Helper />
        </Flex>
        <LogInModal />
      </Provider>
    </MantineProvider>
  );
}
