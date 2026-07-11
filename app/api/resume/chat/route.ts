import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import { getAnthropicClient } from "@/lib/anthropic-client";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { message, resumeData, jdData, history } = await req.json();
    const userId = (session.user as any).id;
    const { client } = await getAnthropicClient(userId);

    const systemPrompt = `You are an expert resume editor helping a candidate improve their tailored resume.

Current resume (JSON):
${JSON.stringify(resumeData, null, 2)}

${jdData ? `Target job: ${jdData.job_title} at ${jdData.company}
JD keywords: ${jdData.keywords?.join(", ")}` : ""}

Your job:
- Make ONLY the specific changes the user requests
- Keep all facts accurate — never invent companies, dates, or metrics
- When rewriting bullets, use strong action verbs and quantify impact
- Return the COMPLETE updated resume JSON plus a short explanation

Respond in this exact JSON format (no markdown):
{
  "reply": "Brief explanation of what you changed (1-2 sentences)",
  "resumeData": { ...complete updated resume object... }
}

If the user asks something that isn't a resume edit (e.g. a question), still return the JSON with the unchanged resumeData and your answer in "reply".`;

    const messages: any[] = (history ?? []).map((m: any) => ({
      role: m.role,
      content: m.content,
    }));
    messages.push({ role: "user", content: message });

    const response = await client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 3000,
      system: systemPrompt,
      messages,
    });

    const raw = response.content[0].type === "text" ? response.content[0].text.trim() : "";
    const jsonStr = raw.match(/\{[\s\S]*\}/)?.[0];
    if (!jsonStr) throw new SyntaxError("No JSON in response");
    const parsed = JSON.parse(jsonStr);

    return NextResponse.json({ reply: parsed.reply, resumeData: parsed.resumeData });
  } catch (err: any) {
    console.error("[resume/chat]", err?.message ?? err);
    if (err instanceof SyntaxError) {
      return NextResponse.json({ error: "AI returned unexpected response. Please try again." }, { status: 500 });
    }
    return NextResponse.json({ error: err?.message ?? "Chat failed." }, { status: 500 });
  }
}
