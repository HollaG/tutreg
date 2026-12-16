"use client";

import {
  ActionIcon,
  Alert,
  AspectRatio,
  Badge,
  Box,
  Button,
  Container,
  Divider,
  Flex,
  Group,
  Image,
  Kbd,
  Modal,
  Popover,
  Stack,
  Text,
  TextInput,
  Timeline,
  Title,
  Tooltip,
  useMatches,
} from "@mantine/core";
import { useClipboard, useDisclosure } from "@mantine/hooks";
import React, { Suspense, useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import ModuleSortContainer from "../../components/Sortables/ModuleSort/ModuleSortContainer";
import ClassSortContainer from "../../components/Sortables/ClassSort/ClassSortContainer";
import { sendPOST } from "../../lib/fetcher";
import { ModuleCondensed } from "../../types/modules";
import { RootState } from "../../types/types";
import { ModulesResponseData } from "../../types/api";
import { classesActions, ClassState } from "../../store/classesReducer";

import { Option } from "../../types/types";
import ResultContainer from "../../components/Sorted/ResultContainer";
import NextLink from "next/link";
import { useSearchParams } from "next/navigation";
import { ImportResponseData } from "../../types/api";
import {
  formatTimeElapsed,
  generateLink,
  getModuleColor,
  tutregToNUSMods,
} from "../../lib/functions";

import { miscActions, MiscState } from "../../store/misc";
import OrderImage from "../../public/assets/order_illustration.svg";
import CTA_GENERAL, { PlayIcon } from "../../components/CTA_general";
import ModuleSelect from "../../components/Select/ModuleSelect";
import Mousetrap from "mousetrap";
import { Keybind } from "../../components/Navbar";
import { isMobile } from "react-device-detect";
import {
  ERROR_TOAST_OPTIONS,
  SUCCESS_TOAST_OPTIONS,
  useToast,
} from "../../lib/toasts.utils";
import { fireDb } from "../../firebase";
import { deleteDoc, doc, getDoc, onSnapshot, setDoc } from "firebase/firestore";
import { FullPage } from "../../components/PageWrap/FullPage";
import { ContainedPage } from "../../components/PageWrap/ContainedPage";
import { LiveTimetable } from "../../components/ReusableTimetable/LiveTimetable";
import {
  TbAlertTriangle,
  TbCheck,
  TbCircleCheck,
  TbCopy,
  TbHelpCircle,
  TbZoomIn,
  TbZoomOut,
} from "react-icons/tb";
import classes from "./order.module.css";
import { createPortal } from "react-dom";

import logo from "../../public/icons/favicon-32x32.png";

const ay = process.env.NEXT_PUBLIC_AY;
const sem = process.env.NEXT_PUBLIC_SEM;
const SYNC_COLLECTION_NAME =
  process.env.NEXT_PUBLIC_SYNC_COLLECTION_NAME || "userStorage";

// Check if the user is importing a shared link (?share=...).
// Kept in its own component so useSearchParams only opts this part out of
// static rendering (it must sit inside a Suspense boundary).
const ShareImportHandler = () => {
  const share = useSearchParams().get("share");
  const toast = useToast();

  useEffect(() => {
    if (share) {
      const link = tutregToNUSMods(
        `https://tutreg.com/order?share=${share}`
      ) as string;
      sendPOST("/api/import", {
        url: link,
      })
        .then((result: ImportResponseData) => {
          const data = result.data;
        })
        .catch((err) => {
          toast({
            title: "Error importing classes!",
            description: err,
            ...ERROR_TOAST_OPTIONS,
          });
        });

      // TODO: Continue work on importing URLs
    }
  }, [share, toast]);

  return null;
};

const Order = () => {
  const isBiggerThanXl = useMatches({ base: false, xl: true });
  const _miscState = useSelector((state: RootState) => state.misc);
  const [miscState, setMiscState] = useState<MiscState | null>(null);
  const _dualMode = useSelector((state: RootState) => state.misc.dualMode);
  const [dualMode, setDualMode] = useState(true);
  const _offset = useSelector((state: RootState) => state.misc.offset);
  const [offset, setOffset] = useState(0);
  useEffect(() => {
    setDualMode(_dualMode);
  }, [_dualMode]);

  useEffect(() => {
    setMiscState(_miscState);
  }, [_miscState]);
  useEffect(() => {
    setOffset(_offset);
  }, [_offset]);


  const toast = useToast();
  const user = useSelector((state: RootState) => state.user);

  const [link, setLink] = useState("");
  const isError =
    !link.startsWith("https://nusmods.com/timetable/sem") && !link.includes('shorten.nusmods.com') && link !== "";

  const [isSubmitting, setIsSubmitting] = useState(false);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    const result: ImportResponseData = await sendPOST("/api/import", {
      url: link,
    });

    const data = result.data;

    if (!data) {
      setIsSubmitting(false);
      return toast({
        title: "Error importing classes!",
        description: result.error,
        ...ERROR_TOAST_OPTIONS,
      });
    }

    toast({
      title: "Classes imported",
      ...SUCCESS_TOAST_OPTIONS,
    });
    dispatch(classesActions.setState(data));
    setIsSubmitting(false);
  };

  const [selectedModules, setSelectedModules] = useState<Option[]>([]);

  const handleSelectChange = (newValue: Option[]) => {
    setSelectedModules(newValue);
    setTimeout(() => { });
  };

  const data = useSelector((state: RootState) => state.classesInfo);

  // fetch the list of modules from nusmods
  const [moduleList, setModuleList] = useState<ModuleCondensed[]>();

  useEffect(() => {
    fetch(`https://api.nusmods.com/v2/${ay || "2023-2024"}/moduleList.json`)
      .then((res) => res.json())
      .then((data) => {
        setModuleList(data);
      })
      .catch((err) => {
        toast({
          title: "Error fetching modules!",
          description: err,
          ...ERROR_TOAST_OPTIONS,
        });
      });
  }, []);

  // custom filter to prevent duplicate modules from appearing
  const filterSelectedModules = (option: Option) =>
    !(
      selectedModules.map((sel) => sel.value).includes(option.value) ||
      data.moduleOrder.includes(option.value)
    );

  const loadOptions = (inputValue: string) =>
    new Promise<any[]>((resolve) => {
      if (!moduleList) return resolve([]);

      const sanitizedValue = inputValue.trim().toUpperCase();
      if (inputValue.length < 3 || inputValue.length > 8) {
        resolve([]);
        return;
      }

      const matchedModules = moduleList.filter((module) =>
        module.moduleCode.includes(sanitizedValue)
      );

      if (!matchedModules.length) return resolve([]);

      // Request from internal database
      sendPOST(`/api/modules`, {
        modules: matchedModules,
      }).then((result: ModulesResponseData) => {
        if (!result.success || !result.data)
          return toast({
            title: "Error fetching modules!",
            description: result.error,
            ...ERROR_TOAST_OPTIONS,
          });

        const options = Object.keys(result.data).map((key) => ({
          value: key,
          label: key,
        }));

        // filter the options to remove a) already selected b) already in classesSelected
        const filteredOptions = options.filter(
          (option) =>
            !(
              selectedModules
                .map((sel) => sel.value)
                .includes(option.value) ||
              data.moduleOrder.includes(option.value)
            )
        );

        // Group the options by module code
        const groupedOptions: {
          label: string;
          options: Option[];
        }[] = [];

        filteredOptions.forEach((option) => {
          if (
            !groupedOptions.find(
              (opt) => opt.label === option.label.split(":")[0]
            )
          ) {
            groupedOptions.push({
              label: option.label.split(":")[0],
              options: [option],
            });
          } else {
            groupedOptions
              .find(
                (opt) =>
                  opt.label === option.label.split(":")[0]
              )
              ?.options.push(option);
          }
        });

        resolve(groupedOptions);
      });
    });

  const dispatch = useDispatch();
  const addModules = async () => {
    if (!selectedModules.length) return;
    const modules = selectedModules.map((module) => module.value);

    // when user adds modules, send request to retrieve the classInfo for that
    const response: ModulesResponseData = await sendPOST("/api/modules", {
      modules: modules.map((module) => ({
        moduleCode: module.split(":")[0],
      })),
    });

    if (!response.success || !response.data)
      return alert("Unexpected error");

    dispatch(classesActions.addAvailableClasses(response.data));

    // note: this must be AFTER add availalbe classes, beacuse we don't want other code to try to access a non-existent class
    // when the other components update

    dispatch(classesActions.addModules(modules));
    setSelectedModules([]);
  };

  const [showAdditionalDetails, { toggle }] = useDisclosure(false);

  // Update the displayed link whenever the modules changes
  const [timetableLink, setTimetableLink] = useState("");
  useEffect(() => {
    if (Object.keys(data.selectedClasses).length === 0) {
      setTimetableLink("");
    } else {
      setTimetableLink(
        generateLink({ ...data.selectedClasses, ...data.nonBiddable })
      );
    }
  }, [data]);

  // the previous previous last updated time
  // Note: Store all this data in a Ref.
  // Refs are memory-based, so even in a callback, even if it's not recreated, we will have access to the latest data.
  const lastLastUpdatedReference = useRef(data.lastUpdated);
  const classesStateReference = useRef(data);
  useEffect(() => {
    classesStateReference.current = data;
  }, [data]);
  const [alertNewer, setAlertNewer] = useState<number | null>();
  const [alertOlder, setAlertOlder] = useState<number | null>();
  // Set a timeout that will fire after 15 seconds.
  // restarts the timer when the user changes again.
  useEffect(() => {
    if (!user) return;
    const timeout = setTimeout(() => {
      // update the firebase
      // only update the cloud if the user has dismissed the alert that the data timing is behind.
      // check if there is a sync conflict first.

      const docRef = doc(
        fireDb,
        SYNC_COLLECTION_NAME,
        user.id.toString()
      );

      if (!alertNewer && !alertOlder) {
        // Check if the firebase data is newer than the local data
        // If it is, then we should alert the user that their data is behind.
        // If it isn't, then we can just overwrite.

        // Consider this scenario
        // On computer A: user changes some data. A is synced to Firebase.
        // On computer B: user downloads the data. B is synced to Firebase.
        // On computer A: user changes more data. A is synced to Firebase and firebase is updated.
        // On computer B: B is no longer synced to firebase (Firebase is ahead) user changes some data. This data CANNOT be uploaded.
        const docDb = getDoc(docRef);

        docDb.then((d) => {
          if (!d.exists()) {
            // user has no data in firebase
            uploadLocalData();
            return;
          }
          const fireData = d.data() as ClassState;
          // check if the latest firebase data is not the same as the last updated before the latest change
          if (
            fireData.lastUpdated !==
            lastLastUpdatedReference.current
          ) {
            // alert error
            // sync conflict!
            if (
              fireData.lastUpdated >
              classesStateReference.current.lastUpdated
            ) {
              // cloud is NEWER

              setAlertNewer(fireData.lastUpdated);
            } else {
              // cloud is OLDER

              setAlertNewer(fireData.lastUpdated);
            }
          } else {
            console.log("Data uploaded to cloud");
            uploadLocalData();
          }
        });
      }
    }, 5000);

    return () => clearTimeout(timeout);
  }, [data, user, alertNewer, alertOlder]);

  // When the user loads the page, check to see if they have newer data in Firebase.
  useEffect(() => {
    // only if they're logged in
    if (!user) return;
    const docRef = doc(fireDb, SYNC_COLLECTION_NAME, user.id.toString());
    // try to get the doc
    const docData = getDoc(docRef);
    docData.then((d) => {
      if (!d.exists()) {
        // the data doesn't exist in the state, copy over the data from the redux store
        // const classesInfo = classesStateReference.current;
        // setDoc(docRef, classesInfo);
      } else {
        const cloudClassesInfo = d.data() as ClassState;

        // if AY and SEM are different, delete the data.
        if (
          cloudClassesInfo.AY !== ay ||
          cloudClassesInfo.SEM !== sem
        ) {
          deleteDoc(docRef);
          return;
        } else {
          // if the data in the server is NEWER, check if the user wants to overwrite local data.
          if (
            cloudClassesInfo.lastUpdated >
            classesStateReference.current.lastUpdated
          ) {
            setAlertNewer(cloudClassesInfo.lastUpdated);
          } else if (
            cloudClassesInfo.lastUpdated <
            classesStateReference.current.lastUpdated
          ) {
            // the data in the cloud is OLDER. Do we want to overwrite local?

            setAlertOlder(cloudClassesInfo.lastUpdated);
          } else {
            setAlertNewer(null);
            setAlertOlder(null);
          }
        }
      }
    });
  }, [user]);

  /**
   * The user decides to replace local data with that in Firebase.
   */
  const replaceLocalData = () => {
    if (!user) return;
    const docRef = doc(fireDb, SYNC_COLLECTION_NAME, user.id.toString());
    const docData = getDoc(docRef);

    docData.then((d) => {
      const fireData = d.data() as ClassState;
      dispatch(classesActions.setState(fireData));
      classesStateReference.current = fireData;
      lastLastUpdatedReference.current = fireData.lastUpdated;
      setAlertNewer(null);
      setAlertOlder(null);
    });
  };

  /**
   * The user decides to upload local data to the cloud, overriding any data in it.
   */
  const uploadLocalData = () => {
    if (!user) return;
    const classesInfo = classesStateReference.current;
    const docRef = doc(fireDb, SYNC_COLLECTION_NAME, user?.id.toString());

    setAlertNewer(null);
    setAlertOlder(null);
    setDoc(docRef, classesInfo);

    // update the last updated reference
    lastLastUpdatedReference.current = classesInfo.lastUpdated;
  };

  const steps = [
    {
      title: "Rank & add courses",
      description: "Rank each course according to how much you want it",
    },
    {
      title: "Rank & add classes",
      description:
        "Rank each class in each course according to how much you want it",
    },
    {
      title: "Computed ranking",
      description: "View the generated optimized ranking",
    },
    {
      title: "Export to EduRec",
      description: "Export the generated ranking to EduRec",
    },
  ];
  const [activeStep, setActiveStep] = useState(1);

  const [shareLink, setShareLink] = useState("");
  const clipboard = useClipboard();
  const hasCopied = clipboard.copied;

  const clickedCopy = () => {
    setActiveStep(4);
    clipboard.copy(shareLink);
  };

  // handle onboarding stuff (TODO - add guide)
  const beginOnboarding = () => {
    step1Ref.current?.scrollIntoView({ behavior: "smooth" });
  };

  // refs for each step
  const step1Ref = useRef<HTMLDivElement>(null);
  const step2Ref = useRef<HTMLDivElement>(null);
  const step3Ref = useRef<HTMLDivElement>(null);
  const step4Ref = useRef<HTMLDivElement>(null);

  const classesInfo = useSelector((state: RootState) => state.classesInfo);

  useEffect(() => {
    if (!classesInfo) return;
    // check if step 1 is done (at least 1 module selected)

    // check if step 2 and 3 is done (at least 1 class selected )
    if (Object.keys(classesInfo.selectedClasses).length) {
      setActiveStep(3);
    } else if (classesInfo.moduleOrder.length) {
      setActiveStep(1);
    } else {
      setActiveStep(0);
    }
    // check if step 2 is done (at least 1 class selected)
  }, [classesInfo]);

  const DetailsButton = (
    <Tooltip label="Show additional details such as vacancies">
      <Button
        size="xs"
        color="teal"
        variant={showAdditionalDetails ? "filled" : "subtle"}
        onClick={toggle}
        w={90}
        ml={8}
      >
        {showAdditionalDetails ? "Hide" : "View"} details
      </Button>
    </Tooltip>
  );

  // I appreciate NUSMods for giving the code for this section.
  // Code located in: src/views/components/KeyboardShortcuts.tsx
  // to let the user scroll to each step easily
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
    bind("`", "Go to top of page", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
    bind("1", "Go to step 1", () => {
      step1Ref.current?.scrollIntoView({ behavior: "smooth" });
    });
    bind("2", "Go to step 2", () => {
      step2Ref.current?.scrollIntoView({ behavior: "smooth" });
    });
    bind("3", "Go to step 3", () => {
      step3Ref.current?.scrollIntoView({ behavior: "smooth" });
    });
    bind("4", "Go to step 4", () => {
      step4Ref.current?.scrollIntoView({ behavior: "smooth" });
    });
    return () => {
      shortcuts.current.forEach(({ key }) => Mousetrap.unbind(key));
      shortcuts.current = [];
    };
  }, []);

  const [showShortcuts, setShowShortcuts] = useState(false);

  useEffect(() => {
    setShowShortcuts(!isMobile);
  }, [isMobile]);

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
        title="Rank Tutorial Video"
        styles={{ title: { fontWeight: 700, fontSize: "1.125rem" } }}
      >
        <AspectRatio ratio={16 / 9}>
          <iframe
            width="560"
            height="315"
            src="https://www.youtube.com/embed/aE4eNiOIm4M"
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

  const Wrapper = dualMode ? FullPage : ContainedPage;


  // ------------- LEGEND --------------
  // generate a colour map for the modules selected
  let colorList: string[] = []
  const [colorMap, setColorMap] = useState<(string | null)[]>([])
  useEffect(() => {
    setColorMap(classesInfo.colorMap)
  }, [classesInfo.colorMap])

  colorMap.forEach((mclt, index) => {
    // cap at 3
    if (mclt != null && colorList.length < 3) colorList.push(getModuleColor(colorMap, mclt))
  })




  // Header of each ranking step: title + description, with optional details toggle
  const stepHeader = (index: number, withDetails = true) => (
    <Flex align="center" justify="space-between">
      <Box>
        <Text fw={600}>{steps[index].title}</Text>
        <Text fz="sm" c="dimmed">
          {steps[index].description}
        </Text>
      </Box>
      {withDetails && DetailsButton}
    </Flex>
  );

  const stepBullet = (index: number) =>
    index < activeStep ? <TbCheck size={16} /> : <Text fz="sm" fw={700}>{index + 1}</Text>;

  const modifyingColor = miscState?.timetableModifyingMode
    ? getModuleColor(
      colorMap,
      `${miscState.timetableModifyingMode.moduleCode}: ${miscState.timetableModifyingMode.lessonType}`
    )
    : "blue";

  return (
    <FullPage>
      <Suspense fallback={null}>
        <ShareImportHandler />
      </Suspense>
      <Container size="lg">
        {(alertNewer || alertOlder) && (
          <Alert color="orange" icon={<TbAlertTriangle />}>
            <Flex justify="space-between" align="center" gap={8} wrap="wrap">
              <Box style={{ flexGrow: 1 }}>
                {alertNewer
                  ? <>A newer version of your ranking has been detected in the cloud (uploaded{" "}
                    {formatTimeElapsed(new Date(alertNewer).toString())}).</>
                  : <>An older version of your ranking has been detected in the cloud (uploaded{" "}
                    {formatTimeElapsed(new Date(alertOlder!).toString())}).</>}
              </Box>
              <Group gap={8} justify="flex-end" miw={160}>
                <Button size="xs" color="red" onClick={replaceLocalData}>
                  Download cloud
                </Button>
                <Button size="xs" color="red" onClick={uploadLocalData}>
                  Upload local
                </Button>
              </Group>
            </Flex>
          </Alert>
        )}
        <Alert color="green" icon={<TbCircleCheck />}>
          TutReg has been updated for AY26/27 Sem 1!
        </Alert>
        <CTA_GENERAL
          title="🥇 Rank your classes"
          description="Not sure how to rank your classes for Tutorial Registration? Use this tool to generate the most optimal ranking for you, based on your preferences!"
          image={OrderImage}
          ButtonLeft={
            <Button fw={400} px={24} onClick={beginOnboarding}>
              Get started
            </Button>
          }
          ButtonRight={HOW_IT_WORKS}
        />
      </Container>

      <Box
        className={classes.layout}
        style={{ "--order-columns": dualMode ? `${1 + offset}fr ${1 - offset}fr` : "1fr" } as React.CSSProperties}
      >
        <Container size={dualMode ? "100%" : "lg"} w="100%" fluid={dualMode}>
          <Stack>
            <Timeline active={activeStep} bulletSize={28} lineWidth={2}>
              <Timeline.Item ref={step1Ref} bullet={stepBullet(0)} title={stepHeader(0)}>
                <Stack p={4} mt={8}>
                  <form onSubmit={handleSubmit}>
                    <Flex justify="space-between" gap={12} align="flex-start">
                      <TextInput
                        style={{ flexGrow: 1 }}
                        placeholder="https://shorten.nusmods.com/?... OR https://nusmods.com/timetable/sem-1/share?..."
                        value={link}
                        onChange={(e) => setLink(e.currentTarget.value)}
                        description="Paste the timetable link you send to your friends!"
                        inputWrapperOrder={["label", "input", "description", "error"]}
                        error={isError ? "Invalid share link!" : undefined}
                      />
                      <Tooltip
                        withArrow
                        multiline
                        w={240}
                        ta="center"
                        label="Importing a new timetable will clear your previously selected courses, if any!"
                      >
                        <Button type="submit" disabled={!link} loading={isSubmitting} w={85} style={{ flexShrink: 0 }}>
                          Import
                        </Button>
                      </Tooltip>
                    </Flex>
                  </form>
                  <Divider label={<Text fw={600}>or</Text>} labelPosition="center" />
                  <form onSubmit={(e) => e.preventDefault()}>
                    <Flex gap={12} align="flex-start">
                      <Box style={{ flex: 1 }}>
                        <ModuleSelect
                          onSelect={handleSelectChange}
                          additionalFilter={filterSelectedModules}
                          isMulti
                          hideNonBiddable={true}
                        />
                      </Box>
                      <Button onClick={() => addModules()} type="submit" w={85}>
                        Add
                      </Button>
                    </Flex>
                  </form>
                  <ModuleSortContainer showAdditionalDetails={showAdditionalDetails} />
                </Stack>
              </Timeline.Item>
              <Timeline.Item ref={step2Ref} bullet={stepBullet(1)} title={stepHeader(1)}>
                <Stack p={4} mt={8}>
                  <ClassSortContainer showAdditionalDetails={showAdditionalDetails} />
                </Stack>
              </Timeline.Item>
              <Timeline.Item ref={step3Ref} bullet={stepBullet(2)} title={stepHeader(2)}>
                <Stack p={4} mt={8}>
                  <ResultContainer
                    showAdditionalDetails={showAdditionalDetails}
                    setShareLink={setShareLink}
                  />
                </Stack>
              </Timeline.Item>
              <Timeline.Item
                ref={step4Ref}
                bullet={stepBullet(3)}
                title={stepHeader(3, false)}
              />
            </Timeline>
            <Stack p={4}>
              <Box>
                <Flex fw={600} mb={8} ml={8} wrap="wrap">
                  Export link
                  <Popover withArrow shadow="md" width={300}>
                    <Popover.Target>
                      <Text
                        component="span"
                        ml={8}
                        fw={400}
                        style={{ borderBottom: "2px dotted", cursor: "help" }}
                      >
                        to Tutreg Companion Extension
                      </Text>
                    </Popover.Target>
                    <Popover.Dropdown>
                      <Text fz="sm">
                        The Tutreg Companion Extension helps you import the ranking of
                        classes you just made above into EduRec with just two button
                        presses.
                      </Text>
                      <Group justify="flex-end" gap={8} mt={12}>
                        <Button
                          component="a"
                          href="https://chrome.google.com/webstore/detail/tutreg-companion-extensio/alklihigfndbjjihbglpfpadlmkcgdja"
                          target="_blank"
                          rel="noopener noreferrer"
                          size="xs"
                          color="orange"
                        >
                          Get extension
                        </Button>
                        <Button component={NextLink} href="/extension" size="xs">
                          Learn more
                        </Button>
                      </Group>
                    </Popover.Dropdown>
                  </Popover>
                </Flex>
                <TextInput
                  readOnly
                  value={shareLink}
                  onClick={clickedCopy}
                  leftSection={<TbCopy />}
                  rightSectionWidth={84}
                  rightSection={
                    <Button
                      size="compact-sm"
                      onClick={clickedCopy}
                      w={70}
                      color={hasCopied ? "green" : "gray"}
                      variant={hasCopied ? "filled" : "light"}
                    >
                      {hasCopied ? "Copied!" : "Copy"}
                    </Button>
                  }
                />
              </Box>
            </Stack>

            {showShortcuts && (
              <Text mt={40} fw={300} ta="right" fz="sm">
                Pst, did you know you can press <Kbd>1</Kbd> <Kbd>2</Kbd> <Kbd>3</Kbd>{" "}
                <Kbd>4</Kbd> to jump steps?
              </Text>
            )}
          </Stack>
        </Container>
        <Box className={classes.timetablePane}>
          <LiveTimetable />
          <Flex justify="flex-end" mt={12}>
            {isBiggerThanXl && (
              <Group gap={8}>
                {dualMode ? (
                  <Flex justify="center" gap="0.25rem">
                    <Tooltip label="Decrease the size of the timetable view">
                      <ActionIcon
                        disabled={offset >= 0.6}
                        onClick={() => dispatch(miscActions.setOffset(Math.min(offset + 0.1, 0.6)))}
                        variant="light"
                        size="lg"
                        aria-label="Decrease timetable size"
                      >
                        <TbZoomOut />
                      </ActionIcon>
                    </Tooltip>
                    <Tooltip label="Increase the size of the timetable view">
                      <ActionIcon
                        disabled={offset <= -0.6}
                        onClick={() => dispatch(miscActions.setOffset(Math.max(offset - 0.1, -0.6)))}
                        variant="light"
                        size="lg"
                        aria-label="Increase timetable size"
                      >
                        <TbZoomIn />
                      </ActionIcon>
                    </Tooltip>
                  </Flex>
                ) : (
                  <></>
                )}
                <Button
                  onClick={() => {
                    dispatch(miscActions.setDualMode(!dualMode));
                    dispatch(miscActions.setTimetableModifyingMode(null));
                  }}
                  color="teal"
                  size="sm"
                  rightSection={
                    !dualMode ? (
                      <Badge
                        size="sm"
                        style={{
                          background:
                            "linear-gradient(135deg, #ffd6e7 0%, #ffe7c7 18%, #fff6bf 36%, #d9ffd6 54%, #d6f0ff 72%, #ead6ff 90%, #ffd6e7 100%)",
                          color: "#111",
                        }}
                      >
                        NEW
                      </Badge>
                    ) : null
                  }
                >
                  {dualMode ? "Switch to single view" : "Switch to dual view"}
                </Button>
              </Group>
            )}
          </Flex>
        </Box>
      </Box>

      {miscState &&
        document.getElementById("live-timetable-legend") &&
        createPortal(
          <Flex justify="space-between">
            {!miscState.timetableModifyingMode ? (
              <Box style={{ display: "grid", gridTemplateColumns: "64px 1fr", alignItems: "center", columnGap: 16 }}>
                <Group justify="flex-end" gap={4}>
                  {colorList.map((color, index) => (
                    <Swatch key={`solid-${index}`} color={color} fill="solid" />
                  ))}
                </Group>
                <Tooltip multiline w={300} label="These are the classes that you intend to bid for in Tutorial Registration. Solid colours indicate your top choices.">
                  <Text>
                    Biddable classes (first choice) <TbHelpCircle size={14} />
                  </Text>
                </Tooltip>
                <Group justify="flex-end" gap={4}>
                  {colorList.map((color, index) => (
                    <Swatch key={`subtle-${index}`} color={color} fill="subtle" />
                  ))}
                </Group>
                <Tooltip multiline w={300} label="These are the classes that you intend to bid for in Tutorial Registration. Subtle colours indicate your lower choices.">
                  <Text>
                    Biddable classes (not first choice) <TbHelpCircle size={14} />
                  </Text>
                </Tooltip>
                <div className={classes.stripes} />
                <Tooltip multiline w={300} label="These are reference classes that you do not intend to bid for in Tutorial Registration. They are added to your timetable for reference only.">
                  <Text>
                    Reference classes <TbHelpCircle size={14} />
                  </Text>
                </Tooltip>
              </Box>
            ) : (
              <Box style={{ display: "grid", gridTemplateColumns: "64px 1fr", alignItems: "center", columnGap: 16 }}>
                <Group justify="flex-end">
                  <Swatch color={modifyingColor} fill="solid" />
                </Group>
                <Text>
                  Classes you&apos;ve selected for {miscState.timetableModifyingMode.moduleCode}:{" "}
                  {miscState.timetableModifyingMode.lessonType}
                </Text>
                <Group justify="flex-end">
                  <Swatch color={modifyingColor} fill="outline" />
                </Group>
                <Text>Other classes you can select (click to select)</Text>
                <div className={classes.stripes} />
                <Text>
                  Classes not relating to {miscState.timetableModifyingMode.moduleCode}:{" "}
                  {miscState.timetableModifyingMode.lessonType}
                </Text>
              </Box>
            )}
            <Group gap="0.8rem">
              <Image src={logo.src} alt="Tutreg Logo" w={30} h={30} />
              <Title order={4} fz="md">
                tutreg.com
              </Title>
            </Group>
          </Flex>,
          document.getElementById("live-timetable-legend")!
        )}
    </FullPage>
  );
};

/** Legend swatch matching the timetable slot fill modes. */
const Swatch: React.FC<{ color: string; fill: "solid" | "subtle" | "outline" }> = ({ color, fill }) => (
  <div
    className={classes.swatch}
    style={
      fill === "solid"
        ? { backgroundColor: `var(--mantine-color-${color}-filled)` }
        : fill === "subtle"
          ? { backgroundColor: `var(--mantine-color-${color}-light)` }
          : { borderColor: `var(--mantine-color-${color}-outline)` }
    }
  />
);

export default Order;
