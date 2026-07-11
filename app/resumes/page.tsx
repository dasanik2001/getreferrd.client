"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { ResumeCard } from "@/components/ResumeCard";
import { Plus, FileText, Loader2 } from "lucide-react";

interface Resume { _id: string; jdExtracted?: any; matchScore?: number | null; keywordsMatched?: string[]; keywordsMissing?: string[]; status: string; createdAt: string; }

const STATUSES = ["all", "draft", "applied", "interview", "rejected", "offer"];

export default function ResumesPage() {
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    fetch("/api/resumes")
      .then(r => r.json())
      .then(data => setResumes(data.resumes ?? []))
      .finally(() => setLoading(false));
  }, []);

  const filtered = filter === "all" ? resumes : resumes.filter(r => r.status === filter);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar authenticated />
      <div className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">My Resumes</h1>
            <p className="text-slate-500 mt-1">{loading ? "Loading…" : `${resumes.length} tailored resume${resumes.length !== 1 ? "s" : ""}`}</p>
          </div>
          <Link href="/tailor" className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-blue-700 transition-colors">
            <Plus size={16} /> New Resume
          </Link>
        </div>

        <div className="flex gap-2 flex-wrap mb-6">
          {STATUSES.map((s) => (
            <button key={s} onClick={() => setFilter(s)}
              className={`text-xs font-medium px-3 py-1.5 rounded-lg capitalize transition-colors ${
                s === filter ? "bg-blue-600 text-white" : "bg-white border border-slate-200 text-slate-600 hover:border-blue-200 hover:text-blue-600"
              }`}>
              {s}
              {s === "all" && !loading && <span className="ml-1 opacity-70">({resumes.length})</span>}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-16 flex justify-center">
            <Loader2 size={28} className="animate-spin text-slate-400" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-16 text-center">
            <FileText size={40} className="text-slate-300 mx-auto mb-4" />
            <h3 className="font-semibold text-slate-700 mb-2">{filter === "all" ? "No resumes yet" : `No ${filter} resumes`}</h3>
            <p className="text-sm text-slate-500 mb-6">
              {filter === "all" ? "Tailor your first resume by pasting a job URL" : `You have no resumes with status "${filter}"`}
            </p>
            {filter === "all" && (
              <Link href="/tailor" className="inline-flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-blue-700 transition-colors">
                <Plus size={15} /> Tailor my first resume
              </Link>
            )}
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            {filtered.map((r) => (
              <ResumeCard key={r._id} id={r._id} jdExtracted={r.jdExtracted} matchScore={r.matchScore} keywordsMatched={r.keywordsMatched} keywordsMissing={r.keywordsMissing} status={r.status} createdAt={r.createdAt}
                onDelete={(id) => setResumes(prev => prev.filter(x => x._id !== id))}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
