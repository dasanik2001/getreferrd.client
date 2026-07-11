"use client";

import { useState, useEffect } from "react";
import { Navbar } from "@/components/Navbar";
import { TokenBar } from "@/components/TokenBar";
import { ResumeChatBuilder } from "@/components/ResumeChatBuilder";
import { ResumeEditor } from "@/components/ResumeEditor";
import type { ResumeData } from "@/components/ResumeEditor";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { toast } from "sonner";
import {
  Link2, Loader2, ChevronRight, Zap, RefreshCw, CheckCircle,
  PenLine, Sparkles, Square, CheckSquare, UserCircle, ArrowLeft,
} from "lucide-react";

type Step = "input" | "preview" | "generating" | "mode" | "manual" | "result";

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

function profileToResumeData(profile: any, userEmail?: string | null): ResumeData {
  function period(sy?: number, sm?: number, ey?: number, em?: number, cur?: boolean) {
    const s = sy ? `${sm ? MONTHS[sm - 1] + " " : ""}${sy}` : "";
    const e = cur ? "Present" : ey ? `${em ? MONTHS[em - 1] + " " : ""}${ey}` : "";
    return [s, e].filter(Boolean).join(" – ");
  }
  return {
    name: profile.name || "",
    contact: {
      phone: profile.phone || "",
      email: userEmail || "",
      linkedin: profile.linkedinUrl || "",
      github: profile.githubUrl || "",
    },
    experience: (profile.experiences || []).map((ex: any) => ({
      company: ex.companyName || "",
      role: ex.jobTitle || "",
      location: ex.location || "",
      period: period(ex.startYear, ex.startMonth, ex.endYear, ex.endMonth, ex.isCurrent),
      bullets: [...(ex.responsibilities || []), ...(ex.achievements || [])],
    })),
    education: (profile.education || []).map((ed: any) => ({
      institution: ed.institution || "",
      degree: [ed.degree, ed.fieldOfStudy].filter(Boolean).join(", "),
      period: [ed.startYear, ed.endYear].filter(Boolean).join(" – "),
      grade: ed.grade || (ed.percentage ? `${ed.percentage}%` : ""),
    })),
    projects: (profile.projects || []).map((p: any) => ({
      title: p.title || "",
      githubUrl: p.githubUrl || "",
      liveUrl: p.projectUrl || "",
      bullets: p.description ? p.description.split("\n").filter((l: string) => l.trim()) : [],
    })),
    skills: profile.skills?.length ? { "Technical Skills": profile.skills.join(", ") } : {},
    achievements: [],
  };
}

const STEPPER = ["Paste JD", "Preview JD", "Choose Mode", "Edit & Download"];
const STEP_IDX: Record<Step, number> = {
  input: 0, preview: 1, generating: 2, mode: 2, manual: 3, result: 3,
};

