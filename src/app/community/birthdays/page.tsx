"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Cake, Search, Users } from "lucide-react";
import { AdminHeader } from "@/components/AdminHeader";

interface BirthdayRecord {
  id: string;
  displayName: string;
  availableToSponsor: boolean;
  homeGroup: string | null;
  sobrietyDateIso: string;
  daysSober: number;
  durationLabel: string;
  nextMonthlyMilestone: string;
  nextYearlyMilestone: string;
  upcomingThisMonth: boolean;
  upcomingType: "YEARLY" | "MONTHLY" | null;
}

export default function CommunityBirthdaysPage() {
  const router = useRouter();
  const [records, setRecords] = useState<BirthdayRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [viewer, setViewer] = useState<{ displayName: string; role: "ADMIN" | "SECRETARY" | "MEMBER" }>({
    displayName: "",
    role: "MEMBER",
  });

  useEffect(() => {
    Promise.all([fetch("/api/auth/me"), fetch("/api/community/birthdays")]).then(async ([meRes, bRes]) => {
      if (bRes.status === 401 || bRes.status === 403) {
        router.push("/community/login");
        return;
      }
      if (meRes.ok) {
        const me = (await meRes.json()) as { user?: { displayName: string; role: "ADMIN" | "SECRETARY" | "MEMBER" } };
        if (me.user) setViewer(me.user);
      }
      if (bRes.ok) {
        const data = (await bRes.json()) as { records?: BirthdayRecord[] };
        setRecords(data.records ?? []);
      }
      setLoading(false);
    });
  }, [router]);

  const upcoming = useMemo(() => records.filter((r) => r.upcomingThisMonth), [records]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return records;
    return records.filter(
      (r) =>
        r.displayName.toLowerCase().includes(q) ||
        r.sobrietyDateIso.includes(q) ||
        (r.homeGroup && r.homeGroup.toLowerCase().includes(q))
    );
  }, [records, search]);

  return (
    <div className="min-h-screen bg-[#f8f9fa]">
      <AdminHeader role={viewer.role} displayName={viewer.displayName} />

      <main className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-[#1f1f1f]">
              <Cake className="h-5 w-5 text-[#0b57d0]" strokeWidth={1.75} />
              <span>AA Birthdays &amp; Sobriety Milestones</span>
            </h1>
            <p className="text-xs text-[#444746]">
              Celebrating recovery milestones across the fellowship (WIB / Asia-Jakarta time).
            </p>
          </div>
          <Link
            href="/community/sponsors"
            className="inline-flex w-fit shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#0b57d0] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0842a0]"
          >
            <Users className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Sponsors</span>
          </Link>
        </div>

        {/* Upcoming Milestones This Month */}
        {upcoming.length > 0 && (
          <section className="rounded-xl border border-amber-200 bg-amber-50/50 p-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-amber-900">
              Upcoming Milestones This Month ({upcoming.length})
            </h2>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {upcoming.map((u) => (
                <div
                  key={u.id}
                  className="inline-flex items-center gap-2 rounded-lg border border-amber-200 bg-white px-3 py-1.5 text-xs"
                >
                  <span className="font-semibold text-[#1f1f1f]">{u.displayName}</span>
                  <span className="text-[#444746]">
                    {u.upcomingType === "YEARLY" ? `Anniversary (${u.nextYearlyMilestone})` : `Monthly (${u.nextMonthlyMilestone})`}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Searchable Table */}
        <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-[#1f1f1f]">
              Fellowship Sobriety List ({filtered.length})
            </h2>
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name or date..."
                className="w-full rounded-lg border border-slate-200 bg-[#f8f9fa] py-1.5 pl-9 pr-3 text-xs text-[#1f1f1f] outline-none focus:border-[#0b57d0]"
              />
            </div>
          </div>

          {loading ? (
            <p className="py-6 text-center text-xs text-[#444746]">Loading milestones...</p>
          ) : filtered.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#444746]">No matching records found.</p>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-[#444746]">
                    <th className="py-2.5 pr-3">Name</th>
                    <th className="py-2.5 px-3">Sobriety Date</th>
                    <th className="py-2.5 px-3">Duration</th>
                    <th className="py-2.5 px-3">Days Sober</th>
                    <th className="py-2.5 px-3">Next Monthly</th>
                    <th className="py-2.5 pl-3">Next Yearly</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 pr-3 font-semibold text-[#1f1f1f]">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span>{r.displayName}</span>
                          {r.availableToSponsor && (
                            <span className="rounded-md bg-[#e8f0fe] px-2 py-0.5 text-[10px] font-semibold text-[#0b57d0]">
                              Sponsor
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-[#444746]">{r.sobrietyDateIso}</td>
                      <td className="py-2.5 px-3 text-[#1f1f1f]">{r.durationLabel}</td>
                      <td className="py-2.5 px-3 font-semibold text-[#0b57d0]">{r.daysSober.toLocaleString()}</td>
                      <td className="py-2.5 px-3 text-[#444746]">{r.nextMonthlyMilestone}</td>
                      <td className="py-2.5 pl-3 text-[#444746]">{r.nextYearlyMilestone}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
