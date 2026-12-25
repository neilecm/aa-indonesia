import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getApprovedUser } from "@/lib/auth";
import { getDictionaries, normalizeLocale } from "@/lib/i18n";
import { publicListingWhere } from "@/lib/listings";
import { getVenuePhotos } from "@/lib/venue-photos";
import { MeetingsExplorer } from "@/components/MeetingsExplorer";

export const dynamic = "force-dynamic";

export default async function MeetingsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ city?: string; meeting?: string }>;
}) {
  const { locale: rawLocale } = await params;
  const { city, meeting } = await searchParams;
  const locale = normalizeLocale(rawLocale);
  const t = getDictionaries(locale);

  const [meetings, koiVenuePhotos, user] = await Promise.all([
    prisma.meeting.findMany({
      where: publicListingWhere(),
      orderBy: [{ dayOfWeek: "asc" }, { time24: "asc" }],
    }),
    getVenuePhotos(),
    getApprovedUser(),
  ]);

  const canManage = user?.role === "ADMIN" || user?.role === "SECRETARY";

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">{t.nav.meetings}</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">{t.common.specialMeeting}</p>
        </div>
        {user ? (
          <Link
            href={canManage ? "/dashboard/meetings" : "/community/my-listings"}
            className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            {canManage
              ? "Edit Schedules (Trusted Servant)"
              : "Manage My Listings / Add Meeting"}
          </Link>
        ) : (
          <Link
            href={`/${locale}/contact`}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            {locale === "id" ? "Atur Pertemuan Khusus →" : "Request a Special Meeting →"}
          </Link>
        )}
      </div>

      <MeetingsExplorer
        meetings={meetings}
        koiVenuePhotos={koiVenuePhotos}
        locale={locale}
        initialCity={city || "all"}
        initialMeetingId={meeting}
        canManage={canManage}
      />
    </div>
  );
}
