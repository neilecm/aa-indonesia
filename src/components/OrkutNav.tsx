"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  BookOpen,
  Calendar,
  Globe,
  ImageIcon,
  LogOut,
  Menu,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from "lucide-react";

import { useLanguage } from "./LanguageProvider";

export function OrkutNav({
  displayName,
  role,
}: {
  displayName: string;
  role: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const { locale, toggleLocale, t } = useLanguage();

  async function logout() {
    await fetch("/api/auth/me", { method: "DELETE" });
    router.push("/en");
    router.refresh();
  }

  const rowCls = (href: string) => {
    const active = href === "/community" ? pathname === "/community" : pathname.startsWith(href);
    return `flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
      active
        ? "bg-[#e8f0fe] text-[#0b57d0]"
        : "text-[#1f1f1f] hover:bg-gray-100/80"
    }`;
  };

  const iconCls = (href: string) => {
    const active = href === "/community" ? pathname === "/community" : pathname.startsWith(href);
    return `h-4 w-4 shrink-0 ${active ? "text-[#0b57d0]" : "text-gray-600"}`;
  };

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
            onClick={toggleLocale}
            aria-label="Switch language"
            className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-[#1f1f1f] transition hover:border-[#0b57d0] hover:text-[#0b57d0]"
          >
            {locale.toUpperCase()}
          </button>
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "Close community menu" : "Open community menu"}
            data-testid="community-menu-btn"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-[#1f1f1f] transition hover:border-[#0b57d0] hover:text-[#0b57d0]"
          >
            {menuOpen ? (
              <X strokeWidth={1.75} className="h-4 w-4" />
            ) : (
              <Menu strokeWidth={1.75} className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* Collapsible Community Drawer */}
      {menuOpen && (
        <div className="mx-auto flex max-w-6xl justify-end px-3.5 sm:px-4">
          <nav className="absolute z-30 mt-1.5 flex max-h-[calc(100vh-4.5rem)] w-max min-w-[220px] max-w-[calc(100vw-2rem)] flex-col gap-0.5 overflow-y-auto rounded-2xl border border-gray-200 bg-white/95 p-2 text-[#1f1f1f] shadow-sm backdrop-blur-md">
            <Link href="/community" onClick={() => setMenuOpen(false)} className={rowCls("/community")}>
              <Sparkles strokeWidth={1.75} className={iconCls("/community")} />
              <span>{t.nav.home}</span>
            </Link>
            <Link href="/community/members" onClick={() => setMenuOpen(false)} className={rowCls("/community/members")}>
              <Users strokeWidth={1.75} className={iconCls("/community/members")} />
              <span>{t.nav.members}</span>
            </Link>
            <Link href="/community/groups" onClick={() => setMenuOpen(false)} className={rowCls("/community/groups")}>
              <svg className={iconCls("/community/groups")} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-4 4v-4z" />
              </svg>
              <span>{t.nav.communities}</span>
            </Link>
            <Link href="/community/books" onClick={() => setMenuOpen(false)} className={rowCls("/community/books")}>
              <BookOpen strokeWidth={1.75} className={iconCls("/community/books")} />
              <span>{t.nav.bookshelf}</span>
            </Link>
            <Link href="/community/albums" onClick={() => setMenuOpen(false)} className={rowCls("/community/albums")}>
              <ImageIcon strokeWidth={1.75} className={iconCls("/community/albums")} />
              <span>{t.nav.photosVideos}</span>
            </Link>
            <Link href="/community/my-listings" onClick={() => setMenuOpen(false)} className={rowCls("/community/my-listings")}>
              <svg className={iconCls("/community/my-listings")} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
              </svg>
              <span>{t.nav.myListings}</span>
            </Link>
            <Link href="/community/birthdays" onClick={() => setMenuOpen(false)} className={rowCls("/community/birthdays")}>
              <svg className={iconCls("/community/birthdays")} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M20 21v-8a2 2 0 00-2-2H6a2 2 0 00-2 2v8M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1M2 21h20M12 8v3M12 4a1 1 0 100 2 1 1 0 000-2z" />
              </svg>
              <span>{t.nav.birthdays}</span>
            </Link>
            <Link href="/community/sponsors" onClick={() => setMenuOpen(false)} className={rowCls("/community/sponsors")}>
              <Users strokeWidth={1.75} className={iconCls("/community/sponsors")} />
              <span>{t.nav.sponsors}</span>
            </Link>
            <Link href="/community/settings" onClick={() => setMenuOpen(false)} className={rowCls("/community/settings")}>
              <ShieldCheck strokeWidth={1.75} className={iconCls("/community/settings")} />
              <span>{t.nav.editProfile}</span>
            </Link>

            {(role === "ADMIN" || role === "SECRETARY") && (
              <>
                <div className="my-1.5 border-t border-gray-100" />
                <Link href="/dashboard/meetings" onClick={() => setMenuOpen(false)} className={rowCls("/dashboard/meetings")}>
                  <Calendar strokeWidth={1.75} className={iconCls("/dashboard/meetings")} />
                  <span>{t.nav.manageMeetings}</span>
                </Link>
                {role === "ADMIN" && (
                  <Link href="/admin" onClick={() => setMenuOpen(false)} className={rowCls("/admin")}>
                    <ShieldCheck strokeWidth={1.75} className={iconCls("/admin")} />
                    <span>{t.nav.adminPanel}</span>
                  </Link>
                )}
              </>
            )}

            <div className="my-1.5 border-t border-gray-100" />
            <Link
              href={`/${locale}`}
              onClick={() => setMenuOpen(false)}
              className="flex w-full items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-[#1f1f1f] transition-colors hover:bg-gray-100/80"
            >
              <Globe strokeWidth={1.75} className="h-4 w-4 shrink-0 text-gray-600" />
              <span>{t.nav.publicSite}</span>
            </Link>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                logout();
              }}
              className="flex w-full items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2 text-left text-sm font-medium text-[#1f1f1f] transition-colors hover:bg-gray-100/80"
            >
              <LogOut strokeWidth={1.75} className="h-4 w-4 shrink-0 text-gray-600" />
              <span>{t.nav.signOut} ({displayName})</span>
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
