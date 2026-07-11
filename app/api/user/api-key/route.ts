import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";
import Anthropic from "@anthropic-ai/sdk";

// GET — check if key is set (never return the full key)
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  await connectToDatabase();
  const user = await User.findById((session.user as any).id).select("+ownApiKey").lean() as any;
  const key: string = user?.ownApiKey ?? "";
  return NextResponse.json({
    hasKey: !!key,
    maskedKey: key ? `sk-ant-...${key.slice(-4)}` : null,
  });
}

// POST — save API key (validate it first)
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { apiKey } = await req.json();
  if (!apiKey?.startsWith("sk-ant-")) {
    return NextResponse.json({ error: "Invalid key format. Anthropic keys start with sk-ant-" }, { status: 400 });
  }

  // Validate the key actually works
  try {
    const client = new Anthropic({ apiKey });
    await client.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 5,
      messages: [{ role: "user", content: "hi" }],
    });
  } catch (err: any) {
    const msg: string = err?.message ?? "";
    if (msg.includes("401") || msg.includes("authentication") || msg.includes("invalid")) {
      return NextResponse.json({ error: "API key is invalid or has no permissions." }, { status: 400 });
    }
    if (msg.includes("credit") || msg.includes("balance")) {
      return NextResponse.json({ error: "API key is valid but the Anthropic account has no credits." }, { status: 400 });
    }
    return NextResponse.json({ error: "Could not verify the key. Please try again." }, { status: 400 });
  }

  await connectToDatabase();
  await User.findByIdAndUpdate((session.user as any).id, { ownApiKey: apiKey });
  return NextResponse.json({ success: true });
}

// DELETE — remove saved key
export async function DELETE() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  await connectToDatabase();
  await User.findByIdAndUpdate((session.user as any).id, { $unset: { ownApiKey: 1 } });
  return NextResponse.json({ success: true });
}
