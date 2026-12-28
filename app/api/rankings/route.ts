import { NextResponse } from "next/server";
import executeQuery from "../../../lib/db";
import { getCollectionStatus } from "../../../lib/rankingRounds";
import {
  buildChoices,
  ClassSizeRow,
  isUuid,
  parseShareLink,
} from "../../../lib/rankings";
import type { RankingResponse } from "../../../types/api";

// Privacy: a browser ID is all it takes to change or delete a ranking, so treat it
// like a password. Never log request bodies, and never store or log who sent them.

const MAX_BODY_BYTES = 16 * 1024;

const respond = (status: number, body: RankingResponse) =>
  NextResponse.json<RankingResponse>(body, { status });

const fail = (status: number, error: string) =>
  respond(status, { success: false, error });

// Kept in memory only, so this assumes one long-running server process.
const RATE_LIMIT = 10;
const RATE_WINDOW_MS = 60 * 1000;
const MAX_TRACKED = 10000;
const requestCounts = new Map<string, { count: number; resetAt: number }>();

const isRateLimited = (key: string) => {
  const now = Date.now();
  if (requestCounts.size >= MAX_TRACKED) {
    for (const [oldKey, { resetAt }] of requestCounts) {
      if (resetAt <= now) requestCounts.delete(oldKey);
    }
  }

  const entry = requestCounts.get(key);
  if (!entry || entry.resetAt <= now) {
    requestCounts.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > RATE_LIMIT;
};

type ParsedBody =
  | { body: Record<string, unknown> }
  | { status: 400 | 413; error: string };

// Reads the body in chunks so an oversized one is rejected without buffering it all.
const readBody = async (req: Request): Promise<ParsedBody> => {
  const tooLarge = { status: 413, error: "Request is too large!" } as const;
  const invalid = { status: 400, error: "Invalid request!" } as const;

  if (Number(req.headers.get("content-length")) > MAX_BODY_BYTES)
    return tooLarge;
  if (!req.body) return invalid;

  try {
    const reader = req.body.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY_BYTES) {
        await reader.cancel();
        return tooLarge;
      }
      chunks.push(value);
    }

    const body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (typeof body !== "object" || body === null) return invalid;
    return { body };
  } catch {
    return invalid;
  }
};

const serverError = (action: string, e: unknown) => {
  // Only the code: MySQL errors also carry the full query, including the browser ID.
  const code = (e as { code?: unknown } | null)?.code ?? "unknown error";
  console.error(`Failed to ${action} ranking: ${code}`);
  return fail(500, "Internal server error, please try again.");
};

export async function POST(req: Request) {
  const parsed = await readBody(req);
  if ("error" in parsed) return fail(parsed.status, parsed.error);

  const { browserId, shareLink } = parsed.body;
  if (!isUuid(browserId)) return fail(400, "Invalid browser ID!");
  if (isRateLimited(`POST:${browserId.toLowerCase()}`))
    return fail(429, "Too many requests, please try again later.");

  const ranked = parseShareLink(shareLink);
  if (!ranked) return fail(400, "Invalid share link!");

  const status = getCollectionStatus();
  if (status.phase !== "open")
    return respond(200, { success: true, data: { saved: false } });

  const ay = process.env.NEXT_PUBLIC_AY;
  const sem = process.env.NEXT_PUBLIC_SEM;

  try {
    const rows: ClassSizeRow[] = await executeQuery({
      query: `SELECT moduleCode, lessonType, classNo, size FROM classlist WHERE ay = ? AND semester = ? AND moduleCode IN (?)`,
      values: [ay, sem, [...new Set(ranked.map(({ course }) => course))]],
    });

    const choices = buildChoices(ranked, rows);
    if (!choices.length)
      return respond(200, { success: true, data: { saved: false } });

    // Only `choices` is updated, so copying again keeps the faculty, year and outcome.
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
  const parsed = await readBody(req);
  if ("error" in parsed) return fail(parsed.status, parsed.error);

  const { browserId } = parsed.body;
  if (!isUuid(browserId)) return fail(400, "Invalid browser ID!");
  // Counted separately, so saving often never blocks someone from opting out.
  if (isRateLimited(`DELETE:${browserId.toLowerCase()}`))
    return fail(429, "Too many requests, please try again later.");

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

// Next.js answers unsupported methods with an empty body; this API always returns JSON.
const methodNotAllowed = () =>
  NextResponse.json<RankingResponse>(
    { success: false, error: "Method not allowed!" },
    { status: 405, headers: { Allow: "POST, DELETE" } },
  );

export {
  methodNotAllowed as GET,
  methodNotAllowed as PUT,
  methodNotAllowed as PATCH,
};
