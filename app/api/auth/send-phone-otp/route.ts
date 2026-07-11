import { NextRequest, NextResponse } from "next/server";
import { randomInt } from "crypto";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";
import { sendSmsOtp } from "@/lib/sms";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { phone } = await req.json();
    if (!phone || !/^\+?[\d\s\-]{8,15}$/.test(phone.trim())) {
      return NextResponse.json({ error: "Enter a valid phone number" }, { status: 400 });
    }

    const userId = (session.user as any).id;
    await connectToDatabase();

    const code = String(randomInt(100000, 999999));
    const expiry = new Date(Date.now() + 10 * 60 * 1000);

    await User.findByIdAndUpdate(userId, {
      phone: phone.trim(),
      phoneVerificationCode: code,
      phoneVerificationExpiry: expiry,
    });

    await sendSmsOtp(phone.trim(), code);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("[send-phone-otp]", err?.message ?? err);
    return NextResponse.json({ error: err?.message ?? "Failed to send OTP" }, { status: 500 });
  }
}
