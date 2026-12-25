"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Users } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";

interface SponsorRecord {
  id: string;
  displayName: string;
  availableToSponsor: boolean;
  homeGroup: string | null;
  durationLabel: string | null;
  daysSober: number | null;
}

export default function CommunitySponsorsPage() {
  const router = useRouter();
  const { t } = useLanguage();
  const [records, setRecords] = useState<SponsorRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/community/birthdays").then(async (bRes) => {
      if (bRes.status === 401 || bRes.status === 403) {
        router.push("/community/login");
        return;
      }
      if (bRes.ok) {
        const data = (await bRes.json()) as {
          records?: SponsorRecord[];
          userSponsors?: SponsorRecord[];
        };
        setRecords([...(data.records ?? []), ...(data.userSponsors ?? [])]);
      }
      setLoading(false);
    });
  }, [router]);

  const sponsors = useMemo(() => records.filter((r) => r.availableToSponsor), [records]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-[#1f1f1f]">
          <Users className="h-5 w-5 text-[#0b57d0]" strokeWidth={1.75} />
          <span>{t.sponsors.title}</span>
        </h1>
        <p className="text-xs text-[#444746]">
          {t.sponsors.subtitle}
        </p>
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
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {sponsors.map((s) => (
              <div key={s.id} className="rounded-xl border border-slate-200 bg-[#f8f9fa] p-4 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[#1f1f1f]">{s.displayName}</span>
                  <span className="rounded-md bg-[#e8f0fe] px-2 py-0.5 text-[10px] font-semibold text-[#0b57d0]">
                    {t.sponsors.availableBadge}
                  </span>
                </div>
                {s.durationLabel && s.daysSober != null && (
                  <p className="mt-1.5 text-[#444746]">
                    {t.sponsors.sobrietyLabel}{" "}
                    <strong className="text-[#1f1f1f]">{s.durationLabel}</strong> (
                    {s.daysSober.toLocaleString()} {t.sponsors.daysLabel})
                  </p>
                )}
                {s.homeGroup && (
                  <p className="mt-0.5 text-[#444746]">
                    {t.sponsors.homeGroupLabel}{" "}
                    <strong className="text-[#1f1f1f]">{s.homeGroup}</strong>
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
