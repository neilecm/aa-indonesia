"use client";

import Link from "next/link";
import { useState } from "react";
import { getDictionaries, type Locale } from "@/lib/i18n";
import { Globe, Menu, ShieldCheck, X } from "./Icons";

export function PublicNav({
  locale,
  currentPath = "",
  isLoggedIn = false,
  canManage = false,
}: {
  locale: Locale;
  currentPath?: string;
  isLoggedIn?: boolean;
  canManage?: boolean;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const t = getDictionaries(locale);
  const otherLocale: Locale = locale === "en" ? "id" : "en";
  const otherPath = `/${otherLocale}${currentPath}`;

  const navItems = [
    { href: `/${locale}/meetings`, label: t.nav.meetings },
    { href: `/${locale}/contact`, label: t.nav.contact },
    { href: `/${locale}/resources`, label: t.nav.resources },
    { href: `/${locale}/loners`, label: t.nav.loners },
    { href: `/${locale}/al-anon`, label: t.nav.alAnon },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-[#f8fafd]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3.5 py-2.5 sm:px-4 sm:py-3">
        <Link href={`/${locale}`} className="flex min-w-0 items-center gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/aa-logo.jpg"
            alt="AA Unity Service Recovery logo"
            className="h-9 w-9 shrink-0 rounded-full bg-white object-cover p-0.5 ring-1 ring-slate-200 sm:h-10 sm:w-10"
          />
          <div className="min-w-0">
            <div className="truncate text-xs font-semibold tracking-tight text-[#1f1f1f] sm:text-sm">
              {t.siteTitle}
            </div>
            <div className="text-[10px] text-[#444746] sm:text-[11px]">One Day at a Time</div>
          </div>
        </Link>

        <div className="relative flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            data-testid="public-menu-btn"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-[#1f1f1f] transition hover:bg-[#f0f4f9]"
          >
            {menuOpen ? (
              <X strokeWidth={1.75} className="h-5 w-5" />
            ) : (
              <Menu strokeWidth={1.75} className="h-5 w-5" />
            )}
          </button>

          {menuOpen && (
            <nav className="absolute right-0 top-12 z-30 flex w-max min-w-[220px] max-w-[calc(100vw-2rem)] flex-col gap-1 rounded-2xl border border-slate-200 bg-white p-2 shadow-lg">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="flex min-h-[40px] items-center whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-medium text-[#1f1f1f] transition hover:bg-[#e8f0fe] hover:text-[#0b57d0]"
                >
                  {item.label}
                </Link>
              ))}
              {canManage && (
                <Link
                  href="/dashboard/meetings"
                  onClick={() => setMenuOpen(false)}
                  className="flex min-h-[40px] items-center whitespace-nowrap rounded-xl bg-[#f0f4f9] px-3.5 py-2 text-sm font-semibold text-[#1f1f1f] hover:bg-slate-200"
                >
                  {t.nav.manage}
                </Link>
              )}
              <Link
                href={isLoggedIn ? "/community" : "/community/login"}
                onClick={() => setMenuOpen(false)}
                className="mt-1 flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-xl bg-[#0b57d0] px-3.5 py-2 text-sm font-semibold text-white hover:bg-[#0842a0]"
              >
                <ShieldCheck strokeWidth={1.75} className="h-4 w-4 shrink-0" />
                <span>{isLoggedIn ? t.nav.community : t.nav.login}</span>
              </Link>
              <Link
                href={otherPath}
                onClick={() => setMenuOpen(false)}
                className="mt-1 flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-medium text-[#444746] hover:bg-[#f0f4f9]"
              >
                <Globe strokeWidth={1.75} className="h-4 w-4 shrink-0" />
                <span>{locale === "en" ? "Ganti ke Bahasa Indonesia" : "Switch to English"}</span>
              </Link>
            </nav>
          )}
        </div>
      </div>
    </header>
  );
}
