"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { ResumeEditor } from "@/components/ResumeEditor";
import { formatDate } from "@/lib/utils";
import { ArrowLeft, Loader2 } from "lucide-react";
import type { ResumeData } from "@/components/ResumeEditor";

const statusStyles: Record<string, string> = {
  draft: "bg-slate-100 text-slate-600",
  applied: "bg-blue-50 text-blue-700",
  interview: "bg-emerald-50 text-emerald-700",
  rejected: "bg-red-50 text-red-600",
  offer: "bg-purple-50 text-purple-700",
};

function buildResumeData(resume: any, userName: string, userEmail: string): ResumeData {
  const rd = resume.resumeData ?? {};
  return {
    name: rd.name || userName || "Your Name",
    contact: {
      phone: rd.contact?.phone || "",
      email: rd.contact?.email || userEmail || "",
      linkedin: rd.contact?.linkedin || "",
      github: rd.contact?.github || "",
      leetcode: rd.contact?.leetcode || "",
    },
    experience: rd.experience ?? [],
    education: rd.education ?? [],
    projects: rd.projects ?? [],
    skills: rd.skills ?? {},
    achievements: rd.achievements ?? [],
  };
}

export default function ResumeDetailPage() {
  const params = useParams();
  const id = params.id as string;

  const [resume, setResume] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [status, setStatus] = useState("draft");
  const [savingStatus, setSavingStatus] = useState(false);
  const [statusSaved, setStatusSaved] = useState(false);

  useEffect(() => {
    fetch(`/api/resumes/${id}`)
      .then(r => { if (!r.ok) throw new Error("not found"); return r.json(); })
      .then(data => { setResume(data.resume); setStatus(data.resume.status); })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [id]);

  async function saveStatus() {
    setSavingStatus(true);
    await fetch(`/api/resumes/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    setSavingStatus(false);
    setStatusSaved(true);
    setTimeout(() => setStatusSaved(false), 2000);
  }

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50">
        <Navbar authenticated />
        <div className="flex-1 flex items-center justify-center">
          <Loader2 size={28} className="animate-spin text-slate-400" />
        </div>
      </div>
    );
  }

  if (notFound || !resume) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50">
        <Navbar authenticated />
        <div className="flex-1 flex flex-col items-center justify-center gap-3 text-slate-500">
          <p className="text-lg font-medium">Resume not found</p>
          <Link href="/resumes" className="text-sm text-blue-600 hover:underline">← Back to resumes</Link>
        </div>
      </div>
    );
  }

  const jd = resume.jdExtracted as any ?? {};
  const resumeData = buildResumeData(resume, "", "");

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar authenticated />
      <div className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 py-8">
        <Link href="/resumes" className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 mb-6">
          <ArrowLeft size={14} /> Back to resumes
        </Link>

        <div className="flex items-start justify-between gap-4 mb-6 flex-wrap">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-bold text-slate-900">{jd.job_title || "Resume"}</h1>
              {jd.company && <span className="text-slate-500 text-sm">@ {jd.company}</span>}
            </div>
            <div className="flex items-center gap-3 mt-2 flex-wrap">
              <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${statusStyles[resume.status] || statusStyles.draft}`}>
                {resume.status.charAt(0).toUpperCase() + resume.status.slice(1)}
              </span>
              <span className="text-xs text-slate-400">{formatDate(resume.createdAt)}</span>
              {jd.location && <span className="text-xs text-slate-400">{jd.location}</span>}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <select value={status} onChange={e => setStatus(e.target.value)}
              className="text-sm border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-400 text-slate-700 bg-white">
              {["draft", "applied", "interview", "rejected", "offer"].map((s) => (
                <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
              ))}
            </select>
            <button onClick={saveStatus} disabled={savingStatus}
              className={`text-xs font-medium border rounded-lg px-3 py-2 transition-colors whitespace-nowrap disabled:opacity-60 ${statusSaved ? "border-emerald-300 text-emerald-700 bg-emerald-50" : "border-blue-200 text-blue-600 hover:bg-blue-50"}`}>
              {savingStatus ? "Saving…" : statusSaved ? "Saved!" : "Save status"}
            </button>
          </div>
        </div>

        <ResumeEditor
          data={resumeData}
          matchScore={resume.matchScore}
          keywordsMatched={resume.keywordsMatched}
          keywordsMissing={resume.keywordsMissing}
          suggestions={resume.suggestions}
        />
      </div>
    </div>
  );
}
