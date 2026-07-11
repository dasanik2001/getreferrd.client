import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { ArrowRight, CheckCircle, Zap, Target, FileText, Star, TrendingUp, Users } from "lucide-react";

const companies = ["Google", "Microsoft", "Amazon", "Stripe", "Razorpay", "Flipkart", "CRED", "Meesho"];

const steps = [
  {
    num: "01",
    icon: <FileText size={20} className="text-blue-600" />,
    title: "Paste a job URL",
    desc: "Drop any job link — LinkedIn, Naukri, Greenhouse, Lever, Workday. We extract everything.",
  },
  {
    num: "02",
    icon: <Zap size={20} className="text-blue-600" />,
    title: "AI tailors your resume",
    desc: "Our AI rewrites your bullet points, reorders skills, and adjusts your headline — all anchored to the JD.",
  },
  {
    num: "03",
    icon: <Target size={20} className="text-blue-600" />,
    title: "Check your ATS score",
    desc: "See keywords matched, gaps to fix, and a match score before you apply.",
  },
  {
    num: "04",
    icon: <CheckCircle size={20} className="text-blue-600" />,
    title: "Download & apply",
    desc: "Get a clean, ATS-safe PDF in under 2 minutes. No tables, no columns, no ATS failures.",
  },
];

const testimonials = [
  {
    name: "Priya M.",
    role: "SWE @ Razorpay",
    text: "I was applying to 30 companies with the same resume. After using GetReferrd, my callback rate went from 5% to 28% in two weeks.",
    score: 89,
  },
  {
    name: "Rahul K.",
    role: "PM @ Meesho",
    text: "The AI rewrote my experience bullets in a way that actually matched the JD's language. Got 3 interviews in my first week.",
    score: 82,
  },
  {
    name: "Sneha D.",
    role: "Data Analyst @ CRED",
    text: "As an IT services-to-product transition, I didn't know how to reframe my experience. This tool did it for me — in 90 seconds.",
    score: 91,
  },
];

