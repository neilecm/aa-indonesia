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

type SortKey = "closest" | "anniversary" | "longest" | "newest" | "name";

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function getWibTodayIso(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function daysBetweenIso(fromIso: string, toIso: string): number {
  const [y1, m1, d1] = fromIso.split("-").map(Number);
  const [y2, m2, d2] = toIso.split("-").map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
}

function formatCountdown(targetIso: string, todayIso: string): string | null {
  const diff = daysBetweenIso(todayIso, targetIso);
  if (diff < 0 || diff > 30) return null;
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  return `in ${diff} days`;
}

export default function CommunityBirthdaysPage() {
  const router = useRouter();
  const [records, setRecords] = useState<BirthdayRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<SortKey>("closest");
  const [monthFilter, setMonthFilter] = useState<number>(0); // 0 = All Months, 1..12 = Jan..Dec
  const [monthScope, setMonthScope] = useState<"anniversaries" | "all">("anniversaries");
  const [viewer, setViewer] = useState<{ displayName: string; role: "ADMIN" | "SECRETARY" | "MEMBER" }>({
    displayName: "",
    role: "MEMBER",
  });

  const todayIso = useMemo(() => getWibTodayIso(), []);
  const currentWibMonth = useMemo(() => Number(todayIso.slice(5, 7)), [todayIso]);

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

  const upcoming = useMemo(() => {
    return records
      .filter((r) => r.upcomingThisMonth)
      .sort((a, b) => {
        const dateA = a.upcomingType === "YEARLY" ? a.nextYearlyMilestone : a.nextMonthlyMilestone;
        const dateB = b.upcomingType === "YEARLY" ? b.nextYearlyMilestone : b.nextMonthlyMilestone;
        if (dateA !== dateB) return dateA.localeCompare(dateB);
        if (a.upcomingType !== b.upcomingType) return a.upcomingType === "YEARLY" ? -1 : 1;
        return a.displayName.localeCompare(b.displayName);
      });
  }, [records]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = records.filter((r) => {
      if (
        q &&
        !r.displayName.toLowerCase().includes(q) &&
        !r.sobrietyDateIso.includes(q) &&
        !(r.homeGroup && r.homeGroup.toLowerCase().includes(q))
      ) {
        return false;
      }
      if (monthFilter > 0) {
        const yearlyMonth = Number(r.nextYearlyMilestone.slice(5, 7));
        const monthlyMonth = Number(r.nextMonthlyMilestone.slice(5, 7));
        if (monthScope === "anniversaries") {
          if (yearlyMonth !== monthFilter) return false;
        } else {
          if (yearlyMonth !== monthFilter && monthlyMonth !== monthFilter) return false;
        }
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "closest") {
        const soonA = a.nextMonthlyMilestone <= a.nextYearlyMilestone ? a.nextMonthlyMilestone : a.nextYearlyMilestone;
        const soonB = b.nextMonthlyMilestone <= b.nextYearlyMilestone ? b.nextMonthlyMilestone : b.nextYearlyMilestone;
        if (soonA !== soonB) return soonA.localeCompare(soonB);
        const aIsAnniv = a.nextYearlyMilestone === soonA;
        const bIsAnniv = b.nextYearlyMilestone === soonB;
        if (aIsAnniv !== bIsAnniv) return aIsAnniv ? -1 : 1;
        return a.displayName.localeCompare(b.displayName);
      }
      if (sortBy === "anniversary") {
        if (a.nextYearlyMilestone !== b.nextYearlyMilestone) {
          return a.nextYearlyMilestone.localeCompare(b.nextYearlyMilestone);
        }
        return a.displayName.localeCompare(b.displayName);
      }
      if (sortBy === "longest") {
        if (b.daysSober !== a.daysSober) return b.daysSober - a.daysSober;
        return a.displayName.localeCompare(b.displayName);
      }
      if (sortBy === "newest") {
        if (a.daysSober !== b.daysSober) return a.daysSober - b.daysSober;
        return a.displayName.localeCompare(b.displayName);
      }
      return a.displayName.localeCompare(b.displayName);
    });
  }, [records, search, monthFilter, monthScope, sortBy]);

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

        {/* Upcoming Milestones This Month (sorted chronologically) */}
        {upcoming.length > 0 && (
          <section className="rounded-xl border border-amber-200 bg-amber-50/50 p-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-amber-900">
              Upcoming Milestones This Month ({upcoming.length})
            </h2>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {upcoming.map((u) => {
                const targetDate = u.upcomingType === "YEARLY" ? u.nextYearlyMilestone : u.nextMonthlyMilestone;
                const cue = formatCountdown(targetDate, todayIso);
                return (
                  <div
                    key={u.id}
                    className="inline-flex items-center gap-2 rounded-lg border border-amber-200 bg-white px-3 py-1.5 text-xs"
                  >
                    <span className="font-semibold text-[#1f1f1f]">{u.displayName}</span>
                    <span className="text-[#444746]">
                      {u.upcomingType === "YEARLY" ? `Anniversary (${targetDate})` : `Monthly (${targetDate})`}
                    </span>
                    {cue && (
                      <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900">
                        {cue}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Search, Sort & Month Filter */}
        <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <h2 className="text-sm font-bold text-[#1f1f1f]">
              Fellowship Sobriety List ({filtered.length})
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-full sm:w-56">
                <Search className="pointer-events-none absolute left-3 top-2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by name or date..."
                  className="w-full rounded-lg border border-slate-200 bg-[#f8f9fa] py-1.5 pl-9 pr-3 text-xs text-[#1f1f1f] outline-none focus:border-[#0b57d0]"
                />
              </div>

              <select
                aria-label="Sort sobriety list"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortKey)}
                className="w-fit rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#1f1f1f] outline-none focus:border-[#0b57d0]"
              >
                <option value="closest">Sort: Closest Upcoming</option>
                <option value="anniversary">Sort: Next Anniversary</option>
                <option value="longest">Sort: Longest Sobriety</option>
                <option value="newest">Sort: Newest First</option>
                <option value="name">Sort: Name (A–Z)</option>
              </select>

              <select
                aria-label="Filter by month"
                value={monthFilter}
                onChange={(e) => setMonthFilter(Number(e.target.value))}
                className="w-fit rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#1f1f1f] outline-none focus:border-[#0b57d0]"
              >
                <option value={0}>All Months</option>
                {MONTH_NAMES.map((name, idx) => (
                  <option key={name} value={idx + 1}>
                    {name}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setMonthFilter((m) => (m === currentWibMonth ? 0 : currentWibMonth))}
                className={`inline-flex w-fit shrink-0 items-center whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  monthFilter === currentWibMonth
                    ? "bg-[#0b57d0] text-white"
                    : "border border-slate-200 bg-white text-[#444746] hover:border-[#0b57d0] hover:text-[#1f1f1f]"
                }`}
              >
                This Month
              </button>
            </div>
          </div>

          {monthFilter > 0 && (
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-[#444746]">Showing in {MONTH_NAMES[monthFilter - 1]}:</span>
              {(
                [
                  ["anniversaries", "Anniversaries"],
                  ["all", "All Milestones"],
                ] as const
              ).map(([scopeKey, scopeLabel]) => (
                <button
                  key={scopeKey}
                  type="button"
                  onClick={() => setMonthScope(scopeKey)}
                  className={`inline-flex w-fit items-center rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                    monthScope === scopeKey
                      ? "bg-[#e8f0fe] text-[#0b57d0]"
                      : "border border-slate-200 bg-white text-[#444746]"
                  }`}
                >
                  {scopeLabel}
                </button>
              ))}
            </div>
          )}

          {loading ? (
            <p className="py-6 text-center text-xs text-[#444746]">Loading milestones...</p>
          ) : filtered.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#444746]">No matching records found.</p>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[680px] border-collapse text-left text-xs">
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
                  {filtered.map((r) => {
                    const monthlyCue = formatCountdown(r.nextMonthlyMilestone, todayIso);
                    const yearlyCue = formatCountdown(r.nextYearlyMilestone, todayIso);
                    return (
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
                        <td className="py-2.5 px-3 text-[#444746]">
                          <span>{r.nextMonthlyMilestone}</span>
                          {monthlyCue && <span className="ml-1.5 text-[11px] font-medium text-[#0b57d0]">({monthlyCue})</span>}
                        </td>
                        <td className="py-2.5 pl-3 text-[#444746]">
                          <span>{r.nextYearlyMilestone}</span>
                          {yearlyCue && <span className="ml-1.5 text-[11px] font-medium text-amber-700">({yearlyCue})</span>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
