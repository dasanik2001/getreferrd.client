"use client";

import { Suspense, useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, Mail } from "lucide-react";

function VerifyEmailForm() {
  const router = useRouter();
  const params = useSearchParams();
  const email = params.get("email") ?? "";

  const [code, setCode] = useState(["", "", "", "", "", ""]);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState("");
  const [resendLoading, setResendLoading] = useState(false);
  const [resendMsg, setResendMsg] = useState("");
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => { inputRefs.current[0]?.focus(); }, []);

  function handleCodeChange(i: number, val: string) {
    if (!/^\d*$/.test(val)) return;
    const next = [...code];
    next[i] = val.slice(-1);
    setCode(next);
    if (val && i < 5) inputRefs.current[i + 1]?.focus();
  }

  function handleKeyDown(i: number, e: React.KeyboardEvent) {
    if (e.key === "Backspace" && !code[i] && i > 0) inputRefs.current[i - 1]?.focus();
  }

  function handlePaste(e: React.ClipboardEvent) {
    const digits = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6).split("");
    if (!digits.length) return;
    e.preventDefault();
    const next = [...code];
    digits.forEach((d, idx) => { if (idx < 6) next[idx] = d; });
    setCode(next);
    inputRefs.current[Math.min(digits.length, 5)]?.focus();
  }

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    const fullCode = code.join("");
    if (fullCode.length < 6) { setError("Enter all 6 digits."); return; }
    setVerifying(true);
    setError("");

    const res = await fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, code: fullCode }),
    });
    const data = await res.json();

    if (!res.ok) {
      setError(data.error || "Verification failed.");
      setVerifying(false);
      return;
    }

    router.push("/sign-in?verified=1");
  }

  async function handleResend() {
    setResendLoading(true);
    setResendMsg("");
    const res = await fetch("/api/auth/resend-verification", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    setResendMsg(res.ok ? "New code sent!" : "Failed to resend. Try again.");
    setResendLoading(false);
  }

  if (!email) {
    return (
      <div className="text-center">
        <p className="text-slate-500 mb-4">No email address provided.</p>
        <Link href="/sign-up" className="text-blue-600 font-semibold">Go to sign up</Link>
      </div>
    );
  }

  return (
    <div className="w-full max-w-sm bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
      <div className="flex items-center justify-center w-12 h-12 bg-blue-50 rounded-xl mb-4 mx-auto">
        <Mail size={22} className="text-blue-600" />
      </div>
      <h1 className="text-xl font-bold text-slate-900 mb-1 text-center">Verify your email</h1>
      <p className="text-sm text-slate-500 mb-6 text-center">
        Enter the 6-digit code sent to <span className="font-semibold text-slate-700">{email}</span>
      </p>

      {error && (
        <div className="mb-4 px-3 py-2.5 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
          {error}
        </div>
      )}
      {resendMsg && (
        <div className="mb-4 px-3 py-2.5 bg-emerald-50 border border-emerald-200 rounded-lg text-sm text-emerald-700">
          {resendMsg}
        </div>
      )}

      <form onSubmit={handleVerify} className="space-y-5">
        <div className="flex gap-2 justify-center" onPaste={handlePaste}>
          {code.map((digit, i) => (
            <input
              key={i}
              ref={(el) => { inputRefs.current[i] = el; }}
              type="text"
              inputMode="numeric"
              maxLength={1}
              value={digit}
              onChange={(e) => handleCodeChange(i, e.target.value)}
              onKeyDown={(e) => handleKeyDown(i, e)}
              className="w-11 h-12 text-center text-lg font-bold border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all"
            />
          ))}
        </div>
        <button
          type="submit"
          disabled={verifying}
          className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white py-2.5 rounded-xl font-semibold text-sm hover:bg-blue-700 transition-colors disabled:opacity-60"
        >
          {verifying && <Loader2 size={14} className="animate-spin" />}
          Verify email
        </button>
      </form>

      <p className="text-xs text-center text-slate-500 mt-4">
        Didn't receive it?{" "}
        <button
          onClick={handleResend}
          disabled={resendLoading}
          className="text-blue-600 font-semibold hover:text-blue-700 disabled:opacity-60"
        >
          {resendLoading ? "Sending…" : "Resend code"}
        </button>
      </p>
      <p className="text-xs text-center text-slate-500 mt-2">
        <Link href="/sign-in" className="text-slate-400 hover:text-slate-600">Back to sign in</Link>
      </p>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 px-4">
      <Link href="/" className="font-bold text-xl text-slate-900 mb-8">
        Get<span className="text-blue-600">Referrd</span>
      </Link>
      <Suspense fallback={<div className="w-11 h-11 rounded-full border-2 border-blue-200 border-t-blue-600 animate-spin" />}>
        <VerifyEmailForm />
      </Suspense>
    </div>
  );
}
