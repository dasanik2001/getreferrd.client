import { NextRequest, NextResponse } from "next/server";
import { randomInt } from "crypto";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";
import { sendVerificationEmail } from "@/lib/email";

export async function POST(req: NextRequest) {
  try {
    const { email } = await req.json();
    if (!email) return NextResponse.json({ error: "Email is required" }, { status: 400 });

    await connectToDatabase();
    const user = await User.findOne({ email: email.toLowerCase() }).select("+verificationCode +verificationExpiry");

    // Always return success to avoid email enumeration
    if (!user || !user.emailVerified) {
      return NextResponse.json({ ok: true });
    }

    const code = String(randomInt(100000, 999999));
    user.verificationCode = code;
    user.verificationExpiry = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();

    await sendVerificationEmail(email.toLowerCase(), user.name, code);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[forgot-password]", err);
    return NextResponse.json({ error: "Failed to send reset code" }, { status: 500 });
  }
}
