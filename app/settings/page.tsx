"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { signOut, useSession } from "next-auth/react";
import { Navbar } from "@/components/Navbar";
import { ArrowLeft, Bell, Shield, LogOut, User, Key, Briefcase, Plus, X, Eye, EyeOff, Check, Loader2, Smartphone, Zap } from "lucide-react";

function TagInput({ values, onChange, placeholder }: { values: string[]; onChange: (v: string[]) => void; placeholder: string }) {
  const [input, setInput] = useState("");
  function add() {
    const v = input.trim();
    if (v && !values.includes(v)) onChange([...values, v]);
    setInput("");
  }
  return (
    <div>
      <div className="flex flex-wrap gap-1.5 mb-2">
        {values.map((v) => (
          <span key={v} className="flex items-center gap-1 text-xs bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 rounded-full">
            {v}
            <button onClick={() => onChange(values.filter(x => x !== v))} className="hover:text-red-500"><X size={10} /></button>
          </span>
        ))}
      </div>
      <div className="flex gap-2">
        <input value={input} onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); add(); } }}
          placeholder={placeholder}
          className="flex-1 px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-100" />
        <button onClick={add} className="px-3 py-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-600"><Plus size={14} /></button>
      </div>
    </div>
  );
}

function KeySection({
  id, title, description, placeholder, hintUrl, hintLabel,
  status, onLoad, inputPrefix,
}: {
  id: string;
  title: string;
  description: string;
  placeholder: string;
  hintUrl: string;
  hintLabel: string;
  status: { hasKey: boolean; maskedKey: string | null } | null;
  onLoad: () => void;
  inputPrefix?: string;
}) {
  const [input, setInput] = useState("");
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [err, setErr] = useState("");
  const [ok, setOk] = useState("");

  const apiPath = id === "anthropic" ? "/api/user/api-key" : "/api/user/openai-key";

  async function save() {
    setErr(""); setOk(""); setSaving(true);
    try {
      const res = await fetch(apiPath, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey: input }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed");
      setOk("Key saved and verified!");
      setInput("");
      onLoad();
    } catch (e: any) { setErr(e.message); }
    finally { setSaving(false); }
  }

  async function remove() {
    setRemoving(true);
    await fetch(apiPath, { method: "DELETE" });
    setOk("Key removed.");
    onLoad();
    setRemoving(false);
  }

  return (
    <div id={id === "anthropic" ? "api-key" : "openai-key"}>
      <p className="text-xs text-slate-500 mb-3 leading-relaxed">
        {description}{" "}
        <a href={hintUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 underline">{hintLabel}</a>.
      </p>

      {status?.hasKey ? (
        <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3">
          <div>
            <p className="text-xs font-semibold text-emerald-800">Key connected</p>
            <p className="text-xs text-emerald-700 font-mono mt-0.5">{status.maskedKey}</p>
          </div>
          <button onClick={remove} disabled={removing} className="text-xs text-red-500 hover:text-red-700 font-medium disabled:opacity-60">
            {removing ? "Removing…" : "Remove"}
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="relative">
            <input
              type={show ? "text" : "password"}
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder={placeholder}
              className="w-full px-4 py-2.5 pr-10 border border-slate-200 rounded-xl text-sm font-mono focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-100"
            />
            <button onClick={() => setShow(s => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
              {show ? <EyeOff size={14} /> : <Eye size={14} />}
            </button>
          </div>
          {err && <p className="text-xs text-red-600">{err}</p>}
          {ok && <p className="text-xs text-emerald-600 flex items-center gap-1"><Check size={11} />{ok}</p>}
          <button onClick={save} disabled={!input.trim() || saving}
            className="flex items-center gap-1.5 text-sm font-semibold bg-blue-600 text-white px-4 py-2 rounded-xl hover:bg-blue-700 disabled:opacity-50 transition-colors">
            {saving ? <><Loader2 size={13} className="animate-spin" /> Verifying…</> : "Save & Verify Key"}
          </button>
        </div>
      )}
    </div>
  );
}

export default function SettingsPage() {
  const { data: session } = useSession();
  const [notifSaved, setNotifSaved] = useState(false);

  // Anthropic key
  const [anthropicStatus, setAnthropicStatus] = useState<{ hasKey: boolean; maskedKey: string | null } | null>(null);
  // OpenAI key
  const [openAiStatus, setOpenAiStatus] = useState<{ hasKey: boolean; maskedKey: string | null } | null>(null);

  // Flexy / phone
  const [flexyStatus, setFlexyStatus] = useState<{ phoneVerified: boolean; phone: string | null; flexyEnabled: boolean } | null>(null);
  const [phoneInput, setPhoneInput] = useState("");
  const [otpInput, setOtpInput] = useState("");
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [flexyErr, setFlexyErr] = useState("");
  const [flexyOk, setFlexyOk] = useState("");
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);
  const [otpDigits, setOtpDigits] = useState(["", "", "", "", "", ""]);

  // Job preferences
  const [prefs, setPrefs] = useState({ companies: [] as string[], roles: [] as string[], locations: [] as string[], yoeMin: 0, yoeMax: 10 });
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [prefsSaved, setPrefsSaved] = useState(false);

  function loadAnthropicKey() {
    fetch("/api/user/api-key").then(r => r.json()).then(setAnthropicStatus).catch(() => {});
  }
  function loadOpenAiKey() {
    fetch("/api/user/openai-key").then(r => r.json()).then(setOpenAiStatus).catch(() => {});
  }
  function loadFlexyStatus() {
    fetch("/api/user/flexy-status").then(r => r.json()).then(setFlexyStatus).catch(() => {});
  }

  useEffect(() => {
    loadAnthropicKey();
    loadOpenAiKey();
    loadFlexyStatus();
    fetch("/api/user/job-preferences").then(r => r.json()).then(setPrefs).catch(() => {});
  }, []);

  async function sendOtp() {
    setFlexyErr(""); setSendingOtp(true);
    try {
      const res = await fetch("/api/auth/send-phone-otp", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: phoneInput }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to send OTP");
      setOtpSent(true);
      setFlexyOk("OTP sent! Check your phone.");
      setTimeout(() => setFlexyOk(""), 3000);
    } catch (e: any) { setFlexyErr(e.message); }
    finally { setSendingOtp(false); }
  }

  function handleOtpChange(i: number, val: string) {
    if (!/^\d*$/.test(val)) return;
    const next = [...otpDigits]; next[i] = val.slice(-1);
    setOtpDigits(next);
    if (val && i < 5) otpRefs.current[i + 1]?.focus();
  }

  function handleOtpKeyDown(i: number, e: React.KeyboardEvent) {
    if (e.key === "Backspace" && !otpDigits[i] && i > 0) otpRefs.current[i - 1]?.focus();
  }

  async function verifyOtp() {
    const code = otpDigits.join("");
    if (code.length < 6) { setFlexyErr("Enter all 6 digits."); return; }
    setFlexyErr(""); setVerifyingOtp(true);
    try {
      const res = await fetch("/api/auth/verify-phone", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Verification failed");
      setFlexyOk("Phone verified! Flexy is now active.");
      loadFlexyStatus();
    } catch (e: any) { setFlexyErr(e.message); }
    finally { setVerifyingOtp(false); }
  }

  async function savePrefs() {
    setSavingPrefs(true);
    await fetch("/api/user/job-preferences", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(prefs),
    });
    setSavingPrefs(false); setPrefsSaved(true);
    setTimeout(() => setPrefsSaved(false), 2500);
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar authenticated />
      <div className="flex-1 max-w-3xl mx-auto w-full px-4 sm:px-6 py-8">
        <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 mb-6">
          <ArrowLeft size={14} /> Back to dashboard
        </Link>

        <h1 className="text-2xl font-bold text-slate-900 mb-6">Settings</h1>

        {/* Account */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 mb-4">
          <div className="flex items-center gap-2 mb-4">
            <User size={16} className="text-slate-500" />
            <h2 className="font-semibold text-slate-900">Account</h2>
          </div>
          <div className="space-y-3 divide-y divide-slate-100">
            <div className="flex items-center justify-between py-2">
              <div>
                <p className="text-xs text-slate-500">Full name</p>
                <p className="text-sm font-medium text-slate-900">{session?.user?.name ?? "—"}</p>
              </div>
            </div>
            <div className="flex items-center justify-between py-2">
              <div>
                <p className="text-xs text-slate-500">Email</p>
                <p className="text-sm font-medium text-slate-900">{session?.user?.email ?? "—"}</p>
              </div>
            </div>
            <div className="flex items-center justify-between py-2">
              <div>
                <p className="text-xs text-slate-500">Usage plan</p>
                <div className="flex items-center gap-2 mt-0.5">
                  {anthropicStatus?.hasKey || openAiStatus?.hasKey ? (
                    <span className="text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-full">BYOK — own key active</span>
                  ) : flexyStatus?.flexyEnabled ? (
                    <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">Flexy pay-per-use</span>
                  ) : (
                    <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full">Free starter</span>
                  )}
                </div>
              </div>
              <Link href="/upgrade" className="text-xs font-semibold text-blue-600 hover:text-blue-700">See options →</Link>
            </div>
          </div>
        </div>

        {/* ── BYOK: Anthropic ── */}
        <div id="api-key" className="bg-white border border-slate-200 rounded-2xl p-6 mb-4">
          <div className="flex items-center gap-2 mb-1">
            <Key size={16} className="text-slate-500" />
            <h2 className="font-semibold text-slate-900">Anthropic API Key <span className="text-xs font-normal text-slate-400 ml-1">(Claude)</span></h2>
          </div>
          <KeySection
            id="anthropic"
            title="Anthropic API Key"
            description="Add your own key for unlimited tailoring at cost — charges go directly to your Anthropic account."
            placeholder="sk-ant-api03-..."
            hintUrl="https://console.anthropic.com"
            hintLabel="Get a key at console.anthropic.com"
            status={anthropicStatus}
            onLoad={loadAnthropicKey}
          />
          <p className="text-xs text-slate-400 mt-3 pt-3 border-t border-slate-100">
            Keys are stored encrypted and never returned in full. When active, platform token limits do not apply.
          </p>
        </div>

        {/* ── BYOK: OpenAI ── */}
        <div id="openai-key" className="bg-white border border-slate-200 rounded-2xl p-6 mb-4">
          <div className="flex items-center gap-2 mb-1">
            <Key size={16} className="text-slate-500" />
            <h2 className="font-semibold text-slate-900">OpenAI API Key <span className="text-xs font-normal text-slate-400 ml-1">(GPT-4o)</span></h2>
          </div>
          <KeySection
            id="openai"
            title="OpenAI API Key"
            description="Alternatively, use your own OpenAI key — we'll route tailoring through GPT-4o."
            placeholder="sk-..."
            hintUrl="https://platform.openai.com/api-keys"
            hintLabel="Get a key at platform.openai.com"
            status={openAiStatus}
            onLoad={loadOpenAiKey}
          />
          <p className="text-xs text-slate-400 mt-3 pt-3 border-t border-slate-100">
            Only one key is used at a time — Anthropic key takes priority if both are set.
          </p>
        </div>

        {/* ── Flexy pay-per-use ── */}
        <div id="flexy" className="bg-white border border-slate-200 rounded-2xl p-6 mb-4">
          <div className="flex items-center gap-2 mb-1">
            <Smartphone size={16} className="text-slate-500" />
            <h2 className="font-semibold text-slate-900">Flexy Pay-per-Use</h2>
            <span className="text-xs bg-emerald-100 text-emerald-700 font-semibold px-2 py-0.5 rounded-full">~₹5–8 / tailor</span>
          </div>
          <p className="text-xs text-slate-500 mb-4 leading-relaxed">
            No subscription. Verify your phone number and use unlimited tailoring — we invoice you at the end of each month for exactly what you used.
          </p>

          {flexyStatus?.flexyEnabled ? (
            <div className="flex items-center gap-3 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3">
              <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
                <Zap size={16} className="text-emerald-600" />
              </div>
              <div>
                <p className="text-sm font-semibold text-emerald-800">Flexy is active</p>
                <p className="text-xs text-emerald-700">Phone verified: {flexyStatus.phone}</p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {!otpSent ? (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Your mobile number</label>
                  <div className="flex gap-2">
                    <input
                      type="tel"
                      value={phoneInput}
                      onChange={e => setPhoneInput(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="flex-1 px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-100"
                    />
                    <button
                      onClick={sendOtp}
                      disabled={!phoneInput.trim() || sendingOtp}
                      className="flex items-center gap-1.5 px-4 py-2.5 bg-blue-600 text-white text-sm font-semibold rounded-xl hover:bg-blue-700 disabled:opacity-50 transition-colors shrink-0"
                    >
                      {sendingOtp ? <Loader2 size={13} className="animate-spin" /> : null}
                      Send OTP
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-semibold text-slate-700">Enter 6-digit OTP sent to {phoneInput}</label>
                    <button onClick={() => setOtpSent(false)} className="text-xs text-blue-600 hover:text-blue-700">Change number</button>
                  </div>
                  <div className="flex gap-2 mb-3">
                    {otpDigits.map((d, i) => (
                      <input
                        key={i}
                        ref={el => { otpRefs.current[i] = el; }}
                        type="text" inputMode="numeric" maxLength={1} value={d}
                        onChange={e => handleOtpChange(i, e.target.value)}
                        onKeyDown={e => handleOtpKeyDown(i, e)}
                        className="w-10 h-11 text-center text-lg font-bold border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all"
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={verifyOtp}
                      disabled={otpDigits.join("").length < 6 || verifyingOtp}
                      className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 text-white text-sm font-semibold rounded-xl hover:bg-emerald-700 disabled:opacity-50 transition-colors"
                    >
                      {verifyingOtp ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
                      Verify & Activate Flexy
                    </button>
                    <button onClick={sendOtp} disabled={sendingOtp} className="text-xs text-slate-500 hover:text-slate-700 disabled:opacity-60">
                      Resend OTP
                    </button>
                  </div>
                </div>
              )}

              {flexyErr && <p className="text-xs text-red-600">{flexyErr}</p>}
              {flexyOk && <p className="text-xs text-emerald-600 flex items-center gap-1"><Check size={11} />{flexyOk}</p>}

              <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 text-xs text-slate-500 space-y-1">
                <p>• We use your phone number only for account verification — no marketing SMS.</p>
                <p>• Billing: invoice emailed monthly, pay via UPI or card.</p>
                <p>• Typical cost: ₹5–8 per resume tailor (actual Anthropic API cost + small platform fee).</p>
              </div>
            </div>
          )}
        </div>

        {/* Job Preferences */}
        <div id="job-prefs" className="bg-white border border-slate-200 rounded-2xl p-6 mb-4">
          <div className="flex items-center gap-2 mb-1">
            <Briefcase size={16} className="text-slate-500" />
            <h2 className="font-semibold text-slate-900">Job Alert Preferences</h2>
          </div>
          <p className="text-xs text-slate-500 mb-5">
            We'll fetch matching job listings on the <Link href="/jobs" className="text-blue-600 underline">Jobs page</Link>. Type and press Enter to add.
          </p>
          <div className="space-y-5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">Target Companies</label>
              <TagInput values={prefs.companies} onChange={v => setPrefs(p => ({ ...p, companies: v }))} placeholder="e.g. Amazon, Google, Microsoft" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">Preferred Roles</label>
              <TagInput values={prefs.roles} onChange={v => setPrefs(p => ({ ...p, roles: v }))} placeholder="e.g. Software Engineer, SRE" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">Preferred Locations</label>
              <TagInput values={prefs.locations} onChange={v => setPrefs(p => ({ ...p, locations: v }))} placeholder="e.g. Bengaluru, Remote, Hyderabad" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">Min YOE</label>
                <input type="number" min={0} max={30} value={prefs.yoeMin} onChange={e => setPrefs(p => ({ ...p, yoeMin: Number(e.target.value) }))}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-400" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">Max YOE</label>
                <input type="number" min={0} max={30} value={prefs.yoeMax} onChange={e => setPrefs(p => ({ ...p, yoeMax: Number(e.target.value) }))}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-400" />
              </div>
            </div>
            <button onClick={savePrefs} disabled={savingPrefs}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all ${prefsSaved ? "bg-emerald-500 text-white" : "bg-blue-600 text-white hover:bg-blue-700"} disabled:opacity-60`}>
              {savingPrefs ? <><Loader2 size={13} className="animate-spin" /> Saving…</> : prefsSaved ? <><Check size={13} /> Saved!</> : "Save Preferences"}
            </button>
          </div>
        </div>

        {/* Notifications */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 mb-4">
          <div className="flex items-center gap-2 mb-4">
            <Bell size={16} className="text-slate-500" />
            <h2 className="font-semibold text-slate-900">Notifications</h2>
          </div>
          <div className="space-y-3">
            {[
              { label: "Free credit low warning", sub: "Alert when you have ~2 free tailors left", default: true },
              { label: "Weekly digest", sub: "Summary of your applications and activity", default: false },
              { label: "New job matches", sub: "Alert when new jobs matching your preferences are found", default: true },
              { label: "Monthly Flexy invoice", sub: "Email invoice when your monthly bill is ready", default: true },
            ].map((n) => (
              <div key={n.label} className="flex items-start justify-between py-2 border-b border-slate-100 last:border-0">
                <div>
                  <p className="text-sm font-medium text-slate-800">{n.label}</p>
                  <p className="text-xs text-slate-500">{n.sub}</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" defaultChecked={n.default} className="sr-only peer" />
                  <div className="w-9 h-5 bg-slate-200 peer-focus:ring-2 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:bg-blue-600 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all" />
                </label>
              </div>
            ))}
          </div>
          <button onClick={() => { setNotifSaved(true); setTimeout(() => setNotifSaved(false), 2000); }}
            className={`mt-4 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${notifSaved ? "bg-emerald-500 text-white" : "bg-blue-600 text-white hover:bg-blue-700"}`}>
            {notifSaved ? "✓ Saved" : "Save preferences"}
          </button>
        </div>

        {/* Privacy */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 mb-4">
          <div className="flex items-center gap-2 mb-4">
            <Shield size={16} className="text-slate-500" />
            <h2 className="font-semibold text-slate-900">Privacy & Data</h2>
          </div>
          <div className="space-y-2">
            {[
              "Your resume data is encrypted at rest",
              "JD data is never stored after generation",
              "We never share your data with employers or third parties",
              "API keys are stored encrypted and never shown in full",
              "Phone numbers are used only for verification — never for marketing",
            ].map((item) => (
              <p key={item} className="text-sm text-slate-600 flex items-start gap-2">
                <span className="text-emerald-500 mt-0.5">✓</span> {item}
              </p>
            ))}
          </div>
          <div className="mt-4 pt-4 border-t border-slate-100 flex gap-3">
            <button className="text-xs font-medium text-slate-500 hover:text-slate-700 underline">Export my data</button>
            <button className="text-xs font-medium text-red-500 hover:text-red-700 underline">Delete my account</button>
          </div>
        </div>

        <button onClick={() => signOut({ callbackUrl: "/" })} className="flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-red-500 transition-colors">
          <LogOut size={15} /> Sign out
        </button>
      </div>
    </div>
  );
}
