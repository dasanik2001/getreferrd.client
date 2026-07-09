"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { Navbar } from "@/components/Navbar";
import { TokenBar } from "@/components/TokenBar";
import { ResumeCard } from "@/components/ResumeCard";
import { ArrowRight, FileText, Zap, User, TrendingUp, AlertCircle, Loader2 } from "lucide-react";

interface Resume { _id: string; id?: string; jdExtracted?: any; matchScore?: number | null; keywordsMatched?: string[]; keywordsMissing?: string[]; status: string; createdAt: string; }

export default function DashboardPage() {
  const { data: session } = useSession();
  const firstName = session?.user?.name?.split(" ")[0] ?? "there";
  const tier = (session?.user as any)?.tier ?? "free";
  const totalAllocated = tier === "premium" ? Infinity : tier === "pro" ? 500000 : 50000;

  const [resumes, setResumes] = useState<Resume[]>([]);
  const [completionPct, setCompletionPct] = useState(0);
  const [tokenData, setTokenData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/resumes").then(r => r.json()).catch(() => ({ resumes: [] })),
      fetch("/api/profile").then(r => r.json()).catch(() => ({ profile: null })),
      fetch("/api/tokens").then(r => r.json()).catch(() => null),
    ]).then(([resumeData, profileData, tokenRes]) => {
      setResumes(resumeData.resumes ?? []);
      setCompletionPct(profileData.profile?.completionPct ?? 0);
      setTokenData(tokenRes);
    }).finally(() => setLoading(false));
  }, []);

  const recentResumes = resumes.slice(0, 3);
  const interviewCount = resumes.filter(r => r.status === "interview").length;
  const stats = [
    { label: "Resumes tailored", value: loading ? "…" : resumes.length, icon: <FileText size={16} className="text-blue-500" /> },
    { label: "Interviews received", value: loading ? "…" : interviewCount, icon: <TrendingUp size={16} className="text-emerald-500" /> },
    { label: "Profile completion", value: loading ? "…" : `${completionPct}%`, icon: <User size={16} className="text-purple-500" /> },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar authenticated />
      <div className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-slate-900">Welcome back, {firstName} 👋</h1>
          <p className="text-slate-500 mt-1">Ready to tailor your next resume?</p>
        </div>

        {!loading && completionPct < 70 && (
          <div className="mb-6 flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
            <AlertCircle size={16} className="text-amber-500 shrink-0" />
            <div className="flex-1">
              <p className="text-sm font-medium text-amber-800">Your profile is {completionPct}% complete</p>
              <p className="text-xs text-amber-600">A complete profile leads to better resume tailoring results.</p>
            </div>
            <Link href="/profile" className="text-xs font-semibold text-amber-700 border border-amber-300 px-3 py-1.5 rounded-lg hover:bg-amber-100 transition-colors">
              Complete profile →
            </Link>
          </div>
        )}

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="grid grid-cols-3 gap-4">
              {stats.map((s) => (
                <div key={s.label} className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-2">{s.icon}<span className="text-xs text-slate-500">{s.label}</span></div>
                  <p className="text-2xl font-bold text-slate-900">{s.value}</p>
                </div>
              ))}
            </div>

            <Link href="/tailor" className="flex items-center justify-between bg-blue-600 hover:bg-blue-700 text-white rounded-2xl px-6 py-5 transition-all hover:-translate-y-0.5 shadow-lg shadow-blue-200 group">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Zap size={16} />
                  <span className="font-semibold text-sm text-blue-200">Tailor a new resume</span>
                </div>
                <p className="font-bold text-lg">Paste a job URL to get started</p>
                <p className="text-sm text-blue-200 mt-0.5">AI tailoring in under 2 minutes</p>
              </div>
              <ArrowRight size={24} className="group-hover:translate-x-1 transition-transform" />
            </Link>

            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-semibold text-slate-900">Recent resumes</h2>
                <Link href="/resumes" className="text-xs font-medium text-blue-600 hover:text-blue-700">View all →</Link>
              </div>
              {loading ? (
                <div className="bg-white border border-slate-200 rounded-xl p-8 flex justify-center">
                  <Loader2 size={20} className="animate-spin text-slate-400" />
                </div>
              ) : recentResumes.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
                  <FileText size={32} className="text-slate-300 mx-auto mb-3" />
                  <p className="text-sm font-medium text-slate-500">No resumes yet</p>
                  <p className="text-xs text-slate-400 mt-1">Tailor your first resume to see it here</p>
                  <Link href="/tailor" className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600">
                    Tailor my first resume <ArrowRight size={12} />
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {recentResumes.map((r) => (
                    <ResumeCard key={r._id} id={r._id} jdExtracted={r.jdExtracted} matchScore={r.matchScore} keywordsMatched={r.keywordsMatched} keywordsMissing={r.keywordsMissing} status={r.status} createdAt={r.createdAt} />
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="space-y-4">
            <TokenBar
              totalAllocated={tokenData?.total_allocated ?? totalAllocated}
              totalUsed={tokenData?.total_used ?? 0}
              periodEnd={tokenData?.period_end ?? new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1).toISOString()}
              tier={tokenData?.tier ?? tier}
            />

            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-slate-800">Profile strength</h3>
                <span className="text-sm font-bold text-blue-600">{loading ? "…" : `${completionPct}%`}</span>
              </div>
              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden mb-3">
                <div className="h-full bg-blue-500 rounded-full transition-all" style={{ width: `${completionPct}%` }} />
              </div>
              {[
                { label: "Basic info", done: completionPct >= 10 },
                { label: "Work experience", done: completionPct >= 35 },
                { label: "Education", done: completionPct >= 50 },
                { label: "Skills", done: completionPct >= 65 },
                { label: "Projects", done: completionPct >= 80 },
                { label: "Job preferences", done: completionPct >= 95 },
              ].map((item) => (
                <div key={item.label} className="flex items-center gap-2 py-1.5">
                  <div className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] ${item.done ? "bg-emerald-500 text-white" : "bg-slate-200 text-slate-400"}`}>
                    {item.done ? "✓" : "·"}
                  </div>
                  <span className={`text-xs ${item.done ? "text-slate-700" : "text-slate-400"}`}>{item.label}</span>
                </div>
              ))}
              <Link href="/profile" className="mt-3 block text-center text-xs font-semibold text-blue-600 border border-blue-200 rounded-lg py-2 hover:bg-blue-50 transition-colors">
                Complete profile
              </Link>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <h3 className="text-sm font-semibold text-slate-800 mb-3">Tips for better results</h3>
              <ul className="space-y-2">
                {[
                  "Add 3+ bullet points per job with measurable impact",
                  "Include technologies used in each role",
                  "Keep your skills section up to date",
                ].map((tip) => (
                  <li key={tip} className="flex items-start gap-2 text-xs text-slate-500">
                    <span className="mt-0.5 text-blue-400">→</span>
                    {tip}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
