import { NextResponse } from "next/server";
import { generateContentFromModel } from "@/lib/openai";
import { GenerateScriptPayload } from "@/types";

const JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["script", "title", "hashtags"],
  properties: {
    script: { type: "string" },
    title: { type: "string" },
    hashtags: {
      type: "array",
      items: { type: "string" },
    },
  },
};

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as GenerateScriptPayload;
    const targetLength = payload.lengthSeconds ?? 45;

    const structured = await generateContentFromModel<{
      script: string;
      title: string;
      hashtags: string[];
    }>({
      systemPrompt: [
        "You are an experienced YouTube Shorts copywriter.",
        "Generate concise hooks and scripts optimized for 45-60s videos.",
        "Always include a compelling call-to-action in the script.",
        "Return data that strictly matches the provided JSON schema.",
        "Ensure hashtags are short, relevant, and do not include the # symbol.",
      ].join(" "),
      userPrompt: [
        `Niche: ${payload.niche}`,
        payload.theme ? `Theme: ${payload.theme}` : "",
        payload.callToAction
          ? `Call-to-action emphasis: ${payload.callToAction}`
          : "",
        `Target length: ${targetLength} seconds.`,
      ]
        .filter(Boolean)
        .join("\n"),
      jsonSchema: JSON_SCHEMA,
    });

    return NextResponse.json({
      ...structured,
      hashtags: structured.hashtags.slice(0, 10),
    });
  } catch (error) {
    console.error("Failed generating script:", error);
    return NextResponse.json(
      {
        error: (error as Error).message ?? "Unable to generate script",
      },
      { status: 500 },
    );
  }
}
