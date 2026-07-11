import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import { connectToDatabase } from "@/lib/mongodb";
import JobApplication from "@/models/JobApplication";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const { status, notes } = await req.json();
  await connectToDatabase();
  const update: any = {};
  if (status) {
    update.status = status;
    if (status === "applied") update.appliedAt = new Date();
  }
  if (notes !== undefined) update.notes = notes;
  const app = await JobApplication.findOneAndUpdate(
    { _id: id, userId: (session.user as any).id },
    update,
    { new: true }
  );
  if (!app) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(app);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  await connectToDatabase();
  await JobApplication.findOneAndDelete({ _id: id, userId: (session.user as any).id });
  return NextResponse.json({ success: true });
}
