import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { randomInt } from "crypto";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";
import { sendVerificationEmail } from "@/lib/email";

export async function POST(req: NextRequest) {
  try {
    const { name, email, password } = await req.json();

    if (!name || !email || !password) {
      return NextResponse.json({ error: "All fields are required" }, { status: 400 });
    }
    if (password.length < 8) {
      return NextResponse.json({ error: "Password must be at least 8 characters" }, { status: 400 });
    }

    await connectToDatabase();

    const existing = await User.findOne({ email: email.toLowerCase() })
      .select("+verificationCode +verificationExpiry");

    if (existing) {
      if (existing.emailVerified) {
        return NextResponse.json({ error: "Email already registered" }, { status: 409 });
      }
      // Resend code for unverified account
      const code = String(randomInt(100000, 999999));
      existing.verificationCode = code;
      existing.verificationExpiry = new Date(Date.now() + 10 * 60 * 1000);
      await existing.save();
      await sendVerificationEmail(email.toLowerCase(), existing.name, code);
      return NextResponse.json({ needsVerification: true, email: email.toLowerCase() }, { status: 200 });
    }

    const hashed = await bcrypt.hash(password, 12);
    const code = String(randomInt(100000, 999999));
    const expiry = new Date(Date.now() + 10 * 60 * 1000);

    await User.create({
      name,
      email: email.toLowerCase(),
      password: hashed,
      emailVerified: false,
      verificationCode: code,
      verificationExpiry: expiry,
      // No tokenBudget yet — assigned after verification
    });

    await sendVerificationEmail(email.toLowerCase(), name, code);

    return NextResponse.json({ needsVerification: true, email: email.toLowerCase() }, { status: 201 });
  } catch (err) {
    console.error("[register]", err);
    return NextResponse.json({ error: "Registration failed" }, { status: 500 });
  }
}
