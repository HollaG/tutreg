import { NextResponse } from "next/server";
import executeQuery from "../../../../lib/db";
import { type RankingChoice, summariseDemand } from "../../../../lib/rankings";
import type { DemandResponse } from "../../../../types/api";

const respond = (status: number, body: DemandResponse) =>
  NextResponse.json<DemandResponse>(body, { status });

// Public totals per class, e.g. /api/rankings/demand?round=1
// Never return browser IDs from here.
export async function GET(req: Request) {
  const round = Number(new URL(req.url).searchParams.get("round") ?? 1);
  if (round !== 1 && round !== 2)
    return respond(400, { success: false, error: "Round must be 1 or 2!" });

  try {
    const rows: { choices: string | RankingChoice[] }[] = await executeQuery({
      query: `SELECT choices FROM ranking_submission WHERE ay = ? AND sem = ? AND round = ?`,
      values: [process.env.NEXT_PUBLIC_AY, process.env.NEXT_PUBLIC_SEM, round],
    });
    // The database driver may return JSON columns as strings.
    const rankings: RankingChoice[][] = rows.map(({ choices }) =>
      typeof choices === "string" ? JSON.parse(choices) : choices,
    );

    return respond(200, {
      success: true,
      data: {
        round,
        totalRankings: rankings.length,
        classes: summariseDemand(rankings),
        rankings,
      },
    });
  } catch (e) {
    console.log(e);
    return respond(500, { success: false, error: "Internal server error." });
  }
}
