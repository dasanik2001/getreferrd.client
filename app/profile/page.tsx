"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useSession } from "next-auth/react";
import { Navbar } from "@/components/Navbar";
import { User, Briefcase, GraduationCap, Code, Award, FolderOpen, Star, Settings, ChevronRight, Plus, Trash2, Loader2, CheckCircle, Upload } from "lucide-react";

type Section = "personal" | "summary" | "experience" | "education" | "skills" | "projects" | "certifications" | "preferences";

const inputCls = "w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all";
const smallInputCls = "w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-500";

interface Exp { jobTitle: string; companyName: string; employmentType: string; location: string; startYear: string; endYear: string; isCurrent: boolean; responsibilities: string[]; technologies: string[]; }
interface Edu { degree: string; fieldOfStudy: string; institution: string; endYear: string; grade: string; }
interface Proj { title: string; projectType: string; description: string; technologies: string[]; projectUrl: string; githubUrl: string; }
interface Cert { name: string; issuer: string; credentialUrl: string; }

interface ProfileData {
  headline: string; summary: string; phone: string; linkedinUrl: string; githubUrl: string;
  city: string; openToRelocation: boolean; workModePref: string; employmentStatus: string;
  yearsExperience: string; noticePeriodDays: string; currentCtcLpa: string; expectedCtcLpa: string;
  experiences: Exp[]; education: Edu[]; skills: string[];
  projects: Proj[]; certifications: Cert[];
  targetTitles: string; targetCompanies: string;
  completionPct: number;
}

const blank: ProfileData = {
  headline: "", summary: "", phone: "", linkedinUrl: "", githubUrl: "",
  city: "Bengaluru", openToRelocation: false, workModePref: "hybrid", employmentStatus: "employed",
  yearsExperience: "", noticePeriodDays: "", currentCtcLpa: "", expectedCtcLpa: "",
  experiences: [{ jobTitle: "", companyName: "", employmentType: "Full-time", location: "", startYear: "", endYear: "", isCurrent: false, responsibilities: [], technologies: [] }],
  education: [{ degree: "B.Tech", fieldOfStudy: "", institution: "", endYear: "", grade: "" }],
  skills: [], projects: [], certifications: [],
  targetTitles: "", targetCompanies: "", completionPct: 0,
};

function mapFromApi(raw: any): ProfileData {
  return {
    headline: raw.headline ?? "",
    summary: raw.summary ?? "",
    phone: raw.phone ?? "",
    linkedinUrl: raw.linkedinUrl ?? "",
    githubUrl: raw.githubUrl ?? "",
    city: raw.city ?? "Bengaluru",
    openToRelocation: raw.openToRelocation ?? false,
    workModePref: raw.workModePref ?? "hybrid",
    employmentStatus: raw.employmentStatus ?? "employed",
    yearsExperience: raw.yearsExperience?.toString() ?? "",
    noticePeriodDays: raw.noticePeriodDays?.toString() ?? "",
    currentCtcLpa: raw.currentCtcLpa?.toString() ?? "",
    expectedCtcLpa: raw.expectedCtcLpa?.toString() ?? "",
    experiences: raw.experiences?.length ? raw.experiences.map((e: any) => ({
      jobTitle: e.jobTitle ?? "", companyName: e.companyName ?? "",
      employmentType: e.employmentType ?? "Full-time", location: e.location ?? "",
      startYear: e.startYear?.toString() ?? "", endYear: e.endYear?.toString() ?? "",
      isCurrent: e.isCurrent ?? false,
      responsibilities: e.responsibilities ?? [],
      technologies: e.technologies ?? [],
    })) : blank.experiences,
    education: raw.education?.length ? raw.education.map((e: any) => ({
      degree: e.degree ?? "B.Tech", fieldOfStudy: e.fieldOfStudy ?? "",
      institution: e.institution ?? "", endYear: e.endYear?.toString() ?? "", grade: e.grade ?? "",
    })) : blank.education,
    skills: raw.skills ?? [],
    projects: raw.projects?.map((p: any) => ({
      title: p.title ?? "", projectType: p.projectType ?? "personal",
      description: p.description ?? "", technologies: p.technologies ?? [],
      projectUrl: p.projectUrl ?? "", githubUrl: p.githubUrl ?? "",
    })) ?? [],
    certifications: raw.certifications?.map((c: any) => ({
      name: c.name ?? "", issuer: c.issuer ?? "", credentialUrl: c.credentialUrl ?? "",
    })) ?? [],
    targetTitles: (raw.targetTitles ?? []).join(", "),
    targetCompanies: (raw.targetCompanies ?? []).join(", "),
    completionPct: raw.completionPct ?? 0,
  };
}