export default function TailorPage() {
  const { data: session } = useSession();
  const tier = (session?.user as any)?.tier ?? "free";
  const [tokenData, setTokenData] = useState<any>(null);
  useEffect(() => {
    fetch("/api/tokens").then(r => r.json()).then(setTokenData).catch(() => {});
  }, []);

  const [url, setUrl] = useState("");
  const [manualJd, setManualJd] = useState("");
  const [step, setStep] = useState<Step>("input");
  const [jdData, setJdData] = useState<any>(null);
  const [result, setResult] = useState<any>(null);
  const [resumeData, setResumeData] = useState<ResumeData | null>(null);
  const [loadingMsg, setLoadingMsg] = useState("");
  const [budgetExhausted, setBudgetExhausted] = useState(false);

  // Manual mode state
  const [checkedKeywords, setCheckedKeywords] = useState<Record<string, boolean>>({});

  const canPreview = url.trim() !== "" && manualJd.trim() !== "";

  function cleanUrl(raw: string): string {
    try {
      const u = new URL(raw.trim());
      u.search = "";
      u.hash = "";
      return u.toString();
    } catch {
      return raw.trim();
    }
  }

  async function handleScrape() {
    if (!canPreview) return;
    const jobUrl = cleanUrl(url);
    setUrl(jobUrl);
    setStep("generating");
    setLoadingMsg("Analysing job description...");
    try {
      const res = await fetch("/api/jd/scrape", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: jobUrl, text: manualJd }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to parse job description");
      setJdData(data);
      setStep("preview");
    } catch (err: any) {
      toast.error(err.message || "Failed to parse job description. Please try again.");
      setStep("input");
    }
  }

  async function handleEnterMode() {
    setStep("mode");
  }

  async function handleManualMode() {
    setStep("generating");
    setLoadingMsg("Loading your profile...");
    try {
      const res = await fetch("/api/profile");
      const data = await res.json();
      if (!res.ok || !data.profile) {
        toast.error("Profile not found. Please complete your profile first.", {
          action: { label: "Go to Profile", onClick: () => window.location.href = "/profile" },
        });
        setStep("mode");
        return;
      }
      const rd = profileToResumeData(data.profile, session?.user?.email);
      setResumeData(rd);
      // Initialise keyword checklist — unchecked
      const init: Record<string, boolean> = {};
      (jdData?.keywords ?? []).forEach((k: string) => { init[k] = false; });
      setCheckedKeywords(init);
      setStep("manual");
    } catch (err: any) {
      toast.error("Could not load profile. Please try again.");
      setStep("mode");
    }
  }

  async function handleGenerate() {
    if (!jdData) return;
    setStep("generating");
    setLoadingMsg("Reading your profile...");
    try {
      setLoadingMsg("Matching your profile to JD keywords...");
      const res = await fetch("/api/resume/tailor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jd_data: jdData, jd_url: url }),
      });
      const data = await res.json();
      if (res.status === 402 && data.upgrade) {
        setBudgetExhausted(true);
        setStep("input");
        return;
      }
      if (!res.ok) throw new Error(data.error ?? "Tailoring failed");
      setResult({
        matchScore: data.match_score,
        keywordsMatched: data.keywords_matched,
        keywordsMissing: data.keywords_missing,
        suggestions: data.suggestions,
      });
      setResumeData(data.resume_data);
      setStep("result");
    } catch (err: any) {
      toast.error(err.message ?? "Tailoring failed. Please try again.");
      setStep("mode");
    }
  }

  function handleReset() {
    setUrl(""); setManualJd(""); setJdData(null); setResult(null);
    setResumeData(null); setBudgetExhausted(false); setCheckedKeywords({});
    setStep("input");
  }

  const stepIdx = STEP_IDX[step];
  const isFullWidth = step === "result" || step === "manual";

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar authenticated />
      <div className={`flex-1 w-full px-4 sm:px-6 py-8 ${!isFullWidth ? "max-w-6xl mx-auto" : ""}`}>
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-900">Tailor Your Resume</h1>
          <p className="text-slate-500 mt-1">Paste a job description — get AI insights or a full rewrite. Then edit and download.</p>
        </div>

        {/* Progress stepper */}
        <div className="flex items-center gap-1.5 mb-8 flex-wrap">
          {STEPPER.map((label, i) => {
            const done = i < stepIdx;
            const active = i === stepIdx;
            return (
              <div key={label} className="flex items-center gap-1.5">
                <div className={`flex items-center gap-1.5 text-xs font-medium ${active ? "text-blue-600" : done ? "text-emerald-600" : "text-slate-400"}`}>
                  <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${active ? "bg-blue-600 text-white" : done ? "bg-emerald-500 text-white" : "bg-slate-200 text-slate-500"}`}>
                    {done ? "✓" : i + 1}
                  </div>
                  <span className="hidden sm:block">{label}</span>
                </div>
                {i < 3 && <ChevronRight size={12} className="text-slate-300" />}
              </div>
            );
          })}
        </div>

        {/* Budget exhausted banner */}
        {budgetExhausted && (
          <div className="mb-6 bg-amber-50 border border-amber-200 rounded-2xl px-5 py-4">
            <p className="font-semibold text-amber-900 text-sm mb-1">Free resumes used up</p>
            <p className="text-xs text-amber-700 mb-3">You've used your free token budget. Choose how to continue — it only takes a minute.</p>
            <div className="flex flex-wrap gap-3">
              <Link href="/settings#api-key" className="flex items-center gap-2 bg-white border border-amber-300 text-amber-900 text-sm font-semibold px-4 py-2 rounded-xl hover:bg-amber-50 transition-colors">
                🔑 Anthropic key <span className="text-xs font-normal text-amber-600">(free, unlimited)</span>
              </Link>
              <Link href="/settings#openai-key" className="flex items-center gap-2 bg-white border border-amber-300 text-amber-900 text-sm font-semibold px-4 py-2 rounded-xl hover:bg-amber-50 transition-colors">
                🔑 OpenAI key <span className="text-xs font-normal text-amber-600">(free, unlimited)</span>
              </Link>
              <Link href="/settings#flexy" className="flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold px-4 py-2 rounded-xl transition-colors">
                ⚡ Flexy pay-per-use <span className="text-xs font-normal opacity-80">(~₹5/tailor)</span>
              </Link>
            </div>
          </div>
        )}

        {/* ── FULL-WIDTH: AI Rewrite result ── */}
        {step === "result" && result && resumeData ? (
          <ResumeChatBuilder
            initialResumeData={resumeData}
            matchScore={result.matchScore}
            keywordsMatched={result.keywordsMatched}
            keywordsMissing={result.keywordsMissing}
            suggestions={result.suggestions}
            jdData={jdData}
            onReset={handleReset}
          />
        ) : step === "manual" && resumeData ? (
          /* ── FULL-WIDTH: Manual mode — keyword panel + live editor ── */
          <div className="flex gap-4 h-[calc(100vh-220px)] min-h-[600px]">
            {/* LEFT: AI Insights panel */}
            <div className="w-[360px] shrink-0 flex flex-col bg-white border border-slate-200 rounded-2xl overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-violet-100 flex items-center justify-center">
                    <Sparkles size={14} className="text-violet-600" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-800">AI Insights</p>
                    <p className="text-[11px] text-slate-400">Use these to edit your resume</p>
                  </div>
                </div>
                <button onClick={() => setStep("mode")} className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-600 px-2 py-1 rounded-lg hover:bg-slate-100 transition-colors">
                  <ArrowLeft size={11} /> Back
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
                {/* Job context */}
                <div>
                  <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-1.5">Targeting</p>
                  <p className="text-sm font-semibold text-slate-800">{jdData?.job_title}</p>
                  <p className="text-xs text-slate-500">{[jdData?.company, jdData?.location].filter(Boolean).join(" · ")}</p>
                </div>

                {/* Keywords checklist */}
                <div>
                  <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-2">Keywords to add</p>
                  <p className="text-xs text-slate-400 mb-2.5">Tick off each keyword as you add it to your resume</p>
                  <div className="space-y-1.5">
                    {(jdData?.keywords ?? []).map((kw: string) => (
                      <button
                        key={kw}
                        onClick={() => setCheckedKeywords(prev => ({ ...prev, [kw]: !prev[kw] }))}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl border text-sm font-medium transition-colors text-left ${
                          checkedKeywords[kw]
                            ? "bg-emerald-50 border-emerald-200 text-emerald-700 line-through opacity-60"
                            : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-blue-50 hover:border-blue-200"
                        }`}
                      >
                        {checkedKeywords[kw]
                          ? <CheckSquare size={14} className="text-emerald-500 shrink-0" />
                          : <Square size={14} className="text-slate-400 shrink-0" />}
                        {kw}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Required skills */}
                {jdData?.required_skills?.length > 0 && (
                  <div>
                    <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-2">Required skills</p>
                    <div className="flex flex-wrap gap-1.5">
                      {jdData.required_skills.map((s: string) => (
                        <span key={s} className="text-xs px-2.5 py-1 rounded-lg bg-red-50 text-red-700 border border-red-100 font-medium">{s}</span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Preferred skills */}
                {jdData?.preferred_skills?.length > 0 && (
                  <div>
                    <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-2">Nice to have</p>
                    <div className="flex flex-wrap gap-1.5">
                      {jdData.preferred_skills.map((s: string) => (
                        <span key={s} className="text-xs px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 border border-amber-100 font-medium">{s}</span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Key responsibilities */}
                {jdData?.responsibilities?.length > 0 && (
                  <div>
                    <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-2">Key responsibilities</p>
                    <ul className="space-y-2">
                      {jdData.responsibilities.map((r: string) => (
                        <li key={r} className="text-xs text-slate-600 flex items-start gap-2">
                          <span className="text-blue-400 mt-0.5 shrink-0">→</span> {r}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Progress footer */}
              <div className="px-4 py-3 border-t border-slate-100 bg-slate-50">
                <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
                  <span>Keywords added</span>
                  <span className="font-semibold text-slate-700">
                    {Object.values(checkedKeywords).filter(Boolean).length} / {Object.keys(checkedKeywords).length}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 rounded-full transition-all"
                    style={{
                      width: Object.keys(checkedKeywords).length
                        ? `${(Object.values(checkedKeywords).filter(Boolean).length / Object.keys(checkedKeywords).length) * 100}%`
                        : "0%"
                    }}
                  />
                </div>
              </div>
            </div>

            {/* RIGHT: Editable resume */}
            <div className="flex-1 overflow-y-auto overflow-x-hidden bg-white border border-slate-200 rounded-2xl p-4">
              <ResumeEditor
                data={resumeData}
                jdKeywords={jdData?.keywords}
                hideSuggestionsPanel
              />
            </div>
          </div>
        ) : (
          /* ── 3-COLUMN GRID: Input / Preview / Mode / Generating ── */
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">

              {/* Step: Input */}
              {step === "input" && (
                <div className="bg-white border border-slate-200 rounded-2xl p-6 animate-in">
                  <h2 className="font-semibold text-slate-900 mb-1 flex items-center gap-2">
                    <Link2 size={16} className="text-blue-500" /> Add job details
                  </h2>
                  <p className="text-xs text-slate-400 mb-4">Both fields are required — URL helps cache the job so you won't be charged twice for the same listing</p>
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">
                        Job URL <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="url"
                        value={url}
                        onChange={(e) => setUrl(e.target.value)}
                        placeholder="https://jobs.google.com/... or any job listing URL"
                        className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">
                        Job Description <span className="text-red-500">*</span>
                      </label>
                      <textarea
                        value={manualJd}
                        onChange={(e) => setManualJd(e.target.value)}
                        rows={9}
                        placeholder="Paste the full job description here — role, responsibilities, requirements, skills..."
                        className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all resize-none"
                      />
                    </div>
                    <button
                      onClick={handleScrape}
                      disabled={!canPreview}
                      className="w-full bg-blue-600 text-white py-3 rounded-xl font-semibold text-sm hover:bg-blue-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                      <Zap size={15} /> Preview Job
                    </button>
                  </div>
                </div>
              )}

              {/* Step: Preview JD */}
              {step === "preview" && jdData && (
                <div className="bg-white border border-slate-200 rounded-2xl p-6 animate-in">
                  <div className="flex items-start justify-between mb-5">
                    <div>
                      <h2 className="font-bold text-slate-900 text-lg">{jdData.job_title}</h2>
                      <p className="text-slate-500 text-sm">{jdData.company} · {jdData.location} · {jdData.employment_type}</p>
                    </div>
                    <button onClick={handleReset} className="text-xs text-slate-400 hover:text-slate-600 flex items-center gap-1">
                      <RefreshCw size={12} /> New
                    </button>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Keywords detected</p>
                      <div className="flex flex-wrap gap-1.5">
                        {jdData.keywords.map((kw: string) => (
                          <span key={kw} className="text-xs px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 font-medium">{kw}</span>
                        ))}
                      </div>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Key responsibilities</p>
                      <ul className="space-y-1.5">
                        {jdData.responsibilities.map((r: string) => (
                          <li key={r} className="text-sm text-slate-600 flex items-start gap-2">
                            <span className="text-blue-400 mt-0.5">•</span> {r}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  <div className="mt-6 flex gap-3">
                    <button onClick={handleEnterMode} className="flex-1 bg-blue-600 text-white py-3 rounded-xl font-semibold text-sm hover:bg-blue-700 transition-colors flex items-center justify-center gap-2">
                      <Zap size={15} /> Choose Tailoring Mode
                    </button>
                    <button onClick={handleReset} className="px-4 py-3 rounded-xl text-sm font-medium text-slate-600 border border-slate-200 hover:bg-slate-50">Cancel</button>
                  </div>
                </div>
              )}

              {/* Step: Mode Selection */}
              {step === "mode" && jdData && (
                <div className="bg-white border border-slate-200 rounded-2xl p-6 animate-in">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <h2 className="font-bold text-slate-900 text-lg">How do you want to tailor?</h2>
                      <p className="text-sm text-slate-500 mt-0.5">Choose your approach — you're always in control.</p>
                    </div>
                    <button onClick={() => setStep("preview")} className="text-xs text-slate-400 hover:text-slate-600 flex items-center gap-1">
                      <ArrowLeft size={12} /> Back
                    </button>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4 mt-6">
                    {/* Manual card */}
                    <button
                      onClick={handleManualMode}
                      className="group text-left p-5 rounded-2xl border-2 border-slate-200 hover:border-violet-400 hover:bg-violet-50 transition-all"
                    >
                      <div className="w-10 h-10 rounded-xl bg-violet-100 group-hover:bg-violet-200 flex items-center justify-center mb-3 transition-colors">
                        <PenLine size={20} className="text-violet-600" />
                      </div>
                      <h3 className="font-semibold text-slate-800 text-base mb-1">Manual Tailoring</h3>
                      <p className="text-xs text-slate-500 leading-relaxed mb-3">
                        AI extracts keywords, skills & responsibilities from the JD. You decide what to add and edit your resume yourself.
                      </p>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] bg-emerald-100 text-emerald-700 font-semibold px-2 py-0.5 rounded-full">Free</span>
                        <span className="text-[11px] text-slate-400">· No tokens used</span>
                      </div>
                    </button>

                    {/* AI Rewrite card */}
                    <button
                      onClick={handleGenerate}
                      className="group text-left p-5 rounded-2xl border-2 border-slate-200 hover:border-blue-400 hover:bg-blue-50 transition-all"
                    >
                      <div className="w-10 h-10 rounded-xl bg-blue-100 group-hover:bg-blue-200 flex items-center justify-center mb-3 transition-colors">
                        <Sparkles size={20} className="text-blue-600" />
                      </div>
                      <h3 className="font-semibold text-slate-800 text-base mb-1">AI Rewrite</h3>
                      <p className="text-xs text-slate-500 leading-relaxed mb-3">
                        AI reads your profile, picks the most relevant experience, rewrites your bullets to match the JD — then you refine with chat.
                      </p>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] bg-blue-100 text-blue-700 font-semibold px-2 py-0.5 rounded-full">~6k tokens</span>
                        <span className="text-[11px] text-slate-400">· Uses your budget</span>
                      </div>
                    </button>
                  </div>

                  <p className="text-center text-xs text-slate-400 mt-5 flex items-center justify-center gap-1.5">
                    <UserCircle size={12} /> AI Rewrite reads your profile data to pick the most relevant experiences
                  </p>
                </div>
              )}

              {/* Step: Generating */}
              {step === "generating" && (
                <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center animate-in">
                  <div className="w-12 h-12 rounded-2xl bg-blue-50 flex items-center justify-center mx-auto mb-4">
                    <Loader2 size={24} className="text-blue-600 animate-spin" />
                  </div>
                  <h3 className="font-semibold text-slate-900 mb-1">Working on your resume</h3>
                  <p className="text-sm text-slate-400">{loadingMsg}</p>
                  <div className="mt-4 flex items-center justify-center gap-2">
                    {["Extracting keywords", "Rewriting bullets", "ATS scoring"].map((s) => (
                      <span key={s} className="text-xs px-2 py-1 rounded-md bg-slate-100 text-slate-500">{s}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Sidebar */}
            <div className="space-y-4">
              <TokenBar
                totalAllocated={tokenData?.total_allocated ?? (tier === "premium" ? Infinity : tier === "pro" ? 2_500_000 : 250_000)}
                totalUsed={tokenData?.total_used ?? 0}
                periodEnd={tokenData?.period_end ?? new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1).toISOString()}
                tier={tokenData?.tier ?? tier}
              />
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <h3 className="text-sm font-semibold text-slate-800 mb-3 flex items-center gap-1.5">
                  <CheckCircle size={14} className="text-emerald-500" /> Two ways to tailor
                </h3>
                <ul className="space-y-2.5">
                  {[
                    "Manual: AI extracts keywords, you edit",
                    "AI Rewrite: auto-tailored from your profile",
                    "Both modes produce an editable resume",
                    "Download as ATS-safe PDF when done",
                    "Switch modes anytime — start over in one click",
                  ].map((t) => (
                    <li key={t} className="text-xs text-slate-500 flex items-start gap-2">
                      <span className="text-blue-400 mt-0.5 shrink-0">→</span> {t}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
