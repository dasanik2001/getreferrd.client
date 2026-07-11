"use client";

import { useRef, useState, useCallback } from "react";
import { Download, Edit3, Sparkles, Copy, Check, Loader2 } from "lucide-react";

export interface ResumeData {
  name: string;
  contact: {
    phone?: string;
    email?: string;
    linkedin?: string;
    github?: string;
    leetcode?: string;
  };
  experience: Array<{
    company: string;
    role: string;
    location: string;
    period: string;
    bullets: string[];
    bulletAiModified?: boolean[];
  }>;
  education: Array<{
    institution: string;
    degree: string;
    period: string;
    grade: string;
  }>;
  projects: Array<{
    title: string;
    githubUrl?: string;
    liveUrl?: string;
    bullets: string[];
    bulletAiModified?: boolean[];
  }>;
  skills: Record<string, string>;
  achievements: string[];
}

interface Props {
  data: ResumeData;
  matchScore?: number;
  keywordsMatched?: string[];
  keywordsMissing?: string[];
  suggestions?: string[];
  jdKeywords?: string[];
  hideSuggestionsPanel?: boolean;
}

function Editable({
  value,
  tag: Tag = "span",
  className,
  style,
}: {
  value: string;
  tag?: keyof React.JSX.IntrinsicElements;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <Tag
      contentEditable
      suppressContentEditableWarning
      spellCheck={false}
      className={`outline-none focus:bg-blue-50 focus:rounded hover:bg-slate-50 transition-colors cursor-text ${className ?? ""}`}
      style={style}
    >
      {value}
    </Tag>
  );
}

