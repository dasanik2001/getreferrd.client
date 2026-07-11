"use client";

import { useState } from "react";
import Link from "next/link";
import { Download, ExternalLink, Calendar, Trash2, X } from "lucide-react";
import { formatDate, getScoreColor } from "@/lib/utils";

interface ResumeCardProps {
  id: string;
  jdExtracted?: { job_title?: string; company?: string; location?: string } | null;
  matchScore?: number | null;
  keywordsMatched?: string[];
  keywordsMissing?: string[];
  status: string;
  createdAt: string;
  compact?: boolean;
  onDelete?: (id: string) => void;
}

const statusStyles: Record<string, string> = {
  draft: "bg-slate-100 text-slate-600",
  applied: "bg-blue-50 text-blue-700",
  interview: "bg-emerald-50 text-emerald-700",
  rejected: "bg-red-50 text-red-600",
  offer: "bg-purple-50 text-purple-700",
};

export function ResumeCard({ id, jdExtracted, matchScore, keywordsMatched, keywordsMissing, status, createdAt, compact, onDelete }: ResumeCardProps) {
  const title = jdExtracted?.job_title || "Untitled Resume";
  const company = jdExtracted?.company;
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    setDeleting(true);
    try {
      const res = await fetch(`/api/resumes/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      onDelete?.(id);
    } catch {
      setConfirming(false);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 hover:border-blue-200 hover:shadow-sm transition-all">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-semibold text-slate-900 text-sm truncate">{title}</h3>
            {company && <span className="text-xs text-slate-500">@ {company}</span>}
          </div>
          <div className="flex items-center gap-3 mt-1.5">
            <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${statusStyles[status] || statusStyles.draft}`}>
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </span>
            <span className="flex items-center gap-1 text-xs text-slate-400">
              <Calendar size={11} />
              {formatDate(createdAt)}
            </span>
          </div>
        </div>
        {matchScore != null && (
          <div className="flex flex-col items-center shrink-0">
            <span className={`text-lg font-bold ${getScoreColor(matchScore)}`}>{matchScore}</span>
            <span className="text-[10px] text-slate-400">ATS match</span>
          </div>
        )}
      </div>

      {!compact && (
        <>
          {(keywordsMatched?.length || keywordsMissing?.length) ? (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {keywordsMatched?.slice(0, 3).map((kw) => (
                <span key={kw} className="text-[11px] px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                  ✓ {kw}
                </span>
              ))}
              {keywordsMissing?.slice(0, 2).map((kw) => (
                <span key={kw} className="text-[11px] px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200">
                  ✗ {kw}
                </span>
              ))}
            </div>
          ) : null}

          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center gap-2">
            <Link
              href={`/resumes/${id}`}
              className="flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:text-blue-700"
            >
              <ExternalLink size={12} />
              View
            </Link>
            <a
              href={`/api/resume/${id}/download`}
              className="flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-800 ml-2"
            >
              <Download size={12} />
              Download PDF
            </a>
            <div className="ml-auto flex items-center gap-1.5">
              {confirming ? (
                <>
                  <button
                    onClick={handleDelete}
                    disabled={deleting}
                    className="text-xs font-semibold text-white bg-red-500 hover:bg-red-600 px-2.5 py-1 rounded-lg transition-colors disabled:opacity-50"
                  >
                    {deleting ? "Deleting…" : "Confirm delete"}
                  </button>
                  <button
                    onClick={() => setConfirming(false)}
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                  >
                    <X size={13} />
                  </button>
                </>
              ) : (
                <button
                  onClick={() => setConfirming(true)}
                  className="p-1 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                  title="Delete resume"
                >
                  <Trash2 size={13} />
                </button>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
