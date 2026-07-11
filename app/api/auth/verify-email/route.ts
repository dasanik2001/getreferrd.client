import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";

export async function POST(req: NextRequest) {
  try {
    const { email, code } = await req.json();
    if (!email || !code) {
      return NextResponse.json({ error: "Email and code are required" }, { status: 400 });
    }

    await connectToDatabase();

    const user = await User.findOne({ email: email.toLowerCase() })
      .select("+verificationCode +verificationExpiry");

    if (!user) return NextResponse.json({ error: "Account not found" }, { status: 404 });
    if (user.emailVerified) return NextResponse.json({ success: true, alreadyVerified: true });

    if (!user.verificationCode || user.verificationCode !== code.trim()) {
      return NextResponse.json({ error: "Invalid verification code" }, { status: 400 });
    }
    if (!user.verificationExpiry || user.verificationExpiry < new Date()) {
      return NextResponse.json({ error: "Code has expired. Request a new one." }, { status: 400 });
    }

    // Activate account and assign token budget
    const now = new Date();
    await User.findByIdAndUpdate(user._id, {
      emailVerified: true,
      $unset: { verificationCode: 1, verificationExpiry: 1 },
      tokenBudget: {
        totalAllocated: 120_000,
        totalUsed: 0,
        periodStart: now,
        periodEnd: new Date(now.getFullYear(), now.getMonth() + 1, 1),
      },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[verify-email]", err);
    return NextResponse.json({ error: "Verification failed" }, { status: 500 });
  }
}
