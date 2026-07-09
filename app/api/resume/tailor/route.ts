import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import { connectToDatabase } from "@/lib/mongodb";
import Profile from "@/models/Profile";
import Resume from "@/models/Resume";
import User from "@/models/User";
import Anthropic from "@anthropic-ai/sdk";
import { TIER_BUDGETS, weightedTokens } from "@/lib/token-budget";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { jd_data, jd_url } = await req.json();
    if (!jd_data) return NextResponse.json({ error: "JD data is required" }, { status: 400 });

    await connectToDatabase();
    const userId = (session.user as any).id;

    // Check token budget
    const user = await User.findById(userId).lean() as any;
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });
    const tier = user.tier ?? "free";
    const allocated = TIER_BUDGETS[tier] ?? TIER_BUDGETS.free;
    const used = user.tokenBudget?.totalUsed ?? 0;
    if (tier !== "premium" && used >= allocated) {
      return NextResponse.json({
        error: "Token budget exhausted. Upgrade to continue tailoring.",
        upgrade: true,
      }, { status: 402 });
    }

    // Fetch real profile from DB
    const profile = await Profile.findOne({ userId }).lean() as any;
    if (!profile) return NextResponse.json({ error: "Profile not found. Please complete your profile first." }, { status: 404 });

    // Build a compact profile summary to send to Claude
    const profileText = buildProfileText(profile, session.user);

    const message = await client.messages.create({
      model: "claude-sonnet-4-6",   // Sonnet for higher quality resume rewriting
      max_tokens: 2000,
      messages: [
        {
          role: "user",
          content: `You are an expert resume writer specialising in the Indian tech job market. Tailor the candidate's profile into a polished resume optimised for the job below.

## Job Description
Title: ${jd_data.job_title} at ${jd_data.company}
Location: ${jd_data.location}
Required skills: ${(jd_data.required_skills ?? []).join(", ")}
Preferred skills: ${(jd_data.preferred_skills ?? []).join(", ")}
Keywords: ${(jd_data.keywords ?? []).join(", ")}
Responsibilities: ${(jd_data.responsibilities ?? []).join(" | ")}

## Candidate Profile
${profileText}

## Instructions
- Rewrite experience bullet points to highlight impact relevant to the JD keywords
- Keep all factual details accurate — do NOT invent companies, dates, or metrics
- Use strong action verbs and quantify impact wherever possible
- Reorder skills to put JD-relevant ones first
- For each keyword in the JD that exists in the candidate's background, make sure it appears in the resume
- Calculate match_score (0–100) based on how well the profile fits the JD
- List which JD keywords are matched vs missing in the profile

Return ONLY valid JSON (no markdown, no explanation):
{
  "resume": {
    "name": "candidate full name",
    "contact": { "phone": "", "email": "", "linkedin": "", "github": "" },
    "experience": [
      { "company": "", "role": "", "location": "", "period": "", "bullets": ["bullet 1", "bullet 2"] }
    ],
    "education": [
      { "institution": "", "degree": "", "period": "", "grade": "" }
    ],
    "projects": [
      { "title": "", "bullets": [""], "githubUrl": "", "liveUrl": "" }
    ],
    "skills": { "category name": "comma-separated skills" },
    "achievements": ["achievement 1"]
  },
  "match_score": 85,
  "keywords_matched": ["skill1", "skill2"],
  "keywords_missing": ["skill3"],
  "suggestions": ["actionable tip 1", "actionable tip 2", "actionable tip 3"]
}`,
        },
      ],
    });

    const raw = message.content[0].type === "text" ? message.content[0].text.trim() : "";
    const cleaned = raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
    const parsed = JSON.parse(cleaned);

    // Build a set of the user's original bullet text to avoid false green highlights
    const originalBullets = new Set<string>();
    for (const exp of profile.experiences ?? []) {
      for (const r of exp.responsibilities ?? []) {
        if (r) originalBullets.add(r.trim().toLowerCase());
      }
    }
    for (const proj of profile.projects ?? []) {
      if (proj.description) originalBullets.add(proj.description.trim().toLowerCase());
    }

    // Mark only bullets that differ from the original profile content
    if (parsed.resume?.experience) {
      parsed.resume.experience = parsed.resume.experience.map((exp: any) => ({
        ...exp,
        bulletAiModified: (exp.bullets ?? []).map((b: string) =>
          !originalBullets.has(b.trim().toLowerCase())
        ),
      }));
    }
    if (parsed.resume?.projects) {
      parsed.resume.projects = parsed.resume.projects.map((proj: any) => ({
        ...proj,
        bulletAiModified: (proj.bullets ?? []).map((b: string) =>
          !originalBullets.has(b.trim().toLowerCase())
        ),
      }));
    }

    // Deduct tokens from user budget
    const wt = weightedTokens(message.usage.input_tokens, message.usage.output_tokens);
    await User.findByIdAndUpdate(userId, { $inc: { "tokenBudget.totalUsed": wt } });

    // Save generated resume to DB
    const savedResume = await Resume.create({
      userId,
      jdUrl: jd_url ?? "",
      jdExtracted: jd_data,
      resumeData: parsed.resume,
      matchScore: parsed.match_score,
      keywordsMatched: parsed.keywords_matched ?? [],
      keywordsMissing: parsed.keywords_missing ?? [],
      suggestions: parsed.suggestions ?? [],
      status: "draft",
      tokensUsed: message.usage.input_tokens + message.usage.output_tokens,
    });

    return NextResponse.json({
      resume_data: parsed.resume,
      match_score: parsed.match_score,
      keywords_matched: parsed.keywords_matched,
      keywords_missing: parsed.keywords_missing,
      suggestions: parsed.suggestions,
      resume_id: savedResume._id.toString(),
      tokens_used: message.usage.input_tokens + message.usage.output_tokens,
    });

  } catch (err: any) {
    console.error("[resume/tailor] error:", err?.message ?? err);
    if (err instanceof SyntaxError) {
      return NextResponse.json({ error: "AI returned unexpected response. Please try again." }, { status: 500 });
    }
    const msg: string = err?.message ?? "";
    if (msg.includes("credit balance")) {
      return NextResponse.json({ error: "Anthropic account has no credits. Add credits at console.anthropic.com/settings/billing." }, { status: 503 });
    }
    return NextResponse.json({ error: err?.message ?? "Failed to tailor resume." }, { status: 500 });
  }
}

