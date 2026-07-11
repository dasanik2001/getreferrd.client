"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { ArrowLeft, CheckCircle, Key, Smartphone, Zap, Gift } from "lucide-react";

const options = [
  {
    icon: Gift,
    label: "Free Starter",
    badge: null,
    price: "₹0",
    priceSub: "no credit card",
    headline: "First 10+ resumes on us",
    detail: "Get started without paying anything. Your exact free limit depends on actual AI usage — typically 10–14 resume tailors.",
    features: [
      "All core features included",
      "AI tailoring + ATS match score",
      "PDF download",
      "Resume version history",
      "Job alerts page",
    ],
    cta: "You're already on this",
    ctaHref: "/dashboard",
    ctaStyle: "border border-slate-200 text-slate-500 hover:bg-slate-50",
    current: true,
  },
  {
    icon: Key,
    label: "Bring Your Own Key",
    badge: "Most flexible",
    price: "₹0",
    priceSub: "pay your AI provider directly",
    headline: "Use your own Anthropic or OpenAI key",
    detail: "Link your own API key and use GetReferrd with no platform limits. You pay Anthropic or OpenAI directly at their published rates — typically ₹2–5 per tailor.",
    features: [
      "Unlimited resume tailoring",
      "Anthropic (Claude) key supported",
      "OpenAI (GPT-4o) key supported",
      "No token budget tracking",
      "Same great features, zero markup",
    ],
    cta: "Add your API key",
    ctaHref: "/settings#api-key",
    ctaStyle: "bg-blue-600 text-white hover:bg-blue-700",
    current: false,
  },
  {
    icon: Smartphone,
    label: "Flexy Pay-per-Use",
    badge: "Recommended",
    price: "~₹5",
    priceSub: "per resume tailor",
    headline: "Verify your phone, pay as you go",
    detail: "No subscription. No upfront cost. Verify your phone number and we'll bill you at the end of the month for exactly what you used — nothing more.",
    features: [
      "Unlimited tailoring at ₹5–8/resume",
      "Monthly invoice to your email",
      "Verify phone once, use forever",
      "Usage dashboard in settings",
      "Cancel anytime",
    ],
    cta: "Verify phone & activate",
    ctaHref: "/settings#flexy",
    ctaStyle: "bg-emerald-600 text-white hover:bg-emerald-700",
    current: false,
  },
];

const faqs = [
  {
    q: "How is 'pay per use' billed?",
    a: "We track your actual AI API cost for each resume tailor. At the end of each month, we send you an invoice for the total (typically ₹5–8 per tailor). Payment via UPI or card.",
  },
  {
    q: "Why do you need my phone number for Flexy?",
    a: "Phone verification prevents abuse on the pay-per-use plan. We use a 6-digit OTP sent via SMS — we never store your phone for marketing.",
  },
  {
    q: "What happens after my free resumes run out?",
    a: "You'll see a prompt to either add your own API key (free, unlimited) or activate Flexy pay-per-use. Nothing breaks — you just can't run new tailors until you choose.",
  },
  {
    q: "Which AI model does BYOK use?",
    a: "Anthropic key → Claude Sonnet (same model as the platform). OpenAI key → GPT-4o-mini for JD parsing, GPT-4o for resume tailoring.",
  },
  {
    q: "Is my API key stored securely?",
    a: "Yes. Keys are stored encrypted and never returned in full (we only show the last 4 characters). Keys are only used to call your AI provider on your behalf.",
  },
];

