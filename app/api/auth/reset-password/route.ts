import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";

export async function POST(req: NextRequest) {
  try {
    const { email, code, password } = await req.json();
    if (!email || !code || !password) {
      return NextResponse.json({ error: "All fields are required" }, { status: 400 });
    }
    if (password.length < 8) {
      return NextResponse.json({ error: "Password must be at least 8 characters" }, { status: 400 });
    }

    await connectToDatabase();
    const user = await User.findOne({ email: email.toLowerCase() })
      .select("+password +verificationCode +verificationExpiry");

    if (!user) return NextResponse.json({ error: "Invalid or expired code" }, { status: 400 });

    if (
      user.verificationCode !== code ||
      !user.verificationExpiry ||
      user.verificationExpiry < new Date()
    ) {
      return NextResponse.json({ error: "Invalid or expired code" }, { status: 400 });
    }

    user.password = await bcrypt.hash(password, 12);
    user.verificationCode = undefined;
    user.verificationExpiry = undefined;
    await user.save();

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[reset-password]", err);
    return NextResponse.json({ error: "Failed to reset password" }, { status: 500 });
  }
}
