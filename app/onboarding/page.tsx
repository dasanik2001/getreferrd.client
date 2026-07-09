"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, ArrowLeft, CheckCircle, Plus, Trash2, Loader2 } from "lucide-react";

type Step = 1 | 2 | 3 | 4;

const steps = [
  { num: 1, label: "Basic Info" },
  { num: 2, label: "Work Experience" },
  { num: 3, label: "Skills & Education" },
  { num: 4, label: "Finish" },
];

// ── Types matching Profile model ──────────────────────────────
interface Experience {
  jobTitle: string;
  companyName: string;
  employmentType: string;
  location: string;
  startYear: string;
  endYear: string;
  isCurrent: boolean;
  responsibilities: string;
  technologies: string;
}

interface Education {
  degree: string;
  fieldOfStudy: string;
  institution: string;
  endYear: string;
  grade: string;
}

interface ProfileForm {
  // Step 1
  headline: string;
  phone: string;
  linkedinUrl: string;
  githubUrl: string;
  city: string;
  employmentStatus: string;
  currentCtcLpa: string;
  expectedCtcLpa: string;
  noticePeriodDays: string;
  openToRelocation: boolean;
  workModePref: string;
  // Step 2
  experiences: Experience[];
  // Step 3
  skills: string[];
  education: Education[];
  targetTitles: string;
}

const defaultExperience = (): Experience => ({
  jobTitle: "", companyName: "", employmentType: "Full-time",
  location: "", startYear: "", endYear: "", isCurrent: false,
  responsibilities: "", technologies: "",
});

