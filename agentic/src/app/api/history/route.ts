import { NextResponse } from "next/server";
import { listHistory } from "@/lib/queue";

export const runtime = "nodejs";
export const revalidate = 0;

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const limitParam = url.searchParams.get("limit");
    const limit = limitParam ? Number.parseInt(limitParam, 10) : 20;

    const items = await listHistory(Number.isFinite(limit) ? limit : 20);
    return NextResponse.json({ items });
  } catch (error) {
    console.error("Failed to load history:", error);
    return NextResponse.json(
      { error: (error as Error).message ?? "Unable to load history" },
      { status: 500 },
    );
  }
}