export function ResumeEditor({ data, matchScore, keywordsMatched, keywordsMissing, suggestions, jdKeywords, hideSuggestionsPanel }: Props) {
  const resumeRef = useRef<HTMLDivElement>(null);
  const [editHint, setEditHint] = useState(true);
  const [generatedBullets, setGeneratedBullets] = useState<Record<number, string>>({});
  const [generatingIdx, setGeneratingIdx] = useState<number | null>(null);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const handlePrint = useCallback(() => {
    window.print();
  }, []);

  async function generateBullet(idx: number, suggestion: string) {
    setGeneratingIdx(idx);
    try {
      const res = await fetch("/api/resume/generate-bullet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ suggestion, keywords: jdKeywords ?? [] }),
      });
      const data = await res.json();
      if (res.ok && data.bullet) {
        setGeneratedBullets(prev => ({ ...prev, [idx]: data.bullet }));
      }
    } catch {
      /* silent */
    } finally {
      setGeneratingIdx(null);
    }
  }

  async function copyBullet(idx: number, text: string) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback for environments where clipboard API is blocked
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 2000);
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="no-print flex items-center justify-between bg-white border border-slate-200 rounded-xl px-4 py-3">
        <div className="flex items-center gap-2">
          <Edit3 size={15} className="text-blue-500" />
          <span className="text-sm font-semibold text-slate-800">Live Resume Editor</span>
          {editHint && (
            <span className="text-xs text-slate-400 ml-1">Click any text to edit it</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {matchScore != null && (
            <span className={`text-xs font-bold px-2 py-1 rounded-lg ${matchScore >= 75 ? "bg-emerald-50 text-emerald-700" : matchScore >= 50 ? "bg-amber-50 text-amber-700" : "bg-red-50 text-red-600"}`}>
              {matchScore}% ATS match
            </span>
          )}
          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors"
          >
            <Download size={14} />
            Download PDF
          </button>
        </div>
      </div>

      {/* Keywords row */}
      {(keywordsMatched?.length || keywordsMissing?.length) ? (
        <div className="no-print flex flex-wrap gap-2 items-center">
          {keywordsMatched?.map((kw) => (
            <span key={kw} className="text-[11px] px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">✓ {kw}</span>
          ))}
          {keywordsMissing?.map((kw) => (
            <span key={kw} className="text-[11px] px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200">✗ {kw}</span>
          ))}
        </div>
      ) : null}

      {/* AI highlight legend */}
      <div className="no-print flex items-center gap-2 text-[11px] text-slate-500">
        <span className="inline-block w-3 h-3 rounded-sm bg-emerald-100 border border-emerald-300"></span>
        <span>Green = AI-rewritten bullet</span>
      </div>

      {/* Resume paper */}
      <style>{`
        @media print {
          .ai-bullet { background-color: transparent !important; border-left: 2px solid transparent !important; }
          .no-print { display: none !important; }
        }
      `}</style>
      <div className="bg-white border border-slate-200 rounded-xl overflow-auto shadow-sm">
        <div
          ref={resumeRef}
          onClick={() => setEditHint(false)}
          id="resume-paper"
          style={{
            fontFamily: "'Times New Roman', Times, Georgia, serif",
            fontSize: "10.5pt",
            lineHeight: "1.4",
            color: "#000",
            backgroundColor: "#fff",
            padding: "18px 48px 36px",
            minWidth: "680px",
            maxWidth: "794px",
            margin: "0 auto",
          }}
        >
          {/* ── NAME ── */}
          <div style={{ textAlign: "center", marginBottom: "6px" }}>
            <Editable
              value={data.name}
              tag="h1"
              style={{
                fontSize: "22pt",
                fontWeight: "bold",
                letterSpacing: "0.12em",
                textTransform: "uppercase",
                fontVariant: "small-caps",
                margin: 0,
                lineHeight: 1.2,
              }}
            />
          </div>

          {/* ── CONTACT ROW ── */}
          <div style={{ textAlign: "center", fontSize: "9pt", marginBottom: "10px", display: "flex", justifyContent: "center", flexWrap: "wrap", gap: "8px" }}>
            {data.contact.phone && (
              <span>📞 <Editable value={data.contact.phone} /></span>
            )}
            {data.contact.email && (
              <span>✉ <Editable value={data.contact.email} /></span>
            )}
            {data.contact.linkedin && (
              <span>🔗 <Editable value={data.contact.linkedin} /></span>
            )}
            {data.contact.github && (
              <span>⌥ <Editable value={data.contact.github} /></span>
            )}
            {data.contact.leetcode && (
              <span>◈ <Editable value={data.contact.leetcode} /></span>
            )}
          </div>

          <hr style={{ borderTop: "1.5px solid #000", margin: "0 0 10px 0" }} />

          {/* ── WORK EXPERIENCE ── */}
          {data.experience.length > 0 && (
            <section style={{ marginBottom: "10px" }}>
              <SectionHeader title="Work Experience" />
              {data.experience.map((exp, i) => (
                <div key={i} style={{ marginBottom: "8px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                    <Editable value={exp.company} tag="strong" style={{ fontSize: "10.5pt" }} />
                    <Editable value={exp.period} style={{ fontSize: "9.5pt" }} />
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                    <Editable value={exp.role} tag="em" style={{ fontSize: "9.5pt" }} />
                    <Editable value={exp.location} tag="em" style={{ fontSize: "9.5pt" }} />
                  </div>
                  <ul style={{ margin: "4px 0 0 0", paddingLeft: "20px", listStyleType: "disc" }}>
                    {exp.bullets.map((b, j) => {
                      const isAi = exp.bulletAiModified?.[j] ?? false;
                      return (
                        <li
                          key={j}
                          className={isAi ? "ai-bullet" : ""}
                          style={{
                            marginBottom: "3px",
                            backgroundColor: isAi ? "rgba(16,185,129,0.08)" : "transparent",
                            borderLeft: isAi ? "2px solid #10b981" : "2px solid transparent",
                            paddingLeft: "4px",
                            borderRadius: "2px",
                          }}
                        >
                          <Editable value={b} />
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </section>
          )}

          {/* ── EDUCATION ── */}
          {data.education.length > 0 && (
            <section style={{ marginBottom: "10px" }}>
              <SectionHeader title="Education" />
              {data.education.map((edu, i) => (
                <div key={i} style={{ marginBottom: "6px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                    <Editable value={edu.institution} tag="strong" style={{ fontSize: "10.5pt" }} />
                    <Editable value={edu.period} style={{ fontSize: "9.5pt" }} />
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                    <Editable value={edu.degree} tag="em" style={{ fontSize: "9.5pt" }} />
                    <Editable value={edu.grade} tag="em" style={{ fontSize: "9.5pt" }} />
                  </div>
                </div>
              ))}
            </section>
          )}

          {/* ── PROJECTS ── */}
          {data.projects.length > 0 && (
            <section style={{ marginBottom: "10px" }}>
              <SectionHeader title="Technical Projects" />
              {data.projects.map((proj, i) => (
                <div key={i} style={{ marginBottom: "6px" }}>
                  <div style={{ display: "flex", alignItems: "baseline", gap: "6px" }}>
                    <Editable value={proj.title} tag="strong" style={{ fontSize: "10.5pt" }} />
                    {proj.githubUrl && <span style={{ fontSize: "9pt" }}>| <a href={proj.githubUrl} style={{ color: "#000" }}>GitHub</a></span>}
                    {proj.liveUrl && <span style={{ fontSize: "9pt" }}>| <a href={proj.liveUrl} style={{ color: "#000" }}>Demo</a></span>}
                  </div>
                  <ul style={{ margin: "3px 0 0 0", paddingLeft: "20px", listStyleType: "disc" }}>
                    {proj.bullets.map((b, j) => {
                      const isAi = proj.bulletAiModified?.[j] ?? false;
                      return (
                        <li
                          key={j}
                          className={isAi ? "ai-bullet" : ""}
                          style={{
                            marginBottom: "2px",
                            backgroundColor: isAi ? "rgba(16,185,129,0.08)" : "transparent",
                            borderLeft: isAi ? "2px solid #10b981" : "2px solid transparent",
                            paddingLeft: "4px",
                            borderRadius: "2px",
                          }}
                        >
                          <Editable value={b} />
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </section>
          )}

          {/* ── SKILLS ── */}
          {Object.keys(data.skills).length > 0 && (
            <section style={{ marginBottom: "10px" }}>
              <SectionHeader title="Skills" />
              <div style={{ paddingLeft: "4px" }}>
                {Object.entries(data.skills).map(([cat, items]) => (
                  <div key={cat} style={{ marginBottom: "3px", fontSize: "10pt" }}>
                    <strong><Editable value={cat} /></strong>
                    {" : "}
                    <Editable value={items} />
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* ── ACHIEVEMENTS ── */}
          {data.achievements.length > 0 && (
            <section>
              <SectionHeader title="Achievements" />
              <ul style={{ listStyleType: "none", padding: "0 0 0 4px", margin: 0 }}>
                {data.achievements.map((a, i) => (
                  <li key={i} style={{ marginBottom: "3px", display: "flex", gap: "6px" }}>
                    <span>∗</span>
                    <Editable value={a} />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>

      {/* Suggestions */}
      {!hideSuggestionsPanel && suggestions && suggestions.length > 0 && (
        <div className="no-print bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-3">
          <p className="text-xs font-semibold text-amber-800">Suggestions — click &ldquo;Generate&rdquo; to create a ready-to-paste bullet point</p>
          {suggestions.map((s, i) => (
            <div key={i} className="bg-white border border-amber-100 rounded-lg p-3 space-y-2">
              <div className="flex items-start gap-2">
                <span className="text-amber-500 mt-0.5 shrink-0 text-xs">→</span>
                <p className="text-xs text-amber-800 leading-relaxed flex-1">{s}</p>
                <button
                  onClick={() => generateBullet(i, s)}
                  disabled={generatingIdx === i}
                  className="shrink-0 flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60 transition-colors"
                >
                  {generatingIdx === i ? (
                    <><Loader2 size={10} className="animate-spin" /> Generating…</>
                  ) : (
                    <><Sparkles size={10} /> Generate</>
                  )}
                </button>
              </div>

              {/* Generated bullet */}
              {generatedBullets[i] && (
                <div className="flex items-start gap-2 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                  <p className="text-xs text-emerald-800 flex-1 leading-relaxed font-medium">• {generatedBullets[i]}</p>
                  <button
                    onClick={() => copyBullet(i, generatedBullets[i])}
                    className="shrink-0 flex items-center gap-1 text-[11px] px-2 py-1 rounded-lg border border-emerald-300 bg-white text-emerald-700 hover:bg-emerald-50 transition-colors"
                  >
                    {copiedIdx === i ? <><Check size={10} /> Copied!</> : <><Copy size={10} /> Copy</>}
                  </button>
                </div>
              )}
            </div>
          ))}
          <p className="text-[10px] text-amber-600">Copy the generated bullet, then click the matching section in the resume above to paste it in.</p>
        </div>
      )}
    </div>
  );
}

function SectionHeader({ title }: { title: string }) {
  return (
    <>
      <div style={{ fontWeight: "bold", fontSize: "11pt", marginBottom: "2px" }}>{title}</div>
      <hr style={{ borderTop: "1px solid #000", margin: "0 0 6px 0" }} />
    </>
  );
}
