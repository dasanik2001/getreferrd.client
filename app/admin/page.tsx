"use client";

import { useState } from "react";
import { signOut } from "next-auth/react";
import {
  Users, FileText, TrendingUp, Zap, LogOut, ShieldCheck,
  CheckCircle, Clock, XCircle, Trophy, ChevronRight,
} from "lucide-react";

// ── Mock data for admin preview ─────────────────────────────────────
const MOCK_USERS = [
  { id: "1", name: "Arjun Sharma", email: "arjun.sharma@gmail.com", tier: "free", joinedAt: "2026-06-01", resumeCount: 8, tokenUsed: 28000, tokenTotal: 50000 },
  { id: "2", name: "Priya Nair", email: "priya.nair@outlook.com", tier: "pro", joinedAt: "2026-05-18", resumeCount: 34, tokenUsed: 310000, tokenTotal: 500000 },
  { id: "3", name: "Rahul Gupta", email: "rahul.gupta@gmail.com", tier: "free", joinedAt: "2026-06-10", resumeCount: 3, tokenUsed: 10500, tokenTotal: 50000 },
  { id: "4", name: "Sneha Iyer", email: "sneha.iyer@yahoo.com", tier: "premium", joinedAt: "2026-04-22", resumeCount: 91, tokenUsed: 920000, tokenTotal: 0 },
  { id: "5", name: "Karan Mehta", email: "karan.mehta@proton.me", tier: "free", joinedAt: "2026-06-20", resumeCount: 1, tokenUsed: 3500, tokenTotal: 50000 },
  { id: "6", name: "Ananya Bose", email: "ananya.bose@gmail.com", tier: "pro", joinedAt: "2026-06-05", resumeCount: 22, tokenUsed: 77000, tokenTotal: 500000 },
];

const MOCK_RESUMES = [
  { id: "r1", user: "Arjun Sharma", role: "Senior Backend Engineer", company: "Razorpay", score: 87, status: "interview", date: "2026-06-24" },
  { id: "r2", user: "Priya Nair", role: "Product Designer", company: "Figma", score: 91, status: "applied", date: "2026-06-25" },
  { id: "r3", user: "Rahul Gupta", role: "Data Scientist", company: "Meesho", score: 63, status: "draft", date: "2026-06-23" },
  { id: "r4", user: "Sneha Iyer", role: "Staff Engineer", company: "Google India", score: 95, status: "offer", date: "2026-06-20" },
  { id: "r5", user: "Karan Mehta", role: "Frontend Engineer", company: "PhonePe", score: 78, status: "applied", date: "2026-06-26" },
  { id: "r6", user: "Ananya Bose", role: "DevOps Engineer", company: "Atlassian", score: 82, status: "rejected", date: "2026-06-22" },
];

const tierColors: Record<string, string> = {
  free: "bg-slate-100 text-slate-600",
  pro: "bg-blue-50 text-blue-700",
  premium: "bg-purple-50 text-purple-700",
};

const statusColors: Record<string, string> = {
  draft: "bg-slate-100 text-slate-500",
  applied: "bg-blue-50 text-blue-700",
  interview: "bg-amber-50 text-amber-700",
  rejected: "bg-red-50 text-red-600",
  offer: "bg-emerald-50 text-emerald-700",
};

const statusIcons: Record<string, React.ReactNode> = {
  draft: <Clock size={11} />,
  applied: <ChevronRight size={11} />,
  interview: <TrendingUp size={11} />,
  rejected: <XCircle size={11} />,
  offer: <Trophy size={11} />,
};

// ── Metric helpers ──────────────────────────────────────────────────
const totalResumes = MOCK_RESUMES.length;
const totalUsers = MOCK_USERS.length;
const avgScore = Math.round(MOCK_RESUMES.reduce((s, r) => s + r.score, 0) / totalResumes);
const offersCount = MOCK_RESUMES.filter((r) => r.status === "offer").length;
const interviewCount = MOCK_RESUMES.filter((r) => r.status === "interview").length;
const freeCount = MOCK_USERS.filter((u) => u.tier === "free").length;
const proCount = MOCK_USERS.filter((u) => u.tier === "pro").length;
const premiumCount = MOCK_USERS.filter((u) => u.tier === "premium").length;

