"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Cake, Users } from "lucide-react";
import { AdminHeader } from "@/components/AdminHeader";

interface SponsorRecord {
  id: string;
  displayName: string;
  availableToSponsor: boolean;
  homeGroup: string | null;
  durationLabel: string;
  daysSober: number;
}

export default function CommunitySponsorsPage() {
  const router = useRouter();
  const [records, setRecords] = useState<SponsorRecord[]>([]);
  const [loading, setLoading] = useState(true);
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
        const data = (await bRes.json()) as { records?: SponsorRecord[] };
        setRecords(data.records ?? []);
      }
      setLoading(false);
    });
  }, [router]);

  const sponsors = useMemo(() => records.filter((r) => r.availableToSponsor), [records]);

  return (
    <div className="min-h-screen bg-[#f8f9fa]">
      <AdminHeader role={viewer.role} displayName={viewer.displayName} />

      <main className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-[#1f1f1f]">
              <Users className="h-5 w-5 text-[#0b57d0]" strokeWidth={1.75} />
              <span>Available Sponsors</span>
            </h1>
            <p className="text-xs text-[#444746]">
              Members who have volunteered to sponsor newcomers or other members in recovery.
            </p>
          </div>
          <Link
            href="/community/birthdays"
            className="inline-flex w-fit shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#1f1f1f] transition hover:border-[#0b57d0] hover:text-[#0b57d0]"
          >
            <Cake className="h-3.5 w-3.5 text-[#0b57d0]" strokeWidth={1.75} />
            <span>AA Birthdays</span>
          </Link>
        </div>

        <section className="rounded-xl border border-slate-200 bg-white p-5">
          {loading ? (
            <p className="py-6 text-center text-xs text-[#444746]">Loading sponsors...</p>
          ) : sponsors.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm font-semibold text-[#1f1f1f]">No members are marked as available to sponsor yet.</p>
              <p className="mt-1 text-xs text-[#444746]">
                Members can opt in under{" "}
                <Link href="/community/settings" className="font-semibold text-[#0b57d0] hover:underline">
                  Settings
                </Link>
                , or an Admin can toggle availability in the Admin panel.
              </p>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {sponsors.map((s) => (
                <div key={s.id} className="rounded-xl border border-slate-200 bg-[#f8f9fa] p-4 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#1f1f1f]">{s.displayName}</span>
                    <span className="rounded-md bg-[#e8f0fe] px-2 py-0.5 text-[10px] font-semibold text-[#0b57d0]">
                      Available
                    </span>
                  </div>
                  <p className="mt-1.5 text-[#444746]">
                    Sobriety: <strong className="text-[#1f1f1f]">{s.durationLabel}</strong> ({s.daysSober.toLocaleString()} days)
                  </p>
                  {s.homeGroup && (
                    <p className="mt-0.5 text-[#444746]">
                      Home Group: <strong className="text-[#1f1f1f]">{s.homeGroup}</strong>
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
