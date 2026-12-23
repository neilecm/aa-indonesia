"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  BookOpen,
  Calendar,
  ImageIcon,
  Menu,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from "./Icons";

export function OrkutNav({
  displayName,
  role,
}: {
  displayName: string;
  role: string;
}) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [lang, setLang] = useState<"en" | "id">("en");

  async function logout() {
    await fetch("/api/auth/me", { method: "DELETE" });
    router.push("/en");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 text-[#1f1f1f] backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3.5 py-2.5 sm:px-4">
        <Link href="/community" className="flex min-w-0 items-center gap-2.5 text-sm font-bold tracking-tight text-[#1f1f1f] sm:text-base">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/aa-logo.jpg"
            alt="AA Unity Service Recovery logo"
            className="h-8 w-8 shrink-0 rounded-full bg-white object-cover p-0.5 ring-1 ring-[#0b57d0]/30 contrast-125 brightness-90 sm:h-9 sm:w-9"
          />
          <span className="truncate">
            <span className="text-[#0b57d0]">Indonesia</span> Fellowship
          </span>
        </Link>

        <div className="relative flex shrink-0 items-center gap-2 text-xs">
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
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "Close community menu" : "Open community menu"}
            data-testid="community-menu-btn"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-[#1f1f1f] transition hover:bg-[#f0f4f9]"
          >
            {menuOpen ? (
              <X strokeWidth={1.75} className="h-5 w-5" />
            ) : (
              <Menu strokeWidth={1.75} className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {/* Collapsible Community Drawer */}
      {menuOpen && (
        <div className="mx-auto flex max-w-6xl justify-end px-3.5 sm:px-4">
          <nav className="absolute z-30 mt-1 flex max-h-[calc(100vh-4.5rem)] w-max min-w-[220px] max-w-[calc(100vw-2rem)] flex-col gap-1 overflow-y-auto rounded-2xl border border-slate-200 bg-[#0b57d0] p-2 pb-3 text-white shadow-xl">
            <Link
              href="/community"
              onClick={() => setMenuOpen(false)}
              className="flex min-h-[44px] items-center gap-2 rounded-2xl px-3.5 py-2 text-sm font-medium text-white hover:bg-white/15"
            >
              <Sparkles strokeWidth={1.75} className="h-4 w-4 shrink-0" />
              <span>Home</span>
            </Link>
            <Link
              href="/community/members"
              onClick={() => setMenuOpen(false)}
              className="flex min-h-[44px] items-center gap-2 rounded-2xl px-3.5 py-2 text-sm font-medium text-white hover:bg-white/15"
            >
              <Users strokeWidth={1.75} className="h-4 w-4 shrink-0" />
              <span>Members</span>
            </Link>
            <Link
              href="/community/groups"
              onClick={() => setMenuOpen(false)}
              className="flex min-h-[44px] items-center gap-2 rounded-2xl px-3.5 py-2 text-sm font-medium text-white hover:bg-white/15"
            >
              <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-4 4v-4z" />
              </svg>
              <span>Communities</span>
            </Link>
            <Link
              href="/community/books"
              onClick={() => setMenuOpen(false)}
              className="flex min-h-[44px] items-center gap-2 rounded-2xl px-3.5 py-2 text-sm font-medium text-white hover:bg-white/15"
            >
              <BookOpen strokeWidth={1.75} className="h-4 w-4 shrink-0" />
              <span>Bookshelf</span>
            </Link>
            <Link
              href="/community/albums"
              onClick={() => setMenuOpen(false)}
              className="flex min-h-[44px] items-center gap-2 rounded-2xl px-3.5 py-2 text-sm font-medium text-white hover:bg-white/15"
            >
              <ImageIcon strokeWidth={1.75} className="h-4 w-4 shrink-0" />
              <span>Photos &amp; Videos</span>
            </Link>
            <Link
              href="/community/my-listings"
              onClick={() => setMenuOpen(false)}
              className="flex min-h-[44px] items-center gap-2 rounded-2xl px-3.5 py-2 text-sm font-medium text-white hover:bg-white/15"
            >
              <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
              </svg>
              <span>My Listings</span>
            </Link>
            <Link
              href="/community/birthdays"
              onClick={() => setMenuOpen(false)}
              className="flex min-h-[44px] items-center gap-2 rounded-2xl px-3.5 py-2 text-sm font-medium text-white hover:bg-white/15"
            >
              <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M20 21v-8a2 2 0 00-2-2H6a2 2 0 00-2 2v8M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1M2 21h20M12 8v3M12 4a1 1 0 100 2 1 1 0 000-2z" />
              </svg>
              <span>Birthdays</span>
            </Link>
            <Link
              href="/community/sponsors"
              onClick={() => setMenuOpen(false)}
              className="flex min-h-[44px] items-center gap-2 rounded-2xl px-3.5 py-2 text-sm font-medium text-white hover:bg-white/15"
            >
              <Users strokeWidth={1.75} className="h-4 w-4 shrink-0" />
              <span>Sponsors</span>
            </Link>
            <Link
              href="/community/settings"
              onClick={() => setMenuOpen(false)}
              className="flex min-h-[44px] items-center gap-2 rounded-2xl px-3.5 py-2 text-sm font-medium text-white hover:bg-white/15"
            >
              <ShieldCheck strokeWidth={1.75} className="h-4 w-4" />
              <span>Edit Profile</span>
            </Link>
            {(role === "ADMIN" || role === "SECRETARY") && (
              <Link
                href="/dashboard/meetings"
                onClick={() => setMenuOpen(false)}
                className="flex min-h-[44px] items-center gap-2 rounded-2xl bg-white/15 px-3.5 py-2 text-sm font-semibold text-white"
              >
                <Calendar strokeWidth={1.75} className="h-4 w-4" />
                <span>Manage Meetings</span>
              </Link>
            )}
            {(role === "ADMIN" || role === "SECRETARY") && (
              <Link
                href="/admin"
                onClick={() => setMenuOpen(false)}
                className="flex min-h-[44px] items-center gap-2 rounded-2xl bg-[#d9468f] px-3.5 py-2 text-sm font-semibold text-white"
              >
                <span>Admin Panel</span>
              </Link>
            )}
            <Link
              href="/en"
              onClick={() => setMenuOpen(false)}
              className="flex min-h-[44px] items-center justify-center rounded-2xl border border-white/30 px-3.5 py-2 text-sm font-medium text-white sm:hidden"
            >
              Public Site
            </Link>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                logout();
              }}
              className="flex min-h-[44px] items-center justify-center rounded-2xl bg-white/15 px-3.5 py-2 text-sm font-medium text-white hover:bg-white/25"
            >
              Sign Out ({displayName})
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