function mapToApi(f: ProfileData) {
  return {
    headline: f.headline, summary: f.summary, phone: f.phone,
    linkedinUrl: f.linkedinUrl, githubUrl: f.githubUrl, city: f.city,
    openToRelocation: f.openToRelocation, workModePref: f.workModePref,
    employmentStatus: f.employmentStatus,
    yearsExperience: f.yearsExperience ? parseFloat(f.yearsExperience) : undefined,
    noticePeriodDays: f.noticePeriodDays ? parseInt(f.noticePeriodDays) : undefined,
    currentCtcLpa: f.currentCtcLpa ? parseFloat(f.currentCtcLpa) : undefined,
    expectedCtcLpa: f.expectedCtcLpa ? parseFloat(f.expectedCtcLpa) : undefined,
    experiences: f.experiences.filter(e => e.jobTitle || e.companyName).map(e => ({
      ...e, startYear: e.startYear ? parseInt(e.startYear) : undefined,
      endYear: e.isCurrent ? undefined : (e.endYear ? parseInt(e.endYear) : undefined),
    })),
    education: f.education.filter(e => e.institution).map(e => ({
      ...e, endYear: e.endYear ? parseInt(e.endYear) : undefined,
    })),
    skills: f.skills,
    projects: f.projects.filter(p => p.title),
    certifications: f.certifications.filter(c => c.name),
    targetTitles: f.targetTitles.split(",").map(s => s.trim()).filter(Boolean),
    targetCompanies: f.targetCompanies.split(",").map(s => s.trim()).filter(Boolean),
  };
}

