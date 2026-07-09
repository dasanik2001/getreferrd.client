"use client";

import { useState } from "react";
import Link from "next/link";
import { signOut, useSession } from "next-auth/react";
import { Navbar } from "@/components/Navbar";
import { tokensToCredits } from "@/lib/utils";
import { ArrowLeft, Bell, Shield, CreditCard, LogOut, User } from "lucide-react";

export default function SettingsPage() {
  const { data: session } = useSession();
  const [saved, setSaved] = useState(false);

  const tier = (session?.user as any)?.tier ?? "free";
  const totalAllocated = tier === "premium" ? Infinity : tier === "pro" ? 500000 : 50000;
  const totalUsed = 17500; // TODO: fetch from DB
  const remaining = totalAllocated === Infinity ? Infinity : totalAllocated - totalUsed;
  const credits = remaining === Infinity ? "Unlimited" : tokensToCredits(remaining);
  const periodEnd = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1).toISOString();

  function save() {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar authenticated />
      <div className="flex-1 max-w-3xl mx-auto w-full px-4 sm:px-6 py-8">
        <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 mb-6">
          <ArrowLeft size={14} /> Back to dashboard
        </Link>

        <h1 className="text-2xl font-bold text-slate-900 mb-6">Settings</h1>

        {/* Account info */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 mb-4">
          <div className="flex items-center gap-2 mb-4">
            <User size={16} className="text-slate-500" />
            <h2 className="font-semibold text-slate-900">Account</h2>
          </div>
          <div className="space-y-4">
            <div className="flex items-center justify-between py-2 border-b border-slate-100">
              <div>
                <p className="text-xs text-slate-500">Full name</p>
                <p className="text-sm font-medium text-slate-900">{session?.user?.name ?? "—"}</p>
              </div>
              <button className="text-xs text-blue-600 font-medium hover:text-blue-700">Edit</button>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-slate-100">
              <div>
                <p className="text-xs text-slate-500">Email</p>
                <p className="text-sm font-medium text-slate-900">{session?.user?.email ?? "—"}</p>
              </div>
            </div>
            <div className="flex items-center justify-between py-2">
              <div>
                <p className="text-xs text-slate-500">Member since</p>
                <p className="text-sm font-medium text-slate-900">June 2026</p>
              </div>
            </div>
          </div>
        </div>

        {/* Plan */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 mb-4">
          <div className="flex items-center gap-2 mb-4">
            <CreditCard size={16} className="text-slate-500" />
            <h2 className="font-semibold text-slate-900">Plan & Usage</h2>
          </div>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-semibold text-slate-900 capitalize">{tier} Plan</p>
              <p className="text-xs text-slate-500 mt-0.5">
                ~{credits} resume tailors remaining this month
              </p>
              <div className="mt-2 w-48 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-blue-500 rounded-full"
                  style={{ width: `${totalAllocated === Infinity ? 20 : (totalUsed / totalAllocated) * 100}%` }}
                />
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Resets {new Date(periodEnd).toLocaleDateString("en-IN", { day: "numeric", month: "long" })}
              </p>
            </div>
            <Link
              href="/upgrade"
              className="text-xs font-semibold bg-blue-600 text-white px-3 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              Upgrade →
            </Link>
          </div>
        </div>

        {/* Notifications */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 mb-4">
          <div className="flex items-center gap-2 mb-4">
            <Bell size={16} className="text-slate-500" />
            <h2 className="font-semibold text-slate-900">Notifications</h2>
          </div>
          <div className="space-y-3">
            {[
              { label: "Token low warning", sub: "Alert when you have ~2 tailors left", default: true },
              { label: "Weekly digest", sub: "Summary of your applications and activity", default: false },
              { label: "Callback follow-up", sub: "Reminder to update status after applying", default: true },
            ].map((n) => (
              <div key={n.label} className="flex items-start justify-between py-2 border-b border-slate-100 last:border-0">
                <div>
                  <p className="text-sm font-medium text-slate-800">{n.label}</p>
                  <p className="text-xs text-slate-500">{n.sub}</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" defaultChecked={n.default} className="sr-only peer" />
                  <div className="w-9 h-5 bg-slate-200 peer-focus:ring-2 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:bg-blue-600 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all" />
                </label>
              </div>
            ))}
          </div>
          <button
            onClick={save}
            className={`mt-4 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${saved ? "bg-emerald-500 text-white" : "bg-blue-600 text-white hover:bg-blue-700"}`}
          >
            {saved ? "✓ Saved" : "Save preferences"}
          </button>
        </div>

        {/* Privacy */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 mb-4">
          <div className="flex items-center gap-2 mb-4">
            <Shield size={16} className="text-slate-500" />
            <h2 className="font-semibold text-slate-900">Privacy & Data</h2>
          </div>
          <div className="space-y-2">
            {[
              "Your resume data is encrypted at rest",
              "JD data is never stored after generation",
              "We never share your data with employers",
              "References are private and never shared without consent",
            ].map((item) => (
              <p key={item} className="text-sm text-slate-600 flex items-start gap-2">
                <span className="text-emerald-500 mt-0.5">✓</span> {item}
              </p>
            ))}
          </div>
          <div className="mt-4 pt-4 border-t border-slate-100 flex gap-3">
            <button className="text-xs font-medium text-slate-500 hover:text-slate-700 underline">Export my data</button>
            <button className="text-xs font-medium text-red-500 hover:text-red-700 underline">Delete my account</button>
          </div>
        </div>

        {/* Sign out */}
        <button
          onClick={() => signOut({ callbackUrl: "/" })}
          className="flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-red-500 transition-colors"
        >
          <LogOut size={15} />
          Sign out
        </button>
      </div>
    </div>
  );
}