function buildProfileText(profile: any, user: any): string {
  const lines: string[] = [];

  lines.push(`Name: ${user.name ?? ""}`)
  lines.push(`Email: ${user.email ?? ""}`)
  if (profile.phone) lines.push(`Phone: ${profile.phone}`);
  if (profile.headline) lines.push(`Headline: ${profile.headline}`);
  if (profile.summary) lines.push(`Summary: ${profile.summary}`);
  if (profile.yearsExperience) lines.push(`Years of experience: ${profile.yearsExperience}`);
  if (profile.city) lines.push(`Location: ${profile.city}`);
  if (profile.linkedinUrl) lines.push(`LinkedIn: ${profile.linkedinUrl}`);
  if (profile.githubUrl) lines.push(`GitHub: ${profile.githubUrl}`);

  if (profile.experiences?.length) {
    lines.push("\nWork Experience:");
    for (const exp of profile.experiences) {
      lines.push(`  ${exp.jobTitle} at ${exp.companyName} (${exp.startYear}–${exp.isCurrent ? "Present" : exp.endYear}), ${exp.location}`);
      if (exp.responsibilities?.length) {
        for (const r of exp.responsibilities) if (r) lines.push(`    - ${r}`);
      }
      if (exp.technologies?.length) lines.push(`    Technologies: ${exp.technologies.join(", ")}`);
    }
  }

  if (profile.education?.length) {
    lines.push("\nEducation:");
    for (const edu of profile.education) {
      lines.push(`  ${edu.degree} in ${edu.fieldOfStudy} — ${edu.institution} (${edu.endYear})${edu.grade ? `, ${edu.grade}` : ""}`);
    }
  }

  if (profile.skills?.length) {
    lines.push(`\nSkills: ${profile.skills.join(", ")}`);
  }

  if (profile.projects?.length) {
    lines.push("\nProjects:");
    for (const p of profile.projects) {
      lines.push(`  ${p.title} (${p.projectType}): ${p.description}`);
      if (p.technologies?.length) lines.push(`    Technologies: ${p.technologies.join(", ")}`);
    }
  }

  if (profile.certifications?.length) {
    lines.push("\nCertifications:");
    for (const c of profile.certifications) lines.push(`  ${c.name} — ${c.issuer}`);
  }

  if (profile.currentCtcLpa) lines.push(`\nCurrent CTC: ${profile.currentCtcLpa} LPA`);
  if (profile.expectedCtcLpa) lines.push(`Expected CTC: ${profile.expectedCtcLpa} LPA`);
  if (profile.noticePeriodDays) lines.push(`Notice period: ${profile.noticePeriodDays} days`);

  return lines.join("\n");
}
