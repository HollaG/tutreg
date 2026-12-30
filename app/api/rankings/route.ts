import { NextResponse } from "next/server";
import executeQuery from "../../../lib/db";
import { getCollectionStatus } from "../../../lib/rankingRounds";
import { buildChoices, isUuid, parseRanking } from "../../../lib/rankings";
import type { RankingResponse } from "../../../types/api";

// Privacy: a browser ID is all it takes to change or delete a ranking, so treat it
// like a password. Never log request bodies, and never store or log who sent them.

const respond = (status: number, body: RankingResponse) =>
  NextResponse.json<RankingResponse>(body, { status });

const fail = (status: number, error: string) =>
  respond(status, { success: false, error });

const serverError = (action: string, e: unknown) => {
  // Only the code: MySQL errors also carry the full query, including the browser ID.
  const code = (e as { code?: unknown } | null)?.code ?? "unknown error";
  console.error(`Failed to ${action} ranking: ${code}`);
  return fail(500, "Internal server error, please try again.");
};

export async function POST(req: Request) {
  const { browserId, ranking } = (await req.json().catch(() => null)) ?? {};
  if (!isUuid(browserId)) return fail(400, "Invalid browser ID!");

  const ranked = parseRanking(ranking);
  if (!ranked) return fail(400, "Invalid ranking!");

  const choices = buildChoices(ranked);
  const status = getCollectionStatus();
  if (status.phase !== "open")
    return respond(200, { success: true, data: { saved: false } });

  const ay = process.env.NEXT_PUBLIC_AY;
  const sem = process.env.NEXT_PUBLIC_SEM;

  try {
    // Nothing left to bid for, so remove this round's ranking. Other rounds are kept.
    if (!choices.length) {
      await executeQuery({
        query: `DELETE FROM ranking_submission WHERE browser_id = ? AND ay = ? AND sem = ? AND round = ?`,
        values: [browserId, ay, sem, status.round],
      });
      return respond(200, { success: true, data: { saved: true } });
    }

    // Only `choices` is updated, so later changes keep the faculty, year and outcome.
    await executeQuery({
      query: `INSERT INTO ranking_submission (browser_id, ay, sem, round, choices) VALUES (?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE choices = VALUES(choices)`,
      values: [browserId, ay, sem, status.round, JSON.stringify(choices)],
    });

    return respond(200, { success: true, data: { saved: true } });
  } catch (e) {
    return serverError("save", e);
  }
}

export async function DELETE(req: Request) {
  const { browserId } = (await req.json().catch(() => null)) ?? {};
  if (!isUuid(browserId)) return fail(400, "Invalid browser ID!");

  try {
    await executeQuery({
      query: `DELETE FROM ranking_submission WHERE browser_id = ?`,
      values: [browserId],
    });
    return respond(200, { success: true });
  } catch (e) {
    return serverError("delete", e);
  }
}
