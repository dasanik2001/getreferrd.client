"use client";

import Link from "next/link";
import { Zap, AlertTriangle } from "lucide-react";
import { tokensToCredits } from "@/lib/utils";

interface TokenBarProps {
  totalAllocated: number;
  totalUsed: number;
  periodEnd: string;
  tier: string;
}

export function TokenBar({ totalAllocated, totalUsed, periodEnd, tier }: TokenBarProps) {
  const remaining = totalAllocated - totalUsed;
  const pct = Math.round((totalUsed / totalAllocated) * 100);
  const credits = tokensToCredits(remaining);
  const isLow = remaining < 12_000; // < 2 resumes left
  const resetDate = new Date(periodEnd).toLocaleDateString("en-IN", { day: "numeric", month: "long" });

  return (
    <div className={`rounded-xl border p-4 ${isLow ? "border-amber-200 bg-amber-50" : "border-slate-200 bg-white"}`}>
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          {isLow ? (
            <AlertTriangle size={16} className="text-amber-500 shrink-0" />
          ) : (
            <Zap size={16} className="text-blue-500 shrink-0" />
          )}
          <div>
            <p className="text-sm font-semibold text-slate-800">
              {tier === "premium" ? "Unlimited" : `~${credits} resume${credits !== 1 ? "s" : ""} remaining`}
            </p>
            <p className="text-xs text-slate-500">
              {tier === "free"
                ? "One-time free budget · Add your own key for unlimited"
                : tier === "pro"
                ? `Resets ${resetDate} · Pro`
                : `Resets ${resetDate} · ${tier.charAt(0).toUpperCase() + tier.slice(1)}`}
            </p>
          </div>
        </div>
        {tier === "free" && (
          <Link
            href="/upgrade"
            className="text-xs font-semibold text-blue-600 hover:text-blue-700 whitespace-nowrap"
          >
            Upgrade →
          </Link>
        )}
      </div>
      {tier !== "premium" && (
        <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${isLow ? "bg-amber-400" : "bg-blue-500"}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      )}
    </div>
  );
}
