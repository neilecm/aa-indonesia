"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeftRight, Calendar, Globe, HeartHandshake, Info, LogOut, MapPin, Menu, Phone, ShieldCheck, Users, X } from "lucide-react";
import { getDictionaries, type Locale } from "@/lib/i18n";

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
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const t = getDictionaries(locale);
  const otherLocale: Locale = locale === "en" ? "id" : "en";
  const otherPath = `/${otherLocale}${currentPath}`;

  async function logout() {
    await fetch("/api/auth/me", { method: "DELETE" });
    setMenuOpen(false);
    router.refresh();
  }

  const navItems = [
    { href: `/${locale}/meetings`, label: t.nav.meetings, icon: MapPin },
    { href: `/${locale}/contact`, label: t.nav.contact, icon: Phone },
    { href: `/${locale}/resources`, label: t.nav.resources, icon: Info },
    { href: `/${locale}/loners`, label: t.nav.loners, icon: Users },
    { href: `/${locale}/al-anon`, label: t.nav.alAnon, icon: HeartHandshake },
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
          <Link
            href={otherPath}
            aria-label={locale === "en" ? "Ganti ke Bahasa Indonesia" : "Switch to English"}
            className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-[#1f1f1f] transition hover:border-[#0b57d0] hover:text-[#0b57d0]"
          >
            {locale.toUpperCase()}
          </Link>

          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            data-testid="public-menu-btn"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-[#1f1f1f] transition hover:border-[#0b57d0] hover:text-[#0b57d0]"
          >
            {menuOpen ? (
              <X strokeWidth={1.75} className="h-4 w-4" />
            ) : (
              <Menu strokeWidth={1.75} className="h-4 w-4" />
            )}
          </button>

          {menuOpen && (
            <nav className="absolute right-0 top-11 z-30 flex w-max min-w-[220px] max-w-[calc(100vw-2rem)] flex-col gap-0.5 rounded-2xl border border-gray-200 bg-white/95 p-2 shadow-sm backdrop-blur-md">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
                    className="flex w-full items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-[#1f1f1f] transition-colors hover:bg-gray-100/80"
                  >
                    <Icon strokeWidth={1.75} className="h-4 w-4 shrink-0 text-gray-600" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}

              <div className="my-1.5 border-t border-gray-100" />

              {canManage && (
                <Link
                  href="/dashboard/meetings"
                  onClick={() => setMenuOpen(false)}
                  className="flex w-full items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-[#1f1f1f] transition-colors hover:bg-gray-100/80"
                >
                  <Calendar strokeWidth={1.75} className="h-4 w-4 shrink-0 text-gray-600" />
                  <span>{t.nav.manage}</span>
                </Link>
              )}
              <Link
                href={isLoggedIn ? "/community" : "/community/login"}
                onClick={() => setMenuOpen(false)}
                className="flex w-full items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-[#1f1f1f] transition-colors hover:bg-gray-100/80"
              >
                <ShieldCheck strokeWidth={1.75} className="h-4 w-4 shrink-0 text-gray-600" />
                <span>{isLoggedIn ? t.nav.community : t.nav.login}</span>
              </Link>
              <Link
                href={otherPath}
                onClick={() => setMenuOpen(false)}
                className="flex w-full items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-[#1f1f1f] transition-colors hover:bg-gray-100/80"
              >
                <Globe strokeWidth={1.75} className="h-4 w-4 shrink-0 text-gray-600" />
                <span>{locale === "en" ? "Ganti ke Bahasa Indonesia" : "Switch to English"}</span>
              </Link>
              {isLoggedIn && (
                <>
                  <div className="my-1.5 border-t border-gray-100" />
                  <Link
                    href="/community/login"
                    onClick={() => setMenuOpen(false)}
                    className="flex w-full items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-[#1f1f1f] transition-colors hover:bg-gray-100/80"
                  >
                    <ArrowLeftRight strokeWidth={1.75} className="h-4 w-4 shrink-0 text-gray-600" />
                    <span>{t.nav.switchAccount}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => void logout()}
                    className="flex w-full items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2 text-left text-sm font-medium text-rose-700 transition-colors hover:bg-rose-50"
                  >
                    <LogOut strokeWidth={1.75} className="h-4 w-4 shrink-0 text-rose-600" />
                    <span>{t.nav.signOut}</span>
                  </button>
                </>
              )}
            </nav>
          )}
        </div>
      </div>
    </header>
  );
}
