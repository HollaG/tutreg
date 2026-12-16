import { NextResponse } from "next/server";
import { getOpenSwaps } from "../../../lib/swap";
import type { GetSwapDataResponse } from "../../../types/api";

export async function GET() {
  try {
    const openSwaps = await getOpenSwaps();
    return NextResponse.json<GetSwapDataResponse>({
      success: true,
      data: { openSwaps },
    });
  } catch (e) {
    console.log(e);
    return NextResponse.json<GetSwapDataResponse>(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
