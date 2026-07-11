"use client";

import { useState, useEffect, useCallback } from "react";
import { Navbar } from "@/components/Navbar";
import Link from "next/link";
import {
  Briefcase, MapPin, Building2, RefreshCw, ExternalLink, Settings2,
  Loader2, Star, X, Copy, Check, Phone, Mail, Globe,
  ChevronRight, BookmarkPlus, Bookmark,
} from "lucide-react";

interface Job {
  id: string;
  title: string;
  company: string;
  location: string;
  salary: string | null;
  description: string;
  url: string;
  postedAt: string;
  matchedCompany: boolean;
}

interface Application {
  _id: string;
  jobId: string;
  status: "saved" | "applied" | "interviewing" | "rejected" | "offer";
  notes: string;
  appliedAt?: string;
}

interface Profile {
  name: string;
  email: string;
  phone: string;
  linkedinUrl: string;
  githubUrl: string;
  skills: string[];
  headline: string;
  summary: string;
  experiences: Array<{ jobTitle: string; companyName: string; startYear: number; endYear?: number; isCurrent: boolean; responsibilities: string[] }>;
}

const STATUS_CONFIG = {
  saved:        { label: "Saved",        color: "bg-slate-100 text-slate-600",   dot: "bg-slate-400" },
  applied:      { label: "Applied",      color: "bg-blue-50 text-blue-700",      dot: "bg-blue-500" },
  interviewing: { label: "Interviewing", color: "bg-violet-50 text-violet-700",  dot: "bg-violet-500" },
  rejected:     { label: "Rejected",     color: "bg-red-50 text-red-600",        dot: "bg-red-400" },
  offer:        { label: "Offer 🎉",     color: "bg-emerald-50 text-emerald-700",dot: "bg-emerald-500" },
} as const;

function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try { await navigator.clipboard.writeText(text); }
    catch {
      const ta = document.createElement("textarea");
      ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select(); document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }
  return (
    <button onClick={copy} className="shrink-0 flex items-center gap-1 text-[11px] px-2 py-1 rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-700 transition-colors">
      {copied ? <><Check size={10} className="text-emerald-500" /> Copied</> : <><Copy size={10} /> {label}</>}
    </button>
  );
}

