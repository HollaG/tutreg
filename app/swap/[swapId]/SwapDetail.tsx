"use client";

import { TbArrowsDownUp, TbClock, TbExternalLink, TbInfoCircle } from "react-icons/tb";
import {
  Alert,
  Anchor,
  Avatar,
  Box,
  Button,
  Flex,
  Group,
  Stack,
  Text,
  Title,
  Tooltip,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { useRouter } from "next/navigation";
import { useEffect, useState, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { TelegramUser } from "telegram-login-button";
import ConfirmComplete from "../../../components/Dialogs/ConfirmComplete";
import ConfirmDelete from "../../../components/Dialogs/ConfirmDelete";
import Entry from "../../../components/Sortables/Entry";
import SwapArrows from "../../../components/Swap/SwapArrows";

import UserDisplay from "../../../components/User/UserDisplay";
import { sendDELETE, sendPATCH, sendPOST } from "../../../lib/fetcher";
import {
  cleanArrayString,
  formatDate,
  formatTimeElapsed,
  encodeLessonTypeToShorthand,
} from "../../../lib/functions";

import { miscActions } from "../../../store/misc";
import { ModuleWithClassDB } from "../../../types/db";
import { ClassOverview, ClassSwapRequest, RootState } from "../../../types/types";
import {
  GetSwapClassesData,
  SpecificSwapResponseData,
} from "../../../types/api";
import UserAvatar from "../../../components/User/UserAvatar";
import { TimetableLessonEntry } from "../../../types/timetable";
import Timetable from "../../../components/ReusableTimetable/Timetable";
import { GetSwapDataResponse, SwapData } from "../../../types/api";
import SwapCodeIndicator from "../../../components/Swap/SwapModuleCodeIndicator";
import { FullInfo } from "../../../types/swap";
import { LessonType } from "../../../types/modules";
import RequestButton from "../../../components/Swap/RequestButton";
import { doc, onSnapshot } from "firebase/firestore";
import { COLLECTION_NAME, fireDb, SwapReplies } from "../../../firebase";
import RequestAlert from "../../../components/Swap/RequestAlert";
import {
  ERROR_TOAST_OPTIONS,
  SUCCESS_TOAST_OPTIONS,
  useToast,
} from "../../../lib/toasts.utils";
import { lightDark } from "../../../lib/colors";
import { ContainedPage } from "../../../components/PageWrap/ContainedPage";

const SpecificSwap = (props: {
  swapId: string;
  response?: GetSwapClassesData;
  users: TelegramUser[];
}) => {
  // Handle real-time updates:

  // because we don't have firebase auth, a non-authenticated user will only have read access
  const router = useRouter();
  const dispatch = useDispatch();

  const toast = useToast();
  const { swapId } = props;

  const [swapData, setSwapData] = useState<GetSwapClassesData | undefined>(
    props.response
  );
  const [users, setUsers] = useState<TelegramUser[]>(props.users || []);
  const {
    swap,
    drawnClasses,
    currentClassInfo,
    desiredClasses,
    isInternalSwap,
    desiredModules,
  } = swapData || {
    swap: undefined,
    drawnClasses: [],
    currentClassInfo: {
      classNo: "",
      lessonType: "Lecture",
      moduleCode: "",
    },
    desiredClasses: [],
    desiredModules: [],
  };

  // prevent hydration errors with user
  const _user = useSelector((state: RootState) => state.user);
  const [user, setUser] = useState<TelegramUser | null>(null);

  useEffect(() => {
    setUser(_user);
  }, [_user]);

  const misc = useSelector((state: RootState) => state.misc);

  useEffect(() => {
    if (!swapId) return;
    if (swapData?.swap.from_t_id === user?.id) {
      // make a fetch request to find the users who have requested this swap
      // only if you are the creator of the swap
      sendPOST(`/api/swap/${swapId}`, user).then((data) =>
        setUsers(data.data)
      );
    }
  }, [swapData, user, swapId]);

  // Handle requesting a specific class
  const [isOpen, { open: onOpen, close: onClose }] = useDisclosure();
  // what the user HAS (his current class)

  // we actually set it as type TimetableLessonEntry but TimetableLessonEntry <: FullInfo
  const [userRequest, setUserRequest] = useState<FullInfo | null>(null);

  const beforeRequestSwap = (info: FullInfo) => {
    // don't allow the user to request his own class
    if (user && user.id === swap?.from_t_id) {
      return;
    }

    if (!user) {
      dispatch(miscActions.setNeedsLogIn(true));
    } else {
      setUserRequest(info);
      onOpen();
    }
  };

  const liveRequestSwap = (comments: string) =>
  // moduleCode: string,
  // lessonType: LessonType,
  // classNo: string
  {
    if (!user)
      return toast({
        title: "Error",
        description: "You are not logged in",
        ...ERROR_TOAST_OPTIONS,
      });
    if (!userRequest)
      return toast({
        title: "Error",
        description: "You have not selected a class",
        ...ERROR_TOAST_OPTIONS,
      });

    // send an api request to backend
    sendPOST(`/api/swap/request-specific`, {
      swapId,
      moduleCode: userRequest.moduleCode,
      lessonType: userRequest.lessonType,
      classNo: userRequest.classNo,
      userId: user.id,
      hash: user.hash,
      comments,
    })
      .then((res) => {
        if (res.success) {
          toast({
            title: "Success",
            description: res.data,
            ...SUCCESS_TOAST_OPTIONS,
          });
        } else {
          toast({
            title: "Error",
            description: res.error,
            ...ERROR_TOAST_OPTIONS,
          });
        }
      })
      .finally(() => {
        onClose();
        setUserRequest(null);
      });
  };

  // Handle live updates of people who selected
  // note: telegram user ID is exposed, but this is OK. https://www.reddit.com/r/Telegram/comments/cmw9eh/how_do_i_look_up_a_user_via_their_telegram_id/
  const [userReplies, setUserReplies] = useState<TelegramUser[]>([]);
  // convert the array to an object for easier lookup
  const userRepliesObj = useMemo(
    () =>
      userReplies.reduce((acc, curr) => {
        acc[curr.id] = curr;
        return acc;
      }, {} as Record<number, TelegramUser>),
    [userReplies]
  );

  const [swapReplies, setSwapReplies] = useState<SwapReplies | undefined>(
    undefined
  );
  useEffect(() => {
    const docRef = doc(fireDb, COLLECTION_NAME, swapId.toString());

    const unsubscribe = onSnapshot(docRef, {
      next: (doc) => {
        console.log("Recieved a live update!");
        const data = doc.data() as SwapReplies;

        setSwapReplies(data);

        if (user) {
          sendPOST(`/api/swap/${swapId}`, user).then((data) => {
            setUserReplies(data.data);
          });
        }
      },
    });

    return () => unsubscribe && unsubscribe();
  }, [user]);

  const [isDeleteOpen, deleteHandlers] = useDisclosure();
  const [isCompleteOpen, completeHandlers] = useDisclosure();
  const promptDelete = () => {
    deleteHandlers.open();
  };

  const promptComplete = () => {
    completeHandlers.open();
  };

  const [isDeleting, setIsDeleting] = useState(false);
  const handleDelete = async () => {
    try {
      setIsDeleting(true);
      const response = await sendDELETE(`/api/swap/${swapId}`, user);
      if (response.success) {
        toast({
          title: "Swap deleted!",
          ...SUCCESS_TOAST_OPTIONS,
        });
        router.push("/swap");
      } else {
        toast({
          title: "Error deleting swap",
          description: response.error,
          ...ERROR_TOAST_OPTIONS,
        });
      }
    } catch (e: any) {
      toast({
        title: "Error deleting swap",
        description: e.toString(),
        ...ERROR_TOAST_OPTIONS,
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const [isCompleting, setIsCompleting] = useState(false);
  const handleComplete = async () => {
    try {
      setIsCompleting(true);
      const response = await sendPATCH(`/api/swap/${swapId}`, user);
      if (response.success) {
        toast({
          title: "Swap completed!",
          ...SUCCESS_TOAST_OPTIONS,
        });

        setSwapData((prev) =>
          prev
            ? {
              ...prev,
              swap: {
                ...prev.swap,
                status: "Completed",
              },
            }
            : undefined
        );
      } else {
        toast({
          title: "Error completing swap",
          description: response.error,
          ...ERROR_TOAST_OPTIONS,
        });
      }
    } catch (e: any) {
      toast({
        title: "Error completing swap",
        description: e.toString(),
        ...ERROR_TOAST_OPTIONS,
      });
    } finally {
      setIsCompleting(false);
    }
  };

  const getProperty = (class_: TimetableLessonEntry) => {
    // if (requestedClassNos?.includes(class_.classNo)) return "selected";
    // else return "readonly";

    if (
      currentClassInfo.classNo === class_.classNo &&
      currentClassInfo.moduleCode === class_.moduleCode &&
      currentClassInfo.lessonType === class_.lessonType
    ) {
      return "readonly";
    } else return "selected";
  };

  // handle the expansion of the desired modules
  const [hoveredClass, setHoveredClass] = useState<null | FullInfo>(null);

  const getClassNames = (class_: TimetableLessonEntry) => {
    if (
      class_.classNo === hoveredClass?.classNo &&
      class_.moduleCode === hoveredClass.moduleCode &&
      class_.lessonType === hoveredClass.lessonType
    )
      return "pulse";
    else return "";
  };

  const textColor = lightDark("gray.7", "gray.4");

  // to prevent errors from the time elapsed function
  // text content did not match
  const [timeAgoString, setTimeAgoString] = useState("");
  useEffect(() => {
    if (swap)
      setTimeAgoString(formatTimeElapsed(swap.createdAt.toString()));
  }, [swap?.createdAt]);

  if (!swap) return <> Missing info </>;

  return (
    <ContainedPage>
      <Stack gap={20} align="center" h="100%">
        <RequestAlert
          isOpen={isOpen}
          onClose={onClose}
          onConfirm={liveRequestSwap}
          swap={swap}
          userRequest={userRequest}
        />
        {user && user.id === swap.from_t_id && !misc.notify && (
          <Alert color="blue" icon={<TbInfoCircle />} w="100%">
            To receive notifications on Telegram when someone requests
            your swap, click the bell in the top-right corner.
          </Alert>
        )}

        <Box w="100%">
          <Stack>
            <Group gap={8} justify="flex-start">
              <TbClock />
              <Text c={textColor}>
                Created {timeAgoString}, on {formatDate(new Date(swap.createdAt))}
              </Text>
            </Group>
            <Flex align="flex-start">
              <Stack style={{ flex: 1 }}>
                <UserDisplay user={swap} />

                {swapReplies?.requests && (
                  <Stack style={{ flex: 1 }}>
                    <Flex align="center">
                      <TbArrowsDownUp fontSize="1.75em" />
                      <Text ml={8}> requested </Text>
                    </Flex>

                    {/* Only show usernames and stuff if the requestor id is the current user */}

                    {user?.id === swap.from_t_id ? (
                      <Group gap={12}>
                        {swapReplies.requests.map((r, i) => (
                          <Tooltip
                            key={i}
                            label={`${r.requested.moduleCode} ${r.requested.lessonType} ${r.requested.classNo}`}
                          >
                            <Anchor
                              onMouseEnter={() => setHoveredClass(r.requested)}
                              onMouseLeave={() => setHoveredClass(null)}
                              target="_blank"
                              c="inherit"
                              href={`https://t.me/${userRepliesObj[r.requestorId]?.username || ""}`}
                            >
                              <UserDisplay
                                user={
                                  userRepliesObj[r.requestorId] || {
                                    username: r.requestorName,
                                    first_name: r.requestorName,
                                    auth_date: "",
                                    hash: "",
                                    id: r.requestorId,
                                    photo_url: "",
                                  }
                                }
                              >
                                <TbExternalLink style={{ marginLeft: 4, verticalAlign: "middle" }} />
                              </UserDisplay>
                            </Anchor>
                          </Tooltip>
                        ))}
                      </Group>
                    ) : (
                      <Group gap={4}>
                        {swapReplies.requests.map((r, i) => (
                          <Tooltip
                            key={i}
                            label={`${r.requested.moduleCode} ${r.requested.lessonType} ${r.requested.classNo}`}
                          >
                            <Avatar
                              name={r.requestorName}
                              color="initials"
                              size="sm"
                              radius="xl"
                              onMouseEnter={() => setHoveredClass(r.requested)}
                              onMouseLeave={() => setHoveredClass(null)}
                            />
                          </Tooltip>
                        ))}
                      </Group>
                    )}
                  </Stack>
                )}
              </Stack>

              {user?.id !== swap.from_t_id && (
                <RequestButton size="sm" options={desiredClasses} onClick={beforeRequestSwap} />
              )}

              {user?.id === swap.from_t_id && (
                <Group gap={8}>
                  {swap.status !== "Completed" && (
                    <Button size="sm" onClick={promptComplete} loading={isCompleting}>
                      Complete
                    </Button>
                  )}
                  <Button size="sm" color="red" onClick={promptDelete} loading={isDeleting}>
                    Delete
                  </Button>
                </Group>
              )}
            </Flex>
            {swap.comments && (
              <Box>
                <Title order={3} fz="lg">
                  Comments
                </Title>
                <Text>{swap.comments}</Text>
              </Box>
            )}
          </Stack>
        </Box>

        <Box w="100%">
          <SwapCodeIndicator
            desiredModulesInfo={desiredModules}
            currentClassInfo={currentClassInfo}
            desiredClassesInfo={desiredClasses}
            onHover={setHoveredClass}
            drawnClasses={drawnClasses}
            onRequest={beforeRequestSwap}
          />
          <Timetable
            classesToDraw={drawnClasses}
            onSelected={beforeRequestSwap}
            property={getProperty}
            showLessonType={!isInternalSwap}
            showModuleCode={!isInternalSwap}
            getClassNames={getClassNames}
          />
          {user?.id !== swap.from_t_id && (
            <Alert color="blue" icon={<TbInfoCircle />} mt={8}>
              Click on the class that you have to initiate a swap request with this person.
            </Alert>
          )}
        </Box>

        <ConfirmDelete opened={isDeleteOpen} onClose={deleteHandlers.close} cb={handleDelete} />
        <ConfirmComplete opened={isCompleteOpen} onClose={completeHandlers.close} cb={handleComplete} />
      </Stack>
    </ContainedPage>
  );
};

export default SpecificSwap;
