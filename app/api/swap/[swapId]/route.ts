import { doc, getDoc } from "firebase/firestore";
import { NextResponse } from "next/server";
import { COLLECTION_NAME, fireDb, SwapReplies } from "../../../../firebase";
import { sendTelegramAlert } from "../../../../lib/botServer";
import executeQuery from "../../../../lib/db";
import { getSwapData, getSwapRequestors } from "../../../../lib/swap";
import type { SpecificSwapResponseData } from "../../../../types/api";
import { UserEvent } from "../../../../types/botServer";

type Context = { params: Promise<{ swapId: string }> };

const internalError = (e: unknown) => {
  console.log(e);
  return NextResponse.json<SpecificSwapResponseData>(
    { success: false, error: "Internal server error" },
    { status: 500 }
  );
};

const notAuthorized = () =>
  NextResponse.json<SpecificSwapResponseData>(
    { success: false, error: "Not authorized!" },
    { status: 401 }
  );

export async function GET(_req: Request, { params }: Context) {
  const { swapId } = await params;
  try {
    const data = await getSwapData(Number(swapId));
    return NextResponse.json<SpecificSwapResponseData>({ success: true, data });
  } catch (e) {
    return internalError(e);
  }
}

// Gets the users who have requested this swap
export async function POST(req: Request, { params }: Context) {
  const { swapId } = await params;
  try {
    const user = await req.json().catch(() => null);
    if (!swapId)
      return NextResponse.json<SpecificSwapResponseData>(
        { success: false, error: "Missing swap ID!" },
        { status: 404 }
      );
    if (user) {
      // ensure correct user - the hash must match
      const userExists = await executeQuery({
        query: "SELECT * FROM users WHERE id = ? AND hash = ?",
        values: [user.id, user.hash],
      });

      if (!userExists) return notAuthorized();
    }

    const users = await getSwapRequestors(swapId);
    return NextResponse.json<SpecificSwapResponseData>({
      success: true,
      data: users,
    });
  } catch (e) {
    return internalError(e);
  }
}

export async function DELETE(req: Request, { params }: Context) {
  const { swapId } = await params;
  try {
    const user = await req.json();

    // validate that user's hash and id match the db, to allow them to delete
    const userExists = await executeQuery({
      query: "SELECT * FROM users WHERE id = ? AND hash = ?",
      values: [user.id, user.hash],
    });

    if (!userExists) return notAuthorized();

    await executeQuery({
      query: "DELETE FROM swaps WHERE swapId = ?",
      values: [swapId],
    });

    return NextResponse.json<SpecificSwapResponseData>({ success: true });
  } catch (e) {
    return internalError(e);
  }
}

// Marks the swap as completed
export async function PATCH(req: Request, { params }: Context) {
  const { swapId } = await params;
  try {
    const user = await req.json();

    // validate that user's hash and id match the db, to allow them to complete
    const userExists = await executeQuery({
      query: "SELECT * FROM users WHERE id = ? AND hash = ?",
      values: [user.id, user.hash],
    });

    if (!userExists) return notAuthorized();

    await executeQuery({
      query: "UPDATE swaps SET status = ? WHERE swapId = ?",
      values: ["Completed", swapId],
    });

    // get all the requests for this swap (on firebase)
    const docRef = doc(fireDb, COLLECTION_NAME, swapId.toString());
    const data = await getDoc(docRef);

    // for each request, notify the user that the swap has been completed
    if (data.exists()) {
      const docData = data.data() as SwapReplies;
      for (const request of docData.requests) {
        sendTelegramAlert(
          UserEvent.SWAP_REQUESTED_COMPLETED,
          request.requestorId,
          Number(swapId),
          request.requestorName
        );
      }
    }

    // send a notification to the swap creator as well
    sendTelegramAlert(
      UserEvent.SWAP_CREATED_COMPLETED,
      user.id,
      Number(swapId),
      user.first_name
    );

    return NextResponse.json<SpecificSwapResponseData>({ success: true });
  } catch (e) {
    return internalError(e);
  }
}
