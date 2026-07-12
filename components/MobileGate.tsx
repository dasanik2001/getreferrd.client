"use client";

import { useEffect, useState } from "react";
import { Monitor } from "lucide-react";

export function MobileGate({ children }: { children: React.ReactNode }) {
  const [isMobile, setIsMobile] = useState(false);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    function check() {
      // innerWidth is the true physical pixel width — desktop mode on a phone
      // spoofs the user-agent but cannot change the actual screen width
      setIsMobile(window.innerWidth < 768);
      setChecked(true);
    }
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  if (!checked) return null;

  if (isMobile) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 px-6 text-center">
        <div className="w-16 h-16 rounded-2xl bg-blue-50 flex items-center justify-center mb-6">
          <Monitor size={32} className="text-blue-600" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900 mb-3">
          Open on a laptop or PC
        </h1>
        <p className="text-slate-500 text-sm leading-relaxed max-w-xs mb-6">
          GetReferrd's resume editor is designed for larger screens. Please open this on your computer for the best experience.
        </p>
        <a
          href="/"
          className="text-sm font-semibold text-blue-600 hover:text-blue-700"
        >
          ← Back to home
        </a>
      </div>
    );
  }

  return <>{children}</>;
}
