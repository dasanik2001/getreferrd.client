import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { suggestion, keywords } = await req.json();
    if (!suggestion) return NextResponse.json({ error: "suggestion is required" }, { status: 400 });

    const message = await client.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 150,
      messages: [
        {
          role: "user",
          content: `Write ONE strong resume bullet point that addresses this suggestion for a tech role.

Suggestion: ${suggestion}
${keywords?.length ? `Job keywords to incorporate: ${keywords.join(", ")}` : ""}

Rules:
- Start with a strong past-tense action verb (Designed, Built, Led, Reduced, etc.)
- Be specific and quantify impact if possible (%, x, numbers)
- Keep it under 25 words
- Return ONLY the bullet text — no dash, no explanation, no quotes`,
        },
      ],
    });

    const bullet = message.content[0].type === "text" ? message.content[0].text.trim() : "";
    return NextResponse.json({ bullet });

  } catch (err: any) {
    console.error("[generate-bullet] error:", err?.message ?? err);
    return NextResponse.json({ error: "Failed to generate bullet point." }, { status: 500 });
  }
}
