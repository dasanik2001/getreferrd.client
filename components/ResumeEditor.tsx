"use client";

import { useRef, useState, useCallback, useEffect, useLayoutEffect } from "react";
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
  experience?: Array<{
    company: string;
    role: string;
    location: string;
    period: string;
    bullets: string[];
    bulletAiModified?: boolean[];
  }>;
  education?: Array<{
    institution: string;
    degree: string;
    period: string;
    grade: string;
  }>;
  projects?: Array<{
    title: string;
    githubUrl?: string;
    liveUrl?: string;
    bullets: string[];
    bulletAiModified?: boolean[];
  }>;
  skills?: Record<string, string>;
  achievements?: string[];
  publications?: string[];
  customSections?: Array<{ title: string; bullets: string[] }>;
}

interface Props {
  data: ResumeData;
  matchScore?: number;
  keywordsMatched?: string[];
  keywordsMissing?: string[];
  suggestions?: string[];
  jdKeywords?: string[];
  hideSuggestionsPanel?: boolean;
  onDataChange?: (data: ResumeData) => void;
}

type EditableTag = "span" | "h1" | "h2" | "strong" | "em" | "p" | "div";

// Editable: only updates DOM from prop when not focused (avoids overwriting typed text)
function Editable({
  value,
  rk,
  tag = "span",
  className,
  style,
}: {
  value: string;
  rk?: string;
  tag?: EditableTag;
  className?: string;
  style?: React.CSSProperties;
}) {
  const ref = useRef<HTMLElement | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (el && document.activeElement !== el && el.textContent !== value) {
      el.textContent = value;
    }
  }, [value]);

  const Tag = tag as "span";
  return (
    <Tag
      ref={ref as React.RefObject<HTMLSpanElement>}
      data-rk={rk}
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

function SectionHeader({ title, onDelete }: { title: string; onDelete?: () => void }) {
  return (
    <>
      <div className="group/sec" style={{ fontWeight: "bold", fontSize: "11pt", marginBottom: "2px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span>{title}</span>
        {onDelete && (
          <button onClick={onDelete} className="no-print opacity-0 group-hover/sec:opacity-100 text-[8pt] text-slate-300 hover:text-red-500 transition-all cursor-pointer bg-transparent border-0 leading-none">
            ✕ remove section
          </button>
        )}
      </div>
      <hr style={{ borderTop: "1px solid #000", margin: "0 0 6px 0" }} />
    </>
  );
}

const DEL_BULLET = "no-print opacity-0 group-hover/b:opacity-100 shrink-0 text-slate-300 hover:text-red-500 transition-all leading-none ml-1 mt-0.5 cursor-pointer bg-transparent border-0 p-0 text-sm";
const DEL_ENTRY = "no-print opacity-0 group-hover:opacity-100 text-[8pt] text-slate-300 hover:text-red-500 transition-all cursor-pointer bg-transparent border-0 p-0 leading-none ml-2";
const ADD_BTN: React.CSSProperties = { display: "block", fontSize: "8.5pt", color: "#9ca3af", cursor: "pointer", background: "none", border: "none", padding: "2px 0 0 4px", marginTop: "2px" };

export function ResumeEditor({ data, matchScore, keywordsMatched, keywordsMissing, suggestions, jdKeywords, hideSuggestionsPanel, onDataChange }: Props) {
  const resumeRef = useRef<HTMLDivElement>(null);
  const [editHint, setEditHint] = useState(true);
  const [generatedBullets, setGeneratedBullets] = useState<Record<number, string>>({});
  const [generatingIdx, setGeneratingIdx] = useState<number | null>(null);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const [local, setLocal] = useState<ResumeData>(data);
  const lastSentRef = useRef<ResumeData | null>(null);
  const [newSectionName, setNewSectionName] = useState("");

  // ── History for undo/redo ──
  const historyRef = useRef<ResumeData[]>([data]);
  const historyIdxRef = useRef(0);
  const lastPushMsRef = useRef(0);
  const isUndoingRef = useRef(false);

  function pushHistory(next: ResumeData, forceNew = false) {
    if (isUndoingRef.current) return;
    const now = Date.now();
    const base = historyRef.current.slice(0, historyIdxRef.current + 1);
    if (!forceNew && now - lastPushMsRef.current < 1500 && base.length > 0) {
      base[base.length - 1] = next; // batch text edits
    } else {
      base.push(next);
      if (base.length > 60) base.splice(0, 1); else historyIdxRef.current++;
    }
    lastPushMsRef.current = now;
    historyRef.current = base;
  }

  function undo() {
    if (historyIdxRef.current <= 0) return;
    isUndoingRef.current = true;
    historyIdxRef.current--;
    const prev = historyRef.current[historyIdxRef.current];
    lastSentRef.current = prev;
    setLocal(prev);
    onDataChange?.(prev);
    isUndoingRef.current = false;
  }

  function redo() {
    if (historyIdxRef.current >= historyRef.current.length - 1) return;
    isUndoingRef.current = true;
    historyIdxRef.current++;
    const next = historyRef.current[historyIdxRef.current];
    lastSentRef.current = next;
    setLocal(next);
    onDataChange?.(next);
    isUndoingRef.current = false;
  }

  // Sync AI-driven prop updates → local, skip our own echoes
  useEffect(() => {
    if (data !== lastSentRef.current) {
      pushHistory(data, true);
      setLocal(data);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  // ── Core update: history + state + parent ──
  function update(next: ResumeData, forceNew = false) {
    pushHistory(next, forceNew);
    lastSentRef.current = next;
    setLocal(next);
    onDataChange?.(next);
  }

  // ── Read ALL contenteditable values from DOM via data-rk attributes ──
  function syncFromDom(): ResumeData {
    const el = resumeRef.current;
    if (!el) return local;
    const next: ResumeData = JSON.parse(JSON.stringify(local));

    el.querySelectorAll<HTMLElement>("[data-rk]").forEach(node => {
      const rk = node.dataset.rk!;
      const text = node.textContent ?? "";
      const parts = rk.split(".");
      switch (parts[0]) {
        case "name": next.name = text; break;
        case "c": (next.contact as any)[parts[1]] = text; break;
        case "exp": {
          const i = parseInt(parts[1]);
          if (!next.experience?.[i]) break;
          if (parts[2] === "b") next.experience[i].bullets[parseInt(parts[3])] = text;
          else (next.experience[i] as any)[parts[2]] = text;
          break;
        }
        case "edu": {
          const i = parseInt(parts[1]);
          if (!next.education?.[i]) break;
          (next.education[i] as any)[parts[2]] = text;
          break;
        }
        case "proj": {
          const i = parseInt(parts[1]);
          if (!next.projects?.[i]) break;
          if (parts[2] === "b") next.projects[i].bullets[parseInt(parts[3])] = text;
          else (next.projects[i] as any)[parts[2]] = text;
          break;
        }
        case "ach": if ((next.achievements?.[parseInt(parts[1])]) !== undefined) next.achievements![parseInt(parts[1])] = text; break;
        case "pub": if (next.publications?.[parseInt(parts[1])] !== undefined) next.publications![parseInt(parts[1])] = text; break;
        case "cs": {
          const si = parseInt(parts[1]);
          if (!next.customSections?.[si]) break;
          if (parts[2] === "t") next.customSections[si].title = text;
          else if (parts[2] === "b") next.customSections[si].bullets[parseInt(parts[3])] = text;
          break;
        }
      }
    });

    // Skills: rebuild from key/value pairs by index (only if section exists)
    if ("skills" in next) {
      const skillPairs: Record<number, { k?: string; v?: string }> = {};
      el.querySelectorAll<HTMLElement>("[data-rk^='skill.']").forEach(node => {
        const parts = node.dataset.rk!.split(".");
        const idx = parseInt(parts[2]);
        if (!skillPairs[idx]) skillPairs[idx] = {};
        if (parts[1] === "k") skillPairs[idx].k = node.textContent ?? "";
        else skillPairs[idx].v = node.textContent ?? "";
      });
      next.skills = {};
      Object.keys(skillPairs).sort((a, b) => +a - +b).forEach(idxStr => {
        const p = skillPairs[+idxStr];
        if (p.k !== undefined) next.skills![p.k] = p.v ?? "";
      });
    }

    return next;
  }

  // Blur on any contenteditable inside the paper → sync text to state
  function handleResumeBlur(e: React.FocusEvent<HTMLDivElement>) {
    if ((e.target as HTMLElement).contentEditable !== "true") return;
    if (!onDataChange) return;
    update(syncFromDom(), false);
  }

  // Cmd+Z / Cmd+Shift+Z / Cmd+Y while focused in the paper
  function handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (!(e.metaKey || e.ctrlKey)) return;
    if (e.key === "z" && !e.shiftKey) { e.preventDefault(); undo(); }
    if (e.key === "z" && e.shiftKey) { e.preventDefault(); redo(); }
    if (e.key === "y") { e.preventDefault(); redo(); }
  }

  // ── helpers: remove a key entirely from data ──
  function dropKey<K extends keyof ResumeData>(s: ResumeData, key: K): ResumeData {
    const next = { ...s };
    delete next[key];
    return next;
  }

  // ── experience ──
  function deleteExpBullet(ei: number, bi: number) {
    const s = syncFromDom();
    update({ ...s, experience: (s.experience ?? []).map((e, i) => i !== ei ? e : { ...e, bullets: e.bullets.filter((_, j) => j !== bi), bulletAiModified: e.bulletAiModified?.filter((_, j) => j !== bi) }) }, true);
  }
  function addExpBullet(ei: number) {
    const s = syncFromDom();
    update({ ...s, experience: (s.experience ?? []).map((e, i) => i !== ei ? e : { ...e, bullets: [...e.bullets, ""] }) }, true);
  }
  function deleteExpEntry(ei: number) {
    const s = syncFromDom();
    update({ ...s, experience: (s.experience ?? []).filter((_, i) => i !== ei) }, true);
  }
  function deleteExpSection() { update(dropKey(syncFromDom(), "experience"), true); }

  // ── projects ──
  function deleteProjBullet(pi: number, bi: number) {
    const s = syncFromDom();
    update({ ...s, projects: (s.projects ?? []).map((p, i) => i !== pi ? p : { ...p, bullets: p.bullets.filter((_, j) => j !== bi), bulletAiModified: p.bulletAiModified?.filter((_, j) => j !== bi) }) }, true);
  }
  function addProjBullet(pi: number) {
    const s = syncFromDom();
    update({ ...s, projects: (s.projects ?? []).map((p, i) => i !== pi ? p : { ...p, bullets: [...p.bullets, ""] }) }, true);
  }
  function deleteProjEntry(pi: number) {
    const s = syncFromDom();
    update({ ...s, projects: (s.projects ?? []).filter((_, i) => i !== pi) }, true);
  }
  function deleteProjSection() { update(dropKey(syncFromDom(), "projects"), true); }

  // ── education ──
  function deleteEdEntry(ei: number) { const s = syncFromDom(); update({ ...s, education: (s.education ?? []).filter((_, i) => i !== ei) }, true); }
  function deleteEdSection() { update(dropKey(syncFromDom(), "education"), true); }

  // ── skills ──
  function deleteSkillsSection() { update(dropKey(syncFromDom(), "skills"), true); }

  // ── achievements ──
  function deleteAchievement(i: number) { const s = syncFromDom(); update({ ...s, achievements: (s.achievements ?? []).filter((_, j) => j !== i) }, true); }
  function addAchievement() { const s = syncFromDom(); update({ ...s, achievements: [...(s.achievements ?? []), ""] }, true); }
  function deleteAchSection() { update(dropKey(syncFromDom(), "achievements"), true); }

  // ── publications ──
  function deletePublication(i: number) { const s = syncFromDom(); update({ ...s, publications: (s.publications ?? []).filter((_, j) => j !== i) }, true); }
  function addPublication() { const s = syncFromDom(); update({ ...s, publications: [...(s.publications ?? []), ""] }, true); }
  function deletePubSection() { update(dropKey(syncFromDom(), "publications"), true); }

  // ── custom sections (named, bullet-list) ──
  function addCustomSection(title: string) {
    const s = syncFromDom();
    update({ ...s, customSections: [...(s.customSections ?? []), { title, bullets: [""] }] }, true);
  }
  function deleteCustomSection(si: number) {
    const s = syncFromDom();
    update({ ...s, customSections: (s.customSections ?? []).filter((_, i) => i !== si) }, true);
  }
  function addCustomBullet(si: number) {
    const s = syncFromDom();
    update({ ...s, customSections: (s.customSections ?? []).map((sec, i) => i !== si ? sec : { ...sec, bullets: [...sec.bullets, ""] }) }, true);
  }
  function deleteCustomBullet(si: number, bi: number) {
    const s = syncFromDom();
    update({ ...s, customSections: (s.customSections ?? []).map((sec, i) => i !== si ? sec : { ...sec, bullets: sec.bullets.filter((_, j) => j !== bi) }) }, true);
  }

  const handlePrint = useCallback(() => {
    const el = resumeRef.current;
    if (!el) return;
    const clone = el.cloneNode(true) as HTMLElement;
    clone.removeAttribute("id");
    clone.removeAttribute("onclick");
    clone.querySelectorAll("[contenteditable]").forEach(n => n.removeAttribute("contenteditable"));
    clone.querySelectorAll(".no-print").forEach(n => n.remove());
    clone.querySelectorAll("[data-rk]").forEach(n => (n as HTMLElement).removeAttribute("data-rk"));
    clone.querySelectorAll(".ai-bullet").forEach(n => {
      (n as HTMLElement).style.backgroundColor = "transparent";
      (n as HTMLElement).style.borderLeft = "none";
      (n as HTMLElement).style.paddingLeft = "";
    });
    const printWin = window.open("", "_blank", "width=900,height=700");
    if (!printWin) return;
    printWin.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8" /><title>Resume</title><style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #fff; }
  a { color: #000; text-decoration: none; }
  @page { margin: 0.4in; size: letter portrait; }
</style></head><body>${clone.outerHTML}</body></html>`);
    printWin.document.close();
    printWin.focus();
    setTimeout(() => { printWin.print(); printWin.close(); }, 300);
  }, []);

  async function generateBullet(idx: number, suggestion: string) {
    setGeneratingIdx(idx);
    try {
      const res = await fetch("/api/resume/generate-bullet", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ suggestion, keywords: jdKeywords ?? [] }) });
      const d = await res.json();
      if (res.ok && d.bullet) setGeneratedBullets(prev => ({ ...prev, [idx]: d.bullet }));
    } catch { /* silent */ } finally { setGeneratingIdx(null); }
  }

  async function copyBullet(idx: number, text: string) {
    try { await navigator.clipboard.writeText(text); } catch {
      const ta = document.createElement("textarea"); ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select(); document.execCommand("copy"); document.body.removeChild(ta);
    }
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 2000);
  }

  // Show a section if the key exists in data (even if empty); hide if key was deleted
  const showPubs = "publications" in local;

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="no-print flex items-center justify-between bg-white border border-slate-200 rounded-xl px-4 py-3">
        <div className="flex items-center gap-2">
          <Edit3 size={15} className="text-blue-500" />
          <span className="text-sm font-semibold text-slate-800">Live Resume Editor</span>
          {editHint && <span className="text-xs text-slate-400 ml-1">Click any text to edit it · Cmd+Z to undo</span>}
        </div>
        <div className="flex items-center gap-2">
          {matchScore != null && (
            <span className={`text-xs font-bold px-2 py-1 rounded-lg ${matchScore >= 75 ? "bg-emerald-50 text-emerald-700" : matchScore >= 50 ? "bg-amber-50 text-amber-700" : "bg-red-50 text-red-600"}`}>
              {matchScore}% ATS match
            </span>
          )}
          <button onClick={handlePrint} className="flex items-center gap-1.5 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors">
            <Download size={14} /> Download PDF
          </button>
        </div>
      </div>

      {/* Keywords row */}
      {(keywordsMatched?.length || keywordsMissing?.length) ? (
        <div className="no-print flex flex-wrap gap-2 items-center">
          {keywordsMatched?.map((kw) => <span key={kw} className="text-[11px] px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">✓ {kw}</span>)}
          {keywordsMissing?.map((kw) => <span key={kw} className="text-[11px] px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200">✗ {kw}</span>)}
        </div>
      ) : null}

      {/* AI highlight legend */}
      <div className="no-print flex items-center gap-2 text-[11px] text-slate-500">
        <span className="inline-block w-3 h-3 rounded-sm bg-emerald-100 border border-emerald-300" />
        <span>Green = AI-rewritten bullet</span>
      </div>

      {/* Resume paper */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-auto shadow-sm">
        <div
          ref={resumeRef}
          onClick={() => setEditHint(false)}
          onBlur={handleResumeBlur}
          onKeyDown={handleKeyDown}
          id="resume-paper"
          style={{ fontFamily: "'Times New Roman', Times, Georgia, serif", fontSize: "10.5pt", lineHeight: "1.4", color: "#000", backgroundColor: "#fff", padding: "18px 48px 36px", minWidth: "680px", maxWidth: "794px", margin: "0 auto" }}
        >
          {/* ── NAME ── */}
          <div style={{ textAlign: "center", marginBottom: "6px" }}>
            <Editable rk="name" value={local.name} tag="h1" style={{ fontSize: "22pt", fontWeight: "bold", letterSpacing: "0.12em", textTransform: "uppercase", fontVariant: "small-caps", margin: 0, lineHeight: 1.2 }} />
          </div>

          {/* ── CONTACT ROW ── */}
          <div style={{ textAlign: "center", fontSize: "9pt", marginBottom: "10px", display: "flex", justifyContent: "center", flexWrap: "wrap", gap: "8px" }}>
            {local.contact.phone && <span>📞 <Editable rk="c.phone" value={local.contact.phone} /></span>}
            {local.contact.email && <span>✉ <Editable rk="c.email" value={local.contact.email} /></span>}
            {local.contact.linkedin && <span>🔗 <Editable rk="c.linkedin" value={local.contact.linkedin} /></span>}
            {local.contact.github && <span>⌥ <Editable rk="c.github" value={local.contact.github} /></span>}
            {local.contact.leetcode && <span>◈ <Editable rk="c.leetcode" value={local.contact.leetcode} /></span>}
          </div>

          <hr style={{ borderTop: "1.5px solid #000", margin: "0 0 10px 0" }} />

          {/* ── WORK EXPERIENCE ── */}
          {(local.experience?.length ?? 0) > 0 && (
            <section style={{ marginBottom: "10px" }}>
              <SectionHeader title="Work Experience" onDelete={onDataChange ? deleteExpSection : undefined} />
              {(local.experience ?? []).map((exp, i) => (
                <div key={i} className="group" style={{ marginBottom: "8px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                    <div style={{ display: "flex", alignItems: "baseline", gap: "4px" }}>
                      <Editable rk={`exp.${i}.company`} value={exp.company} tag="strong" style={{ fontSize: "10.5pt" }} />
                      {onDataChange && <button onClick={() => deleteExpEntry(i)} className={DEL_ENTRY}>✕ remove</button>}
                    </div>
                    <Editable rk={`exp.${i}.period`} value={exp.period} style={{ fontSize: "9.5pt" }} />
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                    <Editable rk={`exp.${i}.role`} value={exp.role} tag="em" style={{ fontSize: "9.5pt" }} />
                    <Editable rk={`exp.${i}.location`} value={exp.location} tag="em" style={{ fontSize: "9.5pt" }} />
                  </div>
                  <ul style={{ margin: "4px 0 0 0", paddingLeft: "20px", listStyleType: "disc" }}>
                    {exp.bullets.map((b, j) => {
                      const isAi = exp.bulletAiModified?.[j] ?? false;
                      return (
                        <li key={j} className={`group/b${isAi ? " ai-bullet" : ""}`} style={{ marginBottom: "3px", backgroundColor: isAi ? "rgba(16,185,129,0.08)" : "transparent", borderLeft: isAi ? "2px solid #10b981" : "2px solid transparent", paddingLeft: "4px", borderRadius: "2px" }}>
                          <div style={{ display: "flex", alignItems: "flex-start" }}>
                            <Editable rk={`exp.${i}.b.${j}`} value={b} style={{ flex: 1, minWidth: 0 }} />
                            {onDataChange && <button onClick={() => deleteExpBullet(i, j)} className={DEL_BULLET}>×</button>}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                  {onDataChange && <button onClick={() => addExpBullet(i)} className="no-print" style={ADD_BTN}>+ Add bullet</button>}
                </div>
              ))}
            </section>
          )}

          {/* ── EDUCATION ── */}
          {(local.education?.length ?? 0) > 0 && (
            <section style={{ marginBottom: "10px" }}>
              <SectionHeader title="Education" onDelete={onDataChange ? deleteEdSection : undefined} />
              {(local.education ?? []).map((edu, i) => (
                <div key={i} className="group" style={{ marginBottom: "6px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                    <div style={{ display: "flex", alignItems: "baseline", gap: "4px" }}>
                      <Editable rk={`edu.${i}.institution`} value={edu.institution} tag="strong" style={{ fontSize: "10.5pt" }} />
                      {onDataChange && <button onClick={() => deleteEdEntry(i)} className={DEL_ENTRY}>✕ remove</button>}
                    </div>
                    <Editable rk={`edu.${i}.period`} value={edu.period} style={{ fontSize: "9.5pt" }} />
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                    <Editable rk={`edu.${i}.degree`} value={edu.degree} tag="em" style={{ fontSize: "9.5pt" }} />
                    <Editable rk={`edu.${i}.grade`} value={edu.grade} tag="em" style={{ fontSize: "9.5pt" }} />
                  </div>
                </div>
              ))}
            </section>
          )}

          {/* ── PROJECTS ── */}
          {(local.projects?.length ?? 0) > 0 && (
            <section style={{ marginBottom: "10px" }}>
              <SectionHeader title="Technical Projects" onDelete={onDataChange ? deleteProjSection : undefined} />
              {(local.projects ?? []).map((proj, i) => (
                <div key={i} className="group" style={{ marginBottom: "6px" }}>
                  <div style={{ display: "flex", alignItems: "baseline", gap: "6px" }}>
                    <Editable rk={`proj.${i}.title`} value={proj.title} tag="strong" style={{ fontSize: "10.5pt" }} />
                    {proj.githubUrl && <span style={{ fontSize: "9pt" }}>| <a href={proj.githubUrl} style={{ color: "#000" }}>GitHub</a></span>}
                    {proj.liveUrl && <span style={{ fontSize: "9pt" }}>| <a href={proj.liveUrl} style={{ color: "#000" }}>Demo</a></span>}
                    {onDataChange && <button onClick={() => deleteProjEntry(i)} className={DEL_ENTRY}>✕ remove</button>}
                  </div>
                  <ul style={{ margin: "3px 0 0 0", paddingLeft: "20px", listStyleType: "disc" }}>
                    {proj.bullets.map((b, j) => {
                      const isAi = proj.bulletAiModified?.[j] ?? false;
                      return (
                        <li key={j} className={`group/b${isAi ? " ai-bullet" : ""}`} style={{ marginBottom: "2px", backgroundColor: isAi ? "rgba(16,185,129,0.08)" : "transparent", borderLeft: isAi ? "2px solid #10b981" : "2px solid transparent", paddingLeft: "4px", borderRadius: "2px" }}>
                          <div style={{ display: "flex", alignItems: "flex-start" }}>
                            <Editable rk={`proj.${i}.b.${j}`} value={b} style={{ flex: 1, minWidth: 0 }} />
                            {onDataChange && <button onClick={() => deleteProjBullet(i, j)} className={DEL_BULLET}>×</button>}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                  {onDataChange && <button onClick={() => addProjBullet(i)} className="no-print" style={ADD_BTN}>+ Add bullet</button>}
                </div>
              ))}
            </section>
          )}

          {/* ── SKILLS ── */}
          {Object.keys(local.skills ?? {}).length > 0 && (
            <section style={{ marginBottom: "10px" }}>
              <SectionHeader title="Skills" onDelete={onDataChange ? deleteSkillsSection : undefined} />
              <div style={{ paddingLeft: "4px" }}>
                {Object.entries(local.skills ?? {}).map(([cat, items], idx) => (
                  <div key={cat} style={{ marginBottom: "3px", fontSize: "10pt" }}>
                    <strong><Editable rk={`skill.k.${idx}`} value={cat} /></strong>
                    {" : "}
                    <Editable rk={`skill.v.${idx}`} value={items} />
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* ── ACHIEVEMENTS ── */}
          {"achievements" in local && (
            <section style={{ marginBottom: "10px" }}>
              <SectionHeader title="Achievements" onDelete={onDataChange ? deleteAchSection : undefined} />
              <ul style={{ listStyleType: "none", padding: "0 0 0 4px", margin: 0 }}>
                {(local.achievements ?? []).map((a, i) => (
                  <li key={i} style={{ marginBottom: "3px" }}>
                    <div className="group/ach" style={{ display: "flex", alignItems: "flex-start", gap: "6px" }}>
                      <span style={{ marginTop: "1px" }}>∗</span>
                      <Editable rk={`ach.${i}`} value={a} style={{ flex: 1, minWidth: 0 }} />
                      {onDataChange && <button onClick={() => deleteAchievement(i)} className="no-print opacity-0 group-hover/ach:opacity-100 shrink-0 text-slate-300 hover:text-red-500 transition-all leading-none cursor-pointer bg-transparent border-0 p-0 text-sm">×</button>}
                    </div>
                  </li>
                ))}
              </ul>
              {onDataChange && <button onClick={addAchievement} className="no-print" style={ADD_BTN}>+ Add achievement</button>}
            </section>
          )}

          {/* ── PUBLICATIONS ── */}
          {showPubs && (
            <section style={{ marginBottom: "10px" }}>
              <SectionHeader title="Publications" onDelete={onDataChange ? deletePubSection : undefined} />
              <ul style={{ listStyleType: "none", padding: "0 0 0 4px", margin: 0 }}>
                {(local.publications ?? []).map((p, i) => (
                  <li key={i} style={{ marginBottom: "3px" }}>
                    <div className="group/pub" style={{ display: "flex", alignItems: "flex-start", gap: "6px" }}>
                      <span style={{ marginTop: "1px" }}>∗</span>
                      <Editable rk={`pub.${i}`} value={p} style={{ flex: 1, minWidth: 0 }} />
                      {onDataChange && <button onClick={() => deletePublication(i)} className="no-print opacity-0 group-hover/pub:opacity-100 shrink-0 text-slate-300 hover:text-red-500 transition-all leading-none cursor-pointer bg-transparent border-0 p-0 text-sm">×</button>}
                    </div>
                  </li>
                ))}
              </ul>
              {onDataChange && <button onClick={addPublication} className="no-print" style={ADD_BTN}>+ Add publication</button>}
            </section>
          )}

          {/* ── CUSTOM SECTIONS ── */}
          {(local.customSections ?? []).map((sec, si) => (
            <section key={si} style={{ marginBottom: "10px" }}>
              <div className="group/sec" style={{ fontWeight: "bold", fontSize: "11pt", marginBottom: "2px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <Editable rk={`cs.${si}.t`} value={sec.title} tag="span" style={{ fontWeight: "bold" }} />
                {onDataChange && (
                  <button onClick={() => deleteCustomSection(si)} className="no-print opacity-0 group-hover/sec:opacity-100 text-[8pt] text-slate-300 hover:text-red-500 transition-all cursor-pointer bg-transparent border-0 leading-none">
                    ✕ remove section
                  </button>
                )}
              </div>
              <hr style={{ borderTop: "1px solid #000", margin: "0 0 6px 0" }} />
              <ul style={{ margin: "4px 0 0 0", paddingLeft: "20px", listStyleType: "disc" }}>
                {sec.bullets.map((b, bi) => (
                  <li key={bi} className="group/b" style={{ marginBottom: "3px" }}>
                    <div style={{ display: "flex", alignItems: "flex-start" }}>
                      <Editable rk={`cs.${si}.b.${bi}`} value={b} style={{ flex: 1, minWidth: 0 }} />
                      {onDataChange && <button onClick={() => deleteCustomBullet(si, bi)} className={DEL_BULLET}>×</button>}
                    </div>
                  </li>
                ))}
              </ul>
              {onDataChange && <button onClick={() => addCustomBullet(si)} className="no-print" style={ADD_BTN}>+ Add bullet</button>}
            </section>
          ))}

          {/* ── ADD SECTION panel (edit mode only) ── */}
          {onDataChange && (
            <div className="no-print" style={{ marginTop: "14px", paddingTop: "10px", borderTop: "1.5px dashed #e2e8f0" }}>
              <p style={{ fontSize: "8pt", color: "#94a3b8", marginBottom: "6px", fontFamily: "system-ui, sans-serif", letterSpacing: "0.04em", textTransform: "uppercase" }}>Add section</p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginBottom: "8px" }}>
                {!("achievements" in local) && (
                  <button onClick={() => { const s = syncFromDom(); update({ ...s, achievements: [""] }, true); }}
                    className="no-print text-[9pt] px-2.5 py-1 rounded-lg border border-dashed border-slate-300 text-slate-500 hover:border-blue-400 hover:text-blue-600 bg-transparent cursor-pointer transition-colors" style={{ fontFamily: "system-ui, sans-serif" }}>
                    + Achievements
                  </button>
                )}
                {!("publications" in local) && (
                  <button onClick={() => { const s = syncFromDom(); update({ ...s, publications: [""] }, true); }}
                    className="no-print text-[9pt] px-2.5 py-1 rounded-lg border border-dashed border-slate-300 text-slate-500 hover:border-blue-400 hover:text-blue-600 bg-transparent cursor-pointer transition-colors" style={{ fontFamily: "system-ui, sans-serif" }}>
                    + Publications
                  </button>
                )}
              </div>
              <div style={{ display: "flex", gap: "6px", alignItems: "center", fontFamily: "system-ui, sans-serif" }}>
                <input
                  value={newSectionName}
                  onChange={e => setNewSectionName(e.target.value)}
                  onKeyDown={e => { if (e.key === "Enter" && newSectionName.trim()) { addCustomSection(newSectionName.trim()); setNewSectionName(""); } }}
                  placeholder="Section name (e.g. Position of Responsibility)"
                  className="no-print flex-1 text-[9pt] px-2.5 py-1 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-400 text-slate-700 placeholder:text-slate-400"
                  style={{ fontFamily: "system-ui, sans-serif", minWidth: 0 }}
                />
                <button
                  onClick={() => { if (newSectionName.trim()) { addCustomSection(newSectionName.trim()); setNewSectionName(""); } }}
                  disabled={!newSectionName.trim()}
                  className="no-print text-[9pt] px-3 py-1 rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40 cursor-pointer transition-colors border-0"
                  style={{ fontFamily: "system-ui, sans-serif", whiteSpace: "nowrap" }}
                >
                  Add
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Suggestions panel */}
      {!hideSuggestionsPanel && suggestions && suggestions.length > 0 && (
        <div className="no-print bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-3">
          <p className="text-xs font-semibold text-amber-800">Suggestions — click &ldquo;Generate&rdquo; to create a ready-to-paste bullet point</p>
          {suggestions.map((s, i) => (
            <div key={i} className="bg-white border border-amber-100 rounded-lg p-3 space-y-2">
              <div className="flex items-start gap-2">
                <span className="text-amber-500 mt-0.5 shrink-0 text-xs">→</span>
                <p className="text-xs text-amber-800 leading-relaxed flex-1">{s}</p>
                <button onClick={() => generateBullet(i, s)} disabled={generatingIdx === i}
                  className="shrink-0 flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60 transition-colors">
                  {generatingIdx === i ? <><Loader2 size={10} className="animate-spin" /> Generating…</> : <><Sparkles size={10} /> Generate</>}
                </button>
              </div>
              {generatedBullets[i] && (
                <div className="flex items-start gap-2 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                  <p className="text-xs text-emerald-800 flex-1 leading-relaxed font-medium">• {generatedBullets[i]}</p>
                  <button onClick={() => copyBullet(i, generatedBullets[i])}
                    className="shrink-0 flex items-center gap-1 text-[11px] px-2 py-1 rounded-lg border border-emerald-300 bg-white text-emerald-700 hover:bg-emerald-50 transition-colors">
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
