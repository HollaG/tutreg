import type { Metadata } from "next";
import { cache } from "react";
import type { TelegramUser } from "telegram-login-button";
import { encodeLessonTypeToShorthand } from "../../../lib/functions";
import { getSwapData, getSwapRequestors } from "../../../lib/swap";
import type { GetSwapClassesData } from "../../../types/api";
import SwapDetail from "./SwapDetail";

type Props = { params: Promise<{ swapId: string }> };

// Shared between generateMetadata and the page so the DB is only hit once per request.
const loadSwap = cache(
  async (swapId: string): Promise<GetSwapClassesData | undefined> => {
    try {
      // Serialize Date objects to strings before handing them to the client component
      return JSON.parse(JSON.stringify(await getSwapData(Number(swapId))));
    } catch (e) {
      console.log(e);
      return undefined;
    }
  }
);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { swapId } = await params;
  const data = await loadSwap(swapId);
  if (!data) return { title: "tutreg.com | Swap Request" };

  const { swap, desiredClasses } = data;
  const summary = `Swap request for ${swap.moduleCode} ${encodeLessonTypeToShorthand(
    swap.lessonType
  )} [${swap.classNo}] to one of ${desiredClasses
    .map(
      (c) =>
        `${c.moduleCode} ${encodeLessonTypeToShorthand(c.lessonType)} [${c.classNo}]`
    )
    .join(", ")}`;

  return {
    title: "tutreg.com | Swap Request",
    description: summary,
  };
}

export default async function SwapDetailPage({ params }: Props) {
  const { swapId } = await params;
  const response = await loadSwap(swapId);

  let users: TelegramUser[] = [];
  try {
    users = await getSwapRequestors(swapId);
  } catch (e) {
    console.log(e);
  }

  return <SwapDetail swapId={swapId} response={response} users={users} />;
}