export default function ProfilePage() {
  const { data: session } = useSession();
  const [activeSection, setActiveSection] = useState<Section>("personal");
  const [profile, setProfile] = useState<ProfileData>(blank);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [skillInput, setSkillInput] = useState("");
  const [importing, setImporting] = useState(false);
  const [importMsg, setImportMsg] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch("/api/profile")
      .then(r => r.json())
      .then(data => {
        if (data.profile) setProfile(mapFromApi(data.profile));
      })
      .finally(() => setLoading(false));
  }, []);

  const set = useCallback(<K extends keyof ProfileData>(key: K, val: ProfileData[K]) => {
    setProfile(p => ({ ...p, [key]: val }));
  }, []);

  function setExp(i: number, key: keyof Exp, val: string | boolean | string[]) {
    setProfile(p => { const a = [...p.experiences]; a[i] = { ...a[i], [key]: val }; return { ...p, experiences: a }; });
  }
  function setEdu(i: number, key: keyof Edu, val: string) {
    setProfile(p => { const a = [...p.education]; a[i] = { ...a[i], [key]: val }; return { ...p, education: a }; });
  }
  function setProj(i: number, key: keyof Proj, val: string | string[]) {
    setProfile(p => { const a = [...p.projects]; a[i] = { ...a[i], [key]: val }; return { ...p, projects: a }; });
  }
  function setCert(i: number, key: keyof Cert, val: string) {
    setProfile(p => { const a = [...p.certifications]; a[i] = { ...a[i], [key]: val }; return { ...p, certifications: a }; });
  }

  async function handleSave() {
    setSaving(true); setError("");
    try {
      const res = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(mapToApi(profile)),
      });
      if (!res.ok) throw new Error("Save failed");
      const data = await res.json();
      if (data.profile) setProfile(mapFromApi(data.profile));
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch {
      setError("Failed to save. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    setImporting(true);
    setImportMsg("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/resume/parse-upload", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Import failed");

      const merged = mapFromApi({ ...mapToApi(profile), ...data.profile });
      setProfile(merged);

      const saveRes = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(mapToApi(merged)),
      });
      if (!saveRes.ok) throw new Error("Imported but failed to save — please save manually.");
      const saveData = await saveRes.json();
      if (saveData.profile) setProfile(mapFromApi(saveData.profile));

      setImportMsg("Profile imported and saved!");
      setTimeout(() => setImportMsg(""), 3000);
    } catch (err: any) {
      setImportMsg("Error: " + (err.message ?? "Import failed. Please try again."));
    } finally {
      setImporting(false);
    }
  }

  function addSkill() {
    const s = skillInput.trim();
    if (s && !profile.skills.includes(s)) { set("skills", [...profile.skills, s]); setSkillInput(""); }
  }

  const sections: { id: Section; label: string; icon: React.ReactNode; done: boolean }[] = [
    { id: "personal", label: "Personal Info", icon: <User size={15} />, done: !!(profile.phone || profile.linkedinUrl) },
    { id: "summary", label: "Professional Summary", icon: <Star size={15} />, done: !!profile.headline },
    { id: "experience", label: "Work Experience", icon: <Briefcase size={15} />, done: profile.experiences.some(e => e.jobTitle) },
    { id: "education", label: "Education", icon: <GraduationCap size={15} />, done: profile.education.some(e => e.institution) },
    { id: "skills", label: "Skills", icon: <Code size={15} />, done: profile.skills.length >= 3 },
    { id: "projects", label: "Projects", icon: <FolderOpen size={15} />, done: profile.projects.length > 0 },
    { id: "certifications", label: "Certifications", icon: <Award size={15} />, done: profile.certifications.length > 0 },
    { id: "preferences", label: "Job Preferences", icon: <Settings size={15} />, done: !!(profile.targetTitles) },
  ];

  const completedCount = sections.filter(s => s.done).length;

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50">
        <Navbar authenticated />
        <div className="flex-1 flex items-center justify-center">
          <Loader2 size={28} className="animate-spin text-blue-500" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar authenticated />
      <div className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 py-8">
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Edit Profile</h1>
            <p className="text-slate-500 mt-1">{completedCount}/{sections.length} sections complete · A fuller profile = better resume tailoring</p>
            <div className="mt-2 w-full max-w-xs h-1.5 bg-slate-200 rounded-full overflow-hidden">
              <div className="h-full bg-blue-500 rounded-full transition-all" style={{ width: `${(completedCount / sections.length) * 100}%` }} />
            </div>
          </div>
          <div>
            <input ref={fileInputRef} type="file" accept=".pdf,.docx" className="hidden" onChange={handleImport} />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={importing}
              className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-all disabled:opacity-60 shadow-sm"
            >
              {importing ? <Loader2 size={15} className="animate-spin text-blue-500" /> : <Upload size={15} className="text-blue-500" />}
              {importing ? "Importing…" : "Import from Resume"}
              <span className="text-xs font-normal text-slate-400">PDF / DOCX</span>
            </button>
          </div>
        </div>

        {importMsg && (
          <div className={`mb-4 px-4 py-3 rounded-xl text-sm border ${importMsg.startsWith("Error") ? "bg-red-50 border-red-200 text-red-700" : "bg-emerald-50 border-emerald-200 text-emerald-700"}`}>
            {importMsg}
          </div>
        )}

        {error && <div className="mb-4 px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-600">{error}</div>}

        <div className="grid lg:grid-cols-4 gap-6">
          {/* Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
              {sections.map(s => (
                <button key={s.id} onClick={() => setActiveSection(s.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-medium border-b border-slate-100 last:border-0 transition-colors ${activeSection === s.id ? "bg-blue-50 text-blue-700" : "text-slate-600 hover:bg-slate-50"}`}>
                  <span className={activeSection === s.id ? "text-blue-500" : "text-slate-400"}>{s.icon}</span>
                  <span className="flex-1 text-left">{s.label}</span>
                  {s.done
                    ? <span className="w-4 h-4 rounded-full bg-emerald-100 flex items-center justify-center text-[9px] text-emerald-600">✓</span>
                    : <ChevronRight size={12} className="text-slate-300" />}
                </button>
              ))}
            </div>
          </div>

          {/* Form */}
          <div className="lg:col-span-3">
            <div className="bg-white border border-slate-200 rounded-2xl p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-semibold text-slate-900">{sections.find(s => s.id === activeSection)?.label}</h2>
                <button onClick={handleSave} disabled={saving}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all disabled:opacity-60 ${saved ? "bg-emerald-500 text-white" : "bg-blue-600 text-white hover:bg-blue-700"}`}>
                  {saving ? <><Loader2 size={13} className="animate-spin" /> Saving…</> : saved ? <><CheckCircle size={13} /> Saved!</> : "Save changes"}
                </button>
              </div>

              <div className="animate-in" key={activeSection}>

                {/* ── PERSONAL ── */}
                {activeSection === "personal" && (
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">Full name</label>
                      <input type="text" value={session?.user?.name ?? ""} readOnly
                        className={`${inputCls} bg-slate-50 text-slate-500`} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">Email address</label>
                      <input type="email" value={session?.user?.email ?? ""} readOnly
                        className={`${inputCls} bg-slate-50 text-slate-500`} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">Phone number</label>
                      <input type="tel" value={profile.phone} onChange={e => set("phone", e.target.value)} placeholder="+91 98765 43210" className={inputCls} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">LinkedIn URL</label>
                      <input type="url" value={profile.linkedinUrl} onChange={e => set("linkedinUrl", e.target.value)} placeholder="linkedin.com/in/yourname" className={inputCls} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">GitHub / Portfolio</label>
                      <input type="url" value={profile.githubUrl} onChange={e => set("githubUrl", e.target.value)} placeholder="github.com/yourhandle" className={inputCls} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">City</label>
                      <select value={profile.city} onChange={e => set("city", e.target.value)} className={inputCls}>
                        {["Bengaluru","Hyderabad","Pune","Mumbai","Delhi NCR","Chennai","Kolkata","Ahmedabad","Other"].map(c => <option key={c}>{c}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">Open to relocation?</label>
                      <select value={profile.openToRelocation ? "yes" : "no"} onChange={e => set("openToRelocation", e.target.value === "yes")} className={inputCls}>
                        <option value="yes">Yes</option>
                        <option value="no">No</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">Preferred work mode</label>
                      <select value={profile.workModePref} onChange={e => set("workModePref", e.target.value)} className={inputCls}>
                        {["onsite","hybrid","remote","flexible"].map(m => <option key={m} value={m}>{m.charAt(0).toUpperCase()+m.slice(1)}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">Current CTC (LPA)</label>
                      <input type="number" value={profile.currentCtcLpa} onChange={e => set("currentCtcLpa", e.target.value)} placeholder="12.5" step="0.5" className={inputCls} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">Expected CTC (LPA)</label>
                      <input type="number" value={profile.expectedCtcLpa} onChange={e => set("expectedCtcLpa", e.target.value)} placeholder="18" step="0.5" className={inputCls} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">Notice period (days)</label>
                      <input type="number" value={profile.noticePeriodDays} onChange={e => set("noticePeriodDays", e.target.value)} placeholder="30" className={inputCls} />
                    </div>
                  </div>
                )}

                {/* ── SUMMARY ── */}
                {activeSection === "summary" && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">Headline <span className="text-slate-400 font-normal">(max 120 chars)</span></label>
                      <input type="text" value={profile.headline} onChange={e => set("headline", e.target.value)} maxLength={120}
                        placeholder="Full Stack Engineer | 3 yrs | React + Node.js" className={inputCls} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">Professional summary <span className="text-slate-400 font-normal">(max 500 chars)</span></label>
                      <textarea rows={5} value={profile.summary} onChange={e => set("summary", e.target.value)} maxLength={500}
                        placeholder="Brief summary of your experience, skills, and what you're looking for..."
                        className={`${inputCls} resize-none`} />
                    </div>
                    <div className="grid sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">Years of experience</label>
                        <input type="number" value={profile.yearsExperience} onChange={e => set("yearsExperience", e.target.value)} min="0" max="40" placeholder="3" className={inputCls} />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">Employment status</label>
                        <select value={profile.employmentStatus} onChange={e => set("employmentStatus", e.target.value)} className={inputCls}>
                          {["employed","unemployed","freelancing","student"].map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase()+s.slice(1)}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">Notice period (days)</label>
                        <input type="number" value={profile.noticePeriodDays} onChange={e => set("noticePeriodDays", e.target.value)} placeholder="30" className={inputCls} />
                      </div>
                    </div>
                  </div>
                )}

                {/* ── EXPERIENCE ── */}
                {activeSection === "experience" && (
                  <div className="space-y-4">
                    {profile.experiences.map((exp, i) => (
                      <div key={i} className="border border-slate-200 rounded-xl p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Experience {i + 1}</span>
                          {profile.experiences.length > 1 && (
                            <button onClick={() => set("experiences", profile.experiences.filter((_, idx) => idx !== i))} className="text-slate-400 hover:text-red-500"><Trash2 size={14} /></button>
                          )}
                        </div>
                        <div className="grid sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">Job title</label>
                            <input type="text" value={exp.jobTitle} onChange={e => setExp(i, "jobTitle", e.target.value)} placeholder="Software Engineer" className={smallInputCls} />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">Company</label>
                            <input type="text" value={exp.companyName} onChange={e => setExp(i, "companyName", e.target.value)} placeholder="Infosys" className={smallInputCls} />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">Employment type</label>
                            <select value={exp.employmentType} onChange={e => setExp(i, "employmentType", e.target.value)} className={smallInputCls}>
                              {["Full-time","Part-time","Contract","Internship","Freelance"].map(t => <option key={t}>{t}</option>)}
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">Location</label>
                            <input type="text" value={exp.location} onChange={e => setExp(i, "location", e.target.value)} placeholder="Bengaluru, India" className={smallInputCls} />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">Start year</label>
                            <input type="number" value={exp.startYear} onChange={e => setExp(i, "startYear", e.target.value)} placeholder="2021" className={smallInputCls} />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">End year</label>
                            <input type="number" value={exp.endYear} onChange={e => setExp(i, "endYear", e.target.value)} placeholder="2023" disabled={exp.isCurrent} className={`${smallInputCls} disabled:bg-slate-50 disabled:text-slate-400`} />
                          </div>
                        </div>
                        <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                          <input type="checkbox" checked={exp.isCurrent} onChange={e => setExp(i, "isCurrent", e.target.checked)} className="w-3.5 h-3.5 rounded border-slate-300 text-blue-600" />
                          Currently working here
                        </label>
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1">Key responsibilities <span className="text-slate-400 font-normal">(one per line)</span></label>
                          <textarea rows={4} value={exp.responsibilities.join("\n")}
                            onChange={e => setExp(i, "responsibilities", e.target.value.split("\n"))}
                            placeholder={"Built REST APIs handling 500K daily requests\nLed migration to React, reducing load time by 35%"}
                            className={`${smallInputCls} resize-none`} />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1">Technologies <span className="text-slate-400 font-normal">(comma separated)</span></label>
                          <input type="text" value={exp.technologies.join(", ")}
                            onChange={e => setExp(i, "technologies", e.target.value.split(",").map(s => s.trim()).filter(Boolean))}
                            placeholder="React, Node.js, PostgreSQL, AWS" className={smallInputCls} />
                        </div>
                      </div>
                    ))}
                    <button onClick={() => set("experiences", [...profile.experiences, { jobTitle: "", companyName: "", employmentType: "Full-time", location: "", startYear: "", endYear: "", isCurrent: false, responsibilities: [], technologies: [] }])}
                      className="w-full flex items-center justify-center gap-2 py-3 border border-dashed border-slate-300 rounded-xl text-sm text-slate-500 hover:border-blue-400 hover:text-blue-600 hover:bg-blue-50 transition-all">
                      <Plus size={15} /> Add another experience
                    </button>
                  </div>
                )}

                {/* ── EDUCATION ── */}
                {activeSection === "education" && (
                  <div className="space-y-4">
                    {profile.education.map((edu, i) => (
                      <div key={i} className="border border-slate-200 rounded-xl p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Education {i + 1}</span>
                          {profile.education.length > 1 && (
                            <button onClick={() => set("education", profile.education.filter((_, idx) => idx !== i))} className="text-slate-400 hover:text-red-500"><Trash2 size={14} /></button>
                          )}
                        </div>
                        <div className="grid sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">Degree</label>
                            <select value={edu.degree} onChange={e => setEdu(i, "degree", e.target.value)} className={smallInputCls}>
                              {["B.Tech","B.E.","B.Sc","M.Tech","MBA","MCA","PhD","Diploma","Other"].map(d => <option key={d}>{d}</option>)}
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">Field of study</label>
                            <input type="text" value={edu.fieldOfStudy} onChange={e => setEdu(i, "fieldOfStudy", e.target.value)} placeholder="Computer Science" className={smallInputCls} />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">Institution</label>
                            <input type="text" value={edu.institution} onChange={e => setEdu(i, "institution", e.target.value)} placeholder="IIT Bombay" className={smallInputCls} />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">Graduation year</label>
                            <input type="number" value={edu.endYear} onChange={e => setEdu(i, "endYear", e.target.value)} placeholder="2022" className={smallInputCls} />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="block text-xs font-semibold text-slate-600 mb-1">CGPA / Grade</label>
                            <input type="text" value={edu.grade} onChange={e => setEdu(i, "grade", e.target.value)} placeholder="8.5 / 10" className={smallInputCls} />
                          </div>
                        </div>
                      </div>
                    ))}
                    <button onClick={() => set("education", [...profile.education, { degree: "B.Tech", fieldOfStudy: "", institution: "", endYear: "", grade: "" }])}
                      className="w-full flex items-center justify-center gap-2 py-3 border border-dashed border-slate-300 rounded-xl text-sm text-slate-500 hover:border-blue-400 hover:text-blue-600 hover:bg-blue-50 transition-all">
                      <Plus size={15} /> Add another education
                    </button>
                  </div>
                )}

                {/* ── SKILLS ── */}
                {activeSection === "skills" && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap gap-2 p-3 border border-slate-200 rounded-xl min-h-[60px]">
                      {profile.skills.map(s => (
                        <span key={s} className="flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-200">
                          {s}
                          <button onClick={() => set("skills", profile.skills.filter(sk => sk !== s))} className="text-blue-400 hover:text-blue-700">×</button>
                        </span>
                      ))}
                      {profile.skills.length === 0 && <span className="text-xs text-slate-400">Type a skill and press Enter...</span>}
                    </div>
                    <div className="flex gap-2">
                      <input value={skillInput} onChange={e => setSkillInput(e.target.value)}
                        onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addSkill(); } }}
                        placeholder="e.g. Python, React, Docker..." className={`${inputCls} flex-1`} />
                      <button onClick={addSkill} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors">Add</button>
                    </div>
                  </div>
                )}

                {/* ── PROJECTS ── */}
                {activeSection === "projects" && (
                  <div className="space-y-4">
                    {profile.projects.map((proj, i) => (
                      <div key={i} className="border border-slate-200 rounded-xl p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Project {i + 1}</span>
                          <button onClick={() => set("projects", profile.projects.filter((_, idx) => idx !== i))} className="text-slate-400 hover:text-red-500"><Trash2 size={14} /></button>
                        </div>
                        <div className="grid sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">Project title</label>
                            <input type="text" value={proj.title} onChange={e => setProj(i, "title", e.target.value)} placeholder="E-commerce Platform" className={smallInputCls} />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">Type</label>
                            <select value={proj.projectType} onChange={e => setProj(i, "projectType", e.target.value)} className={smallInputCls}>
                              {["personal","academic","opensource","professional"].map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase()+t.slice(1)}</option>)}
                            </select>
                          </div>
                          <div className="sm:col-span-2">
                            <label className="block text-xs font-semibold text-slate-600 mb-1">Description</label>
                            <textarea rows={3} value={proj.description} onChange={e => setProj(i, "description", e.target.value)} placeholder="Brief description..." className={`${smallInputCls} resize-none`} />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">Technologies <span className="text-slate-400 font-normal">(comma separated)</span></label>
                            <input type="text" value={proj.technologies.join(", ")} onChange={e => setProj(i, "technologies", e.target.value.split(",").map(s => s.trim()).filter(Boolean))} placeholder="React, Node.js..." className={smallInputCls} />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">GitHub URL</label>
                            <input type="url" value={proj.githubUrl} onChange={e => setProj(i, "githubUrl", e.target.value)} placeholder="github.com/user/repo" className={smallInputCls} />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="block text-xs font-semibold text-slate-600 mb-1">Live URL</label>
                            <input type="url" value={proj.projectUrl} onChange={e => setProj(i, "projectUrl", e.target.value)} placeholder="https://myproject.com" className={smallInputCls} />
                          </div>
                        </div>
                      </div>
                    ))}
                    <button onClick={() => set("projects", [...profile.projects, { title: "", projectType: "personal", description: "", technologies: [], projectUrl: "", githubUrl: "" }])}
                      className="w-full flex items-center justify-center gap-2 py-3 border border-dashed border-slate-300 rounded-xl text-sm text-slate-500 hover:border-blue-400 hover:text-blue-600 hover:bg-blue-50 transition-all">
                      <Plus size={15} /> Add a project
                    </button>
                  </div>
                )}

                {/* ── CERTIFICATIONS ── */}
                {activeSection === "certifications" && (
                  <div className="space-y-4">
                    {profile.certifications.map((cert, i) => (
                      <div key={i} className="border border-slate-200 rounded-xl p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Certification {i + 1}</span>
                          <button onClick={() => set("certifications", profile.certifications.filter((_, idx) => idx !== i))} className="text-slate-400 hover:text-red-500"><Trash2 size={14} /></button>
                        </div>
                        <div className="grid sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">Certification name</label>
                            <input type="text" value={cert.name} onChange={e => setCert(i, "name", e.target.value)} placeholder="AWS Solutions Architect" className={smallInputCls} />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">Issuing organisation</label>
                            <input type="text" value={cert.issuer} onChange={e => setCert(i, "issuer", e.target.value)} placeholder="Amazon Web Services" className={smallInputCls} />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="block text-xs font-semibold text-slate-600 mb-1">Credential URL</label>
                            <input type="url" value={cert.credentialUrl} onChange={e => setCert(i, "credentialUrl", e.target.value)} placeholder="https://..." className={smallInputCls} />
                          </div>
                        </div>
                      </div>
                    ))}
                    <button onClick={() => set("certifications", [...profile.certifications, { name: "", issuer: "", credentialUrl: "" }])}
                      className="w-full flex items-center justify-center gap-2 py-3 border border-dashed border-slate-300 rounded-xl text-sm text-slate-500 hover:border-blue-400 hover:text-blue-600 hover:bg-blue-50 transition-all">
                      <Plus size={15} /> Add a certification
                    </button>
                  </div>
                )}

                {/* ── PREFERENCES ── */}
                {activeSection === "preferences" && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">Target job titles <span className="text-slate-400 font-normal">(comma separated)</span></label>
                      <input type="text" value={profile.targetTitles} onChange={e => set("targetTitles", e.target.value)}
                        placeholder="Senior Engineer, Tech Lead, Staff Engineer" className={inputCls} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">Target companies <span className="text-slate-400 font-normal">(comma separated)</span></label>
                      <input type="text" value={profile.targetCompanies} onChange={e => set("targetCompanies", e.target.value)}
                        placeholder="Razorpay, Flipkart, Stripe" className={inputCls} />
                    </div>
                  </div>
                )}

              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
