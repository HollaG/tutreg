import { NextResponse } from "next/server";
import executeQuery from "../../../../lib/db";
import type { GetClassesResponse, GroupedByClassNo } from "../../../../types/api";
import type { ModuleWithClassDB } from "../../../../types/db";

export async function POST(req: Request) {
  const { moduleCode, lessonType } = await req.json();

  if (!moduleCode || !lessonType)
    return NextResponse.json<GetClassesResponse>(
      { success: false, error: "Missing moduleCode or lessonType" },
      { status: 400 }
    );

  const classesData: ModuleWithClassDB[] = await executeQuery({
    query:
      "SELECT * FROM classlist LEFT JOIN modulelist ON classlist.moduleCode = modulelist.moduleCode WHERE classlist.moduleCode = ? AND classlist.lessonType = ? AND classlist.ay = ? AND classlist.semester = ?",
    values: [
      moduleCode,
      lessonType,
      process.env.NEXT_PUBLIC_AY,
      process.env.NEXT_PUBLIC_SEM,
    ],
  });

  if (!classesData.length)
    return NextResponse.json<GetClassesResponse>(
      { success: false, error: "No classes found" },
      { status: 404 }
    );

  // format into sorted by classNo
  const groupedByClassNo = classesData.reduce<GroupedByClassNo>((r, a) => {
    r[a.classNo] = [...(r[a.classNo] || []), a];
    return r;
  }, {});

  return NextResponse.json<GetClassesResponse>({
    success: true,
    data: groupedByClassNo,
  });
}
