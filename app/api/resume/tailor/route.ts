import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import { connectToDatabase } from "@/lib/mongodb";
import Profile from "@/models/Profile";
import Resume from "@/models/Resume";
import User from "@/models/User";
import { FREE_TOKEN_BUDGET, weightedTokens } from "@/lib/token-budget";
import { getAnthropicClient } from "@/lib/anthropic-client";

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
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { jd_data, jd_url } = await req.json();
    const cleanUrl = jd_url ? cleanJobUrl(jd_url) : "";
    await connectToDatabase();
    const userId = (session.user as any).id;

    const user = await User.findById(userId).lean() as any;
    const { client, usingOwnKey } = await getAnthropicClient(userId);

    // Budget check: skip if user has own key OR has Flexy enabled
    if (!usingOwnKey && !user.flexyEnabled) {
      const used = user.tokenBudget?.totalUsed ?? 0;
      if (used >= FREE_TOKEN_BUDGET) {
        return NextResponse.json({
          error: "Free resume limit reached. Add your own API key or enable Flexy pay-per-use.",
          upgrade: true,
        }, { status: 402 });
      }
    }

    const profile = await Profile.findOne({ userId }).lean() as any;
    if (!profile) return NextResponse.json({ error: "Profile not found. Please complete your profile first." }, { status: 404 });

    const message = await client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 2000,
      messages: [{
        role: "user",
        content: `You are an expert resume writer specialising in the Indian tech job market. Tailor the candidate's profile into a polished resume optimised for the job below.

## Job Description
Title: ${jd_data.job_title} at ${jd_data.company}
Location: ${jd_data.location}
Required skills: ${jd_data.required_skills.join(", ")}
Preferred skills: ${jd_data.preferred_skills.join(", ")}
Keywords: ${jd_data.keywords.join(", ")}
Responsibilities: ${jd_data.responsibilities.join(" | ")}

## Candidate Profile
${buildProfileText(profile, session.user)}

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
      }],
    });

    const raw = message.content[0].type === "text" ? message.content[0].text.trim() : "";
    const jsonStr = raw.match(/\{[\s\S]*\}/)?.[0];
    if (!jsonStr) throw new SyntaxError("No JSON in response");
    const parsed = JSON.parse(jsonStr);
    if (!parsed.resume) throw new SyntaxError("Missing resume in response");

    const originalBullets = new Set<string>();
    for (const exp of profile.experiences ?? []) {
      for (const r of exp.responsibilities ?? []) {
        if (r) originalBullets.add(r.trim().toLowerCase());
      }
    }
    for (const proj of profile.projects ?? []) {
      if (proj.description) originalBullets.add(proj.description.trim().toLowerCase());
    }

    for (const exp of parsed.resume.experience ?? []) {
      exp.bulletAiModified = exp.bullets.map((b: string) => !originalBullets.has(b.trim().toLowerCase()));
    }
    for (const proj of parsed.resume.projects ?? []) {
      proj.bulletAiModified = proj.bullets.map((b: string) => !originalBullets.has(b.trim().toLowerCase()));
    }

    if (!usingOwnKey) {
      await User.findByIdAndUpdate(userId, {
        $inc: { "tokenBudget.totalUsed": weightedTokens(message.usage.input_tokens, message.usage.output_tokens) },
      });
    }

    const savedResume = await Resume.create({
      userId,
      jdUrl: cleanUrl,
      jdExtracted: jd_data,
      resumeData: parsed.resume,
      matchScore: parsed.match_score,
      keywordsMatched: parsed.keywords_matched,
      keywordsMissing: parsed.keywords_missing,
      suggestions: parsed.suggestions,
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
    console.error("[resume/tailor]", err?.message ?? err);
    if (err instanceof SyntaxError) return NextResponse.json({ error: "AI returned unexpected response. Please try again." }, { status: 500 });
    return NextResponse.json({ error: err?.message ?? "Failed to tailor resume." }, { status: 500 });
  }
}

function buildProfileText(profile: any, user: any): string {
  const lines: string[] = [];
  lines.push(`Name: ${user.name}`);
  lines.push(`Email: ${user.email}`);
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
      for (const r of exp.responsibilities ?? []) if (r) lines.push(`    - ${r}`);
      if (exp.technologies?.length) lines.push(`    Technologies: ${exp.technologies.join(", ")}`);
    }
  }

  if (profile.education?.length) {
    lines.push("\nEducation:");
    for (const edu of profile.education) {
      lines.push(`  ${edu.degree} in ${edu.fieldOfStudy} — ${edu.institution} (${edu.endYear})${edu.grade ? `, ${edu.grade}` : ""}`);
    }
  }

  if (profile.skills?.length) lines.push(`\nSkills: ${profile.skills.join(", ")}`);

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
