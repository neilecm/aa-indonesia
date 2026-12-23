import Link from "next/link";
import { prisma } from "@/lib/prisma";
import {
  formatDay,
  formatTime12h,
  formatTimezoneLabel,
  getDictionaries,
  minutesUntilMeeting,
  normalizeLocale,
} from "@/lib/i18n";
import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  MapPin,
  Sparkles,
  WhatsAppIcon,
} from "@/components/Icons";
import { JoinZoomButton, type FallbackZoomInfo } from "@/components/JoinZoomButton";
import { extractPhonesFromText, normalizeZoomJoinUrl } from "@/lib/zoom";
import { publicListingWhere } from "@/lib/listings";
import { getApprovedUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = normalizeLocale(rawLocale);
  const t = getDictionaries(locale);
  const viewer = await getApprovedUser();
  const canEditAll = viewer?.role === "ADMIN" || viewer?.role === "SECRETARY";

  const meetings = await prisma.meeting.findMany({
    where: { ...publicListingWhere(), isPaused: false },
  });

  const sorted = [...meetings].sort(
    (a, b) => minutesUntilMeeting(a) - minutesUntilMeeting(b)
  );
  const nextMeeting = sorted[0];
  const nextZoomRaw = sorted.find(
    (m) => normalizeZoomJoinUrl(m.zoomUrl, m.zoomMeetingId) !== null
  );
  const nextZoomNormalized = nextZoomRaw
    ? normalizeZoomJoinUrl(nextZoomRaw.zoomUrl, nextZoomRaw.zoomMeetingId)
    : null;
  const fallbackZoom: FallbackZoomInfo | null =
    nextZoomRaw && nextZoomNormalized
      ? {
          title: locale === "id" ? nextZoomRaw.titleId : nextZoomRaw.title,
          timeLabel: `${formatDay(nextZoomRaw.dayOfWeek, locale)} • ${nextZoomRaw.time24} (${formatTime12h(nextZoomRaw.time24)}) ${formatTimezoneLabel(nextZoomRaw.timezone)}`,
          zoomUrl: nextZoomNormalized,
          zoomMeetingId: nextZoomRaw.zoomMeetingId,
          zoomPasscode: nextZoomRaw.zoomPasscode,
        }
      : null;

  const cards = [
    {
      title: "Jakarta & Tangerang (BSD)",
      desc:
        locale === "id"
          ? "Pertemuan tatap muka di Kemang & BSD serta pertemuan Zoom hampir setiap hari."
          : "In-person meetings in Kemang & BSD plus daily/evening Zoom meetings.",
      href: `/${locale}/meetings?city=jakarta`,
      external: false,
    },
    {
      title: "Surabaya",
      desc:
        locale === "id"
          ? "Pertemuan Zoom Rabu dan tatap muka Minggu. Hubungi kontak lokal kami."
          : "Wednesday Zoom & Sunday face-to-face meetings with local contacts.",
      href: `/${locale}/meetings?city=surabaya`,
      external: false,
    },
    {
      title: "Bali (aabali.org)",
      desc:
        locale === "id"
          ? "Jadwal pertemuan A.A. lengkap di Bali tersedia di situs resmi A.A. Bali."
          : "Active fellowship across Sanur, Ubud, Kuta, and Canggu on aabali.org.",
      href: "https://www.aabali.org",
      external: true,
    },
    {
      title: locale === "id" ? "Anggota Perorangan (Loners)" : "Loners Across Indonesia",
      desc:
        locale === "id"
          ? "Dukungan di kota tanpa pertemuan rutin (termasuk Sumbawa & pelancong)."
          : "Connect with A.A. members in smaller islands & areas without regular meetings.",
      href: `/${locale}/loners`,
      external: false,
    },
    {
      title: "Al-Anon Family Groups",
      desc:
        locale === "id"
          ? "Dukungan terpisah bagi keluarga dan teman dari pecandu alkohol."
          : "Separate fellowship supporting families and friends of alcoholics.",
      href: `/${locale}/al-anon`,
      external: false,
    },
    {
      title: t.nav.resources,
      desc:
        locale === "id"
          ? "Apakah A.A. untuk Anda? Big Book online, 12 Langkah, dan FAQ."
          : "Is A.A. for you? Big Book online, 12 Steps & 12 Traditions, and FAQ.",
      href: `/${locale}/resources`,
      external: false,
    },
  ];

  return (
    <div className="space-y-8 sm:space-y-10">
      {/* Hero + Next Meeting */}
      <section className="grid gap-5 lg:grid-cols-3 lg:gap-6">
        <div className="min-w-0 rounded-3xl bg-[#f0f4f9] p-5 sm:p-8 lg:col-span-2 lg:p-10">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1 text-xs font-medium text-[#0b57d0]">
            <Sparkles strokeWidth={1.75} className="h-3.5 w-3.5 shrink-0" />
            <span>{t.hero.badge}</span>
          </span>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight text-[#1f1f1f] sm:mt-5 sm:text-4xl">
            {t.hero.title}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#444746] sm:mt-4 sm:text-base">
            {t.hero.subtitle}
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-2.5 sm:mt-7 sm:gap-3">
            <Link
              href={`/${locale}/meetings`}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#0b57d0] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0842a0] sm:px-6 sm:py-3"
            >
              <span>{t.hero.findMeeting}</span>
              <ArrowRight strokeWidth={1.75} className="h-4 w-4" />
            </Link>
            {nextZoomRaw && fallbackZoom && (
              <JoinZoomButton
                meetingTitle={fallbackZoom.title}
                format={nextZoomRaw.format}
                zoomUrl={fallbackZoom.zoomUrl}
                zoomMeetingId={fallbackZoom.zoomMeetingId}
                zoomPasscode={fallbackZoom.zoomPasscode}
                locale={locale}
                label={locale === "id" ? "Gabung Zoom Berikutnya" : "Join Next Zoom"}
              />
            )}
            <Link
              href={`/${locale}/contact`}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-emerald-200 bg-white px-5 py-2.5 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-50 sm:py-3"
            >
              <WhatsAppIcon className="h-4 w-4 text-emerald-600" />
              <span>{t.hero.callNow}</span>
            </Link>
          </div>
        </div>

        {/* Next Meeting Card */}
        <div className="flex min-w-0 flex-col justify-between rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-6">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#0b57d0]">
              <Calendar strokeWidth={1.75} className="h-3.5 w-3.5" />
              <span>{t.hero.nextMeetingLabel}</span>
            </span>
            {nextMeeting ? (
              <div className="mt-3 space-y-2">
                <h2 className="break-words text-lg font-semibold text-[#1f1f1f]">
                  {locale === "id" ? nextMeeting.titleId : nextMeeting.title}
                </h2>
                <p className="text-sm font-semibold text-[#0b57d0]">
                  {formatDay(nextMeeting.dayOfWeek, locale)} • {nextMeeting.time24} (
                  {formatTime12h(nextMeeting.time24)})
                </p>
                <p className="text-xs text-[#444746]">
                  {formatTimezoneLabel(nextMeeting.timezone)} •{" "}
                  {nextMeeting.format === "ZOOM" ? "Zoom" : t.common.inPerson}
                </p>
                {nextMeeting.venueName && (
                  <p className="flex items-start gap-1.5 break-words text-xs text-[#444746]">
                    <MapPin strokeWidth={1.75} className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0b57d0]" />
                    <span>
                      {nextMeeting.venueName} — {nextMeeting.address}
                    </span>
                  </p>
                )}
                {(nextMeeting.entryNotes || nextMeeting.entryNotesId) && (
                  <p className="break-words text-xs text-[#444746]">
                    {locale === "id"
                      ? nextMeeting.entryNotesId || nextMeeting.entryNotes
                      : nextMeeting.entryNotes}
                  </p>
                )}
              </div>
            ) : (
              <p className="mt-3 text-sm text-[#444746]">Check the schedule page.</p>
            )}
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
            {nextMeeting &&
            (nextMeeting.format === "ZOOM" ||
              nextMeeting.format === "HYBRID" ||
              normalizeZoomJoinUrl(nextMeeting.zoomUrl, nextMeeting.zoomMeetingId)) ? (
              <JoinZoomButton
                meetingTitle={locale === "id" ? nextMeeting.titleId : nextMeeting.title}
                format={nextMeeting.format}
                zoomUrl={nextMeeting.zoomUrl}
                zoomMeetingId={nextMeeting.zoomMeetingId}
                zoomPasscode={nextMeeting.zoomPasscode}
                entryNotes={
                  locale === "id"
                    ? nextMeeting.entryNotesId || nextMeeting.entryNotes
                    : nextMeeting.entryNotes
                }
                contactPhones={extractPhonesFromText(nextMeeting.contactNote)}
                fallbackZoom={fallbackZoom}
                locale={locale}
              />
            ) : nextZoomRaw && fallbackZoom ? (
              <JoinZoomButton
                meetingTitle={fallbackZoom.title}
                format={nextZoomRaw.format}
                zoomUrl={fallbackZoom.zoomUrl}
                zoomMeetingId={fallbackZoom.zoomMeetingId}
                zoomPasscode={fallbackZoom.zoomPasscode}
                locale={locale}
                label={locale === "id" ? "Gabung Zoom" : "Join Next Zoom"}
              />
            ) : null}
            <Link
              href={`/${locale}/meetings`}
              className="inline-flex min-h-[38px] items-center rounded-full bg-[#f0f4f9] px-4 py-2 text-xs font-semibold text-[#1f1f1f] hover:bg-slate-200"
            >
              {locale === "id" ? "Lihat Semua Jadwal" : "Full Schedule"}
            </Link>
          </div>
        </div>
      </section>

      {/* Minimalist Upcoming Meetings Strip (AA Bali inspired) */}
      {sorted.length > 0 && (
        <section className="rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-semibold tracking-tight text-[#1f1f1f]">
                {locale === "id" ? "Pertemuan Mendatang" : "Upcoming Meetings"}
              </h2>
              <p className="text-xs text-[#444746]">
                {locale === "id"
                  ? "Jadwal terdekat di Jakarta, BSD, Surabaya & Online"
                  : "Next scheduled rooms across Jakarta, BSD, Surabaya & Online"}
              </p>
            </div>
            <Link
              href={`/${locale}/meetings`}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0b57d0] hover:underline"
            >
              <span>{locale === "id" ? "Lihat Semua Jadwal" : "View Full Schedule"}</span>
              <ArrowRight strokeWidth={1.75} className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {sorted.slice(0, 6).map((m) => (
              <div
                key={m.id}
                className="flex min-w-0 flex-col justify-between rounded-2xl border border-slate-200/80 bg-[#f8fafd] p-4 transition hover:border-[#0b57d0]/35"
              >
                <div className="min-w-0">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#0b57d0]">
                    <span>{m.city.replace("-", " ")}</span>
                    <span>
                      {formatDay(m.dayOfWeek, locale)} • {m.time24}
                    </span>
                  </div>
                  <h3 className="mt-1.5 break-words text-sm font-semibold text-[#1f1f1f]">
                    {locale === "id" ? m.titleId : m.title}
                  </h3>
                  <p className="mt-0.5 truncate text-xs text-[#444746]">
                    {m.venueName || (m.format === "ZOOM" ? t.common.zoomMeeting : m.address || "")}
                  </p>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-200/60 pt-3">
                  <JoinZoomButton
                    meetingTitle={locale === "id" ? m.titleId : m.title}
                    format={m.format}
                    zoomUrl={m.zoomUrl}
                    zoomMeetingId={m.zoomMeetingId}
                    zoomPasscode={m.zoomPasscode}
                    entryNotes={locale === "id" ? m.entryNotesId || m.entryNotes : m.entryNotes}
                    contactPhones={extractPhonesFromText(m.contactNote)}
                    fallbackZoom={fallbackZoom}
                    locale={locale}
                    compact
                  />
                  {m.lat != null && m.lng != null && (
                    <a
                      href={`https://maps.google.com/?q=${m.lat},${m.lng}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-[32px] items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-[#1f1f1f] hover:bg-[#f0f4f9]"
                    >
                      <MapPin strokeWidth={1.75} className="h-3.5 w-3.5" />
                      <span>{locale === "id" ? "Peta" : "Directions"}</span>
                    </a>
                  )}
                  <div className="ml-auto flex items-center gap-2">
                    {(canEditAll || (viewer && m.ownerId === viewer.id)) && (
                      <Link
                        href={canEditAll ? "/dashboard/meetings" : "/community/my-listings"}
                        className="rounded-full bg-[#e8f0fe] px-2.5 py-1 text-[11px] font-semibold text-[#0b57d0] hover:bg-[#d3e3fd]"
                      >
                        {locale === "id" ? "Ubah" : "Edit"}
                      </Link>
                    )}
                    <Link
                      href={`/${locale}/meetings?meeting=${m.id}`}
                      data-testid="upcoming-details-link"
                      className="text-xs font-medium text-[#0b57d0] hover:underline"
                    >
                      {locale === "id" ? "Detail" : "Details"}
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Regional Cards */}
      <section>
        <h2 className="text-xl font-semibold tracking-tight text-[#1f1f1f]">
          {locale === "id" ? "Area & Sumber Informasi" : "Areas & Resources Across Indonesia"}
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((c) =>
            c.external ? (
              <a
                key={c.title}
                href={c.href}
                target="_blank"
                rel="noreferrer"
                className="group rounded-3xl border border-slate-200/80 bg-white p-6 transition hover:border-[#0b57d0]/40 hover:bg-[#f0f4f9]/40"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-[#1f1f1f]">{c.title}</h3>
                  <ArrowUpRight
                    strokeWidth={1.75}
                    className="h-4 w-4 text-[#444746] transition group-hover:text-[#0b57d0]"
                  />
                </div>
                <p className="mt-2 text-sm text-[#444746]">{c.desc}</p>
              </a>
            ) : (
              <Link
                key={c.title}
                href={c.href}
                className="group rounded-3xl border border-slate-200/80 bg-white p-6 transition hover:border-[#0b57d0]/40 hover:bg-[#f0f4f9]/40"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-[#1f1f1f]">{c.title}</h3>
                  <ArrowRight
                    strokeWidth={1.75}
                    className="h-4 w-4 text-[#444746] transition group-hover:text-[#0b57d0]"
                  />
                </div>
                <p className="mt-2 text-sm text-[#444746]">{c.desc}</p>
              </Link>
            )
          )}
        </div>
      </section>

      {/* Private Fellowship Community CTA */}
      <section className="rounded-3xl bg-[#f0f4f9] p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <span className="inline-block rounded-full bg-[#d3e3fd] px-3 py-1 text-xs font-semibold text-[#0b57d0]">
              {locale === "id" ? "Khusus Anggota (Privat & Anonim)" : "Members-Only Fellowship"}
            </span>
            <h2 className="mt-2.5 text-xl font-semibold text-[#1f1f1f]">
              {locale === "id"
                ? "Komunitas Anggota A.A. Indonesia"
                : "A.A. Indonesia Private Members' Community"}
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-[#444746]">
              {locale === "id"
                ? "Ruang diskusi anggota yang privat: siapa saja dapat mendaftar, profil 100% anonim secara default, papan pesan, forum studi Big Book, rak buku bacaan, dan jajak pendapat."
                : "A private members' fellowship space: anyone can register freely, profiles start 100% anonymous by default, with scrapbook walls, Big Book study communities, shared reading lists, and polls."}
            </p>
          </div>
          <div className="flex shrink-0 gap-2">
            <Link
              href="/community/login"
              className="rounded-full bg-[#0b57d0] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0842a0]"
            >
              {locale === "id" ? "Masuk / Daftar" : "Sign In / Join"}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
