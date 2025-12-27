import { NextResponse } from "next/server";
import { listScheduledItems } from "@/lib/queue";

export const runtime = "nodejs";
export const revalidate = 0;

export async function GET() {
  try {
    const items = await listScheduledItems();
    return NextResponse.json({ items });
  } catch (error) {
    console.error("Failed loading queue:", error);
    return NextResponse.json(
      {
        error: (error as Error).message ?? "Unable to load queue",
      },
      { status: 500 },
    );
  }
}
