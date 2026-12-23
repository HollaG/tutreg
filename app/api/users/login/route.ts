import { createHash, createHmac } from "crypto";
import { NextResponse } from "next/server";
import type { TelegramUser } from "telegram-login-button";
import executeQuery from "../../../../lib/db";
import type { LoginResponse } from "../../../../types/api";

const bot_token = process.env.BOT_TOKEN;

export async function POST(req: Request) {
  try {
    const user = (await req.json()) as TelegramUser;

    // Ensure only authorized users can login
    // see: https://core.telegram.org/widgets/login
    // implementation: https://edisonchee.com/writing/telegram-login-with-node.js/
    // note: https://stackoverflow.com/questions/71299151/telegram-bot-login-checking-authorization-not-equal-hash
    const secretKey = createHash("SHA256")
      .update(bot_token || "")
      .digest();
    const dataCheckString = Object.keys(user)
      .filter((e) => e !== "hash")
      .sort()
      .map((key) => `${key}=${user[key as keyof TelegramUser]}`)
      .join("\n");

    const hmac = createHmac("sha256", secretKey)
      .update(dataCheckString)
      .digest("hex");

    if (hmac !== user.hash) {
      return NextResponse.json<LoginResponse>(
        { success: false, error: "Invalid data!" },
        { status: 401 }
      );
    }

    // add user to database if not exists
    const userDB = await executeQuery({
      query: `SELECT * FROM users WHERE id = ?`,
      values: [user.id],
    });
    if (!user.username) user.username = "";

    // Disable photo_url for now
    user.photo_url = "";

    if (userDB.length) {
      await executeQuery({
        query: `UPDATE users SET ? WHERE id = ?`,
        values: [user, user.id],
      });
    } else {
      await executeQuery({
        query: `INSERT INTO users SET ?`,
        // Telegram omits unset surnames, but MySQL requires a value.
        values: [{ last_name: "", ...user, can_notify: true }],
      });
    }

    return NextResponse.json<LoginResponse>({ success: true, data: user });
  } catch (e) {
    // MySQL errors include the full query and signed login data.
    console.error("Telegram login failed", e instanceof Error && "code" in e ? e.code : "unknown");
    return NextResponse.json<LoginResponse>(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