const defaultEducation = (): Education => ({
  degree: "B.Tech", fieldOfStudy: "", institution: "", endYear: "", grade: "",
});

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>(1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState<ProfileForm>({
    headline: "", phone: "", linkedinUrl: "", githubUrl: "",
    city: "Bengaluru", employmentStatus: "Employed",
    currentCtcLpa: "", expectedCtcLpa: "", noticePeriodDays: "",
    openToRelocation: false, workModePref: "hybrid",
    experiences: [defaultExperience()],
    skills: [],
    education: [defaultEducation()],
    targetTitles: "",
  });

  const [skillInput, setSkillInput] = useState("");

  function setField<K extends keyof ProfileForm>(key: K, value: ProfileForm[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function setExp(index: number, key: keyof Experience, value: string | boolean) {
    setForm((f) => {
      const exps = [...f.experiences];
      exps[index] = { ...exps[index], [key]: value };
      return { ...f, experiences: exps };
    });
  }

  function setEdu(index: number, key: keyof Education, value: string) {
    setForm((f) => {
      const edu = [...f.education];
      edu[index] = { ...edu[index], [key]: value };
      return { ...f, education: edu };
    });
  }

  function addSkill() {
    const s = skillInput.trim();
    if (s && !form.skills.includes(s)) {
      setField("skills", [...form.skills, s]);
      setSkillInput("");
    }
  }

  async function saveProfile() {
    setSaving(true);
    setError("");
    try {
      const payload = {
        headline: form.headline,
        phone: form.phone,
        linkedinUrl: form.linkedinUrl,
        githubUrl: form.githubUrl,
        city: form.city,
        employmentStatus: form.employmentStatus.toLowerCase(),
        workModePref: form.workModePref,
        openToRelocation: form.openToRelocation,
        currentCtcLpa: form.currentCtcLpa ? parseFloat(form.currentCtcLpa) : undefined,
        expectedCtcLpa: form.expectedCtcLpa ? parseFloat(form.expectedCtcLpa) : undefined,
        noticePeriodDays: form.noticePeriodDays ? parseInt(form.noticePeriodDays) : undefined,
        experiences: form.experiences
          .filter((e) => e.jobTitle && e.companyName)
          .map((e) => ({
            jobTitle: e.jobTitle,
            companyName: e.companyName,
            employmentType: e.employmentType,
            location: e.location,
            startYear: e.startYear ? parseInt(e.startYear) : undefined,
            endYear: e.isCurrent ? undefined : (e.endYear ? parseInt(e.endYear) : undefined),
            isCurrent: e.isCurrent,
            responsibilities: e.responsibilities.split("\n").map((s) => s.trim()).filter(Boolean),
            technologies: e.technologies.split(",").map((s) => s.trim()).filter(Boolean),
          })),
        education: form.education
          .filter((e) => e.institution && e.degree)
          .map((e) => ({
            degree: e.degree,
            fieldOfStudy: e.fieldOfStudy,
            institution: e.institution,
            endYear: e.endYear ? parseInt(e.endYear) : undefined,
            grade: e.grade,
          })),
        skills: form.skills,
        targetTitles: form.targetTitles.split(",").map((s) => s.trim()).filter(Boolean),
      };

      const res = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error("Failed to save profile");
      router.push("/sign-in");
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  function next() { if (step < 4) setStep((step + 1) as Step); }
  function back() { if (step > 1) setStep((step - 1) as Step); }

  const inputCls = "w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all";
  const labelCls = "block text-xs font-semibold text-slate-700 mb-1.5";

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Top bar */}
      <div className="border-b border-slate-100 bg-white px-4 py-4">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <span className="font-bold text-slate-900">Get<span className="text-blue-600">Referrd</span></span>
          <button onClick={() => router.push("/sign-in")} className="text-xs text-slate-400 hover:text-slate-600">
            Skip for now →
          </button>
        </div>
      </div>

      <div className="flex-1 max-w-2xl mx-auto w-full px-4 py-8">
        {/* Stepper */}
        <div className="flex items-center gap-0 mb-8">
          {steps.map((s, i) => (
            <div key={s.num} className="flex items-center flex-1">
              <div className="flex flex-col items-center">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all ${step > s.num ? "bg-emerald-500 text-white" : step === s.num ? "bg-blue-600 text-white ring-4 ring-blue-100" : "bg-slate-200 text-slate-500"}`}>
                  {step > s.num ? "✓" : s.num}
                </div>
                <span className={`text-[10px] mt-1 font-medium ${step === s.num ? "text-blue-600" : "text-slate-400"}`}>{s.label}</span>
              </div>
              {i < steps.length - 1 && (
                <div className={`flex-1 h-0.5 mx-2 mb-4 rounded-full transition-all ${step > s.num ? "bg-emerald-400" : "bg-slate-200"}`} />
              )}
            </div>
          ))}
        </div>

        {/* Form card */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6" key={step}>

          {/* ── STEP 1: Basic Info ── */}
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Let's build your career profile</h2>
                <p className="text-slate-500 text-sm mt-1">Takes about 10 minutes. You can always edit later.</p>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className={labelCls}>Headline * <span className="text-slate-400 font-normal">(120 chars)</span></label>
                  <input type="text" maxLength={120} value={form.headline} onChange={(e) => setField("headline", e.target.value)}
                    placeholder="Full Stack Engineer | 3 yrs | React + Node.js" className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Phone number</label>
                  <input type="tel" value={form.phone} onChange={(e) => setField("phone", e.target.value)}
                    placeholder="+91 98765 43210" className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>LinkedIn URL</label>
                  <input type="url" value={form.linkedinUrl} onChange={(e) => setField("linkedinUrl", e.target.value)}
                    placeholder="linkedin.com/in/yourname" className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>GitHub URL</label>
                  <input type="url" value={form.githubUrl} onChange={(e) => setField("githubUrl", e.target.value)}
                    placeholder="github.com/yourhandle" className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Current city *</label>
                  <select value={form.city} onChange={(e) => setField("city", e.target.value)} className={inputCls}>
                    {["Bengaluru", "Hyderabad", "Pune", "Mumbai", "Delhi NCR", "Chennai", "Kolkata", "Ahmedabad", "Other"].map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Employment status *</label>
                  <select value={form.employmentStatus} onChange={(e) => setField("employmentStatus", e.target.value)} className={inputCls}>
                    {["Employed", "Unemployed", "Freelancing", "Student"].map((s) => <option key={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Work mode preference</label>
                  <select value={form.workModePref} onChange={(e) => setField("workModePref", e.target.value)} className={inputCls}>
                    {["onsite", "hybrid", "remote", "flexible"].map((m) => <option key={m} value={m}>{m.charAt(0).toUpperCase() + m.slice(1)}</option>)}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Notice period (days)</label>
                  <input type="number" value={form.noticePeriodDays} onChange={(e) => setField("noticePeriodDays", e.target.value)}
                    placeholder="30" className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Current CTC (LPA)</label>
                  <input type="number" value={form.currentCtcLpa} onChange={(e) => setField("currentCtcLpa", e.target.value)}
                    placeholder="12.5" step="0.5" className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Expected CTC (LPA)</label>
                  <input type="number" value={form.expectedCtcLpa} onChange={(e) => setField("expectedCtcLpa", e.target.value)}
                    placeholder="18" step="0.5" className={inputCls} />
                </div>
              </div>
              <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input type="checkbox" checked={form.openToRelocation} onChange={(e) => setField("openToRelocation", e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500" />
                Open to relocation
              </label>
            </div>
          )}

          {/* ── STEP 2: Work Experience ── */}
          {step === 2 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Work Experience</h2>
                <p className="text-slate-500 text-sm mt-1">Add your most recent roles first. Include impact metrics where possible.</p>
              </div>
              {form.experiences.map((exp, i) => (
                <div key={i} className="border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Experience {i + 1}</span>
                    {form.experiences.length > 1 && (
                      <button onClick={() => setField("experiences", form.experiences.filter((_, idx) => idx !== i))} className="text-slate-400 hover:text-red-500">
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Job title *</label>
                      <input type="text" value={exp.jobTitle} onChange={(e) => setExp(i, "jobTitle", e.target.value)}
                        placeholder="Software Engineer" className={inputCls} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Company *</label>
                      <input type="text" value={exp.companyName} onChange={(e) => setExp(i, "companyName", e.target.value)}
                        placeholder="Infosys" className={inputCls} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Employment type</label>
                      <select value={exp.employmentType} onChange={(e) => setExp(i, "employmentType", e.target.value)} className={inputCls}>
                        {["Full-time", "Internship", "Contract", "Freelance", "Part-time"].map((t) => <option key={t}>{t}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Location</label>
                      <input type="text" value={exp.location} onChange={(e) => setExp(i, "location", e.target.value)}
                        placeholder="Bengaluru, India" className={inputCls} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Start year *</label>
                      <input type="number" value={exp.startYear} onChange={(e) => setExp(i, "startYear", e.target.value)}
                        placeholder="2021" className={inputCls} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">End year</label>
                      <input type="number" value={exp.endYear} onChange={(e) => setExp(i, "endYear", e.target.value)}
                        placeholder="2023" disabled={exp.isCurrent} className={`${inputCls} disabled:bg-slate-50 disabled:text-slate-400`} />
                    </div>
                  </div>
                  <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                    <input type="checkbox" checked={exp.isCurrent} onChange={(e) => setExp(i, "isCurrent", e.target.checked)}
                      className="w-3.5 h-3.5 rounded border-slate-300 text-blue-600" />
                    Currently working here
                  </label>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Key responsibilities <span className="text-slate-400 font-normal">(one per line)</span></label>
                    <textarea rows={4} value={exp.responsibilities} onChange={(e) => setExp(i, "responsibilities", e.target.value)}
                      placeholder={"Built REST APIs handling 500K daily requests\nLed migration to React, reducing load time by 35%"}
                      className={`${inputCls} resize-none`} />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Technologies used <span className="text-slate-400 font-normal">(comma separated)</span></label>
                    <input type="text" value={exp.technologies} onChange={(e) => setExp(i, "technologies", e.target.value)}
                      placeholder="React, Node.js, PostgreSQL, AWS" className={inputCls} />
                  </div>
                </div>
              ))}
              <button
                onClick={() => setField("experiences", [...form.experiences, defaultExperience()])}
                className="w-full flex items-center justify-center gap-2 py-3 border border-dashed border-slate-300 rounded-xl text-sm text-slate-500 hover:border-blue-400 hover:text-blue-600 transition-all"
              >
                <Plus size={15} /> Add another experience
              </button>
            </div>
          )}

          {/* ── STEP 3: Skills & Education ── */}
          {step === 3 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Skills & Education</h2>
                <p className="text-slate-500 text-sm mt-1">These feed directly into the keyword matching engine.</p>
              </div>

              {/* Skills */}
              <div>
                <label className={labelCls}>Technical skills *</label>
                <div className="flex flex-wrap gap-2 p-3 border border-slate-200 rounded-xl min-h-[52px] mb-2">
                  {form.skills.map((s) => (
                    <span key={s} className="flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-200">
                      {s}
                      <button onClick={() => setField("skills", form.skills.filter((x) => x !== s))} className="text-blue-400 hover:text-blue-700 ml-0.5">×</button>
                    </span>
                  ))}
                  {form.skills.length === 0 && <span className="text-xs text-slate-400">Type a skill and press Enter...</span>}
                </div>
                <div className="flex gap-2">
                  <input value={skillInput} onChange={(e) => setSkillInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addSkill(); } }}
                    placeholder="e.g. Python, React, Docker..." className={`${inputCls} flex-1`} />
                  <button onClick={addSkill} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors">Add</button>
                </div>
              </div>

              {/* Education */}
              {form.education.map((edu, i) => (
                <div key={i} className="border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Education {i + 1}</span>
                    {form.education.length > 1 && (
                      <button onClick={() => setField("education", form.education.filter((_, idx) => idx !== i))} className="text-slate-400 hover:text-red-500">
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Degree *</label>
                      <select value={edu.degree} onChange={(e) => setEdu(i, "degree", e.target.value)} className={inputCls}>
                        {["B.Tech", "B.E.", "B.Sc", "M.Tech", "MBA", "MCA", "PhD", "Diploma", "Other"].map((d) => <option key={d}>{d}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Field of study *</label>
                      <input type="text" value={edu.fieldOfStudy} onChange={(e) => setEdu(i, "fieldOfStudy", e.target.value)}
                        placeholder="Computer Science" className={inputCls} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Institution *</label>
                      <input type="text" value={edu.institution} onChange={(e) => setEdu(i, "institution", e.target.value)}
                        placeholder="IIT Bombay" className={inputCls} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Graduation year</label>
                      <input type="number" value={edu.endYear} onChange={(e) => setEdu(i, "endYear", e.target.value)}
                        placeholder="2022" className={inputCls} />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Grade / CGPA</label>
                      <input type="text" value={edu.grade} onChange={(e) => setEdu(i, "grade", e.target.value)}
                        placeholder="8.4 / 10" className={inputCls} />
                    </div>
                  </div>
                </div>
              ))}
              <button
                onClick={() => setField("education", [...form.education, defaultEducation()])}
                className="w-full flex items-center justify-center gap-2 py-3 border border-dashed border-slate-300 rounded-xl text-sm text-slate-500 hover:border-blue-400 hover:text-blue-600 transition-all"
              >
                <Plus size={15} /> Add another education
              </button>

              {/* Target titles */}
              <div>
                <label className={labelCls}>Target job titles <span className="text-slate-400 font-normal">(comma separated)</span></label>
                <input type="text" value={form.targetTitles} onChange={(e) => setField("targetTitles", e.target.value)}
                  placeholder="Backend Engineer, SDE-2, Full Stack Developer" className={inputCls} />
              </div>
            </div>
          )}

          {/* ── STEP 4: Finish ── */}
          {step === 4 && (
            <div className="space-y-5 text-center py-4">
              <div className="w-16 h-16 rounded-2xl bg-emerald-50 flex items-center justify-center mx-auto">
                <CheckCircle size={32} className="text-emerald-500" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900">You're all set!</h2>
                <p className="text-slate-500 text-sm mt-2 max-w-sm mx-auto">
                  Your profile is ready. Click below to save and then sign in to start tailoring resumes.
                </p>
              </div>
              {error && (
                <div className="px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-600 text-left">{error}</div>
              )}
              <div className="pt-2 space-y-3">
                <button
                  onClick={saveProfile}
                  disabled={saving}
                  className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white py-3 rounded-xl font-semibold text-sm hover:bg-blue-700 transition-colors disabled:opacity-60"
                >
                  {saving ? <><Loader2 size={15} className="animate-spin" /> Saving profile...</> : <>Save & go to sign in <ArrowRight size={15} /></>}
                </button>
                <button onClick={() => router.push("/sign-in")} className="w-full text-sm text-slate-400 hover:text-slate-600">
                  Skip and sign in without saving
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Navigation */}
        {step < 4 && (
          <div className="flex items-center justify-between mt-5">
            <button onClick={back} disabled={step === 1}
              className="flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed">
              <ArrowLeft size={15} /> Back
            </button>
            <button onClick={next}
              className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-blue-700 transition-colors">
              Continue <ArrowRight size={15} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
