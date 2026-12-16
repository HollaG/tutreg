import { getOpenSwaps } from "../../lib/swap";
import type { GetSwapClassesData } from "../../types/api";
import SwapList from "./SwapList";

// Swaps change constantly; always render on request.
export const dynamic = "force-dynamic";

export default async function SwapPage() {
  let openSwaps: GetSwapClassesData[] = [];
  try {
    // Serialize Date objects to strings before handing them to the client component
    openSwaps = JSON.parse(JSON.stringify(await getOpenSwaps()));
  } catch (e) {
    console.error("Error fetching swap data:", e);
  }

  return <SwapList openSwaps={openSwaps} />;
}