export default function JobsPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [prefs, setPrefs] = useState<any>(null);
  const [lastFetched, setLastFetched] = useState<Date | null>(null);

  // Applications map: jobId → Application
  const [applications, setApplications] = useState<Record<string, Application>>({});

  // Selected job for side panel
  const [selected, setSelected] = useState<Job | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [notes, setNotes] = useState("");
  const [savingNotes, setSavingNotes] = useState(false);

  const fetchJobs = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const res = await fetch("/api/jobs/search");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to load jobs");
      setJobs(data.jobs ?? []);
      setMessage(data.message ?? "");
      setLastFetched(new Date());
    } catch (e: any) { setError(e.message); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    fetch("/api/user/job-preferences").then(r => r.json()).then(setPrefs).catch(() => {});
    fetch("/api/jobs/applications").then(r => r.json()).then((apps: Application[]) => {
      const map: Record<string, Application> = {};
      for (const a of apps) map[a.jobId] = a;
      setApplications(map);
    }).catch(() => {});
    fetchJobs();
  }, [fetchJobs]);

  // Load profile once (for side panel)
  useEffect(() => {
    setProfileLoading(true);
    fetch("/api/profile").then(r => r.json()).then(data => {
      setProfile(data);
    }).catch(() => {}).finally(() => setProfileLoading(false));
  }, []);

  async function trackJob(job: Job) {
    const res = await fetch("/api/jobs/applications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jobId: job.id, jobTitle: job.title, company: job.company,
        location: job.location, salary: job.salary, jobUrl: job.url, description: job.description,
      }),
    });
    const app = await res.json();
    setApplications(prev => ({ ...prev, [job.id]: app }));
    return app;
  }

  async function updateStatus(job: Job, status: Application["status"]) {
    let app = applications[job.id];
    if (!app) app = await trackJob(job);
    const res = await fetch(`/api/jobs/applications/${app._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const updated = await res.json();
    setApplications(prev => ({ ...prev, [job.id]: updated }));
  }

  async function saveNotes(job: Job) {
    let app = applications[job.id];
    if (!app) app = await trackJob(job);
    setSavingNotes(true);
    await fetch(`/api/jobs/applications/${app._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notes }),
    });
    setApplications(prev => ({ ...prev, [job.id]: { ...app!, notes } }));
    setSavingNotes(false);
  }

  function openPanel(job: Job) {
    setSelected(job);
    setNotes(applications[job.id]?.notes ?? "");
  }

  const hasPrefs = prefs && (prefs.companies?.length || prefs.roles?.length);
  const currentApp = selected ? applications[selected.id] : null;
  const currentStatus = (currentApp?.status ?? "saved") as Application["status"];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar authenticated />

      <div className="flex-1 flex overflow-hidden">
        {/* ── Main list ── */}
        <div className={`flex-1 overflow-y-auto transition-all ${selected ? "lg:mr-[420px]" : ""}`}>
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">

            {/* Header */}
            <div className="flex items-start justify-between mb-6">
              <div>
                <h1 className="text-2xl font-bold text-slate-900">Job Recommendations</h1>
                <p className="text-slate-500 text-sm mt-1">
                  {hasPrefs
                    ? `Matching: ${[...(prefs.companies ?? []), ...(prefs.roles ?? [])].slice(0, 4).join(", ")}`
                    : "Set preferences to see personalised jobs"}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {lastFetched && (
                  <span className="text-xs text-slate-400 hidden sm:block">
                    {lastFetched.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
                  </span>
                )}
                <button onClick={fetchJobs} disabled={loading}
                  className="flex items-center gap-1.5 text-xs font-medium px-3 py-2 border border-slate-200 rounded-lg bg-white hover:bg-slate-50 disabled:opacity-50">
                  <RefreshCw size={12} className={loading ? "animate-spin" : ""} /> Refresh
                </button>
                <Link href="/settings#job-prefs"
                  className="flex items-center gap-1.5 text-xs font-medium px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                  <Settings2 size={12} /> Preferences
                </Link>
              </div>
            </div>

            {error && <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-600 mb-4">{error}</div>}
            {message && !error && <div className="bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 text-sm text-blue-700 mb-4">{message}</div>}

            {!hasPrefs && !loading && (
              <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
                <Briefcase size={32} className="text-slate-300 mx-auto mb-3" />
                <h2 className="font-semibold text-slate-700 mb-2">No preferences set yet</h2>
                <p className="text-sm text-slate-500 mb-5 max-w-sm mx-auto">
                  Tell us which companies and roles interest you.
                </p>
                <Link href="/settings#job-prefs"
                  className="inline-flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-blue-700">
                  <Settings2 size={14} /> Set Preferences
                </Link>
              </div>
            )}

            {loading && (
              <div className="flex items-center justify-center py-20">
                <Loader2 size={24} className="animate-spin text-blue-500" />
              </div>
            )}

            {!loading && jobs.length > 0 && (
              <div className="grid sm:grid-cols-2 gap-4">
                {jobs.map((job) => {
                  const app = applications[job.id];
                  const status = (app?.status ?? null) as Application["status"] | null;
                  const isSelected = selected?.id === job.id;
                  return (
                    <div key={job.id}
                      onClick={() => openPanel(job)}
                      className={`bg-white border rounded-xl p-4 cursor-pointer hover:shadow-md transition-all relative ${
                        isSelected ? "border-blue-500 ring-2 ring-blue-100" :
                        job.matchedCompany ? "border-blue-200" : "border-slate-200"
                      }`}
                    >
                      {/* Status badge */}
                      {status && (
                        <span className={`absolute top-3 right-3 flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full ${STATUS_CONFIG[status].color}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${STATUS_CONFIG[status].dot}`} />
                          {STATUS_CONFIG[status].label}
                        </span>
                      )}
                      {!status && job.matchedCompany && (
                        <span className="absolute top-3 right-3 flex items-center gap-1 text-[10px] font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
                          <Star size={9} /> Match
                        </span>
                      )}

                      <h3 className="font-semibold text-slate-900 text-sm pr-16 leading-snug mb-1">{job.title}</h3>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 mb-2">
                        <span className="flex items-center gap-1"><Building2 size={11} />{job.company}</span>
                        <span className="flex items-center gap-1"><MapPin size={11} />{job.location}</span>
                      </div>
                      {job.salary && (
                        <span className="inline-block text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md mb-2">
                          {job.salary}
                        </span>
                      )}
                      <p className="text-xs text-slate-500 leading-relaxed line-clamp-2 mb-3">{job.description}…</p>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-slate-400">
                          {new Date(job.postedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                        </span>
                        <span className="flex items-center gap-1 text-xs text-blue-600 font-medium">
                          View details <ChevronRight size={12} />
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {!loading && !error && jobs.length === 0 && hasPrefs && (
              <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
                <p className="text-slate-500 text-sm">No jobs found. Try adding more companies or roles in Preferences.</p>
              </div>
            )}
          </div>
        </div>

        {/* ── Side Panel ── */}
        {selected && (
          <div className="fixed right-0 top-0 h-full w-full max-w-[420px] bg-white border-l border-slate-200 shadow-2xl z-40 flex flex-col overflow-hidden">
            {/* Panel header */}
            <div className="px-5 py-4 border-b border-slate-100 flex items-start justify-between shrink-0">
              <div className="flex-1 pr-4">
                <h2 className="font-bold text-slate-900 text-sm leading-snug">{selected.title}</h2>
                <p className="text-xs text-slate-500 mt-0.5">{selected.company} · {selected.location}</p>
              </div>
              <button onClick={() => setSelected(null)} className="text-slate-400 hover:text-slate-600 p-1">
                <X size={16} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto">
              {/* Action bar */}
              <div className="px-5 py-4 border-b border-slate-100 space-y-3">
                <a href={selected.url} target="_blank" rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 w-full bg-blue-600 text-white text-sm font-semibold py-2.5 rounded-xl hover:bg-blue-700 transition-colors">
                  <ExternalLink size={14} /> Open Job Page
                </a>

                {/* Status selector */}
                <div>
                  <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-2">Application Status</p>
                  <div className="grid grid-cols-5 gap-1">
                    {(Object.keys(STATUS_CONFIG) as Application["status"][]).map((s) => (
                      <button key={s} onClick={() => updateStatus(selected, s)}
                        className={`text-[10px] font-semibold py-1.5 px-1 rounded-lg border transition-all text-center leading-tight ${
                          currentStatus === s
                            ? `${STATUS_CONFIG[s].color} border-current`
                            : "bg-slate-50 text-slate-400 border-slate-100 hover:bg-slate-100"
                        }`}>
                        {STATUS_CONFIG[s].label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Track / bookmark */}
                {!currentApp ? (
                  <button onClick={() => trackJob(selected)}
                    className="flex items-center justify-center gap-2 w-full border border-slate-200 text-slate-600 text-xs font-medium py-2 rounded-xl hover:bg-slate-50">
                    <BookmarkPlus size={13} /> Save to tracker
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5 text-xs text-emerald-600">
                    <Bookmark size={12} className="fill-emerald-500 text-emerald-500" />
                    Tracked since {new Date(currentApp.appliedAt ?? "").toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                  </div>
                )}
              </div>

              {/* Profile quick-fill card */}
              <div className="px-5 py-4 border-b border-slate-100">
                <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-3">Your Apply-Ready Info</p>
                {profileLoading ? (
                  <div className="flex items-center gap-2 text-xs text-slate-400"><Loader2 size={12} className="animate-spin" /> Loading profile…</div>
                ) : profile ? (
                  <div className="space-y-2">
                    {/* Name */}
                    <div className="flex items-center justify-between bg-slate-50 rounded-lg px-3 py-2">
                      <div>
                        <p className="text-[10px] text-slate-400">Full Name</p>
                        <p className="text-xs font-semibold text-slate-800">{profile.name}</p>
                      </div>
                      <CopyButton text={profile.name} label="Copy" />
                    </div>
                    {/* Email */}
                    {profile.email && (
                      <div className="flex items-center justify-between bg-slate-50 rounded-lg px-3 py-2">
                        <div className="flex items-center gap-2">
                          <Mail size={11} className="text-slate-400" />
                          <p className="text-xs text-slate-700">{profile.email}</p>
                        </div>
                        <CopyButton text={profile.email} label="Copy" />
                      </div>
                    )}
                    {/* Phone */}
                    {profile.phone && (
                      <div className="flex items-center justify-between bg-slate-50 rounded-lg px-3 py-2">
                        <div className="flex items-center gap-2">
                          <Phone size={11} className="text-slate-400" />
                          <p className="text-xs text-slate-700">{profile.phone}</p>
                        </div>
                        <CopyButton text={profile.phone} label="Copy" />
                      </div>
                    )}
                    {/* LinkedIn */}
                    {profile.linkedinUrl && (
                      <div className="flex items-center justify-between bg-slate-50 rounded-lg px-3 py-2">
                        <div className="flex items-center gap-2">
                          <Globe size={11} className="text-slate-400" />
                          <p className="text-xs text-slate-700 truncate max-w-[180px]">{profile.linkedinUrl}</p>
                        </div>
                        <CopyButton text={profile.linkedinUrl} label="Copy" />
                      </div>
                    )}
                    {/* GitHub */}
                    {profile.githubUrl && (
                      <div className="flex items-center justify-between bg-slate-50 rounded-lg px-3 py-2">
                        <div className="flex items-center gap-2">
                          <Globe size={11} className="text-slate-400" />
                          <p className="text-xs text-slate-700 truncate max-w-[180px]">{profile.githubUrl}</p>
                        </div>
                        <CopyButton text={profile.githubUrl} label="Copy" />
                      </div>
                    )}
                    {/* Skills */}
                    {profile.skills?.length > 0 && (
                      <div className="bg-slate-50 rounded-lg px-3 py-2">
                        <div className="flex items-center justify-between mb-1.5">
                          <p className="text-[10px] text-slate-400">Skills</p>
                          <CopyButton text={profile.skills.join(", ")} label="Copy all" />
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {profile.skills.slice(0, 12).map(s => (
                            <span key={s} className="text-[10px] px-1.5 py-0.5 bg-blue-50 text-blue-700 rounded">{s}</span>
                          ))}
                          {profile.skills.length > 12 && <span className="text-[10px] text-slate-400">+{profile.skills.length - 12} more</span>}
                        </div>
                      </div>
                    )}
                    {/* Summary */}
                    {profile.summary && (
                      <div className="bg-slate-50 rounded-lg px-3 py-2">
                        <div className="flex items-center justify-between mb-1.5">
                          <p className="text-[10px] text-slate-400">Summary / Cover</p>
                          <CopyButton text={profile.summary} label="Copy" />
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">{profile.summary}</p>
                      </div>
                    )}
                    {/* Latest experience bullets */}
                    {profile.experiences?.[0] && (
                      <div className="bg-slate-50 rounded-lg px-3 py-2">
                        <div className="flex items-center justify-between mb-1.5">
                          <p className="text-[10px] text-slate-400">
                            Latest role — {profile.experiences[0].jobTitle} @ {profile.experiences[0].companyName}
                          </p>
                          <CopyButton
                            text={profile.experiences[0].responsibilities.join("\n")}
                            label="Copy"
                          />
                        </div>
                        <ul className="space-y-0.5">
                          {profile.experiences[0].responsibilities.slice(0, 3).map((r, i) => (
                            <li key={i} className="text-[11px] text-slate-600 flex gap-1.5">
                              <span className="text-blue-400 shrink-0">•</span>{r}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <Link href="/tailor"
                      className="flex items-center justify-center gap-2 w-full border border-blue-200 text-blue-700 text-xs font-semibold py-2 rounded-xl hover:bg-blue-50 mt-1">
                      ✨ Tailor resume for this job
                    </Link>
                  </div>
                ) : (
                  <div className="text-center py-4">
                    <p className="text-xs text-slate-500 mb-3">Complete your profile to see quick-fill info here.</p>
                    <Link href="/profile" className="text-xs font-semibold text-blue-600 underline">Complete Profile →</Link>
                  </div>
                )}
              </div>

              {/* Notes */}
              <div className="px-5 py-4">
                <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-2">Notes</p>
                <textarea
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  rows={3}
                  placeholder="Interview date, contact name, referral info…"
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-blue-300 focus:ring-1 focus:ring-blue-100 resize-none"
                />
                <button onClick={() => saveNotes(selected)} disabled={savingNotes}
                  className="mt-2 flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 bg-slate-800 text-white rounded-lg hover:bg-slate-700 disabled:opacity-50">
                  {savingNotes ? <><Loader2 size={10} className="animate-spin" /> Saving…</> : <>Save notes</>}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