export default function UpgradePage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar authenticated />
      <div className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 py-8">
        <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 mb-6">
          <ArrowLeft size={14} /> Back to dashboard
        </Link>

        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-1.5 bg-blue-50 text-blue-700 text-xs font-semibold px-3 py-1.5 rounded-full mb-4">
            <Zap size={12} /> No subscriptions. No lock-in.
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 mb-3">Simple, honest pricing</h1>
          <p className="text-slate-500 max-w-lg mx-auto">
            Start free. When your free resumes run out, choose how you want to continue — bring your own AI key or pay a few rupees per tailor.
          </p>
        </div>

        {/* Options */}
        <div className="grid md:grid-cols-3 gap-5 mb-14">
          {options.map((opt) => {
            const Icon = opt.icon;
            return (
              <div
                key={opt.label}
                className={`rounded-2xl border p-6 flex flex-col relative bg-white ${
                  opt.badge === "Recommended"
                    ? "border-emerald-400 shadow-lg shadow-emerald-100"
                    : opt.badge === "Most flexible"
                    ? "border-blue-300 shadow-md shadow-blue-100"
                    : "border-slate-200"
                }`}
              >
                {opt.badge && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <span className={`text-xs font-bold px-3 py-1 rounded-full shadow text-white ${opt.badge === "Recommended" ? "bg-emerald-500" : "bg-blue-500"}`}>
                      {opt.badge}
                    </span>
                  </div>
                )}

                <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 ${opt.badge === "Recommended" ? "bg-emerald-50" : opt.badge === "Most flexible" ? "bg-blue-50" : "bg-slate-100"}`}>
                  <Icon size={20} className={opt.badge === "Recommended" ? "text-emerald-600" : opt.badge === "Most flexible" ? "text-blue-600" : "text-slate-500"} />
                </div>

                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">{opt.label}</p>
                <div className="flex items-baseline gap-1 mb-1">
                  <span className="text-3xl font-extrabold text-slate-900">{opt.price}</span>
                  <span className="text-xs text-slate-400">{opt.priceSub}</span>
                </div>
                <p className="text-sm font-semibold text-slate-800 mb-1">{opt.headline}</p>
                <p className="text-xs text-slate-500 leading-relaxed mb-4">{opt.detail}</p>

                <ul className="flex-1 space-y-2 mb-6">
                  {opt.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm text-slate-600">
                      <CheckCircle size={13} className="shrink-0 mt-0.5 text-emerald-500" />
                      {f}
                    </li>
                  ))}
                </ul>

                <Link
                  href={opt.ctaHref}
                  className={`block text-center py-2.5 rounded-xl text-sm font-semibold transition-all ${opt.ctaStyle}`}
                >
                  {opt.cta}
                </Link>
              </div>
            );
          })}
        </div>

        {/* Cost comparison */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 mb-10">
          <h3 className="font-semibold text-slate-900 mb-4">What does each resume tailor actually cost?</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-slate-500 border-b border-slate-100">
                  <th className="text-left py-2 pr-4 font-semibold">Plan</th>
                  <th className="text-left py-2 pr-4 font-semibold">Cost per tailor</th>
                  <th className="text-left py-2 font-semibold">Who pays the AI bill</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {[
                  { plan: "Free Starter", cost: "₹0 (first 10–14)", who: "GetReferrd" },
                  { plan: "Bring Your Own Key", cost: "~₹2–5 (actual API rate)", who: "You (direct to Anthropic/OpenAI)" },
                  { plan: "Flexy Pay-per-Use", cost: "~₹5–8 (cost + small platform fee)", who: "You (invoiced monthly by GetReferrd)" },
                ].map((r) => (
                  <tr key={r.plan}>
                    <td className="py-2.5 pr-4 text-slate-700 font-medium">{r.plan}</td>
                    <td className="py-2.5 pr-4 text-blue-700 font-semibold">{r.cost}</td>
                    <td className="py-2.5 text-slate-500">{r.who}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* FAQs */}
        <div>
          <h3 className="font-semibold text-slate-900 mb-5">Frequently asked questions</h3>
          <div className="space-y-3">
            {faqs.map((faq) => (
              <div key={faq.q} className="bg-white border border-slate-200 rounded-xl p-4">
                <p className="font-medium text-slate-900 text-sm mb-1.5">{faq.q}</p>
                <p className="text-sm text-slate-500 leading-relaxed">{faq.a}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
