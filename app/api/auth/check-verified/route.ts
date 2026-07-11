import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";

// Used by sign-in form to detect if a failed login is due to unverified email
export async function POST(req: NextRequest) {
  const { email } = await req.json();
  if (!email) return NextResponse.json({ needsVerification: false });
  await connectToDatabase();
  const user = await User.findOne({ email: email.toLowerCase() }).select("emailVerified").lean() as any;
  return NextResponse.json({ needsVerification: user ? !user.emailVerified : false });
}
