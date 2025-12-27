import { NextResponse } from "next/server";
import { Env } from "@/lib/env";
import {
  getNextRunnableItem,
  finalizeItem,
  setItemStatus,
  rescheduleItem,
} from "@/lib/queue";
import { generateAndUploadShort } from "@/lib/uploader";

export const runtime = "nodejs";
export const maxDuration = 120;

const isAuthorized = (request: Request) => {
  const cronSecret = Env.cronSecret;
  if (!cronSecret) {
    return true;
  }

  const authHeader = request.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return false;
  }

  const token = authHeader.slice("Bearer ".length).trim();
  return token === cronSecret;
};

export async function POST(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const item = await getNextRunnableItem();
  if (!item) {
    return NextResponse.json({ message: "No pending items" });
  }

  await setItemStatus(item.id, "uploading");

  try {
    const result = await generateAndUploadShort({
      script: item.script,
      title: item.title,
      hashtags: item.hashtags,
    });

    await setItemStatus(item.id, "success", {
      videoId: result.videoId,
      videoUrl: result.videoUrl,
    });
    await finalizeItem(item.id);

    return NextResponse.json({
      status: "uploaded",
      itemId: item.id,
      ...result,
    });
  } catch (error) {
    const message = (error as Error).message ?? "Upload failed";
    await setItemStatus(item.id, "error", { lastError: message });
    const retryAt = new Date(Date.now() + 1000 * 60 * 60); // retry in 1 hour
    await rescheduleItem(item.id, retryAt);

    return NextResponse.json(
      {
        status: "failed",
        itemId: item.id,
        error: message,
      },
      { status: 500 },
    );
  }
}