export default function AdminDashboard() {
  const [tab, setTab] = useState<"overview" | "users" | "resumes">("overview");

  return (
    <div className="min-h-screen bg-slate-900 text-white flex flex-col">
      {/* Top bar */}
      <header className="border-b border-slate-700 bg-slate-800 px-6 py-3 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-blue-600 flex items-center justify-center">
            <ShieldCheck size={16} className="text-white" />
          </div>
          <div>
            <span className="font-bold text-white">GetReferrd</span>
            <span className="ml-2 text-xs font-medium text-slate-400 bg-slate-700 px-2 py-0.5 rounded-md">Admin Panel</span>
          </div>
        </div>
        <button
          onClick={() => signOut({ callbackUrl: "/admin/login" })}
          className="flex items-center gap-1.5 text-sm text-slate-400 hover:text-red-400 transition-colors"
        >
          <LogOut size={14} /> Sign out
        </button>
      </header>

      <div className="flex-1 max-w-7xl mx-auto w-full px-6 py-8">
        {/* Page tabs */}
        <div className="flex gap-1 mb-8 bg-slate-800 border border-slate-700 rounded-xl p-1 w-fit">
          {(["overview", "users", "resumes"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-2 rounded-lg text-sm font-medium capitalize transition-colors ${
                tab === t ? "bg-blue-600 text-white" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {tab === "overview" && <OverviewTab />}
        {tab === "users" && <UsersTab />}
        {tab === "resumes" && <ResumesTab />}
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, sub, color = "blue" }: { icon: React.ReactNode; label: string; value: string | number; sub?: string; color?: string }) {
  const colors: Record<string, string> = { blue: "bg-blue-600", emerald: "bg-emerald-600", amber: "bg-amber-600", purple: "bg-purple-600" };
  return (
    <div className="bg-slate-800 border border-slate-700 rounded-2xl p-5">
      <div className={`w-9 h-9 rounded-xl ${colors[color]} flex items-center justify-center mb-3`}>{icon}</div>
      <p className="text-2xl font-bold text-white">{value}</p>
      <p className="text-sm text-slate-400 mt-0.5">{label}</p>
      {sub && <p className="text-xs text-slate-500 mt-1">{sub}</p>}
    </div>
  );
}

function OverviewTab() {
  const applicationFunnelData = [
    { label: "Tailored", count: totalResumes, color: "bg-blue-500" },
    { label: "Applied", count: MOCK_RESUMES.filter(r => ["applied","interview","offer"].includes(r.status)).length, color: "bg-indigo-500" },
    { label: "Interviews", count: interviewCount, color: "bg-amber-500" },
    { label: "Offers", count: offersCount, color: "bg-emerald-500" },
  ];
  const max = applicationFunnelData[0].count;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={<Users size={16} className="text-white" />} label="Total Users" value={totalUsers} sub={`${freeCount} free · ${proCount} pro · ${premiumCount} premium`} color="blue" />
        <StatCard icon={<FileText size={16} className="text-white" />} label="Resumes Generated" value={totalResumes} sub="last 30 days" color="purple" />
        <StatCard icon={<TrendingUp size={16} className="text-white" />} label="Avg ATS Score" value={`${avgScore}%`} sub="across all tailors" color="amber" />
        <StatCard icon={<Trophy size={16} className="text-white" />} label="Offers Received" value={offersCount} sub={`${interviewCount} in interviews`} color="emerald" />
      </div>

      {/* Tier split */}
      <div className="bg-slate-800 border border-slate-700 rounded-2xl p-5">
        <h2 className="font-semibold text-white mb-4">User Tier Distribution</h2>
        <div className="flex gap-6">
          {[
            { label: "Free", count: freeCount, pct: Math.round((freeCount / totalUsers) * 100), color: "bg-slate-500" },
            { label: "Pro", count: proCount, pct: Math.round((proCount / totalUsers) * 100), color: "bg-blue-500" },
            { label: "Premium", count: premiumCount, pct: Math.round((premiumCount / totalUsers) * 100), color: "bg-purple-500" },
          ].map((t) => (
            <div key={t.label} className="flex-1">
              <div className="flex items-end justify-between mb-1">
                <span className="text-xs text-slate-400">{t.label}</span>
                <span className="text-xs font-bold text-white">{t.pct}%</span>
              </div>
              <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                <div className={`h-full rounded-full ${t.color}`} style={{ width: `${t.pct}%` }} />
              </div>
              <p className="text-xs text-slate-500 mt-1">{t.count} users</p>
            </div>
          ))}
        </div>
      </div>

      {/* Application funnel */}
      <div className="bg-slate-800 border border-slate-700 rounded-2xl p-5">
        <h2 className="font-semibold text-white mb-4">Application Funnel</h2>
        <div className="space-y-3">
          {applicationFunnelData.map((d) => (
            <div key={d.label} className="flex items-center gap-4">
              <span className="text-xs text-slate-400 w-20 shrink-0">{d.label}</span>
              <div className="flex-1 h-6 bg-slate-700 rounded-lg overflow-hidden">
                <div className={`h-full rounded-lg ${d.color} flex items-center px-2`} style={{ width: `${(d.count / max) * 100}%` }}>
                  <span className="text-xs font-bold text-white">{d.count}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function UsersTab() {
  return (
    <div className="bg-slate-800 border border-slate-700 rounded-2xl overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-700 flex items-center justify-between">
        <h2 className="font-semibold text-white flex items-center gap-2"><Users size={15} /> All Users ({MOCK_USERS.length})</h2>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-700 text-xs text-slate-500 uppercase tracking-wide">
              <th className="text-left px-5 py-3">User</th>
              <th className="text-left px-5 py-3">Tier</th>
              <th className="text-left px-5 py-3">Resumes</th>
              <th className="text-left px-5 py-3">Token Usage</th>
              <th className="text-left px-5 py-3">Joined</th>
            </tr>
          </thead>
          <tbody>
            {MOCK_USERS.map((u) => {
              const pct = u.tokenTotal > 0 ? Math.round((u.tokenUsed / u.tokenTotal) * 100) : 100;
              return (
                <tr key={u.id} className="border-b border-slate-700/50 hover:bg-slate-700/30 transition-colors">
                  <td className="px-5 py-3">
                    <div>
                      <p className="font-medium text-white">{u.name}</p>
                      <p className="text-xs text-slate-500">{u.email}</p>
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${tierColors[u.tier]}`}>{u.tier}</span>
                  </td>
                  <td className="px-5 py-3 font-medium text-white">{u.resumeCount}</td>
                  <td className="px-5 py-3">
                    <div className="w-32">
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-slate-400">{(u.tokenUsed / 1000).toFixed(0)}k used</span>
                        <span className="text-slate-500">{pct}%</span>
                      </div>
                      <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${pct >= 80 ? "bg-red-500" : "bg-blue-500"}`}
                          style={{ width: `${Math.min(pct, 100)}%` }}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-xs text-slate-400">{new Date(u.joinedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ResumesTab() {
  return (
    <div className="bg-slate-800 border border-slate-700 rounded-2xl overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-700">
        <h2 className="font-semibold text-white flex items-center gap-2"><FileText size={15} /> All Generated Resumes ({MOCK_RESUMES.length})</h2>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-700 text-xs text-slate-500 uppercase tracking-wide">
              <th className="text-left px-5 py-3">User</th>
              <th className="text-left px-5 py-3">Role</th>
              <th className="text-left px-5 py-3">Company</th>
              <th className="text-left px-5 py-3">ATS Score</th>
              <th className="text-left px-5 py-3">Status</th>
              <th className="text-left px-5 py-3">Date</th>
            </tr>
          </thead>
          <tbody>
            {MOCK_RESUMES.map((r) => (
              <tr key={r.id} className="border-b border-slate-700/50 hover:bg-slate-700/30 transition-colors">
                <td className="px-5 py-3 font-medium text-white">{r.user}</td>
                <td className="px-5 py-3 text-slate-300">{r.role}</td>
                <td className="px-5 py-3 text-slate-400">{r.company}</td>
                <td className="px-5 py-3">
                  <span className={`font-bold text-sm ${r.score >= 80 ? "text-emerald-400" : r.score >= 60 ? "text-amber-400" : "text-red-400"}`}>
                    {r.score}%
                  </span>
                </td>
                <td className="px-5 py-3">
                  <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${statusColors[r.status]}`}>
                    {statusIcons[r.status]} {r.status}
                  </span>
                </td>
                <td className="px-5 py-3 text-xs text-slate-400">{new Date(r.date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
