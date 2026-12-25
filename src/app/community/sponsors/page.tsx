"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, Users, X } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { MemberAvatar } from "@/components/MemberAvatar";
import { COUNTRY_OPTIONS, CountryFlag } from "@/components/CountryFlag";

interface SponsorCardData {
  id: string;
  memberId: string | null;
  displayName: string;
  avatarUrl: string | null;
  countryCode: string | null;
  languages: string[];
  bio: string | null;
  homeGroup: string | null;
  durationLabel: string | null;
  daysSober: number | null;
  availableToSponsor: boolean;
}

export default function CommunitySponsorsPage() {
  const router = useRouter();
  const { t } = useLanguage();
  const [sponsors, setSponsors] = useState<SponsorCardData[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetch("/api/community/sponsors").then(async (res) => {
      if (res.status === 401 || res.status === 403) {
        router.push("/community/login");
        return;
      }
      if (res.ok) {
        const data = (await res.json()) as { sponsors?: SponsorCardData[] };
        setSponsors(data.sponsors ?? []);
      }
      setLoading(false);
    });
  }, [router]);

  const filteredSponsors = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sponsors;

    return sponsors.filter((s) => {
      const countryName = s.countryCode
        ? COUNTRY_OPTIONS.find((c) => c.code === s.countryCode?.toUpperCase())?.name ?? ""
        : "";
      const haystack = [
        s.displayName,
        s.homeGroup ?? "",
        s.languages.join(" "),
        s.countryCode ?? "",
        countryName,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [sponsors, search]);

  const renderCardContent = (s: SponsorCardData) => (
    <>
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <MemberAvatar
              displayName={s.displayName}
              avatarUrl={s.avatarUrl}
              size="sm"
            />
            <div className="flex min-w-0 items-center gap-1.5">
              <span className="truncate text-sm font-bold text-[#1f1f1f] group-hover:text-[#0b57d0]">
                {s.displayName}
              </span>
              <CountryFlag code={s.countryCode} className="h-3.5 w-5" />
            </div>
          </div>
          <span className="shrink-0 rounded-md bg-[#e8f0fe] px-2 py-0.5 text-[10px] font-semibold text-[#0b57d0]">
            {t.sponsors.availableBadge}
          </span>
        </div>

        {(s.durationLabel || s.homeGroup) && (
          <div className="mt-3 space-y-0.5 text-xs text-[#444746]">
            {s.durationLabel && s.daysSober != null && (
              <p>
                {t.sponsors.sobrietyLabel}{" "}
                <strong className="text-[#1f1f1f]">{s.durationLabel}</strong> (
                {s.daysSober.toLocaleString()} {t.sponsors.daysLabel})
              </p>
            )}
            {s.homeGroup && (
              <p>
                {t.sponsors.homeGroupLabel}{" "}
                <strong className="text-[#1f1f1f]">{s.homeGroup}</strong>
              </p>
            )}
          </div>
        )}

        {s.languages.length > 0 && (
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-[#444746]">
              {t.sponsors.languagesLabel}
            </span>
            {s.languages.map((lang) => (
              <span
                key={lang}
                className="rounded-md border border-slate-200 bg-[#f8f9fa] px-2 py-0.5 text-[11px] font-medium text-[#1f1f1f]"
              >
                {lang}
              </span>
            ))}
          </div>
        )}

        {s.bio && (
          <p className="mt-2.5 line-clamp-3 text-xs leading-relaxed text-[#444746]">
            {s.bio}
          </p>
        )}
      </div>

      {s.memberId && (
        <div className="mt-3 border-t border-slate-100 pt-2.5 text-[11px] font-semibold text-[#0b57d0] group-hover:underline">
          {t.sponsors.viewProfile}
        </div>
      )}
    </>
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-[#1f1f1f]">
          <Users className="h-5 w-5 text-[#0b57d0]" strokeWidth={1.75} />
          <span>{t.sponsors.title}</span>
        </h1>
        <p className="text-xs text-[#444746]">{t.sponsors.subtitle}</p>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        {loading ? (
          <p className="py-6 text-center text-xs text-[#444746]">{t.sponsors.loading}</p>
        ) : sponsors.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-sm font-semibold text-[#1f1f1f]">{t.sponsors.emptyTitle}</p>
            <p className="mt-1 text-xs text-[#444746]">
              {t.sponsors.emptyBodyPrefix}
              <Link
                href="/community/settings"
                className="font-semibold text-[#0b57d0] hover:underline"
              >
                {t.sponsors.emptyBodyLink}
              </Link>
              {t.sponsors.emptyBodySuffix}
            </p>
          </div>
        ) : (
          <>
            <div className="relative mb-4 w-full sm:max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.sponsors.searchPlaceholder}
                className="w-full rounded-lg border border-slate-200 bg-[#f8f9fa] py-1.5 pl-9 pr-8 text-xs text-[#1f1f1f] outline-none focus:border-[#0b57d0]"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                  className="absolute right-2 top-1.5 rounded p-0.5 text-slate-400 hover:bg-slate-200/70 hover:text-[#1f1f1f]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {filteredSponsors.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#444746]">{t.sponsors.noMatch}</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {filteredSponsors.map((s) =>
                  s.memberId ? (
                    <Link
                      key={s.id}
                      href={`/community/members/${s.memberId}`}
                      className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 text-xs transition hover:border-[#0b57d0]/50 hover:bg-[#f8faff]"
                    >
                      {renderCardContent(s)}
                    </Link>
                  ) : (
                    <div
                      key={s.id}
                      className="flex flex-col justify-between rounded-xl border border-slate-200 bg-[#f8f9fa] p-4 text-xs"
                    >
                      {renderCardContent(s)}
                    </div>
                  )
                )}
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
