import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";

export async function GET(_req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await connectToDatabase();
  const user = await User.findById((session.user as any).id).lean() as any;

  return NextResponse.json({
    phoneVerified: user?.phoneVerified ?? false,
    phone: user?.phone ?? null,
    flexyEnabled: user?.flexyEnabled ?? false,
  });
}
