import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import { connectToDatabase } from "@/lib/mongodb";
import Profile from "@/models/Profile";

function calcCompletion(data: any): number {
  let score = 0;
  if (data.headline) score += 15;
  if (data.phone) score += 10;
  if (data.city) score += 5;
  if (data.linkedinUrl) score += 5;
  if (data.employmentStatus) score += 5;
  if (data.experiences?.length > 0) score += 25;
  if (data.education?.length > 0) score += 15;
  if (data.skills?.length >= 3) score += 15;
  if (data.targetTitles?.length > 0) score += 5;
  return Math.min(score, 100);
}

// GET — fetch current user's profile
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await connectToDatabase();
  const userId = (session.user as any).id;
  const profile = await Profile.findOne({ userId }).lean();
  return NextResponse.json({ profile: profile ?? null });
}

// POST — create or update profile (upsert)
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const userId = (session.user as any).id;
  const body = await req.json();

  await connectToDatabase();

  const completionPct = calcCompletion(body);

  const profile = await Profile.findOneAndUpdate(
    { userId },
    { ...body, userId, completionPct },
    { upsert: true, new: true, runValidators: false }
  );

  return NextResponse.json({ profile }, { status: 200 });
}
