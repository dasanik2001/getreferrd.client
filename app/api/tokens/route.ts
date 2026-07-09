import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";
import { TIER_BUDGETS } from "@/lib/token-budget";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await connectToDatabase();
  const userId = (session.user as any).id;
  const user = await User.findById(userId).lean() as any;
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

  const tier = user.tier ?? "free";
  const totalAllocated = TIER_BUDGETS[tier] ?? TIER_BUDGETS.free;
  const totalUsed = user.tokenBudget?.totalUsed ?? 0;
  const periodEnd = user.tokenBudget?.periodEnd
    ?? new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1);

  return NextResponse.json({
    total_allocated: totalAllocated,
    total_used: totalUsed,
    remaining: Math.max(0, totalAllocated - totalUsed),
    tier,
    period_end: new Date(periodEnd).toISOString(),
  });
}
