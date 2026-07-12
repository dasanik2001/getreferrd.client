"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X, Zap, LogOut } from "lucide-react";
import { signOut, useSession } from "next-auth/react";

const navLinks = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/tailor", label: "Tailor Resume" },
  { href: "/resumes", label: "My Resumes" },
  { href: "/jobs", label: "Job Alerts" },
  { href: "/profile", label: "Profile" },
];

export function Navbar({ authenticated = false }: { authenticated?: boolean }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [avatarOpen, setAvatarOpen] = useState(false);
  const { data: session } = useSession();
  const initial = session?.user?.name?.[0]?.toUpperCase() ?? "U";

  return (
    <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-100">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 font-bold text-lg sm:text-xl text-slate-900 shrink-0">
          <span className="flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-blue-600 text-white text-xs sm:text-sm font-bold">
            G
          </span>
          <span>Get<span className="text-blue-600">Referrd</span></span>
        </Link>

        {/* Desktop nav links */}
        {authenticated ? (
          <div className="hidden md:flex items-center gap-1">
            {navLinks.map((l) => (
              <Link key={l.href} href={l.href}
                className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  pathname === l.href ? "bg-blue-50 text-blue-600" : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                }`}>
                {l.label}
              </Link>
            ))}
          </div>
        ) : (
          <div className="hidden md:flex items-center gap-6">
            {["Features", "Pricing", "How it works"].map((l) => (
              <a key={l} href="#" className="text-sm font-medium text-slate-600 hover:text-slate-900">{l}</a>
            ))}
          </div>
        )}

        {/* Right side */}
        <div className="flex items-center gap-2 sm:gap-3">
          {authenticated ? (
            <>
              <Link href="/tailor"
                className="hidden md:flex items-center gap-1.5 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors">
                <Zap size={14} /> Tailor Resume
              </Link>
              <div className="relative">
                <button onClick={() => setAvatarOpen(o => !o)}
                  className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white text-sm font-bold focus:outline-none">
                  {initial}
                </button>
                {avatarOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setAvatarOpen(false)} />
                    <div className="absolute right-0 top-10 w-40 bg-white border border-slate-200 rounded-xl shadow-lg py-1 z-50">
                      <Link href="/settings" onClick={() => setAvatarOpen(false)}
                        className="block px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50">Settings</Link>
                      <button onClick={() => { setAvatarOpen(false); signOut({ callbackUrl: "/" }); }}
                        className="w-full text-left flex items-center gap-2 px-4 py-2.5 text-sm text-red-500 hover:bg-red-50">
                        <LogOut size={13} /> Sign out
                      </button>
                    </div>
                  </>
                )}
              </div>
              {/* Mobile hamburger for authenticated */}
              <button className="md:hidden p-1.5 rounded-lg text-slate-600 hover:bg-slate-100"
                onClick={() => setMobileOpen(!mobileOpen)}>
                {mobileOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
            </>
          ) : (
            <>
              {/* Desktop only sign-in/CTA */}
              <Link href="/sign-in"
                className="hidden md:inline text-sm font-semibold text-slate-700 hover:text-slate-900">
                Sign in
              </Link>
              <Link href="/sign-up"
                className="hidden md:inline bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors">
                Get started free
              </Link>
              {/* Mobile hamburger */}
              <button className="md:hidden p-1.5 rounded-lg text-slate-600 hover:bg-slate-100"
                onClick={() => setMobileOpen(!mobileOpen)}>
                {mobileOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-100 bg-white px-4 py-3 flex flex-col gap-1">
          {authenticated
            ? navLinks.map((l) => (
                <Link key={l.href} href={l.href}
                  className={`px-3 py-2.5 rounded-lg text-sm font-medium ${pathname === l.href ? "bg-blue-50 text-blue-600" : "text-slate-700 hover:bg-slate-50"}`}
                  onClick={() => setMobileOpen(false)}>
                  {l.label}
                </Link>
              ))
            : (
              <>
                {["Features", "Pricing", "How it works"].map((l) => (
                  <a key={l} href="#" className="px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
                    onClick={() => setMobileOpen(false)}>{l}</a>
                ))}
                <div className="border-t border-slate-100 mt-2 pt-2 flex flex-col gap-1">
                  <Link href="/sign-in" className="px-3 py-2.5 rounded-lg text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    onClick={() => setMobileOpen(false)}>Sign in</Link>
                  <Link href="/sign-up" className="px-3 py-2.5 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 text-center"
                    onClick={() => setMobileOpen(false)}>Get started free →</Link>
                </div>
              </>
            )
          }
        </div>
      )}
    </nav>
  );
}
