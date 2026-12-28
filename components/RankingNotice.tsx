import { Button, Text } from "@chakra-ui/react";
import { useState } from "react";
import {
  deleteSavedRankings,
  isOptedOut,
  mayHaveSavedRankings,
  optIn,
  optOut,
} from "../lib/rankingClient";
import { getCollectionStatus } from "../lib/rankingRounds";

const formatStartDate = (date: Date) =>
  date.toLocaleDateString("en-SG", {
    day: "numeric",
    month: "long",
    timeZone: "Asia/Singapore",
  });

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
        {status.phase === "upcoming"
          ? `From ${formatStartDate(status.startsAt)}, we will save your ranking without your name to estimate class demand.`
          : "We save your ranking without your name to estimate class demand."}{" "}
        {action("Don't save mine", optOut)}
      </>
    );
  }

  return (
    <Text mt={2} ml={2} fontSize="sm" role="status">
      {content}
    </Text>
  );
};

export default RankingNotice;
