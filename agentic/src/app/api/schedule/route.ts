import { NextResponse } from "next/server";
import { scheduleScriptItem } from "@/lib/queue";
import { ScheduleRequestPayload } from "@/types";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as ScheduleRequestPayload;

    const when = new Date(payload.scheduledFor);
    if (Number.isNaN(when.getTime())) {
      return NextResponse.json(
        { error: "Invalid scheduledFor timestamp" },
        { status: 400 },
      );
    }

    const item = await scheduleScriptItem({
      script: payload.script,
      title: payload.title,
      hashtags: payload.hashtags.map((tag) => tag.replace(/^#+/, "")),
      scheduledFor: when,
    });

    return NextResponse.json(item);
  } catch (error) {
    console.error("Schedule failed:", error);
    return NextResponse.json(
      {
        error: (error as Error).message ?? "Unable to schedule upload",
      },
      { status: 500 },
    );
  }
}
