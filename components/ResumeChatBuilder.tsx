"use client";

import { useState, useRef, useEffect } from "react";
import { ResumeEditor } from "./ResumeEditor";
import type { ResumeData } from "./ResumeEditor";
import { Send, Loader2, Bot, User, Sparkles, RefreshCw } from "lucide-react";

interface Message {
  role: "assistant" | "user";
  content: string;
}

interface Props {
  initialResumeData: ResumeData;
  matchScore: number;
  keywordsMatched: string[];
  keywordsMissing: string[];
  suggestions: string[];
  jdData?: any;
  onReset: () => void;
}

export function ResumeChatBuilder({
  initialResumeData,
  matchScore,
  keywordsMatched,
  keywordsMissing,
  suggestions,
  jdData,
  onReset,
}: Props) {
  const [resumeData, setResumeData] = useState<ResumeData>(initialResumeData);
  const [messages, setMessages] = useState<Message[]>(() => [
    {
      role: "assistant",
      content: `Your resume is ready! Match score: **${matchScore}%**\n\nHere's what I suggest to push it higher:\n${suggestions.map((s, i) => `${i + 1}. ${s}`).join("\n")}\n\nType any change you'd like — or ask me to apply one of the suggestions above.`,
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function sendMessage(text?: string) {
    const msg = (text ?? input).trim();
    if (!msg || loading) return;
    setInput("");
    setError("");

    const userMsg: Message = { role: "user", content: msg };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setLoading(true);

    // Only send the last 10 messages as history to keep token usage reasonable
    const history = nextMessages.slice(-10).slice(0, -1).map(m => ({
      role: m.role,
      content: m.content,
    }));

    try {
      const res = await fetch("/api/resume/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: msg, resumeData, jdData, history }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Chat failed");

      setResumeData(data.resumeData);
      setMessages(prev => [...prev, { role: "assistant", content: data.reply }]);
    } catch (err: any) {
      setError(err.message ?? "Something went wrong. Please try again.");
      setMessages(prev => prev.slice(0, -1)); // remove optimistic user msg
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  function autoResize() {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = Math.min(ta.scrollHeight, 120) + "px";
  }

  return (
    <div className="flex gap-4 h-[calc(100vh-220px)] min-h-[600px]">
      {/* ── LEFT: Chat panel ── */}
      <div className="w-[400px] shrink-0 flex flex-col bg-slate-50 border border-slate-200 rounded-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 bg-white">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-blue-100 flex items-center justify-center">
              <Sparkles size={14} className="text-blue-600" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-800">AI Resume Editor</p>
              <p className="text-[11px] text-slate-400">Ask to refine any part</p>
            </div>
          </div>
          <button onClick={onReset} className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-600 px-2 py-1 rounded-lg hover:bg-slate-100 transition-colors">
            <RefreshCw size={11} /> New
          </button>
        </div>

        {/* Score chips */}
        <div className="px-4 py-2.5 border-b border-slate-100 bg-white flex items-center gap-2 flex-wrap">
          <span className={`text-xs font-bold px-2.5 py-1 rounded-lg ${matchScore >= 80 ? "bg-emerald-100 text-emerald-700" : matchScore >= 60 ? "bg-amber-100 text-amber-700" : "bg-red-100 text-red-700"}`}>
            {matchScore}% match
          </span>
          <div className="flex flex-wrap gap-1">
            {keywordsMissing.slice(0, 4).map(k => (
              <span key={k} className="text-[10px] px-2 py-0.5 rounded-md bg-red-50 text-red-600 border border-red-100">missing: {k}</span>
            ))}
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
          {messages.map((m, i) => (
            <div key={i} className={`flex gap-2.5 ${m.role === "user" ? "flex-row-reverse" : ""}`}>
              <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${m.role === "assistant" ? "bg-blue-100" : "bg-slate-200"}`}>
                {m.role === "assistant" ? <Bot size={14} className="text-blue-600" /> : <User size={14} className="text-slate-500" />}
              </div>
              <div className={`max-w-[calc(100%-40px)] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${m.role === "assistant" ? "bg-white border border-slate-200 text-slate-700" : "bg-blue-600 text-white"}`}>
                {m.content}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex gap-2.5">
              <div className="w-7 h-7 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                <Bot size={14} className="text-blue-600" />
              </div>
              <div className="bg-white border border-slate-200 rounded-2xl px-3.5 py-2.5">
                <Loader2 size={14} className="animate-spin text-blue-500" />
              </div>
            </div>
          )}
          {error && (
            <div className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">{error}</div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Quick suggestions */}
        {suggestions.length > 0 && (
          <div className="px-4 py-2 border-t border-slate-100 bg-white">
            <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-1.5">Quick edits</p>
            <div className="flex flex-col gap-1">
              {suggestions.slice(0, 3).map((s, i) => (
                <button
                  key={i}
                  onClick={() => sendMessage(s)}
                  disabled={loading}
                  className="text-left text-xs text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-100 rounded-lg px-2.5 py-1.5 transition-colors disabled:opacity-50 line-clamp-2"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Input */}
        <div className="px-4 py-3 border-t border-slate-200 bg-white">
          <div className="flex gap-2 items-end">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={e => { setInput(e.target.value); autoResize(); }}
              onKeyDown={handleKeyDown}
              placeholder="e.g. Make the first bullet more impactful…"
              rows={1}
              className="flex-1 resize-none px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all"
              style={{ maxHeight: 120 }}
            />
            <button
              onClick={() => sendMessage()}
              disabled={!input.trim() || loading}
              className="w-9 h-9 flex items-center justify-center bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors disabled:opacity-40 shrink-0"
            >
              <Send size={15} />
            </button>
          </div>
          <p className="text-[10px] text-slate-400 mt-1.5">Enter to send · Shift+Enter for new line</p>
        </div>
      </div>

      {/* ── RIGHT: Live resume preview ── */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden bg-white border border-slate-200 rounded-2xl p-4">
        <ResumeEditor
          data={resumeData}
          matchScore={matchScore}
          keywordsMatched={keywordsMatched}
          keywordsMissing={keywordsMissing}
          suggestions={[]}
          jdKeywords={jdData?.keywords}
          hideSuggestionsPanel
        />
      </div>
    </div>
  );
}
