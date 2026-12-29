import {
  Box,
  Button,
  Collapse,
  Stack,
  Text,
  useColorModeValue,
} from "@chakra-ui/react";
import { useState } from "react";
import {
  deleteSavedRankings,
  isOptedOut,
  mayHaveSavedRankings,
  optIn,
  optOut,
} from "../lib/rankingClient";
import { getCollectionStatus } from "../lib/rankingRounds";

const readPreference = () => {
  try {
    return { optedOut: isOptedOut(), hasSaved: mayHaveSavedRankings() };
  } catch {
    return null; // localStorage is blocked, so rankings are never saved
  }
};

/**
 * Tells the user that their ranking is saved, and lets them opt out.
 * Reads localStorage on first render, so it must not be server-rendered.
 */
const RankingNotice = () => {
  const [status] = useState(() => getCollectionStatus());
  const [preference, setPreference] = useState(readPreference);
  const [isBusy, setIsBusy] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);
  const [learnMore, setLearnMore] = useState(false);

  const bg = useColorModeValue("gray.100", "gray.700"); // light, dark

  if (status.phase === "unscheduled" || !preference) return null;
  const { optedOut, hasSaved } = preference;

  const run = async (action: () => unknown) => {
    setIsBusy(true);
    setHasFailed(false);
    try {
      await action();
    } catch {
      setHasFailed(true);
    }
    setPreference(readPreference());
    setIsBusy(false);
  };

  const action = (label: string, onClick: () => unknown) => (
    <Button
      variant="link"
      size="sm"
      colorScheme="blue"
      verticalAlign="baseline"
      isDisabled={isBusy}
      onClick={() => run(onClick)}
    >
      {label}
    </Button>
  );

  let content: React.ReactNode;
  if (isBusy) {
    content = "Updating your choice...";
  } else if (optedOut && hasSaved) {
    content = (
      <>
        Your rankings aren&apos;t being saved, but we couldn&apos;t delete what
        was saved before. {action("Try again", deleteSavedRankings)} or{" "}
        {action("turn saving back on", optIn)}
      </>
    );
  } else if (status.phase === "ended") {
    if (!hasSaved) return null;
    content = (
      <>
        {hasFailed
          ? "We couldn't delete your saved ranking. "
          : "We saved your ranking without your name to estimate class demand. "}
        {action(hasFailed ? "Try again" : "Delete mine", deleteSavedRankings)}
      </>
    );
  } else if (optedOut) {
    content = (
      <>
        Your rankings aren&apos;t being saved.{" "}
        {action("Turn saving back on", optIn)}
      </>
    );
  } else {
    content = (
      <>
        {hasFailed && "We couldn't save your choice. Please try again. "}
        We save your ranking without your name to estimate class demand.{" "}
        {action("Don't save mine", optOut)}
        <span style={{ display: "inline-block", width: "10px" }} />
        {action("Learn more", () => setLearnMore((prev) => !prev))}
      </>
    );
  }

  return (
    <>
      <Text mt={2} ml={2} fontSize="sm" role="status">
        {content}
      </Text>
      <Collapse in={learnMore}>
        <Box mt={4}></Box>
        <Stack bgColor={bg} borderRadius={"md"} padding="4" style={{}}>
          <Text fontWeight={"bold"}>[Beta] Class Demand Estimation</Text>

          <Text mt={1}>
            NUS doesn't publish demand for Tutorial rounds (though they do for
            Course rounds), so tutreg.com is trialling a new feature to estimate
            the demand during tutorial rounds.
          </Text>
          <Text>
            tutreg.com received <mark>6.8k</mark> users last semester. NUS
            currently has ~31k students, so this represents 22% of the undergrad
            student population, which potentially is sufficient to provide a
            rough demand estimate.
          </Text>
          <Text mt={1}>
            As of 29 Dec, we are in 'data-collection' stage. We currently only
            collect the generated link, which contains your classes and your
            ranking. As we get closer to Round 1, preliminary data analysis will
            reveal the usefulness of the data.
          </Text>
          <Text mt={2}>
            To improve the accuracy, please spread the word about tutreg.com to
            your fellow classmates!
          </Text>
        </Stack>
      </Collapse>
    </>
  );
};

export default RankingNotice;
