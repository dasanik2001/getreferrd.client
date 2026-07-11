import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import { connectToDatabase } from "@/lib/mongodb";
import JobApplication from "@/models/JobApplication";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  await connectToDatabase();
  const apps = await JobApplication.find({ userId: (session.user as any).id })
    .sort({ updatedAt: -1 })
    .lean();
  return NextResponse.json(apps);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  const { jobId, jobTitle, company, location, salary, jobUrl, description } = body;
  if (!jobId || !jobTitle || !company || !jobUrl) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }
  await connectToDatabase();
  const app = await JobApplication.findOneAndUpdate(
    { userId: (session.user as any).id, jobId },
    { jobTitle, company, location: location ?? "", salary: salary ?? null, jobUrl, description: description ?? "", status: "saved" },
    { upsert: true, new: true }
  );
  return NextResponse.json(app);
}
