import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import type { UnifiedClient } from "@/lib/anthropic-client";
import { createHash } from "crypto";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";
import JdCache from "@/models/JdCache";
import { weightedTokens } from "@/lib/token-budget";
import { getAnthropicClient } from "@/lib/anthropic-client";

const platformClient: UnifiedClient = (() => {
  const c = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  return {
    messages: {
      async create(opts: any) {
        const res = await (c.messages.create as any)(opts);
        return { content: res.content, usage: { input_tokens: res.usage.input_tokens, output_tokens: res.usage.output_tokens } };
      },
    },
  };
})();

function cleanJobUrl(raw: string): string {
  try {
    const u = new URL(raw.trim());
    u.search = "";
    u.hash = "";
    return u.toString();
  } catch {
    return raw.trim();
  }
}

export async function POST(req: NextRequest) {
  try {
    const { url, text } = await req.json();
    const rawText = (text ?? "").trim();
    const cleanUrl = url ? cleanJobUrl(url) : "";
    const cacheKey = cleanUrl || rawText;

    await connectToDatabase();
    const cacheHash = createHash("sha256").update(cacheKey).digest("hex");
    const cached = await JdCache.findOne({ urlHash: cacheHash }).lean() as any;
    if (cached) return NextResponse.json({ ...cached.extracted, _cached: true });

    const truncated = rawText.slice(0, 8000);
    const session = await getServerSession(authOptions);
    const userId = session?.user ? (session.user as any).id : null;
    const { client, usingOwnKey } = userId
      ? await getAnthropicClient(userId)
      : { client: platformClient, usingOwnKey: false };

    const message = await client.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 600,
      messages: [{
        role: "user",
        content: `You are a job description parser. Extract structured data from the text below.

The text may contain a job posting mixed with website navigation, ads, or unrelated content — ignore all of that and focus only on the job description.

If there is no job posting in the text, return: {"error": "No job posting found. Please paste the job description text directly."}

Otherwise return ONLY valid JSON (no markdown, no explanation) in this exact shape:
{
  "job_title": "string",
  "company": "string",
  "location": "string — city name or Remote",
  "employment_type": "Full-time | Part-time | Contract | Internship",
  "experience_required": "string e.g. '3-5 years' or ''",
  "keywords": ["up to 8 key technical skills or tools"],
  "required_skills": ["up to 5 required skills"],
  "preferred_skills": ["up to 5 nice-to-have skills"],
  "responsibilities": ["up to 4 key responsibilities as concise strings"],
  "requirements": ["up to 4 key requirements as concise strings"],
  "about_company": "one sentence about the company or empty string"
}

Text:
${truncated}`,
      }],
    });

    const raw = message.content[0].type === "text" ? message.content[0].text.trim() : "";
    const jsonStr = raw.match(/\{[\s\S]*\}/)?.[0];
    if (!jsonStr) throw new SyntaxError("No JSON in response");
    const parsed = JSON.parse(jsonStr);

    if (parsed.error) return NextResponse.json({ error: parsed.error }, { status: 422 });

    try {
      if (userId && !usingOwnKey) {
        await User.findByIdAndUpdate(userId, {
          $inc: { "tokenBudget.totalUsed": weightedTokens(message.usage.input_tokens, message.usage.output_tokens) },
        });
      }
      await JdCache.findOneAndUpdate(
        { urlHash: cacheHash },
        { urlHash: cacheHash, url: cleanUrl || "", extracted: parsed },
        { upsert: true, new: true }
      );
    } catch { /* non-critical */ }

    return NextResponse.json(parsed);

  } catch (err: any) {
    console.error("[jd/scrape]", err?.message ?? err);
    if (err instanceof SyntaxError) return NextResponse.json({ error: "AI returned unexpected response. Please try again." }, { status: 500 });
    return NextResponse.json({ error: "Failed to extract job details. Please try again." }, { status: 500 });
  }
}
