import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";
import OpenAI from "openai";

export async function GET(_req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await connectToDatabase();
  const user = await User.findById((session.user as any).id).select("+ownOpenAiKey").lean() as any;
  const key: string = user?.ownOpenAiKey ?? "";
  return NextResponse.json({
    hasKey: !!key,
    maskedKey: key ? `sk-...${key.slice(-4)}` : null,
  });
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { apiKey } = await req.json();
  if (!apiKey?.startsWith("sk-")) {
    return NextResponse.json({ error: "OpenAI keys start with sk-" }, { status: 400 });
  }

  // Validate by making a real API call
  try {
    const client = new OpenAI({ apiKey });
    await client.models.list();
  } catch {
    return NextResponse.json({ error: "Key is invalid or lacks permissions. Check your OpenAI account." }, { status: 400 });
  }

  await connectToDatabase();
  await User.findByIdAndUpdate((session.user as any).id, { ownOpenAiKey: apiKey });
  return NextResponse.json({ success: true, maskedKey: `sk-...${apiKey.slice(-4)}` });
}

export async function DELETE(_req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await connectToDatabase();
  await User.findByIdAndUpdate((session.user as any).id, { $unset: { ownOpenAiKey: 1 } });
  return NextResponse.json({ success: true });
}
