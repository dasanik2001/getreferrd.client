"use client";

import { useState } from "react";
import { MessageSquare, X, Send } from "lucide-react";

type FeedbackType = "bug_report" | "feature_request" | "platform_experience" | null;

export function FeedbackWidget() {
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<FeedbackType>(null);
  const [text, setText] = useState("");
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit() {
    if (!text.trim()) return;
    setSubmitted(true);
    setTimeout(() => {
      setOpen(false);
      setSubmitted(false);
      setType(null);
      setText("");
    }, 2000);
  }

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {open && (
        <div className="mb-3 w-72 bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden animate-in">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-slate-50">
            <h3 className="text-sm font-semibold text-slate-800">Share feedback</h3>
            <button onClick={() => setOpen(false)} className="text-slate-400 hover:text-slate-600">
              <X size={16} />
            </button>
          </div>
          {submitted ? (
            <div className="p-6 text-center">
              <p className="text-2xl mb-2">🎉</p>
              <p className="text-sm font-medium text-slate-800">Thanks for the feedback!</p>
              <p className="text-xs text-slate-500 mt-1">We read every submission.</p>
            </div>
          ) : (
            <div className="p-4 space-y-3">
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: "bug_report" as const, label: "🐛 Bug" },
                  { id: "feature_request" as const, label: "💡 Feature" },
                  { id: "platform_experience" as const, label: "💬 Other" },
                ].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setType(t.id)}
                    className={`py-2 rounded-lg text-xs font-medium transition-all border ${
                      type === t.id
                        ? "bg-blue-50 border-blue-300 text-blue-700"
                        : "border-slate-200 text-slate-600 hover:border-blue-200"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Tell us what's on your mind..."
                rows={3}
                className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-500 resize-none"
              />
              <button
                onClick={handleSubmit}
                disabled={!text.trim()}
                className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white py-2.5 rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Send size={13} /> Send feedback
              </button>
            </div>
          )}
        </div>
      )}
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2.5 rounded-full shadow-lg hover:bg-blue-700 transition-all hover:-translate-y-0.5 text-sm font-semibold"
      >
        <MessageSquare size={15} />
        Feedback
      </button>
    </div>
  );
}
