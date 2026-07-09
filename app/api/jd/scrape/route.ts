import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { createHash } from "crypto";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";
import JdCache from "@/models/JdCache";
import { weightedTokens } from "@/lib/token-budget";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { url, text } = body;

    if (!url && !text) {
      return NextResponse.json({ error: "Job URL and description are required" }, { status: 400 });
    }

    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey || apiKey.startsWith("your_")) {
      return NextResponse.json(
        { error: "AI extraction not configured. Add your ANTHROPIC_API_KEY to .env.local." },
        { status: 503 }
      );
    }

    // Cache key: URL takes priority (stable identifier for a job listing).
    // Text-only fallback for cases where URL is absent.
    const rawText = (text ?? "").trim();
    const cacheKey = url ? url.trim() : rawText;

    await connectToDatabase();
    const cacheHash = createHash("sha256").update(cacheKey).digest("hex");
    const cached = await JdCache.findOne({ urlHash: cacheHash }).lean() as any;
    if (cached) {
      return NextResponse.json({ ...cached.extracted, _cached: true });
    }

    if (!rawText.trim()) {
      return NextResponse.json({ error: "No content to extract from." }, { status: 400 });
    }

    // Truncate to ~8k chars — keeps cost low, Claude only needs the JD text not the whole page
    const truncated = rawText.slice(0, 8000);

    const message = await client.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 600,
      messages: [
        {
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
        },
      ],
    });

    const raw = message.content[0].type === "text" ? message.content[0].text.trim() : "";
    const cleaned = raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
    const parsed = JSON.parse(cleaned);

    // Claude returned an error field — means no job found in the page
    if (parsed.error) {
      return NextResponse.json({ error: parsed.error }, { status: 422 });
    }

    // Deduct tokens + save to cache (best-effort)
    try {
      const session = await getServerSession(authOptions);
      const wt = weightedTokens(message.usage.input_tokens, message.usage.output_tokens);
      if (session?.user) {
        const userId = (session.user as any).id;
        await connectToDatabase();
        await User.findByIdAndUpdate(userId, { $inc: { "tokenBudget.totalUsed": wt } });
      }
      // Cache extraction (both URL and manual paste) by content hash
      await JdCache.findOneAndUpdate(
        { urlHash: cacheHash },
        { urlHash: cacheHash, url: url ?? "", extracted: parsed },
        { upsert: true, new: true }
      );
    } catch { /* non-critical */ }

    return NextResponse.json(parsed);

  } catch (err: any) {
    console.error("[jd/scrape] error:", err?.message ?? err);
    if (err instanceof SyntaxError) {
      return NextResponse.json({ error: "AI returned unexpected response. Please try again." }, { status: 500 });
    }
    const msg: string = err?.message ?? "";
    if (msg.includes("credit balance")) {
      return NextResponse.json({ error: "Anthropic account has no credits. Add credits at console.anthropic.com/settings/billing." }, { status: 503 });
    }
    if (msg.includes("401") || msg.includes("authentication")) {
      return NextResponse.json({ error: "Invalid Anthropic API key. Check ANTHROPIC_API_KEY in .env.local." }, { status: 503 });
    }
    return NextResponse.json({ error: "Failed to extract job details. Please try again." }, { status: 500 });
  }
}
