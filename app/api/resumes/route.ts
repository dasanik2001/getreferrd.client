import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import { connectToDatabase } from "@/lib/mongodb";
import Resume from "@/models/Resume";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await connectToDatabase();
  const userId = (session.user as any).id;
  const resumes = await Resume.find({ userId }).sort({ createdAt: -1 }).lean();
  return NextResponse.json({ resumes });
}
