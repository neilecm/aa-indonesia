"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  Calendar,
  ClipboardList,
  Globe,
  Home,
  KeyRound,
  LogOut,
  Menu,
  MessageSquare,
  Settings,
  ShieldCheck,
  X,
} from "lucide-react";

interface AdminHeaderProps {
  role?: "ADMIN" | "SECRETARY" | "MEMBER";
  displayName?: string;
}

export function AdminHeader({ role = "ADMIN", displayName }: AdminHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [lang, setLang] = useState<"en" | "id">("en");
  const drawerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setMenuOpen(false);
    }
    function onClickOutside(e: MouseEvent) {
      if (menuOpen && drawerRef.current && !drawerRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onClickOutside);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onClickOutside);
    };
  }, [menuOpen]);

  async function logout() {
    await fetch("/api/auth/login", { method: "DELETE" });
    router.push("/community/login");
    router.refresh();
  }

  const navItemCls = (href: string) => {
    const active = href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
    return `flex min-h-[40px] items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
      active
        ? "bg-[#e8f0fe] font-semibold text-[#0b57d0]"
        : "text-[#1f1f1f] hover:bg-slate-50"
    }`;
  };

  return (
    <header ref={drawerRef} className="sticky top-0 z-40 border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        <Link href="/community" className="flex min-w-0 items-center gap-2.5">
          <img
            src="/aa-logo.jpg"
            alt="A.A. Indonesia"
            className="h-8 w-8 shrink-0 rounded-full bg-white object-cover p-0.5 ring-1 ring-[#0b57d0]/30 contrast-125 brightness-90 sm:h-9 sm:w-9"
          />
          <span className="truncate text-sm font-bold tracking-tight text-[#1f1f1f] sm:text-base">
            Indonesia Fellowship
          </span>
        </Link>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setLang((l) => (l === "en" ? "id" : "en"))}
            aria-label="Switch language"
            className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-[#1f1f1f] transition hover:border-[#0b57d0] hover:text-[#0b57d0]"
          >
            {lang.toUpperCase()}
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-[#1f1f1f] transition hover:border-[#0b57d0] hover:text-[#0b57d0]"
          >
            {menuOpen ? <X className="h-4 w-4" strokeWidth={1.75} /> : <Menu className="h-4 w-4" strokeWidth={1.75} />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="border-t border-slate-200 bg-white">
          <nav
            aria-label="Admin and community navigation"
            className="mx-auto max-h-[calc(100vh-4.5rem)] max-w-6xl space-y-3 overflow-y-auto px-4 py-3 sm:px-6"
          >
            {displayName && (
              <div className="flex items-center justify-between border-b border-slate-100 pb-2 text-xs text-[#444746]">
                <span className="font-semibold text-[#1f1f1f]">{displayName}</span>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#444746]">
                  {role}
                </span>
              </div>
            )}

            <div className="space-y-1">
              <p className="px-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400">Community</p>
              <Link href="/community" onClick={() => setMenuOpen(false)} className={navItemCls("/community")}>
                <Home className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span>Community</span>
              </Link>
              <Link href="/community/groups" onClick={() => setMenuOpen(false)} className={navItemCls("/community/groups")}>
                <MessageSquare className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span>Communities</span>
              </Link>
              <Link href="/community/my-listings" onClick={() => setMenuOpen(false)} className={navItemCls("/community/my-listings")}>
                <ClipboardList className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span>My Listings</span>
              </Link>
              <Link href="/community/settings" onClick={() => setMenuOpen(false)} className={navItemCls("/community/settings")}>
                <Settings className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span>Settings</span>
              </Link>
            </div>

            {(role === "ADMIN" || role === "SECRETARY") && (
              <div className="space-y-1 border-t border-slate-100 pt-2">
                <p className="px-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Trusted Servant
                </p>
                {role === "ADMIN" && (
                  <>
                    <Link href="/admin" onClick={() => setMenuOpen(false)} className={navItemCls("/admin")}>
                      <ShieldCheck className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                      <span>Moderation</span>
                    </Link>
                    <Link href="/admin/api-keys" onClick={() => setMenuOpen(false)} className={navItemCls("/admin/api-keys")}>
                      <KeyRound className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                      <span>API Keys</span>
                    </Link>
                  </>
                )}
                <Link href="/dashboard/meetings" onClick={() => setMenuOpen(false)} className={navItemCls("/dashboard/meetings")}>
                  <Calendar className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                  <span>Manage Meetings</span>
                </Link>
              </div>
            )}

            <div className="space-y-1 border-t border-slate-100 pt-2">
              <Link
                href={`/${lang}`}
                onClick={() => setMenuOpen(false)}
                className="flex min-h-[40px] items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-[#444746] hover:bg-slate-50 hover:text-[#1f1f1f]"
              >
                <Globe className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span>Public Site</span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  logout();
                }}
                className="flex min-h-[40px] w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-rose-700 hover:bg-rose-50"
              >
                <LogOut className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span>Sign Out</span>
              </button>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
