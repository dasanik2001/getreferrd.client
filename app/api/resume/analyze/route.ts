import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import { connectToDatabase } from "@/lib/mongodb";
import Profile from "@/models/Profile";
import Resume from "@/models/Resume";
import User from "@/models/User";
import { FREE_TOKEN_BUDGET, weightedTokens } from "@/lib/token-budget";
import { getAnthropicClient } from "@/lib/anthropic-client";

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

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

function profileToResumeData(profile: any, userEmail?: string | null) {
  function period(sy?: number, sm?: number, ey?: number, em?: number, cur?: boolean) {
    const s = sy ? `${sm ? MONTHS[sm - 1] + " " : ""}${sy}` : "";
    const e = cur ? "Present" : ey ? `${em ? MONTHS[em - 1] + " " : ""}${ey}` : "";
    return [s, e].filter(Boolean).join(" – ");
  }
  return {
    name: profile.name || "",
    contact: {
      phone: profile.phone || "",
      email: userEmail || "",
      linkedin: profile.linkedinUrl || "",
      github: profile.githubUrl || "",
    },
    experience: (profile.experiences || []).map((ex: any) => ({
      company: ex.companyName || "",
      role: ex.jobTitle || "",
      location: ex.location || "",
      period: period(ex.startYear, ex.startMonth, ex.endYear, ex.endMonth, ex.isCurrent),
      bullets: [...(ex.responsibilities || []), ...(ex.achievements || [])],
    })),
    education: (profile.education || []).map((ed: any) => ({
      institution: ed.institution || "",
      degree: [ed.degree, ed.fieldOfStudy].filter(Boolean).join(", "),
      period: [ed.startYear, ed.endYear].filter(Boolean).join(" – "),
      grade: ed.grade || (ed.percentage ? `${ed.percentage}%` : ""),
    })),
    projects: (profile.projects || []).map((p: any) => ({
      title: p.title || "",
      githubUrl: p.githubUrl || "",
      liveUrl: p.projectUrl || "",
      bullets: p.description ? p.description.split("\n").filter((l: string) => l.trim()) : [],
    })),
    skills: profile.skills?.length ? { "Technical Skills": profile.skills.join(", ") } : {},
    achievements: [],
  };
}

function buildProfileSummary(profile: any, user: any): string {
  const lines: string[] = [];
  lines.push(`Name: ${user.name}`);
  if (profile.headline) lines.push(`Headline: ${profile.headline}`);
  if (profile.skills?.length) lines.push(`Skills: ${profile.skills.join(", ")}`);
  if (profile.experiences?.length) {
    lines.push("Experience:");
    for (const exp of profile.experiences) {
      lines.push(`  ${exp.jobTitle} at ${exp.companyName} (${exp.startYear}–${exp.isCurrent ? "Present" : exp.endYear})`);
      if (exp.technologies?.length) lines.push(`    Tech: ${exp.technologies.join(", ")}`);
    }
  }
  if (profile.projects?.length) {
    lines.push("Projects:");
    for (const p of profile.projects) {
      lines.push(`  ${p.title}: ${p.technologies?.join(", ") || ""}`);
    }
  }
  return lines.join("\n");
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { jd_data, jd_url } = await req.json();
    const cleanUrl = jd_url ? cleanJobUrl(jd_url) : "";

    await connectToDatabase();
    const userId = (session.user as any).id;

    const user = await User.findById(userId).lean() as any;
    const profile = await Profile.findOne({ userId }).lean() as any;
    if (!profile) {
      return NextResponse.json({ error: "Profile not found. Please complete your profile first." }, { status: 404 });
    }

    const { client, usingOwnKey } = await getAnthropicClient(userId);

    // Budget check
    if (!usingOwnKey && !user.flexyEnabled) {
      const used = user.tokenBudget?.totalUsed ?? 0;
      if (used >= FREE_TOKEN_BUDGET) {
        return NextResponse.json({
          error: "Free resume limit reached. Add your own API key or enable Flexy pay-per-use.",
          upgrade: true,
        }, { status: 402 });
      }
    }

    const profileSummary = buildProfileSummary(profile, session.user);

    const message = await client.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 400,
      messages: [{
        role: "user",
        content: `Analyse how well this candidate matches the job description.

## Job
Title: ${jd_data.job_title} at ${jd_data.company}
Required: ${(jd_data.required_skills ?? []).join(", ")}
Keywords: ${(jd_data.keywords ?? []).join(", ")}

## Candidate
${profileSummary}

Return ONLY valid JSON (no markdown):
{
  "match_score": integer 0-100,
  "keywords_matched": ["skills from JD present in candidate profile"],
  "keywords_missing": ["required skills from JD absent from profile"],
  "suggestions": ["3 to 4 specific, actionable tips to improve this resume for the JD"]
}`,
      }],
    });

    const raw = message.content[0].type === "text" ? message.content[0].text.trim() : "";
    const jsonStr = raw.match(/\{[\s\S]*\}/)?.[0];
    if (!jsonStr) throw new SyntaxError("No JSON in response");
    const analysis = JSON.parse(jsonStr);

    // Charge tokens
    if (!usingOwnKey) {
      await User.findByIdAndUpdate(userId, {
        $inc: { "tokenBudget.totalUsed": weightedTokens(message.usage.input_tokens, message.usage.output_tokens) },
      });
    }

    // Build resume data from profile (not rewritten)
    const resumeData = profileToResumeData(profile, session.user?.email);

    // Save to DB
    const savedResume = await Resume.create({
      userId,
      jdUrl: cleanUrl,
      jdExtracted: jd_data,
      resumeData,
      matchScore: analysis.match_score,
      keywordsMatched: analysis.keywords_matched ?? [],
      keywordsMissing: analysis.keywords_missing ?? [],
      suggestions: analysis.suggestions ?? [],
      status: "draft",
      tokensUsed: message.usage.input_tokens + message.usage.output_tokens,
    });

    return NextResponse.json({
      resume_data: resumeData,
      match_score: analysis.match_score,
      keywords_matched: analysis.keywords_matched ?? [],
      keywords_missing: analysis.keywords_missing ?? [],
      suggestions: analysis.suggestions ?? [],
      resume_id: savedResume._id.toString(),
    });

  } catch (err: any) {
    console.error("[resume/analyze]", err?.message ?? err);
    if (err instanceof SyntaxError) {
      return NextResponse.json({ error: "AI returned unexpected response. Please try again." }, { status: 500 });
    }
    return NextResponse.json({ error: err?.message ?? "Analysis failed." }, { status: 500 });
  }
}
