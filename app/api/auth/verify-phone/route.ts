import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { code } = await req.json();
    if (!code) return NextResponse.json({ error: "Code is required" }, { status: 400 });

    const userId = (session.user as any).id;
    await connectToDatabase();

    const user = await User.findById(userId)
      .select("+phoneVerificationCode +phoneVerificationExpiry")
      .lean() as any;

    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });
    if (user.phoneVerified) return NextResponse.json({ success: true, alreadyVerified: true });

    if (user.phoneVerificationCode !== code.trim()) {
      return NextResponse.json({ error: "Invalid code" }, { status: 400 });
    }
    if (!user.phoneVerificationExpiry || user.phoneVerificationExpiry < new Date()) {
      return NextResponse.json({ error: "Code has expired. Request a new one." }, { status: 400 });
    }

    await User.findByIdAndUpdate(userId, {
      phoneVerified: true,
      flexyEnabled: true,
      $unset: { phoneVerificationCode: 1, phoneVerificationExpiry: 1 },
    });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("[verify-phone]", err?.message ?? err);
    return NextResponse.json({ error: "Verification failed" }, { status: 500 });
  }
}
