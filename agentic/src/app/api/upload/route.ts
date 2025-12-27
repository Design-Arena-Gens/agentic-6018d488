import { NextResponse } from "next/server";
import { UploadRequestPayload } from "@/types";
import { generateAndUploadShort } from "@/lib/uploader";

export const runtime = "nodejs";
export const maxDuration = 120;

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as UploadRequestPayload;

    const uploadResult = await generateAndUploadShort({
      script: payload.script,
      title: payload.title,
      hashtags: payload.hashtags,
    });

    return NextResponse.json({
      success: true,
      ...uploadResult,
    });
  } catch (error) {
    console.error("Upload failed:", error);
    return NextResponse.json(
      {
        success: false,
        error: (error as Error).message ?? "Upload failed",
      },
      { status: 500 },
    );
  }
}
