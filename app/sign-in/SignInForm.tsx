"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";

type View = "signin" | "forgot" | "otp" | "newpass";

export default function SignInForm() {
  const router = useRouter();
  const params = useSearchParams();
  const callbackUrl = params.get("callbackUrl") || "/dashboard";
  const registered = params.get("registered") === "1";
  const verified = params.get("verified") === "1";

  // Sign-in state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Forgot-password flow
  const [view, setView] = useState<View>("signin");
  const [fpEmail, setFpEmail] = useState("");
  const [fpLoading, setFpLoading] = useState(false);
  const [fpError, setFpError] = useState("");
  const [fpMsg, setFpMsg] = useState("");

  // OTP state
  const [code, setCode] = useState(["", "", "", "", "", ""]);
  const [otpError, setOtpError] = useState("");
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // New password state
  const [newPass, setNewPass] = useState("");
  const [newPass2, setNewPass2] = useState("");
  const [resetLoading, setResetLoading] = useState(false);
  const [resetError, setResetError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await signIn("credentials", { email, password, redirect: false });
    if (res?.error) {
      const check = await fetch("/api/auth/check-verified", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await check.json();
      if (data.needsVerification) {
        router.push(`/verify-email?email=${encodeURIComponent(email)}`);
        return;
      }
      setError("Invalid email or password.");
      setLoading(false);
    } else {
      router.push(callbackUrl);
    }
  }

  async function handleGoogle() {
    setLoading(true);
    await signIn("google", { callbackUrl });
  }

  async function handleForgotSend(e: React.FormEvent) {
    e.preventDefault();
    setFpLoading(true);
    setFpError("");
    const res = await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: fpEmail }),
    });
    setFpLoading(false);
    if (!res.ok) {
      const d = await res.json();
      setFpError(d.error || "Failed to send code");
      return;
    }
    setFpMsg(`A 6-digit code was sent to ${fpEmail}`);
    setCode(["", "", "", "", "", ""]);
    setOtpError("");
    setView("otp");
  }

  function handleCodeChange(i: number, val: string) {
    if (!/^\d*$/.test(val)) return;
    const next = [...code];
    next[i] = val.slice(-1);
    setCode(next);
    if (val && i < 5) inputRefs.current[i + 1]?.focus();
  }

  function handleCodeKeyDown(i: number, e: React.KeyboardEvent) {
    if (e.key === "Backspace" && !code[i] && i > 0) inputRefs.current[i - 1]?.focus();
  }

  function handleCodePaste(e: React.ClipboardEvent) {
    const digits = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6).split("");
    if (!digits.length) return;
    e.preventDefault();
    const next = [...code];
    digits.forEach((d, idx) => { if (idx < 6) next[idx] = d; });
    setCode(next);
    inputRefs.current[Math.min(digits.length, 5)]?.focus();
  }

  function handleOtpNext(e: React.FormEvent) {
    e.preventDefault();
    if (code.join("").length < 6) { setOtpError("Enter all 6 digits."); return; }
    setOtpError("");
    setNewPass("");
    setNewPass2("");
    setResetError("");
    setView("newpass");
  }

  async function handleReset(e: React.FormEvent) {
    e.preventDefault();
    if (newPass.length < 8) { setResetError("Password must be at least 8 characters."); return; }
    if (newPass !== newPass2) { setResetError("Passwords do not match."); return; }
    setResetLoading(true);
    setResetError("");
    const res = await fetch("/api/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: fpEmail, code: code.join(""), password: newPass }),
    });
    const data = await res.json();
    setResetLoading(false);
    if (!res.ok) { setResetError(data.error || "Reset failed"); return; }
    // Success — go back to sign in
    setView("signin");
    setEmail(fpEmail);
    setPassword("");
    setError("");
  }

  // ── Forgot password: email step ──────────────────────────────────────────
  if (view === "forgot") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 px-4">
        <Link href="/" className="font-bold text-xl text-slate-900 mb-8">
          Get<span className="text-blue-600">Referrd</span>
        </Link>
        <div className="w-full max-w-sm bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <h1 className="text-xl font-bold text-slate-900 mb-1">Reset password</h1>
          <p className="text-sm text-slate-500 mb-6">We'll email you a 6-digit code.</p>

          {fpError && (
            <div className="mb-4 px-3 py-2.5 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">{fpError}</div>
          )}

          <form onSubmit={handleForgotSend} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Email</label>
              <input type="email" value={fpEmail} onChange={e => setFpEmail(e.target.value)} placeholder="you@example.com" required
                className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all" />
            </div>
            <button type="submit" disabled={fpLoading}
              className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white py-2.5 rounded-xl font-semibold text-sm hover:bg-blue-700 transition-colors disabled:opacity-60">
              {fpLoading && <Loader2 size={14} className="animate-spin" />} Send code
            </button>
          </form>

          <button onClick={() => { setView("signin"); setFpError(""); }} className="w-full text-center text-xs text-slate-500 hover:text-slate-700 mt-4">
            ← Back to sign in
          </button>
        </div>
      </div>
    );
  }

  // ── OTP verification step ────────────────────────────────────────────────
  if (view === "otp") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 px-4">
        <Link href="/" className="font-bold text-xl text-slate-900 mb-8">
          Get<span className="text-blue-600">Referrd</span>
        </Link>
        <div className="w-full max-w-sm bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <h1 className="text-xl font-bold text-slate-900 mb-1">Enter code</h1>
          <p className="text-sm text-slate-500 mb-6">{fpMsg}</p>

          {otpError && (
            <div className="mb-4 px-3 py-2.5 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">{otpError}</div>
          )}

          <form onSubmit={handleOtpNext} className="space-y-5">
            <div className="flex gap-2 justify-between">
              {code.map((digit, i) => (
                <input
                  key={i}
                  ref={el => { inputRefs.current[i] = el; }}
                  type="text" inputMode="numeric" maxLength={1} value={digit}
                  onChange={e => handleCodeChange(i, e.target.value)}
                  onKeyDown={e => handleCodeKeyDown(i, e)}
                  onPaste={handleCodePaste}
                  className="w-11 h-12 text-center text-lg font-bold border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all"
                />
              ))}
            </div>
            <button type="submit"
              className="w-full bg-blue-600 text-white py-2.5 rounded-xl font-semibold text-sm hover:bg-blue-700 transition-colors">
              Continue
            </button>
          </form>

          <div className="flex justify-between mt-4">
            <button onClick={() => setView("forgot")} className="text-xs text-slate-500 hover:text-slate-700">← Change email</button>
            <button onClick={handleForgotSend as any} disabled={fpLoading} className="text-xs text-blue-600 hover:text-blue-700 disabled:opacity-50">Resend code</button>
          </div>
        </div>
      </div>
    );
  }

  // ── New password step ────────────────────────────────────────────────────
  if (view === "newpass") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 px-4">
        <Link href="/" className="font-bold text-xl text-slate-900 mb-8">
          Get<span className="text-blue-600">Referrd</span>
        </Link>
        <div className="w-full max-w-sm bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <h1 className="text-xl font-bold text-slate-900 mb-1">New password</h1>
          <p className="text-sm text-slate-500 mb-6">Choose a new password for your account.</p>

          {resetError && (
            <div className="mb-4 px-3 py-2.5 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">{resetError}</div>
          )}

          <form onSubmit={handleReset} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">New password <span className="font-normal text-slate-400">(min 8 chars)</span></label>
              <input type="password" value={newPass} onChange={e => setNewPass(e.target.value)} placeholder="••••••••" required
                className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Confirm password</label>
              <input type="password" value={newPass2} onChange={e => setNewPass2(e.target.value)} placeholder="••••••••" required
                className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all" />
            </div>
            <button type="submit" disabled={resetLoading}
              className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white py-2.5 rounded-xl font-semibold text-sm hover:bg-blue-700 transition-colors disabled:opacity-60">
              {resetLoading && <Loader2 size={14} className="animate-spin" />} Reset password
            </button>
          </form>

          <button onClick={() => setView("otp")} className="w-full text-center text-xs text-slate-500 hover:text-slate-700 mt-4">
            ← Back
          </button>
        </div>
      </div>
    );
  }

  // ── Main sign-in view ────────────────────────────────────────────────────
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 px-4">
      <Link href="/" className="font-bold text-xl text-slate-900 mb-8">
        Get<span className="text-blue-600">Referrd</span>
      </Link>
      <div className="w-full max-w-sm bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
        <h1 className="text-xl font-bold text-slate-900 mb-1">Welcome back</h1>
        <p className="text-sm text-slate-500 mb-6">Sign in to your account</p>

        {(registered || verified) && (
          <div className="mb-4 px-3 py-2.5 bg-emerald-50 border border-emerald-200 rounded-lg text-sm text-emerald-700">
            {verified ? "Email verified! Sign in to continue." : "Account created! Sign in to continue."}
          </div>
        )}

        {error && (
          <div className="mb-4 px-3 py-2.5 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required
              className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all" />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-slate-700">Password</label>
              <button type="button" onClick={() => { setFpEmail(email); setFpError(""); setFpMsg(""); setView("forgot"); }}
                className="text-xs text-blue-600 hover:text-blue-700 font-medium">
                Forgot password?
              </button>
            </div>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required
              className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all" />
          </div>
          <button type="submit" disabled={loading}
            className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white py-2.5 rounded-xl font-semibold text-sm hover:bg-blue-700 transition-colors disabled:opacity-60">
            {loading && <Loader2 size={14} className="animate-spin" />} Sign in
          </button>
        </form>

        <div className="relative my-4">
          <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-200" /></div>
          <div className="relative flex justify-center"><span className="bg-white px-3 text-xs text-slate-400">or</span></div>
        </div>

        <button onClick={handleGoogle} disabled={loading}
          className="w-full flex items-center justify-center gap-2 border border-slate-200 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-60">
          <svg viewBox="0 0 24 24" width="16" height="16"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
          Continue with Google
        </button>

        <p className="text-xs text-center text-slate-500 mt-4">
          Don't have an account?{" "}
          <Link href="/sign-up" className="text-blue-600 font-semibold hover:text-blue-700">Sign up free</Link>
        </p>
      </div>
    </div>
  );
}
