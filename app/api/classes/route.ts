import { NextResponse } from "next/server";
import executeQuery from "../../../lib/db";
import type { ClassSizesResponse } from "../../../types/api";

const respond = (status: number, body: ClassSizesResponse) =>
  NextResponse.json<ClassSizesResponse>(body, { status });

// The size of every class this semester, for courses that have been loaded on the site.
export async function GET() {
  try {
    // A class has one row per weekly session, each with the same size.
    const classes = await executeQuery({
      query: `SELECT moduleCode, lessonType, classNo, MAX(size) AS size FROM classlist WHERE ay = ? AND semester = ? GROUP BY moduleCode, lessonType, classNo ORDER BY moduleCode, lessonType, classNo`,
      values: [process.env.NEXT_PUBLIC_AY, process.env.NEXT_PUBLIC_SEM],
    });
    return respond(200, { success: true, data: classes });
  } catch (e) {
    console.log(e);
    return respond(500, { success: false, error: "Internal server error." });
  }
}

// Without this, Next.js would run the query once at build time and keep the result.
export const dynamic = "force-dynamic";
