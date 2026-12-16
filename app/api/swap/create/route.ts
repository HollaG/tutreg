import { NextResponse } from "next/server";
import type { TelegramUser } from "telegram-login-button";
import executeQuery from "../../../../lib/db";
import { sendTelegramAlert } from "../../../../lib/botServer";
import { UserEvent } from "../../../../types/botServer";
import type { FullInfo } from "../../../../types/swap";

type Data = {
  success: boolean;
  data?: string;
  error?: string;
};

type RequestBody = {
  user: TelegramUser | null;
  currentClassInfo: FullInfo;
  desiredClasses: FullInfo[];
  comments?: string;
};

export async function POST(req: Request) {
  const {
    user,
    currentClassInfo: { moduleCode, lessonType, classNo },
    desiredClasses,
    comments,
  } = (await req.json()) as RequestBody;

  if (!user || !moduleCode || !lessonType || !classNo || !desiredClasses) {
    return NextResponse.json<Data>(
      { success: false, error: "Missing required info!" },
      { status: 400 }
    );
  }

  // ensure user exists in database
  const userDb = await executeQuery({
    query: "SELECT * FROM users WHERE id = ?",
    values: [user.id],
  });

  if (!userDb.length) {
    return NextResponse.json<Data>(
      { success: false, error: "User does not exist in database!" },
      { status: 400 }
    );
  }

  // create swap
  const swapObj = {
    moduleCode,
    lessonType,
    classNo,
    from_t_id: user.id,
    status: "Open",
    to_t_id: "",
    ay: process.env.NEXT_PUBLIC_AY,
    semester: process.env.NEXT_PUBLIC_SEM,
    notified: true,
    comments: comments || "",
  };

  const inserted = await executeQuery({
    query: `INSERT INTO swaps SET ?`,
    values: [swapObj],
  });
  const insertId = inserted.insertId;

  // insert into swaps_list
  for (const desiredClass of desiredClasses) {
    await executeQuery({
      query: `INSERT INTO swaps_list (wantedModuleCode, wantedLessonType, wantedClassNo, swapId) VALUES (?)`,
      values: [
        [
          desiredClass.moduleCode,
          desiredClass.lessonType,
          desiredClass.classNo,
          insertId,
        ],
      ],
    });
  }

  // send a Telegram message
  // Warning: This couples the two services together.
  sendTelegramAlert(UserEvent.SWAP_CREATED, user.id, insertId, user.first_name);

  return NextResponse.json<Data>({ success: true, data: insertId });
}
