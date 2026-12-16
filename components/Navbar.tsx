import { useEffect, useRef, useState } from "react";
import {
  ActionIcon,
  Anchor,
  Box,
  Center,
  Container,
  Flex,
  Group,
  Menu,
  Text,
  Title,
  UnstyledButton,
  useComputedColorScheme,
  useMantineColorScheme,
} from "@mantine/core";
import { TbChevronLeft, TbMoon, TbSun } from "react-icons/tb";
import { useDispatch, useSelector } from "react-redux";
import { RootState } from "../types/types";
import { TelegramUser } from "telegram-login-button";
import { userActions } from "../store/user";
import LoginButton from "./User/LoginButton";

import { MdNotificationsActive, MdNotificationsOff } from "react-icons/md";
import { sendPOST } from "../lib/fetcher";
import { miscActions } from "../store/misc";
import NextLink from "next/link";
import { usePathname, useRouter } from "next/navigation";
import UserAvatar from "./User/UserAvatar";
import Mousetrap from "mousetrap";
import { classesActions } from "../store/classesReducer";
import { SUCCESS_TOAST_OPTIONS, useToast } from "../lib/toasts.utils";
import { lightDark } from "../lib/colors";

export type Keybind = {
  key: string;
  description: string;
};

export default function Nav() {
  const { setColorScheme } = useMantineColorScheme();
  const computedColorScheme = useComputedColorScheme("light", {
    getInitialValueInEffect: true,
  });
  const toggleColorMode = () =>
    setColorScheme(computedColorScheme === "dark" ? "light" : "dark");

  const router = useRouter();
  const pathname = usePathname();
  const toast = useToast();

  // I appreciate NUSMods for giving the code for this section.
  // Code located in: src/views/components/KeyboardShortcuts.tsx
  const shortcuts = useRef<Keybind[]>([]);
  useEffect(() => {
    function bind(
      key: string,
      description: string,
      action: (e: Event) => void
    ) {
      shortcuts.current.push({ key, description });
      Mousetrap.bind(key, action);
    }

    bind("x", "Toggle night mode", () => toggleColorMode());
    bind("o", "Go to order page", () => router.push("/order"));
    bind("r", "Go to order page", () => router.push("/order"));
    bind("s", "Go to swap classes page", () => router.push("/swap"));
    bind("e", "Go to extension page", () => router.push("/extension"));
    bind("q", "Go to settings page", () => router.push("/settings"));
    bind("n", "Toggle notifications", () => {
      toggleNotification();
    });
    bind("c", "Go to create swap page", () => router.push("/swap/create"));
    return () => {
      shortcuts.current.forEach(({ key }) => Mousetrap.unbind(key));
      shortcuts.current = [];
    };
  });

  // Handle user
  const userState = useSelector((state: RootState) => state.user);
  const miscState = useSelector((state: RootState) => state.misc);

  const [user, setUser] = useState<TelegramUser | null>();
  useEffect(() => {
    if (userState) setUser(userState);
    else setUser(null);
  }, [userState]);

  const dispatch = useDispatch();
  const logoutHandler = () => {
    dispatch(userActions.logout());
  };

  // load user's notification settings
  useEffect(() => {
    if (user) {
      sendPOST("/api/users/getNotificationSettings", {
        id: user.id,
      }).then((res) => {
        dispatch(miscActions.updateNotificationStatus(res.data));
      });
    }
  }, [user, dispatch]);

  const toggleNotification = () => {
    if (user) {
      sendPOST("/api/users/toggleNotification", {
        id: user.id,
        hash: user.hash,
      }).then((res) => {
        dispatch(miscActions.updateNotificationStatus(res.data));
        toast({
          title: `Notifications ${res.data ? "enabled" : "disabled"}`,
          ...SUCCESS_TOAST_OPTIONS,
        });
      });
    }
  };

  const goBack = () => {
    router.back();
  };

  // reset the user's selections if they are visiting for the first time since a new academic year
  const misc = miscState;
  useEffect(() => {
    if (misc.notifications && misc.notifications.changedTo2023S1 === false) {
      dispatch(miscActions.setAcadYearNotificationDismissed());
      dispatch(classesActions.removeAll());
    }
  }, [misc.notifications]);

  return (
    <Box
      bg={lightDark("blue.0", "dark.8")}
      w="100%"
      style={{ boxShadow: "rgba(0, 0, 0, 0.1) 0px 4px 13px -3px" }}
    >
      <Container size="lg">
        <Flex h={64} align="center" justify="space-between">
          <Group gap={4} wrap="nowrap">
            <ActionIcon
              style={{ visibility: pathname === "/" ? "hidden" : "visible" }}
              onClick={goBack}
              variant="subtle"
              color="gray"
              size="lg"
              aria-label="Go back"
            >
              <TbChevronLeft />
            </ActionIcon>
            <Anchor component={NextLink} href="/" underline="never" c="inherit">
              <Title order={1} fz="lg" lh="40px">
                TutReg
              </Title>
            </Anchor>
          </Group>

          <Group gap={8} wrap="nowrap">
            <ActionIcon
              onClick={toggleColorMode}
              variant="subtle"
              color="gray"
              size="lg"
              aria-label="Toggle color scheme"
            >
              {/* Both icons are rendered; CSS hides the inactive one, so SSR and client markup match */}
              <Box component={TbMoon} darkHidden />
              <Box component={TbSun} lightHidden />
            </ActionIcon>

            {user && (
              <ActionIcon
                onClick={toggleNotification}
                variant="subtle"
                color="gray"
                size="lg"
                aria-label="Toggle notifications"
              >
                {miscState.notify ? (
                  <MdNotificationsActive />
                ) : (
                  <MdNotificationsOff />
                )}
              </ActionIcon>
            )}
            {!user && !misc.needsLogIn ? <LoginButton /> : null}
            {user ? (
              <Menu position="bottom-end" width={220}>
                <Menu.Target>
                  <UnstyledButton aria-label="Account menu">
                    <UserAvatar user={user} />
                  </UnstyledButton>
                </Menu.Target>
                <Menu.Dropdown>
                  <Center py={12}>
                    <UserAvatar user={user} size="xl" />
                  </Center>
                  <Text ta="center">{user.first_name}</Text>
                  <Text ta="center" c="dimmed" fz="sm" pb={8}>
                    @{user.username}
                  </Text>
                  <Menu.Divider />
                  <Menu.Item onClick={() => logoutHandler()}>Logout</Menu.Item>
                </Menu.Dropdown>
              </Menu>
            ) : null}
          </Group>
        </Flex>
      </Container>
    </Box>
  );
}
