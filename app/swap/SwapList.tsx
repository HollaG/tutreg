"use client";

import {
  Alert,
  AspectRatio,
  Box,
  Button,
  Flex,
  Group,
  Loader,
  Menu,
  Modal,
  Stack,
  Tabs,
  TextInput,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { TbCheck, TbChevronDown, TbExternalLink, TbPlus } from "react-icons/tb";
import DividedStack from "../../components/Containers/DividedStack";
import { useRouter } from "next/navigation";
import { MouseEvent, useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import TelegramLoginButton, { TelegramUser } from "telegram-login-button";
import ConfirmDelete from "../../components/Dialogs/ConfirmDelete";
import ModuleSelect from "../../components/Select/ModuleSelect";
import Entry from "../../components/Sortables/Entry";
import SwapArrows from "../../components/Swap/SwapArrows";

import LoginButton from "../../components/User/LoginButton";
import UserDisplay from "../../components/User/UserDisplay";
import { sendDELETE, sendPOST } from "../../lib/fetcher";
import {
  cleanArrayString,
  formatTimeElapsed,
  encodeLessonTypeToShorthand,
} from "../../lib/functions";

import { miscActions } from "../../store/misc";
import { userActions } from "../../store/user";
import { ClassDB } from "../../types/db";
import { RootState, Option, ClassSwapRequest } from "../../types/types";
import { GetSwapDataResponse, SwapData } from "../../types/api";
import { GetClassesResponse, GroupedByClassNo } from "../../types/api";

import NextLink from "next/link";
import InfiniteScroll from "react-infinite-scroll-component";
import SwapCard from "../../components/Swap/SwapCard";
import Loading from "../../components/Indicators/Loading";
import Ended from "../../components/Indicators/Ended";

import { GetSwapClassesData } from "../../types/api";
import { LessonType } from "../../types/modules";
import CTA_GENERAL, { PlayIcon } from "../../components/CTA_general";

import SwapImage from "../../public/assets/swap_illustration.svg";
import RequestButton from "../../components/Swap/RequestButton";
import { FullInfo } from "../../types/swap";
import RequestAlert from "../../components/Swap/RequestAlert";
import { doc, onSnapshot } from "firebase/firestore";
import { fireDb } from "../../firebase";
import { REQUEST_INDEX_COLLECTION_NAME } from "../../firebase";
import {
  ERROR_TOAST_OPTIONS,
  SUCCESS_TOAST_OPTIONS,
  useToast,
} from "../../lib/toasts.utils";
import { ContainedPage } from "../../components/PageWrap/ContainedPage";

const SWAP_VISIBLE_AMOUNT = 20;

const Swap = (props: { openSwaps: GetSwapClassesData[] }) => {
  const dispatch = useDispatch();

  // check if user is logged in
  const state = useSelector((state: RootState) => state);

  // Prevent hydration errors
  const [user, setUser] = useState<TelegramUser | null>();
  const [userChecked, setUserChecked] = useState(false);
  useEffect(() => {
    if (state.user) {
      setUser(state.user);
      // populate the user swaps
      const self = props.openSwaps.filter(
        (swapData) => swapData.swap.from_t_id === state.user?.id
      );

      // remove the user swaps from the open swaps
      const open = props.openSwaps.filter(
        (swapData) => swapData.swap.from_t_id !== state.user?.id
      );
      setAllSwapData({
        openSwaps: open,
        selfSwaps: self,
      });

      setVisibleSwaps(open.slice(0, SWAP_VISIBLE_AMOUNT));
    } else {
      setUser(undefined);

      setRequestedSwaps([]);
    }
  }, [state.user, props.openSwaps]);

  // Get current swap requests
  const [allSwapsData, setAllSwapData] = useState<{
    openSwaps: GetSwapClassesData[];
    selfSwaps: GetSwapClassesData[];
  }>({
    openSwaps: props.openSwaps,
    selfSwaps: [],
  });

  // Control the swap data visible to the user
  const [_visibleSwaps, setVisibleSwaps] = useState<GetSwapClassesData[]>(
    props.openSwaps.slice(0, SWAP_VISIBLE_AMOUNT)
  );

  // allow for filtering

  const router = useRouter();

  const toast = useToast();
  const [isDeleteOpen, deleteHandlers] = useDisclosure();
  const [deletingSwapId, setDeletingSwapId] = useState(0);
  const promptDelete = (swapId: number) => {
    deleteHandlers.open();
    setDeletingSwapId(swapId);
  };
  const handleDelete = async () => {
    const response = await sendDELETE(`/api/swap/${deletingSwapId}`, user);
    if (response.success) {
      toast({
        title: "Swap deleted!",
        ...SUCCESS_TOAST_OPTIONS,
      });
      // remove the swap from the list
      setAllSwapData((prev) => ({
        ...prev,

        selfSwaps: prev.selfSwaps.filter(
          (swapData) => swapData.swap.swapId !== deletingSwapId
        ),
      }));
    } else {
      toast({
        title: "Error deleting swap",
        description: response.error,
        ...ERROR_TOAST_OPTIONS,
      });
    }
  };

  // ------------------ FILTERING ------------------
  // Set up the type button
  // get a list of all the different lessonTypes
  const lessonTypes: LessonType[] = [
    ...new Set(
      allSwapsData.openSwaps.flatMap((swapData) =>
        swapData.drawnClasses.map((class_) => class_.lessonType)
      )
    ),
  ];

  const [selectedLessonTypes, setSelectedLessonTypes] = useState<
    LessonType[]
  >([]);
  const menuItemClicked = (lessonType: LessonType) => {
    if (selectedLessonTypes.includes(lessonType)) {
      setSelectedLessonTypes(
        selectedLessonTypes.filter((type) => type !== lessonType)
      );
    } else {
      setSelectedLessonTypes([...selectedLessonTypes, lessonType]);
    }
  };

  const [searchText, setSearchText] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  // debounce so we don't get massive lag spikes
  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      setSearchQuery(searchText);
    }, 750);

    return () => clearTimeout(delayDebounceFn);
  }, [searchText]);

  let visibleSwaps = useMemo(() => {
    let t = _visibleSwaps;
    if (searchQuery.length) {
      const terms = searchQuery.trim().split(" ");
      t = t.filter((swapData) => {
        // return true if search term found in:
        // 1) moduleCode
        // 2) lessonType
        // 3) classNo
        // --> in both desired and current (just look in drawnClasses)

        return terms.every((term) => {
          return swapData.drawnClasses.some((class_) => {
            return (
              class_.moduleCode
                .toLowerCase()
                .includes(term.toLowerCase()) ||
              class_.lessonType
                .toLowerCase()
                .includes(term.toLowerCase()) ||
              class_.classNo
                .toLowerCase()
                .includes(term.toLowerCase())
            );
          });
        });

        // if (
        //     swapData.drawnClasses.find((class_) => {
        //         // true if at least one term is found
        //         return (
        //             // class_.moduleCode
        //             //     .toLowerCase()
        //             //     .includes(searchQuery.toLowerCase()) ||
        //             // class_.lessonType
        //             //     .toLowerCase()
        //             //     .includes(searchQuery.toLowerCase()) ||
        //             // class_.classNo
        //             //     .toLowerCase()
        //             //     .includes(searchQuery.toLowerCase())
        //             terms.every((term) =>
        //                 class_.moduleCode
        //                     .toLowerCase()
        //                     .includes(term.toLowerCase())
        //             ) ||
        //             terms.every((term) =>
        //                 class_.lessonType
        //                     .toLowerCase()
        //                     .includes(term.toLowerCase())
        //             ) ||
        //             terms.every((term) =>
        //                 class_.classNo
        //                     .toLowerCase()
        //                     .includes(term.toLowerCase())
        //             )
        //         );
        //     })
        // ) {
        //     return true;
        // } else {
        //     return false;
        // }
      });
    }

    // filter according to selectedLessonTypes (only allow those selected)
    if (selectedLessonTypes.length > 0) {
      t = t.filter((swapData) =>
        swapData.drawnClasses.find((class_) =>
          selectedLessonTypes.includes(class_.lessonType)
        )
      );
    }

    return t;
  }, [_visibleSwaps, searchQuery, selectedLessonTypes]);

  // const selectModuleCodeLessonTypeHandler = (opt: Option) => {
  //     dispatch(miscActions.setHighlightedClassNos([]));
  //     setSelectedModuleCodeLessonType(opt);
  //     setAvailableClassNos([]);
  //     setSelectedClassNo(null);
  //     if (!opt) return;
  //     const moduleCode = opt.value.split(": ")[0];
  //     const lessonType = opt.value.split(": ")[1];
  //     const swapsMatching = allSwapsData?.openSwaps.filter(
  //         (swapData) =>
  //             swapData.swap.moduleCode === moduleCode &&
  //             swapData.swap.lessonType === lessonType
  //     );

  //     // the list of available class numbers for this slot
  //     const availableClassNos: string[] = [];
  //     // TODO: fix this
  //     // swapsMatching?.forEach((swap) => {
  //     //     if (swapData?.requestedClasses[swap.swapId]) {
  //     //         const requestedClasses =
  //     //             swapData?.requestedClasses[swap.swapId];
  //     //         const classNos = requestedClasses.map(
  //     //             (key) => key.wantedClassNo
  //     //         );
  //     //         availableClassNos.push(...classNos);
  //     //         availableClassNos.push(swap.classNo);
  //     //     }
  //     // });

  //     // remvoe duplicates from availableClassNos
  //     const uniqueAvailableClassNos = [...new Set(availableClassNos.flat())];
  //     setAvailableClassNos(uniqueAvailableClassNos);
  // };
  // const selectClassNoHandler = (opt: Option) => {
  //     setSelectedClassNo(opt);
  //     if (!opt) dispatch(miscActions.setHighlightedClassNos([]));
  //     else dispatch(miscActions.setHighlightedClassNos([opt.value]));
  // };

  const [tab, setTab] = useState<string | null>("all");

  useEffect(() => {
    if (!user) {
      setTab("all");
    }
    dispatch(miscActions.setHighlightedClassNos([]));
  }, [user, dispatch]);

  const [visibleAmount, setVisibleAmount] = useState(SWAP_VISIBLE_AMOUNT);

  const handleLoadMore = () => {
    const newVisibleAmount = visibleAmount + SWAP_VISIBLE_AMOUNT;
    setVisibleAmount(newVisibleAmount);
    setVisibleSwaps(allSwapsData?.openSwaps.slice(0, newVisibleAmount));
  };

  const infiniteScrollRef = useRef<HTMLDivElement>(null);

  // "How It Works"
  const [isOpen, { open: onOpen, close: onClose }] = useDisclosure();
  const HOW_IT_WORKS = (
    <>
      <Button
        variant="default"
        fw={400}
        px={24}
        leftSection={<PlayIcon size={16} color="gray.3" />}
        onClick={onOpen}
      >
        How It Works
      </Button>
      <Modal
        opened={isOpen}
        onClose={onClose}
        size="72rem"
        title="Swap Tutorial Video"
        styles={{ title: { fontWeight: 700, fontSize: "1.125rem" } }}
      >
        <AspectRatio ratio={16 / 9}>
          <iframe
            width="560"
            height="315"
            src="https://www.youtube.com/embed/_jSCD4AlbgI"
            title="YouTube video player"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          ></iframe>
        </AspectRatio>
        <Group justify="flex-end" mt="md">
          <Button variant="default" onClick={onClose}>
            Close
          </Button>
        </Group>
      </Modal>
    </>
  );

  // Requesting a specific swap
  const [isRequestOpen, { open: onRequestOpen, close: onRequestClose }] = useDisclosure();
  // what the user HAS (his current class)

  // we actually set it as type TimetableLessonEntry but TimetableLessonEntry <: FullInfo
  const [userRequest, setUserRequest] = useState<FullInfo | null>(null);
  const [interactedSwap, setInteractedSwap] =
    useState<ClassSwapRequest | null>(null);

  const beforeRequestSwap = (info: FullInfo, swap: ClassSwapRequest) => {
    // don't allow the user to request his own class
    // if (user && user.id === swap?.from_t_id) {
    //     return;
    // }

    if (!user) {
      dispatch(miscActions.setNeedsLogIn(true));
    } else {
      setUserRequest(info);
      setInteractedSwap(swap);
      onRequestOpen();
    }
  };

  const liveRequestSwap = (comments: string) => {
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
    if (!interactedSwap) {
      return toast({
        title: "Error",
        description: "You have not selected a swap",
        ...ERROR_TOAST_OPTIONS,
      });
    }

    // send an api request to backend
    sendPOST(`/api/swap/request-specific`, {
      swapId: interactedSwap?.swapId,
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
        onRequestClose();
        setUserRequest(null);
      });
  };

  // Listener to update the list of requested swaps whenever a request changes
  const [requestedSwaps, setRequestedSwaps] = useState<GetSwapClassesData[]>(
    []
  );
  useEffect(() => {
    if (!user) return;
    const docRef = doc(fireDb, "requestIndex", user.id.toString());
    const unsubscribe = onSnapshot(docRef, {
      next: (snapshot) => {
        const ids = snapshot.data()?.requests;

        if (!ids) return;
        setRequestedSwaps(
          allSwapsData.openSwaps.filter((s) =>
            ids.includes(s.swap.swapId.toString())
          )
        );
      },
    });
    return () => unsubscribe();
  }, [user]);
  return (
    <ContainedPage>
      <Stack gap={20} h="100%">
        <Alert color="green">
          <Flex align="center" gap={8} wrap="wrap">
            <Box style={{ flex: 1 }}>
              The swap feature is now in beta testing for AY26/27 Sem 1. Do give it a try and provide feedback!
            </Box>
            <Button
              component="a"
              href="https://forms.gle/BUKeoGLq5SQ9Kg8W9"
              target="_blank"
              rel="noopener noreferrer"
              size="xs"
              color="green"
              rightSection={<TbExternalLink />}
            >
              Feedback
            </Button>
          </Flex>
        </Alert>
        <CTA_GENERAL
          title="🤝 Swap classes with others"
          description="Got CourseRekt? Need to swap a class? Find someone to swap with here! Create a swap request and get notified through Telegram when another person requests your class."
          image={SwapImage}
          ButtonLeft={
            <Button
              fw={400}
              px={24}
              onClick={() => router.push("/swap/create")}
              leftSection={<TbPlus />}
            >
              Create request
            </Button>
          }
          ButtonRight={HOW_IT_WORKS}
        />

        <Box ref={infiniteScrollRef}>
          <Tabs variant="pills" radius="xl" value={tab} onChange={setTab}>
            <Tabs.List grow>
              <Tabs.Tab value="all">All ({allSwapsData?.openSwaps.length})</Tabs.Tab>
              {user && (
                <Tabs.Tab value="created">Created ({allSwapsData?.selfSwaps.length})</Tabs.Tab>
              )}
              {user && <Tabs.Tab value="requested">Requested ({requestedSwaps.length})</Tabs.Tab>}
            </Tabs.List>

            <Tabs.Panel value="all" pt={16}>
              <Flex mb={16} gap={8}>
                <TextInput
                  size="sm"
                  style={{ flex: 1 }}
                  placeholder="Search for anything..."
                  value={searchText}
                  onChange={(e) => setSearchText(e.currentTarget.value)}
                  rightSection={searchQuery !== searchText ? <Loader size="xs" /> : null}
                />
                <Menu closeOnItemClick={false} position="bottom-end">
                  <Menu.Target>
                    <Button size="sm" variant="default" rightSection={<TbChevronDown />} style={{ flexShrink: 0 }}>
                      Type
                    </Button>
                  </Menu.Target>
                  <Menu.Dropdown>
                    <Menu.Label>Select type</Menu.Label>
                    {lessonTypes.map((type, i) => (
                      <Menu.Item
                        key={i}
                        onClick={() => menuItemClicked(type)}
                        leftSection={
                          <TbCheck
                            style={{ visibility: selectedLessonTypes.includes(type) ? "visible" : "hidden" }}
                          />
                        }
                      >
                        {type}
                      </Menu.Item>
                    ))}
                  </Menu.Dropdown>
                </Menu>
              </Flex>

              <InfiniteScroll
                dataLength={visibleSwaps?.length || 0}
                next={handleLoadMore}
                hasMore={(allSwapsData?.openSwaps.length || 0) > visibleAmount}
                loader={<Loading />}
                endMessage={<Ended scrollTo={infiniteScrollRef} />}
              >
                <DividedStack gap={24}>
                  {visibleSwaps?.map((swapData, index) => (
                    <SwapCard
                      key={index}
                      swap={swapData.swap}
                      swapData={swapData}
                      user={user}
                      RequestButton={
                        <RequestButton
                          size="xs"
                          onClick={(option) => {
                            beforeRequestSwap(option, swapData.swap);
                          }}
                          options={swapData.desiredClasses}
                        />
                      }
                      onRequest={(option) => beforeRequestSwap(option, swapData.swap)}
                    />
                  ))}
                </DividedStack>
              </InfiniteScroll>
            </Tabs.Panel>
            {user && (
              <Tabs.Panel value="created" pt={16}>
                <DividedStack gap={24}>
                  {allSwapsData?.selfSwaps.map((swapData, index) => (
                    <SwapCard
                      key={index}
                      swap={swapData.swap}
                      swapData={swapData}
                      user={user}
                      RequestButton={
                        <Button
                          size="xs"
                          color="red"
                          onClick={(e) => {
                            // the card is a link; don't navigate
                            e.preventDefault();
                            e.stopPropagation();
                            promptDelete(swapData.swap.swapId);
                          }}
                        >
                          Delete
                        </Button>
                      }
                    />
                  ))}
                </DividedStack>
              </Tabs.Panel>
            )}
            {user && (
              <Tabs.Panel value="requested" pt={16}>
                <DividedStack gap={24}>
                  {requestedSwaps.map((swapData, index) => (
                    <SwapCard key={index} swap={swapData.swap} swapData={swapData} user={user} />
                  ))}
                </DividedStack>
              </Tabs.Panel>
            )}
          </Tabs>
        </Box>
        <ConfirmDelete opened={isDeleteOpen} onClose={deleteHandlers.close} cb={handleDelete} />
        <RequestAlert
          isOpen={isRequestOpen}
          onClose={onRequestClose}
          onConfirm={liveRequestSwap}
          swap={interactedSwap}
          userRequest={userRequest}
        />
      </Stack>
    </ContainedPage>
  );
};

export default Swap;
