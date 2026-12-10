// for requesting a swap with a specific class
import { doc, getDoc, setDoc } from "firebase/firestore";
import { NextResponse } from "next/server";
import type { TelegramUser } from "telegram-login-button";
import {
  COLLECTION_NAME,
  fireDb,
  REQUEST_INDEX_COLLECTION_NAME,
  signIn,
  SwapReplyRequest,
} from "../../../../firebase";
import executeQuery from "../../../../lib/db";
import type { RequestSwapResponseData } from "../../../../types/api";
import type { LessonType } from "../../../../types/modules";

const respond = (body: RequestSwapResponseData, status = 200) =>
  NextResponse.json<RequestSwapResponseData>(body, { status });

export async function POST(req: Request) {
  try {
    const { swapId, userId, moduleCode, classNo, lessonType, comments } =
      (await req.json()) as {
        userId: string; // of the user who wants to request a swap with the creator
        hash: string;

        swapId: string;
        moduleCode: string;
        classNo: string;
        lessonType: LessonType;
        comments?: string;
      };

    const signedIn = await signIn();
    if (!signedIn) {
      return respond(
        {
          error:
            "Internal Error: Server could not log your request in. Please try again later",
          success: false,
        },
        500
      );
    }
    // ensure userId and hash match to prevent spoofing
    // TODO: find a better way
    // problem: if user logins on desktop, a hash is saved.
    // if user logins on mobile, a different hash is saved.
    // that means that if user logins on desktop, then on mobile, the hash will be different
    // perhaps we can store an array of hashess?
    const user: TelegramUser[] = await executeQuery({
      query: `SELECT * FROM users WHERE id = ?`,
      values: [userId],
    });

    if (!user[0]) {
      return respond({ error: "Missing user in database!", success: false }, 401);
    }

    // add this swap to the list of swaps he's requested
    const requestIndexDocRef = doc(
      fireDb,
      REQUEST_INDEX_COLLECTION_NAME,
      userId.toString()
    );
    const requestIndexDoc = await getDoc(requestIndexDocRef);
    if (!requestIndexDoc.exists()) {
      // doc doesn't exist yet, this doc has no requests, so we add it
      await setDoc(requestIndexDocRef, {
        requests: [swapId.toString()],
      });
    } else {
      const oldRequests = requestIndexDoc.data().requests as string[];
      await setDoc(requestIndexDocRef, {
        requests: [...new Set([...oldRequests, swapId.toString()])],
      });
    }

    // Try to get the document from the database
    // note: the id HAS to be a string
    // https://stackoverflow.com/questions/66615533/typeerror-u-indexof-is-not-a-function-for-reactjs-and-firebase
    const docRef = doc(fireDb, COLLECTION_NAME, swapId.toString());
    const docDb = await getDoc(docRef);

    if (!docDb.exists()) {
      // doc doesn't exist yet, this doc has no requests, so we add it
      await setDoc(docRef, {
        swapId: swapId,
        requests: [
          {
            lastUpdated: new Date(),
            requested: {
              classNo: classNo,
              status: "new",
              lessonType: lessonType,
              moduleCode: moduleCode,
            },
            requestorName: user[0].first_name,
            requestorId: Number(userId),
            comments: comments || "",
          },
        ],
      });

      return respond({ success: true, data: "Your request has been sent!" });
    }

    const oldRequests = docDb.data().requests as SwapReplyRequest[];

    // check if this user has made a request before
    const userPrevRequest = oldRequests.find(
      (request) => request.requestorId === Number(userId)
    );

    if (!userPrevRequest) {
      // this user has never made one
      await setDoc(docRef, {
        requests: [
          ...oldRequests,
          {
            lastUpdated: new Date(),
            requested: {
              classNo: classNo,
              status: "new",
              lessonType: lessonType,
              moduleCode: moduleCode,
            },
            requestorName: user[0].first_name,
            requestorId: Number(userId),
          },
        ],
      });
      return respond({ success: true, data: "Your request has been sent!" });
    }

    // this user has requested something before
    // check if this user's request is the same (aka he clicked the button twice, lol)
    const isSame =
      userPrevRequest.requested.classNo === classNo &&
      userPrevRequest.requested.lessonType === lessonType &&
      userPrevRequest.requested.moduleCode === moduleCode;
    if (isSame) {
      return respond(
        {
          success: false,
          error:
            "You have already requested for this swap! Please wait for them to contact you.",
        },
        405
      );
    }

    // TODO: decide whether users may change their request. Until then, reject.
    return respond(
      {
        success: false,
        error:
          "You have already requested for a swap! Please wait for them to contact you.",
      },
      405
    );
  } catch (e) {
    console.log(e);
    return respond({ success: false, error: "Internal server error" }, 500);
  }
}
