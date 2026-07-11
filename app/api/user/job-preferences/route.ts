import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  await connectToDatabase();
  const user = await User.findById((session.user as any).id).lean() as any;
  return NextResponse.json(user?.jobPreferences ?? { companies: [], roles: [], locations: [], yoeMin: 0, yoeMax: 10 });
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  const prefs = {
    companies: (body.companies ?? []).slice(0, 10),
    roles: (body.roles ?? []).slice(0, 10),
    locations: (body.locations ?? []).slice(0, 5),
    yoeMin: Math.max(0, Number(body.yoeMin) || 0),
    yoeMax: Math.min(30, Number(body.yoeMax) || 10),
  };
  await connectToDatabase();
  await User.findByIdAndUpdate((session.user as any).id, { jobPreferences: prefs });
  return NextResponse.json({ success: true });
}