const features = [
  "ATS keyword matching",
  "Bullet point rewriting",
  "Skills prioritisation",
  "Match score (0–100)",
  "Clean PDF export",
  "Resume version history",
  "JD scraping from any URL",
  "Missing keyword alerts",
];

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-blue-50/60 to-white pt-20 pb-28">
        {/* Background blobs */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[500px] bg-blue-100/40 rounded-full blur-3xl -z-10" />

        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-16">

            {/* ── Left: text + CTA ── */}
            <div className="flex-1 text-center lg:text-left">
              {/* Social proof pill */}
              <div className="inline-flex items-center gap-2 bg-white border border-slate-200 rounded-full px-4 py-1.5 mb-8 shadow-sm">
                <div className="flex -space-x-1.5">
                  {["A", "B", "C"].map((l) => (
                    <div key={l} className="w-5 h-5 rounded-full bg-blue-600 border-2 border-white flex items-center justify-center text-[8px] text-white font-bold">
                      {l}
                    </div>
                  ))}
                </div>
                <span className="text-xs font-medium text-slate-700">
                  <span className="text-blue-600 font-bold">1,200+</span> resumes tailored this month
                </span>
              </div>

              <h1 className="text-5xl sm:text-6xl font-extrabold text-slate-900 leading-[1.1] tracking-tight mb-6">
                Your resume, tailored to every{" "}
                <span className="text-gradient">job description.</span>
              </h1>
              <p className="text-xl text-slate-500 mb-10 leading-relaxed">
                Paste a job link. Our AI rewrites your resume to match that specific JD — keywords, bullet points, structure —
                so you get past ATS filters and land interviews faster.
              </p>

              <div className="flex flex-col sm:flex-row items-center lg:items-start justify-center lg:justify-start gap-3 mb-6">
                <Link
                  href="/sign-up"
                  className="flex items-center gap-2 bg-blue-600 text-white px-6 py-3.5 rounded-xl font-semibold text-base hover:bg-blue-700 transition-all hover:-translate-y-0.5 shadow-lg shadow-blue-200"
                >
                  Tailor your resume — it's free
                  <ArrowRight size={16} />
                </Link>
                <Link
                  href="#how-it-works"
                  className="flex items-center gap-2 text-slate-700 px-6 py-3.5 rounded-xl font-semibold text-base border border-slate-200 hover:border-blue-200 hover:bg-blue-50 transition-all"
                >
                  See how it works
                </Link>
              </div>

              <p className="text-xs text-slate-400">Free to start · No credit card · 12–15 tailored resumes/month</p>
            </div>

            {/* ── Right: preview card ── */}
            <div className="flex-1 w-full max-w-md lg:max-w-none">
              <div className="bg-white rounded-2xl border border-slate-200 shadow-xl shadow-slate-100 p-5">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-3 h-3 rounded-full bg-red-400" />
                  <div className="w-3 h-3 rounded-full bg-amber-400" />
                  <div className="w-3 h-3 rounded-full bg-emerald-400" />
                  <span className="ml-2 text-xs text-slate-400 font-mono">resume-preview.html</span>
                </div>
                <div className="space-y-3">
                  {[
                    { label: "Senior Backend Engineer @ Razorpay", score: 87, color: "emerald" },
                    { label: "Product Manager @ Stripe", score: 72, color: "amber" },
                    { label: "Software Engineer @ Google", score: 91, color: "emerald" },
                  ].map((item) => (
                    <div key={item.label} className="flex items-center justify-between py-2.5 border-b border-slate-100 last:border-0">
                      <span className="text-sm font-medium text-slate-700">{item.label}</span>
                      <span className={`text-sm font-bold ${item.color === "emerald" ? "text-emerald-600" : "text-amber-600"}`}>
                        {item.score}% match
                      </span>
                    </div>
                  ))}
                </div>
                {/* Mini resume snippet below */}
                <div className="mt-4 pt-4 border-t border-slate-100 space-y-2">
                  <div className="h-2.5 w-1/2 bg-slate-200 rounded-full" />
                  <div className="h-2 w-full bg-slate-100 rounded-full" />
                  <div className="h-2 w-5/6 bg-slate-100 rounded-full" />
                  <div className="h-2 w-4/6 bg-slate-100 rounded-full" />
                  <div className="mt-3 flex gap-2">
                    <div className="h-5 w-16 bg-blue-100 rounded-md" />
                    <div className="h-5 w-20 bg-emerald-100 rounded-md" />
                    <div className="h-5 w-14 bg-blue-100 rounded-md" />
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* Company logos */}
      <section className="py-10 border-y border-slate-100 bg-slate-50/60">
        <div className="max-w-5xl mx-auto px-4">
          <p className="text-center text-xs font-semibold text-slate-400 uppercase tracking-widest mb-6">
            Candidates tailoring resumes for roles at
          </p>
          <div className="flex flex-wrap justify-center items-center gap-x-8 gap-y-4">
            {companies.map((c) => (
              <span key={c} className="text-sm font-semibold text-slate-400 hover:text-slate-600 transition-colors">
                {c}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="py-20 max-w-6xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-14">
          <h2 className="text-3xl font-bold text-slate-900 mb-3">From job link to tailored PDF in 2 minutes</h2>
          <p className="text-slate-500 max-w-xl mx-auto">
            No more generic resumes. Each application gets its own AI-tailored resume.
          </p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {steps.map((step) => (
            <div key={step.num} className="bg-white border border-slate-200 rounded-2xl p-6 hover:border-blue-200 hover:shadow-md transition-all">
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center">
                  {step.icon}
                </div>
                <span className="text-2xl font-extrabold text-slate-100">{step.num}</span>
              </div>
              <h3 className="font-semibold text-slate-900 mb-2">{step.title}</h3>
              <p className="text-sm text-slate-500 leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features grid */}
      <section className="py-16 bg-slate-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl font-bold text-slate-900 mb-4">
                Everything you need to get past ATS — nothing you don't.
              </h2>
              <p className="text-slate-500 mb-8 leading-relaxed">
                Built specifically for the Indian job market. Understands the language of Naukri, LinkedIn, and product company JDs.
              </p>
              <div className="grid grid-cols-2 gap-3">
                {features.map((f) => (
                  <div key={f} className="flex items-center gap-2 text-sm text-slate-700">
                    <CheckCircle size={15} className="text-emerald-500 shrink-0" />
                    {f}
                  </div>
                ))}
              </div>
            </div>
            {/* Stats */}
            <div className="grid grid-cols-2 gap-4">
              {[
                { icon: <TrendingUp size={20} />, label: "Interview callback improvement", value: "28.5%", sub: "average uplift reported" },
                { icon: <Zap size={20} />, label: "Time to tailored resume", value: "< 2 min", sub: "from paste to PDF" },
                { icon: <Target size={20} />, label: "ATS match score tracked", value: "0–100", sub: "per job description" },
                { icon: <Users size={20} />, label: "Resumes delivered", value: "14,200+", sub: "and counting" },
              ].map((s) => (
                <div key={s.label} className="bg-white rounded-2xl border border-slate-200 p-5">
                  <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center mb-3">
                    {s.icon}
                  </div>
                  <p className="text-2xl font-extrabold text-slate-900 mb-0.5">{s.value}</p>
                  <p className="text-xs text-slate-500">{s.sub}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 max-w-6xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-slate-900 mb-3">Candidates who got the interview</h2>
          <p className="text-slate-500">Real stories from real job seekers.</p>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {testimonials.map((t) => (
            <div key={t.name} className="bg-white border border-slate-200 rounded-2xl p-6">
              <div className="flex items-center gap-1 mb-4">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} size={13} className="text-amber-400 fill-amber-400" />
                ))}
              </div>
              <p className="text-sm text-slate-600 leading-relaxed mb-4">"{t.text}"</p>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{t.name}</p>
                  <p className="text-xs text-slate-500">{t.role}</p>
                </div>
                <span className="text-sm font-bold text-emerald-600">{t.score}% match</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-16 bg-slate-50">
        <div className="max-w-2xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-bold text-slate-900 mb-3">Simple, honest pricing</h2>
            <p className="text-slate-500">Start free. Use your own API key for unlimited, or pay a small monthly fee for extra tokens.</p>
          </div>

          <div className="grid sm:grid-cols-2 gap-5 mb-8">
            {/* Free */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 flex flex-col">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Free</p>
              <div className="flex items-baseline gap-1 mb-1">
                <span className="text-3xl font-extrabold text-slate-900">₹0</span>
              </div>
              <p className="text-xs text-slate-500 mb-5">First 10+ resumes on us</p>
              <ul className="space-y-2 mb-6 flex-1">
                {["All core features", "AI tailoring + ATS match score", "PDF download", "Resume version history"].map(f => (
                  <li key={f} className="flex items-center gap-2 text-sm text-slate-600">
                    <CheckCircle size={13} className="text-emerald-500 shrink-0" /> {f}
                  </li>
                ))}
              </ul>
              <Link href="/sign-up" className="block text-center py-2.5 rounded-xl text-sm font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors">
                Get started free
              </Link>
            </div>

            {/* Pro token top-up */}
            <div className="rounded-2xl border-2 border-blue-500 bg-blue-600 p-6 flex flex-col relative shadow-xl shadow-blue-200 text-white">
              <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                <span className="bg-blue-500 text-white text-xs font-bold px-3 py-1 rounded-full">Extra tokens</span>
              </div>
              <p className="text-xs font-semibold text-blue-200 uppercase tracking-wide mb-2">Pro top-up</p>
              <div className="flex items-baseline gap-1 mb-1">
                <span className="text-3xl font-extrabold text-white">₹299</span>
                <span className="text-sm text-blue-200">/month</span>
              </div>
              <p className="text-xs text-blue-200 mb-5">+500,000 tokens (~80–100 more tailors)</p>
              <ul className="space-y-2 mb-6 flex-1">
                {["Everything in Free", "500,000 extra tokens/month", "Priority processing", "Email support"].map(f => (
                  <li key={f} className="flex items-center gap-2 text-sm text-blue-100">
                    <CheckCircle size={13} className="text-blue-300 shrink-0" /> {f}
                  </li>
                ))}
              </ul>
              <Link href="/sign-up" className="block text-center py-2.5 rounded-xl text-sm font-semibold bg-white text-blue-600 hover:bg-blue-50 transition-colors">
                Start Pro
              </Link>
            </div>
          </div>

          <p className="text-center text-xs text-slate-400">
            Want unlimited at cost?{" "}
            <Link href="/sign-up" className="text-blue-600 underline">Add your own Anthropic or OpenAI API key</Link>{" "}
            — no platform fee.
          </p>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 max-w-3xl mx-auto px-4 text-center">
        <h2 className="text-4xl font-extrabold text-slate-900 mb-4">
          Stop sending the same resume to every job.
        </h2>
        <p className="text-slate-500 mb-8 text-lg">
          Start tailoring. Your next interview could be one paste away.
        </p>
        <Link
          href="/sign-up"
          className="inline-flex items-center gap-2 bg-blue-600 text-white px-8 py-4 rounded-xl font-semibold text-base hover:bg-blue-700 transition-all hover:-translate-y-0.5 shadow-lg shadow-blue-200"
        >
          Get started — it's free
          <ArrowRight size={16} />
        </Link>
        <p className="text-xs text-slate-400 mt-4">No credit card · 12–15 free resume tailors per month</p>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-100 py-8 mt-auto">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <span className="font-bold text-slate-700">
            Get<span className="text-blue-600">Referrd</span>
          </span>
          <p className="text-xs text-slate-400">© 2026 GetReferrd. Built for Indian job seekers.</p>
          <div className="flex gap-4">
            {["Privacy", "Terms", "Contact"].map((l) => (
              <a key={l} href="#" className="text-xs text-slate-400 hover:text-slate-600">
                {l}
              </a>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}
