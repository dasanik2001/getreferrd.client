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

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return NextResponse.json({ error: "Account not found" }, { status: 404 });
    if (user.emailVerified) return NextResponse.json({ error: "Email already verified" }, { status: 400 });

    const code = String(randomInt(100000, 999999));
    await User.findByIdAndUpdate(user._id, {
      verificationCode: code,
      verificationExpiry: new Date(Date.now() + 10 * 60 * 1000),
    });

    await sendVerificationEmail(email.toLowerCase(), user.name, code);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[resend-verification]", err);
    return NextResponse.json({ error: "Failed to resend code" }, { status: 500 });
  }
}
