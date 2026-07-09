import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { CheckCircle, Zap, ArrowLeft } from "lucide-react";

const plans = [
  {
    name: "Free",
    price: "₹0",
    period: "/month",
    credits: "~26 resume tailors",
    tokens: "120,000 tokens/month (≈₹70 API value)",
    features: [
      "All core features",
      "AI resume tailoring",
      "ATS match score",
      "PDF download",
      "Version history",
      "Resume status tracking",
    ],
    cta: "Current plan",
    current: true,
    popular: false,
  },
  {
    name: "Pro",
    price: "₹299",
    period: "/month",
    credits: "~550 resume tailors",
    tokens: "2,500,000 tokens/month (≈₹1,500 API value)",
    features: [
      "Everything in Free",
      "Priority AI processing",
      "500K tokens/month",
      "Email support",
      "Early access to features",
      "Detailed analytics",
    ],
    cta: "Upgrade to Pro",
    current: false,
    popular: true,
  },
  {
    name: "Premium",
    price: "₹599",
    period: "/month",
    credits: "Unlimited",
    tokens: "Unlimited tokens",
    features: [
      "Everything in Pro",
      "Unlimited tailoring",
      "Priority support",
      "Cover letter (coming Q3)",
      "LinkedIn bio rewriter (coming Q3)",
      "Batch tailoring",
    ],
    cta: "Upgrade to Premium",
    current: false,
    popular: false,
  },
];

const faqs = [
  { q: "What are tokens?", a: "Tokens are the unit of AI compute. Each resume tailoring uses ~3,500 tokens. We translate this to an easy '~12 resumes/month' format so you never need to count raw tokens." },
  { q: "Do unused tokens roll over?", a: "No — tokens reset on the 1st of every month. We recommend tailoring a new resume for every application rather than reusing the same one." },
  { q: "How do I upgrade?", a: "For Phase 1, upgrades are handled manually — email us at upgrade@getreferrd.com with your registered email and preferred plan. We'll activate it within 4 hours." },
  { q: "Can I cancel anytime?", a: "Yes. Email us and we'll cancel your plan at the end of your billing period. No questions asked." },
  { q: "Is my resume data private?", a: "Your resume data is encrypted at rest and never shared with third parties. JD data is processed ephemerally during generation." },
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
            <Zap size={12} /> Unlock unlimited tailoring
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 mb-3">Simple, transparent pricing</h1>
          <p className="text-slate-500 max-w-lg mx-auto">
            Pay for what you use. Every plan includes the full feature set. Upgrade when your job search picks up.
          </p>
        </div>

        {/* Plans */}
        <div className="grid md:grid-cols-3 gap-6 mb-14">
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={`rounded-2xl border p-6 relative flex flex-col ${
                plan.popular
                  ? "border-blue-600 bg-blue-600 text-white shadow-xl shadow-blue-200"
                  : plan.current
                  ? "border-slate-300 bg-white"
                  : "border-slate-200 bg-white"
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                  <span className="bg-blue-500 text-white text-xs font-bold px-3 py-1 rounded-full shadow">Most popular</span>
                </div>
              )}

              <div className="mb-5">
                <h2 className={`font-bold text-lg mb-1 ${plan.popular ? "text-white" : "text-slate-900"}`}>{plan.name}</h2>
                <div className="flex items-baseline gap-1">
                  <span className={`text-3xl font-extrabold ${plan.popular ? "text-white" : "text-slate-900"}`}>{plan.price}</span>
                  <span className={`text-sm ${plan.popular ? "text-blue-200" : "text-slate-400"}`}>{plan.period}</span>
                </div>
                <p className={`text-xs mt-1 ${plan.popular ? "text-blue-200" : "text-slate-500"}`}>{plan.tokens}</p>
                <p className={`text-sm font-medium mt-0.5 ${plan.popular ? "text-blue-100" : "text-slate-600"}`}>{plan.credits}</p>
              </div>

              <ul className="flex-1 space-y-2.5 mb-6">
                {plan.features.map((f) => (
                  <li key={f} className={`flex items-start gap-2 text-sm ${plan.popular ? "text-blue-100" : "text-slate-600"}`}>
                    <CheckCircle size={14} className={`shrink-0 mt-0.5 ${plan.popular ? "text-blue-300" : "text-emerald-500"}`} />
                    {f}
                  </li>
                ))}
              </ul>

              {plan.current ? (
                <div className={`text-center py-2.5 rounded-xl text-sm font-semibold border ${plan.popular ? "border-blue-300 text-blue-200" : "border-slate-200 text-slate-400"}`}>
                  Current plan
                </div>
              ) : (
                <a
                  href="mailto:upgrade@getreferrd.com"
                  className={`block text-center py-2.5 rounded-xl text-sm font-semibold transition-all ${
                    plan.popular
                      ? "bg-white text-blue-600 hover:bg-blue-50"
                      : "bg-blue-600 text-white hover:bg-blue-700"
                  }`}
                >
                  {plan.cta}
                </a>
              )}
            </div>
          ))}
        </div>

        {/* Token usage explainer */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 mb-10">
          <h3 className="font-semibold text-slate-900 mb-4">How the token system works</h3>
          <div className="grid sm:grid-cols-3 gap-6">
            {[
              { action: "Resume tailoring (new JD)", cost: "~3,000–4,500 tokens", free: "~12 uses" },
              { action: "Re-tailoring same JD", cost: "~3,000–4,500 tokens", free: "Each run" },
              { action: "PDF download", cost: "0 tokens", free: "Always free" },
            ].map((t) => (
              <div key={t.action} className="bg-slate-50 rounded-xl p-4">
                <p className="text-sm font-medium text-slate-700 mb-1">{t.action}</p>
                <p className="text-xs text-blue-600 font-semibold">{t.cost}</p>
                <p className="text-xs text-slate-400 mt-0.5">{t.free}</p>
              </div>
            ))}
          </div>
          <p className="text-xs text-slate-400 mt-4">
            We never show raw token numbers — your dashboard shows estimated resume credits remaining. Each credit ≈ 3,500 tokens.
          </p>
        </div>

        {/* FAQs */}
        <div>
          <h3 className="font-semibold text-slate-900 mb-5">Frequently asked questions</h3>
          <div className="space-y-4">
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
