"use client";

import { useState, useEffect } from "react";
import { Navbar } from "@/components/Navbar";
import { TokenBar } from "@/components/TokenBar";
import { ResumeChatBuilder } from "@/components/ResumeChatBuilder";
import type { ResumeData } from "@/components/ResumeEditor";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { toast } from "sonner";
import { Link2, Loader2, ChevronRight, Zap, RefreshCw, CheckCircle } from "lucide-react";

type Step = "input" | "preview" | "generating" | "result";

const STEPPER = ["Paste JD", "Preview JD", "Generate", "Edit & Download"];
const STEP_IDX: Record<Step, number> = { input: 0, preview: 1, generating: 2, result: 3 };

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

  const canPreview = url.trim() !== "" && manualJd.trim() !== "";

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

  async function handleAnalyze() {
    if (!jdData) return;
    setStep("generating");
    setLoadingMsg("Reading your profile...");
    try {
      setLoadingMsg("Matching your profile to JD keywords...");
      const res = await fetch("/api/resume/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jd_data: jdData, jd_url: url }),
      });
      const data = await res.json();
      if (res.status === 402 && data.upgrade) { setBudgetExhausted(true); setStep("input"); return; }
      if (!res.ok) throw new Error(data.error ?? "Analysis failed");
      setResult({
        matchScore: data.match_score,
        keywordsMatched: data.keywords_matched,
        keywordsMissing: data.keywords_missing,
        suggestions: data.suggestions,
        resumeId: data.resume_id,
      });
      setResumeData(data.resume_data);
      setStep("result");
    } catch (err: any) {
      toast.error(err.message ?? "Could not analyse resume. Please try again.");
      setStep("preview");
    }
  }

  function handleReset() {
    setUrl(""); setManualJd(""); setJdData(null); setResult(null);
    setResumeData(null); setBudgetExhausted(false); setStep("input");
  }

  const stepIdx = STEP_IDX[step];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar authenticated />
      <div className={`flex-1 w-full px-4 sm:px-6 py-8 ${step !== "result" ? "max-w-6xl mx-auto" : ""}`}>
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-900">Tailor Your Resume</h1>
          <p className="text-slate-500 mt-1">Paste a job description — AI analyses the JD and loads your resume. Ask the chat to apply any change.</p>
        </div>

        {/* Stepper */}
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

        {step === "result" && result && resumeData ? (
          <ResumeChatBuilder
            initialResumeData={resumeData}
            matchScore={result.matchScore}
            keywordsMatched={result.keywordsMatched}
            keywordsMissing={result.keywordsMissing}
            suggestions={result.suggestions}
            jdData={jdData}
            resumeId={result.resumeId}
            onReset={handleReset}
          />
        ) : (
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">

              {/* Input */}
              {step === "input" && (
                <div className="bg-white border border-slate-200 rounded-2xl p-6">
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
                        onChange={e => setUrl(e.target.value)}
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
                        onChange={e => setManualJd(e.target.value)}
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

              {/* Preview JD */}
              {step === "preview" && jdData && (
                <div className="bg-white border border-slate-200 rounded-2xl p-6">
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
                    <button onClick={handleAnalyze} className="flex-1 bg-blue-600 text-white py-3 rounded-xl font-semibold text-sm hover:bg-blue-700 transition-colors flex items-center justify-center gap-2">
                      <Zap size={15} /> Tailor My Resume
                    </button>
                    <button onClick={handleReset} className="px-4 py-3 rounded-xl text-sm font-medium text-slate-600 border border-slate-200 hover:bg-slate-50">Cancel</button>
                  </div>
                  <p className="text-xs text-slate-400 text-center mt-2">Loads your profile resume · AI suggests changes · you decide what to apply</p>
                </div>
              )}

              {/* Generating */}
              {step === "generating" && (
                <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
                  <div className="w-12 h-12 rounded-2xl bg-blue-50 flex items-center justify-center mx-auto mb-4">
                    <Loader2 size={24} className="text-blue-600 animate-spin" />
                  </div>
                  <h3 className="font-semibold text-slate-900 mb-1">Working on it</h3>
                  <p className="text-sm text-slate-400">{loadingMsg}</p>
                  <div className="mt-4 flex items-center justify-center gap-2">
                    {["Reading profile", "Matching keywords", "Generating suggestions"].map(s => (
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
                  <CheckCircle size={14} className="text-emerald-500" /> How it works
                </h3>
                <ul className="space-y-2.5">
                  {[
                    "JD keywords extracted and prioritised",
                    "Your current resume loaded from profile",
                    "AI shows what to improve — you decide what to apply",
                    "Click any suggestion or ask the chat directly",
                    "Download as a clean, ATS-safe PDF",
                  ].map(t => (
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
