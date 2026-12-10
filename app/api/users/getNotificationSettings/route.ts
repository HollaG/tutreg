import { NextResponse } from "next/server";
import executeQuery from "../../../../lib/db";
import type { BasicResponse } from "../../../../types/types";

interface NotificationData extends Omit<BasicResponse, "data"> {
  data: boolean;
}

export async function POST(req: Request) {
  const { id } = (await req.json()) as { id: string };

  const user = await executeQuery({
    query: `SELECT can_notify FROM users WHERE id = ?`,
    values: [id],
  });

  return NextResponse.json<NotificationData>({
    success: true,
    data: user[0] && !!user[0].can_notify,
  });
}
