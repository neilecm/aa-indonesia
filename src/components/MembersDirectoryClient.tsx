"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { PublicMemberProfile } from "@/lib/privacy";
import { WhatsAppIcon } from "@/components/Icons";
import { MemberAvatar } from "@/components/MemberAvatar";
import {
  CountryFlag,
  LanguagePills,
  parseLanguagesList,
} from "@/components/CountryFlag";
import { useLanguage } from "@/components/LanguageProvider";

interface MembersDirectoryClientProps {
  members: PublicMemberProfile[];
}

export function MembersDirectoryClient({ members }: MembersDirectoryClientProps) {
  const { t } = useLanguage();
  const [query, setQuery] = useState("");
  const [selectedLanguage, setSelectedLanguage] = useState("");
  const [only12Step, setOnly12Step] = useState(false);

  const availableLanguages = useMemo(() => {
    const map = new Map<string, string>();
    for (const m of members) {
      for (const lang of parseLanguagesList(m.languages)) {
        const key = lang.toLowerCase();
        if (!map.has(key)) {
          map.set(key, lang);
        }
      }
    }
    return Array.from(map.values()).sort((a, b) => a.localeCompare(b));
  }, [members]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const langLower = selectedLanguage.toLowerCase();

    return members.filter((m) => {
      if (only12Step && !m.available12Step) {
        return false;
      }

      if (langLower) {
        const memberLangs = parseLanguagesList(m.languages).map((l) =>
          l.toLowerCase()
        );
        if (!memberLangs.includes(langLower)) {
          return false;
        }
      }

      if (q) {
        const haystack = [
          m.displayName,
          m.homeGroup ?? "",
          m.bio ?? "",
          m.languages ?? "",
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) {
          return false;
        }
      }

      return true;
    });
  }, [members, query, selectedLanguage, only12Step]);

  const hasActiveFilters = Boolean(
    query.trim() || selectedLanguage || only12Step
  );

  const clearFilters = () => {
    setQuery("");
    setSelectedLanguage("");
    setOnly12Step(false);
  };

  const countLabel =
    filtered.length === 1
      ? `1 ${t.members.memberSingular}`
      : `${filtered.length} ${t.members.memberPlural}`;

  return (
    <div className="space-y-4">
      <div className="rounded-3xl border border-slate-200/80 bg-white p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h1 className="text-xl font-semibold text-[#1f1f1f]">
              {t.members.title}
            </h1>
            <p className="mt-1 text-xs text-[#444746]">{t.members.subtitle}</p>
          </div>
          <span className="w-fit shrink-0 text-xs font-medium text-[#444746]">
            {countLabel}
          </span>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <div className="relative min-w-[220px] flex-1">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" strokeLinecap="round" />
            </svg>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.members.searchPlaceholder}
              aria-label={t.members.searchPlaceholder}
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-[#1f1f1f] placeholder:text-slate-400 focus:border-[#0b57d0] focus:outline-none"
            />
          </div>

          <select
            value={selectedLanguage}
            onChange={(e) => setSelectedLanguage(e.target.value)}
            aria-label={t.members.allLanguages}
            className="w-fit rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-[#1f1f1f] focus:border-[#0b57d0] focus:outline-none"
          >
            <option value="">{t.members.allLanguages}</option>
            {availableLanguages.map((lang) => (
              <option key={lang} value={lang}>
                {lang}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setOnly12Step((prev) => !prev)}
            aria-pressed={only12Step}
            className={`inline-flex w-fit shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border px-3 py-2 text-xs font-medium transition ${
              only12Step
                ? "border-[#0b57d0] bg-[#e8f0fe] text-[#0b57d0]"
                : "border-slate-200 bg-white text-[#444746] hover:border-slate-300 hover:text-[#1f1f1f]"
            }`}
          >
            {only12Step && (
              <svg
                viewBox="0 0 20 20"
                fill="currentColor"
                className="h-3.5 w-3.5"
                aria-hidden="true"
              >
                <path
                  fillRule="evenodd"
                  d="M16.704 5.29a1 1 0 0 1 .006 1.414l-7.25 7.3a1 1 0 0 1-1.42 0l-3.25-3.27a1 1 0 1 1 1.42-1.41l2.54 2.556 6.54-6.584a1 1 0 0 1 1.414-.006Z"
                  clipRule="evenodd"
                />
              </svg>
            )}
            <span>{t.members.available12Step}</span>
          </button>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="w-fit shrink-0 whitespace-nowrap rounded-xl px-2.5 py-2 text-xs font-medium text-[#0b57d0] hover:bg-[#e8f0fe]/60"
            >
              {t.members.clearFilters}
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-slate-200/80 bg-white p-10 text-center">
          <p className="text-sm font-semibold text-[#1f1f1f]">
            {t.members.emptyTitle}
          </p>
          <p className="mt-1 text-xs text-[#444746]">{t.members.emptyBody}</p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 inline-flex w-fit items-center rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-[#0b57d0] hover:border-[#0b57d0]"
            >
              {t.members.clearFilters}
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((m) => (
            <Link
              key={m.id}
              href={`/community/members/${m.id}`}
              className="rounded-3xl border border-slate-200/80 bg-white p-5 transition hover:border-[#0b57d0]/40 hover:bg-[#f0f4f9]/40"
            >
              <div className="flex items-center gap-3">
                <MemberAvatar
                  displayName={m.displayName}
                  avatarUrl={m.avatarUrl}
                  size="md"
                />
                <div className="min-w-0">
                  <h2 className="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-[#1f1f1f]">
                    <CountryFlag code={m.countryCode} />
                    <span>{m.displayName}</span>
                  </h2>
                  {m.homeGroup && (
                    <p className="text-xs text-[#444746]">{m.homeGroup}</p>
                  )}
                </div>
              </div>
              {m.bio && (
                <p className="mt-2.5 line-clamp-2 text-xs text-[#444746]">
                  {m.bio}
                </p>
              )}
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                {m.available12Step && (
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-medium text-emerald-800">
                    {t.members.available12Step}
                  </span>
                )}
                {m.whatsapp && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-medium text-emerald-800">
                    <WhatsAppIcon className="h-3 w-3 text-emerald-600" />
                    <span>WhatsApp</span>
                  </span>
                )}
                <LanguagePills languages={m.languages} />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
