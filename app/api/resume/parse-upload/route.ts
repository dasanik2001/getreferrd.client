import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

async function extractText(file: File): Promise<string> {
  const buffer = Buffer.from(await file.arrayBuffer());

  if (file.name.toLowerCase().endsWith(".pdf") || file.type === "application/pdf") {
    // pdf-parse is a CJS module; dynamic import gives the module object directly
    const pdfParseModule = await import("pdf-parse");
    const pdfParse: (buf: Buffer) => Promise<{ text: string }> =
      (pdfParseModule as any).default ?? pdfParseModule;
    const result = await pdfParse(buffer);
    return result.text;
  }

  if (
    file.name.toLowerCase().endsWith(".docx") ||
    file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    const mammoth = await import("mammoth");
    const result = await mammoth.extractRawText({ buffer });
    return result.value;
  }

  throw new Error("Unsupported file type. Please upload a PDF or DOCX file.");
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    if (!file) return NextResponse.json({ error: "No file uploaded" }, { status: 400 });

    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: "File too large. Max 5MB." }, { status: 400 });
    }

    const text = await extractText(file);
    const truncated = text.slice(0, 10000);

    const message = await client.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 2000,
      messages: [{
        role: "user",
        content: `You are a resume parser. Extract structured profile data from this resume text.

Return ONLY valid JSON (no markdown) in exactly this shape:
{
  "headline": "current role/title",
  "summary": "2–3 sentence professional summary",
  "phone": "phone number or empty string",
  "linkedinUrl": "linkedin URL or empty string",
  "githubUrl": "github URL or empty string",
  "city": "city name or empty string",
  "yearsExperience": number or null,
  "skills": ["skill1", "skill2"],
  "experiences": [
    {
      "jobTitle": "",
      "companyName": "",
      "employmentType": "Full-time",
      "location": "",
      "startYear": year as number or null,
      "endYear": year as number or null,
      "isCurrent": false,
      "responsibilities": ["bullet 1", "bullet 2"],
      "technologies": ["tech1"]
    }
  ],
  "education": [
    {
      "degree": "B.Tech",
      "fieldOfStudy": "",
      "institution": "",
      "endYear": year as number or null,
      "grade": ""
    }
  ],
  "projects": [
    {
      "title": "",
      "projectType": "personal",
      "description": "",
      "technologies": [],
      "projectUrl": "",
      "githubUrl": ""
    }
  ],
  "certifications": [
    { "name": "", "issuer": "", "credentialUrl": "" }
  ]
}

Resume text:
${truncated}`,
      }],
    });

    const raw = message.content[0].type === "text" ? message.content[0].text.trim() : "";
    const parsed = JSON.parse(raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim());

    return NextResponse.json({ profile: parsed });
  } catch (err: any) {
    console.error("[parse-upload]", err?.message ?? err);
    if (err instanceof SyntaxError) {
      return NextResponse.json({ error: "Could not parse resume. Please try a different file." }, { status: 422 });
    }
    return NextResponse.json({ error: err?.message ?? "Failed to parse resume." }, { status: 500 });
  }
}
